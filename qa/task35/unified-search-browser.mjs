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
import { hashSecret } from "../../functions/_lib/task12-crypto.mjs";
import { syncLearningData } from "../../functions/_lib/task11-service.mjs";

const ROOT = process.cwd();
const EVIDENCE_DIR = path.join(ROOT, "docs", "task35", "evidence");
const REPORT_PATH = path.join(ROOT, "docs", "task35", "browser-acceptance.json");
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
  const oldMs = nowMs - 45 * 86400_000;
  const oldIso = new Date(oldMs).toISOString();
  const futureIso = new Date(nowMs + 14 * 86400_000).toISOString();
  const TEST_PEPPER = "t35-isolated-test-pepper-0123456789abcdef0123456789";
  const passHashA = await hashSecret("AerisT35!PassA1", TEST_PEPPER);
  const passHashB = await hashSecret("AerisT35!PassB2", TEST_PEPPER);

  await db.prepare(
    `INSERT INTO task25_feature_flags (
       flag_key, description, enabled, kill_switch, channels_json, rollout_basis_points, revision, updated_at
     ) VALUES ('p07_accessibility', 'UI polish', 1, 0, '["stable","beta","experimental"]', 10000, 1, ?1)
     ON CONFLICT(flag_key) DO UPDATE SET
       enabled = 1, kill_switch = 0, channels_json = '["stable","beta","experimental"]', rollout_basis_points = 10000, revision = revision + 1, updated_at = excluded.updated_at`,
  ).bind(nowIso).run();

  await db.prepare(
    `INSERT OR IGNORE INTO task13_membership_plans (code, name, price_cents, currency, lifetime, duration_months, purchasable, priority, description, updated_at)
     VALUES ('all_access_lifetime', '全功能永久', 10000, 'CNY', 1, 0, 1, 90, 't35', ?1),
            ('trial_single_language', '单语言试用', 100, 'CNY', 0, 1, 1, 10, 't35', ?1)`,
  ).bind(nowIso).run();

  for (const u of [
    { id: "t35-e2e-owner", username: "t35owner", hash: passHashA, role: "super_admin", plan: "all_access_lifetime", life: 1 },
    { id: "t35-e2e-a", username: "t35usera", hash: passHashA, role: "user", plan: "all_access_lifetime", life: 1 },
    { id: "t35-e2e-b", username: "t35userb", hash: passHashB, role: "user", plan: "trial_single_language", life: 0 },
  ]) {
    await db.prepare(
      `INSERT INTO task12_users (id, username, username_normalized, password_hash, password_scheme, password_iterations, role, registered_at, created_at, updated_at, source_updated_at)
       VALUES (?1, ?2, ?2, ?3, 'pbkdf2_sha256', 310000, ?4, ?5, ?5, ?5, ?5)`,
    ).bind(u.id, u.username, u.hash, u.role, nowIso).run();
    await db.prepare(
      `INSERT INTO task13_user_memberships (id, user_id, plan_code, starts_at, expires_at, is_lifetime, status, source, source_ref, created_by, metadata_json, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'active', 'test', '', 'test', '{}', ?4, ?4)`,
    ).bind(`mem-${u.id}`, u.id, u.plan, nowIso, u.life ? "" : futureIso, u.life).run();
  }

  for (const [tbl, val] of [
    ["task16_metadata", "5"],
    ["task18_metadata", "1"],
    ["task21_metadata", "9"],
    ["task11_metadata", "1"],
  ]) {
    await db.prepare(
      `INSERT INTO ${tbl} (key, value, updated_at) VALUES ('schema_version', ?1, ?2)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    ).bind(val, nowIso).run();
  }

  await db.prepare(
    `INSERT INTO task16_finance_categories (id, user_id, name, applies_to, color, status, revision, sync_version, created_at, updated_at, deleted_at)
     VALUES ('cat_food_e2e', 't35-e2e-a', '餐饮美食', 'expense', '#2563eb', 'active', 1, 1, ?1, ?1, '')`,
  ).bind(nowIso).run();

  await db.prepare(
    `INSERT INTO task16_finance_transactions (
       id, user_id, direction, amount_minor, currency, category_id, merchant, counterparty, note,
       occurred_at_ms, source_kind, reconciliation_state, status, revision, sync_version, created_at, updated_at, deleted_at
     ) VALUES
       ('tx_e2e_starbucks', 't35-e2e-a', 'expense', 3850, 'CNY', 'cat_food_e2e', '星巴克 Coffee', 'Starbucks', '早餐美式拿铁', ?1, 'manual', 'confirmed', 'active', 1, 1, ?2, ?2, ''),
       ('tx_e2e_usd_old', 't35-e2e-a', 'expense', 4200, 'USD', 'cat_food_e2e', 'Cloudflare Pro', 'CF', '45天前月度账单', ?3, 'manual', 'confirmed', 'active', 1, 2, ?4, ?4, ''),
       ('tx_e2e_jpy', 't35-e2e-a', 'expense', 3200, 'JPY', 'cat_food_e2e', '山手線 Suica', 'JR East', '交通充值', ?1, 'manual', 'confirmed', 'active', 1, 3, ?2, ?2, '')`,
  ).bind(nowMs, nowIso, oldMs, oldIso).run();
  await db.prepare(`UPDATE task16_finance_transactions SET amount_exponent = 0 WHERE id = 'tx_e2e_jpy'`).run();

  await db.prepare(
    `INSERT INTO task21_notification_events (
       event_id, user_id, device_id, fingerprint, source_package, source_type, event_type, parse_status,
       direction, amount_minor, currency, payment_channel, merchant, counterparty, confidence,
       occurred_at_ms, received_at_ms, candidate_id, finance_transaction_id, status, created_at, updated_at
     ) VALUES ('evt_e2e_pdd', 't35-e2e-a', 'dev_e2e_0001', ?1, 'com.tencent.mm', 'notification', 'transaction', 'candidate',
       'expense', 6800, 'CNY', 'wechat', '拼多多百亿补贴', 'PDD', 900, ?2, ?2, 'cand_e2e_pdd', '', 'active', ?3, ?3)`,
  ).bind("b".repeat(64), nowMs, nowIso).run();
  await db.prepare(
    `INSERT INTO task21_notification_candidates (
       id, user_id, event_id, direction, amount_minor, currency, merchant, counterparty,
       payment_channel, occurred_at_ms, confidence, status, finance_transaction_id, created_at, updated_at
     ) VALUES ('cand_e2e_pdd', 't35-e2e-a', 'evt_e2e_pdd', 'expense', 6800, 'CNY', '拼多多百亿补贴', 'PDD', 'wechat', ?1, 900, 'pending', '', ?2, ?2)`,
  ).bind(nowMs, nowIso).run();

  await db.prepare(
    `INSERT INTO task27_notifications (
       id, user_id, message_type, title, body, event_key, created_at,
       category, priority, source_event, action_route, action_label, archived_at, deleted_at, expires_at, updated_at
     ) VALUES
       ('notif_e2e_inbox', 't35-e2e-a', 'membership_expiring', '会员即将到期提醒', '您的套餐将在 2 天后到期', 'k-a-1', ?1, 'membership', 'normal', 'membership_expiring', '/recharge', '续费会员', '', '', '', ?1),
       ('notif_e2e_arch', 't35-e2e-a', 'backup_export_created', '加密备份导出完成', '已生成账户备份 Archive-Dec07', 'k-a-2', ?2, 'backup', 'normal', 'backup_export_created', '/account#data', '查看备份', ?1, '', '', ?1),
       ('notif_e2e_b', 't35-e2e-b', 'account_security', 'UserBPrivateNotice', '用户B私有安全通知', 'k-b-1', ?1, 'security', 'high', 'account_security', '/account#security', '安全中心', '', '', '', ?1)`,
  ).bind(nowIso, oldIso).run();

  await db.prepare(
    `INSERT INTO task31_alert_incidents (
       id, rule_key, status, severity, title, summary, opened_at, last_triggered_at, cooldown_until, updated_at
     ) VALUES ('alert_e2e_1', 'api_5xx_rate_high', 'open', 'critical', 'INTERNAL_OPS_SECRET_ALERT', 'INTERNAL_OPS_SECRET_ALERT', ?1, ?1, ?1, ?1)`,
  ).bind(nowIso).run();

  const b64 = (s) => Buffer.from(s, "utf8").toString("base64url");
  const recAJa = `v1|wrong|${b64("默认")}|${b64("history")}|${b64("ありがとう")}`;
  const recAEn = `v1|wrong|${b64("默认")}|${b64("current")}|${b64("abandon")}`;
  await syncLearningData(db, { id: "t35-e2e-a" }, {
    schema_version: 1,
    client_id: "client_t35_e2e",
    client_version: "v1",
    since_version: 0,
    changes: [
      {
        data_type: "wrong_book",
        record_id: recAEn,
        updated_at: nowIso,
        deleted: false,
        payload: { word: "abandon", language: "english", question_type: "meaning", correct_answer: "放弃；抛弃", last_answer: "保留", wrong_count: 3, last_time: nowIso },
      },
      {
        data_type: "wrong_book",
        record_id: recAJa,
        updated_at: oldIso,
        deleted: false,
        payload: { word: "ありがとう", language: "japanese", question_type: "dictation", correct_answer: "谢谢", last_answer: "すみません", wrong_count: 2, last_time: oldIso },
      },
    ],
  });
}

await fsp.mkdir(EVIDENCE_DIR, { recursive: true });
const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('ok'); } };",
  d1Databases: { WYJ_DB: "wyj-t35-browser" },
});
const db = await mf.getD1Database("WYJ_DB");
await seedDatabase(db);

const env = {
  WYJ_DB: db,
  WYJ_ENVIRONMENT: "development",
  WYJ_TASK12_PASSWORD_PEPPER: "t35-isolated-test-pepper-0123456789abcdef0123456789",
  CLOUD_FOUNDATION_ENABLED: "true",
  CLOUD_STATUS_MODE: "cloud",
  CLOUD_READS_ENABLED: "true",
  CLOUD_WRITES_ENABLED: "true",
  TASK11_CLOUD_READS_ENABLED: "true",
  TASK11_CLOUD_WRITES_ENABLED: "true",
  TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
  TASK13_CLOUD_READS_ENABLED: "true",
  TASK13_CLOUD_WRITES_ENABLED: "true",
  TASK14_CLOUD_READS_ENABLED: "true",
  TASK15_CLOUD_ONLY_ENABLED: "true",
  TASK16_CLOUD_READS_ENABLED: "true",
  TASK16_CLOUD_WRITES_ENABLED: "true",
  TASK18_ADMIN_MESSAGES_ENABLED: "true",
  TASK21_NOTIFICATION_READS_ENABLED: "true",
  TASK22_TRANSFER_READS_ENABLED: "true",
  TASK25_FEATURE_FLAGS_ENABLED: "true",
  TASK26_ADAPTIVE_LEARNING_ENABLED: "true",
  D1_RATE_LIMIT_ENABLED: "false",
};

let server;
let browser;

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
          data: { requestId: `e2e-${Date.now()}` },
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
      const absPath = path.join(ROOT, relPath.replace(/^\/+/, ""));
      if (!absPath.startsWith(ROOT) || !fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) {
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

  const chromeBin = resolveChromeExecutable();
  browser = await chromium.launch({
    headless: true,
    ...(chromeBin ? { executablePath: chromeBin } : {}),
    args: ["--no-sandbox", "--disable-gpu"],
  });

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  let guestSearchApiCalls = 0;

  const httpErrors = [];
  let totalSearchApiCalls = 0;
  let signedIn = false;
  let offlineEnabled = false;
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
    if (req.url().includes("/api/search")) {
      totalSearchApiCalls += 1;
      if (!signedIn) guestSearchApiCalls += 1;
    }
  });

  const acceptance = {
    checks: [],
    metrics: {},
    viewports: [],
    videoFrames: 0,
  };

  // Start optional CDP screencast for evidence video
  const cdp = await context.newCDPSession(page);
  const frameDir = path.join(ROOT, ".wrangler", "t35-frames");
  await fsp.rm(frameDir, { recursive: true, force: true });
  await fsp.mkdir(frameDir, { recursive: true });
  let frameSeq = 0;
  cdp.on("Page.screencastFrame", async (ev) => {
    try {
      const idx = ++frameSeq;
      if (idx <= 240) {
        await fsp.writeFile(path.join(frameDir, `frame_${String(idx).padStart(4, "0")}.png`), Buffer.from(ev.data, "base64"));
      }
      await cdp.send("Page.screencastFrameAck", { sessionId: ev.sessionId });
    } catch (_) {}
  });
  await cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 2, maxWidth: 1280, maxHeight: 800 });

  // 1. Guest check (Ctrl+K + tools search + zero /api/search + Escape)
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#guestLauncherSearchBtn", { state: "visible", timeout: 15_000 });
  await page.waitForFunction(() => document.documentElement.dataset.bootState === "ready" && document.documentElement.dataset.interfacePolicy === "enabled", undefined, { timeout: 15_000 });
  await page.keyboard.press("Control+k");
  await page.waitForSelector("#commandPaletteModal:not(.hidden)", { timeout: 5_000 });
  await page.waitForFunction(() => document.activeElement?.id === "commandPaletteInput");
  await page.fill("#commandPaletteInput", "json");
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("JSON")));
  assert.equal(guestSearchApiCalls, 0, "guest search must not hit /api/search");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#commandPaletteModal.hidden", { state: "hidden", timeout: 5_000 });
  acceptance.checks.push("guest_ctrl_k_and_tools_search_no_401");

  // 2. Login as t35usera
  await page.goto(`${origin}/login`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#usernameInput", { state: "visible", timeout: 15_000 });
  await page.fill("#usernameInput", "t35usera");
  await page.fill("#secretInput", "AerisT35!PassA1");
  await page.click("#loginSubmitBtn");
  await page.waitForFunction(() => document.getElementById("accountBadge")?.textContent?.includes("t35usera") && document.documentElement.dataset.interfacePolicy === "enabled", undefined, { timeout: 15_000 });
  signedIn = true;

  // Test `/` keyboard shortcut and scope prefix `f ` + Backspace
  await page.evaluate(() => document.body.focus());
  await page.keyboard.press("/");
  await page.waitForSelector("#commandPaletteModal:not(.hidden)", { timeout: 5_000 });
  await page.type("#commandPaletteInput", "f ");
  await page.waitForFunction(() => document.getElementById("commandPaletteScopeChip")?.hidden === false && document.getElementById("commandPaletteScopeChip")?.textContent?.includes("财务"));
  await page.keyboard.press("Backspace");
  await page.waitForFunction(() => document.getElementById("commandPaletteScopeChip")?.hidden === true);

  // Full-width / English Starbucks query (cold remote) + cached repeat query comparison
  const coldApiBefore = totalSearchApiCalls;
  const tOpenStart = Date.now();
  await page.fill("#commandPaletteInput", "Ｓｔａｒｂｕｃｋｓ");
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("星巴克 Coffee")), undefined, { timeout: 10_000 });
  acceptance.metrics.starbucksQueryMs = Date.now() - tOpenStart;
  acceptance.metrics.coldRemoteApiCalls = totalSearchApiCalls - coldApiBefore;
  const hasMark = await page.evaluate(() => document.querySelectorAll("#commandPaletteList mark.v3-cmd-mark").length > 0);
  assert.equal(hasMark, true, "matching keyword should be highlighted in <mark>");

  // Local tool query timing (0ms client index) + repeat Starbucks TTL cache hit timing
  const tLocalStart = Date.now();
  await page.fill("#commandPaletteInput", "base64");
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("Base64")));
  acceptance.metrics.localToolFilterMs = Date.now() - tLocalStart;

  const cacheApiBefore = totalSearchApiCalls;
  const tCacheStart = Date.now();
  await page.fill("#commandPaletteInput", "Ｓｔａｒｂｕｃｋｓ");
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("星巴克 Coffee")), undefined, { timeout: 10_000 });
  acceptance.metrics.cachedRepeatQueryMs = Date.now() - tCacheStart;
  acceptance.metrics.cachedRepeatExtraApiCalls = totalSearchApiCalls - cacheApiBefore;
  assert.equal(acceptance.metrics.cachedRepeatExtraApiCalls, 0, "repeat identical query within 45s TTL should hit client cache without extra /api/search call");

  // Screenshot light desktop search
  await page.screenshot({ path: path.join(EVIDENCE_DIR, "desktop-1440-light-search.png") });

  // Multi-currency & pending candidate & CJK/Japanese queries
  await page.fill("#commandPaletteInput", "¥38.5");
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("星巴克 Coffee")));

  await page.fill("#commandPaletteInput", "3200円");
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("山手線 Suica")));

  await page.fill("#commandPaletteInput", "拼多多");
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("拼多多百亿补贴")));

  await page.fill("#commandPaletteInput", "加密备份");
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("加密备份导出完成")));

  await page.fill("#commandPaletteInput", "ありがとう");
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("ありがとう")));

  // Check dark mode desktop screenshot with cross-module results
  await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
  await page.fill("#commandPaletteInput", "");
  await page.click('#commandPaletteFilters [data-cmd-filter="all"]');
  await page.click('#commandPaletteRange [data-cmd-range="today"]');
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("星巴克 Coffee")));
  const oldInToday = await page.evaluate(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("Cloudflare Pro")));
  assert.equal(oldInToday, false, "45-day-old Cloudflare Pro tx must be excluded when range=today");
  await page.screenshot({ path: path.join(EVIDENCE_DIR, "desktop-1440-dark-search.png") });
  await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
  acceptance.checks.push("login_cross_module_search_and_normalization");

  // 3. Keyboard navigation (Tab, ArrowDown, ArrowUp) & Safe Finance jump
  await page.click('#commandPaletteRange [data-cmd-range="all"]');
  await page.click('#commandPaletteSortBtn'); // toggle sort -> recent
  await page.fill("#commandPaletteInput", "星巴克");
  await page.waitForFunction(() => document.querySelector("#commandPaletteList .v3-cmd-item")?.textContent?.includes("星巴克 Coffee"));
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await page.waitForSelector("#financePage:not(.hidden)", { timeout: 10_000 });
  await page.waitForSelector('[data-finance-transaction="tx_e2e_starbucks"]', { timeout: 10_000 });
  await page.screenshot({ path: path.join(EVIDENCE_DIR, "desktop-finance-jump.png") });
  acceptance.checks.push("filters_time_range_sort_and_finance_jump");

  // 4. Notification jump (archived Task34 message)
  await page.keyboard.press("Control+k");
  await page.waitForSelector("#commandPaletteModal:not(.hidden)");
  await page.fill("#commandPaletteInput", "加密备份");
  await page.waitForFunction(() => document.querySelector("#commandPaletteList .v3-cmd-item")?.textContent?.includes("加密备份导出完成"));
  await page.keyboard.press("Enter");
  await page.waitForSelector("#task27Inbox:not(.hidden)", { timeout: 10_000 });
  await page.waitForFunction(() => document.querySelector('#task27Inbox [data-nc-key$="notif_e2e_arch"]')?.classList.contains("is-selected"), undefined, { timeout: 10_000 });
  await page.click('#task27Inbox [data-task27-close]');
  await page.waitForSelector("#task27Inbox.hidden", { state: "hidden", timeout: 5_000 });
  acceptance.checks.push("notification_inbox_jump");

  // 5. Wrong-book jump (Japanese history scope)
  await page.keyboard.press("Control+k");
  await page.waitForSelector("#commandPaletteModal:not(.hidden)");
  await page.fill("#commandPaletteInput", "ありがとう");
  await page.waitForFunction(() => document.querySelector("#commandPaletteList .v3-cmd-item")?.textContent?.includes("ありがとう"));
  await page.keyboard.press("Enter");
  await page.waitForSelector("#wrongView.active, #wrongList .wrong-item", { timeout: 10_000 });
  await page.waitForFunction(() => document.querySelector('#wrongList .wrong-item[data-word="ありがとう"]') !== null, undefined, { timeout: 10_000 });
  acceptance.checks.push("learning_wrong_book_jump");

  // 6. Responsive viewports & Mobile screenshot
  for (const vp of [
    { label: "desktop-1440", width: 1440, height: 900 },
    { label: "desktop-1280", width: 1280, height: 760 },
    { label: "tablet-768", width: 768, height: 1024 },
    { label: "mobile-390", width: 390, height: 844 },
    { label: "mobile-320", width: 320, height: 568 },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.keyboard.press("Control+k");
    await page.waitForSelector("#commandPaletteModal:not(.hidden)");
    await page.fill("#commandPaletteInput", "星巴克");
    await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("星巴克")));
    const geom = await page.evaluate(() => {
      const panel = document.querySelector("#commandPaletteModal .v3-cmd-panel")?.getBoundingClientRect();
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        panelLeft: panel?.left ?? -1,
        panelRight: panel?.right ?? -1,
        panelBottom: panel?.bottom ?? -1,
        innerHeight: window.innerHeight,
      };
    });
    assert.ok(geom.scrollWidth <= geom.innerWidth + 1, `${vp.label} horizontal overflow: ${JSON.stringify(geom)}`);
    assert.ok(geom.panelLeft >= 0 && geom.panelRight <= geom.innerWidth + 1 && geom.panelBottom <= geom.innerHeight + 1, `${vp.label} panel bounds overflow: ${JSON.stringify(geom)}`);
    acceptance.viewports.push({ ...vp, ...geom });
    if (vp.label === "mobile-390") {
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "mobile-390-search.png") });
    }
    await page.keyboard.press("Escape");
    await page.waitForSelector("#commandPaletteModal.hidden", { state: "hidden" });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  acceptance.checks.push("multi_viewport_zero_overflow");

  // 7. Offline fallback test
  offlineEnabled = true;
  await context.setOffline(true);
  await page.keyboard.press("Control+k");
  await page.waitForSelector("#commandPaletteModal:not(.hidden)");
  await page.fill("#commandPaletteInput", "json");
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("JSON")));
  const offlineHint = await page.textContent("#commandPaletteHint");
  assert.ok(offlineHint.includes("离线模式"), `expected offline hint, got: ${offlineHint}`);
  await page.keyboard.press("Escape");
  await page.waitForSelector("#commandPaletteModal.hidden", { state: "hidden" });
  await context.setOffline(false);
  offlineEnabled = false;
  acceptance.checks.push("offline_degradation_local_fallback");

  // 8. Logout + Login t35userb -> cross-account & admin leak guard
  await page.click("#accountMenu > summary");
  await page.waitForSelector("#logoutBtn:not(.hidden)", { state: "visible", timeout: 5_000 });
  signedIn = false;
  await page.click("#logoutBtn");
  await page.waitForFunction(() => document.getElementById("accountBadge")?.textContent?.includes("未登录") || !document.getElementById("loginForm")?.classList.contains("hidden"), undefined, { timeout: 10_000 });
  await page.goto(`${origin}/login`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#usernameInput", { state: "visible" });
  await page.fill("#usernameInput", "t35userb");
  await page.fill("#secretInput", "AerisT35!PassB2");
  await page.click("#loginSubmitBtn");
  await page.waitForFunction(() => document.getElementById("accountBadge")?.textContent?.includes("t35userb"), undefined, { timeout: 15_000 });
  signedIn = true;

  await page.keyboard.press("Control+k");
  await page.waitForSelector("#commandPaletteModal:not(.hidden)");
  await page.fill("#commandPaletteInput", "星巴克");
  await page.waitForTimeout(350);
  const crossHits = await page.evaluate(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].filter((el) => el.textContent.includes("星巴克")).length);
  assert.equal(crossHits, 0, "User B must see 0 finance items from User A");

  await page.fill("#commandPaletteInput", "INTERNAL_OPS_SECRET_ALERT");
  await page.waitForTimeout(350);
  const adminHits = await page.evaluate(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].length);
  assert.equal(adminHits, 0, "User B must see 0 admin internal operational alerts");

  await page.fill("#commandPaletteInput", "UserBPrivateNotice");
  await page.waitForFunction(() => [...document.querySelectorAll("#commandPaletteList .v3-cmd-item")].some((el) => el.textContent.includes("UserBPrivateNotice")));
  acceptance.checks.push("cross_account_and_admin_isolation");

  acceptance.metrics = {
    ...acceptance.metrics,
    ...(await page.evaluate(() => window.__AERIS_SEARCH_METRICS__?.() || {})),
  };

  await cdp.send("Page.stopScreencast");
  acceptance.videoFrames = frameSeq;
  const ffmpeg = resolveFfmpeg();
  if (ffmpeg && frameSeq >= 5) {
    execFileSync(ffmpeg, [
      "-y", "-framerate", "8",
      "-i", path.join(frameDir, "frame_%04d.png"),
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
      path.join(EVIDENCE_DIR, "search-flow.mp4"),
    ], { stdio: "ignore", windowsHide: true });
    acceptance.videoGenerated = true;
  }
  await fsp.rm(frameDir, { recursive: true, force: true });

  const unexpectedHttpErrors = httpErrors.filter((item) => {
    const isExpectedGuestAuthProbe = item.status === 401
      && !item.signedIn
      && (item.url.endsWith("/api/auth/session") || item.url.endsWith("/api/health"));
    return !isExpectedGuestAuthProbe;
  });
  const unexpectedConsoleErrors = consoleErrors.filter((entry) => {
    const isExpectedGuest401 = !entry.signedIn && entry.text.includes("status of 401 (Unauthorized)");
    const isExpectedOfflineDisconnect = entry.offlineEnabled && entry.text.includes("ERR_INTERNET_DISCONNECTED");
    return !isExpectedGuest401 && !isExpectedOfflineDisconnect;
  });
  assert.deepEqual(unexpectedHttpErrors, [], `unexpected HTTP >=400 responses: ${JSON.stringify(unexpectedHttpErrors)}`);
  assert.deepEqual(unexpectedConsoleErrors, [], `unexpected console errors: ${JSON.stringify(unexpectedConsoleErrors)}`);
  assert.deepEqual(pageErrors, [], `unexpected page errors: ${JSON.stringify(pageErrors)}`);

  await fsp.writeFile(REPORT_PATH, JSON.stringify({ status: "PASS", ...acceptance }, null, 2) + "\n");
  console.log(`Task35 Unified Business Search Browser E2E PASSED (${acceptance.checks.length} checks, ${acceptance.viewports.length} viewports, ${frameSeq} screencast frames).`);
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) await new Promise((r) => server.close(r));
  await mf.dispose().catch(() => {});
}
