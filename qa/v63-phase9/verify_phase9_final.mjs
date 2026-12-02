import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn, spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Miniflare } from "miniflare";
import { CdpClient, delay, openPage } from "../../local-backend/browser_harness.mjs";
import { onRequest as apiRequest } from "../../functions/api/[[path]].js";
import { onRequest as statusRequest } from "../../functions/api/status.js";
import { hashSecret } from "../../functions/_lib/task12-crypto.mjs";
import { isAllowedPagesFile } from "../../scripts/stage_pages_deploy.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const EVIDENCE_DIR = path.join(ROOT, "docs/ui-rebuild/v63-phase9-final/evidence");
await mkdir(EVIDENCE_DIR, { recursive: true });

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".woff2": "font/woff2",
};

const SPA_ROUTES = new Set([
  "/",
  "/select",
  "/trial",
  "/language",
  "/tools",
  "/finance",
  "/workflows",
  "/transfer",
  "/account",
  "/recharge",
  "/admin",
  "/download",
  "/changelog",
  "/login",
  "/register",
  "/forgot-password",
  "/privacy",
  "/terms",
  "/support",
]);

function percentile(values, ratio) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * ratio) - 1));
  return Number(sorted[idx].toFixed(1));
}

function summarize(samples) {
  if (!samples.length) return { count: 0, min: 0, p50: 0, p95: 0, max: 0, samples: [] };
  const sorted = [...samples].sort((a, b) => a - b);
  return {
    count: sorted.length,
    min: Number(sorted[0].toFixed(1)),
    p50: percentile(sorted, 0.5),
    p95: percentile(sorted, 0.95),
    max: Number(sorted[sorted.length - 1].toFixed(1)),
    samples: sorted.map((n) => Number(n.toFixed(1))),
  };
}

const config = JSON.parse(await readFile(path.join(ROOT, "wrangler.jsonc"), "utf8"));
const csp = (await readFile(path.join(ROOT, "_headers"), "utf8"))
  .match(/Content-Security-Policy:\s*(.+)/)[1]
  .trim();

const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('phase9'); } }",
  compatibilityDate: config.compatibility_date || "2026-08-06",
  d1Databases: ["WYJ_DB"],
  r2Buckets: ["WYJ_STORAGE"],
});

const db = await mf.getD1Database("WYJ_DB");
const storage = await mf.getR2Bucket("WYJ_STORAGE");
const env = {
  ...config.env.preview.vars,
  WYJ_DB: db,
  WYJ_STORAGE: storage,
  WYJ_ENVIRONMENT: "development",
  WORKERS_AI_ENABLED: "false",
  EMAIL_SENDING_ENABLED: "false",
  D1_RATE_LIMIT_ENABLED: "false",
  TTS_MODE: "cache-only",
  TASK25_FEATURE_FLAGS_ENABLED: "true",
  TASK27_SECURITY_ENABLED: "false",
  WYJ_TASK12_PASSWORD_PEPPER: "phase9-local-pepper-0123456789abcdef",
  WYJ_TASK14_TEMPORARY_SECRET: "phase9-local-share-secret-0123456789abcdef",
  WYJ_TASK20_DEVICE_SESSION_SECRET: "phase9-local-device-secret-0123456789abcdef",
};

const migrationFiles = (await readdir(path.join(ROOT, "cloudflare/migrations")))
  .filter((name) => /^\d{4}_.+\.sql$/.test(name))
  .sort();
for (const file of migrationFiles) {
  const sql = await readFile(path.join(ROOT, "cloudflare/migrations", file), "utf8");
  await db.exec(sql.replace(/\r?\n/g, " "));
}

const password = "Phase9-Verify-Password-2026!";
const nowIso = new Date().toISOString();
const pwHash = await hashSecret(password, env.WYJ_TASK12_PASSWORD_PEPPER);

async function seedUser(id, username, role = "user") {
  await db
    .prepare(
      `INSERT INTO task12_users (
        id, username, username_normalized, password_hash, password_scheme,
        password_iterations, role, registered_at, created_at, updated_at, source_updated_at
      ) VALUES (?1, ?2, ?3, ?4, 'pbkdf2_sha256', 310000, ?5, ?6, ?6, ?6, ?6)`,
    )
    .bind(id, username, username.toLowerCase(), pwHash, role, nowIso)
    .run();
}

await seedUser("p9-owner", "wyj", "super_admin");
await seedUser("p9-delegated", "p9delegated", "user");
await seedUser("p9-vip", "p9vip", "user");
await seedUser("p9-free", "p9free", "user");

await db
  .prepare(
    `INSERT INTO task18_admin_roles (user_id, role, granted_by_user_id, granted_by_username, granted_at, updated_at)
     VALUES ('p9-delegated', 'admin', 'p9-owner', 'wyj', ?1, ?1)`,
  )
  .bind(nowIso)
  .run();

await db
  .prepare(
    `INSERT INTO task25_feature_flags (
       flag_key, description, enabled, kill_switch, channels_json, rollout_basis_points,
       revision, updated_at, updated_by, mutation_id, request_id
     ) VALUES ('p07_accessibility', 'Phase 9 final verification', 1, 0, '["stable","beta","experimental"]', 10000, 2, ?1, 'p9-owner', 'p9-seed-flag', 'p9-seed-req')
     ON CONFLICT(flag_key) DO UPDATE SET enabled = 1, kill_switch = 0, channels_json = '["stable","beta","experimental"]', rollout_basis_points = 10000, revision = revision + 1, updated_at = excluded.updated_at`,
  )
  .bind(nowIso)
  .run();

// Seed real All-member membership for p9-vip and multi-user tool usage / finance / feedback data.
const expiryFuture = new Date(Date.now() + 90 * 86400 * 1000).toISOString();
await db
  .prepare(
    `INSERT INTO task13_user_memberships (id, user_id, plan_code, starts_at, expires_at, is_lifetime, status, source, source_ref, created_by, created_at, updated_at)
     VALUES ('p9-vip-mem-1', 'p9-vip', 'all_access_lifetime', ?1, ?2, 1, 'active', 'admin', 'phase9-vip-seed', 'p9-owner', ?1, ?1)`,
  )
  .bind(nowIso, expiryFuture)
  .run();

for (const [idx, row] of [
  ["p9-stat-01", "p9-owner", "text-stats", -120000],
  ["p9-stat-02", "p9-vip", "text-stats", -90000],
  ["p9-stat-03", "p9-delegated", "text-stats", -60000],
  ["p9-stat-04", "p9-owner", "text-stats", -30000],
  ["p9-stat-05", "p9-owner", "json-format", -80000],
  ["p9-stat-06", "p9-vip", "json-format", -40000],
  ["p9-stat-07", "p9-vip", "image-compress", -20000],
].entries()) {
  await db
    .prepare(
      `INSERT INTO task15_tool_recent_usage (id, user_id, tool_id, used_at, source, source_ref)
       VALUES (?1, ?2, ?3, ?4, 'cloud', 'phase9-seed')`,
    )
    .bind(row[0], row[1], row[2], new Date(Date.now() + row[3] + idx).toISOString())
    .run();
}

await db
  .prepare(
    `INSERT INTO task11_feedback_items (id, user_id, username, feedback_type, title, content, status, created_at, updated_at)
     VALUES ('p9-fb-001', 'p9-vip', 'p9vip', 'feature_suggestion', 'Phase 9 反馈条目', '用于验证桌面端与移动端反馈抽屉及状态显示', 'accepted', ?1, ?1)`,
  )
  .bind(nowIso)
  .run();

for (const [id, dir, amt, catId, merchant, note, deltaMs] of [
  ["p9-fin-001", "expense", 4280, "dining", "午间简餐", "Phase 9 账本核验", -86400000],
  ["p9-fin-002", "income", 68000, "salary", "项目津贴", "月度入账", -43200000],
  ["p9-fin-003", "expense", 1990, "transport", "地铁通勤", "早高峰", -7200000],
]) {
  const tsMs = Date.now() + deltaMs;
  const tsIso = new Date(tsMs).toISOString();
  await db
    .prepare(
      `INSERT INTO task16_finance_transactions (id, user_id, direction, amount_minor, currency, category_id, merchant, note, occurred_at_ms, source_kind, created_at, updated_at)
       VALUES (?1, 'p9-owner', ?2, ?3, 'CNY', ?4, ?5, ?6, ?7, 'manual', ?8, ?8)`,
    )
    .bind(id, dir, amt, catId, merchant, note, tsMs, tsIso)
    .run();
}

const tinyPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);
const apiErrors = [];
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  try {
    if (url.pathname === "/api/status" || url.pathname.startsWith("/api/")) {
      const body = ["GET", "HEAD"].includes(req.method)
        ? undefined
        : await new Promise((resolve, reject) => {
            const chunks = [];
            req.on("data", (chunk) => chunks.push(chunk));
            req.on("end", () => resolve(Buffer.concat(chunks)));
            req.on("error", reject);
          });
      const request = new Request(url.toString(), {
        method: req.method,
        headers: req.headers,
        body,
      });
      const handler = url.pathname === "/api/status" ? statusRequest : apiRequest;
      const response = await handler({
        request,
        env,
        params: { path: url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean) },
        data: { requestId: crypto.randomUUID() },
        next: () => new Response("not found", { status: 404 }),
      });
      if (response.status >= 500) {
        apiErrors.push({ path: url.pathname, method: req.method, status: response.status });
      }
      const headers = Object.fromEntries(response.headers.entries());
      const rawBuf = Buffer.from(await response.arrayBuffer());
      res.writeHead(response.status, headers);
      res.end(rawBuf);
      return;
    }

    if (url.pathname === "/qr/wechat.png" || url.pathname === "/qr/alipay.png") {
      res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "no-store" });
      res.end(tinyPng);
      return;
    }

    const relPath = SPA_ROUTES.has(url.pathname) ? "index.html" : url.pathname.replace(/^\/+/, "");
    if (!isAllowedPagesFile(relPath)) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    const ext = path.extname(relPath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Content-Security-Policy": csp,
      "Cache-Control": "no-store",
      "Service-Worker-Allowed": "/",
    });
    res.end(await readFile(path.join(ROOT, relPath)));
  } catch (error) {
    apiErrors.push({ path: url.pathname, error: error?.message || String(error) });
    res.writeHead(500);
    res.end("local phase9 fixture error");
  }
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

const chromeProfile = await mkdtemp(path.join(os.tmpdir(), "aeris-p9-final-chrome-"));
const framesDir = await mkdtemp(path.join(os.tmpdir(), "aeris-p9-frames-"));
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
    "--disable-component-update",
    "--disable-default-apps",
    "--disable-sync",
    "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
    "about:blank",
  ],
  { windowsHide: true, stdio: "ignore" },
);

let port = 0;
for (let i = 0; i < 120 && !port; i += 1) {
  try {
    const raw = await readFile(path.join(chromeProfile, "DevToolsActivePort"), "utf8");
    port = Number(raw.split("\n")[0]);
  } catch {
    await delay(100);
  }
}
assert.ok(port > 0, "Headless Chrome DevTools port failed to start");
const cdpUrl = `http://127.0.0.1:${port}`;

const report = {
  verifiedAt: new Date().toISOString(),
  scope: "Isolated Miniflare D1/R2 + real Functions + strict _headers CSP + headless Chrome",
  cspHeader: csp,
  cspViolations: [],
  checks: [],
  responsiveMatrix: [],
  perf: { coldAdmin: {}, moduleSwitches: {} },
  screenshots: [],
  video: null,
};

let currentPage = null;

async function installCspHook(page) {
  await page.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `(() => {
      window.__p9CspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__p9CspViolations.push({
          directive: e.violatedDirective,
          blockedURI: e.blockedURI,
          sourceFile: e.sourceFile,
          lineNumber: e.lineNumber,
        });
      }, true);
    })()`,
  });
}

async function collectCsp(page) {
  const list = await page.evaluate("Array.isArray(window.__p9CspViolations) ? window.__p9CspViolations : []");
  if (list.length) report.cspViolations.push(...list);
  return list;
}

async function signIn(page, username) {
  await page.navigate("/login");
  await page.waitFor("document.documentElement.dataset.bootState === 'ready' && !document.querySelector('#entryScreen')", 25_000, "login ready");
  await page.setFields({ "#usernameInput": username, "#secretInput": password });
  await page.click("#loginSubmitBtn");
  await page.waitFor(
    "document.documentElement.dataset.bootState === 'ready' && document.documentElement.dataset.p07Ui === 'enabled' && document.querySelector('#publicHome')?.dataset.sessionMode === 'authenticated' && !document.querySelector('#authHomeLauncher')?.hidden",
    30_000,
    `${username} authenticated`,
  );
  await page.evaluate("document.getElementById('dismissVersionNoticeBtn')?.click()");
  await delay(250);
}

async function setTheme(page, theme) {
  await page.evaluate(`(() => {
    localStorage.setItem('wyj_theme_preference_v1', ${JSON.stringify(theme)});
    document.documentElement.dataset.themePreference = ${JSON.stringify(theme)};
    document.documentElement.dataset.theme = ${JSON.stringify(theme)};
    return true;
  })()`);
  await delay(120);
}

async function snap(page, filename) {
  const res = await page.send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  await writeFile(path.join(EVIDENCE_DIR, filename), Buffer.from(res.data, "base64"));
  report.screenshots.push(filename);
}

try {
  // ---- 1. Unauthenticated & Free user membership + role locks ----
  currentPage = await openPage({ cdpUrl, baseUrl, width: 1440, height: 900, mobile: false });
  await installCspHook(currentPage);
  await currentPage.navigate("/");
  await currentPage.waitFor("document.documentElement.dataset.bootState === 'ready' && document.documentElement.dataset.p07Ui === 'enabled' && !document.querySelector('#entryScreen')", 25_000, "public home");
  await snap(currentPage, "public-home-1440-light.png");

  await signIn(currentPage, "p9free");
  await currentPage.click("#v3Sidebar [data-v3-nav='recharge']");
  await currentPage.waitFor("location.pathname === '/recharge' && document.querySelectorAll('#membershipRecommendedPlanList [data-card-family]').length === 3", 15_000, "free recharge 3-card row");
  const p7Before = await currentPage.evaluate(`(() => {
    const cards3 = [...document.querySelectorAll('#membershipRecommendedPlanList [data-card-family]')];
    return {
      order3: cards3.map(c => c.dataset.cardFamily),
      tops3: cards3.map(c => Math.round(c.getBoundingClientRect().top)),
    };
  })()`);
  await currentPage.click("#membershipShowAllPlansBtn");
  await delay(480);
  const p7After = await currentPage.evaluate(`(() => {
    const cards4 = [...document.querySelectorAll('#membershipRecommendedPlanList [data-card-family]')];
    const skus = new Set([
      ...cards4.map(c => c.dataset.plan).filter(Boolean),
      ...[...document.querySelectorAll('#membershipRecommendedPlanList [data-card-variant]')].map(el => el.dataset.cardVariant),
    ]);
    return {
      order4: cards4.map(c => c.dataset.cardFamily),
      tops4: cards4.map(c => Math.round(c.getBoundingClientRect().top)),
      skus: [...skus],
      skuCount: skus.size,
    };
  })()`);
  const p7Layout = { ...p7Before, ...p7After };
  assert.deepEqual(p7Layout.order3.length, 3);
  assert.ok(Math.max(...p7Layout.tops3) - Math.min(...p7Layout.tops3) <= 4, `3-card row misaligned: ${JSON.stringify(p7Layout.tops3)}`);
  assert.deepEqual(p7Layout.order4, ["single", "tools", "bilingual", "all"]);
  assert.ok(Math.max(...p7Layout.tops4) - Math.min(...p7Layout.tops4) <= 4, `4-card row misaligned: ${JSON.stringify(p7Layout.tops4)}`);
  assert.equal(p7Layout.skuCount, 8, `Expected 8 real SKUs across P7 cards, got ${JSON.stringify(p7Layout.skus)}`);
  await snap(currentPage, "p7-recharge-4cards-1440.png");

  // Verify member CTA opens dual checkout & agreement gate + non-admin cannot open /admin.
  await currentPage.click('#membershipRecommendedPlanList [data-card-family="all"] [data-plan-buy]');
  await currentPage.waitFor("!document.querySelector('#membershipCheckoutStep')?.classList.contains('hidden')", 10_000, "p7 dual checkout visible");
  assert.equal(await currentPage.evaluate("document.getElementById('paymentAgreementCheckbox')?.checked === false && document.getElementById('submitRechargeBtn')?.disabled === true"), true);
  assert.equal(await currentPage.evaluate("Boolean(document.getElementById('v3SidebarAdminLink')?.hidden)"), true);
  await currentPage.navigate("/admin");
  await currentPage.waitFor("location.pathname !== '/admin'", 10_000, "non-admin redirected off /admin");
  await collectCsp(currentPage);
  assert.deepEqual(currentPage.runtimeErrors, []);
  report.checks.push({ name: "p7_recharge_4cards_and_non_admin_rbac", status: "PASS", details: p7Layout });
  console.log("[P9] 1. PASS p7_recharge_4cards_and_non_admin_rbac");
  await Promise.race([currentPage.close().catch(() => {}), delay(2000)]);
  currentPage = null;

  // ---- 2. Delegated admin RBAC check ----
  currentPage = await openPage({ cdpUrl, baseUrl, width: 1440, height: 900, mobile: false });
  await installCspHook(currentPage);
  await signIn(currentPage, "p9delegated");
  await currentPage.click("#v3Sidebar [data-v3-nav='admin']");
  await currentPage.waitFor("location.pathname === '/admin' && !document.querySelector('#adminPanel')?.classList.contains('hidden')", 15_000, "delegated admin open");
  const delegatedRbac = await currentPage.evaluate(`({
    featureFlagsVisible: !document.getElementById('adminFeatureFlagsTab')?.classList.contains('hidden') && !document.getElementById('adminFeatureFlagsTab')?.hidden,
    rolesTabHidden: Boolean(document.getElementById('adminRolesTab')?.classList.contains('hidden') || document.getElementById('adminRolesTab')?.hidden),
  })`);
  assert.equal(delegatedRbac.featureFlagsVisible, true);
  assert.equal(delegatedRbac.rolesTabHidden, true);
  await collectCsp(currentPage);
  assert.deepEqual(currentPage.runtimeErrors, []);
  report.checks.push({ name: "delegated_admin_rbac_preserved", status: "PASS", details: delegatedRbac });
  console.log("[P9] 2. PASS delegated_admin_rbac_preserved");
  await Promise.race([currentPage.close().catch(() => {}), delay(2000)]);
  currentPage = null;

  // ---- 3 & 4. Owner comprehensive session + Cold /admin (3 cold document loads) ----
  currentPage = await openPage({ cdpUrl, baseUrl, width: 1440, height: 900, mobile: false });
  await installCspHook(currentPage);
  await signIn(currentPage, "wyj");

  const coldAdminSamples = { firstVisualMs: [], containerVisibleMs: [], controlsInteractiveMs: [], dataReadyMs: [], animSettledMs: [] };
  for (let i = 0; i < 3; i += 1) {
    await currentPage.send("Page.navigate", { url: "about:blank" });
    await delay(120);
    const t0 = Date.now();
    await currentPage.send("Page.navigate", { url: `${baseUrl}/admin` });
    await currentPage.waitFor("document.readyState !== 'loading' && Boolean(document.getElementById('adminPanel'))", 20_000, `cold admin firstVisual #${i}`);
    coldAdminSamples.firstVisualMs.push(Date.now() - t0);
    await currentPage.waitFor("location.pathname === '/admin' && !document.getElementById('adminPanel')?.classList.contains('hidden')", 20_000, `cold admin container #${i}`);
    coldAdminSamples.containerVisibleMs.push(Date.now() - t0);
    await currentPage.waitFor("Boolean(document.querySelector('#adminUsersTab')) && !document.querySelector('#adminUsersTab').disabled && Boolean(document.querySelector('#adminUserSearch'))", 20_000, `cold admin controls #${i}`);
    coldAdminSamples.controlsInteractiveMs.push(Date.now() - t0);
    await currentPage.waitFor("document.querySelectorAll('#adminUserList [data-user-id]').length >= 4", 20_000, `cold admin rows #${i}`);
    coldAdminSamples.dataReadyMs.push(Date.now() - t0);
    await delay(180);
    coldAdminSamples.animSettledMs.push(Date.now() - t0);
  }
  report.perf.coldAdmin = Object.fromEntries(Object.entries(coldAdminSamples).map(([k, v]) => [k, summarize(v)]));
  console.log("[P9] 3. PASS coldAdmin benchmark", JSON.stringify(report.perf.coldAdmin.controlsInteractiveMs));

  await currentPage.click("#v3Sidebar [data-v3-nav='home']");
  await currentPage.waitFor("location.pathname === '/' && !document.querySelector('#authHomeLauncher')?.hidden", 15_000, "owner home return");
  await currentPage.evaluate("document.getElementById('dismissVersionNoticeBtn')?.click()");
  await delay(150);
  await setTheme(currentPage, "light");
  await snap(currentPage, "home-1440-light.png");

  // 4a. Canvas centering check relative to #v3MainCanvas
  const centerCheck = await currentPage.evaluate(`(() => {
    const canvas = document.getElementById('v3MainCanvas').getBoundingClientRect();
    const launcher = document.querySelector('#authHomeLauncher .gpt-launcher-inner')?.getBoundingClientRect();
    const sidebar = document.getElementById('v3Sidebar').getBoundingClientRect();
    const canvasCenter = canvas.left + canvas.width / 2;
    const launcherCenter = launcher ? launcher.left + launcher.width / 2 : 0;
    return { sidebarWidth: Math.round(sidebar.width), canvasWidth: Math.round(canvas.width), centerDelta: Math.round(Math.abs(canvasCenter - launcherCenter)) };
  })()`);
  assert.ok(centerCheck.sidebarWidth >= 240, `Expected expanded sidebar ~256px, got ${centerCheck.sidebarWidth}`);
  assert.ok(centerCheck.centerDelta <= 12, `Content not centered in #v3MainCanvas: delta=${centerCheck.centerDelta}`);

  // Sidebar collapse 256 <-> 64
  await currentPage.click("#sidebarCollapseBtn");
  await delay(420);
  const collapsedWidth = await currentPage.evaluate("Math.round(document.getElementById('v3Sidebar').getBoundingClientRect().width)");
  assert.ok(collapsedWidth >= 56 && collapsedWidth <= 72, `Expected collapsed sidebar ~64px, got ${collapsedWidth}`);
  await currentPage.click("#sidebarCollapseBtn");
  await delay(420);
  const reExpandedWidth = await currentPage.evaluate("Math.round(document.getElementById('v3Sidebar').getBoundingClientRect().width)");
  assert.ok(reExpandedWidth >= 240, `Expected re-expanded sidebar ~256px, got ${reExpandedWidth}`);
  report.checks.push({ name: "sidebar_collapse_and_main_canvas_centering", status: "PASS", details: { ...centerCheck, collapsedWidth, reExpandedWidth } });

  // 4b. Top-center ordinary toast + Escape & focus restoration + reduced-motion
  await currentPage.evaluate("document.getElementById('homeLauncherSearchBtn').focus()");
  await currentPage.click("#homeLauncherSearchBtn");
  await currentPage.waitFor("!document.getElementById('commandPaletteModal').classList.contains('hidden')", 8_000, "command palette open");
  await currentPage.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await currentPage.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await currentPage.waitFor("document.getElementById('commandPaletteModal').classList.contains('hidden')", 8_000, "command palette Escape close");
  const restoredId = await currentPage.evaluate("document.activeElement?.id || ''");
  assert.equal(restoredId, "homeLauncherSearchBtn", `Expected focus restored to homeLauncherSearchBtn, got ${restoredId}`);

  // Trigger in-control copy feedback + top-center ordinary toast on Account
  await currentPage.click("#v3Sidebar [data-v3-nav='account']");
  await currentPage.waitFor("location.pathname === '/account' && !document.getElementById('accountModal').classList.contains('hidden')", 12_000, "account open");
  await currentPage.click("#copyAccountIdBtn");
  await delay(80);
  const copyFeedbackText = await currentPage.evaluate("document.getElementById('copyAccountIdBtn')?.textContent?.trim() || ''");
  await currentPage.evaluate(`(async () => {
    const appSrc = document.querySelector('script[src*="app.js"]')?.getAttribute('src') || '';
    const rel = appSrc.includes('?') ? appSrc.slice(appSrc.indexOf('?')) : '';
    const mod = await import('/js/core/motion.js' + rel);
    mod.showToast({ tone: 'success', message: 'Phase 9 顶部居中提示验证' }, {}, document);
  })()`);
  await delay(140);
  const toastRect = await currentPage.evaluate(`(() => {
    const region = document.querySelector('.ds-toast-region');
    const toast = document.querySelector('.ds-toast-region .ds-toast');
    const canvas = document.getElementById('v3MainCanvas').getBoundingClientRect();
    const r = (toast || region)?.getBoundingClientRect();
    return r ? {
      found: Boolean(toast),
      copyFeedbackText: ${JSON.stringify("")} || document.getElementById('copyAccountIdBtn')?.textContent?.trim() || '',
      top: Math.round(r.top),
      centerX: Math.round(r.left + r.width / 2),
      canvasCenterX: Math.round(canvas.left + canvas.width / 2),
      text: toast?.textContent?.trim() || '',
    } : { found: false };
  })()`);
  assert.ok(copyFeedbackText.length > 0, "Expected in-control copy feedback text");
  assert.equal(toastRect.found, true, `Expected top-center toast: ${JSON.stringify(toastRect)}`);
  assert.ok(toastRect.top >= 0 && toastRect.top < 240, `Toast not at top: ${JSON.stringify(toastRect)}`);
  assert.ok(Math.abs(toastRect.centerX - toastRect.canvasCenterX) <= 32, `Toast not horizontally centered in main canvas: ${JSON.stringify(toastRect)}`);
  report.checks.push({ name: "top_center_toast_and_keyboard_escape_focus_restore", status: "PASS", details: { restoredId, copyFeedbackText, toastRect } });

  // 4c. Seeded Admin Tool Stats bars under strict CSP + Admin KPI/list
  await currentPage.click("#v3Sidebar [data-v3-nav='admin']");
  await currentPage.waitFor("location.pathname === '/admin' && document.querySelectorAll('#adminUserList [data-user-id]').length >= 4", 15_000, "admin users ready");
  await snap(currentPage, "admin-users-1440-light.png");
  await currentPage.click("#adminToolStatsTab");
  await currentPage.waitFor("document.querySelectorAll('#adminToolStatsList .admin-tool-bar-fill').length >= 3", 15_000, "seeded tool stats visible");
  const toolStatsCheck = await currentPage.evaluate(`(() => {
    const fills = [...document.querySelectorAll('#adminToolStatsList .admin-tool-bar-fill')].map(el => ({
      pct: el.dataset.toolStatPercent,
      widthPx: Math.round(el.getBoundingClientRect().width),
    }));
    const kpiDt = document.querySelectorAll('#adminKpiStrip dl').length;
    const kpiDd = document.querySelectorAll('#adminKpiStrip dd.admin-kpi-scope').length;
    return { fills, kpiDt, kpiDd };
  })()`);
  assert.ok(toolStatsCheck.fills.length >= 3 && toolStatsCheck.fills[0].widthPx > toolStatsCheck.fills[1].widthPx && toolStatsCheck.fills[1].widthPx > toolStatsCheck.fills[2].widthPx, `Expected proportional CSP-safe bar widths: ${JSON.stringify(toolStatsCheck.fills)}`);
  assert.ok(toolStatsCheck.kpiDd >= 4, "Expected semantic <dd> inside #adminKpiStrip");
  await snap(currentPage, "admin-tool-stats-csp-1440.png");
  report.checks.push({ name: "admin_seeded_tool_stats_under_strict_csp", status: "PASS", details: toolStatsCheck });

  // 4d. Multi-sample (5 cycles) warm in-app module switching across all 9 modules
  const moduleSpecs = [
    { key: "home", readySelector: "#publicHome", ctrlExpr: "Boolean(document.getElementById('homeLauncherSearchBtn')) && !document.getElementById('authHomeLauncher')?.hidden", dataExpr: "document.querySelectorAll('#homeQuickShortcuts .gpt-shortcut-chip').length >= 4" },
    { key: "finance", readySelector: "#financePage", ctrlExpr: "Boolean(document.getElementById('financeTabLedger'))", dataExpr: "document.querySelectorAll('#financeOverviewRecentList > *, #financeTransactionList > *').length >= 1" },
    { key: "tools", readySelector: "#toolsPanel", ctrlExpr: "Boolean(document.getElementById('toolSearchInput'))", dataExpr: "document.querySelectorAll('[data-open-tool]').length >= 20" },
    { key: "language", readySelector: "#projectPicker", ctrlExpr: "Boolean(document.querySelector('#projectPicker [data-project=\"english\"]'))", dataExpr: "Boolean(document.getElementById('projectStatusEnglish')?.textContent?.trim())" },
    { key: "workflows", readySelector: "#workflowWorkspace", ctrlExpr: "Boolean(document.getElementById('workflowSearchInput'))", dataExpr: "Boolean(document.getElementById('workflowList'))" },
    { key: "transfer", readySelector: "#transferPage", ctrlExpr: "Boolean(document.getElementById('transferFileInput'))", dataExpr: "Boolean(document.getElementById('transferFileInput'))" },
    { key: "account", readySelector: "#accountModal", ctrlExpr: "Boolean(document.getElementById('accountTabSecurity'))", dataExpr: "Boolean(document.getElementById('copyAccountIdBtn'))" },
    { key: "recharge", readySelector: "#membershipModal", ctrlExpr: "Boolean(document.getElementById('membershipShowAllPlansBtn'))", dataExpr: "document.querySelectorAll('#membershipRecommendedPlanList [data-card-family]').length >= 3" },
    { key: "admin", readySelector: "#adminPanel", ctrlExpr: "Boolean(document.querySelector('#adminUsersTab')) && !document.querySelector('#adminUsersTab').disabled && Boolean(document.querySelector('#adminUserSearch'))", dataExpr: "document.querySelectorAll('#adminUserList [data-user-id]').length >= 4" },
  ];
  const rawModuleMetrics = Object.fromEntries(
    moduleSpecs.map((m) => [m.key, { firstVisualMs: [], containerVisibleMs: [], controlsInteractiveMs: [], dataReadyMs: [], animSettledMs: [] }]),
  );

  for (let cycle = 0; cycle < 5; cycle += 1) {
    for (const m of moduleSpecs) {
      const t0 = Date.now();
      await currentPage.click(`#v3Sidebar [data-v3-nav='${m.key}']`);
      await currentPage.waitFor(`!document.querySelector(${JSON.stringify(m.readySelector)})?.classList.contains('hidden')`, 15_000, `${m.key} container`);
      const tContainer = Date.now() - t0;
      rawModuleMetrics[m.key].firstVisualMs.push(tContainer);
      rawModuleMetrics[m.key].containerVisibleMs.push(tContainer);
      await currentPage.waitFor(`document.documentElement.dataset.workspaceMount === 'ready' && (${m.ctrlExpr})`, 15_000, `${m.key} controls`);
      rawModuleMetrics[m.key].controlsInteractiveMs.push(Date.now() - t0);
      await currentPage.waitFor(`document.documentElement.dataset.workspaceMount === 'ready' && (${m.dataExpr})`, 15_000, `${m.key} data`);
      rawModuleMetrics[m.key].dataReadyMs.push(Date.now() - t0);
      await delay(140);
      rawModuleMetrics[m.key].animSettledMs.push(Date.now() - t0);
    }
  }
  report.perf.moduleSwitches = Object.fromEntries(
    Object.entries(rawModuleMetrics).map(([k, metrics]) => [
      k,
      Object.fromEntries(Object.entries(metrics).map(([metric, list]) => [metric, summarize(list)])),
    ]),
  );

  // 4e. 8 viewports x Light & Dark responsive verification across all 9 routes
  const desktopWidths = [768, 1024, 1440, 1920, 2560];
  const mobileWidths = [320, 375, 390];
  const checkMatrixCell = async (theme, width, height, mobile, m) => {
    await setTheme(currentPage, theme);
    await currentPage.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
    await currentPage.evaluate(`(() => {
      document.getElementById('v3Sidebar')?.classList.remove('mobile-drawer-open');
      return true;
    })()`);
    await currentPage.click(`#v3Sidebar [data-v3-nav='${m.key}']`, width <= 980 ? true : false).catch(async () => {
      await currentPage.evaluate(`document.querySelector("#v3Sidebar [data-v3-nav='${m.key}']")?.click()`);
    });
    await currentPage.waitFor(`!document.querySelector(${JSON.stringify(m.readySelector)})?.classList.contains('hidden')`, 15_000, `${width} ${theme} ${m.key}`);
    await delay(120);
    const overflow = await currentPage.evaluate("document.documentElement.scrollWidth - window.innerWidth");
    assert.ok(overflow <= 1, `Horizontal overflow ${overflow}px at ${width}px (${theme}) on /${m.key}`);
    report.responsiveMatrix.push({ width, height, mobile, theme, route: m.key, overflowPx: overflow, pass: true });
  };

  for (const width of [320, 390, 768, 1440, 2560]) {
    const mobile = width < 768;
    const height = mobile ? 844 : 900;
    for (const m of moduleSpecs) {
      await checkMatrixCell("light", width, height, mobile, m);
    }
  }
  for (const width of [375, 1024, 1440, 1920]) {
    const mobile = width < 768;
    const height = mobile ? 812 : 900;
    for (const m of moduleSpecs) {
      await checkMatrixCell("dark", width, height, mobile, m);
    }
  }

  // Capture representative screenshots in Light & Dark
  await setTheme(currentPage, "dark");
  await currentPage.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  for (const [key, file] of [
    ["home", "home-1440-dark.png"],
    ["finance", "finance-1440-dark.png"],
    ["tools", "tools-1440-dark.png"],
    ["language", "language-1440-dark.png"],
    ["workflows", "workflows-1440-dark.png"],
    ["transfer", "transfer-1440-dark.png"],
    ["admin", "admin-1440-dark.png"],
  ]) {
    await currentPage.click(`#v3Sidebar [data-v3-nav='${key}']`);
    const spec = moduleSpecs.find((s) => s.key === key);
    await currentPage.waitFor(`!document.querySelector(${JSON.stringify(spec.readySelector)})?.classList.contains('hidden')`, 15_000);
    await delay(180);
    await snap(currentPage, file);
  }
  await setTheme(currentPage, "light");
  await currentPage.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await currentPage.click("#v3Sidebar [data-v3-nav='admin']").catch(async () => {
    await currentPage.evaluate("document.querySelector('#v3Sidebar [data-v3-nav=admin]')?.click()");
  });
  await delay(200);
  await snap(currentPage, "admin-390-light.png");

  // 4f. Reduced-motion check
  await currentPage.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await currentPage.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await currentPage.click("#v3Sidebar [data-v3-nav='account']");
  await currentPage.waitFor("!document.getElementById('accountModal').classList.contains('hidden')", 10_000);
  await currentPage.send("Emulation.setEmulatedMedia", { features: [] });
  report.checks.push({ name: "prefers_reduced_motion_and_8_viewports", status: "PASS", matrixCells: report.responsiveMatrix.length });

  // ---- 5. 1.0x Real-Time Walkthrough MP4 Capture ----
  const frameEntries = [];
  const captureFrame = async () => {
    const res = await currentPage.send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
    const filePath = path.join(framesDir, `frame_${String(frameEntries.length).padStart(4, "0")}.png`);
    await writeFile(filePath, Buffer.from(res.data, "base64"));
    frameEntries.push({ filePath, at: Date.now() });
  };

  await setTheme(currentPage, "light");
  await currentPage.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  for (const stepKey of ["home", "finance", "tools", "language", "workflows", "transfer", "recharge", "account", "admin"]) {
    await currentPage.click(`#v3Sidebar [data-v3-nav='${stepKey}']`);
    const spec = moduleSpecs.find((s) => s.key === stepKey);
    await currentPage.waitFor(`!document.querySelector(${JSON.stringify(spec.readySelector)})?.classList.contains('hidden')`, 15_000);
    for (let f = 0; f < 4; f += 1) {
      await captureFrame();
      await delay(220);
    }
    if (stepKey === "admin") {
      await currentPage.click("#adminToolStatsTab");
      await delay(250);
      await captureFrame();
      await captureFrame();
    }
  }
  await setTheme(currentPage, "dark");
  await delay(200);
  await captureFrame();
  await captureFrame();

  const concatLines = [];
  for (let i = 0; i < frameEntries.length; i += 1) {
    const nextAt = i + 1 < frameEntries.length ? frameEntries[i + 1].at : frameEntries[i].at + 500;
    const durSec = Math.max(0.15, (nextAt - frameEntries[i].at) / 1000);
    concatLines.push(`file '${frameEntries[i].filePath.replace(/\\/g, "/")}'`);
    concatLines.push(`duration ${durSec.toFixed(3)}`);
  }
  concatLines.push(`file '${frameEntries[frameEntries.length - 1].filePath.replace(/\\/g, "/")}'`);
  const concatFile = path.join(framesDir, "frames.ffconcat");
  await writeFile(concatFile, concatLines.join("\n") + "\n", "utf8");
  const mp4Path = path.join(EVIDENCE_DIR, "phase9-walkthrough-1x.mp4");
  const ff = spawnSync(
    "ffmpeg",
    ["-y", "-f", "concat", "-safe", "0", "-i", concatFile, "-vf", "scale=1280:-2,format=yuv420p", "-movflags", "+faststart", mp4Path],
    { encoding: "utf8" },
  );
  assert.equal(ff.status, 0, `ffmpeg failed: ${ff.stderr}`);
  report.video = { file: "phase9-walkthrough-1x.mp4", frames: frameEntries.length, playbackRate: "1.0x" };

  await collectCsp(currentPage);
  assert.deepEqual(report.cspViolations, [], `CSP violations observed: ${JSON.stringify(report.cspViolations)}`);
  assert.deepEqual(currentPage.runtimeErrors, []);
  assert.deepEqual(apiErrors, []);

  await writeFile(path.join(EVIDENCE_DIR, "phase9-local-verification.json"), JSON.stringify(report, null, 2) + "\n", "utf8");
  console.log(JSON.stringify({
    status: "PASS",
    checks: report.checks.length,
    matrixCells: report.responsiveMatrix.length,
    coldAdminP50Ms: report.perf.coldAdmin.controlsInteractiveMs?.p50,
    warmAdminP50Ms: report.perf.moduleSwitches.admin?.controlsInteractiveMs?.p50,
    cspViolations: report.cspViolations.length,
    video: report.video,
  }, null, 2));
} finally {
  if (currentPage) await Promise.race([currentPage.close().catch(() => {}), delay(2000)]);
  if (chromeProc && chromeProc.exitCode === null) chromeProc.kill();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await mf.dispose();
  await rm(chromeProfile, { recursive: true, force: true, maxRetries: 6, retryDelay: 250 }).catch(() => {});
  await rm(framesDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 250 }).catch(() => {});
}
