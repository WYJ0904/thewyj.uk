import assert from "node:assert/strict";
import { POLICY_VERSIONS } from '../functions/_lib/task27-policy.mjs';
import {fixtureRequestInit} from '../qa/task27/fixture-request.mjs';
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const AUDIT_MATRIX = JSON.parse(fs.readFileSync(path.join(ROOT, "qa", "functional-audit.json"), "utf8"));
const REQUIRED_TOOL_MODES = new Set(Object.entries(AUDIT_MATRIX.tool_modes)
  .flatMap(([group, values]) => values.map((value) => `${group}.${value}`)));
const REQUIRED_WORKFLOW_FLOWS = new Set(AUDIT_MATRIX.workflow_flows || []);
const REQUIRED_WORKFLOW_CAPABILITIES = new Set(AUDIT_MATRIX.workflow_capabilities?.registry || []);
const coveredToolModes = new Set();
const coveredWorkflowFlows = new Set();
const coveredWorkflowCapabilities = new Set();
let downloadRetryCount = 0;
const BASE_URL = process.env.WYJ_TEST_BASE || "http://127.0.0.1:8892";
const CDP_URL = process.env.WYJ_CDP_URL || "http://127.0.0.1:9223";
const ADMIN_USERNAME = process.env.WYJ_TEST_ADMIN_USERNAME || "wyj";
const ADMIN_SECRET = process.env.WYJ_TEST_ADMIN_SECRET || "";
const TEST_ROOT = path.join(ROOT, ".tool-e2e");
const RUN_ID = Date.now().toString(36);
const DOWNLOAD_ROOT = path.join(TEST_ROOT, `downloads-${RUN_ID}`);
const ARTIFACT_MANIFEST_PATH = path.join(TEST_ROOT, `tool-artifacts-${RUN_ID}.json`);
const USERNAME = `toolmatrix${RUN_ID}`.slice(0, 32);
const USER_SECRET = "Tool-Matrix-User-2026!";
const artifactManifest = {
  schema_version: 1,
  run_id: RUN_ID,
  files: {},
  images: {},
  qrs: [],
  temporary_files: [],
  workflows: {},
};

fs.mkdirSync(DOWNLOAD_ROOT, { recursive: true });

function coverMode(mode) {
  assert.ok(REQUIRED_TOOL_MODES.has(mode), `unknown QA mode: ${mode}`);
  coveredToolModes.add(mode);
}

function coverWorkflow(flow) {
  assert.ok(REQUIRED_WORKFLOW_FLOWS.has(flow), `unknown QA workflow flow: ${flow}`);
  coveredWorkflowFlows.add(flow);
}

function fileSha256(filePath) {
  return createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function prepareFixtures() {
  const write = (name, content) => fs.writeFileSync(path.join(TEST_ROOT, name), content);
  write("abc.txt", "abc");
  write("sample.txt", "first line\nsecond line\nthird line\n");
  write("workflow-text.txt", "beta\n\nalpha\nbeta\n");
  write("sample2.txt", "fourth line\nfifth line\n");
  write("data.csv", "name,age\nAlice,18\nBob,20\n");
  write("data2.csv", "name,age\nCarol,22\n");
  write("objects.json", JSON.stringify([{ name: "Alice", age: 18 }, { name: "Bob", age: 20 }]));
  write("array1.json", JSON.stringify([1, 2]));
  write("array2.json", JSON.stringify([3]));
  write("sample-gbk.txt", Buffer.from("d6d0cec4", "hex"));
  write("sample-big5.txt", Buffer.from("a4a4a4e5", "hex"));
  write("sample-shift-jis.txt", Buffer.from("93fa967b8cea", "hex"));
  write("twenty-megabytes.txt", Buffer.alloc(20 * 1024 * 1024, 0x41));
  fs.copyFileSync(path.join(ROOT, "icon-192.png"), path.join(TEST_ROOT, "sample.png"));
  fs.copyFileSync(path.join(ROOT, "icon-512.png"), path.join(TEST_ROOT, "sample2.png"));
  write("workflow-broken.png", "this is not an image");
  for (let index = 0; index < 20; index += 1) {
    fs.copyFileSync(path.join(ROOT, "icon-512.png"), path.join(TEST_ROOT, `workflow-cancel-${String(index + 1).padStart(2, "0")}.png`));
  }
  write("sample.jpg", Buffer.from(
    "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAEf/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oADAMBAAIAAwAAABD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/EB//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/EB//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/EB//2Q==",
    "base64",
  ));
}

prepareFixtures();

const sample = (name) => path.join(TEST_ROOT, name);
const samples = {
  abc: sample("abc.txt"),
  text: sample("sample.txt"),
  workflowText: sample("workflow-text.txt"),
  text2: sample("sample2.txt"),
  csv: sample("data.csv"),
  csv2: sample("data2.csv"),
  objects: sample("objects.json"),
  array1: sample("array1.json"),
  array2: sample("array2.json"),
  gbk: sample("sample-gbk.txt"),
  big5: sample("sample-big5.txt"),
  shiftJis: sample("sample-shift-jis.txt"),
  png: sample("sample.png"),
  png2: sample("sample2.png"),
  brokenPng: sample("workflow-broken.png"),
  cancelImages: Array.from({ length: 20 }, (_, index) => sample(`workflow-cancel-${String(index + 1).padStart(2, "0")}.png`)),
  jpeg: sample("sample.jpg"),
  large: sample("twenty-megabytes.txt"),
};

for (const [name, filePath] of Object.entries(samples)) {
  const paths = Array.isArray(filePath) ? filePath : [filePath];
  assert.ok(paths.every((value) => fs.existsSync(value)), `missing ${name} sample: ${paths.join(", ")}`);
}

async function api(pathname, payload = null, token = "", expected = [200]) {
  const response = await fetch(`${BASE_URL}${pathname}`,
    await fixtureRequestInit(BASE_URL,pathname,payload,token,ADMIN_SECRET));
  const data = await response.json().catch(() => ({}));
  assert.ok(expected.includes(response.status), `${pathname}: HTTP ${response.status} ${JSON.stringify(data)}`);
  return data;
}

async function createMember() {
  await api("/api/register", { username: USERNAME, secret: USER_SECRET, confirm_secret: USER_SECRET, terms_accepted:true,policy_versions:POLICY_VERSIONS }, "", [201]);
  const login = await api("/api/login", { username: USERNAME, secret: USER_SECRET });
  const admin = await api("/api/login", { username: ADMIN_USERNAME, secret: ADMIN_SECRET });
  await api("/api/admin/membership/manage", {
    user_id: login.account.id,
    action: "grant",
    plan_code: "all_access_lifetime",
    note: "exhaustive browser matrix",
  }, admin.session);
  const refreshed = await api("/api/me", null, login.session);
  assert.equal(refreshed.account.tools_access, true);
  return { session: login.session, account: refreshed.account };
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
      this.socket.addEventListener("error", (event) => { clearTimeout(timer); reject(event.error || new Error("CDP websocket error")); }, { once: true });
    });
    this.socket.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id) {
        const request = this.pending.get(message.id);
        if (!request) return;
        this.pending.delete(message.id);
        if (message.error) request.reject(new Error(`${request.method}: ${message.error.message}`));
        else request.resolve(message.result || {});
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

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function connectBrowser() {
  const version = await fetch(`${CDP_URL}/json/version`).then((response) => response.json());
  const client = new CdpClient(version.webSocketDebuggerUrl);
  await client.connect();
  const context = await client.send("Target.createBrowserContext");
  const browserContextId = context.browserContextId;
  const target = await client.send("Target.createTarget", { url: "about:blank", browserContextId });
  const attached = await client.send("Target.attachToTarget", { targetId: target.targetId, flatten: true });
  const sessionId = attached.sessionId;
  const send = (method, params = {}) => client.send(method, params, sessionId);
  await Promise.all([
    send("Page.enable"),
    send("DOM.enable"),
    send("Runtime.enable"),
    send("Log.enable"),
    send("Network.enable"),
  ]);
  const { userAgent } = await client.send("Browser.getVersion");
  await send("Network.setUserAgentOverride", { userAgent, acceptLanguage:"zh-CN" });
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Storage.clearDataForOrigin", { origin: BASE_URL, storageTypes: "all" });
  await client.send("Browser.setDownloadBehavior", {
    behavior: "allow",
    downloadPath: DOWNLOAD_ROOT,
    eventsEnabled: true,
    browserContextId,
  });
  return { client, browserContextId, targetId: target.targetId, sessionId, send };
}

async function main() {
  assert.ok(ADMIN_SECRET, "WYJ_TEST_ADMIN_SECRET is required for the isolated browser test server");
  const bootWatchdog = setTimeout(() => {
    console.error("[toolbox] stalled during member/browser bootstrap");
    process.exit(1);
  }, 5 * 60 * 1000);
  bootWatchdog.unref();
  const member = await createMember();
  const browser = await connectBrowser();
  clearTimeout(bootWatchdog);
  const { client, browserContextId, send, targetId } = browser;
  const runtimeErrors = [];
  const networkHttpErrors = [];
  const apiRequestCounts = new Map();
  const recentRequestIds = new Set();
  let maxRecentInFlight = 0;
  const jsDialogs = [];
  client.listeners.add((message) => {
    // A stray window.prompt/confirm/alert must never block the renderer again.
    // Dialogs are answered automatically; the flow under test does not depend on
    // their text.
    if (message.method === "Page.javascriptDialogOpening") {
      jsDialogs.push(message.params?.type || "dialog");
      void send("Page.handleJavaScriptDialog", { accept: true, promptText: "" }).catch(() => {});
      return;
    }
    if (message.sessionId && message.sessionId !== browser.sessionId) return;
    if (message.method === "Runtime.exceptionThrown") {
      const details = message.params?.exceptionDetails || {};
      const frame = details.stackTrace?.callFrames?.[0];
      const description = details.exception?.description
        || (details.exception?.value === undefined ? "" : String(details.exception.value))
        || details.text
        || "runtime exception";
      const location = frame
        ? `${frame.url || details.url || "<anonymous>"}:${frame.lineNumber + 1}:${frame.columnNumber + 1}`
        : `${details.url || "<anonymous>"}:${Number(details.lineNumber || 0) + 1}:${Number(details.columnNumber || 0) + 1}`;
      runtimeErrors.push(`${description} @ ${location}`);
    }
    if (message.method === "Log.entryAdded" && ["error", "warning"].includes(message.params?.entry?.level)) {
      const value = message.params.entry.text || "browser log error";
      const expectedCancellation = /^Failed to load resource: net::ERR_(?:ABORTED|CONNECTION_ABORTED)$/.test(value);
      if (!expectedCancellation && !/^Failed to load resource: the server responded with a status of \d+/.test(value)) {
        runtimeErrors.push(value);
      }
    }
    if (message.method === "Network.responseReceived" && Number(message.params?.response?.status) >= 400) {
      networkHttpErrors.push({
        status: Number(message.params.response.status),
        url: message.params.response.url,
      });
    }
    if (message.method === "Network.requestWillBeSent") {
      const pathname = new URL(message.params.request.url).pathname;
      if (pathname.startsWith("/api/")) apiRequestCounts.set(pathname, (apiRequestCounts.get(pathname) || 0) + 1);
      if (pathname === "/api/tools/recent") {
        recentRequestIds.add(message.params.requestId);
        maxRecentInFlight = Math.max(maxRecentInFlight, recentRequestIds.size);
      }
    }
    if (["Network.loadingFinished", "Network.loadingFailed"].includes(message.method)) {
      recentRequestIds.delete(message.params.requestId);
    }
  });

  const evaluate = async (expression, returnByValue = true) => {
    const response = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue,
      userGesture: true,
    });
    if (response.exceptionDetails) {
      const detail = response.exceptionDetails.exception?.description || response.exceptionDetails.text;
      throw new Error(detail || "browser evaluation failed");
    }
    return returnByValue ? response.result?.value : response.result;
  };

  const waitFor = async (condition, timeout = 15_000, description = condition) => {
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
    let diag = "";
    try {
      diag = await evaluate(`JSON.stringify({
        href: location.href,
        boot: document.documentElement.dataset.bootState,
        mount: document.documentElement.dataset.workspaceMount,
        policy: document.documentElement.dataset.interfacePolicy,
        toolsHidden: document.querySelector('#toolsPanel')?.classList.contains('hidden'),
        authHidden: document.querySelector('#authPanel')?.classList.contains('hidden'),
        recoveryHidden: document.querySelector('#sessionRecovery')?.classList.contains('hidden'),
        recoveryMsg: document.querySelector('#sessionRecoveryMessage')?.textContent || '',
        ready: window.WYJTools?.isReady?.(),
        toolsCount: window.WYJTools?.tools?.length || 0,
        session: Boolean(localStorage.getItem('wyjAccountSession')),
      })`);
    } catch {}
    throw new Error(`timeout waiting for ${description}${lastError ? `: ${lastError}` : ""}${diag ? ` diag=${diag}` : ""}`);
  };

  const setFields = async (fields) => evaluate(`(() => {
    const fields = ${JSON.stringify(fields)};
    for (const [selector, value] of Object.entries(fields)) {
      const element = document.querySelector(selector);
      if (!element) throw new Error('missing field ' + selector);
      if (element.type === 'checkbox') element.checked = Boolean(value);
      else element.value = String(value);
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return true;
  })()`);

  const click = async (selector) => evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) throw new Error('missing button ${selector}');
    if (element.disabled) throw new Error('disabled button ${selector}');
    element.click();
    return true;
  })()`);

  const setFiles = async (selector, files) => {
    const result = await evaluate(`document.querySelector(${JSON.stringify(selector)})`, false);
    assert.ok(result?.objectId, `missing file input ${selector}`);
    await evaluate(`(() => {
      const input = document.querySelector(${JSON.stringify(selector)});
      const suppress = (event) => event.stopImmediatePropagation();
      input.__wyjTestSuppressFileEvents = suppress;
      input.addEventListener('input', suppress, true);
      input.addEventListener('change', suppress, true);
      return true;
    })()`);
    await send("DOM.setFileInputFiles", { objectId: result.objectId, files });
    await evaluate(`(() => {
      const input = document.querySelector(${JSON.stringify(selector)});
      const suppress = input.__wyjTestSuppressFileEvents;
      input.removeEventListener('input', suppress, true);
      input.removeEventListener('change', suppress, true);
      delete input.__wyjTestSuppressFileEvents;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
  };

  const auditVisibleTextContrast = async (rootSelector) => evaluate(`(() => {
    const root = document.querySelector(${JSON.stringify(rootSelector)});
    if (!root) throw new Error('missing contrast root: ' + ${JSON.stringify(rootSelector)});
    const parse = (value) => {
      const parts = (String(value).match(/[0-9.]+/g) || []).map(Number);
      return [parts[0] || 0, parts[1] || 0, parts[2] || 0, parts.length > 3 ? parts[3] : 1];
    };
    const blend = (top, bottom) => {
      const alpha = Math.max(0, Math.min(1, top[3]));
      return [
        top[0] * alpha + bottom[0] * (1 - alpha),
        top[1] * alpha + bottom[1] * (1 - alpha),
        top[2] * alpha + bottom[2] * (1 - alpha),
        1,
      ];
    };
    const luminance = (rgba) => {
      const channels = rgba.slice(0, 3).map((part) => {
        const value = part / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    };
    const backgroundFor = (element) => {
      const chain = [];
      for (let current = element; current; current = current.parentElement) chain.push(current);
      let background = [255, 255, 255, 1];
      chain.reverse().forEach((current) => {
        background = blend(parse(getComputedStyle(current).backgroundColor), background);
      });
      return background;
    };
    const candidates = [...root.querySelectorAll('button,input,textarea,select,p,span,small,strong,h1,h2,h3,h4,label,output,code')];
    const violations = [];
    for (const element of candidates) {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (element.classList.contains('visually-hidden') || rect.width < 1 || rect.height < 1) continue;
      let rendered = true;
      for (let current = element; current && current !== root.parentElement; current = current.parentElement) {
        const currentStyle = getComputedStyle(current);
        if (current.hidden || currentStyle.display === 'none' || currentStyle.visibility === 'hidden' || Number(currentStyle.opacity) <= 0.01) {
          rendered = false;
          break;
        }
      }
      if (!rendered || style.display === 'none' || style.visibility === 'hidden') continue;
      const ownText = [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      if (!ownText && !['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName)) continue;
      const background = backgroundFor(element);
      let foreground = blend(parse(style.color), background);
      let opacity = 1;
      for (let current = element; current && current !== root.parentElement; current = current.parentElement) {
        opacity *= Number(getComputedStyle(current).opacity) || 0;
      }
      foreground = blend([foreground[0], foreground[1], foreground[2], opacity], background);
      const ratio = (Math.max(luminance(foreground), luminance(background)) + 0.05)
        / (Math.min(luminance(foreground), luminance(background)) + 0.05);
      if (ratio < 4.5) violations.push({
        selector: element.id ? '#' + element.id : element.className ? element.tagName.toLowerCase() + '.' + String(element.className).trim().replace(/\\s+/g, '.') : element.tagName.toLowerCase(),
        text: (element.value || element.textContent || '').trim().slice(0, 40),
        ratio: Number(ratio.toFixed(2)),
        color: style.color,
        background: style.backgroundColor,
        opacity: Number(opacity.toFixed(2)),
      });
    }
    return violations;
  })()`);

  const openTool = async (id) => {
    // A canonical /transfer navigation may restore the document before app.js
    // has supplied the toolbox bridge. `window.WYJTools` exists as soon as the
    // module evaluates, so object presence alone is not a readiness signal.
    await waitFor(
      "localStorage.getItem('wyjAccountSession') && !document.querySelector('#toolsPanel')?.classList.contains('hidden') && window.WYJTools?.isReady?.() === true",
      15_000,
      `canonical account, session and toolbox bridge before ${id}`,
    );
    // Task 24.1: file transfer has one canonical implementation. Opening either
    // id hands over to /transfer instead of rendering a toolbox workbench.
    if (id === "temporary-file" || id === "file-transfer") {
      await evaluate(`window.WYJTools.openTool(${JSON.stringify(id)}, false)`);
      await waitFor(
        "location.pathname === '/transfer' && !document.querySelector('#transferPage')?.classList.contains('hidden')",
        8_000,
        `tool ${id} opens canonical transfer`,
      );
      return;
    }
    await evaluate(`window.WYJTools.openTool(${JSON.stringify(id)}, false)`);
    await waitFor(`document.querySelector('#toolWorkbenchTitle')?.textContent === window.WYJTools.tools.find(item => item.id === ${JSON.stringify(id)})?.name`, 5_000, `tool ${id}`);
    const description = await evaluate("document.querySelector('#toolWorkbenchDescription')?.textContent || ''");
    assert.ok(description.trim(), `${id} has no visible description`);
  };

  const readState = () => evaluate(`({
    message: document.querySelector('#toolWorkbenchMessage')?.textContent || '',
    textOutput: document.querySelector('#textToolOutput')?.value || '',
    randomOutput: document.querySelector('#randomResult')?.textContent || '',
    randomState: document.querySelector('#randomResult')?.dataset?.randomState || '',
    randomVisual: (() => {
      const cube = document.querySelector('#diceCube');
      const poly = document.querySelector('#dicePoly svg');
      const polyVal = document.querySelector('#dicePolyValue');
      const coin = document.querySelector('#coinBody');
      const coinFront = document.querySelector('.coin-face-front')?.getBoundingClientRect();
      const coinBack = document.querySelector('.coin-face-back')?.getBoundingClientRect();
      const wheelPointer = document.querySelector('.wheel-pointer-overlay')?.getBoundingClientRect();
      const wheelRotor = document.querySelector('#wheelRotor')?.getBoundingClientRect();
      const winnerSlice = document.querySelector('.wheel-slice.is-winner');
      const swatches = [...document.querySelectorAll('.color-swatch-card')].map((el) => el.textContent.trim());
      return {
        cubeFace: cube?.dataset?.face || '',
        polyShape: poly?.dataset?.polyShape || '',
        polyValue: polyVal?.textContent?.trim() || '',
        coinSide: coin?.dataset?.side || '',
        coinAligned: coinFront && coinBack ? Math.abs(coinFront.top - coinBack.top) < 4 : false,
        wheelPointerAligned: wheelPointer && wheelRotor ? Math.abs((wheelPointer.left + wheelPointer.width / 2) - (wheelRotor.left + wheelRotor.width / 2)) < 4 : false,
        hasWinnerSlice: Boolean(winnerSlice),
        swatches,
        optionInputCount: document.querySelectorAll('[data-option-name]').length,
      };
    })(),
    fileOutput: document.querySelector('#fileToolResult')?.textContent || '',
    imageOutput: document.querySelector('#imageToolResult')?.textContent || '',
    temporaryCode: document.querySelector('#temporaryResult code')?.textContent || '',
    fileDownloadEnabled: document.querySelector('#downloadFileToolBtn') ? !document.querySelector('#downloadFileToolBtn').disabled : false,
    imageDownloadEnabled: document.querySelector('#downloadImageToolBtn') ? !document.querySelector('#downloadImageToolBtn').disabled : false,
    previewCanvases: document.querySelectorAll('#imageToolPreview canvas').length,
  })`);

  const waitForOperation = async (buttonSelector, timeout = 20_000) => {
    await waitFor(`!document.querySelector(${JSON.stringify(buttonSelector)})?.disabled`, timeout, `${buttonSelector} completion`);
    const state = await readState();
    assert.ok(state.message && !/失败|错误|请选择|不支持|不能为空|无效/.test(state.message), `operation failed: ${state.message}`);
    return state;
  };

  const downloadedFiles = () => new Set(fs.readdirSync(DOWNLOAD_ROOT));
  const downloadSnapshot = () => new Map(fs.readdirSync(DOWNLOAD_ROOT)
    .filter((name) => !name.endsWith(".crdownload"))
    .map((name) => {
      const stats = fs.statSync(path.join(DOWNLOAD_ROOT, name));
      return [name, `${stats.size}:${stats.mtimeMs}`];
    }));
  const verifyDownload = async (selector, timeout = 10_000) => {
    const before = downloadSnapshot();
    await click(selector);
    const deadline = Date.now() + timeout;
    const retryAt = Date.now() + Math.min(3_000, Math.floor(timeout / 2));
    let retried = false;
    let stableCandidate = null;
    while (Date.now() < deadline) {
      const after = downloadSnapshot();
      const partialDownloadExists = fs.readdirSync(DOWNLOAD_ROOT).some((name) => name.endsWith(".crdownload"));
      const candidates = [...after]
        .filter(([name, signature]) => !before.has(name) || before.get(name) !== signature)
        .sort((left, right) => {
          const leftIsNew = before.has(left[0]) ? 0 : 1;
          const rightIsNew = before.has(right[0]) ? 0 : 1;
          if (leftIsNew !== rightIsNew) return rightIsNew - leftIsNew;
          return fs.statSync(path.join(DOWNLOAD_ROOT, right[0])).mtimeMs - fs.statSync(path.join(DOWNLOAD_ROOT, left[0])).mtimeMs;
        });
      const candidate = candidates[0];
      if (!partialDownloadExists && candidate) {
        if (stableCandidate?.name === candidate[0] && stableCandidate.signature === candidate[1]) {
          if (Date.now() - stableCandidate.since >= 300) return path.join(DOWNLOAD_ROOT, candidate[0]);
        } else {
          stableCandidate = { name: candidate[0], signature: candidate[1], since: Date.now() };
        }
      } else {
        stableCandidate = null;
      }
      if (!retried && Date.now() >= retryAt && !partialDownloadExists && !candidate) {
        retried = true;
        downloadRetryCount += 1;
        await click(selector);
      }
      await delay(100);
    }
    throw new Error(`download did not finish for ${selector}`);
  };

  const preserveDownload = (downloadPath, label) => {
    const safeLabel = label.replace(/[^a-z0-9._-]+/gi, "-");
    const extension = path.extname(downloadPath);
    const preservedPath = path.join(DOWNLOAD_ROOT, `verified-${safeLabel}${extension}`);
    fs.copyFileSync(downloadPath, preservedPath);
    return preservedPath;
  };

  const captureQr = async (label, kind) => {
    await waitFor("document.querySelector('.temporary-qr-output img')?.src.startsWith('data:image/')", 8_000, `${label} QR image`);
    const captured = await evaluate(`(() => {
      const image = document.querySelector('.temporary-qr-output img');
      const code = document.querySelector('#temporaryResult code');
      return { src: image?.src || '', payload: code?.textContent || '' };
    })()`);
    const match = captured.src.match(/^data:([^;,]+);base64,(.+)$/);
    assert.ok(match, `${label} QR did not produce a base64 image`);
    const extension = match[1] === "image/gif" ? "gif" : match[1] === "image/png" ? "png" : "bin";
    const filePath = path.join(TEST_ROOT, `qr-${RUN_ID}-${label}.${extension}`);
    fs.writeFileSync(filePath, Buffer.from(match[2], "base64"));
    artifactManifest.qrs.push({ label, kind, path: filePath, expected_payload: captured.payload });
    return captured.payload;
  };

  const ensureWorkflowListView = async () => {
    const mode = await evaluate("window.WYJWorkflows.test.viewMode()");
    if (mode !== "list") {
      await click("#workflowBackToListBtn");
      await waitFor("window.WYJWorkflows.test.viewMode() === 'list'", 5_000, "workflow list view");
    }
  };
  const openWorkflowMoreMenu = async () => {
    const isHidden = await evaluate("document.querySelector('#workflowEditorMoreMenu')?.classList.contains('hidden')");
    if (isHidden) {
      await click("#workflowMoreMenuBtn");
      await waitFor("!document.querySelector('#workflowEditorMoreMenu')?.classList.contains('hidden')", 3_000, "workflow more menu");
    }
  };
  const ensureWorkflowRunnerOpen = async () => {
    const isOpen = await evaluate("document.querySelector('#workflowWorkspace')?.dataset.wfRunner === 'open'");
    if (!isOpen) {
      await click("#toggleWorkflowRunnerBtn");
      await waitFor("document.querySelector('#workflowWorkspace')?.dataset.wfRunner === 'open'", 3_000, "workflow runner open");
    }
  };
  const addWorkflowStep = async (toolId) => {
    await click("#openNodePickerBtn");
    await waitFor(`Boolean(document.querySelector('#workflowNodePicker:not(.hidden) [data-picker-tool="${toolId}"]'))`, 5_000, `node picker ${toolId}`);
    await click(`#workflowNodePicker [data-picker-tool="${toolId}"]`);
    await waitFor("document.querySelector('#workflowNodePicker')?.classList.contains('hidden')", 3_000, "node picker closed");
  };
  const selectWorkflowTemplate = async (templateId) => {
    await ensureWorkflowListView();
    await click(`[data-workflow-template="${templateId}"]`);
    await waitFor(
      `window.WYJWorkflows.test.viewMode() === 'editor' && window.WYJWorkflows.test.selectedWorkflow()?.name === window.WYJWorkflows.templates.find(item => item.id === ${JSON.stringify(templateId)})?.name`,
      5_000,
      `workflow template ${templateId}`,
    );
  };

  const setWorkflowStepConfig = async (toolId, key, value, occurrence = 0) => evaluate(`(() => {
    const workflow = window.WYJWorkflows.test.selectedWorkflow();
    const step = workflow.steps.filter(item => item.tool_id === ${JSON.stringify(toolId)})[${occurrence}];
    if (!step) throw new Error('missing workflow step ${toolId}');
    if (window.WYJWorkflows.test.selectedStepId() !== step.id) {
      window.WYJWorkflows.test.selectStep(step.id);
    }
    const insp = document.querySelector('#workflowInspectorPanel');
    const enumBtn = [...(insp?.querySelectorAll('[data-inspector-enum-key]') || [])]
      .find((b) => b.dataset.inspectorEnumKey === ${JSON.stringify(key)} && b.dataset.inspectorEnumVal === ${JSON.stringify(String(value))});
    if (enumBtn) {
      enumBtn.click();
      return true;
    }
    const field = insp?.querySelector('[data-step-config="${key}"]')
      || document.querySelector('[data-step-id="' + step.id + '"] [data-step-config="${key}"]');
    if (!field) throw new Error('missing workflow config ${toolId}.${key}');
    field.value = ${JSON.stringify(String(value))};
    field.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);

  const workflowState = () => evaluate(`(() => ({
    selected: window.WYJWorkflows.test.selectedWorkflow(),
    workflows: window.WYJWorkflows.test.workflows(),
    running: window.WYJWorkflows.test.isRunning(),
    runState: document.querySelector('#workflowRunState')?.textContent || '',
    output: document.querySelector('#workflowResultText')?.value || '',
    statuses: [...document.querySelectorAll('[data-workflow-step-status]')].map(item => ({ id: item.dataset.workflowStepStatus, status: item.dataset.status })),
    items: [...document.querySelectorAll('#workflowItemResults > p')].map(item => ({ status: item.dataset.status, text: item.textContent.trim() })),
  }))()`);

  const runWorkflow = async (timeout = 30_000) => {
    await evaluate(`(() => {
      const state = document.querySelector('#workflowRunState');
      state.textContent = '准备运行';
      state.dataset.status = 'waiting';
      return true;
    })()`);
    await click("#runWorkflowBtn");
    await waitFor(
      `['已完成', '失败', '已取消'].includes(document.querySelector('#workflowRunState')?.textContent || '') && !window.WYJWorkflows.test.isRunning()`,
      timeout,
      "workflow completion",
    );
    const state = await workflowState();
    if (state.runState === "已完成") {
      const statusById = new Map(state.statuses.map((item) => [item.id, item.status]));
      state.selected.steps.forEach((step) => {
        if (statusById.get(step.id) === "success") coveredWorkflowCapabilities.add(step.tool_id);
      });
    }
    return state;
  };

  const results = [];
  // Progress + stall watchdog: a hung CDP call used to burn the whole job
  // timeout with no output at all, which made the failure untraceable.
  const STALL_TIMEOUT_MS = 5 * 60 * 1000;
  let currentStep = "setup";
  let watchdog = null;
  const armWatchdog = () => {
    if (watchdog) clearTimeout(watchdog);
    watchdog = setTimeout(() => {
      console.error(`[toolbox] stalled for ${STALL_TIMEOUT_MS}ms at ${currentStep}`);
      process.exit(1);
    }, STALL_TIMEOUT_MS);
    watchdog.unref();
  };
  const progress = (message) => {
    currentStep = message;
    console.log(`[toolbox] ${new Date().toISOString()} ${message}`);
    armWatchdog();
  };

  const record = async (category, id, action) => {
    const startedAt = Date.now();
    progress(`start ${category}/${id}`);
    try {
      await action();
      results.push({ category, id, status: "passed" });
      progress(`passed ${category}/${id} (+${Date.now() - startedAt}ms)`);
    } catch (error) {
      results.push({ category, id, status: "failed", error: error.message });
      progress(`failed ${category}/${id} (+${Date.now() - startedAt}ms): ${error.message}`);
    }
  };

  try {
    const toolboxUrl = new URL("/tools?tool-matrix=1", BASE_URL).href;
    const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", {
      source: `if (location.href === ${JSON.stringify(toolboxUrl)}) localStorage.setItem('wyjAccountSession', ${JSON.stringify(member.session)});`,
    });
    try {
      await send("Page.navigate", { url: toolboxUrl });
      // Task 24.1: the catalog gained the canonical "文件传输" entry (104 total,
      // 103 visible after the retired legacy temporary-file share).
      await waitFor("localStorage.getItem('wyjAccountSession') && window.WYJTools?.tools?.length === 104 && !document.querySelector('#toolsPanel')?.classList.contains('hidden') && window.WYJTools?.isReady?.() === true", 15_000, "toolbox dashboard");
    } finally {
      await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
    }
    await evaluate(`(() => {
      const notice = document.querySelector('#versionNotice');
      if (notice && !notice.classList.contains('hidden')) document.querySelector('#dismissVersionNoticeBtn')?.click();
      return true;
    })()`);

    const catalog = await evaluate("window.WYJTools.tools.map(({id,name,description,category}) => ({id,name,description,category}))");
    assert.equal(catalog.length, 104);
    assert.equal(new Set(catalog.map((tool) => tool.id)).size, 104);
    assert.ok(catalog.every((tool) => tool.name && tool.description));

    // Task 22 replaced the temporary-file share tool with the file transfer
    // page. The catalog must stop offering the old entry while the tool itself
    // stays resolvable for saved links and configurations.
    const catalogTools = await evaluate("window.WYJTools.catalogTools.map((tool) => tool.id)");
    assert.equal(catalogTools.length, 103);
    assert.ok(!catalogTools.includes("temporary-file"));
    assert.ok(catalogTools.includes("file-transfer"));
    const renderedCards = await evaluate(
      "Array.from(document.querySelectorAll('#toolCatalog [data-tool-card]')).map((element) => element.dataset.toolCard)",
    );
    assert.ok(!renderedCards.includes("temporary-file"), "retired tool is still advertised in the catalog");
    assert.equal(await evaluate("document.querySelector('#toolsTransferBtn')?.textContent || ''"), "文件传输");
    // The retired id is still resolvable for old links, but it must hand over to
    // the canonical /transfer page instead of rendering a second uploader.
    await openTool("temporary-file");
    await waitFor(
      "location.pathname === '/transfer' && !document.querySelector('#transferPage')?.classList.contains('hidden')",
      6_000,
      "retired temporary-file redirect",
    );
    await send("Page.navigate", { url: `${BASE_URL}/tools?tool-matrix=1b` });
    await waitFor("window.WYJTools?.tools?.length === 104 && !document.querySelector('#toolsPanel')?.classList.contains('hidden')", 15_000, "toolbox after retirement check");
    await click("#toolsTransferBtn");
    await waitFor(
      "location.pathname === '/transfer' && !document.querySelector('#transferPage')?.classList.contains('hidden')",
      6_000,
      "toolbox file transfer entry",
    );
    await send("Page.navigate", { url: `${BASE_URL}/tools?tool-matrix=2` });
    await waitFor(
      "window.WYJTools?.tools?.length === 104 && !document.querySelector('#toolsPanel')?.classList.contains('hidden')",
      15_000,
      "toolbox after transfer entry",
    );

    const searchResult = await evaluate("window.WYJTools.searchTools('jso 格').map(tool => tool.id)");
    assert.ok(searchResult.includes("json-format"));
    assert.ok(searchResult.includes("csv-json") || searchResult.includes("json-csv"));

    const textCases = {
      "text-stats": { input: "Hello 世界\n\nNext", check: (value) => value.includes("段落：2") && value.includes("预计阅读：1 分钟") },
      "dedupe-lines": { input: "a\na\nb", expected: "a\nb" },
      "remove-empty-lines": { input: "a\n\n  \nb", expected: "a\nb" },
      "collapse-spaces": { input: " a   b\tc ", expected: "a b c" },
      "letter-case": { input: "Ab C", option: "lower", expected: "ab c" },
      "camel-case": { input: "hello world-test", expected: "helloWorldTest" },
      "pascal-case": { input: "hello world-test", expected: "HelloWorldTest" },
      "snake-case": { input: "hello world-test", expected: "hello_world_test" },
      "kebab-case": { input: "hello world_test", expected: "hello-world-test" },
      "line-prefix": { input: "a\nb", parameter: ">", expected: ">a\n>b" },
      "line-suffix": { input: "a\nb", parameter: "!", expected: "a!\nb!" },
      "line-numbers": { input: "a\nb", parameter: ". ", expected: "1. a\n2. b" },
      "find-replace": { input: "cat cat", parameter: "cat", secondary: "dog", expected: "dog dog" },
      "regex-replace": { input: "aaa b aa", parameter: "a+", secondary: "X", option: "g", expected: "X b X" },
      "sort-lines": { input: "10\n2\n1", option: "asc", expected: "1\n2\n10" },
      "shuffle-lines": { input: "a\nb\nc", check: (value) => value.split("\n").sort().join("") === "abc" },
      "text-diff": { input: "a\nb", secondary: "a\nc", check: (value) => value.includes("  a") && value.includes("- b") && value.includes("+ c") },
      "extract-email": { input: "a@example.com bad a@example.com", expected: "a@example.com" },
      "extract-url": { input: "go https://example.com/a?q=1 now", expected: "https://example.com/a?q=1" },
      "extract-ip": { input: "127.0.0.1 999.1.1.1", expected: "127.0.0.1" },
      "extract-number-date": { input: "2026/07/16 value -2.5", check: (value) => value.includes("2026/07/16") && value.includes("-2.5") },
      base64: { input: "你好 WYJ", option: "encode", check: (value) => value.length > 8 && !value.includes("你好") },
      "url-code": { input: "a b/中", option: "encode", check: (value) => value.includes("%20") && value.includes("%E4%B8%AD") },
      "html-entities": { input: "<b>&</b>", option: "encode", expected: "&lt;b&gt;&amp;&lt;/b&gt;" },
      "unicode-code": { input: "A中😀", option: "encode", expected: "\\u0041\\u4e2d\\u{1f600}" },
      "json-format": { input: "{\"a\":1}", check: (value) => value.includes("\n  \"a\": 1\n") },
      "json-minify": { input: "{ \"a\": 1 }", expected: "{\"a\":1}" },
      "json-validate": { input: "[1,2]", check: (value) => value.includes("JSON 合法") && value.includes("数组") },
      "chinese-convert": { input: "学习网站", option: "traditional", expected: "學習網站" },
    };

    assert.deepEqual(
      Object.keys(textCases).sort(),
      catalog.filter((tool) => tool.category === "text").map((tool) => tool.id).sort(),
      "text test matrix does not match catalog",
    );

    for (const tool of catalog.filter((item) => item.category === "text")) {
      await record("text", tool.id, async () => {
        const test = textCases[tool.id];
        await openTool(tool.id);
        const fields = { "#textToolInput": test.input };
        if (test.secondary !== undefined) fields["#textToolSecondary"] = test.secondary;
        if (test.parameter !== undefined) fields["#textToolParameter"] = test.parameter;
        if (test.option !== undefined) fields["#textToolOption"] = test.option;
        await setFields(fields);
        await click("#runTextToolBtn");
        await waitFor("!document.querySelector('#runTextToolBtn')?.disabled && (document.querySelector('#textToolOutput')?.value || document.querySelector('#toolWorkbenchMessage')?.classList.contains('is-error'))", 20_000, `${tool.id} result`);
        const state = await readState();
        assert.ok(!state.message.includes("失败"), state.message);
        if (test.expected !== undefined) assert.equal(state.textOutput, test.expected);
        else assert.ok(test.check(state.textOutput), `${tool.id}: ${state.textOutput}`);
      });
    }

    const verifyTextMode = async (toolId, fields, expected) => {
      await openTool(toolId);
      await setFields(fields);
      await click("#runTextToolBtn");
      await waitFor("!document.querySelector('#runTextToolBtn')?.disabled", 20_000, `${toolId} mode completion`);
      const state = await readState();
      assert.equal(state.textOutput, expected, `${toolId} mode ${JSON.stringify(fields)} (${state.message})`);
    };
    await verifyTextMode("letter-case", { "#textToolInput": "Ab cD", "#textToolOption": "upper" }, "AB CD");
    coverMode("text.letter-case.upper");
    await verifyTextMode("letter-case", { "#textToolInput": "Ab cD", "#textToolOption": "lower" }, "ab cd");
    coverMode("text.letter-case.lower");
    await verifyTextMode("letter-case", { "#textToolInput": "hELLO wORLD", "#textToolOption": "title" }, "Hello World");
    coverMode("text.letter-case.title");
    await verifyTextMode("regex-replace", { "#textToolInput": "A a", "#textToolParameter": "a", "#textToolSecondary": "X", "#textToolOption": "g" }, "A X");
    coverMode("text.regex-replace.g");
    await verifyTextMode("regex-replace", { "#textToolInput": "A a", "#textToolParameter": "a", "#textToolSecondary": "X", "#textToolOption": "gi" }, "X X");
    coverMode("text.regex-replace.gi");
    await verifyTextMode("regex-replace", { "#textToolInput": "a\nb\na", "#textToolParameter": "^a", "#textToolSecondary": "X", "#textToolOption": "gm" }, "X\nb\nX");
    coverMode("text.regex-replace.gm");
    await verifyTextMode("sort-lines", { "#textToolInput": "10\n2\n1", "#textToolOption": "asc" }, "1\n2\n10");
    coverMode("text.sort-lines.asc");
    await verifyTextMode("sort-lines", { "#textToolInput": "10\n2\n1", "#textToolOption": "desc" }, "10\n2\n1");
    coverMode("text.sort-lines.desc");
    await verifyTextMode("base64", { "#textToolInput": "你好 WYJ", "#textToolOption": "encode" }, "5L2g5aW9IFdZSg==");
    coverMode("text.base64.encode");
    await verifyTextMode("base64", { "#textToolInput": "5L2g5aW9IFdZSg==", "#textToolOption": "decode" }, "你好 WYJ");
    coverMode("text.base64.decode");
    await verifyTextMode("url-code", { "#textToolInput": "a b/中", "#textToolOption": "encode" }, "a%20b%2F%E4%B8%AD");
    coverMode("text.url-code.encode");
    await verifyTextMode("url-code", { "#textToolInput": "a%20b%2F%E4%B8%AD", "#textToolOption": "decode" }, "a b/中");
    coverMode("text.url-code.decode");
    await verifyTextMode("html-entities", { "#textToolInput": "<b>&\"'", "#textToolOption": "encode" }, "&lt;b&gt;&amp;&quot;&#39;");
    coverMode("text.html-entities.encode");
    await verifyTextMode("html-entities", { "#textToolInput": "&lt;b&gt;&amp;&quot;&#39;", "#textToolOption": "decode" }, "<b>&\"'");
    coverMode("text.html-entities.decode");
    await verifyTextMode("unicode-code", { "#textToolInput": "A中😀", "#textToolOption": "encode" }, "\\u0041\\u4e2d\\u{1f600}");
    coverMode("text.unicode-code.encode");
    await verifyTextMode("unicode-code", { "#textToolInput": "\\u0041\\u4e2d\\u{1f600}", "#textToolOption": "decode" }, "A中😀");
    coverMode("text.unicode-code.decode");
    await verifyTextMode("chinese-convert", { "#textToolInput": "学习网站", "#textToolOption": "traditional" }, "學習網站");
    coverMode("text.chinese-convert.traditional");
    await verifyTextMode("chinese-convert", { "#textToolInput": "學習網站", "#textToolOption": "simple" }, "学习网站");
    coverMode("text.chinese-convert.simple");

    const randomCases = {
      "random-integer": { fields: { "#randomMinimum": 5, "#randomMaximum": 5, "#randomCount": 3 }, check: (value) => value === "5\n5\n5" },
      "random-decimal": { fields: { "#randomMinimum": 1, "#randomMaximum": 1, "#randomPrecision": 3, "#randomCount": 2 }, check: (value) => value === "1.000\n1.000" },
      "random-string": { fields: { "#randomLength": 12, "#randomAlphabet": "A" }, check: (value) => value === "A".repeat(12) },
      "random-password": { fields: { "#randomLength": 20 }, check: (value) => value.length === 20 && /[A-Z]/.test(value) && /[a-z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value) },
      "random-uuid": { fields: { "#randomCount": 2 }, check: (value) => value.split("\n").every((item) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(item)) },
      "random-draw": { fields: { "#randomEntries": "Only" }, check: (value) => value === "Only" },
      "random-groups": { fields: { "#randomEntries": "A\nB\nC\nD", "#randomGroups": 2 }, check: (value) => ["A","B","C","D"].every((item) => value.includes(item)) && value.includes("第 2 组") },
      "random-wheel": { fields: { "#randomEntries": "Only" }, check: (value) => value === "Only" },
      "weighted-wheel": { fields: { "#randomEntries": "Only|1" }, check: (value) => value === "Only" },
      "random-date": { fields: { "#randomStartDate": "2026-07-16", "#randomEndDate": "2026-07-16" }, check: (value) => value === "2026-07-16" },
      "random-time": { fields: {}, check: (value) => /^\d{2}:\d{2}:\d{2}$/.test(value) },
      "random-color": { fields: {}, check: (value) => /^#[0-9a-f]{6}$/.test(value) },
      "random-palette": { fields: { "#randomCount": 3 }, check: (value) => value.split("\n").length === 3 && value.split("\n").every((item) => /^#[0-9a-f]{6}$/.test(item)) },
      "coin-flip": { fields: {}, check: (value) => ["正面", "反面"].includes(value) },
      "dice-d4": { fields: {}, check: (value) => Number(value) >= 1 && Number(value) <= 4 },
      "dice-d6": { fields: {}, check: (value) => Number(value) >= 1 && Number(value) <= 6 },
      "dice-d8": { fields: {}, check: (value) => Number(value) >= 1 && Number(value) <= 8 },
      "dice-d10": { fields: {}, check: (value) => Number(value) >= 1 && Number(value) <= 10 },
      "dice-d12": { fields: {}, check: (value) => Number(value) >= 1 && Number(value) <= 12 },
      "dice-d20": { fields: {}, check: (value) => Number(value) >= 1 && Number(value) <= 20 },
      "custom-dice": { fields: { "#randomSides": 7 }, check: (value) => Number(value) >= 1 && Number(value) <= 7 },
      "random-decision": { fields: { "#randomEntries": "Only" }, check: (value) => value === "Only" },
    };

    assert.deepEqual(
      Object.keys(randomCases).sort(),
      catalog.filter((tool) => tool.category === "random").map((tool) => tool.id).sort(),
      "random test matrix does not match catalog",
    );

    for (const tool of catalog.filter((item) => item.category === "random")) {
      await record("random", tool.id, async () => {
        const test = randomCases[tool.id];
        await openTool(tool.id);
        if (["random-draw", "random-groups", "random-decision", "random-wheel", "weighted-wheel"].includes(tool.id)) {
          const initialVisual = (await readState()).randomVisual;
          assert.equal(initialVisual.optionInputCount, 4, `${tool.id} should default to 4 independent option inputs`);
        }
        if (Object.keys(test.fields).length) await setFields(test.fields);
        await click("#runRandomToolBtn");
        await waitFor(
          "document.querySelector('#randomResult')?.dataset?.randomState === 'settled'",
          10_000,
          `${tool.id} random settle`,
        );
        const state = await readState();
        assert.ok(test.check(state.randomOutput), `${tool.id}: ${state.randomOutput}`);
        if (tool.id === "dice-d6") {
          assert.equal(state.randomVisual.cubeFace, state.randomOutput, `${tool.id} 3D cube face mismatch`);
        } else if (tool.id.startsWith("dice-") || tool.id === "custom-dice") {
          assert.ok(state.randomVisual.polyShape, `${tool.id} missing polyhedral geometry`);
          assert.equal(state.randomVisual.polyValue, state.randomOutput, `${tool.id} polyhedral readout mismatch`);
        } else if (tool.id === "coin-flip") {
          assert.equal(state.randomVisual.coinSide, state.randomOutput, `${tool.id} coin side mismatch`);
          assert.ok(state.randomVisual.coinAligned, `${tool.id} coin faces must overlap as one 3D coin`);
        } else if (tool.id === "random-wheel" || tool.id === "weighted-wheel") {
          assert.ok(state.randomVisual.hasWinnerSlice, `${tool.id} missing winning sector highlight`);
          assert.ok(state.randomVisual.wheelPointerAligned, `${tool.id} pointer must align to wheel center`);
        } else if (tool.id === "random-color" || tool.id === "random-palette") {
          assert.ok(state.randomVisual.swatches.length >= 1, `${tool.id} missing live swatch preview`);
        }
      });
    }

    const verifyPasswordSet = async (fields, pattern) => {
      await openTool("random-password");
      await setFields({
        "#randomLength": 24,
        "#passwordUpper": false,
        "#passwordLower": false,
        "#passwordDigits": false,
        "#passwordSymbols": false,
        ...fields,
      });
      await click("#runRandomToolBtn");
      const value = (await readState()).randomOutput;
      assert.equal(value.length, 24);
      assert.match(value, pattern);
    };
    await verifyPasswordSet({ "#passwordUpper": true }, /^[A-Z]+$/);
    coverMode("random.password-set.upper");
    await verifyPasswordSet({ "#passwordLower": true }, /^[a-z]+$/);
    coverMode("random.password-set.lower");
    await verifyPasswordSet({ "#passwordDigits": true }, /^\d+$/);
    coverMode("random.password-set.digits");
    await verifyPasswordSet({ "#passwordSymbols": true }, /^[!@#$%^&*_=+\-]+$/);
    coverMode("random.password-set.symbols");
    await verifyPasswordSet({
      "#passwordUpper": true,
      "#passwordLower": true,
      "#passwordDigits": true,
      "#passwordSymbols": true,
    }, /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/);
    coverMode("random.password-set.combined");

    const fileInputs = {
      "file-md5": [samples.abc], "file-sha1": [samples.abc], "file-sha256": [samples.abc], "file-sha512": [samples.abc],
      "file-info": [samples.text], "csv-json": [samples.csv], "json-csv": [samples.objects], "text-encoding": [samples.text],
      "text-split": [samples.text], "csv-split": [samples.csv], "txt-merge": [samples.text, samples.text2],
      "csv-merge": [samples.csv, samples.csv2], "json-array-merge": [samples.array1, samples.array2],
      "images-pdf": [samples.png, samples.png2], "rename-preview": [samples.text, samples.csv],
      "files-zip": [samples.text, samples.csv], "batch-zip": [samples.text, samples.csv],
    };
    const fileDownloads = new Set(["csv-json", "json-csv", "text-encoding", "text-split", "csv-split", "txt-merge", "csv-merge", "json-array-merge", "images-pdf", "files-zip", "batch-zip"]);
    assert.deepEqual(Object.keys(fileInputs).sort(), catalog.filter((tool) => tool.category === "file").map((tool) => tool.id).sort(), "file test matrix does not match catalog");

    for (const tool of catalog.filter((item) => item.category === "file")) {
      await record("file", tool.id, async () => {
        await openTool(tool.id);
        if (tool.id === "text-split" || tool.id === "csv-split") await setFields({ "#fileToolParameter": 1 });
        if (tool.id === "rename-preview") await setFields({ "#fileToolParameter": "renamed" });
        await setFiles("#fileToolInput", fileInputs[tool.id]);
        await click("#runFileToolBtn");
        const state = await waitForOperation("#runFileToolBtn", 25_000);
        assert.ok(state.fileOutput && state.fileOutput !== "等待处理", `${tool.id} produced no result`);
        if (tool.id === "file-md5") assert.ok(state.fileOutput.startsWith("900150983cd24fb0d6963f7d28e17f72"));
        if (tool.id === "file-sha1") assert.ok(state.fileOutput.startsWith("a9993e364706816aba3e25717850c26c9cd0d89d"));
        if (tool.id === "file-sha256") assert.ok(state.fileOutput.startsWith("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"));
        if (tool.id === "csv-json") assert.ok(state.fileOutput.includes('"Alice"'));
        if (tool.id === "json-csv") assert.ok(state.fileOutput.includes("name,age"));
        if (tool.id === "json-array-merge") assert.ok(state.fileOutput.includes("3"));
        if (tool.id === "rename-preview") assert.ok(state.fileOutput.includes("renamed-001.txt"));
        assert.equal(state.fileDownloadEnabled, fileDownloads.has(tool.id), `${tool.id} download state`);
        if (state.fileDownloadEnabled) {
          artifactManifest.files[tool.id] = {
            path: await verifyDownload("#downloadFileToolBtn"),
            sources: fileInputs[tool.id],
            parameter: ["text-split", "csv-split"].includes(tool.id) ? 1 : "",
          };
        }
      });
    }

    const verifyEncodingMode = async (encoding, filePath, expected) => {
      await openTool("text-encoding");
      await setFields({ "#fileToolEncoding": encoding });
      await setFiles("#fileToolInput", [filePath]);
      await click("#runFileToolBtn");
      const state = await waitForOperation("#runFileToolBtn", 20_000);
      assert.equal(state.fileOutput, expected);
    };
    await verifyEncodingMode("utf-8", samples.text, "first line\nsecond line\nthird line\n");
    coverMode("file.encoding.utf-8");
    await verifyEncodingMode("gbk", samples.gbk, "中文");
    coverMode("file.encoding.gbk");
    await verifyEncodingMode("big5", samples.big5, "中文");
    coverMode("file.encoding.big5");
    await verifyEncodingMode("shift_jis", samples.shiftJis, "日本語");
    coverMode("file.encoding.shift_jis");

    const imageNoFile = new Set(["color-convert", "gradient-generator", "gradient-css", "solid-image"]);
    const imageNoDownload = new Set(["color-convert", "gradient-css", "exif-view", "gps-warning", "color-extract"]);
    const imageNoPreview = new Set(["image-pdf", "exif-view", "gps-warning"]);
    for (const tool of catalog.filter((item) => item.category === "image")) {
      await record("image", tool.id, async () => {
        await openTool(tool.id);
        if (!imageNoFile.has(tool.id)) {
          const source = ["exif-view", "exif-remove", "gps-warning"].includes(tool.id) ? samples.jpeg : samples.png;
          const files = ["image-batch-compress", "image-pdf"].includes(tool.id) ? [samples.png, samples.png2] : [source];
          await setFiles("#imageToolInput", files);
        }
        if (tool.id === "image-watermark") await setFiles("#imageOverlayInput", [samples.png2]);
        if (tool.id === "image-resize") await setFields({ "#imageWidth": 40, "#imageHeight": 30 });
        if (tool.id === "image-scale") await setFields({ "#imageScale": 50 });
        await click("#runImageToolBtn");
        const state = await waitForOperation("#runImageToolBtn", 35_000);
        assert.ok(state.imageOutput && state.imageOutput !== "等待处理", `${tool.id} produced no result`);
        assert.equal(state.imageDownloadEnabled, !imageNoDownload.has(tool.id), `${tool.id} download state`);
        if (!imageNoPreview.has(tool.id)) assert.ok(state.previewCanvases > 0, `${tool.id} has no preview`);
        if (state.imageDownloadEnabled) {
          artifactManifest.images[tool.id] = {
            path: preserveDownload(await verifyDownload("#downloadImageToolBtn"), tool.id),
            source: ["exif-view", "exif-remove", "gps-warning"].includes(tool.id) ? samples.jpeg : samples.png,
            overlay: tool.id === "image-watermark" ? samples.png2 : "",
          };
        }
      });
    }

    const verifyImageMode = async (toolId, selector, value) => {
      await openTool(toolId);
      await setFiles("#imageToolInput", [samples.png]);
      await setFields({ [selector]: value });
      await click("#runImageToolBtn");
      const state = await waitForOperation("#runImageToolBtn", 35_000);
      assert.equal(state.imageDownloadEnabled, true);
      assert.equal(state.previewCanvases, 1);
      artifactManifest.images[`${toolId}:${value}`] = {
        path: preserveDownload(await verifyDownload("#downloadImageToolBtn"), `${toolId}-${value}`),
        source: samples.png,
      };
    };
    await verifyImageMode("image-format", "#imageFormat", "image/jpeg");
    coverMode("image.output-format.image/jpeg");
    await verifyImageMode("image-format", "#imageFormat", "image/png");
    coverMode("image.output-format.image/png");
    await verifyImageMode("image-format", "#imageFormat", "image/webp");
    coverMode("image.output-format.image/webp");
    await verifyImageMode("image-rotate", "#imageAngle", "90");
    coverMode("image.rotate.90");
    await verifyImageMode("image-rotate", "#imageAngle", "180");
    coverMode("image.rotate.180");
    await verifyImageMode("image-rotate", "#imageAngle", "270");
    coverMode("image.rotate.270");
    await verifyImageMode("image-flip", "#imageFlip", "horizontal");
    coverMode("image.flip.horizontal");
    await verifyImageMode("image-flip", "#imageFlip", "vertical");
    coverMode("image.flip.vertical");
    await verifyImageMode("image-flip", "#imageFlip", "both");
    coverMode("image.flip.both");

    await record("temporary", "temporary-text", async () => {
      await openTool("temporary-text");
      await setFields({ "#tempContent": "temporary matrix text", "#tempMaxViews": 2 });
      await click("#createTempBtn");
      await waitFor("document.querySelector('#temporaryResult code')?.textContent.includes('/share/text/')", 10_000, "temporary text link");
      const state = await readState();
      const id = state.temporaryCode.split("/").pop();
      const opened = await api("/api/share/text/read", { id, password: "" });
      assert.equal(opened.share.content, "temporary matrix text");
      const openedAgain = await api("/api/share/text/read", { id, password: "" });
      assert.equal(openedAgain.share.content, "temporary matrix text");
      coverMode("temporary.password.none");
      coverMode("temporary.destruction.preserve");

      await setFields({
        "#tempContent": "protected and disposable",
        "#tempPassword": "Temporary-Test-2026!",
        "#tempMaxViews": 3,
        "#tempDestroy": true,
      });
      const previousShareUrl = state.temporaryCode;
      await click("#createTempBtn");
      await waitFor(`document.querySelector('#temporaryResult code')?.textContent.includes('/share/text/') && document.querySelector('#temporaryResult code')?.textContent !== ${JSON.stringify(previousShareUrl)}`, 10_000, "protected temporary text link");
      const protectedState = await readState();
      const protectedId = protectedState.temporaryCode.split("/").pop();
      await api("/api/share/text/read", { id: protectedId, password: "wrong" }, "", [403]);
      const protectedOpened = await api("/api/share/text/read", { id: protectedId, password: "Temporary-Test-2026!" });
      assert.equal(protectedOpened.share.content, "protected and disposable");
      await api("/api/share/text/read", { id: protectedId, password: "Temporary-Test-2026!" }, "", [404]);
      coverMode("temporary.password.protected");
      coverMode("temporary.destruction.destroy-after-read");
    });

    // Task 24.1: the legacy temporary-file workbench is gone. File sharing has a
    // single canonical implementation (/transfer, Task 22); the toolbox entry and
    // the retired id both navigate there and no second uploader exists. Both
    // catalog ids are recorded so "every catalog tool was exercised" still holds.
    await record("temporary", "temporary-file", async () => {
      progress("transfer: open retired temporary-file id");
      await openTool("temporary-file");
      progress("transfer: waiting for canonical page");
      await waitFor(
        "location.pathname === '/transfer' && !document.querySelector('#transferPage')?.classList.contains('hidden')",
        6_000,
        "retired temporary-file opens canonical transfer",
      );
      progress("transfer: asserting the legacy uploader is gone");
      assert.equal(
        await evaluate("Boolean(document.querySelector('#tempFileInput'))"),
        false,
        "legacy temporary-file uploader must not exist",
      );
      await send("Page.navigate", { url: `${BASE_URL}/tools` });
      await waitFor("window.WYJTools?.tools?.length === 104", 15_000, "toolbox reload after retirement check");
    });

    await record("temporary", "file-transfer", async () => {
      progress("transfer: open canonical file-transfer id");
      await openTool("file-transfer");
      await waitFor(
        "location.pathname === '/transfer' && !document.querySelector('#transferPage')?.classList.contains('hidden')",
        6_000,
        "canonical file-transfer catalog entry",
      );
      // The static page is visible before the lazy transfer controller binds
      // the input. Quota rendering starts after that handler is installed.
      await waitFor(
        "(() => { const quota = document.querySelector('#transferQuotaText')?.textContent.trim(); return quota && !quota.includes('加载中'); })()",
        25_000,
        "canonical transfer controller and quota ready",
      );
      // Real data path through the canonical implementation: select a file,
      // upload it, publish the share and download it back with a SHA check.
      const canonicalOriginal = path.join(TEST_ROOT, `transfer-canonical-${RUN_ID}.bin`);
      fs.writeFileSync(canonicalOriginal, Buffer.alloc(1024 * 1024, 7));
      progress(`transfer: fixture written (${fs.statSync(canonicalOriginal).size} bytes)`);
      // Drive the real UI: the transfer page's own file input (the Android
      // WebChromeClient path uses exactly this input).
      await setFiles("#transferFileInput", [canonicalOriginal]);
      progress("transfer: file input dispatched");
      await waitFor("document.querySelectorAll('[data-transfer-item]').length === 1", 15_000, "canonical transfer item");
      progress("transfer: queue item rendered");
      // Wait for the real completion state and, on timeout, report what the
      // page actually showed instead of a bare timeout.
      const transferDeadline = Date.now() + 180_000;
      let transferState = null;
      let lastStateLog = 0;
      while (Date.now() < transferDeadline) {
        transferState = await evaluate(`(() => {
          const item = document.querySelector('[data-transfer-item]');
          const button = document.getElementById('transferCompleteBtn');
          return {
            completeEnabled: button ? !button.disabled : false,
            itemStatus: item?.dataset.transferStatus || item?.getAttribute('data-transfer-state') || '',
            itemText: (item?.textContent || '').trim().slice(0, 160),
            pageMessage: (document.getElementById('toolMessage')?.textContent || '').trim().slice(0, 160),
          };
        })()`);
        if (transferState?.completeEnabled) break;
        if (Date.now() - lastStateLog > 30_000) {
          lastStateLog = Date.now();
          progress(`transfer: waiting ${JSON.stringify(transferState)}`);
        }
        await delay(250);
      }
      assert.ok(
        transferState?.completeEnabled,
        `canonical transfer upload did not finish: ${JSON.stringify(transferState)}`,
      );
      progress("transfer: upload complete");
      // Task 24.4 regression (real Production report, UbisoftConnectInstaller.exe
      // 252.5 MB): reloading the page after the upload reached 100% used to leave
      // the queue item unrestorable —「创建分享链接」answered
      // 「还有文件没有上传完成。」forever because the in-memory session was gone
      // and the persisted status stayed "uploading". A reloaded, fully uploaded
      // queue must be publishable without re-selecting the file.
      await send("Page.reload");
      await waitFor(
        "location.pathname === '/transfer' && document.querySelectorAll('[data-transfer-item]').length === 1",
        30_000,
        "restored transfer queue after reload",
      );
      await waitFor(
        "Boolean(document.getElementById('transferCompleteBtn')) && !document.getElementById('transferCompleteBtn').disabled",
        30_000,
        "restored upload is publishable without re-selecting the file",
      );
      const restoredState = await evaluate(`(() => {
        const item = document.querySelector('[data-transfer-item]');
        return {
          itemText: (item?.textContent || '').trim().slice(0, 160),
          needsFile: Boolean(document.getElementById('transferFileInput')),
        };
      })()`);
      assert.doesNotMatch(
        String(restoredState?.itemText || ""),
        /重新选择同一文件/,
        `restored upload must not ask for the file again: ${JSON.stringify(restoredState)}`,
      );
      progress("transfer: reloaded queue is publishable");
      await click("#transferCompleteBtn");
      progress("transfer: publish clicked");
      await waitFor("!document.querySelector('#transferShareCard')?.classList.contains('hidden')", 20_000, "canonical share card");
      const canonicalLink = await evaluate("document.getElementById('transferShareLink')?.value || ''");
      assert.match(canonicalLink, /^https?:\/\/[^/]+\/transfer#share=/);
      progress("transfer: share link ready");
      const canonicalDownload = await verifyDownload("[data-transfer-download]", 120_000);
      progress("transfer: share downloaded");
      assert.equal(path.basename(canonicalDownload), path.basename(canonicalOriginal));
      assert.equal(fileSha256(canonicalDownload), fileSha256(canonicalOriginal), "canonical transfer SHA-256 mismatch");
      artifactManifest.temporary_files.push({ original: canonicalOriginal, downloaded: canonicalDownload });
      await evaluate("document.querySelector('[data-transfer-revoke]')?.click(); true");
      await send("Page.navigate", { url: `${BASE_URL}/tools` });
      await waitFor("window.WYJTools?.tools?.length === 104", 15_000, "toolbox reload after transfer check");
      await click("#toolsTransferBtn");
      await waitFor(
        "location.pathname === '/transfer' && !document.querySelector('#transferPage')?.classList.contains('hidden')",
        6_000,
        "toolbox file transfer entry",
      );
      // Return to the catalog before exercising its canonical file-transfer
      // card. Calling WYJTools.openTool directly from /transfer is not a user
      // path and can race a fresh document's toolbox bridge initialization.
      await send("Page.navigate", { url: `${BASE_URL}/tools` });
      await waitFor(
        "location.pathname === '/tools' && !document.querySelector('#toolsPanel')?.classList.contains('hidden') && window.WYJTools?.isReady?.() === true",
        15_000,
        "toolbox before canonical catalog entry",
      );
      await openTool("file-transfer");
      await waitFor(
        "location.pathname === '/transfer' && !document.querySelector('#transferPage')?.classList.contains('hidden')",
        6_000,
        "canonical file-transfer catalog entry",
      );
      await send("Page.navigate", { url: `${BASE_URL}/tools` });
      await waitFor("localStorage.getItem('wyjAccountSession') && window.WYJTools?.tools?.length === 104 && !document.querySelector('#toolsPanel')?.classList.contains('hidden') && window.WYJTools?.isReady?.() === true", 15_000, "toolbox after public file download");
    });

    await record("temporary", "temporary-clipboard", async () => {
      await openTool("temporary-clipboard");
      await setFields({ "#tempContent": "clipboard matrix" });
      await click("#createTempBtn");
      await waitFor("/^\\d{6}$/.test(document.querySelector('#temporaryResult code')?.textContent || '')", 10_000, "clipboard code");
      const state = await readState();
      await setFields({ "#clipboardReadCode": state.temporaryCode });
      await click("#readClipboardBtn");
      await waitFor("document.querySelector('#clipboardReadOutput')?.textContent === 'clipboard matrix'", 10_000, "clipboard read");
    });

    await record("temporary", "temporary-qr", async () => {
      await openTool("temporary-qr");
      await setFields({ "#qrText": "matrix qr" });
      await click("#createTempBtn");
      await waitFor("document.querySelector('#temporaryResult code')?.textContent === 'matrix qr'", 5_000, "text QR");
      await captureQr("text", "text");
      coverMode("temporary.qr-kind.text");
      coverMode("temporary.qr-lifetime.static");
      await setFields({ "#qrKind": "url", "#qrUrl": "https://example.com/test" });
      await click("#createTempBtn");
      await waitFor("document.querySelector('#temporaryResult code')?.textContent.includes('https://example.com/test')", 5_000, "URL QR");
      await captureQr("url", "url");
      coverMode("temporary.qr-kind.url");
      await setFields({ "#qrKind": "wifi", "#qrWifiName": "WYJ-WIFI", "#qrWifiPassword": "password123" });
      await click("#createTempBtn");
      await waitFor("document.querySelector('#temporaryResult code')?.textContent.startsWith('WIFI:')", 5_000, "Wi-Fi QR");
      await captureQr("wifi-wpa", "wifi");
      coverMode("temporary.qr-kind.wifi");
      coverMode("temporary.wifi-security.WPA");
      coverMode("temporary.wifi-visibility.visible");
      await setFields({ "#qrWifiHidden": true });
      await click("#createTempBtn");
      await waitFor("document.querySelector('#temporaryResult code')?.textContent.includes('H:true;;')", 5_000, "hidden Wi-Fi QR");
      await captureQr("wifi-hidden", "wifi");
      coverMode("temporary.wifi-visibility.hidden");
      await setFields({ "#qrWifiHidden": false });
      await setFields({ "#qrWifiSecurity": "WEP", "#qrWifiPassword": "abcde" });
      await click("#createTempBtn");
      await waitFor("document.querySelector('#temporaryResult code')?.textContent.startsWith('WIFI:T:WEP;')", 5_000, "WEP Wi-Fi QR");
      await captureQr("wifi-wep", "wifi");
      coverMode("temporary.wifi-security.WEP");
      await setFields({ "#qrWifiSecurity": "nopass" });
      await click("#createTempBtn");
      await waitFor("document.querySelector('#temporaryResult code')?.textContent.startsWith('WIFI:T:nopass;')", 5_000, "open Wi-Fi QR");
      await captureQr("wifi-open", "wifi");
      coverMode("temporary.wifi-security.nopass");
      await setFields({
        "#qrKind": "contact", "#qrContactFamily": "王", "#qrContactGiven": "小明",
        "#qrContactPhone": "+86 13800000000", "#qrContactEmail": "wyj@example.com",
        "#qrContactOrg": "WYJ Lab", "#qrContactCity": "上海",
        "#qrContactUrl": "https://thewyj.uk/contact", "#qrContactNote": "浏览器回归测试",
      });
      await click("#createTempBtn");
      await waitFor("document.querySelector('#temporaryResult code')?.textContent.includes('BEGIN:VCARD') && document.querySelector('#temporaryResult code')?.textContent.includes('TEL;TYPE=CELL') && document.querySelector('#temporaryResult code')?.textContent.includes('URL:https://thewyj.uk/contact')", 5_000, "full contact QR");
      await captureQr("contact", "contact");
      coverMode("temporary.qr-kind.contact");
      await setFields({ "#qrKind": "text", "#qrText": "dynamic qr", "#qrDynamic": true });
      await click("#createTempBtn");
      await waitFor("document.querySelector('#temporaryResult code')?.textContent.includes('/share/qr/')", 10_000, "dynamic QR");
      await captureQr("dynamic", "dynamic");
      const state = await readState();
      const id = state.temporaryCode.split("/").pop();
      const opened = await api("/api/share/text/read", { id, password: "" });
      assert.equal(opened.share.content, "dynamic qr");
      coverMode("temporary.qr-lifetime.dynamic");
    });

    await record("temporary", "temporary-room", async () => {
      await openTool("temporary-room");
      await setFields({ "#roomAuthor": "Matrix" });
      await click("#createTempBtn");
      await waitFor("document.querySelector('#roomId')?.value && document.querySelector('#roomChat[open]')", 10_000, "temporary room creation");
      for (const value of ["no-preference", "reduce"]) {
        await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value }] });
        assert.equal(await evaluate("getComputedStyle(document.querySelector('#roomChat')).display"), "flex",
          `the conversation layout also applies with prefers-reduced-motion=${value}`);
      }
      await send("Emulation.setEmulatedMedia", { features: [] });
      await setFields({ "#roomMessage": "hello room" });
      await click("#postRoomBtn");
      await waitFor("document.querySelector('#roomMessages [data-status=saved]')?.textContent.includes('hello room')", 10_000, "encrypted room post");
      await setFields({ "#roomMessage": "unsent protected draft" });
      await click("#roomBackBtn");
      await click("#openRoomBtn");
      await waitFor("document.querySelector('#roomChat[open] #roomSyncStatus')?.textContent === '已连接' && document.querySelector('#roomMessages')?.textContent.includes('hello room')", 10_000, "room auto-sync open");
      await waitFor("document.querySelector('#roomMessage')?.value === 'unsent protected draft'", 10_000, "protected room draft");
      assert.equal(await evaluate("JSON.stringify(localStorage).includes('unsent protected draft')"), false);
      assert.equal(await evaluate("document.querySelector('#roomMessages').textContent.includes('unsent protected draft')"), false);
      await setFields({ "#roomMessage": "" });
      await click("#roomInviteBtn");
      const invitation = await evaluate("document.querySelector('#roomInviteLink').value");
      assert.ok(invitation.startsWith(BASE_URL + "/share/room/r38_") && invitation.includes("#invite="), "expected private invitation");
      await click("#closeRoomInfoBtn");

      // A different browser context must use the public invitation and its own keys.
      const guest = await connectBrowser();
      try {
        const guestEvaluate = async expression => {
          const result = await guest.send("Runtime.evaluate", { expression, returnByValue: true, userGesture: true });
          assert.ok(!result.exceptionDetails, "guest room script failed");
          return result.result.value;
        };
        const guestWait = async (condition, label) => {
          const deadline = Date.now() + 10_000;
          while (Date.now() < deadline) {
            if (await guestEvaluate(`Boolean(${condition})`)) return;
            await delay(80);
          }
          assert.fail(label);
        };
        await guest.send("Page.navigate", { url: invitation });
        await guestWait("document.querySelector('#openRoomBtn') && !location.hash", "guest invitation page");
        await guestEvaluate("document.querySelector('#joinRoomAuthor').value = 'Second'; document.querySelector('#openRoomBtn').click()");
        await guestWait("document.querySelector('#roomChat[open] #roomSyncStatus')?.textContent === '已连接'", "guest join");
        assert.equal(await guestEvaluate("document.querySelector('#roomMessages').textContent.includes('hello room')"), false);
        await guestEvaluate("document.querySelector('#roomMessage').value = 'hello from second client'; document.querySelector('#postRoomBtn').click()");
        await guestWait("document.querySelector('#roomMessages [data-status=saved]')?.textContent.includes('hello from second client')", "guest encrypted post");
      } finally {
        await guest.client.send("Target.disposeBrowserContext", { browserContextId: guest.browserContextId });
        guest.client.close();
        await send("Page.bringToFront");
      }
      await waitFor("document.querySelector('#roomMessages')?.textContent.includes('hello from second client')", 12_000, "second client polling update");
      await delay(5_500);
      const roomSnapshot = await evaluate(`({
        ids: [...document.querySelectorAll('#roomMessages article')].map((item) => item.dataset.messageId),
        secondCount: (document.querySelector('#roomMessages')?.textContent.match(/hello from second client/g) || []).length,
      })`);
      assert.equal(roomSnapshot.secondCount, 1);
      assert.equal(new Set(roomSnapshot.ids).size, roomSnapshot.ids.length);
      await click("#roomInfoBtn");
      await click("#clearRoomBtn");
      await click("#confirmRoomActionBtn");
      await waitFor("document.querySelector('#roomInfoFeedback')?.textContent.includes('已清空')", 10_000, "room clear");
      assert.equal(await evaluate("document.querySelectorAll('#roomMessages article').length"), 0);
      await click("#closeRoomInfoBtn");
      await click("#roomBackBtn");
    });

    await openTool("json-format");
    await click("#favoriteToolBtn");
    await waitFor("document.querySelector('#favoriteToolBtn')?.textContent === '取消收藏'", 10_000, "favorite save");
    await click("#pinToolBtn");
    await waitFor("document.querySelector('#pinToolBtn')?.textContent === '取消固定'", 10_000, "favorite pin");

    await openTool("random-groups");
    await setFields({ "#randomEntries": "A\nB", "#randomGroups": 2, "#toolConfigName": "matrix config" });
    await click("#saveToolConfigBtn");
    await waitFor("document.querySelector('[data-load-config]')", 10_000, "saved config");
    await setFields({ "#randomGroups": 1 });
    await click("[data-load-config]");
    assert.equal(await evaluate("document.querySelector('#randomGroups').value"), "2");
    await click("[data-delete-config]");
    await waitFor("!document.querySelector('[data-load-config]')", 10_000, "config deletion");

    await click("#closeToolWorkbenchBtn");
    await waitFor("!document.querySelector('#toolsDashboard')?.classList.contains('hidden')", 5_000, "tool dashboard");
    await click("#openWorkflowBtn");
    await waitFor("!document.querySelector('#workflowWorkspace')?.classList.contains('hidden') && document.querySelectorAll('[data-workflow-template]').length === 4", 8_000, "workflow workspace");
    coverWorkflow("open-workspace");

    await click("#createWorkflowBtn");
    await waitFor("window.WYJWorkflows.test.viewMode() === 'editor' && window.WYJWorkflows.test.selectedWorkflow()?.steps.length === 0", 5_000, "blank workflow");
    coverWorkflow("create-workflow");
    await addWorkflowStep("remove-empty-lines");
    await waitFor("window.WYJWorkflows.test.selectedWorkflow()?.steps.length === 1", 5_000, "add workflow step");
    coverWorkflow("add-step");
    await click("#workflowStepList > li:first-child [data-step-duplicate]");
    await waitFor("window.WYJWorkflows.test.selectedWorkflow()?.steps.length === 2", 5_000, "duplicate workflow step");
    coverWorkflow("duplicate-step");
    await click("#workflowStepList > li:nth-child(2) [data-step-enabled]");
    assert.equal((await workflowState()).selected.steps[1].enabled, false);
    coverWorkflow("enable-disable-step");

    const beforeDragIds = (await workflowState()).selected.steps.map((step) => step.id);
    await evaluate(`(() => {
      const source = document.querySelector('#workflowStepList > li:first-child');
      const target = document.querySelector('#workflowStepList > li:nth-child(2)');
      source.dispatchEvent(new Event('dragstart', { bubbles: true }));
      target.dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }));
      source.dispatchEvent(new Event('dragend', { bubbles: true }));
      return true;
    })()`);
    assert.deepEqual((await workflowState()).selected.steps.map((step) => step.id), [...beforeDragIds].reverse());
    coverWorkflow("reorder-drag");
    await click("#workflowStepList > li:nth-child(2) [data-step-up]");
    assert.deepEqual((await workflowState()).selected.steps.map((step) => step.id), beforeDragIds);
    coverWorkflow("reorder-buttons");
    await click("#workflowStepList > li:nth-child(2) [data-step-delete]");
    await waitFor("window.WYJWorkflows.test.selectedWorkflow()?.steps.length === 1", 5_000, "delete workflow step");
    coverWorkflow("delete-step");
    const workflowCountBeforeDelete = (await workflowState()).workflows.length;
    await openWorkflowMoreMenu();
    await click("#deleteWorkflowBtn");
    await waitFor(`window.WYJWorkflows.test.workflows().length === ${workflowCountBeforeDelete - 1}`, 5_000, "delete workflow");
    coverWorkflow("delete-workflow");

    await selectWorkflowTemplate("text-clean");
    coverWorkflow("template-text-clean");
    await setFiles("#workflowFileInput", [samples.workflowText]);
    let workflowResult = await runWorkflow();
    assert.equal(workflowResult.runState, "已完成");
    assert.equal(workflowResult.output, "alpha\nbeta");
    assert.deepEqual(workflowResult.statuses.map((item) => item.status), ["success", "success", "success", "success"]);
    coverWorkflow("run-statuses");
    const textWorkflowDownload = preserveDownload(await verifyDownload("#downloadWorkflowResultBtn"), "workflow-text-clean");
    artifactManifest.workflows.text_clean = { path: textWorkflowDownload, expected_text: "alpha\nbeta" };
    coverWorkflow("download-result");

    await setFields({ "#workflowNameInput": "Matrix 文本工作流" });
    coverWorkflow("rename-workflow");
    await click("#saveWorkflowBtn");
    await waitFor("document.querySelector('#workflowSaveState')?.textContent === '已保存到本机并同步到云端'", 10_000, "workflow cloud save");
    const cloudPreferences = await api("/api/tools/preferences", null, member.session);
    const cloudWorkflow = cloudPreferences.configs.find((item) => item.tool_id === "workflow" && item.name === "Matrix 文本工作流");
    assert.ok(cloudWorkflow, "saved workflow is absent from cloud preferences");
    assert.equal(cloudWorkflow.config.name, "Matrix 文本工作流");
    coverWorkflow("save-cloud");

    await openWorkflowMoreMenu();
    const workflowExport = preserveDownload(await verifyDownload("#exportWorkflowBtn"), "workflow-export");
    const exportedWorkflow = JSON.parse(fs.readFileSync(workflowExport, "utf8"));
    assert.equal(exportedWorkflow.schema_version, 1);
    assert.equal(exportedWorkflow.name, "Matrix 文本工作流");
    const workflowCountBeforeImport = (await workflowState()).workflows.length;
    await setFiles("#workflowImportInput", [workflowExport]);
    await waitFor(`window.WYJWorkflows.test.workflows().length === ${workflowCountBeforeImport + 1}`, 5_000, "workflow import");
    assert.match((await workflowState()).selected.name, /导入副本/);
    coverWorkflow("import-export");
    const workflowCountBeforeDuplicate = (await workflowState()).workflows.length;
    await openWorkflowMoreMenu();
    await click("#duplicateWorkflowBtn");
    await waitFor(`window.WYJWorkflows.test.workflows().length === ${workflowCountBeforeDuplicate + 1}`, 5_000, "duplicate workflow");
    const duplicatedWorkflow = (await workflowState()).selected;
    assert.match(duplicatedWorkflow.name, /副本/);
    assert.notEqual(duplicatedWorkflow.id, exportedWorkflow.id);
    assert.equal(new Set(duplicatedWorkflow.steps.map((step) => step.id)).size, duplicatedWorkflow.steps.length);
    coverWorkflow("duplicate-workflow");

    await selectWorkflowTemplate("csv-roundtrip");
    coverWorkflow("template-csv-roundtrip");
    await setFiles("#workflowFileInput", [samples.csv]);
    workflowResult = await runWorkflow();
    assert.equal(workflowResult.runState, "已完成");
    assert.equal(workflowResult.output, "name,age\nAlice,18\nBob,20");
    const csvWorkflowDownload = preserveDownload(await verifyDownload("#downloadWorkflowResultBtn"), "workflow-csv-roundtrip");
    artifactManifest.workflows.csv_roundtrip = {
      path: csvWorkflowDownload,
      expected_rows: [["name", "age"], ["Alice", "18"], ["Bob", "20"]],
    };

    await ensureWorkflowListView();
    await click("#createWorkflowBtn");
    await waitFor("window.WYJWorkflows.test.viewMode() === 'editor' && window.WYJWorkflows.test.selectedWorkflow()?.steps.length === 0", 5_000, "blank workflow for split");
    await addWorkflowStep("text-encoding");
    await addWorkflowStep("text-split");
    await setWorkflowStepConfig("text-split", "lines", 2);
    await setFiles("#workflowFileInput", [samples.text]);
    workflowResult = await runWorkflow();
    assert.equal(workflowResult.runState, "已完成");
    const splitWorkflowDownload = preserveDownload(await verifyDownload("#downloadWorkflowResultBtn"), "workflow-text-split");
    artifactManifest.workflows.text_split = {
      path: splitWorkflowDownload,
      expected_members: {
        "part-001.txt": "first line\nsecond line",
        "part-002.txt": "third line",
      },
    };

    await selectWorkflowTemplate("image-publish");
    coverWorkflow("template-image-publish");
    await setWorkflowStepConfig("image-resize", "width", 96);
    await setWorkflowStepConfig("image-resize", "height", 64);
    await setWorkflowStepConfig("image-format", "format", "image/webp");
    await setWorkflowStepConfig("image-format", "quality", 0.9);
    await setWorkflowStepConfig("text-watermark", "text", "QA");
    await setWorkflowStepConfig("text-watermark", "color", "#ff0000");
    coverWorkflow("configure-steps");
    await setFiles("#workflowFileInput", [samples.png]);
    workflowResult = await runWorkflow(60_000);
    assert.equal(workflowResult.runState, "已完成");
    assert.equal(workflowResult.statuses.filter((item) => item.status === "success").length, 4);
    assert.equal(await evaluate("document.querySelectorAll('#workflowResultPreview img').length"), 1);
    const publishDownload = preserveDownload(await verifyDownload("#downloadWorkflowResultBtn"), "workflow-image-publish");
    artifactManifest.workflows.image_publish = {
      path: publishDownload,
      format: "WEBP",
      size: [96, 64],
      watermark_color: "#ff0000",
    };

    await selectWorkflowTemplate("image-batch");
    coverWorkflow("template-image-batch");
    await setWorkflowStepConfig("image-resize", "width", 64);
    await setWorkflowStepConfig("image-resize", "height", 64);
    await setWorkflowStepConfig("image-format", "format", "image/webp");
    await setWorkflowStepConfig("image-format", "quality", 0.9);
    await ensureWorkflowRunnerOpen();
    await setFields({ "#workflowBatchToggle": true });
    await setFiles("#workflowFileInput", [samples.png, samples.png2]);
    workflowResult = await runWorkflow(120_000);
    assert.equal(workflowResult.runState, "已完成");
    assert.equal(workflowResult.items.length, 2);
    assert.ok(workflowResult.items.every((item) => item.status === "success"));
    const batchDownload = preserveDownload(await verifyDownload("#downloadWorkflowResultBtn"), "workflow-image-batch");
    artifactManifest.workflows.image_batch = {
      path: batchDownload,
      expected_count: 2,
      format: "WEBP",
      size: [64, 64],
    };
    coverWorkflow("batch-run");

    await setFiles("#workflowFileInput", [samples.png, samples.brokenPng]);
    workflowResult = await runWorkflow(120_000);
    assert.equal(workflowResult.runState, "已完成");
    assert.equal(workflowResult.items.filter((item) => item.status === "success").length, 1);
    assert.equal(workflowResult.items.filter((item) => item.status === "failed").length, 1);
    const isolatedBatchDownload = preserveDownload(await verifyDownload("#downloadWorkflowResultBtn"), "workflow-image-batch-isolated");
    artifactManifest.workflows.image_batch_isolated = {
      path: isolatedBatchDownload,
      expected_count: 1,
      format: "WEBP",
      size: [64, 64],
    };
    coverWorkflow("batch-isolated-failure");

    await setFiles("#workflowFileInput", samples.cancelImages);
    await click("#runWorkflowBtn");
    await waitFor("window.WYJWorkflows.test.isRunning() && !document.querySelector('#cancelWorkflowBtn')?.disabled", 5_000, "cancellable workflow");
    await click("#cancelWorkflowBtn");
    await waitFor("document.querySelector('#workflowRunState')?.textContent === '已取消' && !window.WYJWorkflows.test.isRunning()", 20_000, "workflow cancellation");
    assert.ok((await workflowState()).statuses.some((item) => item.status === "cancelled"));
    coverWorkflow("cancel-run");

    await selectWorkflowTemplate("text-clean");
    const workflowRouteBeforeRecovery = await evaluate("location.pathname");
    await send("Network.enable");
    await send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0, connectionType: "none" });
    try {
      await evaluate("window.WYJTools.show('/tools/workflows', { offline: true })");
      await waitFor("document.querySelector('#workflowAccessBadge')?.textContent === '离线本地运行'", 5_000, "offline workflow entitlement cache");
      await setFiles("#workflowFileInput", [samples.workflowText]);
      workflowResult = await runWorkflow();
      assert.equal(workflowResult.output, "alpha\nbeta");
      coverWorkflow("offline-local-run");
    } finally {
      await send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1, connectionType: "wifi" });
    }

    // Reconnection renews authoritative UI policy. Pending intentionally hides
    // the main canvas; it is not a measured zero-size workflow. Wait on actual
    // policy and visibility, keeping every geometry/contrast/action assertion.
    await waitFor("['enabled','disabled','error'].includes(document.documentElement.dataset.interfacePolicy) && document.querySelector('#workflowWorkspace').checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) && document.querySelector('#runWorkflowBtn').checkVisibility()", 15_000, "workflow visible after authoritative reconnect decision");
    assert.equal(await evaluate("location.pathname"), workflowRouteBeforeRecovery, "network recovery replaced the workflow route");

    for (const [width, height] of [[1366, 768], [1920, 1080], [390, 844]]) {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: width === 390 ? 2 : 1, mobile: width === 390 });
      if (width === 390) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
      const layout = await evaluate(`(() => {
        const workspace = document.querySelector('#workflowWorkspace').getBoundingClientRect();
        const runButton = document.querySelector('#runWorkflowBtn').getBoundingClientRect();
        return {
          viewport: innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          bodyWidth: document.body.scrollWidth,
          workspaceLeft: workspace.left,
          workspaceRight: workspace.right,
          runButtonHeight: runButton.height,
        };
      })()`);
      assert.ok(layout.documentWidth <= layout.viewport + 1, JSON.stringify(layout));
      assert.ok(layout.bodyWidth <= layout.viewport + 1, JSON.stringify(layout));
      assert.ok(layout.workspaceLeft >= 0 && layout.workspaceRight <= layout.viewport + 1, JSON.stringify(layout));
      assert.ok(layout.runButtonHeight >= 44, JSON.stringify(layout));
      assert.deepEqual(await auditVisibleTextContrast("#workflowWorkspace"), [], `workflow ${width}px contrast violations`);
      const screenshot = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
      fs.writeFileSync(path.join(TEST_ROOT, `workflow-${width}-${RUN_ID}.png`), Buffer.from(screenshot.data, "base64"));
    }
    coverWorkflow("responsive-1366");
    coverWorkflow("responsive-1920");
    coverWorkflow("responsive-390");
    await send("Emulation.clearDeviceMetricsOverride");
    await send("Emulation.setTouchEmulationEnabled", { enabled: false });
    await ensureWorkflowListView();
    await click("#closeWorkflowBtn");
    await waitFor("!document.querySelector('#toolsDashboard')?.classList.contains('hidden')", 5_000, "tool dashboard after workflows");

    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    const mobileDashboard = await evaluate(`(() => {
      const search = document.querySelector('#toolSearchInput').getBoundingClientRect();
      const firstCard = document.querySelector('#toolCatalog button, #toolCatalog .tool-card')?.getBoundingClientRect();
      return {
        viewport: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        bodyWidth: document.body.scrollWidth,
        searchHeight: search.height,
        firstCardRight: firstCard?.right || 0,
      };
    })()`);
    assert.ok(mobileDashboard.documentWidth <= mobileDashboard.viewport + 1, JSON.stringify(mobileDashboard));
    assert.ok(mobileDashboard.bodyWidth <= mobileDashboard.viewport + 1, JSON.stringify(mobileDashboard));
    assert.ok(mobileDashboard.searchHeight >= 44, JSON.stringify(mobileDashboard));
    assert.ok(mobileDashboard.firstCardRight <= mobileDashboard.viewport + 1, JSON.stringify(mobileDashboard));
    assert.deepEqual(await auditVisibleTextContrast("#toolsPanel"), [], "tool dashboard has WCAG AA contrast violations");
    const mobileDashboardShot = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
    fs.writeFileSync(path.join(TEST_ROOT, `tools-dashboard-390-${RUN_ID}.png`), Buffer.from(mobileDashboardShot.data, "base64"));

    await openTool("image-compress");
    await evaluate("document.querySelector('#toolWorkbench').scrollIntoView({ block: 'start', behavior: 'auto' })");
    await waitFor("Number(getComputedStyle(document.querySelector('#toolWorkbench')).opacity) >= 0.99", 3_000, "tool workbench reveal settled");
    const mobileWorkbench = await evaluate(`(() => {
      const workbench = document.querySelector('#toolWorkbench').getBoundingClientRect();
      const runButton = document.querySelector('#runImageToolBtn').getBoundingClientRect();
      return {
        viewport: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        bodyWidth: document.body.scrollWidth,
        workbenchLeft: workbench.left,
        workbenchRight: workbench.right,
        runButtonHeight: runButton.height,
      };
    })()`);
    assert.ok(mobileWorkbench.documentWidth <= mobileWorkbench.viewport + 1, JSON.stringify(mobileWorkbench));
    assert.ok(mobileWorkbench.bodyWidth <= mobileWorkbench.viewport + 1, JSON.stringify(mobileWorkbench));
    assert.ok(mobileWorkbench.workbenchLeft >= 0 && mobileWorkbench.workbenchRight <= mobileWorkbench.viewport + 1, JSON.stringify(mobileWorkbench));
    assert.ok(mobileWorkbench.runButtonHeight >= 44, JSON.stringify(mobileWorkbench));
    assert.deepEqual(await auditVisibleTextContrast("#toolWorkbench"), [], "tool workbench has WCAG AA contrast violations");
    const mobileWorkbenchShot = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
    fs.writeFileSync(path.join(TEST_ROOT, `tools-workbench-390-${RUN_ID}.png`), Buffer.from(mobileWorkbenchShot.data, "base64"));
    await send("Emulation.clearDeviceMetricsOverride");
    await send("Emulation.setTouchEmulationEnabled", { enabled: false });

    fs.writeFileSync(ARTIFACT_MANIFEST_PATH, JSON.stringify(artifactManifest, null, 2));
    const failures = results.filter((result) => result.status === "failed");
    assert.deepEqual(failures, [], `tool browser failures: ${JSON.stringify(failures)}`);
    assert.ok(downloadRetryCount <= 3, `browser download subsystem needed ${downloadRetryCount} retries`);
    const python = process.env.WYJ_TEST_PYTHON || (process.platform === "win32" ? "python" : "python3");
    const verifier = spawnSync(python, [path.join(ROOT, "qa", "verify_tool_artifacts.py"), ARTIFACT_MANIFEST_PATH], {
      cwd: ROOT,
      encoding: "utf8",
      env: process.env,
      timeout: 120_000,
    });
    if (verifier.stdout) process.stdout.write(verifier.stdout);
    if (verifier.stderr) process.stderr.write(verifier.stderr);
    assert.equal(verifier.status, 0, `independent artifact verifier failed (${verifier.error?.message || verifier.signal || verifier.status})`);

    const testedIds = new Set(results.map((result) => result.id));
    assert.deepEqual([...testedIds].sort(), catalog.map((tool) => tool.id).sort(), "not every catalog tool was exercised");
    assert.deepEqual(
      [...coveredToolModes].sort(),
      [...REQUIRED_TOOL_MODES].sort(),
      `not every declared tool mode was exercised; failures=${JSON.stringify(failures)}`,
    );
    assert.deepEqual(
      [...coveredWorkflowFlows].sort(),
      [...REQUIRED_WORKFLOW_FLOWS].sort(),
      "not every declared workflow flow was exercised",
    );
    assert.deepEqual(
      [...coveredWorkflowCapabilities].sort(),
      [...REQUIRED_WORKFLOW_CAPABILITIES].sort(),
      "not every registered workflow capability completed in the browser",
    );
    const summary = Object.fromEntries(["text", "file", "image", "random", "temporary"].map((category) => {
      const categoryResults = results.filter((result) => result.category === category);
      return [category, { total: categoryResults.length, passed: categoryResults.filter((result) => result.status === "passed").length }];
    }));

    console.log(JSON.stringify({
      account: member.account.username,
      catalog: catalog.length,
      summary,
      failures,
      runtimeErrors,
      toolPreferenceRequests: apiRequestCounts.get("/api/tools/preferences") || 0,
      maxRecentInFlight,
      downloads: fs.readdirSync(DOWNLOAD_ROOT).filter((name) => !name.endsWith(".crdownload")).length,
      downloadRetries: downloadRetryCount,
      auditedModes: coveredToolModes.size,
      auditedWorkflowFlows: coveredWorkflowFlows.size,
      auditedWorkflowCapabilities: coveredWorkflowCapabilities.size,
      autoAnsweredDialogs: jsDialogs.length,
    }, null, 2));

    const expectedNotFoundPaths = new Set(["/api/changelog", "/api/share/text/read"]);
    const unexpectedHttpErrors = networkHttpErrors.filter((item) => {
      const pathname = new URL(item.url).pathname;
      return !(item.status === 404 && expectedNotFoundPaths.has(pathname));
    });
    assert.deepEqual(failures, [], "tool matrix failures");
    assert.deepEqual(runtimeErrors, [], "browser runtime errors");
    assert.ok(
      (apiRequestCounts.get("/api/tools/preferences") || 0) <= 20,
      `tool preference requests were not coalesced: ${apiRequestCounts.get("/api/tools/preferences") || 0}`,
    );
    assert.ok(maxRecentInFlight <= 1, `recent-tool sync was concurrent: ${maxRecentInFlight}`);
    assert.deepEqual(unexpectedHttpErrors, [], `unexpected browser HTTP errors: ${JSON.stringify(networkHttpErrors)}`);
  } finally {
    await client.send("Target.closeTarget", { targetId }).catch(() => {});
    await client.send("Target.disposeBrowserContext", { browserContextId }).catch(() => {});
    client.close();
  }
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
