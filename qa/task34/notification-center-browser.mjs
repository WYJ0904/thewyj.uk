import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Miniflare } from "miniflare";
import { CdpClient, openPage, delay } from "../../local-backend/browser_harness.mjs";
import { onRequest as apiRequest } from "../../functions/api/[[path]].js";
import { onRequest as statusRequest } from "../../functions/api/status.js";
import { hashSecret } from "../../functions/_lib/task12-crypto.mjs";
import { isAllowedPagesFile } from "../../scripts/stage_pages_deploy.mjs";
import { consentStatement } from "../../functions/_lib/task27-policy.mjs";
import { emitSystemNotification } from "../../functions/_lib/task34-notifications.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const screenshotsDir = path.join(root, "docs", "task34", "screenshots");
await mkdir(screenshotsDir, { recursive: true });

const mf = new Miniflare({
  modules: true,
  script: "export default {fetch(){return new Response('fixture')}}",
  compatibilityDate: "2026-08-06",
  d1Databases: ["WYJ_DB"],
  r2Buckets: ["WYJ_STORAGE"],
});
const db = await mf.getD1Database("WYJ_DB");
const r2 = await mf.getR2Bucket("WYJ_STORAGE");
const wranglerConfig = JSON.parse(await readFile(path.join(root, "wrangler.jsonc"), "utf8"));
const password = "Synthetic-Task34-Browser-Password-2026!";
const env = {
  ...wranglerConfig.env.preview.vars,
  WYJ_DB: db,
  WYJ_STORAGE: r2,
  WYJ_ENVIRONMENT: "development",
  WORKERS_AI_ENABLED: "false",
  TTS_MODE: "cache-only",
  CLOUD_FOUNDATION_ENABLED: "true",
  TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
  TASK13_CLOUD_READS_ENABLED: "true",
  TASK13_CLOUD_WRITES_ENABLED: "true",
  TASK18_ADMIN_MESSAGES_ENABLED: "true",
  TASK27_SECURITY_ENABLED: "true",
  TASK27_SECURITY_CENTER_ENABLED: "true",
  TASK29_BACKUP_ENABLED: "true",
  TASK30_PRIVACY_ENABLED: "true",
  TASK31_OBSERVABILITY_ENABLED: "true",
  EMAIL_SENDING_ENABLED: "false",
  D1_RATE_LIMIT_ENABLED: "false",
  WYJ_TASK12_PASSWORD_PEPPER: "task34-browser-synthetic-pepper-0123456789abcdef",
  WYJ_TASK14_TEMPORARY_SECRET: "task34-browser-synthetic-share-0123456789abcdef",
  WYJ_TASK20_DEVICE_SESSION_SECRET: "task34-browser-synthetic-device-0123456789abcdef",
  WYJ_TASK27_CHALLENGE_SECRET: "task34-browser-synthetic-challenge-0123456789abcdef",
  WYJ_TASK27_TOTP_KEY: Buffer.alloc(32, 7).toString("base64url"),
};

for (const name of (await readdir(path.join(root, "cloudflare/migrations")))
  .filter((n) => /^\d{4}_.+\.sql$/.test(n))
  .sort()) {
  await db.exec((await readFile(path.join(root, "cloudflare/migrations", name), "utf8")).replace(/\r?\n/g, " "));
}

const nowIso = new Date().toISOString();
const yesterdayIso = new Date(Date.now() - 86400_000).toISOString();
const hash = await hashSecret(password, env.WYJ_TASK12_PASSWORD_PEPPER);

for (const [id, username, role] of [
  ["t34-e2e-owner", "t34owner", "super_admin"],
  ["t34-e2e-user", "t34user", "user"],
]) {
  await db.prepare(
    `INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at,source_updated_at)
     VALUES(?1,?2,?2,?3,'pbkdf2_sha256',310000,?4,?5,?5,?5,?5)`,
  ).bind(id, username, hash, role, nowIso).run();
  await db.prepare(
    `INSERT INTO task27_security(user_id,verified_email,email_verified_at,password_age_start_at)
     VALUES(?1,?2,?3,?3)`,
  ).bind(id, `${username}@example.test`, nowIso).run();
  await consentStatement(db, id, "task34-e2e").run();
  await db.prepare(
    `INSERT OR IGNORE INTO task13_user_entitlement_overrides (user_id, entitlement_code, allowed, note, updated_by, updated_at)
     VALUES (?1, 'all_features_access', 1, 'task34-e2e', 'test', ?2)`,
  ).bind(id, nowIso).run();
}

// Seed realistic mix across categories & dates for t34-e2e-user
await emitSystemNotification(env, {
  userId: "t34-e2e-user",
  sourceEvent: "new_session_login",
  eventKey: "e2e-sec-1",
  title: "检测到新的浏览器设备登录",
  body: "您的账户刚刚在上海节点完成新的浏览器登录。如果并非本人操作，请前往安全中心撤销会话并修改密码。",
  priority: "urgent",
  createdAt: nowIso,
});
await emitSystemNotification(env, {
  userId: "t34-e2e-user",
  sourceEvent: "membership_expiring",
  eventKey: "e2e-mem-1",
  title: "月度专业会员将在 3 天后到期",
  body: "当前「全站专业会员」将于近期到期。续费后可继续使用云端账本 AI 分析与加密备份功能，现有本地记录不会丢失。",
  priority: "high",
  createdAt: nowIso,
});
await emitSystemNotification(env, {
  userId: "t34-e2e-user",
  sourceEvent: "sync_outbox_failed",
  eventKey: "e2e-sync-1",
  title: "离线待同步记录需要确认",
  body: "您有 2 条离线更改多次自动提交未果。请前往账户同步面板查看具体队列项并执行重试或放弃。长文本断行校验：https://thewyj.uk/verify/token_abcdefghijklmnopqrstuvwxyz_1234567890_verylongunbrokentoken",
  priority: "high",
  createdAt: yesterdayIso,
});
await emitSystemNotification(env, {
  userId: "t34-e2e-user",
  sourceEvent: "backup_export_created",
  eventKey: "e2e-bkp-1",
  title: "加密数据备份已就绪",
  body: "您的全站账户数据与学习进度加密备份已生成并完成完整性校验，可随时在数据中心下载保存。",
  priority: "normal",
  createdAt: yesterdayIso,
});
await emitSystemNotification(env, {
  userId: "t34-e2e-user",
  sourceEvent: "service_incident",
  eventKey: "e2e-sys-1",
  title: "服务状态通告：云同步延迟已恢复",
  body: "此前部分节点发生的同步接口响应延迟已完全恢复正常，离线队列中的记录均已支持自动续传。",
  priority: "low",
  createdAt: yesterdayIso,
});

// Seed pending/failed delivery on owner + internal admin alert for admin diagnostics E2E
await db.prepare(
  `INSERT INTO task34_notification_deliveries (id, event_key, user_id, category, source_event, status, attempts, payload_json, next_retry_at, created_at, updated_at)
   VALUES ('e2e-deliv-1', 'e2e-retry-item', 't34-e2e-owner', 'system', 'system_notice', 'failed', 2, ?1, ?2, ?2, ?2)`,
).bind(
  JSON.stringify({
    userId: "t34-e2e-owner",
    category: "system",
    sourceEvent: "system_notice",
    priority: "normal",
    title: "管理员手动重试补发的通知",
    body: "此通知通过管理后台重发机制完成补偿投递。",
    actionRoute: "/status",
    actionLabel: "服务状态",
  }),
  new Date(Date.now() - 60_000).toISOString(),
).run();

await db.prepare(
  `INSERT INTO admin_messages (id, title, body, message_type, sender_user_id, sender_username, sender_role, target_scope, requires_confirmation, status, expires_at, idempotency_key, recipient_count, request_id, created_at, updated_at, delivery_channel, category, priority, is_internal_alert)
   VALUES ('adm-e2e-internal', '内部运维告警：D1 延迟阈值', '仅管理员可见的诊断信息', 'account', 't34-e2e-owner', 't34owner', 'super_admin', 'single', 0, 'active', '', 'e2e-internal-alert-key-01', 1, 'task31-alert', ?1, ?1, 'inbox', 'system', 'urgent', 1)`,
).bind(nowIso).run();
await db.prepare(
  `INSERT INTO admin_message_recipients (message_id, user_id, created_at) VALUES ('adm-e2e-internal', 't34-e2e-owner', ?1)`,
).bind(nowIso).run();

let dropNotificationReads = false;
const spa = new Set([
  "/", "/login", "/register", "/account", "/admin", "/language", "/select",
  "/tools", "/finance", "/transfer", "/recharge", "/changelog", "/status", "/trial", "/download",
]);
const csp = (await readFile(path.join(root, "_headers"), "utf8")).match(/Content-Security-Policy: (.+)/)[1].trim();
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
      if (dropNotificationReads && url.pathname === "/api/notifications/read" && req.method === "POST") {
        res.writeHead(503, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, code: "offline_simulated", error: "模拟网络中断", retryable: true }));
        return;
      }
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
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(buf);
      return;
    }
    const file = spa.has(url.pathname) ? "index.html" : url.pathname.slice(1);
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
    res.writeHead(200, {
      "Content-Type": mime,
      "Content-Security-Policy": csp,
      "Cache-Control": "no-store",
      "Service-Worker-Allowed": "/",
    });
    res.end(await readFile(path.join(root, file)));
  } catch (error) {
    res.writeHead(500);
    res.end("fixture error");
    console.error(error);
  }
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
base = `http://127.0.0.1:${server.address().port}`;
const profile = await mkdtemp(path.join(os.tmpdir(), "aeris-task34-chrome-"));
const chrome = process.env.AERIS_TEST_CHROME || process.env.CHROME_BIN || (process.platform === "win32" ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" : "google-chrome");
const child = spawn(
  chrome,
  [
    "--headless=new",
    ...(process.platform === "linux" ? ["--no-sandbox", "--disable-dev-shm-usage"] : []),
    "--remote-debugging-port=0",
    "--remote-debugging-address=127.0.0.1",
    `--user-data-dir=${profile}`,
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

const report = {
  scope: "loopback Chrome + actual UI + Cloudflare Pages API dispatcher + isolated Miniflare D1",
  checks: [],
  viewports: [],
  screenshots: [],
  consoleErrors: [],
};
let page = null;
let page2 = null;

async function shot(targetPage, name) {
  const cap = await targetPage.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  await writeFile(path.join(screenshotsDir, `${name}.png`), Buffer.from(cap.data, "base64"));
  report.screenshots.push(`${name}.png`);
}

async function setViewport(targetPage, width, height, mobile = width < 768) {
  await targetPage.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: mobile ? 2 : 1,
    mobile,
  });
  await delay(180);
}

async function setTheme(targetPage, dark) {
  await targetPage.evaluate(`(() => {
    document.documentElement.dataset.theme = ${dark ? "'dark'" : "'light'"};
    localStorage.setItem('theme', ${dark ? "'dark'" : "'light'"});
  })()`);
  await delay(120);
}

async function loginAs(targetPage, username) {
  await targetPage.navigate("/login");
  await targetPage.waitFor("document.documentElement.dataset.bootState === 'ready' && Boolean(document.getElementById('usernameInput'))", 25000);
  await targetPage.setFields({ "#usernameInput": username, "#secretInput": password });
  await targetPage.click("#loginSubmitBtn");
  await targetPage.waitFor("location.pathname !== '/login' && Boolean(document.getElementById('accountMenu') && !document.getElementById('accountMenu').classList.contains('hidden'))", 25000);
  await delay(500);
}

async function openInboxModal(targetPage) {
  await targetPage.click("#notificationBellBtn");
  await targetPage.waitFor("!document.getElementById('task27Inbox')?.classList.contains('hidden') && document.querySelectorAll('#task27Inbox .nc-item').length > 0", 15000);
  await delay(250);
}

async function checkNoOverflow(targetPage, label) {
  const metrics = await targetPage.evaluate(`({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    overflowPx: document.documentElement.scrollWidth - window.innerWidth
  })`);
  report.viewports.push({ label, ...metrics });
  assert.ok(metrics.scrollWidth <= metrics.innerWidth + 1, `Horizontal overflow at ${label}: ${JSON.stringify(metrics)}`);
}

try {
  let port;
  for (let i = 0; i < 100 && !port; i += 1) {
    try {
      port = Number((await readFile(path.join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0]);
    } catch {
      await delay(100);
    }
  }
  assert.ok(port, "Chrome DevTools port should open");
  const cdpUrl = `http://127.0.0.1:${port}`;
  page = await openPage({ cdpUrl, baseUrl: base, width: 1440, height: 900, mobile: false });

  // 1. Login as user + inspect initial unread bell badge
  await loginAs(page, "t34user");
  await page.waitFor("Number(document.getElementById('notificationUnreadCount')?.textContent || '0') >= 5", 15000);
  const initialUnread = await page.evaluate("Number(document.getElementById('notificationUnreadCount')?.textContent || '0')");
  report.checks.push(`global_bell_badge_initial_${initialUnread}`);

  // 2. Open Notification Center, check master-detail desktop layout & Light/Dark screenshots
  await openInboxModal(page);
  await checkNoOverflow(page, "desktop-1440-light-inbox");
  await shot(page, "desktop-1440-light-inbox");

  await setTheme(page, true);
  await checkNoOverflow(page, "desktop-1440-dark-inbox");
  await shot(page, "desktop-1440-dark-inbox");
  await setTheme(page, false);

  // 3. Test category filter chips & empty state
  await page.click('#task27Inbox [data-nc-cat="membership"]');
  await page.waitFor("document.querySelectorAll('#task27Inbox .nc-item').length >= 1", 10000);
  await page.click('#task27Inbox [data-nc-filter="archived"]');
  await page.waitFor("Boolean(document.querySelector('#task27Inbox .nc-empty'))", 10000);
  await checkNoOverflow(page, "desktop-1440-empty-archived");
  await page.click('#task27Inbox [data-nc-filter="all"]');
  await page.click('#task27Inbox [data-nc-cat=""]');
  await page.waitFor("document.querySelectorAll('#task27Inbox .nc-item').length >= 4", 10000);
  report.checks.push("category_and_status_filters");

  // 4. Multi-tab sync in same BrowserContext + clicking item marks read -> badge drops by 1
  const info = await page.client.send("Target.getTargetInfo", { targetId: page.targetId });
  const sharedCtxId = info?.targetInfo?.browserContextId;
  const target2 = await page.client.send("Target.createTarget", { url: `${base}/`, browserContextId: sharedCtxId });
  const att2 = await page.client.send("Target.attachToTarget", { targetId: target2.targetId, flatten: true });
  const sid2 = att2.sessionId;
  await page.client.send("Runtime.enable", {}, sid2);
  page2 = {
    close: () => page.client.send("Target.closeTarget", { targetId: target2.targetId }),
  };
  const evalTab2 = async (expr) => {
    const r = await page.client.send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }, sid2);
    return r?.result?.value;
  };
  for (let i = 0; i < 120; i += 1) {
    if ((await evalTab2("Number(document.getElementById('notificationUnreadCount')?.textContent || '0')")) === initialUnread) break;
    await delay(100);
  }
  assert.equal(await evalTab2("Number(document.getElementById('notificationUnreadCount')?.textContent || '0')"), initialUnread);

  await page.click("#task27Inbox .nc-item.is-unread .nc-item-hit");
  await page.waitFor(`Number(document.getElementById('notificationUnreadCount')?.textContent || '0') === ${initialUnread - 1}`, 10000);
  let syncedTab2 = false;
  for (let i = 0; i < 80; i += 1) {
    if ((await evalTab2("Number(document.getElementById('notificationUnreadCount')?.textContent || '0')")) === initialUnread - 1) {
      syncedTab2 = true;
      break;
    }
    await delay(100);
  }
  assert.equal(syncedTab2, true, "Tab 2 unread badge must converge via BroadcastChannel without reload");
  report.checks.push("single_read_and_broadcastchannel_multitab_sync");

  // 5. Offline read receipt queueing & honest local pending state -> online convergence
  dropNotificationReads = true;
  await page.evaluate(`(() => {
    const btn = document.querySelector('#task27Inbox .nc-item.is-unread button[data-read-id]');
    if (!btn) throw new Error('missing unread item read button');
    btn.click();
  })()`);
  await page.waitFor("Boolean(document.querySelector('#task27Inbox .nc-sync-pill'))", 12000);
  await checkNoOverflow(page, "desktop-1440-offline-queued-pill");
  await shot(page, "desktop-1440-offline-queue");
  dropNotificationReads = false;
  await page.evaluate("window.dispatchEvent(new Event('online'))");
  await page.waitFor(`!document.querySelector('#task27Inbox .nc-sync-pill') && Number(document.getElementById('notificationUnreadCount')?.textContent || '0') <= ${initialUnread - 2}`, 15000);
  report.checks.push("offline_outbox_honest_pending_and_recovery_convergence");

  // 5b. Rapid consecutive selections converge on last clicked item + modal close restores body scroll lock
  await page.evaluate(`(() => {
    const hits = [...document.querySelectorAll('#task27Inbox .nc-item-hit')];
    if (hits.length >= 3) { hits[0].click(); hits[1].click(); hits[2].click(); }
    return hits.length;
  })()`);
  await delay(400);
  const rapidCheck = await page.evaluate(`(() => {
    const hits = [...document.querySelectorAll('#task27Inbox .nc-item-hit')];
    const expected = hits[2]?.querySelector('.nc-item-title')?.textContent || '';
    const actual = document.querySelector('#task27Inbox .nc-detail-head h3')?.textContent || '';
    return { expected, actual, match: Boolean(expected && actual.includes(expected.slice(0, 10))) };
  })()`);
  assert.equal(rapidCheck.match, true, `Rapid consecutive clicks must converge on last clicked item: ${JSON.stringify(rapidCheck)}`);
  assert.equal(await page.evaluate("document.body.classList.contains('modal-open')"), true, "body.modal-open must be active while inbox open");
  await page.click('#task27Inbox [data-task27-close]');
  await page.waitFor("document.getElementById('task27Inbox')?.classList.contains('hidden')", 5000);
  await delay(150);
  await page.evaluate("(() => { const b = document.getElementById('siteMessageCloseBtn'); if (b && !document.getElementById('siteMessageModal')?.classList.contains('hidden')) b.click(); })()");
  await delay(150);
  assert.equal(await page.evaluate("document.body.classList.contains('modal-open')"), false, "body.modal-open must be cleared after inbox close");
  await openInboxModal(page);
  report.checks.push("rapid_click_convergence_and_scroll_lock_restore");

  // 6. Multi-viewport layout matrix (including sidebar open/collapsed + mobile master<->detail + 320px..2560px)
  const viewports = [
    [1440, 900],
    [1280, 800],
    [1024, 768],
    [1920, 1080],
    [2560, 1440],
    [768, 1024],
    [412, 915],
    [390, 844],
    [384, 854],
    [360, 780],
    [320, 568],
  ];
  for (const [vw, vh] of viewports) {
    await setViewport(page, vw, vh);
    await checkNoOverflow(page, `inbox-${vw}x${vh}-light`);
    if (vw === 768) await shot(page, "tablet-768-light-inbox");
    if (vw === 390) {
      await shot(page, "mobile-390-light-inbox");
      // Test mobile detail view & back button
      await page.click("#task27Inbox .nc-item-hit");
      await page.waitFor("document.querySelector('#task27Inbox .nc-shell')?.classList.contains('has-selection')", 5000);
      await checkNoOverflow(page, "mobile-390-detail");
      await shot(page, "mobile-390-detail");
      await page.click("#task27Inbox [data-nc-back]");
      await page.waitFor("!document.querySelector('#task27Inbox .nc-shell')?.classList.contains('has-selection')", 5000);
      await setTheme(page, true);
      await checkNoOverflow(page, "mobile-390-dark-inbox");
      await shot(page, "mobile-390-dark-inbox");
      await setTheme(page, false);
    }
    if (vw === 320) await shot(page, "mobile-320-light-inbox");
  }
  await setViewport(page, 1440, 900);

  console.log("CHECK 6 viewports done, testing preferences...");
  // Jump from inbox Preferences button to Account Modal Preferences tab, then test reload persistence
  await page.click('#task27Inbox [data-inbox-prefs]');
  await page.waitFor("Boolean(document.querySelector('#accountNotificationPrefsBody .nc-pref-row'))", 15000);
  await page.evaluate("(() => { const b = document.getElementById('siteMessageCloseBtn'); if (b && !document.getElementById('siteMessageModal')?.classList.contains('hidden')) b.click(); })()");
  await delay(250);
  console.log("CHECK 7a prefs rendered, clicking backup_notices...");
  assert.equal(await page.evaluate("Boolean(document.querySelector('#accountNotificationPrefsBody .nc-pref-row.is-locked'))"), true, "Security alerts row must be locked");
  await page.click('#accountNotificationPrefsBody input[data-notif-pref="backup_notices"]');
  await delay(600);
  await checkNoOverflow(page, "desktop-1440-light-prefs");
  await shot(page, "desktop-1440-light-prefs");

  // Reload to verify persisted preference
  console.log("CHECK 7b reloading /account#preferences...");
  await page.navigate("/account#preferences");
  await page.waitFor("Boolean(document.querySelector('#accountNotificationPrefsBody input[data-notif-pref=\"backup_notices\"]'))", 15000);
  assert.equal(await page.evaluate("document.querySelector('#accountNotificationPrefsBody input[data-notif-pref=\"backup_notices\"]').checked"), false, "Preference change must persist across reload");
  report.checks.push("preferences_persist_and_security_locked");

  // 7. Admin notification diagnostics + delivery retry + filter + categorized message send
  console.log("CHECK 8 logging in as t34owner for /admin...");
  await page2?.close().catch(() => {});
  page2 = null;
  await page.close().catch(() => {});
  page = await openPage({ cdpUrl, baseUrl: base, width: 1440, height: 900, mobile: false });
  await loginAs(page, "t34owner");
  await page.navigate("/admin");
  await page.waitFor("Boolean(document.getElementById('adminMessagesTab'))", 20000);
  await page.click("#adminMessagesTab");
  await page.waitFor("Boolean(document.getElementById('adminRetryDeliveriesBtn'))", 15000);
  await page.evaluate("document.getElementById('adminNotificationDiagnostics')?.scrollIntoView({ block: 'center' })");
  await delay(150);
  await checkNoOverflow(page, "desktop-1440-admin-messages");
  await shot(page, "desktop-1440-admin-messages");
  await setTheme(page, true);
  await checkNoOverflow(page, "desktop-1440-dark-admin-messages");
  await shot(page, "desktop-1440-dark-admin-messages");
  await setTheme(page, false);

  await page.click("#adminRetryDeliveriesBtn");
  await page.waitFor("!document.getElementById('adminRetryDeliveriesBtn')", 12000);
  await page.click('#adminMessageFilterTabs [data-admin-msg-filter="internal"]');
  await page.waitFor("document.querySelectorAll('#adminMessageList article, #adminMessageList .admin-message-item, #adminMessageList > *').length >= 1", 8000);
  await page.click('#adminMessageFilterTabs [data-admin-msg-filter="all"]');
  report.checks.push("admin_delivery_diagnostics_filter_and_retry");

  report.consoleErrors = [...page.runtimeErrors];
  assert.equal(report.consoleErrors.length, 0, `Unexpected runtime console errors: ${JSON.stringify(report.consoleErrors)}`);
  await writeFile(path.join(root, "docs", "task34", "browser-acceptance.json"), JSON.stringify(report, null, 2));
  console.log(`Task34 Browser E2E & Multi-Viewport Acceptance PASSED (${report.checks.length} checks, ${report.viewports.length} viewports, ${report.screenshots.length} screenshots).`);
} catch (error) {
  console.error("E2E ERROR:", error?.message || error);
  if (page) {
    try {
      console.error("DEBUG DOM:", await page.evaluate(`({
        path: location.pathname,
        hash: location.hash,
        bellClass: document.getElementById('notificationBellBtn')?.className,
        badgeText: document.getElementById('notificationUnreadCount')?.textContent,
        accHidden: document.getElementById('accountModal')?.classList.contains('hidden'),
        accTab: document.getElementById('accountModal')?.dataset.accountTab,
        prefsHidden: document.getElementById('accountNotificationPrefsSection')?.classList.contains('hidden'),
        prefsHtml: (document.getElementById('accountNotificationPrefsBody')?.innerHTML || '').slice(0, 200),
        openModals: [...document.querySelectorAll('.modal:not(.hidden), [role=dialog]:not(.hidden)')].map(e => e.id),
        entryHidden: document.getElementById('entryScreen')?.classList.contains('hidden'),
        loginErr: document.getElementById('loginError')?.textContent
      })`));
    } catch {}
    if (page.runtimeErrors?.length) console.error("PAGE RUNTIME ERRORS:", page.runtimeErrors);
  }
  throw error;
} finally {
  if (page2) await page2.close().catch(() => {});
  if (page) await page.close().catch(() => {});
  if (child && !child.killed) child.kill("SIGKILL");
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(resolve));
  await mf.dispose().catch(() => {});
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
