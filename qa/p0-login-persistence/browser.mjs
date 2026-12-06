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
import { hashSecret, sessionStorageKey } from "../../functions/_lib/task12-crypto.mjs";
import { isAllowedPagesFile } from "../../scripts/stage_pages_deploy.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const runId = crypto.randomUUID();
const outDir = path.join(root, ".wrangler/p0-login-browser", runId);
await mkdir(outDir, { recursive: true });

const mf = new Miniflare({
  modules: true,
  script: "export default {fetch(){return new Response('fixture')}}",
  compatibilityDate: "2026-08-06",
  d1Databases: ["WYJ_DB"],
  r2Buckets: ["WYJ_STORAGE"],
});
const db = await mf.getD1Database("WYJ_DB");
const config = JSON.parse(await readFile(path.join(root, "wrangler.jsonc"), "utf8"));
const password = "Synthetic-P0-Browser-Password-2026!";
const env = {
  ...config.env.preview.vars,
  WYJ_DB: db,
  WYJ_STORAGE: await mf.getR2Bucket("WYJ_STORAGE"),
  WYJ_ENVIRONMENT: "development",
  WORKERS_AI_ENABLED: "false",
  TTS_MODE: "cache-only",
  TASK27_SECURITY_ENABLED: "true",
  EMAIL_SENDING_ENABLED: "false",
  CLOUD_DEEP_HEALTH_CHECKS: "true",
  WYJ_TASK12_PASSWORD_PEPPER: "p0-browser-synthetic-pepper-0123456789abcdef",
  WYJ_TASK14_TEMPORARY_SECRET: "p0-browser-synthetic-share-0123456789abcdef",
  WYJ_TASK20_DEVICE_SESSION_SECRET: "p0-browser-synthetic-device-0123456789abcdef",
  WYJ_TASK27_CHALLENGE_SECRET: "p0-browser-synthetic-challenge-0123456789abcdef",
  WYJ_TASK27_TOTP_KEY: Buffer.alloc(32, 9).toString("base64url"),
};

for (const name of (await readdir(path.join(root, "cloudflare/migrations")))
  .filter((n) => /^\d{4}_.+\.sql$/.test(n))
  .sort()) {
  await db.exec((await readFile(path.join(root, "cloudflare/migrations", name), "utf8")).replace(/\r?\n/g, " "));
}

const nowIso = new Date().toISOString();
for (const [id, username, role] of [
  ["p0-user-a", "p0usera", "user"],
  ["p0-user-b", "p0userb", "user"],
  ["p0-admin", "p0admin", "super_admin"],
]) {
  await db.prepare(
    `INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at,source_updated_at)
     VALUES(?1,?2,?2,?3,'pbkdf2_sha256',310000,?4,?5,?5,?5,?5)`,
  ).bind(id, username, await hashSecret(password, env.WYJ_TASK12_PASSWORD_PEPPER), role, nowIso).run();
}

let healthFailOnceMode = false;
let healthDelayMs = 0;
let simulateReleaseUpgrade = false;
let lastHealthSetCookie = "";
let healthCalls = 0;

const spa = new Set(["/", "/login", "/register", "/account", "/admin", "/language", "/select", "/tools", "/finance", "/transfer", "/recharge", "/changelog", "/status", "/trial", "/download"]);
const csp = (await readFile(path.join(root, "_headers"), "utf8")).match(/Content-Security-Policy: (.+)/)[1].trim();
const currentRelease = (await readFile(path.join(root, "js/core/config.js"), "utf8")).match(/ASSET_RELEASE = "([^"]+)"/)[1];
const upgradedRelease = "20261206-aeris-p0next";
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
      if (url.pathname === "/api/health") {
        healthCalls += 1;
        if (healthFailOnceMode) {
          res.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify({ ok: false, error: "临时网络故障", code: "temporarily_unavailable", retryable: true }));
          return;
        }
        if (healthDelayMs > 0) await delay(healthDelayMs);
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
      if (url.pathname === "/api/health") {
        lastHealthSetCookie = response.headers.get("Set-Cookie") || "";
      }
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      await Promise.all(tasks);
      return;
    }
    const file = spa.has(url.pathname) ? "index.html" : url.pathname.slice(1);
    if (!isAllowedPagesFile(file) || file.startsWith("functions/")) {
      res.writeHead(404);
      res.end();
      return;
    }
    const mime = file.endsWith(".js")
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
      if (file === "sw.js") {
        body = Buffer.from(upgradedSw, "utf8");
      } else if (file === "index.html" || file.endsWith(".js") || file.endsWith(".webmanifest")) {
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

const profile = await mkdtemp(path.join(os.tmpdir(), "aeris-p0-persistent-via-"));
const chrome = process.env.AERIS_TEST_CHROME || process.env.CHROME_BIN || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const viaMobileUa = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.0.0 Mobile Safari/537.36";

async function launchPersistentBrowser() {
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
    "--disable-default-apps",
    "--disable-sync",
    "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
    "about:blank",
  ], { windowsHide: true, stdio: "ignore" });

  let port;
  for (let i = 0; i < 100 && !port; i += 1) {
    try { port = Number((await readFile(path.join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0]); } catch { await delay(80); }
  }
  assert.ok(port, "persistent Chrome started");
  const cdpUrl = `http://127.0.0.1:${port}`;
  const version = await fetch(`${cdpUrl}/json/version`).then((r) => r.json());
  const client = new CdpClient(version.webSocketDebuggerUrl);
  await client.connect();

  const { targetId } = await client.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await client.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params = {}) => client.send(method, params, sessionId);
  await Promise.all([
    send("Page.enable"),
    send("DOM.enable"),
    send("Runtime.enable"),
    send("Network.enable"),
    send("ServiceWorker.enable"),
    send("Emulation.setUserAgentOverride", { userAgent: viaMobileUa }),
    send("Emulation.setDeviceMetricsOverride", { width: 412, height: 915, deviceScaleFactor: 2, mobile: true }),
  ]);

  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || "evaluate failed");
    }
    return result.result?.value;
  };
  const waitFor = async (condition, timeout = 20_000, label = condition) => {
    const deadline = Date.now() + timeout;
    let lastError = "";
    while (Date.now() < deadline) {
      try {
        if (await evaluate(`Boolean(${condition})`)) return true;
      } catch (e) {
        lastError = e.message;
      }
      await delay(80);
    }
    throw new Error(`timeout waiting for ${label}${lastError ? `: ${lastError}` : ""}`);
  };
  const navigate = async (route) => {
    await send("Page.navigate", { url: base + route });
  };
  const click = async (selector) => {
    const ok = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true; })()`);
    assert.ok(ok, `missing click target ${selector}`);
  };
  const setFields = async (values) => {
    await evaluate(`(() => {
      for (const [sel, val] of Object.entries(${JSON.stringify(values)})) {
        const el = document.querySelector(sel);
        if (!el) throw new Error('missing field ' + sel);
        el.focus();
        el.value = String(val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return true;
    })()`);
  };

  return {
    child,
    client,
    send,
    evaluate,
    waitFor,
    navigate,
    click,
    setFields,
    async gracefulClose() {
      try { await Promise.race([client.send("Browser.close").catch(() => {}), delay(1500)]); } catch {}
      try { client.close(); } catch {}
      for (let i = 0; i < 40 && child.exitCode === null; i += 1) await delay(50);
      if (child.exitCode === null) child.kill();
    },
    async forceKill() {
      try { client.close(); } catch {}
      if (child.exitCode === null) child.kill("SIGKILL");
      for (let i = 0; i < 40 && child.exitCode === null; i += 1) await delay(50);
    },
  };
}

const checks = [];
async function check(name, fn) {
  await fn();
  checks.push({ name, status: "PASS" });
  console.log("PASS", name);
}

let activeBrowser = null;
try {
  // 1. Login and verify reload keeps session
  await check("login persists across page reload", async () => {
    activeBrowser = await launchPersistentBrowser();
    await activeBrowser.navigate("/login");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('loginForm')?.checkVisibility()", 20_000, "login form");
    await activeBrowser.setFields({ "#usernameInput": "p0usera", "#secretInput": password });
    await activeBrowser.click("#loginSubmitBtn");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && !document.getElementById('accountMenu').classList.contains('hidden') && document.getElementById('accountBadge').textContent.includes('p0usera')", 25_000, "authenticated after login");
    await activeBrowser.waitFor("navigator.serviceWorker?.controller?.scriptURL?.includes('sw.js')", 15_000, "service worker controller");
    await activeBrowser.send("Page.reload", { ignoreCache: false });
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0usera')", 20_000, "authenticated after reload");
  });

  // 2. Graceful close & reopen with identical persistent profile
  await check("session persists after graceful browser close and reopen", async () => {
    await activeBrowser.gracefulClose();
    activeBrowser = await launchPersistentBrowser();
    await activeBrowser.navigate("/");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && !document.getElementById('accountMenu').classList.contains('hidden') && document.getElementById('accountBadge').textContent.includes('p0usera')", 20_000, "authenticated after close+reopen");
  });

  // 3. Force-kill browser process & relaunch with identical persistent profile
  await check("session persists after forced browser process kill and relaunch", async () => {
    await activeBrowser.forceKill();
    activeBrowser = await launchPersistentBrowser();
    await activeBrowser.navigate("/");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0usera')", 20_000, "authenticated after force-kill+relaunch");
  });

  // 4. LocalStorage cleared while IndexedDB survives -> recovers automatically
  await check("session recovers from IndexedDB when localStorage is cleared", async () => {
    await activeBrowser.evaluate("localStorage.clear(); sessionStorage.clear(); true");
    await activeBrowser.gracefulClose();
    activeBrowser = await launchPersistentBrowser();
    await activeBrowser.navigate("/");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0usera') && Boolean(localStorage.getItem('wyjAccountSession'))", 20_000, "recovered from IndexedDB");
  });

  // 5. Both localStorage & IndexedDB cleared (simulating WebView storage clear) + AbortSignal.timeout removed -> Cookie restores session!
  await check("session recovers from HttpOnly cookie even when localStorage/IndexedDB are wiped and AbortSignal.timeout is absent", async () => {
    await activeBrowser.evaluate(`(async () => {
      localStorage.clear();
      sessionStorage.clear();
      await new Promise((resolve) => {
        const req = indexedDB.deleteDatabase('aeris-session-store-v1');
        req.onsuccess = req.onerror = req.onblocked = () => resolve();
      });
      return true;
    })()`);
    await activeBrowser.gracefulClose();
    activeBrowser = await launchPersistentBrowser();
    await activeBrowser.send("Page.addScriptToEvaluateOnNewDocument", {
      source: "try { delete AbortSignal.timeout; } catch (_) { AbortSignal.timeout = undefined; }",
    });
    await activeBrowser.navigate("/");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0usera') && String(localStorage.getItem('wyjAccountSession') || '').startsWith('cookie:')", 20_000, "recovered from cookie without AbortSignal.timeout");
  });

  // 6. Cookie missing while IndexedDB/localStorage holds raw token -> /api/health restores & re-issues HttpOnly cookie
  await check("missing cookie is re-issued by /api/health when session token is present", async () => {
    // Re-login to get direct token in localStorage + IndexedDB, then clear only browser cookies
    await activeBrowser.click("#accountMenu > summary");
    await activeBrowser.click("#logoutBtn");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && location.pathname === '/login' && document.getElementById('loginForm')?.checkVisibility()", 15_000, "logged out before cookie-loss check");
    await activeBrowser.setFields({ "#usernameInput": "p0usera", "#secretInput": password });
    await activeBrowser.click("#loginSubmitBtn");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0usera')", 20_000, "re-logged in");

    await activeBrowser.send("Network.clearBrowserCookies");
    lastHealthSetCookie = "";
    await activeBrowser.gracefulClose();
    activeBrowser = await launchPersistentBrowser();
    await activeBrowser.navigate("/");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0usera')", 20_000, "authenticated after cookie clear");
    assert.match(lastHealthSetCookie, /wyj_web_download=/, "/api/health must re-issue missing web cookie");
  });

  // 7. Website release / Service Worker upgrade preserves active login session
  await check("session survives website release and Service Worker update", async () => {
    simulateReleaseUpgrade = true;
    await activeBrowser.gracefulClose();
    activeBrowser = await launchPersistentBrowser();
    await activeBrowser.navigate("/");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0usera')", 25_000, "authenticated after release upgrade");
    await activeBrowser.waitFor(`navigator.serviceWorker?.controller?.scriptURL?.includes(${JSON.stringify(upgradedRelease)})`, 20_000, "upgraded SW activated");
    simulateReleaseUpgrade = false;
  });

  // 8. Sliding renewal & expired session handling
  await check("sliding renewal keeps active session and expired session clears cleanly", async () => {
    const token = await activeBrowser.evaluate("localStorage.getItem('wyjAccountSession')");
    const digest = await sessionStorageKey(token);
    const oldSeen = new Date(Date.now() - 10 * 60 * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
    await db.prepare("UPDATE task12_sessions SET last_seen_at = ?1 WHERE token_digest = ?2").bind(oldSeen, digest).run();
    lastHealthSetCookie = "";
    await activeBrowser.send("Page.reload", { ignoreCache: false });
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0usera')", 20_000, "renewed session");
    assert.match(lastHealthSetCookie, /Max-Age=604800/, "sliding renewal refreshes cookie expiry");

    // Now expire the session in D1
    const expiredAt = new Date(Date.now() - 60_000).toISOString().replace(/\.\d{3}Z$/, "Z");
    await db.prepare("UPDATE task12_sessions SET expires_at = ?1 WHERE token_digest = ?2").bind(expiredAt, digest).run();
    await activeBrowser.send("Page.reload", { ignoreCache: false });
    await activeBrowser.waitFor("location.pathname === '/login' && !localStorage.getItem('wyjAccountSession')", 20_000, "expired session cleared");
  });

  // 9. Transient network failure + exitSessionRecoveryBtn does NOT clear persisted session; recovery succeeds when online
  await check("transient outage and exitSessionRecoveryBtn preserve session and recover once online", async () => {
    await activeBrowser.setFields({ "#usernameInput": "p0usera", "#secretInput": password });
    await activeBrowser.click("#loginSubmitBtn");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0usera')", 20_000, "logged in before outage");

    healthFailOnceMode = true;
    await activeBrowser.gracefulClose();
    activeBrowser = await launchPersistentBrowser();
    await activeBrowser.navigate("/");
    await activeBrowser.waitFor("!document.getElementById('sessionRecovery').classList.contains('hidden')", 20_000, "recovery visible on 503");
    await activeBrowser.click("#exitSessionRecoveryBtn");
    await activeBrowser.waitFor("!document.getElementById('publicHome').classList.contains('hidden') && Boolean(localStorage.getItem('wyjAccountSession'))", 10_000, "public home shown without wiping persisted session");

    healthFailOnceMode = false;
    await activeBrowser.send("Page.reload", { ignoreCache: false });
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0usera')", 20_000, "session restored once backend recovers");
  });

  // 10. Explicit logout stays logged out after close & reopen
  await check("explicit logout stays logged out after browser close and reopen", async () => {
    await activeBrowser.click("#accountMenu > summary");
    await activeBrowser.click("#logoutBtn");
    await activeBrowser.waitFor("location.pathname === '/login' && !localStorage.getItem('wyjAccountSession')", 15_000, "logged out");
    await activeBrowser.gracefulClose();
    activeBrowser = await launchPersistentBrowser();
    await activeBrowser.navigate("/");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && !document.getElementById('navGuestActions').classList.contains('hidden') && !localStorage.getItem('wyjAccountSession')", 20_000, "remains guest after logout+relaunch");
  });

  // 11. Server-revoked session cannot be restored
  await check("revoked session cannot be restored across relaunch", async () => {
    await activeBrowser.navigate("/login");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('loginForm')?.checkVisibility()", 15_000, "login form");
    await activeBrowser.setFields({ "#usernameInput": "p0usera", "#secretInput": password });
    await activeBrowser.click("#loginSubmitBtn");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0usera')", 20_000, "logged in before revoke");

    await db.prepare("UPDATE task12_users SET session_version = session_version + 1 WHERE id = 'p0-user-a'").run();
    await db.prepare("UPDATE task12_sessions SET revoked = 1 WHERE user_id = 'p0-user-a'").run();
    await activeBrowser.gracefulClose();
    activeBrowser = await launchPersistentBrowser();
    await activeBrowser.navigate("/");
    await activeBrowser.waitFor("location.pathname === '/login' && !localStorage.getItem('wyjAccountSession')", 20_000, "revoked session rejected on relaunch");
  });

  // 12. Account switch has zero cross-account leakage after restart
  await check("account switch keeps only new account across browser restart", async () => {
    await activeBrowser.setFields({ "#usernameInput": "p0userb", "#secretInput": password });
    await activeBrowser.click("#loginSubmitBtn");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0userb')", 20_000, "user B logged in");
    await activeBrowser.gracefulClose();
    activeBrowser = await launchPersistentBrowser();
    await activeBrowser.navigate("/");
    await activeBrowser.waitFor("document.documentElement.dataset.bootState === 'ready' && document.getElementById('accountBadge').textContent.includes('p0userb')", 20_000, "user B restored after restart");
    const cachedUser = await activeBrowser.evaluate("JSON.parse(localStorage.getItem('wyjAccountCache') || '{}').username");
    assert.equal(cachedUser, "p0userb");
  });

  await writeFile(path.join(outDir, "result.json"), JSON.stringify({ status: "PASS", checks }, null, 2) + "\n");
  console.log(JSON.stringify({ status: "PASS", checks: checks.length, evidence: path.relative(root, outDir) }));
} catch (error) {
  if (activeBrowser) {
    try {
      const diag = await activeBrowser.evaluate("({ path: location.pathname, bootState: document.documentElement.dataset.bootState, policy: document.documentElement.dataset.interfacePolicy, loginError: document.getElementById('loginError')?.textContent, recoveryMsg: document.getElementById('sessionRecoveryMessage')?.textContent, session: Boolean(localStorage.getItem('wyjAccountSession')), badge: document.getElementById('accountBadge')?.textContent, menuHidden: document.getElementById('accountMenu')?.classList.contains('hidden') })");
      console.error("DIAGNOSTIC:", JSON.stringify(diag));
    } catch {}
  }
  throw error;
} finally {
  if (activeBrowser) await activeBrowser.gracefulClose().catch(() => {});
  await new Promise((resolve) => server.close(resolve));
  await mf.dispose();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
}
