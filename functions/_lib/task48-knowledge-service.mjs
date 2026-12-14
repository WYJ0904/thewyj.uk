import { hasAccountEntitlement } from "./task13-model.mjs";
import { Task22Error } from "./task22-model.mjs";
import { secureFilesV1 } from "./secure-file-service.mjs";
import { SecureFileError } from "./secure-file-policy.mjs";
import { recordMeteredUsage } from "./task32-service.mjs";
import {
  buildFtsMatchQuery,
  buildHighlightedParts,
  parseKnowledgeDocument,
  resolveKnowledgeDocType,
  TASK48_DEFAULT_MAX_CHARS,
  TASK48_DEFAULT_MAX_CHUNKS,
  TASK48_DEFAULT_MAX_FILE_BYTES,
  TASK48_DEFAULT_MAX_PDF_PAGES,
  TASK48_DEFAULT_PARSE_TIMEOUT_MS,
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

const FREE_MAX_DOCS = 20;
const MEMBER_MAX_DOCS = 100;
const FREE_MAX_TOTAL_BYTES = 30 * 1024 * 1024;
const MEMBER_MAX_TOTAL_BYTES = 200 * 1024 * 1024;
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

async function firstRow(db, sql, params = []) {
  const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
  return (await stmt.first()) || null;
}

async function allRows(db, sql, params = []) {
  const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
  const res = await stmt.all();
  return Array.isArray(res?.results) ? res.results : [];
}

async function runSql(db, sql, params = []) {
  const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
  return stmt.run();
}

export function knowledgeLimitsForAccount(env, account) {
  const privileged = Boolean(
    account && (
      ["admin", "super_admin"].includes(String(account.role || "").toLowerCase())
      || hasAccountEntitlement(account, "tools_access")
    ),
  );
  return {
    maxFileBytes: positiveIntOr(env?.TASK48_MAX_FILE_BYTES, TASK48_DEFAULT_MAX_FILE_BYTES, 1024, 25 * 1024 * 1024),
    maxPdfPages: positiveIntOr(env?.TASK48_MAX_PDF_PAGES, TASK48_DEFAULT_MAX_PDF_PAGES, 1, 500),
    maxChars: positiveIntOr(env?.TASK48_MAX_CHARS, TASK48_DEFAULT_MAX_CHARS, 1000, 2_000_000),
    maxChunks: positiveIntOr(env?.TASK48_MAX_CHUNKS, TASK48_DEFAULT_MAX_CHUNKS, 10, 1200),
    parseTimeoutMs: positiveIntOr(env?.TASK48_PARSE_TIMEOUT_MS, TASK48_DEFAULT_PARSE_TIMEOUT_MS, 50, 30_000),
    maxDocs: positiveIntOr(env?.TASK48_MAX_DOCS_PER_USER, privileged ? MEMBER_MAX_DOCS : FREE_MAX_DOCS, 1, 1000),
    maxTotalBytes: positiveIntOr(
      env?.TASK48_MAX_BYTES_PER_USER,
      privileged ? MEMBER_MAX_TOTAL_BYTES : FREE_MAX_TOTAL_BYTES,
      1024,
      2 * 1024 * 1024 * 1024,
    ),
    tier: privileged ? "member" : "standard",
  };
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
    error_code: row.error_code || "",
    error_message: row.error_message || "",
    duration_ms: Number(row.duration_ms || 0),
    started_at: row.started_at,
    finished_at: row.finished_at || null,
  };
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
  return {
    total_docs: Number(row?.total_docs || 0),
    indexed_docs: Number(row?.indexed_docs || 0),
    failed_docs: Number(row?.failed_docs || 0),
    pending_docs: Number(row?.pending_docs || 0),
    used_bytes: Number(row?.used_bytes || 0),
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
  console.error(JSON.stringify({ event: "task48_unexpected_error", name: String(error?.name || "Error"), msg: String(error?.message || "").slice(0, 200) }));
  return new Task48Error("文档解析失败，请稍后重试", 500, "knowledge_parse_failed", true);
}

export async function getKnowledgeOverview(context, account) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const limits = knowledgeLimitsForAccount(context.env, account);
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
  return {
    quota: {
      tier: limits.tier,
      max_docs: limits.maxDocs,
      max_total_bytes: limits.maxTotalBytes,
      max_file_bytes: limits.maxFileBytes,
      max_pdf_pages: limits.maxPdfPages,
      parse_timeout_ms: limits.parseTimeoutMs,
      used_docs: usage.total_docs,
      used_bytes: usage.used_bytes,
      indexed_docs: usage.indexed_docs,
      failed_docs: usage.failed_docs,
      pending_docs: usage.pending_docs,
      total_chunks: usage.total_chunks,
      cleanup_pending: Number(cleanupRow?.count || 0),
    },
    ai: await getUserAiUsageSummary(context, account),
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
  if (docType && ["txt", "md", "pdf"].includes(docType)) {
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

export async function initKnowledgeUpload(context, account, input = {}) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const limits = knowledgeLimitsForAccount(context.env, account);
  const fileName = String(input.file_name || "").trim();
  if (!fileName || fileName.length > 180) {
    throw new Task48Error("文件名不能为空且不能超过 180 个字符", 400, "knowledge_filename_invalid");
  }
  const resolved = resolveKnowledgeDocType(fileName, input.mime_type || "");
  const sizeBytes = Number(input.size_bytes || 0);
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 1) {
    throw new Task48Error("文件不能为空（必须至少 1 字节）", 400, "knowledge_file_empty");
  }
  if (sizeBytes > limits.maxFileBytes) {
    throw new Task48Error(
      `单文件大小超出限制（最大 ${Math.round(limits.maxFileBytes / (1024 * 1024))} MB）`,
      413,
      "knowledge_file_too_large",
    );
  }

  const usage = await getUserQuotaUsage(db, account.id);
  if (usage.total_docs >= limits.maxDocs) {
    throw new Task48Error(
      `资料库文档数量已达上限（${usage.total_docs} / ${limits.maxDocs}），请删除旧资料后重试`,
      403,
      "knowledge_doc_quota_exceeded",
    );
  }
  if (usage.used_bytes + sizeBytes > limits.maxTotalBytes) {
    throw new Task48Error(
      `个人知识库存储配额不足，请删除部分资料后重试`,
      403,
      "knowledge_storage_quota_exceeded",
    );
  }

  const upload = await secureFilesV1.initializeAttachment(context, account, {
    file_name: fileName.slice(0, 140),
    mime_type: resolved.mimeType,
    size_bytes: sizeBytes,
    minutes: 10080,
    max_downloads: 100,
    ...(input.idempotency_key ? { idempotency_key: String(input.idempotency_key) } : {}),
  });

  return {
    upload,
    doc_type: resolved.docType,
    limits: {
      max_file_bytes: limits.maxFileBytes,
      max_pdf_pages: limits.maxPdfPages,
      max_docs: limits.maxDocs,
      max_total_bytes: limits.maxTotalBytes,
    },
  };
}

export async function completeAndCreateKnowledgeDocument(context, account, input = {}) {
  const db = context.env.WYJ_DB;
  await requireTask48Schema(db);
  const limits = knowledgeLimitsForAccount(context.env, account);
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
    await secureFilesV1.revoke(context, account, { source: "transfer", file_id: fileId }).catch(() => {});
    throw new Task48Error(
      `单文件大小超出限制（最大 ${Math.round(limits.maxFileBytes / (1024 * 1024))} MB）`,
      413,
      "knowledge_file_too_large",
    );
  }

  const usage = await getUserQuotaUsage(db, account.id);
  if (usage.total_docs >= limits.maxDocs || usage.used_bytes + sizeBytes > limits.maxTotalBytes) {
    await secureFilesV1.revoke(context, account, { source: "transfer", file_id: fileId }).catch(() => {});
    throw new Task48Error("个人知识库配额已满，请删除旧资料后重试", 403, "knowledge_doc_quota_exceeded");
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

  const now = nowIso();
  const docId = `kbdoc_${crypto.randomUUID().replace(/-/g, "")}`;
  const rawTitle = cleanText(input.title, 140)
    || cleanText(String(completedFile.file_name || "").replace(/\.[a-z0-9]{1,16}$/i, ""), 140)
    || cleanText(completedFile.file_name, 140);

  await runSql(
    db,
    `INSERT INTO task48_knowledge_documents (
      id, user_id, file_id, share_id, title, file_name, doc_type, mime_type,
      size_bytes, sha256_hex, status, created_at, updated_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 'uploaded', ?11, ?11)`,
    [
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
      now,
    ],
  );

  if (input.auto_index === false) {
    const row = await getActiveDocumentRow(db, account.id, docId);
    return {
      created: true,
      document: serializeKnowledgeDocument(row),
      job: null,
    };
  }

  try {
    const indexed = await indexKnowledgeDocument(context, account, docId, { action: "index" });
    return {
      created: true,
      document: indexed.document,
      job: indexed.job,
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

export async function indexKnowledgeDocument(context, account, docIdRaw, { action = "index" } = {}) {
  const db = context.env.WYJ_DB;
  const storage = context.env.WYJ_STORAGE;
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

  try {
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
    const obj = await storage?.get?.(fileRow.object_key);
    if (!obj) {
      throw new Task48Error("私有存储中的原始文件已丢失，请删除后重新上传", 404, "knowledge_source_missing", false);
    }
    const bytes = new Uint8Array(await obj.arrayBuffer());
    await recordMeteredUsage(db, {
      serviceKey: "r2_ops",
      modelOrOp: "class_b_get",
      callCount: 1,
      bytesTotal: bytes.byteLength,
    }, { waitUntil: context.waitUntil?.bind(context) }).catch(() => {});

    const limits = knowledgeLimitsForAccount(context.env, account);
    if (bytes.byteLength > limits.maxFileBytes) {
      throw new Task48Error(
        `单文件大小超出限制（最大 ${Math.round(limits.maxFileBytes / (1024 * 1024))} MB）`,
        413,
        "knowledge_file_too_large",
        false,
      );
    }

    const ragCfg = knowledgeRagConfig(context.env, account);
    const ragSchemaReady = await hasTask48RagSchema(db);
    const parsed = await parseKnowledgeDocument({
      docType: existing.doc_type,
      bytes,
      maxPdfPages: limits.maxPdfPages,
      maxChars: limits.maxChars,
      maxChunks: limits.maxChunks,
      chunkSize: ragCfg.chunkSize,
      chunkOverlap: ragCfg.chunkOverlap,
      timeoutMs: limits.parseTimeoutMs,
    });

    const latestBeforeWrite = await getActiveDocumentRow(db, account.id, docId);
    if (!latestBeforeWrite) {
      throw new Task48Error("文档在解析期间已被删除", 404, "knowledge_document_not_found", false);
    }

    // Snapshot existing vector IDs / count so trailing vectors are deleted when rebuild shrinks chunks.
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

    const titleTokens = tokenizeForFts(`${existing.title} ${existing.file_name}`);
    const finishedAt = nowIso();
    const durationMs = Math.max(0, Date.now() - startedAtMs);

    // Clear existing chunks/FTS rows first so retry/rebuild never duplicates entries.
    await db.batch([
      db.prepare("DELETE FROM task48_knowledge_fts WHERE doc_id = ?1 AND user_id = ?2").bind(docId, account.id),
      db.prepare("DELETE FROM task48_knowledge_chunks WHERE doc_id = ?1 AND user_id = ?2").bind(docId, account.id),
    ]);

    const chunkSliceSize = 40;
    for (let offset = 0; offset < parsed.chunks.length; offset += chunkSliceSize) {
      const slice = parsed.chunks.slice(offset, offset + chunkSliceSize);
      const stmts = [];
      for (let i = 0; i < slice.length; i += 1) {
        const chunk = slice[i];
        const chunkIndex = Number.isInteger(chunk.chunkIndex) ? chunk.chunkIndex : offset + i;
        const chunkId = `${docId}_c${String(chunkIndex).padStart(4, "0")}`;
        const contentText = String(chunk.contentText || "");
        const contentTokens = tokenizeForFts(contentText);
        if (ragSchemaReady) {
          const hash = await sha256HexText(contentText);
          stmts.push(
            db.prepare(
              `INSERT INTO task48_knowledge_chunks (
                id, doc_id, user_id, chunk_index, page_number, paragraph_index,
                section_title, line_start, line_end, content_text,
                vector_id, text_sha256, vector_status, created_at
              ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'pending', ?13)`,
            ).bind(
              chunkId,
              docId,
              account.id,
              chunkIndex,
              Number(chunk.pageNumber || 1),
              Number(chunk.paragraphIndex || 1),
              String(chunk.sectionTitle || "").slice(0, 120),
              Number(chunk.lineStart || 1),
              Number(chunk.lineEnd || 1),
              contentText,
              vectorIdForChunk(docId, chunkIndex),
              hash,
              finishedAt,
            ),
          );
        } else {
          stmts.push(
            db.prepare(
              `INSERT INTO task48_knowledge_chunks (
                id, doc_id, user_id, chunk_index, page_number, paragraph_index,
                section_title, line_start, line_end, content_text, created_at
              ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`,
            ).bind(
              chunkId,
              docId,
              account.id,
              chunkIndex,
              Number(chunk.pageNumber || 1),
              Number(chunk.paragraphIndex || 1),
              String(chunk.sectionTitle || "").slice(0, 120),
              Number(chunk.lineStart || 1),
              Number(chunk.lineEnd || 1),
              contentText,
              finishedAt,
            ),
          );
        }
        stmts.push(
          db.prepare(
            `INSERT INTO task48_knowledge_fts (
              chunk_id, doc_id, user_id, title_tokens, content_tokens
            ) VALUES (?1, ?2, ?3, ?4, ?5)`,
          ).bind(chunkId, docId, account.id, chunkIndex === 0 ? titleTokens : "", contentTokens),
        );
      }
      await db.batch(stmts);
    }

    // Double check document was not deleted while writing chunks; roll back if deleted.
    const postWriteDoc = await getActiveDocumentRow(db, account.id, docId);
    if (!postWriteDoc) {
      await db.batch([
        db.prepare("DELETE FROM task48_knowledge_fts WHERE doc_id = ?1 AND user_id = ?2").bind(docId, account.id),
        db.prepare("DELETE FROM task48_knowledge_chunks WHERE doc_id = ?1 AND user_id = ?2").bind(docId, account.id),
      ]);
      throw new Task48Error("文档在解析期间已被删除", 404, "knowledge_document_not_found", false);
    }

    await db.batch([
      db.prepare(
        `UPDATE task48_knowledge_documents
         SET status = 'indexed', error_code = '', error_message = '',
             page_count = ?3, chunk_count = ?4, char_count = ?5,
             last_job_id = ?6, indexed_at = ?7, updated_at = ?7
         WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL`,
      ).bind(docId, account.id, parsed.pageCount, parsed.chunks.length, parsed.charCount, jobId, finishedAt),
      db.prepare(
        `UPDATE task48_knowledge_jobs
         SET status = 'succeeded', error_code = '', error_message = '', duration_ms = ?2, finished_at = ?3
         WHERE id = ?1`,
      ).bind(jobId, durationMs, finishedAt),
    ]);

    let vectorIndex = null;
    if (ragSchemaReady) {
      try {
        vectorIndex = await embedDocumentChunks(context, account, docId, {
          forceRebuild: cleanAction === "rebuild",
          staleVectorIds: priorVectorIds,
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
    }

    const updatedDoc = await getActiveDocumentRow(db, account.id, docId);
    const updatedJob = await firstRow(db, "SELECT * FROM task48_knowledge_jobs WHERE id = ?1", [jobId]);
    return {
      document: serializeKnowledgeDocument(updatedDoc),
      job: serializeKnowledgeJob(updatedJob),
      vector_index: vectorIndex,
    };
  } catch (rawError) {
    const err = mapUploadOrParseError(rawError);
    const finishedAt = nowIso();
    const durationMs = Math.max(0, Date.now() - startedAtMs);
    await db.batch([
      db.prepare("DELETE FROM task48_knowledge_fts WHERE doc_id = ?1 AND user_id = ?2").bind(docId, account.id),
      db.prepare("DELETE FROM task48_knowledge_chunks WHERE doc_id = ?1 AND user_id = ?2").bind(docId, account.id),
      db.prepare(
        `UPDATE task48_knowledge_documents
         SET status = 'failed', error_code = ?3, error_message = ?4,
             page_count = 0, chunk_count = 0, char_count = 0,
             last_job_id = ?5, updated_at = ?6
         WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL`,
      ).bind(docId, account.id, err.code, cleanText(err.message, 320), jobId, finishedAt),
      db.prepare(
        `UPDATE task48_knowledge_jobs
         SET status = 'failed', error_code = ?2, error_message = ?3, duration_ms = ?4, finished_at = ?5
         WHERE id = ?1`,
      ).bind(jobId, err.code, cleanText(err.message, 320), durationMs, finishedAt),
    ]);
    const failedDoc = await getActiveDocumentRow(db, account.id, docId);
    const failedJob = await firstRow(db, "SELECT * FROM task48_knowledge_jobs WHERE id = ?1", [jobId]);
    err.details = {
      document: serializeKnowledgeDocument(failedDoc),
      job: serializeKnowledgeJob(failedJob),
    };
    throw err;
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
  if (docType && ["txt", "md", "pdf"].includes(docType)) {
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
