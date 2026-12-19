import { t } from './i18n.js?release=20261219-aeris-task62-fluid-navigation';
import { setControlFeedbackState } from "./motion.js?release=20261219-aeris-task62-fluid-navigation";

export const RELEASE_CHANNEL_LABELS = Object.freeze({ stable: 'Stable', beta: 'Beta', experimental: 'Experimental' });

/** Unknown, expired, malformed and other-account decisions are always OFF. */
export function parseFeatureSnapshot(value, accountId, now = Date.now()) {
  if (!accountId || value?.schema_version !== 1 || value.account_id !== accountId ||
      !Object.hasOwn(RELEASE_CHANNEL_LABELS, value.channel) || !Number.isSafeInteger(value.channel_revision) || value.channel_revision < 0 ||
      !value.flags || typeof value.flags !== 'object' || Array.isArray(value.flags) ||
      !Number.isFinite(value.max_age_seconds) || value.max_age_seconds <= 0 || value.max_age_seconds > 30) return null;
  const expires = Math.min(Date.parse(value.expires_at), now + value.max_age_seconds * 1000);
  if (!Number.isFinite(expires) || expires <= now || Object.keys(value.flags).length > 200) return null;
  const flags = Object.create(null);
  for (const [key, result] of Object.entries(value.flags)) {
    if (!/^[a-z][a-z0-9._-]{1,63}$/.test(key) || typeof result?.enabled !== 'boolean' ||
        !Number.isSafeInteger(result.revision) || result.revision < 1 || typeof result.reason !== 'string') return null;
    flags[key] = Object.freeze({ enabled: result.enabled, reason: result.reason, revision: result.revision });
  }
  return Object.freeze({ accountId, channel: value.channel, channelRevision: value.channel_revision,
    expiresAt: expires, flags: Object.freeze(flags) });
}

export function snapshotFeatureEnabled(snapshot, key, accountId, now = Date.now()) {
  return Boolean(snapshot && snapshot.accountId === accountId && snapshot.expiresAt > now &&
    Object.hasOwn(snapshot.flags, key) && snapshot.flags[key].enabled === true);
}

export function createFeatureController({ getAccount, apiGet, api, document = globalThis.document, onAvailable = () => {}, onChange = () => {} }) {
  let available = false, availabilityKnown = false, accountId = '', snapshot = null, sequence = 0, timer = null, renewalTimer = null, busy = false, status = '', saved = false, phase = 'pending', selectDirty = false;
  const node = id => document.getElementById(id);
  let activeRead = null;
  function nextSequence() {
    // Stop only a superseded read, including its pending transport retries.
    // Release-channel mutations are never cancelled here.
    activeRead?.abort();
    activeRead = null;
    return ++sequence;
  }
  const currentId = () => String(getAccount()?.id || '');
  document.addEventListener('aeris-language-change', () => render(undefined, null, true));
  function render(message, explicitTone = null, labelsOnly = false) {
    if (message !== undefined) { status = message; saved = explicitTone === 'success'; }
    node('releaseChannelSection')?.classList.toggle('hidden', !available || !accountId);
    node('releaseChannelSelect')?.toggleAttribute('disabled', busy || !snapshot);
    node('saveReleaseChannelBtn')?.toggleAttribute('disabled', busy || !snapshot);
    if (snapshot && node('releaseChannelSelect') && !selectDirty) node('releaseChannelSelect').value = snapshot.channel;
    const statusEl = node('releaseChannelStatus');
    if (statusEl) {
      statusEl.textContent = saved ? t('feedbackUI.saved') : status || (snapshot ? t('feedbackUI.channel',{a:RELEASE_CHANNEL_LABELS[snapshot.channel]}) : t('feedbackUI.loading'));
      if (statusEl.dataset) {
        const tone = explicitTone
          || (busy || phase === 'pending' && !snapshot ? 'pending'
            : phase === 'error' ? 'error'
              : saved ? 'success'
                : 'idle');
        statusEl.dataset.feedbackState = tone;
      }
    }
    node('experimentalFeatureBadge')?.classList.toggle('hidden', !snapshotFeatureEnabled(snapshot, 'aeris_experimental_badge', accountId));
    if (!labelsOnly) onChange();
  }
  function clear(message = '', next = 'pending') {
    snapshot = null; phase = next; clearTimeout(timer); clearTimeout(renewalTimer);
    timer = null; renewalTimer = null; render(message);
  }
  function scheduleExpiry() {
    clearTimeout(timer); clearTimeout(renewalTimer);
    const remaining = Math.max(0, snapshot.expiresAt - Date.now());
    // Renew before expiry without inventing authority beyond the server's TTL.
    // The separate expiry fence still closes features if renewal is late.
    renewalTimer = setTimeout(() => { renewalTimer = null; void refresh(); },
      Math.max(0, remaining - Math.min(10000, remaining / 2)));
    timer = setTimeout(() => { clear(); void refresh(); }, remaining);
  }
  async function refresh() {
    if (!available || !accountId) { clear('', availabilityKnown && !available ? 'disabled' : 'pending'); return; }
    if (busy) return;
    if (globalThis.navigator?.onLine === false) { clear(t('feedbackUI.offline'), 'error'); return; }
    const isStillValid = Boolean(snapshot && snapshot.accountId === accountId && snapshot.expiresAt > Date.now());
    if (document.hidden && !isStillValid) { render(); return; }
    const ticket = nextSequence(), owner = accountId;
    const controller = new AbortController();
    activeRead = controller;
    busy = false;
    // Clearing a still-valid decision aborts active Task26 requests through
    // onChange. Retain it only while a legitimate visible-page renewal runs.
    if (!snapshot || snapshot.accountId !== owner || snapshot.expiresAt <= Date.now()) clear();
    try {
      const response = await apiGet('/api/features', { controller });
      if (ticket !== sequence || owner !== currentId()) return;
      snapshot = parseFeatureSnapshot(response.snapshot, owner);
      if (!snapshot) throw new Error(t('feedbackUI.response'));
      phase = 'decided';
      render(''); scheduleExpiry();
    } catch (error) { if (ticket === sequence && owner === currentId()) clear(error.message || t('feedbackUI.failed'), 'error'); }
    finally { if (activeRead === controller) activeRead = null; }
  }
  function updateAccount() {
    const next = currentId(); if (next === accountId) return;
    accountId = next; nextSequence(); busy = false; selectDirty = false; clear(); onAvailable(available && Boolean(accountId));
    if (node('releaseChannelSelect')) node('releaseChannelSelect').value = 'stable';
    if (accountId) void refresh();
  }
  function setAvailable(enabled) {
    if (availabilityKnown && available === (enabled === true)) return;
    availabilityKnown = true; available = enabled === true; nextSequence(); busy = false; selectDirty = false; clear('', available ? 'pending' : 'disabled'); onAvailable(available && Boolean(accountId));
    if (available) void refresh();
  }
  node('releaseChannelSelect')?.addEventListener('change', () => {
    selectDirty = true;
    setControlFeedbackState(node('saveReleaseChannelBtn'), 'idle');
  });
  node('saveReleaseChannelBtn')?.addEventListener('click', async () => {
    if (busy || !snapshot) return;
    const owner = accountId, ticket = nextSequence(), channel = node('releaseChannelSelect').value;
    const expected_revision = snapshot.channelRevision;
    const saveBtn = node('saveReleaseChannelBtn');
    clearTimeout(timer); clearTimeout(renewalTimer);
    timer = null; renewalTimer = null;
    busy = true;
    phase = 'pending';
    setControlFeedbackState(saveBtn, 'pending');
    render(t('feedbackUI.saving'), 'pending');
    try {
      const response = await api('/api/release-channel', { channel, expected_revision });
      if (owner !== currentId() || ticket !== sequence) return;
      const nextSnapshot = parseFeatureSnapshot(response.snapshot, owner);
      if (!nextSnapshot) throw new Error(t('feedbackUI.invalid'));
      snapshot = nextSnapshot;
      phase = 'decided';
      selectDirty = false;
      setControlFeedbackState(saveBtn, 'success');
      render('', 'success');
      scheduleExpiry();
    } catch (error) {
      if (owner === currentId() && ticket === sequence) {
        phase = 'error';
        setControlFeedbackState(saveBtn, 'error');
        // Keep current valid snapshot & unsaved channel selection so user can retry immediately.
        if (snapshot && snapshot.expiresAt <= Date.now()) {
          clear(error.message || t('feedbackUI.retry'), 'error');
        } else {
          render(error.message || t('feedbackUI.retry'), 'error');
        }
      }
    } finally {
      if (ticket === sequence) {
        busy = false;
        if (saveBtn?.getAttribute?.('aria-busy') === 'true') setControlFeedbackState(saveBtn, 'idle');
        if (snapshot && snapshot.expiresAt > Date.now() && !timer) scheduleExpiry();
        render();
      }
    }
  });
  node('refreshReleaseChannelBtn')?.addEventListener('click', async () => {
    const refreshBtn = node('refreshReleaseChannelBtn');
    setControlFeedbackState(refreshBtn, 'pending');
    selectDirty = false;
    await refresh();
    setControlFeedbackState(refreshBtn, phase === 'error' ? 'error' : 'idle');
  });
  document.addEventListener('visibilitychange', () => {
    nextSequence(); busy = false; if (document.hidden) render(); else void refresh();
  });
  globalThis.addEventListener?.('offline', () => { nextSequence(); busy = false; clear(t('feedbackUI.offline'), 'error'); });
  globalThis.addEventListener?.('online', () => void refresh());
  return Object.freeze({ setAvailable, updateAccount, refresh,
    enabled: key => !document.hidden && snapshotFeatureEnabled(snapshot, key, currentId()), channel: () => snapshot?.channel || 'stable',
    decision: key => {
      const valid = snapshot && snapshot.accountId === currentId() && snapshot.expiresAt > Date.now();
      const flag = valid ? snapshot.flags[key] : null;
      return Object.freeze({ status: valid ? (flag?.enabled ? 'enabled' : 'disabled') : phase === 'error' ? 'error' : phase === 'disabled' ? 'disabled' : 'pending',
        reason: valid ? flag?.reason || 'unknown_flag' : status, revision: flag?.revision ?? null, expiresAt: valid ? snapshot.expiresAt : null });
    } });
}
