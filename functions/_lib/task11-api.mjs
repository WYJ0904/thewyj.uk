import { logServerError } from "./server-log.mjs";
import { jsonReader, localizedError, methodNotAllowed, methodsByPath, requestId, response, routeRateLimit } from "./server-http.mjs";
import {
  apiError,
  classifyCloudError,
  featureFlags,
} from "./cloudflare-foundation.mjs";
import { routeAccount, resolveTask12Account } from "./task12-auth.mjs";
import { Task12Error } from "./task12-model.mjs";
import { roadmap, saveRoadmap } from "./task43-roadmap.mjs";
import { Task11Error } from "./task11-model.mjs";
import { extractIdempotencyKey } from "./task33-idempotency.mjs";
import { importTask11Batch, task11ImportCounts } from "./task11-import.mjs";
import {
  createFeedback,
  supplementFeedback,
  ensureTask11Schema,
  listAdminFeedback,
  listChangelog,
  listFeatureVotes,
  listOwnFeedback,
  listTelemetry,
  recordTelemetry,
  setFeatureVote,
  syncLearningData,
  updateAdminFeedback,
} from "./task11-service.mjs";

const ROUTES = new Map([
  ["GET /api/roadmap", { mode: "read", auth: "public", legacy: false, limit: 120, window: 60 }],
  ["GET /api/admin/roadmap", { mode: "read", auth: "admin", limit: 120, window: 60 }],
  ["POST /api/admin/roadmap", { mode: "write", auth: "admin", limit: 60, window: 60, body: 16384 }],
  ["GET /api/changelog", { mode: "read", auth: "public", legacy: false, limit: 120, window: 60 }],
  ["HEAD /api/changelog", { mode: "read", auth: "public", legacy: false, limit: 120, window: 60 }],
  ["POST /api/feedback", { mode: "write", auth: "user", limit: 5, window: 600, body: 32 * 1024 }],
  ["GET /api/feedback/mine", { mode: "read", auth: "user", limit: 120, window: 60 }],
  ["GET /api/feedback/voting", { mode: "read", auth: "user", limit: 120, window: 60 }],
  ["POST /api/feedback/supplement", { mode:"write", auth:"user", limit:5, window:600, body: 16384 }],
  ["POST /api/feedback/vote", { mode: "write", auth: "user", limit: 30, window: 60, body: 4 * 1024 }],
  ["GET /api/admin/feedback", { mode: "read", auth: "admin", limit: 120, window: 60 }],
  ["POST /api/admin/feedback/update", { mode: "write", auth: "admin", limit: 120, window: 60, body: 16 * 1024 }],
  ["POST /api/learning/sync", { mode: "write", auth: "user", limit: 30, window: 60, body: 440 * 1024 }],
  ["POST /api/telemetry", { mode: "write", auth: "public", legacy: false, limit: 60, window: 60, body: 2 * 1024 }],
  ["GET /api/admin/task11/telemetry", { mode: "read", auth: "admin", legacy: false, limit: 120, window: 60 }],
  ["POST /api/admin/task11/import", { mode: "write", auth: "owner", legacy: false, limit: 10, window: 60, body: 512 * 1024, import: true }],
  ["GET /api/admin/task11/import/status", { mode: "write", auth: "owner", legacy: false, limit: 30, window: 60, import: true }],
]);

const METHODS_BY_PATH = methodsByPath(ROUTES);

function publicChangelogResponse(payload, context) {
  return response(payload, 200, context, {
    "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
  });
}

const readJson = jsonReader(Task11Error, { tooLarge: "请求内容过大。", invalid: "请求 JSON 格式无效。" });

async function authenticate(context, requirement, flags) {
  if (requirement === "public") return null;
  if (!flags.task12CloudAccounts) {
    throw new Task11Error("云端账户服务当前未启用", 503, "cloud_accounts_disabled", true);
  }
  try {
    const result = await resolveTask12Account(context);
    return routeAccount(result, requirement, context);
  } catch (error) {
    if (error instanceof Task12Error) {
      throw new Task11Error(error.message, error.status, error.code, error.retryable);
    }
    throw error;
  }
}

function rateLimitError(path, rate, context) {
  const isSync = path === "/api/learning/sync";
  const isTelemetry = path.includes("telemetry");
  const code = isSync
    ? "learning_sync_rate_limited"
    : isTelemetry
      ? "telemetry_rate_limited"
      : "feedback_rate_limited";
  const message = isSync
    ? "学习数据同步过于频繁，请稍后再试"
    : isTelemetry
      ? "统计请求过于频繁，请稍后再试"
      : "反馈操作过于频繁，请稍后再试";
  return apiError(code, message, 429, requestId(context), {
    retryable: true,
    headers: { "Retry-After": String(rate.retryAfter || 60) },
  });
}

async function executeRoute(context, descriptor, account) {
  const url = new URL(context.request.url);
  const path = url.pathname;
  const method = context.request.method.toUpperCase();
  const db = context.env.WYJ_DB;
  if (method === "GET" || method === "HEAD") {
    if (path === "/api/roadmap" || path === "/api/admin/roadmap") {
      return response({ ok: true, ...await roadmap(db, descriptor.auth === "admin") }, 200, context);
    }
    if (path === "/api/changelog") {
      const response = publicChangelogResponse({ ok: true, entries: await listChangelog(db) }, context);
      return method === "HEAD" ? new Response(null, { status: response.status, headers: response.headers }) : response;
    }
    if (path === "/api/feedback/mine") {
      return response({ ok: true, feedback: await listOwnFeedback(db, account, url.searchParams) }, 200, context);
    }
    if (path === "/api/feedback/voting") {
      return response({ ok: true, suggestions: await listFeatureVotes(db, account) }, 200, context);
    }
    if (path === "/api/admin/feedback") {
      return response({ ok: true, ...await listAdminFeedback(db, url.searchParams) }, 200, context);
    }
    if (path === "/api/admin/task11/telemetry") {
      return response({ ok: true, ...await listTelemetry(db, url.searchParams) }, 200, context);
    }
    if (path === "/api/admin/task11/import/status") {
      return response({ ok: true, counts: await task11ImportCounts(db) }, 200, context);
    }
  }

  const payload = await readJson(context.request, descriptor.body);
  const idempotencyKey = extractIdempotencyKey(
    context.request,
    (message, status, code, retryable) => new Task11Error(message, status, code, retryable),
  );
  if (path === "/api/admin/roadmap") {
    return response({ ok:true, ...await saveRoadmap(db, account, payload) }, 200, context);
  }
  if (path === "/api/feedback") {
    const result = await createFeedback(db, account, payload, { idempotencyKey });
    return response({ ok: true, feedback: result.feedback, ...(result.replayed ? { idempotent_replay: true } : {}) }, result.status, context);
  }
  if (path === "/api/feedback/supplement") {
    await supplementFeedback(db, account, payload);
    return response({ ok:true }, 200, context);
  }
  if (path === "/api/feedback/vote") {
    return response({ ok: true, suggestion: await setFeatureVote(db, account, payload) }, 200, context);
  }
  if (path === "/api/admin/feedback/update") {
    return response({ ok: true, feedback: await updateAdminFeedback(db, account, payload) }, 200, context);
  }
  if (path === "/api/learning/sync") {
    return response({ ok: true, ...await syncLearningData(db, account, payload) }, 200, context);
  }
  if (path === "/api/telemetry") {
    return response({ ok: true, ...await recordTelemetry(db, payload) }, 202, context);
  }
  if (path === "/api/admin/task11/import") {
    return response({ ok: true, ...await importTask11Batch(db, payload) }, 200, context);
  }
  throw new Task11Error("接口不存在", 404, "task11_route_not_found");
}

function featureEnabled(descriptor, flags) {
  return descriptor.mode === "read" ? flags.task11CloudReads : flags.task11CloudWrites;
}

function disabledResponse(descriptor, context) {
  if (new URL(context.request.url).pathname === "/api/telemetry") {
    return response({ ok: true, recorded: false, reason: "cloud_writes_disabled" }, 202, context);
  }
  const operation = descriptor.mode === "read" ? "读取" : "写入";
  return apiError(
    descriptor.mode === "read" ? "cloud_reads_disabled" : "cloud_writes_disabled",
    `Task 11 云端${operation}尚未启用。`,
    503,
    requestId(context),
    { retryable: false },
  );
}

function cloudFailure(error, context) {
  const classification = classifyCloudError(error);
  return apiError(
    `task11_${classification}`,
    classification === "quota_exhausted"
      ? "云端免费额度暂时不可用，请稍后重试。"
      : "Task 11 云端服务暂时不可用，请稍后重试。",
    503,
    requestId(context),
    { retryable: true },
  );
}

export async function handleTask11Request(context) {
  const url = new URL(context.request.url);
  const method = context.request.method.toUpperCase();
  const descriptor = ROUTES.get(`${method} ${url.pathname}`);
  if (!descriptor) {
    const allowed = METHODS_BY_PATH.get(url.pathname);
    if (!allowed) return null;
    return methodNotAllowed(allowed, requestId(context), "此接口不支持当前请求方法。");
  }

  const flags = featureFlags(context.env);
  if (descriptor.import) {
    const importEnabled = ["1", "true", "yes", "on"].includes(
      String(context.env?.TASK11_IMPORT_ENABLED || "").trim().toLowerCase(),
    );
    if (!importEnabled) {
      return apiError("task11_import_disabled", "Task 11 导入接口未启用。", 404, requestId(context));
    }
    if (String(context.env?.WYJ_ENVIRONMENT || "").toLowerCase() === "production") {
      const productionEnabled = ["1", "true", "yes", "on"].includes(
        String(context.env?.TASK11_PRODUCTION_IMPORT_ENABLED || "").trim().toLowerCase(),
      );
      const confirmed = context.request.headers.get("X-WYJ-Task11-Production-Confirm")
        === "TASK11-PRODUCTION-MIGRATION";
      if (!productionEnabled || !confirmed) {
        return apiError(
          "task11_production_import_confirmation_required",
          "Production 导入需要单独启用并明确确认。",
          403,
          requestId(context),
        );
      }
    }
  }
  if (!featureEnabled(descriptor, flags)) {
    return disabledResponse(descriptor, context);
  }
  try {
    const ready = await ensureTask11Schema(context.env.WYJ_DB);
    if (!ready) {
      throw new Task11Error(
        "Task 11 云端数据结构尚未就绪。",
        503,
        "task11_schema_not_ready",
        true,
      );
    }
  } catch (error) {
    if (error instanceof Task11Error) {
      return apiError(error.code, error.message, error.status, requestId(context), {
        retryable: error.retryable,
      });
    }
    return cloudFailure(error, context);
  }

  try {
    const account = await authenticate(context, descriptor.auth, flags);
    if (account instanceof Response) return account;
    const rate = await routeRateLimit(context, flags, descriptor, {
      scope: `${method}:${url.pathname}`,
      subject: account?.id || undefined,
    });
    if (!rate.allowed) return rateLimitError(url.pathname, rate, context);
    return await executeRoute(context, descriptor, account);
  } catch (error) {
    if (error instanceof Task11Error) {
      return localizedError(error, context);
    }
    logServerError("task11_cloud_error", error, { requestId: requestId(context), route: url.pathname });
    return cloudFailure(error, context);
  }
}

export const __testing = { METHODS_BY_PATH, ROUTES, readJson };
