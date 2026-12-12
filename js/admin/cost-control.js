const SERIES_OPTIONS = Object.freeze([
  { key: "ai_calls", label: "AI 调用", unit: "次", format: (v) => `${Math.round(v)} 次`, color: "var(--ds-info)" },
  { key: "ai_neurons", label: "Neurons", unit: "N", format: (v) => `${Math.round(v).toLocaleString()} N`, color: "var(--ds-brand)" },
  { key: "r2_ops", label: "R2 操作", unit: "次", format: (v) => `${Math.round(v).toLocaleString()} 次`, color: "var(--ds-success)" },
  { key: "tts_chars", label: "TTS 字符", unit: "字", format: (v) => `${Math.round(v).toLocaleString()} 字`, color: "var(--ds-warning)" },
  { key: "email_sent", label: "邮件投递", unit: "封", format: (v) => `${Math.round(v)} 封`, color: "var(--ds-text-secondary)" },
]);

const BUDGET_META = Object.freeze({
  aeris_total_monthly: {
    scope: "全站总览",
    desc: "汇总 Aeris Workers AI / R2 / D1 / TTS 本月估算超额开销",
  },
  aeris_ai_monthly: {
    scope: "Workers AI",
    desc: "财务 AI 与学习工具模型推理；每天前 10,000 Neurons 免费",
  },
  aeris_r2_monthly: {
    scope: "Cloudflare R2",
    desc: "wyj-cloud 对象存储容量、Class A/B 请求（免费 10 GB / 月）",
  },
  aeris_d1_monthly: {
    scope: "Cloudflare D1",
    desc: "Aeris 主库存储空间与读写行数（免费 5 GB 存储 / Paid 含额度）",
  },
});

const POLICY_LABELS = Object.freeze({
  alert_only: "仅通知管理员（Alert only）",
  throttle_non_core_ai: "仅超限后限制非核心 AI（保留基础账本/文件/登录）",
});

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtUsd(value, digits = 4) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return "$0.00";
  if (num > 0 && num < 0.0001) return `< $0.0001`;
  return `$${num.toFixed(digits)}`;
}

function fmtBytes(bytes) {
  const value = Math.max(0, Number(bytes || 0));
  if (value >= 1024 ** 3) return `${(value / 1024 ** 3).toFixed(2)} GB`;
  if (value >= 1024 ** 2) return `${(value / 1024 ** 2).toFixed(2)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${Math.round(value)} B`;
}

function fmtInt(value) {
  return Math.round(Number(value || 0)).toLocaleString("en-US");
}

function budgetSpentUsd(key, metrics) {
  if (!metrics) return 0;
  if (key === "aeris_total_monthly") return Number(metrics.estimated_mtd_usd || 0);
  if (key === "aeris_ai_monthly") return Number(metrics.ai?.estimated_overage_usd || 0);
  if (key === "aeris_r2_monthly") return Number(metrics.r2?.estimated_overage_usd || 0);
  if (key === "aeris_d1_monthly") return Number(metrics.d1?.estimated_overage_usd || 0);
  return 0;
}

function budgetStatusMeta(budget, metrics) {
  const limit = budget.monthly_limit_usd === null || budget.monthly_limit_usd === ""
    ? null
    : Number(budget.monthly_limit_usd);
  if (!budget.enabled || limit === null || !(limit > 0)) {
    return { label: "未设强制上限", tone: "neutral", ratioPct: null };
  }
  const spent = budgetSpentUsd(budget.budget_key, metrics);
  const ratioPct = (spent / limit) * 100;
  if (ratioPct >= Number(budget.critical_pct || 100)) {
    return { label: "已超预算阈值", tone: "danger", ratioPct };
  }
  if (ratioPct >= Number(budget.warn_pct || 80)) {
    return { label: "接近预警线", tone: "warn", ratioPct };
  }
  return { label: "预算内", tone: "ok", ratioPct };
}

function shortModelName(modelSlug) {
  const raw = String(modelSlug || "");
  if (!raw) return "unknown";
  const parts = raw.split("/");
  return parts[parts.length - 1] || raw;
}

function alertBadge(status) {
  const states = {
    open: ["danger", "告警中"], acknowledged: ["brand", "已确认"],
    muted: ["warn", "静默中"], resolved: ["ok", "已恢复"],
  };
  const [tone, label] = Object.hasOwn(states, status) ? states[status] : ["warn", "未知"];
  return `<span class="status-badge" data-tone="${tone}">${label}</span>`;
}

function renderProgressBar(used, limit, tone = "brand") {
  const safeLimit = Math.max(1e-9, Number(limit || 1));
  const pct = Math.max(0, Math.min(100, (Math.max(0, Number(used || 0)) / safeLimit) * 100));
  return `<div class="admin-cost-meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct.toFixed(0)}">
    <span class="admin-cost-meter-fill" data-tone="${escapeHtml(tone)}" data-percent="${pct.toFixed(1)}"></span>
  </div>`;
}

function buildEmptyDiagnostic(metrics, seriesKey) {
  const hist = metrics?.historical_latest || {};
  const bits = [];
  if (hist.task15_ai_date) bits.push(`Task15 最近调用：${hist.task15_ai_date}`);
  if (hist.finance_ai_date) bits.push(`财务 AI 最近调用：${hist.finance_ai_date}`);
  else bits.push("财务 AI 暂无真实模型调用");
  if (hist.email_sent_date) bits.push(`最近邮件投递：${hist.email_sent_date}`);
  const rangeText = metrics?.window_start ? `${metrics.window_start} ~ ${metrics.today || ""}` : "当前统计窗口";
  const seriesLabel = SERIES_OPTIONS.find((item) => item.key === seriesKey)?.label || "指标";
  return `${rangeText}内「${seriesLabel}」为 0（${bits.join("；")}）。系统严格展示真实计数，不绘制占位数据。`;
}

function buildSvgChart(series, seriesKey, metrics) {
  const option = SERIES_OPTIONS.find((item) => item.key === seriesKey) || SERIES_OPTIONS[0];
  const rows = Array.isArray(series) ? series : [];
  const points = rows.map((day) => ({
    date: String(day.date || ""),
    value: Math.max(0, Number(day[option.key] || 0)),
    raw: day,
  }));
  const maxVal = points.reduce((acc, p) => Math.max(acc, p.value), 0);
  const nonZeroCount = points.filter((p) => p.value > 0).length;

  if (!points.length || maxVal <= 0) {
    return `<div class="admin-cost-chart-empty">
      <p class="admin-cost-chart-empty-title">当前时间窗暂无 ${escapeHtml(option.label)} 活跃记录</p>
      <p class="admin-cost-chart-empty-desc">${escapeHtml(buildEmptyDiagnostic(metrics, option.key))}</p>
    </div>`;
  }

  const width = 760;
  const height = 216;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const denom = Math.max(1, points.length - 1);

  const coords = points.map((p, idx) => {
    const x = points.length === 1 ? padL + innerW / 2 : padL + (idx / denom) * innerW;
    const y = padT + innerH - (p.value / maxVal) * innerH;
    return { ...p, x, y, idx };
  });

  const linePath = coords.map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath = coords.length === 1
    ? `M${(coords[0].x - 14).toFixed(1)},${(padT + innerH).toFixed(1)} L${(coords[0].x - 14).toFixed(1)},${coords[0].y.toFixed(1)} L${(coords[0].x + 14).toFixed(1)},${coords[0].y.toFixed(1)} L${(coords[0].x + 14).toFixed(1)},${(padT + innerH).toFixed(1)} Z`
    : `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padT + innerH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padT + innerH).toFixed(1)} Z`;

  const gridLevels = [0, 0.5, 1].map((ratio) => {
    const val = maxVal * ratio;
    const y = padT + innerH - ratio * innerH;
    const label = val >= 1000 ? `${(val / 1000).toFixed(val >= 10000 ? 0 : 1)}k` : String(Math.round(val));
    return { y, label };
  });

  const xLabels = coords.length <= 2
    ? coords
    : [coords[0], coords[Math.floor((coords.length - 1) / 2)], coords[coords.length - 1]];

  const colW = Math.max(12, Math.min(36, innerW / Math.max(1, coords.length)));

  return `<div class="admin-cost-chart-stage" data-series-key="${escapeHtml(option.key)}">
    <div class="admin-cost-chart-meta">
      <span>峰值：<strong>${escapeHtml(option.format(maxVal))}</strong></span>
      <span>活跃天数：<strong>${nonZeroCount} / ${points.length} 天</strong></span>
    </div>
    <svg class="admin-cost-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(option.label)}趋势图">
      <defs>
        <linearGradient id="t32SeriesFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${escapeHtml(option.color)}" stop-opacity="0.24" />
          <stop offset="100%" stop-color="${escapeHtml(option.color)}" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      ${gridLevels.map((g) => `<g>
        <line x1="${padL}" y1="${g.y.toFixed(1)}" x2="${width - padR}" y2="${g.y.toFixed(1)}" class="admin-cost-gridline" />
        <text x="${padL - 8}" y="${(g.y + 4).toFixed(1)}" text-anchor="end" class="admin-cost-axis-label">${escapeHtml(g.label)}</text>
      </g>`).join("")}
      ${coords.length > 1 ? `<path d="${areaPath}" fill="url(#t32SeriesFill)" />` : ""}
      ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="${escapeHtml(option.color)}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />` : `<rect x="${(coords[0].x - 14).toFixed(1)}" y="${coords[0].y.toFixed(1)}" width="28" height="${Math.max(4, padT + innerH - coords[0].y).toFixed(1)}" rx="5" fill="${escapeHtml(option.color)}" opacity="0.88" />`}
      ${coords.map((p) => `<g class="admin-cost-point-group" data-point-idx="${p.idx}">
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.value > 0 ? "3.8" : "2.2"}" fill="${p.value > 0 ? escapeHtml(option.color) : "var(--ds-border-strong)"}" stroke="var(--ds-surface)" stroke-width="1.5" />
        <rect x="${(p.x - colW / 2).toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${innerH}" fill="transparent" tabindex="0"
          data-chart-date="${escapeHtml(p.date)}" data-chart-val="${escapeHtml(option.format(p.value))}"
          aria-label="${escapeHtml(`${p.date} ${option.label} ${option.format(p.value)}`)}"></rect>
      </g>`).join("")}
      ${xLabels.map((p) => `<text x="${p.x.toFixed(1)}" y="${height - 8}" text-anchor="middle" class="admin-cost-axis-label">${escapeHtml(p.date.slice(5))}</text>`).join("")}
    </svg>
    <div class="admin-cost-chart-tooltip hidden" id="t32ChartTooltip" aria-live="polite"></div>
  </div>`;
}

export function createAdminCostController({ root, apiGet, apiPost, onNotify }) {
  let latestData = null;
  let currentDays = 30;
  let activeSeries = "ai_calls";
  let loading = false;

  function render() {
    if (!root) return;
    if (!latestData) {
      root.innerHTML = `<section class="admin-card admin-cost-loading-card">
        <p class="admin-cost-muted">正在加载 Aeris 隔离成本与用量控制台…</p>
      </section>`;
      return;
    }

    const metrics = latestData.metrics || {};
    const budgets = Array.isArray(latestData.budgets) ? latestData.budgets : [];
    const alerts = Array.isArray(latestData.alerts) ? latestData.alerts : [];
    const auditLogs = Array.isArray(latestData.audit_logs) ? latestData.audit_logs : [];
    const pricing = latestData.pricing_catalog || {};
    const safety = latestData.safety_limits || {};
    const models = Array.isArray(metrics.ai?.models) ? metrics.ai.models : [];
    const prefixes = Array.isArray(metrics.r2?.prefixes) ? metrics.r2.prefixes : [];
    const series = Array.isArray(metrics.daily_series) ? metrics.daily_series : [];

    const cfConnected = metrics.analytics_source === "cloudflare_graphql_scoped";
    const d1OpsLabel = metrics.d1?.rows_read === null || metrics.d1?.rows_read === undefined
      ? "读写行数未知（需 Cloudflare Analytics Token）"
      : `读 ${fmtInt(metrics.d1.rows_read)} 行 / 写 ${fmtInt(metrics.d1.rows_written)} 行`;
    const r2SourceText = metrics.r2?.storage_source === "cloudflare_graphql"
      ? "Cloudflare Analytics (R2)"
      : metrics.r2?.storage_source === "r2_bucket_scan"
        ? "Aeris R2 桶实时扫描"
        : "本地文件记录统计";

    const d1LimitGb = pricing.services?.d1?.free_storage_gb_month || 5;
    const r2LimitGb = pricing.services?.r2?.free_storage_gb_month || 10;
    const aiDailyFree = metrics.ai?.free_daily_neurons || 10000;
    const aiTodayNeurons = Number(metrics.ai?.neurons_today || 0);

    root.innerHTML = `
      <div class="admin-cost-shell">
        <header class="admin-cost-header">
          <div class="admin-cost-title-block">
            <div class="admin-cost-badge-row">
              <span class="status-badge admin-cost-scope-badge" data-tone="brand">Aeris 独立核算 · 不含 DS / CI / GCB</span>
              <span class="status-badge admin-cost-source-badge" data-tone="${cfConnected ? "ok" : "neutral"}">
                ${escapeHtml(cfConnected ? "Cloudflare GraphQL 已直连" : "应用内计量 + 存储快照")}
              </span>
              <span class="admin-cost-month-pill">${escapeHtml(metrics.month || "")}</span>
            </div>
            <h3>云资源用量、预算与成本治理</h3>
            <p class="admin-cost-subtitle">${escapeHtml(metrics.analytics_note || "仅统计 wyj-cloud / thewyj.uk 专属资源。")}</p>
          </div>
          <div class="admin-cost-toolbar">
            <label class="admin-cost-select-wrap">
              <span>统计窗口</span>
              <select id="t32DaysSelect" name="cost_days" aria-label="成本统计天数">
                <option value="7" ${currentDays === 7 ? "selected" : ""}>最近 7 天</option>
                <option value="30" ${currentDays === 30 ? "selected" : ""}>最近 30 天</option>
                <option value="60" ${currentDays === 60 ? "selected" : ""}>最近 60 天</option>
              </select>
            </label>
            <button type="button" class="button-secondary" id="t32RefreshBtn"${loading ? " disabled" : ""}>${loading ? "刷新中…" : "刷新数据"}</button>
          </div>
        </header>

        <section class="admin-cost-kpi-grid" aria-label="本月核心成本与免费额度概览">
          <article class="admin-cost-kpi-card">
            <div class="admin-cost-kpi-top">
              <span class="admin-cost-kpi-label">本月估算超额支出</span>
              <span class="status-badge" data-tone="${Number(metrics.estimated_mtd_usd || 0) > 0 ? "warn" : "ok"}">${Number(metrics.estimated_mtd_usd || 0) > 0 ? "存在超额估算" : "免费额度覆盖"}</span>
            </div>
            <div class="admin-cost-kpi-value">${escapeHtml(fmtUsd(metrics.estimated_mtd_usd || 0, 4))}</div>
            <div class="admin-cost-kpi-meta">
              <span>含免费额度等效估值：${escapeHtml(fmtUsd(metrics.gross_equivalent_mtd_usd || 0, 4))}</span>
              <span>实际账单：未知（未接入账号账单 API）</span>
            </div>
          </article>

          <article class="admin-cost-kpi-card">
            <div class="admin-cost-kpi-top">
              <span class="admin-cost-kpi-label">Workers AI 推理消耗</span>
              <span class="status-badge" data-tone="${metrics.ai?.free_tier_covered === false ? "warn" : "ok"}">${metrics.ai?.free_tier_covered === false ? "超出免费 Neurons" : "免费额度内"}</span>
            </div>
            <div class="admin-cost-kpi-value">${fmtInt(metrics.ai?.calls_month || 0)} <small>次/月</small></div>
            ${renderProgressBar(aiTodayNeurons, aiDailyFree, aiTodayNeurons > aiDailyFree ? "warn" : "info")}
            <div class="admin-cost-kpi-meta">
              <span>今日：${fmtInt(aiTodayNeurons)} / ${fmtInt(aiDailyFree)} Neurons</span>
              <span>本月：${fmtInt(metrics.ai?.neurons_month || 0)} N · Token ${fmtInt((metrics.ai?.input_tokens_month || 0) + (metrics.ai?.output_tokens_month || 0))}</span>
            </div>
          </article>

          <article class="admin-cost-kpi-card">
            <div class="admin-cost-kpi-top">
              <span class="admin-cost-kpi-label">R2 对象存储（wyj-cloud）</span>
              <span class="status-badge" data-tone="neutral">${escapeHtml(r2SourceText)}</span>
            </div>
            <div class="admin-cost-kpi-value">${escapeHtml(fmtBytes(metrics.r2?.storage_bytes || 0))}</div>
            ${renderProgressBar(metrics.r2?.storage_gb || 0, r2LimitGb, "ok")}
            <div class="admin-cost-kpi-meta">
              <span>${fmtInt(metrics.r2?.object_count || 0)} 个对象 · 免费额度 ${r2LimitGb} GB/月</span>
              <span>Class A ${fmtInt(metrics.r2?.class_a_ops || 0)} / Class B ${fmtInt(metrics.r2?.class_b_ops || 0)} 次</span>
            </div>
          </article>

          <article class="admin-cost-kpi-card">
            <div class="admin-cost-kpi-top">
              <span class="admin-cost-kpi-label">D1 数据库（Aeris 专属）</span>
              <span class="status-badge" data-tone="${metrics.d1?.rows_read === null ? "neutral" : "ok"}">${metrics.d1?.rows_read === null ? "部分未知" : "已对齐统计"}</span>
            </div>
            <div class="admin-cost-kpi-value">${escapeHtml(fmtBytes(metrics.d1?.storage_bytes || 0))}</div>
            ${renderProgressBar(metrics.d1?.storage_gb || 0, d1LimitGb, "brand")}
            <div class="admin-cost-kpi-meta">
              <span>免费存储上限：${d1LimitGb} GB · 按 4KB 页估算</span>
              <span>${escapeHtml(d1OpsLabel)}</span>
            </div>
          </article>
        </section>

        <section class="admin-card admin-cost-chart-card">
          <div class="admin-cost-section-head">
            <div>
              <h4>每日资源消耗趋势（${currentDays} 天）</h4>
              <p class="admin-cost-muted">点击切换指标曲线，悬停或聚焦数据点查看每日准确统计</p>
            </div>
            <div class="admin-cost-series-tabs" role="tablist" aria-label="趋势指标切换">
              ${SERIES_OPTIONS.map((opt) => `<button type="button" role="tab" class="admin-cost-series-tab${activeSeries === opt.key ? " active" : ""}" aria-selected="${activeSeries === opt.key ? "true" : "false"}" data-cost-series="${escapeHtml(opt.key)}">${escapeHtml(opt.label)}</button>`).join("")}
            </div>
          </div>
          ${buildSvgChart(series, activeSeries, metrics)}
          <details class="admin-cost-daily-details">
            <summary>查看每日原始统计明细（${series.length} 条记录）</summary>
            <div class="admin-cost-table-wrap">
              ${series.length === 0 ? `<p class="admin-cost-muted">当前统计窗口内暂无每日记录。</p>` : `
              <table class="admin-cost-table">
                <thead>
                  <tr><th>日期</th><th>AI 调用</th><th>Neurons</th><th>AI 毛估(USD)</th><th>TTS 字符</th><th>R2 操作</th><th>已发邮件</th></tr>
                </thead>
                <tbody>
                  ${series.slice(-21).reverse().map((row) => `<tr>
                    <td><code>${escapeHtml(row.date)}</code></td>
                    <td>${fmtInt(row.ai_calls)}</td>
                    <td>${fmtInt(row.ai_neurons)}</td>
                    <td>${escapeHtml(fmtUsd(row.ai_gross_usd, 6))}</td>
                    <td>${fmtInt(row.tts_chars)}</td>
                    <td>${fmtInt(row.r2_ops)}</td>
                    <td>${fmtInt(row.email_sent)}</td>
                  </tr>`).join("")}
                </tbody>
              </table>`}
            </div>
          </details>
        </section>

        <div class="admin-cost-split-grid">
          <section class="admin-card admin-cost-panel">
            <div class="admin-cost-section-head">
              <div>
                <h4>Workers AI 模型消耗明细</h4>
                <p class="admin-cost-muted">财务 AI（Mistral 24B）与学习助手分开计量，计入每日 10,000 Neurons 免费额度对比</p>
              </div>
            </div>
            <div class="admin-cost-table-wrap">
              ${models.length === 0 ? `
                <div class="admin-cost-empty-box">
                  <p>窗口期内暂无真实 Workers AI 调用记录。</p>
                  <p class="admin-cost-muted">当前财务 AI 主力模型：<code>@cf/mistralai/mistral-small-3.1-24b-instruct</code> · 状态受 Task25/预算策略保护。</p>
                </div>
              ` : `
                <table class="admin-cost-table">
                  <thead>
                    <tr><th>模型</th><th>业务域</th><th>窗口调用 (${currentDays}天)</th><th>Input / Output Tokens</th><th>Neurons</th><th>毛估 (USD)</th></tr>
                  </thead>
                  <tbody>
                    ${models.map((m) => `<tr>
                      <td>
                        <div class="admin-cost-model-cell">
                          <strong>${escapeHtml(shortModelName(m.model))}</strong>
                          <code>${escapeHtml(m.model)}</code>
                        </div>
                      </td>
                      <td>${escapeHtml(m.service === "workers_ai_finance" ? "财务 AI" : m.service === "workers_ai_task15" ? "Task15 AI" : m.service)}</td>
                      <td>${fmtInt(m.calls)}</td>
                      <td><code>${fmtInt(m.input_tokens)} / ${fmtInt(m.output_tokens)}</code></td>
                      <td>${fmtInt(m.neurons)}</td>
                      <td>${escapeHtml(fmtUsd(m.estimated_gross_usd, 6))}</td>
                    </tr>`).join("")}
                  </tbody>
                </table>
              `}
            </div>
          </section>

          <section class="admin-card admin-cost-panel">
            <div class="admin-cost-section-head">
              <div>
                <h4>R2 桶前缀分布与附加业务用量</h4>
                <p class="admin-cost-muted">按对象路径归类 Aeris 专属存储占用，并汇总 Azure TTS 与邮件通道投递量</p>
              </div>
            </div>
            <div class="admin-cost-prefix-list">
              ${prefixes.length === 0
                ? `<p class="admin-cost-muted">当前环境暂无已扫描的 R2 对象前缀记录。</p>`
                : prefixes.map((p) => {
                    const totalBytes = Math.max(1, Number(metrics.r2?.storage_bytes || 1));
                    const sharePct = Math.min(100, (Number(p.bytes || 0) / totalBytes) * 100);
                    return `<div class="admin-cost-prefix-row">
                      <div class="admin-cost-prefix-info">
                        <strong>${escapeHtml(p.label)}</strong>
                        <span>${fmtInt(p.objects)} 个对象 · ${escapeHtml(fmtBytes(p.bytes))} (${sharePct.toFixed(1)}%)</span>
                      </div>
                      ${renderProgressBar(p.bytes || 0, totalBytes, p.prefix === "app" ? "brand" : p.prefix === "payments" ? "ok" : "info")}
                    </div>`;
                  }).join("")}
            </div>
            <dl class="admin-cost-addon-grid">
              <div>
                <dt>Azure TTS 语音合成</dt>
                <dd><strong>${fmtInt(metrics.tts?.chars_synthesized || 0)} 字符</strong><small>${fmtInt(metrics.tts?.calls_month || 0)} 次 · 免费 500k 字符/月 · 超额 ${escapeHtml(fmtUsd(metrics.tts?.estimated_overage_usd || 0, 4))}</small></dd>
              </div>
              <div>
                <dt>邮件发送（Email Center）</dt>
                <dd><strong>${fmtInt(metrics.email?.sent_month || 0)} 封</strong><small>单价状态：未知（沿用当前账户邮件通道额度）</small></dd>
              </div>
            </dl>
          </section>
        </div>

        <section class="admin-card admin-cost-budget-section">
          <div class="admin-cost-section-head">
            <div>
              <h4>预算阈值与超额保护策略</h4>
              <p class="admin-cost-muted">留空月度上限即仅做统计与展示；超限后仅按下方策略告警或限制非核心 AI，绝不因预算停用基础记账、通知与登录</p>
            </div>
          </div>
          <div class="admin-cost-budget-list">
            ${budgets.map((b) => {
              const meta = BUDGET_META[b.budget_key] || { scope: "Aeris", desc: b.label || "" };
              const status = budgetStatusMeta(b, metrics);
              const spent = budgetSpentUsd(b.budget_key, metrics);
              const limitNum = b.monthly_limit_usd !== null && b.monthly_limit_usd !== "" ? Number(b.monthly_limit_usd) : null;
              const limitDisplay = limitNum !== null && limitNum > 0 ? `$${limitNum.toFixed(2)} / 月` : "未设置上限（Alert only）";
              const policyText = POLICY_LABELS[b.overage_policy] || POLICY_LABELS.alert_only;
              return `<form class="admin-cost-budget-item" data-budget-key="${escapeHtml(b.budget_key)}">
                <div class="admin-cost-budget-top">
                  <div class="admin-cost-budget-ident">
                    <div class="admin-cost-budget-badges">
                      <span class="admin-cost-scope-chip">${escapeHtml(meta.scope)}</span>
                      <span class="status-badge" data-tone="${escapeHtml(status.tone)}">${escapeHtml(status.label)}</span>
                    </div>
                    <h5>${escapeHtml(b.label || b.budget_key)}</h5>
                    <p class="admin-cost-muted">${escapeHtml(meta.desc)}</p>
                  </div>
                  <div class="admin-cost-budget-summary">
                    <div class="admin-cost-budget-stat">
                      <span>本月已计入超额 / 上限</span>
                      <strong>${escapeHtml(fmtUsd(spent, 4))} / ${escapeHtml(limitDisplay)}</strong>
                    </div>
                    <small class="admin-cost-muted">当前超额策略：${escapeHtml(policyText)}</small>
                  </div>
                </div>
                <div class="admin-cost-budget-form">
                  <div class="admin-cost-budget-fields">
                    <label class="admin-cost-field">
                      <span class="admin-cost-field-label">月度上限 (USD)</span>
                      <div class="admin-cost-input-group">
                        <span class="admin-cost-affix">$</span>
                        <input type="number" step="0.01" min="0" name="monthly_limit_usd" value="${b.monthly_limit_usd ?? ""}" placeholder="留空不设限" />
                      </div>
                    </label>
                    <label class="admin-cost-field">
                      <span class="admin-cost-field-label">预警百分比</span>
                      <div class="admin-cost-input-group">
                        <input type="number" min="1" max="500" name="warn_pct" value="${Number(b.warn_pct || 80)}" />
                        <span class="admin-cost-affix">%</span>
                      </div>
                    </label>
                    <label class="admin-cost-field">
                      <span class="admin-cost-field-label">超限告警百分比</span>
                      <div class="admin-cost-input-group">
                        <input type="number" min="1" max="1000" name="critical_pct" value="${Number(b.critical_pct || 100)}" />
                        <span class="admin-cost-affix">%</span>
                      </div>
                    </label>
                  </div>
                  <label class="admin-cost-field admin-cost-field-full">
                    <span class="admin-cost-field-label">超额处理策略</span>
                    <select name="overage_policy">
                      <option value="alert_only" ${b.overage_policy === "alert_only" ? "selected" : ""}>仅通知管理员（不主动限制服务）</option>
                      <option value="throttle_non_core_ai" ${b.overage_policy === "throttle_non_core_ai" ? "selected" : ""}>超限后暂停非核心 AI 推理（保留基础记账与文件服务）</option>
                    </select>
                  </label>
                  <label class="admin-cost-field admin-cost-field-full">
                    <span class="admin-cost-field-label">治理备注</span>
                    <textarea name="notes" rows="2" placeholder="可选：记录预算调整原因、测试豁免或关联工单">${escapeHtml(b.notes || "")}</textarea>
                  </label>
                  <div class="admin-cost-budget-actions">
                    <label class="admin-cost-switch-label">
                      <input type="checkbox" name="enabled" ${Number(b.enabled) ? "checked" : ""} />
                      <span>启用此预算阈值监测与 Task31 告警</span>
                    </label>
                    <button type="submit" class="button-primary">保存预算</button>
                  </div>
                </div>
              </form>`;
            }).join("")}
          </div>
        </section>

        <div class="admin-cost-gov-grid">
          <section class="admin-card admin-cost-panel">
            <div class="admin-cost-section-head">
              <div>
                <h4>安全保护配额与计费参数口径</h4>
                <p class="admin-cost-muted">计价标准依据供应商公开文档 (${escapeHtml(pricing.effective_date || "2026-12-03")})</p>
              </div>
            </div>
            <dl class="admin-cost-quota-grid">
              <div><dt>Task15 AI 全局日限</dt><dd>${fmtInt(safety.task15_ai_global_daily_limit ?? 0)} 次/天</dd></div>
              <div><dt>Task15 单用户日限</dt><dd>${fmtInt(safety.task15_ai_user_daily_limit ?? 0)} 次/天</dd></div>
              <div><dt>财务 AI 单用户日限</dt><dd>${fmtInt(safety.finance_ai_user_daily_limit ?? 10)} 次/天（全站 ${fmtInt(safety.finance_ai_daily_limit ?? 20)}）</dd></div>
              <div><dt>单次输出上限</dt><dd>${fmtInt(safety.finance_ai_max_output_tokens ?? 512)} Tokens</dd></div>
            </dl>
            <p class="admin-cost-catalog-note">
              Workers AI：超过每日 ${fmtInt(aiDailyFree)} Neurons 后按 $${Number(pricing.services?.workers_ai?.overage_per_1k_neurons_usd || 0.011).toFixed(3)} / 1k Neurons 估算；R2 免费 10 GB 存储、1M Class A、10M Class B；D1 免费 5 GB 存储；Azure TTS 免费 500,000 标准字符/月。
            </p>
          </section>

          <section class="admin-card admin-cost-panel">
            <div class="admin-cost-section-head">
              <div>
                <h4>预算告警与调整审计记录</h4>
                <p class="admin-cost-muted">Task31 成本告警状态与最近 20 条预算配置变更</p>
              </div>
            </div>
            <div class="admin-cost-timeline">
              ${alerts.length > 0 ? alerts.map((a) => `<div class="admin-cost-timeline-item" data-severity="${escapeHtml(a.severity || "warn")}">
                <div>
                  <strong>${escapeHtml(a.title || a.rule_key)}</strong>
                  <p>${escapeHtml(a.summary || "")}</p>
                </div>
                ${alertBadge(a.status)}
              </div>`).join("") : `<p class="admin-cost-muted">暂无触发过成本预算告警。</p>`}
              ${auditLogs.length > 0 ? `<ul class="admin-cost-audit-list">
                ${auditLogs.slice(0, 8).map((log) => {
                  const limitText = log.after?.monthly_limit_usd !== null && log.after?.monthly_limit_usd !== undefined
                    ? `上限 $${Number(log.after.monthly_limit_usd).toFixed(2)}`
                    : "未设上限";
                  const stateText = log.after?.enabled ? "已启用" : "未启用";
                  const summary = [stateText, limitText, log.note].filter(Boolean).join(" · ");
                  return `<li>
                    <code>${escapeHtml(String(log.created_at || "").slice(0, 16).replace("T", " "))}</code>
                    <span><strong>${escapeHtml(log.actor_username || "admin")}</strong> 更新 <code>${escapeHtml(log.target_key)}</code>：${escapeHtml(summary)}</span>
                  </li>`;
                }).join("")}
              </ul>` : ""}
            </div>
          </section>
        </div>
      </div>
    `;

    for (const fill of root.querySelectorAll(".admin-cost-meter-fill")) {
      fill.style.width = `${fill.dataset.percent}%`;
    }
    root.querySelector("#t32DaysSelect")?.addEventListener("change", (event) => {
      currentDays = Number(event.target.value || 30);
      void load(currentDays);
    });
    root.querySelector("#t32RefreshBtn")?.addEventListener("click", () => {
      void load(currentDays);
    });
    for (const tab of root.querySelectorAll("[data-cost-series]")) {
      tab.addEventListener("click", () => {
        activeSeries = tab.getAttribute("data-cost-series") || "ai_calls";
        render();
      });
    }

    const tooltip = root.querySelector("#t32ChartTooltip");
    const stage = root.querySelector(".admin-cost-chart-stage");
    const showTip = (el) => {
      if (!tooltip || !stage || !el) return;
      const date = el.getAttribute("data-chart-date") || "";
      const val = el.getAttribute("data-chart-val") || "";
      tooltip.textContent = `${date} · ${val}`;
      tooltip.classList.remove("hidden");
      const stageRect = stage.getBoundingClientRect();
      const targetRect = el.getBoundingClientRect();
      const left = Math.max(8, Math.min(stageRect.width - 150, targetRect.left - stageRect.left + targetRect.width / 2 - 64));
      tooltip.style.left = `${left}px`;
    };
    const hideTip = () => tooltip?.classList.add("hidden");
    for (const hit of root.querySelectorAll("[data-chart-date]")) {
      hit.addEventListener("mouseenter", () => showTip(hit));
      hit.addEventListener("focus", () => showTip(hit));
      hit.addEventListener("click", () => showTip(hit));
      hit.addEventListener("mouseleave", hideTip);
      hit.addEventListener("blur", hideTip);
    }

    for (const form of root.querySelectorAll("form[data-budget-key]")) {
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const key = form.getAttribute("data-budget-key");
        const limitRaw = form.elements.monthly_limit_usd.value.trim();
        const payload = {
          budget_key: key,
          monthly_limit_usd: limitRaw === "" ? null : Number(limitRaw),
          warn_pct: Number(form.elements.warn_pct.value || 80),
          critical_pct: Number(form.elements.critical_pct.value || 100),
          overage_policy: form.elements.overage_policy.value,
          enabled: Boolean(form.elements.enabled.checked),
          notes: form.elements.notes.value.trim(),
        };
        try {
          await apiPost("/api/admin/cost/budget", payload);
          if (typeof onNotify === "function") onNotify("预算阈值已保存");
          await load(currentDays);
        } catch (err) {
          if (typeof onNotify === "function") onNotify(`保存失败：${err?.message || "未知错误"}`, "error");
        }
      });
    }
  }

  async function load(days = currentDays) {
    if (!root || loading) return;
    currentDays = Number(days || 30);
    loading = true;
    render();
    try {
      latestData = await apiGet(`/api/admin/cost/overview?days=${encodeURIComponent(currentDays)}`);
    } catch (err) {
      root.innerHTML = `<section class="admin-card admin-cost-loading-card"><p class="admin-cost-error">加载成本治理面板失败：${escapeHtml(err?.message || "未知错误")}</p></section>`;
      loading = false;
      return;
    }
    loading = false;
    render();
  }

  return Object.freeze({ load });
}
