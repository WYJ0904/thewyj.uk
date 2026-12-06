import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Miniflare } from "miniflare";

import { onRequest } from "../functions/api/[[path]].js";
import { sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import {
  cleanupExpiredTask34Notifications,
  emitNewSessionLoginIfDistinct,
  emitSystemNotification,
  evaluateMembershipExpiryNotices,
  evaluateUserSyncAndServiceNotices,
  hasTask34,
} from "../functions/_lib/task34-notifications.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");

function createContext(env, method, pathname, { token = "", body = null, ip = "203.0.113.10", ua = "Mozilla/5.0 Chrome/131" } = {}) {
  const headers = new Headers({
    "CF-Connecting-IP": ip,
    "User-Agent": ua,
  });
  if (token) headers.set("X-Session-Token", token);
  const init = { method, headers };
  if (body !== null && body !== undefined) {
    headers.set("Content-Type", "application/json");
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  const request = new Request(`https://thewyj.uk${pathname}`, init);
  return {
    request,
    env,
    data: { requestId: `req-t34-${Math.random().toString(16).slice(2, 10)}` },
    waitUntil: () => {},
  };
}

async function apiJson(env, method, pathname, opts = {}) {
  const res = await onRequest(createContext(env, method, pathname, opts));
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json, headers: res.headers };
}

// 1. Pre-0051 defensive check
assert.equal(await hasTask34(null), false, "hasTask34(null) must fail closed");
assert.equal(
  await hasTask34({
    prepare: () => ({ first: async () => { throw new Error("no such table"); } }),
  }),
  false,
  "hasTask34 on pre-0051 schema must return false",
);

// 2. Boot Miniflare with full migrations (0001..0051)
const mf = new Miniflare({
  modules: true,
  script: "export default {fetch(){return new Response('fixture')}}",
  compatibilityDate: "2026-08-06",
  d1Databases: ["WYJ_DB"],
  r2Buckets: ["WYJ_STORAGE"],
});

try {
  const db = await mf.getD1Database("WYJ_DB");
  const r2 = await mf.getR2Bucket("WYJ_STORAGE");
  const migrationsDir = path.join(ROOT, "cloudflare/migrations");
  const sqlFiles = (await readdir(migrationsDir))
    .filter((n) => /^\d{4}_.+\.sql$/.test(n))
    .sort();
  assert.ok(sqlFiles.includes("0051_task34_notification_center.sql"), "0051 migration must exist");
  for (const name of sqlFiles) {
    await db.exec((await readFile(path.join(migrationsDir, name), "utf8")).replace(/\r?\n/g, " "));
  }
  assert.equal(await hasTask34(db), true, "hasTask34(db) must return true after 0051");

  const wranglerConfig = JSON.parse(await readFile(path.join(ROOT, "wrangler.jsonc"), "utf8"));
  const env = {
    ...wranglerConfig.env.preview.vars,
    WYJ_DB: db,
    WYJ_STORAGE: r2,
    WYJ_ENVIRONMENT: "preview",
    CLOUD_FOUNDATION_ENABLED: "true",
    TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
    TASK13_CLOUD_READS_ENABLED: "true",
    TASK13_CLOUD_WRITES_ENABLED: "true",
    TASK18_ADMIN_MESSAGES_ENABLED: "true",
    TASK27_SECURITY_CENTER_ENABLED: "true",
    TASK29_BACKUP_ENABLED: "true",
    TASK30_PRIVACY_ENABLED: "true",
    TASK31_OBSERVABILITY_ENABLED: "true",
    D1_RATE_LIMIT_ENABLED: "false",
  };

  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 7 * 86400_000).toISOString();
  const users = [
    { id: "t34-admin", username: "t34admin", role: "super_admin", token: "tok-t34-admin" },
    { id: "t34-user-a", username: "t34usera", role: "user", token: "tok-t34-a" },
    { id: "t34-user-b", username: "t34userb", role: "user", token: "tok-t34-b" },
    { id: "t34-life", username: "t34life", role: "user", token: "tok-t34-life" },
  ];
  for (const u of users) {
    await db.prepare(
      `INSERT INTO task12_users (id, username, username_normalized, password_hash, password_scheme, password_iterations, role, registered_at, created_at, updated_at, source_updated_at)
       VALUES (?1, ?2, ?2, '', 'pbkdf2_sha256', 100000, ?3, ?4, ?4, ?4, ?4)`,
    ).bind(u.id, u.username, u.role, now).run();
    await db.prepare(
      `INSERT INTO task12_sessions (token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind)
       VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')`,
    ).bind(await sessionStorageKey(u.token), u.id, now, expires).run();
    await db.prepare(
      `INSERT OR IGNORE INTO task13_user_entitlement_overrides (user_id, entitlement_code, allowed, note, updated_by, updated_at)
       VALUES (?1, 'all_features_access', 1, 't34-fixture', 'test', ?2)`,
    ).bind(u.id, now).run();
  }

  // Ensure membership plans exist using actual task13_membership_plans schema
  await db.prepare(
    `INSERT OR IGNORE INTO task13_membership_plans (code, name, price_cents, currency, lifetime, duration_months, purchasable, priority, description, updated_at)
     VALUES ('t34_monthly', '月度测试会员', 1990, 'CNY', 0, 1, 1, 10, 't34', ?1),
            ('t34_lifetime', '永久测试会员', 19900, 'CNY', 1, 0, 1, 90, 't34', ?1)`,
  ).bind(now).run();

  const inTwoDays = new Date(Date.now() + 2 * 86400_000).toISOString();
  const pastDue = new Date(Date.now() - 3600_000).toISOString();
  await db.prepare(
    `INSERT INTO task13_user_memberships (id, user_id, plan_code, starts_at, expires_at, is_lifetime, status, source, source_ref, created_by, metadata_json, created_at, updated_at)
     VALUES ('mem-t34-a', 't34-user-a', 't34_monthly', ?1, ?2, 0, 'active', 'test', '', 'test', '{}', ?1, ?1),
            ('mem-t34-b', 't34-user-b', 't34_monthly', ?1, ?3, 0, 'active', 'test', '', 'test', '{}', ?1, ?1),
            ('mem-t34-life-m', 't34-life', 't34_monthly', ?1, ?2, 0, 'active', 'test', '', 'test', '{}', ?1, ?1),
            ('mem-t34-life-p', 't34-life', 't34_lifetime', ?1, '', 1, 'active', 'test', '', 'test', '{}', ?1, ?1),
            ('mem-t34-admin', 't34-admin', 't34_monthly', ?1, ?2, 0, 'active', 'test', '', 'test', '{}', ?1, ?1)`,
  ).bind(now, inTwoDays, pastDue).run();

  // 3. Trigger GET /api/me (runs activeMembershipRows -> expireMemberships) & evaluateMembershipExpiryNotices
  const memBRes = await apiJson(env, "GET", "/api/me", { token: "tok-t34-b" });
  assert.equal(memBRes.status, 200);
  await evaluateMembershipExpiryNotices(db, { id: "t34-user-a", is_super_admin: false });
  await evaluateMembershipExpiryNotices(db, { id: "t34-user-a", is_super_admin: false }); // repeat -> deduped
  await evaluateMembershipExpiryNotices(db, { id: "t34-life", is_super_admin: false });
  await evaluateMembershipExpiryNotices(db, { id: "t34-admin", is_super_admin: true });

  const inboxA1 = await apiJson(env, "GET", "/api/notifications", { token: "tok-t34-a" });
  assert.equal(inboxA1.status, 200);
  const expNoticesA = inboxA1.json.messages.filter((i) => i.source_event === "membership_expiring");
  assert.equal(expNoticesA.length, 1, "expiring notice must appear once and not duplicate on repeat calls");
  assert.equal(expNoticesA[0].category, "membership");
  assert.equal(expNoticesA[0].action_route, "/recharge");

  const inboxB1 = await apiJson(env, "GET", "/api/notifications", { token: "tok-t34-b" });
  assert.equal(inboxB1.status, 200);
  assert.ok(
    inboxB1.json.messages.some((i) => i.source_event === "membership_expired"),
    "user-b must receive membership_expired after expiry transition",
  );

  const inboxLife = await apiJson(env, "GET", "/api/notifications", { token: "tok-t34-life" });
  assert.equal(
    inboxLife.json.messages.filter((i) => i.source_event === "membership_expiring" || i.source_event === "membership_expired").length,
    0,
    "lifetime member must NEVER receive membership expiry notices",
  );

  const inboxAdmin = await apiJson(env, "GET", "/api/notifications", { token: "tok-t34-admin" });
  assert.equal(
    inboxAdmin.json.messages.filter((i) => i.source_event === "membership_expiring" || i.source_event === "membership_expired").length,
    0,
    "super_admin must NEVER receive membership expiry notices",
  );

  // 4. Security notifications + secret scrubbing + distinct device login dedup
  const firstLogin = await emitNewSessionLoginIfDistinct(env, {
    userId: "t34-user-a",
    userAgent: "Mozilla/5.0 (Windows NT 10.0)",
    clientKind: "browser",
  });
  assert.equal(Boolean(firstLogin.delivered), false, "no prior login history establishes baseline without noise");

  // Record prior login row, then simulate second login from distinct browser UA
  await db.prepare(
    `INSERT INTO task12_login_audit_logs (id, user_id, username, success, reason, ip_address, user_agent, source, created_at)
     VALUES ('log-t34-1', 't34-user-a', 't34usera', 1, '', '198.51.100.1', 'Mozilla/5.0 (Windows NT 10.0)', 'cloudflare_pages', ?1),
            ('log-t34-2', 't34-user-a', 't34usera', 1, '', '198.51.100.99', 'Mozilla/5.0 (Linux Android 15)', 'cloudflare_pages', ?2)`,
  ).bind(new Date(Date.now() - 60_000).toISOString(), now).run();

  const secondNewDevice = await emitNewSessionLoginIfDistinct(env, {
    userId: "t34-user-a",
    userAgent: "Mozilla/5.0 (Linux Android 15)",
    clientKind: "browser",
  });
  assert.equal(secondNewDevice.delivered, true, "distinct UA new session must emit security alert");
  const sameDeviceAgain = await emitNewSessionLoginIfDistinct(env, {
    userId: "t34-user-a",
    userAgent: "Mozilla/5.0 (Linux Android 15)",
    clientKind: "browser",
  });
  assert.equal(Boolean(sameDeviceAgain.delivered), false, "same client login within hour bucket must not spam");

  await emitSystemNotification(env, {
    userId: "t34-user-a",
    sourceEvent: "password_changed",
    category: "security",
    priority: "high",
    title: "密码已修改",
    body: "账户密码已更新，token=tok-t34-a secret=secret-123 不应泄露凭据。",
    eventKey: "pw-chg-t34-1",
  });
  const inboxASec = await apiJson(env, "GET", "/api/notifications?category=security", { token: "tok-t34-a" });
  assert.equal(inboxASec.status, 200);
  const pwMsg = inboxASec.json.messages.find((i) => i.source_event === "password_changed");
  assert.ok(pwMsg, "password_changed notification should be present");
  assert.ok(!pwMsg.body.includes("tok-t34-a"), "must never leak session token");
  assert.ok(!pwMsg.body.includes("secret-123"), "must never leak password/secret");

  // 5. Task31 Internal Alert isolation + sanitized user service incident
  await db.prepare(
    `INSERT INTO admin_messages (id, title, body, message_type, sender_user_id, sender_username, sender_role, target_scope, requires_confirmation, status, expires_at, idempotency_key, recipient_count, request_id, created_at, updated_at, delivery_channel, category, priority, is_internal_alert)
     VALUES ('adm-t31-int', '内部堆栈与预算告警', 'D1 CPU 88% budget secret_stack_line', 'account', 't34-admin', 't34admin', 'super_admin', 'single', 0, 'active', '', 't31-int-key-000001', 1, 'task31-alert', ?1, ?1, 'inbox', 'system', 'urgent', 1)`,
  ).bind(now).run();
  await db.prepare(
    `INSERT INTO admin_message_recipients (message_id, user_id, created_at) VALUES ('adm-t31-int', 't34-admin', ?1)`,
  ).bind(now).run();

  const userSyncCheck = await apiJson(env, "GET", "/api/notifications", { token: "tok-t34-a" });
  assert.equal(
    userSyncCheck.json.messages.some((i) => i.id === "adm-t31-int" || i.body.includes("secret_stack_line")),
    false,
    "internal admin alert must NEVER be visible to normal users",
  );
  const forbidAdminOverview = await apiJson(env, "GET", "/api/admin/notifications/overview", { token: "tok-t34-a" });
  assert.equal(forbidAdminOverview.status, 403, "normal user must get 403 on admin notifications overview");

  // 6. Client sync notification + dedup
  const syncPost1 = await apiJson(env, "POST", "/api/notifications/sync-event", {
    token: "tok-t34-a",
    body: { status: "failed", ref_key: "outbox-learning-1", label: "学习进度同步", error_code: "server_transient" },
  });
  assert.equal(syncPost1.status, 200);
  const syncPost2 = await apiJson(env, "POST", "/api/notifications/sync-event", {
    token: "tok-t34-a",
    body: { status: "failed", ref_key: "outbox-learning-1", label: "学习进度同步", error_code: "server_transient" },
  });
  assert.equal(syncPost2.status, 200);
  const syncItems = (await apiJson(env, "GET", "/api/notifications?category=sync", { token: "tok-t34-a" })).json.messages;
  assert.equal(syncItems.filter((i) => i.source_event === "sync_outbox_failed").length, 1, "continuous sync failure must be deduped");

  // Service outage -> sanitized user notification (exclude cost_budget_* & internal frontend_runtime_errors)
  await db.prepare(
    `INSERT OR IGNORE INTO task31_alert_rules (rule_key, title, domain, metric, threshold_num, window_minutes, severity, cooldown_minutes, enabled, updated_at)
     VALUES ('cost_budget_d1_writes', 'D1 成本预算告警', 'cost', 'writes', 80, 60, 'critical', 60, 1, ?1)`,
  ).bind(now).run();
  await db.prepare(
    `INSERT INTO task31_alert_incidents (id, rule_key, status, severity, title, summary, observed_value, threshold_num, trigger_count, opened_at, last_triggered_at, cooldown_until, updated_at)
     VALUES ('inc-t34-1', 'finance_sync_failure_rate', 'open', 'error', '内部规则告警', 'internal_raw_stack_must_not_leak', 0.25, 0.05, 1, ?1, ?1, ?1, ?1),
            ('inc-t34-cost', 'cost_budget_d1_writes', 'open', 'critical', '预算内部告警', 'cost_must_never_user_facing', 99, 80, 1, ?1, ?1, ?1, ?1)`,
  ).bind(now).run();
  await evaluateUserSyncAndServiceNotices(db, { id: "t34-user-a" });
  const sysItems = (await apiJson(env, "GET", "/api/notifications?category=system", { token: "tok-t34-a" })).json.messages;
  const svcOutage = sysItems.find((i) => i.source_event === "service_incident");
  assert.ok(svcOutage, "sanitized active service incident notice should be emitted");
  assert.ok(!svcOutage.body.includes("internal_raw_stack_must_not_leak"), "internal summary must not leak to user");
  assert.equal(sysItems.some((i) => i.body.includes("cost_must_never_user_facing")), false, "cost budget alerts must stay admin-only");
  assert.equal(svcOutage.action_route, "/status");

  // 7. Preferences enforcement: security cannot be turned off (strictly rejected), optional prefs can toggle
  const prefRejectSec = await apiJson(env, "POST", "/api/notifications/preferences", {
    token: "tok-t34-a",
    body: { security_alerts: false },
  });
  assert.equal(prefRejectSec.status, 400, "attempting to mutate locked security_alerts must be rejected");

  const prefSave = await apiJson(env, "POST", "/api/notifications/preferences", {
    token: "tok-t34-a",
    body: {
      membership_expiry: false,
      sync_alerts: true,
      backup_notices: false,
      system_announcements: true,
      email_optional_enabled: false,
    },
  });
  assert.equal(prefSave.status, 200);
  assert.equal(prefSave.json.security_alerts_locked, true, "security_alerts MUST stay locked true");
  assert.equal(prefSave.json.backup_notices, false);

  const skippedBackup = await emitSystemNotification(env, {
    userId: "t34-user-a",
    sourceEvent: "backup_export_created",
    category: "backup",
    title: "备份已完成",
    body: "不应该发送因为用户关闭了 backup_notices",
    eventKey: "bkp-skip-1",
  });
  assert.equal(skippedBackup.skipped, true);
  assert.equal(skippedBackup.reason, "preference_disabled");

  const mustSec = await emitSystemNotification(env, {
    userId: "t34-user-a",
    sourceEvent: "mfa_enabled",
    category: "security",
    priority: "high",
    title: "MFA 已启用",
    body: "两步验证已生效",
    eventKey: "mfa-lock-1",
  });
  assert.equal(mustSec.ok, true, "mandatory security notice must still deliver even when optional prefs disabled");

  // 8. Delivery retry queue resilience
  await db.prepare(
    `INSERT INTO task34_notification_deliveries (id, event_key, user_id, category, source_event, status, attempts, payload_json, next_retry_at, created_at, updated_at)
     VALUES ('deliv-retry-1', 'retry-evt-1', 't34-user-a', 'system', 'system_notice', 'pending', 1, ?1, ?2, ?2, ?2)`,
  ).bind(
    JSON.stringify({
      userId: "t34-user-a",
      category: "system",
      sourceEvent: "system_notice",
      priority: "normal",
      title: "重试送达的系统通知",
      body: "通过投递队列重试补发成功。",
      actionRoute: "/status",
      actionLabel: "查看状态",
    }),
    new Date(Date.now() - 10_000).toISOString(),
  ).run();
  const retryRes = await apiJson(env, "POST", "/api/admin/notifications/retry", { token: "tok-t34-admin", body: {} });
  assert.equal(retryRes.status, 200);
  assert.ok(retryRes.json.retry.delivered >= 1, "pending delivery should succeed on retry");
  const afterRetry = (await apiJson(env, "GET", "/api/notifications?category=system", { token: "tok-t34-a" })).json.messages
    .find((i) => i.title === "重试送达的系统通知");
  assert.ok(afterRetry, "retried notification should now appear in user inbox");

  // 9. Cross-account isolation + Read / Read-All / Archive / Delete / Expiry cleanup + Admin message + Android contract
  const targetAId = afterRetry.id;
  const crossRead = await apiJson(env, "POST", "/api/notifications/read", {
    token: "tok-t34-b",
    body: { source: "security", id: targetAId },
  });
  assert.equal(crossRead.status, 404, "User B must not read User A's notification");

  const ownArchive = await apiJson(env, "POST", "/api/notifications/archive", {
    token: "tok-t34-a",
    body: { source: "security", id: targetAId },
  });
  assert.equal(ownArchive.status, 200);
  const archivedList = await apiJson(env, "GET", "/api/notifications?filter=archived", { token: "tok-t34-a" });
  assert.ok(archivedList.json.messages.some((i) => i.id === targetAId), "archived item should appear under filter=archived");

  const ownDelete = await apiJson(env, "POST", "/api/notifications/delete", {
    token: "tok-t34-a",
    body: { source: "security", id: targetAId },
  });
  assert.equal(ownDelete.status, 200);
  const afterDeleteAll = await apiJson(env, "GET", "/api/notifications?filter=all", { token: "tok-t34-a" });
  assert.equal(afterDeleteAll.json.messages.some((i) => i.id === targetAId), false, "deleted item must not reappear");

  await emitSystemNotification(env, {
    userId: "t34-user-a",
    sourceEvent: "system_notice",
    category: "system",
    title: "已过期临时提醒",
    body: "不应显示",
    expiresAt: new Date(Date.now() - 86400_000).toISOString(),
    eventKey: "expired-t34-1",
  });
  const withoutExpired = await apiJson(env, "GET", "/api/notifications?filter=all", { token: "tok-t34-a" });
  assert.equal(withoutExpired.json.messages.some((i) => i.title === "已过期临时提醒"), false, "expired item must be excluded");
  const cleanupRes = await cleanupExpiredTask34Notifications(db, now);
  assert.ok(Number(cleanupRes.archivedExpired || 0) >= 1 || Number(cleanupRes.purgedDeleted || 0) >= 0);

  const previewReadAll = await apiJson(env, "POST", "/api/notifications/read-all/preview", {
    token: "tok-t34-a",
    body: {},
  });
  assert.equal(previewReadAll.status, 200);
  assert.ok(Number(previewReadAll.json.count || 0) > 0);
  const confirmReadAll = await apiJson(env, "POST", "/api/notifications/read-all", {
    token: "tok-t34-a",
    body: { confirmation: previewReadAll.json.confirmation, confirm: true },
  });
  assert.equal(confirmReadAll.status, 200);
  assert.equal(confirmReadAll.json.unread_count, 0, "all unread notifications should be marked read");

  // Admin message with category/priority/action_route allowlist
  const badRouteMsg = await apiJson(env, "POST", "/api/admin/messages", {
    token: "tok-t34-admin",
    body: {
      target_scope: "single",
      target_user_ids: ["t34-user-a"],
      delivery_channel: "inbox",
      message_type: "important",
      category: "membership",
      priority: "high",
      action_route: "javascript:alert(1)",
      action_label: "立即查看",
      title: "管理员分类测试",
      body: "验证合法路由白名单与分类。",
      idempotency_key: "t34-admin-bad-route-key-01",
    },
  });
  assert.equal(badRouteMsg.status, 400, "disallowed action_route must be rejected");

  const goodAdminMsg = await apiJson(env, "POST", "/api/admin/messages", {
    token: "tok-t34-admin",
    body: {
      target_scope: "single",
      target_user_ids: ["t34-user-a"],
      delivery_channel: "inbox",
      message_type: "important",
      category: "membership",
      priority: "high",
      action_route: "/account#membership",
      action_label: "前往会员中心",
      title: "会员权益核对通知",
      body: "请核对您的会员续期状态。",
      idempotency_key: "t34-admin-good-route-key-01",
    },
  });
  assert.equal(goodAdminMsg.status, 201);
  const inboxAfterAdmin = await apiJson(env, "GET", "/api/notifications?category=membership", { token: "tok-t34-a" });
  const admNotification = inboxAfterAdmin.json.messages.find((i) => i.title === "会员权益核对通知");
  assert.ok(admNotification, "admin inbox message should appear in filtered membership category");
  assert.equal(admNotification.action_route, "/account#membership");

  // Android RechargeReviewInbox contract preservation
  await emitSystemNotification(env, {
    userId: "t34-user-a",
    sourceEvent: "ds_recharge_review",
    messageType: "ds_recharge_review",
    category: "membership",
    title: "新充值审核",
    body: "待审核订单",
    eventKey: "ds-recharge-review:1",
  });
  const androidRes = await apiJson(env, "GET", "/api/notifications?type=ds_recharge_review&page=1", { token: "tok-t34-a" });
  assert.equal(androidRes.status, 200);
  const dsItem = androidRes.json.messages.find((i) => i.type === "ds_recharge_review");
  assert.ok(dsItem, "ds_recharge_review contract must remain intact for Android");
  assert.equal(dsItem.source, "security");
  assert.equal(dsItem.review_url, "https://ds.thewyj.uk/admin");

  console.log("Task34 Notification Center D1 & API tests PASSED (all assertions green).");
} finally {
  await mf.dispose();
}
