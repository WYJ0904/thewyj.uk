import { jsonReader, methodNotAllowed, methodsByPath, requestId, routeRateLimit } from "./server-http.mjs";
import {
  apiError,
  classifyCloudError,
  featureFlags,
  jsonResponse,
} from "./cloudflare-foundation.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { readOperations } from "./task74-operations.mjs";
import { Task32Error } from "./task32-model.mjs";
import { buildCostOverview, updateBudgetConfig } from "./task32-service.mjs";

const ROUTES = new Map([
  ["GET /api/admin/operations", { mode: "read", limit: 12, window: 60 }],
  ["GET /api/admin/cost/overview", { mode: "read", limit: 120, window: 60 }],
  ["POST /api/admin/cost/budget", { mode: "write", limit: 30, window: 60, body: 4 * 1024 }],
]);

const METHODS_BY_PATH = methodsByPath(ROUTES);

const readJson = jsonReader(Task32Error, { objectOnly: true });

export async function handleTask32Request(context) {
  const url = new URL(context.request.url);
  const path = url.pathname;
  const method = context.request.method.toUpperCase();
  const allowedMethods = METHODS_BY_PATH.get(path);
  if (!allowedMethods) return null;
  if (!allowedMethods.has(method)) {
    return methodNotAllowed(allowedMethods, requestId(context), "请求方法无效");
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
    const rate = await routeRateLimit(context, flags, descriptor, {
      scope: `task32:${method}:${path}`,
      subject: auth.account.id,
    });
    if (!rate.allowed) {
      return apiError("rate_limited", "请求过于频繁，请稍后重试", 429, requestId(context), {
        retryable: true,
        headers: { "Retry-After": String(rate.retryAfter || 60) },
      });
    }

    if (method === "GET" && path === "/api/admin/operations") {
      const days = url.searchParams.get("days") ?? "30";
      if (!["7","30","90"].includes(days) || [...url.searchParams].length > 1 ||
          [...url.searchParams.keys()].some(key => key !== "days")) {
        return apiError("invalid_window", "无效时间范围", 400, requestId(context));
      }
      const overview = await readOperations(context.env, auth.account, Number(days), requestId(context));
      return jsonResponse({ok: true, ...overview}, 200, requestId(context), {"Cache-Control":"private, no-store"});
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
