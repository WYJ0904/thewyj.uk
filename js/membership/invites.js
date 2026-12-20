import { displayLanguage } from "../core/locale.js?release=20261221-aeris-v70-accounts";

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
  remaining: ["本月剩余名额（UTC+8）","Slots left this month (UTC+8)","今月の残り枠（UTC+8）"],
  waiting: ["待好友首次付费","Awaiting friends’ first purchase","友だちの初回購入待ち"],
  ownWait: ["等待我首次付费购买会员","Awaiting my first paid membership","自分の初回有料会員購入待ち"],
  history: ["我的奖励记录","My reward history","特典履歴"],
  more: ["加载更早记录","Load older rewards","以前の履歴を表示"],
  empty: ["暂无奖励记录","No rewards yet","特典履歴はまだありません"],
  retry: ["记录加载失败，请重试。","Couldn’t load rewards. Try again.","履歴を読み込めません。再試行してください。"],
  inviter: ["好友首购","Friend’s first purchase","友だちの初回購入"],
  invited: ["我受邀后首购","My first purchase after joining","招待後の初回購入"],
  starts: ["开始","Starts","開始"],
  expires: ["原定到期","Scheduled end","終了予定"],
  pending: ["已触发，待发放","Awaiting grant","付与待ち"],
  queued: ["已获 3 天，排队中","3 days earned, queued","3日間獲得・開始待ち"],
  active: ["已获 3 天，生效中","3 days earned, active","3日間獲得・適用中"],
  used: ["已用完","Used up","利用済み"],
  reversed: ["订单退款，未用奖励已撤回","Unused reward revoked after refund","返金により未使用分を取消済み"],
  reversing: ["退款后撤回处理中","Refund reversal in progress","返金後の取消処理中"],
  capped: ["当月已达上限，未发放","Monthly limit reached, no reward","月間上限により付与なし"],
  blocked: ["未通过资格核验","Eligibility check failed","対象条件を満たしていません"],
  cancelled: ["权益已取消","Access cancelled","特典取消済み"],
  review: ["权益待核对","Awaiting verification","確認待ち"],
  days: ["累计奖励天数","Total reward days","獲得日数"],
  fail: ["暂时无法完成，请检查邀请码和订单状态。","Couldn’t finish. Check the code and order status.","処理できませんでした。コードと注文状況をご確認ください。"],
  busy: ["正在处理…","Working…","処理中…"],
};
const t = key => copy[key][{'zh-CN':0,en:1,ja:2}[displayLanguage()]];

export function createInvitePanel({ state, api, apiGet }) {
  const panel = () => document.getElementById('membershipInvites');
  let data, owner, revision = 0;
  let history;
  function clear() {
    history = null;
    revision++;
    data = owner = null;
    const box = panel();
    if (box) { box.hidden = true; box.replaceChildren(); }
  }
  function renderHistory(box) {
    const list=box.querySelector('[data-rewards]');
    const button=box.querySelector('[data-older]');
    const message=box.querySelector('[data-message]');
    list.replaceChildren();
    const date=value=>new Date(value).toLocaleString(displayLanguage(),{dateStyle:'medium',timeStyle:'short'});
    for (const item of history?.items || []) {
      const li=document.createElement('li');
      li.textContent=[item.month,t(item.role),t(item.status)].join(' · ');
      if (item.startsAt && item.expiresAt) {
        li.append(document.createElement('br'),t('starts')+' '+date(item.startsAt)+' · '+t('expires')+' '+date(item.expiresAt));
      }
      list.append(li);
    }
    message.textContent=history && !history.items.length ? t('empty') : '';
    button.hidden=history?.next===null;
    button.textContent=t(history ? 'more' : 'history');
    button.onclick=async()=>{
      if (!owner || owner!==state.session) return clear();
      button.disabled=true;
      message.textContent=t('busy');
      try {
        const query=history ? '?before='+history.next : '';
        const result=await apiGet('/api/membership/invitation'+query);
        if (!button.isConnected || owner!==state.session) return;
        history={items:[...(history?.items || []),...result.history.items],next:result.history.next};
        renderHistory(box);
      } catch {
        message.textContent=t('retry');
      } finally {
        button.disabled=false;
      }
    };
  }
  function render() {
    const box = panel();
    if (!box || !data || !owner || state.session !== owner) return clear();
    const code = data.code && /^[a-f0-9]{32}$/.test(data.code) ? data.code : '';
    const draft=box.querySelector('details input')?.value;
    const open=box.querySelector('details')?.open;
    box.hidden = false;
    box.innerHTML = `<h2 class="membership-step-title">${t('title')}</h2>
      <p>${t('terms')}</p>
      <div class="invite-counts"><span>${t('remaining')} <b>${Number(data.remaining ?? 3-data.slots)} / 3</b></span><span>${t('waiting')} <b>${data.waiting==null?'—':Number(data.waiting)}</b></span><span>${t('days')} <b>${Number(data.days)}</b></span></div>
      <div class="invite-actions">${code?`<input readonly aria-label="${t('code')}" value="${code}">`:''}
        <button type="button" class="button-secondary" data-invite="${code?'copy':'issue'}">${t(code?'copy':'issue')}</button>
      </div>
      ${data.linked?`<p>${t('linked')}${data.awaitingPurchase?' · '+t('ownWait'):''}</p>`:data.eligible?`<details><summary>${t('join')}</summary>
      <p>${t('hint')}</p><div class="invite-actions"><input aria-label="${t('join')}" maxlength="32" autocomplete="off" autocapitalize="none" spellcheck="false">
      <button type="button" class="primary" data-invite="link">${t('link')}</button></div></details>`:''}
      <output role="status"></output>
      <h3>${t('history')}</h3>
      <ul data-rewards></ul>
      <output data-message role="status"></output>
      <button type="button" class="button-secondary" data-older></button>`;
    if (draft!==undefined && box.querySelector('details')) {
      box.querySelector('details input').value=draft;
      box.querySelector('details').open=open;
    }
    renderHistory(box);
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
