import { attachClipNotes } from "./task83-clip-notes.mjs";
import {
  abortClipIntent,
  attachClipDocument,
  createClipIntent,
  deleteClip,
  deleteClipAnnotation,
  exportClip,
  getClipDetail,
  listClips,
  listClipVersions,
  pullClipSync,
  pushClipSync,
  saveClipNoteWithSync,
  searchClips,
  updateClipMeta,
  upsertClipAnnotation,
} from "./task83-clips-service.mjs";
import { cardAccess, cardsRequest } from "./task80-cards.mjs";
import {
  cancelGenerationJob,
  commitDraft,
  createGenerationQuote,
  createRuleDraft,
  deleteDraft,
  exportDraft,
  getCommitStatus,
  getDraft,
  getGenerationJobStatus,
  getLearningHistory,
  listDrafts,
  listGenerationJobs,
  listSelectableSources,
  mutateDraft,
  recoverGenerationJob,
  startGenerationJob,
} from "./task80-pipeline.mjs";
import { logServerError } from "./server-log.mjs";
import {
  apiError,
  enforceD1RateLimit,
  featureFlags,
  jsonResponse,
  sameOriginResult,
} from "./cloudflare-foundation.mjs";
import { protectedStorage } from "./task72-renewals.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { enrichAccountWithTask13 } from "./task13-service.mjs";
import { explicitWebSessionToken, webDownloadSessionCookie } from "./task20-model.mjs";
import { Task22Error, requireAllowedFields } from "./task22-model.mjs";
import { readFileJson, SecureFileError } from "./secure-file-policy.mjs";
import { gptError } from "./task70-providers.mjs";
import { Task48Error } from "./task48-parser.mjs";
import {
  abortKnowledgeUpload,
  authorizeKnowledgeDownload,
  completeAndCreateKnowledgeDocument,
  deleteKnowledgeDocument,
  getKnowledgeDocumentDetail,
  getKnowledgeOverview,
  getKnowledgeQuotaConfigsAdmin,
  indexKnowledgeDocument,
  initKnowledgeUpload,
  listKnowledgeDocuments,
  stepKnowledgeIndexJob,
  updateKnowledgeQuotaConfigAdmin,
} from "./task48-knowledge-service.mjs";
import {
  askKnowledgeQuestion,
  clearKnowledgeQaSession,
  embedDocumentChunks,
  getKnowledgeQaSession,
  knowledgeRagConfig,
  listKnowledgeQaSessions,
  searchKnowledgeUnified,
} from "./task48-rag-service.mjs";

const PRIVATE_NO_STORE_HEADERS = Object.freeze({
  "Cache-Control": "private, no-store, no-transform",
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
});

// Declarative route registry aligned with static cloud-only route auditing (Task 15).
export const KNOWLEDGE_API_ROUTES = Object.freeze(new Set([
  "POST /api/knowledge/cards",
  "GET /api/knowledge/cards/sources",
  "POST /api/knowledge/cards/quote",
  "POST /api/knowledge/cards/generate",
  "GET /api/knowledge/cards/jobs",
  "GET /api/knowledge/cards/jobs/:id",
  "POST /api/knowledge/cards/jobs/:id/cancel",
  "POST /api/knowledge/cards/jobs/:id/recover",
  "GET /api/knowledge/cards/drafts",
  "POST /api/knowledge/cards/drafts",
  "GET /api/knowledge/cards/drafts/:id",
  "PATCH /api/knowledge/cards/drafts/:id",
  "DELETE /api/knowledge/cards/drafts/:id",
  "POST /api/knowledge/cards/drafts/:id/delete",
  "GET /api/knowledge/cards/drafts/:id/export",
  "POST /api/knowledge/cards/drafts/:id/commit",
  "GET /api/knowledge/cards/commits/:id",
  "GET /api/knowledge/cards/history",
  "POST /api/knowledge/clip-note",
  "GET /api/knowledge/clips",
  "POST /api/knowledge/clips",
  "GET /api/knowledge/clips/search",
  "GET /api/knowledge/clips/sync",
  "POST /api/knowledge/clips/sync",
  "GET /api/knowledge/clips/:id",
  "PATCH /api/knowledge/clips/:id",
  "DELETE /api/knowledge/clips/:id",
  "POST /api/knowledge/clips/:id/attach",
  "POST /api/knowledge/clips/:id/abort",
  "POST /api/knowledge/clips/:id/delete",
  "GET /api/knowledge/clips/:id/versions",
  "GET /api/knowledge/clips/:id/export",
  "POST /api/knowledge/clips/:id/annotations",
  "PATCH /api/knowledge/clips/:id/annotations/:annId",
  "DELETE /api/knowledge/clips/:id/annotations/:annId",
  "POST /api/knowledge/clips/:id/annotations/:annId/delete",
  "GET /api/knowledge/overview",
  "POST /api/knowledge/uploads/init",
  "POST /api/knowledge/uploads/:id/abort",
  "GET /api/knowledge/documents",
  "POST /api/knowledge/documents",
  "GET /api/knowledge/search",
  "POST /api/knowledge/vectors/rebuild",
  "GET /api/knowledge/qa/sessions",
  "POST /api/knowledge/qa/ask",
  "GET /api/knowledge/qa/sessions/:id",
  "DELETE /api/knowledge/qa/sessions/:id",
  "POST /api/knowledge/qa/sessions/:id/delete",
  "GET /api/knowledge/documents/:id",
  "DELETE /api/knowledge/documents/:id",
  "GET /api/knowledge/documents/:id/chunks",
  "POST /api/knowledge/documents/:id/index",
  "POST /api/knowledge/documents/:id/index-step",
  "POST /api/knowledge/documents/:id/retry",
  "POST /api/knowledge/documents/:id/rebuild",
  "POST /api/knowledge/documents/:id/vectors/rebuild",
  "POST /api/knowledge/documents/:id/download",
  "POST /api/knowledge/documents/:id/delete",
  "GET /api/admin/knowledge/quotas",
  "POST /api/admin/knowledge/quotas",
]));

function withPrivateHeaders(extra = {}) {
  return {
    ...PRIVATE_NO_STORE_HEADERS,
    ...extra,
  };
}

function handleError(error, requestId) {
  const reason = gptError(error);
  if (reason) return apiError(reason, "GPT 暂不可用", 409, requestId, { headers: PRIVATE_NO_STORE_HEADERS });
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
  logServerError("task48_knowledge_error", error, { requestId });
  return apiError("knowledge_service_unavailable", "个人知识库服务暂不可用，请稍后重试", 503, requestId, {
    retryable: true,
    headers: PRIVATE_NO_STORE_HEADERS,
  });
}

export async function handleTask48KnowledgeRequest(context) {
  const url = new URL(context.request.url);
  const pathname = url.pathname;
  if (pathname !== "/api/knowledge" && !pathname.startsWith("/api/knowledge/") && pathname !== "/api/admin/knowledge/quotas") return null;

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
    if (url.pathname.startsWith("/api/knowledge/") && ((method==="POST" && !/\/(download|delete|abort|cancel)$/.test(url.pathname)) || method==="PATCH" || url.pathname==="/api/knowledge/search")
      && await protectedStorage(context.env, account.id)) {
      return apiError("storage_protected","容量超限，暂时仅可导出和删除",403,requestId);
    }

    const write = method !== "GET";
    const rate = await enforceD1RateLimit(context, {
      enabled: flags.d1RateLimit,
      limit: write ? 120 : 240,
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

    if (pathname === "/api/admin/knowledge/quotas") {
      if (method === "GET") {
        const data = await getKnowledgeQuotaConfigsAdmin(context, account);
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === "POST") {
        const payload = await readFileJson(context.request, 4096);
        requireAllowedFields(payload, new Set(["tier", "max_total_bytes", "max_docs", "max_file_bytes", "max_pdf_pages"]));
        const data = await updateKnowledgeQuotaConfigAdmin(context, account, payload);
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET, POST" }) });
    }

    const notesEnabled = context.env.TASK83_CLIP === "1" && context.env.TASK83_NOTES === "1";
    if (pathname === "/api/knowledge/clip-note" && notesEnabled && method === "POST") {
      const payload = await readFileJson(context.request, 32768);
      requireAllowedFields(payload, new Set(["id", "revision", "body"]));
      const saved = await saveClipNoteWithSync(db, account.id, payload);
      if (!saved) return apiError("clip_note_conflict", "请刷新后核对笔记", 409, requestId, {headers: PRIVATE_NO_STORE_HEADERS});
      return jsonResponse({ok:true,revision:saved.revision}, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (pathname === "/api/knowledge/clips" || pathname.startsWith("/api/knowledge/clips/")) {
      if (context.env.TASK83_CLIP !== "1") {
        return apiError("clip_disabled", "网页剪藏功能当前未启用", 503, requestId, { headers: PRIVATE_NO_STORE_HEADERS });
      }
      if (pathname === "/api/knowledge/clips") {
        if (method === "GET") {
          const data = await listClips(context, account, {
            status: url.searchParams.get("status") || "",
            tag: url.searchParams.get("tag") || "",
            category: url.searchParams.get("category") || "",
            favorite: url.searchParams.get("favorite") || "",
            archived: url.searchParams.get("archived") || "",
            include_deleted: url.searchParams.get("include_deleted") || "",
            limit: url.searchParams.get("limit"),
            offset: url.searchParams.get("offset"),
          });
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (method === "POST") {
          const payload = await readFileJson(context.request, 32768);
          requireAllowedFields(payload, new Set(["idempotency_key", "source_type", "title", "url", "content_sha256", "selection_excerpt", "has_image", "mime_type", "size_bytes", "upload_session_id", "doc_id", "tags", "category", "device_id"]));
          const data = await createClipIntent(context, account, payload);
          return jsonResponse({ ok: true, ...data }, data.created ? 201 : 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET, POST" }) });
      }
      if (pathname === "/api/knowledge/clips/search") {
        if (method !== "GET") return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET" }) });
        const data = await searchClips(context, account, {
          q: url.searchParams.get("q") || "",
          tag: url.searchParams.get("tag") || "",
          category: url.searchParams.get("category") || "",
          favorite: url.searchParams.get("favorite") || "",
          archived: url.searchParams.get("archived") || "",
          limit: url.searchParams.get("limit"),
          offset: url.searchParams.get("offset"),
        });
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (pathname === "/api/knowledge/clips/sync") {
        if (method === "GET") {
          const data = await pullClipSync(context, account, url.searchParams.get("since") || 0, url.searchParams.get("limit") || 50);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (method === "POST") {
          const payload = await readFileJson(context.request, 65536);
          requireAllowedFields(payload, new Set(["device_id", "since_version", "operations"]));
          if (!notesEnabled && Array.isArray(payload.operations) && payload.operations.some(op=>op?.type==="note.upsert"))
            return apiError("clip_notes_disabled","笔记同步未启用",403,requestId,{headers:PRIVATE_NO_STORE_HEADERS});
          const data = await pushClipSync(context, account, payload);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET, POST" }) });
      }
      const annMatch = /^\/api\/knowledge\/clips\/([A-Za-z0-9_:-]{6,96})\/annotations(?:\/([A-Za-z0-9_:-]{6,96})(?:\/(delete))?)?$/.exec(pathname);
      if (annMatch) {
        const [, clipId, annId, annAction] = annMatch;
        if (!annId && method === "POST") {
          const payload = await readFileJson(context.request, 16384);
          requireAllowedFields(payload, new Set(["chunk_id", "quote_text", "note_body", "color", "char_start", "char_end"]));
          const data = await upsertClipAnnotation(context, account, clipId, payload, null);
          return jsonResponse({ ok: true, ...data }, 201, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (annId && !annAction && method === "PATCH") {
          const payload = await readFileJson(context.request, 16384);
          requireAllowedFields(payload, new Set(["expected_revision", "chunk_id", "quote_text", "note_body", "color", "char_start", "char_end"]));
          const data = await upsertClipAnnotation(context, account, clipId, payload, annId);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if ((annId && !annAction && method === "DELETE") || (annId && annAction === "delete" && method === "POST")) {
          if (method === "POST") {
            const payload = await readFileJson(context.request, 1024);
            requireAllowedFields(payload, new Set());
          }
          const data = await deleteClipAnnotation(context, account, clipId, annId);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: PRIVATE_NO_STORE_HEADERS });
      }
      const clipMatch = /^\/api\/knowledge\/clips\/([A-Za-z0-9_:-]{6,96})(?:\/(attach|abort|delete|versions|export))?$/.exec(pathname);
      if (clipMatch) {
        const [, clipId, action] = clipMatch;
        if (!action && method === "GET") {
          const data = await getClipDetail(context, account, clipId);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (!action && method === "PATCH") {
          const payload = await readFileJson(context.request, 8192);
          requireAllowedFields(payload, new Set(["expected_revision", "title", "tags", "category", "favorite", "archived", "reading_progress", "last_chunk_id"]));
          const data = await updateClipMeta(context, account, clipId, payload);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if ((!action && method === "DELETE") || (action === "delete" && method === "POST")) {
          let deleteDoc = false;
          if (method === "POST") {
            const payload = await readFileJson(context.request, 1024);
            requireAllowedFields(payload, new Set(["delete_document"]));
            deleteDoc = Boolean(payload.delete_document);
          } else {
            deleteDoc = url.searchParams.get("delete_document") === "1";
          }
          const data = await deleteClip(context, account, clipId, { deleteDocument: deleteDoc });
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (action === "attach" && method === "POST") {
          const payload = await readFileJson(context.request, 2048);
          requireAllowedFields(payload, new Set(["doc_id"]));
          const data = await attachClipDocument(context, account, clipId, payload);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (action === "abort" && method === "POST") {
          const payload = await readFileJson(context.request, 1024);
          requireAllowedFields(payload, new Set());
          const data = await abortClipIntent(context, account, clipId);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (action === "versions" && method === "GET") {
          const data = await listClipVersions(context, account, clipId);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (action === "export" && method === "GET") {
          const data = await exportClip(context, account, clipId, url.searchParams.get("format") || "json");
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: PRIVATE_NO_STORE_HEADERS });
      }
      return apiError("knowledge_route_not_found", "剪藏接口不存在", 404, requestId, { headers: PRIVATE_NO_STORE_HEADERS });
    }
    if (pathname === "/api/knowledge/cards" && method === "POST") {
      const payload=await readFileJson(context.request,16384);
      requireAllowedFields(payload,new Set(["action","language","docs","offset","selection","id","revision","event","answer"]));
      const data=await cardsRequest(context,account,payload);
      return jsonResponse({ok:true,...data},200,requestId,PRIVATE_NO_STORE_HEADERS);
    }

    if (pathname.startsWith("/api/knowledge/cards/")) {
      if (pathname === "/api/knowledge/cards/sources") {
        if (method !== "GET") return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET" }) });
        const data = await listSelectableSources(context, account, {
          limit: url.searchParams.get("limit"),
          offset: url.searchParams.get("offset"),
        });
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (pathname === "/api/knowledge/cards/quote") {
        if (method !== "POST") return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "POST" }) });
        const payload = await readFileJson(context.request, 16384);
        requireAllowedFields(payload, new Set(["language", "docs", "ranges", "kinds", "max_cards", "model", "mode", "operation_id"]));
        const data = await createGenerationQuote(context, account, payload);
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (pathname === "/api/knowledge/cards/generate") {
        if (method !== "POST") return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "POST" }) });
        const payload = await readFileJson(context.request, 8192);
        requireAllowedFields(payload, new Set(["language", "quote_id", "operation_id", "confirm"]));
        const data = await startGenerationJob(context, account, payload);
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (pathname === "/api/knowledge/cards/jobs") {
        if (method !== "GET") return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET" }) });
        const data = await listGenerationJobs(context, account, {
          limit: url.searchParams.get("limit"),
          offset: url.searchParams.get("offset"),
        });
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      const jobMatch = /^\/api\/knowledge\/cards\/jobs\/([A-Za-z0-9._:-]{4,128})(?:\/(cancel|recover))?$/.exec(pathname);
      if (jobMatch) {
        const [, jobId, jobAction] = jobMatch;
        if (!jobAction && method === "GET") {
          const data = await getGenerationJobStatus(context, account, jobId);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (jobAction === "cancel" && method === "POST") {
          const payload = await readFileJson(context.request, 1024);
          requireAllowedFields(payload, new Set());
          const data = await cancelGenerationJob(context, account, jobId);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (jobAction === "recover" && method === "POST") {
          const payload = await readFileJson(context.request, 4096);
          requireAllowedFields(payload, new Set(["proof"]));
          const data = await recoverGenerationJob(context, account, jobId, payload);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: jobAction ? "POST" : "GET" }) });
      }
      if (pathname === "/api/knowledge/cards/drafts") {
        if (method === "GET") {
          const data = await listDrafts(context, account, {
            status: url.searchParams.get("status") || "active",
            limit: url.searchParams.get("limit"),
            offset: url.searchParams.get("offset"),
          });
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (method === "POST") {
          const payload = await readFileJson(context.request, 16384);
          requireAllowedFields(payload, new Set(["language", "docs", "ranges", "kinds", "max_cards", "title", "operation_id"]));
          const data = await createRuleDraft(context, account, payload);
          return jsonResponse({ ok: true, ...data }, 201, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET, POST" }) });
      }
      const draftMatch = /^\/api\/knowledge\/cards\/drafts\/([A-Za-z0-9._:-]{4,128})(?:\/(delete|export|commit))?$/.exec(pathname);
      if (draftMatch) {
        const [, draftId, draftAction] = draftMatch;
        if (!draftAction && method === "GET") {
          const data = await getDraft(context, account, draftId, {
            limit: url.searchParams.get("limit"),
            offset: url.searchParams.get("offset"),
            kind: url.searchParams.get("kind") || "",
            includeRemoved: url.searchParams.get("include_removed") === "1",
          });
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (!draftAction && method === "PATCH") {
          const payload = await readFileJson(context.request, 32768);
          requireAllowedFields(payload, new Set(["expected_revision", "op", "card_id", "card_ids", "front", "back", "kind", "order", "selected"]));
          const data = await mutateDraft(context, account, draftId, payload);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if ((!draftAction && method === "DELETE") || (draftAction === "delete" && method === "POST")) {
          if (method === "POST") {
            const payload = await readFileJson(context.request, 1024);
            requireAllowedFields(payload, new Set());
          }
          const data = await deleteDraft(context, account, draftId);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (draftAction === "export" && method === "GET") {
          const data = await exportDraft(context, account, draftId);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        if (draftAction === "commit" && method === "POST") {
          const payload = await readFileJson(context.request, 16384);
          requireAllowedFields(payload, new Set(["confirm", "operation_id", "card_ids", "expected_revision", "retry_failed"]));
          const data = await commitDraft(context, account, draftId, payload);
          return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
        }
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: draftAction ? (draftAction === "export" ? "GET" : "POST") : "GET, PATCH, DELETE" }) });
      }
      const commitMatch = /^\/api\/knowledge\/cards\/commits\/([A-Za-z0-9._:-]{4,128})$/.exec(pathname);
      if (commitMatch) {
        if (method !== "GET") return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET" }) });
        const data = await getCommitStatus(context, account, commitMatch[1]);
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if (pathname === "/api/knowledge/cards/history") {
        if (method !== "GET") return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET" }) });
        const data = await getLearningHistory(context, account, url.searchParams.get("language") || "english");
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      return apiError("knowledge_route_not_found", "文档制卡接口不存在", 404, requestId, { headers: PRIVATE_NO_STORE_HEADERS });
    }

    if (pathname === "/api/knowledge/overview") {
      if (method !== "GET") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET" }) });
      }
      const data = await getKnowledgeOverview(context, account);
      if (context.env.TASK83_CLIP==="1") { data.clip=true; data.clip_read_only=await protectedStorage(context.env,account.id); }
      if (data.clip && notesEnabled) await attachClipNotes(db, account.id, data.documents);
      if (context.env.TASK80_CARDS==="1") data.cards=await cardAccess(context,account,{allowProtected:true});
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

    const abortMatch = /^\/api\/knowledge\/uploads\/([A-Za-z0-9_:-]{8,96})\/abort$/.exec(pathname);
    if (abortMatch) {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "POST" }) });
      }
      const payload = await readFileJson(context.request, 1024);
      requireAllowedFields(payload, new Set());
      const data = await abortKnowledgeUpload(context, account, abortMatch[1]);
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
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
      const rawDocIds = String(url.searchParams.get("doc_ids") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const data = await searchKnowledgeUnified(context, account, {
        query: url.searchParams.get("q") || "",
        docId: url.searchParams.get("doc_id") || "",
        docIds: rawDocIds,
        docType: url.searchParams.get("doc_type") || "",
        mode: url.searchParams.get("mode") || "hybrid",
        limit: url.searchParams.get("limit"),
        offset: url.searchParams.get("offset"),
      });
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (pathname === "/api/knowledge/vectors/rebuild") {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "POST" }) });
      }
      const payload = await readFileJson(context.request, 2048);
      requireAllowedFields(payload, new Set(["force"]));
      const cfg = knowledgeRagConfig(context.env, account);
      const docs = await listKnowledgeDocuments(context, account, { status: "indexed", limit: 120, offset: 0 });
      const forceRebuild = Boolean(payload.force);
      const rebuilt = [];
      for (const d of docs.documents || []) {
        if (!forceRebuild && d.vector_status === "indexed" && d.embed_model === cfg.embedModel && d.embed_version === cfg.embedVersion) {
          continue;
        }
        const res = await embedDocumentChunks(context, account, d.id, { forceRebuild });
        rebuilt.push(res);
      }
      return jsonResponse({ ok: true, rebuilt_count: rebuilt.length, results: rebuilt }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (pathname === "/api/knowledge/qa/sessions") {
      if (method !== "GET") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "GET" }) });
      }
      const data = await listKnowledgeQaSessions(context, account, { limit: url.searchParams.get("limit") });
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (pathname === "/api/knowledge/qa/ask") {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "POST" }) });
      }
      const payload = await readFileJson(context.request, 16_384);
      requireAllowedFields(payload, new Set(["question", "session_id", "scope_mode", "doc_id", "doc_ids", "locale"]));
      const data = await askKnowledgeQuestion(context, account, payload, { signal: context.request.signal });
      return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    const qaMatch = /^\/api\/knowledge\/qa\/sessions\/([A-Za-z0-9_:-]{6,96})(?:\/(delete))?$/.exec(pathname);
    if (qaMatch) {
      const qaSessId = qaMatch[1];
      const qaAction = qaMatch[2] || "";
      if (!qaAction && method === "GET") {
        const data = await getKnowledgeQaSession(context, account, qaSessId);
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      if ((!qaAction && method === "DELETE") || (qaAction === "delete" && method === "POST")) {
        if (method === "POST") {
          const payload = await readFileJson(context.request, 1024);
          requireAllowedFields(payload, new Set());
        }
        const data = await clearKnowledgeQaSession(context, account, qaSessId);
        return jsonResponse({ ok: true, ...data }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
      }
      return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: qaAction ? "POST" : "GET, DELETE" }) });
    }

    const docMatch = /^\/api\/knowledge\/documents\/([A-Za-z0-9_:-]{8,96})(?:\/(index-step|index|retry|rebuild|vectors\/rebuild|chunks|download|delete))?$/.exec(pathname);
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

    if (subAction === "vectors/rebuild") {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "POST" }) });
      }
      const payload = await readFileJson(context.request, 2048);
      requireAllowedFields(payload, new Set(["force"]));
      const vectorRes = await embedDocumentChunks(context, account, docId, { forceRebuild: payload.force !== false });
      return jsonResponse({ ok: true, vector_index: vectorRes }, 200, requestId, PRIVATE_NO_STORE_HEADERS);
    }

    if (subAction === "index-step") {
      if (method !== "POST") {
        return apiError("method_not_allowed", "请求方法无效", 405, requestId, { headers: withPrivateHeaders({ Allow: "POST" }) });
      }
      const payload = await readFileJson(context.request, 1024);
      requireAllowedFields(payload, new Set());
      const data = await stepKnowledgeIndexJob(context, account, docId);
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
