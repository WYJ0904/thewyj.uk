import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { build } from 'esbuild';
import { Miniflare } from 'miniflare';
import { unstable_splitSqlQuery } from 'wrangler';
import { hashSecret } from '../../functions/_lib/task12-crypto.mjs';
import { consentStatement } from '../../functions/_lib/task27-policy.mjs';

const root = resolve(import.meta.dirname, '../..');
const formalPath = 'https://aeris-notifications.internal/ds/recharge-review';
const receiverPath = formalPath + '/synthetic';
const origin = 'https://aeris-recharge.example.test';
const config = JSON.parse(await readFile(join(root, 'wrangler.jsonc'), 'utf8'));
const receiverConfig = JSON.parse(await readFile(join(root, 'wrangler.ds-recharge-notifications.jsonc'), 'utf8'));
const pepper = 'synthetic-ds-recharge-fixture-pepper-0134579';
const password = 'Synthetic-DS-Recharge-Notification-Password!';
const android = 'thewyj-android/1.3.38 Android/36';
const senderRoot = process.env.DS_RECHARGE_SENDER_SOURCE;

async function migrate(db, directory, splitSql = unstable_splitSqlQuery) {
  for (const filename of (await readdir(directory)).filter(name => /^\d{4}_.+\.sql$/u.test(name)).sort()) {
    const sql = await readFile(join(directory, filename), 'utf8');
    try {
      await db.batch(splitSql(sql).map(statement => db.prepare(statement)));
    } catch (cause) {
      throw new Error('Unable to apply fixture migration ' + filename, { cause });
    }
  }
}

async function jsonPost(worker, url, body, headers = {}) {
  return worker.fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
}

test('Aeris private DS review receipt reaches only its Android-authenticated inbox', { timeout: 120_000 }, async t => {
  assert.equal(receiverConfig.workers_dev, false);
  assert.equal(receiverConfig.preview_urls, false);
  assert.equal(receiverConfig.routes, undefined);
  assert.equal(receiverConfig.route, undefined);
  assert.equal(receiverConfig.vars.AERIS_DS_RECHARGE_NOTIFICATION_ENABLED, 'false');
  assert.equal(receiverConfig.d1_databases, undefined);
  const formal = receiverConfig.env.production;
  assert.equal(formal.workers_dev, false);
  assert.equal(formal.preview_urls, false);
  assert.equal(formal.route, undefined);
  assert.equal(formal.routes, undefined);
  assert.equal(formal.vars.AERIS_DS_RECHARGE_NOTIFICATION_ENABLED, 'false');
  assert.equal(formal.vars.AERIS_DS_RECHARGE_NOTIFICATION_SUBJECTS, undefined);
  assert.equal(formal.vars.AERIS_DS_SSO_ISSUER, 'https://thewyj.uk');
  assert.deepEqual(formal.d1_databases, config.env.production.d1_databases.map(({ binding, database_name, database_id }) =>
    ({ binding, database_name, database_id })));

  const [operator, outsider, missing] = Array.from({ length: 3 }, () => randomUUID());
  const orderId = randomUUID();
  const event = { eventId: 'ds-recharge-review:' + orderId, recipient: { issuer: origin, subject: operator },
    reviewPath: '/admin', orderId, provider: 'wechat_pay', paidFen: 88800, giftFen: 12200 };
  const { outputFiles: receiverBundle } = await build({ entryPoints: [join(root, receiverConfig.main)], bundle: true, write: false, format: 'esm' });
  const workers = [
    {
      name: 'pages', modules: true, scriptPath: join(root, '.wrangler/functions-build/index.js'),
      compatibilityDate: config.compatibility_date, d1Databases: { WYJ_DB: 'aeris-inbox-fixture' },
      r2Buckets: ['WYJ_STORAGE'],
      bindings: { ...config.env.preview.vars, WYJ_ENVIRONMENT: 'development', WORKERS_AI_ENABLED: 'false',
        EMAIL_SENDING_ENABLED: 'false', TASK27_SECURITY_ENABLED: 'true', WYJ_TASK12_PASSWORD_PEPPER: pepper,
        WYJ_TASK14_TEMPORARY_SECRET: 'synthetic-ds-recharge-fixture-share-0123456789',
        WYJ_TASK20_DEVICE_SESSION_SECRET: 'synthetic-ds-recharge-fixture-device-0123456789',
        WYJ_TASK27_CHALLENGE_SECRET: 'synthetic-ds-recharge-fixture-challenge-0123456789',
        WYJ_TASK27_TOTP_KEY: Buffer.alloc(32, 11).toString('base64url') },
      serviceBindings: { ASSETS: () => new Response(null, { status: 404 }) },
    },
    {
      name: 'receiver', modules: true, script: receiverBundle[0].text,
      compatibilityDate: config.compatibility_date, d1Databases: { WYJ_DB: 'aeris-inbox-fixture' },
      bindings: { WYJ_ENVIRONMENT: 'development', AERIS_DS_RECHARGE_NOTIFICATION_ENABLED: 'true',
        AERIS_DS_SSO_ISSUER: origin, AERIS_DS_RECHARGE_NOTIFICATION_SUBJECTS: JSON.stringify([operator, missing]) },
    },
  ];
  for (const enabled of [false, true]) workers.push({
    name: enabled ? 'formal-receiver' : 'formal-closed', modules: true, script: receiverBundle[0].text,
    compatibilityDate: config.compatibility_date, d1Databases: { WYJ_DB: 'aeris-inbox-fixture' },
    bindings: {
      ...formal.vars, AERIS_DS_RECHARGE_NOTIFICATION_ENABLED: String(enabled),
      AERIS_DS_RECHARGE_NOTIFICATION_SUBJECTS: JSON.stringify([operator]),
    },
  });
  if (senderRoot) {
    const { outputFiles: senderBundle } = await build({ stdin: { resolveDir: resolve(senderRoot), loader: 'ts', contents: [
      'import { dispatchRechargeReviewNotices } from "./server/ds-recharge/notifications.ts";',
      'export default { async fetch(request,env) {',
      '  await dispatchRechargeReviewNotices(env.DB,env,"synthetic");',
      '  const rows=await env.DB.prepare("SELECT state FROM ds_recharge_review_deliveries").all();',
      '  return Response.json(rows.results);',
      '}};',
    ].join('\n') }, bundle: true, write: false, format: 'esm' });
    workers.push({
      name: 'ds', modules: true, script: senderBundle[0].text, compatibilityDate: config.compatibility_date,
      d1Databases: { DB: 'ds-recharge-fixture' }, bindings: { AERIS_ISSUER: origin, DS_RECHARGE_NOTIFICATIONS_ENABLED: 'true' },
      serviceBindings: { DS_RECHARGE_REVIEW_AERIS: 'receiver' },
    });
  }

  const requireFromSender = senderRoot ? createRequire(join(resolve(senderRoot), 'package.json')) : null;
  const senderRuntime = requireFromSender && await import(pathToFileURL(requireFromSender.resolve('miniflare')).href);
  const runtime = senderRuntime
    ? new senderRuntime.Miniflare(senderRuntime.convertV4MiniflareOptions({ workers }))
    : new Miniflare({ workers });
  t.after(() => runtime.dispose());
  const db = await runtime.getD1Database('WYJ_DB', 'pages');
  await migrate(db, join(root, 'cloudflare/migrations'));
  const pages = await runtime.getWorker('pages');
  const receiver = await runtime.getWorker('receiver');
  const passwordHash = await hashSecret(password, pepper);
  const issued = new Date().toISOString();
  const tokens = [];
  for (const [index, subject] of [operator, outsider].entries()) {
    const username = 'recharge-review-fixture-' + index;
    await db.batch([
      db.prepare('INSERT INTO task12_users(id,username,username_normalized,password_hash,password_iterations,registered_at,created_at,updated_at)'
        + ' VALUES(?1,?2,?2,?3,?4,?5,?5,?5)').bind(subject, username, passwordHash, Number(passwordHash.split('$')[1]), issued),
      consentStatement(db, subject),
    ]);
    const login = await jsonPost(pages, origin + '/api/app/login', { username, secret: password, device_id: randomUUID(), app_version: '1.3.38' },
      { 'User-Agent': android });
    assert.equal(login.status, 200, await login.clone().text());
    const body = await login.json();
    assert.equal(body.account.id, subject);
    tokens.push(body.access_token);
  }
  const headers = token => ({ 'User-Agent': android, 'X-Session-Token': token });
  const inbox = token => pages.fetch(origin + '/api/notifications?type=ds_recharge_review', { headers: headers(token) });
  const send = (body = event, url = receiverPath) => jsonPost(receiver, url, body);

  assert.equal((await pages.fetch(origin + '/ds/recharge-review/synthetic', { method: 'POST' })).status, 404);
  assert.equal((await send(event, receiverPath.replace('/synthetic', ''))).status, 404);
  assert.equal((await send({ ...event, recipient: { issuer: 'https://wrong.example.test', subject: operator } })).status, 403);
  assert.equal((await send({ ...event, recipient: { issuer: origin, subject: outsider } })).status, 403);
  assert.equal((await send({ ...event, recipient: { issuer: origin, subject: missing } })).status, 403);
  assert.equal((await send({ ...event, transactionReference: 'forbidden' })).status, 400);
  assert.equal((await send({ ...event, reviewPath: 'https://elsewhere.invalid' })).status, 400);
  assert.equal((await send({ ...event, giftFen: 12300 })).status, 400);
  assert.equal((await send({ ...event, eventId: 'bad:' + orderId })).status, 400);
  assert.equal((await send({ ...event, unmatched: 'x'.repeat(2200) })).status, 413);
  assert.deepEqual((await (await inbox(tokens[0])).json()).messages, []);
  assert.equal((await pages.fetch(origin + '/api/notifications?type=ds_recharge_review')).status, 401);

  if (senderRoot) {
    const ds = await runtime.getD1Database('DB', 'ds');
    const senderWrangler = await import(pathToFileURL(requireFromSender.resolve('wrangler')).href);
    await migrate(ds, join(senderRoot, 'migrations'), senderWrangler.unstable_splitSqlQuery);
    const [buyer, staff] = Array.from({ length: 2 }, () => randomUUID());
    await ds.batch([
      ds.prepare("INSERT INTO users(id,status) VALUES(?1,'active'),(?2,'active')").bind(buyer, staff),
      ds.prepare('INSERT INTO aeris_identities(issuer,subject,user_id) VALUES(?,?,?)').bind(origin, operator, staff),
      ds.prepare("INSERT INTO ds_access_roles(user_id,role,billing_reconcile) VALUES(?,'admin',1)").bind(staff),
      ds.prepare("INSERT INTO ds_wallet_orders(id,user_id,provider,amount_micros,operation_key,created_at,gift_bonus_micros)"
        + " VALUES(?,?,'wechat_pay',888000000,'recharge-b:fixture',?,122000000)").bind(orderId, buyer, Date.now()),
      ds.prepare('UPDATE ds_recharge_order_flow SET matching_reported_at=? WHERE order_id=?').bind(Date.now(), orderId),
    ]);
    const worker = await runtime.getWorker('ds');
    for (let attempt = 0; attempt < 2; attempt++) {
      const result = await worker.fetch('https://ds-fixture.example.test/dispatch');
      assert.equal(result.status, 200, await result.clone().text());
      assert.deepEqual(await result.json(), [{ state: 'accepted' }]);
    }
    await ds.batch([
      ds.prepare('UPDATE ds_access_roles SET billing_reconcile=0 WHERE user_id=?').bind(staff),
      ds.prepare("INSERT INTO ds_wallet_orders(id,user_id,provider,amount_micros,operation_key,created_at,gift_bonus_micros)"
        + " VALUES(?,?,'wechat_pay',1000000,'recharge-b:revoked-staff',?,0)").bind(missing, buyer, Date.now()),
      ds.prepare('UPDATE ds_recharge_order_flow SET matching_reported_at=? WHERE order_id=?').bind(Date.now(), missing),
    ]);
    const revoked = await worker.fetch('https://ds-fixture.example.test/dispatch');
    assert.equal(revoked.status, 200);
    assert.deepEqual(await revoked.json(), [{ state: 'accepted' }]);
    assert.equal(await ds.prepare('SELECT count(*) AS n FROM ds_wallet_funding_receipts').first('n'), 0);
  }

  const accepted = await Promise.all([send(), send(), send()]);
  assert.deepEqual(accepted.map(response => response.status), [204, 204, 204]);
  assert.equal((await send({ ...event, provider: 'alipay' })).status, 409);
  const own = await inbox(tokens[0]);
  assert.equal(own.status, 200, await own.clone().text());
  const { messages, unread_count, total } = await own.json();
  assert.equal(total, 1);
  assert.equal(unread_count, 1);
  assert.equal(messages[0].source, 'security');
  assert.equal(messages[0].type, 'ds_recharge_review');
  assert.equal(messages[0].title, 'DS 测试充值待审核');
  assert.equal(messages[0].review_url, undefined);
  assert.match(messages[0].body, /实付 ¥888\.00 · 赠额 ¥122\.00/u);
  assert.match(messages[0].body, new RegExp(orderId, 'u'));
  assert.doesNotMatch(JSON.stringify(messages), /recipient|event_key|transactionReference/u);
  assert.deepEqual((await (await inbox(tokens[1])).json()).messages, []);

  const mark = token => jsonPost(pages, origin + '/api/notifications/read', { source: 'security', id: messages[0].id }, headers(token));
  assert.equal((await mark(tokens[1])).status, 404);
  assert.equal((await mark(tokens[0])).status, 200);
  assert.equal((await send()).status, 204);
  const read = await (await inbox(tokens[0])).json();
  assert.equal(read.unread_count, 0);
  assert.equal(read.messages[0].id, messages[0].id);
  assert.ok(read.messages[0].read_at);

  // Make requests to isolated Workerd services with production-shaped bindings.
  const formalClosed = await runtime.getWorker('formal-closed');
  const formalReceiver = await runtime.getWorker('formal-receiver');
  const formalEvent = { ...event, recipient: { issuer: formal.vars.AERIS_DS_SSO_ISSUER, subject: operator } };
  assert.equal((await jsonPost(formalClosed, formalPath, formalEvent)).status, 503);
  assert.equal((await jsonPost(formalReceiver, receiverPath, formalEvent)).status, 404);
  assert.equal((await jsonPost(formalReceiver, formalPath, event)).status, 403);
  assert.equal((await jsonPost(formalReceiver, formalPath, formalEvent)).status, 204);
  assert.equal((await jsonPost(formalReceiver, formalPath, formalEvent)).status, 204);
  const delivered = await (await inbox(tokens[0])).json();
  assert.equal(delivered.total, 2);
  assert.equal(delivered.unread_count, 1);
  assert.equal(delivered.messages.find(row => row.title === 'DS 充值待审核').review_url, 'https://ds.thewyj.uk/admin');
  assert.equal(delivered.messages.find(row => row.title === 'DS 测试充值待审核').review_url, undefined);
  assert.equal((await (await inbox(tokens[1])).json()).total, 0);
  await db.prepare('UPDATE task12_users SET banned=1 WHERE id=?').bind(operator).run();
  assert.equal((await send()).status, 403);
  assert.equal((await jsonPost(formalReceiver, formalPath, formalEvent)).status, 403);
  const denied = await inbox(tokens[0]);
  assert.equal(denied.status, 403);
  assert.equal((await denied.json()).code, 'account_banned');
});
