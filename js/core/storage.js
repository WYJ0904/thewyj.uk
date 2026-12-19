import { translate } from './locale.js?release=20261219-aeris-task62-fluid-navigation';
import { messages } from './messages.js?release=20261219-aeris-task62-fluid-navigation';
const t = (id, params) => translate(messages, id, params);

let writeFailed = false;
let lastWriteFailure = null;
const storageFacades = new Map();

function recordStorageFailure(key, error) {
  writeFailed = true;
  lastWriteFailure = Object.freeze({
    code: "storage_write_failed",
    key: String(key || "").slice(0, 80),
    name: String(error?.name || "Error").slice(0, 80),
  });
}

function memoryStorage() {
  const values = new Map();
  return {
    get length() { return values.size; },
    key(index) { return [...values.keys()][Number(index)] ?? null; },
    getItem(key) { return values.has(String(key)) ? values.get(String(key)) : null; },
    setItem(key, value) { values.set(String(key), String(value)); },
    removeItem(key) { values.delete(String(key)); },
    clear() { values.clear(); },
  };
}

export function getSafeStorage(name = "localStorage") {
  const storageName = String(name || "localStorage");
  if (storageFacades.has(storageName)) return storageFacades.get(storageName);
  const fallback = memoryStorage();
  let nativeStorage = null;
  let persistent = true;
  try {
    nativeStorage = globalThis[storageName] || null;
    if (!nativeStorage?.getItem || !nativeStorage?.setItem) throw new TypeError("storage_unavailable");
    nativeStorage.getItem("__wyj_storage_probe__");
  } catch (error) {
    persistent = false;
    recordStorageFailure(storageName, error);
  }
  const facade = {
    get __wyjNative() { return nativeStorage; },
    get __wyjPersistent() { return persistent; },
    get length() {
      try { return nativeStorage ? nativeStorage.length : fallback.length; }
      catch (error) { persistent = false; recordStorageFailure(storageName, error); return fallback.length; }
    },
    key(index) {
      try { return nativeStorage ? nativeStorage.key(index) : fallback.key(index); }
      catch (error) { persistent = false; recordStorageFailure(storageName, error); return fallback.key(index); }
    },
    getItem(key) {
      try {
        if (!nativeStorage) return fallback.getItem(key);
        const value = nativeStorage.getItem(key);
        if (value === null) fallback.removeItem(key);
        else fallback.setItem(key, value);
        return value;
      } catch (error) {
        persistent = false;
        recordStorageFailure(key, error);
        return fallback.getItem(key);
      }
    },
    setItem(key, value) {
      fallback.setItem(key, value);
      if (!nativeStorage) return;
      try {
        if (!persistent || nativeStorage.getItem(key) !== String(value)) nativeStorage.setItem(key, value);
        if (nativeStorage.getItem(key) !== String(value)) throw new Error("storage_readback_mismatch");
      } catch (error) {
        persistent = false;
        recordStorageFailure(key, error);
      }
    },
    removeItem(key) {
      fallback.removeItem(key);
      if (!nativeStorage) return;
      try { nativeStorage.removeItem(key); }
      catch (error) { persistent = false; recordStorageFailure(key, error); }
    },
    clear() {
      fallback.clear();
      if (!nativeStorage) return;
      try { nativeStorage.clear(); }
      catch (error) { persistent = false; recordStorageFailure(storageName, error); }
    },
  };
  storageFacades.set(storageName, facade);
  return facade;
}

export function loadJson(key, fallback, storage = null) {
  try {
    const target = storage || getSafeStorage("localStorage");
    return JSON.parse(target.getItem(key) || JSON.stringify(fallback));
  } catch (_) {
    return fallback;
  }
}

export function safeStorageSet(storage, key, value) {
  try {
    if (storage?.__wyjPersistent !== false && storage.getItem(key) === String(value)) return true;
    storage.setItem(key, String(value));
    if (storage.getItem(key) !== String(value)) throw new Error("storage_readback_mismatch");
    if (storage?.__wyjPersistent === false) return false;
    return true;
  } catch (error) {
    recordStorageFailure(key, error);
    return false;
  }
}

export function hasStorageWriteFailure() {
  return writeFailed;
}

export function storageWriteFailure() {
  return lastWriteFailure;
}

export const OFFLINE_DRAFT_PREFIX = "aerisOfflineDrafts:v1:";
export const OFFLINE_OUTBOX_DB = "aeris-offline-outbox-v1";
export const OFFLINE_OUTBOX_FALLBACK_PREFIX = "aerisOfflineOutbox:v1:";

const SENSITIVE_DRAFT_FIELD_RE = /(?:^|_|-)(?:password|passwd|secret|token|cookie|grant|credential|passphrase|authorization)(?:$|_|-)/i;
const MAX_DRAFTS_PER_OWNER = 40;
const MAX_DRAFT_BYTES = 180_000;
const DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const OUTBOX_STORE = "ops";
const MAX_OUTBOX_ITEMS_PER_OWNER = 80;
const MAX_SYNCED_HISTORY = 12;
const SYNCED_RETENTION_MS = 10 * 60 * 1000;
export const MAX_AUTO_RETRY_ATTEMPTS = 8;

export const ALLOWED_OUTBOX_KINDS = Object.freeze({
  feedback_submit: Object.freeze({ path: "/api/feedback", get label() { return t('recoveryUI.feedback'); }, idempotentHeader: true }),
  feedback_vote: Object.freeze({ path: "/api/feedback/vote", get label() { return t('recoveryUI.vote'); }, idempotentHeader: false }),
  message_receipt: Object.freeze({ path: "/api/messages/receipt", get label() { return t('recoveryUI.receipt'); }, idempotentHeader: false }),
  notification_read: Object.freeze({ path: "/api/notifications/read", get label() { return t('recoveryUI.notification'); }, idempotentHeader: false }),
  tool_favorite: Object.freeze({ path: "/api/tools/favorite", get label() { return t('recoveryUI.favorite'); }, idempotentHeader: false }),
  tool_recent: Object.freeze({ path: "/api/tools/recent", get label() { return t('recoveryUI.recent'); }, idempotentHeader: true }),
  tool_history_clear: Object.freeze({ path: "/api/tools/history/clear", get label() { return t('recoveryUI.clear'); }, idempotentHeader: false }),
  tool_config_save: Object.freeze({ path: "/api/tools/config/save", get label() { return t('recoveryUI.save'); }, idempotentHeader: true }),
  tool_config_delete: Object.freeze({ path: "/api/tools/config/delete", get label() { return t('recoveryUI.delete'); }, idempotentHeader: false }),
  clipboard_send: Object.freeze({ path: "/api/clipboard/items", get label() { return t('recoveryUI.clipSend'); }, idempotentHeader: true }),
  clipboard_receipt: Object.freeze({ path: "/api/clipboard/receipts/ack", get label() { return t('recoveryUI.clipReceipt'); }, idempotentHeader: false }),
});

function sanitizeOfflineData(value, depth = 0) {
  if (depth > 8 || value === undefined || typeof value === "function" || typeof value === "symbol") return undefined;
  if (value === null || typeof value === "boolean" || typeof value === "number" || typeof value === "string") return value;
  if (Array.isArray(value)) return value.slice(0, 500).map((item) => sanitizeOfflineData(item, depth + 1)).filter((item) => item !== undefined);
  if (typeof value === "object") {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_DRAFT_FIELD_RE.test(k)) continue;
      const sanitized = sanitizeOfflineData(v, depth + 1);
      if (sanitized !== undefined) clean[k] = sanitized;
    }
    return clean;
  }
  return undefined;
}

function normalizedOwner(ownerId) {
  const clean = String(ownerId || "").trim();
  return clean ? encodeURIComponent(clean).slice(0, 120) : "guest";
}

function generateStableOpId() {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  return `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function createOfflineDraftStore({ storage = null, onChange = () => {} } = {}) {
  const store = () => storage || getSafeStorage("localStorage");
  const keyFor = (ownerId) => `${OFFLINE_DRAFT_PREFIX}${normalizedOwner(ownerId)}`;

  function readMap(ownerId, now = Date.now()) {
    const target = store();
    let parsed = null;
    try {
      parsed = JSON.parse(target.getItem(keyFor(ownerId)) || "null");
    } catch (_) {
      parsed = null;
    }
    if (!parsed || parsed.schema_version !== 1 || !parsed.drafts || typeof parsed.drafts !== "object") {
      return {};
    }
    const clean = {};
    let pruned = false;
    for (const [id, entry] of Object.entries(parsed.drafts)) {
      if (!entry || typeof entry !== "object") { pruned = true; continue; }
      const updatedAt = Number(entry.updated_at || 0);
      const maxAge = Number(entry.ttl_ms || DRAFT_MAX_AGE_MS);
      if (!Number.isFinite(updatedAt) || now - updatedAt > maxAge) {
        pruned = true;
        continue;
      }
      clean[id] = entry;
    }
    if (pruned) writeMap(ownerId, clean, false);
    return clean;
  }

  function writeMap(ownerId, drafts, notify = true) {
    const entries = Object.entries(drafts || {})
      .sort((a, b) => (Number(b[1]?.updated_at || 0) - Number(a[1]?.updated_at || 0)))
      .slice(0, MAX_DRAFTS_PER_OWNER);
    const next = Object.fromEntries(entries);
    const serialized = JSON.stringify({ schema_version: 1, owner_id: String(ownerId || "guest"), drafts: next });
    if (serialized.length > MAX_DRAFT_BYTES) {
      while (entries.length > 1 && JSON.stringify({ schema_version: 1, owner_id: String(ownerId || "guest"), drafts: Object.fromEntries(entries) }).length > MAX_DRAFT_BYTES) {
        entries.pop();
      }
    }
    const ok = safeStorageSet(store(), keyFor(ownerId), JSON.stringify({
      schema_version: 1,
      owner_id: String(ownerId || "guest"),
      drafts: Object.fromEntries(entries),
    }));
    if (notify) onChange(String(ownerId || "guest"));
    return ok;
  }

  return Object.freeze({
    get(ownerId, draftId) {
      const id = String(draftId || "").trim();
      if (!id) return null;
      return readMap(ownerId)[id] || null;
    },
    set(ownerId, draftId, kind, data, options = {}) {
      const id = String(draftId || "").trim();
      if (!id) return false;
      const sanitized = sanitizeOfflineData(data);
      const existing = readMap(ownerId);
      existing[id] = {
        id,
        kind: String(kind || "generic").slice(0, 64),
        label: String(options.label || "").slice(0, 80),
        data: sanitized && typeof sanitized === "object" ? sanitized : { value: sanitized ?? "" },
        updated_at: Date.now(),
        ttl_ms: Number(options.ttlMs || DRAFT_MAX_AGE_MS),
        status: "draft",
      };
      return writeMap(ownerId, existing);
    },
    remove(ownerId, draftId) {
      const id = String(draftId || "").trim();
      if (!id) return false;
      const existing = readMap(ownerId);
      if (!Object.hasOwn(existing, id)) return false;
      delete existing[id];
      return writeMap(ownerId, existing);
    },
    list(ownerId) {
      return Object.values(readMap(ownerId)).sort((a, b) => Number(b.updated_at || 0) - Number(a.updated_at || 0));
    },
    clearOwner(ownerId) {
      store().removeItem(keyFor(ownerId));
      onChange(String(ownerId || "guest"));
    },
  });
}

export function createOfflineOutbox({
  indexedDB = globalThis.indexedDB,
  storage = null,
  locks = globalThis.navigator?.locks,
  channelName = "aeris-offline-outbox-sync",
  onChange = () => {},
} = {}) {
  const localFallback = () => storage || getSafeStorage("localStorage");
  const fallbackKey = (ownerId) => `${OFFLINE_OUTBOX_FALLBACK_PREFIX}${normalizedOwner(ownerId)}`;
  let dbPromise = null;
  let useFallback = false;
  let channel = null;
  const flushingOwners = new Set();

  if (typeof globalThis.BroadcastChannel === "function") {
    try {
      channel = new globalThis.BroadcastChannel(channelName);
      channel.addEventListener("message", (event) => {
        if (event?.data?.owner_id) onChange(String(event.data.owner_id));
      });
    } catch (_) {
      channel = null;
    }
  }

  function notify(ownerId) {
    const clean = String(ownerId || "");
    onChange(clean);
    try { channel?.postMessage?.({ owner_id: clean, at: Date.now() }); } catch (_) {}
  }

  function openDb() {
    if (useFallback || typeof indexedDB?.open !== "function") return Promise.resolve(null);
    if (!dbPromise) {
      dbPromise = new Promise((resolve) => {
        let settled = false;
        const finish = (db) => {
          if (settled) return;
          settled = true;
          resolve(db);
        };
        const timer = typeof globalThis.setTimeout === "function"
          ? globalThis.setTimeout(() => { useFallback = true; finish(null); }, 800)
          : null;
        if (typeof timer?.unref === "function") timer.unref();
        try {
          const req = indexedDB.open(OFFLINE_OUTBOX_DB, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(OUTBOX_STORE)) {
              const store = db.createObjectStore(OUTBOX_STORE, { keyPath: "op_id" });
              store.createIndex("owner_id", "owner_id", { unique: false });
            }
          };
          req.onsuccess = () => {
            if (timer) globalThis.clearTimeout?.(timer);
            const db = req.result;
            db.onversionchange = () => { try { db.close(); } catch (_) {} dbPromise = null; };
            finish(db);
          };
          req.onerror = req.onblocked = () => {
            if (timer) globalThis.clearTimeout?.(timer);
            useFallback = true;
            dbPromise = null;
            finish(null);
          };
        } catch (_) {
          if (timer) globalThis.clearTimeout?.(timer);
          useFallback = true;
          finish(null);
        }
      });
    }
    return dbPromise;
  }

  function readFallback(ownerId) {
    try {
      const parsed = JSON.parse(localFallback().getItem(fallbackKey(ownerId)) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeFallback(ownerId, rows) {
    safeStorageSet(localFallback(), fallbackKey(ownerId), JSON.stringify(rows));
  }

  async function listRaw(ownerId) {
    const cleanOwner = String(ownerId || "").trim();
    if (!cleanOwner) return [];
    const db = await openDb();
    if (!db) return readFallback(cleanOwner);
    const rows = await new Promise((resolve) => {
      try {
        const tx = db.transaction(OUTBOX_STORE, "readonly");
        const req = tx.objectStore(OUTBOX_STORE).index("owner_id").getAll(cleanOwner);
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve(null);
        tx.onabort = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    if (rows === null) {
      useFallback = true;
      return readFallback(cleanOwner);
    }
    const fallbackRows = readFallback(cleanOwner);
    if (fallbackRows.length > 0) {
      for (const item of fallbackRows) {
        if (!rows.some((r) => r.op_id === item.op_id)) rows.push(item);
      }
      localFallback().removeItem(fallbackKey(cleanOwner));
      for (const item of rows) await putRow(item);
    }
    return rows;
  }

  async function putRow(row) {
    const db = await openDb();
    if (!db) {
      const list = readFallback(row.owner_id).filter((item) => item.op_id !== row.op_id);
      list.push(row);
      writeFallback(row.owner_id, list);
      return true;
    }
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction(OUTBOX_STORE, "readwrite");
        tx.objectStore(OUTBOX_STORE).put(row);
        tx.oncomplete = () => resolve(true);
        tx.onerror = tx.onabort = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function deleteRow(ownerId, opId) {
    const db = await openDb();
    if (!db) {
      writeFallback(ownerId, readFallback(ownerId).filter((item) => item.op_id !== opId));
      return true;
    }
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction(OUTBOX_STORE, "readwrite");
        tx.objectStore(OUTBOX_STORE).delete(opId);
        tx.oncomplete = () => resolve(true);
        tx.onerror = tx.onabort = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function withLock(ownerId, fn) {
    const key = `aeris-offline-outbox:${ownerId}`;
    if (typeof locks?.request === "function") {
      return await locks.request(key, fn);
    }
    while (flushingOwners.has(ownerId)) {
      await new Promise((r) => setTimeout(r, 25));
    }
    flushingOwners.add(ownerId);
    try {
      return await fn();
    } finally {
      flushingOwners.delete(ownerId);
    }
  }

  async function pruneOwner(ownerId, now = Date.now()) {
    const rows = await listRaw(ownerId);
    const synced = rows
      .filter((r) => r.state === "synced")
      .sort((a, b) => Number(b.synced_at || b.updated_at || 0) - Number(a.synced_at || a.updated_at || 0));
    const keepIds = new Set(
      synced.filter((r, idx) => idx < MAX_SYNCED_HISTORY && now - Number(r.synced_at || r.updated_at || 0) <= SYNCED_RETENTION_MS).map((r) => r.op_id),
    );
    for (const r of synced) {
      if (!keepIds.has(r.op_id)) await deleteRow(ownerId, r.op_id);
    }
  }

  async function list(ownerId) {
    const cleanOwner = String(ownerId || "").trim();
    if (!cleanOwner) return [];
    await pruneOwner(cleanOwner);
    const rows = await listRaw(cleanOwner);
    return rows.sort((a, b) => Number(a.created_at || 0) - Number(b.created_at || 0));
  }

  async function enqueue({ ownerId, kind, payload = {}, label = "", refKey = "", dependsOn = "", opId = "" }) {
    const cleanOwner = String(ownerId || "").trim();
    const spec = ALLOWED_OUTBOX_KINDS[kind];
    if (!cleanOwner) throw new Error(t('feedbackUI.noOwner'));
    if (!spec) throw new Error(t('feedbackUI.kind',{a:kind}));
    const sanitizedPayload = sanitizeOfflineData(payload) || {};
    return await withLock(cleanOwner, async () => {
      const existingRows = await listRaw(cleanOwner);
      const activeCount = existingRows.filter((r) => r.state !== "synced").length;
      if (activeCount >= MAX_OUTBOX_ITEMS_PER_OWNER) {
        throw new Error(t('feedbackUI.full'));
      }
      const cleanRef = String(refKey || "").trim().slice(0, 120);
      // Coalesce recent tool usage or duplicate favorite updates while queued.
      if (cleanRef && (kind === "tool_recent" || kind === "tool_favorite")) {
        const queuedMatch = existingRows.find((r) => r.kind === kind && r.ref_key === cleanRef && r.state === "queued");
        if (queuedMatch) {
          queuedMatch.payload = sanitizedPayload;
          queuedMatch.updated_at = Date.now();
          await putRow(queuedMatch);
          notify(cleanOwner);
          return queuedMatch;
        }
      }
      // If a workflow created offline is deleted offline before ever syncing, cancel the pending saves instead.
      if (cleanRef && kind === "tool_config_delete") {
        const unsyncedSaves = existingRows.filter((r) => r.ref_key === cleanRef && r.kind === "tool_config_save" && r.state === "queued" && !r.payload?.id);
        if (unsyncedSaves.length > 0) {
          for (const item of existingRows.filter((r) => r.ref_key === cleanRef && r.kind === "tool_config_save" && r.state === "queued")) {
            await deleteRow(cleanOwner, item.op_id);
          }
          notify(cleanOwner);
          return null;
        }
      }
      let resolvedDepends = String(dependsOn || "").trim();
      if (!resolvedDepends && cleanRef && (kind === "tool_config_save" || kind === "tool_config_delete")) {
        const prior = existingRows
          .filter((r) => r.ref_key === cleanRef && r.state !== "synced")
          .sort((a, b) => Number(b.created_at || 0) - Number(a.created_at || 0))[0];
        if (prior) resolvedDepends = prior.op_id;
      }
      const now = Date.now();
      const row = {
        op_id: String(opId || "").trim() || generateStableOpId(),
        owner_id: cleanOwner,
        kind,
        label: String(label || spec.label).slice(0, 80),
        route: spec.path,
        payload: sanitizedPayload,
        ref_key: cleanRef,
        depends_on: resolvedDepends,
        state: "queued",
        attempts: 0,
        next_retry_at: 0,
        last_error_code: "",
        last_error_message: "",
        result_id: "",
        created_at: now,
        updated_at: now,
        synced_at: null,
      };
      await putRow(row);
      notify(cleanOwner);
      return row;
    });
  }

  async function retry(ownerId, opId) {
    const cleanOwner = String(ownerId || "").trim();
    if (!cleanOwner || !opId) return false;
    return await withLock(cleanOwner, async () => {
      const rows = await listRaw(cleanOwner);
      const target = rows.find((r) => r.op_id === opId);
      if (!target || target.state === "synced") return false;
      target.state = "queued";
      target.attempts = 0;
      target.next_retry_at = 0;
      target.last_error_code = "";
      target.last_error_message = "";
      target.updated_at = Date.now();
      await putRow(target);
      notify(cleanOwner);
      return true;
    });
  }

  async function retryAll(ownerId) {
    const cleanOwner = String(ownerId || "").trim();
    if (!cleanOwner) return 0;
    return await withLock(cleanOwner, async () => {
      const rows = await listRaw(cleanOwner);
      let count = 0;
      const now = Date.now();
      for (const row of rows) {
        if (row.state === "failed" || (row.state === "queued" && row.next_retry_at > now)) {
          row.state = "queued";
          row.attempts = 0;
          row.next_retry_at = 0;
          row.last_error_code = "";
          row.last_error_message = "";
          row.updated_at = now;
          await putRow(row);
          count += 1;
        }
      }
      if (count > 0) notify(cleanOwner);
      return count;
    });
  }

  async function discard(ownerId, opId) {
    const cleanOwner = String(ownerId || "").trim();
    if (!cleanOwner || !opId) return false;
    return await withLock(cleanOwner, async () => {
      const ok = await deleteRow(cleanOwner, opId);
      if (ok) notify(cleanOwner);
      return ok;
    });
  }

  async function clearSynced(ownerId) {
    const cleanOwner = String(ownerId || "").trim();
    if (!cleanOwner) return 0;
    return await withLock(cleanOwner, async () => {
      const rows = await listRaw(cleanOwner);
      let removed = 0;
      for (const row of rows) {
        if (row.state === "synced") {
          await deleteRow(cleanOwner, row.op_id);
          removed += 1;
        }
      }
      if (removed > 0) notify(cleanOwner);
      return removed;
    });
  }

  async function clearOwner(ownerId) {
    const cleanOwner = String(ownerId || "").trim();
    if (!cleanOwner) return;
    await withLock(cleanOwner, async () => {
      const rows = await listRaw(cleanOwner);
      for (const row of rows) await deleteRow(cleanOwner, row.op_id);
      localFallback().removeItem(fallbackKey(cleanOwner));
      notify(cleanOwner);
    });
  }

  async function flush(ownerId, {
    isActiveOwner = () => true,
    execute,
    classifyError = () => "server_transient",
    onItemSynced = () => {},
    onSummary = () => {},
    force = false,
  } = {}) {
    const cleanOwner = String(ownerId || "").trim();
    if (!cleanOwner || typeof execute !== "function") {
      return { synced: 0, replayed: 0, failed: 0, deferred: 0, pending: 0, nextRetryMs: 0, haltedReason: "ok" };
    }
    if (!isActiveOwner(cleanOwner)) {
      return { synced: 0, replayed: 0, failed: 0, deferred: 0, pending: 0, nextRetryMs: 0, haltedReason: "account_changed" };
    }
    return await withLock(cleanOwner, async () => {
      let synced = 0;
      let replayed = 0;
      let failed = 0;
      let deferred = 0;
      let haltedReason = "ok";
      const now = Date.now();
      const rows = (await listRaw(cleanOwner)).sort((a, b) => Number(a.created_at || 0) - Number(b.created_at || 0));
      const byId = new Map(rows.map((r) => [r.op_id, r]));

      for (const initial of rows) {
        if (!isActiveOwner(cleanOwner)) { haltedReason = "account_changed"; break; }
        if (globalThis.navigator?.onLine === false) { haltedReason = "offline"; break; }
        const freshRows = await listRaw(cleanOwner);
        const row = freshRows.find((r) => r.op_id === initial.op_id);
        if (!row || row.state === "synced" || row.state === "syncing") continue;
        if (row.state === "failed" && !force) continue;
        if (!force && Number(row.next_retry_at || 0) > Date.now()) {
          deferred += 1;
          continue;
        }

        if (row.depends_on) {
          const dep = freshRows.find((r) => r.op_id === row.depends_on) || byId.get(row.depends_on);
          if (dep && dep.state !== "synced") {
            if (dep.state === "failed") {
              row.state = "failed";
              row.last_error_code = "dependency_failed";
              row.last_error_message = t('feedbackUI.dependency');
              row.updated_at = Date.now();
              await putRow(row);
              failed += 1;
              continue;
            }
            deferred += 1;
            continue;
          }
          if (dep?.result_id && (row.kind === "tool_config_save" || row.kind === "tool_config_delete") && !row.payload?.id) {
            row.payload = { ...row.payload, id: dep.result_id };
          }
        }

        const spec = ALLOWED_OUTBOX_KINDS[row.kind];
        if (!spec) {
          row.state = "failed";
          row.last_error_code = "unsupported_kind";
          row.last_error_message = t('feedbackUI.unsupported');
          row.updated_at = Date.now();
          await putRow(row);
          failed += 1;
          continue;
        }

        row.state = "syncing";
        row.updated_at = Date.now();
        await putRow(row);
        notify(cleanOwner);

        try {
          const headers = spec.idempotentHeader ? { "X-Idempotency-Key": row.op_id } : {};
          const response = await execute(spec.path, row.payload, { headers });
          if (!isActiveOwner(cleanOwner)) {
            row.state = "queued";
            row.updated_at = Date.now();
            await putRow(row);
            haltedReason = "account_changed";
            break;
          }
          row.state = "synced";
          row.synced_at = Date.now();
          row.updated_at = row.synced_at;
          row.last_error_code = "";
          row.last_error_message = "";
          if (response?.id) row.result_id = String(response.id);
          else if (response?.feedback?.id) row.result_id = String(response.feedback.id);
          await putRow(row);
          byId.set(row.op_id, row);
          synced += 1;
          if (response?.idempotent_replay) replayed += 1;
          try { await onItemSynced(row, response); } catch (_) {}
          notify(cleanOwner);
        } catch (error) {
          const kind = classifyError(error);
          row.updated_at = Date.now();
          row.last_error_code = String(error?.code || kind || "sync_failed").slice(0, 64);
          if (kind === "auth_invalid" || kind === "account_changed") {
            row.state = "queued";
            row.next_retry_at = 0;
            await putRow(row);
            notify(cleanOwner);
            haltedReason = kind;
            break;
          }
          if (kind === "business_rejected" || kind === "entitlement_denied") {
            row.state = "failed";
            row.last_error_message = String(error?.message || t('feedbackUI.denied')).slice(0, 160);
            await putRow(row);
            failed += 1;
            notify(cleanOwner);
            continue;
          }
          row.attempts = Number(row.attempts || 0) + 1;
          if (row.attempts >= MAX_AUTO_RETRY_ATTEMPTS) {
            row.state = "failed";
            row.last_error_message = String(error?.message || t('feedbackUI.manual')).slice(0, 160);
            await putRow(row);
            failed += 1;
            notify(cleanOwner);
          } else {
            row.state = "queued";
            const baseDelay = Math.min(120_000, 1500 * (2 ** Math.min(row.attempts - 1, 6)));
            const jitter = Math.floor(Math.random() * 400);
            row.next_retry_at = Date.now() + baseDelay + jitter;
            row.last_error_message = String(error?.message || t('feedbackUI.later')).slice(0, 160);
            await putRow(row);
            deferred += 1;
            notify(cleanOwner);
            if (kind === "offline" || kind === "unreachable" || kind === "timeout") {
              haltedReason = kind;
              break;
            }
          }
        }
      }

      await pruneOwner(cleanOwner, now);
      const afterRows = await listRaw(cleanOwner);
      const remaining = afterRows.filter((r) => r.state === "queued" || r.state === "syncing");
      const failedCount = afterRows.filter((r) => r.state === "failed").length;
      const nowEnd = Date.now();
      const retryTimes = remaining.map((r) => Number(r.next_retry_at || 0)).filter((t) => t > nowEnd);
      const nextRetryMs = retryTimes.length ? Math.max(0, Math.min(...retryTimes) - nowEnd) : 0;
      const summary = {
        synced,
        replayed,
        failed: failedCount,
        deferred,
        pending: remaining.length,
        nextRetryMs,
        haltedReason,
      };
      try { onSummary(summary); } catch (_) {}
      return summary;
    });
  }

  return Object.freeze({
    list,
    enqueue,
    retry,
    retryAll,
    discard,
    clearSynced,
    clearOwner,
    flush,
  });
}
