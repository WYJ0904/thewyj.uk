import assert from "node:assert/strict";
import test from "node:test";
import { createHomePreferences, readHomeRecord } from "../js/core/home-preferences.js";
import { defaultWorkspaceBento, homeWidgetStorageKey, legacyHomeWidgetStorageKey, sanitizeWorkspaceBento } from "../js/core/home-widget-layout.js";
import { createOfflineDraftStore } from "../js/core/storage.js";

function device() {
  const map = new Map();
  return {
    getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: key => map.delete(key),
  };
}

function service() {
  const rows = new Map();
  const writes = [];
  const get = id => rows.get(id) || { owner_id: id, revision: 0, preferences: null };
  function client(storage = device(), options = {}) {
    const state = { id: "A", status: "", changes: [] };
    const controller = createHomePreferences({
      storage, accountId: () => state.id,
      onStatus: value => { state.status = value; },
      onChange: record => state.changes.push(record),
      apiGet: async () => get(state.id),
      api: async (_path, payload) => {
        assert.equal(payload.owner_id, state.id);
        const current = get(state.id);
        if (current.revision !== payload.base_revision) throw Object.assign(new Error("conflict"), { code: "home_preferences_conflict" });
        writes.push(payload);
        const updated = { owner_id: state.id, revision: current.revision + 1, preferences: payload.preferences };
        rows.set(state.id, updated);
        await state.delay;
        return updated;
      },
      ...options,
    });
    return { ...controller, storage, state };
  }
  return { client, get, writes };
}

test("old v1 geometry survives a v2 history-only record, and only confirmed preferences cross devices", async () => {
  const { client, get, writes } = service();
  const desktop = client();
  desktop.storage.setItem(legacyHomeWidgetStorageKey("A"), JSON.stringify({
    version: 1, learning: { contentMode: "streak", x: 0.63, y: 0.41, rotation: -4, size: "large" },
  }));
  desktop.storage.setItem(homeWidgetStorageKey("A"), JSON.stringify({ version: 2, recentCommands: ["ignored"] }));
  assert.equal(readHomeRecord("A", desktop.storage).learning.layouts.desktop.x, 0.63);
  await desktop.sync();
  assert.equal(writes.length, 1);
  const workspace = sanitizeWorkspaceBento({
    order: ["tools", "finance", "learning", "account", "transfer", "activity"], hidden: ["finance"], wide: ["tools"],
  });
  assert.deepEqual(workspace.order.slice(-2), ["messages", "clipboard"]);
  assert.equal(desktop.save({ workspace, quickShortcuts: ["language", "finance"], privacy: false }), true);
  await desktop.sync();
  assert.equal(get("A").preferences.contentModes.learning, "streak");
  assert.equal(JSON.stringify(writes).includes("layouts"), false);
  assert.equal(JSON.stringify(writes).includes("recentCommands"), false);
  assert.equal(desktop.read().learning.layouts.desktop.x, 0.63);
  assert.deepEqual(readHomeRecord("A", desktop.storage).recentCommands, ["ignored"]);
  const phone = client();
  const originalGeometry = phone.read().learning.layouts;
  await phone.sync();
  assert.deepEqual(phone.read().learning.layouts, originalGeometry);
  assert.equal(phone.read().learning.contentMode, "streak");
  assert.equal(phone.read().privacy, false);
  assert.deepEqual(phone.read().quickShortcuts, ["language", "finance"]);
  assert.deepEqual(phone.read().workspace, workspace);
  assert.equal(phone.state.changes.length, 1);
  phone.save({ learning: { layouts: { mobile: { size: "small" } } } });
  await phone.sync();
  assert.equal(phone.read().learning.layouts.mobile.size, "small");
  assert.equal(writes.length, 2, "local geometry and repeated pulls do not write to D1");
});

test("Task33 drafts stay local. Only saved edits survive offline reload and retry on the same account", async t => {
  const { client, writes } = service();
  const first = client();
  const drafts = createOfflineDraftStore({ storage: first.storage });
  drafts.set("A", "workspace:bento", "workspace_bento", { hidden: ["tools"] });
  await first.sync();
  assert.equal(writes.length, 0);
  Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
  t.after(() => { delete navigator.onLine; });
  first.save({ workspace: sanitizeWorkspaceBento({ hidden: ["activity"] }) });
  assert.equal(first.state.status, "pending");
  assert.equal(writes.length, 0);
  first.hide();
  const restarted = client(first.storage);
  restarted.state.id = "B";
  delete navigator.onLine;
  await restarted.recover("A");
  await restarted.recover("B");
  assert.equal(writes.length, 0);
  assert.deepEqual(restarted.read().workspace, defaultWorkspaceBento());
  restarted.state.id = "A";
  await restarted.recover("A");
  assert.equal(restarted.state.status, "", "background recovery does not paint another route");
  assert.equal(restarted.state.changes.length, 0);
  assert.equal(writes.length, 1);
  assert.deepEqual(writes[0].preferences.workspace.hidden, ["activity"]);
  assert.deepEqual(drafts.get("A", "workspace:bento").data, { hidden: ["tools"] });
  assert.equal(restarted.read().pending, false);
});

test("an offline edit never overwrites a newer version without explicit conflict resolution", async () => {
  for (const choice of ["cloud", "local"]) {
    const { client, writes, get } = service();
    const first = client();
    const second = client();
    await first.sync();
    const offline = client(second.storage, { apiGet: async () => { throw new Error("offline"); }, api: async () => { throw new Error("offline"); } });
    offline.save({ quickShortcuts: ["language"] });
    await offline.sync();
    assert.equal(offline.state.status, "pending");
    first.save({ quickShortcuts: ["account"] });
    await first.sync();
    await second.sync();
    assert.equal(second.state.status, "conflict");
    assert.deepEqual(get("A").preferences.quickShortcuts, ["account"]);
    assert.equal(writes.length, 1);
    assert.equal(second.resolve(choice), true);
    await second.sync();
    assert.deepEqual(second.read().quickShortcuts, choice === "local" ? ["language"] : ["account"]);
    assert.equal(writes.length, choice === "local" ? 2 : 1);
  }
});

test("rapid saves retain the newest local change through an in-flight acknowledgement", async () => {
  const { client, get } = service();
  const first = client();
  await first.sync();
  let release;
  first.state.delay = new Promise(resolve => { release = resolve; });
  first.save({ privacy: false });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(get("A").revision, 1);
  first.save({ privacy: true, quickShortcuts: ["clipboard"] });
  release();
  await first.sync();
  assert.equal(get("A").revision, 2);
  assert.equal(get("A").preferences.privacy, true);
  assert.deepEqual(get("A").preferences.quickShortcuts, ["clipboard"]);
  assert.equal(first.read().pending, false);
});

test("a second tab accepts a repaired record and ignores history-only or wrong-owner events", async t => {
  const listeners = {};
  globalThis.addEventListener = (type, listener) => { listeners[type] = listener; };
  t.after(() => { delete globalThis.addEventListener; });
  const { client } = service();
  const tab = client();
  await tab.sync();
  const key = homeWidgetStorageKey("A");
  const corrected = JSON.stringify({ version: 2, quickShortcuts: ["search", "messages"], privacy: false });
  tab.storage.setItem(key, corrected);
  listeners.storage({ key, oldValue: "broken" });
  assert.deepEqual(tab.state.changes[0].quickShortcuts, ["search", "messages"]);
  tab.storage.setItem(key, JSON.stringify({ ...JSON.parse(corrected), recentCommands: ["x"] }));
  listeners.storage({ key, oldValue: corrected });
  listeners.storage({ key: homeWidgetStorageKey("B"), oldValue: null });
  tab.hide();
  listeners.storage({ key, oldValue: null });
  assert.equal(tab.state.changes.length, 1);
});

test("account switch, mismatched server owner, stale editor, and future schema refuse stale writes", async () => {
  const { client, writes } = service();
  let release;
  const first = client(device(), { apiGet: () => new Promise(resolve => { release = resolve; }) });
  const old = first.sync();
  first.state.id = "B";
  first.hide();
  release({ owner_id: "A", revision: 1, preferences: { privacy: false } });
  await old;
  assert.equal(first.state.changes.length, 0);
  assert.equal(first.read().privacy, true);
  const second = client(device(), { apiGet: async () => ({ owner_id: "B", revision: 0, preferences: null }) });
  await second.sync();
  assert.equal(second.state.status, "unavailable");
  const active = client();
  const base = active.read();
  active.save({ quickShortcuts: ["finance"] });
  await active.sync();
  assert.equal(active.save({ quickShortcuts: ["account"] }, base), false);
  assert.equal(active.state.status, "stale");
  const future = JSON.stringify({ version: 3, workspace: { schemaVersion: 999 } });
  active.storage.setItem(homeWidgetStorageKey("A"), future);
  assert.equal(active.save({ privacy: false }), false);
  await active.sync();
  assert.equal(active.state.status, "newer");
  assert.equal(active.storage.getItem(homeWidgetStorageKey("A")), future);
  assert.equal(writes.length, 1);
});
