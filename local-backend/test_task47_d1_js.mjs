import assert from "node:assert/strict";
import { mock } from "node:test";
import fs from "node:fs/promises";
import path from "node:path";
import { Miniflare } from "miniflare";
import { onRequest } from "../functions/api/[[path]].js";
import { hashSecret, PASSWORD_HASH_ITERATIONS, sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { webDownloadSessionCookie } from "../functions/_lib/task20-model.mjs";
import { consentStatement } from "../functions/_lib/task27-policy.mjs";
import { runPrivacyRetentionCleanup, executeAccountClosureSteps } from "../functions/_lib/task30-privacy-service.mjs";
import { PUBLIC_TOOL_CATALOG_BASE, serializePublicTool } from "../functions/_lib/task47-tools-catalog.mjs";

const ROOT = process.cwd();
const MIGRATIONS_DIR = path.join(ROOT, "cloudflare", "migrations");

async function loadMigrations(db) {
  const files = (await fs.readdir(MIGRATIONS_DIR))
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort();
  for (const file of files) {
    const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    await db.exec(sql.replace(/\r?\n/g, " "));
  }
}

async function callApi(env, method, route, { sessionToken = "", cookie = "", bearer = "", body = null, headers = {} } = {}) {
  const reqHeaders = new Headers({
    Origin: "http://127.0.0.1:8788",
    ...headers,
  });
  if (sessionToken) reqHeaders.set("X-Session-Token", sessionToken);
  if (cookie) reqHeaders.set("Cookie", cookie);
  if (bearer) reqHeaders.set("Authorization", `Bearer ${bearer}`);
  let requestBody;
  if (body !== null) {
    reqHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }
  const req = new Request(`http://127.0.0.1:8788${route}`, { method, headers: reqHeaders, body: requestBody });
  const tasks = [];
  const res = await onRequest({
    request: req,
    env,
    data: { requestId: `t47-${Date.now()}-${Math.random().toString(16).slice(2, 8)}` },
    waitUntil: (p) => tasks.push(p),
  });
  await Promise.all(tasks);
  const text = await res.text();
  return {
    status: res.status,
    headers: res.headers,
    text,
    json: text ? JSON.parse(text) : null,
  };
}

// 1. Verify catalog parity between js/tools/catalog.js and functions/_lib/task47-tools-catalog.mjs
{
  const { CATALOG_TOOLS } = await import("../js/tools/catalog.js");
  assert.equal(PUBLIC_TOOL_CATALOG_BASE.length, CATALOG_TOOLS.length, "tool catalog count mismatch");
  for (let i = 0; i < CATALOG_TOOLS.length; i += 1) {
    const uiTool = CATALOG_TOOLS[i];
    const apiTool = serializePublicTool(PUBLIC_TOOL_CATALOG_BASE[i], "zh-CN");
    assert.equal(apiTool.id, uiTool.id);
    assert.equal(apiTool.category, uiTool.category);
    assert.equal(apiTool.name, uiTool.name);
    assert.equal(apiTool.description, uiTool.description);
  }
  assert.equal(PUBLIC_TOOL_CATALOG_BASE.some((t) => t.id === "temporary-file"), false, "retired tool must stay excluded");
}

// 2. Verify static OpenAPI doc parity
const staticOpenApi = JSON.parse(await fs.readFile(path.join(ROOT, "docs", "task47-openapi.json"), "utf8"));
assert.equal(staticOpenApi.openapi, "3.1.0");
assert.ok(staticOpenApi.paths["/api/v1/tools"]);
assert.ok(staticOpenApi.paths["/api/v1/favorites"]);
assert.deepEqual(
  Object.keys(staticOpenApi.components.schemas.FavoriteEntry.properties).sort(),
  ["pinned", "tool_id"],
);
assert.deepEqual(
  staticOpenApi.components.schemas.FavoriteEntry.required.slice().sort(),
  ["pinned", "tool_id"],
);
assert.equal(staticOpenApi.components.schemas.FavoriteEntry.additionalProperties, false);

const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('ok'); } };",
  d1Databases: { WYJ_DB: "wyj-t47-test" },
  r2Buckets: { WYJ_STORAGE: "wyj-t47-r2" },
});

try {
  const db = await mf.getD1Database("WYJ_DB");
  const r2 = await mf.getR2Bucket("WYJ_STORAGE");
  await loadMigrations(db);

  const config = JSON.parse(await fs.readFile(path.join(ROOT, "wrangler.jsonc"), "utf8"));
  const baseEnv = {
    ...config.vars,
    WYJ_ENVIRONMENT: "preview",
    WYJ_DB: db,
    WYJ_STORAGE: r2,
    WYJ_TASK12_PASSWORD_PEPPER: "task47-test-pepper-0123456789abcdef",
    WYJ_TASK14_TEMPORARY_SECRET: "task47-temp-secret-0123456789abcdef",
    WYJ_TASK20_DEVICE_SESSION_SECRET: "task47-device-secret-0123456789abcdef",
    TASK47_DEVELOPER_API_ENABLED: "true",
    TASK47_API_ACCOUNT_RATE_LIMIT: "6",
    TASK47_API_TOKEN_RATE_LIMIT: "4",
    TASK47_API_RATE_WINDOW_SECONDS: "60",
    TASK47_API_ACCOUNT_DAILY_QUOTA: "50",
    TASK47_API_TOKEN_DAILY_QUOTA: "40",
    D1_RATE_LIMIT_ENABLED: "true",
    WORKERS_AI_ENABLED: "false",
    EMAIL_SENDING_ENABLED: "false",
  };

  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const expiresAt = new Date(Date.now() + 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const password = "Task47!Passw0rd#99";
  const pwHash = await hashSecret(password, baseEnv.WYJ_TASK12_PASSWORD_PEPPER);

  async function seedUser(id, username, withToolsAccess) {
    await db.prepare(
      `INSERT INTO task12_users (
        id, username, username_normalized, password_hash, password_scheme, password_iterations,
        role, registered_at, created_at, updated_at, source_updated_at
      ) VALUES (?1, ?2, ?3, ?4, 'pbkdf2_sha256', ?5, 'user', ?6, ?6, ?6, ?6)`,
    ).bind(id, username, username.toLowerCase(), pwHash, PASSWORD_HASH_ITERATIONS, now).run();
    await consentStatement(db, id, "task47-test").run();
    const sessionToken = `sess_${id}_${"a".repeat(32)}`.slice(0, 43);
    const digest = await sessionStorageKey(sessionToken);
    await db.prepare(
      `INSERT INTO task12_sessions (token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind)
       VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')`,
    ).bind(digest, id, now, expiresAt).run();
    if (withToolsAccess) {
      await db.prepare(
        `INSERT INTO task13_user_entitlement_overrides (user_id, entitlement_code, allowed, note, updated_by, updated_at)
         VALUES (?1, 'tools_access', 1, 'task47-test', 'test', ?2)`,
      ).bind(id, now).run();
    }
    return sessionToken;
  }

  const aliceSession = await seedUser("u_alice", "alice47", true);
  const bobSession = await seedUser("u_bob", "bob47", false);

  // Seed distinct favorites and sensitive non-exposed records for Alice and Bob
  await db.prepare(
    `INSERT INTO task15_tool_favorites (user_id, tool_id, pinned, created_at, updated_at, source, source_ref)
     VALUES ('u_alice', 'json-format', 1, ?1, ?1, 'cloud', 'internal-ref-alice'),
            ('u_alice', 'temporary-file', 0, ?1, ?1, 'cloud', 'retired-ref'),
            ('u_bob', 'text-diff', 1, ?1, ?1, 'cloud', 'internal-ref-bob')`,
  ).bind(now).run();
  await db.prepare(
    `INSERT INTO task15_saved_tool_configs (id, user_id, tool_id, name, config_json, created_at, updated_at, source, source_ref)
     VALUES ('cfg_alice_1', 'u_alice', 'text-watermark', 'SecretWatermark', '{"text":"PRIVATE_ALICE_TEXT"}', ?1, ?1, 'cloud', '')`,
  ).bind(now).run();

  // Test synthetic sandbox never reads real favorites
  const sandboxTools = await callApi(baseEnv, "GET", "/api/developer/sandbox?endpoint=tools&lang=en", { sessionToken: aliceSession });
  assert.equal(sandboxTools.status, 200);
  assert.equal(sandboxTools.json.synthetic_only, true);
  assert.equal(sandboxTools.json.tools[0].id, "json-format");

  const sandboxFavs = await callApi(baseEnv, "GET", "/api/developer/sandbox?endpoint=favorites&lang=ja", { sessionToken: bobSession });
  assert.equal(sandboxFavs.status, 200);
  assert.equal(sandboxFavs.json.synthetic_only, true);
  assert.equal(sandboxFavs.json.favorites.length, 2);
  for (const entry of sandboxFavs.json.favorites) {
    assert.deepEqual(Object.keys(entry).sort(), ["pinned", "tool_id"]);
  }
  assert.ok(!sandboxFavs.text.includes("PRIVATE_ALICE_TEXT"));

  // OpenAPI endpoint works publicly without auth and matches docs/task47-openapi.json
  const openApiRes = await callApi(baseEnv, "GET", "/api/v1/openapi.json");
  assert.equal(openApiRes.status, 200);
  assert.equal(openApiRes.json.openapi, "3.1.0");
  assert.equal(openApiRes.headers.get("X-API-Version"), "1");
  assert.deepEqual(
    { ...openApiRes.json, servers: staticOpenApi.servers },
    staticOpenApi,
  );

  // Portal rejects Bearer token (must use in-app session!)
  const createToolsToken = await callApi(baseEnv, "POST", "/api/developer/tokens", {
    sessionToken: aliceSession,
    body: { name: "Alice Tools Only", scopes: ["tools:read"], expires_in_days: 30 },
  });
  assert.equal(createToolsToken.status, 201);
  assert.equal(createToolsToken.json.display_once, true);
  const aliceToolsPat = createToolsToken.json.plaintext_token;
  assert.match(aliceToolsPat, /^aeris_pat_[A-Za-z0-9_-]{32,}$/);

  const bearerToPortal = await callApi(baseEnv, "GET", "/api/developer/overview", { bearer: aliceToolsPat });
  assert.equal(bearerToPortal.status, 401);

  // Verify DB does NOT store plaintext token
  const dbTokenRow = await db.prepare("SELECT token_hash, token_prefix FROM task47_api_tokens WHERE id = ?1")
    .bind(createToolsToken.json.token.id).first();
  assert.ok(dbTokenRow.token_hash.startsWith("sha256$"));
  assert.notEqual(dbTokenRow.token_hash, aliceToolsPat);
  assert.ok(!dbTokenRow.token_prefix.includes(aliceToolsPat));

  // Overview never exposes plaintext or token_hash
  const overview1 = await callApi(baseEnv, "GET", "/api/developer/overview", { sessionToken: aliceSession });
  assert.equal(overview1.status, 200);
  assert.ok(!overview1.text.includes(aliceToolsPat));
  assert.ok(!overview1.text.includes("token_hash"));

  // Create second token for Alice with both scopes
  const createFullToken = await callApi(baseEnv, "POST", "/api/developer/tokens", {
    sessionToken: aliceSession,
    body: { name: "Alice Full Read", scopes: ["tools:read", "favorites:read"], expires_in_days: 7 },
  });
  assert.equal(createFullToken.status, 201);
  const aliceFullPat = createFullToken.json.plaintext_token;

  // Missing / Cookie / Query param / Malformed token rejections
  assert.equal((await callApi(baseEnv, "GET", "/api/v1/tools")).json.code, "bearer_token_required");
  const cookieHeader = webDownloadSessionCookie({ url: "http://127.0.0.1:8788/api/v1/tools" }, aliceSession).split(";")[0];
  const cookieOnly = await callApi(baseEnv, "GET", "/api/v1/tools", { cookie: cookieHeader });
  assert.equal(cookieOnly.status, 401);
  assert.equal(cookieOnly.json.code, "cookie_auth_not_accepted");

  const queryToken = await callApi(baseEnv, "GET", `/api/v1/tools?token=${aliceFullPat}`);
  assert.equal(queryToken.status, 400);
  assert.equal(queryToken.json.code, "query_token_forbidden");

  const badBearer = await callApi(baseEnv, "GET", "/api/v1/tools", { bearer: "aeris_pat_invalid_00000000000000000000000000" });
  assert.equal(badBearer.status, 401);
  assert.equal(badBearer.json.code, "api_token_invalid");

  // Version compatibility header checks
  const badVersion = await callApi(baseEnv, "GET", "/api/v1/tools", {
    bearer: aliceToolsPat,
    headers: { "X-Aeris-API-Version": "2" },
  });
  assert.equal(badVersion.status, 400);
  assert.equal(badVersion.json.code, "unsupported_api_version");

  // Non-GET/HEAD method rejected
  const postV1 = await callApi(baseEnv, "POST", "/api/v1/tools", { bearer: aliceToolsPat, body: {} });
  assert.equal(postV1.status, 405);

  // Valid tools read + whitelist + language check
  const toolsEn = await callApi(baseEnv, "GET", "/api/v1/tools?lang=en&category=text&q=json&limit=5", { bearer: aliceToolsPat });
  assert.equal(toolsEn.status, 200);
  assert.equal(toolsEn.headers.get("X-API-Version"), "1");
  assert.equal(toolsEn.json.lang, "en");
  assert.ok(toolsEn.json.tools.length >= 1);
  assert.deepEqual(Object.keys(toolsEn.json.tools[0]).sort(), [
    "category", "category_name", "description", "execution_mode", "id", "name", "web_path",
  ]);

  // Scope mismatch: aliceToolsPat lacks favorites:read
  const scopeDenied = await callApi(baseEnv, "GET", "/api/v1/favorites", { bearer: aliceToolsPat });
  assert.equal(scopeDenied.status, 403);
  assert.equal(scopeDenied.json.code, "api_scope_denied");

  // Valid favorites read for Alice (excludes retired 'temporary-file', strictly tool_id + pinned only)
  await db.prepare(
    `INSERT INTO task15_tool_favorites (user_id, tool_id, pinned, created_at, updated_at, source, source_ref)
     VALUES ('u_alice', 'base64', 0, '2026-12-11T00:00:00Z', '2026-12-11T00:00:00Z', 'cloud', 'internal-ref-alice-2')`,
  ).run();
  const favAlice = await callApi(baseEnv, "GET", "/api/v1/favorites?lang=ja", { bearer: aliceFullPat });
  assert.equal(favAlice.status, 200);
  assert.equal(favAlice.json.lang, "ja");
  assert.equal(favAlice.json.total, 2);
  assert.deepEqual(favAlice.json.favorites, [
    { tool_id: "json-format", pinned: true },
    { tool_id: "base64", pinned: false },
  ]);
  for (const entry of favAlice.json.favorites) {
    assert.deepEqual(Object.keys(entry).sort(), ["pinned", "tool_id"]);
  }
  const favAlicePinned = await callApi(baseEnv, "GET", "/api/v1/favorites?lang=en&pinned_only=true", { bearer: aliceFullPat });
  assert.equal(favAlicePinned.status, 200);
  assert.equal(favAlicePinned.json.total, 1);
  assert.deepEqual(favAlicePinned.json.favorites, [{ tool_id: "json-format", pinned: true }]);
  assert.ok(!favAlice.text.includes("u_alice"));
  assert.ok(!favAlice.text.includes("internal-ref-alice"));
  assert.ok(!favAlice.text.includes("PRIVATE_ALICE_TEXT"));
  assert.ok(!favAlice.text.includes("text-diff"));
  assert.ok(!favAlice.text.includes("tool_name"));
  assert.ok(!favAlice.text.includes("favorited_at"));
  assert.ok(!favAlice.text.includes("updated_at"));

  // Account isolation & entitlement enforcement for Bob
  const bobTokenRes = await callApi(baseEnv, "POST", "/api/developer/tokens", {
    sessionToken: bobSession,
    body: { name: "Bob Read", scopes: ["tools:read", "favorites:read"], expires_in_days: 30 },
  });
  assert.equal(bobTokenRes.status, 201);
  const bobPat = bobTokenRes.json.plaintext_token;

  // Bob cannot revoke Alice's token
  const crossRevoke = await callApi(baseEnv, "POST", "/api/developer/tokens/revoke", {
    sessionToken: bobSession,
    body: { id: createFullToken.json.token.id },
  });
  assert.equal(crossRevoke.status, 404);

  // Bob lacks tools_access -> favorites:read denied with 403 membership_required, tools:read allowed
  assert.equal((await callApi(baseEnv, "GET", "/api/v1/tools?limit=2", { bearer: bobPat })).status, 200);
  const bobFavDenied = await callApi(baseEnv, "GET", "/api/v1/favorites", { bearer: bobPat });
  assert.equal(bobFavDenied.status, 403);
  assert.equal(bobFavDenied.json.code, "membership_required");

  // Grant Bob tools_access -> Bob sees only Bob's favorite ('text-diff')
  await db.prepare(
    `INSERT INTO task13_user_entitlement_overrides (user_id, entitlement_code, allowed, note, updated_by, updated_at)
     VALUES ('u_bob', 'tools_access', 1, 'grant', 'test', ?1)`,
  ).bind(now).run();
  const bobFavAllowed = await callApi(baseEnv, "GET", "/api/v1/favorites?lang=en", { bearer: bobPat });
  assert.equal(bobFavAllowed.status, 200);
  assert.equal(bobFavAllowed.json.total, 1);
  assert.deepEqual(bobFavAllowed.json.favorites, [{ tool_id: "text-diff", pinned: true }]);
  assert.deepEqual(Object.keys(bobFavAllowed.json.favorites[0]).sort(), ["pinned", "tool_id"]);

  // Concurrency / shared account cap test:
  // Alice already used:
  //  - aliceToolsPat: toolsEn (1) + scopeDenied (didn't hit rate limit)
  //  - aliceFullPat: favAlice (1)
  // Account rate limit = 6, Token rate limit = 4.
  // Use one real D1 bucket even when the runner crosses a wall-clock minute.
  // Freeze Date only. Real requests, D1, deadlines and quota checks still run.
  const windowMs = Number(baseEnv.TASK47_API_RATE_WINDOW_SECONDS) * 1000;
  const nextWindow = (Math.floor(Date.now() / windowMs) + 1) * windowMs;
  mock.timers.enable({ apis: ["Date"], now: nextWindow - 1 });
  await db.prepare("DELETE FROM cloud_rate_limit_windows").run();
  // Token 1 makes 3 requests (within token cap 4, account total = 3)
  for (let i = 0; i < 3; i += 1) {
    assert.equal((await callApi(baseEnv, "GET", "/api/v1/tools?limit=1", { bearer: aliceToolsPat })).status, 200);
  }
  // Token 2 makes 3 requests (within token cap 4, account total reaches 6)
  for (let i = 0; i < 3; i += 1) {
    assert.equal((await callApi(baseEnv, "GET", "/api/v1/tools?limit=1", { bearer: aliceFullPat })).status, 200);
  }
  // Token 2's 4th request is within token cap (4) but exceeds ACCOUNT cap (6) -> 429 api_account_rate_limited!
  const accountRateLimited = await callApi(baseEnv, "GET", "/api/v1/tools?limit=1", { bearer: aliceFullPat });
  assert.equal(accountRateLimited.status, 429);
  assert.equal(accountRateLimited.json.code, "api_account_rate_limited");
  assert.equal(accountRateLimited.json.retryable, true);
  assert.ok(Number(accountRateLimited.headers.get("Retry-After")) >= 1);

  // The same token must be admitted again at the next fixed window boundary.
  mock.timers.tick(1);
  assert.equal((await callApi(baseEnv, "GET", "/api/v1/tools?limit=1", { bearer: aliceFullPat })).status, 200);

  // Per-token rate limit test (reset windows and give higher account cap)
  await db.prepare("DELETE FROM cloud_rate_limit_windows").run();
  const tokenCapEnv = { ...baseEnv, TASK47_API_ACCOUNT_RATE_LIMIT: "20", TASK47_API_TOKEN_RATE_LIMIT: "2" };
  assert.equal((await callApi(tokenCapEnv, "GET", "/api/v1/tools?limit=1", { bearer: bobPat })).status, 200);
  assert.equal((await callApi(tokenCapEnv, "GET", "/api/v1/tools?limit=1", { bearer: bobPat })).status, 200);
  const tokenRateLimited = await callApi(tokenCapEnv, "GET", "/api/v1/tools?limit=1", { bearer: bobPat });
  assert.equal(tokenRateLimited.status, 429);
  assert.equal(tokenRateLimited.json.code, "api_token_rate_limited");

  // Account daily quota test (low daily quota = 2 across two tokens)
  await db.prepare("DELETE FROM cloud_rate_limit_windows").run();
  await db.prepare("DELETE FROM task47_api_usage_daily WHERE user_id = 'u_bob'").run();
  await db.prepare("DELETE FROM task47_api_token_usage_daily WHERE user_id = 'u_bob'").run();
  const bobToken2 = (await callApi(baseEnv, "POST", "/api/developer/tokens", {
    sessionToken: bobSession,
    body: { name: "Bob Second", scopes: ["tools:read"], expires_in_days: 30 },
  })).json.plaintext_token;
  const dailyQuotaEnv = { ...baseEnv, TASK47_API_ACCOUNT_DAILY_QUOTA: "2", TASK47_API_TOKEN_DAILY_QUOTA: "5" };
  assert.equal((await callApi(dailyQuotaEnv, "GET", "/api/v1/tools?limit=1", { bearer: bobPat })).status, 200);
  assert.equal((await callApi(dailyQuotaEnv, "GET", "/api/v1/tools?limit=1", { bearer: bobToken2 })).status, 200);
  const quotaExceeded = await callApi(dailyQuotaEnv, "GET", "/api/v1/tools?limit=1", { bearer: bobToken2 });
  assert.equal(quotaExceeded.status, 429);
  assert.equal(quotaExceeded.json.code, "api_account_quota_exceeded");
  assert.ok(Number(quotaExceeded.headers.get("Retry-After")) >= 1);

  mock.timers.reset();

  // Revocation takes effect immediately
  await db.prepare("DELETE FROM cloud_rate_limit_windows").run();
  const revokeRes = await callApi(baseEnv, "POST", "/api/developer/tokens/revoke", {
    sessionToken: aliceSession,
    body: { id: createToolsToken.json.token.id },
  });
  assert.equal(revokeRes.status, 200);
  assert.equal(revokeRes.json.token.status, "revoked");
  const afterRevoke = await callApi(baseEnv, "GET", "/api/v1/tools", { bearer: aliceToolsPat });
  assert.equal(afterRevoke.status, 401);
  assert.equal(afterRevoke.json.code, "api_token_revoked");

  // Expired token rejected
  await db.prepare("UPDATE task47_api_tokens SET expires_at = '2020-01-01T00:00:00Z' WHERE id = ?1")
    .bind(createFullToken.json.token.id).run();
  const expiredRes = await callApi(baseEnv, "GET", "/api/v1/tools", { bearer: aliceFullPat });
  assert.equal(expiredRes.status, 401);
  assert.equal(expiredRes.json.code, "api_token_expired");

  // Feature disabled via env & via Task 25 kill switch
  const disabledEnv = { ...baseEnv, TASK47_DEVELOPER_API_ENABLED: "false" };
  const offRes = await callApi(disabledEnv, "GET", "/api/v1/tools", { bearer: bobPat });
  assert.equal(offRes.status, 503);
  assert.equal(offRes.json.code, "developer_api_disabled");

  await db.prepare(
    `INSERT INTO task25_feature_flags (flag_key, description, enabled, kill_switch, channels_json, rollout_basis_points, updated_at)
     VALUES ('developer_api_read', 'task47', 1, 1, '["stable","beta","experimental"]', 10000, ?1)`,
  ).bind(now).run();
  const killSwitchRes = await callApi(baseEnv, "GET", "/api/v1/tools", { bearer: bobPat });
  assert.equal(killSwitchRes.status, 503);
  assert.equal(killSwitchRes.json.code, "developer_api_disabled");
  await db.prepare("DELETE FROM task25_feature_flags WHERE flag_key = 'developer_api_read'").run();

  // Task 44 restriction blocks token usage
  await db.prepare("INSERT OR REPLACE INTO task12_metadata (key, value) VALUES ('task44:u_bob', ?1)")
    .bind(String(Date.now() + 60_000)).run();
  const restrictedRes = await callApi(baseEnv, "GET", "/api/v1/tools", { bearer: bobPat });
  assert.equal(restrictedRes.status, 403);
  assert.equal(restrictedRes.json.code, "account_restricted");
  await db.prepare("DELETE FROM task12_metadata WHERE key = 'task44:u_bob'").run();

  // Call logs verification: no plaintext token or private params leaked
  const aliceOverviewFinal = await callApi(baseEnv, "GET", "/api/developer/overview", { sessionToken: aliceSession });
  assert.equal(aliceOverviewFinal.status, 200);
  assert.ok(aliceOverviewFinal.json.logs.length >= 5);
  assert.ok(!aliceOverviewFinal.text.includes(aliceToolsPat));
  assert.ok(!aliceOverviewFinal.text.includes(aliceFullPat));

  // Retention cleanup removes logs older than 14 days
  await db.prepare(
    `INSERT INTO task47_api_call_logs (id, user_id, token_id, token_prefix, endpoint, method, scope_checked, status_code, outcome, error_code, latency_ms, request_id, created_at)
     VALUES ('old_log_1', 'u_alice', NULL, 'aeris_pat_old', '/api/v1/tools', 'GET', 'tools:read', 200, 'ok', '', 5, 'req1', '2025-01-01T00:00:00Z')`,
  ).run();
  const cleanup = await runPrivacyRetentionCleanup({ env: baseEnv }, { includeLegacyShareSweep: false });
  assert.ok(cleanup.summary.task47_expired_logs_deleted >= 1);

  // Account closure revokes tokens and deletes logs/usage
  const tables = new Set([
    "task12_users", "task12_sessions", "task47_api_tokens", "task47_api_call_logs",
    "task47_api_usage_daily", "task47_api_token_usage_daily",
  ]);
  await executeAccountClosureSteps(db, "u_bob", now, tables);
  const bobTokensAfterClose = await db.prepare("SELECT status FROM task47_api_tokens WHERE user_id = 'u_bob'").all();
  assert.ok(bobTokensAfterClose.results.every((r) => r.status === "revoked"));
  const bobLogsAfterClose = await db.prepare("SELECT COUNT(*) AS cnt FROM task47_api_call_logs WHERE user_id = 'u_bob'").first();
  assert.equal(bobLogsAfterClose.cnt, 0);

  console.log("PASS Task 47 D1 & API unit/integration suite");
} finally {
  mock.timers.reset();
  await mf.dispose();
}
