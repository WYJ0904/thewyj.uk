import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { Miniflare } from "miniflare";

import { onRequest as apiOnRequest } from "../functions/api/[[path]].js";
import { handleTask31Request } from "../functions/_lib/task31-api.mjs";
import { sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { evaluateAlerts, maybeRunUnattendedMaintenance } from "../functions/_lib/task31-service.mjs";
import { __testing as retentionWorker } from "../cloudflare/task30-retention-worker.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");

const ENV_BASE = Object.freeze({
  CLOUD_FOUNDATION_ENABLED: "true",
  TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
  TASK13_CLOUD_READS_ENABLED: "true",
  TASK16_CLOUD_READS_ENABLED: "true",
  TASK16_CLOUD_WRITES_ENABLED: "true",
  TASK18_ADMIN_MESSAGES_ENABLED: "true",
  TASK25_FEATURE_FLAGS_ENABLED: "false",
  D1_RATE_LIMIT_ENABLED: "false",
  FINANCE_AI_ENABLED: "false",
  FINANCE_AI_KILL_SWITCH: "true",
  WYJ_ENVIRONMENT: "preview",
});

const USERS = Object.freeze({
  admin: { id: "t31-admin", username: "t31admin", role: "super_admin", token: "t31-admin-tok" },
  normal: { id: "t31-normal", username: "t31normal", role: "user", token: "t31-normal-tok" },
});

async function seedUsers(db) {
  const now = new Date().toISOString();
  const exp = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  for (const user of Object.values(USERS)) {
    await db.prepare(`
      INSERT INTO task12_users (
        id, username, username_normalized, password_hash, password_scheme,
        password_iterations, role, registered_at, created_at, updated_at, source_updated_at
      ) VALUES (?1, ?2, ?3, '', 'reset_required', 0, ?4, ?5, ?5, ?5, ?5)
    `).bind(user.id, user.username, user.username.toLowerCase(), user.role, now).run();
    await db.prepare(`
      INSERT INTO task12_sessions (
        token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind
      ) VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')
    `).bind(await sessionStorageKey(user.token), user.id, now, exp).run();
  }
}

async function applyAllMigrations(db) {
  const dir = path.join(ROOT, "cloudflare", "migrations");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = await readFile(path.join(dir, file), "utf8");
    const stripped = sql.replace(/^\s*--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    await db.exec(stripped.replace(/\r?\n/g, " "));
  }
}

async function callApi(env, route, { method = "GET", token = "", body = undefined, handler = handleTask31Request } = {}) {
  const headers = new Headers();
  if (token) headers.set("X-Session-Token", token);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  const bg = [];
  const context = {
    env: { ...ENV_BASE, ...env },
    data: { requestId: `req-${crypto.randomUUID()}` },
    waitUntil(promise) {
      bg.push(Promise.resolve(promise));
    },
    request: new Request(`https://thewyj.uk${route}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  };
  const response = await handler(context);
  if (bg.length > 0) await Promise.allSettled(bg);
  const payload = response ? await response.json().catch(() => null) : null;
  return { response, payload };
}

const runtime = await mkdtemp(path.join(os.tmpdir(), "wyj-task31-d1-"));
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
  const env = { WYJ_DB: db, WYJ_STORAGE: r2 };

  await applyAllMigrations(db);
  await seedUsers(db);

  // 1. Public observability summary works without auth and stays strictly sanitized
  {
    const { response, payload } = await callApi(env, "/api/observability/public");
    assert.equal(response.status, 200);
    assert.equal(payload.ok, true);
    assert.equal(payload.observability_ready, true);
    const byKey = Object.fromEntries(payload.components.map((c) => [c.key, c.status]));
    assert.equal(byKey.d1_storage, "operational");
    assert.equal(byKey.r2_storage, "operational");
    assert.equal(byKey.finance_ai, "paused");
    assert.equal("tables_present" in payload, false);
    assert.equal(JSON.stringify(payload).includes("t31-admin"), false);
    checksPassed += 1;
  }

  // 2. Strict Admin RBAC enforcement
  {
    const anon = await callApi(env, "/api/admin/observability/overview");
    assert.equal(anon.response.status, 401);
    const userRes = await callApi(env, "/api/admin/observability/overview", { token: USERS.normal.token });
    assert.equal(userRes.response.status, 403);
    const evalUser = await callApi(env, "/api/admin/observability/alerts/evaluate", {
      method: "POST",
      token: USERS.normal.token,
      body: {},
    });
    assert.equal(evalUser.response.status, 403);
    const adminRes = await callApi(env, "/api/admin/observability/overview", { token: USERS.admin.token });
    assert.equal(adminRes.response.status, 200);
    assert.equal(adminRes.payload.finance_stages.length, 7);
    checksPassed += 1;
  }

  // 3. Client telemetry ingestion + PII/secret redaction & allowlist validation
  {
    const bad = await callApi(env, "/api/observability/client-events", {
      method: "POST",
      body: { events: [{ domain: "invalid_domain", stage: "x" }] },
    });
    assert.equal(bad.response.status, 400);

    const { response, payload } = await callApi(env, "/api/observability/client-events", {
      method: "POST",
      token: USERS.normal.token,
      body: {
        events: [
          {
            domain: "finance_sync",
            stage: "notification_capture",
            severity: "info",
            error_code: "ok",
            platform: "android",
            app_version: "1.3.42",
          },
          {
            domain: "finance_sync",
            stage: "cloud_upload",
            severity: "error",
            error_code: "hint_upload_503",
            platform: "android",
            summary: "Failed upload Bearer secret_token_abc123 user@example.com 6222021234567890",
            meta: {
              retry_count: 2,
              body: "微信支付 ¥100 给张三",
              amount: 10000,
              cookie: "sid=xyz",
            },
          },
        ],
      },
    });
    assert.equal(response.status, 202);
    assert.equal(payload.accepted, 2);
    assert.equal(payload.events_recorded, 1);

    const stored = await db.prepare("SELECT * FROM task31_telemetry_events ORDER BY created_at DESC LIMIT 1").first();
    assert.equal(stored.error_code, "hint_upload_503");
    assert.equal(stored.summary.includes("secret_token_abc123"), false);
    assert.equal(stored.summary.includes("user@example.com"), false);
    assert.equal(stored.summary.includes("6222021234567890"), false);
    const meta = JSON.parse(stored.meta_json);
    assert.equal(meta.retry_count, 2);
    assert.equal("body" in meta, false);
    assert.equal("amount" in meta, false);
    assert.equal("cookie" in meta, false);
    checksPassed += 1;
  }

  // 4. Granular Finance stages & API instrumentation through functions/api/[[path]].js
  {
    await apiOnRequest({
      env: { ...ENV_BASE, ...env },
      data: { requestId: "req-inst-1" },
      waitUntil: (p) => p,
      request: new Request("https://thewyj.uk/api/does-not-exist", { method: "GET" }),
    });
    const stagesRes = await callApi(env, "/api/admin/observability/overview", { token: USERS.admin.token });
    const capture = stagesRes.payload.finance_stages.find((s) => s.stage === "notification_capture");
    const upload = stagesRes.payload.finance_stages.find((s) => s.stage === "cloud_upload");
    assert.equal(capture.samples, 1);
    assert.equal(upload.samples, 1);
    assert.equal(upload.errors, 1);
    assert.equal(stagesRes.payload.samples_1h.finance_sync, 2);
    assert.equal(stagesRes.payload.overall_status, "outage");
    checksPassed += 1;
  }

  // 5. Tiered alert evaluation -> dedup within cooldown -> admin-only notification -> recovery -> action
  {
    const now = new Date();
    // Seed 10 error samples on finance_sync/cloud_upload in current minute to trip finance_sync_failure_rate (>= 5%, >= 5 samples)
    for (let i = 0; i < 6; i += 1) {
      await callApi(env, "/api/observability/client-events", {
        method: "POST",
        body: {
          events: [{
            domain: "finance_sync",
            stage: "cloud_upload",
            severity: "error",
            error_code: "sync_timeout",
            platform: "android",
          }],
        },
      });
    }
    const eval1 = await callApi(env, "/api/admin/observability/alerts/evaluate", {
      method: "POST",
      token: USERS.admin.token,
      body: {},
    });
    assert.equal(eval1.response.status, 200);
    assert.ok(eval1.payload.evaluation.opened.some((o) => o.rule_key === "finance_sync_failure_rate"));

    // Verify admin inbox message was sent ONLY to admin, NOT normal user
    const msgRows = await db.prepare("SELECT * FROM admin_messages WHERE request_id = 'task31-alert'").all();
    assert.equal(msgRows.results.length, 1);
    const recRows = await db.prepare("SELECT user_id FROM admin_message_recipients WHERE message_id = ?1")
      .bind(msgRows.results[0].id).all();
    assert.deepEqual(recRows.results.map((r) => r.user_id), [USERS.admin.id]);

    // Second evaluation must deduplicate (0 new opened, 0 extra admin_messages!)
    const eval2 = await callApi(env, "/api/admin/observability/alerts/evaluate", {
      method: "POST",
      token: USERS.admin.token,
      body: {},
    });
    assert.equal(eval2.payload.evaluation.opened.length, 0);
    const msgCount2 = await db.prepare("SELECT COUNT(*) AS cnt FROM admin_messages WHERE request_id = 'task31-alert'").first();
    assert.equal(Number(msgCount2.cnt), 1);

    // Public status reflects active outage/degraded state and incident headline
    const pub = await callApi(env, "/api/observability/public");
    assert.equal(pub.payload.overall_status, "outage");
    assert.ok(pub.payload.active_incidents.length >= 1);

    // Acknowledge via admin action
    const inc = eval1.payload.evaluation.opened.find((o) => o.rule_key === "finance_sync_failure_rate");
    const ackRes = await callApi(env, "/api/admin/observability/alerts/action", {
      method: "POST",
      token: USERS.admin.token,
      body: { incident_id: inc.id, action: "acknowledge" },
    });
    assert.equal(ackRes.response.status, 200);
    assert.equal(ackRes.payload.incident.status, "acknowledged");

    // Advance evaluation clock by +65 minutes when window has no errors -> auto-recovery!
    const later = new Date(now.getTime() + 65 * 60 * 1000);
    const recEval = await evaluateAlerts({ ...ENV_BASE, ...env }, { now: later, triggerRecovery: true });
    assert.ok(recEval.resolved.some((r) => r.id === inc.id));
    const incAfter = await db.prepare("SELECT status FROM task31_alert_incidents WHERE id = ?1").bind(inc.id).first();
    assert.equal(incAfter.status, "resolved");
    const recMsgs = await db.prepare("SELECT title FROM admin_messages WHERE request_id = 'task31-alert' ORDER BY created_at ASC").all();
    assert.equal(recMsgs.results.length, 2);
    assert.ok(recMsgs.results[1].title.includes("[已恢复]"));
    checksPassed += 1;
  }

  // 6. Retention cleanup removes stale rows while retaining fresh rows
  {
    const staleIso = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString();
    const staleMin = staleIso.slice(0, 16) + ":00.000Z";
    await db.prepare(`
      INSERT INTO task31_telemetry_events (
        id, created_at, bucket_minute, domain, stage, severity, error_code,
        platform, route_key, http_status, latency_ms, request_id, app_version,
        summary, meta_json, account_digest
      ) VALUES ('t31-stale-ev', ?1, ?2, 'web_api', 'request', 'warn', 'stale_err', 'edge', '/api/old', 503, 10, 'r0', '', 'stale', '{}', '')
    `).bind(staleIso, staleMin).run();
    await db.prepare(`
      INSERT INTO task31_telemetry_buckets (
        bucket_key, bucket_minute, domain, stage, status, detail_code,
        sample_count, error_count, total_latency_ms, max_latency_ms, updated_at
      ) VALUES ('stale|key', ?1, 'web_api', 'request', 'error', 'stale_err', 1, 1, 10, 10, ?2)
    `).bind(staleMin, staleIso).run();

    const cleanRes = await callApi(env, "/api/admin/observability/retention/cleanup", {
      method: "POST",
      token: USERS.admin.token,
      body: { retention_days: 14, bucket_retention_days: 30 },
    });
    assert.equal(cleanRes.response.status, 200);
    assert.equal(cleanRes.payload.cleanup.events_deleted, 1);
    assert.equal(cleanRes.payload.cleanup.buckets_deleted, 1);
    checksPassed += 1;
  }

  // 7. Unattended alert evaluation & auto-recovery without manual admin evaluate + delegated task18 admin delivery
  {
    const nowIso = new Date().toISOString();
    await db.prepare(`
      INSERT INTO task12_users (
        id, username, username_normalized, password_hash, password_scheme,
        password_iterations, role, registered_at, created_at, updated_at, source_updated_at
      ) VALUES ('t31-delegated', 't31delegated', 't31delegated', '', 'reset_required', 0, 'user', ?1, ?1, ?1, ?1)
    `).bind(nowIso).run();
    await db.prepare(`
      INSERT INTO task18_admin_roles (user_id, role, granted_by_user_id, granted_by_username, granted_at, updated_at)
      VALUES ('t31-delegated', 'admin', ?1, 't31admin', ?2, ?2)
    `).bind(USERS.admin.id, nowIso).run();

    // Expire auto-eval lease to simulate fresh unattended tick
    await db.prepare("DELETE FROM task31_metadata WHERE key = 'last_auto_eval_at'").run();

    // Report 6 file_transfer error events in one client batch -> unattended waitUntil must open r2_storage_errors automatically
    const batchRes = await callApi(env, "/api/observability/client-events", {
      method: "POST",
      body: {
        events: Array.from({ length: 6 }, () => ({
          domain: "file_transfer",
          stage: "upload_part",
          severity: "error",
          error_code: "r2_put_timeout",
          platform: "web",
        })),
      },
    });
    assert.equal(batchRes.response.status, 202);

    const openR2 = await db.prepare(
      "SELECT * FROM task31_alert_incidents WHERE rule_key = 'r2_storage_errors' AND status = 'open' ORDER BY opened_at DESC LIMIT 1",
    ).first();
    assert.ok(openR2, "unattended evaluation should open r2_storage_errors without manual /alerts/evaluate call");
    assert.ok(openR2.notified_message_id);

    const recIds = await db.prepare(
      "SELECT user_id FROM admin_message_recipients WHERE message_id = ?1 ORDER BY user_id ASC",
    ).bind(openR2.notified_message_id).all();
    assert.deepEqual(recIds.results.map((r) => r.user_id), ["t31-admin", "t31-delegated"]);

    // Advance clock +90m and drive unattended maintenance cleanly -> auto-recovery resolves incident
    const future = new Date(Date.now() + 90 * 60 * 1000);
    const maint = await maybeRunUnattendedMaintenance({ ...ENV_BASE, ...env }, { now: future, evalIntervalSeconds: 60 });
    assert.equal(maint.evaluated, true);
    const resolvedR2 = await db.prepare("SELECT status, recovery_message_id FROM task31_alert_incidents WHERE id = ?1")
      .bind(openR2.id).first();
    assert.equal(resolvedR2.status, "resolved");
    assert.ok(resolvedR2.recovery_message_id);
    checksPassed += 1;
  }

  // 8. Cron worker fallback executes Task31 unattended maintenance even with zero HTTP traffic
  {
    const staleBucket = new Date(Date.now() - 2 * 60 * 1000).toISOString().slice(0, 16) + ":00.000Z";
    const nowIso = new Date().toISOString();
    // Seed 6 web_api 5xx bucket errors directly (zero HTTP requests / client-events) and clear auto-eval lease
    await db.prepare(`
      INSERT INTO task31_telemetry_buckets (
        bucket_key, bucket_minute, domain, stage, status, detail_code,
        sample_count, error_count, total_latency_ms, max_latency_ms, updated_at
      ) VALUES ('cron|api5xx', ?1, 'web_api', 'request', 'error', 'http_500', 6, 6, 600, 120, ?2)
    `).bind(staleBucket, nowIso).run();
    await db.prepare("DELETE FROM task31_metadata WHERE key = 'last_auto_eval_at'").run();

    const cronRes = await retentionWorker.runRetention({ ...ENV_BASE, ...env });
    assert.equal(cronRes.ok, true, JSON.stringify(cronRes));
    assert.equal(cronRes.observability.evaluated, true);
    const apiAlert = await db.prepare(
      "SELECT status FROM task31_alert_incidents WHERE rule_key = 'api_5xx_rate_high' AND status = 'open'",
    ).first();
    assert.ok(apiAlert, "Cron worker must evaluate & open alert even when HTTP traffic is zero");
    checksPassed += 1;
  }

  console.log(`Task 31 Observability Miniflare/D1 checks passed: ${checksPassed}`);
} finally {
  await mf.dispose();
  await rm(runtime, { recursive: true, force: true });
}
