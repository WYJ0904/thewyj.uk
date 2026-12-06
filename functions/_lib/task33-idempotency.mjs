import { sha256Hex } from "./cloudflare-foundation.mjs";

const IDEMPOTENCY_KEY_RE = /^[A-Za-z0-9_.:-]{8,120}$/;
const ensuredDatabases = new WeakSet();

export function normalizeIdempotencyKey(rawValue, createError) {
  const key = String(rawValue || "").trim();
  if (!key) return "";
  if (!IDEMPOTENCY_KEY_RE.test(key)) {
    throw createError("幂等操作标识格式无效", 400, "idempotency_key_invalid", false);
  }
  return key;
}

export function extractIdempotencyKey(request, createError) {
  const raw = request?.headers?.get?.("X-Idempotency-Key") || "";
  return normalizeIdempotencyKey(raw, createError);
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map((item) => stableJson(item)).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stableJson(value[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export async function canonicalPayloadHash(payload) {
  return sha256Hex(stableJson(payload ?? {}));
}

async function ensureIdempotencyTable(db) {
  if (!db || ensuredDatabases.has(db)) return;
  const existing = await db.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'task33_idempotency_records'",
  ).first();
  if (!existing) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS task33_idempotency_records (
      scope TEXT NOT NULL CHECK (length(scope) BETWEEN 1 AND 64),
      owner_key TEXT NOT NULL CHECK (length(owner_key) BETWEEN 1 AND 128),
      idempotency_key TEXT NOT NULL CHECK (length(idempotency_key) BETWEEN 8 AND 128),
      payload_sha256 TEXT NOT NULL CHECK (length(payload_sha256) = 64),
      resource_id TEXT NOT NULL DEFAULT '',
      status_code INTEGER NOT NULL DEFAULT 0,
      response_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (scope, owner_key, idempotency_key)
    )`).run();
    await db.prepare(
      "CREATE INDEX IF NOT EXISTS idx_task33_idempotency_created ON task33_idempotency_records (created_at)",
    ).run();
  }
  ensuredDatabases.add(db);
}

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function executeIdempotent({
  db,
  scope,
  ownerKey,
  idempotencyKey,
  payload,
  createError,
  statusCode = 200,
  run,
}) {
  const cleanKey = normalizeIdempotencyKey(idempotencyKey, createError);
  if (!cleanKey) {
    const body = await run();
    return { body, status: statusCode, replayed: false };
  }
  await ensureIdempotencyTable(db);
  const cleanScope = String(scope || "").trim().slice(0, 64);
  const cleanOwner = String(ownerKey || "").trim().slice(0, 128);
  const digest = await canonicalPayloadHash(payload);
  const now = new Date().toISOString();

  const claim = await db.prepare(`
    INSERT INTO task33_idempotency_records (
      scope, owner_key, idempotency_key, payload_sha256, resource_id, status_code, response_json, created_at, updated_at
    ) VALUES (?1, ?2, ?3, ?4, '', 0, '{}', ?5, ?5)
    ON CONFLICT(scope, owner_key, idempotency_key) DO NOTHING
  `).bind(cleanScope, cleanOwner, cleanKey, digest, now).run();

  const claimed = Number(claim?.meta?.changes ?? claim?.changes ?? 0) === 1;
  if (claimed) {
    let body;
    try {
      body = await run();
    } catch (error) {
      await db.prepare(`
        DELETE FROM task33_idempotency_records
        WHERE scope = ?1 AND owner_key = ?2 AND idempotency_key = ?3 AND status_code = 0
      `).bind(cleanScope, cleanOwner, cleanKey).run().catch(() => {});
      throw error;
    }
    const resourceId = String(body?.id || body?.feedback?.id || body?.share?.id || body?.clipboard?.code || "").slice(0, 128);
    const serialized = JSON.stringify(body ?? {});
    await db.prepare(`
      UPDATE task33_idempotency_records
      SET status_code = ?4, resource_id = ?5, response_json = ?6, updated_at = ?7
      WHERE scope = ?1 AND owner_key = ?2 AND idempotency_key = ?3
    `).bind(cleanScope, cleanOwner, cleanKey, statusCode, resourceId, serialized, new Date().toISOString()).run();
    return { body, status: statusCode, replayed: false };
  }

  let existing = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    existing = await db.prepare(`
      SELECT payload_sha256, status_code, response_json
      FROM task33_idempotency_records
      WHERE scope = ?1 AND owner_key = ?2 AND idempotency_key = ?3
    `).bind(cleanScope, cleanOwner, cleanKey).first();
    if (!existing || Number(existing.status_code || 0) > 0) break;
    await waitMs(75);
  }
  if (!existing) {
    throw createError("幂等记录状态繁忙，请稍后重试", 503, "idempotency_busy", true);
  }
  if (existing.payload_sha256 !== digest) {
    throw createError("操作标识与请求内容不匹配，已保留原记录", 409, "idempotency_conflict", false);
  }
  if (Number(existing.status_code || 0) === 0) {
    throw createError("相同请求正在处理中，请稍后重试", 409, "idempotency_in_progress", true);
  }
  let parsed = {};
  try {
    parsed = JSON.parse(existing.response_json || "{}");
  } catch (_) {
    parsed = {};
  }
  return {
    body: { ...parsed, idempotent_replay: true },
    status: Number(existing.status_code) || statusCode,
    replayed: true,
  };
}
