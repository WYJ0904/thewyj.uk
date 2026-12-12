import assert from "node:assert/strict";
import {fixtureRequestInit} from '../qa/task27/fixture-request.mjs';
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { authVisibilityProbe } from "../qa/task20_ui_probe.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const BASE_URL = process.env.WYJ_TEST_BASE || "http://127.0.0.1:8894";
const CDP_URL = process.env.WYJ_CDP_URL || "http://127.0.0.1:9225";
const EXPECT_AI_MODE = process.env.WYJ_EXPECT_AI_MODE || "disabled";
const RUN_ID = Date.now().toString(36);
const USERNAME = `cloudonly${RUN_ID}`.slice(0, 32);
const USER_SECRET = "Cloud-Only-Browser-2026!";
const TEST_ROOT = path.join(ROOT, ".tool-e2e");
const ARTIFACT_ROOT = path.resolve(ROOT, process.env.WYJ_TEST_ARTIFACT_DIR || ".tool-e2e");
const ENGLISH_WORDS = path.join(TEST_ROOT, `task15-english-${RUN_ID}.txt`);
const JAPANESE_WORDS = path.join(TEST_ROOT, `task15-japanese-${RUN_ID}.txt`);

fs.mkdirSync(TEST_ROOT, { recursive: true });
fs.mkdirSync(ARTIFACT_ROOT, { recursive: true });
fs.writeFileSync(ENGLISH_WORDS, "hello\nworld\n", "utf8");
fs.writeFileSync(JAPANESE_WORDS, "電話\n齟齬\n", "utf8");

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function inspectPdfArtifact(bytes) {
  const text = bytes.toString("latin1");
  assert.ok(text.startsWith("%PDF-1.4\n"), "browser PDF header is missing");
  assert.ok(text.endsWith("%%EOF"), "browser PDF trailer is missing");
  const startXref = /startxref\n(\d+)\n%%EOF$/u.exec(text);
  assert.ok(startXref, "browser PDF startxref is missing");
  assert.equal(text.slice(Number(startXref[1]), Number(startXref[1]) + 4), "xref");
  const pageCount = Number(/\/Type \/Pages \/Count (\d+)/u.exec(text)?.[1] || 0);
  assert.ok(pageCount >= 1, "browser PDF has no pages");
  assert.equal((text.match(/\/Type \/Page(?!s)\b/gu) || []).length, pageCount);
  assert.equal((text.match(/\/Subtype \/Image\b/gu) || []).length, pageCount);
  assert.equal((text.match(/\xff\xd8/gu) || []).length, pageCount);
  return pageCount;
}

class CdpClient {
  constructor(url) {
    this.url = url;
    this.socket = null;
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Set();
  }

  async connect() {
    this.socket = new WebSocket(this.url);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("CDP websocket timeout")), 10_000);
      this.socket.addEventListener("open", () => { clearTimeout(timer); resolve(); }, { once: true });
      this.socket.addEventListener("error", () => { clearTimeout(timer); reject(new Error("CDP websocket error")); }, { once: true });
    });
    this.socket.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(`${pending.method}: ${message.error.message}`));
        else pending.resolve(message.result || {});
        return;
      }
      for (const listener of this.listeners) listener(message);
    });
  }

  send(method, params = {}, sessionId = "") {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { method, resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  close() {
    this.socket?.close();
  }
}

async function request(pathname, payload = null, token = "") {
  // The Cloud-only job runs against 127.0.0.1 inside the runner; GitHub's
  // runner occasionally drops a localhost connection (observed as
  // "TypeError: fetch failed" and a red job with no product signal). Retry the
  // transport a few times - HTTP responses, including errors, are returned
  // unchanged so every assertion still sees the real server answer.
  let lastError = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(`${BASE_URL}${pathname}`, await fixtureRequestInit(BASE_URL,pathname,payload,token));
      return { status: response.status, data: await response.json().catch(() => ({})) };
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
    }
  }
  throw lastError || new Error(`request failed: ${pathname}`);
}

async function main() {
  const status = await request("/api/status?source=cloud");
  assert.equal(status.status, 200, JSON.stringify(status.data));
  assert.equal(status.data.task15?.cloud_only, true);
  assert.equal(status.data.features?.legacy_api_fallback, false);
  assert.equal(status.data.bindings?.d1, true);
  assert.equal(status.data.bindings?.r2, true);

  const version = await fetch(`${CDP_URL}/json/version`).then((response) => response.json());
  const client = new CdpClient(version.webSocketDebuggerUrl);
  await client.connect();
  const context = await client.send("Target.createBrowserContext");
  const browserContextId = context.browserContextId;
  let targetId = "";
  let sessionId = "";
  const runtimeErrors = [];
  const externalRuntimeRequests = [];
  const dialogs = [];

  const send = (method, params = {}) => client.send(method, params, sessionId);
  const attachPage = async (url) => {
    const target = await client.send("Target.createTarget", { url, browserContextId });
    targetId = target.targetId;
    const attached = await client.send("Target.attachToTarget", { targetId, flatten: true });
    sessionId = attached.sessionId;
    await Promise.all([
      send("Page.enable"),
      send("DOM.enable"),
      send("Runtime.enable"),
      send("Log.enable"),
      send("Network.enable"),
    ]);
    // Registration success and the original labels below are Chinese UI contracts.
    const {userAgent} = await client.send("Browser.getVersion");
    await send("Network.setUserAgentOverride", {userAgent,acceptLanguage:"zh-CN"});
    await send("Page.addScriptToEvaluateOnNewDocument", {
      source: "Object.defineProperty(globalThis, '__WYJ_TEST_MODE__', { configurable: true, value: true });",
    });
    await send("Network.setCacheDisabled", { cacheDisabled: true });
  };

  client.listeners.add((message) => {
    if (message.sessionId && message.sessionId !== sessionId) return;
    if (message.method === "Runtime.exceptionThrown") {
      runtimeErrors.push(message.params?.exceptionDetails?.exception?.description || message.params?.exceptionDetails?.text || "runtime exception");
    }
    if (message.method === "Log.entryAdded" && message.params?.entry?.level === "error") {
      const text = String(message.params.entry.text || "");
      if (!/^Failed to load resource: the server responded with a status of \d+/.test(text)) runtimeErrors.push(text);
    }
    if (message.method === "Network.requestWillBeSent") {
      const requestUrl = String(message.params?.request?.url || "");
      if (/api\.thewyj\.uk|(?:127\.0\.0\.1|localhost):(?:8765|11434)/iu.test(requestUrl)) {
        externalRuntimeRequests.push(requestUrl);
      }
    }
    if (message.method === "Page.javascriptDialogOpening") {
      dialogs.push(String(message.params?.message || ""));
      client.send("Page.handleJavaScriptDialog", { accept: true }, message.sessionId || sessionId).catch(() => {});
    }
  });

  await attachPage("about:blank");
  await send("Storage.clearDataForOrigin", { origin: BASE_URL, storageTypes: "all" });
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

  const evaluate = async (expression, returnByValue = true) => {
    const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue, userGesture: true });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || "browser evaluation failed");
    }
    return returnByValue ? result.result?.value : result.result;
  };
  const waitFor = async (condition, timeout = 15_000, label = condition) => {
    const deadline = Date.now() + timeout;
    let lastError = "";
    while (Date.now() < deadline) {
      try {
        if (await evaluate(`Boolean(${condition})`)) return;
      } catch (error) {
        lastError = error.message;
      }
      await delay(80);
    }
    throw new Error(`timeout waiting for ${label}${lastError ? `: ${lastError}` : ""}`);
  };
  const navigate = async (pathname) => {
    const result = await send("Page.navigate", { url: `${BASE_URL}${pathname}` });
    if (result.errorText) throw new Error(`navigation failed: ${result.errorText}`);
    await waitFor("document.readyState !== 'loading' && document.querySelector('#appShell')", 20_000, pathname);
    await waitFor("!document.querySelector('#entryScreen') && !document.querySelector('#appShell')?.classList.contains('app-shell-pending')", 20_000, `${pathname} initialized`);
  };
  const setFields = async (fields) => evaluate(`(() => {
    const fields = ${JSON.stringify(fields)};
    for (const [selector, value] of Object.entries(fields)) {
      const element = document.querySelector(selector);
      if (!element) throw new Error('missing field ' + selector);
      element.value = String(value);
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return true;
  })()`);
  const click = async (selector) => evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) throw new Error('missing button ' + ${JSON.stringify(selector)});
    if (element.disabled) throw new Error('disabled button ' + ${JSON.stringify(selector)});
    element.click();
    return true;
  })()`);
  const setFile = async (selector, filename) => {
    const result = await evaluate(`document.querySelector(${JSON.stringify(selector)})`, false);
    assert.ok(result?.objectId, `missing file input ${selector}`);
    await send("DOM.setFileInputFiles", { objectId: result.objectId, files: [filename] });
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).dispatchEvent(new Event('change', { bubbles: true }))`);
  };

  const checks = [];
  const check = async (name, action) => {
    const started = Date.now();
    await action();
    checks.push({ name, milliseconds: Date.now() - started });
    process.stdout.write(`[task15-cloud-browser] PASS ${name}\n`);
  };

  try {
    await check("register and canonical D1 login", async () => {
      await navigate(`/register?task15=${RUN_ID}`);
      await waitFor("location.pathname === '/register' && !document.querySelector('#registerForm')?.classList.contains('hidden')", 12_000, "register form");
      assert.equal(await evaluate('document.documentElement.lang'), 'zh-CN');
      await setFields({
        "#registerUsernameInput": USERNAME,
        "#registerSecretInput": USER_SECRET,
        "#registerConfirmInput": USER_SECRET,
      });
      assert.equal(await evaluate("document.querySelector('#registerTermsConsent').checked"), false);
      await click('#registerTermsConsent');
      await click("#registerSubmitBtn");
      await waitFor("location.pathname === '/login' && document.querySelector('#loginError')?.textContent.includes('注册成功')", 15_000, "registration success");
      await setFields({ "#usernameInput": USERNAME, "#secretInput": USER_SECRET });
      await click("#loginSubmitBtn");
      await waitFor("location.pathname === '/' && !document.querySelector('#publicHome')?.classList.contains('hidden')", 15_000, "dashboard after login");
      assert.ok((await evaluate("localStorage.getItem('wyjAccountSession') || ''")).length > 20);
    });

    const originalSession = await evaluate("localStorage.getItem('wyjAccountSession')");
    const me = await request("/api/me", null, originalSession);
    assert.equal(me.status, 200, JSON.stringify(me.data));
    assert.equal(me.data.account?.username, USERNAME);

    await check("hard refresh preserves the canonical session", async () => {
      await send("Page.reload", { ignoreCache: true });
      await waitFor("location.pathname === '/' && !document.querySelector('#publicHome')?.classList.contains('hidden')", 20_000, "dashboard after hard refresh");
      assert.equal(await evaluate("localStorage.getItem('wyjAccountSession')"), originalSession);
    });

    await check("closing and reopening a tab preserves the session", async () => {
      await client.send("Target.closeTarget", { targetId });
      await attachPage(`${BASE_URL}/?reopen=${RUN_ID}`);
      await waitFor("document.readyState !== 'loading' && document.querySelector('#appShell')", 20_000, "reopened app shell");
      await waitFor("location.pathname === '/' && !document.querySelector('#publicHome')?.classList.contains('hidden')", 20_000, "dashboard after tab reopen");
      assert.equal(await evaluate("localStorage.getItem('wyjAccountSession')"), originalSession);
    });

    await check("membership business failure does not clear login", async () => {
      await click('#v3Sidebar [data-v3-nav="tools"]');
      await waitFor("!document.querySelector('#membershipModal')?.classList.contains('hidden')", 12_000, "membership modal");
      assert.equal(await evaluate("localStorage.getItem('wyjAccountSession')"), originalSession);
      assert.equal((await request("/api/me", null, originalSession)).status, 200);
      await click('[data-close-modal="membershipModal"]');
    });

    await check("English file import starts question one without logout", async () => {
      await click('#v3Sidebar [data-v3-nav="language"]');
      await waitFor("location.pathname === '/language'", 8_000, "language picker");
      await click('[data-project="english"]');
      await waitFor("location.pathname === '/language/english' && !document.querySelector('#workspace')?.classList.contains('hidden')", 12_000, "English workspace");
      await setFile("#wordFileInput", ENGLISH_WORDS);
      await waitFor("document.querySelector('#wordInput')?.value.includes('hello')", 5_000, "English import");
      await click("#startBtn");
      await waitFor("document.querySelector('#quizView')?.classList.contains('active') && document.querySelector('#progressLabel')?.textContent === '1/2'", 20_000, "English first question");
      assert.equal(await evaluate("localStorage.getItem('wyjAccountSession')"), originalSession);
    });

    await check("Japanese file import starts question one without logout", async () => {
      await navigate(`/language/japanese?task15=${RUN_ID}`);
      await waitFor("location.pathname === '/language/japanese' && !document.querySelector('#workspace')?.classList.contains('hidden')", 12_000, "Japanese workspace");
      await setFile("#wordFileInput", JAPANESE_WORDS);
      await waitFor("document.querySelector('#wordInput')?.value.includes('電話')", 5_000, "Japanese import");
      await click("#startBtn");
      try {
        await waitFor("document.querySelector('#quizView')?.classList.contains('active') && document.querySelector('#progressLabel')?.textContent === '1/2'", 20_000, "Japanese first question");
      } catch (error) {
        const diagnostic = await evaluate(`({
          path: location.pathname,
          currentProject,
          backendAvailable,
          roundActive: state.roundActive,
          practiceMode: state.practiceMode,
          words: state.words,
          quizSession: Boolean(state.quizSession),
          readings: state.japaneseReadings,
          writtenForms: state.japaneseWrittenForms,
          activeView: document.querySelector('.view.active')?.id || '',
          progress: document.querySelector('#progressLabel')?.textContent || '',
          setupMessage: document.querySelector('#setupMessage')?.textContent || '',
        })`);
        throw new Error(`${error.message}; diagnostic=${JSON.stringify(diagnostic)}; dialogs=${JSON.stringify(dialogs)}`);
      }
      assert.equal(await evaluate("localStorage.getItem('wyjAccountSession')"), originalSession);
      const toastText = await evaluate("document.querySelector('#achievementToast')?.textContent || ''");
      const validationText = await evaluate("document.querySelector('#answerValidation')?.textContent || ''");
      const aiUnavailable = dialogs.some(
        (message) => message.includes("AI 暂时不可用") && message.includes("释义练习仍可继续"),
      ) || (toastText.includes("AI 暂时不可用") && toastText.includes("释义练习仍可继续"))
        || (validationText.includes("AI 暂时不可用") && validationText.includes("释义练习仍可继续"));
      if (EXPECT_AI_MODE === "disabled") {
        assert.equal(aiUnavailable, true, "disabled Workers AI must degrade without ending the quiz");
      } else if (EXPECT_AI_MODE === "enabled") {
        assert.equal(aiUnavailable, false, "enabled Workers AI must resolve the Japanese enrichment path");
        const cloudStatus = await request("/api/status?source=cloud");
        assert.equal(cloudStatus.data.ai_ready, true);
      } else {
        assert.equal(EXPECT_AI_MODE, "either", `unsupported WYJ_EXPECT_AI_MODE: ${EXPECT_AI_MODE}`);
      }
    });

    await check("real browser canvas produces a parseable semantic PDF", async () => {
      const generated = await evaluate(`(async () => {
        const drawn = [];
        const originalFillText = CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText = function (value, ...args) {
          drawn.push(String(value));
          return originalFillText.call(this, value, ...args);
        };
        try {
          const { createWrongBookPdf } = await import('/js/language/pdf.js');
          const blob = await createWrongBookPdf({
            '電話': {
              accepted: ['电话', '電話'],
              correct_answer: '电话',
              last_answer: '电活',
              last_time: '2026-08-25T12:00:00.000Z',
              skipped: false,
              wrong_count: 2,
            },
            'advisor': {
              accepted: ['顾问'],
              correct_answer: '顾问',
              last_answer: '（跳过）',
              last_time: '2026-08-25T12:01:00.000Z',
              skipped: true,
              wrong_count: 1,
            },
          }, {
            title: 'Task 15 浏览器 PDF 验收',
            meta: { language: '英语与日语', profile: '隔离测试账户', scope: '错题' },
          });
          const bytes = new Uint8Array(await blob.arrayBuffer());
          let binary = '';
          for (let offset = 0; offset < bytes.length; offset += 0x8000) {
            binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
          }
          return { base64: btoa(binary), type: blob.type, size: blob.size, drawn };
        } finally {
          CanvasRenderingContext2D.prototype.fillText = originalFillText;
        }
      })()`);
      assert.equal(generated.type, "application/pdf");
      assert.ok(generated.size > 1_000, "browser PDF is unexpectedly small");
      const drawn = generated.drawn.join("\n");
      const compactDrawn = generated.drawn.join("");
      const containsDrawnText = (value) => drawn.includes(value) || compactDrawn.includes(value);
      const drawSummary = JSON.stringify(generated.drawn);
      assert.ok(containsDrawnText("Task 15 浏览器 PDF 验收"), drawSummary);
      assert.ok(containsDrawnText("正确答案:电话"), drawSummary);
      assert.ok(containsDrawnText("我的答案:已跳过"), drawSummary);
      assert.ok(containsDrawnText("正确答案:顾问"), drawSummary);
      const bytes = Buffer.from(generated.base64, "base64");
      assert.equal(bytes.length, generated.size);
      const pageCount = inspectPdfArtifact(bytes);
      const output = path.join(ARTIFACT_ROOT, `task15-browser-wrong-book-${RUN_ID}.pdf`);
      fs.writeFileSync(output, bytes);
      assert.equal(fs.statSync(output).size, generated.size);
      process.stdout.write(`[task15-cloud-browser] PDF ${output} (${pageCount} page(s), ${generated.size} bytes)\n`);
    });

    await check("offline and reconnect preserve the session", async () => {
      await send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
      await delay(350);
      assert.equal(await evaluate("localStorage.getItem('wyjAccountSession')"), originalSession);
      await send("Network.emulateNetworkConditions", { offline: false, latency: 25, downloadThroughput: 1_000_000, uploadThroughput: 500_000 });
      const current = await evaluate(`(async () => {
        const delays = [100, 200, 400, 800, 1600];
        let lastError = '';
        for (let attempt = 0; attempt < delays.length; attempt += 1) {
          try {
            const response = await fetch('/api/me', { headers: { 'X-Session-Token': localStorage.getItem('wyjAccountSession') } });
            const data = await response.json();
            if (response.status === 200) return { status: response.status, data, attempts: attempt + 1 };
            lastError = data?.error || ('HTTP ' + response.status);
          } catch (error) {
            lastError = error?.message || String(error);
          }
          await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
        }
        return { status: 0, data: { error: lastError } };
      })()`);
      assert.equal(current.status, 200, JSON.stringify(current.data));
      assert.equal(current.data.account?.username, USERNAME);
      // This test owns the offline/throttling profile. Do not carry it into
      // the following native-auth fixture, which supplies its own health delay.
      await send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    });

    await check("Task 20 native startup and route transitions never paint web login", async () => {
      await send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 thewyj-android/1.0.0-debug" });
      const login = await evaluate(`(async()=>{const r=await fetch('/api/app/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:${JSON.stringify(USERNAME)},secret:${JSON.stringify(USER_SECRET)},device_id:crypto.randomUUID(),app_version:'1.0.0-debug'})});const d=await r.json();return {status:r.status,code:d.code};})()`);
      assert.equal(login.status, 200, login.code);
      const probe = await send("Page.addScriptToEvaluateOnNewDocument", { source: `(${authVisibilityProbe.toString()})();` });
      // Keep real authentication; slow only health delivery to expose the old flash.
      const latency = await send("Page.addScriptToEvaluateOnNewDocument", { source: `const originalFetch=window.fetch;window.fetch=async(...args)=>{const response=await originalFetch(...args);if(String(args[0]).includes('/api/health'))await new Promise(r=>setTimeout(r,1200));return response;};` });
      try {
        await evaluate("localStorage.removeItem('wyjAccountCache')");
        for (const route of ['/','/language','/tools','/finance','/account']) {
          await navigate(route);
          await waitFor("state.account && document.querySelector('#sessionRecovery').classList.contains('hidden')", 20000, 'authenticated route');
          await delay(250);
          const frames = await evaluate("window.__qa20AuthFrames");
          assert.ok(frames.frames > 0, 'frame observer must run');
          assert.equal(frames.loginFrames, 0, JSON.stringify({route,frames}));
          assert.equal(frames.guestFrames, 0, JSON.stringify({route,frames}));
          if (route === '/account') await click('[data-close-modal="accountModal"]');
        }
      } finally {
        await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:probe.identifier});
        await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:latency.identifier});
      }
    });

    await check("Task 20 warm native navigation reuses the document and session without a recovery screen", async () => {
      await navigate('/');
      await waitFor("Boolean(window.WYJAndroidNavigation)", 20000, 'native route dispatcher ready');
      await evaluate(`window.__qaWarmDocument = crypto.randomUUID(); window.__qaWarmAuthRequests = [];
        const fetchBeforeWarm = window.fetch;
        window.fetch = (...args) => {
          const path = new URL(typeof args[0] === 'string' ? args[0] : args[0].url, location.href).pathname;
          if (['/api/me','/api/app/session/refresh'].includes(path)) window.__qaWarmAuthRequests.push(path);
          return fetchBeforeWarm(...args);
        };`);
      const marker = await evaluate('window.__qaWarmDocument');
      for (const route of ['/language','/finance','/account','/recharge','/','/language']) {
        await evaluate(`(${authVisibilityProbe.toString()})();`);
        await evaluate(`window.WYJAndroidNavigation.navigate(${JSON.stringify(route)})`);
        await delay(250);
        assert.equal(await evaluate('window.__qaWarmDocument'), marker, 'warm tab replaced the document');
        assert.equal(await evaluate('location.pathname'), route);
        const frames = await evaluate('window.__qa20AuthFrames');
        assert.ok(frames.frames > 0);
        assert.equal(frames.loginFrames + frames.guestFrames + frames.restoringFrames, 0, JSON.stringify(frames));
      }
      assert.deepEqual(await evaluate('window.__qaWarmAuthRequests'), []);
      await click('#siteNavToggle');
      assert.equal(await evaluate('window.WYJAndroidNavigation.back()'), true);
      assert.equal(await evaluate("document.querySelector('#siteNavToggle').getAttribute('aria-expanded')"), 'false');
      await evaluate("window.WYJAndroidNavigation.navigate('/account')");
      assert.equal(await evaluate('window.WYJAndroidNavigation.back()'), true);
      assert.equal(await evaluate("document.querySelector('#accountModal').classList.contains('hidden')"), true);
    });

    await check("Task 20 late tool preferences cannot replace a newer tool or route", async () => {
      assert.ok(['127.0.0.1','localhost'].includes(new URL(BASE_URL).hostname), 'Isolated fixture only');
      assert.ok(process.env.WYJ_TEST_ADMIN_SECRET, 'Isolated administrator fixture required');
      const admin = await request('/api/login', { username:'wyj', secret:process.env.WYJ_TEST_ADMIN_SECRET });
      assert.equal(admin.status,200);
      try {
        const granted = await request('/api/admin/membership/manage', {
          user_id:me.data.account.id, action:'grant', plan_code:'tools_monthly', note:'Task20 isolated navigation regression',
        },admin.data.session);
        assert.equal(granted.status,200);
      } finally { await request('/api/logout',{},admin.data.session); }
      for (const destination of ['tool','language']) {
        await navigate('/');
        await waitFor('Boolean(window.WYJAndroidNavigation)',20000,'native route dispatcher');
        await evaluate(`(()=>{
          const original=window.fetch;
          const gate=new Promise(resolve=>window.__qaReleasePreferences=resolve);
          window.__qaPreferencesHeld=false;window.__qaToolsNavigationDone=false;
          window.fetch=async(...args)=>{
            const response=await original(...args);
            if(new URL(typeof args[0]==='string'?args[0]:args[0].url,location.href).pathname==='/api/tools/preferences'){
              window.__qaPreferencesHeld=true;await gate;
            }
            return response;
          };
          window.WYJAndroidNavigation.navigate('/tools').then(()=>window.__qaToolsNavigationDone=true);
        })()`);
        try {
          await waitFor('window.__qaPreferencesHeld',10000,'real preferences response held');
          await setFields({'#toolSearchInput':'随机日期'});
          await waitFor("Boolean(document.querySelector('[data-open-tool=\"random-date\"]'))",4000,'search reaches a tool outside the initial catalogue batch');
          await click('[data-open-tool="random-date"]');
          await setFields({'#randomStartDate':'2026-01-02'});
          if(destination==='language') await click('[data-site-nav="language"]');
        } finally { await evaluate('window.__qaReleasePreferences()'); }
        await waitFor('window.__qaToolsNavigationDone',10000,'original tools render finished');
        if(destination==='tool') {
          assert.equal(await evaluate('location.pathname'),'/tools/random-date');
          assert.equal(await evaluate("document.getElementById('toolWorkbench').classList.contains('hidden')"),false,'Late preferences closed the new workbench');
          assert.equal(await evaluate("document.getElementById('randomStartDate').value"),'2026-01-02','Late render reset edited input');
        } else {
          await waitFor("location.pathname==='/language'",10000,'new language route');
          assert.equal(await evaluate("document.getElementById('toolsPanel').classList.contains('hidden')"),true,'Late tools render reopened hidden page');
        }
      }
    });

    await check("Task 21 finance pending review confirms, rejects and tombstones structured events", async () => {
      assert.ok(process.env.WYJ_TEST_ADMIN_SECRET, "Isolated administrator fixture required");
      const admin = await request("/api/login", { username: "wyj", secret: process.env.WYJ_TEST_ADMIN_SECRET });
      assert.equal(admin.status, 200);
      try {
        for (const planCode of ["finance_monthly", "notification_archive_access"]) {
          const granted = await request("/api/admin/membership/manage", {
            user_id: me.data.account.id,
            action: "grant",
            plan_code: planCode,
            note: "Task21 isolated browser candidate fixture",
          }, admin.data.session);
          assert.equal(granted.status, 200, JSON.stringify(granted.data));
        }
      } finally {
        await request("/api/logout", {}, admin.data.session);
      }

      await send("Page.reload", { ignoreCache: true });
      await waitFor(
        "state.account?.entitlements.includes('finance_access') && state.account?.entitlements.includes('notification_archive_access')",
        20_000,
        "Task 21 entitlements after reload",
      );

      const event = (suffix, amount, fingerprintValue, overrides = {}) => ({
        event_id: "evt-browser-" + RUN_ID + "-" + suffix,
        fingerprint: fingerprintValue.repeat(64),
        source_package: "com.tencent.mm",
        source_type: "notification",
        event_type: "transaction",
        parser_version: "browser-fixture-v1",
        parse_status: "candidate",
        direction: "expense",
        amount_minor: amount,
        currency: "CNY",
        payment_channel: "wechat",
        merchant: "隔离测试商户",
        counterparty: "隔离测试商户",
        confidence: 800,
        occurred_at_ms: Date.now(),
        received_at_ms: Date.now(),
        ...overrides,
      });
      const ingest = async (suffix, amount, fingerprintValue, overrides = {}) => request("/api/notification/ingest", {
        schema_version: "1",
        device_id: "device-browser-task21",
        operations: [{
          operation_id: "op-browser-" + RUN_ID + "-" + suffix,
          type: "event.ingest",
          payload: event(suffix, amount, fingerprintValue, overrides),
        }],
      }, originalSession);

      const pendingHint = async (suffix, amount, overrides = {}) => request("/api/notification/hints", {
        device_id: "device-browser-task21",
        hints: [{
          source_event_id: "evt-browser-" + RUN_ID + "-" + suffix,
          source_type: "notification",
          source_package: "com.tencent.mm",
          app_label: "微信",
          amount_minor: amount,
          direction: null,
          merchant: "隔离测试商户",
          currency: "CNY",
          confidence: 800,
          recognition_status: "PAYMENT_LIKELY",
          evidence: { source_type: "notification", confidence: 800, reasons: ["direction_unknown"] },
          ...overrides,
        }],
      }, originalSession);

      const confirmIngest = await pendingHint("confirm", 4321);
      assert.equal(confirmIngest.status, 200, JSON.stringify(confirmIngest.data));
      const confirmId = confirmIngest.data.hints[0].id;
      assert.ok(confirmId);
      const rejectIngest = await pendingHint("reject", 5432);
      assert.equal(rejectIngest.status, 200, JSON.stringify(rejectIngest.data));
      const rejectId = rejectIngest.data.hints[0].id;
      assert.ok(rejectId);
      const alipayIngest = await pendingHint("alipay-no-merchant", 280, {
        source_package: "com.eg.android.AlipayGphone",
        app_label: "支付宝",
        merchant: "",
        confidence: 650,
      });
      assert.equal(alipayIngest.status, 200, JSON.stringify(alipayIngest.data));
      const alipayId = alipayIngest.data.hints[0].id;
      const lowConfidenceComplete = await ingest("auto-low-complete", 1, "d", {
        confidence: 650, merchant: "", counterparty: "",
      });
      assert.equal(lowConfidenceComplete.status, 200, JSON.stringify(lowConfidenceComplete.data));
      assert.equal(lowConfidenceComplete.data.operation_results[0].transaction_id, "",
        "complete monetary fields without settlement must remain reviewable");
      const lowCompleteId = lowConfidenceComplete.data.operation_results[0].candidate_id;
      assert.ok(lowCompleteId);
      const explicitLowConfirm = await request("/api/notification/candidates/confirm", {
        candidate_id: lowCompleteId, device_id: "device-browser-task21",
      }, originalSession);
      assert.equal(explicitLowConfirm.status, 200, JSON.stringify(explicitLowConfirm.data));
      assert.match(explicitLowConfirm.data.transaction_id, /^txn:/,
        "explicit authenticated confirmation must still create the canonical receipt");
      const hintEventId = "evt-browser-" + RUN_ID + "-unknown-fields";
      const hintIngest = await request("/api/notification/hints", {
        device_id: "device-browser-task21",
        hints: [{
          source_event_id: hintEventId,
          source_type: "notification",
          source_package: "com.tencent.mm",
          app_label: "微信",
          amount_minor: null,
          direction: null,
          merchant: "",
          currency: "CNY",
          confidence: 460,
          recognition_status: "INSUFFICIENT_INFORMATION",
          evidence: {
            source_type: "notification",
            confidence: 460,
            reasons: ["wechat_payment_hint_without_amount", "local_incomplete_payment"],
            parser_version: "wechat-2",
          },
        }],
      }, originalSession);
      assert.equal(hintIngest.status, 200, JSON.stringify(hintIngest.data));
      const hintId = hintIngest.data.hints[0].id;
      await navigate("/finance?task21=" + RUN_ID);
      await waitFor("!document.querySelector('#financeWorkspace')?.classList.contains('hidden')", 15_000, "finance workspace");
      await waitFor(
        "Boolean(document.querySelector('[data-finance-candidate=\"" + confirmId + "\"]'))",
        15_000,
        "Task 21 candidate in finance UI",
      );
      await waitFor(
        "Boolean(document.querySelector('[data-finance-candidate=\"" + rejectId + "\"]'))",
        15_000,
        "second Task 21 candidate in finance UI",
      );
      await waitFor(
        "Boolean(document.querySelector('[data-finance-candidate=\"" + hintId + "\"]'))",
        15_000,
        "amount and direction unknown hint in finance UI",
      );
      await waitFor(
        "Boolean(document.querySelector('[data-finance-candidate=\"" + alipayId + "\"]'))",
        15_000,
        "Alipay candidate without merchant in finance UI",
      );
      const hintSemantics = await evaluate(`(() => {
        const card = document.querySelector('[data-finance-candidate="${hintId}"]');
        const editor = card.querySelector('[data-finance-candidate-editor]');
        const primary = card.querySelector('[data-finance-candidate-confirm]');
        return {
          text: card.textContent,
          direction: card.querySelector('.finance-direction')?.textContent.trim(),
          directionClass: card.querySelector('.finance-direction')?.className,
          primary: primary?.textContent.trim(),
          amount: editor.elements.amount.value,
          editorDirection: editor.elements.direction.value,
          overflow: card.scrollWidth - card.clientWidth,
          primaryHeight: primary.getBoundingClientRect().height,
        };
      })()`);
      assert.equal(hintSemantics.direction, "方向待核实");
      assert.match(hintSemantics.directionClass, /is-unknown/);
      assert.doesNotMatch(hintSemantics.directionClass, /is-expense/);
      assert.equal(hintSemantics.primary, "补全并确认");
      assert.equal(hintSemantics.amount, "", "unknown money must not render as zero");
      assert.equal(hintSemantics.editorDirection, "", "unknown direction must require an explicit choice");
      assert.match(hintSemantics.text, /微信/);
      assert.match(hintSemantics.text, /商户未知（可选）/);
      assert.match(hintSemantics.text, /原通知没有提供金额/);
      assert.ok(hintSemantics.overflow <= 1, "390px candidate card must not overflow horizontally");
      assert.ok(hintSemantics.primaryHeight <= 60, "primary action must not split into a three-line button");
      const alipaySemantics = await evaluate(`(() => {
        const card = document.querySelector('[data-finance-candidate="${alipayId}"]');
        return { text: card.textContent, primary: card.querySelector('[data-finance-candidate-confirm]')?.textContent.trim() };
      })()`);
      assert.match(alipaySemantics.text, /支付宝/);
      assert.match(alipaySemantics.text, /商户未知（可选）/);
      assert.doesNotMatch(alipaySemantics.text, /未知来源/);
       assert.equal(alipaySemantics.primary, "补全并确认", "only the missing direction requires verification");
      for (const width of [360, 390, 412]) {
        await send("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: true });
        await evaluate("document.documentElement.style.fontSize='125%'; true");
        const mobileLayout = await evaluate(`(() => {
          const card = document.querySelector('[data-finance-candidate="${hintId}"]');
          const primary = card.querySelector('[data-finance-candidate-confirm]');
          const actions = card.querySelector(':scope > .finance-candidate-actions');
          return {
            cardOverflow: card.scrollWidth - card.clientWidth,
            pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            primaryHeight: primary.getBoundingClientRect().height,
            actionsWidth: actions.getBoundingClientRect().width,
            cardWidth: card.getBoundingClientRect().width,
          };
        })()`);
        assert.ok(mobileLayout.cardOverflow <= 1, `${width}px candidate card must not overflow`);
        assert.ok(mobileLayout.pageOverflow <= 1, `${width}px finance page must not overflow`);
        assert.ok(mobileLayout.primaryHeight <= 88, `${width}px primary action must remain readable at 125% text`);
        assert.ok(mobileLayout.actionsWidth <= mobileLayout.cardWidth, `${width}px actions must stay inside the card`);
      }
      await evaluate("document.documentElement.style.fontSize=''; true");
      await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      await click('[data-finance-candidate-confirm="' + hintId + '"]');
      assert.equal(
        await evaluate("!document.querySelector('[data-finance-candidate-editor=\"" + hintId + "\"]').classList.contains('hidden')"),
        true,
        "incomplete hint primary action opens the editor",
      );
      await click('[data-finance-candidate-save="' + hintId + '"]');
      assert.equal(
        await evaluate("Boolean(document.querySelector('[data-finance-candidate=\"" + hintId + "\"]'))"),
        true,
        "required amount and direction prevent an incomplete submit before the API",
      );
      await evaluate(`(() => {
        window.__qaPendingEmptyTransitions = 0;
        window.__qaPendingOtherMissing = 0;
        const list = document.querySelector('#financeCandidateList');
        window.__qaPendingObserver = new MutationObserver(() => {
          if (!list.querySelector('[data-finance-candidate]')) window.__qaPendingEmptyTransitions += 1;
          if (!list.querySelector('[data-finance-candidate="${rejectId}"]')) window.__qaPendingOtherMissing += 1;
        });
        window.__qaPendingObserver.observe(list, { childList: true, subtree: true });
      })()`);

      // An account/session refresh used to rebuild the entire list, close this
      // editor and discard the amount/merchant being typed. The form and the
      // untouched sibling must survive a real server reload.
      await click('[data-finance-candidate-edit="' + confirmId + '"]');
      await setFields({
        ['[data-finance-candidate-editor="' + confirmId + '"] [name="merchant"]']: "编辑保留商户",
        ['[data-finance-candidate-editor="' + confirmId + '"] [name="direction"]']: "expense",
      });
      await click("#financeCandidatesRefreshBtn");
      await waitFor(
        "document.querySelector('#financeCandidatesSection')?.getAttribute('aria-busy') === 'false'",
        15_000,
        "candidate refresh settles without blanking the list",
      );
      assert.equal(
        await evaluate("!document.querySelector('[data-finance-candidate-editor=\"" + confirmId + "\"]').classList.contains('hidden')"),
        true,
        "candidate editor must stay open across refresh",
      );
      assert.equal(
        await evaluate("document.querySelector('[data-finance-candidate-editor=\"" + confirmId + "\"] [name=merchant]').value"),
        "编辑保留商户",
        "candidate editor values must survive refresh",
      );
      assert.equal(
        await evaluate("document.querySelector('[data-finance-candidate-editor=\"" + confirmId + "\"] [name=direction]').value"),
        "expense",
        "selected direction must survive refresh",
      );
      await click('[data-finance-candidate-save="' + confirmId + '"]');
      await waitFor(
        "!document.querySelector('[data-finance-candidate=\"" + confirmId + "\"]')",
        15_000,
        "confirmed candidate removed from pending UI",
      );
      assert.equal(
        await evaluate("Boolean(document.querySelector('[data-finance-candidate=\"" + rejectId + "\"]'))"),
        true,
        "confirming candidate A must leave candidate B visible",
      );
      assert.equal(await evaluate("window.__qaPendingEmptyTransitions"), 0, "refresh must never paint a false empty list");
      assert.equal(await evaluate("window.__qaPendingOtherMissing"), 0, "candidate B must never disappear during A refresh/confirm");
      await evaluate("window.__qaPendingObserver.disconnect(); true");
      const transactions = await request("/api/finance/transactions?limit=100", null, originalSession);
      assert.equal(transactions.status, 200);
      assert.equal(
        transactions.data.transactions.filter((item) => item.amount_minor === 4321 && item.source_kind === "automatic").length,
        1,
      );

      await click("#financeCandidatesRefreshBtn");
      await waitFor(
        "Boolean(document.querySelector('[data-finance-candidate=\"" + rejectId + "\"]'))",
        15_000,
        "second Task 21 candidate in finance UI",
      );
      await click('[data-finance-candidate-reject="' + rejectId + '"]');
      await waitFor(
        "!document.querySelector('[data-finance-candidate=\"" + rejectId + "\"]')",
        15_000,
        "rejected candidate removed from pending UI",
      );
      const rejected = await request("/api/notification/hints?state=ignored&limit=100", null, originalSession);
      assert.equal(rejected.status, 200);
      assert.equal(rejected.data.hints.some((item) => item.id === rejectId), true);
      const rejectedTransactions = await request("/api/finance/transactions?limit=100", null, originalSession);
      assert.equal(rejectedTransactions.data.transactions.some((item) => item.amount_minor === 5432), false);

      await click('[data-finance-candidate-reject="' + alipayId + '"]');
      await waitFor(
        "!document.querySelector('[data-finance-candidate=\"" + alipayId + "\"]')",
        15_000,
        "Alipay fixture candidate ignored",
      );
      await click('[data-finance-candidate-reject="' + hintId + '"]');
      await waitFor(
        "!document.querySelector('[data-finance-candidate=\"" + hintId + "\"]')",
        15_000,
        "incomplete hint ignored without booking",
      );

      const ignoredStructured = await ingest("reject", 5432, "b");
      assert.equal(ignoredStructured.status, 200, JSON.stringify(ignoredStructured.data));
      assert.equal(ignoredStructured.data.operation_results[0].transaction_id, "");
      const deleted = await request("/api/notification/events/delete", {
        event_id: "evt-browser-" + RUN_ID + "-reject",
      }, originalSession);
      assert.equal(deleted.status, 200);
      assert.equal(deleted.data.event.status, "deleted");
      assert.equal(JSON.stringify(deleted.data).includes("隔离测试商户"), true);
      assert.equal(["title", "text", "body", "big_text"].some((field) => field in deleted.data.event), false);
    });

    await check("Task 22 file transfer uploads, publishes and revokes through the real UI", async () => {
      await navigate("/transfer");
      await waitFor("!document.querySelector('#transferPage')?.classList.contains('hidden')", 15_000, "transfer page");
      // The router reveals the container before the lazy owner initializes.
      // Its initial empty queue is rendered only after show() binds the real UI.
      await waitFor("Boolean(document.querySelector('#transferQueue .transfer-empty'))", 15_000, "transfer controller initialized with an empty queue");
      await evaluate(`transferController.addFiles([
        new File(["Task 22 browser fixture"], "ci-note.txt", { type: "text/plain" }),
        new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47]), "ci-dot.png"], { type: "image/png" }),
      ])`);
      await waitFor("document.querySelectorAll('[data-transfer-item]').length === 2", 15_000, "two transfer items");
      await waitFor("!document.getElementById('transferCompleteBtn')?.disabled", 60_000, "transfer upload complete");
      await click("#transferCompleteBtn");
      await waitFor("!document.querySelector('#transferShareCard')?.classList.contains('hidden')", 20_000, "share card");
      const linkValue = await evaluate("document.getElementById('transferShareLink')?.value || ''");
      assert.match(linkValue, /^https?:\/\/[^/]+\/transfer#share=/);
      assert.equal(await evaluate("document.querySelectorAll('[data-transfer-download]').length"), 2);
      await waitFor(
        "Boolean(document.querySelector('[data-transfer-revoke]'))",
        15_000,
        "share appears in my shares",
      );
      const sharedCount = await evaluate("document.querySelectorAll('[data-transfer-revoke]').length");
      assert.ok(sharedCount >= 1, "my shares must list the published share");
      await click("[data-transfer-revoke]");
      await waitFor("!document.querySelector('[data-transfer-revoke]')", 15_000, "share revoked");
    });

    await check("Task 20 shared dialog portal, bounds, focus and scroll in both themes", async () => {
      await navigate('/');
      const ids = await evaluate("[...document.querySelectorAll('.modal-layer')].map(e=>e.id)");
      const isV3MembershipWorkspace = await evaluate("Boolean(document.querySelector('.v3-workspace#membershipModal'))");
      assert.ok(ids.includes('financeTransactionModal') && (ids.includes('membershipModal') || isV3MembershipWorkspace));
      for (const theme of ['light','dark']) {
        await evaluate(`document.documentElement.dataset.theme=${JSON.stringify(theme)}`);
        for (const id of ids) {
          // Geometry audit of every existing dialog; business trigger flows are
          // separately exercised by application/finance/admin browser suites.
          await evaluate(`openModal(${JSON.stringify(id)})`);
          await waitFor(
            `document.getElementById(${JSON.stringify(id)})?.parentElement?.tagName === 'BODY' && !document.getElementById(${JSON.stringify(id)})?.classList.contains('hidden') && document.getElementById('appShell')?.inert === true`,
            3000,
            `${id} opened with inert application shell`,
          );
          await waitFor(
            `document.getElementById(${JSON.stringify(id)}).getAnimations({subtree:true}).every(animation=>animation.playState==='finished')`,
            3000,
            `${id} opening animation settled`,
          );
          const geometry = await evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)}),p=e.querySelector('.modal-panel'),r=p.getBoundingClientRect(),b=e.querySelector('button');const br=b?.getBoundingClientRect();return {parent:e.parentElement.tagName,inert:e.inert,bg:document.getElementById('appShell').inert,x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:innerWidth,h:visualViewport.height,hit:!br||e.contains(document.elementFromPoint(br.x+br.width/2,br.y+br.height/2))};})()`);
          assert.equal(geometry.parent,'BODY',id);
          assert.equal(geometry.inert,false,id);
          assert.equal(geometry.bg,true,id);
          assert.ok(geometry.x>=-1 && geometry.y>=-1 && geometry.right<=geometry.w+1 && geometry.bottom<=geometry.h+1,JSON.stringify({id,theme,geometry}));
          assert.ok(geometry.hit,`${id} controls must receive input`);
          await evaluate(`closeModal(${JSON.stringify(id)},true)`);
          assert.equal(await evaluate("document.getElementById('appShell').inert"),false);
        }
        await click('#siteNavToggle');
        await waitFor("document.getElementById('v3Sidebar').getBoundingClientRect().width>100",3000,'visible navigation');
        await click('#v3Sidebar [data-site-nav="trial"]');
        await waitFor("location.pathname==='/trial'",3000,'trial navigation');
        await navigate('/');
      }
    });

    assert.deepEqual(externalRuntimeRequests, [], `legacy runtime request(s): ${JSON.stringify(externalRuntimeRequests)}`);
    assert.deepEqual(runtimeErrors, [], `browser runtime error(s): ${JSON.stringify(runtimeErrors)}`);
    process.stdout.write(`${JSON.stringify({ ok: true, checks, cloudOnly: true, legacyRequests: 0 }, null, 2)}\n`);
  } finally {
    if (targetId) await client.send("Target.closeTarget", { targetId }).catch(() => {});
    await client.send("Target.disposeBrowserContext", { browserContextId }).catch(() => {});
    client.close();
  }
}

main().catch((error) => {
  console.error(error.stack || error.message || error);
  process.exitCode = 1;
});
