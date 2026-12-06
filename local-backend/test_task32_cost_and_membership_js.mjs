import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { Miniflare } from "miniflare";

import { onRequest as apiOnRequest } from "../functions/api/[[path]].js";
import { hashSecret, parsePasswordHash, sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { hasAccountEntitlement } from "../functions/_lib/task13-model.mjs";
import { __testing as task13Testing } from "../functions/_lib/task13-service.mjs";
import { evaluateAlerts } from "../functions/_lib/task31-service.mjs";
import { checkAiCostPolicy, recordMeteredUsage } from "../functions/_lib/task32-service.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const OWNER_PASSWORD = "Task32OwnerPassword!2026";

const ENV_BASE = Object.freeze({
  CLOUD_FOUNDATION_ENABLED: "true",
  CLOUD_READS_ENABLED: "true",
  CLOUD_WRITES_ENABLED: "true",
  CLOUD_STATUS_MODE: "cloud",
  TASK11_CLOUD_READS_ENABLED: "true",
  TASK11_CLOUD_WRITES_ENABLED: "true",
  TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
  WYJ_TASK12_PASSWORD_PEPPER: "task32-test-pepper-0123456789abcdef",
  TASK13_CLOUD_READS_ENABLED: "true",
  TASK13_CLOUD_WRITES_ENABLED: "true",
  TASK13_PAYMENT_PRIMARY_ENABLED: "true",
  TASK14_CLOUD_READS_ENABLED: "true",
  TASK14_CLOUD_WRITES_ENABLED: "true",
  TASK14_TEMPORARY_PRIMARY_ENABLED: "true",
  TASK15_CLOUD_ONLY_ENABLED: "true",
  TASK16_CLOUD_READS_ENABLED: "true",
  TASK16_CLOUD_WRITES_ENABLED: "true",
  TASK18_ADMIN_MESSAGES_ENABLED: "true",
  TASK21_NOTIFICATION_READS_ENABLED: "true",
  TASK21_NOTIFICATION_WRITES_ENABLED: "true",
  TASK22_TRANSFER_READS_ENABLED: "true",
  TASK22_TRANSFER_WRITES_ENABLED: "true",
  TASK25_FEATURE_FLAGS_ENABLED: "true",
  TASK26_ADAPTIVE_LEARNING_ENABLED: "false",
  WORKERS_AI_ENABLED: "true",
  FINANCE_AI_ENABLED: "true",
  FINANCE_AI_KILL_SWITCH: "false",
  FINANCE_AI_MODEL: "@cf/mistralai/mistral-small-3.1-24b-instruct",
  FINANCE_AI_PROVIDER_PROTOCOL: "roles-2",
  D1_RATE_LIMIT_ENABLED: "false",
  WYJ_ENVIRONMENT: "preview",
});

const USERS = Object.freeze({
  owner: { id: "t32-owner", username: "t32owner", role: "super_admin", token: "t32-owner-tok" },
  delegatedAdmin: { id: "t32-dadmin", username: "t32dadmin", role: "admin", token: "t32-dadmin-tok" },
  financeUser: { id: "t32-fin", username: "t32fin", role: "user", token: "t32-fin-tok" },
  notifyUser: { id: "t32-noti", username: "t32noti", role: "user", token: "t32-noti-tok" },
  fullUser: { id: "t32-full", username: "t32full", role: "user", token: "t32-full-tok" },
});

const PNG_QR = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

async function applyAllMigrations(db) {
  const dir = path.join(ROOT, "cloudflare", "migrations");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = await readFile(path.join(dir, file), "utf8");
    const stripped = sql.replace(/^\s*--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    await db.exec(stripped.replace(/\r?\n/g, " "));
  }
}

async function seedUsers(db, r2) {
  const now = new Date().toISOString();
  const exp = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const ownerHash = await hashSecret(OWNER_PASSWORD, ENV_BASE.WYJ_TASK12_PASSWORD_PEPPER);
  const parsedOwnerHash = parsePasswordHash(ownerHash);
  for (const user of Object.values(USERS)) {
    const isOwner = user.id === USERS.owner.id;
    await db.prepare(`
      INSERT INTO task12_users (
        id, username, username_normalized, password_hash, password_scheme,
        password_iterations, role, registered_at, created_at, updated_at, source_updated_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8, ?8, ?8)
    `).bind(
      user.id,
      user.username,
      user.username.toLowerCase(),
      isOwner ? ownerHash : "",
      isOwner ? "pbkdf2_sha256" : "reset_required",
      isOwner ? parsedOwnerHash.iterations : 0,
      user.role === "admin" ? "user" : user.role,
      now,
    ).run();
    if (user.role === "admin") {
      await db.prepare(`
        INSERT INTO task18_admin_roles (user_id, role, granted_by_user_id, granted_by_username, granted_at, updated_at)
        VALUES (?1, 'admin', ?2, ?3, ?4, ?4)
      `).bind(user.id, USERS.owner.id, USERS.owner.username, now).run();
    }
    await db.prepare(`
      INSERT INTO task12_sessions (
        token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind
      ) VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')
    `).bind(await sessionStorageKey(user.token), user.id, now, exp).run();
  }
  await r2.put("payments/qrcodes/v1/wechat_finance_monthly.png", PNG_QR);
  await r2.put("payments/qrcodes/v1/wechat_all_access_lifetime.png", PNG_QR);
}

async function stepupAdminPost(env, route, body, scope = "admin_entitlements") {
  const stepup = await callApi(env, "/api/security/stepup", {
    method: "POST",
    token: USERS.owner.token,
    body: { password: OWNER_PASSWORD, scope },
  });
  assert.equal(stepup.response.status, 200);
  return await callApi(env, route, {
    method: "POST",
    token: USERS.owner.token,
    headers: { "X-Aeris-Stepup": stepup.payload.grant },
    body,
  });
}

async function callApi(env, route, { method = "GET", token = "", body = undefined, headers = {} } = {}) {
  const reqHeaders = new Headers(headers);
  if (token) reqHeaders.set("X-Session-Token", token);
  if (body !== undefined) reqHeaders.set("Content-Type", "application/json");
  reqHeaders.set("Origin", "https://thewyj.uk");
  const bg = [];
  const context = {
    env: { ...ENV_BASE, ...env },
    data: { requestId: `req-${crypto.randomUUID()}` },
    waitUntil(promise) {
      bg.push(Promise.resolve(promise));
    },
    request: new Request(`https://thewyj.uk${route}`, {
      method,
      headers: reqHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  };
  const response = await apiOnRequest(context);
  if (bg.length > 0) await Promise.allSettled(bg);
  const payload = response ? await response.json().catch(() => null) : null;
  return { response, payload };
}

const runtime = await mkdtemp(path.join(os.tmpdir(), "wyj-task32-d1-"));
const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('ok'); } }",
  compatibilityDate: "2026-08-06",
  d1Databases: ["WYJ_DB"],
  r2Buckets: ["WYJ_STORAGE"],
  d1Persist: runtime,
  r2Persist: runtime,
});

let checksPassed = 0;
try {
  const db = await mf.getD1Database("WYJ_DB");
  const r2 = await mf.getR2Bucket("WYJ_STORAGE");
  await applyAllMigrations(db);
  await seedUsers(db, r2);
  const baseEnv = { WYJ_DB: db, WYJ_STORAGE: r2 };

  // 1. Migration defaults: budgets unset & non-blocking
  const budgetRows = (await db.prepare("SELECT * FROM task32_budget_configs ORDER BY budget_key").all()).results;
  assert.equal(budgetRows.length, 4);
  for (const row of budgetRows) {
    assert.equal(row.monthly_limit_usd, null);
    assert.equal(row.enabled, 0);
    assert.equal(row.overage_policy, "alert_only");
    assert.equal(row.scope, "aeris_product");
  }
  checksPassed += 1;

  // 2. Delegated admin without explicit membership has NO entitlement bypass, yet retains delegated admin capabilities
  const { payload: dAdminMe } = await callApi(baseEnv, "/api/me", { token: USERS.delegatedAdmin.token });
  assert.equal(dAdminMe.account.role, "admin");
  assert.equal(dAdminMe.account.is_super_admin, false);
  assert.equal(hasAccountEntitlement(dAdminMe.account, "finance_access"), false);
  const { response: dAdminFinRes } = await callApi(baseEnv, "/api/finance/transactions", { token: USERS.delegatedAdmin.token });
  assert.equal(dAdminFinRes.status, 403);
  const { response: dAdminUsersRes } = await callApi(baseEnv, "/api/admin/users", { token: USERS.delegatedAdmin.token });
  assert.equal(dAdminUsersRes.status, 200);
  checksPassed += 1;

  // 3. Finance vs Notification isolation (no cross-leakage)
  const { response: grantFinRes } = await stepupAdminPost(baseEnv, "/api/admin/membership/manage", {
    user_id: USERS.financeUser.id, action: "grant", plan_code: "finance_monthly", note: "test finance",
  });
  assert.equal(grantFinRes.status, 200);
  const { response: grantNotiRes } = await stepupAdminPost(baseEnv, "/api/admin/membership/manage", {
    user_id: USERS.notifyUser.id, action: "grant", plan_code: "notification_archive_access", note: "test notify",
  });
  assert.equal(grantNotiRes.status, 200);
  const { response: finOk } = await callApi(baseEnv, "/api/finance/transactions", { token: USERS.financeUser.token });
  const { response: finToNoti } = await callApi(baseEnv, "/api/notification/events", { token: USERS.financeUser.token });
  assert.equal(finOk.status, 200);
  assert.equal(finToNoti.status, 403);

  const { response: notiOk } = await callApi(baseEnv, "/api/notification/events", { token: USERS.notifyUser.token });
  const { response: notiToFin } = await callApi(baseEnv, "/api/finance/transactions", { token: USERS.notifyUser.token });
  assert.equal(notiOk.status, 200);
  assert.equal(notiToFin.status, 403);
  checksPassed += 1;

  // 4. All-access + individual entitlement revocation cannot be bypassed by wildcard, and lifetime cannot be expired by expireMemberships
  const { response: grantFullRes } = await stepupAdminPost(baseEnv, "/api/admin/membership/manage", {
    user_id: USERS.fullUser.id, action: "grant", plan_code: "all_access_lifetime", note: "lifetime full",
  });
  assert.equal(grantFullRes.status, 200);
  // Inject a rogue expires_at on lifetime row and verify expireMemberships preserves it
  await db.prepare("UPDATE task13_user_memberships SET expires_at = '2020-01-01T00:00:00.000Z', is_lifetime = 0 WHERE user_id = ?1").bind(USERS.fullUser.id).run();
  await task13Testing.expireMemberships(db, USERS.fullUser.id, new Date().toISOString());
  const fullStateRow = await db.prepare("SELECT status FROM task13_user_memberships WHERE user_id = ?1").bind(USERS.fullUser.id).first();
  assert.equal(fullStateRow.status, "active");

  // Revoke only finance_access on fullUser -> finance fails with 403 while notification_archive succeeds with 200
  const { payload: overrideRes } = await stepupAdminPost(baseEnv, "/api/admin/entitlement", {
    user_id: USERS.fullUser.id, entitlement: "finance_access", allowed: false, note: "revoke finance only",
  });
  assert.equal(overrideRes.ok, true);
  assert.ok(overrideRes.user.revoked_entitlements.includes("finance_access"));
  assert.equal(overrideRes.user.entitlements.includes("all_features_access"), false);
  assert.equal(hasAccountEntitlement(overrideRes.user, "finance_access"), false);
  assert.equal(hasAccountEntitlement(overrideRes.user, "notification_archive_access"), true);

  const { response: revokedFin } = await callApi(baseEnv, "/api/finance/transactions", { token: USERS.fullUser.token });
  const { response: stillNoti } = await callApi(baseEnv, "/api/notification/events", { token: USERS.fullUser.token });
  assert.equal(revokedFin.status, 403);
  assert.equal(stillNoti.status, 200);
  checksPassed += 1;

  // 5. Purchase, duplicate approve prevention, and refund ledger
  const { response: createOrdRes, payload: createOrd } = await callApi(baseEnv, "/api/recharge/request", {
    method: "POST",
    token: USERS.notifyUser.token,
    body: { plan: "finance_monthly", payment_method: "wechat" },
  });
  assert.equal(createOrdRes.status, 201);
  const orderId = createOrd.request.id;
  const { response: confirmOrdRes } = await callApi(baseEnv, "/api/recharge/confirm", {
    method: "POST",
    token: USERS.notifyUser.token,
    body: { request_id: orderId },
  });
  assert.equal(confirmOrdRes.status, 200);
  const { response: approveRes } = await stepupAdminPost(baseEnv, "/api/admin/recharge/process", {
    request_id: orderId, action: "approve", admin_note: "confirmed payment",
  });
  assert.equal(approveRes.status, 200);
  // Duplicate review cannot extend twice
  const { response: dupApproveRes, payload: dupApprove } = await stepupAdminPost(baseEnv, "/api/admin/recharge/process", {
    request_id: orderId, action: "approve", admin_note: "dup click",
  });
  assert.equal(dupApproveRes.status, 409);
  assert.equal(dupApprove.code, "request_already_processed");
  // Now finance works for notifyUser
  const { response: notifyNowFin } = await callApi(baseEnv, "/api/finance/transactions", { token: USERS.notifyUser.token });
  assert.equal(notifyNowFin.status, 200);

  // Refund the order -> revokes the fulfilled membership, prevents double refund,
  // AND preserves other still-valid independent purchases/entitlements (notification_archive_access)
  const { response: refundRes, payload: refundPayload } = await stepupAdminPost(baseEnv, "/api/admin/recharge/refund", {
    request_id: orderId, reason: "测试退款收回",
  });
  assert.equal(refundRes.status, 200);
  assert.equal(refundPayload.order.refunded, true);
  const { response: afterRefundFin } = await callApi(baseEnv, "/api/finance/transactions", { token: USERS.notifyUser.token });
  assert.equal(afterRefundFin.status, 403);
  const { response: afterRefundNoti } = await callApi(baseEnv, "/api/notification/events", { token: USERS.notifyUser.token });
  assert.equal(afterRefundNoti.status, 200);
  const { payload: notifyMeAfterRefund } = await callApi(baseEnv, "/api/me", { token: USERS.notifyUser.token });
  assert.equal(hasAccountEntitlement(notifyMeAfterRefund.account, "finance_access"), false);
  assert.equal(hasAccountEntitlement(notifyMeAfterRefund.account, "notification_archive_access"), true);
  const { response: dupRefundRes, payload: dupRefund } = await stepupAdminPost(baseEnv, "/api/admin/recharge/refund", {
    request_id: orderId, reason: "repeat",
  });
  assert.equal(dupRefundRes.status, 409);
  assert.equal(dupRefund.code, "payment_already_refunded");
  checksPassed += 1;

  // 6. Membership consistency check API: catches injected anomaly first, then cleanly passes after fix
  const { payload: consAnomaly } = await callApi(baseEnv, "/api/admin/membership/consistency", {
    token: USERS.owner.token,
  });
  assert.equal(consAnomaly.summary.lifetime_expiry_anomalies, 1);
  await db.prepare("UPDATE task13_user_memberships SET expires_at = '', is_lifetime = 1 WHERE user_id = ?1").bind(USERS.fullUser.id).run();
  const { response: consRes, payload: consData } = await callApi(baseEnv, `/api/admin/membership/consistency?user_id=${USERS.notifyUser.id}`, {
    token: USERS.owner.token,
  });
  assert.equal(consRes.status, 200);
  assert.equal(consData.summary.issue_count, 0);
  assert.equal(consData.summary.finance_notification_isolation_ok, true);
  assert.equal(consData.summary.refund_count, 1);
  assert.equal(consData.user_detail.refunds.length, 1);
  checksPassed += 1;

  // 7. Authenticated non-admin RBAC + cost overview isolation + real R2 bucket scan + historical fallback queries
  const { response: userCostRes } = await callApi(baseEnv, "/api/admin/cost/overview", { token: USERS.financeUser.token });
  assert.equal(userCostRes.status, 403);
  const { response: userConsRes } = await callApi(baseEnv, "/api/admin/membership/consistency", { token: USERS.financeUser.token });
  assert.equal(userConsRes.status, 403);
  const { response: userBudgetRes } = await callApi(baseEnv, "/api/admin/cost/budget", {
    method: "POST",
    token: USERS.financeUser.token,
    body: { budget_key: "aeris_ai_monthly", monthly_limit_usd: 1, enabled: true },
  });
  assert.equal(userBudgetRes.status, 403);
  const { response: userRefundRes } = await callApi(baseEnv, "/api/admin/recharge/refund", {
    method: "POST",
    token: USERS.financeUser.token,
    body: { request_id: orderId, reason: "unauthorized attempt" },
  });
  assert.equal(userRefundRes.status, 403);

  // Trigger a real R2 read via QR endpoint so r2_ops metering is recorded via waitUntil
  const { payload: qrOrder } = await callApi(baseEnv, "/api/recharge/request", {
    method: "POST",
    token: USERS.notifyUser.token,
    body: { plan: "finance_monthly", payment_method: "wechat" },
  });
  const qrBg = [];
  const qrRes = await apiOnRequest({
    env: { ...ENV_BASE, ...baseEnv },
    data: { requestId: `req-qr-${crypto.randomUUID()}` },
    waitUntil(p) { qrBg.push(Promise.resolve(p)); },
    request: new Request(`https://thewyj.uk/api/recharge/qr?request_id=${encodeURIComponent(qrOrder.request.id)}`, {
      method: "GET",
      headers: { "X-Session-Token": USERS.notifyUser.token, Origin: "https://thewyj.uk" },
    }),
  });
  await Promise.allSettled(qrBg);
  assert.equal(qrRes.status, 200);

  // Seed historical task15_ai_usage_daily (scope_key='global') to verify fallback aggregation & model breakdown
  const todayStr = new Date().toISOString().slice(0, 10);
  await db.prepare(`
    INSERT INTO task15_ai_usage_daily (usage_date, scope_key, scope_type, request_count, success_count, cache_hit_count, updated_at)
    VALUES (?1, 'global', 'global', 7, 5, 2, ?2)
  `).bind(todayStr, new Date().toISOString()).run();

  const { response: adminCostRes, payload: costOverview } = await callApi(baseEnv, "/api/admin/cost/overview?days=30", { token: USERS.owner.token });
  assert.equal(adminCostRes.status, 200);
  assert.equal(costOverview.isolation.aeris_only, true);
  assert.equal(costOverview.metrics.actual_billing_available, false);
  assert.equal(costOverview.metrics.actual_billed_usd, null);
  assert.equal(costOverview.metrics.d1.rows_read, null);
  assert.ok(costOverview.metrics.r2.storage_bytes >= PNG_QR.byteLength * 2);
  assert.ok(costOverview.metrics.r2.object_count >= 2);
  assert.ok(costOverview.metrics.r2.prefixes.some((p) => p.prefix === "payments"));
  assert.ok(costOverview.metrics.r2.class_b_ops >= 2);
  assert.equal(costOverview.metrics.ai.calls_month, 5);
  assert.ok(costOverview.metrics.ai.models.some((m) => m.model === "@cf/meta/llama-3.1-8b-instruct-fast" && m.calls === 5));
  assert.equal((await checkAiCostPolicy(baseEnv)).allowed, true);
  checksPassed += 1;

  // 8. Usage metering, Task31 cost alert trigger & recovery, and optional AI throttle leaving core finance intact
  await recordMeteredUsage(db, {
    serviceKey: "workers_ai_finance",
    modelOrOp: "@cf/mistralai/mistral-small-3.1-24b-instruct",
    callCount: 25000,
    inputTokens: 12_000_000,
    outputTokens: 3_000_000,
    neurons: 1_200_000,
  });
  await recordMeteredUsage(db, {
    serviceKey: "tts_azure",
    modelOrOp: "ja-JP-NanamiNeural",
    callCount: 2,
    unitCount: 120,
    bytesTotal: 2048,
  });
  const { response: setBudgetRes, payload: setBudget } = await callApi(baseEnv, "/api/admin/cost/budget", {
    method: "POST",
    token: USERS.owner.token,
    body: {
      budget_key: "aeris_ai_monthly",
      monthly_limit_usd: 0.5,
      warn_pct: 80,
      critical_pct: 100,
      overage_policy: "alert_only",
      enabled: true,
      notes: "test budget alert",
    },
  });
  assert.equal(setBudgetRes.status, 200);
  assert.equal(setBudget.budget.enabled, 1);

  const alertEval1 = await evaluateAlerts(baseEnv, { triggerRecovery: true });
  assert.ok(alertEval1.opened.some((item) => item.rule_key === "cost_budget_exceeded"));
  // Under alert_only, AI still permitted
  assert.equal((await checkAiCostPolicy(baseEnv)).allowed, true);

  // Switch to throttle_nonessential_ai -> checkAiCostPolicy blocks non-essential AI
  await callApi(baseEnv, "/api/admin/cost/budget", {
    method: "POST",
    token: USERS.owner.token,
    body: {
      budget_key: "aeris_ai_monthly",
      monthly_limit_usd: 0.5,
      warn_pct: 80,
      critical_pct: 100,
      overage_policy: "throttle_nonessential_ai",
      enabled: true,
      notes: "throttle test",
    },
  });
  const policyBlocked = await checkAiCostPolicy(baseEnv);
  assert.equal(policyBlocked.allowed, false);
  // Core manual finance sync write remains unaffected
  const { response: manualBookRes, payload: manualBookPayload } = await callApi(baseEnv, "/api/finance/sync", {
    method: "POST",
    token: USERS.financeUser.token,
    headers: { "X-Finance-Money-Version": "3" },
    body: {
      schema_version: 1,
      device_id: "web:t32-test-device",
      platform: "web",
      device_label: "Task32 test",
      client_version: "task32-test",
      since_version: 0,
      operations: [
        {
          operation_id: "op-t32-manual-1",
          type: "raw_event.ingest",
          payload: {
            source_type: "notification",
            source_event_id: "manual-t32-1",
            source_provider: "wechat",
            provider_reference: "manual-ref-t32-1",
            text: "微信支付成功 12.34 元",
            direction: "expense",
            amount_minor: 1234,
            currency: "CNY",
            merchant: "Cafe",
            counterparty: "",
            account_last4: "1234",
            occurred_at_ms: Date.now() - 1000,
            captured_at_ms: Date.now(),
            metadata: { source_time_precision_ms: 1000, payment_channel: "wechat" },
          },
        },
      ],
    },
  });
  assert.equal(manualBookRes.status, 200, JSON.stringify(manualBookPayload));

  // Raise budget above spend -> Task31 auto-resolves incident
  await callApi(baseEnv, "/api/admin/cost/budget", {
    method: "POST",
    token: USERS.owner.token,
    body: {
      budget_key: "aeris_ai_monthly",
      monthly_limit_usd: 500,
      warn_pct: 80,
      critical_pct: 100,
      overage_policy: "alert_only",
      enabled: true,
      notes: "raised cap",
    },
  });
  const alertEval2 = await evaluateAlerts(baseEnv, { triggerRecovery: true });
  assert.ok(alertEval2.resolved.some((item) => item.rule_key === "cost_budget_exceeded"));
  checksPassed += 1;

  // 9. Finance AI live-pipeline simulation + status page reflection + manual confirmation invariant
  const aiEnv = {
    ...baseEnv,
    AI: {
      async run() {
        return {
          response: {
            schema_version: 2,
            amount_roles: [
              { candidate_id: "m0", role: "actual_paid" },
              { candidate_id: "m1", role: "balance" },
            ],
            selected_candidate_id: "m0",
            currency: "CNY",
            direction: "expense",
            confidence_per_mille: 940,
            refusal_reason: "none",
            merchant_normalized: "Metro",
            category: "transport",
          },
          usage: { prompt_tokens: 460, completion_tokens: 130 },
          model: "@cf/mistralai/mistral-small-3.1-24b-instruct",
        };
      },
    },
  };
  const { payload: statusOperational } = await callApi(aiEnv, "/api/observability/public");
  assert.equal(statusOperational.components.find((c) => c.key === "finance_ai")?.status, "operational");
  const { payload: statusPaused } = await callApi({ ...aiEnv, FINANCE_AI_KILL_SWITCH: "true" }, "/api/observability/public");
  assert.equal(statusPaused.components.find((c) => c.key === "finance_ai")?.status, "paused");

  // Seed a pending notification event + hint with provider_reference for financeUser
  const evNow = Date.now();
  const evId = "t32-ev-ai-1";
  const hintId = "t32-hint-ai-1";
  const provRef = "ref-t32-ai-001";
  const encoder = new TextEncoder();
  const refDigest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(provRef))), (b) => b.toString(16).padStart(2, "0")).join("");
  await db.prepare(`INSERT INTO task21_notification_events (
    user_id, device_id, event_id, fingerprint, source_package, source_type, event_type, parse_status,
    received_at_ms, occurred_at_ms, amount_minor, currency, direction, payment_channel, merchant,
    provider_reference, financial_phase, created_at, updated_at
  ) VALUES (?1, 'device-t32-01', ?2, ?3, 'com.tencent.mm', 'notification', 'transaction', 'candidate', ?4, ?4, 0, 'CNY', 'expense', 'wechat', 'Metro', ?5, 'SETTLED', ?6, ?6)`)
    .bind(USERS.financeUser.id, evId, refDigest, evNow, provRef, new Date().toISOString()).run();
  await db.prepare(`INSERT INTO task21_notification_pending_hints (
    id, user_id, device_id, source_event_id, source_package, payment_channel, source_type,
    amount_minor, direction, merchant, currency, provider_reference, state, created_at, updated_at
  ) VALUES (?1, ?2, 'device-t32-01', ?3, 'com.tencent.mm', 'wechat', 'notification', NULL, 'expense', 'Metro', 'CNY', ?4, 'pending', ?5, ?5)`)
    .bind(hintId, USERS.financeUser.id, evId, provRef, new Date().toISOString()).run();

  // Unentitled member (has notification_archive_access only) cannot access Finance AI routes
  for (const [method, route, body] of [
    ["GET", "/api/finance/ai/config", undefined],
    ["POST", "/api/finance/ai/consent", { enabled: true, expected_revision: 0 }],
    ["POST", "/api/finance/ai/evidence", { event_id: evId, evidence: {} }],
    ["POST", "/api/finance/ai/suggest", { event_id: evId }],
  ]) {
    const { response: unentRes } = await callApi(aiEnv, route, {
      method,
      token: USERS.notifyUser.token,
      headers: { "X-Finance-Money-Version": "3" },
      body,
    });
    assert.equal(unentRes.status, 403, `Expected 403 on ${method} ${route}`);
  }

  const { response: consentHttp, payload: consentRes } = await callApi(aiEnv, "/api/finance/ai/consent", {
    method: "POST",
    token: USERS.financeUser.token,
    headers: { "X-Finance-Money-Version": "3" },
    body: { enabled: true, expected_revision: 0 },
  });
  assert.equal(consentHttp.status, 200, JSON.stringify(consentRes));
  assert.equal(consentRes?.consent?.enabled, 1, JSON.stringify(consentRes));
  const { payload: evidRes } = await callApi(aiEnv, "/api/finance/ai/evidence", {
    method: "POST",
    token: USERS.financeUser.token,
    headers: { "X-Finance-Money-Version": "3" },
    body: {
      event_id: evId,
      evidence: {
        schema_version: 1,
        source_uid: 10001,
        completion_proven: true,
        direction: "expense",
        currency: "CNY",
        captured_at_ms: evNow,
        expires_at_ms: evNow + 60_000,
        provider_reference_hash: refDigest,
        merchant_tokens: ["Metro"],
        candidates: [
          { id: "m0", amount_minor: 3250, currency: "CNY", amount_exponent: 2, phrases: ["扣款", "支付"] },
          { id: "m1", amount_minor: 128900, currency: "CNY", amount_exponent: 2, phrases: ["余额"] },
        ],
      },
    },
  });
  assert.equal(evidRes.status, "evidence_ready");
  const beforeTxCount = Number((await db.prepare("SELECT COUNT(*) AS cnt FROM task16_finance_transactions WHERE user_id = ?1").bind(USERS.financeUser.id).first()).cnt);
  const { response: sugRes, payload: sugData } = await callApi(aiEnv, "/api/finance/ai/suggest", {
    method: "POST",
    token: USERS.financeUser.token,
    headers: { "X-Finance-Money-Version": "3" },
    body: { event_id: evId },
  });
  assert.equal(sugRes.status, 200);
  assert.equal(sugData.status, "suggestion");
  assert.equal(sugData.requires_manual_confirmation, true);
  assert.equal(sugData.suggestion.selected_candidate_id, "m0");
  // Verify formal ledger was NOT auto-mutated (count unchanged from beforeTxCount)
  const txCountRow = await db.prepare("SELECT COUNT(*) AS cnt FROM task16_finance_transactions WHERE user_id = ?1").bind(USERS.financeUser.id).first();
  assert.equal(Number(txCountRow.cnt), beforeTxCount);
  const aiMeterRow = await db.prepare("SELECT call_count, input_tokens, output_tokens FROM task32_usage_daily WHERE service_key = 'workers_ai_finance' AND model_or_op = '@cf/mistralai/mistral-small-3.1-24b-instruct'").first();
  assert.ok(Number(aiMeterRow.input_tokens) >= 12_000_460);
  // Verify Task31 telemetry captured the finance_ai request
  const aiTelemetryRow = await db.prepare("SELECT sample_count, status FROM task31_telemetry_buckets WHERE domain = 'finance_ai'").first();
  assert.ok(aiTelemetryRow && Number(aiTelemetryRow.sample_count) >= 1, JSON.stringify(aiTelemetryRow));
  const hintStillPending = await db.prepare("SELECT state, amount_minor FROM task21_notification_pending_hints WHERE id = ?1").bind(hintId).first();
  assert.equal(hintStillPending.state, "pending");
  assert.equal(hintStillPending.amount_minor, null);

  // Explicit user confirmation writes formal ledger and finalizes hint
  const { response: manualConfirmRes, payload: manualConfirmData } = await callApi(aiEnv, "/api/notification/hints/confirm", {
    method: "POST",
    token: USERS.financeUser.token,
    headers: { "X-Finance-Money-Version": "3" },
    body: {
      hint_id: hintId,
      device_id: "device-t32-01",
      edits: {
        amount_minor: 3250,
        amount_exponent: 2,
        currency: "CNY",
        direction: "expense",
        merchant: "Metro",
      },
    },
  });
  assert.equal(manualConfirmRes.status, 200, JSON.stringify(manualConfirmData));
  const afterManualTxCount = Number((await db.prepare("SELECT COUNT(*) AS cnt FROM task16_finance_transactions WHERE user_id = ?1").bind(USERS.financeUser.id).first()).cnt);
  assert.equal(afterManualTxCount, beforeTxCount + 1);
  const confirmedHint = await db.prepare("SELECT state, amount_minor FROM task21_notification_pending_hints WHERE id = ?1").bind(hintId).first();
  assert.equal(confirmedHint.state, "confirmed");
  assert.equal(Number(confirmedHint.amount_minor), 3250);
  checksPassed += 1;

  console.log(`Task 32 Miniflare/D1/R2 checks passed: ${checksPassed}`);
} finally {
  await mf.dispose();
  await rm(runtime, { recursive: true, force: true }).catch(() => undefined);
}
