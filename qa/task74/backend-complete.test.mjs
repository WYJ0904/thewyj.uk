import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { Miniflare } from 'miniflare';
import { unstable_splitSqlQuery } from 'wrangler';
import { handleTask74Request } from '../../functions/_lib/task74-api.mjs';
import { verifyTask74AuditChain } from '../../functions/_lib/task74-common.mjs';
import { sessionStorageKey, createSessionToken } from '../../functions/_lib/task12-crypto.mjs';
import { base64url } from '../../functions/_lib/ds-native-crypto.mjs';

const secret = ch => ch.repeat(43);

async function applyAllMigrations(db) {
  const files = (await readdir('cloudflare/migrations')).filter(f => f.endsWith('.sql')).sort();
  for (const file of files) {
    const sql = await readFile(`cloudflare/migrations/${file}`, 'utf8');
    const stmts = unstable_splitSqlQuery(sql).map(s => s.trim()).filter(Boolean);
    if (stmts.length) {
      await db.batch(stmts.map(s => db.prepare(s)));
    }
  }
}

async function seedUser(db, { id, username, role = 'user', adminRole = false, grantedBy = 'root-1' }) {
  const now = new Date().toISOString();
  await db.prepare(`INSERT INTO task12_users
    (id,username,username_normalized,password_hash,password_scheme,password_iterations,
     role,registered_at,last_login_at,created_at,updated_at,source_updated_at)
    VALUES(?1,?2,?3,'','reset_required',0,?4,?5,?5,?5,?5,?5)`).bind(
    id, username, username.toLowerCase(), role, now,
  ).run();
  if (adminRole) {
    await db.prepare(`INSERT INTO task18_admin_roles
      (user_id,role,granted_by_user_id,granted_by_username,granted_at,updated_at)
      VALUES(?1,'admin',?2,'root',?3,?3)`).bind(id, grantedBy, now).run();
  }
  const token = createSessionToken();
  const digest = await sessionStorageKey(token);
  const exp = new Date(Date.now() + 86_400_000).toISOString();
  await db.prepare(`INSERT INTO task12_sessions
    (token_digest,user_id,session_version,created_at,last_seen_at,expires_at,revoked)
    VALUES(?1,?2,1,?3,?3,?4,0)`).bind(digest, id, now, exp).run();
  await db.prepare(`INSERT OR IGNORE INTO task27_security(user_id,version,password_age_start_at)
    VALUES(?1,1,?2)`).bind(id, now).run();
  return { id, username, role, token, sessionDigest: digest };
}

async function issueStepUpGrant(db, user, scope) {
  const raw = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await sessionStorageKey(raw);
  const now = new Date().toISOString();
  const exp = new Date(Date.now() + 5 * 60_000).toISOString();
  await db.prepare(`INSERT INTO task27_challenges
    (token_digest,user_id,kind,method,code_hash,session_digest,session_version,security_version,
     scope,context_json,created_at,expires_at)
    VALUES(?1,?2,'grant','totp','',?3,1,1,?4,'{}',?5,?6)`).bind(
    digest, user.id, user.sessionDigest, scope, now, exp,
  ).run();
  return raw;
}

function makeContext(env, path, { method = 'GET', token = null, body = null } = {}) {
  const url = `http://127.0.0.1:8788${path}`;
  const headers = new Headers({ Origin: 'http://127.0.0.1:8788' });
  if (token) headers.set('X-Session-Token', token);
  if (body !== null) headers.set('Content-Type', 'application/json');
  const request = new Request(url, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  return { request, env, data: { requestId: `req_${crypto.randomUUID().slice(0, 8)}` } };
}

test('Task74 Aeris complete backend: RBAC, root protection, adjustments, config, support access, finance P&L, alerts & audit chain', async t => {
  const mf = new Miniflare({
    modules: true,
    script: 'export default {}',
    d1Databases: ['DB'],
    cf: false,
    outboundService() { throw new Error('network disabled'); },
  });
  t.after(() => mf.dispose());
  const db = await mf.getD1Database('DB');
  await applyAllMigrations(db);

  const env = {
    WYJ_DB: db,
    WYJ_ENVIRONMENT: 'development',
    CLOUD_FOUNDATION_ENABLED: 'true',
    TASK12_CLOUD_ACCOUNTS_ENABLED: 'true',
    TASK27_SECURITY_ENABLED: 'true',
    AERIS_DS_SSO_ENABLED: 'true',
    AERIS_DS_SSO_ISSUER: 'http://127.0.0.1:8788',
    AERIS_DS_SSO_ORIGIN: 'http://127.0.0.1:8789',
    AERIS_DS_SSO_CLIENT_ID: 'ds-dev-task74',
    AERIS_DS_SSO_CLIENT_SECRET: secret('A'),
    DS_SHARED_WALLET_SECRET: secret('W'),
    DS_SHARED_STORAGE_SECRET: secret('S'),
    DS_ACCOUNT_ERASURE_SECRET: secret('E'),
    DS_OPERATIONS_SECRET: secret('O'),
    DS_ADMIN_CONTROL_ENABLED: 'true',
    DS_ADMIN_CONTROL_SECRET: secret('C'),
    TASK44_TELEGRAM_BOT_TOKEN: '123456:TEST_SYNTHETIC_BOT_TOKEN',
  };

  const root = await seedUser(db, { id: 'root-1', username: 'owner', role: 'super_admin' });
  const admin = await seedUser(db, { id: 'admin-1', username: 'operator', role: 'user', adminRole: true });
  const user = await seedUser(db, { id: 'user-1', username: 'alice', role: 'user' });
  const otherAdmin = await seedUser(db, { id: 'admin-2', username: 'operator2', role: 'user', adminRole: true });

  // Mock DS state for isolated Aeris tests
  let dsState = {
    available: true,
    paidMicros: 5_000_000,
    giftMicros: 2_000_000,
    failConfigSync: false,
    mismatches: 0,
    unknownHolds: 0,
    unpricedCalls: 0,
    telegramFail: false,
    telegramTexts: [],
    postings: new Map(),
  };

  const mockTransport = async (url, init) => {
    if (String(url).includes('api.telegram.org')) {
      const parsed = JSON.parse(init.body);
      dsState.telegramTexts.push(parsed.text);
      if (dsState.telegramFail) {
        return new Response(JSON.stringify({ ok: false, description: 'server error' }), { status: 500 });
      }
      return new Response(JSON.stringify({ ok: true, result: { message_id: 42 } }), { status: 200 });
    }
    if (!dsState.available) throw new Error('ds_down');
    const purpose = init.headers['X-DS-Purpose'];
    const payload = JSON.parse(init.body);
    if (purpose === 'aeris-admin-read-v1') {
      if (payload.action === 'overview_dedup') {
        return new Response(JSON.stringify({
          ok: true, observedAt: Date.now(), activeSubjectCount: 1,
          activeSubjectDigests: ['shared-digest-mock'],
          wallet: { paidMicros: dsState.paidMicros, giftMicros: dsState.giftMicros, reservedMicros: 0, frozenMicros: 0, mismatches: dsState.mismatches },
          counts: { totalUsers: 3, signups: 1, generations: 5, unknownHolds: dsState.unknownHolds, unknownAmountMicros: 0, openAbuseReports: 0, unpricedCalls: dsState.unpricedCalls },
          activeConfig: null,
        }));
      }
      if (payload.action === 'finance_summary') {
        return new Response(JSON.stringify({
          ok: true,
          journal: {
            fundingCashMicros: 10_000_000,
            dsPaidUsageRevenueMicros: 2_000_000,
            dsGiftUsageMicros: 500_000,
            aerisPaidUsageRevenueMicros: 1_000_000,
            aerisGiftUsageMicros: 200_000,
            paidRefundsMicros: 300_000,
            giftRefundsMicros: 0,
            giftIssuedMicros: 2_000_000,
            giftClawedBackMicros: 0,
            paidUsageReversedMicros: 100_000,
          },
          expiredGiftMicros: 100_000,
          liability: { paidLiabilityMicros: dsState.paidMicros, giftLiabilityMicros: dsState.giftMicros, reservedMicros: 0 },
          supplier: { totalCalls: 10, unpricedCalls: dsState.unpricedCalls, cnyPricedCalls: 10 },
          openaiBudget: { enabled: 1, grantedMicros: 100_000_000 },
        }));
      }
      if (payload.action === 'support_inspect') {
        return new Response(JSON.stringify({
          ok: true, scope: payload.scope, redacted: true,
          sessions: { totalActive: 1 }, walletState: { paidMicros: dsState.paidMicros, giftMicros: dsState.giftMicros, reservedMicros: 0 },
          fileMetadataSummary: [{ domain: 'library', state: 'stored', count: 2, bytes: 2048 }],
        }));
      }
      return new Response(JSON.stringify({ ok: true, users: [], total: 0, orders: [], reports: [], byModel: [], models: [], byDomain: [], evictions: {} }));
    }
    if (purpose === 'aeris-admin-wallet-adjust-v1') {
      if (payload.action === 'preview') {
        const avail = payload.fundType === 'paid' ? dsState.paidMicros : dsState.giftMicros;
        const ok = payload.direction === 'credit' || avail >= payload.amountMicros;
        return new Response(JSON.stringify({
          ok: true, ownerId: payload.targetSubject, eligible: ok, errorCode: ok ? null : 'INSUFFICIENT_FUNDS',
          balanceBefore: { paidMicros: dsState.paidMicros, giftMicros: dsState.giftMicros, paidAvailableMicros: dsState.paidMicros, giftAvailableMicros: dsState.giftMicros },
          projectedAfter: { paidMicros: dsState.paidMicros, giftMicros: dsState.giftMicros },
          giftLots: [], activeHolds: [],
        }));
      }
      if (payload.action === 'execute') {
        if (dsState.postings.has(payload.operationId)) {
          return new Response(JSON.stringify({ ok: true, duplicate: true, ...dsState.postings.get(payload.operationId) }));
        }
        if (payload.direction === 'debit') {
          if (payload.fundType === 'paid' && payload.amountMicros > dsState.paidMicros) {
            return new Response(JSON.stringify({ ok: false, error: 'INSUFFICIENT_FUNDS' }), { status: 409 });
          }
          if (payload.fundType === 'gift' && payload.amountMicros > dsState.giftMicros) {
            return new Response(JSON.stringify({ ok: false, error: 'INSUFFICIENT_FUNDS' }), { status: 409 });
          }
        }
        const delta = payload.direction === 'credit' ? payload.amountMicros : -payload.amountMicros;
        if (payload.fundType === 'paid') dsState.paidMicros += delta; else dsState.giftMicros += delta;
        const receipt = {
          postingId: `ds_post_${payload.operationId}`,
          operationId: payload.operationId,
          amountMicros: payload.amountMicros,
          paidMicros: payload.fundType === 'paid' ? payload.amountMicros : 0,
          giftMicros: payload.fundType === 'gift' ? payload.amountMicros : 0,
          balanceAfter: { paidMicros: dsState.paidMicros, giftMicros: dsState.giftMicros },
        };
        dsState.postings.set(payload.operationId, receipt);
        return new Response(JSON.stringify({ ok: true, duplicate: false, ...receipt }));
      }
      if (payload.action === 'reverse') {
        const receipt = {
          postingId: `ds_rev_${payload.operationId}`,
          operationId: payload.operationId,
          sourcePostingId: payload.sourcePostingId,
          amountMicros: 500_000,
        };
        return new Response(JSON.stringify({ ok: true, duplicate: false, ...receipt }));
      }
    }
    if (purpose === 'aeris-admin-config-v1') {
      if (dsState.failConfigSync) {
        return new Response(JSON.stringify({ ok: false, error: 'SYNC_FAILED' }), { status: 503 });
      }
      return new Response(JSON.stringify({
        ok: true, versionNumber: payload.versionNumber, configSha256: payload.configSha256,
        status: payload.effectiveAt > Date.now() + 5000 ? 'scheduled' : 'active', appliedAt: Date.now(),
      }));
    }
    return new Response(JSON.stringify({ ok: true }));
  };

  const call = (path, opts) => handleTask74Request(makeContext(env, path, opts), {
    transport: mockTransport,
    emailSender: async () => ({ ok: true, id: 'email-msg-1' }),
  });

  // 1. Auth & RBAC + Admin parity + Root protection
  assert.equal((await call('/api/admin/v74/overview')).status, 401);
  assert.equal((await call('/api/admin/v74/overview', { token: user.token })).status, 403);
  assert.equal((await call('/api/admin/v74/overview', { token: admin.token })).status, 200);
  assert.equal((await call('/api/admin/v74/overview', { token: root.token })).status, 200);

  // Partial outage resilience: DS down does not break Aeris overview
  dsState.available = false;
  const degradedRes = await (await call('/api/admin/v74/overview?product=all', { token: admin.token })).json();
  assert.equal(degradedRes.ok, true);
  assert.equal(degradedRes.dsStatus, 'unavailable');
  assert.equal(degradedRes.ds, null);
  dsState.available = true;

  // Root owner protection & impersonation hard block
  const banRoot = await call('/api/admin/v74/users/root-1/action', {
    method: 'POST', token: admin.token, body: { action: 'ban', reason: 'trying to ban root' },
  });
  assert.equal(banRoot.status, 403);
  assert.equal((await banRoot.json()).code, 'root_protected');
  const imp = await call('/api/admin/v74/users/user-1/action', {
    method: 'POST', token: root.token, body: { action: 'impersonate', reason: 'trying impersonation' },
  });
  assert.equal(imp.status, 403);
  assert.equal((await imp.json()).code, 'impersonation_forbidden');

  // 2. Manual wallet adjustment: preview -> confirmation token -> 2FA -> execute -> replay -> reverse
  const adjInput = {
    targetUserId: 'user-1', product: 'shared', fundType: 'paid', direction: 'credit',
    amountMicros: 500_000, currency: 'CNY', giftExpiresAt: null, sourceRef: 'ticket-101', reason: '合成账户补偿测试',
  };
  const prevRes = await (await call('/api/admin/v74/wallet/adjustments/preview', {
    method: 'POST', token: admin.token, body: adjInput,
  })).json();
  assert.equal(prevRes.ok, true);
  assert.ok(prevRes.confirmationToken);

  const opId = 't74op-test-001';
  // Missing confirmation rejected
  assert.equal((await call('/api/admin/v74/wallet/adjustments', {
    method: 'POST', token: admin.token, body: { ...adjInput, operationId: opId, confirm: false, confirmationToken: prevRes.confirmationToken },
  })).status, 400);

  // Missing 2FA grant rejected
  const no2faPrev = await (await call('/api/admin/v74/wallet/adjustments/preview', {
    method: 'POST', token: admin.token, body: adjInput,
  })).json();
  assert.equal((await call('/api/admin/v74/wallet/adjustments', {
    method: 'POST', token: admin.token, body: { ...adjInput, operationId: opId, confirm: true, confirmationToken: no2faPrev.confirmationToken },
  })).status, 403);

  // Full valid execution
  const validPrev = await (await call('/api/admin/v74/wallet/adjustments/preview', {
    method: 'POST', token: admin.token, body: adjInput,
  })).json();
  const grant = await issueStepUpGrant(db, admin, `wallet_adjust:${opId}`);
  const execRes = await (await call('/api/admin/v74/wallet/adjustments', {
    method: 'POST', token: admin.token,
    body: { ...adjInput, operationId: opId, confirm: true, confirmationToken: validPrev.confirmationToken, grant },
  })).json();
  assert.equal(execRes.ok, true);
  assert.equal(execRes.state, 'posted');
  assert.equal(execRes.dsPostingId, `ds_post_${opId}`);

  // Idempotent replay returns exact same receipt without double credit
  const replay = await (await call('/api/admin/v74/wallet/adjustments', {
    method: 'POST', token: admin.token,
    body: { ...adjInput, operationId: opId, confirm: true, confirmationToken: validPrev.confirmationToken, grant },
  })).json();
  assert.equal(replay.duplicate, true);
  assert.equal(replay.dsPostingId, execRes.dsPostingId);
  assert.equal(dsState.paidMicros, 5_500_000);

  // Conflicting replay (same operationId, different amount) returns 409
  const conflictReplay = await call('/api/admin/v74/wallet/adjustments', {
    method: 'POST', token: admin.token,
    body: { ...adjInput, operationId: opId, amountMicros: 999_000, confirm: true, confirmationToken: validPrev.confirmationToken, grant },
  });
  assert.equal(conflictReplay.status, 409);

  // Reusing a consumed Task27 step-up grant on a new operation MUST return 403
  const opId2 = 't74op-test-reuse-grant';
  const prev2 = await (await call('/api/admin/v74/wallet/adjustments/preview', {
    method: 'POST', token: admin.token, body: adjInput,
  })).json();
  const reusedGrantRes = await call('/api/admin/v74/wallet/adjustments', {
    method: 'POST', token: admin.token,
    body: { ...adjInput, operationId: opId2, confirm: true, confirmationToken: prev2.confirmationToken, grant },
  });
  assert.equal(reusedGrantRes.status, 403);

  // Wallet ledger endpoint
  const ledgerRes = await (await call('/api/admin/v74/wallet/ledger?page=1&limit=10', { token: admin.token })).json();
  assert.equal(ledgerRes.ok, true);
  assert.equal(ledgerRes.dsStatus, 'available');

  // Reversal creates a new record (never modifies original)
  const revOpId = 't74rev-test-001';
  const revGrant = await issueStepUpGrant(db, admin, `wallet_reverse:${execRes.id}`);
  const revRes = await (await call(`/api/admin/v74/wallet/adjustments/${execRes.id}/reverse`, {
    method: 'POST', token: admin.token,
    body: { operationId: revOpId, reason: '人工测试冲销原调账分录', grant: revGrant },
  })).json();
  assert.equal(revRes.ok, true);
  assert.equal(revRes.dsPostingId, `ds_rev_${revOpId}`);

  // 3. Dynamic Commercial Config: validation guardrails, draft -> preview -> publish -> fail-safe -> rollback
  const badCfg = await call('/api/admin/v74/config/drafts', {
    method: 'POST', token: admin.token,
    body: { patch: { ai: { openaiGrantHardCapUsd: 150 } }, reason: 'invalid cap' },
  });
  assert.equal(badCfg.status, 400);

  const badPriv = await call('/api/admin/v74/config/drafts', {
    method: 'POST', token: admin.token,
    body: { patch: { privacy: { allowPrivateToPublicByConfig: true } }, reason: 'invalid privacy' },
  });
  assert.equal(badPriv.status, 400);

  const draft1 = await (await call('/api/admin/v74/config/drafts', {
    method: 'POST', token: admin.token,
    body: { scope: 'both', patch: { ai: { billingMultiplier: 1.25 } }, reason: '测试动态调整倍率' },
  })).json();
  assert.equal(draft1.ok, true);
  assert.equal(draft1.versionNumber, 1);

  const cfgPrev = await (await call(`/api/admin/v74/config/drafts/${draft1.id}/preview`, {
    method: 'POST', token: admin.token, body: {},
  })).json();
  const cfgGrant = await issueStepUpGrant(db, admin, `config_publish:${draft1.id}`);
  const pub1 = await (await call('/api/admin/v74/config/publish', {
    method: 'POST', token: admin.token,
    body: { draftId: draft1.id, reason: '发布动态配置 v1', confirm: true, confirmationToken: cfgPrev.confirmationToken, grant: cfgGrant },
  })).json();
  assert.equal(pub1.ok, true);
  assert.equal(pub1.status, 'active');
  assert.equal(pub1.dsSyncStatus, 'synced');

  // Fail-safe: DS sync failure preserves v1 as active & records critical alert!
  const draft2 = await (await call('/api/admin/v74/config/drafts', {
    method: 'POST', token: admin.token,
    body: { scope: 'both', patch: { ai: { billingMultiplier: 1.5 } }, reason: '测试同步失败保留旧版本' },
  })).json();
  const cfgPrev2 = await (await call(`/api/admin/v74/config/drafts/${draft2.id}/preview`, {
    method: 'POST', token: admin.token, body: {},
  })).json();
  const cfgGrant2 = await issueStepUpGrant(db, admin, `config_publish:${draft2.id}`);
  dsState.failConfigSync = true;
  const pub2Fail = await call('/api/admin/v74/config/publish', {
    method: 'POST', token: admin.token,
    body: { draftId: draft2.id, reason: '尝试发布 v2', confirm: true, confirmationToken: cfgPrev2.confirmationToken, grant: cfgGrant2 },
  });
  assert.equal(pub2Fail.status, 502);
  dsState.failConfigSync = false;

  const listAfterFail = await (await call('/api/admin/v74/config', { token: admin.token })).json();
  assert.equal(listAfterFail.active.versionNumber, 1);

  // Rollback creates NEW version number 3 pointing back to baseline (0)
  const rbGrant = await issueStepUpGrant(db, admin, 'config_rollback:0');
  const rb = await (await call('/api/admin/v74/config/rollback', {
    method: 'POST', token: admin.token,
    body: { targetVersionNumber: 0, reason: '回退至基线配置', grant: rbGrant },
  })).json();
  assert.equal(rb.ok, true);
  assert.equal(rb.versionNumber, 3);
  assert.equal(rb.rollbackTo, 0);

  // 4. User-authorized temporary support access + E2EE hard block + revocation
  const e2eeReq = await call('/api/admin/v74/support-access/request', {
    method: 'POST', token: admin.token,
    body: { userId: 'user-1', scopes: ['e2ee_chat'], durationMinutes: 30, purpose: 'trying e2ee' },
  });
  assert.equal(e2eeReq.status, 403);

  const reqGrant = await (await call('/api/admin/v74/support-access/request', {
    method: 'POST', token: admin.token,
    body: { userId: 'user-1', scopes: ['learning_summary', 'ds_session_diagnostics'], durationMinutes: 60, purpose: '排查用户同步与学习计数问题' },
  })).json();
  assert.equal(reqGrant.status, 'requested');

  // Cannot inspect before user approves
  assert.equal((await call(`/api/admin/v74/support-access/${reqGrant.id}/inspect`, {
    method: 'POST', token: admin.token, body: { scope: 'learning_summary' },
  })).status, 403);

  // User approves
  const approved = await (await call(`/api/account/support-access/${reqGrant.id}/approve`, {
    method: 'POST', token: user.token, body: { confirm: true },
  })).json();
  assert.equal(approved.status, 'active');

  // Authorized admin inspects allowed scope -> succeeds & redacted
  const inspectOk = await (await call(`/api/admin/v74/support-access/${reqGrant.id}/inspect`, {
    method: 'POST', token: admin.token, body: { scope: 'ds_session_diagnostics' },
  })).json();
  assert.equal(inspectOk.ok, true);
  assert.equal(inspectOk.redacted, true);

  // Another admin cannot reuse/transfer grant
  assert.equal((await call(`/api/admin/v74/support-access/${reqGrant.id}/inspect`, {
    method: 'POST', token: otherAdmin.token, body: { scope: 'learning_summary' },
  })).status, 403);

  // Out-of-scope denied
  assert.equal((await call(`/api/admin/v74/support-access/${reqGrant.id}/inspect`, {
    method: 'POST', token: admin.token, body: { scope: 'clipboard_metadata' },
  })).status, 403);

  // E2EE always denied even on active grant
  assert.equal((await call(`/api/admin/v74/support-access/${reqGrant.id}/inspect`, {
    method: 'POST', token: admin.token, body: { scope: 'e2ee_chat' },
  })).status, 403);

  // User revokes -> immediate 403
  assert.equal((await call(`/api/account/support-access/${reqGrant.id}/revoke`, {
    method: 'POST', token: user.token, body: { reason: '问题已解决' },
  })).status, 200);
  assert.equal((await call(`/api/admin/v74/support-access/${reqGrant.id}/inspect`, {
    method: 'POST', token: admin.token, body: { scope: 'learning_summary' },
  })).status, 403);

  // 5. Complete Finance Analytics, Operating Expenses & CSV Export formula neutralization
  const nowMs = Date.now();
  const exp = await (await call('/api/admin/v74/finance/expenses', {
    method: 'POST', token: admin.token,
    body: {
      name: '=SUM(A1) Cloudflare Workers',
      category: 'cloudflare',
      amountMinor: 500,
      currency: 'USD',
      fxRateToCny: '7.2',
      fxSource: 'synthetic_fixture',
      billingCycle: 'monthly',
      allocationStart: new Date(nowMs - 15 * 86_400_000).toISOString(),
      allocationEnd: new Date(nowMs + 15 * 86_400_000).toISOString(),
      note: '测试固定成本分摊',
    },
  })).json();
  assert.equal(exp.ok, true);

  const fin = await (await call('/api/admin/v74/finance/analytics?days=30', { token: admin.token })).json();
  assert.equal(fin.ok, true);
  assert.equal(fin.cashflow.rechargeDepositCashMicros, 10_000_000);
  // Realized wallet revenue = 2M + 1M - 0.3M refund - 0.1M reversal = 2.6M (NOT 10M cash deposit!)
  assert.equal(fin.revenue.walletUsageNetMicros, 2_600_000);
  assert.ok(fin.costs.fixedOperatingMicros > 0);
  assert.equal(fin.gifts.issuedFaceMicros, 2_000_000);

  const csvRes = await call('/api/admin/v74/finance/export?format=csv&days=30', { token: admin.token });
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.match(csvText, /cashflow\.rechargeDepositCashMicros/);

  // 6. Alert Center: configure channels, evaluate, dedup/merge, claim, resolve, unconfigured email & Telegram retry
  const tgGrant = await issueStepUpGrant(db, admin, 'alert_channel:telegram');
  await call('/api/admin/v74/alerts/channels/telegram', {
    method: 'PUT', token: admin.token,
    body: { enabled: true, minSeverity: 'critical', mode: 'immediate', recipients: ['123456'], grant: tgGrant },
  });
  const mailGrant = await issueStepUpGrant(db, admin, 'alert_channel:email');
  await call('/api/admin/v74/alerts/channels/email', {
    method: 'PUT', token: admin.token,
    body: { enabled: true, minSeverity: 'critical', mode: 'immediate', recipients: ['ops@example.com'], grant: mailGrant },
  });
  // Insert synthetic open critical alert scenario with secret token text to verify redaction
  await db.prepare(`INSERT INTO task74_config_versions
    (id,version_number,status,scope,config_json,config_sha256,created_by,created_at,updated_at)
    VALUES('t74cfg_fail_red','99','publish_failed','both','{}',?1,'admin-1',?2,?2)`).bind(
    'a'.repeat(64), new Date().toISOString(),
  ).run();

  dsState.telegramFail = true;
  const eval1 = await (await call('/api/admin/v74/alerts/evaluate', { method: 'POST', token: admin.token })).json();
  assert.ok(eval1.opened >= 1);
  // Call evaluate directly with NO emailSender to confirm unconfigured email records skipped_unconfigured
  const evalNoMail = await (await handleTask74Request(
    makeContext(env, '/api/admin/v74/alerts/evaluate', { method: 'POST', token: admin.token }),
    { transport: mockTransport },
  )).json();
  assert.equal(evalNoMail.opened, 0);
  assert.ok(evalNoMail.merged >= 1);

  // Confirm Telegram failed delivery -> retry succeeds with attempts === 2
  const failedDeliv = await db.prepare("SELECT * FROM task74_alert_deliveries WHERE channel='telegram' AND status='failed' LIMIT 1").first();
  assert.ok(failedDeliv);
  dsState.telegramFail = false;
  const retryRes = await (await call('/api/admin/v74/alerts/deliveries/retry', {
    method: 'POST', token: admin.token, body: { eventId: failedDeliv.event_id },
  })).json();
  assert.equal(retryRes.ok, true);
  assert.equal(retryRes.retried[0].status, 'sent');
  assert.equal(retryRes.retried[0].attempts, 2);

  // Confirm unconfigured email channel is never marked 'sent'
  await db.prepare(`INSERT INTO task74_alert_events
    (id,dedup_key,source_domain,severity,status,title,summary,first_seen_at,last_seen_at,updated_at)
    VALUES('t74alt_secret_test','secret_leak_check','ops','critical','open','Alert Bearer SECRET_JWT_1234567890_TOKEN',
            'Token abcdefghijklmnopqrstuvwxyz1234567890',?1,?1,?1)`).bind(new Date().toISOString()).run();
  await handleTask74Request(
    makeContext(env, '/api/admin/v74/alerts/t74alt_secret_test/action', { method: 'POST', token: admin.token, body: { action: 'escalate', note: 'test redact' } }),
    { transport: mockTransport },
  );
  const emailDeliv = await db.prepare("SELECT status FROM task74_alert_deliveries WHERE event_id='t74alt_secret_test' AND channel='email'").first();
  assert.equal(emailDeliv?.status, 'skipped_unconfigured');
  assert.ok(dsState.telegramTexts.some(txt => txt.includes('[REDACTED_TOKEN]') && !txt.includes('SECRET_JWT_1234567890_TOKEN')));

  // Exercise the existing transactional mail path without sending external mail.
  const envelopes=[];
  const withMail={...env,EMAIL_SENDING_ENABLED:'true',EMAIL_TRANSPORT:'binding',EMAIL:{
    send:async payload=>{envelopes.push(payload);return {queued:['ops@example.com']};}
  }};
  const resolved=await handleTask74Request(
    makeContext(withMail,'/api/admin/v74/alerts/t74alt_secret_test/action',{method:'POST',token:admin.token,body:{action:'resolve',note:'local only'}}),
    {transport:mockTransport},
  );
  assert.equal(resolved.status,200);
  assert.equal(envelopes.length,1);
  assert.ok(!JSON.stringify(envelopes).includes('SECRET_JWT_1234567890_TOKEN'));
  const receipt=await db.prepare("SELECT status,sent_at FROM task74_alert_deliveries WHERE event_id='t74alt_secret_test' AND channel='email' AND event_phase='resolved'").first();
  assert.deepEqual(receipt,{status:'queued',sent_at:''});

  // Second evaluation merges into existing alert instead of duplicating!
  const eval2 = await (await call('/api/admin/v74/alerts/evaluate', { method: 'POST', token: admin.token })).json();
  assert.equal(eval2.opened, 0);
  assert.ok(eval2.merged >= 1);

  const alertList = await (await call('/api/admin/v74/alerts', { token: admin.token })).json();
  const targetAlert = alertList.events.find(e => e.status === 'open');
  assert.ok(targetAlert);
  assert.equal((await call(`/api/admin/v74/alerts/${targetAlert.id}/action`, {
    method: 'POST', token: admin.token, body: { action: 'claim', note: '已认领处理' },
  })).status, 200);
  assert.equal((await call(`/api/admin/v74/alerts/${targetAlert.id}/action`, {
    method: 'POST', token: admin.token, body: { action: 'resolve', note: '已恢复' },
  })).status, 200);

  // 7. Growth, AI, Storage (overview, subject & guardrail reject), Moderation, Ops endpoints respond cleanly
  assert.equal((await call('/api/admin/v74/ai/overview?days=30', { token: admin.token })).status, 200);
  assert.equal((await call('/api/admin/v74/storage/overview', { token: admin.token })).status, 200);
  const subjStorage = await (await call('/api/admin/v74/storage/subjects/user-1', { token: admin.token })).json();
  assert.equal(subjStorage.ok, true);
  assert.equal(subjStorage.redacted, true);
  const badStorage = await call('/api/admin/v74/storage/actions', {
    method: 'POST', token: admin.token, body: { action: 'skip_protection', subjectId: 'user-1', reason: 'bypass' },
  });
  assert.equal(badStorage.status, 403);
  assert.equal((await badStorage.json()).code, 'storage_guardrail_violation');
  const dryRunStorage = await (await call('/api/admin/v74/storage/actions', {
    method: 'POST', token: admin.token, body: { action: 'dry_run_cleanup_check', reason: 'gate check' },
  })).json();
  assert.equal(dryRunStorage.ok, true);
  assert.equal(dryRunStorage.dryRun, true);
  assert.equal((await call('/api/admin/v74/growth/overview?days=30', { token: admin.token })).status, 200);
  assert.equal((await call('/api/admin/v74/moderation/queue', { token: admin.token })).status, 200);
  assert.equal((await call('/api/admin/v74/ops/overview', { token: admin.token })).status, 200);

  // 8. Tamper-evident audit chain verification MUST pass
  const chain = await verifyTask74AuditChain(db);
  assert.equal(chain.valid, true);
  assert.ok(chain.checked >= 8);
});
