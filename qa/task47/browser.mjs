import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { withLocalApp } from "../task40/browser-local.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUT_DIR = path.join(ROOT, ".wrangler", "task47-browser");
await fs.mkdir(OUT_DIR, { recursive: true });

await withLocalApp(async ({ after, db, password, errors }) => {
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  await db.prepare(
    `INSERT INTO task15_tool_favorites (user_id, tool_id, pinned, created_at, updated_at, source, source_ref)
     VALUES ('t40owner', 'json-format', 1, ?1, ?1, 'cloud', 'browser-local'),
            ('t40base', 'text-diff', 1, ?1, ?1, 'cloud', 'browser-local')`,
  ).bind(now).run();

  const browser = await chromium.launch({ channel: "msedge" });
  const pageErrors = [];
  let createdPlaintext = "";
  let createdPlaintextB = "";

  try {
    // User A (t40owner): create -> call -> check logs -> sandbox -> revoke -> call rejected + trilingual check
    const ctxA = await browser.newContext({ viewport: { width: 1440, height: 920 }, serviceWorkers: "block" });
    const pageA = await ctxA.newPage();
    pageA.setDefaultTimeout(15_000);
    pageA.on("pageerror", (err) => pageErrors.push(err.message));

    await pageA.goto(`${after}/login`, { waitUntil: "domcontentloaded" });
    await pageA.fill("#usernameInput", "t40owner");
    await pageA.fill("#secretInput", password);
    await pageA.click("#loginSubmitBtn");
    await pageA.locator("#dashboardGreeting").filter({ hasText: "t40owner" }).waitFor({ timeout: 20_000 });

    // Navigate directly to /developer
    await pageA.goto(`${after}/developer`, { waitUntil: "domcontentloaded" });
    await pageA.locator("#accountPanelDeveloper").waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator("#devApiFeatureBanner[data-tone='success']").waitFor({ timeout: 15_000 });

    // Create token in browser UI
    await pageA.fill("#devTokenNameInput", "Browser E2E Token");
    await pageA.check('#devCreateTokenForm input[name="devTokenScope"][value="favorites:read"]');
    await pageA.selectOption("#devTokenExpirySelect", "30");
    await pageA.click("#devCreateTokenSubmitBtn");

    await pageA.locator("#devTokenCreatedAlert").waitFor({ state: "visible", timeout: 15_000 });
    createdPlaintext = (await pageA.locator("#devCreatedTokenValue").textContent()).trim();
    assert.match(createdPlaintext, /^aeris_pat_[A-Za-z0-9_-]{32,}$/);

    // Copy button feedback
    await pageA.click("#devCopyTokenBtn");
    await pageA.waitForTimeout(150);

    // Dismiss one-time alert
    await pageA.click("#devDismissTokenBtn");
    await pageA.locator("#devTokenCreatedAlert").waitFor({ state: "hidden" });

    // Verify reload does not show plaintext again
    await pageA.goto(`${after}/account#developer`, { waitUntil: "domcontentloaded" });
    await pageA.locator("#accountPanelDeveloper").waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator(".dev-token-card").first().waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await pageA.locator("#devTokenCreatedAlert").isVisible(), false);
    const panelHtml = await pageA.locator("#accountPanelDeveloper").innerHTML();
    assert.ok(!panelHtml.includes(createdPlaintext), "Plaintext token must not reappear after reload");

    // External Bearer API calls using created token
    const toolsRes = await fetch(`${after}/api/v1/tools?lang=en&category=text&limit=3`, {
      headers: { Authorization: `Bearer ${createdPlaintext}`, "X-Aeris-API-Version": "1" },
    });
    assert.equal(toolsRes.status, 200);
    const toolsJson = await toolsRes.json();
    assert.equal(toolsJson.tools.length, 3);

    const favRes = await fetch(`${after}/api/v1/favorites?lang=en`, {
      headers: { Authorization: `Bearer ${createdPlaintext}` },
    });
    assert.equal(favRes.status, 200);
    const favJson = await favRes.json();
    assert.equal(favJson.total, 1);
    assert.deepEqual(favJson.favorites, [{ tool_id: "json-format", pinned: true }]);
    assert.deepEqual(Object.keys(favJson.favorites[0]).sort(), ["pinned", "tool_id"]);

    // Refresh logs in browser and verify redacted log appears without raw token
    await pageA.click("#devRefreshLogsBtn");
    await pageA.locator(".dev-logs-table tbody tr").first().waitFor({ state: "visible", timeout: 15_000 });
    const logsText = await pageA.locator("#devLogsList").textContent();
    assert.ok(logsText.includes("/api/v1/favorites"));
    assert.ok(logsText.includes("/api/v1/tools"));
    assert.ok(!logsText.includes(createdPlaintext));

    // Run synthetic sandbox
    await pageA.selectOption("#devSandboxEndpoint", "favorites");
    await pageA.selectOption("#devSandboxLang", "en");
    await pageA.click("#devRunSandboxBtn");
    await pageA.locator("#devSandboxOutput").filter({ hasText: '"synthetic_only": true' }).waitFor({ timeout: 10_000 });
    const sandboxFavs = JSON.parse((await pageA.locator("#devSandboxOutput").textContent()).trim());
    assert.equal(sandboxFavs.favorites.length, 2);
    for (const entry of sandboxFavs.favorites) {
      assert.deepEqual(Object.keys(entry).sort(), ["pinned", "tool_id"]);
    }

    // Switch to English and check zero stray Han characters inside #accountPanelDeveloper
    await pageA.selectOption("#sidebarLanguage select", "en");
    await pageA.waitForFunction(() => document.documentElement.lang === "en");
    await pageA.waitForTimeout(200);
    const hanLeak = await pageA.evaluate(() => {
      const root = document.getElementById("accountPanelDeveloper");
      const leaks = [];
      for (const el of [root, ...root.querySelectorAll("*")]) {
        if (!el.getClientRects().length || el.matches("svg *,style,script,code,pre")) continue;
        for (const node of el.childNodes) {
          if (node.nodeType === Node.TEXT_NODE && /\p{Script=Han}/u.test(node.data)) {
            leaks.push(node.data.trim());
          }
        }
      }
      return leaks;
    });
    assert.deepEqual(hanLeak, [], `Stray Chinese text in English mode: ${JSON.stringify(hanLeak)}`);

    // Switch back to zh-CN and revoke token via confirmation modal
    await pageA.selectOption("#sidebarLanguage select", "zh-CN");
    await pageA.waitForFunction(() => document.documentElement.lang === "zh-CN");
    await pageA.locator("[data-dev-revoke]").first().click();
    await pageA.locator("#confirmModal").waitFor({ state: "visible" });
    await pageA.click("#acceptConfirmBtn");
    await pageA.locator('.dev-token-card[data-token-status="revoked"]').first().waitFor({ state: "visible", timeout: 15_000 });

    await pageA.screenshot({ path: path.join(OUT_DIR, "local-developer-center.png"), fullPage: false });

    // Verify revoked token is immediately rejected
    const afterRevoke = await fetch(`${after}/api/v1/tools`, {
      headers: { Authorization: `Bearer ${createdPlaintext}` },
    });
    assert.equal(afterRevoke.status, 401);
    const afterRevokeJson = await afterRevoke.json();
    assert.equal(afterRevokeJson.code, "api_token_revoked");
    await ctxA.close();

    // User B (t40base) isolation in browser
    const ctxB = await browser.newContext({ viewport: { width: 1280, height: 840 }, serviceWorkers: "block" });
    const pageB = await ctxB.newPage();
    pageB.setDefaultTimeout(15_000);
    pageB.on("pageerror", (err) => pageErrors.push(err.message));

    await pageB.goto(`${after}/login`, { waitUntil: "domcontentloaded" });
    await pageB.fill("#usernameInput", "t40base");
    await pageB.fill("#secretInput", password);
    await pageB.click("#loginSubmitBtn");
    await pageB.locator("#dashboardGreeting").filter({ hasText: "t40base" }).waitFor({ timeout: 20_000 });
    await pageB.goto(`${after}/developer`, { waitUntil: "domcontentloaded" });
    await pageB.locator("#accountPanelDeveloper").waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await pageB.locator(".dev-token-card").count(), 0);

    await pageB.fill("#devTokenNameInput", "User B Token");
    await pageB.check('#devCreateTokenForm input[name="devTokenScope"][value="favorites:read"]');
    await pageB.click("#devCreateTokenSubmitBtn");
    await pageB.locator("#devTokenCreatedAlert").waitFor({ state: "visible" });
    createdPlaintextB = (await pageB.locator("#devCreatedTokenValue").textContent()).trim();
    const favResB = await fetch(`${after}/api/v1/favorites?lang=zh-CN`, {
      headers: { Authorization: `Bearer ${createdPlaintextB}` },
    });
    assert.equal(favResB.status, 200);
    const favJsonB = await favResB.json();
    assert.equal(favJsonB.total, 1);
    assert.deepEqual(favJsonB.favorites, [{ tool_id: "text-diff", pinned: true }]);
    assert.deepEqual(Object.keys(favJsonB.favorites[0]).sort(), ["pinned", "tool_id"]);
    await ctxB.close();

    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join("; ")}`);
    assert.deepEqual(errors, [], `Unexpected server errors: ${errors.join("; ")}`);

    // Ensure screenshot does not happen while plaintext alert is shown (verified above)
    console.log("PASS Task 47 local browser E2E flow (create -> call -> logs -> sandbox -> i18n -> revoke -> reject -> isolation)");
  } finally {
    await browser.close();
  }
}, {
  compareBaseline: false,
  requestEnv: (_, env) => ({
    ...env,
    TASK47_DEVELOPER_API_ENABLED: "true",
    D1_RATE_LIMIT_ENABLED: "true",
  }),
});
