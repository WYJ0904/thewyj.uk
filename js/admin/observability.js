import { escapeHtml, formatLocalDateTime } from "../core/ui.js?release=20261212-aeris-temporary-chat38-r2";

const STAGE_LABELS = Object.freeze({
  notification_capture: "1. 通知捕获",
  currency_resolve: "2. 币种决策",
  accessibility_scan: "3. 无障碍/OCR 识别",
  local_persist: "4. 本机持久化",
  cloud_upload: "5. 云端上传",
  cloud_receipt: "6. 云端回执",
  cross_client_sync: "7. 跨端同步收敛",
});

function toneForStatus(status) {
  if (status === "operational" || status === "resolved") return "success";
  if (status === "paused" || status === "acknowledged") return "info";
  if (status === "degraded" || status === "warn" || status === "muted") return "warning";
  if (status === "outage" || status === "error" || status === "critical" || status === "open") return "danger";
  return "neutral";
}

function pillHtml(text, tone = "neutral") {
  return `<span class="status-badge" data-tone="${escapeHtml(tone)}">${escapeHtml(text)}</span>`;
}

export function createAdminObservabilityController({
  root,
  apiGet,
  apiPost,
  onNotify = () => {},
} = {}) {
  let loading = false;
  let windowHours = 24;

  async function load() {
    if (!root || loading) return;
    loading = true;
    root.setAttribute("aria-busy", "true");
    try {
      const data = await apiGet(`/api/admin/observability/overview?hours=${windowHours}`);
      render(data);
    } catch (error) {
      root.innerHTML = `<p class="error">${escapeHtml(error?.message || "加载可观测诊断数据失败")}</p>`;
    } finally {
      loading = false;
      root.setAttribute("aria-busy", "false");
    }
  }

  async function triggerEvaluate() {
    try {
      const res = await apiPost("/api/admin/observability/alerts/evaluate", {});
      const ev = res?.evaluation || {};
      onNotify(`告警评估完成：新增 ${ev.opened?.length || 0}，更新 ${ev.updated?.length || 0}，恢复 ${ev.resolved?.length || 0}`);
      await load();
    } catch (error) {
      onNotify(error?.message || "告警评估失败", true);
    }
  }

  async function triggerCleanup() {
    try {
      const res = await apiPost("/api/admin/observability/retention/cleanup", {});
      const c = res?.cleanup || {};
      onNotify(`清理完成：事件 ${c.events_deleted || 0} 条，指标桶 ${c.buckets_deleted || 0} 条`);
      await load();
    } catch (error) {
      onNotify(error?.message || "清理执行失败", true);
    }
  }

  async function handleIncidentAction(incidentId, action) {
    try {
      await apiPost("/api/admin/observability/alerts/action", {
        incident_id: incidentId,
        action,
        mute_minutes: 60,
      });
      onNotify("告警状态已更新");
      await load();
    } catch (error) {
      onNotify(error?.message || "操作告警失败", true);
    }
  }

  function render(data) {
    const probes = data.probes || {};
    const slos = data.slos_1h || {};
    const stages = Array.isArray(data.finance_stages) ? data.finance_stages : [];
    const queue = data.finance_hint_queue || {};
    const domains = Array.isArray(data.domains) ? data.domains : [];
    const incidents = Array.isArray(data.incidents) ? data.incidents : [];
    const events = Array.isArray(data.recent_errors) ? data.recent_errors : [];
    const retention = data.retention || {};

    root.innerHTML = `
      <div class="feature-console-header">
        <div>
          <h2>全链路可观测性与告警诊断</h2>
          <p class="feature-priority-note">严格脱敏口径：仅统计错误码、阶段延迟与匿名计数，绝不保存通知正文、卡号、金额、Cookie 或截图。</p>
        </div>
        <div class="action-row feature-console-toolbar">
          <label>统计窗口
            <select id="t31WindowSelect">
              <option value="1" ${windowHours === 1 ? "selected" : ""}>最近 1 小时</option>
              <option value="24" ${windowHours === 24 ? "selected" : ""}>最近 24 小时</option>
              <option value="168" ${windowHours === 168 ? "selected" : ""}>最近 7 天</option>
            </select>
          </label>
          <button class="button-secondary" id="t31RefreshBtn" type="button">刷新指标</button>
          <button class="button-secondary" id="t31EvaluateBtn" type="button">立即评估告警</button>
          <button class="button-ghost" id="t31CleanupBtn" type="button">清理过期日志</button>
        </div>
      </div>

      <dl class="admin-kpis tabular-nums">
        <div><dt>D1 数据库探针</dt><dd>${pillHtml(probes.d1_storage?.status || "unknown", toneForStatus(probes.d1_storage?.status))} <small>${escapeHtml(String(probes.d1_storage?.latency_ms ?? 0))} ms</small></dd></div>
        <div><dt>R2 存储探针</dt><dd>${pillHtml(probes.r2_storage?.status || "unknown", toneForStatus(probes.r2_storage?.status))} <small>${escapeHtml(String(probes.r2_storage?.latency_ms ?? 0))} ms</small></dd></div>
        <div><dt>财务 AI 门禁</dt><dd>${pillHtml(probes.finance_ai?.status || "paused", toneForStatus(probes.finance_ai?.status))}</dd></div>
        <div><dt>1h API 可用率</dt><dd>${escapeHtml(String(slos.api_availability_pct ?? 100))}%</dd></div>
        <div><dt>1h 财务同步成功率</dt><dd>${escapeHtml(String(slos.finance_sync_success_pct ?? 100))}%</dd></div>
        <div><dt>云端待核实/已确认队列</dt><dd>${escapeHtml(String(queue.pending || 0))} / ${escapeHtml(String(queue.confirmed || 0))}</dd></div>
      </dl>

      <div class="admin-user-list">
        <article class="admin-card">
          <h3>财务记账与云同步分段追踪 (${escapeHtml(String(windowHours))}h)</h3>
          <div class="admin-table-wrap">
            <table class="admin-table tabular-nums">
              <thead><tr><th>同步阶段</th><th>样本数</th><th>异常数</th><th>异常率</th><th>平均延迟</th><th>最大延迟</th></tr></thead>
              <tbody>
                ${stages.map((s) => `
                  <tr>
                    <td>${escapeHtml(STAGE_LABELS[s.stage] || s.stage)}</td>
                    <td>${escapeHtml(String(s.samples || 0))}</td>
                    <td>${escapeHtml(String(s.errors || 0))}</td>
                    <td>${escapeHtml(String(s.error_rate_pct || 0))}%</td>
                    <td>${escapeHtml(String(s.avg_latency_ms || 0))} ms</td>
                    <td>${escapeHtml(String(s.max_latency_ms || 0))} ms</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </article>

        <article class="admin-card">
          <h3>告警事件与恢复状态</h3>
          ${incidents.length
            ? `<div class="admin-user-list">${incidents.map((inc) => `
                <div class="admin-card">
                  <div class="download-card-head">
                    <strong>${escapeHtml(inc.title)}</strong>
                    ${pillHtml(inc.status, toneForStatus(inc.status))}
                  </div>
                  <p class="meta-line">${escapeHtml(inc.summary || "")}</p>
                  <p class="meta-line tabular-nums">规则：<code>${escapeHtml(inc.rule_key)}</code> · 触发 ${escapeHtml(String(inc.trigger_count || 1))} 次 · 最近 ${escapeHtml(formatLocalDateTime(inc.last_triggered_at) || inc.last_triggered_at)}</p>
                  ${inc.status !== "resolved" ? `
                    <div class="action-row">
                      <button class="button-ghost" type="button" data-t31-action="acknowledge" data-t31-inc="${escapeHtml(inc.id)}">确认已知</button>
                      <button class="button-ghost" type="button" data-t31-action="mute" data-t31-inc="${escapeHtml(inc.id)}">静默 60m</button>
                      <button class="button-secondary" type="button" data-t31-action="resolve" data-t31-inc="${escapeHtml(inc.id)}">标记恢复</button>
                    </div>` : ""}
                </div>
              `).join("")}</div>`
            : `<p class="meta-line">暂无告警记录。</p>`}
        </article>

        <article class="admin-card">
          <h3>各域健康度 (${escapeHtml(String(windowHours))}h) &amp; 保留策略</h3>
          <p class="meta-line tabular-nums">日志保留：原始异常 ${escapeHtml(String(retention.events_days || 14))} 天（当前 ${escapeHtml(String(retention.event_rows || 0))} 条），分钟桶 ${escapeHtml(String(retention.buckets_days || 30))} 天（当前 ${escapeHtml(String(retention.bucket_rows || 0))} 条）。上次清理：${escapeHtml(retention.last_cleanup_at ? formatLocalDateTime(retention.last_cleanup_at) : "尚未执行")}</p>
          ${domains.length
            ? `<div class="admin-table-wrap"><table class="admin-table tabular-nums">
                <thead><tr><th>域</th><th>状态</th><th>请求/样本</th><th>异常</th><th>异常率</th><th>平均延迟</th></tr></thead>
                <tbody>${domains.map((d) => `
                  <tr>
                    <td><code>${escapeHtml(d.domain)}</code></td>
                    <td>${pillHtml(d.status, toneForStatus(d.status))}</td>
                    <td>${escapeHtml(String(d.samples))}</td>
                    <td>${escapeHtml(String(d.errors))}</td>
                    <td>${escapeHtml(String(d.error_rate_pct))}%</td>
                    <td>${escapeHtml(String(d.avg_latency_ms))} ms</td>
                  </tr>
                `).join("")}</tbody>
              </table></div>`
            : `<p class="meta-line">选定窗口内暂无域指标样本。</p>`}
        </article>

        <article class="admin-card">
          <h3>最近脱敏异常事件</h3>
          ${events.length
            ? `<div class="admin-table-wrap"><table class="admin-table tabular-nums">
                <thead><tr><th>时间</th><th>域 / 阶段</th><th>平台</th><th>错误码</th><th>路由</th><th>摘要</th></tr></thead>
                <tbody>${events.map((ev) => `
                  <tr>
                    <td>${escapeHtml(formatLocalDateTime(ev.created_at) || ev.created_at)}</td>
                    <td><code>${escapeHtml(ev.domain)}</code> / <code>${escapeHtml(ev.stage)}</code></td>
                    <td>${escapeHtml(ev.platform)}</td>
                    <td>${pillHtml(ev.error_code, toneForStatus(ev.severity))}</td>
                    <td><code>${escapeHtml(ev.route_key || "-")}</code></td>
                    <td>${escapeHtml(ev.summary || "")}</td>
                  </tr>
                `).join("")}</tbody>
              </table></div>`
            : `<p class="meta-line">最近没有异常事件记录。</p>`}
        </article>
      </div>
    `;

    root.querySelector("#t31WindowSelect")?.addEventListener("change", (ev) => {
      windowHours = Number(ev.target?.value || 24) || 24;
      void load();
    });
    root.querySelector("#t31RefreshBtn")?.addEventListener("click", () => void load());
    root.querySelector("#t31EvaluateBtn")?.addEventListener("click", () => void triggerEvaluate());
    root.querySelector("#t31CleanupBtn")?.addEventListener("click", () => void triggerCleanup());
    root.querySelectorAll("[data-t31-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        void handleIncidentAction(btn.dataset.t31Inc, btn.dataset.t31Action);
      });
    });
  }

  return Object.freeze({ load });
}
