import { rechargeMembership } from '../_lib/task74-recharge-membership.mjs';
import { storageRequest } from "../_lib/task71-api.mjs";
import { inviteEventRequest } from "../_lib/task77-event-api.mjs";
import {handleModeration} from '../_lib/task44-api.mjs';
import { apiError, featureFlags, jsonResponse } from "../_lib/cloudflare-foundation.mjs";
import { handleTask11Request } from "../_lib/task11-api.mjs";
import { handleTrial } from "../_lib/task76-api.mjs";
import { handleTask12Request } from "../_lib/task12-api.mjs";
import { handleTask13Request } from "../_lib/task13-api.mjs";
import { handleTask14Request } from "../_lib/task14-api.mjs";
import { handleTask15Request } from "../_lib/task15-api.mjs";
import { handleTask16Request } from "../_lib/task16-api.mjs";
import { handleTask18Request } from "../_lib/task18-api.mjs";
import { handleTask20Request } from "../_lib/task20-api.mjs";
import { handleTask21Request } from "../_lib/task21-api.mjs";
import { handleTask22Request } from "../_lib/task22-api.mjs";
import { handleSecureFileRequest } from '../_lib/secure-file-api.mjs';
import { readFileJson } from '../_lib/secure-file-policy.mjs';
import { handleTask25Request } from "../_lib/task25-api.mjs";
import { handlePublicUiRequest } from "../_lib/p07-ui-api.mjs";
import { handleTask82Request } from "../_lib/task82-api.mjs";
import { handleTask81Request } from "../_lib/task81-api.mjs";
import { handleTask26Request } from "../_lib/task26-api.mjs";
import { handleTtsRequest } from "../_lib/tts-api.mjs";
import { handleEmailRequest } from "../_lib/email-api.mjs";
import { cookieOnlyWebSession, resolveTask12Account, WEB_SESSION_CONTEXT_HEADER, webSessionContext } from "../_lib/task12-auth.mjs";
import { recordAdminAction } from "../_lib/task18-service.mjs";

import { handleTask27Request } from '../_lib/task27-api.mjs';
import { handleTask27EmailRequest } from '../_lib/task27-email-gateway.mjs';
import { handleTask29Request } from '../_lib/task29-backup-api.mjs';
import { handleTask30Request } from '../_lib/task30-privacy-api.mjs';
import { handleDsNativeRequest } from '../_lib/ds-native-api.mjs';
import { handleGameNativeRequest } from '../_lib/game-native-api.mjs';
import { handleTask31Request } from '../_lib/task31-api.mjs';
import { recordTelemetry } from '../_lib/task31-service.mjs';
import { handleTask32Request } from '../_lib/task32-api.mjs';
import { handleTask74Request } from '../_lib/task74-api.mjs';
import { handleTask35SearchRequest } from "../_lib/task35-search-api.mjs";
import { handleTask36ClipboardRequest } from "../_lib/task36-clipboard-api.mjs";
import { handleWorkflows } from "../_lib/task42-api.mjs";
import { handleDashboardRequest } from "../_lib/task37-dashboard.mjs";
import { handleTask47PortalRequest } from "../_lib/task47-portal-api.mjs";
import { handleTask47V1Request } from "../_lib/task47-v1-api.mjs";
import { handleTask48KnowledgeRequest } from "../_lib/task48-knowledge-api.mjs";
import { handleTask49CurriculumRequest } from "../_lib/task49-curriculum-api.mjs";
import { handleTask50ProfileRequest } from "../_lib/task50-profile-api.mjs";

const SENSITIVE_ADMIN_ACTIONS = Object.freeze({
  "/api/admin/secret": ["password_reset", "user", "user_id"],
  "/api/admin/ban": ["user_ban_state", "user", "user_id"],
  "/api/admin/logout-user": ["user_force_logout", "user", "user_id"],
  "/api/admin/delete-user": ["user_delete", "user", "user_id"],
  "/api/admin/recharge/process": ["payment_review", "payment_order", "request_id"],
  "/api/admin/recharge/refund": ["payment_refund", "payment_order", "request_id"],
  "/api/admin/membership/issue": ["membership_manage", "user", "user_id"],
  "/api/admin/membership/revoke": ["membership_manage", "code", "id"],
  "/api/admin/membership/manage": ["membership_manage", "user", "user_id"],
  "/api/admin/membership": ["membership_manage_legacy", "user", "user_id"],
  "/api/admin/entitlement": ["entitlement_manage", "user", "user_id"],
  "/api/admin/feedback/update": ["feedback_manage", "feedback", "feedback_id"],
  "/api/admin/task11/import": ["task11_import", "migration", "source_key"],
  "/api/admin/task13/import": ["task13_import", "migration", "source_key"],
  "/api/admin/task14/cleanup": ["task14_cleanup", "operation", "mode"],
  "/api/admin/task14/import": ["task14_import", "migration", "source_key"],
  "/api/admin/task14/import/rollback": ["task14_import_rollback", "migration", "source_key"],
  "/api/admin/task15/import": ["task15_import", "migration", "source_key"],
  "/api/admin/task15/import/rollback": ["task15_import_rollback", "migration", "source_key"],
  "/api/admin/task16/import": ["task16_import", "migration", "source_key"],
  "/api/admin/task16/import/rollback": ["task16_import_rollback", "migration", "source_key"],
  "/api/admin/task22/cleanup": ["task22_cleanup", "operation", "mode"],
  "/api/admin/email/test-send": ["email_test_send", "email", "recipient"],
  "/api/admin/email/send": ["email_admin_send", "email_batch", "preview_token"],
  "/api/admin/email/deliveries/retry": ["email_delivery_retry", "email_delivery", "delivery_id"],
  "/api/admin/email/inbound/reply": ["email_inbound_reply", "email_thread", "thread_id"],
  "/api/admin/email/inbound/status": ["email_inbound_status", "email_thread", "thread_id"],
  "/api/admin/email/templates": ["email_template_update", "email_template", "template_key"],
  "/api/admin/email/user-binding": ["email_user_binding_update", "user", "user_id"],
  "/api/admin/observability/alerts/action": ["observability_alert_action", "alert_incident", "incident_id"],
  "/api/admin/observability/alerts/evaluate": ["observability_alert_evaluate", "alert_rule", "mode"],
  "/api/admin/observability/retention/cleanup": ["observability_retention_cleanup", "operation", "mode"],
  "/api/admin/cost/budget": ["cost_budget_update", "budget", "budget_key"],
  "/api/admin/knowledge/quotas": ["knowledge_quotas_update", "quota", "tier"],
  "/api/admin/curriculum/packs/import": ["curriculum_pack_import", "curriculum_pack", "id"],
  "/api/admin/public-content/moderate": ["public_content_moderate", "public_content", "target_id"],
});

async function auditSensitiveAdminRequest(context, response, bodyRequest, descriptor) {
  if (!descriptor || !context.env?.WYJ_DB) return;
  try {
    const authenticated = await resolveTask12Account(context, { touch: false });
    if (!authenticated.authenticated || !authenticated.account.is_admin) return;
    let payload = {};
    try { payload = await readFileJson(bodyRequest,512*1024); } catch (_) { payload = {}; }
    const [action, targetType, targetField] = descriptor;
    let errorCode = "";
    if (!response.ok) {
      try {
        const errorPayload = await response.clone().json();
        errorCode = String(errorPayload?.code || errorPayload?.error?.code || "admin_request_failed");
      }
      catch (_) { errorCode = "admin_request_failed"; }
    }
    await recordAdminAction(context.env.WYJ_DB, authenticated.account, {
      targetType,
      targetId: String(payload?.[targetField] || "").slice(0, 120),
      targetLabel: action,
      action,
      success: response.ok,
      after: { http_status: response.status },
      errorCode,
      requestId: context.data?.requestId || "",
    });
  } catch (_) {
    // Auditing must not replace the original API response during staged schema rollout.
  }
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const pathname = url.pathname;
  const requestedContext = context.request.headers.get(WEB_SESSION_CONTEXT_HEADER);
  const requestId = context.data?.requestId || "";
  const route = `${context.request.method} ${pathname}`;
  if (pathname === "/api/v1" || pathname.startsWith("/api/v1/")) {
    const startedAtMs = Date.now();
    const v1Response = await handleTask47V1Request(context);
    await recordApiRequestTelemetry(context, pathname, v1Response, Date.now() - startedAtMs);
    return v1Response;
  }
  if (route === "GET /api/auth/session") {
    const token = requestedContext === "restore" && !url.search && cookieOnlyWebSession(context.request);
    if (!token) return apiError("authentication_required", "请先登录", 401, requestId);
    if (!featureFlags(context.env).task12CloudAccounts) return apiError("cloud_accounts_disabled", "云端账户服务当前未启用", 503, requestId);
    const auth = await resolveTask12Account(context, { token, touch: false });
    if (!auth.authenticated) return apiError(auth.code, "账户会话不可用", auth.status, requestId);
    return jsonResponse({ account_context: await webSessionContext(token) }, 200, requestId);
  }
  if (pathname === "/api/auth/session") {
    return apiError("method_not_allowed", "仅支持读取会话", 405, requestId, { headers: { Allow: "GET" } });
  }
  if (requestedContext !== null) {
    const token = cookieOnlyWebSession(context.request);
    if (!token || requestedContext !== await webSessionContext(token)) {
      return apiError("canonical_session_invalid", "登录会话已变更，请重新验证", 401, requestId);
    }
    // Use the already verified session through the existing API and step-up guards.
    const headers = new Headers(context.request.headers);
    headers.delete(WEB_SESSION_CONTEXT_HEADER);
    headers.set("X-Session-Token", token);
    context = { ...context, request: new Request(context.request, { headers }) };
  }
  const startedAtMs = Date.now();
  const sensitiveDescriptor = context.request.method.toUpperCase() === "POST"
    ? SENSITIVE_ADMIN_ACTIONS[pathname]
    : null;
  const bodyRequest = sensitiveDescriptor ? context.request.clone() : null;
  const response = await handleModeration(context)
    || await handleTask74Request(context)
    || await handleTask31Request(context)
    || await handleTask32Request(context)
    || await handleTask35SearchRequest(context)
    || await handleTask36ClipboardRequest(context)
    || await handleWorkflows(context)
    || await handleDashboardRequest(context)
    || await handleTask47PortalRequest(context)
    || await storageRequest(context)
    || await rechargeMembership(context)
    || await inviteEventRequest(context)
    || await handleDsNativeRequest(context)
    || await handleGameNativeRequest(context)
    || await handleTask27EmailRequest(context,handleEmailRequest)
    || await handleTask27Request(context)
    || await handleTask29Request(context)
    || await handleTask30Request(context)
    || await handleTrial(context)
    || await handleTask12Request(context)
    || await handleTask20Request(context)
    || await handleTask18Request(context)
    || await handleTask25Request(context)
    || await handlePublicUiRequest(context)
    || await handleTask82Request(context)
    || await handleTask81Request(context)
    || await handleTask26Request(context)
    || await handleTask21Request(context)
    || await handleSecureFileRequest(context)
    || await handleTask48KnowledgeRequest(context)
    || await handleTask49CurriculumRequest(context)
    || await handleTask50ProfileRequest(context)
    || await handleTask22Request(context)
    || await handleTtsRequest(context)
    || await handleEmailRequest(context)
    || await handleTask13Request(context)
    || await handleTask14Request(context)
    || await handleTask11Request(context)
    || await handleTask15Request(context)
    || await handleTask16Request(context)
    || apiError("api_route_not_found", "接口不存在", 404, context.data?.requestId || "");
  if (sensitiveDescriptor) {
    await auditSensitiveAdminRequest(context, response, bodyRequest, sensitiveDescriptor);
  }
  await recordApiRequestTelemetry(context, pathname, response, Date.now() - startedAtMs);
  return response;
}

function classifyTelemetryDomain(pathname) {
  if (pathname.startsWith("/api/auth/") || pathname.startsWith("/api/ds/")) return "auth_sso";
  if (pathname.startsWith("/api/finance/ai/")) return "finance_ai";
  if (pathname.startsWith("/api/notification/") || pathname.startsWith("/api/finance/")) return "finance_sync";
  if (pathname.startsWith("/api/transfer/") || pathname.startsWith("/api/secure-files/")) return "file_transfer";
  return "web_api";
}

function classifyTelemetryStage(pathname, domain) {
  if (domain !== "finance_sync") return "request";
  if (pathname.includes("/hints")) return "cloud_receipt";
  if (pathname.includes("/ingest")) return "cloud_upload";
  if (pathname.includes("/currencies")) return "currency_resolve";
  if (pathname.includes("/sync") || pathname.includes("/changes") || pathname.includes("/bootstrap")) {
    return "cross_client_sync";
  }
  return "cloud_upload";
}

async function recordApiRequestTelemetry(context, pathname, response, latencyMs) {
  if (pathname === "/api/temporary/room/live") return;
  if (!context?.env?.WYJ_DB) return;
  if (pathname.startsWith("/api/observability/") && response.status < 500) return;
  if (pathname.startsWith("/api/admin/observability/") && response.status < 500) return;
  const domain = classifyTelemetryDomain(pathname);
  const status = Number(response.status || 200);
  // Keep normal web_api telemetry to 5xx/429 and critical domain telemetry to avoid unrequested write bloat.
  if (domain === "web_api" && status < 500 && status !== 429) return;
  const severity = status >= 500 ? "error" : (status === 429 || (status >= 400 && !(domain === "auth_sso" && status === 401 && context.request.method === "GET"))) ? "warn" : "info";
  const stage = classifyTelemetryStage(pathname, domain);
  await recordTelemetry(context.env, {
    domain,
    stage,
    severity,
    errorCode: status >= 400 ? `http_${status}` : "ok",
    platform: "edge",
    routeKey: pathname,
    httpStatus: status,
    latencyMs,
    summary: `${domain}:${stage}:http_${status}`,
  }, {
    waitUntil: typeof context.waitUntil === "function" ? context.waitUntil.bind(context) : null,
    requestId: context.data?.requestId || "",
  });
}
