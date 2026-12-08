import { apiError, enforceD1RateLimit, featureFlags, jsonResponse, sameOriginResult } from "./cloudflare-foundation.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { explicitWebSessionToken, webDownloadSessionCookie } from "./task20-model.mjs";
import { readFileJson, SecureFileError } from "./secure-file-policy.mjs";
import { requireAllowedFields, Task22Error } from "./task22-model.mjs";
import { extractIdempotencyKey } from "./task33-idempotency.mjs";
import {
  ALLOWED_CLIPBOARD_IMAGE_MIMES,
  CLIPBOARD_FAVORITE_TTL_DAYS,
  CLIPBOARD_IMAGE_TTL_DAYS,
  CLIPBOARD_NORMAL_TTL_DAYS,
  MAX_CLIPBOARD_IMAGE_BYTES,
  MAX_CLIPBOARD_TEXT_BYTES,
  TASK36_BUILD,
  TASK36_SCHEMA_VERSION,
  Task36ClipboardError,
} from "./task36-clipboard-model.mjs";
import {
  acknowledgeClipboardReceipts,
  authorizeClipboardImageDownload,
  clearClipboardHistory,
  completeClipboardImageUpload,
  createClipboardItem,
  deleteClipboardItem,
  getClipboardItemDetail,
  hasTask36,
  initClipboardImageUpload,
  listClipboardDevices,
  listClipboardItems,
  recallClipboardItem,
  toggleFavoriteClipboardItem,
  updateDeviceClipboardPreference,
} from "./task36-clipboard-service.mjs";

function errorResponse(error, requestId) {
  if (error instanceof Task36ClipboardError) {
    return apiError(error.code, error.message, error.status, requestId, {
      retryable: error.retryable,
      ...(error.details ? { details: error.details } : {}),
    });
  }
  if (error instanceof SecureFileError || error instanceof Task22Error || ["Task12Error"].includes(error?.name)) {
    return apiError(error.code, error.message, error.status || 400, requestId, { retryable: Boolean(error.retryable) });
  }
  console.error(JSON.stringify({ event: "task36_clipboard_error", request_id: requestId, error_name: String(error?.name || "Error") }));
  return apiError("clipboard_service_unavailable", "云剪贴板服务暂不可用，请稍后重试", 503, requestId, { retryable: true });
}

export async function handleTask36ClipboardRequest(context) {
  const url = new URL(context.request.url);
  const pathname = url.pathname;
  if (!pathname.startsWith("/api/clipboard/")) return null;
  const method = context.request.method.toUpperCase();
  const requestId = context.data?.requestId || "";

  try {
    if (!sameOriginResult(context.request).allowed) {
      throw new Task36ClipboardError("只接受同源请求", 403, "cross_origin_rejected");
    }
    const flags = featureFlags(context.env);
    if (!flags.task12CloudAccounts) {
      throw new Task36ClipboardError("云端账户服务未启用", 503, "cloud_accounts_disabled", true);
    }
    const auth = await resolveTask12Account(context);
    if (!auth.authenticated) {
      return apiError(auth.code || "authentication_required", "请先登录有效账户", auth.status || 401, requestId);
    }
    const account = auth.account;
    const rate = await enforceD1RateLimit(context, {
      enabled: flags.d1RateLimit,
      limit: method === "GET" ? 180 : 90,
      windowSeconds: 60,
      scope: `clipboard:${method}`,
      subject: account.id,
    });
    if (!rate.allowed) {
      return apiError("clipboard_rate_limited", "云剪贴板操作过于频繁，请稍后重试", 429, requestId, {
        retryable: true,
        headers: { "Retry-After": String(rate.retryAfter || 60) },
      });
    }

    const db = context.env.WYJ_DB;
    const headers = { "Cache-Control": "private, no-store" };
    let payload = null;
    let status = 200;

    const exactRouteHandlers = new Map([
      ["GET /api/clipboard/capabilities", async () => {
        const schemaReady = await hasTask36(db);
        let devicesPayload = { current_device: null, devices: [] };
        if (schemaReady) {
          devicesPayload = await listClipboardDevices(context, account);
        }
        return {
          payload: {
            ok: true,
            schema_version: TASK36_SCHEMA_VERSION,
            schema_ready: schemaReady,
            build: TASK36_BUILD,
            limits: {
              max_text_bytes: MAX_CLIPBOARD_TEXT_BYTES,
              max_image_bytes: MAX_CLIPBOARD_IMAGE_BYTES,
              normal_ttl_days: CLIPBOARD_NORMAL_TTL_DAYS,
              favorite_ttl_days: CLIPBOARD_FAVORITE_TTL_DAYS,
              image_ttl_days: CLIPBOARD_IMAGE_TTL_DAYS,
              allowed_image_mimes: [...ALLOWED_CLIPBOARD_IMAGE_MIMES],
            },
            ...devicesPayload,
          },
        };
      }],
      ["GET /api/clipboard/items", async () => ({
        payload: { ok: true, ...(await listClipboardItems(context, account, url.searchParams)) },
      })],
      ["POST /api/clipboard/items", async () => {
        const body = await readFileJson(context.request, 180 * 1024);
        requireAllowedFields(body, new Set([
          "item_type",
          "content_text",
          "attachment_file_id",
          "image_width",
          "image_height",
          "caption",
          "is_favorite",
          "client_op_id",
          "source_device_label",
          "source_platform",
          "source_app",
          "system_sensitive",
          "is_sensitive",
          "sensitive_reason",
          "confirm_sensitive",
        ]));
        const idempotencyKey = extractIdempotencyKey(
          context.request,
          (msg, codeStatus, code, retryable) => new Task36ClipboardError(msg, codeStatus, code, retryable),
        );
        const created = await createClipboardItem(context, account, body, { idempotencyKey });
        return {
          status: created.deduplicated || created.idempotent_replay ? 200 : 201,
          payload: { ok: true, ...created },
        };
      }],
      ["POST /api/clipboard/clear", async () => {
        const body = await readFileJson(context.request, 2048);
        requireAllowedFields(body, new Set(["include_favorites"]));
        return { payload: { ok: true, ...(await clearClipboardHistory(context, account, body)) } };
      }],
      ["POST /api/clipboard/receipts/ack", async () => {
        const body = await readFileJson(context.request, 8192);
        requireAllowedFields(body, new Set(["item_ids", "item_id", "event"]));
        return { payload: await acknowledgeClipboardReceipts(context, account, body) };
      }],
      ["POST /api/clipboard/devices/preferences", async () => {
        const body = await readFileJson(context.request, 2048);
        requireAllowedFields(body, new Set(["device_key", "sync_enabled", "auto_write_clipboard", "device_label"]));
        return { payload: { ok: true, device: await updateDeviceClipboardPreference(context, account, body) } };
      }],
      ["POST /api/clipboard/images/init", async () => {
        const body = await readFileJson(context.request, 4096);
        requireAllowedFields(body, new Set(["file_name", "mime_type", "size_bytes", "idempotency_key"]));
        return {
          status: 201,
          payload: { ok: true, ...(await initClipboardImageUpload(context, account, body)) },
        };
      }],
    ]);

    const exactHandler = exactRouteHandlers.get(`${method} ${pathname}`);
    if (exactHandler) {
      const result = await exactHandler();
      payload = result.payload;
      if (result.status) status = result.status;
    } else {
      const itemMatch = /^\/api\/clipboard\/items\/([A-Za-z0-9_.:-]{8,80})(?:\/(favorite|recall|delete|receipt))?$/.exec(pathname);
      const imageMatch = /^\/api\/clipboard\/images\/([A-Za-z0-9_-]{16,80})\/(complete|authorize)$/.exec(pathname);
      if (itemMatch) {
        const itemId = itemMatch[1];
        const action = itemMatch[2] || "";
        if (!action && method === "GET") {
          const reveal = url.searchParams.get("reveal") === "1";
          payload = { ok: true, ...(await getClipboardItemDetail(context, account, itemId, { reveal })) };
        } else if (action === "favorite" && method === "POST") {
          const body = await readFileJson(context.request, 2048);
          requireAllowedFields(body, new Set(["favorite", "client_updated_at"]));
          payload = { ok: true, ...(await toggleFavoriteClipboardItem(context, account, itemId, body)) };
        } else if (action === "recall" && method === "POST") {
          const body = await readFileJson(context.request, 1024);
          requireAllowedFields(body, new Set());
          payload = { ok: true, ...(await recallClipboardItem(context, account, itemId)) };
        } else if (action === "delete" && method === "POST") {
          const body = await readFileJson(context.request, 1024);
          requireAllowedFields(body, new Set());
          payload = { ok: true, ...(await deleteClipboardItem(context, account, itemId)) };
        } else if (action === "receipt" && method === "POST") {
          const body = await readFileJson(context.request, 2048);
          requireAllowedFields(body, new Set(["event"]));
          payload = await acknowledgeClipboardReceipts(context, account, { item_id: itemId, event: body.event || "received" });
        } else {
          throw new Task36ClipboardError("请求方法无效", 405, "method_not_allowed");
        }
      } else if (imageMatch && method === "POST") {
        const fileId = imageMatch[1];
        const action = imageMatch[2];
        const body = await readFileJson(context.request, 2048);
        requireAllowedFields(body, new Set());
        if (action === "complete") {
          payload = { ok: true, ...(await completeClipboardImageUpload(context, account, fileId)) };
        } else {
          payload = { ok: true, ...(await authorizeClipboardImageDownload(context, account, fileId)) };
          const webToken = explicitWebSessionToken(context.request);
          if (webToken) headers["Set-Cookie"] = webDownloadSessionCookie(context.request, webToken);
        }
      } else {
        throw new Task36ClipboardError("云剪贴板接口不存在", 404, "clipboard_route_not_found");
      }
    }

    return jsonResponse(payload, status, requestId, headers);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
