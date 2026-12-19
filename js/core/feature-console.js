import { translate, formatNumber } from './locale.js?release=20261219-aeris-task62-fluid-navigation';
export const flagCopy = {
  'blocked': ["紧急关闭拦截","Blocked by emergency shutoff","緊急停止によりブロック"],
  'off': ["全局开关已关闭","Globally disabled","全体で無効"],
  'channel': ["当前通道未开放","Unavailable in this channel","このチャンネルでは利用不可"],
  'override': ["命中用户强制覆盖","User override applied","ユーザー別の上書きを適用"],
  'bucket': ["按放量比例分桶评估","Evaluated by rollout percentage","段階公開率による判定"],
  'active': ["紧急关闭 · 已生效","Emergency shutoff · Active","緊急停止・適用中"],
  'pending': ["紧急关闭 · 未保存","Emergency shutoff · Unsaved","緊急停止・未保存"],
  'unchanged': ["紧急关闭生效中 · 待保存","Emergency shutoff active · Unsaved change","緊急停止中・変更は未保存"],
  'draft': ["新建草稿","New draft","新規下書き"],
  'onDraft': ["全局 ON · 未保存","Global ON · Unsaved","全体オン・未保存"],
  'on': ["全局 ON","Global ON","全体オン"],
  'offDraft': ["全局 OFF · 未保存","Global OFF · Unsaved","全体オフ・未保存"],
  'disabled': ["全局 OFF","Global OFF","全体オフ"],
  'rollout': ["放量 {rate}","Rollout {rate}","公開率 {rate}"],
  'none': ["未允许任何通道","No channels allowed","許可されたチャンネルなし"],
  'warning': ["紧急关闭已在服务端生效：当前已强制关闭此功能，优先于放量与用户覆盖。","Emergency shutoff is active on the server. It disables this feature regardless of rollout or user overrides.","サーバーで緊急停止が有効です。段階公開やユーザー別の設定にかかわらず、この機能は強制停止中です。"],
  'enabling': ["紧急关闭已勾选（未保存）：保存生效前尚不会阻断请求；保存后将立即覆盖放量与用户覆盖，强制关闭此功能。","Emergency shutoff selected but unsaved. Requests are not blocked yet. Saving immediately disables this feature regardless of rollout and user overrides.","緊急停止を選択しましたが未保存です。保存前はリクエストをブロックしません。保存すると段階公開やユーザー別の設定に優先して、直ちに強制停止します。"],
  'clearing': ["服务端紧急关闭仍在生效（本地已取消勾选，尚未保存）：在保存生效前，此功能仍处于强制关闭状态。","Server shutoff remains active. You cleared the checkbox locally, but the feature stays disabled until the change is saved.","サーバーの緊急停止は有効なままです。チェックを外しても、保存が完了するまでこの機能は強制停止中です。"],
  'visible': ["{shown} / {count} 项","{shown} of {count}","{count}件中{shown}件"],
  'total': ["共 {count} 项","Total: {count}","全{count}件"],
  'noMatch': ["没有匹配的功能标识","No matching feature keys","一致する機能キーがありません"],
  'empty': ["暂无功能开关","No feature flags","機能フラグはありません"],
  'kill': ["紧急关闭","Emergency shutoff","緊急停止"],
  'loading': ["正在读取最新配置…","Loading current settings…","最新の設定を読み込み中…"],
  'noChanges': ["暂无修改记录","No changes","変更履歴はありません"],
  'target': ["对象 {id}","Target {id}","対象 {id}"],
  'actor': ["操作者 {id}","By {id}","操作したユーザー {id}"],
  'kept': ["已刷新服务端配置（保留了当前未保存编辑）","Server settings refreshed. Unsaved edits preserved.","サーバー設定を更新しました。未保存の編集内容は保持されています"],
  'updated': ["已读取最新配置","Latest settings loaded","最新の設定を読み込みました"],
  'error': ["刷新失败：{error}","Refresh failed: {error}","更新できませんでした：{error}"],
  'retry': ["请稍后重试","Try again later.","しばらくしてからお試しください"],
  'waiting': ["待读取","Not loaded","未取得"],
  'saving': ["正在保存配置…","Saving settings…","設定を保存中…"],
  'saved': ["设置已保存","Settings saved","設定を保存しました"],
  'cancel': ["已取消身份验证，未保存任何更改（当前表单与警示保持不变）。","Verification cancelled. Nothing saved. The form and warnings are unchanged.","本人確認をキャンセルしました。変更は保存されていません。フォームと警告はそのままです。"],
  'retained': ["{error}（服务端配置未改变，已保留你的修改，可重试）","{error} Server settings are unchanged. Your edits were retained. Try again.","{error} サーバーの設定は変わっていません。編集内容は保持されています。再試行できます。"],
  'failed': ["保存失败","Save failed","保存に失敗しました"],
  'reading': ["正在读取…","Loading…","読み込み中…"],
  'algorithm': ["算法 {version}","Algorithm {version}","アルゴリズム {version}"],
  'progress': ["待恢复进度 {count}","Recovery pending: {count}","復元待ちの進捗 {count}"],
  'score': ["掌握度 {min}–{max}: {count}","Mastery {min}–{max}: {count}","習得度 {min}～{max}：{count}"],
};
const ui = (id, params) => translate(flagCopy, id.slice(5), params);
import { setControlFeedbackState } from './motion.js?release=20261219-aeris-task62-fluid-navigation';

export function createFeatureConsole({ api, apiGet, getAccount, refreshFeatures, document = globalThis.document }) {
  const node = id => document.getElementById(id);
  let available = false, flags = [], generation = 0, loading = false, accountId = '', directoryQuery = '';
  const isAdmin = () => Boolean(getAccount()?.is_admin || getAccount()?.is_super_admin);
  const ownerId = () => String(getAccount()?.id || '');
  const current = () => flags.find(flag => flag.flag_key === node('featureFlagSelect')?.value);
  const evalReasonLabels = Object.freeze({
    get kill_switch(){ return ui('flag.blocked'); },
    get global_off(){ return ui('flag.off'); },
    get channel_excluded(){ return ui('flag.channel'); },
    get user_override(){ return ui('flag.override'); },
    get percentage_rollout(){ return ui('flag.bucket'); },
  });
  const message = (text, tone = 'idle') => {
    const el = node('featureConsoleStatus');
    if (!el) return;
    el.textContent = text;
    if (el.dataset) el.dataset.feedbackState = text ? tone : 'idle';
  };
  function syncRolloutRange(value) {
    const rangeEl = node('featureFlagPercentageRange');
    if (!rangeEl) return;
    const numeric = Number(value);
    if (Number.isFinite(numeric)) rangeEl.value = String(Math.max(0, Math.min(100, numeric)));
  }
  function persistedForForm() {
    const key = node('featureFlagKey')?.value?.trim();
    const rev = Number(node('featureFlagForm')?.dataset?.revision || 0);
    if (!key || rev <= 0) return null;
    return flags.find(flag => flag.flag_key === key) || null;
  }
  function isDraftDirty(persisted) {
    const key = node('featureFlagKey')?.value?.trim() || '';
    const desc = node('featureFlagDescription')?.value || '';
    const enabled = Boolean(node('featureFlagEnabled')?.checked);
    const killSwitch = Boolean(node('featureFlagKillSwitch')?.checked);
    const pct = Number(node('featureFlagPercentage')?.value ?? 100);
    const channels = ['stable', 'beta', 'experimental'].filter(ch => node(`featureChannel_${ch}`)?.checked);
    if (!persisted) {
      return Boolean(key || desc || enabled || killSwitch || pct !== 100 || channels.join(',') !== 'experimental');
    }
    const serverChannels = ['stable', 'beta', 'experimental'].filter(ch => (persisted.channels || ['experimental']).includes(ch));
    return desc !== (persisted.description || '')
      || enabled !== (persisted.enabled === true)
      || killSwitch !== (persisted.kill_switch === true)
      || pct !== Number(persisted.rollout_percentage ?? 100)
      || channels.join(',') !== serverChannels.join(',');
  }
  function syncCapsules() {
    const stateEl = node('featureFlagStateCapsule');
    const rolloutEl = node('featureFlagRolloutCapsule');
    const channelsEl = node('featureFlagChannelCapsules');
    const revEl = node('featureFlagRevisionCapsule');
    const warnEl = node('featureFlagKillWarning');
    const dirtyEl = node('featureFlagDirtyBanner');
    const key = node('featureFlagKey')?.value?.trim();
    const enabled = Boolean(node('featureFlagEnabled')?.checked);
    const killSwitch = Boolean(node('featureFlagKillSwitch')?.checked);
    const rev = Number(node('featureFlagForm')?.dataset?.revision || 0);
    const persisted = persistedForForm();
    const serverKillActive = persisted?.kill_switch === true;
    const dirty = isDraftDirty(persisted);
    const pct = node('featureFlagPercentage')?.value ?? '100';
    syncRolloutRange(pct);
    const channels = ['stable', 'beta', 'experimental']
      .filter(ch => node(`featureChannel_${ch}`)?.checked)
      .map(ch => ch[0].toUpperCase() + ch.slice(1));
    if (dirtyEl) dirtyEl.classList.toggle('hidden', !dirty);
    if (stateEl) {
      if (killSwitch) {
        stateEl.textContent = serverKillActive ? ui('flag.active') : ui('flag.pending');
        stateEl.dataset.state = 'kill';
      } else if (serverKillActive) {
        stateEl.textContent = ui('flag.unchanged');
        stateEl.dataset.state = 'kill';
      } else if (!key && rev === 0) {
        stateEl.textContent = ui('flag.draft');
        stateEl.dataset.state = 'new';
      } else if (enabled) {
        stateEl.textContent = dirty ? ui('flag.onDraft') : ui('flag.on');
        stateEl.dataset.state = 'on';
      } else {
        stateEl.textContent = dirty ? ui('flag.offDraft') : ui('flag.disabled');
        stateEl.dataset.state = 'off';
      }
      if (stateEl.dataset) stateEl.dataset.dirty = dirty ? 'true' : 'false';
    }
    if (rolloutEl) rolloutEl.textContent = ui('flag.rollout',{rate:formatNumber(Number(pct)/100,{style:'percent',maximumFractionDigits:2})});
    if (channelsEl) channelsEl.textContent = channels.length ? channels.join(' · ') : ui('flag.none');
    if (revEl) revEl.textContent = `v${rev}`;
    const formEl = node('featureFlagForm');
    if (formEl) {
      formEl.dataset.killActive = killSwitch ? 'true' : 'false';
      formEl.dataset.serverKillActive = serverKillActive ? 'true' : 'false';
      formEl.dataset.dirty = dirty ? 'true' : 'false';
    }
    if (warnEl) {
      const showWarn = killSwitch || serverKillActive;
      warnEl.classList.toggle('hidden', !showWarn);
      if (showWarn && warnEl.dataset) {
        if (serverKillActive && killSwitch) {
          warnEl.dataset.killMode = 'active';
          warnEl.textContent = ui('flag.warning');
        } else if (!serverKillActive && killSwitch) {
          warnEl.dataset.killMode = 'pending-enable';
          warnEl.textContent = ui('flag.enabling');
        } else {
          warnEl.dataset.killMode = 'pending-clear';
          warnEl.textContent = ui('flag.clearing');
        }
      }
    }
    node('featureFlagSummaryList')?.querySelectorAll('[data-flag-key]').forEach(btn => {
      btn.setAttribute('aria-current', btn.dataset.flagKey === key ? 'true' : 'false');
    });
  }
  function edit(flag = null) {
    node('featureFlagKey').value = flag?.flag_key || ''; node('featureFlagKey').readOnly = Boolean(flag);
    node('featureFlagDescription').value = flag?.description || '';
    node('featureFlagEnabled').checked = flag?.enabled === true; node('featureFlagKillSwitch').checked = flag?.kill_switch === true;
    const pctVal = flag?.rollout_percentage ?? 100;
    node('featureFlagPercentage').value = pctVal;
    syncRolloutRange(pctVal);
    for (const channel of ['stable', 'beta', 'experimental']) node(`featureChannel_${channel}`).checked = (flag?.channels || ['experimental']).includes(channel);
    node('featureFlagForm').dataset.revision = String(flag?.revision || 0);
    syncCapsules();
  }
  function renderDirectory() {
    const summaryList = node('featureFlagSummaryList');
    const countEl = node('featureDirectoryCount');
    const needle = directoryQuery.trim().toLowerCase();
    const visibleFlags = needle
      ? flags.filter(flag => String(flag.flag_key || '').toLowerCase().includes(needle)
        || String(flag.description || '').toLowerCase().includes(needle))
      : flags;
    if (countEl) {
      countEl.textContent = needle ? ui('flag.visible',{shown:visibleFlags.length,count:flags.length}) : ui('flag.total',{count:flags.length});
    }
    if (!summaryList) return;
    if (!visibleFlags.length) {
      const empty = document.createElement('li');
      empty.className = 'feature-directory-empty';
      empty.textContent = needle ? ui('flag.noMatch') : ui('flag.empty');
      summaryList.replaceChildren(empty);
      return;
    }
    summaryList.replaceChildren(...visibleFlags.map(flag => {
      const row = document.createElement('li');
      row.className = 'feature-directory-row';
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'feature-directory-item';
      item.dataset.flagKey = flag.flag_key;
      const state = flag.kill_switch ? 'kill' : flag.enabled ? 'on' : 'off';
      const stateLabel = flag.kill_switch ? ui('flag.kill') : flag.enabled ? 'ON' : 'OFF';
      const keySpan = document.createElement('code');
      keySpan.textContent = flag.flag_key;
      const metaSpan = document.createElement('span');
      metaSpan.className = 'feature-directory-meta';
      metaSpan.textContent = `${Number(flag.rollout_percentage ?? 100)}% · v${flag.revision}`;
      const pill = document.createElement('span');
      pill.className = 'feature-capsule';
      pill.dataset.state = state;
      pill.textContent = stateLabel;
      item.append(keySpan, metaSpan, pill);
      item.addEventListener('click', () => {
        const select = node('featureFlagSelect');
        if (select) { select.value = flag.flag_key; }
        edit(flag);
      });
      row.append(item);
      return row;
    }));
  }
  function render() {
    const selected = node('featureFlagSelect').value;
    node('featureFlagSelect').replaceChildren(...flags.map(flag => {
      const option = document.createElement('option'); option.value = flag.flag_key;
      option.textContent = `${flag.flag_key} · ${flag.kill_switch ? ui('flag.kill') : flag.enabled ? 'ON' : 'OFF'} · v${flag.revision}`;
      return option;
    }));
    if (flags.some(flag => flag.flag_key === selected)) node('featureFlagSelect').value = selected;
    renderDirectory();
    edit(current());
  }
  async function load({ resetDraft = false, refreshButton = null } = {}) {
    if (!available || !isAdmin()) return false;
    const ticket = ++generation, owner = ownerId(); loading = true;
    const priorPersisted = persistedForForm();
    const hadDirtyDraft = !resetDraft && isDraftDirty(priorPersisted);
    if (refreshButton) setControlFeedbackState(refreshButton, 'pending');
    message(ui('flag.loading'), 'pending');
    try {
      const response = await apiGet('/api/admin/feature-flags');
      if (ticket !== generation || owner !== ownerId() || !isAdmin()) return false;
      flags = response.flags || [];
      if (!hadDirtyDraft) render();
      else syncCapsules();
      const rows = response.audit || [];
      node('featureFlagAudit').textContent = rows.map(row =>
        `${row.created_at} · ${row.action} · ${row.flag_key}${row.target_user_id ? ` · ${row.target_user_id}` : ''} · ${row.actor_user_id}`).join('\n') || ui('flag.noChanges');
      const timeline = node('featureFlagAuditTimeline');
      if (timeline) {
        if (!rows.length) {
          const empty = document.createElement('li');
          empty.className = 'feature-audit-empty';
          empty.textContent = ui('flag.noChanges');
          timeline.replaceChildren(empty);
        } else {
          timeline.replaceChildren(...rows.map(row => {
            const li = document.createElement('li');
            li.className = 'feature-audit-item';
            const dot = document.createElement('span');
            dot.className = 'feature-audit-dot';
            dot.setAttribute('aria-hidden', 'true');
            const head = document.createElement('div');
            head.className = 'feature-audit-head';
            const actionBadge = document.createElement('span');
            actionBadge.className = 'feature-audit-action';
            actionBadge.textContent = row.action || '';
            const keyCode = document.createElement('code');
            keyCode.textContent = row.flag_key || '';
            const timeEl = document.createElement('time');
            timeEl.textContent = row.created_at || '';
            head.append(actionBadge, keyCode, timeEl);
            const detail = document.createElement('div');
            detail.className = 'feature-audit-detail';
            detail.textContent = [row.target_user_id ? ui('flag.target',{id:row.target_user_id}) : '', row.actor_user_id ? ui('flag.actor',{id:row.actor_user_id}) : ''].filter(Boolean).join(' · ');
            li.append(dot, head, detail);
            return li;
          }));
        }
      }
      message(hadDirtyDraft ? ui('flag.kept') : ui('flag.updated'), hadDirtyDraft ? 'info' : 'idle');
      if (refreshButton) setControlFeedbackState(refreshButton, 'success');
      return true;
    } catch (error) {
      if (ticket === generation && owner === ownerId()) {
        message(ui('flag.error',{error:error.message||ui('flag.retry')}), 'error');
        syncCapsules();
      }
      if (refreshButton) setControlFeedbackState(refreshButton, 'error');
      return false;
    }
    finally { if (ticket === generation) loading = false; }
  }
  function setAvailable(value) {
    const next = value === true && isAdmin(), nextId = ownerId();
    if (next !== available || nextId !== accountId) {
      generation++; loading = false; flags = []; available = next; accountId = nextId;
      node('featureFlagSelect')?.replaceChildren(); node('featureFlagAudit')?.replaceChildren();
      node('featureFlagSummaryList')?.replaceChildren(); node('featureFlagAuditTimeline')?.replaceChildren();
      node('featureEvaluationResult')?.replaceChildren();
      node('featureEvaluationPretty')?.replaceChildren();
      node('featureEvaluationPretty')?.classList.add('hidden');
      if (node('featureDirectoryCount')) node('featureDirectoryCount').textContent = ui('flag.waiting');
      if (node('featureFlagSearch')) node('featureFlagSearch').value = '';
      directoryQuery = '';
      edit(); message('', 'idle');
      node('learningMetrics')?.replaceChildren();
      for (const id of ['featureOverrideUser', 'featureEvaluateUser']) node(id).value = '';
    }
    node('adminFeatureFlagsTab')?.classList.toggle('hidden', !available);
  }
  node('featureFlagSearch')?.addEventListener('input', event => {
    directoryQuery = event.target.value || '';
    renderDirectory();
    syncCapsules();
  });
  node('featureFlagPercentageRange')?.addEventListener('input', event => {
    const pctEl = node('featureFlagPercentage');
    if (pctEl) pctEl.value = event.target.value;
    syncCapsules();
  });
  node('resetFeatureFlagDraftBtn')?.addEventListener('click', () => {
    setControlFeedbackState(node('saveFeatureFlagBtn'), 'idle');
    edit(persistedForForm() || current() || null);
  });
  node('featureFlagForm')?.addEventListener('change', syncCapsules);
  node('featureFlagForm')?.addEventListener('input', syncCapsules);
  async function mutate(path, payload, button) {
    if (!available || !isAdmin() || button.disabled) return;
    const owner = ownerId(); button.disabled = true;
    setControlFeedbackState(button, 'pending');
    message(ui('flag.saving'), 'pending');
    try {
      await api(path, payload);
      if (owner !== ownerId() || !available || !isAdmin()) return;
      await load({ resetDraft: true }); await refreshFeatures();
      setControlFeedbackState(button, 'success');
      message(ui('flag.saved'), 'success');
    } catch (error) {
      if (owner === ownerId()) {
        const cancelled = error?.code === 'security_prompt_cancelled';
        setControlFeedbackState(button, cancelled ? 'idle' : 'error');
        message(
          cancelled
            ? ui('flag.cancel')
            : ui('flag.retained',{error:error.message||ui('flag.failed')}),
          cancelled ? 'info' : 'error',
        );
        syncCapsules();
      }
    }
    finally { button.disabled = false; }
  }
  node('featureFlagSelect')?.addEventListener('change', () => {
    setControlFeedbackState(node('saveFeatureFlagBtn'), 'idle');
    edit(current());
  });
  node('newFeatureFlagBtn')?.addEventListener('click', () => {
    setControlFeedbackState(node('saveFeatureFlagBtn'), 'idle');
    edit();
  });
  node('refreshFeatureFlagsBtn')?.addEventListener('click', () => void load({ resetDraft: true, refreshButton: node('refreshFeatureFlagsBtn') }));
  node('refreshLearningMetricsBtn')?.addEventListener('click', async () => {
    if (!available || !isAdmin()) return;
    const ticket = generation, owner = ownerId(), button = node('refreshLearningMetricsBtn'); button.disabled = true;
    node('learningMetrics').textContent = ui('flag.reading');
    try {
      const value = await apiGet('/api/admin/learning/metrics');
      if (ticket !== generation || owner !== ownerId() || !isAdmin()) return;
      node('learningMetrics').textContent = ui('flag.algorithm',{version:value.algorithm_version})+'\n'+ui('flag.progress',{count:value.pending_projections})+'\n' +
        (value.event_counts || []).map(row => `${row.kind}: ${row.count}`).join('\n') + '\n' +
        (value.score_distribution || []).map(row => ui('flag.score',{min:row.score_band,max:Math.min(100,row.score_band+19),count:row.count})).join('\n');
    } catch (error) { if (ticket === generation && owner === ownerId()) node('learningMetrics').textContent = error.message; }
    finally { button.disabled = false; }
  });
  node('featureFlagForm')?.addEventListener('submit', event => {
    event.preventDefault(); if (loading) return;
    void mutate('/api/admin/feature-flags', {
      flag_key: node('featureFlagKey').value, description: node('featureFlagDescription').value,
      enabled: node('featureFlagEnabled').checked, kill_switch: node('featureFlagKillSwitch').checked,
      channels: ['stable', 'beta', 'experimental'].filter(channel => node(`featureChannel_${channel}`).checked),
      rollout_percentage: Number(node('featureFlagPercentage').value), expected_revision: Number(node('featureFlagForm').dataset.revision),
    }, node('saveFeatureFlagBtn'));
  });
  node('featureOverrideForm')?.addEventListener('submit', event => {
    event.preventDefault(); const flag = current(); if (!flag || loading) return;
    const enabled = node('featureOverrideValue').value;
    void mutate('/api/admin/feature-flags/override', { flag_key: flag.flag_key, user_id: node('featureOverrideUser').value,
      enabled: enabled === 'inherit' ? null : enabled === 'on', expected_revision: flag.revision }, node('saveFeatureOverrideBtn'));
  });
  node('featureEvaluateForm')?.addEventListener('submit', async event => {
    event.preventDefault(); if (!available || !isAdmin()) return;
    const ticket = generation, owner = ownerId(), button = node('evaluateFeatureBtn'); button.disabled = true;
    try {
      const response = await api('/api/admin/feature-flags/evaluate', { user_id: node('featureEvaluateUser').value, channel: node('featureEvaluateChannel').value });
      if (ticket === generation && owner === ownerId()) {
        const entries = Object.entries(response.snapshot.flags || {});
        node('featureEvaluationResult').textContent = entries
          .map(([key, flag]) => `${key}: ${flag.enabled ? 'ON' : 'OFF'} (${flag.reason}, v${flag.revision})`).join('\n');
        const prettyEl = node('featureEvaluationPretty');
        if (prettyEl) {
          prettyEl.classList.toggle('hidden', !entries.length);
          prettyEl.replaceChildren(...entries.map(([key, flag]) => {
            const row = document.createElement('div');
            row.className = 'feature-eval-row';
            const code = document.createElement('code');
            code.textContent = key;
            const state = document.createElement('span');
            state.className = 'feature-capsule';
            state.dataset.state = flag.enabled ? 'on' : 'off';
            state.textContent = flag.enabled ? 'ON' : 'OFF';
            const reason = document.createElement('span');
            reason.className = 'feature-eval-reason';
            const reasonName = evalReasonLabels[flag.reason] || flag.reason;
            const bucketInfo = Number.isFinite(Number(flag.bucket)) ? ` · bucket ${flag.bucket}` : '';
            reason.textContent = `${reasonName} (v${flag.revision}${bucketInfo})`;
            row.append(code, state, reason);
            return row;
          }));
        }
      }
    } catch (error) { if (owner === ownerId()) message(error.message); }
    finally { button.disabled = false; }
  });
  document?.addEventListener?.('aeris-language-change',()=>{
    if (available && isAdmin() && ownerId()===accountId) { syncCapsules(); renderDirectory(); }
  });
  return Object.freeze({ load, setAvailable });
}
