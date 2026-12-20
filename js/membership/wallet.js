import {t} from '../core/i18n.js?release=20261221-aeris-v70-accounts';
import {tr,element as el,button} from '../core/operations-ui.js?release=20261221-aeris-v70-accounts';

const path='/api/account/wallet';
const format=n=>{
  if(n==null||!/^\d{1,18}$/.test(String(n)))return '—';
  const s=String(n).padStart(7,'0');
  return '¥'+BigInt(s.slice(0,-6)).toLocaleString(document.documentElement.lang)+'.'+s.slice(-6).replace(/0{1,4}$/,'').padEnd(2,'0');
};
const date=ms=>new Date(ms).toLocaleString(document.documentElement.lang);
const rechargeUrl=()=> 'https://ds.thewyj.uk/wallet?lang='+encodeURIComponent(document.documentElement.lang)+'#recharge';
function link(text,href,external=false){
  const a=el('a','button-secondary',text);
  a.href=href;
  if(external){a.target='_blank';a.rel='noopener noreferrer';}
  return a;
}
const topUp=()=>link(tr('前往 DS 充值','Top up on DS','DS でチャージ'),rechargeUrl(),true);
const retry=()=>tr('重新读取','Retry','再読み込み');
const loading=()=>tr('正在读取钱包…','Loading wallet…','読み込み中…');
const unavailable=status=>status==='access_required'
  ?tr('尚不能访问此钱包。请在 DS 使用同一 Aeris 账户登录并核对资格。','Sign in to DS with the same Aeris account and check eligibility.','同じ Aeris アカウントで DS にログインし、利用資格をご確認ください。')
  :tr('钱包暂不可用，余额未知。','Wallet unavailable. Balance unknown.','ウォレットに接続できません。残高は未確認です。');
const amounts=()=>({
  paidMicros:tr('实付余额','Paid balance','入金残高'),
  giftMicros:tr('赠额余额','Gift balance','付与残高'),
  availableMicros:tr('可用余额','Available','利用可能額'),
  paidAvailableMicros:tr('可用实付','Available paid funds','利用可能な入金額'),
  reservedMicros:tr('预占金额','Reserved','保留額'),
  frozenMicros:tr('其中待核对','Under review','照合待ち'),
});
const categories=()=>({
  all:tr('全部','All','すべて'),usage:tr('消费','Spending','利用'),refund:tr('退款','Refunds','返金'),
  funding:tr('充值','Top-ups','チャージ'),hold:tr('预占','Holds','保留'),adjustment:tr('调整','Adjustments','調整'),
  reversal:tr('冲正','Reversals','取消仕訳'),order:tr('订单','Order','注文'),
});
let checkoutRevision=0;
export async function checkoutBalance(root,state,apiGet,plan){
  const revision=++checkoutRevision,session=state.session;
  if(!root)return;
  root.hidden=!plan||!session;
  root.replaceChildren();
  if(root.hidden)return;
  root.textContent=loading();
  let page;
  try{page=await apiGet(path);}catch{page=null;}
  if(revision!==checkoutRevision||state.session!==session)return;
  const paid=page?.statement?.paidAvailableMicros;
  const line=paid==null?unavailable(page?.status):amounts().paidAvailableMicros+' '+format(paid);
  root.replaceChildren(el('strong','',line));
  if(paid!=null&&paid<plan.price_cents*10000)root.append(el('p','',tr('实付余额不足，赠额不能用于购买会员。','Not enough paid funds. Gifts cannot buy plans.','入金残高が不足しています。付与額は会員購入に使えません。')));
  root.append(el('div','action-row compact',topUp(),button(retry(),()=>checkoutBalance(root,state,apiGet,plan),'button-ghost')));
}
export function createWalletView({state,api,apiGet,openMembership}){
  const panel=document.getElementById('accountPanelWallet');
  let owner,seq=0,last,storage,filter='all',cursors=[],giftPages=[],draft=null,saving=false;
  const current=n=>owner&&state.session===owner&&n===seq&&panel&&!panel.hidden;
  function close(){
    owner=null;seq++;last=storage=draft=null;filter='all';cursors=[];giftPages=[];saving=false;
    panel?.replaceChildren();
  }
  function section(title,...items){
    return el('section','account-group',el('h2','account-section-subtitle',title),...items);
  }
  function policySection(policy){
    const box=section(tr('Aeris 消费设置','Aeris spending controls','Aeris 支払い設定'));
    if(!policy){box.append(el('p','meta-line',tr('消费设置暂不可用。','Settings unavailable.','設定を取得できません。')));return box;}
    const auto=el('input');auto.type='checkbox';auto.checked=draft?.auto??policy.automatic;auto.name='automatic';
    const cap=el('input');cap.type='text';cap.inputMode='decimal';cap.name='limit';cap.maxLength=16;
    cap.value=draft?.value??(policy.limitMicros==null?'':String(policy.limitMicros/1e6));
    cap.placeholder=tr('留空不限额','Blank for unlimited','空欄で上限なし');
    const msg=el('p','meta-line');msg.role='status';
    const save=el('button','primary',tr('保存','Save','保存'));save.type='submit';save.disabled=saving;
    const f=el('form','wallet-controls',
      el('label','',auto,' '+tr('允许自动扣费','Allow automatic charges','自動支払いを許可')),
      el('label','field-label',tr('累计消费上限（元）','Total spending limit (CNY)','累計上限（人民元）'),cap),save);
    f.oninput=()=>{draft={auto:auto.checked,value:cap.value,revision:draft?.revision??policy.revision};};
    f.onsubmit=async event=>{
      event.preventDefault();
      const run=seq;
      if(saving||!current(run))return;
      const value=cap.value.trim();
      if(value&&!/^(0|[1-9]\d{0,8})(\.\d{1,6})?$/.test(value)){
        msg.textContent=tr('请输入非负金额，最多六位小数。','Enter a nonnegative amount with up to six decimals.','小数点以下6桁までの金額を入力してください。');return;
      }
      const [whole,part='']=value.split('.');
      const limitMicros=value?Number(BigInt(whole)*1000000n+BigInt(part.padEnd(6,'0'))):null;
      saving=true;save.disabled=true;auto.disabled=cap.disabled=true;
      try{
        const r=await api(path+'/policy',{automatic:auto.checked,limitMicros,revision:draft?.revision??policy.revision});
        if(!current(run))return;
        draft=null;last.policy=r.policy;
        msg.textContent=tr('消费设置已保存','Settings saved','保存しました');
      }catch(e){
        if(current(run)){
          msg.textContent=e.code==='policy_changed'?tr('设置已在其他设备变更，请重新读取后再编辑。','Settings changed elsewhere. Reload before editing.','他の端末で変更されました。再読み込みしてください。'):e.message;
          if(e.code==='policy_changed')msg.append(button(retry(),()=>{draft=null;load();}));
        }
      }finally{if(current(run)){saving=false;auto.disabled=cap.disabled=save.disabled=false;}}
    };
    box.append(el('p','meta-line',tr('已消费及预占','Spent and reserved','利用・保留合計')+' '+format(policy.committedMicros)+' · '+
      tr('0 表示仅用免费额度。DS 预算独立设置。','0 allows only free usage. DS has its own budget.','0 は無料枠のみ。DS の予算は別設定です。')),f,msg,
      link(tr('DS 消费设置','DS spending settings','DS 支払い設定'),'https://ds.thewyj.uk/wallet',true));
    return box;
  }
  function historySection(s){
    const kinds=categories(),nav=el('div','wallet-filters');
    for(const [k,title] of Object.entries(kinds)){
      if(k==='order')continue;
      const b=button(title,()=>{if(saving)return;filter=k;cursors=[];load();},'button-ghost');
      b.setAttribute('aria-pressed',String(filter===k));b.dataset.walletFilter=k;nav.append(b);
    }
    const box=section(tr('交易明细','Transactions','取引明細'),nav);
    if(!s.records.length)box.append(el('p','meta-line',tr('暂无记录','No transactions','履歴はありません')));
    for(const row of s.records){
      const sign=row.direction==='debit'?'−':row.direction==='credit'?'+':'';
      const origin=row.product==='aeris'?'Aeris':row.product==='ds'?'DS':'—';
      const stateName={
        unknown:tr('待核对','Review','照合待ち'),held:kinds.hold,dispatched:tr('处理中','Processing','処理中'),
        pending_review:tr('待核验','Pending verification','確認待ち'),rejected:tr('未通过','Rejected','却下'),
      }[row.state];
      const title=[origin,kinds[row.kind],stateName].filter(Boolean).join(' · ');
      const details=el('details','wallet-record',el('summary','',el('span','',title,el('small','',date(row.createdAt))),el('strong','',sign+format(row.amountMicros))));
      for(const value of new Set([row.id,row.orderId,row.originalPostingId].filter(Boolean)))details.append(el('p','meta-line',value));
      if(row.product==='aeris'&&row.business==='expansion')details.append(link(t('wallet.storage'),'/transfer#transferExpansion'));
      if(row.product==='ds'&&row.kind==='usage')details.append(link(tr('DS 用量记录','DS usage','DS 利用履歴'),'https://ds.thewyj.uk/usage',true));
      box.append(details);
    }
    const pager=el('div','action-row compact');
    if(cursors.length)pager.append(button(tr('上一页','Previous','前へ'),()=>{if(!saving){cursors.pop();load();}}));
    if(s.nextCursor)pager.append(button(tr('下一页','Next','次へ'),()=>{if(!saving){cursors.push(s.nextCursor);load();}}));
    box.append(pager);return box;
  }
  function draw(){
    if(!current(seq))return;
    const s=last?.statement;
    const refresh=button(retry(),()=>{if(!saving){cursors=[];giftPages=[];load();}},'button-ghost');
    const summary=section(t('wallet.title'),el('div','action-row compact',topUp(),refresh));
    summary.append(el('p','meta-line',tr('两站共用余额。充值、付款凭证和人工核验在 DS 完成，请确认登录的是同一账户。','Both sites share one wallet. Check the account on DS before topping up or submitting payment evidence for review.','残高は共通です。チャージと支払い証明の確認は同じアカウントで DS にて行います。')));
    if(!s){
      const hint=el('p','',unavailable(last?.status));hint.role='alert';summary.append(hint);
    }else{
      const grid=el('dl','wallet-amounts');
      for(const [key,title] of Object.entries(amounts()))grid.append(el('div','',el('dt','',title),el('dd','',format(s[key]))));
      summary.children[0].after(grid);
      summary.append(el('h3','account-section-subtitle',tr('赠额有效期','Gift expiry','付与期限')));
      if(!s.giftLots.length)summary.append(el('p','meta-line',tr('暂无可用赠额','No active gift balance','有効な付与額はありません')));
      for(const lot of s.giftLots)summary.append(el('p','meta-line',date(lot.expiresAt)+' · '+format(lot.remainingMicros)+(lot.lockedMicros?' · '+categories().hold+' '+format(lot.lockedMicros):'')));
      if(giftPages.length)summary.append(button(tr('上一批','Earlier lots','前の付与分'),()=>{if(!saving){giftPages.pop();load();}}));
      if(s.nextGiftAfter)summary.append(button(tr('下一批','Later lots','次の付与分'),()=>{if(!saving){giftPages.push(s.nextGiftAfter);load();}}));
    }
    const manage=section(t('wallet.storage'),el('div','action-row compact',
      link(tr('管理文件与扩容','Manage files and upgrade','ファイル管理と容量追加'),'/transfer#transferExpansion'),button(tr('会员与 AI 额度','Plans & AI allowance','会員と AI 枠'),openMembership)));
    if(storage?.shared){
      const {usedBytes,capacityBytes,reservedBytes,unlimited}=storage.shared;
      const bytes=n=>Number.isSafeInteger(n)?(n/1e9).toLocaleString(document.documentElement.lang,{maximumFractionDigits:6})+' GB':'—';
      manage.append(el('p','meta-line',tr('已用','Used','使用量')+' '+bytes(usedBytes)+' / '+(unlimited?tr('不限','Unlimited','上限なし'):bytes(capacityBytes))+' · '+categories().hold+' '+bytes(reservedBytes)));
    }else manage.append(el('p','meta-line',tr('容量暂不可用','Storage unavailable','容量を取得できません')));
    if(storage?.expansion?.deadline)manage.append(el('p','meta-line',tr('保护期内超额部分由平台承担，不追缴。截止 ','No back charges for protected excess. Protected until ','保護期間の超過分の請求はありません。期限 ')+date(storage.expansion.deadline)));
    const bills=el('details','account-group',el('summary','account-section-subtitle',tr('Aeris 资源账单 · 最近 50 条','Aeris resource bills · Last 50','Aeris 利用明細 · 直近50件')));
    const content=el('div');
    bills.append(content);
    bills.ontoggle=async()=>{
      if(!bills.open)return;
      const run=seq;
      content.textContent=loading();
      try{
        const lang=document.documentElement.lang.slice(0,2);
        const result=await apiGet('/api/account/wallet/bills?lang='+encodeURIComponent(lang));
        if(!current(run)||!bills.isConnected)return;
        content.replaceChildren();
        for(const r of result.records){
          content.append(el('details','wallet-record',el('summary','',el('span','',r.title,el('small','',date(r.at))),
            el('strong','',format(r.collectedMicros))),el('p','meta-line',r.body),el('p','meta-line',r.operationId+' · ×'+(r.multiplierTenths/10)),
            ...r.lines.map(l=>el('p','meta-line',[l.provider,l.model,l.meter,l.units,l.unit,l.priceVersion].filter(x=>x!=null).join(' · ')))));
        }
        if(!result.records.length)content.textContent=tr('暂无资源账单','No resource bills','明細はありません');
      }catch{if(current(run))content.textContent=tr('读取失败，请重新展开。','Reopen to retry.','再度開いてください。');}
    };
    panel.replaceChildren(summary,manage,policySection(last?.policy),bills);
    if(s)panel.append(historySection(s));
  }
  async function load(){
    if(saving||!owner||owner!==state.session)return;
    const run=++seq;
    panel.replaceChildren(el('p','meta-line',loading()));
    const params=new URLSearchParams({filter});
    if(cursors.length)params.set('cursor',cursors.at(-1));
    if(giftPages.length)params.set('giftAfter',String(giftPages.at(-1)));
    const [result,capacity]=await Promise.allSettled([apiGet(path+'?'+params),apiGet('/api/transfer/capabilities')]);
    if(!current(run))return;
    last=result.status==='fulfilled'?result.value:null;
    storage=capacity.status==='fulfilled'?capacity.value:null;
    draw();
  }
  document.addEventListener('aeris-language-change',()=>{if(current(seq)&&!saving)draw();});
  window.addEventListener('focus',()=>{if(current(seq)&&!saving&&!draft)void load();});
  return {open(){if(owner!==state.session)close();owner=state.session;return load();},
    close,sync(){if(owner&&owner!==state.session)close();}};
}
