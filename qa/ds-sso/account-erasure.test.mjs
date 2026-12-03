import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import test from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { Miniflare } from 'miniflare';
import { accountErasureWalletGuards, accountErasureWalletLink, runAccountErasureOutbox } from '../../functions/_lib/ds-account-erasure.mjs';
import { POLICY_VERSIONS } from '../../functions/_lib/task27-policy.mjs';
import { adminDeleteUser } from '../../functions/_lib/task12-service.mjs';

const root = join(import.meta.dirname, '../..');
const migrations = join(root, 'cloudflare', 'migrations');
const config = JSON.parse(await readFile(join(root, 'wrangler.jsonc'), 'utf8'));
const token = () => randomBytes(32).toString('base64url');
const password = 'Synthetic-Task31-Aeris-Password-2026!';
const identityPath = '/api/internal/ds-identity/v1';
const callbackPath = '/api/internal/aeris-account-erasure/v1';
const walletStatusPath = '/api/internal/aeris-account-erasure/wallet-status/v1';
const walletPreparePath = '/api/internal/aeris-account-erasure/wallet-prepare/v1';
const dsRoot = process.env.DS_TASK31_ROOT;

async function loopback(t, handler) {
  const server = createServer((request, reply) => {
    void (async () => {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      await handler(request, reply, Buffer.concat(chunks).toString('utf8'));
    })().catch(() => reply.destroy());
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  return 'http://127.0.0.1:' + server.address().port;
}

async function relay(worker, origin, request, reply, body) {
  const response = await worker.dispatchFetch(origin + request.url, {
    method: request.method, headers: request.headers, ...(body ? { body } : {}),
  });
  const headers = Object.fromEntries(response.headers);
  delete headers['content-length'];
  delete headers['content-encoding'];
  const cookies = response.headers.getSetCookie();
  if (cookies.length) headers['set-cookie'] = cookies;
  reply.writeHead(response.status, headers);
  reply.end(Buffer.from(await response.arrayBuffer()));
}

async function realDs(t, { issuer, target, clientId, erasureSecret, identitySecret }) {
  const dsRequire = createRequire(join(dsRoot, 'package.json'));
  const { convertV4MiniflareOptions, Miniflare: DsMiniflare } = dsRequire('miniflare');
  const { build } = dsRequire('esbuild');
  const { applyFixtureMigrations } = await import(pathToFileURL(join(dsRoot, 'scripts/db/task27/schema.mjs')));
  const { outputFiles } = await build({
    stdin: { loader: 'ts', resolveDir: dsRoot, contents: [
      'import { onRequest } from "./functions/api/[[path]].ts";',
      'export default { fetch(request,env,context) { return onRequest({ request,env,waitUntil:context.waitUntil.bind(context) }); } };',
    ].join('\n') },
    platform: 'neutral', format: 'esm', mainFields: ['module', 'main'], bundle: true, write: false,
  });
  const dsWorker = new DsMiniflare(convertV4MiniflareOptions({
    modules: true, script: outputFiles[0].text, compatibilityDate: '2026-11-18', cf: false,
    d1Databases: { DB: token() },
    r2Buckets: ['DS_CHAT_FILE_STAGING', 'DS_HISTORY_IMPORT_BUCKET', 'DS_HISTORY_IMPORT_ORIGINAL_BUCKET'],
    bindings: {
      DS_ENV: 'local', DS_AERIS_SSO_ENABLED: 'true', AERIS_ISSUER: issuer, DS_AUTH_ORIGIN: target,
      AERIS_CLIENT_ID: clientId, AERIS_CLIENT_SECRET: identitySecret, DS_ACCOUNT_ERASURE_SECRET: erasureSecret,
    },
    serviceBindings: { ASSETS: () => new Response('fixture asset', { status: 404 }) },
    outboundService: async request => {
      if (request.url !== issuer + identityPath) return new Response(null, { status: 503 });
      return fetch(request.url, { method: request.method, headers: new Headers(request.headers),
        body: await request.text(), redirect: 'manual' });
    },
  }));
  t.after(() => dsWorker.dispose());
  await applyFixtureMigrations(await dsWorker.getD1Database('DB'));
  return dsWorker;
}

async function fundDsWallet(dsWorker, accountId, label = 'initial', expectedPaid = 1000000) {
  const db = await dsWorker.getD1Database('DB');
  const dsRequire = createRequire(join(dsRoot, 'package.json'));
  const { build } = dsRequire('esbuild');
  const { syntheticWalletFunding } = await import(pathToFileURL(join(dsRoot, 'scripts/db/task27/funding-fixture.mjs')));
  const { outputFiles } = await build({
    stdin: { loader: 'ts', resolveDir: dsRoot, contents:
      'export { createWalletOrder, reviewWalletOrder } from "./server/ds-wallet/orders.ts";' },
    platform: 'neutral', format: 'esm', mainFields: ['module','main'], bundle: true, write: false,
  });
  const wallet = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
  await db.prepare("UPDATE users SET status='active' WHERE id=?").bind(accountId).run();
  const tokenDigest = await db.prepare('SELECT token_digest FROM ds_sessions WHERE user_id=?').bind(accountId).first('token_digest');
  const fund = await syntheticWalletFunding(db, wallet);
  assert.equal((await fund({ userId: accountId, tokenDigest }, 'task31-ds-paid-' + label, 100, 'wechat_pay'))?.status, 'confirmed');
  await db.prepare(`INSERT INTO ds_wallet_spending_consent(user_id,revision,budget_micros,enabled,automatic,changed_at)
    VALUES (?,1,500000,1,1,?) ON CONFLICT(user_id) DO NOTHING`).bind(accountId, Date.now()).run();
  const readBalance = () => db.prepare('SELECT paid_micros, gift_micros FROM ds_wallet_split_balances WHERE owner_id=?').bind(accountId).first();
  assert.deepEqual(await readBalance(), { paid_micros: expectedPaid, gift_micros: 0 });
  return readBalance;
}

test(dsRoot ? 'real Aeris and DS runtimes confirm wallet treatment, propagate, isolate and replay permanent closure'
  : 'permanent Aeris closure records an audience-scoped, retryable callback and recovery receipt', async t => {
  const erasureSecret = token();
  const identitySecret = token();
  const clientId = 'ds-task31-producer-fixture';
  let worker;
  let dsWorker;
  const issuer = await loopback(t, (request, reply, raw) => relay(worker, issuer, request, reply, raw));
  let receiverStatus = 503;
  const received = [];
  const walletLookups = [];
  const walletPreparations = [];
  const walletAcknowledgementRequired = new Set();
  const walletRevisions = new Map();
  const mockWallet = (subject) => {
    if (!walletRevisions.has(subject)) walletRevisions.set(subject, token());
    return { requiresAcknowledgement: walletAcknowledgementRequired.has(subject), walletRevision: walletRevisions.get(subject) };
  };
  let walletUnavailable = false;
  let fundAfterStatus;
  const target = await loopback(t, async (request, reply, raw) => {
    const time = request.headers['x-ds-time'];
    if (request.url === walletStatusPath) {
      const proof = createHmac('sha256', erasureSecret)
        .update(['ds-account-erasure-wallet-v1', issuer, target, clientId, time, raw].join('\n')).digest('base64url');
      const input = JSON.parse(raw);
      walletLookups.push({ input, signed: proof === request.headers['x-ds-proof'] && clientId === request.headers['x-ds-client'] });
      if (input.subject === fundAfterStatus?.subject && !walletUnavailable) {
        const snapshot = dsWorker ? await (await dsWorker.dispatchFetch(target + request.url, {
          method: request.method, headers: request.headers, body: raw,
        })).json() : mockWallet(input.subject);
        assert.equal(snapshot.requiresAcknowledgement, false);
        await fundAfterStatus.fund();
        fundAfterStatus = undefined;
        reply.writeHead(200, { 'Content-Type': 'application/json' });
        return reply.end(JSON.stringify(snapshot));
      }
      if (dsWorker && !walletUnavailable) return relay(dsWorker, target, request, reply, raw);
      reply.writeHead(walletUnavailable ? 503 : 200, { 'Content-Type': 'application/json' });
      return reply.end(JSON.stringify(mockWallet(input.subject)));
    }
    if (request.url === walletPreparePath) {
      const proof = createHmac('sha256', erasureSecret)
        .update(['ds-account-erasure-wallet-prepare-v1', issuer, target, clientId, time, raw].join('\n')).digest('base64url');
      const input = JSON.parse(raw);
      walletPreparations.push({ input, signed: proof === request.headers['x-ds-proof'] && clientId === request.headers['x-ds-client'] });
      if (dsWorker && !walletUnavailable) return relay(dsWorker, target, request, reply, raw);
      const current = mockWallet(input.subject);
      const code = walletUnavailable ? 'WALLET_STATUS_UNAVAILABLE' : current.walletRevision !== input.walletRevision
        ? 'WALLET_CHANGED' : current.requiresAcknowledgement && !input.acknowledged ? 'WALLET_ACK_REQUIRED' : null;
      reply.writeHead(walletUnavailable ? 503 : code ? 409 : 200, { 'Content-Type': 'application/json' });
      return reply.end(JSON.stringify(code ? { error: code }
        : { intentId: input.intentId, expiresAt: Math.floor(Date.now() / 1000) + 30 }));
    }
    const message = ['ds-account-erasure-v1', issuer, target, clientId, time, raw].join('\n');
    const proof = createHmac('sha256', erasureSecret).update(message).digest('base64url');
    received.push({ method: request.method, path: request.url, client: request.headers['x-ds-client'],
      proofValid: proof === request.headers['x-ds-proof'], event: JSON.parse(raw) });
    if (dsWorker && receiverStatus === 200) return relay(dsWorker, target, request, reply, raw);
    reply.writeHead(receiverStatus, { 'Content-Type': 'application/json' });
    reply.end(JSON.stringify({ status: receiverStatus === 200 ? 'complete' : 'retry' }));
  });

  const bindings = {
    ...config.env.preview.vars, WYJ_ENVIRONMENT: 'development', WORKERS_AI_ENABLED: 'false', EMAIL_SENDING_ENABLED: 'false',
    TASK27_SECURITY_ENABLED: 'true', TASK30_PRIVACY_ENABLED: 'true',
    WYJ_TASK12_PASSWORD_PEPPER: token(), WYJ_TASK27_CHALLENGE_SECRET: token(), WYJ_TASK27_TOTP_KEY: token(),
    AERIS_DS_SSO_ENABLED: 'true', AERIS_DS_SSO_CLIENT_ID: clientId, AERIS_DS_SSO_CLIENT_SECRET: identitySecret,
    AERIS_DS_NATIVE_SEAL_KEY: token(), AERIS_DS_SSO_ISSUER: issuer, AERIS_DS_SSO_ORIGIN: target,
    DS_ACCOUNT_ERASURE_SECRET: erasureSecret,
  };
  worker = new Miniflare({
    modules: true, scriptPath: join(root, '.wrangler/functions-build/index.js'), compatibilityDate: config.compatibility_date,
    d1Databases: ['WYJ_DB'], r2Buckets: ['WYJ_STORAGE'], bindings,
    serviceBindings: { ASSETS: () => new Response('fixture asset', { status: 404 }) },
  });
  t.after(() => worker.dispose());
  const db = await worker.getD1Database('WYJ_DB');
  const names = (await readdir(migrations)).filter(name => /^\d{4}_.+\.sql$/.test(name)).sort();
  for (const name of names) await db.exec((await readFile(join(migrations, name), 'utf8')).replace(/\r?\n/g, ' '));
  if (dsRoot) dsWorker = await realDs(t, { issuer, target, clientId, erasureSecret, identitySecret });

  async function request(path, payload, headers = {}) {
    const response = await worker.dispatchFetch(issuer + path, {
      method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json', ...headers },
    });
    return { status: response.status, data: await response.json() };
  }
  async function identity(op, input, extra = {}) {
    const raw = JSON.stringify({ op, input, ...extra });
    const now = String(Math.floor(Date.now() / 1000));
    const nonce = token();
    const proof = createHmac('sha256', identitySecret)
      .update(['ds-native-v1', issuer, target, clientId, now, nonce, raw].join('\n')).digest('base64url');
    return request(identityPath, JSON.parse(raw), { 'X-DS-Client': clientId, 'X-DS-Time': now,
      'X-DS-Nonce': nonce, 'X-DS-Proof': proof });
  }
  async function registerAndLink(username) {
    const registration = await identity('register', {
      username, secret: password, confirm_secret: password, terms_accepted: true, policy_versions: POLICY_VERSIONS,
    });
    assert.equal(registration.status, 201, JSON.stringify(registration.data));
    const linked = await identity('login', { username, secret: password }, { binding: token() });
    assert.equal(linked.status, 200, JSON.stringify(linked.data));
    assert.equal(linked.data.stage, 'authenticated');
    return linked.data.claims;
  }
  async function browserSession(username) {
    const login = await request('/api/login', { username, secret: password }, { Origin: issuer, 'User-Agent': 'Task31 local QA' });
    assert.equal(login.status, 200, JSON.stringify(login.data));
    assert.ok(login.data.session, 'canonical Aeris session');
    return { Origin: issuer, 'X-Session-Token': login.data.session };
  }
  async function eventFor(subject) {
    return db.prepare('SELECT * FROM aeris_ds_erasure_events WHERE subject=? AND audience_origin=?')
      .bind(subject, target).first();
  }
  async function dsLogin(username) {
    const response = await dsWorker.dispatchFetch(target + '/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: target, 'X-DS-CSRF': '1' },
      body: JSON.stringify({ username, secret: password }),
    });
    assert.equal(response.status, 200, await response.text());
    const cookie = response.headers.getSetCookie().find(line => line.startsWith('__Host-ds-session=')).split(';')[0];
    const session = await dsSession(cookie);
    assert.equal(session.status, 'authenticated');
    return { cookie, userId: session.userId };
  }
  async function dsSession(cookie, expectedStatus = 200) {
    const response = await dsWorker.dispatchFetch(target + '/api/auth/session', { headers: { Cookie: cookie } });
    assert.equal(response.status, expectedStatus);
    return response.json();
  }
  async function dsCallback(event) {
    const raw = JSON.stringify(event);
    const time = String(Math.floor(Date.now() / 1000));
    const proof = createHmac('sha256', erasureSecret)
      .update(['ds-account-erasure-v1', issuer, target, clientId, time, raw].join('\n')).digest('base64url');
    return dsWorker.dispatchFetch(target + callbackPath, { method: 'POST', body: raw, headers: {
      'Content-Type': 'application/json', 'X-DS-Client': clientId, 'X-DS-Proof': proof, 'X-DS-Time': time,
    } });
  }

  const ordinary = await registerAndLink('task31-close-delete');
  const control = await registerAndLink('task31-close-control');
  const linkedOrdinary = dsWorker ? await dsLogin('task31-close-delete') : null;
  const linkedControl = dsWorker ? await dsLogin('task31-close-control') : null;
  assert.equal((await identity('introspect', {}, { grant: ordinary.grant_id })).data.active, true);
  const headers = await browserSession('task31-close-delete');
  const wrong = await request('/api/account/delete', { secret: 'Incorrect-Task31-Password' }, headers);
  assert.equal(wrong.status, 400, JSON.stringify(wrong));
  assert.equal(wrong.data.code, 'security_verification_failed');
  assert.equal(await eventFor(ordinary.sub), null);
  const stepup = await request('/api/security/stepup', { password, scope: 'account_delete' }, headers);
  assert.equal(stepup.status, 200, JSON.stringify(stepup.data));
  const deleted = await request('/api/account/delete', { secret: password }, { ...headers, 'X-Aeris-Stepup': stepup.data.grant });
  assert.equal(deleted.status, 200, JSON.stringify(deleted.data));
  assert.equal(deleted.data.account_deleted, true);
  assert.equal((await identity('introspect', {}, { grant: ordinary.grant_id })).data.active, false);
  assert.equal((await identity('introspect', {}, { grant: control.grant_id })).data.active, true);

  for (let attempt = 0; attempt < 75 && !(await eventFor(ordinary.sub))?.attempt_count; attempt++) await setTimeout(80);
  const pending = await eventFor(ordinary.sub);
  assert.match(pending.event_id, /^[0-9a-f]{32}$/);
  assert.equal(pending.attempt_count, 1);
  assert.equal(pending.acknowledged_at, null);
  const event = { id: pending.event_id, issuer, subject: ordinary.sub, deletedAt: pending.deleted_at };
  assert.deepEqual(received[0], { path: callbackPath, method: 'POST', client: clientId, proofValid: true, event });

  await db.prepare('UPDATE aeris_ds_erasure_events SET next_attempt_at=0 WHERE sequence=?').bind(pending.sequence).run();
  receiverStatus = 200;
  const result = await runAccountErasureOutbox({ ...bindings, WYJ_DB: db });
  assert.deepEqual(result, { status: 'ok', acknowledged: 1, pending: 0 });
  assert.deepEqual(received[1], received[0], 'delivery retries retain immutable event identity');
  assert.ok((await eventFor(ordinary.sub)).acknowledged_at);
  assert.equal(await eventFor(control.sub), null);
  if (dsWorker) {
    const dsDb = await dsWorker.getD1Database('DB');
    const receipt = () => dsDb.prepare('SELECT * FROM ds_account_erasures WHERE id=?').bind(event.id).first();
    const completed = await receipt();
    assert.equal(completed.user_id, linkedOrdinary.userId);
    assert.ok(completed.completed_at);
    assert.equal((await dsDb.prepare('SELECT count(*) AS n FROM ds_sessions WHERE user_id=?')
      .bind(linkedOrdinary.userId).first()).n, 0);
    assert.deepEqual(await dsSession(linkedOrdinary.cookie, 401), { error: 'SESSION_INVALID' });
    assert.equal((await dsSession(linkedControl.cookie)).userId, linkedControl.userId);
    assert.equal((await dsCallback({ ...event, issuer: 'https://wrong-issuer.invalid' })).status, 401);
    assert.equal((await dsCallback({ ...event, subject: control.sub })).status, 409);
    assert.equal((await dsCallback(event)).status, 200);
    assert.deepEqual(await receipt(), completed);
    assert.equal(await dsDb.prepare('PRAGMA foreign_key_check').first(), null);
  }

  await db.prepare(`INSERT INTO aeris_ds_erasure_events (event_id,issuer,client_id,audience_origin,subject,deleted_at)
    VALUES(?,?,?,?,?,?)`).bind(randomBytes(16).toString('hex'), issuer, clientId, 'https://other-branch.pages.dev',
    ordinary.sub, pending.deleted_at).run();
  const snapshot = await identity('account_erasure_events', { after: 0 });
  assert.equal(snapshot.status, 200, JSON.stringify(snapshot.data));
  assert.deepEqual(snapshot.data, { events: [{ sequence: pending.sequence, ...event }],
    nextAfter: pending.sequence, through: pending.sequence });
  assert.equal((await identity('account_erasure_events', { after: 0, through: pending.sequence + 100 })).status, 400);
  assert.equal((await request(identityPath, { op: 'account_erasure_events', input: { after: 0 } })).status, 401);

  await db.prepare("UPDATE task25_feature_flags SET enabled=1, kill_switch=0 WHERE flag_key='task30_privacy_v1'").run();
  const privacyHeaders = await browserSession('task31-close-control');
  const scope = { scope_type: 'account', categories: ['account_security'] };
  const previewPath = '/api/privacy/v1/erasure/preview';
  const commitPath = '/api/privacy/v1/erasure/commit';
  let readFundedBalance;
  const stale = await request(previewPath, scope, privacyHeaders);
  assert.equal(stale.status, 200, JSON.stringify(stale));
  assert.equal(stale.data.preview.ds_wallet_acknowledgement_required, undefined);
  if (dsWorker) readFundedBalance = await fundDsWallet(dsWorker, linkedControl.userId);
  else {
    walletAcknowledgementRequired.add(control.sub);
    walletRevisions.set(control.sub, token());
  }
  const oldClient = await request('/api/security/stepup', { password, scope: 'account_delete' }, privacyHeaders);
  const legacy = await request('/api/account/delete', { secret: password },
    { ...privacyHeaders, 'X-Aeris-Stepup': oldClient.data.grant });
  assert.equal(legacy.status, 409, JSON.stringify(legacy));
  assert.equal(legacy.data.code, 'ds_erasure_wallet_confirmation_required');
  assert.equal(await eventFor(control.sub), null);
  const verify = await request('/api/security/stepup', { password, scope: 'privacy_account_delete' }, privacyHeaders);
  assert.equal(verify.status, 200, JSON.stringify(verify));
  const stepupHeaders = { ...privacyHeaders, 'X-Aeris-Stepup': verify.data.grant };
  const bare = { ...scope, confirmation_text: 'DELETE ACCOUNT' };
  const changed = await request(commitPath, { ...bare, preview_request_id: stale.data.preview.request_id,
    ds_wallet_acknowledged: true }, stepupHeaders);
  assert.equal(changed.status, 409, JSON.stringify(changed));
  assert.equal(changed.data.code, 'ds_erasure_wallet_confirmation_required');
  const confirmed = await request(previewPath, scope, privacyHeaders);
  assert.equal(confirmed.status, 200, JSON.stringify(confirmed));
  assert.equal(confirmed.data.preview.ds_wallet_acknowledgement_required, true);
  let approvedWarning = { preview_request_id: confirmed.data.preview.request_id, ds_wallet_acknowledged: true };
  assert.equal(confirmed.data.preview.ds_wallet_revision, undefined);
  const storedPreview = await db.prepare("SELECT preview_json FROM task30_erasure_requests WHERE id=? AND mode='preview'")
    .bind(approvedWarning.preview_request_id).first('preview_json');
  assert.match(JSON.parse(storedPreview).ds_wallet_revision, /^[A-Za-z0-9_-]{43}$/u);
  const missing = await request(commitPath, { ...bare, preview_request_id: approvedWarning.preview_request_id }, stepupHeaders);
  assert.equal(missing.status, 409, JSON.stringify(missing));
  assert.equal(missing.data.code, 'ds_erasure_wallet_confirmation_required');
  walletUnavailable = true;
  const unavailable = await request(commitPath, { ...bare, ...approvedWarning }, stepupHeaders);
  assert.equal(unavailable.status, 503, JSON.stringify(unavailable));
  assert.equal(unavailable.data.code, 'ds_erasure_wallet_unavailable');
  assert.equal(await eventFor(control.sub), null);
  assert.equal((await identity('introspect', {}, { grant: control.grant_id })).data.active, true);
  walletUnavailable = false;
  if (dsWorker) readFundedBalance = await fundDsWallet(dsWorker, linkedControl.userId, 'additional', 2000000);
  else walletRevisions.set(control.sub, token());
  const stillPositiveChanged = await request(commitPath, { ...bare, ...approvedWarning }, stepupHeaders);
  assert.equal(stillPositiveChanged.status, 409, JSON.stringify(stillPositiveChanged));
  assert.equal(stillPositiveChanged.data.code, 'ds_erasure_wallet_confirmation_required');
  assert.equal(await eventFor(control.sub), null);
  const fresh = await request(previewPath, scope, privacyHeaders);
  assert.equal(fresh.status, 200, JSON.stringify(fresh));
  assert.equal(fresh.data.preview.ds_wallet_acknowledgement_required, true);
  approvedWarning = { preview_request_id: fresh.data.preview.request_id, ds_wallet_acknowledged: true };
  const closed = await request(commitPath, { ...bare, ...approvedWarning }, stepupHeaders);
  assert.equal(closed.status, 200, JSON.stringify(closed.data));
  assert.equal(closed.data.account_deleted, true);
  assert.ok(await eventFor(control.sub));
  assert.deepEqual(walletLookups[0], { input: { issuer, subject: ordinary.sub }, signed: true });
  assert.deepEqual(walletLookups.at(-1), { input: { issuer, subject: control.sub }, signed: true });
  assert.ok(walletLookups.every(({ input, signed }) => signed && Object.keys(input).sort().join() === 'issuer,subject'));
  assert.ok(walletPreparations.every(({ input, signed }) => signed
    && Object.keys(input).sort().join() === 'acknowledged,intentId,issuer,subject,walletRevision'));
  const committed = await db.prepare("SELECT preview_json FROM task30_erasure_requests WHERE id=? AND mode='commit'")
    .bind(closed.data.request.id).first('preview_json');
  assert.deepEqual(JSON.parse(committed), approvedWarning);
  assert.deepEqual((await identity('account_erasure_events', { after: pending.sequence, through: pending.sequence })).data,
    { events: [], nextAfter: pending.sequence, through: pending.sequence });
  assert.equal((await identity('account_erasure_events', { after: pending.sequence })).data.events[0].subject, control.sub);
  if (dsWorker) {
    for (let attempt = 0; attempt < 75 && !(await eventFor(control.sub))?.acknowledged_at; attempt++) await setTimeout(80);
    assert.ok((await eventFor(control.sub)).acknowledged_at, 'privacy center closure reaches DS');
    assert.deepEqual(await dsSession(linkedControl.cookie, 401), { error: 'SESSION_INVALID' });
    assert.deepEqual(await readFundedBalance(), { paid_micros: 2000000, gift_micros: 0 });
    const dsDb = await dsWorker.getD1Database('DB');
    const consent = await dsDb.prepare('SELECT enabled, automatic FROM ds_wallet_spending_consent WHERE user_id=?')
      .bind(linkedControl.userId).first();
    assert.deepEqual(consent, { enabled: 0, automatic: 0 });
  }

  const race = await registerAndLink('task31-close-race');
  const linkedRace = dsWorker ? await dsLogin('task31-close-race') : null;
  const raceHeaders = await browserSession('task31-close-race');
  const raceVerification = await request('/api/security/stepup', { password, scope: 'account_delete' }, raceHeaders);
  assert.equal(raceVerification.status, 200, JSON.stringify(raceVerification));
  fundAfterStatus = { subject: race.sub, async fund() {
    if (dsWorker) await fundDsWallet(dsWorker, linkedRace.userId, 'between-check-and-prepare');
    else {
      walletAcknowledgementRequired.add(race.sub);
      walletRevisions.set(race.sub, token());
    }
  } };
  const detected = await request('/api/account/delete', { secret: password },
    { ...raceHeaders, 'X-Aeris-Stepup': raceVerification.data.grant });
  assert.equal(detected.status, 409, JSON.stringify(detected));
  assert.equal(detected.data.code, 'ds_erasure_wallet_confirmation_required');
  assert.equal(fundAfterStatus, undefined);
  assert.equal(await eventFor(race.sub), null);
  assert.equal(await db.prepare('SELECT deleted FROM task12_users WHERE id=?').bind(race.sub).first('deleted'), 0);
  const admin = { id: 'synthetic-admin', username: 'synthetic-admin', assigned_admin_role: 'admin' };
  await assert.rejects(adminDeleteUser(db, admin, race.sub, bindings), error => error.code === 'ds_erasure_wallet_review_required');
  assert.equal(await eventFor(race.sub), null);
  const expired = accountErasureWalletGuards(db, race.sub, await accountErasureWalletLink(db, bindings, race.sub),
    { expiresAt: Math.floor(Date.now() / 1000) - 1 });
  await assert.rejects(db.batch([db.prepare('UPDATE task12_users SET deleted=1 WHERE id=?').bind(race.sub), ...expired]));
  assert.equal(await eventFor(race.sub), null);

  const noLink = await identity('register', { username: 'task31-close-unlinked', secret: password,
    confirm_secret: password, terms_accepted: true, policy_versions: POLICY_VERSIONS });
  assert.equal(noLink.status, 201, JSON.stringify(noLink));
  const noLinkHeaders = await browserSession('task31-close-unlinked');
  const noLinkStepup = await request('/api/security/stepup', { password, scope: 'account_delete' }, noLinkHeaders);
  assert.equal(noLinkStepup.status, 200, JSON.stringify(noLinkStepup));
  const callsBefore = walletLookups.length + walletPreparations.length;
  const unlinkedDeleted = await request('/api/account/delete', { secret: password },
    { ...noLinkHeaders, 'X-Aeris-Stepup': noLinkStepup.data.grant });
  assert.equal(unlinkedDeleted.status, 200, JSON.stringify(unlinkedDeleted));
  assert.equal(unlinkedDeleted.data.account_deleted, true);
  assert.equal(walletLookups.length + walletPreparations.length, callsBefore);

  const firstLinkUsername = 'task31-close-first-link';
  const registered = await identity('register', { username: firstLinkUsername, secret: password,
    confirm_secret: password, terms_accepted: true, policy_versions: POLICY_VERSIONS });
  assert.equal(registered.status, 201, JSON.stringify(registered));
  const firstLinkUser = await db.prepare('SELECT id FROM task12_users WHERE username_normalized=?').bind(firstLinkUsername).first('id');
  const beforeLink = await accountErasureWalletLink(db, bindings, firstLinkUser);
  assert.equal(beforeLink.linked, false);
  const grant = await identity('login', { username: firstLinkUsername, secret: password }, { binding: token() });
  assert.equal(grant.status, 200, JSON.stringify(grant));
  assert.equal(grant.data.claims.sub, firstLinkUser);
  await assert.rejects(db.batch([db.prepare('UPDATE task12_users SET deleted=1 WHERE id=?').bind(firstLinkUser),
    ...accountErasureWalletGuards(db, firstLinkUser, beforeLink)]));
  assert.equal(await db.prepare('SELECT deleted FROM task12_users WHERE id=?').bind(firstLinkUser).first('deleted'), 0);
  assert.equal(await eventFor(firstLinkUser), null);
  await adminDeleteUser(db, admin, firstLinkUser, bindings);
  assert.equal(await db.prepare('SELECT deleted FROM task12_users WHERE id=?').bind(firstLinkUser).first('deleted'), 1);
  assert.ok(await eventFor(firstLinkUser));
  assert.equal(await db.prepare('PRAGMA foreign_key_check').first(), null);
});
