import { moneyText, SUPPORTED_CURRENCIES } from "../../js/finance/money.js";
import { hasAccountEntitlement } from "./task13-model.mjs";
import { ensureTask16Schema, listFinanceTransactions } from "./task16-service.mjs";
import { ensureTask21Schema, listNotificationCandidates } from "./task21-service.mjs";
import { ensureTask11Schema } from "./task11-service.mjs";
import { hasTask34, inferNotificationMeta } from "./task34-notifications.mjs";
import { hasTask36 } from "./task36-clipboard-service.mjs";

export const SEARCH_TYPES = Object.freeze(["all", "finance", "notification", "learning", "clipboard"]);
export const SEARCH_RANGES = Object.freeze(["all", "today", "7d", "30d"]);
export const SEARCH_SORTS = Object.freeze(["relevance", "recent"]);

const HKT_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DIRECTION_LABELS = Object.freeze({
  income: "收入",
  expense: "支出",
  refund: "退款",
  unknown: "待核实",
});
const LANGUAGE_LABELS = Object.freeze({
  english: "英语",
  japanese: "日语",
});
const NOTIFICATION_CATEGORY_LABELS = Object.freeze({
  account: "账户",
  security: "安全",
  membership: "会员",
  sync: "同步",
  backup: "备份",
  system: "系统公告",
});
const CURRENCY_ALIASES = Object.freeze({
  CNY: ["cny", "rmb", "人民币", "元", "块", "¥", "￥"],
  USD: ["usd", "美元", "美金", "$", "＄"],
  JPY: ["jpy", "日元", "日圆", "円", "¥", "￥"],
  HKD: ["hkd", "港币", "港元", "hk$"],
  EUR: ["eur", "欧元", "€"],
  GBP: ["gbp", "英镑", "£"],
});

export class Task35SearchError extends Error {
  constructor(message, status = 400, code = "search_error", retryable = false) {
    super(message);
    this.name = "Task35SearchError";
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

export function normalizeSearchText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[¥￥]/g, " ¥ ")
    .replace(/[$＄]/g, " $ ")
    .replace(/[€]/g, " € ")
    .replace(/[£]/g, " £ ")
    .replace(/[^\p{L}\p{N}.¥$€£\-_/]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function stripPunct(value) {
  return String(value || "")
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function boundedEditDistance(left, right, limit = 1) {
  if (Math.abs(left.length - right.length) > limit) return limit + 1;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 0; i < left.length; i += 1) {
    const current = [i + 1];
    let rowMin = current[0];
    for (let j = 0; j < right.length; j += 1) {
      const cost = left[i] === right[j] ? 0 : 1;
      current.push(Math.min(current[j] + 1, previous[j + 1] + 1, previous[j] + cost));
      rowMin = Math.min(rowMin, current[j + 1]);
    }
    if (rowMin > limit) return limit + 1;
    previous = current;
  }
  return previous[right.length];
}

export function hktDateInfo(timestampMs) {
  const ms = Number(timestampMs);
  if (!Number.isFinite(ms) || ms <= 0) {
    return { forms: [], dateLabel: "", ymd: "" };
  }
  const shifted = new Date(ms + HKT_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  const hour = String(shifted.getUTCHours()).padStart(2, "0");
  const minute = String(shifted.getUTCMinutes()).padStart(2, "0");
  const ymd = `${year}-${month}-${day}`;
  return {
    ymd,
    dateLabel: `${month}-${day} ${hour}:${minute}`,
    forms: [
      ymd,
      `${year}/${month}/${day}`,
      `${year}${month}${day}`,
      `${year}-${month}`,
      `${month}-${day}`,
      `${month}/${day}`,
    ],
  };
}

export function parseTimestampMs(isoOrMs) {
  if (typeof isoOrMs === "number" && Number.isFinite(isoOrMs)) return isoOrMs;
  const raw = String(isoOrMs || "").trim();
  if (!raw) return 0;
  if (/^\d{10,16}$/.test(raw)) return Number(raw);
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function withinTimeRange(timestampMs, range, nowMs = Date.now()) {
  if (!range || range === "all") return true;
  const ms = Number(timestampMs);
  if (!Number.isFinite(ms) || ms <= 0) return false;
  if (range === "today") {
    const shifted = new Date(nowMs + HKT_OFFSET_MS);
    const startOfTodayHktMs = Date.UTC(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      shifted.getUTCDate(),
    ) - HKT_OFFSET_MS;
    return ms >= startOfTodayHktMs;
  }
  if (range === "7d") return ms >= nowMs - 7 * DAY_MS;
  if (range === "30d") return ms >= nowMs - 30 * DAY_MS;
  return true;
}

function formatMoneyDisplay(amountMinor, currency = "CNY") {
  const cur = SUPPORTED_CURRENCIES.includes(currency) ? currency : "CNY";
  try {
    const text = moneyText(Number(amountMinor || 0), cur);
    const symbol = cur === "CNY" ? "¥" : cur === "USD" ? "$" : cur === "JPY" ? "¥" : cur === "EUR" ? "€" : cur === "GBP" ? "£" : `${cur} `;
    return `${symbol}${text}${cur === "JPY" ? " JPY" : cur !== "CNY" ? ` ${cur}` : ""}`;
  } catch (_) {
    return `${amountMinor} ${cur}`;
  }
}

function buildMoneyTerms(amountMinor, currency = "CNY") {
  const cur = String(currency || "CNY").toUpperCase();
  const terms = new Set([cur.toLowerCase()]);
  for (const alias of CURRENCY_ALIASES[cur] || []) terms.add(alias);
  const minor = Number(amountMinor || 0);
  if (Number.isSafeInteger(minor) && minor > 0) {
    try {
      const formatted = moneyText(minor, SUPPORTED_CURRENCIES.includes(cur) ? cur : "CNY");
      const trimmed = formatted.includes(".") ? formatted.replace(/\.?0+$/, "") : formatted;
      const integerPart = formatted.split(".")[0];
      terms.add(formatted);
      terms.add(trimmed);
      terms.add(integerPart);
      if (cur === "CNY" || cur === "JPY") {
        terms.add(`¥${formatted}`);
        terms.add(`¥${trimmed}`);
      } else if (cur === "USD") {
        terms.add(`$${formatted}`);
        terms.add(`$${trimmed}`);
      }
      if (integerPart.length >= 4) {
        const grouped = Number(integerPart).toLocaleString("en-US");
        terms.add(grouped);
      }
    } catch (_) {
      terms.add(String(minor));
    }
  }
  return [...terms];
}

export function parseQuerySemantics(rawQuery = "") {
  const trimmed = String(rawQuery || "").trim();
  const normalized = normalizeSearchText(trimmed);
  const rawTokens = normalized ? normalized.split(" ").filter(Boolean) : [];
  const tokens = [];
  for (const tok of rawTokens) {
    const cleanNumeric = tok.replace(/,/g, "");
    const strippedCurrency = cleanNumeric.replace(/^[¥$€£]/, "").replace(/(?:元|块|円)$/, "");
    tokens.push({
      raw: tok,
      compact: stripPunct(tok),
      numeric: /^\d+(?:\.\d{1,2})?$/.test(strippedCurrency) ? strippedCurrency : "",
    });
  }
  return {
    raw: trimmed,
    normalized,
    compact: stripPunct(trimmed),
    tokens,
  };
}

function decodeBase64UrlUtf8(encoded) {
  try {
    const b64 = String(encoded || "").replaceAll("-", "+").replaceAll("_", "/");
    const padded = b64.padEnd(Math.ceil(b64.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch (_) {
    return "";
  }
}

function parseWrongRecordMeta(recordId, payload = {}) {
  const parts = String(recordId || "").split("|");
  let profile = String(payload.profile || "默认档案");
  let scope = "current";
  if (parts[0] === "v1" && parts[1] === "wrong" && parts.length >= 5) {
    const decodedProfile = decodeBase64UrlUtf8(parts[2]);
    const decodedScope = decodeBase64UrlUtf8(parts[3]);
    if (decodedProfile) profile = decodedProfile;
    if (decodedScope === "history" || decodedScope === "current") scope = decodedScope;
  }
  return { profile, scope };
}

function scoreEntry(item, semantics) {
  if (!semantics.tokens.length) {
    return { score: 1, matchTokens: [] };
  }
  const fields = item._fields || [];
  const dateForms = item._dateForms || [];
  const moneyTerms = item._moneyTerms || [];
  const allNormalized = fields.map((f) => normalizeSearchText(f.text)).join(" ");
  const allCompact = stripPunct(allNormalized);

  let total = 0;
  const matchedSet = new Set();

  if (semantics.normalized && allNormalized.includes(semantics.normalized)) {
    total += 80;
  } else if (semantics.compact.length >= 2 && allCompact.includes(semantics.compact)) {
    total += 55;
  }

  for (const tok of semantics.tokens) {
    let tokScore = 0;
    for (const field of fields) {
      const norm = normalizeSearchText(field.text);
      if (!norm) continue;
      const weight = field.weight || 1;
      if (norm === tok.raw) {
        tokScore = Math.max(tokScore, 95 * weight);
      } else if (norm.startsWith(tok.raw)) {
        tokScore = Math.max(tokScore, 75 * weight);
      } else if (norm.includes(tok.raw)) {
        tokScore = Math.max(tokScore, 55 * weight);
      } else if (tok.compact && tok.compact.length >= 2 && stripPunct(norm).includes(tok.compact)) {
        tokScore = Math.max(tokScore, 45 * weight);
      } else if (tok.compact && /^[a-z]{4,}$/.test(tok.compact)) {
        for (const word of norm.split(" ")) {
          if (/^[a-z]{4,}$/.test(word) && boundedEditDistance(tok.compact, word, 1) <= 1) {
            tokScore = Math.max(tokScore, 32 * weight);
            break;
          }
        }
      }
    }
    if (dateForms.some((df) => df === tok.raw || df.includes(tok.raw))) {
      tokScore = Math.max(tokScore, 70);
    }
    if (moneyTerms.length) {
      if (moneyTerms.includes(tok.raw) || (tok.numeric && moneyTerms.includes(tok.numeric))) {
        tokScore = Math.max(tokScore, 90);
      } else if (tok.numeric && tok.numeric.length >= 2 && moneyTerms.some((mt) => mt.includes(tok.numeric))) {
        tokScore = Math.max(tokScore, 55);
      }
    }
    if (tokScore <= 0) return { score: 0, matchTokens: [] };
    total += tokScore;
    matchedSet.add(tok.numeric || tok.raw);
  }
  return { score: Math.round(total), matchTokens: [...matchedSet] };
}

async function queryFinanceItems(db, actor, range, nowMs) {
  if (!hasAccountEntitlement(actor, "finance_access")) return { items: [], enabled: false, candidatesEnabled: false };
  if (!(await ensureTask16Schema(db))) return { items: [], enabled: false, candidatesEnabled: false };

  const [txPage, catRows] = await Promise.all([
    listFinanceTransactions(db, actor, { limit: 100 }).catch(() => ({ transactions: [] })),
    db.prepare("SELECT id, name FROM task16_finance_categories WHERE user_id = ?1 AND status = 'active'")
      .bind(actor.id).all().then((r) => r?.results || []).catch(() => []),
  ]);
  const categoryMap = new Map(catRows.map((c) => [String(c.id || ""), String(c.name || "")]));
  const items = [];

  for (const tx of txPage.transactions || []) {
    const ts = Number(tx.occurred_at_ms || 0);
    if (!withinTimeRange(ts, range, nowMs)) continue;
    const catName = categoryMap.get(tx.category_id) || "未分类";
    const dirLabel = DIRECTION_LABELS[tx.direction] || "账目";
    const amountDisplay = formatMoneyDisplay(tx.amount_minor, tx.currency);
    const title = tx.merchant || tx.counterparty || catName || `${dirLabel}记录`;
    const date = hktDateInfo(ts);
    const reviewHint = tx.money_unit_status === "review_required" ? " · 单位待复核" : "";
    items.push({
      id: `fin_tx:${tx.id}`,
      domain: "finance",
      kind: "transaction",
      title,
      subtitle: `${dirLabel} ${amountDisplay} · ${catName} · ${date.ymd || ""}${reviewHint}`.trim(),
      snippet: [
        tx.counterparty && tx.counterparty !== title ? `对手方：${tx.counterparty}` : "",
        tx.note ? `备注：${tx.note}` : "",
      ].filter(Boolean).join(" · "),
      timestamp_ms: ts,
      date_label: date.dateLabel,
      badge: "财务",
      target: {
        route: "/finance",
        subView: "ledger",
        recordId: tx.id,
        searchHint: tx.merchant || tx.counterparty || tx.note || catName,
        month: date.ymd ? date.ymd.slice(0, 7) : "",
      },
      _fields: [
        { text: title, weight: 2.2 },
        { text: tx.counterparty || "", weight: 1.8 },
        { text: tx.note || "", weight: 1.5 },
        { text: catName, weight: 1.4 },
        { text: `${dirLabel} ${tx.direction} 财务 账本 ledger ${tx.currency}`, weight: 1.0 },
      ],
      _dateForms: date.forms,
      _moneyTerms: buildMoneyTerms(tx.amount_minor, tx.currency),
    });
  }

  let candidatesEnabled = false;
  try {
    if (await ensureTask21Schema(db)) {
      candidatesEnabled = true;
      const candRes = await listNotificationCandidates(db, actor, { status: "pending", limit: 60 });
      for (const cand of candRes.candidates || []) {
        const ts = Number(cand.occurred_at_ms || 0) || parseTimestampMs(cand.created_at);
        if (!withinTimeRange(ts, range, nowMs)) continue;
        const dirLabel = DIRECTION_LABELS[cand.direction] || "待核实";
        const amountDisplay = cand.amount_minor > 0 ? formatMoneyDisplay(cand.amount_minor, cand.currency || "CNY") : "金额待核实";
        const title = cand.merchant || cand.counterparty || "待核实入账通知";
        const date = hktDateInfo(ts);
        items.push({
          id: `fin_cand:${cand.id}`,
          domain: "finance",
          kind: "candidate",
          title,
          subtitle: `待核实 · ${dirLabel} ${amountDisplay} · ${date.ymd || ""}`,
          snippet: cand.identity_review_reason ? `待确认状态：${cand.identity_review_reason}` : "来自结构化待核实队列，点击前往确认或编辑",
          timestamp_ms: ts,
          date_label: date.dateLabel,
          badge: "待核实",
          target: {
            route: "/finance",
            subView: "pending",
            recordId: cand.id,
            searchHint: cand.merchant || "",
          },
          _fields: [
            { text: title, weight: 2.2 },
            { text: cand.counterparty || "", weight: 1.7 },
            { text: `待核实 待确认 pending ${dirLabel} ${cand.currency || ""} 财务`, weight: 1.2 },
          ],
          _dateForms: date.forms,
          _moneyTerms: buildMoneyTerms(cand.amount_minor, cand.currency || "CNY"),
        });
      }
    }
  } catch (_) {
    candidatesEnabled = false;
  }

  return { items, enabled: true, candidatesEnabled };
}

async function queryNotificationItems(db, actor, range, nowMs) {
  const nowIso = new Date(nowMs).toISOString();
  const has34 = await hasTask34(db).catch(() => false);
  const items = [];

  if (has34) {
    const rows = await db.prepare(`
      SELECT id, message_type, title, body, event_key, created_at, read_at,
             category, priority, source_event, action_route, action_label,
             archived_at, deleted_at, expires_at, updated_at
      FROM task27_notifications
      WHERE user_id = ?1
        AND COALESCE(deleted_at, '') = ''
        AND (COALESCE(expires_at, '') = '' OR expires_at > ?2)
      ORDER BY created_at DESC
      LIMIT 160
    `).bind(actor.id, nowIso).all().then((r) => r?.results || []).catch(() => []);

    for (const row of rows) {
      const ts = parseTimestampMs(row.created_at) || parseTimestampMs(row.updated_at);
      if (!withinTimeRange(ts, range, nowMs)) continue;
      const meta = inferNotificationMeta(row);
      const category = String(row.category || meta.category || "system");
      const categoryLabel = NOTIFICATION_CATEGORY_LABELS[category] || "系统";
      const archived = Boolean(row.archived_at);
      const read = Boolean(row.read_at);
      const date = hktDateInfo(ts);
      const bodyPreview = String(row.body || "").replace(/\s+/g, " ").trim().slice(0, 120);
      items.push({
        id: `notif:${row.id}`,
        domain: "notification",
        kind: archived ? "archived" : "inbox",
        title: String(row.title || "系统消息"),
        subtitle: `${categoryLabel}${archived ? " · 已归档" : read ? " · 已读" : " · 未读"} · ${date.ymd || ""}`,
        snippet: bodyPreview,
        timestamp_ms: ts,
        date_label: date.dateLabel,
        badge: "通知",
        target: {
          route: "/account#inbox",
          notificationId: String(row.id),
          filter: archived ? "archived" : "all",
          category,
        },
        _fields: [
          { text: row.title || "", weight: 2.3 },
          { text: row.body || "", weight: 1.5 },
          { text: `${categoryLabel} ${category} ${archived ? "归档 archived" : read ? "已读 read" : "未读 unread"} 通知 消息 inbox`, weight: 1.1 },
        ],
        _dateForms: date.forms,
        _moneyTerms: [],
      });
    }
  } else {
    const legacyRows = await db.prepare(`
      SELECT id, message_type, title, body, created_at, read_at
      FROM task27_notifications
      WHERE user_id = ?1
      ORDER BY created_at DESC
      LIMIT 120
    `).bind(actor.id).all().then((r) => r?.results || []).catch(() => []);
    for (const row of legacyRows) {
      const ts = parseTimestampMs(row.created_at);
      if (!withinTimeRange(ts, range, nowMs)) continue;
      const date = hktDateInfo(ts);
      const bodyPreview = String(row.body || "").replace(/\s+/g, " ").trim().slice(0, 120);
      items.push({
        id: `notif:${row.id}`,
        domain: "notification",
        kind: "inbox",
        title: String(row.title || "系统消息"),
        subtitle: `系统消息${row.read_at ? " · 已读" : " · 未读"} · ${date.ymd || ""}`,
        snippet: bodyPreview,
        timestamp_ms: ts,
        date_label: date.dateLabel,
        badge: "通知 · 站内消息",
        target: {
          route: "/account#inbox",
          notificationId: String(row.id),
          filter: "all",
          category: "",
        },
        _fields: [
          { text: row.title || "", weight: 2.3 },
          { text: row.body || "", weight: 1.5 },
          { text: `通知 消息 ${row.read_at ? "已读" : "未读"}`, weight: 1.1 },
        ],
        _dateForms: date.forms,
        _moneyTerms: [],
      });
    }
  }

  return { items, enabled: true };
}

async function queryLearningItems(db, actor, range, nowMs) {
  if (!(await ensureTask11Schema(db).catch(() => false))) return { items: [], enabled: false };
  const rows = await db.prepare(`
    SELECT record_id, payload_json, updated_at
    FROM task11_learning_sync_records
    WHERE user_id = ?1 AND data_type = 'wrong_book' AND deleted = 0
    ORDER BY updated_at DESC
    LIMIT 250
  `).bind(actor.id).all().then((r) => r?.results || []).catch(() => []);

  const items = [];
  for (const row of rows) {
    let payload;
    try {
      payload = JSON.parse(String(row.payload_json || "{}"));
    } catch (_) {
      continue;
    }
    const word = String(payload.word || "").trim();
    if (!word) continue;
    const ts = parseTimestampMs(payload.last_time) || parseTimestampMs(row.updated_at);
    if (!withinTimeRange(ts, range, nowMs)) continue;
    const { profile, scope } = parseWrongRecordMeta(row.record_id, payload);
    const lang = payload.language === "japanese" ? "japanese" : "english";
    const langLabel = LANGUAGE_LABELS[lang] || "英语";
    const qType = payload.question_type === "dictation" ? "听写" : "释义";
    const scopeLabel = scope === "history" ? "历史错题" : "本轮错题";
    const wrongCount = Number(payload.wrong_count || 0);
    const rejudgeText = payload.rejudge_result === "correct" ? "已复核纠正" : "";
    const date = hktDateInfo(ts);
    const answerText = String(payload.correct_answer || "").trim();
    const acceptedText = Array.isArray(payload.accepted) ? payload.accepted.join(" / ") : "";
    const snippetParts = [
      answerText ? `标准：${answerText}` : "",
      payload.last_answer ? `上次作答：${payload.last_answer}` : "",
      rejudgeText,
    ].filter(Boolean);

    items.push({
      id: `wrong:${row.record_id}`,
      domain: "learning",
      kind: "wrong_book",
      title: word,
      subtitle: `${langLabel} · ${qType} · ${scopeLabel} · 错 ${wrongCount} 次 · ${profile}`,
      snippet: snippetParts.join(" · "),
      timestamp_ms: ts,
      date_label: date.dateLabel,
      badge: "错题",
      target: {
        route: `/language/${lang}`,
        language: lang,
        profile,
        scope,
        word,
        questionType: payload.question_type === "dictation" ? "dictation" : "meaning",
      },
      _fields: [
        { text: word, weight: 2.5 },
        { text: answerText, weight: 2.0 },
        { text: acceptedText, weight: 1.6 },
        { text: payload.last_answer || "", weight: 1.3 },
        { text: `${langLabel} ${lang} ${qType} ${scopeLabel} ${profile} ${rejudgeText} 错题 学习 wrong`, weight: 1.0 },
      ],
      _dateForms: date.forms,
      _moneyTerms: [],
    });
  }
  return { items, enabled: true };
}

async function queryClipboardItems(db, actor, range, nowMs) {
  if (!(await hasTask36(db).catch(() => false))) return { items: [], enabled: false };
  const nowStr = new Date(nowMs).toISOString().replace(/\.\d{3}Z$/, "Z");
  const rows = await db.prepare(`
    SELECT id, item_type, content_text, content_preview, normalized_url, link_host,
           image_name, source_device_label, is_favorite, created_at
    FROM task36_clipboard_items
    WHERE user_id = ?1 AND state = 'active' AND expires_at > ?2 AND is_sensitive = 0
    ORDER BY is_favorite DESC, created_at DESC
    LIMIT 180
  `).bind(actor.id, nowStr).all().then((r) => r?.results || []).catch(() => []);

  const items = [];
  const typeLabels = { text: "文本", link: "链接", image: "图片" };
  for (const row of rows) {
    const ts = parseTimestampMs(row.created_at);
    if (!withinTimeRange(ts, range, nowMs)) continue;
    const date = hktDateInfo(ts);
    const kindLabel = typeLabels[row.item_type] || "文本";
    const title = row.item_type === "image"
      ? (row.image_name || "图片剪贴板")
      : row.item_type === "link"
        ? (row.link_host || row.normalized_url || row.content_preview || "链接")
        : (String(row.content_preview || row.content_text || "").slice(0, 72) || "文本记录");
    const snippet = row.item_type === "link"
      ? String(row.normalized_url || row.content_text || "").slice(0, 140)
      : String(row.content_preview || row.content_text || "").slice(0, 140);
    items.push({
      id: `clip:${row.id}`,
      domain: "clipboard",
      kind: String(row.item_type || "text"),
      title,
      subtitle: `${kindLabel}${row.is_favorite ? " · 已收藏" : ""} · ${row.source_device_label || "云剪贴板"} · ${date.ymd || ""}`,
      snippet,
      timestamp_ms: ts,
      date_label: date.dateLabel,
      badge: `剪贴板 · ${kindLabel}`,
      target: {
        route: "/clipboard",
        clipboardId: String(row.id),
      },
      _fields: [
        { text: row.content_text || "", weight: 2.3 },
        { text: row.link_host || "", weight: 1.8 },
        { text: row.image_name || "", weight: 1.7 },
        { text: row.source_device_label || "", weight: 1.2 },
        { text: `剪贴板 clipboard ${kindLabel} ${row.is_favorite ? "收藏" : ""}`, weight: 1.0 },
      ],
      _dateForms: date.forms,
      _moneyTerms: [],
    });
  }
  return { items, enabled: true };
}

export async function searchUserBusinessData(db, actor, {
  q = "",
  type = "all",
  range = "all",
  sort = "relevance",
  limit = 24,
  nowMs = Date.now(),
} = {}) {
  if (!SEARCH_TYPES.includes(type)) throw new Task35SearchError("搜索类型无效", 400, "search_type_invalid");
  if (!SEARCH_RANGES.includes(range)) throw new Task35SearchError("时间范围无效", 400, "search_range_invalid");
  if (!SEARCH_SORTS.includes(sort)) throw new Task35SearchError("排序方式无效", 400, "search_sort_invalid");

  const cleanQ = String(q || "").trim();
  if (cleanQ.length > 120) throw new Task35SearchError("搜索关键词过长", 400, "search_query_too_long");
  const safeLimit = Math.max(1, Math.min(40, Number.parseInt(String(limit || 24), 10) || 24));
  const semantics = parseQuerySemantics(cleanQ);

  const [financeRes, notifRes, learningRes, clipboardRes] = await Promise.all([
    type === "all" || type === "finance"
      ? queryFinanceItems(db, actor, range, nowMs)
      : Promise.resolve({ items: [], enabled: hasAccountEntitlement(actor, "finance_access"), candidatesEnabled: false }),
    type === "all" || type === "notification"
      ? queryNotificationItems(db, actor, range, nowMs)
      : Promise.resolve({ items: [], enabled: true }),
    type === "all" || type === "learning"
      ? queryLearningItems(db, actor, range, nowMs)
      : Promise.resolve({ items: [], enabled: true }),
    type === "all" || type === "clipboard"
      ? queryClipboardItems(db, actor, range, nowMs)
      : Promise.resolve({ items: [], enabled: true }),
  ]);

  const rawCombined = [
    ...financeRes.items,
    ...notifRes.items,
    ...learningRes.items,
    ...clipboardRes.items,
  ];

  const scored = [];
  const counts = { finance: 0, notification: 0, learning: 0, clipboard: 0 };

  for (const item of rawCombined) {
    const { score, matchTokens } = scoreEntry(item, semantics);
    if (score <= 0) continue;
    counts[item.domain] = (counts[item.domain] || 0) + 1;
    const { _fields, _dateForms, _moneyTerms, ...publicItem } = item;
    scored.push({
      ...publicItem,
      score,
      match_tokens: matchTokens,
    });
  }

  scored.sort((a, b) => {
    if (sort === "recent") {
      return (b.timestamp_ms || 0) - (a.timestamp_ms || 0) || (b.score || 0) - (a.score || 0);
    }
    return (b.score || 0) - (a.score || 0) || (b.timestamp_ms || 0) - (a.timestamp_ms || 0);
  });

  return {
    ok: true,
    query: cleanQ,
    type,
    range,
    sort,
    total: scored.length,
    counts,
    capabilities: {
      finance: financeRes.enabled,
      finance_candidates: financeRes.candidatesEnabled,
      notifications: notifRes.enabled,
      learning: learningRes.enabled,
      clipboard: clipboardRes.enabled,
    },
    results: scored.slice(0, safeLimit),
  };
}
