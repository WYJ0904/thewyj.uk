import { sha256Hex } from "./cloudflare-foundation.mjs";
import { firstRow, allRows, runSql } from "./d1-statements.mjs";
import { Task48Error } from "./task48-parser.mjs";
import {
  abortKnowledgeUpload,
  deleteKnowledgeDocument,
  searchKnowledgeDocuments,
  serializeKnowledgeDocument,
} from "./task48-knowledge-service.mjs";
import { saveClipNote } from "./task83-clip-notes.mjs";

export const TASK83_CLIP_SYNC_MAX_OPS = 50;
export const TASK83_CLIP_SYNC_MAX_PAGE = 100;
const MAX_TAGS = 12;
const MAX_TAG_LEN = 32;
const MAX_CATEGORY_LEN = 64;
const MAX_TITLE_LEN = 200;
const MAX_SELECTION_LEN = 10000;
const MAX_NOTE_LEN = 4000;
const MAX_QUOTE_LEN = 2000;
const ALLOWED_COLORS = new Set(["yellow", "green", "blue", "pink", "purple"]);
const ALLOWED_SOURCE_TYPES = new Set(["bookmarklet", "share_target", "manual"]);
const CONTROL_BIDI_RE = /[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069\ufffe\uffff]/g;
const SAFE_ID_RE = /^[A-Za-z0-9_:-]{6,96}$/;
const IDEM_KEY_RE = /^[A-Za-z0-9._:-]{12,80}$/;
const SHA256_HEX_RE = /^[a-f0-9]{64}$/;
const CLIP_FILENAME_RE = /^aeris-clip-[a-f0-9-]{36}\.(txt|docx)$/i;

function nowIso(now = new Date()) {
  return now.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function fail(code, message, status = 400, details = undefined) {
  return new Task48Error(message, status, code, status === 409 || status === 503, details);
}

export function cleanClipText(raw, maxLen = 200) {
  return String(raw ?? "").replace(CONTROL_BIDI_RE, "").trim().slice(0, maxLen);
}

export function sanitizeSourceUrl(raw) {
  if (raw === undefined || raw === null || raw === "") return "";
  if (typeof raw !== "string" || raw.length > 4096 || CONTROL_BIDI_RE.test(raw)) {
    throw fail("clip_url_invalid", "来源链接无效", 400);
  }
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (!/^https?:\/\/[^\s\\]+$/i.test(trimmed)) {
    throw fail("clip_url_invalid", "仅支持 HTTP(S) 来源链接", 400);
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw fail("clip_url_invalid", "来源链接格式无效", 400);
  }
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw fail("clip_url_invalid", "禁止包含凭据或非 HTTP(S) 协议", 400);
  }
  const canonical = parsed.origin + parsed.pathname;
  if (canonical.length > 2048) {
    throw fail("clip_url_invalid", "来源链接过长", 400);
  }
  return canonical;
}

export function normalizeTags(raw) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw fail("clip_tags_invalid", "标签须为数组", 400);
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    if (typeof item !== "string") throw fail("clip_tags_invalid", "标签须为字符串", 400);
    const tag = cleanClipText(item.normalize("NFKC"), MAX_TAG_LEN);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length > MAX_TAGS) throw fail("clip_tags_limit", `最多支持 ${MAX_TAGS} 个标签`, 400);
  }
  return out;
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stableJson(value[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function parseJsonArray(raw) {
  try {
    const val = JSON.parse(String(raw || "[]"));
    return Array.isArray(val) ? val : [];
  } catch {
    return [];
  }
}

function parseJsonObject(raw) {
  try {
    const val = JSON.parse(String(raw || "{}"));
    return val && typeof val === "object" && !Array.isArray(val) ? val : {};
  } catch {
    return {};
  }
}

export async function hasTask83ClipsSchema(db) {
  if (!db?.prepare) return false;
  try {
    const row = await firstRow(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'task83_clips'");
    return Boolean(row?.name);
  } catch {
    return false;
  }
}

async function requireSchema(db) {
  if (!(await hasTask83ClipsSchema(db))) {
    throw fail("clip_schema_not_ready", "剪藏数据库尚未完成迁移（需要 0093）", 503);
  }
}

function serializeClip(row, note = null) {
  if (!row) return null;
  const deleted = row.status === "deleted";
  return {
    id: row.id,
    doc_id: row.doc_id || null,
    source_type: row.source_type,
    title: deleted ? "" : row.title,
    canonical_url: deleted ? "" : row.canonical_url,
    url_hash: row.url_hash || "",
    content_sha256: row.content_sha256 || "",
    version_number: Number(row.version_number || 1),
    parent_clip_id: row.parent_clip_id || null,
    selection_excerpt: deleted ? "" : row.selection_excerpt,
    has_image: Boolean(row.has_image),
    mime_type: row.mime_type || "text/plain",
    size_bytes: Number(row.size_bytes || 0),
    upload_session_id: deleted ? "" : (row.upload_session_id || ""),
    file_id: deleted ? "" : (row.file_id || ""),
    tags: deleted ? [] : parseJsonArray(row.tags_json),
    category: deleted ? "" : (row.category || ""),
    favorite: Boolean(row.favorite),
    archived: Boolean(row.archived),
    reading_progress: Number(row.reading_progress || 0),
    last_chunk_id: deleted ? "" : (row.last_chunk_id || ""),
    last_read_at: row.last_read_at || null,
    status: row.status,
    revision: Number(row.revision || 1),
    sync_version: Number(row.sync_version || 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
    deleted_at: row.deleted_at || null,
    ...(note ? { clip_note: { body: note.body ?? "", revision: Number(note.revision ?? 0) } } : {}),
  };
}

function serializeAnnotation(row) {
  if (!row) return null;
  const deleted = row.status === "deleted";
  return {
    id: row.id,
    clip_id: row.clip_id,
    doc_id: row.doc_id || null,
    chunk_id: row.chunk_id || "",
    quote_text: deleted ? "" : (row.quote_text || ""),
    note_body: deleted ? "" : (row.note_body || ""),
    color: row.color || "yellow",
    char_start: Number(row.char_start || 0),
    char_end: Number(row.char_end || 0),
    revision: Number(row.revision || 1),
    sync_version: Number(row.sync_version || 0),
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    deleted_at: row.deleted_at || null,
  };
}

async function ensureSyncState(db, userId, now = nowIso()) {
  await runSql(
    db,
    "INSERT OR IGNORE INTO task83_clip_sync_state (user_id, server_version, updated_at) VALUES (?1, 0, ?2)",
    [userId, now],
  );
  const row = await firstRow(
    db,
    "SELECT server_version FROM task83_clip_sync_state WHERE user_id = ?1",
    [userId],
  );
  return Number(row?.server_version || 0);
}

async function commitWithSync(db, userId, entityType, entityId, docId, operation, revision, payloadBuilder, mutationBuilder, opMeta = null) {
  const now = nowIso();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const current = await ensureSyncState(db, userId, now);
    const nextVersion = current + 1;
    const payload = typeof payloadBuilder === "function" ? payloadBuilder(nextVersion, now) : payloadBuilder;
    const stmts = [
      db.prepare(
        "UPDATE task83_clip_sync_state SET server_version = ?2, updated_at = ?3 WHERE user_id = ?1 AND server_version = ?4",
      ).bind(userId, nextVersion, now, current),
      ...mutationBuilder(nextVersion, now),
      db.prepare(
        `INSERT INTO task83_clip_sync_changes (
          user_id, version, entity_type, entity_id, doc_id, operation, revision, payload_json, created_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
      ).bind(userId, nextVersion, entityType, entityId, docId || "", operation, revision, JSON.stringify(payload), now),
    ];
    if (opMeta) {
      stmts.push(
        db.prepare(
          `INSERT INTO task83_clip_sync_operations (
            user_id, operation_id, device_id, payload_digest, result_version, result_json, created_at
          ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
        ).bind(
          userId,
          opMeta.operationId,
          opMeta.deviceId || "",
          opMeta.digest,
          nextVersion,
          JSON.stringify(opMeta.result ? opMeta.result(nextVersion, now) : payload),
          now,
        ),
      );
    }
    try {
      await db.batch(stmts);
      const after = await firstRow(db, "SELECT server_version FROM task83_clip_sync_state WHERE user_id = ?1", [userId]);
      if (Number(after?.server_version || 0) >= nextVersion) {
        return { version: nextVersion, now };
      }
    } catch (error) {
      if (opMeta) {
        const existingOp = await firstRow(
          db,
          "SELECT payload_digest, result_version, result_json FROM task83_clip_sync_operations WHERE user_id = ?1 AND operation_id = ?2",
          [userId, opMeta.operationId],
        );
        if (existingOp) {
          if (existingOp.payload_digest !== opMeta.digest) {
            throw fail("clip_operation_conflict", "同一操作标识对应了不同内容", 409);
          }
          return { version: Number(existingOp.result_version || 0), replay: parseJsonObject(existingOp.result_json) };
        }
      }
      if (attempt === 4) throw error;
    }
  }
  throw fail("clip_sync_conflict", "同步版本冲突，请重试", 409);
}

/**
 * Create a clip intent before (or alongside) Task48 document upload.
 * Guarantees idempotency by (user_id, idempotency_key) and prevents duplicate
 * quota charges for (user_id, url_hash, content_sha256).
 * Different content at the same URL creates a new version_number linked via parent_clip_id.
 */
export async function createClipIntent(context, account, input = {}) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  const idemKey = String(input.idempotency_key || context.request?.headers?.get("X-Idempotency-Key") || "").trim();
  if (!IDEM_KEY_RE.test(idemKey)) {
    throw fail("clip_idempotency_key_required", "需要有效的幂等键（12-80 位）", 400);
  }
  const sourceType = String(input.source_type || "manual").trim();
  if (!ALLOWED_SOURCE_TYPES.has(sourceType)) {
    throw fail("clip_source_type_invalid", "剪藏来源类型无效", 400);
  }
  const canonicalUrl = sanitizeSourceUrl(input.url);
  const urlHash = canonicalUrl ? await sha256Hex(canonicalUrl) : "";
  const contentSha256 = String(input.content_sha256 || "").trim().toLowerCase();
  if (!SHA256_HEX_RE.test(contentSha256)) {
    throw fail("clip_digest_invalid", "需要有效的内容 SHA-256 摘要", 400);
  }
  const title = cleanClipText(input.title, MAX_TITLE_LEN) || "网页剪藏";
  const selectionExcerpt = cleanClipText(input.selection_excerpt, MAX_SELECTION_LEN);
  const hasImage = input.has_image ? 1 : 0;
  const mimeType = cleanClipText(input.mime_type || (hasImage
    ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    : "text/plain"), 160);
  if (!["text/plain", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"].includes(mimeType)) {
    throw fail("clip_mime_invalid", "剪藏仅支持 TXT 或 DOCX 格式", 400);
  }
  const sizeBytes = Number(input.size_bytes ?? 0);
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 0 || sizeBytes > 50 * 1024 * 1024) {
    throw fail("clip_size_invalid", "文件大小无效", 400);
  }
  const tags = normalizeTags(input.tags);
  const category = cleanClipText(input.category, MAX_CATEGORY_LEN);
  const deviceId = cleanClipText(input.device_id, 80);
  const uploadSessionId = input.upload_session_id ? String(input.upload_session_id).trim() : "";
  if (uploadSessionId && !SAFE_ID_RE.test(uploadSessionId)) {
    throw fail("clip_session_invalid", "上传会话标识无效", 400);
  }

  // 1. Idempotent replay check.
  const byIdem = await firstRow(
    db,
    "SELECT * FROM task83_clips WHERE user_id = ?1 AND idempotency_key = ?2",
    [account.id, idemKey],
  );
  if (byIdem) {
    if (byIdem.content_sha256 !== contentSha256 || byIdem.url_hash !== urlHash) {
      throw fail("clip_idempotency_conflict", "同一幂等键对应了不同的剪藏内容", 409);
    }
    return {
      created: false,
      duplicate: false,
      idempotent_replay: true,
      clip: serializeClip(byIdem),
    };
  }

  // 2. Confirmed duplicate check (active clip with identical URL + content digest).
  const dupActive = await firstRow(
    db,
    "SELECT * FROM task83_clips WHERE user_id = ?1 AND url_hash = ?2 AND content_sha256 = ?3 AND status = 'active'",
    [account.id, urlHash, contentSha256],
  );
  if (dupActive) {
    return {
      created: false,
      duplicate: true,
      idempotent_replay: false,
      clip: serializeClip(dupActive),
    };
  }

  // 3. Determine version chain when same URL has different content.
  let versionNumber = 1;
  let parentClipId = null;
  if (urlHash) {
    const latest = await firstRow(
      db,
      `SELECT id, version_number FROM task83_clips
       WHERE user_id = ?1 AND url_hash = ?2 AND status IN ('active', 'pending_upload')
       ORDER BY version_number DESC LIMIT 1`,
      [account.id, urlHash],
    );
    if (latest) {
      versionNumber = Number(latest.version_number || 1) + 1;
      parentClipId = latest.id;
    }
  }

  const clipId = `clip_${crypto.randomUUID().replace(/-/g, "")}`;
  const docIdInput = input.doc_id ? String(input.doc_id).trim() : "";
  let linkedDoc = null;
  if (docIdInput) {
    if (!SAFE_ID_RE.test(docIdInput)) throw fail("knowledge_invalid_id", "文档标识无效", 400);
    linkedDoc = await firstRow(
      db,
      "SELECT id, file_id, size_bytes, mime_type, file_name FROM task48_knowledge_documents WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL",
      [docIdInput, account.id],
    );
    if (!linkedDoc) throw fail("knowledge_document_not_found", "关联文档不存在或无权访问", 404);
  }
  const initialStatus = linkedDoc ? "active" : "pending_upload";
  const effectiveSize = linkedDoc ? Number(linkedDoc.size_bytes || sizeBytes) : sizeBytes;
  const effectiveFileId = linkedDoc ? String(linkedDoc.file_id || "") : "";

  try {
    const { version } = await commitWithSync(
      db,
      account.id,
      "clip",
      clipId,
      linkedDoc?.id || "",
      "upsert",
      1,
      (v, now) => ({
        id: clipId,
        doc_id: linkedDoc?.id || null,
        title,
        canonical_url: canonicalUrl,
        version_number: versionNumber,
        parent_clip_id: parentClipId,
        tags,
        category,
        favorite: false,
        archived: false,
        reading_progress: 0,
        status: initialStatus,
        revision: 1,
        sync_version: v,
        updated_at: now,
      }),
      (v, now) => [
        db.prepare(
          `INSERT INTO task83_clips (
            id, user_id, doc_id, idempotency_key, device_id, source_type, title,
            canonical_url, url_hash, content_sha256, version_number, parent_clip_id,
            selection_excerpt, has_image, mime_type, size_bytes, upload_session_id, file_id,
            tags_json, category, favorite, archived, reading_progress, status, revision, sync_version,
            created_at, updated_at
          ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,0,0,0,?21,1,?22,?23,?23)`,
        ).bind(
          clipId, account.id, linkedDoc?.id || null, idemKey, deviceId, sourceType, title,
          canonicalUrl, urlHash, contentSha256, versionNumber, parentClipId,
          selectionExcerpt, hasImage, mimeType, effectiveSize, uploadSessionId, effectiveFileId,
          JSON.stringify(tags), category, initialStatus, v, now,
        ),
      ],
    );
    const created = await firstRow(db, "SELECT * FROM task83_clips WHERE id = ?1 AND user_id = ?2", [clipId, account.id]);
    return {
      created: true,
      duplicate: false,
      idempotent_replay: false,
      server_version: version,
      clip: serializeClip(created),
    };
  } catch (error) {
    // Handle concurrent cross-device duplicate or idempotency races cleanly.
    const racedIdem = await firstRow(db, "SELECT * FROM task83_clips WHERE user_id = ?1 AND idempotency_key = ?2", [account.id, idemKey]);
    if (racedIdem) {
      return { created: false, duplicate: false, idempotent_replay: true, clip: serializeClip(racedIdem) };
    }
    const racedDup = await firstRow(
      db,
      "SELECT * FROM task83_clips WHERE user_id = ?1 AND url_hash = ?2 AND content_sha256 = ?3 AND status = 'active'",
      [account.id, urlHash, contentSha256],
    );
    if (racedDup) {
      return { created: false, duplicate: true, idempotent_replay: false, clip: serializeClip(racedDup) };
    }
    throw error;
  }
}

export async function attachClipDocument(context, account, clipId, input = {}) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  if (!SAFE_ID_RE.test(clipId)) throw fail("clip_id_invalid", "剪藏标识无效", 400);
  const docId = String(input.doc_id || "").trim();
  if (!SAFE_ID_RE.test(docId)) throw fail("knowledge_invalid_id", "文档标识无效", 400);

  const clip = await firstRow(db, "SELECT * FROM task83_clips WHERE id = ?1 AND user_id = ?2", [clipId, account.id]);
  if (!clip || clip.status === "deleted") throw fail("clip_not_found", "剪藏不存在或已删除", 404);
  if (clip.status === "active" && clip.doc_id === docId) {
    return { attached: true, idempotent_replay: true, clip: serializeClip(clip) };
  }
  const doc = await firstRow(
    db,
    "SELECT id, file_id, size_bytes, mime_type, file_name FROM task48_knowledge_documents WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL",
    [docId, account.id],
  );
  if (!doc) throw fail("knowledge_document_not_found", "关联文档不存在或无权访问", 404);

  const existingActive = await firstRow(
    db,
    "SELECT * FROM task83_clips WHERE user_id = ?1 AND url_hash = ?2 AND content_sha256 = ?3 AND status = 'active' AND id != ?4",
    [account.id, clip.url_hash, clip.content_sha256, clip.id],
  );
  if (existingActive) {
    return { attached: false, duplicate: true, clip: serializeClip(existingActive) };
  }

  const nextRev = Number(clip.revision || 1) + 1;
  try {
    const { version } = await commitWithSync(
      db,
      account.id,
      "clip",
      clip.id,
      doc.id,
      "upsert",
      nextRev,
      (v, now) => ({
        id: clip.id,
        doc_id: doc.id,
        status: "active",
        size_bytes: Number(doc.size_bytes || clip.size_bytes),
        revision: nextRev,
        sync_version: v,
        updated_at: now,
      }),
      (v, now) => [
        db.prepare(
          `UPDATE task83_clips
           SET doc_id = ?3, file_id = ?4, size_bytes = ?5, mime_type = ?6,
               status = 'active', revision = ?7, sync_version = ?8, updated_at = ?9
           WHERE id = ?1 AND user_id = ?2 AND status IN ('pending_upload', 'active')`,
        ).bind(clip.id, account.id, doc.id, doc.file_id || "", Number(doc.size_bytes || clip.size_bytes), doc.mime_type || clip.mime_type, nextRev, v, now),
      ],
    );
    const updated = await firstRow(db, "SELECT * FROM task83_clips WHERE id = ?1 AND user_id = ?2", [clip.id, account.id]);
    return { attached: true, duplicate: false, server_version: version, clip: serializeClip(updated) };
  } catch (error) {
    const raced = await firstRow(
      db,
      "SELECT * FROM task83_clips WHERE user_id = ?1 AND url_hash = ?2 AND content_sha256 = ?3 AND status = 'active'",
      [account.id, clip.url_hash, clip.content_sha256],
    );
    if (raced && raced.id !== clip.id) {
      return { attached: false, duplicate: true, clip: serializeClip(raced) };
    }
    throw error;
  }
}

export async function abortClipIntent(context, account, clipId) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  if (!SAFE_ID_RE.test(clipId)) throw fail("clip_id_invalid", "剪藏标识无效", 400);
  const clip = await firstRow(db, "SELECT * FROM task83_clips WHERE id = ?1 AND user_id = ?2", [clipId, account.id]);
  if (!clip) throw fail("clip_not_found", "剪藏不存在或无权访问", 404);
  if (clip.status === "deleted") return { aborted: true, idempotent_replay: true, clip_id: clip.id };
  if (clip.status !== "pending_upload") {
    throw fail("clip_cannot_abort", "已提交的剪藏请使用删除接口", 409);
  }
  if (clip.upload_session_id) {
    await abortKnowledgeUpload(context, account, clip.upload_session_id).catch(() => {});
  }
  const nextRev = Number(clip.revision || 1) + 1;
  await commitWithSync(
    db,
    account.id,
    "clip",
    clip.id,
    "",
    "delete",
    nextRev,
    { id: clip.id, status: "deleted", reason: "upload_aborted" },
    (v, now) => [
      db.prepare(
        `UPDATE task83_clips
         SET status = 'deleted', selection_excerpt = '', canonical_url = '',
             upload_session_id = '', revision = ?3, sync_version = ?4, deleted_at = ?5, updated_at = ?5
         WHERE id = ?1 AND user_id = ?2 AND status = 'pending_upload'`,
      ).bind(clip.id, account.id, nextRev, v, now),
    ],
  );
  return { aborted: true, clip_id: clip.id };
}

export async function listClips(context, account, query = {}) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  const limit = Math.max(1, Math.min(100, Number(query.limit || 50)));
  const offset = Math.max(0, Number(query.offset || 0));
  const includeDeleted = query.include_deleted === "1" || query.include_deleted === true;
  const clauses = ["c.user_id = ?1"];
  const params = [account.id];
  if (!includeDeleted) clauses.push("c.status != 'deleted'");
  if (query.status && ["pending_upload", "active", "deleted"].includes(query.status)) {
    params.push(query.status);
    clauses.push(`c.status = ?${params.length}`);
  }
  if (query.favorite === "1") clauses.push("c.favorite = 1");
  if (query.archived === "1") clauses.push("c.archived = 1");
  else if (query.archived === "0") clauses.push("c.archived = 0");
  if (query.category) {
    params.push(cleanClipText(query.category, MAX_CATEGORY_LEN));
    clauses.push(`c.category = ?${params.length}`);
  }
  if (query.tag) {
    const tagNorm = cleanClipText(String(query.tag).normalize("NFKC"), MAX_TAG_LEN).toLowerCase();
    params.push(tagNorm);
    clauses.push(`EXISTS (SELECT 1 FROM json_each(c.tags_json) je WHERE lower(je.value) = ?${params.length})`);
  }
  const where = clauses.join(" AND ");
  const totalRow = await firstRow(db, `SELECT COUNT(*) AS count FROM task83_clips c WHERE ${where}`, params);
  const rows = await allRows(
    db,
    `SELECT c.*, n.body AS note_body, n.revision AS note_revision
     FROM task83_clips c
     LEFT JOIN task83_clip_notes n ON n.document_id = c.doc_id
     WHERE ${where}
     ORDER BY c.updated_at DESC, c.id DESC
     LIMIT ?${params.length + 1} OFFSET ?${params.length + 2}`,
    [...params, limit, offset],
  );
  const serverVersion = await ensureSyncState(db, account.id);
  return {
    total: Number(totalRow?.count || 0),
    server_version: serverVersion,
    clips: rows.map((r) => serializeClip(r, r.doc_id ? { body: r.note_body, revision: r.note_revision } : null)),
  };
}

export async function getClipDetail(context, account, clipId) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  if (!SAFE_ID_RE.test(clipId)) throw fail("clip_id_invalid", "剪藏标识无效", 400);
  const clip = await firstRow(db, "SELECT * FROM task83_clips WHERE id = ?1 AND user_id = ?2", [clipId, account.id]);
  if (!clip) throw fail("clip_not_found", "剪藏不存在或无权访问", 404);
  let doc = null;
  let note = null;
  if (clip.doc_id) {
    const docRow = await firstRow(
      db,
      "SELECT * FROM task48_knowledge_documents WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL",
      [clip.doc_id, account.id],
    );
    if (docRow) doc = serializeKnowledgeDocument(docRow);
    const noteRow = await firstRow(
      db,
      "SELECT body, revision FROM task83_clip_notes WHERE document_id = ?1",
      [clip.doc_id],
    );
    if (noteRow) note = noteRow;
  }
  const annotations = await allRows(
    db,
    "SELECT * FROM task83_clip_annotations WHERE user_id = ?1 AND clip_id = ?2 AND status = 'active' ORDER BY created_at ASC",
    [account.id, clip.id],
  );
  const versionCount = clip.url_hash
    ? Number((await firstRow(
      db,
      "SELECT COUNT(*) AS count FROM task83_clips WHERE user_id = ?1 AND url_hash = ?2 AND status != 'deleted'",
      [account.id, clip.url_hash],
    ))?.count || 1)
    : 1;
  return {
    clip: serializeClip(clip, note),
    document: doc,
    annotations: annotations.map(serializeAnnotation),
    version_count: versionCount,
  };
}

export async function listClipVersions(context, account, clipId) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  if (!SAFE_ID_RE.test(clipId)) throw fail("clip_id_invalid", "剪藏标识无效", 400);
  const clip = await firstRow(db, "SELECT * FROM task83_clips WHERE id = ?1 AND user_id = ?2", [clipId, account.id]);
  if (!clip) throw fail("clip_not_found", "剪藏不存在或无权访问", 404);
  if (!clip.url_hash) {
    return { canonical_url: clip.canonical_url, versions: [serializeClip(clip)] };
  }
  const rows = await allRows(
    db,
    `SELECT * FROM task83_clips
     WHERE user_id = ?1 AND url_hash = ?2 AND status != 'deleted'
     ORDER BY version_number DESC, created_at DESC`,
    [account.id, clip.url_hash],
  );
  return {
    canonical_url: clip.status === "deleted" ? "" : clip.canonical_url,
    versions: rows.map((r) => serializeClip(r)),
  };
}

export async function updateClipMeta(context, account, clipId, input = {}) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  if (!SAFE_ID_RE.test(clipId)) throw fail("clip_id_invalid", "剪藏标识无效", 400);
  const expectedRevision = input.expected_revision;
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1) {
    throw fail("clip_revision_required", "需要提供当前剪藏版本号 expected_revision", 400);
  }
  const clip = await firstRow(db, "SELECT * FROM task83_clips WHERE id = ?1 AND user_id = ?2", [clipId, account.id]);
  if (!clip || clip.status === "deleted") throw fail("clip_not_found", "剪藏不存在或已删除", 404);
  if (Number(clip.revision) !== expectedRevision) {
    throw fail("clip_version_conflict", "剪藏已在另一设备更新，请刷新后合并", 409, {
      current: serializeClip(clip),
    });
  }
  const title = input.title !== undefined ? (cleanClipText(input.title, MAX_TITLE_LEN) || clip.title) : clip.title;
  const tags = input.tags !== undefined ? normalizeTags(input.tags) : parseJsonArray(clip.tags_json);
  const category = input.category !== undefined ? cleanClipText(input.category, MAX_CATEGORY_LEN) : clip.category;
  const favorite = input.favorite !== undefined ? (input.favorite ? 1 : 0) : clip.favorite;
  const archived = input.archived !== undefined ? (input.archived ? 1 : 0) : clip.archived;
  let progress = Number(clip.reading_progress || 0);
  if (input.reading_progress !== undefined) {
    if (!Number.isSafeInteger(input.reading_progress) || input.reading_progress < 0 || input.reading_progress > 100) {
      throw fail("clip_progress_invalid", "阅读进度须为 0-100 的整数", 400);
    }
    progress = input.reading_progress;
  }
  const lastChunkId = input.last_chunk_id !== undefined ? cleanClipText(input.last_chunk_id, 128) : clip.last_chunk_id;
  const lastReadAt = (input.reading_progress !== undefined || input.last_chunk_id !== undefined)
    ? nowIso()
    : clip.last_read_at;
  const nextRev = expectedRevision + 1;

  const { version } = await commitWithSync(
    db,
    account.id,
    "clip",
    clip.id,
    clip.doc_id || "",
    "upsert",
    nextRev,
    (v, now) => ({
      id: clip.id,
      doc_id: clip.doc_id || null,
      title,
      tags,
      category,
      favorite: Boolean(favorite),
      archived: Boolean(archived),
      reading_progress: progress,
      last_chunk_id: lastChunkId,
      last_read_at: lastReadAt,
      status: clip.status,
      revision: nextRev,
      sync_version: v,
      updated_at: now,
    }),
    (v, now) => [
      db.prepare(
        `UPDATE task83_clips
         SET title = ?3, tags_json = ?4, category = ?5, favorite = ?6, archived = ?7,
             reading_progress = ?8, last_chunk_id = ?9, last_read_at = ?10,
             revision = ?11, sync_version = ?12, updated_at = ?13
         WHERE id = ?1 AND user_id = ?2 AND revision = ?14 AND status != 'deleted'`,
      ).bind(
        clip.id, account.id, title, JSON.stringify(tags), category, favorite, archived,
        progress, lastChunkId, lastReadAt, nextRev, v, now, expectedRevision,
      ),
    ],
  );
  const updated = await firstRow(db, "SELECT * FROM task83_clips WHERE id = ?1 AND user_id = ?2", [clip.id, account.id]);
  if (Number(updated?.revision) !== nextRev) {
    throw fail("clip_version_conflict", "剪藏已在另一设备更新，请刷新后合并", 409, { current: serializeClip(updated) });
  }
  return { server_version: version, clip: serializeClip(updated) };
}

export async function deleteClip(context, account, clipId, { deleteDocument = false } = {}) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  if (!SAFE_ID_RE.test(clipId)) throw fail("clip_id_invalid", "剪藏标识无效", 400);
  const clip = await firstRow(db, "SELECT * FROM task83_clips WHERE id = ?1 AND user_id = ?2", [clipId, account.id]);
  if (!clip) throw fail("clip_not_found", "剪藏不存在或无权访问", 404);
  if (clip.status === "deleted") {
    return { deleted: true, idempotent_replay: true, clip_id: clip.id };
  }
  let docDeleteResult = null;
  if (deleteDocument && clip.doc_id) {
    docDeleteResult = await deleteKnowledgeDocument(context, account, clip.doc_id).catch((err) => {
      if (err?.status === 404) return { deleted: true, already_deleted: true };
      throw err;
    });
  }
  const refreshed = await firstRow(db, "SELECT * FROM task83_clips WHERE id = ?1 AND user_id = ?2", [clip.id, account.id]);
  if (refreshed && refreshed.status !== "deleted") {
    const nextRev = Number(refreshed.revision || 1) + 1;
    await commitWithSync(
      db,
      account.id,
      "clip",
      refreshed.id,
      refreshed.doc_id || "",
      "delete",
      nextRev,
      { id: refreshed.id, doc_id: refreshed.doc_id || null, status: "deleted", reason: "user_deleted" },
      (v, now) => [
        db.prepare(
          `UPDATE task83_clips
           SET status = 'deleted', selection_excerpt = '', canonical_url = '', tags_json = '[]', category = '',
               revision = ?3, sync_version = ?4, deleted_at = ?5, updated_at = ?5
           WHERE id = ?1 AND user_id = ?2 AND status != 'deleted'`,
        ).bind(refreshed.id, account.id, nextRev, v, now),
        db.prepare(
          `UPDATE task83_clip_annotations
           SET status = 'deleted', quote_text = '', note_body = '',
               revision = revision + 1, sync_version = ?3, deleted_at = ?4, updated_at = ?4
           WHERE user_id = ?2 AND clip_id = ?1 AND status != 'deleted'`,
        ).bind(refreshed.id, account.id, v, now),
      ],
    );
  }
  if (refreshed?.doc_id && deleteDocument) {
    await runSql(db, "DELETE FROM task83_clip_notes WHERE document_id = ?1", [refreshed.doc_id]).catch(() => {});
  }
  return {
    deleted: true,
    clip_id: clip.id,
    document_deleted: Boolean(docDeleteResult?.deleted),
  };
}

export async function exportClip(context, account, clipId, format = "json") {
  const detail = await getClipDetail(context, account, clipId);
  if (detail.clip.status === "deleted") throw fail("clip_not_found", "已删除的剪藏无法导出", 404);
  if (format === "md" || format === "markdown") {
    const lines = [
      `# ${detail.clip.title}`,
      "",
      detail.clip.canonical_url ? `- 来源：${detail.clip.canonical_url}` : "",
      `- 版本：v${detail.clip.version_number}`,
      detail.clip.tags.length ? `- 标签：${detail.clip.tags.join(", ")}` : "",
      detail.clip.category ? `- 分类：${detail.clip.category}` : "",
      detail.clip.selection_excerpt ? `\n## 选区摘要\n\n${detail.clip.selection_excerpt}` : "",
      detail.clip.clip_note?.body ? `\n## 私人笔记\n\n${detail.clip.clip_note.body}` : "",
      detail.annotations.length
        ? `\n## 标注\n\n${detail.annotations.map((a) => `- [${a.color}] ${a.quote_text}${a.note_body ? ` — ${a.note_body}` : ""}`).join("\n")}`
        : "",
    ].filter(Boolean);
    return { format: "markdown", content: lines.join("\n") };
  }
  return { format: "json", ...detail };
}

export async function upsertClipAnnotation(context, account, clipId, input = {}, annotationId = null) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  if (!SAFE_ID_RE.test(clipId)) throw fail("clip_id_invalid", "剪藏标识无效", 400);
  const clip = await firstRow(db, "SELECT * FROM task83_clips WHERE id = ?1 AND user_id = ?2", [clipId, account.id]);
  if (!clip || clip.status === "deleted") throw fail("clip_not_found", "剪藏不存在或已删除", 404);

  const quoteText = cleanClipText(input.quote_text, MAX_QUOTE_LEN);
  const noteBody = cleanClipText(input.note_body, MAX_NOTE_LEN);
  if (!quoteText && !noteBody) throw fail("clip_annotation_empty", "标注引文或笔记不能同时为空", 400);
  const color = String(input.color || "yellow").trim();
  if (!ALLOWED_COLORS.has(color)) throw fail("clip_annotation_color_invalid", "标注颜色无效", 400);
  const chunkId = cleanClipText(input.chunk_id, 128);
  const charStart = Number(input.char_start ?? 0);
  const charEnd = Number(input.char_end ?? 0);
  if (!Number.isSafeInteger(charStart) || !Number.isSafeInteger(charEnd) || charStart < 0 || charEnd < charStart) {
    throw fail("clip_annotation_range_invalid", "标注字符范围无效", 400);
  }

  if (annotationId) {
    if (!SAFE_ID_RE.test(annotationId)) throw fail("clip_annotation_id_invalid", "标注标识无效", 400);
    const expectedRevision = input.expected_revision;
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1) {
      throw fail("clip_revision_required", "需要提供当前标注版本号 expected_revision", 400);
    }
    const existing = await firstRow(
      db,
      "SELECT * FROM task83_clip_annotations WHERE id = ?1 AND clip_id = ?2 AND user_id = ?3",
      [annotationId, clip.id, account.id],
    );
    if (!existing || existing.status === "deleted") throw fail("clip_annotation_not_found", "标注不存在或已删除", 404);
    if (Number(existing.revision) !== expectedRevision) {
      throw fail("clip_annotation_conflict", "标注已在另一设备更新", 409, { current: serializeAnnotation(existing) });
    }
    const nextRev = expectedRevision + 1;
    const { version } = await commitWithSync(
      db,
      account.id,
      "annotation",
      annotationId,
      clip.doc_id || "",
      "upsert",
      nextRev,
      (v, now) => ({
        id: annotationId,
        clip_id: clip.id,
        doc_id: clip.doc_id || null,
        chunk_id: chunkId,
        quote_text: quoteText,
        note_body: noteBody,
        color,
        char_start: charStart,
        char_end: charEnd,
        status: "active",
        revision: nextRev,
        sync_version: v,
        updated_at: now,
      }),
      (v, now) => [
        db.prepare(
          `UPDATE task83_clip_annotations
           SET chunk_id = ?4, quote_text = ?5, note_body = ?6, color = ?7,
               char_start = ?8, char_end = ?9, revision = ?10, sync_version = ?11, updated_at = ?12
           WHERE id = ?1 AND clip_id = ?2 AND user_id = ?3 AND revision = ?13 AND status = 'active'`,
        ).bind(annotationId, clip.id, account.id, chunkId, quoteText, noteBody, color, charStart, charEnd, nextRev, v, now, expectedRevision),
      ],
    );
    const updated = await firstRow(db, "SELECT * FROM task83_clip_annotations WHERE id = ?1 AND user_id = ?2", [annotationId, account.id]);
    if (Number(updated?.revision) !== nextRev) {
      throw fail("clip_annotation_conflict", "标注已在另一设备更新", 409, { current: serializeAnnotation(updated) });
    }
    return { server_version: version, annotation: serializeAnnotation(updated) };
  }

  const newId = `ann_${crypto.randomUUID().replace(/-/g, "")}`;
  const { version } = await commitWithSync(
    db,
    account.id,
    "annotation",
    newId,
    clip.doc_id || "",
    "upsert",
    1,
    (v, now) => ({
      id: newId,
      clip_id: clip.id,
      doc_id: clip.doc_id || null,
      chunk_id: chunkId,
      quote_text: quoteText,
      note_body: noteBody,
      color,
      char_start: charStart,
      char_end: charEnd,
      status: "active",
      revision: 1,
      sync_version: v,
      updated_at: now,
    }),
    (v, now) => [
      db.prepare(
        `INSERT INTO task83_clip_annotations (
          id, user_id, clip_id, doc_id, chunk_id, quote_text, note_body, color,
          char_start, char_end, revision, sync_version, status, created_at, updated_at
        ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,1,?11,'active',?12,?12)`,
      ).bind(newId, account.id, clip.id, clip.doc_id || null, chunkId, quoteText, noteBody, color, charStart, charEnd, v, now),
    ],
  );
  const created = await firstRow(db, "SELECT * FROM task83_clip_annotations WHERE id = ?1 AND user_id = ?2", [newId, account.id]);
  return { server_version: version, annotation: serializeAnnotation(created) };
}

export async function deleteClipAnnotation(context, account, clipId, annotationId) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  if (!SAFE_ID_RE.test(clipId) || !SAFE_ID_RE.test(annotationId)) {
    throw fail("clip_annotation_id_invalid", "标注标识无效", 400);
  }
  const existing = await firstRow(
    db,
    "SELECT * FROM task83_clip_annotations WHERE id = ?1 AND clip_id = ?2 AND user_id = ?3",
    [annotationId, clipId, account.id],
  );
  if (!existing) throw fail("clip_annotation_not_found", "标注不存在或无权访问", 404);
  if (existing.status === "deleted") return { deleted: true, idempotent_replay: true, annotation_id: annotationId };
  const nextRev = Number(existing.revision || 1) + 1;
  await commitWithSync(
    db,
    account.id,
    "annotation",
    annotationId,
    existing.doc_id || "",
    "delete",
    nextRev,
    { id: annotationId, clip_id: clipId, status: "deleted" },
    (v, now) => [
      db.prepare(
        `UPDATE task83_clip_annotations
         SET status = 'deleted', quote_text = '', note_body = '', revision = ?3, sync_version = ?4, deleted_at = ?5, updated_at = ?5
         WHERE id = ?1 AND user_id = ?2 AND status = 'active'`,
      ).bind(annotationId, account.id, nextRev, v, now),
    ],
  );
  return { deleted: true, annotation_id: annotationId };
}

export async function saveClipNoteWithSync(db, userId, payload) {
  const saved = await saveClipNote(db, userId, payload);
  if (!saved) return null;
  if (await hasTask83ClipsSchema(db)) {
    await commitWithSync(
      db,
      userId,
      "note",
      payload.id,
      payload.id,
      "upsert",
      saved.revision,
      (v, now) => ({
        doc_id: payload.id,
        body: payload.body,
        revision: saved.revision,
        sync_version: v,
        updated_at: now,
      }),
      () => [],
    ).catch(() => {});
  }
  return saved;
}

export async function searchClips(context, account, params = {}) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  const q = cleanClipText(params.q || "", 160);
  const limit = Math.max(1, Math.min(50, Number(params.limit || 20)));
  const offset = Math.max(0, Number(params.offset || 0));

  let ftsHits = [];
  let ftsDocIds = null;
  if (q) {
    try {
      const fts = await searchKnowledgeDocuments(context, account, { query: q, limit: 50, offset: 0 });
      ftsHits = (fts.hits || []).filter((h) => CLIP_FILENAME_RE.test(h.file_name || ""));
      ftsDocIds = new Set(ftsHits.map((h) => h.doc_id));
    } catch {
      ftsDocIds = new Set();
    }
  }

  const list = await listClips(context, account, {
    tag: params.tag || "",
    category: params.category || "",
    favorite: params.favorite || "",
    archived: params.archived || "",
    limit: 100,
    offset: 0,
  });

  const qLower = q.toLowerCase();
  const matched = [];
  for (const clip of list.clips) {
    if (!q) {
      matched.push({ clip, matches: ["filter"] });
      continue;
    }
    const matches = [];
    if (clip.doc_id && ftsDocIds?.has(clip.doc_id)) matches.push("content");
    if (clip.title.toLowerCase().includes(qLower)) matches.push("title");
    if (clip.selection_excerpt.toLowerCase().includes(qLower)) matches.push("selection");
    if (clip.tags.some((t) => t.toLowerCase().includes(qLower))) matches.push("tag");
    if (clip.clip_note?.body?.toLowerCase().includes(qLower)) matches.push("note");
    if (matches.length) {
      matched.push({
        clip,
        matches,
        snippets: ftsHits.filter((h) => h.doc_id === clip.doc_id).slice(0, 3),
      });
    }
  }
  return {
    query: q,
    total: matched.length,
    results: matched.slice(offset, offset + limit),
  };
}

export async function pullClipSync(context, account, sinceRaw = 0, limitRaw = 50) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  const since = Number(sinceRaw || 0);
  if (!Number.isSafeInteger(since) || since < 0) {
    throw fail("clip_sync_cursor_invalid", "同步游标无效", 400);
  }
  const limit = Math.max(1, Math.min(TASK83_CLIP_SYNC_MAX_PAGE, Number(limitRaw || 50)));
  const serverVersion = await ensureSyncState(db, account.id);
  if (since > serverVersion) {
    throw fail("sync_cursor_ahead", "客户端同步游标领先服务端，请重新拉取", 409, { server_version: serverVersion });
  }
  const rows = await allRows(
    db,
    `SELECT version, entity_type, entity_id, doc_id, operation, revision, payload_json, created_at
     FROM task83_clip_sync_changes
     WHERE user_id = ?1 AND version > ?2
     ORDER BY version ASC LIMIT ?3`,
    [account.id, since, limit],
  );
  const changes = rows.map((r) => ({
    version: Number(r.version),
    entity_type: r.entity_type,
    entity_id: r.entity_id,
    doc_id: r.doc_id || null,
    operation: r.operation,
    revision: Number(r.revision),
    payload: parseJsonObject(r.payload_json),
    created_at: r.created_at,
  }));
  const nextSince = changes.length ? changes.at(-1).version : since;
  return {
    server_version: serverVersion,
    next_since: nextSince,
    has_more: nextSince < serverVersion,
    changes,
    offline_caveat: "Offline devices receive remote revocations and tombstones on the next online sync.",
  };
}

/**
 * Offline mutation replay with per-operation idempotency and optimistic concurrency checks.
 * Never silently overwrites concurrent cross-device edits.
 */
export async function pushClipSync(context, account, input = {}) {
  const db = context.env.WYJ_DB;
  await requireSchema(db);
  const deviceId = cleanClipText(input.device_id, 80);
  const operations = Array.isArray(input.operations) ? input.operations : [];
  if (operations.length > TASK83_CLIP_SYNC_MAX_OPS) {
    throw fail("clip_sync_too_many_ops", `单次同步最多 ${TASK83_CLIP_SYNC_MAX_OPS} 条操作`, 413);
  }
  const since = input.since_version !== undefined ? Number(input.since_version) : 0;
  const results = [];

  for (const op of operations) {
    const operationId = String(op?.operation_id || "").trim();
    const type = String(op?.type || "").trim();
    if (!IDEM_KEY_RE.test(operationId)) {
      results.push({ operation_id: operationId, status: "failed", code: "clip_operation_id_invalid" });
      continue;
    }
    const digest = await sha256Hex(stableJson({ type, entity_id: op.entity_id || "", base_revision: op.base_revision ?? 0, payload: op.payload || {} }));
    const existingReceipt = await firstRow(
      db,
      "SELECT payload_digest, result_version, result_json FROM task83_clip_sync_operations WHERE user_id = ?1 AND operation_id = ?2",
      [account.id, operationId],
    );
    if (existingReceipt) {
      if (existingReceipt.payload_digest !== digest) {
        results.push({ operation_id: operationId, status: "conflict", code: "clip_operation_conflict" });
      } else {
        results.push({ operation_id: operationId, status: "applied", idempotent_replay: true, server_version: Number(existingReceipt.result_version), ...parseJsonObject(existingReceipt.result_json) });
      }
      continue;
    }

    try {
      let applied;
      if (type === "note.upsert") {
        const docId = String(op.entity_id || op.payload?.id || "").trim();
        const body = op.payload?.body;
        const baseRev = Number(op.base_revision ?? op.payload?.revision ?? 0);
        const saved = await saveClipNote(db, account.id, { id: docId, revision: baseRev, body });
        if (!saved) {
          const curNote = await firstRow(db, "SELECT body, revision FROM task83_clip_notes WHERE document_id = ?1", [docId]);
          const ownDoc = await firstRow(db, "SELECT id FROM task48_knowledge_documents WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL", [docId, account.id]);
          results.push({
            operation_id: operationId,
            status: ownDoc ? "conflict" : "failed",
            code: ownDoc ? "clip_note_conflict" : "knowledge_document_not_found",
            ...(ownDoc && curNote ? { current: { body: curNote.body, revision: Number(curNote.revision) } } : {}),
          });
          continue;
        }
        const { version } = await commitWithSync(
          db, account.id, "note", docId, docId, "upsert", saved.revision,
          (v, now) => ({ doc_id: docId, body, revision: saved.revision, sync_version: v, updated_at: now }),
          () => [],
          { operationId, deviceId, digest, result: (v) => ({ revision: saved.revision, sync_version: v }) },
        );
        applied = { revision: saved.revision, server_version: version };
      } else if (type === "clip.meta") {
        const res = await updateClipMeta(context, account, op.entity_id, {
          ...op.payload,
          expected_revision: op.base_revision,
        });
        await runSql(
          db,
          "INSERT OR IGNORE INTO task83_clip_sync_operations (user_id, operation_id, device_id, payload_digest, result_version, result_json, created_at) VALUES (?1,?2,?3,?4,?5,?6,?7)",
          [account.id, operationId, deviceId, digest, res.server_version, JSON.stringify({ revision: res.clip.revision }), nowIso()],
        );
        applied = { revision: res.clip.revision, server_version: res.server_version };
      } else if (type === "clip.delete") {
        const res = await deleteClip(context, account, op.entity_id, { deleteDocument: Boolean(op.payload?.delete_document) });
        const sv = await ensureSyncState(db, account.id);
        await runSql(
          db,
          "INSERT OR IGNORE INTO task83_clip_sync_operations (user_id, operation_id, device_id, payload_digest, result_version, result_json, created_at) VALUES (?1,?2,?3,?4,?5,?6,?7)",
          [account.id, operationId, deviceId, digest, sv, JSON.stringify({ deleted: true }), nowIso()],
        );
        applied = { deleted: true, server_version: sv };
      } else if (type === "annotation.upsert") {
        const res = await upsertClipAnnotation(context, account, op.payload?.clip_id || "", { ...op.payload, expected_revision: op.base_revision }, op.entity_id || null);
        await runSql(
          db,
          "INSERT OR IGNORE INTO task83_clip_sync_operations (user_id, operation_id, device_id, payload_digest, result_version, result_json, created_at) VALUES (?1,?2,?3,?4,?5,?6,?7)",
          [account.id, operationId, deviceId, digest, res.server_version, JSON.stringify({ annotation_id: res.annotation.id, revision: res.annotation.revision }), nowIso()],
        );
        applied = { annotation_id: res.annotation.id, revision: res.annotation.revision, server_version: res.server_version };
      } else if (type === "annotation.delete") {
        const res = await deleteClipAnnotation(context, account, op.payload?.clip_id || "", op.entity_id || "");
        const sv = await ensureSyncState(db, account.id);
        await runSql(
          db,
          "INSERT OR IGNORE INTO task83_clip_sync_operations (user_id, operation_id, device_id, payload_digest, result_version, result_json, created_at) VALUES (?1,?2,?3,?4,?5,?6,?7)",
          [account.id, operationId, deviceId, digest, sv, JSON.stringify({ deleted: true }), nowIso()],
        );
        applied = { deleted: true, server_version: sv };
      } else {
        results.push({ operation_id: operationId, status: "failed", code: "clip_operation_type_invalid" });
        continue;
      }
      results.push({ operation_id: operationId, status: "applied", ...applied });
    } catch (error) {
      results.push({
        operation_id: operationId,
        status: error?.status === 409 ? "conflict" : "failed",
        code: error?.code || "clip_operation_failed",
        ...(error?.details ? { details: error.details } : {}),
      });
    }
  }

  const delta = await pullClipSync(context, account, since, TASK83_CLIP_SYNC_MAX_PAGE);
  return {
    operation_results: results,
    ...delta,
  };
}
