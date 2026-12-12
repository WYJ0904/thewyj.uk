const SUPPORTED_CURRENCIES=['CNY','USD','EUR','HKD','GBP','JPY'];

export const triggers = {
  inbox: '收到站内消息', saved: '新增记账记录', confirmed: '交易已确认',
  review: '记录待核实', category: '交易分类变更',
};
export const fields = {
  category: '消息类别', title: '消息标题', direction: '收支方向', currency: '币种',
  amount: '金额', source: '记账来源', label: '交易分类', time: '触发时间（香港）',
};
export const choices = {
  category: {security:'安全', membership:'会员与支付', sync:'同步', backup:'备份', system:'系统'},
  direction: {income:'收入', expense:'支出', refund:'退款'},
  currency: Object.fromEntries(SUPPORTED_CURRENCIES.map(c => [c,c])),
  source: {manual:'手动', automatic:'自动'},
};
export const operators = {eq:'等于', gt:'大于', lt:'小于', contains:'包含', between:'在时段内'};
export const actions = {notice:'发送站内提醒', done:'通知处理完成', suggest:'建议核对这笔记录'};
export const available = trigger => trigger === 'inbox' ? ['category','title','time'] : ['amount','currency','direction','source','label','time'];
export const operations = key => key === 'amount' ? ['gt','eq','lt'] : key === 'time' ? ['between']
  : ['label','title'].includes(key) ? ['eq','contains'] : ['eq'];

export function check(ok, message='请检查步骤和参数') {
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
    else if (c.field==='time') check(/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(c.value),'请填写时段，例如 09:00-18:00');
    else if (c.field==='amount') {
      let valid=false;
      try { valid=parseMoney(c.value,c.currency)>=0; } catch { valid=false; }
      check(valid,'请按对应币种填写有效金额');
    } else check(c.value.trim(),'请填写比较内容');
  }
  for (const branch of ['yes','no']) {
    check(Array.isArray(rule[branch]) && rule[branch].length<=4 && (branch==='no'||rule.yes.length));
    for (const action of rule[branch]) {
      check(typeof action==='string' && Object.hasOwn(actions,action));
      check(action!=='suggest'||rule.trigger!=='inbox','只有财务记录可生成核对建议');
    }
  }
  check(rule.conditions.length||!rule.no.length,'请先设置条件再添加其他分支');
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
  return [fields[c.field],operators[c.op],choices[c.field]?.[c.value] || c.value || '待填写',c.currency].filter(Boolean).join(' ');
}
export function summary(rule) {
  return [triggers[rule.trigger], rule.conditions.map(describe).join(rule.mode==='all'?' 且 ':' 或 '),
    rule.yes.map(a=>actions[a]).join(' → '),rule.no.length?'否则 '+rule.no.map(a=>actions[a]).join(' → '):''].filter(Boolean).join(' → ');
}
