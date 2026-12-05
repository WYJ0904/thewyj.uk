import { escapeHtml, formatLocalDateTime } from "../core/ui.js?release=20261205-aeris-ds-erasure-v4";

function formatUsd(value, fallback = "未知") {
  if (value === null || value === undefined || value === "") return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return `$${num.toFixed(num > 0 && num < 0.01 ? 6 : 4)}`;
}

function formatBytes(bytes) {
  const value = Math.max(0, Number(bytes || 0));
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 ** 3) return `${(value / (1024 * 1024)).toFixed(2)} MB`;
  return `${(value / (1024 ** 3)).toFixed(3)} GB`;
}

function pillHtml(text, tone = "neutral") {
  return `<span class="status-badge" data-tone="${escapeHtml(tone)}">${escapeHtml(text)}</span>`;
}

function budgetTone(status) {
  if (status === "healthy") return "success";
  if (status === "warning") return "warning";
  if (status === "exceeded") return "danger";
  return "neutral";
}

function budgetStatusLabel(status) {
  return ({
    unconfigured: "未设强制上限",
    healthy: "预算内",
    warning: "接近预警线",
    exceeded: "已超预算阈值",
  })[status] || status || "未配置";
}

export function createAdminCostController({
  root,
  apiGet,
  apiPost,
  onNotify = () => {},
} = {}) {
  let loading = false;
  let days = 30;

  async function load() {
    if (!root || loading) return;
    loading = true;
    root.setAttribute("aria-busy", "true");
    try {
      const data = await apiGet(`/api/admin/cost/overview?days=${days}`);
      render(data);
    } catch (error) {
      root.innerHTML = `<p class="error">${escapeHtml(error?.message || "加载成本与预算概览失败")}</p>`;
    } finally {
      loading = false;
      root.setAttribute("aria-busy", "false");
    }
  }

  async function saveBudgetForm(form) {
    const budgetKey = String(form?.dataset.budgetKey || "");
    if (!budgetKey) return;
    const rawLimit = String(form.elements.monthly_limit_usd?.value || "").trim();
    const payload = {
      budget_key: budgetKey,
      monthly_limit_usd: rawLimit === "" ? null : Number(rawLimit),
      warn_pct: Number(form.elements.warn_pct?.value || 80),
      critical_pct: Number(form.elements.critical_pct?.value || 100),
      overage_policy: String(form.elements.overage_policy?.value || "alert_only"),
      enabled: Boolean(form.elements.enabled?.checked),
      notes: String(form.elements.notes?.value || "").trim(),
    };
    const submitBtn = form.querySelector("button[type='submit']");
    if (submitBtn) submitBtn.disabled = true;
    try {
      await apiPost("/api/admin/cost/budget", payload);
      onNotify("预算配置已更新并写入审计日志");
      await load();
    } catch (error) {
      onNotify(error?.message || "保存预算配置失败", true);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  function render(data) {
    const m = data.metrics || {};
    const ai = m.ai || {};
    const r2 = m.r2 || {};
    const d1 = m.d1 || {};
    const tts = m.tts || {};
    const email = m.email || {};
    const series = Array.isArray(m.daily_series) ? [...m.daily_series].reverse() : [];
    const maxAiCalls = Math.max(1, ...series.map((d) => Number(d.ai_calls || 0)));
    const budgets = Array.isArray(data.budgets) ? data.budgets : [];
    const models = Array.isArray(ai.models) ? ai.models : [];
    const alerts = Array.isArray(data.alerts) ? data.alerts : [];
    const audits = Array.isArray(data.audit_logs) ? data.audit_logs : [];
    const limits = data.safety_limits || {};
    const catalogServices = data.pricing_catalog?.services || {};

    root.innerHTML = `
      <div class="feature-console-header">
        <div>
          <h2>Aeris 云资源用量、预算与成本治理</h2>
          <p class="feature-priority-note">
            ${escapeHtml(m.analytics_note || "")} · 隔离边界：仅统计 Aeris 自身资源，不混入 DS、CI 或 Google Cloud Build。
          </p>
        </div>
        <div class="action-row feature-console-toolbar">
          <label>统计周期
            <select id="t32DaysSelect">
              <option value="7" ${days === 7 ? "selected" : ""}>最近 7 天</option>
              <option value="30" ${days === 30 ? "selected" : ""}>最近 30 天</option>
              <option value="90" ${days === 90 ? "selected" : ""}>最近 90 天</option>
            </select>
          </label>
          <button class="button-secondary" id="t32RefreshBtn" type="button">刷新用量</button>
        </div>
      </div>

      ${!data.schema_ready ? '<p class="error">当前环境尚未执行 0048_task32 迁移，仅展示只读存储快照。</p>' : ""}

      <dl class="admin-kpis tabular-nums">
        <div>
          <dt>本月估算超额支出 (${escapeHtml(m.month || "-")})</dt>
          <dd>${escapeHtml(formatUsd(m.estimated_mtd_usd))} ${pillHtml(m.estimated_mtd_usd > 0 ? "估算超额" : "免费额度覆盖", m.estimated_mtd_usd > 0 ? "warning" : "success")}</dd>
          <dd class="meta-line">实际账单：未知（未接入账号账单 API）· 毛折合 ${escapeHtml(formatUsd(m.gross_equivalent_mtd_usd))}</dd>
        </div>
        <div>
          <dt>Workers AI (本月 / 今日)</dt>
          <dd>${escapeHtml(String(ai.calls_month || 0))} 次 · ${escapeHtml(String(ai.neurons_today || 0))} / ${escapeHtml(String(ai.free_daily_neurons || 10000))} Neurons</dd>
          <dd class="meta-line">本月 ${escapeHtml(String(ai.neurons_month || 0))} Neurons · ${escapeHtml(String(ai.input_tokens_month || 0))} in / ${escapeHtml(String(ai.output_tokens_month || 0))} out</dd>
        </div>
        <div>
          <dt>R2 对象存储 (${escapeHtml(r2.ops_source === "cloudflare_graphql" ? "Analytics 精确" : "库表快照")})</dt>
          <dd>${escapeHtml(formatBytes(r2.storage_bytes))} · ${escapeHtml(String(r2.object_count || 0))} 对象</dd>
          <dd class="meta-line">Class A ${escapeHtml(String(r2.class_a_ops || 0))} / Class B ${escapeHtml(String(r2.class_b_ops || 0))} · 免费 10GB/1M/10M</dd>
        </div>
        <div>
          <dt>D1 数据库</dt>
          <dd>${escapeHtml(formatBytes(d1.storage_bytes))} ${pillHtml(d1.rows_read === null ? "读写行数未知" : "已接入读取量", d1.rows_read === null ? "neutral" : "success")}</dd>
          <dd class="meta-line">${d1.rows_read === null ? "未接入 GraphQL Analytics，行读写次数标记为未知" : `读 ${d1.rows_read} 行 · 写 ${d1.rows_written} 行`}</dd>
        </div>
      </dl>

      <div class="admin-user-list">
        <article class="admin-card">
          <div class="download-card-head">
            <h3>Aeris 预算与超额处理策略</h3>
            <span class="meta-line">未设月度上限时不限制正常业务 · 默认超额策略：仅告警（alert_only）</span>
          </div>
          <div class="admin-cost-budget-grid">
            ${budgets.map((b) => `
              <form class="admin-card admin-cost-budget-card" data-budget-key="${escapeHtml(b.budget_key)}">
                <div class="download-card-head">
                  <strong>${escapeHtml(b.label)}</strong>
                  ${pillHtml(budgetStatusLabel(b.status), budgetTone(b.status))}
                </div>
                <p class="meta-line tabular-nums">
                  本月估算：${escapeHtml(formatUsd(b.estimated_usd))}
                  ${b.utilization_pct !== null ? ` · 占比 ${escapeHtml(String(b.utilization_pct))}%` : " · 未启用硬上限"}
                </p>
                <div class="admin-cost-budget-fields">
                  <label>月度上限 (USD，留空=不限)
                    <input name="monthly_limit_usd" type="number" step="0.01" min="0" max="100000" placeholder="未设置" value="${b.monthly_limit_usd === null ? "" : escapeHtml(String(b.monthly_limit_usd))}" />
                  </label>
                  <label>预警 (%)
                    <input name="warn_pct" type="number" min="1" max="100" value="${escapeHtml(String(b.warn_pct || 80))}" />
                  </label>
                  <label>超限 (%)
                    <input name="critical_pct" type="number" min="1" max="200" value="${escapeHtml(String(b.critical_pct || 100))}" />
                  </label>
                  <label>超额处理
                    <select name="overage_policy">
                      <option value="alert_only" ${b.overage_policy === "alert_only" ? "selected" : ""}>仅通知管理员 (alert_only)</option>
                      <option value="throttle_nonessential_ai" ${b.overage_policy === "throttle_nonessential_ai" ? "selected" : ""}>通知并暂停非必要 AI 调用</option>
                    </select>
                  </label>
                </div>
                <label class="admin-checkbox">
                  <input name="enabled" type="checkbox" ${b.enabled ? "checked" : ""} /> 启用该预算检查与告警
                </label>
                <label>备注
                  <input name="notes" type="text" maxlength="500" value="${escapeHtml(b.notes || "")}" />
                </label>
                <div class="action-row">
                  <button class="button-secondary" type="submit">保存策略</button>
                </div>
              </form>
            `).join("") || '<p class="meta-line">尚未加载预算项（需要 0048 迁移）。</p>'}
          </div>
        </article>

        <article class="admin-card">
          <h3>模型与附加业务用量明细 (${escapeHtml(m.month || "")})</h3>
          <p class="meta-line">Azure Speech TTS 本月合成 ${escapeHtml(String(tts.calls_month || 0))} 次（${escapeHtml(String(tts.chars_synthesized || 0))} 字符，F0 免费额度 500,000/月，超出按 $16/1M 估算 ${escapeHtml(formatUsd(tts.estimated_overage_usd))}） · 事务邮件本月成功发送 ${escapeHtml(String(email.sent_month || 0))} 封（套餐包含/未知）。</p>
          <div class="admin-table-wrap">
            <table class="admin-table tabular-nums">
              <thead><tr><th>模型</th><th>业务线</th><th>调用次数</th><th>Input Tokens</th><th>Output Tokens</th><th>Neurons</th><th>毛估算参考 (USD)</th></tr></thead>
              <tbody>
                ${models.length ? models.map((row) => `
                  <tr>
                    <td><code>${escapeHtml(row.model)}</code></td>
                    <td>${escapeHtml(row.service === "workers_ai_finance" ? "财务 AI 辅助" : "Task15 学习/评分")}</td>
                    <td>${escapeHtml(String(row.calls || 0))}</td>
                    <td>${escapeHtml(String(row.input_tokens || 0))}</td>
                    <td>${escapeHtml(String(row.output_tokens || 0))}</td>
                    <td>${escapeHtml(String(row.neurons || 0))}</td>
                    <td>${escapeHtml(formatUsd(row.estimated_gross_usd))}</td>
                  </tr>
                `).join("") : '<tr><td colspan="7">本周期暂无 Workers AI 调用记录。</td></tr>'}
              </tbody>
            </table>
          </div>
        </article>

        <article class="admin-card">
          <h3>日用量趋势（最近 ${escapeHtml(String(days))} 天）</h3>
          <div class="admin-table-wrap">
            <table class="admin-table tabular-nums">
              <thead><tr><th>日期</th><th>AI 调用量</th><th>Neurons</th><th>AI 毛估算</th><th>TTS 字符</th><th>R2 计量操作</th></tr></thead>
              <tbody>
                ${series.length ? series.slice(0, 30).map((d) => `
                  <tr>
                    <td><code>${escapeHtml(d.date)}</code></td>
                    <td>
                      <div class="admin-cost-bar-cell">
                        <span>${escapeHtml(String(d.ai_calls || 0))}</span>
                        <span class="admin-cost-bar"><i style="width:${Math.round((Number(d.ai_calls || 0) / maxAiCalls) * 100)}%"></i></span>
                      </div>
                    </td>
                    <td>${escapeHtml(String(Number(d.ai_neurons || 0).toFixed(1)))}</td>
                    <td>${escapeHtml(formatUsd(d.ai_gross_usd))}</td>
                    <td>${escapeHtml(String(d.tts_chars || 0))}</td>
                    <td>${escapeHtml(String(d.r2_ops || 0))}</td>
                  </tr>
                `).join("") : '<tr><td colspan="6">选定周期内暂无已计量的每日消耗记录。</td></tr>'}
              </tbody>
            </table>
          </div>
        </article>

        <details class="admin-card">
          <summary>既有配额保护、供应商定价口径 (${escapeHtml(data.pricing_catalog?.version || "2026-12-03")}) 与审计记录 (${escapeHtml(String(audits.length))})</summary>
          <p class="meta-line">
            既有运行限额：Workers AI ${escapeHtml(limits.workers_ai_enabled ? "启用" : "停用")} ·
            财务 AI ${escapeHtml(limits.finance_ai_enabled && !limits.finance_ai_kill_switch ? "已启用" : "已暂停")}（模型 <code>${escapeHtml(limits.finance_ai_model || "unset")}</code>） ·
            Task15 单用户日限 ${escapeHtml(String(limits.task15_ai_user_daily_limit || 120))} / 全局 ${escapeHtml(String(limits.task15_ai_global_daily_limit || 3000))} ·
            TTS 模式 <code>${escapeHtml(limits.tts_mode || "cache-only")}</code>
          </p>
          <ul class="admin-cost-catalog-list">
            ${Object.entries(catalogServices).map(([k, v]) => `
              <li><strong>${escapeHtml(v.label || k)}</strong>（生效日期 ${escapeHtml(v.effective_date || "-")}）：${escapeHtml(v.source || "")}</li>
            `).join("")}
          </ul>
          ${alerts.length ? `<h4>成本告警事件</h4><ul>${alerts.map((a) => `<li>${pillHtml(a.status, budgetTone(a.status === "resolved" ? "healthy" : "exceeded"))} ${escapeHtml(a.summary || a.title)} (${escapeHtml(formatLocalDateTime(a.last_triggered_at) || a.last_triggered_at)})</li>`).join("")}</ul>` : '<p class="meta-line">暂无触发的成本告警事件。</p>'}
          ${audits.length ? `<h4>预算变更审计</h4><ul>${audits.slice(0, 15).map((l) => `<li><code>${escapeHtml(l.target_key)}</code> · ${escapeHtml(l.actor_username)} · ${escapeHtml(formatLocalDateTime(l.created_at) || l.created_at)} · ${escapeHtml(l.note || "更新配置")}</li>`).join("")}</ul>` : ""}
        </details>
      </div>
    `;

    root.querySelector("#t32RefreshBtn")?.addEventListener("click", () => void load());
    root.querySelector("#t32DaysSelect")?.addEventListener("change", (ev) => {
      days = Number(ev.target.value || 30);
      void load();
    });
    root.querySelectorAll("form[data-budget-key]").forEach((form) => {
      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        void saveBudgetForm(form);
      });
    });
  }

  return Object.freeze({ load });
}
