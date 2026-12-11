import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { Miniflare } from "miniflare";
import { onRequest } from "../functions/api/[[path]].js";
import { sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { task20DeviceDigest } from "../functions/_lib/task20-crypto.mjs";
import { cleanupExpiredClipboardItems } from "../functions/_lib/task36-clipboard-service.mjs";

const ROOT = process.cwd();
const MIGRATIONS_DIR = path.join(ROOT, "cloudflare", "migrations");
const PNG_1X1 = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89,
  0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54,
  0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01,
  0x0d, 0x0a, 0x2d, 0xb4,
  0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44,
  0xae, 0x42, 0x60, 0x82,
]);

async function loadMigrations(db) {
  const files = (await fs.readdir(MIGRATIONS_DIR))
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort();
  for (const file of files) {
    const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    await db.exec(sql.replace(/\r?\n/g, " "));
  }
}

async function apiReq(env, method, route, { token = "", body = null, rawBytes = null, headers = {} } = {}) {
  const reqHeaders = new Headers({
    Origin: "http://127.0.0.1:8788",
    ...headers,
  });
  if (token) reqHeaders.set("X-Session-Token", token);
  let requestBody = undefined;
  if (rawBytes !== null) {
    requestBody = rawBytes;
  } else if (body !== null) {
    reqHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }
  const req = new Request(`http://127.0.0.1:8788${route}`, { method, headers: reqHeaders, body: requestBody });
  const res = await onRequest({
    request: req,
    env,
    data: { requestId: `t36-${Date.now()}-${Math.random()}` },
    waitUntil: () => {},
  });
  const ct = res.headers.get("Content-Type") || "";
  if (ct.includes("application/json")) {
    const text = await res.text();
    return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null };
  }
  const buf = new Uint8Array(await res.arrayBuffer());
  return { status: res.status, headers: res.headers, bytes: buf };
}

async function sha256HexBytes(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('ok'); } };",
  d1Databases: { WYJ_DB: "wyj-t36-test" },
  r2Buckets: { WYJ_STORAGE: "wyj-t36-r2" },
});

try {
  const db = await mf.getD1Database("WYJ_DB");
  const r2 = await mf.getR2Bucket("WYJ_STORAGE");
  await loadMigrations(db);

  const env = {
    WYJ_DB: db,
    WYJ_STORAGE: r2,
    WYJ_ENVIRONMENT: "development",
    WYJ_TASK20_DEVICE_SESSION_SECRET: "t36-test-device-secret-0123456789abcdef0123456789",
    CLOUD_FOUNDATION_ENABLED: "true",
    CLOUD_READS_ENABLED: "true",
    CLOUD_WRITES_ENABLED: "true",
    TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
    TASK13_CLOUD_READS_ENABLED: "true",
    TASK20_ANDROID_APP_ENABLED: "true",
    TASK22_TRANSFER_READS_ENABLED: "true",
    TASK22_TRANSFER_WRITES_ENABLED: "true",
    TASK27_SECURITY_ENABLED: "true",
    TASK30_PRIVACY_ENABLED: "true",
    D1_RATE_LIMIT_ENABLED: "false",
  };

  const nowIso = new Date().toISOString();
  const futureIso = new Date(Date.now() + 7 * 86400_000).toISOString();
  const refreshFutureIso = new Date(Date.now() + 30 * 86400_000).toISOString();

  await db.prepare(
    `INSERT INTO task12_users (id, username, username_normalized, password_hash, password_scheme, password_iterations, role, registered_at, created_at, updated_at, source_updated_at)
     VALUES ('t36-user-a', 't36usera', 't36usera', 'h', 'pbkdf2_sha256', 310000, 'user', ?1, ?1, ?1, ?1),
            ('t36-user-b', 't36userb', 't36userb', 'h', 'pbkdf2_sha256', 310000, 'user', ?1, ?1, ?1, ?1)`,
  ).bind(nowIso).run();

  const webTokenA = "tok_t36_web_a_0123456789abcdef0123456789abcdef";
  const androidTokenA = "tok_t36_and_a_0123456789abcdef0123456789abcdef";
  const webTokenB = "tok_t36_web_b_0123456789abcdef0123456789abcdef";

  for (const s of [
    { user: "t36-user-a", tok: webTokenA, pub: "pub-web-a", kind: "web" },
    { user: "t36-user-a", tok: androidTokenA, pub: "pub-and-a", kind: "android_app" },
    { user: "t36-user-b", tok: webTokenB, pub: "pub-web-b", kind: "web" },
  ]) {
    const dig = await sessionStorageKey(s.tok);
    await db.prepare(
      `INSERT INTO task12_sessions (token_digest, public_id, user_id, client_kind, session_version, created_at, expires_at, last_seen_at)
       VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6, ?5)`,
    ).bind(dig, s.pub, s.user, s.kind, nowIso, futureIso).run();
  }
  const androidDig = await sessionStorageKey(androidTokenA);
  const devDig = await task20DeviceDigest("11111111-1111-4111-8111-111111111111");
  await db.prepare(
    `INSERT INTO task20_device_sessions (
       id, user_id, device_id_digest, refresh_token_digest, access_token_digest,
       session_version, rotation_counter, app_version, created_at, last_seen_at, access_expires_at, refresh_expires_at
     ) VALUES ('dev-and-a-0123456789', 't36-user-a', ?1, ?2, ?3, 1, 0, '1.3.45', ?4, ?4, ?5, ?6)`,
  ).bind(devDig, await sessionStorageKey("ref-and-a"), androidDig, nowIso, futureIso, refreshFutureIso).run();

  // 1. Unauthenticated rejected
  const unauth = await apiReq(env, "GET", "/api/clipboard/items");
  assert.equal(unauth.status, 401);

  // 2. Capabilities & device discovery
  const capsA = await apiReq(env, "GET", "/api/clipboard/capabilities", { token: webTokenA });
  assert.equal(capsA.status, 200);
  assert.equal(capsA.json.schema_ready, true);
  assert.equal(capsA.json.current_device.device_key, "web:pub-web-a");
  assert.equal(capsA.json.devices.length, 2);

  // 3. Create multiline Unicode text + distinct same-text copy + idempotent replay
  const multilineUnicode = "Line 1: Aeris 云剪贴板\nLine 2: 日本語テスト 🍣\nLine 3: Keep newlines";
  const create1 = await apiReq(env, "POST", "/api/clipboard/items", {
    token: webTokenA,
    headers: { "X-Idempotency-Key": "op-t36-text-0001" },
    body: {
      item_type: "auto",
      content_text: multilineUnicode,
      client_op_id: "op-t36-text-0001",
    },
  });
  assert.equal(create1.status, 201);
  assert.equal(create1.json.item.item_type, "text");
  assert.equal(create1.json.item.content_text, multilineUnicode);
  assert.equal(create1.json.item.sync_status, "synced_to_cloud");

  const storedCreate = db.prepare(
    "SELECT response_json FROM task33_idempotency_records WHERE scope = 'task36_clipboard_create' AND owner_key = ?1 AND idempotency_key = ?2",
  ).bind("t36-user-a", "op-t36-text-0001");
  const expectedReplayRef = { item: { id: create1.json.item.id }, deduplicated: false };
  assert.deepEqual(JSON.parse((await storedCreate.first()).response_json), expectedReplayRef);

  const legacyCreate = JSON.stringify(create1.json);
  await db.prepare(
    "UPDATE task33_idempotency_records SET response_json = ?1 WHERE scope = 'task36_clipboard_create' AND owner_key = 't36-user-a' AND idempotency_key = 'op-t36-text-0001'",
  ).bind(legacyCreate).run();
  await db.prepare(`
    INSERT INTO task33_idempotency_records
    SELECT 'task33-test-unrelated', owner_key, idempotency_key, payload_sha256, resource_id,
           status_code, response_json, created_at, updated_at
    FROM task33_idempotency_records
    WHERE scope = 'task36_clipboard_create' AND owner_key = 't36-user-a' AND idempotency_key = 'op-t36-text-0001'
  `).run();

  // Resume an active item using an existing, pre-migration idempotency row.
  const replayCreate = () => apiReq(env, "POST", "/api/clipboard/items", {
    token: webTokenA,
    headers: { "X-Idempotency-Key": "op-t36-text-0001" },
    body: {
      item_type: "auto",
      content_text: multilineUnicode,
      client_op_id: "op-t36-text-0001",
    },
  });
  const beforeMigration = await replayCreate();
  assert.equal(beforeMigration.status, 200);
  assert.equal(beforeMigration.json.item.content_text, multilineUnicode);

  const scrubMigration = await fs.readFile(path.join(MIGRATIONS_DIR, "0053_task36_minimize_idempotency_responses.sql"), "utf8");
  await db.exec(scrubMigration.replace(/\r?\n/g, " "));
  assert.deepEqual(JSON.parse((await storedCreate.first()).response_json), expectedReplayRef);
  const unrelatedReplay = await db.prepare(
    "SELECT response_json FROM task33_idempotency_records WHERE scope = 'task33-test-unrelated'",
  ).first();
  assert.equal(unrelatedReplay.response_json, legacyCreate);

  const replay1 = await replayCreate();
  assert.equal(replay1.status, 200);
  assert.equal(replay1.json.idempotent_replay, true);
  assert.equal(replay1.json.item.id, create1.json.item.id);
  assert.equal(replay1.json.item.content_text, multilineUnicode);

  const conflictingReplay = await apiReq(env, "POST", "/api/clipboard/items", {
    token: webTokenA,
    headers: { "X-Idempotency-Key": "op-t36-text-0001" },
    body: { item_type: "auto", content_text: "Synthetic conflict", client_op_id: "op-t36-text-0001" },
  });
  assert.equal(conflictingReplay.status, 409);
  assert.equal(conflictingReplay.json.code, "idempotency_conflict");

  // Explicit second user copy at a later time with different client_op_id is NOT merged
  const create2 = await apiReq(env, "POST", "/api/clipboard/items", {
    token: webTokenA,
    body: {
      item_type: "auto",
      content_text: multilineUnicode,
      client_op_id: "op-t36-text-0002",
    },
  });
  assert.equal(create2.status, 201);
  assert.notEqual(create2.json.item.id, create1.json.item.id);

  // 4. Link auto-detection & Android -> Web sync + honest receipt flow
  const linkCreate = await apiReq(env, "POST", "/api/clipboard/items", {
    token: androidTokenA,
    headers: { "User-Agent": "Aeris/1.3.45 thewyj-android/1.3.45" },
    body: {
      item_type: "auto",
      content_text: "https://thewyj.uk/tools?q=clipboard",
      client_op_id: "op-t36-link-0001",
      source_app: "Android Share",
    },
  });
  assert.equal(linkCreate.status, 201);
  assert.equal(linkCreate.json.item.item_type, "link");
  assert.equal(linkCreate.json.item.link_host, "thewyj.uk");
  assert.equal(linkCreate.json.item.source_platform, "android");
  assert.equal(linkCreate.json.item.sync_status, "synced_to_cloud");

  // Web acknowledges received -> delivered_to_device; then copied -> copied_on_target
  const ackRec = await apiReq(env, "POST", `/api/clipboard/items/${linkCreate.json.item.id}/receipt`, {
    token: webTokenA,
    body: { event: "received" },
  });
  assert.equal(ackRec.status, 200);
  let detailLink = await apiReq(env, "GET", `/api/clipboard/items/${linkCreate.json.item.id}`, { token: androidTokenA });
  assert.equal(detailLink.json.item.sync_status, "delivered_to_device");
  assert.equal(detailLink.json.item.delivered_device_count, 1);
  assert.equal(detailLink.json.item.copied_device_count, 0);
  const receivedAt = detailLink.json.item.receipts[0].received_at;

  const ackCopy = await apiReq(env, "POST", `/api/clipboard/items/${linkCreate.json.item.id}/receipt`, {
    token: webTokenA,
    body: { event: "copied" },
  });
  assert.equal(ackCopy.status, 200);
  detailLink = await apiReq(env, "GET", `/api/clipboard/items/${linkCreate.json.item.id}`, { token: androidTokenA });
  assert.equal(detailLink.json.item.sync_status, "copied_on_target");
  assert.equal(detailLink.json.item.copied_device_count, 1);
  assert.deepEqual(ackCopy.json.receipt, detailLink.json.item.receipts[0]);
  assert.equal(ackCopy.json.receipt.received_at, receivedAt);

  const foreignReceipt = await apiReq(env, "POST", `/api/clipboard/items/${linkCreate.json.item.id}/receipt`, {
    token: webTokenB,
    body: { event: "copied" },
  });
  assert.equal(foreignReceipt.status, 200);
  assert.equal(foreignReceipt.json.updated, 0);
  assert.equal(Object.hasOwn(foreignReceipt.json, "receipt"), false);

  // 5. Sensitive content blocking + masked storage + Task35 search exclusion
  const sensitiveBlocked = await apiReq(env, "POST", "/api/clipboard/items", {
    token: webTokenA,
    body: {
      content_text: "您的登录验证码是 482916，5 分钟内有效",
      client_op_id: "op-t36-sens-0001",
    },
  });
  assert.equal(sensitiveBlocked.status, 409);
  assert.equal(sensitiveBlocked.json.code, "clipboard_sensitive_confirmation_required");

  const sensitiveConfirmed = await apiReq(env, "POST", "/api/clipboard/items", {
    token: webTokenA,
    body: {
      content_text: "您的登录验证码是 482916，5 分钟内有效",
      client_op_id: "op-t36-sens-0001",
      confirm_sensitive: true,
    },
  });
  assert.equal(sensitiveConfirmed.status, 201);
  assert.equal(sensitiveConfirmed.json.item.is_sensitive, true);
  assert.equal(sensitiveConfirmed.json.item.content_masked, true);
  assert.equal(sensitiveConfirmed.json.item.content_text, "");

  const listA = await apiReq(env, "GET", "/api/clipboard/items?limit=20", { token: webTokenA });
  assert.equal(listA.status, 200);
  const sensInList = listA.json.items.find((i) => i.id === sensitiveConfirmed.json.item.id);
  assert.equal(sensInList.content_masked, true);
  assert.equal(sensInList.content_text, "");

  // Reveal only when explicitly requested
  const revealSens = await apiReq(env, "GET", `/api/clipboard/items/${sensitiveConfirmed.json.item.id}?reveal=1`, { token: webTokenA });
  assert.equal(revealSens.status, 200);
  assert.equal(revealSens.json.item.content_masked, false);
  assert.match(revealSens.json.item.content_text, /482916/);

  // Task35 search finds normal item, NEVER leaks sensitive item
  const searchNormal = await apiReq(env, "GET", "/api/search?type=clipboard&q=%E6%97%A5%E6%9C%AC%E8%AA%9E", { token: webTokenA });
  assert.equal(searchNormal.status, 200);
  assert.ok(searchNormal.json.results.some((r) => r.target?.clipboardId === create1.json.item.id));
  const searchSens = await apiReq(env, "GET", "/api/search?type=clipboard&q=482916", { token: webTokenA });
  assert.equal(searchSens.status, 200);
  assert.equal(searchSens.json.results.length, 0);

  // 6. Image upload, magic-byte validation, private Task28 R2 storage, and cross-account isolation
  const badMime = await apiReq(env, "POST", "/api/clipboard/images/init", {
    token: webTokenA,
    body: { file_name: "evil.svg", mime_type: "image/svg+xml", size_bytes: 120 },
  });
  assert.equal(badMime.status, 400);

  const imgInit = await apiReq(env, "POST", "/api/clipboard/images/init", {
    token: webTokenA,
    body: { file_name: "clip.png", mime_type: "image/png", size_bytes: PNG_1X1.byteLength },
  });
  assert.equal(imgInit.status, 201);
  const { session_id: imgSessionId, file_id: imgFileId, part_url: partUrlTemplate } = imgInit.json.upload;
  const partUrl = partUrlTemplate.replace("{part_number}", "1");
  const putPart = await apiReq(env, "PUT", partUrl, {
    token: webTokenA,
    rawBytes: PNG_1X1,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(PNG_1X1.byteLength),
      "X-Part-Sha256": await sha256HexBytes(PNG_1X1),
    },
  });
  assert.ok(putPart.status === 200 || putPart.status === 201);

  const imgComplete = await apiReq(env, "POST", `/api/clipboard/images/${imgFileId}/complete`, {
    token: webTokenA,
    body: {},
  });
  assert.equal(imgComplete.status, 200);

  const imgItem = await apiReq(env, "POST", "/api/clipboard/items", {
    token: webTokenA,
    body: {
      item_type: "image",
      attachment_file_id: imgFileId,
      image_width: 1,
      image_height: 1,
      client_op_id: "op-t36-img-0001",
    },
  });
  assert.equal(imgItem.status, 201);
  assert.equal(imgItem.json.item.item_type, "image");

  // Authorize & download by User A (Android token) works, User B denied
  const authImgAnd = await apiReq(env, "POST", `/api/clipboard/images/${imgFileId}/authorize`, {
    token: androidTokenA,
    body: {},
  });
  assert.equal(authImgAnd.status, 200);
  const dlImgAnd = await apiReq(env, "GET", authImgAnd.json.download.url, { token: androidTokenA });
  assert.equal(dlImgAnd.status, 200);
  assert.deepEqual(dlImgAnd.bytes, PNG_1X1);

  const crossAuthImg = await apiReq(env, "POST", `/api/clipboard/images/${imgFileId}/authorize`, {
    token: webTokenB,
    body: {},
  });
  assert.equal(crossAuthImg.status, 404);
  const crossItem = await apiReq(env, "GET", `/api/clipboard/items/${create1.json.item.id}`, { token: webTokenB });
  assert.equal(crossItem.status, 404);

  // 7. Favorite toggle & conflict resolution
  const fav = await apiReq(env, "POST", `/api/clipboard/items/${create1.json.item.id}/favorite`, {
    token: webTokenA,
    body: { favorite: true },
  });
  assert.equal(fav.status, 200);
  assert.equal(fav.json.item.is_favorite, true);

  const staleFav = await apiReq(env, "POST", `/api/clipboard/items/${create1.json.item.id}/favorite`, {
    token: webTokenA,
    body: { favorite: false, client_updated_at: "2020-01-01T00:00:00Z" },
  });
  assert.equal(staleFav.status, 200);
  assert.equal(staleFav.json.item.is_favorite, true);
  assert.equal(staleFav.json.conflict_resolved, "server_newer_preserved");

  // 8. Recall image item -> tombstone returned, R2 object deleted, stale retry blocked
  const cursorBeforeRecall = new Date(Date.now() - 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const recallImg = await apiReq(env, "POST", `/api/clipboard/items/${imgItem.json.item.id}/recall`, {
    token: webTokenA,
    body: {},
  });
  assert.equal(recallImg.status, 200);
  assert.equal(recallImg.json.item.state, "recalled");

  const r2Check = await r2.list({ prefix: "transfers/" });
  assert.equal(r2Check.objects.length, 0);

  const incSync = await apiReq(env, "GET", `/api/clipboard/items?since=${encodeURIComponent(cursorBeforeRecall)}`, { token: androidTokenA });
  assert.equal(incSync.status, 200);
  assert.ok(incSync.json.tombstones.some((t) => t.item_id === imgItem.json.item.id && t.reason === "recalled"));

  const staleRetry = await apiReq(env, "POST", "/api/clipboard/items", {
    token: webTokenA,
    body: { item_type: "text", content_text: "should not resurrect", client_op_id: "op-t36-img-0001" },
  });
  assert.equal(staleRetry.status, 409);
  assert.equal(staleRetry.json.code, "clipboard_already_deleted");

  // 9. Device permission disable blocks that device immediately
  const disableAnd = await apiReq(env, "POST", "/api/clipboard/devices/preferences", {
    token: webTokenA,
    body: { device_key: "android:dev-and-a-0123456789", sync_enabled: false },
  });
  assert.equal(disableAnd.status, 200);
  assert.equal(disableAnd.json.device.sync_enabled, false);

  const blockedAnd = await apiReq(env, "GET", "/api/clipboard/items", { token: androidTokenA });
  assert.equal(blockedAnd.status, 403);
  assert.equal(blockedAnd.json.code, "clipboard_device_disabled");

  // Re-enable Android device
  await apiReq(env, "POST", "/api/clipboard/devices/preferences", {
    token: webTokenA,
    body: { device_key: "android:dev-and-a-0123456789", sync_enabled: true },
  });

  // 10. Clear history keeps favorites by default
  const clearNonFav = await apiReq(env, "POST", "/api/clipboard/clear", {
    token: webTokenA,
    body: { include_favorites: false },
  });
  assert.equal(clearNonFav.status, 200);
  assert.ok(clearNonFav.json.cleared_count >= 2);
  const afterClear = await apiReq(env, "GET", "/api/clipboard/items", { token: webTokenA });
  assert.equal(afterClear.json.items.length, 1);
  assert.equal(afterClear.json.items[0].id, create1.json.item.id);

  // 11. Expiration cleanup
  await db.prepare("UPDATE task36_clipboard_items SET expires_at = '2020-01-01T00:00:00Z' WHERE id = ?1")
    .bind(create1.json.item.id).run();
  const cleanupRes = await cleanupExpiredClipboardItems(db, r2, { limit: 10 });
  assert.equal(cleanupRes.ok, true);
  assert.equal(cleanupRes.expired_cleaned, 1);
  const afterExpire = await apiReq(env, "GET", "/api/clipboard/items", { token: webTokenA });
  assert.equal(afterExpire.json.items.length, 0);
  const expiredReplay = await replayCreate();
  assert.equal(expiredReplay.status, 404);
  assert.equal(expiredReplay.json.code, "clipboard_item_not_found");
  assert.deepEqual(JSON.parse((await storedCreate.first()).response_json), expectedReplayRef);

  await db.prepare(
    "UPDATE task33_idempotency_records SET response_json = '{}' WHERE scope = 'task36_clipboard_create' AND owner_key = 't36-user-a' AND idempotency_key = 'op-t36-text-0001'",
  ).run();
  const erasedReplay = await replayCreate();
  assert.equal(erasedReplay.status, 404);
  assert.equal(erasedReplay.json.code, "clipboard_item_not_found");

  // Ensure sessionId was used cleanly
  assert.ok(imgSessionId);
  console.log("Task36 Cloud Clipboard backend D1/R2/API/Security tests PASS (11 groups).");
} finally {
  await mf.dispose();
}
