import { t } from "../core/i18n.js?release=20261219-aeris-task62-fluid-navigation";
import { displayLanguage } from "../core/locale.js?release=20261219-aeris-task62-fluid-navigation";
import { $, escapeHtml, formatLocalDateTime, showJsonResult } from "../core/ui.js?release=20261219-aeris-task62-fluid-navigation";

export function createDeveloperPortalController({
  api,
  apiGet,
  getAccount,
  copyText,
  confirmAction,
  showToast,
}) {
  let overview = null;
  let loading = false;
  let loadError = "";
  let createdPlaintext = "";
  let sandboxEndpoint = "tools";
  let sandboxLang = "";
  let sandboxOutput = null;
  let sandboxLoading = false;
  let sandboxError = "";

  function setStatus(id, text, tone = "") {
    const el = $(id);
    if (!el) return;
    el.textContent = text || "";
    if (tone) el.dataset.tone = tone;
    else delete el.dataset.tone;
  }

  function currentOrigin() {
    return typeof location !== "undefined" && location.origin
      ? location.origin
      : "https://thewyj.uk";
  }

  function scopeLabel(scope) {
    if (scope === "tools:read") return t("dev.scopeTools");
    if (scope === "favorites:read") return t("dev.scopeFavorites");
    return scope;
  }

  function statusBadgeText(status) {
    if (status === "active") return t("dev.statusActive");
    if (status === "revoked") return t("dev.statusRevoked");
    if (status === "expired") return t("dev.statusExpired");
    return status;
  }

  function statusTone(status) {
    if (status === "active") return "success";
    if (status === "revoked") return "error";
    return "warn";
  }

  function buildCurlText() {
    const origin = currentOrigin();
    const lang = displayLanguage();
    return [
      `# 1. ${t("dev.curlTools")}`,
      `curl -sS -H "Authorization: Bearer aeris_pat_YOUR_TOKEN_HERE" \\`,
      `  -H "X-Aeris-API-Version: 1" \\`,
      `  "${origin}/api/v1/tools?lang=${lang}&category=text&limit=5"`,
      "",
      `# 2. ${t("dev.curlFavorites")}`,
      `curl -sS -H "Authorization: Bearer aeris_pat_YOUR_TOKEN_HERE" \\`,
      `  -H "X-Aeris-API-Version: 1" \\`,
      `  "${origin}/api/v1/favorites?lang=${lang}"`,
    ].join("\n");
  }

  function renderCreatedAlert() {
    const wrap = $("devTokenCreatedAlert");
    const codeEl = $("devCreatedTokenValue");
    if (!wrap || !codeEl) return;
    if (!createdPlaintext) {
      wrap.classList.add("hidden");
      wrap.hidden = true;
      codeEl.textContent = "";
      return;
    }
    codeEl.textContent = createdPlaintext;
    wrap.classList.remove("hidden");
    wrap.hidden = false;
  }

  function renderBannerAndQuota() {
    const banner = $("devApiFeatureBanner");
    const quotaBox = $("devQuotaSummary");
    const createBtn = $("devCreateTokenSubmitBtn");
    const account = getAccount?.();

    if (banner) {
      if (loading && !overview) {
        banner.textContent = t("dev.loading");
        banner.dataset.tone = "";
      } else if (loadError) {
        banner.textContent = loadError;
        banner.dataset.tone = "error";
      } else if (overview && !overview.feature?.enabled) {
        banner.textContent = t("dev.featureOff");
        banner.dataset.tone = "warn";
      } else if (Number(account?.restriction_until || 0) > Date.now() || overview?.entitlement?.restricted) {
        banner.textContent = t("dev.restrictedBanner");
        banner.dataset.tone = "error";
      } else if (overview && !overview.entitlement?.tools_access) {
        banner.textContent = t("dev.toolsEntitlementNote");
        banner.dataset.tone = "warn";
      } else if (overview) {
        banner.textContent = t("dev.readyBanner");
        banner.dataset.tone = "success";
      }
    }

    if (createBtn) {
      const blocked = Boolean(
        (overview && !overview.feature?.enabled)
        || Number(account?.restriction_until || 0) > Date.now()
        || overview?.entitlement?.restricted,
      );
      createBtn.disabled = blocked || loading;
    }

    if (quotaBox) {
      if (!overview) {
        quotaBox.innerHTML = `<p class="meta-line">${escapeHtml(loading ? t("dev.loading") : t("dev.emptyQuota"))}</p>`;
      } else {
        const limits = overview.limits || {};
        const usage = overview.usage || {};
        const used = Number(usage.account_requests_today || 0);
        const dailyLimit = Math.max(1, Number(limits.account_daily_quota || 500));
        const pct = Math.min(100, Math.round((used / dailyLimit) * 100));
        quotaBox.innerHTML = `
          <div class="dev-quota-grid">
            <div class="dev-quota-card">
              <span class="meta-line">${escapeHtml(t("dev.quotaDailyLabel"))}</span>
              <strong>${escapeHtml(`${used} / ${dailyLimit}`)}</strong>
              <div class="dev-quota-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
              <small class="meta-line">${escapeHtml(t("dev.quotaRemaining", { count: Number(usage.account_daily_remaining ?? 0) }))}</small>
            </div>
            <div class="dev-quota-card">
              <span class="meta-line">${escapeHtml(t("dev.rateAccountLabel"))}</span>
              <strong>${escapeHtml(`${limits.account_rate_limit_per_window || 30} / ${limits.rate_window_seconds || 60}s`)}</strong>
              <small class="meta-line">${escapeHtml(t("dev.rateTokenLabel", { count: limits.token_rate_limit_per_window || 20, sec: limits.rate_window_seconds || 60 }))}</small>
            </div>
            <div class="dev-quota-card">
              <span class="meta-line">${escapeHtml(t("dev.activeTokensLabel"))}</span>
              <strong>${escapeHtml(`${limits.active_tokens || 0} / ${limits.max_active_tokens || 10}`)}</strong>
              <small class="meta-line">${escapeHtml(t("dev.retentionNote", { days: overview.retention?.logs_days || 14 }))}</small>
            </div>
          </div>
          <p class="meta-line">${escapeHtml(t("dev.sharedCapNote"))}</p>
        `;
      }
    }
  }

  function renderTokens() {
    const list = $("devTokensList");
    if (!list) return;
    if (loading && !overview) {
      list.innerHTML = `<p class="meta-line">${escapeHtml(t("dev.loading"))}</p>`;
      return;
    }
    const tokens = Array.isArray(overview?.tokens) ? overview.tokens : [];
    if (!tokens.length) {
      list.innerHTML = `<div class="dev-empty-state"><p class="meta-line">${escapeHtml(t("dev.emptyTokens"))}</p></div>`;
      return;
    }
    list.innerHTML = tokens.map((token) => {
      const scopesHtml = (token.scopes || []).map((s) =>
        `<span class="status-badge" data-scope="${escapeHtml(s)}">${escapeHtml(scopeLabel(s))}</span>`,
      ).join("");
      const expiresText = token.expires_at ? formatLocalDateTime(token.expires_at) : t("dev.expiryNever");
      const lastUsedText = token.last_used_at ? formatLocalDateTime(token.last_used_at) : t("dev.neverUsed");
      const canRevoke = token.status === "active";
      return `
        <article class="dev-token-card" data-token-id="${escapeHtml(token.id)}" data-token-status="${escapeHtml(token.status)}">
          <div class="dev-token-head">
            <div>
              <strong>${escapeHtml(token.name)}</strong>
              <code class="dev-token-prefix">${escapeHtml(token.token_prefix)}</code>
            </div>
            <span class="status-badge" data-tone="${escapeHtml(statusTone(token.status))}">${escapeHtml(statusBadgeText(token.status))}</span>
          </div>
          <div class="dev-token-scopes">${scopesHtml}</div>
          <dl class="dev-token-meta">
            <div><dt>${escapeHtml(t("dev.createdAt"))}</dt><dd>${escapeHtml(formatLocalDateTime(token.created_at))}</dd></div>
            <div><dt>${escapeHtml(t("dev.expiresAt"))}</dt><dd>${escapeHtml(expiresText)}</dd></div>
            <div><dt>${escapeHtml(t("dev.lastUsedAt"))}</dt><dd>${escapeHtml(lastUsedText)}</dd></div>
            <div><dt>${escapeHtml(t("dev.todayCalls"))}</dt><dd>${escapeHtml(String(token.requests_today ?? 0))}</dd></div>
          </dl>
          ${token.revoked_at ? `<p class="meta-line">${escapeHtml(t("dev.revokedAt", { time: formatLocalDateTime(token.revoked_at) }))}</p>` : ""}
          <div class="action-row compact">
            ${canRevoke ? `<button class="danger-button" type="button" data-dev-revoke="${escapeHtml(token.id)}" data-dev-token-name="${escapeHtml(token.name)}">${escapeHtml(t("dev.revokeBtn"))}</button>` : ""}
          </div>
        </article>
      `;
    }).join("");
  }

  function renderLogs() {
    const list = $("devLogsList");
    if (!list) return;
    if (loading && !overview) {
      list.innerHTML = `<p class="meta-line">${escapeHtml(t("dev.loading"))}</p>`;
      return;
    }
    const logs = Array.isArray(overview?.logs) ? overview.logs : [];
    if (!logs.length) {
      list.innerHTML = `<div class="dev-empty-state"><p class="meta-line">${escapeHtml(t("dev.emptyLogs"))}</p></div>`;
      return;
    }
    list.innerHTML = `
      <div class="dev-logs-table-wrap">
        <table class="dev-logs-table">
          <thead>
            <tr>
              <th>${escapeHtml(t("dev.logTime"))}</th>
              <th>${escapeHtml(t("dev.logEndpoint"))}</th>
              <th>${escapeHtml(t("dev.logToken"))}</th>
              <th>${escapeHtml(t("dev.logScope"))}</th>
              <th>${escapeHtml(t("dev.logResult"))}</th>
              <th>${escapeHtml(t("dev.logLatency"))}</th>
            </tr>
          </thead>
          <tbody>
            ${logs.map((row) => {
              const tone = row.status_code >= 200 && row.status_code < 300 ? "success" : (row.status_code === 429 ? "warn" : "error");
              const resultLabel = row.error_code
                ? `${row.status_code} · ${row.error_code}`
                : `${row.status_code} · ${row.outcome || "ok"}`;
              return `
                <tr>
                  <td>${escapeHtml(formatLocalDateTime(row.created_at))}</td>
                  <td><code>${escapeHtml(`${row.method || "GET"} ${row.endpoint}`)}</code></td>
                  <td><code>${escapeHtml(row.token_prefix || "-")}</code></td>
                  <td><code>${escapeHtml(row.scope_checked || "-")}</code></td>
                  <td><span class="status-badge" data-tone="${escapeHtml(tone)}">${escapeHtml(resultLabel)}</span></td>
                  <td>${escapeHtml(`${Number(row.latency_ms || 0)} ms`)}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderDocsAndSandbox() {
    const curlPre = $("devCurlExamples");
    if (curlPre) curlPre.textContent = buildCurlText();
    const outEl = $("devSandboxOutput");
    if (outEl) {
      if (sandboxLoading) {
        outEl.textContent = t("dev.loading");
      } else if (sandboxError) {
        outEl.textContent = sandboxError;
      } else if (sandboxOutput) {
        showJsonResult(outEl, JSON.stringify(sandboxOutput, null, 2));
      } else {
        outEl.textContent = t("dev.sandboxPlaceholder");
      }
    }
  }

  function renderAll() {
    renderCreatedAlert();
    renderBannerAndQuota();
    renderTokens();
    renderLogs();
    renderDocsAndSandbox();
  }

  async function refresh() {
    const account = getAccount?.();
    if (!account) return;
    loading = true;
    loadError = "";
    renderBannerAndQuota();
    try {
      const data = await apiGet("/api/developer/overview");
      overview = data;
      loadError = "";
    } catch (error) {
      loadError = error?.message || t("dev.loadFailed");
    } finally {
      loading = false;
      renderAll();
    }
  }

  async function handleCreateSubmit(event) {
    event.preventDefault();
    const nameInput = $("devTokenNameInput");
    const expirySelect = $("devTokenExpirySelect");
    const scopeCheckboxes = [...document.querySelectorAll('#devCreateTokenForm input[name="devTokenScope"]:checked')];
    const name = String(nameInput?.value || "").trim();
    const scopes = scopeCheckboxes.map((el) => el.value);
    const rawExpiry = String(expirySelect?.value || "30");
    const expires_in_days = rawExpiry === "never" ? null : Number.parseInt(rawExpiry, 10);

    if (!name) {
      setStatus("devCreateTokenStatus", t("dev.nameRequired"), "error");
      nameInput?.focus();
      return;
    }
    if (!scopes.length) {
      setStatus("devCreateTokenStatus", t("dev.scopeRequired"), "error");
      return;
    }

    const submitBtn = $("devCreateTokenSubmitBtn");
    if (submitBtn) submitBtn.disabled = true;
    setStatus("devCreateTokenStatus", t("dev.creating"));
    try {
      const res = await api("/api/developer/tokens", { name, scopes, expires_in_days });
      createdPlaintext = String(res.plaintext_token || "");
      if (nameInput) nameInput.value = "";
      setStatus("devCreateTokenStatus", t("dev.createdSuccess"), "success");
      showToast?.(t("dev.createdSuccess"), { tone: "success" });
      await refresh();
    } catch (error) {
      setStatus("devCreateTokenStatus", error?.message || t("dev.createFailed"), "error");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function handleRevokeClick(tokenId, tokenName) {
    const ok = await confirmAction?.(
      t("dev.revokeConfirmTitle"),
      t("dev.revokeConfirmBody", { name: tokenName || tokenId }),
    );
    if (!ok) return;
    setStatus("devTokensActionStatus", t("dev.revoking"));
    try {
      await api("/api/developer/tokens/revoke", { id: tokenId, reason: "user_revoked" });
      setStatus("devTokensActionStatus", t("dev.revokedSuccess"), "success");
      showToast?.(t("dev.revokedSuccess"), { tone: "success" });
      await refresh();
    } catch (error) {
      setStatus("devTokensActionStatus", error?.message || t("dev.revokeFailed"), "error");
    }
  }

  async function runSandbox() {
    const epSelect = $("devSandboxEndpoint");
    const langSelect = $("devSandboxLang");
    sandboxEndpoint = String(epSelect?.value || "tools");
    sandboxLang = String(langSelect?.value || displayLanguage());
    sandboxLoading = true;
    sandboxError = "";
    renderDocsAndSandbox();
    try {
      const query = new URLSearchParams({ endpoint: sandboxEndpoint, lang: sandboxLang });
      sandboxOutput = await apiGet(`/api/developer/sandbox?${query.toString()}`);
    } catch (error) {
      sandboxOutput = null;
      sandboxError = error?.message || t("dev.sandboxFailed");
    } finally {
      sandboxLoading = false;
      renderDocsAndSandbox();
    }
  }

  function bindEvents() {
    $("devCreateTokenForm")?.addEventListener("submit", (event) => {
      void handleCreateSubmit(event);
    });
    $("devCopyTokenBtn")?.addEventListener("click", (event) => {
      if (createdPlaintext) void copyText?.(createdPlaintext, event.currentTarget);
    });
    $("devDismissTokenBtn")?.addEventListener("click", () => {
      createdPlaintext = "";
      renderCreatedAlert();
    });
    $("devRefreshLogsBtn")?.addEventListener("click", () => {
      void refresh();
    });
    $("devTokensList")?.addEventListener("click", (event) => {
      const btn = event.target?.closest?.("[data-dev-revoke]");
      if (!btn) return;
      const id = btn.getAttribute("data-dev-revoke");
      const name = btn.getAttribute("data-dev-token-name") || "";
      if (id) void handleRevokeClick(id, name);
    });
    $("devRunSandboxBtn")?.addEventListener("click", () => {
      void runSandbox();
    });
    $("devCopyCurlBtn")?.addEventListener("click", (event) => {
      void copyText?.(buildCurlText(), event.currentTarget);
    });
    const langSelect = $("devSandboxLang");
    if (langSelect && !langSelect.value) {
      langSelect.value = displayLanguage();
    }
  }

  function clearAccountState() {
    overview = null;
    createdPlaintext = "";
    loadError = "";
    sandboxOutput = null;
    sandboxError = "";
    setStatus("devCreateTokenStatus", "");
    setStatus("devTokensActionStatus", "");
    renderAll();
  }

  bindEvents();

  return Object.freeze({
    refresh,
    render: renderAll,
    clearAccountState,
  });
}
