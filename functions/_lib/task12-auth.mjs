import { Task12Error } from "./task12-model.mjs";
import { ensureTask12Schema, readTask12AuthContext, resolveSessionState } from "./task12-service.mjs";
import { task20TokenFromRequest, isTask20AndroidClient, webDownloadCookieName } from "./task20-model.mjs";
import { apiError, sha256Hex } from "./cloudflare-foundation.mjs";
import { hasTask27 } from "./task27-store.mjs";
import { policyReacceptRequired } from './task27-policy.mjs';
import { requestId } from "./server-http.mjs";

export const WEB_SESSION_CONTEXT_HEADER = "X-Aeris-Session-Context";

export function cookieOnlyWebSession(request) {
  const site = request.headers.get("Sec-Fetch-Site");
  const origin = request.headers.get("Origin");
  const matchingOrigin = origin === new URL(request.url).origin;
  if ((site && site !== "same-origin") || (origin && !matchingOrigin)
    || (!["GET", "HEAD"].includes(request.method) && site !== "same-origin" && !matchingOrigin)
    || request.headers.has("X-Session-Token") || isTask20AndroidClient(request)) return "";
  const prefix = webDownloadCookieName(request) + "=";
  const cookies = (request.headers.get("Cookie") || "").split(";").map(entry => entry.trim());
  const matching = cookies.filter(entry => entry.startsWith(prefix));
  const token = matching.length === 1 ? matching[0].slice(prefix.length) : "";
  return /^[A-Za-z0-9_-]{43}$/u.test(token) ? token : "";
}

export const webSessionContext = token => sha256Hex("aeris-web-session-context-v1:" + token);

const LIMITED_ACCESS = new Set([
  "/api/auth/session", "/api/health", "/api/me", "/api/logout", "/api/app/session", "/api/app/session/logout",
  "/api/app/session/refresh", "/api/account/logout-all", "/api/policies/accept",
  "/api/account/restrictions", "/api/notifications", "/api/notifications/read",
]);

export async function resolveTask12Account(context, options = {}) {
  const token = options.token !== undefined ? String(options.token || "") : task20TokenFromRequest(context.request);
  if (!token) return { authenticated: false, status: 401, code: "authentication_required" };
  const db = context.env?.WYJ_DB;
  const pathname = new URL(context.request.url).pathname;
  const allowRestricted = LIMITED_ACCESS.has(pathname) || (context.request.method === "GET" &&
    ["/api/features", "/api/security/overview", "/api/account/profile"].includes(pathname));
  const batched = await readTask12AuthContext(db, token);
  if (batched) {
    if (!batched.schemaReady) {
      throw new Task12Error("云端账户数据结构尚未就绪", 503, "task12_schema_not_ready", true);
    }
    const task27Enabled = batched.task27Marker === "1" ? true : await hasTask27(db);
    const state = await resolveSessionState(db, token, {
      touch: options.touch !== false,
      allowRestricted,
      prefetchedRow: batched.sessionRow,
      task27Enabled,
    });
    if (!state.account) return { authenticated: false, status: state.status, code: state.code };
    const path = new URL(context.request.url).pathname;
    if (path !== '/api/policies/accept' && await policyReacceptRequired(db, state.account.id, {
      task27Enabled,
      requirePolicyReaccept: batched.requirePolicyReaccept,
    })) {
      return { authenticated: false, status: 428, code: 'policy_consent_required' };
    }
    return { authenticated: true, account: state.account, token, touched: Boolean(state.touched) };
  }
  if (!await ensureTask12Schema(db)) {
    throw new Task12Error("云端账户数据结构尚未就绪", 503, "task12_schema_not_ready", true);
  }
  const state = await resolveSessionState(db, token, { allowRestricted, touch: options.touch !== false });
  if (!state.account) return { authenticated: false, status: state.status, code: state.code };
  const path = new URL(context.request.url).pathname;
  if (path !== '/api/policies/accept' && await policyReacceptRequired(db, state.account.id)) {
    return {authenticated:false,status:428,code:'policy_consent_required'};
  }
  return { authenticated: true, account: state.account, token, touched: Boolean(state.touched) };
}

export function authenticationError(result, context) {
  return apiError(
    String(result.code || (result.status === 401 ? "canonical_session_invalid" : "account_unavailable")),
    result.status === 401 ? "登录会话无效，请重新登录" : "账户不可用",
    result.status || 403,
    requestId(context),
  );
}

// Public/guest decisions and session resolution happen before this check.
// Do not use for routes that must audit a denied action with the actor.
export function routeAccount(result, requirement, context) {
  if (!result.authenticated) return authenticationError(result, context);
  if (requirement === "owner" && !result.account.is_super_admin) {
    return apiError("owner_required", "只有站点所有者可以执行此操作", 403, requestId(context));
  }
  if (requirement === "admin" && !result.account.is_admin) {
    return apiError("forbidden", "无管理员权限", 403, requestId(context));
  }
  return result.account;
}
