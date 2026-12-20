import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { readdir, readFile } from 'node:fs/promises';
import { Miniflare } from 'miniflare';
import { askGuestDetailed, handleTrial } from '../functions/_lib/task76-api.mjs';
import {
  GUEST_AI_IP_CALL_LIMIT,
  GUEST_AI_IP_COST_MICROS,
  GUEST_AI_SITE_DAILY_MICROS,
  GUEST_AI_SITE_MONTHLY_MICROS,
  GUEST_AI_STALE_HELD_MS,
  clockDay,
  dayTag,
  guestSession,
  registrationClaim,
  retryGuestShareClaim,
  sweepTrial,
} from '../functions/_lib/task76-guest.mjs';
import { readGuestOperations } from '../functions/_lib/task76-operations.mjs';
import { readOperations } from '../functions/_lib/task74-operations.mjs';
import { sessionStorageKey } from '../functions/_lib/task12-crypto.mjs';
import { registerAccount } from '../functions/_lib/task12-service.mjs';
import { POLICY_VERSIONS } from '../functions/_lib/task27-policy.mjs';
import { ensureBuiltinCurriculumSeeded } from '../functions/_lib/task49-curriculum-service.mjs';
import { handleTask49CurriculumRequest } from '../functions/_lib/task49-curriculum-api.mjs';
import { storageV1 } from '../functions/_lib/task71-storage.mjs';
import { basic } from '../functions/_lib/task70-providers.mjs';
import {
  acknowledgeTrial,
  allocateUploadFile,
  authorizeShareDownload,
  completeUploadSession,
  createUploadSession,
  streamFileDownload,
  uploadPart,
} from '../functions/_lib/task22-service.mjs';
import { __testing as cleanupTesting } from '../cloudflare/task22-cleanup-worker.mjs';

const mf = new Miniflare({
  modules: true,
  script: 'export default {}',
  cf: false,
  d1Databases: ['DB'],
  r2Buckets: ['R2'],
  outboundService() { throw Error('offline'); },
});
const db = await mf.getD1Database('DB');
const bucket = await mf.getR2Bucket('R2');
const origin = 'https://isolated.example';
const secret = 'task76-test-secret-0123456789abcdef0123456789';
const env = {
  WYJ_DB: db,
  WYJ_STORAGE: bucket,
  WYJ_ENVIRONMENT: 'development',
  TASK76_GUEST: '1',
  TASK76_SECRET: secret,
  TASK70_AI_ENABLED: 'true',
  WYJ_TASK14_TEMPORARY_SECRET: crypto.randomUUID(),
  AI: {
    async run(model) {
      assert.equal(model, basic);
      return { response: 'basic answer', usage: { prompt_tokens: 10, completion_tokens: 5 } };
    },
  },
};

const pricingPorts = {
  catalog: (_, scopes, at) => scopes.map(scope => ({
    ...scope,
    version: 'test',
    rateId: 'list',
    sourceUrl: 'https://developers.cloudflare.com/workers-ai/platform/pricing/index.md',
    snapshotSha256: 'a'.repeat(64),
    verifiedAt: at,
    retrievedAt: at,
    effectiveFrom: at,
    validUntil: at + 60_000,
    currency: 'CNY',
    microsPerUnit: { numerator: '1', denominator: '1' },
    policy: 'aeris-cost.v1',
  })),
};

const makeCtx = ({ cookie = '', action = 'session', body = {}, ip = '192.0.2.50', token = '', overrideEnv = env } = {}) => ({
  env: overrideEnv,
  request: new Request(`${origin}/api/trial76/${action}`, {
    method: 'POST',
    headers: {
      Origin: origin,
      'X-Trial': '1',
      'CF-Connecting-IP': ip,
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
      ...(token ? { 'X-Session-Token': token } : {}),
    },
    body: JSON.stringify(body),
  }),
});

const issueGuest = async (ip = '192.0.2.50') => {
  const s = await guestSession(makeCtx({ ip }), true);
  const cookie = s.cookie.split(';')[0];
  return { ...s, cookie, ctx: (action = 'session', body = {}) => makeCtx({ cookie, action, body, ip }) };
};

const makeUserSession = async (userId) => {
  const token = crypto.randomUUID().replaceAll('-', '').repeat(2);
  const nowIso = new Date().toISOString();
  await db.prepare(
    "INSERT INTO task12_sessions(token_digest,user_id,session_version,created_at,last_seen_at,expires_at,client_kind) SELECT ?,id,session_version,?,?,?,'browser' FROM task12_users WHERE id=?",
  ).bind(await sessionStorageKey(token), nowIso, nowIso, new Date(Date.now() + 600_000).toISOString(), userId).run();
  return token;
};

const signup = async (name, guest) => registerAccount(db, name, 'Safe-Testing-76!', {
  requestId: crypto.randomUUID(),
  passwordPepper: crypto.randomUUID(),
  registrationConsent: { terms_accepted: true, policy_versions: POLICY_VERSIONS },
  guestClaim: guest ? await registrationClaim(guest.ctx()) : null,
});

const uploadGuestFile = async (guest, bytes = 'hello-world', fileName = 'note.txt') => {
  const data = typeof bytes === 'string' ? bytes : bytes;
  const size = typeof data === 'string' ? Buffer.byteLength(data) : data.byteLength;
  const s = await createUploadSession(db, null, env, { guest_id: guest.transfer, total_bytes: size, file_count: 1, minutes: 1440 });
  assert.ok(Date.parse(s.expires_at) <= Date.now() + 1_800_000 + 5_000);
  const file_id = crypto.randomUUID().replaceAll('-', '');
  await allocateUploadFile(db, null, env, {
    guest_id: guest.transfer,
    session_id: s.id,
    file_id,
    file_name: fileName,
    relative_path: fileName,
    size_bytes: size,
    mime_type: 'text/plain',
  });
  await uploadPart(db, bucket, null, new Request(origin, {
    method: 'PUT',
    body: data,
    headers: { 'content-length': String(size) },
  }), s.id, file_id, 1, 'development', guest.transfer);
  return completeUploadSession(db, bucket, null, env, { guest_id: guest.transfer, session_id: s.id });
};

before(async () => {
  const files = (await readdir('cloudflare/migrations')).filter(x => x.endsWith('.sql')).sort();
  for (const name of files) {
    await db.exec((await readFile('cloudflare/migrations/' + name, 'utf8')).replace(/\r?\n/g, ' '));
  }
  await db.exec('UPDATE task71_control SET enabled=1');
});

after(() => mf.dispose());

test('1. workspace permissions matrix reports real status and prevents guest bypass of formal routes', async () => {
  const disabledRes = await handleTrial(makeCtx({ action: 'permissions', overrideEnv: { WYJ_DB: db } }));
  const disabledJson = await disabledRes.json();
  assert.equal(disabledJson.enabled, false);
  assert.equal(disabledJson.permissions.mode, 'anonymous');
  assert.equal(disabledJson.permissions.features.find(f => f.id === 'guest_trial_ai').allowed, false);
  assert.equal(disabledJson.permissions.features.find(f => f.id === 'guest_trial_ai').reasonCode, 'trial_disabled');
  assert.equal(disabledJson.permissions.features.find(f => f.id === 'public_home').allowed, true);
  assert.equal(disabledJson.permissions.features.find(f => f.id === 'local_quiz_tools').countsAi, false);

  const g = await issueGuest('192.0.2.61');
  const guestPermRes = await handleTrial(g.ctx('permissions'));
  assert.equal(guestPermRes.status, 200);
  const gp = (await guestPermRes.json()).permissions;
  assert.equal(gp.mode, 'guest');
  assert.equal(gp.retention.guestSessionTtlHours, 24);
  assert.equal(gp.retention.extendsOnBrowse, false);
  assert.equal(gp.features.find(f => f.id === 'guest_trial_lessons').allowed, true);
  assert.equal(gp.features.find(f => f.id === 'curriculum_free').allowed, false);
  assert.equal(gp.features.find(f => f.id === 'curriculum_free').reasonCode, 'auth_required');
  assert.equal(gp.features.find(f => f.id === 'curriculum_member_jp').reasonCode, 'auth_required');
  assert.equal(gp.features.find(f => f.id === 'paid_external_ai').guestAllowed, false);
  assert.equal(gp.features.find(f => f.id === 'guest_temp_transfer').maxBytes, 100_000_000);
  assert.equal(gp.features.find(f => f.id === 'guest_temp_room').messageFee, 'free');

  // Guest cookie cannot bypass formal Task49 curriculum API.
  const bypassRes = await handleTask49CurriculumRequest({
    env: { ...env, CLOUD_FOUNDATION_ENABLED: 'true', TASK11_CLOUD_READS_ENABLED: 'true', TASK12_CLOUD_ACCOUNTS_ENABLED: 'true', TASK49_CURRICULUM_ENABLED: 'true' },
    request: new Request(`${origin}/api/curriculum/courses`, {
      method: 'GET',
      headers: { Origin: origin, Cookie: g.cookie },
    }),
    data: { requestId: 'req-bypass' },
  });
  assert.equal(bypassRes.status, 401);

  // Authenticated non-member cannot see paid curriculum as allowed.
  const u = await signup('perm_user_1', null);
  const tok = await makeUserSession(u.id);
  const authPermRes = await handleTrial(makeCtx({ action: 'permissions', token: tok, ip: '192.0.2.61' }));
  const ap = (await authPermRes.json()).permissions;
  assert.equal(ap.mode, 'authenticated');
  assert.equal(ap.features.find(f => f.id === 'guest_trial_session').reasonCode, 'trial_guest_only');
  assert.equal(ap.features.find(f => f.id === 'curriculum_member_jp').reasonCode, 'membership_required');
  assert.equal(ap.features.find(f => f.id === 'curriculum_member_en').reasonCode, 'membership_required');
  assert.equal(ap.features.find(f => f.id === 'trial_archive').allowed, true);
  const byId = id => ap.features.find(f => f.id===id);
  assert.equal(byId('curriculum_free').route,'/curriculum');
  assert.equal(byId('paid_external_ai').route,'/account#membership');
  assert.equal(byId('paid_external_ai').allowed,false);
  assert.equal(byId('member_room_create').route,'/tools/temporary-room');
  assert.equal(byId('member_room_create').allowed,false);
  assert.equal(byId('account_finance').allowed,false);
  assert.equal(byId('public_study_copy').allowed,false);
});

test('2. guest lessons catalog, duplicate detection, wrong-exercise tracking and explanation recovery', async () => {
  const g = await issueGuest('192.0.2.62');
  const beforeSeed = await (await handleTrial(g.ctx('lessons'))).json();
  assert.deepEqual(beforeSeed.lessons, []);
  assert.equal(beforeSeed.catalog.slots.length, 6);
  assert.ok(beforeSeed.catalog.slots.every(s => s.status === 'unpublished' && s.freeAfterSignup === true));
  assert.ok(beforeSeed.catalog.memberOnlyLevels.includes('jlpt_n1'));
  assert.ok(beforeSeed.catalog.memberOnlyLevels.includes('cefr_c2'));

  await ensureBuiltinCurriculumSeeded(db);
  const afterSeed = await (await handleTrial(g.ctx('lessons'))).json();
  assert.equal(afterSeed.lessons.length, 1);
  const lesson = afterSeed.lessons[0];
  assert.equal(lesson.id, 'jp-starter-u1-l1');
  assert.equal(lesson.questions[0].explanation, undefined);

  const slot = afterSeed.catalog.slots.find(s => s.id === lesson.id);
  assert.equal(slot.status, 'available');

  // Wrong answer first submission records wrongExercises and returns explanation.
  const firstAns = await (await handleTrial(g.ctx('answer', { lesson: lesson.id, exercise: lesson.questions[0].id, answer: 'b' }))).json();
  assert.equal(firstAns.duplicate, false);
  assert.equal(firstAns.recordedCorrect, false);
  assert.deepEqual(firstAns.summary.wrongExercises, [lesson.questions[0].id]);
  assert.equal(firstAns.summary.status, 'in_progress');
  assert.ok(firstAns.explanation);

  // Duplicate retry with correct answer keeps original wrong result and flags duplicate: true.
  const dupAns = await (await handleTrial(g.ctx('answer', { lesson: lesson.id, exercise: lesson.questions[0].id, answer: 'a' }))).json();
  assert.equal(dupAns.duplicate, true);
  assert.equal(dupAns.recordedCorrect, false);
  assert.deepEqual(dupAns.summary.wrongExercises, [lesson.questions[0].id]);

  // Reloading lessons restores recordedCorrect and explanation for answered item only.
  const reloaded = (await (await handleTrial(g.ctx('lessons'))).json()).lessons[0];
  assert.equal(reloaded.questions[0].answered, true);
  assert.equal(reloaded.questions[0].recordedCorrect, false);
  assert.ok(reloaded.questions[0].explanation);
  assert.equal(reloaded.questions[1].explanation, undefined);
});

test('3. Workers AI chat.completion envelope, forbidden models, cache hit, pre-dispatch release, unknown-cost review and idempotency', async () => {
  const ip = '192.0.2.63';
  const g = await issueGuest(ip);
  const reqId = crypto.randomUUID();
  const baseAsk = { id: reqId, locale: 'en', question: 'Explain polite form' };

  // Paid/external/advanced models must be rejected.
  const forbidden = await askGuestDetailed(
    { env, request: makeCtx({ cookie: g.cookie, action: 'ask', ip }).request },
    g.id,
    { ...baseAsk, model: 'gpt-5.4-mini' },
    pricingPorts,
  );
  assert.equal(forbidden.ok, false);
  assert.equal(forbidden.code, 'trial_model_forbidden');
  assert.equal(forbidden.status, 403);

  // Pricing failure fails closed cleanly.
  const noPrice = await askGuestDetailed(
    { env, request: makeCtx({ cookie: g.cookie, action: 'ask', ip }).request },
    g.id,
    baseAsk,
    { catalog: async () => { throw Error('broken'); } },
  );
  assert.equal(noPrice.ok, false);
  assert.equal(noPrice.code, 'trial_pricing_unavailable');

  // Workers AI chat.completion envelope (aligning with commit 0321d932).
  let calls = 0;
  const envelopeEnv = {
    ...env,
    AI: {
      async run(model) {
        calls++;
        assert.equal(model, basic);
        return {
          object: 'chat.completion',
          choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: 'Envelope explanation' } }],
          usage: { prompt_tokens: 12, completion_tokens: 8 },
        };
      },
    },
  };
  const ok1 = await askGuestDetailed(
    { env: envelopeEnv, request: makeCtx({ cookie: g.cookie, action: 'ask', ip }).request },
    g.id,
    baseAsk,
    pricingPorts,
  );
  assert.equal(ok1.ok, true);
  assert.equal(ok1.answer, 'Envelope explanation');
  assert.equal(ok1.costMicros, 20);
  assert.equal(ok1.cached, false);
  assert.equal(calls, 1);

  // Idempotent replay with same request ID.
  const replay = await askGuestDetailed(
    { env: envelopeEnv, request: makeCtx({ cookie: g.cookie, action: 'ask', ip }).request },
    g.id,
    baseAsk,
    pricingPorts,
  );
  assert.equal(replay.ok, true);
  assert.equal(replay.replayed, true);
  assert.equal(replay.cached, true);
  assert.equal(replay.costMicros, 0);
  assert.equal(calls, 1);

  // Idempotency conflict when reusing request ID with different question.
  const conflict = await askGuestDetailed(
    { env: envelopeEnv, request: makeCtx({ cookie: g.cookie, action: 'ask', ip }).request },
    g.id,
    { ...baseAsk, question: 'Different question' },
    pricingPorts,
  );
  assert.equal(conflict.ok, false);
  assert.equal(conflict.code, 'trial_idempotency_conflict');
  assert.equal(conflict.status, 409);

  // Explicit opt-in session cache hit avoids supplier dispatch and cost.
  const cachedHit = await askGuestDetailed(
    { env: envelopeEnv, request: makeCtx({ cookie: g.cookie, action: 'ask', ip }).request },
    g.id,
    { id: crypto.randomUUID(), locale: 'en', question: 'Explain polite form', useCache: true },
    pricingPorts,
  );
  assert.equal(cachedHit.ok, true);
  assert.equal(cachedHit.cached, true);
  assert.equal(cachedHit.costMicros, 0);
  assert.equal(calls, 1);

  // Pre-dispatch abort releases held row (no call count, no cost retained).
  const ac = new AbortController();
  ac.abort();
  const tag = await dayTag(env, ip, Date.now());
  const beforeAbort = await db.prepare('SELECT count(*) n FROM task76_ai WHERE address_tag=?').bind(tag).first('n');
  const aborted = await askGuestDetailed(
    { env: envelopeEnv, request: makeCtx({ cookie: g.cookie, action: 'ask', ip }).request },
    g.id,
    { id: crypto.randomUUID(), locale: 'en', question: 'Will abort' },
    { ...pricingPorts, signal: ac.signal },
  );
  assert.equal(aborted.ok, false);
  assert.equal(aborted.code, 'trial_ai_cancelled');
  const afterAbort = await db.prepare('SELECT count(*) n FROM task76_ai WHERE address_tag=?').bind(tag).first('n');
  assert.equal(afterAbort, beforeAbort);

  // Confirmed non-billed rejection releases reservation cleanly.
  const rejectedEnv = {
    ...env,
    AI: { async run() { const err = Error('bad input'); err.billed = false; throw err; } },
  };
  const rejected = await askGuestDetailed(
    { env: rejectedEnv, request: makeCtx({ cookie: g.cookie, action: 'ask', ip }).request },
    g.id,
    { id: crypto.randomUUID(), locale: 'en', question: 'Rejected pre-bill' },
    pricingPorts,
  );
  assert.equal(rejected.ok, false);
  assert.equal(rejected.code, 'trial_ai_rejected');
  assert.equal(await db.prepare('SELECT count(*) n FROM task76_ai WHERE address_tag=?').bind(tag).first('n'), beforeAbort);

  // In-flight held request returns 409 trial_ai_in_progress on duplicate retry.
  const heldId = crypto.randomUUID();
  const heldDigest = await db.prepare('SELECT id FROM task76_sessions WHERE id=?').bind(g.id).first('id');
  const cryptoHash = await import('../functions/_lib/cloudflare-foundation.mjs').then(m => m.sha256Hex(heldDigest + ':' + heldId));
  await db.prepare("INSERT INTO task76_ai(id,session,day,address_tag,ceiling,cost,status,created,question) VALUES(?,?,?,?,100,100,'held',?,?)")
    .bind(cryptoHash, g.id, clockDay(Date.now()), tag, Date.now(), 'Pending question').run();
  const inProgress = await askGuestDetailed(
    { env: envelopeEnv, request: makeCtx({ cookie: g.cookie, action: 'ask', ip }).request },
    g.id,
    { id: heldId, locale: 'en', question: 'Pending question' },
    pricingPorts,
  );
  assert.equal(inProgress.ok, false);
  assert.equal(inProgress.code, 'trial_ai_in_progress');
  assert.equal(inProgress.status, 409);

  // Post-dispatch unknown cost transitions to review and retains ceiling.
  const brokenEnv = { ...env, AI: { async run() { return { object: 'chat.completion', choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: 'x' } }] }; } } };
  const unknownId = crypto.randomUUID();
  const unknownRes = await askGuestDetailed(
    { env: brokenEnv, request: makeCtx({ cookie: g.cookie, action: 'ask', ip }).request },
    g.id,
    { id: unknownId, locale: 'en', question: 'Unknown usage' },
    pricingPorts,
  );
  assert.equal(unknownRes.ok, false);
  assert.equal(unknownRes.code, 'trial_ai_unavailable');
  assert.equal(unknownRes.reviewPending, true);
  // Retrying that review-pending ID must NOT re-dispatch or return trial_budget.
  const retryReview = await askGuestDetailed(
    { env: envelopeEnv, request: makeCtx({ cookie: g.cookie, action: 'ask', ip }).request },
    g.id,
    { id: unknownId, locale: 'en', question: 'Unknown usage' },
    pricingPorts,
  );
  assert.equal(retryReview.ok, false);
  assert.equal(retryReview.code, 'trial_ai_review_pending');
  assert.equal(calls, 1);

  // Budget status endpoint reports exact IP counts and boolean site status (no site spend leak).
  const budgetRes = await (await handleTrial(g.ctx('budget'))).json();
  assert.equal(budgetRes.budget.ipLimits.maxCallsPerDay, GUEST_AI_IP_CALL_LIMIT);
  assert.equal(budgetRes.budget.ipLimits.maxCostMicrosPerDay, GUEST_AI_IP_COST_MICROS);
  assert.equal(budgetRes.budget.paidModelsAllowed, false);
  assert.equal(budgetRes.budget.walletRequired, false);
  assert.equal(budgetRes.budget.siteStatus, 'available');
  assert.equal(budgetRes.budget.siteDailyUsedMicros, undefined);
});

test('4. duplicate transfer receipt is idempotent and recovers pending delete', async () => {
  const g = await issueGuest('192.0.2.64');
  const share = await uploadGuestFile(g, 'receipt-bytes', 'r.txt');
  const fileId = share.files[0].file_id;
  const key = await db.prepare('SELECT object_key FROM task22_share_files WHERE share_id=?').bind(share.id).first('object_key');
  const grant = await authorizeShareDownload(db, bucket, env, { id: share.id, file_id: fileId });
  const tasks = [];
  const downloadRes = await streamFileDownload({ request: new Request(origin), env, waitUntil: p => tasks.push(p) }, share.id, fileId, grant.token);
  assert.equal(await downloadRes.text(), 'receipt-bytes');
  await Promise.all(tasks);

  // First acknowledgement fails to delete R2 (simulated transient storage failure).
  const failingStorage = {
    delete: async () => { throw Error('r2 transient'); },
    put: (...a) => bucket.put(...a),
    head: (...a) => bucket.head(...a),
    get: (...a) => bucket.get(...a),
  };
  const firstAck = await acknowledgeTrial(db, failingStorage, grant.token, { detailed: true });
  assert.equal(firstAck.acknowledged, true);
  assert.equal(firstAck.duplicate, false);
  assert.equal(firstAck.cleanupPending, true);
  assert.ok(await bucket.head(key));

  // Duplicate retry via handleTrial succeeds idempotently and completes the pending R2 deletion!
  const dupRes = await (await handleTrial(makeCtx({ action: 'received', body: { grant: grant.token } }))).json();
  assert.equal(dupRes.ok, true);
  assert.equal(dupRes.duplicate, true);
  assert.equal(dupRes.cleanupPending, false);
  assert.equal(await bucket.head(key), null);
});

test('5. explicit guest clear prevents resurrection; preferences do not extend 24h expiry', async () => {
  const g = await issueGuest('192.0.2.65');
  const initialExpiry = await db.prepare('SELECT expires FROM task76_sessions WHERE id=?').bind(g.id).first('expires');
  const prefRes = await (await handleTrial(g.ctx('preferences', { locale: 'ja', language: 'japanese' }))).json();
  assert.equal(prefRes.expiresAt, initialExpiry);
  const share = await uploadGuestFile(g, 'clear-me', 'clear.txt');

  // Clear guest data explicitly.
  const clearHttp = await handleTrial(g.ctx('clear'));
  const clearJson = await clearHttp.json();
  assert.equal(clearJson.cleared, true);
  assert.equal(clearJson.sharesRevoked, 1);
  assert.match(clearHttp.headers.get('set-cookie'), /Max-Age=0/);

  // Registering with the cleared cookie must NOT resurrect session or share.
  const account = await signup('after_clear_user', g);
  assert.equal((await storageV1(db, account.id)).usedBytes, 0);
  const tok = await makeUserSession(account.id);
  const arch = await (await handleTrial(makeCtx({ action: 'archive', token: tok }))).json();
  assert.equal(arch.profile, null);
  assert.equal(await db.prepare('SELECT state FROM task22_shares WHERE id=?').bind(share.id).first('state'), 'revoked');
});

test('6. capacity-safe registration inheritance, cross-account protection and retryable claim recovery', async () => {
  const g = await issueGuest('192.0.2.66');
  const share = await uploadGuestFile(g, 'inherit-me', 'inherit.txt');
  const originalExpiry = share.expires_at;

  // Bind guest session to userA, simulate share left pending due to capacity shortage.
  const userA = await signup('claim_owner_a', g);
  const userB = await signup('claim_other_b', null);
  const ref = await import('../functions/_lib/task76-guest.mjs').then(m => m.guestTransferRef(g.id));
  await db.prepare("UPDATE task22_shares SET owner_kind='guest', owner_ref=?1 WHERE id=?2").bind(ref, share.id).run();

  // Fill userA's 1GB base capacity using a synthetic remote stored reservation so share cannot fit.
  await db.prepare("INSERT INTO task71_remote(operation_id,subject,domain,bytes,state,updated_at) VALUES('op-fill-a',?,'library',999999999,'stored',?)")
    .bind(userA.id, Date.now()).run();

  const shortClaim = await retryGuestShareClaim(db, env, userA);
  assert.equal(shortClaim.ok, false);
  assert.equal(shortClaim.code, 'trial_capacity_insufficient');
  assert.equal(shortClaim.status, 413);
  assert.equal(await db.prepare('SELECT owner_kind FROM task22_shares WHERE id=?').bind(share.id).first('owner_kind'), 'guest');

  // Cross-account claim attempt cannot claim userA's session.
  const cross = await retryGuestShareClaim(db, env, userB);
  assert.equal(cross.ok, false);
  assert.equal(cross.code, 'trial_not_claimed');

  // Free space and retry claim: succeeds without extending original expires_at or copying files!
  await db.prepare("DELETE FROM task71_remote WHERE operation_id='op-fill-a'").run();
  const tokA = await makeUserSession(userA.id);
  const recovered = await (await handleTrial(makeCtx({ action: 'claim', token: tokA }))).json();
  assert.equal(recovered.ok, true);
  assert.deepEqual(recovered.transferredIds, [share.id]);
  const row = await db.prepare('SELECT owner_kind,owner_ref,expires_at FROM task22_shares WHERE id=?').bind(share.id).first();
  assert.equal(row.owner_kind, 'user');
  assert.equal(row.owner_ref, userA.id);
  assert.equal(row.expires_at, originalExpiry);

  // Archive includes inheritance summary and quiz summary.
  const arch = await (await handleTrial(makeCtx({ action: 'archive', token: tokA }))).json();
  assert.equal(arch.inheritance.inheritedShares.length, 1);
  assert.equal(arch.inheritance.pendingShares.length, 0);
  assert.equal(typeof arch.summary.trialLessonsCompleted, 'number');
});

test('7. sweepTrial flags stale held AI, returns structured receipt, and Task74 guest operations preserve privacy', async () => {
  const now = Date.now();
  const today = clockDay(now);
  await db.prepare("INSERT INTO task76_ai(id,session,day,address_tag,ceiling,cost,status,created,question,answer) VALUES('stale-held','',?,'secret-tag-hash',150,150,'held',?,'private q','private a')")
    .bind(today, now - GUEST_AI_STALE_HELD_MS - 5_000).run();
  await db.prepare("INSERT INTO task76_ai(id,session,day,address_tag,ceiling,cost,status,created,question,answer) VALUES('old-day-tag','','2025-01-01','old-tag-hash',10,5,'done',?,'old q','old a')")
    .bind(now - 90 * 86_400_000).run();

  const beforeOps = await readGuestOperations(db, { startMs: now - 30 * 86_400_000, stopMs: now + 1_000, nowMs: now });
  assert.equal(beforeOps.cleanup.staleHeldAi, 1);
  assert.equal(beforeOps.cleanup.staleAddressTags, 1);
  assert.equal(beforeOps.ai.daily.limitMicros, GUEST_AI_SITE_DAILY_MICROS);
  assert.equal(beforeOps.ai.monthly.limitMicros, GUEST_AI_SITE_MONTHLY_MICROS);
  assert.equal(beforeOps.conversion.sampleSufficient, false);
  assert.equal(beforeOps.conversion.inheritRate, null);

  // Verify zero PII/IP/plaintext leakage in serialized operations payload.
  const serialized = JSON.stringify(beforeOps);
  for (const forbidden of ['secret-tag-hash', 'old-tag-hash', 'private q', 'private a', 'old q', '192.0.2']) {
    assert.ok(!serialized.includes(forbidden), `leaked ${forbidden}`);
  }

  // Run cleanup worker entry point and verify structured guestCleanup receipt.
  const result = await cleanupTesting.runCleanup({ ...env, TASK76_CLEANUP: '1' });
  assert.equal(result.ok, true);
  assert.equal(result.guestCleanup.ok, true);
  assert.equal(result.guestCleanup.staleHeldFlagged, 1);
  assert.equal(result.guestCleanup.addressTagsCleared, 1);
  assert.equal(await db.prepare("SELECT status FROM task76_ai WHERE id='stale-held'").first('status'), 'review');
  assert.equal(await db.prepare("SELECT cost FROM task76_ai WHERE id='stale-held'").first('cost'), 150);

  // Verify Task74 readOperations includes aeris.guest seamlessly.
  const admin = await db.prepare("SELECT id,username,role FROM task12_users LIMIT 1").first();
  const adminRow = { id: admin.id, username: admin.username, role: 'super_admin', is_admin: true, is_super_admin: true, banned: 0, deleted: 0 };
  await db.prepare("UPDATE task12_users SET role='super_admin' WHERE id=?").bind(admin.id).run();
  const ops = await readOperations(env, adminRow, 30, 'req-t76-ops');
  assert.ok(ops.aeris.guest);
  assert.equal(ops.aeris.guest.privacyBasis, 'anonymous_aggregates_no_ip_no_plaintext');
  assert.equal(ops.aeris.guest.costBasis, 'quote_calculated_micros_not_supplier_invoice');
  assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results, []);
});
