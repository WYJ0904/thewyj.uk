import assert from "node:assert/strict";

class MemoryStorage {
  constructor(entries = {}) {
    this.values = new Map(Object.entries(entries));
  }

  getItem(key) {
    return this.values.has(key) ? this.values.get(key) : null;
  }

  setItem(key, value) {
    this.values.set(key, String(value));
  }

  removeItem(key) {
    this.values.delete(key);
  }
}

globalThis.window = globalThis;
globalThis.location = { pathname: "/" };
globalThis.history = {
  calls: [],
  pushState(_state, _title, path) {
    this.calls.push(["push", path]);
    location.pathname = path;
  },
  replaceState(_state, _title, path) {
    this.calls.push(["replace", path]);
    location.pathname = path;
  },
};
globalThis.localStorage = new MemoryStorage({ vocabSession: "legacy-local" });
globalThis.sessionStorage = new MemoryStorage({ vocabSession: "legacy-session" });

const { APP_ROUTE_MANIFEST, createRouter, createNativeNavigation, nativeAppRoute } = await import("../js/core/router.js");
const {
  ACCOUNT_CACHE_KEY,
  ACCOUNT_SESSION_KEY,
  NATIVE_ACCOUNT_SESSION,
  accountSessionHeaders,
  clearAccountSessionStorage,
  isThewyjAndroidApp,
  persistAccountSession,
  pauseCookieSessionRestore,
  readCookieAccountSession,
  requestNativeLogout,
  requestNativeSessionRefresh,
  restoreAccountSession,
  restoreDurableAccountSession,
} = await import("../js/core/session.js");
const { getSafeStorage, hasStorageWriteFailure, loadJson, safeStorageSet, storageWriteFailure } = await import("../js/core/storage.js");
const { createApiClient, isCanonicalSessionFailure } = await import("../js/core/api.js");
const { mergeChangelogEntries, createChangelogSelection } = await import("../js/core/changelog.js");

assert(APP_ROUTE_MANIFEST.includes("/tools/:tool_id"));
const visited = [];
const router = createRouter({ onRouteChange: (path) => visited.push(path) });
router.pushRoute("/select");
router.pushRoute("/select");
router.pushRoute("/login", true);
assert.deepEqual(history.calls, [["push", "/select"], ["replace", "/login"]]);
assert.deepEqual(visited, ["/select", "/login"]);

for (const path of ["/finance", "/tools/json", "/language/japanese", "/share/file/abc_123", "/account?from=native"]) {
  assert.equal(nativeAppRoute(path, "https://thewyj.uk"), path);
}
for (const path of ["//evil.example/finance", "/api/me", "/app.js", "/unknown", "javascript:alert(1)", "/\\evil.example/finance"]) {
  assert.equal(nativeAppRoute(path, "https://thewyj.uk"), null);
}
const nativeVisited = [], nativeRendered = [];
let releaseRoute;
const blockedRoute = new Promise(resolve => { releaseRoute = resolve; });
const native = createNativeNavigation({
  origin: "https://thewyj.uk",
  pushRoute: path => nativeVisited.push(path),
  renderRoute: async () => { nativeRendered.push(nativeVisited.at(-1)); if (nativeRendered.length === 1) await blockedRoute; },
});
const firstNavigation = native.navigate("/language");
await Promise.resolve();
native.navigate("/tools");
const lastNavigation = native.navigate("/finance");
releaseRoute();
await Promise.all([firstNavigation, lastNavigation]);
// Rapids taps may coalesce intermediate destinations, but the last tap must
// always be applied and a slow first page must never hold it back.
assert.deepEqual(nativeVisited, ["/language", "/finance"], "rapid taps coalesce to the final route");
assert.deepEqual(nativeRendered, ["/language", "/finance"], "hydration follows the applied routes without blocking");
assert.equal(nativeVisited.at(-1), "/finance", "the last tap is always the route that wins");
assert.equal(await native.navigate("/api/me"), false);
assert.equal(nativeVisited.length, 2, "native routing cannot call an auth/API endpoint");

let renderFinished = false;
let releasePendingRender;
const pendingRender = new Promise(resolve => { releasePendingRender = resolve; });
const immediateVisited = [];
const immediate = createNativeNavigation({
  origin: "https://thewyj.uk",
  pushRoute: path => immediateVisited.push(path),
  renderRoute: async () => { await pendingRender; renderFinished = true; },
});
await immediate.navigate("/finance");
assert.deepEqual(immediateVisited, ["/finance"], "the tap applies its route without waiting for data");
assert.equal(renderFinished, false, "navigate() must not wait for the page data to load");
releasePendingRender();
await new Promise(resolve => setTimeout(resolve, 0));
assert.equal(renderFinished, true, "background hydration still completes after the tap");

assert.equal(restoreAccountSession(), "legacy-session");
assert.equal(localStorage.getItem(ACCOUNT_SESSION_KEY), "legacy-session");
assert.equal(localStorage.getItem("vocabSession"), null);
assert.equal(sessionStorage.getItem("vocabSession"), null);
assert.equal(persistAccountSession("new-session"), true);
pauseCookieSessionRestore();
clearAccountSessionStorage();
assert.equal(await readCookieAccountSession(), "", "failed logout cannot rehydrate from the persistent cookie");
assert.equal(persistAccountSession("new-session"), true);
localStorage.setItem(ACCOUNT_CACHE_KEY, "cached-account");
clearAccountSessionStorage();
assert.equal(localStorage.getItem(ACCOUNT_SESSION_KEY), null);
assert.equal(localStorage.getItem(ACCOUNT_CACHE_KEY), null);

// Durable IndexedDB backup & WebView-safe timeout recovery tests
{
  const idbStores = new Map();
  globalThis.indexedDB = {
    open(name) {
      const req = { result: null, onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null };
      queueMicrotask(() => {
        let store = idbStores.get(name);
        const created = !store;
        if (!store) { store = new Map(); idbStores.set(name, store); }
        const db = {
          objectStoreNames: { contains: (s) => s === "sessions" },
          createObjectStore: () => {},
          close: () => {},
          transaction: () => {
            const tx = { oncomplete: null, onerror: null, onabort: null };
            const objStore = {
              get(k) {
                const r = { result: store.get(k), onsuccess: null, onerror: null };
                queueMicrotask(() => { r.onsuccess?.(); tx.oncomplete?.(); });
                return r;
              },
              put(v, k) {
                store.set(k, v);
                queueMicrotask(() => { tx.oncomplete?.(); });
              },
              delete(k) {
                store.delete(k);
                queueMicrotask(() => { tx.oncomplete?.(); });
              },
            };
            return { ...tx, objectStore: () => objStore, set oncomplete(fn) { tx.oncomplete = fn; }, set onerror(fn) { tx.onerror = fn; }, set onabort(fn) { tx.onabort = fn; } };
          },
        };
        req.result = db;
        if (created) req.onupgradeneeded?.();
        req.onsuccess?.();
      });
      return req;
    },
  };
  assert.equal(persistAccountSession("durable-token-123"), true);
  await new Promise((r) => setTimeout(r, 20));
  localStorage.removeItem(ACCOUNT_SESSION_KEY);
  assert.equal(restoreAccountSession(), "");
  assert.equal(await restoreDurableAccountSession(), "durable-token-123");
  assert.equal(localStorage.getItem(ACCOUNT_SESSION_KEY), "durable-token-123");

  pauseCookieSessionRestore();
  clearAccountSessionStorage();
  await new Promise((r) => setTimeout(r, 20));
  localStorage.removeItem("wyjCookieRestorePaused");
  assert.equal(await restoreDurableAccountSession(), "", "paused logout in IndexedDB prevents restore even if localStorage was wiped");
  assert.equal(await readCookieAccountSession({ timeoutMs: 2000 }), "", "paused logout in IndexedDB blocks cookie restore");

  assert.equal(persistAccountSession("durable-token-456"), true);
  await new Promise((r) => setTimeout(r, 20));
  clearAccountSessionStorage();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(await restoreDurableAccountSession(), "");
  delete globalThis.indexedDB;
}

assert.deepEqual(loadJson("missing", { ok: true }, new MemoryStorage()), { ok: true });
const storage = new MemoryStorage();
assert.equal(safeStorageSet(storage, "answer", 42), true);
assert.equal(storage.getItem("answer"), "42");
let durableWrites = 0;
const durable = new MemoryStorage();
const durableSet = durable.setItem.bind(durable);
durable.setItem = (key, value) => { durableWrites++; durableSet(key, value); };
assert.equal(safeStorageSet(durable, "progress", "42"), true);
assert.equal(safeStorageSet(durable, "progress", "42"), true);
assert.equal(durableWrites, 1, "equal readable durable values avoid a second write");
let retryWrites = 0;
const transient = new MemoryStorage();
transient.__wyjPersistent = false;
transient.setItem("progress", "42");
transient.setItem = () => { retryWrites++; };
assert.equal(safeStorageSet(transient, "progress", "42"), false);
assert.equal(retryWrites, 1, "an equal in-memory value cannot suppress a persistence retry");
const retryNative = new MemoryStorage();
let retryAllowed = false, nativeAttempts = 0;
const retryNativeSet = retryNative.setItem.bind(retryNative);
retryNative.setItem = (key, value) => {
  nativeAttempts++;
  if (!retryAllowed) throw new DOMException("blocked", "SecurityError");
  retryNativeSet(key, value);
};
globalThis.p5RetryStorage = retryNative;
const retryFacade = getSafeStorage("p5RetryStorage");
assert.equal(safeStorageSet(retryFacade, "progress", "42"), false);
retryAllowed = true;
safeStorageSet(retryFacade, "progress", "42");
assert.equal(nativeAttempts, 2);
assert.equal(retryNative.getItem("progress"), "42", "a failed durable write is retried with the preserved value");
delete globalThis.p5RetryStorage;
Object.defineProperty(globalThis, "blockedStorage", {
  configurable: true,
  get() { throw new DOMException("blocked", "SecurityError"); },
});
const blockedStorage = getSafeStorage("blockedStorage");
assert.equal(safeStorageSet(blockedStorage, "session", "in-memory-only"), false);
assert.equal(blockedStorage.getItem("session"), "in-memory-only");
delete globalThis.blockedStorage;
const failingStorage = new MemoryStorage();
failingStorage.setItem = () => { throw new DOMException("blocked", "SecurityError"); };
assert.equal(safeStorageSet(failingStorage, "session", "secret-value"), false);
assert.equal(hasStorageWriteFailure(), true);
assert.deepEqual(storageWriteFailure(), { code: "storage_write_failed", key: "session", name: "SecurityError" });

sessionStorage.setItem("vocabSession", "legacy-preserved");
const originalSetItem = localStorage.setItem.bind(localStorage);
localStorage.setItem = () => { throw new DOMException("blocked", "SecurityError"); };
assert.equal(restoreAccountSession(), "legacy-preserved");
assert.equal(sessionStorage.getItem("vocabSession"), "legacy-preserved");
localStorage.setItem = originalSetItem;

Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: { userAgent: "Mozilla/5.0 Android/36 thewyj-android/1.0.0" },
});
localStorage.setItem(ACCOUNT_SESSION_KEY, "must-not-remain-in-web-storage");
localStorage.setItem("vocabSession", "legacy-must-not-remain");
sessionStorage.setItem("vocabSession", "legacy-session-must-not-remain");
assert.equal(isThewyjAndroidApp(), true);
assert.equal(restoreAccountSession(), NATIVE_ACCOUNT_SESSION);
assert.equal(localStorage.getItem(ACCOUNT_SESSION_KEY), null);
assert.equal(localStorage.getItem("vocabSession"), null);
assert.equal(sessionStorage.getItem("vocabSession"), null);
assert.deepEqual(accountSessionHeaders(NATIVE_ACCOUNT_SESSION), {});
assert.equal(persistAccountSession("never-persist-native-token"), true);
assert.equal(localStorage.getItem(ACCOUNT_SESSION_KEY), null);
assert.equal(requestNativeSessionRefresh("canonical_session_invalid"), true);
assert.equal(location.href, "thewyj://session/refresh?reason=canonical_session_invalid");
assert.equal(requestNativeLogout(), true);
assert.equal(location.href, "thewyj://session/logout");
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: { userAgent: "Mozilla/5.0 Chrome/140 Safari/537.36" },
});

assert.equal(isCanonicalSessionFailure({ code: "canonical_session_invalid" }), true);
assert.equal(isCanonicalSessionFailure({ code: "authentication_required" }), true);
assert.equal(isCanonicalSessionFailure({ code: "dependency_auth_failed" }), false);

const cloudEntry = {
  version: "2026.08.20",
  build: "cloud-older",
  date: "2026-08-20",
  title: "云端旧版本",
  features: [],
  improvements: [],
  fixes: [],
  security: [],
};
const staticEntry = {
  version: "2026.08.23",
  build: "task14-current",
  date: "2026-08-23",
  title: "当前静态版本",
  features: ["Task 14"],
  improvements: [],
  fixes: [],
  security: [],
};
const mergedEntries = mergeChangelogEntries(
  [cloudEntry, { ...cloudEntry, title: "重复项不应覆盖" }],
  [staticEntry],
);
assert.deepEqual(mergedEntries.map((entry) => entry.build), ["task14-current", "cloud-older"]);
assert.equal(mergedEntries[1].title, "云端旧版本");
assert(Object.isFrozen(mergedEntries));

const releaseSelection = createChangelogSelection();
assert.equal(releaseSelection.current(mergedEntries), null, "Fresh entry defaults to latest, not a previous session version");
assert.equal(releaseSelection.choose("cloud-older", mergedEntries), true);
assert.equal(releaseSelection.current(mergedEntries), "cloud-older", "Explicit older release survives same-document navigation");
assert.equal(releaseSelection.choose("stale-unknown-build", mergedEntries), false);
assert.equal(releaseSelection.current(mergedEntries), "cloud-older");
assert.equal(releaseSelection.current([mergedEntries[0]]), null, "Removed selections fall back to latest");
releaseSelection.choose("cloud-older", mergedEntries);
releaseSelection.clear();
assert.equal(releaseSelection.current(mergedEntries), null, "An explicit latest-release action overrides an older selection");
assert.equal(createChangelogSelection().current(mergedEntries), null);
const numericOrder = mergeChangelogEntries([
  { ...staticEntry, build: "patch9", version: "1.3.9" },
  { ...staticEntry, build: "patch10", version: "1.3.10" },
  { ...staticEntry, build: "previous-day-larger-version", version: "2026.10.09.9", date: "2026-08-22" },
]);
assert.deepEqual(numericOrder.map((entry) => entry.build), ["patch10", "patch9", "previous-day-larger-version"]);
assert.equal(mergeChangelogEntries([staticEntry], [{ ...staticEntry, title: "stale cache content" }])[0].title, staticEntry.title);

const calls = [];
let sessionExpired = 0;
let membershipPrompted = 0;
globalThis.fetch = async (path, options) => {
  calls.push({ path, options });
  if (path === "/api/private") {
    return { ok: true, status: 200, json: async () => ({ account: { id: "u1" } }) };
  }
  if (path === "/api/membership") {
    return { ok: false, status: 403, json: async () => ({ error: "membership", code: "membership_required" }) };
  }
  if (path === "/api/business-401") {
    return { ok: false, status: 401, json: async () => ({ error: "dependency", code: "dependency_auth_failed" }) };
  }
  return {
    ok: false,
    status: 401,
    json: async () => ({ error: "expired", code: "canonical_session_invalid" }),
  };
};

const client = createApiClient({
  getSession: () => "session-token",
  backendErrorMessage: () => "network unavailable",
  markBackendReachable: () => {},
  markGetReachable: () => {},
  markNetworkFailure: () => {},
  handleSessionExpired: () => { sessionExpired += 1; },
  handleMembershipRequired: () => { membershipPrompted += 1; },
});

assert.deepEqual(await client.apiGet("/api/private"), { account: { id: "u1" } });
assert.equal(calls[0].options.headers["X-Session-Token"], "session-token");
await assert.rejects(client.api("/api/membership"), (error) => error.code === "membership_required");
assert.equal(membershipPrompted, 1);
await assert.rejects(client.api("/api/business-401"), (error) => error.code === "dependency_auth_failed");
assert.equal(sessionExpired, 0);
await assert.rejects(client.api("/api/expired"), (error) => error.code === "canonical_session_invalid");
assert.equal(sessionExpired, 1);

calls.length = 0;
const nativeClient = createApiClient({
  getSession: () => NATIVE_ACCOUNT_SESSION,
  backendErrorMessage: () => "network unavailable",
  markBackendReachable: () => {},
  markGetReachable: () => {},
  markNetworkFailure: () => {},
  handleSessionExpired: () => {},
  handleMembershipRequired: () => {},
});
await nativeClient.apiGet("/api/private");
assert.equal(Object.hasOwn(calls[0].options.headers, "X-Session-Token"), false);

console.log("Core JS module tests passed (router, storage, session, API).");
