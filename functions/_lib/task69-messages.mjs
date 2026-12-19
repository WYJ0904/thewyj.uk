const translations = {
  zh: {
    title: '资源扣费', due: '应收', paid: '实收', refund: '已退', cost: '供应商成本', estimated: '估算', actual: '实际',
    states: ['已报价','预占中','已预占','准备调用','已发出','结算中','释放中','退款中','已结算','已释放','已过期','已拒绝','已退款'],
    help: 'Aeris 普通用户按成本的 2 倍计费，付费会员按 1.6 倍。固定容量和周期扩容一律按 2 倍。DS 独立按当前最高档或峰值价的 2 倍计费。缓存按标准用量计算。失败或取消只收取有成本凭证的用量。自动扣费默认开启，可关闭。各产品单独设置总上限，设为 0 时免费额度用完即停止。免费用量不占上限。',
    errors: ['已关闭自动扣费','已达消费上限','余额不足','正在核对扣费，请勿重复操作','暂时无法计费'],
  },
  en: {
    title: 'Resource charge', due: 'Due', paid: 'Charged', refund: 'Refunded', cost: 'Supplier cost', estimated: 'estimated', actual: 'actual',
    states: ['Quoted','Reserving','Reserved','Dispatching','Dispatched','Settling','Releasing','Refunding','Settled','Released','Expired','Declined','Refunded'],
    help: 'Aeris charges twice the cost, or 1.6 times for paid members. Fixed capacity and recurring storage packs always cost twice the supplier rate. DS charges twice the highest current tier or peak rate. Cache hits use standard rates. Failed or cancelled usage requires proof of supplier cost. Automatic charging is on by default and can be turned off. Each product has its own cap. Free usage is excluded. A zero cap stops paid use.',
    errors: ['Automatic charging is off','Spending limit reached','Insufficient funds','Checking the charge. Do not submit again.','Billing is unavailable'],
  },
  ja: {
    title: 'リソース利用料', due: '請求額', paid: '引落額', refund: '返金額', cost: '仕入原価', estimated: '推定', actual: '実績',
    states: ['見積済み','仮押さえ中','仮押さえ済み','送信準備中','送信済み','精算中','解除中','返金中','精算済み','解除済み','期限切れ','拒否','返金済み'],
    help: 'Aeris は原価の2倍、有料会員は1.6倍です。固定容量と定期追加パックは一律2倍です。DS は現行の最高区分またはピーク料金の2倍です。キャッシュは通常利用と同額です。失敗・キャンセル時は原価の発生を確認できた分のみ請求します。自動引き落としは初期設定で有効ですが、無効にできます。上限は製品ごとに設定し、無料分は含みません。0にすると無料枠を使い切った時点で停止します。',
    errors: ['自動引き落としは無効です','利用上限に達しました','残高が不足しています','請求を確認中です。再送信しないでください。','現在は課金できません'],
  },
};
const states = 'quoted reserving reserved dispatching dispatched settling releasing refunding settled released expired declined refunded'.split(' ');
const money = n => 'CNY ' + (BigInt(n) / 1000000n) + '.' + String(n % 1000000).padStart(6, '0');
const copy = locale => Object.hasOwn(translations, locale) ? translations[locale] : translations.zh;
export const billingHelp = locale => copy(locale).help;
export function billingError(locale, code) {
  const index = ['AUTOMATIC_OFF','SPENDING_LIMIT','INSUFFICIENT_FUNDS','WALLET_UNKNOWN'].indexOf(code);
  return copy(locale).errors[index === -1 ? 4 : index];
}

export function describeCharge(locale, row) {
  const t = copy(locale);
  const result = row.result ?? row.quote.estimate;
  const body = [row.product === 'ds' ? 'DS' : 'Aeris', t.states[states.indexOf(row.state)],
    t.cost + ' (' + t[result.costKind] + ') ' + money(result.costMicros),
    t.due + ' ' + money(result.dueMicros), t.paid + ' ' + money(row.collected), t.refund + ' ' + money(row.refunded)];
  return { title: t.title, body: body.join(' · ') };
}
