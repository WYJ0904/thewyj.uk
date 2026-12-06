import assert from "node:assert/strict";
import { mkdir, readFile, readdir, rm } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { Miniflare } from "miniflare";
import { POLICY_VERSIONS } from "../../functions/_lib/task27-policy.mjs";
import { sessionStorageKey } from "../../functions/_lib/task12-crypto.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const directory = path.join(root, ".wrangler/p0-login-workerd", crypto.randomUUID());
await mkdir(directory, { recursive: true });

const config = JSON.parse(await readFile(path.join(root, "wrangler.jsonc"), "utf8"));
const bindings = {
  ...config.env.preview.vars,
  WYJ_ENVIRONMENT: "development",
  WORKERS_AI_ENABLED: "false",
  EMAIL_SENDING_ENABLED: "false",
  TASK27_SECURITY_ENABLED: "true",
  CLOUD_DEEP_HEALTH_CHECKS: "true",
  WYJ_TASK12_PASSWORD_PEPPER: "p0-workerd-synthetic-pepper-0123456789abcdef",
  WYJ_TASK14_TEMPORARY_SECRET: "p0-workerd-synthetic-share-0123456789abcdef",
  WYJ_TASK20_DEVICE_SESSION_SECRET: "p0-workerd-synthetic-device-0123456789abcdef",
  WYJ_TASK27_CHALLENGE_SECRET: "p0-workerd-synthetic-challenge-0123456789abcdef",
  WYJ_TASK27_TOTP_KEY: Buffer.alloc(32, 17).toString("base64url"),
};

const mf = new Miniflare({
  modules: true,
  scriptPath: path.join(root, ".wrangler/functions-build/index.js"),
  compatibilityDate: config.compatibility_date,
  d1Databases: ["WYJ_DB"],
  r2Buckets: ["WYJ_STORAGE"],
  bindings,
  serviceBindings: { ASSETS: () => new Response("asset not found", { status: 404 }) },
});

const origin = "https://p0-login.local";
const password = "Synthetic-P0-Login-Password-2026!";

async function api(route, body, headers = {}) {
  const response = await mf.dispatchFetch(origin + route, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      "Sec-Fetch-Site": "same-origin",
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, headers: response.headers, body: await response.json() };
}

try {
  const db = await mf.getD1Database("WYJ_DB");
  for (const filename of (await readdir(path.join(root, "cloudflare/migrations")))
    .filter((n) => /^\d{4}_.+\.sql$/.test(n))
    .sort()) {
    await db.exec((await readFile(path.join(root, "cloudflare/migrations", filename), "utf8")).replace(/\r?\n/g, " "));
  }

  await test("GET /api/status deep health checks succeed after parallelization", async () => {
    const res = await api("/api/status");
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.features.task12_cloud_accounts, true);
    assert.equal(res.body.task12.schema_ready, true);
    assert.equal(res.body.task22.schema_ready, true);
  });

  await test("login sets persistent Max-Age + Expires cookie and health re-syncs cookie on sliding renewal or missing cookie", async () => {
    const reg = await api("/api/register", {
      username: "p0-cookie-user",
      secret: password,
      confirm_secret: password,
      terms_accepted: true,
      policy_versions: POLICY_VERSIONS,
    });
    assert.equal(reg.status, 201);

    const login = await api("/api/login", { username: "p0-cookie-user", secret: password });
    assert.equal(login.status, 200);
    const setCookie = login.headers.get("Set-Cookie") || "";
    assert.match(setCookie, /__Host-wyj_web_download=[A-Za-z0-9_-]{43}; Path=\/; Max-Age=604800; Secure; HttpOnly; SameSite=Strict; Expires=/);
    const expiresMatch = /Expires=([^;]+)/.exec(setCookie);
    assert.ok(expiresMatch);
    const expiresDelta = Date.parse(expiresMatch[1]) - Date.now();
    assert.ok(expiresDelta > 6 * 86400 * 1000 && expiresDelta <= 7 * 86400 * 1000 + 60_000);

    const cookiePair = setCookie.split(";", 1)[0];
    const token = login.body.session;

    // 1. /api/auth/session remains Set-Cookie-free
    const restore = await api("/api/auth/session", undefined, {
      Cookie: cookiePair,
      "X-Aeris-Session-Context": "restore",
    });
    assert.equal(restore.status, 200);
    assert.equal(restore.headers.get("Set-Cookie"), null);

    // 2. /api/health with cookie already present and <5m activity does not unnecessarily emit Set-Cookie
    const freshHealth = await api("/api/health", {}, {
      Cookie: cookiePair,
      "X-Aeris-Session-Context": restore.body.account_context,
    });
    assert.equal(freshHealth.status, 200);
    assert.equal(freshHealth.headers.get("Set-Cookie"), null);

    // 3. /api/health with X-Session-Token and missing Cookie re-issues Set-Cookie
    const missingCookieHealth = await api("/api/health", {}, { "X-Session-Token": token });
    assert.equal(missingCookieHealth.status, 200);
    assert.match(missingCookieHealth.headers.get("Set-Cookie") || "", /__Host-wyj_web_download=/);

    // 4. Sliding renewal (>5m old last_seen_at) extends expires_at in D1 and refreshes Set-Cookie
    const digest = await sessionStorageKey(token);
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
    const oldExpiry = new Date(Date.now() + 2 * 86400 * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
    await db.prepare("UPDATE task12_sessions SET last_seen_at = ?1, expires_at = ?2 WHERE token_digest = ?3")
      .bind(tenMinAgo, oldExpiry, digest).run();

    const renewedHealth = await api("/api/health", {}, {
      Cookie: cookiePair,
      "X-Aeris-Session-Context": restore.body.account_context,
    });
    assert.equal(renewedHealth.status, 200);
    assert.match(renewedHealth.headers.get("Set-Cookie") || "", /__Host-wyj_web_download=.*Max-Age=604800.*Expires=/);
    const row = await db.prepare("SELECT expires_at FROM task12_sessions WHERE token_digest = ?1").bind(digest).first();
    assert.ok(Date.parse(row.expires_at) > Date.parse(oldExpiry) + 4 * 86400 * 1000);

    // 5. Logout clears cookie with Max-Age=0 + Expires=1970
    const logout = await api("/api/logout", {}, { "X-Session-Token": token });
    assert.equal(logout.status, 200);
    const clearCookie = logout.headers.get("Set-Cookie") || "";
    assert.match(clearCookie, /__Host-wyj_web_download=; Path=\/; Max-Age=0; Secure; HttpOnly; SameSite=Strict; Expires=Thu, 01 Jan 1970 00:00:00 GMT/);
  });
} finally {
  await mf.dispose();
  await rm(directory, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
}
