import {
  apiError,
  enforceD1RateLimit,
  featureFlags,
  jsonResponse,
  sameOriginResult,
} from "./cloudflare-foundation.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { enrichAccountWithTask13 } from "./task13-service.mjs";
import { readFileJson, SecureFileError } from "./secure-file-policy.mjs";
import {
  TASK47_API_VERSION,
  Task47Error,
} from "./task47-api-tokens-model.mjs";
import {
  createUserApiToken,
  isDeveloperApiFeatureEnabled,
  listUserApiPortalOverview,
  revokeUserApiToken,
} from "./task47-api-tokens-service.mjs";
import { buildSyntheticSandboxPayload } from "./task47-openapi.mjs";

const ROUTES = new Map([
  ["GET /api/developer/overview", { body: 0, limit: 120, window: 60 }],
  ["GET /api/developer/sandbox", { body: 0, limit: 120, window: 60 }],
  ["POST /api/developer/tokens", { body: 8 * 1024, limit: 30, window: 60 }],
  ["POST /api/developer/tokens/revoke", { body: 4 * 1024, limit: 60, window: 60 }],
]);

const METHODS_BY_PATH = new Map();
for (const key of ROUTES.keys()) {
  const [method, path] = key.split(" ");
  if (!METHODS_BY_PATH.has(path)) METHODS_BY_PATH.set(path, new Set());
  METHODS_BY_PATH.get(path).add(method);
}

function assertAllowedFields(payload, allowed) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Task47Error("请求内容必须为 JSON 对象", 400, "invalid_json");
  }
  for (const key of Object.keys(payload)) {
    if (!allowed.has(key)) {
      throw new Task47Error(`包含不允许的字段: ${key}`, 400, "task47_fields_forbidden");
    }
  }
}

export async function handleTask47PortalRequest(context) {
  const url = new URL(context.request.url);
  const pathname = url.pathname;
  if (!pathname.startsWith("/api/developer/")) return null;

  const method = context.request.method.toUpperCase();
  const requestId = context.data?.requestId || "";
  const descriptor = ROUTES.get(`${method} ${pathname}`);

  if (!descriptor) {
    const allowed = METHODS_BY_PATH.get(pathname);
    if (!allowed) return null;
    return apiError("method_not_allowed", "此接口不支持当前请求方法", 405, requestId, {
      headers: { Allow: [...allowed].join(", ") },
    });
  }

  try {
    if (!sameOriginResult(context.request).allowed) {
      return apiError("cross_origin_rejected", "只接受同源管理请求", 403, requestId);
    }
    const flags = featureFlags(context.env);
    if (!flags.cloudFoundation || !flags.task12CloudAccounts) {
      return apiError("cloud_accounts_disabled", "云端账户服务当前未启用", 503, requestId);
    }

    const auth = await resolveTask12Account(context);
    if (!auth.authenticated) {
      return apiError(auth.code || "authentication_required", "请先登录有效账户", auth.status || 401, requestId);
    }

    const db = context.env.WYJ_DB;
    const account = flags.task13CloudReads
      ? await enrichAccountWithTask13(db, auth.account)
      : auth.account;

    const rate = await enforceD1RateLimit(context, {
      enabled: flags.d1RateLimit,
      limit: descriptor.limit,
      windowSeconds: descriptor.window,
      scope: `task47_portal:${method}:${pathname}`,
      subject: account.id,
    });
    if (!rate.allowed) {
      return apiError("developer_portal_rate_limited", "开发者中心操作过于频繁，请稍后再试", 429, requestId, {
        retryable: true,
        headers: { "Retry-After": String(rate.retryAfter || 60) },
      });
    }

    if (pathname === "/api/developer/overview") {
      const overview = await listUserApiPortalOverview(db, context.env, account);
      return jsonResponse({ ok: true, ...overview }, 200, requestId);
    }

    if (pathname === "/api/developer/sandbox") {
      const feature = await isDeveloperApiFeatureEnabled(context.env, db);
      if (!feature.enabled) {
        throw new Task47Error("开发者 API 当前未启用", 503, "developer_api_disabled", false, { reason: feature.reason });
      }
      const endpoint = url.searchParams.get("endpoint") || "tools";
      if (!["tools", "favorites"].includes(endpoint)) {
        throw new Task47Error("沙箱示例仅支持 tools 或 favorites", 400, "invalid_query_parameter");
      }
      const lang = url.searchParams.get("lang") || "zh-CN";
      return jsonResponse({
        ...buildSyntheticSandboxPayload(endpoint, lang),
        api_version: TASK47_API_VERSION,
      }, 200, requestId);
    }

    const body = await readFileJson(context.request, descriptor.body);

    if (pathname === "/api/developer/tokens") {
      assertAllowedFields(body, new Set(["name", "scopes", "expires_in_days"]));
      const created = await createUserApiToken(db, context.env, account, body);
      return jsonResponse({ ok: true, ...created }, 201, requestId);
    }

    if (pathname === "/api/developer/tokens/revoke") {
      assertAllowedFields(body, new Set(["id", "reason"]));
      const result = await revokeUserApiToken(db, account, body);
      return jsonResponse({ ok: true, ...result }, 200, requestId);
    }

    return apiError("api_route_not_found", "接口不存在", 404, requestId);
  } catch (error) {
    if (error instanceof Task47Error) {
      return apiError(error.code, error.message, error.status, requestId, {
        retryable: error.retryable,
        details: error.details,
        headers: error.headers || {},
      });
    }
    if (error instanceof SecureFileError || ["Task12Error", "Task13Error"].includes(error?.name)) {
      return apiError(error.code || "task47_bad_request", error.message, error.status || 400, requestId, {
        retryable: Boolean(error.retryable),
      });
    }
    console.error(JSON.stringify({
      event: "task47_portal_error",
      request_id: requestId,
      route: pathname,
      error_name: String(error?.name || "Error"),
    }));
    return apiError("developer_portal_unavailable", "开发者中心服务暂不可用，请稍后重试", 503, requestId, {
      retryable: true,
    });
  }
}
