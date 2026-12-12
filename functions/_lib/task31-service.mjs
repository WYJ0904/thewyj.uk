import { sha256Hex } from "./cloudflare-foundation.mjs";
import { evaluateCostBudgetMetric } from "./task32-service.mjs";
import {
  FINANCE_SYNC_STAGES,
  TASK31_BUILD,
  TASK31_INCIDENT_ACTIONS,
  TASK31_SCHEMA_VERSION,
  Task31Error,
  bucketMinuteIso,
  clampInt,
  domainStatusFromErrorRate,
  isoNow,
  normalizeClientEvent,
  normalizeErrorCode,
  normalizeRouteKey,
  normalizeStage,
  redactSummary,
  sanitizeMeta,
} from "./task31-model.mjs";

const REQUIRED_TABLES = [
  "task12_users",
  "task16_finance_transactions",
  "task21_notification_events",
  "task21_notification_pending_hints",
  "task22_upload_sessions",
  "task30_erasure_requests",
  "task31_telemetry_buckets",
];

async function allRows(db, sql, params = []) {
  const result = await db.prepare(sql).bind(...params).all();
  return Array.isArray(result?.results) ? result.results : [];
}

async function firstRow(db, sql, params = []) {
  return db.prepare(sql).bind(...params).first();
}

export async function hasTask31Schema(db) {
  if (!db) return false;
  try {
    const row = await firstRow(
      db,
      "SELECT COUNT(*) AS count FROM sqlite_master WHERE type = 'table' AND name IN ('task31_telemetry_buckets','task31_telemetry_events','task31_alert_rules','task31_alert_incidents')",
    );
    return Number(row?.count || 0) >= 4;
  } catch {
    return false;
  }
}

export async function accountDigest(accountId) {
  const clean = String(accountId || "").trim();
  if (!clean) return "";
  try {
    const digest = await sha256Hex(`task31:${clean}`);
    return digest.slice(0, 24);
  } catch {
    return "";
  }
}

function bucketKeyFor(minute, domain, stage, status, code) {
  return `${minute}|${domain}|${stage}|${status}|${code}`.slice(0, 180);
}

export function buildTelemetryStatements(db, entry, { requestId = "", digest = "" } = {}) {
  const nowIso = entry.createdAt || isoNow();
  const minute = entry.bucketMinute || bucketMinuteIso(nowIso);
  const status = entry.severity === "info" ? "ok" : entry.severity === "warn" ? "degraded" : "error";
  const errInc = status === "ok" ? 0 : 1;
  const code = normalizeErrorCode(entry.errorCode, status === "ok" ? "ok" : "error");
  const stage = normalizeStage(entry.stage, "request");
  const bucketKey = bucketKeyFor(minute, entry.domain, stage, status, code);
  const latency = clampInt(entry.latencyMs, 0, 600000, 0);

  const stmts = [
    db.prepare(`
      INSERT INTO task31_telemetry_buckets (
        bucket_key, bucket_minute, domain, stage, status, detail_code,
        sample_count, error_count, total_latency_ms, max_latency_ms, updated_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?7, ?8, ?8, ?9)
      ON CONFLICT(bucket_key) DO UPDATE SET
        sample_count = task31_telemetry_buckets.sample_count + 1,
        error_count = task31_telemetry_buckets.error_count + excluded.error_count,
        total_latency_ms = task31_telemetry_buckets.total_latency_ms + excluded.total_latency_ms,
        max_latency_ms = MAX(task31_telemetry_buckets.max_latency_ms, excluded.max_latency_ms),
        updated_at = excluded.updated_at
    `).bind(bucketKey, minute, entry.domain, stage, status, code, errInc, latency, nowIso),
  ];

  // Bounded write budget: only persist row-level events for warnings/errors or explicitly sampled info traces.
  const shouldStoreEvent = entry.severity !== "info" || entry.meta?.sampled === true;
  if (shouldStoreEvent) {
    stmts.push(
      db.prepare(`
        INSERT INTO task31_telemetry_events (
          id, created_at, bucket_minute, domain, stage, severity, error_code,
          platform, route_key, http_status, latency_ms, request_id, app_version,
          summary, meta_json, account_digest
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)
      `).bind(
        `t31-${crypto.randomUUID()}`,
        nowIso,
        minute,
        entry.domain,
        stage,
        entry.severity,
        code,
        entry.platform || "edge",
        normalizeRouteKey(entry.routeKey || ""),
        clampInt(entry.httpStatus, 0, 599, 0),
        latency,
        String(requestId || "").slice(0, 120),
        String(entry.appVersion || "").slice(0, 48),
        redactSummary(entry.summary || `${entry.domain}:${stage}:${code}`),
        JSON.stringify(sanitizeMeta(entry.meta || {})).slice(0, 1024),
        String(digest || "").slice(0, 32),
      ),
    );
  }
  return stmts;
}

export async function recordTelemetry(env, rawEntry, {
  waitUntil = null,
  requestId = "",
  accountId = "",
} = {}) {
  const db = env?.WYJ_DB;
  if (!db) return false;
  const work = (async () => {
    if (!(await hasTask31Schema(db))) return false;
    const digest = accountId ? await accountDigest(accountId) : "";
    const entry = {
      domain: rawEntry.domain || "web_api",
      stage: normalizeStage(rawEntry.stage, "request"),
      severity: rawEntry.severity || "info",
      errorCode: normalizeErrorCode(rawEntry.errorCode || rawEntry.error_code, "ok"),
      platform: rawEntry.platform || "edge",
      routeKey: normalizeRouteKey(rawEntry.routeKey || rawEntry.route_key || ""),
      httpStatus: clampInt(rawEntry.httpStatus ?? rawEntry.http_status, 0, 599, 0),
      latencyMs: clampInt(rawEntry.latencyMs ?? rawEntry.latency_ms, 0, 600000, 0),
      appVersion: String(rawEntry.appVersion || rawEntry.app_version || "").slice(0, 48),
      summary: redactSummary(rawEntry.summary || ""),
      meta: sanitizeMeta(rawEntry.meta || {}),
      createdAt: rawEntry.createdAt || isoNow(),
      bucketMinute: rawEntry.bucketMinute || bucketMinuteIso(),
    };
    const stmts = buildTelemetryStatements(db, entry, { requestId, digest });
    await db.batch(stmts);
    if (entry.severity !== "info") {
      await maybeRunUnattendedMaintenance(env, { now: new Date(entry.createdAt) });
    }
    return true;
  })().catch(() => false);

  if (typeof waitUntil === "function") {
    waitUntil(work);
    return true;
  }
  return work;
}

export async function recordClientEvents(env, payload, {
  account = null,
  requestId = "",
  waitUntil = null,
} = {}) {
  const db = env?.WYJ_DB;
  if (!db) throw new Task31Error("数据库服务暂不可用", 503, "storage_unavailable");
  if (!(await hasTask31Schema(db))) {
    throw new Task31Error("监控存储尚未初始化", 503, "observability_not_ready");
  }
  const list = Array.isArray(payload?.events) ? payload.events : [payload];
  if (list.length === 0 || list.length > 10) {
    throw new Task31Error("单次上报事件数量需在 1 至 10 条之间", 400, "telemetry_batch_limit");
  }
  const now = new Date();
  const digest = account?.id ? await accountDigest(account.id) : "";
  const statements = [];
  let eventsStored = 0;
  for (const raw of list) {
    const normalized = normalizeClientEvent(raw, {
      platformFallback: String(raw?.platform || "web").toLowerCase() === "android" ? "android" : "web",
      now,
    });
    const stmts = buildTelemetryStatements(db, normalized, { requestId, digest });
    if (stmts.length > 1) eventsStored += 1;
    statements.push(...stmts);
  }
  if (statements.length > 0) {
    await db.batch(statements);
  }
  await scheduleUnattendedMaintenance(env, waitUntil, { now });
  return {
    accepted: list.length,
    buckets_updated: list.length,
    events_recorded: eventsStored,
    schema_version: TASK31_SCHEMA_VERSION,
  };
}

export async function runHealthProbes(env) {
  const checkedAt = isoNow();
  const d1Result = { status: "unconfigured", latency_ms: 0, tables_present: 0, missing_tables: [] };
  if (env?.WYJ_DB) {
    const start = Date.now();
    try {
      const rows = await allRows(
        env.WYJ_DB,
        "SELECT name FROM sqlite_master WHERE type = 'table'",
      );
      d1Result.latency_ms = Math.max(0, Date.now() - start);
      const tableNames = new Set(rows.map((r) => String(r.name || "")));
      d1Result.tables_present = tableNames.size;
      d1Result.missing_tables = REQUIRED_TABLES.filter((t) => !tableNames.has(t));
      d1Result.status = d1Result.missing_tables.length > 0
        ? "degraded"
        : d1Result.latency_ms >= 800
          ? "degraded"
          : "operational";
    } catch {
      d1Result.latency_ms = Math.max(0, Date.now() - start);
      d1Result.status = "outage";
    }
  }

  const r2Result = { status: "unconfigured", latency_ms: 0 };
  if (env?.WYJ_STORAGE) {
    const start = Date.now();
    try {
      if (typeof env.WYJ_STORAGE.head === "function") {
        await env.WYJ_STORAGE.head("__task31_probe__");
      } else if (typeof env.WYJ_STORAGE.list === "function") {
        await env.WYJ_STORAGE.list({ limit: 1 });
      }
      r2Result.latency_ms = Math.max(0, Date.now() - start);
      r2Result.status = r2Result.latency_ms >= 1500 ? "degraded" : "operational";
    } catch {
      r2Result.latency_ms = Math.max(0, Date.now() - start);
      r2Result.status = "outage";
    }
  }

  const aiEnabled = String(env?.FINANCE_AI_ENABLED || "false") === "true" &&
    String(env?.FINANCE_AI_KILL_SWITCH || "false") !== "true" &&
    String(env?.WORKERS_AI_ENABLED || "false") === "true";
  const aiStatus = !aiEnabled
    ? "paused"
    : env?.AI && typeof env.AI.run === "function"
      ? "operational"
      : "degraded";

  return {
    checked_at: checkedAt,
    d1_storage: d1Result,
    r2_storage: r2Result,
    finance_ai: {
      status: aiStatus,
      enabled: aiEnabled,
      kill_switch: String(env?.FINANCE_AI_KILL_SWITCH || "false") === "true",
    },
  };
}

function windowCutoffIso(minutes, now = new Date()) {
  const base = now instanceof Date ? now : new Date(now);
  return new Date(base.getTime() - minutes * 60 * 1000).toISOString();
}

async function aggregateDomainWindow(db, sinceBucketIso) {
  const rows = await allRows(
    db,
    `SELECT domain, stage,
            SUM(sample_count) AS samples,
            SUM(error_count) AS errors,
            SUM(total_latency_ms) AS latency_sum,
            MAX(max_latency_ms) AS max_latency
     FROM task31_telemetry_buckets
     WHERE bucket_minute >= ?1
     GROUP BY domain, stage`,
    [sinceBucketIso],
  );
  const byDomain = new Map();
  const financeStages = new Map(FINANCE_SYNC_STAGES.map((stage) => [stage, {
    stage,
    samples: 0,
    errors: 0,
    error_rate_pct: 0,
    avg_latency_ms: 0,
    max_latency_ms: 0,
  }]));

  for (const row of rows) {
    const domain = String(row.domain || "");
    const stage = String(row.stage || "request");
    const samples = Number(row.samples || 0);
    const errors = Number(row.errors || 0);
    const latencySum = Number(row.latency_sum || 0);
    const maxLatency = Number(row.max_latency || 0);

    const prev = byDomain.get(domain) || {
      domain,
      samples: 0,
      errors: 0,
      latencySum: 0,
      maxLatency: 0,
    };
    prev.samples += samples;
    prev.errors += errors;
    prev.latencySum += latencySum;
    prev.maxLatency = Math.max(prev.maxLatency, maxLatency);
    byDomain.set(domain, prev);

    if (domain === "finance_sync" && financeStages.has(stage)) {
      const fs = financeStages.get(stage);
      fs.samples += samples;
      fs.errors += errors;
      fs.error_rate_pct = fs.samples > 0 ? Number(((fs.errors / fs.samples) * 100).toFixed(2)) : 0;
      fs.avg_latency_ms = fs.samples > 0 ? Math.round(latencySum / fs.samples) : 0;
      fs.max_latency_ms = Math.max(fs.max_latency_ms, maxLatency);
    }
  }

  return { byDomain, financeStages: [...financeStages.values()] };
}

async function dispatchAdminAlertMessage(db, { title, body, messageType = "important", idempotencyKey }) {
  try {
    const admins = await allRows(
      db,
      `SELECT DISTINCT u.id, u.username,
              CASE WHEN u.role = 'super_admin' THEN 'super_admin'
                   WHEN u.role = 'admin' OR ar.role = 'admin' THEN 'admin'
                   ELSE 'user' END AS effective_role,
              u.created_at
       FROM task12_users u
       LEFT JOIN task18_admin_roles ar ON ar.user_id = u.id AND ar.role = 'admin'
       WHERE u.deleted = 0 AND u.banned = 0
         AND (u.role IN ('admin', 'super_admin') OR ar.role = 'admin')
       ORDER BY CASE WHEN u.role = 'super_admin' THEN 0 ELSE 1 END, u.created_at ASC
       LIMIT 20`,
    );
    if (admins.length === 0) return "";
    const sender = admins[0];
    const senderRole = sender.effective_role === "super_admin" ? "super_admin" : "admin";
    const scope = admins.length === 1 ? "single" : "multiple";
    const nowIso = isoNow();
    const msgId = `t31msg-${crypto.randomUUID()}`;
    const hasTask27 = Boolean(await firstRow(
      db,
      "SELECT name FROM pragma_table_info('admin_messages') WHERE name = 'delivery_channel'",
    ));
    const hasTask34Col = Boolean(await firstRow(
      db,
      "SELECT name FROM pragma_table_info('admin_messages') WHERE name = 'is_internal_alert'",
    ));
    const stmts = [
      db.prepare(`INSERT INTO admin_messages (
        id, title, body, message_type, sender_user_id, sender_username, sender_role,
        target_scope, requires_confirmation, status, expires_at, idempotency_key,
        recipient_count, request_id, created_at, updated_at${hasTask27 ? ", delivery_channel, purpose" : ""}${hasTask34Col ? ", category, priority, is_internal_alert" : ""}
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 0, 'active', '', ?9, ?10, 'task31-alert', ?11, ?11${hasTask27 ? ", 'inbox', 'general'" : ""}${hasTask34Col ? ", 'system', 'high', 1" : ""})`)
        .bind(
          msgId,
          String(title).slice(0, 120),
          String(body).slice(0, 4000),
          messageType,
          sender.id,
          sender.username,
          senderRole,
          scope,
          String(idempotencyKey).slice(0, 120),
          admins.length,
          nowIso,
        ),
      ...admins.map((admin) =>
        db.prepare("INSERT OR IGNORE INTO admin_message_recipients (message_id, user_id, created_at) VALUES (?1, ?2, ?3)")
          .bind(msgId, admin.id, nowIso),
      ),
    ];
    await db.batch(stmts);
    return msgId;
  } catch {
    return "";
  }
}

export async function evaluateAlerts(env, { now = new Date(), triggerRecovery = true } = {}) {
  const db = env?.WYJ_DB;
  if (!db || !(await hasTask31Schema(db))) {
    return { evaluated: 0, opened: [], updated: [], resolved: [] };
  }
  const rules = await allRows(db, "SELECT * FROM task31_alert_rules WHERE enabled = 1 ORDER BY rule_key ASC");
  const nowDate = now instanceof Date ? now : new Date(now);
  const nowIso = isoNow(nowDate);
  const probes = await runHealthProbes(env);

  const opened = [];
  const updated = [];
  const resolved = [];

  for (const rule of rules) {
    const sinceBucket = bucketMinuteIso(windowCutoffIso(rule.window_minutes, nowDate));
    let observed = 0;

    if (rule.domain === "d1_storage" && rule.metric === "error_count") {
      observed = probes.d1_storage.status === "operational" ? 0 : 1;
    } else if (rule.domain === "cost_control" && rule.metric === "budget_utilization_pct") {
      observed = await evaluateCostBudgetMetric(env);
    } else if (rule.domain === "finance_sync" && rule.metric === "backlog_events") {
      const backlog = await firstRow(
        db,
        "SELECT COUNT(*) AS cnt FROM task21_notification_pending_hints WHERE state = 'pending' AND updated_at <= ?1",
        [windowCutoffIso(15, nowDate)],
      ).catch(() => ({ cnt: 0 }));
      const eventStats = await firstRow(
        db,
        "SELECT SUM(error_count) AS errs FROM task31_telemetry_buckets WHERE domain = 'finance_sync' AND bucket_minute >= ?1",
        [sinceBucket],
      );
      observed = Number(backlog?.cnt || 0) + Number(eventStats?.errs || 0);
    } else {
      const agg = await firstRow(
        db,
        `SELECT SUM(sample_count) AS samples, SUM(error_count) AS errors
         FROM task31_telemetry_buckets
         WHERE domain = ?1 AND bucket_minute >= ?2`,
        [rule.domain, sinceBucket],
      );
      const samples = Number(agg?.samples || 0);
      const errors = Number(agg?.errors || 0);
      if (rule.metric === "error_rate_pct") {
        // Require a minimal sample floor (>= 5) for rate alerts unless errors already >= threshold
        observed = samples >= 5 ? Number(((errors / samples) * 100).toFixed(2)) : 0;
      } else {
        observed = errors;
      }
    }

    const activeIncident = await firstRow(
      db,
      `SELECT * FROM task31_alert_incidents
       WHERE rule_key = ?1 AND status IN ('open', 'acknowledged', 'muted')
       ORDER BY opened_at DESC LIMIT 1`,
      [rule.rule_key],
    );

    const breached = observed >= Number(rule.threshold_num || 0);
    if (breached) {
      const cooldownUntil = new Date(nowDate.getTime() + Number(rule.cooldown_minutes || 30) * 60 * 1000).toISOString();
      if (activeIncident) {
        await db.prepare(
          `UPDATE task31_alert_incidents
           SET observed_value = ?2,
               trigger_count = trigger_count + 1,
               last_triggered_at = ?3,
               cooldown_until = CASE WHEN ?3 >= cooldown_until THEN ?4 ELSE cooldown_until END,
               updated_at = ?3
           WHERE id = ?1`,
        ).bind(activeIncident.id, observed, nowIso, cooldownUntil).run();
        updated.push({ id: activeIncident.id, rule_key: rule.rule_key, observed });
      } else {
        const incidentId = `t31inc-${crypto.randomUUID()}`;
        const summary = `${rule.title}（观测值 ${observed} ≥ 阈值 ${rule.threshold_num}，统计窗口 ${rule.window_minutes} 分钟）`;
        const messageId = await dispatchAdminAlertMessage(db, {
          title: `[告警] ${rule.title}`,
          body: summary,
          messageType: rule.severity === "critical" ? "important" : "maintenance",
          idempotencyKey: `t31-open-${rule.rule_key}-${incidentId}`.slice(0, 120),
        });
        await db.prepare(
          `INSERT INTO task31_alert_incidents (
            id, rule_key, status, severity, title, summary, observed_value,
            threshold_num, trigger_count, opened_at, last_triggered_at, cooldown_until,
            notified_message_id, updated_at
          ) VALUES (?1, ?2, 'open', ?3, ?4, ?5, ?6, ?7, 1, ?8, ?8, ?9, ?10, ?8)`,
        ).bind(
          incidentId,
          rule.rule_key,
          rule.severity,
          rule.title,
          summary.slice(0, 400),
          observed,
          rule.threshold_num,
          nowIso,
          cooldownUntil,
          messageId,
        ).run();
        opened.push({ id: incidentId, rule_key: rule.rule_key, severity: rule.severity, observed });
      }
    } else if (triggerRecovery && activeIncident) {
      let recoveryMsgId = "";
      if (activeIncident.notified_message_id) {
        recoveryMsgId = await dispatchAdminAlertMessage(db, {
          title: `[已恢复] ${rule.title}`,
          body: `${rule.title} 指标已恢复正常（当前观测值 ${observed}，低于阈值 ${rule.threshold_num}）。`,
          messageType: "normal",
          idempotencyKey: `t31-rec-${activeIncident.id}`.slice(0, 120),
        });
      }
      await db.prepare(
        `UPDATE task31_alert_incidents
         SET status = 'resolved',
             observed_value = ?2,
             resolved_at = ?3,
             recovery_message_id = ?4,
             updated_at = ?3
         WHERE id = ?1`,
      ).bind(activeIncident.id, observed, nowIso, recoveryMsgId).run();
      resolved.push({ id: activeIncident.id, rule_key: rule.rule_key, observed });
    }
  }

  return { evaluated: rules.length, opened, updated, resolved };
}

export async function applyIncidentAction(db, actor, { incidentId, action, muteMinutes = 60 }) {
  if (!TASK31_INCIDENT_ACTIONS.has(action)) {
    throw new Task31Error("不支持的告警操作", 400, "invalid_incident_action");
  }
  const existing = await firstRow(db, "SELECT * FROM task31_alert_incidents WHERE id = ?1", [String(incidentId || "")]);
  if (!existing) throw new Task31Error("告警事件不存在", 404, "incident_not_found");

  const now = new Date();
  const nowIso = isoNow(now);
  const nextStatus = action === "acknowledge" ? "acknowledged" : action === "mute" ? "muted" : "resolved";
  const cooldownUntil = action === "mute"
    ? new Date(now.getTime() + clampInt(muteMinutes, 5, 1440, 60) * 60 * 1000).toISOString()
    : existing.cooldown_until;
  const resolvedAt = action === "resolve" ? nowIso : existing.resolved_at;
  const ackAt = action === "acknowledge" || action === "mute" ? nowIso : existing.acknowledged_at;
  const ackBy = String(actor?.username || actor?.id || "").slice(0, 80);

  await db.prepare(
    `UPDATE task31_alert_incidents
     SET status = ?2,
         cooldown_until = ?3,
         acknowledged_at = ?4,
         acknowledged_by = ?5,
         resolved_at = ?6,
         updated_at = ?7
     WHERE id = ?1`,
  ).bind(existing.id, nextStatus, cooldownUntil, ackAt, ackBy, resolvedAt, nowIso).run();

  return firstRow(db, "SELECT * FROM task31_alert_incidents WHERE id = ?1", [existing.id]);
}

export async function runRetentionCleanup(db, { retentionDays = 14, bucketRetentionDays = 30 } = {}) {
  if (!(await hasTask31Schema(db))) {
    return { skipped: true, events_deleted: 0, buckets_deleted: 0, incidents_deleted: 0 };
  }
  const evDays = clampInt(retentionDays, 1, 90, 14);
  const bkDays = clampInt(bucketRetentionDays, 7, 180, 30);
  const evCutoff = windowCutoffIso(evDays * 24 * 60);
  const bkCutoff = bucketMinuteIso(windowCutoffIso(bkDays * 24 * 60));
  const incCutoff = windowCutoffIso(bkDays * 24 * 60);
  const nowIso = isoNow();

  const evRes = await db.prepare("DELETE FROM task31_telemetry_events WHERE created_at < ?1").bind(evCutoff).run();
  const bkRes = await db.prepare("DELETE FROM task31_telemetry_buckets WHERE bucket_minute < ?1").bind(bkCutoff).run();
  const incRes = await db.prepare(
    "DELETE FROM task31_alert_incidents WHERE status = 'resolved' AND resolved_at != '' AND resolved_at < ?1",
  ).bind(incCutoff).run();
  await db.prepare(
    `INSERT INTO task31_metadata (key, value, updated_at) VALUES ('last_cleanup_at', ?1, ?1)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  ).bind(nowIso).run();

  return {
    skipped: false,
    events_deleted: Number(evRes?.meta?.changes || 0),
    buckets_deleted: Number(bkRes?.meta?.changes || 0),
    incidents_deleted: Number(incRes?.meta?.changes || 0),
    last_cleanup_at: nowIso,
  };
}

async function claimMetadataLease(db, key, nowIso, minIntervalMs, nowMs) {
  await db.prepare(
    "INSERT OR IGNORE INTO task31_metadata (key, value, updated_at) VALUES (?1, '', ?2)",
  ).bind(key, nowIso).run();
  const row = await firstRow(db, "SELECT value FROM task31_metadata WHERE key = ?1", [key]);
  const prev = String(row?.value || "");
  const prevMs = prev ? Date.parse(prev) : 0;
  if (Number.isFinite(prevMs) && prevMs > 0 && nowMs - prevMs < minIntervalMs) {
    return false;
  }
  const claimed = await db.prepare(
    "UPDATE task31_metadata SET value = ?2, updated_at = ?2 WHERE key = ?1 AND value = ?3",
  ).bind(key, nowIso, prev).run();
  return Number(claimed?.meta?.changes || 0) > 0;
}

export async function maybeRunUnattendedMaintenance(env, {
  now = new Date(),
  evalIntervalSeconds = 60,
  retentionIntervalHours = 24,
} = {}) {
  const db = env?.WYJ_DB;
  if (!db || !(await hasTask31Schema(db))) {
    return { evaluated: false, cleanup: false };
  }
  try {
    const nowDate = now instanceof Date ? now : new Date(now);
    const nowIso = isoNow(nowDate);
    const nowMs = nowDate.getTime();
    let evaluated = false;
    let cleanup = false;

    if (await claimMetadataLease(db, "last_auto_eval_at", nowIso, Math.max(5, evalIntervalSeconds) * 1000, nowMs)) {
      await evaluateAlerts(env, { now: nowDate, triggerRecovery: true });
      evaluated = true;
    }

    const cleanupRow = await firstRow(db, "SELECT value FROM task31_metadata WHERE key = 'last_cleanup_at'");
    const lastCleanMs = cleanupRow?.value ? Date.parse(String(cleanupRow.value)) : 0;
    const cleanupDue = !Number.isFinite(lastCleanMs) || lastCleanMs === 0 || nowMs - lastCleanMs >= Math.max(1, retentionIntervalHours) * 3600 * 1000;
    if (cleanupDue && await claimMetadataLease(db, "last_cleanup_attempt_at", nowIso, 3600 * 1000, nowMs)) {
      await runRetentionCleanup(db);
      cleanup = true;
    }

    return { evaluated, cleanup };
  } catch {
    return { evaluated: false, cleanup: false };
  }
}

export function scheduleUnattendedMaintenance(env, waitUntil = null, opts = {}) {
  const work = maybeRunUnattendedMaintenance(env, opts);
  if (typeof waitUntil === "function") {
    waitUntil(work);
    return true;
  }
  return work;
}

function computeSloSummary(byDomain) {
  const api = byDomain.get("web_api") || { samples: 0, errors: 0, latencySum: 0, maxLatency: 0 };
  const fin = byDomain.get("finance_sync") || { samples: 0, errors: 0, latencySum: 0, maxLatency: 0 };
  const tx = byDomain.get("file_transfer") || { samples: 0, errors: 0, latencySum: 0, maxLatency: 0 };
  const auth = byDomain.get("auth_sso") || { samples: 0, errors: 0, latencySum: 0, maxLatency: 0 };

  const pctOk = (s, e) => (s > 0 ? Number((((s - e) / s) * 100).toFixed(2)) : 100);
  return {
    api_availability_pct: pctOk(api.samples, api.errors),
    api_avg_latency_ms: api.samples > 0 ? Math.round(api.latencySum / api.samples) : 0,
    finance_sync_success_pct: pctOk(fin.samples, fin.errors),
    file_transfer_availability_pct: pctOk(tx.samples, tx.errors),
    auth_sso_success_pct: pctOk(auth.samples, auth.errors),
  };
}

function serviceHealth(probes, byDomain, hasActiveIncidents) {
  const statFor = (domain, probeStatus = null) => {
    if (probeStatus && probeStatus !== "operational") return probeStatus === "unconfigured" ? "degraded" : probeStatus;
    const item = byDomain.get(domain);
    return domainStatusFromErrorRate(item?.samples || 0, item?.errors || 0);
  };

  const components = [
    { key: "web_api", label: "网页与核心 API", status: statFor("web_api") },
    { key: "d1_storage", label: "云端数据库 (D1)", status: probes.d1_storage.status, latency_ms: probes.d1_storage.latency_ms },
    { key: "r2_storage", label: "对象存储 (R2)", status: probes.r2_storage.status === "unconfigured" ? "operational" : probes.r2_storage.status, latency_ms: probes.r2_storage.latency_ms },
    { key: "finance_sync", label: "财务记账与云同步", status: statFor("finance_sync") },
    { key: "file_transfer", label: "安全文件中转", status: statFor("file_transfer") },
    { key: "auth_sso", label: "账户登录与 DS SSO", status: statFor("auth_sso") },
    { key: "finance_ai", label: "财务 AI 辅助", status: probes.finance_ai.status },
  ];

  const hasOutage = components.some((c) => c.status === "outage");
  const hasDegraded = components.some((c) => c.status === "degraded") || hasActiveIncidents;
  const overallStatus = hasOutage ? "outage" : hasDegraded ? "degraded" : "operational";

  return { components, overallStatus };
}

export async function publicObservabilitySummary(env) {
  const probes = await runHealthProbes(env);
  const db = env?.WYJ_DB;
  const ready = await hasTask31Schema(db);
  let byDomain = new Map();
  let activeIncidents = [];
  if (ready) {
    const sinceBucket = bucketMinuteIso(windowCutoffIso(60));
    ({ byDomain } = await aggregateDomainWindow(db, sinceBucket));
    activeIncidents = await allRows(
      db,
      `SELECT severity, title, status, opened_at, last_triggered_at
       FROM task31_alert_incidents
       WHERE status IN ('open', 'acknowledged')
       ORDER BY opened_at DESC LIMIT 8`,
    );
  }

  const { components, overallStatus } = serviceHealth(probes, byDomain, activeIncidents.length > 0);
  return {
    service: "wyj.uk",
    schema_version: TASK31_SCHEMA_VERSION,
    build: TASK31_BUILD,
    observability_ready: ready,
    overall_status: overallStatus,
    checked_at: probes.checked_at,
    slos_1h: computeSloSummary(byDomain),
    components,
    active_incidents: activeIncidents.map((inc) => ({
      severity: inc.severity,
      title: inc.title,
      status: inc.status,
      opened_at: inc.opened_at,
      last_triggered_at: inc.last_triggered_at,
    })),
  };
}

export async function adminObservabilityOverview(env, { windowHours = 24 } = {}) {
  const db = env?.WYJ_DB;
  const ready = await hasTask31Schema(db);
  const probes = await runHealthProbes(env);
  if (!ready) {
    return {
      observability_ready: false,
      schema_version: TASK31_SCHEMA_VERSION,
      probes,
      slos_1h: computeSloSummary(new Map()),
      domains: [],
      finance_stages: FINANCE_SYNC_STAGES.map((stage) => ({ stage, samples: 0, errors: 0, error_rate_pct: 0, avg_latency_ms: 0, max_latency_ms: 0 })),
      recent_errors: [],
      rules: [],
      incidents: [],
      retention: { events_days: 14, buckets_days: 30, last_cleanup_at: "", event_rows: 0, bucket_rows: 0 },
    };
  }
  const hours = clampInt(windowHours, 1, 168, 24);
  const sinceWindow = bucketMinuteIso(windowCutoffIso(hours * 60));
  const since1h = bucketMinuteIso(windowCutoffIso(60));
  const winAgg = await aggregateDomainWindow(db, sinceWindow);
  const hourAgg = await aggregateDomainWindow(db, since1h);

  const domains = [...winAgg.byDomain.values()].map((item) => ({
    domain: item.domain,
    samples: item.samples,
    errors: item.errors,
    error_rate_pct: item.samples > 0 ? Number(((item.errors / item.samples) * 100).toFixed(2)) : 0,
    avg_latency_ms: item.samples > 0 ? Math.round(item.latencySum / item.samples) : 0,
    max_latency_ms: item.maxLatency,
    status: domainStatusFromErrorRate(item.samples, item.errors),
  })).sort((a, b) => b.errors - a.errors || b.samples - a.samples);

  const hintPipelineCounts = await firstRow(
    db,
    `SELECT
       SUM(CASE WHEN state = 'pending' THEN 1 ELSE 0 END) AS pending_hints,
       SUM(CASE WHEN state = 'ignored' THEN 1 ELSE 0 END) AS ignored_hints,
       SUM(CASE WHEN state = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_hints
     FROM task21_notification_pending_hints`,
  ).catch(() => ({ pending_hints: 0, ignored_hints: 0, confirmed_hints: 0 }));

  const recentErrors = await allRows(
    db,
    `SELECT id, created_at, domain, stage, severity, error_code, platform,
            route_key, http_status, latency_ms, request_id, app_version, summary, meta_json
     FROM task31_telemetry_events
     ORDER BY created_at DESC LIMIT 40`,
  );

  const rules = await allRows(db, "SELECT * FROM task31_alert_rules ORDER BY severity DESC, rule_key ASC");
  const incidents = await allRows(
    db,
    `SELECT * FROM task31_alert_incidents
     ORDER BY CASE WHEN status IN ('open','acknowledged','muted') THEN 0 ELSE 1 END,
              last_triggered_at DESC
     LIMIT 30`,
  );
  const counts = await firstRow(
    db,
    "SELECT (SELECT COUNT(*) FROM task31_telemetry_events) AS event_rows, (SELECT COUNT(*) FROM task31_telemetry_buckets) AS bucket_rows",
  );
  const cleanupMeta = await firstRow(
    db,
    "SELECT value FROM task31_metadata WHERE key = 'last_cleanup_at'",
  );

  return {
    observability_ready: true,
    schema_version: TASK31_SCHEMA_VERSION,
    build: TASK31_BUILD,
    window_hours: hours,
    probes,
    // Reuse the existing hour rollup. The public SLO fallback is 100 even without samples.
    samples_1h: {
      web_api: hourAgg.byDomain.get("web_api")?.samples ?? 0,
      finance_sync: hourAgg.byDomain.get("finance_sync")?.samples ?? 0,
    },
    overall_status: serviceHealth(probes, hourAgg.byDomain,
      incidents.some(({ status }) => status === "open" || status === "acknowledged")).overallStatus,
    slos_1h: computeSloSummary(hourAgg.byDomain),
    domains,
    finance_stages: winAgg.financeStages,
    finance_hint_queue: {
      pending: Number(hintPipelineCounts?.pending_hints || 0),
      ignored: Number(hintPipelineCounts?.ignored_hints || 0),
      confirmed: Number(hintPipelineCounts?.confirmed_hints || 0),
    },
    recent_errors: recentErrors.map((row) => ({
      ...row,
      meta: (() => {
        try { return JSON.parse(row.meta_json || "{}"); } catch { return {}; }
      })(),
    })),
    rules,
    incidents,
    retention: {
      events_days: 14,
      buckets_days: 30,
      last_cleanup_at: String(cleanupMeta?.value || ""),
      event_rows: Number(counts?.event_rows || 0),
      bucket_rows: Number(counts?.bucket_rows || 0),
    },
  };
}
