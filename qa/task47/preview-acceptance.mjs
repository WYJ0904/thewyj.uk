import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright";

const ROOT = path.resolve(import.meta.dirname, "../..");
const WRANGLER = path.join(ROOT, "node_modules", "wrangler", "bin", "wrangler.js");
const D1_CONFIG_PATH = path.join(ROOT, ".wrangler", "task47-preview-d1.jsonc");
const PROVISION_PATH = path.join(ROOT, ".wrangler", "task47-preview-provision.json");
const DEPLOY_PATH = path.join(ROOT, ".wrangler", "task47-preview-deployment.json");
const EVIDENCE_DIR = path.join(ROOT, ".wrangler", "task47-preview-acceptance");
await fs.mkdir(EVIDENCE_DIR, { recursive: true });

const provision = JSON.parse(await fs.readFile(PROVISION_PATH, "utf8"));
const deployment = JSON.parse(await fs.readFile(DEPLOY_PATH, "utf8"));
const origin = process.env.TASK47_PREVIEW_URL || deployment.preview_url;
assert.ok(origin && origin.startsWith("https://"), `Invalid preview origin: ${origin}`);
assert.notEqual(provision.d1_id, "11c288d8-c584-409f-bb1f-7e7af11793e5");
assert.notEqual(provision.d1_id, "a3e6253b-689f-49f3-998b-7c5828ea255a");

function d1Exec(sql) {
  const res = spawnSync(
    process.execPath,
    [WRANGLER, "d1", "execute", provision.d1_name, "--remote", "--config", D1_CONFIG_PATH, "--json", "--command", sql],
    { cwd: ROOT, input: "y\n", encoding: "utf8", timeout: 60_000 },
  );
  assert.equal(res.status, 0, `Preview D1 exec failed:\n${res.stdout}\n${res.stderr}`);
  const parsed = JSON.parse(res.stdout);
  return parsed?.[0]?.results || [];
}

async function httpJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const text = await res.text();
  return {
    status: res.status,
    headers: res.headers,
    text,
    json: text ? JSON.parse(text) : null,
  };
}

const runTag = Date.now().toString(36);
const userA = `t47a_${runTag}`;
const userB = `t47b_${runTag}`;
const pwA = `T47a!${randomUUID().slice(0, 12)}#9`;
const pwB = `T47b!${randomUUID().slice(0, 12)}#9`;
const issuedSecrets = [];
const checks = [];

async function check(name, fn) {
  const started = Date.now();
  await fn();
  checks.push({ name, status: "PASS", duration_ms: Date.now() - started });
  console.log(`PASS: ${name}`);
}

const browser = await chromium.launch({ channel: "msedge" });
const pageErrors = [];

try {
  // 1. Register synthetic accounts A and B via live Preview API
  await check("Register synthetic Preview accounts A and B", async () => {
    const pol = await httpJson(`${origin}/api/policies`);
    assert.equal(pol.status, 200);
    const policyVersions = pol.json.versions;
    for (const [username, secret] of [[userA, pwA], [userB, pwB]]) {
      const reg = await httpJson(`${origin}/api/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: origin },
        body: JSON.stringify({
          username,
          secret,
          confirm_secret: secret,
          terms_accepted: true,
          policy_versions: policyVersions,
        }),
      });
      assert.equal(reg.status, 201, `Register ${username} failed: ${reg.text}`);
    }
  });

  // Grant tools_access to Account A only initially, and seed synthetic favorites for A and B in isolated Preview D1
  const rowsA = d1Exec(`SELECT id FROM task12_users WHERE username = '${userA}';`);
  const rowsB = d1Exec(`SELECT id FROM task12_users WHERE username = '${userB}';`);
  const idA = rowsA[0].id;
  const idB = rowsB[0].id;
  const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  d1Exec(`INSERT INTO task13_user_entitlement_overrides (user_id, entitlement_code, allowed, note, updated_by, updated_at) VALUES ('${idA}', 'tools_access', 1, 'task47-preview-qa', 'qa', '${nowIso}');`);
  d1Exec(`INSERT INTO task15_tool_favorites (user_id, tool_id, pinned, created_at, updated_at, source, source_ref) VALUES ('${idA}', 'json-format', 1, '${nowIso}', '${nowIso}', 'cloud', 'qa-a'), ('${idB}', 'text-diff', 1, '${nowIso}', '${nowIso}', 'cloud', 'qa-b');`);

  // 2. Real browser flow for Account A: login -> Developer Center -> create token -> call API -> check logs -> revoke -> reject
  let tokenAToolsOnly = "";
  let tokenAFull = "";
  let tokenAFullId = "";
  let tokenAExpId = "";
  let tokenAExp = "";
  let cookieHeaderA = "";

  const ctxA = await browser.newContext({ viewport: { width: 1440, height: 920 }, serviceWorkers: "block" });
  const pageA = await ctxA.newPage();
  pageA.setDefaultTimeout(20_000);
  pageA.on("pageerror", (err) => pageErrors.push(err.message));

  await check("Browser login & Developer Center load on Preview", async () => {
    await pageA.goto(`${origin}/login`, { waitUntil: "domcontentloaded" });
    await pageA.fill("#usernameInput", userA);
    await pageA.fill("#secretInput", pwA);
    await pageA.click("#loginSubmitBtn");
    await pageA.locator("#dashboardGreeting").filter({ hasText: userA }).waitFor({ timeout: 25_000 });

    const cookies = await ctxA.cookies(origin);
    cookieHeaderA = cookies.map((c) => `${c.name}=${c.value}`).join("; ");
    assert.ok(cookieHeaderA.length > 10, "Session cookie expected for cookie-rejection test");

    await pageA.goto(`${origin}/developer`, { waitUntil: "domcontentloaded" });
    await pageA.locator("#accountPanelDeveloper").waitFor({ state: "visible", timeout: 20_000 });
    await pageA.locator("#devApiFeatureBanner[data-tone='success']").waitFor({ timeout: 20_000 });
  });

  await check("Browser creates Token 1 (tools:read + favorites:read), shows one-time plaintext, dismisses, hides on reload", async () => {
    await pageA.fill("#devTokenNameInput", "Preview Full Token");
    await pageA.check('#devCreateTokenForm input[name="devTokenScope"][value="favorites:read"]');
    await pageA.selectOption("#devTokenExpirySelect", "30");
    await pageA.click("#devCreateTokenSubmitBtn");
    await pageA.locator("#devTokenCreatedAlert").waitFor({ state: "visible" });
    tokenAFull = (await pageA.locator("#devCreatedTokenValue").textContent()).trim();
    issuedSecrets.push(tokenAFull);
    assert.match(tokenAFull, /^aeris_pat_[A-Za-z0-9_-]{32,}$/);

    await pageA.click("#devCopyTokenBtn");
    await pageA.click("#devDismissTokenBtn");
    await pageA.locator("#devTokenCreatedAlert").waitFor({ state: "hidden" });

    await pageA.reload({ waitUntil: "domcontentloaded" });
    await pageA.locator("#accountPanelDeveloper").waitFor({ state: "visible", timeout: 20_000 });
    await pageA.locator(".dev-token-card").first().waitFor({ state: "visible", timeout: 20_000 });
    tokenAFullId = await pageA.locator(".dev-token-card").first().getAttribute("data-token-id");
    assert.equal(await pageA.locator("#devTokenCreatedAlert").isVisible(), false);
    assert.ok(!(await pageA.locator("#accountPanelDeveloper").innerHTML()).includes(tokenAFull));
  });

  await check("Browser creates Token 2 (tools:read only) and Token 3 (expiry test)", async () => {
    await pageA.fill("#devTokenNameInput", "Preview Tools Scope Only");
    await pageA.uncheck('#devCreateTokenForm input[name="devTokenScope"][value="favorites:read"]');
    await pageA.click("#devCreateTokenSubmitBtn");
    await pageA.locator("#devTokenCreatedAlert").waitFor({ state: "visible" });
    tokenAToolsOnly = (await pageA.locator("#devCreatedTokenValue").textContent()).trim();
    issuedSecrets.push(tokenAToolsOnly);
    await pageA.click("#devDismissTokenBtn");

    await pageA.fill("#devTokenNameInput", "Preview Expiry Test");
    await pageA.click("#devCreateTokenSubmitBtn");
    await pageA.locator("#devTokenCreatedAlert").waitFor({ state: "visible" });
    tokenAExp = (await pageA.locator("#devCreatedTokenValue").textContent()).trim();
    issuedSecrets.push(tokenAExp);
    await pageA.click("#devDismissTokenBtn");
    tokenAExpId = await pageA.locator('.dev-token-card:has-text("Preview Expiry Test")').getAttribute("data-token-id");
  });

  await check("Valid reads (/api/v1/tools, /api/v1/favorites), OpenAPI, sandbox, and field whitelist", async () => {
    const toolsRes = await httpJson(`${origin}/api/v1/tools?lang=en&category=text&limit=5`, {
      headers: { Authorization: `Bearer ${tokenAToolsOnly}`, "X-Aeris-API-Version": "1" },
    });
    assert.equal(toolsRes.status, 200);
    assert.equal(toolsRes.headers.get("X-API-Version"), "1");
    assert.equal(toolsRes.json.tools.length, 5);
    assert.deepEqual(Object.keys(toolsRes.json.tools[0]).sort(), [
      "category", "category_name", "description", "execution_mode", "id", "name", "web_path",
    ]);

    const favRes = await httpJson(`${origin}/api/v1/favorites?lang=ja`, {
      headers: { Authorization: `Bearer ${tokenAFull}` },
    });
    assert.equal(favRes.status, 200);
    assert.equal(favRes.json.total, 1);
    assert.deepEqual(favRes.json.favorites, [{ tool_id: "json-format", pinned: true }]);
    assert.deepEqual(Object.keys(favRes.json.favorites[0]).sort(), ["pinned", "tool_id"]);
    assert.ok(!favRes.text.includes(idA));
    assert.ok(!favRes.text.includes("qa-a"));

    const openApi = await httpJson(`${origin}/api/v1/openapi.json`);
    assert.equal(openApi.status, 200);
    assert.equal(openApi.json.openapi, "3.1.0");
    assert.deepEqual(
      Object.keys(openApi.json.components.schemas.FavoriteEntry.properties).sort(),
      ["pinned", "tool_id"],
    );

    await pageA.selectOption("#devSandboxEndpoint", "favorites");
    await pageA.click("#devRunSandboxBtn");
    await pageA.locator("#devSandboxOutput").filter({ hasText: '"synthetic_only": true' }).waitFor({ timeout: 10_000 });
    const sandboxFavoritesJson = JSON.parse((await pageA.locator("#devSandboxOutput").textContent()).trim());
    assert.equal(sandboxFavoritesJson.synthetic_only, true);
    assert.equal(sandboxFavoritesJson.favorites.length, 2);
    for (const entry of sandboxFavoritesJson.favorites) {
      assert.deepEqual(Object.keys(entry).sort(), ["pinned", "tool_id"]);
    }

    await pageA.selectOption("#devSandboxEndpoint", "tools");
    await pageA.click("#devRunSandboxBtn");
    await pageA.locator("#devSandboxOutput").filter({ hasText: '"tools": [' }).waitFor({ timeout: 10_000 });
  });

  await check("Missing, malformed, cookie-only, query-param, scope-mismatch, and version errors", async () => {
    assert.equal((await httpJson(`${origin}/api/v1/tools`)).json.code, "bearer_token_required");
    assert.equal((await httpJson(`${origin}/api/v1/tools`, { headers: { Authorization: "Bearer aeris_pat_invalid_00000000000000000000000000" } })).json.code, "api_token_invalid");
    assert.equal((await httpJson(`${origin}/api/v1/tools`, { headers: { Cookie: cookieHeaderA } })).json.code, "cookie_auth_not_accepted");
    assert.equal((await httpJson(`${origin}/api/v1/tools?token=${tokenAFull}`)).json.code, "query_token_forbidden");
    assert.equal((await httpJson(`${origin}/api/v1/favorites`, { headers: { Authorization: `Bearer ${tokenAToolsOnly}` } })).json.code, "api_scope_denied");
    assert.equal((await httpJson(`${origin}/api/v1/tools`, { headers: { Authorization: `Bearer ${tokenAToolsOnly}`, "X-Aeris-API-Version": "99" } })).json.code, "unsupported_api_version");
    assert.equal((await httpJson(`${origin}/api/v1/tools`, { method: "POST", headers: { Authorization: `Bearer ${tokenAToolsOnly}` }, body: "{}" })).status, 405);
  });

  await check("Expired token rejected with 401 api_token_expired", async () => {
    d1Exec(`UPDATE task47_api_tokens SET expires_at = '2020-01-01T00:00:00Z' WHERE id = '${tokenAExpId}';`);
    const expRes = await httpJson(`${origin}/api/v1/tools`, {
      headers: { Authorization: `Bearer ${tokenAExp}` },
    });
    assert.equal(expRes.status, 401);
    assert.equal(expRes.json.code, "api_token_expired");
  });

  await check("Browser views redacted call logs, then revokes token and confirms immediate 401", async () => {
    await pageA.click("#devRefreshLogsBtn");
    await pageA.locator(".dev-logs-table tbody tr").first().waitFor({ state: "visible", timeout: 15_000 });
    const logsText = await pageA.locator("#devLogsList").textContent();
    assert.ok(logsText.includes("/api/v1/favorites"));
    for (const secret of issuedSecrets) {
      assert.ok(!logsText.includes(secret), "Raw token must never appear in call logs");
    }

    await pageA.click(`.dev-token-card[data-token-id="${tokenAFullId}"] [data-dev-revoke]`);
    await pageA.locator("#confirmModal").waitFor({ state: "visible" });
    await pageA.click("#acceptConfirmBtn");
    await pageA.locator(`.dev-token-card[data-token-id="${tokenAFullId}"][data-token-status="revoked"]`).waitFor({ timeout: 15_000 });

    const afterRevoke = await httpJson(`${origin}/api/v1/favorites`, {
      headers: { Authorization: `Bearer ${tokenAFull}` },
    });
    assert.equal(afterRevoke.status, 401);
    assert.equal(afterRevoke.json.code, "api_token_revoked");

    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, "preview-developer-center.png"), fullPage: false });
  });

  await check("Account B isolation, entitlement enforcement, and shared account concurrency rate limit (429)", async () => {
    const loginB = await httpJson(`${origin}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify({ username: userB, secret: pwB }),
    });
    assert.equal(loginB.status, 200);
    const sessB = loginB.json.session;

    const tokB1 = (await httpJson(`${origin}/api/developer/tokens`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin, "X-Session-Token": sessB },
      body: JSON.stringify({ name: "B1", scopes: ["tools:read", "favorites:read"], expires_in_days: 30 }),
    }));
    assert.equal(tokB1.status, 201);
    const patB1 = tokB1.json.plaintext_token;
    issuedSecrets.push(patB1);

    const tokB2 = (await httpJson(`${origin}/api/developer/tokens`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin, "X-Session-Token": sessB },
      body: JSON.stringify({ name: "B2", scopes: ["tools:read", "favorites:read"], expires_in_days: 30 }),
    }));
    assert.equal(tokB2.status, 201);
    const patB2 = tokB2.json.plaintext_token;
    issuedSecrets.push(patB2);

    // Free user B denied favorites:read until tools_access granted
    const deniedFavB = await httpJson(`${origin}/api/v1/favorites`, { headers: { Authorization: `Bearer ${patB1}` } });
    assert.equal(deniedFavB.status, 403);
    assert.equal(deniedFavB.json.code, "membership_required");

    d1Exec(`INSERT INTO task13_user_entitlement_overrides (user_id, entitlement_code, allowed, note, updated_by, updated_at) VALUES ('${idB}', 'tools_access', 1, 'task47-preview-qa', 'qa', '${nowIso}');`);
    const allowedFavB = await httpJson(`${origin}/api/v1/favorites?lang=en`, { headers: { Authorization: `Bearer ${patB1}` } });
    assert.equal(allowedFavB.status, 200);
    assert.equal(allowedFavB.json.total, 1);
    assert.deepEqual(allowedFavB.json.favorites, [{ tool_id: "text-diff", pinned: true }]);
    assert.deepEqual(Object.keys(allowedFavB.json.favorites[0]).sort(), ["pinned", "tool_id"]);

    // Existing authenticated APIs remain healthy with session token
    const meB = await httpJson(`${origin}/api/me`, { headers: { "X-Session-Token": sessB } });
    assert.equal(meB.status, 200);
    assert.equal(meB.json.account?.username, userB);
    const prefsB = await httpJson(`${origin}/api/tools/preferences`, { headers: { "X-Session-Token": sessB } });
    assert.equal(prefsB.status, 200);
    const healthB = await httpJson(`${origin}/api/health`, { headers: { "X-Session-Token": sessB } });
    assert.equal(healthB.status, 200);

    // Cross-account revoke denied
    const crossRev = await httpJson(`${origin}/api/developer/tokens/revoke`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin, "X-Session-Token": sessB },
      body: JSON.stringify({ id: tokenAFullId }),
    });
    assert.equal(crossRev.status, 404);

    // Concurrent rate limit across 2 tokens under Account B (account limit = 10, token limit = 6)
    const burst = await Promise.all([
      ...Array.from({ length: 6 }, () => httpJson(`${origin}/api/v1/tools?limit=1`, { headers: { Authorization: `Bearer ${patB1}` } })),
      ...Array.from({ length: 6 }, () => httpJson(`${origin}/api/v1/tools?limit=1`, { headers: { Authorization: `Bearer ${patB2}` } })),
    ]);
    const limited = burst.filter((r) => r.status === 429);
    assert.ok(limited.length >= 1, "Expected 429 rate-limit response across dual tokens");
    assert.ok(Number(limited[0].headers.get("Retry-After")) >= 1);
    assert.equal(limited[0].json.retryable, true);
  });

  await check("Feature flag kill-switch disables /api/v1/* cleanly with 503 developer_api_disabled", async () => {
    d1Exec(`INSERT INTO task25_feature_flags (flag_key, description, enabled, kill_switch, channels_json, rollout_basis_points, updated_at) VALUES ('developer_api_read', 'task47-kill-test', 1, 1, '["stable","beta","experimental"]', 10000, '${nowIso}') ON CONFLICT(flag_key) DO UPDATE SET kill_switch = 1;`);
    try {
      const offRes = await httpJson(`${origin}/api/v1/tools`, {
        headers: { Authorization: `Bearer ${tokenAToolsOnly}` },
      });
      assert.equal(offRes.status, 503);
      assert.equal(offRes.json.code, "developer_api_disabled");
    } finally {
      d1Exec(`DELETE FROM task25_feature_flags WHERE flag_key = 'developer_api_read';`);
    }
    const backOn = await httpJson(`${origin}/api/v1/tools?limit=1`, {
      headers: { Authorization: `Bearer ${tokenAToolsOnly}` },
    });
    assert.equal(backOn.status, 200);
  });

  await check("Existing public pages (zh-CN/en/ja), status/policies APIs, and PWA assets have no regression", async () => {
    for (const p of ["/", "/en", "/ja", "/changelog", "/status", "/manifest.webmanifest", "/sw.js", "/api/status", "/api/policies"]) {
      const res = await fetch(`${origin}${p}`);
      assert.equal(res.status, 200, `Expected 200 on ${p}, got ${res.status}`);
    }
  });

  await ctxA.close();
  assert.deepEqual(pageErrors, [], `Page errors observed: ${pageErrors.join("; ")}`);

  const report = {
    preview_url: origin,
    head_sha: deployment.head_sha,
    project: provision.project,
    checks,
    page_errors: pageErrors,
  };
  const reportText = JSON.stringify(report, null, 2) + "\n";
  for (const secret of issuedSecrets) {
    assert.ok(!reportText.includes(secret), "Credential leaked into acceptance report!");
  }
  await fs.writeFile(path.join(EVIDENCE_DIR, "acceptance-report.json"), reportText);
  console.log("ALL PREVIEW ACCEPTANCE CHECKS PASSED");
} finally {
  await browser.close();
}
