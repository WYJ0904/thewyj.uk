import { displayLanguage, translate, formatNumber } from './locale.js?release=20261219-aeris-task65-pull-refresh-r2';
export const serviceCopy = {
  'operational': ["运行正常","Operational","正常稼働"],
  'degraded': ["性能降级","Degraded performance","性能低下"],
  'outage': ["服务异常","Service disruption","障害発生中"],
  'paused': ["按策略暂停","Paused by policy","ポリシーにより一時停止"],
  'unconfigured': ["未配置","Not configured","未設定"],
  'unknown': ["状态未知","Status unknown","状態不明"],
  'error': ["暂时无法读取系统状态，请稍后重试。","Cannot load system status. Try again later.","現在システムの状態を取得できません。しばらくしてからお試しください。"],
  'unavailable': ["暂时无法确认服务状态","Unable to confirm service status","現在サービスの状態を確認できません"],
  'normal': ["Aeris 云端与同步核心服务运行正常","Aeris cloud and sync services are operational","Aerisのクラウドと同期サービスは正常に稼働しています"],
  'partial': ["部分服务组件处于性能降级或维护观察中","Some services are degraded or under monitoring","一部のサービスで性能低下が発生しているか、経過を監視しています"],
  'incident': ["检测到服务可用性异常，请查看下方组件状态","Service disruption detected. Check the components below.","サービス障害を検出しました。以下の稼働状況をご確認ください"],
  'unnamed': ["未命名服务","Unnamed service","名称未設定のサービス"],
  'empty': ["暂无数据","No data","データなし"],
  'checked': ["最近检测：","Last check: ","最終確認："],
  'api': ["API 可用率 (1h)","API availability (1h)","API稼働率（1時間）"],
  'sync': ["财务同步成功率 (1h)","Ledger sync success (1h)","家計簿同期成功率（1時間）"],
  'transfer': ["文件中转可用率 (1h)","File transfer availability (1h)","ファイル転送稼働率（1時間）"],
  'sso': ["认证与 SSO 成功率 (1h)","Authentication and SSO success (1h)","認証・SSO成功率（1時間）"],
  'announcements': ["当前公开状态通告","Public service notices","公開中の稼働情報"],
  'active': ["当前活跃通告","Active notices","現在のお知らせ"],
  'latency': ["探针延迟：{ms} ms","Probe latency: {ms} ms","プローブの応答時間：{ms} ms"],
  'live': ["实时健康监控中","Live monitoring","リアルタイム監視中"],
  'monitor': ["系统观察","System monitoring","システム監視"],
  'clear': ["当前没有正在处理的公开服务故障或降级事件。","No open public incidents or performance issues.","現在、公開中の障害や性能低下の報告はありません。"],
  'failed': ["暂时无法获取服务状态摘要，请稍后刷新重试。","Could not load the status summary. Refresh to try again.","稼働状況の概要を取得できません。しばらくしてから再読み込みしてください。"],
  'web_api': ["网页与核心 API","Website and core API","ウェブサイトと主要API"],
  'd1_storage': ["云端数据库 (D1)","Cloud database (D1)","クラウドデータベース（D1）"],
  'r2_storage': ["对象存储 (R2)","Object storage (R2)","オブジェクトストレージ（R2）"],
  'finance_sync': ["财务记账与云同步","Ledger and cloud sync","家計簿とクラウド同期"],
  'file_transfer': ["安全文件中转","Secure file transfer","安全なファイル転送"],
  'auth_sso': ["账户登录与 DS SSO","Account sign-in and DS SSO","アカウントログインとDS SSO"],
  'finance_ai': ["财务 AI 辅助","Ledger AI assistance","家計簿AIサポート"],
};
const ui = (id, params) => translate(serviceCopy, id.slice(8), params);
import { ASSET_RELEASE } from "./config.js?release=20261219-aeris-task65-pull-refresh-r2";
import { fetchWithTimeout } from "./api.js?release=20261219-aeris-task65-pull-refresh-r2";
import { escapeHtml, formatLocalDateTime } from "./ui.js?release=20261219-aeris-task65-pull-refresh-r2";

const STATUS_META = Object.freeze({
  operational: { get label(){ return ui('service.operational'); }, tone: "success" },
  degraded: { get label(){ return ui('service.degraded'); }, tone: "warning" },
  outage: { get label(){ return ui('service.outage'); }, tone: "danger" },
  paused: { get label(){ return ui('service.paused'); }, tone: "info" },
  unconfigured: { get label(){ return ui('service.unconfigured'); }, tone: "neutral" },
});

function badgeHtml(status) {
  const meta = Object.hasOwn(STATUS_META, status) ? STATUS_META[status] : { get label(){ return ui('service.unknown'); }, tone: "neutral" };
  return `<span class="status-badge" data-tone="${escapeHtml(meta.tone)}">${escapeHtml(meta.label)}</span>`;
}

function sanitizeClientSummary(value) {
  return String(value || "")
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, "[redacted]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[redacted]")
    .replace(/(?<![0-9])[0-9]{11,19}(?![0-9])/g, "[redacted]")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, 160);
}

export function installClientTelemetryReporter({
  endpoint = "/api/observability/client-events",
  release = ASSET_RELEASE,
} = {}) {
  const queue = [];
  const seenAt = new Map();
  let sentInMinute = 0;
  let minuteWindowStart = Date.now();
  let flushTimer = null;

  function flush() {
    flushTimer = null;
    if (!queue.length) return;
    const now = Date.now();
    if (now - minuteWindowStart >= 60_000) {
      minuteWindowStart = now;
      sentInMinute = 0;
    }
    if (sentInMinute >= 12) {
      queue.length = 0;
      return;
    }
    const batch = queue.splice(0, Math.min(8, 12 - sentInMinute));
    sentInMinute += batch.length;
    const body = JSON.stringify({ events: batch });
    if (typeof fetch === "function") {
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
        credentials: "same-origin",
      }).catch(() => {});
    }
  }

  function report(event) {
    if (!event || typeof event !== "object") return;
    const domain = String(event.domain || "frontend_runtime");
    const stage = String(event.stage || "runtime").slice(0, 48);
    const errorCode = String(event.error_code || "client_error")
      .toLowerCase()
      .replace(/[^a-z0-9_.:-]+/g, "_")
      .slice(0, 64) || "client_error";
    const key = `${domain}|${stage}|${errorCode}`;
    const now = Date.now();
    const prev = seenAt.get(key) || 0;
    if (event.severity !== "info" && now - prev < 30_000) return;
    seenAt.set(key, now);
    if (seenAt.size > 80) {
      const oldest = seenAt.keys().next().value;
      if (oldest) seenAt.delete(oldest);
    }
    queue.push({
      domain,
      stage,
      severity: event.severity || "error",
      error_code: errorCode,
      platform: "web",
      route_key: String(event.route_key || (typeof location !== "undefined" ? location.pathname : "/")).slice(0, 120),
      http_status: Number.isFinite(Number(event.http_status)) ? Number(event.http_status) : 0,
      latency_ms: Number.isFinite(Number(event.latency_ms)) ? Number(event.latency_ms) : 0,
      app_version: String(release || "").slice(0, 48),
      summary: sanitizeClientSummary(event.summary || errorCode),
      meta: event.meta && typeof event.meta === "object" ? event.meta : {},
    });
    if (!flushTimer && typeof setTimeout === "function") {
      flushTimer = setTimeout(flush, 1200);
    }
  }

  if (typeof window !== "undefined" && !window.__wyjTelemetryInstalled) {
    window.__wyjTelemetryInstalled = true;
    window.addEventListener("error", (ev) => {
      report({
        domain: "frontend_runtime",
        stage: "window_error",
        severity: "error",
        error_code: ev?.error?.name || "js_runtime_error",
        summary: ev?.message || "window error",
      });
    });
    window.addEventListener("unhandledrejection", (ev) => {
      const reason = ev?.reason;
      report({
        domain: "frontend_runtime",
        stage: "unhandled_rejection",
        severity: "warn",
        error_code: reason?.code || reason?.name || "promise_rejection",
        summary: reason?.message || String(reason || "unhandled rejection"),
      });
    });
  }

  return Object.freeze({ report, flush });
}

export function createPublicStatusController({
  root,
  fetcher = fetchWithTimeout,
} = {}) {
  let loading = null, latest = null;

  function renderLoading() {
    if (!root) return;
    root.setAttribute("aria-busy", "true");
  }

  function renderError(message) {
    if (!root) return;
    root.setAttribute("aria-busy", "false");
    root.innerHTML = `<div class="download-card"><p class="error">${escapeHtml(message || ui('service.error'))}</p></div>`;
  }

  function renderSummary(data) {
    if (!root) return;
    root.setAttribute("aria-busy", "false");
    const componentName = component => {
      const key = component.key;
      if (Object.hasOwn(serviceCopy,key) && serviceCopy[key][0] === component.label) return translate(serviceCopy,key);
      return component.label || key || ui('service.unnamed');
    };
    const overall = data.overall_status || "unknown";
    const bannerTitle = !["operational", "degraded", "outage"].includes(overall) ? ui('service.unavailable') : overall === "operational"
      ? ui('service.normal')
      : overall === "degraded"
        ? ui('service.partial')
        : ui('service.incident');
    const slos = data.slos_1h || {};
    const components = Array.isArray(data.components) ? data.components : [];
    // Policy-paused and unconfigured components are informational, not outages.
    const attention = components.filter(component => !["operational", "paused", "unconfigured"].includes(component.status));
    const impact = attention.map(component => componentName(component)
      + (displayLanguage()==='en'?' (':'（') + (STATUS_META[component.status]?.label || ui('service.unknown')) + (displayLanguage()==='en'?')':'）')).join(displayLanguage()==='en'?', ':'、');
    const percent = value => Number.isFinite(value) ? formatNumber(value/100,{style:'percent',maximumFractionDigits:2}) : ui('service.empty');
    const incidents = Array.isArray(data.active_incidents) ? data.active_incidents : [];

    root.innerHTML = `
      <div class="download-card status-summary-card">
        <div class="download-card-head">
          ${badgeHtml(overall)}
          <small class="tabular-nums">${escapeHtml(ui('service.checked'))}${escapeHtml(formatLocalDateTime(data.checked_at) || data.checked_at || "-")}</small>
        </div>
        <h2 class="status-banner-title">${escapeHtml(bannerTitle)}</h2>
        ${impact ? `<p class="status-impact">${escapeHtml(impact)}</p>` : ""}
        <dl class="download-meta tabular-nums status-slo-grid">
          <div><dt>${escapeHtml(ui('service.api'))}</dt><dd>${percent(slos.api_availability_pct)}</dd></div>
          <div><dt>${escapeHtml(ui('service.sync'))}</dt><dd>${percent(slos.finance_sync_success_pct)}</dd></div>
          <div><dt>${escapeHtml(ui('service.transfer'))}</dt><dd>${percent(slos.file_transfer_availability_pct)}</dd></div>
          <div><dt>${escapeHtml(ui('service.sso'))}</dt><dd>${percent(slos.auth_sso_success_pct)}</dd></div>
        </dl>
      </div>
      <div class="status-components-grid">
        ${components.map((comp) => `
          <article class="download-card status-component-card">
            <div class="download-card-head">
              <strong>${escapeHtml(componentName(comp))}</strong>
              ${badgeHtml(comp.status)}
            </div>
            <p class="meta-line tabular-nums">${comp.latency_ms !== undefined ? escapeHtml(ui('service.latency',{ms:String(comp.latency_ms)})) : ui('service.live')}</p>
          </article>
        `).join("")}
      </div>
      <section class="download-card status-incidents-card" aria-label="${escapeHtml(ui('service.announcements'))}">
        <h3>${escapeHtml(ui('service.active'))}</h3>
        ${incidents.length
          ? `<ul class="status-incident-list">${incidents.map((inc) => `
              <li>
                ${badgeHtml(inc.severity === "critical" ? "outage" : "degraded")}
                <span>${escapeHtml(inc.title || ui('service.monitor'))}</span>
                <small class="tabular-nums">${escapeHtml(formatLocalDateTime(inc.last_triggered_at || inc.opened_at) || "-")}</small>
              </li>
            `).join("")}</ul>`
          : `<p class="meta-line">${escapeHtml(ui('service.clear'))}</p>`}
      </section>
    `;
  }

  async function refresh(signal = new AbortController().signal) {
    if (!root || signal?.aborted || (loading && !loading.aborted)) return false;
    loading = signal;
    renderLoading();
    try {
      const response = await fetcher("/api/observability/public", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        signal,
      }, 6000);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      if (signal?.aborted) return false;
      if (!payload || payload.ok === false || typeof payload !== "object" || Array.isArray(payload) ||
          (latest && !payload.overall_status)) {
        throw new Error("Invalid status summary");
      }
      renderSummary(payload);
      latest = payload;
      return Boolean(payload.overall_status);
    } catch (_) {
      if (!signal?.aborted && !latest) renderError(ui('service.failed'));
      return false;
    } finally {
      if (loading === signal) {
        loading = null;
        root.setAttribute("aria-busy", "false");
      }
    }
  }

  root?.ownerDocument?.addEventListener('aeris-language-change',()=>{
    if (root.getClientRects().length) {
      if (latest) renderSummary(latest);
      else if (root.querySelector('.error')) renderError(ui('service.failed'));
      if (loading) renderLoading();
    }
  });
  return Object.freeze({ refresh });
}
