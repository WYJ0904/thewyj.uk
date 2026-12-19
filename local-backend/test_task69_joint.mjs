// Opt-in integration with the actual Task67/68 branches, isolated D1 only.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resourceBilling } from '../functions/_lib/task69-billing.mjs';

const { TASK67_AERIS: membership, TASK68_AERIS: wallet, TASK68_DS: ds } = process.env;
test('Task67 trusted grant → Task69 → Task68 signed DS wallet → inbox → compensation',
  { skip: !(membership && wallet && ds) }, async t => {
    const load = (root, file) => import(pathToFileURL(join(root, file)));
    const { membershipForBilling } = await load(membership, 'functions/_lib/task67-entitlements.mjs');
    const { walletV1 } = await load(wallet, 'functions/_lib/task68-wallet.mjs');
    const { applyFixtureMigrations } = await load(ds, 'scripts/db/task27/schema.mjs');
    const requireDS = createRequire(join(ds, 'package.json'));
    const { Miniflare, convertV4MiniflareOptions } = requireDS('miniflare');
    const { build } = requireDS('esbuild');
    const bundle = await build({ stdin: { resolveDir: ds, loader: 'ts', contents:
      'import {onRequest} from "./functions/api/[[path]].ts"; export default {fetch(request,env){return onRequest({request,env})}}' },
      bundle: true, write: false, platform: 'neutral', format: 'esm', mainFields: ['module', 'main'] });
    const issuer = 'http://127.0.0.1:8381', target = 'http://127.0.0.1:8380', client = 'task69-test';
    const secret = randomBytes(32).toString('base64url');
    const mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script: bundle.outputFiles[0].text,
      compatibilityDate: '2026-11-18', d1Databases: { DB: randomUUID(), AERIS: randomUUID() }, bindings: {
        DS_ENV: 'local', DS_AERIS_SSO_ENABLED: 'true', DS_AUTH_ORIGIN: target, AERIS_ISSUER: issuer,
        AERIS_CLIENT_ID: client, AERIS_CLIENT_SECRET: randomBytes(32).toString('base64url'),
        DS_SHARED_WALLET_ENABLED: 'true', DS_SHARED_WALLET_SECRET: secret, DS_WALLET_CHARGING_ENABLED: 'true',
      }, outboundService() { throw Error('No external I/O'); } }));
    t.after(() => mf.dispose());
    const db = await mf.getD1Database('AERIS');
    const remote = await mf.getD1Database('DB');
    const root = new URL('../cloudflare/migrations/', import.meta.url);
    const files = (await readdir(root)).filter(n => n.endsWith('.sql'));
    const extra = '0068_task67_membership.sql';
    if (!files.includes(extra)) files.push(extra);
    for (const name of files.sort()) {
      const sql = await readFile(name === extra ? join(membership, 'cloudflare/migrations', name) : new URL(name, root), 'utf8');
      await db.exec(sql.replace(/^\s*--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\r?\n/g, ' '));
    }
    const subject = 'test-user';
    const at = new Date().toISOString();
    await db.prepare(`INSERT INTO task12_users(id,username,username_normalized,registered_at,created_at,updated_at)
      VALUES(?1,?1,?1,?2,?2,?2)`).bind(subject, at).run();
    await db.prepare(`INSERT INTO task13_user_memberships(id,user_id,plan_code,starts_at,is_lifetime,created_at,updated_at)
      VALUES('grant',?1,'all_access_lifetime',?2,1,?2,?2)`).bind(subject, at).run();
    await applyFixtureMigrations(remote, '0092_ds_wallet_failed_call_decisions.sql');
    await remote.prepare("INSERT INTO users(id,status) VALUES('owner','active'),('staff','active')").run();
    await remote.prepare("INSERT INTO aeris_identities VALUES(?,?,'owner')").bind(issuer, subject).run();
    await remote.prepare(`INSERT INTO ds_wallet_postings(id,user_id,kind,debit_account,credit_account,
      amount_micros,evidence_digest,created_at,operation_key,business_ref,actor_id,reason,gift_micros)
      VALUES('seed','owner','adjustment','wallet_adjustments','prepaid_liability',1000,lower(hex(randomblob(32))),
      ?,'seed','seed','staff','synthetic',0)`).bind(Date.now()).run();
    await applyFixtureMigrations(remote);
    const env = { WYJ_ENVIRONMENT: 'development', AERIS_DS_SSO_ENABLED: 'true', AERIS_DS_SSO_ISSUER: issuer,
      AERIS_DS_SSO_ORIGIN: target, AERIS_DS_SSO_CLIENT_ID: client, DS_SHARED_WALLET_ENABLED: 'true', DS_SHARED_WALLET_SECRET: secret };
    t.mock.method(globalThis, 'fetch', (url, init) => {
      assert.equal(url, target + '/api/internal/aeris-wallet/v1');
      return mf.dispatchFetch(url, init);
    });
    const api = resourceBilling({ db, env, walletV1, membershipForBilling,
      catalog: (_, scopes, now) => scopes.map(scope => ({ ...scope, policy: 'aeris-cost.v1', currency: 'CNY',
        version: 'synthetic', rateId: 'synthetic', effectiveFrom: now, validUntil: now + 60000,
        verifiedAt: now, retrievedAt: now, snapshotSha256: 'a'.repeat(64),
        sourceUrl: 'https://api-docs.deepseek.com/zh-cn/quick_start/pricing.md',
        microsPerUnit: { numerator: '1', denominator: '1' } })) }, subject, 'aeris');
    const order = { operationId: 'joint', orderId: 'order-joint', resource: 'ai', thinking: 'off',
      lines: [{ provider: 'deepseek', model: 'deepseek-flash', service: 'chat', meter: 'output', unit: 'token', maxUnits: 100 }] };
    assert.equal((await api.quote(order)).maximum, 160);
    assert.equal((await api.reserve('joint')).state, 'reserved');
    assert.equal((await api.dispatch('joint')).canSend, true);
    const result = { outcome: 'failed', usage: [{ units: 50, actualMicros: 50, receiptId: 'fixture' }] };
    assert.equal((await api.settle('joint', result)).collected, 80);
    assert.equal((await api.reconcile('joint', result)).walletMatches, true);
    assert.equal((await walletV1(env, { subject, action: 'balance' })).paidMicros, 920);
    assert.equal((await api.refund('joint')).refunded, 80);
    assert.equal((await walletV1(env, { subject, action: 'balance' })).paidMicros, 1000);
    assert.equal(await db.prepare('SELECT count(*) n FROM task27_notifications').first('n'), 1);

    // Task72: even a paid member pays twice the prorated price, through the single DS ledger.
    const { expansionService } = await import('../functions/_lib/task72-renewals.mjs');
    const time=Date.now();
    await db.exec("UPDATE task71_control SET enabled=1");
    await db.exec("INSERT INTO task72_offers VALUES('fixture','fixed',1000000000,1)");
    await db.prepare("INSERT INTO task72_cycles VALUES('fixture',?,?,?,?,?)")
      .bind(time-3600000,time+3600000,'a'.repeat(64),time,time+3600000).run();
    const storage=expansionService({db,env:{...env,TASK72_STORAGE:'1',TASK72_BILLING:'1'},now:()=>time,
      catalog:(_,scopes,now)=>scopes.map(scope=>({...scope,policy:'aeris-cost.v1',currency:'CNY',
        version:'synthetic',rateId:'synthetic',effectiveFrom:now,validUntil:now+60000,
        verifiedAt:now,retrievedAt:now,snapshotSha256:'b'.repeat(64),
        sourceUrl:'https://developers.cloudflare.com/r2/pricing/index.md',
        microsPerUnit:{numerator:'100',denominator:'1'}}))},subject);
    const preview=await storage.quote('fixture',0);
    assert.equal(preview.amountMicros,100);
    assert.equal((await storage.confirm(preview.id)).state,'applied');
    assert.equal((await storage.confirm(preview.id)).state,'applied');
    assert.equal((await walletV1(env,{subject,action:'balance'})).paidMicros,900);
    assert.equal(await db.prepare('SELECT count(*) n FROM task27_notifications').first('n'),2);
    assert.equal(await db.prepare('SELECT SUM(bytes) n FROM task71_grants WHERE subject=?').bind(subject).first('n'),1e9);
  });

test('DS reviewed peak adapter → resource.v1, without a second markup or Aeris discount',
  { skip: !process.env.TASK69_DS }, async () => {
    const root = process.env.TASK69_DS;
    const { build } = createRequire(join(root, 'package.json'))('esbuild');
    const bundle = await build({ entryPoints: [join(root, 'server/ds-pricing/task69.ts')],
      bundle: true, write: false, platform: 'node', format: 'esm' });
    const { peakResourceRate } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
    const { lockQuote, resourceRequest } = await import('../functions/_lib/task69-pricing.mjs');
    const at = Date.now();
    const meter = { provider: 'deepseek', model: 'deepseek-flash', service: 'chat_completions', meter: 'uncached_input', unit: 'token' };
    const receipt = { sourceUrl: 'https://api-docs.deepseek.com/zh-cn/quick_start/pricing.md',
      retrievedAt: at, snapshotSha256: 'a'.repeat(64) };
    const version = { id: 'fixture', meter, effectiveFrom: at, effectiveUntil: at + 60000, reviewedAt: at,
      currency: { code: 'CNY', minorUnitExponent: 2 }, review: 'verified_complete',
      terms: { kind: 'priced', rates: ['1', '3'].map(numerator => ({ basis: 'list', id: 'rate' + numerator,
        priceMinorUnits: { numerator, denominator: '1' }, priceForUnits: '10000', receipt })) } };
    const request = resourceRequest({ product: 'ds', resource: 'ai', thinking: 'off',
      lines: [{ ...meter, meter: 'cached_input', maxUnits: 10 }] });
    const quote = await lockQuote({ catalog: (_, scopes) => scopes.map(s => peakResourceRate([version], null, s, at)) },
      'subject', request, at);
    assert.equal(quote.estimate.dueMicros, 60);
    assert.equal(quote.rates[0].rateId, 'rate3');
  });
