import { escapeHtml } from "./js/core/html.js?release=20261219-aeris-task58-workspaces-r3";
import { createRandomView } from "./js/tools/random-view.js?release=20261219-aeris-task58-workspaces-r3";
import { createFileImageView } from "./js/tools/file-image-view.js?release=20261219-aeris-task58-workspaces-r3";
import { createTextView } from "./js/tools/text-view.js?release=20261219-aeris-task58-workspaces-r3";
import { bindMessages, t } from './js/core/i18n.js?release=20261219-aeris-task58-workspaces-r3';
import { displayLanguage } from './js/core/locale.js?release=20261219-aeris-task58-workspaces-r3';
import { showQrCode, showTemporaryShare } from "./js/tools/share-viewer.js?release=20261219-aeris-task58-workspaces-r3";
import {
  CATALOG_TOOLS,
  CATALOG_TOOL_MAP,
  CATEGORY_DEFINITIONS,
  CATEGORY_MAP,
  TOOL_MAP,
  TOOLS,
  iconSvg,
  searchTools,
  toolIconSvg,
  toolLayoutType,
} from "./js/tools/catalog.js?release=20261219-aeris-task58-workspaces-r3";
import { buildVcardPayload, buildWifiPayload } from "./js/tools/temporary.js?release=20261219-aeris-task58-workspaces-r3";
import { runTextOperation } from "./js/tools/text.js?release=20261219-aeris-task58-workspaces-r3";
import { csvString, decodeLocalText, parseCsv, validateCsvTable, zipBlob } from "./js/tools/file.js?release=20261219-aeris-task58-workspaces-r3";
import { stripJpegMetadata } from "./js/tools/image.js?release=20261219-aeris-task58-workspaces-r3";
import { mountTemporaryRoom } from "./js/tools/room.js?release=20261219-aeris-task58-workspaces-r3";
import { runToolRenderer } from "./js/tools/runner.js?release=20261219-aeris-task58-workspaces-r3";
import { reconcileKeyedRows } from "./js/core/keyed-list.js?release=20261219-aeris-task58-workspaces-r3";
import { createParkedRows } from "./js/core/parked-rows.js?release=20261219-aeris-task58-workspaces-r3";
import { createSharedTransition } from "./js/core/motion.js?release=20261219-aeris-task58-workspaces-r3";
import { enhanceSelect } from "./js/core/design-system.js?release=20261219-aeris-task58-workspaces-r3";
(() => {
  "use strict";
  const boundToolRoots = new WeakSet();
  let catalogSearchTimer = 0;
  let lastOpenedToolId = "";

  async function fetchStaticText(url, timeoutMs = 10000) {
    const controller = typeof AbortController === "undefined" ? null : new AbortController();
    const timeout = controller ? window.setTimeout(() => controller.abort(), timeoutMs) : 0;
    try {
      const response = await fetch(url, controller ? { signal: controller.signal } : undefined);
      if (!response.ok) throw new Error(`${url} ${response.status}`);
      return await response.text();
    } finally {
      if (timeout) window.clearTimeout(timeout);
    }
  }

  let bridge = null;
  let preferences = { favorites: [], recent: [], configs: [] };
  let loadedPreferencesKey = "";
  let preferencesLoadedAt = 0;
  let preferencesLoadPromise = null;
  let currentCategory = "all";
  let currentTool = null;
  let editorOwner = "";
  let viewRevision = 0;
  let activeRoom = null;
  let activeUploadController = null;
  let recentSyncRunning = false;
  let pendingRecentToolId = "";
  const TEMP_FILE_MAX_BYTES = 20 * 1024 * 1024;
  const TEMP_VIDEO_MAX_BYTES = 30 * 1024 * 1024;
  const TEMP_VIDEO_EXTENSIONS = new Set(["mp4", "m4v", "mov", "webm"]);
  const TOOL_PREFERENCES_CACHE_VERSION = 1;
  const TOOL_PREFERENCES_TTL_MS = 30_000;

  const byId = (id) => document.getElementById(id);
  const catalogRows = createParkedRows(() => byId("toolCatalog"));
  const CATALOG_BATCH = 24;
  let catalogLimit = CATALOG_BATCH, catalogFilter = "";

  async function withButtonPending(button, pendingLabel, action) {
    if (!button || button.disabled) return undefined;
    const originalText = button.textContent;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    if (pendingLabel) button.textContent = pendingLabel;
    try {
      return await action();
    } finally {
      button.disabled = false;
      button.removeAttribute("aria-busy");
      if (pendingLabel && button.textContent === pendingLabel) {
        button.textContent = originalText;
      }
    }
  }
  const categoryFor = (tool) => CATEGORY_MAP.get(tool.category);
  const favoriteFor = (toolId) => preferences.favorites.find((item) => item.tool_id === toolId);
  const configsFor = (toolId) => preferences.configs.filter((item) => item.tool_id === toolId);

  function normalizePreferences(value) {
    const source = value && typeof value === "object" ? value : {};
    const cleanItems = (items, limit) => Array.isArray(items)
      ? items.filter((item) => item && TOOL_MAP.has(String(item.tool_id || ""))).slice(0, limit)
      : [];
    return {
      favorites: cleanItems(source.favorites, 100),
      recent: cleanItems(source.recent, 50),
      configs: Array.isArray(source.configs) ? source.configs.slice(0, 200) : [],
    };
  }

  function preferencesCacheKey() {
    return `toolPreferences:v${TOOL_PREFERENCES_CACHE_VERSION}:${bridge?.accountId?.() || "guest"}`;
  }

  function draftOwner() {
    return String(bridge?.account?.()?.id || "guest");
  }

  function saveToolDraft(draftId, kind, data, label = "") {
    bridge?.offlineDrafts?.set?.(draftOwner(), draftId, kind, data, { label });
  }

  function readToolDraft(draftId) {
    return bridge?.offlineDrafts?.get?.(draftOwner(), draftId) || null;
  }

  function clearToolDraft(draftId) {
    bridge?.offlineDrafts?.remove?.(draftOwner(), draftId);
  }

  function createStableAttemptTracker() {
    let attemptKey = "";
    const gen = () => (typeof crypto?.randomUUID === "function"
      ? crypto.randomUUID()
      : `t33-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
    return {
      current() {
        if (!attemptKey) attemptKey = gen();
        return attemptKey;
      },
      reset() {
        attemptKey = "";
      },
    };
  }

  async function submitOrQueueToolOp({ kind, path, payload, label, refKey = "", onOptimistic = null }) {
    const ownerId = String(bridge?.account?.()?.id || "");
    const outbox = bridge?.offlineOutbox;
    const isOffline = globalThis.navigator?.onLine === false;
    const opId = typeof crypto?.randomUUID === "function"
      ? crypto.randomUUID()
      : `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

    if (isOffline && ownerId && outbox) {
      onOptimistic?.(opId);
      await outbox.enqueue({ ownerId, kind, payload, label, refKey, opId });
      return { queued: true, opId };
    }
    try {
      const headers = (kind === "tool_config_save" || kind === "tool_recent")
        ? { "X-Idempotency-Key": opId }
        : {};
      const data = await bridge.api(path, payload, { headers });
      return { queued: false, data, opId };
    } catch (error) {
      if (ownerId && outbox && bridge?.isTransientNetworkError?.(error)) {
        onOptimistic?.(opId);
        await outbox.enqueue({ ownerId, kind, payload, label, refKey, opId });
        return { queued: true, opId };
      }
      throw error;
    }
  }

  function readCachedPreferences() {
    try {
      return normalizePreferences(JSON.parse(localStorage.getItem(preferencesCacheKey()) || "{}"));
    } catch (_) {
      return { favorites: [], recent: [], configs: [] };
    }
  }

  function ensureAccountPreferences() {
    const key = preferencesCacheKey();
    if (loadedPreferencesKey === key) return;
    preferences = readCachedPreferences();
    loadedPreferencesKey = key;
    preferencesLoadedAt = 0;
    preferencesLoadPromise = null;
  }

  function persistPreferences() {
    try {
      localStorage.setItem(preferencesCacheKey(), JSON.stringify(preferences));
      loadedPreferencesKey = preferencesCacheKey();
    } catch (_) {
      // Private browsing can reject writes; the current page still keeps its in-memory copy.
    }
    bridge?.onPreferencesChanged?.();
  }

  function getSummary() {
    ensureAccountPreferences();
    const mapItems = (items) => items.map((item) => {
      const tool = TOOL_MAP.get(item.tool_id);
      return { ...item, name: tool?.name || item.tool_id };
    }).filter((item) => item.tool_id);
    return {
      favorites: mapItems(preferences.favorites),
      recent: mapItems(preferences.recent),
    };
  }

  function recordRecentLocally(toolId) {
    preferences.recent = [
      { tool_id: toolId, used_at: new Date().toISOString() },
      ...preferences.recent.filter((item) => item.tool_id !== toolId),
    ].slice(0, 50);
    persistPreferences();
    renderShelves();
  }

  function syncRecentLatest(toolId) {
    pendingRecentToolId = toolId;
    if (recentSyncRunning) return;
    recentSyncRunning = true;
    void (async () => {
      try {
        while (pendingRecentToolId) {
          const latest = pendingRecentToolId;
          pendingRecentToolId = "";
          await submitOrQueueToolOp({
            kind: "tool_recent",
            path: "/api/tools/recent",
            payload: { tool_id: latest },
            label: t('toolRun.recent',{a:TOOL_MAP.get(latest)?.name || latest}),
            refKey: `tool_recent:${latest}`,
          }).catch(() => {});
        }
      } finally {
        recentSyncRunning = false;
        if (pendingRecentToolId) syncRecentLatest(pendingRecentToolId);
      }
    })();
  }

  function setMessage(message, error = false) {
    const target = byId("toolWorkbenchMessage");
    if (!target) return;
    target.textContent = message || "";
    target.classList.toggle("success", Boolean(message) && !error);
  }

  function formatBytes(bytes) {
    const value = Number(bytes) || 0;
    if (value < 1024) return `${value} B`;
    if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`;
    return `${(value / 1024 ** 2).toFixed(1)} MB`;
  }


  function downloadBlob(name, blob) {
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function downloadText(name, text, type = "text/plain;charset=utf-8") {
    downloadBlob(name, new Blob([text], { type }));
  }

  async function copyText(value, button) {
    const copied = await bridge.copyText(String(value));
    if (!button) return;
    if (!button.dataset.originalLabel) button.dataset.originalLabel = button.textContent;
    const prevTimer = Number(button.dataset.copyTimer || 0);
    if (prevTimer) window.clearTimeout(prevTimer);
    button.textContent = copied ? t('share.copied') : t('toolRun.failed');
    button.dataset.copyTimer = String(window.setTimeout(() => {
      delete button.dataset.copyTimer;
      if (button.isConnected && button.dataset.originalLabel) button.textContent = button.dataset.originalLabel;
    }, 1200));
  }

  function renderCategories() {
    const target = byId("toolCategoryList");
    if (!target) return;
    const items = [
      { id: "all", name: t('tool.all'), shortName: t('search.all'), count: CATALOG_TOOLS.length },
      ...CATEGORY_DEFINITIONS.map((category) => ({
        ...category,
        count: CATALOG_TOOLS.filter((tool) => tool.category === category.id).length,
      })),
    ];
    reconcileKeyedRows(target, items, {
      key: (category) => category.id,
      signature: (category) => `${displayLanguage()}:${category.id}:${currentCategory === category.id}:${category.count}`,
      render: (category) => `<button class="tool-category-pill${currentCategory === category.id ? " active" : ""}" type="button" data-tool-category="${category.id}" aria-pressed="${currentCategory === category.id}">
        <span class="tool-category-pill-name">${category.shortName || category.name}</span>
        <span class="tool-category-pill-count">${category.count}</span>
      </button>`,
    });
  }

  function visibleTools() {
    const query = byId("toolSearchInput")?.value || "";
    return searchTools(query, currentCategory);
  }

  function toolCard(tool) {
    const favorite = favoriteFor(tool.id);
    const category = categoryFor(tool);
    const hasQuery = Boolean((byId("toolSearchInput")?.value || "").trim());
    const tooltip = `${tool.name}：${tool.description}`;
    return `<article class="tool-card" data-tool-card="${tool.id}" data-tool-category-id="${tool.category}">
      <button class="tool-open" type="button" data-open-tool="${tool.id}" title="${escapeHtml(tooltip)}" ${hasQuery ? "" : `aria-label="${escapeHtml(tool.name)}（${escapeHtml(category.shortName || category.name)}）"`}>
        <span class="tool-tile-glyph" aria-hidden="true">${toolIconSvg(tool)}</span>
        <strong class="tool-tile-name">${escapeHtml(tool.name)}</strong>
        ${hasQuery ? `<span class="tool-result-description">${escapeHtml(tool.description)}</span><em class="tool-tile-cat">${escapeHtml(category.shortName || category.name)}</em>` : ""}
      </button>
      <button class="tool-card-favorite${favorite ? " active" : ""}" type="button" data-toggle-favorite="${tool.id}" aria-pressed="${Boolean(favorite)}" aria-label="${t(favorite ? 'tool.unstar' : 'tool.star')} ${escapeHtml(tool.name)}" title="${t(favorite ? 'tool.unstar' : 'tool.star')}">${iconSvg("bookmark", "ui-icon bookmark-icon")}</button>
    </article>`;
  }

  function bindToolButtons(root = document) {
    if (boundToolRoots.has(root)) return;
    boundToolRoots.add(root);
    root.addEventListener("click", (event) => {
      const button = event.target.closest("[data-open-tool],[data-toggle-favorite]");
      if (!button || !root.contains(button) || button.disabled) return;
      if (button.dataset.openTool) openTool(button.dataset.openTool, true, button);
      else toggleFavorite(button.dataset.toggleFavorite);
    });
  }

  function renderCatalog() {
    if (byId("toolsPanel")?.classList.contains("hidden")) return;
    catalogRows.resume();
    const query = (byId("toolSearchInput")?.value || "").trim();
    byId("toolsDashboard")?.toggleAttribute("data-searching", Boolean(query));
    byId("toolSearchClearBtn")?.classList.toggle("hidden", !query);
    const tools = visibleTools();
    const target = byId("toolCatalog");
    if (!target) return;
    byId("toolCatalogTitle").textContent = query
      ? t('tool.results')
      : (currentCategory === "all" ? t('tool.all') : (CATEGORY_MAP.get(currentCategory)?.name || t('tool.all')));
    byId("toolResultCount").textContent = t('tool.count',{count:tools.length});
    const filter = `${currentCategory}:${query}`;
    if (filter !== catalogFilter) { catalogFilter = filter; catalogLimit = CATALOG_BATCH; }
    reconcileKeyedRows(target, tools.slice(0, catalogLimit), {
      key: (tool) => tool.id,
      signature: (tool) => `${displayLanguage()}:${tool.id}:${Boolean(favoriteFor(tool.id))}:${Boolean(query)}`,
      render: toolCard,
      empty: `<div class="tool-empty"><p data-msg="tool.empty">${escapeHtml(t('tool.empty'))}</p><button class="button-secondary" type="button" data-clear-tool-search data-msg="tool.clear">${escapeHtml(t('tool.clear'))}</button></div>`,
    });
    target.setAttribute("aria-busy", "false");
    const more = byId("toolCatalogMoreBtn");
    if (more) { more.hidden = tools.length <= catalogLimit; more.textContent = t('tool.remaining',{count:Math.max(0, tools.length - catalogLimit)}); }
    bindToolButtons(target);
    syncToolKeyboardHighlight(query ? 0 : -1);
  }

  let toolKbdIndex = -1;
  function syncToolKeyboardHighlight(nextIndex = toolKbdIndex) {
    const cards = [...(byId("toolCatalog")?.querySelectorAll(".tool-card[data-tool-card]") || [])];
    if (!cards.length) {
      toolKbdIndex = -1;
      return null;
    }
    if (nextIndex < 0) toolKbdIndex = -1;
    else toolKbdIndex = Math.max(0, Math.min(cards.length - 1, nextIndex));
    cards.forEach((card, idx) => card.classList.toggle("is-kbd-active", idx === toolKbdIndex));
    return toolKbdIndex >= 0 ? cards[toolKbdIndex] : null;
  }

  function renderShelves() {
    const focused = document.activeElement?.closest(".tool-shelf-chip");
    // Retired tools keep resolving through TOOL_MAP for saved links, but the
    // shelves only advertise tools that are still offered in the catalog.
    const favoriteTools = preferences.favorites
      .map((item) => TOOL_MAP.get(item.tool_id))
      .filter((tool) => tool && CATALOG_TOOL_MAP.has(tool.id));
    const recentTools = preferences.recent
      .map((item) => TOOL_MAP.get(item.tool_id))
      .filter((tool) => tool && CATALOG_TOOL_MAP.has(tool.id));
    const favoriteSection = byId("favoriteToolsSection");
    const recentSection = byId("recentToolsSection");
    favoriteSection?.classList.toggle("hidden", !favoriteTools.length);
    recentSection?.classList.toggle("hidden", !recentTools.length);
    byId("toolsShelves")?.classList.toggle("hidden", !favoriteTools.length && !recentTools.length);
    if (byId("favoriteToolsList")) {
      reconcileKeyedRows(byId("favoriteToolsList"), favoriteTools, {
        key: (tool) => tool.id,
        signature: (tool) => `${displayLanguage()}:${tool.id}:${Boolean(favoriteFor(tool.id)?.pinned)}`,
        render: (tool) => `<button class="tool-shelf-chip" type="button" data-open-tool="${tool.id}" title="${escapeHtml(tool.description)}"><span class="tool-shelf-chip-icon" aria-hidden="true">${toolIconSvg(tool, "ui-icon")}</span><span>${favoriteFor(tool.id)?.pinned ? t('toolRun.pinned')+' ' : ""}${escapeHtml(tool.name)}</span></button>`,
      });
      bindToolButtons(byId("favoriteToolsList"));
    }
    if (byId("recentToolsList")) {
      reconcileKeyedRows(byId("recentToolsList"), recentTools.slice(0, 10), {
        key: (tool) => tool.id,
        render: (tool) => `<button class="tool-shelf-chip" type="button" data-open-tool="${tool.id}" title="${escapeHtml(tool.description)}"><span class="tool-shelf-chip-icon" aria-hidden="true">${toolIconSvg(tool, "ui-icon")}</span><span>${escapeHtml(tool.name)}</span></button>`,
      });
      bindToolButtons(byId("recentToolsList"));
    }
    // A late favorite/history response can remove the chip just restored.
    if (focused && !focused.isConnected && document.activeElement === document.body) {
      shared.cancel();
      byId("toolSearchInput")?.focus({preventScroll:true});
    }
  }

  async function loadPreferences(options = {}) {
    ensureAccountPreferences();
    const key = preferencesCacheKey();
    const fresh = preferencesLoadedAt && Date.now() - preferencesLoadedAt < TOOL_PREFERENCES_TTL_MS;
    if (!options.force && fresh) {
      renderShelves();
      renderCatalog();
      return preferences;
    }
    if (preferencesLoadPromise?.key === key) {
      if (!options.force) return preferencesLoadPromise.promise;
      try { await preferencesLoadPromise.promise; } catch (_) { /* The forced refresh below is authoritative. */ }
    }
    const promise = (async () => {
      try {
        const data = await bridge.apiGet("/api/tools/preferences");
        if (preferencesCacheKey() !== key) return preferences;
        preferences = normalizePreferences(data);
        preferencesLoadedAt = Date.now();
        persistPreferences();
      } catch (error) {
        if (error.code === "membership_required" && !options.allowCached) throw error;
        if (preferencesCacheKey() === key) preferences = readCachedPreferences();
      }
      if (preferencesCacheKey() === key) {
        renderShelves();
        renderCatalog();
        bridge?.onPreferencesChanged?.();
      }
      return preferences;
    })();
    preferencesLoadPromise = { key, promise };
    try {
      return await promise;
    } finally {
      if (preferencesLoadPromise?.promise === promise) preferencesLoadPromise = null;
    }
  }

  async function toggleFavorite(toolId, forcePinned = null) {
    const existing = favoriteFor(toolId);
    const favorite = forcePinned !== null ? true : !existing;
    const pinned = forcePinned !== null ? forcePinned : Boolean(existing?.pinned);
    const toolName = TOOL_MAP.get(toolId)?.name || toolId;
    const applyOptimisticFavorite = () => {
      if (favorite) {
        const rest = preferences.favorites.filter((item) => item.tool_id !== toolId);
        preferences.favorites = [{ tool_id: toolId, pinned, updated_at: new Date().toISOString() }, ...rest];
      } else {
        preferences.favorites = preferences.favorites.filter((item) => item.tool_id !== toolId);
      }
      persistPreferences();
      renderShelves();
      renderCatalog();
      updateWorkbenchActions();
    };
    try {
      const res = await submitOrQueueToolOp({
        kind: "tool_favorite",
        path: "/api/tools/favorite",
        payload: { tool_id: toolId, favorite, pinned },
        label: t('toolRun.favoriteAction',{a:favorite ? t('tool.star') : t('tool.unstar'),b:toolName}),
        refKey: `tool_favorite:${toolId}`,
        applyOptimistic: undefined,
        onOptimistic: applyOptimisticFavorite,
      });
      if (res.queued) {
        setMessage(t('toolRun.queuedFavorites'));
        return;
      }
      await loadPreferences({ force: true });
      updateWorkbenchActions();
    } catch (error) {
      setMessage(error.message, true);
    }
  }

  function updateWorkbenchActions() {
    if (!currentTool) return;
    const favorite = favoriteFor(currentTool.id);
    byId("favoriteToolBtn").textContent = t(favorite ? 'tool.unstar' : 'tool.star');
    byId("pinToolBtn").textContent = favorite?.pinned ? t('toolRun.unpin') : t('tool.pin');
  }

  function renderConfigControls(toolId) {
    const configs = configsFor(toolId);
    return `<details class="tool-config-box"${configs.length ? " open" : ""}>
      <summary class="tool-config-summary"><span data-msg="toolsUI.presets">${escapeHtml(t('toolsUI.presets'))}</span><small>${configs.length ? t('toolRun.savedCount',{a:configs.length}) : t('toolsUI.saveHint')}</small></summary>
      <div class="tool-config-inner">
        <div class="tool-config-save-row"><input id="toolConfigName" maxlength="80" placeholder="${escapeHtml(t('toolsUI.presetName'))}" /><button class="button-secondary" id="saveToolConfigBtn" type="button" data-msg="toolsUI.saveParams">${escapeHtml(t('toolsUI.saveParams'))}</button></div>
        <div class="saved-config-list" id="savedToolConfigList">${configs.map((item) => `<span class="saved-config-chip"><button class="button-ghost" type="button" data-load-config="${item.id}">${escapeHtml(item.name)}</button><button class="button-ghost danger-text" type="button" data-delete-config="${item.id}" aria-label="${escapeHtml(t('toolRun.deleteConfig'))}">${iconSvg("delete")}</button></span>`).join("") || `<small data-msg="toolsUI.noPresets">${escapeHtml(t('toolsUI.noPresets'))}</small>`}</div>
      </div>
    </details>`;
  }

  function collectConfig() {
    const config = {};
    byId("toolWorkbenchBody").querySelectorAll("[data-config]").forEach((field) => {
      config[field.dataset.config] = field.type === "checkbox" ? field.checked : field.value;
    });
    return config;
  }

  function applyConfig(config) {
    Object.entries(config || {}).forEach(([key, value]) => {
      const escapedKey = window.CSS?.escape
        ? window.CSS.escape(key)
        : String(key).replace(/[^a-zA-Z0-9_-]/g, (char) => `\\${char.codePointAt(0).toString(16)} `);
      const field = byId("toolWorkbenchBody").querySelector(`[data-config="${escapedKey}"]`);
      if (!field) return;
      if (field.type === "checkbox") field.checked = Boolean(value);
      else field.value = value;
      if (["qrKind", "qrDynamic", "qrWifiSecurity", "randomEntries"].includes(field.id)) field.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }

  function bindConfigControls() {
    byId("saveToolConfigBtn")?.addEventListener("click", async () => {
      const name = byId("toolConfigName").value.trim();
      if (!name) return setMessage(t('toolsUI.configRequired'), true);
      const config = collectConfig();
      const targetToolId = currentTool.id;
      try {
        const res = await submitOrQueueToolOp({
          kind: "tool_config_save",
          path: "/api/tools/config/save",
          payload: { tool_id: targetToolId, name, config },
          label: t('toolRun.savePreset',{a:name}),
          refKey: `tool_config:${targetToolId}:${name}`,
          onOptimistic: (opId) => {
            preferences.configs = [
              { id: `pending:${opId}`, tool_id: targetToolId, name, config, updated_at: new Date().toISOString(), pending: true },
              ...preferences.configs,
            ];
            persistPreferences();
          },
        });
        if (res.queued) {
          renderCurrentTool();
          setMessage(t('toolRun.queued'));
          return;
        }
        await loadPreferences({ force: true });
        renderCurrentTool();
        setMessage(t('toolRun.saved'));
      } catch (error) { setMessage(error.message, true); }
    });
    byId("savedToolConfigList")?.querySelectorAll("[data-load-config]").forEach((button) => button.addEventListener("click", () => {
      const item = preferences.configs.find((config) => config.id === button.dataset.loadConfig);
      applyConfig(item?.config || {});
      setMessage(t('toolRun.loaded'));
    }));
    byId("savedToolConfigList")?.querySelectorAll("[data-delete-config]").forEach((button) => button.addEventListener("click", async () => {
      const configId = button.dataset.deleteConfig;
      try {
        if (String(configId).startsWith("pending:")) {
          const opId = String(configId).slice("pending:".length);
          const ownerId = String(bridge?.account?.()?.id || "");
          if (ownerId) await bridge?.offlineOutbox?.discard?.(ownerId, opId);
          preferences.configs = preferences.configs.filter((item) => item.id !== configId);
          persistPreferences();
          renderCurrentTool();
          setMessage(t('toolRun.reverted'));
          return;
        }
        const res = await submitOrQueueToolOp({
          kind: "tool_config_delete",
          path: "/api/tools/config/delete",
          payload: { id: configId },
          label: t('toolRun.removePreset'),
          refKey: `tool_config_id:${configId}`,
          onOptimistic: () => {
            preferences.configs = preferences.configs.filter((item) => item.id !== configId);
            persistPreferences();
          },
        });
        if (res.queued) {
          renderCurrentTool();
          setMessage(t('toolRun.deletedLocal'));
          return;
        }
        await loadPreferences({ force: true });
        renderCurrentTool();
        setMessage(t('toolRun.deleted'));
      } catch (error) {
        setMessage(error.message, true);
      }
    }));
  }

  const {
    stopRandomAnimation, renderRandomTool,
  } = createRandomView({
    byId, setMessage, escapeHtml, copyText, renderConfigControls, bindConfigControls,
  });
  const {
    clearDownload, renderFileTool, canvasBlob, releaseBitmap, bitmapFromFile, imageCanvas, renderImageTool,
  } = createFileImageView({
    byId, setMessage, formatBytes, escapeHtml, downloadBlob, copyText, renderConfigControls,
    bindConfigControls,
  });
  const {
    renderTextTool,
  } = createTextView({
    fetchStaticText, byId, saveToolDraft, readToolDraft, clearToolDraft, setMessage, escapeHtml,
    downloadText, copyText, renderConfigControls, bindConfigControls,
  });
  let updateWorkbenchLabels;
  function renderCurrentTool() {
    updateWorkbenchLabels = null;
    disposeRoom();
    cancelActiveUpload(false);
    stopRandomAnimation();
    if (!currentTool) return;
    const workbench = byId("toolWorkbench");
    if (workbench) workbench.dataset.toolLayout = toolLayoutType(currentTool);
    byId("toolWorkbenchCategory").textContent = categoryFor(currentTool).shortName || categoryFor(currentTool).name;
    byId("toolWorkbenchDescription").textContent = currentTool.description;
    setMessage("");
    runToolRenderer(currentTool, {
      text: renderTextTool,
      random: renderRandomTool,
      file: renderFileTool,
      image: renderImageTool,
      temporary: renderTemporaryTool,
    });
    updateWorkbenchLabels = bindMessages(workbench);
    // Replace the translated placeholder after the initial binding pass.
    byId("toolWorkbenchTitle").textContent = currentTool.name;
    updateWorkbenchActions();
  }

  const shared = createSharedTransition();
  const sourceLists = ["toolCatalog", "favoriteToolsList", "recentToolsList"];
  let origin = null;

  function sourceButton(source) {
    if (!sourceLists.includes(source?.list)) return null;
    const button = Array.from(byId(source.list).querySelectorAll("[data-open-tool]"))
      .find(button => button.dataset.openTool === source.id);
    return button?.getClientRects().length && !button.disabled ? button : null;
  }

  function validOrigin(path, entry) {
    return entry && TOOL_MAP.has(entry.id) && path === "/tools/" + entry.id &&
      sourceLists.includes(entry.list) && Number.isFinite(entry.scrollX) && Number.isFinite(entry.scrollY);
  }

  function cardParts(button) {
    return [button?.closest(".tool-card") || button,
      button?.querySelector(".tool-tile-name") || button?.lastElementChild];
  }

  function workbenchParts() {
    return [byId("toolWorkbench"), byId("toolWorkbenchTitle")];
  }

  function enterWorkbench(first) {
    const [panel, title] = workbenchParts();
    // The legacy entrance starts at opacity zero and offsets Last by 6px.
    panel.getAnimations?.().find(a => a.animationName === "dsWorkbenchEnter")?.cancel();
    shared.play(first, panel, title);
  }

  function focusTool() {
    const fields = byId("toolWorkbenchBody").querySelectorAll("input:not([type='hidden']), textarea, select, button");
    const target = Array.from(fields).find(el => !el.disabled && !el.closest("[inert],[aria-hidden=true]") && el.getClientRects().length);
    // The design-system observer would otherwise detach a focused native select.
    if (target?.tagName === "SELECT") enhanceSelect(target);
    const trigger = target?.closest(".ds-select-host")?.querySelector(".ds-select-trigger");
    (trigger || target || byId("closeToolWorkbenchBtn")).focus({preventScroll:true});
  }

  function restoreSource(source, first) {
    const button = sourceButton(source);
    const focus = source.searchFocus || !button ? byId("toolSearchInput") : button;
    focus?.focus({preventScroll:true});
    shared.play(first, ...cardParts(button), true);
  }

  // The router measures before hide() parks the catalogue. Its generation
  // guard runs this callback only after the real route and scroll are restored.
  function captureRoute(path, entry) {
    if (byId("toolsPanel").classList.contains("hidden")) return;
    if (path === "/tools" && origin && currentTool?.id === origin.id) {
      const source = origin;
      const first = shared.capture(source.list + "/" + source.id, ...workbenchParts());
      return () => restoreSource(source, first);
    }
    if (validOrigin(path, entry) && !byId("toolsDashboard").classList.contains("hidden")) {
      const first = shared.capture(entry.list + "/" + entry.id, ...cardParts(sourceButton(entry)));
      return () => {
        focusTool();
        enterWorkbench(first);
      };
    }
  }

  async function openTool(toolId, pushRoute = true, button = null) {
    if (button && (byId("toolsDashboard").classList.contains("hidden") || !button.isConnected)) return;
    // Task 24.1 final blocker: File Transfer has exactly one implementation.
    // The retired Task 14 `temporary-file` workbench (its own uploader, its own
    // `/api/temporary/file/*` calls and its own 500 MB quota) must never render
    // again: both 工具箱 and 我的 route to the canonical Task 22 /transfer page.
    if (toolId === "temporary-file" || toolId === "file-transfer") {
      viewRevision++;
      currentTool = null;
      // Use the canonical transfer entry the toolbox button also uses; the SPA
      // route alone is not enough when the tools panel owns the viewport.
      if (typeof bridge.openTransfer === "function") bridge.openTransfer();
      else bridge.navigate("/transfer");
      return;
    }
    const tool = TOOL_MAP.get(toolId);
    if (!tool) return;
    const list = button && sourceLists.find(id => byId(id)?.contains(button));
    origin = list ? {list, id:tool.id, scrollX:window.scrollX, scrollY:window.scrollY,
      searchFocus:document.activeElement === byId("toolSearchInput")} : null;
    const first = origin && shared.capture(list + "/" + tool.id, ...cardParts(button));
    if (!origin) shared.cancel();
    viewRevision++;
    window.WYJWorkflows?.hide?.({ cancel: true });
    // The route owner has checked access. Reuse the live local editor on
    // return so FileList, selections and unsaved parameters survive a switch.
    const resume = !pushRoute && editorOwner === draftOwner() && currentTool?.id === tool.id &&
      ["file", "image", "text", "random"].includes(tool.category);
    editorOwner = draftOwner();
    lastOpenedToolId = tool.id;
    currentTool = tool;
    const dashboardHadFocus = Boolean(byId("toolsDashboard")?.contains(document.activeElement));
    byId("toolsDashboard").classList.add("hidden");
    byId("toolWorkbench").classList.remove("hidden");
    byId("toolWorkbench").setAttribute("aria-hidden", "false");
    if (resume) {
      updateWorkbenchActions();
      return;
    }
    renderCurrentTool();
    if (pushRoute) {
      bridge.navigate(`/tools/${tool.id}`, origin);
      if (origin) window.scrollTo({top:0, left:0, behavior:"instant"});
    }
    if (pushRoute || dashboardHadFocus) focusTool();
    recordRecentLocally(tool.id);
    syncRecentLatest(tool.id);
    if (origin) enterWorkbench(first);
  }

  function closeWorkbench(pushRoute = true) {
    const source = pushRoute && origin && currentTool?.id === origin.id ? origin : null;
    const first = source && shared.capture(source.list + "/" + source.id, ...workbenchParts());
    origin = null;
    viewRevision++;
    disposeRoom();
    cancelActiveUpload(false);
    stopRandomAnimation();
    const closedToolId = currentTool?.id || lastOpenedToolId;
    const workbenchHadFocus = Boolean(byId("toolWorkbench")?.contains(document.activeElement));
    currentTool = null;
    clearDownload();
    byId("toolWorkbench").classList.add("hidden");
    byId("toolWorkbench").setAttribute("aria-hidden", "true");
    byId("toolsDashboard").classList.remove("hidden");
    if (pushRoute) bridge.navigate("/tools");
    if (source) {
      window.scrollTo({left:source.scrollX, top:source.scrollY, behavior:"instant"});
      restoreSource(source, first);
    } else if ((pushRoute || workbenchHadFocus) && !byId("toolsPanel")?.classList.contains("hidden")) {
      const escaped = closedToolId && window.CSS?.escape ? window.CSS.escape(closedToolId) : closedToolId;
      const cardBtn = escaped ? byId("toolCatalog")?.querySelector(`[data-tool-card="${escaped}"] .tool-open`) : null;
      (cardBtn || byId("toolSearchInput"))?.focus?.({ preventScroll: true });
    }
  }

  async function show(path = "/tools", options = {}) {
    const revision = ++viewRevision;
    const cachedAccount = bridge.account?.() || {};
    const localAllowed = Boolean(
      cachedAccount.is_admin
      || cachedAccount.role === "super_admin"
      || (Array.isArray(cachedAccount.entitlements) && cachedAccount.entitlements.includes("tools_access")),
    );
    const shouldVerifyBackground = !options.access && !options.offline && localAllowed;
    const access = options.access || (options.offline || shouldVerifyBackground ? null : await bridge.apiGet("/api/tools/access"));
    if (revision !== viewRevision) return;
    const applyMembershipStatus = (resolvedAccount) => {
      const targetAccount = resolvedAccount || bridge.account?.() || {};
      const summary = targetAccount.membership_summary || {};
      const membershipText = summary.code === 'free' ? t('home.standard') : summary.permanent
        ? t('toolRun.lifetime',{a:summary.name})
        : `${summary.name || t('toolRun.plan')}${summary.expires_at ? t('toolRun.expiry',{a:bridge.formatDate(summary.expires_at)}) : ""}`;
      const statusEl = byId("toolsMembershipStatus");
      if (statusEl) {
        statusEl.dataset.offline = String(Boolean(options.offline));
        statusEl.textContent = options.offline ? t('toolRun.offline',{a:membershipText}) : membershipText;
      }
    };
    applyMembershipStatus(access?.account || cachedAccount);
    if (shouldVerifyBackground) {
      void bridge.apiGet("/api/tools/access").then((remoteAccess) => {
        if (revision !== viewRevision) return;
        if (remoteAccess?.account) applyMembershipStatus(remoteAccess.account);
      }).catch(() => {});
    }
    byId("toolsPanel").classList.remove("hidden");
    byId("toolsPanel").setAttribute("aria-hidden", "false");
    window.WYJWorkflows?.setAccess?.(options);
    if (window.WYJWorkflows?.matches?.(path)) {
      byId("toolsDashboard").classList.add("hidden");
      byId("toolWorkbench").classList.add("hidden");
      byId("toolWorkbench").setAttribute("aria-hidden", "true");
      await window.WYJWorkflows.show(path, options);
      return;
    }
    window.WYJWorkflows?.hide?.({ cancel: true });
    ensureAccountPreferences();
    renderShelves();
    renderCategories();
    renderCatalog();
    if (options.offline) {
      preferences = readCachedPreferences();
      renderShelves();
      renderCatalog();
      bridge?.onPreferencesChanged?.();
    } else {
      // Refresh remote preferences without blocking initial catalog interactivity.
      void loadPreferences({ allowCached: true }).catch(() => {});
    }
    if (revision !== viewRevision) return;
    const match = path.match(/^\/tools\/([a-z0-9_-]+)$/);
    if (match && TOOL_MAP.has(match[1])) {
      await openTool(match[1], false);
      // A reload can recover the source identity, never old screen geometry.
      if (currentTool?.id === match[1] && validOrigin(path, options.toolOrigin)) origin = options.toolOrigin;
    } else closeWorkbench(false);
  }

  function prefetchPreferences() {
    if (!bridge?.isAuthenticated?.()) return;
    void loadPreferences({ allowCached: true }).catch(() => {});
  }

  function hide() {
    shared.cancel();
    origin = null;
    window.clearTimeout(catalogSearchTimer);
    catalogSearchTimer = 0;
    stopRandomAnimation();
    byId("toolCatalog")?.setAttribute("aria-busy", "false");
    viewRevision++;
    disposeRoom();
    cancelActiveUpload(false);
    window.WYJWorkflows?.hide?.({ cancel: true });
    byId("toolsPanel")?.classList.add("hidden");
    byId("toolsPanel")?.setAttribute("aria-hidden", "true");
    catalogRows.park();
  }

  let catalogBound = false;
  function init(context) {
    bridge = context;
    ensureAccountPreferences();
    bridge?.onPreferencesChanged?.();
    if (catalogBound) {
      window.WYJWorkflows?.init?.(context);
      return;
    }
    catalogBound = true;
    byId("toolCatalogMoreBtn")?.addEventListener("click", () => { catalogLimit += CATALOG_BATCH; renderCatalog(); });
    let browse;
    const applyQuery = () => {
      window.clearTimeout(catalogSearchTimer);
      catalogSearchTimer = 0;
      const searching = Boolean(byId("toolSearchInput").value.trim());
      if (searching && !browse) {
        browse = { category: currentCategory, limit: catalogLimit, top: window.scrollY, left: byId("toolCategoryList").scrollLeft };
      }
      currentCategory = searching ? "all" : browse?.category || currentCategory;
      if (!searching && browse) {
        catalogFilter = currentCategory + ":";
        catalogLimit = browse.limit;
      }
      renderCategories();
      renderCatalog();
      if (!searching && browse) {
        byId("toolCategoryList").scrollLeft = browse.left;
        window.scrollTo({ top: browse.top, behavior: "instant" });
        browse = null;
      }
    };
    const queueSearch = (event) => {
      if (event.isComposing) return;
      window.clearTimeout(catalogSearchTimer);
      byId("toolCatalog")?.setAttribute("aria-busy", "true");
      catalogSearchTimer = window.setTimeout(applyQuery, 80);
    };
    const clearSearch = () => {
      const input = byId("toolSearchInput");
      if (!input) return;
      input.value = "";
      applyQuery();
      input.focus({ preventScroll: true });
    };
    document.addEventListener('aeris-language-change', () => {
      renderShelves();
      renderCategories();
      renderCatalog();
      if (currentTool) {
        updateWorkbenchLabels?.();
        byId('toolWorkbenchCategory').textContent = categoryFor(currentTool).shortName;
        byId('toolWorkbenchTitle').textContent = currentTool.name;
        byId('toolWorkbenchDescription').textContent = currentTool.description;
      }
    });
    byId("toolSearchClearBtn")?.addEventListener("click", clearSearch);
    byId("toolCatalog")?.addEventListener("click", (event) => {
      if (event.target.closest("[data-clear-tool-search]")) clearSearch();
    });
    byId("toolSearchInput")?.addEventListener("input", queueSearch);
    byId("toolSearchInput")?.addEventListener("compositionend", queueSearch);
    byId("toolSearchInput")?.addEventListener("keydown", (event) => {
      if (event.isComposing) return;
      if (catalogSearchTimer && ["Enter", "ArrowUp", "ArrowDown"].includes(event.key)) applyQuery();
      if (event.key === "Escape" && byId("toolSearchInput")?.value) {
        event.preventDefault();
        clearSearch();
        return;
      }
      const cards = [...(byId("toolCatalog")?.querySelectorAll(".tool-card[data-tool-card]") || [])];
      if (!cards.length) return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        const active = syncToolKeyboardHighlight(toolKbdIndex < 0 ? 0 : (toolKbdIndex + 1) % cards.length);
        active?.scrollIntoView?.({ block: "nearest" });
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        const active = syncToolKeyboardHighlight(toolKbdIndex <= 0 ? cards.length - 1 : toolKbdIndex - 1);
        active?.scrollIntoView?.({ block: "nearest" });
      } else if (event.key === "Enter") {
        const chosen = cards[Math.max(0, toolKbdIndex)]?.querySelector(".tool-open");
        if (chosen) {
          event.preventDefault();
          openTool(chosen.dataset.openTool, true, chosen);
        }
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.isComposing) return;
      if (event.key === "Escape") {
        const panel = byId("toolsPanel");
        const workbench = byId("toolWorkbench");
        if (!panel || panel.classList.contains("hidden") || !workbench || workbench.classList.contains("hidden")) return;
        if (document.querySelector(".modal-layer:not(.hidden)")) return;
        if (document.activeElement?.tagName === "SELECT") return;
        event.preventDefault();
        closeWorkbench(true);
        return;
      }
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      const dash = byId("toolsDashboard");
      const panel = byId("toolsPanel");
      if (!panel || panel.classList.contains("hidden") || !dash || dash.classList.contains("hidden")) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || document.activeElement?.isContentEditable) return;
      if (document.querySelector(".modal-layer:not(.hidden)")) return;
      event.preventDefault();
      byId("toolSearchInput")?.focus({ preventScroll: true });
    });
    byId("toolCategoryList")?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-tool-category]");
      if (!button) return;
      window.clearTimeout(catalogSearchTimer);
      const next = button.dataset.toolCategory;
      currentCategory = next === "all" ? "all" : (currentCategory === next ? "all" : next);
      renderCategories(); renderCatalog();
    });
    byId("closeToolWorkbenchBtn")?.addEventListener("click", () => closeWorkbench(true));
    byId("favoriteToolBtn")?.addEventListener("click", () => currentTool && toggleFavorite(currentTool.id));
    byId("pinToolBtn")?.addEventListener("click", () => currentTool && toggleFavorite(currentTool.id, !Boolean(favoriteFor(currentTool.id)?.pinned)));
    byId("clearToolHistoryBtn")?.addEventListener("click", async () => {
      try {
        const res = await submitOrQueueToolOp({
          kind: "tool_history_clear",
          path: "/api/tools/history/clear",
          payload: {},
          label: t('toolRun.clearRecent'),
          refKey: "tool_history_clear",
          onOptimistic: () => {
            preferences.recent = [];
            persistPreferences();
            renderShelves();
          },
        });
        if (res.queued) {
          setMessage(t('toolRun.clearedLocal'));
          return;
        }
        await loadPreferences({ force: true });
        setMessage(t('toolRun.recentCleared'));
      } catch (error) {
        setMessage(error.message, true);
      }
    });
    window.WYJWorkflows?.init?.(context);
  }

  // Only public catalogue metadata; permission checks remain in the route owner.
  function prepare() { renderCategories(); renderCatalog(); }

  window.WYJTools = {
    init,
    // Browser regressions navigate between full documents. The module object
    // exists before app.js has restored the canonical account; API-backed
    // tools are ready only after both the bridge and authenticated account do.
    isReady: () => Boolean(bridge?.isAuthenticated?.()),
    prepare,
    prefetchPreferences,
    captureRoute,
    show,
    hide,
    clearWorkspace() {
      shared.cancel();
      origin = null;
      editorOwner = "";
      currentTool = null;
      clearDownload();
      lastOpenedToolId = "";
      updateWorkbenchLabels = null;
      byId("toolWorkbenchBody")?.replaceChildren();
    },
    backRoom: () => activeRoom?.back() ?? false,
    openTool,
    closeWorkbench,
    searchTools,
    getSummary,
    tools: TOOLS,
    catalogTools: CATALOG_TOOLS,
    test: { buildWifiPayload, buildVcardPayload },
  };

  function shareUrl(type, id) {
    return `${location.origin}/share/${type}/${encodeURIComponent(id)}`;
  }

  let temporaryCapabilitiesPromise = null;
  function temporaryCapabilities(refresh = false) {
    if (refresh || !temporaryCapabilitiesPromise) {
      temporaryCapabilitiesPromise = bridge.requestJsonGet("/api/temporary/capabilities", {
        authenticated: false,
        timeoutMs: 8000,
      }).then((data) => ({ ...data, available: true })).catch((error) => ({
        available: false,
        error_code: String(error?.code || "temporary_capabilities_unavailable"),
        cloud_reads: false,
        cloud_upload: false,
        temporary_primary: false,
        limits: { file_bytes: TEMP_FILE_MAX_BYTES, video_bytes: TEMP_VIDEO_MAX_BYTES },
      }));
    }
    return temporaryCapabilitiesPromise;
  }

  function temporaryCommonFields(defaultMinutes = 60) {
    return `<div class="tool-options">
      <label><span data-msg="toolsUI.duration">${escapeHtml(t('toolsUI.duration'))}</span><input id="tempMinutes" data-config="minutes" type="number" min="1" max="10080" value="${defaultMinutes}" /></label>
      <label><span data-msg="toolsUI.pass">${escapeHtml(t('toolsUI.pass'))}</span><input id="tempPassword" type="password" maxlength="128" autocomplete="new-password" /></label>
      <label class="admin-checkbox"><input id="tempDestroy" data-config="destroy" type="checkbox" /> ${escapeHtml(t('toolsUI.destroy'))}</label>
    </div>`;
  }

  function renderTemporaryResult(container, label, value, qrValue = "") {
    container.innerHTML = "";
    const title = document.createElement("strong"); title.textContent = label;
    const code = document.createElement("code"); code.textContent = value;
    const copy = document.createElement("button"); copy.type = "button"; copy.textContent = t('common.copy'); copy.addEventListener("click", () => copyText(value, copy));
    container.append(title, code, copy);
    if (qrValue) { const qr = document.createElement("div"); qr.className = "temporary-qr-output"; container.appendChild(qr); showQrCode(qr, qrValue); }
  }

  function renderTemporaryText(tool) {
    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form temporary-tool-form" data-workspace-kind="temporary-text">
      <div class="temporary-split-grid">
        <div class="temporary-card temporary-input-card">
          <div class="tool-pane-head"><span data-msg="toolsUI.expiry">${escapeHtml(t('toolsUI.expiry'))}</span><small data-msg="toolsUI.limit">${escapeHtml(t('toolsUI.limit'))}</small></div>
          <label class="tool-wide"><span data-msg="share.text">${escapeHtml(t('share.text'))}</span><textarea id="tempContent" maxlength="102400"></textarea></label>
          ${temporaryCommonFields(60)}
          <label><span data-msg="toolsUI.views">${escapeHtml(t('toolsUI.views'))}</span><input id="tempMaxViews" data-config="maxViews" type="number" min="1" max="1000" value="10" /></label>
          <div class="tool-command-row"><button class="primary" id="createTempBtn" type="button" data-msg="toolsUI.create">${escapeHtml(t('toolsUI.create'))}</button></div>
        </div>
        <div class="temporary-card temporary-output-card">
          <div class="tool-pane-head"><span data-msg="toolsUI.link">${escapeHtml(t('toolsUI.link'))}</span><small data-msg="toolsUI.expire">${escapeHtml(t('toolsUI.expire'))}</small></div>
          <div class="temporary-result" id="temporaryResult"><span class="temporary-result-empty" data-msg="toolsUI.linkHint">${escapeHtml(t('toolsUI.linkHint'))}</span></div>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;
    const tempDraftId = `tool:temporary:${tool.id}`;
    const attempt = createStableAttemptTracker();
    const saveTempTextDraft = () => {
      const content = byId("tempContent")?.value || "";
      if (!content) { clearToolDraft(tempDraftId); return; }
      saveToolDraft(tempDraftId, "temporary_text", {
        content,
        minutes: byId("tempMinutes")?.value || "60",
        maxViews: byId("tempMaxViews")?.value || "10",
        destroy: Boolean(byId("tempDestroy")?.checked),
      }, t('toolRun.textDraft'), { ttlMs: 24 * 60 * 60 * 1000 });
    };
    const savedTempDraft = readToolDraft(tempDraftId)?.data;
    if (savedTempDraft) {
      if (typeof savedTempDraft.content === "string") byId("tempContent").value = savedTempDraft.content;
      if (savedTempDraft.minutes) byId("tempMinutes").value = String(savedTempDraft.minutes);
      if (savedTempDraft.maxViews) byId("tempMaxViews").value = String(savedTempDraft.maxViews);
      if (typeof savedTempDraft.destroy === "boolean") byId("tempDestroy").checked = savedTempDraft.destroy;
      setMessage(t('toolRun.restoredText'));
    }
    ["tempContent", "tempMinutes", "tempMaxViews", "tempDestroy"].forEach((fid) => {
      byId(fid)?.addEventListener(fid === "tempDestroy" ? "change" : "input", () => {
        attempt.reset();
        saveTempTextDraft();
      });
    });
    byId("createTempBtn").addEventListener("click", (event) => withButtonPending(event.currentTarget, t('toolRun.working'), async () => {
      try {
        const data = await bridge.api("/api/temporary/text", {
          content: byId("tempContent").value, password: byId("tempPassword").value,
          minutes: byId("tempMinutes").value, max_views: byId("tempMaxViews").value,
          destroy_after_read: byId("tempDestroy").checked,
        }, { headers: { "X-Idempotency-Key": attempt.current() } });
        attempt.reset();
        clearToolDraft(tempDraftId);
        const url = shareUrl("text", data.share.id); renderTemporaryResult(byId("temporaryResult"), t('transfer.url'), url, url); setMessage(t('toolRun.valid',{a:bridge.formatDate(data.share.expires_at)}));
      } catch (error) { setMessage(`${error.message}${byId("tempContent").value ? t('toolRun.kept') : ""}`, true); }
    }));
    bindConfigControls();
  }

  function cancelActiveUpload(showMessage = true) {
    if (!activeUploadController) return;
    activeUploadController.silentCancel = !showMessage;
    activeUploadController.abort();
    activeUploadController = null;
    if (showMessage) setMessage(t('toolRun.cancelled'));
  }

  function renderTemporaryClipboard(tool) {
    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form temporary-tool-form" data-workspace-kind="temporary-clipboard">
      <div class="temporary-split-grid">
        <section class="temporary-card temporary-send-card" aria-label="${escapeHtml(t('toolsUI.send'))}">
          <div class="tool-pane-head"><span data-msg="toolsUI.sender">${escapeHtml(t('toolsUI.sender'))}</span><small data-msg="toolsUI.six">${escapeHtml(t('toolsUI.six'))}</small></div>
          <label class="tool-wide"><span data-msg="toolsUI.toSend">${escapeHtml(t('toolsUI.toSend'))}</span><textarea id="tempContent" maxlength="102400"></textarea></label>
          <div class="tool-options"><label><span data-msg="toolsUI.duration">${escapeHtml(t('toolsUI.duration'))}</span><input id="tempMinutes" data-config="minutes" type="number" min="1" max="10080" value="10" /></label><label class="admin-checkbox"><input id="tempDestroy" data-config="destroy" type="checkbox" checked /> ${escapeHtml(t('toolsUI.destroy'))}</label></div>
          <div class="tool-command-row"><button class="primary" id="createTempBtn" type="button" data-msg="toolsUI.generateCode">${escapeHtml(t('toolsUI.generateCode'))}</button></div>
          <div class="temporary-result" id="temporaryResult"><span class="temporary-result-empty" data-msg="toolsUI.generatedHint">${escapeHtml(t('toolsUI.generatedHint'))}</span></div>
        </section>
        <section class="temporary-card temporary-read-card" aria-label="${escapeHtml(t('toolsUI.clipboard'))}">
          <div class="tool-pane-head"><span data-msg="toolsUI.recipient">${escapeHtml(t('toolsUI.recipient'))}</span><small data-msg="toolsUI.cross">${escapeHtml(t('toolsUI.cross'))}</small></div>
          <div class="temporary-inline-action">
            <label><span data-msg="toolsUI.code">${escapeHtml(t('toolsUI.code'))}</span><input id="clipboardReadCode" inputmode="numeric" maxlength="6" placeholder="${escapeHtml(t('toolsUI.sixHint'))}" /></label>
            <button class="primary" id="readClipboardBtn" type="button" data-msg="toolsUI.read">${escapeHtml(t('toolsUI.read'))}</button>
          </div>
          <pre class="share-output" id="clipboardReadOutput" data-msg="toolsUI.codeHint">${escapeHtml(t('toolsUI.codeHint'))}</pre>
        </section>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;
    const clipDraftId = `tool:temporary:${tool.id}`;
    const clipAttempt = createStableAttemptTracker();
    const saveClipDraft = () => {
      const content = byId("tempContent")?.value || "";
      if (!content) { clearToolDraft(clipDraftId); return; }
      saveToolDraft(clipDraftId, "temporary_clipboard", {
        content,
        minutes: byId("tempMinutes")?.value || "10",
        destroy: Boolean(byId("tempDestroy")?.checked),
      }, t('toolRun.clipboardDraft'), { ttlMs: 24 * 60 * 60 * 1000 });
    };
    const savedClipDraft = readToolDraft(clipDraftId)?.data;
    if (savedClipDraft) {
      if (typeof savedClipDraft.content === "string") byId("tempContent").value = savedClipDraft.content;
      if (savedClipDraft.minutes) byId("tempMinutes").value = String(savedClipDraft.minutes);
      if (typeof savedClipDraft.destroy === "boolean") byId("tempDestroy").checked = savedClipDraft.destroy;
      setMessage(t('toolRun.restoredClip'));
    }
    ["tempContent", "tempMinutes", "tempDestroy"].forEach((fid) => {
      byId(fid)?.addEventListener(fid === "tempDestroy" ? "change" : "input", () => {
        clipAttempt.reset();
        saveClipDraft();
      });
    });
    byId("createTempBtn").addEventListener("click", (event) => withButtonPending(event.currentTarget, t('toolRun.working'), async () => {
      try {
        const data = await bridge.api("/api/temporary/clipboard", {
          content: byId("tempContent").value,
          minutes: byId("tempMinutes").value,
          destroy_after_read: byId("tempDestroy").checked,
        }, { headers: { "X-Idempotency-Key": clipAttempt.current() } });
        clipAttempt.reset();
        clearToolDraft(clipDraftId);
        const url = shareUrl("clipboard", data.clipboard.code); renderTemporaryResult(byId("temporaryResult"), t('toolRun.connection'), data.clipboard.code, url); setMessage(t('toolRun.valid',{a:bridge.formatDate(data.clipboard.expires_at)}));
      } catch (error) { setMessage(`${error.message}${byId("tempContent").value ? t('toolRun.kept') : ""}`, true); }
    }));
    byId("readClipboardBtn").addEventListener("click", (event) => withButtonPending(event.currentTarget, t('account.fetch'), async () => {
      try { const data = await bridge.publicApi("/api/share/clipboard/read", { code: byId("clipboardReadCode").value }); byId("clipboardReadOutput").textContent = data.clipboard.content; setMessage(data.clipboard.destroyed ? t('toolRun.destroyed') : t('toolRun.read')); }
      catch (error) { setMessage(error.message, true); }
    }));
    bindConfigControls();
  }

  function qrStructuredFields(kind) {
    if (kind === "url") return `<label class="tool-wide"><span>${escapeHtml(t('toolRun.url'))}</span><input id="qrUrl" data-config="url" inputmode="url" placeholder="https://example.com" /></label>`;
    if (kind === "wifi") return `<div class="tool-options tool-wide">
      <label><span>${escapeHtml(t('toolRun.ssid'))}</span><input id="qrWifiName" data-config="wifiName" maxlength="128" /></label>
      <label><span>${escapeHtml(t('toolRun.security'))}</span><select id="qrWifiSecurity" data-config="wifiSecurity"><option value="WPA">WPA/WPA2/WPA3</option><option value="WEP">WEP</option><option value="nopass">${escapeHtml(t('toolRun.none'))}</option></select></label>
      <label id="qrWifiPasswordField"><span>${escapeHtml(t('toolRun.wifi'))}</span><input id="qrWifiPassword" data-config="wifiPassword" type="password" maxlength="128" autocomplete="new-password" /></label>
      <label class="admin-checkbox"><input id="qrWifiHidden" data-config="wifiHidden" type="checkbox" /> ${escapeHtml(t('toolRun.hidden'))}</label>
    </div>`;
    if (kind === "contact") return `<div class="tool-options tool-wide">
      <label><span>${escapeHtml(t('toolRun.family'))}</span><input id="qrContactFamily" data-config="contactFamily" maxlength="80" /></label>
      <label><span>${escapeHtml(t('toolRun.given'))}</span><input id="qrContactGiven" data-config="contactGiven" maxlength="80" /></label>
      <label><span>${escapeHtml(t('toolRun.display'))}</span><input id="qrContactDisplay" data-config="contactDisplay" maxlength="160" /></label>
      <label><span>${escapeHtml(t('panel.phone'))}</span><input id="qrContactPhone" data-config="contactPhone" inputmode="tel" maxlength="50" /></label>
      <label><span>${escapeHtml(t('toolRun.email'))}</span><input id="qrContactEmail" data-config="contactEmail" inputmode="email" maxlength="254" /></label>
      <label><span>${escapeHtml(t('toolRun.company'))}</span><input id="qrContactOrg" data-config="contactOrg" maxlength="100" /></label>
      <label><span>${escapeHtml(t('toolRun.job'))}</span><input id="qrContactTitle" data-config="contactTitle" maxlength="100" /></label>
      <label><span>${escapeHtml(t('toolRun.street'))}</span><input id="qrContactStreet" data-config="contactStreet" maxlength="180" /></label>
      <label><span>${escapeHtml(t('toolRun.city'))}</span><input id="qrContactCity" data-config="contactCity" maxlength="80" /></label>
      <label><span>${escapeHtml(t('toolRun.state'))}</span><input id="qrContactRegion" data-config="contactRegion" maxlength="80" /></label>
      <label><span>${escapeHtml(t('toolRun.postal'))}</span><input id="qrContactPostal" data-config="contactPostal" maxlength="30" /></label>
      <label><span>${escapeHtml(t('toolRun.country'))}</span><input id="qrContactCountry" data-config="contactCountry" maxlength="80" /></label>
      <label class="tool-wide"><span>${escapeHtml(t('toolRun.site'))}</span><input id="qrContactUrl" data-config="contactUrl" inputmode="url" maxlength="500" /></label>
      <label class="tool-wide"><span>${escapeHtml(t('toolRun.note'))}</span><textarea id="qrContactNote" data-config="contactNote" maxlength="500"></textarea></label>
    </div>`;
    return `<label class="tool-wide"><span data-msg="trial.content">${escapeHtml(t('trial.content'))}</span><textarea id="qrText" data-config="text" maxlength="3000"></textarea></label>`;
  }

  function temporaryQrContent(kind) {
    if (kind === "url") {
      const value = byId("qrUrl").value.trim();
      let url;
      try { url = new URL(value); } catch (_error) { throw new Error(t('toolRun.fullUrl')); }
      if (!["http:", "https:"].includes(url.protocol)) throw new Error(t('toolRun.protocol'));
      return url.href;
    }
    if (kind === "wifi") return buildWifiPayload({
      name: byId("qrWifiName").value,
      security: byId("qrWifiSecurity").value,
      password: byId("qrWifiPassword").value,
      hidden: byId("qrWifiHidden").checked,
    });
    if (kind === "contact") return buildVcardPayload({
      family: byId("qrContactFamily").value,
      given: byId("qrContactGiven").value,
      display: byId("qrContactDisplay").value,
      phone: byId("qrContactPhone").value,
      email: byId("qrContactEmail").value,
      organization: byId("qrContactOrg").value,
      title: byId("qrContactTitle").value,
      street: byId("qrContactStreet").value,
      city: byId("qrContactCity").value,
      region: byId("qrContactRegion").value,
      postal: byId("qrContactPostal").value,
      country: byId("qrContactCountry").value,
      website: byId("qrContactUrl").value,
      note: byId("qrContactNote").value,
    });
    const value = byId("qrText").value.trim();
    if (!value) throw new Error(t('toolRun.qrContent'));
    return value;
  }

  function renderTemporaryQr(tool) {
    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form temporary-tool-form" data-workspace-kind="temporary-qr">
      <div class="tool-studio-grid">
        <div class="tool-studio-controls">
          <label><span data-msg="toolsUI.qrType">${escapeHtml(t('toolsUI.qrType'))}</span><select id="qrKind" data-config="kind"><option value="text" data-msg="search.text">${escapeHtml(t('search.text'))}</option><option value="url">URL</option><option value="wifi">Wi-Fi</option><option value="contact">${escapeHtml(t('toolRun.contact'))}</option></select></label>
          <div class="tool-wide" id="qrStructuredFields"></div>
          <label class="admin-checkbox"><input id="qrDynamic" data-config="dynamic" type="checkbox" /> ${escapeHtml(t('toolsUI.linkTemporary'))}</label>
          <div class="tool-wide hidden" id="qrDynamicOptions">${temporaryCommonFields(60)}
            <label><span data-msg="toolsUI.views">${escapeHtml(t('toolsUI.views'))}</span><input id="tempMaxViews" data-config="maxViews" type="number" min="1" max="1000" value="10" /></label>
          </div>
          <div class="tool-command-row"><button class="primary" id="createTempBtn" type="button" data-msg="toolsUI.qr">${escapeHtml(t('toolsUI.qr'))}</button></div>
        </div>
        <div class="tool-studio-stage">
          <div class="tool-pane-head"><span data-msg="toolsUI.qrPreview">${escapeHtml(t('toolsUI.qrPreview'))}</span><small data-msg="toolsUI.qrLocal">${escapeHtml(t('toolsUI.qrLocal'))}</small></div>
          <div class="temporary-result tool-qr-stage" id="temporaryResult"><span class="image-preview-placeholder" data-msg="toolsUI.qrHint">${escapeHtml(t('toolsUI.qrHint'))}</span></div>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;
    const qrDraftId = `tool:temporary:${tool.id}`;
    const qrAttempt = createStableAttemptTracker();
    const saveQrDraft = () => {
      const fields = {};
      byId("toolWorkbenchBody")?.querySelectorAll("[data-config]").forEach((field) => {
        const key = field.dataset.config;
        if (!key || /password/i.test(key)) return;
        fields[key] = field.type === "checkbox" ? Boolean(field.checked) : String(field.value || "");
      });
      const hasContent = Boolean(fields.url || fields.text || fields.wifiName || fields.contactFamily || fields.contactGiven || fields.contactDisplay || fields.contactPhone || fields.contactEmail);
      if (!hasContent) { clearToolDraft(qrDraftId); return; }
      saveToolDraft(qrDraftId, "temporary_qr", fields, t('toolRun.qrDraft'), { ttlMs: 24 * 60 * 60 * 1000 });
    };
    const bindQrFieldDrafts = () => {
      byId("qrStructuredFields")?.querySelectorAll("input, textarea, select").forEach((el) => {
        el.addEventListener(el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "input", () => {
          qrAttempt.reset();
          saveQrDraft();
        });
      });
    };
    const updateFields = () => {
      byId("qrStructuredFields").innerHTML = qrStructuredFields(byId("qrKind").value);
      const security = byId("qrWifiSecurity");
      if (security) {
        const updatePassword = () => {
          const open = security.value !== "nopass";
          byId("qrWifiPassword").disabled = !open;
          byId("qrWifiPasswordField").classList.toggle("field-disabled", !open);
        };
        security.addEventListener("change", updatePassword);
        updatePassword();
      }
      bindQrFieldDrafts();
    };
    const updateDynamic = () => byId("qrDynamicOptions").classList.toggle("hidden", !byId("qrDynamic").checked);
    byId("qrKind").addEventListener("change", () => { qrAttempt.reset(); updateFields(); saveQrDraft(); });
    byId("qrDynamic").addEventListener("change", () => { qrAttempt.reset(); updateDynamic(); saveQrDraft(); });
    const savedQrDraft = readToolDraft(qrDraftId)?.data;
    if (savedQrDraft?.kind) {
      byId("qrKind").value = savedQrDraft.kind;
    }
    updateFields();
    if (savedQrDraft) {
      if (typeof savedQrDraft.dynamic === "boolean") byId("qrDynamic").checked = savedQrDraft.dynamic;
      applyConfig(savedQrDraft);
      setMessage(t('toolRun.restoredQr'));
    }
    updateDynamic();
    byId("createTempBtn").addEventListener("click", async () => {
      try {
        const kind = byId("qrKind").value;
        const content = temporaryQrContent(kind);
        if (byId("qrDynamic").checked) {
          const data = await bridge.api("/api/temporary/qr", { content, kind, password: byId("tempPassword").value, minutes: byId("tempMinutes").value, max_views: byId("tempMaxViews").value, destroy_after_read: byId("tempDestroy").checked }, { headers: { "X-Idempotency-Key": qrAttempt.current() } });
          qrAttempt.reset();
          clearToolDraft(qrDraftId);
          const url = shareUrl("qr", data.share.id); renderTemporaryResult(byId("temporaryResult"), t('toolRun.dynamic'), url, url); setMessage(t('toolRun.expires',{a:bridge.formatDate(data.share.expires_at)}));
        } else {
          renderTemporaryResult(byId("temporaryResult"), t('toolRun.qr'), content, content); setMessage(t('toolRun.static'));
        }
      } catch (error) { setMessage(error.message, true); }
    });
    bindConfigControls();
  }

  function disposeRoom() {
    activeRoom?.dispose();
    activeRoom = null;
  }

  function renderTemporaryRoom(tool) {
    const body = byId("toolWorkbenchBody");
    body.innerHTML = '<div id="roomWorkspace" data-workspace-kind="temporary-room"></div>' + renderConfigControls(tool.id);
    activeRoom = mountTemporaryRoom({ root: byId("roomWorkspace"), bridge, showQrCode });
    bindConfigControls();
  }

  function renderTemporaryTool(tool) {
    if (tool.id === "temporary-text") renderTemporaryText(tool);
    else if (tool.id === "temporary-clipboard") renderTemporaryClipboard(tool);
    else if (tool.id === "temporary-qr") renderTemporaryQr(tool);
    else renderTemporaryRoom(tool);
  }

  function showShareViewer(path) {
    disposeRoom();
    cancelActiveUpload(false);
    const match = path.match(/^\/share\/(text|file|clipboard|qr|room)\/([^/?#]+)/);
    if (!match) return false;
    const [, type, rawId] = match;
    if (type !== "room") return showTemporaryShare(type, rawId);
    const viewer = byId("shareViewer");
    viewer.removeAttribute("data-share-type");
    viewer.removeAttribute("data-open");
    viewer.classList.remove("hidden");
    viewer.setAttribute("aria-hidden", "false");
    byId("shareViewerTitle").textContent = t('toolRun.invitation');
    byId("shareViewerMeta").textContent = "";
    byId("shareViewerMessage").textContent = "";
    byId("sharePasswordField").classList.add("hidden");
    byId("openShareBtn").hidden = true;
    byId("openShareBtn").onclick = null;
    const output = byId("shareViewerOutput");
    output.replaceChildren();
    output.classList.add("hidden");
    const root = byId("shareViewerExtra");
    root.replaceChildren();
    let id;
    try { id = decodeURIComponent(rawId); } catch { id = ""; }
    if (!/^[a-zA-Z0-9_-]{16,80}$/.test(id)) {
      byId("shareViewerMessage").textContent = t('toolRun.incomplete');
      return true;
    }
    activeRoom = mountTemporaryRoom({ root, bridge, showQrCode, shareId: id });
    return true;
  }

  window.WYJTools.onOutboxSynced = (row) => {
    if (!row || !["tool_favorite", "tool_recent", "tool_history_clear", "tool_config_save", "tool_config_delete"].includes(row.kind)) return;
    if (bridge?.isAuthenticated?.()) {
      void loadPreferences({ force: true }).then(() => {
        if (currentTool) {
          updateWorkbenchActions();
          if (!activeRoom) renderCurrentTool();
        }
      }).catch(() => {});
    }
  };

  window.WYJTools.showShareViewer = showShareViewer;
  window.WYJTools.primitives = Object.freeze({
    runTextOperation,
    parseCsv,
    csvString,
    validateCsvTable,
    decodeLocalText,
    zipBlob,
    bitmapFromFile,
    imageCanvas,
    canvasBlob,
    stripJpegMetadata,
    releaseBitmap,
  });
})();
