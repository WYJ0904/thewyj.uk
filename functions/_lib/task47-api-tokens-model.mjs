import { sha256Hex } from "./cloudflare-foundation.mjs";

export const TASK47_SCHEMA_VERSION = "1";
export const TASK47_API_VERSION = "1";
export const TASK47_SUPPORTED_API_VERSIONS = Object.freeze(["1"]);
export const TASK47_TOKEN_PREFIX = "aeris_pat_";
export const TASK47_LOG_RETENTION_DAYS = 14;
export const TASK47_USAGE_RETENTION_DAYS = 35;

export const TASK47_SCOPES = Object.freeze({
  "tools:read": Object.freeze({
    scope: "tools:read",
    endpoint: "GET /api/v1/tools",
    entitlement: null,
    sensitivity: "low",
    label_zh: "读取在线工具目录",
    label_en: "Read tool directory",
    label_ja: "ツール一覧の読み取り",
  }),
  "favorites:read": Object.freeze({
    scope: "favorites:read",
    endpoint: "GET /api/v1/favorites",
    entitlement: "tools_access",
    sensitivity: "low",
    label_zh: "读取本人收藏工具",
    label_en: "Read your favorite tools",
    label_ja: "お気に入りツールの読み取り",
  }),
});

export const TASK47_SCOPE_LIST = Object.freeze(Object.keys(TASK47_SCOPES));
export const TASK47_SCOPE_SET = new Set(TASK47_SCOPE_LIST);

export const TASK47_ALLOWED_EXPIRY_DAYS = Object.freeze([7, 30, 90, 365]);
export const TASK47_FORBIDDEN_QUERY_CREDENTIAL_KEYS = new Set([
  "token",
  "access_token",
  "api_key",
  "apikey",
  "key",
  "auth",
  "session",
  "bearer",
  "secret",
]);

const TOKEN_ID_PATTERN = /^pat_[a-f0-9-]{36}$/i;
const RAW_TOKEN_PATTERN = /^aeris_pat_[A-Za-z0-9_-]{32,128}$/;

export class Task47Error extends Error {
  constructor(message, status = 400, code = "task47_error", retryable = false, details = null, headers = {}) {
    super(message);
    this.name = "Task47Error";
    this.status = status;
    this.code = code;
    this.retryable = retryable;
    this.details = details;
    this.headers = headers;
  }
}

export function isoNow(date = new Date()) {
  return (date instanceof Date ? date : new Date(date)).toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function utcDateKey(date = new Date()) {
  return (date instanceof Date ? date : new Date(date)).toISOString().slice(0, 10);
}

export function secondsUntilUtcMidnight(date = new Date()) {
  const now = date instanceof Date ? date : new Date(date);
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  return Math.max(1, Math.ceil((next - now.getTime()) / 1000));
}

function clampInt(value, fallback, min, max) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export function task47Limits(env = {}) {
  const accountRateLimitPerMin = clampInt(env.TASK47_API_ACCOUNT_RATE_LIMIT, 30, 2, 600);
  const tokenRateLimitPerMin = clampInt(env.TASK47_API_TOKEN_RATE_LIMIT, 20, 1, 600);
  const rateWindowSeconds = clampInt(env.TASK47_API_RATE_WINDOW_SECONDS, 60, 10, 300);
  const accountDailyQuota = clampInt(env.TASK47_API_ACCOUNT_DAILY_QUOTA, 500, 2, 100_000);
  const tokenDailyQuota = clampInt(env.TASK47_API_TOKEN_DAILY_QUOTA, 300, 1, 100_000);
  const maxTokensPerUser = clampInt(env.TASK47_API_TOKEN_LIMIT_PER_USER, 10, 1, 20);
  return {
    accountRateLimitPerMin,
    tokenRateLimitPerMin,
    rateWindowSeconds,
    accountDailyQuota,
    tokenDailyQuota,
    maxTokensPerUser,
  };
}

function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function generateApiToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return `${TASK47_TOKEN_PREFIX}${bytesToBase64Url(bytes)}`;
}

export function maskApiToken(token) {
  const raw = String(token || "");
  if (raw.length < 24) return `${TASK47_TOKEN_PREFIX}****`;
  return `${raw.slice(0, 16)}...${raw.slice(-4)}`;
}

export async function hashApiToken(token) {
  const raw = String(token || "");
  return `sha256$${await sha256Hex(`aeris_pat_v1:${raw}`)}`;
}

export function isValidRawTokenFormat(token) {
  return RAW_TOKEN_PATTERN.test(String(token || ""));
}

export function cleanTokenId(value) {
  const id = String(value || "").trim();
  if (!TOKEN_ID_PATTERN.test(id)) {
    throw new Task47Error("Token 标识无效", 400, "api_token_id_invalid");
  }
  return id;
}

export function validateTokenName(value) {
  const name = String(value ?? "").trim();
  if (!name) throw new Task47Error("请输入 Token 名称", 400, "api_token_name_required");
  if ([...name].length > 64) throw new Task47Error("Token 名称不能超过 64 个字符", 400, "api_token_name_too_long");
  if (/[\x00-\x1f\x7f]/.test(name)) {
    throw new Task47Error("Token 名称包含无效控制字符", 400, "api_token_name_invalid");
  }
  return name;
}

export function validateTokenScopes(value) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Task47Error("请至少选择一个只读 Scope", 400, "api_token_scopes_required");
  }
  const unique = [];
  for (const raw of value) {
    const scope = String(raw ?? "").trim();
    if (!TASK47_SCOPE_SET.has(scope)) {
      throw new Task47Error(`不支持的 Scope: ${scope || "empty"}`, 400, "api_token_scope_invalid");
    }
    if (!unique.includes(scope)) unique.push(scope);
  }
  return unique;
}

export function resolveTokenExpiry(expiresInDays, now = new Date()) {
  if (expiresInDays === null || expiresInDays === undefined || expiresInDays === "" || expiresInDays === 0) {
    if (expiresInDays === null || expiresInDays === "never") return null;
    if (expiresInDays === undefined || expiresInDays === "") {
      return isoNow(new Date(now.getTime() + 30 * 86_400_000));
    }
    throw new Task47Error("到期天数必须在 1 至 365 天之间，或设为永不过期", 400, "api_token_expiry_invalid");
  }
  const parsed = Number(expiresInDays);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 365) {
    throw new Task47Error("到期天数必须在 1 至 365 天之间", 400, "api_token_expiry_invalid");
  }
  return isoNow(new Date(now.getTime() + parsed * 86_400_000));
}

export function computeEffectiveTokenStatus(row, nowIsoStr = isoNow()) {
  if (!row) return "revoked";
  if (row.status === "revoked" || row.revoked_at) return "revoked";
  if (row.expires_at && String(row.expires_at) <= nowIsoStr) return "expired";
  return "active";
}

export function publicTokenMetadata(row, todayCount = 0, nowIsoStr = isoNow()) {
  let scopes = [];
  try {
    const parsed = JSON.parse(String(row.scopes_json || "[]"));
    if (Array.isArray(parsed)) scopes = parsed.filter((s) => TASK47_SCOPE_SET.has(s));
  } catch (_) {
    scopes = [];
  }
  return {
    id: String(row.id || ""),
    name: String(row.name || ""),
    token_prefix: String(row.token_prefix || ""),
    scopes,
    status: computeEffectiveTokenStatus(row, nowIsoStr),
    expires_at: row.expires_at ? String(row.expires_at) : null,
    revoked_at: row.revoked_at ? String(row.revoked_at) : null,
    revoke_reason: String(row.revoke_reason || ""),
    last_used_at: row.last_used_at ? String(row.last_used_at) : null,
    requests_today: Number(todayCount || 0),
    created_at: String(row.created_at || ""),
    updated_at: String(row.updated_at || ""),
  };
}

export function redactRequestId(value) {
  return String(value || "").replace(/[^A-Za-z0-9._:-]/g, "").slice(0, 80);
}

export function normalizeApiVersionHeader(request) {
  const raw = request.headers.get("X-Aeris-API-Version");
  if (raw === null || raw.trim() === "") return TASK47_API_VERSION;
  const cleaned = raw.trim().toLowerCase().replace(/^v/, "");
  if (!TASK47_SUPPORTED_API_VERSIONS.includes(cleaned)) {
    throw new Task47Error(
      `不支持的 API 版本 (${raw.trim()})，当前仅支持 v1`,
      400,
      "unsupported_api_version",
      false,
      { supported_versions: [...TASK47_SUPPORTED_API_VERSIONS], current_version: TASK47_API_VERSION },
    );
  }
  return cleaned;
}

export function extractStrictBearerToken(request, url) {
  for (const key of url.searchParams.keys()) {
    if (TASK47_FORBIDDEN_QUERY_CREDENTIAL_KEYS.has(key.toLowerCase())) {
      throw new Task47Error(
        "不允许通过 URL 查询参数传递凭据，请改用 Authorization: Bearer <token> 请求头",
        400,
        "query_token_forbidden",
      );
    }
  }

  const authHeader = String(request.headers.get("Authorization") || "").trim();
  if (!authHeader) {
    const hasCookie = Boolean(String(request.headers.get("Cookie") || "").trim());
    throw new Task47Error(
      hasCookie
        ? "第三方 API 仅接受 Authorization: Bearer Token，不接受 Cookie 会话"
        : "缺少 Authorization: Bearer Token 请求头",
      401,
      hasCookie ? "cookie_auth_not_accepted" : "bearer_token_required",
      false,
      null,
      { "WWW-Authenticate": 'Bearer realm="Aeris API v1"' },
    );
  }

  const match = /^Bearer\s+([^\s]+)$/i.exec(authHeader);
  if (!match) {
    throw new Task47Error(
      "Authorization 请求头格式无效，必须使用 Bearer <token>",
      401,
      "api_token_invalid",
      false,
      null,
      { "WWW-Authenticate": 'Bearer realm="Aeris API v1", error="invalid_token"' },
    );
  }
  const rawToken = match[1].trim();
  if (!isValidRawTokenFormat(rawToken)) {
    throw new Task47Error(
      "API Token 格式无效或不受支持",
      401,
      "api_token_invalid",
      false,
      null,
      { "WWW-Authenticate": 'Bearer realm="Aeris API v1", error="invalid_token"' },
    );
  }
  return rawToken;
}

export function v1VersionHeaders(extra = {}) {
  return {
    "X-API-Version": TASK47_API_VERSION,
    "X-API-Deprecated": "false",
    ...extra,
  };
}
