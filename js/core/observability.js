import { ASSET_RELEASE } from "./config.js?release=20261212-aeris-launcher-plus-r5";
import { fetchWithTimeout } from "./api.js?release=20261212-aeris-launcher-plus-r5";
import { escapeHtml, formatLocalDateTime } from "./ui.js?release=20261212-aeris-launcher-plus-r5";

const STATUS_META = Object.freeze({
  operational: { label: "运行正常", tone: "success" },
  degraded: { label: "性能降级", tone: "warning" },
  outage: { label: "服务异常", tone: "danger" },
  paused: { label: "按策略暂停", tone: "info" },
  unconfigured: { label: "未配置", tone: "neutral" },
});

function badgeHtml(status) {
  const meta = Object.hasOwn(STATUS_META, status) ? STATUS_META[status] : { label: "状态未知", tone: "neutral" };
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
  let loading = false;

  function renderLoading() {
    if (!root) return;
    root.setAttribute("aria-busy", "true");
  }

  function renderError(message) {
    if (!root) return;
    root.setAttribute("aria-busy", "false");
    root.innerHTML = `<div class="download-card"><p class="error">${escapeHtml(message || "暂时无法读取系统状态，请稍后重试。")}</p></div>`;
  }

  function renderSummary(data) {
    if (!root) return;
    root.setAttribute("aria-busy", "false");
    const overall = data.overall_status || "unknown";
    const bannerTitle = !["operational", "degraded", "outage"].includes(overall) ? "暂时无法确认服务状态" : overall === "operational"
      ? "Aeris 云端与同步核心服务运行正常"
      : overall === "degraded"
        ? "部分服务组件处于性能降级或维护观察中"
        : "检测到服务可用性异常，请查看下方组件状态";
    const slos = data.slos_1h || {};
    const components = Array.isArray(data.components) ? data.components : [];
    // Policy-paused and unconfigured components are informational, not outages.
    const attention = components.filter(component => !["operational", "paused", "unconfigured"].includes(component.status));
    const impact = attention.map(component => (component.label || component.key || "未命名服务")
      + "（" + (STATUS_META[component.status]?.label || "状态未知") + "）").join("、");
    const percent = value => Number.isFinite(value) ? value + "%" : "暂无数据";
    const incidents = Array.isArray(data.active_incidents) ? data.active_incidents : [];

    root.innerHTML = `
      <div class="download-card status-summary-card">
        <div class="download-card-head">
          ${badgeHtml(overall)}
          <small class="tabular-nums">最近检测：${escapeHtml(formatLocalDateTime(data.checked_at) || data.checked_at || "-")}</small>
        </div>
        <h2 class="status-banner-title">${escapeHtml(bannerTitle)}</h2>
        ${impact ? `<p class="status-impact">${escapeHtml(impact)}</p>` : ""}
        <dl class="download-meta tabular-nums status-slo-grid">
          <div><dt>API 可用率 (1h)</dt><dd>${percent(slos.api_availability_pct)}</dd></div>
          <div><dt>财务同步成功率 (1h)</dt><dd>${percent(slos.finance_sync_success_pct)}</dd></div>
          <div><dt>文件中转可用率 (1h)</dt><dd>${percent(slos.file_transfer_availability_pct)}</dd></div>
          <div><dt>认证与 SSO 成功率 (1h)</dt><dd>${percent(slos.auth_sso_success_pct)}</dd></div>
        </dl>
      </div>
      <div class="status-components-grid">
        ${components.map((comp) => `
          <article class="download-card status-component-card">
            <div class="download-card-head">
              <strong>${escapeHtml(comp.label || comp.key)}</strong>
              ${badgeHtml(comp.status)}
            </div>
            <p class="meta-line tabular-nums">${comp.latency_ms !== undefined ? `探针延迟：${escapeHtml(String(comp.latency_ms))} ms` : "实时健康监控中"}</p>
          </article>
        `).join("")}
      </div>
      <section class="download-card status-incidents-card" aria-label="当前公开状态通告">
        <h3>当前活跃通告</h3>
        ${incidents.length
          ? `<ul class="status-incident-list">${incidents.map((inc) => `
              <li>
                ${badgeHtml(inc.severity === "critical" ? "outage" : "degraded")}
                <span>${escapeHtml(inc.title || "系统观察")}</span>
                <small class="tabular-nums">${escapeHtml(formatLocalDateTime(inc.last_triggered_at || inc.opened_at) || "-")}</small>
              </li>
            `).join("")}</ul>`
          : `<p class="meta-line">当前没有正在处理的公开服务故障或降级事件。</p>`}
      </section>
    `;
  }

  async function refresh() {
    if (loading || !root) return;
    loading = true;
    renderLoading();
    try {
      const response = await fetcher("/api/observability/public", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      }, 6000);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      renderSummary(payload);
    } catch (_) {
      renderError("暂时无法获取服务状态摘要，请稍后刷新重试。");
    } finally {
      loading = false;
    }
  }

  return Object.freeze({ refresh });
}
