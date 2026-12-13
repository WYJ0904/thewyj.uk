import { systemActionLabel, systemNotificationText } from './task45-notice.mjs';
import {
  atomic,
  changed,
  DAY,
  fail,
  first,
  nowIso,
  rows,
  run,
  stmt,
} from "./task27-store.mjs";
import { recordTelemetry } from "./task31-service.mjs";

export const TASK34_SCHEMA_VERSION = "1";
export const TASK34_BUILD = "2026-12-07-task34-notification-center";

export const NOTIFICATION_CATEGORIES = Object.freeze([
  "security",
  "membership",
  "sync",
  "backup",
  "system",
]);

export const NOTIFICATION_PRIORITIES = Object.freeze([
  "low",
  "normal",
  "high",
  "urgent",
]);

export const OPTIONAL_PREFERENCE_KEYS = Object.freeze([
  "membership_expiry",
  "sync_alerts",
  "backup_notices",
  "system_announcements",
  "email_optional_enabled",
]);

export const ALLOWED_ADMIN_ACTION_ROUTES = Object.freeze([
  "",
  "/account",
  "/account#security",
  "/account#membership",
  "/account#data",
  "/account#preferences",
  "/account#sync",
  "/recharge",
  "/finance",
  "/status",
  "/changelog",
  "/tools",
  "/language",
  "/transfer",
]);

const SENSITIVE_REDACT_PATTERNS = [
  /Bearer\s+[A-Za-z0-9._-]+/gi,
  /(?:password|passwd|secret|token|cookie|grant|passphrase|authorization)\s*[:=]\s*\S+/gi,
];

export function sanitizeNotificationText(value, maxLength = 4000) {
  let text = String(value ?? "")
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/gu, "")
    .trim();
  for (const pattern of SENSITIVE_REDACT_PATTERNS) {
    text = text.replace(pattern, "[已脱敏]");
  }
  return text.slice(0, maxLength);
}

export function formatEventTimeLabel(iso = nowIso()) {
  try {
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return String(iso || "");
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("zh-CN", {
        timeZone: "Asia/Shanghai",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      })
        .formatToParts(d)
        .map((p) => [p.type, p.value]),
    );
    return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
  } catch {
    return String(iso || "");
  }
}

export async function hasTask34(db) {
  if (!db?.prepare) return false;
  try {
    const marker = await first(
      db,
      "SELECT value FROM task12_metadata WHERE key = 'task34_schema_version'",
    );
    return String(marker?.value || "") === TASK34_SCHEMA_VERSION;
  } catch {
    return false;
  }
}

export const EVENT_NOTIFICATION_META = Object.freeze({
  profile_changed: {
    category: "security",
    priority: "normal",
    action_route: "/account#security",
    action_label: "查看安全中心",
    mandatory: true,
    ttl_days: 180,
  },
  password_changed: {
    category: "security",
    priority: "high",
    action_route: "/account#security",
    action_label: "检查登录设备",
    mandatory: true,
    ttl_days: 180,
  },
  password_reset: {
    category: "security",
    priority: "urgent",
    action_route: "/account#security",
    action_label: "前往安全中心",
    mandatory: true,
    ttl_days: 180,
  },
  password_recovered: {
    category: "security",
    priority: "high",
    action_route: "/account#security",
    action_label: "检查登录设备",
    mandatory: true,
    ttl_days: 180,
  },
  email_changed: {
    category: "security",
    priority: "high",
    action_route: "/account#security",
    action_label: "核查安全设置",
    mandatory: true,
    ttl_days: 180,
  },
  mfa_enabled: {
    category: "security",
    priority: "high",
    action_route: "/account#security",
    action_label: "查看双重验证",
    mandatory: true,
    ttl_days: 180,
  },
  mfa_disabled: {
    category: "security",
    priority: "urgent",
    action_route: "/account#security",
    action_label: "立即核查安全",
    mandatory: true,
    ttl_days: 180,
  },
  mfa_changed: {
    category: "security",
    priority: "high",
    action_route: "/account#security",
    action_label: "查看双重验证",
    mandatory: true,
    ttl_days: 180,
  },
  mfa_recovered: {
    category: "security",
    priority: "urgent",
    action_route: "/account#security",
    action_label: "重新配置安全",
    mandatory: true,
    ttl_days: 180,
  },
  recovery_used: {
    category: "security",
    priority: "high",
    action_route: "/account#security",
    action_label: "查看恢复码",
    mandatory: true,
    ttl_days: 180,
  },
  recovery_regenerated: {
    category: "security",
    priority: "normal",
    action_route: "/account#security",
    action_label: "查看安全中心",
    mandatory: true,
    ttl_days: 180,
  },
  session_revoked: {
    category: "security",
    priority: "high",
    action_route: "/account#security",
    action_label: "管理登录会话",
    mandatory: true,
    ttl_days: 180,
  },
  refresh_reuse: {
    category: "security",
    priority: "urgent",
    action_route: "/account#security",
    action_label: "立即核查设备",
    mandatory: true,
    ttl_days: 180,
  },
  new_session_login: {
    category: "security",
    priority: "high",
    action_route: "/account#security",
    action_label: "查看活跃会话",
    mandatory: true,
    ttl_days: 90,
  },
  logout_all: {
    category: "security",
    priority: "high",
    action_route: "/account#security",
    action_label: "前往安全中心",
    mandatory: true,
    ttl_days: 180,
  },
  admin_force_logout: {
    category: "security",
    priority: "urgent",
    action_route: "/account#security",
    action_label: "核查安全状态",
    mandatory: true,
    ttl_days: 180,
  },
  login_rate_limited: {
    category: "security",
    priority: "urgent",
    action_route: "/account#security",
    action_label: "检查账户安全",
    mandatory: true,
    ttl_days: 90,
  },
  admin_ban_changed: {
    category: "security",
    priority: "high",
    action_route: "/account#security",
    action_label: "查看账户状态",
    mandatory: true,
    ttl_days: 180,
  },
  password_advice: {
    category: "security",
    priority: "low",
    action_route: "/account#security",
    action_label: "前往修改密码",
    mandatory: true,
    ttl_days: 30,
  },
  backup_export_created: {
    category: "backup",
    priority: "normal",
    action_route: "/account#data",
    action_label: "打开备份中心",
    mandatory: false,
    pref_key: "backup_notices",
    ttl_days: 90,
  },
  backup_restore_prechecked: {
    category: "backup",
    priority: "low",
    action_route: "/account#data",
    action_label: "打开备份中心",
    mandatory: false,
    pref_key: "backup_notices",
    ttl_days: 30,
  },
  backup_restore_completed: {
    category: "backup",
    priority: "normal",
    action_route: "/account#data",
    action_label: "查看恢复中心",
    mandatory: false,
    pref_key: "backup_notices",
    ttl_days: 180,
  },
  backup_restore_failed: {
    category: "backup",
    priority: "high",
    action_route: "/account#data",
    action_label: "检查恢复状态",
    mandatory: true,
    ttl_days: 180,
  },
  backup_restore_rolled_back: {
    category: "backup",
    priority: "high",
    action_route: "/account#data",
    action_label: "打开备份中心",
    mandatory: true,
    ttl_days: 180,
  },
  privacy_consent_revoked: {
    category: "security",
    priority: "normal",
    action_route: "/account#data",
    action_label: "打开隐私中心",
    mandatory: true,
    ttl_days: 180,
  },
  privacy_erasure_requested: {
    category: "security",
    priority: "high",
    action_route: "/account#data",
    action_label: "查看处理进度",
    mandatory: true,
    ttl_days: 180,
  },
  privacy_erasure_completed: {
    category: "security",
    priority: "normal",
    action_route: "/account#data",
    action_label: "查看结果报告",
    mandatory: true,
    ttl_days: 180,
  },
  privacy_account_erased: {
    category: "security",
    priority: "urgent",
    action_route: "/account#data",
    action_label: "查看隐私政策",
    mandatory: true,
    ttl_days: 180,
  },
  membership_activated: {
    category: "membership",
    priority: "high",
    action_route: "/account#membership",
    action_label: "查看会员权益",
    mandatory: true,
    ttl_days: 180,
  },
  membership_renewed: {
    category: "membership",
    priority: "normal",
    action_route: "/account#membership",
    action_label: "查看会员权益",
    mandatory: true,
    ttl_days: 180,
  },
  payment_order_rejected: {
    category: "membership",
    priority: "high",
    action_route: "/recharge",
    action_label: "查看充值订单",
    mandatory: true,
    ttl_days: 90,
  },
  membership_expiring: {
    category: "membership",
    priority: "normal",
    action_route: "/recharge",
    action_label: "续费会员方案",
    mandatory: false,
    pref_key: "membership_expiry",
    ttl_days: 14,
  },
  membership_expired: {
    category: "membership",
    priority: "high",
    action_route: "/recharge",
    action_label: "查看会员方案",
    mandatory: true,
    ttl_days: 90,
  },
  membership_refunded: {
    category: "membership",
    priority: "high",
    action_route: "/account#membership",
    action_label: "查看权益明细",
    mandatory: true,
    ttl_days: 180,
  },
  membership_revoked: {
    category: "membership",
    priority: "high",
    action_route: "/account#membership",
    action_label: "查看会员状态",
    mandatory: true,
    ttl_days: 180,
  },
  entitlement_updated: {
    category: "membership",
    priority: "normal",
    action_route: "/account#membership",
    action_label: "查看已生效权益",
    mandatory: true,
    ttl_days: 180,
  },
  sync_stalled_hints: {
    category: "sync",
    priority: "high",
    action_route: "/finance",
    action_label: "前往核实待处理记录",
    mandatory: false,
    pref_key: "sync_alerts",
    ttl_days: 30,
  },
  sync_outbox_failed: {
    category: "sync",
    priority: "high",
    action_route: "/account#sync",
    action_label: "打开离线恢复队列",
    mandatory: false,
    pref_key: "sync_alerts",
    ttl_days: 30,
  },
  sync_recovered: {
    category: "sync",
    priority: "normal",
    action_route: "/account#sync",
    action_label: "查看同步状态",
    mandatory: false,
    pref_key: "sync_alerts",
    ttl_days: 14,
  },
  service_incident: {
    category: "system",
    priority: "high",
    action_route: "/status",
    action_label: "查看服务状态",
    mandatory: false,
    pref_key: "system_announcements",
    ttl_days: 30,
  },
  service_recovered: {
    category: "system",
    priority: "normal",
    action_route: "/status",
    action_label: "查看服务状态",
    mandatory: false,
    pref_key: "system_announcements",
    ttl_days: 14,
  },
  ds_recharge_review: {
    category: "system",
    priority: "high",
    action_route: "https://ds.thewyj.uk/admin",
    action_label: "打开 DS 后台",
    mandatory: true,
    ttl_days: 90,
  },
});

export function inferNotificationMeta(row) {
  const sourceEvent = String(row?.source_event || "");
  if (sourceEvent && EVENT_NOTIFICATION_META[sourceEvent]) {
    return EVENT_NOTIFICATION_META[sourceEvent];
  }
  const msgType = String(row?.type || row?.message_type || "");
  if (msgType === "ds_recharge_review") return EVENT_NOTIFICATION_META.ds_recharge_review;
  if (msgType === "password_advice") return EVENT_NOTIFICATION_META.password_advice;
  const title = String(row?.title || "");
  if (title.includes("备份") || title.includes("导出")) return EVENT_NOTIFICATION_META.backup_export_created;
  if (title.includes("会员") || title.includes("订单") || title.includes("退款")) {
    return EVENT_NOTIFICATION_META.membership_activated;
  }
  if (title.includes("同步") || title.includes("离线")) return EVENT_NOTIFICATION_META.sync_outbox_failed;
  return {
    category: String(row?.category || (row?.source === "admin" ? "system" : "security")),
    priority: String(row?.priority || "normal"),
    action_route: String(row?.action_route || (row?.source === "security" ? "/account#security" : "")),
    action_label: String(row?.action_label || (row?.source === "security" ? "前往安全中心" : "")),
    mandatory: true,
  };
}

export function defaultNotificationPreferences() {
  return {
    membership_expiry: true,
    sync_alerts: true,
    backup_notices: true,
    system_announcements: true,
    email_optional_enabled: true,
    security_alerts_locked: true,
    channels: {
      in_app: { available: true, label: "站内消息中心" },
      email: { available: true, label: "已验证邮箱（可选业务提醒）" },
      web_push: { available: false, label: "浏览器后台推送（当前未启用，不强迫授权）" },
    },
  };
}

export async function getNotificationPreferences(db, userId) {
  const defaults = defaultNotificationPreferences();
  if (!db?.prepare || !(await hasTask34(db))) {
    return defaults;
  }
  const row = await first(
    db,
    "SELECT * FROM task34_notification_preferences WHERE user_id = ?1",
    [String(userId)],
  );
  if (!row) return defaults;
  return {
    ...defaults,
    membership_expiry: Boolean(row.membership_expiry),
    sync_alerts: Boolean(row.sync_alerts),
    backup_notices: Boolean(row.backup_notices),
    system_announcements: Boolean(row.system_announcements),
    email_optional_enabled: Boolean(row.email_optional_enabled),
    updated_at: String(row.updated_at || ""),
  };
}

export async function updateNotificationPreferences(db, userId, payload) {
  if (!(await hasTask34(db))) {
    fail("task34_schema_not_ready", "通知偏好数据结构尚未就绪", 503);
  }
  const current = await getNotificationPreferences(db, userId);
  const next = {
    membership_expiry:
      payload.membership_expiry === undefined
        ? current.membership_expiry
        : Boolean(payload.membership_expiry),
    sync_alerts:
      payload.sync_alerts === undefined ? current.sync_alerts : Boolean(payload.sync_alerts),
    backup_notices:
      payload.backup_notices === undefined ? current.backup_notices : Boolean(payload.backup_notices),
    system_announcements:
      payload.system_announcements === undefined
        ? current.system_announcements
        : Boolean(payload.system_announcements),
    email_optional_enabled:
      payload.email_optional_enabled === undefined
        ? current.email_optional_enabled
        : Boolean(payload.email_optional_enabled),
  };
  const now = nowIso();
  await run(
    db,
    `INSERT INTO task34_notification_preferences (
      user_id, membership_expiry, sync_alerts, backup_notices,
      system_announcements, email_optional_enabled, updated_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
    ON CONFLICT(user_id) DO UPDATE SET
      membership_expiry = excluded.membership_expiry,
      sync_alerts = excluded.sync_alerts,
      backup_notices = excluded.backup_notices,
      system_announcements = excluded.system_announcements,
      email_optional_enabled = excluded.email_optional_enabled,
      updated_at = excluded.updated_at`,
    [
      String(userId),
      next.membership_expiry ? 1 : 0,
      next.sync_alerts ? 1 : 0,
      next.backup_notices ? 1 : 0,
      next.system_announcements ? 1 : 0,
      next.email_optional_enabled ? 1 : 0,
      now,
    ],
  );
  return getNotificationPreferences(db, userId);
}

export async function isOptionalEmailAllowed(db, userId) {
  if (!db?.prepare || !userId || !(await hasTask34(db))) return true;
  const prefs = await getNotificationPreferences(db, userId);
  return prefs.email_optional_enabled !== false;
}

async function notificationRecipient(db, owner, template) {
  const scope = "FROM task12_users WHERE id = ?1 AND deleted = 0 AND banned = 0";
  if (template) {
    try {
      return await first(db, "SELECT id, (SELECT locale FROM task45_display_language WHERE user_id = ?1) AS locale " + scope, [owner]);
    } catch (error) {
      // During a rolling migration, keep existing Chinese notifications deliverable.
      if (!/no such table: (?:main\.)?task45_display_language/i.test(error.message)) throw error;
    }
  }
  return first(db, "SELECT id " + scope, [owner]);
}

export async function emitSystemNotification(
  contextOrEnv,
  {
    userId,
    sourceEvent,
    eventKey = "",
    template = null,
    title,
    body,
    messageType = "",
    category = "",
    priority = "",
    actionRoute = "",
    actionLabel = "",
    expiresAt = "",
    mandatory = undefined,
    prefKey = undefined,
    createdAt = "",
  } = {},
  // Internal SQL predicate with bound arguments for reminders whose eligibility
  // can change during dispatch. Their scheduler must re-evaluate on retry.
  deliveryCondition = null,
) {
  const env = contextOrEnv?.env || contextOrEnv || {};
  const db = env?.WYJ_DB;
  if (!db?.prepare || !userId || !sourceEvent) {
    return { ok: false, delivered: false, reason: "missing_context" };
  }

  const meta = EVENT_NOTIFICATION_META[sourceEvent] || {
    category: "system",
    priority: "normal",
    action_route: "",
    action_label: "",
    mandatory: true,
    ttl_days: 90,
  };
  const effectiveCategory = NOTIFICATION_CATEGORIES.includes(category) ? category : meta.category;
  const effectivePriority = NOTIFICATION_PRIORITIES.includes(priority) ? priority : meta.priority;
  const effectiveMandatory = mandatory === undefined ? Boolean(meta.mandatory) : Boolean(mandatory);
  const effectivePrefKey = prefKey === undefined ? meta.pref_key || "" : String(prefKey || "");
  const effectiveRoute = String(actionRoute || meta.action_route || "").slice(0, 200);
  let effectiveActionLabel = String(actionLabel || meta.action_label || "").slice(0, 60);
  let cleanTitle = sanitizeNotificationText(title, 120);
  let cleanBody = sanitizeNotificationText(body, 4000);
  if (!cleanTitle || !cleanBody) {
    return { ok: false, delivered: false, reason: "empty_content" };
  }

  const when = createdAt || nowIso();
  const effectiveExpiresAt =
    expiresAt ||
    (meta.ttl_days ? new Date(Date.parse(when) + meta.ttl_days * DAY).toISOString() : "");
  const dedupKey = String(eventKey || `${sourceEvent}:${crypto.randomUUID()}`).slice(0, 180);
  const effectiveMessageType = String(messageType || effectiveCategory || "security").slice(0, 48);
  const task34Ready = await hasTask34(db);
  if (deliveryCondition && !task34Ready) return { ok: false, delivered: false, reason: "schema_not_ready" };

  try {
    const userRow = await notificationRecipient(db, String(userId), template);
    if (!userRow) {
      return { ok: false, delivered: false, reason: "user_unavailable" };
    }

    if (!effectiveMandatory && effectivePrefKey && task34Ready) {
      const prefs = await getNotificationPreferences(db, userId);
      if (prefs[effectivePrefKey] === false) {
        await run(
          db,
          `INSERT INTO task34_notification_deliveries (
            id, user_id, event_key, category, source_event, payload_json,
            status, attempts, last_error, next_retry_at, delivered_at, created_at, updated_at
          ) VALUES (?1, ?2, ?3, ?4, ?5, '{}', 'skipped_pref', 1, '', '', '', ?6, ?6)
          ON CONFLICT(user_id, event_key) DO NOTHING`,
          [crypto.randomUUID(), String(userId), dedupKey, effectiveCategory, sourceEvent, when],
        ).catch(() => {});
        return { ok: true, delivered: false, skipped: true, reason: "preference_disabled" };
      }
    }

    if (template && userRow.locale) {
      const localized = systemNotificationText(template, userRow.locale, when);
      if (localized) {
        cleanTitle = sanitizeNotificationText(localized.title, 120);
        cleanBody = sanitizeNotificationText(localized.body, 4000);
        const localizedAction = systemActionLabel(effectiveActionLabel, userRow.locale);
        if (localizedAction) effectiveActionLabel = sanitizeNotificationText(localizedAction, 60);
      }
    }
    const notificationId = crypto.randomUUID();
    let inserted = false;
    if (task34Ready) {
      const results = await atomic(db, [
        stmt(
          db,
          `INSERT INTO task27_notifications (
            id, user_id, message_type, title, body, event_key, created_at,
            category, priority, source_event, action_route, action_label, expires_at, updated_at
          ) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?7
          WHERE ${deliveryCondition?.sql ?? "1"}
          ON CONFLICT(user_id, event_key) DO NOTHING`,
          [
            notificationId,
            String(userId),
            effectiveMessageType,
            cleanTitle,
            cleanBody,
            dedupKey,
            when,
            effectiveCategory,
            effectivePriority,
            sourceEvent,
            effectiveRoute,
            effectiveActionLabel,
            effectiveExpiresAt,
            ...(deliveryCondition?.args ?? []),
          ],
        ),
        stmt(
          db,
          `INSERT INTO task34_notification_deliveries (
            id, user_id, event_key, category, source_event, payload_json,
            status, attempts, last_error, next_retry_at, delivered_at, created_at, updated_at
          ) SELECT ?1, ?2, ?3, ?4, ?5, '{}', 'delivered', 1, '', '', ?6, ?6, ?6
          WHERE ${deliveryCondition ? "EXISTS (SELECT 1 FROM task27_notifications WHERE id=?7)" : "1"}
          ON CONFLICT(user_id, event_key) DO UPDATE SET
            status = 'delivered',
            delivered_at = CASE WHEN delivered_at = '' THEN excluded.delivered_at ELSE delivered_at END,
            updated_at = excluded.updated_at`,
          [crypto.randomUUID(), String(userId), dedupKey, effectiveCategory, sourceEvent, when, ...(deliveryCondition ? [notificationId] : [])],
        ),
      ]);
      inserted = Number(results?.[0]?.meta?.changes || 0) > 0;
    } else {
      const res = await run(
        db,
        `INSERT INTO task27_notifications (
          id, user_id, message_type, title, body, event_key, created_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
        ON CONFLICT(user_id, event_key) DO NOTHING`,
        [notificationId, String(userId), effectiveMessageType, cleanTitle, cleanBody, dedupKey, when],
      );
      inserted = Number(res?.meta?.changes || 0) > 0;
    }
    return { ok: true, delivered: inserted, deduplicated: !inserted, event_key: dedupKey };
  } catch (error) {
    if (deliveryCondition) throw error;
    const errorCode = String(error?.code || error?.name || "dispatch_failed").slice(0, 120);
    if (task34Ready) {
      const retryPayload = JSON.stringify({
        messageType: effectiveMessageType,
        title: cleanTitle,
        body: cleanBody,
        category: effectiveCategory,
        priority: effectivePriority,
        sourceEvent,
        actionRoute: effectiveRoute,
        actionLabel: effectiveActionLabel,
        expiresAt: effectiveExpiresAt,
      }).slice(0, 7900);
      const nextRetry = new Date(Date.now() + 60_000).toISOString();
      await run(
        db,
        `INSERT INTO task34_notification_deliveries (
          id, user_id, event_key, category, source_event, payload_json,
          status, attempts, last_error, next_retry_at, delivered_at, created_at, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'pending', 1, ?7, ?8, '', ?9, ?9)
        ON CONFLICT(user_id, event_key) DO UPDATE SET
          status = CASE WHEN task34_notification_deliveries.attempts + 1 >= 5 THEN 'failed' ELSE 'pending' END,
          attempts = MIN(10, task34_notification_deliveries.attempts + 1),
          last_error = excluded.last_error,
          next_retry_at = excluded.next_retry_at,
          updated_at = excluded.updated_at`,
        [
          crypto.randomUUID(),
          String(userId),
          dedupKey,
          effectiveCategory,
          sourceEvent,
          retryPayload,
          errorCode,
          nextRetry,
          when,
        ],
      ).catch(() => {});
    }
    await recordTelemetry(env, {
      domain: "web_api",
      stage: "notification_dispatch",
      severity: "warn",
      errorCode,
      platform: "edge",
      routeKey: `notify:${sourceEvent}`,
      summary: `notification_dispatch_failed:${effectiveCategory}:${sourceEvent}`,
    }).catch(() => {});
    return { ok: false, delivered: false, queued_retry: task34Ready, error_code: errorCode };
  }
}

export async function retryPendingNotificationDeliveries(db, { userId = "", limit = 10 } = {}) {
  if (!db?.prepare || !(await hasTask34(db))) return { retried: 0, delivered: 0, failed: 0 };
  const now = nowIso();
  const safeLimit = Math.max(1, Math.min(Number(limit || 10), 50));
  const pendingRows = await rows(
    db,
    `SELECT * FROM task34_notification_deliveries
     WHERE status IN ('pending', 'failed')
       AND attempts < 5
       AND (?1 = '' OR user_id = ?1)
       AND (next_retry_at = '' OR next_retry_at <= ?2)
     ORDER BY created_at ASC LIMIT ?3`,
    [String(userId || ""), now, safeLimit],
  );
  let delivered = 0;
  let failed = 0;
  for (const row of pendingRows) {
    let parsed = {};
    try {
      parsed = JSON.parse(row.payload_json || "{}");
    } catch {
      parsed = {};
    }
    if (!parsed?.title || !parsed?.body || !row.user_id) {
      await run(
        db,
        `UPDATE task34_notification_deliveries
         SET status = 'failed', last_error = 'payload_empty', updated_at = ?2
         WHERE id = ?1`,
        [row.id, now],
      ).catch(() => {});
      failed += 1;
      continue;
    }
    try {
      const active = await first(
        db,
        "SELECT id FROM task12_users WHERE id = ?1 AND deleted = 0 AND banned = 0",
        [row.user_id],
      );
      if (!active) {
        await run(
          db,
          "UPDATE task34_notification_deliveries SET status = 'failed', last_error = 'user_unavailable', updated_at = ?2 WHERE id = ?1",
          [row.id, now],
        ).catch(() => {});
        failed += 1;
        continue;
      }
      await atomic(db, [
        stmt(
          db,
          `INSERT INTO task27_notifications (
            id, user_id, message_type, title, body, event_key, created_at,
            category, priority, source_event, action_route, action_label, expires_at, updated_at
          ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?7)
          ON CONFLICT(user_id, event_key) DO NOTHING`,
          [
            crypto.randomUUID(),
            row.user_id,
            String(parsed.messageType || row.category || "system"),
            String(parsed.title).slice(0, 120),
            String(parsed.body).slice(0, 4000),
            row.event_key,
            now,
            String(parsed.category || row.category || "system"),
            String(parsed.priority || "normal"),
            String(parsed.sourceEvent || row.source_event || ""),
            String(parsed.actionRoute || ""),
            String(parsed.actionLabel || ""),
            String(parsed.expiresAt || ""),
          ],
        ),
        stmt(
          db,
          `UPDATE task34_notification_deliveries
           SET status = 'delivered', attempts = attempts + 1, last_error = '',
               delivered_at = ?2, updated_at = ?2
           WHERE id = ?1`,
          [row.id, now],
        ),
      ]);
      delivered += 1;
    } catch (err) {
      const nextAttempts = Number(row.attempts || 0) + 1;
      const nextStatus = nextAttempts >= 5 ? "failed" : "pending";
      const nextRetry = new Date(Date.now() + Math.min(3600_000, 60_000 * nextAttempts)).toISOString();
      await run(
        db,
        `UPDATE task34_notification_deliveries
         SET status = ?2, attempts = ?3, last_error = ?4, next_retry_at = ?5, updated_at = ?6
         WHERE id = ?1`,
        [row.id, nextStatus, nextAttempts, String(err?.code || err?.message || "retry_failed").slice(0, 200), nextRetry, now],
      ).catch(() => {});
      failed += 1;
    }
  }
  return { retried: pendingRows.length, delivered, failed };
}

export async function emitNewSessionLoginIfDistinct(
  contextOrEnv,
  { userId, clientKind = "browser", userAgent = "", deviceDigest = "" } = {},
) {
  const env = contextOrEnv?.env || contextOrEnv || {};
  const db = env?.WYJ_DB;
  if (!db?.prepare || !userId || !(await hasTask34(db))) return { ok: false, skipped: true };
  try {
    const priorLogins = await rows(
      db,
      `SELECT user_agent, source, created_at
       FROM task12_login_audit_logs
       WHERE user_id = ?1 AND success = 1
       ORDER BY created_at DESC LIMIT 6`,
      [String(userId)],
    );
    if (priorLogins.length === 0) {
      return { ok: true, skipped: true, reason: "first_login" };
    }
    const cleanUa = String(userAgent || "").trim().slice(0, 200);
    let isNewDevice = false;
    if (clientKind === "android_app" && deviceDigest) {
      const prevAndroid = await first(
        db,
        `SELECT COUNT(*) AS cnt FROM task20_device_sessions
         WHERE user_id = ?1 AND device_id_digest = ?2`,
        [String(userId), String(deviceDigest)],
      );
      if (Number(prevAndroid?.cnt || 0) <= 1) isNewDevice = true;
    } else if (cleanUa) {
      const seenRecently = priorLogins.slice(1).some((row) => String(row.user_agent || "").trim().slice(0, 200) === cleanUa);
      if (!seenRecently) isNewDevice = true;
    }
    if (!isNewDevice) return { ok: true, skipped: true, reason: "known_client" };

    const now = nowIso();
    const hourBucket = now.slice(0, 13); // 1-hour dedup per client
    const clientLabel = clientKind === "android_app" ? "Android 客户端" : "Web 浏览器新会话";
    const uaHint = cleanUa ? `\n客户端标识：${sanitizeNotificationText(cleanUa, 100)}` : "";
    return await emitSystemNotification(env, {
      userId,
      sourceEvent: "new_session_login",
      template: { id:'session', at:now, android:clientKind === 'android_app', agent:sanitizeNotificationText(cleanUa,100) },
      eventKey: `new-login:${userId}:${clientKind}:${hourBucket}`,
      title: `检测到新的${clientKind === "android_app" ? "设备" : "会话"}登录`,
      body: `您的账户在 ${formatEventTimeLabel(now)} 完成了新的 ${clientLabel} 登录。${uaHint}\n如非本人操作，请立即前往安全中心修改密码并退出其他会话。`,
      category: "security",
      priority: "high",
      mandatory: true,
      createdAt: now,
    });
  } catch {
    return { ok: false, skipped: true };
  }
}

export async function evaluateMembershipExpiryNotices(db, account) {
  if (!db?.prepare || !account?.id || account.is_super_admin || !(await hasTask34(db))) return;
  try {
    const lifetimeRow = await first(
      db,
      `SELECT 1 AS has_lifetime FROM task13_user_memberships m
       LEFT JOIN task13_membership_plans p ON p.code = m.plan_code
       WHERE m.user_id = ?1 AND m.status = 'active' AND (m.is_lifetime = 1 OR COALESCE(p.lifetime, 0) = 1)
       LIMIT 1`,
      [account.id],
    );
    if (lifetimeRow?.has_lifetime) return;

    const now = nowIso();
    const soonCutoff = new Date(Date.now() + 7 * DAY).toISOString();
    const expiringRows = await rows(
      db,
      `SELECT m.id, m.plan_code, m.expires_at, COALESCE(p.name, m.plan_code) AS plan_name
       FROM task13_user_memberships m
       LEFT JOIN task13_membership_plans p ON p.code = m.plan_code
       WHERE m.user_id = ?1
         AND m.status = 'active'
         AND m.is_lifetime = 0
         AND COALESCE(p.lifetime, 0) = 0
         AND m.expires_at != ''
         AND m.expires_at > ?2
         AND m.expires_at <= ?3`,
      [account.id, now, soonCutoff],
    );
    for (const item of expiringRows) {
      const expireDay = String(item.expires_at).slice(0, 10);
      await emitSystemNotification(
        { WYJ_DB: db },
        {
          userId: account.id,
          sourceEvent: "membership_expiring",
          template: { id:'expiring', plan:item.plan_name, at:item.expires_at },
          eventKey: `membership-expiring:${item.id}:${expireDay}`,
          title: `会员即将到期：${item.plan_name}`,
          body: `您的「${item.plan_name}」会员将于 ${formatEventTimeLabel(item.expires_at)} 到期。到期后对应云端权益将自动停止，现有本地数据不会被删除。`,
          expiresAt: new Date(Date.parse(item.expires_at) + 7 * DAY).toISOString(),
        },
      );
    }
  } catch {
    // Non-blocking
  }
}

export async function evaluateUserSyncAndServiceNotices(db, account) {
  if (!db?.prepare || !account?.id || !(await hasTask34(db))) return;
  const now = nowIso();
  const dayKey = now.slice(0, 10);

  // 1. Stalled pending finance hints (> 24h)
  try {
    if (Array.isArray(account.entitlements) && account.entitlements.includes("finance_access")) {
      const cutoff = new Date(Date.now() - DAY).toISOString();
      const stalled = await first(
        db,
        `SELECT COUNT(*) AS cnt FROM task21_notification_pending_hints
         WHERE user_id = ?1 AND state = 'pending' AND updated_at <= ?2`,
        [account.id, cutoff],
      ).catch(() => ({ cnt: 0 }));
      const stalledCount = Number(stalled?.cnt || 0);
      if (stalledCount > 0) {
        await emitSystemNotification(
          { WYJ_DB: db },
          {
            userId: account.id,
            sourceEvent: "sync_stalled_hints",
            template: { id:'pending', count:stalledCount, at:now },
            eventKey: `sync-stalled-hints:${account.id}:${dayKey}`,
            title: `有 ${stalledCount} 条待核实记账记录长期未处理`,
            body: `您在 ${formatEventTimeLabel(now)} 仍有 ${stalledCount} 条超过 24 小时未核实的待确认记账线索。请前往财务记账页面核对确认或忽略。`,
          },
        );
      } else {
        const recentStall = await first(
          db,
          `SELECT id, created_at FROM task27_notifications
           WHERE user_id = ?1 AND source_event IN ('sync_stalled_hints', 'sync_outbox_failed')
             AND deleted_at = ''
           ORDER BY created_at DESC LIMIT 1`,
          [account.id],
        ).catch(() => null);
        if (recentStall) {
          const newerRecover = await first(
            db,
            `SELECT 1 AS ok FROM task27_notifications
             WHERE user_id = ?1 AND source_event = 'sync_recovered' AND created_at >= ?2 LIMIT 1`,
            [account.id, recentStall.created_at],
          ).catch(() => null);
          if (!newerRecover && recentStall.created_at) {
            await emitSystemNotification(
              { WYJ_DB: db },
              {
                userId: account.id,
                sourceEvent: "sync_recovered",
                template: { id:'caught_up', at:now },
                eventKey: `sync-recovered:${account.id}:${recentStall.id}`,
                title: "待处理同步记录已恢复正常",
                body: `您在 ${formatEventTimeLabel(now)} 已完成此前的待核实同步积压，当前云端同步状态正常。`,
              },
            );
          }
        }
      }
    }
  } catch {
    // Non-blocking
  }

  // 2. Sanitized user-impacting service incidents & recovery (never cost_budget_* or internal telemetry)
  try {
    const publicIncidents = await rows(
      db,
      `SELECT id, rule_key, status, severity, opened_at, resolved_at
       FROM task31_alert_incidents
       WHERE rule_key IN ('api_5xx_rate_high', 'finance_sync_failure_rate', 'd1_probe_slow_or_failed', 'r2_storage_errors', 'auth_sso_failure_spike')
         AND (
           status IN ('open', 'acknowledged')
           OR (status = 'resolved' AND resolved_at >= ?1)
         )
       ORDER BY opened_at DESC LIMIT 5`,
      [new Date(Date.now() - DAY).toISOString()],
    ).catch(() => []);

    for (const inc of publicIncidents) {
      const areaLabel =
        inc.rule_key === "finance_sync_failure_rate"
          ? "财务云同步服务"
          : inc.rule_key === "r2_storage_errors"
            ? "安全文件中转服务"
            : inc.rule_key === "auth_sso_failure_spike"
              ? "账户登录服务"
              : "核心云端服务";
      if (inc.status === "open" || inc.status === "acknowledged") {
        await emitSystemNotification(
          { WYJ_DB: db },
          {
            userId: account.id,
            sourceEvent: "service_incident",
            template: { id:'incident', area:inc.rule_key, at:inc.opened_at },
            eventKey: `service-inc:${inc.id}`,
            title: `服务状态提醒：${areaLabel}出现波动`,
            body: `监测到${areaLabel}自 ${formatEventTimeLabel(inc.opened_at)} 起存在访问波动或延迟升高。本地离线草稿与队列不受影响，您可在服务状态页查看最新进展。`,
            priority: inc.severity === "critical" ? "high" : "normal",
            mandatory: inc.severity === "critical",
            createdAt: inc.opened_at,
          },
        );
      } else if (inc.status === "resolved" && inc.resolved_at) {
        const hadIncident = await first(
          db,
          "SELECT 1 AS ok FROM task27_notifications WHERE user_id = ?1 AND event_key = ?2 LIMIT 1",
          [account.id, `service-inc:${inc.id}`],
        ).catch(() => null);
        if (hadIncident) {
          await emitSystemNotification(
            { WYJ_DB: db },
            {
              userId: account.id,
              sourceEvent: "service_recovered",
              template: { id:'recovered', area:inc.rule_key, at:inc.resolved_at },
              eventKey: `service-rec:${inc.id}`,
              title: `服务已恢复：${areaLabel}恢复正常`,
              body: `此前受影响的${areaLabel}已于 ${formatEventTimeLabel(inc.resolved_at)} 恢复正常运行，离线期间队列将自动同步。`,
              priority: "normal",
              createdAt: inc.resolved_at,
            },
          );
        }
      }
    }
  } catch {
    // Non-blocking
  }
}

export async function reportClientSyncNotification(db, account, payload) {
  if (!(await hasTask34(db))) {
    return { ok: true, recorded: false, reason: "schema_not_ready" };
  }
  const kind = String(payload?.status || "").trim().toLowerCase();
  if (!["failed", "recovered"].includes(kind)) {
    fail("sync_notification_invalid", "同步通知状态无效");
  }
  const refKey = sanitizeNotificationText(payload?.ref_key || "outbox", 80) || "outbox";
  const opLabel = sanitizeNotificationText(payload?.label || "离线队列操作", 80) || "离线队列操作";
  const errorCode = sanitizeNotificationText(payload?.error_code || "", 64);
  const now = nowIso();
  if (kind === "failed") {
    const dayKey = now.slice(0, 10);
    return await emitSystemNotification(
      { WYJ_DB: db },
      {
        userId: account.id,
        sourceEvent: "sync_outbox_failed",
        template: { id:'queue_failed', operation:opLabel, code:errorCode, at:now },
        eventKey: `outbox-failed:${account.id}:${refKey}:${dayKey}`,
        title: `离线队列同步需要处理：${opLabel}`,
        body: `操作「${opLabel}」在多次尝试后仍未能同步到云端（时间：${formatEventTimeLabel(now)}${errorCode ? `，代码：${errorCode}` : ""}）。请打开离线恢复队列查看并选择重试或放弃。`,
      },
    );
  }
  return await emitSystemNotification(
    { WYJ_DB: db },
    {
      userId: account.id,
      sourceEvent: "sync_recovered",
      template: { id:'queue_done', operation:opLabel, at:now },
      eventKey: `outbox-recovered:${account.id}:${refKey}:${now.slice(0, 13)}`,
      title: `离线队列已恢复同步：${opLabel}`,
      body: `此前待处理的「${opLabel}」已于 ${formatEventTimeLabel(now)} 成功提交至云端。`,
    },
  );
}

export async function updateNotificationLifecycle(db, account, payload, action) {
  if (!(await hasTask34(db))) {
    fail("task34_schema_not_ready", "通知管理功能尚未就绪", 503);
  }
  const source = String(payload?.source || "");
  const id = String(payload?.id || "");
  if (!id || id.length > 80 || !["security", "admin"].includes(source)) {
    fail("notification_invalid", "通知标识无效");
  }
  const now = nowIso();
  if (source === "security") {
    const existing = await first(
      db,
      "SELECT id, deleted_at FROM task27_notifications WHERE id = ?1 AND user_id = ?2",
      [id, account.id],
    );
    if (!existing || existing.deleted_at) fail("notification_not_found", "通知不存在", 404);
    if (action === "archive" || action === "unarchive") {
      const nextArchived = action === "archive" ? now : "";
      await run(
        db,
        "UPDATE task27_notifications SET archived_at = ?3, updated_at = ?4 WHERE id = ?1 AND user_id = ?2",
        [id, account.id, nextArchived, now],
      );
    } else if (action === "delete") {
      await run(
        db,
        "UPDATE task27_notifications SET deleted_at = ?3, read_at = CASE WHEN read_at = '' THEN ?3 ELSE read_at END, updated_at = ?3 WHERE id = ?1 AND user_id = ?2",
        [id, account.id, now],
      );
    }
    return { ok: true, id, source, action };
  }

  const msg = await first(
    db,
    `SELECT m.id, m.requires_confirmation FROM admin_messages m
     JOIN admin_message_recipients t ON t.message_id = m.id AND t.user_id = ?2
     WHERE m.id = ?1 AND m.delivery_channel = 'inbox' AND m.status = 'active'
       AND (m.expires_at = '' OR m.expires_at > ?3)`,
    [id, account.id, now],
  );
  if (!msg) fail("notification_not_found", "通知不存在", 404);
  if (action === "delete" && Number(msg.requires_confirmation) === 1) {
    const receipt = await first(
      db,
      "SELECT acknowledged_at FROM admin_message_receipts WHERE message_id = ?1 AND user_id = ?2",
      [id, account.id],
    );
    if (!receipt?.acknowledged_at) {
      fail("acknowledgement_required_before_delete", "需要明确确认的消息请先完成确认后再移除", 409);
    }
  }
  if (action === "archive" || action === "unarchive") {
    const nextArchived = action === "archive" ? now : "";
    await run(
      db,
      `INSERT INTO admin_message_receipts (message_id, user_id, archived_at, updated_at)
       VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(message_id, user_id) DO UPDATE SET
         archived_at = excluded.archived_at,
         updated_at = excluded.updated_at`,
      [id, account.id, nextArchived, now],
    );
  } else if (action === "delete") {
    await run(
      db,
      `INSERT INTO admin_message_receipts (message_id, user_id, read_at, deleted_at, updated_at)
       VALUES (?1, ?2, ?3, ?3, ?3)
       ON CONFLICT(message_id, user_id) DO UPDATE SET
         read_at = CASE WHEN read_at = '' THEN excluded.read_at ELSE read_at END,
         deleted_at = excluded.deleted_at,
         updated_at = excluded.updated_at`,
      [id, account.id, now],
    );
  }
  return { ok: true, id, source, action };
}

export async function adminNotificationOverview(db) {
  if (!db?.prepare || !(await hasTask34(db))) {
    return {
      ready: false,
      summary: { total_notifications: 0, unread_notifications: 0, delivered: 0, pending: 0, failed: 0, skipped_pref: 0 },
      by_category: [],
      failed_deliveries: [],
    };
  }
  const [notifCounts, deliveryCounts, categoryRows, failedRows] = await Promise.all([
    first(
      db,
      `SELECT
         COUNT(*) AS total_notifications,
         SUM(CASE WHEN read_at = '' AND deleted_at = '' THEN 1 ELSE 0 END) AS unread_notifications
       FROM task27_notifications`,
    ),
    first(
      db,
      `SELECT
         SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
         SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
         SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed,
         SUM(CASE WHEN status = 'skipped_pref' THEN 1 ELSE 0 END) AS skipped_pref
       FROM task34_notification_deliveries`,
    ),
    rows(
      db,
      `SELECT category, status, COUNT(*) AS count
       FROM task34_notification_deliveries
       GROUP BY category, status
       ORDER BY category ASC, status ASC`,
    ),
    rows(
      db,
      `SELECT id, category, source_event, status, attempts, last_error, next_retry_at, created_at, updated_at
       FROM task34_notification_deliveries
       WHERE status IN ('pending', 'failed')
       ORDER BY updated_at DESC LIMIT 30`,
    ),
  ]);
  return {
    ready: true,
    summary: {
      total_notifications: Number(notifCounts?.total_notifications || 0),
      unread_notifications: Number(notifCounts?.unread_notifications || 0),
      delivered: Number(deliveryCounts?.delivered || 0),
      pending: Number(deliveryCounts?.pending || 0),
      failed: Number(deliveryCounts?.failed || 0),
      skipped_pref: Number(deliveryCounts?.skipped_pref || 0),
    },
    by_category: categoryRows.map((r) => ({
      category: String(r.category || ""),
      status: String(r.status || ""),
      count: Number(r.count || 0),
    })),
    // Strictly omit user_id and payload_json so admins cannot read private user notification contents.
    failed_deliveries: failedRows.map((r) => ({
      id: String(r.id),
      category: String(r.category || ""),
      source_event: String(r.source_event || ""),
      status: String(r.status || ""),
      attempts: Number(r.attempts || 0),
      last_error: String(r.last_error || ""),
      next_retry_at: String(r.next_retry_at || ""),
      created_at: String(r.created_at || ""),
      updated_at: String(r.updated_at || ""),
    })),
  };
}

export async function cleanupExpiredTask34Notifications(db, { now = nowIso() } = {}) {
  if (!db?.prepare || !(await hasTask34(db))) {
    return { expired_deleted: 0, soft_deleted_pruned: 0, deliveries_pruned: 0 };
  }
  const graceCutoff = new Date(Date.parse(now) - 30 * DAY).toISOString();
  const [expRes, delRes, dlvRes] = await Promise.all([
    run(
      db,
      "DELETE FROM task27_notifications WHERE expires_at != '' AND expires_at <= ?1",
      [graceCutoff],
    ),
    run(
      db,
      "DELETE FROM task27_notifications WHERE deleted_at != '' AND deleted_at <= ?1",
      [graceCutoff],
    ),
    run(
      db,
      "DELETE FROM task34_notification_deliveries WHERE status IN ('delivered', 'skipped_pref') AND updated_at <= ?1",
      [graceCutoff],
    ),
  ]);
  return {
    expired_deleted: changed(expRes),
    soft_deleted_pruned: changed(delRes),
    deliveries_pruned: changed(dlvRes),
  };
}
