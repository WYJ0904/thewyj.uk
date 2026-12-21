import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { Miniflare } from 'miniflare';
import { unstable_splitSqlQuery } from 'wrangler';
import { handleTask74Request } from '../../functions/_lib/task74-api.mjs';
import { parseGiftExpiryMs } from '../../functions/_lib/task74-wallet-admin.mjs';
import { listMembershipPlans, createPaymentOrder } from '../../functions/_lib/task13-service.mjs';
import { lockQuote } from '../../functions/_lib/task69-pricing.mjs';
import { admitGuest } from '../../functions/_lib/task76-api.mjs';
import { guestBudgetStatus } from '../../functions/_lib/task76-permissions.mjs';
import { sessionStorageKey, createSessionToken } from '../../functions/_lib/task12-crypto.mjs';
import { base64url } from '../../functions/_lib/ds-native-crypto.mjs';

const secret = ch => ch.repeat(43);

async function applyAllMigrations(db) {
  const files = (await readdir('cloudflare/migrations')).filter(f => f.endsWith('.sql')).sort();
  for (const file of files) {
    const sql = await readFile(`cloudflare/migrations/${file}`, 'utf8');
    const stmts = unstable_splitSqlQuery(sql).map(s => s.trim()).filter(Boolean);
    if (stmts.length) await db.batch(stmts.map(s => db.prepare(s)));
  }
}

async function seedUser(db, { id, username, role = 'user', adminRole = false, banned = 0, deleted = 0 }) {
  const now = new Date().toISOString();
  await db.prepare(`INSERT INTO task12_users
    (id,username,username_normalized,password_hash,password_scheme,password_iterations,
     role,banned,deleted,registered_at,last_login_at,created_at,updated_at,source_updated_at)
    VALUES(?1,?2,?3,'','reset_required',0,?4,?5,?6,?7,?7,?7,?7,?7)`).bind(
    id, username, username.toLowerCase(), role, banned, deleted, now,
  ).run();
  if (adminRole) {
    await db.prepare(`INSERT INTO task18_admin_roles
      (user_id,role,granted_by_user_id,granted_by_username,granted_at,updated_at)
      VALUES(?1,'admin','root-1','root',?2,?2)`).bind(id, now).run();
  }
  const token = createSessionToken();
  const digest = await sessionStorageKey(token);
  const exp = new Date(Date.now() + 86_400_000).toISOString();
  await db.prepare(`INSERT INTO task12_sessions
    (token_digest,user_id,session_version,created_at,last_seen_at,expires_at,revoked)
    VALUES(?1,?2,1,?3,?3,?4,0)`).bind(digest, id, now, exp).run();
  await db.prepare(`INSERT OR IGNORE INTO task27_security(user_id,version,password_age_start_at)
    VALUES(?1,1,?2)`).bind(id, now).run();
  return { id, username, role, token, sessionDigest: digest, is_super_admin: role === 'super_admin' };
}

async function issueGrant(db, user, scope) {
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
  return {
    request: new Request(url, { method, headers, body: body !== null ? JSON.stringify(body) : undefined }),
    env,
    data: { requestId: `req_${crypto.randomUUID().slice(0, 8)}` },
  };
}

test('parseGiftExpiryMs accepts ISO date, ISO datetime, ms integer and rejects malformed strings', () => {
  assert.deepEqual(parseGiftExpiryMs(undefined), { ok: true, value: null });
  assert.deepEqual(parseGiftExpiryMs(''), { ok: true, value: null });
  const dateParsed = parseGiftExpiryMs('2027-06-15');
  assert.equal(dateParsed.ok, true);
  assert.equal(new Date(dateParsed.value).toISOString(), '2027-06-15T23:59:59.999Z');
  const isoParsed = parseGiftExpiryMs('2027-06-15T12:30:00Z');
  assert.equal(isoParsed.ok, true);
  assert.equal(isoParsed.value, Date.parse('2027-06-15T12:30:00Z'));
  const msParsed = parseGiftExpiryMs(1813062600000);
  assert.deepEqual(msParsed, { ok: true, value: 1813062600000 });
  assert.equal(parseGiftExpiryMs('2027-02-30').ok, false);
  assert.equal(parseGiftExpiryMs('not-a-date').ok, false);
  assert.equal(parseGiftExpiryMs('2027-06-15 12:00').ok, false);
});

test('V7.0 Aeris backend completion: wallet init, ISO expiry, lost-receipt recovery, dynamic config wiring & DS-cost finance P&L', async t => {
  const mf = new Miniflare({ modules: true, script: 'export default {}', d1Databases: ['DB'], cf: false });
  t.after(() => mf.dispose());
  const db = await mf.getD1Database('DB');
  await applyAllMigrations(db);

  const root = await seedUser(db, { id: 'root-1', username: 'root', role: 'super_admin' });
  const admin = await seedUser(db, { id: 'admin-1', username: 'admin', adminRole: true });
  const user1 = await seedUser(db, { id: 'user-1', username: 'alice' });
  await seedUser(db, { id: 'user-banned', username: 'banned', banned: 1 });

  const env = {
    WYJ_DB: db,
    WYJ_ENVIRONMENT: 'development',
    CLOUD_FOUNDATION_ENABLED: 'true',
    TASK12_CLOUD_ACCOUNTS_ENABLED: 'true',
    TASK27_SECURITY_ENABLED: 'true',
    AERIS_DS_SSO_ENABLED: 'true',
    AERIS_DS_SSO_ISSUER: 'http://127.0.0.1:8788',
    AERIS_DS_SSO_ORIGIN: 'http://127.0.0.1:8787',
    AERIS_DS_SSO_CLIENT_ID: 'ds-local-test',
    AERIS_DS_SSO_CLIENT_SECRET: secret('a'),
    DS_SHARED_WALLET_SECRET: secret('b'),
    DS_SHARED_STORAGE_SECRET: secret('c'),
    DS_ACCOUNT_ERASURE_SECRET: secret('d'),
    DS_OPERATIONS_SECRET: secret('e'),
    DS_ADMIN_CONTROL_ENABLED: 'true',
    DS_ADMIN_CONTROL_SECRET: secret('f'),
    TASK76_GUEST: '1',
    TASK76_SECRET: secret('g'),
    TASK70_AI_ENABLED: 'true',
  };

  // Simulated DS transport tracking wallet init, adjustment commits, lookup, and finance supplier costs.
  const dsWallets = new Map();
  const dsAdjustments = new Map();
  let simulateTimeoutOnExecute = false;
  let dsSupplierUnpriced = 0;

  const mockTransport = async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.action === 'users_list') {
      return Response.json({ ok: true, users: [], total: 0 });
    }
    if (body.action === 'status') {
      const w = dsWallets.get(body.targetSubject);
      return Response.json({
        ok: true, walletInitialized: Boolean(w), walletEligible: true, hasDsAccount: Boolean(w),
        sharedSubjectStatus: w ? 'initialized' : 'missing', errorCode: w ? null : 'WALLET_NOT_INITIALIZED',
        userId: w?.ownerId ?? null, ownerId: w?.ownerId ?? null, balance: w?.balance ?? null,
      });
    }
    if (body.action === 'initialize') {
      const existed = dsWallets.has(body.targetSubject);
      if (!existed) {
        dsWallets.set(body.targetSubject, {
          ownerId: `ds-${body.targetSubject}`,
          balance: { paidMicros: 0, giftMicros: 0, reservedMicros: 0, availableMicros: 0, paidAvailableMicros: 0, giftAvailableMicros: 0, frozenMicros: 0 },
        });
      }
      const w = dsWallets.get(body.targetSubject);
      return Response.json({
        ok: true, created: !existed, walletInitialized: true, walletEligible: true,
        sharedSubjectStatus: 'initialized', userId: w.ownerId, ownerId: w.ownerId, balance: w.balance,
      });
    }
    if (body.action === 'preview') {
      const w = dsWallets.get(body.targetSubject);
      if (!w) {
        return Response.json({ ok: false, error: 'TARGET_NOT_FOUND', walletInitialized: false, walletEligible: true, sharedSubjectStatus: 'missing' }, { status: 404 });
      }
      return Response.json({
        ok: true, ownerId: w.ownerId, eligible: true, errorCode: null,
        giftExpiresAt: body.giftExpiresAt ?? null,
        balanceBefore: w.balance, projectedAfter: w.balance, giftLots: [], activeHolds: [],
      });
    }
    if (body.action === 'execute') {
      const postingId = `t74adj:${body.operationId}`;
      if (!dsAdjustments.has(body.operationId)) {
        dsAdjustments.set(body.operationId, {
          ok: true, found: true, operationId: body.operationId, postingId,
          ownerId: `ds-${body.targetSubject}`, targetSubject: body.targetSubject,
          fundType: body.fundType, direction: body.direction, amountMicros: body.amountMicros,
          giftExpiresAt: body.giftExpiresAt,
        });
      }
      if (simulateTimeoutOnExecute) {
        simulateTimeoutOnExecute = false;
        throw new Error('simulated network timeout after DS commit');
      }
      return Response.json(dsAdjustments.get(body.operationId));
    }
    if (body.action === 'lookup') {
      const rec = dsAdjustments.get(body.operationId);
      return Response.json(rec ? { ok: true, found: true, ...rec } : { ok: true, found: false, operationId: body.operationId });
    }
    if (body.action === 'publish' || body.action === 'rollback') {
      return Response.json({ ok: true, versionNumber: body.versionNumber, configSha256: body.configSha256, status: 'active', appliedAt: Date.now() });
    }
    if (body.action === 'finance_summary') {
      return Response.json({
        ok: true,
        journal: {
          fundingCashMicros: 100_000_000,
          dsPaidUsageRevenueMicros: 10_000_000,
          aerisPaidUsageRevenueMicros: 5_000_000,
          paidRefundsMicros: 0,
          giftRefundsMicros: 0,
          giftIssuedMicros: 0,
          giftClawedBackMicros: 0,
          paidUsageReversedMicros: 0,
          dsGiftUsageMicros: 0,
          aerisGiftUsageMicros: 0,
        },
        expiredGiftMicros: 0,
        liability: { paidLiabilityMicros: 85_000_000, giftLiabilityMicros: 0, reservedMicros: 0 },
        supplier: {
          totalCalls: 2, measuredCalls: 2 - dsSupplierUnpriced, reviewedCalls: 0,
          unpricedCalls: dsSupplierUnpriced, cnyPricedCalls: 2 - dsSupplierUnpriced,
          actualCnyMicros: 4_000_000, actualUsdMicros: 0, estimatedCnyMicros: 0, estimatedUsdMicros: 0,
          waivedCalls: 0, waivedActualCnyMicros: 0, freeCalls: 0, freeActualCnyMicros: 0,
          byProvider: { deepseek: { calls: 2, actualCnyMicros: 4_000_000, actualUsdMicros: 0, unpricedCalls: dsSupplierUnpriced } },
          byModality: { text: { calls: 2, actualCnyMicros: 4_000_000, actualUsdMicros: 0, unpricedCalls: dsSupplierUnpriced } },
          dailyCosts: { '2026-12-20': { actualCnyMicros: 4_000_000, actualUsdMicros: 0, unpricedCalls: dsSupplierUnpriced, calls: 2 } },
        },
        dailyRevenue: [{ day: '2026-12-20', fundingCashMicros: 100_000_000, dsPaidUsageMicros: 10_000_000, aerisPaidUsageMicros: 5_000_000, paidRefundsMicros: 0 }],
      });
    }
    return Response.json({ ok: true, entries: [], active: null });
  };

  // 1. Admin wallet search + init (banned rejected, eligible initialized)
  const searchRes = await handleTask74Request(makeContext(env, '/api/admin/v74/wallet/users?q=alice', { token: admin.token }), { transport: mockTransport }).then(r => r.json());
  assert.equal(searchRes.ok, true);
  assert.equal(searchRes.users[0].walletInitialized, false);
  assert.equal(searchRes.users[0].sharedSubjectStatus, 'missing');

  const initBanned = await handleTask74Request(makeContext(env, '/api/admin/v74/wallet/initialize', {
    method: 'POST', token: admin.token, body: { targetUserId: 'user-banned' },
  }), { transport: mockTransport });
  assert.equal(initBanned.status, 409);

  const previewBeforeInit = await handleTask74Request(makeContext(env, '/api/admin/v74/wallet/adjustments/preview', {
    method: 'POST', token: admin.token, body: {
      targetUserId: user1.id, product: 'aeris', fundType: 'gift', direction: 'credit',
      amountMicros: 1_000_000, currency: 'CNY', giftExpiresAt: '2027-06-15', reason: 'Pre-init check',
    },
  }), { transport: mockTransport });
  assert.equal(previewBeforeInit.status, 404);
  const preJson = await previewBeforeInit.json();
  assert.equal(preJson.code, 'wallet_not_initialized');
  assert.equal(preJson.canInitialize, true);

  const initOk = await handleTask74Request(makeContext(env, '/api/admin/v74/wallet/initialize', {
    method: 'POST', token: admin.token, body: { targetUserId: user1.id },
  }), { transport: mockTransport }).then(r => r.json());
  assert.equal(initOk.ok, true);
  assert.equal(initOk.walletInitialized, true);

  // 2. Preview ISO date string -> execute with lost receipt -> cross-device pending list -> server reconcile recovery!
  const isoStr = new Date(Date.now() + 60 * 86_400_000).toISOString();
  const prevRes = await handleTask74Request(makeContext(env, '/api/admin/v74/wallet/adjustments/preview', {
    method: 'POST', token: admin.token, body: {
      targetUserId: user1.id, product: 'aeris', fundType: 'gift', direction: 'credit',
      amountMicros: 3_000_000, currency: 'CNY', giftExpiresAt: isoStr, sourceRef: 'ticket-99', reason: 'Gift via ISO string',
    },
  }), { transport: mockTransport }).then(r => r.json());
  assert.equal(prevRes.ok, true);
  assert.equal(prevRes.preview.giftExpiresAt, Date.parse(isoStr));

  simulateTimeoutOnExecute = true;
  const grant = await issueGrant(db, admin, 'wallet_adjust:op-lost-1');
  const execTimeout = await handleTask74Request(makeContext(env, '/api/admin/v74/wallet/adjustments', {
    method: 'POST', token: admin.token, body: {
      operationId: 'op-lost-1', targetUserId: user1.id, product: 'aeris', fundType: 'gift',
      direction: 'credit', amountMicros: 3_000_000, currency: 'CNY', giftExpiresAt: isoStr,
      sourceRef: 'ticket-99', reason: 'Gift via ISO string', confirm: true,
      confirmationToken: prevRes.confirmationToken, grant,
    },
  }), { transport: mockTransport });
  assert.equal(execTimeout.status, 502);

  // Cross-device pending query shows op-lost-1 from server D1
  const pendingList = await handleTask74Request(makeContext(env, '/api/admin/v74/wallet/adjustments/pending', { token: root.token }), { transport: mockTransport }).then(r => r.json());
  assert.equal(pendingList.ok, true);
  assert.ok(pendingList.pending.some(p => p.operationId === 'op-lost-1' && p.state === 'reconcile_required'));

  // Reconcile recovers committed receipt WITHOUT double-posting
  const statusRes = await handleTask74Request(makeContext(env, '/api/admin/v74/wallet/adjustments/op-lost-1', { token: root.token }), { transport: mockTransport }).then(r => r.json());
  assert.equal(statusRes.resolutionStatus, 'ds_committed_receipt_missing');
  assert.equal(statusRes.canReconcile, true);

  const recRes = await handleTask74Request(makeContext(env, '/api/admin/v74/wallet/adjustments/op-lost-1/reconcile', {
    method: 'POST', token: root.token, body: {},
  }), { transport: mockTransport }).then(r => r.json());
  assert.equal(recRes.ok, true);
  assert.equal(recRes.recovered, true);
  assert.equal(recRes.state, 'posted');
  assert.equal(dsAdjustments.size, 1); // Zero double-posting!

  // 3. Full 10-field idempotency conflict check (different product rejected with 409)
  const conflict = await handleTask74Request(makeContext(env, '/api/admin/v74/wallet/adjustments', {
    method: 'POST', token: admin.token, body: {
      operationId: 'op-lost-1', targetUserId: user1.id, product: 'ds', fundType: 'gift',
      direction: 'credit', amountMicros: 3_000_000, currency: 'CNY', giftExpiresAt: isoStr,
      sourceRef: 'ticket-99', reason: 'Gift via ISO string',
    },
  }), { transport: mockTransport });
  assert.equal(conflict.status, 409);
  assert.equal((await conflict.json()).code, 'adjustment_conflict');

  // 4. Dynamic config actually changes membership price, AI multiplier & guest AI limit!
  const beforePlans = await listMembershipPlans(db);
  const oldAllAccess = beforePlans.find(p => p.code === 'all_access_monthly');
  assert.equal(oldAllAccess.price_cents, 3000);

  // Create historical order at old price
  const oldOrder = await createPaymentOrder(db, user1, { plan: 'all_access_monthly', payment_method: 'wechat' }, env);
  assert.equal(oldOrder.request.amount_cents, 3000);

  // Publish dynamic config changing membership price, AI multiplier & guest IP limit
  const draft = await handleTask74Request(makeContext(env, '/api/admin/v74/config/drafts', {
    method: 'POST', token: admin.token, body: {
      scope: 'both',
      reason: 'Verify live dynamic commercial config',
      patch: {
        membership: { allAccessMonthlyCents: 3500 },
        ai: { billingMultiplier: 1.5, memberDiscountMultiplier: 0.8, guestDailyIpLimit: 2 },
        recharge: { defaultGiftExpiryDays: 60 },
      },
    },
  }), { transport: mockTransport }).then(r => r.json());
  assert.equal(draft.ok, true);
  const cfgPreview = await handleTask74Request(makeContext(env, `/api/admin/v74/config/drafts/${draft.id}/preview`, {
    method: 'POST', token: admin.token, body: {},
  }), { transport: mockTransport }).then(r => r.json());
  const cfgGrant = await issueGrant(db, admin, `config_publish:${draft.id}`);
  const pubRes = await handleTask74Request(makeContext(env, '/api/admin/v74/config/publish', {
    method: 'POST', token: admin.token, body: {
      draftId: draft.id, reason: 'Verify live dynamic commercial config', confirm: true,
      confirmationToken: cfgPreview.confirmationToken, grant: cfgGrant,
    },
  }), { transport: mockTransport }).then(r => r.json());
  assert.equal(pubRes.ok, true);
  assert.equal(pubRes.status, 'active');

  // New plan list reflects 3500 cents while historical order stays 3000!
  const afterPlans = await listMembershipPlans(db);
  assert.equal(afterPlans.find(p => p.code === 'all_access_monthly').price_cents, 3500);
  const storedOldOrder = await db.prepare('SELECT amount_cents FROM task13_payment_orders WHERE id=?1').bind(oldOrder.request.id).first('amount_cents');
  assert.equal(storedOldOrder, 3000);

  // Guest AI live limit changed from 10 to 2!
  const budget = await guestBudgetStatus(env, '203.0.113.10');
  assert.equal(budget.ipLimits.maxCallsPerDay, 2);
  const now = Date.now();
  await db.prepare('INSERT INTO task76_sessions(id,expires) VALUES(?1,?2)').bind('gs1', now + 86_400_000).run();
  assert.equal(await admitGuest(db, { id: 'g1', session: 'gs1', at: now, tag: 'tag1', ceiling: 1000 }), true);
  assert.equal(await admitGuest(db, { id: 'g2', session: 'gs1', at: now, tag: 'tag1', ceiling: 1000 }), true);
  assert.equal(await admitGuest(db, { id: 'g3', session: 'gs1', at: now, tag: 'tag1', ceiling: 1000 }), false);

  // lockQuote uses billingMultiplier=1.5 -> ordinary multiplierTenths = 30 (3.0x)!
  const quote = await lockQuote({
    db,
    membershipForBilling: async () => ({ version: 'membership.v1', userId: user1.id, paidMember: false, asOf: new Date(now).toISOString() }),
    catalog: async () => [{
      provider: 'cloudflare', service: 'workers-ai', model: '@cf/test', meter: 'uncached_input', unit: 'token',
      currency: 'CNY', policy: 'aeris-cost.v1',
      sourceUrl: 'https://developers.cloudflare.com/workers-ai/platform/pricing/index.md',
      snapshotSha256: 'a'.repeat(64), version: 'v1', rateId: 'r1',
      effectiveFrom: now - 1000, retrievedAt: now - 1000, verifiedAt: now - 1000, validUntil: now + 86_400_000,
      microsPerUnit: { numerator: '1', denominator: '1' },
    }],
  }, user1.id, {
    product: 'aeris', resource: 'ai', thinking: 'off', locale: 'zh',
    lines: [{ provider: 'cloudflare', service: 'workers-ai', model: '@cf/test', meter: 'uncached_input', unit: 'token', maxUnits: 100, freeUnits: 0 }],
  }, now);
  assert.equal(quote.multiplierTenths, 30);
  assert.equal(quote.configVersion, draft.versionNumber);

  // 5. Finance analytics v2 deducts real DS supplier costs (15M rev - 4M DS cost = 11M gross profit)
  const finComplete = await handleTask74Request(makeContext(env, '/api/admin/v74/finance/analytics?days=30', { token: admin.token }), { transport: mockTransport }).then(r => r.json());
  assert.equal(finComplete.ok, true);
  assert.equal(finComplete.metricVersion, 'task74.finance.v2');
  assert.equal(finComplete.completeness, 'complete');
  assert.equal(finComplete.costs.dsKnownActualCnyMicros, 4_000_000);
  assert.equal(finComplete.profitability.isComplete, true);
  assert.equal(finComplete.profitability.grossProfitMicros, 11_000_000);
  assert.ok(Array.isArray(finComplete.dailyTrend) && finComplete.dailyTrend.length >= 1);
  assert.ok(Array.isArray(finComplete.monthlyTrend) && finComplete.monthlyTrend.length >= 1);

  // When DS has unpriced calls, profit MUST be null (never treated as 0 complete profit!)
  dsSupplierUnpriced = 1;
  const finIncomplete = await handleTask74Request(makeContext(env, '/api/admin/v74/finance/analytics?days=30', { token: admin.token }), { transport: mockTransport }).then(r => r.json());
  assert.equal(finIncomplete.completeness, 'incomplete_unknown');
  assert.equal(finIncomplete.profitability.isComplete, false);
  assert.equal(finIncomplete.profitability.grossProfitMicros, null);
  assert.equal(finIncomplete.profitability.netProfitMicros, null);
  assert.equal(finIncomplete.profitability.knownGrossProfitMicros, 11_000_000);

  // Daily CSV export works
  const csvRes = await handleTask74Request(makeContext(env, '/api/admin/v74/finance/export?format=csv&granularity=daily&days=30', { token: admin.token }), { transport: mockTransport });
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.match(csvText, /day,revenue_micros,funding_cash_micros,aeris_cost_micros,ds_cost_micros/);
});
