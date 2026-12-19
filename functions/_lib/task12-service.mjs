import { guardedStatements } from "./d1-statements.mjs";
import {
  PASSWORD_HASH_PREFIX,
  PASSWORD_HASH_ITERATIONS,
  consumeVerificationWork,
  createSessionToken,
  hashSecret,
  sessionStorageKey,
  verifySecret,
} from "./task12-crypto.mjs";
import {
  LOGIN_AUDIT_MAX_RECORDS,
  LOGIN_AUDIT_RETENTION_DAYS,
  SESSION_TTL_SECONDS,
  TASK12_SCHEMA_VERSION,
  Task12Error,
  accountPayload,
  auditSnapshot,
  clientKind,
  isAdminAccount,
  isOwnerAccount,
  isoNow,
  normalizeUsername,
  validateSecret,
  validateUsername,
} from "./task12-model.mjs";
import { beginTask27Login } from './task27-auth.mjs';
import { atomic, hasTask27, securityState } from './task27-store.mjs';
import { validateConsent, consentStatement } from './task27-policy.mjs';
import { executeAccountErasure, hasTask30, prepareAccountErasureStatement } from './task30-privacy-service.mjs';
import { accountErasureWalletGuards, accountErasureWalletStatus, prepareAccountErasureWallet } from './ds-account-erasure.mjs';

function requireDatabase(db) {
  if (!db?.prepare) throw new Task12Error("云端账户数据库暂时不可用", 503, "task12_database_unavailable", true);
  return db;
}

const { first, all, run } = guardedStatements(requireDatabase);

function expiryFrom(date = new Date(), ttlSeconds = SESSION_TTL_SECONDS) {
  const ttl = Number.isFinite(Number(ttlSeconds))
    ? Math.max(60, Math.min(SESSION_TTL_SECONDS, Number(ttlSeconds)))
    : SESSION_TTL_SECONDS;
  return isoNow(new Date(date.getTime() + ttl * 1000));
}

function isSuperAdmin(row) {
  return isOwnerAccount(row);
}

function isAdmin(row) {
  return isAdminAccount(row);
}

function passwordPepper(options = {}) {
  return String(options.passwordPepper || "");
}

async function verifyRowSecret(row, secret, options = {}) {
  return await verifySecret(String(secret || ""), row?.password_hash, passwordPepper(options));
}

function task18RoleTableMissing(error) {
  return /no such table:\s*task18_admin_roles/i.test(String(error?.message || error || ""));
}

function optionalAuthJoinMissing(error) {
  return /no such table:\s*(?:task18_admin_roles|task27_security)/i.test(String(error?.message || error || ""));
}

async function userWithRole(db, whereSql, values) {
  try {
    return await first(db, `SELECT users.*, roles.role AS assigned_admin_role,
        (SELECT value FROM task12_metadata WHERE key='task44:'||users.id) AS restriction_until
      FROM task12_users AS users
      LEFT JOIN task18_admin_roles AS roles ON roles.user_id = users.id
      WHERE ${whereSql}`, values);
  } catch (error) {
    if (!task18RoleTableMissing(error)) throw error;
    return await first(db, `SELECT * FROM task12_users WHERE ${whereSql.replaceAll("users.", "")}`, values);
  }
}

export async function userById(db, userId) {
  return await userWithRole(db, "users.id = ?1", [String(userId || "")]);
}

export async function userByName(db, username) {
  return await userWithRole(db, "users.username_normalized = ?1", [normalizeUsername(username)]);
}

async function revokeSessions(db, userId, now = isoNow()) {
  await run(db, `UPDATE task12_sessions
    SET revoked = 1, revoked_at = ?2
    WHERE user_id = ?1 AND revoked = 0`, [String(userId), now]);
}

async function accountAudit(db, actor, action, target, before = {}, after = {}, note = "") {
  await run(db, `INSERT INTO task12_account_audit_logs (
    id, actor_user_id, actor_username, target_user_id, target_username,
    action, before_json, after_json, note, created_at
  ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`, [
    crypto.randomUUID(), String(actor?.id || target?.id || ""), String(actor?.username || target?.username || ""),
    String(target?.id || ""), String(target?.username || ""), action,
    JSON.stringify(before), JSON.stringify(after), String(note || "").slice(0, 500), isoNow(),
  ]);
}

export async function ensureTask12Schema(db) {
  if (!db?.prepare) return false;
  const row = await first(db, "SELECT value FROM task12_metadata WHERE key = ?1", ["schema_version"]);
  return String(row?.value || "") === TASK12_SCHEMA_VERSION;
}

export async function recordLoginEvent(db, attemptedUsername, success, reason, details = {}, user = null) {
  const now = isoNow();
  const cutoff = isoNow(new Date(Date.now() - LOGIN_AUDIT_RETENTION_DAYS * 86400 * 1000));
  await run(db, `INSERT INTO task12_login_audit_logs (
    id, user_id, username, success, reason, ip_address,
    country, region, city, user_agent, source, created_at
  ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`, [
    crypto.randomUUID(), String(user?.id || ""), String(user?.username || attemptedUsername || "").slice(0, 40),
    success ? 1 : 0, String(reason || (success ? "success" : "failed")).slice(0, 80),
    String(details.ip_address || "").slice(0, 80), String(details.country || "").slice(0, 80),
    String(details.region || "").slice(0, 120), String(details.city || "").slice(0, 120),
    String(details.user_agent || "").slice(0, 400), String(details.source || "cloudflare_pages").slice(0, 40), now,
  ]);
  await run(db, `DELETE FROM task12_login_audit_logs WHERE created_at < ?1 OR id IN (
    SELECT id FROM task12_login_audit_logs ORDER BY created_at DESC, id DESC LIMIT -1 OFFSET ?2
  )`, [cutoff, LOGIN_AUDIT_MAX_RECORDS]);
}

export async function registerAccount(db, username, secret, options = {}) {
  const task27 = await hasTask27(db);
  if (task27) validateConsent(options.registrationConsent || {});
  const cleanUsername = validateUsername(username);
  const cleanSecret = validateSecret(secret);
  const normalized = normalizeUsername(cleanUsername);
  if (normalized === "wyj") throw new Task12Error("该用户名禁止注册", 409, "reserved_username");
  if (await userByName(db, cleanUsername)) throw new Task12Error("用户名已存在", 409, "username_exists");
  const now = isoNow();
  const user = {
    id: crypto.randomUUID(), username: cleanUsername, username_normalized: normalized,
    password_hash: await hashSecret(cleanSecret, passwordPepper(options)), role: "user", registered_at: now,
    created_at: now, updated_at: now,
  };
  try {
    const insert = db.prepare(`INSERT INTO task12_users (
      id, username, username_normalized, password_hash, password_scheme, password_iterations,
      role, registered_at, created_at, updated_at, source_updated_at
    ) VALUES (?1, ?2, ?3, ?4, 'pbkdf2_sha256', ?5, ?6, ?7, ?8, ?9, ?10)`).bind(
      user.id, user.username, user.username_normalized, user.password_hash, PASSWORD_HASH_ITERATIONS,
      user.role, user.registered_at, user.created_at, user.updated_at, user.updated_at,
    );
    await db.batch([insert, ...(task27 ? [
      db.prepare('INSERT INTO task27_security(user_id,password_changed_at,password_age_start_at) VALUES(?1,?2,?2)').bind(user.id,now),
      consentStatement(db,user.id,options.requestId),
    ] : []), ...(options.guestClaim?.(user.id) || [])]);
  } catch (error) {
    if (/unique|constraint/i.test(String(error?.message || error))) {
      throw new Task12Error("用户名已存在", 409, "username_exists");
    }
    throw error;
  }
  return accountPayload(await userById(db, user.id));
}

export async function authenticateTask12Password(db, username, secret, options = {}) {
  const usernameText = String(username || "").trim();
  const secretText = String(secret || "");
  const row = await userByName(db, usernameText);
  if (!row || row.deleted) {
    await consumeVerificationWork(secretText, passwordPepper(options));
    throw new Task12Error("用户名或登录密码错误", 403, "invalid_credentials");
  }
  if (row.password_scheme !== PASSWORD_HASH_PREFIX || !row.password_hash) {
    await consumeVerificationWork(secretText, passwordPepper(options));
    throw new Task12Error("此账户需要先重置登录密码", 403, "password_reset_required");
  }
  const verified = await verifyRowSecret(row, secretText, options);
  if (!verified.valid) throw new Task12Error("用户名或登录密码错误", 403, "invalid_credentials");
  if (row.banned) throw new Task12Error("账户已被封禁", 403, "account_banned");
  return { row, secretText, verified };
}

export async function loginAccount(db, username, secret, request, options = {}) {
  const { row, secretText, verified } = await authenticateTask12Password(db, username, secret, options);
  const challenge = await beginTask27Login(db, row, request, options);
  if (challenge) return challenge;
  return issueTask12Session(db, row, request, { ...options, secretText, verified });
}

// Called only after password verification and any Task27 challenge has completed.
export async function issueTask12Session(db, row, request, options = {}) {
  const verified = options.verified || { needsUpgrade: false };
  const secretText = options.secretText || '';
  if (await hasTask27(db) && (await securityState(db,row.id)).must_change_password) {
    throw new Task12Error('请先设置新密码',403,'password_change_required');
  }
  const now = isoNow();
  const token = createSessionToken();
  const digest = await sessionStorageKey(token);
  const originalHash = String(row.password_hash);
  const originalSessionVersion = Number(row.session_version || 1);
  const passwordHash = verified.needsUpgrade
    ? await hashSecret(secretText, passwordPepper(options))
    : row.password_hash;
  await requireDatabase(db).batch([
    db.prepare(`UPDATE task12_users SET last_login_at = ?2, updated_at = ?2,
      source_updated_at = ?2, password_hash = ?3, password_iterations = ?4
      WHERE id = ?1 AND password_hash = ?5 AND session_version = ?6
        AND banned = 0 AND deleted = 0`)
      .bind(
        row.id, now, passwordHash,
        verified.needsUpgrade ? PASSWORD_HASH_ITERATIONS : row.password_iterations,
        originalHash, originalSessionVersion,
      ),
    db.prepare(`DELETE FROM task12_sessions WHERE expires_at <= ?1 OR revoked = 1`).bind(now),
    db.prepare(`INSERT INTO task12_sessions (
      token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind
    ) SELECT ?1, ?2, ?3, ?4, ?4, ?5, ?6
      WHERE EXISTS (
        SELECT 1 FROM task12_users
        WHERE id = ?2 AND password_hash = ?7 AND session_version = ?3
          AND banned = 0 AND deleted = 0
      )`).bind(
      digest, row.id, originalSessionVersion, now,
      expiryFrom(new Date(), options.sessionTtlSeconds),
      String(options.clientKind || clientKind(request)).slice(0, 40),
      passwordHash,
    ),
  ]);
  const storedSession = await first(
    db,
    "SELECT token_digest FROM task12_sessions WHERE token_digest = ?1 AND user_id = ?2",
    [digest, row.id],
  );
  if (!storedSession) {
    throw new Task12Error(
      "账户状态刚刚发生变化，请重新登录",
      409,
      "account_changed_during_login",
      true,
    );
  }
  return { session: token, account: accountPayload(await userById(db, row.id)) };
}

export async function readTask12AuthContext(db, token) {
  const raw = String(token || "");
  if (!db?.prepare || !raw) return null;
  try {
    const digest = await sessionStorageKey(raw);
    const row = await first(
      db,
      `SELECT
          (SELECT value FROM task12_metadata WHERE key = 'schema_version') AS _meta_schema_version,
          (SELECT value FROM task12_metadata WHERE key = 'task27_schema_version') AS _meta_task27_schema_version,
          (SELECT value FROM task12_metadata WHERE key = 'task27_require_policy_reaccept') AS _meta_require_policy_reaccept,
          s.*
        FROM (SELECT 1 AS _anchor) AS _root
        LEFT JOIN (
          SELECT
            sessions.token_digest, sessions.session_version AS session_generation,
            sessions.created_at AS session_created_at, sessions.last_seen_at,
            sessions.expires_at, sessions.revoked, users.*,
            (SELECT value FROM task12_metadata WHERE key='task44:'||users.id) AS restriction_until,
            roles.role AS assigned_admin_role,
            sec.user_id AS task27_sec_user_id,
            sec.must_change_password AS task27_must_change_password
          FROM task12_sessions AS sessions
          JOIN task12_users AS users ON users.id = sessions.user_id
          LEFT JOIN task18_admin_roles AS roles ON roles.user_id = users.id
          LEFT JOIN task27_security AS sec ON sec.user_id = users.id
          WHERE sessions.token_digest = ?1
          LIMIT 1
        ) AS s ON 1 = 1`,
      [digest],
    );
    if (!row) return null;
    const {
      _meta_schema_version: schemaVersion,
      _meta_task27_schema_version: task27Marker,
      _meta_require_policy_reaccept: requirePolicyReaccept,
      ...sessionFields
    } = row;
    return {
      schemaReady: String(schemaVersion || "") === TASK12_SCHEMA_VERSION,
      task27Marker: String(task27Marker || ""),
      requirePolicyReaccept: String(requirePolicyReaccept || ""),
      sessionRow: sessionFields.token_digest ? sessionFields : null,
    };
  } catch (error) {
    if (!optionalAuthJoinMissing(error) && !/no such table:\s*task12_metadata/i.test(String(error?.message || error || ""))) {
      throw error;
    }
  }
  return null;
}

export async function resolveSessionState(db, token, options = {}) {
  const raw = String(token || "");
  if (!raw) return { account: null, code: "authentication_required", status: 401 };
  const digest = await sessionStorageKey(raw);
  let row = options.prefetchedRow !== undefined ? options.prefetchedRow : undefined;
  if (row === undefined) {
    try {
      row = await first(db, `SELECT
          sessions.token_digest, sessions.session_version AS session_generation,
          sessions.created_at AS session_created_at, sessions.last_seen_at,
          sessions.expires_at, sessions.revoked, users.*,
          (SELECT value FROM task12_metadata WHERE key='task44:'||users.id) AS restriction_until,
          roles.role AS assigned_admin_role,
          sec.user_id AS task27_sec_user_id,
          sec.must_change_password AS task27_must_change_password
        FROM task12_sessions AS sessions
        JOIN task12_users AS users ON users.id = sessions.user_id
        LEFT JOIN task18_admin_roles AS roles ON roles.user_id = users.id
        LEFT JOIN task27_security AS sec ON sec.user_id = users.id
        WHERE sessions.token_digest = ?1`, [digest]);
    } catch (error) {
      if (!optionalAuthJoinMissing(error)) throw error;
      try {
        row = await first(db, `SELECT
            sessions.token_digest, sessions.session_version AS session_generation,
            sessions.created_at AS session_created_at, sessions.last_seen_at,
            sessions.expires_at, sessions.revoked, users.*,
            (SELECT value FROM task12_metadata WHERE key='task44:'||users.id) AS restriction_until,
            roles.role AS assigned_admin_role
          FROM task12_sessions AS sessions
          JOIN task12_users AS users ON users.id = sessions.user_id
          LEFT JOIN task18_admin_roles AS roles ON roles.user_id = users.id
          WHERE sessions.token_digest = ?1`, [digest]);
      } catch (innerError) {
        if (!task18RoleTableMissing(innerError)) throw innerError;
        row = await first(db, `SELECT
            sessions.token_digest, sessions.session_version AS session_generation,
            sessions.created_at AS session_created_at, sessions.last_seen_at,
            sessions.expires_at, sessions.revoked, users.*,
            (SELECT value FROM task12_metadata WHERE key='task44:'||users.id) AS restriction_until
          FROM task12_sessions AS sessions
          JOIN task12_users AS users ON users.id = sessions.user_id
          WHERE sessions.token_digest = ?1`, [digest]);
      }
    }
  }
  const now = new Date();
  let code = "";
  let status = 401;
  if (!row) code = "canonical_session_invalid";
  else if (row.deleted) { code = "account_deleted"; status = 403; }
  else if (row.banned) { code = "account_banned"; status = 403; }
  else if (row.revoked) code = "session_revoked";
  else if (Number(row.session_generation) !== Number(row.session_version)) code = "session_generation_invalid";
  else if (!Number.isFinite(Date.parse(row.expires_at)) || Date.parse(row.expires_at) <= now.getTime()) {
    code = "session_expired";
  }
  if (code) {
    if (row) await run(db, "DELETE FROM task12_sessions WHERE token_digest = ?1", [digest]);
    return { account: null, code, status };
  }
  // A temporary block preserves the session for appeal, recovery and logout.
  const until = Number(row.restriction_until);
  if (until > now.getTime() && !options.allowRestricted) {
    return { account: null, code: "account_temporarily_restricted", status: 403 };
  }
  const task27Active = options.task27Enabled !== undefined ? Boolean(options.task27Enabled) : await hasTask27(db);
  if (task27Active) {
    const mustChange = row.task27_sec_user_id
      ? Boolean(row.task27_must_change_password)
      : Boolean((await securityState(db, row.id)).must_change_password);
    if (mustChange) {
      return { account: null, code: 'password_change_required', status: 401 };
    }
  }
  let touched = false;
  if (options.touch !== false && now.getTime() - Date.parse(row.last_seen_at) >= 5 * 60 * 1000) {
    await run(db, `UPDATE task12_sessions SET last_seen_at = ?2, expires_at = ?3
      WHERE token_digest = ?1 AND revoked = 0`, [digest, isoNow(now), expiryFrom(now)]);
    touched = true;
  }
  const account = accountPayload(row);
  return { account, code: "", status: 200, touched };
}

export async function resolveSession(db, token, options = {}) {
  return (await resolveSessionState(db, token, options)).account;
}

export async function logoutAccount(db, token) {
  const raw = String(token || "");
  if (!raw) return;
  await run(db, "DELETE FROM task12_sessions WHERE token_digest = ?1", [await sessionStorageKey(raw)]);
}

export async function logoutAllAccounts(db, account) {
  const now = isoNow();
  await requireDatabase(db).batch([
    db.prepare(`UPDATE task12_users SET session_version = session_version + 1,
      updated_at = ?2, source_updated_at = ?2 WHERE id = ?1`)
      .bind(account.id, now),
    db.prepare("UPDATE task12_sessions SET revoked = 1, revoked_at = ?2 WHERE user_id = ?1 AND revoked = 0")
      .bind(account.id, now),
  ]);
}

export async function changeOwnSecret(db, account, currentSecret, newSecret, options = {}) {
  const row = await userById(db, account.id);
  if (!row || row.deleted) throw new Task12Error("账户不存在", 404, "user_not_found");
  if (isSuperAdmin(row)) throw new Task12Error("固定管理员密码不能在此修改", 403, "admin_protected");
  const verified = await verifyRowSecret(row, currentSecret, options);
  if (!verified.valid) throw new Task12Error("当前密码错误", 403, "invalid_secret");
  const hash = await hashSecret(validateSecret(newSecret), passwordPepper(options));
  const now = isoNow();
  const before = auditSnapshot(row);
  await requireDatabase(db).batch([
    db.prepare(`UPDATE task12_users SET password_hash = ?2, password_scheme = 'pbkdf2_sha256',
      password_iterations = ?3, session_version = session_version + 1,
      updated_at = ?4, source_updated_at = ?4 WHERE id = ?1`)
      .bind(row.id, hash, PASSWORD_HASH_ITERATIONS, now),
    db.prepare("UPDATE task12_sessions SET revoked = 1, revoked_at = ?2 WHERE user_id = ?1 AND revoked = 0")
      .bind(row.id, now),
  ]);
  await accountAudit(db, row, "password_change", row, before, auditSnapshot(await userById(db, row.id)));
}

async function prepareOrdinaryErasure(db, env, userId, admin = false) {
  // The legacy password-only endpoint cannot confirm both wallet components.
  if (env?.TASK73_LIFECYCLE === "1") {
    throw new Task12Error("请到隐私中心核对余额并确认注销", 409, "ds_erasure_wallet_confirmation_required");
  }
  const wallet = await accountErasureWalletStatus(db, env, userId);
  if (admin && (!wallet || wallet.requiresAcknowledgement)) {
    throw new Task12Error("该账户须先完成注销前核对", 409, "ds_erasure_wallet_review_required");
  }
  if (!wallet) throw new Task12Error("暂时无法核实 DS 余额，请稍后重试", 503, "ds_erasure_wallet_unavailable", true);
  if (wallet.requiresAcknowledgement) {
    throw new Task12Error("请到隐私中心核对 DS 余额并确认注销", 409, "ds_erasure_wallet_confirmation_required");
  }
  const prepared = wallet.linked ? await prepareAccountErasureWallet(env, userId, wallet.walletRevision, false) : undefined;
  if (wallet.linked && !prepared) {
    throw new Task12Error("暂时无法核实 DS 余额，请稍后重试", 503, "ds_erasure_wallet_unavailable", true);
  }
  if (typeof prepared === 'string') {
    throw new Task12Error("DS 钱包状态已变化，请重新核对后注销", 409,
      admin ? "ds_erasure_wallet_review_required" : "ds_erasure_wallet_confirmation_required");
  }
  return accountErasureWalletGuards(db, userId, wallet, prepared);
}

export async function deleteOwnAccount(db, account, secret, options = {}) {
  const row = await userById(db, account.id);
  if (!row || row.deleted) throw new Task12Error("账户不存在", 404, "user_not_found");
  if (isAdmin(row)) throw new Task12Error("管理员角色需由站点所有者撤销后才能注销", 403, "admin_protected");
  const verified = await verifyRowSecret(row, secret, options);
  if (!verified.valid) throw new Task12Error("当前密码错误", 403, "invalid_secret");
  const now = isoNow();
  const before = auditSnapshot(row);
  const task30Ready = await hasTask30(db);
  const preReqId = task30Ready ? `privreq:${crypto.randomUUID()}` : "";
  const walletGuards = await prepareOrdinaryErasure(db, options.env, row.id);
  await atomic(requireDatabase(db), [
    db.prepare(`UPDATE task12_users SET password_hash = '', password_scheme = 'invalid',
      password_iterations = 0, deleted = 1, session_version = session_version + 1,
      updated_at = ?2, source_updated_at = ?2 WHERE id = ?1`).bind(row.id, now),
    db.prepare("UPDATE task12_sessions SET revoked = 1, revoked_at = ?2 WHERE user_id = ?1 AND revoked = 0")
      .bind(row.id, now),
    ...(task30Ready
      ? [prepareAccountErasureStatement(db, row.id, now, preReqId, { httpRequestId: options.requestId, stepupScope: options.stepupScope || "account_delete" })]
      : []),
    ...walletGuards,
  ]);
  await accountAudit(db, row, "self_delete", row, before, auditSnapshot(await userById(db, row.id)));
  return await executeAccountErasure(db, options.storage || options.env?.WYJ_STORAGE || null, row, {
    existingRequestId: preReqId || undefined,
    httpRequestId: options.requestId,
    environment: options.env?.WYJ_ENVIRONMENT,
    skipUserSessions: true,
    simulateAccountClosureInterruption: Boolean(options.simulateAccountClosureInterruption),
  });
}

function adminUserListOptions(options = {}) {
  const query = String(options.query || "").trim();
  if (query.length > 80) throw new Task12Error("用户搜索内容过长", 400, "admin_user_query_too_long");
  const match = options.match === "exact" ? "exact" : "partial";
  const page = Math.max(1, Math.min(Number.parseInt(options.page, 10) || 1, 10000));
  const limit = Math.max(10, Math.min(Number.parseInt(options.limit, 10) || 30, 100));
  return { query, match, page, limit, offset: (page - 1) * limit };
}

function escapedLike(value) {
  return String(value).replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}

export async function listUsers(db, actor, options = {}) {
  if (!isAdmin(actor)) throw new Task12Error("无管理员权限", 403, "forbidden");
  const paging = adminUserListOptions(options);
  const normalized = paging.query ? normalizeUsername(paging.query) : "";
  const whereValues = [];
  let whereSql = "users.deleted = 0";
  if (paging.query) {
    if (paging.match === "exact") {
      whereSql += " AND (users.id = ?1 OR users.username_normalized = ?2)";
      whereValues.push(paging.query, normalized);
    } else {
      const pattern = `%${escapedLike(paging.query.toLocaleLowerCase())}%`;
      whereSql += " AND (LOWER(users.id) LIKE ?1 ESCAPE '\\' OR users.username_normalized LIKE ?2 ESCAPE '\\')";
      whereValues.push(pattern, pattern);
    }
  }
  const countSql = `SELECT COUNT(*) AS count FROM task12_users AS users WHERE ${whereSql}`;
  const total = Number((await first(db, countSql, whereValues))?.count || 0);
  const fieldSql = `users.id, users.username, users.role, users.registered_at,
    users.last_login_at, users.banned, users.permanent_ban, users.deleted,
    users.created_at, users.updated_at`;
  const values = [...whereValues, paging.limit, paging.offset];
  const limitIndex = whereValues.length + 1;
  const offsetIndex = whereValues.length + 2;
  let rows;
  try {
    rows = await all(db, `SELECT ${fieldSql}, roles.role AS assigned_admin_role
      FROM task12_users AS users
      LEFT JOIN task18_admin_roles AS roles ON roles.user_id = users.id
      WHERE ${whereSql}
      ORDER BY users.registered_at DESC, users.username_normalized ASC, users.id ASC
      LIMIT ?${limitIndex} OFFSET ?${offsetIndex}`, values);
  } catch (error) {
    if (!task18RoleTableMissing(error)) throw error;
    rows = await all(db, `SELECT ${fieldSql} FROM task12_users AS users WHERE ${whereSql}
      ORDER BY users.registered_at DESC, users.username_normalized ASC, users.id ASC
      LIMIT ?${limitIndex} OFFSET ?${offsetIndex}`, values);
  }
  const users = rows.map(accountPayload);
  return {
    users,
    total,
    page: paging.page,
    limit: paging.limit,
    has_more: paging.offset + users.length < total,
    query: paging.query,
    match: paging.match,
  };
}

export async function listLoginAudit(db, actor, limit = 300) {
  if (!isAdmin(actor)) throw new Task12Error("无管理员权限", 403, "forbidden");
  const safeLimit = Math.max(1, Math.min(Number(limit || 300), 500));
  return await all(db, `SELECT id, user_id, username, success, reason, ip_address,
    country, region, city, user_agent, source, created_at
    FROM task12_login_audit_logs ORDER BY created_at DESC, id DESC LIMIT ?1`, [safeLimit]);
}

export async function listAccountAudit(db, actor, limit = 200) {
  if (!isAdmin(actor)) throw new Task12Error("无管理员权限", 403, "forbidden");
  const safeLimit = Math.max(1, Math.min(Number(limit || 200), 500));
  const rows = await all(db, `SELECT * FROM task12_account_audit_logs
    ORDER BY created_at DESC, id DESC LIMIT ?1`, [safeLimit]);
  return rows.map((row) => {
    const item = { ...row };
    for (const field of ["before_json", "after_json"]) {
      const output = field.replace(/_json$/, "");
      try { item[output] = JSON.parse(item[field] || "{}"); } catch (_) { item[output] = {}; }
      delete item[field];
    }
    return item;
  });
}

async function requireAdminTarget(db, actor, userId) {
  if (!isAdmin(actor)) throw new Task12Error("无管理员权限", 403, "forbidden");
  const target = await userById(db, userId);
  if (!target || target.deleted) throw new Task12Error("用户不存在", 404, "user_not_found");
  if (isSuperAdmin(target)) throw new Task12Error("不能修改站点所有者账户", 403, "owner_protected");
  if (isSuperAdmin(actor) && isAdmin(target)) {
    throw new Task12Error("请先撤销该用户的管理员角色，再修改账户状态", 409, "admin_role_must_be_revoked");
  }
  if (!isSuperAdmin(actor) && (isAdmin(target) || String(target.id) === String(actor.id))) {
    throw new Task12Error("普通管理员不能修改自己或其他管理员", 403, "admin_target_protected");
  }
  return target;
}

export async function adminResetSecret(db, actor, userId, secret, options = {}) {
  const target = await requireAdminTarget(db, actor, userId);
  const now = isoNow();
  const before = auditSnapshot(target);
  const hash = await hashSecret(validateSecret(secret), passwordPepper(options));
  await requireDatabase(db).batch([
    db.prepare(`UPDATE task12_users SET password_hash = ?2, password_scheme = 'pbkdf2_sha256',
      password_iterations = ?3, session_version = session_version + 1,
      updated_at = ?4, source_updated_at = ?4 WHERE id = ?1`)
      .bind(target.id, hash, PASSWORD_HASH_ITERATIONS, now),
    db.prepare("UPDATE task12_sessions SET revoked = 1, revoked_at = ?2 WHERE user_id = ?1 AND revoked = 0")
      .bind(target.id, now),
  ]);
  await accountAudit(db, actor, "password_reset", target, before, auditSnapshot(await userById(db, target.id)), "管理员重置登录密码并注销全部会话");
}

export async function adminSetBan(db, actor, userId, banned) {
  const target = await requireAdminTarget(db, actor, userId);
  const now = isoNow();
  const value = banned ? 1 : 0;
  const before = auditSnapshot(target);
  await requireDatabase(db).batch([
    db.prepare(`UPDATE task12_users SET banned = ?2, permanent_ban = ?2,
      session_version = session_version + 1, updated_at = ?3,
      source_updated_at = ?3 WHERE id = ?1`).bind(target.id, value, now),
    db.prepare("UPDATE task12_sessions SET revoked = 1, revoked_at = ?2 WHERE user_id = ?1 AND revoked = 0")
      .bind(target.id, now),
  ]);
  await accountAudit(db, actor, value ? "ban" : "unban", target, before, auditSnapshot(await userById(db, target.id)));
}

export async function adminForceLogout(db, actor, userId) {
  const target = await requireAdminTarget(db, actor, userId);
  const now = isoNow();
  const before = auditSnapshot(target);
  await requireDatabase(db).batch([
    db.prepare(`UPDATE task12_users SET session_version = session_version + 1,
      updated_at = ?2, source_updated_at = ?2 WHERE id = ?1`)
      .bind(target.id, now),
    db.prepare("UPDATE task12_sessions SET revoked = 1, revoked_at = ?2 WHERE user_id = ?1 AND revoked = 0")
      .bind(target.id, now),
  ]);
  await accountAudit(db, actor, "force_logout", target, before, auditSnapshot(await userById(db, target.id)));
}

export async function adminDeleteUser(db, actor, userId, env) {
  const target = await requireAdminTarget(db, actor, userId);
  const now = isoNow();
  const before = auditSnapshot(target);
  const walletGuards = await prepareOrdinaryErasure(db, env, target.id, true);
  await atomic(requireDatabase(db), [
    db.prepare(`UPDATE task12_users SET password_hash = '', password_scheme = 'invalid',
      password_iterations = 0, deleted = 1, session_version = session_version + 1,
      updated_at = ?2, source_updated_at = ?2 WHERE id = ?1`).bind(target.id, now),
    db.prepare("UPDATE task12_sessions SET revoked = 1, revoked_at = ?2 WHERE user_id = ?1 AND revoked = 0")
      .bind(target.id, now),
    ...walletGuards,
  ]);
  await accountAudit(db, actor, "admin_delete", target, before, auditSnapshot(await userById(db, target.id)));
}

async function optionalCount(db, sql, values = []) {
  try { return Number((await first(db, sql, values))?.count || 0); } catch (_) { return 0; }
}

export async function accountCounts(db) {
  const now = isoNow();
  const [users, active, banned, deleted, admins, sessions, audits] = await Promise.all([
    optionalCount(db, "SELECT COUNT(*) AS count FROM task12_users"),
    optionalCount(db, "SELECT COUNT(*) AS count FROM task12_users WHERE deleted = 0 AND banned = 0"),
    optionalCount(db, "SELECT COUNT(*) AS count FROM task12_users WHERE deleted = 0 AND banned = 1"),
    optionalCount(db, "SELECT COUNT(*) AS count FROM task12_users WHERE deleted = 1"),
    optionalCount(db, "SELECT COUNT(*) AS count FROM task12_users WHERE role = 'super_admin'"),
    optionalCount(db, "SELECT COUNT(*) AS count FROM task12_sessions WHERE revoked = 0 AND expires_at > ?1", [now]),
    optionalCount(db, "SELECT COUNT(*) AS count FROM task12_login_audit_logs"),
  ]);
  const orphaned = await optionalCount(db, `SELECT COUNT(*) AS count FROM (
    SELECT user_id FROM task11_feedback_items
    UNION SELECT user_id FROM task11_feedback_votes
    UNION SELECT user_id FROM task11_learning_sync_records
    UNION SELECT user_id FROM task11_learning_sync_heads
    UNION SELECT user_id FROM task11_learning_sync_changes
  ) AS refs LEFT JOIN task12_users AS users ON users.id = refs.user_id WHERE users.id IS NULL`);
  return { users, active, banned, deleted, admins, sessions, login_audit: audits, task11_orphaned_user_ids: orphaned };
}

export const __testing = {
  all, first, isAdmin, isSuperAdmin, passwordPepper, requireDatabase, revokeSessions,
  run, userById, userByName, verifyRowSecret,
};
