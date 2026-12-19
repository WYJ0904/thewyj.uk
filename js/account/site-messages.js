import { t } from "../core/i18n.js?release=20261219-aeris-task52-motion";
import { randomId } from "../core/capabilities.js?release=20261219-aeris-task52-motion";
import { isTransientNetworkError } from "../core/api.js?release=20261219-aeris-task52-motion";
import { $, formatLocalDateTime } from "../core/ui.js?release=20261219-aeris-task52-motion";
import { syncSystemNoticeLayout } from "../core/design-system.js?release=20261219-aeris-task52-motion";
import { setControlFeedbackState } from "../core/motion.js?release=20261219-aeris-task52-motion";

export function createSiteMessages(host) {
  const {
    state, setInlineFeedback, activeBlockingModals, openModal, closeModal, showAchievementToast,
    api, apiGet,
  } = host;
  let pendingSiteMessages = [];
  let activeSiteMessage = null;
  let siteMessageLoadPromise = null;
  let siteMessageLastPollAt = 0;
  const siteMessageSessionDismissed = new Set();
  const siteMessagePendingDismissals = new Map();
  const siteMessageOwner = () => `${state.session || ''}:${state.account?.id || ''}`;
  let siteMessageQueueOwner = '';

  function resetSiteMessageQueue() {
    siteMessageQueueOwner = siteMessageOwner();
    pendingSiteMessages = [];
    activeSiteMessage = null;
    siteMessageSessionDismissed.clear();
    siteMessagePendingDismissals.clear();
    renderSiteMessageSaveStatus();
    siteMessageLoadPromise = null;
    siteMessageLastPollAt = 0;
    closeModal("siteMessageModal", true);
  }

  function showNextSiteMessage() {
    if (activeSiteMessage || !state.session || !state.account) return;
    if (document.body.classList.contains("auth-transition-active")) return;
    // A background broadcast must not interrupt an existing dialog or its proof.
    if (activeBlockingModals(document).some((layer) => layer.id !== "siteMessageModal")) return;
    const next = pendingSiteMessages.find((message) => !siteMessageSessionDismissed.has(message.id));
    pendingSiteMessages = pendingSiteMessages.filter((message) => message.id !== next?.id);
    if (!next) return;
    activeSiteMessage = next;
    displaySiteMessage(next);
    $("siteMessageError").textContent = "";
    openModal("siteMessageModal");
  }

  function displaySiteMessage(next) {
    const advice = next.id === 'task27-mfa-advice-v1' && next.purpose === 'mfa_advice';
    if (advice) {
      $("siteMessageTitle").textContent = t('recoveryUI.mfaTitle');
      $("siteMessageBody").textContent = t('recoveryUI.mfaBody');
    } else {
      $("siteMessageTitle").textContent = next.title || t('recoveryUI.message');
      $("siteMessageBody").textContent = next.body || "";
    }
    $("siteMessageType").textContent = host.siteMessageTypeLabel(next.type);
    $("siteMessageType").dataset.messageType = next.type || "normal";
    $("siteMessageMeta").textContent = [
      formatLocalDateTime(next.created_at, ""),
      next.expires_at ? t('recoveryUI.expires',{time:formatLocalDateTime(next.expires_at)}) : "",
      next.requires_confirmation ? t('recoveryUI.ack') : next.purpose === 'mfa_advice' ? t('recoveryUI.advice') : t('recoveryUI.once'),
    ].filter(Boolean).join(" · ");
    $("siteMessageAcknowledgeBtn").classList.toggle("hidden", !next.requires_confirmation);
    $('siteMessageCloseBtn').textContent = next.requires_confirmation ? t('recoveryUI.later') : t('common.close');
  }

  async function loadPendingSiteMessages(options = {}) {
    if (!state.session || !state.account) return;
    const now = Date.now();
    if (!options.force && now - siteMessageLastPollAt < 30_000) return;
    if (siteMessageLoadPromise) return await siteMessageLoadPromise;
    siteMessageLastPollAt = now;
    const owner = siteMessageOwner();
    const request = apiGet("/api/messages/pending")
      .then((data) => {
        if (owner !== siteMessageOwner()) return;
        const existing = new Set([activeSiteMessage?.id, ...pendingSiteMessages.map((message) => message.id)]);
        for (const message of data.messages || []) {
          if (!message?.id || existing.has(message.id) || siteMessageSessionDismissed.has(message.id)) continue;
          pendingSiteMessages.push(message);
          existing.add(message.id);
        }
        showNextSiteMessage();
      })
      .catch(() => undefined)
      .finally(() => { if (siteMessageLoadPromise === request) siteMessageLoadPromise = null; });
    siteMessageLoadPromise = request;
    return await request;
  }

  function schedulePendingSiteMessages() {
    if (!state.session || !state.account) return;
    window.setTimeout(() => { void loadPendingSiteMessages(); }, 0);
  }

  function renderSiteMessageSaveStatus() {
    const notice = $('siteMessageSaveStatus');
    if (!notice) return;
    const values = [...siteMessagePendingDismissals.values()];
    const failures = values.filter(item => item.status === 'failed');
    const queued = values.filter(item => item.status === 'queued');
    const saving = values.some(item => item.status === 'saving');
    notice.classList.toggle('hidden', !siteMessagePendingDismissals.size);
    if (notice.dataset) {
      notice.dataset.feedbackState = failures.length ? 'error' : (saving || queued.length) ? 'pending' : 'idle';
    }
    $('siteMessageSaveText').textContent = failures.length
      ? t('recoveryUI.failedDismiss',{count:failures.length,error:failures[0].error})
      : queued.length
        ? t('recoveryUI.pendingDismiss',{count:queued.length})
        : t('recoveryUI.saving');
    const retryBtn = $('siteMessageRetryBtn');
    retryBtn.classList.toggle('hidden', !failures.length && !queued.length);
    retryBtn.disabled = saving;
    setControlFeedbackState(retryBtn, saving ? 'pending' : failures.length ? 'error' : 'idle');
    syncSystemNoticeLayout(document);
  }

  async function saveSiteMessageDismissal(messageId, owner = siteMessageOwner()) {
    if (owner !== siteMessageOwner() || siteMessagePendingDismissals.get(messageId)?.status === 'saving') return;
    siteMessagePendingDismissals.set(messageId, { status: 'saving' });
    renderSiteMessageSaveStatus();
    const payload = { message_id: messageId, action: 'dismiss' };
    const opId = randomId();
    if (navigator.onLine === false && owner) {
      await host.offlineOutbox.enqueue({
        ownerId: owner,
        kind: 'message_receipt',
        payload,
        label: t('recoveryUI.syncRead'),
        refKey: `msg_receipt:${messageId}`,
        opId,
      });
      siteMessagePendingDismissals.set(messageId, { status: 'queued' });
      renderSiteMessageSaveStatus();
      void host.registerOfflineBackgroundSync();
      return;
    }
    try {
      await api('/api/messages/receipt', payload, { headers: { 'X-Idempotency-Key': opId } });
      if (owner !== siteMessageOwner()) return;
      siteMessagePendingDismissals.delete(messageId);
    } catch (error) {
      if (owner !== siteMessageOwner()) return;
      if (owner && isTransientNetworkError(error)) {
        await host.offlineOutbox.enqueue({
          ownerId: owner,
          kind: 'message_receipt',
          payload,
          label: t('recoveryUI.syncRead'),
          refKey: `msg_receipt:${messageId}`,
          opId,
        });
        siteMessagePendingDismissals.set(messageId, { status: 'queued' });
        void host.registerOfflineBackgroundSync();
      } else {
        siteMessagePendingDismissals.set(messageId, { status: 'failed', error: error.message });
      }
    }
    if (owner === siteMessageOwner()) renderSiteMessageSaveStatus();
  }

  async function retrySiteMessageDismissals() {
    const owner = siteMessageOwner();
    for (const [id, item] of [...siteMessagePendingDismissals]) {
      if (owner !== siteMessageOwner()) return;
      if (item.status === 'failed' || item.status === 'queued') await saveSiteMessageDismissal(id, owner);
    }
  }

  async function dismissActiveSiteMessage() {
    const message = activeSiteMessage;
    if (!message) return;
    const owner = siteMessageOwner();
    $("siteMessageError").textContent = "";
    siteMessageSessionDismissed.add(message.id);
    activeSiteMessage = null;
    closeModal("siteMessageModal", true);
    window.setTimeout(showNextSiteMessage, 0);
    await saveSiteMessageDismissal(message.id, owner);
  }

  async function acknowledgeActiveSiteMessage() {
    const message = activeSiteMessage;
    if (!message) return;
    const owner = siteMessageOwner();
    const button = $("siteMessageAcknowledgeBtn");
    button.disabled = true;
    setControlFeedbackState(button, "pending");
    setInlineFeedback("siteMessageError", "idle", "");
    const payload = { message_id: message.id, action: "acknowledge" };
    const opId = randomId();
    if (navigator.onLine === false && owner) {
      await host.offlineOutbox.enqueue({
        ownerId: owner,
        kind: "message_receipt",
        payload,
        label: t('recoveryUI.confirm',{title:String(message.title||'').slice(0,24)||message.id}),
        refKey: `msg_receipt:${message.id}`,
        opId,
      });
      siteMessageSessionDismissed.add(message.id);
      setControlFeedbackState(button, "idle");
      if (activeSiteMessage === message) {
        activeSiteMessage = null;
        closeModal("siteMessageModal", true);
      }
      showAchievementToast(t('recoveryUI.offlineAck'), { tone: "info" });
      void host.registerOfflineBackgroundSync();
      window.setTimeout(showNextSiteMessage, 0);
      button.disabled = false;
      return;
    }
    try {
      await api("/api/messages/receipt", payload, { headers: { "X-Idempotency-Key": opId } });
      if (owner !== siteMessageOwner()) return;
      siteMessageSessionDismissed.add(message.id);
      setControlFeedbackState(button, "success");
      if (activeSiteMessage === message) {
        activeSiteMessage = null;
        closeModal("siteMessageModal", true);
      }
      window.setTimeout(showNextSiteMessage, 0);
    } catch (error) {
      if (owner === siteMessageOwner() && owner && isTransientNetworkError(error)) {
        await host.offlineOutbox.enqueue({
          ownerId: owner,
          kind: "message_receipt",
          payload,
          label: t('recoveryUI.confirm',{title:String(message.title||'').slice(0,24)||message.id}),
          refKey: `msg_receipt:${message.id}`,
          opId,
        });
        siteMessageSessionDismissed.add(message.id);
        setControlFeedbackState(button, "idle");
        if (activeSiteMessage === message) {
          activeSiteMessage = null;
          closeModal("siteMessageModal", true);
        }
        showAchievementToast(t('recoveryUI.pendingAck'), { tone: "info" });
        void host.registerOfflineBackgroundSync();
        window.setTimeout(showNextSiteMessage, 0);
      } else if (owner === siteMessageOwner() && activeSiteMessage === message) {
        const cancelled = error?.code === 'security_prompt_cancelled';
        setControlFeedbackState(button, cancelled ? "idle" : "error");
        setInlineFeedback("siteMessageError", cancelled ? "info" : "error", cancelled ? t('recoveryUI.cancel') : t('recoveryUI.failedAck',{error:error.message}));
      }
    } finally {
      button.disabled = false;
      if (button.getAttribute("aria-busy") === "true") setControlFeedbackState(button, "idle");
    }
  }

  return {
    siteMessageSessionDismissed, siteMessagePendingDismissals, siteMessageOwner,
    resetSiteMessageQueue, showNextSiteMessage, displaySiteMessage, loadPendingSiteMessages,
    schedulePendingSiteMessages, renderSiteMessageSaveStatus, retrySiteMessageDismissals,
    dismissActiveSiteMessage, acknowledgeActiveSiteMessage,
    get pendingSiteMessages() { return pendingSiteMessages; },
    set pendingSiteMessages(value) { pendingSiteMessages = value; },
    get activeSiteMessage() { return activeSiteMessage; },
    set activeSiteMessage(value) { activeSiteMessage = value; },
    get siteMessageQueueOwner() { return siteMessageQueueOwner; },
  };
}
