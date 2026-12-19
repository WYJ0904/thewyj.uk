import { displayLanguage } from "../core/locale.js?release=20261220-aeris-acceptance-84";

const copy = {
  title: ["邀请好友", "Invite a friend", "友だちを招待"],
  terms: ["好友首次付费购买会员，双方各得 3 天全功能。每月最多奖励邀请人 3 次，退款收回未用奖励。注册、充值和兑换码不计。", "You each get 3 days of full access on your friend’s first paid membership. You can earn up to 3 referral rewards per month. Refunds revoke unused rewards. Registration, top-ups and codes don’t count.", "友だちが初めて有料会員になると、双方に全機能を3日間付与。招待した人の特典は月3回まで。返金時に未使用分は取り消されます。登録、チャージ、コード交換は対象外です。"],
  code: ["我的邀请码","My invite code","自分の招待コード"],
  issue: ["生成邀请码","Create invite code","招待コードを作成"],
  copy: ["复制邀请码","Copy invite code","招待コードをコピー"],
  copied: ["已复制，请私下发给好友。","Copied. Send it privately.","コピーしました。個別に送信してください。"],
  manual: ["请手动复制已选内容。","Copy the selected code manually.","選択したコードをコピーしてください。"],
  join: ["填写好友的邀请码","Enter a friend’s invite code","友だちの招待コードを入力"],
  link: ["确认绑定","Confirm link","登録する"],
  hint: ["首次下单前填写，绑定后不能更改。","Enter before your first order. This link cannot be changed.","初回注文前に入力してください。登録後は変更できません。"],
  linked: ["已绑定好友邀请码","Friend’s code linked","招待コードを登録しました"],
  slots: ["本月已用名额","Monthly referral slots used","今月の招待枠の利用数"],
  days: ["累计奖励天数","Total reward days","獲得日数"],
  fail: ["暂时无法完成，请检查邀请码和订单状态。","Couldn’t finish. Check the code and order status.","処理できませんでした。コードと注文状況をご確認ください。"],
  busy: ["正在处理…","Working…","処理中…"],
};
const t = key => copy[key][{'zh-CN':0,en:1,ja:2}[displayLanguage()]];

export function createInvitePanel({ state, api }) {
  const panel = () => document.getElementById('membershipInvites');
  let data, owner, revision = 0;
  function clear() {
    revision++;
    data = owner = null;
    const box = panel();
    if (box) { box.hidden = true; box.replaceChildren(); }
  }
  function render() {
    const box = panel();
    if (!box || !data || !owner || state.session !== owner) return clear();
    const code = data.code && /^[a-f0-9]{32}$/.test(data.code) ? data.code : '';
    box.hidden = false;
    box.innerHTML = `<h2 class="membership-step-title">${t('title')}</h2>
      <p>${t('terms')}</p>
      <div class="invite-counts"><span>${t('slots')} <b>${Number(data.slots)} / 3</b></span><span>${t('days')} <b>${Number(data.days)}</b></span></div>
      <div class="invite-actions">${code?`<input readonly aria-label="${t('code')}" value="${code}">`:''}
        <button type="button" class="button-secondary" data-invite="${code?'copy':'issue'}">${t(code?'copy':'issue')}</button>
      </div>
      ${data.linked?`<p>${t('linked')}</p>`:data.eligible?`<details><summary>${t('join')}</summary>
      <p>${t('hint')}</p><div class="invite-actions"><input aria-label="${t('join')}" maxlength="32" autocomplete="off" autocapitalize="none" spellcheck="false">
      <button type="button" class="primary" data-invite="link">${t('link')}</button></div></details>`:''}
      <output role="status"></output>`;
    const status = box.querySelector('output');
    for (const button of box.querySelectorAll('[data-invite]')) button.onclick = async () => {
      const action = button.dataset.invite;
      const request = ++revision;
      if (owner !== state.session) return clear();
      if (action === 'copy') {
        try { await navigator.clipboard.writeText(code); status.textContent = t('copied'); }
        catch { box.querySelector('[readonly]')?.select(); status.textContent = t('manual'); }
        return;
      }
      const payload = { action };
      if (action === 'link') {
        payload.code = box.querySelector('details input').value.trim().toLowerCase();
        if (!/^[a-f0-9]{32}$/.test(payload.code)) { status.textContent = t('fail'); return; }
      }
      status.textContent = t('busy');
      for (const b of box.querySelectorAll('button')) b.disabled = true;
      try {
        const result = await api('/api/membership/invitation',payload);
        if (request !== revision || owner !== state.session) return;
        data = result.invitation;
        render();
      } catch {
        status.textContent = t('fail');
        for (const b of box.querySelectorAll('button')) b.disabled = false;
      }
    };
  }
  window.addEventListener('aeris-room-logout',clear);
  window.addEventListener('aeris-room-switch',clear);
  document.addEventListener('aeris-language-change',render);
  return value => {
    clear();
    if (value && state.session) { data = value; owner = state.session; render(); }
  };
}
