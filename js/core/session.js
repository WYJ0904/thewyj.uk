import { t } from './i18n.js?release=20261219-aeris-task62-fluid-navigation';
import { getSafeStorage, safeStorageSet } from "./storage.js?release=20261219-aeris-task62-fluid-navigation";

export const ACCOUNT_SESSION_KEY = "wyjAccountSession";
export const ACCOUNT_CACHE_KEY = "wyjAccountCache";
export const NATIVE_ACCOUNT_SESSION = "__wyj_native_cookie__";
const LEGACY_SESSION_KEY = "vocabSession";
const COOKIE_CONTEXT_PREFIX = "cookie:";
const COOKIE_CONTEXT_HEADER = "X-Aeris-Session-Context";
const COOKIE_RESTORE_PAUSED_KEY = "wyjCookieRestorePaused";
const SESSION_DB_NAME = "aeris-session-store-v1";
const SESSION_DB_STORE = "sessions";
const SESSION_DB_TIMEOUT_MS = 600;

function openSessionDb() {
  const idb = globalThis.indexedDB;
  if (typeof idb?.open !== "function") return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      if (timer) globalThis.clearTimeout?.(timer);
      resolve(value);
    };
    const timer = typeof globalThis.setTimeout === "function"
      ? globalThis.setTimeout(() => finish(null), SESSION_DB_TIMEOUT_MS)
      : null;
    if (typeof timer?.unref === "function") timer.unref();
    try {
      const request = idb.open(SESSION_DB_NAME, 1);
      request.onupgradeneeded = () => {
        try {
          const db = request.result;
          if (!db.objectStoreNames.contains(SESSION_DB_STORE)) {
            db.createObjectStore(SESSION_DB_STORE);
          }
        } catch (_) {}
      };
      request.onsuccess = () => finish(request.result || null);
      request.onerror = () => finish(null);
      request.onblocked = () => finish(null);
    } catch (_) {
      finish(null);
    }
  });
}

async function readSessionDb(key) {
  const db = await openSessionDb();
  if (!db) return "";
  return await new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      try { db.close(); } catch (_) {}
      resolve(value);
    };
    try {
      const tx = db.transaction(SESSION_DB_STORE, "readonly");
      const req = tx.objectStore(SESSION_DB_STORE).get(String(key));
      req.onsuccess = () => finish(typeof req.result === "string" ? req.result : "");
      req.onerror = () => finish("");
      tx.onabort = () => finish("");
    } catch (_) {
      finish("");
    }
  });
}

async function writeSessionDb(key, value) {
  const db = await openSessionDb();
  if (!db) return false;
  return await new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      try { db.close(); } catch (_) {}
      resolve(ok);
    };
    try {
      const tx = db.transaction(SESSION_DB_STORE, "readwrite");
      tx.objectStore(SESSION_DB_STORE).put(String(value), String(key));
      tx.oncomplete = () => finish(true);
      tx.onerror = () => finish(false);
      tx.onabort = () => finish(false);
    } catch (_) {
      finish(false);
    }
  });
}

async function deleteSessionDb(key) {
  const db = await openSessionDb();
  if (!db) return false;
  return await new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      try { db.close(); } catch (_) {}
      resolve(ok);
    };
    try {
      const tx = db.transaction(SESSION_DB_STORE, "readwrite");
      tx.objectStore(SESSION_DB_STORE).delete(String(key));
      tx.oncomplete = () => finish(true);
      tx.onerror = () => finish(false);
      tx.onabort = () => finish(false);
    } catch (_) {
      finish(false);
    }
  });
}

export function isThewyjAndroidApp() {
  return /(?:^|\s)thewyj-android\/[A-Za-z0-9._+-]+(?:\s|$)/i.test(String(globalThis.navigator?.userAgent || ""));
}

export function accountSessionHeaders(value) {
  const session = String(value || "").trim();
  if (session.startsWith(COOKIE_CONTEXT_PREFIX)) {
    return { [COOKIE_CONTEXT_HEADER]: session.slice(COOKIE_CONTEXT_PREFIX.length) };
  }
  return session && session !== NATIVE_ACCOUNT_SESSION ? { "X-Session-Token": session } : {};
}

const NATIVE_BRIDGE_INTERVAL_MS = 60;
const nativeBridgeQueue = [];
let nativeBridgeTimer = null;
let nativeBridgeLastSentAt = 0;

function clearNativeBridgeQueue() {
  nativeBridgeQueue.length = 0;
  if (nativeBridgeTimer) {
    globalThis.clearTimeout?.(nativeBridgeTimer);
    nativeBridgeTimer = null;
  }
}

function flushNativeBridgeQueue() {
  nativeBridgeTimer = null;
  if (!isThewyjAndroidApp() || nativeBridgeQueue.length === 0) {
    nativeBridgeQueue.length = 0;
    return false;
  }
  const nextUrl = nativeBridgeQueue.shift();
  nativeBridgeLastSentAt = Date.now();
  window.location.href = nextUrl;
  if (nativeBridgeQueue.length > 0 && typeof globalThis.setTimeout === "function") {
    nativeBridgeTimer = globalThis.setTimeout(flushNativeBridgeQueue, NATIVE_BRIDGE_INTERVAL_MS);
    if (typeof nativeBridgeTimer?.unref === "function") nativeBridgeTimer.unref();
  }
  return true;
}

export function queueNativeBridgeNavigation(url, options = {}) {
  if (!isThewyjAndroidApp()) return false;
  const target = String(url || "").trim();
  if (!target.startsWith("thewyj://")) return false;
  if (options.clearPending) {
    clearNativeBridgeQueue();
    nativeBridgeLastSentAt = Date.now();
    window.location.href = target;
    return true;
  }
  const now = Date.now();
  if (nativeBridgeQueue.length === 0 && !nativeBridgeTimer && now - nativeBridgeLastSentAt >= NATIVE_BRIDGE_INTERVAL_MS) {
    nativeBridgeLastSentAt = now;
    window.location.href = target;
    return true;
  }
  const channel = target.slice("thewyj://".length).split(/[/?#]/, 1)[0];
  if (channel && nativeBridgeQueue.length > 0) {
    for (let i = nativeBridgeQueue.length - 1; i >= 0; i -= 1) {
      if (nativeBridgeQueue[i].startsWith(`thewyj://${channel}/`) || nativeBridgeQueue[i] === `thewyj://${channel}`) {
        nativeBridgeQueue.splice(i, 1);
      }
    }
  }
  if (target.startsWith("thewyj://session/")) nativeBridgeQueue.unshift(target);
  else nativeBridgeQueue.push(target);
  if (!nativeBridgeTimer && typeof globalThis.setTimeout === "function") {
    const waitMs = Math.max(0, NATIVE_BRIDGE_INTERVAL_MS - (now - nativeBridgeLastSentAt));
    nativeBridgeTimer = globalThis.setTimeout(flushNativeBridgeQueue, waitMs);
    if (typeof nativeBridgeTimer?.unref === "function") nativeBridgeTimer.unref();
  }
  return true;
}

export function requestNativeSessionRefresh(code = "session_expired") {
  if (!isThewyjAndroidApp()) return false;
  const reason = encodeURIComponent(String(code || "session_expired").slice(0, 80));
  return queueNativeBridgeNavigation(`thewyj://session/refresh?reason=${reason}`);
}

export function requestNativeLogout() {
  if (!isThewyjAndroidApp()) return false;
  return queueNativeBridgeNavigation("thewyj://session/logout", { clearPending: true });
}

export function restoreAccountSession() {
  const local = getSafeStorage("localStorage");
  const session = getSafeStorage("sessionStorage");
  if (isThewyjAndroidApp()) {
    session.removeItem(LEGACY_SESSION_KEY);
    local.removeItem(LEGACY_SESSION_KEY);
    local.removeItem(ACCOUNT_SESSION_KEY);
    return NATIVE_ACCOUNT_SESSION;
  }
  const canonical = local.getItem(ACCOUNT_SESSION_KEY) || "";
  const restored = canonical || session.getItem(LEGACY_SESSION_KEY) || local.getItem(LEGACY_SESSION_KEY) || "";
  if (!restored) return "";
  const migrated = Boolean(canonical) || safeStorageSet(local, ACCOUNT_SESSION_KEY, restored);
  if (migrated) {
    session.removeItem(LEGACY_SESSION_KEY);
    local.removeItem(LEGACY_SESSION_KEY);
  }
  return restored;
}

export async function restoreDurableAccountSession() {
  if (isThewyjAndroidApp()) return NATIVE_ACCOUNT_SESSION;
  const local = getSafeStorage("localStorage");
  const existing = restoreAccountSession();
  if (existing) {
    if (!existing.startsWith(COOKIE_CONTEXT_PREFIX)) void writeSessionDb(ACCOUNT_SESSION_KEY, existing);
    return existing;
  }
  if (local.getItem(COOKIE_RESTORE_PAUSED_KEY) === "1") return "";
  if (await readSessionDb(COOKIE_RESTORE_PAUSED_KEY) === "1") {
    safeStorageSet(local, COOKIE_RESTORE_PAUSED_KEY, "1");
    return "";
  }
  const durable = await readSessionDb(ACCOUNT_SESSION_KEY);
  if (!durable) return "";
  persistAccountSession(durable);
  return durable;
}

export async function readCookieAccountSession(signalOrOptions) {
  const local = getSafeStorage("localStorage");
  if (local.getItem(COOKIE_RESTORE_PAUSED_KEY) === "1") return "";
  if (await readSessionDb(COOKIE_RESTORE_PAUSED_KEY) === "1") {
    safeStorageSet(local, COOKIE_RESTORE_PAUSED_KEY, "1");
    return "";
  }
  const suppliedSignal = signalOrOptions && typeof signalOrOptions === "object" && "aborted" in signalOrOptions
    ? signalOrOptions
    : signalOrOptions?.signal || null;
  const timeoutMs = Number(signalOrOptions?.timeoutMs || 0);
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  let timer = null;
  const onAbort = () => controller?.abort();
  if (controller) {
    if (suppliedSignal?.aborted) controller.abort();
    else suppliedSignal?.addEventListener?.("abort", onAbort, { once: true });
    if (timeoutMs > 0 && typeof globalThis.setTimeout === "function") {
      timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
      if (typeof timer?.unref === "function") timer.unref();
    }
  }
  try {
    const response = await fetch("/api/auth/session", {
      headers: { [COOKIE_CONTEXT_HEADER]: "restore" },
      credentials: "same-origin", cache: "no-store", redirect: "error",
      signal: controller ? controller.signal : suppliedSignal,
    });
    if ([401, 403, 404, 428].includes(response.status)) {
      await Promise.resolve(response.arrayBuffer?.()).catch(() => {});
      return "";
    }
    if (!response.ok) {
      await Promise.resolve(response.body?.cancel?.()).catch(() => {});
      throw new Error(t('feedbackUI.sessionUnavailable'));
    }
    const { account_context: context } = await response.json();
    if (typeof context !== "string" || !/^[a-f0-9]{64}$/u.test(context)) {
      throw new Error(t('feedbackUI.sessionFailed'));
    }
    return COOKIE_CONTEXT_PREFIX + context;
  } finally {
    if (timer) globalThis.clearTimeout?.(timer);
    suppliedSignal?.removeEventListener?.("abort", onAbort);
  }
}

export function pauseCookieSessionRestore() {
  if (!isThewyjAndroidApp()) {
    safeStorageSet(getSafeStorage("localStorage"), COOKIE_RESTORE_PAUSED_KEY, "1");
    void writeSessionDb(COOKIE_RESTORE_PAUSED_KEY, "1");
  }
}

export function persistAccountSession(session) {
  if (isThewyjAndroidApp()) return true;
  const storage = getSafeStorage("localStorage");
  storage.removeItem(COOKIE_RESTORE_PAUSED_KEY);
  void deleteSessionDb(COOKIE_RESTORE_PAUSED_KEY);
  const normalized = String(session || "");
  if (normalized) {
    if (!normalized.startsWith(COOKIE_CONTEXT_PREFIX)) {
      void writeSessionDb(ACCOUNT_SESSION_KEY, normalized);
    } else {
      void readSessionDb(ACCOUNT_SESSION_KEY).then((existing) => {
        if (!existing) return writeSessionDb(ACCOUNT_SESSION_KEY, normalized);
        return false;
      });
    }
  }
  return safeStorageSet(storage, ACCOUNT_SESSION_KEY, session);
}

export function clearAccountSessionStorage() {
  const session = getSafeStorage("sessionStorage");
  const local = getSafeStorage("localStorage");
  session.removeItem(LEGACY_SESSION_KEY);
  local.removeItem(LEGACY_SESSION_KEY);
  local.removeItem(ACCOUNT_SESSION_KEY);
  local.removeItem(ACCOUNT_CACHE_KEY);
  return deleteSessionDb(ACCOUNT_SESSION_KEY);
}

export function subscribeAccountSessionChanges(listener) {
  const local = getSafeStorage("localStorage");
  const handler = (event) => {
    if ((!event.storageArea || event.storageArea === local.__wyjNative) && event.key === ACCOUNT_SESSION_KEY) {
      listener(String(event.newValue || ""));
    }
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}
