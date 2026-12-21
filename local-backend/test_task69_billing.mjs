import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { Miniflare } from 'miniflare';
import { resourceBilling } from '../functions/_lib/task69-billing.mjs';
import { billingHelp, billingError } from '../functions/_lib/task69-messages.mjs';
import { task32ResourceCatalog } from '../functions/_lib/task69-catalog.mjs';
import { referenceRate } from '../functions/_lib/finance-fx.mjs';

const mf = new Miniflare({ modules: true, script: 'export default {}', d1Databases: ['DB'] });
const db = await mf.getD1Database('DB');
const start = Date.parse('2026-12-19T13:00:00Z');
before(async () => {
  const root = new URL('../cloudflare/migrations/', import.meta.url);
  for (const name of (await readdir(root)).filter(n => n.endsWith('.sql')).sort()) {
    const sql = await readFile(new URL(name, root), 'utf8');
    await db.exec(sql.replace(/^\s*--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\r?\n/g, ' '));
  }
});
after(() => mf.dispose());

const line = { provider: 'google', model: 'synthetic', service: 'generate_content', meter: 'uncached_input',
  unit: 'token', maxUnits: 10 };
const request = (id, options) => ({ operationId: id, orderId: 'order-' + id, resource: 'ai',
  lines: [line], thinking: 'off', locale: 'ja', ...options });
const success = units => ({ outcome: 'success', usage: [{ units }] });
const actual = (units, actualMicros, outcome = 'success') => ({ outcome, usage: [{ units, actualMicros, receiptId: 'proof' }] });

async function fixture(subject, balance = 1000) {
  await db.prepare(`INSERT INTO task12_users(id,username,username_normalized,registered_at,created_at,updated_at)
    VALUES(?1,?1,?1,'x','x','x')`).bind(subject).run();
  const f = { time: start, member: false, version: 'v1', rate: '7', balance, lost: '', debits: 0, calls: 0 };
  const ops = new Map();
  const fail = error => ({ ok: false, error, retryable: false });
  async function walletV1(_, p) {
    assert.equal(p.subject, subject);
    f.calls++;
    const { operationId: id, action } = p;
    let op = ops.get(id);
    if (!op && action !== 'reserve') return fail('NOT_FOUND');
    if (!op) {
      assert.match(p.modelId ?? 'resource', /^[A-Za-z0-9._:/-]{1,128}$/);
      if (f.balance < p.amountMicros) return fail('INSUFFICIENT_FUNDS');
      f.balance -= p.amountMicros;
      op = { ...p, ok: true, state: 'reserved' };
      ops.set(id, op);
    }
    if (op.state === 'reserved' && op.expiresAt <= f.time) {
      op.state = 'expired'; f.balance += op.amountMicros; op.amountMicros = 0;
    }
    if (action === 'dispatch' && op.state === 'reserved') op.state = 'dispatched';
    if (action === 'release' && ['reserved','dispatched'].includes(op.state)) {
      op.state = 'released'; f.balance += op.amountMicros; op.amountMicros = 0;
    }
    if (action === 'settle' && op.state === 'dispatched') {
      assert.ok(p.amountMicros <= op.amountMicros);
      f.debits++; f.balance += op.amountMicros - p.amountMicros;
      op.amountMicros = p.amountMicros; op.state = 'settled';
    }
    if (action === 'refund' && op.state === 'settled') {
      f.balance += op.amountMicros; op.state = 'refunded';
    }
    assert.ok(f.balance >= 0);
    if (f.lost === action) { f.lost = ''; return { ok: false, error: 'UNAVAILABLE', retryable: true }; }
    return { ...op, paidMicros: op.amountMicros, giftMicros: 0, ...f.tamper };
  }
  const fixing = () => ({ id: 'fx-' + f.rate, source: 'fixture', observationDate: '2026-12-19',
    numerator: f.rate, denominator: '1', effectiveFrom: start, validUntil: start + 86400000 });
  f.ports = { db, walletV1, dsWallet: walletV1, now: () => f.time, fixing,
    membershipForBilling: async (_, userId) => ({ version: 'membership.v1', userId, paidMember: f.member, asOf: new Date(f.time).toISOString() }),
    catalog: (product, scopes) => scopes.map(scope => ({ ...scope, version: f.version, rateId: 'list',
      sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing', snapshotSha256: 'a'.repeat(64),
      verifiedAt: start, retrievedAt: start, effectiveFrom: start, validUntil: start + 86400000, currency: 'USD',
      microsPerUnit: { numerator: '1', denominator: '1' }, policy: product === 'ds' ? 'ds-peak.v1' : 'aeris-cost.v1',
      fx: product === 'ds' ? fixing() : null, ...f.override })) };
  f.api = resourceBilling(f.ports, subject, 'aeris');
  f.ds = resourceBilling(f.ports, subject, 'ds');
  f.inbox = async () => (await db.prepare('SELECT * FROM task27_notifications WHERE user_id=?').bind(subject).all()).results;
  return f;
}

async function send(api, id, options) {
  await api.quote(request(id, options));
  await api.reserve(id);
  assert.equal((await api.dispatch(id)).canSend, true);
}

test('Task32 reviewed rates and real finance parser/cache, fractional micros rounded only after addition', async () => {
  const f = await fixture('catalog');
  delete f.ports.catalog;
  delete f.ports.fixing;
  const options = { now: start, fetcher: async () => Response.json({ date: '2026-12-18', base: 'USD', quote: 'CNY', rate: 7.125 }) };
  await referenceRate(db, 'USD', 'CNY', '2026-12-19', options);
  const input = { ...line, provider: 'cloudflare', model: '@cf/baai/bge-m3', service: 'workers_ai', maxUnits: 1 };
  const output = { ...input, meter: 'cached_input' };
  await send(f.api, 'c1', { lines: [input, output] });
  const row = await f.api.settle('c1', { outcome: 'success', usage: [{ units: 1 }, { units: 1 }] });
  assert.equal(row.collected, 1);
  assert.equal(row.quote.rates[0].fx.numerator, '7125');
  const previous=task32ResourceCatalog('aeris',[input],start)[0];
  assert.equal(previous.validUntil,Date.parse('2027-01-01'));
  const renewed=task32ResourceCatalog('aeris',[input],Date.parse('2027-01-05'))[0];
  assert.notEqual(previous.version,renewed.version);
  assert.equal(previous.snapshotSha256,renewed.snapshotSha256);
  assert.equal(renewed.validUntil,Date.parse('2027-02-01'));
  assert.deepEqual(task32ResourceCatalog('aeris',[{provider:'cloudflare',service:'r2',model:null,meter:'standard_storage',unit:'GB-month'}],Date.parse('2027-01-05'))[0].microsPerUnit,{numerator:'15000000',denominator:'1000'});
  assert.throws(() => task32ResourceCatalog('aeris', [input], Date.parse('2027-02-01')), /UNVERIFIED/);
  assert.throws(() => task32ResourceCatalog('aeris', [{ ...input, model: 'missing' }], start), /UNVERIFIED/);
  for (const [service, meter, unit] of [['r2','standard_storage','GB-month'],['d1','read','row']])
    assert.equal(task32ResourceCatalog('aeris', [{ provider: 'cloudflare', service, meter, unit, model: null }], start)[0].currency, 'USD');
});

test('membership is server-only, price and FX replay frozen, capacity/expansion and DS excluded', async () => {
  const f = await fixture('prices');
  const a = f.api;
  assert.equal((await a.quote(request('p0', { paidMember: true }))).maximum, 140);
  f.member = true;
  await send(a, 'p1');
  f.version = 'v2'; f.rate = '8'; f.member = false;
  const row = await a.settle('p1', success(5));
  assert.equal(row.quote.rates[0].version, 'v1');
  assert.equal(row.collected, 56);
  assert.equal(row.result.discountMicros, 14);
  assert.equal(row.result.costKind, 'estimated');
  f.member = true;
  for (const resource of ['capacity', 'expansion']) {
    const next = await a.quote(request(resource, { resource, lines: [{ ...line, model: null, meter: 'storage', unit: 'GB-month' }] }));
    assert.equal(next.maximum, 160);
    assert.equal(next.quote.rates[0].version, 'v2');
  }
  f.ports.membershipForBilling = () => null;
  await assert.rejects(a.quote(request('p2')), /MEMBERSHIP/);
  await send(f.ds, 'p3');
  assert.equal((await f.ds.settle('p3', actual(5, 1))).collected, 80);
  await assert.rejects(a.read('p3'), /NOT_FOUND/);
  const bill = await a.reconcile('p1', actual(5, 4));
  assert.equal(bill.varianceMicros, -7);
  assert.equal(bill.walletMatches, true);
  assert.equal(bill.dueDifferenceMicros, -11);
  await assert.rejects(a.reconcile('p1', actual(5, 3)), /BILL_CONFLICT/);
  assert.equal((await a.read('p1')).collected, 56);
});

test('zero cap, automatic opt-out, free units and independent product limits', async () => {
  const f = await fixture('limits');
  const a = f.api;
  assert.deepEqual(await a.policy(), { automatic: true, limitMicros: null, committedMicros: 0, revision: 0 });
  await a.setPolicy({ automatic: true, limitMicros: 0, revision: 0 });
  await a.quote(request('l1'));
  await assert.rejects(a.reserve('l1'), /SPENDING_LIMIT/);
  await send(a, 'free', { lines: [{ ...line, freeUnits: 10 }] });
  assert.equal((await a.settle('free', success(10))).collected, 0);
  assert.equal(f.calls, 0);
  assert.equal((await f.inbox()).length, 0);
  await send(f.ds, 'ds1');
  assert.equal((await f.ds.policy()).committedMicros, 140);
  assert.equal((await a.policy()).committedMicros, 0);
  await a.setPolicy({ automatic: false, limitMicros: null, revision: 1 });
  await assert.rejects(a.reserve('l1'), /AUTOMATIC_OFF/);
  await assert.rejects(a.setPolicy({ automatic: true, limitMicros: null, revision: 1 }), /POLICY_CHANGED/);
  await a.setPolicy({ automatic: true, limitMicros: 70, revision: 2 });
  await send(a, 'partial', { lines: [{ ...line, freeUnits: 5 }] });
  assert.equal((await a.settle('partial', success(7))).collected, 28);
  assert.equal((await a.policy()).committedMicros, 28);
});

test('concurrent cap, wallet, idempotency, one dispatch and one silent notification, refund', async () => {
  const f = await fixture('parallel', 150);
  const a = f.api;
  await a.setPolicy({ automatic: true, limitMicros: 140, revision: 0 });
  await Promise.all(['a','b','a'].map(id => a.quote(request(id))));
  await assert.rejects(a.quote(request('a', { thinking: 'high' })), /CONFLICT/);
  await assert.rejects(a.quote(request('other', { orderId: 'order-a' })), /CONFLICT/);
  const attempts = await Promise.allSettled(['a','b'].map(id => a.reserve(id)));
  assert.equal(attempts.filter(i => i.reason?.message === 'SPENDING_LIMIT').length, 1);
  const id = attempts.find(i => i.value)?.value.operation_id;
  const calls = await Promise.all(Array.from({ length: 6 }, () => a.dispatch(id)));
  assert.equal(calls.filter(i => i.canSend).length, 1);
  await Promise.all(Array.from({ length: 6 }, () => a.settle(id, success(7))));
  await assert.rejects(a.settle(id, success(8)), /CONFLICT/);
  assert.equal(f.debits, 1);
  assert.equal(f.balance, 52);
  const messages = await f.inbox();
  assert.equal(messages.length, 1);
  assert.equal(messages[0].priority, 'normal');
  assert.match(messages[0].body, /引落額/);
  for (const locale of ['zh','en','ja']) {
    assert.ok(billingHelp(locale).includes('1.6'));
    assert.ok(billingError(locale, 'SPENDING_LIMIT'));
    assert.match((await a.history(locale)).find(r => r.operationId === id).body, /0\.000098/);
  }
  await Promise.all([a.refund(id), a.refund(id)]);
  assert.equal(f.balance, 150);
  assert.equal((await a.policy()).committedMicros, 0);
  assert.equal((await f.inbox()).length, 1);
});

test('cross-product concurrent insufficient funds, expiry, explicit release and dispatched timeout', async () => {
  const f = await fixture('timeout', 140);
  await f.api.quote(request('t1'));
  await f.ds.quote(request('t2'));
  const attempts = await Promise.allSettled([f.api.reserve('t1'), f.ds.reserve('t2')]);
  assert.equal(attempts.filter(i => i.reason?.message === 'INSUFFICIENT_FUNDS').length, 1);
  const [api, id] = attempts[0].value ? [f.api, 't1'] : [f.ds, 't2'];
  f.time += 900001;
  assert.equal((await api.expire(id)).state, 'expired');
  assert.equal(f.balance, 140);
  await api.quote(request('t3'));
  await api.reserve('t3');
  assert.equal((await api.release('t3')).state, 'released');
  await send(api, 't4');
  f.time += 900001;
  assert.equal((await api.expire('t4')).state, 'dispatched');
  await assert.rejects(api.release('t4'), /COST_UNKNOWN/);
  assert.equal((await api.settle('t4', success(5))).collected, 70);
});

test('failure, cancellation, unknown cost, zero cost, cache standard equivalent', async () => {
  const f = await fixture('outcome');
  for (const outcome of ['failed','cancelled']) {
    await send(f.api, outcome);
    await assert.rejects(f.api.settle(outcome, { ...success(5), outcome }), /COST_UNKNOWN/);
    const row = await f.api.settle(outcome, actual(5, 3, outcome));
    assert.equal(row.collected, 42);
    assert.equal(row.result.costKind, 'actual');
    await send(f.api, outcome + '0');
    assert.equal((await f.api.settle(outcome + '0', actual(5, 0, outcome))).collected, 0);
  }
  await send(f.api, 'cache', { lines: [{ ...line, meter: 'cached_input' }] });
  const cached = await f.api.settle('cache', actual(5, 1));
  assert.equal(cached.result.costMicros, 7);
  assert.equal(cached.collected, 70);
  assert.equal(cached.quote.rates[0].meter, 'uncached_input');
  await send(f.api, 'zero', { lines: [{ ...line, meter: 'cached_input' }] });
  assert.equal((await f.api.settle('zero', actual(5, 0))).collected, 0);
  assert.equal((await f.inbox()).length, 3);
});

test('lost acknowledgments, mismatched receipts and unknown outcomes retain reservations', async () => {
  const f = await fixture('lost');
  const a = f.api;
  await a.quote(request('lost'));
  f.lost = 'reserve';
  await assert.rejects(a.reserve('lost'), /WALLET_UNKNOWN/);
  assert.equal((await a.recover('lost')).state, 'reserved');
  f.lost = 'dispatch';
  await assert.rejects(a.dispatch('lost'), /WALLET_UNKNOWN/);
  assert.equal((await a.dispatch('lost')).canSend, true);
  await assert.rejects(a.settle('lost', actual(5, 30)), /RECONCILE_REQUIRED/);
  f.lost = 'settle';
  await assert.rejects(a.settle('lost', success(8)), /WALLET_UNKNOWN/);
  assert.equal((await a.read('lost')).state, 'settling');
  f.tamper = { quoteId: 'different' };
  await assert.rejects(a.recover('lost'), /WALLET_UNKNOWN/);
  f.tamper = null;
  assert.equal((await a.recover('lost')).collected, 112);
  assert.equal((await f.inbox()).length, 1);
  f.lost = 'refund';
  await assert.rejects(a.refund('lost'), /WALLET_UNKNOWN/);
  assert.equal((await a.recover('lost')).refunded, 112);
  assert.equal(f.balance, 1000);
  assert.equal(f.debits, 1);
});

test('an inbox write failure rolls back only local completion and recovery never charges twice', async () => {
  const f = await fixture('outbox');
  await send(f.api, 'atomic');
  await db.prepare(`CREATE TRIGGER fail_inbox BEFORE INSERT ON task27_notifications
    WHEN NEW.user_id='outbox' BEGIN SELECT RAISE(ABORT,'synthetic_inbox_failure'); END`).run();
  try {
    await assert.rejects(f.api.settle('atomic', success(7)), /synthetic_inbox_failure/);
    assert.equal((await f.api.read('atomic')).state, 'settling');
    assert.equal(f.debits, 1);
    assert.equal((await f.inbox()).length, 0);
  } finally {
    await db.prepare('DROP TRIGGER fail_inbox').run();
  }
  assert.equal((await f.api.recover('atomic')).collected, 98);
  assert.equal(f.debits, 1);
  assert.equal((await f.inbox()).length, 1);
  const other = resourceBilling(f.ports, 'other', 'aeris');
  await assert.rejects(other.read('atomic'), /NOT_FOUND/);
  assert.deepEqual(await other.history('ja'), []);
});

test('expired quote cannot reserve and a lost release is replayed from the original operation', async () => {
  const f = await fixture('stale');
  await f.api.quote(request('old'));
  f.time += 900000;
  assert.equal((await f.api.reserve('old')).state, 'expired');
  assert.equal(f.calls, 0);
  await f.api.quote(request('back'));
  await f.api.reserve('back');
  f.lost = 'release';
  await assert.rejects(f.api.release('back'), /WALLET_UNKNOWN/);
  assert.equal((await f.api.policy()).committedMicros, 140);
  assert.equal((await f.api.recover('back')).state, 'released');
  assert.equal((await f.api.policy()).committedMicros, 0);
});

test('unverified sources, stale FX, unsafe integers and overuse fail closed', async () => {
  const f = await fixture('fail');
  for (const override of [{ sourceUrl: 'https://example.org' }, { validUntil: start },
    { policy: 'ds-peak.v1' }, { model: 'wrong' }, { microsPerUnit: { numerator: '1', denominator: '0' } }]) {
    f.override = override;
    await assert.rejects(f.api.quote(request('bad')), /UNVERIFIED|INVALID_RATE/);
  }
  f.override = null;
  await assert.rejects(f.api.quote(request('large', { lines: [{ ...line, maxUnits: Number.MAX_SAFE_INTEGER }] })), /OVERFLOW/);
  await send(f.api, 'usage');
  await assert.rejects(f.api.settle('usage', { outcome: 'success', usage: [{ units: 1, receiptId: 'partial' }] }), /COST_UNKNOWN/);
  await assert.rejects(f.api.settle('usage', success(11)), /OUT_OF_RANGE/);
  f.ports.fixing = () => null;
  await assert.rejects(f.api.quote(request('bad')), /FX_UNVERIFIED/);
});

import { metered, limits, aiSettings, recoverAi } from '../functions/_lib/task70-ai.mjs';
import { basic, embedding, selectable } from '../functions/_lib/task70-providers.mjs';
import { runStructuredAi } from '../functions/_lib/task15-ai.mjs';
import { ttsCacheKey } from '../functions/_lib/tts-api.mjs';

test('Task70 rounds each weekly entitlement once and keeps non-AI membership independent', () => {
  const entitlements = [];
  const member = { paidMember:false, entitlements };
  assert.deepEqual(limits(member,false),{monthly:2,weekly:461538,rolling:100000});
  member.paidMember = true;
  for (const [key,weekly] of [['notification_archive_access',461538],['language_english_access',923077],
    ['language_japanese_access',923077],['finance_access',1384615],['tools_access',1846154]]) {
    entitlements.push(key);
    assert.equal(limits(member,false).weekly,weekly);
    assert.equal(limits(member,false).rolling,null);
  }
  member.allAccess = true;
  assert.equal(limits(member,false).weekly,3461538);
  assert.equal(limits(member,true).weekly,null);
  assert.equal(selectable({}, {paidMember:false}).find(m=>m.provider==='openai').reason,'membership');
});

async function aiFixture(id) {
  const f = await fixture(id,10000000);
  const account = { id };
  const env = { WYJ_DB:db, WORKERS_AI_ENABLED:'true',TASK70_AI_ENABLED:'true', TASK70_PAID_ENABLED:'true',
    AI:{run:async()=>{f.sent++;return {response:{ok:true},usage:{prompt_tokens:100,completion_tokens:10}};}} };
  f.sent=0;
  f.ports.env = env;
  f.ports.membershipForBilling = async()=>({version:'membership.v1',userId:id,entitlements:[],paidMember:f.member,
    asOf:new Date(f.time).toISOString()});
  const context = {env,data:{}};
  const input = {messages:[{role:'user',content:'fixture'}],max_tokens:128};
  const call = (key,model=basic,opts={},activity='learning')=>metered({...context,data:{requestId:key}},account,
    activity,model,input,opts,f.ports);
  const rows = async()=> (await db.prepare('SELECT * FROM task70_ai WHERE subject=? ORDER BY created').bind(id).all()).results;
  return { f,account,context,call,rows };
}

test('Task70 concurrent free reservations, exact spill, rolling boundary, upgrade, paid cache and replay', async()=>{
  const {f,call,rows,account} = await aiFixture('shared');
  const cached = {input:300000,output:30000};
  await Promise.all([call('call1',basic,{cached}),call('call2',basic,{cached},'knowledge')]);
  const records = await rows();
  assert.equal(records.reduce((n,r)=>n+r.consumed,0),100000);
  assert.equal(records[0].standard_micros,59220);
  assert.ok(records.every(r=>r.supplier_usd_micros===0 && r.state==='complete'));
  assert.equal(f.debits,1);
  assert.equal(10000000-f.balance,36880);
  await assert.rejects(call('call1',basic,{cached}),/DUPLICATE_REQUEST/);
  assert.equal(f.debits,1);
  await f.api.setPolicy({automatic:false,limitMicros:null,revision:0});
  await assert.rejects(call('blocked'),/AUTOMATIC_OFF/);
  assert.equal(f.sent,0);
  f.member=true;
  await call('member',basic,{},'finance');
  assert.equal(f.sent,1);
  assert.equal((await rows()).reduce((n,r)=>n+(r.consumed||0),0),100020);
  f.member=false;
  f.time+=5*3600000;
  await call('released');
  const paid = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
  await assert.rejects(call('paid',paid),/AUTOMATIC_OFF/);
  account.is_admin=true;
  await call('admin',paid);
  assert.equal(f.debits,1);
  assert.equal((await rows()).find(r=>r.waived).consumed,0);
  assert.ok((await rows()).find(r=>r.waived).standard_micros>0);
});

test('Task70 paid model authorization, member multiplier, zero cap and duplicate in-flight call',async()=>{
  const {f,call,rows} = await aiFixture('one-shot');
  const paid = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
  f.member=true;
  const concurrent=await Promise.allSettled([call('retry',paid),call('retry',paid)]);
  assert.equal(concurrent.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(f.sent,1);
  assert.equal(f.debits,1);
  assert.equal(10000000-f.balance,581);
  assert.equal((await rows())[0].consumed,0);
  await f.api.setPolicy({automatic:true,limitMicros:0,revision:0});
  await assert.rejects(call('over',paid),/SPENDING_LIMIT/);
  await assert.rejects(call('unauthorized','gpt-5.4-mini'),/MODEL_UNAVAILABLE/);
  await assert.rejects(call('fake','@cf/unknown'),/MODEL_UNAVAILABLE/);
  await call('free',embedding,{cached:{input:12}},'embedding');
  assert.equal(f.sent,1);
});

test('Task70 retains uncertain cost, requires evidence and releases a confirmed zero only once',async()=>{
  const {f,context,account,call,rows}=await aiFixture('uncertain');
  f.ports.env.AI.run=async()=>{throw Error('interrupted');};
  await assert.rejects(call('timeout'),/interrupted/);
  const [row]=await rows();
  assert.equal(row.state,'review');
  assert.equal(row.consumed,null);
  assert.ok(row.allowance>0);
  await assert.rejects(recoverAi(context,account.id,row.id),/COST_UNKNOWN/);
  const proof={outcome:'failed',usage:[0,1].map(()=>({units:0,actualMicros:0,receiptId:'zero'}))};
  await recoverAi(context,account.id,row.id,proof);
  await recoverAi(context,account.id,row.id,proof);
  assert.equal((await rows())[0].consumed,0);
  assert.equal(f.debits,0);
});

test('Task70 routes real Task67 membership and scoped learning cache through Task69', async t=>{
  const cacheTime = Date.parse('2026-12-22T12:00:00Z');
  t.mock.timers.enable({apis:['Date'],now:cacheTime});
  const a=await aiFixture('cacheA'),b=await aiFixture('cacheB');
  await referenceRate(db,'USD','CNY','2026-12-22',{now:cacheTime,fetcher:async()=>Response.json({date:'2026-12-21',base:'USD',quote:'CNY',rate:7})});
  const run = ({context,account})=>runStructuredAi(context,{account,taskType:'rubric',normalizedInput:{word:'same'},
    validate:r=>r.ok===true,schema:{type:'object'},messages:[{role:'user',content:'same'}]});
  assert.equal((await run(a)).cacheHit,false);
  assert.equal((await run(a)).cacheHit,true);
  assert.equal((await run(b)).cacheHit,false);
  assert.equal((await a.rows()).length,2);
  const settings=await aiSettings(a.context,a.account,null,'en');
  assert.equal(settings.weeklyUsed,40);
  assert.equal(settings.rolling,100000);
  await db.prepare(`INSERT INTO task13_user_memberships(id,user_id,plan_code,starts_at,is_lifetime,status,source,created_at,updated_at)
    VALUES('upgrade','cacheA','all_access_lifetime','2025-01-01',1,'active','import','2025-01-01','2025-01-01')`).run();
  const upgraded=await aiSettings(a.context,a.account,null,'ja');
  assert.equal(upgraded.weekly,3461538);
  assert.equal(upgraded.weeklyUsed,40);
  assert.equal(upgraded.rolling,null);
  assert.equal((await aiSettings(b.context,b.account,null,'zh')).weeklyUsed,20);
  const key=subject=>ttsCacheKey({language:'en',voice:'default',text:'same',model:'voice',subject});
  assert.notEqual(await key('cacheA'),await key('cacheB'));
});

test('Task70 lost settlement acknowledgment is reconciled on the original wallet operation', async()=>{
  const {f,call,rows,context,account}=await aiFixture('lost-settlement');
  f.lost='settle';
  await assert.rejects(call('lost','@cf/meta/llama-3.3-70b-instruct-fp8-fast'),/WALLET_UNKNOWN/);
  const [review]=await rows();
  assert.equal(review.state,'review');
  await recoverAi(context,account.id,review.id,undefined,f.ports);
  assert.equal((await rows())[0].state,'complete');
  assert.equal(f.debits,1);
  assert.equal(f.sent,1);
  assert.equal((await f.inbox()).length,1);
});

test('Task70 no retry after malformed output, cancellation before dispatch, proof of failed cost', async()=>{
  const {f,call,rows,context,account}=await aiFixture('bad-output');
  const paid='@cf/meta/llama-3.3-70b-instruct-fp8-fast';
  await assert.rejects(call('cancel',paid,{signal:AbortSignal.abort()}),/CANCELLED/);
  assert.equal(f.sent,0);
  await assert.rejects(call('invalid',paid,{validate:()=>false}),/INVALID_OUTPUT/);
  assert.equal(f.debits,0);
  const row=(await rows()).find(x=>x.state==='review');
  const proof={outcome:'failed',usage:[{units:100,actualMicros:10,receiptId:'fixture-input'},
    {units:10,actualMicros:0,receiptId:'fixture-output'}]};
  await recoverAi(context,account.id,row.id,proof,f.ports);
  assert.equal(f.debits,1);
  assert.equal(10000000-f.balance,140);
  assert.equal((await rows()).find(x=>x.id===row.id).standard_micros,363);
  assert.equal(f.sent,1);
});

test('Task70 signed grant admission happens before GPT transport and never forwards prompts to the budget route', async t=>{
  const { invoke,meters }=await import('../functions/_lib/task70-providers.mjs');
  const env={WYJ_ENVIRONMENT:'development',AERIS_DS_SSO_ENABLED:'true',AERIS_DS_SSO_ISSUER:'http://127.0.0.1:8030',
    AERIS_DS_SSO_ORIGIN:'http://127.0.0.1:8031',AERIS_DS_SSO_CLIENT_ID:'fixture',DS_SHARED_WALLET_ENABLED:'true',
    DS_SHARED_WALLET_SECRET:'a'.repeat(43),TASK70_OPENAI_KEY:'synthetic'};
  const messages=[{role:'user',content:'private-fixture'}];
  const input={messages,max_tokens:128,response_format:{json_schema:{type:'object'}}};
  const member={paidMember:true,userId:'fixture'};
  const sequence=[];
  let active=false;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(options.redirect,'error');
    const p=JSON.parse(options.body);
    if (url===env.AERIS_DS_SSO_ORIGIN+'/api/internal/aeris-ai/v1') {
      assert.ok(!options.body.includes('private-fixture'));
      sequence.push(p.action);
      if (p.action==='dispatch') return Response.json({ok:active,organizationId:'org-fixture',projectId:'proj_fixture'});
      assert.equal(p.action,'finish');
      assert.equal(p.cached,12);
      return Response.json({ok:true,usdMicros:33});
    }
    assert.equal(url,'https://api.openai.com/v1/responses');
    assert.equal(p.store,false);
    assert.equal(options.headers['OpenAI-Project'],'proj_fixture');
    sequence.push('provider');
    return Response.json({model:p.model,service_tier:'default',id:'resp_1',usage:{input_tokens:30,output_tokens:4,
      input_tokens_details:{cached_tokens:12},output_tokens_details:{reasoning_tokens:1}},
      output:[{content:[{type:'output_text',text:'{}'}]}]});
  });
  const send=()=>invoke(env,member,'a'.repeat(64),meters('gpt-5.4-mini',input),input,async()=>sequence.push('wallet'));
  await assert.rejects(send(),/GPT_BUDGET_UNAVAILABLE/);
  assert.deepEqual(sequence,['dispatch']);
  active=true;
  assert.equal((await send()).supplierUsdMicros,33);
  assert.deepEqual(sequence,['dispatch','dispatch','wallet','provider','finish']);
});

test('Task70 Gemini and DeepSeek normalize one input and one output bucket without double counting',async t=>{
  const { invoke,meters }=await import('../functions/_lib/task70-providers.mjs');
  const env={ TASK70_GEMINI_KEY:'synthetic', TASK70_DEEPSEEK_KEY:'synthetic' };
  const input={messages:[{role:'user',content:'fixture'}],max_tokens:128,response_format:{json_schema:{type:'object'}}};
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(options.redirect,'error');
    if(url.startsWith('https://generativelanguage.googleapis.com/')) {
      return Response.json({candidates:[{content:{parts:[{thought:true,text:'ignored'},{text:'{}'}]}}],
        usageMetadata:{promptTokenCount:111,cachedContentTokenCount:31,candidatesTokenCount:10,thoughtsTokenCount:7}});
    }
    assert.equal(url,'https://api.deepseek.com/chat/completions');
    return Response.json({choices:[{message:{content:'{}'}}],usage:{prompt_tokens:111,prompt_cache_hit_tokens:31,
      completion_tokens:17,completion_tokens_details:{reasoning_tokens:7}}});
  });
  for(const model of ['deepseek-flash','gemini-3.1-flash-lite']) {
    const result=await invoke(env,{userId:'fixture'},'a'.repeat(64),meters(model,input),input,async()=>{});
    assert.equal(result.response,'{}');
    assert.equal(result.usage.prompt_tokens,111);
    assert.equal(result.usage.completion_tokens,17);
  }
});

test('Task70 Workers AI chat envelopes preserve usage and exclude reasoning, incomplete text and refusals',async()=>{
  const {invoke,meters}=await import('../functions/_lib/task70-providers.mjs');
  const input={messages:[{role:'user',content:'5+4'}],max_tokens:48};
  const usage={prompt_tokens:45,completion_tokens:10,total_tokens:55};
  const message={role:'assistant',content:'{"answer":9}',reasoning:'excluded',refusal:null};
  const choice={finish_reason:'stop',message};
  const send=(model,result,body=input)=>invoke({AI:{run:async()=>result}}, {}, 'fixture',meters(model,body),body,async()=>{});
  for (const model of [basic,'@cf/zai-org/glm-4.7-flash']) {
    const result=await send(model,{object:'chat.completion',choices:[choice],usage});
    assert.deepEqual(result,{response:message.content,usage});
    for (const invalid of [{...choice,finish_reason:'length'},{...choice,message:{...message,refusal:'refused'}},
      {...choice,message:{...message,content:' '}},{...choice,message:{...message,role:'user'}},{}]) {
      await assert.rejects(send(model,{object:'chat.completion',choices:[invalid],usage}),/INVALID_OUTPUT/);
    }
  }
  const native={response:{answer:9},usage};
  assert.equal(await send('@cf/meta/llama-3.3-70b-instruct-fp8-fast',native),native);
  const vector={shape:[1,2],data:[[1,0]]};
  assert.equal(await send(embedding,vector,{text:["blue"]}),vector);
});

test('GPT catalog and dispatch allow only public reasons, keeping uncertain supplier costs in review',async t=>{
  const {pricesFor,invoke,meters,gptError,gpt}=await import('../functions/_lib/task70-providers.mjs');
  const {__testing}=await import('../functions/_lib/task15-ai.mjs');
  const env={WYJ_ENVIRONMENT:'development',AERIS_DS_SSO_ENABLED:'true',AERIS_DS_SSO_ISSUER:'http://127.0.0.1:8030',
    AERIS_DS_SSO_ORIGIN:'http://127.0.0.1:8031',AERIS_DS_SSO_CLIENT_ID:'fixture',DS_SHARED_WALLET_ENABLED:'true',
    DS_SHARED_WALLET_SECRET:'a'.repeat(43)};
  const member={paidMember:true,userId:'fixture'}, input={messages:[],max_tokens:128,response_format:{json_schema:{}}};
  const lines=meters(gpt,input);
  let error='OPENAI_DAILY_BUDGET_EXCEEDED', sent=0, dispatched=0;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    if(url===env.AERIS_DS_SSO_ORIGIN+'/api/internal/aeris-ai/v1'){
      const {action}=JSON.parse(options.body);
      if(error) return Response.json({ok:false,error,detail:'private'});
      if(action==='catalog') return Response.json({ok:true,prices:[{},{}]});
      return Response.json({ok:true,organizationId:'org-fixture',projectId:'proj_fixture'});
    }
    sent++;
    throw new Error('private upstream error');
  });
  const price=()=>pricesFor(env,member,lines,Date.now());
  const send=()=>invoke(env,member,'e'.repeat(64),lines,input,async()=>{dispatched++;});
  for(const [reason,code] of [['OPENAI_DAILY_BUDGET_EXCEEDED','gpt_daily'],['OPENAI_REQUEST_BUDGET_EXCEEDED','gpt_request'],
    ['OPENAI_CONCURRENT_LIMIT','gpt_concurrent'],['OPENAI_BUDGET_HELD','gpt_held'],['OPENAI_ACCESS_DENIED','gpt_access'],
    ['OPENAI_GIFT_BUDGET_EXCEEDED','gpt_exhausted'],['untrusted','GPT_BUDGET_UNAVAILABLE']]){
    error=reason;
    await assert.rejects(price(),e=>__testing.aiFailure(e).code===code && e.message===code);
  }
  error=null;
  await assert.rejects(price(),/gpt_config/);
  await assert.rejects(send(),/gpt_config/);
  env.TASK70_OPENAI_KEY='synthetic';
  error='OPENAI_BUDGET_HELD';
  await assert.rejects(send(),/gpt_held/);
  assert.deepEqual([sent,dispatched],[0,0]);
  error=null;
  await assert.rejects(send(),e=>e.message==='SUPPLIER_UNKNOWN' && gptError(e)==='gpt_failed'
    && __testing.aiFailure(e).code==='gpt_failed');
  assert.deepEqual([sent,dispatched],[1,1]);
});
