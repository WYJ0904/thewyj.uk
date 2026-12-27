import { accessLiveRoom } from "./task38-live-access.mjs";
import { logServerError } from "./server-log.mjs";
import { localizedError, methodNotAllowed, methodsByPath, requestId, response, routeRateLimit } from "./server-http.mjs";
import {
  apiError,
  classifyCloudError,
  featureFlags,
  sameOriginResult,
} from "./cloudflare-foundation.mjs";
import { SecureFileError, readFileJson as readJson } from './secure-file-policy.mjs';
import { authorizeFileMaintenance } from './secure-file-maintenance.mjs';
import { routeAccount, resolveTask12Account } from "./task12-auth.mjs";
import { task20TokenFromRequest } from "./task20-model.mjs";
import { extractIdempotencyKey } from "./task33-idempotency.mjs";
import { recordMeteredUsage } from "./task32-service.mjs";
import { importTask14Batch, rollbackTask14Import, task14ImportStatus } from "./task14-import.mjs";
import {
  FILE_TYPES,
  MAX_TEMP_FILE_BYTES,
  MAX_TEMP_LIFETIME_MINUTES,
  MAX_TEMP_TEXT_BYTES,
  MAX_TEMP_VIDEO_BYTES,
  TASK14_SCHEMA_VERSION,
  Task14Error,
  requireAllowedFields,
} from "./task14-model.mjs";
import {
  authorizeFileDownload,
  cancelFileReservation,
  cleanupExpiredShares,
  clearRoom,
  createFileReservation,
  createTextShare,
  ensureTask14Schema,
  readTextShare,
  streamFileDownload,
  uploadFileObject,
} from "./task14-service.mjs";

const ROUTES = new Map([
  ["POST /api/temporary/room/live", { live:true, mode:"write", auth:"optional", limit:20, window:60, cloudOnly:true }],
  ["GET /api/temporary/room/live", { live:true, mode:"write", auth:"public", limit:30, window:60, cloudOnly:true }],
  ["GET /api/temporary/capabilities", { mode: "capability", auth: "public", limit: 120, window: 60, cloudOnly: true }],
  ["POST /api/temporary/text", { mode: "write", auth: "user", limit: 30, window: 60, body: 104 * 1024, legacy: true }],
  ["POST /api/temporary/qr", { mode: "write", auth: "user", limit: 30, window: 60, body: 104 * 1024, legacy: true }],
  ["POST /api/temporary/clipboard", { mode: "write", auth: "user", limit: 30, window: 60, body: 104 * 1024, legacy: true }],
  ["POST /api/temporary/room", { mode: "write", auth: "user", limit: 20, window: 60, body: 4 * 1024, legacy: true }],
  ["POST /api/temporary/room/clear", { mode: "write", auth: "user", limit: 30, window: 60, body: 2 * 1024, legacy: true }],
  ["POST /api/temporary/room/create", { room: "create", mode: "write", auth: "user", limit: 20, window: 60, body: 12 * 1024, cloudOnly: true }],
  ["POST /api/temporary/room/join", { room: "join", mode: "write", auth: "optional", limit: 30, window: 60, body: 16 * 1024, cloudOnly: true }],
  ["POST /api/temporary/room/sync", { room: "sync", mode: "read", auth: "optional", limit: 120, window: 60, body: 2 * 1024, cloudOnly: true }],
  ["POST /api/temporary/room/send", { room: "send", mode: "write", auth: "optional", limit: 60, window: 60, body: 128 * 1024, cloudOnly: true }],
  ["POST /api/temporary/room/file", { room: "file", mode: "write", auth: "optional", limit: 100, window: 60, body: 4096, cloudOnly: true }],
  ["PUT /api/temporary/room/part", { room: "part", mode: "write", auth: "optional", limit: 120, window: 60, cloudOnly: true }],
  ["POST /api/temporary/room/publish", { room: "publish", mode: "write", auth: "optional", limit: 60, window: 60, body: 128 * 1024, cloudOnly: true }],
  ["POST /api/temporary/room/download", { room: "download", mode: "read", auth: "optional", limit: 60, window: 60, body: 2048, cloudOnly: true }],
  ["POST /api/temporary/room/manage", { room: "manage", mode: "write", auth: "optional", limit: 30, window: 60, body: 2 * 1024, cloudOnly: true }],
  ["POST /api/temporary/room/report", { room: "report", mode: "write", auth: "optional", limit: 10, window: 60, body: 2 * 1024, cloudOnly: true }],
  ["POST /api/temporary/file/init", { mode: "write", auth: "user", limit: 20, window: 60, body: 8 * 1024, cloudOnly: true }],
  ["PUT /api/temporary/file/upload", { mode: "write", auth: "user", limit: 30, window: 60, raw: true, cloudOnly: true }],
  ["POST /api/temporary/file/cancel", { mode: "write", auth: "user", limit: 30, window: 60, body: 2 * 1024, cloudOnly: true }],
  ["POST /api/share/text/read", { mode: "read", auth: "public", limit: 60, window: 60, body: 4 * 1024, legacy: true }],
  ["POST /api/share/file/authorize", { mode: "read", auth: "public", limit: 30, window: 60, body: 4 * 1024, cloudOnly: true }],
  ["GET /api/share/file/download", { mode: "read", auth: "public", limit: 180, window: 60, raw: true, cloudOnly: true }],
  ["POST /api/share/clipboard/read", { mode: "read", auth: "public", limit: 30, window: 60, body: 2 * 1024, legacy: true }],
  ["POST /api/share/room/read", { mode: "read", auth: "public", limit: 120, window: 60, body: 4 * 1024, legacy: true }],
  ["POST /api/share/room/post", { mode: "read", auth: "public", limit: 60, window: 60, body: 8 * 1024, legacy: true }],
  ["POST /api/admin/task14/cleanup", { mode: "import", auth: "owner", limit: 10, window: 60, body: 2 * 1024, cloudOnly: true }],
  ["POST /api/admin/task14/import", { mode: "import", auth: "owner", limit: 10, window: 60, body: 512 * 1024, cloudOnly: true }],
  ["POST /api/admin/task14/import/rollback", { mode: "import", auth: "owner", limit: 5, window: 60, body: 4 * 1024, cloudOnly: true }],
  ["GET /api/admin/task14/import/status", { mode: "import", auth: "owner", limit: 30, window: 60, cloudOnly: true }],
]);

const METHODS_BY_PATH = methodsByPath(ROUTES);

async function authenticate(context, requirement) {
  if (requirement === "public" || (requirement === 'optional' && !task20TokenFromRequest(context.request))) return null;
  const result = await resolveTask12Account(context);
  return routeAccount(result, requirement, context);
}

function featureEnabled(descriptor, flags) {
  if (descriptor.mode === "capability") return true;
  if (descriptor.mode === "read") return flags.task14CloudReads;
  if (descriptor.mode === "write") return flags.task14CloudWrites && flags.task14TemporaryPrimary;
  return flags.task14Import;
}

function productionImportAllowed(context, flags) {
  if (String(context.env?.WYJ_ENVIRONMENT || "").toLowerCase() !== "production") return true;
  return flags.task14ProductionImport
    && context.request.headers.get("X-WYJ-Task14-Production-Confirm") === "TASK14-PRODUCTION-TEMPORARY-SHARING-MIGRATION";
}

async function capabilities(context, flags) {
  let schemaReady = false;
  try { schemaReady = await ensureTask14Schema(context.env.WYJ_DB); } catch (_) { schemaReady = false; }
  return response({
    ok: true,
    task: 14,
    schema_version: TASK14_SCHEMA_VERSION,
    schema_ready: schemaReady,
    cloud_reads: Boolean(flags.task14CloudReads && schemaReady),
    cloud_upload: Boolean(flags.task14CloudWrites && flags.task14TemporaryPrimary && schemaReady),
    temporary_primary: Boolean(flags.task14TemporaryPrimary),
    legacy_writes_frozen: Boolean(flags.task14LegacyWritesFrozen),
    limits: {
      text_bytes: MAX_TEMP_TEXT_BYTES,
      file_bytes: MAX_TEMP_FILE_BYTES,
      video_bytes: MAX_TEMP_VIDEO_BYTES,
      lifetime_minutes: MAX_TEMP_LIFETIME_MINUTES,
    },
    file_extensions: Object.keys(FILE_TYPES),
  }, 200, context, { "Cache-Control": "no-store" });
}

async function executeRoute(context, descriptor, account, flags) {
  const url = new URL(context.request.url);
  const path = url.pathname;
  const method = context.request.method.toUpperCase();
  const db = context.env.WYJ_DB;
  const storage = context.env.WYJ_STORAGE;
  const env = context.env;
  if (path === "/api/temporary/capabilities") return await capabilities(context, flags);
  if (method === "GET") {
    if (path === "/api/share/file/download") {
      const res = await streamFileDownload(context, url.searchParams.get("id"), url.searchParams.get("grant"));
      if (res.ok) {
        const bytes = Number(res.headers.get("Content-Length") || 0);
        recordMeteredUsage(db, {
          serviceKey: "r2_ops",
          modelOrOp: "class_b_get",
          callCount: 1,
          bytesTotal: Number.isFinite(bytes) ? bytes : 0,
        }, { waitUntil: context.waitUntil?.bind(context) }).catch(() => {});
      }
      return res;
    }
    if (path === "/api/admin/task14/import/status") {
      return response({ ok: true, ...await task14ImportStatus(db) }, 200, context);
    }
  }
  if (method === "PUT" && path === "/api/temporary/file/upload") {
    const file = await uploadFileObject(db, storage, account, context.request, url.searchParams.get("id"));
    recordMeteredUsage(db, {
      serviceKey: "r2_ops",
      modelOrOp: "class_a_put",
      callCount: 1,
      bytesTotal: Number(file?.size_bytes || 0),
    }, { waitUntil: context.waitUntil?.bind(context) }).catch(() => {});
    return response({ ok: true, file }, 201, context);
  }
  const payload = await readJson(context.request, descriptor.body);
  if ((path === '/api/share/room/read' || path === '/api/temporary/room/clear')
      && typeof payload.id === 'string' && /^r38_[0-9a-f]{32}$/.test(payload.id)) {
    throw new Task14Error('此房间使用端到端加密，请更新应用后打开', 426, 'room_upgrade_required');
  }
  const idempotencyKey = extractIdempotencyKey(
    context.request,
    (message, status, code, retryable) => new Task14Error(message, status, code, retryable),
  );
  if (path === "/api/temporary/text" || path === "/api/temporary/qr") {
    requireAllowedFields(payload, new Set(["content", "kind", "password", "minutes", "max_views", "destroy_after_read"]));
    const share = await createTextShare(db, account, env, payload, path.endsWith("/qr") ? "qr" : "text", { idempotencyKey });
    return response({ ok: true, share }, share?.idempotent_replay ? 200 : 201, context);
  }
  if (path === "/api/temporary/room/clear") {
    requireAllowedFields(payload, new Set(["id"]));
    await clearRoom(db, account, payload);
    return response({ ok: true }, 200, context);
  }
  if (path === "/api/temporary/file/init") {
    requireAllowedFields(payload, new Set([
      "file_name", "mime_type", "size_bytes", "password", "minutes", "max_downloads", "destroy_after_download",
    ]));
    return response({ ok: true, upload: await createFileReservation(db, account, env, payload) }, 201, context);
  }
  if (path === "/api/temporary/file/cancel") {
    requireAllowedFields(payload, new Set(["id"]));
    await cancelFileReservation(db, storage, account, payload.id);
    return response({ ok: true }, 200, context);
  }
  if (path === "/api/share/text/read") {
    requireAllowedFields(payload, new Set(["id", "password"]));
    return response({ ok: true, share: await readTextShare(db, storage, env, payload) }, 200, context);
  }
  if (path === "/api/share/file/authorize") {
    requireAllowedFields(payload, new Set(["id", "password"]));
    return response({ ok: true, download: await authorizeFileDownload(db, storage, env, payload) }, 200, context, {
      "Cache-Control": "private, no-store",
    });
  }
  if (path === "/api/admin/task14/cleanup") {
    requireAllowedFields(payload, new Set(["limit", "scan_orphans"]));
    const result = await cleanupExpiredShares(db, storage, {
      limit: payload.limit,
      scanOrphans: Boolean(payload.scan_orphans),
      environment: env.WYJ_ENVIRONMENT,
    });
    return response({ ok: true, cleanup: result }, 200, context);
  }
  if (path === "/api/admin/task14/import") {
    return response({ ok: true, ...await importTask14Batch(db, storage, account, env, payload) }, 200, context);
  }
  if (path === "/api/admin/task14/import/rollback") {
    return response({ ok: true, rollback: await rollbackTask14Import(db, storage, payload) }, 200, context);
  }
  throw new Task14Error("临时分享接口不存在", 404, "task14_route_not_found");
}

function cloudFailure(error, context) {
  const classification = classifyCloudError(error);
  const message = classification === "quota_exhausted"
    ? "Cloudflare 免费额度暂时不可用，新的临时上传已暂停，本地工具仍可使用"
    : "云端临时分享暂时不可用，请稍后重试";
  return apiError(`task14_${classification}`, message, 503, requestId(context), { retryable: true });
}

export async function handleTask14Request(context) {
  const url = new URL(context.request.url);
  const method = context.request.method.toUpperCase();
  let descriptor = ROUTES.get(`${method} ${url.pathname}`);
  if (!descriptor) {
    const allowed = METHODS_BY_PATH.get(url.pathname);
    if (!allowed) return null;
    return methodNotAllowed(allowed, requestId(context));
  }
  // Retire persistent communication before auth, body parsing or legacy fallback.
  if (descriptor.room || ["/api/temporary/room", "/api/share/room/post", "/api/share/room/read",
    "/api/temporary/clipboard", "/api/share/clipboard/read"].includes(url.pathname)) {
    return apiError("room_upgrade_required", "请使用新版端到端加密实时房间", 426, requestId(context));
  }
  const flags = featureFlags(context.env);
  if (!featureEnabled(descriptor, flags)) {
    if (descriptor.mode === "write" && flags.task14LegacyWritesFrozen) {
      return apiError(
        "task14_migration_in_progress",
        "临时分享正在进行短暂迁移维护，请稍后重试",
        503,
        requestId(context),
        { retryable: true, headers: { "Retry-After": "30" } },
      );
    }
    return apiError("task14_cloud_not_enabled", "云端临时分享尚未启用", 503, requestId(context), { retryable: true });
  }
  if (descriptor.mode === "import" && !productionImportAllowed(context, flags)) {
    return apiError(
      "task14_production_import_confirmation_required",
      "Production 临时分享导入需要单独启用并明确确认",
      403,
      requestId(context),
    );
  }
  try {
    if (!sameOriginResult(context.request).allowed) throw new Task14Error('只接受同源请求',403,'cross_origin_rejected');
    if (!descriptor.live && descriptor.mode !== "capability" && !await ensureTask14Schema(context.env.WYJ_DB)) {
      throw new Task14Error("云端临时分享数据结构尚未就绪", 503, "task14_schema_not_ready", true);
    }
    const account = await authenticate(context, descriptor.auth);
    if (account instanceof Response) return account;
    if (descriptor.mode==='import' && method!=='GET') await authorizeFileMaintenance(context,account);
    const rate = await routeRateLimit(context, flags, descriptor, {
      scope: `${method}:${url.pathname}`,
      subject: account?.id || undefined,
    });
    if (!rate.allowed) {
      return apiError("share_rate_limited", "临时分享访问过于频繁，请稍后再试", 429, requestId(context), {
        retryable: true,
        headers: { "Retry-After": String(rate.retryAfter || descriptor.window) },
      });
    }
    if (descriptor.live) return await accessLiveRoom(context, account);
    return await executeRoute(context, descriptor, account, flags);
  } catch (error) {
    if (error instanceof Task14Error || error instanceof SecureFileError || error?.name==='Task12Error') {
      return localizedError(error, context);
    }
    if (descriptor.live) return apiError("room_unavailable", "实时房间暂不可用", 503, requestId(context));
    logServerError("task14_cloud_error", error, { requestId: requestId(context), route: url.pathname });
    return cloudFailure(error, context);
  }
}

export const __testing = Object.freeze({
  METHODS_BY_PATH,
  ROUTES,
  featureEnabled,
  productionImportAllowed,
  readJson,
});
