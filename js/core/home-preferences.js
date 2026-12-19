import { t } from './i18n.js?release=20261219-aeris-task62-fluid-navigation';
import {
  WIDGET_IDS, hasFutureWorkspaceSchema, homeWidgetStorageKey, legacyHomeWidgetStorageKey,
  sanitizeHomeShortcuts, sanitizeHomeWidgets, sanitizeWorkspaceBento,
} from "./home-widget-layout.js?release=20261219-aeris-task62-fluid-navigation";
import { getSafeStorage, loadJson, safeStorageSet } from "./storage.js?release=20261219-aeris-task62-fluid-navigation";

const PATH = "/api/account/home-preferences";
const STATUS = {
  get local() { return t('home.localLayout'); },
  get syncing() { return t('feedbackUI.syncing'); },
  get synced() { return t('feedbackUI.synced'); },
  get pending() { return t('language.pending'); },
  get unavailable() { return t('feedbackUI.unavailable'); },
  get conflict() { return t('feedbackUI.conflict'); },
  get failed() { return t('feedbackUI.storage'); },
  get stale() { return t('feedbackUI.stale'); },
  get newer() { return t('feedbackUI.newer'); },
};
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function readHomeRecord(owner, storage = getSafeStorage()) {
  const current = loadJson(homeWidgetStorageKey(owner), null, storage);
  // Command history alone may have created a v2 record before the v1 layout
  // was migrated. Keep its desktop profile when filling the mobile defaults.
  if (current && (hasFutureWorkspaceSchema(current) || WIDGET_IDS.some(id => current[id]))) return current;
  const legacy = loadJson(legacyHomeWidgetStorageKey(owner), null, storage);
  if (legacy?.version !== 1) return current || { version: 2 };
  return { ...legacy, ...sanitizeHomeWidgets(legacy), ...current };
}

function normalized(record) {
  return {
    ...sanitizeHomeWidgets(record),
    workspace: sanitizeWorkspaceBento(record),
    quickShortcuts: sanitizeHomeShortcuts(record.quickShortcuts),
    privacy: record.privacy !== false,
    revision: Number.isSafeInteger(record.revision) && record.revision > 0 ? record.revision : 0,
    pending: record.pending === true,
  };
}

function shared(record) {
  const contentModes = Object.fromEntries(WIDGET_IDS.map(id => [id, record[id].contentMode]));
  return { workspace: record.workspace, quickShortcuts: record.quickShortcuts, contentModes, privacy: record.privacy };
}

function withRemote(local, remote) {
  const { workspace, quickShortcuts, privacy, contentModes } = remote.preferences;
  const next = { ...local, workspace, quickShortcuts, privacy, revision: remote.revision, pending: false };
  for (const id of WIDGET_IDS) next[id] = { ...local[id], contentMode: contentModes[id] };
  return normalized(next);
}

// A confirmed save coalesces in the existing per-owner v2 record. Task33
// workspace:bento drafts are never read by the sync path.
export function createHomePreferences({
  accountId, apiGet, api, onChange = () => {}, onStatus = () => {}, storage = getSafeStorage(),
}) {
  const account = () => String(accountId() || "");
  const status = state => { if (visible) onStatus(state, STATUS[state]); };
  let owner = "";
  let visible = false;
  let controller = null;
  let running = null;
  let conflict = null;

  function read() {
    const id = account();
    const raw = id ? readHomeRecord(id, storage) : {};
    return { ...normalized(raw), ownerId: id, newer: hasFutureWorkspaceSchema(raw) };
  }

  function persist(record, notify = false) {
    if (!owner || owner !== account()) return false;
    const raw = readHomeRecord(owner, storage);
    if (hasFutureWorkspaceSchema(raw)) {
      status("newer");
      return false;
    }
    const next = { ...raw, ...normalized(record) };
    if (!safeStorageSet(storage, homeWidgetStorageKey(owner), JSON.stringify(next))) {
      status("failed");
      return false;
    }
    if (notify && visible) onChange(read());
    return true;
  }

  function save(patch, base) {
    const local = read();
    if (!local.ownerId || (owner && local.ownerId !== owner) || (base && base.ownerId !== local.ownerId)) return false;
    visible = true;
    if (base && Object.keys(patch).some(key => !equal(base[key], local[key]) && !equal(patch[key], local[key]))) {
      status("stale");
      return false;
    }
    owner = local.ownerId;
    const updated = { ...local, ...patch, revision: local.revision };
    for (const id of WIDGET_IDS) {
      if (patch[id]) updated[id] = { ...local[id], ...patch[id], layouts: { ...local[id].layouts, ...patch[id].layouts } };
    }
    const next = normalized(updated);
    next.pending = local.pending || !equal(shared(local), shared(next));
    if (!persist(next)) return false;
    if (conflict) status("conflict");
    else if (next.pending) void sync(false);
    return true;
  }

  function reconcile(remote) {
    const local = read();
    if (local.newer || hasFutureWorkspaceSchema(remote.preferences)) {
      status("newer");
      return false;
    }
    if (!Number.isSafeInteger(remote.revision) || remote.revision < local.revision
        || Boolean(remote.preferences) !== (remote.revision > 0)) {
      status("unavailable");
      return false;
    }
    conflict = null;
    const legacy = !local.revision && !equal(shared(local), shared(normalized({})));
    if (!remote.revision) {
      // A one-time migration is limited to existing, confirmed customizations.
      return !legacy || local.pending || persist({ ...local, pending: true });
    }
    const fromCloud = withRemote(local, remote);
    const differs = !equal(shared(local), shared(fromCloud));
    if (differs && (local.pending || legacy)) {
      if (remote.revision === local.revision) return true;
      conflict = remote;
      status("conflict");
      return false;
    }
    if (!differs && local.revision === remote.revision && !local.pending) return true;
    return persist(fromCloud, differs);
  }

  async function exchange(id, request, pull) {
    const active = () => !request.signal.aborted && id === account() && id === owner;
    const refresh = async () => {
      const remote = await apiGet(PATH, { controller: request });
      if (!active()) return false;
      if (remote.owner_id !== id) {
        status("unavailable");
        return false;
      }
      return reconcile(remote);
    };
    try {
      if (pull && !await refresh()) return;
      while (active()) {
        const sent = read();
        if (sent.newer) return status("newer");
        if (!sent.pending) return status(sent.revision ? "synced" : "local");
        const preferences = shared(sent);
        const reply = await api(PATH, { owner_id: id, base_revision: sent.revision, preferences }, { controller: request });
        if (!active()) return;
        if (reply.owner_id !== id || reply.revision !== sent.revision + 1) return status("unavailable");
        // Never overwrite a second confirmed edit made during this request.
        const latest = read();
        if (latest.revision > sent.revision) continue;
        if (latest.revision !== sent.revision || !latest.pending) return;
        const pending = !equal(preferences, shared(latest));
        if (!persist({ ...latest, revision: reply.revision, pending })) return;
      }
    } catch (error) {
      if (!active()) return;
      if (error.code === "home_preferences_conflict") {
        try {
          if (!await refresh()) return;
          return status(read().pending ? "pending" : "synced");
        } catch {
          if (!active()) return;
        }
      }
      status(read().pending ? "pending" : "unavailable");
    }
  }

  function hide() {
    owner = "";
    visible = false;
    conflict = null;
    controller?.abort();
    controller = running = null;
  }

  function sync(pull = true, background = false) {
    const id = account();
    if (id !== owner) hide();
    owner = id;
    if (!background) visible = true;
    if (!id || running) return running;
    const local = read();
    if (local.newer) return status("newer");
    if (globalThis.navigator?.onLine === false) return status(local.pending ? "pending" : "local");
    if (!apiGet || !api) return status(local.pending ? "pending" : "unavailable");
    status("syncing");
    const request = controller = new AbortController();
    running = exchange(id, request, pull).finally(() => {
      if (controller === request) running = controller = null;
    });
    return running;
  }

  // Task33 can recover a confirmed layout even when a different route is open.
  function recover(id) {
    if (!id || id !== account() || (owner === id && (running || conflict)) || !read().pending) return;
    return sync(true, true);
  }

  function resolve(choice) {
    if (!conflict || owner !== account() || !["local", "cloud"].includes(choice)) return false;
    const local = read();
    const next = choice === "cloud" ? withRemote(local, conflict) : { ...local, revision: conflict.revision, pending: true };
    if (!persist(next, true)) return false;
    conflict = null;
    if (next.pending) void sync(false);
    else status("synced");
    return true;
  }

  const resume = () => { if (visible && owner && owner === account() && !globalThis.document?.hidden) void sync(); };
  globalThis.addEventListener?.("online", resume);
  globalThis.document?.addEventListener("visibilitychange", resume);
  globalThis.addEventListener?.("storage", event => {
    if (!visible || !owner || owner !== account() || event.key !== homeWidgetStorageKey(owner)) return;
    const local = read();
    let previous;
    try { previous = JSON.parse(event.oldValue); }
    catch { previous = null; } // Repaint from the valid current record after corrupt storage is replaced.
    const before = previous && normalized(previous);
    const after = normalized(local);
    if (before && !local.newer && equal(before, after)) return;
    conflict = null;
    if (!before || local.newer || !equal({ ...before, revision: local.revision, pending: local.pending }, after)) onChange(local);
    status(local.newer ? "newer" : local.pending ? "pending" : local.revision ? "synced" : "local");
  });
  return { read, save, sync, resolve, hide, recover };
}
