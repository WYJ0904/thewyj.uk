import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { unlinkSync, writeFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { delay, openPage } from "../../local-backend/browser_harness.mjs";
import { POLICY_VERSIONS } from "../../functions/_lib/task27-policy.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const EVIDENCE_DIR = path.join(ROOT, "docs/ui-rebuild/v63-phase9-final/evidence");
await mkdir(EVIDENCE_DIR, { recursive: true });

const ORIGIN = "https://v63-phase9.thewyj-v63-p6p9-preview.pages.dev";
const WRANGLER_CFG = process.env.P6P9_WRANGLER_CONFIG || "";
assert.ok(WRANGLER_CFG, "P6P9_WRANGLER_CONFIG pointing to isolated aeris-v63-p6p9-preview is required");

const RUN_TAG = Date.now().toString(36).slice(-5);
const PASSWORD = `P9-Hosted-${RUN_TAG}-2026!`;
const USERS = {
  free: `p9_hosted_free_${RUN_TAG}`,
  vip: `p9_hosted_vip_${RUN_TAG}`,
  admin: `p9_hosted_adm_${RUN_TAG}`,
};

function d1Exec(sql) {
  const sqlFile = path.join(os.tmpdir(), `p9-hosted-d1-${RUN_TAG}-${Math.random().toString(36).slice(2, 7)}.sql`);
  writeFileSync(sqlFile, `${sql};\n`, "utf8");
  try {
    const res = spawnSync(
      process.platform === "win32" ? "npx.cmd" : "npx",
      ["wrangler", "d1", "execute", "WYJ_DB", "--remote", "--config", WRANGLER_CFG, "--file", sqlFile],
      { cwd: ROOT, encoding: "utf8", shell: process.platform === "win32" },
    );
    if (res.status !== 0) {
      throw new Error(`D1 exec failed: ${res.stderr || res.stdout}`);
    }
    return res.stdout;
  } finally {
    try { unlinkSync(sqlFile); } catch {}
  }
}

async function apiJson(pathname, { method = "GET", body, token = "" } = {}) {
  const headers = { Origin: ORIGIN };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["X-Session-Token"] = token;
  const started = Date.now();
  const res = await fetch(`${ORIGIN}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, headers: Object.fromEntries(res.headers.entries()), data, elapsedMs: Date.now() - started };
}

async function registerUser(username) {
  const reg = await apiJson("/api/register", {
    method: "POST",
    body: {
      username,
      secret: PASSWORD,
      confirm_secret: PASSWORD,
      terms_accepted: true,
      policy_versions: POLICY_VERSIONS,
    },
  });
  if (reg.status !== 200 && reg.status !== 201) {
    throw new Error(`Register ${username} failed (${reg.status}): ${JSON.stringify(reg.data)}`);
  }
  const login = await apiJson("/api/login", { method: "POST", body: { username, secret: PASSWORD } });
  assert.equal(login.status, 200, `Login ${username} failed: ${JSON.stringify(login.data)}`);
  return { id: login.data.account.id, session: login.data.session };
}

const chromeProfile = await mkdtemp(path.join(os.tmpdir(), "aeris-p9-hosted-chrome-"));
const chromeBin =
  process.env.AERIS_TEST_CHROME ||
  process.env.CHROME_BIN ||
  (process.platform === "win32" ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" : "google-chrome");
const chromeProc = spawn(
  chromeBin,
  [
    "--headless=new",
    ...(process.platform === "linux" ? ["--no-sandbox", "--disable-dev-shm-usage"] : []),
    "--remote-debugging-port=0",
    "--remote-debugging-address=127.0.0.1",
    `--user-data-dir=${chromeProfile}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    "about:blank",
  ],
  { windowsHide: true, stdio: "ignore" },
);

let port = 0;
for (let i = 0; i < 120 && !port; i += 1) {
  try {
    port = Number((await readFile(path.join(chromeProfile, "DevToolsActivePort"), "utf8")).split("\n")[0]);
  } catch {
    await delay(100);
  }
}
assert.ok(port > 0, "Hosted Chrome DevTools port failed to open");
const cdpUrl = `http://127.0.0.1:${port}`;

const summary = {
  verifiedAt: new Date().toISOString(),
  origin: ORIGIN,
  preservedStatuses: {},
  assetRelease: null,
  cspHeader: null,
  guestChecks: {},
  rbacChecks: {},
  vipModuleChecks: {},
  hostedPerf: {
    coldAdminRuns: [],
    warmAdminRuns: [],
    apiDirectBench: {},
  },
  screenshots: [],
  cspViolations: [],
  runtimeErrors: [],
};

let currentPage = null;

async function signInBrowser(page, username) {
  await page.navigate("/login");
  await page.waitFor("document.documentElement.dataset.bootState === 'ready' && !document.querySelector('#entryScreen')", 35_000, "hosted login ready");
  await page.setFields({ "#usernameInput": username, "#secretInput": PASSWORD });
  await page.click("#loginSubmitBtn");
  await page.waitFor(
    "document.documentElement.dataset.bootState === 'ready' && document.documentElement.dataset.p07Ui === 'enabled' && document.querySelector('#publicHome')?.dataset.sessionMode === 'authenticated' && !document.querySelector('#authHomeLauncher')?.hidden",
    35_000,
    `hosted ${username} authenticated`,
  );
  await page.evaluate("document.getElementById('dismissVersionNoticeBtn')?.click()");
  await delay(200);
}

async function installCspHook(page) {
  await page.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `(() => {
      window.__p9HostedCsp = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__p9HostedCsp.push({ directive: e.violatedDirective, blockedURI: e.blockedURI });
      }, true);
    })()`,
  });
}

async function snap(page, filename) {
  const res = await page.send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  await writeFile(path.join(EVIDENCE_DIR, filename), Buffer.from(res.data, "base64"));
  summary.screenshots.push(filename);
}

try {
  // 1. Verify preserved P6/P7/P8 aliases and P9 headers/status
  for (const alias of ["v63-phase6", "v63-phase7", "v63-phase8", "v63-phase9"]) {
    const r = await fetch(`https://${alias}.thewyj-v63-p6p9-preview.pages.dev/api/status?source=cloud`);
    summary.preservedStatuses[alias] = r.status;
    assert.equal(r.status, 200, `${alias} status expected 200`);
  }
  const htmlHead = await fetch(`${ORIGIN}/`);
  summary.cspHeader = htmlHead.headers.get("content-security-policy") || "";
  assert.ok(summary.cspHeader.includes("style-src 'self'"), "Missing strict style-src 'self' on Hosted Preview");
  const swJsText = await (await fetch(`${ORIGIN}/sw.js`)).text();
  summary.assetRelease = swJsText.match(/const\s+RELEASE\s*=\s*"([^"]+)"/)?.[1] || "";
  assert.equal(summary.assetRelease, "20261201-aeris-p9-final-v1");

  // 2. Register synthetic P9 preview accounts (leaves existing 7 accounts untouched)
  const freeAcc = await registerUser(USERS.free);
  const vipAcc = await registerUser(USERS.vip);
  const admAcc = await registerUser(USERS.admin);

  const nowIso = new Date().toISOString();
  const futureIso = new Date(Date.now() + 7 * 86400 * 1000).toISOString();
  const safeId = (s) => s.replace(/[^a-zA-Z0-9_-]/g, "");
  d1Exec(`INSERT INTO task18_admin_roles (user_id, role, granted_by_user_id, granted_by_username, granted_at, updated_at) VALUES ('${safeId(admAcc.id)}', 'admin', '822ce851-0d56-45fd-adb9-9bce2604246b', 'v63p1_admin', '${nowIso}', '${nowIso}')`);
  d1Exec(`INSERT INTO task13_user_memberships (id, user_id, plan_code, starts_at, expires_at, is_lifetime, status, source, source_ref, created_by, created_at, updated_at) VALUES ('p9-mem-${RUN_TAG}', '${safeId(vipAcc.id)}', 'all_access_lifetime', '${nowIso}', '${futureIso}', 1, 'active', 'admin', 'p9-hosted-${RUN_TAG}', 'p9-hosted', '${nowIso}', '${nowIso}')`);

  // 3. Direct API timing benchmark (distinguishing cold/warm worker + API response)
  for (let i = 0; i < 4; i += 1) {
    const r = await apiJson("/api/admin/users?page=1&limit=30", { token: admAcc.session });
    assert.equal(r.status, 200);
    summary.hostedPerf.apiDirectBench.adminUsers = summary.hostedPerf.apiDirectBench.adminUsers || [];
    summary.hostedPerf.apiDirectBench.adminUsers.push(r.elapsedMs);
  }
  summary.rbacChecks.guestAdminUsers = (await apiJson("/api/admin/users")).status;
  summary.rbacChecks.freeAdminUsers = (await apiJson("/api/admin/users", { token: freeAcc.session })).status;
  summary.rbacChecks.vipAdminUsers = (await apiJson("/api/admin/users", { token: vipAcc.session })).status;
  summary.rbacChecks.delegatedAdminUsers = (await apiJson("/api/admin/users", { token: admAcc.session })).status;
  summary.rbacChecks.delegatedAdminRoles = (await apiJson("/api/admin/roles", { token: admAcc.session })).status;
  summary.rbacChecks.delegatedFeatureFlags = (await apiJson("/api/admin/feature-flags", { token: admAcc.session })).status;
  assert.equal(summary.rbacChecks.guestAdminUsers, 401);
  assert.equal(summary.rbacChecks.freeAdminUsers, 403);
  assert.equal(summary.rbacChecks.vipAdminUsers, 403);
  assert.equal(summary.rbacChecks.delegatedAdminUsers, 200);
  assert.equal(summary.rbacChecks.delegatedAdminRoles, 403);
  assert.equal(summary.rbacChecks.delegatedFeatureFlags, 200);

  // 4. Guest + Free user browser check (1440px)
  currentPage = await openPage({ cdpUrl, baseUrl: ORIGIN, width: 1440, height: 900, mobile: false });
  await installCspHook(currentPage);
  await currentPage.navigate("/");
  await currentPage.waitFor("document.documentElement.dataset.bootState === 'ready' && !document.querySelector('#entryScreen')", 35_000, "hosted public home");
  summary.guestChecks.publicTitle = await currentPage.evaluate("document.getElementById('publicHomeTitle')?.textContent?.trim() || ''");
  await currentPage.navigate("/admin");
  await currentPage.waitFor("location.pathname === '/login'", 15_000, "hosted guest /admin -> /login");
  summary.guestChecks.adminRedirectedToLogin = true;

  await signInBrowser(currentPage, USERS.free);
  await currentPage.click("#v3Sidebar [data-v3-nav='recharge']");
  await currentPage.waitFor("location.pathname === '/recharge' && document.querySelectorAll('#membershipRecommendedPlanList [data-card-family]').length === 3", 20_000);
  await currentPage.click("#membershipShowAllPlansBtn");
  await delay(460);
  summary.vipModuleChecks.freeRechargeCardsExpanded = await currentPage.evaluate("document.querySelectorAll('#membershipRecommendedPlanList [data-card-family]').length");
  assert.equal(summary.vipModuleChecks.freeRechargeCardsExpanded, 4);
  summary.cspViolations.push(...(await currentPage.evaluate("window.__p9HostedCsp || []")));
  summary.runtimeErrors.push(...currentPage.runtimeErrors);
  await Promise.race([currentPage.close().catch(() => {}), delay(2000)]);
  currentPage = null;

  // 5. Delegated Admin hosted performance decomposition + 1440/390 screenshots
  currentPage = await openPage({ cdpUrl, baseUrl: ORIGIN, width: 1440, height: 900, mobile: false });
  await installCspHook(currentPage);
  await signInBrowser(currentPage, USERS.admin);

  for (let i = 0; i < 2; i += 1) {
    await currentPage.send("Page.navigate", { url: "about:blank" });
    await delay(120);
    const t0 = Date.now();
    await currentPage.send("Page.navigate", { url: `${ORIGIN}/admin` });
    await currentPage.waitFor("document.readyState !== 'loading' && Boolean(document.getElementById('adminPanel'))", 30_000, "hosted cold firstVisual");
    const firstVisualMs = Date.now() - t0;
    await currentPage.waitFor("location.pathname === '/admin' && !document.getElementById('adminPanel')?.classList.contains('hidden')", 30_000, "hosted cold container");
    const containerVisibleMs = Date.now() - t0;
    await currentPage.waitFor("Boolean(document.querySelector('#adminUsersTab')) && !document.querySelector('#adminUsersTab').disabled && Boolean(document.querySelector('#adminUserSearch'))", 30_000, "hosted cold controls");
    const controlsInteractiveMs = Date.now() - t0;
    await currentPage.waitFor("document.querySelectorAll('#adminUserList [data-user-id]').length >= 7", 30_000, "hosted cold users");
    const dataReadyMs = Date.now() - t0;
    const timings = await currentPage.evaluate(`(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const apis = performance.getEntriesByType('resource')
        .filter(e => e.name.includes('/api/'))
        .map(e => ({ path: new URL(e.name).pathname, start: Math.round(e.startTime), ttfb: Math.round(e.responseStart - e.requestStart), total: Math.round(e.responseEnd - e.startTime) }));
      return {
        navTtfbMs: nav ? Math.round(nav.responseStart - nav.requestStart) : null,
        navDomContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
        navLoadMs: nav ? Math.round(nav.loadEventEnd) : null,
        apis,
      };
    })()`);
    summary.hostedPerf.coldAdminRuns.push({ run: i, firstVisualMs, containerVisibleMs, controlsInteractiveMs, dataReadyMs, timings });
  }

  // Warm in-app home -> admin switches on Hosted Preview
  for (let i = 0; i < 3; i += 1) {
    await currentPage.click("#v3Sidebar [data-v3-nav='home']");
    await currentPage.waitFor("!document.getElementById('publicHome').classList.contains('hidden')", 15_000);
    await delay(200);
    const t0 = Date.now();
    await currentPage.click("#v3Sidebar [data-v3-nav='admin']");
    await currentPage.waitFor("!document.getElementById('adminPanel').classList.contains('hidden')", 15_000);
    const containerVisibleMs = Date.now() - t0;
    await currentPage.waitFor("document.documentElement.dataset.workspaceMount === 'ready' && !document.querySelector('#adminUsersTab').disabled", 15_000);
    const controlsInteractiveMs = Date.now() - t0;
    await currentPage.waitFor("document.querySelectorAll('#adminUserList [data-user-id]').length >= 7", 15_000);
    const dataReadyMs = Date.now() - t0;
    summary.hostedPerf.warmAdminRuns.push({ run: i, containerVisibleMs, controlsInteractiveMs, dataReadyMs });
  }

  await currentPage.evaluate("document.getElementById('dismissVersionNoticeBtn')?.click()");
  await delay(150);
  const overflow1440 = await currentPage.evaluate("document.documentElement.scrollWidth - window.innerWidth");
  assert.ok(overflow1440 <= 1, `Hosted admin 1440 overflow=${overflow1440}`);
  await snap(currentPage, "hosted-admin-1440.png");

  await currentPage.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await delay(200);
  const overflow390 = await currentPage.evaluate("document.documentElement.scrollWidth - window.innerWidth");
  assert.ok(overflow390 <= 1, `Hosted admin 390 overflow=${overflow390}`);
  await snap(currentPage, "hosted-admin-390.png");

  summary.cspViolations.push(...(await currentPage.evaluate("window.__p9HostedCsp || []")));
  summary.runtimeErrors.push(...currentPage.runtimeErrors);
  await Promise.race([currentPage.close().catch(() => {}), delay(2000)]);
  currentPage = null;

  // 6. VIP user hosted spot-check across modules + screenshots
  currentPage = await openPage({ cdpUrl, baseUrl: ORIGIN, width: 1440, height: 900, mobile: false });
  await installCspHook(currentPage);
  await signInBrowser(currentPage, USERS.vip);
  await snap(currentPage, "hosted-home-1440.png");
  for (const [navKey, readySel] of [
    ["finance", "#financePage"],
    ["tools", "#toolsPanel"],
    ["language", "#projectPicker"],
    ["workflows", "#workflowWorkspace"],
    ["transfer", "#transferPage"],
    ["account", "#accountModal"],
    ["recharge", "#membershipModal"],
  ]) {
    await currentPage.click(`#v3Sidebar [data-v3-nav='${navKey}']`);
    await currentPage.waitFor(`!document.querySelector(${JSON.stringify(readySel)}).classList.contains('hidden')`, 20_000, `hosted vip ${navKey}`);
    await delay(180);
    const overflow = await currentPage.evaluate("document.documentElement.scrollWidth - window.innerWidth");
    assert.ok(overflow <= 1, `Hosted VIP ${navKey} overflow=${overflow}`);
    summary.vipModuleChecks[navKey] = { visible: true, overflowPx: overflow };
  }
  await snap(currentPage, "hosted-recharge-1440.png");
  summary.cspViolations.push(...(await currentPage.evaluate("window.__p9HostedCsp || []")));
  summary.runtimeErrors.push(...currentPage.runtimeErrors);

  assert.deepEqual(summary.cspViolations, [], `Hosted CSP violations: ${JSON.stringify(summary.cspViolations)}`);
  assert.deepEqual(summary.runtimeErrors, [], `Hosted runtime errors: ${JSON.stringify(summary.runtimeErrors)}`);

  await writeFile(path.join(EVIDENCE_DIR, "hosted-preview.json"), JSON.stringify(summary, null, 2) + "\n", "utf8");
  console.log(JSON.stringify({
    status: "PASS",
    origin: ORIGIN,
    preservedStatuses: summary.preservedStatuses,
    assetRelease: summary.assetRelease,
    coldAdminControlsMs: summary.hostedPerf.coldAdminRuns.map((r) => r.controlsInteractiveMs),
    coldAdminDataMs: summary.hostedPerf.coldAdminRuns.map((r) => r.dataReadyMs),
    warmAdminControlsMs: summary.hostedPerf.warmAdminRuns.map((r) => r.controlsInteractiveMs),
    warmAdminDataMs: summary.hostedPerf.warmAdminRuns.map((r) => r.dataReadyMs),
    apiDirectAdminUsersMs: summary.hostedPerf.apiDirectBench.adminUsers,
    cspViolations: summary.cspViolations.length,
  }, null, 2));
} finally {
  if (currentPage) await Promise.race([currentPage.close().catch(() => {}), delay(2000)]);
  if (chromeProc && chromeProc.exitCode === null) chromeProc.kill();
  await rm(chromeProfile, { recursive: true, force: true, maxRetries: 6, retryDelay: 250 }).catch(() => {});
  // Always clean up only temporary p9_hosted_* test rows so existing preview accounts/data stay untouched.
  try {
    d1Exec(`DELETE FROM task18_admin_roles WHERE user_id IN (SELECT id FROM task12_users WHERE username LIKE 'p9_hosted_%');\nDELETE FROM task12_users WHERE username LIKE 'p9_hosted_%'`);
  } catch (cleanupErr) {
    console.error("Cleanup warning:", cleanupErr.message);
  }
}
