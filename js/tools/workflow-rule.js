import { translate } from '../core/locale.js?release=20261219-aeris-task62-fluid-navigation';
export const ruleCopy = {
  'inbox': ["收到站内消息","In-app message received","サイト内メッセージを受信"],
  'saved': ["新增记账记录","Ledger entry added","家計簿に記録を追加"],
  'confirmed': ["交易已确认","Transaction confirmed","取引を確定"],
  'review': ["记录待核实","Entry needs review","記録が確認待ち"],
  'categoryChanged': ["交易分类变更","Transaction category changed","取引カテゴリを変更"],
  'category': ["消息类别","Message category","メッセージの種類"],
  'title': ["消息标题","Message title","メッセージのタイトル"],
  'direction': ["收支方向","Income or expense","収支区分"],
  'currency': ["币种","Currency","通貨"],
  'amount': ["金额","Amount","金額"],
  'source': ["记账来源","Entry source","記帳元"],
  'label': ["交易分类","Transaction category","取引カテゴリ"],
  'time': ["触发时间（香港）","Trigger time (Hong Kong)","実行条件の時刻（香港）"],
  'security': ["安全","Security","セキュリティ"],
  'membership': ["会员与支付","Membership and payments","会員情報と決済"],
  'sync': ["同步","Sync","同期"],
  'backup': ["备份","Backup","バックアップ"],
  'system': ["系统","System","システム"],
  'income': ["收入","Income","収入"],
  'expense': ["支出","Expense","支出"],
  'refund': ["退款","Refund","返金"],
  'manual': ["手动","Manual","手動"],
  'automatic': ["自动","Automatic","自動"],
  'eq': ["等于","equals","等しい"],
  'gt': ["大于","greater than","より大きい"],
  'lt': ["小于","less than","より小さい"],
  'contains': ["包含","contains","含む"],
  'between': ["在时段内","within time range","時間帯内"],
  'notice': ["发送站内提醒","Send an in-app reminder","サイト内リマインダーを送信"],
  'done': ["通知处理完成","Notify when done","処理完了を通知"],
  'suggest': ["建议核对这笔记录","Suggest reviewing this entry","この記録の確認を提案"],
  'check': ["请检查步骤和参数","Check the steps and settings.","手順とパラメータを確認してください"],
  'period': ["请填写时段，例如 09:00-18:00","Enter a time range, e.g. 09:00-18:00.","時間帯を入力してください（例：09:00-18:00）"],
  'money': ["请按对应币种填写有效金额","Enter a valid amount for the selected currency.","通貨に合った正しい金額を入力してください"],
  'comparison': ["请填写比较内容","Enter a value to compare.","比較する値を入力してください"],
  'suggestion': ["只有财务记录可生成核对建议","Only ledger entries can trigger review suggestions.","確認の提案は家計簿の記録にのみ利用できます"],
  'branch': ["请先设置条件再添加其他分支","Set conditions before adding another branch.","条件を設定してから別の分岐を追加してください"],
  'missing': ["待填写","Value required","未入力"],
  'and': [" 且 "," and "," かつ "],
  'or': [" 或 "," or "," または "],
  'otherwise': ["否则 ","Otherwise: ","それ以外："],
};
const ui = id => translate(ruleCopy, id.slice(5));
const SUPPORTED_CURRENCIES=['CNY','USD','EUR','HKD','GBP','JPY'];

export const triggers = {
  get inbox(){return ui('rule.inbox')}, get saved(){return ui('rule.saved')}, get confirmed(){return ui('rule.confirmed')},
  get review(){return ui('rule.review')}, get category(){return ui('rule.categoryChanged')},
};
export const fields = {
  get category(){return ui('rule.category')}, get title(){return ui('rule.title')}, get direction(){return ui('rule.direction')}, get currency(){return ui('rule.currency')},
  get amount(){return ui('rule.amount')}, get source(){return ui('rule.source')}, get label(){return ui('rule.label')}, get time(){return ui('rule.time')},
};
export const choices = {
  category: {get security(){return ui('rule.security')}, get membership(){return ui('rule.membership')}, get sync(){return ui('rule.sync')}, get backup(){return ui('rule.backup')}, get system(){return ui('rule.system')}},
  direction: {get income(){return ui('rule.income')}, get expense(){return ui('rule.expense')}, get refund(){return ui('rule.refund')}},
  currency: Object.fromEntries(SUPPORTED_CURRENCIES.map(c => [c,c])),
  source: {get manual(){return ui('rule.manual')}, get automatic(){return ui('rule.automatic')}},
};
export const operators = {get eq(){return ui('rule.eq')}, get gt(){return ui('rule.gt')}, get lt(){return ui('rule.lt')}, get contains(){return ui('rule.contains')}, get between(){return ui('rule.between')}};
export const actions = {get notice(){return ui('rule.notice')}, get done(){return ui('rule.done')}, get suggest(){return ui('rule.suggest')}};
export const available = trigger => trigger === 'inbox' ? ['category','title','time'] : ['amount','currency','direction','source','label','time'];
export const operations = key => key === 'amount' ? ['gt','eq','lt'] : key === 'time' ? ['between']
  : ['label','title'].includes(key) ? ['eq','contains'] : ['eq'];

export function check(ok, message=ui('rule.check')) {
  if (!ok) throw new RuleError(message);
}
export class RuleError extends Error {}
export function keys(value, expected) {
  check(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === expected.length && expected.every(k => Object.hasOwn(value,k)));
}
export function validateRule(rule, template=false, parseMoney) {
  keys(rule,['schema_version','trigger','mode','conditions','yes','no']);
  check(rule.schema_version === 2 && typeof rule.trigger==='string' && Object.hasOwn(triggers,rule.trigger));
  check(['all','any'].includes(rule.mode) && Array.isArray(rule.conditions) && rule.conditions.length<=8);
  for (const c of rule.conditions) {
    keys(c, c.field==='amount' ? ['field','op','value','currency'] : ['field','op','value']);
    check(available(rule.trigger).includes(c.field) && operations(c.field).includes(c.op));
    check(typeof c.value==='string' && c.value.length<=80);
    if (c.field==='amount') check(SUPPORTED_CURRENCIES.includes(c.currency));
    if (choices[c.field]) check(Object.hasOwn(choices[c.field],c.value));
    else if (template) check(c.value==='');
    else if (c.field==='time') check(/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(c.value),ui('rule.period'));
    else if (c.field==='amount') {
      let valid=false;
      try { valid=parseMoney(c.value,c.currency)>=0; } catch { valid=false; }
      check(valid,ui('rule.money'));
    } else check(c.value.trim(),ui('rule.comparison'));
  }
  for (const branch of ['yes','no']) {
    check(Array.isArray(rule[branch]) && rule[branch].length<=4 && (branch==='no'||rule.yes.length));
    for (const action of rule[branch]) {
      check(typeof action==='string' && Object.hasOwn(actions,action));
      check(action!=='suggest'||rule.trigger!=='inbox',ui('rule.suggestion'));
    }
  }
  check(rule.conditions.length||!rule.no.length,ui('rule.branch'));
  return rule;
}

export function evaluate(rule, event, parseMoney) {
  const results=rule.conditions.map(c=>{
    if (c.field==='amount') {
      if (event.currency!==c.currency || !Number.isSafeInteger(event.amount)) return false;
      const n=parseMoney(c.value,c.currency);
      return c.op==='gt' ? event.amount>n : c.op==='lt' ? event.amount<n : event.amount===n;
    }
    const value=event[c.field];
    if (c.field==='time') {
      const [start,end]=c.value.split('-');
      return start<=end ? value>=start && value<=end : value>=start || value<=end;
    }
    return c.op==='contains' ? value?.includes(c.value)===true : value===c.value;
  });
  return (!results.length || (rule.mode==='all' ? results.every(Boolean) : results.some(Boolean))) ? 'yes' : 'no';
}

export function describe(c) {
  return [fields[c.field],operators[c.op],choices[c.field]?.[c.value] || c.value || ui('rule.missing'),c.currency].filter(Boolean).join(' ');
}
export function summary(rule) {
  return [triggers[rule.trigger], rule.conditions.map(describe).join(rule.mode==='all'?ui('rule.and'):ui('rule.or')),
    rule.yes.map(a=>actions[a]).join(' → '),rule.no.length?ui('rule.otherwise')+rule.no.map(a=>actions[a]).join(' → '):''].filter(Boolean).join(' → ');
}
