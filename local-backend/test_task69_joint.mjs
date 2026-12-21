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
    const { walletV1, aiV1 } = await load(wallet, 'functions/_lib/task68-wallet.mjs');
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
        TASK70_AI_ENABLED: 'true', DS_ENV: 'local', DS_AERIS_SSO_ENABLED: 'true', DS_AUTH_ORIGIN: target, AERIS_ISSUER: issuer,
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
      assert.ok([target+'/api/internal/aeris-wallet/v1',target+'/api/internal/aeris-ai/v1'].includes(url));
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
    if (process.env.TASK70_JOINT) {
      const intent = { action:'dispatch',subject,id:'a'.repeat(64),paidMember:true,model:'gpt-5.4-mini',input:100,output:20 };
      const { aiSettings, metered } = await import('../functions/_lib/task70-ai.mjs');
      const ctx = { env:{...env,WYJ_DB:db,TASK70_AI_ENABLED:'true',TASK70_PAID_ENABLED:'true'},data:{requestId:'denied'} };
      const actor = {id:subject};
      const status = async changes => (await aiSettings(ctx,actor,changes,'zh-CN')).options.find(o=>o.id===intent.model);
      const pending = await status();
      assert.equal(pending.reason,null);
      assert.equal(pending.notice,'gpt_pending');
      assert.equal((await aiV1(env,intent)).error,'gpt_price');
      await remote.prepare(`INSERT INTO ds_openai_price_versions(model_external_id,version,input_micros_per_million,
        cached_input_micros_per_million,output_micros_per_million,context_tokens,max_output_tokens,source_url,verified_at)
        VALUES('gpt-5.4-mini','joint',750000,75000,4500000,10000,1000,'https://developers.openai.com/api/docs/pricing',unixepoch()-10)`).run();
      await remote.prepare(`INSERT INTO ds_openai_budget_periods(id,organization_id,project_id,starts_at,ends_at,granted_micros,
        balance_verified_at,monthly_budget_micros,daily_budget_micros,request_limit_micros,max_concurrent,enabled)
        VALUES('test','org-fixture','proj_fixture',unixepoch()-60,unixepoch()+600,100000000,unixepoch()-10,100000000,5000000,500000,2,1)`).run();
      const invalid = {...env,DS_SHARED_WALLET_SECRET:randomBytes(32).toString('base64url')};
      assert.equal((await aiV1(invalid,intent)).error,'UNAVAILABLE');
      assert.equal((await status()).notice,'gpt_price');
      await remote.prepare("UPDATE ds_openai_budget_periods SET ends_at=unixepoch()-1").run();
      const option = await status({model:intent.model,automatic:true,limitMicros:null,revision:0});
      assert.equal(option.notice,'gpt_exhausted');
      assert.equal(option.reason,null);
      assert.equal(await db.prepare('SELECT model FROM task70_preferences WHERE subject=?').bind(subject).first('model'),intent.model);
      const before = await walletV1(env,{subject,action:'balance'});
      await assert.rejects(metered(ctx,actor,'learning',intent.model,{messages:[],max_tokens:10}),/gpt_exhausted/);
      assert.equal(await db.prepare('SELECT COUNT(*) n FROM task70_ai').first('n'),0);
      assert.equal(await remote.prepare('SELECT COUNT(*) n FROM ds_openai_usage_reservations').first('n'),0);
      assert.deepEqual(await walletV1(env,{subject,action:'balance'}),before);
      await remote.prepare("UPDATE ds_openai_budget_periods SET ends_at=unixepoch()+600").run();
      assert.equal((await aiV1(env,intent)).ok,true);
      assert.equal((await aiV1(env,intent)).ok,false);
      assert.equal((await aiV1(env,{ ...intent,action:'finish',input:40,cached:0,output:2,reasoning:0,upstream:'resp_joint' })).usdMicros,39);
      const ports={db,env:{...env,TASK70_PAID_ENABLED:'true'},walletV1,membershipForBilling,now:Date.now,
        aiCatalog:(lines,now)=>lines.map((line,i)=>({...line,policy:'aeris-cost.v1',currency:'USD',version:'fixture',
          rateId:'synthetic',effectiveFrom:now,validUntil:now+60000,verifiedAt:now,retrievedAt:now,snapshotSha256:'a'.repeat(64),
          sourceUrl:'https://developers.cloudflare.com/workers-ai/platform/pricing/index.md',
          microsPerUnit:{numerator:i?'2253':'293',denominator:'1000'}})),
        fixing:()=>({id:'fixture',source:'synthetic',observationDate:'2026-12-19',numerator:'7',denominator:'1',
          effectiveFrom:Date.now()-60000,validUntil:Date.now()+60000})};
      await metered({data:{requestId:'joint'}},{id:subject},'learning','@cf/meta/llama-3.3-70b-instruct-fp8-fast',
        null,{cached:{input:100,output:10}},ports);
      assert.equal((await walletV1(env,{subject,action:'balance'})).paidMicros,419);
      assert.equal(await db.prepare('SELECT count(*) n FROM task27_notifications').first('n'),2);
    }

    // Task72: even a paid member pays twice the prorated price, through the single DS ledger.
    const { expansionService } = await import('../functions/_lib/task72-renewals.mjs');
    const time=Date.now();
    await db.exec("UPDATE task71_control SET enabled=1");
    await db.prepare("INSERT INTO task72_cycles VALUES('fixture',?,?,?,?,?)")
      .bind(time-3600000,time+3600000,'a'.repeat(64),time,time+3600000).run();
    const storage=expansionService({db,env:{...env,WYJ_DB:db,TASK72_STORAGE:'1',TASK72_BILLING:'1',TASK72_METERING:'1'},now:()=>time,
      catalog:(_,scopes,now)=>scopes.map(scope=>({...scope,policy:'aeris-cost.v1',currency:'CNY',
        version:'synthetic',rateId:'synthetic',effectiveFrom:now,validUntil:now+60000,
        verifiedAt:now,retrievedAt:now,snapshotSha256:'b'.repeat(64),
        sourceUrl:'https://developers.cloudflare.com/r2/pricing/index.md',
        microsPerUnit:{numerator:'10',denominator:'1'}}))},subject);
    // A real Task67 lifetime grant covers 30 GB. For 1 GB more, half a
    // cycle at 10 micros per GB costs 8 micros with the membership discount.
    await db.prepare("INSERT INTO task71_remote VALUES('fixture-meter',?,'library',31000000000,'stored',1)").bind(subject).run();
    const demand=await storage.quote('meter',0);
    assert.equal(demand.bytes,1e9);
    assert.equal(demand.multiplierTenths,16);
    assert.equal(demand.amountMicros,8);
    await db.exec("UPDATE task71_remote SET state='released' WHERE operation_id='fixture-meter'");
    const preview=await storage.quote('fixed',0,'zh',false,10);
    assert.equal(preview.multiplierTenths,20);
    assert.equal(preview.amountMicros,100);
    assert.equal((await storage.confirm(preview.id)).state,'applied');
    await assert.rejects(storage.confirm(demand.id),/PLAN_CHANGED/);
    assert.equal((await storage.confirm(preview.id)).state,'applied');
    assert.equal((await walletV1(env,{subject,action:'balance'})).paidMicros,process.env.TASK70_JOINT?319:900);
    assert.equal(await db.prepare('SELECT count(*) n FROM task27_notifications').first('n'),process.env.TASK70_JOINT?3:2);
    assert.equal(await db.prepare('SELECT SUM(bytes) n FROM task71_grants WHERE subject=?').bind(subject).first('n'),10e9);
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
