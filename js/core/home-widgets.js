import { bindMessages, t } from './i18n.js?release=20261215-aeris-task50-profile-blog';
import { createOfflineDraftStore, getSafeStorage } from "./storage.js?release=20261215-aeris-task50-profile-blog";
import {
  captureFlipSnapshot,
  playFlipSnapshot,
  createDragSortController,
} from "./motion.js?release=20261215-aeris-task50-profile-blog";
import {
  HOME_WIDGET_VERSION,
  WIDGET_IDS,
  WIDGET_MODES,
  WORKSPACE_SCHEMA_VERSION,
  WORKSPACE_MODULE_IDS,
  WORKSPACE_DENSITIES,
  WORKSPACE_MODULE_META,
  defaultHomeWidgets,
  sanitizeHomeWidgets,
  homeWidgetStorageKey,
  legacyHomeWidgetStorageKey,
  isHomeWidgetDesktop,
  rotatedWidgetBox,
  layoutHomeWidgets,
  layoutMobileWidgets,
  widgetGeometry,
  widgetProfile,
  defaultWorkspaceBento,
  sanitizeWorkspaceBento,
  hasFutureWorkspaceSchema,
  mergeHomeWidgetsRecord,
  visibleWorkspaceOrder,
  moveWorkspaceVisibleModule,
  applyWorkspaceVisibleOrder,
  setWorkspaceModuleHidden,
  diffWorkspaceDraftFields,
} from "./home-widget-layout.js?release=20261215-aeris-task50-profile-blog";

export {
  HOME_WIDGET_VERSION,
  WIDGET_IDS,
  WIDGET_MODES,
  WORKSPACE_SCHEMA_VERSION,
  WORKSPACE_MODULE_IDS,
  WORKSPACE_DENSITIES,
  WORKSPACE_MODULE_META,
  defaultHomeWidgets,
  sanitizeHomeWidgets,
  homeWidgetStorageKey,
  legacyHomeWidgetStorageKey,
  isHomeWidgetDesktop,
  rotatedWidgetBox,
  layoutHomeWidgets,
  layoutMobileWidgets,
  widgetGeometry,
  widgetProfile,
  defaultWorkspaceBento,
  sanitizeWorkspaceBento,
  hasFutureWorkspaceSchema,
  mergeHomeWidgetsRecord,
  visibleWorkspaceOrder,
  moveWorkspaceVisibleModule,
  applyWorkspaceVisibleOrder,
  setWorkspaceModuleHidden,
  diffWorkspaceDraftFields,
};

export const homeWidgetDragMoved = (x, y) => Math.hypot(x, y) >= 6;

const STATE_TONE = Object.freeze({
  ready: "success",
  loading: "info",
  empty: "neutral",
  restricted: "warning",
  error: "error",
});

/** Owns only authenticated workspace layout UI state, FLIP transitions, and gestures. */
export function createHomeWidgets({
  root,
  accountId,
  navigate,
  storage = getSafeStorage(),
  view = globalThis.window,
  onOpenPreview = null,
  preferences,
  onLayoutChange,
  icons = {},
} = {}) {
  const section = root?.querySelector("#authWorkspaceSection");
  const grid = root?.querySelector("#workspaceBentoGrid");
  const template = root?.querySelector("#workspaceCardTemplate");
  const labels = [];
  if (template && grid && !grid.childElementCount) {
    const symbols = { learning:"book", finance:"wallet", account:"diamond", transfer:"upload", tools:"tool",
      messages:"bell", clipboard:"clipboard", activity:"activity" };
    for (const id of WORKSPACE_MODULE_IDS) {
      const { route } = WORKSPACE_MODULE_META[id];
      const card = template.content.firstElementChild.cloneNode(true);
      card.dataset.workspaceCard = id;
      const heading = card.querySelector("h3");
      heading.innerHTML = icons[symbols[id]] || "";
      const caption = grid.ownerDocument.createTextNode("");
      heading.append(caption);
      card.querySelector("[data-ws-status]").dataset.wsStatus = id;
      const preview = card.querySelector("[data-workspace-preview]");
      preview.dataset.workspacePreview = id;
      preview.hidden = id === "messages" || id === "clipboard";

      const link = card.querySelector("[data-workspace-route]");
      link.dataset.workspaceRoute = route;
      let extra;
      const updateLabels = bindMessages(card);
      const localize = () => {
        updateLabels();
        const width = card.querySelector('[data-workspace-action="width"]');
        width.textContent = t(card.dataset.wide === 'true' ? 'home.normalWidth' : 'home.wide');
        const { title, cta } = WORKSPACE_MODULE_META[id];
        caption.data = title;
        preview.setAttribute('aria-label', t('home.previewLabel', { title }));
        preview.textContent = t('common.details');
        link.textContent = cta + ' →';
        card.querySelector('[data-workspace-drag-handle]').setAttribute('aria-label', t('home.move', { title }));
        for (const button of card.querySelectorAll('[data-workspace-action]')) button.setAttribute('aria-label', button.textContent + ' ' + title);
        if (extra) extra.textContent = t(id === 'tools' ? 'home.continue' : 'nav.plans');
      };
      labels.push(localize);
      if (id === "activity") {
        const list = root.ownerDocument.createElement("ul");
        list.id = "workspaceActivityList";
        card.querySelector(".space-content").append(list);
      }
      if (id === "tools" || id === "account") {
        extra = link.cloneNode();
        if (id === "tools") extra.dataset.workspaceToolContinue = "";
        else extra.dataset.workspaceRoute = "/recharge";
        link.before(extra);
      }
      localize();
      grid.append(card);
    }
  }
  const cards = grid
    ? Object.fromEntries(
        WORKSPACE_MODULE_IDS.map((id) => [id, grid.querySelector(`[data-workspace-card="${id}"]`)]),
      )
    : {};
  if (!root || !section || !grid || WORKSPACE_MODULE_IDS.some((id) => !cards[id])) {
    return Object.freeze({
      render() {},
      setAccount() {},
      snapshot: () => defaultHomeWidgets(),
      getWorkspaceState: () => ({ editing: false, persistState: "idle", config: defaultWorkspaceBento() }),
      hide() {},
      dispose() {},
    });
  }

  const doc = root.ownerDocument;
  const abortController = new AbortController();
  const { signal } = abortController;
  doc.addEventListener('aeris-language-change', () => labels.forEach(update => update()), { signal });

  const customizeBtn = root.querySelector("#workspaceCustomizeBtn");
  const densityBtn = root.querySelector("#workspaceDensityBtn");
  const saveBtn = root.querySelector("#workspaceSaveBtn");
  const discardBtn = root.querySelector("#workspaceDiscardBtn");
  const resetBtn = root.querySelector("#workspaceResetBtn");
  const resetEmptyBtn = root.querySelector("#resetWorkspaceEmptyBtn");
  const saveStatusEl = root.querySelector("#workspaceSaveStatus");
  const liveRegionEl = root.querySelector("#workspaceLiveRegion");
  const hiddenBarEl = root.querySelector("#hiddenWidgetsBar");
  const hiddenListEl = root.querySelector("#hiddenWidgetsList");
  const restoreAllBarBtn = root.querySelector("#restoreAllWidgetsBarBtn");
  const allHiddenEl = root.querySelector("#workspaceAllHiddenState");
  const emptyRestoreListEl = root.querySelector("#workspaceEmptyRestoreList");
  const restoreAllBtn = root.querySelector("#restoreAllWidgetsBtn");
  const undoBarEl = root.querySelector("#workspaceResetUndoBar");
  const undoResetBtn = root.querySelector("#workspaceUndoResetBtn");

  let owner = null;
  let savedRecord = defaultHomeWidgets();
  let savedConfig = defaultWorkspaceBento();
  let draftConfig = null;
  let undoResetSnapshot = null;
  let editing = false;
  let editBase = null;
  let persistState = "saved";
  let lastPersistMessage = "";
  let lastSnapshot = null;
  let activitySignature = "";
  let activeFlip = null;
  let isDragging = false;
  let liveAnnouncementSeq = 0;
  const workspaceDrafts = createOfflineDraftStore({ storage });
  const BENTO_DRAFT_ID = "workspace:bento";

  function persistWorkspaceDraft(config) {
    if (!owner) return;
    if (diffWorkspaceDraftFields(savedConfig, config).length > 0) {
      workspaceDrafts.set(owner, BENTO_DRAFT_ID, "workspace_bento", { ...config, baseWorkspace: editBase?.workspace }, { label: t('panel.layoutDraft') });
    } else {
      workspaceDrafts.remove(owner, BENTO_DRAFT_ID);
    }
  }

  function clearWorkspaceDraft(targetOwner = owner) {
    if (!targetOwner) return;
    workspaceDrafts.remove(targetOwner, BENTO_DRAFT_ID);
  }

  const setText = (el, value) => {
    if (el && el.textContent !== String(value ?? "")) el.textContent = String(value ?? "");
  };

  function announce(message) {
    if (!liveRegionEl || !message) return;
    liveAnnouncementSeq += 1;
    // Slight suffix avoidance ensures repeated actions still announce clearly.
    liveRegionEl.textContent = "";
    const currentSeq = liveAnnouncementSeq;
    const schedule = view?.requestAnimationFrame || ((fn) => fn());
    schedule(() => {
      if (currentSeq === liveAnnouncementSeq && liveRegionEl) {
        liveRegionEl.textContent = message;
      }
    });
  }

  function activeConfig() {
    return draftConfig || savedConfig;
  }

  function cardKey(el) {
    return el?.dataset?.workspaceCard || "";
  }

  function cancelActiveFlip() {
    if (activeFlip && typeof activeFlip.cancel === "function") {
      activeFlip.cancel();
    }
    activeFlip = null;
  }

  function receive(record) {
    savedRecord = record;
    savedConfig = sanitizeWorkspaceBento(record);
    if (!editing) applyDomOrderAndControls(savedConfig);
  }

  function tryPersist(nextWorkspace) {
    if (!owner || owner !== String(accountId() || "") || !preferences.save({workspace:nextWorkspace}, editBase)) {
      persistState = "failed";
      lastPersistMessage = t('panel.notSaved');
      return false;
    }
    savedRecord = editBase = preferences.read();
    savedConfig = savedRecord.workspace;
    draftConfig = editing ? sanitizeWorkspaceBento(savedConfig) : null;
    clearWorkspaceDraft();
    persistState = "saved";
    return true;
  }

  function syncToolbarAndStatus() {
    const current = activeConfig();
    const visible = visibleWorkspaceOrder(current);
    const hidden = current.hidden;
    const dirtyFields = draftConfig ? diffWorkspaceDraftFields(savedConfig, draftConfig) : [];
    const hasUnsaved = dirtyFields.length > 0;

    if (customizeBtn) {
      customizeBtn.setAttribute("aria-pressed", String(editing));
      setText(customizeBtn, t(editing?'view.finish':'home.layout'));
    }
    if (densityBtn) {
      const isCompact = current.density === "compact";
      densityBtn.setAttribute("aria-pressed", String(isCompact));
      setText(densityBtn, isCompact ? t('panel.compact') : t('panel.comfortable'));
    }
    if (saveBtn) {
      saveBtn.hidden = !(editing || hasUnsaved || persistState === "failed");
      saveBtn.disabled = !hasUnsaved && persistState !== "failed";
      setText(saveBtn, persistState === "failed" ? t('panel.retrySave') : t('home.save'));
    }
    if (discardBtn) {
      discardBtn.hidden = !editing;
    }
    if (resetBtn) {
      resetBtn.hidden = !editing;
    }
    if (undoBarEl) {
      undoBarEl.hidden = !undoResetSnapshot;
    }

    if (saveStatusEl) {
      let tone = "neutral";
      let statusText = editing ? t('panel.reorder') : "";
      if (persistState === "failed") {
        tone = "error";
        statusText = lastPersistMessage || t('panel.previous');
      } else if (hasUnsaved) {
        tone = "warning";
        statusText = t('panel.unsaved',{fields:dirtyFields.join(doc.documentElement?.lang==='en'?', ':'、')});
      }
      saveStatusEl.dataset.tone = tone;
      saveStatusEl.dataset.saveState = persistState === "failed" ? "failed" : hasUnsaved ? "dirty" : persistState;
      setText(saveStatusEl, statusText);
    }

    if (hiddenBarEl && hiddenListEl) {
      const showBar = editing && hidden.length > 0;
      hiddenBarEl.hidden = !showBar;
      if (showBar) {
        const chips = hidden.map((id) => {
          const btn = doc.createElement("button");
          btn.type = "button";
          btn.className = "workspace-restore-chip";
          btn.dataset.workspaceRestore = id;
          btn.setAttribute("aria-label", t('panel.restoreCard',{title:WORKSPACE_MODULE_META[id]?.title||id}));
          btn.textContent = t('panel.addCard',{title:WORKSPACE_MODULE_META[id]?.title||id});
          return btn;
        });
        hiddenListEl.replaceChildren(...chips);
      } else {
        hiddenListEl.replaceChildren();
      }
      if (restoreAllBarBtn) restoreAllBarBtn.hidden = hidden.length < 2;
    }

    const allHidden = visible.length === 0;
    grid.hidden = allHidden;
    if (allHiddenEl) {
      allHiddenEl.hidden = !allHidden;
      if (allHidden && emptyRestoreListEl) {
        const emptyBtns = WORKSPACE_MODULE_IDS.filter((id) => hidden.includes(id)).map((id) => {
          const btn = doc.createElement("button");
          btn.type = "button";
          btn.className = "button-secondary workspace-restore-chip";
          btn.dataset.workspaceRestore = id;
          btn.textContent = t('panel.restore',{title:WORKSPACE_MODULE_META[id]?.title||id});
          return btn;
        });
        emptyRestoreListEl.replaceChildren(...emptyBtns);
      }
    }
  }

  function applyDomOrderAndControls(config, { flipBefore = null, duration = 300, scale = false, focusPreserve = null } = {}) {
    const visible = visibleWorkspaceOrder(config);
    const hiddenSet = new Set(config.hidden);

    grid.dataset.density = config.density;
    grid.dataset.editing = String(editing);
    section.dataset.density = config.density;
    section.dataset.editing = String(editing);

    // Move existing persistent DOM nodes without recreating or calling innerHTML.
    let unpaired = null;
    for (const id of config.order) {
      const card = cards[id];
      const isHidden = hiddenSet.has(id);
      card.hidden = isHidden;
      card.dataset.visibleIndex = isHidden ? "-1" : String(visible.indexOf(id));
      const index = config.order.indexOf(id);
      if (grid.children[index] !== card) grid.insertBefore(card, grid.children[index] || null);
      const wide = config.wide.includes(id);
      card.dataset.wide = String(wide);
      // Preserve the visual reading order before full-width cards.
      card.classList.remove("space-fill");
      if (!isHidden) {
        if (wide) unpaired?.classList.add("space-fill");
        unpaired = unpaired || wide ? null : card;
      }
      const widthBtn = card.querySelector('[data-workspace-action="width"]');
      if (widthBtn) {
        widthBtn.hidden = config.density === "compact";
        widthBtn.setAttribute("aria-pressed", String(wide));
        setText(widthBtn, t(wide ? 'home.normalWidth' : 'home.wide'));
        widthBtn.setAttribute("aria-label", widthBtn.textContent + WORKSPACE_MODULE_META[id].title);
      }

      const controls = card.querySelector("[data-workspace-controls]");
      if (controls) controls.hidden = !editing;

      const visibleIdx = visible.indexOf(id);
      const upBtn = card.querySelector('[data-workspace-action="up"]');
      const downBtn = card.querySelector('[data-workspace-action="down"]');
      const hideBtn = card.querySelector('[data-workspace-action="hide"]');
      if (upBtn) {
        upBtn.disabled = visibleIdx <= 0;
        upBtn.setAttribute("aria-disabled", String(upBtn.disabled));
      }
      if (downBtn) {
        downBtn.disabled = visibleIdx < 0 || visibleIdx >= visible.length - 1;
        downBtn.setAttribute("aria-disabled", String(downBtn.disabled));
      }
      if (hideBtn) {
        hideBtn.disabled = false;
      }
    }

    unpaired?.classList.add("space-fill");
    if (focusPreserve && doc) {
      const { cardId, preferAction } = focusPreserve;
      const targetCard = cards[cardId];
      if (targetCard && !targetCard.hidden) {
        const candidate = preferAction === "drag-handle"
          ? targetCard.querySelector("[data-workspace-drag-handle]")
          : preferAction
            ? targetCard.querySelector(`[data-workspace-action="${preferAction}"]`)
            : null;
        const fallback = targetCard.querySelector('[data-workspace-action="down"]:not(:disabled), [data-workspace-action="up"]:not(:disabled), [data-workspace-drag-handle]');
        const nextFocus = candidate && !candidate.disabled ? candidate : fallback;
        if (nextFocus && doc.activeElement !== nextFocus) {
          nextFocus.focus({ preventScroll: true });
        }
      }
    }

    syncToolbarAndStatus();
    onLayoutChange?.(config);

    if (flipBefore) {
      cancelActiveFlip();
      activeFlip = playFlipSnapshot(grid, flipBefore, {
        selector: ".workspace-bento-card:not([hidden])",
        getKey: cardKey,
        duration,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        scale,
        animateEnter: false,
        view,
      });
    }
  }

  function mutateWorkspace(updater, { flip = true, flipDuration = 300, flipScale = false, autoPersist = !editing, focusPreserve = null, announceText = "" } = {}) {
    if (editing && !draftConfig) {
      draftConfig = sanitizeWorkspaceBento(savedConfig);
    }
    const base = sanitizeWorkspaceBento(activeConfig());
    const next = sanitizeWorkspaceBento(updater(base));
    undoResetSnapshot = null;

    const before = flip
      ? captureFlipSnapshot(grid, { selector: ".workspace-bento-card:not([hidden])", getKey: cardKey })
      : null;

    if (editing) {
      draftConfig = next;
      const dirtyFields = diffWorkspaceDraftFields(savedConfig, draftConfig);
      if (autoPersist) {
        tryPersist(draftConfig);
      } else {
        persistState = dirtyFields.length ? "dirty" : "saved";
        persistWorkspaceDraft(next);
      }
    } else if (autoPersist) {
      const ok = tryPersist(next);
      if (!ok) {
        draftConfig = next;
      }
    } else {
      draftConfig = next;
      persistState = "dirty";
      persistWorkspaceDraft(next);
    }

    applyDomOrderAndControls(activeConfig(), {
      flipBefore: before,
      duration: flipDuration,
      scale: flipScale,
      focusPreserve,
    });
    if (announceText) announce(announceText);
    if (focusPreserve) cards[focusPreserve.cardId]?.scrollIntoView({ block:"nearest", behavior:"instant" });
  }

  function paintCardTone(id, tone, statusText) {
    const card = cards[id];
    const badge = card?.querySelector(`[data-ws-status="${id}"]`);
    if (card) card.dataset.stateTone = tone || "neutral";
    if (badge) {
      badge.dataset.tone = STATE_TONE[tone] || "neutral";
      setText(badge, statusText || "");
    }
  }

  function paint(snapshot) {
    if (!snapshot) return;
    const docData = snapshot;

    // 1. Learning
    const lLatest = docData.learning?.modes?.latest || {};
    const lStreak = docData.learning?.modes?.streak || {};
    const lWrong = docData.learning?.modes?.wrong || {};
    paintCardTone("learning", lLatest.state || "empty", lLatest.hideStatus ? "" : lLatest.status);
    const today = docData.learning?.modes?.today;
    setText(cards.learning.querySelector("[data-ws-value]"), today ? t('home.today', {progress:today.value}) : t('home.noRecords'));
    setText(cards.learning.querySelector("[data-ws-detail]"), lLatest.state === "ready" ? t('panel.recentPrefix') + lLatest.value + " " + lLatest.detail : t('home.noStudy'));
    setText(
      cards.learning.querySelector("[data-ws-extra]"),
      t('home.streak',{days:lStreak.value,wrong:lWrong.value}) + (docData.learning?.extra ? ' · ' + docData.learning.extra : ''),
    );

    // 2. Finance
    const fBal = docData.finance?.modes?.balance || {};
    paintCardTone("finance", fBal.state || "loading", fBal.value === fBal.status ? "" : fBal.status);
    setText(cards.finance.querySelector("[data-ws-value]"), fBal.value || t('home.unread'));
    setText(cards.finance.querySelector("[data-ws-detail]"), fBal.hideDetail ? "" : fBal.detail);
    setText(cards.finance.querySelector("[data-ws-extra]"), docData.finance?.extra || "");

    // 3. Tools
    const tRecent = docData.tools?.modes?.recent || {};
    paintCardTone("tools", tRecent.state || "empty", tRecent.hideStatus || tRecent.value === tRecent.status ? "" : tRecent.status);
    setText(cards.tools.querySelector("[data-ws-value]"), tRecent.value || t('home.noRecent'));
    setText(cards.tools.querySelector("[data-ws-detail]"), tRecent.detail || "");
    setText(cards.tools.querySelector("[data-ws-extra]"), tRecent.state === "empty" ? "" : docData.tools?.extra);
    const continueBtn = cards.tools.querySelector("[data-workspace-tool-continue]");
    if (continueBtn) {
      continueBtn.hidden = !docData.tools?.continuePath;
      continueBtn.dataset.workspaceRoute = docData.tools?.continuePath || "/tools";
    }

    // 4. Transfer
    const tr = docData.transfer || {};
    paintCardTone("transfer", tr.state || "loading", tr.status === tr.value ? "" : tr.status);
    setText(cards.transfer.querySelector("[data-ws-value]"), tr.value || t('home.unread'));
    setText(cards.transfer.querySelector("[data-ws-detail]"), tr.detail || "");
    setText(cards.transfer.querySelector("[data-ws-extra]"), "");

    // 5. Activity
    const actList = cards.activity.querySelector("#workspaceActivityList");
    const items = Array.isArray(docData.activity) ? docData.activity : [];
    paintCardTone("activity", items.length ? "ready" : "empty", "");
    setText(cards.activity.querySelector("[data-ws-value]"), items.length ? "" : t('home.noActivity'));
    if (actList) {
      const signature = JSON.stringify(items);
      if (signature !== activitySignature) {
        activitySignature = signature;
        actList.replaceChildren(...items.map(entry => {
          const li = doc.createElement("li");
          const button = doc.createElement("button");
          button.type = "button";
          button.dataset.workspaceRoute = entry.path;
          const caption = doc.createElement("span");
          caption.textContent = entry.label;
          const timestamp = doc.createElement("time");
          timestamp.textContent = entry.timestamp;
          button.append(caption,timestamp);
          li.append(button);
          return li;
        }));
      }
    }

    for (const id of ["messages","clipboard"]) {
      const model = docData[id] || {};
      paintCardTone(id, model.state, model.status === model.value ? "" : model.status);
      setText(cards[id].querySelector("[data-ws-value]"), model.value);
      setText(cards[id].querySelector("[data-ws-detail]"), model.detail);
      setText(cards[id].querySelector("[data-ws-extra]"), model.extra);
    }

    // 6. Account & Services
    const acc = docData.account || {};
    paintCardTone("account", acc.state || "ready", acc.status === acc.value ? "" : acc.status);
    setText(cards.account.querySelector("[data-ws-value]"), acc.memberName || acc.value);
    setText(cards.account.querySelector("[data-ws-detail]"), acc.memberExpiry || "");
    setText(cards.account.querySelector("[data-ws-extra]"), acc.entitlementsSummary || "");
  }

  function clear() {
    lastSnapshot = null;
    activitySignature = "";
    for (const card of Object.values(cards)) {
      for (const node of card.querySelectorAll("[data-ws-value],[data-ws-detail],[data-ws-extra],[data-ws-status],ul")) node.replaceChildren();
    }
    cards.tools.querySelector("[data-workspace-tool-continue]")?.removeAttribute("data-workspace-route");
  }

  function setAccount() {
    const next = String(accountId?.() || "");
    if (next === owner) return;
    dragSort.cancel();
    cancelActiveFlip();
    editing = false;
    draftConfig = null;
    undoResetSnapshot = null;
    owner = next;
    persistState = "saved";
    lastPersistMessage = "";
    lastSnapshot = null;
    savedRecord = preferences?.read() || defaultHomeWidgets();
    savedConfig = sanitizeWorkspaceBento(savedRecord);
    editBase = null;
    const savedDraft = owner ? workspaceDrafts.get(owner, BENTO_DRAFT_ID) : null;
    if (savedDraft?.data) {
      const restored = sanitizeWorkspaceBento(savedDraft.data);
      if (diffWorkspaceDraftFields(savedConfig, restored).length > 0) {
        editBase = { ...savedRecord, workspace: savedDraft.data.baseWorkspace || savedConfig };
        draftConfig = restored;
        editing = true;
        persistState = "dirty";
      }
    }
    applyDomOrderAndControls(activeConfig());
  }

  function render(snapshot) {
    setAccount();
    lastSnapshot = snapshot || lastSnapshot;
    if (lastSnapshot) paint(lastSnapshot);
  }

  function toggleEditMode(forceState = null) {
    if (editing && forceState !== true) {
      // Finishing edit mode commits draft cleanly; stay open if save fails!
      const dirty = draftConfig ? diffWorkspaceDraftFields(savedConfig, draftConfig) : [];
      if (dirty.length > 0 || persistState === "failed") {
        const ok = tryPersist(draftConfig || savedConfig);
        if (!ok) {
          applyDomOrderAndControls(activeConfig());
          announce(t('panel.retryEditing'));
          return;
        }
      }
      editing = false;
      draftConfig = null;
      applyDomOrderAndControls(savedConfig);
      announce(t('panel.exit'));
      return;
    }
    editing = true;
    editBase = preferences.read();
    draftConfig = sanitizeWorkspaceBento(activeConfig());
    applyDomOrderAndControls(draftConfig);
    announce(t('panel.editing'));
  }

  function handleReset() {
    const previous = sanitizeWorkspaceBento(activeConfig());
    mutateWorkspace(defaultWorkspaceBento, { announceText: t('panel.default') });
    undoResetSnapshot = previous;
    syncToolbarAndStatus();
  }

  function handleUndoReset() {
    if (!undoResetSnapshot) return;
    const previous = undoResetSnapshot;
    mutateWorkspace(() => previous, { announceText: t('panel.undo') });
  }

  const dragSort = createDragSortController(grid, {
    itemSelector: ".workspace-bento-card:not([hidden])",
    handleSelector: "[data-workspace-drag-handle]",
    getKey: cardKey,
    axis: "auto",
    threshold: 6,
    view,
    onDragStateChange: ({ dragging, cancelled, committed, key }) => {
      isDragging = dragging;
      if (cancelled) {
        const cardTitle = WORKSPACE_MODULE_META[key]?.title || key;
        announce(t('panel.cancel',{title:cardTitle}));
      } else if (dragging) {
        const cardTitle = WORKSPACE_MODULE_META[key]?.title || key;
        announce(t('panel.moving',{title:cardTitle}));
      } else if (!committed && !dragging) {
        grid.removeAttribute("data-drag-active");
      }
    },
    onOrderChange: (visibleKeys, info = {}) => {
      if (!editing) return;
      const activeCardId = info.movedKey || info.key || "";
      const movedTitle = WORKSPACE_MODULE_META[activeCardId]?.title || t('search.module');
      mutateWorkspace(
        (cfg) => applyWorkspaceVisibleOrder(cfg, visibleKeys),
        {
          flip: false,
          autoPersist: false,
          focusPreserve: info.trigger === "keyboard" && activeCardId ? { cardId: activeCardId, preferAction: "drag-handle" } : null,
          announceText: info.trigger === "keyboard" ? t('panel.position',{title:movedTitle,index:(info.index??0)+1}) : t('panel.moved',{title:movedTitle}),
        },
      );
    },
  });

  // Cancel any pointer drag safely if window loses focus.
  view?.addEventListener?.("blur", () => {
    if (isDragging) dragSort.cancel();
  }, { signal });

  root.addEventListener("click", (event) => {
    const target = event.target;

    if (target.closest("#workspaceCustomizeBtn")) {
      toggleEditMode();
      return;
    }

    if (target.closest("#workspaceSaveBtn")) {
      const ok = tryPersist(activeConfig());
      applyDomOrderAndControls(activeConfig());
      announce(ok ? t('panel.savedLayout') : t('panel.failedLayout'));
      return;
    }

    if (target.closest("#workspaceDiscardBtn")) {
      const before = captureFlipSnapshot(grid, { selector: ".workspace-bento-card:not([hidden])", getKey: cardKey });
      editing = false;
      draftConfig = null;
      clearWorkspaceDraft(owner);
      persistState = "saved";
      undoResetSnapshot = null;
      applyDomOrderAndControls(savedConfig, { flipBefore: before, duration: 280 });
      announce(t('panel.discarded'));
      return;
    }

    if (target.closest("#workspaceDensityBtn")) {
      const nextDensity = activeConfig().density === "compact" ? "comfortable" : "compact";
      mutateWorkspace(
        (cfg) => ({ ...cfg, density: nextDensity, customized: true }),
        {
          flip: true,
          flipDuration: 240,
          flipScale: false,
          autoPersist: !editing,
          announceText: nextDensity === "compact" ? t('panel.one') : t('panel.two'),
        },
      );
      return;
    }

    if (target.closest("#workspaceResetBtn") || target.closest("#resetWorkspaceEmptyBtn")) {
      handleReset();
      return;
    }

    if (target.closest("#workspaceUndoResetBtn")) {
      handleUndoReset();
      return;
    }

    const restoreAllTrigger = target.closest("#restoreAllWidgetsBtn, #restoreAllWidgetsBarBtn");
    if (restoreAllTrigger) {
      mutateWorkspace(
        (cfg) => ({ ...cfg, hidden: [], customized: true }),
        {
          flip: true,
          flipDuration: 300,
          autoPersist: !editing,
          announceText: t('panel.restoredAll'),
        },
      );
      return;
    }

    const restoreChip = target.closest("[data-workspace-restore]");
    if (restoreChip) {
      const id = restoreChip.dataset.workspaceRestore;
      mutateWorkspace(
        (cfg) => setWorkspaceModuleHidden(cfg, id, false),
        {
          flip: true,
          flipDuration: 300,
          autoPersist: !editing,
          announceText: t('panel.restored',{title:WORKSPACE_MODULE_META[id]?.title||id}),
        },
      );
      return;
    }

    const actionBtn = target.closest("[data-workspace-action]");
    if (actionBtn) {
      const card = actionBtn.closest("[data-workspace-card]");
      const id = card?.dataset?.workspaceCard;
      const action = actionBtn.dataset.workspaceAction;
      if (!id || !editing) return;
      if (action === "up" || action === "down") {
        const delta = action === "up" ? -1 : 1;
        mutateWorkspace(
          (cfg) => moveWorkspaceVisibleModule(cfg, id, delta),
          {
            flip: true,
            flipDuration: 300,
            autoPersist: false,
            focusPreserve: { cardId: id, preferAction: action },
            announceText: `${WORKSPACE_MODULE_META[id]?.title || id}${action === "up" ? t('home.up') : t('home.down')}`,
          },
        );
      } else if (action === "width") {
        mutateWorkspace(cfg => ({
          ...cfg, customized:true,
          wide:cfg.wide.includes(id) ? cfg.wide.filter(item => item !== id) : [...cfg.wide, id],
        }), { flipScale:true, focusPreserve:{cardId:id, preferAction:action}, announceText:t('panel.resized') });
      } else if (action === "hide") {
        mutateWorkspace(
          (cfg) => setWorkspaceModuleHidden(cfg, id, true),
          {
            flip: true,
            flipDuration: 280,
            autoPersist: false,
            announceText: t('panel.hidden',{title:WORKSPACE_MODULE_META[id]?.title||id}),
          },
        );
      }
      return;
    }

    const previewBtn = target.closest("[data-workspace-preview]");
    if (previewBtn) {
      const id = previewBtn.dataset.workspacePreview;
      onOpenPreview?.(id, previewBtn);
      return;
    }

    const routeBtn = target.closest("button[data-workspace-route], a[data-workspace-route]");
    if (routeBtn && grid.contains(routeBtn)) {
      if (routeBtn.tagName === "A") event.preventDefault();
      navigate?.(routeBtn.dataset.workspaceRoute || routeBtn.getAttribute("href"));
    }
  }, { signal });

  setAccount();

  return Object.freeze({
    render,
    clear,
    receive,
    setAccount,
    snapshot: () => sanitizeHomeWidgets(savedRecord),
    getWorkspaceState: () => ({
      owner,
      editing,
      persistState,
      saved: sanitizeWorkspaceBento(savedConfig),
      draft: draftConfig ? sanitizeWorkspaceBento(draftConfig) : null,
      visibleOrder: visibleWorkspaceOrder(activeConfig()),
    }),
    hide: () => {
      dragSort.cancel();
      cancelActiveFlip();
    },
    dispose: () => {
      dragSort.dispose();
      cancelActiveFlip();
      abortController.abort();
    },
  });
}
