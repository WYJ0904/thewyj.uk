import { logServerError } from "./server-log.mjs";
import {
  apiError,
  classifyCloudError,
  enforceD1RateLimit,
  featureFlags,
  jsonResponse,
  sameOriginResult,
} from "./cloudflare-foundation.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { enrichAccountWithTask13 } from "./task13-service.mjs";
import { readFileJson, SecureFileError } from "./secure-file-policy.mjs";
import { CurriculumError } from "./task49-curriculum-pack.mjs";
import {
  completeCurriculumLesson,
  getCurriculumCourseDetail,
  getCurriculumLesson,
  getCurriculumOverview,
  getNextCurriculumDueReview,
  importCurriculumPackAdmin,
  listCurriculumCourses,
  listCurriculumPacksAdmin,
  markLessonStudied,
  rollbackCurriculumPackAdmin,
  setCurriculumPackStatusAdmin,
  submitCurriculumDueReview,
  submitCurriculumExercise,
} from "./task49-curriculum-service.mjs";

const PRIVATE_NO_STORE_HEADERS = Object.freeze({
  "Cache-Control": "private, no-store, no-transform",
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
});

export const CURRICULUM_API_ROUTES = Object.freeze(new Set([
  "GET /api/curriculum/overview",
  "GET /api/curriculum/courses",
  "GET /api/curriculum/courses/:id",
  "GET /api/curriculum/lessons/:id",
  "POST /api/curriculum/lessons/:id/study",
  "POST /api/curriculum/lessons/:id/complete",
  "POST /api/curriculum/exercises/:id/submit",
  "GET /api/curriculum/reviews/next",
  "POST /api/curriculum/reviews/submit",
  "GET /api/admin/curriculum/packs",
  "POST /api/admin/curriculum/packs/import",
  "POST /api/admin/curriculum/packs/:id/status",
  "POST /api/admin/curriculum/packs/:id/rollback",
]));

function handleError(error, requestId) {
  if (error instanceof CurriculumError) {
    return apiError(error.code, error.message, error.status || 400, requestId, {
      retryable: Boolean(error.retryable),
      headers: PRIVATE_NO_STORE_HEADERS,
      ...(error.details ? { details: error.details } : {}),
    });
  }
  if (error instanceof SecureFileError) {
    return apiError(error.code || "curriculum_invalid_json", error.message, error.status || 400, requestId, {
      headers: PRIVATE_NO_STORE_HEADERS,
    });
  }
  logServerError("task49_curriculum_error", error, { requestId, kind: classifyCloudError(error) });
  return apiError("curriculum_unavailable", "课程系统暂不可用，请稍后重试", 503, requestId, {
    retryable: true,
    headers: PRIVATE_NO_STORE_HEADERS,
  });
}

function requireAdminAccount(account) {
  if (!account || (!account.is_super_admin && !["admin", "super_admin"].includes(String(account.role || "").toLowerCase()))) {
    throw new CurriculumError("仅管理员可执行课程内容包管理操作", 403, "curriculum_admin_required");
  }
}

export async function handleTask49CurriculumRequest(context) {
  const url = new URL(context.request.url);
  const pathname = url.pathname;
  if (
    pathname !== "/api/curriculum"
    && !pathname.startsWith("/api/curriculum/")
    && pathname !== "/api/admin/curriculum"
    && !pathname.startsWith("/api/admin/curriculum/")
  ) {
    return null;
  }

  const method = context.request.method.toUpperCase();
  const requestId = context.data?.requestId || "";

  try {
    if (!sameOriginResult(context.request).allowed) {
      return apiError("cross_origin_rejected", "只接受同源课程请求", 403, requestId, {
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }

    const flags = featureFlags(context.env);
    if (!flags.task49Curriculum) {
      return apiError("curriculum_disabled", "系统化课程功能当前未启用", 503, requestId, {
        retryable: false,
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }
    if (!flags.cloudFoundation || !flags.task12CloudAccounts || !flags.task11CloudReads || (method !== "GET" && !flags.task11CloudWrites)) {
      return apiError("curriculum_dependencies_disabled", "课程依赖的云端账户或存储服务暂不可用", 503, requestId, {
        retryable: true,
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }

    const auth = await resolveTask12Account(context);
    if (!auth.authenticated) {
      return apiError(auth.code || "authentication_required", "请先登录后访问系统化语言课程", auth.status || 401, requestId, {
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }

    const db = context.env.WYJ_DB;
    const account = flags.task13CloudReads
      ? await enrichAccountWithTask13(db, auth.account)
      : auth.account;

    const rate = await enforceD1RateLimit(context, {
      enabled: flags.d1RateLimit,
      limit: method === "GET" ? 240 : 120,
      windowSeconds: 60,
      scope: `task49_curriculum:${method}`,
      subject: account.id,
    });
    if (!rate.allowed) {
      return apiError("curriculum_rate_limited", "课程操作过于频繁，请稍后重试", 429, requestId, {
        retryable: true,
        headers: { ...PRIVATE_NO_STORE_HEADERS, "Retry-After": String(rate.retryAfter || 60) },
      });
    }

    if (pathname === "/api/curriculum/overview") {
      if (method !== "GET") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "GET" } });
      }
      const data = await getCurriculumOverview(db, account);
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (pathname === "/api/curriculum/courses") {
      if (method !== "GET") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "GET" } });
      }
      const data = await listCurriculumCourses(db, account, {
        language: String(url.searchParams.get("language") || "").trim(),
        level: String(url.searchParams.get("level") || "").trim(),
        category: String(url.searchParams.get("category") || "").trim(),
      });
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const courseMatch = /^\/api\/curriculum\/courses\/([a-z0-9_-]{3,80})$/i.exec(pathname);
    if (courseMatch) {
      if (method !== "GET") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "GET" } });
      }
      const data = await getCurriculumCourseDetail(db, account, courseMatch[1]);
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const lessonMatch = /^\/api\/curriculum\/lessons\/([a-z0-9_-]{3,80})$/i.exec(pathname);
    if (lessonMatch) {
      if (method !== "GET") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "GET" } });
      }
      const data = await getCurriculumLesson(db, account, lessonMatch[1]);
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const studyMatch = /^\/api\/curriculum\/lessons\/([a-z0-9_-]{3,80})\/study$/i.exec(pathname);
    if (studyMatch) {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "POST" } });
      }
      await readFileJson(context.request, 2048);
      const data = await markLessonStudied(db, account, studyMatch[1]);
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const completeMatch = /^\/api\/curriculum\/lessons\/([a-z0-9_-]{3,80})\/complete$/i.exec(pathname);
    if (completeMatch) {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "POST" } });
      }
      await readFileJson(context.request, 2048);
      const data = await completeCurriculumLesson(db, account, completeMatch[1]);
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const submitMatch = /^\/api\/curriculum\/exercises\/([a-z0-9_-]{3,80})\/submit$/i.exec(pathname);
    if (submitMatch) {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "POST" } });
      }
      const payload = await readFileJson(context.request, 8192);
      const data = await submitCurriculumExercise(db, account, submitMatch[1], payload, context.request);
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (pathname === "/api/curriculum/reviews/next") {
      if (method !== "GET") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "GET" } });
      }
      const data = await getNextCurriculumDueReview(db, account, {
        language: String(url.searchParams.get("language") || "").trim(),
      });
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (pathname === "/api/curriculum/reviews/submit") {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "POST" } });
      }
      const payload = await readFileJson(context.request, 8192);
      const data = await submitCurriculumDueReview(db, account, payload, context.request);
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (pathname === "/api/admin/curriculum/packs") {
      requireAdminAccount(account);
      if (method !== "GET") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "GET" } });
      }
      const data = await listCurriculumPacksAdmin(db);
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (pathname === "/api/admin/curriculum/packs/import") {
      requireAdminAccount(account);
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "POST" } });
      }
      const payload = await readFileJson(context.request, 512 * 1024);
      const packInput = payload.pack && typeof payload.pack === "object" ? payload.pack : payload;
      const data = await importCurriculumPackAdmin(db, account, packInput);
      return jsonResponse({ ok: true, ...data }, data.imported ? 201 : 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const packStatusMatch = /^\/api\/admin\/curriculum\/packs\/([a-z0-9_-]{3,80})\/status$/i.exec(pathname);
    if (packStatusMatch) {
      requireAdminAccount(account);
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "POST" } });
      }
      const payload = await readFileJson(context.request, 2048);
      const data = await setCurriculumPackStatusAdmin(db, account, packStatusMatch[1], String(payload.status || "").trim());
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const packRollbackMatch = /^\/api\/admin\/curriculum\/packs\/([a-z0-9_-]{3,80})\/rollback$/i.exec(pathname);
    if (packRollbackMatch) {
      requireAdminAccount(account);
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: { ...PRIVATE_NO_STORE_HEADERS, Allow: "POST" } });
      }
      await readFileJson(context.request, 2048);
      const data = await rollbackCurriculumPackAdmin(db, account, packRollbackMatch[1]);
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    return apiError("curriculum_route_not_found", "课程接口不存在", 404, requestId, {
      headers: PRIVATE_NO_STORE_HEADERS,
    });
  } catch (error) {
    return handleError(error, requestId);
  }
}
