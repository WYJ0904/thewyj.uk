import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";

import { Miniflare } from "miniflare";
import { chromium } from "playwright";

import { onRequest as apiOnRequest } from "../functions/api/[[path]].js";
import { onRequest as statusOnRequest } from "../functions/api/status.js";
import { sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { stagePages } from "../scripts/stage_pages_deploy.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");

const ENV_BASE = Object.freeze({
  CLOUD_FOUNDATION_ENABLED: "true",
  CLOUD_STATUS_MODE: "cloud",
  CLOUD_READS_ENABLED: "true",
  CLOUD_WRITES_ENABLED: "true",
  TASK11_CLOUD_READS_ENABLED: "true",
  TASK11_CLOUD_WRITES_ENABLED: "true",
  TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
  TASK13_CLOUD_READS_ENABLED: "true",
  TASK13_CLOUD_WRITES_ENABLED: "true",
  TASK13_PAYMENT_PRIMARY_ENABLED: "true",
  TASK14_CLOUD_READS_ENABLED: "true",
  TASK14_CLOUD_WRITES_ENABLED: "true",
  TASK15_CLOUD_ONLY_ENABLED: "true",
  TASK16_CLOUD_READS_ENABLED: "true",
  TASK16_CLOUD_WRITES_ENABLED: "true",
  TASK18_ADMIN_MESSAGES_ENABLED: "true",
  TASK20_ANDROID_APP_ENABLED: "true",
  TASK21_NOTIFICATION_READS_ENABLED: "true",
  TASK21_NOTIFICATION_WRITES_ENABLED: "true",
  TASK22_TRANSFER_READS_ENABLED: "true",
  TASK22_TRANSFER_WRITES_ENABLED: "true",
  TASK25_FEATURE_FLAGS_ENABLED: "true",
  TASK27_SECURITY_ENABLED: "true",
  TASK30_PRIVACY_ENABLED: "true",
  D1_RATE_LIMIT_ENABLED: "false",
  FINANCE_AI_ENABLED: "false",
  FINANCE_AI_KILL_SWITCH: "true",
  WORKERS_AI_ENABLED: "false",
  WYJ_ENVIRONMENT: "preview",
});

const USERS = Object.freeze({
  admin: { id: "t31-pw-admin", username: "t31pwadmin", role: "super_admin", token: "t31-pw-admin-tok" },
  finance: { id: "t31-pw-user", username: "t31pwuser", role: "user", token: "t31-pw-user-tok" },
});

const MIME = Object.freeze({
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
});

function resolveChromeExecutable() {
  const candidates = [
    process.env.AERIS_TEST_CHROME,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p)) || undefined;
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

async function seedAccounts(db) {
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
    await db.prepare(`
      INSERT INTO task13_user_memberships (
        id, user_id, plan_code, starts_at, expires_at, is_lifetime, status,
        source, source_ref, created_by, metadata_json, created_at, updated_at
      ) VALUES (?1, ?2, 'all_access_monthly', ?3, ?4, 0, 'active', 'admin', 'pw-fixture', 'pw', '{}', ?3, ?3)
    `).bind(`mem:${user.id}:all`, user.id, now, exp).run();
  }
}

async function startLocalServer(env, pagesDir) {
  const server = createServer(async (req, res) => {
    try {
      const origin = `http://${req.headers.host || "127.0.0.1"}`;
      const url = new URL(req.url || "/", origin);

      if (url.pathname.startsWith("/api/")) {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const bodyBuf = chunks.length ? Buffer.concat(chunks) : undefined;
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) {
          if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
        }
        const request = new Request(url.toString(), {
          method: req.method,
          headers,
          body: bodyBuf && !["GET", "HEAD"].includes((req.method || "GET").toUpperCase()) ? bodyBuf : undefined,
        });
        const pending = [];
        const context = {
          env: { ...ENV_BASE, ...env },
          data: { requestId: `pw-${crypto.randomUUID()}` },
          waitUntil(promise) {
            pending.push(promise);
          },
          request,
        };
        const response = url.pathname === "/api/status"
          ? await statusOnRequest(context)
          : await apiOnRequest(context);
        if (pending.length) await Promise.allSettled(pending);
        res.statusCode = response.status;
        response.headers.forEach((value, key) => {
          if (key.toLowerCase() !== "content-encoding") res.setHeader(key, value);
        });
        const out = Buffer.from(await response.arrayBuffer());
        res.end(out);
        return;
      }

      const rel = url.pathname === "/" ? "index.html" : url.pathname.replace(/^\/+/, "");
      let filePath = path.resolve(pagesDir, rel);
      if (!filePath.startsWith(pagesDir) || !existsSync(filePath) || rel.endsWith("/")) {
        filePath = path.join(pagesDir, "index.html");
      } else {
        const st = await import("node:fs/promises").then((fs) => fs.stat(filePath));
        if (st.isDirectory()) filePath = path.join(pagesDir, "index.html");
      }
      const ext = path.extname(filePath).toLowerCase();
      res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
      res.end(await readFile(filePath));
    } catch (error) {
      res.statusCode = 500;
      res.end(String(error?.message || error));
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  return { server, baseUrl: `http://127.0.0.1:${address.port}` };
}

const runtime = await mkdtemp(path.join(os.tmpdir(), "wyj-t31-pw-"));
const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('ok'); } }",
  compatibilityDate: "2026-08-06",
  d1Databases: ["WYJ_DB"],
  r2Buckets: ["WYJ_STORAGE"],
  d1Persist: runtime,
  r2Persist: runtime,
});

let server;
let browser;
try {
  const db = await mf.getD1Database("WYJ_DB");
  const r2 = await mf.getR2Bucket("WYJ_STORAGE");
  const env = { WYJ_DB: db, WYJ_STORAGE: r2 };
  await applyAllMigrations(db);
  await seedAccounts(db);

  // Seed default CNY preference and pending hint + error telemetry for browser inspection
  const staged = await stagePages({ root: ROOT });
  const started = await startLocalServer(env, staged.output);
  server = started.server;
  const baseUrl = started.baseUrl;

  const execPath = resolveChromeExecutable();
  browser = await chromium.launch({
    ...(execPath ? { executablePath: execPath } : {}),
    headless: true,
    args: ["--no-sandbox", "--disable-background-networking", `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1`],
  });

  // 1. Desktop public /status + zero runtime errors + PII safety
  {
    const context = await browser.newContext({ locale: "zh-CN", viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`${baseUrl}/status`, { waitUntil: "networkidle" });
    await page.waitForSelector("#statusPage:not(.hidden) .status-summary-card", { timeout: 15_000 });
    const text = await page.locator("#statusPage").innerText();
    assert.ok(text.includes("Aeris 云端与同步核心服务运行正常"), text);
    assert.ok(text.includes("云端数据库 (D1)"));
    assert.ok(text.includes("对象存储 (R2)"));
    assert.ok(text.includes("财务 AI 辅助"));
    assert.equal(text.includes("t31pwadmin"), false);
    for (const [locale, title, d1, r2, finance] of [
      ["en", "Aeris cloud and sync services are operational", "Cloud database (D1)", "Object storage (R2)", "Ledger AI assistance"],
      ["ja", "Aerisのクラウドと同期サービスは正常に稼働しています", "クラウドデータベース（D1）", "オブジェクトストレージ（R2）", "家計簿AIサポート"],
    ]) {
      await page.selectOption("#navLanguage select", locale);
      assert.equal(await page.getAttribute("html", "lang"), locale);
      const localized = await page.locator("#statusPage").innerText();
      for (const expected of [title, d1, r2, finance]) assert.ok(localized.includes(expected), expected);
      assert.equal(localized.includes("t31pwadmin"), false);
    }
    assert.equal(errors.length, 0, errors.join("; "));
    await context.close();
    console.log("[t31-playwright] PASS 1. Desktop public /status page & zero PII");
  }

  // 2. Mobile 390x844 public /status responsive fit (zero horizontal overflow)
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/status`, { waitUntil: "networkidle" });
    await page.waitForSelector("#statusPage:not(.hidden) .status-components-grid", { timeout: 15_000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 1, `mobile /status horizontal overflow: ${overflow}px`);
    await context.close();
    console.log("[t31-playwright] PASS 2. Mobile 390x844 /status layout without overflow");
  }

  // 3. Regular user session: strict admin RBAC + Finance CNY & pending hint browser confirmation
  {
    const hintRes = await fetch(`${baseUrl}/api/notification/hints`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Session-Token": USERS.finance.token,
        "X-Finance-Money-Version": "3",
      },
      body: JSON.stringify({
        device_id: "pw-device-1",
        hints: [{
          source_event_id: "evt-pw-pending-1",
          source_type: "notification",
          source_package: "com.tencent.mm",
          app_label: "微信",
          amount_minor: 4250,
          direction: "expense",
          merchant: "示例商户",
          currency: "CNY",
          confidence: 780,
          recognition_status: "PAYMENT_LIKELY",
          evidence: {
            parser_version: "payment-evidence-4",
            source_type: "notification",
            confidence: 780,
            reasons: ["wechat_amount_without_completion"],
          },
        }],
      }),
    });
    assert.equal(hintRes.status, 200);

    const currRes = await fetch(`${baseUrl}/api/finance/currencies`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Session-Token": USERS.finance.token },
      body: JSON.stringify({ default_currency: "CNY", revision: 0 }),
    });
    assert.equal(currRes.status, 200);

    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded" });
    await page.evaluate((tok) => localStorage.setItem("wyjAccountSession", tok), USERS.finance.token);
    await page.goto(`${baseUrl}/finance`, { waitUntil: "networkidle" });
    await page.waitForSelector("#financePage:not(.hidden)", { timeout: 15_000 });
    await page.waitForFunction(() => !document.querySelector("#appShell")?.classList.contains("app-shell-pending"), { timeout: 15_000 });
    // Dismiss any initial site notice/MFA advice modal if present on first login
    if (await page.locator("#siteMessageModal:not(.hidden)").count()) {
      await page.locator("#siteMessageCloseBtn:not(.hidden), #siteMessageAcknowledgeBtn:not(.hidden)").first().click();
      await page.waitForFunction(() => document.querySelector("#siteMessageModal")?.classList.contains("hidden"), { timeout: 10_000 });
    }

    // Switch to Ledger tab so pending candidates panel becomes visible, confirm hint is synced, then confirm it in UI
    await page.waitForSelector("#financeTabLedger", { timeout: 15_000 });
    await page.click("#financeTabLedger");
    await page.waitForSelector("#financePanelLedger:not([hidden]) #financeCandidateList", { timeout: 15_000 });
    await page.waitForFunction(() => document.querySelector("#financeCandidateList")?.textContent?.includes("42.50"), { timeout: 15_000 });
    const confirmBtn = page.locator("#financeCandidateList [data-finance-candidate-confirm]").first();
    await confirmBtn.click();
    await page.waitForFunction(() => !document.querySelector("#financeCandidateList")?.textContent?.includes("42.50"), { timeout: 15_000 });

    // Strict RBAC from browser session: normal user gets 403 on admin endpoints, unauth gets 401
    const rbac = await page.evaluate(async (tok) => {
      const a = await fetch("/api/admin/observability/overview", { headers: { "X-Session-Token": tok } });
      const b = await fetch("/api/admin/observability/alerts/evaluate", { method: "POST", headers: { "X-Session-Token": tok, "Content-Type": "application/json" }, body: "{}" });
      const c = await fetch("/api/admin/observability/overview");
      return { userOverview: a.status, userEval: b.status, anonOverview: c.status };
    }, USERS.finance.token);
    assert.deepEqual(rbac, { userOverview: 403, userEval: 403, anonOverview: 401 });
    await context.close();
    console.log("[t31-playwright] PASS 3. Normal user Finance pending hint sync & strict RBAC (403/401)");
  }

  // 4. Admin Diagnostics Tab in /admin (desktop + mobile) + Alert evaluate -> acknowledge -> resolve
  {
    // Seed error samples so clicking "立即评估告警" opens a live incident in the UI
    for (let i = 0; i < 6; i += 1) {
      await fetch(`${baseUrl}/api/observability/client-events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          events: [{
            domain: "finance_sync",
            stage: "cloud_upload",
            severity: "error",
            error_code: "pw_sync_err",
            platform: "android",
            app_version: "1.3.41-debug",
          }],
        }),
      });
    }

    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded" });
    await page.evaluate((tok) => localStorage.setItem("wyjAccountSession", tok), USERS.admin.token);
    await page.goto(`${baseUrl}/admin`, { waitUntil: "networkidle" });
    await page.waitForSelector("#adminPanel:not(.hidden) #adminObservabilityTab", { timeout: 15_000 });
    await page.waitForFunction(() => !document.querySelector("#appShell")?.classList.contains("app-shell-pending"), { timeout: 15_000 });
    if (await page.locator("#siteMessageModal:not(.hidden)").count()) {
      await page.locator("#siteMessageCloseBtn:not(.hidden), #siteMessageAcknowledgeBtn:not(.hidden)").first().click();
      await page.waitForFunction(() => document.querySelector("#siteMessageModal")?.classList.contains("hidden"), { timeout: 10_000 });
    }
    await page.click("#adminObservabilityTab");
    await page.waitForSelector("#adminObservabilityView.active #t31EvaluateBtn", { timeout: 15_000 });

    const diagText = await page.locator("#adminObservabilityRoot").innerText();
    assert.ok(diagText.includes("全链路可观测性与告警诊断"));
    assert.ok(diagText.includes("1. 通知捕获"));
    assert.ok(diagText.includes("5. 云端上传"));
    assert.ok(diagText.includes("7. 跨端同步收敛"));

    // Evaluate alerts in UI -> acknowledge -> resolve
    await page.click("#t31EvaluateBtn");
    const alertRow = page.locator('[data-t31-status="open"] button').first();
    await alertRow.waitFor({ timeout: 15_000 });
    assert.equal(await page.locator("[data-t31-action]").count(), 0);
    await alertRow.click();
    await page.waitForSelector('[data-t31-action="acknowledge"]', { timeout: 15_000 });
    await page.click('[data-t31-action="acknowledge"]');
    await page.waitForFunction(() => document.querySelector("#adminObservabilityRoot")?.textContent?.includes("acknowledged"), { timeout: 15_000 });
    page.once("dialog", dialog => dialog.accept());
    await page.click('[data-t31-action="resolve"]');
    await page.waitForFunction(() => !document.querySelector('[data-t31-action="resolve"]'), { timeout: 15_000 });
    await page.locator('[data-t31-status="resolved"][aria-expanded="true"]').waitFor();

    // Mobile responsive check on admin observability view
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 2, `mobile /admin observability overflow: ${overflow}px`);
    await context.close();
    console.log("[t31-playwright] PASS 4. Admin Diagnostics UI (7 stages, alert lifecycle, mobile layout)");
  }

  console.log("Task 31 Playwright E2E checks passed: 4");
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) await new Promise((resolve) => server.close(resolve));
  await mf.dispose();
  await rm(runtime, { recursive: true, force: true });
}
