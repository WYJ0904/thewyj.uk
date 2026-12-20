import { logServerError } from "./server-log.mjs";
import {
  apiError,
  classifyCloudError,
  enforceD1RateLimit,
  featureFlags,
  jsonResponse,
  sameOriginResult,
  sha256Hex,
} from "./cloudflare-foundation.mjs";
import { protectedStorage } from "./task72-renewals.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { enrichAccountWithTask13 } from "./task13-service.mjs";
import { readBoundedBytes, readFileJson, SecureFileError } from "./secure-file-policy.mjs";
import { Task50Error } from "./task50-profile-model.mjs";
import {
  checkHandleAvailability,
  cleanupOrphanedMedia,
  createMyPost,
  deleteMyPost,
  deleteProfileMedia,
  exportUserPublicProfileData,
  getMyPost,
  getMyPostStudyPreview,
  getMyPreviewBundle,
  getMyProfileOverview,
  getPublicPostBundle,
  getPublicProfileBundle,
  getTask50QuotaConfig,
  listMyAppeals,
  listMyPostRevisions,
  listMyPosts,
  listMySubmittedReports,
  listPublicReportsAdmin,
  moderatePublicContentAdmin,
  previewCopyPublicStudy,
  publishMyPost,
  restoreMyPost,
  searchPublicContent,
  servePublicMedia,
  submitMyAppeal,
  submitPublicReport,
  updateMediaAlt,
  updateMyPost,
  uploadProfileMedia,
  upsertMyProfile,
  withdrawMyPost,
} from "./task50-profile-service.mjs";

const PRIVATE_NO_STORE_HEADERS = Object.freeze({
  "Cache-Control": "private, no-store, no-transform",
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
});

export const TASK50_API_ROUTES = Object.freeze([
  "GET /api/public-media/:id",
  "POST /api/public/reports",
  "GET /api/public/search",
  "GET /api/public/u/:handle",
  "GET /api/public/u/:handle/posts",
  "GET /api/public/u/:handle/posts/:slug",
  "GET /api/profile/me",
  "PUT /api/profile/me",
  "GET /api/profile/handle-check",
  "GET /api/profile/preview",
  "GET /api/profile/export",
  "POST /api/profile/copy-preview",
  "GET /api/profile/reports",
  "GET /api/profile/appeals",
  "POST /api/profile/appeals",
  "GET /api/profile/posts",
  "POST /api/profile/posts",
  "GET /api/profile/posts/:id",
  "PUT /api/profile/posts/:id",
  "DELETE /api/profile/posts/:id",
  "GET /api/profile/posts/:id/revisions",
  "GET /api/profile/posts/:id/study-items",
  "POST /api/profile/posts/:id/publish",
  "POST /api/profile/posts/:id/withdraw",
  "POST /api/profile/posts/:id/restore",
  "POST /api/profile/media",
  "POST /api/profile/media/cleanup",
  "PATCH /api/profile/media/:id",
  "DELETE /api/profile/media/:id",
  "GET /api/admin/public-content/reports",
  "POST /api/admin/public-content/moderate",
]);

function handleError(error, requestId) {
  if (error instanceof Task50Error) {
    return apiError(error.code, error.message, error.status || 400, requestId, {
      retryable: Boolean(error.retryable),
      headers: PRIVATE_NO_STORE_HEADERS,
      ...(error.details ? { details: error.details } : {}),
    });
  }
  if (error instanceof SecureFileError) {
    return apiError(error.code || "profile_invalid_request", error.message, error.status || 400, requestId, {
      headers: PRIVATE_NO_STORE_HEADERS,
    });
  }
  logServerError("task50_profile_error", error, { requestId, kind: classifyCloudError(error) });
  return apiError("profile_service_unavailable", "公开主页服务暂不可用，请稍后重试", 503, requestId, {
    retryable: true,
    headers: PRIVATE_NO_STORE_HEADERS,
  });
}

function isAdmin(account) {
  return Boolean(
    account && (account.is_admin || account.is_super_admin || ["admin", "super_admin"].includes(String(account.role || "").toLowerCase())),
  );
}

function headerDecodedName(raw) {
  const value = String(raw || "").trim();
  if (!value) return "image.png";
  try {
    return decodeURIComponent(value);
  } catch (_) {
    return value;
  }
}

export async function handleTask50ProfileRequest(context) {
  const url = new URL(context.request.url);
  const pathname = url.pathname;
  const isCreatorRoute = pathname === "/api/profile" || pathname.startsWith("/api/profile/");
  const isPublicRoute = pathname.startsWith("/api/public/");
  const isPublicMediaRoute = pathname.startsWith("/api/public-media/");
  const isAdminRoute = pathname === "/api/admin/public-content" || pathname.startsWith("/api/admin/public-content/");

  if (!isCreatorRoute && !isPublicRoute && !isPublicMediaRoute && !isAdminRoute) {
    return null;
  }

  const method = context.request.method.toUpperCase();
  const requestId = context.data?.requestId || "";

  try {
    if (!["GET", "HEAD"].includes(method) && !sameOriginResult(context.request).allowed) {
      return apiError("cross_origin_rejected", "只接受同源请求", 403, requestId, {
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }

    const flags = featureFlags(context.env);
    if (!flags.task50PublicProfile) {
      return apiError("public_profile_disabled", "公开个人主页功能当前未启用", 503, requestId, {
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }
    if (!flags.cloudFoundation || !flags.task12CloudAccounts) {
      return apiError("profile_dependencies_disabled", "依赖的云端账户服务暂不可用", 503, requestId, {
        retryable: true,
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }

    // 1. Public & preview media delivery (/api/public-media/:id)
    if (isPublicMediaRoute) {
      if (method !== "GET" && method !== "HEAD") {
        return apiError("method_not_allowed", "不支持的请求方式", 405, requestId, { headers: PRIVATE_NO_STORE_HEADERS });
      }
      const mediaId = pathname.slice("/api/public-media/".length);
      const previewRequested = url.searchParams.get("preview") === "1";
      let viewerAccount = null;
      const auth = await resolveTask12Account(context, { touch: false }).catch(() => ({ authenticated: false }));
      if (auth?.authenticated) viewerAccount = auth.account;
      const mediaRes = await servePublicMedia(context.env, mediaId, { viewerAccount, preview: previewRequested });
      if (!mediaRes) {
        return apiError("media_not_found", "图片不存在或当前无权访问", 404, requestId, {
          headers: PRIVATE_NO_STORE_HEADERS,
        });
      }
      if (method === "HEAD") {
        return new Response(null, { status: 200, headers: mediaRes.headers });
      }
      return mediaRes;
    }

    // 2. Public visitor endpoints (/api/public/*)
    if (isPublicRoute) {
      if (method === "POST" && pathname === "/api/public/reports") {
        const rate = await enforceD1RateLimit(context, {
          enabled: flags.d1RateLimit,
          scope: "task50_public_report",
          limit: 12,
          windowSeconds: 300,
        });
        if (!rate.allowed) {
          return apiError("rate_limited", "提交过于频繁，请稍后再试", 429, requestId, {
            retryable: true,
            headers: { ...PRIVATE_NO_STORE_HEADERS, "Retry-After": String(rate.retryAfter || 60) },
          });
        }
        const body = await readFileJson(context.request, 16 * 1024);
        const auth = await resolveTask12Account(context, { touch: false }).catch(() => ({ authenticated: false }));
        const rawIp = context.request.headers.get("CF-Connecting-IP") || "anon";
        const ipHash = await sha256Hex(`t50rep:${rawIp}`);
        const result = await submitPublicReport(context.env, {
          targetType: body.target_type,
          handle: body.handle,
          slug: body.slug,
          reason: body.reason,
          details: body.details,
          reporterUserId: auth?.authenticated ? auth.account.id : "",
          ipHash,
          requestId,
        });
        return jsonResponse({ ok: true, ...result }, 201, requestId, PRIVATE_NO_STORE_HEADERS);
      }

      if (method !== "GET" && method !== "HEAD") {
        return apiError("method_not_allowed", "公开读取接口仅支持 GET", 405, requestId, {
          headers: PRIVATE_NO_STORE_HEADERS,
        });
      }

      const rate = await enforceD1RateLimit(context, {
        enabled: flags.d1RateLimit,
        scope: "task50_public_read",
        limit: 180,
        windowSeconds: 60,
      });
      if (!rate.allowed) {
        return apiError("rate_limited", "请求过于频繁，请稍后再试", 429, requestId, {
          retryable: true,
          headers: { ...PRIVATE_NO_STORE_HEADERS, "Retry-After": String(rate.retryAfter || 60) },
        });
      }

      // GET /api/public/search
      if (pathname === "/api/public/search") {
        const result = await searchPublicContent(context.env, {
          q: url.searchParams.get("q") || "",
          category: url.searchParams.get("category") || "",
          tag: url.searchParams.get("tag") || "",
          limit: url.searchParams.get("limit") || "20",
        });
        return jsonResponse({ ok: true, ...result }, 200, requestId, {
          "Cache-Control": "no-cache, no-store, must-revalidate, no-transform",
        });
      }

      // GET /api/public/u/:handle/posts/:slug
      const postMatch = pathname.match(/^\/api\/public\/u\/([^/]+)\/posts\/([^/]+)$/);
      if (postMatch) {
        const handle = decodeURIComponent(postMatch[1]);
        const slug = decodeURIComponent(postMatch[2]);
        const bundle = await getPublicPostBundle(context.env, handle, slug);
        const headers = bundle.redirected || !bundle.indexable
          ? PRIVATE_NO_STORE_HEADERS
          : { "Cache-Control": "no-cache, no-store, must-revalidate, no-transform" };
        return jsonResponse({ ok: true, ...bundle }, 200, requestId, headers);
      }

      // GET /api/public/u/:handle or /api/public/u/:handle/posts
      const profileMatch = pathname.match(/^\/api\/public\/u\/([^/]+)(?:\/posts)?$/);
      if (profileMatch) {
        const handle = decodeURIComponent(profileMatch[1]);
        const bundle = await getPublicProfileBundle(context.env, handle, {
          q: url.searchParams.get("q") || "",
          category: url.searchParams.get("category") || "",
          tag: url.searchParams.get("tag") || "",
        });
        const headers = bundle.redirected || !bundle.profile?.allow_search_index
          ? PRIVATE_NO_STORE_HEADERS
          : { "Cache-Control": "no-cache, no-store, must-revalidate, no-transform" };
        return jsonResponse({ ok: true, ...bundle }, 200, requestId, headers);
      }

      return null;
    }

    // 3. Authenticated routes (/api/profile/* and /api/admin/public-content/*)
    const auth = await resolveTask12Account(context);
    if (!auth.authenticated) {
      return apiError(auth.code || "authentication_required", "请先登录后再管理公开主页与文章", auth.status || 401, requestId, {
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }
    const account = flags.task13CloudReads
      ? await enrichAccountWithTask13(context.env.WYJ_DB, auth.account)
      : auth.account;
    if (isCreatorRoute && !["GET", "DELETE"].includes(method)
      && !["/api/profile/media/cleanup", "/api/profile/copy-preview", "/api/profile/appeals"].includes(pathname)
      && await protectedStorage(context.env, account.id)) {
      return apiError("storage_protected", "容量超限，暂时仅可导出和删除", 403, requestId);
    }

    if (isAdminRoute) {
      if (!isAdmin(account)) {
        return apiError("forbidden", "需要管理员权限", 403, requestId, { headers: PRIVATE_NO_STORE_HEADERS });
      }
      if (method === "GET" && pathname === "/api/admin/public-content/reports") {
        const data = await listPublicReportsAdmin(context.env, {
          status: url.searchParams.get("status") || "",
          reason: url.searchParams.get("reason") || "",
          target_type: url.searchParams.get("target_type") || "",
          verdict: url.searchParams.get("verdict") || "",
          q: url.searchParams.get("q") || "",
          limit: url.searchParams.get("limit") || "100",
        });
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === "POST" && pathname === "/api/admin/public-content/moderate") {
        const body = await readFileJson(context.request, 32 * 1024);
        const result = await moderatePublicContentAdmin(context.env, account, body, requestId);
        return jsonResponse(result, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      return apiError("api_route_not_found", "管理员接口不存在", 404, requestId, { headers: PRIVATE_NO_STORE_HEADERS });
    }

    // Creator rate limit
    const creatorRate = await enforceD1RateLimit(context, {
      enabled: flags.d1RateLimit,
      scope: method === "GET" ? "task50_creator_read" : "task50_creator_write",
      subject: account.id,
      limit: method === "GET" ? 180 : 60,
      windowSeconds: 60,
    });
    if (!creatorRate.allowed) {
      return apiError("rate_limited", "操作过于频繁，请稍后再试", 429, requestId, {
        retryable: true,
        headers: { ...PRIVATE_NO_STORE_HEADERS, "Retry-After": String(creatorRate.retryAfter || 60) },
      });
    }

    if (method === "GET" && pathname === "/api/profile/me") {
      const overview = await getMyProfileOverview(context.env, account);
      return jsonResponse({ ok: true, ...overview }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }
    if (method === "PUT" && pathname === "/api/profile/me") {
      const body = await readFileJson(context.request, 64 * 1024);
      const res = await upsertMyProfile(context.env, account, body, requestId);
      return jsonResponse({ ok: true, ...res }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }
    if (method === "GET" && pathname === "/api/profile/handle-check") {
      const result = await checkHandleAvailability(context.env.WYJ_DB, account, url.searchParams.get("handle") || "");
      return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }
    if (method === "GET" && pathname === "/api/profile/preview") {
      const bundle = await getMyPreviewBundle(context.env, account, url.searchParams.get("slug") || "");
      return jsonResponse({ ok: true, ...bundle }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }
    if (method === "GET" && pathname === "/api/profile/export") {
      const exported = await exportUserPublicProfileData(context.env.WYJ_DB, account.id);
      return jsonResponse({ ok: true, exported_at: new Date().toISOString(), data: exported }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }
    if (method === "POST" && pathname === "/api/profile/copy-preview") {
      const body = await readFileJson(context.request, 16 * 1024);
      const preview = await previewCopyPublicStudy(context.env, account, body.copy_public || body);
      return jsonResponse({ ok: true, ...preview }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }
    if (method === "GET" && pathname === "/api/profile/reports") {
      const result = await listMySubmittedReports(context.env, account);
      return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }
    if (method === "GET" && pathname === "/api/profile/appeals") {
      const result = await listMyAppeals(context.env, account, { status: url.searchParams.get("status") || "" });
      return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }
    if (method === "POST" && pathname === "/api/profile/appeals") {
      const body = await readFileJson(context.request, 16 * 1024);
      const result = await submitMyAppeal(context.env, account, body, requestId);
      return jsonResponse({ ok: true, ...result }, 201, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (method === "GET" && pathname === "/api/profile/posts") {
      const data = await listMyPosts(context.env, account, {
        status: url.searchParams.get("status") || "active",
        visibility: url.searchParams.get("visibility") || "",
        category: url.searchParams.get("category") || "",
        tag: url.searchParams.get("tag") || "",
        q: url.searchParams.get("q") || "",
      });
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }
    if (method === "POST" && pathname === "/api/profile/posts") {
      const body = await readFileJson(context.request, 512 * 1024);
      const idemKey = String(context.request.headers.get("X-Idempotency-Key") || "").trim();
      const result = await createMyPost(context.env, account, body, { idempotencyKey: idemKey, requestId });
      return jsonResponse({ ok: true, ...result }, result.statusCode || 201, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const postSubMatch = pathname.match(/^\/api\/profile\/posts\/([^/]+)\/(revisions|study-items)$/);
    if (method === "GET" && postSubMatch) {
      const postId = decodeURIComponent(postSubMatch[1]);
      if (postSubMatch[2] === "revisions") {
        const result = await listMyPostRevisions(context.env, account, postId);
        return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      const result = await getMyPostStudyPreview(context.env, account, postId);
      return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const postActionMatch = pathname.match(/^\/api\/profile\/posts\/([^/]+)\/(publish|withdraw|restore)$/);
    if (method === "POST" && postActionMatch) {
      const postId = decodeURIComponent(postActionMatch[1]);
      const action = postActionMatch[2];
      if (action === "publish") {
        const body = await readFileJson(context.request, 32 * 1024).catch(() => ({}));
        const idemKey = String(context.request.headers.get("X-Idempotency-Key") || "").trim();
        const result = await publishMyPost(context.env, account, postId, body, { idempotencyKey: idemKey, requestId });
        return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (action === "withdraw") {
        const result = await withdrawMyPost(context.env, account, postId, requestId);
        return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      const result = await restoreMyPost(context.env, account, postId, requestId);
      return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const postItemMatch = pathname.match(/^\/api\/profile\/posts\/([^/]+)$/);
    if (postItemMatch) {
      const postId = decodeURIComponent(postItemMatch[1]);
      if (method === "GET") {
        const result = await getMyPost(context.env, account, postId);
        return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === "PUT") {
        const body = await readFileJson(context.request, 512 * 1024);
        const result = await updateMyPost(context.env, account, postId, body, requestId);
        return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === "DELETE") {
        const permanent = url.searchParams.get("permanent") === "1";
        const result = await deleteMyPost(context.env, account, postId, { permanent, requestId });
        return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
    }

    if (method === "POST" && pathname === "/api/profile/media") {
      const quota = await getTask50QuotaConfig(context.env.WYJ_DB, account, context.env);
      const bytes = await readBoundedBytes(context.request, quota.maxFileBytes);
      const fileName = headerDecodedName(context.request.headers.get("X-File-Name") || url.searchParams.get("name") || "image.png");
      const declaredMime = context.request.headers.get("Content-Type") || "application/octet-stream";
      const purpose = context.request.headers.get("X-Media-Purpose") || url.searchParams.get("purpose") || "post_image";
      const postId = context.request.headers.get("X-Post-Id") || url.searchParams.get("post_id") || "";
      const altText = headerDecodedName(context.request.headers.get("X-Alt-Text") || "");
      const result = await uploadProfileMedia(context.env, account, {
        fileName,
        declaredMime,
        bytes,
        purpose,
        postId,
        altText: context.request.headers.get("X-Alt-Text") ? altText : "",
      });
      return jsonResponse({ ok: true, ...result }, 201, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (method === "POST" && pathname === "/api/profile/media/cleanup") {
      const result = await cleanupOrphanedMedia(context.env, account);
      return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const mediaItemMatch = pathname.match(/^\/api\/profile\/media\/([^/]+)$/);
    if (mediaItemMatch) {
      const mediaId = decodeURIComponent(mediaItemMatch[1]);
      if (method === "PATCH") {
        const body = await readFileJson(context.request, 8 * 1024);
        const result = await updateMediaAlt(context.env, account, mediaId, body.alt_text || "");
        return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === "DELETE") {
        const result = await deleteProfileMedia(context.env, account, mediaId);
        return jsonResponse({ ok: true, ...result }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
    }

    return null;
  } catch (error) {
    return handleError(error, requestId);
  }
}
