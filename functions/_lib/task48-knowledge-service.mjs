import { sharedEnabled, sharedSummary } from "./task71-storage.mjs";
import { logServerError } from "./server-log.mjs";
import { hasAccountEntitlement } from "./task13-model.mjs";
import { Task22Error } from "./task22-model.mjs";
import { abortUploadSession } from "./task22-service.mjs";
import { secureFilesV1 } from "./secure-file-service.mjs";
import { SecureFileError } from "./secure-file-policy.mjs";
import { recordMeteredUsage } from "./task32-service.mjs";
import { firstRow, allRows, runSql } from "./d1-statements.mjs";
import {
  buildFtsMatchQuery,
  buildHighlightedParts,
  initPdfRangeCatalogFromStorage,
  parsePdfPageBatchFromStorage,
  parseTxtMdRangeBatchFromStorage,
  parseWordBatchFromStorage,
  resolveKnowledgeDocType,
  TASK48_ALLOWED_DOC_TYPES,
  TASK48_DEFAULT_BATCH_BYTES,
  TASK48_DEFAULT_BATCH_PAGES,
  TASK48_DEFAULT_MAX_CHARS,
  TASK48_DEFAULT_MAX_CHUNKS,
  TASK48_DEFAULT_MAX_FILE_BYTES,
  TASK48_DEFAULT_MAX_PDF_PAGES,
  TASK48_DEFAULT_PARSE_TIMEOUT_MS,
  TASK48_MAX_BINARY_DOC_BYTES,
  TASK48_WORD_PARSE_LIMITS,
  Task48Error,
  tokenizeForFts,
} from "./task48-parser.mjs";
import {
  deleteDocumentVectors,
  embedDocumentChunks,
  getUserAiUsageSummary,
  hasTask48RagSchema,
  knowledgeRagConfig,
  sha256HexText,
  vectorIdForChunk,
} from "./task48-rag-service.mjs";

export const TASK48_TIER_DEFAULTS = Object.freeze({
  free: Object.freeze({
    tier: "free",
    maxTotalBytes: 500 * 1024 * 1024,
    maxDocs: 100,
    maxFileBytes: 50 * 1024 * 1024,
    maxPdfPages: 500,
  }),
  member_full: Object.freeze({
    tier: "member_full",
    maxTotalBytes: 5 * 1024 * 1024 * 1024,
    maxDocs: 1000,
    maxFileBytes: 100 * 1024 * 1024,
    maxPdfPages: 1000,
  }),
  admin: Object.freeze({
    tier: "admin",
    maxTotalBytes: 20 * 1024 * 1024 * 1024,
    maxDocs: 5000,
    maxFileBytes: 200 * 1024 * 1024,
    maxPdfPages: 2000,
  }),
});
const CLEANUP_BATCH_LIMIT = 50;

function nowIso(now = new Date()) {
  return now.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function positiveIntOr(raw, fallback, min = 1, max = Number.MAX_SAFE_INTEGER) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.max(min, Math.min(max, Math.floor(num)));
}

function cleanText(raw, maxLen = 180) {
  return String(raw || "")
    .replace(/[\x00-\x1f\x7f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function cleanId(raw, label = "文档标识") {
  const value = String(raw || "").trim();
  if (!/^[A-Za-z0-9_:-]{8,96}$/.test(value)) {
    throw new Task48Error(`${label}格式无效`, 400, "knowledge_invalid_id");
  }
  return value;
}

export function resolveAccountQuotaTier(account) {
  if (!account) return "free";
  if (Boolean(account.is_super_admin) || ["admin", "super_admin"].includes(String(account.role || "").toLowerCase())) {
    return "admin";
  }
  const hasFullOrLifetime =
    hasAccountEntitlement(account, "all_features_access")
    || account.membership === "lifetime"
    || Boolean(account.membership_summary?.permanent)
    || Boolean(account.membership_summary?.lifetime)
    || (Array.isArray(account.memberships) && account.memberships.some((m) => (
      m?.status === "active"
      && (Boolean(m?.is_lifetime) || ["all_access_monthly", "all_access_lifetime", "legacy_all_monthly", "legacy_all_lifetime"].includes(String(m?.plan_code || "")))
    )));
  return hasFullOrLifetime ? "member_full" : "free";
}

function tierEnvOverrides(env, tier) {
  const prefix = tier === "admin" ? "TASK48_ADMIN" : (tier === "member_full" ? "TASK48_MEMBER" : "TASK48_FREE");
  return {
    maxTotalBytes: env?.[`${prefix}_MAX_BYTES_PER_USER`] ?? env?.TASK48_MAX_BYTES_PER_USER,
    maxDocs: env?.[`${prefix}_MAX_DOCS_PER_USER`] ?? env?.TASK48_MAX_DOCS_PER_USER,
    maxFileBytes: env?.[`${prefix}_MAX_FILE_BYTES`] ?? env?.TASK48_MAX_FILE_BYTES,
    maxPdfPages: env?.[`${prefix}_MAX_PDF_PAGES`] ?? env?.TASK48_MAX_PDF_PAGES,
  };
}

function resolveTierLimitsObject(tier, row = null, env = {}) {
  const base = TASK48_TIER_DEFAULTS[tier] || TASK48_TIER_DEFAULTS.free;
  const ov = tierEnvOverrides(env, tier);
  const nonNegIntOr = (raw, fallback, min, max) => {
    if (raw === undefined || raw === null || raw === "") return fallback;
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) return fallback;
    return Math.max(min, Math.min(max, Math.floor(num)));
  };
  return {
    tier: base.tier,
    maxFileBytes: positiveIntOr(ov.maxFileBytes, positiveIntOr(row?.max_file_bytes, base.maxFileBytes, 1024, 500 * 1024 * 1024), 1024, 500 * 1024 * 1024),
    maxPdfPages: positiveIntOr(ov.maxPdfPages, positiveIntOr(row?.max_pdf_pages, base.maxPdfPages, 1, 10_000), 1, 10_000),
    maxDocs: positiveIntOr(ov.maxDocs, positiveIntOr(row?.max_docs, base.maxDocs, 1, 50_000), 1, 50_000),
    maxTotalBytes: positiveIntOr(ov.maxTotalBytes, positiveIntOr(row?.max_total_bytes, base.maxTotalBytes, 1024, 100 * 1024 * 1024 * 1024), 1024, 100 * 1024 * 1024 * 1024),
    maxChars: nonNegIntOr(env?.TASK48_MAX_CHARS, TASK48_DEFAULT_MAX_CHARS, 0, 100_000_000),
    maxChunks: nonNegIntOr(env?.TASK48_MAX_CHUNKS, TASK48_DEFAULT_MAX_CHUNKS, 0, 500_000),
    parseTimeoutMs: positiveIntOr(env?.TASK48_PARSE_TIMEOUT_MS, TASK48_DEFAULT_PARSE_TIMEOUT_MS, 50, 45_000),
    batchBytes: positiveIntOr(env?.TASK48_PARSE_BATCH_BYTES, TASK48_DEFAULT_BATCH_BYTES, 16_384, 4 * 1024 * 1024),
    batchPages: positiveIntOr(env?.TASK48_PARSE_BATCH_PAGES, TASK48_DEFAULT_BATCH_PAGES, 1, 200),
  };
}

export function knowledgeLimitsForAccount(env, account) {
  return resolveTierLimitsObject(resolveAccountQuotaTier(account), null, env);
}

export async function hasTask48CapacitySchema(db) {
  if (!db) return false;
  try {
    const row = await firstRow(
      db,
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'task48_quota_config'",
    );
    return Boolean(row?.name);
  } catch {
    return false;
  }
}

export async function resolveKnowledgeQuotas(db, env, account) {
  const tier = resolveAccountQuotaTier(account);
  let row = null;
  if (await hasTask48CapacitySchema(db)) {
    row = await firstRow(db, "SELECT * FROM task48_quota_config WHERE tier = ?1", [tier]);
  }
  const limits = resolveTierLimitsObject(tier, row, env);
  if (await sharedEnabled(db)) return { ...limits, maxTotalBytes: Number.MAX_SAFE_INTEGER };
  return limits;
}

export async function getKnowledgeQuotaConfigsAdmin(context, account) {
  if (!account || (!account.is_super_admin && !["admin", "super_admin"].includes(String(account.role || "").toLowerCase()))) {
    throw new Task48Error("仅管理员可查看和修改知识库配额配置", 403, "knowledge_admin_required");
  }
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const rows = (await hasTask48CapacitySchema(db))
    ? await allRows(db, "SELECT * FROM task48_quota_config ORDER BY tier ASC")
    : [];
  const byTier = new Map(rows.map((r) => [r.tier, r]));
  const tiers = ["free", "member_full", "admin"].map((t) => {
    const r = byTier.get(t) || null;
    const eff = resolveTierLimitsObject(t, r, context.env);
    return {
      tier: t,
      max_total_bytes: eff.maxTotalBytes,
      max_docs: eff.maxDocs,
      max_file_bytes: eff.maxFileBytes,
      max_pdf_pages: eff.maxPdfPages,
      updated_at: r?.updated_at || null,
      updated_by: r?.updated_by || "default",
    };
  });
  return { tiers };
}

export async function updateKnowledgeQuotaConfigAdmin(context, account, input = {}) {
  if (!account || (!account.is_super_admin && !["admin", "super_admin"].includes(String(account.role || "").toLowerCase()))) {
    throw new Task48Error("仅管理员可修改知识库配额配置", 403, "knowledge_admin_required");
  }
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  if (!(await hasTask48CapacitySchema(db))) {
    throw new Task48Error("配额配置数据表尚未完成迁移（需要 0065）", 503, "knowledge_capacity_schema_not_ready", true);
  }
  const tier = String(input.tier || "").trim();
  if (!["free", "member_full", "admin"].includes(tier)) {
    throw new Task48Error("配额档位无效（仅支持 free、member_full、admin）", 400, "knowledge_quota_tier_invalid");
  }
  const currentRow = await firstRow(db, "SELECT * FROM task48_quota_config WHERE tier = ?1", [tier]);
  const current = resolveTierLimitsObject(tier, currentRow, {});
  const parseBounded = (raw, fallback, min, max, label) => {
    if (raw === undefined || raw === null) return fallback;
    const num = Number(raw);
    if (!Number.isSafeInteger(num) || num < min || num > max) {
      throw new Task48Error(`${label}超出允许范围（${min} – ${max}）`, 400, "knowledge_quota_value_invalid");
    }
    return num;
  };
  const nextTotalBytes = parseBounded(input.max_total_bytes, current.maxTotalBytes, 1024 * 1024, 100 * 1024 * 1024 * 1024, "总存储容量");
  const nextMaxDocs = parseBounded(input.max_docs, current.maxDocs, 1, 50_000, "最大文档数量");
  const nextFileBytes = parseBounded(input.max_file_bytes, current.maxFileBytes, 1024, 500 * 1024 * 1024, "单文件上限");
  const nextPdfPages = parseBounded(input.max_pdf_pages, current.maxPdfPages, 1, 10_000, "单 PDF 最大页数");
  if (nextFileBytes > nextTotalBytes) {
    throw new Task48Error("单文件大小上限不能超过该档位的总存储容量", 400, "knowledge_quota_value_invalid");
  }
  const now = nowIso();
  await runSql(
    db,
    `INSERT INTO task48_quota_config (
      tier, max_total_bytes, max_docs, max_file_bytes, max_pdf_pages, updated_at, updated_by
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
    ON CONFLICT(tier) DO UPDATE SET
      max_total_bytes = excluded.max_total_bytes,
      max_docs = excluded.max_docs,
      max_file_bytes = excluded.max_file_bytes,
      max_pdf_pages = excluded.max_pdf_pages,
      updated_at = excluded.updated_at,
      updated_by = excluded.updated_by`,
    [tier, nextTotalBytes, nextMaxDocs, nextFileBytes, nextPdfPages, now, String(account.id)],
  );
  return await getKnowledgeQuotaConfigsAdmin(context, account);
}

export async function hasTask48Schema(db) {
  if (!db) return false;
  try {
    const row = await firstRow(db, "SELECT value FROM task48_metadata WHERE key = 'schema_version'");
    return row?.value === "1";
  } catch {
    return false;
  }
}

export async function requireTask48Schema(db) {
  if (!(await hasTask48Schema(db))) {
    throw new Task48Error("个人知识库数据库尚未完成迁移", 503, "knowledge_schema_not_ready", true);
  }
}

function safeJsonObject(raw) {
  if (!raw || typeof raw !== "string") return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function serializeKnowledgeDocument(row) {
  if (!row) return null;
  return {
    id: row.id,
    file_id: row.file_id,
    share_id: row.share_id,
    title: row.title,
    file_name: row.file_name,
    doc_type: row.doc_type,
    mime_type: row.mime_type,
    size_bytes: Number(row.size_bytes || 0),
    sha256_hex: row.sha256_hex || "",
    page_count: Number(row.page_count || 0),
    chunk_count: Number(row.chunk_count || 0),
    char_count: Number(row.char_count || 0),
    status: row.status,
    error_code: row.error_code || "",
    error_message: row.error_message || "",
    attempt_count: Number(row.attempt_count || 0),
    last_job_id: row.last_job_id || "",
    indexed_batches: Number(row.indexed_batches || 0),
    parse_progress: safeJsonObject(row.parse_progress_json),
    vector_status: row.vector_status || "pending",
    embed_model: row.embed_model || "",
    embed_version: row.embed_version || "",
    vector_count: Number(row.vector_count || 0),
    vector_error_code: row.vector_error_code || "",
    vector_error_message: row.vector_error_message || "",
    last_embedded_at: row.last_embedded_at || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    indexed_at: row.indexed_at || null,
  };
}

export function serializeKnowledgeJob(row) {
  if (!row) return null;
  return {
    id: row.id,
    doc_id: row.doc_id,
    action: row.action,
    status: row.status,
    processed_chunks: Number(row.processed_chunks || 0),
    error_code: row.error_code || "",
    error_message: row.error_message || "",
    duration_ms: Number(row.duration_ms || 0),
    started_at: row.started_at,
    finished_at: row.finished_at || null,
  };
}

async function expireStaleUploadReservations(db, userId, now) {
  if (!(await hasTask48CapacitySchema(db))) return;
  await runSql(
    db,
    "UPDATE task48_knowledge_upload_reservations SET status = 'expired', updated_at = ?2 WHERE user_id = ?1 AND status = 'active' AND expires_at <= ?2",
    [userId, now],
  ).catch(() => {});
}

async function getUserQuotaUsage(db, userId) {
  const row = await firstRow(
    db,
    `SELECT
       COUNT(*) AS total_docs,
       COALESCE(SUM(CASE WHEN status = 'indexed' THEN 1 ELSE 0 END), 0) AS indexed_docs,
       COALESCE(SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END), 0) AS failed_docs,
       COALESCE(SUM(CASE WHEN status IN ('uploaded', 'parsing') THEN 1 ELSE 0 END), 0) AS pending_docs,
       COALESCE(SUM(size_bytes), 0) AS used_bytes,
       COALESCE(SUM(chunk_count), 0) AS total_chunks
     FROM task48_knowledge_documents
     WHERE user_id = ?1 AND deleted_at IS NULL`,
    [userId],
  );
  let reservedDocs = 0;
  let reservedBytes = 0;
  if (await hasTask48CapacitySchema(db)) {
    const now = nowIso();
    const resRow = await firstRow(
      db,
      `SELECT COUNT(*) AS cnt, COALESCE(SUM(size_bytes), 0) AS bytes
       FROM task48_knowledge_upload_reservations
       WHERE user_id = ?1 AND status = 'active' AND expires_at > ?2`,
      [userId, now],
    );
    reservedDocs = Number(resRow?.cnt || 0);
    reservedBytes = Number(resRow?.bytes || 0);
  }
  return {
    total_docs: Number(row?.total_docs || 0),
    indexed_docs: Number(row?.indexed_docs || 0),
    failed_docs: Number(row?.failed_docs || 0),
    pending_docs: Number(row?.pending_docs || 0),
    used_bytes: Number(row?.used_bytes || 0),
    reserved_docs: reservedDocs,
    reserved_bytes: reservedBytes,
    total_chunks: Number(row?.total_chunks || 0),
  };
}

async function getActiveDocumentRow(db, userId, docId) {
  return firstRow(
    db,
    "SELECT * FROM task48_knowledge_documents WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL",
    [docId, userId],
  );
}

function mapUploadOrParseError(error) {
  if (error instanceof Task48Error) return error;
  if (error instanceof SecureFileError || error instanceof Task22Error) {
    return new Task48Error(error.message, error.status || 400, error.code || "knowledge_upload_error", Boolean(error.retryable));
  }
  logServerError("task48_unexpected_error", error);
  return new Task48Error("文档解析失败，请稍后重试", 500, "knowledge_parse_failed", true);
}

export async function getKnowledgeOverview(context, account) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const limits = await resolveKnowledgeQuotas(db, context.env, account);
  const usage = await getUserQuotaUsage(db, account.id);
  const cleanupRow = await firstRow(
    db,
    "SELECT COUNT(*) AS count FROM task48_knowledge_cleanup WHERE user_id = ?1 AND status != 'completed'",
    [account.id],
  );
  const docs = await allRows(
    db,
    `SELECT * FROM task48_knowledge_documents
     WHERE user_id = ?1 AND deleted_at IS NULL
     ORDER BY updated_at DESC, created_at DESC
     LIMIT 120`,
    [account.id],
  );
  const recentJobs = await allRows(
    db,
    `SELECT * FROM task48_knowledge_jobs
     WHERE user_id = ?1
     ORDER BY started_at DESC
     LIMIT 30`,
    [account.id],
  );
  const shared = await sharedSummary(db, account.id);
  const remainingDocs = Math.max(0, limits.maxDocs - usage.total_docs);
  const remainingBytes = Math.max(0, limits.maxTotalBytes - usage.used_bytes);
  const overQuota = usage.total_docs > limits.maxDocs || usage.used_bytes > limits.maxTotalBytes;
  return {
    quota: {
      tier: limits.tier,
      max_docs: limits.maxDocs,
      max_total_bytes: limits.maxTotalBytes,
      max_file_bytes: limits.maxFileBytes,
      max_pdf_pages: limits.maxPdfPages,
      parse_timeout_ms: limits.parseTimeoutMs,
      used_docs: usage.total_docs,
      remaining_docs: remainingDocs,
      used_bytes: usage.used_bytes,
      remaining_bytes: remainingBytes,
      reserved_docs: usage.reserved_docs,
      reserved_bytes: usage.reserved_bytes,
      over_quota: overQuota || Boolean(shared?.overBytes),
      ...(shared && { shared, used_bytes: shared.usedBytes, reserved_bytes: shared.reservedBytes,
        max_total_bytes: shared.capacityBytes ?? Number.MAX_SAFE_INTEGER, remaining_bytes: shared.remainingBytes ?? Number.MAX_SAFE_INTEGER }),
      indexed_docs: usage.indexed_docs,
      failed_docs: usage.failed_docs,
      pending_docs: usage.pending_docs,
      total_chunks: usage.total_chunks,
      cleanup_pending: Number(cleanupRow?.count || 0),
    },
    ai: await getUserAiUsageSummary(context, account),
    parse_limits: {
      doc_max_binary_bytes: TASK48_WORD_PARSE_LIMITS.maxBinaryDocBytes,
      docx_max_entries: TASK48_WORD_PARSE_LIMITS.maxDocxEntries,
      docx_max_entry_bytes: TASK48_WORD_PARSE_LIMITS.maxDocxEntryBytes,
      docx_max_total_bytes: TASK48_WORD_PARSE_LIMITS.maxDocxTotalBytes,
      docx_max_compression_ratio: TASK48_WORD_PARSE_LIMITS.maxDocxCompressionRatio,
    },
    documents: docs.map(serializeKnowledgeDocument),
    jobs: recentJobs.map(serializeKnowledgeJob),
  };
}

export async function listKnowledgeDocuments(context, account, { status = "", docType = "", limit = 60, offset = 0 } = {}) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const safeLimit = Math.max(1, Math.min(120, Number(limit || 60)));
  const safeOffset = Math.max(0, Number(offset || 0));
  const clauses = ["user_id = ?1", "deleted_at IS NULL"];
  const params = [account.id];
  if (status && ["uploaded", "parsing", "indexed", "failed"].includes(status)) {
    params.push(status);
    clauses.push(`status = ?${params.length}`);
  }
  if (docType && TASK48_ALLOWED_DOC_TYPES.includes(docType)) {
    params.push(docType);
    clauses.push(`doc_type = ?${params.length}`);
  }
  const where = clauses.join(" AND ");
  const totalRow = await firstRow(db, `SELECT COUNT(*) AS count FROM task48_knowledge_documents WHERE ${where}`, params);
  const rows = await allRows(
    db,
    `SELECT * FROM task48_knowledge_documents WHERE ${where}
     ORDER BY updated_at DESC, created_at DESC
     LIMIT ?${params.length + 1} OFFSET ?${params.length + 2}`,
    [...params, safeLimit, safeOffset],
  );
  return {
    total: Number(totalRow?.count || 0),
    documents: rows.map(serializeKnowledgeDocument),
  };
}

function formatMbLabel(bytes) {
  const mib = Number(bytes || 0) / (1024 * 1024);
  return mib >= 1024 ? `${(mib / 1024).toFixed(mib % 1024 === 0 ? 0 : 1)} GiB` : `${Math.round(mib)} MiB`;
}

export async function initKnowledgeUpload(context, account, input = {}) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const now = nowIso();
  await expireStaleUploadReservations(db, account.id, now);
  const limits = await resolveKnowledgeQuotas(db, context.env, account);
  const fileName = String(input.file_name || "").trim();
  if (!fileName || fileName.length > 180) {
    throw new Task48Error("文件名不能为空且不能超过 180 个字符", 400, "knowledge_filename_invalid");
  }
  const resolved = resolveKnowledgeDocType(fileName, input.mime_type || "");
  const sizeBytes = Number(input.size_bytes || 0);
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 1) {
    throw new Task48Error("文件不能为空（必须至少 1 字节）", 422, "knowledge_file_empty");
  }
  if (resolved.docType === "doc" && sizeBytes > TASK48_MAX_BINARY_DOC_BYTES) {
    throw new Task48Error(
      `旧版二进制 .doc 受边缘解析内存限制，单文件上限为 ${formatMbLabel(TASK48_MAX_BINARY_DOC_BYTES)}；请在上传前另存为 .docx 或 .pdf（仍享当前套餐 ${formatMbLabel(limits.maxFileBytes)} 单文件额度）`,
      413,
      "knowledge_doc_too_large_for_binary",
    );
  }
  if (sizeBytes > limits.maxFileBytes) {
    throw new Task48Error(
      `单文件大小超出限制（最大 ${formatMbLabel(limits.maxFileBytes)}）`,
      413,
      "knowledge_file_too_large",
    );
  }

  const usage = await getUserQuotaUsage(db, account.id);
  const effectiveDocs = usage.total_docs + usage.reserved_docs;
  const effectiveBytes = usage.used_bytes + usage.reserved_bytes;
  if (usage.total_docs > limits.maxDocs || usage.used_bytes > limits.maxTotalBytes) {
    throw new Task48Error(
      `当前已存资料（${usage.total_docs} 份 / ${formatMbLabel(usage.used_bytes)}）超出当前权益配额上限（${limits.maxDocs} 份 / ${formatMbLabel(limits.maxTotalBytes)}）。已有资料可继续阅读、下载与删除，清理至配额以内或恢复会员后可继续上传。`,
      403,
      "knowledge_quota_exceeded_downgraded",
      false,
      { over_quota: true, tier: limits.tier, used_docs: usage.total_docs, max_docs: limits.maxDocs, used_bytes: usage.used_bytes, max_total_bytes: limits.maxTotalBytes },
    );
  }
  if (effectiveDocs >= limits.maxDocs) {
    throw new Task48Error(
      `资料库文档数量已达上限（${effectiveDocs} / ${limits.maxDocs}），请删除旧资料或取消未完成上传后重试`,
      403,
      "knowledge_doc_quota_exceeded",
    );
  }
  if (effectiveBytes + sizeBytes > limits.maxTotalBytes) {
    throw new Task48Error(
      `个人知识库存储配额不足（已用 ${formatMbLabel(effectiveBytes)} / 上限 ${formatMbLabel(limits.maxTotalBytes)}），请删除部分资料后重试`,
      403,
      "knowledge_storage_quota_exceeded",
    );
  }

  const upload = await secureFilesV1.initializeAttachment(
    context,
    account,
    {
      file_name: fileName.slice(0, 140),
      mime_type: resolved.mimeType,
      size_bytes: sizeBytes,
      minutes: 10080,
      max_downloads: 100,
      ...(input.idempotency_key ? { idempotency_key: String(input.idempotency_key) } : {}),
    },
    { internalQuotaBypass: true },
  );

  if (await hasTask48CapacitySchema(db)) {
    const existingRes = await firstRow(
      db,
      "SELECT session_id, status FROM task48_knowledge_upload_reservations WHERE session_id = ?1 AND user_id = ?2",
      [upload.session_id, account.id],
    );
    if (!existingRes) {
      const reserveRes = await db.prepare(
        `INSERT INTO task48_knowledge_upload_reservations (
          session_id, user_id, file_id, size_bytes, status, expires_at, created_at, updated_at
        ) SELECT ?1, ?2, ?3, ?4, 'active', ?5, ?6, ?6
        WHERE (
          (SELECT COUNT(*) FROM task48_knowledge_documents WHERE user_id = ?2 AND deleted_at IS NULL)
          + (SELECT COUNT(*) FROM task48_knowledge_upload_reservations WHERE user_id = ?2 AND status = 'active' AND expires_at > ?6)
          + 1
        ) <= ?7
        AND (
          COALESCE((SELECT SUM(size_bytes) FROM task48_knowledge_documents WHERE user_id = ?2 AND deleted_at IS NULL), 0)
          + COALESCE((SELECT SUM(size_bytes) FROM task48_knowledge_upload_reservations WHERE user_id = ?2 AND status = 'active' AND expires_at > ?6), 0)
          + ?4
        ) <= ?8`,
      ).bind(
        upload.session_id,
        account.id,
        upload.file_id,
        sizeBytes,
        String(upload.expires_at || nowIso(new Date(Date.now() + 86_400_000))),
        now,
        limits.maxDocs,
        limits.maxTotalBytes,
      ).run();
      if (Number(reserveRes?.meta?.changes || 0) === 0) {
        await abortUploadSession(db, context.env.WYJ_STORAGE, account, { session_id: upload.session_id }).catch(() => {});
        const latestUsage = await getUserQuotaUsage(db, account.id);
        const code = (latestUsage.total_docs + latestUsage.reserved_docs) >= limits.maxDocs
          ? "knowledge_doc_quota_exceeded"
          : "knowledge_storage_quota_exceeded";
        throw new Task48Error("并发上传后个人知识库配额已满，已自动取消本次超出配额的上传申请", 403, code);
      }
    }
  }

  const shared = await sharedSummary(db, account.id);
  return {
    upload,
    doc_type: resolved.docType,
    limits: {
      tier: limits.tier,
      max_file_bytes: limits.maxFileBytes,
      max_pdf_pages: limits.maxPdfPages,
      max_docs: limits.maxDocs,
      max_total_bytes: shared ? shared.capacityBytes : limits.maxTotalBytes,
    },
  };
}

export async function abortKnowledgeUpload(context, account, sessionIdRaw) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const sessionId = cleanId(sessionIdRaw, "上传会话标识");
  if (await hasTask48CapacitySchema(db)) {
    await runSql(
      db,
      "UPDATE task48_knowledge_upload_reservations SET status = 'aborted', updated_at = ?3 WHERE session_id = ?1 AND user_id = ?2 AND status = 'active'",
      [sessionId, account.id, nowIso()],
    );
  }
  await abortUploadSession(db, context.env.WYJ_STORAGE, account, { session_id: sessionId }).catch(() => {});
  return { aborted: true, session_id: sessionId };
}

export async function completeAndCreateKnowledgeDocument(context, account, input = {}) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const now = nowIso();
  await expireStaleUploadReservations(db, account.id, now);
  const limits = await resolveKnowledgeQuotas(db, context.env, account);
  const sessionId = cleanId(input.session_id || input.file_id, "上传会话标识");
  const fileId = cleanId(input.file_id || input.session_id, "文件标识");

  const existing = await firstRow(
    db,
    "SELECT * FROM task48_knowledge_documents WHERE user_id = ?1 AND file_id = ?2 AND deleted_at IS NULL",
    [account.id, fileId],
  );
  if (existing) {
    return {
      created: false,
      document: serializeKnowledgeDocument(existing),
      job: null,
    };
  }

  const completed = await secureFilesV1.complete(context, account, {
    session_id: sessionId,
    file_id: fileId,
  });
  const completedFile = Array.isArray(completed?.files)
    ? (completed.files.find((f) => f.id === fileId) || completed.files[0])
    : null;
  if (!completedFile) {
    throw new Task48Error("上传已完成但未找到对应文件元数据", 500, "knowledge_upload_missing_file", true);
  }

  const shareId = String(completedFile.share_id || completed.id || sessionId);
  const sizeBytes = Number(completedFile.size_bytes || 0);
  const resolved = resolveKnowledgeDocType(completedFile.file_name, completedFile.mime_type);

  if (sizeBytes < 1 || sizeBytes > limits.maxFileBytes) {
    if (await hasTask48CapacitySchema(db)) {
      await runSql(db, "UPDATE task48_knowledge_upload_reservations SET status = 'aborted', updated_at = ?3 WHERE session_id = ?1 AND user_id = ?2", [sessionId, account.id, now]).catch(() => {});
    }
    await secureFilesV1.revoke(context, account, { source: "transfer", file_id: fileId }).catch(() => {});
    throw new Task48Error(
      `单文件大小超出限制（最大 ${formatMbLabel(limits.maxFileBytes)}）`,
      413,
      "knowledge_file_too_large",
    );
  }

  const usage = await getUserQuotaUsage(db, account.id);
  if (usage.total_docs >= limits.maxDocs || usage.used_bytes + sizeBytes > limits.maxTotalBytes) {
    if (await hasTask48CapacitySchema(db)) {
      await runSql(db, "UPDATE task48_knowledge_upload_reservations SET status = 'aborted', updated_at = ?3 WHERE session_id = ?1 AND user_id = ?2", [sessionId, account.id, now]).catch(() => {});
    }
    await secureFilesV1.revoke(context, account, { source: "transfer", file_id: fileId }).catch(() => {});
    const isDowngraded = usage.total_docs > limits.maxDocs || usage.used_bytes > limits.maxTotalBytes;
    throw new Task48Error(
      isDowngraded
        ? "当前账户权益已变更且已存资料超出配额上限，新文件不可提交；已有资料均已保留。"
        : "个人知识库配额已满，请删除旧资料后重试",
      403,
      isDowngraded ? "knowledge_quota_exceeded_downgraded" : (usage.total_docs >= limits.maxDocs ? "knowledge_doc_quota_exceeded" : "knowledge_storage_quota_exceeded"),
    );
  }

  // Keep active knowledge base source downloads available beyond Task 22's 7-day transfer sweep
  // while binding lifetime to Task 48 deletion + Task 30 cleanup.
  await runSql(
    db,
    "UPDATE task22_shares SET expires_at = '2099-12-31T23:59:59Z', updated_at = ?3 WHERE id = ?1 AND owner_kind = 'user' AND owner_ref = ?2 AND state != 'revoked'",
    [shareId, account.id, nowIso()],
  );

  await recordMeteredUsage(db, {
    serviceKey: "r2_ops",
    modelOrOp: "class_a_put",
    callCount: 1,
    bytesTotal: sizeBytes,
  }, { waitUntil: context.waitUntil?.bind(context) }).catch(() => {});

  const createTime = nowIso();
  const docId = `kbdoc_${crypto.randomUUID().replace(/-/g, "")}`;
  const rawTitle = cleanText(input.title, 140)
    || cleanText(String(completedFile.file_name || "").replace(/\.[a-z0-9]{1,16}$/i, ""), 140)
    || cleanText(completedFile.file_name, 140);

  const commitStatements = [
    db.prepare(
      `INSERT INTO task48_knowledge_documents (
        id, user_id, file_id, share_id, title, file_name, doc_type, mime_type,
        size_bytes, sha256_hex, status, created_at, updated_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 'uploaded', ?11, ?11)`,
    ).bind(
      docId,
      account.id,
      fileId,
      shareId,
      rawTitle,
      cleanText(completedFile.file_name, 180),
      resolved.docType,
      resolved.mimeType,
      sizeBytes,
      String(completedFile.sha256_hex || ""),
      createTime,
    ),
  ];
  if (await hasTask48CapacitySchema(db)) {
    commitStatements.push(
      db.prepare(
        "UPDATE task48_knowledge_upload_reservations SET status = 'completed', updated_at = ?3 WHERE session_id = ?1 AND user_id = ?2 AND status = 'active'",
      ).bind(sessionId, account.id, createTime),
    );
  }
  await db.batch(commitStatements);

  if (input.auto_index === false) {
    const row = await getActiveDocumentRow(db, account.id, docId);
    return {
      created: true,
      document: serializeKnowledgeDocument(row),
      job: null,
      has_more: false,
    };
  }

  try {
    const indexed = await indexKnowledgeDocument(context, account, docId, { action: "index" });
    return {
      created: true,
      document: indexed.document,
      job: indexed.job,
      has_more: Boolean(indexed.has_more),
      progress: indexed.progress || null,
    };
  } catch (error) {
    const row = await getActiveDocumentRow(db, account.id, docId);
    const jobRow = row?.last_job_id
      ? await firstRow(db, "SELECT * FROM task48_knowledge_jobs WHERE id = ?1 AND user_id = ?2", [row.last_job_id, account.id])
      : null;
    if (row) {
      return {
        created: true,
        document: serializeKnowledgeDocument(row),
        job: serializeKnowledgeJob(jobRow),
        has_more: false,
        parse_error: {
          code: error.code || "knowledge_parse_failed",
          message: error.message,
          retryable: Boolean(error.retryable),
        },
      };
    }
    throw error;
  }
}

async function insertParsedChunksBatch(db, account, existing, batchChunks, startChunkIndex, titleTokens, ragSchemaReady, timestamp) {
  const docId = existing.id;
  // Pack multiple rows per SQL INSERT while respecting D1's 100-bound-parameter ceiling.
  const CHUNK_PACK = ragSchemaReady ? 7 : 8; // 7*13=91 or 8*11=88 params
  const FTS_PACK = 16; // 16*5=80 params
  const prepped = [];
  for (let i = 0; i < batchChunks.length; i += 1) {
    const chunk = batchChunks[i];
    const chunkIndex = startChunkIndex + i;
    const chunkId = `${docId}_c${String(chunkIndex).padStart(4, "0")}`;
    const contentText = String(chunk.contentText || "");
    const contentTokens = tokenizeForFts(contentText);
    const hash = ragSchemaReady ? await sha256HexText(contentText) : "";
    prepped.push({ chunk, chunkIndex, chunkId, contentText, contentTokens, hash });
  }

  const stmts = [];
  for (let off = 0; off < prepped.length; off += CHUNK_PACK) {
    const group = prepped.slice(off, off + CHUNK_PACK);
    const params = [];
    const valuesSql = [];
    if (ragSchemaReady) {
      for (const item of group) {
        const base = params.length;
        valuesSql.push(`(?${base + 1}, ?${base + 2}, ?${base + 3}, ?${base + 4}, ?${base + 5}, ?${base + 6}, ?${base + 7}, ?${base + 8}, ?${base + 9}, ?${base + 10}, ?${base + 11}, ?${base + 12}, 'pending', ?${base + 13})`);
        params.push(
          item.chunkId,
          docId,
          account.id,
          item.chunkIndex,
          Number(item.chunk.pageNumber || 1),
          Number(item.chunk.paragraphIndex || 1),
          String(item.chunk.sectionTitle || "").slice(0, 120),
          Number(item.chunk.lineStart || 1),
          Number(item.chunk.lineEnd || 1),
          item.contentText,
          vectorIdForChunk(docId, item.chunkIndex),
          item.hash,
          timestamp,
        );
      }
      stmts.push(
        db.prepare(
          `INSERT INTO task48_knowledge_chunks (
            id, doc_id, user_id, chunk_index, page_number, paragraph_index,
            section_title, line_start, line_end, content_text,
            vector_id, text_sha256, vector_status, created_at
          ) VALUES ${valuesSql.join(", ")}`,
        ).bind(...params),
      );
    } else {
      for (const item of group) {
        const base = params.length;
        valuesSql.push(`(?${base + 1}, ?${base + 2}, ?${base + 3}, ?${base + 4}, ?${base + 5}, ?${base + 6}, ?${base + 7}, ?${base + 8}, ?${base + 9}, ?${base + 10}, ?${base + 11})`);
        params.push(
          item.chunkId,
          docId,
          account.id,
          item.chunkIndex,
          Number(item.chunk.pageNumber || 1),
          Number(item.chunk.paragraphIndex || 1),
          String(item.chunk.sectionTitle || "").slice(0, 120),
          Number(item.chunk.lineStart || 1),
          Number(item.chunk.lineEnd || 1),
          item.contentText,
          timestamp,
        );
      }
      stmts.push(
        db.prepare(
          `INSERT INTO task48_knowledge_chunks (
            id, doc_id, user_id, chunk_index, page_number, paragraph_index,
            section_title, line_start, line_end, content_text, created_at
          ) VALUES ${valuesSql.join(", ")}`,
        ).bind(...params),
      );
    }
  }
  for (let off = 0; off < prepped.length; off += FTS_PACK) {
    const group = prepped.slice(off, off + FTS_PACK);
    const params = [];
    const valuesSql = [];
    for (const item of group) {
      const base = params.length;
      valuesSql.push(`(?${base + 1}, ?${base + 2}, ?${base + 3}, ?${base + 4}, ?${base + 5})`);
      params.push(item.chunkId, docId, account.id, item.chunkIndex === 0 ? titleTokens : "", item.contentTokens);
    }
    stmts.push(
      db.prepare(
        `INSERT INTO task48_knowledge_fts (
          chunk_id, doc_id, user_id, title_tokens, content_tokens
        ) VALUES ${valuesSql.join(", ")}`,
      ).bind(...params),
    );
  }
  const DB_BATCH_SIZE = 24;
  for (let off = 0; off < stmts.length; off += DB_BATCH_SIZE) {
    await db.batch(stmts.slice(off, off + DB_BATCH_SIZE));
  }
}

async function resolveDocumentStorageObject(db, storage, account, existing) {
  const fileRow = await firstRow(
    db,
    `SELECT f.file_id, f.object_key, f.size_bytes
     FROM task22_share_files f
     JOIN task22_shares s ON s.id = f.share_id
     WHERE f.file_id = ?1 AND s.owner_kind = 'user' AND s.owner_ref = ?2 AND s.state != 'revoked'`,
    [existing.file_id, account.id],
  );
  if (!fileRow?.object_key) {
    throw new Task48Error("私有存储中的原始文件已不可访问，请删除后重新上传", 404, "knowledge_source_missing", false);
  }
  const head = await storage?.head?.(fileRow.object_key);
  if (!head) {
    const probe = await storage?.get?.(fileRow.object_key, { range: { offset: 0, length: 1 } });
    if (!probe) {
      throw new Task48Error("私有存储中的原始文件已丢失，请删除后重新上传", 404, "knowledge_source_missing", false);
    }
  }
  const fileSize = Number(head?.size ?? fileRow.size_bytes ?? existing.size_bytes ?? 0);
  return { objectKey: fileRow.object_key, fileSize };
}

async function runKnowledgeBatchExecution(context, account, existing, jobId, cleanAction, cursor, startedAtMs) {
  const db = context.env.WYJ_DB;
  const storage = context.env.WYJ_STORAGE;
  const docId = existing.id;
  const limits = await resolveKnowledgeQuotas(db, context.env, account);
  const ragCfg = knowledgeRagConfig(context.env, account);
  const ragSchemaReady = await hasTask48RagSchema(db);
  const capacitySchemaReady = await hasTask48CapacitySchema(db);
  const deadline = Date.now() + limits.parseTimeoutMs;

  const { objectKey, fileSize } = await resolveDocumentStorageObject(db, storage, account, existing);
  if (fileSize > limits.maxFileBytes) {
    throw new Task48Error(
      `单文件大小超出限制（最大 ${formatMbLabel(limits.maxFileBytes)}）`,
      413,
      "knowledge_file_too_large",
      false,
    );
  }

  let activeCursor = cursor;
  let batchResult;
  if (existing.doc_type === "pdf") {
    if (!activeCursor || activeCursor.mode !== "pdf_range") {
      const catalog = await initPdfRangeCatalogFromStorage(storage, objectKey, fileSize, {
        maxPdfPages: limits.maxPdfPages,
        deadline,
      });
      activeCursor = {
        ...catalog,
        staleVectorIds: Array.isArray(cursor?.staleVectorIds) ? cursor.staleVectorIds : [],
        batchNumber: Number(cursor?.batchNumber || 0),
      };
    }
    batchResult = await parsePdfPageBatchFromStorage(storage, objectKey, activeCursor, {
      batchPages: limits.batchPages,
      chunkSize: ragCfg.chunkSize,
      chunkOverlap: ragCfg.chunkOverlap,
      maxChars: limits.maxChars,
      maxChunks: limits.maxChunks,
      deadline,
    });
  } else if (existing.doc_type === "txt" || existing.doc_type === "md") {
    batchResult = await parseTxtMdRangeBatchFromStorage(storage, objectKey, fileSize, existing.doc_type, activeCursor, {
      batchBytes: limits.batchBytes,
      chunkSize: ragCfg.chunkSize,
      chunkOverlap: ragCfg.chunkOverlap,
      maxChars: limits.maxChars,
      maxChunks: limits.maxChunks,
      deadline,
    });
  } else if (existing.doc_type === "docx" || existing.doc_type === "doc") {
    batchResult = await parseWordBatchFromStorage(storage, objectKey, fileSize, existing.doc_type, activeCursor, {
      chunkSize: ragCfg.chunkSize,
      chunkOverlap: ragCfg.chunkOverlap,
      maxChars: limits.maxChars,
      maxChunks: limits.maxChunks,
      deadline,
    });
  } else {
    throw new Task48Error("不支持的文档类型", 400, "knowledge_unsupported_format");
  }

  await recordMeteredUsage(db, {
    serviceKey: "r2_ops",
    modelOrOp: "class_b_get",
    callCount: 1,
    bytesTotal: existing.doc_type === "pdf"
      ? Math.min(fileSize, limits.batchPages * 16_384)
      : Math.min(fileSize, limits.batchBytes),
  }, { waitUntil: context.waitUntil?.bind(context) }).catch(() => {});

  const latestBeforeWrite = await getActiveDocumentRow(db, account.id, docId);
  if (!latestBeforeWrite) {
    throw new Task48Error("文档在解析期间已被删除", 404, "knowledge_document_not_found", false);
  }

  const prevChunksCount = Number(cursor?.writtenChunks || 0);
  const titleTokens = tokenizeForFts(`${existing.title} ${existing.file_name}`);
  const stepTime = nowIso();
  if (batchResult.chunks.length > 0) {
    await insertParsedChunksBatch(db, account, existing, batchResult.chunks, prevChunksCount, titleTokens, ragSchemaReady, stepTime);
  }

  const totalWrittenChunks = prevChunksCount + batchResult.chunks.length;
  const batchNumber = Number(cursor?.batchNumber || 0) + 1;
  const isPaged = existing.doc_type === "pdf" || existing.doc_type === "docx" || existing.doc_type === "doc";
  const totalPages = isPaged ? Number(batchResult.totalPages || activeCursor?.pageObjNums?.length || 1) : 1;
  const processedPages = isPaged ? Number(batchResult.processedPages || 1) : 1;
  const totalCharsSoFar = Number(batchResult.nextCursor?.totalChars || 0);
  const processedBytes = existing.doc_type === "pdf" ? fileSize : Number(batchResult.processedBytes || 0);

  const postWriteDoc = await getActiveDocumentRow(db, account.id, docId);
  if (!postWriteDoc) {
    await db.batch([
      db.prepare("DELETE FROM task48_knowledge_fts WHERE doc_id = ?1 AND user_id = ?2").bind(docId, account.id),
      db.prepare("DELETE FROM task48_knowledge_chunks WHERE doc_id = ?1 AND user_id = ?2").bind(docId, account.id),
    ]);
    throw new Task48Error("文档在解析期间已被删除", 404, "knowledge_document_not_found", false);
  }

  const nextCursorPayload = {
    ...batchResult.nextCursor,
    staleVectorIds: Array.isArray(cursor?.staleVectorIds) ? cursor.staleVectorIds : [],
    writtenChunks: totalWrittenChunks,
    batchNumber,
  };
  const progressPayload = {
    stage: batchResult.done ? "completed" : "parsing",
    processed_pages: processedPages,
    total_pages: totalPages,
    processed_bytes: processedBytes,
    total_bytes: fileSize,
    chunks_indexed: totalWrittenChunks,
    batch_number: batchNumber,
    percent: existing.doc_type === "pdf"
      ? Math.min(100, Math.round((processedPages / Math.max(1, totalPages)) * 100))
      : Math.min(100, Math.round((processedBytes / Math.max(1, fileSize)) * 100)),
  };

  let vectorIndex = null;
  // Web clips are private full-text documents. Never dispatch automatic embeddings.
  if (ragSchemaReady && batchResult.chunks.length > 0 && !/^aeris-clip-[a-f0-9-]{36}\.(txt|docx)$/i.test(existing.file_name)) {
    try {
      vectorIndex = await embedDocumentChunks(context, account, docId, {
        forceRebuild: cleanAction === "rebuild",
        chunkIndexFrom: prevChunksCount,
        chunkIndexTo: totalWrittenChunks,
        allowQuotaDeferral: true,
        finalizeDocument: batchResult.done,
      });
    } catch (vecErr) {
      if (vecErr?.code === "knowledge_document_not_found") throw vecErr;
      vectorIndex = {
        skipped: false,
        failed: true,
        error_code: vecErr?.code || "knowledge_vector_embed_failed",
        error_message: cleanText(vecErr?.message || "向量索引失败", 240),
      };
    }
  } else if (ragSchemaReady && batchResult.done && totalWrittenChunks === 0) {
    vectorIndex = { skipped: true, reason: "no_chunks", embedded_chunks: 0, total_chunks: 0 };
  }

  const finishedAt = nowIso();
  const durationMs = Math.max(0, Date.now() - startedAtMs);

  if (batchResult.done) {
    const staleIds = (nextCursorPayload.staleVectorIds || []).filter((id) => {
      const m = /:(\d+)$/.exec(id);
      return m ? Number.parseInt(m[1], 10) >= totalWrittenChunks : false;
    });
    if (staleIds.length && context.env?.KNOWLEDGE_VECTORIZE?.deleteByIds) {
      for (let off = 0; off < staleIds.length; off += 100) {
        await context.env.KNOWLEDGE_VECTORIZE.deleteByIds(staleIds.slice(off, off + 100)).catch(() => {});
      }
    }
    const finalDocStmt = capacitySchemaReady
      ? db.prepare(
          `UPDATE task48_knowledge_documents
           SET status = 'indexed', error_code = '', error_message = '',
               page_count = ?3, chunk_count = ?4, char_count = ?5,
               parse_progress_json = ?6, indexed_batches = ?7,
               last_job_id = ?8, indexed_at = ?9, updated_at = ?9
           WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL`,
        ).bind(docId, account.id, totalPages, totalWrittenChunks, totalCharsSoFar, JSON.stringify(progressPayload), batchNumber, jobId, finishedAt)
      : db.prepare(
          `UPDATE task48_knowledge_documents
           SET status = 'indexed', error_code = '', error_message = '',
               page_count = ?3, chunk_count = ?4, char_count = ?5,
               last_job_id = ?6, indexed_at = ?7, updated_at = ?7
           WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL`,
        ).bind(docId, account.id, totalPages, totalWrittenChunks, totalCharsSoFar, jobId, finishedAt);
    const finalJobStmt = capacitySchemaReady
      ? db.prepare(
          `UPDATE task48_knowledge_jobs
           SET status = 'succeeded', error_code = '', error_message = '',
               cursor_json = '{}', processed_chunks = ?2, duration_ms = ?3, finished_at = ?4
           WHERE id = ?1`,
        ).bind(jobId, totalWrittenChunks, durationMs, finishedAt)
      : db.prepare(
          `UPDATE task48_knowledge_jobs
           SET status = 'succeeded', error_code = '', error_message = '', duration_ms = ?2, finished_at = ?3
           WHERE id = ?1`,
        ).bind(jobId, durationMs, finishedAt);
    await db.batch([finalDocStmt, finalJobStmt]);
  } else {
    if (!capacitySchemaReady) {
      throw new Task48Error("大型文档分批索引需要完成数据库迁移（0065）", 503, "knowledge_capacity_schema_not_ready", true);
    }
    await db.batch([
      db.prepare(
        `UPDATE task48_knowledge_documents
         SET status = 'parsing', page_count = ?3, chunk_count = ?4, char_count = ?5,
             parse_progress_json = ?6, indexed_batches = ?7, updated_at = ?8
         WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL`,
      ).bind(docId, account.id, totalPages, totalWrittenChunks, totalCharsSoFar, JSON.stringify(progressPayload), batchNumber, finishedAt),
      db.prepare(
        `UPDATE task48_knowledge_jobs
         SET cursor_json = ?2, processed_chunks = ?3, duration_ms = ?4
         WHERE id = ?1`,
      ).bind(jobId, JSON.stringify(nextCursorPayload), totalWrittenChunks, durationMs),
    ]);
  }

  const updatedDoc = await getActiveDocumentRow(db, account.id, docId);
  const updatedJob = await firstRow(db, "SELECT * FROM task48_knowledge_jobs WHERE id = ?1", [jobId]);
  return {
    document: serializeKnowledgeDocument(updatedDoc),
    job: serializeKnowledgeJob(updatedJob),
    vector_index: vectorIndex,
    has_more: !batchResult.done,
    progress: progressPayload,
  };
}

async function failKnowledgeJob(db, accountId, docId, jobId, startedAtMs, rawError, capacitySchemaReady) {
  const err = mapUploadOrParseError(rawError);
  const finishedAt = nowIso();
  const durationMs = Math.max(0, Date.now() - startedAtMs);
  const docStmt = capacitySchemaReady
    ? db.prepare(
        `UPDATE task48_knowledge_documents
         SET status = 'failed', error_code = ?3, error_message = ?4,
             page_count = 0, chunk_count = 0, char_count = 0,
             parse_progress_json = '{}', indexed_batches = 0,
             last_job_id = ?5, updated_at = ?6
         WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL`,
      ).bind(docId, accountId, err.code, cleanText(err.message, 320), jobId, finishedAt)
    : db.prepare(
        `UPDATE task48_knowledge_documents
         SET status = 'failed', error_code = ?3, error_message = ?4,
             page_count = 0, chunk_count = 0, char_count = 0,
             last_job_id = ?5, updated_at = ?6
         WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL`,
      ).bind(docId, accountId, err.code, cleanText(err.message, 320), jobId, finishedAt);
  await db.batch([
    db.prepare("DELETE FROM task48_knowledge_fts WHERE doc_id = ?1 AND user_id = ?2").bind(docId, accountId),
    db.prepare("DELETE FROM task48_knowledge_chunks WHERE doc_id = ?1 AND user_id = ?2").bind(docId, accountId),
    docStmt,
    db.prepare(
      `UPDATE task48_knowledge_jobs
       SET status = 'failed', error_code = ?2, error_message = ?3, duration_ms = ?4, finished_at = ?5
       WHERE id = ?1`,
    ).bind(jobId, err.code, cleanText(err.message, 320), durationMs, finishedAt),
  ]);
  const failedDoc = await getActiveDocumentRow(db, accountId, docId);
  const failedJob = await firstRow(db, "SELECT * FROM task48_knowledge_jobs WHERE id = ?1", [jobId]);
  err.details = {
    document: serializeKnowledgeDocument(failedDoc),
    job: serializeKnowledgeJob(failedJob),
  };
  throw err;
}

export async function indexKnowledgeDocument(context, account, docIdRaw, { action = "index" } = {}) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const docId = cleanId(docIdRaw, "文档标识");
  const cleanAction = ["index", "retry", "rebuild"].includes(action) ? action : "index";

  const existing = await getActiveDocumentRow(db, account.id, docId);
  if (!existing) {
    throw new Task48Error("文档不存在或已删除", 404, "knowledge_document_not_found");
  }

  const startedAtMs = Date.now();
  const startedAt = nowIso(new Date(startedAtMs));
  const claim = await runSql(
    db,
    `UPDATE task48_knowledge_documents
     SET status = 'parsing', attempt_count = attempt_count + 1, updated_at = ?3
     WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL AND status != 'parsing'`,
    [docId, account.id, startedAt],
  );
  if (Number(claim?.meta?.changes || 0) === 0) {
    throw new Task48Error("该文档正在解析建立索引中，请勿重复提交", 409, "knowledge_index_in_progress", true);
  }

  const jobId = `kbjob_${crypto.randomUUID().replace(/-/g, "")}`;
  await runSql(
    db,
    `INSERT INTO task48_knowledge_jobs (
      id, doc_id, user_id, action, status, started_at
    ) VALUES (?1, ?2, ?3, ?4, 'running', ?5)`,
    [jobId, docId, account.id, cleanAction, startedAt],
  );
  await runSql(
    db,
    "UPDATE task48_knowledge_documents SET last_job_id = ?3 WHERE id = ?1 AND user_id = ?2",
    [docId, account.id, jobId],
  );

  const capacitySchemaReady = await hasTask48CapacitySchema(db);
  try {
    const ragSchemaReady = await hasTask48RagSchema(db);
    const priorVectorIds = [];
    if (ragSchemaReady) {
      const oldChunkRows = await allRows(
        db,
        "SELECT chunk_index, vector_id FROM task48_knowledge_chunks WHERE doc_id = ?1 AND user_id = ?2",
        [docId, account.id],
      );
      for (const r of oldChunkRows) {
        priorVectorIds.push(r.vector_id || vectorIdForChunk(docId, r.chunk_index));
      }
      const maxOldVec = Math.max(Number(existing.vector_count || 0), Number(existing.chunk_count || 0));
      for (let i = 0; i < maxOldVec; i += 1) {
        priorVectorIds.push(vectorIdForChunk(docId, i));
      }
    }

    // Clear existing chunks/FTS rows first so retry/rebuild never duplicates entries.
    await db.batch([
      db.prepare("DELETE FROM task48_knowledge_fts WHERE doc_id = ?1 AND user_id = ?2").bind(docId, account.id),
      db.prepare("DELETE FROM task48_knowledge_chunks WHERE doc_id = ?1 AND user_id = ?2").bind(docId, account.id),
    ]);

    return await runKnowledgeBatchExecution(
      context,
      account,
      existing,
      jobId,
      cleanAction,
      { staleVectorIds: [...new Set(priorVectorIds)], writtenChunks: 0, batchNumber: 0 },
      startedAtMs,
    );
  } catch (rawError) {
    await failKnowledgeJob(db, account.id, docId, jobId, startedAtMs, rawError, capacitySchemaReady);
  }
}

export async function stepKnowledgeIndexJob(context, account, docIdRaw) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const docId = cleanId(docIdRaw, "文档标识");
  const existing = await getActiveDocumentRow(db, account.id, docId);
  if (!existing) {
    throw new Task48Error("文档不存在或已删除", 404, "knowledge_document_not_found");
  }
  if (existing.status === "indexed") {
    return {
      document: serializeKnowledgeDocument(existing),
      job: existing.last_job_id
        ? serializeKnowledgeJob(await firstRow(db, "SELECT * FROM task48_knowledge_jobs WHERE id = ?1", [existing.last_job_id]))
        : null,
      has_more: false,
      progress: { stage: "completed", chunks_indexed: Number(existing.chunk_count || 0), percent: 100 },
    };
  }
  if (existing.status === "uploaded") {
    return await indexKnowledgeDocument(context, account, docId, { action: "index" });
  }
  if (existing.status !== "parsing" || !existing.last_job_id) {
    throw new Task48Error("当前文档不在可继续索引状态", 409, "knowledge_index_not_active", false);
  }
  const capacitySchemaReady = await hasTask48CapacitySchema(db);
  const job = await firstRow(
    db,
    "SELECT * FROM task48_knowledge_jobs WHERE id = ?1 AND doc_id = ?2 AND user_id = ?3",
    [existing.last_job_id, docId, account.id],
  );
  if (!job || job.status !== "running") {
    throw new Task48Error("索引任务状态已变更，请重试", 409, "knowledge_index_not_active", true);
  }
  const cursor = safeJsonObject(job.cursor_json);
  const startedAtMs = Date.now();
  try {
    return await runKnowledgeBatchExecution(context, account, existing, job.id, job.action, cursor, startedAtMs);
  } catch (rawError) {
    await failKnowledgeJob(db, account.id, docId, job.id, startedAtMs, rawError, capacitySchemaReady);
  }
}

export async function getKnowledgeDocumentDetail(context, account, docIdRaw, { chunkId = "", page = 0, limit = 60, offset = 0 } = {}) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const docId = cleanId(docIdRaw, "文档标识");
  const doc = await getActiveDocumentRow(db, account.id, docId);
  if (!doc) {
    throw new Task48Error("文档不存在或已删除", 404, "knowledge_document_not_found");
  }

  let effectiveOffset = Math.max(0, Number(offset || 0));
  const safeLimit = Math.max(1, Math.min(120, Number(limit || 60)));
  let targetChunk = null;

  if (chunkId) {
    const cleanChunkId = cleanId(chunkId, "片段标识");
    targetChunk = await firstRow(
      db,
      "SELECT id, chunk_index, page_number, paragraph_index FROM task48_knowledge_chunks WHERE id = ?1 AND doc_id = ?2 AND user_id = ?3",
      [cleanChunkId, docId, account.id],
    );
    if (targetChunk) {
      effectiveOffset = Math.max(0, Number(targetChunk.chunk_index || 0) - Math.floor(safeLimit / 3));
    }
  } else if (Number(page) > 0) {
    targetChunk = await firstRow(
      db,
      "SELECT id, chunk_index, page_number, paragraph_index FROM task48_knowledge_chunks WHERE doc_id = ?1 AND user_id = ?2 AND page_number >= ?3 ORDER BY chunk_index ASC LIMIT 1",
      [docId, account.id, Math.floor(Number(page))],
    );
    if (targetChunk) {
      effectiveOffset = Math.max(0, Number(targetChunk.chunk_index || 0));
    }
  }

  const chunks = await allRows(
    db,
    `SELECT id, doc_id, chunk_index, page_number, paragraph_index, section_title, line_start, line_end, content_text
     FROM task48_knowledge_chunks
     WHERE doc_id = ?1 AND user_id = ?2
     ORDER BY chunk_index ASC
     LIMIT ?3 OFFSET ?4`,
    [docId, account.id, safeLimit, effectiveOffset],
  );
  const jobs = await allRows(
    db,
    "SELECT * FROM task48_knowledge_jobs WHERE doc_id = ?1 AND user_id = ?2 ORDER BY started_at DESC LIMIT 12",
    [docId, account.id],
  );

  return {
    document: serializeKnowledgeDocument(doc),
    target_chunk_id: targetChunk?.id || null,
    target_page_number: targetChunk ? Number(targetChunk.page_number) : null,
    target_paragraph_index: targetChunk ? Number(targetChunk.paragraph_index) : null,
    chunks: chunks.map((row) => ({
      chunk_id: row.id,
      doc_id: row.doc_id,
      chunk_index: Number(row.chunk_index),
      page_number: Number(row.page_number),
      paragraph_index: Number(row.paragraph_index),
      section_title: row.section_title || "",
      line_start: Number(row.line_start),
      line_end: Number(row.line_end),
      content_text: row.content_text,
    })),
    offset: effectiveOffset,
    limit: safeLimit,
    jobs: jobs.map(serializeKnowledgeJob),
  };
}

export async function searchKnowledgeDocuments(
  context,
  account,
  { query = "", docId = "", docType = "", limit = 20, offset = 0, operator = "AND", filterStopwords = false } = {},
) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const ftsQuery = buildFtsMatchQuery(query, { operator, filterStopwords });
  const safeLimit = Math.max(1, Math.min(50, Number(limit || 20)));
  const safeOffset = Math.max(0, Number(offset || 0));

  const clauses = [
    "task48_knowledge_fts MATCH ?1",
    "c.user_id = ?2",
    "d.user_id = ?2",
    "d.status = 'indexed'",
    "d.deleted_at IS NULL",
  ];
  const params = [ftsQuery, account.id];
  if (docId) {
    params.push(cleanId(docId, "文档标识"));
    clauses.push(`d.id = ?${params.length}`);
  }
  if (docType && TASK48_ALLOWED_DOC_TYPES.includes(docType)) {
    params.push(docType);
    clauses.push(`d.doc_type = ?${params.length}`);
  }
  const where = clauses.join(" AND ");

  const countRow = await firstRow(
    db,
    `SELECT COUNT(*) AS count
     FROM task48_knowledge_fts
     JOIN task48_knowledge_chunks c ON c.id = task48_knowledge_fts.chunk_id
     JOIN task48_knowledge_documents d ON d.id = c.doc_id
     WHERE ${where}`,
    params,
  );

  const rows = await allRows(
    db,
    `SELECT
       c.id AS chunk_id,
       c.doc_id,
       c.chunk_index,
       c.page_number,
       c.paragraph_index,
       c.section_title,
       c.line_start,
       c.line_end,
       c.content_text,
       d.title AS doc_title,
       d.file_name,
       d.doc_type,
       d.page_count,
       d.updated_at,
       bm25(task48_knowledge_fts) AS rank
     FROM task48_knowledge_fts
     JOIN task48_knowledge_chunks c ON c.id = task48_knowledge_fts.chunk_id
     JOIN task48_knowledge_documents d ON d.id = c.doc_id
     WHERE ${where}
     ORDER BY rank ASC, c.page_number ASC, c.paragraph_index ASC
     LIMIT ?${params.length + 1} OFFSET ?${params.length + 2}`,
    [...params, safeLimit, safeOffset],
  );

  return {
    query: String(query || "").trim(),
    total: Number(countRow?.count || 0),
    hits: rows.map((row) => ({
      chunk_id: row.chunk_id,
      doc_id: row.doc_id,
      doc_title: row.doc_title,
      file_name: row.file_name,
      doc_type: row.doc_type,
      doc_page_count: Number(row.page_count || 1),
      chunk_index: Number(row.chunk_index),
      page_number: Number(row.page_number),
      paragraph_index: Number(row.paragraph_index),
      section_title: row.section_title || "",
      line_start: Number(row.line_start),
      line_end: Number(row.line_end),
      highlight_parts: buildHighlightedParts(row.content_text, query, 220),
      content_preview: cleanText(row.content_text, 240),
      updated_at: row.updated_at,
    })),
  };
}

export async function authorizeKnowledgeDownload(context, account, docIdRaw) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const docId = cleanId(docIdRaw, "文档标识");
  const doc = await getActiveDocumentRow(db, account.id, docId);
  if (!doc) {
    throw new Task48Error("文档不存在或已删除", 404, "knowledge_document_not_found");
  }
  const download = await secureFilesV1.authorize(context, account, {
    source: "transfer",
    file_id: doc.file_id,
    password: "",
  });
  await recordMeteredUsage(db, {
    serviceKey: "r2_ops",
    modelOrOp: "class_b_get",
    callCount: 1,
    bytesTotal: 0,
  }, { waitUntil: context.waitUntil?.bind(context) }).catch(() => {});
  return {
    document: serializeKnowledgeDocument(doc),
    download,
  };
}

async function cleanupSingleDeletedDocument(db, storage, row, { vectorize = null } = {}) {
  const docId = String(row.doc_id);
  const userId = String(row.user_id);
  const fileId = String(row.file_id || "");
  const shareId = String(row.share_id || "");
  const now = nowIso();
  try {
    if (vectorize) {
      let explicitIds = [];
      try {
        explicitIds = JSON.parse(row.vector_ids_json || "[]");
      } catch {
        explicitIds = [];
      }
      await deleteDocumentVectors(
        { KNOWLEDGE_VECTORIZE: vectorize },
        userId,
        {
          docId,
          chunkCount: Number(row.vector_count || 0),
          explicitVectorIds: Array.isArray(explicitIds) ? explicitIds : [],
        },
      );
    }
    if (fileId) {
      await secureFilesV1.revoke(
        { env: { WYJ_DB: db, WYJ_STORAGE: storage } },
        { id: userId },
        { source: "transfer", file_id: fileId },
      ).catch((error) => {
        if (error?.status === 404 || ["transfer_file_not_found", "transfer_share_not_found", "file_not_found"].includes(error?.code)) {
          return null;
        }
        throw error;
      });
    }
    if (shareId) {
      const share = await firstRow(db, "SELECT id FROM task22_shares WHERE id = ?1 AND owner_kind = 'user' AND owner_ref = ?2", [shareId, userId]);
      if (share) {
        const files = await allRows(db, "SELECT object_key FROM task22_share_files WHERE share_id = ?1", [shareId]);
        for (const f of files) {
          if (f.object_key && storage?.delete) {
            await storage.delete(f.object_key).catch(() => {});
          }
        }
        await db.batch([
          db.prepare("DELETE FROM task22_download_grants WHERE share_id = ?1").bind(shareId),
          db.prepare("DELETE FROM task22_share_files WHERE share_id = ?1").bind(shareId),
          db.prepare("UPDATE task22_shares SET state = 'deleted', updated_at = ?2 WHERE id = ?1").bind(shareId, now),
        ]);
      }
    }
    await runSql(
      db,
      `UPDATE task48_knowledge_cleanup
       SET status = 'completed', attempts = attempts + 1, last_error = '', cleaned_at = ?2
       WHERE doc_id = ?1`,
      [docId, now],
    );
    return { ok: true, doc_id: docId };
  } catch (error) {
    await runSql(
      db,
      `UPDATE task48_knowledge_cleanup
       SET status = 'retry_pending', attempts = attempts + 1, last_error = ?2
       WHERE doc_id = ?1`,
      [docId, cleanText(error?.message || "cleanup_failed", 240)],
    );
    return { ok: false, doc_id: docId, error: cleanText(error?.message || "cleanup_failed", 240) };
  }
}

export async function deleteKnowledgeDocument(context, account, docIdRaw) {
  const db = context.env.WYJ_DB;
  const storage = context.env.WYJ_STORAGE;
  const vectorize = context.env.KNOWLEDGE_VECTORIZE || null;
  await requireTask48Schema(db);
  const ragSchemaReady = await hasTask48RagSchema(db);
  const docId = cleanId(docIdRaw, "文档标识");
  const doc = await getActiveDocumentRow(db, account.id, docId);
  if (!doc) {
    throw new Task48Error("文档不存在或已删除", 404, "knowledge_document_not_found");
  }
  const now = nowIso();
  const explicitVectorIds = [];
  const vectorCount = Math.max(Number(doc.chunk_count || 0), Number(doc.vector_count || 0));
  if (ragSchemaReady) {
    const chunkVecRows = await allRows(
      db,
      "SELECT chunk_index, vector_id FROM task48_knowledge_chunks WHERE doc_id = ?1 AND user_id = ?2",
      [docId, account.id],
    );
    for (const r of chunkVecRows) {
      explicitVectorIds.push(r.vector_id || vectorIdForChunk(docId, r.chunk_index));
    }
  }
  const cleanupStmt = ragSchemaReady
    ? db.prepare(
        `INSERT OR REPLACE INTO task48_knowledge_cleanup (
          doc_id, user_id, file_id, share_id, vector_ids_json, vector_count, status, attempts, last_error, deleted_at, cleaned_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'pending', 0, '', ?7, NULL)`,
      ).bind(docId, account.id, doc.file_id, doc.share_id, JSON.stringify([...new Set(explicitVectorIds)]), vectorCount, now)
    : db.prepare(
        `INSERT OR REPLACE INTO task48_knowledge_cleanup (
          doc_id, user_id, file_id, share_id, status, attempts, last_error, deleted_at, cleaned_at
        ) VALUES (?1, ?2, ?3, ?4, 'pending', 0, '', ?5, NULL)`,
      ).bind(docId, account.id, doc.file_id, doc.share_id, now);
  const docUpdateStmt = ragSchemaReady
    ? db.prepare(
        `UPDATE task48_knowledge_documents
         SET status = 'deleted', vector_status = 'deleted', chunk_count = 0, vector_count = 0, deleted_at = ?3, updated_at = ?3
         WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL`,
      ).bind(docId, account.id, now)
    : db.prepare(
        `UPDATE task48_knowledge_documents
         SET status = 'deleted', chunk_count = 0, deleted_at = ?3, updated_at = ?3
         WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL`,
      ).bind(docId, account.id, now);

  await db.batch([
    db.prepare("DELETE FROM task48_knowledge_fts WHERE doc_id = ?1 AND user_id = ?2").bind(docId, account.id),
    db.prepare("DELETE FROM task48_knowledge_chunks WHERE doc_id = ?1 AND user_id = ?2").bind(docId, account.id),
    docUpdateStmt,
    cleanupStmt,
  ]);

  const cleanupResult = await cleanupSingleDeletedDocument(
    db,
    storage,
    {
      doc_id: docId,
      user_id: account.id,
      file_id: doc.file_id,
      share_id: doc.share_id,
      vector_ids_json: JSON.stringify([...new Set(explicitVectorIds)]),
      vector_count: vectorCount,
    },
    { vectorize },
  );

  return {
    deleted: true,
    doc_id: docId,
    cleanup_status: cleanupResult.ok ? "completed" : "retry_pending",
  };
}

// Resume only an already committed deletion, never a second document.
export async function resumeDeletedKnowledgeDocument(env, subject, docId, shareId, fileId) {
  const db=env.WYJ_DB;
  const row=await db.prepare(`SELECT c.* FROM task48_knowledge_cleanup c
    JOIN task48_knowledge_documents d ON d.id=c.doc_id AND d.user_id=c.user_id
    WHERE c.user_id=?1 AND c.doc_id=?2 AND c.share_id=?3 AND c.file_id=?4 AND d.status='deleted'
      AND d.deleted_at IS NOT NULL AND d.share_id=?3 AND d.file_id=?4
      AND NOT EXISTS(SELECT 1 FROM task22_share_files WHERE share_id=?3 AND file_id<>?4)`)
    .bind(subject,docId,shareId,fileId).first();
  if (!row) return false;
  if (row.status==='completed') return true;
  return (await cleanupSingleDeletedDocument(db,env.WYJ_STORAGE,row,{vectorize:env.KNOWLEDGE_VECTORIZE})).ok;
}

export async function cleanupTask48DeletedDocuments(db, storage, { limit = CLEANUP_BATCH_LIMIT, vectorize = null } = {}) {
  if (!(await hasTask48Schema(db))) {
    return { ok: false, reason: "schema_not_ready", cleaned: 0, retry_pending: 0 };
  }
  const ragSchemaReady = await hasTask48RagSchema(db);
  const rows = await allRows(
    db,
    ragSchemaReady
      ? `SELECT doc_id, user_id, file_id, share_id, vector_ids_json, vector_count
         FROM task48_knowledge_cleanup
         WHERE status IN ('pending', 'retry_pending')
         ORDER BY deleted_at ASC
         LIMIT ?1`
      : `SELECT doc_id, user_id, file_id, share_id
         FROM task48_knowledge_cleanup
         WHERE status IN ('pending', 'retry_pending')
         ORDER BY deleted_at ASC
         LIMIT ?1`,
    [Math.max(1, Math.min(200, Number(limit || CLEANUP_BATCH_LIMIT)))],
  );
  let cleaned = 0;
  let retryPending = 0;
  for (const row of rows) {
    const res = await cleanupSingleDeletedDocument(db, storage, row, { vectorize });
    if (res.ok) cleaned += 1;
    else retryPending += 1;
  }

  // Purge finished cleanup tombstones & stale job logs after 90 days per Task 30 retention hygiene.
  const cutoff90d = new Date(Date.now() - 90 * 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const purgedDocs = await runSql(
    db,
    "DELETE FROM task48_knowledge_documents WHERE status = 'deleted' AND deleted_at IS NOT NULL AND deleted_at < ?1 AND NOT EXISTS (SELECT 1 FROM task48_knowledge_cleanup c WHERE c.doc_id = task48_knowledge_documents.id AND c.status != 'completed')",
    [cutoff90d],
  );
  const purgedCleanup = await runSql(
    db,
    "DELETE FROM task48_knowledge_cleanup WHERE status = 'completed' AND cleaned_at IS NOT NULL AND cleaned_at < ?1",
    [cutoff90d],
  );
  return {
    ok: true,
    cleaned,
    retry_pending: retryPending,
    purged_deleted_docs: Number(purgedDocs?.meta?.changes || 0),
    purged_cleanup_rows: Number(purgedCleanup?.meta?.changes || 0),
  };
}
