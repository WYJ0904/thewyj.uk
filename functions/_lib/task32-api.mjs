import {
  apiError,
  classifyCloudError,
  enforceD1RateLimit,
  featureFlags,
  jsonResponse,
} from "./cloudflare-foundation.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { Task32Error } from "./task32-model.mjs";
import { buildCostOverview, updateBudgetConfig } from "./task32-service.mjs";

const ROUTES = new Map([
  ["GET /api/admin/cost/overview", { mode: "read", limit: 120, window: 60 }],
  ["POST /api/admin/cost/budget", { mode: "write", limit: 30, window: 60, body: 4 * 1024 }],
]);

const METHODS_BY_PATH = new Map();
for (const key of ROUTES.keys()) {
  const splitAt = key.indexOf(" ");
  const method = key.slice(0, splitAt);
  const path = key.slice(splitAt + 1);
  if (!METHODS_BY_PATH.has(path)) METHODS_BY_PATH.set(path, new Set());
  METHODS_BY_PATH.get(path).add(method);
}

function requestId(context) {
  return context.data?.requestId || "";
}

async function readJson(request, maxBytes) {
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > maxBytes) throw new Task32Error("请求内容过大", 413, "request_too_large");
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > maxBytes) throw new Task32Error("请求内容过大", 413, "request_too_large");
  try {
    const data = JSON.parse(new TextDecoder().decode(bytes) || "{}");
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("object required");
    return data;
  } catch {
    throw new Task32Error("请求 JSON 格式无效", 400, "invalid_json");
  }
}

export async function handleTask32Request(context) {
  const url = new URL(context.request.url);
  const path = url.pathname;
  const method = context.request.method.toUpperCase();
  const allowedMethods = METHODS_BY_PATH.get(path);
  if (!allowedMethods) return null;
  if (!allowedMethods.has(method)) {
    return apiError("method_not_allowed", "请求方法无效", 405, requestId(context), {
      headers: { Allow: [...allowedMethods].join(", ") },
    });
  }

  const descriptor = ROUTES.get(`${method} ${path}`);
  const flags = featureFlags(context.env);
  if (!flags.cloudFoundation || !flags.task12CloudAccounts) {
    return apiError("cloud_accounts_disabled", "云端服务当前未启用", 503, requestId(context), { retryable: true });
  }

  try {
    const auth = await resolveTask12Account(context);
    if (!auth.authenticated) {
      return apiError(String(auth.code || "authentication_required"), "登录会话无效", auth.status || 401, requestId(context));
    }
    if (!auth.account?.is_admin) {
      return apiError("forbidden", "无管理员权限", 403, requestId(context));
    }
    const rate = await enforceD1RateLimit(context, {
      enabled: flags.d1RateLimit,
      limit: descriptor.limit,
      windowSeconds: descriptor.window,
      scope: `task32:${method}:${path}`,
      subject: auth.account.id,
    });
    if (!rate.allowed) {
      return apiError("rate_limited", "请求过于频繁，请稍后重试", 429, requestId(context), {
        retryable: true,
        headers: { "Retry-After": String(rate.retryAfter || 60) },
      });
    }

    if (method === "GET" && path === "/api/admin/cost/overview") {
      const days = Math.max(1, Math.min(Number(url.searchParams.get("days") || 30), 90));
      const overview = await buildCostOverview(context.env, { days });
      return jsonResponse({ ok: true, ...overview }, 200, requestId(context), {
        "Cache-Control": "private, no-store",
      });
    }

    if (method === "POST" && path === "/api/admin/cost/budget") {
      const payload = await readJson(context.request, descriptor.body);
      const updated = await updateBudgetConfig(context.env.WYJ_DB, auth.account, payload);
      return jsonResponse({ ok: true, budget: updated }, 200, requestId(context), {
        "Cache-Control": "private, no-store",
      });
    }

    return null;
  } catch (error) {
    if (error instanceof Task32Error) {
      return apiError(error.code, error.message, error.status, requestId(context), {
        retryable: error.retryable,
      });
    }
    const classified = classifyCloudError(error);
    return apiError(classified.code, classified.message, classified.status, requestId(context), {
      retryable: classified.retryable,
    });
  }
}
