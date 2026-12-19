import { translate } from '../core/locale.js?release=20261219-aeris-task62-fluid-navigation';
import { t } from '../core/i18n.js?release=20261219-aeris-task62-fluid-navigation';
import { displayLanguage } from '../core/locale.js?release=20261219-aeris-task62-fluid-navigation';
import { randomId as capabilityRandomId } from "../core/capabilities.js?release=20261219-aeris-task62-fluid-navigation";
import { referenceValue, SUPPORTED_CURRENCIES, currencyDigits } from "./money.js?release=20261219-aeris-task62-fluid-navigation";

export const moneyUICopy = {
  'missing': ["缺少交易日历史汇率","No rate for the transaction date","取引日の為替レートがありません"],
  'expired': ["历史汇率已过期","Historical rate expired","過去の為替レートが期限切れです"],
  'jpy': ["日元金额单位待复核","Check the JPY unit","日本円の金額単位を確認してください"],
  'unsupported': ["币种不受支持","Unsupported currency","未対応の通貨です"],
  'overflow': ["金额超出精确范围","Amount outside exact range","金額が正確に扱える範囲を超えています"],
  'snapshot': ["汇率快照与账目不一致","Rate snapshot differs from the ledger entry","保存済みレートが記帳内容と一致しません"],
  'date': ["汇率日期与交易日期不符","Rate and transaction dates differ","レートの日付と取引日が一致しません"],
  'pair': ["汇率币种对无效","Invalid currency pair","通貨ペアが無効です"],
  'amount': ["金额","Amount","金額"],
  'budget': ["预算金额","Budget amount","予算額"],
  'currency': ["请选择支持的{label}币种","{label}: choose a supported currency.","{label}に対応する通貨を選択してください"],
  'required': ["请输入{label}","{label} is required.","{label}を入力してください"],
  'numeric': ["请输入纯数字的有效{label}","{label}: enter a valid number.","{label}を正しい数値で入力してください"],
  'noDecimals': ["{label}日元不支持小数位","{label}: use whole yen only.","{label}は日本円のため小数を入力できません"],
  'digits': ["{label}最多支持两位小数","{label}: use at most two decimal places.","{label}は小数第2位まで入力できます"],
  'maximum': ["{label}超出系统最大上限（最高支持 1000 亿{unit}）","{label} exceeds the system limit of 100 billion{unit}.","{label}が上限の1,000億{unit}を超えています"],
  'positive': ["请输入大于 0 的有效{label}","{label} must be greater than zero.","{label}は0より大きい値で入力してください"],
  'changed': ["财务页面已切换","Ledger view changed.","家計簿の画面が切り替わりました"],
  'prefsError': ["币种设置暂时无法读取：{error}","Could not load currency settings: {error}","通貨設定を読み込めません：{error}"],
  'retry': ["请稍后重试","Try again later.","しばらくしてからお試しください"],
  'saving': ["正在保存币种设置…","Saving currency settings…","通貨設定を保存中…"],
  'wait': ["币种设置尚未从云端读取","Currency settings have not loaded from the cloud yet.","クラウドからの通貨設定の取得がまだ完了していません"],
  'savedDefault': ["已保存。未标明币种的通知将暂按 {currency} 记录，并保留“默认币种待复核”标记。","Saved. Notifications without an explicit currency will temporarily use {currency} and remain flagged for currency review.","保存しました。通貨の記載がない通知は一時的に{currency}で記録し、既定通貨の要確認マークを残します。"],
  'saved': ["币种设置已保存。","Currency settings saved.","通貨設定を保存しました。"],
  'conflict': ["币种设置已在另一设备更新，已重新读取最新设置，请确认后再修改。","Currency settings changed on another device. Review the refreshed settings before editing.","別の端末で通貨設定が変更されました。最新の設定を読み込んだので、確認してから編集してください。"],
  'saveError': ["币种设置保存失败：{error}","Could not save currency settings: {error}","通貨設定を保存できません：{error}"],
  'rates': ["参考汇率暂时无法读取，外币账目保持原币显示：{error}","Reference rates unavailable. Entries remain in their original currencies. {error}","参考レートを取得できないため、元の通貨で表示します。{error}"],
  'part': ["{reason} {count} 笔","{reason}: {count}","{reason} {count}件"],
  'excluded': ["{count} 笔未计入合计（{reasons}），原币金额保持不变。","Entries excluded from totals: {count} ({reasons}). Original amounts are unchanged.","合計から{count}件を除外しました（{reasons}）。元の通貨の金額に変更はありません。"],
  'range': ["超出精确显示范围","Outside exact display range","正確に表示できる範囲外です"],
  'minor': ["{currency} {value} 最小单位（超出精确显示范围）","{currency} {value} in minor units (outside exact display range)","{currency} {value} 最小通貨単位（正確に表示できる範囲外）"],
  'scope': ["{scope} · 全部 {count} 笔","{scope} · Total entries: {count}","{scope}・全{count}件"],
  'showAll': ["已显示全部月份账目；收支与分类统计仍按 {month} 计算，预算沿用其设置周期。","Showing all months. Income, expenses and categories still use {month}. Budgets follow their own periods.","全月の記録を表示しています。収支とカテゴリの集計は{month}が対象です。予算は設定した期間を使用します。"],
  'oneMonth': ["当前只显示 {month}，全部月份共 {count} 笔；可在下面查看历史。","Showing {month}. Total entries across all months: {count}. View history below.","{month}のみ表示しています。全期間で{count}件あります。下で履歴を確認できます。"],
  'history': ["全部月份 / 历史账目（{count}）","All months / History ({count})","全期間の履歴（{count}件）"],
  'month': ["按 {month} 查看","View {month}","{month}を表示"],
  'choose': ["选择历史月份","Choose a past month","過去の月を選択"],
  'count': ["{count} 笔","Entries: {count}","{count}件"],
  'byCurrency': ["{code}：收入 {income} · 支出 {expense} · 退款 {refund}","{code}: Income {income} · Expenses {expense} · Refunds {refund}","{code}：収入 {income}・支出 {expense}・返金 {refund}"],
  'original': ["原币分组 · {rows}","By original currency · {rows}","元の通貨別・{rows}"],
  'note': ["走势图按 {currency} 历史参考汇率折算，另有 {count} 笔缺少汇率快照的记录未计入曲线。","The chart uses historical reference rates in {currency}. Entries excluded due to missing rate snapshots: {count}.","グラフは過去の参考レートで{currency}に換算しています。レートの記録がない{count}件は含まれていません。"],
  'over': ["超出 {value}","Over by {value}","{value}超過"],
  'remaining': ["剩余 {value}","{value} left","残り{value}"],
  'spent': ["已用 {value}","Used: {value}","使用済み {value}"],
  'percent': ["已使用 {rate}","{rate} used","{rate}使用済み"],
  'retained': ["本账户仍保留 {count} 笔有效历史账目，未做任何删除。","This account still has {count} active entries. Nothing was deleted.","このアカウントには有効な記録が{count}件あります。削除された項目はありません。"],
  'empty': ["{month} 暂无账目，其他月份共有 {count} 笔历史记录","No entries for {month}. Entries in other months: {count}.","{month}の記録はありません。ほかの月に{count}件あります。"],
  'other': ["查看全部月份（{count}）","View all months ({count})","全期間を表示（{count}件）"],
  'hold': [" · 预授权"," · Preauthorization","・仮承認"],
  'review': [" · 待复核币种"," · Currency unverified","・通貨の確認が必要"],
  'android': [" · Android 自动识别"," · Detected on Android","・Androidで自動認識"],
  'sync': [" · 等待同步"," · Pending sync","・同期待ち"],
  'deleted': [" · 已删除"," · Deleted","・削除済み"],
  'restore': ["恢复","Restore","復元"],
  'edit': ["编辑","Edit","編集"],
  'membership': ["需要财务会员","Ledger membership required","家計簿プランが必要です"],
  'retainedData': ["财务数据仍保留，重新开通后可继续使用。 ","Your data is preserved. Renew to continue.","データは保持されます。再加入すると利用を再開できます。"],
  'localData': ["财务数据仍保留在本机和云端，重新开通后可继续使用。 ","Your data is preserved on this device and in the cloud. Renew to continue.","データは端末とクラウドに保持されます。再加入すると利用を再開できます。"],
  'queue': ["本机待同步操作过多，请先联网完成同步","Too many local actions are pending. Reconnect to finish syncing.","同期待ちの操作が多すぎます。接続して同期を完了してください"],
  'expiredPlan': ["当前会员不包含财务账本或权益已到期","Your plan does not include the ledger or access has expired.","現在のプランに家計簿が含まれていないか、期限が切れています"],
  'otherDevice': ["另一台设备已修改相关数据","Related data changed on another device.","別の端末で関連データが変更されました"],
  'failed': ["同步失败，请稍后重试","Sync failed. Try again later.","同期できませんでした。しばらくしてからお試しください"],
  'editWait': ["已记账，正在等待云端同步；同步完成后可编辑。","Entry saved. You can edit it once cloud sync finishes.","記帳済みです。クラウド同期の完了後に編集できます。"],
  'deleteWait': ["已记账，正在等待云端同步；同步完成后可删除。","Entry saved. You can delete it once cloud sync finishes.","記帳済みです。クラウド同期の完了後に削除できます。"],
  'name': ["请输入分类名称","Enter a category name.","カテゴリ名を入力してください"],
  'duplicate': ["已有同名分类","A category with that name already exists.","同名のカテゴリがあります"],
  'both': ["收入和支出","Income and expenses","収入と支出"],
  'noCategories': ["还没有自定义分类。","No custom categories yet.","カスタムカテゴリはまだありません。"],
  'period': [" 至 "," to "," 〜 "],
  'plan': ["财务会员 8 CNY/月；全功能会员已自动包含。 ","Ledger membership costs 8 CNY per month and is included with all-access membership.","家計簿プランは月額8 CNYです。全機能プランには含まれています。"],
};
const fxText = (id, params) => id.startsWith('moneyUI.')
  ? translate(moneyUICopy, id.slice(8), params) : t(id,params);
// Authorization holds/releases are lifecycle controls, never real spending.
const AUTHORIZATION_CONTROL_STATES = new Set(["pending_authorization", "authorization_release", "authorization_expired"]);
const AUTHORIZATION_CONTROL_DIRECTIONS = new Set(["authorization_release", "authorization_expired"]);
export function isAuthorizationControl(item) {
  return AUTHORIZATION_CONTROL_STATES.has(item?.reconciliation_state) || AUTHORIZATION_CONTROL_DIRECTIONS.has(item?.direction);
}
const MAX_SAFE_MINOR = BigInt(Number.MAX_SAFE_INTEGER);
const UNCONVERTED_LABELS = Object.freeze({
  get missing_historical_rate(){return fxText('moneyUI.missing')},
  get fx_rate_expired(){return fxText('moneyUI.expired')},
  get currency_unit_review_required(){return fxText('moneyUI.jpy')},
  get currency_unsupported(){return fxText('moneyUI.unsupported')},
  get amount_overflow(){return fxText('moneyUI.overflow')},
  get fx_snapshot_mismatch(){return fxText('moneyUI.snapshot')},
  get fx_date_mismatch(){return fxText('moneyUI.date')},
  get fx_pair_invalid(){return fxText('moneyUI.pair')},
});
function supportedCurrency(value) {
  return SUPPORTED_CURRENCIES.includes(value);
}
function safeMinorNumber(value) {
  return value <= MAX_SAFE_MINOR && value >= -MAX_SAFE_MINOR ? Number(value) : null;
}
const SCHEMA_VERSION = 1;
const MAX_LOCAL_TRANSACTIONS = 5000;
const MAX_PENDING_OPERATIONS = 500;
const CLIENT_PAGE_SIZE = 100;
const SYNC_BATCH_SIZE = 80;
const VALID_DIRECTIONS = new Set(["income", "expense", "refund"]);
const VALID_ENTITY_KINDS = new Set(["transaction", "category", "budget"]);
const ENTITY_COLLECTION_KEYS = Object.freeze({
  transaction: "transactions",
  category: "categories",
  budget: "budgets",
});

function safeJson(value, fallback) {
  try {
    const parsed = JSON.parse(String(value || ""));
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch (_) {
    return fallback;
  }
}

function safeText(value, maximum = 500) {
  return String(value || "").trim().slice(0, maximum);
}

function randomId(prefix) {
  return `${prefix}:${capabilityRandomId()}`;
}


function timestamp() {
  return new Date().toISOString();
}

function monthKey(value = Date.now()) {
  const date = new Date(Number(value));
  if (!Number.isFinite(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** Ledger navigation only; statistics keep their separately selected month. */
export function financeLedgerMonths(transactions, status = "active") {
  const counts = new Map();
  for (const item of transactions || []) {
    if (status !== "all" && item.status !== status) continue;
    const month = monthKey(item.occurred_at_ms);
    if (month) counts.set(month, (counts.get(month) || 0) + 1);
  }
  return [...counts].sort(([a], [b]) => b.localeCompare(a)).map(([month, count]) => ({month, count}));
}

function localDateKey(value = Date.now()) {
  const date = new Date(Number(value));
  if (!Number.isFinite(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function monthBounds(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(value || ""));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 1000 || year > 9999 || month < 1 || month > 12) return null;
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);
  const last = new Date(year, month, 0);
  const endDate = `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, "0")}-${String(last.getDate()).padStart(2, "0")}`;
  return { startMs: start.getTime(), endMs: end.getTime(), startDate: `${match[1]}-${match[2]}-01`, endDate };
}

export function validateAmountText(value, label = fxText('moneyUI.amount'), currency = "CNY") {
  let digits;
  try { digits = currencyDigits(currency); }
  catch (_) { return { valid: false, message: fxText('moneyUI.currency',{label}), amountMinor: 0 }; }
  const input = String(value || "").trim();
  // All three supported display languages use comma grouping and a decimal point.
  const text = /^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(input) ? input.replaceAll(",", "") : input;
  if (!text) {
    return { valid: false, message: fxText('moneyUI.required',{label}), amountMinor: 0 };
  }
  if (!/^[0-9]+(?:\.[0-9]+)?$/.test(text)) {
    return { valid: false, message: fxText('moneyUI.numeric',{label}), amountMinor: 0 };
  }
  const [whole, fraction = ""] = text.split(".");
  if (digits === 0 && fraction.length) {
    return { valid: false, message: fxText('moneyUI.noDecimals',{label}), amountMinor: 0 };
  }
  if (fraction.length > digits) {
    return { valid: false, message: fxText('moneyUI.digits',{label}), amountMinor: 0 };
  }
  const limitMessage = fxText('moneyUI.maximum',{label,unit:displayLanguage()==='zh-CN' && currency==='CNY'?'元':' '+currency});
  if (whole.replace(/^0+(?=\d)/, "").length > 11) {
    return { valid: false, message: limitMessage, amountMinor: 0 };
  }
  const factor = 10n ** BigInt(digits);
  const exact = BigInt(whole) * factor + BigInt(fraction.padEnd(digits, "0") || "0");
  if (exact <= 0n) {
    return { valid: false, message: fxText('moneyUI.positive',{label}), amountMinor: 0 };
  }
  if (exact > 100_000_000_000n * factor) {
    return { valid: false, message: limitMessage, amountMinor: 0 };
  }
  return { valid: true, message: "", amountMinor: Number(exact), amountExponent: digits, currency };
}

export function amountTextToMinor(value, currency = "CNY") {
  const res = validateAmountText(value, fxText('moneyUI.amount'), currency);
  return res.valid ? res.amountMinor : 0;
}

function normalizeTransaction(value) {
  if (!value || typeof value !== "object") return null;
  const id = safeText(value.id, 80);
  const direction = safeText(value.direction, 16).toLowerCase();
  const amountMinor = Number(value.amount_minor);
  const occurredAt = Number(value.occurred_at_ms);
  if (!/^[A-Za-z0-9._:-]{8,80}$/.test(id) || !VALID_DIRECTIONS.has(direction)
      || !Number.isSafeInteger(amountMinor) || amountMinor <= 0
      || !Number.isSafeInteger(occurredAt) || occurredAt <= 0) return null;
  const currency = /^[A-Z]{3}$/.test(String(value.currency || "CNY")) ? String(value.currency || "CNY") : "CNY";
  const exponent = value.amount_exponent === 0 || value.amount_exponent === 2 ? value.amount_exponent : null;
  // Historical JPY rows without a verified zero exponent stay in unit review;
  // they are never reinterpreted or folded into totals.
  const unitStatus = value.money_unit_status === "review_required" || value.money_unit_status === "verified"
    ? value.money_unit_status
    : currency === "JPY" ? (exponent === 0 ? "verified" : "review_required") : "";
  const decisionSource = safeText(value.currency_decision_source, 32);
  return {
    ...(exponent !== null ? { amount_exponent: exponent } : {}),
    ...(unitStatus ? { money_unit_status: unitStatus } : {}),
    ...(decisionSource ? {
      currency_review_required: value.currency_review_required === true || value.currency_review_required === 1,
      currency_decision_source: decisionSource,
    } : {}),
    id,
    direction,
    amount_minor: amountMinor,
    currency,
    category_id: safeText(value.category_id, 80),
    merchant: safeText(value.merchant, 160),
    counterparty: safeText(value.counterparty, 160),
    note: safeText(value.note, 500),
    occurred_at_ms: occurredAt,
    source_kind: safeText(value.source_kind || "manual", 24),
    reconciliation_state: safeText(value.reconciliation_state || "confirmed", 24),
    status: value.status === "deleted" ? "deleted" : "active",
    revision: Math.max(0, Number(value.revision) || 0),
    sync_version: Math.max(0, Number(value.sync_version) || 0),
    created_at: safeText(value.created_at, 40),
    updated_at: safeText(value.updated_at, 40),
    deleted_at: safeText(value.deleted_at, 40),
    native_notification_event_id: safeText(value.native_notification_event_id, 80),
    native_notification_pending: value.native_notification_pending === true,
    notification_event_ids: Array.isArray(value.notification_event_ids) ? value.notification_event_ids.map(id => safeText(id, 80)).filter(Boolean) : [],
  };
}

function normalizeCategory(value) {
  if (!value || typeof value !== "object") return null;
  const id = safeText(value.id, 80);
  const name = safeText(value.name, 80);
  if (!/^[A-Za-z0-9._:-]{8,80}$/.test(id) || !name) return null;
  return {
    id,
    name,
    applies_to: ["income", "expense", "both"].includes(value.applies_to) ? value.applies_to : "both",
    color: /^#[0-9A-Fa-f]{6}$/.test(String(value.color || "")) ? value.color : "#2563eb",
    status: value.status === "deleted" ? "deleted" : "active",
    revision: Math.max(0, Number(value.revision) || 0),
    sync_version: Math.max(0, Number(value.sync_version) || 0),
    updated_at: safeText(value.updated_at, 40),
    deleted_at: safeText(value.deleted_at, 40),
  };
}

function normalizeBudget(value) {
  if (!value || typeof value !== "object") return null;
  const id = safeText(value.id, 80);
  const amountMinor = Number(value.amount_minor);
  if (!/^[A-Za-z0-9._:-]{8,80}$/.test(id) || !Number.isSafeInteger(amountMinor) || amountMinor <= 0) return null;
  return {
    id,
    category_id: safeText(value.category_id, 80),
    period_type: ["daily", "monthly", "yearly", "custom"].includes(value.period_type) ? value.period_type : "monthly",
    amount_minor: amountMinor,
    currency: /^[A-Z]{3}$/.test(String(value.currency || "CNY")) ? String(value.currency || "CNY") : "CNY",
    starts_on: safeText(value.starts_on, 10),
    ends_on: safeText(value.ends_on, 10),
    status: value.status === "deleted" ? "deleted" : "active",
    revision: Math.max(0, Number(value.revision) || 0),
    sync_version: Math.max(0, Number(value.sync_version) || 0),
    updated_at: safeText(value.updated_at, 40),
    deleted_at: safeText(value.deleted_at, 40),
  };
}

function entityNormalizer(kind) {
  if (kind === "transaction") return normalizeTransaction;
  if (kind === "category") return normalizeCategory;
  if (kind === "budget") return normalizeBudget;
  return () => null;
}

export function financeCollectionKey(kind) {
  return ENTITY_COLLECTION_KEYS[String(kind || "")] || "";
}

function financeCollection(store, kind) {
  const key = financeCollectionKey(kind);
  const collection = key ? store?.[key] : null;
  return collection && typeof collection === "object" ? collection : null;
}

function normalizeOperation(value) {
  if (!value || typeof value !== "object") return null;
  const operationId = safeText(value.operation_id, 80);
  const entityId = safeText(value.entity_id, 80);
  if (!/^[A-Za-z0-9._:-]{8,80}$/.test(operationId) || !/^[A-Za-z0-9._:-]{8,80}$/.test(entityId)) return null;
  const type = safeText(value.type, 40);
  if (!/^(transaction|category|budget)\.(upsert|delete|restore)$/.test(type)) return null;
  return {
    operation_id: operationId,
    type,
    entity_id: entityId,
    base_revision: Math.max(0, Number(value.base_revision) || 0),
    ...(type.endsWith(".upsert") ? { payload: value.payload && typeof value.payload === "object" ? value.payload : {} } : {}),
    queued_at_ms: Math.max(0, Number(value.queued_at_ms) || Date.now()),
  };
}

function emptyStore(accountId, deviceId) {
  return {
    schema_version: SCHEMA_VERSION,
    account_id: String(accountId || ""),
    device_id: deviceId,
    server_version: 0,
    hydrated: false,
    notification_identity_hydrated: false,
    transactions: {},
    categories: {},
    budgets: {},
    pending: [],
    last_sync_at: "",
    last_error: "",
  };
}

function normalizeStore(value, accountId, deviceId) {
  const source = value && typeof value === "object" ? value : {};
  if (String(source.account_id || "") !== String(accountId || "")) return emptyStore(accountId, deviceId);
  const result = emptyStore(accountId, safeText(source.device_id, 80) || deviceId);
  result.server_version = Math.max(0, Number(source.server_version) || 0);
  result.hydrated = Boolean(source.hydrated);
  result.notification_identity_hydrated = source.notification_identity_hydrated === true;
  for (const [kind, normalizer] of [["transactions", normalizeTransaction], ["categories", normalizeCategory], ["budgets", normalizeBudget]]) {
    const items = source[kind] && typeof source[kind] === "object" ? Object.values(source[kind]) : [];
    for (const item of items.slice(0, kind === "transactions" ? MAX_LOCAL_TRANSACTIONS : 1000)) {
      const clean = normalizer(item);
      if (clean) result[kind][clean.id] = clean;
    }
  }
  result.pending = Array.isArray(source.pending)
    ? source.pending.map(normalizeOperation).filter(Boolean).slice(-MAX_PENDING_OPERATIONS)
    : [];
  result.last_sync_at = safeText(source.last_sync_at, 40);
  result.last_error = safeText(source.last_error, 240);
  return result;
}

/**
 * Exact per-currency totals plus an optional reference projection.
 * Original minor units of different currencies are never added together: an
 * item only contributes to the display total when it is in the display
 * currency or carries a valid historical reference snapshot. Everything else
 * is reported in `unconverted`. Single-currency results keep the legacy shape.
 */
export function calculateFinanceSummary(transactions, options = {}) {
  const bounds = options.month ? monthBounds(options.month) : null;
  const active = (Array.isArray(transactions) ? transactions : []).filter((item) => {
    if (!item || item.status === "deleted" || isAuthorizationControl(item)) return false;
    if (!bounds) return true;
    return item.occurred_at_ms >= bounds.startMs && item.occurred_at_ms < bounds.endMs;
  });
  const summary = { income_minor: 0, expense_minor: 0, refund_minor: 0, balance_minor: 0, count: active.length };
  const currencies = [...new Set(active.map((item) => item.currency || "CNY"))];
  const quote = options.display_currency || (currencies.length === 1 ? currencies[0] : "CNY");
  const unconverted = [];
  const byCurrency = {};
  const exact = { income_minor: 0n, expense_minor: 0n, refund_minor: 0n };
  for (const item of active) {
    const currency = item.currency || "CNY";
    const key = `${item.direction}_minor`;
    const bucket = byCurrency[currency] ||= { income_minor: 0n, expense_minor: 0n, refund_minor: 0n };
    if (Object.hasOwn(bucket, key) && Number.isSafeInteger(item.amount_minor)) bucket[key] += BigInt(item.amount_minor);
    const value = referenceValue(item.currency ? item : { ...item, currency }, quote, options);
    if (value.status !== "same_currency" && value.status !== "reference") {
      unconverted.push({ id: item.id, currency, reason: value.status });
      continue;
    }
    if (Object.hasOwn(exact, key)) exact[key] += BigInt(value.amount_minor);
  }
  exact.balance_minor = exact.income_minor + exact.refund_minor - exact.expense_minor;
  let overflow = false;
  for (const [key, value] of Object.entries(exact)) {
    summary[key] = safeMinorNumber(value);
    if (summary[key] === null) overflow = true;
  }
  for (const bucket of Object.values(byCurrency)) {
    bucket.balance_minor = bucket.income_minor + bucket.refund_minor - bucket.expense_minor;
    for (const [key, value] of Object.entries(bucket)) {
      // Exact digits are preserved as a decimal string instead of rounding.
      bucket[key] = safeMinorNumber(value) ?? value.toString();
    }
  }
  if (currencies.length > 1 || unconverted.length || (currencies.length === 1 && quote !== currencies[0])) {
    Object.assign(summary, {
      display_currency: quote,
      by_currency: byCurrency,
      unconverted,
      conversion_status: unconverted.length ? unconverted[0].reason : "reference",
      reference_only: true,
    });
  }
  if (overflow) Object.assign(summary, { has_overflow: true, conversion_status: "amount_overflow" });
  return summary;
}

export function filterFinanceTransactions(transactions, filters = {}) {
  const query = safeText(filters.query, 120).toLocaleLowerCase();
  const direction = VALID_DIRECTIONS.has(filters.direction) ? filters.direction : "";
  const categoryId = safeText(filters.category_id, 80);
  const status = filters.status === "deleted" ? "deleted" : filters.status === "all" ? "all" : "active";
  const bounds = filters.month ? monthBounds(filters.month) : null;
  return (Array.isArray(transactions) ? transactions : []).filter((item) => {
    if (!item) return false;
    if (status !== "all" && item.status !== status) return false;
    if (direction && item.direction !== direction) return false;
    if (categoryId && item.category_id !== categoryId) return false;
    if (bounds && (item.occurred_at_ms < bounds.startMs || item.occurred_at_ms >= bounds.endMs)) return false;
    if (query) {
      const haystack = [item.merchant, item.counterparty, item.note, item.currency].join(" ").toLocaleLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  }).sort((left, right) => right.occurred_at_ms - left.occurred_at_ms || right.id.localeCompare(left.id));
}

export function applyFinanceChange(store, change) {
  const entityType = safeText(change?.entity_type, 24);
  if (!VALID_ENTITY_KINDS.has(entityType)) return false;
  const payload = change?.payload?.[entityType];
  const clean = entityNormalizer(entityType)(payload);
  if (!clean) return false;
  const collection = financeCollection(store, entityType);
  if (!collection) return false;
  const current = collection[clean.id];
  if (!current || Number(clean.revision) >= Number(current.revision || 0)) collection[clean.id] = clean;
  store.server_version = Math.max(Number(store.server_version || 0), Number(change.version || clean.sync_version || 0));
  return true;
}

function exponentFor(currency) {
  try { return { amount_exponent: currencyDigits(currency) }; } catch (_) { return {}; }
}

function transactionPayload(transaction, extra = {}) {
  return {
    direction: transaction.direction,
    amount_minor: transaction.amount_minor,
    currency: transaction.currency,
    // Explicit unit declaration; the server rejects JPY without exponent 0.
    ...exponentFor(transaction.currency),
    category_id: transaction.category_id,
    merchant: transaction.merchant,
    counterparty: transaction.counterparty,
    note: transaction.note,
    occurred_at_ms: transaction.occurred_at_ms,
    ...(extra.currency_review_acknowledged === true ? { currency_review_acknowledged: true } : {}),
  };
}

function categoryPayload(category) {
  return { name: category.name, applies_to: category.applies_to, color: category.color };
}

function budgetPayload(budget) {
  return {
    category_id: budget.category_id,
    period_type: budget.period_type,
    amount_minor: budget.amount_minor,
    currency: budget.currency,
    ...exponentFor(budget.currency),
    starts_on: budget.starts_on,
    ends_on: budget.ends_on,
  };
}

export {
  fxText, UNCONVERTED_LABELS, supportedCurrency, SCHEMA_VERSION, MAX_PENDING_OPERATIONS,
  CLIENT_PAGE_SIZE, SYNC_BATCH_SIZE, VALID_ENTITY_KINDS, safeJson, safeText, randomId,
  timestamp, monthKey, localDateKey, monthBounds, normalizeTransaction, normalizeCategory,
  normalizeBudget, entityNormalizer, financeCollection, normalizeStore, transactionPayload,
  categoryPayload, budgetPayload,
};
