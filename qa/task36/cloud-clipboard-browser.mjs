import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import fsp from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { Miniflare } from "miniflare";
import { chromium } from "playwright";
import { onRequest } from "../../functions/api/[[path]].js";
import { onRequest as statusOnRequest } from "../../functions/api/status.js";
import { hashSecret, sessionStorageKey } from "../../functions/_lib/task12-crypto.mjs";
import { task20DeviceDigest } from "../../functions/_lib/task20-crypto.mjs";
import { isAllowedPagesFile } from "../../scripts/stage_pages_deploy.mjs";

const ROOT = process.cwd();
const SCRATCH_ROOT = path.join(ROOT, ".wrangler");
await fsp.mkdir(SCRATCH_ROOT, { recursive: true });
const EVIDENCE_DIR = await fsp.mkdtemp(path.join(SCRATCH_ROOT, "task36-browser-"));
const REPORT_PATH = path.join(EVIDENCE_DIR, "browser-acceptance.json");
const RECORD_VIDEO = process.env.TASK36_RECORD_VIDEO === "1";
const PNG_1X1_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const MIME = Object.freeze({
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
});

function resolveChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.WYJ_CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

function resolveFfmpeg() {
  const candidates = [
    "ffmpeg",
    path.join(process.env.LOCALAPPDATA || "", "Microsoft", "WinGet", "Links", "ffmpeg.exe"),
  ].filter(Boolean);
  for (const bin of candidates) {
    try {
      const r = spawnSync(bin, ["-version"], { stdio: "ignore", windowsHide: true });
      if (r.status === 0) return bin;
    } catch (_) {}
  }
  return "";
}

async function sha256HexBytes(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function seedDatabase(db) {
  const migrationsDir = path.join(ROOT, "cloudflare", "migrations");
  const sqlFiles = (await fsp.readdir(migrationsDir))
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort();
  for (const file of sqlFiles) {
    const sql = await fsp.readFile(path.join(migrationsDir, file), "utf8");
    await db.exec(sql.replace(/\r?\n/g, " "));
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const futureIso = new Date(nowMs + 14 * 86400_000).toISOString();
  const refreshIso = new Date(nowMs + 30 * 86400_000).toISOString();
  const TEST_PEPPER = "t36-browser-test-pepper-0123456789abcdef0123456789";
  const passHashA = await hashSecret("AerisT36!PassA1", TEST_PEPPER);
  const passHashB = await hashSecret("AerisT36!PassB2", TEST_PEPPER);

  await db.prepare(
    `INSERT INTO task25_feature_flags (
       flag_key, description, enabled, kill_switch, channels_json, rollout_basis_points, revision, updated_at
     ) VALUES ('p07_accessibility', 'UI polish', 1, 0, '["stable","beta","experimental"]', 10000, 1, ?1)
     ON CONFLICT(flag_key) DO UPDATE SET
       enabled = 1, kill_switch = 0, channels_json = '["stable","beta","experimental"]', rollout_basis_points = 10000, revision = revision + 1, updated_at = excluded.updated_at`,
  ).bind(nowIso).run();

  await db.prepare(
    `INSERT OR IGNORE INTO task13_membership_plans (code, name, price_cents, currency, lifetime, duration_months, purchasable, priority, description, updated_at)
     VALUES ('all_access_lifetime', '全功能永久', 10000, 'CNY', 1, 0, 1, 90, 't36', ?1)`,
  ).bind(nowIso).run();

  for (const u of [
    { id: "t36-e2e-owner", username: "t36owner", hash: passHashA, role: "super_admin" },
    { id: "t36-e2e-a", username: "t36usera", hash: passHashA, role: "user" },
    { id: "t36-e2e-b", username: "t36userb", hash: passHashB, role: "user" },
  ]) {
    await db.prepare(
      `INSERT INTO task12_users (id, username, username_normalized, password_hash, password_scheme, password_iterations, role, registered_at, created_at, updated_at, source_updated_at)
       VALUES (?1, ?2, ?2, ?3, 'pbkdf2_sha256', 100000, ?4, ?5, ?5, ?5, ?5)`,
    ).bind(u.id, u.username, u.hash, u.role, nowIso).run();
    await db.prepare(
      `INSERT INTO task13_user_memberships (id, user_id, plan_code, starts_at, expires_at, is_lifetime, status, source, source_ref, created_by, metadata_json, created_at, updated_at)
       VALUES (?1, ?2, 'all_access_lifetime', ?3, '', 1, 'active', 'test', '', 'test', '{}', ?3, ?3)`,
    ).bind(`mem-${u.id}`, u.id, nowIso).run();
  }

  // Android peer session for t36-e2e-a to test bidirectional Android <-> Web sync
  const androidAccessTok = "tok_t36_and_e2e_0123456789abcdef0123456789abcdef";
  const androidAccessDigest = await sessionStorageKey(androidAccessTok);
  const androidRefreshDigest = await sessionStorageKey("t36_android_ref_e2e_a");
  const androidDevDigest = await task20DeviceDigest("11111111-1111-4111-8111-111111111111");
  await db.prepare(
    `INSERT INTO task12_sessions (token_digest, public_id, user_id, client_kind, session_version, created_at, expires_at, last_seen_at)
     VALUES (?1, 'pub-and-e2e-a', 't36-e2e-a', 'android_app', 1, ?2, ?3, ?2)`,
  ).bind(androidAccessDigest, nowIso, futureIso).run();
  await db.prepare(
    `INSERT INTO task20_device_sessions (
       id, user_id, device_id_digest, refresh_token_digest, access_token_digest,
       session_version, rotation_counter, app_version, created_at, last_seen_at, access_expires_at, refresh_expires_at
     ) VALUES ('dev_android_e2e_01', 't36-e2e-a', ?1, ?2, ?3, 1, 0, '1.3.45', ?4, ?4, ?5, ?6)`,
  ).bind(androidDevDigest, androidRefreshDigest, androidAccessDigest, nowIso, futureIso, refreshIso).run();

  return { androidAccessTok };
}

const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('ok'); } };",
  d1Databases: { WYJ_DB: "wyj-t36-browser" },
  r2Buckets: { WYJ_STORAGE: "wyj-t36-r2-browser" },
});
const db = await mf.getD1Database("WYJ_DB");
const r2 = await mf.getR2Bucket("WYJ_STORAGE");
const { androidAccessTok } = await seedDatabase(db);

const env = {
  WYJ_DB: db,
  WYJ_STORAGE: r2,
  WYJ_ENVIRONMENT: "development",
  WYJ_TASK12_PASSWORD_PEPPER: "t36-browser-test-pepper-0123456789abcdef0123456789",
  WYJ_TASK20_DEVICE_SESSION_SECRET: "t36-test-device-secret-0123456789abcdef0123456789",
  CLOUD_FOUNDATION_ENABLED: "true",
  CLOUD_STATUS_MODE: "cloud",
  CLOUD_READS_ENABLED: "true",
  CLOUD_WRITES_ENABLED: "true",
  TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
  TASK13_CLOUD_READS_ENABLED: "true",
  TASK13_CLOUD_WRITES_ENABLED: "true",
  TASK14_CLOUD_READS_ENABLED: "true",
  TASK15_CLOUD_ONLY_ENABLED: "true",
  TASK18_ADMIN_MESSAGES_ENABLED: "true",
  TASK20_ANDROID_APP_ENABLED: "true",
  TASK21_NOTIFICATION_READS_ENABLED: "true",
  TASK22_TRANSFER_READS_ENABLED: "true",
  TASK22_TRANSFER_WRITES_ENABLED: "true",
  TASK25_FEATURE_FLAGS_ENABLED: "true",
  TASK27_SECURITY_ENABLED: "true",
  TASK30_PRIVACY_ENABLED: "true",
  D1_RATE_LIMIT_ENABLED: "false",
};

let server;
let browser;
let frameDir;
let acceptance;

try {
  server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || "/", "http://127.0.0.1");
      if (url.pathname.startsWith("/api/")) {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const body = chunks.length ? Buffer.concat(chunks) : undefined;
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) {
          if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(", ") : String(v));
        }
        const request = new Request(`http://127.0.0.1:${server.address().port}${req.url}`, {
          method: req.method,
          headers,
          body: ["GET", "HEAD"].includes(req.method) ? undefined : body,
        });
        const handler = url.pathname === "/api/status" ? statusOnRequest : onRequest;
        const response = await handler({
          request,
          env,
          data: { requestId: `t36-e2e-${Date.now()}` },
          waitUntil: () => {},
        });
        const resHeaders = {};
        response.headers.forEach((v, k) => {
          if (k.toLowerCase() !== "transfer-encoding") resHeaders[k] = v;
        });
        res.writeHead(response.status, resHeaders);
        res.end(Buffer.from(await response.arrayBuffer()));
        return;
      }

      let relPath = decodeURIComponent(url.pathname);
      if (relPath === "/" || (!path.extname(relPath) && !relPath.startsWith("/assets/"))) {
        relPath = "/index.html";
      }
      const relative = relPath.replace(/^\/+/, "");
      const absPath = path.join(ROOT, relative);
      if (relative.startsWith("functions/") || !isAllowedPagesFile(relative)
          || !fs.existsSync(absPath) || !fs.lstatSync(absPath).isFile()) {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }
      const ext = path.extname(absPath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-store" });
      fs.createReadStream(absPath).pipe(res);
    } catch (error) {
      res.writeHead(500);
      res.end(String(error?.message || error));
    }
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;

  async function androidApi(method, apiPath, body = null, extraHeaders = {}) {
    const headers = {
      Origin: origin,
      "X-Session-Token": androidAccessTok,
      "User-Agent": "thewyj-android/1.3.45 Android/16",
      ...extraHeaders,
    };
    let reqBody;
    if (body instanceof Uint8Array || Buffer.isBuffer(body)) {
      reqBody = body;
    } else if (body !== null) {
      headers["Content-Type"] = "application/json";
      reqBody = JSON.stringify(body);
    }
    const resp = await fetch(`${origin}${apiPath}`, { method, headers, body: reqBody });
    const ct = resp.headers.get("content-type") || "";
    return {
      status: resp.status,
      json: ct.includes("application/json") ? await resp.json() : null,
      bytes: ct.includes("application/json") ? null : new Uint8Array(await resp.arrayBuffer()),
    };
  }

  const chromeBin = resolveChromeExecutable();
  browser = await chromium.launch({
    headless: true,
    ...(chromeBin ? { executablePath: chromeBin } : {}),
    args: ["--no-sandbox", "--disable-gpu"],
  });

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];
  let signedIn = false;
  let offlineEnabled = false;
  let guestClipboardApiCalls = 0;

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push({ text: msg.text(), signedIn, offlineEnabled });
  });
  page.on("response", (res) => {
    if (res.status() >= 400) {
      httpErrors.push({ status: res.status(), url: res.url(), signedIn, offline: offlineEnabled });
    }
  });
  page.on("pageerror", (err) => pageErrors.push(String(err?.message || err)));
  page.on("request", (req) => {
    if (!signedIn && req.url().includes("/api/clipboard/")) {
      guestClipboardApiCalls += 1;
    }
  });

  const cdp = await context.newCDPSession(page);
  let frameSeq = 0;
  if (RECORD_VIDEO) {
    frameDir = path.join(EVIDENCE_DIR, "frames");
    await fsp.mkdir(frameDir);
    cdp.on("Page.screencastFrame", async (event) => {
      try {
        const index = ++frameSeq;
        if (index <= 280) {
          const capture = path.join(frameDir, `frame_${String(index).padStart(4, "0")}.png`);
          await fsp.writeFile(capture, Buffer.from(event.data, "base64"));
        }
        await cdp.send("Page.screencastFrameAck", { sessionId: event.sessionId });
      } catch (_) {}
    });
    await cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 2, maxWidth: 1280, maxHeight: 800 });
  }

  async function beginInteractionTiming(selector, milestones, { traceClipboard = false } = {}) {
    await page.evaluate(({ selector, milestones, traceClipboard }) => {
      window.__task36Timing = null;
      function onClick(event) {
        if (!event.isTrusted || !event.target.closest(selector)) return;
        document.removeEventListener("click", onClick, true);
        const marks = window.__task36Timing = {
          input: event.timeStamp,
          dispatch: performance.now(),
        };
        if (traceClipboard) {
          const clipboard = navigator.clipboard;
          const original = clipboard.writeText;
          clipboard.writeText = (value) => {
            marks.clipboardStart = performance.now();
            clipboard.writeText = original;
            return original.call(clipboard, value).then((result) => {
              marks.clipboardDone = performance.now();
              return result;
            });
          };
        }
        const observer = new MutationObserver(sample);
        function sample() {
          for (const [name, target] of Object.entries(milestones)) {
            if (marks[name] !== undefined || !document.querySelector(target)) continue;
            marks[name] = performance.now();
            requestAnimationFrame(() => requestAnimationFrame(() => {
              marks[`${name}AfterFrame`] = performance.now();
            }));
          }
          if (Object.keys(milestones).every((name) => marks[name] !== undefined)) observer.disconnect();
        }
        observer.observe(document.body, { attributes: true, childList: true, subtree: true });
        sample();
      }
      document.addEventListener("click", onClick, true);
    }, { selector, milestones, traceClipboard });
  }

  async function measureTiming(afterFrame) {
    await page.waitForFunction((key) => window.__task36Timing?.[key] !== undefined, afterFrame, { timeout: 10_000 });
    return page.evaluate(() => {
      const { input, ...marks } = window.__task36Timing;
      const round = (ms) => Math.round(ms * 10) / 10;
      const network = performance.getEntriesByType("resource").flatMap((entry) => {
        const pathname = new URL(entry.name).pathname;
        if (entry.startTime < input || (!pathname.startsWith("/api/clipboard/") && pathname !== "/js/clipboard/app.js")) return [];
        return [{ pathname, startedMs: round(entry.startTime - input), durationMs: round(entry.duration) }];
      });
      return {
        msFromInput: Object.fromEntries(Object.entries(marks).map(([name, value]) => [name, round(value - input)])),
        network,
      };
    });
  }

  acceptance = {
    checks: [],
    metrics: {},
    viewports: [],
    videoFrames: 0,
    visualChecks: {},
  };

  // 1. Guest /clipboard guard
  await page.goto(`${origin}/clipboard`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#authPanel:not(.hidden)", { timeout: 15_000 });
  assert.equal(guestClipboardApiCalls, 0, "guest must never trigger /api/clipboard requests");
  acceptance.checks.push("guest_route_guard_and_zero_clipboard_api");

  const dismissSiteNoticeIfShown = async () => {
    // The account badge updates before the optional security advisory arrives.
    // Wait outside the timed interaction, then dismiss the actual overlay.
    await page.waitForFunction(() => !document.body.classList.contains("auth-transition-active"));
    const btn = page.locator("#siteMessageModal:not(.hidden) #siteMessageCloseBtn");
    try {
      await btn.waitFor({ state: "visible", timeout: 3500 });
    } catch (error) {
      if (error.name === "TimeoutError") return;
      throw error;
    }
    await btn.click();
    await page.waitForFunction(() => document.getElementById("siteMessageModal").classList.contains("hidden"));
  };

  // 2. Login as t36usera -> open /clipboard via sidebar -> empty state light/dark
  // The guarded deep link resumes /clipboard after sign-in. Start a separate
  // login navigation so the timed sidebar click is still a cold open.
  await page.goto(`${origin}/login`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#authPanel:not(.hidden)", { timeout: 15_000 });
  await page.fill("#usernameInput", "t36usera");
  await page.fill("#secretInput", "AerisT36!PassA1");
  await page.click("#loginSubmitBtn");
  await page.waitForFunction(() => document.getElementById("accountBadge")?.textContent?.includes("t36usera"), undefined, { timeout: 15_000 });
  signedIn = true;
  await dismissSiteNoticeIfShown();

  const clipboardNav = '#v3Sidebar [data-v3-nav="clipboard"]';
  assert.equal(await page.evaluate(() => performance.getEntriesByType("resource").some(
    entry => new URL(entry.name).pathname.startsWith("/api/clipboard/"))), false,
    "cold open must not reuse an earlier clipboard request");
  await beginInteractionTiming(clipboardNav, {
    shell: "#clipboardPage:not(.hidden)",
    synced: '#clipboardPage:not(.hidden) #clipboardStatusPill[data-tone="success"]',
  });
  const capabilitiesResponse = page.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/clipboard/capabilities", { timeout: 10_000 });
  const tOpen0 = performance.now();
  await page.click(clipboardNav);
  await page.waitForSelector("#clipboardEmptyState:not(.hidden)", { timeout: 10_000 });
  acceptance.metrics.openCold = await measureTiming("syncedAfterFrame");
  acceptance.metrics.openCold.playwrightMs = Math.round(performance.now() - tOpen0);
  const capabilities = await capabilitiesResponse;
  assert.equal(capabilities.status(), 200);
  await capabilities.finished();
  await page.waitForFunction(() => performance.getEntriesByType("resource").some((entry) =>
    new URL(entry.name).pathname === "/api/clipboard/capabilities"));
  acceptance.metrics.openCold.network = (await measureTiming("syncedAfterFrame")).network;
  await page.screenshot({ path: path.join(EVIDENCE_DIR, "desktop-1440-empty-light.png") });
  acceptance.checks.push("login_open_clipboard_empty_state");

  // 3. Simulated Android App -> Web sync (Small Text Foreground Sync + Text/R2 Image Scenario)
  await dismissSiteNoticeIfShown();
  const tTextSync0 = Date.now();
  const androidText = await androidApi("POST", "/api/clipboard/items", {
    item_type: "text",
    content_text: "来自 Pixel 的第一行\n第二行日本語テスト & English Sync",
    client_op_id: "and_op_text_1",
    source_platform: "android",
    source_app: "android_app",
  }, { "X-Idempotency-Key": "and_op_text_1" });
  assert.equal(androidText.status, 201);
  await page.click("#clipboardRefreshBtn");
  await page.waitForFunction(() => [...document.querySelectorAll("#clipboardHistoryList .clip-list-row")].some((el) => el.textContent.includes("来自 Pixel 的第一行")), undefined, { timeout: 10_000 });
  acceptance.metrics.androidToWebTextSyncMs = Date.now() - tTextSync0;

  const tImgSync0 = Date.now();
  const pngBuf = Buffer.from(PNG_1X1_B64, "base64");
  const imgInit = await androidApi("POST", "/api/clipboard/images/init", {
    file_name: "pixel-capture.png",
    mime_type: "image/png",
    size_bytes: pngBuf.length,
    idempotency_key: "and_img_init_000001",
  });
  assert.equal(imgInit.status, 201);
  const partUrl = imgInit.json.upload.part_url.replace("{part_number}", "1");
  const putRes = await androidApi("PUT", partUrl, pngBuf, {
    "Content-Type": "application/octet-stream",
    "Content-Length": String(pngBuf.length),
    "X-Part-Sha256": await sha256HexBytes(pngBuf),
  });
  assert.equal(putRes.status, 201);
  const compRes = await androidApi("POST", `/api/clipboard/images/${imgInit.json.upload.file_id}/complete`, {});
  assert.equal(compRes.status, 200);
  const androidImg = await androidApi("POST", "/api/clipboard/items", {
    item_type: "image",
    attachment_file_id: imgInit.json.upload.file_id,
    image_width: 1,
    image_height: 1,
    caption: "",
    client_op_id: "and_op_img_1",
    source_platform: "android",
    source_app: "android_share",
  }, { "X-Idempotency-Key": "and_op_img_1" });
  assert.equal(androidImg.status, 201);

  await page.click("#clipboardRefreshBtn");
  await page.waitForFunction(() => [...document.querySelectorAll("#clipboardHistoryList .clip-list-row")].some((el) => el.textContent.includes("pixel-capture.png")), undefined, { timeout: 10_000 });
  acceptance.metrics.androidToWebImageScenarioMs = Date.now() - tImgSync0;
  acceptance.metrics.androidToWebSyncMs = acceptance.metrics.androidToWebTextSyncMs;

  // Verify Android image renders in Web detail via private Task28 authorize
  await page.locator('#clipboardHistoryList .clip-list-row', { hasText: "pixel-capture.png" }).click();
  await page.waitForSelector('#clipboardDetailStage img.clip-preview-image', { timeout: 10_000 });
  acceptance.checks.push("android_to_web_text_and_r2_image_sync");

  // 4. Web -> Android send (Unicode multiline + long unbroken URL/word + PNG upload + Copy receipt + Clipboard denied fallback)
  const webLongLine = "AerisLongWord_" + "X".repeat(120) + "\nhttps://developer.android.com/guide/topics/text/copy-paste";
  await page.fill("#clipboardComposerInput", webLongLine);
  await page.click("#clipboardSendBtn");
  await page.waitForFunction(() => [...document.querySelectorAll("#clipboardHistoryList .clip-list-row")].some((el) => el.textContent.includes("AerisLongWord_")), undefined, { timeout: 10_000 });

  // Web PNG upload
  await page.setInputFiles("#clipboardImageInput", { name: "t36-web-upload.png", mimeType: "image/png", buffer: pngBuf });
  await page.waitForSelector("#clipboardComposerAttachment:not(.hidden)", { timeout: 5_000 });
  await page.click("#clipboardSendBtn");
  await page.waitForFunction(() => [...document.querySelectorAll("#clipboardHistoryList .clip-list-row")].some((el) => el.textContent.includes("t36-web-upload.png")), undefined, { timeout: 10_000 });

  // Observe native clipboard completion, local feedback, and the cloud receipt separately.
  const copySelector = "#clipboardDetailCopyBtn";
  await page.locator('#clipboardHistoryList .clip-list-row', { hasText: "来自 Pixel 的第一行" }).click();
  await beginInteractionTiming(copySelector, {
    localFeedback: '#clipboardDetailCopyBtn[data-feedback-state="success"]',
  }, { traceClipboard: true });
  const receiptResponse = page.waitForResponse((response) =>
    new URL(response.url()).pathname === `/api/clipboard/items/${androidText.json.item.id}/receipt`, { timeout: 8_000 });
  const tCopy0 = performance.now();
  await page.click(copySelector);
  acceptance.metrics.copy = await measureTiming("localFeedbackAfterFrame");
  acceptance.metrics.copy.playwrightMs = Math.round(performance.now() - tCopy0);
  acceptance.metrics.copy.inPageMs = await page.evaluate(() => {
    const value = document.getElementById("clipboardDetailCopyBtn").dataset.lastCopyPerfMs;
    return value === undefined ? null : Number(value);
  });
  const copyPath = acceptance.metrics.copy.msFromInput;
  assert.ok(copyPath.clipboardStart >= copyPath.dispatch && copyPath.clipboardDone >= copyPath.clipboardStart, "native clipboard completion must be measured");
  assert.ok(copyPath.localFeedback >= copyPath.clipboardDone, "local success must follow the system write");
  assert.equal(await page.evaluate(async () => (await navigator.clipboard.readText()).replaceAll("\r\n", "\n")), "来自 Pixel 的第一行\n第二行日本語テスト & English Sync");
  const receipt = await receiptResponse;
  assert.equal(receipt.status(), 200);
  assert.equal((await receipt.json()).updated, 1);
  await page.waitForFunction(() => document.querySelector("#clipboardDetailMetaGrid")?.textContent?.includes("已复制"), undefined, { timeout: 8_000 });
  const receiptTiming = await measureTiming("localFeedbackAfterFrame");
  acceptance.metrics.copy.network = receiptTiming.network;
  acceptance.metrics.copy.receiptPlaywrightMs = Math.round(performance.now() - tCopy0);

  // Independently prove local feedback and the OS clipboard while the copied receipt is held.
  const ownTextRow = page.locator('#clipboardHistoryList .clip-list-row', { hasText: "AerisLongWord_" });
  await ownTextRow.click();
  const webClipId = await ownTextRow.getAttribute("data-clip-id");
  const webReceiptUrl = `**/api/clipboard/items/${webClipId}/receipt`;
  let releaseReceipt;
  const receiptGate = new Promise((resolve) => { releaseReceipt = resolve; });
  await page.route(webReceiptUrl, async (route) => {
    await receiptGate;
    await route.continue();
  }, { times: 1 });
  const heldReceiptResponse = page.waitForResponse((response) =>
    new URL(response.url()).pathname === `/api/clipboard/items/${webClipId}/receipt`, { timeout: 8_000 });
  try {
    await page.click(copySelector);
    await page.waitForSelector('#clipboardDetailCopyBtn[data-feedback-state="success"]', { timeout: 4_000 });
    assert.equal(await page.evaluate(async () => (await navigator.clipboard.readText()).replaceAll("\r\n", "\n")), webLongLine);
    assert.doesNotMatch(await page.locator("#clipboardDetailMetaGrid").textContent(), /已复制/);
  } finally {
    releaseReceipt();
  }
  assert.equal((await heldReceiptResponse).status(), 200);
  await page.waitForFunction(() => document.querySelector("#clipboardDetailMetaGrid")?.textContent?.includes("已复制"));
  acceptance.checks.push("system_copy_feedback_while_cloud_receipt_is_held");

  // Android polls back Web's sent items & image bytes
  const androidAfterWeb = await androidApi("GET", "/api/clipboard/items?limit=20");
  assert.equal(androidAfterWeb.status, 200);
  assert.ok(androidAfterWeb.json.items.some((i) => i.content_text.includes("AerisLongWord_")), "Android should receive Web multiline item");
  const webUploadedImg = androidAfterWeb.json.items.find((i) => i.image_name === "t36-web-upload.png");
  assert.ok(webUploadedImg?.attachment_file_id, "Android should receive Web uploaded image metadata");
  const authImgRes = await androidApi("POST", `/api/clipboard/images/${webUploadedImg.attachment_file_id}/authorize`, {});
  assert.equal(authImgRes.status, 200);
  const dlImgRes = await androidApi("GET", authImgRes.json.download.url);
  assert.equal(dlImgRes.status, 200);
  assert.equal(dlImgRes.bytes.length, pngBuf.length);

  // Test Clipboard API read denied fallback gracefully (must not trigger pageerror)
  await page.evaluate(() => {
    navigator.clipboard.readText = () => Promise.reject(new DOMException("Permission denied", "NotAllowedError"));
  });
  await page.click("#clipboardReadSystemBtn");
  await page.waitForSelector("#clipboardComposerHint:not(.hidden)", { timeout: 5_000 });
  acceptance.checks.push("web_to_android_sync_copy_receipt_and_denied_fallback");

  // 5. Sensitive Content Guard + Reveal + Search Exclusion
  const secretKey = "API_SECRET=" + "sk-" + "proj-supersecretkeyvalue1234567890";
  await page.fill("#clipboardComposerInput", secretKey);
  await page.waitForSelector("#clipboardSensitiveGuard:not(.hidden)", { timeout: 5_000 });
  await page.click("#clipboardSendBtn");
  await page.waitForFunction(() => document.getElementById("clipboardComposerHint")?.textContent?.includes("确认"), undefined, { timeout: 5_000 });
  await page.click("#clipboardConfirmSensitiveSendBtn");
  await page.waitForFunction(() => [...document.querySelectorAll("#clipboardHistoryList .clip-list-row")].some((el) => el.textContent.includes("敏感内容已隐藏")), undefined, { timeout: 10_000 });
  await page.locator('#clipboardHistoryList .clip-list-row', { hasText: "敏感内容已隐藏" }).click();
  await page.waitForSelector("#clipboardDetailRevealBtn", { timeout: 5_000 });
  await page.click("#clipboardDetailRevealBtn");
  await page.waitForFunction(() => document.querySelector("#clipboardDetailStage")?.textContent?.includes("supersecretkeyvalue1234567890"), undefined, { timeout: 5_000 });

  // Open Command Palette (Ctrl+K) -> search 'Pixel' finds clipboard item; searching 'supersecretkeyvalue' MUST return 0!
  await page.keyboard.press("Control+k");
  await page.waitForSelector("#commandPaletteModal:not(.hidden)");
  await page.fill("#commandPaletteInput", "supersecretkeyvalue");
  await page.waitForTimeout(350);
  const sensLeakCount = await page.evaluate(() => document.querySelectorAll("#commandPaletteList .v3-cmd-item").length);
  assert.equal(sensLeakCount, 0, "sensitive clipboard items must never appear in Task35 search");
  await page.fill("#commandPaletteInput", "v Pixel");
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("来自 Pixel")), undefined, { timeout: 8_000 });
  await page.keyboard.press("Enter");
  await page.waitForSelector("#commandPaletteModal.hidden", { state: "hidden" });
  acceptance.checks.push("sensitive_guard_reveal_and_search_exclusion");

  // 6. Favorite + Device Permission Modal + Recall Anti-Resurrection
  await page.waitForTimeout(300);
  await page.locator('#clipboardHistoryList .clip-list-row', { hasText: "来自 Pixel 的第一行" }).click();
  const favRespPromise = page.waitForResponse((r) => r.url().includes("/favorite"), { timeout: 6_000 }).catch(() => null);
  await page.click("#clipboardDetailFavoriteBtn");
  const favResp = await favRespPromise;
  if (!favResp || favResp.status() >= 400) {
    throw new Error(`favorite failed: status=${favResp?.status()} body=${await favResp?.text().catch(() => "")} btnDisabled=${await page.locator("#clipboardDetailFavoriteBtn").isDisabled()} selected=${await page.locator("#clipboardDetailTypeBadge").textContent()}`);
  }
  await page.waitForFunction(() => document.querySelector("#clipboardDetailFavoriteBtn")?.getAttribute("aria-pressed") === "true", undefined, { timeout: 5_000 });

  await page.click("#clipboardDevicesBtn");
  await page.waitForSelector("#clipboardDevicesModal:not(.hidden)");
  await page.waitForTimeout(260);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, "desktop-1440-devices-modal.png") });
  await page.click('#clipboardDevicesModal [data-close-modal="clipboardDevicesModal"]');
  await page.waitForSelector("#clipboardDevicesModal.hidden", { state: "hidden" });

  await page.locator('#clipboardHistoryList .clip-list-row', { hasText: "AerisLongWord_" }).click();
  await page.click("#clipboardDetailRecallBtn");
  await page.waitForSelector("#confirmModal:not(.hidden)");
  await page.click("#acceptConfirmBtn");
  await page.waitForFunction(() => ![...document.querySelectorAll("#clipboardHistoryList .clip-list-row")].some((el) => el.textContent.includes("AerisLongWord_")), undefined, { timeout: 8_000 });
  const androidAfterRecall = await androidApi("GET", "/api/clipboard/items?limit=20");
  assert.equal(androidAfterRecall.json.items.some((i) => i.content_text.includes("AerisLongWord_")), false, "recalled item must stay invisible to Android peer");
  acceptance.checks.push("favorite_device_modal_and_recall_anti_resurrection");

  // 7. Offline send queue + online recovery
  offlineEnabled = true;
  await context.setOffline(true);
  await page.fill("#clipboardComposerInput", "OfflineQueuedClip_SyncTest");
  await page.click("#clipboardSendBtn");
  await page.waitForFunction(() => [...document.querySelectorAll("#clipboardHistoryList .clip-list-row")].some((el) => el.textContent.includes("OfflineQueuedClip_SyncTest") && el.textContent.includes("等待上传")), undefined, { timeout: 8_000 });
  await page.screenshot({ path: path.join(EVIDENCE_DIR, "desktop-1440-offline-queue.png") });

  await context.setOffline(false);
  offlineEnabled = false;
  await page.click("#clipboardRefreshBtn");
  await page.waitForFunction(() => [...document.querySelectorAll("#clipboardHistoryList .clip-list-row")].some((el) => el.textContent.includes("OfflineQueuedClip_SyncTest") && el.textContent.includes("已同步至云端")), undefined, { timeout: 12_000 });
  acceptance.checks.push("offline_queue_and_idempotent_recovery");

  // 8. Responsive Viewports (320..2560) + Light/Dark screenshots + Mobile Master-Detail test
  await page.locator('#clipboardHistoryList .clip-list-row', { hasText: "来自 Pixel 的第一行" }).click();
  for (const vp of [
    { label: "desktop-2560", width: 2560, height: 1440, theme: "light" },
    { label: "desktop-1920", width: 1920, height: 1080, theme: "light" },
    { label: "desktop-1440", width: 1440, height: 900, theme: "light" },
    { label: "desktop-1440-dark", width: 1440, height: 900, theme: "dark" },
    { label: "desktop-1280", width: 1280, height: 760, theme: "light" },
    { label: "tablet-1024", width: 1024, height: 768, theme: "light" },
    { label: "tablet-768", width: 768, height: 1024, theme: "light" },
    { label: "mobile-412", width: 412, height: 915, theme: "light" },
    { label: "mobile-390", width: 390, height: 844, theme: "light" },
    { label: "mobile-390-dark", width: 390, height: 844, theme: "dark" },
    { label: "mobile-384", width: 384, height: 854, theme: "light" },
    { label: "mobile-360", width: 360, height: 800, theme: "light" },
    { label: "mobile-320", width: 320, height: 568, theme: "light" },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.evaluate((t) => {
      document.documentElement.dataset.theme = t;
      window.scrollTo(0, 0);
    }, vp.theme);
    await page.waitForTimeout(80);
    const geom = await page.evaluate(() => {
      const actions = document.querySelector(".clip-header-actions").getBoundingClientRect();
      const sizes = ["clipboardReadSystemBtn", "clipboardDevicesBtn", "clipboardSendBtn"].map((id) =>
        document.getElementById(id).getBoundingClientRect().height);
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        headerActionsVisible: actions.width > 0 && actions.left >= 0 && actions.right <= window.innerWidth + 1,
        minPrimaryTargetHeight: Math.min(...sizes),
        independentDesktopScroll: [".clip-master-pane", ".clip-detail-pane"].every((selector) => {
          const pane = document.querySelector(selector);
          const style = getComputedStyle(pane);
          return style.overflowY === "auto" && style.maxHeight !== "none";
        }),
      };
    });
    assert.ok(geom.scrollWidth <= geom.innerWidth + 1, `${vp.label} overflow: ${JSON.stringify(geom)}`);
    assert.ok(geom.headerActionsVisible, `${vp.label} header actions are horizontally clipped`);
    if (vp.width <= 600) assert.ok(geom.minPrimaryTargetHeight >= 44, `${vp.label} primary touch target under 44px`);
    if (vp.width > 900) assert.ok(geom.independentDesktopScroll, `${vp.label} separate-scroll layout lost`);
    if (vp.label === "desktop-1440-dark") {
      const surfaces = await page.evaluate(() => {
        const sample = document.createElement("div");
        sample.style.backgroundColor = "var(--ds-surface-raised)";
        document.body.append(sample);
        const themeSurface = getComputedStyle(sample).backgroundColor;
        sample.remove();
        return {
          themeSurface,
          clipboardSurfaces: [".clip-composer", ".clip-master-pane", ".clip-detail-pane"].map((selector) =>
            getComputedStyle(document.querySelector(selector)).backgroundColor),
        };
      });
      assert.deepEqual(surfaces.clipboardSurfaces, Array(3).fill(surfaces.themeSurface), "clipboard surfaces must follow dark theme");
      acceptance.visualChecks.darkSurfaces = surfaces;
    }
    acceptance.viewports.push({ ...vp, ...geom });
    if (["desktop-1440", "desktop-1440-dark", "tablet-768", "mobile-390", "mobile-390-dark", "mobile-320"].includes(vp.label)) {
      await page.screenshot({ path: path.join(EVIDENCE_DIR, `${vp.label}-clipboard.png`) });
    }
    if (vp.label === "mobile-390") {
      // Drive the responsive drilldown through Chromium's touch input.
      const touch = async (locator) => {
        await locator.scrollIntoViewIfNeeded();
        const bounds = await locator.boundingBox();
        assert.ok(bounds);
        const { x, y } = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      };
      const firstRow = page.locator('#clipboardHistoryList .clip-list-row').first();
      const firstRowId = await firstRow.getAttribute("data-clip-id");
      await touch(firstRow);
      await page.waitForFunction(() => document.getElementById("clipboardWorkspace")?.dataset.mobileDetail === "open");
      const back = page.locator("#clipboardDetailBackMobileBtn");
      assert.ok((await back.boundingBox()).height >= 44, "detail back touch target under 44px");
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "mobile-390-detail.png") });
      await touch(back);
      await page.waitForFunction(() => document.getElementById("clipboardWorkspace")?.dataset.mobileDetail === "closed");
      acceptance.visualChecks.touchListDetailReturn = true;
      acceptance.visualChecks.focusRestored = await page.evaluate((id) => document.activeElement?.dataset.clipId === id, firstRowId);
    }
  }
  await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
  await page.setViewportSize({ width: 1440, height: 900 });
  // Measure warm cached panel open (switch to tools briefly, then back to clipboard)
  await page.click('#v3Sidebar [data-v3-nav="tools"]');
  await page.waitForSelector("#toolsPanel:not(.hidden)", { timeout: 5_000 });
  await beginInteractionTiming(clipboardNav, {
    cachedRows: "#clipboardPage:not(.hidden) #clipboardHistoryList .clip-list-row",
  });
  const tWarmOpen0 = performance.now();
  await page.click(clipboardNav);
  acceptance.metrics.openCached = await measureTiming("cachedRowsAfterFrame");
  acceptance.metrics.openCached.playwrightMs = Math.round(performance.now() - tWarmOpen0);
  acceptance.metrics.openCached.inPageMs = await page.evaluate(() => {
    const value = document.getElementById("clipboardPage").dataset.lastOpenCachedPerfMs;
    return value === undefined ? null : Number(value);
  });
  acceptance.checks.push("multi_viewport_light_dark_and_mobile_drilldown");

  // The reduced-motion route uses the existing fade, with no translating frames.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.click('#v3Sidebar [data-v3-nav="tools"]');
  await page.waitForSelector("#toolsPanel:not(.hidden)");
  await page.evaluate(() => {
    document.addEventListener("click", (event) => {
      if (!event.target.closest('#v3Sidebar [data-v3-nav="clipboard"]')) return;
      queueMicrotask(() => {
        const [entrance] = document.getElementById("clipboardPage").getAnimations();
        window.__task36ReducedEntrance = entrance ? {
          frames: entrance.effect.getKeyframes(),
          duration: entrance.effect.getTiming().duration,
        } : null;
      });
    }, { once: true });
  });
  await page.click(clipboardNav);
  const reducedEntrance = await page.evaluate(() => window.__task36ReducedEntrance);
  assert.equal(reducedEntrance?.duration, 90);
  assert.ok(reducedEntrance.frames.every((frame) => !frame.transform));
  acceptance.visualChecks.reducedMotionFadeMs = reducedEntrance.duration;
  await page.emulateMedia({ reducedMotion: "no-preference" });

  // 9. Logout wipes clipboard localStorage cache & t36userb sees 0 items from t36usera
  await page.click("#accountMenu > summary");
  await page.waitForSelector("#logoutBtn:not(.hidden)", { state: "visible" });
  signedIn = false;
  await page.click("#logoutBtn");
  await page.waitForFunction(() => document.getElementById("accountBadge")?.textContent?.includes("未登录") || !document.getElementById("loginForm")?.classList.contains("hidden"), undefined, { timeout: 10_000 });
  const residualCacheKeys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("aerisCloudClipboardCache:v1:")));
  assert.deepEqual(residualCacheKeys, [], "logout must wipe clipboard local cache");

  await page.goto(`${origin}/login`, { waitUntil: "domcontentloaded" });
  await page.fill("#usernameInput", "t36userb");
  await page.fill("#secretInput", "AerisT36!PassB2");
  await page.click("#loginSubmitBtn");
  await page.waitForFunction(() => document.getElementById("accountBadge")?.textContent?.includes("t36userb"), undefined, { timeout: 15_000 });
  signedIn = true;
  await dismissSiteNoticeIfShown();
  await page.click('#v3Sidebar [data-v3-nav="clipboard"]');
  await page.waitForSelector("#clipboardPage:not(.hidden)");
  await page.waitForSelector("#clipboardEmptyState:not(.hidden)", { timeout: 10_000 });
  acceptance.checks.push("logout_cache_wipe_and_cross_account_isolation");

  if (RECORD_VIDEO) {
    await cdp.send("Page.stopScreencast");
    const ffmpeg = resolveFfmpeg();
    if (ffmpeg && frameSeq >= 5) {
      execFileSync(ffmpeg, [
        "-y", "-framerate", "8",
        "-i", path.join(frameDir, "frame_%04d.png"),
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        path.join(EVIDENCE_DIR, "clipboard-flow.mp4"),
      ], { stdio: "ignore", windowsHide: true });
      acceptance.videoGenerated = true;
    }
  }
  acceptance.videoFrames = frameSeq;

  const unexpectedHttpErrors = httpErrors.filter((item) => {
    const isGuest401 = item.status === 401 && !item.signedIn && (item.url.endsWith("/api/auth/session") || item.url.endsWith("/api/health"));
    return !isGuest401;
  });
  const unexpectedConsoleErrors = consoleErrors.filter((entry) => {
    const isGuest401 = !entry.signedIn && entry.text.includes("status of 401 (Unauthorized)");
    const isOfflineErr = entry.offlineEnabled && (entry.text.includes("ERR_INTERNET_DISCONNECTED") || entry.text.includes("ERR_FAILED"));
    return !isGuest401 && !isOfflineErr;
  });
  assert.deepEqual(unexpectedHttpErrors, [], `unexpected HTTP >=400 responses: ${JSON.stringify(unexpectedHttpErrors)}`);
  assert.deepEqual(unexpectedConsoleErrors, [], `unexpected console errors: ${JSON.stringify(unexpectedConsoleErrors)}`);
  assert.deepEqual(pageErrors, [], `unexpected page errors: ${JSON.stringify(pageErrors)}`);

  await fsp.writeFile(REPORT_PATH, JSON.stringify({ status: "PASS", ...acceptance }, null, 2) + "\n");
  console.log(`Task36 Cloud Clipboard Browser E2E PASSED (${acceptance.checks.length} checks, ${acceptance.viewports.length} viewports).`);
  console.log(REPORT_PATH);
} catch (error) {
  await fsp.writeFile(REPORT_PATH, JSON.stringify({ status: "FAIL", ...acceptance, error: String(error) }, null, 2) + "\n");
  console.error(REPORT_PATH);
  throw error;
} finally {
  if (browser) await browser.close().catch(() => {});
  if (frameDir) await fsp.rm(frameDir, { recursive: true, force: true });
  if (server) await new Promise((r) => server.close(r));
  await mf.dispose().catch(() => {});
}
