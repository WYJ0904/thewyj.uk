import { trialOn, guestSession, guestLimit } from "./task76-guest.mjs";
import { expansionService, protectedStorage } from "./task72-renewals.mjs";
import { logServerError } from "./server-log.mjs";
import { requestId, response, routeRateLimit } from "./server-http.mjs";
import {
  apiError,
  classifyCloudError,
  featureFlags,
  sameOriginResult,
} from "./cloudflare-foundation.mjs";
import { SecureFileError, readFileJson as readJson } from './secure-file-policy.mjs';
import { authorizeFileMaintenance } from './secure-file-maintenance.mjs';
import { resolveTask12Account } from "./task12-auth.mjs";
import { recordMeteredUsage } from "./task32-service.mjs";
import { explicitWebSessionToken, task20TokenFromRequest, webDownloadSessionCookie } from './task20-model.mjs';
import {
  TASK22_BUILD,
  Task22Error,
  requireAllowedFields,
} from "./task22-model.mjs";
import {
  abortUploadSession,
  allocateUploadFile,
  authorizeShareDownload,
  cleanupExpiredTransfers,
  completeUploadSession,
  createUploadSession,
  ensureTask22Schema,
  listShares,
  listUploadSessions,
  revokeShare,
  shareMetadata,
  streamFileDownload,
  transferCapabilities,
  uploadPart,
  uploadSessionState,
} from "./task22-service.mjs";

const ROUTES = new Map([
  ["POST /api/transfer/expansion", { mode: "write", auth: "account", limit: 15, window: 60, body: 2048 }],
  ["GET /api/transfer/capabilities", { mode: "read", auth: "public", limit: 120, window: 60 }],
  ["GET /api/transfer/uploads", { mode: "read", auth: "optional", limit: 60, window: 60 }],
  ["POST /api/transfer/uploads", { mode: "write", auth: "optional", limit: 30, window: 60, body: 8 * 1024 }],
  ["POST /api/transfer/uploads/files", { mode: "write", auth: "optional", limit: 60, window: 60, body: 16 * 1024 }],
  ["PUT /api/transfer/uploads/parts", { mode: "write", auth: "optional", limit: 180, window: 60, raw: true }],
  ["GET /api/transfer/uploads/state", { mode: "read", auth: "optional", limit: 120, window: 60 }],
  ["POST /api/transfer/uploads/complete", { mode: "write", auth: "optional", limit: 30, window: 60, body: 8 * 1024 }],
  ["POST /api/transfer/uploads/abort", { mode: "write", auth: "optional", limit: 30, window: 60, body: 8 * 1024 }],
  ["GET /api/transfer/shares", { mode: "read", auth: "optional", limit: 60, window: 60 }],
  ["GET /api/transfer/shares/metadata", { mode: "read", auth: "public", limit: 60, window: 60 }],
  ["POST /api/transfer/shares/authorize", { mode: "read", auth: "public", limit: 30, window: 60, body: 8 * 1024 }],
  ["GET /api/transfer/shares/download", { mode: "read", auth: "download", limit: 180, window: 60, raw: true }],
  ["POST /api/transfer/shares/revoke", { mode: "write", auth: "optional", limit: 30, window: 60, body: 8 * 1024 }],
  ["POST /api/admin/task22/cleanup", { mode: "admin", auth: "owner", limit: 10, window: 60, body: 2 * 1024 }],
]);

const PATH_PATTERNS = Object.freeze([
  { pattern: /^\/api\/transfer\/uploads\/[A-Za-z0-9_-]{16,80}\/files\/[A-Za-z0-9_-]{16,80}\/parts\/([0-9]{1,4})$/, route: "PUT /api/transfer/uploads/parts" },
  { pattern: /^\/api\/transfer\/uploads\/[A-Za-z0-9_-]{16,80}\/complete$/, route: "POST /api/transfer/uploads/complete" },
  { pattern: /^\/api\/transfer\/uploads\/[A-Za-z0-9_-]{16,80}\/abort$/, route: "POST /api/transfer/uploads/abort" },
  { pattern: /^\/api\/transfer\/uploads\/[A-Za-z0-9_-]{16,80}$/, route: "GET /api/transfer/uploads/state" },
  { pattern: /^\/api\/transfer\/shares\/[A-Za-z0-9_-]{16,80}\/authorize$/, route: "POST /api/transfer/shares/authorize" },
  { pattern: /^\/api\/transfer\/shares\/[A-Za-z0-9_-]{16,80}\/download$/, route: "GET /api/transfer/shares/download" },
  { pattern: /^\/api\/transfer\/shares\/[A-Za-z0-9_-]{16,80}\/revoke$/, route: "POST /api/transfer/shares/revoke" },
  { pattern: /^\/api\/transfer\/shares\/[A-Za-z0-9_-]{16,80}$/, route: "GET /api/transfer/shares/metadata" },
]);

function descriptorFor(method, pathname) {
  for (const entry of PATH_PATTERNS) {
    if (entry.route.startsWith(method) && entry.pattern.test(pathname)) {
      return { descriptor: ROUTES.get(entry.route), routeKey: entry.route };
    }
  }
  const descriptor = ROUTES.get(`${method} ${pathname}`);
  return descriptor ? { descriptor, routeKey: `${method} ${pathname}` } : null;
}

function guestIdFrom(context, payload = null) {
  return context.trialGuest || String(payload?.guest_id || context.request.headers.get("X-Transfer-Guest-Id") || "").trim();
}

async function authenticate(context, requirement) {
  if (requirement === "download") return null;
  const result = await resolveTask12Account(context);
  if (result.authenticated) {
    if (requirement === "owner" && !result.account.is_super_admin) {
      return apiError("owner_required", "只有站点所有者可以执行此操作", 403, requestId(context));
    }
    return result.account;
  }
  if (requirement === "owner" || requirement === "account") {
    return apiError("authentication_required", "请先登录", 401, requestId(context));
  }
  if(requirement==='optional' && task20TokenFromRequest(context.request)) {
    return apiError(result.code || 'canonical_session_invalid','登录会话不可用，请重新登录',result.status || 401,requestId(context));
  }
  return null;
}

function featureEnabled(descriptor, flags) {
  return descriptor.mode === "read" ? flags.task22TransferReads : flags.task22TransferWrites;
}

function decodeSharePassword(value) {
  try { return decodeURIComponent(value); }
  catch { throw new Task22Error("访问密码格式无效", 400, "share_password_invalid"); }
}

async function execute(context, account, descriptor) {
  const url = new URL(context.request.url);
  const path = url.pathname;
  const method = context.request.method.toUpperCase();
  const db = context.env.WYJ_DB;
  const storage = context.env.WYJ_STORAGE;
  const environment = String(context.env.WYJ_ENVIRONMENT || "development");
  const payloadFor = async (maximumBytes) => {
    const body=method === "GET" ? {} : await readJson(context.request, maximumBytes);
    if(context.trialGuest && (path.startsWith('/api/transfer/uploads') || path.endsWith('/revoke'))) body.guest_id=context.trialGuest;
    return body;
  };

  if (path === "/api/transfer/capabilities") {
    const usage = await transferCapabilities(db, account, { guest_id: context.trialGuest || url.searchParams.get("guest_id") || "" });
    if (context.trialGuest) Object.assign(usage,{trial:true,storage_limit_bytes:guestLimit,
      max_share_bytes:guestLimit,max_files_per_share:1,expiry_minutes:[30]});
    if (usage.shared && !usage.shared.unlimited && account?.id && context.env.TASK72_STORAGE === "1") {
      usage.expansion = await expansionService({db,env:context.env},account.id).status();
      usage.shared.metered=usage.expansion.meterEnabled;
    }
    return response({ ok: true, ...usage, build: TASK22_BUILD }, 200, context, { "Cache-Control": "no-store" });
  }
  if (path === "/api/transfer/expansion") {
    const payload = await payloadFor(descriptor.body);
    requireAllowedFields(payload,new Set(["action","id","code","revision","locale","fixedGB"]));
    const service = expansionService({db,env:context.env},account.id);
    try {
      const result = payload.action==="quote" ? await service.quote(payload.code,payload.revision,payload.locale,false,payload.fixedGB)
        : payload.action==="confirm" ? await service.confirm(payload.id)
        : payload.action==="retain" ? await service.retain(payload.id,payload.revision)
        : payload.action==="schedule" ? await service.changeNext(payload.code,payload.revision,payload.fixedGB) : null;
      if (!result) return apiError("invalid_action","请求无效",400,requestId(context));
      return response({ok:true,result},200,context,{"Cache-Control":"no-store"});
    } catch (error) {
      const reason = ["PERIOD_UNVERIFIED","AUTOMATIC_OFF","SPENDING_LIMIT","PLAN_CHANGED","SCHEDULE_NEXT_CYCLE",
        "PRICE_UNVERIFIED","FX_UNVERIFIED","OFFER_UNAVAILABLE","UNLIMITED","INVALID_CAPACITY"].includes(error.message)
        ? error.message : "STORAGE_UNAVAILABLE";
      return apiError(reason,"请刷新容量状态后重试",409,requestId(context));
    }
  }
  if (descriptor.mode==="write" && path.startsWith("/api/transfer/uploads") && !path.endsWith("/abort")
      && await protectedStorage(context.env,account?.id)) {
    return apiError("storage_protected","容量超限，暂时仅可导出和删除",403,requestId(context));
  }
  if (method === "GET" && path === "/api/transfer/uploads") {
    return response({ ok: true, uploads: await listUploadSessions(db, account, {
      guest_id: context.trialGuest || url.searchParams.get("guest_id") || guestIdFrom(context),
    }) }, 200, context, { "Cache-Control": "no-store" });
  }
  if (path === "/api/transfer/uploads") {
    const payload = await payloadFor(descriptor.body);
    requireAllowedFields(payload, new Set(["guest_id", "password", "minutes", "max_downloads", "one_time", "file_count", "total_bytes", "access_scope", "idempotency_key"]));
    const upload = await createUploadSession(db, account, context.env, payload);
    return response({ ok: true, upload: { id: upload.id, state: upload.state, expires_at: upload.expires_at,access_scope:upload.access_scope } }, 201, context);
  }
  if (path === "/api/transfer/uploads/files") {
    const payload = await payloadFor(descriptor.body);
    const file = await allocateUploadFile(db, account, context.env, payload);
    return response({ ok: true, file: {
      file_id: file.id,
      relative_path: file.relative_path,
      file_name: file.file_name,
      mime_type: file.mime_type,
      part_size: file.part_size,
      part_count: file.part_count,
      size_bytes: file.size_bytes,
      preview_policy: file.preview_policy,
    } }, 201, context);
  }
  const partMatch = /^\/api\/transfer\/uploads\/([A-Za-z0-9_-]{16,80})\/files\/([A-Za-z0-9_-]{16,80})\/parts\/([0-9]{1,4})$/.exec(path);
  if (partMatch) {
    const part = await uploadPart(db, storage, account, context.request, partMatch[1], partMatch[2], partMatch[3], environment, guestIdFrom(context));
    recordMeteredUsage(db, {
      serviceKey: "r2_ops",
      modelOrOp: "class_a_put",
      callCount: 1,
      bytesTotal: Number(part?.size_bytes || 0),
    }, { waitUntil: context.waitUntil?.bind(context) }).catch(() => {});
    return response({ ok: true, part }, part.uploaded ? 200 : 201, context);
  }
  const stateMatch = /^\/api\/transfer\/uploads\/([A-Za-z0-9_-]{16,80})$/.exec(path);
  if (stateMatch) {
    const state = await uploadSessionState(db, account, { session_id: stateMatch[1], guest_id: guestIdFrom(context) });
    return response({ ok: true, ...state, build: TASK22_BUILD }, 200, context);
  }
  const completeMatch = /^\/api\/transfer\/uploads\/([A-Za-z0-9_-]{16,80})\/complete$/.exec(path);
  if (completeMatch) {
    const payload = await payloadFor(descriptor.body);
    const share = await completeUploadSession(db, storage, account, context.env, { ...payload, session_id: completeMatch[1] });
    recordMeteredUsage(db, {
      serviceKey: "r2_ops",
      modelOrOp: "class_a_complete",
      callCount: Math.max(1, Number(share?.file_count || 1)),
    }, { waitUntil: context.waitUntil?.bind(context) }).catch(() => {});
    return response({ ok: true, share }, 200, context);
  }
  const abortMatch = /^\/api\/transfer\/uploads\/([A-Za-z0-9_-]{16,80})\/abort$/.exec(path);
  if (abortMatch) {
    const payload = await payloadFor(descriptor.body);
    const result = await abortUploadSession(db, storage, account, { ...payload, session_id: abortMatch[1] });
    return response({ ok: true, upload: result }, 200, context);
  }
  if (path === "/api/transfer/shares") {
    return response({ ok: true, shares: await listShares(db, account, { guest_id: guestIdFrom(context) }), build: TASK22_BUILD }, 200, context);
  }
  const authorizeMatch = /^\/api\/transfer\/shares\/([A-Za-z0-9_-]{16,80})\/authorize$/.exec(path);
  if (authorizeMatch) {
    const payload = await payloadFor(descriptor.body);
    requireAllowedFields(payload, new Set(["password", "file_id"]));
    const download = await authorizeShareDownload(db, storage, context.env, { ...payload, id: authorizeMatch[1] }, account, {
      sessionToken: task20TokenFromRequest(context.request),
    });
    if (trialOn(context.env)) download.trial=!!await db.prepare("SELECT 1 FROM task76_receipts WHERE share=? AND acknowledged IS NULL").bind(authorizeMatch[1]).first();
    const headers = { "Cache-Control": "private, no-store" };
    const webToken = account ? explicitWebSessionToken(context.request) : "";
    if (webToken) headers["Set-Cookie"] = webDownloadSessionCookie(context.request, webToken);
    return response({ ok: true, download }, 200, context, headers);
  }
  const downloadMatch = /^\/api\/transfer\/shares\/([A-Za-z0-9_-]{16,80})\/download$/.exec(path);
  if (downloadMatch) {
    const res = await streamFileDownload(context, downloadMatch[1], url.searchParams.get("file") || "", url.searchParams.get("grant") || "");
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
  const revokeMatch = /^\/api\/transfer\/shares\/([A-Za-z0-9_-]{16,80})\/revoke$/.exec(path);
  if (revokeMatch) {
    const payload = await payloadFor(descriptor.body);
    const share = await revokeShare(db, storage, account, { ...payload, id: revokeMatch[1] });
    return response({ ok: true, share }, 200, context);
  }
  const metadataMatch = /^\/api\/transfer\/shares\/([A-Za-z0-9_-]{16,80})$/.exec(path);
  if (metadataMatch) {
    const share = await shareMetadata(db, storage, context.env, {
      id: metadataMatch[1],
      password: context.request.headers.has("X-Aeris-Share-Password")
        ? decodeSharePassword(context.request.headers.get("X-Aeris-Share-Password"))
        : url.searchParams.get("password") || "",
    },account);
    return response({ ok: true, share, build: TASK22_BUILD }, 200, context, { "Cache-Control": "no-store" });
  }
  if (path === "/api/admin/task22/cleanup") {
    const payload = await payloadFor(descriptor.body);
    requireAllowedFields(payload, new Set(["limit", "scan_orphans"]));
    const result = await cleanupExpiredTransfers(db, storage, {
      limit: payload.limit,
      scanOrphans: Boolean(payload.scan_orphans),
      environment,
    });
    return response({ ok: true, cleanup: result }, 200, context);
  }
  throw new Task22Error("文件传输接口不存在", 404, "task22_route_not_found");
}

export async function handleTask22Request(context) {
  const url = new URL(context.request.url);
  const method = context.request.method.toUpperCase();
  const matched = descriptorFor(method, url.pathname);
  if (!matched) return null;
  const { descriptor } = matched;
  const flags = featureFlags(context.env);
  if (descriptor.mode !== "admin" && !featureEnabled(descriptor, flags)) {
    return apiError("task22_transfer_not_enabled", "文件传输 2.0 尚未启用", 503, requestId(context), { retryable: true });
  }
  try {
    if (!sameOriginResult(context.request).allowed) throw new Task22Error('只接受同源请求',403,'cross_origin_rejected');
    if (!await ensureTask22Schema(context.env.WYJ_DB)) {
      throw new Task22Error("文件传输数据结构尚未就绪", 503, "task22_schema_not_ready", true);
    }
    const account = await authenticate(context, descriptor.auth);
    if (account instanceof Response) return account;
    if (descriptor.mode === 'admin') await authorizeFileMaintenance(context,account);
    if ((descriptor.auth==='optional'||url.pathname==='/api/transfer/capabilities') && !account && trialOn(context.env)) {
      const guest=await guestSession(context);
      if (!guest && (url.pathname.includes('/uploads') || url.pathname.endsWith('/revoke') || url.pathname.endsWith('/capabilities') || url.pathname.endsWith('/shares')))
        return apiError('trial_expired','请先打开试玩页',401,requestId(context));
      if(guest) context={...context,trialGuest:guest.transfer};
    }
    if (descriptor.auth === "optional" && !account && !guestIdFrom(context)) {
      return apiError("authentication_required", "请先登录或提供访客设备标识", 401, requestId(context));
    }
    const rate = await routeRateLimit(context, flags, descriptor, {
      scope: `${method}:${url.pathname}`,
      subject: account?.id || `guest:${guestIdFrom(context)}`,
    });
    if (!rate.allowed) {
      return apiError("transfer_rate_limited", "文件传输访问过于频繁，请稍后再试", 429, requestId(context), {
        retryable: true,
        headers: { "Retry-After": String(rate.retryAfter || descriptor.window) },
      });
    }
    return await execute(context, account, descriptor);
  } catch (error) {
    if (error instanceof Task22Error || error instanceof SecureFileError || error?.name === 'Task12Error') {
      return apiError(error.code, error.message, error.status, requestId(context), {
        retryable: error.retryable,
        details: error.details,
      });
    }
    logServerError("task22_transfer_error", error, { requestId: requestId(context), route: matched.routeKey.split(" ")[1] });
    const classification = classifyCloudError(error);
    const message = classification === "quota_exhausted"
      ? "Cloudflare 免费额度暂时不可用，新的文件传输已暂停"
      : "文件传输服务暂时不可用，请稍后重试";
    return apiError(`task22_${classification}`, message, 503, requestId(context), { retryable: true });
  }
}

export const __testing = Object.freeze({
  PATH_PATTERNS,
  ROUTES,
  descriptorFor,
  featureEnabled,
  guestIdFrom,
});
