import { t } from '../core/i18n.js?release=20261221-aeris-v70-accounts';
export const MEMBERSHIP_PLAN_ORDER = Object.freeze([
  "trial_single_language",
  "finance_monthly",
  "notification_archive_access",
  "dual_language_monthly",
  "tools_monthly",
  "all_access_monthly",
]);

export const MEMBERSHIP_GOALS = Object.freeze({
  english: {
    label: "只学英语",
    description: "显示英语单语言、双语言和全功能方案。",
    trialLanguage: "english",
    plans: ["trial_single_language", "dual_language_monthly", "all_access_monthly"],
  },
  japanese: {
    label: "只学日语",
    description: "显示日语单语言、双语言和全功能方案。",
    trialLanguage: "japanese",
    plans: ["trial_single_language", "dual_language_monthly", "all_access_monthly"],
  },
  bilingual: {
    label: "英语和日语",
    description: "只显示同时包含两种语言会员功能的方案。",
    plans: ["dual_language_monthly", "all_access_monthly"],
  },
  tools: {
    label: "只用工具箱",
    description: "显示工具箱包月和包含工具箱的全功能方案。",
    plans: ["tools_monthly", "all_access_monthly"],
  },
  finance: {
    label: "只用财务",
    description: "显示财务会员和已包含财务权益的全功能方案。",
    plans: ["finance_monthly", "all_access_monthly"],
  },
  notifications: {
    label: "只用通知保存",
    description: "显示 Android 通知保存会员和已包含该权益的全功能方案。",
    plans: ["notification_archive_access", "all_access_monthly"],
  },
  all: {
    label: "全部功能",
    description: "显示同时包含语言学习、在线工具箱、财务账本与通知保存的全功能方案。",
    plans: ["all_access_monthly"],
  },
});

export function normalizedMembershipGoal(value) {
  const goal = String(value || "").trim();
  return Object.prototype.hasOwnProperty.call(MEMBERSHIP_GOALS, goal) ? goal : "";
}

export function membershipGoalForPlan(planCode, trialLanguage = "") {
  if (planCode === "trial_single_language") return trialLanguage === "japanese" ? "japanese" : "english";
  if (planCode === "finance_monthly") return "finance";
  if (planCode === "notification_archive_access") return "notifications";
  if (planCode === "tools_monthly") return "tools";
  if (["dual_language_monthly", "japanese_lifetime", "dual_language_lifetime"].includes(planCode)) return "bilingual";
  if (["all_access_monthly", "all_access_lifetime", "legacy_all_monthly", "legacy_all_lifetime"].includes(planCode)) return "all";
  return "";
}

export function membershipGoalAllowsPlan(goal, planCode) {
  const config = MEMBERSHIP_GOALS[normalizedMembershipGoal(goal)];
  return Boolean(config?.plans.includes(planCode));
}

export function planDetails(plans, planCode) {
  const item = plans.find((candidate) => candidate.code === planCode);
  return item
    ? [item.name, `${item.price} ${item.currency}`, item.description]
    : [t('checkout.placeholder'), '', ''];
}

export function createAiSettings({ state, api, apiGet }) {
  const form = document.getElementById('aiAllowance');
  const recovery=document.getElementById('aiRecovery');
  recovery?.querySelector('button').addEventListener('click',()=>void refresh());
  const field = id => form.querySelector('#' + id);
  const path = '/api/ai/settings';
  const money = value => String(value / 1e6);
  let owner, version = 0, data;
  function clear() {
    version++;
    owner = data = null;
    form.hidden = true;
    if(recovery)recovery.hidden=true;
    form.reset();
    field('aiChoice').replaceChildren();
    for (const id of ['aiRemaining','aiReset','aiTerms','aiModelNotice','aiNotice','aiBillingHelp']) field(id).textContent = '';
  }
  function showModelNotice() {
    const item = data.options.find(option => option.id === field('aiChoice').value);
    const status = field('aiModelNotice');
    status.textContent = item?.notice ? t('error.' + item.notice) : '';
    status.hidden = !item?.notice;
  }
  field('aiChoice').addEventListener('change',showModelNotice);
  function render(preserve) {
    const select = field('aiChoice');
    const model = preserve ? select.value : data.model;
    const cap = field('aiCap'), automatic = field('aiAuto');
    if (!preserve) {
      cap.value = data.policy.limitMicros == null ? '' : money(data.policy.limitMicros);
      automatic.checked = data.policy.automatic;
    }
    const waived = data.weekly === null;
    select.replaceChildren(...data.options.map(item => {
      const label = item.reason === 'membership' ? 'ai.membership' : item.reason ? 'ai.unavailable'
        : item.basic ? 'ai.free' : 'ai.paid';
      const option = new Option(item.name + ' · ' + t(label),item.id);
      option.disabled = !!item.reason || (!item.basic && !waived && !data.paidEnabled);
      return option;
    }));
    select.value = model;
    showModelNotice();
    const remaining = waived ? [] : [t('ai.week',{left:money(Math.max(0,data.weekly-data.weeklyUsed)),total:money(data.weekly)})];
    if (data.rolling !== null) remaining.push(t('ai.rolling',{left:money(Math.max(0,data.rolling-data.rollingUsed))}));
    field('aiRemaining').textContent = waived ? t('ai.waived') : remaining.join(' · ');
    field('aiReset').textContent = waived ? '' : t('ai.reset',{date:new Date(data.reset).toLocaleString(document.documentElement.lang)});
    field('aiTerms').textContent = waived ? '' : !data.paidEnabled ? t('ai.paused') :
      !data.policy.automatic || data.policy.limitMicros === 0 ? t('ai.stopped') :
        t('ai.rate',{rate:data.multiplier,used:money(data.policy.committedMicros)});
    field('aiBillingHelp').textContent = data.help;
    form.hidden = false;
  }
  async function refresh(mode = 'load') {
    if (mode === 'load') clear();
    if (!state.session || !state.account) return;
    const current = ++version;
    owner = state.session;
    const button = form.querySelector('button');
    button.disabled = true;
    const valid = () => current === version && owner === state.session;
    try {
      const value = field('aiCap').value;
      const saved = mode === 'save';
      const result = saved ? await api(path, {model:field('aiChoice').value,automatic:field('aiAuto').checked,
        revision:data.policy.revision,limitMicros:value ? Math.round(Number(value)*1e6) : null}) : await apiGet(path);
      if(!valid())return;
      if(!result.enabled){if(recovery)recovery.hidden=false;return;}
      if(recovery)recovery.hidden=true;
      data = result;
      render(mode === 'translate');
      field('aiNotice').textContent = saved ? t('ai.saved') : '';
    } catch {
      if(valid()){
        field('aiNotice').textContent=t('ai.error');
        if(recovery&&form.hidden)recovery.hidden=false;
      }
    } finally {
      if (valid()) button.disabled = false;
    }
  }
  form.onsubmit = event => {
    event.preventDefault();
    if (data && owner === state.session) void refresh('save');
  };
  document.addEventListener('aeris-language-change',()=>{ if (data && owner === state.session) void refresh('translate'); });
  return { refresh, sync() { if (owner && owner !== state.session) clear(); } };
}
