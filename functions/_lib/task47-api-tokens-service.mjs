import {
  classifyCloudError,
  enforceD1RateLimit,
  featureFlags,
} from "./cloudflare-foundation.mjs";
import { accountPayload } from "./task12-model.mjs";
import { enrichAccountWithTask13 } from "./task13-service.mjs";
import { hasAccountEntitlement } from "./task13-model.mjs";
import {
  TASK47_ALLOWED_EXPIRY_DAYS,
  TASK47_API_VERSION,
  TASK47_LOG_RETENTION_DAYS,
  TASK47_SCOPES,
  TASK47_SCHEMA_VERSION,
  TASK47_SCOPE_LIST,
  TASK47_SCOPE_SET,
  TASK47_USAGE_RETENTION_DAYS,
  Task47Error,
  cleanTokenId,
  computeEffectiveTokenStatus,
  extractStrictBearerToken,
  generateApiToken,
  hashApiToken,
  isoNow,
  maskApiToken,
  normalizeApiVersionHeader,
  publicTokenMetadata,
  redactRequestId,
  resolveTokenExpiry,
  secondsUntilUtcMidnight,
  task47Limits,
  utcDateKey,
  validateTokenName,
  validateTokenScopes,
} from "./task47-api-tokens-model.mjs";

async function first(db, sql, values = []) {
  if (!db?.prepare) return null;
  return await db.prepare(sql).bind(...values).first();
}

async function all(db, sql, values = []) {
  if (!db?.prepare) return [];
  const res = await db.prepare(sql).bind(...values).all();
  return Array.isArray(res?.results) ? res.results : [];
}

async function run(db, sql, values = []) {
  if (!db?.prepare) return { meta: { changes: 0 } };
  return await db.prepare(sql).bind(...values).run();
}

function changes(res) {
  return Number(res?.meta?.changes ?? res?.changes ?? 0);
}

export async function ensureTask47Schema(db) {
  if (!db?.prepare) return false;
  try {
    const row = await first(
      db,
      "SELECT value FROM task47_metadata WHERE key = 'schema_version'",
    );
    return String(row?.value || "") === TASK47_SCHEMA_VERSION;
  } catch (_) {
    return false;
  }
}

export async function requireTask47Schema(db) {
  if (!db?.prepare) {
    throw new Task47Error("开发者服务数据库暂不可用", 503, "storage_unavailable", true);
  }
  if (!(await ensureTask47Schema(db))) {
    throw new Task47Error("开发者 API 数据结构尚未就绪", 503, "task47_schema_not_ready", true);
  }
}

export async function isDeveloperApiFeatureEnabled(env, db) {
  const flags = featureFlags(env);
  if (!flags.task47DeveloperApi) {
    return { enabled: false, reason: "env_disabled" };
  }
  if (db?.prepare) {
    try {
      const row = await first(
        db,
        "SELECT enabled, kill_switch FROM task25_feature_flags WHERE flag_key = 'developer_api_read'",
      );
      if (row) {
        if (Number(row.kill_switch) === 1) return { enabled: false, reason: "kill_switch" };
        if (Number(row.enabled) !== 1) return { enabled: false, reason: "flag_disabled" };
      }
    } catch (_) {
      // Optional Task 25 table may not exist in minimal unit fixtures; env flag remains authoritative.
    }
  }
  return { enabled: true, reason: "enabled" };
}

function assertAccountOperable(account) {
  if (!account || account.deleted) {
    throw new Task47Error("账户不存在或已注销", 401, "account_deleted");
  }
  if (account.banned) {
    throw new Task47Error("账户已被封禁", 403, "account_banned");
  }
  if (Number(account.restriction_until || 0) > Date.now()) {
    throw new Task47Error("账户当前处于限制期，暂不可使用开发者 API", 403, "account_restricted");
  }
}

export async function createUserApiToken(db, env, account, payload = {}) {
  await requireTask47Schema(db);
  const feature = await isDeveloperApiFeatureEnabled(env, db);
  if (!feature.enabled) {
    throw new Task47Error("开发者 API 当前未启用", 503, "developer_api_disabled", false, { reason: feature.reason });
  }
  assertAccountOperable(account);

  const name = validateTokenName(payload.name);
  const scopes = validateTokenScopes(payload.scopes);
  const nowDate = new Date();
  const now = isoNow(nowDate);
  const expiresAt = resolveTokenExpiry(payload.expires_in_days, nowDate);
  const limits = task47Limits(env);

  const activeCountRow = await first(
    db,
    `SELECT COUNT(*) AS cnt FROM task47_api_tokens
     WHERE user_id = ?1 AND status = 'active' AND (expires_at IS NULL OR expires_at > ?2)`,
    [account.id, now],
  );
  if (Number(activeCountRow?.cnt || 0) >= limits.maxTokensPerUser) {
    throw new Task47Error(
      `每个账户最多同时保留 ${limits.maxTokensPerUser} 个有效 Token`,
      409,
      "api_token_limit_reached",
      false,
      { limit: limits.maxTokensPerUser },
    );
  }

  const rawToken = generateApiToken();
  const tokenPrefix = maskApiToken(rawToken);
  const tokenHash = await hashApiToken(rawToken);
  const tokenId = `pat_${crypto.randomUUID()}`;

  await run(
    db,
    `INSERT INTO task47_api_tokens (
      id, user_id, name, token_prefix, token_hash, scopes_json,
      status, expires_at, revoked_at, revoke_reason, last_used_at, created_at, updated_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'active', ?7, NULL, '', NULL, ?8, ?8)`,
    [tokenId, account.id, name, tokenPrefix, tokenHash, JSON.stringify(scopes), expiresAt, now],
  );

  const created = await first(
    db,
    `SELECT id, user_id, name, token_prefix, scopes_json, status, expires_at,
            revoked_at, revoke_reason, last_used_at, created_at, updated_at
     FROM task47_api_tokens WHERE id = ?1 AND user_id = ?2`,
    [tokenId, account.id],
  );

  return {
    token: publicTokenMetadata(created, 0, now),
    plaintext_token: rawToken,
    display_once: true,
  };
}

export async function revokeUserApiToken(db, account, payload = {}) {
  await requireTask47Schema(db);
  assertAccountOperable(account);
  const tokenId = cleanTokenId(payload.id);
  const reason = String(payload.reason || "user_revoked").trim().slice(0, 80) || "user_revoked";
  const now = isoNow();

  const updateRes = await run(
    db,
    `UPDATE task47_api_tokens
     SET status = 'revoked', revoked_at = ?3, revoke_reason = ?4, updated_at = ?3
     WHERE id = ?1 AND user_id = ?2 AND status = 'active'`,
    [tokenId, account.id, now, reason],
  );

  const row = await first(
    db,
    `SELECT id, user_id, name, token_prefix, scopes_json, status, expires_at,
            revoked_at, revoke_reason, last_used_at, created_at, updated_at
     FROM task47_api_tokens WHERE id = ?1 AND user_id = ?2`,
    [tokenId, account.id],
  );
  if (!row) {
    throw new Task47Error("未找到对应的 API Token", 404, "api_token_not_found");
  }

  return {
    revoked: true,
    already_revoked: changes(updateRes) === 0,
    token: publicTokenMetadata(row, 0, now),
  };
}

export async function listUserApiPortalOverview(db, env, account) {
  await requireTask47Schema(db);
  const feature = await isDeveloperApiFeatureEnabled(env, db);
  const nowDate = new Date();
  const now = isoNow(nowDate);
  const today = utcDateKey(nowDate);
  const limits = task47Limits(env);

  const [tokenRows, tokenUsageRows, accountUsageRow, logRows] = await Promise.all([
    all(
      db,
      `SELECT id, user_id, name, token_prefix, scopes_json, status, expires_at,
              revoked_at, revoke_reason, last_used_at, created_at, updated_at
       FROM task47_api_tokens
       WHERE user_id = ?1
       ORDER BY created_at DESC
       LIMIT 50`,
      [account.id],
    ),
    all(
      db,
      `SELECT token_id, request_count FROM task47_api_token_usage_daily
       WHERE user_id = ?1 AND usage_date = ?2`,
      [account.id, today],
    ),
    first(
      db,
      `SELECT request_count FROM task47_api_usage_daily WHERE user_id = ?1 AND usage_date = ?2`,
      [account.id, today],
    ),
    all(
      db,
      `SELECT id, token_id, token_prefix, endpoint, method, scope_checked,
              status_code, outcome, error_code, latency_ms, request_id, created_at
       FROM task47_api_call_logs
       WHERE user_id = ?1
       ORDER BY created_at DESC
       LIMIT 50`,
      [account.id],
    ),
  ]);

  const usageByToken = new Map(
    tokenUsageRows.map((row) => [String(row.token_id), Number(row.request_count || 0)]),
  );

  const tokens = tokenRows.map((row) =>
    publicTokenMetadata(row, usageByToken.get(String(row.id)) || 0, now),
  );

  const activeCount = tokens.filter((item) => item.status === "active").length;
  const accountRequestsToday = Number(accountUsageRow?.request_count || 0);

  return {
    api_version: TASK47_API_VERSION,
    feature,
    entitlement: {
      tools_access: hasAccountEntitlement(account, "tools_access"),
      restricted: Number(account.restriction_until || 0) > Date.now(),
    },
    limits: {
      max_active_tokens: limits.maxTokensPerUser,
      active_tokens: activeCount,
      allowed_expiry_days: [...TASK47_ALLOWED_EXPIRY_DAYS],
      rate_window_seconds: limits.rateWindowSeconds,
      account_rate_limit_per_window: limits.accountRateLimitPerMin,
      token_rate_limit_per_window: limits.tokenRateLimitPerMin,
      account_daily_quota: limits.accountDailyQuota,
      token_daily_quota: limits.tokenDailyQuota,
    },
    usage: {
      date_utc: today,
      account_requests_today: accountRequestsToday,
      account_daily_remaining: Math.max(0, limits.accountDailyQuota - accountRequestsToday),
    },
    scopes: TASK47_SCOPE_LIST.map((scopeKey) => TASK47_SCOPES[scopeKey]),
    tokens,
    logs: logRows.map((row) => ({
      id: String(row.id || ""),
      token_id: row.token_id ? String(row.token_id) : "",
      token_prefix: String(row.token_prefix || ""),
      endpoint: String(row.endpoint || ""),
      method: String(row.method || "GET"),
      scope_checked: String(row.scope_checked || ""),
      status_code: Number(row.status_code || 0),
      outcome: String(row.outcome || ""),
      error_code: String(row.error_code || ""),
      latency_ms: Number(row.latency_ms || 0),
      request_id: String(row.request_id || ""),
      created_at: String(row.created_at || ""),
    })),
    retention: {
      logs_days: TASK47_LOG_RETENTION_DAYS,
      usage_days: TASK47_USAGE_RETENTION_DAYS,
    },
  };
}

export async function recordTask47CallLog(db, entry) {
  if (!db?.prepare || !entry?.userId) return;
  try {
    await run(
      db,
      `INSERT INTO task47_api_call_logs (
        id, user_id, token_id, token_prefix, endpoint, method, scope_checked,
        status_code, outcome, error_code, latency_ms, request_id, created_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)`,
      [
        `apilog_${crypto.randomUUID()}`,
        String(entry.userId),
        entry.tokenId ? String(entry.tokenId) : null,
        String(entry.tokenPrefix || "").slice(0, 48),
        String(entry.endpoint || "").slice(0, 120),
        String(entry.method || "GET").slice(0, 10),
        String(entry.scopeChecked || "").slice(0, 64),
        Number(entry.statusCode || 200),
        String(entry.outcome || "ok").slice(0, 40),
        String(entry.errorCode || "").slice(0, 64),
        Math.max(0, Math.round(Number(entry.latencyMs || 0))),
        redactRequestId(entry.requestId || ""),
        isoNow(),
      ],
    );
  } catch (_) {
    // Logging errors must not obscure the primary API response.
  }
}

async function lookupTokenAndUserByHash(db, tokenHash) {
  const sqlWithRole = `
    SELECT
      t.id AS token_id,
      t.user_id AS token_user_id,
      t.name AS token_name,
      t.token_prefix AS token_prefix,
      t.scopes_json AS scopes_json,
      t.status AS token_status,
      t.expires_at AS expires_at,
      t.revoked_at AS revoked_at,
      u.id AS id,
      u.username AS username,
      u.role AS role,
      u.registered_at AS registered_at,
      u.last_login_at AS last_login_at,
      u.banned AS banned,
      u.permanent_ban AS permanent_ban,
      u.deleted AS deleted,
      u.created_at AS created_at,
      u.updated_at AS updated_at,
      r.role AS assigned_admin_role,
      (SELECT value FROM task12_metadata WHERE key = 'task44:' || u.id) AS restriction_until
    FROM task47_api_tokens AS t
    JOIN task12_users AS u ON u.id = t.user_id
    LEFT JOIN task18_admin_roles AS r ON r.user_id = u.id
    WHERE t.token_hash = ?1
    LIMIT 1
  `;
  try {
    return await first(db, sqlWithRole, [tokenHash]);
  } catch (error) {
    if (!/no such table:\s*task18_admin_roles/i.test(String(error?.message || error || ""))) {
      throw error;
    }
    const fallbackSql = `
      SELECT
        t.id AS token_id,
        t.user_id AS token_user_id,
        t.name AS token_name,
        t.token_prefix AS token_prefix,
        t.scopes_json AS scopes_json,
        t.status AS token_status,
        t.expires_at AS expires_at,
        t.revoked_at AS revoked_at,
        u.id AS id,
        u.username AS username,
        u.role AS role,
        u.registered_at AS registered_at,
        u.last_login_at AS last_login_at,
        u.banned AS banned,
        u.permanent_ban AS permanent_ban,
        u.deleted AS deleted,
        u.created_at AS created_at,
        u.updated_at AS updated_at,
        NULL AS assigned_admin_role,
        NULL AS restriction_until
      FROM task47_api_tokens AS t
      JOIN task12_users AS u ON u.id = t.user_id
      WHERE t.token_hash = ?1
      LIMIT 1
    `;
    return await first(db, fallbackSql, [tokenHash]);
  }
}

async function incrementDailyQuota(db, table, keyCol, keyVal, userId, dateStr, limit, nowIsoStr) {
  const sql = keyCol === "user_id"
    ? `INSERT INTO ${table} (user_id, usage_date, request_count, updated_at)
       VALUES (?1, ?2, 1, ?3)
       ON CONFLICT(user_id, usage_date) DO UPDATE SET
         request_count = ${table}.request_count + 1,
         updated_at = excluded.updated_at
       WHERE ${table}.request_count < ?4
       RETURNING request_count`
    : `INSERT INTO ${table} (token_id, user_id, usage_date, request_count, updated_at)
       VALUES (?1, ?2, ?3, 1, ?4)
       ON CONFLICT(token_id, usage_date) DO UPDATE SET
         request_count = ${table}.request_count + 1,
         updated_at = excluded.updated_at
       WHERE ${table}.request_count < ?5
       RETURNING request_count`;

  const row = keyCol === "user_id"
    ? await first(db, sql, [userId, dateStr, nowIsoStr, limit])
    : await first(db, sql, [keyVal, userId, dateStr, nowIsoStr, limit]);
  if (!row) return { allowed: false, count: limit };
  return { allowed: true, count: Number(row.request_count || 1) };
}

export async function authenticateAndAuthorizeV1Request(context, requiredScope) {
  const db = context.env?.WYJ_DB;
  const url = new URL(context.request.url);
  const requestId = context.data?.requestId || "";

  await requireTask47Schema(db);
  const feature = await isDeveloperApiFeatureEnabled(context.env, db);
  if (!feature.enabled) {
    throw new Task47Error(
      "开发者 API 当前未启用",
      503,
      "developer_api_disabled",
      false,
      { reason: feature.reason },
    );
  }

  normalizeApiVersionHeader(context.request);
  const rawToken = extractStrictBearerToken(context.request, url);
  const tokenHash = await hashApiToken(rawToken);
  const row = await lookupTokenAndUserByHash(db, tokenHash);

  if (!row) {
    throw new Task47Error(
      "API Token 无效或不存在",
      401,
      "api_token_invalid",
      false,
      null,
      { "WWW-Authenticate": 'Bearer realm="Aeris API v1", error="invalid_token"' },
    );
  }

  const nowDate = new Date();
  const now = isoNow(nowDate);
  const today = utcDateKey(nowDate);
  const endpoint = url.pathname;
  const method = context.request.method.toUpperCase();
  const logBase = {
    userId: String(row.token_user_id),
    tokenId: String(row.token_id),
    tokenPrefix: String(row.token_prefix || ""),
    endpoint,
    method,
    scopeChecked: requiredScope,
    requestId,
  };

  const failLogged = async (message, status, code, outcome, options = {}) => {
    await recordTask47CallLog(db, {
      ...logBase,
      statusCode: status,
      outcome,
      errorCode: code,
      latencyMs: options.latencyMs || 0,
    });
    throw new Task47Error(message, status, code, Boolean(options.retryable), options.details || null, options.headers || {});
  };

  const effectiveStatus = computeEffectiveTokenStatus(
    { status: row.token_status, revoked_at: row.revoked_at, expires_at: row.expires_at },
    now,
  );
  if (effectiveStatus === "revoked") {
    await failLogged("API Token 已被吊销", 401, "api_token_revoked", "token_revoked", {
      headers: { "WWW-Authenticate": 'Bearer realm="Aeris API v1", error="invalid_token"' },
    });
  }
  if (effectiveStatus === "expired") {
    await failLogged("API Token 已过期", 401, "api_token_expired", "token_expired", {
      headers: { "WWW-Authenticate": 'Bearer realm="Aeris API v1", error="invalid_token"' },
    });
  }

  if (row.deleted) {
    throw new Task47Error("账户已注销", 401, "account_deleted");
  }
  if (row.banned) {
    await failLogged("账户已被封禁", 403, "account_banned", "account_banned");
  }
  if (Number(row.restriction_until || 0) > Date.now()) {
    await failLogged("账户当前处于限制期，拒绝访问", 403, "account_restricted", "account_restricted");
  }

  let scopes = [];
  try {
    const parsed = JSON.parse(String(row.scopes_json || "[]"));
    if (Array.isArray(parsed)) scopes = parsed.filter((s) => TASK47_SCOPE_SET.has(s));
  } catch (_) {
    scopes = [];
  }

  if (!scopes.includes(requiredScope)) {
    await failLogged(
      `当前 Token 缺少所需只读权限 (${requiredScope})`,
      403,
      "api_scope_denied",
      "scope_denied",
      { details: { required_scope: requiredScope } },
    );
  }

  const baseAccount = accountPayload(row);
  const flags = featureFlags(context.env);
  const account = flags.task13CloudReads
    ? await enrichAccountWithTask13(db, baseAccount)
    : baseAccount;

  const scopeMeta = TASK47_SCOPES[requiredScope];
  if (scopeMeta?.entitlement && !hasAccountEntitlement(account, scopeMeta.entitlement)) {
    await failLogged(
      "当前账户会员权益不包含此数据读取权限",
      403,
      "membership_required",
      "entitlement_denied",
      { details: { required_entitlement: scopeMeta.entitlement } },
    );
  }

  const limits = task47Limits(context.env);

  // Enforce Account-level rate limit FIRST so two tokens cannot bypass the account ceiling.
  const accountRate = await enforceD1RateLimit(context, {
    enabled: flags.d1RateLimit,
    limit: limits.accountRateLimitPerMin,
    windowSeconds: limits.rateWindowSeconds,
    scope: "task47_v1_account",
    subject: account.id,
  });
  if (accountRate.degraded) {
    throw new Task47Error("限流服务暂不可用，请稍后重试", 503, classifyCloudError(accountRate.reason), true);
  }
  if (!accountRate.allowed) {
    const retryAfter = String(accountRate.retryAfter || limits.rateWindowSeconds);
    await failLogged(
      `已触发账户级并发/频率上限（${limits.accountRateLimitPerMin} 次/${limits.rateWindowSeconds} 秒），请在 ${retryAfter} 秒后重试`,
      429,
      "api_account_rate_limited",
      "rate_limited",
      {
        retryable: true,
        details: { scope: "account", retry_after_seconds: Number(retryAfter), limit: limits.accountRateLimitPerMin },
        headers: {
          "Retry-After": retryAfter,
          "X-RateLimit-Scope": "account",
          "X-RateLimit-Limit": String(limits.accountRateLimitPerMin),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": retryAfter,
        },
      },
    );
  }

  const tokenRate = await enforceD1RateLimit(context, {
    enabled: flags.d1RateLimit,
    limit: limits.tokenRateLimitPerMin,
    windowSeconds: limits.rateWindowSeconds,
    scope: "task47_v1_token",
    subject: row.token_id,
  });
  if (tokenRate.degraded) {
    throw new Task47Error("限流服务暂不可用，请稍后重试", 503, classifyCloudError(tokenRate.reason), true);
  }
  if (!tokenRate.allowed) {
    const retryAfter = String(tokenRate.retryAfter || limits.rateWindowSeconds);
    await failLogged(
      `已触发单 Token 频率上限（${limits.tokenRateLimitPerMin} 次/${limits.rateWindowSeconds} 秒），请在 ${retryAfter} 秒后重试`,
      429,
      "api_token_rate_limited",
      "rate_limited",
      {
        retryable: true,
        details: { scope: "token", retry_after_seconds: Number(retryAfter), limit: limits.tokenRateLimitPerMin },
        headers: {
          "Retry-After": retryAfter,
          "X-RateLimit-Scope": "token",
          "X-RateLimit-Limit": String(limits.tokenRateLimitPerMin),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": retryAfter,
        },
      },
    );
  }

  // Enforce Account-level daily quota BEFORE Token-level daily quota.
  const accountQuota = await incrementDailyQuota(
    db,
    "task47_api_usage_daily",
    "user_id",
    account.id,
    account.id,
    today,
    limits.accountDailyQuota,
    now,
  );
  if (!accountQuota.allowed) {
    const retryAfter = String(secondsUntilUtcMidnight(nowDate));
    await failLogged(
      `已达到账户每日只读配额上限（${limits.accountDailyQuota} 次/日），请于次日 UTC 00:00 后重试`,
      429,
      "api_account_quota_exceeded",
      "quota_exceeded",
      {
        retryable: true,
        details: { scope: "account_daily", retry_after_seconds: Number(retryAfter), limit: limits.accountDailyQuota },
        headers: {
          "Retry-After": retryAfter,
          "X-Quota-Scope": "account",
          "X-Quota-Daily-Limit": String(limits.accountDailyQuota),
          "X-Quota-Daily-Remaining": "0",
        },
      },
    );
  }

  const tokenQuota = await incrementDailyQuota(
    db,
    "task47_api_token_usage_daily",
    "token_id",
    row.token_id,
    account.id,
    today,
    limits.tokenDailyQuota,
    now,
  );
  if (!tokenQuota.allowed) {
    const retryAfter = String(secondsUntilUtcMidnight(nowDate));
    await failLogged(
      `已达到当前 Token 每日调用配额上限（${limits.tokenDailyQuota} 次/日）`,
      429,
      "api_token_quota_exceeded",
      "quota_exceeded",
      {
        retryable: true,
        details: { scope: "token_daily", retry_after_seconds: Number(retryAfter), limit: limits.tokenDailyQuota },
        headers: {
          "Retry-After": retryAfter,
          "X-Quota-Scope": "token",
          "X-Quota-Daily-Limit": String(limits.tokenDailyQuota),
          "X-Quota-Daily-Remaining": "0",
        },
      },
    );
  }

  await run(
    db,
    "UPDATE task47_api_tokens SET last_used_at = ?2, updated_at = ?2 WHERE id = ?1",
    [row.token_id, now],
  );

  const accountRemaining = Math.max(0, limits.accountRateLimitPerMin - Number(accountRate.count || 1));
  const tokenRemaining = Math.max(0, limits.tokenRateLimitPerMin - Number(tokenRate.count || 1));
  const quotaHeaders = {
    "X-RateLimit-Limit": String(Math.min(limits.accountRateLimitPerMin, limits.tokenRateLimitPerMin)),
    "X-RateLimit-Remaining": String(Math.min(accountRemaining, tokenRemaining)),
    "X-RateLimit-Reset": String(accountRate.retryAfter || limits.rateWindowSeconds),
    "X-Quota-Daily-Limit": String(limits.accountDailyQuota),
    "X-Quota-Daily-Remaining": String(Math.max(0, limits.accountDailyQuota - accountQuota.count)),
  };

  return {
    account,
    token: {
      id: String(row.token_id),
      prefix: String(row.token_prefix || ""),
      scopes,
    },
    logBase,
    quotaHeaders,
  };
}
