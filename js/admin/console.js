import { createRetryableImport } from "../core/lazy-controller.js?release=20261221-aeris-v70-accounts";
import { t } from "../core/i18n.js?release=20261221-aeris-v70-accounts";
import { BUSINESS_TIME_ZONE } from "../core/config.js?release=20261221-aeris-v70-accounts";
import { reconcileKeyedRows } from "../core/keyed-list.js?release=20261221-aeris-v70-accounts";
import { randomId } from "../core/capabilities.js?release=20261221-aeris-v70-accounts";
import { $, escapeHtml, formatLocalDateTime } from "../core/ui.js?release=20261221-aeris-v70-accounts";
import { setControlFeedbackState, animateRouteViewEntrance } from "../core/motion.js?release=20261221-aeris-v70-accounts";
import { withInteractionFeedback } from "../core/perf.js?release=20261221-aeris-v70-accounts";

import { mountControlCenter } from "./control.js?release=20261221-aeris-v70-accounts";

export function createAdminConsole(host) {
  const {
    entitlementLabel, membershipLabel, rechargeStatusLabel, loadToolCatalogModule,
    FEEDBACK_STATUS_LABELS, siteMessageTypeLabel, state, accountMembershipSummary, isSuperAdmin, isAdmin,
    setInlineFeedback, refreshWorkspaceShell, renderAccountUi, productOptions, feedbackTimeline,
    feedbackTypeLabel, feedbackStatusLabel, feedbackMetadata, openModal, closeModal,
    planDisplayName, paymentMethodLabel, copyTextWithFeedback, setAdminSecretVisibility,
    clearAdminSecretEditor, askConfirmation, applyWorkspaceRouteScroll,
    showModulePicker, isRouteGenerationCurrent, api, apiGet,
  } = host;
  let showSection;
  let adminUsers = [];
  let adminMessageTargetUsers = [];
  let adminRoleCandidateUsers = [];
  let adminUserPage = { page: 1, limit: 30, total: 0, has_more: false, query: "", match: "partial" };
  let adminRechargeRequests = [];
  let adminAuditLogs = [];
  let adminLoginLogs = [];
  let adminToolStats = [];
  let adminToolNameMap = null;
  let adminFeedback = [];
  let adminMessages = [];
  let adminMessageFilter = "all";
  let adminNotificationDiagnosticsState = null;
  let adminRoleState = null;
  const adminMessageSelectedUserIds = new Set();
  let adminLoadSequence = 0;
  let adminUserSearchSequence = 0;
  let adminUserSearchAbortController = null;
  let adminEditInitialSnapshot = "";
  let adminLastUpdatedAt = "";

  let adminFeedbackSearchTimer = null;
  let adminUserSearchTimer = null;
  let adminMessageTargetSearchTimer = null;
  let adminMessageTargetSearchSequence = 0;
  let adminRoleUserSearchTimer = null;
  let adminRoleUserSearchSequence = 0;

  function setAdminKpi(id, value, status = "ready") {
    const el = $(id);
    if (!el) return;
    const text = String(value);
    if (el.textContent !== text) el.textContent = text;
    el.dataset.state = status;
  }

  function resetAdminKpis() {
    clearOperations();
    for (const id of ["adminKpiUsers", "adminKpiRecharge", "adminKpiAudit", "adminKpiLoginFailed"]) {
      setAdminKpi(id, t('admin.pending'), "pending");
    }
  }

  function updateAdminLastUpdated(timestamp = new Date()) {
    const el = $("adminLastUpdated");
    if (!el) return;
    adminLastUpdatedAt = formatLocalDateTime(timestamp, "");
    el.textContent = adminLastUpdatedAt ? t('ledger.lastSync',{time:adminLastUpdatedAt}) : t('admin.noSync');
  }

  function adminUserById(id) {
    return [...adminUsers, ...adminMessageTargetUsers, ...adminRoleCandidateUsers].find((user) => user.id === id);
  }

  function adminUsersQueryPath({ page = 1, query = null, match = null, limit = 30 } = {}) {
    const params = new URLSearchParams();
    const cleanQuery = query === null ? ($("adminUserSearch")?.value.trim() || "") : String(query || "").trim();
    const cleanMatch = match === null ? ($("adminUserMatch")?.value || "partial") : match;
    if (cleanQuery) params.set("q", cleanQuery);
    params.set("match", cleanMatch === "exact" ? "exact" : "partial");
    params.set("page", String(Math.max(1, Number(page) || 1)));
    params.set("limit", String(Math.max(10, Math.min(Number(limit) || 30, 100))));
    return `/api/admin/users?${params.toString()}`;
  }

  function mergeAdminUserPage(users, append) {
    if (!append) return [...users];
    const merged = new Map(adminUsers.map((user) => [user.id, user]));
    users.forEach((user) => merged.set(user.id, user));
    return [...merged.values()];
  }

  function adminEntitlementLabelList(entitlements) {
    return (entitlements || []).map((item) => ({
      language_japanese_access: t('nav.japanese'),
      language_english_access: t('nav.english'),
      language_all_access: t('entitlement.allLanguages'),
      tools_access: t('nav.tools'),
      tools_batch_access: t('plans.batch'),
      temporary_share_access: t('share.temporary'),
      save_tool_config: t('entitlement.config'),
      finance_access: t('nav.finance'),
      notification_archive_access: t('userAdmin.notifications'),
      all_features_access: t('entitlement.features'),
    }[item] || item));
  }

  function adminEditSnapshot() {
    return JSON.stringify([
      $("adminEditUserId")?.value || "",
      $("adminMembershipAction")?.value || "grant",
      $("adminMembershipSelect")?.value || "trial_single_language",
      $("adminTrialLanguageSelect")?.value || "",
      $("adminMembershipStart")?.value || "",
      $("adminMembershipExpires")?.value || "",
      $("adminMembershipNote")?.value || "",
      Boolean($("adminPreserveJapanese")?.checked),
    ]);
  }

  function isAdminEditDirty() {
    if (!adminEditInitialSnapshot) return false;
    return adminEditSnapshot() !== adminEditInitialSnapshot;
  }

  function ensureAdminToolNameMap() {
    if (adminToolNameMap) return Promise.resolve(adminToolNameMap);
    return loadToolCatalogModule()
      .then((mod) => {
        const map = new Map();
        (mod?.TOOLS || []).forEach((tool) => {
          if (tool?.id) map.set(tool.id, tool.name || tool.id);
        });
        adminToolNameMap = map;
        return map;
      })
      .catch(() => null);
  }

  function openAdminDetailDrawer({ title, subtitle = "", bodyHtml = "", actionsHtml = "", onBind = null }) {
    const drawer = $("adminDetailDrawer");
    if (!drawer) return;
    if ($("adminDetailTitle")) $("adminDetailTitle").textContent = title || t('userAdmin.details');
    if ($("adminDetailSubtitle")) $("adminDetailSubtitle").textContent = subtitle || "";
    if ($("adminDetailBody")) $("adminDetailBody").innerHTML = bodyHtml;
    if ($("adminDetailActions")) $("adminDetailActions").innerHTML = actionsHtml;
    if ($("adminDetailStatus")) setInlineFeedback("adminDetailStatus", "idle", "");
    if (typeof onBind === "function") onBind(drawer);
    document.documentElement.dataset.rightDrawerOpen = "true";
    openModal("adminDetailDrawer");
  }

  const moderationModule = createRetryableImport(new URL("./moderation.js?release=20261221-aeris-v70-accounts", import.meta.url));
  async function showModeration() {
    const root = $("moderationRoot"), session = state.session;
    const valid = () => state.session === session && isAdmin();
    if (!valid()) return;
    try {
      const { loadModeration } = await moderationModule();
      if (valid()) await loadModeration({ root, api, apiGet, stepup: host.task27Ui.stepup, escapeHtml, valid });
    } catch { if (valid()) root.textContent = t('moderation.failed'); }
  }

  async function showPublicContentModeration() {
    try {
      const mod = await host.loadProfileModule();
      await mod.loadPublicContentModeration({ api, apiGet });
    } catch (error) {
      if ($("adminPublicContentList")) $("adminPublicContentList").textContent = error?.message || "";
    }
  }

  function switchAdminView(viewId, section, params) {
    const targetBtn = document.querySelector(`[data-admin-view="${viewId}"]`);
    if (!targetBtn || targetBtn.classList.contains("hidden")) return false;
    document.querySelectorAll("[data-admin-view]").forEach((item) => {
      const active = item === targetBtn;
      item.classList.toggle("active", active);
      item.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".admin-view").forEach((view) => view.classList.toggle("active", view.id === viewId));
    showSection?.(viewId, section, params);
    if (viewId !== "adminOverviewView" && $("operationsDashboard")?.open) clearOperations();
    refreshWorkspaceShell();
    if (viewId === "adminModerationView") void showModeration();
    if (viewId === "adminPublicContentView") void showPublicContentModeration();
    if (viewId === "adminFeedbackView") loadAdminFeedback();
    if (viewId === "adminEmailView") loadAdminEmailCenterFn?.();
    if (viewId === "adminObservabilityView") loadAdminObservabilityFn?.();
    if (viewId === "adminCostView") loadAdminCostControlFn?.();
    if (viewId === "adminFeatureFlagsView" && !document.querySelectorAll("#featureFlagSelect option").length) {
      void host.featureConsole?.load();
    }
    return true;
  }

  let loadAdminEmailCenterFn = null;
  let loadAdminObservabilityFn = null;
  let loadAdminCostControlFn = null;

  function renderAdminUsers(data = null, { append = false } = {}) {
    if (data && Array.isArray(data.users)) {
      adminUsers = mergeAdminUserPage(data.users, append);
      adminUserPage = {
        page: Number(data.page || 1),
        limit: Number(data.limit || 30),
        total: Number(data.total || 0),
        has_more: Boolean(data.has_more),
        query: String(data.query || ""),
        match: data.match === "exact" ? "exact" : "partial",
      };
      if (!$('adminMessageTargetSearch')?.value.trim()) adminMessageTargetUsers = [...adminUsers];
      if (!$('adminRoleUserSearch')?.value.trim()) adminRoleCandidateUsers = [...adminUsers];
    } else if (Array.isArray(data)) {
      adminUsers = data;
      adminUserPage = { ...adminUserPage, page: 1, total: data.length, has_more: false };
      if (!$('adminRoleUserSearch')?.value.trim()) adminRoleCandidateUsers = [...adminUsers];
    }
    const localFilter = $("adminUserFilter")?.value || "all";
    const visibleUsers = adminUsers.filter((user) => {
      if (localFilter === "paid") return Array.isArray(user.memberships) && user.memberships.length > 0;
      if (localFilter === "admin") return Boolean(user.is_admin || user.is_super_admin);
      if (localFilter === "banned") return Boolean(user.banned);
      return true;
    });
    const list = $("adminUserList");
    const count = $("adminUserCount");
    if (count) {
      const baseText = adminUserPage.query
        ? t('ops.users',{a:adminUserPage.total,b:adminUsers.length})
        : t('view.loaded',{total:adminUserPage.total,loaded:adminUsers.length});
      count.textContent = localFilter === "all" ? baseText : t('ops.filtered',{a:baseText,b:visibleUsers.length});
    }
    if (!adminUserPage.query) setAdminKpi("adminKpiUsers", adminUserPage.total);
    reconcileKeyedRows(list, visibleUsers, {
      key: user => user.id,
      signature: user => JSON.stringify([user, isSuperAdmin(), state.account?.id]),
      empty: `<p class="admin-empty-state">${adminUserPage.query || localFilter !== "all" ? t('ops.empty') : t('ops.noUsers')}</p>`,
      render: (user) => {
      const protectedUser = user.is_super_admin || user.id === state.account?.id;
      const roleLabel = user.is_super_admin ? t('plans.siteOwner') : user.is_admin ? t('global.adminDelegate') : t('home.basic');
      const roleTone = user.is_super_admin ? "owner" : user.is_admin ? "admin" : "user";
      const stateClass = user.banned ? "account-state-bad" : "account-state-good";
      const summary = accountMembershipSummary(user);
      const memberships = (user.memberships || []).map((item) => `${planDisplayName(item.plan_code,item.plan_name)}${item.is_lifetime ? ' · '+t('home.lifetime') : item.expires_at ? ' · '+t('entitlement.until',{time:formatLocalDateTime(item.expires_at)}) : ""}`).join("；") || t('entitlement.noPlan');
      const entitlements = adminEntitlementLabelList(user.entitlements).join(document.documentElement.lang==='en'?', ':'、') || t('home.available');
      const registeredAt = formatLocalDateTime(user.registered_at || user.created_at, t('ideas.unknown'));
      return `<article class="admin-user-card" data-user-id="${escapeHtml(user.id)}" ${protectedUser ? "" : 'data-row-clickable="true"'}>
      <div class="admin-user-identity">
        <div class="admin-user-head-line">
          <h2>${escapeHtml(user.username)}</h2>
          <span class="status-badge admin-role-badge" data-role-tone="${roleTone}">${escapeHtml(roleLabel)}</span>
          <span class="admin-status-inline ${stateClass}">${user.banned ? t('ops.banned') : t('global.ok')}</span>
        </div>
        <div class="admin-user-id-row">
          <code class="admin-user-id">${escapeHtml(user.id)}</code>
          <button class="button-ghost admin-copy-btn" type="button" data-copy-user-id="${escapeHtml(user.id)}" data-copy-label="${escapeHtml(t('global.copyId'))}">${escapeHtml(t('global.copyId'))}</button>
        </div>
      </div>
      <div class="admin-user-facts">
        <p><span>${escapeHtml(t('global.plan'))}</span><strong>${escapeHtml(summary.name)}</strong></p>
        <p><span>${escapeHtml(t('global.access'))}</span><span class="admin-fact-value">${escapeHtml(memberships)} · ${escapeHtml(entitlements)}</span></p>
      </div>
      <div class="admin-user-security">
        <p><span class="admin-field-name">${escapeHtml(t('global.registered'))}</span><time class="admin-last-login">${escapeHtml(registeredAt)}</time></p>
        <p><span class="admin-field-name">${escapeHtml(t('global.last'))}</span><time class="admin-last-login">${escapeHtml(formatLocalDateTime(user.last_login_at, t('global.never')))}</time></p>
      </div>
      <div class="action-row compact admin-user-actions">
        ${protectedUser ? "" : '<button class="button-secondary" type="button" data-user-wallet>'+escapeHtml(t('admin.walletOrders'))+'</button>'}
      <button class="button-secondary" data-admin-user-audit type="button">${escapeHtml(t('global.source'))}</button>
        <button class="button-secondary" data-admin-edit type="button" ${protectedUser ? `disabled title="${escapeHtml(t('global.protectedAccount'))}"` : ""}>${protectedUser ? t('global.protected') : t('global.manage')}</button>
      </div>
    </article>`;
      },
    });
    const loadMore = $("adminUserLoadMoreBtn");
    if (loadMore) {
      loadMore.classList.toggle("hidden", !adminUserPage.has_more);
      loadMore.disabled = false;
      loadMore.textContent = t('ops.more',{a:Math.max(0, adminUserPage.total - adminUsers.length)});
    }
    renderAdminMessageTargets();
    if (adminRoleState) renderAdminRoles();
  }

  async function loadAdminUsers({ page = 1, append = false } = {}) {
    const list = $("adminUserList");
    const loadMore = $("adminUserLoadMoreBtn");
    const sequence = ++adminUserSearchSequence;
    if (adminUserSearchAbortController) adminUserSearchAbortController.abort();
    adminUserSearchAbortController = typeof AbortController === "function" ? new AbortController() : null;
    const query = $("adminUserSearch")?.value.trim() || "";
    const match = $("adminUserMatch")?.value || "partial";
    list?.setAttribute("aria-busy", "true");
    if (loadMore) {
      loadMore.disabled = true;
      loadMore.textContent = t('view.loading');
    }
    try {
      const data = await apiGet(adminUsersQueryPath({ page, query, match }), adminUserSearchAbortController ? { signal: adminUserSearchAbortController.signal } : {});
      if (sequence !== adminUserSearchSequence) return;
      renderAdminUsers(data, { append });
      $("adminError").textContent = "";
    } catch (error) {
      if (error?.name === "AbortError" || error?.code === "request_aborted") return;
      if (sequence !== adminUserSearchSequence) return;
      $("adminError").textContent = error.message;
      if (!adminUsers.length) list.innerHTML = `<p class="admin-empty-state">${escapeHtml(error.message)}</p>`;
    } finally {
      if (sequence !== adminUserSearchSequence) return;
      list?.setAttribute("aria-busy", "false");
      if (loadMore && loadMore.disabled) {
        loadMore.disabled = false;
        loadMore.textContent = t('ops.reload');
      }
    }
  }

  function markAdminUserSearchPending() {
    adminUserSearchSequence += 1;
    if (adminUserSearchAbortController) {
      adminUserSearchAbortController.abort();
      adminUserSearchAbortController = null;
    }
    const list = $("adminUserList");
    if (list) {
      list.setAttribute("aria-busy", "true");
    }
    if ($("adminUserCount")) $("adminUserCount").textContent = t('ops.searching');
    const loadMore = $("adminUserLoadMoreBtn");
    if (loadMore) loadMore.classList.add("hidden");
  }

  function rechargeTone(status) {
    if (["activated", "approved"].includes(status)) return "success";
    if (["pending", "pending_payment", "user_paid", "processing"].includes(status)) return "pending";
    if (status === "rejected") return "error";
    return "neutral";
  }

  function processRechargeRequest(request, action, triggerBtn = null) {
    if (!request || request.status !== "user_paid") return;
    const amountText = `${(Number(request.amount_cents || 0) / 100).toFixed(2)} ${request.currency || "CNY"}`;
    const planName = request.plan_name || membershipLabel(request.plan_code || request.plan);
    const summary = action === "approve"
      ? t('ops.accept',{a:request.username,b:amountText,c:planName})
      : t('ops.reject',{a:request.username,b:amountText,c:planName,d:request.order_number || request.id});
    askConfirmation(
      summary,
      ({ confirmButton } = {}) => withInteractionFeedback(
        confirmButton || triggerBtn,
        `admin-recharge-${action}`,
        async () => {
          await api("/api/admin/recharge/process", {
            request_id: request.id,
            action,
            admin_note: action === "approve" ? "管理员人工核对付款通过" : "管理员人工核对未通过",
          });
          await loadAdminData();
          closeModal("adminDetailDrawer", true);
          host.showAchievementToast(action === "approve" ? t('ops.approved') : t('ops.declined'), {
            tone: action === "approve" ? "success" : "info",
            dedupeKey: `admin:recharge:${request.id}`,
          });
        },
      ),
    );
  }

  function refundRechargeRequest(request, triggerBtn = null) {
    if (!request || request.status !== "approved" || request.refunded) return;
    const amountText = `${(Number(request.amount_cents || 0) / 100).toFixed(2)} ${request.currency || "CNY"}`;
    const planName = request.plan_name || membershipLabel(request.plan_code || request.plan);
    askConfirmation(
      t('ops.refund',{a:request.username,b:request.order_number || request.id,c:amountText,d:planName}),
      ({ confirmButton } = {}) => withInteractionFeedback(
        confirmButton || triggerBtn,
        "admin-recharge-refund",
        async () => {
          await api("/api/admin/recharge/refund", {
            request_id: request.id,
            reason: `管理员登记退款（${request.order_number || request.id}）`,
          });
          await loadAdminData();
          closeModal("adminDetailDrawer", true);
          host.showAchievementToast(t('ops.refunded'), {
            tone: "info",
            dedupeKey: `admin:refund:${request.id}`,
          });
        },
      ),
    );
  }

  async function openAdminMembershipAudit(userId) {
    if (!userId) return;
    try {
      const data = await apiGet(`/api/admin/membership/consistency?user_id=${encodeURIComponent(userId)}`);
      const detail = data?.user_detail;
      const acc = detail?.account || {};
      const memberships = Array.isArray(detail?.memberships) ? detail.memberships : [];
      const overrides = Array.isArray(detail?.overrides) ? detail.overrides : [];
      const orders = Array.isArray(detail?.orders) ? detail.orders : [];
      const refunds = Array.isArray(detail?.refunds) ? detail.refunds : [];
      const audits = Array.isArray(detail?.audit_logs) ? detail.audit_logs : [];
      const sourceLabelMap = {
        cloudflare_d1: t('ops.authority'),
        recharge: t('ops.fulfillment'),
        payment_order: t('ops.fulfillment'),
        manual_grant: t('ops.granted'),
        admin: t('ops.manual'),
        migration_import: t('ops.migration'),
        trial: t('ops.trial'),
      };
      const statusLabelMap = {
        active: t('ops.active'),
        expired: t('moderation.expired'),
        revoked: t('ops.revoked'),
        refunded: t('ops.settled'),
      };
      const labelOfSource = (raw) => sourceLabelMap[String(raw || "")] || String(raw || t('ops.unspecified'));
      const labelOfStatus = (raw) => statusLabelMap[String(raw || "")] || String(raw || "-");
      const bodyHtml = `
      <section class="admin-editor-section">
        <dl class="admin-detail-dl admin-detail-kv-grid">
          <dt>${escapeHtml(t('ops.plans'))}</dt><dd><strong>${escapeHtml(acc.membership_summary?.label || membershipLabel(acc.membership))}</strong> · <span class="admin-detail-source">${escapeHtml(labelOfSource(acc.membership_source || "cloudflare_d1"))}</span></dd>
          <dt>${escapeHtml(t('ops.access'))}</dt><dd>${escapeHtml(adminEntitlementLabelList(acc.entitlements).join("、") || t('ops.basic'))}</dd>
          ${Array.isArray(acc.revoked_entitlements) && acc.revoked_entitlements.length ? `<dt>${escapeHtml(t('ops.restrictions'))}</dt><dd class="admin-detail-revoked">${escapeHtml(adminEntitlementLabelList(acc.revoked_entitlements).join("、"))}</dd>` : ""}
        </dl>
      </section>
      <section class="admin-editor-section">
        <h3>${escapeHtml(t('ops.sourcePeriod', {a:memberships.length}))}</h3>
        ${memberships.length ? `<ol class="admin-detail-timeline">${memberships.map((m) => `<li><strong>${escapeHtml(m.plan_name || membershipLabel(m.plan_code))}</strong> · <span class="status-badge" data-tone="${m.status === "active" ? "ok" : "neutral"}">${escapeHtml(labelOfStatus(m.status))}</span> · <span>${escapeHtml(labelOfSource(m.source))}</span><time>${m.is_lifetime ? t('global.validForever') : `${escapeHtml(formatLocalDateTime(m.starts_at))} ~ ${escapeHtml(formatLocalDateTime(m.expires_at))}`}</time><p>${escapeHtml(m.source_ref ? t('ops.related',{a:m.source_ref}) : "")}${m.created_by ? t('ops.operator',{a:escapeHtml(m.created_by)}) : ""}</p></li>`).join("")}</ol>` : `<p class="meta-line">${escapeHtml(t('ops.noPlans'))}</p>`}
      </section>
      ${refunds.length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.refundLog', {a:refunds.length}))}</h3><ol class="admin-detail-timeline">${refunds.map((r) => `<li><strong>${escapeHtml(t('ops.order', {a:r.order_number||r.payment_order_id}))}</strong> · <span>${(Number(r.refund_amount_cents ?? r.refund_cents ?? 0) / 100).toFixed(2)} ${escapeHtml(r.currency || "CNY")}</span><time>${escapeHtml(formatLocalDateTime(r.refunded_at || r.created_at))}</time><p>${escapeHtml([r.actor_username ? t('ops.handler',{a:r.actor_username}) : "", r.reason].filter(Boolean).join(" · "))}</p></li>`).join("")}</ol></section>` : ""}
      ${overrides.length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.overrides', {a:overrides.length}))}</h3><ul class="admin-cost-catalog-list">${overrides.map((ov) => `<li>${escapeHtml(entitlementLabel(ov.entitlement_code))}（<code>${escapeHtml(ov.entitlement_code)}</code>）：<strong>${ov.allowed ? t('ops.grant') : t('ops.revoke')}</strong> · ${escapeHtml(ov.updated_by || "-")} · ${escapeHtml(ov.note || t('ops.noNote'))}</li>`).join("")}</ul></section>` : ""}
      ${orders.length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.recent', {a:orders.length}))}</h3><ul class="admin-cost-catalog-list">${orders.slice(0, 10).map((o) => `<li><code>${escapeHtml(o.order_number)}</code> · ${escapeHtml(rechargeStatusLabel(o.status))}${o.refunded ? t('ops.returned') : ""} · ${(Number(o.amount_cents || 0) / 100).toFixed(2)} ${escapeHtml(o.currency)}</li>`).join("")}</ul></section>` : ""}
      ${audits.length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.changes', {a:audits.length}))}</h3><ol class="admin-detail-timeline">${audits.slice(0, 10).map((a) => `<li><strong>${escapeHtml(a.action)}</strong><time>${escapeHtml(formatLocalDateTime(a.created_at))}</time><p>${escapeHtml([a.actor_username, a.note].filter(Boolean).join(" · "))}</p></li>`).join("")}</ol></section>` : ""}
    `;
      openAdminDetailDrawer({
        title: t('ops.reconcile',{a:acc.username || userId}),
        subtitle: t('ops.source'),
        bodyHtml,
      });
    } catch (error) {
      host.showAchievementToast(error?.message || t('ops.unavailable'), { tone: "error" });
    }
  }

  async function runAdminMembershipConsistencyCheck() {
    const el = $("adminConsistencySummary");
    if (el) el.textContent = t('ops.audit');
    try {
      const data = await apiGet("/api/admin/membership/consistency");
      const s = data?.summary || {};
      const ok = Number(s.issue_count || 0) === 0;
      if (el) {
        el.textContent = ok
          ? t('ops.pass',{a:s.finance_notification_isolation_ok ? t('ops.ok') : t('ops.issue'),b:Number(s.refund_count || 0)})
          : t('ops.issues',{a:s.issue_count,b:s.duplicate_lifetime_memberships || 0,c:s.duplicate_fulfillments || 0,d:s.orphan_approved_orders || 0,e:s.lifetime_expiry_anomalies || 0});
      }
      host.showAchievementToast(ok ? t('ops.consistent') : t('ops.alert',{a:s.issue_count}), {
        tone: ok ? "success" : "warn",
      });
    } catch (error) {
      if (el) el.textContent = error?.message || t('ops.failure');
    }
  }

  function openAdminRechargeDetail(requestId) {
    const request = adminRechargeRequests.find((item) => item.id === requestId);
    if (!request) return;
    const amountText = `${(Number(request.amount_cents || 0) / 100).toFixed(2)} ${request.currency || "CNY"}`;
    const planName = request.plan_name || membershipLabel(request.plan_code || request.plan);
    const statusTone = rechargeTone(request.status);
    const historyRows = Array.isArray(request.history) ? request.history : [];
    const bodyHtml = `
    <section class="admin-editor-section">
      <div class="admin-detail-kv-head">
        <span class="admin-request-badge" data-tone="${statusTone}">${escapeHtml(rechargeStatusLabel(request.status))}${request.refunded ? t('ops.returned') : ""}</span>
        <strong class="admin-detail-amount">${escapeHtml(amountText)}</strong>
      </div>
      ${request.status === "user_paid" ? `<p class="admin-review-warning">${escapeHtml(t('ops.caution'))}</p>` : ""}
      ${request.refunded ? `<p class="admin-review-warning">${escapeHtml(t('ops.refundRecord', {a:request.refund_reason||t('ops.registered'),b:request.refunded_by||'-',c:formatLocalDateTime(request.refunded_at)}))}</p>` : ""}
      <dl class="admin-detail-dl">
        <dt>${escapeHtml(t('billing.id'))}</dt>
        <dd class="admin-detail-copy-row"><code>${escapeHtml(request.order_number || request.id)}</code><button class="button-ghost admin-copy-btn" type="button" data-detail-copy="${escapeHtml(request.order_number || request.id)}" data-copy-label="${escapeHtml(t('ops.copy'))}">${escapeHtml(t('ops.copy'))}</button></dd>
        <dt>${escapeHtml(t('ops.id'))}</dt>
        <dd><code>${escapeHtml(request.id)}</code></dd>
        <dt>${escapeHtml(t('ops.applicant'))}</dt>
        <dd>${escapeHtml(request.username)}（<code>${escapeHtml(request.user_id || "-")}</code>）</dd>
        <dt>${escapeHtml(t('ops.targetPlan'))}</dt>
        <dd>${escapeHtml(planName)}（<code>${escapeHtml(request.plan_code || request.plan || "-")}</code>）</dd>
        <dt>${escapeHtml(t('billing.payment'))}</dt>
        <dd>${escapeHtml(paymentMethodLabel(request.payment_method))}</dd>
        <dt>${escapeHtml(t('billing.note'))}</dt>
        <dd class="admin-detail-copy-row"><span>${escapeHtml(request.payment_note || "-")}</span>${request.payment_note ? `<button class="button-ghost admin-copy-btn" type="button" data-detail-copy="${escapeHtml(request.payment_note)}" data-copy-label="${escapeHtml(t('ops.copyNote'))}">${escapeHtml(t('ops.copyNote'))}</button>` : ""}</dd>
        <dt>${escapeHtml(t('ops.created'))}</dt>
        <dd>${escapeHtml(formatLocalDateTime(request.requested_at, t('ideas.unknown')))}</dd>
        <dt>${escapeHtml(t('ops.declared'))}</dt>
        <dd>${escapeHtml(formatLocalDateTime(request.user_confirmed_at, t('ops.undeclared')))}</dd>
        <dt>${escapeHtml(t('billing.expiry'))}</dt>
        <dd>${escapeHtml(formatLocalDateTime(request.expires_at, t('common.none')))}</dd>
        <dt>${escapeHtml(t('ops.processed'))}</dt>
        <dd>${escapeHtml(formatLocalDateTime(request.handled_at, t('ops.waiting')))}</dd>
        ${request.handled_by_username ? `<dt>${escapeHtml(t('ops.reviewer'))}</dt><dd>${escapeHtml(request.handled_by_username)}</dd>` : ""}
        ${request.admin_note ? `<dt>${escapeHtml(t('ops.reviewNote'))}</dt><dd>${escapeHtml(request.admin_note)}</dd>` : ""}
      </dl>
    </section>
    ${historyRows.length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.states'))}</h3><ol class="admin-detail-timeline">${historyRows.map((entry) => `<li><strong>${escapeHtml(rechargeStatusLabel(entry.to_status || entry.status))}</strong><time>${escapeHtml(formatLocalDateTime(entry.created_at))}</time><p>${escapeHtml([entry.actor_username, entry.note].filter(Boolean).join(" · ") || t('ops.systemRecord'))}</p></li>`).join("")}</ol></section>` : ""}
  `;
    const actionsHtml = request.status === "user_paid"
      ? `<button class="primary" type="button" data-detail-recharge-approve>${escapeHtml(t('ops.approve'))}</button><button class="danger-button" type="button" data-detail-recharge-reject>${escapeHtml(t('ops.deny'))}</button>`
      : (request.status === "approved" && !request.refunded
        ? `<button class="danger-button" type="button" data-detail-recharge-refund>${escapeHtml(t('ops.adjust'))}</button>`
        : "");
    openAdminDetailDrawer({
      title: t('ops.order',{a:request.order_number || request.id}),
      subtitle: `${request.username} · ${planName}`,
      bodyHtml,
      actionsHtml,
      onBind: (drawer) => {
        drawer.querySelectorAll("[data-detail-copy]").forEach((btn) => {
          btn.addEventListener("click", () => copyTextWithFeedback(btn.dataset.detailCopy, btn));
        });
        drawer.querySelector("[data-detail-recharge-approve]")?.addEventListener("click", (ev) => processRechargeRequest(request, "approve", ev.currentTarget));
        drawer.querySelector("[data-detail-recharge-reject]")?.addEventListener("click", (ev) => processRechargeRequest(request, "reject", ev.currentTarget));
        drawer.querySelector("[data-detail-recharge-refund]")?.addEventListener("click", (ev) => refundRechargeRequest(request, ev.currentTarget));
      },
    });
  }

  function renderAdminRecharge(requests = null) {
    if (Array.isArray(requests)) adminRechargeRequests = requests;
    const pendingCount = adminRechargeRequests.filter((item) => item?.status === "user_paid").length;
    setAdminKpi("adminKpiRecharge", pendingCount);
    const badge = $("adminRechargeBadge");
    if (badge) {
      badge.textContent = pendingCount > 0 ? String(pendingCount) : "";
      badge.classList.toggle("hidden", pendingCount <= 0);
    }
    const statusFilter = $("adminRechargeStatusFilter")?.value || "all";
    const query = ($("adminRechargeSearch")?.value || "").trim().toLowerCase();
    const filtered = adminRechargeRequests
      .filter((item) => {
        if (statusFilter === "user_paid") return item.status === "user_paid";
        if (statusFilter === "pending_payment") return item.status === "pending_payment" || item.status === "pending";
        if (statusFilter === "activated") return item.status === "activated" || item.status === "approved";
        if (statusFilter === "rejected") return item.status === "rejected";
        if (statusFilter === "closed") return ["cancelled", "expired"].includes(item.status);
        return true;
      })
      .filter((item) => {
        if (!query) return true;
        const haystack = [item.order_number, item.id, item.username, item.user_id, item.payment_note, item.plan_name, item.plan_code]
          .filter(Boolean).join(" ").toLowerCase();
        return haystack.includes(query);
      })
      .sort((left, right) => {
        const leftPending = left?.status === "user_paid" ? 0 : 1;
        const rightPending = right?.status === "user_paid" ? 0 : 1;
        return leftPending - rightPending;
      });
    const countEl = $("adminRechargeCount");
    if (countEl) {
      countEl.textContent = filtered.length === adminRechargeRequests.length
        ? t('ops.total',{a:adminRechargeRequests.length,b:pendingCount})
        : t('ops.showing',{a:filtered.length,b:adminRechargeRequests.length,c:pendingCount});
    }
    const list = $("adminRechargeList");
    list.innerHTML = filtered.map((request) => {
      const statusTone = rechargeTone(request.status);
      const orderNum = request.order_number || request.id;
      const amountText = `${(Number(request.amount_cents || 0) / 100).toFixed(2)} ${request.currency || "CNY"}`;
      return `<article class="admin-user-card admin-recharge-card" data-request-id="${escapeHtml(request.id)}" data-row-clickable="true">
    <div class="admin-user-identity">
      <div class="admin-user-head-line"><h2>${escapeHtml(request.username)}</h2></div>
      <div class="admin-user-id-row">
        <code class="admin-user-id">${escapeHtml(orderNum)}</code>
        <button class="button-ghost admin-copy-btn" type="button" data-copy-order-id="${escapeHtml(orderNum)}" data-copy-label="${escapeHtml(t('ops.copy'))}">${escapeHtml(t('ops.copy'))}</button>
      </div>
      <p class="admin-last-login">${escapeHtml(t('ops.applied', {a:formatLocalDateTime(request.requested_at,t('ideas.unknown'))}))}</p>
    </div>
    <div class="admin-user-facts">
      <p><span>${escapeHtml(t('ops.plan'))}</span><strong>${escapeHtml(request.plan_name || membershipLabel(request.plan_code || request.plan))}</strong></p>
      <p><span>${escapeHtml(t('ops.payment'))}</span><span class="admin-fact-value">${escapeHtml(paymentMethodLabel(request.payment_method))} · <strong class="admin-amount-mono">${escapeHtml(amountText)}</strong></span></p>
      <p><span>${escapeHtml(t('ledger.note'))}</span><span class="admin-fact-value admin-truncate">${escapeHtml(request.payment_note || "-")}</span></p>
    </div>
    <div class="admin-request-status">
      <div class="admin-request-status-heading"><strong class="admin-request-badge" data-tone="${statusTone}">${escapeHtml(rechargeStatusLabel(request.status))}</strong></div>
      ${request.user_confirmed_at ? `<div class="admin-request-confirmed"><span>${escapeHtml(t('ops.declared'))}</span><time datetime="${escapeHtml(request.user_confirmed_at)}">${escapeHtml(formatLocalDateTime(request.user_confirmed_at))}</time></div>` : `<span class="meta-line">${escapeHtml(t('ops.notReported'))}</span>`}
    </div>
    <div class="action-row compact admin-user-actions">
      <button class="button-ghost" data-recharge-detail type="button">${escapeHtml(t('common.details'))}</button>
      ${request.status === "user_paid" ? `<button class="primary" data-recharge-approve type="button">${escapeHtml(t('ops.activate'))}</button><button class="button-ghost danger-text" data-recharge-reject type="button">${escapeHtml(t('ops.refuse'))}</button>` : ""}
    </div>
  </article>`;
    }).join("") || `<p class="admin-empty-state">${adminRechargeRequests.length ? t('ops.noOrders') : t('ops.noRequests')}</p>`;
    list.querySelectorAll("[data-copy-order-id]").forEach((btn) => btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      copyTextWithFeedback(btn.dataset.copyOrderId, btn);
    }));
    list.querySelectorAll("[data-recharge-detail]").forEach((btn) => btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openAdminRechargeDetail(btn.closest("[data-request-id]").dataset.requestId);
    }));
    list.querySelectorAll("[data-recharge-approve], [data-recharge-reject]").forEach((button) => button.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const requestId = button.closest("[data-request-id]").dataset.requestId;
      const request = adminRechargeRequests.find((item) => item.id === requestId);
      const action = button.hasAttribute("data-recharge-approve") ? "approve" : "reject";
      processRechargeRequest(request, action, button);
    }));
  }

  function isHighRiskAuditAction(action) {
    return ["admin_delete", "ban", "password_reset", "admin_role_change", "admin_role_revoke", "feature_flag_kill_switch"].includes(String(action || ""));
  }

  function openAdminAuditDetail(index) {
    const log = adminAuditLogs[index];
    if (!log) return;
    const success = log.success !== false && Number(log.success ?? 1) !== 0;
    const target = log.target_username || log.target_label || log.target_id || "-";
    const bodyHtml = `
    <section class="admin-editor-section">
      <div class="admin-detail-kv-head">
        <span class="status-badge" data-tone="${success ? "success" : "error"}">${success ? t('ops.succeeded') : t('ops.operationFailed')}</span>
        ${isHighRiskAuditAction(log.action) ? `<span class="status-badge" data-tone="error">${escapeHtml(t('ops.risk'))}</span>` : ""}
      </div>
      <dl class="admin-detail-dl">
        <dt>${escapeHtml(t('ops.type'))}</dt><dd><code>${escapeHtml(log.action || "-")}</code></dd>
        <dt>${escapeHtml(t('ops.time'))}</dt><dd>${escapeHtml(formatLocalDateTime(log.created_at, t('ideas.unknown')))}</dd>
        <dt>${escapeHtml(t('ops.actor'))}</dt><dd>${escapeHtml(log.actor_username || "-")}（${escapeHtml(log.actor_role === "super_admin" ? t('plans.siteOwner') : log.actor_role === "admin" ? t('global.adminDelegate') : log.actor_role || "-")}）</dd>
        <dt>${escapeHtml(t('ops.target'))}</dt><dd>${escapeHtml(target)}</dd>
        <dt>${escapeHtml(t('ops.error'))}</dt><dd>${escapeHtml(log.note || log.error_code || t('common.none'))}</dd>
        <dt>${escapeHtml(t('ops.request'))}</dt><dd><code>${escapeHtml(log.request_id || t('common.none'))}</code></dd>
      </dl>
    </section>
    ${log.before && Object.keys(log.before).length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.before'))}</h3><pre class="admin-detail-json">${escapeHtml(JSON.stringify(log.before, null, 2))}</pre></section>` : ""}
    ${log.after && Object.keys(log.after).length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.after'))}</h3><pre class="admin-detail-json">${escapeHtml(JSON.stringify(log.after, null, 2))}</pre></section>` : ""}
  `;
    openAdminDetailDrawer({
      title: t('ops.log',{a:log.action || t('ops.unknownAction')}),
      subtitle: t('ops.readonly',{a:formatLocalDateTime(log.created_at, t('ideas.unknown'))}),
      bodyHtml,
    });
  }

  function renderAdminAudit(logs = null) {
    if (Array.isArray(logs)) adminAuditLogs = logs;
    setAdminKpi("adminKpiAudit", adminAuditLogs.length);
    const query = ($("adminAuditSearch")?.value || "").trim().toLowerCase();
    const resultFilter = $("adminAuditResultFilter")?.value || "all";
    const filtered = adminAuditLogs.map((log, idx) => ({ log, idx })).filter(({ log }) => {
      const success = log.success !== false && Number(log.success ?? 1) !== 0;
      if (resultFilter === "success" && !success) return false;
      if (resultFilter === "failed" && success) return false;
      if (!query) return true;
      const text = [log.action, log.actor_username, log.target_username, log.target_label, log.target_id, log.note, log.error_code, log.request_id]
        .filter(Boolean).join(" ").toLowerCase();
      return text.includes(query);
    });
    const countEl = $("adminAuditCount");
    if (countEl) {
      countEl.textContent = filtered.length === adminAuditLogs.length
        ? t('ops.recentAudit',{a:adminAuditLogs.length})
        : t('ops.filteredAudit',{a:adminAuditLogs.length,b:filtered.length});
    }
    const list = $("adminAuditList");
    list.innerHTML = filtered.map(({ log, idx }) => {
      const success = log.success !== false && Number(log.success ?? 1) !== 0;
      const highRisk = isHighRiskAuditAction(log.action);
      const target = log.target_username || log.target_label || log.target_id || "-";
      const detail = log.note || log.error_code || (log.after && Object.keys(log.after).length ? JSON.stringify(log.after) : t('ops.noNote'));
      return `<article class="admin-log-card admin-audit-card ${highRisk ? "is-high-risk" : ""}" data-audit-idx="${idx}" data-row-clickable="true">
      <div class="admin-log-col-primary">
        <div class="admin-log-action-line"><strong>${escapeHtml(log.action)}</strong>${highRisk ? `<span class="admin-risk-tag">${escapeHtml(t('ops.sensitive'))}</span>` : ""}</div>
        <time>${escapeHtml(formatLocalDateTime(log.created_at))}</time>
      </div>
      <div class="admin-log-col-actor"><p>${escapeHtml(t('ops.actorDetail', {a:log.actor_username||'-',b:log.actor_role==='super_admin'?t('plans.siteOwner'):log.actor_role==='admin'?t('search.administrator'):'-'}))}</p><p class="meta-line">${escapeHtml(t('ops.object', {a:target}))}</p></div>
      <div class="admin-log-col-detail">
        <div class="admin-log-detail-top">
          <p class="admin-truncate"><span class="status-badge" data-tone="${success ? "success" : "error"}">${success ? t('ops.success') : t('ops.fail')}</span> ${escapeHtml(detail)}</p>
          <button class="button-ghost admin-row-detail-btn" type="button" data-audit-detail="${idx}">${escapeHtml(t('common.details'))}</button>
        </div>
        ${log.request_id ? `<p class="meta-line">${escapeHtml(t('ops.requestId', {a:log.request_id}))}</p>` : ""}
      </div>
    </article>`;
    }).join("") || `<p class="admin-empty-state">${adminAuditLogs.length ? t('ops.emptyAudit') : t('ops.noAudit')}</p>`;
    list.querySelectorAll("[data-audit-detail]").forEach((btn) => btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openAdminAuditDetail(Number(btn.dataset.auditDetail));
    }));
  }

  function summarizeUserAgent(ua) {
    const raw = String(ua || "").trim();
    if (!raw) return t('ops.browser');
    if (raw.includes("Thewyj-Android")) return t('ops.android',{a:raw.slice(0, 32)});
    return raw.length > 72 ? `${raw.slice(0, 72)}…` : raw;
  }

  function openAdminLoginDetail(index) {
    const log = adminLoginLogs[index];
    if (!log) return;
    const success = Boolean(log.success);
    const source = { cloudflare_pages: t('ops.proxy'), cloudflare: "Cloudflare", direct: t('ops.direct') }[log.source] || log.source || t('ops.unspecified');
    openAdminDetailDrawer({
      title: t('ops.loginDetail',{a:log.username || t('ops.anonymous')}),
      subtitle: `${host.adminFormatters.loginReasonLabel(log.reason)} · ${formatLocalDateTime(log.created_at, t('ideas.unknown'))}`,
      bodyHtml: `<section class="admin-editor-section">
      <div class="admin-detail-kv-head"><span class="status-badge" data-tone="${success ? "success" : "error"}">${success ? t('ops.loginOk') : t('ops.loginFailed')}</span></div>
      <dl class="admin-detail-dl">
        <dt>${escapeHtml(t('ops.user'))}</dt><dd>${escapeHtml(log.username || t('ops.anonymous'))}</dd>
        <dt>${escapeHtml(t('ops.result'))}</dt><dd>${escapeHtml(host.adminFormatters.loginReasonLabel(log.reason))}</dd>
        <dt>${escapeHtml(t('ledger.time'))}</dt><dd>${escapeHtml(formatLocalDateTime(log.created_at, t('ideas.unknown')))}</dd>
        <dt>${escapeHtml(t('ops.ip'))}</dt><dd><code>${escapeHtml(log.ip_address || t('ideas.unknown'))}</code></dd>
        <dt>${escapeHtml(t('ops.location'))}</dt><dd>${escapeHtml(host.adminFormatters.loginLocationLabel(log))}</dd>
        <dt>${escapeHtml(t('ops.connection'))}</dt><dd>${escapeHtml(source)}</dd>
        <dt>${escapeHtml(t('ops.agent'))}</dt><dd><pre class="admin-detail-json">${escapeHtml(log.user_agent || t('ops.notLogged'))}</pre></dd>
      </dl>
    </section>`,
    });
  }

  function renderAdminLoginLogs(logs = null) {
    if (Array.isArray(logs)) adminLoginLogs = logs;
    const failedCount = adminLoginLogs.filter((log) => !log?.success).length;
    setAdminKpi("adminKpiLoginFailed", failedCount);
    const query = ($("adminLoginSearch")?.value || "").trim().toLowerCase();
    const resultFilter = $("adminLoginResultFilter")?.value || "all";
    const filtered = adminLoginLogs.map((log, idx) => ({ log, idx })).filter(({ log }) => {
      const success = Boolean(log.success);
      if (resultFilter === "success" && !success) return false;
      if (resultFilter === "failed" && success) return false;
      if (!query) return true;
      const text = [log.username, log.ip_address, host.adminFormatters.loginLocationLabel(log), log.user_agent, log.reason, log.source]
        .filter(Boolean).join(" ").toLowerCase();
      return text.includes(query);
    });
    const countEl = $("adminLoginCount");
    if (countEl) {
      countEl.textContent = filtered.length === adminLoginLogs.length
        ? t('ops.recentLogin',{a:adminLoginLogs.length,b:failedCount})
        : t('ops.filteredAudit',{a:adminLoginLogs.length,b:filtered.length});
    }
    const list = $("adminLoginList");
    list.innerHTML = filtered.map(({ log, idx }) => {
      const success = Boolean(log.success);
      const username = log.username || t('ops.anonymous');
      const source = { cloudflare_pages: t('ops.proxy'), cloudflare: "Cloudflare", direct: t('ops.direct') }[log.source] || log.source || t('ops.unspecified');
      return `<article class="admin-log-card admin-login-card" data-login-idx="${idx}" data-row-clickable="true">
      <div><strong class="${success ? "login-success" : "login-failed"}">${escapeHtml(username)} · ${escapeHtml(host.adminFormatters.loginReasonLabel(log.reason))}</strong><time>${escapeHtml(formatLocalDateTime(log.created_at))}</time></div>
      <p class="admin-login-location">${escapeHtml(t('ops.origin', {a:host.adminFormatters.loginLocationLabel(log),b:log.ip_address||t('ideas.unknown'),c:source}))}</p>
      <div class="admin-log-detail-top">
        <p class="admin-login-agent">${escapeHtml(t('ops.device', {a:summarizeUserAgent(log.user_agent)}))}</p>
        <button class="button-ghost admin-row-detail-btn" type="button" data-login-detail="${idx}">${escapeHtml(t('ops.environment'))}</button>
      </div>
    </article>`;
    }).join("") || `<p class="admin-empty-state">${adminLoginLogs.length ? t('ops.emptyLogins') : t('ops.noLogins')}</p>`;
    list.querySelectorAll("[data-login-detail]").forEach((btn) => btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openAdminLoginDetail(Number(btn.dataset.loginDetail));
    }));
  }

  function renderAdminToolStats(tools = null) {
    if (Array.isArray(tools)) adminToolStats = tools;
    if (!adminToolNameMap && adminToolStats.length) {
      void ensureAdminToolNameMap().then((map) => {
        if (map && $("adminToolStatsView")?.classList.contains("active")) renderAdminToolStats();
      });
    }
    const query = ($("adminToolStatsSearch")?.value || "").trim().toLowerCase();
    const sortMode = $("adminToolStatsSort")?.value || "uses";
    const maxUses = Math.max(1, ...adminToolStats.map((item) => Number(item.uses || 0)));
    const rows = adminToolStats
      .filter((item) => {
        if (!query) return true;
        const friendly = adminToolNameMap?.get(item.tool_id) || "";
        return String(item.tool_id || "").toLowerCase().includes(query) || friendly.toLowerCase().includes(query);
      })
      .slice()
      .sort((left, right) => {
        if (sortMode === "users") return Number(right.users || 0) - Number(left.users || 0) || Number(right.uses || 0) - Number(left.uses || 0);
        if (sortMode === "recent") return String(right.last_used_at || "").localeCompare(String(left.last_used_at || ""));
        return Number(right.uses || 0) - Number(left.uses || 0);
      });
    const countEl = $("adminToolStatsCount");
    if (countEl) {
      countEl.textContent = rows.length === adminToolStats.length
        ? t('ops.tools',{a:adminToolStats.length})
        : t('ops.visible',{a:rows.length,b:adminToolStats.length});
    }
    const list = $("adminToolStatsList");
    list.innerHTML = rows.map((item) => {
      const uses = Number(item.uses || 0);
      const pct = Math.max(2, Math.round((uses / maxUses) * 100));
      const displayName = adminToolNameMap?.get(item.tool_id);
      return `<article class="admin-log-card admin-tool-stat-card">
      <div class="admin-log-col-primary">
        <strong>${escapeHtml(displayName || item.tool_id)}</strong>
        ${displayName ? `<code class="admin-tool-id-code">${escapeHtml(item.tool_id)}</code>` : ""}
      </div>
      <div class="admin-log-col-metrics">
        <div class="admin-tool-metrics-row">
          <span class="admin-tool-uses-num">${escapeHtml(t('ops.times', {a:uses}))}</span>
          <span class="meta-line">${escapeHtml(t('ops.people', {a:item.users||0}))}</span>
        </div>
        <div class="admin-tool-bar" aria-hidden="true"><span class="admin-tool-bar-fill" data-tool-stat-percent="${pct}"></span></div>
      </div>
      <p class="admin-log-col-time">${escapeHtml(t('ops.last', {a:formatLocalDateTime(item.last_used_at,t('common.none'))}))}</p>
    </article>`;
    }).join("") || `<p class="admin-empty-state">${adminToolStats.length ? t('ops.emptyStats') : t('ops.noUsage')}</p>`;
    for (const fill of list.querySelectorAll(".admin-tool-bar-fill")) {
      fill.style.width = `${fill.dataset.toolStatPercent}%`;
    }
  }

  function updateAdminMessageLivePreview() {
    const titleEl = $("adminMessagePreviewTitle");
    const bodyEl = $("adminMessagePreviewBody");
    const typeEl = $("adminMessagePreviewType");
    const metaEl = $("adminMessagePreviewMeta");
    const summaryEl = $("adminMessageSelectedSummary");
    if (!titleEl || !bodyEl) return;
    const scope = $("adminMessageScope")?.value || "single";
    const channel = $("adminMessageChannel")?.value || "broadcast";
    const msgType = $("adminMessageType")?.value || "normal";
    const category = $("adminMessageCategory")?.value || "system";
    const priority = $("adminMessagePriority")?.value || "normal";
    const actionRoute = $("adminMessageActionRoute")?.value || "";
    const requiresConfirm = Boolean($("adminMessageRequiresConfirmation")?.checked);
    const categoryLabels = { system: t('admin.announcement'), security: t('nav.security'), membership: t('admin.benefit'), sync: t('ops.sync'), backup: t('ops.backup') };
    const priorityLabels = { low: t('ideas.low'), normal: t('recoveryUI.normal'), high: t('ideas.high'), urgent: t('admin.urgent') };
    const scopeText = scope === "all" ? t('admin.everyone') : scope === "multiple" ? t('ops.selected',{a:adminMessageSelectedUserIds.size}) : t('ops.one',{a:adminMessageSelectedUserIds.size});
    const channelText = channel === "inbox" ? t('nav.inbox') : t('admin.broadcast');
    if (summaryEl) summaryEl.textContent = scope === "all" ? t('admin.everyone') : t('ops.recipients',{a:adminMessageSelectedUserIds.size});
    if (metaEl) metaEl.textContent = t('ops.preview',{a:scopeText,b:channelText,c:categoryLabels[category] || category,d:priorityLabels[priority] || priority,e:actionRoute ? ' '+t('ops.destination',{a:actionRoute}) : "",f:requiresConfirm ? ' '+t('ops.requires') : ""});
    if (typeEl) {
      typeEl.textContent = `${siteMessageTypeLabel(msgType)} · ${categoryLabels[category] || category}`;
      typeEl.dataset.messageType = msgType;
    }
    titleEl.textContent = $("adminMessageTitle")?.value.trim() || t('admin.titlePreview');
    bodyEl.textContent = $("adminMessageBody")?.value.trim() || t('admin.previewHint');
  }

  function adminMessageTargetLabel(message) {
    if (message.target_scope === "all") return t('ops.allUsers',{a:message.recipient_count || 0});
    const names = (message.target_user_ids || []).map((id) => adminUserById(id)?.username || id);
    return names.join("、") || t('ops.noTarget');
  }

  function renderAdminMessageTargets(users = null) {
    if (Array.isArray(users)) adminMessageTargetUsers = users;
    const list = $("adminMessageTargetList");
    if (!list) return;
    const scope = $("adminMessageScope")?.value || "single";
    $("adminMessageTargets")?.classList.toggle("hidden", scope === "all");
    updateAdminMessageLivePreview();
    if (scope === "all") return;
    const visibleUsers = $("adminMessageTargetSearch")?.value.trim() ? adminMessageTargetUsers : adminUsers;
    list.innerHTML = visibleUsers.map((user) => `<label class="admin-message-target-option">
    <input type="checkbox" value="${escapeHtml(user.id)}" ${adminMessageSelectedUserIds.has(user.id) ? "checked" : ""} />
    <span><strong>${escapeHtml(user.username)}</strong><small>${escapeHtml(user.is_super_admin ? t('plans.siteOwner') : user.is_admin ? t('search.administrator') : user.id)}</small></span>
  </label>`).join("") || `<p class="admin-empty-state">${escapeHtml(t('ops.noMatch'))}</p>`;
    list.querySelectorAll('input[type="checkbox"]').forEach((input) => input.addEventListener("change", () => {
      if (scope === "single" && input.checked) {
        adminMessageSelectedUserIds.clear();
        list.querySelectorAll('input[type="checkbox"]').forEach((other) => { other.checked = other === input; });
      }
      if (input.checked) adminMessageSelectedUserIds.add(input.value);
      else adminMessageSelectedUserIds.delete(input.value);
      updateAdminMessageLivePreview();
    }));
  }

  async function loadAdminMessageTargets() {
    const list = $("adminMessageTargetList");
    const query = $("adminMessageTargetSearch")?.value.trim() || "";
    const sequence = ++adminMessageTargetSearchSequence;
    list?.setAttribute("aria-busy", "true");
    try {
      const data = await apiGet(adminUsersQueryPath({ query, match: "partial", page: 1, limit: 30 }));
      if (sequence !== adminMessageTargetSearchSequence) return;
      renderAdminMessageTargets(data.users || []);
    } catch (error) {
      if (sequence !== adminMessageTargetSearchSequence) return;
      list.innerHTML = `<p class="admin-empty-state">${escapeHtml(error.message)}</p>`;
    } finally {
      if (sequence === adminMessageTargetSearchSequence) list?.setAttribute("aria-busy", "false");
    }
  }

  function renderAdminNotificationDiagnostics(data = null) {
    if (data) adminNotificationDiagnosticsState = data;
    const host = $("adminNotificationDiagnostics");
    if (!host) return;
    const diag = adminNotificationDiagnosticsState;
    if (!diag || !diag.ready) {
      host.innerHTML = "";
      return;
    }
    const s = diag.summary || {};
    const failed = Array.isArray(diag.failed_deliveries) ? diag.failed_deliveries : [];
    host.innerHTML = `
    <div class="admin-notif-diag-strip">
      <div class="admin-notif-diag-card"><span>${escapeHtml(t('ops.delivered'))}</span><strong>${Number(s.delivered || 0)}</strong></div>
      <div class="admin-notif-diag-card"><span>${escapeHtml(t('ops.retry'))}</span><strong>${Number(s.pending || 0)}</strong></div>
      <div class="admin-notif-diag-card"><span>${escapeHtml(t('ops.fail'))}</span><strong>${Number(s.failed || 0)}</strong></div>
      <div class="admin-notif-diag-card"><span>${escapeHtml(t('ops.skipped'))}</span><strong>${Number(s.skipped_pref || 0)}</strong></div>
      <div class="admin-notif-diag-card"><span>${escapeHtml(t('ops.unread'))}</span><strong>${Number(s.unread_notifications || 0)}</strong></div>
      ${(Number(s.pending || 0) + Number(s.failed || 0)) > 0 ? `<button type="button" class="button-secondary" id="adminRetryDeliveriesBtn">${escapeHtml(t('ops.attempt'))}</button>` : ""}
      ${failed.length ? `<div class="admin-notif-failed-list">${failed.slice(0, 5).map((item) => `<div class="admin-notif-failed-row"><span class="status-badge">${escapeHtml(item.category)} · ${escapeHtml(item.source_event)}</span><span>${escapeHtml(t('ops.repeat', {a:item.status,b:Number(item.attempts||0)}))}</span></div>`).join("")}</div>` : ""}
    </div>`;
    const retryBtn = host.querySelector("#adminRetryDeliveriesBtn");
    retryBtn?.addEventListener("click", async () => {
      retryBtn.disabled = true;
      try {
        const next = await api("/api/admin/notifications/retry", {});
        renderAdminNotificationDiagnostics(next);
        host.showAchievementToast(t('ops.finished',{a:Number(next.retry?.delivered || 0)}), { tone: "info" });
      } catch (error) {
        host.showAchievementToast(error?.message || t('ops.retryError'), { tone: "error" });
      } finally {
        if (retryBtn.isConnected) retryBtn.disabled = false;
      }
    });
  }

  function renderAdminMessages(messages = null) {
    if (Array.isArray(messages)) adminMessages = messages;
    const filtered = adminMessages.filter((message) => {
      if (adminMessageFilter === "user") return !message.is_internal_alert;
      if (adminMessageFilter === "internal") return Boolean(message.is_internal_alert);
      return true;
    });
    const countEl = $("adminMessageCount");
    if (countEl) countEl.textContent = t('ops.messages',{a:adminMessages.length,b:filtered.length});
    const list = $("adminMessageList");
    if (!list) return;
    list.innerHTML = filtered.map((message) => {
      const channelLabel = message.delivery_channel === "inbox" ? t('ops.personal') : t('admin.broadcast');
      const internalBadge = message.is_internal_alert ? `<span class="status-badge" data-message-type="important">${escapeHtml(t('admin.alerts'))}</span>` : "";
      return `<article class="admin-log-card admin-message-card" data-admin-message-id="${escapeHtml(message.id)}">
    <div><strong>${escapeHtml(message.title)}</strong><time>${escapeHtml(formatLocalDateTime(message.created_at))}</time></div>
    <p>${internalBadge}<span class="status-badge" data-message-type="${escapeHtml(message.type)}">${escapeHtml(siteMessageTypeLabel(message.type))}</span> · ${escapeHtml(channelLabel)} · ${escapeHtml(message.category || "system")} · ${escapeHtml(message.status === "active" ? t('ops.valid') : message.status === "revoked" ? t('ops.withdrawn') : t('moderation.expired'))} · ${message.requires_confirmation ? t('ops.explicit') : t('ops.read')}</p>
    <p class="admin-message-body">${escapeHtml(message.body)}</p>
    <p>${escapeHtml(t('ops.audience', {a:adminMessageTargetLabel(message)}))}</p>
    <p class="admin-message-metrics">${escapeHtml(t('ops.receipts', {a:message.seen_count||0,b:message.dismissed_count||0,c:message.acknowledged_count||0,d:message.expires_at?' '+t('ops.expires',{a:formatLocalDateTime(message.expires_at)}):''}))}</p>
    <div class="action-row compact"><button class="danger-button" data-admin-message-revoke type="button" ${message.can_revoke ? "" : "disabled"}>${escapeHtml(t('clip.recall'))}</button></div>
  </article>`;
    }).join("") || `<p class="admin-empty-state">${escapeHtml(t('ops.noMessages'))}</p>`;
    list.querySelectorAll("[data-admin-message-revoke]:not(:disabled)").forEach((button) => button.addEventListener("click", () => {
      const messageId = button.closest("[data-admin-message-id]").dataset.adminMessageId;
      askConfirmation(t('ops.withdraw'), async () => {
        await api("/api/admin/messages/revoke", { message_id: messageId });
        await loadAdminData();
      });
    }));
  }

  function selectedAdminMessageUsers() {
    return [...adminMessageSelectedUserIds];
  }

  async function sendAdminMessage(event) {
    event.preventDefault();
    const scope = $("adminMessageScope").value;
    const targetUserIds = scope === "all" ? [] : selectedAdminMessageUsers();
    if ((scope === "single" && targetUserIds.length !== 1) || (scope === "multiple" && targetUserIds.length < 2)) {
      $("adminMessageFormStatus").textContent = scope === "single" ? t('ops.recipient') : t('ops.several');
      return;
    }
    const expiryValue = $("adminMessageExpiry").value;
    const payload = {
      title: $("adminMessageTitle").value.trim(),
      body: $("adminMessageBody").value.trim(),
      message_type: $("adminMessageType").value,
      delivery_channel: $('adminMessageChannel').value,
      purpose: $('adminMessagePurpose').value,
      category: $("adminMessageCategory")?.value || "system",
      priority: $("adminMessagePriority")?.value || "normal",
      action_route: $("adminMessageActionRoute")?.value || "",
      action_label: $("adminMessageActionLabel")?.value.trim() || "",
      target_scope: scope,
      target_user_ids: targetUserIds,
      expires_at: expiryValue ? new Date(expiryValue).toISOString() : "",
      requires_confirmation: $("adminMessageRequiresConfirmation").checked,
      confirm_bulk_send: scope !== "single",
      idempotency_key: `admin-message:${randomId()}`,
    };
    const targetDescription = scope === "all" ? t('admin.everyone') : t('ops.targetCount',{a:targetUserIds.length});
    const channelLabel = payload.delivery_channel === "inbox" ? t('nav.inbox') : t('admin.broadcast');
    const typeLabel = siteMessageTypeLabel(payload.message_type);
    askConfirmation(t('ops.send',{a:targetDescription,b:channelLabel,c:typeLabel,d:payload.title}), async () => {
      const button = $("sendAdminMessageBtn");
      button.disabled = true;
      setControlFeedbackState(button, "pending");
      setInlineFeedback("adminMessageFormStatus", "pending", t('ops.sending'));
      try {
        await api("/api/admin/messages", payload);
        $("adminMessageForm").reset();
        $("adminMessageScope").value = "single";
        adminMessageSelectedUserIds.clear();
        renderAdminMessageTargets();
        setControlFeedbackState(button, "success");
        setInlineFeedback("adminMessageFormStatus", "success", t('ops.sent'));
        await loadAdminData();
      } catch (error) {
        const cancelled = error?.code === 'security_prompt_cancelled';
        setControlFeedbackState(button, cancelled ? "idle" : "error");
        setInlineFeedback("adminMessageFormStatus", cancelled ? "info" : "error", cancelled ? t('ops.cancelled') : error.message);
      } finally {
        button.disabled = false;
        if (button.getAttribute("aria-busy") === "true") setControlFeedbackState(button, "idle");
      }
    }, { errorTarget: $("adminMessageFormStatus") });
  }

  function renderAdminRoles(data = null) {
    if (data) adminRoleState = data;
    if (!adminRoleState) return;
    const owner = adminRoleState.owner;
    const admins = adminRoleState.admins || [];
    const adminIds = new Set(admins.map((item) => item.id));
    const select = $("adminRoleUserSelect");
    if (select) {
      const prior = select.value;
      const candidates = adminRoleCandidateUsers.filter((user) => !user.is_super_admin && !adminIds.has(user.id) && !user.banned);
      select.innerHTML = `<option value="">${escapeHtml(t('admin.chooseUser'))}</option>` + candidates.map((user) => `<option value="${escapeHtml(user.id)}">${escapeHtml(user.username)} · ${escapeHtml(user.id)}</option>`).join("");
      if (candidates.some((user) => user.id === prior)) select.value = prior;
    }
    $("adminRoleList").innerHTML = [
      owner ? `<article class="admin-log-card admin-role-owner-card"><div><strong>${escapeHtml(owner.username)}</strong><span class="status-badge admin-role-badge" data-role-tone="owner">${escapeHtml(t('ops.sole'))}</span></div><p class="meta-line">ID：<code>${escapeHtml(owner.id)}</code> ${escapeHtml(t('ops.protection'))}</p></article>` : "",
      ...admins.map((admin) => `<article class="admin-log-card" data-admin-role-user-id="${escapeHtml(admin.id)}"><div><strong>${escapeHtml(admin.username)}</strong><span class="status-badge admin-role-badge" data-role-tone="admin">${escapeHtml(t('global.adminDelegate'))}</span><time>${escapeHtml(formatLocalDateTime(admin.granted_at))}</time></div><p>${escapeHtml(t('ops.by', {a:admin.granted_by_username}))}<code>${escapeHtml(admin.id)}</code></p><div class="action-row compact"><button class="danger-button" data-revoke-admin-role type="button">${escapeHtml(t('ops.removeAdmin'))}</button></div></article>`),
    ].join("") || `<p class="admin-empty-state">${escapeHtml(t('ops.noRoles'))}</p>`;
    $("adminRoleAuditList").innerHTML = (adminRoleState.audit || []).map((item) => `<article class="admin-log-card"><div><strong>${escapeHtml(item.action === "admin_grant" ? t('admin.grantRole') : t('ops.removeAdmin'))}</strong><time>${escapeHtml(formatLocalDateTime(item.created_at))}</time></div><p>${escapeHtml(item.actor_username)} → ${escapeHtml(item.target_username)} · ${escapeHtml(item.before_role)} → ${escapeHtml(item.after_role)}</p><p>${escapeHtml(item.note || t('ops.noNote'))}</p></article>`).join("") || `<p class="admin-empty-state">${escapeHtml(t('ops.noRolesHistory'))}</p>`;
    $("adminRoleList").querySelectorAll("[data-revoke-admin-role]").forEach((button) => button.addEventListener("click", () => {
      const userId = button.closest("[data-admin-role-user-id]").dataset.adminRoleUserId;
      const user = adminUserById(userId);
      askConfirmation(t('ops.revokeAdmin',{a:user?.username || userId}), async () => {
        await api("/api/admin/roles", { user_id: userId, role: "user", note: $("adminRoleNote").value.trim() });
        $("adminRoleStatus").textContent = t('ops.revokedAdmin');
        await loadAdminData();
      });
    }));
  }

  async function loadAdminRoleCandidates() {
    const query = $("adminRoleUserSearch")?.value.trim() || "";
    const sequence = ++adminRoleUserSearchSequence;
    const select = $("adminRoleUserSelect");
    select?.setAttribute("aria-busy", "true");
    try {
      const data = await apiGet(adminUsersQueryPath({ query, match: "partial", page: 1, limit: 30 }));
      if (sequence !== adminRoleUserSearchSequence) return;
      adminRoleCandidateUsers = data.users || [];
      renderAdminRoles();
      $("adminRoleStatus").textContent = adminRoleCandidateUsers.length ? "" : t('ops.noRegular');
    } catch (error) {
      if (sequence !== adminRoleUserSearchSequence) return;
      adminRoleCandidateUsers = [];
      renderAdminRoles();
      $("adminRoleStatus").textContent = error.message;
    } finally {
      if (sequence === adminRoleUserSearchSequence) select?.setAttribute("aria-busy", "false");
    }
  }

  function grantSelectedAdminRole() {
    const userId = $("adminRoleUserSelect").value;
    const user = adminUserById(userId);
    if (!userId) {
      $("adminRoleStatus").textContent = t('ops.chooseUser');
      return;
    }
    askConfirmation(t('ops.grantAdmin',{a:user?.username || userId}), async () => {
      await api("/api/admin/roles", { user_id: userId, role: "admin", note: $("adminRoleNote").value.trim() });
      $("adminRoleStatus").textContent = t('ops.grantedAdmin');
      await loadAdminData();
    });
  }

  function adminFeedbackQueryPath() {
    const params = new URLSearchParams();
    if (host.adminOffset) params.set("offset",host.adminOffset);
    const query = $("adminFeedbackSearch")?.value.trim() || "";
    const type = $("adminFeedbackType")?.value || "";
    const status = $("adminFeedbackStatus")?.value || "";
    if (query) params.set("query", query);
    if (type) params.set("type", type);
    if (status) params.set("status", status);
    const suffix = params.toString();
    return `/api/admin/feedback${suffix ? `?${suffix}` : ""}`;
  }

  function adminFeedbackStatusOptions(selected) {
    return Object.entries(FEEDBACK_STATUS_LABELS).map(([value, label]) => `<option value="${value}" ${value === selected ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
  }

  async function openAdminFeedbackDetail(feedbackId) {
    const item = adminFeedback.find((entry) => entry.id === feedbackId);
    if (!item) return;
    let plans;
    try { plans = await apiGet("/api/admin/roadmap"); }
    catch(error) { $("adminError").textContent = error.message; return; }
    if (!isAdmin()) return;
    const canMerge = ["feature_suggestion", "new_tool"].includes(item.type);
    const bodyHtml = `
    <section class="admin-editor-section">
      <div class="admin-detail-kv-head">
        <span class="feedback-type">${escapeHtml(feedbackTypeLabel(item.type))}</span>
        <span class="status-badge">${escapeHtml(feedbackStatusLabel(item.status))}</span>
        <strong>${escapeHtml(t('ideas.votes',{count:item.vote_count||0}))}</strong>
      </div>
      <p class="admin-feedback-content">${escapeHtml(item.content)}</p>
      <dl class="admin-detail-dl">
        <dt>${escapeHtml(t('ideas.id'))}</dt><dd><code>${escapeHtml(item.id)}</code></dd>
        <dt>${escapeHtml(t('ideas.author'))}</dt><dd>${escapeHtml(item.username)}</dd>
        <dt>${escapeHtml(t('ideas.date'))}</dt><dd>${escapeHtml(formatLocalDateTime(item.created_at, t('ideas.unknown')))}</dd>
        ${feedbackMetadata(item) ? `<dt>${escapeHtml(t('ideas.related'))}</dt><dd>${escapeHtml(feedbackMetadata(item))}</dd>` : ""}
        ${item.browser_info ? `<dt>${escapeHtml(t('ideas.environment'))}</dt><dd>${escapeHtml(item.browser_info)}</dd>` : ""}
        ${item.merged_into_id ? `<dt>${escapeHtml(t('ideas.already'))}</dt><dd><code>${escapeHtml(item.merged_into_id)}</code></dd>` : ""}
      </dl>
    </section>
    <section class="admin-editor-section">
      <h3>${escapeHtml(t('ideas.status'))}</h3>
      <div class="admin-feedback-drawer-form" data-drawer-feedback-id="${escapeHtml(item.id)}">
        <label class="field-label"><span>${escapeHtml(t('ideas.progress'))}</span><select data-feedback-admin-status>${adminFeedbackStatusOptions(item.status)}</select></label>
        ${feedbackTimeline(item)}
        <label class="field-label">${escapeHtml(t('ideas.reply'))}<textarea data-reply maxlength="1000"></textarea></label>
        <label class="field-label">${escapeHtml(t('admin.priority'))}<select data-priority>${productOptions({low:t('ideas.low'),normal:t('recoveryUI.normal'),high:t('ideas.high'),urgent:t('admin.urgent')},item.priority)}</select></label>
        <label class="field-label">${escapeHtml(t('ideas.link'))}<select data-plan>${productOptions({"":t('common.none'),...Object.fromEntries(plans.items.map(p=>[p.id,(p.published?"":t('ideas.draft'))+p.title]))},item.roadmap_id)}</select></label>
        <label class="field-label">${escapeHtml(t('ideas.release'))}<select data-release>${productOptions({"":t('common.none'),...Object.fromEntries(plans.releases.map(r=>[r,r]))},item.release_key)}</select></label>
        <label class="field-label"><span>${escapeHtml(t('ideas.notes'))}</span><textarea data-feedback-admin-note maxlength="1000" placeholder="${escapeHtml(t('ideas.internalNotes'))}">${escapeHtml(item.admin_note || "")}</textarea></label>
        <div class="action-row"><button class="primary" type="button" data-drawer-feedback-save>${escapeHtml(t('ideas.saveSend'))}</button></div>
      </div>
    </section>
    <section class="admin-editor-section admin-danger-section">
      <h3>${escapeHtml(t('ideas.mergeSpam'))}</h3>
      <p class="meta-line">${canMerge ? t('ideas.mergeHint') : t('ideas.unsupported')}</p>
      <div class="admin-feedback-drawer-form" data-drawer-feedback-actions="${escapeHtml(item.id)}">
        <label class="field-label"><span>${escapeHtml(t('ideas.mergeId'))}</span><input data-feedback-merge-target maxlength="64" placeholder="${escapeHtml(t('ideas.target'))}" ${canMerge ? "" : "disabled"} /></label>
        <div class="action-row">
          <button class="button-secondary" type="button" data-drawer-feedback-merge ${canMerge ? "" : "disabled"}>${escapeHtml(t('ideas.merge'))}</button>
          <button class="danger-button" type="button" data-drawer-feedback-delete>${escapeHtml(t('ideas.delete'))}</button>
        </div>
      </div>
    </section>
  `;
    openAdminDetailDrawer({
      title: item.title || t('ideas.detail'),
      subtitle: `${item.username} · ${formatLocalDateTime(item.created_at, t('ideas.unknown'))}`,
      bodyHtml,
      onBind: (drawer) => {
        const readPayload = (action) => ({
          dataset: { adminFeedbackId: item.id },
          querySelector: (sel) => drawer.querySelector(sel),
        });
        drawer.querySelector("[data-drawer-feedback-save]")?.addEventListener("click", () => {
          const save = drawer.querySelector("[data-drawer-feedback-save]");
          save.disabled = true;
          applyAdminFeedbackAction(readPayload("update"), "update")
            .finally(() => { save.disabled = false; })
            .then(() => { drawer.querySelector("[data-reply]").value = ""; setInlineFeedback("adminDetailStatus", "success", t('ideas.updated')); })
            .catch((error) => setInlineFeedback("adminDetailStatus", "error", error.message));
        });
        drawer.querySelector("[data-drawer-feedback-merge]")?.addEventListener("click", () => {
          const target = drawer.querySelector("[data-feedback-merge-target]")?.value.trim();
          if (!target) {
            setInlineFeedback("adminDetailStatus", "error", t('ideas.required'));
            return;
          }
          askConfirmation(t('ideas.mergeConfirm',{id:item.id,target}), async () => {
            await applyAdminFeedbackAction(readPayload("merge"), "merge");
            closeModal("adminDetailDrawer", true);
          }, { errorTarget: $("adminDetailStatus") });
        });
        drawer.querySelector("[data-drawer-feedback-delete]")?.addEventListener("click", () => {
          askConfirmation(t('ideas.permanent',{id:item.id,title:item.title}), async () => {
            await applyAdminFeedbackAction(readPayload("delete_spam"), "delete_spam");
            closeModal("adminDetailDrawer", true);
          }, { errorTarget: $("adminDetailStatus") });
        });
      },
    });
  }

  function renderAdminFeedback(items = null) {
    if (Array.isArray(items)) adminFeedback = items;
    $("adminPrev").disabled = !host.adminOffset;
    $("adminNext").disabled = adminFeedback.length < 30;
    const countEl = $("adminFeedbackCount");
    if (countEl) countEl.textContent = t('ideas.count',{count:adminFeedback.length});
    const list = $("adminFeedbackList");
    if (!list) return;
    list.innerHTML = adminFeedback.map((item) => `<article class="admin-feedback-card" data-admin-feedback-id="${escapeHtml(item.id)}">
    <header>
      <div class="admin-feedback-head-main">
        <span class="feedback-type">${escapeHtml(feedbackTypeLabel(item.type))}</span>
        <h3>${escapeHtml(item.title)}</h3>
      </div>
      <div class="admin-feedback-summary">
        <span class="admin-feedback-votes">${escapeHtml(t('ideas.votes',{count:item.vote_count}))}</span>
        <span class="status-badge">${escapeHtml(feedbackStatusLabel(item.status))}</span>
        <button class="button-ghost admin-row-detail-btn" data-feedback-detail type="button">${escapeHtml(t('ideas.open'))}</button>
      </div>
    </header>
    <p class="admin-feedback-author">${escapeHtml(item.username)} · ${escapeHtml(formatLocalDateTime(item.created_at, t('ideas.unknown')))} · <code>${escapeHtml(item.id)}</code></p>
    <p class="admin-feedback-content">${escapeHtml(item.content)}</p>
    ${feedbackMetadata(item) ? `<p class="admin-feedback-meta">${escapeHtml(feedbackMetadata(item))}</p>` : ""}
    ${item.merged_into_id ? `<p class="admin-feedback-meta">${escapeHtml(t('ideas.mergedInto'))}${escapeHtml(item.merged_into_id)}</p>` : ""}
    <div class="admin-feedback-controls">
      <label><span>${escapeHtml(t('ledger.status'))}</span><select data-feedback-admin-status>${adminFeedbackStatusOptions(item.status)}</select></label>
      <label class="admin-feedback-note"><span>${escapeHtml(t('ideas.notes'))}</span><textarea data-feedback-admin-note maxlength="1000" placeholder="${escapeHtml(t('ideas.internalNotes'))}">${escapeHtml(item.admin_note || "")}</textarea></label>
      <button class="primary" data-feedback-admin-save type="button">${escapeHtml(t('ideas.save'))}</button>
    </div>
    <details class="admin-feedback-advanced">
      <summary>${escapeHtml(t('ideas.actions'))}${item.browser_info ? t('ideas.inspect') : ""}</summary>
      ${item.browser_info ? `<p class="admin-feedback-meta">${escapeHtml(t('ideas.browser'))}${escapeHtml(item.browser_info)}</p>` : ""}
      <div class="admin-feedback-merge">
        <label><span>${escapeHtml(t('ideas.suggestionId'))}</span><input data-feedback-merge-target maxlength="64" placeholder="${escapeHtml(t('ideas.target'))}" ${["feature_suggestion", "new_tool"].includes(item.type) ? "" : "disabled"} /></label>
        <button class="button-secondary" data-feedback-admin-merge type="button" ${["feature_suggestion", "new_tool"].includes(item.type) ? "" : "disabled"}>${escapeHtml(t('ideas.merge'))}</button>
        <button class="danger-button" data-feedback-admin-delete type="button">${escapeHtml(t('ideas.delete'))}</button>
      </div>
    </details>
  </article>`).join("") || `<p class="admin-empty-state">${escapeHtml(t('ideas.noMatch'))}</p>`;
    list.querySelectorAll("[data-feedback-detail]").forEach((button) => button.addEventListener("click", () => openAdminFeedbackDetail(button.closest("[data-admin-feedback-id]").dataset.adminFeedbackId)));
    list.querySelectorAll("[data-feedback-admin-save]").forEach((button) => button.addEventListener("click", () => adminFeedbackAction(button.closest("[data-admin-feedback-id]"), "update")));
    list.querySelectorAll("[data-feedback-admin-merge]").forEach((button) => button.addEventListener("click", () => adminFeedbackAction(button.closest("[data-admin-feedback-id]"), "merge")));
    list.querySelectorAll("[data-feedback-admin-delete]").forEach((button) => button.addEventListener("click", () => adminFeedbackAction(button.closest("[data-admin-feedback-id]"), "delete_spam")));
  }

  async function loadAdminFeedback() {
    if (!isAdmin()) return;
    const list = $("adminFeedbackList");
    if (list) list.setAttribute("aria-busy", "true");
    try {
      const data = await apiGet(adminFeedbackQueryPath());
      renderAdminFeedback(data.feedback || []);
      $("adminError").textContent = "";
    } catch (error) {
      $("adminError").textContent = error.message;
      if (list && !adminFeedback.length) list.innerHTML = `<p class="admin-empty-state">${escapeHtml(error.message)}</p>`;
    } finally {
      if (list) list.setAttribute("aria-busy", "false");
    }
  }

  async function applyAdminFeedbackAction(card, action) {
    const feedbackId = card.dataset.adminFeedbackId;
    const payload = {
      feedback_id: feedbackId,
      reply:card.querySelector("[data-reply]")?.value.trim(),
      priority:card.querySelector("[data-priority]")?.value,
      roadmap_id:card.querySelector("[data-plan]")?.value,
      release_key:card.querySelector("[data-release]")?.value,
      action,
      status: card.querySelector("[data-feedback-admin-status]").value,
      admin_note: card.querySelector("[data-feedback-admin-note]").value.trim(),
      merged_into_id: card.querySelector("[data-feedback-merge-target]")?.value.trim() || "",
    };
    const current = adminFeedback.find(item => item.id === feedbackId);
    if (action === "update" && ["feature_suggestion","new_tool"].includes(current?.type)
        && ["accepted","completed"].includes(payload.status) && payload.status !== current.status
        && !window.confirm(t('ideas.publicCheck'))) {
      throw new Error(t('ideas.cancelled'));
    }
    await api("/api/admin/feedback/update", payload);
    const [feedbackResult, auditResult] = await Promise.allSettled([
      apiGet(adminFeedbackQueryPath()),
      apiGet("/api/admin/audit"),
    ]);
    if (feedbackResult.status === "fulfilled") renderAdminFeedback(feedbackResult.value.feedback || []);
    if (auditResult.status === "fulfilled") renderAdminAudit(auditResult.value.logs || []);
    $("adminError").textContent = feedbackResult.status === "rejected" ? feedbackResult.reason.message : "";
  }

  function adminFeedbackAction(card, action) {
    const feedbackId = card.dataset.adminFeedbackId;
    if (action === "merge" && !card.querySelector("[data-feedback-merge-target]").value.trim()) {
      $("adminError").textContent = t('ideas.required');
      return;
    }
    if (action === "update") {
      applyAdminFeedbackAction(card, action).catch((error) => { $("adminError").textContent = error.message; });
      return;
    }
    const message = action === "merge"
      ? t('ideas.mergeShort',{id:feedbackId})
      : t('ideas.deleteShort',{id:feedbackId});
    askConfirmation(message, async () => {
      try {
        await applyAdminFeedbackAction(card, action);
      } catch (error) {
        $("adminError").textContent = error.message;
      }
    });
  }

  async function loadAdminData({ priorityOnly = false } = {}) {
    if (!isAdmin()) return;
    if (!priorityOnly && $("operationsDashboard")?.open) void loadOperations();
    const sequence = ++adminLoadSequence;
    const refreshButton = $("refreshAdminBtn");
    const refreshSpan = refreshButton?.querySelector("span") || refreshButton;
    if (refreshButton && !priorityOnly) {
      refreshButton.disabled = true;
      if (refreshSpan) refreshSpan.textContent = t('ops.refreshing');
    }
    $("adminPanel").setAttribute("aria-busy", "true");
    $("adminError").textContent = "";
    if (!adminUsers.length) {
      $("adminUserCount").textContent = t('ops.loadUsers');
      if (!$("adminUserList").children.length) $("adminUserList").innerHTML = `<p class="admin-empty-state">${escapeHtml(t('auth.connecting'))}</p>`;
    }
    const requests = [
      { view: "adminUsersView", label: t('admin.users'), path: adminUsersQueryPath({ page: 1 }), target: "adminUserList", kpi: "adminKpiUsers", apply: (data) => renderAdminUsers(data) },
      { view: "adminRechargeView", label: t('admin.requests'), path: "/api/admin/recharge", target: "adminRechargeList", kpi: "adminKpiRecharge", apply: (data) => renderAdminRecharge(data.requests) },
      { view: "adminAuditView", label: t('admin.audit'), path: "/api/admin/audit", target: "adminAuditList", kpi: "adminKpiAudit", apply: (data) => renderAdminAudit(data.logs) },
      { view: "adminLoginView", label: t('admin.logins'), path: "/api/admin/login-logs", target: "adminLoginList", kpi: "adminKpiLoginFailed", apply: (data) => renderAdminLoginLogs(data.logs) },
      { view: "adminToolStatsView", label: t('admin.tools'), path: "/api/admin/tool-stats", target: "adminToolStatsList", apply: (data) => renderAdminToolStats(data.tools) },
      { view: "adminFeedbackView", label: t('admin.feedback'), path: adminFeedbackQueryPath(), target: "adminFeedbackList", apply: (data) => renderAdminFeedback(data.feedback) },
      { view: "adminMessagesView", label: t('recoveryUI.message'), path: "/api/admin/messages", target: "adminMessageList", apply: (data) => renderAdminMessages(data.messages) },
    ];
    if (await host.task27Ui?.isSupported?.().catch(() => false)) {
      requests.push({ view: "adminMessagesView", label: t('ops.delivery'), path: "/api/admin/notifications/overview", target: "adminNotificationDiagnostics", apply: (data) => renderAdminNotificationDiagnostics(data) });
    } else {
      renderAdminNotificationDiagnostics(null);
    }
    if (isSuperAdmin()) {
      requests.push({ view: "adminRolesView", label: t('admin.roles'), path: "/api/admin/roles", target: "adminRoleList", apply: renderAdminRoles });
    }
    const activeViewId = document.querySelector(".admin-view.active")?.id || "adminUsersView";
    const failures = [];
    const settleOne = async (request) => {
      try {
        const value = await apiGet(request.path);
        if (sequence !== adminLoadSequence || !state.session || !isAdmin()) return;
        try {
          request.apply(value);
        } catch (_error) {
          failures.push(t('ops.badFormat',{a:request.label}));
        }
      } catch (error) {
        if (sequence !== adminLoadSequence || !state.session || !isAdmin()) return;
        failures.push(`${request.label}：${error?.message || t('ops.loadFailed')}`);
        if (request.kpi) setAdminKpi(request.kpi, t('ops.loadFailed'), "error");
        const target = $(request.target);
        const missingUsers = request.view === "adminUsersView" && !adminUsers.length;
        if (target && (!target.children.length || missingUsers)) {
          target.innerHTML = `<p class="admin-empty-state">${escapeHtml(t('ops.reloadTab', {a:request.label}))}</p>`;
        }
        if (missingUsers) $("adminUserCount").textContent = t('admin.notLoaded');
      }
    };
    try {
      if (priorityOnly) {
        const primaryRequests = requests.filter((req) => req.view === activeViewId);
        const secondaryRequests = requests.filter((req) => req.view !== activeViewId);
        await Promise.allSettled(primaryRequests.map(settleOne));
        if (sequence === adminLoadSequence) {
          $("adminPanel").setAttribute("aria-busy", "false");
          updateAdminLastUpdated();
          $("adminError").textContent = failures.length
            ? t('ops.partial',{a:failures.join("；")})
            : "";
        }
        if (sequence === adminLoadSequence && state.session && isAdmin() && !$("adminPanel")?.classList.contains("hidden") && secondaryRequests.length) {
          void Promise.allSettled(secondaryRequests.map(settleOne)).then(() => {
            if (sequence !== adminLoadSequence || !state.session || !isAdmin()) return;
            updateAdminLastUpdated();
            $("adminError").textContent = failures.length
              ? t('ops.partial',{a:failures.join("；")})
              : "";
          });
        }
      } else {
        await Promise.allSettled(requests.map(settleOne));
        if (sequence !== adminLoadSequence || !state.session || !isAdmin()) return;
        updateAdminLastUpdated();
        $("adminError").textContent = failures.length
          ? t('ops.partial',{a:failures.join("；")})
          : "";
      }
    } finally {
      if (sequence === adminLoadSequence) {
        if (refreshButton && !priorityOnly) {
          refreshButton.disabled = false;
          if (refreshSpan) refreshSpan.textContent = t('common.refresh');
        }
        $("adminPanel").setAttribute("aria-busy", "false");
      }
    }
  }

  async function showAdminPanel(pushHistory, generation) {
    $("adminPanel").classList.remove("hidden");
    $("adminPanel").setAttribute("aria-hidden", "false");
    animateRouteViewEntrance($("adminPanel"));
    renderAccountUi();
    const reapplyPopScroll = applyWorkspaceRouteScroll(pushHistory);
    if ($("adminRoleContext")) {
      $("adminRoleContext").textContent = t('view.who',{role:t(isSuperAdmin()?'plans.siteOwner':'global.adminDelegate')});
    }
    await loadAdminData({ priorityOnly: true });
    if (!isRouteGenerationCurrent(generation)) return;
    const activeViewId = document.querySelector(".admin-view.active")?.id || "adminUsersView";
    showSection?.(activeViewId);
    if (activeViewId === "adminFeatureFlagsView") {
      await host.featureConsole?.load();
    } else if (activeViewId === "adminEmailView") {
      loadAdminEmailCenterFn?.();
    } else if (activeViewId === "adminModerationView") {
      void showModeration();
    } else if (activeViewId === "adminPublicContentView") {
      void showPublicContentModeration();
    } else if (activeViewId === "adminObservabilityView") {
      loadAdminObservabilityFn?.();
    } else if (activeViewId === "adminCostView") {
      loadAdminCostControlFn?.();
    } else {
      void host.featureConsole?.load();
    }
    if (isRouteGenerationCurrent(generation)) reapplyPopScroll();
  }

  function leaveAdminPanel() {
    showModulePicker(true);
  }

  function localDateValue(date = new Date()) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("zh-CN", {
      timeZone: BUSINESS_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date).map((part) => [part.type, part.value]));
    return `${parts.year}/${parts.month}/${parts.day}`;
  }

  function membershipDateValue(value) {
    return host.adminFormatters.membershipDateValue(value, localDateValue);
  }

  function updateAdminMembershipFields(fillDefaults = true) {
    const action = $("adminMembershipAction").value;
    const membership = $("adminMembershipSelect").value;
    const cancelling = action === "cancel" || action === "cancel_all";
    const lifetime = ["japanese_lifetime", "dual_language_lifetime", "all_access_lifetime"].includes(membership);
    const singleLanguage = membership === "trial_single_language";
    $("giftIssue").disabled = lifetime || cancelling;
    const historical = $("adminMembershipSelect").querySelector('[value="japanese_lifetime"]');
    historical.disabled = !cancelling;
    $("saveAdminMembershipBtn").disabled = !cancelling && membership === historical.value;
    const fieldsDisabled = cancelling;
    $("adminTrialLanguageField")?.classList.toggle("hidden", cancelling || !singleLanguage);
    $("adminTrialLanguageSelect").required = !cancelling && singleLanguage;
    $("adminMembershipSelect").disabled = action === "cancel_all";
    $("adminMembershipStart").disabled = fieldsDisabled;
    $("adminMembershipExpires").disabled = fieldsDisabled || lifetime;
    $("adminMembershipStartField").classList.toggle("field-disabled", fieldsDisabled);
    $("adminMembershipExpiresField").classList.toggle("field-disabled", fieldsDisabled || lifetime);
    $("adminPreserveJapanese").closest("label").classList.toggle("hidden", action !== "cancel_all");
    if (cancelling) {
      $("adminMembershipStart").value = "";
      $("adminMembershipExpires").value = "";
      return;
    }
    if (fillDefaults && !$("adminMembershipStart").value) $("adminMembershipStart").value = localDateValue();
    if (lifetime) {
      $("adminMembershipExpires").value = "";
    } else if (fillDefaults && !$("adminMembershipExpires").value) {
      const expiry = new Date();
      expiry.setMonth(expiry.getMonth() + 1);
      $("adminMembershipExpires").value = localDateValue(expiry);
    }
  }

  function renderAdminCurrentMemberships(user) {
    const target = $("adminCurrentMemberships");
    const memberships = Array.isArray(user?.memberships) ? user.memberships : [];
    target.innerHTML = memberships.map((item) => {
      const language = { english: t('nav.english'), japanese: t('nav.japanese') }[item.metadata?.language] || "";
      const source = t('ops.from',{a:item.source || t('ops.system')});
      return `<article><strong>${escapeHtml(planDisplayName(item.plan_code,item.plan_name))}</strong><span>${item.is_lifetime ? t('global.validForever') : t('ops.expiry',{a:escapeHtml(formatLocalDateTime(item.expires_at, t('ideas.unknown')))})}</span><small>${escapeHtml([language, source].filter(Boolean).join(" · "))}</small></article>`;
    }).join("") || `<p>${escapeHtml(t('ops.inactive'))}</p>`;
    const entitlementsEl = $("adminEditEntitlements");
    if (entitlementsEl) {
      const labels = adminEntitlementLabelList(user?.entitlements);
      entitlementsEl.innerHTML = labels.length
        ? `<span class="meta-line">${escapeHtml(t('ops.combined'))}</span>${labels.map((label) => `<span class="admin-entitlement-chip">${escapeHtml(label)}</span>`).join("")}`
        : `<span class="meta-line">${escapeHtml(t('ops.combinedBasic'))}</span>`;
    }
  }

  async function refreshGiftCodes() {
    const userId = $("adminEditUserId").value;
    const list = $("giftCodes");
    try {
      const { codes } = await apiGet("/api/admin/membership/codes");
      if ($("adminEditUserId").value !== userId) return;
      list.innerHTML = codes.filter(c => !c.revoked && (!c.target || c.target === userId)).map(c =>
        `<div class="membership-action"><span>${escapeHtml(membershipLabel(c.plan))} · ${escapeHtml(c.id.slice(0,8))}
          · ${c.uses}/${c.max_uses} · ${escapeHtml(formatLocalDateTime(c.expires))}</span>
          <button type="button" data-revoke-code="${escapeHtml(c.id)}">${t("member.revoke")}</button></div>`
      ).join("");
    } catch (error) { list.textContent = error.message; }
  }

  $("membershipGiftEditor")?.addEventListener("toggle", event => {
    if (event.currentTarget.open) void refreshGiftCodes();
    else $("giftResult").textContent = "";
  });
  $("giftBound")?.addEventListener("change", () => {
    $("giftUses").disabled = $("giftBound").checked;
    if ($("giftBound").checked) $("giftUses").value = "1";
  });
  $("giftIssue")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    const userId = $("adminEditUserId").value;
    const output = $("giftResult");
    button.disabled = true;
    output.textContent = t("checkout.processing");
    try {
      const result = await api("/api/admin/membership/issue", {
        user_id: $("giftBound").checked ? userId : "",
        plan: $("adminMembershipSelect").value,
        trial_language: $("adminTrialLanguageSelect").value,
        days: $("giftDays").valueAsNumber, valid_days: $("giftValid").valueAsNumber,
        max_uses: $("giftUses").valueAsNumber,
      });
      if ($("adminEditUserId").value !== userId) return;
      output.textContent = result.id.slice(0,8) + " · " + result.code;
      await refreshGiftCodes();
    } catch (error) { output.textContent = error.message; }
    finally { updateAdminMembershipFields(false); }
  });
  $("giftCodes")?.addEventListener("click", event => {
    const button = event.target.closest("[data-revoke-code]");
    if (!button) return;
    askConfirmation(t("member.revoke") + " · " + button.dataset.revokeCode.slice(0,8), async () => {
      button.disabled = true;
      try {
        await api("/api/admin/membership/revoke", { id: button.dataset.revokeCode });
        $("giftResult").textContent = "";
        await refreshGiftCodes();
      } catch (error) {
        $("giftResult").textContent = error.message;
        button.disabled = false;
      }
    });
  });

  function openAdminEditor(userId) {
    const user = adminUserById(userId);
    if (!user || user.is_super_admin || user.id === state.account?.id) return;
    const resetOnly = Boolean(user.is_admin);
    document.querySelectorAll('#adminEditModal .admin-editor-section').forEach((section, idx) => {
      section.classList.toggle('hidden', resetOnly && !section.querySelector('#saveAdminSecretBtn') && idx > 0);
    });
    $("adminEditUserId").value = user.id;
    $("membershipGiftEditor").open = false;
    $("giftResult").textContent = "";
    $("giftCodes").replaceChildren();
    $("giftBound").checked = $("giftUses").disabled = true;
    $("giftUses").value = "1";
    $("giftDays").value = $("giftValid").value = "30";
    $("adminEditTitle").textContent = t('ops.edit',{a:user.username});
    const metaEl = $("adminEditMeta");
    if (metaEl) {
      const roleLabel = user.is_super_admin ? t('plans.siteOwner') : user.is_admin ? t('global.adminDelegate') : t('home.basic');
      const statusLabel = user.banned ? t('ops.banned') : t('ops.ok');
      metaEl.innerHTML = `
      <span class="status-badge admin-role-badge" data-role-tone="${user.is_admin ? "admin" : "user"}">${escapeHtml(roleLabel)}</span>
      <span class="status-badge" data-tone="${user.banned ? "error" : "success"}">${escapeHtml(statusLabel)}</span>
      <code class="admin-user-id">${escapeHtml(user.id)}</code>
      <button class="button-ghost admin-copy-btn" type="button" data-copy-edit-id="${escapeHtml(user.id)}" data-copy-label="${escapeHtml(t('global.copyId'))}">${escapeHtml(t('global.copyId'))}</button>
      <span class="meta-line">${escapeHtml(t('ops.registeredAt', {a:formatLocalDateTime(user.registered_at||user.created_at,t('ideas.unknown')),b:formatLocalDateTime(user.last_login_at,t('global.never'))}))}</span>
    `;
      const copyEditBtn = metaEl.querySelector("[data-copy-edit-id]");
      copyEditBtn?.addEventListener("click", () => copyTextWithFeedback(user.id, copyEditBtn));
    }
    const preferred = (user.memberships || [])
      .filter((item) => ["all_access_lifetime", "dual_language_lifetime", "all_access_monthly", "dual_language_monthly", "tools_monthly", "finance_monthly", "notification_archive_access", "japanese_lifetime", "trial_single_language"].includes(item.plan_code))
      .sort((left, right) => Number(right.priority || 0) - Number(left.priority || 0))[0];
    $("adminMembershipAction").value = "grant";
    $("adminMembershipSelect").value = preferred?.plan_code === "dual_language_lifetime"
      ? "japanese_lifetime"
      : preferred?.plan_code || "trial_single_language";
    $("adminMembershipStart").value = membershipDateValue(preferred?.starts_at);
    $("adminMembershipExpires").value = membershipDateValue(preferred?.expires_at);
    $("adminTrialLanguageSelect").value = preferred?.metadata?.language || "";
    $("adminMembershipNote").value = "";
    $("adminPreserveJapanese").checked = false;
    clearAdminSecretEditor();
    $("adminToggleBanBtn").textContent = user.banned ? t('ops.unban') : t('ops.ban');
    setInlineFeedback("adminEditMessage", "idle", "");
    renderAdminCurrentMemberships(user);
    updateAdminMembershipFields(false);
    adminEditInitialSnapshot = adminEditSnapshot();
    openModal("adminEditModal");
  }

  async function saveAdminMembership() {
    const userId = $("adminEditUserId").value;
    const button = $("saveAdminMembershipBtn");
    if (button.disabled) return;
    const action = $("adminMembershipAction").value;
    const planCode = $("adminMembershipSelect").value;
    const user = adminUserById(userId);
    const actionLabel = { grant: t('userAdmin.set'), extend: t('ops.extend'), cancel: t('userAdmin.cancel'), cancel_all: t('userAdmin.downgrade') }[action] || action;
    askConfirmation(t('ops.confirmChange',{a:user?.username || userId,b:actionLabel}), async () => {
      button.disabled = true;
      setControlFeedbackState(button, "pending");
      setInlineFeedback("adminEditMessage", "pending", t('ops.saving'));
      try {
        const data = await api("/api/admin/membership/manage", {
          user_id: userId,
          action,
          plan_code: planCode,
          membership_start: $("adminMembershipStart").value.trim(),
          membership_expires: $("adminMembershipExpires").value.trim(),
          note: $("adminMembershipNote").value.trim(),
          preserve_japanese: $("adminPreserveJapanese").checked,
          trial_language: planCode === "trial_single_language" ? $("adminTrialLanguageSelect").value : "",
        });
        await loadAdminData();
        if ($("adminEditUserId").value !== userId) return;
        const refreshed = adminUserById(userId) || data.user;
        renderAdminCurrentMemberships(refreshed);
        adminEditInitialSnapshot = adminEditSnapshot();
        setControlFeedbackState(button, "success");
        setInlineFeedback("adminEditMessage", "success", t('ops.saved'));
      } catch (error) {
        if ($("adminEditUserId").value !== userId) return;
        const cancelled = error?.code === 'security_prompt_cancelled';
        setControlFeedbackState(button, cancelled ? "idle" : "error");
        setInlineFeedback("adminEditMessage", cancelled ? "info" : "error", cancelled ? t('ops.saveCancelled') : error.message);
      } finally {
        button.disabled = false;
        if (button.getAttribute("aria-busy") === "true") setControlFeedbackState(button, "idle");
      }
    }, { errorTarget: $("adminEditMessage") });
  }

  function updateAdminToolsOverride(allowed) {
    const userId = $("adminEditUserId").value;
    const user = adminUserById(userId);
    const message = allowed === false
      ? t('ops.disableTools',{a:user?.username || userId})
      : t('ops.enableTools',{a:user?.username || userId});
    askConfirmation(message, async () => {
      setInlineFeedback("adminEditMessage", "pending", t('ops.updating'));
      await api("/api/admin/entitlement", {
        user_id: userId,
        entitlement: "tools_access",
        allowed,
        note: $("adminMembershipNote").value.trim(),
      });
      await loadAdminData();
      if ($("adminEditUserId").value !== userId) return;
      renderAdminCurrentMemberships(adminUserById(userId));
      adminEditInitialSnapshot = adminEditSnapshot();
      setInlineFeedback("adminEditMessage", "success", allowed === false ? t('ops.disabled') : t('ops.restored'));
    }, { errorTarget: $("adminEditMessage") });
  }

  async function saveAdminSecret() {
    const supported = await host.task27Ui.isSupported();
    const legacySecret = $('adminNewSecretInput').value;
    if (!supported && !legacySecret) { setInlineFeedback('adminEditMessage', 'error', t('ops.enterPassword')); return; }
    const saveButton = $("saveAdminSecretBtn");
    const generateButton = $("generateAdminSecretBtn");
    const userId = $("adminEditUserId").value;
    const user = adminUserById(userId);
    askConfirmation(t('ops.reset',{a:user?.username || userId}), async () => {
      saveButton.disabled = true;
      generateButton.disabled = true;
      setControlFeedbackState(saveButton, "pending");
      setInlineFeedback("adminEditMessage", "pending", t('ops.resetting'));
      try {
        const result = await api("/api/admin/secret", { user_id: userId, ...(supported ? { grant:await host.task27Ui.stepup(`admin_reset:${userId}`) } : { secret: legacySecret }) });
        await loadAdminData();
        if ($("adminEditUserId").value !== userId) return;
        $("adminNewSecretInput").value = "";
        setAdminSecretVisibility(false);
        $("adminSecretResultValue").textContent = supported?result.temporary_password:legacySecret;
        $("adminSecretResult").classList.remove("hidden");
        setControlFeedbackState(saveButton, "success");
        setInlineFeedback("adminEditMessage", "success", supported ? t('ops.temporary') : t('ops.passwordReset'));
      } catch (error) {
        if ($("adminEditUserId").value !== userId) return;
        const cancelled = error?.code === 'security_prompt_cancelled';
        setControlFeedbackState(saveButton, cancelled ? "idle" : "error");
        setInlineFeedback("adminEditMessage", cancelled ? "info" : "error", cancelled ? t('ops.resetCancelled') : error.message);
      } finally {
        saveButton.disabled = false;
        generateButton.disabled = false;
        if (saveButton.getAttribute("aria-busy") === "true") setControlFeedbackState(saveButton, "idle");
      }
    }, { errorTarget: $("adminEditMessage") });
  }

  function adminUserAction(kind) {
    const userId = $("adminEditUserId").value;
    const user = adminUserById(userId);
    if (!user || user.is_admin || (!isSuperAdmin() && user.id === state.account?.id)) return;
    const configs = {
      ban: [user.banned ? t('ops.unbanPrompt') : t('ops.banPrompt'), "/api/admin/ban", { user_id: userId, banned: !user.banned }, user.banned ? t('ops.unbanned') : t('ops.bannedNow')],
      logout: [t('ops.logout'), "/api/admin/logout-user", { user_id: userId }, t('ops.loggedOut')],
      delete: [t('ops.delete'), "/api/admin/delete-user", { user_id: userId }, t('ops.deleted')],
    };
    const [message, path, payload, doneMessage] = configs[kind];
    askConfirmation(message, async () => {
      setInlineFeedback("adminEditMessage", "pending", t('ops.submitting'));
      await api(path, payload);
      await loadAdminData();
      adminEditInitialSnapshot = "";
      closeModal("adminEditModal");
      setInlineFeedback("adminError", "success", doneMessage);
    }, { errorTarget: $("adminEditMessage") });
  }

  // Aggregate only. Never reuse data across sessions, roles or asynchronous window changes.
  let operationsSequence = 0;
  let operationsData = null;
  let operationsOwner = null;
  const operationLabels = {
    loading: "ops74.loading",
    failed: "ops74.failed",
    offline: "ops74.offline",
    live: "ops74.live",
    activity: "ops74.activity",
    growth: "ops74.growth",
    wallet: "ops74.wallet",
    cost: "ops74.cost",
    metric: "ops74.metric",
    current: "ops74.current",
    prior: "ops74.prior",
    year: "ops74.year",
    change: "ops74.change",
    annual: "ops74.annual",
    active: "ops74.active",
    retention: "ops74.retention",
    d7: "ops74.d7",
    d30: "ops74.d30",
    learners: "ops74.learners",
    aiUsers: "ops74.aiUsers",
    signups: "ops74.signups",
    applicants: "ops74.applicants",
    buyers: "ops74.buyers",
    conversion: "ops74.conversion",
    signupApplicants: "ops74.signupApplicants",
    signupBuyers: "ops74.signupBuyers",
    signupConversion: "ops74.signupConversion",
    renewalOrders: "ops74.renewalOrders",
    renewalApplied: "ops74.renewalApplied",
    renewalPending: "ops74.renewalPending",
    renewalDeclined: "ops74.renewalDeclined",
    aiActual: "ops74.aiActual",
    aiEstimated: "ops74.aiEstimated",
    waivedActual: "ops74.waivedActual",
    waivedEstimated: "ops74.waivedEstimated",
    storageActual: "ops74.storageActual",
    storageEstimated: "ops74.storageEstimated",
    note4: "ops74.note4",
    waived: "ops74.waived",
    actual: "ops74.actual",
    estimated: "ops74.estimated",
    missing: "ops74.missing",
    generations: "ops74.generations",
    unpriced: "ops74.unpriced",
    funding: "ops74.funding",
    dsUsage: "ops74.dsUsage",
    aerisUsage: "ops74.aerisUsage",
    paid: "ops74.paid",
    gift: "ops74.gift",
    reserved: "ops74.reserved",
    mismatches: "ops74.mismatches",
    unknown: "ops74.unknown",
    unknownAmount: "ops74.unknownAmount",
    used: "ops74.used",
    held: "ops74.held",
    pending: "ops74.pending",
    reports: "ops74.reports",
    incidents: "ops74.incidents",
    stopped: "ops74.stopped",
    low: "ops74.low",
    notes: "ops74.notes",
    note1: "ops74.note1",
    note2: "ops74.note2",
    note3: "ops74.note3",
  };
  const opsText = key => t(operationLabels[key]);

  function clearOperations() {
    operationsSequence++;
    operationsData = operationsOwner = null;
    const root = $("operationsDashboard");
    if (!root) return;
    root.open = false;
    $("operationsContent").replaceChildren();
    $("operationsStatus").textContent = "";
    $("operationsRefresh").disabled = false;
  }

  function renderOperations() {
    const data = operationsData;
    if (!data || operationsOwner !== state.session || !isAdmin()) return;
    const locale = document.documentElement.lang || "zh-CN";
    const date = (stamp, time = false) => stamp ? new Intl.DateTimeFormat(locale, {
      timeZone: BUSINESS_TIME_ZONE, dateStyle: "medium", ...(time ? {timeStyle:"short"} : {})
    }).format(stamp) : "—";
    const format = (n, type) => {
      if (n === null || !Number.isFinite(n)) return "—";
      if (type === "money") return new Intl.NumberFormat(locale,{style:"currency",currency:"CNY",maximumFractionDigits:6}).format(n/1e6);
      if (type === "gb") return (n/1e9).toLocaleString(locale,{maximumFractionDigits:9});
      if (type === "rate") return n.toLocaleString(locale,{style:"percent", maximumFractionDigits:1});
      return n.toLocaleString(locale);
    };
    const change = (value, old, type) => {
      if (value === null || !old || (type === "people" && Math.min(value,old)<10)) return "—";
      return ((value-old)/old).toLocaleString(locale,{style:"percent",signDisplay:"exceptZero",maximumFractionDigits:1});
    };
    const text = key => escapeHtml(opsText(key));
    const scope = $("operationsScope").value;
    const both = scope === "both";
    const showDs = both || scope === "DS";
    const ds = data.ds;
    const a = data.aeris;
    const columns = ["metric","current","prior","change","year","annual"];
    const group = (title,periods,rows) => {
      const body = rows.map(([key,type,num,den])=>{
        const values = periods.map(row=> den ? (row[den]>=10 ? row[num]/row[den] : null) : row[key]);
        const [now,prior,year] = values;
        const show = i => den && periods[i][den]>0 && periods[i][den]<10 ? text("low") : format(values[i],type);
        return '<tr><th scope="row">'+text(key)+'</th>'+[show(0),show(1),change(now,prior,type),show(2),change(now,year,type)]
          .map(cell=>'<td>'+cell+'</td>').join("")+'</tr>';
      }).join("");
      return '<div class="ops-history" tabindex="0" role="region" aria-label="'+title+'"><table><caption>'+title+
        '</caption><thead><tr>'+columns.map(k=>'<th scope="col">'+text(k)+'</th>').join("")+'</tr></thead><tbody>'+body+'</tbody></table></div>';
    };
    const live = (name,items) => '<section><h3>'+name+' · '+text("live")+'</h3><dl class="ops-live">'+
      items.map(([k,v,type])=>'<div><dt>'+text(k)+'</dt><dd>'+format(v,type)+'</dd></div>').join("")+'</dl></section>';
    const freshness = (stamp,last) => '<p>'+escapeHtml(t("ops74.asOf",{time:date(stamp,true)}))+' · '+
      escapeHtml(t("ops74.source",{time:date(last,true)}))+'</p>';
    const trend = (name, source, key, money = false) => {
      const values = Array(data.days).fill(money ? null : 0);
      for (const row of source.daily) values[row.position] = row[key];
      const title = name+" · "+text(key);
      const peak = Math.max(0,...values);
      const bars = values.map((value,i)=>{
        const height = value === null ? 0 : Math.max(1, peak ? 60*value/peak : 0);
        const stamp = data.end-(data.days-i)*86400000;
        const label = date(stamp)+" · "+format(value,money ? "money" : "");
        return '<g data-day-label="'+escapeHtml(label)+'"><title>'+escapeHtml(label)+'</title>'+
          '<rect class="ops-hit" x="'+i+'" y="0" width="1" height="64"/>'+
          '<rect class="ops-bar" x="'+(i+.12)+'" y="'+(63-height)+'" width=".76" height="'+height+'"/></g>';
      }).join("");
      const id = 'trend-'+name+'-'+key;
      const last = date(data.end-1)+" · "+format(values.at(-1),money ? "money" : "");
      return '<figure class="ops-trend"><figcaption><label for="'+id+'">'+title+'</label><output for="'+id+'">'+
        escapeHtml(last)+'</output></figcaption><svg aria-hidden="true" viewBox="0 0 '+data.days+
        ' 64" preserveAspectRatio="none">'+bars+'</svg><input id="'+id+'" type="range" min="0" max="'+(data.days-1)+
        '" value="'+(data.days-1)+'" aria-valuetext="'+escapeHtml(last)+'"></figure>';
    };
    const activity = [["active","people"],["retention","rate","retained","cohort"]];
    const links = ["adminUsersView","adminRechargeView","adminCostView","adminPublicContentView","adminObservabilityView","adminFeatureFlagsView","adminAuditView"];
    let html = '<nav class="ops-jumps">'+links.map(id=>{
      const tab=document.querySelector('[data-admin-view="'+id+'"]');
      return !tab || tab.classList.contains('hidden') ? '' : '<button type="button" class="button-ghost" data-ops-jump="'+id+'">'+
        escapeHtml(tab.querySelector('.admin-tab-label')?.textContent || tab.dataset.tabLabel)+'</button>';
    }).join("")+'</nav>';
    html+='<div class="ops-charts">';
    if (both || scope==="Aeris") html+=trend("Aeris",a,"active");
    if (showDs && ds) html+=trend("DS",ds,"active");
    html+='</div>';
    if (both || scope==="Aeris") {
      const s=a.snapshot;
      html+=live("Aeris",[["pending",s.pending],["reports",s.reports],["incidents",s.incidents],["stopped",s.stopped],
        ["used",s.used,"gb"],["held",s.reserved,"gb"]]);
      html+=freshness(a.observed,Math.max(s.lastLearning||0,s.lastAI||0));
      html+=group("Aeris · "+text("activity"),a.periods,[...activity,["d7","rate","returned7","eligible7"],["d30","rate","returned30","eligible30"],["learners","people"],["aiUsers","people"]]);
      html+=group("Aeris · "+text("growth"),a.periods,[["signups","people"],["signupApplicants","people"],["signupBuyers","people"],
        ["signupConversion","rate","signupBuyers","signups"],["applicants","people"],["buyers","people"],["conversion","rate","buyers","applicants"],
        ["renewalOrders"],["renewalApplied"],["renewalPending"],["renewalDeclined"]]);
      if (a.daily.some(row=>row.actual!==null || row.estimated!==null)) {
        html+='<div class="ops-charts">'+trend("Aeris",a,"actual",true)+trend("Aeris",a,"estimated",true)+'</div>';
      }
      html+=group("Aeris · "+text("cost"),a.periods,[["actual","money"],["estimated","money"],
        ["aiActual","money"],["aiEstimated","money"],["waivedActual","money"],["waivedEstimated","money"],
        ["storageActual","money"],["storageEstimated","money"],["missing"],["waived"]]);
    }
    if (showDs && ds) {
      const s=ds.snapshot;
      html+=live("DS",[["reports",s.reports],["unknown",s.unknown],["unknownAmount",s.unknownAmount,"money"],["mismatches",s.mismatches],
        ["paid",s.paid,"money"],["gift",s.gift,"money"],["reserved",s.reserved,"money"]]);
      html+=freshness(ds.observed,s.lastGeneration);
      html+=group("DS · "+text("activity"),ds.periods,[...activity,["signups","people"],["generations"],["unpriced"]]);
      html+=group(text("wallet"),ds.periods,[["funding","money"],["aerisUsage","money"],["dsUsage","money"]]);
    }
    $("operationsContent").innerHTML = html+'<details><summary>'+text("notes")+'</summary>'+
      ["note1","note2","note3","note4"].map(k=>'<p>'+text(k)+'</p>').join("")+'</details>';
    $("operationsStatus").textContent=t("ops74.window",{from:date(data.end-data.days*86400000),to:date(data.end-1)})+
      (showDs && !ds ? " · "+opsText("offline") : "");
  }

  async function loadOperations() {
    if (!$("operationsDashboard")?.open || !isAdmin()) return;
    const seq=++operationsSequence, session=state.session;
    const current=()=>seq===operationsSequence && session===state.session && isAdmin();
    operationsData=null;
    $("operationsRefresh").disabled=true;
    $("operationsStatus").textContent=opsText("loading");
    $("operationsContent").replaceChildren();
    const days=$("operationsDays").value;
    try {
      const data=await apiGet("/api/admin/operations?days="+days);
      if (!current()) return;
      if (!data?.ok || data.days!==Number(days)) throw Error("Invalid window");
      operationsData=data;
      operationsOwner=session;
      renderOperations();
    } catch {
      if (current()) $("operationsStatus").textContent=opsText("failed");
    } finally {
      if (current()) $("operationsRefresh").disabled=false;
    }
  }

  function bindOperations() {
    const root=$("operationsDashboard");
    if (!root) return;
    root.addEventListener("toggle",()=>root.open ? loadOperations() : clearOperations());
    $("operationsRefresh").addEventListener("click",loadOperations);
    $("operationsDays").addEventListener("change",loadOperations);
    $("operationsScope").addEventListener("change",renderOperations);
    const selectDay=(chart,i)=>{
      const groups=chart.querySelectorAll("g");
      const label=groups[i].dataset.dayLabel;
      const input=chart.querySelector("input");
      input.value=String(i);
      input.setAttribute("aria-valuetext",label);
      chart.querySelector("output").value=label;
      chart.querySelector(".ops-selected")?.classList.remove("ops-selected");
      groups[i].classList.add("ops-selected");
    };
    $("operationsContent").addEventListener("input",event=>{
      if (event.target.matches('.ops-trend input')) selectDay(event.target.closest("figure"),event.target.valueAsNumber);
    });
    $("operationsContent").addEventListener("click",event=>{
      const day=event.target.closest('g[data-day-label]');
      if (day) selectDay(day.closest("figure"),[...day.parentElement.children].indexOf(day));
      const view=event.target.closest("[data-ops-jump]")?.dataset.opsJump;
      if (!view || !isAdmin() || !switchAdminView(view)) return;
      clearOperations();
      document.querySelector('[data-admin-view="'+view+'"]')?.focus();
    });
    const translateOperations=()=>{
      for (const option of $("operationsDays").options) option.textContent=t("ops74.days",{n:option.value});
      renderOperations();
    };
    translateOperations();
    document.addEventListener("aeris-language-change",translateOperations);
    new MutationObserver(()=>{
      if ($("adminPanel").classList.contains("hidden") && root.open) clearOperations();
    }).observe($("adminPanel"),{attributes:true,attributeFilter:["class"]});
  }

  function bindControls() {
    bindOperations();
    showSection = mountControlCenter($("adminControlCenter"),host,switchAdminView);
    $("refreshAdminBtn").addEventListener("click", () => loadAdminData({ priorityOnly: false }));
    $("leaveAdminBtn").addEventListener("click", leaveAdminPanel);
    $("adminUserSearch").addEventListener("input", () => {
      window.clearTimeout(adminUserSearchTimer);
      markAdminUserSearchPending();
      adminUserSearchTimer = window.setTimeout(() => loadAdminUsers({ page: 1 }), 250);
    });
    $("adminUserMatch").addEventListener("change", () => {
      window.clearTimeout(adminUserSearchTimer);
      markAdminUserSearchPending();
      loadAdminUsers({ page: 1 });
    });
    $("adminUserFilter")?.addEventListener("change", () => renderAdminUsers());
    $("adminUserLoadMoreBtn").addEventListener("click", () => loadAdminUsers({ page: adminUserPage.page + 1, append: true }));
    $("adminConsistencyCheckBtn")?.addEventListener("click", (event) => {
      void withInteractionFeedback(event.currentTarget, "admin-consistency-check", () => runAdminMembershipConsistencyCheck());
    });
    $("adminUserList").addEventListener("click", (event) => {
      const copyButton = event.target.closest("[data-copy-user-id]");
      if (copyButton) {
        event.stopPropagation();
        copyTextWithFeedback(copyButton.dataset.copyUserId, copyButton);
        return;
      }
      const walletButton = event.target.closest("[data-user-wallet]");
      if (walletButton) {
        const user = adminUserById(walletButton.closest("[data-user-id]").dataset.userId);
        if (user) switchAdminView("adminRechargeView", "adjustments", {target:{id:user.id,username:user.username}});
        return;
      }
      const auditBtn = event.target.closest("[data-admin-user-audit]");
      if (auditBtn) {
        event.stopPropagation();
        void openAdminMembershipAudit(auditBtn.closest("[data-user-id]").dataset.userId);
        return;
      }
      const button = event.target.closest("[data-admin-edit]");
      if (button && !button.disabled) {
        openAdminEditor(button.closest("[data-user-id]").dataset.userId);
        return;
      }
      if (event.target.closest("button, a, input, select, textarea, summary, details")) return;
      const row = event.target.closest("[data-user-id][data-row-clickable='true']");
      if (row) openAdminEditor(row.dataset.userId);
    });
    $("adminRechargeSearch")?.addEventListener("input", () => renderAdminRecharge());
    $("adminRechargeStatusFilter")?.addEventListener("change", () => renderAdminRecharge());
    $("adminRechargeList")?.addEventListener("click", (event) => {
      if (event.target.closest("button, a, input, select, textarea, summary, details")) return;
      const row = event.target.closest("[data-request-id][data-row-clickable='true']");
      if (row) openAdminRechargeDetail(row.dataset.requestId);
    });
    $("adminAuditSearch")?.addEventListener("input", () => renderAdminAudit());
    $("adminAuditResultFilter")?.addEventListener("change", () => renderAdminAudit());
    $("adminAuditList")?.addEventListener("click", (event) => {
      if (event.target.closest("button, a, input, select, textarea, summary, details")) return;
      const row = event.target.closest("[data-audit-idx][data-row-clickable='true']");
      if (row) openAdminAuditDetail(Number(row.dataset.auditIdx));
    });
    $("adminLoginSearch")?.addEventListener("input", () => renderAdminLoginLogs());
    $("adminLoginResultFilter")?.addEventListener("change", () => renderAdminLoginLogs());
    $("adminLoginList")?.addEventListener("click", (event) => {
      if (event.target.closest("button, a, input, select, textarea, summary, details")) return;
      const row = event.target.closest("[data-login-idx][data-row-clickable='true']");
      if (row) openAdminLoginDetail(Number(row.dataset.loginIdx));
    });
    $("adminToolStatsSearch")?.addEventListener("input", () => renderAdminToolStats());
    $("adminToolStatsSort")?.addEventListener("change", () => renderAdminToolStats());
    document.querySelectorAll("[data-admin-jump]").forEach((button) => button.addEventListener("click", () => {
      switchAdminView(button.dataset.adminJump);
    }));
    $("adminMessageForm")?.addEventListener("submit", sendAdminMessage);
    $("adminMessageFilterTabs")?.querySelectorAll("[data-admin-msg-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        adminMessageFilter = btn.dataset.adminMsgFilter || "all";
        $("adminMessageFilterTabs")?.querySelectorAll("[data-admin-msg-filter]").forEach((el) => {
          const active = el === btn;
          el.className = active ? "button-secondary is-active" : "button-ghost";
          el.setAttribute("aria-selected", String(active));
        });
        renderAdminMessages();
      });
    });
    $("adminMessageTargetSearch")?.addEventListener("input", () => {
      window.clearTimeout(adminMessageTargetSearchTimer);
      adminMessageTargetSearchTimer = window.setTimeout(loadAdminMessageTargets, 250);
    });
    $("adminRoleUserSearch")?.addEventListener("input", () => {
      window.clearTimeout(adminRoleUserSearchTimer);
      adminRoleUserSearchTimer = window.setTimeout(loadAdminRoleCandidates, 250);
    });
    $("adminMessageScope")?.addEventListener("change", () => {
      if ($("adminMessageScope").value === "single" && adminMessageSelectedUserIds.size > 1) {
        const firstUserId = adminMessageSelectedUserIds.values().next().value;
        adminMessageSelectedUserIds.clear();
        if (firstUserId) adminMessageSelectedUserIds.add(firstUserId);
      }
      renderAdminMessageTargets();
      updateAdminMessageLivePreview();
    });
    ["adminMessageTitle", "adminMessageBody", "adminMessageActionLabel"].forEach((id) => $(id)?.addEventListener("input", updateAdminMessageLivePreview));
    ["adminMessageCategory", "adminMessagePriority", "adminMessageActionRoute", "adminMessageChannel", "adminMessageType", "adminMessageRequiresConfirmation", "adminMessagePurpose"].forEach((id) => $(id)?.addEventListener("change", updateAdminMessageLivePreview));
    $("grantAdminRoleBtn")?.addEventListener("click", grantSelectedAdminRole);
  }

  function bindTabs() {
    const adminTabButtons = [...document.querySelectorAll("[data-admin-view]")];
    adminTabButtons.forEach((button) => {
      button.addEventListener("click", () => switchAdminView(button.dataset.adminView));
      button.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        const visible = adminTabButtons.filter((item) => !item.classList.contains("hidden"));
        const idx = visible.indexOf(button);
        if (idx === -1 || !visible.length) return;
        event.preventDefault();
        let nextIdx = idx;
        if (event.key === "ArrowRight") nextIdx = (idx + 1) % visible.length;
        else if (event.key === "ArrowLeft") nextIdx = (idx - 1 + visible.length) % visible.length;
        else if (event.key === "Home") nextIdx = 0;
        else if (event.key === "End") nextIdx = visible.length - 1;
        const target = visible[nextIdx];
        target.focus({ preventScroll: true });
        switchAdminView(target.dataset.adminView);
      });
    });
    $("adminFeedbackSearch").addEventListener("input", () => {
      window.clearTimeout(adminFeedbackSearchTimer);
      adminFeedbackSearchTimer = window.setTimeout(loadAdminFeedback, 250);
    });
    ["adminFeedbackType", "adminFeedbackStatus"].forEach((id) => $(id).addEventListener("change", loadAdminFeedback));
  }

  function connectPanels({ loadAdminEmailCenter, loadAdminObservability, loadAdminCostControl }) {
    loadAdminEmailCenterFn = loadAdminEmailCenter;
    loadAdminObservabilityFn = loadAdminObservability;
    loadAdminCostControlFn = loadAdminCostControl;
  }

  function clearFeedback() { adminFeedback = []; clearOperations(); }
  function resetEditorSnapshot() { adminEditInitialSnapshot = ""; }

  return {
    bindControls, bindTabs, connectPanels, clearFeedback, resetEditorSnapshot, resetAdminKpis,
    isAdminEditDirty, loadAdminFeedback, showAdminPanel,
    updateAdminMembershipFields, saveAdminMembership, updateAdminToolsOverride,
    saveAdminSecret, adminUserAction,
    get adminFeedback() { return adminFeedback; },
  };
}
