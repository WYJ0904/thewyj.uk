import { translate } from '../core/locale.js?release=20261219-aeris-task62-fluid-navigation';
import {currencyDigits,moneyText,SUPPORTED_CURRENCIES} from './money.js?release=20261219-aeris-task62-fluid-navigation';
import {formatFinanceMoney} from './format.js?release=20261219-aeris-task62-fluid-navigation';

const ROLES=['actual_paid','actual_received','original','discount','balance','fee','refund','unknown'];
const CATEGORIES=['food','transport','shopping','housing','health','education','entertainment','income','transfer','refund','other'];
const NON_MOVEMENT_PHRASES=['原价','优惠','减免','折扣','余额','手续费','服务费'];
const NET_MOVEMENT_PHRASES=Object.freeze({
  expense:['扣除','扣款','支付','付款','转账','实付','已付','消费'],
  income:['收款','到账','转账','已收'],
  refund:['退款'],
});
function hasMovementEvidence(phrases,direction){
  if(!Array.isArray(phrases)||phrases.some(p=>NON_MOVEMENT_PHRASES.includes(p)))return false;
  return phrases.some(p=>(NET_MOVEMENT_PHRASES[direction]||[]).includes(p));
}
/** Browser rechecks supplied evidence. No model response is a transaction fact. */
export function financeAiAdvice(response,candidate,clock=Date.now()){
  try{
    if(!['suggestion','review'].includes(response?.status)||response.requires_manual_confirmation!==true||response.canonical_hint_id!==String(candidate.id)||
       !Number.isSafeInteger(response.expires_at_ms)||response.expires_at_ms<=clock||Number(candidate.correction_count)>0||candidate.local_evidence?.conflict)return null;
    const input=response.evidence,advice=response.suggestion;
    const expected=['schema_version','decision','amount_candidates','selected_candidate_id','currency','direction','evidence_refs','confidence','refusal_reason','merchant_normalized','category','requires_manual_confirmation'].sort();
    if(!advice||JSON.stringify(Object.keys(advice).sort())!==JSON.stringify(expected)||advice.schema_version!==1||advice.requires_manual_confirmation!==true||
       !['suggest','review','reject'].includes(advice.decision)||!SUPPORTED_CURRENCIES.includes(advice.currency)||advice.currency!==input.currency||
       advice.direction!==input.direction||!['expense','income','refund','unknown'].includes(advice.direction)||
       !Number.isInteger(advice.confidence)||advice.confidence<0||advice.confidence>1000||![...CATEGORIES,null].includes(advice.category))return null;
    if(response.status==='suggestion'&&(advice.decision!=='suggest'||advice.confidence<800))return null;
    if(!['none','ambiguous','insufficient_evidence','conflict','non_transaction','unsafe_input'].includes(advice.refusal_reason))return null;
    if(candidate.currency!==input.currency||(candidate.direction&&candidate.direction!=='unknown'&&candidate.direction!==input.direction))return null;
    if(advice.merchant_normalized!==null&&!input.merchant_tokens.includes(advice.merchant_normalized))return null;
    const facts=new Map(input.candidates.map(c=>[c.id,c]));
    if(facts.size!==input.candidates.length||facts.size>6||!Array.isArray(advice.amount_candidates)||advice.amount_candidates.length>6)return null;
    const refs=value=>Array.isArray(value)&&value.length<=6&&new Set(value).size===value.length&&value.every(id=>facts.has(id));
    if(!refs(advice.evidence_refs))return null;
    const seen=new Set();
    for(const amount of advice.amount_candidates){
      if(JSON.stringify(Object.keys(amount).sort())!==JSON.stringify(['candidate_id','amount_minor','currency','role','evidence_refs'].sort()))return null;
      const source=facts.get(amount.candidate_id);if(!source||seen.has(amount.candidate_id)||!Number.isSafeInteger(amount.amount_minor)||amount.amount_minor<=0||amount.amount_minor>1e13||
          source.amount_minor!==amount.amount_minor||source.currency!==amount.currency||source.amount_exponent!==currencyDigits(source.currency)||!ROLES.includes(amount.role)||
          !refs(amount.evidence_refs)||!amount.evidence_refs.includes(amount.candidate_id))return null;
      seen.add(amount.candidate_id);
      const known=source.phrases.includes('余额')?'balance':source.phrases.some(p=>['手续费','服务费'].includes(p))?'fee':source.phrases.some(p=>['优惠','减免','折扣'].includes(p))?'discount':source.phrases.includes('原价')?'original':null;
      if(known&&amount.role!==known)return null;
      if(['actual_paid','actual_received','refund'].includes(amount.role)&&!hasMovementEvidence(source.phrases,advice.direction))return null;
    }
    const selected=advice.amount_candidates.find(c=>c.candidate_id===advice.selected_candidate_id)||null;
    if(advice.selected_candidate_id!==null&&!selected)return null;
    if(advice.decision==='suggest'&&(!selected||advice.refusal_reason!=='none'||!advice.evidence_refs.includes(selected.candidate_id)))return null;
    if(selected){
      if(selected.role!==(advice.direction==='refund'?'refund':advice.direction==='income'?'actual_received':'actual_paid'))return null;
      if(!hasMovementEvidence(facts.get(selected.candidate_id).phrases,advice.direction))return null;
      if(Number(candidate.amount_minor)>0&&Number(candidate.amount_minor)!==selected.amount_minor)return null;
    }
    return {advice,selected};
  }catch{return null;}
}
export const adviceCopy = {
  'suggestion': ["AI建议仅供核对，尚未写账","For review only. No entry has been recorded.","確認用の提案です。まだ記帳されていません。"],
  'review': ["AI仍无法确定，请人工核实","AI couldn’t determine the result. Check it manually.","AI では判断できません。手動で確認してください。"],
  'rejected': ["AI建议不采用，原交易保留","AI suggestion not used. Original transaction kept.","AI の提案は採用されず、元の取引は保持されています。"],
  'evidence_required': ["请先在Android核实页面读取这笔交易的金额候选","First open this transaction in Android’s review screen to load the possible amounts.","先に Android 版の確認画面でこの取引の金額候補を読み込んでください。"],
  'consent_required': ["需先同意发送脱敏候选字段","Consent is required to send the redacted candidate fields.","マスキング済みの候補項目を送信するには同意が必要です。"],
  'running': ["AI正在分析，可稍后刷新","AI analysis in progress. Refresh later.","AI が分析中です。しばらくしてから更新してください。"],
  'disabled': ["AI尚未启用，可继续人工核实","AI isn’t enabled. You can continue the review manually.","AI は無効です。引き続き手動で確認できます。"],
  'rule_determined': ["已有规则证据，继续按原流程处理","Evidence from existing rules is available. Continue the usual review.","既存ルールによる判定根拠があります。通常の手順で続けてください。"],
  'hard_amount_conflict': ["金额证据冲突，请人工核实","The evidence for the amount conflicts. Check it manually.","金額の根拠が一致しません。手動で確認してください。"],
  'timed_out': ["AI请求超时，原交易未改变","AI request timed out. The original transaction is unchanged.","AI へのリクエストがタイムアウトしました。元の取引は変更されていません。"],
  'invalidated': ["来源或授权已变化，旧建议不再采用","The source or authorization changed. The previous suggestion no longer applies.","取得元または許可が変わったため、以前の提案は使用しません。"],
  'failed': ["AI暂不可用，可继续人工核实","AI is unavailable. You can continue the review manually.","現在 AI を利用できません。手動で確認を続けられます。"],
  'invalid': ["AI结果无法核验，请人工核实","The AI result couldn’t be verified. Check it manually.","AI の結果を検証できませんでした。手動で確認してください。"],
  'paused': ["AI 辅助已暂停","AI assistance paused","AI サポートは一時停止中"],
  'manual': ["保留人工核对记账","Manual review and entry are available","手動で確認・記帳できます"],
  'keep': ["AI已暂停，可继续人工核实。","AI is paused. You can still review manually.","AI は一時停止中です。引き続き手動で確認できます。"],
  'disable': ["停用AI授权","Revoke AI authorization","AI の利用許可を取り消す"],
  'food': ["餐饮","Food and drink","食費"],
  'transport': ["交通","Transport","交通費"],
  'shopping': ["购物","Shopping","買い物"],
  'housing': ["居住","Housing","住居費"],
  'health': ["医疗","Medical care","医療費"],
  'education': ["教育","Education","教育費"],
  'entertainment': ["娱乐","Entertainment","娯楽費"],
  'income': ["收入","Income","収入"],
  'transfer': ["转账","Transfer","振替"],
  'refund': ["退款","Refund","返金"],
  'other': ["其他","Other","その他"],
  'amount': ["建议原币金额：{a}{b}{c}","Suggested original amount: {a}{b}{c}","元の通貨での金額候補：{a}{b}{c}"],
  'category': [" · 分类建议："," · Suggested category: ","・カテゴリー候補："],
  'merchant': [" · 商户建议："," · Suggested merchant: ","・加盟店候補："],
  'title': ["AI 辅助判断","AI-assisted review","AI による確認サポート"],
  'enabled': ["已开启脱敏参考 · 须人工确认写账","Redacted suggestions enabled · Confirm manually to record","マスキング済みの候補を使用中・記帳には手動確認が必要です"],
  'optional': ["可选脱敏辅助 · 绝不自动入账","Optional analysis of redacted data · Never records entries automatically","マスキング済みデータの分析は任意です。自動記帳は行いません"],
  'consent': ["仅发送金额、币种和角色词，不发送聊天、姓名或订单号。","Only amounts, currencies and words describing the amounts are sent. Chats, names and order numbers are excluded.","送信するのは金額、通貨、金額の意味を示す語句だけです。チャット、氏名、注文番号は送信しません。"],
  'explain': ["可选AI仅分析脱敏金额候选，建议仍需人工确认。","AI optionally analyzes redacted amount candidates only. You must confirm suggestions yourself.","AI はマスキング済みの金額候補のみを分析します。利用は任意で、提案の採用には手動確認が必要です。"],
  'agree': ["同意并分析","Agree and analyze","同意して分析"],
  'cancel': ["取消","Cancel","キャンセル"],
  'analyze': ["分析候选金额","Analyze possible amounts","金額候補を分析"],
  'enable': ["启用脱敏AI建议","Enable AI suggestions with redacted data","マスキング済みデータで AI 提案を有効にする"],
  'check': ["核对建议","Review suggestion","提案を確認"],
  'stop': ["停用AI建议","Disable AI suggestions","AI 提案を無効にする"],
};
const ui = (key,params) => translate(adviceCopy,key.slice(7),params);
const statusMessages = {
  suggestion: 'advice.suggestion',
  review: 'advice.review',
  rejected: 'advice.rejected',
  evidence_required: 'advice.evidence_required',
  consent_required: 'advice.consent_required',
  running: 'advice.running',
  disabled: 'advice.disabled',
  rule_determined: 'advice.rule_determined',
  hard_amount_conflict: 'advice.hard_amount_conflict',
  timed_out: 'advice.timed_out',
  invalidated: 'advice.invalidated',
  failed: 'advice.failed',
  invalid: 'advice.invalid',
};
export function financeAiMessage(status){
  return Object.hasOwn(statusMessages,status) ? ui(statusMessages[status]) : '';
}
export function financeAiMarkup(id,config,response,consentPending,escape,candidate){
  const key=escape(id);
  if(config?.available!==true){
    return Number(config?.consent?.enabled)===1
      ? `<div class="finance-ai-assistance is-paused">
          <div class="finance-ai-head"><span class="finance-ai-pill" data-tone="warn">${escape(ui('advice.paused'))}</span><span class="finance-ai-hint">${escape(ui('advice.manual'))}</span></div>
          <p class="finance-ai-note">${escape(ui('advice.keep'))}</p>
          <div class="action-row compact finance-ai-actions"><button type="button" class="button-ghost" data-finance-ai-action="disable" data-finance-ai-id="${key}">${escape(ui('advice.disable'))}</button></div>
        </div>`
      : '';
  }
  const enabled=Number(config.consent?.enabled)===1;
  const checked=candidate&&response?financeAiAdvice(response,candidate):null;
  const category = checked?.advice.category ? ui('advice.' + checked.advice.category) : '';
  const details=checked?.selected ? ui('advice.amount',{
    a:formatFinanceMoney(checked.selected.amount_minor,checked.selected.currency),
    b:category ? ui('advice.category')+category : '',
    c:checked.advice.merchant_normalized ? ui('advice.merchant')+checked.advice.merchant_normalized : '',
  }) : '';
  const statusMsg=financeAiMessage(response?.status);
  return `<div class="finance-ai-assistance">
    <div class="finance-ai-head">
      <span class="finance-ai-pill" data-tone="${enabled?'ok':'neutral'}">${escape(ui('advice.title'))}</span>
      <span class="finance-ai-hint">${enabled?ui('advice.enabled'):ui('advice.optional')}</span>
    </div>
    <p class="finance-ai-note">${consentPending?ui('advice.consent'):ui('advice.explain')}</p>
    ${statusMsg?`<p class="finance-ai-status" role="status">${escape(statusMsg)}</p>`:`<p class="finance-ai-status hidden" role="status"></p>`}
    ${details?`<div class="finance-ai-suggestion">${escape(details)}</div>`:''}
    <div class="action-row compact finance-ai-actions">
      ${consentPending
        ? `<button type="button" class="button-primary" data-finance-ai-action="consent" data-finance-ai-id="${key}">${escape(ui('advice.agree'))}</button><button type="button" class="button-ghost" data-finance-ai-action="cancel" data-finance-ai-id="${key}">${escape(ui('advice.cancel'))}</button>`
        : `<button type="button" class="button-secondary" data-finance-ai-action="request" data-finance-ai-id="${key}">${enabled?ui('advice.analyze'):ui('advice.enable')}</button>`}
      ${response?.status==='suggestion'?`<button type="button" class="button-primary" data-finance-ai-action="use" data-finance-ai-id="${key}">${escape(ui('advice.check'))}</button>`:''}
      ${enabled?`<button type="button" class="button-ghost" data-finance-ai-action="disable" data-finance-ai-id="${key}">${escape(ui('advice.stop'))}</button>`:''}
    </div>
  </div>`;
}
/** Fill the existing editor only after explicit adoption; never submits it. */
export function fillFinanceAiEditor(form,result){
  if(!form||!result?.selected)return false;
  if(!form.classList.contains('hidden')){
    for(const field of Array.from(form.elements)){
      const initial=field.tagName==='SELECT'?Array.from(field.options).find(o=>o.defaultSelected)?.value??'':field.defaultValue;
      if(initial!==undefined&&String(field.value)!==String(initial))return false;
    }
  }
  form.classList.remove('hidden');form.elements.currency.value=result.selected.currency;
  form.elements.amount.value=moneyText(result.selected.amount_minor,result.selected.currency);form.elements.direction.value=result.advice.direction;
  if(form.elements.merchant&&!form.elements.merchant.value&&result.advice.merchant_normalized)form.elements.merchant.value=result.advice.merchant_normalized;
  form.elements.amount.focus();return true;
}
