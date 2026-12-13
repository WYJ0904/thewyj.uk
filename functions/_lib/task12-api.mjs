import {
  apiError,
  classifyCloudError,
  enforceD1RateLimit,
  featureFlags,
  jsonResponse,
  sha256Hex,
} from "./cloudflare-foundation.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { nudgeAccountErasureOutbox } from './ds-account-erasure.mjs';
import {
  clearTask20AccessCookie,
  clearWebDownloadSessionCookies,
  task20TokenFromRequest,
  webDownloadSessionCookie,
} from "./task20-model.mjs";
import { importTask12Batch, task12ImportCounts } from "./task12-import.mjs";
import { passwordPepperConfigured } from "./task12-crypto.mjs";
import {
  TASK12_SCHEMA_VERSION,
  Task12Error,
  loginContext,
  requireAllowedFields,
} from "./task12-model.mjs";
import {
  adminDeleteUser,
  adminForceLogout,
  adminResetSecret,
  adminSetBan,
  changeOwnSecret,
  deleteOwnAccount,
  ensureTask12Schema,
  listAccountAudit,
  listLoginAudit,
  listUsers,
  loginAccount,
  logoutAccount,
  logoutAllAccounts,
  recordLoginEvent,
  registerAccount,
} from "./task12-service.mjs";
import { listTask13Audit } from "./task13-service.mjs";
import { enrichAccountWithTask13, enrichAccountsWithTask13 } from "./task13-service.mjs";
import { listAdminActionAudit } from "./task18-service.mjs";
import { listFeedbackAudit } from "./task11-service.mjs";
import { validateConsent } from "./task27-policy.mjs";
import { hasTask27 } from "./task27-store.mjs";
import { reserveLoginAttempt, acceptLoginPassword, settleLoginError, publicLoginError } from "./task27-login-guard.mjs";
import { EmailServiceError, notifyAutomaticBusinessEmail } from "./email-service.mjs";
import { emitNewSessionLoginIfDistinct, emitSystemNotification, formatEventTimeLabel } from "./task34-notifications.mjs";

const LOGIN_FAILURE_LIMIT = 8;
const LOGIN_FAILURE_WINDOW_SECONDS = 300;
const ROUTES = new Map([
  ["POST /api/register", { auth: "public", body: 4 * 1024, limit: 20, window: 600 }],
  ["POST /api/login", { auth: "public", body: 4 * 1024 }],
  ["GET /api/me", { auth: "user", limit: 180, window: 60 }],
  ["POST /api/logout", { auth: "optional", body: 0, limit: 180, window: 60 }],
  ["POST /api/account/logout-all", { auth: "user", body: 0, limit: 20, window: 60 }],
  ["POST /api/account/secret", { auth: "user", body: 4 * 1024, limit: 10, window: 600 }],
  ["POST /api/account/delete", { auth: "user", body: 2 * 1024, limit: 5, window: 600 }],
  ["GET /api/admin/users", { auth: "admin", limit: 120, window: 60 }],
  ["GET /api/admin/login-logs", { auth: "admin", limit: 120, window: 60 }],
  ["GET /api/admin/audit", { auth: "admin", limit: 120, window: 60 }],
  ["POST /api/admin/secret", { auth: "admin", body: 4 * 1024, limit: 60, window: 60 }],
  ["POST /api/admin/ban", { auth: "admin", body: 2 * 1024, limit: 60, window: 60 }],
  ["POST /api/admin/logout-user", { auth: "admin", body: 2 * 1024, limit: 60, window: 60 }],
  ["POST /api/admin/delete-user", { auth: "admin", body: 2 * 1024, limit: 30, window: 60 }],
  ["POST /api/admin/task12/import", { auth: "migration_admin", body: 512 * 1024, limit: 10, window: 60, import: true }],
  ["GET /api/admin/task12/import/status", { auth: "migration_admin", limit: 30, window: 60, import: true }],
]);

const METHODS_BY_PATH = new Map();
for (const key of ROUTES.keys()) {
  const [method, path] = key.split(" ");
  if (!METHODS_BY_PATH.has(path)) METHODS_BY_PATH.set(path, new Set());
  METHODS_BY_PATH.get(path).add(method);
}

function requestId(context) {
  return context.data?.requestId || "";
}

function response(payload, status, context, headers = {}) {
  return jsonResponse(payload, status, requestId(context), headers);
}

async function readJson(request, maximumBytes) {
  if (!maximumBytes) return {};
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > maximumBytes) throw new Task12Error("请求内容过大", 413, "request_too_large");
  const body = await request.arrayBuffer();
  if (body.byteLength > maximumBytes) throw new Task12Error("请求内容过大", 413, "request_too_large");
  try { return JSON.parse(new TextDecoder().decode(body) || "{}"); }
  catch (_) { throw new Task12Error("请求 JSON 格式无效", 400, "invalid_json"); }
}

function authenticationError(result, context) {
  const messages = {
    authentication_required: "请先登录",
    canonical_session_invalid: "登录会话无效，请重新登录",
    session_expired: "登录会话已过期，请重新登录",
    session_revoked: "登录会话已被撤销，请重新登录",
    session_generation_invalid: "账户安全状态已变化，请重新登录",
    account_deleted: "账户已删除",
    account_banned: "账户已被封禁",
  };
  const code = String(result.code || (result.status === 401 ? "canonical_session_invalid" : "account_unavailable"));
  return apiError(code, messages[code] || "账户不可用", result.status || 403, requestId(context));
}

async function cloudAuthentication(context, requirement) {
  if (requirement === "public" || requirement === "optional") return null;
  const result = await resolveTask12Account(context);
  if (!result.authenticated) return authenticationError(result, context);
  if (requirement === "admin" && !result.account.is_admin) {
    return apiError("forbidden", "无管理员权限", 403, requestId(context));
  }
  return result.account;
}

async function migrationAuthentication(context, flags) {
  if (!flags.task12CloudAccounts) {
    return apiError("cloud_accounts_required", "迁移接口只接受云端管理员会话", 503, requestId(context));
  }
  const cloud = await resolveTask12Account(context, { touch: false });
  if (!cloud.authenticated) return authenticationError(cloud, context);
  if (!cloud.account.is_super_admin) return apiError("forbidden", "无管理员权限", 403, requestId(context));
  return cloud.account;
}

function loginSubject(context) {
  return String(context.request.headers.get("CF-Connecting-IP") || "anonymous").slice(0, 80);
}

function passwordOptions(context) {
  const passwordPepper = String(context.env.WYJ_TASK12_PASSWORD_PEPPER || "");
  if (!passwordPepperConfigured(passwordPepper)) {
    throw new Task12Error(
      "云端账户密码保护 Secret 尚未配置",
      503,
      "task12_password_pepper_not_configured",
      true,
    );
  }
  return { passwordPepper, env: context.env, requestId: requestId(context) };
}

async function businessAccount(context, account, flags) {
  if (flags.task13CloudReads) return await enrichAccountWithTask13(context.env.WYJ_DB, account);
  return account;
}

async function loginFailureKey(context) {
  return await sha256Hex(`task12-login\u0000${loginSubject(context)}`);
}

async function loginFailureState(context) {
  const key = await loginFailureKey(context);
  const now = Math.floor(Date.now() / 1000);
  const row = await context.env.WYJ_DB.prepare(
    "SELECT failure_count, expires_at FROM task12_auth_failure_windows WHERE bucket_key = ?1",
  ).bind(key).first();
  if (!row || Number(row.expires_at) <= now) return { limited: false, key, now };
  return { limited: Number(row.failure_count) >= LOGIN_FAILURE_LIMIT, key, now, retryAfter: Number(row.expires_at) - now };
}

async function recordLoginFailure(context, state) {
  const expiresAt = state.now + LOGIN_FAILURE_WINDOW_SECONDS;
  await context.env.WYJ_DB.prepare(`INSERT INTO task12_auth_failure_windows (bucket_key, failure_count, expires_at)
    VALUES (?1, 1, ?2)
    ON CONFLICT(bucket_key) DO UPDATE SET
      failure_count = CASE WHEN task12_auth_failure_windows.expires_at <= ?3 THEN 1 ELSE failure_count + 1 END,
      expires_at = CASE WHEN task12_auth_failure_windows.expires_at <= ?3 THEN ?2 ELSE expires_at END`)
    .bind(state.key, expiresAt, state.now).run();
}

async function clearLoginFailures(context, state) {
  await context.env.WYJ_DB.prepare("DELETE FROM task12_auth_failure_windows WHERE bucket_key = ?1")
    .bind(state.key).run();
}

async function safeLoginAudit(context, username, success, reason, user = null) {
  try { await recordLoginEvent(context.env.WYJ_DB, username, success, reason, loginContext(context.request), user); }
  catch (_) { /* Audit storage failure must not disclose credentials or block authentication. */ }
}

async function executeRoute(context, descriptor, account, flags) {
  const path = new URL(context.request.url).pathname;
  const method = context.request.method.toUpperCase();
  const db = context.env.WYJ_DB;
  if (method === "GET") {
    if (path === "/api/me") {
      const enriched = await businessAccount(context, account, flags);
      return response({ ok: true, account: enriched }, 200, context);
    }
    if (path === "/api/admin/users") {
      const requestUrl = new URL(context.request.url);
      const cloudPage = await listUsers(db, account, {
        query: requestUrl.searchParams.get("q") || "",
        match: requestUrl.searchParams.get("match") || "partial",
        page: requestUrl.searchParams.get("page") || "1",
        limit: requestUrl.searchParams.get("limit") || "30",
      });
      if (flags.task13CloudReads) {
        const users = await enrichAccountsWithTask13(db, cloudPage.users);
        return response({ ok: true, ...cloudPage, users }, 200, context);
      }
      return response({ ok: true, ...cloudPage }, 200, context);
    }
    if (path === "/api/admin/login-logs") return response({ ok: true, logs: await listLoginAudit(db, account) }, 200, context);
    if (path === "/api/admin/audit") {
      const [cloudLogs, membershipLogs, task18Logs, feedbackLogs] = await Promise.all([
        listAccountAudit(db, account),
        flags.task13CloudReads ? listTask13Audit(db) : Promise.resolve([]),
        flags.task18AdminMessages ? listAdminActionAudit(db, account) : Promise.resolve([]),
        flags.task11CloudReads ? listFeedbackAudit(db, account) : Promise.resolve([]),
      ]);
      const logs = [...cloudLogs, ...membershipLogs, ...task18Logs, ...feedbackLogs]
        .sort((left, right) => String(right.created_at || "").localeCompare(String(left.created_at || "")))
        .slice(0, 500);
      return response({ ok: true, logs }, 200, context);
    }
    if (path === "/api/admin/task12/import/status") {
      return response({ ok: true, schema_version: TASK12_SCHEMA_VERSION, counts: await task12ImportCounts(db) }, 200, context);
    }
  }
  const payload = await readJson(context.request, descriptor.body);
  if (path === "/api/register") {
    requireAllowedFields(payload, new Set(["username", "secret", "confirm_secret", "terms_accepted", "policy_versions"]));
    validateConsent(payload);
    if (!await hasTask27(db)) throw new Task12Error('注册政策记录尚未就绪，请稍后重试',503,'task27_policy_schema_not_ready',true);
    if (String(payload.secret || "") !== String(payload.confirm_secret || "")) {
      throw new Task12Error("两次输入的登录密码不一致", 400, "secret_mismatch");
    }
    return response({
      ok: true,
      account: await registerAccount(db, payload.username, payload.secret, { ...passwordOptions(context), registrationConsent: payload }),
    }, 201, context);
  }
  if (path === "/api/login") {
    requireAllowedFields(payload, new Set(["username", "secret"]));
    const state = await loginFailureState(context);
    if (state.limited) {
      await safeLoginAudit(context, payload.username, false, "login_rate_limited");
      try {
        const normName = String(payload.username || "").trim().toLowerCase();
        if (normName) {
          const targetRow = await db.prepare("SELECT id, username FROM task12_users WHERE username_normalized = ? LIMIT 1").bind(normName).first();
          if (targetRow?.id) {
            const bucket = Math.floor(Date.now() / (LOGIN_FAILURE_WINDOW_SECONDS * 1000));
            await notifyAutomaticBusinessEmail(context, {
              kind: "session_security_notice",
              userId: targetRow.id,
              username: targetRow.username,
              triggerSource: "login_rate_limited",
              idempotencyKey: `auto:login_rl:${targetRow.id}:${bucket}`,
              detail: "检测到您的账户在短时间内多次登录失败并触发了安全限流保护，如非本人操作请及时检查账户安全并修改密码。",
            });
            await emitSystemNotification(context, {
              userId: targetRow.id,
              sourceEvent: "login_rate_limited",
              template: { id:'login_limit' },
              eventKey: `login-rl:${targetRow.id}:${bucket}`,
              title: "检测到多次登录失败触发安全限流",
              body: `您的账户在 ${formatEventTimeLabel()} 因连续登录失败触发了安全限流保护。如非本人操作，请及时修改密码并核查安全设置。`,
            }).catch(() => {});
          }
        }
      } catch {
        // non-blocking email notification
      }
      return apiError("login_rate_limited", "登录失败次数过多，请稍后再试", 429, requestId(context), {
        retryable: true, headers: { "Retry-After": String(Math.max(1, state.retryAfter || LOGIN_FAILURE_WINDOW_SECONDS)) },
      });
    }
    const identifier=await reserveLoginAttempt(context,payload.username);
    if(!identifier.allowed){
      await safeLoginAudit(context,payload.username,false,'login_identifier_rate_limited');
      return apiError('login_rate_limited','登录尝试过于频繁，请稍后重试',429,requestId(context),{retryable:true,headers:{'Retry-After':String(identifier.retryAfter)}});
    }
    try {
      const result = await loginAccount(
        db, payload.username, payload.secret, context.request, passwordOptions(context),
      );
      await acceptLoginPassword(context,identifier);
      if (result.mfa_required || result.password_change_required) {
        return response({ok:true,...result},200,context);
      }
      await clearLoginFailures(context, state);
      await safeLoginAudit(context, payload.username, true, "success", result.account);
      await emitNewSessionLoginIfDistinct(context, {
        userId: result.account.id,
        clientKind: "browser",
        userAgent: context.request.headers.get("User-Agent") || "",
      }).catch(() => {});
      let enriched = result.account;
      try {
        enriched = await businessAccount(context, result.account, flags);
      } catch (_) {
        enriched = { ...result.account, membership_state_unavailable: true };
      }
      return response({ ok: true, session: result.session, model: "Cloudflare account", account: enriched }, 200, context, {
        "Set-Cookie": webDownloadSessionCookie(context.request, result.session),
      });
    } catch (error) {
      await settleLoginError(context,identifier,error);
      if (error instanceof Task12Error) {
        if (!error.retryable) await recordLoginFailure(context, state);
        await safeLoginAudit(context, payload.username, false, error.code);
      }
      throw publicLoginError(error);
    }
  }
  if (path === "/api/logout") {
    await logoutAccount(db, task20TokenFromRequest(context.request));
    return response({ ok: true }, 200, context, {
      "Set-Cookie": [clearTask20AccessCookie(), ...clearWebDownloadSessionCookies(context.request)],
    });
  }
  if (path === "/api/account/logout-all") {
    await logoutAllAccounts(db, account);
    try {
      await emitSystemNotification(context, {
        userId: account.id,
        sourceEvent: "logout_all",
        template: { id:'logout' },
        eventKey: `logout-all:${account.id}:${requestId(context) || crypto.randomUUID()}`,
        title: "已退出全部设备登录会话",
        body: `您已于 ${formatEventTimeLabel()} 执行“退出全部设备”操作，名下所有已登录设备会话均已立即注销。`,
      });
    } catch {}
    try {
      await notifyAutomaticBusinessEmail(context, {
        kind: "session_security_notice",
        userId: account.id,
        username: account.username,
        triggerSource: "account_logout_all",
        detail: "您已执行“退出全部设备”操作，名下所有已登录设备会话均已立即注销。",
      });
    } catch {
      // non-blocking
    }
    return response({ ok: true, session_invalidated: true }, 200, context, {
      "Set-Cookie": [clearTask20AccessCookie(), ...clearWebDownloadSessionCookies(context.request)],
    });
  }
  if (path === "/api/account/secret") {
    requireAllowedFields(payload, new Set(["current_secret", "new_secret", "confirm_secret"]));
    if ("confirm_secret" in payload && String(payload.new_secret || "") !== String(payload.confirm_secret || "")) {
      throw new Task12Error("两次输入的新密码不一致", 400, "secret_mismatch");
    }
    await changeOwnSecret(db, account, payload.current_secret, payload.new_secret, passwordOptions(context));
    try {
      await emitSystemNotification(context, {
        userId: account.id,
        sourceEvent: "password_changed",
        template: { id:'changed' },
        eventKey: `pw-change:${account.id}:${requestId(context) || crypto.randomUUID()}`,
        title: "登录密码已修改",
        body: `您的登录密码已于 ${formatEventTimeLabel()} 修改成功，原有登录会话已撤销。如非本人操作，请立即联系支持。`,
      });
    } catch {}
    try {
      await notifyAutomaticBusinessEmail(context, {
        kind: "password_changed_notice",
        userId: account.id,
        username: account.username,
        triggerSource: "account_secret_change",
        detail: "您的登录密码刚刚修改成功，原有全部设备会话已注销，请使用新密码重新登录。",
      });
    } catch {
      // non-blocking
    }
    return response({ ok: true, session_invalidated: true }, 200, context, {
      "Set-Cookie": [clearTask20AccessCookie(), ...clearWebDownloadSessionCookies(context.request)],
    });
  }
  if (path === "/api/account/delete") {
    requireAllowedFields(payload, new Set(["secret"]));
    await deleteOwnAccount(db, account, payload.secret, {
      ...passwordOptions(context),
      storage: context.env?.WYJ_STORAGE || null,
      env: context.env,
    });
    nudgeAccountErasureOutbox(context, account.id);
    return response({ ok: true, account_deleted: true }, 200, context, {
      "Set-Cookie": [clearTask20AccessCookie(), ...clearWebDownloadSessionCookies(context.request)],
    });
  }
  const userId = String(payload.user_id || "");
  if (path === "/api/admin/secret") {
    requireAllowedFields(payload, new Set(["user_id", "secret"]));
    await adminResetSecret(db, account, userId, payload.secret, passwordOptions(context));
    try {
      await emitSystemNotification(context, {
        userId,
        sourceEvent: "password_reset",
        template: { id:'reset' },
        eventKey: `admin-reset:${userId}:${requestId(context) || crypto.randomUUID()}`,
        title: "登录密码已由管理员重置",
        body: `授权管理员已于 ${formatEventTimeLabel()} 为您重置登录密码并注销旧会话，请使用新凭据重新登录。`,
      });
    } catch {}
    try {
      const targetRow = await db.prepare("SELECT username FROM task12_users WHERE id = ? LIMIT 1").bind(userId).first();
      await notifyAutomaticBusinessEmail(context, {
        kind: "password_reset_notice",
        userId,
        username: targetRow?.username || "用户",
        actorUserId: account.id,
        triggerSource: "admin_secret_reset",
        detail: "授权管理员为您重置了登录密码并注销旧会话，请使用新凭据重新登录。",
      });
    } catch {
      // non-blocking
    }
    return response({ ok: true, session_invalidated: true }, 200, context);
  }
  if (path === "/api/admin/ban") {
    requireAllowedFields(payload, new Set(["user_id", "banned"]));
    await adminSetBan(db, account, userId, Boolean(payload.banned));
    if (!Boolean(payload.banned)) {
      await emitSystemNotification(context, {
        userId,
        sourceEvent: "admin_ban_changed",
        template: { id:'unblocked' },
        eventKey: `admin-unban:${userId}:${requestId(context) || crypto.randomUUID()}`,
        title: "账户限制状态已解除",
        body: `您的账户封禁限制已于 ${formatEventTimeLabel()} 解除，现可正常恢复使用。`,
      }).catch(() => {});
    }
    return response({ ok: true, session_invalidated: Boolean(payload.banned) }, 200, context);
  }
  if (path === "/api/admin/logout-user") {
    requireAllowedFields(payload, new Set(["user_id"]));
    await adminForceLogout(db, account, userId);
    try {
      await emitSystemNotification(context, {
        userId,
        sourceEvent: "admin_force_logout",
        template: { id:'forced' },
        eventKey: `admin-force-logout:${userId}:${requestId(context) || crypto.randomUUID()}`,
        title: "管理员已执行全端强制下线",
        body: `管理员已于 ${formatEventTimeLabel()} 对您的账户执行强制全端下线，原有设备会话均已失效，请重新登录确认账户安全。`,
      });
    } catch {}
    try {
      const targetRow = await db.prepare("SELECT username FROM task12_users WHERE id = ? LIMIT 1").bind(userId).first();
      await notifyAutomaticBusinessEmail(context, {
        kind: "session_security_notice",
        userId,
        username: targetRow?.username || "用户",
        actorUserId: account.id,
        triggerSource: "admin_force_logout",
        detail: "管理员已为您执行强制全端下线，原有设备会话均已失效，请重新登录确认账户安全。",
      });
    } catch {
      // non-blocking
    }
    return response({ ok: true }, 200, context);
  }
  if (path === "/api/admin/delete-user") {
    requireAllowedFields(payload, new Set(["user_id"]));
    await adminDeleteUser(db, account, userId, context.env);
    nudgeAccountErasureOutbox(context, userId);
    return response({ ok: true }, 200, context);
  }
  if (path === "/api/admin/task12/import") {
    return response({ ok: true, ...await importTask12Batch(db, account, payload) }, 200, context);
  }
  throw new Task12Error("账户接口不存在", 404, "task12_route_not_found");
}

function cloudFailure(error, context) {
  const classification = classifyCloudError(error);
  return apiError(`task12_${classification}`, "云端账户服务暂时不可用，请稍后重试", 503, requestId(context), { retryable: true });
}

export async function handleTask12Request(context) {
  const url = new URL(context.request.url);
  const method = context.request.method.toUpperCase();
  const descriptor = ROUTES.get(`${method} ${url.pathname}`);
  if (!descriptor) {
    const allowed = METHODS_BY_PATH.get(url.pathname);
    if (!allowed) return null;
    return apiError("method_not_allowed", "此接口不支持当前请求方法", 405, requestId(context), {
      headers: { Allow: [...allowed].join(", ") },
    });
  }
  const flags = featureFlags(context.env);
  if (descriptor.import) {
    if (!flags.task12Import) return apiError("task12_import_disabled", "Task 12 导入接口未启用", 404, requestId(context));
    if (String(context.env?.WYJ_ENVIRONMENT || "").toLowerCase() === "production") {
      const confirmed = context.request.headers.get("X-WYJ-Task12-Production-Confirm") === "TASK12-PRODUCTION-ACCOUNT-MIGRATION";
      if (!flags.task12ProductionImport || !confirmed) {
        return apiError("task12_production_import_confirmation_required", "Production 账户导入需要单独启用并明确确认", 403, requestId(context));
      }
    }
  } else if (!flags.task12CloudAccounts) {
    return apiError("cloud_accounts_disabled", "云端账户服务当前未启用", 503, requestId(context));
  }

  try {
    if (!await ensureTask12Schema(context.env.WYJ_DB)) {
      throw new Task12Error("云端账户数据结构尚未就绪", 503, "task12_schema_not_ready", true);
    }
    const account = descriptor.auth === "migration_admin"
      ? await migrationAuthentication(context, flags)
      : await cloudAuthentication(context, descriptor.auth);
    if (account instanceof Response) return account;
    if (descriptor.limit) {
      const rate = await enforceD1RateLimit(context, {
        enabled: flags.d1RateLimit, limit: descriptor.limit, windowSeconds: descriptor.window,
        scope: `${method}:${url.pathname}`, subject: account?.id || undefined,
      });
      if (!rate.allowed) {
        return apiError("account_rate_limited", "账户操作过于频繁，请稍后再试", 429, requestId(context), {
          retryable: true, headers: { "Retry-After": String(rate.retryAfter || 60) },
        });
      }
    }
    return await executeRoute(context, descriptor, account, flags);
  } catch (error) {
    if (error instanceof Task12Error) {
      return apiError(error.code, error.message, error.status, requestId(context), {
        retryable: error.retryable,
        details: error.messageParams && { message_params: error.messageParams },
      });
    }
    if (error instanceof EmailServiceError) {
      const status = Number(error.status || 503);
      return apiError(error.code || "email_service_error", error.message, status, requestId(context), {
        retryable: Boolean(error.retryable),
        ...(status === 429 ? { headers: { "Retry-After": String(error?.details?.retry_after || 60) } } : {}),
      });
    }
    console.error(JSON.stringify({
      event: "task12_cloud_error", request_id: requestId(context), route: url.pathname,
      error_name: String(error?.name || "Error"),
    }));
    return cloudFailure(error, context);
  }
}

export const __testing = {
  METHODS_BY_PATH, ROUTES, clearLoginFailures, loginFailureState,
  readJson, recordLoginFailure,
};
