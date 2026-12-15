import { translate } from '../core/locale.js?release=20261215-aeris-task50-profile-blog';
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
import { t } from '../core/i18n.js?release=20261215-aeris-task50-profile-blog';
import { displayLanguage, formatDateTime, formatNumber } from '../core/locale.js?release=20261215-aeris-task50-profile-blog';
import { randomId as capabilityRandomId } from "../core/capabilities.js?release=20261215-aeris-task50-profile-blog";
import { queueNativeBridgeNavigation } from "../core/session.js?release=20261215-aeris-task50-profile-blog";
import { createFinanceDisclosure } from "./disclosure.js?release=20261215-aeris-task50-profile-blog";
import { mergeLocalNotificationLedger } from "./notification-ledger.js?release=20261215-aeris-task50-profile-blog";
import { reconcileKeyedRows } from "../core/keyed-list.js?release=20261215-aeris-task50-profile-blog";
import { formatFinanceMoney } from "./format.js?release=20261215-aeris-task50-profile-blog";
import { createParkedRows } from "../core/parked-rows.js?release=20261215-aeris-task50-profile-blog";
import { moneyText, referenceValue, SUPPORTED_CURRENCIES, currencyDigits } from "./money.js?release=20261215-aeris-task50-profile-blog";
export { formatFinanceMoney } from "./format.js?release=20261215-aeris-task50-profile-blog";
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

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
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

export function createFinanceController({
  api,
  apiGet,
  storage,
  account,
  hasEntitlement,
  isSuperAdmin,
  openRecharge,
  navigate,
  appVersion,
  onSummaryChanged = () => {},
  openDialog,
  closeDialog,
}) {
  let store = null;
  let currentAccountId = "";
  let syncPromise = null;
  let invalidationGeneration = 0;
  let observedGeneration = 0;
  let ownerEpoch = 0;
  let suspended = false;
  let syncController = null;
  let conflictPending = false;
  let undoTransactionId = "";
  let initialized = false;
  let serverDeniedAccess = false;
  let ledgerAllMonths = false;
  let ledgerLimit = CLIENT_PAGE_SIZE;
  let ledgerFilter = "";
  let searchTimer = 0;
  let insightsTimer = 0;
  let insightsFrame = 0;
  let insightsSignature = "";
  let messageTimer = 0;
  let activeSubView = "overview";
  let trendRangeMonths = 6;
  let activeChartHoverIdx = -1;
  let lastChartWidth = 0;
  let trendResizeObserver = null;
  let trendResizeFrame = 0;
  // Currency preferences + historical reference snapshots are account-scoped;
  // every async result is checked against its owner before it may paint.
  let currencyPrefs = null; // { account_id, account_currency, display_currency, default_currency, revision, observed }
  let currencyFetch = null;
  let currencySaving = null;
  let currencyMessage = { text: "", tone: "" };
  let referenceCache = new Map();
  let referenceUnavailable = new Map();
  let referenceLoad = null;

  const element = (id) => document.getElementById(id);
  const ledgerRows = createParkedRows(() => element("financeTransactionList"));
  let recordedDisclosure = null;
  const storageKey = (accountId) => `wyjFinance:v1:${encodeURIComponent(String(accountId || "guest"))}`;
  const deviceKey = "wyjFinanceDevice:v1";

  function deviceId() {
    let value = safeText(storage.getItem(deviceKey), 80);
    if (!/^web:[A-Za-z0-9-]{8,76}$/.test(value)) {
      value = randomId("web");
      storage.setItem(deviceKey, value);
    }
    return value;
  }

  function ensureStore() {
    const nextAccountId = String(account()?.id || "");
    if (!nextAccountId) return null;
    if (store && currentAccountId === nextAccountId) {
      if (mergeLocalNotificationLedger(store.transactions, globalThis.window?.WYJLocalPaymentLedger, nextAccountId)) persist();
      return store;
    }
    if (currentAccountId !== nextAccountId) { cancelSync(); resetCurrencyState(); }
    currentAccountId = nextAccountId;
    store = normalizeStore(safeJson(storage.getItem(storageKey(nextAccountId)), {}), nextAccountId, deviceId());
    restoreCachedCurrencyPrefs(nextAccountId);
    if (mergeLocalNotificationLedger(store.transactions, globalThis.window?.WYJLocalPaymentLedger, nextAccountId)) persist();
    return store;
  }

  function cancelSync() {
    ownerEpoch += 1;
    syncController?.abort();
    syncController = null;
    syncPromise = null;
    // Keep invalidation outstanding. Reentry/online/manual retry owns recovery.
    invalidationGeneration += 1;
  }

  function readOwner(controller = new AbortController()) {
    return { epoch: ownerEpoch, accountId: currentAccountId, store, controller };
  }

  function ownerCurrent(owner) {
    return !suspended && owner.epoch === ownerEpoch && owner.store === store &&
      owner.accountId === String(account()?.id || "") && !owner.controller.signal.aborted;
  }

  function requireOwner(owner) {
    if (!ownerCurrent(owner)) throw Object.assign(new Error(fxText('moneyUI.changed')), { name: "AbortError" });
  }

  async function readForOwner(path, owner) {
    requireOwner(owner);
    const result = await apiGet(path, { controller: owner.controller });
    requireOwner(owner);
    return result;
  }

  function persist() {
    if (!store || !currentAccountId) return;
    storage.setItem(storageKey(currentAccountId), JSON.stringify(store));
    onSummaryChanged();
  }

  // ---- Currency preferences (/api/finance/currencies, revision CAS) ----
  const currencyKey = (accountId) => `wyjFinanceCurrency:v1:${encodeURIComponent(String(accountId || "guest"))}`;

  function resetCurrencyState() {
    currencyPrefs = null;
    currencyFetch = null;
    currencySaving = null;
    currencyMessage = { text: "", tone: "" };
    referenceCache = new Map();
    referenceUnavailable = new Map();
    referenceLoad = null;
  }

  function cleanPrefs(value, accountId, observed) {
    if (!value || typeof value !== "object") return null;
    const revision = Number(value.revision);
    if (!Number.isSafeInteger(revision) || revision < 0) return null;
    return {
      account_id: accountId,
      account_currency: supportedCurrency(value.account_currency) ? value.account_currency : "CNY",
      display_currency: supportedCurrency(value.display_currency) ? value.display_currency : "CNY",
      default_currency: supportedCurrency(value.default_currency) ? value.default_currency : null,
      revision,
      observed,
    };
  }

  function restoreCachedCurrencyPrefs(accountId) {
    // Cached values only paint the last known display currency; a save always
    // waits for a fresh server revision.
    if (currencyPrefs?.account_id === accountId) return;
    currencyPrefs = cleanPrefs(safeJson(storage.getItem(currencyKey(accountId)), null), accountId, false);
  }

  function applyCurrencyPrefs(value, accountId) {
    if (!accountId || accountId !== currentAccountId) return false;
    const next = cleanPrefs(value, accountId, true);
    if (!next) return false;
    if (currencyPrefs?.account_id === accountId && currencyPrefs.observed && next.revision < currencyPrefs.revision) return false;
    const quoteChanged = currencyPrefs?.display_currency !== next.display_currency;
    currencyPrefs = next;
    try {
      const { account_id: _account, observed: _observed, ...cached } = next;
      storage.setItem(currencyKey(accountId), JSON.stringify(cached));
    } catch (_) {}
    if (quoteChanged) referenceUnavailable = new Map();
    return true;
  }

  function displayCurrency() {
    return currencyPrefs?.account_id === currentAccountId ? currencyPrefs.display_currency : "CNY";
  }

  function accountCurrency() {
    return currencyPrefs?.account_id === currentAccountId ? currencyPrefs.account_currency : "CNY";
  }

  function setCurrencyMessage(text = "", tone = "") {
    currencyMessage = { text, tone };
  }

  function renderCurrencyControls() {
    const prefs = currencyPrefs?.account_id === currentAccountId ? currencyPrefs : null;
    const editable = Boolean(prefs?.observed) && !currencySaving && hasAccess();
    for (const [id, field] of [["financeDisplayCurrency", "display_currency"], ["financeAccountCurrency", "account_currency"], ["financeDefaultCurrency", "default_currency"]]) {
      const select = element(id);
      if (!select) continue;
      const value = field === "default_currency" ? (prefs?.default_currency || "") : (prefs?.[field] || "CNY");
      if (select.value !== value) select.value = value;
      select.disabled = !editable;
      select.setAttribute("aria-busy", String(Boolean(currencySaving)));
    }
  }

  async function fetchCurrencyPreferences() {
    ensureStore();
    if (!store || !hasAccess() || suspended) return false;
    if (currencyFetch?.accountId === currentAccountId) return currencyFetch.promise;
    const owner = readOwner(new AbortController());
    const promise = (async () => {
      try {
        const data = await readForOwner("/api/finance/currencies", owner);
        if (!applyCurrencyPrefs(data?.preferences, owner.accountId)) return false;
        if (currencyMessage.tone === "warning") setCurrencyMessage();
        return true;
      } catch (error) {
        if (ownerCurrent(owner) && error?.name !== "AbortError") {
          setCurrencyMessage(fxText('moneyUI.prefsError',{error:safeText(error?.message || fxText('moneyUI.retry'),120)}), "warning");
        }
        return false;
      } finally {
        if (currencyFetch?.owner === owner) currencyFetch = null;
        if (ownerCurrent(owner)) renderAll();
      }
    })();
    currencyFetch = { accountId: currentAccountId, owner, promise };
    return promise;
  }

  async function saveCurrencyPreference(field, rawValue) {
    ensureStore();
    if (!store || !hasAccess()) return;
    if (currencySaving) { renderCurrencyControls(); return; }
    const value = field === "default_currency" && !rawValue ? null : rawValue;
    if (value !== null && !supportedCurrency(value)) { renderCurrencyControls(); return; }
    const token = {};
    currencySaving = token;
    const owner = readOwner(new AbortController());
    setCurrencyMessage(fxText('moneyUI.saving'), "info");
    renderCurrencyControls();
    renderSummary();
    try {
      if (!currencyPrefs?.observed || currencyPrefs.account_id !== owner.accountId) {
        await fetchCurrencyPreferences();
        requireOwner(owner);
        if (!currencyPrefs?.observed) throw Object.assign(new Error(fxText('moneyUI.wait')), { code: "currency_preferences_unavailable" });
      }
      if (currencyPrefs[field] === value) { setCurrencyMessage(); return; }
      const data = await api("/api/finance/currencies", { revision: currencyPrefs.revision, [field]: value }, { controller: owner.controller });
      requireOwner(owner);
      applyCurrencyPrefs(data?.preferences, owner.accountId);
      queueNativeBridgeNavigation("thewyj://payment/currency-updated");
      setCurrencyMessage(field === "default_currency" && value
        ? fxText('moneyUI.savedDefault',{currency:value})
        : fxText('moneyUI.saved'), "success");
    } catch (error) {
      if (!ownerCurrent(owner) || error?.name === "AbortError") return;
      if (error?.code === "currency_preferences_conflict") {
        setCurrencyMessage(fxText('moneyUI.conflict'), "warning");
        if (currencyPrefs) currencyPrefs = { ...currencyPrefs, observed: false };
        currencyFetch = null;
        void fetchCurrencyPreferences();
      } else {
        setCurrencyMessage(fxText('moneyUI.saveError',{error:safeText(error?.message || fxText('moneyUI.retry'),120)}), "error");
      }
    } finally {
      if (currencySaving === token) currencySaving = null;
      if (ownerCurrent(owner)) {
        renderAll();
        void loadReferences();
      }
    }
  }

  // ---- Historical reference snapshots (/api/finance/references) ----
  const referenceKey = (item, quote) => `${item.id}:${item.revision || 0}:${quote}`;

  function referenceSnapshots() {
    return Object.fromEntries(referenceCache);
  }

  function summaryOptions(month) {
    return { month, display_currency: displayCurrency(), snapshots: referenceSnapshots() };
  }

  function referenceWindowStart() {
    const now = new Date();
    const trendStart = new Date(now.getFullYear(), now.getMonth() - 5, 1).getTime();
    const selected = monthBounds(currentMonth())?.startMs ?? trendStart;
    return Math.min(trendStart, selected);
  }

  async function loadReferences() {
    ensureStore();
    if (!store || !hasAccess() || suspended) return false;
    const quote = displayCurrency();
    const loadKey = `${currentAccountId}|${quote}`;
    if (referenceLoad?.key === loadKey) { referenceLoad.again = true; return referenceLoad.promise; }
    const owner = readOwner(new AbortController());
    const state = { key: loadKey, again: false, promise: null };
    state.promise = (async () => {
      let changed = false;
      try {
        do {
          state.again = false;
          const since = referenceWindowStart();
          const attempted = new Set();
          for (let batch = 0; batch < 5; batch += 1) {
            const ids = Object.values(store.transactions)
              .filter((item) => item.status === "active" && !isAuthorizationControl(item) && item.currency !== quote
                && supportedCurrency(item.currency) && item.money_unit_status !== "review_required"
                && item.occurred_at_ms >= since && !attempted.has(item.id)
                && !referenceCache.has(referenceKey(item, quote)) && !referenceUnavailable.has(referenceKey(item, quote)))
              .sort((a, b) => b.occurred_at_ms - a.occurred_at_ms)
              .slice(0, 100);
            if (!ids.length) break;
            for (const item of ids) attempted.add(item.id);
            const query = new URLSearchParams({ ids: ids.map((item) => item.id).join(","), display_currency: quote });
            const data = await readForOwner(`/api/finance/references?${query}`, owner);
            if (displayCurrency() !== quote) return changed;
            for (const [key, snapshot] of Object.entries(data?.references || {})) {
              if (key.endsWith(`:${quote}`) && snapshot && typeof snapshot === "object") { referenceCache.set(key, snapshot); changed = true; }
            }
            for (const row of Array.isArray(data?.unavailable) ? data.unavailable : []) {
              const item = store.transactions[row?.id];
              // Deferred/provider failures are retried on the next sync.
              if (item && row.reason !== "fx_request_deferred" && row.reason !== "fx_provider_unavailable") {
                referenceUnavailable.set(referenceKey(item, quote), safeText(row.reason, 60));
              }
            }
          }
        } while (state.again && ownerCurrent(owner));
      } catch (error) {
        if (ownerCurrent(owner) && error?.name !== "AbortError") {
          setCurrencyMessage(fxText('moneyUI.rates',{error:safeText(error?.message || fxText('moneyUI.retry'),100)}), "warning");
          changed = true;
        }
      } finally {
        if (referenceLoad === state) referenceLoad = null;
        if (changed && ownerCurrent(owner)) renderAll();
      }
      return changed;
    })();
    referenceLoad = state;
    return state.promise;
  }

  function unconvertedNote(unconverted) {
    if (!unconverted?.length) return "";
    const counts = new Map();
    for (const row of unconverted) counts.set(row.reason, (counts.get(row.reason) || 0) + 1);
    const parts = [...counts].map(([reason, count]) => fxText('moneyUI.part',{reason:UNCONVERTED_LABELS[reason] || reason,count}));
    return fxText('moneyUI.excluded',{count:unconverted.length,reasons:parts.join(displayLanguage()==='en'?', ':'、')});
  }

  function formatSummaryMoney(value, currency) {
    if (value === null || value === undefined) return fxText('moneyUI.range');
    if (typeof value === "string") return fxText('moneyUI.minor',{currency,value});
    return formatFinanceMoney(value, currency);
  }

  function hasAccess() {
    const value = account();
    return Boolean(!serverDeniedAccess && value && (isSuperAdmin(value) || hasEntitlement("finance_access", value) || hasEntitlement("all_features_access", value)));
  }

  function activeValues(kind) {
    ensureStore();
    return Object.values(store?.[kind] || {}).filter((item) => item.status !== "deleted");
  }

  function setMessage(message = "", tone = "", { autoDismissMs = 0, awaitingSync = false } = {}) {
    window.clearTimeout(messageTimer);
    messageTimer = 0;
    const target = element("financeMessage");
    if (!target) return;
    target.textContent = message;
    target.dataset.tone = tone;
    target.dataset.awaitingSync = String(awaitingSync);
    target.hidden = !message;
    if (message && autoDismissMs > 0) {
      messageTimer = window.setTimeout(() => {
        messageTimer = 0;
        const current = element("financeMessage");
        if (current && current.textContent === message) {
          current.textContent = "";
          current.dataset.tone = "";
          current.hidden = true;
        }
      }, autoDismissMs);
    }
  }

  const VALID_SUBVIEWS = new Set(["overview", "ledger", "analytics", "settings"]);

  function setSubView(nextView = "overview", { syncHistory = true, focusTab = false } = {}) {
    const resolved = VALID_SUBVIEWS.has(nextView) ? nextView : "overview";
    activeSubView = resolved;
    const workspace = element("financeWorkspace");
    if (workspace) workspace.dataset.financeActiveTab = resolved;
    const subnav = element("financeSubnav");
    if (subnav) {
      subnav.querySelectorAll?.("[data-finance-tab]")?.forEach?.((tab) => {
        const active = tab.dataset.financeTab === resolved;
        tab.setAttribute("aria-selected", String(active));
        tab.classList.toggle("active", active);
        tab.tabIndex = active ? 0 : -1;
        if (active && focusTab) tab.focus({ preventScroll: true });
      });
    }
    document.querySelectorAll?.("#financeWorkspace [data-finance-panel]")?.forEach?.((panel) => {
      const active = panel.dataset.financePanel === resolved;
      panel.hidden = !active;
      panel.classList.toggle("active", active);
    });
    if (syncHistory && typeof history !== "undefined" && typeof history.replaceState === "function" && typeof location !== "undefined" && location?.pathname === "/finance") {
      try {
        history.replaceState({ ...(history.state || {}), aerisFinanceTab: resolved }, "", location.href);
      } catch (_) {}
    }
    if (resolved === "overview") {
      globalThis.window?.requestAnimationFrame?.(() => renderTrendChart());
    }
    if (resolved === "analytics" && store) {
      renderBudgets();
      renderCategoryStats();
      renderAnalyticsHistory();
    }
  }

  function invalidField(input, message) {
    if (!input) return;
    input.setCustomValidity(message);
    input.reportValidity();
    input.addEventListener("input", () => input.setCustomValidity(""), { once: true });
  }

  function setSyncState(label, tone = "", detail = "", syncing = false) {
    const badge = element("financeSyncStatus");
    if (badge) {
      badge.textContent = label;
      badge.dataset.tone = tone;
    }
    const detailElement = element("financeSyncDetail");
    if (detailElement) detailElement.textContent = detail || label;
    const syncButton = element("financeSyncBtn");
    if (syncButton) syncButton.disabled = syncing;
  }

  function categoryName(id) {
    return store?.categories?.[id]?.name || t('search.uncategorized');
  }

  function renderCategoryOptions() {
    const categories = activeValues("categories").sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
    const options = categories.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`).join("");
    for (const id of ["financeCategoryFilter", "financeTransactionCategory", "financeBudgetCategory"]) {
      const select = element(id);
      if (!select) continue;
      const current = select.value;
      const first = id === "financeCategoryFilter" ? t('ledger.allCategories') : id === "financeBudgetCategory" ? t('ledger.totalBudget') : t('search.uncategorized');
      const html = `<option value="">${first}</option>${options}`;
      if (select.innerHTML !== html) select.innerHTML = html;
      if ([...select.options].some((item) => item.value === current)) select.value = current;
    }
  }

  function currentMonth() {
    return element("financeMonthFilter")?.value || monthKey();
  }

  function renderHistoryNavigation() {
    const periods = financeLedgerMonths(Object.values(store.transactions), element("financeStatusFilter")?.value || "active");
    const total = periods.reduce((sum, row) => sum + row.count, 0);
    const scope = ledgerAllMonths ? t('finance.allMonths') : currentMonth();
    if (element("financeRecordedScope")) element("financeRecordedScope").textContent = fxText('moneyUI.scope',{scope,count:total});
    if (element("financeHistoryNotice")) element("financeHistoryNotice").textContent = ledgerAllMonths
      ? fxText('moneyUI.showAll',{month:currentMonth()})
      : fxText('moneyUI.oneMonth',{month:currentMonth(),count:total});
    const all = element("financeAllMonthsBtn");
    if (all) { all.textContent = fxText('moneyUI.history',{count:total}); all.setAttribute("aria-pressed", String(ledgerAllMonths)); }
    const selected = element("financeSelectedMonthBtn");
    if (selected) { selected.textContent = fxText('moneyUI.month',{month:currentMonth()}); selected.disabled = !ledgerAllMonths; }
    const select = element("financeHistoryMonthSelect");
    if (select) {
      const html = `<option value="">${escapeHtml(fxText('moneyUI.choose'))}</option>` + periods.map(row =>
        `<option value="${row.month}">${row.month} · ${escapeHtml(fxText('moneyUI.count',{count:row.count}))}</option>`).join("");
      if (select.innerHTML !== html) select.innerHTML = html;
      select.value = !ledgerAllMonths && periods.some(row => row.month === currentMonth()) ? currentMonth() : "";
    }
  }

  function renderSummary() {
    if (!store) return;
    const quote = displayCurrency();
    const summary = calculateFinanceSummary(Object.values(store.transactions), summaryOptions(currentMonth()));
    const currency = summary.display_currency || quote;
    if (element("financeIncomeTotal")) element("financeIncomeTotal").textContent = formatSummaryMoney(summary.income_minor, currency);
    if (element("financeExpenseTotal")) element("financeExpenseTotal").textContent = formatSummaryMoney(summary.expense_minor, currency);
    if (element("financeRefundTotal")) element("financeRefundTotal").textContent = formatSummaryMoney(summary.refund_minor, currency);
    if (element("financeBalanceTotal")) element("financeBalanceTotal").textContent = formatSummaryMoney(summary.balance_minor, currency);
    const month = displayLanguage() === 'zh-CN' ? currentMonth().replace('-', ' 年 ') + ' 月' :
      formatDateTime(new Date(currentMonth() + '-01T00:00:00Z'), {month:'long', year:'numeric', timeZone:'UTC'});
    if (element('financeSummaryPeriod')) element('financeSummaryPeriod').textContent = month;
    if (element('financeOverviewCurrencyChip')) element('financeOverviewCurrencyChip').textContent = t('ledger.displaying', {currency});
    if (element('financeAnalyticsPeriodNote')) element('financeAnalyticsPeriodNote').textContent = t('ledger.reportPeriod', {month, currency});
    renderCurrencyControls();
    const status = element("financeCurrencyStatus");
    if (status) {
      const notes = [currencyMessage.text];
      if (summary.has_overflow) notes.push(t('ledger.overflow'));
      if (summary.reference_only) notes.push(t('ledger.reference',{currency}));
      notes.push(unconvertedNote(summary.unconverted));
      const reviewCount = Object.values(store.transactions).filter((item) => item.status === "active" && item.currency_review_required === true).length;
      if (reviewCount) notes.push(t('ledger.estimated',{count:reviewCount}));
      const text = notes.filter(Boolean).join(" ");
      if (status.textContent !== text) status.textContent = text;
      status.dataset.tone = summary.has_overflow || summary.unconverted?.length ? "warning" : currencyMessage.tone;
    }
    const groups = element("financeCurrencyGroups");
    if (groups) {
      const rows = summary.by_currency ? Object.entries(summary.by_currency).map(([code, bucket]) =>
        fxText('moneyUI.byCurrency',{code,income:formatSummaryMoney(bucket.income_minor,code),expense:formatSummaryMoney(bucket.expense_minor,code),refund:formatSummaryMoney(bucket.refund_minor,code)})) : [];
      const text = rows.length ? fxText('moneyUI.original',{rows:rows.join(displayLanguage()==='en'?' / ':'；')}) : "";
      if (groups.textContent !== text) groups.textContent = text;
      groups.hidden = !text;
    }
    renderTrendChart();
  }

  function trendStorageKey() {
    return `wyjFinanceFold:v1:${encodeURIComponent(String(account()?.id || "guest"))}:trend:open`;
  }

  function isTrendOpen() {
    try {
      const val = storage.getItem(trendStorageKey());
      return val === "closed" ? false : true;
    } catch {
      return true;
    }
  }

  function setTrendOpen(open) {
    try {
      storage.setItem(trendStorageKey(), open ? "open" : "closed");
    } catch {}
    applyTrendCollapse(open);
  }

  function applyTrendCollapse(open) {
    const wrap = element("financeTrendChartWrap");
    const button = element("toggleFinanceTrendBtn");
    if (wrap) wrap.classList.toggle("collapsed", !open);
    if (button) {
      button.textContent = open ? t('ledger.collapse') : t('finance.chartExpand');
      button.setAttribute("aria-expanded", String(open));
    }
  }

  function restoreTrendState() {
    applyTrendCollapse(isTrendOpen());
  }

  function niceAxisScale(rawMax) {
    if (!Number.isFinite(rawMax) || rawMax <= 0) return { max: 100, ticks: [0, 25, 50, 75, 100] };
    const exponent = Math.floor(Math.log10(rawMax));
    const base = 10 ** exponent;
    const fraction = rawMax / base;
    let niceFraction = 10;
    if (fraction <= 1) niceFraction = 1;
    else if (fraction <= 1.5) niceFraction = 1.5;
    else if (fraction <= 2) niceFraction = 2;
    else if (fraction <= 2.5) niceFraction = 2.5;
    else if (fraction <= 3) niceFraction = 3;
    else if (fraction <= 4) niceFraction = 4;
    else if (fraction <= 5) niceFraction = 5;
    else if (fraction <= 6) niceFraction = 6;
    else if (fraction <= 8) niceFraction = 8;
    const niceMax = niceFraction * base;
    return {
      max: niceMax,
      ticks: [0, 0.25, 0.5, 0.75, 1].map((r) => niceMax * r),
    };
  }

  function buildMonthlySeries(monthCount) {
    const primaryCurrency = displayCurrency();
    const digits = currencyDigits(primaryCurrency);
    const unit = 10 ** digits;
    const snapshots = referenceSnapshots();
    const now = new Date();
    const months = [];
    for (let i = monthCount - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const shortYear = d.getFullYear() !== now.getFullYear() ? `${String(d.getFullYear()).slice(2)}/` : "";
      const label = displayLanguage() === "zh-CN" ? `${shortYear}${d.getMonth() + 1}月` :
        formatDateTime(d, {month:"short", ...(shortYear ? {year:"2-digit"} : {})});
      months.push({ key: mKey, label, fullLabel: formatDateTime(d, {year:"numeric",month:"long"}), income: 0, expense: 0, incomeMinor: 0n, expenseMinor: 0n, count: 0, hasData: false });
    }
    const allTx = Object.values(store?.transactions || {}).filter((item) => item && item.status !== "deleted" && !isAuthorizationControl(item));
    let trendUnconverted = 0;
    for (const tx of allTx) {
      const txMonth = monthKey(tx.occurred_at_ms);
      const slot = months.find((m) => m.key === txMonth);
      if (!slot) continue;
      slot.hasData = true;
      slot.count += 1;
      if (tx.direction !== "income" && tx.direction !== "expense") continue;
      const value = referenceValue(tx, primaryCurrency, { snapshots });
      if (value.status !== "same_currency" && value.status !== "reference") { trendUnconverted += 1; continue; }
      if (tx.direction === "income") slot.incomeMinor += BigInt(value.amount_minor);
      else slot.expenseMinor += BigInt(value.amount_minor);
    }
    for (const m of months) {
      m.income = Number(m.incomeMinor) / unit;
      m.expense = Number(m.expenseMinor) / unit;
    }
    return { months, primaryCurrency, unit, trendUnconverted, totalTx: allTx.length };
  }

  function renderTrendChart() {
    const wrap = element("financeTrendChartWrap");
    if (!wrap || !store) return;

    const periodEl = element("financeTrendPeriod");
    if (periodEl) periodEl.textContent = t('finance.trend',{count:trendRangeMonths});
    document.querySelectorAll?.("#financeTrendSection [data-finance-trend-range]")?.forEach?.((btn) => {
      const active = Number(btn.dataset.financeTrendRange) === trendRangeMonths;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const { months, primaryCurrency, unit, trendUnconverted, totalTx } = buildMonthlySeries(trendRangeMonths);

    if (syncPromise && !store.last_sync_at && totalTx === 0) {
      wrap.innerHTML = `
        <div class="finance-chart-state finance-chart-loading" role="status" aria-live="polite">
          <div class="finance-chart-skeleton-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
          <p class="finance-chart-empty-title">${escapeHtml(t('finance.loading'))}</p>
        </div>`;
      restoreTrendState();
      return;
    }

    if (!store.last_sync_at && store.last_error && totalTx === 0) {
      wrap.innerHTML = `
        <div class="finance-chart-state finance-chart-error" role="alert">
          <p class="finance-chart-empty-title">${escapeHtml(t('finance.error'))}</p>
          <p class="finance-chart-empty-hint">${escapeHtml(safeText(store.last_error, 140) || t('finance.nodata'))}</p>
          <button class="button-secondary" type="button" data-finance-action="sync">${escapeHtml(t('finance.retry'))}</button>
        </div>`;
      restoreTrendState();
      return;
    }

    if (totalTx === 0) {
      wrap.innerHTML = `
        <div class="finance-chart-empty">
          <svg class="finance-chart-empty-icon" viewBox="0 0 24 24" width="40" height="40" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
          <p class="finance-chart-empty-title">${escapeHtml(t('finance.empty'))}</p>
          <p class="finance-chart-empty-hint">${escapeHtml(t('finance.firstHint'))}</p>
          <button class="button-secondary" type="button" data-finance-action="add">${escapeHtml(t('finance.first'))}</button>
        </div>`;
      restoreTrendState();
      return;
    }

    const measuredW = wrap.clientWidth || wrap.parentElement?.clientWidth || 880;
    const svgWidth = Math.max(300, Math.round(measuredW));
    lastChartWidth = svgWidth;
    const compact = svgWidth < 560;
    const svgHeight = compact ? 228 : 284;

    const rawMax = Math.max(...months.map((m) => Math.max(m.income, m.expense)), 10);
    const { max: maxVal, ticks } = niceAxisScale(rawMax);

    const formatYVal = (v) => {
      if (v === 0) return formatFinanceMoney(0, primaryCurrency).replace(/\.00$/, "");
      if (displayLanguage() !== 'zh-CN') {
        return formatNumber(v, {style:'currency',currency:primaryCurrency,notation:'compact',maximumFractionDigits:1});
      }
      if (primaryCurrency === "CNY") {
        if (v >= 100_000_000) return `¥${(v / 100_000_000).toFixed(1)}亿`;
        if (v >= 10_000) return `¥${(v / 10_000).toFixed(v % 10_000 === 0 ? 0 : 1)}万`;
      } else if (v >= 10_000) {
        return `${primaryCurrency} ${(v / 1_000).toFixed(0)}k`;
      }
      return formatFinanceMoney(Math.round(v * unit), primaryCurrency).replace(/\.00$/, "");
    };

    const maxTickLen = Math.max(...ticks.map((t) => formatYVal(t).length));
    const leftPad = Math.min(92, Math.max(52, maxTickLen * 8 + 16));
    const padding = { top: 20, right: compact ? 16 : 24, bottom: 34, left: leftPad };
    const chartW = Math.max(120, svgWidth - padding.left - padding.right);
    const chartH = Math.max(110, svgHeight - padding.top - padding.bottom);
    const stepX = months.length > 1 ? chartW / (months.length - 1) : chartW / 2;

    const calcY = (val) => {
      if (val <= 0) return padding.top + chartH;
      const ratio = Math.min(1, val / maxVal);
      const lift = Math.max(3, ratio * chartH);
      return padding.top + chartH - lift;
    };

    const pointsIncome = [];
    const pointsExpense = [];
    months.forEach((m, idx) => {
      const x = months.length > 1 ? padding.left + idx * stepX : padding.left + chartW / 2;
      pointsIncome.push({ idx, x, y: calcY(m.income), val: m.income, label: m.label, fullLabel: m.fullLabel, key: m.key, exp: m.expense, hasData: m.hasData, count: m.count });
      pointsExpense.push({ idx, x, y: calcY(m.expense), val: m.expense, label: m.label, fullLabel: m.fullLabel, key: m.key, inc: m.income, hasData: m.hasData, count: m.count });
    });

    const smoothPath = (pts) => {
      if (pts.length <= 1) return pts.length ? `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}` : "";
      if (pts.length === 2) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
      let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i += 1) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const cx = (p0.x + p1.x) / 2;
        d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
      }
      return d;
    };

    const pathInc = smoothPath(pointsIncome);
    const pathExp = smoothPath(pointsExpense);
    const baseY = (padding.top + chartH).toFixed(1);
    const areaInc = pointsIncome.length > 1
      ? `${pathInc} L ${pointsIncome[pointsIncome.length - 1].x.toFixed(1)} ${baseY} L ${pointsIncome[0].x.toFixed(1)} ${baseY} Z`
      : "";

    const xLabelStep = compact && months.length > 8 ? 2 : 1;
    const xLabels = pointsIncome.map((p, idx) => {
      if (idx % xLabelStep !== 0 && idx !== pointsIncome.length - 1) return "";
      return `<text x="${p.x.toFixed(1)}" y="${svgHeight - 10}" text-anchor="middle" font-size="12" font-weight="500" fill="var(--ds-text-secondary)">${escapeHtml(p.label)}</text>`;
    }).join("");

    const gridLines = ticks.map((tickVal, idx) => {
      const y = padding.top + chartH * (1 - idx / (ticks.length - 1));
      const isBase = idx === 0;
      return `<line x1="${padding.left}" y1="${y.toFixed(1)}" x2="${svgWidth - padding.right}" y2="${y.toFixed(1)}" stroke="${isBase ? "var(--ds-border)" : "var(--ds-border-subtle)"}" stroke-width="1" ${isBase ? "" : 'stroke-dasharray="3 4"'} /><text x="${padding.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11.5" font-weight="500" fill="var(--ds-text-muted)">${escapeHtml(formatYVal(tickVal))}</text>`;
    }).join("");

    const formatMoney = (v) => formatFinanceMoney(Math.round(v * unit), primaryCurrency);
    const colW = months.length > 1 ? stepX : chartW;

    const hitBands = pointsIncome.map((p, idx) => {
      const bandX = Math.max(padding.left, p.x - colW / 2);
      const bandRight = Math.min(svgWidth - padding.right, p.x + colW / 2);
      const bandW = Math.max(16, bandRight - bandX);
      const net = p.val - p.exp;
      const aria = t('finance.valueLabel',{month:p.fullLabel, income:formatMoney(p.val), expense:formatMoney(p.exp), balance:formatMoney(net), count:p.count});
      return `<g class="finance-chart-band" data-trend-idx="${idx}" tabindex="0" role="graphics-symbol" aria-label="${escapeHtml(aria)}">
        <line class="finance-chart-crosshair" x1="${p.x.toFixed(1)}" y1="${padding.top}" x2="${p.x.toFixed(1)}" y2="${baseY}" stroke="var(--ds-border-strong)" stroke-width="1" stroke-dasharray="3 3" opacity="0" />
        <circle class="finance-dot-inc" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${compact ? 3.5 : 4.5}" fill="var(--ds-success)" stroke="var(--ds-surface)" stroke-width="2" />
        <circle class="finance-dot-exp" cx="${pointsExpense[idx].x.toFixed(1)}" cy="${pointsExpense[idx].y.toFixed(1)}" r="${compact ? 3.5 : 4.5}" fill="var(--ds-error)" stroke="var(--ds-surface)" stroke-width="2" />
        <rect x="${bandX.toFixed(1)}" y="${padding.top}" width="${bandW.toFixed(1)}" height="${chartH + 20}" fill="transparent" />
      </g>`;
    }).join("");

    const monthRows = months.map((m, idx) => {
      const net = m.income - m.expense;
      const netSign = net > 0 ? "+" : "";
      const netClass = net >= 0 ? "is-income" : "is-expense";
      return `<button type="button" class="trend-month-card" data-trend-month="${m.key}" data-trend-idx="${idx}" title="${escapeHtml(t('finance.openMonth',{month:m.fullLabel}))}">
        <span class="trend-month-name">${escapeHtml(m.label)}</span>
        <span class="trend-month-inc">${escapeHtml(formatMoney(m.income))}</span>
        <span class="trend-month-exp">${escapeHtml(formatMoney(m.expense))}</span>
        <span class="trend-month-net ${netClass}">${netSign}${escapeHtml(formatMoney(net))}</span>
      </button>`;
    }).join("");

    const unconvertedBanner = trendUnconverted > 0
      ? `<p class="finance-currency-note">${escapeHtml(fxText('moneyUI.note',{currency:primaryCurrency,count:trendUnconverted}))}</p>`
      : "";

    wrap.innerHTML = `
      <div class="finance-chart-stage">
        <div class="finance-chart-tooltip hidden" id="financeChartTooltip" role="status" aria-live="polite"></div>
        <svg class="finance-chart-svg" viewBox="0 0 ${svgWidth} ${svgHeight}" width="${svgWidth}" height="${svgHeight}" role="img" aria-label="${escapeHtml(t('finance.chartAria',{count:trendRangeMonths}))}">
          <defs>
            <linearGradient id="finIncomeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--ds-success)" stop-opacity="0.16" />
              <stop offset="100%" stop-color="var(--ds-success)" stop-opacity="0.01" />
            </linearGradient>
          </defs>
          ${gridLines}
          ${areaInc ? `<path d="${areaInc}" fill="url(#finIncomeGrad)" />` : ""}
          <path d="${pathInc}" fill="none" stroke="var(--ds-success)" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" />
          <path d="${pathExp}" fill="none" stroke="var(--ds-error)" stroke-width="2.25" stroke-dasharray="6 3" stroke-linecap="round" stroke-linejoin="round" />
          ${xLabels}
          ${hitBands}
        </svg>
      </div>
      ${unconvertedBanner}
      <div class="finance-trend-month-table">
        <div class="finance-trend-month-head" aria-hidden="true"><span>${escapeHtml(t('ledger.budgetMonth'))}</span><span>${escapeHtml(t('search.income'))}</span><span>${escapeHtml(t('search.expense'))}</span><span>${escapeHtml(t('finance.delta'))}</span></div>
        <div class="finance-trend-month-grid" id="financeTrendMonthList" aria-label="${escapeHtml(t('finance.monthly'))}">${monthRows}</div>
        <p class="finance-currency-note">${escapeHtml(t('finance.formula'))}</p>
      </div>`;

    const stage = wrap.querySelector(".finance-chart-stage");
    const tooltip = wrap.querySelector("#financeChartTooltip");
    const bands = [...wrap.querySelectorAll(".finance-chart-band")];
    const rowEls = [...wrap.querySelectorAll(".trend-month-card")];

    const setActivePoint = (idx) => {
      activeChartHoverIdx = idx;
      bands.forEach((b, i) => {
        const active = i === idx;
        b.classList.toggle("is-active", active);
        const line = b.querySelector(".finance-chart-crosshair");
        if (line) line.setAttribute("opacity", active ? "1" : "0");
        b.querySelector(".finance-dot-inc")?.setAttribute("r", active ? "6" : (compact ? "3.5" : "4.5"));
        b.querySelector(".finance-dot-exp")?.setAttribute("r", active ? "6" : (compact ? "3.5" : "4.5"));
      });
      rowEls.forEach((r, i) => r.classList.toggle("is-highlighted", i === idx));
      if (!tooltip) return;
      if (idx < 0 || idx >= pointsIncome.length) {
        tooltip.classList.add("hidden");
        return;
      }
      const p = pointsIncome[idx];
      const net = p.val - p.exp;
      const netSign = net > 0 ? "+" : "";
      tooltip.innerHTML = `
        <strong>${escapeHtml(p.fullLabel)} <small>${escapeHtml(fxText('moneyUI.count',{count:p.count}))}</small></strong>
        <div class="finance-tooltip-row"><span class="is-income">${escapeHtml(t('search.income'))}</span><b>${escapeHtml(formatMoney(p.val))}</b></div>
        <div class="finance-tooltip-row"><span class="is-expense">${escapeHtml(t('search.expense'))}</span><b>${escapeHtml(formatMoney(p.exp))}</b></div>
        <div class="finance-tooltip-row"><span>${escapeHtml(t('finance.delta'))}</span><b>${netSign}${escapeHtml(formatMoney(net))}</b></div>`;
      tooltip.classList.remove("hidden");
      const stageW = stage?.clientWidth || svgWidth;
      const tipW = tooltip.offsetWidth || 156;
      const anchorX = (p.x / svgWidth) * stageW;
      const clampedX = Math.max(8, Math.min(stageW - tipW - 8, anchorX - tipW / 2));
      tooltip.style.left = `${Math.round(clampedX)}px`;
    };

    bands.forEach((band, idx) => {
      band.addEventListener("pointerenter", () => setActivePoint(idx));
      band.addEventListener("pointerdown", () => setActivePoint(idx));
      band.addEventListener("focus", () => setActivePoint(idx));
      band.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight" && idx + 1 < bands.length) {
          event.preventDefault();
          bands[idx + 1].focus();
        } else if (event.key === "ArrowLeft" && idx - 1 >= 0) {
          event.preventDefault();
          bands[idx - 1].focus();
        }
      });
    });
    stage?.addEventListener("pointerleave", () => setActivePoint(-1));
    rowEls.forEach((row, idx) => {
      row.addEventListener("pointerenter", () => setActivePoint(idx));
      row.addEventListener("pointerleave", () => setActivePoint(-1));
      row.addEventListener("click", () => {
        const targetMonth = row.dataset.trendMonth;
        if (!targetMonth) return;
        if (element("financeMonthFilter")) element("financeMonthFilter").value = targetMonth;
        ledgerAllMonths = false;
        setSubView("ledger");
        renderAll();
      });
    });
    if (activeChartHoverIdx >= 0 && activeChartHoverIdx < months.length) {
      setActivePoint(activeChartHoverIdx);
    }

    restoreTrendState();
  }

  function renderOverviewPanels() {
    if (!store) return;
    const recentHost = element("financeOverviewRecentList");
    if (recentHost) {
      const recent = Object.values(store.transactions || {})
        .filter((item) => item && item.status === "active")
        .sort((a, b) => Number(b.occurred_at_ms || 0) - Number(a.occurred_at_ms || 0))
        .slice(0, 5);
      if (!recent.length) {
        recentHost.innerHTML = `<p class="finance-empty-inline">${escapeHtml(t('finance.recentEmpty'))}</p>`;
      } else {
        recentHost.innerHTML = recent.map((item) => {
          const title = item.merchant || item.counterparty || categoryName(item.category_id);
          const sign = item.direction === "expense" ? "-" : "+";
          const dirLabel = { income: t('search.income'), expense: t('search.expense'), refund: t('search.refund') }[item.direction] || "";
          const dateShort = formatDateTime(new Date(item.occurred_at_ms), { month: "numeric", day: "numeric" });
          return `<button type="button" class="finance-overview-tx-row" data-finance-edit="${escapeHtml(item.id)}">
            <span class="finance-overview-tx-main"><span class="finance-direction is-${escapeHtml(item.direction)}">${dirLabel}</span><strong>${escapeHtml(title)}</strong><small>${escapeHtml(categoryName(item.category_id))} · ${escapeHtml(dateShort)}</small></span>
            <strong class="finance-overview-tx-amt is-${escapeHtml(item.direction)}">${sign}${escapeHtml(formatFinanceMoney(item.amount_minor, item.currency))}</strong>
          </button>`;
        }).join("");
      }
    }
    const budgetsHost = element("financeOverviewBudgets");
    if (budgetsHost) {
      const today = localDateKey();
      const budgets = activeValues("budgets").filter((item) => (!item.starts_on || item.starts_on <= today) && (!item.ends_on || item.ends_on >= today));
      if (!budgets.length) {
        budgetsHost.innerHTML = `<div class="finance-empty-inline"><p>${escapeHtml(t('finance.noBudget'))}</p><button type="button" class="button-secondary" data-finance-action="budgets">${escapeHtml(t('finance.setBudget'))}</button></div>`;
      } else {
        budgetsHost.innerHTML = budgets.slice(0, 4).map((item) => {
          const currency = item.currency || "CNY";
          const spent = categoryExpense(item.category_id, item);
          const remaining = item.amount_minor - spent;
          const percent = Math.min(100, Math.round((spent / Math.max(1, item.amount_minor)) * 100));
          return `<article class="finance-budget-status${remaining < 0 ? " is-over" : ""}"><div><strong>${escapeHtml(item.category_id ? categoryName(item.category_id) : t('finance.monthlyTotal'))}</strong><span>${remaining < 0 ? fxText('moneyUI.over',{value:formatFinanceMoney(-remaining,currency)}) : fxText('moneyUI.remaining',{value:formatFinanceMoney(remaining,currency)})}</span></div><progress class="finance-progress" max="100" value="${percent}"></progress><small>${escapeHtml(fxText('moneyUI.spent',{value:formatNumber(percent/100,{style:'percent',maximumFractionDigits:2})}))} · ${formatFinanceMoney(spent, currency)} / ${formatFinanceMoney(item.amount_minor, currency)}</small></article>`;
        }).join("");
      }
    }
    syncPendingBadges();
  }

  function syncPendingBadges() {
    const candidateCount = Number(element("financePendingCount")?.textContent) || 0;
    const recoveryCount = Number(element("financeRecoveryCount")?.textContent) || 0;
    const totalPending = candidateCount + recoveryCount;
    const tabBadge = element("financeTabLedgerBadge");
    if (tabBadge) {
      tabBadge.textContent = String(totalPending);
      tabBadge.hidden = totalPending <= 0;
      tabBadge.classList.toggle("hidden", totalPending <= 0);
    }
    const banner = element("financeOverviewPendingBanner");
    const textEl = element("financeOverviewPendingText");
    if (banner && textEl) {
      banner.classList.toggle("hidden", totalPending <= 0);
      if (totalPending > 0) textEl.textContent = t('finance.reviewCount',{count:totalPending});
    }
  }

  function renderAnalyticsHistory() {
    const host = element("financeAnalyticsMonths");
    if (!host || !store) return;
    const { months, primaryCurrency, unit } = buildMonthlySeries(12);
    const activeMonths = months.filter((m) => m.hasData).reverse();
    if (!activeMonths.length) {
      host.innerHTML = `<p class="finance-empty-inline">${escapeHtml(t('finance.emptyCompare'))}</p>`;
      return;
    }
    const fmt = (v) => formatFinanceMoney(Math.round(v * unit), primaryCurrency);
    host.innerHTML = `<div class="finance-analytics-table">
      <div class="finance-analytics-thead"><span>${escapeHtml(t('ledger.budgetMonth'))}</span><span>${escapeHtml(t('search.income'))}</span><span>${escapeHtml(t('search.expense'))}</span><span>${escapeHtml(t('finance.delta'))}</span><span>${escapeHtml(t('finance.entriesCount'))}</span></div>
      ${activeMonths.map((m) => {
        const net = m.income - m.expense;
        return `<div class="finance-analytics-trow"><strong>${escapeHtml(m.fullLabel)}</strong><span class="is-income">${escapeHtml(fmt(m.income))}</span><span class="is-expense">${escapeHtml(fmt(m.expense))}</span><span class="${net >= 0 ? "is-income" : "is-expense"}">${net > 0 ? "+" : ""}${escapeHtml(fmt(net))}</span><small>${escapeHtml(fxText('moneyUI.count',{count:m.count}))}</small></div>`;
      }).join("")}
    </div>`;
  }

  function renderTransactions() {
    const list = element("financeTransactionList");
    if (!list || !store) return;
    const filters = {
      query: element("financeSearchInput")?.value,
      direction: element("financeDirectionFilter")?.value,
      category_id: element("financeCategoryFilter")?.value,
      status: element("financeStatusFilter")?.value,
      month: ledgerAllMonths ? "" : currentMonth(),
    };
    const filter = JSON.stringify([currentAccountId, filters]);
    if (ledgerFilter !== filter) { ledgerFilter = filter; ledgerLimit = CLIENT_PAGE_SIZE; }
    const filtered = filterFinanceTransactions(Object.values(store.transactions), filters);
    renderHistoryNavigation();
    if (element("financeTransactionCount")) element("financeTransactionCount").textContent = t('finance.entries',{count:filtered.length});
    if (element("financeRecordedCount")) element("financeRecordedCount").textContent = String(filtered.length);
    recordedDisclosure?.restore();
    // Collapsed on phones: the summary line has to state the current filter so
    // the list is never silently filtered by hidden controls.
    const filterSummary = element("financeFilterSummary");
    if (filterSummary) {
      const month = ledgerAllMonths ? t('finance.allMonths') : currentMonth();
      const direction = { income: t('search.income'), expense: t('search.expense'), refund: t('search.refund') }[element("financeDirectionFilter")?.value || ""] || t('ledger.allTypes');
      const status = { deleted: t('ledger.deleted'), all: t('ledger.allStates') }[element("financeStatusFilter")?.value || "active"] || t('ledger.current');
      const query = safeText(element("financeSearchInput")?.value, 24);
      filterSummary.textContent = [month, direction, status, query ? `“${query}”` : ""].filter(Boolean).join(" · ");
    }
    const totalAllStatusMatches = Object.values(store.transactions).filter((item) => {
      const targetStatus = filters.status || "active";
      return targetStatus === "all" || (item.status || "active") === targetStatus;
    }).length;
    const totalAllMonthsActive = Object.values(store.transactions).filter((item) => (item.status || "active") === "active").length;
    const hasSearchOrTypeFilter = Boolean(filters.query || filters.direction || filters.category_id);
    let emptyHtml;
    if (!store.last_sync_at && !store.pending?.length && store.last_error) {
      emptyHtml = `<div class="finance-empty"><strong>${escapeHtml(t('finance.unavailable'))}</strong><p>${escapeHtml(safeText(store.last_error, 120) || t('finance.checkNetwork'))}</p><div class="action-row compact"><button class="button-secondary" type="button" data-finance-action="sync">${escapeHtml(t('finance.retryRead'))}</button><button class="button-ghost" type="button" data-finance-action="add">${escapeHtml(t('ledger.add'))}</button></div></div>`;
    } else if (!store.last_sync_at && Object.keys(store.transactions).length === 0) {
      emptyHtml = `<div class="finance-empty"><strong>${escapeHtml(t('finance.notLoaded'))}</strong><p>${escapeHtml(t('finance.syncHint'))}</p><div class="action-row compact"><button class="button-secondary" type="button" data-finance-action="sync">${escapeHtml(t('ledger.sync'))}</button><button class="button-ghost" type="button" data-finance-action="add">${escapeHtml(t('ledger.add'))}</button></div></div>`;
    } else if (hasSearchOrTypeFilter && totalAllStatusMatches > 0) {
      emptyHtml = `<div class="finance-empty"><strong>${escapeHtml(t('finance.noMatch'))}</strong><p>${escapeHtml(fxText('moneyUI.retained',{count:totalAllMonthsActive}))}</p><div class="action-row compact"><button class="button-secondary" type="button" data-finance-action="clear-filters">${escapeHtml(t('finance.reset'))}</button></div></div>`;
    } else if (!ledgerAllMonths && totalAllMonthsActive > 0) {
      emptyHtml = `<div class="finance-empty"><strong>${escapeHtml(fxText('moneyUI.empty',{month:currentMonth(),count:totalAllMonthsActive}))}</strong><p>${escapeHtml(t('finance.otherMonths'))}</p><div class="action-row compact"><button class="button-secondary" type="button" data-finance-action="all-months">${escapeHtml(fxText('moneyUI.other',{count:totalAllMonthsActive}))}</button><button class="button-ghost" type="button" data-finance-action="add">${escapeHtml(t('ledger.add'))}</button></div></div>`;
    } else {
      emptyHtml = `<div class="finance-empty"><strong>${escapeHtml(t('finance.emptyLedger'))}</strong><p>${escapeHtml(t('finance.emptyHint'))}</p><div class="action-row compact"><button class="button-secondary" type="button" data-finance-action="add">${escapeHtml(t('ledger.add'))}</button></div></div>`;
    }

    const visible = filtered.slice(0, ledgerLimit);
    reconcileKeyedRows(list, visible, {
      key: item => item.id,
      signature: item => JSON.stringify([displayLanguage(), item, categoryName(item.category_id)]),
      empty: emptyHtml,
      render: (item) => {
      const title = item.merchant || item.counterparty || (item.source_kind === "automatic" ? t('finance.unknownMerchant') : categoryName(item.category_id));
      const sign = item.direction === "expense" ? "-" : "+";
      const directionLabel = { income: t('search.income'), expense: t('search.expense'), refund: t('search.refund') }[item.direction];
      return `<article class="finance-transaction${item.status === "deleted" ? " is-deleted" : ""}" data-finance-transaction="${escapeHtml(item.id)}">
        <div class="finance-transaction-main"><span class="finance-direction is-${escapeHtml(item.direction)}">${directionLabel}</span><div class="finance-transaction-title-col"><strong title="${escapeHtml(title)}">${escapeHtml(title)}</strong>${item.note ? `<p title="${escapeHtml(item.note)}">${escapeHtml(item.note)}</p>` : ""}</div></div>
        <div class="finance-transaction-cat">${escapeHtml(categoryName(item.category_id))}${isAuthorizationControl(item) ? fxText('moneyUI.hold') : ""}${item.currency_review_required ? fxText('moneyUI.review') : ""}</div>
        <div class="finance-transaction-time">${escapeHtml(formatDateTime(new Date(item.occurred_at_ms), { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }))}${item.source_kind === "automatic" ? fxText('moneyUI.android') : ""}${item.native_notification_pending ? fxText('moneyUI.sync') : ""}${item.status === "deleted" ? fxText('moneyUI.deleted') : ""}</div>
        <div class="finance-transaction-side"><strong class="is-${escapeHtml(item.direction)}">${sign}${escapeHtml(formatFinanceMoney(item.amount_minor, item.currency))}</strong><div class="finance-row-actions">${item.status === "deleted" ? `<button class="button-ghost" type="button" data-finance-restore="${escapeHtml(item.id)}">${escapeHtml(fxText('moneyUI.restore'))}</button>` : `<button class="button-ghost" type="button" data-finance-edit="${escapeHtml(item.id)}">${escapeHtml(fxText('moneyUI.edit'))}</button><button class="button-ghost danger-text" type="button" data-finance-delete="${escapeHtml(item.id)}">${escapeHtml(t('common.delete'))}</button>`}</div></div>
      </article>`;
      },
    });
    const more = element("financeLedgerMoreBtn");
    if (more) { more.hidden = visible.length >= filtered.length; more.textContent = t('finance.more',{shown:visible.length,total:filtered.length}); }
    list.setAttribute("aria-busy", "false");
  }

  function categoryExpense(categoryId, budget) {
    const start = budget.starts_on ? new Date(`${budget.starts_on}T00:00:00`).getTime() : 0;
    const end = budget.ends_on ? new Date(`${budget.ends_on}T23:59:59.999`).getTime() : Number.MAX_SAFE_INTEGER;
    const budgetCurrency = budget.currency || "CNY";
    return Object.values(store.transactions).filter((item) => item.status === "active" && item.direction === "expense"
      && !isAuthorizationControl(item) && (item.currency || "CNY") === budgetCurrency
      && (!categoryId || item.category_id === categoryId) && item.occurred_at_ms >= start && item.occurred_at_ms <= end)
      .reduce((total, item) => total + item.amount_minor, 0);
  }

  function renderBudgets() {
    const list = element("financeBudgetSummary");
    if (!list || !store) return;
    const today = localDateKey();
    const budgets = activeValues("budgets").filter((item) => (!item.starts_on || item.starts_on <= today) && (!item.ends_on || item.ends_on >= today));
    if (!budgets.length) {
      list.innerHTML = `<p class="finance-empty-inline">${escapeHtml(t('finance.noCurrentBudget'))}</p>`;
      return;
    }
    list.innerHTML = budgets.map((item) => {
      const currency = item.currency || "CNY";
      const spent = categoryExpense(item.category_id, item);
      const remaining = item.amount_minor - spent;
      const percent = Math.min(100, Math.round(spent / item.amount_minor * 100));
      return `<article class="finance-budget-status${remaining < 0 ? " is-over" : ""}"><div><strong>${escapeHtml(item.category_id ? categoryName(item.category_id) : t('finance.monthlyTotal'))}${currency !== "CNY" ? `（${currency}）` : ""}</strong><span>${remaining < 0 ? fxText('moneyUI.over',{value:formatFinanceMoney(-remaining,currency)}) : fxText('moneyUI.remaining',{value:formatFinanceMoney(remaining,currency)})}</span></div><progress class="finance-progress" max="100" value="${percent}" aria-label="${escapeHtml(fxText('moneyUI.percent',{rate:formatNumber(percent/100,{style:'percent',maximumFractionDigits:2})}))}"></progress><small>${escapeHtml(fxText('moneyUI.spent',{value:formatFinanceMoney(spent,currency)}))} / ${formatFinanceMoney(item.amount_minor, currency)}</small></article>`;
    }).join("");
  }

  function renderCategoryStats() {
    const list = element("financeCategoryStats");
    if (!list || !store) return;
    const bounds = monthBounds(currentMonth());
    const quote = displayCurrency();
    const snapshots = referenceSnapshots();
    const values = new Map();
    for (const item of Object.values(store.transactions)) {
      if (item.status !== "active" || item.direction !== "expense" || isAuthorizationControl(item) || (bounds && (item.occurred_at_ms < bounds.startMs || item.occurred_at_ms >= bounds.endMs))) continue;
      const ref = referenceValue(item, quote, { snapshots });
      if (ref.status !== "same_currency" && ref.status !== "reference") continue;
      const key = item.category_id || "uncategorized";
      values.set(key, (values.get(key) || 0) + ref.amount_minor);
    }
    const entries = [...values.entries()].sort((a, b) => b[1] - a[1]);
    const totalSpent = entries.reduce((sum, [, amt]) => sum + amt, 0) || 1;
    const maximum = entries[0]?.[1] || 1;
    list.innerHTML = entries.length ? entries.slice(0, 8).map(([id, amount], idx) => {
      const label = id === "uncategorized" ? t('search.uncategorized') : categoryName(id);
      const pct = Math.max(1, Math.round((amount / totalSpent) * 100));
      const catColor = store.categories?.[id]?.color || `var(--ds-fin-chart-cat-${(idx % 6) + 1}, var(--ds-action-primary))`;
      return `<div class="finance-category-stat"><span class="finance-cat-label"><i class="finance-cat-dot" data-dot-color="${escapeHtml(catColor)}" aria-hidden="true"></i>${escapeHtml(label)} <small>${pct}%</small></span><progress max="${maximum}" value="${amount}" aria-label="${escapeHtml(label)} ${escapeHtml(formatFinanceMoney(amount, quote))}"></progress><strong>${escapeHtml(formatFinanceMoney(amount, quote))}</strong></div>`;
    }).join("") : `<p class="finance-empty-inline">${escapeHtml(t('finance.noExpenses'))}</p>`;
    list.querySelectorAll?.("[data-dot-color]")?.forEach?.((dot) => {
      dot.style.backgroundColor = dot.dataset.dotColor || "";
    });
  }

  function cancelDeferredRendering() {
    window.clearTimeout(searchTimer);
    window.clearTimeout(insightsTimer);
    window.cancelAnimationFrame(insightsFrame);
    searchTimer = insightsTimer = insightsFrame = 0;
  }

  function scheduleInsights() {
    const signature = JSON.stringify([displayLanguage(), currentAccountId, currentMonth(), store.categories, store.budgets,
      Object.values(store.transactions).map(item => [item.id, item.status, item.direction, item.amount_minor, item.category_id, item.occurred_at_ms])]);
    if (signature === insightsSignature) return;
    window.clearTimeout(insightsTimer);
    window.cancelAnimationFrame(insightsFrame);
    const accountId = currentAccountId;
    for (const id of ["financeBudgetSummary", "financeCategoryStats"]) element(id)?.setAttribute("aria-busy", "true");
    // Let the ledger paint before calculating the independent insight panels.
    insightsFrame = window.requestAnimationFrame(() => {
      insightsFrame = 0;
      insightsTimer = window.setTimeout(() => {
        insightsTimer = 0;
        if (!store || accountId !== currentAccountId || element("financePage")?.classList.contains("hidden")) return;
        renderBudgets();
        renderCategoryStats();
        renderAnalyticsHistory();
        insightsSignature = signature;
        for (const id of ["financeBudgetSummary", "financeCategoryStats"]) element(id)?.setAttribute("aria-busy", "false");
      }, 0);
    });
  }

  function renderUndo() {
    const bar = element("financeUndoBar");
    if (!bar) return;
    bar.classList.toggle("hidden", !undoTransactionId);
  }

  function renderAll() {
    if (!store) return;
    if (!hasAccess()) {
      setSyncState(fxText('moneyUI.membership'), "warning", fxText('moneyUI.retainedData'));
      return;
    }
    renderCategoryOptions();
    renderSummary();
    renderTransactions();
    renderOverviewPanels();
    scheduleInsights();
    renderUndo();
    const pending = store.pending.length + Object.values(store.transactions).filter(item => item.native_notification_pending).length;
    element("financeResolveConflictBtn")?.classList.toggle("hidden", !conflictPending);
    if (conflictPending) setSyncState(t('ledger.conflict'), 'warning', t('ledger.confirmCount', {count:pending}));
    else if (syncPromise) setSyncState(t('ledger.syncing'), 'info', t('ledger.syncCount', {count:pending}), true);
    else if (store.last_error) setSyncState(t('ledger.syncError'), 'error', store.last_error + (pending ? t('ledger.localCount',{count:pending}) : ''));
    else if (pending) setSyncState(t(navigator.onLine === false ? 'ledger.connect' : 'ledger.wait'), 'warning', t('ledger.pendingCount',{count:pending}));
    else {
      setSyncState(t('nav.synced'), 'success', store.last_sync_at ? t('ledger.lastSync',{time:new Date(store.last_sync_at).toLocaleString(displayLanguage())}) : t('ledger.cloudReady'));
      const msgEl = element("financeMessage");
      if (msgEl?.dataset.awaitingSync === 'true') {
        setMessage(t('ledger.saved'), "success", { autoDismissMs: 2800 });
      }
    }
  }

  function queueOperation(type, entity, payload = null) {
    ensureStore();
    const kind = type.split(".")[0];
    if (store.pending.length >= MAX_PENDING_OPERATIONS) throw new Error(fxText('moneyUI.queue'));
    const baseRevision = Math.max(0, Number(entity.revision) || 0);
    const operation = {
      operation_id: randomId("op"),
      type,
      entity_id: entity.id,
      base_revision: baseRevision,
      ...(payload ? { payload } : {}),
      queued_at_ms: Date.now(),
    };
    store.pending.push(operation);
    const collection = financeCollection(store, kind);
    if (collection?.[entity.id]) collection[entity.id].revision = baseRevision + 1;
    persist();
    renderAll();
    if (navigator.onLine !== false) syncNow().catch(() => {});
    return operation;
  }

  function applyOperationResult(result) {
    for (const kind of VALID_ENTITY_KINDS) {
      const clean = entityNormalizer(kind)(result?.[kind]);
      const collection = financeCollection(store, kind);
      if (clean && collection) collection[clean.id] = clean;
    }
  }

  function applyChangesPayload(payload) {
    for (const change of Array.isArray(payload?.changes) ? payload.changes : []) {
      const hasPending = store.pending.some((operation) => operation.entity_id === change.entity_id);
      if (!hasPending) applyFinanceChange(store, change);
      else store.server_version = Math.max(store.server_version, Number(change.version || 0));
    }
    store.server_version = Math.max(store.server_version, Number(payload?.server_version || payload?.next_since || 0));
  }

  async function fetchAllTransactions(includeDeleted = true, owner = readOwner()) {
    const result = {};
    let before = "";
    let beforeId = "";
    for (let page = 0; page < 60; page += 1) {
      const query = new URLSearchParams({ limit: String(CLIENT_PAGE_SIZE), include_deleted: String(includeDeleted) });
      if (before) query.set("before", before);
      if (beforeId) query.set("before_id", beforeId);
      const data = await readForOwner(`/api/finance/transactions?${query}`, owner);
      for (const item of data.transactions || []) {
        const clean = normalizeTransaction(item);
        if (clean) result[clean.id] = clean;
      }
      if (!data.next_before || !data.next_before_id || (data.transactions || []).length < CLIENT_PAGE_SIZE) break;
      before = String(data.next_before);
      beforeId = String(data.next_before_id);
    }
    return result;
  }

  function mergeServerEntity(kind, item) {
    const clean = entityNormalizer(kind)(item);
    if (!clean) return;
    const hasPending = store.pending.some((operation) => operation.entity_id === clean.id);
    const collection = financeCollection(store, kind);
    if (!collection) return;
    const current = collection[clean.id];
    if (!hasPending && (!current || clean.revision >= current.revision)) collection[clean.id] = clean;
  }

  async function hydrate(owner) {
    const bootstrap = await readForOwner("/api/finance/bootstrap", owner);
    for (const category of bootstrap.categories || []) mergeServerEntity("category", category);
    for (const budget of bootstrap.budgets || []) mergeServerEntity("budget", budget);
    // A count mismatch means something never reached this client through the
    // change feed; re-read the server pages instead of trusting the cursor.
    const localActive = Object.values(store.transactions).filter((item) => item.status === "active").length;
    if (!store.hydrated || !store.notification_identity_hydrated || Number(bootstrap.transaction_count || 0) > localActive) {
      const serverTransactions = await fetchAllTransactions(true, owner);
      requireOwner(owner);
      for (const item of Object.values(serverTransactions)) mergeServerEntity("transaction", item);
      store.hydrated = true;
      store.notification_identity_hydrated = true;
      // Only a completed snapshot may advance to the bootstrap watermark.
      // A cheap count refresh must not skip edits/deletes in the change feed.
      store.server_version = Math.max(store.server_version, Number(bootstrap.server_version || 0));
    }
  }

  async function pullChanges(owner) {
    let since = store.server_version;
    for (let page = 0; page < 20; page += 1) {
      const data = await readForOwner(`/api/finance/changes?since=${encodeURIComponent(since)}&limit=250`, owner);
      applyChangesPayload(data);
      since = Number(data.next_since || data.server_version || since);
      if (!data.has_more) break;
    }
  }

  async function performSync(owner) {
    requireOwner(owner);
    conflictPending = false;
    store.last_error = "";
    renderAll();
    // Always ask for the bootstrap summary. It is a cheap read and it is the
    // repair path for a ledger that already advanced its cursor past a change
    // it never projected (for example an automatic Android booking that used
    // to be published as a raw_event change): when the server reports more
    // active transactions than this client holds, hydrate() re-pages the full
    // transaction list and merges it.
    await hydrate(owner);
    requireOwner(owner);
    await pullChanges(owner);
    requireOwner(owner);
    while (store.pending.length) {
      const batch = store.pending.slice(0, SYNC_BATCH_SIZE);
      const payloadOperations = batch.map(({ queued_at_ms: _queuedAt, ...operation }) => operation);
      const data = await api("/api/finance/sync", {
        schema_version: SCHEMA_VERSION,
        device_id: store.device_id,
        platform: "web",
        device_label: "浏览器",
        client_version: appVersion,
        since_version: store.server_version,
        operations: payloadOperations,
      }, { controller: owner.controller, timeoutMs: 30000 });
      requireOwner(owner);
      const completed = new Set(batch.map((item) => item.operation_id));
      store.pending = store.pending.filter((item) => !completed.has(item.operation_id));
      for (const result of data.operation_results || []) applyOperationResult(result);
      applyChangesPayload(data);
      persist();
    }
    await pullChanges(owner);
    requireOwner(owner);
    store.last_sync_at = timestamp();
    store.last_error = "";
    persist();
  }

  async function syncNow() {
    ensureStore();
    if (!hasAccess() || suspended) return false;
    invalidationGeneration += 1;
    if (syncPromise) return syncPromise;
    // navigator.onLine is only a hint. A real request is the authoritative
    // connectivity check, especially immediately after a network handoff.
    syncController = new AbortController();
    const owner = readOwner(syncController);
    // One drain owns every joined caller. Signals during a pull advance the
    // target; finite bursts coalesce into a fresh observation, even pending=0.
    // A failure exits without acknowledging its target (no retry spin).
    const run = Promise.resolve().then(async () => {
      do {
        const target = invalidationGeneration;
        await performSync(owner);
        requireOwner(owner);
        observedGeneration = target;
      } while (observedGeneration < invalidationGeneration);
      return true;
    }).catch((error) => {
      if (!ownerCurrent(owner)) return false;
      if (error?.name === "AbortError") return false;
      if (error?.code === "finance_membership_required") {
        serverDeniedAccess = true;
        element("financeLocked")?.classList.remove("hidden");
        element("financeWorkspace")?.classList.add("hidden");
        store.last_error = fxText('moneyUI.expiredPlan');
        setSyncState(fxText('moneyUI.membership'), "warning", fxText('moneyUI.localData'));
        persist();
        return false;
      }
      if (["finance_write_conflict", "transaction_conflict", "finance_record_conflict", "sync_version_conflict"].includes(error?.code)) {
        conflictPending = true;
        store.last_error = fxText('moneyUI.otherDevice');
      } else {
        store.last_error = safeText(error?.message || fxText('moneyUI.failed'), 240);
      }
      persist();
      return false;
    }).finally(() => {
      if (syncPromise !== run) return;
      syncPromise = null;
      syncController = null;
      renderAll();
    });
    syncPromise = run;
    renderAll();
    return syncPromise;
  }

  /**
   * Confirming a notification candidate creates a server transaction. Pull the
   * ledger again and verify the returned id is really present locally; if the
   * cursor path missed it, force a full transaction pull before reporting
   * success, so the UI can never claim "记账成功" while the list stays empty.
   */
  async function verifyTransaction(transactionId) {
    ensureStore();
    const owner = readOwner();
    await syncNow();
    if (!ownerCurrent(owner)) return false;
    if (!transactionId) return true;
    if (store.transactions[transactionId]) {
      renderAll();
      return true;
    }
    try {
      const remote = await fetchAllTransactions(true, owner);
      requireOwner(owner);
      for (const item of Object.values(remote)) mergeServerEntity("transaction", item);
      persist();
      renderAll();
    } catch (_) {
      // Fall through: the caller reports the honest result.
    }
    return ownerCurrent(owner) && Boolean(store.transactions[transactionId]);
  }

  async function resolveConflict() {
    ensureStore();
    const owner = readOwner();
    const remoteTransactions = await fetchAllTransactions(true, owner);
    const bootstrap = await readForOwner("/api/finance/bootstrap", owner);
    const remote = {
      transaction: remoteTransactions,
      category: Object.fromEntries((bootstrap.categories || []).map((item) => [item.id, item])),
      budget: Object.fromEntries((bootstrap.budgets || []).map((item) => [item.id, item])),
    };
    const rebased = [];
    const predictedRevision = new Map();
    for (const operation of store.pending) {
      const kind = operation.type.split(".")[0];
      const serverItem = entityNormalizer(kind)(remote[kind][operation.entity_id]);
      const targetStatus = operation.type.endsWith(".delete") ? "deleted" : operation.type.endsWith(".restore") ? "active" : "";
      if (targetStatus && serverItem?.status === targetStatus) {
        const collection = financeCollection(store, kind);
        if (serverItem && collection) collection[serverItem.id] = serverItem;
        continue;
      }
      const revisionKey = `${kind}:${operation.entity_id}`;
      const baseRevision = predictedRevision.has(revisionKey)
        ? predictedRevision.get(revisionKey)
        : Number(serverItem?.revision || 0);
      rebased.push({ ...operation, operation_id: randomId("op"), base_revision: baseRevision, queued_at_ms: Date.now() });
      predictedRevision.set(revisionKey, baseRevision + 1);
    }
    store.pending = rebased;
    store.server_version = Number(bootstrap.server_version || store.server_version);
    conflictPending = false;
    store.last_error = "";
    for (const [revisionKey, revision] of predictedRevision.entries()) {
      const [kind, ...idParts] = revisionKey.split(":");
      const id = idParts.join(":");
      const collection = financeCollection(store, kind);
      if (collection?.[id]) collection[id].revision = revision;
    }
    persist();
    renderAll();
    return syncNow();
  }

  function openLayer(id) {
    if (openDialog) return openDialog(id);
    const layer = element(id);
    if (!layer) return;
    layer.classList.remove("hidden");
    layer.setAttribute("aria-hidden", "false");
    layer.querySelector("input:not([type=hidden]), select, button")?.focus();
  }

  function closeLayer(id) {
    if (closeDialog) return closeDialog(id);
    const layer = element(id);
    if (!layer) return;
    layer.classList.add("hidden");
    layer.setAttribute("aria-hidden", "true");
  }

  function openTransactionEditor(id = "") {
    ensureStore();
    const item = id ? store.transactions[id] : null;
    if (item?.native_notification_pending) { setMessage(fxText('moneyUI.editWait'), "info"); return; }
    const currency = item?.currency || accountCurrency();
    element("financeTransactionId").value = item?.id || "";
    element("financeTransactionDirection").value = item?.direction || "expense";
    if (element("financeTransactionCurrency")) element("financeTransactionCurrency").value = currency;
    element("financeTransactionAmount").value = item ? moneyText(item.amount_minor, currency) : "";
    element("financeTransactionCategory").value = item?.category_id || "";
    element("financeTransactionMerchant").value = item?.merchant || "";
    element("financeTransactionCounterparty").value = item?.counterparty || "";
    element("financeTransactionNote").value = item?.note || "";
    const date = item ? new Date(item.occurred_at_ms) : new Date();
    const offset = date.getTimezoneOffset() * 60000;
    element("financeTransactionTime").value = new Date(date.getTime() - offset).toISOString().slice(0, 16);
    element("financeTransactionModalTitle").textContent = item ? t('finance.edit') : t('ledger.add');
    const metaBox = element("financeTransactionDrawerMeta");
    if (metaBox) {
      if (item) {
        const dirLabel = { income: t('search.income'), expense: t('search.expense'), refund: t('search.refund') }[item.direction] || item.direction;
        const sourceLabel = item.source_kind === "automatic" ? t('finance.automatic') : t('finance.manual');
        const syncLabel = item.native_notification_pending ? t('finance.notSynced') : t('nav.synced');
        metaBox.innerHTML = `<span class="finance-direction is-${escapeHtml(item.direction)}">${dirLabel}</span><span>${sourceLabel}</span><span>${syncLabel} · v${Number(item.revision || 0)}</span>`;
        metaBox.classList.remove("hidden");
      } else {
        metaBox.innerHTML = "";
        metaBox.classList.add("hidden");
      }
    }
    const drawerDeleteBtn = element("financeTransactionDrawerDeleteBtn");
    if (drawerDeleteBtn) {
      drawerDeleteBtn.classList.toggle("hidden", !item || item.status === "deleted");
    }
    setMessage();
    openLayer("financeTransactionModal");
  }

  function submitTransaction(event) {
    event.preventDefault();
    ensureStore();
    const currency = element("financeTransactionCurrency")?.value || "CNY";
    const amountValidation = validateAmountText(element("financeTransactionAmount").value, fxText('moneyUI.amount'), currency);
    if (!amountValidation.valid) return invalidField(element("financeTransactionAmount"), amountValidation.message);
    const amountMinor = amountValidation.amountMinor;
    const occurredAt = new Date(element("financeTransactionTime").value).getTime();
    if (!Number.isSafeInteger(occurredAt) || occurredAt <= 0) return invalidField(element("financeTransactionTime"), t('finance.invalidTime'));
    const id = element("financeTransactionId").value || randomId("txn");
    const current = store.transactions[id];
    const item = normalizeTransaction({
      id,
      direction: element("financeTransactionDirection").value,
      amount_minor: amountMinor,
      currency,
      amount_exponent: amountValidation.amountExponent,
      category_id: element("financeTransactionCategory").value,
      merchant: element("financeTransactionMerchant").value,
      counterparty: element("financeTransactionCounterparty").value,
      note: element("financeTransactionNote").value,
      occurred_at_ms: occurredAt,
      source_kind: current?.source_kind || "manual",
      reconciliation_state: current?.reconciliation_state || "confirmed",
      status: "active",
      revision: current?.revision || 0,
      sync_version: current?.sync_version || 0,
      created_at: current?.created_at || timestamp(),
      updated_at: timestamp(),
      deleted_at: "",
      ...(current?.currency_review_required ? { currency_review_required: false, currency_decision_source: "user_confirmed" } : {}),
    });
    if (!item) return setMessage(t('finance.badEntry'), "error");
    store.transactions[id] = item;
    queueOperation("transaction.upsert", item, transactionPayload(item, {
      currency_review_acknowledged: Boolean(current?.currency_review_required),
    }));
    closeLayer("financeTransactionModal");
    setMessage(t(current ? 'ledger.updateLocal' : 'ledger.saveLocal'), 'success', {awaitingSync:true});
  }

  function deleteTransaction(id) {
    const item = store.transactions[id];
    if (item?.native_notification_pending) { setMessage(fxText('moneyUI.deleteWait'), "info"); return; }
    if (!item || item.status === "deleted") return;
    store.transactions[id] = { ...item, status: "deleted", deleted_at: timestamp(), updated_at: timestamp() };
    undoTransactionId = id;
    queueOperation("transaction.delete", item);
    setMessage(t('finance.deleted'), "success");
  }

  function restoreTransaction(id) {
    const item = store.transactions[id];
    if (!item || item.status !== "deleted") return;
    store.transactions[id] = { ...item, status: "active", deleted_at: "", updated_at: timestamp() };
    undoTransactionId = "";
    queueOperation("transaction.restore", item);
    setMessage(t('finance.restored'), "success");
  }

  function renderCategoryManager() {
    const list = element("financeCategoryManagerList");
    if (!list) return;
    const categories = activeValues("categories").sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
    list.innerHTML = categories.length ? categories.map((item) => `<div class="finance-manager-row"><span><input class="finance-color-chip" type="color" value="${escapeHtml(item.color)}" disabled tabindex="-1" aria-hidden="true" /><strong>${escapeHtml(item.name)}</strong><small>${{ income: t('ledger.incomeOnly'), expense: t('ledger.expenseOnly'), both: fxText('moneyUI.both') }[item.applies_to]}</small></span><span><button type="button" data-finance-category-edit="${escapeHtml(item.id)}">${escapeHtml(fxText('moneyUI.edit'))}</button><button class="danger-text" type="button" data-finance-category-delete="${escapeHtml(item.id)}">${escapeHtml(t('common.delete'))}</button></span></div>`).join("") : `<p class="finance-empty-inline">${escapeHtml(fxText('moneyUI.noCategories'))}</p>`;
  }

  function openCategoryManager() {
    element("financeCategoryId").value = "";
    element("financeCategoryName").value = "";
    element("financeCategoryAppliesTo").value = "both";
    element("financeCategoryColor").value = "#2563eb";
    renderCategoryManager();
    openLayer("financeCategoryModal");
  }

  function editCategory(id) {
    const item = store.categories[id];
    if (!item) return;
    element("financeCategoryId").value = item.id;
    element("financeCategoryName").value = item.name;
    element("financeCategoryAppliesTo").value = item.applies_to;
    element("financeCategoryColor").value = item.color;
    element("financeCategoryName").focus();
  }

  function submitCategory(event) {
    event.preventDefault();
    const nameInput = element("financeCategoryName");
    const normalizedName = safeText(nameInput.value, 80);
    if (!normalizedName) return invalidField(nameInput, fxText('moneyUI.name'));
    const id = element("financeCategoryId").value || randomId("cat");
    if (activeValues("categories").some((item) => item.id !== id && item.name.toLocaleLowerCase() === normalizedName.toLocaleLowerCase())) {
      return invalidField(nameInput, fxText('moneyUI.duplicate'));
    }
    const current = store.categories[id];
    const item = normalizeCategory({
      id,
      name: normalizedName,
      applies_to: element("financeCategoryAppliesTo").value,
      color: element("financeCategoryColor").value,
      status: "active",
      revision: current?.revision || 0,
      sync_version: current?.sync_version || 0,
      updated_at: timestamp(),
    });
    if (!item) return setMessage(t('finance.requiredName'), "error");
    store.categories[id] = item;
    queueOperation("category.upsert", item, categoryPayload(item));
    element("financeCategoryId").value = "";
    element("financeCategoryName").value = "";
    renderCategoryManager();
  }

  function deleteCategory(id) {
    if (Object.values(store.transactions).some((item) => item.status === "active" && item.category_id === id)
        || Object.values(store.budgets).some((item) => item.status === "active" && item.category_id === id)) {
      setMessage(t('finance.inUse'), "error");
      return;
    }
    const item = store.categories[id];
    if (!item) return;
    store.categories[id] = { ...item, status: "deleted", deleted_at: timestamp() };
    queueOperation("category.delete", item);
    renderCategoryManager();
  }

  function renderBudgetManager() {
    const list = element("financeBudgetManagerList");
    if (!list) return;
    const budgets = activeValues("budgets");
    list.innerHTML = budgets.length ? budgets.map((item) => {
      const currency = item.currency || "CNY";
      return `<div class="finance-manager-row"><span><strong>${escapeHtml(item.category_id ? categoryName(item.category_id) : t('finance.monthlyTotal'))}${currency !== "CNY" ? `（${currency}）` : ""}</strong><small>${escapeHtml(item.starts_on)}${fxText('moneyUI.period')}${escapeHtml(item.ends_on)} · ${escapeHtml(formatFinanceMoney(item.amount_minor, currency))}</small></span><span><button type="button" data-finance-budget-edit="${escapeHtml(item.id)}">${escapeHtml(fxText('moneyUI.edit'))}</button><button class="danger-text" type="button" data-finance-budget-delete="${escapeHtml(item.id)}">${escapeHtml(t('common.delete'))}</button></span></div>`;
    }).join("") : `<p class="finance-empty-inline">${escapeHtml(t('finance.budgetsEmpty'))}</p>`;
  }

  function openBudgetManager() {
    element("financeBudgetId").value = "";
    element("financeBudgetAmount").value = "";
    element("financeBudgetMonth").value = monthKey();
    element("financeBudgetCategory").value = "";
    if (element("financeBudgetCurrency")) element("financeBudgetCurrency").value = accountCurrency();
    renderBudgetManager();
    openLayer("financeBudgetModal");
  }

  function editBudget(id) {
    const item = store.budgets[id];
    if (!item) return;
    const currency = item.currency || "CNY";
    element("financeBudgetId").value = item.id;
    if (element("financeBudgetCurrency")) element("financeBudgetCurrency").value = currency;
    element("financeBudgetAmount").value = moneyText(item.amount_minor, currency);
    element("financeBudgetMonth").value = item.starts_on?.slice(0, 7) || monthKey();
    element("financeBudgetCategory").value = item.category_id;
    element("financeBudgetAmount").focus();
  }

  function submitBudget(event) {
    event.preventDefault();
    const bounds = monthBounds(element("financeBudgetMonth").value);
    const currency = element("financeBudgetCurrency")?.value || "CNY";
    const amountValidation = validateAmountText(element("financeBudgetAmount").value, fxText('moneyUI.budget'), currency);
    if (!bounds) return invalidField(element("financeBudgetMonth"), t('finance.invalidMonth'));
    if (!amountValidation.valid) return invalidField(element("financeBudgetAmount"), amountValidation.message);
    const amountMinor = amountValidation.amountMinor;
    const categoryId = element("financeBudgetCategory").value;
    const matching = activeValues("budgets").find((item) => item.category_id === categoryId
      && item.starts_on === bounds.startDate && item.ends_on === bounds.endDate
      && (item.currency || "CNY") === currency);
    const id = element("financeBudgetId").value || matching?.id || randomId("budget");
    const current = store.budgets[id];
    const item = normalizeBudget({
      id,
      category_id: categoryId,
      period_type: "monthly",
      amount_minor: amountMinor,
      currency,
      amount_exponent: amountValidation.amountExponent,
      starts_on: bounds.startDate,
      ends_on: bounds.endDate,
      status: "active",
      revision: current?.revision || 0,
      sync_version: current?.sync_version || 0,
      updated_at: timestamp(),
    });
    if (!item) return setMessage(t('finance.badBudget'), "error");
    store.budgets[id] = item;
    queueOperation("budget.upsert", item, budgetPayload(item));
    element("financeBudgetId").value = "";
    element("financeBudgetAmount").value = "";
    renderBudgetManager();
  }

  function deleteBudget(id) {
    const item = store.budgets[id];
    if (!item) return;
    store.budgets[id] = { ...item, status: "deleted", deleted_at: timestamp() };
    queueOperation("budget.delete", item);
    renderBudgetManager();
  }

  function handlePageClick(event) {
    const button = event.target.closest("button");
    if (!button) {
      const row = event.target.closest(".finance-transaction[data-finance-transaction]");
      if (row && !row.classList.contains("is-deleted") && !event.target.closest("a, input, select")) {
        openTransactionEditor(row.dataset.financeTransaction);
      }
      return;
    }
    if (button.dataset.financeTab) {
      setSubView(button.dataset.financeTab);
      return;
    }
    if (button.dataset.financeTrendRange) {
      const months = Number(button.dataset.financeTrendRange);
      if ([3, 6, 12].includes(months) && months !== trendRangeMonths) {
        trendRangeMonths = months;
        activeChartHoverIdx = -1;
        renderTrendChart();
      }
      return;
    }
    if (button.id === "financeAddTransactionBtn") openTransactionEditor();
    else if (button.id === "financeTransactionDrawerDeleteBtn") {
      const txId = element("financeTransactionId")?.value;
      if (txId) { deleteTransaction(txId); closeLayer("financeTransactionModal"); }
    }
    else if (button.id === "financeAllMonthsBtn") { ledgerAllMonths = true; renderAll(); }
    else if (button.id === "financeSelectedMonthBtn") { ledgerAllMonths = false; renderAll(); }
    else if (button.id === "financeLedgerMoreBtn") { ledgerLimit += CLIENT_PAGE_SIZE; renderTransactions(); }
    else if (button.id === "financeManageCategoriesBtn") openCategoryManager();
    else if (button.id === "financeManageBudgetsBtn") openBudgetManager();
    else if (button.id === "financeSyncBtn") syncNow();
    else if (button.id === "financeResolveConflictBtn") resolveConflict().catch((error) => setMessage(error.message, "error"));
    else if (button.id === "toggleFinanceTrendBtn") {
      setTrendOpen(!isTrendOpen());
    }
    else if (button.id === "financePrivacyBtn" || button.dataset.financeAction === "toggle-privacy") {
      const finPage = element("financePage");
      const headerPrivacy = element("financePrivacyBtn");
      if (finPage) {
        const masked = finPage.dataset.privacyMask === "true";
        const next = !masked;
        finPage.dataset.privacyMask = String(next);
        if (headerPrivacy) {
          headerPrivacy.setAttribute("aria-pressed", String(next));
          headerPrivacy.textContent = next ? t('home.reveal') : t('home.mask');
        }
      }
    }
    else if (button.id === "financeUpgradeBtn") openRecharge("finance");
    else if (button.id === "financeBackBtn") navigate("/select");
    else if (button.id === "financeUndoBtn" && undoTransactionId) restoreTransaction(undoTransactionId);
    else if (button.dataset.financeEdit) openTransactionEditor(button.dataset.financeEdit);
    else if (button.dataset.financeDelete) deleteTransaction(button.dataset.financeDelete);
    else if (button.dataset.financeRestore) restoreTransaction(button.dataset.financeRestore);
    else if (button.dataset.financeCategoryEdit) editCategory(button.dataset.financeCategoryEdit);
    else if (button.dataset.financeCategoryDelete) deleteCategory(button.dataset.financeCategoryDelete);
    else if (button.dataset.financeBudgetEdit) editBudget(button.dataset.financeBudgetEdit);
    else if (button.dataset.financeBudgetDelete) deleteBudget(button.dataset.financeBudgetDelete);
    else if (button.dataset.financeAction === "sync") syncNow();
    else if (button.dataset.financeAction === "add") openTransactionEditor();
    else if (button.dataset.financeAction === "go-ledger") setSubView("ledger");
    else if (button.dataset.financeAction === "go-analytics") setSubView("analytics");
    else if (button.dataset.financeAction === "go-settings") setSubView("settings");
    else if (button.dataset.financeAction === "categories") openCategoryManager();
    else if (button.dataset.financeAction === "budgets") openBudgetManager();
    else if (button.dataset.financeAction === "all-months") { ledgerAllMonths = true; renderAll(); }
    else if (button.dataset.financeAction === "clear-filters") {
      if (element("financeSearchInput")) element("financeSearchInput").value = "";
      if (element("financeDirectionFilter")) element("financeDirectionFilter").value = "";
      if (element("financeCategoryFilter")) element("financeCategoryFilter").value = "";
      if (element("financeStatusFilter")) element("financeStatusFilter").value = "active";
      renderTransactions();
    }
    else if (button.dataset.financeClose) closeLayer(button.dataset.financeClose);
  }

  function initialize() {
    if (initialized) return;
    initialized = true;
    recordedDisclosure = createFinanceDisclosure({ element: element("financeRecordedSection"), storage,
      accountId: () => account()?.id, section: "recorded", defaultOpen: true });
    recordedDisclosure.restore();
    restoreTrendState();
    document.addEventListener('aeris-language-change', () => {
      if (suspended || !store || !hasAccess()) return;
      renderSummary();
      renderTransactions();
      renderOverviewPanels();
      scheduleInsights();
      renderUndo();
    });
    element("financePage")?.addEventListener("click", handlePageClick);
    for (const id of ["financeTransactionModal", "financeCategoryModal", "financeBudgetModal"]) element(id)?.addEventListener("click", handlePageClick);
    element("financeTransactionForm")?.addEventListener("submit", submitTransaction);
    element("financeCategoryForm")?.addEventListener("submit", submitCategory);
    element("financeBudgetForm")?.addEventListener("submit", submitBudget);
    element("financeMonthFilter")?.addEventListener("change", () => { ledgerAllMonths = false; renderAll(); });
    element("financeHistoryMonthSelect")?.addEventListener("change", (event) => {
      if (!/^\d{4}-\d{2}$/.test(event.target.value)) return;
      element("financeMonthFilter").value = event.target.value;
      ledgerAllMonths = false;
      renderAll();
    });
    element("financeSearchInput")?.addEventListener("input", () => {
      window.clearTimeout(searchTimer);
      element("financeTransactionList")?.setAttribute("aria-busy", "true");
      searchTimer = window.setTimeout(() => { searchTimer = 0; renderTransactions(); }, 160);
    });
    for (const id of ["financeDirectionFilter", "financeCategoryFilter", "financeStatusFilter"]) {
      element(id)?.addEventListener("change", renderTransactions);
    }
    element("financeDisplayCurrency")?.addEventListener("change", (e) => saveCurrencyPreference("display_currency", e.target.value));
    element("financeAccountCurrency")?.addEventListener("change", (e) => saveCurrencyPreference("account_currency", e.target.value));
    element("financeDefaultCurrency")?.addEventListener("change", (e) => saveCurrencyPreference("default_currency", e.target.value));
    window.addEventListener("online", () => {
      if (!element("financePage")?.classList.contains("hidden")) syncNow();
    });
    document.addEventListener("thewyj:payment-updated", () => {
      ensureStore();
      if (!element("financePage")?.classList.contains("hidden")) { renderAll(); void syncNow(); }
    });
  }

  async function show(options = {}) {
    suspended = false;
    ledgerRows.resume();
    initialize();
    ensureStore();
    const allowed = hasAccess();
    element("financeLocked")?.classList.toggle("hidden", allowed);
    element("financeWorkspace")?.classList.toggle("hidden", !allowed);
    if (!allowed) {
      setSyncState(fxText('moneyUI.membership'), "warning", fxText('moneyUI.plan'));
      return false;
    }
    if (options?.subView) setSubView(options.subView, { syncHistory: false });
    else setSubView(activeSubView || "overview", { syncHistory: false });
    if (element("financeMonthFilter") && !element("financeMonthFilter").value) element("financeMonthFilter").value = monthKey();
    renderAll();
    void fetchCurrencyPreferences();
    void loadReferences();
    // Keep cold start / route entry responsive by revealing cached local ledger immediately while syncing in background.
    void syncNow().catch(() => {});
    return true;
  }

  function hide() {
    suspended = true;
    cancelSync();
    ledgerRows.park();
    cancelDeferredRendering();
    for (const id of ["financeTransactionModal", "financeCategoryModal", "financeBudgetModal"]) closeLayer(id);
    // Undo is intentionally page-local. Keeping it across route changes made a
    // stale green「账目已删除 · 撤销」bar reappear on unrelated screens and after
    // returning to Finance long after the delete operation.
    undoTransactionId = "";
    renderUndo();
    setMessage();
  }

  function resetAccount() {
    resetCurrencyState();
    ledgerRows.clear();
    cancelDeferredRendering();
    insightsSignature = "";
    ledgerFilter = "";
    ledgerLimit = CLIENT_PAGE_SIZE;
    ledgerAllMonths = false;
    cancelSync();
    store = null;
    currentAccountId = "";
    conflictPending = false;
    undoTransactionId = "";
    serverDeniedAccess = false;
  }

  function accountUpdated() {
    serverDeniedAccess = false;
    if (element("financePage")?.classList.contains("hidden")) return;
    const nextAccountId = String(account()?.id || "");
    const allowed = hasAccess();
    const lockedHidden = element("financeLocked")?.classList.contains("hidden");
    const sameAccount = Boolean(store) && currentAccountId === nextAccountId;
    const accessChanged = allowed !== Boolean(lockedHidden);
    if (sameAccount && !accessChanged && allowed) {
      void fetchCurrencyPreferences();
      void loadReferences();
      void syncNow();
      return;
    }
    show();
  }

  function dashboardSummary() {
    const value = account();
    if (!value?.id) return { balance_minor: 0, pending: 0, available: false };
    ensureStore();
    const summary = calculateFinanceSummary(Object.values(store.transactions), summaryOptions(monthKey()));
    return { ...summary, pending: store.pending.length, available: hasAccess(), last_sync_at: store.last_sync_at };
  }

  function localSearchSnapshot() {
    ensureStore();
    if (!hasAccess() || !store) return { enabled: false, transactions: [], categories: {} };
    return {
      enabled: true,
      transactions: Object.values(store.transactions || {}),
      categories: store.categories || {},
    };
  }

  function focusRecord({ subView = "ledger", recordId = "", searchHint = "", month = "" } = {}) {
    ensureStore();
    if (!hasAccess()) return false;
    setSubView(VALID_SUBVIEWS.has(subView) ? subView : "ledger", { syncHistory: true });
    if (subView === "pending") {
      globalThis.window?.requestAnimationFrame?.(() => {
        const target = recordId ? document.querySelector(`[data-candidate-id="${CSS.escape(String(recordId))}"]`) : element("financeCandidatesSection");
        if (target) {
          target.scrollIntoView({ block: "center", behavior: "smooth" });
          target.classList.add("is-search-focus");
          window.setTimeout(() => target.classList.remove("is-search-focus"), 2200);
        }
      });
      return true;
    }
    if (month && /^\d{4}-\d{2}$/.test(month) && element("financeMonthFilter")) {
      element("financeMonthFilter").value = month;
      ledgerAllMonths = false;
    } else {
      ledgerAllMonths = true;
    }
    if (element("financeDirectionFilter")) element("financeDirectionFilter").value = "";
    if (element("financeCategoryFilter")) element("financeCategoryFilter").value = "";
    if (element("financeStatusFilter")) element("financeStatusFilter").value = "active";
    if (element("financeSearchInput")) element("financeSearchInput").value = String(searchHint || "");
    renderAll();
    globalThis.window?.requestAnimationFrame?.(() => {
      const target = recordId ? document.querySelector(`[data-finance-transaction="${CSS.escape(String(recordId))}"]`) : element("financeTransactionList");
      if (target) {
        target.scrollIntoView({ block: "center", behavior: "smooth" });
        target.classList.add("is-search-focus");
        window.setTimeout(() => target.classList.remove("is-search-focus"), 2200);
      }
    });
    return true;
  }

  return Object.freeze({ show, hide, syncNow, verifyTransaction, resetAccount, accountUpdated, dashboardSummary, setSubView, render: renderAll, localSearchSnapshot, focusRecord });
}
