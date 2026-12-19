import { displayLanguage, formatDateTime, formatNumber } from './locale.js?release=20261219-aeris-task58-workspaces-r3';
import { t } from './i18n.js?release=20261219-aeris-task58-workspaces-r3';
import {
  MOTION, cancelFlips, flipLayout,
} from "./motion.js?release=20261219-aeris-task58-workspaces-r3";

const SCOPE_LABELS = Object.freeze({
  all: 'search.all',
  finance: 'search.finance',
  notification: 'search.notifications',
  learning: 'search.wrong',
  clipboard: 'search.clipboard',
  tool: 'nav.tool',
  module: 'search.nav',
});

const SCOPE_ORDER = Object.freeze(["all", "finance", "notification", "learning", "clipboard", "tool", "module"]);

const SCOPE_PREFIXES = Object.freeze({
  "f ": "finance",
  "c ": "finance",
  "n ": "notification",
  "m ": "notification",
  "w ": "learning",
  "l ": "learning",
  "v ": "clipboard",
  "t ": "tool",
  "g ": "module",
  "> ": "module",
});

const RANGE_LABELS = Object.freeze({
  all: 'search.any',
  today: 'search.today',
  "7d": 'search.week',
  "30d": 'search.month',
});

const GROUP_META = Object.freeze({
  recent: { label: 'search.recent', order: 0 },
  finance: { label: 'search.records', order: 1 },
  notification: { label: 'search.system', order: 2 },
  learning: { label: 'search.mistakes', order: 3 },
  clipboard: { label: 'nav.clipboard', order: 4 },
  tool: { label: 'nav.tools', order: 5 },
  module: { label: 'search.links', order: 6 },
  action: { label: 'search.views', order: 7 },
});

const HKT_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const CACHE_TTL_MS = 45_000;
const MAX_CACHE_ENTRIES = 48;

const DOMAIN_ICONS = Object.freeze({
  finance: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><path d="M4 10h16M15.5 14h2"/>',
  notification: '<path d="M15 17H5l1.4-1.4A2 2 0 0 0 7 14.2V10a5 5 0 0 1 10 0v4.2a2 2 0 0 0 .6 1.4L19 17h-4"/><path d="M10 17a2 2 0 0 0 4 0"/>',
  learning: '<path d="M4.5 5.5h6.5a2 2 0 0 1 2 2v11.5a1.5 1.5 0 0 0-1.5-1.5H4.5z"/><path d="M19.5 5.5H13a2 2 0 0 0-2 2v11.5a1.5 1.5 0 0 1 1.5-1.5h7z"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  module: '<rect x="3.5" y="4.5" width="7" height="6.5" rx="1.5"/><rect x="13.5" y="4.5" width="7" height="6.5" rx="1.5"/><rect x="3.5" y="13" width="7" height="6.5" rx="1.5"/><rect x="13.5" y="13" width="7" height="6.5" rx="1.5"/>',
  action: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
});

export function normalizeUnifiedQuery(value) {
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

function formatMoneySimple(minor, currency = "CNY", localize = false) {
  const cur = String(currency || "CNY").toUpperCase();
  const digits = cur === "JPY" ? 0 : 2;
  const n = Number(minor || 0);
  const abs = Math.abs(n);
  const factor = 10 ** digits;
  const text = digits
    ? `${Math.floor(abs / factor)}.${String(abs % factor).padStart(digits, "0")}`
    : String(Math.floor(abs));
  const prefix = n < 0 ? "-" : "";
  if (localize && displayLanguage() !== 'zh-CN' && Number.isSafeInteger(n) && /^[A-Z]{3}$/.test(cur)) {
    return formatNumber(prefix+text,{style:'currency',currency:cur,currencyDisplay:'code',minimumFractionDigits:digits,maximumFractionDigits:digits});
  }
  const sym = cur === "CNY" ? "¥" : cur === "USD" ? "$" : cur === "JPY" ? "¥" : cur === "EUR" ? "€" : cur === "GBP" ? "£" : `${cur} `;
  return `${prefix}${sym}${text}${cur === "JPY" ? " JPY" : cur !== "CNY" ? ` ${cur}` : ""}`;
}

function hktDateForms(timestampMs) {
  const ms = Number(timestampMs);
  if (!Number.isFinite(ms) || ms <= 0) return { ymd: "", dateLabel: "", forms: [] };
  const shifted = new Date(ms + HKT_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  const hour = String(shifted.getUTCHours()).padStart(2, "0");
  const minute = String(shifted.getUTCMinutes()).padStart(2, "0");
  const ymd = `${year}-${month}-${day}`;
  return {
    ymd,
    get displayDate() {
      return displayLanguage() === 'zh-CN' ? ymd : formatDateTime(ms,{timeZone:'Asia/Hong_Kong',dateStyle:'short'});
    },
    get dateLabel() {
      return displayLanguage() === 'zh-CN' ? `${month}-${day} ${hour}:${minute}` :
        formatDateTime(ms,{timeZone:'Asia/Hong_Kong',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    },
    forms: [ymd, `${year}/${month}/${day}`, `${year}${month}${day}`, `${year}-${month}`, `${month}-${day}`, `${month}/${day}`],
  };
}

function withinTimeRange(timestampMs, range, nowMs = Date.now()) {
  if (!range || range === "all") return true;
  const ms = Number(timestampMs);
  if (!Number.isFinite(ms) || ms <= 0) return false;
  if (range === "today") {
    const shifted = new Date(nowMs + HKT_OFFSET_MS);
    const startHkt = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - HKT_OFFSET_MS;
    return ms >= startHkt;
  }
  if (range === "7d") return ms >= nowMs - 7 * DAY_MS;
  if (range === "30d") return ms >= nowMs - 30 * DAY_MS;
  return true;
}

function parseQueryTokens(rawQuery) {
  const norm = normalizeUnifiedQuery(rawQuery);
  if (!norm) return [];
  return norm.split(" ").filter(Boolean).map((raw) => {
    const cleaned = raw.replace(/,/g, "").replace(/^[¥$€£]/, "").replace(/(?:元|块|円)$/, "");
    return {
      raw,
      compact: stripPunct(raw),
      numeric: /^\d+(?:\.\d{1,2})?$/.test(cleaned) ? cleaned : "",
    };
  });
}

function matchLocalFields(fields, dateForms, moneyTerms, tokens) {
  if (!tokens.length) return { score: 1, matchTokens: [] };
  const allNorm = fields.map((f) => normalizeUnifiedQuery(f.text)).join(" ");
  let score = 0;
  const matched = new Set();
  for (const tok of tokens) {
    let tokScore = 0;
    for (const f of fields) {
      const fn = normalizeUnifiedQuery(f.text);
      if (!fn) continue;
      const w = f.weight || 1;
      if (fn === tok.raw) tokScore = Math.max(tokScore, 95 * w);
      else if (fn.startsWith(tok.raw)) tokScore = Math.max(tokScore, 75 * w);
      else if (fn.includes(tok.raw)) tokScore = Math.max(tokScore, 55 * w);
      else if (tok.compact.length >= 2 && stripPunct(fn).includes(tok.compact)) tokScore = Math.max(tokScore, 45 * w);
    }
    if (dateForms?.some((d) => d === tok.raw || d.includes(tok.raw))) {
      tokScore = Math.max(tokScore, 70);
    }
    if (moneyTerms?.length && (moneyTerms.includes(tok.raw) || (tok.numeric && moneyTerms.some((m) => m.includes(tok.numeric))))) {
      tokScore = Math.max(tokScore, 85);
    }
    if (tokScore <= 0 && !allNorm.includes(tok.raw)) return { score: 0, matchTokens: [] };
    score += Math.max(tokScore, 25);
    matched.add(tok.numeric || tok.raw);
  }
  return { score: Math.round(score), matchTokens: [...matched] };
}

function appendHighlightedText(parent, text, tokens = []) {
  const source = String(text ?? "");
  if (!source) return;
  const cleanTokens = [...new Set(
    (tokens || [])
      .map((t) => String(t || "").trim())
      .filter((t) => t.length >= 1),
  )].sort((a, b) => b.length - a.length).slice(0, 6);
  if (!cleanTokens.length) {
    parent.append(document.createTextNode(source));
    return;
  }
  const escaped = cleanTokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  let regex;
  try {
    regex = new RegExp(`(${escaped.join("|")})`, "gi");
  } catch (_) {
    parent.append(document.createTextNode(source));
    return;
  }
  const parts = source.split(regex);
  if (parts.length <= 1) {
    parent.append(document.createTextNode(source));
    return;
  }
  const lowerSet = new Set(cleanTokens.map((t) => t.toLocaleLowerCase()));
  for (const part of parts) {
    if (!part) continue;
    if (lowerSet.has(part.toLocaleLowerCase())) {
      const mark = document.createElement("mark");
      mark.className = "v3-cmd-mark";
      mark.textContent = part;
      parent.append(mark);
    } else {
      parent.append(document.createTextNode(part));
    }
  }
}

function renderDomainIcon(domain) {
  const span = document.createElement("span");
  span.className = `v3-cmd-item-icon is-${domain || "module"}`;
  span.setAttribute("aria-hidden", "true");
  span.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${DOMAIN_ICONS[domain] || DOMAIN_ICONS.module}</svg>`;
  return span;
}

export function createUnifiedSearchController(deps) {
  let scope = "all";
  let range = "all";
  let sort = "relevance";
  let activeIndex = 0;
  let filteredItems = [];
  let openerEl = null;
  let debounceTimer = 0;
  let activeAbort = null;
  let searchSeq = 0;
  let displayedQuery = "";
  let remoteLoading = false;
  let remoteError = "";
  let lastMetrics = {
    openMs: 0,
    localFilterMs: 0,
    remoteMs: 0,
    remoteReqs: 0,
    cacheHits: 0,
  };

  const remoteCache = new Map();

  const $ = (id) => document.getElementById(id);

  function accountKey() {
    const acc = deps.getAccount?.();
    return acc?.id ? String(acc.id) : "guest";
  }

  function invalidateCache() {
    displayedQuery = "";
    remoteCache.clear();
  }

  function setProgressVisible(visible) {
    const bar = $("commandPaletteProgress");
    if (bar) bar.hidden = !visible;
  }

  function syncScopeChip() {
    const chip = $("commandPaletteScopeChip");
    if (!chip) return;
    if (scope === "all") {
      chip.hidden = true;
      chip.textContent = "";
      return;
    }
    chip.hidden = false;
    chip.replaceChildren();
    const text = document.createElement("span");
    text.textContent = t(SCOPE_LABELS[scope]);
    const closeX = document.createElement("span");
    closeX.className = "v3-cmd-scope-x";
    closeX.setAttribute("aria-hidden", "true");
    closeX.textContent = "×";
    chip.append(text, closeX);
  }

  function syncFilterButtons() {
    const seg = $("commandPaletteFilters");
    if (seg) {
      seg.querySelectorAll("[data-cmd-filter]").forEach((btn) => {
        const active = btn.dataset.cmdFilter === scope;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", String(active));
        btn.tabIndex = active ? 0 : -1;
      });
      if (seg.closest('[data-sheet-mode="drawer"]')) {
        seg.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
      window.WYJMotion?.syncSegmentedIndicator?.(seg, { immediate: false });
    }
    const rangeWrap = $("commandPaletteRange");
    if (rangeWrap) {
      const showDateControls = scope === "all" || scope === "finance" || scope === "notification" || scope === "learning" || scope === "clipboard";
      const controlsBar = $("commandPaletteControls");
      if (controlsBar) controlsBar.hidden = !showDateControls;
      rangeWrap.querySelectorAll("[data-cmd-range]").forEach((btn) => {
        const active = btn.dataset.cmdRange === range;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }
    const sortBtn = $("commandPaletteSortBtn");
    if (sortBtn) {
      sortBtn.textContent = sort === "recent" ? t('search.newest') : t('search.sort');
      sortBtn.dataset.sort = sort;
    }
    syncScopeChip();
  }

  function buildLocalBusinessItems(rawQuery, tokens) {
    const items = [];
    const acc = deps.getAccount?.();
    if (!acc) return items;

    // 1. Local finance ledger + pending candidates
    if (scope === "all" || scope === "finance") {
      const finSnap = deps.getLocalFinance?.();
      if (finSnap?.enabled) {
        const cats = finSnap.categories || {};
        for (const tx of finSnap.transactions || []) {
          if (!tx || tx.status === "deleted") continue;
          const ts = Number(tx.occurred_at_ms || 0);
          if (!withinTimeRange(ts, range)) continue;
          const catName = cats[tx.category_id]?.name || t('search.uncategorized');
          const dirLabel = { income: t('search.income'), expense: t('search.expense'), refund: t('search.refund') }[tx.direction] || t('search.entry');
          const date = hktDateForms(ts);
          const title = tx.merchant || tx.counterparty || catName || t('search.record',{direction:dirLabel});
          const moneyTerms = [
            String(tx.currency || "CNY").toLowerCase(),
            String(Math.round(Number(tx.amount_minor || 0) / (tx.currency === "JPY" ? 1 : 100))),
            formatMoneySimple(tx.amount_minor, tx.currency).toLowerCase(),
          ];
          const { score, matchTokens } = matchLocalFields([
            { text: title, weight: 2.2 },
            { text: tx.counterparty || "", weight: 1.8 },
            { text: tx.note || "", weight: 1.5 },
            { text: catName, weight: 1.4 },
            { text: `${dirLabel} ${tx.direction} 财务 账本 ${tx.currency}`, weight: 1 },
          ], date.forms, moneyTerms, tokens);
          if (score <= 0) continue;
          items.push({
            id: `fin_tx:${tx.id}`,
            domain: "finance",
            kind: "transaction",
            title,
            subtitle: `${dirLabel} ${formatMoneySimple(tx.amount_minor, tx.currency, true)} · ${catName} · ${date.displayDate || ""}`,
            snippet: [
              tx.counterparty && tx.counterparty !== title ? t('search.party',{name:tx.counterparty}) : "",
              tx.note ? t('search.note',{note:tx.note}) : "",
            ].filter(Boolean).join(" · "),
            timestamp_ms: ts,
            date_label: date.dateLabel,
            badge: t('search.finance'),
            score,
            match_tokens: matchTokens,
            target: {
              route: "/finance",
              subView: "ledger",
              recordId: tx.id,
              searchHint: tx.merchant || tx.counterparty || tx.note || catName,
              month: date.ymd ? date.ymd.slice(0, 7) : "",
            },
          });
        }
        const candidates = deps.getLocalFinance?.()?.candidates || [];
        for (const cand of candidates) {
          if (!cand || (cand.status && cand.status !== "pending")) continue;
          const ts = Number(cand.occurred_at_ms || 0) || Date.parse(cand.created_at || "") || 0;
          if (!withinTimeRange(ts, range)) continue;
          const dirLabel = { income: t('search.income'), expense: t('search.expense'), refund: t('search.refund') }[cand.direction] || t('search.review');
          const date = hktDateForms(ts);
          const title = cand.merchant || cand.counterparty || t('search.pending');
          const { score, matchTokens } = matchLocalFields([
            { text: title, weight: 2.2 },
            { text: cand.counterparty || "", weight: 1.7 },
            { text: `待核实 待确认 ${dirLabel} ${cand.currency || ""} 财务`, weight: 1.2 },
          ], date.forms, [String(cand.amount_minor || "")], tokens);
          if (score <= 0) continue;
          items.push({
            id: `fin_cand:${cand.id}`,
            domain: "finance",
            kind: "candidate",
            title,
            subtitle: `${t('search.review')} · ${dirLabel} ${cand.amount_minor > 0 ? formatMoneySimple(cand.amount_minor, cand.currency || "CNY", true) : t('home.review')} · ${date.displayDate || ""}`,
            snippet: t('search.check'),
            timestamp_ms: ts,
            date_label: date.dateLabel,
            badge: t('search.review'),
            score,
            match_tokens: matchTokens,
            target: {
              route: "/finance",
              subView: "pending",
              recordId: cand.id,
              searchHint: cand.merchant || "",
            },
          });
        }
      }
    }

    // 2. Cached Task34 notifications
    if (scope === "all" || scope === "notification") {
      const notifList = deps.getLocalNotifications?.() || [];
      for (const n of notifList) {
        if (!n || !n.id) continue;
        const ts = Date.parse(n.created_at || "") || 0;
        if (!withinTimeRange(ts, range)) continue;
        const date = hktDateForms(ts);
        const cat = n.category || "system";
        const bodySnippet = String(n.body || "").replace(/\s+/g, " ").trim().slice(0, 120);
        const { score, matchTokens } = matchLocalFields([
          { text: n.title || "", weight: 2.3 },
          { text: n.body || "", weight: 1.5 },
          { text: `${cat} 通知 消息 ${n.archived_at ? t('search.archive') : n.read_at ? t('search.read') : t('search.unread')}`, weight: 1.1 },
        ], date.forms, [], tokens);
        if (score <= 0) continue;
        items.push({
          id: `notif:${n.id}`,
          domain: "notification",
          kind: n.archived_at ? "archived" : "inbox",
          title: n.title || t('search.system'),
          subtitle: `${cat} · ${n.archived_at ? t('search.archived') : n.read_at ? t('search.read') : t('search.unread')} · ${date.displayDate || ""}`,
          snippet: bodySnippet,
          timestamp_ms: ts,
          date_label: date.dateLabel,
          badge: t('search.notifications'),
          score,
          match_tokens: matchTokens,
          target: {
            route: "/account#inbox",
            notificationId: String(n.id),
            source: String(n.source || "inbox"),
            filter: n.archived_at ? "archived" : "all",
            category: cat,
          },
        });
      }
    }

    // 3. Local wrong book entries
    if (scope === "all" || scope === "learning") {
      const wrongEntries = deps.getLocalWrongBooks?.() || [];
      for (const w of wrongEntries) {
        if (!w || !w.word) continue;
        const ts = Date.parse(w.last_time || "") || 0;
        if (!withinTimeRange(ts, range)) continue;
        const date = hktDateForms(ts);
        const langLabel = w.language === "japanese" ? t('nav.japanese') : t('nav.english');
        const scopeLabel = w.scope === "history" ? t('search.past') : t('search.round');
        const qType = w.question_type === "dictation" ? t('search.dictation') : t('search.meaning');
        const { score, matchTokens } = matchLocalFields([
          { text: w.word, weight: 2.5 },
          { text: w.correct_answer || "", weight: 2.0 },
          { text: Array.isArray(w.accepted) ? w.accepted.join(" ") : "", weight: 1.6 },
          { text: w.last_answer || "", weight: 1.3 },
          { text: `${langLabel} ${w.language} ${qType} ${scopeLabel} ${w.profile || ""} 错题 学习`, weight: 1 },
        ], date.forms, [], tokens);
        if (score <= 0) continue;
        items.push({
          id: `wrong_local:${w.language}:${w.scope}:${w.word}`,
          _dedupeWordKey: `${w.language}:${w.scope}:${w.word}`,
          domain: "learning",
          kind: "wrong_book",
          title: w.word,
          subtitle: `${langLabel} · ${qType} · ${scopeLabel} · ${t('search.errors',{count:Number(w.wrong_count||0)})}`,
          snippet: w.correct_answer ? t('search.answer',{answer:w.correct_answer}) : "",
          timestamp_ms: ts,
          date_label: date.dateLabel,
          badge: t('search.wrong'),
          score,
          match_tokens: matchTokens,
            target: {
              route: `/language/${w.language}`,
              language: w.language,
              profile: w.profile || "",
              scope: w.scope || "current",
              word: w.word,
              questionType: w.question_type || "meaning",
            },
          });
        }
      }

    // 4. Local cached cloud clipboard entries (never include sensitive items)
    if (scope === "all" || scope === "clipboard") {
      const clipEntries = deps.getLocalClipboard?.() || [];
      for (const c of clipEntries) {
        if (!c || !c.id || (c.state && c.state !== "active") || c.is_sensitive || c.content_masked) continue;
        const ts = Date.parse(c.created_at || c.updated_at || "") || 0;
        if (!withinTimeRange(ts, range)) continue;
        const date = hktDateForms(ts);
        const itemType = c.item_type || c.content_type || "text";
        const typeLabel = itemType === "image" ? t('search.image') : itemType === "link" ? t('search.link') : t('search.text');
        const preview = String(c.content_preview || c.summary || c.content_text || c.link_title || c.image_name || c.attachment_name || "").replace(/\s+/g, " ").trim();
        const devLabel = c.source_device_label || c.source_device_name || t('search.device');
        const { score, matchTokens } = matchLocalFields([
          { text: preview, weight: 2.3 },
          { text: c.normalized_url || "", weight: 1.8 },
          { text: c.link_host || "", weight: 1.5 },
          { text: devLabel, weight: 1.2 },
          { text: `${typeLabel} ${c.is_favorite ? t('tool.star') : ""} 剪贴板`, weight: 1.0 },
        ], date.forms, [], tokens);
        if (score <= 0) continue;
        items.push({
          id: `clip:${c.id}`,
          domain: "clipboard",
          kind: itemType,
          title: preview.slice(0, 72) || (itemType === "image" ? t('search.imageClip') : t('search.item')),
          subtitle: `${typeLabel} · ${devLabel} · ${date.displayDate || ""}`,
          snippet: c.link_host || (c.is_favorite ? t('search.bookmarked') : ""),
          timestamp_ms: ts,
          date_label: date.dateLabel,
          badge: c.is_favorite ? t('search.starred') : typeLabel,
          score,
          match_tokens: matchTokens,
          target: {
            route: "/clipboard",
            clipboardId: String(c.id),
            contentType: itemType,
          },
        });
      }
    }

    return items;
  }

  function buildToolsAndNavItems(rawQuery, tokens) {
    const items = [];
    const acc = deps.getAccount?.();
    const recents = new Set(deps.getRecents?.() || []);
    const cleanQ = rawQuery.trim();

    if (scope === "all" || scope === "module") {
      const staticList = deps.getStaticModulesAndActions?.() || [];
      for (const entry of staticList) {
        const hay = [
          { text: entry.label, weight: 2.2 },
          { text: entry.hint || "", weight: 1.1 },
          { text: entry.keywords || "", weight: 1.4 },
        ];
        const { score, matchTokens } = matchLocalFields(hay, [], [], tokens);
        if (score <= 0) continue;
        const recentBoost = recents.has(entry.id) ? 45 : 0;
        items.push({
          id: entry.id,
          domain: entry.category === "action" ? "action" : "module",
          kind: entry.category || "module",
          title: entry.label,
          subtitle: entry.badge || t('search.nav'),
          snippet: "",
          timestamp_ms: 0,
          date_label: "",
          badge: entry.badge || t('search.nav'),
          hint: entry.hint || "",
          score: score + recentBoost + (entry.priority || 0),
          match_tokens: matchTokens,
          recent: recents.has(entry.id),
          run: entry.run,
        });
      }
    }

    if (scope === "all" || scope === "tool") {
      const cat = deps.getToolsCatalog?.();
      if (cat?.tools?.length) {
        const hasTools = Boolean(acc && deps.hasEntitlement?.("tools_access", acc));
        if (hasTools && cleanQ && deps.hasEntitlement?.("save_tool_config",acc)) {
          for (const flow of window.WYJWorkflows?.automationNames?.() || []) {
            const {score,matchTokens}=matchLocalFields([{text:flow.name,weight:2}],[],[],tokens);
            if (score>0) items.push({id:"workflow:"+flow.id,domain:"tool",kind:"tool",title:flow.name,
              subtitle:t('search.templates'),snippet:"",timestamp_ms:0,date_label:"",badge:t('nav.workflows'),score,
              match_tokens:matchTokens,target:{route:"/tools/workflows",toolId:"workflows"}});
          }
        }
        const catLabels = Object.fromEntries((cat.categories || []).map((c) => [c.id, c.shortName || c.name]));
        const summary = cat.summary || { favorites: [], recent: [] };
        const favTools = new Set((summary.favorites || []).map((t) => t.tool_id));
        const recentTools = new Set((summary.recent || []).map((t) => t.tool_id));
        const primaryMatches = cleanQ ? cat.searchTools(cleanQ, "all") : cat.tools;
        const seenIds = new Set(primaryMatches.map((t) => t.id));
        const normTokens = normalizeUnifiedQuery(cleanQ).split(" ").filter(Boolean);
        const aliasMatches = normTokens.length
          ? cat.tools.filter((t) => {
              if (seenIds.has(t.id)) return false;
              const hay = normalizeUnifiedQuery(`${t.id} ${t.name} ${t.description} ${catLabels[t.category] || ""} ${cat.aliases?.[t.id] || ""} ${t.aliases || ""}`);
              return normTokens.every((tok) => hay.includes(tok));
            })
          : [];
        const matched = [...primaryMatches, ...aliasMatches].slice(0, cleanQ ? 24 : 14);
        matched.forEach((tool, idx) => {
          const cmdId = `tool:${tool.id}`;
          const isFav = favTools.has(tool.id);
          const isRecent = recentTools.has(tool.id) || recents.has(cmdId);
          const catText = catLabels[tool.category] || t('nav.tool');
          const trial = !acc && cat.hasTrial?.(tool.id);
          const statusLabel = !hasTools ? (trial ? t('search.local') : t('search.toolsMember'))
            : isFav ? t('search.star',{category:catText}) : isRecent ? t('search.last',{category:catText}) : catText;
          const priorityScore = (cleanQ ? Math.max(40, 140 - idx * 4) : 10) + (isFav ? 35 : 0) + (isRecent ? 25 : 0) + (recents.has(cmdId) ? 35 : 0);
          items.push({
            id: cmdId,
            domain: "tool",
            kind: "tool",
            title: tool.name,
            subtitle: trial ? t('search.fullTool',{help:tool.description}) : tool.description || statusLabel,
            snippet: "",
            timestamp_ms: 0,
            date_label: "",
            badge: statusLabel,
            hint: hasTools ? `/tools/${tool.id}` : trial ? t('search.try') : acc ? t('nav.plans') : t('search.view'),
            score: priorityScore,
            match_tokens: tokens.map((t) => t.raw),
            recent: isRecent,
            target: { route: `/tools/${tool.id}`, toolId: tool.id, category: tool.category },
          });
        });
      }
    }

    return items;
  }

  function mergeAndRankItems(rawQuery, localBusiness, toolsAndNav, remoteResults = []) {
    const mergedMap = new Map();
    const wrongDedupeSet = new Set();

    const putItem = (item, authoritative = false) => {
      if (!item || !item.id) return;
      if (item.domain === "learning" && item.target?.word) {
        const wk = `${item.target.language}:${item.target.scope}:${item.target.word}`;
        if (authoritative) {
          for (const [k, existing] of mergedMap.entries()) {
            if (existing._dedupeWordKey === wk) mergedMap.delete(k);
          }
          wrongDedupeSet.add(wk);
        } else if (wrongDedupeSet.has(wk)) {
          return;
        }
      }
      const existing = mergedMap.get(item.id);
      if (!existing || authoritative) {
        mergedMap.set(item.id, item);
      }
    };

    for (const item of localBusiness) putItem(item, false);
    for (const item of remoteResults) putItem(item, true);
    for (const item of toolsAndNav) putItem(item, false);

    const list = [...mergedMap.values()].filter((item) => {
      if (scope === "all") return true;
      if (scope === "module") return item.domain === "module" || item.domain === "action";
      return item.domain === scope;
    });

    list.sort((a, b) => {
      if (sort === "recent") {
        const tsDiff = (b.timestamp_ms || 0) - (a.timestamp_ms || 0);
        if (tsDiff !== 0) return tsDiff;
      }
      const scoreDiff = (b.score || 0) - (a.score || 0);
      if (scoreDiff !== 0) return scoreDiff;
      const gA = GROUP_META[a.domain]?.order ?? 9;
      const gB = GROUP_META[b.domain]?.order ?? 9;
      if (gA !== gB) return gA - gB;
      return (b.timestamp_ms || 0) - (a.timestamp_ms || 0);
    });

    const maxItems = rawQuery.trim() ? 42 : 28;
    return list.slice(0, maxItems);
  }

  function renderResults(items, rawQuery, { animate = false } = {}) {
    const list = $("commandPaletteList");
    if (!list) return;
    flipLayout(list, () => paintResults(list, items, rawQuery), {
      list: true, selector: ":scope > [data-flip-key]", scale: false,
      duration: animate ? MOTION.expand : MOTION.fast,
    });
  }

  function paintResults(list, items, rawQuery) {
    const hint = $("commandPaletteHint");
    const input = $("commandPaletteInput");
    const clearBtn = $("commandPaletteClearBtn");
    if (clearBtn) clearBtn.hidden = !rawQuery;
    filteredItems = items;
    if (activeIndex >= filteredItems.length) activeIndex = 0;

    list.replaceChildren();
    const acc = deps.getAccount?.();
    const isOffline = navigator.onLine === false;

    if (!filteredItems.length) {
      input?.removeAttribute("aria-activedescendant");
      const emptyWrap = document.createElement("div");
      emptyWrap.className = "v3-cmd-empty-box";
      const emptyTitle = document.createElement("p");
      emptyTitle.className = "v3-cmd-empty";
      if (!acc && ["finance", "notification", "learning", "clipboard"].includes(scope)) {
        emptyTitle.textContent = t('search.needLogin',{scope:t(SCOPE_LABELS[scope])});
        const loginBtn = document.createElement("button");
        loginBtn.type = "button";
        loginBtn.className = "button-secondary v3-cmd-empty-action";
        loginBtn.textContent = t('search.signIn');
        loginBtn.addEventListener("click", () => {
          closePalette();
          deps.onSelectItem?.({ id: "login", domain: "action", target: { route: "/login" } });
        });
        emptyWrap.append(emptyTitle, loginBtn);
      } else {
        emptyTitle.textContent = rawQuery
          ? t('search.noMatch',{query:rawQuery})
          : t('search.empty');
        emptyWrap.append(emptyTitle);
        if (scope !== "all" || range !== "all") {
          const resetBtn = document.createElement("button");
          resetBtn.type = "button";
          resetBtn.className = "button-ghost v3-cmd-empty-action";
          resetBtn.textContent = t('search.reset');
          resetBtn.addEventListener("click", () => {
            scope = "all";
            range = "all";
            syncFilterButtons();
            void executeSearch({ animate: true });
          });
          emptyWrap.append(resetBtn);
        }
      }
      list.append(emptyWrap);
      if (hint) {
        hint.textContent = isOffline
          ? t('search.offlineEmpty')
          : remoteError
            ? t('search.errorEmpty')
            : t('search.zero');
      }
      return;
    }

    if (hint) {
      const statusSuffix = isOffline
        ? t('search.offline')
        : remoteError
          ? t('search.cached')
          : remoteLoading
            ? t('search.busy')
            : "";
      hint.textContent = t('search.total',{count:filteredItems.length}) + statusSuffix;
    }

    // Group items when in 'all' or sort==='relevance' for clarity without heavy borders
    const groups = new Map();
    filteredItems.forEach((item, idx) => {
      const groupKey = !rawQuery.trim() && item.recent
        ? "recent"
        : (GROUP_META[item.domain] ? item.domain : "module");
      if (!groups.has(groupKey)) groups.set(groupKey, []);
      groups.get(groupKey).push({ item, idx });
    });

    const orderedGroups = [...groups.entries()].sort((a, b) => {
      if (sort === "recent") return 0;
      return (GROUP_META[a[0]]?.order ?? 9) - (GROUP_META[b[0]]?.order ?? 9);
    });

    // Re-order flat list so keyboard ArrowUp/ArrowDown matches visual order!
    const flatVisual = [];
    for (const [groupKey, entries] of orderedGroups) {
      const heading = document.createElement("div");
      heading.className = "v3-cmd-group-heading";
      heading.dataset.flipKey = "group:" + groupKey;
      heading.setAttribute("role", "presentation");
      heading.textContent = t(GROUP_META[groupKey]?.label || 'search.result');
      list.append(heading);
      for (const entry of entries) {
        const visualIdx = flatVisual.length;
        flatVisual.push(entry.item);
        const item = entry.item;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.id = `v3CmdOption_${visualIdx}`;
        btn.dataset.flipKey = "item:" + item.id;
        btn.className = "v3-cmd-item";
        btn.setAttribute("role", "option");
        const isActive = visualIdx === activeIndex;
        btn.setAttribute("aria-selected", isActive ? "true" : "false");
        if (isActive) btn.classList.add("is-active");

        const iconEl = renderDomainIcon(item.domain);
        const mainWrap = document.createElement("span");
        mainWrap.className = "v3-cmd-item-content";

        const topRow = document.createElement("span");
        topRow.className = "v3-cmd-item-top";
        const labelEl = document.createElement("span");
        labelEl.className = "v3-cmd-item-label";
        appendHighlightedText(labelEl, item.title, item.match_tokens);
        topRow.append(labelEl);

        if (item.badge) {
          const badgeEl = document.createElement("span");
          badgeEl.className = "v3-cmd-item-badge";
          badgeEl.textContent = item.badge;
          topRow.append(badgeEl);
        }
        mainWrap.append(topRow);

        const subText = [item.subtitle, item.snippet].filter(Boolean).join(" · ");
        if (subText && item.domain !== "module" && item.domain !== "action") {
          const subEl = document.createElement("span");
          subEl.className = "v3-cmd-item-sub";
          appendHighlightedText(subEl, subText, item.match_tokens);
          mainWrap.append(subEl);
        }

        const rightWrap = document.createElement("span");
        rightWrap.className = "v3-cmd-item-right";
        if (item.date_label) {
          const dateSpan = document.createElement("span");
          dateSpan.className = "v3-cmd-item-date";
          dateSpan.textContent = item.date_label;
          rightWrap.append(dateSpan);
        } else if (item.hint) {
          const hintKbd = document.createElement("kbd");
          hintKbd.className = "v3-kbd";
          hintKbd.textContent = item.hint;
          rightWrap.append(hintKbd);
        }

        btn.append(iconEl, mainWrap, rightWrap);
        btn.addEventListener("click", () => {
          selectItem(item);
        });
        list.append(btn);
      }
    }

    filteredItems = flatVisual;
    if (activeIndex >= filteredItems.length) activeIndex = 0;
    const activeEl = list.querySelector(`#v3CmdOption_${activeIndex}`);
    list.querySelectorAll(".v3-cmd-item").forEach((el, i) => {
      const sel = i === activeIndex;
      el.classList.toggle("is-active", sel);
      el.setAttribute("aria-selected", sel ? "true" : "false");
    });
    if (activeEl) {
      input?.setAttribute("aria-activedescendant", activeEl.id);
      if (activeIndex === 0) list.scrollTop = 0;
      else activeEl.scrollIntoView?.({ block: "nearest" });
    } else {
      input?.removeAttribute("aria-activedescendant");
    }
  }

  function updateActiveRowVisual() {
    const list = $("commandPaletteList");
    const input = $("commandPaletteInput");
    if (!list) return;
    let activeEl = null;
    list.querySelectorAll(".v3-cmd-item").forEach((el, idx) => {
      const active = idx === activeIndex;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-selected", active ? "true" : "false");
      if (active) activeEl = el;
    });
    if (activeEl) {
      input?.setAttribute("aria-activedescendant", activeEl.id);
      activeEl.scrollIntoView?.({ block: "nearest" });
    } else {
      input?.removeAttribute("aria-activedescendant");
    }
  }

  async function fetchRemoteSearch(rawQuery, apiType, seq) {
    const acc = deps.getAccount?.();
    if (!acc || navigator.onLine === false) return [];
    const locale = displayLanguage();
    const cacheKey = `${acc.id}|${locale}|${rawQuery.trim()}|${apiType}|${range}|${sort}`;
    const cached = remoteCache.get(cacheKey);
    if (cached && (Date.now() - cached.at < CACHE_TTL_MS)) {
      lastMetrics.cacheHits += 1;
      return cached.results;
    }

    if (activeAbort) activeAbort.abort();
    activeAbort = typeof AbortController !== "undefined" ? new AbortController() : null;
    remoteLoading = true;
    remoteError = "";
    setProgressVisible(true);
    const t0 = performance.now();
    lastMetrics.remoteReqs += 1;
    try {
      const qs = new URLSearchParams({
        q: rawQuery.trim(),
        type: apiType,
        range,
        sort,
        limit: "28",
      });
      const payload = await deps.apiGet(`/api/search?${qs.toString()}`, {
        controller: activeAbort,
        timeoutMs: 6000,
      });
      if (seq !== searchSeq || displayLanguage() !== locale || accountKey() !== String(acc.id)) return null;
      lastMetrics.remoteMs = Math.round(performance.now() - t0);
      const results = Array.isArray(payload?.results) ? payload.results : [];
      if (remoteCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = remoteCache.keys().next().value;
        remoteCache.delete(oldestKey);
      }
      remoteCache.set(cacheKey, { at: Date.now(), results });
      return results;
    } catch (error) {
      if (error?.name === "AbortError" || seq !== searchSeq) return null;
      remoteError = String(error?.message || "offline");
      return [];
    } finally {
      if (seq === searchSeq) {
        remoteLoading = false;
        setProgressVisible(false);
      }
    }
  }

  async function executeSearch({ animate = false, immediateRemote = false, resort = false } = {}) {
    // Clearing the query also invalidates a response already past abort().
    const seq = ++searchSeq;
    const input = $("commandPaletteInput");
    const rawQuery = input ? input.value : "";
    const tokens = parseQueryTokens(rawQuery);
    const t0 = performance.now();

    const localBusiness = buildLocalBusinessItems(rawQuery, tokens);
    const toolsAndNav = buildToolsAndNavItems(rawQuery, tokens);
    const instantMerged = mergeAndRankItems(rawQuery, localBusiness, toolsAndNav, []);
    lastMetrics.localFilterMs = Math.round((performance.now() - t0) * 100) / 100;

    window.clearTimeout(debounceTimer);
    const needsRemote = Boolean(deps.getAccount?.())
      && (scope === "all" || scope === "finance" || scope === "notification" || scope === "learning" || scope === "clipboard")
      && (rawQuery.trim().length > 0 || scope !== "all" || range !== "all");

    const owner = accountKey();
    const language = displayLanguage();
    const query = JSON.stringify([owner,language,scope,range,rawQuery]);
    // Remote-only rows are the source positions for the next sort. Do not
    // replace them with an empty local result while waiting for that response.
    if (resort && needsRemote && filteredItems.length && displayedQuery === query) {
      updateActiveRowVisual();
    } else {
      renderResults(instantMerged, rawQuery, { animate });
    }
    displayedQuery = query;

    if (!needsRemote) {
      if (activeAbort) activeAbort.abort();
      remoteLoading = false;
      remoteError = "";
      setProgressVisible(false);
      return;
    }

    const apiType = scope === "all" ? "all" : scope;
    const runRemote = async () => {
      if (owner !== accountKey() || language !== displayLanguage()) return;
      const remoteResults = await fetchRemoteSearch(rawQuery, apiType, seq);
      if (remoteResults === null || seq !== searchSeq || owner !== accountKey() || language !== displayLanguage()) return;
      const merged = mergeAndRankItems(rawQuery, localBusiness, toolsAndNav, remoteResults);
      renderResults(merged, rawQuery, { animate: resort });
    };

    if (immediateRemote) {
      await runRemote();
    } else {
      setProgressVisible(navigator.onLine !== false);
      debounceTimer = window.setTimeout(() => { void runRemote(); }, 140);
    }
  }

  function selectItem(item) {
    if (!item) return;
    deps.recordRecent?.(item.id);
    closePalette({ navigatingToTool: item.domain === "tool" });
    if (typeof item.run === "function") {
      void item.run();
      return;
    }
    void deps.onSelectItem?.(item);
  }

  function openPalette({ initialScope = "all" } = {}) {
    const modal = $("commandPaletteModal");
    if (!modal) return;
    const t0 = performance.now();
    openerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    scope = SCOPE_ORDER.includes(initialScope) ? initialScope : "all";
    range = "all";
    sort = "relevance";
    activeIndex = 0;
    remoteError = "";
    remoteLoading = false;
    setProgressVisible(false);
    const input = $("commandPaletteInput");
    if (input) input.value = "";
    syncFilterButtons();
    deps.openModal("commandPaletteModal");
    void executeSearch({ animate: true, immediateRemote: false });
    window.requestAnimationFrame(() => {
      input?.focus({ preventScroll: true });
      window.WYJMotion?.syncSegmentedIndicator?.($("commandPaletteFilters"), { immediate: true });
      lastMetrics.openMs = Math.round((performance.now() - t0) * 100) / 100;
    });
  }

  function closePalette({ navigatingToTool = false, immediate = false } = {}) {
    cancelFlips($("commandPaletteList"));
    displayedQuery = "";
    window.clearTimeout(debounceTimer);
    if (activeAbort) activeAbort.abort();
    searchSeq += 1;
    remoteLoading = false;
    setProgressVisible(false);
    // Release the inert shell synchronously before focusing the selected tool.
    deps.closeModal("commandPaletteModal", navigatingToTool || immediate);
    const target = navigatingToTool ? null : openerEl;
    openerEl = null;
    if (target && target.isConnected && typeof target.focus === "function") {
      window.requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }
  }

  function handleInputEvent() {
    const input = $("commandPaletteInput");
    if (!input) return;
    const val = input.value;
    if (scope === "all") {
      const lowerPrefix = val.slice(0, 2).toLowerCase();
      if (Object.hasOwn(SCOPE_PREFIXES, lowerPrefix)) {
        scope = SCOPE_PREFIXES[lowerPrefix];
        input.value = val.slice(2);
        syncFilterButtons();
      }
    }
    activeIndex = 0;
    void executeSearch({ animate: false });
  }

  function handleInputKeydown(event) {
    if (event.isComposing) return;
    const input = $("commandPaletteInput");
    if (event.key === "Backspace" && input && input.value === "" && scope !== "all") {
      event.preventDefault();
      scope = "all";
      syncFilterButtons();
      void executeSearch({ animate: true });
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const delta = event.shiftKey ? -1 : 1;
      const idx = SCOPE_ORDER.indexOf(scope);
      scope = SCOPE_ORDER[(idx + delta + SCOPE_ORDER.length) % SCOPE_ORDER.length];
      activeIndex = 0;
      syncFilterButtons();
      void executeSearch({ animate: true, immediateRemote: true });
      return;
    }
    if (event.key === "ArrowDown") {
      if (!filteredItems.length) return;
      event.preventDefault();
      activeIndex = (activeIndex + 1) % filteredItems.length;
      updateActiveRowVisual();
    } else if (event.key === "ArrowUp") {
      if (!filteredItems.length) return;
      event.preventDefault();
      activeIndex = (activeIndex - 1 + filteredItems.length) % filteredItems.length;
      updateActiveRowVisual();
    } else if (event.key === "Home") {
      if (!filteredItems.length) return;
      event.preventDefault();
      activeIndex = 0;
      updateActiveRowVisual();
    } else if (event.key === "End") {
      if (!filteredItems.length) return;
      event.preventDefault();
      activeIndex = filteredItems.length - 1;
      updateActiveRowVisual();
    } else if (event.key === "Enter") {
      const activeItem = filteredItems[activeIndex];
      if (!activeItem) return;
      event.preventDefault();
      selectItem(activeItem);
    }
  }

  function wire() {
    $("commandPaletteFilters")?.querySelectorAll("[data-cmd-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextScope = btn.dataset.cmdFilter || "all";
        if (scope === nextScope) return;
        scope = nextScope;
        activeIndex = 0;
        syncFilterButtons();
        void executeSearch({ animate: true, immediateRemote: true });
        $("commandPaletteInput")?.focus({ preventScroll: true });
      });
    });

    $("commandPaletteRange")?.querySelectorAll("[data-cmd-range]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextRange = btn.dataset.cmdRange || "all";
        if (range === nextRange) return;
        range = nextRange;
        activeIndex = 0;
        syncFilterButtons();
        void executeSearch({ animate: true, immediateRemote: true });
        $("commandPaletteInput")?.focus({ preventScroll: true });
      });
    });

    $("commandPaletteSortBtn")?.addEventListener("click", () => {
      sort = sort === "relevance" ? "recent" : "relevance";
      activeIndex = 0;
      syncFilterButtons();
      void executeSearch({ animate: true, immediateRemote: true, resort: true });
      $("commandPaletteInput")?.focus({ preventScroll: true });
    });

    $("commandPaletteScopeChip")?.addEventListener("click", () => {
      scope = "all";
      activeIndex = 0;
      syncFilterButtons();
      void executeSearch({ animate: true, immediateRemote: true });
      $("commandPaletteInput")?.focus({ preventScroll: true });
    });

    $("commandPaletteClearBtn")?.addEventListener("click", () => {
      const input = $("commandPaletteInput");
      if (input) input.value = "";
      activeIndex = 0;
      void executeSearch({ animate: true });
      input?.focus({ preventScroll: true });
    });

    $("commandPaletteInput")?.addEventListener("input", handleInputEvent);
    $("commandPaletteInput")?.addEventListener("keydown", handleInputKeydown);
    $("commandPaletteModal")?.querySelector("[data-close-modal='commandPaletteModal']")?.addEventListener("click", closePalette);

  }

  function metricsSnapshot() {
    return {
      ...lastMetrics,
      accountKey: accountKey(),
      cacheSize: remoteCache.size,
      scope,
      range,
      sort,
    };
  }

  return Object.freeze({
    wire,
    open: openPalette,
    close: closePalette,
    invalidateCache,
    metricsSnapshot,
  });
}
