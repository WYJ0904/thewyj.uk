import { createWorkflowSchema } from "./js/tools/workflow-schema.js?release=20261219-aeris-task54-architecture";
import { createWorkflowInput } from "./js/tools/workflow-input.js?release=20261219-aeris-task54-architecture";
import { createWorkflowOutput } from "./js/tools/workflow-output.js?release=20261219-aeris-task54-architecture";
import { createWorkflowRunner } from "./js/tools/workflow-runner.js?release=20261219-aeris-task54-architecture";
import { createWorkflowEdges } from "./js/tools/workflow-edges.js?release=20261219-aeris-task54-architecture";
(() => {
  "use strict";

  const root = typeof window === "undefined" ? globalThis : window;
  /** #7: feedback helper published by js/core/perf.js (classic script boundary). */
  const perf = () => root.WYJPerf;
  async function withFeedback(element, name, action) {
    const helper = perf()?.withInteractionFeedback;
    return helper ? helper(element, name, action) : action();
  }
  const MAX_WORLD_NODE_OFFSET = 4800;
  const OFFLINE_ACCESS_MAX_AGE_MS = 24 * 60 * 60 * 1000;
  let bridge = null;
  const {
    SCHEMA_VERSION, MAX_WORKFLOW_BYTES, MAX_WORKFLOWS, MAX_STEPS, WORKFLOW_TOOL_ID, wfText,
    statusText, CONFIG_SCHEMAS, CAPABILITY_REGISTRY, TEMPLATE_DEFINITIONS, isPlainObject, cloneJson,
    nowIso, randomId, normalizeConfig, outputTypesFor, validateStepSequence, validateWorkflow,
    blankWorkflow, workflowFromTemplate,
  } = createWorkflowSchema({
    root,
    get bridge() { return bridge; },
  });
  let automation;
  async function loadAutomation() {
    const { mountAutomation } = await import("./js/tools/workflow-automation.js?release=20261219-aeris-task54-architecture");
    const {parseMoney}=await import("./js/finance/money.js?release=20261219-aeris-task54-architecture");
    const {showQrCode}=await import("./js/tools/share-viewer.js?release=20261219-aeris-task54-architecture");
    automation ??= mountAutomation({parseMoney,showQrCode,
      accountId, byId, escapeHtml, setSaveMessage, setListFeedback, setViewMode,
      api: payload => {
        if (accessOptions.offline || root.navigator?.onLine === false) throw new Error(wfText('offlineAutomation'));
        return bridge.api("/api/workflows", payload);
      },
      openRecord: id => bridge.openWorkflowRecord(id),
      feedback: withFeedback, selectedWorkflow, closeEditorMoreMenu,
      importManual: steps => importWorkflowFile(new Blob([JSON.stringify({
        ...blankWorkflow(wfText('importedManual')), steps: steps.map(step => ({ ...step, id:randomId("step") })),
      })])),
      fit() {
        const viewport=byId("workflowCanvasViewport"), graph=byId("automationGraph");
        const zoom=isMobileCanvas()?1:Math.min(1,(viewport.clientWidth-48)/graph.offsetWidth,(viewport.clientHeight-48)/graph.offsetHeight);
        canvasViewport={zoom,panX:Math.round((viewport.clientWidth-graph.offsetWidth*zoom)/2),panY:Math.round((viewport.clientHeight-graph.offsetHeight*zoom)/2)};
        applyCanvasTransform({animate:true});
      },
    });
    return automation;
  }
  let initialized = false;
  let workflows = [];
  let selectedWorkflowId = "";
  let cloudConfigIds = new Map();
  let accessOptions = { offline: false, access: null };
  const workflowSessionStates = new Map();
  const activeRunsBySession = new Map();
  let lastSeenAccountId = "";
  let pendingFilePickerMode = "replace";
  let draggedStepId = "";

  function currentSessionKey(workflowId = selectedWorkflowId) {
    if (!workflowId) return "";
    return `${accountId()}::${workflowId}`;
  }

  function currentActiveRun() {
    const key = currentSessionKey();
    return key ? activeRunsBySession.get(key) || null : null;
  }

  function currentLastOutput() {
    const key = currentSessionKey();
    return key ? workflowSessionStates.get(key)?.lastOutput || null : null;
  }

  function byId(id) {
    return typeof document === "undefined" ? null : document.getElementById(id);
  }

  function account() {
    return bridge?.account?.() || null;
  }

  function accountId() {
    return String(bridge?.accountId?.() || account()?.id || "guest");
  }

  function isAdministrator(value = account()) {
    return Boolean(value?.is_super_admin && value?.role === "super_admin");
  }

  function entitlementSet(value = account()) {
    return new Set(Array.isArray(value?.entitlements) ? value.entitlements : []);
  }

  function hasEntitlement(code, value = account()) {
    return isAdministrator(value) || entitlementSet(value).has(code);
  }

  function storageKey() {
    return `wyjToolWorkflows:v${SCHEMA_VERSION}:${accountId()}`;
  }

  function accessCacheKey() {
    return `wyjWorkflowAccess:v1:${accountId()}`;
  }

  function cloudIdsKey() {
    return `wyjWorkflowCloudIds:v1:${accountId()}`;
  }

  function persistCloudConfigIds() {
    if (!account()?.id) return;
    safeLocalSet(cloudIdsKey(), JSON.stringify(Object.fromEntries(cloudConfigIds.entries())));
  }

  function loadPersistedCloudConfigIds() {
    if (!account()?.id) return;
    try {
      const parsed = JSON.parse(safeLocalGet(cloudIdsKey()) || "{}");
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof k === "string" && typeof v === "string" && v && !cloudConfigIds.has(k)) {
            cloudConfigIds.set(k, v);
          }
        }
      }
    } catch (_) {}
  }

  function safeLocalGet(key) {
    try { return root.localStorage?.getItem(key) || ""; } catch (_) { return ""; }
  }

  function safeLocalSet(key, value) {
    try { root.localStorage?.setItem(key, value); return true; } catch (_) { return false; }
  }

  function loadLocalWorkflows() {
    loadPersistedCloudConfigIds();
    try {
      const parsed = JSON.parse(safeLocalGet(storageKey()) || "{}");
      const source = Array.isArray(parsed.workflows) ? parsed.workflows : [];
      workflows = source.slice(0, MAX_WORKFLOWS).flatMap((item) => {
        try { return [validateWorkflow(item)]; } catch (_) { return []; }
      });
      selectedWorkflowId = workflows.some((item) => item.id === parsed.selected_id) ? parsed.selected_id : workflows[0]?.id || "";
    } catch (_) {
      workflows = [];
      selectedWorkflowId = "";
    }
  }

  function persistLocalWorkflows() {
    const payload = { schema_version: SCHEMA_VERSION, selected_id: selectedWorkflowId, workflows: workflows.slice(0, MAX_WORKFLOWS) };
    if (!safeLocalSet(storageKey(), JSON.stringify(payload))) setSaveMessage(wfText('storage'), true);
  }

  function selectedWorkflow() {
    return workflows.find((item) => item.id === selectedWorkflowId) || null;
  }

  function rememberOnlineAccess(options) {
    if (options?.offline || !options?.access?.account) return;
    const value = options.access.account;
    safeLocalSet(accessCacheKey(), JSON.stringify({
      account_id: accountId(),
      entitlements: [...entitlementSet(value)],
      is_admin: isAdministrator(value),
      checked_at: Date.now(),
    }));
  }

  function recentOfflineEntitlements() {
    try {
      const value = JSON.parse(safeLocalGet(accessCacheKey()) || "{}");
      if (String(value.account_id || "") !== accountId()) return null;
      if (!Number.isFinite(value.checked_at) || Date.now() - value.checked_at > OFFLINE_ACCESS_MAX_AGE_MS) return null;
      return value.is_admin ? new Set(["*"]) : new Set(Array.isArray(value.entitlements) ? value.entitlements : []);
    } catch (_) {
      return null;
    }
  }

  function permissionAvailable(code) {
    if (!accessOptions.offline) return hasEntitlement(code);
    const cached = recentOfflineEntitlements();
    return Boolean(cached && (cached.has("*") || cached.has(code)));
  }

  function requirePermission(code, label) {
    if (!permissionAvailable(code)) {
      if (accessOptions.offline) throw new Error(wfText('accessOffline', {a:label}));
      throw new Error(wfText('access', {a:label}));
    }
  }

  function setAccess(options = {}) {
    accessOptions = { offline: Boolean(options.offline), access: options.access || null };
    rememberOnlineAccess(accessOptions);
  }

  const {
    createResource, cleanupResource, primitive, executeWorkflow, createRunner, inputTypesFor,
    sequenceOutputTypes, fileSizeTotal, getWorkflowInputPolicy, fileMatchErrorForPolicy,
    validateInputFilesForPolicy, resourceFromFiles,
  } = createWorkflowRunner({
    root, wfText, CAPABILITY_REGISTRY, isPlainObject, cloneJson, outputTypesFor,
    validateStepSequence, validateWorkflow, requirePermission, formatTypesLabel, formatBytes,
  });
  const CAPABILITY_META = Object.freeze({
    "text-encoding": { category: "text", get categoryLabel(){ return wfText('textTools'); }, icon: "text", get description(){ return wfText('readText'); } },
    "remove-empty-lines": { category: "text", get categoryLabel(){ return wfText('textTools'); }, icon: "trimLines", get description(){ return wfText('blank'); } },
    "dedupe-lines": { category: "text", get categoryLabel(){ return wfText('textTools'); }, icon: "dedupe", get description(){ return wfText('unique'); } },
    "sort-lines": { category: "text", get categoryLabel(){ return wfText('textTools'); }, icon: "sort", get description(){ return wfText('reorder'); } },
    "csv-json": { category: "convert", get categoryLabel(){ return wfText('data'); }, icon: "table", get description(){ return wfText('csvRead'); } },
    "json-csv": { category: "convert", get categoryLabel(){ return wfText('data'); }, icon: "table", get description(){ return wfText('jsonRead'); } },
    "text-split": { category: "archive", get categoryLabel(){ return wfText('archiveTools'); }, icon: "split", get description(){ return wfText('splitLines'); } },
    "image-resize": { category: "image", get categoryLabel(){ return wfText('imageTools'); }, icon: "resize", get description(){ return wfText('resizeHelp'); } },
    "image-format": { category: "image", get categoryLabel(){ return wfText('imageTools'); }, icon: "format", get description(){ return wfText('convertHelp'); } },
    "text-watermark": { category: "image", get categoryLabel(){ return wfText('imageTools'); }, icon: "watermark", get description(){ return wfText('markHelp'); } },
    "exif-remove": { category: "image", get categoryLabel(){ return wfText('imageTools'); }, icon: "shield", get description(){ return wfText('stripHelp'); } },
    "files-zip": { category: "archive", get categoryLabel(){ return wfText('archiveTools'); }, icon: "zip", get description(){ return wfText('zipHelp'); } },
  });

  const NODE_CATEGORIES = Object.freeze([
    { id: "all", get label(){ return wfText('all'); } },
    { id: "text", get label(){ return wfText('textTools'); } },
    { id: "convert", get label(){ return wfText('data'); } },
    { id: "image", get label(){ return wfText('imageTools'); } },
    { id: "archive", get label(){ return wfText('archiveTools'); } },
  ]);

  const TYPE_LABELS = Object.freeze({
    get "text-file"(){ return wfText('inputText'); },
    get text(){ return wfText('text'); },
    json: "JSON",
    get image(){ return wfText('image'); },
    get "image-list"(){ return wfText('images'); },
    get "file-list"(){ return wfText('files'); },
    get archive(){ return wfText('archive'); },
  });

  const WF_ICON_PATHS = Object.freeze({
    text: '<path d="M4 6h16M4 12h11M4 18h14"/>',
    trimLines: '<path d="M4 6h16M4 18h16M8 12h8"/><path d="m12 8-2 2h4l-2-2zm0 8-2-2h4l-2 2z"/>',
    dedupe: '<path d="M4 7h11M4 12h8M4 17h11"/><path d="m16 10 2 2 3-3"/>',
    sort: '<path d="M7 5v14M4 16l3 3 3-3M14 7h6M14 12h4M14 17h2"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16M15 10v10"/>',
    split: '<path d="M4 6h6v12H4zM14 6h6v12h-6zM12 4v16"/>',
    resize: '<path d="M15 4h5v5M20 4l-6 6M9 20H4v-5M4 20l6-6"/>',
    format: '<path d="M7 7h10l-2.5-2.5M17 17H7l2.5 2.5M17 7v4M7 17v-4"/>',
    watermark: '<path d="M4 7h16M8 7v10M16 7v10M6 17h12"/>',
    shield: '<path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6z"/><path d="m9.5 12 2 2 3.5-4"/>',
    zip: '<path d="M6 3h8l4 4v14H6z"/><path d="M12 6v2M12 10v2M12 14v2M10 17h4"/>',
    play: '<polygon points="6 4 20 12 6 20 6 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
    arrowRight: '<path d="m9 6 6 6-6 6"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>',
  });

  const COLOR_SWATCHES = Object.freeze(["#ffffff", "#242424", "#b83328", "#2d5a9e"]);

  let viewMode = "list";
  let selectedStepId = "";
  let runnerExpanded = false;
  let workflowSearchQuery = "";
  let pickerOpen = false;
  let pickerInsertIndex = -1;
  let pickerCategory = "all";
  let pickerSearchQuery = "";
  let pickerActiveIndex = 0;
  let openRowMenuId = "";
  let canvasViewport = { panX: 0, panY: 0, zoom: 1 };
  let canvasNodeOffsets = {};
  let currentRunEpoch = 0;
  let execVisualState = null;
  const nodeShiftAnims = new Map();
  let lastStatuses = [];
  let lastRunError = null;
  let pointerDragState = null;
  let suppressStepClickUntil = 0;
  let canvasPanState = null;
  let canvasResizeObserver = null;
  let pickerReturnFocus = null;
  let listFeedbackTimer = 0;
  let canvasAlertTimer = 0;

  function isReducedMotion() {
    return Boolean(
      root.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
      || root.document?.documentElement?.dataset?.androidReducedMotion === "true",
    );
  }

  function isMobileCanvas() {
    return (root.innerWidth || 1280) <= 768;
  }

  function capabilityIconSvg(toolId, className = "wf-svg-icon") {
    const iconName = CAPABILITY_META[toolId]?.icon || "text";
    return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${WF_ICON_PATHS[iconName] || WF_ICON_PATHS.text}</svg>`;
  }

  function uiIconSvg(name, className = "wf-svg-icon") {
    return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${WF_ICON_PATHS[name] || WF_ICON_PATHS.text}</svg>`;
  }

  function formatTypesLabel(types = []) {
    return (types || []).map((t) => TYPE_LABELS[t] || t).join(" / ");
  }

  function formatTimestamp(iso) {
    const ms = Date.parse(String(iso || ""));
    if (!Number.isFinite(ms)) return wfText('now');
    try {
      const date = new Date(ms);
      const pad = (n) => String(n).padStart(2, "0");
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
    } catch (_) {
      return String(iso).slice(0, 16).replace("T", " ");
    }
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  function summarizeStepConfig(step) {
    const schema = CONFIG_SCHEMAS[step.tool_id] || {};
    const cfg = step.config || {};
    if (step.tool_id === "text-encoding") return wfText('encoding', {a:String(cfg.encoding || "utf-8").toUpperCase()});
    if (step.tool_id === "sort-lines") return schema.order?.labels?.[cfg.order] || cfg.order || wfText('ascending');
    if (step.tool_id === "text-split") return wfText('rowsEach', {a:cfg.lines ?? 1000});
    if (step.tool_id === "image-resize") return `${cfg.width ?? 1200} × ${cfg.height ?? 1200} px`;
    if (step.tool_id === "image-format") {
      const fmt = schema.format?.labels?.[cfg.format] || cfg.format || "WebP";
      return wfText('qualityLabel', {a:fmt,b:Math.round(Number(cfg.quality ?? 0.85) * 100)});
    }
    if (step.tool_id === "text-watermark") {
      const text = String(cfg.text || "WYJ");
      const clipped = text.length > 12 ? `${text.slice(0, 12)}…` : text;
      return `“${clipped}” · ${cfg.color || "#ffffff"}`;
    }
    return wfText('none');
  }

  function workflowFlowSummary(workflow) {
    const active = (workflow?.steps || []).filter((s) => s.enabled);
    if (!active.length) return { get inputLabel(){ return wfText('missing'); }, get outputLabel(){ return wfText('missing'); } };
    const inTypes = inputTypesFor(workflow);
    let outTypes = [];
    try { outTypes = sequenceOutputTypes(workflow); } catch (_) { outTypes = []; }
    return {
      inputLabel: formatTypesLabel(inTypes) || wfText('missing'),
      outputLabel: formatTypesLabel(outTypes) || wfText('incompatible'),
    };
  }

  function canvasUiStorageKey() {
    return `wyjWorkflowCanvasUi:v1:${accountId()}`;
  }

  function clampNodeOffset(x, y) {
    const nx = Number.isFinite(Number(x)) ? Math.max(-MAX_WORLD_NODE_OFFSET, Math.min(MAX_WORLD_NODE_OFFSET, Number(x))) : 0;
    const ny = Number.isFinite(Number(y)) ? Math.max(-MAX_WORLD_NODE_OFFSET, Math.min(MAX_WORLD_NODE_OFFSET, Number(y))) : 0;
    return { x: Math.round(nx * 10) / 10, y: Math.round(ny * 10) / 10 };
  }

  function sanitizeNodeOffsets(rawOffsets, workflow) {
    const validIds = workflow?.steps ? new Set(workflow.steps.map((s) => s.id)) : null;
    const out = {};
    if (!rawOffsets || typeof rawOffsets !== "object") return out;
    for (const [stepId, val] of Object.entries(rawOffsets)) {
      if (validIds && !validIds.has(stepId)) continue;
      if (!val || typeof val !== "object") continue;
      const clamped = clampNodeOffset(val.x, val.y);
      if (Math.abs(clamped.x) >= 0.5 || Math.abs(clamped.y) >= 0.5) out[stepId] = clamped;
    }
    return out;
  }

  function getStepOffset(stepId) {
    const val = canvasNodeOffsets?.[stepId];
    return val ? { x: Number(val.x) || 0, y: Number(val.y) || 0 } : { x: 0, y: 0 };
  }

  function loadCanvasUiFor(workflowId, workflow = null) {
    if (!workflowId) return { viewport: { panX: 0, panY: 0, zoom: 1 }, nodeOffsets: {}, hasSaved: false };
    try {
      const map = JSON.parse(safeLocalGet(canvasUiStorageKey()) || "{}");
      const saved = map?.[workflowId];
      if (saved && typeof saved === "object") {
        const viewport = Number.isFinite(saved.zoom) && Number.isFinite(saved.panX) && Number.isFinite(saved.panY)
          ? {
            panX: Number(saved.panX),
            panY: Number(saved.panY),
            zoom: Math.min(1.8, Math.max(0.32, Number(saved.zoom))),
          }
          : { panX: 0, panY: 0, zoom: 1 };
        const nodeOffsets = sanitizeNodeOffsets(saved.nodeOffsets, workflow);
        return { viewport, nodeOffsets, hasSaved: Number.isFinite(saved.zoom) };
      }
    } catch (_) {}
    return { viewport: { panX: 0, panY: 0, zoom: 1 }, nodeOffsets: {}, hasSaved: false };
  }

  function loadCanvasViewportFor(workflowId) {
    return loadCanvasUiFor(workflowId).viewport;
  }

  function persistCanvasViewport() {
    if (automation?.active()) return;
    const workflow = selectedWorkflow();
    if (!workflow) return;
    canvasNodeOffsets = sanitizeNodeOffsets(canvasNodeOffsets, workflow);
    try {
      const map = JSON.parse(safeLocalGet(canvasUiStorageKey()) || "{}");
      map[workflow.id] = {
        panX: Math.round(canvasViewport.panX),
        panY: Math.round(canvasViewport.panY),
        zoom: Number(canvasViewport.zoom.toFixed(3)),
        nodeOffsets: canvasNodeOffsets,
      };
      safeLocalSet(canvasUiStorageKey(), JSON.stringify(map));
    } catch (_) {}
  }

  function removeCanvasUiFor(workflowId) {
    if (!workflowId) return;
    try {
      const map = JSON.parse(safeLocalGet(canvasUiStorageKey()) || "{}");
      if (map && Object.prototype.hasOwnProperty.call(map, workflowId)) {
        delete map[workflowId];
        safeLocalSet(canvasUiStorageKey(), JSON.stringify(map));
      }
    } catch (_) {}
  }

  function syncNodeTraceGeometry(node) {
    const svg = node?.querySelector?.(".wf-node-trace-svg");
    const rect = node?.querySelector?.(".wf-node-trace-rect");
    if (!rect || !node) return;
    if (svg && node.isConnected && typeof root.getComputedStyle === "function") {
      const pos = root.getComputedStyle(svg)?.position;
      if (pos && pos !== "absolute") {
        svg.setAttribute("width", "0");
        svg.setAttribute("height", "0");
        return;
      }
      svg.removeAttribute("width");
      svg.removeAttribute("height");
    }
    const w = Math.max(12, node.offsetWidth - 2);
    const h = Math.max(12, node.offsetHeight - 2);
    rect.setAttribute("x", "1");
    rect.setAttribute("y", "1");
    rect.setAttribute("width", String(w));
    rect.setAttribute("height", String(h));
    rect.setAttribute("rx", "13");
    rect.setAttribute("ry", "13");
  }

  function applyNodeOffsetsToDom(list, workflow) {
    if (!list) return;
    canvasNodeOffsets = sanitizeNodeOffsets(canvasNodeOffsets, workflow);
    const mobile = isMobileCanvas();
    list.querySelectorAll(":scope > li.wf-node").forEach((node) => {
      const off = mobile ? { x: 0, y: 0 } : getStepOffset(node.dataset.stepId);
      node.style.setProperty("--wf-off-x", `${off.x.toFixed(1)}px`);
      node.style.setProperty("--wf-off-y", `${off.y.toFixed(1)}px`);
      syncNodeTraceGeometry(node);
    });
  }

  function applyCanvasTransform({ animate = false } = {}) {
    const stage = byId("workflowCanvasStage");
    const grid = byId("workflowCanvasGrid");
    const readout = byId("canvasZoomResetBtn");
    if (!stage) return;
    const reduced = isReducedMotion();
    if (animate && !reduced) stage.classList.add("is-animating");
    else stage.classList.remove("is-animating");
    const mobile = isMobileCanvas();
    if (mobile) {
      stage.style.transform = "";
      stage.style.transformOrigin = "";
    } else {
      stage.style.transform = `translate3d(${canvasViewport.panX.toFixed(1)}px, ${canvasViewport.panY.toFixed(1)}px, 0) scale(${canvasViewport.zoom.toFixed(3)})`;
      stage.style.transformOrigin = "0 0";
    }
    if (grid) {
      const effectiveZoom = mobile ? 1 : canvasViewport.zoom;
      const step = Math.max(12, 20 * effectiveZoom);
      grid.style.backgroundSize = `${step.toFixed(1)}px ${step.toFixed(1)}px`;
      grid.style.backgroundPosition = mobile
        ? "0px 0px"
        : `${(canvasViewport.panX % step).toFixed(1)}px ${(canvasViewport.panY % step).toFixed(1)}px`;
    }
    if (readout) readout.textContent = `${Math.round((mobile ? 1 : canvasViewport.zoom) * 100)}%`;
  }

  function fitCanvasToView({ animate = true } = {}) {
    if (automation?.active()) return automation.fit();
    const viewport = byId("workflowCanvasViewport");
    const stage = byId("workflowCanvasStage");
    if (!viewport || !stage) return;
    if (isMobileCanvas()) {
      canvasViewport = { panX: 0, panY: 0, zoom: 1 };
      applyCanvasTransform({ animate });
      scheduleEdgeSync(animate ? 260 : 0);
      return;
    }
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    if (!vw || !vh) return;
    const list = byId("workflowStepList");
    const trailing = byId("canvasTrailingAddBtn");
    const nodes = [...(list ? list.querySelectorAll(":scope > li.wf-node") : [])];
    const listLeft = list ? list.offsetLeft : 0;
    const listTop = list ? list.offsetTop : 0;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const node of nodes) {
      const off = getStepOffset(node.dataset.stepId);
      const left = listLeft + node.offsetLeft + off.x;
      const top = listTop + node.offsetTop + off.y;
      const right = left + node.offsetWidth;
      const bottom = top + node.offsetHeight;
      if (left < minX) minX = left;
      if (top < minY) minY = top;
      if (right > maxX) maxX = right;
      if (bottom > maxY) maxY = bottom;
    }
    if (trailing && !trailing.classList.contains("hidden")) {
      const tLeft = listLeft + trailing.offsetLeft;
      const tTop = listTop + trailing.offsetTop;
      minX = Math.min(minX, tLeft);
      minY = Math.min(minY, tTop);
      maxX = Math.max(maxX, tLeft + trailing.offsetWidth);
      maxY = Math.max(maxY, tTop + trailing.offsetHeight);
    }
    if (!Number.isFinite(minX)) {
      minX = 0;
      minY = 0;
      maxX = 280;
      maxY = 180;
    }
    minX -= 56;
    minY -= 44;
    maxX += 64;
    maxY += 44;
    const flowW = Math.max(maxX - minX, 280);
    const flowH = Math.max(maxY - minY, 220);
    const fitZoom = Math.min((vw - 32) / flowW, (vh - 32) / flowH);
    const zoom = flowW <= vw - 24 && flowH <= vh - 24 ? 1 : Math.min(1, Math.max(0.32, fitZoom));
    const contentCX = (minX + maxX) / 2;
    const contentCY = (minY + maxY) / 2;
    const panX = Math.round(vw / 2 - contentCX * zoom);
    const panY = Math.round(vh / 2 - contentCY * zoom);
    canvasViewport = { panX, panY, zoom };
    applyCanvasTransform({ animate });
    persistCanvasViewport();
    scheduleEdgeSync(animate ? 280 : 0);
  }

  function setCanvasZoom(nextZoom, focalClientX = null, focalClientY = null) {
    const viewport = byId("workflowCanvasViewport");
    const clamped = Math.min(1.8, Math.max(0.32, Number(nextZoom) || 1));
    if (viewport && focalClientX !== null && focalClientY !== null && !isMobileCanvas()) {
      const rect = viewport.getBoundingClientRect();
      const vx = focalClientX - rect.left;
      const vy = focalClientY - rect.top;
      const worldX = (vx - canvasViewport.panX) / canvasViewport.zoom;
      const worldY = (vy - canvasViewport.panY) / canvasViewport.zoom;
      canvasViewport.zoom = clamped;
      canvasViewport.panX = vx - worldX * clamped;
      canvasViewport.panY = vy - worldY * clamped;
    } else {
      canvasViewport.zoom = clamped;
    }
    applyCanvasTransform({ animate: false });
    persistCanvasViewport();
    syncCanvasEdges();
  }

  function setSaveMessage(message, error = false) {
    const element = byId("workflowSaveState");
    if (!element) return;
    element.textContent = message || "";
    element.classList.toggle("error", Boolean(error));
    element.dataset.tone = error ? "error" : message ? "saved" : "idle";
  }

  function setListFeedback(message, error = false) {
    const el = byId("workflowListFeedback");
    if (!el) return;
    if (listFeedbackTimer) root.clearTimeout(listFeedbackTimer);
    if (!message) {
      el.textContent = "";
      el.classList.add("hidden");
      delete el.dataset.tone;
      return;
    }
    el.textContent = message;
    el.classList.remove("hidden");
    el.dataset.tone = error ? "error" : "info";
    if (!error) {
      listFeedbackTimer = root.setTimeout(() => {
        el.classList.add("hidden");
      }, 4000);
    }
  }

  function showCanvasAlert(message, tone = "error") {
    const el = byId("workflowCanvasAlert");
    if (!el) return;
    if (canvasAlertTimer) root.clearTimeout(canvasAlertTimer);
    if (!message) {
      el.textContent = "";
      el.classList.add("hidden");
      delete el.dataset.tone;
      return;
    }
    el.textContent = message;
    el.classList.remove("hidden");
    el.dataset.tone = tone;
    canvasAlertTimer = root.setTimeout(() => {
      if (el.isConnected) el.classList.add("hidden");
    }, 5200);
  }

  function markWorkflowUpdated() {
    const workflow = selectedWorkflow();
    if (!workflow) return;
    workflow.updated_at = nowIso();
    persistLocalWorkflows();
    setSaveMessage(wfText('locally'));
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
  }

  function setViewMode(nextMode, options = {}) {
    if (nextMode === "list") automation?.leave();
    viewMode = nextMode === "editor" ? "editor" : "list";
    const workspace = byId("workflowWorkspace");
    if (workspace) workspace.dataset.wfView = viewMode;
    openRowMenuId = "";
    closeEditorMoreMenu();
    if (viewMode === "list") {
      closeNodePicker({ restoreFocus: false });
      selectedStepId = "";
      syncInspectorVisibility();
      renderWorkflowList();
      renderTemplates();
    } else {
      if (options.openRunner) setRunnerExpanded(true, { scroll: true });
      else if (options.closeRunner) setRunnerExpanded(false);
      renderEditor({ fitView: options.fitView !== false });
    }
  }

  function setRunnerExpanded(expanded, options = {}) {
    runnerExpanded = Boolean(expanded);
    const workspace = byId("workflowWorkspace");
    const panel = byId("workflowRunnerPanel");
    const toggleBtn = byId("toggleWorkflowRunnerBtn");
    if (workspace) workspace.dataset.wfRunner = runnerExpanded ? "open" : "closed";
    if (panel) panel.setAttribute("aria-hidden", String(!runnerExpanded));
    if (toggleBtn) toggleBtn.setAttribute("aria-expanded", String(runnerExpanded));
    if (runnerExpanded && options.scroll && panel) {
      root.requestAnimationFrame?.(() => {
        panel.scrollIntoView?.({ block: "nearest", behavior: isReducedMotion() ? "auto" : "smooth" });
      });
    }
  }

  function syncInspectorVisibility() {
    const workspace = byId("workflowWorkspace");
    const panel = byId("workflowInspectorPanel");
    const workflow = selectedWorkflow();
    const step = workflow?.steps?.find((item) => item.id === selectedStepId) || null;
    const isOpen = viewMode === "editor" && Boolean(step);
    if (!step) selectedStepId = "";
    if (workspace) workspace.dataset.wfInspector = isOpen ? "open" : "closed";
    if (panel) panel.setAttribute("aria-hidden", String(!isOpen));
    byId("workflowStepList")?.querySelectorAll("[data-step-id]").forEach((node) => {
      node.dataset.selected = String(node.dataset.stepId === selectedStepId);
    });
  }

  function closeEditorMoreMenu() {
    const btn = byId("workflowMoreMenuBtn");
    const menu = byId("workflowEditorMoreMenu");
    if (menu) menu.classList.add("hidden");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function renderWorkflowList() {
    const target = byId("workflowList");
    const countBadge = byId("workflowCountBadge");
    if (countBadge) countBadge.textContent = String(workflows.length);
    if (!target) return;
    const q = workflowSearchQuery.trim().toLowerCase();
    const filtered = q
      ? workflows.filter((wf) => {
        if (wf.name.toLowerCase().includes(q)) return true;
        return wf.steps.some((step) => {
          const cap = CAPABILITY_REGISTRY[step.tool_id];
          return step.tool_id.toLowerCase().includes(q) || (cap?.name || "").toLowerCase().includes(q);
        });
      })
      : workflows;

    if (!workflows.length) {
      target.removeAttribute("role");
      target.innerHTML = `<div class="wf-empty-box">
        <p class="workflow-empty">${escapeHtml(wfText('empty'))}</p>
        <button class="primary" type="button" data-wf-empty-create>${escapeHtml(wfText('new'))}</button>
      </div>`;
      target.querySelector("[data-wf-empty-create]")?.addEventListener("click", () => createAndOpenBlankWorkflow());
      return;
    }

    if (!filtered.length) {
      target.removeAttribute("role");
      target.innerHTML = `<div class="wf-empty-box">
        <p class="workflow-empty">${escapeHtml(wfText('noMatch', {a:workflowSearchQuery}))}</p>
        <button class="button-secondary" type="button" data-wf-clear-search>${escapeHtml(wfText('resetFilter'))}</button>
      </div>`;
      target.querySelector("[data-wf-clear-search]")?.addEventListener("click", () => {
        workflowSearchQuery = "";
        const input = byId("workflowSearchInput");
        if (input) input.value = "";
        renderWorkflowList();
      });
      return;
    }

    target.setAttribute("role", "list");

    target.innerHTML = filtered.map((workflow) => {
      const flow = workflowFlowSummary(workflow);
      const isSynced = cloudConfigIds.has(workflow.id);
      const isMenuOpen = openRowMenuId === workflow.id;
      const isActive = workflow.id === selectedWorkflowId;
      return `<article class="wf-list-row${isActive ? " is-selected" : ""}" role="listitem" data-workflow-row="${workflow.id}">
        <button class="wf-row-main${isActive ? " active" : ""}" type="button" data-workflow-id="${workflow.id}">
          <div class="wf-row-head">
            <strong class="wf-row-title">${escapeHtml(workflow.name)}</strong>
            ${isSynced ? `<span class="wf-sync-tag">${escapeHtml(wfText('synced'))}</span>` : `<span class="wf-local-tag">${escapeHtml(wfText('draft'))}</span>`}
          </div>
          <div class="wf-row-meta">
            <span>${escapeHtml(wfText('stepCount', {a:workflow.steps.length}))}</span>
            <span class="wf-row-flow">${escapeHtml(flow.inputLabel)} → ${escapeHtml(flow.outputLabel)}</span>
            <time datetime="${escapeHtml(workflow.updated_at)}">${escapeHtml(formatTimestamp(workflow.updated_at))}</time>
          </div>
        </button>
        <div class="wf-row-actions">
          <button class="button-secondary wf-row-btn" type="button" data-wf-edit="${workflow.id}">${escapeHtml(wfText('edit'))}</button>
          <button class="button-ghost wf-row-btn" type="button" data-wf-run="${workflow.id}">${escapeHtml(wfText('start'))}</button>
          <div class="wf-row-menu-wrap">
            <button class="button-ghost wf-icon-btn" type="button" data-wf-row-menu="${workflow.id}" aria-haspopup="menu" aria-expanded="${isMenuOpen}" aria-label="${escapeHtml(wfText('more', {a:workflow.name}))}">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>
            </button>
            <div class="wf-popover-menu${isMenuOpen ? "" : " hidden"}" role="menu" aria-label="${escapeHtml(wfText('menu'))}">
              <button type="button" role="menuitem" data-wf-row-dup="${workflow.id}">${escapeHtml(wfText('copyFlow'))}</button>
              <button type="button" role="menuitem" data-wf-row-export="${workflow.id}">${escapeHtml(wfText('jsonFile'))}</button>
              <div class="wf-menu-divider" role="separator"></div>
              <button type="button" role="menuitem" class="danger-text" data-wf-row-delete="${workflow.id}">${escapeHtml(wfText('manualDelete'))}</button>
            </div>
          </div>
        </div>
      </article>`;
    }).join("");

    target.querySelectorAll("[data-workflow-id]").forEach((button) => button.addEventListener("click", () => {
      openWorkflowInEditor(button.dataset.workflowId);
    }));
    target.querySelectorAll("[data-wf-edit]").forEach((button) => button.addEventListener("click", () => {
      openWorkflowInEditor(button.dataset.wfEdit);
    }));
    target.querySelectorAll("[data-wf-run]").forEach((button) => button.addEventListener("click", () => {
      openWorkflowInEditor(button.dataset.wfRun, { openRunner: true });
    }));
    target.querySelectorAll("[data-wf-row-menu]").forEach((button) => button.addEventListener("click", (event) => {
      event.stopPropagation();
      const id = button.dataset.wfRowMenu;
      openRowMenuId = openRowMenuId === id ? "" : id;
      renderWorkflowList();
      if (openRowMenuId) {
        const firstItem = target.querySelector(`[data-workflow-row="${id}"] [role="menuitem"]`);
        firstItem?.focus?.({ preventScroll: true });
      }
    }));
    target.querySelectorAll("[data-wf-row-dup]").forEach((button) => button.addEventListener("click", () => {
      duplicateWorkflowById(button.dataset.wfRowDup);
    }));
    target.querySelectorAll("[data-wf-row-export]").forEach((button) => button.addEventListener("click", () => {
      try {
        const wf = workflows.find((item) => item.id === button.dataset.wfRowExport);
        if (wf) exportWorkflowObject(wf);
      } catch (error) { setListFeedback(error.message, true); }
      openRowMenuId = "";
      renderWorkflowList();
    }));
    target.querySelectorAll("[data-wf-row-delete]").forEach((button) => button.addEventListener("click", () => {
      void deleteWorkflowById(button.dataset.wfRowDelete);
    }));
  }

  function renderTemplates() {
    const target = byId("workflowTemplateList");
    if (!target) return;
    target.innerHTML = TEMPLATE_DEFINITIONS.map((template) => {
      const dummyWorkflow = {
        steps: template.steps.map(([toolId, cfg], idx) => ({
          id: `step_tpl_${idx}`,
          tool_id: toolId,
          enabled: true,
          config: cfg || {},
        })),
      };
      const flow = workflowFlowSummary(dummyWorkflow);
      const miniSteps = template.steps.map(([toolId], idx) => {
        const capName = CAPABILITY_REGISTRY[toolId]?.name || toolId;
        return `<span class="wf-tpl-node" title="${escapeHtml(capName)}">${capabilityIconSvg(toolId, "wf-tpl-node-icon")}<span>${escapeHtml(capName)}</span></span>${idx < template.steps.length - 1 ? `<span class="wf-tpl-arrow" aria-hidden="true">${uiIconSvg("arrowRight", "wf-tpl-arrow-svg")}</span>` : ""}`;
      }).join("");
      return `<button class="wf-template-card" type="button" data-workflow-template="${template.id}">
        <div class="wf-tpl-head">
          <strong>${escapeHtml(template.name)}</strong>
          <span class="wf-tpl-io">${escapeHtml(flow.inputLabel)} → ${escapeHtml(flow.outputLabel)}</span>
        </div>
        <p class="wf-tpl-desc">${escapeHtml(template.description)}</p>
        <div class="wf-tpl-flow" aria-hidden="true">${miniSteps}</div>
      </button>`;
    }).join("");

    target.querySelectorAll("[data-workflow-template]").forEach((button) => button.addEventListener("click", () => {
      if (workflows.length >= MAX_WORKFLOWS) {
        setListFeedback(wfText('limit', {a:MAX_WORKFLOWS}), true);
        setSaveMessage(wfText('limit', {a:MAX_WORKFLOWS}), true);
        return;
      }
      const workflow = workflowFromTemplate(button.dataset.workflowTemplate);
      workflows.unshift(workflow);
      selectedWorkflowId = workflow.id;
      selectedStepId = "";
      clearSessionState(workflow.id);
      resetRunnerUiState(getSessionState(workflow.id, workflow));
      canvasViewport = { panX: 0, panY: 0, zoom: 1 };
      canvasNodeOffsets = {};
      persistLocalWorkflows();
      setSaveMessage(wfText('fromTemplate'));
      setViewMode("editor", { fitView: true, closeRunner: true });
    }));
  }

  function createEmptySessionState(workflow = null) {
    const policy = workflow ? getWorkflowInputPolicy(workflow) : null;
    return {
      workflowId: workflow?.id || "",
      queuedFiles: [],
      rejectedFiles: [],
      inputValidation: null,
      textInput: "",
      batchRequested: Boolean(policy?.requiresBatch),
      batchTouched: false,
      runState: { status: "waiting", label: wfText('waiting'), progressText: "" },
      statuses: [],
      itemResults: [],
      runError: null,
      lastStatuses: [],
      lastOutput: null,
      downloadBundle: null,
      outputSummary: null,
      copyStatus: "",
      downloadDone: false,
    };
  }

  function getSessionState(workflowId = selectedWorkflowId, workflow = null) {
    const key = currentSessionKey(workflowId);
    if (!key) return createEmptySessionState(workflow);
    if (!workflowSessionStates.has(key)) {
      const targetWf = workflow || workflows.find((item) => item.id === workflowId) || null;
      workflowSessionStates.set(key, createEmptySessionState(targetWf));
    }
    return workflowSessionStates.get(key);
  }

  function clearSessionState(workflowId) {
    const key = currentSessionKey(workflowId);
    if (!key) return;
    const existing = workflowSessionStates.get(key);
    if (existing?.lastOutput) void cleanupResource(existing.lastOutput);
    workflowSessionStates.delete(key);
  }

  function abortRunsOutsideAccount(activeAccountKey) {
    for (const [key, run] of activeRunsBySession.entries()) {
      if (!key.startsWith(`${activeAccountKey}::`)) {
        run.controller.abort();
        activeRunsBySession.delete(key);
      }
    }
  }

  function resetRunnerUiState(targetSession = null) {
    const session = targetSession || getSessionState();
    lastStatuses = Array.isArray(session.lastStatuses) ? cloneJson(session.lastStatuses) : [];
    lastRunError = session.runError ? { ...session.runError } : null;
    stopAllVisualAnimations();
    showCanvasAlert("");
    const runState = byId("workflowRunState");
    if (runState) {
      runState.textContent = session.runState?.label || wfText('waiting');
      runState.dataset.status = session.runState?.status || "waiting";
    }
    const progressEl = byId("workflowRunProgressText");
    if (progressEl) progressEl.textContent = session.runState?.progressText || "";
    const statusesEl = byId("workflowStepStatuses");
    if (statusesEl) statusesEl.innerHTML = "";
    renderItemResults(session.itemResults || []);
    if (session.outputSummary) {
      restoreSessionResultUi(session);
    } else {
      renderTypedOutputCard(null);
      const resultText = byId("workflowResultText");
      if (resultText) resultText.value = "";
      byId("workflowResultTextWrap")?.classList.remove("hidden");
      if (byId("workflowResultTextLabel")) byId("workflowResultTextLabel").textContent = wfText('finalResult');
      const copyBtn = byId("copyWorkflowResultBtn");
      if (copyBtn) {
        copyBtn.disabled = true;
        copyBtn.textContent = session.copyStatus || copyBtn.dataset.originalLabel || wfText('copyResult');
      }
      const dlBtn = byId("downloadWorkflowResultBtn");
      if (dlBtn) {
        dlBtn.disabled = true;
        dlBtn.textContent = dlBtn.dataset.originalLabel || wfText('downloadResult');
      }
      clearPreview();
    }
  }

  function openWorkflowInEditor(workflowId, options = {}) {
    const workflow = workflows.find((item) => item.id === workflowId);
    if (!workflow) return;
    selectedWorkflowId = workflowId;
    selectedStepId = "";
    const session = getSessionState(workflowId, workflow);
    resetRunnerUiState(session);
    const ui = loadCanvasUiFor(workflowId, workflow);
    canvasViewport = ui.viewport;
    canvasNodeOffsets = ui.nodeOffsets;
    persistLocalWorkflows();
    setSaveMessage("");
    setViewMode("editor", { openRunner: Boolean(options.openRunner), closeRunner: !options.openRunner, fitView: !ui.hasSaved });
  }

  function createAndOpenBlankWorkflow() {
    if (workflows.length >= MAX_WORKFLOWS) {
      setListFeedback(wfText('limit', {a:MAX_WORKFLOWS}), true);
      setSaveMessage(wfText('limit', {a:MAX_WORKFLOWS}), true);
      return;
    }
    const workflow = blankWorkflow();
    workflows.unshift(workflow);
    selectedWorkflowId = workflow.id;
    selectedStepId = "";
    clearSessionState(workflow.id);
    const session = getSessionState(workflow.id, workflow);
    resetRunnerUiState(session);
    canvasViewport = { panX: 0, panY: 0, zoom: 1 };
    canvasNodeOffsets = {};
    persistLocalWorkflows();
    setSaveMessage(wfText('created'));
    setViewMode("editor", { fitView: true, closeRunner: true });
  }

  function candidateCompatibility(workflow, toolId, insertIndex) {
    const cap = CAPABILITY_REGISTRY[toolId];
    if (!cap) return { compatible: false, reason: wfText('unknownCapability') };
    const steps = workflow?.steps || [];
    const idx = insertIndex < 0 || insertIndex > steps.length ? steps.length : insertIndex;
    const prevSteps = steps.slice(0, idx).filter((s) => s.enabled);
    const nextSteps = steps.slice(idx).filter((s) => s.enabled);

    let incomingTypes = new Set(cap.input_types);
    if (prevSteps.length) {
      let prevOut;
      try {
        prevOut = validateStepSequence(prevSteps);
      } catch (err) {
        return { compatible: false, reason: err.message };
      }
      incomingTypes = new Set([...prevOut].filter((t) => cap.input_types.includes(t)));
      if (!incomingTypes.size) {
        return {
          compatible: false,
          reason: wfText('mismatch', {a:formatTypesLabel(cap.input_types),b:formatTypesLabel([...prevOut])}),
        };
      }
    }

    if (nextSteps.length) {
      const candidateOut = outputTypesFor(cap, incomingTypes);
      const nextCap = CAPABILITY_REGISTRY[nextSteps[0].tool_id];
      const nextAccepted = new Set(nextCap.input_types);
      const bridgeTypes = new Set([...candidateOut].filter((t) => nextAccepted.has(t)));
      if (!bridgeTypes.size) {
        return {
          compatible: false,
          reason: wfText('outputType', {a:formatTypesLabel([...candidateOut]),b:nextCap.name,c:formatTypesLabel(nextCap.input_types)}),
        };
      }
      // Verify the remainder of the sequence stays valid with this inserted step.
      const trial = [
        ...steps.slice(0, idx),
        { id: "step_trial_check", tool_id: toolId, enabled: true, config: normalizeConfig(toolId, {}) },
        ...steps.slice(idx),
      ];
      try {
        validateStepSequence(trial);
      } catch (err) {
        return { compatible: false, reason: err.message };
      }
    }

    return { compatible: true, get reason(){ return wfText('canConnect'); } };
  }

  function addableCapabilities(workflow, insertIndex = -1) {
    return Object.entries(CAPABILITY_REGISTRY).filter(([toolId]) => candidateCompatibility(workflow, toolId, insertIndex).compatible);
  }

  function insertStepAt(toolId, insertIndex = -1) {
    const workflow = selectedWorkflow();
    if (!workflow || !CAPABILITY_REGISTRY[toolId]) return;
    if (workflow.steps.length >= MAX_STEPS) {
      showCanvasAlert(wfText('stepsMax', {a:MAX_STEPS}), "error");
      setSaveMessage(wfText('maximum', {a:MAX_STEPS}), true);
      return;
    }
    const compat = candidateCompatibility(workflow, toolId, insertIndex);
    if (!compat.compatible) {
      showCanvasAlert(wfText('cannotAdd', {a:CAPABILITY_REGISTRY[toolId].name,b:compat.reason}), "error");
      return;
    }
    const idx = insertIndex < 0 || insertIndex > workflow.steps.length ? workflow.steps.length : insertIndex;
    const newStep = { id: randomId("step"), tool_id: toolId, enabled: true, config: normalizeConfig(toolId, {}) };
    const snap = captureNodeFlip();
    workflow.steps.splice(idx, 0, newStep);
    selectedStepId = newStep.id;
    lastStatuses = [];
    lastRunError = null;
    if (workflow.id) {
      const s = getSessionState(workflow.id, workflow);
      s.lastStatuses = [];
      s.runError = null;
    }
    markWorkflowUpdated();
    renderEditor({ flipSnapshot: snap, fitView: workflow.steps.length <= 2 });
  }

  function captureNodeFlip() {
    const list = byId("workflowStepList");
    if (!list || isReducedMotion()) return null;
    if (root.WYJMotion?.captureFlipSnapshot) {
      return root.WYJMotion.captureFlipSnapshot(list, { selector: ":scope > li.wf-node", getKey: (el) => el.dataset.stepId });
    }
    const map = new Map();
    list.querySelectorAll(":scope > li.wf-node").forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) map.set(el.dataset.stepId, { element: el, rect });
    });
    return map;
  }

  function playNodeFlip(beforeSnapshot) {
    const list = byId("workflowStepList");
    if (!list || !beforeSnapshot || isReducedMotion()) return;
    if (root.WYJMotion?.playFlipSnapshot) {
      root.WYJMotion.playFlipSnapshot(list, beforeSnapshot, {
        selector: ":scope > li.wf-node",
        getKey: (el) => el.dataset.stepId,
        duration: 280,
        scale: false,
        animateEnter: true,
      });
      scheduleEdgeSync(300);
      return;
    }
    scheduleEdgeSync(20);
  }

  function tryCommitReorderedSteps(mutateCandidateFn, failurePrefix = wfText('cannotMove')) {
    const workflow = selectedWorkflow();
    if (!workflow) return false;
    const candidate = cloneJson(workflow.steps);
    mutateCandidateFn(candidate);
    try {
      validateStepSequence(candidate);
    } catch (error) {
      showCanvasAlert(`${failurePrefix}：${error.message}`, "error");
      return false;
    }
    const snap = captureNodeFlip();
    workflow.steps = candidate;
    lastStatuses = [];
    lastRunError = null;
    if (workflow.id) {
      const s = getSessionState(workflow.id, workflow);
      s.lastStatuses = [];
      s.runError = null;
    }
    showCanvasAlert("");
    markWorkflowUpdated();
    renderEditor({ flipSnapshot: snap, fitView: false });
    return true;
  }

  function moveStep(stepId, offset) {
    const workflow = selectedWorkflow();
    if (!workflow) return;
    const index = workflow.steps.findIndex((step) => step.id === stepId);
    const target = index + offset;
    if (index < 0 || target < 0 || target >= workflow.steps.length) return;
    tryCommitReorderedSteps((steps) => {
      [steps[index], steps[target]] = [steps[target], steps[index]];
    });
  }

  function reorderStep(sourceId, targetId) {
    const workflow = selectedWorkflow();
    if (!workflow) return;
    const source = workflow.steps.findIndex((step) => step.id === sourceId);
    const target = workflow.steps.findIndex((step) => step.id === targetId);
    if (source < 0 || target < 0 || source === target) return;
    tryCommitReorderedSteps((steps) => {
      const [item] = steps.splice(source, 1);
      steps.splice(target, 0, item);
    });
  }

  const {
    syncCanvasEdges, scheduleEdgeSync, cancelEdgeSync,
  } = createWorkflowEdges({
    root, wfText, byId, validateStepSequence, selectedWorkflow, isMobileCanvas, uiIconSvg,
    syncNodeTraceGeometry, openNodePicker,
    get viewMode() { return viewMode; },
    get canvasViewport() { return canvasViewport; },
    get lastStatuses() { return lastStatuses; },
    get pointerDragState() { return pointerDragState; },
  });
  function renderInspector() {
    const workflow = selectedWorkflow();
    const step = workflow?.steps?.find((item) => item.id === selectedStepId) || null;
    syncInspectorVisibility();
    if (!workflow || !step) return;

    const index = workflow.steps.findIndex((item) => item.id === step.id);
    const cap = CAPABILITY_REGISTRY[step.tool_id];
    const meta = CAPABILITY_META[step.tool_id] || {};
    const schema = CONFIG_SCHEMAS[step.tool_id] || {};
    const statusObj = lastStatuses.find((item) => item.id === step.id);
    const status = statusObj?.status || "waiting";

    const iconEl = byId("inspectorNodeIcon");
    if (iconEl) iconEl.innerHTML = capabilityIconSvg(step.tool_id);
    if (byId("inspectorStepBadge")) byId("inspectorStepBadge").textContent = wfText('step', {a:index + 1,b:meta.categoryLabel || wfText('process')});
    if (byId("inspectorNodeTitle")) byId("inspectorNodeTitle").textContent = cap.name;

    const fieldsHtml = Object.entries(schema).map(([key, rule]) => {
      const id = `wf-insp-${step.id}-${key}`;
      const val = step.config[key];
      if (rule.type === "enum") {
        // <= 5 options: direct segmented pills + synced native select for contract compatibility.
        const pills = rule.values.map((opt) => {
          const label = rule.labels?.[opt] || opt;
          const active = val === opt;
          return `<button type="button" class="wf-seg-btn${active ? " is-active" : ""}" role="radio" aria-checked="${active}" data-inspector-enum-key="${key}" data-inspector-enum-val="${escapeHtml(opt)}">${escapeHtml(label)}</button>`;
        }).join("");
        const selectOpts = rule.values.map((opt) => `<option value="${escapeHtml(opt)}"${val === opt ? " selected" : ""}>${escapeHtml(rule.labels?.[opt] || opt)}</option>`).join("");
        return `<div class="wf-field-group">
          <span class="wf-field-label">${escapeHtml(rule.label)}</span>
          <div class="wf-seg-group" role="radiogroup" aria-label="${escapeHtml(rule.label)}">${pills}</div>
          <select id="${id}" class="sr-only" data-ds-select="native" data-step-config="${key}" tabindex="-1" aria-hidden="true">${selectOpts}</select>
        </div>`;
      }
      if (rule.type === "number") {
        const pct = Math.round(Number(val) * 100);
        return `<div class="wf-field-group">
          <div class="wf-field-head"><label class="wf-field-label" for="${id}">${escapeHtml(rule.label)}</label><strong class="wf-field-readout" data-readout-for="${key}">${pct}% (${escapeHtml(val)})</strong></div>
          <div class="wf-slider-row">
            <input type="range" class="wf-range-input" min="${rule.min}" max="${rule.max}" step="0.05" value="${escapeHtml(val)}" data-step-slider="${key}" aria-label="${escapeHtml(rule.label)}" />
            <input id="${id}" type="number" class="wf-compact-num" min="${rule.min}" max="${rule.max}" step="0.05" value="${escapeHtml(val)}" data-step-config="${key}" />
          </div>
          <p class="wf-field-error hidden" data-field-error="${key}" role="alert"></p>
        </div>`;
      }
      if (rule.type === "integer") {
        return `<div class="wf-field-group">
          <div class="wf-field-head"><label class="wf-field-label" for="${id}">${escapeHtml(rule.label)}</label><small class="wf-field-hint">${rule.min} – ${rule.max}</small></div>
          <input id="${id}" type="number" min="${rule.min}" max="${rule.max}" step="1" value="${escapeHtml(val)}" data-step-config="${key}" />
          <p class="wf-field-error hidden" data-field-error="${key}" role="alert"></p>
        </div>`;
      }
      if (rule.type === "color") {
        const swatches = COLOR_SWATCHES.map((hex) => `<button type="button" class="wf-color-swatch${val === hex ? " is-active" : ""}" data-swatch-color="${hex}" data-swatch-key="${key}" aria-label="${escapeHtml(wfText('color', {a:hex}))}" title="${hex}"><span class="wf-swatch-chip" data-swatch-hex="${hex}"></span></button>`).join("");
        return `<div class="wf-field-group">
          <div class="wf-field-head"><label class="wf-field-label" for="${id}">${escapeHtml(rule.label)}</label><code class="wf-hex-code" data-readout-for="${key}">${escapeHtml(val)}</code></div>
          <div class="wf-color-row">
            <input id="${id}" type="color" value="${escapeHtml(val)}" data-step-config="${key}" />
            <div class="wf-swatch-list">${swatches}</div>
          </div>
          <p class="wf-field-error hidden" data-field-error="${key}" role="alert"></p>
        </div>`;
      }
      return `<div class="wf-field-group">
        <div class="wf-field-head"><label class="wf-field-label" for="${id}">${escapeHtml(rule.label)}</label><small class="wf-field-hint" data-readout-for="${key}">${String(val || "").length} / ${rule.maxLength}</small></div>
        <input id="${id}" type="text" maxlength="${rule.maxLength}" value="${escapeHtml(val)}" data-step-config="${key}" />
        <p class="wf-field-error hidden" data-field-error="${key}" role="alert"></p>
      </div>`;
    }).join("");

    const body = byId("workflowInspectorBody");
    if (!body) return;
    body.innerHTML = `
      <div class="wf-insp-meta">
        <p class="wf-insp-desc">${escapeHtml(meta.description || "")}</p>
        <div class="wf-insp-io">
          <span class="wf-io-pill">${escapeHtml(wfText('inputLabel', {a:formatTypesLabel(cap.input_types)}))}</span>
          <span class="wf-io-arrow" aria-hidden="true">→</span>
          <span class="wf-io-pill">${escapeHtml(wfText('outputLabel', {a:formatTypesLabel(cap.output_types)}))}</span>
        </div>
        ${statusObj ? `<div class="wf-insp-status" data-status="${status}"><span>${escapeHtml(wfText('runLabel'))}${escapeHtml(statusText(status))}</span>${statusObj.duration_ms ? `<small>${statusObj.duration_ms} ms</small>` : ""}${statusObj.error ? `<p class="wf-insp-err-detail">${escapeHtml(statusObj.error)}</p>` : ""}</div>` : ""}
      </div>

      <div class="wf-insp-toggle-row">
        <label class="wf-switch-label" for="wfInspectorEnabled">
          <input id="wfInspectorEnabled" type="checkbox"${step.enabled ? " checked" : ""} data-inspector-enabled />
          <span>${escapeHtml(wfText('enable'))}</span>
        </label>
        <span class="wf-id-tag">${escapeHtml(step.tool_id)}</span>
      </div>

      <section class="wf-insp-params" aria-label="${escapeHtml(wfText('nodeParams'))}">
        <h3>${escapeHtml(wfText('params'))}</h3>
        ${fieldsHtml || `<p class="workflow-step-no-config">${escapeHtml(wfText('noParams'))}</p>`}
      </section>

      <section class="wf-insp-actions" aria-label="${escapeHtml(wfText('nodeOps'))}">
        <h3>${escapeHtml(wfText('nodes'))}</h3>
        <div class="wf-insp-action-grid">
          <button class="button-secondary" type="button" data-inspector-up${index === 0 ? " disabled" : ""}>${escapeHtml(wfText('earlier'))}</button>
          <button class="button-secondary" type="button" data-inspector-down${index >= workflow.steps.length - 1 ? " disabled" : ""}>${escapeHtml(wfText('later'))}</button>
          <button class="button-secondary" type="button" data-inspector-duplicate>${escapeHtml(wfText('clone'))}</button>
          <button class="button-ghost danger-text" type="button" data-inspector-delete>${escapeHtml(wfText('delete'))}</button>
        </div>
      </section>
    `;

    // Apply swatch background colors via CSSOM (CSP-safe, zero inline style attr).
    body.querySelectorAll(".wf-swatch-chip[data-swatch-hex]").forEach((chip) => {
      chip.style.backgroundColor = chip.dataset.swatchHex;
    });

    const commitConfigValue = (key, rawVal) => {
      const rule = schema[key];
      if (!rule) return;
      const errEl = body.querySelector(`[data-field-error="${key}"]`);
      const nextConfig = { ...step.config };
      nextConfig[key] = ["integer", "number"].includes(rule.type) ? Number(rawVal) : rawVal;
      try {
        step.config = normalizeConfig(step.tool_id, nextConfig);
        if (errEl) { errEl.textContent = ""; errEl.classList.add("hidden"); }
        markWorkflowUpdated();
        // Refresh canvas node summary without closing or rebuilding inspector inputs.
        const nodeSummary = byId("workflowStepList")?.querySelector(`[data-step-id="${step.id}"] .wf-node-summary`);
        if (nodeSummary) nodeSummary.textContent = summarizeStepConfig(step);
      } catch (error) {
        if (errEl) { errEl.textContent = error.message; errEl.classList.remove("hidden"); }
        setSaveMessage(error.message, true);
      }
    };

    body.querySelectorAll("[data-inspector-enum-key]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.inspectorEnumKey;
        const value = btn.dataset.inspectorEnumVal;
        const hiddenSel = body.querySelector(`select[data-step-config="${key}"]`);
        if (hiddenSel) hiddenSel.value = value;
        body.querySelectorAll(`[data-inspector-enum-key="${key}"]`).forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-checked", String(active));
        });
        commitConfigValue(key, value);
      });
    });

    body.querySelectorAll("[data-step-slider]").forEach((slider) => {
      slider.addEventListener("input", () => {
        const key = slider.dataset.stepSlider;
        const numInput = body.querySelector(`[data-step-config="${key}"]`);
        const readout = body.querySelector(`[data-readout-for="${key}"]`);
        if (numInput) numInput.value = slider.value;
        if (readout) readout.textContent = `${Math.round(Number(slider.value) * 100)}% (${slider.value})`;
        commitConfigValue(key, slider.value);
      });
    });

    body.querySelectorAll("[data-swatch-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.swatchKey;
        const hex = btn.dataset.swatchColor;
        const colorInput = body.querySelector(`input[data-step-config="${key}"]`);
        const readout = body.querySelector(`[data-readout-for="${key}"]`);
        if (colorInput) colorInput.value = hex;
        if (readout) readout.textContent = hex;
        body.querySelectorAll(`[data-swatch-key="${key}"]`).forEach((b) => b.classList.toggle("is-active", b === btn));
        commitConfigValue(key, hex);
      });
    });

    body.querySelectorAll("[data-step-config]").forEach((field) => {
      const key = field.dataset.stepConfig;
      const syncDisplay = () => {
        const rule = schema[key];
        const readout = body.querySelector(`[data-readout-for="${key}"]`);
        if (rule?.type === "number") {
          const slider = body.querySelector(`[data-step-slider="${key}"]`);
          if (slider) slider.value = field.value;
          if (readout) readout.textContent = `${Math.round(Number(field.value) * 100)}% (${field.value})`;
        } else if (rule?.type === "color") {
          if (readout) readout.textContent = String(field.value).toLowerCase();
          body.querySelectorAll(`[data-swatch-key="${key}"]`).forEach((b) => b.classList.toggle("is-active", b.dataset.swatchColor === String(field.value).toLowerCase()));
        } else if (rule?.type === "string" && readout) {
          readout.textContent = `${String(field.value || "").length} / ${rule.maxLength}`;
        }
      };
      field.addEventListener("input", () => {
        syncDisplay();
        if (field.tagName !== "SELECT") commitConfigValue(key, field.value);
      });
      field.addEventListener("change", () => {
        syncDisplay();
        commitConfigValue(key, field.value);
      });
    });

    body.querySelector("[data-inspector-enabled]")?.addEventListener("change", (event) => {
      toggleStepEnabled(step.id, event.currentTarget.checked);
    });
    body.querySelector("[data-inspector-up]")?.addEventListener("click", () => moveStep(step.id, -1));
    body.querySelector("[data-inspector-down]")?.addEventListener("click", () => moveStep(step.id, 1));
    body.querySelector("[data-inspector-duplicate]")?.addEventListener("click", () => duplicateStepById(step.id));
    body.querySelector("[data-inspector-delete]")?.addEventListener("click", () => deleteStepById(step.id));
  }

  function toggleStepEnabled(stepId, enabled) {
    const workflow = selectedWorkflow();
    const step = workflow?.steps?.find((value) => value.id === stepId);
    if (!step) return;
    const prev = step.enabled;
    step.enabled = Boolean(enabled);
    try {
      validateStepSequence(workflow.steps);
    } catch (error) {
      step.enabled = prev;
      showCanvasAlert(wfText('cannotChange', {a:enabled ? wfText('activate') : wfText('disable'),b:error.message}), "error");
      renderEditor({ fitView: false });
      return;
    }
    showCanvasAlert("");
    markWorkflowUpdated();
    renderEditor({ fitView: false });
  }

  function duplicateStepById(stepId) {
    const workflow = selectedWorkflow();
    if (!workflow) return;
    if (workflow.steps.length >= MAX_STEPS) {
      showCanvasAlert(wfText('maximum', {a:MAX_STEPS}), "error");
      return setSaveMessage(wfText('maximum', {a:MAX_STEPS}), true);
    }
    const index = workflow.steps.findIndex((step) => step.id === stepId);
    if (index < 0) return;
    const dup = { ...cloneJson(workflow.steps[index]), id: randomId("step") };
    const snap = captureNodeFlip();
    workflow.steps.splice(index + 1, 0, dup);
    try {
      validateStepSequence(workflow.steps);
    } catch (error) {
      workflow.steps.splice(index + 1, 1);
      showCanvasAlert(wfText('cannotCopy', {a:error.message}), "error");
      return;
    }
    selectedStepId = dup.id;
    markWorkflowUpdated();
    renderEditor({ flipSnapshot: snap, fitView: false });
  }

  function deleteStepById(stepId) {
    const workflow = selectedWorkflow();
    if (!workflow) return;
    const index = workflow.steps.findIndex((step) => step.id === stepId);
    if (index < 0) return;
    const removed = workflow.steps.splice(index, 1)[0];
    try {
      validateStepSequence(workflow.steps);
    } catch (error) {
      workflow.steps.splice(index, 0, removed);
      showCanvasAlert(wfText('cannotRemove', {a:error.message}), "error");
      return;
    }
    delete canvasNodeOffsets[stepId];
    if (selectedStepId === stepId) selectedStepId = "";
    lastStatuses = lastStatuses.filter((item) => item.id !== stepId);
    const snap = captureNodeFlip();
    showCanvasAlert("");
    markWorkflowUpdated();
    persistCanvasViewport();
    renderEditor({ flipSnapshot: snap, fitView: false });
  }

  function bindStepEvents() {
    const list = byId("workflowStepList");
    list?.querySelectorAll("[data-step-id]").forEach((item) => {
      const stepId = item.dataset.stepId;

      item.addEventListener("click", (event) => {
        if (Date.now() < suppressStepClickUntil) return;
        if (event.target.closest("button, input, select, label")) return;
        selectedStepId = stepId;
        renderInspector();
      });

      item.addEventListener("keydown", (event) => {
        if (event.target !== item) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectedStepId = stepId;
          renderInspector();
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          event.preventDefault();
          if (currentActiveRun()) return showCanvasAlert(wfText('manualLocked'), "error");
          moveStep(stepId, -1);
          byId("workflowStepList")?.querySelector(`[data-step-id="${stepId}"]`)?.focus({ preventScroll: true });
        } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          event.preventDefault();
          if (currentActiveRun()) return showCanvasAlert(wfText('manualLocked'), "error");
          moveStep(stepId, 1);
          byId("workflowStepList")?.querySelector(`[data-step-id="${stepId}"]`)?.focus({ preventScroll: true });
        }
      });

      // HTML5 drag-drop kept for full compatibility + automated drag tests.
      item.addEventListener("dragstart", (event) => {
        if (pointerDragState) { event.preventDefault(); return; }
        draggedStepId = stepId;
        item.classList.add("dragging");
      });
      item.addEventListener("dragend", () => { draggedStepId = ""; item.classList.remove("dragging"); });
      item.addEventListener("dragover", (event) => event.preventDefault());
      item.addEventListener("drop", (event) => {
        event.preventDefault();
        if (currentActiveRun()) return;
        reorderStep(draggedStepId, stepId);
      });

      // Continuous 2D Pointer Drag within zone + cross-zone hysteresis reorder.
      item.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || event.isPrimary === false) return;
        const fromHandle = Boolean(event.target.closest("[data-wf-drag-handle]"));
        if (!fromHandle && (isMobileCanvas() || event.target.closest("button, input, select, label, a"))) return;
        if (currentActiveRun()) {
          if (fromHandle) {
            event.preventDefault();
            showCanvasAlert(wfText('lockMove'), "error");
          }
          return;
        }
        const workflow = selectedWorkflow();
        if (!workflow) return;
        const nodes = [...list.querySelectorAll(":scope > li.wf-node")];
        const startIdx = workflow.steps.findIndex((s) => s.id === stepId);
        if (startIdx < 0) return;

        // Suppress native HTML5 drag ghost when mouse gesture starts.
        item.draggable = false;
        if (fromHandle) event.preventDefault();
        event.stopPropagation();

        // Capture stable, un-animated slot layout basis in world coordinates.
        const slots = nodes.map((node) => ({
          stepId: node.dataset.stepId,
          x: node.offsetLeft,
          y: node.offsetTop,
          cx: node.offsetLeft + node.offsetWidth / 2,
          cy: node.offsetTop + node.offsetHeight / 2,
          w: node.offsetWidth,
          h: node.offsetHeight,
        }));
        const originalOrder = workflow.steps.map((s) => s.id);

        pointerDragState = {
          stepId,
          item,
          fromHandle,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          latestX: event.clientX,
          latestY: event.clientY,
          originOff: getStepOffset(stepId),
          startIdx,
          candidateIdx: startIdx,
          originalOrder,
          candidateOrder: [...originalOrder],
          slots,
          moved: false,
          nodes,
          shiftTargets: new Map(),
          lastValid: true,
        };
      });

      item.querySelector("[data-step-up]")?.addEventListener("click", (e) => { e.stopPropagation(); moveStep(stepId, -1); });
      item.querySelector("[data-step-down]")?.addEventListener("click", (e) => { e.stopPropagation(); moveStep(stepId, 1); });
      item.querySelector("[data-step-duplicate]")?.addEventListener("click", (e) => { e.stopPropagation(); duplicateStepById(stepId); });
      item.querySelector("[data-step-delete]")?.addEventListener("click", (e) => { e.stopPropagation(); deleteStepById(stepId); });
      item.querySelector("[data-step-enabled]")?.addEventListener("change", (event) => {
        event.stopPropagation();
        toggleStepEnabled(stepId, event.currentTarget.checked);
      });
    });
  }

  const {
    handleIncomingWorkflowFiles, renderInputControls, renderSelectedFilesManifest,
  } = createWorkflowInput({
    wfText, currentActiveRun, byId, selectedWorkflow, fileSizeTotal, getWorkflowInputPolicy,
    fileMatchErrorForPolicy, validateInputFilesForPolicy, formatBytes, escapeHtml,
    createEmptySessionState, getSessionState,
    get pendingFilePickerMode() { return pendingFilePickerMode; },
    set pendingFilePickerMode(value) { pendingFilePickerMode = value; },
  });
  function renderEditor(options = {}) {
    if (automation?.active()) return automation.render();
    const workflow = selectedWorkflow();
    byId("workflowEmptyState")?.classList.toggle("hidden", Boolean(workflow));
    byId("workflowEditorBody")?.classList.toggle("hidden", !workflow);
    if (!workflow) return;

    const nameInput = byId("workflowNameInput");
    if (nameInput && nameInput !== document.activeElement) nameInput.value = workflow.name;

    const flow = workflowFlowSummary(workflow);
    const summaryEl = byId("workflowCanvasSummary");
    if (summaryEl) {
      summaryEl.innerHTML = `<span class="wf-summary-chip">${escapeHtml(wfText('nodeCount', {a:workflow.steps.length,b:MAX_STEPS}))}</span><span class="wf-summary-chip">${escapeHtml(flow.inputLabel)} → ${escapeHtml(flow.outputLabel)}</span>`;
    }

    const list = byId("workflowStepList");
    const statusById = new Map(lastStatuses.map((s) => [s.id, s]));
    const hasSteps = workflow.steps.length > 0;
    byId("workflowCanvasEmpty")?.classList.toggle("hidden", hasSteps);
    byId("canvasTrailingAddBtn")?.classList.toggle("hidden", !hasSteps || workflow.steps.length >= MAX_STEPS);

    list.innerHTML = workflow.steps.map((step, index) => {
      const cap = CAPABILITY_REGISTRY[step.tool_id];
      const statusObj = statusById.get(step.id);
      const status = statusObj?.status || (step.enabled ? "waiting" : "skipped");
      const statusLabel = statusText(status);
      const isSelected = step.id === selectedStepId;
      return `<li class="workflow-step wf-node${step.enabled ? "" : " disabled"}" data-step-id="${step.id}" data-flip-key="${step.id}" data-step-status="${status}" data-selected="${isSelected}" data-enabled="${step.enabled}" draggable="true" tabindex="0" aria-label="${escapeHtml(wfText('nodeStatus', {a:index+1,b:cap.name,c:statusLabel}))}">
        <svg class="wf-node-trace-svg" width="0" height="0" fill="none" aria-hidden="true" focusable="false"><rect class="wf-node-trace-rect" x="1" y="1" width="268" height="148" rx="13" ry="13" pathLength="100" fill="none" stroke="none" opacity="0"></rect></svg>
        <span class="wf-port wf-port-in" data-port="in" aria-hidden="true"></span>
        <div class="wf-node-header">
          <button class="wf-node-drag-handle" type="button" data-wf-drag-handle aria-label="${escapeHtml(wfText('moveStep', {a:index+1}))}" title="${escapeHtml(wfText('move'))}">${uiIconSvg("grip", "wf-grip-icon")}</button>
          <span class="wf-node-index">${index + 1}</span>
          <span class="wf-node-icon">${capabilityIconSvg(step.tool_id)}</span>
          <div class="wf-node-title-col">
            <strong class="wf-node-name">${escapeHtml(cap.name)}</strong>
            <small class="wf-node-io-text">${escapeHtml(formatTypesLabel(cap.input_types))} → ${escapeHtml(formatTypesLabel(cap.output_types))}</small>
          </div>
          <span class="wf-node-status-pill" data-status="${status}">${escapeHtml(statusLabel)}${statusObj?.duration_ms ? ` · ${statusObj.duration_ms}ms` : ""}</span>
        </div>
        <p class="wf-node-summary">${escapeHtml(summarizeStepConfig(step))}</p>
        ${statusObj?.error ? `<p class="wf-node-error" role="status">${escapeHtml(statusObj.error)}</p>` : ""}
        <div class="wf-node-footer">
          <label class="wf-node-enable"><input data-step-enabled type="checkbox"${step.enabled ? " checked" : ""} /><span>${escapeHtml(wfText('activate'))}</span></label>
          <div class="workflow-step-actions wf-node-actions">
            <button class="button-ghost wf-node-act" data-step-up type="button" aria-label="${escapeHtml(wfText('moveUp', {a:index+1}))}" title="${escapeHtml(wfText('manualEarlier'))}"${index === 0 ? " disabled" : ""}>${escapeHtml(wfText('manualEarlier'))}</button>
            <button class="button-ghost wf-node-act" data-step-down type="button" aria-label="${escapeHtml(wfText('moveDown', {a:index+1}))}" title="${escapeHtml(wfText('manualLater'))}"${index >= workflow.steps.length - 1 ? " disabled" : ""}>${escapeHtml(wfText('manualLater'))}</button>
            <button class="button-ghost wf-node-act" data-step-duplicate type="button" title="${escapeHtml(wfText('clone'))}">${escapeHtml(wfText('copy'))}</button>
            <button class="button-ghost wf-node-act danger-text" data-step-delete type="button" title="${escapeHtml(wfText('delete'))}">${escapeHtml(wfText('manualDelete'))}</button>
          </div>
        </div>
        <span class="wf-port wf-port-out" data-port="out" aria-hidden="true"></span>
      </li>`;
    }).join("");

    // Keep hidden compatibility select synced.
    const addable = addableCapabilities(workflow);
    const toolSelect = byId("workflowToolSelect");
    if (toolSelect) {
      toolSelect.innerHTML = addable.map(([id, item]) => `<option value="${id}">${escapeHtml(item.name)}</option>`).join("");
    }
    const addBtn = byId("addWorkflowStepBtn");
    if (addBtn) addBtn.disabled = !addable.length || workflow.steps.length >= MAX_STEPS;

    applyNodeOffsetsToDom(list, workflow);
    bindStepEvents();
    renderInputControls(workflow);

    if (selectedStepId && workflow.steps.some((s) => s.id === selectedStepId)) {
      const inspBody = byId("workflowInspectorBody");
      const activeInsideInspector = inspBody && inspBody.contains(document.activeElement);
      if (!activeInsideInspector) renderInspector();
      else syncInspectorVisibility();
    } else {
      selectedStepId = "";
      syncInspectorVisibility();
    }

    if (options.flipSnapshot) playNodeFlip(options.flipSnapshot);
    applyCanvasTransform({ animate: false });
    if (options.fitView) {
      root.requestAnimationFrame?.(() => fitCanvasToView({ animate: false }));
    } else {
      scheduleEdgeSync(options.flipSnapshot ? 300 : 40);
    }
  }

  function renderNodePickerList() {
    const workflow = selectedWorkflow();
    const listEl = byId("workflowNodePickerList");
    const catsEl = byId("workflowNodeCategories");
    if (!workflow || !listEl || !catsEl) return;

    catsEl.innerHTML = NODE_CATEGORIES.map((cat) => {
      const active = pickerCategory === cat.id;
      return `<button type="button" role="tab" aria-selected="${active}" class="wf-picker-cat-pill${active ? " is-active" : ""}" data-picker-cat="${cat.id}">${escapeHtml(cat.label)}</button>`;
    }).join("");

    catsEl.querySelectorAll("[data-picker-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pickerCategory = btn.dataset.pickerCat;
        pickerActiveIndex = 0;
        renderNodePickerList();
      });
    });

    const q = pickerSearchQuery.trim().toLowerCase();
    const entries = Object.entries(CAPABILITY_REGISTRY).map(([toolId, cap]) => {
      const meta = CAPABILITY_META[toolId] || {};
      const compat = candidateCompatibility(workflow, toolId, pickerInsertIndex);
      return { toolId, cap, meta, compat };
    }).filter(({ toolId, cap, meta }) => {
      if (pickerCategory !== "all" && meta.category !== pickerCategory) return false;
      if (!q) return true;
      const haystack = `${cap.name} ${toolId} ${meta.description || ""} ${meta.categoryLabel || ""} ${cap.input_types.join(" ")} ${cap.output_types.join(" ")}`.toLowerCase();
      return haystack.includes(q);
    });

    if (!entries.length) {
      listEl.innerHTML = `<div class="wf-picker-empty"><p>${escapeHtml(wfText('noNodes'))}</p></div>`;
      return;
    }

    if (pickerActiveIndex >= entries.length) pickerActiveIndex = 0;

    listEl.innerHTML = entries.map(({ toolId, cap, meta, compat }, idx) => {
      const isActive = idx === pickerActiveIndex;
      return `<button type="button" role="option" aria-selected="${isActive}" class="wf-picker-item${compat.compatible ? "" : " is-incompatible"}${isActive ? " is-active" : ""}" data-picker-tool="${toolId}" ${compat.compatible ? "" : 'disabled aria-disabled="true"'}>
        <span class="wf-picker-item-icon">${capabilityIconSvg(toolId)}</span>
        <span class="wf-picker-item-copy">
          <span class="wf-picker-item-title-row">
            <strong>${escapeHtml(cap.name)}</strong>
            <span class="wf-picker-cat-tag">${escapeHtml(meta.categoryLabel || "")}</span>
          </span>
          <small class="wf-picker-item-desc">${escapeHtml(meta.description || "")}</small>
          <span class="wf-picker-item-io">
            <span>${escapeHtml(formatTypesLabel(cap.input_types))} → ${escapeHtml(formatTypesLabel(cap.output_types))}</span>
            <em class="wf-compat-pill" data-compatible="${compat.compatible}">${compat.compatible ? wfText('compatible') : escapeHtml(compat.reason)}</em>
          </span>
        </span>
      </button>`;
    }).join("");

    listEl.querySelectorAll("[data-picker-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const toolId = btn.dataset.pickerTool;
        const idx = pickerInsertIndex;
        closeNodePicker({ restoreFocus: false });
        insertStepAt(toolId, idx);
      });
    });
  }

  function openNodePicker(insertIndex = -1, triggerEl = null) {
    const workflow = selectedWorkflow();
    if (!workflow) return;
    pickerReturnFocus = triggerEl || document.activeElement;
    pickerInsertIndex = insertIndex;
    pickerCategory = "all";
    pickerSearchQuery = "";
    pickerActiveIndex = 0;
    pickerOpen = true;
    const searchInput = byId("workflowNodeSearch");
    if (searchInput) searchInput.value = "";
    const sub = byId("wfNodePickerSubtitle");
    if (sub) {
      sub.textContent = insertIndex >= 0 && insertIndex < workflow.steps.length
        ? wfText('between', {a:insertIndex,b:insertIndex + 1})
        : wfText('append');
    }
    const layer = byId("workflowNodePicker");
    if (layer) {
      layer.classList.remove("hidden");
      layer.setAttribute("aria-hidden", "false");
    }
    renderNodePickerList();
    root.requestAnimationFrame?.(() => {
      searchInput?.focus?.({ preventScroll: true });
    });
  }

  function closeNodePicker({ restoreFocus = true } = {}) {
    if (!pickerOpen) return;
    pickerOpen = false;
    const layer = byId("workflowNodePicker");
    if (layer) {
      layer.classList.add("hidden");
      layer.setAttribute("aria-hidden", "true");
    }
    if (restoreFocus && pickerReturnFocus?.isConnected) {
      pickerReturnFocus.focus?.({ preventScroll: true });
    }
    pickerReturnFocus = null;
  }

  function stopAllVisualAnimations() {
    if (execVisualState) {
      execVisualState.timers?.forEach((t) => root.clearTimeout(t));
      execVisualState.anims?.forEach((a) => { try { a.cancel(); } catch (_) {} });
      execVisualState = null;
    }
    byId("workflowCanvasEdges")?.querySelectorAll(".wf-edge-pulse").forEach((p) => {
      try { p.getAnimations?.().forEach((a) => a.cancel()); } catch (_) {}
      p.style.opacity = "0";
    });
    byId("workflowStepList")?.querySelectorAll(".wf-node-trace-rect").forEach((r) => {
      try { r.getAnimations?.().forEach((a) => a.cancel()); } catch (_) {}
      r.style.strokeDasharray = "";
      r.style.strokeDashoffset = "";
    });
  }

  function playEdgeLightPulse(edgeId, durationMs = 260) {
    if (isReducedMotion()) return;
    const svg = byId("workflowCanvasEdges");
    const pulse = svg?.querySelector(`[data-edge-id="${edgeId}"] .wf-edge-pulse`);
    if (!pulse || typeof pulse.animate !== "function") return;
    try {
      pulse.getAnimations?.().forEach((a) => a.cancel());
      const anim = pulse.animate(
        [
          { strokeDashoffset: 30, opacity: 0.25 },
          { opacity: 1, offset: 0.18 },
          { strokeDashoffset: -100, opacity: 0.92, offset: 0.86 },
          { strokeDashoffset: -100, opacity: 0 },
        ],
        {
          duration: durationMs,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "none",
        },
      );
      if (document?.hidden) anim.pause();
      if (execVisualState) execVisualState.anims.push(anim);
    } catch (_) {}
  }

  function startNodeBorderTrace(stepId) {
    const node = byId("workflowStepList")?.querySelector(`[data-step-id="${stepId}"]`);
    const rect = node?.querySelector(".wf-node-trace-rect");
    if (!node || !rect) return;
    syncNodeTraceGeometry(node);
    if (isReducedMotion() || typeof rect.animate !== "function") return;
    const existing = execVisualState?.nodeBorderAnims?.get(stepId);
    if (existing && existing.playState === "running") return;
    try {
      rect.getAnimations?.().forEach((a) => a.cancel());
      rect.style.strokeDasharray = "30 70";
      const anim = rect.animate(
        [
          { strokeDashoffset: 0 },
          { strokeDashoffset: -100 },
        ],
        {
          duration: 1450,
          iterations: Infinity,
          easing: "linear",
        },
      );
      if (document?.hidden) anim.pause();
      if (execVisualState) {
        execVisualState.nodeBorderAnims.set(stepId, anim);
        execVisualState.anims.push(anim);
      }
    } catch (_) {}
  }

  function stopNodeBorderTrace(stepId) {
    const anim = execVisualState?.nodeBorderAnims?.get(stepId);
    if (anim) {
      try { anim.cancel(); } catch (_) {}
      execVisualState.nodeBorderAnims.delete(stepId);
    }
    const rect = byId("workflowStepList")?.querySelector(`[data-step-id="${stepId}"] .wf-node-trace-rect`);
    if (rect) {
      try { rect.getAnimations?.().forEach((a) => a.cancel()); } catch (_) {}
      rect.style.strokeDasharray = "";
      rect.style.strokeDashoffset = "";
    }
  }

  function startVisualExecutionRun(workflow) {
    stopAllVisualAnimations();
    currentRunEpoch += 1;
    const epoch = currentRunEpoch;
    execVisualState = {
      epoch,
      stepIds: (workflow?.steps || []).map((s) => s.id),
      prevStatusById: new Map(),
      pulsedEdges: new Set(),
      nodeBorderAnims: new Map(),
      anims: [],
      timers: [],
      relayTail: 0,
    };
    const firstActive = (workflow?.steps || []).find((s) => s.enabled);
    if (firstActive) {
      execVisualState.pulsedEdges.add("__entry__");
      playEdgeLightPulse("__entry__", 220);
    }
    return epoch;
  }

  function syncVisualExecutionRun(epoch, statuses = [], { completed = false, failed = false, cancelled = false } = {}) {
    if (!execVisualState || execVisualState.epoch !== epoch) return;
    const state = execVisualState;
    const orderedIds = statuses.map((s) => s.id);
    const activeOrder = statuses.filter((s) => s.status !== "skipped").map((s) => s.id);

    const schedulePulse = (edgeId, delayMs = 0) => {
      if (!edgeId || state.pulsedEdges.has(edgeId)) return;
      state.pulsedEdges.add(edgeId);
      if (delayMs <= 0) {
        playEdgeLightPulse(edgeId, 240);
      } else {
        const timer = root.setTimeout(() => {
          if (execVisualState?.epoch === epoch) playEdgeLightPulse(edgeId, 240);
        }, delayMs);
        state.timers.push(timer);
      }
    };

    const incomingEdgeFor = (stepId) => {
      const idx = orderedIds.indexOf(stepId);
      if (idx <= 0) return "__entry__";
      const prevId = orderedIds[idx - 1];
      return `${prevId}__${stepId}`;
    };

    if (failed || cancelled) {
      for (const s of statuses) stopNodeBorderTrace(s.id);
      state.timers.forEach((t) => root.clearTimeout(t));
      state.timers = [];
      return;
    }

    let catchupStagger = 0;
    for (const s of statuses) {
      const prev = state.prevStatusById.get(s.id) || "waiting";
      if (s.status === "running") {
        const activeIdx = activeOrder.indexOf(s.id);
        const edgeId = activeIdx === 0 ? "__entry__" : incomingEdgeFor(s.id);
        schedulePulse(edgeId, 0);
        startNodeBorderTrace(s.id);
      } else if (s.status === "success" && prev !== "success") {
        stopNodeBorderTrace(s.id);
        if (prev !== "running") {
          const activeIdx = activeOrder.indexOf(s.id);
          const edgeId = activeIdx === 0 ? "__entry__" : incomingEdgeFor(s.id);
          schedulePulse(edgeId, catchupStagger);
          catchupStagger += 85;
        }
      } else if (s.status === "failed" || s.status === "cancelled" || s.status === "skipped") {
        stopNodeBorderTrace(s.id);
      }
      state.prevStatusById.set(s.id, s.status);
    }

    if (completed) {
      for (const s of statuses) stopNodeBorderTrace(s.id);
      schedulePulse("__exit__", catchupStagger);
    }
  }

  function renderStepStatuses(statuses = []) {
    lastStatuses = Array.isArray(statuses) ? cloneJson(statuses) : [];
    const target = byId("workflowStepStatuses");
    const progressEl = byId("workflowRunProgressText");
    if (progressEl) {
      const activeTotal = statuses.filter((s) => s.status !== "skipped").length || statuses.length;
      const doneCount = statuses.filter((s) => s.status === "success").length;
      const runningStep = statuses.find((s) => s.status === "running");
      if (runningStep) {
        progressEl.textContent = wfText('executing', {a:CAPABILITY_REGISTRY[runningStep.tool_id]?.name || runningStep.tool_id,b:doneCount,c:activeTotal});
      } else if (statuses.length) {
        progressEl.textContent = wfText('processed', {a:doneCount,b:activeTotal});
      } else {
        progressEl.textContent = "";
      }
    }
    // Sync live status onto canvas node cards and edges without tearing down the DOM.
    const list = byId("workflowStepList");
    if (list) {
      statuses.forEach((status) => {
        const node = list.querySelector(`[data-step-id="${status.id}"]`);
        if (!node) return;
        node.dataset.stepStatus = status.status;
        syncNodeTraceGeometry(node);
        const pill = node.querySelector(".wf-node-status-pill");
        if (pill) {
          pill.dataset.status = status.status;
          pill.textContent = `${statusText(status.status)}${status.duration_ms ? ` · ${status.duration_ms}ms` : ""}`;
        }
        let errNode = node.querySelector(".wf-node-error");
        if (status.error) {
          if (!errNode) {
            errNode = document.createElement("p");
            errNode.className = "wf-node-error";
            errNode.setAttribute("role", "status");
            node.querySelector(".wf-node-summary")?.after(errNode);
          }
          errNode.textContent = status.error;
        } else if (errNode) {
          errNode.remove();
        }
      });
      syncCanvasEdges();
    }
    if (!target) return;
    target.innerHTML = statuses.map((status, index) => `<div data-workflow-step-status="${status.id}" data-status="${status.status}"><span>${index + 1}. ${escapeHtml(CAPABILITY_REGISTRY[status.tool_id]?.name || status.tool_id)}</span><strong>${statusText(status.status)}${status.duration_ms ? ` · ${status.duration_ms} ms` : ""}</strong>${status.error ? `<small>${escapeHtml(status.error)}</small>` : ""}</div>`).join("");
  }

  const {
    renderItemResults, clearPreview, releaseLastOutput, renderTypedOutputCard,
    restoreSessionResultUi, displayErrorOutput, buildImageListDownloadArchive, displayOutput,
  } = createWorkflowOutput({
    wfText, statusText, CAPABILITY_REGISTRY, currentSessionKey, currentLastOutput, byId,
    createResource, cleanupResource, primitive, formatBytes, escapeHtml, getSessionState,
    renderInspector, downloadBlob,
    get selectedStepId() { return selectedStepId; },
    set selectedStepId(value) { selectedStepId = value; },
    get lastStatuses() { return lastStatuses; },
    get lastRunError() { return lastRunError; },
    set lastRunError(value) { lastRunError = value; },
  });
  async function runSelectedWorkflow() {
    const workflow = validateWorkflow(selectedWorkflow());
    const runSessionKey = currentSessionKey(workflow.id);
    if (!runSessionKey || activeRunsBySession.has(runSessionKey)) return;
    const targetSession = getSessionState(workflow.id, workflow);
    setRunnerExpanded(true, { scroll: true });
    await releaseLastOutput(targetSession);
    if (currentSessionKey() === runSessionKey) renderTypedOutputCard(null);

    const policy = getWorkflowInputPolicy(workflow);
    const files = [...(targetSession.queuedFiles || [])];
    const batchRequested = Boolean(targetSession.batchRequested);

    if (policy.acceptsFiles && !files.length && targetSession.rejectedFiles?.length) {
      throw new Error(targetSession.inputValidation?.message || wfText('blocked'));
    }

    const input = policy.acceptsText
      ? createResource("text", byId("workflowTextInput")?.value || targetSession.textInput || "", { name: "workflow-input.txt", mime: "text/plain", owned: false })
      : resourceFromFiles(workflow, files, batchRequested);

    const controller = new AbortController();
    const isVisibleSession = () => currentSessionKey() === runSessionKey && viewMode === "editor";
    targetSession.runState = { status: "running", label: wfText('running'), progressText: "" };
    targetSession.itemResults = [];
    targetSession.lastStatuses = [];

    if (currentSessionKey() === runSessionKey) {
      const cancelBtn = byId("cancelWorkflowBtn");
      const runBtn = byId("runWorkflowBtn");
      if (runBtn) runBtn.disabled = true;
      if (cancelBtn) { cancelBtn.disabled = false; cancelBtn.classList.remove("hidden"); }
      if (byId("workflowRunState")) {
        byId("workflowRunState").textContent = wfText('running');
        byId("workflowRunState").dataset.status = "running";
      }
      showCanvasAlert("");
      renderItemResults([]);
    }

    const runEpoch = startVisualExecutionRun(workflow);
    const promise = executeWorkflow(workflow, input, {
      signal: controller.signal,
      batch: batchRequested,
      onStatus: (statuses) => {
        targetSession.lastStatuses = cloneJson(statuses);
        const activeTotal = statuses.filter((s) => s.status !== "skipped").length || statuses.length;
        const doneCount = statuses.filter((s) => s.status === "success").length;
        const runningStep = statuses.find((s) => s.status === "running");
        targetSession.runState = {
          status: "running",
          label: wfText('running'),
          progressText: runningStep
            ? wfText('executing', {a:CAPABILITY_REGISTRY[runningStep.tool_id]?.name || runningStep.tool_id,b:doneCount,c:activeTotal})
            : wfText('processed', {a:doneCount,b:activeTotal}),
        };
        const items = [...statuses].reverse().find((item) => item.items?.length)?.items || [];
        targetSession.itemResults = cloneJson(items);
        if (currentSessionKey() === runSessionKey) {
          renderStepStatuses(statuses);
          if (isVisibleSession()) syncVisualExecutionRun(runEpoch, statuses);
          renderItemResults(items);
        }
      },
    });
    activeRunsBySession.set(runSessionKey, { controller, promise, workflowId: workflow.id });
    try {
      const result = await promise;
      const downloadArchive = result.output?.type === "image-list"
        ? await buildImageListDownloadArchive(result.output)
        : null;
      targetSession.lastStatuses = cloneJson(result.statuses || targetSession.lastStatuses || []);
      targetSession.runState = { status: "success", label: wfText('completed'), progressText: targetSession.runState.progressText };
      displayOutput(result.output, targetSession, downloadArchive);
      if (currentSessionKey() === runSessionKey) {
        if (isVisibleSession()) syncVisualExecutionRun(runEpoch, result.statuses || lastStatuses, { completed: true });
        if (byId("workflowRunState")) {
          byId("workflowRunState").textContent = wfText('completed');
          byId("workflowRunState").dataset.status = "success";
        }
      }
    } catch (error) {
      const isAbort = error.name === "AbortError";
      targetSession.runState = {
        status: isAbort ? "cancelled" : "failed",
        label: isAbort ? wfText('cancelled') : wfText('failed'),
        progressText: targetSession.runState.progressText,
      };
      if (currentSessionKey() === runSessionKey) {
        if (isVisibleSession()) syncVisualExecutionRun(runEpoch, targetSession.lastStatuses || lastStatuses, { failed: !isAbort, cancelled: isAbort });
        if (byId("workflowRunState")) {
          byId("workflowRunState").textContent = isAbort ? wfText('cancelled') : wfText('failed');
          byId("workflowRunState").dataset.status = isAbort ? "cancelled" : "failed";
        }
        if (byId("workflowResultText")) byId("workflowResultText").value = error.message;
      }
      if (!isAbort) displayErrorOutput(error, targetSession);
    } finally {
      activeRunsBySession.delete(runSessionKey);
      if (currentSessionKey() === runSessionKey) {
        const cancelBtn = byId("cancelWorkflowBtn");
        if (cancelBtn) { cancelBtn.disabled = true; cancelBtn.classList.add("hidden"); }
        renderInputControls(selectedWorkflow());
      }
    }
  }

  function downloadBlob(name, blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = name || "workflow-result"; document.body.appendChild(link); link.click(); link.remove();
    root.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  async function loadCloudWorkflows() {
    if (accessOptions.offline || !bridge?.apiGet) return;
    try {
      const data = await bridge.apiGet("/api/tools/preferences");
      const configs = Array.isArray(data.configs) ? data.configs.filter((item) => item.tool_id === WORKFLOW_TOOL_ID) : [];
      for (const item of configs) {
        try {
          const remote = validateWorkflow(item.config);
          cloudConfigIds.set(remote.id, item.id);
          const localIndex = workflows.findIndex((workflow) => workflow.id === remote.id);
          if (localIndex < 0 && workflows.length < MAX_WORKFLOWS) workflows.push(remote);
          else if (localIndex >= 0 && Date.parse(remote.updated_at) > Date.parse(workflows[localIndex].updated_at)) workflows[localIndex] = remote;
        } catch (_) { /* Invalid legacy config is ignored instead of poisoning local drafts. */ }
      }
      persistLocalWorkflows();
      persistCloudConfigIds();
    } catch (error) {
      setSaveMessage(wfText('cloudError', {a:error.message}), true);
    }
  }

  async function saveCurrentWorkflow() {
    const workflow = selectedWorkflow();
    if (!workflow) return;
    workflow.name = byId("workflowNameInput").value.trim();
    workflow.updated_at = nowIso();
    const validated = validateWorkflow(workflow);
    workflows[workflows.findIndex((item) => item.id === workflow.id)] = validated;
    persistLocalWorkflows();
    renderWorkflowList();
    if (!hasEntitlement("save_tool_config")) return setSaveMessage(wfText('localOnly'));
    loadPersistedCloudConfigIds();
    const payload = {
      id: cloudConfigIds.get(validated.id) || "",
      tool_id: WORKFLOW_TOOL_ID,
      name: validated.name,
      config: validated,
    };
    const ownerId = String(account()?.id || "");
    const outbox = bridge?.offlineOutbox;
    const refKey = `workflow:${validated.id}`;
    const opId = root.crypto?.randomUUID?.() || `wf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    if ((accessOptions.offline || globalThis.navigator?.onLine === false) && ownerId && outbox) {
      await outbox.enqueue({
        ownerId,
        kind: "tool_config_save",
        payload,
        label: wfText('sync', {a:validated.name}),
        refKey,
        opId,
      });
      return setSaveMessage(wfText('pending'));
    }
    if (accessOptions.offline) return setSaveMessage(wfText('retrySave'));
    try {
      const data = await bridge.api("/api/tools/config/save", payload, { headers: { "X-Idempotency-Key": opId } });
      cloudConfigIds.set(validated.id, data.id);
      persistCloudConfigIds();
      setSaveMessage(wfText('syncedCloud'));
      renderWorkflowList();
    } catch (error) {
      if (ownerId && outbox && bridge?.isTransientNetworkError?.(error)) {
        await outbox.enqueue({
          ownerId,
          kind: "tool_config_save",
          payload,
          label: wfText('sync', {a:validated.name}),
          refKey,
          opId,
        });
        setSaveMessage(wfText('network'));
        return;
      }
      setSaveMessage(wfText('saveFailure', {a:error.message}), true);
    }
  }

  async function deleteWorkflowById(id) {
    const workflow = workflows.find((item) => item.id === id);
    if (!workflow) return;
    const key = currentSessionKey(workflow.id);
    if (key && activeRunsBySession.has(key)) {
      activeRunsBySession.get(key).controller.abort();
      activeRunsBySession.delete(key);
    }
    clearSessionState(workflow.id);
    loadPersistedCloudConfigIds();
    const cloudId = cloudConfigIds.get(workflow.id);
    workflows = workflows.filter((item) => item.id !== workflow.id);
    removeCanvasUiFor(workflow.id);
    if (selectedWorkflowId === workflow.id) {
      selectedWorkflowId = workflows[0]?.id || "";
      selectedStepId = "";
      const nextWf = selectedWorkflow();
      resetRunnerUiState(nextWf ? getSessionState(nextWf.id, nextWf) : null);
      const ui = loadCanvasUiFor(selectedWorkflowId, nextWf);
      canvasViewport = ui.viewport;
      canvasNodeOffsets = ui.nodeOffsets;
    }
    openRowMenuId = "";
    persistLocalWorkflows();
    if (viewMode === "editor" && !selectedWorkflow()) {
      setViewMode("list");
    } else {
      renderAll();
    }
    setListFeedback(wfText('deleted', {a:workflow.name}));
    if (hasEntitlement("save_tool_config")) {
      const ownerId = String(account()?.id || "");
      const outbox = bridge?.offlineOutbox;
      const refKey = `workflow:${workflow.id}`;
      if ((accessOptions.offline || globalThis.navigator?.onLine === false) && ownerId && outbox) {
        await outbox.enqueue({
          ownerId,
          kind: "tool_config_delete",
          payload: { id: cloudId || "" },
          label: wfText('cloudDelete', {a:workflow.name}),
          refKey,
        });
        cloudConfigIds.delete(workflow.id);
        persistCloudConfigIds();
        return;
      }
      if (cloudId && !accessOptions.offline) {
        try {
          await bridge.api("/api/tools/config/delete", { id: cloudId });
          cloudConfigIds.delete(workflow.id);
          persistCloudConfigIds();
        } catch (error) {
          if (ownerId && outbox && bridge?.isTransientNetworkError?.(error)) {
            await outbox.enqueue({
              ownerId,
              kind: "tool_config_delete",
              payload: { id: cloudId },
              label: wfText('cloudDelete', {a:workflow.name}),
              refKey,
            });
            setSaveMessage(wfText('localDelete'));
          } else {
            setSaveMessage(wfText('deleteError', {a:error.message}), true);
          }
        }
      }
    }
  }

  async function deleteCurrentWorkflow() {
    const workflow = selectedWorkflow();
    if (!workflow) return;
    await deleteWorkflowById(workflow.id);
  }

  function duplicateWorkflowById(id) {
    const workflow = workflows.find((item) => item.id === id);
    if (!workflow || workflows.length >= MAX_WORKFLOWS) return;
    const copy = cloneJson(workflow);
    copy.id = randomId("wf");
    copy.name = wfText('copyName', {a:copy.name}).slice(0, 80);
    copy.created_at = nowIso();
    copy.updated_at = copy.created_at;
    const stepIdMap = new Map();
    copy.steps = copy.steps.map((step) => {
      const nextId = randomId("step");
      stepIdMap.set(step.id, nextId);
      return { ...step, id: nextId };
    });
    const validatedCopy = validateWorkflow(copy);
    workflows.unshift(validatedCopy);
    const srcUi = loadCanvasUiFor(workflow.id, workflow);
    const remappedOffsets = {};
    for (const [oldStepId, offset] of Object.entries(srcUi.nodeOffsets || {})) {
      const nextStepId = stepIdMap.get(oldStepId);
      if (nextStepId) remappedOffsets[nextStepId] = { ...offset };
    }
    selectedWorkflowId = validatedCopy.id;
    selectedStepId = "";
    clearSessionState(validatedCopy.id);
    resetRunnerUiState(getSessionState(validatedCopy.id, validatedCopy));
    canvasViewport = { ...srcUi.viewport };
    canvasNodeOffsets = remappedOffsets;
    openRowMenuId = "";
    persistLocalWorkflows();
    persistCanvasViewport();
    renderAll();
    setSaveMessage(wfText('copiedFlow'));
  }

  function duplicateCurrentWorkflow() {
    const workflow = selectedWorkflow();
    if (workflow) duplicateWorkflowById(workflow.id);
  }

  function exportWorkflowObject(workflow) {
    const valid = validateWorkflow(workflow);
    downloadBlob(`${valid.name.replace(/[\\/:*?"<>|]+/g, "_")}.workflow.json`, new Blob([JSON.stringify(valid, null, 2)], { type: "application/json" }));
  }

  function exportCurrentWorkflow() {
    exportWorkflowObject(selectedWorkflow());
  }

  async function importWorkflowFile(file) {
    if (!file) return;
    if (file.size > MAX_WORKFLOW_BYTES) throw new Error(wfText('tooLarge', {a:Math.round(MAX_WORKFLOW_BYTES / 1024)}));
    const raw = JSON.parse(await file.text());
    if (raw?.format === "aeris-template-1") return (await loadAutomation()).fromFile(raw.definition);
    let workflow = validateWorkflow(raw);
    if (workflows.some((item) => item.id === workflow.id)) {
      workflow = { ...workflow, id: randomId("wf"), name: wfText('importName', {a:workflow.name}).slice(0, 80), updated_at: nowIso(), steps: workflow.steps.map((step) => ({ ...step, id: randomId("step") })) };
      workflow = validateWorkflow(workflow);
    }
    if (workflows.length >= MAX_WORKFLOWS) throw new Error(wfText('limit', {a:MAX_WORKFLOWS}));
    workflows.unshift(workflow);
    selectedWorkflowId = workflow.id;
    selectedStepId = "";
    clearSessionState(workflow.id);
    resetRunnerUiState(getSessionState(workflow.id, workflow));
    canvasViewport = { panX: 0, panY: 0, zoom: 1 };
    canvasNodeOffsets = {};
    persistLocalWorkflows();
    setViewMode("editor", { fitView: true, closeRunner: true });
    setSaveMessage(wfText('importOk'));
    setListFeedback(wfText('imported', {a:workflow.name}));
  }

  function renderAccess() {
    const badge = byId("workflowAccessBadge");
    if (!badge) return;
    if (accessOptions.offline) badge.textContent = permissionAvailable("tools_access") ? wfText('offline') : wfText('verify');
    else badge.textContent = hasEntitlement("tools_batch_access") ? wfText('tools') : hasEntitlement("tools_access") ? wfText('local') : wfText('locked');
  }

  function renderAll(options = {}) {
    renderWorkflowList();
    renderTemplates();
    if (viewMode === "editor") renderEditor(options);
    renderAccess();
  }

  async function show(_path = "/tools/workflows", options = {}) {
    const currentAcct = accountId();
    const accountSwitched = Boolean(lastSeenAccountId && lastSeenAccountId !== currentAcct);
    if (accountSwitched) abortRunsOutsideAccount(currentAcct);
    lastSeenAccountId = currentAcct;
    const alreadyVisible = !byId("workflowWorkspace")?.classList.contains("hidden");
    setAccess(options);
    byId("toolsDashboard")?.classList.add("hidden");
    byId("toolWorkbench")?.classList.add("hidden");
    byId("workflowWorkspace")?.classList.remove("hidden");
    byId("workflowWorkspace")?.setAttribute("aria-hidden", "false");
    if (!alreadyVisible || accountSwitched) viewMode = "list";
    loadLocalWorkflows();
    const activeWf = selectedWorkflow();
    resetRunnerUiState(activeWf ? getSessionState(activeWf.id, activeWf) : null);
    const ui = loadCanvasUiFor(selectedWorkflowId, activeWf);
    canvasViewport = ui.viewport;
    canvasNodeOffsets = ui.nodeOffsets;
    const beforeSnapshot = JSON.stringify(workflows);
    renderAll({ fitView: false });
    const cloud = byId("workflowCloud");
    if (cloud) {
      const offline = accessOptions.offline || root.navigator?.onLine === false;
      byId("newAutomation").disabled = offline;
      if (offline) {
        cloud.textContent = wfText('offlineHint');
      } else {
        void loadAutomation().then(module => module.refresh()).catch(error => setListFeedback(error.message,true));
      }
    }
    void loadCloudWorkflows().then(() => {
      if (!byId("workflowWorkspace")?.classList.contains("hidden") && !pointerDragState && JSON.stringify(workflows) !== beforeSnapshot) {
        // Preserve active editor/inspector/typing/drag state unless cloud sync changed workflow data.
        renderAll({ fitView: false });
      }
    }).catch(() => {});
  }

  function hide(options = {}) {
    automation?.reset();
    if (options.cancel) {
      for (const run of activeRunsBySession.values()) run.controller.abort();
      activeRunsBySession.clear();
    }
    stopAllVisualAnimations();
    closeNodePicker({ restoreFocus: false });
    closeEditorMoreMenu();
    openRowMenuId = "";
    byId("workflowWorkspace")?.classList.add("hidden");
    byId("workflowWorkspace")?.setAttribute("aria-hidden", "true");
    cancelEdgeSync();
    clearPreview();
  }

  function matches(path) {
    return /^\/tools\/workflows\/?$/.test(String(path || ""));
  }

  function animateSiblingShift(node, stepId, dx, dy, dragState) {
    const target = Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 ? "none" : `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    const prevTarget = dragState.shiftTargets.get(stepId) || "none";
    if (prevTarget === target) return;
    dragState.shiftTargets.set(stepId, target);
    const activeAnim = nodeShiftAnims.get(stepId);
    if (activeAnim) {
      try { activeAnim.cancel(); } catch (_) {}
      nodeShiftAnims.delete(stepId);
    }
    if (isReducedMotion() || typeof node.animate !== "function") {
      node.style.transform = target === "none" ? "" : target;
      return;
    }
    const computed = root.getComputedStyle?.(node)?.transform;
    const fromTransform = computed && computed !== "none" ? computed : "translate3d(0px, 0px, 0px)";
    const toTransform = target === "none" ? "translate3d(0px, 0px, 0px)" : target;
    node.classList.add("is-drag-settling");
    node.style.transform = toTransform;
    try {
      const anim = node.animate(
        [{ transform: fromTransform }, { transform: toTransform }],
        { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "none" },
      );
      nodeShiftAnims.set(stepId, anim);
      anim.onfinish = () => {
        if (nodeShiftAnims.get(stepId) === anim) {
          nodeShiftAnims.delete(stepId);
          node.classList.remove("is-drag-settling");
        }
      };
    } catch (_) {
      node.classList.remove("is-drag-settling");
    }
  }

  function cancelActivePointerDrag(animateReset = true) {
    const drag = pointerDragState;
    if (!drag) return;
    pointerDragState = null;
    drag.item.draggable = true;
    drag.item.classList.remove("is-pointer-dragging", "is-swap-invalid");
    try {
      if (drag.item.hasPointerCapture?.(drag.pointerId)) drag.item.releasePointerCapture(drag.pointerId);
    } catch (_) {}
    const viewport = byId("workflowCanvasViewport");
    if (viewport) delete viewport.dataset.swapValid;

    // Reset dragged node back to origin offset and all siblings to slot 0.
    const originOff = drag.originOff;
    const rawCurrX = Number.parseFloat(drag.item.style.getPropertyValue("--wf-off-x"));
    const rawCurrY = Number.parseFloat(drag.item.style.getPropertyValue("--wf-off-y"));
    const currX = Number.isFinite(rawCurrX) ? rawCurrX : originOff.x;
    const currY = Number.isFinite(rawCurrY) ? rawCurrY : originOff.y;
    drag.item.style.setProperty("--wf-off-x", `${originOff.x.toFixed(1)}px`);
    drag.item.style.setProperty("--wf-off-y", `${originOff.y.toFixed(1)}px`);
    if (animateReset && !isReducedMotion() && typeof drag.item.animate === "function" && (Math.abs(currX - originOff.x) > 1 || Math.abs(currY - originOff.y) > 1)) {
      try {
        drag.item.animate(
          [
            { transform: `translate3d(${(currX - originOff.x).toFixed(1)}px, ${(currY - originOff.y).toFixed(1)}px, 0)` },
            { transform: "translate3d(0px, 0px, 0)" },
          ],
          { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
        );
      } catch (_) {}
    }

    drag.nodes.forEach((n) => {
      n.classList.remove("is-drop-target", "is-swap-invalid");
      if (n !== drag.item) {
        if (animateReset) {
          animateSiblingShift(n, n.dataset.stepId, 0, 0, drag);
        } else {
          const anim = nodeShiftAnims.get(n.dataset.stepId);
          if (anim) { try { anim.cancel(); } catch (_) {} nodeShiftAnims.delete(n.dataset.stepId); }
          n.style.transform = "";
          n.classList.remove("is-drag-settling");
        }
      }
    });
    scheduleEdgeSync(animateReset ? 260 : 0);
  }

  function bindCanvasInteractions() {
    const viewport = byId("workflowCanvasViewport");
    if (!viewport) return;

    viewport.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || event.isPrimary === false) return;
      if (event.target.closest(".wf-node, .wf-edge-insert-btn, .wf-trailing-add-node, button, input, select")) return;
      if (isMobileCanvas()) return;
      canvasPanState = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originPanX: canvasViewport.panX,
        originPanY: canvasViewport.panY,
        moved: false,
      };
      viewport.classList.add("is-panning");
    });

    viewport.addEventListener("wheel", (event) => {
      if (isMobileCanvas() || viewMode !== "editor") return;
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.08 : -0.08;
      setCanvasZoom(canvasViewport.zoom + delta, event.clientX, event.clientY);
    }, { passive: false });

    root.addEventListener?.("pointermove", (event) => {
      if (canvasPanState && event.pointerId === canvasPanState.pointerId) {
        const dx = event.clientX - canvasPanState.startX;
        const dy = event.clientY - canvasPanState.startY;
        if (Math.hypot(dx, dy) > 3) canvasPanState.moved = true;
        canvasViewport.panX = canvasPanState.originPanX + dx;
        canvasViewport.panY = canvasPanState.originPanY + dy;
        applyCanvasTransform({ animate: false });
        return;
      }
      if (pointerDragState && event.pointerId === pointerDragState.pointerId) {
        const drag = pointerDragState;
        drag.latestX = event.clientX;
        drag.latestY = event.clientY;
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) < 5) return;

        if (!drag.moved) {
          drag.moved = true;
          drag.item.classList.add("is-pointer-dragging");
          try { drag.item.setPointerCapture?.(drag.pointerId); } catch (_) {}
        }

        const mobile = isMobileCanvas();
        const zoom = mobile ? 1 : (canvasViewport.zoom || 1);
        const dxWorld = dx / zoom;
        const dyWorld = dy / zoom;
        const liveOffX = drag.originOff.x + dxWorld;
        const liveOffY = drag.originOff.y + dyWorld;

        drag.item.style.setProperty("--wf-off-x", `${liveOffX.toFixed(1)}px`);
        drag.item.style.setProperty("--wf-off-y", `${liveOffY.toFixed(1)}px`);

        // Evaluate directional swap threshold + hysteresis deadband using un-animated slots.
        const startSlot = drag.slots[drag.startIdx];
        const centerX = startSlot.cx + liveOffX;
        const centerY = startSlot.cy + liveOffY;
        const axisCoord = mobile ? centerY : centerX;
        const slotCenter = (slot) => (mobile ? slot.cy : slot.cx);
        const HYST = 22;

        let nextCandidateIdx = drag.candidateIdx;
        let guard = drag.slots.length;
        while (guard-- > 0) {
          if (nextCandidateIdx < drag.slots.length - 1) {
            const midRight = (slotCenter(drag.slots[nextCandidateIdx]) + slotCenter(drag.slots[nextCandidateIdx + 1])) / 2;
            if (axisCoord > midRight + HYST) {
              nextCandidateIdx += 1;
              continue;
            }
          }
          if (nextCandidateIdx > 0) {
            const midLeft = (slotCenter(drag.slots[nextCandidateIdx - 1]) + slotCenter(drag.slots[nextCandidateIdx])) / 2;
            if (axisCoord < midLeft - HYST) {
              nextCandidateIdx -= 1;
              continue;
            }
          }
          break;
        }

        const workflow = selectedWorkflow();
        if (nextCandidateIdx !== drag.candidateIdx && workflow) {
          drag.candidateIdx = nextCandidateIdx;
          const nextOrder = drag.originalOrder.filter((id) => id !== drag.stepId);
          nextOrder.splice(drag.candidateIdx, 0, drag.stepId);
          drag.candidateOrder = nextOrder;

          // Validate live candidate sequence.
          const stepById = new Map(workflow.steps.map((s) => [s.id, s]));
          const candidateSteps = nextOrder.map((id) => stepById.get(id)).filter(Boolean);
          let candidateValid = true;
          try { validateStepSequence(candidateSteps); } catch (_) { candidateValid = false; }
          drag.lastValid = candidateValid;
          viewport.dataset.swapValid = String(candidateValid);
          drag.item.classList.toggle("is-swap-invalid", !candidateValid);

          // Interruptible sibling yield in stable world space.
          for (const node of drag.nodes) {
            const nid = node.dataset.stepId;
            if (nid === drag.stepId) continue;
            const origIdx = drag.originalOrder.indexOf(nid);
            const newIdx = nextOrder.indexOf(nid);
            const sdx = drag.slots[newIdx].cx - drag.slots[origIdx].cx;
            const sdy = drag.slots[newIdx].cy - drag.slots[origIdx].cy;
            animateSiblingShift(node, nid, sdx, sdy, drag);
          }
          scheduleEdgeSync(260);
        }

        const stepById = new Map((workflow?.steps || []).map((s) => [s.id, s]));
        const candidateSteps = drag.candidateOrder.map((id) => stepById.get(id)).filter(Boolean);
        syncCanvasEdges({ orderedStepIds: drag.candidateOrder, candidateSteps });
      }
    });

    const endPointer = (event) => {
      if (canvasPanState && event.pointerId === canvasPanState.pointerId) {
        const wasMoved = canvasPanState.moved;
        canvasPanState = null;
        viewport.classList.remove("is-panning");
        if (wasMoved) {
          persistCanvasViewport();
        } else if (!event.target.closest(".wf-node")) {
          if (selectedStepId) {
            selectedStepId = "";
            syncInspectorVisibility();
          }
        }
      }
      if (pointerDragState && event.pointerId === pointerDragState.pointerId) {
        const drag = pointerDragState;
        if (!drag.moved) {
          pointerDragState = null;
          drag.item.draggable = true;
          return;
        }
        if (event.type === "pointercancel") {
          cancelActivePointerDrag(true);
          return;
        }

        suppressStepClickUntil = Date.now() + 220;
        pointerDragState = null;
        drag.item.draggable = true;
        drag.item.classList.remove("is-pointer-dragging", "is-swap-invalid");
        try {
          if (drag.item.hasPointerCapture?.(drag.pointerId)) drag.item.releasePointerCapture(drag.pointerId);
        } catch (_) {}
        delete viewport.dataset.swapValid;

        const workflow = selectedWorkflow();
        if (!workflow) return;
        const mobile = isMobileCanvas();
        const zoom = mobile ? 1 : (canvasViewport.zoom || 1);
        const dxWorld = (drag.latestX - drag.startX) / zoom;
        const dyWorld = (drag.latestY - drag.startY) / zoom;
        const startSlot = drag.slots[drag.startIdx];
        const dragCenterX = startSlot.cx + drag.originOff.x + dxWorld;
        const dragCenterY = startSlot.cy + drag.originOff.y + dyWorld;

        if (drag.candidateIdx === drag.startIdx) {
          // Stayed within original sequential zone: preserve unrestricted desktop coordinates!
          drag.nodes.forEach((n) => {
            if (n !== drag.item) animateSiblingShift(n, n.dataset.stepId, 0, 0, drag);
          });
          if (mobile) {
            drag.item.style.setProperty("--wf-off-x", "0.0px");
            drag.item.style.setProperty("--wf-off-y", "0.0px");
            scheduleEdgeSync(220);
            return;
          }
          const settledOff = clampNodeOffset(drag.originOff.x + dxWorld, drag.originOff.y + dyWorld);
          canvasNodeOffsets[drag.stepId] = settledOff;
          drag.item.style.setProperty("--wf-off-x", `${settledOff.x.toFixed(1)}px`);
          drag.item.style.setProperty("--wf-off-y", `${settledOff.y.toFixed(1)}px`);
          persistCanvasViewport();
          scheduleEdgeSync(220);
          return;
        }

        // Crossed into another zone: validate candidate order!
        const stepById = new Map(workflow.steps.map((s) => [s.id, s]));
        const candidateSteps = drag.candidateOrder.map((id) => stepById.get(id)).filter(Boolean);
        try {
          validateStepSequence(candidateSteps);
        } catch (error) {
          showCanvasAlert(wfText('sortError', {a:error.message}), "error");
          // Roll back cleanly: restore dragged card + siblings + edges together.
          pointerDragState = drag;
          cancelActivePointerDrag(true);
          return;
        }

        // Commit valid reorder cleanly + retain released spatial coordinates (never force-snap to slot center).
        const beforeRects = new Map();
        drag.nodes.forEach((n) => {
          const anim = nodeShiftAnims.get(n.dataset.stepId);
          const rect = n.getBoundingClientRect();
          if (rect.width > 0) beforeRects.set(n.dataset.stepId, { element: n, rect });
          if (anim) { try { anim.cancel(); } catch (_) {} nodeShiftAnims.delete(n.dataset.stepId); }
          n.style.transform = "";
          n.classList.remove("is-drag-settling");
        });

        if (!mobile) {
          const destSlot = drag.slots[drag.candidateIdx];
          canvasNodeOffsets[drag.stepId] = clampNodeOffset(dragCenterX - destSlot.cx, dragCenterY - destSlot.cy);
        }
        workflow.steps = candidateSteps;
        lastStatuses = [];
        lastRunError = null;
        showCanvasAlert("");
        markWorkflowUpdated();
        persistCanvasViewport();
        renderEditor({ flipSnapshot: isReducedMotion() ? null : beforeRects, fitView: false });
      }
    };

    root.addEventListener?.("pointerup", endPointer);
    root.addEventListener?.("pointercancel", endPointer);

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        if (!execVisualState?.anims?.length) return;
        for (const anim of execVisualState.anims) {
          try {
            if (document.hidden && anim.playState === "running") anim.pause();
            else if (!document.hidden && anim.playState === "paused") anim.play();
          } catch (_) {}
        }
      });
    }

    if (typeof ResizeObserver === "function") {
      canvasResizeObserver = new ResizeObserver(() => {
        if (viewMode === "editor") {
          applyCanvasTransform({ animate: false });
          scheduleEdgeSync(30);
        }
      });
      canvasResizeObserver.observe(viewport);
    }
  }

  function init(context) {
    if (initialized) { bridge = context; return; }
    initialized = true;
    bridge = context;

    root.document?.addEventListener?.('aeris-language-change', () => {
      if (!byId('workflowWorkspace')?.getClientRects().length) return;
      if (viewMode === 'list') {
        renderTemplates();
        renderWorkflowList();
      } else if (!automation?.active() && selectedWorkflow()) {
        if (currentActiveRun()) byId('workflowRunState').textContent=wfText('running');
        renderEditor();
      }
      renderAccess();
    });
    byId("closeWorkflowBtn")?.addEventListener("click", () => {
      hide({ cancel: true });
      byId("toolsDashboard")?.classList.remove("hidden");
      document.querySelector("#toolsPanel .tools-header")?.classList.remove("hidden");
      if (!byId("toolCatalog")?.children.length) root.WYJTools?.prepare?.();
      bridge.navigate("/tools");
      const openBtn = byId("openWorkflowBtn");
      (openBtn && !openBtn.disabled ? openBtn : byId("toolSearchInput"))?.focus?.({ preventScroll: true });
    });

    byId("workflowBackToListBtn")?.addEventListener("click", () => {
      setViewMode("list");
    });
    byId("workflowEmptyBackBtn")?.addEventListener("click", () => setViewMode("list"));
    byId("workflowEmptyCreateBtn")?.addEventListener("click", () => createAndOpenBlankWorkflow());

    byId("workflowSearchInput")?.addEventListener("input", (event) => {
      workflowSearchQuery = event.currentTarget.value || "";
      renderWorkflowList();
    });

    byId("createWorkflowBtn")?.addEventListener("click", () => createAndOpenBlankWorkflow());

    byId("addWorkflowStepBtn")?.addEventListener("click", () => {
      const toolId = byId("workflowToolSelect")?.value;
      if (toolId) insertStepAt(toolId, -1);
    });

    byId("openNodePickerBtn")?.addEventListener("click", (e) => openNodePicker(-1, e.currentTarget));
    byId("canvasTrailingAddBtn")?.addEventListener("click", (e) => openNodePicker(-1, e.currentTarget));
    byId("canvasEmptyAddBtn")?.addEventListener("click", (e) => openNodePicker(0, e.currentTarget));
    byId("closeNodePickerBtn")?.addEventListener("click", () => closeNodePicker());
    byId("workflowNodePickerBackdrop")?.addEventListener("click", () => closeNodePicker());

    byId("workflowNodeSearch")?.addEventListener("input", (event) => {
      pickerSearchQuery = event.currentTarget.value || "";
      pickerActiveIndex = 0;
      renderNodePickerList();
    });

    byId("workflowNodePicker")?.addEventListener("keydown", (event) => {
      if (!pickerOpen) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeNodePicker();
        return;
      }
      const items = [...(byId("workflowNodePickerList")?.querySelectorAll("[data-picker-tool]") || [])];
      if (!items.length) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const dir = event.key === "ArrowDown" ? 1 : -1;
        pickerActiveIndex = (pickerActiveIndex + dir + items.length) % items.length;
        items.forEach((btn, idx) => {
          btn.classList.toggle("is-active", idx === pickerActiveIndex);
          btn.setAttribute("aria-selected", String(idx === pickerActiveIndex));
        });
        items[pickerActiveIndex]?.scrollIntoView?.({ block: "nearest" });
      } else if (event.key === "Enter" && event.target === byId("workflowNodeSearch")) {
        const chosen = items[pickerActiveIndex];
        if (chosen && !chosen.disabled) {
          event.preventDefault();
          chosen.click();
        }
      }
    });

    byId("closeInspectorBtn")?.addEventListener("click", () => {
      selectedStepId = "";
      syncInspectorVisibility();
    });
    byId("workflowInspectorBackdrop")?.addEventListener("click", () => {
      selectedStepId = "";
      syncInspectorVisibility();
    });

    byId("toggleWorkflowRunnerBtn")?.addEventListener("click", () => {
      setRunnerExpanded(!runnerExpanded, { scroll: !runnerExpanded });
    });
    byId("closeRunnerPanelBtn")?.addEventListener("click", () => setRunnerExpanded(false));

    byId("canvasZoomInBtn")?.addEventListener("click", () => setCanvasZoom(canvasViewport.zoom + 0.15));
    byId("canvasZoomOutBtn")?.addEventListener("click", () => setCanvasZoom(canvasViewport.zoom - 0.15));
    byId("canvasZoomResetBtn")?.addEventListener("click", () => setCanvasZoom(1));
    byId("canvasFitViewBtn")?.addEventListener("click", () => fitCanvasToView({ animate: true }));

    byId("workflowMoreMenuBtn")?.addEventListener("click", (event) => {
      event.stopPropagation();
      const menu = byId("workflowEditorMoreMenu");
      const btn = event.currentTarget;
      if (!menu) return;
      const nextOpen = menu.classList.contains("hidden");
      menu.classList.toggle("hidden", !nextOpen);
      btn.setAttribute("aria-expanded", String(nextOpen));
      if (nextOpen) menu.querySelector('[role="menuitem"]')?.focus?.({ preventScroll: true });
    });

    if (typeof document !== "undefined") {
      document.addEventListener("pointerdown", (event) => {
        if (openRowMenuId && !event.target.closest(".wf-row-menu-wrap")) {
          openRowMenuId = "";
          renderWorkflowList();
        }
        const moreMenu = byId("workflowEditorMoreMenu");
        if (moreMenu && !moreMenu.classList.contains("hidden") && !event.target.closest(".wf-more-wrap")) {
          closeEditorMoreMenu();
        }
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          if (pointerDragState) {
            event.preventDefault();
            cancelActivePointerDrag(true);
            return;
          }
          if (openRowMenuId) { openRowMenuId = ""; renderWorkflowList(); }
          closeEditorMoreMenu();
          if (selectedStepId && viewMode === "editor" && !pickerOpen) {
            selectedStepId = "";
            syncInspectorVisibility();
          }
        }
      });
    }

    byId("workflowNameInput")?.addEventListener("input", () => {
      if (automation?.active()) return automation.rename();
      const workflow = selectedWorkflow();
      if (!workflow) return;
      workflow.name = byId("workflowNameInput").value.slice(0, 80);
      markWorkflowUpdated();
      renderWorkflowList();
    });

    byId("newAutomation")?.addEventListener("click", () => loadAutomation().then(module=>module.create()).catch(error=>setListFeedback(error.message,true)));
    byId("manualTemplate")?.addEventListener("click", () => loadAutomation().then(module=>module.manual()).catch(error=>setSaveMessage(error.message,true)));
    byId("saveWorkflowBtn")?.addEventListener("click", () => saveCurrentWorkflow().catch((error) => setSaveMessage(error.message, true)));
    byId("duplicateWorkflowBtn")?.addEventListener("click", () => { closeEditorMoreMenu(); duplicateCurrentWorkflow(); });
    byId("deleteWorkflowBtn")?.addEventListener("click", () => { closeEditorMoreMenu(); void deleteCurrentWorkflow(); });
    byId("exportWorkflowBtn")?.addEventListener("click", () => {
      closeEditorMoreMenu();
      try { exportCurrentWorkflow(); } catch (error) { setSaveMessage(error.message, true); }
    });
    byId("importWorkflowBtn")?.addEventListener("click", () => byId("workflowImportInput").click());
    byId("workflowImportInput")?.addEventListener("change", async (event) => {
      const input = event.currentTarget;
      try {
        await withFeedback(byId("importWorkflowBtn"), "workflow-import", () =>
          importWorkflowFile(input.files?.[0]));
      } catch (error) {
        setSaveMessage(wfText('importError', {a:error.message}), true);
        setListFeedback(wfText('importError', {a:error.message}), true);
      } finally { input.value = ""; }
    });

    const fileInput = byId("workflowFileInput");
    const dropLabel = byId("workflowFileInputWrap");
    byId("workflowTextInput")?.addEventListener("input", (event) => {
      const workflow = selectedWorkflow();
      if (!workflow) return;
      getSessionState(workflow.id, workflow).textInput = event.currentTarget.value || "";
    });
    byId("workflowBatchToggle")?.addEventListener("change", (event) => {
      const workflow = selectedWorkflow();
      if (!workflow) return;
      const session = getSessionState(workflow.id, workflow);
      session.batchRequested = Boolean(event.currentTarget.checked);
      session.batchTouched = true;
    });
    fileInput?.addEventListener("change", () => {
      const mode = pendingFilePickerMode;
      pendingFilePickerMode = "replace";
      const workflow = selectedWorkflow();
      const picked = [...(fileInput.files || [])];
      if (!workflow || !picked.length) {
        renderSelectedFilesManifest();
        return;
      }
      handleIncomingWorkflowFiles(workflow, picked, { mode });
      try { fileInput.value = ""; } catch (_) {}
    });
    dropLabel?.addEventListener("click", () => {
      pendingFilePickerMode = "replace";
    });
    dropLabel?.addEventListener("dragover", (event) => {
      event.preventDefault();
      dropLabel.dataset.dropState = "active";
      dropLabel.classList.add("is-dragover");
    });
    dropLabel?.addEventListener("dragleave", () => {
      delete dropLabel.dataset.dropState;
      dropLabel.classList.remove("is-dragover");
    });
    dropLabel?.addEventListener("drop", (event) => {
      event.preventDefault();
      delete dropLabel.dataset.dropState;
      dropLabel.classList.remove("is-dragover");
      const dropped = [...(event.dataTransfer?.files || [])];
      const workflow = selectedWorkflow();
      if (!dropped.length || !workflow) return;
      const policy = getWorkflowInputPolicy(workflow);
      const session = getSessionState(workflow.id, workflow);
      const mode = policy.multiple && session.queuedFiles.length > 0 ? "append" : "replace";
      handleIncomingWorkflowFiles(workflow, dropped, { mode });
    });

    byId("runWorkflowBtn")?.addEventListener("click", () => {
      const targetWf = selectedWorkflow();
      const targetSession = targetWf ? getSessionState(targetWf.id, targetWf) : null;
      runSelectedWorkflow().catch((error) => {
        if (targetSession) {
          targetSession.runState = { status: "failed", label: wfText('failed'), progressText: targetSession.runState?.progressText || "" };
        }
        if (!targetWf || selectedWorkflowId === targetWf.id) {
          if (byId("workflowRunState")) {
            byId("workflowRunState").textContent = wfText('failed');
            byId("workflowRunState").dataset.status = "failed";
          }
          if (byId("workflowResultText")) byId("workflowResultText").value = error.message;
        }
        displayErrorOutput(error, targetSession);
      });
    });
    byId("cancelWorkflowBtn")?.addEventListener("click", () => currentActiveRun()?.controller.abort());
    byId("downloadWorkflowResultBtn")?.addEventListener("click", () => {
      const session = getSessionState();
      const target = session.downloadBundle || session.lastOutput;
      if (!target || !target.value) return;
      if (target.value instanceof Blob) {
        session.downloadDone = true;
        downloadBlob(target.name || "workflow-result", target.value);
      }
    });
    byId("copyWorkflowResultBtn")?.addEventListener("click", async (event) => {
      const button = event.currentTarget;
      const session = getSessionState();
      const copied = await bridge.copyText(byId("workflowResultText")?.value || "");
      if (!button) return;
      if (!button.dataset.originalLabel) button.dataset.originalLabel = button.textContent;
      const prevTimer = Number(button.dataset.copyTimer || 0);
      if (prevTimer) root.clearTimeout(prevTimer);
      session.copyStatus = copied ? wfText('copied') : wfText('copyError');
      button.textContent = session.copyStatus;
      button.dataset.copyTimer = String(root.setTimeout(() => {
        delete button.dataset.copyTimer;
        session.copyStatus = "";
        if (button.isConnected && button.dataset.originalLabel) button.textContent = button.dataset.originalLabel;
      }, 1200));
    });

    bindCanvasInteractions();
  }

  root.WYJWorkflows = Object.freeze({
    // Read-only projection through this owner; no additional transport or run history.
    getSummary() {
      if(!account()?.id)return {known:false,recent:[]};
      try {const cache=JSON.parse(safeLocalGet(storageKey())||'{}');const recent=(Array.isArray(cache.workflows)?cache.workflows:[]).slice(0,MAX_WORKFLOWS).flatMap(value=>{try{const item=validateWorkflow(value);return [{id:item.id,name:item.name,updated_at:item.updated_at}];}catch(_){return [];}}).sort((a,b)=>Date.parse(b.updated_at)-Date.parse(a.updated_at));return {known:true,recent:recent.slice(0,3)};}catch(_){return {known:false,recent:[]};}
    },
    init,
    show,
    hide,
    matches,
    setAccess,
    onOutboxSynced(row, response) {
      if (!row || !String(row.ref_key || "").startsWith("workflow:")) return;
      const wfId = String(row.ref_key).slice("workflow:".length);
      loadPersistedCloudConfigIds();
      if (row.kind === "tool_config_save" && response?.id) {
        cloudConfigIds.set(wfId, String(response.id));
        persistCloudConfigIds();
        if (viewMode) renderWorkflowList();
      } else if (row.kind === "tool_config_delete") {
        cloudConfigIds.delete(wfId);
        persistCloudConfigIds();
      }
    },
    automationNames: () => [
      ...(automation?.names() || []),
      ...(lastSeenAccountId === accountId() ? workflows.map(({id,name})=>({id,name})) : []),
    ],
    schemaVersion: SCHEMA_VERSION,
    registry: Object.freeze(Object.fromEntries(Object.entries(CAPABILITY_REGISTRY).map(([id, item]) => [id, Object.freeze({ ...item, config_schema: CONFIG_SCHEMAS[id] })]))),
    templates: TEMPLATE_DEFINITIONS,
    core: Object.freeze({
      validateWorkflow,
      validateStepSequence,
      normalizeConfig,
      blankWorkflow,
      workflowFromTemplate,
      executeWorkflow,
      createRunner,
      createResource,
      cleanupResource,
      inputTypesFor,
      sequenceOutputTypes,
      getWorkflowInputPolicy,
      validateInputFilesForPolicy,
      resourceFromFiles,
    }),
    test: Object.freeze({
      selectedWorkflow: () => selectedWorkflow() ? cloneJson(selectedWorkflow()) : null,
      workflows: () => cloneJson(workflows),
      lastOutput: () => currentLastOutput(),
      isRunning: () => Boolean(currentActiveRun()),
      runningSessions: () => [...activeRunsBySession.keys()],
      queuedFiles: () => (selectedWorkflowId ? getSessionState().queuedFiles.map((f) => ({ name: f.name, size: f.size, type: f.type })) : []),
      rejectedFiles: () => (selectedWorkflowId ? getSessionState().rejectedFiles.map((r) => ({ name: r.file.name, size: r.file.size, kind: r.kind, reason: r.reason })) : []),
      inputPolicy: () => (selectedWorkflow() ? getWorkflowInputPolicy(selectedWorkflow()) : null),
      viewMode: () => viewMode,
      selectedStepId: () => selectedStepId,
      viewport: () => ({ ...canvasViewport }),
      nodeOffsets: () => cloneJson(canvasNodeOffsets),
      selectStep: (stepId) => { selectedStepId = stepId; renderInspector(); },
      openWorkflow: (workflowId, options) => openWorkflowInEditor(workflowId, options),
      setViewMode: (mode) => setViewMode(mode),
    }),
  });
})();
