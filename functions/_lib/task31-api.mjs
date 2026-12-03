import {
  apiError,
  classifyCloudError,
  enforceD1RateLimit,
  featureFlags,
  jsonResponse,
} from "./cloudflare-foundation.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { isAdminAccount } from "./task12-model.mjs";
import { TASK31_BUILD, Task31Error } from "./task31-model.mjs";
import {
  adminObservabilityOverview,
  applyIncidentAction,
  evaluateAlerts,
  publicObservabilitySummary,
  recordClientEvents,
  runRetentionCleanup,
  scheduleUnattendedMaintenance,
} from "./task31-service.mjs";

const ROUTES = new Map([
  ["GET /api/observability/public", { auth: "public", body: 0, limit: 120, window: 60 }],
  ["POST /api/observability/client-events", { auth: "optional", body: 16 * 1024, limit: 60, window: 60 }],
  ["GET /api/admin/observability/overview", { auth: "admin", body: 0, limit: 60, window: 60 }],
  ["POST /api/admin/observability/alerts/evaluate", { auth: "admin", body: 2 * 1024, limit: 20, window: 60 }],
  ["POST /api/admin/observability/alerts/action", { auth: "admin", body: 4 * 1024, limit: 30, window: 60 }],
  ["POST /api/admin/observability/retention/cleanup", { auth: "admin", body: 2 * 1024, limit: 10, window: 60 }],
]);

const METHODS_BY_PATH = new Map();
for (const key of ROUTES.keys()) {
  const idx = key.indexOf(" ");
  const method = key.slice(0, idx);
  const pathname = key.slice(idx + 1);
  if (!METHODS_BY_PATH.has(pathname)) METHODS_BY_PATH.set(pathname, new Set());
  METHODS_BY_PATH.get(pathname).add(method);
}

function requestId(context) {
  return context.data?.requestId || "";
}

async function readJson(request, maxBytes) {
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > maxBytes) throw new Task31Error("监控请求内容过大", 413, "request_too_large");
  const rawBuffer = await request.arrayBuffer();
  if (rawBuffer.byteLength > maxBytes) throw new Task31Error("监控请求内容过大", 413, "request_too_large");
  const text = new TextDecoder().decode(rawBuffer).trim();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Task31Error("JSON 请求格式无效", 400, "invalid_json");
  }
}

export async function handleTask31Request(context) {
  const url = new URL(context.request.url);
  const method = context.request.method.toUpperCase();
  const routeKey = `${method} ${url.pathname}`;
  const descriptor = ROUTES.get(routeKey);
  if (!descriptor) {
    const allowed = METHODS_BY_PATH.get(url.pathname);
    if (!allowed) return null;
    return apiError("method_not_allowed", "此接口不支持当前请求方法", 405, requestId(context), {
      headers: { Allow: [...allowed].join(", ") },
    });
  }

  const flags = featureFlags(context.env);
  if (!flags.cloudFoundation) {
    return apiError("cloud_foundation_not_enabled", "云服务基础环境未就绪", 503, requestId(context), { retryable: true });
  }

  try {
    let account = null;
    if (descriptor.auth === "admin") {
      const auth = await resolveTask12Account(context);
      if (!auth.authenticated || !auth.account) {
        return apiError(
          auth.code || "authentication_required",
          auth.message || "请先登录后再访问系统诊断与可观测面板",
          auth.status || 401,
          requestId(context),
        );
      }
      if (!isAdminAccount(auth.account)) {
        return apiError("forbidden", "仅管理员可访问系统可观测诊断面板", 403, requestId(context));
      }
      account = auth.account;
    } else if (descriptor.auth === "optional") {
      const auth = await resolveTask12Account(context).catch(() => ({ authenticated: false, account: null }));
      if (auth?.authenticated && auth.account) account = auth.account;
    }

    const rate = await enforceD1RateLimit(context, {
      enabled: flags.d1RateLimit,
      limit: descriptor.limit,
      windowSeconds: descriptor.window,
      scope: routeKey,
      subject: account?.id || "",
    });
    if (!rate.allowed) {
      return apiError("rate_limited", "监控请求过于频繁，请稍后重试", 429, requestId(context), {
        retryable: true,
        headers: { "Retry-After": String(rate.retryAfterSeconds || 60) },
      });
    }

    const waitUntil = typeof context.waitUntil === "function" ? context.waitUntil.bind(context) : null;

    if (routeKey === "GET /api/observability/public") {
      const summary = await publicObservabilitySummary(context.env);
      await scheduleUnattendedMaintenance(context.env, waitUntil);
      return jsonResponse({ ok: true, ...summary, build: TASK31_BUILD }, 200, requestId(context), {
        "Cache-Control": "no-store",
      });
    }

    if (routeKey === "POST /api/observability/client-events") {
      const payload = await readJson(context.request, descriptor.body);
      const result = await recordClientEvents(context.env, payload, {
        account,
        requestId: requestId(context),
        waitUntil,
      });
      return jsonResponse({ ok: true, ...result, build: TASK31_BUILD }, 202, requestId(context));
    }

    if (routeKey === "GET /api/admin/observability/overview") {
      const windowHours = Number(url.searchParams.get("hours") || 24);
      const overview = await adminObservabilityOverview(context.env, { windowHours });
      return jsonResponse({ ok: true, ...overview, build: TASK31_BUILD }, 200, requestId(context), {
        "Cache-Control": "no-store",
      });
    }

    if (routeKey === "POST /api/admin/observability/alerts/evaluate") {
      await readJson(context.request, descriptor.body);
      const result = await evaluateAlerts(context.env, { triggerRecovery: true });
      return jsonResponse({ ok: true, evaluation: result, build: TASK31_BUILD }, 200, requestId(context));
    }

    if (routeKey === "POST /api/admin/observability/alerts/action") {
      const payload = await readJson(context.request, descriptor.body);
      const incident = await applyIncidentAction(context.env.WYJ_DB, account, {
        incidentId: payload?.incident_id,
        action: payload?.action,
        muteMinutes: payload?.mute_minutes,
      });
      return jsonResponse({ ok: true, incident, build: TASK31_BUILD }, 200, requestId(context));
    }

    if (routeKey === "POST /api/admin/observability/retention/cleanup") {
      const payload = await readJson(context.request, descriptor.body);
      const cleanup = await runRetentionCleanup(context.env.WYJ_DB, {
        retentionDays: payload?.retention_days,
        bucketRetentionDays: payload?.bucket_retention_days,
      });
      return jsonResponse({ ok: true, cleanup, build: TASK31_BUILD }, 200, requestId(context));
    }

    return null;
  } catch (error) {
    if (error instanceof Task31Error) {
      return apiError(error.code, error.message, error.status, requestId(context), {
        details: error.details,
      });
    }
    const classified = classifyCloudError(error);
    return apiError(classified.code, classified.message, classified.status, requestId(context), {
      retryable: classified.retryable,
    });
  }
}
