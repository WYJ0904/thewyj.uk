import { t } from './i18n.js?release=20261212-aeris-task45-local';
import { displayLanguage } from './locale.js?release=20261212-aeris-task45-local';
import { $, escapeHtml } from "./ui.js?release=20261212-aeris-task45-local";
import { reconcileKeyedRows } from "./keyed-list.js?release=20261212-aeris-task45-local";
import { createHomeWidgets } from "./home-widgets.js?release=20261212-aeris-task45-local";
import { projectHomeWidgets, projectDashboardCards } from "./home-widget-data.js?release=20261212-aeris-task45-local";
import {
  HOME_SHORTCUT_CATALOG,
  defaultHomeShortcuts,
  sanitizeHomeShortcuts,
} from "./home-widget-layout.js?release=20261212-aeris-task45-local";
import { createFloatingCards } from "./home-floating.js?release=20261212-aeris-task45-local";
import { createHomePreferences } from "./home-preferences.js?release=20261212-aeris-task45-local";

const SHORTCUT_ICONS = Object.freeze({
  bell: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 17h14l-1.5-4V9a5.5 5.5 0 0 0-11 0v4zM10 20q2 2 4 0"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>',
  activity: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/></svg>',
  book: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h6a2 2 0 0 1 2 2v12a1.5 1.5 0 0 0-1.5-1.5H4zM20 5h-6a2 2 0 0 0-2 2v12a1.5 1.5 0 0 1 1.5-1.5H20z"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 14h2"/></svg>',
  tool: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-5.6 5.6a1.5 1.5 0 0 0 2.1 2.1l5.6-5.6a4 4 0 0 0 5.4-5.4l-2.2 2.2-2.1-2.1z"/></svg>',
  workflow: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="12" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.5 6h3.5a3 3 0 0 1 3 3v.5M8.5 18h3.5a3 3 0 0 0 3-3v-.5"/></svg>',
  upload: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4m-4 4 4-4 4 4M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg>',
  clipboard: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>',
  code: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 8-4 4 4 4m8-8 4 4-4 4m-5 2 2-12"/></svg>',
  file: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
  image: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10.5" r="1.5"/><path d="m21 15-4.5-4.5L9 18"/></svg>',
  key: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="4.5"/><path d="m11 12 8-8m-3 3 2.5 2.5"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
  diamond: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12l3 5-9 11L3 9zM3 9h18"/></svg>',
});
const bound = new WeakSet();
const setText = (node,value) => { if(node && node.textContent!==String(value))node.textContent=String(value); };

/** Formats time-of-day greeting strictly for verified authenticated accounts. */
export function formatLocalTimeGreeting(account, now = new Date()) {
  const displayName = String(account?.display_name || account?.username || "").trim();
  if (!account || !displayName) return { greeting: "", prompt: "", isLateNight: false };
  const hour = typeof now?.getHours === "function" ? now.getHours() : new Date().getHours();
  if (hour >= 0 && hour <= 4) {
    return {
      greeting: t('home.late',{name:displayName}),
      prompt: "",
      isLateNight: true,
    };
  }
  const period = hour <= 10 ? 'morning' : hour <= 13 ? 'noon' : hour <= 17 ? 'afternoon' : 'evening';
  return {
    greeting: t('home.' + period,{name:displayName}),
    prompt: t('home.prompt'),
    isLateNight: false,
  };
}

/** Shared home presentation. State and service owners remain in their modules. */
export function createDashboardView(context) {
 let lastDetailModel = null;
 function makeFactRow(doc, label, value) {
  const row = doc.createElement("div");
  row.className = "workspace-detail-fact";
  const dt = doc.createElement("span");
  dt.textContent = label;
  const dd = doc.createElement("strong");
  dd.className = "tabular-nums";
  dd.textContent = value;
  row.append(dt, dd);
  return row;
 }
 function makeModalActionButton(doc, label, className, handler) {
  const btn = doc.createElement("button");
  btn.type = "button";
  btn.className = className;
  btn.textContent = label;
  btn.addEventListener("click", handler);
  return btn;
 }
 function openWorkspaceDetailModal(moduleId, triggerEl = null) {
  const modal = $("workspaceDetailModal");
  if (!modal || typeof context.openModal !== "function") {
   context.openHomeModule(moduleId);
   return;
  }
  const doc = modal.ownerDocument;
  if (triggerEl && triggerEl.isConnected && typeof triggerEl.focus === "function" && doc.activeElement !== triggerEl) {
   triggerEl.focus({ preventScroll: true });
  }
  const data = lastDetailModel || { snapshot: projectHomeWidgets({ demo: false }), summary: {}, entitlements: [], account: null, resumable: [], pending: null, transfer: { count: 0 }, financeKnown: false, toolSummary: { favorites: [], recent: [] }, backendAvailable: false };
  const kickerEl = $("workspaceDetailKicker");
  const titleEl = $("workspaceDetailTitle");
  const bodyEl = $("workspaceDetailBody");
  const actionsEl = $("workspaceDetailActions");
  if (!bodyEl || !actionsEl) return;

  bodyEl.replaceChildren();
  actionsEl.replaceChildren();
  const facts = doc.createElement("div");
  facts.className = "workspace-detail-facts";
  const lead = doc.createElement("p");
  lead.className = "workspace-detail-lead";

  const goRoute = (target) => {
   context.closeModal?.("workspaceDetailModal", true);
   context.openHomeModule(target);
  };

  if (moduleId === "learning") {
   setText(kickerEl, "LEARNING · 语言学习");
   setText(titleEl, "学习进度与错题复习");
   const latest = data.snapshot.learning?.modes?.latest || {};
   lead.textContent = latest.detail || "完成测试后自动汇总学习记录与错题本。";
   facts.append(
    makeFactRow(doc, "最近练习", latest.value || "暂无记录"),
    makeFactRow(doc, "连续学习", data.snapshot.learning?.modes?.streak?.value || "0 天"),
    makeFactRow(doc, "待复习错题", data.snapshot.learning?.modes?.wrong?.value || "0 个"),
    makeFactRow(doc, "今日进度", data.snapshot.learning?.modes?.today?.detail || "尚未开始"),
   );
   bodyEl.append(lead, facts);
   if (data.resumable?.includes("english")) {
    actionsEl.append(makeModalActionButton(doc, "继续英语测试", "primary", () => { context.closeModal?.("workspaceDetailModal", true); $("dashboardResumeEnglish")?.click(); }));
   }
   if (data.resumable?.includes("japanese")) {
    actionsEl.append(makeModalActionButton(doc, "继续日语测试", "primary", () => { context.closeModal?.("workspaceDetailModal", true); $("dashboardResumeJapanese")?.click(); }));
   }
   actionsEl.append(
    makeModalActionButton(doc, "立即同步学习数据", "button-secondary", () => { context.closeModal?.("workspaceDetailModal", true); $("learningSyncNowBtn")?.click(); }),
    makeModalActionButton(doc, "打开学习工作区", "button-secondary", () => goRoute("/language")),
   );
  } else if (moduleId === "finance") {
   setText(kickerEl, "FINANCE · 财务账本");
   setText(titleEl, "本月账本与收支摘要");
   const f = data.snapshot.finance?.modes || {};
   lead.textContent = data.snapshot.finance?.extra || f.balance?.status || "数据不可用";
   facts.append(
    makeFactRow(doc, "本月结余", f.balance?.value || "尚未读取"),
    makeFactRow(doc, "本月收入", f.income?.value || "尚未读取"),
    makeFactRow(doc, "本月支出", f.expense?.value || "尚未读取"),
    makeFactRow(doc, "同步状态", f.balance?.status || "尚未读取"),
   );
   bodyEl.append(lead, facts);
   actionsEl.append(makeModalActionButton(doc, "打开财务账本", "primary", () => goRoute("/finance")));
  } else if (moduleId === "tools") {
   setText(kickerEl, "TOOLS · 实用工具");
   setText(titleEl, "收藏与最近使用工具");
   lead.textContent = data.snapshot.tools?.extra || "所有文本、JSON 与图片工具均在当前浏览器本机运行。";
   facts.append(
    makeFactRow(doc, "最近工具", data.snapshot.tools?.modes?.recent?.value || "暂无最近工具"),
    makeFactRow(doc, "收藏数量", `${data.toolSummary?.favorites?.length || 0} 项`),
    makeFactRow(doc, "最近记录", `${data.toolSummary?.recent?.length || 0} 项`),
   );
   bodyEl.append(lead, facts);
   if (data.snapshot.tools?.continuePath) {
    actionsEl.append(makeModalActionButton(doc, "继续最近工具", "primary", () => goRoute(data.snapshot.tools.continuePath)));
   }
   actionsEl.append(makeModalActionButton(doc, "打开全部工具箱", "button-secondary", () => goRoute("/tools")));
  } else if (moduleId === "transfer") {
   setText(kickerEl, "TRANSFER · 文件传输");
   setText(titleEl, "文件传输与受控分享");
   const tr = data.snapshot.transfer || {};
   lead.textContent = tr.detail || "文件由本人显式选择上传与管理。";
   facts.append(
    makeFactRow(doc, "传输状态", tr.value || "尚未读取"),
    makeFactRow(doc, "分享权限", tr.state === "restricted" ? "受限 / 未开通" : "账户权限可用"),
    makeFactRow(doc, "服务可用性", tr.status || "尚未读取"),
   );
   bodyEl.append(lead, facts);
   actionsEl.append(makeModalActionButton(doc, "打开文件传输页", "primary", () => goRoute("/transfer")));
  } else if (moduleId === "activity") {
   setText(kickerEl, "ACTIVITY · 最近动态");
   setText(titleEl, "账户活动与待核实通知");
   lead.textContent = "以下摘要仅来自当前登录账户的本地与服务端记录。";
   facts.append(
    makeFactRow(doc, "最近动态", `${data.snapshot.activity?.length || 0} 条`),
    makeFactRow(doc, "待核实通知", data.pending?.known ? `${data.pending.count} 项` : "未读取"),
   );
   bodyEl.append(lead, facts);
   if (data.snapshot.activity?.length) {
    const ul = doc.createElement("ul");
    ul.className = "workspace-detail-activity";
    for (const entry of data.snapshot.activity) {
     const li = doc.createElement("li");
     li.textContent = `${entry.label}（${context.formatLocalDateTime(entry.at)}）`;
     ul.appendChild(li);
    }
    bodyEl.appendChild(ul);
   }
   actionsEl.append(
    makeModalActionButton(doc, "核实通知与账单", "primary", () => goRoute("/finance")),
    makeModalActionButton(doc, "打开安全与通知中心", "button-secondary", () => { context.closeModal?.("workspaceDetailModal", true); $("notificationInboxMenuBtn")?.click(); }),
   );
  } else {
   setText(kickerEl, "ACCOUNT · 账户与权益");
   setText(titleEl, "当前账户会员与服务状态");
   lead.textContent = "会员身份、服务连通性与本地隔离状态真实反映当前会话。";
   facts.append(
    makeFactRow(doc, "当前账户", data.account?.username || "未登录"),
    makeFactRow(doc, "会员套餐", data.snapshot.account?.memberName || data.snapshot.account?.value),
    makeFactRow(doc, "到期说明", data.snapshot.account?.memberExpiry || "—"),
    makeFactRow(doc, "服务端连接", data.backendAvailable ? "在线" : "离线"),
   );
   bodyEl.append(lead, facts);
   actionsEl.append(
    makeModalActionButton(doc, "管理账户与安全", "primary", () => goRoute("/account")),
    makeModalActionButton(doc, "查看会员方案", "button-secondary", () => goRoute("/recharge")),
    makeModalActionButton(doc, "查看更新日志", "button-ghost", () => goRoute("/changelog")),
   );
  }

  context.openModal("workspaceDetailModal");
 }
 const accountId = () => String(context.state().account?.id || "");
 const shortcutsRoot = $("homeQuickShortcuts");
 const privacyButton = $("workspacePrivacyBtn");
 const refreshButton = $("workspaceRefreshBtn");
 const root = $("publicHome");
 let owner = "", active = false, request = null, expiryTimer = 0, queued = null;
 let data = null, status = "loading", signature = "", hidden = [], masked = true;
 let revealConfirmed = false;
 const preferences = createHomePreferences({
   accountId, api:context.api, apiGet:context.apiGet,
   onChange(record) {
     if (!active || owner !== record.ownerId) return;
     masked = record.privacy || (!revealConfirmed && record.pending);
     widgets.receive(record);
     render();
   },
   onStatus(state, text) {
     $("workspaceSyncStatus").dataset.state = state;
     setText($("workspaceSyncStatus"), text);
     $("workspaceConflict").hidden = state !== "conflict";
     // A previously revealed layout can be masked on a second device.
     if (active && state === "conflict" && !masked) {
       masked = true;
       render();
     }
     if (active && state === "synced" && !revealConfirmed) {
       revealConfirmed = true;
       masked = preferences.read().privacy;
       if (!masked) render();
     }
   },
 });
 const floatingPanel = $("personalFloatingCards");
 let floating;
 floatingPanel.addEventListener("toggle", () => {
   if (!active || !floatingPanel.open || floating) return;
   floatingPanel.append($("floatingCardTemplate").content.cloneNode(true));
   floating = createFloatingCards({root, preferences, navigate:context.openHomeModule});
   render();
 });
 const widgets = createHomeWidgets({
   root, accountId, preferences, icons:SHORTCUT_ICONS, navigate:context.openHomeModule,
   onOpenPreview:openWorkspaceDetailModal,
   onLayoutChange(config) {
     const changed = config.hidden.join() !== hidden.join();
     hidden = config.hidden;
     if (active && changed) render();
   },
 });
 function closeDetails() {
   if (!$("workspaceDetailModal")?.classList.contains("hidden")) context.closeModal?.("workspaceDetailModal", true);
   $("workspaceDetailBody")?.replaceChildren();
   $("workspaceDetailActions")?.replaceChildren();
   lastDetailModel = null;
 }
 function hide() {
   active = false;
   request?.abort();
   request = null;
   clearTimeout(expiryTimer);
   signature = "";
   data = queued = null;
   revealConfirmed = false;
   preferences.hide();
   widgets.hide();
   widgets.clear();
   floating?.hide();
   floatingPanel.open = false;
   floating?.render({}, preferences.read(), ["finance","learning","tools"]);
   closeDetails();
   for (const id of ["dashboardMembershipName","dashboardMembershipExpiry","workspaceRefreshStatus","workspaceSyncStatus"]) setText($(id),"");
   $("workspaceConflict").hidden = true;
 }
 function scheduleExpiry() {
   clearTimeout(expiryTimer);
   if (!data) return;
   const now = Date.now();
   const deadlines = [data.account?.membership_summary?.expires_at, ...(data.clipboard?.recent || []).map(x => x.expires_at)]
     .map(Date.parse).filter(at => at > now);
   if (deadlines.length) expiryTimer = setTimeout(() => refresh(), Math.min(2147483647,Math.min(...deadlines) - now + 1));
 }
 function requestSummary() {
   const modules = ["account","finance","clipboard","messages"].filter(id => !hidden.includes(id));
   if (hidden.includes("account")) {
     const shortcuts = readAccountShortcuts();
     if (!hidden.includes("tools") || !hidden.includes("transfer") ||
         HOME_SHORTCUT_CATALOG.some(item => item.entitlement && shortcuts.includes(item.id))) modules.push("access");
   }
   const now = new Date(), y = now.getFullYear(), m = now.getMonth();
   const params = new URLSearchParams({ modules:modules.join(",") });
   if (modules.includes("finance")) {
     params.set("from", new Date(y,m,1).getTime());
     params.set("to", new Date(y,m+1,1).getTime());
     if (!masked) params.set("amounts","1");
   }
   const url = "/api/dashboard?" + params;
   const key = navigator.onLine === false ? "offline" : url;
   if (key === signature) return;
   const keep = Boolean(signature && data && navigator.onLine !== false);
   if (keep && data.finance && new URL(signature, location.href).searchParams.get("from") !== params.get("from")) {
     delete data.finance;
   }
   signature = key;
   request?.abort();
   request = null;
   clearTimeout(expiryTimer);
   closeDetails();
   if (keep) {
     // Removing a card or masking a value should never reload its neighbours.
     for (const name of ["account","access","finance","messages","clipboard"]) {
       if (!modules.includes(name)) delete data[name];
     }
     if (masked && data.finance?.by_currency) {
       delete data.finance.by_currency;
       data.finance.recent = [];
     }
     if (!masked && data.finance?.status === "ok" && !data.finance.by_currency) delete data.finance;
     scheduleExpiry();
   } else data = null;
   const needed = modules.filter(name => !data?.[name]);
   if (data && !needed.length) {
     status = "unavailable";
     refreshButton.setAttribute("aria-busy","false");
     setText($("workspaceRefreshStatus"), modules.length ? t('view.updated',{time:new Date(data.as_of).toLocaleTimeString(displayLanguage(),{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}) : "");
     return;
   }
   params.set("modules", needed.join(","));
   if (!needed.includes("finance")) {
     for (const name of ["from", "to", "amounts"]) params.delete(name);
   }
   const id = owner;
   const controller = request = new AbortController();
   const current = () => active && request === controller && id === accountId();
   status = key === "offline" ? "offline" : "loading";
   if (!data?.clipboard) queued = null;
   if (needed.includes("clipboard")) {
     context.pendingClipboard(id).then(count => {
       if (current() && count) { queued = count; render(); }
     }).catch(() => { if (current()) setText($("workspaceRefreshStatus"), "本机发送队列不可用"); });
   }
   const loading = status === "loading" && modules.length > 0;
   refreshButton.setAttribute("aria-busy",String(loading));
   setText($("workspaceRefreshStatus"), !modules.length ? "" : loading ? "正在更新" : "当前离线");
   if (!loading) return;
   context.apiGet("/api/dashboard?" + params, {financeMoneyVersion:2, controller}).then(result => {
     if (!current()) return;
     if (!result.ok || result.user_id !== id) throw new Error("dashboard_account_changed");
     data = {...data, ...result};
     const rights = result.account || result.access;
     if (rights?.status === "ok") {
       context.reconcileMembership(rights).catch(() => {
         if (current()) setText($("workspaceRefreshStatus"), "账户信息更新失败，请重试");
       });
     }
     status = "unavailable";
     scheduleExpiry();
     const partial = modules.some(name => data[name]?.status === "unavailable");
     setText($("workspaceRefreshStatus"), partial ? t('home.partial') :
       t('view.updated',{time:new Date(result.as_of).toLocaleTimeString(displayLanguage(),{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}));
   }).catch(error => {
     if (!current()) return;
     status = navigator.onLine === false ? "offline" : error.status === 403 ? "restricted" : "unavailable";
     setText($("workspaceRefreshStatus"), status === "offline" ? "当前离线" : "更新失败，可重试");
   }).finally(() => {
     if (!current()) return;
     refreshButton.setAttribute("aria-busy","false");
     render();
   });
 }
 function refresh() {
   if (!active) return;
   signature = "";
   void preferences.sync();
   render();
 }
 refreshButton.addEventListener("click", refresh);
 privacyButton.addEventListener("click", () => {
   const next = !masked;
   if (!preferences.save({privacy:next}) && !next) return;
   masked = next;
   revealConfirmed = true;
   render();
 });
 $("workspaceConflict").addEventListener("click", event => {
   const choice = event.target.closest("[data-resolve]")?.dataset.resolve;
   if (choice) preferences.resolve(choice);
 });
 window.addEventListener("offline", () => {
   masked = true;
   revealConfirmed = false;
   refresh();
 });
 window.addEventListener("online", refresh);
 document.addEventListener('aeris-language-change', () => {
   if ($('workspaceSyncStatus').dataset.state === 'local') setText($('workspaceSyncStatus'), t('home.localLayout'));
   if (data && Object.values(data).some(item => item?.status === 'unavailable')) setText($('workspaceRefreshStatus'), t('home.partial'));
 });
 document.addEventListener("visibilitychange", () => {
   if (document.hidden) hide();
   else render();
 });
 window.addEventListener("pagehide", hide);
 window.addEventListener("pageshow", event => { if (event.persisted) render(); });
 const readAccountShortcuts = () => preferences.read().quickShortcuts;
 let shortcutBase;
 const saveAccountShortcuts = list => preferences.save({quickShortcuts:sanitizeHomeShortcuts(list)},shortcutBase);
 const renderQuickShortcuts = (account) => {
  if (!shortcutsRoot || !account) return;
  const ids = readAccountShortcuts();
  const byId = new Map(HOME_SHORTCUT_CATALOG.map((item) => [item.id, item]));
  const items = ids.map((id) => byId.get(id)).filter(Boolean);
  reconcileKeyedRows(shortcutsRoot, items, {
   key: (item) => item.id,
   signature: (item) => {
    const locked = Boolean(item.entitlement && !isSuperAdmin(account) && !hasAccountEntitlement(item.entitlement, account));
    return `${displayLanguage()}:${item.id}:${locked ? "locked" : "open"}`;
   },
   render: (item) => {
    const locked = Boolean(item.entitlement && !isSuperAdmin(account) && !hasAccountEntitlement(item.entitlement, account));
    const iconSvg = SHORTCUT_ICONS[item.icon] || SHORTCUT_ICONS.tool;
    const lockHtml = locked ? '<span class="gpt-shortcut-lock" aria-label="需要会员权益" title="需要会员权益"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span>' : '';
    return `<button type="button" class="gpt-shortcut-chip${locked ? " is-locked" : ""}" data-home-shortcut-id="${escapeHtml(item.id)}"><span class="gpt-shortcut-icon">${iconSvg}</span><span class="gpt-shortcut-label">${escapeHtml(item.label)}</span>${lockHtml}</button>`;
   },
   empty: "",
  });
 };
 if (shortcutsRoot && !bound.has(shortcutsRoot)) {
  bound.add(shortcutsRoot);
  shortcutsRoot.addEventListener("click", (event) => {
   const btn = event.target.closest("[data-home-shortcut-id]");
   if (!btn) return;
   const item = HOME_SHORTCUT_CATALOG.find((x) => x.id === btn.dataset.homeShortcutId);
   if (!item) return;
   if (item.kind === "tool") context.openTool(item.target);
   else context.openHomeModule(item.target);
  });
 }
 const shortcutsEditorBtn = $("customizeShortcutsBtn");
 const shortcutsOptionsRoot = $("homeShortcutsOptions");
 const populateShortcutsModal = () => {
  if (!shortcutsOptionsRoot) return;
  shortcutBase = preferences.read();
  const selected = new Set(shortcutBase.quickShortcuts);
  const doc = shortcutsOptionsRoot.ownerDocument;
  shortcutsOptionsRoot.replaceChildren();
  HOME_SHORTCUT_CATALOG.forEach((item) => {
   const label = doc.createElement("label");
   label.className = "shortcut-option-row";
   const checkbox = doc.createElement("input");
   checkbox.type = "checkbox";
   checkbox.value = item.id;
   checkbox.checked = selected.has(item.id);
   checkbox.addEventListener("change", () => {
    const checkedCount = shortcutsOptionsRoot.querySelectorAll("input:checked").length;
    if (checkedCount > 6) checkbox.checked = false;
   });
   const span = doc.createElement("span");
   span.textContent = item.label;
   label.append(checkbox, span);
   shortcutsOptionsRoot.append(label);
  });
 };
 shortcutsEditorBtn?.addEventListener("click", () => {
  populateShortcutsModal();
  context.openModal?.("homeShortcutsModal");
 });
 $("saveHomeShortcutsBtn")?.addEventListener("click", () => {
  if (!shortcutsOptionsRoot) return;
  const picked = [...shortcutsOptionsRoot.querySelectorAll("input:checked")].map((i) => i.value);
  if (!saveAccountShortcuts(picked)) return;
  if (context.state().account) renderQuickShortcuts(context.state().account);
  context.closeModal?.("homeShortcutsModal", true);
 });
 $("resetHomeShortcutsBtn")?.addEventListener("click", () => {
  saveAccountShortcuts(defaultHomeShortcuts());
  populateShortcutsModal();
  if (context.state().account) renderQuickShortcuts(context.state().account);
 });
 function setSummaryBar(id, percent) {
  const bar=$(id); if(bar) bar.style.setProperty("--v3-bar-scale", (Math.max(8, Math.min(100, Math.round(percent))) / 100).toFixed(2));
 }
 function renderGuestV3Summary() {
  setText($("v3SummaryLearningText"), "英语与日语词表练习 · 免费试做最多 10 题");
  setSummaryBar("v3SummaryLearningBar", 58);
  setText($("v3SummaryFinanceText"), "收入与支出按照账户真实数据云端同步");
  setSummaryBar("v3SummaryFinanceBar", 34);
  setText($("v3SummaryTransferText"), "仅展示当前账户的文件与受控分享");
  setSummaryBar("v3SummaryTransferBar", 72);
  setText($("v3SummaryToolsText"), "文本、JSON、图片本机即开即用");
  setSummaryBar("v3SummaryToolsBar", 48);
 }
 function prepare() {
   const next = accountId();
   if (owner === next) return;
   hide();
   owner = next;
   widgets.setAccount();
   shortcutsRoot.replaceChildren();
   if (!$("homeShortcutsModal").classList.contains("hidden")) context.closeModal?.("homeShortcutsModal", true);
   shortcutBase = null;
   shortcutsOptionsRoot.replaceChildren();
   setText($("dashboardGreeting"), "");
   setText($("dashboardGreetingPrompt"), "");
   if (!owner) renderGuestV3Summary();
 }
 const { accountEntitlements, entitlementLabel, calculateStudyStreak, dashboardGoal, formatLocalDateTime, quizLanguageLabel, practiceModeLabel, formatFinanceMoney, loadProjectRuntime, renderLatestUpdate, renderLearningSyncDashboardStatus, isSuperAdmin, hasAccountEntitlement }=context;
 function setDashboardService(id,label,status) { const node=$(id);if(!node)return;setText(node,label);const wanted="dashboard-service "+status;if(node.dataset.serviceTone===status)return;node.classList.remove("is-online","is-offline","is-warning");node.classList.add(status);node.dataset.serviceTone=status; }
 function renderDashboardToolShelf(id,items,emptyMessage) {
  const target=$(id);if(!target)return;
  reconcileKeyedRows(target,items.slice(0,5),{key:x=>x.tool_id,signature:x=>x.name||x.tool_id,render:x=>'<button type="button" class="dashboard-tool-link" data-dashboard-tool="'+escapeHtml(x.tool_id)+'">'+escapeHtml(x.name||x.tool_id)+'</button>',empty:'<p class="dashboard-empty">'+escapeHtml(emptyMessage)+'</p>'});
  if(!bound.has(target)){bound.add(target);target.addEventListener("click",e=>{const button=e.target.closest("[data-dashboard-tool]");if(button&&target.contains(button))context.openTool(button.dataset.dashboardTool);});}
 }
 function render({ localeOnly = false } = {}) {
  prepare();
  const state=context.state(),financeController=context.finance(),transferController=context.transfer(),backendAvailable=context.online() && navigator.onLine !== false,aiAvailable=context.ai();
  if (!state.session || !state.account || $("publicHome")?.classList.contains("hidden") || document.hidden || document.documentElement.dataset.androidWebActive === "false") return;
  if (!active) {
    widgets.receive(preferences.read());
    active = true;
    masked = true;
    void preferences.sync();
  }
  privacyButton.setAttribute("aria-pressed",String(masked));
  privacyButton.hidden = hidden.includes("finance");
  setText(privacyButton, masked ? t('home.reveal') : t('home.mask'));
  privacyButton.setAttribute("aria-label",masked ? t('home.reveal') : t('home.mask'));
  if (!localeOnly) requestSummary();
  const cards = projectDashboardCards({
    data, status, masked, queued, localChanges:financeController?.dashboardSummary?.().pending,
    time:formatLocalDateTime, money:formatFinanceMoney,
  });
  const member = data?.account?.status === "ok" ? data.account : null;
  const access = member || (data?.access?.status === "ok" && data.access);
  const {id, username, display_name} = state.account;
  const account = {id, username, display_name, entitlements:access?.entitlements || []};
  const plan = member?.membership_summary;
  const summary = plan?.code === 'free' ? {...plan,name:t('home.standard')} :
    plan?.code === 'super_admin' ? {...plan,name:t('plans.owner')} : plan || {};
  const entitlements = member ? [...accountEntitlements(member)].map(entitlementLabel) : [];

  const records = [...state.studyRecords].sort((left, right) => Date.parse(right.finishedAt) - Date.parse(left.finishedAt));
  const latest = records[0];
  const englishGoal = dashboardGoal("english");
  const japaneseGoal = dashboardGoal("japanese");

  renderQuickShortcuts(account);
  const greetingModel = formatLocalTimeGreeting(account);
  setText($("dashboardGreeting"), greetingModel.greeting || account.username);
  const promptEl = $("dashboardGreetingPrompt");
  if (promptEl) {
    promptEl.textContent = greetingModel.prompt;
    promptEl.hidden = !greetingModel.prompt;
  }
  setText($("dashboardMembershipName"), member ? summary.name || t('home.basic') : "");
  setText($("dashboardMembershipExpiry"), summary.permanent
    ? t('global.validForever')
    : summary.expires_at
      ? `到期 ${formatLocalDateTime(summary.expires_at)}`
      : "");
  setText($("dashboardStreak"), String(calculateStudyStreak(records)));
  setText($("dashboardWrongCount"), String(Object.keys(state.historyWrongBook).length));
  const labelGoal = item => item.configured === false ? "未设目标" : item.scheduled === false ? "休息日" : `${item.completed} / ${item.goal} 题`;
  setText($("dashboardEnglishGoal"), labelGoal(englishGoal));
  setText($("dashboardJapaneseGoal"), labelGoal(japaneseGoal));

  setText($("dashboardLatestResult"), latest
    ? `最近一次：${quizLanguageLabel(latest.language)} ${practiceModeLabel(latest.practiceMode)}，${latest.total} 题，正确率 ${latest.accuracy}%`
    : "完成第一轮测试后显示结果。");

  const financeKnown = data?.finance?.status === "ok";
  const pending = {known:financeKnown && data.finance.pending_count != null, count:data?.finance?.pending_count};
  const financeBalance = cards.finance.modes.balance.value;
  const resumable = ["english", "japanese"].filter((language) => Boolean(loadProjectRuntime(language)?.roundActive));
  $("dashboardResumeSection").classList.toggle("hidden", !resumable.length);
  [["dashboardResumeEnglish", "english"], ["dashboardResumeJapanese", "japanese"]].forEach(([id, language]) => {
    $(id).classList.toggle("hidden", !resumable.includes(language));
  });

  const showTools = !hidden.includes("tools") && access && hasAccountEntitlement("tools_access", account);
  const toolSummary = showTools && window.WYJTools?.getSummary?.() || { favorites: [], recent: [] };
  const transfer = transferController?.dashboardSummary?.() || { count: 0, paused: 0, running: false };
  const canShare = Boolean(access && (isSuperAdmin(account) || hasAccountEntitlement("temporary_share_access", account)));
  const memberExpiryCopy = summary.permanent
    ? t('global.validForever')
    : summary.expires_at
      ? `到期 ${formatLocalDateTime(summary.expires_at)}`
      : t('home.noExpiry');
  const snapshotPayload = projectHomeWidgets({
    records,
    wrongCount: Object.keys(state.historyWrongBook).length,
    streak: calculateStudyStreak(records),
    goals: [{ language: 'english', ...englishGoal }, { language: 'japanese', ...japaneseGoal }],

    tools: toolSummary,
    toolsReady: window.WYJTools?.isReady?.() || false,
    workflow: showTools && window.WYJWorkflows?.getSummary?.() || {},
    transfer: {
      count: transfer.count,
      known: Boolean(transferController),
      allowed: canShare,
      detail: !canShare
        ? "未开通文件分享权限 · 基础本地传输仍受账户边界保护"
        : !transfer.count
          ? t('home.noTransfer')
          : transfer.running
            ? "传输正在进行，打开查看进度。"
            : transfer.paused
              ? `${transfer.paused} 个任务已暂停。`
              : "打开传输页继续管理队列。",
    },
    membership: {
      name: summary.name || t('home.basic'),
      expiry: memberExpiryCopy,
      entitlements: entitlements.length ? entitlements.join("、") : t('home.available'),
    },
    account: { username: account.username },
    notifications: { pendingCount: pending?.known ? pending.count : null },
    online: backendAvailable,
    learningStatus: context.learningStatus(),
    money: formatFinanceMoney,
    language: lang => lang === 'english' ? t('nav.english') : lang === 'japanese' ? t('nav.japanese') : quizLanguageLabel(lang),
    time: formatLocalDateTime,
  });
  snapshotPayload.finance = cards.finance;
  snapshotPayload.clipboard = cards.clipboard;
  snapshotPayload.messages = cards.messages;
  if (!member) snapshotPayload.account = cards.account;
  if (!showTools) {
    const label = access ? t('home.restricted') : cards.account.value;
    for (const mode of Object.values(snapshotPayload.tools.modes)) Object.assign(mode,{value:label,state:access ? "restricted":cards.account.state,status:label,detail:""});
    snapshotPayload.tools.extra = "";
  }
  if (!access) snapshotPayload.transfer = cards.account;
  snapshotPayload.activity = snapshotPayload.activity
    .filter(item => !hidden.includes(item.id.startsWith("learning:") ? "learning" : "tools"))
    .map(item => ({ ...item, timestamp:formatLocalDateTime(item.at) }));
  lastDetailModel = { snapshot: snapshotPayload, summary, entitlements, account, resumable, pending, transfer, financeKnown, toolSummary, backendAvailable };
  widgets.render(snapshotPayload);
  floatingPanel.hidden = ["learning","finance","tools"].every(id => hidden.includes(id));
  floating?.render(snapshotPayload, preferences.read(), hidden);
  renderDashboardToolShelf("dashboardFavoriteTools", toolSummary.favorites || [], "还没有收藏工具。");
  renderDashboardToolShelf("dashboardRecentTools", toolSummary.recent || [], "还没有使用记录。");
  if ($("dashboardNotificationPending")) setText($("dashboardNotificationPending"), pending?.known ? `${pending.count} 项` : "未读取");
  if ($("dashboardNotificationStatus")) setText($("dashboardNotificationStatus"), pending?.known ? (pending.count ? "有识别交易等待核实。" : "已读取，没有待核实交易。") : "在账本中核实通知识别的交易。");
  if ($("dashboardTransferCount")) setText($("dashboardTransferCount"), `${transfer.count} 个任务`);
  if ($("dashboardTransferStatus")) setText($("dashboardTransferStatus"), !transfer.count ? t('home.noTransfer') : transfer.running ? "传输正在进行，打开查看进度。" : transfer.paused ? `${transfer.paused} 个任务已暂停。` : "打开传输页继续管理队列。");

  const wrongTotal = Object.keys(state.historyWrongBook).length;
  const totalGoalTarget = englishGoal.goal + japaneseGoal.goal;
  const totalGoalDone = englishGoal.completed + japaneseGoal.completed;
  const goalDone = englishGoal.credited + japaneseGoal.credited;
  const due = [englishGoal,japaneseGoal].reduce((count, goal) => count + (goal.due || 0), 0);
  if (wrongTotal || records.length || totalGoalTarget) {
    const reviews = due ? `到期错题 ${due} 题` : `历史错题 ${wrongTotal} 题`;
    setText($("v3SummaryLearningText"), `${reviews} · 今日已作答 ${totalGoalDone} 题`);
    setSummaryBar("v3SummaryLearningBar", totalGoalTarget ? goalDone / totalGoalTarget * 100 : 0);
  } else {
    setText($("v3SummaryLearningText"), "暂无错题与学习记录 · 点击开始练习");
    setSummaryBar("v3SummaryLearningBar", 0);
  }
  if (financeKnown) {
    setText($("v3SummaryFinanceText"), financeBalance);
  } else {
    setText($("v3SummaryFinanceText"), "尚未读取本月收支 · 打开账本同步数据");
    setSummaryBar("v3SummaryFinanceBar", 12);
  }
  if (transfer.count > 0) {
    setText($("v3SummaryTransferText"), `当前账户 ${transfer.count} 个文件传输任务${transfer.running ? " · 传输中" : ""}`);
    setSummaryBar("v3SummaryTransferBar", 66);
  } else {
    setText($("v3SummaryTransferText"), "仅展示当前账户的文件 · 暂无传输任务");
    setSummaryBar("v3SummaryTransferBar", 12);
  }
  const recentToolsCount = (toolSummary.recent || []).length;
  const favToolsCount = (toolSummary.favorites || []).length;
  if (recentToolsCount > 0 || favToolsCount > 0) {
    setText($("v3SummaryToolsText"), `最近使用 ${recentToolsCount} 项 · 收藏 ${favToolsCount} 项 · 本地处理`);
    setSummaryBar("v3SummaryToolsBar", Math.min(100, 24 + recentToolsCount * 15));
  } else {
    setText($("v3SummaryToolsText"), "文本、JSON、图片处理 · 暂无最近记录");
    setSummaryBar("v3SummaryToolsBar", 14);
  }
  renderLatestUpdate();

  setDashboardService("dashboardAccountStatus", backendAvailable ? t('home.online') : t('home.disconnected'), backendAvailable ? "is-online" : "is-offline");
  renderLearningSyncDashboardStatus();
  setDashboardService(
    "dashboardAiStatus",
    !backendAvailable ? "网络不可用" : aiAvailable ? "可用" : "规则模式",
    backendAvailable && aiAvailable ? "is-online" : "is-warning",
  );
  setDashboardService(
    "dashboardShareStatus",
    canShare ? (backendAvailable ? "可用" : t('home.disconnected')) : "未开通",
    canShare && backendAvailable ? "is-online" : canShare ? "is-offline" : "is-warning",
  );
}

 return Object.freeze({render, prepare, hide, setService:setDashboardService, recoverPreferences:preferences.recover,
   refreshClipboard:() => { if (active && !hidden.includes("clipboard")) refresh(); },
 });
}
