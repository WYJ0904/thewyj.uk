import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { Miniflare } from 'miniflare';
import { unstable_splitSqlQuery } from 'wrangler';
import {
  inviteAction,
  inviteSummary,
  inviteHistory,
  settleInvites,
  readInviteOperations,
} from '../functions/_lib/task77-invites.mjs';
import { inviteEventRequest } from '../functions/_lib/task77-event-api.mjs';
import { base64url, unixTime } from '../functions/_lib/ds-native-crypto.mjs';
import { purchase } from '../functions/_lib/task67-commerce.mjs';
import { membershipForBilling } from '../functions/_lib/task67-entitlements.mjs';
import { limits } from '../functions/_lib/task70-ai.mjs';
import { storageV1 } from '../functions/_lib/task71-storage.mjs';
import { readOperations } from '../functions/_lib/task74-operations.mjs';
import { isoNow } from '../functions/_lib/task13-model.mjs';

const encoder = new TextEncoder();
const makeSecret = (ch) => ch.repeat(43);

async function signBackchannel(env, payload, {
  secret = env.DS_INVITE_EVENTS_SECRET,
  timestamp = String(unixTime()),
  nonce = crypto.randomUUID().replaceAll('-', '').padEnd(43, 'n').slice(0, 43),
  extraHeaders = {},
  method = 'POST',
  query = '',
} = {}) {
  const body = JSON.stringify(payload);
  const message = ['ds-native-v1', env.AERIS_DS_SSO_ISSUER, env.AERIS_DS_SSO_ORIGIN, env.AERIS_DS_SSO_CLIENT_ID, timestamp, nonce, body].join('\n');
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const proof = base64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(message))));
  const request = new Request(`${env.AERIS_DS_SSO_ISSUER}/api/internal/ds-invites/v1${query}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-DS-Client': env.AERIS_DS_SSO_CLIENT_ID,
      'X-DS-Time': timestamp,
      'X-DS-Nonce': nonce,
      'X-DS-Proof': proof,
      ...extraHeaders,
    },
    body: method === 'POST' ? body : undefined,
  });
  return { request, nonce };
}

test('Task77 complete backend: signed DS refunds, unused-only revocation, Task72 protection, lifetime compat, abuse & Task74 audit', async (t) => {
  const mf = new Miniflare({
    modules: true,
    script: 'export default {}',
    d1Databases: ['DB'],
    cf: false,
    outboundService() { throw Error('offline'); },
  });
  t.after(() => mf.dispose());
  const db = await mf.getD1Database('DB');
  const env = {
    WYJ_DB: db,
    WYJ_ENVIRONMENT: 'development',
    TASK77_INVITES: '1',
    TASK72_STORAGE: '1',
    TASK27_SECURITY_ENABLED: 'true',
    TASK67_WALLET_ENABLED: 'true',
    DS_SHARED_WALLET_ENABLED: 'true',
    DS_OPERATIONS_ENABLED: 'false',
    AERIS_DS_SSO_ENABLED: 'true',
    AERIS_DS_SSO_CLIENT_ID: 'ds-dev-invite-test',
    AERIS_DS_SSO_CLIENT_SECRET: makeSecret('A'),
    AERIS_DS_SSO_ISSUER: 'http://127.0.0.1:8788',
    AERIS_DS_SSO_ORIGIN: 'http://127.0.0.1:8789',
    DS_SHARED_WALLET_SECRET: makeSecret('W'),
    DS_SHARED_STORAGE_SECRET: makeSecret('S'),
    DS_ACCOUNT_ERASURE_SECRET: makeSecret('E'),
    DS_OPERATIONS_SECRET: makeSecret('O'),
    DS_INVITE_EVENTS_SECRET: makeSecret('I'),
  };

  const dir = 'cloudflare/migrations/';
  for (const f of (await readdir(dir)).filter((name) => name.endsWith('.sql')).sort()) {
    const sql = await readFile(dir + f, 'utf8');
    if (f.startsWith('0077')) {
      await db.batch(unstable_splitSqlQuery(sql).map((q) => db.prepare(q)));
    } else {
      await db.exec(sql.replace(/^\s*--.*$/gm, '').replace(/\r?\n/g, ' '));
    }
  }
  await db.prepare('UPDATE task71_control SET enabled=1 WHERE id=1').run();

  const users = Array.from({ length: 8 }, (_, idx) => ({
    id: `t77u${idx}`,
    username: `t77u${idx}`,
    role: idx === 0 ? 'super_admin' : 'user',
    is_admin: idx === 0,
    banned: 0,
    deleted: 0,
  }));
  for (const u of users) {
    await db.prepare(`INSERT INTO task12_users
      (id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at,source_updated_at)
      VALUES(?1,?1,?1,'','reset_required',0,?2,?3,?3,?3,?3)`).bind(u.id, u.role, isoNow()).run();
  }
  const [admin, lifetimeInviter, buyerA, buyerB, buyerC, buyerD, buyerE, buyerF] = users;
  const finance = 'finance_monthly';
  const send = async (_, input) => ({ ...input, ok: true, state: 'settled', paidMicros: input.amountMicros, giftMicros: 0, creditMicros: 0 });
  const pay = (u, plan = finance) => purchase(db, env, u, { key: crypto.randomUUID(), plan }, send);

  // 1. Historical permanent all_access_lifetime inviter: grant and revoke never touch permanent rights or issue cashback.
  await db.prepare(`INSERT INTO task13_user_memberships
    (id,user_id,plan_code,starts_at,expires_at,status,source,source_ref,is_lifetime,created_at,updated_at)
    VALUES('life-1',?1,'all_access_lifetime','2025-01-01T00:00:00Z','2099-12-31T23:59:59Z','active','legacy','legacy:1',1,?2,?2)`)
    .bind(lifetimeInviter.id, isoNow()).run();
  const code = (await inviteAction(db, lifetimeInviter, env, { action: 'issue' })).invitation.code;
  assert.equal((await inviteSummary(db, lifetimeInviter, env)).permanent_all_access, true);

  // 2. Link & first paid purchase (wallet), check sanitized inviteSummary (zero counterparty PII).
  await inviteAction(db, buyerA, env, { action: 'link', code });
  const opA = (await pay(buyerA, finance)).operation_id;
  await settleInvites(env);
  const invSum1 = await inviteSummary(db, lifetimeInviter, env);
  assert.equal(invSum1.slots, 1);
  assert.equal(invSum1.remaining, 2);
  assert.equal(invSum1.cap_reached, false);
  assert.equal(invSum1.days, 3);
  const {items} = await inviteHistory(db, lifetimeInviter, env, new URLSearchParams());
  assert.equal(items.length, 1);
  assert.deepEqual(Object.keys(items[0]).sort(), ['expiresAt','month','role','startsAt','status']);
  assert.ok(!JSON.stringify(items).includes(buyerA.id));
  assert.equal(items[0].status, 'active');
  assert.ok(!JSON.stringify(invSum1).includes(buyerA.id), 'must never leak buyer ID to inviter');

  // Verify specialty finance_monthly preserved independently + AI allowance not reset + permanent untouched.
  const billingA = await membershipForBilling(db, buyerA.id);
  assert.equal(billingA.allAccess, true);
  assert.equal(limits(billingA, false).monthly, 15);
  assert.equal(await db.prepare("SELECT count(*) AS n FROM task13_user_memberships WHERE user_id=? AND plan_code='finance_monthly' AND status='active'").bind(buyerA.id).first('n'), 1);
  assert.equal((await membershipForBilling(db, lifetimeInviter.id)).allAccess, true);
  assert.equal(await db.prepare('SELECT count(*) AS n FROM task67_credits').first('n'), 0);

  // 3. Backchannel security checks: bad secret, reused secret, expired timestamp, Origin header, Cookie header, non-POST, query string.
  const baseEvent = {
    version: 'invites.v1',
    eventId: 'evt_refund_test_0001',
    action: 'wallet_refund',
    operationId: opA,
    subject: buyerA.id,
    state: 'pending',
    confirmed: false,
    refundMicros: 0,
    originalMicros: 8000000,
    refundedAt: isoNow(),
  };
  const badSig = await signBackchannel(env, baseEvent, { secret: makeSecret('Z') });
  assert.equal((await inviteEventRequest({ request: badSig.request, env })).status, 403);
  const oldTs = await signBackchannel(env, baseEvent, { timestamp: String(unixTime() - 120) });
  assert.equal((await inviteEventRequest({ request: oldTs.request, env })).status, 403);
  const withOrigin = await signBackchannel(env, baseEvent, { extraHeaders: { Origin: env.AERIS_DS_SSO_ORIGIN } });
  assert.equal((await inviteEventRequest({ request: withOrigin.request, env })).status, 403);
  const withCookie = await signBackchannel(env, baseEvent, { extraHeaders: { Cookie: 's=1' } });
  assert.equal((await inviteEventRequest({ request: withCookie.request, env })).status, 403);
  const withQuery = await signBackchannel(env, baseEvent, { query: '?x=1' });
  assert.equal((await inviteEventRequest({ request: withQuery.request, env })).status, 403);
  const reusedSecretEnv = { ...env, DS_INVITE_EVENTS_SECRET: env.DS_SHARED_WALLET_SECRET };
  const reusedSig = await signBackchannel(reusedSecretEnv, baseEvent);
  assert.equal((await inviteEventRequest({ request: reusedSig.request, env: reusedSecretEnv })).status, 403);

  // 4. Unconfirmed refund receipt is ignored without revoking active rewards; nonce replay returns 409 REPLAY.
  const unconf = await signBackchannel(env, baseEvent);
  const unconfRes = await inviteEventRequest({ request: unconf.request.clone(), env });
  assert.equal(unconfRes.status, 200);
  assert.equal((await unconfRes.json()).outcome, 'ignored_unconfirmed');
  assert.equal((await inviteSummary(db, buyerA, env)).days, 3);
  const replayNonceRes = await inviteEventRequest({ request: unconf.request, env });
  assert.equal(replayNonceRes.status, 409);
  assert.equal((await replayNonceRes.json()).error, 'REPLAY');

  // 5. Partial refund receipt logs review_required without unilaterally revoking rewards.
  const partialEvt = { ...baseEvent, eventId: 'evt_refund_partial_01', state: 'refunded', confirmed: true, refundMicros: 3000000 };
  const partialReq = await signBackchannel(env, partialEvt);
  const partialRes = await inviteEventRequest({ request: partialReq.request, env });
  assert.equal(partialRes.status, 200);
  assert.equal((await partialRes.json()).outcome, 'partial_refund_review');
  assert.equal((await inviteSummary(db, buyerA, env)).days, 3);

  // 6. Seed buyerA over-free-quota file (> 2GB? Insert synthetic task71_inventory/media usage > 2GB so losing 20GB triggers Task72 protection!).
  await db.prepare(`INSERT INTO task71_remote(operation_id,subject,domain,bytes,state,updated_at)
    VALUES('inv-over',?1,'library',3000000000,'stored',unixepoch())`).bind(buyerA.id).run();
  assert.equal((await storageV1(db, buyerA.id)).capacityBytes, 20e9);

  // Confirmed full wallet refund (simulated consumed 1 day -> revoke unused 2 days only, preserve consumed window, trigger Task72 protection).
  const oneDayAgo = isoNow(new Date(Date.now() - 86400000));
  const twoDaysLater = isoNow(new Date(Date.now() + 2 * 86400000));
  await db.prepare(`UPDATE task13_user_memberships SET starts_at=?2, expires_at=?3
    WHERE user_id=?1 AND source='invitation' AND plan_code='all_access_monthly'`).bind(buyerA.id, oneDayAgo, twoDaysLater).run();

  const fullRevAt = isoNow();
  const fullEvt = { ...baseEvent, eventId: 'evt_refund_full_00001', state: 'refunded', confirmed: true, refundMicros: 8000000, refundedAt: fullRevAt };
  for (const [patch, expected] of [
    [{refundMicros:8000001},400],
    [{refundMicros:100,originalMicros:100},409],
    [{refundedAt:'2026-02-30T12:00:00Z'},400],
    [{refundedAt:'2099-01-01T00:00:00Z'},400],
    [{subject:buyerB.id},409],
  ]) {
    const invalid = await signBackchannel(env,{...fullEvt,...patch});
    assert.equal((await inviteEventRequest({request:invalid.request,env})).status,expected);
    assert.equal((await inviteSummary(db,buyerA,env)).days,3);
  }
  // An active Task67 lease delays both grants. Never confirm until revocation has committed.
  await db.prepare(`INSERT INTO task67_operations
    (id,user_id,request_key,kind,plan,language,amount,renew,state,lease,created,updated)
    VALUES ('test-lease',?1,'test-lease','renewal','finance_monthly','',8000000,0,'pending','',?2,?2)`)
    .bind(buyerA.id,isoNow()).run();
  const busy = await signBackchannel(env,fullEvt);
  assert.equal((await inviteEventRequest({request:busy.request,env})).status,503);
  assert.equal((await inviteSummary(db,buyerA,env)).days,3);
  const collision = await signBackchannel(env,{ ...fullEvt, confirmed:false });
  assert.equal((await inviteEventRequest({ request:collision.request,env })).status,409);
  await db.prepare("UPDATE task67_operations SET state='declined' WHERE id='test-lease'").run();
  const fullReq = await signBackchannel(env, fullEvt);
  const fullRes = await inviteEventRequest({ request: fullReq.request, env });
  assert.equal(fullRes.status, 200);
  const fullBody = await fullRes.json();
  assert.equal(fullBody.outcome, 'revoked');
  assert.equal((await inviteSummary(db, buyerA, env)).days, 0);
  // Consumed period preserved by truncating expires_at to revocation time (zero clawback / zero negative credit).
  const truncatedA = await db.prepare(`SELECT status,starts_at,expires_at FROM task13_user_memberships
    WHERE user_id=?1 AND source='invitation'`).bind(buyerA.id).first();
  assert.equal(truncatedA.status, 'cancelled');
  assert.equal(truncatedA.starts_at, oneDayAgo);
  assert.equal(truncatedA.expires_at, fullRevAt);
  // Permanent inviter remains active all_access!
  assert.equal((await membershipForBilling(db, lifetimeInviter.id)).allAccess, true);
  // Task72 protection triggered cleanly without deleting buyerA's files.
  const prot = await db.prepare('SELECT subject,deadline FROM task72_protection WHERE subject=?1').bind(buyerA.id).first();
  assert.ok(prot && prot.deadline > Date.now());
  assert.equal(await db.prepare("SELECT bytes FROM task71_remote WHERE operation_id='inv-over'").first('bytes'), 3000000000);

  // 7. Lost-receipt idempotent retry with NEW nonce returns exact same receipt; conflicting payload returns 409 CONFLICT.
  const retryReq = await signBackchannel(env, fullEvt);
  const retryRes = await inviteEventRequest({ request: retryReq.request, env });
  assert.equal(retryRes.status, 200);
  const retryBody = await retryRes.json();
  assert.equal(retryBody.idempotent, true);
  assert.equal(retryBody.outcome, 'revoked');
  const conflictReq = await signBackchannel(env, { ...fullEvt, refundMicros: 123456 });
  assert.equal((await inviteEventRequest({ request: conflictReq.request, env })).status, 409);

  for (const patch of [{state:'pending'}, {confirmed:false}, {refundedAt:'2025-01-01T00:00:00Z'}]) {
    const changed = await signBackchannel(env,{...fullEvt,...patch});
    assert.equal((await inviteEventRequest({request:changed.request,env})).status,409);
  }

  // 8. Repeat refund -> repurchase by same buyer NEVER triggers a second reward.
  await pay(buyerA, finance);
  await settleInvites(env);
  assert.equal((await inviteSummary(db, buyerA, env)).days, 0);
  assert.equal((await inviteSummary(db, lifetimeInviter, env)).days, 0);

  // 9. Second refund in same month flags non-fingerprint abuse_review_flagged; third/fourth purchases verify cap_reached.
  await inviteAction(db, buyerB, env, { action: 'link', code });
  const opB = (await pay(buyerB, finance)).operation_id;
  await settleInvites(env);
  const revB = await signBackchannel(env, {
    ...baseEvent,
    eventId: 'evt_refund_full_00002',
    operationId: opB,
    subject: buyerB.id,
    state: 'refunded',
    confirmed: true,
    refundMicros: 8000000,
    refundedAt: isoNow(),
  });
  assert.equal((await (await inviteEventRequest({ request: revB.request, env })).json()).outcome, 'revoked');

  await inviteAction(db, buyerC, env, { action: 'link', code });
  await pay(buyerC, finance);
  await inviteAction(db, buyerD, env, { action: 'link', code });
  await pay(buyerD, finance);
  await settleInvites(env);
  const capped = await inviteSummary(db, lifetimeInviter, env);
  assert.equal(capped.slots, 3);
  assert.equal(capped.remaining, 0);
  assert.equal(capped.cap_reached, true);
  // buyerD is 4th sale in month -> buyerD still gets 3 days, inviter capped at 3 slots!
  assert.equal((await inviteSummary(db, buyerD, env)).days, 3);

  // Verify buyerE/buyerF cannot create cycles or steal links.
  await inviteAction(db, buyerE, env, { action: 'link', code });
  const codeE = (await inviteAction(db, buyerE, env, { action: 'issue' })).invitation.code;
  await inviteAction(db, buyerF, env, { action: 'link', code: codeE });
  await assert.rejects(inviteAction(db, lifetimeInviter, env, { action: 'link', code: codeE }));

  // 10. Task74 non-sensitive operational reader & readOperations integration (zero PII leakage).
  const opsInv = await readInviteOperations(db, {});
  assert.equal(opsInv.total_sales, 4);
  assert.equal(opsInv.reversed, 2);
  assert.equal(opsInv.applied, 2);
  assert.ok(opsInv.cap_reached_events >= 1);
  assert.equal(opsInv.partial_refund_reviews, 1);
  assert.equal(opsInv.unconfirmed_refunds, 1);
  assert.ok(opsInv.abuse_flags >= 1);
  const opsJson = JSON.stringify(opsInv);
  assert.ok(!opsJson.includes(buyerA.id) && !opsJson.includes(lifetimeInviter.id) && !opsJson.includes('password'));

  assert.ok(!opsJson.includes(fullEvt.eventId));
  assert.ok(opsInv.events.every(item=> !('meta' in item) && !('sale_seq' in item) && !('id' in item)));
  const fullOps = await readOperations(env, admin, 30, 'req-t74-test');
  assert.ok(fullOps.aeris.invites);
  // Today's activity is excluded from a window of completed Beijing days.
  assert.equal(fullOps.aeris.invites.partial_refund_reviews, 0);
  assert.equal(fullOps.aeris.invites.total_sales, 0);
  assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results, []);
});
