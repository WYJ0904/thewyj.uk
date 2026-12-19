import { bindMessages, t } from './js/core/i18n.js?release=20261219-aeris-task53-navigation';
import { displayLanguage, formatDateTime } from './js/core/locale.js?release=20261219-aeris-task53-navigation';
import { jsonDiagnostic, showJsonResult } from "./js/core/ui.js?release=20261219-aeris-task53-navigation";
import { showQrCode, showTemporaryShare } from "./js/tools/share-viewer.js?release=20261219-aeris-task53-navigation";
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
} from "./js/tools/catalog.js?release=20261219-aeris-task53-navigation";
import {
  HALF_PERCENT_MAX,
  computeCoinTargetAngle,
  computeDiceTargetTransform,
  computeWeightedSectors,
  computeWheelNextRotation,
  drawWeightedSector,
  formatWeightPercent,
  parseWeightedEntries,
  randomToolResult,
  renderDicePolyhedronSvg,
  renderRmbOneYuanCoinSvg,
  renderWheelPointerSvg,
  renderWheelSvg,
  serializeWeightedEntries,
} from "./js/tools/random.js?release=20261219-aeris-task53-navigation";
import { buildVcardPayload, buildWifiPayload } from "./js/tools/temporary.js?release=20261219-aeris-task53-navigation";
import { getOpenCcSource, loadOpenCcMaps, runTextOperation } from "./js/tools/text.js?release=20261219-aeris-task53-navigation";
import {
  csvString,
  decodeLocalText,
  digestFile,
  joinBytes,
  parseCsv,
  validateCsvTable,
  zipBlob,
} from "./js/tools/file.js?release=20261219-aeris-task53-navigation";
import {
  exifSummary,
  parseColorValue,
  rgbToHex,
  rgbToHsl,
  stripJpegMetadata,
} from "./js/tools/image.js?release=20261219-aeris-task53-navigation";
import { mountTemporaryRoom } from "./js/tools/room.js?release=20261219-aeris-task53-navigation";
import { runToolRenderer } from "./js/tools/runner.js?release=20261219-aeris-task53-navigation";
import { reconcileKeyedRows } from "./js/core/keyed-list.js?release=20261219-aeris-task53-navigation";
import { createParkedRows } from "./js/core/parked-rows.js?release=20261219-aeris-task53-navigation";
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
  let currentDownload = null;
  let activeRoom = null;
  let activeUploadController = null;
  let activeRandomTimer = 0;
  let activeRandomInterval = 0;
  let activeRandomTransitionCleanup = null;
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

  function stopRandomAnimation() {
    if (activeRandomTimer) {
      window.clearTimeout(activeRandomTimer);
      activeRandomTimer = 0;
    }
    if (activeRandomInterval) {
      window.clearInterval(activeRandomInterval);
      activeRandomInterval = 0;
    }
    if (typeof activeRandomTransitionCleanup === "function") {
      try { activeRandomTransitionCleanup(); } catch (_) {}
      activeRandomTransitionCleanup = null;
    }
  }

  function scheduleAnimatedSettlement(element, durationMs, onSettle) {
    stopRandomAnimation();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      stopRandomAnimation();
      onSettle();
    };
    const handleTransitionEnd = (event) => {
      if (event.target !== element || (event.propertyName && event.propertyName !== "transform")) return;
      finish();
    };
    if (element && !isReducedMotion()) {
      element.addEventListener("transitionend", handleTransitionEnd);
      activeRandomTransitionCleanup = () => element.removeEventListener("transitionend", handleTransitionEnd);
    }
    activeRandomTimer = window.setTimeout(finish, durationMs + 70);
  }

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

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
    }[char]));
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
      if (button.dataset.openTool) openTool(button.dataset.openTool);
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
        signature: (tool) => `${tool.id}:${Boolean(favoriteFor(tool.id)?.pinned)}`,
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

  function textToolFields(toolId) {
    const secondaryTools = new Set(["find-replace", "regex-replace", "text-diff"]);
    const parameterLabels = {
      "line-prefix": t('toolsUI.prefix'), "line-suffix": t('toolsUI.suffix'), "line-numbers": t('toolsUI.separator'),
      "find-replace": t('toolsUI.find'), "regex-replace": t('toolsUI.regex'),
    };
    const options = {
      "letter-case": [["upper", t('toolsUI.upper')], ["lower", t('toolsUI.lower')], ["title", t('toolsUI.title')]],
      "regex-replace": [["g", t('toolsUI.global')], ["gi", t('toolsUI.ignoreCase')], ["gm", t('toolsUI.multiline')]],
      "sort-lines": [["asc", t('toolsUI.asc')], ["desc", t('toolsUI.desc')]],
      base64: [["encode", t('toolsUI.encode')], ["decode", t('toolsUI.decode')]], "url-code": [["encode", t('toolsUI.encode')], ["decode", t('toolsUI.decode')]],
      "html-entities": [["encode", t('toolsUI.encode')], ["decode", t('toolsUI.decode')]], "unicode-code": [["encode", t('toolsUI.escape')], ["decode", t('toolsUI.unescape')]],
      "chinese-convert": [["traditional", t('toolsUI.traditional')], ["simple", t('toolsUI.simplified')]],
    };
    const optionHtml = options[toolId] ? `<label><span data-msg="toolsUI.mode">${escapeHtml(t('toolsUI.mode'))}</span><select id="textToolOption" data-config="option">${options[toolId].map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></label>` : "";
    const parameterHtml = parameterLabels[toolId] ? `<label><span>${parameterLabels[toolId]}</span><input id="textToolParameter" data-config="parameter" /></label>` : '<input id="textToolParameter" type="hidden" />';
    const secondaryHtml = secondaryTools.has(toolId) ? `<label class="tool-wide"><span>${toolId === "text-diff" ? t('toolsUI.compare') : t('toolsUI.replace')}</span><textarea id="textToolSecondary" ${toolId === "text-diff" ? "" : "data-config=\"replacement\""}></textarea></label>` : '<textarea id="textToolSecondary" class="hidden"></textarea>';
    return { optionHtml, parameterHtml, secondaryHtml };
  }

  function renderTextTool(tool) {
    const json = ["json-format", "json-minify", "json-validate"].includes(tool.id);
    const { optionHtml, parameterHtml, secondaryHtml } = textToolFields(tool.id);
    const hasOptions = Boolean(optionHtml || parameterHtml.includes("<label"));
    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form text-tool-form" data-workspace-kind="split-editor"${json ? " data-json" : ""}>
      <div class="tool-editor-toolbar">
        ${hasOptions ? `<div class="tool-options tool-toolbar-options">${parameterHtml}${optionHtml}</div>` : `${parameterHtml}<div class="tool-toolbar-spacer"></div>`}
        <div class="tool-command-row">
          <button class="primary" id="runTextToolBtn" type="button" data-msg="toolsUI.process">${escapeHtml(t('toolsUI.process'))}</button>
          <button class="button-secondary" id="copyTextToolBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button>
          <button class="button-ghost" id="downloadTextToolBtn" type="button" data-msg="toolsUI.txt">${escapeHtml(t('toolsUI.txt'))}</button>
          <button class="button-ghost" id="clearTextToolBtn" type="button" data-msg="common.clear">${escapeHtml(t('common.clear'))}</button>
          ${json ? `<button class="button-ghost" id="undoJsonClear" type="button" hidden data-msg="trial.undo">${escapeHtml(t('trial.undo'))}</button>` : ""}
        </div>
      </div>
      <div class="tool-split-pane">
        <div class="tool-pane-input">
          <div class="tool-pane-head"><span data-msg="workflow.input">${escapeHtml(t('workflow.input'))}</span><small id="textInputMeta" data-msg="toolsUI.zero">${escapeHtml(t('toolsUI.zero'))}</small></div>
          <label class="tool-wide tool-pane-field"><span class="visually-hidden" data-msg="workflow.inputText">${escapeHtml(t('workflow.inputText'))}</span><textarea id="textToolInput" spellcheck="false" placeholder="${escapeHtml(t('toolsUI.inputHint'))}"></textarea></label>
          ${secondaryHtml}
        </div>
        <div class="tool-pane-output">
          ${json ? `<pre class="json-result" id="jsonResult" tabindex="0" aria-label="${escapeHtml(t('search.result'))}" hidden></pre>` : ""}
          <div class="tool-pane-head"><span data-msg="search.result">${escapeHtml(t('search.result'))}</span><small id="textOutputMeta" data-msg="toolsUI.zero">${escapeHtml(t('toolsUI.zero'))}</small></div>
          <label class="tool-wide tool-pane-field"><span class="visually-hidden" data-msg="search.result">${escapeHtml(t('search.result'))}</span><textarea id="textToolOutput" readonly placeholder="${escapeHtml(t('toolsUI.resultHint'))}"></textarea></label>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;
    const updateMeta = (textarea, metaEl) => {
      if (!textarea || !metaEl) return;
      const val = textarea.value || "";
      const lines = val ? val.split(/\r?\n/).length : 0;
      metaEl.textContent = t('toolsUI.stats',{characters:val.length,lines});
    };
    const inputEl = byId("textToolInput");
    const secondaryEl = byId("textToolSecondary");
    const parameterEl = byId("textToolParameter");
    const optionEl = byId("textToolOption");
    const outputEl = byId("textToolOutput");
    const result = byId("jsonResult");
    const undo = byId("undoJsonClear");
    let previousInput = "";
    function resetJson() {
      if (!json) return;
      previousInput = "";
      undo.hidden = result.hidden = true;
      result.textContent = outputEl.value = "";
      inputEl.removeAttribute("aria-invalid");
      updateMeta(outputEl, byId("textOutputMeta"));
      setMessage("");
    }
    if (json) {
      inputEl.addEventListener("input", resetJson);
      undo.addEventListener("click", () => {
        if (!previousInput || inputEl.value) return;
        inputEl.value = previousInput;
        inputEl.dispatchEvent(new Event("input"));
        inputEl.focus({ preventScroll: true });
        setMessage(t('toolRun.restored'));
      });
    }
    const draftId = `tool:text:${tool.id}`;
    const saveTextDraft = () => {
      const payload = {
        input: inputEl?.value || "",
        secondary: secondaryEl?.value || "",
        parameter: parameterEl?.value || "",
        option: optionEl?.value || "",
      };
      if (payload.input || payload.secondary || payload.parameter) {
        saveToolDraft(draftId, "tool_text", payload, t('toolRun.draft',{a:tool.name}));
      } else {
        clearToolDraft(draftId);
      }
    };
    const savedTextDraft = readToolDraft(draftId)?.data;
    if (savedTextDraft) {
      if (inputEl && typeof savedTextDraft.input === "string") inputEl.value = savedTextDraft.input;
      if (secondaryEl && typeof savedTextDraft.secondary === "string") secondaryEl.value = savedTextDraft.secondary;
      if (parameterEl && typeof savedTextDraft.parameter === "string") parameterEl.value = savedTextDraft.parameter;
      if (optionEl && typeof savedTextDraft.option === "string" && [...optionEl.options].some((o) => o.value === savedTextDraft.option)) {
        optionEl.value = savedTextDraft.option;
      }
      updateMeta(inputEl, byId("textInputMeta"));
    }
    inputEl?.addEventListener("input", () => { updateMeta(inputEl, byId("textInputMeta")); saveTextDraft(); });
    secondaryEl?.addEventListener("input", saveTextDraft);
    parameterEl?.addEventListener("input", saveTextDraft);
    optionEl?.addEventListener("change", saveTextDraft);
    byId("clearTextToolBtn")?.addEventListener("click", () => {
      if (json) {
        if (!inputEl.value) return;
        resetJson();
        previousInput = inputEl.value;
        undo.hidden = false;
      }
      if (inputEl) inputEl.value = "";
      if (byId("textToolSecondary")) byId("textToolSecondary").value = "";
      if (outputEl) outputEl.value = "";
      clearToolDraft(draftId);
      updateMeta(inputEl, byId("textInputMeta"));
      updateMeta(outputEl, byId("textOutputMeta"));
      setMessage(json ? t('toolRun.cleared') : "");
      inputEl?.focus({ preventScroll: true });
    });
    byId("runTextToolBtn").addEventListener("click", async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        if (tool.id === "chinese-convert") {
          setMessage(t('toolRun.dictionary'));
          await loadOpenCcMaps(fetchStaticText);
        }
        const output = runTextOperation(tool.id, byId("textToolInput").value, byId("textToolSecondary").value, byId("textToolParameter").value, byId("textToolOption")?.value || "");
        byId("textToolOutput").value = output;
        if (json && tool.id !== "json-validate") {
          showJsonResult(result, output);
          result.hidden = false;
        }
        updateMeta(outputEl, byId("textOutputMeta"));
        setMessage(tool.id === "chinese-convert" && getOpenCcSource() !== "opencc" ? t('toolRun.fallback') : t('toolRun.done'));
      } catch (error) {
        if (json) inputEl.setAttribute("aria-invalid", "true");
        setMessage(t('toolRun.error') + (json ? jsonDiagnostic(inputEl.value, error) : error.message), true);
      } finally {
        button.disabled = false;
      }
    });
    byId("copyTextToolBtn").addEventListener("click", (event) => copyText(byId("textToolOutput").value, event.currentTarget));
    byId("downloadTextToolBtn").addEventListener("click", () => downloadText(`${tool.id}-${Date.now()}.txt`, byId("textToolOutput").value));
    bindConfigControls();
  }

  function isReducedMotion() {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
  }

  function setRandomState(workspaceEl, state, resultEl) {
    if (workspaceEl) workspaceEl.dataset.randomState = state;
    if (resultEl) resultEl.dataset.randomState = state;
  }

  function mountMultiOptionList({
    listEl,
    addBtn,
    hiddenEntriesEl,
    legacyNoticeEl,
    isWeighted = false,
    defaultItems = [],
    itemPlaceholder = t('toolsUI.name'),
    addLabelPrefix = t('toolsUI.option'),
    onRowsChange = () => {},
  }) {
    let rows = defaultItems.map((item) => ({ ...item }));
    let syncingHidden = false;
    let legacyMeta = { convertedFromLegacy: false, precisionPreserved: false };

    const updateNotice = () => {
      if (!legacyNoticeEl) return;
      let text = "";
      if (legacyMeta.precisionPreserved) {
        text = t('toolRun.precise');
      } else if (legacyMeta.convertedFromLegacy) {
        text = t('toolRun.normalized');
      }
      legacyNoticeEl.textContent = text;
      legacyNoticeEl.classList.toggle("hidden", !text);
    };

    const syncHidden = () => {
      if (!hiddenEntriesEl || syncingHidden) return;
      syncingHidden = true;
      try {
        hiddenEntriesEl.value = isWeighted
          ? serializeWeightedEntries(rows)
          : rows.map((r) => String(r.name || "").trim()).filter(Boolean).join("\n");
      } finally {
        syncingHidden = false;
      }
    };

    const renderRows = () => {
      if (!listEl) return;
      const effectiveRows = isWeighted ? rows : rows.map((r) => ({ name: r.name, halfUnits: 50 }));
      const model = computeWeightedSectors(effectiveRows);
      listEl.innerHTML = model.rows.map((item, idx) => `
        <div class="weight-option-row${item.excluded ? " is-zero-weight" : ""}" data-weight-row="${idx}" role="listitem">
          <div class="weight-option-top">
            <span class="weight-option-swatch" data-swatch-index="${idx % 8}" aria-hidden="true"></span>
            <input class="weight-option-name" type="text" maxlength="60" value="${escapeHtml(rows[idx].name)}" placeholder="${escapeHtml(itemPlaceholder)}" aria-label="${escapeHtml(t('toolsUI.itemName',{kind:addLabelPrefix,index:idx+1}))}" data-option-name="${idx}" />
            <button class="button-ghost weight-option-delete" type="button" data-option-delete="${idx}" aria-label="${escapeHtml(t('toolsUI.itemDelete',{name:rows[idx].name || `${addLabelPrefix} ${idx + 1}`}))}" ${rows.length <= 1 ? "disabled" : ""}>${iconSvg("delete")}</button>
          </div>
          ${isWeighted ? `
          <div class="weight-option-slider-bar">
            <input class="aeris-weight-slider" type="range" min="0" max="${HALF_PERCENT_MAX}" step="1" value="${item.halfUnits}" aria-label="${escapeHtml(t('toolsUI.weight',{name:rows[idx].name || `${addLabelPrefix} ${idx + 1}`}))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${item.weightPercent}" aria-valuetext="${formatWeightPercent(item.halfUnits)}" data-option-slider="${idx}" />
            <div class="weight-option-metrics">
              <strong class="weight-metric-value" data-weight-display>${typeof rows[idx].exactWeight === "number" ? `${rows[idx].exactWeight}` : formatWeightPercent(item.halfUnits)}</strong>
              <small class="weight-metric-prob${item.excluded ? " is-excluded" : ""}" data-prob-display>${item.excluded ? t('toolsUI.excluded') : t('toolsUI.prob',{p:item.probabilityPercent.toFixed(1)})}</small>
            </div>
          </div>` : ""}
        </div>`).join("");
      syncHidden();
      updateNotice();
      onRowsChange(rows, model);
    };

    const syncRowsFromHidden = () => {
      if (!hiddenEntriesEl || syncingHidden) return;
      const raw = String(hiddenEntriesEl.value || "");
      const lines = raw.split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean);
      if (isWeighted) {
        const parsed = lines.length
          ? parseWeightedEntries(raw)
          : { items: [], convertedFromLegacy: false, precisionPreserved: false };
        rows = parsed.items;
        legacyMeta = {
          convertedFromLegacy: parsed.convertedFromLegacy,
          precisionPreserved: Boolean(parsed.precisionPreserved),
        };
      } else {
        rows = lines.map((name) => ({ name, halfUnits: 50 }));
        legacyMeta = { convertedFromLegacy: false, precisionPreserved: false };
      }
      if (!rows.length) rows = [{ name: "", halfUnits: 50 }];
      renderRows();
    };

    listEl?.addEventListener("input", (event) => {
      const nameInput = event.target.closest("[data-option-name]");
      if (nameInput) {
        const idx = Number(nameInput.dataset.optionName);
        if (rows[idx]) {
          rows[idx].name = nameInput.value;
          const model = computeWeightedSectors(isWeighted ? rows : rows.map((r) => ({ name: r.name, halfUnits: 50 })));
          syncHidden();
          onRowsChange(rows, model, { namesOnly: true });
        }
        return;
      }
      const sliderInput = event.target.closest("[data-option-slider]");
      if (sliderInput) {
        const idx = Number(sliderInput.dataset.optionSlider);
        if (rows[idx]) {
          delete rows[idx].exactWeight;
          rows[idx].halfUnits = Math.max(0, Math.min(HALF_PERCENT_MAX, Math.round(Number(sliderInput.value) || 0)));
          if (!rows.some((r) => typeof r.exactWeight === "number")) {
            legacyMeta.precisionPreserved = false;
            updateNotice();
          }
          const model = computeWeightedSectors(rows);
          syncHidden();
          onRowsChange(rows, model, { sliderOnly: true });
        }
      }
    });

    listEl?.addEventListener("click", (event) => {
      const deleteBtn = event.target.closest("[data-option-delete]");
      if (!deleteBtn || rows.length <= 1) return;
      const idx = Number(deleteBtn.dataset.optionDelete);
      rows.splice(idx, 1);
      renderRows();
    });

    addBtn?.addEventListener("click", () => {
      rows.push({ name: `${addLabelPrefix} ${rows.length + 1}`, halfUnits: 50 });
      renderRows();
      const lastInput = listEl?.querySelector(`[data-option-name="${rows.length - 1}"]`);
      lastInput?.focus({ preventScroll: true });
      lastInput?.select?.();
    });

    hiddenEntriesEl?.addEventListener("change", syncRowsFromHidden);
    hiddenEntriesEl?.addEventListener("input", syncRowsFromHidden);
    renderRows();

    return {
      getRows: () => rows,
      setRows: (next) => {
        rows = next.length ? next : [{ name: "", halfUnits: 50 }];
        renderRows();
      },
    };
  }

  function renderWheelRandomTool(tool) {
    const isWeighted = tool.id === "weighted-wheel";
    const defaultItems = isWeighted
      ? [
        { name: t('toolsUI.planA'), halfUnits: 80 },
        { name: t('toolsUI.planB'), halfUnits: 60 },
        { name: t('toolsUI.planC'), halfUnits: 40 },
        { name: t('toolsUI.planD'), halfUnits: 20 },
      ]
      : [
        { name: t('toolsUI.optionA'), halfUnits: 50 },
        { name: t('toolsUI.optionB'), halfUnits: 50 },
        { name: t('toolsUI.optionC'), halfUnits: 50 },
        { name: t('toolsUI.optionD'), halfUnits: 50 },
      ];
    let currentRotation = 0;
    let spinning = false;
    let winnerIndex = -1;

    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form random-tool-form random-wheel-workspace" data-workspace-kind="random-wheel" data-random-state="idle">
      <div class="wheel-workspace-grid">
        <div class="wheel-controls-card">
          <div class="wheel-controls-head">
            <h3>${isWeighted ? t('toolsUI.weights') : t('toolsUI.wheelOptions')}</h3>
            <span class="wheel-weight-summary" id="wheelWeightSummary"></span>
          </div>
          <p class="wheel-legacy-notice hidden" id="wheelLegacyNotice" role="status"></p>
          <div class="weight-slider-list" id="weightSliderList" role="list"></div>
          <div class="wheel-controls-actions">
            <button class="button-secondary" id="addWeightOptionBtn" type="button" data-msg="toolsUI.addOption">${escapeHtml(t('toolsUI.addOption'))}</button>
          </div>
          <textarea class="hidden" data-config="entries" id="randomEntries"></textarea>
          <div class="wheel-stage-footer">
            <output class="random-result wheel-result-banner" id="randomResult" data-random-state="idle" data-msg="toolsUI.spinHint">${escapeHtml(t('toolsUI.spinHint'))}</output>
            <div class="tool-command-row">
              <button class="primary" id="runRandomToolBtn" type="button" data-msg="toolsUI.startSpin">${escapeHtml(t('toolsUI.startSpin'))}</button>
              <button class="button-secondary" id="copyRandomResultBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button>
            </div>
          </div>
        </div>
        <div class="wheel-stage-card">
          <div class="wheel-stage-shell">
            <div class="wheel-rotor" id="wheelRotor"></div>
            ${renderWheelPointerSvg()}
            <button class="wheel-center-trigger" id="wheelCenterSpinBtn" type="button" aria-label="${escapeHtml(t('toolsUI.spinWheel'))}" data-msg="toolsUI.spin">${escapeHtml(t('toolsUI.spin'))}</button>
          </div>
          <p class="wheel-stage-caption" data-msg="toolsUI.pointer">${escapeHtml(t('toolsUI.pointer'))}</p>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;

    const workspaceEl = byId("toolWorkbenchBody")?.querySelector("[data-workspace-kind='random-wheel']");
    const rotorEl = byId("wheelRotor");
    const listEl = byId("weightSliderList");
    const summaryEl = byId("wheelWeightSummary");
    const legacyNoticeEl = byId("wheelLegacyNotice");
    const hiddenEntriesEl = byId("randomEntries");
    const spinBtn = byId("runRandomToolBtn");
    const centerSpinBtn = byId("wheelCenterSpinBtn");
    const resultEl = byId("randomResult");

    const updateWheelVisual = (rows, modelOverride = null) => {
      const effectiveRows = isWeighted ? rows : rows.map((r) => ({ name: r.name, halfUnits: 50 }));
      const model = modelOverride || computeWeightedSectors(effectiveRows);
      const validCount = rows.filter((r) => String(r.name || "").trim()).length;
      if (rotorEl) rotorEl.innerHTML = renderWheelSvg(validCount ? model.activeSectors : [], winnerIndex);
      if (summaryEl) {
        if (!isWeighted) {
          summaryEl.classList.remove("is-warning");
          summaryEl.textContent = t('toolsUI.equal',{count:validCount});
        } else if (model.totalDrawWeight === 0 || !validCount) {
          summaryEl.textContent = t('toolsUI.weightZero');
          summaryEl.classList.add("is-warning");
        } else {
          summaryEl.classList.remove("is-warning");
          summaryEl.textContent = model.precisionPreserved
            ? t('toolRun.weights',{a:model.activeSectors.length})
            : model.totalWeightPercent === 100
              ? t('toolsUI.totalWeight')
              : t('toolRun.weightTotal',{a:formatWeightPercent(model.totalHalfUnits)});
        }
      }
      const blocked = !validCount || (isWeighted && model.totalDrawWeight === 0);
      if (spinBtn && !spinning) spinBtn.disabled = blocked;
      if (centerSpinBtn && !spinning) centerSpinBtn.disabled = blocked;
      listEl?.querySelectorAll("[data-weight-row]").forEach((rowNode) => {
        const idx = Number(rowNode.dataset.weightRow);
        const info = model.rows[idx];
        const rawRow = rows[idx];
        if (!info || !rawRow) return;
        const weightOut = rowNode.querySelector("[data-weight-display]");
        const probOut = rowNode.querySelector("[data-prob-display]");
        const rangeInput = rowNode.querySelector('input[type="range"]');
        if (weightOut) {
          weightOut.textContent = typeof rawRow.exactWeight === "number"
            ? String(rawRow.exactWeight)
            : formatWeightPercent(info.halfUnits);
        }
        if (probOut) {
          probOut.textContent = info.excluded ? t('toolsUI.excluded') : t('toolsUI.prob',{p:info.probabilityPercent.toFixed(1)});
          probOut.classList.toggle("is-excluded", info.excluded);
        }
        if (rangeInput) {
          const pct = info.weightPercent;
          rangeInput.setAttribute("aria-valuenow", String(pct));
          rangeInput.setAttribute("aria-valuetext", t('toolsUI.value',{weight:formatWeightPercent(info.halfUnits),p:info.probabilityPercent.toFixed(1)}));
          rangeInput.style.setProperty("--slider-fill", `${(info.halfUnits / HALF_PERCENT_MAX) * 100}%`);
        }
        rowNode.classList.toggle("is-zero-weight", info.excluded);
      });
    };

    const optionController = mountMultiOptionList({
      listEl,
      addBtn: byId("addWeightOptionBtn"),
      hiddenEntriesEl,
      legacyNoticeEl,
      isWeighted,
      defaultItems,
      onRowsChange: (rows, model) => {
        if (!spinning) winnerIndex = -1;
        updateWheelVisual(rows, model);
      },
    });

    const triggerSpin = () => {
      if (spinning) return;
      try {
        const rows = optionController.getRows();
        const namedRows = rows.filter((r) => String(r.name || "").trim());
        if (!namedRows.length) throw new Error(t('toolsUI.atLeast'));
        const effectiveRows = isWeighted ? namedRows : namedRows.map((r) => ({ name: r.name, halfUnits: 50 }));
        const draw = drawWeightedSector(effectiveRows);
        spinning = true;
        winnerIndex = -1;
        setRandomState(workspaceEl, "running", resultEl);
        updateWheelVisual(rows);
        if (spinBtn) spinBtn.disabled = true;
        if (centerSpinBtn) centerSpinBtn.disabled = true;
        setMessage(t('toolsUI.spinBusy'));
        const nextRotation = computeWheelNextRotation(currentRotation, draw.pointerAlignedMod, 6);
        currentRotation = nextRotation;
        const reduced = isReducedMotion();
        const durationMs = reduced ? 60 : 3400;
        if (rotorEl) {
          rotorEl.style.transition = reduced ? "none" : `transform ${durationMs}ms cubic-bezier(0.14, 0.85, 0.22, 1)`;
          rotorEl.style.transform = `rotate(${nextRotation.toFixed(3)}deg)`;
        }
        scheduleAnimatedSettlement(rotorEl, durationMs, () => {
          spinning = false;
          winnerIndex = draw.sector.index;
          updateWheelVisual(optionController.getRows());
          if (spinBtn) spinBtn.disabled = false;
          if (centerSpinBtn) centerSpinBtn.disabled = false;
          if (resultEl) {
            resultEl.textContent = draw.winner;
            resultEl.dataset.winnerIndex = String(draw.sector.index);
            resultEl.classList.remove("is-fresh");
            void resultEl.offsetWidth;
            resultEl.classList.add("is-fresh");
          }
          setRandomState(workspaceEl, "settled", resultEl);
          setMessage(t('toolRun.winner',{a:draw.winner,b:draw.sector.probabilityPercent.toFixed(1)}));
        });
      } catch (error) {
        spinning = false;
        setRandomState(workspaceEl, "idle", resultEl);
        if (spinBtn) spinBtn.disabled = false;
        if (centerSpinBtn) centerSpinBtn.disabled = false;
        setMessage(error.message, true);
      }
    };

    spinBtn?.addEventListener("click", triggerSpin);
    centerSpinBtn?.addEventListener("click", triggerSpin);
    byId("copyRandomResultBtn")?.addEventListener("click", (event) => copyText(resultEl?.textContent || "", event.currentTarget));
    bindConfigControls();
  }

  function renderDiceFacePips(count) {
    const pipPositions = {
      1: [5],
      2: [1, 9],
      3: [1, 5, 9],
      4: [1, 3, 7, 9],
      5: [1, 3, 5, 7, 9],
      6: [1, 3, 4, 6, 7, 9],
    };
    const active = new Set(pipPositions[count] || [5]);
    return Array.from({ length: 9 }, (_, i) => `<span class="dice-pip${active.has(i + 1) ? " is-on" : ""}${count === 1 || count === 4 ? " is-accent" : ""}"></span>`).join("");
  }

  function renderDiceRandomTool(tool) {
    const isD6 = tool.id === "dice-d6";
    const isCustom = tool.id === "custom-dice";
    const sidesLabel = isCustom ? t('toolsUI.die') : t('toolsUI.dice',{type:tool.id.slice(5).toUpperCase()});
    let rx = 0;
    let ry = 0;
    let rz = 0;
    let rolling = false;

    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form random-tool-form random-dice-workspace" data-workspace-kind="random-dice" data-random-state="idle">
      <div class="random-stage-grid random-stage-grid-40-60">
        <div class="random-controls-card">
          <div class="random-controls-head">
            <h3>${escapeHtml(sidesLabel)}</h3>
            <span class="random-mode-pill">${isD6 ? t('toolsUI.cube') : isCustom ? t('toolsUI.exact') : t('toolsUI.geometry')}</span>
          </div>
          ${isCustom ? `<div class="tool-options"><label class="tool-wide"><span data-msg="toolsUI.faces">${escapeHtml(t('toolsUI.faces'))}</span><input data-config="sides" id="randomSides" type="number" min="2" max="1000000" value="6" /></label></div>` : ""}
          <div class="dice-stage-footer">
            <output class="random-result" id="randomResult" data-random-state="idle" data-msg="toolsUI.diceHint">${escapeHtml(t('toolsUI.diceHint'))}</output>
            <div class="tool-command-row">
              <button class="primary" id="runRandomToolBtn" type="button" data-msg="toolsUI.roll">${escapeHtml(t('toolsUI.roll'))}</button>
              <button class="button-secondary" id="copyRandomResultBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button>
            </div>
          </div>
        </div>
        <div class="dice-stage-card">
          <div class="dice-stage-arena" id="diceArena">
            ${isD6 ? `
            <div class="dice-cube-scene">
              <div class="dice-cube" id="diceCube" data-face="1">
                <div class="dice-face dice-face-1">${renderDiceFacePips(1)}</div>
                <div class="dice-face dice-face-2">${renderDiceFacePips(2)}</div>
                <div class="dice-face dice-face-3">${renderDiceFacePips(3)}</div>
                <div class="dice-face dice-face-4">${renderDiceFacePips(4)}</div>
                <div class="dice-face dice-face-5">${renderDiceFacePips(5)}</div>
                <div class="dice-face dice-face-6">${renderDiceFacePips(6)}</div>
              </div>
            </div>` : `
            <div class="dice-poly-scene">
              <div class="dice-poly-body" id="dicePoly" data-die-kind="${escapeHtml(tool.id)}">
                ${renderDicePolyhedronSvg(tool.id, 1, 6)}
              </div>
            </div>`}
            <div class="dice-ground-shadow" aria-hidden="true"></div>
          </div>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;

    const workspaceEl = byId("toolWorkbenchBody")?.querySelector("[data-workspace-kind='random-dice']");
    const rollBtn = byId("runRandomToolBtn");
    const resultEl = byId("randomResult");
    const arenaEl = byId("diceArena");
    const cubeEl = byId("diceCube");
    const polyEl = byId("dicePoly");
    const sidesInput = byId("randomSides");

    sidesInput?.addEventListener("input", () => {
      const kindNode = byId("customDiceKind");
      if (kindNode) {
        const s = Math.max(2, Math.min(1_000_000, Number(sidesInput.value) || 6));
        kindNode.textContent = `D${s}`;
      }
    });

    rollBtn?.addEventListener("click", () => {
      if (rolling) return;
      try {
        const maxSides = isCustom ? Math.max(2, Math.min(1_000_000, Number(sidesInput?.value || 6))) : Number(tool.id.slice(6));
        const result = randomToolResult(tool.id, { sides: sidesInput?.value });
        const faceNum = Number(result);
        rolling = true;
        rollBtn.disabled = true;
        setRandomState(workspaceEl, "running", resultEl);
        setMessage(t('toolsUI.rolling'));
        const reduced = isReducedMotion();
        const durationMs = reduced ? 60 : 1150;
        arenaEl?.classList.remove("is-tossing");
        void arenaEl?.offsetWidth;
        if (!reduced) arenaEl?.classList.add("is-tossing");

        const targetElement = isD6 ? cubeEl : polyEl;
        if (isD6 && cubeEl) {
          const next = computeDiceTargetTransform(faceNum, rx, ry, 2, 3);
          rx = next.rx;
          ry = next.ry;
          cubeEl.style.transition = reduced ? "none" : `transform ${durationMs}ms cubic-bezier(0.2, 0.85, 0.25, 1)`;
          cubeEl.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
          cubeEl.dataset.face = String(faceNum);
        } else if (polyEl) {
          rx += 360;
          ry += 720;
          rz += 360;
          polyEl.style.transition = reduced ? "none" : `transform ${durationMs}ms cubic-bezier(0.2, 0.85, 0.25, 1)`;
          polyEl.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
          if (!reduced) {
            activeRandomInterval = window.setInterval(() => {
              const polyValEl = byId("dicePolyValue");
              if (polyValEl) polyValEl.textContent = String(1 + Math.floor(Math.random() * maxSides));
            }, 95);
          }
        }

        scheduleAnimatedSettlement(targetElement, durationMs, () => {
          rolling = false;
          rollBtn.disabled = false;
          arenaEl?.classList.remove("is-tossing");
          const polyValEl = byId("dicePolyValue");
          if (polyValEl) polyValEl.textContent = result;
          if (polyEl) polyEl.dataset.dieResult = result;
          if (resultEl) {
            resultEl.textContent = result;
            resultEl.classList.remove("is-fresh");
            void resultEl.offsetWidth;
            resultEl.classList.add("is-fresh");
          }
          setRandomState(workspaceEl, "settled", resultEl);
          setMessage(t('toolRun.rolled',{a:result}));
        });
      } catch (error) {
        rolling = false;
        rollBtn.disabled = false;
        setRandomState(workspaceEl, "idle", resultEl);
        setMessage(error.message, true);
      }
    });
    byId("copyRandomResultBtn")?.addEventListener("click", (event) => copyText(resultEl?.textContent || "", event.currentTarget));
    bindConfigControls();
  }

  function renderCoinRandomTool(tool) {
    let angleY = 0;
    let flipping = false;
    const edgeLayers = Array.from({ length: 6 }, (_, i) => `<div class="coin-edge-layer coin-edge-layer-${i + 1}" aria-hidden="true"></div>`).join("");

    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form random-tool-form random-coin-workspace" data-workspace-kind="random-coin" data-coin-currency="CNY" data-random-state="idle">
      <div class="random-stage-grid random-stage-grid-40-60">
        <div class="random-controls-card">
          <div class="coin-meta-bar">
            <span class="coin-currency-tag" data-msg="toolsUI.rmb">${escapeHtml(t('toolsUI.rmb'))}</span>
            <small data-msg="toolsUI.sides">${escapeHtml(t('toolsUI.sides'))}</small>
          </div>
          <div class="coin-stage-footer">
            <output class="random-result" id="randomResult" data-random-state="idle" data-msg="toolsUI.coinHint">${escapeHtml(t('toolsUI.coinHint'))}</output>
            <div class="tool-command-row">
              <button class="primary" id="runRandomToolBtn" type="button" data-msg="toolsUI.coin">${escapeHtml(t('toolsUI.coin'))}</button>
              <button class="button-secondary" id="copyRandomResultBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button>
            </div>
          </div>
        </div>
        <div class="coin-stage-card">
          <div class="coin-stage-arena" id="coinArena">
            <div class="coin-3d-scene">
              <div class="coin-3d-body" id="coinBody" data-side="正面">
                <div class="coin-face coin-face-front">${renderRmbOneYuanCoinSvg("正面")}</div>
                ${edgeLayers}
                <div class="coin-face coin-face-back">${renderRmbOneYuanCoinSvg("反面")}</div>
              </div>
            </div>
            <div class="coin-ground-shadow" aria-hidden="true"></div>
          </div>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;

    const workspaceEl = byId("toolWorkbenchBody")?.querySelector("[data-workspace-kind='random-coin']");
    const flipBtn = byId("runRandomToolBtn");
    const resultEl = byId("randomResult");
    const arenaEl = byId("coinArena");
    const coinBodyEl = byId("coinBody");

    flipBtn?.addEventListener("click", () => {
      if (flipping) return;
      try {
        const result = randomToolResult(tool.id, {});
        const target = computeCoinTargetAngle(result, angleY, 6);
        angleY = target.angleY;
        flipping = true;
        flipBtn.disabled = true;
        setRandomState(workspaceEl, "running", resultEl);
        setMessage(t('toolRun.flipping'));
        const reduced = isReducedMotion();
        const durationMs = reduced ? 60 : 1350;
        arenaEl?.classList.remove("is-flipping");
        void arenaEl?.offsetWidth;
        if (!reduced) arenaEl?.classList.add("is-flipping");
        if (coinBodyEl) {
          coinBodyEl.style.transition = reduced ? "none" : `transform ${durationMs}ms cubic-bezier(0.22, 0.88, 0.28, 1)`;
          coinBodyEl.style.transform = `rotateY(${angleY}deg)`;
          coinBodyEl.dataset.side = target.side;
        }
        scheduleAnimatedSettlement(coinBodyEl, durationMs, () => {
          flipping = false;
          flipBtn.disabled = false;
          arenaEl?.classList.remove("is-flipping");
          if (resultEl) {
            resultEl.textContent = target.side==='正面' ? t('toolRun.heads') : t('toolRun.tails');
            resultEl.classList.remove("is-fresh");
            void resultEl.offsetWidth;
            resultEl.classList.add("is-fresh");
          }
          setRandomState(workspaceEl, "settled", resultEl);
          setMessage(t('toolRun.coin',{a:target.side==='正面'?t('toolRun.heads'):t('toolRun.tails'),b:target.side==='正面'?t('toolRun.yuan'):t('toolRun.flower')}));
        });
      } catch (error) {
        flipping = false;
        flipBtn.disabled = false;
        setRandomState(workspaceEl, "idle", resultEl);
        setMessage(error.message, true);
      }
    });
    byId("copyRandomResultBtn")?.addEventListener("click", (event) => copyText(resultEl?.textContent || "", event.currentTarget));
    bindConfigControls();
  }

  function hexLuminance(hex) {
    const clean = String(hex || "").replace(/^#/, "");
    if (clean.length !== 6) return 0;
    const [r, g, b] = [0, 2, 4].map((offset) => {
      const c = parseInt(clean.slice(offset, offset + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function renderColorSwatches(container, resultText) {
    if (!container) return;
    const colors = String(resultText || "").split(/\r?\n/).map((s) => s.trim()).filter((c) => /^#[0-9a-f]{6}$/i.test(c));
    container.innerHTML = "";
    if (!colors.length) {
      const empty = document.createElement("p");
      empty.className = "color-swatch-empty";
      empty.textContent = t('toolRun.hexHint');
      container.appendChild(empty);
      return;
    }
    colors.forEach((hex) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "color-swatch-card";
      card.style.backgroundColor = hex;
      card.style.color = hexLuminance(hex) > 0.42 ? "#111827" : "#ffffff";
      card.setAttribute("aria-label", t('toolsUI.colorCopy',{hex:hex.toUpperCase()}));
      const label = document.createElement("span");
      label.className = "color-swatch-code";
      label.textContent = hex.toUpperCase();
      card.appendChild(label);
      card.addEventListener("click", () => copyText(hex.toUpperCase(), card));
      container.appendChild(card);
    });
  }

  function renderRandomTool(tool) {
    if (tool.id === "weighted-wheel" || tool.id === "random-wheel") {
      renderWheelRandomTool(tool);
      return;
    }
    if (tool.id.startsWith("dice-") || tool.id === "custom-dice") {
      renderDiceRandomTool(tool);
      return;
    }
    if (tool.id === "coin-flip") {
      renderCoinRandomTool(tool);
      return;
    }
    const needsEntries = ["random-draw", "random-groups", "random-decision"].includes(tool.id);
    const isColorTool = ["random-color", "random-palette"].includes(tool.id);
    const numeric = ["random-integer", "random-decimal"].includes(tool.id);
    const strings = ["random-string", "random-password"].includes(tool.id);

    if (needsEntries) {
      const isGroups = tool.id === "random-groups";
      const prefix = t(isGroups ? 'toolsUI.member' : 'toolsUI.option');
      const defaultItems = [1, 2, 3, 4].map((n) => ({ name: `${prefix} ${n}`, halfUnits: 50 }));
      byId("toolWorkbenchBody").innerHTML = `<div class="tool-form random-tool-form" data-workspace-kind="random-multi-option" data-random-state="idle">
        <div class="random-stage-grid random-stage-grid-40-60">
          <div class="random-controls-card">
            <div class="wheel-controls-head">
              <h3>${isGroups ? t('toolsUI.participants') : t('toolsUI.candidates')}</h3>
              <span class="wheel-weight-summary" id="multiOptionSummary"></span>
            </div>
            ${isGroups ? `<div class="tool-options"><label class="tool-wide"><span data-msg="toolsUI.groups">${escapeHtml(t('toolsUI.groups'))}</span><input data-config="groups" id="randomGroups" type="number" min="1" value="2" /></label></div>` : ""}
            <div class="weight-slider-list" id="multiOptionList" role="list"></div>
            <div class="wheel-controls-actions">
              <button class="button-secondary" id="addMultiOptionBtn" type="button">${escapeHtml(t(isGroups ? 'toolsUI.addMember' : 'toolsUI.addOption'))}</button>
            </div>
            <textarea class="hidden" data-config="entries" id="randomEntries"></textarea>
          </div>
          <div class="tool-random-stage">
            <div class="tool-random-stage-head"><span data-msg="toolsUI.draw">${escapeHtml(t('toolsUI.draw'))}</span><div class="tool-command-row"><button class="primary" id="runRandomToolBtn" type="button">${isGroups ? t('toolsUI.group') : t('toolsUI.startDraw')}</button><button class="button-secondary" id="copyRandomResultBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button></div></div>
            <output class="random-result" id="randomResult" data-random-state="idle" data-msg="toolsUI.buttonHint">${escapeHtml(t('toolsUI.buttonHint'))}</output>
          </div>
        </div>
        ${renderConfigControls(tool.id)}
      </div>`;

      const workspaceEl = byId("toolWorkbenchBody")?.querySelector("[data-workspace-kind='random-multi-option']");
      const summaryEl = byId("multiOptionSummary");
      const outEl = byId("randomResult");
      mountMultiOptionList({
        listEl: byId("multiOptionList"),
        addBtn: byId("addMultiOptionBtn"),
        hiddenEntriesEl: byId("randomEntries"),
        itemPlaceholder: t(isGroups ? 'toolsUI.memberName' : 'toolsUI.name'),
        addLabelPrefix: prefix,
        defaultItems,
        onRowsChange: (rows) => {
          const valid = rows.filter((r) => String(r.name || "").trim()).length;
          if (summaryEl) summaryEl.textContent = t('toolsUI.valid',{count:valid,kind:prefix});
        },
      });
      byId("runRandomToolBtn").addEventListener("click", () => {
        try {
          const result = randomToolResult(tool.id, {
            groups: byId("randomGroups")?.value,
            entries: byId("randomEntries")?.value,
          });
          outEl.textContent = result;
          outEl.classList.remove("is-fresh");
          void outEl.offsetWidth;
          outEl.classList.add("is-fresh");
          setRandomState(workspaceEl, "settled", outEl);
          setMessage(t('toolRun.generated'));
        } catch (error) {
          setRandomState(workspaceEl, "idle", outEl);
          setMessage(error.message, true);
        }
      });
      byId("copyRandomResultBtn").addEventListener("click", (event) => copyText(outEl?.textContent || "", event.currentTarget));
      bindConfigControls();
      return;
    }

    if (isColorTool) {
      byId("toolWorkbenchBody").innerHTML = `<div class="tool-form random-tool-form" data-workspace-kind="random-color" data-random-state="idle">
        <div class="random-stage-grid random-stage-grid-40-60">
          <div class="random-controls-card">
            <div class="random-controls-head">
              <h3>${tool.id === "random-palette" ? t('toolsUI.palette') : t('toolsUI.parameters')}</h3>
              <span class="random-mode-pill" data-msg="toolsUI.previewHex">${escapeHtml(t('toolsUI.previewHex'))}</span>
            </div>
            ${tool.id === "random-palette" ? `<div class="tool-options"><label class="tool-wide"><span data-msg="toolsUI.paletteSize">${escapeHtml(t('toolsUI.paletteSize'))}</span><input data-config="count" id="randomCount" type="number" min="2" max="20" value="5" /></label></div>` : ""}
            <div class="tool-command-row"><button class="primary" id="runRandomToolBtn" type="button" data-msg="toolsUI.generate">${escapeHtml(t('toolsUI.generate'))}</button><button class="button-secondary" id="copyRandomResultBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button></div>
            <output class="random-result" id="randomResult" data-random-state="idle">${escapeHtml(t('toolRun.color'))}</output>
          </div>
          <div class="color-stage-card">
            <div class="color-swatch-grid" id="colorPreviewGrid" aria-live="polite"></div>
          </div>
        </div>
        ${renderConfigControls(tool.id)}
      </div>`;

      const workspaceEl = byId("toolWorkbenchBody")?.querySelector("[data-workspace-kind='random-color']");
      const outEl = byId("randomResult");
      const previewEl = byId("colorPreviewGrid");
      const generateColors = () => {
        const result = randomToolResult(tool.id, { count: byId("randomCount")?.value });
        outEl.textContent = result;
        renderColorSwatches(previewEl, result);
        setRandomState(workspaceEl, "settled", outEl);
      };
      generateColors();
      byId("runRandomToolBtn").addEventListener("click", () => {
        try {
          generateColors();
          outEl.classList.remove("is-fresh");
          void outEl.offsetWidth;
          outEl.classList.add("is-fresh");
          setMessage(t('toolRun.generated'));
        } catch (error) { setMessage(error.message, true); }
      });
      byId("copyRandomResultBtn").addEventListener("click", (event) => copyText(outEl?.textContent || "", event.currentTarget));
      bindConfigControls();
      return;
    }

    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form random-tool-form" data-workspace-kind="compact-generator" data-random-state="idle">
      <div class="tool-random-stage">
        <div class="tool-random-stage-head"><span data-msg="toolsUI.generated">${escapeHtml(t('toolsUI.generated'))}</span><div class="tool-command-row"><button class="primary" id="runRandomToolBtn" type="button" data-msg="toolsUI.generate">${escapeHtml(t('toolsUI.generate'))}</button><button class="button-secondary" id="copyRandomResultBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button></div></div>
        <output class="random-result" id="randomResult" data-random-state="idle" data-msg="toolsUI.click">${escapeHtml(t('toolsUI.click'))}</output>
      </div>
      <div class="tool-options">
        ${numeric ? `<label><span data-msg="toolsUI.minimum">${escapeHtml(t('toolsUI.minimum'))}</span><input data-config="minimum" id="randomMinimum" type="number" value="0" /></label><label><span data-msg="toolsUI.maximum">${escapeHtml(t('toolsUI.maximum'))}</span><input data-config="maximum" id="randomMaximum" type="number" value="100" /></label>` : ""}
        ${tool.id === "random-decimal" ? `<label><span data-msg="toolsUI.decimals">${escapeHtml(t('toolsUI.decimals'))}</span><input data-config="precision" id="randomPrecision" type="number" min="0" max="12" value="2" /></label>` : ""}
        ${numeric || tool.id === "random-uuid" ? `<label><span data-msg="toolsUI.quantity">${escapeHtml(t('toolsUI.quantity'))}</span><input data-config="count" id="randomCount" type="number" min="1" max="1000" value="1" /></label>` : ""}
        ${strings ? `<label><span data-msg="toolsUI.length">${escapeHtml(t('toolsUI.length'))}</span><input data-config="length" id="randomLength" type="number" min="1" max="4096" value="${tool.id === "random-password" ? 20 : 16}" /></label>` : ""}
        ${tool.id === "random-string" ? `<label class="tool-wide"><span data-msg="toolsUI.charset">${escapeHtml(t('toolsUI.charset'))}</span><input data-config="alphabet" id="randomAlphabet" value="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789" /></label>` : ""}
        ${tool.id === "random-password" ? `<label class="admin-checkbox"><input data-config="passwordUpper" id="passwordUpper" type="checkbox" checked /> ${escapeHtml(t('toolsUI.upperLetters'))}</label><label class="admin-checkbox"><input data-config="passwordLower" id="passwordLower" type="checkbox" checked /> ${escapeHtml(t('toolsUI.lowerLetters'))}</label><label class="admin-checkbox"><input data-config="passwordDigits" id="passwordDigits" type="checkbox" checked /> ${escapeHtml(t('toolsUI.digits'))}</label><label class="admin-checkbox"><input data-config="passwordSymbols" id="passwordSymbols" type="checkbox" checked /> ${escapeHtml(t('toolsUI.symbols'))}</label>` : ""}
        ${tool.id === "random-date" ? `<label><span data-msg="userAdmin.start">${escapeHtml(t('userAdmin.start'))}</span><input data-config="startDate" id="randomStartDate" type="date" value="2000-01-01" /></label><label><span data-msg="global.endDate">${escapeHtml(t('global.endDate'))}</span><input data-config="endDate" id="randomEndDate" type="date" /></label>` : ""}
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;
    if (byId("randomEndDate")) byId("randomEndDate").value = new Date().toISOString().slice(0, 10);
    const workspaceEl = byId("toolWorkbenchBody")?.querySelector("[data-workspace-kind='compact-generator']");
    byId("runRandomToolBtn").addEventListener("click", () => {
      try {
        const values = {
          minimum: byId("randomMinimum")?.value, maximum: byId("randomMaximum")?.value,
          precision: byId("randomPrecision")?.value, count: byId("randomCount")?.value,
          length: byId("randomLength")?.value, alphabet: byId("randomAlphabet")?.value,
          startDate: byId("randomStartDate")?.value, endDate: byId("randomEndDate")?.value,
          passwordUpper: byId("passwordUpper")?.checked, passwordLower: byId("passwordLower")?.checked,
          passwordDigits: byId("passwordDigits")?.checked, passwordSymbols: byId("passwordSymbols")?.checked,
        };
        const result = randomToolResult(tool.id, values);
        const outEl = byId("randomResult");
        outEl.textContent = result;
        outEl.classList.remove("is-fresh");
        void outEl.offsetWidth;
        outEl.classList.add("is-fresh");
        setRandomState(workspaceEl, "settled", outEl);
        setMessage(tool.id === "random-password" ? t('toolRun.password') : t('toolRun.generated'));
      } catch (error) {
        setRandomState(workspaceEl, "idle", byId("randomResult"));
        setMessage(error.message, true);
      }
    });
    byId("copyRandomResultBtn").addEventListener("click", (event) => copyText(byId("randomResult").textContent, event.currentTarget));
    bindConfigControls();
  }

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
    byId("toolWorkbenchTitle").textContent = currentTool.name;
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
    updateWorkbenchActions();
  }

  async function openTool(toolId, pushRoute = true) {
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
    if (pushRoute) bridge.navigate(`/tools/${tool.id}`);
    if (pushRoute || dashboardHadFocus) {
      const target = byId("toolWorkbenchBody")?.querySelector("input:not([type='hidden']):not(:disabled), textarea:not(.hidden):not(:disabled), select:not(:disabled), button:not(:disabled)") || byId("closeToolWorkbenchBtn");
      target?.focus?.({ preventScroll: true });
    }
    recordRecentLocally(tool.id);
    syncRecentLatest(tool.id);
  }

  function closeWorkbench(pushRoute = true) {
    viewRevision++;
    disposeRoom();
    cancelActiveUpload(false);
    stopRandomAnimation();
    const closedToolId = currentTool?.id || lastOpenedToolId;
    const workbenchHadFocus = Boolean(byId("toolWorkbench")?.contains(document.activeElement));
    currentTool = null;
    currentDownload = null;
    byId("toolWorkbench").classList.add("hidden");
    byId("toolWorkbench").setAttribute("aria-hidden", "true");
    byId("toolsDashboard").classList.remove("hidden");
    if (pushRoute) bridge.navigate("/tools");
    if ((pushRoute || workbenchHadFocus) && !byId("toolsPanel")?.classList.contains("hidden")) {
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
    if (match && TOOL_MAP.has(match[1])) await openTool(match[1], false);
    else closeWorkbench(false);
  }

  function prefetchPreferences() {
    if (!bridge?.isAuthenticated?.()) return;
    void loadPreferences({ allowCached: true }).catch(() => {});
  }

  function hide() {
    window.clearTimeout(catalogSearchTimer);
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

  function init(context) {
    bridge = context;
    ensureAccountPreferences();
    bridge?.onPreferencesChanged?.();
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
        const chosen = (toolKbdIndex >= 0 ? cards[toolKbdIndex] : cards[0])?.dataset.toolCard;
        if (chosen) {
          event.preventDefault();
          openTool(chosen, true);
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
    show,
    hide,
    clearWorkspace() {
      editorOwner = "";
      currentTool = null;
      currentDownload = null;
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

  function pdfBytesFromJpegs(images) {
    const encoder = new TextEncoder();
    const objectCount = 2 + images.length * 3;
    const pageIds = images.map((_, index) => 3 + index * 3);
    const objects = new Map();
    objects.set(1, encoder.encode("<< /Type /Catalog /Pages 2 0 R >>"));
    objects.set(2, encoder.encode(`<< /Type /Pages /Count ${images.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>`));
    images.forEach((image, index) => {
      const pageId = 3 + index * 3;
      const imageId = pageId + 1;
      const contentId = pageId + 2;
      const pageWidth = 595;
      const pageHeight = 842;
      const scale = Math.min(pageWidth / image.width, pageHeight / image.height);
      const width = Math.round(image.width * scale * 100) / 100;
      const height = Math.round(image.height * scale * 100) / 100;
      const x = Math.round((pageWidth - width) / 2 * 100) / 100;
      const y = Math.round((pageHeight - height) / 2 * 100) / 100;
      const commands = encoder.encode(`q ${width} 0 0 ${height} ${x} ${y} cm /Im${index + 1} Do Q`);
      objects.set(pageId, encoder.encode(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im${index + 1} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`));
      objects.set(imageId, joinBytes([encoder.encode(`<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.bytes.length} >>\nstream\n`), image.bytes, encoder.encode("\nendstream")]));
      objects.set(contentId, joinBytes([encoder.encode(`<< /Length ${commands.length} >>\nstream\n`), commands, encoder.encode("\nendstream")]));
    });
    const parts = [encoder.encode("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n")];
    const offsets = [0];
    let offset = parts[0].length;
    for (let id = 1; id <= objectCount; id += 1) {
      offsets[id] = offset;
      const part = joinBytes([encoder.encode(`${id} 0 obj\n`), objects.get(id), encoder.encode("\nendobj\n")]);
      parts.push(part);
      offset += part.length;
    }
    const xrefOffset = offset;
    let xref = `xref\n0 ${objectCount + 1}\n0000000000 65535 f \n`;
    for (let id = 1; id <= objectCount; id += 1) xref += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
    xref += `trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
    parts.push(encoder.encode(xref));
    return joinBytes(parts);
  }

  async function fileToJpeg(file) {
    const bitmap = await bitmapFromFile(file);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d", { alpha: false });
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0);
    releaseBitmap(bitmap);
    const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error(t('toolRun.conversion'))), "image/jpeg", 0.9));
    return { width: canvas.width, height: canvas.height, bytes: new Uint8Array(await blob.arrayBuffer()) };
  }

  async function readLocalFiles(input, maximumFiles = 50, maximumBytes = 50 * 1024 * 1024) {
    const files = [...(input.files || [])];
    if (!files.length) throw new Error(t('toolRun.selectFile'));
    if (files.length > maximumFiles) throw new Error(t('toolRun.limit',{a:maximumFiles}));
    const total = files.reduce((sum, file) => sum + file.size, 0);
    if (total > maximumBytes) throw new Error(t('toolRun.size',{a:formatBytes(maximumBytes)}));
    return files;
  }

  async function processFileTool(tool, files, parameter, encoding) {
    if (tool.id.startsWith("file-sha") || tool.id === "file-md5") {
      const algorithm = { "file-md5": "MD5", "file-sha1": "SHA-1", "file-sha256": "SHA-256", "file-sha512": "SHA-512" }[tool.id];
      return { text: (await Promise.all(files.map(async (file) => `${await digestFile(file, algorithm)}  ${file.name}`))).join("\n") };
    }
    if (tool.id === "file-info") return { text: files.map((file) => t('toolRun.fileInfo',{a:file.name,b:file.type||t('ideas.unknown'),c:formatBytes(file.size),d:formatDateTime(new Date(file.lastModified),{dateStyle:'short',timeStyle:'medium'})})).join("\n\n") };
    if (tool.id === "images-pdf") {
      const images = await Promise.all(files.map(fileToJpeg));
      return { blob: new Blob([pdfBytesFromJpegs(images)], { type: "application/pdf" }), name: `images-${Date.now()}.pdf`, text: t('toolRun.pdf',{a:images.length}) };
    }
    if (["files-zip", "batch-zip"].includes(tool.id)) {
      const entries = await Promise.all(files.map(async (file) => ({ name: file.name, data: new Uint8Array(await file.arrayBuffer()) })));
      return { blob: zipBlob(entries), name: `files-${Date.now()}.zip`, text: t('toolRun.packaged',{a:files.length}) };
    }
    if (tool.id === "rename-preview") {
      const prefix = parameter || "file";
      return { text: files.map((file, index) => `${file.name}  →  ${prefix}-${String(index + 1).padStart(3, "0")}${file.name.includes(".") ? `.${file.name.split(".").pop()}` : ""}`).join("\n") };
    }
    if (["txt-merge", "csv-merge", "json-array-merge"].includes(tool.id)) {
      const texts = await Promise.all(files.map((file) => decodeLocalText(file, encoding)));
      if (tool.id === "txt-merge") {
        const output = texts.reduce((merged, text, index) => {
          const separator = index > 0 && merged && text && !merged.endsWith("\n") && !text.startsWith("\n") ? "\n" : "";
          return `${merged}${separator}${text}`;
        }, "");
        return { text: output, blob: new Blob([output], { type: "text/plain;charset=utf-8" }), name: `merged-${Date.now()}.txt` };
      }
      if (tool.id === "csv-merge") {
        const tables = texts.map((text, index) => validateCsvTable(parseCsv(text), files[index].name));
        const header = tables[0][0].map((cell) => String(cell).trim());
        const mismatch = tables.findIndex((table) => table[0].length !== header.length || table[0].some((cell, index) => String(cell).trim() !== header[index]));
        if (mismatch >= 0) throw new Error(t('toolRun.columns',{a:files[mismatch].name}));
        const merged = [tables[0][0], ...tables.flatMap((table) => table.slice(1))];
        const output = csvString(merged);
        return { text: output, blob: new Blob(["\ufeff", output], { type: "text/csv;charset=utf-8" }), name: `merged-${Date.now()}.csv` };
      }
      const output = JSON.stringify(texts.flatMap((text) => { const value = JSON.parse(text); if (!Array.isArray(value)) throw new Error(t('toolRun.arrays')); return value; }), null, 2);
      return { text: output, blob: new Blob([output], { type: "application/json" }), name: `merged-${Date.now()}.json` };
    }
    const file = files[0];
    const text = await decodeLocalText(file, encoding);
    if (tool.id === "csv-json") {
      const rows = validateCsvTable(parseCsv(text), file.name); const headers = rows.shift() || [];
      const names = headers.map((header, index) => String(header).trim() || `column_${index + 1}`);
      if (new Set(names).size !== names.length) throw new Error(t('toolRun.duplicate'));
      const output = JSON.stringify(rows.map((row) => Object.fromEntries(names.map((header, index) => [header, row[index] ?? ""]))), null, 2);
      return { text: output, blob: new Blob([output], { type: "application/json" }), name: `${file.name.replace(/\.[^.]+$/, "")}.json` };
    }
    if (tool.id === "json-csv") {
      const parsed = JSON.parse(text); if (!Array.isArray(parsed)) throw new Error(t('toolRun.array'));
      if (parsed.some((item) => !item || typeof item !== "object" || Array.isArray(item))) throw new Error(t('toolRun.object'));
      const headers = [...new Set(parsed.flatMap((item) => Object.keys(item)))];
      if (parsed.length && !headers.length) throw new Error(t('toolRun.noFields'));
      const output = csvString([headers, ...parsed.map((item) => headers.map((header) => item?.[header] ?? ""))]);
      return { text: output, blob: new Blob(["\ufeff", output], { type: "text/csv;charset=utf-8" }), name: `${file.name.replace(/\.[^.]+$/, "")}.csv` };
    }
    if (tool.id === "text-encoding") return { text, blob: new Blob([text], { type: "text/plain;charset=utf-8" }), name: `${file.name.replace(/\.[^.]+$/, "")}-utf8.txt` };
    if (["text-split", "csv-split"].includes(tool.id)) {
      const size = Math.max(1, Math.min(100000, Number(parameter || 1000)));
      const entries = [];
      if (tool.id === "csv-split") {
        const rows = validateCsvTable(parseCsv(text), file.name);
        const header = rows.shift();
        for (let index = 0; index < rows.length; index += size) {
          const output = csvString([header, ...rows.slice(index, index + size)]);
          entries.push({ name: `part-${String(entries.length + 1).padStart(3, "0")}.csv`, data: new TextEncoder().encode(`\ufeff${output}`) });
        }
      } else {
        const lines = text ? text.replace(/\r\n?/g, "\n").split("\n") : [];
        if (lines[lines.length - 1] === "") lines.pop();
        for (let index = 0; index < lines.length; index += size) {
          entries.push({ name: `part-${String(entries.length + 1).padStart(3, "0")}.txt`, data: new TextEncoder().encode(lines.slice(index, index + size).join("\n")) });
        }
      }
      if (!entries.length) throw new Error(t('toolRun.noRows'));
      return { text: t('toolRun.split',{a:entries.length}), blob: zipBlob(entries), name: `split-${Date.now()}.zip` };
    }
    throw new Error(t('toolRun.unsupported'));
  }

  function aerisDropzoneMarkup({ id, inputId, title, hint, buttonText = t('workflow.files'), accept = "", multiple = false }) {
    return `<label class="file-drop aeris-file-drop" id="${id}" for="${inputId}">
      <span class="aeris-file-drop-icon" aria-hidden="true">${iconSvg("transfer", "ui-icon")}</span>
      <span class="file-drop-title">${escapeHtml(title)}</span>
      <span class="aeris-file-drop-action"><span class="button-secondary aeris-file-trigger-pill">${escapeHtml(buttonText)}</span><span class="aeris-file-drop-sub" data-msg="toolsUI.dropZone">${escapeHtml(t('toolsUI.dropZone'))}</span></span>
      ${hint ? `<small class="file-drop-hint">${escapeHtml(hint)}</small>` : ""}
      <input class="visually-hidden aeris-file-native" id="${inputId}" type="file" ${multiple ? "multiple" : ""} ${accept ? `accept="${escapeHtml(accept)}"` : ""} />
    </label>`;
  }

  function bindAerisDropzone({ dropzoneId, inputId, manifestId, emptyLabel = t('toolRun.file'), maxPreview = 8 }) {
    const dropzone = byId(dropzoneId);
    const input = byId(inputId);
    const manifest = manifestId ? byId(manifestId) : null;
    if (!input) return;

    const renderManifest = () => {
      const list = [...(input.files || [])];
      dropzone?.classList.toggle("has-files", list.length > 0);
      if (!manifest) return;
      manifest.classList.toggle("hidden", !list.length);
      if (!list.length) { manifest.innerHTML = ""; return; }
      const total = list.reduce((sum, f) => sum + f.size, 0);
      manifest.innerHTML = `<div class="tool-file-manifest-head">
        <strong>${escapeHtml(t('toolRun.selected',{a:list.length,b:emptyLabel,c:formatBytes(total)}))}</strong>
        <span class="tool-file-manifest-actions">
          <button class="button-ghost" type="button" data-file-reselect>${escapeHtml(t('toolRun.selectAgain'))}</button>
          <button class="button-ghost danger-text" type="button" data-file-clear data-msg="common.clear">${escapeHtml(t('common.clear'))}</button>
        </span>
      </div>
      <ul>${list.slice(0, maxPreview).map((f) => `<li><span title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</span><small>${formatBytes(f.size)}</small></li>`).join("")}${list.length > maxPreview ? `<li><span>${escapeHtml(t('toolRun.more',{a:list.length-maxPreview,b:emptyLabel}))}</span></li>` : ""}</ul>`;
    };

    manifest?.addEventListener("click", (event) => {
      if (event.target.closest("[data-file-reselect]")) {
        input.click();
      } else if (event.target.closest("[data-file-clear]")) {
        input.value = "";
        renderManifest();
      }
    });

    input.addEventListener("change", renderManifest);
    if (dropzone) {
      dropzone.addEventListener("dragover", (event) => { event.preventDefault(); dropzone.classList.add("is-dragover"); });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
      dropzone.addEventListener("drop", (event) => {
        event.preventDefault();
        dropzone.classList.remove("is-dragover");
        if (event.dataTransfer?.files?.length) {
          try { input.files = event.dataTransfer.files; renderManifest(); } catch (_) {}
        }
      });
    }
  }

  function renderFileTool(tool) {
    const multiple = !["csv-json", "json-csv", "text-encoding", "text-split", "csv-split"].includes(tool.id);
    const acceptsImages = tool.id === "images-pdf";
    const parameterLabel = ["text-split", "csv-split"].includes(tool.id) ? t('toolsUI.rows') : tool.id === "rename-preview" ? t('toolsUI.rename') : t('toolRun.parameter');
    const hasParam = ["text-split", "csv-split", "rename-preview"].includes(tool.id);
    const hasEnc = ["csv-json", "json-csv", "text-encoding", "text-split", "csv-split", "txt-merge", "csv-merge", "json-array-merge"].includes(tool.id);
    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form file-tool-form" data-workspace-kind="file-pipeline">
      <div class="tool-file-pipeline-grid">
        <div class="tool-file-input-col">
          ${aerisDropzoneMarkup({
            id: "fileToolDropzone",
            inputId: "fileToolInput",
            title: t(multiple ? 'toolsUI.dropFiles' : 'toolsUI.dropFile'),
            hint: t('toolsUI.limits'),
            buttonText: multiple ? t('toolsUI.chooseMany') : t('workflow.files'),
            accept: acceptsImages ? "image/*" : "",
            multiple,
          })}
          <div class="tool-file-manifest hidden" id="fileToolManifest" aria-live="polite"></div>
          <div class="tool-options${hasParam || hasEnc ? "" : " hidden"}">
            ${hasParam ? `<label><span>${parameterLabel}</span><input id="fileToolParameter" data-config="parameter" value="${tool.id === "rename-preview" ? "file" : "1000"}" /></label>` : '<input id="fileToolParameter" type="hidden" />'}
            ${hasEnc ? `<label><span data-msg="toolsUI.encoding">${escapeHtml(t('toolsUI.encoding'))}</span><select id="fileToolEncoding" data-config="encoding"><option value="utf-8">UTF-8</option><option value="gbk">GBK</option><option value="big5">Big5</option><option value="shift_jis">Shift-JIS</option></select></label>` : '<select id="fileToolEncoding" class="hidden"><option value="utf-8"></option></select>'}
          </div>
          <div class="tool-command-row"><button class="primary" id="runFileToolBtn" type="button" data-msg="toolsUI.start">${escapeHtml(t('toolsUI.start'))}</button><button class="button-secondary" id="downloadFileToolBtn" type="button" disabled data-msg="workflow.download">${escapeHtml(t('workflow.download'))}</button><button class="button-ghost" id="copyFileToolBtn" type="button" data-msg="toolsUI.copyText">${escapeHtml(t('toolsUI.copyText'))}</button></div>
        </div>
        <div class="tool-file-output-col">
          <div class="tool-pane-head"><span data-msg="toolsUI.result">${escapeHtml(t('toolsUI.result'))}</span><small data-msg="toolsUI.local">${escapeHtml(t('toolsUI.local'))}</small></div>
          <pre class="file-result" id="fileToolResult" data-msg="toolsUI.waitFile">${escapeHtml(t('toolsUI.waitFile'))}</pre>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;
    currentDownload = null;
    bindAerisDropzone({ dropzoneId: "fileToolDropzone", inputId: "fileToolInput", manifestId: "fileToolManifest", emptyLabel: t('toolRun.file'), maxPreview: 8 });
    byId("fileToolInput")?.addEventListener("change", () => {
      byId("fileToolResult")?.classList.remove("is-error");
    });
    byId("runFileToolBtn").addEventListener("click", async () => {
      const button = byId("runFileToolBtn");
      const outEl = byId("fileToolResult");
      button.disabled = true;
      outEl?.classList.remove("is-error");
      setMessage(t('toolRun.busy'));
      try {
        const files = await readLocalFiles(byId("fileToolInput"));
        const result = await processFileTool(tool, files, byId("fileToolParameter").value, byId("fileToolEncoding").value);
        if (outEl) outEl.textContent = result.text || t('toolRun.done');
        currentDownload = result.blob ? { blob: result.blob, name: result.name } : null;
        byId("downloadFileToolBtn").disabled = !currentDownload;
        setMessage(t('toolRun.localDone'));
      } catch (error) {
        if (outEl) {
          outEl.textContent = error.message;
          outEl.classList.add("is-error");
        }
        setMessage(error.message, true);
      } finally { button.disabled = false; }
    });
    byId("downloadFileToolBtn").addEventListener("click", () => currentDownload && downloadBlob(currentDownload.name, currentDownload.blob));
    byId("copyFileToolBtn").addEventListener("click", (event) => copyText(byId("fileToolResult").textContent, event.currentTarget));
    bindConfigControls();
  }

  function canvasBlob(canvas, type = "image/png", quality = 0.88) {
    return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error(t('toolRun.format'))), type, quality));
  }

  function releaseBitmap(bitmap) {
    if (bitmap && typeof bitmap.close === "function") bitmap.close();
  }

  async function bitmapFromFile(file) {
    if (!file.type.startsWith("image/")) throw new Error(t('toolRun.invalidImage',{a:file.name}));
    if (typeof createImageBitmap === "function") {
      try { return await createImageBitmap(file); } catch (_error) { /* Use the image element fallback below. */ }
    }
    return new Promise((resolve, reject) => {
      const source = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => { URL.revokeObjectURL(source); resolve(image); };
      image.onerror = () => { URL.revokeObjectURL(source); reject(new Error(t('toolRun.decode',{a:file.name}))); };
      image.src = source;
    });
  }

  function roundedPath(context, x, y, width, height, radius) {
    const safe = Math.max(0, Math.min(radius, width / 2, height / 2));
    context.beginPath();
    context.moveTo(x + safe, y);
    context.arcTo(x + width, y, x + width, y + height, safe);
    context.arcTo(x + width, y + height, x, y + height, safe);
    context.arcTo(x, y + height, x, y, safe);
    context.arcTo(x, y, x + width, y, safe);
    context.closePath();
  }

  function imageControlValues() {
    const value = (id, fallback = "") => byId(id)?.value ?? fallback;
    return {
      width: Number(value("imageWidth", 0)), height: Number(value("imageHeight", 0)), scale: Number(value("imageScale", 100)),
      quality: Number(value("imageQuality", 85)) / 100, format: value("imageFormat", "image/png"), angle: Number(value("imageAngle", 90)),
      flip: value("imageFlip", "horizontal"),
      radius: Number(value("imageRadius", 32)), text: value("imageWatermarkText", "WYJ"), color: value("imageColorText", value("imageColor", "#7ed8ff")),
      background: value("imageBackground", "#07111f"), x: Number(value("imageRegionX", 25)), y: Number(value("imageRegionY", 25)),
      regionWidth: Number(value("imageRegionWidth", 50)), regionHeight: Number(value("imageRegionHeight", 30)), blur: Number(value("imageBlur", 8)),
      gradientEnd: value("imageGradientEnd", "#246da8"), gradientAngle: Number(value("imageGradientAngle", 135)),
    };
  }

  async function imageCanvas(toolId, bitmap, values, overlayBitmap = null) {
    let sourceX = 0; let sourceY = 0; let sourceWidth = bitmap.width; let sourceHeight = bitmap.height;
    let width = bitmap.width; let height = bitmap.height;
    const ratioMap = { "crop-square": 1, "crop-four-three": 4 / 3, "crop-sixteen-nine": 16 / 9 };
    if (toolId === "image-resize") { width = Math.max(1, Math.round(values.width || bitmap.width)); height = Math.max(1, Math.round(values.height || bitmap.height)); }
    if (toolId === "image-scale") { width = Math.max(1, Math.round(bitmap.width * values.scale / 100)); height = Math.max(1, Math.round(bitmap.height * values.scale / 100)); }
    if (ratioMap[toolId]) {
      const ratio = ratioMap[toolId];
      if (bitmap.width / bitmap.height > ratio) { sourceWidth = bitmap.height * ratio; sourceX = (bitmap.width - sourceWidth) / 2; }
      else { sourceHeight = bitmap.width / ratio; sourceY = (bitmap.height - sourceHeight) / 2; }
      width = Math.round(sourceWidth); height = Math.round(sourceHeight);
    }
    if (toolId === "image-crop") {
      sourceX = bitmap.width * values.x / 100; sourceY = bitmap.height * values.y / 100;
      sourceWidth = bitmap.width * values.regionWidth / 100; sourceHeight = bitmap.height * values.regionHeight / 100;
      width = Math.max(1, Math.round(sourceWidth)); height = Math.max(1, Math.round(sourceHeight));
    }
    const rotation = toolId === "image-rotate" ? ((values.angle % 360) + 360) % 360 : 0;
    if (rotation === 90 || rotation === 270) [width, height] = [height, width];
    const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
    const context = canvas.getContext("2d"); context.imageSmoothingQuality = "high";
    if (["image-format", "image-compress"].includes(toolId) && values.format === "image/jpeg") { context.fillStyle = values.background; context.fillRect(0, 0, width, height); }
    context.save();
    if (rotation) { context.translate(width / 2, height / 2); context.rotate(rotation * Math.PI / 180); context.translate(-(rotation === 90 || rotation === 270 ? height : width) / 2, -(rotation === 90 || rotation === 270 ? width : height) / 2); }
    if (toolId === "image-flip") {
      if (values.flip === "vertical") { context.translate(0, height); context.scale(1, -1); }
      else if (values.flip === "both") { context.translate(width, height); context.scale(-1, -1); }
      else { context.translate(width, 0); context.scale(-1, 1); }
    }
    if (toolId === "image-rounded") { roundedPath(context, 0, 0, width, height, values.radius); context.clip(); }
    if (toolId === "image-avatar") { context.beginPath(); context.arc(width / 2, height / 2, Math.min(width, height) / 2, 0, Math.PI * 2); context.clip(); }
    if (toolId === "image-blur") context.filter = `blur(${Math.max(0, Math.min(40, values.blur))}px)`;
    const drawWidth = rotation === 90 || rotation === 270 ? height : width;
    const drawHeight = rotation === 90 || rotation === 270 ? width : height;
    context.drawImage(bitmap, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, drawWidth, drawHeight);
    context.restore();
    if (["text-watermark", "tile-watermark"].includes(toolId)) {
      context.save(); context.fillStyle = values.color; context.globalAlpha = 0.55; context.font = `600 ${Math.max(16, Math.round(Math.min(width, height) / 18))}px sans-serif`;
      if (toolId === "tile-watermark") {
        context.rotate(-20 * Math.PI / 180);
        for (let y = -height; y < height * 2; y += 120) for (let x = -width; x < width * 2; x += 220) context.fillText(values.text, x, y);
      } else { context.textAlign = "right"; context.textBaseline = "bottom"; context.fillText(values.text, width - 24, height - 20); }
      context.restore();
    }
    if (toolId === "image-watermark" && overlayBitmap) {
      const targetWidth = width * 0.24; const targetHeight = overlayBitmap.height * targetWidth / overlayBitmap.width;
      context.save(); context.globalAlpha = 0.75; context.drawImage(overlayBitmap, width - targetWidth - 20, height - targetHeight - 20, targetWidth, targetHeight); context.restore();
    }
    if (["image-mosaic", "image-redact"].includes(toolId)) {
      const x = Math.round(width * values.x / 100); const y = Math.round(height * values.y / 100);
      const regionWidth = Math.max(1, Math.round(width * values.regionWidth / 100)); const regionHeight = Math.max(1, Math.round(height * values.regionHeight / 100));
      if (toolId === "image-redact") { context.fillStyle = "#000"; context.fillRect(x, y, regionWidth, regionHeight); }
      else {
        const small = document.createElement("canvas"); small.width = Math.max(1, Math.round(regionWidth / 14)); small.height = Math.max(1, Math.round(regionHeight / 14));
        small.getContext("2d").drawImage(canvas, x, y, regionWidth, regionHeight, 0, 0, small.width, small.height);
        context.imageSmoothingEnabled = false; context.drawImage(small, 0, 0, small.width, small.height, x, y, regionWidth, regionHeight); context.imageSmoothingEnabled = true;
      }
    }
    return canvas;
  }

  function extractColors(canvas, count = 8) {
    const context = canvas.getContext("2d");
    const sample = document.createElement("canvas"); sample.width = 80; sample.height = 80;
    sample.getContext("2d").drawImage(canvas, 0, 0, 80, 80);
    const data = sample.getContext("2d").getImageData(0, 0, 80, 80).data;
    const colors = new Map();
    for (let index = 0; index < data.length; index += 16) {
      if (data[index + 3] < 128) continue;
      const rgb = [data[index], data[index + 1], data[index + 2]].map((value) => Math.round(value / 32) * 32).map((value) => Math.min(255, value));
      const key = rgb.join(","); colors.set(key, (colors.get(key) || 0) + 1);
    }
    return [...colors.entries()].sort((a, b) => b[1] - a[1]).slice(0, count).map(([key]) => `#${key.split(",").map((value) => Number(value).toString(16).padStart(2, "0")).join("")}`);
  }

  function imageFields(toolId) {
    const fields = [];
    if (toolId === "image-resize") fields.push(`<label><span data-msg="toolsUI.width">${escapeHtml(t('toolsUI.width'))}</span><input id="imageWidth" data-config="width" type="number" min="1" value="1200" /></label><label><span data-msg="toolsUI.height">${escapeHtml(t('toolsUI.height'))}</span><input id="imageHeight" data-config="height" type="number" min="1" value="800" /></label>`);
    if (toolId === "image-scale") fields.push(`<label><span data-msg="toolsUI.scale">${escapeHtml(t('toolsUI.scale'))}</span><input id="imageScale" data-config="scale" type="number" min="1" max="1000" value="50" /></label>`);
    if (["image-compress", "image-batch-compress", "image-format"].includes(toolId)) fields.push(`<label><span data-msg="toolsUI.format">${escapeHtml(t('toolsUI.format'))}</span><select id="imageFormat" data-config="format"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label><label><span data-msg="toolsUI.quality">${escapeHtml(t('toolsUI.quality'))}</span><input id="imageQuality" data-config="quality" type="number" min="10" max="100" value="85" /></label>`);
    if (toolId === "image-rotate") fields.push(`<label><span data-msg="home.rotation">${escapeHtml(t('home.rotation'))}</span><select id="imageAngle" data-config="angle"><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></label>`);
    if (toolId === "image-flip") fields.push(`<label><span data-msg="toolsUI.flip">${escapeHtml(t('toolsUI.flip'))}</span><select id="imageFlip" data-config="flip"><option value="horizontal" data-msg="toolsUI.horizontal">${escapeHtml(t('toolsUI.horizontal'))}</option><option value="vertical" data-msg="toolsUI.vertical">${escapeHtml(t('toolsUI.vertical'))}</option><option value="both" data-msg="toolsUI.both">${escapeHtml(t('toolsUI.both'))}</option></select></label>`);
    if (toolId === "image-rounded") fields.push(`<label><span data-msg="toolsUI.radius">${escapeHtml(t('toolsUI.radius'))}</span><input id="imageRadius" data-config="radius" type="number" min="0" value="32" /></label>`);
    if (["text-watermark", "tile-watermark"].includes(toolId)) fields.push(`<label><span data-msg="toolsUI.watermark">${escapeHtml(t('toolsUI.watermark'))}</span><input id="imageWatermarkText" data-config="text" value="WYJ" /></label><label><span data-msg="toolsUI.watermarkColor">${escapeHtml(t('toolsUI.watermarkColor'))}</span><input id="imageColor" data-config="color" type="color" value="#7ed8ff" /></label>`);
    if (["image-crop", "image-mosaic", "image-redact"].includes(toolId)) fields.push(`<label><span data-msg="toolsUI.left">${escapeHtml(t('toolsUI.left'))}</span><input id="imageRegionX" data-config="x" type="number" min="0" max="100" value="25" /></label><label><span data-msg="toolsUI.top">${escapeHtml(t('toolsUI.top'))}</span><input id="imageRegionY" data-config="y" type="number" min="0" max="100" value="25" /></label><label><span data-msg="toolsUI.widthPct">${escapeHtml(t('toolsUI.widthPct'))}</span><input id="imageRegionWidth" data-config="regionWidth" type="number" min="1" max="100" value="50" /></label><label><span data-msg="toolsUI.heightPct">${escapeHtml(t('toolsUI.heightPct'))}</span><input id="imageRegionHeight" data-config="regionHeight" type="number" min="1" max="100" value="30" /></label>`);
    if (toolId === "image-blur") fields.push(`<label><span data-msg="toolsUI.blur">${escapeHtml(t('toolsUI.blur'))}</span><input id="imageBlur" data-config="blur" type="number" min="0" max="40" value="8" /></label>`);
    if (["gradient-generator", "gradient-css"].includes(toolId)) fields.push(`<label><span data-msg="toolsUI.startColor">${escapeHtml(t('toolsUI.startColor'))}</span><input id="imageColor" data-config="color" type="color" value="#07111f" /></label><label><span data-msg="toolsUI.endColor">${escapeHtml(t('toolsUI.endColor'))}</span><input id="imageGradientEnd" data-config="gradientEnd" type="color" value="#246da8" /></label><label><span data-msg="toolsUI.angle">${escapeHtml(t('toolsUI.angle'))}</span><input id="imageGradientAngle" data-config="gradientAngle" type="number" value="135" /></label>`);
    if (toolId === "color-convert") fields.push(`<label class="tool-wide"><span data-msg="toolsUI.hex">${escapeHtml(t('toolsUI.hex'))}</span><input id="imageColorText" data-config="color" value="#246da8" placeholder="#246da8 / rgb(36,109,168) / hsl(204,65%,40%)" /></label>`);
    if (toolId === "solid-image") fields.push(`<label><span data-msg="toolsUI.color">${escapeHtml(t('toolsUI.color'))}</span><input id="imageColor" data-config="color" type="color" value="#246da8" /></label>`);
    if (["solid-image", "gradient-generator"].includes(toolId)) fields.push(`<label><span data-msg="toolsUI.width">${escapeHtml(t('toolsUI.width'))}</span><input id="imageWidth" data-config="width" type="number" min="1" value="1200" /></label><label><span data-msg="toolsUI.height">${escapeHtml(t('toolsUI.height'))}</span><input id="imageHeight" data-config="height" type="number" min="1" value="630" /></label>`);
    return fields.join("");
  }

  async function processImageTool(tool, files, overlayFile) {
    const values = imageControlValues();
    if (tool.id === "color-convert") {
      const [red, green, blue] = parseColorValue(values.color); const [hue, saturation, light] = rgbToHsl(red, green, blue);
      const hex = rgbToHex(red, green, blue).toUpperCase();
      const canvas = document.createElement("canvas"); canvas.width = 480; canvas.height = 180;
      const context = canvas.getContext("2d"); context.fillStyle = hex; context.fillRect(0, 0, canvas.width, canvas.height);
      return { text: `${hex}\nRGB(${red}, ${green}, ${blue})\nHSL(${hue}, ${saturation}%, ${light}%)`, canvas };
    }
    if (["gradient-generator", "gradient-css", "solid-image"].includes(tool.id)) {
      const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.min(4096, values.width || 1200)); canvas.height = Math.max(1, Math.min(4096, values.height || 630));
      const context = canvas.getContext("2d");
      if (tool.id === "solid-image") context.fillStyle = values.color;
      else {
        const angle = values.gradientAngle * Math.PI / 180; const x = Math.cos(angle); const y = Math.sin(angle);
        const gradient = context.createLinearGradient(canvas.width * (0.5 - x / 2), canvas.height * (0.5 - y / 2), canvas.width * (0.5 + x / 2), canvas.height * (0.5 + y / 2));
        gradient.addColorStop(0, values.color); gradient.addColorStop(1, values.gradientEnd); context.fillStyle = gradient;
      }
      context.fillRect(0, 0, canvas.width, canvas.height);
      const code = tool.id === "solid-image" ? `background: ${values.color};` : `background: linear-gradient(${values.gradientAngle}deg, ${values.color}, ${values.gradientEnd});`;
      if (tool.id === "gradient-css") return { text: code, canvas };
      return { text: code, canvas, blob: await canvasBlob(canvas), name: `${tool.id}-${Date.now()}.png` };
    }
    if (!files.length) throw new Error(t('toolRun.selectImage'));
    if (tool.id === "image-pdf") {
      const images = await Promise.all(files.map(fileToJpeg));
      return { text: t('toolRun.pdf',{a:images.length}), blob: new Blob([pdfBytesFromJpegs(images)], { type: "application/pdf" }), name: `image-${Date.now()}.pdf` };
    }
    if (["exif-view", "gps-warning"].includes(tool.id)) return { text: exifSummary(new Uint8Array(await files[0].arrayBuffer())) };
    const batch = ["image-batch-compress"].includes(tool.id);
    const sourceFiles = batch ? files : [files[0]];
    const overlay = overlayFile ? await bitmapFromFile(overlayFile) : null;
    const outputs = [];
    let previewCanvas = null;
    for (const file of sourceFiles) {
      const bitmap = await bitmapFromFile(file);
      const effectiveTool = tool.id === "image-batch-compress" ? "image-compress" : ["exif-remove", "favicon-generator", "multi-icon-zip", "color-extract"].includes(tool.id) ? "image-format" : tool.id;
      let canvas = await imageCanvas(effectiveTool, bitmap, values, overlay);
      if (tool.id === "favicon-generator") {
        const resized = document.createElement("canvas"); resized.width = 32; resized.height = 32; resized.getContext("2d").drawImage(canvas, 0, 0, 32, 32); canvas = resized;
      }
      previewCanvas = canvas;
      if (tool.id === "color-extract") { releaseBitmap(bitmap); releaseBitmap(overlay); return { text: extractColors(canvas).join("\n"), canvas }; }
      if (tool.id === "exif-remove" && file.type === "image/jpeg") {
        const cleanBytes = stripJpegMetadata(new Uint8Array(await file.arrayBuffer()));
        const blob = new Blob([cleanBytes], { type: "image/jpeg" });
        outputs.push({ name: `${file.name.replace(/\.[^.]+$/, "")}-metadata-removed.jpg`, data: cleanBytes, blob });
        releaseBitmap(bitmap);
        continue;
      }
      if (tool.id === "multi-icon-zip") {
        const entries = [];
        for (const size of [16, 32, 48, 64, 128, 192, 512]) {
          const icon = document.createElement("canvas"); icon.width = size; icon.height = size; icon.getContext("2d").drawImage(canvas, 0, 0, size, size);
          entries.push({ name: `icon-${size}.png`, data: new Uint8Array(await (await canvasBlob(icon)).arrayBuffer()) });
        }
        releaseBitmap(bitmap); releaseBitmap(overlay);
        return { text: t('toolRun.icons'), canvas, blob: zipBlob(entries), name: `icons-${Date.now()}.zip` };
      }
      const format = tool.id === "image-format" || tool.id.includes("compress")
        ? values.format
        : tool.id === "exif-remove" && file.type === "image/webp" ? "image/webp" : "image/png";
      const blob = await canvasBlob(canvas, format, values.quality);
      const extension = blob.type === "image/jpeg" ? "jpg" : blob.type === "image/webp" ? "webp" : "png";
      outputs.push({ name: `${file.name.replace(/\.[^.]+$/, "")}-${tool.id}.${extension}`, data: new Uint8Array(await blob.arrayBuffer()), blob });
      releaseBitmap(bitmap);
    }
    releaseBitmap(overlay);
    if (outputs.length > 1) return { text: t('toolRun.images',{a:outputs.length}), canvas: previewCanvas, blob: zipBlob(outputs), name: `images-${Date.now()}.zip` };
    return { text: t('toolRun.output',{a:formatBytes(outputs[0].blob.size)}), canvas: previewCanvas, blob: outputs[0].blob, name: outputs[0].name };
  }

  function renderImageTool(tool) {
    const standalone = ["color-convert", "gradient-generator", "gradient-css", "solid-image"].includes(tool.id);
    const multiple = ["image-batch-compress", "image-pdf"].includes(tool.id);
    const fieldsMarkup = imageFields(tool.id);
    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form image-tool-form" data-workspace-kind="studio-preview">
      <div class="tool-studio-grid">
        <div class="tool-studio-controls">
          ${standalone ? "" : `${aerisDropzoneMarkup({
            id: "imageToolDropzone",
            inputId: "imageToolInput",
            title: t(multiple ? 'toolsUI.images' : 'toolsUI.image'),
            hint: t('toolsUI.imageLimits'),
            buttonText: multiple ? t('toolsUI.imagesMulti') : t('trial.pick'),
            accept: "image/png,image/jpeg,image/webp,image/gif",
            multiple,
          })}<div class="tool-file-manifest hidden" id="imageToolManifest" aria-live="polite"></div>`}
          ${tool.id === "image-watermark" ? `${aerisDropzoneMarkup({
            id: "imageOverlayDropzone",
            inputId: "imageOverlayInput",
            title: t('toolsUI.watermarkImage'),
            hint: t('toolsUI.transparent'),
            buttonText: t('toolsUI.pickWatermark'),
            accept: "image/*",
            multiple: false,
          })}<div class="tool-file-manifest hidden" id="imageOverlayManifest" aria-live="polite"></div>` : ""}
          ${fieldsMarkup ? `<div class="tool-options">${fieldsMarkup}</div>` : ""}
          <div class="tool-command-row"><button class="primary" id="runImageToolBtn" type="button" data-msg="toolsUI.start">${escapeHtml(t('toolsUI.start'))}</button><button class="button-secondary" id="downloadImageToolBtn" type="button" disabled data-msg="workflow.download">${escapeHtml(t('workflow.download'))}</button><button class="button-ghost" id="copyImageTextBtn" type="button" data-msg="toolsUI.copyInfo">${escapeHtml(t('toolsUI.copyInfo'))}</button></div>
        </div>
        <div class="tool-studio-stage">
          <div class="tool-pane-head"><span data-msg="toolsUI.preview">${escapeHtml(t('toolsUI.preview'))}</span><small data-msg="toolsUI.compareImage">${escapeHtml(t('toolsUI.compareImage'))}</small></div>
          <div class="image-preview" id="imageToolPreview"><span class="image-preview-placeholder" data-msg="toolsUI.processed">${escapeHtml(t('toolsUI.processed'))}</span></div>
          <pre class="file-result" id="imageToolResult" data-msg="toolsUI.waiting">${escapeHtml(t('toolsUI.waiting'))}</pre>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;
    currentDownload = null;
    if (!standalone) {
      bindAerisDropzone({ dropzoneId: "imageToolDropzone", inputId: "imageToolInput", manifestId: "imageToolManifest", emptyLabel: t('search.image'), maxPreview: 4 });
    }
    if (tool.id === "image-watermark") {
      bindAerisDropzone({ dropzoneId: "imageOverlayDropzone", inputId: "imageOverlayInput", manifestId: "imageOverlayManifest", emptyLabel: t('toolRun.watermark'), maxPreview: 1 });
    }
    byId("runImageToolBtn").addEventListener("click", async () => {
      const button = byId("runImageToolBtn"); button.disabled = true; setMessage(t('toolRun.processing'));
      try {
        const files = standalone ? [] : await readLocalFiles(byId("imageToolInput"), 20, 50 * 1024 * 1024);
        const result = await processImageTool(tool, files, byId("imageOverlayInput")?.files?.[0]);
        byId("imageToolResult").textContent = result.text || t('toolRun.done');
        const preview = byId("imageToolPreview"); preview.innerHTML = "";
        if (result.canvas) { const shown = document.createElement("canvas"); const scale = Math.min(1, 720 / result.canvas.width, 460 / result.canvas.height); shown.width = Math.max(1, Math.round(result.canvas.width * scale)); shown.height = Math.max(1, Math.round(result.canvas.height * scale)); shown.getContext("2d").drawImage(result.canvas, 0, 0, shown.width, shown.height); preview.appendChild(shown); }
        else { preview.innerHTML = `<span class="image-preview-placeholder">${escapeHtml(t('toolRun.document'))}</span>`; }
        currentDownload = result.blob ? { blob: result.blob, name: result.name } : null;
        byId("downloadImageToolBtn").disabled = !currentDownload;
        setMessage(t('toolRun.localDone'));
      } catch (error) { setMessage(error.message, true); }
      finally { button.disabled = false; }
    });
    byId("downloadImageToolBtn").addEventListener("click", () => currentDownload && downloadBlob(currentDownload.name, currentDownload.blob));
    byId("copyImageTextBtn").addEventListener("click", (event) => copyText(byId("imageToolResult").textContent, event.currentTarget));
    bindConfigControls();
  }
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
