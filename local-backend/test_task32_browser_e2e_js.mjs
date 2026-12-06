import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { Miniflare } from "miniflare";
import { chromium } from "playwright";

import { onRequest as apiOnRequest } from "../functions/api/[[path]].js";
import { onRequest as statusOnRequest } from "../functions/api/status.js";
import { hashSecret, parsePasswordHash, sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { recordMeteredUsage } from "../functions/_lib/task32-service.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUTPUT_DIR = path.join(ROOT, ".wrangler", "pages-output");
const PASS = "BrowserTestPass!2026";
const PEPPER = "task32-browser-e2e-pepper-0123456789abcdef";

const MIME = Object.freeze({
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
});

const USERS = Object.freeze({
  owner: { id: "t32-b-owner", username: "bowner", role: "super_admin", token: "b-owner-tok" },
  fin: { id: "t32-b-fin", username: "bfin", role: "user", token: "b-fin-tok" },
});

async function applyAllMigrations(db) {
  const dir = path.join(ROOT, "cloudflare", "migrations");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = await readFile(path.join(dir, file), "utf8");
    const stripped = sql.replace(/^\s*--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    await db.exec(stripped.replace(/\r?\n/g, " "));
  }
}

async function seedData(db) {
  const now = new Date().toISOString();
  const exp = new Date(Date.now() + 86_400_000).toISOString();
  const pwHash = await hashSecret(PASS, PEPPER);
  const parsedHash = parsePasswordHash(pwHash);
  for (const u of Object.values(USERS)) {
    await db.prepare(`
      INSERT INTO task12_users (
        id, username, username_normalized, password_hash, password_scheme,
        password_iterations, role, registered_at, created_at, updated_at, source_updated_at
      ) VALUES (?1, ?2, ?3, ?4, 'pbkdf2_sha256', ?5, ?6, ?7, ?7, ?7, ?7)
    `).bind(u.id, u.username, u.username, pwHash, parsedHash.iterations, u.role, now).run();
    await db.prepare(`
      INSERT INTO task12_sessions (
        token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind
      ) VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')
    `).bind(await sessionStorageKey(u.token), u.id, now, exp).run();
  }
  await db.prepare(`
    INSERT INTO task13_user_memberships (
      id, user_id, plan_code, starts_at, expires_at, is_lifetime, status,
      source, source_ref, created_by, metadata_json, created_at, updated_at
    ) VALUES ('m-b-fin', ?1, 'finance_monthly', ?2, ?3, 0, 'active', 'admin', 'admin:finance_monthly', 'bowner', '{}', ?2, ?2)
  `).bind(USERS.fin.id, now, exp).run();

  // Seed Finance AI eligible pending hint + pre-existing observation for web UI test
  const evMs = Date.now();
  const provRef = "ref-browser-e2e-1";
  const evId = "ev-browser-ai-1";
  const hintId = "hint-browser-ai-1";
  const refDigest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(provRef))), (b) => b.toString(16).padStart(2, "0")).join("");
  await db.prepare(`
    INSERT INTO task21_notification_events (
      user_id, device_id, event_id, fingerprint, source_package, source_type, event_type, parse_status,
      received_at_ms, occurred_at_ms, amount_minor, currency, direction, payment_channel, merchant,
      provider_reference, financial_phase, created_at, updated_at
    ) VALUES (?1, 'device-browser-01', ?2, ?3, 'com.tencent.mm', 'notification', 'transaction', 'candidate', ?4, ?4, 0, 'CNY', 'expense', 'wechat', 'Metro', ?5, 'SETTLED', ?6, ?6)
  `).bind(USERS.fin.id, evId, refDigest, evMs, provRef, now).run();
  await db.prepare(`
    INSERT INTO task21_notification_pending_hints (
      id, user_id, device_id, source_event_id, source_package, payment_channel, source_type,
      amount_minor, direction, merchant, currency, provider_reference, state, created_at, updated_at
    ) VALUES (?1, ?2, 'device-browser-01', ?3, 'com.tencent.mm', 'wechat', 'notification', NULL, 'expense', 'Metro', 'CNY', ?4, 'pending', ?5, ?5)
  `).bind(hintId, USERS.fin.id, evId, provRef, now).run();

  await recordMeteredUsage(db, {
    serviceKey: "workers_ai_finance",
    modelOrOp: "@cf/mistralai/mistral-small-3.1-24b-instruct",
    callCount: 12,
    inputTokens: 6100,
    outputTokens: 1500,
    neurons: 276,
  });

  return { evId, hintId, evMs, refDigest };
}

const runtime = await mkdtemp(path.join(os.tmpdir(), "wyj-task32-browser-"));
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
  await applyAllMigrations(db);
  const aiSeed = await seedData(db);

  const env = {
    WYJ_DB: db,
    WYJ_STORAGE: r2,
    WYJ_ENVIRONMENT: "preview",
    CLOUD_FOUNDATION_ENABLED: "true",
    CLOUD_READS_ENABLED: "true",
    CLOUD_WRITES_ENABLED: "true",
    CLOUD_STATUS_MODE: "cloud",
    TASK11_CLOUD_READS_ENABLED: "true",
    TASK11_CLOUD_WRITES_ENABLED: "true",
    TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
    WYJ_TASK12_PASSWORD_PEPPER: PEPPER,
    TASK13_CLOUD_READS_ENABLED: "true",
    TASK13_CLOUD_WRITES_ENABLED: "true",
    TASK13_PAYMENT_PRIMARY_ENABLED: "true",
    TASK14_CLOUD_READS_ENABLED: "true",
    TASK14_CLOUD_WRITES_ENABLED: "true",
    TASK15_CLOUD_ONLY_ENABLED: "true",
    TASK16_CLOUD_READS_ENABLED: "true",
    TASK16_CLOUD_WRITES_ENABLED: "true",
    TASK18_ADMIN_MESSAGES_ENABLED: "true",
    TASK21_NOTIFICATION_READS_ENABLED: "true",
    TASK21_NOTIFICATION_WRITES_ENABLED: "true",
    TASK22_TRANSFER_READS_ENABLED: "true",
    TASK22_TRANSFER_WRITES_ENABLED: "true",
    TASK25_FEATURE_FLAGS_ENABLED: "true",
    TASK26_ADAPTIVE_LEARNING_ENABLED: "false",
    TASK27_SECURITY_ENABLED: "true",
    WORKERS_AI_ENABLED: "true",
    FINANCE_AI_ENABLED: "true",
    FINANCE_AI_KILL_SWITCH: "false",
    FINANCE_AI_MODEL: "@cf/mistralai/mistral-small-3.1-24b-instruct",
    FINANCE_AI_PROVIDER_PROTOCOL: "roles-2",
    D1_RATE_LIMIT_ENABLED: "false",
    AI: {
      async run() {
        return {
          response: {
            schema_version: 2,
            amount_roles: [
              { candidate_id: "m0", role: "actual_paid" },
              { candidate_id: "m1", role: "balance" },
            ],
            selected_candidate_id: "m0",
            currency: "CNY",
            direction: "expense",
            confidence_per_mille: 950,
            refusal_reason: "none",
            merchant_normalized: "Metro",
            category: "transport",
          },
          usage: { prompt_tokens: 465, completion_tokens: 132 },
          model: "@cf/mistralai/mistral-small-3.1-24b-instruct",
        };
      },
    },
  };

  server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://127.0.0.1");
      if (url.pathname.startsWith("/api/")) {
        const chunks = [];
        for await (const ch of req) chunks.push(ch);
        const body = chunks.length ? Buffer.concat(chunks) : undefined;
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) {
          if (typeof v === "string") headers.set(k, v);
        }
        const cfReq = new Request(`http://${req.headers.host}${url.pathname}${url.search}`, {
          method: req.method,
          headers,
          body: ["GET", "HEAD"].includes(req.method) ? undefined : body,
        });
        const bg = [];
        const reqCtx = {
          request: cfReq,
          env,
          data: { requestId: `req-${crypto.randomUUID()}` },
          waitUntil(p) { bg.push(Promise.resolve(p)); },
        };
        const cfRes = url.pathname === "/api/status"
          ? await statusOnRequest(reqCtx)
          : await apiOnRequest(reqCtx);
        await Promise.allSettled(bg);
        const outHeaders = {};
        cfRes.headers.forEach((v, k) => { outHeaders[k] = v; });
        const buf = Buffer.from(await cfRes.arrayBuffer());
        res.writeHead(cfRes.status, outHeaders);
        res.end(buf);
        return;
      }
      let rel = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      if (!path.extname(rel)) rel = "index.html";
      const filePath = path.join(OUTPUT_DIR, rel);
      const data = await readFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end("Not found");
    }
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  // Submit desensitized evidence upfront via API so /finance renders ready candidate
  await fetch(`${baseUrl}/api/finance/ai/consent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Session-Token": USERS.fin.token, "X-Finance-Money-Version": "3", Origin: baseUrl },
    body: JSON.stringify({ enabled: true, expected_revision: 0 }),
  });
  await fetch(`${baseUrl}/api/finance/ai/evidence`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Session-Token": USERS.fin.token, "X-Finance-Money-Version": "3", Origin: baseUrl },
    body: JSON.stringify({
      event_id: aiSeed.evId,
      evidence: {
        schema_version: 1,
        source_uid: 10002,
        completion_proven: true,
        direction: "expense",
        currency: "CNY",
        captured_at_ms: aiSeed.evMs,
        expires_at_ms: aiSeed.evMs + 85_000,
        provider_reference_hash: aiSeed.refDigest,
        merchant_tokens: ["Metro"],
        candidates: [
          { id: "m0", amount_minor: 3250, currency: "CNY", amount_exponent: 2, phrases: ["扣款", "支付"] },
          { id: "m1", amount_minor: 128900, currency: "CNY", amount_exponent: 2, phrases: ["余额"] },
        ],
      },
    }),
  });

  async function launchBrowser() {
    for (const opts of [{ headless: true }, { headless: true, channel: "chrome" }, { headless: true, channel: "msedge" }]) {
      try {
        return await chromium.launch(opts);
      } catch {
        // try next channel
      }
    }
    throw new Error("No Chromium/Chrome/Edge executable available for Playwright");
  }
  browser = await launchBrowser();
  const pageErrors = [];

  async function dismissSiteMessages(page) {
    for (let i = 0; i < 4; i += 1) {
      const visible = await page.isVisible("#siteMessageModal:not(.hidden)").catch(() => false);
      if (!visible) break;
      if (await page.isVisible("#siteMessageAcknowledgeBtn:not(.hidden)").catch(() => false)) {
        await page.click("#siteMessageAcknowledgeBtn");
      } else if (await page.isVisible("#siteMessageCloseBtn:not(.hidden)").catch(() => false)) {
        await page.click("#siteMessageCloseBtn");
      } else {
        break;
      }
      await page.waitForTimeout(250);
    }
  }

  // 1. Test normal finance user flow on /finance + AI assistance manual-confirm invariant
  const userCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const userPage = await userCtx.newPage();
  userPage.on("pageerror", (e) => pageErrors.push(`user:${e.message}`));
  await userPage.addInitScript((token) => {
    localStorage.setItem("wyjAccountSession", token);
  }, USERS.fin.token);
  await userPage.goto(`${baseUrl}/finance`, { waitUntil: "networkidle" });
  await dismissSiteMessages(userPage);
  await userPage.waitForSelector("#financeTabLedger", { timeout: 10_000 });
  await userPage.click("#financeTabLedger");
  await userPage.waitForSelector("#financeCandidatesSection [data-finance-candidate]", { state: "attached", timeout: 10_000 });
  const isOpen = await userPage.evaluate(() => Boolean(document.getElementById("financeCandidatesSection")?.open));
  if (!isOpen) await userPage.click("#financeCandidatesSection > summary");
  await userPage.waitForSelector("[data-finance-candidate]", { timeout: 10_000 });
  await userPage.click('[data-finance-ai-action="request"]');
  await userPage.waitForSelector('[data-finance-ai-action="use"]', { timeout: 15_000 });
  const bodyAfterAi = await userPage.textContent(".finance-ai-assistance");
  assert.ok(bodyAfterAi.includes("32.50") || bodyAfterAi.includes("¥32.50"));
  await userPage.click('[data-finance-ai-action="use"]');
  const formVisible = await userPage.isVisible("[data-finance-candidate-editor]:not(.hidden)");
  assert.equal(formVisible, true);
  // Confirm AI did NOT auto-submit into ledger
  const stillPending = await db.prepare("SELECT state FROM task21_notification_pending_hints WHERE id = ?1").bind(aiSeed.hintId).first();
  assert.equal(stillPending.state, "pending");
  // Verify normal user cannot access /admin internal data
  await userPage.goto(`${baseUrl}/admin`, { waitUntil: "networkidle" });
  await userPage.waitForTimeout(400);
  const adminVisibleForUser = await userPage.isVisible("#adminPanel:not(.hidden)");
  assert.equal(adminVisibleForUser, false);
  await userCtx.close();

  // 2. Test Owner Admin Console (Membership Consistency + Cost & Budget UI + Mobile Check)
  const adminCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const adminPage = await adminCtx.newPage();
  adminPage.on("pageerror", (e) => pageErrors.push(`admin:${e.message}`));
  await adminPage.addInitScript((token) => {
    localStorage.setItem("wyjAccountSession", token);
  }, USERS.owner.token);
  await adminPage.goto(`${baseUrl}/admin`, { waitUntil: "networkidle" });
  await dismissSiteMessages(adminPage);
  await adminPage.waitForSelector("#adminConsistencyCheckBtn", { timeout: 10_000 });
  await adminPage.click("#adminConsistencyCheckBtn");
  await adminPage.waitForFunction(() => document.getElementById("adminConsistencySummary")?.textContent?.includes("核对通过"), { timeout: 10_000 });

  await adminPage.click("#adminCostTab");
  await adminPage.waitForSelector('form[data-budget-key="aeris_ai_monthly"]', { timeout: 10_000 });
  const costText = await adminPage.textContent("#adminCostRoot");
  assert.ok(costText.includes("mistral-small-3.1-24b-instruct"));
  assert.ok(costText.includes("未知（未接入账号账单 API）"));
  assert.ok(costText.includes("读写行数未知"));

  // Update AI monthly budget to $25 and verify persistence
  await adminPage.fill('form[data-budget-key="aeris_ai_monthly"] input[name="monthly_limit_usd"]', "25");
  await adminPage.check('form[data-budget-key="aeris_ai_monthly"] input[name="enabled"]');
  await adminPage.click('form[data-budget-key="aeris_ai_monthly"] button[type="submit"]');
  try {
    await adminPage.waitForFunction(() => document.querySelector('form[data-budget-key="aeris_ai_monthly"] .status-badge')?.textContent?.includes("预算内"), null, { timeout: 10_000 });
  } catch (err) {
    const diag = await adminPage.evaluate(() => ({
      badge: document.querySelector('form[data-budget-key="aeris_ai_monthly"] .status-badge')?.textContent,
      checked: document.querySelector('form[data-budget-key="aeris_ai_monthly"] input[name="enabled"]')?.checked,
      limit: document.querySelector('form[data-budget-key="aeris_ai_monthly"] input[name="monthly_limit_usd"]')?.value,
      toast: document.querySelector(".achievement-toast, .toast-banner")?.textContent,
    }));
    throw new Error(`${err.message} | diag=${JSON.stringify(diag)}`);
  }

  // Mobile viewport responsive overflow check
  await adminPage.setViewportSize({ width: 390, height: 844 });
  await adminPage.waitForTimeout(200);
  const overflowX = await adminPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflowX <= 4, `Unexpected mobile overflowX=${overflowX}`);

  assert.equal(pageErrors.length, 0, `Unexpected browser errors: ${pageErrors.join("; ")}`);
  await adminCtx.close();

  console.log("Task 32 Playwright Browser E2E checks passed: all assertions green");
} finally {
  if (browser) await browser.close().catch(() => undefined);
  if (server) await new Promise((resolve) => server.close(resolve)).catch(() => undefined);
  await mf.dispose().catch(() => undefined);
  await rm(runtime, { recursive: true, force: true }).catch(() => undefined);
}
