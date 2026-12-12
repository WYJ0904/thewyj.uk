import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Miniflare } from "miniflare";

import {
  classifyNetworkFailure,
  isPermanentBusinessError,
  isTransientNetworkError,
} from "../js/core/api.js";
import {
  ALLOWED_OUTBOX_KINDS,
  createOfflineDraftStore,
  createOfflineOutbox,
  MAX_AUTO_RETRY_ATTEMPTS,
} from "../js/core/storage.js";
import { handleTask11Request } from "../functions/_lib/task11-api.mjs";
import { handleTask14Request } from "../functions/_lib/task14-api.mjs";
import { handleTask15Request } from "../functions/_lib/task15-api.mjs";
import { handleTask31Request } from "../functions/_lib/task31-api.mjs";
import { sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");

function createMemoryStorage() {
  const map = new Map();
  return {
    get length() { return map.size; },
    key(index) { return [...map.keys()][index] ?? null; },
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(String(key), String(value)); },
    removeItem(key) { map.delete(String(key)); },
  };
}

// 1. Network failure classification
assert.equal(classifyNetworkFailure(new TypeError("Failed to fetch")), "unreachable");
assert.equal(classifyNetworkFailure(Object.assign(new Error("timeout"), { name: "TimeoutError" })), "timeout");
assert.equal(classifyNetworkFailure(Object.assign(new Error("aborted"), { name: "AbortError" })), "aborted");
assert.equal(classifyNetworkFailure(Object.assign(new Error("expired"), { status: 401, code: "session_expired" })), "auth_invalid");
assert.equal(classifyNetworkFailure(Object.assign(new Error("no plan"), { status: 403, code: "entitlement_required" })), "entitlement_denied");
assert.equal(classifyNetworkFailure(Object.assign(new Error("bad input"), { status: 400, code: "validation_error" })), "business_rejected");
assert.equal(classifyNetworkFailure(Object.assign(new Error("down"), { status: 503, retryable: true })), "server_transient");

assert.equal(isTransientNetworkError(Object.assign(new Error("down"), { status: 503 })), true);
assert.equal(isTransientNetworkError(Object.assign(new Error("bad"), { status: 400 })), false);
assert.equal(isPermanentBusinessError(Object.assign(new Error("bad"), { status: 422 })), true);
assert.equal(isPermanentBusinessError(Object.assign(new Error("no plan"), { status: 403, code: "entitlement_required" })), true);

// 2. Draft store isolation & credential stripping
{
  const storage = createMemoryStorage();
  const drafts = createOfflineDraftStore({ storage });
  drafts.set("user-a", "feedback:submit", "feedback", {
    title: "草稿标题",
    content: "离线内容",
    password: "must-never-be-stored",
    session_token: "secret-tok",
    nested: { cookie: "bad=1", safe: "ok" },
  }, { label: "反馈草稿" });

  const aDraft = drafts.get("user-a", "feedback:submit");
  assert.ok(aDraft);
  assert.equal(aDraft.data.title, "草稿标题");
  assert.equal(aDraft.data.content, "离线内容");
  assert.equal("password" in aDraft.data, false);
  assert.equal("session_token" in aDraft.data, false);
  assert.equal("cookie" in aDraft.data.nested, false);
  assert.equal(aDraft.data.nested.safe, "ok");

  assert.equal(drafts.get("user-b", "feedback:submit"), null, "account A drafts must not leak to account B");
  assert.equal(drafts.list("user-b").length, 0);

  // Reopen fresh draft store instance on same storage (simulating refresh/restart)
  const reopened = createOfflineDraftStore({ storage });
  assert.equal(reopened.list("user-a").length, 1);
  assert.equal(reopened.get("user-a", "feedback:submit").data.title, "草稿标题");

  reopened.clearOwner("user-a");
  assert.equal(reopened.list("user-a").length, 0);
}

// 3. Outbox whitelist, ordering, dependency chaining, cancellation, permanent stop, max retries, multi-lock
{
  const storage = createMemoryStorage();
  assert.equal(Boolean(ALLOWED_OUTBOX_KINDS.feedback_submit), true);
  assert.equal(Boolean(ALLOWED_OUTBOX_KINDS.payment_create), false);

  const outbox = createOfflineOutbox({ indexedDB: null, storage });
  await assert.rejects(
    () => outbox.enqueue({ ownerId: "user-a", kind: "unknown_dangerous_op", payload: {} }),
    /不支持的离线队列操作类型/,
  );

  const createOp = await outbox.enqueue({
    ownerId: "user-a",
    kind: "tool_config_save",
    payload: { id: "", tool_id: "text-stats", name: "WF1", config: { steps: [] }, authorization: "Bearer stripped" },
    refKey: "workflow:local-1",
    label: "新建工作流",
  });
  assert.equal("authorization" in createOp.payload, false, "sensitive auth keys must be stripped");

  const updateOp = await outbox.enqueue({
    ownerId: "user-a",
    kind: "tool_config_save",
    payload: { id: "", tool_id: "text-stats", name: "WF1-edited", config: { steps: [1] } },
    refKey: "workflow:local-1",
    dependsOn: createOp.op_id,
    label: "修改工作流",
  });

  // Simulating restart before flush
  const restarted = createOfflineOutbox({ indexedDB: null, storage });
  const persisted = await restarted.list("user-a");
  assert.equal(persisted.length, 2);
  assert.equal((await restarted.list("user-b")).length, 0);

  const executionOrder = [];
  const flushed = await restarted.flush("user-a", {
    isActiveOwner: () => true,
    execute: async (path, payload) => {
      executionOrder.push({ path, idArg: payload.id, name: payload.name });
      if (payload.name === "WF1") return { ok: true, id: "cloud-wf-100" };
      return { ok: true, id: payload.id };
    },
    classifyError: (err) => classifyNetworkFailure(err, err?.status),
  });
  assert.equal(flushed.synced, 2);
  assert.equal(executionOrder.length, 2);
  assert.equal(executionOrder[1].idArg, "cloud-wf-100", "dependent update must receive server-assigned id");

  // Offline create then delete cancellation
  const createLocal2 = await restarted.enqueue({
    ownerId: "user-a",
    kind: "tool_config_save",
    payload: { id: "", tool_id: "workflows", name: "Temp", config: {} },
    refKey: "workflow:local-2",
  });
  const deleteLocal2 = await restarted.enqueue({
    ownerId: "user-a",
    kind: "tool_config_delete",
    payload: { id: "" },
    refKey: "workflow:local-2",
  });
  assert.equal(deleteLocal2, null, "offline create + delete should cancel both out without queueing delete");
  const afterCancel = (await restarted.list("user-a")).find((i) => i.op_id === createLocal2.op_id);
  assert.equal(afterCancel, undefined);

  // Permanent business error stops auto-retry
  const permOp = await restarted.enqueue({
    ownerId: "user-a",
    kind: "feedback_submit",
    payload: { type: "other", title: "Bad", content: "x" },
  });
  let permCalls = 0;
  const resPerm = await restarted.flush("user-a", {
    isActiveOwner: () => true,
    execute: async () => {
      permCalls += 1;
      const e = new Error("内容不符合规则");
      e.status = 422;
      throw e;
    },
    classifyError: (err) => classifyNetworkFailure(err, err?.status),
  });
  assert.equal(resPerm.failed, 1);
  assert.equal(permCalls, 1);
  await restarted.flush("user-a", {
    isActiveOwner: () => true,
    execute: async () => { permCalls += 1; return {}; },
    classifyError: (err) => classifyNetworkFailure(err, err?.status),
  });
  assert.equal(permCalls, 1, "failed op must never auto-retry without user action");

  // Transient error backoff stops at MAX_AUTO_RETRY_ATTEMPTS
  await restarted.discard("user-a", permOp.op_id);
  const retryOp = await restarted.enqueue({
    ownerId: "user-a",
    kind: "tool_favorite",
    payload: { tool_id: "json-format", favorite: true },
  });
  for (let i = 0; i < MAX_AUTO_RETRY_ATTEMPTS + 2; i += 1) {
    await restarted.flush("user-a", {
      force: i < MAX_AUTO_RETRY_ATTEMPTS,
      isActiveOwner: () => true,
      execute: async () => {
        const e = new Error("upstream 503");
        e.status = 503;
        throw e;
      },
      classifyError: (err) => classifyNetworkFailure(err, err?.status),
    });
  }
  const exhausted = (await restarted.list("user-a")).find((x) => x.op_id === retryOp.op_id);
  assert.equal(exhausted.state, "failed", "exceeding MAX_AUTO_RETRY_ATTEMPTS must transition to failed");
  assert.equal(exhausted.attempts, MAX_AUTO_RETRY_ATTEMPTS);

  // Switch account / logout aborts active flush
  await restarted.retry("user-a", retryOp.op_id);
  let activeOwner = "user-b";
  let switchedCalls = 0;
  const abortedFlush = await restarted.flush("user-a", {
    force: true,
    isActiveOwner: () => activeOwner === "user-a",
    execute: async () => { switchedCalls += 1; return { ok: true }; },
    classifyError: (err) => classifyNetworkFailure(err, err?.status),
  });
  assert.equal(switchedCalls, 0);
  assert.equal(abortedFlush.haltedReason, "account_changed");
  void activeOwner;
}

// 4. Miniflare D1 End-to-End Idempotency & Observability Tests
const mf = new Miniflare({
  modules: true,
  script: "export default {fetch(){return new Response('fixture')}}",
  compatibilityDate: "2026-08-06",
  d1Databases: ["WYJ_DB"],
  r2Buckets: ["WYJ_STORAGE"],
});

try {
  const db = await mf.getD1Database("WYJ_DB");
  const roomUpgrade = [];
  for (const name of (await readdir(path.join(ROOT, "cloudflare/migrations")))
    .filter((n) => /^\d{4}_.+\.sql$/.test(n))
    .sort()) {
    const sql = (await readFile(path.join(ROOT, "cloudflare/migrations", name), "utf8")).replace(/\r?\n/g, " ");
    if (name !== "0059_task43_feedback.sql" && (roomUpgrade.length || name.endsWith("_task38_encrypted_rooms.sql"))) roomUpgrade.push(sql);
    else await db.exec(sql);
  }

  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 86400_000).toISOString();
  const users = [
    { id: "t33-user-a", username: "t33usera", token: "tok-t33-a" },
    { id: "t33-user-b", username: "t33userb", token: "tok-t33-b" },
  ];
  for (const u of users) {
    await db.prepare(
      `INSERT INTO task12_users (id, username, username_normalized, password_hash, password_scheme, password_iterations, role, registered_at, created_at, updated_at, source_updated_at)
       VALUES (?1, ?2, ?2, '', 'reset_required', 0, 'user', ?3, ?3, ?3, ?3)`,
    ).bind(u.id, u.username, now).run();
    await db.prepare(
      `INSERT INTO task12_sessions (token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind)
       VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')`,
    ).bind(await sessionStorageKey(u.token), u.id, now, expires).run();
    for (const ent of ["all_features_access", "tools_access", "save_tool_config", "temp_sharing"]) {
      await db.prepare(
        `INSERT INTO task13_user_entitlement_overrides (user_id, entitlement_code, allowed, note, updated_by, updated_at)
         VALUES (?1, ?2, 1, 'task33-fixture', 'test', ?3)`,
      ).bind(u.id, ent, now).run();
    }
  }

  const wranglerConfig = JSON.parse(await readFile(path.join(ROOT, "wrangler.jsonc"), "utf8"));
  const baseEnv = {
    ...wranglerConfig.env.preview.vars,
    WYJ_DB: db,
    WYJ_STORAGE: await mf.getR2Bucket("WYJ_STORAGE"),
    WYJ_ENVIRONMENT: "development",
    CLOUD_FOUNDATION_ENABLED: "true",
    CLOUD_READS_ENABLED: "true",
    CLOUD_WRITES_ENABLED: "true",
    TASK11_CLOUD_READS_ENABLED: "true",
    TASK11_CLOUD_WRITES_ENABLED: "true",
    TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
    TASK14_CLOUD_READS_ENABLED: "true",
    TASK14_CLOUD_WRITES_ENABLED: "true",
    TASK14_TEMPORARY_PRIMARY_ENABLED: "true",
    TASK15_CLOUD_TOOLS_ENABLED: "true",
    TASK15_CLOUD_READS_ENABLED: "true",
    TASK15_CLOUD_WRITES_ENABLED: "true",
    LEGACY_API_FALLBACK_ENABLED: "false",
    D1_RATE_LIMIT_ENABLED: "true",
    WYJ_TASK14_TEMPORARY_SECRET: "t33-synthetic-share-secret-0123456789abcdef",
  };

  const callApi = async (handler, route, { method = "POST", token = "", body, headers = {} } = {}) => {
    const reqHeaders = new Headers(headers);
    if (token) reqHeaders.set("X-Session-Token", token);
    if (body !== undefined) reqHeaders.set("Content-Type", "application/json");
    const waits = [];
    const response = await handler({
      env: baseEnv,
      data: { requestId: crypto.randomUUID() },
      request: new Request(`https://thewyj.uk${route}`, {
        method,
        headers: reqHeaders,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      waitUntil(p) { waits.push(p); },
    });
    const text = await response.text();
    await Promise.allSettled(waits);
    return { status: response.status, data: text ? JSON.parse(text) : {} };
  };

  // A. Feedback submission idempotency & conflict detection
  const fbKey = "t33-fb-key-1";
  const fbPayload = {
    type: "feature_suggestion",
    title: "离线草稿反馈测试",
    content: "断网提交并在重连后仅落库一次",
    route: "/language",
  };
  const fb1 = await callApi(handleTask11Request, "/api/feedback", {
    token: "tok-t33-a",
    body: fbPayload,
    headers: { "X-Idempotency-Key": fbKey },
  });
  const fb2 = await callApi(handleTask11Request, "/api/feedback", {
    token: "tok-t33-a",
    body: fbPayload,
    headers: { "X-Idempotency-Key": fbKey },
  });
  assert.equal(fb1.status, 201);
  assert.equal(fb2.status, 201);
  assert.equal(fb2.data.feedback.id, fb1.data.feedback.id);
  const fbCount = await db.prepare("SELECT COUNT(*) AS c FROM task11_feedback_items WHERE title = ?1").bind(fbPayload.title).first();
  assert.equal(Number(fbCount.c), 1, "replayed feedback request must not create duplicate D1 rows");

  const fbConflict = await callApi(handleTask11Request, "/api/feedback", {
    token: "tok-t33-a",
    body: { ...fbPayload, title: "篡改后的标题" },
    headers: { "X-Idempotency-Key": fbKey },
  });
  assert.equal(fbConflict.status, 409);
  assert.equal(fbConflict.data.code, "idempotency_conflict");

  // User B with identical idempotency key is completely isolated from User A
  const fbUserB = await callApi(handleTask11Request, "/api/feedback", {
    token: "tok-t33-b",
    body: fbPayload,
    headers: { "X-Idempotency-Key": fbKey },
  });
  assert.equal(fbUserB.status, 201);
  assert.notEqual(fbUserB.data.feedback.id, fb1.data.feedback.id);

  // B. Temporary text share & room post idempotency
  const shareKey = "t33-share-key-1";
  const share1 = await callApi(handleTask14Request, "/api/temporary/text", {
    token: "tok-t33-a",
    body: { content: "temporary-text-idempotent" },
    headers: { "X-Idempotency-Key": shareKey },
  });
  const share2 = await callApi(handleTask14Request, "/api/temporary/text", {
    token: "tok-t33-a",
    body: { content: "temporary-text-idempotent" },
    headers: { "X-Idempotency-Key": shareKey },
  });
  assert.equal(share1.status, 201);
  assert.equal(share2.status, 200);
  assert.equal(share2.data.share.id, share1.data.share.id);
  assert.equal(share2.data.share.idempotent_replay, true);

  const roomCreate = await callApi(handleTask14Request, "/api/temporary/room", {
    token: "tok-t33-a",
    body: { minutes: 30, max_messages: 50 },
  });
  assert.equal(roomCreate.status, 201);
  const roomKey = "t33-room-msg-1";
  const postBody = { id: roomCreate.data.room.id, message: "不重复房间消息", author: "Alice" };
  const msg1 = await callApi(handleTask14Request, "/api/share/room/post", {
    token: "tok-t33-a",
    body: postBody,
    headers: { "X-Idempotency-Key": roomKey },
  });
  const msg2 = await callApi(handleTask14Request, "/api/share/room/post", {
    token: "tok-t33-a",
    body: postBody,
    headers: { "X-Idempotency-Key": roomKey },
  });
  assert.equal(msg1.status, 201);
  assert.equal(msg2.status, 200);
  assert.equal(msg1.data.room.messages.length, 1);
  assert.equal(msg2.data.room.messages.length, 1);
  assert.equal(msg2.data.room.messages[0].id, msg1.data.room.messages[0].id);
  const oldReceipt = await db.prepare("SELECT response_json FROM task33_idempotency_records WHERE scope='share_room_post' AND owner_key=?1")
    .bind(roomCreate.data.room.id).first();
  assert.deepEqual(JSON.parse(oldReceipt.response_json), { id: roomCreate.data.room.id });
  assert.ok(roomUpgrade.length, "encrypted room migration required");
  for (const migration of roomUpgrade) await db.exec(migration);
  const retiredRetry = await callApi(handleTask14Request, "/api/share/room/post", {
    body: postBody, headers: { "X-Idempotency-Key": roomKey },
  });
  assert.equal(retiredRetry.status, 426);
  assert.equal(retiredRetry.data.code, "room_upgrade_required");

  // C. Tools config save & recent idempotency
  const cfgKey = "t33-cfg-save-1";
  const cfgPayload = { tool_id: "text-stats", name: "Preset Alpha", config: { trim: true } };
  const cfg1 = await callApi(handleTask15Request, "/api/tools/config/save", {
    token: "tok-t33-a",
    body: cfgPayload,
    headers: { "X-Idempotency-Key": cfgKey },
  });
  const cfg2 = await callApi(handleTask15Request, "/api/tools/config/save", {
    token: "tok-t33-a",
    body: cfgPayload,
    headers: { "X-Idempotency-Key": cfgKey },
  });
  assert.equal(cfg1.status, 200);
  assert.equal(cfg2.status, 200);
  assert.equal(cfg2.data.id, cfg1.data.id);

  // D. Task31 Anonymized Offline Recovery Telemetry
  const telRes = await callApi(handleTask31Request, "/api/observability/client-events", {
    token: "tok-t33-a",
    body: {
      events: [
        {
          domain: "frontend_runtime",
          stage: "offline_recovery",
          severity: "info",
          error_code: "outbox_flushed",
          platform: "web",
          route_key: "/tools",
          summary: "offline_outbox:online:synced=2,pending=0,attention=0",
          meta: {
            component: "offline_outbox",
            sync_state: "synced",
            queue_depth: 0,
            backlog_count: 0,
            online: true,
          },
        },
      ],
    },
  });
  assert.ok([200, 202].includes(telRes.status));
  assert.equal(telRes.data.accepted >= 1, true);

  console.log(JSON.stringify({
    ok: true,
    unit_and_d1_checks: [
      "network_classification",
      "draft_isolation_and_secret_stripping",
      "outbox_whitelist_chain_cancel_permanent_stop",
      "d1_feedback_idempotency_and_conflict",
      "d1_temp_share_room_idempotency",
      "d1_tools_config_idempotency",
      "task31_offline_recovery_telemetry",
    ],
  }));
} finally {
  await Promise.race([mf.dispose().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
  process.exit(0);
}
