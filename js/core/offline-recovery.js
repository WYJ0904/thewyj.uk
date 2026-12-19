import { t } from "./i18n.js?release=20261219-aeris-commerce-integration";
import { classifyNetworkFailure } from "./api.js?release=20261219-aeris-commerce-integration";
import { createOfflineDraftStore, createOfflineOutbox, ALLOWED_OUTBOX_KINDS } from "./storage.js?release=20261219-aeris-commerce-integration";
import { $, escapeHtml, formatLocalDateTime } from "./ui.js?release=20261219-aeris-commerce-integration";

export function createOfflineRecovery(host) {
  const {
    pendingRoomKeys, localStorage, siteMessageSessionDismissed, siteMessagePendingDismissals,
    state, accountStorageId, renderSiteMessageSaveStatus, openModal, restoreTrialViewport, api,
    scheduleBackendRecovery,
  } = host;
  const OFFLINE_RECOVERY_BACKOFF_MIN_MS = 1000;
  let offlineRecoveryRenderTimer = null;
  let offlineSyncPillTimer = null;
  let offlineSyncRetryTimer = null;
  let offlineRecoveryFlushTimer = null;
  let offlineFlushInFlight = null;
  let offlineSyncTelemetryReporter = null;
  let lastOfflineSyncSuccessAt = 0;
  let snapshotRevision = 0;
  let feedbackSubmitAttemptKey = "";

  function offlineRecoveryOwner() {
    return state.session && state.account?.id ? String(state.account.id) : "";
  }

  function resetOfflineRecoveryRuntime() {
    window.clearTimeout(offlineRecoveryRenderTimer);
    offlineRecoveryRenderTimer = null;
    window.clearTimeout(offlineSyncPillTimer);
    offlineSyncPillTimer = null;
    window.clearTimeout(offlineSyncRetryTimer);
    offlineSyncRetryTimer = null;
    window.clearTimeout(offlineRecoveryFlushTimer);
    offlineRecoveryFlushTimer = null;
    feedbackSubmitAttemptKey = "";
    lastOfflineSyncSuccessAt = 0;
    ["feedbackTitleInput", "feedbackContent", "feedbackToolId", "feedbackErrorCode"].forEach((id) => {
      const el = $(id);
      if (el) el.value = "";
    });
    $("feedbackDraftBar")?.classList.add("hidden");
    scheduleOfflineRecoveryRender();
  }

  function scheduleOfflineRecoveryRender() {
    if (offlineRecoveryRenderTimer) return;
    offlineRecoveryRenderTimer = window.setTimeout(() => {
      offlineRecoveryRenderTimer = null;
      void renderOfflineRecoveryUI();
    }, 60);
  }

  const offlineDraftStore = createOfflineDraftStore({
    storage: localStorage,
    onChange: () => scheduleOfflineRecoveryRender(),
  });

  const offlineOutbox = createOfflineOutbox({
    indexedDB: typeof indexedDB !== "undefined" ? indexedDB : null,
    storage: localStorage,
    locks: typeof navigator !== "undefined" ? navigator.locks : null,
    onChange: () => scheduleOfflineRecoveryRender(),
  });

  async function registerOfflineBackgroundSync() {
    try {
      const reg = await navigator.serviceWorker?.ready;
      if (reg?.sync?.register) await reg.sync.register("aeris-offline-sync");
    } catch {}
  }

  function reportOfflineRecoveryTelemetry(errorCode, severity = "info", summary = "", meta = {}) {
    if (!offlineSyncTelemetryReporter) return;
    offlineSyncTelemetryReporter.report({
      domain: "frontend_runtime",
      stage: "offline_recovery",
      severity,
      error_code: errorCode,
      summary,
      meta: {
        component: "offline_outbox",
        online: navigator.onLine !== false && host.backendAvailable,
        ...meta,
      },
    });
  }

  function isNetworkOfflineOrDegraded() {
    return navigator.onLine === false || (Boolean(state.session) && !host.backendAvailable);
  }

  async function computeOfflineRecoverySnapshot() {
    const owner = offlineRecoveryOwner();
    const draftOwnerId = owner || "guest";
    const [queue, drafts] = await Promise.all([
      owner ? offlineOutbox.list(owner) : Promise.resolve([]),
      Promise.resolve(offlineDraftStore.list(draftOwnerId)),
    ]);
    const pending = queue.filter((item) => item.state === "queued" && !(item.attempts > 0));
    const retrying = queue.filter((item) => item.state === "queued" && item.attempts > 0);
    const syncing = queue.filter((item) => item.state === "syncing");
    const attention = queue.filter((item) => item.state === "failed");
    const synced = queue.filter((item) => item.state === "synced");
    return {
      owner,
      draftOwnerId,
      online: navigator.onLine !== false && host.backendAvailable,
      browserOffline: navigator.onLine === false,
      queue,
      drafts,
      pendingCount: pending.length,
      syncingCount: syncing.length,
      failedCount: retrying.length,
      attentionCount: attention.length,
      syncedCount: synced.length,
      draftCount: drafts.length,
    };
  }

  function offlineOpStatusLabel(item) {
    if (item.state === "syncing") return { text: t('recoveryUI.syncing'), tone: "info" };
    if (item.state === "failed") return { text: t('recoveryUI.attention'), tone: "error" };
    if (item.state === "queued" && Number(item.attempts || 0) > 0) return { text: t('recoveryUI.retry',{count:item.attempts}), tone: "warning" };
    if (item.state === "synced") return { text: t('recoveryUI.confirmed'), tone: "success" };
    return { text: isNetworkOfflineOrDegraded() ? t('recoveryUI.wait') : t('recoveryUI.pending'), tone: "warning" };
  }

  function offlineSpecializedModuleCards() {
    const financeSummary = host.financeController?.dashboardSummary?.() || {};
    const transferSummary = host.transferController?.dashboardSummary?.() || {};
    const learningStatus = !state.account
      ? t('recoveryUI.signedOut')
      : host.learningSyncStatus.label
        ? `${host.learningSyncStatus.label}${host.learningSyncStatus.pending > 0 ? ` (${host.learningSyncStatus.pending})` : ""}`
        : t('recoveryUI.ready');
    const wrongStatus = host.wrongReviewController?.status?.() || t('recoveryUI.review');
    const financeText = financeSummary.available
      ? (financeSummary.pending > 0 ? t('recoveryUI.ledgerPending',{count:financeSummary.pending}) : t('recoveryUI.ledger'))
      : t('recoveryUI.module');
    const transferText = transferSummary.active ? t('recoveryUI.transferring') : t('recoveryUI.resume');
    return [
      { name: t('recoveryUI.learning'), value: learningStatus },
      { name: t('recoveryUI.mistakes'), value: wrongStatus },
      { name: t('recoveryUI.finance'), value: financeText },
      { name: t('recoveryUI.transfer'), value: transferText },
    ];
  }

  async function renderOfflineRecoveryUI() {
    const revision = ++snapshotRevision;
    const snapshot = await computeOfflineRecoverySnapshot();
    if (snapshot.owner !== offlineRecoveryOwner() || revision !== snapshotRevision) return;
    const recentlySynced = lastOfflineSyncSuccessAt > 0 && (Date.now() - lastOfflineSyncSuccessAt) < 3500;
    if (!host.sessionRestorePending) host.onActivity?.(snapshot, recentlySynced);
    const pill = $("offlineSyncStatusPill");
    const pillLabel = $("offlineSyncStatusLabel");
    if (pill && pillLabel) {
      const activeOutstanding = snapshot.pendingCount + snapshot.syncingCount + snapshot.failedCount;
      let label = "";
      let tone = "info";
      if (snapshot.attentionCount > 0) {
        label = t('recoveryUI.actions',{count:snapshot.attentionCount});
        tone = "error";
      } else if (snapshot.syncingCount > 0) {
        label = t('recoveryUI.syncCount',{count:snapshot.syncingCount + snapshot.pendingCount});
        tone = "info";
      } else if (snapshot.browserOffline) {
        label = activeOutstanding > 0
          ? t('recoveryUI.offlinePending',{count:activeOutstanding})
          : snapshot.draftCount > 0
            ? t('recoveryUI.localCount',{count:snapshot.draftCount})
            : t('recoveryUI.local');
        tone = "warning";
      } else if (!snapshot.online && state.session) {
        label = activeOutstanding > 0 ? t('recoveryUI.restore',{count:activeOutstanding}) : t('recoveryUI.reconnecting');
        tone = "warning";
      } else if (activeOutstanding > 0) {
        label = t('recoveryUI.queued',{count:activeOutstanding});
        tone = "warning";
      } else if (recentlySynced) {
        label = t('recoveryUI.synced');
        tone = "success";
      } else if (snapshot.draftCount > 0 && state.session) {
        label = t('recoveryUI.draftCount',{count:snapshot.draftCount});
        tone = "info";
      }

      if (label) {
        window.clearTimeout(offlineSyncPillTimer);
        offlineSyncPillTimer = null;
        pill.hidden = false;
        pill.classList.remove("hidden");
        pill.dataset.syncTone = tone;
        pillLabel.textContent = label;
        const count = snapshot.draftCount;
        pill.dataset.compact = tone === "error" ? t("recoveryUI.short.attention")
          : snapshot.syncingCount ? t("recoveryUI.short.syncing")
          : snapshot.browserOffline ? t("recoveryUI.short.offline")
          : tone === "warning" ? t("recoveryUI.short.pending")
          : recentlySynced ? t("recoveryUI.short.saved")
          : t("recoveryUI.short.draft", {count:count > 99 ? "99+" : count});
        pill.title = label;
        pill.setAttribute("aria-label", t("nav.offline") + " · " + label);
      } else {
        if (!pill.hidden) {
          pill.hidden = true;
          pill.classList.add("hidden");
        }
      }
    }

    if (host.trialViewport && !host.backendRecoveryTimer && !host.backendRefreshPromise) {
      // The status pill can wrap the header. Let its ResizeObserver and the
      // browser's scroll anchoring settle before measuring the result again.
      const view = host.trialViewport;
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
        if (host.trialViewport === view) restoreTrialViewport();
      }));
    }
    const accBadge = $("accountOfflineQueueBadge");
    const accSummary = $("accountOfflineQueueSummary");
    const accRetryBtn = $("accountRetryOfflineQueueBtn");
    if (accBadge && accSummary) {
      const pendingTotal = snapshot.pendingCount + snapshot.syncingCount + snapshot.failedCount;
      if (snapshot.attentionCount > 0) {
        accBadge.textContent = t('recoveryUI.actions',{count:snapshot.attentionCount});
        accBadge.dataset.tone = "error";
      } else if (pendingTotal > 0) {
        accBadge.textContent = t('recoveryUI.outstanding',{count:pendingTotal});
        accBadge.dataset.tone = "warning";
      } else {
        accBadge.textContent = snapshot.draftCount > 0 ? t('recoveryUI.drafts',{count:snapshot.draftCount}) : t('recoveryUI.empty');
        accBadge.dataset.tone = "success";
      }
      accSummary.textContent = snapshot.attentionCount > 0
        ? t('recoveryUI.reviewNeeded',{attention:snapshot.attentionCount,pending:pendingTotal,drafts:snapshot.draftCount})
        : t('recoveryUI.summary',{pending:pendingTotal,drafts:snapshot.draftCount});
      if (accRetryBtn) {
        accRetryBtn.disabled = !snapshot.owner || (pendingTotal + snapshot.attentionCount === 0);
      }
    }

    const modal = $("offlineRecoveryModal");
    if (!modal || modal.classList.contains("hidden")) return;

    const netBadge = $("offlineRecoveryNetworkBadge");
    const subtitle = $("offlineRecoverySubtitle");
    if (netBadge) {
      if (snapshot.browserOffline) {
        netBadge.textContent = t('recoveryUI.offline');
        netBadge.dataset.tone = "warning";
      } else if (!snapshot.online && state.session) {
        netBadge.textContent = t('recoveryUI.unavailable');
        netBadge.dataset.tone = "warning";
      } else {
        netBadge.textContent = t('recoveryUI.online');
        netBadge.dataset.tone = "success";
      }
    }
    if (subtitle) {
      subtitle.textContent = snapshot.owner
        ? t('recoveryUI.explain')
        : t('recoveryUI.login');
    }

    const retryAllBtn = $("offlineSyncRetryAllBtn");
    const clearDoneBtn = $("offlineSyncClearDoneBtn");
    const actionableCount = snapshot.pendingCount + snapshot.failedCount + snapshot.attentionCount;
    if (retryAllBtn) retryAllBtn.disabled = !snapshot.owner || actionableCount === 0;
    if (clearDoneBtn) clearDoneBtn.disabled = !snapshot.owner || snapshot.syncedCount === 0;

    const outboxMeta = $("offlineOutboxCountMeta");
    if (outboxMeta) outboxMeta.textContent = t('recoveryUI.records',{count:snapshot.queue.length});

    const outboxList = $("offlineOutboxList");
    if (outboxList) {
      if (!snapshot.queue.length) {
        outboxList.innerHTML = `<p class="dashboard-empty">${escapeHtml(t('recoveryUI.noQueue'))}</p>`;
      } else {
        outboxList.innerHTML = snapshot.queue.slice().reverse().map((item) => {
          const meta = offlineOpStatusLabel(item);
          const title = item.label || ALLOWED_OUTBOX_KINDS[item.kind]?.label || item.kind;
          const canRetry = item.state === "failed" || item.state === "queued";
          const canDiscard = item.state !== "syncing";
          return `<article class="offline-op-row" data-offline-op-id="${escapeHtml(item.op_id)}">
          <div class="offline-op-main">
            <div class="offline-op-title-row">
              <strong>${escapeHtml(title)}</strong>
              <span class="offline-state-pill" data-tone="${escapeHtml(meta.tone)}">${escapeHtml(meta.text)}</span>
            </div>
            <p class="offline-op-meta">${escapeHtml(t('recoveryUI.updated'))}${escapeHtml(formatLocalDateTime(new Date(item.updated_at).toISOString()))}${item.state === "synced" && item.synced_at ? t('recoveryUI.cloud') : ""}</p>
            ${item.last_error_message ? `<p class="offline-op-error">${escapeHtml(item.last_error_message)}</p>` : ""}
          </div>
          <div class="offline-op-actions">
            ${canRetry ? `<button class="button-secondary" type="button" data-offline-retry="${escapeHtml(item.op_id)}">${escapeHtml(t('common.retry'))}</button>` : ""}
            ${canDiscard ? `<button class="button-ghost" type="button" data-offline-discard="${escapeHtml(item.op_id)}">${item.state === "synced" ? t('clip.remove') : t('recoveryUI.discard')}</button>` : ""}
          </div>
        </article>`;
        }).join("");
      }
    }

    const moduleGrid = $("offlineModuleGrid");
    if (moduleGrid) {
      moduleGrid.innerHTML = offlineSpecializedModuleCards().map((card) =>
        `<div class="offline-module-card"><dt>${escapeHtml(card.name)}</dt><dd>${escapeHtml(card.value)}</dd></div>`,
      ).join("");
    }

    const draftsList = $("offlineDraftsList");
    if (draftsList) {
      if (!snapshot.drafts.length) {
        draftsList.innerHTML = `<p class="dashboard-empty">${escapeHtml(t('recoveryUI.noDrafts'))}</p>`;
      } else {
        draftsList.innerHTML = snapshot.drafts.map((draft) => `<article class="offline-op-row" data-offline-draft-id="${escapeHtml(draft.id)}">
        <div class="offline-op-main">
          <div class="offline-op-title-row">
            <strong>${escapeHtml(draft.label || draft.kind || t('recoveryUI.draft'))}</strong>
            <span class="offline-state-pill" data-tone="warning">${escapeHtml(t('recoveryUI.notSent'))}</span>
          </div>
          <p class="offline-op-meta">${escapeHtml(t('recoveryUI.saved'))}${escapeHtml(formatLocalDateTime(new Date(draft.updated_at).toISOString()))}</p>
        </div>
        <div class="offline-op-actions">
          ${draft.kind === "temporary_room" && typeof draft.data?.message === "string" ?
              `<button class="button-ghost" type="button" data-copy-old-room-draft="${escapeHtml(draft.id)}">${escapeHtml(t('recoveryUI.copy'))}</button>` : ""}
          <button class="button-ghost" type="button" data-offline-draft-discard="${escapeHtml(draft.id)}">${escapeHtml(t('recoveryUI.clearDraft'))}</button>
        </div>
      </article>`).join("");
      }
    }
  }

  let roomRecoveryBusy = false;
  let roomRetryTimer;
  async function flushPendingRooms() {
    if (roomRecoveryBusy || !navigator.onLine || document.hidden || host.sessionRestorePending || !window.indexedDB) return;
    const account = accountStorageId();
    const session = state.session;
    if (Boolean(session) !== Boolean(state.account?.id)) return;
    const current = () => session === state.session && account === accountStorageId() && !host.sessionRestorePending;
    roomRecoveryBusy = true;
    window.clearTimeout(roomRetryTimer);
    try {
      const keys = await pendingRoomKeys(account);
      if (!keys.length || !current()) return;
      const { resumeRoomQueue } = await host.loadRoomClient();
      const retry = await resumeRoomQueue(keys, session ? host.accountApi : host.publicApi, current);
      if (retry && current()) roomRetryTimer = window.setTimeout(flushPendingRooms, 60000);
    } catch {
      console.warn("房间待发队列暂不可用");
    } finally {
      roomRecoveryBusy = false;
    }
  }

  async function flushOfflineRecovery({ force = false, reason = "auto" } = {}) {
    void flushPendingRooms();
    const ownerId = offlineRecoveryOwner();
    if (!ownerId) {
      scheduleOfflineRecoveryRender();
      return null;
    }
    if (!force && isNetworkOfflineOrDegraded()) {
      scheduleOfflineRecoveryRender();
      return null;
    }
    if (offlineFlushInFlight) return offlineFlushInFlight;
    void host.dashboardView?.recoverPreferences?.(ownerId);

    const flushTask = (async () => {
      window.clearTimeout(offlineSyncRetryTimer);
      offlineSyncRetryTimer = null;
      const summary = await offlineOutbox.flush(ownerId, {
        force,
        isActiveOwner: () => offlineRecoveryOwner() === ownerId,
        execute: (path, payload, options) => {
          if (offlineRecoveryOwner() !== ownerId) {
            const err = new Error(t('recoveryUI.switched'));
            err.code = "account_changed";
            throw err;
          }
          return api(path, payload, options);
        },
        classifyError: (error) => classifyNetworkFailure(error, error?.status, error?.data || { code: error?.code }),
        onItemSynced: async (item, result) => {
          if (item.kind === "message_receipt") {
            const msgId = item.payload?.message_id;
            if (msgId) {
              siteMessagePendingDismissals.delete(msgId);
              siteMessageSessionDismissed.add(msgId);
              renderSiteMessageSaveStatus();
            }
          } else if (item.kind === "notification_read") {
            host.task27Ui?.onOutboxSynced?.(item, result);
          } else if (item.kind === "tool_config_save") {
            window.WYJWorkflows?.onOutboxSynced?.(item, result);
            host.toolbox?.onOutboxSynced?.(item, result);
          } else if (["tool_config_delete", "tool_favorite", "tool_recent", "tool_history_clear"].includes(item.kind)) {
            host.toolbox?.onOutboxSynced?.(item, result);
          } else if (item.kind === "feedback_submit" || item.kind === "feedback_vote") {
            const modal = $("feedbackModal");
            if (modal && !modal.classList.contains("hidden")) {
              void Promise.allSettled([host.loadMyFeedback(), host.loadFeatureVoting()]);
            }
          } else if (item.kind === "clipboard_send" || item.kind === "clipboard_receipt") {
            host.clipboardController?.onOutboxSynced?.(item, result);
            host.dashboardView?.refreshClipboard();
          }
        },
      });

      if (summary.haltedReason === "auth_invalid" && offlineRecoveryOwner() === ownerId) {
        scheduleBackendRecovery(0);
      }
      if (summary.synced > 0 && summary.pending === 0 && summary.failed === 0 && offlineRecoveryOwner() === ownerId) {
        lastOfflineSyncSuccessAt = Date.now();
        window.setTimeout(() => scheduleOfflineRecoveryRender(), 3600);
      }
      if (summary.nextRetryMs > 0 && !isNetworkOfflineOrDegraded() && offlineRecoveryOwner() === ownerId) {
        const waitMs = Math.max(OFFLINE_RECOVERY_BACKOFF_MIN_MS, summary.nextRetryMs);
        offlineSyncRetryTimer = window.setTimeout(() => {
          offlineSyncRetryTimer = null;
          void flushOfflineRecovery({ reason: "backoff_retry" });
        }, waitMs);
      }
      if (summary.synced > 0 || summary.failed > 0 || summary.deferred > 0) {
        if (summary.failed > 0 && navigator.onLine !== false && offlineRecoveryOwner() === ownerId) {
          const failedRows = (await offlineOutbox.list(ownerId)).filter((item) => item.state === "failed");
          const firstFailed = failedRows[0];
          if (firstFailed) {
            void api("/api/notifications/sync-event", {
              status: "failed",
              ref_key: String(firstFailed.ref_key || firstFailed.kind || "outbox").slice(0, 80),
              label: String(firstFailed.label || ALLOWED_OUTBOX_KINDS[firstFailed.kind]?.label || t('recoveryUI.operation')).slice(0, 80),
              error_code: String(firstFailed.last_error_code || "").slice(0, 64),
            }).catch(() => {});
          }
        }
        reportOfflineRecoveryTelemetry(
          summary.haltedReason && summary.haltedReason !== "ok" ? `outbox_${summary.haltedReason}` : "outbox_flushed",
          summary.failed > 0 ? "warn" : "info",
          `offline_outbox:${reason}:synced=${summary.synced},pending=${summary.pending},failed=${summary.failed}`,
          {
            sync_state: summary.failed > 0 ? "failed" : summary.pending > 0 ? "pending" : "synced",
            queue_depth: summary.pending + summary.failed,
            backlog_count: summary.pending,
            retry_count: summary.deferred,
          },
        );
      }
      scheduleOfflineRecoveryRender();
      return summary;
    })();

    offlineFlushInFlight = flushTask;
    try {
      return await flushTask;
    } finally {
      if (offlineFlushInFlight === flushTask) offlineFlushInFlight = null;
    }
  }

  function scheduleOfflineRecoveryFlush(delayMs = 150, reason = "scheduled") {
    if (offlineRecoveryFlushTimer) window.clearTimeout(offlineRecoveryFlushTimer);
    offlineRecoveryFlushTimer = window.setTimeout(() => {
      offlineRecoveryFlushTimer = null;
      void flushOfflineRecovery({ reason });
    }, Math.max(0, Number(delayMs) || 0));
  }

  function openOfflineRecoveryModal() {
    openModal("offlineRecoveryModal");
    void renderOfflineRecoveryUI();
  }

  return {
    offlineRecoveryOwner, resetOfflineRecoveryRuntime, scheduleOfflineRecoveryRender,
    offlineDraftStore, offlineOutbox, registerOfflineBackgroundSync, renderOfflineRecoveryUI,
    flushPendingRooms, flushOfflineRecovery, scheduleOfflineRecoveryFlush,
    openOfflineRecoveryModal,
    get offlineSyncTelemetryReporter() { return offlineSyncTelemetryReporter; },
    set offlineSyncTelemetryReporter(value) { offlineSyncTelemetryReporter = value; },
    get feedbackSubmitAttemptKey() { return feedbackSubmitAttemptKey; },
    set feedbackSubmitAttemptKey(value) { feedbackSubmitAttemptKey = value; },
  };
}
