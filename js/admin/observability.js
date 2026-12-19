import { translate } from '../core/locale.js?release=20261219-aeris-task62-fluid-navigation';
import { escapeHtml as esc, formatLocalDateTime } from "../core/ui.js?release=20261219-aeris-task62-fluid-navigation";

// Same locale order as Task45. Values from the API always remain the filter/action keys.
export const diagnosticCopy = {
  title: ["全链路可观测性与告警诊断", "Service health and alerts", "サービス監視とアラート"],
  refreshed: ["最近刷新", "Updated", "最終更新"],
  range: ["统计窗口", "Reporting window", "集計期間"],
  1: ["最近 1 小时", "Last hour", "過去 1 時間"],
  24: ["最近 24 小时", "Last 24 hours", "過去 24 時間"],
  168: ["最近 7 天", "Last 7 days", "過去 7 日間"],
  refresh: ["刷新指标", "Refresh", "指標を更新"],
  evaluate: ["立即评估告警", "Evaluate alerts", "今すぐ評価"],
  operational: ["运行正常", "Operational", "正常稼働"],
  degraded: ["服务降级", "Degraded", "性能低下"],
  outage: ["服务中断", "Outage", "停止中"],
  paused: ["已暂停", "Paused", "一時停止"],
  unconfigured: ["未配置", "Not configured", "未設定"],
  unknown: ["未知", "Unknown", "不明"],
  unavailable: ["监控未就绪", "Monitoring unavailable", "監視未準備"],
  samples: ["样本数", "Samples", "サンプル数"],
  none: ["无样本", "No samples", "データなし"],
  d1_storage: ["D1 数据库", "D1 database", "D1 データベース"],
  r2_storage: ["R2 存储", "R2 storage", "R2 ストレージ"],
  finance_ai: ["财务 AI 门禁", "Finance AI gate", "財務 AI 制御"],
  api: ["API 可用率", "API availability", "API 可用率"],
  sync: ["财务同步成功率", "Sync success", "財務同期成功率"],
  queue: ["待核实 / 已确认", "Pending / confirmed", "要確認 / 確認済み"],
  active: ["未恢复告警", "Unresolved", "未復旧"],
  trace: ["财务记账与云同步分段追踪", "Ledger and cloud sync stages", "記帳とクラウド同期の段階別指標"],
  stage: ["同步阶段", "Stage", "同期ステップ"],
  notification_capture: ["通知捕获", "Notification capture", "通知取得"],
  currency_resolve: ["币种决策", "Currency selection", "通貨判定"],
  accessibility_scan: ["无障碍/OCR 识别", "Accessibility / OCR", "ユーザー補助 / OCR"],
  local_persist: ["本机持久化", "Local persistence", "端末に保存"],
  cloud_upload: ["云端上传", "Cloud upload", "アップロード"],
  cloud_receipt: ["云端回执", "Cloud receipt", "クラウド応答"],
  cross_client_sync: ["跨端同步收敛", "Cross-device sync", "端末間の同期完了"],
  errors: ["异常数", "Errors", "エラー数"],
  error_rate_pct: ["异常率", "Error rate", "エラー率"],
  avg_latency_ms: ["平均延迟", "Mean latency", "平均遅延"],
  max_latency_ms: ["最大延迟", "Max latency", "最大遅延"],
  alerts: ["告警事件", "Alert incidents", "アラート履歴"],
  loaded: ["已载入", "Loaded", "読込済み"],
  legend: ["平均 / 最大延迟", "Mean / max latency", "平均 / 最大遅延"],
  current: ["当前全部未恢复", "All unresolved", "未復旧すべて"],
  all: ["全部状态", "All states", "全状態"],
  categories: ["全部类别", "All categories", "全カテゴリ"],
  levels: ["全部级别", "All severities", "全重要度"],
  web_api: ["核心 API", "Core API", "コア API"],
  finance_sync: ["财务同步", "Finance sync", "財務同期"],
  auth_sso: ["登录与单点认证", "Login and SSO", "ログインと SSO"],
  file_transfer: ["文件中转", "File transfer", "ファイル転送"],
  frontend_runtime: ["前端运行时", "Web runtime", "ウェブ実行環境"],
  android_client: ["安卓客户端", "Android", "Android"],
  cost_control: ["成本与预算", "Cost and budget", "費用と予算"],
  severity: ["严重程度", "Severity", "重要度"],
  warn: ["警告", "Warning", "警告"],
  error: ["错误", "Error", "エラー"],
  critical: ["严重", "Critical", "重大"],
  alert: ["告警名称", "Alert", "アラート名"],
  state: ["状态", "State", "状態"],
  open: ["告警中", "Firing", "発生中"],
  acknowledged: ["已确认", "Acknowledged", "確認済み"],
  muted: ["静默中", "Muted", "ミュート中"],
  resolved: ["已恢复", "Resolved", "復旧済み"],
  check: ["最近观测仍达阈值，需复核", "Last value still at threshold or above. Review required.", "直近の値がしきい値以上、要確認"],
  value: ["最近观测值", "Last value", "直近の観測値"],
  threshold: ["阈值", "Threshold", "しきい値"],
  count: ["触发次数", "Triggers", "発生回数"],
  last: ["最近触发", "Last triggered", "最終発生"],
  details: ["详情", "Details", "詳細"],
  close: ["收起", "Close", "閉じる"],
  rule: ["规则", "Rule", "ルール"],
  first: ["首次触发", "First triggered", "初回発生"],
  until: ["静默截止", "Muted until", "ミュート期限"],
  opening: ["首次记录", "Opening record", "初回記録"],
  minutes: ["分钟", "min", "分"],
  acknowledge: ["确认已知", "Acknowledge", "確認する"],
  mute: ["静默 60 分钟", "Mute for 60 min", "60 分間ミュート"],
  resolve: ["标记恢复", "Mark resolved", "復旧として記録"],
  caution: ["手动标记仅更新记录，故障仍可能存在。继续吗？", "This updates the record only. The fault may persist. Continue?", "記録のみ更新します。障害が続いている可能性があります。続行しますか？"],
  empty: ["暂无告警记录", "No alerts recorded", "アラートなし"],
  noMatch: ["没有符合筛选条件的告警", "No matching alerts", "該当するアラートなし"],
  domains: ["服务域健康度", "Service health by domain", "サービス別の状態"],
  domain: ["服务域", "Domain", "サービス"],
  events: ["最近脱敏异常", "Recent redacted errors", "最近の匿名化エラー"],
  noEvents: ["暂无异常记录", "No errors recorded", "エラー記録なし"],
  time: ["时间", "Time", "時刻"],
  platform: ["平台", "Platform", "環境"],
  code: ["错误码", "Error code", "エラーコード"],
  route: ["路由", "Route", "ルート"],
  summary: ["摘要", "Summary", "概要"],
  retention: ["日志保留", "Retention", "ログ保存"],
  raw: ["异常记录", "Events", "イベント"],
  buckets: ["分钟桶", "Minute buckets", "分単位の集計"],
  days: ["天", "days", "日"],
  cleaned: ["上次清理", "Last cleanup", "前回の削除"],
  cleanup: ["清理过期日志", "Delete expired logs", "期限切れログを削除"],
  confirm: ["确认清理过期异常、指标桶及已恢复告警？此操作不可撤销。", "Delete expired events, buckets and resolved alerts? This cannot be undone.", "保存期限を過ぎたイベント、集計と復旧済みの記録を削除しますか？元に戻せません。"],
  loading: ["正在读取指标…", "Loading metrics…", "指標を読み込み中…"],
  saving: ["正在提交…", "Submitting…", "送信中…"],
  updated: ["告警状态已更新", "Alert updated", "更新しました"],
  failed: ["请求失败，请重试", "Request failed. Retry.", "リクエスト失敗、再試行してください"],
  evaluated: ["评估完成（新增 / 更新 / 恢复）", "Evaluated (new / updated / resolved)", "評価完了（新規 / 更新 / 復旧）"],
  deleted: ["清理完成（异常 / 分钟桶 / 告警）", "Deleted (events / buckets / alerts)", "削除完了（イベント / 集計 / アラート）"],
};

function t(key) {
  return Object.hasOwn(diagnosticCopy,key) ? translate(diagnosticCopy,key) : esc(key);
}

function badge(key) {
  const tone = { operational: "success", resolved: "success", acknowledged: "info", paused: "info",
    warn: "warning", degraded: "warning", muted: "warning", critical: "error", error: "error",
    open: "error", outage: "error" };
  return `<span class="status-badge" data-tone="${esc(tone[key] || "neutral")}">${t(key || "unknown")}</span>`;
}

const num = (v, suffix = "") => Number.isFinite(v) ? v + suffix : "—";
const date = v => esc(formatLocalDateTime(v, "—"));
const cell = (key, html) => `<td data-label="${t(key)}">${html}</td>`;
const head = keys => `<thead><tr>${keys.map(k => `<th scope="col">${t(k)}</th>`).join("")}</tr></thead>`;
const above = inc => inc.status === "resolved" && Number.isFinite(inc.observed_value)
  && Number.isFinite(inc.threshold_num) && inc.observed_value >= inc.threshold_num;

function overview(data) {
  const { probes = {}, samples_1h = {}, slos_1h = {}, finance_hint_queue: queue = {}, incidents = [] } = data;
  const kpi = (key, value, scope = "") => `<div class="admin-kpi-cell"><dt>${t(key)}</dt><dd>${value}</dd><dd class="admin-kpi-scope">${scope}</dd></div>`;
  const probe = key => kpi(key, badge(probes[key]?.status), probes[key]?.status === "unconfigured" ? "—" : num(probes[key]?.latency_ms, " ms"));
  const rate = (key, pct, samples) => kpi(key, samples === 0 ? t("none") : samples > 0 ? num(pct, "%") : "—", t(1));
  const active = incidents.filter(i => i.status !== "resolved");
  return [
    probe("d1_storage"), probe("r2_storage"), kpi("finance_ai", badge(probes.finance_ai?.status)),
    rate("api", slos_1h.api_availability_pct, samples_1h.web_api),
    rate("sync", slos_1h.finance_sync_success_pct, samples_1h.finance_sync),
    kpi("queue", num(queue.pending) + " / " + num(queue.confirmed)),
    kpi("active", data.observability_ready ? active.length : "—",
      data.observability_ready ? `${t("muted")} ${active.filter(i => i.status === "muted").length}` : ""),
  ].join("");
}

const columns = ["stage", "samples", "errors", "error_rate_pct", "avg_latency_ms", "max_latency_ms"];

function stageTable(stages, sort, direction) {
  const peak = Math.max(1, ...stages.filter(s => s.samples).map(s => s.max_latency_ms));
  const rows = stages.map((s, index) => ({ ...s, index }));
  if (sort !== "stage") rows.sort((a, b) =>
    Number(!a.samples) - Number(!b.samples) || direction * (a[sort] - b[sort]));
  return `<thead><tr>${columns.map(k => `<th scope="col" ${k === sort ? `aria-sort="${direction === 1 ? "ascending" : "descending"}"` : ""}>
    <button class="button-ghost" type="button" data-sort="${k}">${t(k)} <span aria-hidden="true">${sort === k ? (direction === 1 ? "↑" : "↓") : "↕"}</span></button></th>`).join("")}</tr></thead>
    <tbody>${rows.map(s => `<tr class="${s.samples ? s.errors ? "has-errors" : "" : "no-data"}">
      <th scope="row">${s.index + 1}. ${t(s.stage)}</th>
      ${cell("samples", s.samples ? num(s.samples) : "0 · " + t("none"))}
      ${cell("errors", num(s.errors))}
      ${cell("error_rate_pct", s.samples ? num(s.error_rate_pct, "%") : "—")}
      ${cell("avg_latency_ms", s.samples ? num(s.avg_latency_ms, " ms") : "—")}
      ${cell("max_latency_ms", s.samples ? `<span class="t31-latency">
        <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
          <rect width="${100 * s.max_latency_ms / peak}" height="8" rx="1"/>
          <rect width="${100 * s.avg_latency_ms / peak}" height="8" rx="1"/>
        </svg>${num(s.max_latency_ms, " ms")}</span>` : "—")}
    </tr>`).join("")}</tbody>`;
}

function details(inc, rule) {
  const field = (key, value) => `<div><dt>${t(key)}</dt><dd>${value}</dd></div>`;
  return `<tr id="t31Details"><td colspan="8"><section aria-label="${t("details")}">
    <p><b>${t("opening")}</b>　${esc(inc.summary || inc.title)}</p>
    <dl>
      ${field("rule", `<code>${esc(inc.rule_key)}</code>`)}
      ${field("state", `${t(inc.status)} <code>${esc(inc.status)}</code>`)}
      ${field("range", num(rule?.window_minutes, " " + t("minutes")))}
      ${field("first", date(inc.opened_at))}
      ${field("last", date(inc.last_triggered_at))}
      ${inc.acknowledged_at ? field("acknowledged", date(inc.acknowledged_at)) : ""}
      ${inc.status === "muted" ? field("until", date(inc.cooldown_until)) : ""}
      ${inc.resolved_at ? field("resolved", date(inc.resolved_at)) : ""}
    </dl>
    ${inc.status === "resolved" ? "" : `<div class="t31-actions">${["acknowledge", "mute", "resolve"].map(key =>
      `<button type="button" data-t31-action="${key}" data-t31-inc="${esc(inc.id)}">${t(key)}</button>`).join("")}</div>`}
  </section></td></tr>`;
}

function incidentRow(inc, rule, index, expanded) {
  const unit = rule?.metric?.endsWith("_pct") ? "%" : "";
  return `<tr data-incident="${index}" data-t31-status="${esc(inc.status)}" aria-expanded="${expanded}">
    ${cell("severity", badge(inc.severity))}
    <th scope="row">${esc(inc.title)}${above(inc) ? `<strong>${t("check")}</strong>` : ""}</th>
    ${cell("state", badge(inc.status))}
    ${cell("value", num(inc.observed_value, unit))}
    ${cell("threshold", "≥ " + num(inc.threshold_num, unit))}
    ${cell("count", num(inc.trigger_count))}
    ${cell("last", date(inc.last_triggered_at))}
    <td><button class="button-ghost" type="button" aria-expanded="${expanded}" aria-label="${t(expanded ? "close" : "details")} · ${esc(inc.title)}"
      ${expanded ? 'aria-controls="t31Details"' : ""}>${t(expanded ? "close" : "details")}</button></td>
  </tr>${expanded ? details(inc, rule) : ""}`;
}

function diagnostics(data) {
  const { domains = [], recent_errors = [], retention: r = {} } = data;
  return `<h3>${t("domains")} <small>${t(data.window_hours)}</small></h3>
    ${domains.length ? `<table>${head(["domain", "state", "samples", "errors", "error_rate_pct", "avg_latency_ms"])}
    <tbody>${domains.map(d => `<tr><th scope="row">${t(d.domain)}</th>
      ${cell("state", d.samples ? badge(d.status) : t("none"))}
      ${cell("samples", num(d.samples))}${cell("errors", num(d.errors))}
      ${cell("error_rate_pct", d.samples ? num(d.error_rate_pct, "%") : "—")}
      ${cell("avg_latency_ms", d.samples ? num(d.avg_latency_ms, " ms") : "—")}</tr>`).join("")}</tbody></table>` : t("none")}
    <h3>${t("events")}</h3>
    ${recent_errors.length ? `<table class="t31-events">${head(["time", "domain", "platform", "code", "route", "summary"])}
    <tbody>${recent_errors.map(ev => `<tr><th scope="row">${date(ev.created_at)}</th>
      ${cell("domain", t(ev.domain) + " / " + t(ev.stage))}
      ${cell("platform", esc(ev.platform))}${cell("code", esc(ev.error_code))}
      ${cell("route", esc(ev.route_key || "—"))}${cell("summary", esc(ev.summary))}</tr>`).join("")}</tbody></table>` : t("noEvents")}
    <h3>${t("retention")}</h3>
    <div class="t31-maintenance">
      <span>${t("raw")}　${num(r.event_rows)} (${num(r.events_days)} ${t("days")})</span>
      <span>${t("buckets")}　${num(r.bucket_rows)} (${num(r.buckets_days)} ${t("days")})</span>
      <span>${t("cleaned")}　${date(r.last_cleanup_at)}</span>
      <button type="button" id="t31CleanupBtn">${t("cleanup")}</button>
    </div>`;
}

function select(id, label, keys, selected) {
  return `<select id="${id}" aria-label="${t(label)}" data-ds-select="native">${keys.map(key =>
    `<option value="${esc(key)}" ${key === selected ? "selected" : ""}>${t(key)}</option>`).join("")}</select>`;
}

export function createAdminObservabilityController({ root, apiGet, apiPost, getOwner, onNotify = () => {} }) {
  const find = selector => root.querySelector(selector);
  let hours = 24, sort = "stage", direction = 1, selected = null, busy = false;
  let incidents = [], rules = new Map(), stages = [];
  const filters = { state: "all", domain: "categories", severity: "levels" };

  function renderAlerts() {
    const visible = incidents.filter(i =>
      (filters.state === "all" || filters.state === i.status || (filters.state === "current" && i.status !== "resolved")) &&
      (filters.domain === "categories" || filters.domain === rules.get(i.rule_key)?.domain) &&
      (filters.severity === "levels" || filters.severity === i.severity));
    find("#t31Count").textContent = `${visible.length} / ${t("loaded")} ${incidents.length}`;
    find("#t31Alerts").innerHTML = visible.length ? `<table>
      ${head(["severity", "alert", "state", "value", "threshold", "count", "last", "details"])}
      <tbody>${visible.map(i => incidentRow(i, rules.get(i.rule_key), incidents.indexOf(i), selected === i.id)).join("")}</tbody>
    </table>` : t(incidents.length ? "noMatch" : "empty");
  }

  // Relabel only the visible view for the same signed-in administrator.
  // Filters, the selected incident and the sort order stay in this controller.
  let overviewData, overviewOwner;
  root.ownerDocument?.addEventListener("aeris-language-change", () => {
    if (!busy && overviewOwner && overviewOwner === getOwner() && root.getClientRects().length && find('#t31WindowSelect')) {
      render(overviewData);
    }
  });

  function render(data) {
    stages = data.finance_stages || [];
    rules = new Map((data.rules || []).map(r => [r.rule_key, r]));
    incidents = data.incidents || []; // The server orders unresolved incidents first, then most recent.
    if (!incidents.some(i => i.id === selected)) selected = null;
    const domains = [...new Set(Array.from(rules.values(), r => r.domain))];
    if (!domains.includes(filters.domain)) filters.domain = "categories";
    const status = !data.observability_ready ? "unavailable" : data.overall_status;
    const review = incidents.filter(above).length;
    root.innerHTML = `
      <div class="t31-toolbar">
        <div><h2>${t("title")}</h2> ${badge(status)}
          <small>${t("refreshed")}　${date(data.probes?.checked_at)}</small></div>
        ${select("t31WindowSelect", "range", [1, 24, 168], hours)}
        <button type="button" id="t31RefreshBtn">${t("refresh")}</button>
        <button type="button" id="t31EvaluateBtn">${t("evaluate")}</button>
      </div>
      <p role="status"></p>
      ${review ? `<p class="t31-review">${t("check")} (${review})</p>` : ""}
      <dl class="admin-kpi-strip">${overview(data)}</dl>
      <h3>${t("trace")} <small>${t(hours)}</small><small class="t31-key">${t("legend")}</small></h3>
      <table id="t31Stages">${stageTable(stages, sort, direction)}</table>
      <div class="t31-filters">
        <h3>${t("alerts")} <small id="t31Count" role="status"></small></h3>
        ${select("t31State", "state", ["all", "current", "open", "acknowledged", "muted", "resolved"], filters.state)}
        ${select("t31Domain", "domain", ["categories", ...domains], filters.domain)}
        ${select("t31Severity", "severity", ["levels", "critical", "error", "warn"], filters.severity)}
      </div>
      <div id="t31Alerts"></div>
      <div class="t31-diagnostics">${diagnostics(data)}</div>`;
    renderAlerts();
  }

  async function request(operation) {
    if (busy) return;
    busy = true;
    root.setAttribute("aria-busy", "true");
    const focus = root.contains(document.activeElement) ? document.activeElement : null;
    const previousTop = focus?.closest("#t31Details")?.previousElementSibling.getBoundingClientRect().top;
    const status = find("p[role=status]");
    if (status) status.textContent = t(operation ? "saving" : "loading");
    else root.innerHTML = `<p role="status">${t("loading")}</p>`;
    const controls = [...root.querySelectorAll("button,select")];
    controls.forEach(el => { el.disabled = true; });
    try {
      if (operation) {
        try {
          onNotify(await operation());
        } catch (error) {
          onNotify(error.message || t("failed"), true);
          if (status) status.textContent = error.message || t("failed");
          return;
        }
      }
      const owner = getOwner?.();
      const data = await apiGet(`/api/admin/observability/overview?hours=${hours}`);
      if (owner !== getOwner?.()) return;
      overviewData = data;
      overviewOwner = owner;
      render(data);
      if (focus && document.activeElement === document.body) {
        const target = focus.id ? find("#" + focus.id) : find("[data-incident][aria-expanded=true] button");
        target?.focus({ preventScroll: true });
        if (target?.closest("tr") && previousTop != null) {
          window.scrollBy({ top: target.closest("tr").getBoundingClientRect().top - previousTop, behavior: "instant" });
        }
      }
    } catch (error) {
      overviewData = overviewOwner = null;
      selected = null;
      root.innerHTML = `<p role="alert">${esc(error.message || t("failed"))}</p>
        <button type="button" id="t31RefreshBtn">${t("refresh")}</button>`;
    } finally {
      busy = false;
      controls.forEach(el => { el.disabled = false; });
      root.setAttribute("aria-busy", "false");
    }
  }

  root.addEventListener("change", ({ target }) => {
    if (busy) return;
    if (target.id === "t31WindowSelect") {
      hours = Number(target.value);
      return void request();
    }
    const key = { t31State: "state", t31Domain: "domain", t31Severity: "severity" }[target.id];
    if (key) {
      filters[key] = target.value;
      selected = null;
      renderAlerts();
    }
  });

  function toggle(row) {
    const index = Number(row.dataset.incident);
    selected = selected === incidents[index].id ? null : incidents[index].id;
    renderAlerts();
    find(`[data-incident="${index}"] button`).focus({ preventScroll: true });
  }

  root.addEventListener("keydown", event => {
    if (event.key === "Escape" && !busy && event.target.closest("#t31Alerts")) {
      const row = find("[data-incident][aria-expanded=true]");
      if (row) toggle(row);
    }
  });

  root.addEventListener("click", event => {
    if (busy) return;
    const row = event.target.closest("[data-incident]");
    if (row) return toggle(row);
    const button = event.target.closest("button");
    if (!button) return;
    const { sort: key, t31Action: action, t31Inc } = button.dataset;
    if (key) {
      direction = key === "stage" ? 1 : key === sort ? -direction : -1;
      sort = key;
      find("#t31Stages").innerHTML = stageTable(stages, sort, direction);
      find(`[data-sort="${sort}"]`).focus({ preventScroll: true });
    } else if (button.id === "t31RefreshBtn") {
      void request();
    } else if (button.id === "t31EvaluateBtn") {
      void request(async () => {
        const { evaluation: ev } = await apiPost("/api/admin/observability/alerts/evaluate", {});
        return `${t("evaluated")} ${ev.opened.length} / ${ev.updated.length} / ${ev.resolved.length}`;
      });
    } else if (button.id === "t31CleanupBtn" && window.confirm(t("confirm"))) {
      void request(async () => {
        const { cleanup: c } = await apiPost("/api/admin/observability/retention/cleanup", {});
        return `${t("deleted")} ${c.events_deleted} / ${c.buckets_deleted} / ${c.incidents_deleted}`;
      });
    } else if (action && (action !== "resolve" || window.confirm(t("caution")))) {
      void request(async () => {
        await apiPost("/api/admin/observability/alerts/action", { incident_id: t31Inc, action, mute_minutes: 60 });
        filters.state = "all";
        return t("updated");
      });
    }
  });
  return Object.freeze({ load: () => request() });
}
