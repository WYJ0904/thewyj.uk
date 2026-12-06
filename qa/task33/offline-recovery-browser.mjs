import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import vm from "node:vm";
import { Miniflare } from "miniflare";
import { CdpClient, delay } from "../../local-backend/browser_harness.mjs";
import { onRequest as apiRequest } from "../../functions/api/[[path]].js";
import { onRequest as statusRequest } from "../../functions/api/status.js";
import { hashSecret } from "../../functions/_lib/task12-crypto.mjs";
import { isAllowedPagesFile } from "../../scripts/stage_pages_deploy.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const evidenceDir = path.join(root, "docs", "task33", "evidence");
await mkdir(evidenceDir, { recursive: true });

const mf = new Miniflare({
  modules: true,
  script: "export default {fetch(){return new Response('fixture')}}",
  compatibilityDate: "2026-08-06",
  d1Databases: ["WYJ_DB"],
  r2Buckets: ["WYJ_STORAGE"],
});
const db = await mf.getD1Database("WYJ_DB");
const wranglerConfig = JSON.parse(await readFile(path.join(root, "wrangler.jsonc"), "utf8"));
const password = "Synthetic-Task33-Browser-Password-2026!";
const env = {
  ...wranglerConfig.env.preview.vars,
  WYJ_DB: db,
  WYJ_STORAGE: await mf.getR2Bucket("WYJ_STORAGE"),
  WYJ_ENVIRONMENT: "development",
  WORKERS_AI_ENABLED: "false",
  TTS_MODE: "cache-only",
  TASK27_SECURITY_ENABLED: "true",
  EMAIL_SENDING_ENABLED: "false",
  CLOUD_DEEP_HEALTH_CHECKS: "true",
  WYJ_TASK12_PASSWORD_PEPPER: "task33-browser-synthetic-pepper-0123456789abcdef",
  WYJ_TASK14_TEMPORARY_SECRET: "task33-browser-synthetic-share-0123456789abcdef",
  WYJ_TASK20_DEVICE_SESSION_SECRET: "task33-browser-synthetic-device-0123456789abcdef",
  WYJ_TASK27_CHALLENGE_SECRET: "task33-browser-synthetic-challenge-0123456789abcdef",
  WYJ_TASK27_TOTP_KEY: Buffer.alloc(32, 7).toString("base64url"),
};

for (const name of (await readdir(path.join(root, "cloudflare/migrations")))
  .filter((n) => /^\d{4}_.+\.sql$/.test(n))
  .sort()) {
  await db.exec((await readFile(path.join(root, "cloudflare/migrations", name), "utf8")).replace(/\r?\n/g, " "));
}

const nowIso = new Date().toISOString();
for (const [id, username, role] of [
  ["t33-user-a", "t33usera", "user"],
  ["t33-user-b", "t33userb", "user"],
]) {
  await db.prepare(
    `INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at,source_updated_at)
     VALUES(?1,?2,?2,?3,'pbkdf2_sha256',310000,?4,?5,?5,?5,?5)`,
  ).bind(id, username, await hashSecret(password, env.WYJ_TASK12_PASSWORD_PEPPER), role, nowIso).run();
  for (const ent of ["tools_access", "save_tool_config", "temp_sharing", "all_features_access"]) {
    await db.prepare(
      `INSERT INTO task13_user_entitlement_overrides (user_id, entitlement_code, allowed, note, updated_by, updated_at)
       VALUES (?1, ?2, 1, 'task33-browser', 'test', ?3)`,
    ).bind(id, ent, nowIso).run();
  }
}

let simulateReleaseUpgrade = false;
let feedbackPostCount = 0;
let forceFirstFeedbackDropAfterCommit = false;
let configSaveCount = 0;

const spa = new Set([
  "/", "/login", "/register", "/account", "/admin", "/language", "/select",
  "/tools", "/tools/text-stats", "/tools/json-format", "/tools/workflows",
  "/finance", "/transfer", "/recharge", "/changelog", "/status", "/trial", "/download",
]);
const csp = (await readFile(path.join(root, "_headers"), "utf8")).match(/Content-Security-Policy: (.+)/)[1].trim();
const currentRelease = (await readFile(path.join(root, "js/core/config.js"), "utf8")).match(/ASSET_RELEASE = "([^"]+)"/)[1];
const upgradedRelease = "20261206-aeris-t33next";
const rawSw = await readFile(path.join(root, "sw.js"), "utf8");
const upgradedSw = await (async () => {
  let worker = rawSw.replaceAll(currentRelease, upgradedRelease);
  const match = /const TASK26_INTEGRITY = Object\.freeze\((\{[\s\S]*?\})\);/.exec(worker);
  const ctx = { self: { addEventListener() {} } };
  vm.runInNewContext(`${worker}\n;globalThis.__SHELL = INSTALL_SHELL;`, ctx);
  const TEXT_ASSET_RE = /^(?:\/|\/index\.html|.*\.(?:html|css|js|mjs|json|txt|webmanifest|svg))$/i;
  const entries = {};
  for (const url of ctx.__SHELL) {
    const pathname = new URL(url, "https://isolated.example").pathname;
    if (!TEXT_ASSET_RE.test(pathname)) continue;
    const f = pathname === "/" ? "index.html" : pathname.slice(1);
    let text = (await readFile(path.join(root, f), "utf8")).replace(/\r\n?/g, "\n");
    if (f === "index.html" || f.endsWith(".js") || f.endsWith(".webmanifest")) {
      text = text.replaceAll(currentRelease, upgradedRelease);
    }
    entries[url] = createHash("sha256").update(text).digest("hex");
  }
  const hash = createHash("sha256").update(JSON.stringify(Object.entries(entries))).digest("hex");
  return worker
    .replace(match[0], `const TASK26_INTEGRITY = Object.freeze(${JSON.stringify(entries, null, 2)});`)
    .replace(/const PUBLICATION_HASH = "[a-f0-9]{64}";/, `const PUBLICATION_HASH = "${hash}";`);
})();

let base;
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, base);
    if (url.pathname === "/favicon.ico") {
      res.writeHead(204);
      res.end();
      return;
    }
    if (url.pathname.startsWith("/api/")) {
      if (url.pathname === "/api/feedback" && req.method === "POST") feedbackPostCount += 1;
      if (url.pathname === "/api/tools/config/save" && req.method === "POST") configSaveCount += 1;
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
        ...(["GET", "HEAD"].includes(req.method) ? {} : { body: Buffer.concat(chunks) }),
      });
      const tasks = [];
      const context = { request, env, data: { requestId: crypto.randomUUID() }, waitUntil(p) { tasks.push(p); } };
      const response = url.pathname === "/api/status" ? await statusRequest(context) : await apiRequest(context);
      const buf = Buffer.from(await response.arrayBuffer());
      await Promise.allSettled(tasks);
      if (url.pathname === "/api/feedback" && req.method === "POST" && forceFirstFeedbackDropAfterCommit) {
        forceFirstFeedbackDropAfterCommit = false;
        // Simulate lost response after D1 commit (transient 503 response after server wrote row)
        res.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: "响应丢失模拟", code: "gateway_timeout", retryable: true }));
        return;
      }
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(buf);
      return;
    }
    const file = spa.has(url.pathname) || url.pathname.startsWith("/tools/") ? "index.html" : url.pathname.slice(1);
    if (!isAllowedPagesFile(file) || file.startsWith("functions/")) {
      res.writeHead(404);
      res.end();
      return;
    }
    const mime = (file.endsWith(".js") || file.endsWith(".mjs"))
      ? "text/javascript"
      : file.endsWith(".css")
        ? "text/css"
        : file.endsWith(".html")
          ? "text/html"
          : file.endsWith(".png")
            ? "image/png"
            : file.endsWith(".svg")
              ? "image/svg+xml"
              : file.endsWith(".webmanifest")
                ? "application/manifest+json"
                : "application/octet-stream";
    let body = await readFile(path.join(root, file));
    if (simulateReleaseUpgrade) {
      if (file === "sw.js") body = Buffer.from(upgradedSw, "utf8");
      else if (file === "index.html" || file.endsWith(".js") || file.endsWith(".mjs") || file.endsWith(".webmanifest")) {
        body = Buffer.from(body.toString("utf8").replaceAll(currentRelease, upgradedRelease), "utf8");
      }
    }
    res.writeHead(200, {
      "Content-Type": mime,
      "Content-Security-Policy": csp,
      "Cache-Control": "no-store",
      "Service-Worker-Allowed": "/",
    });
    res.end(body);
  } catch (error) {
    res.writeHead(500);
    res.end(error.message);
  }
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
base = `http://127.0.0.1:${server.address().port}`;

const profile = await mkdtemp(path.join(os.tmpdir(), "aeris-task33-browser-"));
const chrome = process.env.AERIS_TEST_CHROME || process.env.CHROME_BIN || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const activeChildren = new Set();

async function launchBrowser() {
  try { await rm(path.join(profile, "DevToolsActivePort"), { force: true }); } catch {}
  const child = spawn(chrome, [
    "--headless=new",
    ...(process.platform === "linux" ? ["--no-sandbox", "--disable-dev-shm-usage"] : []),
    "--remote-debugging-port=0",
    "--remote-debugging-address=127.0.0.1",
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    "--disable-component-update",
  ], { stdio: ["ignore", "pipe", "pipe"] });
  activeChildren.add(child);
  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = "";
    const timer = setTimeout(() => reject(new Error(`Chrome startup timeout: ${stderr}`)), 15_000);
    child.stderr.on("data", (d) => {
      stderr += String(d);
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    child.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited ${code}: ${stderr}`));
    });
  });
  const cdp = new CdpClient(wsUrl);
  await cdp.connect();
  const { targetInfos } = await cdp.send("Target.getTargets");
  const pageTarget = targetInfos.find((t) => t.type === "page") || (await cdp.send("Target.createTarget", { url: "about:blank" }));
  const targetId = pageTarget.targetId;
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });

  const createTabHelper = (sid, tid) => {
    const errors = [];
    cdp.listeners.add((msg) => {
      if (msg.sessionId === sid && msg.method === "Runtime.exceptionThrown") {
        const d = msg.params?.exceptionDetails || {};
        errors.push(`${d.exception?.description || d.text || "Runtime exception"} @ ${d.url || ""}:${d.lineNumber ?? ""}`);
      }
    });
    const send = (method, params = {}) => cdp.send(method, params, sid);
    const evaluate = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || expression);
      return r.result?.value;
    };
    const waitFor = async (expr, timeout = 25_000, label = expr) => {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        if (await evaluate(`(() => { try { return Boolean(${expr}); } catch { return false; } })()`)) return;
        await delay(100);
      }
      const diag = await evaluate("({ boot: document.documentElement.dataset.bootState, href: location.href, rec: document.getElementById('sessionRecoveryMessage')?.textContent || '', bodyLen: document.body?.innerHTML?.length || 0 })").catch(() => ({}));
      throw new Error(`waitFor timeout: ${label} diag=${JSON.stringify(diag)} errors=${JSON.stringify(errors)}`);
    };
    const screenshot = async (name, width = 1440, height = 900, theme = "light") => {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 640 });
      await evaluate(`document.documentElement.dataset.theme = ${JSON.stringify(theme)}`);
      await delay(150);
      const overflow = await evaluate("document.documentElement.scrollWidth > window.innerWidth + 1");
      assert.equal(overflow, false, `horizontal overflow at ${width}px ${theme} (${name})`);
      const { data } = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(path.join(evidenceDir, name), Buffer.from(data, "base64"));
    };
    return { sid, tid, send, evaluate, waitFor, screenshot, errors };
  };

  const tab1 = createTabHelper(sessionId, targetId);
  await tab1.send("Page.enable");
  await tab1.send("Runtime.enable");
  await tab1.send("Log.enable");
  await tab1.send("Network.enable");
  await tab1.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  const closeBrowser = async () => {
    try { await Promise.race([cdp.send("Browser.close").catch(() => {}), delay(1500)]); } catch {}
    cdp.close();
    for (let i = 0; i < 40 && child.exitCode === null; i += 1) await delay(50);
    if (child.exitCode === null) {
      child.kill();
      await Promise.race([new Promise((r) => child.once("exit", r)), delay(1500)]);
    }
    activeChildren.delete(child);
  };

  return { cdp, child, tab1, createTabHelper, closeBrowser };
}

async function loginThroughUi(tab, username) {
  await tab.send("Page.navigate", { url: `${base}/login` });
  await tab.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('loginForm')?.checkVisibility?.()");
  await tab.evaluate(`(() => {
    const u = document.getElementById("usernameInput");
    const s = document.getElementById("secretInput");
    u.value = ${JSON.stringify(username)};
    s.value = ${JSON.stringify(password)};
    u.dispatchEvent(new Event("input", { bubbles: true }));
    s.dispatchEvent(new Event("input", { bubbles: true }));
    document.getElementById("loginSubmitBtn").click();
    return true;
  })()`);
  await tab.waitFor(`document.documentElement.dataset.bootState === 'ready' && !document.getElementById('accountMenu')?.classList.contains('hidden') && document.getElementById('accountBadge')?.textContent?.includes(${JSON.stringify(username)})`, 25_000, `login ${username}`);
}

let browser = await launchBrowser();
try {
  // 1. Login User A & wait for SW activation
  await loginThroughUi(browser.tab1, "t33usera");
  await browser.tab1.waitFor("navigator.serviceWorker?.controller?.scriptURL?.includes('/sw.js')", 25_000, "SW controls page");
  await browser.tab1.screenshot("01-desktop-1440-light-home.png", 1440, 900, "light");

  // 2. Offline Draft Persistence (Feedback + Tool) across reload & complete browser restart (NO auto-submit!)
  await browser.tab1.evaluate("document.getElementById('feedbackBtn')?.click() || document.getElementById('accountMenu')?.querySelector('[data-action=\"feedback\"]')?.click()");
  await browser.tab1.waitFor("!document.getElementById('feedbackModal')?.classList.contains('hidden')", 10_000, "feedback modal open");
  const fbCountBeforeDraft = feedbackPostCount;

  // Go offline & type feedback draft + submit tool text draft
  await browser.tab1.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await browser.tab1.evaluate(`(() => {
    const title = document.getElementById("feedbackTitleInput");
    const content = document.getElementById("feedbackContent");
    title.value = "Task33断网草稿标题";
    content.value = "这段未提交内容在关闭重启后必须还原，但绝不自动上传";
    title.dispatchEvent(new Event("input", { bubbles: true }));
    content.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  })()`);
  await delay(150);
  await browser.tab1.waitFor("!document.getElementById('offlineSyncStatusPill')?.hidden", 5000, "offline pill visible when offline");
  await browser.tab1.screenshot("02-mobile-390-light-offline-pill.png", 390, 844, "light");

  // Capture 320px feedback draft bar
  await browser.tab1.screenshot("03-mobile-320-light-feedback-draft.png", 320, 720, "light");
  const savedBeforeClose = await browser.tab1.evaluate("localStorage.getItem('aerisOfflineDrafts:v1:t33-user-a') || ''");
  assert.ok(savedBeforeClose.includes("Task33断网草稿标题"), `draft must exist in localStorage before close: ${savedBeforeClose}`);

  // Close & relaunch entire Chromium process (hard browser restart) while online
  await browser.closeBrowser();
  browser = await launchBrowser();
  await browser.tab1.send("Page.navigate", { url: `${base}/` });
  await browser.tab1.waitFor("document.documentElement.dataset.bootState === 'ready' && !document.getElementById('accountMenu')?.classList.contains('hidden') && document.getElementById('accountBadge')?.textContent?.includes('t33usera')", 25_000, "relaunch session restored");
  await delay(400);
  assert.equal(feedbackPostCount, fbCountBeforeDraft, "Draft MUST NOT auto-submit after browser restart and network recovery");

  // Open feedback modal -> confirm draft restored & clearable
  await browser.tab1.evaluate("document.getElementById('feedbackBtn')?.click()");
  await browser.tab1.waitFor("!document.getElementById('feedbackModal')?.classList.contains('hidden')", 10_000, "feedback modal reopened");
  const restoredDraft = await browser.tab1.evaluate("({ title: document.getElementById('feedbackTitleInput').value, content: document.getElementById('feedbackContent').value, barHidden: document.getElementById('feedbackDraftBar').classList.contains('hidden') })");
  assert.equal(restoredDraft.title, "Task33断网草稿标题");
  assert.equal(restoredDraft.content, "这段未提交内容在关闭重启后必须还原，但绝不自动上传");
  assert.equal(restoredDraft.barHidden, false);

  // 3. Offline explicit submit -> Outbox -> Dropped HTTP response simulation -> Recovery idempotency!
  await browser.tab1.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await browser.tab1.evaluate(`document.getElementById("feedbackForm").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }))`);
  await browser.tab1.waitFor("document.getElementById('feedbackMessage').textContent.includes('待同步队列')", 8000, "offline feedback queued");
  await browser.tab1.evaluate("document.querySelector('#feedbackModal .modal-close')?.click()");

  // Open Recovery Modal offline & capture desktop + mobile dark/light screenshots
  await browser.tab1.evaluate("document.getElementById('offlineSyncStatusPill').click()");
  await browser.tab1.waitFor("!document.getElementById('offlineRecoveryModal').classList.contains('hidden')", 5000, "recovery modal opened");
  await browser.tab1.waitFor("document.getElementById('offlineOutboxList').textContent.includes('Task33断网草稿标题')", 5000, "outbox row visible");
  await browser.tab1.screenshot("04-desktop-1440-light-recovery-modal.png", 1440, 900, "light");
  await browser.tab1.screenshot("05-mobile-390-dark-recovery-modal.png", 390, 844, "dark");

  // Simulate lost response after D1 write on 1st attempt when coming back online!
  forceFirstFeedbackDropAfterCommit = true;
  await browser.tab1.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  // Wait for auto reconnect flush + backoff retry / manual retry to drain idempotently
  await browser.tab1.evaluate("document.getElementById('offlineSyncRetryAllBtn').click()");
  await browser.tab1.waitFor("document.getElementById('offlineOutboxList').textContent.includes('已确认保存云端')", 12_000, "outbox item synced after dropped first response");
  const fbRowsInD1 = await db.prepare("SELECT COUNT(*) AS c FROM task11_feedback_items WHERE title = ?1").bind("Task33断网草稿标题").first();
  assert.equal(Number(fbRowsInD1.c), 1, "Lost response + retry must result in exactly 1 D1 row via idempotency");
  await browser.tab1.evaluate("document.querySelector('#offlineRecoveryModal .modal-close')?.click()");

  // 4. Account Settings Sync Tab + 768px / 1280px / 1920px / 2560px screenshots
  await browser.tab1.send("Page.navigate", { url: `${base}/account` });
  await browser.tab1.waitFor("Boolean(document.getElementById('accountOfflineRecoverySection'))", 10_000, "account sync section mounted");
  await browser.tab1.evaluate("document.querySelector('[data-account-tab=\"sync\"]')?.click()");
  await delay(200);
  await browser.tab1.screenshot("06-tablet-768-light-account-sync.png", 768, 1024, "light");
  await browser.tab1.screenshot("07-desktop-1280-light-account-sync.png", 1280, 800, "light");
  await browser.tab1.screenshot("08-desktop-1920-dark-account-sync.png", 1920, 1080, "dark");
  await browser.tab1.screenshot("09-desktop-2560-light-account-sync.png", 2560, 1440, "light");

  // 5. Multi-tab recovery coordination: two tabs online simultaneously with 1 queued op
  await browser.tab1.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  const beforeMultiConfigCount = configSaveCount;
  await browser.tab1.evaluate(`(async () => {
    await window.WYJTools.prepare();
    return true;
  })()`);
  // Enqueue a config save directly into shared outbox via UI / tools while offline
  await browser.tab1.evaluate(`(async () => {
    const req = indexedDB.open("aeris-offline-outbox-v1", 1);
    await new Promise((res, rej) => {
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction("ops", "readwrite");
        tx.objectStore("ops").put({
          op_id: "t33-multitab-op-1",
          owner_id: "t33-user-a",
          kind: "tool_config_save",
          label: "多标签并发恢复预设",
          route: "/api/tools/config/save",
          payload: { id: "", tool_id: "json-format", name: "MultiTabPreset", config: { indent: 2 } },
          ref_key: "preset:1",
          depends_on: "",
          state: "queued",
          attempts: 0,
          next_retry_at: 0,
          last_error_code: "",
          last_error_message: "",
          result_id: "",
          created_at: Date.now(),
          updated_at: Date.now(),
          synced_at: null,
        });
        tx.oncomplete = () => res(true);
        tx.onerror = () => rej(tx.error);
      };
    });
  })()`);

  const { targetId: tid2 } = await browser.cdp.send("Target.createTarget", { url: `${base}/account` });
  const { sessionId: sid2 } = await browser.cdp.send("Target.attachToTarget", { targetId: tid2, flatten: true });
  const tab2 = browser.createTabHelper(sid2, tid2);
  await tab2.send("Page.enable");
  await tab2.send("Runtime.enable");
  await tab2.send("Network.enable");
  await tab2.waitFor("document.documentElement.dataset.bootState === 'ready'", 20_000, "tab2 ready");

  await browser.tab1.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await tab2.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await Promise.all([
    browser.tab1.evaluate("window.dispatchEvent(new Event('online'))"),
    tab2.evaluate("window.dispatchEvent(new Event('online'))"),
  ]);
  await delay(1500);
  const cfgRows = await db.prepare("SELECT COUNT(*) AS c FROM task15_saved_tool_configs WHERE name = 'MultiTabPreset'").first();
  assert.equal(Number(cfgRows.c), 1, "Multi-tab recovery must produce exactly 1 config row in D1");
  await browser.cdp.send("Target.closeTarget", { targetId: tid2 });

  // 6. Entitlement revocation stops queued privilege ops cleanly
  await db.prepare("UPDATE task13_user_entitlement_overrides SET allowed = 0 WHERE user_id = 't33-user-a' AND entitlement_code IN ('save_tool_config', 'all_features_access')").run();
  await browser.tab1.evaluate(`(async () => {
    const req = indexedDB.open("aeris-offline-outbox-v1", 1);
    await new Promise((res, rej) => {
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction("ops", "readwrite");
        tx.objectStore("ops").put({
          op_id: "t33-revoked-ent-op",
          owner_id: "t33-user-a",
          kind: "tool_config_save",
          label: "会员过期阻断预设",
          route: "/api/tools/config/save",
          payload: { id: "", tool_id: "json-format", name: "RevokedPreset", config: { indent: 4 } },
          ref_key: "preset:revoked",
          depends_on: "",
          state: "queued",
          attempts: 0,
          next_retry_at: 0,
          last_error_code: "",
          last_error_message: "",
          result_id: "",
          created_at: Date.now(),
          updated_at: Date.now(),
          synced_at: null,
        });
        tx.oncomplete = () => res(true);
        tx.onerror = () => rej(tx.error);
      };
    });
  })()`);
  await browser.tab1.evaluate("window.dispatchEvent(new Event('online'))");
  await browser.tab1.waitFor("document.getElementById('accountOfflineQueueBadge')?.textContent?.includes('需处理')", 15_000, "revoked entitlement marks op needs_attention");
  const revokedRow = await db.prepare("SELECT COUNT(*) AS c FROM task15_saved_tool_configs WHERE name = 'RevokedPreset'").first();
  assert.equal(Number(revokedRow.c), 0, "Revoked entitlement must never write config to D1");

  // 7. Service Worker Version Update while drafts & outbox exist -> preserve User A data
  await browser.tab1.evaluate(`localStorage.setItem("aerisOfflineDrafts:v1:t33-user-a", JSON.stringify({
    schema_version: 1,
    owner_id: "t33-user-a",
    drafts: { "feedback:submit": { id: "feedback:submit", kind: "feedback", label: "跨版本草稿", data: { type: "other", title: "版本升级保留草稿", content: "vNext 保留", include_route: true, include_version: true, include_browser: false }, updated_at: Date.now(), ttl_ms: 86400000, status: "draft" } }
  }))`);
  simulateReleaseUpgrade = true;
  await browser.tab1.send("Page.reload", { ignoreCache: true });
  await browser.tab1.waitFor("document.documentElement.dataset.bootState === 'ready'", 25_000, "upgraded release booted");
  await browser.tab1.waitFor("navigator.serviceWorker?.controller?.scriptURL?.includes('aeris-t33next')", 25_000, "upgraded SW activated");
  const afterUpgradeDraft = await browser.tab1.evaluate("JSON.parse(localStorage.getItem('aerisOfflineDrafts:v1:t33-user-a') || 'null')?.drafts?.['feedback:submit']?.data?.title");
  assert.equal(afterUpgradeDraft, "版本升级保留草稿", "SW & release upgrade must preserve existing drafts");

  // 8. Account Switch Isolation (logout User A -> login User B -> User A drafts/outbox hidden)
  await browser.tab1.evaluate("document.getElementById('logoutBtn')?.click()");
  await browser.tab1.waitFor("!document.getElementById('authModal')?.classList.contains('hidden') || location.pathname === '/login'", 10_000, "logged out");
  await loginThroughUi(browser.tab1, "t33userb");
  await browser.tab1.evaluate("document.getElementById('feedbackBtn')?.click()");
  await browser.tab1.waitFor("!document.getElementById('feedbackModal')?.classList.contains('hidden')", 8000, "user B opened feedback");
  const userBTitle = await browser.tab1.evaluate("document.getElementById('feedbackTitleInput').value");
  assert.equal(userBTitle, "", "User B must NOT see User A feedback draft");
  assert.equal(browser.tab1.errors.length, 0, `Uncaught JS errors observed: ${JSON.stringify(browser.tab1.errors)}`);

  console.log(JSON.stringify({
    ok: true,
    screenshots: 9,
    verified: [
      "sw_activation",
      "offline_draft_restart_no_autosubmit",
      "offline_outbox_lost_response_idempotency",
      "multi_tab_recovery_dedup",
      "entitlement_revocation_stop",
      "sw_release_upgrade_preservation",
      "account_switch_isolation",
      "responsive_light_dark_zero_overflow",
    ],
  }));
} finally {
  await browser.closeBrowser();
  await rm(profile, { recursive: true, force: true }).catch(() => {});
  server.close();
  await Promise.race([mf.dispose().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
  for (const child of activeChildren) {
    try { child.kill(); } catch {}
  }
}
