import { displayLanguage, translate, formatDateTime } from '../core/locale.js?release=20261215-aeris-task50-profile-blog';
import { t as commonText } from '../core/i18n.js?release=20261215-aeris-task50-profile-blog';
export const candidateCopy = {
  'income': ["收入","Income","収入"],
  'expense': ["支出","Expense","支出"],
  'refund': ["退款","Refund","返金"],
  'unknown': ["方向待核实","Direction unverified","収支区分の確認が必要です"],
  'wechat': ["微信","WeChat","WeChat"],
  'alipay': ["支付宝","Alipay","Alipay"],
  'wechatAmount': ["通知包含微信支付或转账提示，但原通知没有提供金额","WeChat payment or transfer detected. The notification omitted the amount.","WeChatの支払いや送金の通知ですが、金額が記載されていません。"],
  'alipayAmount': ["通知包含支付宝交易提示，但原通知没有提供金额","Alipay transaction detected. The notification omitted the amount.","Alipayの取引通知ですが、金額が記載されていません。"],
  'bankAmount': ["银行通知提示发生交易，但原通知没有提供金额","The bank reported a transaction without an amount.","銀行の取引通知に金額が記載されていません。"],
  'smsAmount': ["银行短信提示发生交易，但原短信没有提供金额","The bank text message reported a transaction without an amount.","銀行からの取引SMSに金額が記載されていません。"],
  'check': ["已识别金额，收支方向仍需核实","Amount detected. Verify whether this is income or an expense.","金額を認識しました。収支区分を確認してください。"],
  'incomplete': ["结构化交易字段不完整，等待人工核实","Some transaction fields are missing. Manual review required.","一部の取引項目が不足しています。手動で確認してください。"],
  'amount': ["金额","Amount","金額"],
  'direction': ["收支方向","Transaction direction","収支区分"],
  'currencyCheck': ["币种核实","Currency verification","通貨の確認"],
  'settlement': ["清算完成","Settlement","決済の確定"],
  'confirm': ["确认记账","Confirm entry","記帳を確定"],
  'auth': ["预授权控制（未结算）","Preauthorization (unsettled)","仮承認（未決済）"],
  'review': ["核对并确认","Review and confirm","確認して確定"],
  'verify': ["核实币种并确认","Verify currency and confirm","通貨を確認して確定"],
  'complete': ["补全并确认","Complete and confirm","補完して確定"],
  'noMerchant': ["商户未知（可选）","Unknown merchant (optional)","店舗不明（任意）"],
  'sms': ["银行短信","Bank SMS","銀行のSMS"],
  'page': ["页面核实","On-page review","画面で確認"],
  'notification': ["通知","Notification","通知"],
  'hold': ["交易处于预授权或冻结控制状态，清算完成前不可直接转为实际支出","Preauthorization or hold. This cannot be recorded as an expense before settlement.","仮承認中または保留中の取引です。決済が確定するまで実際の支出として記帳できません。"],
  'ambiguous': ["原始通知未明确支持的币种或按默认设置暂存，记账前须人工核实币种与金额","The notification did not clearly specify a supported currency, or a default was used temporarily. Verify currency and amount before recording.","通知に対応通貨の明記がないか、既定通貨で仮保存されています。記帳前に通貨と金額を手動で確認してください。"],
  'optional': ["已识别金额与收支方向；原通知未提供商户信息，商户不是记账必填项","Amount and direction detected. The notification omitted the merchant, which is optional.","金額と収支区分を認識しました。通知に店舗情報はありませんが、店舗は任意です。"],
  'missing': ["原始结构化证据缺少{fields}，不会自动补值","Missing from the original evidence: {fields}. Values will not be filled automatically.","元のデータに{fields}がありません。自動では補完されません。"],
  'eligible': ["结构化通知证据已满足记账条件","Notification data meets the requirements for entry.","通知のデータは記帳に必要な条件を満たしています。"],
  'collapse': ["收起编辑","Close editor","編集を閉じる"],
  'pending': ["待核对","Needs review","要確認"],
  'empty': ["暂无待处理通知交易","No transactions awaiting review","確認待ちの通知はありません"],
  'emptyHint': ["已完成核实和记账的交易会直接从待处理移除。","Verified transactions leave this list once recorded.","確認して記帳した取引はこの一覧から削除されます。"],
  'noTime': ["时间未知","Unknown time","時刻不明"],
  'required': ["需补：{fields}","Required: {fields}","不足項目：{fields}"],
  'ready': ["信息完整，可直接确认","Complete and ready to confirm","必要な項目が揃っています"],
  'evidence': ["查看识别依据","View evidence","認識の根拠を表示"],
  'stats': ["结构化证据 {count} 条 · 置信度 {confidence}/1000","Evidence items: {count} · Confidence: {confidence}/1000","根拠 {count}件・信頼度 {confidence}/1000"],
  'id': ["核实标识：","Review ID: ","確認ID："],
  'event': ["事件标识：","Event ID: ","イベントID："],
  'edit': ["编辑","Edit","編集"],
  'ignore': ["忽略","Ignore","無視"],
  'ignoreHint': ["忽略只关闭这条候选，不会撤销实际支付。","Ignoring closes this candidate only. It does not reverse the payment.","無視するとこの候補だけが閉じられます。実際の支払いは取り消されません。"],
  'currency': ["币种","Currency","通貨"],
  'kind': ["方向","Direction","区分"],
  'select': ["请选择收支方向","Select direction","収支区分を選択"],
  'merchant': ["商户（可选）","Merchant (optional)","店舗（任意）"],
  'time': ["时间","Time","日時"],
  'note': ["备注","Note","メモ"],
  'noAmount': ["金额待补","Amount required","金額未入力"],
  'conflict': ["本机与云端金额或方向不一致，请核对后编辑确认{detail}。","Local and cloud amounts or directions differ. Review and edit before confirming{detail}.","端末とクラウドで金額または収支区分が異なります。確認・編集してから確定してください{detail}。"],
  'localAmount': ["（本机金额 {amount}）"," (local amount: {amount})","（端末の金額 {amount}）"],
  'unsynced': ["本机已识别，等待同步；云端尚未确认。","Detected locally. Waiting for sync and cloud confirmation.","端末で認識しました。同期とクラウドでの確認を待っています。"],
  'verifyCurrency': ["币种待核实（{currency}）· 需人工确认","Currency unverified ({currency}) · Confirm manually","通貨未確認（{currency}）・手動で確認してください"],
  'unsettled': ["预授权控制状态 · 尚未结算，不可记为实际支出","Preauthorization · Not settled. Cannot be recorded as an expense.","仮承認・未決済のため実際の支出として記帳できません"],
  'changes': [" · 用户已修改 {count} 次"," · User edits: {count}","・ユーザーによる修正 {count}回"],
  'verifyAction': ["核实交易","Verify transaction","取引を確認"],
  'disabled': ["预授权交易尚未结算，不能记入实际支出","Unsettled preauthorization cannot be recorded as an expense.","未決済の仮承認は実際の支出として記帳できません"],
  'blocked': ["预授权未结算","Preauthorization pending","仮承認・未決済"],
  'noBook': ["预授权不能记账","Cannot record preauthorization","仮承認は記帳できません"],
  'save': ["保存并确认记账","Save and confirm entry","保存して記帳を確定"],
  'local': ["本机记录","Local record","端末の記録"],
  'amountReview': ["金额待核实","Verify amount","金額の確認が必要です"],
  'loading': ["正在读取待确认通知…","Loading notifications for review…","確認待ちの通知を読み込み中…"],
  'partial': ["待确认交易列表不完整，请刷新重试","The pending list is incomplete. Refresh and try again.","確認待ちの一覧が不完全です。更新して再試行してください"],
  'archiveOff': ["通知归档功能尚未启用。","Notification archiving is disabled.","通知の保存は無効です。"],
  'loadError': ["待确认通知暂时无法加载：{error}","Could not load pending notifications: {error}","確認待ちの通知を読み込めません：{error}"],
  'later': ["请稍后重试","Try again later.","しばらくしてからお試しください"],
  'recorded': ["已记账，正在同步…","Recorded. Syncing…","記帳しました。同期中…"],
  'ignored': ["已忽略。","Ignored.","無視しました。"],
  'upgrade': ["操作需要新版客户端币种能力，请刷新页面或升级客户端后重试。","This requires updated currency support. Refresh the page or update the app and try again.","新しい通貨機能が必要です。ページを更新するかアプリをアップデートして再試行してください。"],
  'noExpense': ["预授权或未完成清算的记录不能记入正式支出。","Preauthorizations and unsettled entries cannot be recorded as expenses.","仮承認や未決済の記録は支出として記帳できません。"],
  'reenter': ["更正币种时须重新输入并确认原币金额。","When correcting the currency, re-enter and confirm the amount in the original currency.","通貨を訂正する際は、元の通貨で金額を再入力し確認してください。"],
  'error': ["操作失败：{error}","Action failed: {error}","操作に失敗しました：{error}"],
  'holdSave': ["预授权交易尚未结算，不能记入实际支出。","This preauthorization has not settled and cannot be recorded as an expense.","この仮承認は未決済のため支出として記帳できません。"],
  'mandatory': ["请补全必填字段","Complete all required fields.","必須項目を入力してください"],
  'android': ["请在收到这笔交易通知的 Android Aeris App 中打开财务页，再点击「核实交易」。","On the Android device that received the notification, open the ledger in Aeris and tap Verify transaction.","通知を受け取ったAndroid端末でAerisの家計簿を開き、「取引を確認」をタップしてください。"],
  'manual': ["编辑并确认","Edit and confirm","編集して確定"],
  'authWarning': ["此记录为预授权控制状态，尚未完成清算，不可记入实际支出。","This preauthorization has not settled. It cannot be recorded as an expense.","この記録は仮承認中です。未決済のため実際の支出には記帳できません。"],
  'checkConflict': ["本机与云端证据不一致，请核对并编辑后确认。","Local and cloud evidence differ. Review and edit before confirming.","端末とクラウドのデータが異なります。照合して編集した後に確定してください。"],
  'before': ["这笔交易需要补全或核对{fields}后才能确认。","Complete or verify these fields before confirming: {fields}.","確定前に{fields}を補完または確認してください。"],
  'invalidAi': ["AI 建议未通过本地结构化校验，请人工填写并确认。","The AI suggestion failed local validation. Enter and confirm the details manually.","AIの提案が端末の検証に通りませんでした。手動で入力し確認してください。"],
  'unchanged': ["您已手工修改编辑表单，未覆盖您的输入。","Your manual changes have been preserved.","手動で編集した内容は上書きされていません。"],
  'proposed': ["已填入 AI 建议，请核对金额、币种和方向后手动点击确认。","AI suggestion filled in. Verify the amount, currency and direction, then confirm manually.","AIの提案を入力しました。金額、通貨、収支区分を確認し、手動で確定してください。"],
  'off': ["已停用财务 AI 脱敏建议。","Redacted finance AI suggestions disabled.","機密情報をマスクした家計簿AIの提案を無効にしました。"],
  'aiError': ["AI 建议请求失败：{error}","Could not request an AI suggestion: {error}","AIへの提案依頼に失敗しました：{error}"],
  'continue': ["请继续人工核实","Continue with manual review.","手動での確認を続けてください"],
};
const ui = (id, params) => id.startsWith('candidate.')
  ? translate(candidateCopy, id.slice(10), params) : commonText(id,params);
import { mergeLocalNotificationReviews, localNotificationRecovery } from "./notification-ledger.js?release=20261215-aeris-task50-profile-blog";
import { randomId } from "../core/capabilities.js?release=20261215-aeris-task50-profile-blog";
import { createFinanceDisclosure } from "./disclosure.js?release=20261215-aeris-task50-profile-blog";
import { reconcileKeyedRows } from "../core/keyed-list.js?release=20261215-aeris-task50-profile-blog";
import { ASSET_RELEASE } from "../core/config.js?release=20261215-aeris-task50-profile-blog";
import { formatFinanceMoney } from "./format.js?release=20261215-aeris-task50-profile-blog";
let aiAssistanceMod = null;
let aiAssistancePromise = null;
function ensureAiAssistanceModule(onReady = null) {
  if (aiAssistanceMod) return Promise.resolve(aiAssistanceMod);
  if (!aiAssistancePromise) {
    aiAssistancePromise = import(`./ai-assistance.js?release=${encodeURIComponent(ASSET_RELEASE)}`)
      .then((mod) => {
        aiAssistanceMod = mod;
        if (typeof onReady === "function") onReady(mod);
        return mod;
      })
      .catch(() => null);
  }
  return aiAssistancePromise;
}
import { SUPPORTED_CURRENCIES, currencyDigits, moneyText } from "./money.js?release=20261215-aeris-task50-profile-blog";
import { validateAmountText } from "./app.js?release=20261215-aeris-task50-profile-blog";
import {
  INTERACTION_STAGES,
  attachInteractionFeedback,
  beginInteraction,
  createLatestOnly,
  createSingleFlight,
  withInteractionFeedback,
} from "../core/perf.js?release=20261215-aeris-task50-profile-blog";
const FINANCE_DEVICE_KEY = "wyjFinanceDevice:v1";
const DIRECTION_LABELS = Object.freeze({ get income(){return ui('candidate.income')}, get expense(){return ui('candidate.expense')}, get refund(){return ui('candidate.refund')}, get unknown(){return ui('candidate.unknown')} });
const VALID_DIRECTIONS = new Set(["income", "expense", "refund"]);
const AUTHORIZATION_PHASES = new Set(["AUTHORIZED", "PENDING_AUTHORIZATION"]);
const AUTHORIZATION_OPERATIONS = new Set(["AUTHORIZE", "RELEASE", "EXPIRE"]);
const AUTHORIZATION_STATES = new Set(["pending_authorization", "authorization_release", "authorization_expired"]);

export function isCandidateAuthorization(candidate) {
  return AUTHORIZATION_STATES.has(candidate?.reconciliation_state) ||
    AUTHORIZATION_PHASES.has(candidate?.financial_phase) ||
    AUTHORIZATION_OPERATIONS.has(candidate?.lifecycle_operation);
}

const SOURCE_LABELS = Object.freeze({
  get "com.tencent.mm"(){return ui('candidate.wechat')},
  get "com.eg.android.AlipayGphone"(){return ui('candidate.alipay')},
});
const REASON_LABELS = Object.freeze({
  get wechat_payment_hint_without_amount(){return ui('candidate.wechatAmount')},
  get alipay_hint_without_amount(){return ui('candidate.alipayAmount')},
  get bank_notification_without_amount(){return ui('candidate.bankAmount')},
  get sms_without_amount(){return ui('candidate.smsAmount')},
  get wechat_amount_without_direction(){return ui('candidate.check')},
  get alipay_amount_without_direction(){return ui('candidate.check')},
  get bank_notification_amount_without_direction(){return ui('candidate.check')},
  get local_incomplete_payment(){return ui('candidate.incomplete')},
});

/**
 * A one-click confirm may only be sent when the record already carries every
 * value the server requires. Production evidence (2026-09-12): a bank-card hint
 * arrived with amount 10449 but an empty direction, the Finance page still
 * offered「确认记账」, and the API correctly answered 400
 * `hint_direction_required`. The record then stayed pending forever and looked
 * like "confirmed but still in 通知待确认".
 *
 * Multi-currency: unverified currency, legacy JPY without exponent 0, or
 * authorization control items can never be booked with one-click confirm.
 */
export function candidateNeedsEditor(candidate) {
  const amountMissing = !Number(candidate?.amount_minor);
  const directionMissing = !VALID_DIRECTIONS.has(String(candidate?.direction || "").trim().toLowerCase());
  const rawCurrency = candidate?.currency !== undefined && candidate?.currency !== null
    ? String(candidate.currency).trim().toUpperCase()
    : "";
  const currencyNeedsReview = candidate?.currency_review_required === true ||
    (rawCurrency !== "" && (!SUPPORTED_CURRENCIES.includes(rawCurrency) || rawCurrency === "XXX")) ||
    (rawCurrency === "JPY" && candidate?.money_unit_status === "review_required");
  const isAuth = isCandidateAuthorization(candidate);
  return amountMissing || directionMissing || currencyNeedsReview || isAuth || candidate?.local_evidence?.conflict === true;
}

export function candidatePresentation(candidate) {
  const isAuth = isCandidateAuthorization(candidate);
  const evidenceConflict = candidate?.local_evidence?.conflict === true;
  const localEvidencePending = candidate?.local_evidence?.pending_sync === true;
  const amountMinor = Number(candidate?.amount_minor) || (!evidenceConflict ? Number(candidate?.local_evidence?.amount_minor) : 0) || 0;
  const amountUnknown = !amountMinor;
  const rawCurrency = candidate?.currency !== undefined && candidate?.currency !== null
    ? String(candidate.currency).trim().toUpperCase()
    : "";
  const currency = rawCurrency ? (SUPPORTED_CURRENCIES.includes(rawCurrency) ? rawCurrency : rawCurrency) : "CNY";
  const currencyNeedsReview = candidate?.currency_review_required === true ||
    (rawCurrency !== "" && (!SUPPORTED_CURRENCIES.includes(rawCurrency) || rawCurrency === "XXX")) ||
    (currency === "JPY" && candidate?.money_unit_status === "review_required");
  const rawDirection = String(candidate?.direction || "").trim().toLowerCase();
  const direction = VALID_DIRECTIONS.has(rawDirection) ? rawDirection : "unknown";
  const merchant = String(candidate?.merchant || candidate?.counterparty || "").trim();
  const missing = [];
  if (!Number(candidate?.amount_minor)) missing.push(ui('candidate.amount'));
  if (direction === "unknown") missing.push(ui('candidate.direction'));
  if (currencyNeedsReview) missing.push(ui('candidate.currencyCheck'));
  if (isAuth) missing.push(ui('candidate.settlement'));
  let primaryAction = ui('candidate.confirm');
  if (isAuth) primaryAction = ui('candidate.auth');
  else if (evidenceConflict) primaryAction = ui('candidate.review');
  else if (currencyNeedsReview) primaryAction = ui('candidate.verify');
  else if (missing.length) primaryAction = ui('candidate.complete');
  return Object.freeze({
    amountUnknown,
    amountMinor,
    currency,
    currencyNeedsReview,
    isAuth,
    evidenceConflict,
    localEvidencePending,
    direction,
    directionLabel: DIRECTION_LABELS[direction],
    merchant,
    merchantLabel: merchant || ui('candidate.noMerchant'),
    missing,
    primaryAction,
  });
}

/** Server summary is the sole user-visible pending identity set on both tabs. */
export function canonicalPendingCandidates(summary) {
  const pending = Array.isArray(summary?.records)
    ? summary.records.filter((row) => row.state === "pending")
    : [];
  return pending.map((row) => {
    const hint = row.kind === "hint";
    const rawCurrency = String(row.currency || "").trim().toUpperCase();
    const currency = SUPPORTED_CURRENCIES.includes(rawCurrency)
      ? rawCurrency
      : (rawCurrency || (row.currency_review_required ? "XXX" : "CNY"));
    const currencyReviewRequired = row.currency_review_required === true ||
      row.currency_review_required === 1 ||
      currency === "XXX" ||
      (rawCurrency !== "" && !SUPPORTED_CURRENCIES.includes(rawCurrency));
    return {
      id: String(row.id || ""), hint, canonical_id: `${row.kind}:${String(row.id || "")}`,
      event_id: String(row.event_id || ""),
      event_ids: [...new Set([String(row.event_id || ""), ...(row.event_ids || [])])].filter(Boolean),
      source_package: String(row.source_package || ""), app_label: String(row.app_label || ""),
      direction: String(row.direction || ""), amount_minor: Number(row.amount_minor) || 0,
      currency,
      currency_review_required: currencyReviewRequired,
      currency_decision_source: String(row.currency_decision_source || ""),
      amount_exponent: row.amount_exponent !== undefined ? row.amount_exponent : null,
      money_unit_status: String(row.money_unit_status || (currency === "JPY" && row.amount_exponent !== 0 ? "review_required" : "")),
      financial_phase: String(row.financial_phase || ""),
      reconciliation_state: String(row.reconciliation_state || ""),
      merchant: String(row.merchant || ""),
      occurred_at_ms: Number(row.occurred_at_ms) || 0, confidence: Number(row.confidence) || 0,
      evidence: [{ source_type: "notification", source_package: String(row.source_package || ""), app_label: String(row.app_label || "") }],
      evidence_count: 1,
      recognition_reasons: Array.isArray(row.recognition_reasons) ? row.recognition_reasons : [], status: "pending",
      local_evidence: row.local_evidence,
    };
  }).filter((item) => item.id);
}

function sourceLabel(evidence) {
  const packageName = String(evidence?.source_package || "");
  if (SOURCE_LABELS[packageName]) return SOURCE_LABELS[packageName];
  const appLabel = String(evidence?.app_label || "").trim();
  if (appLabel) return appLabel;
  if (String(evidence?.source_type || "") === "sms") return ui('candidate.sms');
  if (String(evidence?.source_type || "") === "accessibility") return ui('candidate.page');
  if (packageName) return packageName;
  return ui('candidate.notification');
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatMinor(minor, currency = "CNY") {
  return formatFinanceMoney(minor, currency);
}

function evidenceExplanation(candidate, presentation) {
  if (presentation.isAuth) {
    return ui('candidate.hold');
  }
  if (presentation.currencyNeedsReview) {
    return ui('candidate.ambiguous');
  }
  const reasons = Array.isArray(candidate?.recognition_reasons) ? candidate.recognition_reasons : [];
  const labels = [...new Set(reasons.map((reason) => REASON_LABELS[String(reason)]).filter(Boolean))];
  if (labels.length) return labels.join("；");
  if (!presentation.amountUnknown && presentation.direction !== "unknown" && !presentation.merchant) {
    return ui('candidate.optional');
  }
  if (presentation.missing.length) return ui('candidate.missing',{fields:presentation.missing.join(displayLanguage()==='zh-CN'?'和':displayLanguage()==='ja'?'、':', ')});
  return ui('candidate.eligible');
}

/**
 * Notification-candidate review UI hosted on /finance. Candidates are
 * structured server records: confirming one creates a formal Task 16/17
 * finance transaction, rejecting one is terminal and cannot be revived by a
 * NotificationListener retry (the backend dedupes the source event).
 */
export function createFinanceCandidatesController({
  api,
  apiGet,
  storage,
  account,
  hasEntitlement,
  isSuperAdmin,
  onCandidateChanged = () => {},
}) {
  let busyIds = new Set();
  let currentCandidates = [];
  let canonicalRecords = [];
  let renderedForAccount = "";
  let hasCanonicalObservation = false;
  let bound = false;
  let active = false;
  let lifecycleVersion = 0;
  let autoCollapsedEmpty = false;
  let userToggledPending = false;
  let programmaticPendingToggle = false;
  // Task 24 reopen #7: one *automatic* refresh at a time, and only the newest
  // list may paint. A manual refresh must never be answered by a load that
  // started before the user's click (legacy Task 21 gate: the second candidate
  // ingested right before the tap stayed invisible because the click joined an
  // in-flight list request).
  let aiConfig = null;
  let aiResponses = new Map();
  let aiConsentPending = new Set();
  const refreshOnce = createSingleFlight();
  const listVersion = createLatestOnly();
  let refreshInFlight = null;

  const element = (id) => document.getElementById(id);
  const reviewRows = createParkedRows(() => element("financeCandidateList"));
  const recoveryRows = createParkedRows(() => element("financeRecoveryList"));
  let pendingDisclosure = null;

  function deviceId() {
    let value = String(storage.getItem(FINANCE_DEVICE_KEY) || "").trim();
    if (!/^web:[A-Za-z0-9-]{8,76}$/.test(value)) {
      value = `web:${randomId()}`;
      storage.setItem(FINANCE_DEVICE_KEY, value);
    }
    return value;
  }

  function hasAccess() {
    const value = account();
    // Candidate review belongs to the finance capability; notification archive
    // is a separate entitlement and is not required here.
    return Boolean(value && (isSuperAdmin(value)
      || hasEntitlement("finance_access", value)
      || hasEntitlement("all_features_access", value)));
  }

  function captureEditorState(list) {
    const active = document.activeElement;
    return [...(list?.querySelectorAll(".finance-candidate-editor:not(.hidden)") || [])].map((form) => {
      const values = {};
      for (const control of form.elements || []) {
        if (control.name) values[control.name] = control.value;
      }
      return {
        id: String(form.dataset.financeCandidateEditor || ""),
        values,
        focusedName: form.contains(active) ? String(active?.name || "") : "",
      };
    });
  }

  function restoreEditorState(list, snapshots) {
    for (const snapshot of snapshots || []) {
      if (!snapshot?.id) continue;
      const form = list.querySelector(`[data-finance-candidate-editor="${CSS.escape(snapshot.id)}"]`);
      if (!form) continue;
      form.classList.remove("hidden");
      for (const [name, value] of Object.entries(snapshot.values || {})) {
        if (form.elements[name]) form.elements[name].value = value;
      }
      const editButton = list.querySelector(`[data-finance-candidate-edit="${CSS.escape(snapshot.id)}"]`);
      if (editButton) editButton.textContent = ui('candidate.collapse');
      if (snapshot.focusedName && form.elements[snapshot.focusedName]) {
        form.elements[snapshot.focusedName].focus({ preventScroll: true });
      }
    }
  }

  function render(candidates, message = "") {
    const list = element("financeCandidateList");
    const section = element("financeCandidatesSection");
    if (!list || !section) return;
    const editorState = captureEditorState(rowRenderRoot(list));
    renderRecovery();
    currentCandidates = [...candidates];
    if (element("financePendingCount")) element("financePendingCount").textContent = hasCanonicalObservation ? String(candidates.length) : ui('candidate.pending');
    pendingDisclosure?.pending(candidates.map(item => item.canonical_id || item.id));
    const cleanEmpty = hasCanonicalObservation && candidates.length === 0 && !message;
    if (section.dataset) section.dataset.pendingEmpty = cleanEmpty ? "true" : "false";
    else section.setAttribute?.("data-pending-empty", cleanEmpty ? "true" : "false");
    if (candidates.length > 0) autoCollapsedEmpty = false;
    else if (cleanEmpty && !autoCollapsedEmpty && !userToggledPending) {
      autoCollapsedEmpty = true;
      programmaticPendingToggle = true;
      section.open = false;
      window.setTimeout(() => { programmaticPendingToggle = false; }, 0);
    }
    const banner = element("financeCandidateMessage");
    if (banner) { banner.textContent = message; banner.hidden = !message; }
    reconcileKeyedRows(list, candidates, {
      key: candidate => candidate.canonical_id || candidate.id,
      signature: candidate => {
        const cid = String(candidate.id || "");
        return JSON.stringify([displayLanguage(),candidate, busyIds.has(cid), aiConfig, aiResponses.get(cid) || null, aiConsentPending.has(cid), Boolean(aiAssistanceMod)]);
      },
      empty: `<div class="finance-candidate-empty"><strong>${escapeHtml(ui('candidate.empty'))}</strong><p>${escapeHtml(ui('candidate.emptyHint'))}</p></div>`,
      render: (candidate) => {
      const id = String(candidate.id || "");
      const presentation = candidatePresentation(candidate);
      const { direction, currency, currencyNeedsReview, isAuth } = presentation;
      const occurred = Number(candidate.occurred_at_ms) > 0
        ? formatDateTime(new Date(Number(candidate.occurred_at_ms)),{dateStyle:'short',timeStyle:'medium'})
        : ui('candidate.noTime');
      const confidence = Math.max(0, Math.min(1000, Number(candidate.confidence) || 0));
      const busy = busyIds.has(id);
      const evidence = Array.isArray(candidate.evidence) ? candidate.evidence : [];
      const sources = [...new Set(evidence.map((item) => sourceLabel(item)))].join(" + ") || ui('candidate.notification');
      const evidenceCount = Math.max(evidence.length, Number(candidate.evidence_count) || 1);
      const editedCount = Number(candidate.correction_count) || 0;
      const missingLabel = presentation.missing.length ? ui('candidate.required',{fields:presentation.missing.join(displayLanguage()==='en'?', ':'、')}) : ui('candidate.ready');
      const amountValue = !Number(candidate.amount_minor)
        ? ""
        : (SUPPORTED_CURRENCIES.includes(currency) ? moneyText(candidate.amount_minor, currency) : (Number(candidate.amount_minor) / 100).toFixed(2));
      const evidenceReason = evidenceExplanation(candidate, presentation);
      const needsAiCard = candidate.hint === true && presentation.amountUnknown && !isAuth && (aiConfig?.available === true || Number(aiConfig?.consent?.enabled) === 1 || aiResponses.has(id));
      if (needsAiCard && !aiAssistanceMod) void ensureAiAssistanceModule(() => render(currentCandidates));
      return `<article class="finance-candidate" data-finance-candidate="${escapeHtml(id)}" data-canonical-identity="${escapeHtml(candidate.canonical_id || "")}">
        <div class="finance-candidate-main">
          <span class="finance-direction is-${escapeHtml(direction)}">${presentation.directionLabel}</span>
          <div class="finance-candidate-copy"><strong>${presentation.amountUnknown ? ui('candidate.noAmount') : escapeHtml(formatMinor(presentation.amountMinor, currency))}</strong>
          ${presentation.evidenceConflict ? `<small role="status">${escapeHtml(ui('candidate.conflict',{detail:candidate.local_evidence?.amount_minor ? ui('candidate.localAmount',{amount:formatMinor(candidate.local_evidence.amount_minor, currency)}) : ''}))}</small>` : presentation.localEvidencePending ? `<small role="status">${escapeHtml(ui('candidate.unsynced'))}</small>` : ""}
          ${currencyNeedsReview ? `<small role="status" class="warning-text">${escapeHtml(ui('candidate.verifyCurrency',{currency}))}</small>` : ""}
          ${isAuth ? `<small role="status" class="warning-text">${escapeHtml(ui('candidate.unsettled'))}</small>` : ""}
          <small>${escapeHtml(sources)} · ${escapeHtml(occurred)}</small>
          <small><span class="finance-candidate-merchant" title="${escapeHtml(presentation.merchantLabel)}">${escapeHtml(presentation.merchantLabel)}</span><span>${escapeHtml(missingLabel)}</span></small>
          <details class="finance-candidate-evidence"><summary>${escapeHtml(ui('candidate.evidence'))}</summary><p>${escapeHtml(evidenceReason)}</p><p>${escapeHtml(ui('candidate.stats',{count:evidenceCount,confidence:String(confidence)}))}${editedCount ? escapeHtml(ui('candidate.changes',{count:editedCount})) : ''}</p><p>${escapeHtml(ui('candidate.id'))}${escapeHtml(candidate.canonical_id || "")}</p><p>${escapeHtml(ui('candidate.event'))}${escapeHtml(candidate.event_id || id)}</p></details>
          ${needsAiCard && aiAssistanceMod ? aiAssistanceMod.financeAiMarkup(id, aiConfig, aiResponses.get(id), aiConsentPending.has(id), escapeHtml, candidate) : ""}</div>
        </div>
        <div class="finance-candidate-actions">
          ${presentation.missing.length && !isAuth ? `<button class="primary" type="button" data-finance-candidate-verify="${escapeHtml(id)}" ${busy ? "disabled" : ""}>${escapeHtml(ui('candidate.verifyAction'))}</button>` : ""}
          ${isAuth ? `<button class="button-ghost" type="button" disabled title="${escapeHtml(ui('candidate.disabled'))}">${escapeHtml(ui('candidate.blocked'))}</button>` : `<button ${presentation.missing.length ? 'class="button-ghost"' : ''} type="button" data-finance-candidate-confirm="${escapeHtml(id)}" ${busy ? "disabled" : ""}>${presentation.primaryAction}</button>`}
          <button class="button-ghost" type="button" data-finance-candidate-edit="${escapeHtml(id)}" ${busy ? "disabled" : ""}>${escapeHtml(ui('candidate.edit'))}</button>
          <button class="danger-text" type="button" data-finance-candidate-reject="${escapeHtml(id)}" ${busy ? "disabled" : ""}>${escapeHtml(ui('candidate.ignore'))}</button>
          <small>${escapeHtml(ui('candidate.ignoreHint'))}</small>
        </div>
        <form class="finance-candidate-editor hidden" data-finance-candidate-editor="${escapeHtml(id)}">
          <label>${escapeHtml(ui('candidate.currency'))}
            <select name="currency" required>
              ${SUPPORTED_CURRENCIES.map(code => `<option value="${code}"${(currency === code || (!SUPPORTED_CURRENCIES.includes(currency) && code === 'CNY')) ? ' selected' : ''}>${code}</option>`).join("")}
            </select>
          </label>
          <label>${escapeHtml(ui('candidate.amount'))}<input type="number" step="any" min="0" name="amount" required inputmode="decimal" value="${escapeHtml(amountValue)}"></label>
          <label>${escapeHtml(ui('candidate.kind'))}
            <select name="direction" required>
              <option value=""${direction === "unknown" ? " selected" : ""} disabled>${escapeHtml(ui('candidate.select'))}</option>
              <option value="expense"${direction === "expense" ? " selected" : ""}>${escapeHtml(ui('candidate.expense'))}</option>
              <option value="income"${direction === "income" ? " selected" : ""}>${escapeHtml(ui('candidate.income'))}</option>
              <option value="refund"${direction === "refund" ? " selected" : ""}>${escapeHtml(ui('candidate.refund'))}</option>
            </select>
          </label>
          <label>${escapeHtml(ui('candidate.merchant'))}<input type="text" name="merchant" maxlength="160" value="${escapeHtml(candidate.merchant || "")}"></label>
          <label>${escapeHtml(ui('candidate.time'))}<input type="datetime-local" name="occurred" value="${occurredLocalValue(candidate.occurred_at_ms)}"></label>
          <label>${escapeHtml(ui('candidate.note'))}<input type="text" name="note" maxlength="200" value=""></label>
          <div class="finance-candidate-actions">
            <button type="submit" data-finance-candidate-save="${escapeHtml(id)}" ${busy || isAuth ? "disabled" : ""}>${isAuth ? ui('candidate.noBook') : ui('candidate.save')}</button>
            <button class="button-ghost" type="button" data-finance-candidate-cancel="${escapeHtml(id)}">${escapeHtml(ui('common.cancel'))}</button>
          </div>
        </form>
      </article>`;
      },
    });
    restoreEditorState(rowRenderRoot(list), editorState);
  }

  function renderRecovery() {
    const section = element("financeRecoverySection"), list = element("financeRecoveryList");
    if (!section || !list) return;
    const rows = hasAccess() ? localNotificationRecovery(canonicalRecords,
      globalThis.window?.WYJLocalPaymentLedger, String(account()?.id || "")) : [];
    section.classList.toggle("hidden", !rows.length);
    section.setAttribute("aria-hidden", String(!rows.length));
    element("financeRecoveryCount").textContent = String(rows.length);
    reconcileKeyedRows(list, rows, {
      key: row => `${row.kind}:${row.id}`, signature: row => JSON.stringify([displayLanguage(),row]), empty: "",
      render: row => `<article class="finance-candidate" data-recovery-identity="${escapeHtml(`${row.kind}:${row.id}`)}">
        <strong>${escapeHtml(row.app_label || row.source_package || ui('candidate.local'))}</strong>
        <p>${Number(row.amount_minor) > 0 ? escapeHtml(formatMinor(row.amount_minor)) : ui('candidate.amountReview')} · ${escapeHtml(DIRECTION_LABELS[row.direction] || DIRECTION_LABELS.unknown)}</p>
        <small>${Number(row.occurred_at_ms) > 0 ? escapeHtml(formatDateTime(new Date(Number(row.occurred_at_ms)),{dateStyle:'short',timeStyle:'medium'})) : ui('candidate.noTime')}</small>
      </article>`,
    });
  }

  function occurredLocalValue(value) {
    const ms = Number(value) || 0;
    if (ms <= 0) return "";
    const date = new Date(ms - new Date(ms).getTimezoneOffset() * 60_000);
    return date.toISOString().slice(0, 16);
  }

  /** Only send fields the user actually changed; machine values stay evidence. */
  function buildEdits(candidate, form) {
    const edits = {};
    const chosenCurrency = String(form.elements.currency?.value || "").trim().toUpperCase();
    const currency = SUPPORTED_CURRENCIES.includes(chosenCurrency) ? chosenCurrency : (candidate.currency || "CNY");
    const digits = currencyDigits(currency);
    const amountText = String(form.elements.amount?.value || "").trim();
    const amountVal = validateAmountText(amountText, ui('candidate.amount'), currency);
    const newMinor = amountVal.valid ? amountVal.amountMinor : 0;
    const currencyChanged = currency !== candidate.currency;
    const amountChanged = newMinor > 0 && newMinor !== Number(candidate.amount_minor);

    if (currencyChanged || candidate.currency_review_required || (currency === "JPY" && candidate.money_unit_status === "review_required")) {
      edits.currency = currency;
      edits.amount_minor = newMinor;
      edits.amount_exponent = digits;
    } else if (amountChanged) {
      edits.amount_minor = newMinor;
      edits.amount_exponent = digits;
    }
    const direction = String(form.elements.direction.value || "");
    if (direction && direction !== String(candidate.direction || "")) edits.direction = direction;
    const merchant = String(form.elements.merchant.value || "").trim();
    if (merchant !== String(candidate.merchant || "")) edits.merchant = merchant;
    const occurredValue = String(form.elements.occurred.value || "");
    if (occurredValue) {
      const parsed = new Date(occurredValue).getTime();
      if (Number.isFinite(parsed) && parsed > 0 && parsed !== Number(candidate.occurred_at_ms)) {
        edits.occurred_at_ms = parsed;
      }
    }
    const note = String(form.elements.note.value || "").trim();
    if (note) edits.note = note;
    return edits;
  }

  async function reload({ force = false } = {}) {
    if (force && refreshInFlight) {
      // Wait for the older request to settle, then fetch again: the manual tap
      // must observe server state at tap time or later, never earlier.
      await refreshInFlight.catch(() => {});
    }
    if (!active) return;
    if (!force && refreshInFlight) return refreshInFlight;
    const started = refreshOnce("finance-candidates", () => loadCandidates());
    refreshInFlight = started;
    try {
      return await started;
    } finally {
      if (refreshInFlight === started) refreshInFlight = null;
    }
  }

  async function loadCandidates() {
    const version = listVersion.begin();
    const lifecycle = lifecycleVersion;
    const section = element("financeCandidatesSection");
    const list = element("financeCandidateList");
    if (!section) return;
    if (!hasAccess()) {
      element("financeRecoverySection")?.classList.add("hidden");
      section.classList.add("hidden");
      section.setAttribute("aria-hidden", "true");
      renderedForAccount = "";
      return;
    }
    const currentAccountId = String(account()?.id || "");
    renderedForAccount = currentAccountId;
    section.classList.remove("hidden");
    section.setAttribute("aria-hidden", "false");
    section.setAttribute("aria-busy", "true");
    if (globalThis.window?.WYJLocalPaymentLedger?.account_id === currentAccountId) {
      render(canonicalPendingCandidates({ records: mergeLocalNotificationReviews(canonicalRecords, globalThis.window?.WYJLocalPaymentLedger, currentAccountId) }));
    }
    // Never blank an already useful list while refreshing. Apart from the
    // visible have/empty/have flicker, rebuilding here destroyed a user's open
    // editor and the amount they had just typed.
    if (list && !list.querySelector("[data-finance-candidate]") && !currentCandidates.length) {
      list.innerHTML = `<div class="finance-candidate-message"><p>${escapeHtml(ui('candidate.loading'))}</p></div>`;
    }
    try {
      const summary = await apiGet("/api/notification/pending-summary");
      if (!Array.isArray(summary?.records) || summary.truncated ||
          summary.records.filter((row) => row.state === "pending").length !== Number(summary.total_count)) {
        throw new Error(ui('candidate.partial'));
      }
      // A slow earlier refresh must never repaint over a newer list (for example
      // the row the user just confirmed).
      if (!active || lifecycle !== lifecycleVersion || String(account()?.id || "") !== currentAccountId || !listVersion.isCurrent(version)) return;
      hasCanonicalObservation = true;
      aiConfig = summary.ai_assistance || null;
      canonicalRecords = summary.records;
      render(canonicalPendingCandidates({ ...summary, records: mergeLocalNotificationReviews(
        summary.records, globalThis.window?.WYJLocalPaymentLedger, currentAccountId) }));
      section.setAttribute("aria-busy", "false");
    } catch (error) {
      if (!active || lifecycle !== lifecycleVersion || String(account()?.id || "") !== currentAccountId || !listVersion.isCurrent(version)) return;
      if (error?.code === "task21_notification_not_enabled") {
        render(currentCandidates, ui('candidate.archiveOff'));
      } else if (["authentication_required", "notification_membership_required", "canonical_session_invalid"].includes(error?.code)) {
        section.classList.add("hidden");
        section.setAttribute("aria-hidden", "true");
      } else {
        render(currentCandidates, ui('candidate.loadError',{error:error?.message||ui('candidate.later')}));
      }
      section.setAttribute("aria-busy", "false");
    }
  }

  async function decide(id, confirm, edits = null, trigger = null) {
    if (!id || busyIds.has(id)) return;
    const lifecycle = lifecycleVersion, owner = String(account()?.id || "");
    const current = () => active && lifecycle === lifecycleVersion && owner === String(account()?.id || "");
    // Feedback first: the pending state is painted before the first await, so a
    // slow or hanging request can never look like a dead button (#7).
    const trace = beginInteraction(confirm ? "finance-candidate-confirm" : "finance-candidate-reject", { id });
    trace.mark(INTERACTION_STAGES.CLICK);
    const release = attachInteractionFeedback(trigger);
    busyIds = new Set(busyIds).add(id);
    trace.mark(INTERACTION_STAGES.HANDLER_START, confirm ? "confirm" : "reject");
    reloadListState();
    let succeeded = false;
    try {
      const isHint = currentCandidates.some((item) => String(item.id) === id && item.hint === true);
      const body = isHint
        ? {
          hint_id: id,
          ...(confirm ? { device_id: deviceId() } : {}),
          ...(confirm && edits && Object.keys(edits).length ? { edits } : {}),
        }
        : confirm
          ? {
            candidate_id: id,
            device_id: deviceId(),
            ...(edits && Object.keys(edits).length ? { edits } : {}),
          }
          : { candidate_id: id };
      const path = isHint
        ? `/api/notification/hints/${confirm ? "confirm" : "ignore"}`
        : `/api/notification/candidates/${confirm ? "confirm" : "reject"}`;
      trace.mark(INTERACTION_STAGES.REQUEST_START, path);
      const response = await api(path, body);
      if (!current()) return;
      trace.mark(INTERACTION_STAGES.RESPONSE, String(response?.transaction_id || ""));
      // The server accepted the decision, so the row leaves the pending list
      // immediately (optimistic terminal state). The follow-up refresh below
      // reconciles with the server list. Invalidate any request that started
      // before this decision; its response cannot restore the terminal row.
      listVersion.begin();
      canonicalRecords = canonicalRecords.map(row => String(row.id) === String(id)
        ? { ...row, state: confirm ? "confirmed" : "ignored" } : row);
      currentCandidates = currentCandidates.filter((item) => String(item.id) !== String(id));
      render(currentCandidates, confirm ? ui('candidate.recorded') : ui('candidate.ignored'));
      trace.mark(INTERACTION_STAGES.STATE_APPLY, confirm ? "booked" : "ignored");
      succeeded = true;
      onCandidateChanged(confirm ? String(response?.transaction_id || "") : "");
    } catch (error) {
      if (!current()) return;
      if (error?.code === "currency_client_upgrade_required") {
        render(currentCandidates, ui('candidate.upgrade'));
      } else if (error?.code === "payment_lifecycle_not_settled") {
        render(currentCandidates, ui('candidate.noExpense'));
      } else if (error?.code === "currency_amount_confirmation_required") {
        render(currentCandidates, ui('candidate.reenter'));
      } else {
        render(currentCandidates, ui('candidate.error',{error:error?.message||ui('candidate.later')}));
      }
      trace.mark(INTERACTION_STAGES.STATE_APPLY, "failed");
      trace.mark(INTERACTION_STAGES.RENDER_END, "error");
    } finally {
      release();
      if (current()) {
        busyIds = new Set([...busyIds].filter((item) => item !== id));
        // Read after any pre-decision request settles; an older response must
        // not restore a row that this decision has already terminalized.
        if (succeeded) {
          trace.finish(confirm ? "booked" : "ignored");
          void reload({ force: true });
        } else reloadListState();
      }
    }
  }

  function reloadListState() {
    // Re-render without network traffic so buttons reflect their busy state.
    const list = element("financeCandidateList");
    if (!list) return;
    list.querySelectorAll("[data-finance-candidate-confirm], [data-finance-candidate-reject]").forEach((button) => {
      const id = button.dataset.financeCandidateConfirm || button.dataset.financeCandidateReject;
      button.disabled = busyIds.has(id);
    });
  }

  function submitEditor(form, trigger) {
    const id = String(form?.dataset.financeCandidateEditor || "");
    const candidate = currentCandidates.find((item) => String(item.id) === id);
    if (!candidate || !form) return;
    if (isCandidateAuthorization(candidate)) {
      render(currentCandidates, ui('candidate.holdSave'));
      return;
    }
    const chosenCurrency = String(form.elements.currency?.value || candidate.currency || "CNY").trim().toUpperCase();
    const amountVal = validateAmountText(form.elements.amount?.value, ui('candidate.amount'), chosenCurrency);
    form.elements.amount.setCustomValidity(amountVal.valid ? "" : amountVal.message);
    const direction = String(form.elements.direction.value || "");
    form.elements.direction.setCustomValidity(VALID_DIRECTIONS.has(direction) ? "" : ui('candidate.select'));
    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector(":invalid");
      if (firstInvalid && form.offsetParent !== null) {
        const selectTrigger = firstInvalid.tagName === "SELECT"
          ? firstInvalid.closest(".ds-select-host")?.querySelector(".ds-select-trigger")
          : null;
        if (selectTrigger) {
          selectTrigger.setAttribute("aria-invalid", "true");
          selectTrigger.focus({ preventScroll: true });
          const msg = firstInvalid.validationMessage || ui('candidate.mandatory');
          render(currentCandidates, msg);
        } else {
          form.reportValidity();
        }
      } else {
        const msg = firstInvalid?.validationMessage || (!amountVal.valid ? amountVal.message : ui('candidate.select'));
        render(currentCandidates, msg);
      }
      return;
    }
    decide(id, true, buildEdits(candidate, form), trigger);
  }

  function handleSubmit(event) {
    const form = event.target.closest("[data-finance-candidate-editor]");
    if (!form) return;
    event.preventDefault();
    submitEditor(form, form.querySelector("[data-finance-candidate-save]"));
  }

  function handleClick(event) {
    const verifyButton = event.target.closest("[data-finance-candidate-verify]");
    if (verifyButton) {
      const id = verifyButton.dataset.financeCandidateVerify;
      const candidate = currentCandidates.find((item) => String(item.id) === String(id));
      const eventId = String(candidate?.event_id || "");
      if (!/thewyj-android\//.test(navigator.userAgent) || !eventId) {
        render(currentCandidates, ui('candidate.android'));
      } else {
        window.location.href = `thewyj://payment/verify?event_id=${encodeURIComponent(eventId)}`;
      }
      return;
    }
    const editButton = event.target.closest("[data-finance-candidate-edit]");
    if (editButton) {
      const id = editButton.dataset.financeCandidateEdit;
      const form = document.querySelector(`[data-finance-candidate-editor="${CSS.escape(id)}"]`);
      if (form) {
        form.classList.toggle("hidden");
        editButton.textContent = form.classList.contains("hidden") ? ui('candidate.manual') : ui('candidate.collapse');
      }
      return;
    }
    const cancelButton = event.target.closest("[data-finance-candidate-cancel]");
    if (cancelButton) {
      const id = cancelButton.dataset.financeCandidateCancel;
      document.querySelector(`[data-finance-candidate-editor="${CSS.escape(id)}"]`)?.classList.add("hidden");
      const editButton = document.querySelector(`[data-finance-candidate-edit="${CSS.escape(id)}"]`);
      if (editButton) editButton.textContent = ui('candidate.manual');
      return;
    }
    const saveButton = event.target.closest("[data-finance-candidate-save]");
    if (saveButton) {
      event.preventDefault();
      const form = saveButton.closest("[data-finance-candidate-editor]");
      submitEditor(form, saveButton);
      return;
    }
    const confirmButton = event.target.closest("[data-finance-candidate-confirm]");
    if (confirmButton) {
      const id = confirmButton.dataset.financeCandidateConfirm;
      const candidate = currentCandidates.find((item) => String(item.id) === String(id));
      if (isCandidateAuthorization(candidate)) {
        render(currentCandidates, ui('candidate.authWarning'));
        return;
      }
      // A hint without an amount or without a direction or needing currency review
      // can never be confirmed as-is: open the editor so the user supplies the
      // missing field instead of sending a request that fails.
      if (candidateNeedsEditor(candidate)) {
        const presentation = candidatePresentation(candidate);
        render(currentCandidates, presentation.evidenceConflict
          ? ui('candidate.checkConflict')
          : ui('candidate.before',{fields:presentation.missing.join(displayLanguage()==='zh-CN'?'和':displayLanguage()==='ja'?'、':', ')}));
        const form = document.querySelector(`[data-finance-candidate-editor="${CSS.escape(id)}"]`);
        if (form) {
          form.classList.remove("hidden");
          if (presentation.currencyNeedsReview) form.elements.currency?.focus();
          else if (presentation.amountUnknown) form.elements.amount?.focus();
          else form.elements.direction?.focus();
        }
        return;
      }
      decide(id, true, null, confirmButton);
      return;
    }
    const rejectButton = event.target.closest("[data-finance-candidate-reject]");
    if (rejectButton) {
      decide(rejectButton.dataset.financeCandidateReject, false, null, rejectButton);
      return;
    }
    const refreshButton = event.target.closest("#financeCandidatesRefreshBtn");
    if (refreshButton) {
      // #7 browser regression: a manual refresh also waits on two requests, so
      // the button must show its pending state before the first await.
      void withInteractionFeedback(refreshButton, "finance-candidates-refresh", () => reload({ force: true }));
      return;
    }
    const aiButton = event.target.closest("[data-finance-ai-action]");
    if (aiButton) {
      void handleAiAction(aiButton);
      return;
    }
  }

  async function handleAiAction(button) {
    const action = String(button?.dataset.financeAiAction || "");
    const id = String(button?.dataset.financeAiId || "");
    const candidate = currentCandidates.find((item) => String(item.id) === id);
    if (!id || !candidate) return;
    if (action === "cancel") {
      aiConsentPending.delete(id);
      render(currentCandidates);
      return;
    }
    if (action === "use") {
      const aiMod = await ensureAiAssistanceModule();
      const advice = aiMod?.financeAiAdvice(aiResponses.get(id), candidate);
      if (!advice) {
        render(currentCandidates, ui('candidate.invalidAi'));
        return;
      }
      const form = document.querySelector(`[data-finance-candidate-editor="${CSS.escape(id)}"]`);
      if (!aiMod?.fillFinanceAiEditor(form, advice)) {
        render(currentCandidates, ui('candidate.unchanged'));
        return;
      }
      const editBtn = document.querySelector(`[data-finance-candidate-edit="${CSS.escape(id)}"]`);
      if (editBtn) editBtn.textContent = ui('candidate.collapse');
      render(currentCandidates, ui('candidate.proposed'));
      return;
    }
    const release = attachInteractionFeedback(button);
    try {
      const revision = Number(aiConfig?.consent?.revision || 0);
      if (action === "disable") {
        const res = await api("/api/finance/ai/consent", { enabled: false, expected_revision: revision });
        aiConfig = { ...(aiConfig || {}), consent: res?.consent || { enabled: 0, revision: revision + 1 } };
        aiConsentPending.clear();
        aiResponses.clear();
        render(currentCandidates, ui('candidate.off'));
        return;
      }
      if (action === "request") {
        if (Number(aiConfig?.consent?.enabled) !== 1) {
          aiConsentPending.add(id);
          render(currentCandidates);
          return;
        }
        const suggestion = await api("/api/finance/ai/suggest", { event_id: String(candidate.event_id || id) });
        aiResponses.set(id, suggestion);
        render(currentCandidates);
        return;
      }
      if (action === "consent") {
        const consentRes = await api("/api/finance/ai/consent", { enabled: true, expected_revision: revision });
        aiConfig = { ...(aiConfig || {}), consent: consentRes?.consent || { enabled: 1, revision: revision + 1 } };
        aiConsentPending.delete(id);
        const suggestion = await api("/api/finance/ai/suggest", { event_id: String(candidate.event_id || id) });
        aiResponses.set(id, suggestion);
        render(currentCandidates);
      }
    } catch (error) {
      render(currentCandidates, ui('candidate.aiError',{error:error?.message||ui('candidate.continue')}));
    } finally {
      release();
    }
  }

  function show() {
    active = true;
    reviewRows.resume();
    recoveryRows.resume();
    if (!bound) {
      bound = true;
      pendingDisclosure = createFinanceDisclosure({ element: element("financeCandidatesSection"), storage,
        accountId: () => account()?.id, section: "pending", defaultOpen: true });
      pendingDisclosure.restore();
      element("financeCandidatesSection")?.addEventListener("toggle", () => {
        if (!programmaticPendingToggle) userToggledPending = true;
      });
      element("financeCandidatesSection")?.addEventListener("click", handleClick);
      element("financeCandidatesSection")?.addEventListener("submit", handleSubmit);
      document.addEventListener('aeris-language-change', () => {
        if (active && hasAccess()) render(currentCandidates, element('financeCandidateMessage')?.textContent || '');
      });
      document.addEventListener("thewyj:payment-updated", () => {
        if (!active) return;
        const snapshot = globalThis.window?.WYJLocalPaymentLedger;
        render(canonicalPendingCandidates({ records: mergeLocalNotificationReviews(canonicalRecords, snapshot, String(account()?.id || "")) }));
        void reload({ force: true });
      });
      document.addEventListener("visibilitychange", () => {
        if (active && document.visibilityState === "visible" && hasAccess()) void reload({ force: true });
      });
    }
    return reload({ force: true });
  }

  function hide() {
    active = false;
    lifecycleVersion += 1;
    busyIds = new Set();
    reviewRows.park();
    recoveryRows.park();
    // Invalidate any request started for the page being left. Its late response
    // must not rebuild state behind the next route.
    listVersion.begin();
    const section = element("financeCandidatesSection");
    element("financeRecoverySection")?.classList.add("hidden");
    if (section) {
      section.classList.add("hidden");
      section.setAttribute("aria-hidden", "true");
    }
  }

  function accountUpdated() {
    if (renderedForAccount && renderedForAccount !== String(account()?.id || "")) {
      hide();
      reviewRows.clear();
      recoveryRows.clear();
      renderedForAccount = "";
      currentCandidates = [];
      hasCanonicalObservation = false;
      autoCollapsedEmpty = false;
      userToggledPending = false;
      canonicalRecords = [];
      hasCanonicalObservation = false;
      aiConfig = null;
      aiResponses.clear();
      aiConsentPending.clear();
    }
    if (!element("financePage")?.classList.contains("hidden")) { active = true; void reload({ force: true }); }
  }

  const localSearchSnapshot = () => (hasAccess() ? [...(currentCandidates.length ? currentCandidates : canonicalRecords)] : []);
  const dashboardSummary = () => ({ known: hasCanonicalObservation && renderedForAccount === String(account()?.id || ""), count: currentCandidates.length });
  return Object.freeze({ show, hide, reload, accountUpdated, handleClick, dashboardSummary, localSearchSnapshot });
}
import { createParkedRows, rowRenderRoot } from "../core/parked-rows.js?release=20261215-aeris-task50-profile-blog";
