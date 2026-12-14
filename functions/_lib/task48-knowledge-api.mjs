import {
  apiError,
  enforceD1RateLimit,
  featureFlags,
  jsonResponse,
  sameOriginResult,
} from "./cloudflare-foundation.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { enrichAccountWithTask13 } from "./task13-service.mjs";
import { explicitWebSessionToken, webDownloadSessionCookie } from "./task20-model.mjs";
import { Task22Error, requireAllowedFields } from "./task22-model.mjs";
import { readFileJson, SecureFileError } from "./secure-file-policy.mjs";
import { Task48Error } from "./task48-parser.mjs";
import {
  authorizeKnowledgeDownload,
  completeAndCreateKnowledgeDocument,
  deleteKnowledgeDocument,
  getKnowledgeDocumentDetail,
  getKnowledgeOverview,
  indexKnowledgeDocument,
  initKnowledgeUpload,
  listKnowledgeDocuments,
  searchKnowledgeDocuments,
} from "./task48-knowledge-service.mjs";

const PRIVATE_NO_STORE_HEADERS = Object.freeze({
  "Cache-Control": "private, no-store, no-transform",
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
});

// Declarative route registry aligned with static cloud-only route auditing (Task 15).
export const KNOWLEDGE_API_ROUTES = Object.freeze(new Set([
  "GET /api/knowledge/overview",
  "POST /api/knowledge/uploads/init",
  "GET /api/knowledge/documents",
  "POST /api/knowledge/documents",
  "GET /api/knowledge/search",
  "GET /api/knowledge/documents/:id",
  "DELETE /api/knowledge/documents/:id",
  "GET /api/knowledge/documents/:id/chunks",
  "POST /api/knowledge/documents/:id/index",
  "POST /api/knowledge/documents/:id/retry",
  "POST /api/knowledge/documents/:id/rebuild",
  "POST /api/knowledge/documents/:id/download",
  "POST /api/knowledge/documents/:id/delete",
]));

function withPrivateHeaders(extra = {}) {
  return {
    ...PRIVATE_NO_STORE_HEADERS,
    ...extra,
  };
}

function handleError(error, requestId) {
  if (error instanceof Task48Error) {
    return apiError(error.code, error.message, error.status || 400, requestId, {
      retryable: Boolean(error.retryable),
      headers: PRIVATE_NO_STORE_HEADERS,
      ...(error.details ? { details: error.details } : {}),
    });
  }
  if (error instanceof SecureFileError || error instanceof Task22Error) {
    return apiError(error.code || "knowledge_file_error", error.message, error.status || 400, requestId, {
      retryable: Boolean(error.retryable),
      headers: PRIVATE_NO_STORE_HEADERS,
    });
  }
  console.error(JSON.stringify({
    event: "task48_knowledge_error",
    request_id: requestId,
    error_name: String(error?.name || "Error"),
  }));
  return apiError("knowledge_service_unavailable", "个人知识库服务暂不可用，请稍后重试", 503, requestId, {
    retryable: true,
    headers: PRIVATE_NO_STORE_HEADERS,
  });
}

export async function handleTask48KnowledgeRequest(context) {
  const url = new URL(context.request.url);
  const pathname = url.pathname;
  if (pathname !== "/api/knowledge" && !pathname.startsWith("/api/knowledge/")) return null;

  const method = context.request.method.toUpperCase();
  const requestId = context.data?.requestId || "";

  try {
    if (!sameOriginResult(context.request).allowed) {
      return apiError("cross_origin_rejected", "只接受同源知识库请求", 403, requestId, {
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }

    const flags = featureFlags(context.env);
    if (!flags.task48Knowledge) {
      return apiError("knowledge_base_disabled", "个人知识资料库功能当前未启用", 503, requestId, {
        retryable: false,
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }
    if (!flags.cloudFoundation || !flags.task12CloudAccounts || !flags.task22TransferReads || !flags.task22TransferWrites) {
      return apiError("knowledge_dependencies_disabled", "云端账户或私有文件存储服务当前未启用", 503, requestId, {
        retryable: true,
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }

    const auth = await resolveTask12Account(context);
    if (!auth.authenticated) {
      return apiError(auth.code || "authentication_required", "请先登录有效账户后使用个人知识库", auth.status || 401, requestId, {
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }

    const db = context.env.WYJ_DB;
    const account = flags.task13CloudReads
      ? await enrichAccountWithTask13(db, auth.account)
      : auth.account;

    const write = method !== "GET";
    const rate = await enforceD1RateLimit(context, {
      enabled: flags.d1RateLimit,
      limit: write ? 40 : 120,
      windowSeconds: 60,
      scope: `task48_knowledge:${method}`,
      subject: account.id,
    });
    if (!rate.allowed) {
      return apiError("knowledge_rate_limited", "知识库请求过于频繁，请稍后重试", 429, requestId, {
        retryable: true,
        headers: withPrivateHeaders({ "Retry-After": String(rate.retryAfter || 60) }),
      });
    }

    if (pathname === "/api/knowledge/overview") {
      if (method !== "GET") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET" }) });
      }
      const data = await getKnowledgeOverview(context, account);
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (pathname === "/api/knowledge/uploads/init") {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "POST" }) });
      }
      const payload = await readFileJson(context.request, 8192);
      requireAllowedFields(payload, new Set(["file_name", "mime_type", "size_bytes", "idempotency_key"]));
      const data = await initKnowledgeUpload(context, account, payload);
      return jsonResponse({ ok: true, ...data }, 201, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (pathname === "/api/knowledge/documents") {
      if (method === "GET") {
        const data = await listKnowledgeDocuments(context, account, {
          status: String(url.searchParams.get("status") || "").trim(),
          docType: String(url.searchParams.get("doc_type") || "").trim(),
          limit: url.searchParams.get("limit"),
          offset: url.searchParams.get("offset"),
        });
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === "POST") {
        const payload = await readFileJson(context.request, 8192);
        requireAllowedFields(payload, new Set(["session_id", "file_id", "title", "auto_index"]));
        const data = await completeAndCreateKnowledgeDocument(context, account, payload);
        return jsonResponse({ ok: true, ...data }, data.created ? 201 : 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET, POST" }) });
    }

    if (pathname === "/api/knowledge/search") {
      if (method !== "GET") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET" }) });
      }
      const data = await searchKnowledgeDocuments(context, account, {
        query: url.searchParams.get("q") || "",
        docId: url.searchParams.get("doc_id") || "",
        docType: url.searchParams.get("doc_type") || "",
        limit: url.searchParams.get("limit"),
        offset: url.searchParams.get("offset"),
      });
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const docMatch = /^\/api\/knowledge\/documents\/([A-Za-z0-9_:-]{8,96})(?:\/(index|retry|rebuild|chunks|download|delete))?$/.exec(pathname);
    if (!docMatch) {
      return apiError("knowledge_route_not_found", "知识库接口不存在", 404, requestId, {
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }

    const docId = docMatch[1];
    const subAction = docMatch[2] || "";

    if (!subAction) {
      if (method === "GET") {
        const data = await getKnowledgeDocumentDetail(context, account, docId, {
          chunkId: url.searchParams.get("chunk_id") || "",
          page: url.searchParams.get("page"),
          limit: url.searchParams.get("limit"),
          offset: url.searchParams.get("offset"),
        });
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === "DELETE") {
        const data = await deleteKnowledgeDocument(context, account, docId);
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET, DELETE" }) });
    }

    if (subAction === "chunks") {
      if (method !== "GET") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET" }) });
      }
      const data = await getKnowledgeDocumentDetail(context, account, docId, {
        chunkId: url.searchParams.get("chunk_id") || "",
        page: url.searchParams.get("page"),
        limit: url.searchParams.get("limit"),
        offset: url.searchParams.get("offset"),
      });
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (["index", "retry", "rebuild"].includes(subAction)) {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "POST" }) });
      }
      const payload = await readFileJson(context.request, 2048);
      requireAllowedFields(payload, new Set(["action"]));
      const data = await indexKnowledgeDocument(context, account, docId, {
        action: subAction === "index" ? String(payload.action || "index") : subAction,
      });
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (subAction === "download") {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "POST" }) });
      }
      const payload = await readFileJson(context.request, 1024);
      requireAllowedFields(payload, new Set());
      const data = await authorizeKnowledgeDownload(context, account, docId);
      const extraHeaders = {};
      const webToken = explicitWebSessionToken(context.request);
      if (webToken) extraHeaders["Set-Cookie"] = webDownloadSessionCookie(context.request, webToken);
      return jsonResponse({ ok: true, ...data }, 200, requestId, withPrivateHeaders(extraHeaders));
    }

    if (subAction === "delete") {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "POST" }) });
      }
      const payload = await readFileJson(context.request, 1024);
      requireAllowedFields(payload, new Set());
      const data = await deleteKnowledgeDocument(context, account, docId);
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    return apiError("knowledge_route_not_found", "知识库接口不存在", 404, requestId, {
      headers: PRIVATE_NO_STORE_HEADERS,
    });
  } catch (error) {
    return handleError(error, requestId);
  }
}
