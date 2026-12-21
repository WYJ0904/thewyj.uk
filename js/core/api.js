import { displayLanguage, translate } from './locale.js?release=20261221-aeris-v70-accounts';
import { messages } from './messages.js?release=20261221-aeris-v70-accounts';
import {
  API_GET_TIMEOUT_MS,
  API_TIMEOUT_MS,
  GET_RETRYABLE_STATUS,
  STATUS_RETRY_BASE_DELAYS_MS,
} from "./config.js?release=20261221-aeris-v70-accounts";
import { accountSessionHeaders } from "./session.js?release=20261221-aeris-v70-accounts";

export function userErrorKey(code, path) {
  if (code === 'invalid_credentials' && path !== '/api/login') return 'error.verification';
  const id = 'error.' + code;
  return Object.hasOwn(messages, id) ? id : null;
}

const passwordRules = new Set(['length','upper','lower','digit','symbol','maximum','control','common']);

function parameterizedError(code, args) {
  const positive = value => Number.isSafeInteger(value) && value > 0;
  switch (code) {
    case 'secret_too_short':
      if (positive(args.min)) return translate(messages,'limits.short',{min:args.min});
      break;
    case 'secret_invalid':
      if (args.reason === 'text') return translate(messages,'limits.text');
      if (args.reason === 'line') return translate(messages,'limits.line');
      break;
    case 'secret_policy_failed': {
      if (!positive(args.min) || !Array.isArray(args.rules) || !args.rules.length ||
          args.rules.length > passwordRules.size || !args.rules.every(rule=>passwordRules.has(rule))) break;
      const rules = args.rules.map(rule=>translate(messages,'auth.'+rule,{min:args.min}));
      return translate(messages,'limits.requirements',{rules:rules.join(displayLanguage()==='ja'?'、':' · ')});
    }
    case 'membership_required':
      if (args.feature === 'quiz' && positive(args.limit)) return translate(messages,'limits.quiz',{limit:args.limit});
      if (args.feature === 'restart') return translate(messages,'limits.restart');
      if (args.feature === 'tools') return translate(messages,'limits.tools');
      if (args.feature === 'config') return translate(messages,'limits.config');
      if (args.feature === 'temporary') return translate(messages,'limits.temporary');
      break;
    case 'file_too_large':
      if (!positive(args.mb)) break;
      if (args.media === 'file') return translate(messages,'limits.file',{mb:args.mb});
      if (args.media === 'video') return translate(messages,'limits.video',{mb:args.mb});
      break;
    case 'workflow_step_fields_invalid':
    case 'workflow_step_id_invalid':
    case 'workflow_tool_invalid':
    case 'workflow_type_mismatch':
    case 'workflow_config_invalid': {
      const messagesByError = {
        workflow_step_fields_invalid:'limits.wfFields', workflow_step_id_invalid:'limits.wfId',
        workflow_tool_invalid:'limits.wfTool', workflow_type_mismatch:'limits.wfType',
      };
      const bySetting = {
        general:'limits.wfConfig', encoding:'limits.wfEncoding', sort:'limits.wfSort',
        lines:'limits.wfLines', size:'limits.wfSize', format:'limits.wfFormat', watermark:'limits.wfWatermark',
      };
      if (!positive(args.step)) break;
      const id = code === 'workflow_config_invalid'
        ? Object.hasOwn(bySetting,args.setting) && bySetting[args.setting] : messagesByError[code];
      if (id) return translate(messages,id,{step:args.step});
      break;
    }
    case 'feedback_field_required':
    case 'feedback_field_too_long':
    case 'feedback_field_invalid': {
      const id = 'reportField.' + args.field;
      if (!Object.hasOwn(messages,id)) break;
      const field = translate(messages,id);
      if (code === 'feedback_field_required') return translate(messages,'limits.fieldRequired',{field});
      if (code === 'feedback_field_invalid') return translate(messages,'limits.fieldInvalid',{field});
      if (positive(args.limit)) return translate(messages,'limits.fieldLength',{field,limit:args.limit});
      break;
    }
    case 'clipboard_text_too_large':
      if (positive(args.kb)) return translate(messages,'limits.clipboard',{kb:args.kb});
      break;
    case 'privacy_confirmation_mismatch':
      if (typeof args.phrase === 'string' && /^DELETE [A-Z_0-9 ]{1,80}$/.test(args.phrase)) {
        return translate(messages,'limits.confirmation',{phrase:args.phrase});
      }
      break;
    case 'email_batch_limit_exceeded':
      if (!positive(args.limit)) break;
      if (args.scope === 'site') return translate(messages,'limits.siteMail',{limit:args.limit});
      if (args.scope === 'selected') return translate(messages,'limits.selectedMail',{limit:args.limit});
      break;
    case 'email_admin_rate_limited':
      if (positive(args.limit) && Number.isSafeInteger(args.sent) && args.sent >= 0) {
        return translate(messages,'limits.mailRate',{limit:args.limit,sent:args.sent});
      }
      break;
    case 'email_bulk_cooldown_active':
      if (positive(args.minutes)) return translate(messages,'limits.mailCool',{minutes:args.minutes});
      break;
    case 'email_confirm_phrase_invalid':
      if (args.phrase === 'CONFIRM-ALL-VERIFIED') return translate(messages,'limits.mailConfirm',{phrase:args.phrase});
      break;
    case 'email_retry_limit_reached':
      if (positive(args.limit)) return translate(messages,'limits.mailRetry',{limit:args.limit});
      break;
    case 'message_multiple_targets_invalid':
      if (positive(args.limit)) return translate(messages,'limits.recipientCount',{limit:args.limit});
      break;
    case 'temporary_content_too_large':
      if (positive(args.limit)) return translate(messages,'limits.temporarySize',{limit:args.limit});
      break;
    case 'temporary_number_invalid':
    case 'transfer_number_invalid':
      if (Number.isSafeInteger(args.min) && Number.isSafeInteger(args.max) && args.min <= args.max) {
        return translate(messages,'limits.range',{min:args.min,max:args.max});
      }
      break;
    case 'payment_status_invalid':
      if (args.reason === 'no_confirmation') return translate(messages,'limits.paymentClosed');
      if (args.reason === 'confirmed') return translate(messages,'limits.paymentConfirmed');
      if (args.reason === 'changed') return translate(messages,'limits.paymentStale');
      break;
    case 'payment_user_invalid':
      if (args.reason === 'admin') return translate(messages,'limits.adminPurchase');
      if (args.reason === 'owner') return translate(messages,'limits.ownerPurchase');
      if (args.reason === 'missing') return translate(messages,'limits.payerMissing');
      break;
    case 'request_already_processed':
      if (args.reason === 'not_confirmed') return translate(messages,'limits.ownerPayment');
      if (args.reason === 'processed') return translate(messages,'limits.donePayment');
      if (args.reason === 'completed') return translate(messages,'limits.committed');
      break;
    case 'payment_processing_failed':
      if (args.reason === 'failed') return translate(messages,'limits.noChange');
      break;
    case 'tts_text_too_long':
      if (positive(args.limit)) return translate(messages,'limits.speech',{limit:args.limit});
  }
  return null;
}

export function responseMessage(data, path) {
  if (/^(gpt_|GPT_BUDGET_UNAVAILABLE$)/.test(data?.code)) {
    const key = userErrorKey(data.code, path);
    if (key) return translate(messages, key);
  }
  if (!data || displayLanguage() === 'zh-CN') return data?.error;
  if (data.message_params) {
    const text = parameterizedError(data.code, data.message_params);
    if (text) return text;
  }
  const key = userErrorKey(data.code, path);
  return key ? translate(messages, key) : data.error;
}

export const CANONICAL_SESSION_ERROR_CODES = new Set([
  "authentication_required",
  "canonical_session_invalid",
  "session_expired",
  "session_revoked",
  "session_generation_invalid",
  "account_deleted",
  "account_banned",
]);

export function isCanonicalSessionFailure(payload) {
  return CANONICAL_SESSION_ERROR_CODES.has(String(payload?.code || ""));
}

const TRANSIENT_STATUS_CODES = new Set([408, 425, 429, 500, 502, 503, 504, 530]);
const TRANSIENT_ERROR_CODES = new Set([
  "request_timeout",
  "network_error",
  "temporarily_unavailable",
  "idempotency_busy",
  "idempotency_in_progress",
  "task11_storage_unavailable",
  "task14_database_unavailable",
  "task15_storage_unavailable",
  "storage_unavailable",
]);

export function classifyNetworkFailure(error, responseStatus = 0, payload = null) {
  const status = Number(responseStatus || error?.status || 0);
  const code = String(payload?.code || error?.code || "");
  if (globalThis.navigator?.onLine === false) return "offline";
  if (code === "request_timeout" || error?.name === "TimeoutError") return "timeout";
  if (isCanonicalSessionFailure(payload || error)) return "auth_invalid";
  if (code === "membership_required" || status === 403) return "entitlement_denied";
  if (TRANSIENT_STATUS_CODES.has(status) || error?.retryable === true || TRANSIENT_ERROR_CODES.has(code)) {
    return "server_transient";
  }
  if (status >= 400 && status < 500) return "business_rejected";
  if (error?.name === "AbortError" && code === "account_changed") return "account_changed";
  if (error?.name === "AbortError") return "aborted";
  if (error && !status) return "unreachable";
  return "business_rejected";
}

export function isTransientNetworkError(error, responseStatus = 0, payload = null) {
  const kind = classifyNetworkFailure(error, responseStatus, payload);
  return kind === "offline" || kind === "timeout" || kind === "server_transient" || kind === "unreachable";
}

export function isPermanentBusinessError(error, responseStatus = 0, payload = null) {
  const kind = classifyNetworkFailure(error, responseStatus, payload);
  return kind === "business_rejected" || kind === "entitlement_denied";
}

export async function fetchWithTimeout(url, options = {}, timeoutMs = API_TIMEOUT_MS) {
  const { controller: suppliedController, signal: suppliedSignal, ...requestOptions } = options;
  const externalSignal = suppliedController?.signal || suppliedSignal || null;
  const controller = new AbortController();
  let timedOut = false;
  const abortFromExternal = () => controller.abort();
  if (externalSignal?.aborted) controller.abort();
  else externalSignal?.addEventListener("abort", abortFromExternal, { once: true });
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, { ...requestOptions, signal: controller.signal });
  } catch (error) {
    if (error.name === "AbortError") {
      const wrapped = new Error(timedOut ? translate(messages, 'connection.timeout') : translate(messages, 'connection.abort'));
      wrapped.name = timedOut ? "TimeoutError" : "AbortError";
      wrapped.code = timedOut ? "request_timeout" : "request_aborted";
      throw wrapped;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener("abort", abortFromExternal);
  }
}

export function retryDelayWithJitter(baseMilliseconds) {
  if (!baseMilliseconds) return 0;
  const jitter = Math.floor(Math.random() * Math.max(80, baseMilliseconds * 0.35));
  return baseMilliseconds + jitter;
}

export function waitForDelay(milliseconds, signal = null) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const error = new Error(translate(messages, 'connection.abort'));
      error.name = "AbortError";
      reject(error);
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, milliseconds);
    const abort = () => {
      window.clearTimeout(timer);
      const error = new Error(translate(messages, 'connection.abort'));
      error.name = "AbortError";
      reject(error);
    };
    signal?.addEventListener("abort", abort, { once: true });
  });
}

export function createApiClient({
  getSession,
  backendErrorMessage,
  markBackendReachable,
  markGetReachable,
  markNetworkFailure,
  handleSessionExpired,
  handleMembershipRequired,
}) {
  function assertSessionOwner(owner) {
    if (owner === getSession()) return;
    const error = new Error(translate(messages, 'connection.owner'));
    error.name = "AbortError";
    error.code = "account_changed";
    throw error;
  }
  async function requestJsonGet(path, options = {}) {
    const authenticated = options.authenticated === true;
    const owner = authenticated ? getSession() : null;
    const searchKey = authenticated && path.startsWith('/api/knowledge/search?') ? crypto.randomUUID() : null;
    let lastError = new Error(translate(messages, 'connection.network'));
    for (let attempt = 0; attempt < STATUS_RETRY_BASE_DELAYS_MS.length; attempt += 1) {
      const delay = retryDelayWithJitter(STATUS_RETRY_BASE_DELAYS_MS[attempt]);
      if (delay) await waitForDelay(delay, options.controller?.signal);
      if (authenticated) assertSessionOwner(owner);
      let response;
      try {
        response = await fetchWithTimeout(path, {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
          headers: { ...(authenticated ? accountSessionHeaders(owner) : {}),
            ...(searchKey ? { 'X-Idempotency-Key':searchKey,'X-WYJ-Language':displayLanguage() } : {}),
            ...(authenticated && path === "/api/ai/settings" ? { "X-WYJ-Language":displayLanguage() } : {}),
            ...(authenticated && path.startsWith("/api/search?") ? { "X-Aeris-Display-Language": displayLanguage() } : {}),
            ...(authenticated && (options.financeMoneyVersion === 2 || /^\/api\/(finance|notification)\//.test(path)) ? { 'X-Finance-Money-Version': '3' } : {}) },
          controller: options.controller,
        }, options.timeoutMs || API_GET_TIMEOUT_MS);
      } catch (networkError) {
        if (authenticated) assertSessionOwner(owner);
        if (networkError?.name === "AbortError") throw networkError;
        const message = backendErrorMessage(networkError);
        markNetworkFailure(message, "get");
        lastError = new Error(message);
        if (attempt < STATUS_RETRY_BASE_DELAYS_MS.length - 1) continue;
        throw lastError;
      }

      const data = await response.json().catch(() => ({}));
      if (authenticated) assertSessionOwner(owner);
      if (response.ok) {
        markGetReachable(data);
        return data;
      }
      if (authenticated && isCanonicalSessionFailure(data)) {
        handleSessionExpired({ replace: true, code: data.code });
        const error = new Error(responseMessage(data, path) || translate(messages, 'connection.expired'));
        error.code = data.code;
        error.status = response.status;
        throw error;
      }
      if (GET_RETRYABLE_STATUS.has(response.status) && attempt < STATUS_RETRY_BASE_DELAYS_MS.length - 1) {
        lastError = new Error(translate(messages, 'connection.restoring'));
        lastError.status = response.status;
        continue;
      }
      const message = GET_RETRYABLE_STATUS.has(response.status)
        ? backendErrorMessage({ status: response.status })
        : responseMessage(data, path) || translate(messages, 'connection.http', {status:response.status});
      const error = new Error(message);
      error.code = data.code || "request_failed";
      error.status = response.status;
      throw error;
    }
    throw lastError;
  }

  async function apiGet(path, options = {}) {
    return requestJsonGet(path, { ...options, authenticated: true });
  }

  async function api(path, body = {}, options = {}) {
    const owner = getSession();
    const method = String(options.method || "POST").toUpperCase();
    const requestBody = body === undefined && method === "DELETE" ? undefined : JSON.stringify(body);
    let response;
    try {
      response = await fetchWithTimeout(path, {
        method,
        cache: "no-store",
        credentials: "same-origin",
        headers: { ...(requestBody !== undefined ? { "Content-Type": "application/json" } : {}), ...accountSessionHeaders(owner),
          ...(/^\/api\/(?:ai\/settings|judge|rubric|japanese\/readings|vocabulary\/suggest|knowledge\/|curriculum\/|finance\/ai\/)/.test(path)
            ? { 'X-Idempotency-Key':crypto.randomUUID(),'X-WYJ-Language':displayLanguage() } : {}),
          ...(options.headers || {}),
          ...(/^\/api\/(finance|notification)\//.test(path) ? { 'X-Finance-Money-Version': '3' } : {}) },
        ...(requestBody !== undefined ? { body: requestBody } : {}),
        controller: options.controller,
        signal: options.signal,
      }, options.timeoutMs || API_TIMEOUT_MS);
    } catch (error) {
      assertSessionOwner(owner);
      if (error.name === "AbortError") throw error;
      const message = backendErrorMessage(error);
      markNetworkFailure(message, "api");
      throw new Error(message);
    }
    const data = await response.json().catch(() => ({}));
    assertSessionOwner(owner);
    if (response.ok || response.status < 500) markBackendReachable(data);
    if (!response.ok) {
      if (isCanonicalSessionFailure(data)) {
        handleSessionExpired({ code: data.code });
        const error = new Error(responseMessage(data, path) || translate(messages, 'connection.expired'));
        error.code = data.code;
        error.status = response.status;
        throw error;
      }
      const error = new Error(responseMessage(data, path) || translate(messages, 'connection.failed'));
      error.code = data.code || "request_failed";
      error.status = response.status;
      if (typeof data.retryable === "boolean") error.retryable = data.retryable;
      if (error.code === "membership_required") handleMembershipRequired();
      throw error;
    }
    return data;
  }

  function uploadApi(path, body = {}, options = {}) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const controller = options.controller || new AbortController();
      const abortRequest = () => xhr.abort();
      let completed = false;
      const finish = (callback) => {
        if (completed) return;
        completed = true;
        controller.signal.removeEventListener("abort", abortRequest);
        callback();
      };
      xhr.open("POST", path, true);
      xhr.timeout = options.timeoutMs || 180000;
      xhr.setRequestHeader("Content-Type", "application/json");
      const sessionHeaders = accountSessionHeaders(getSession());
      for (const [name, value] of Object.entries(sessionHeaders)) xhr.setRequestHeader(name, value);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && typeof options.onProgress === "function") {
          options.onProgress(Math.max(0, Math.min(1, event.loaded / event.total)), event.loaded, event.total);
        }
      };
      xhr.onload = () => finish(() => {
        let data = {};
        try { data = JSON.parse(xhr.responseText || "{}"); } catch (_error) { data = {}; }
        if (xhr.status < 500) markBackendReachable(data);
        if (xhr.status >= 200 && xhr.status < 300) {
          if (typeof options.onProgress === "function") options.onProgress(1, 1, 1);
          resolve(data);
          return;
        }
        if (isCanonicalSessionFailure(data)) handleSessionExpired({ code: data.code });
        const error = new Error(responseMessage(data, path) || translate(messages, 'connection.failed'));
        error.code = data.code || "request_failed";
        error.status = xhr.status;
        if (error.code === "membership_required") handleMembershipRequired();
        reject(error);
      });
      xhr.onerror = () => finish(() => {
        const message = backendErrorMessage(new Error("network error"));
        markNetworkFailure(message, "upload");
        const error = new Error(message);
        error.code = "network_error";
        reject(error);
      });
      xhr.ontimeout = () => finish(() => {
        const error = new Error(translate(messages, 'connection.uploadTimeout'));
        error.code = "upload_timeout";
        reject(error);
      });
      xhr.onabort = () => finish(() => {
        const error = new Error(translate(messages, 'connection.uploadCancelled'));
        error.name = "AbortError";
        error.code = "upload_cancelled";
        reject(error);
      });
      if (controller.signal.aborted) {
        xhr.abort();
        return;
      }
      controller.signal.addEventListener("abort", abortRequest, { once: true });
      try {
        xhr.send(JSON.stringify(body));
      } catch (error) {
        finish(() => reject(error));
      }
    });
  }

  function uploadBinaryApi(path, body, options = {}) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const controller = options.controller || new AbortController();
      const abortRequest = () => xhr.abort();
      let completed = false;
      const finish = (callback) => {
        if (completed) return;
        completed = true;
        controller.signal.removeEventListener("abort", abortRequest);
        callback();
      };
      xhr.open(options.method || "PUT", path, true);
      xhr.timeout = options.timeoutMs || 600000;
      xhr.setRequestHeader("Content-Type", options.contentType || body?.type || "application/octet-stream");
      const sessionHeaders = accountSessionHeaders(getSession());
      for (const [name, value] of Object.entries(sessionHeaders)) xhr.setRequestHeader(name, value);
      if (options.roomPart) xhr.setRequestHeader("X-Room-Part", JSON.stringify(options.roomPart));
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && typeof options.onProgress === "function") {
          options.onProgress(Math.max(0, Math.min(1, event.loaded / event.total)), event.loaded, event.total);
        }
      };
      xhr.onload = () => finish(() => {
        let data = {};
        try { data = JSON.parse(xhr.responseText || "{}"); } catch (_error) { data = {}; }
        if (xhr.status < 500) markBackendReachable(data);
        if (xhr.status >= 200 && xhr.status < 300) {
          if (typeof options.onProgress === "function") options.onProgress(1, body?.size || 1, body?.size || 1);
          resolve(data);
          return;
        }
        if (isCanonicalSessionFailure(data)) handleSessionExpired({ code: data.code });
        const error = new Error(responseMessage(data, path) || translate(messages, 'connection.upload'));
        error.code = data.code || "request_failed";
        error.status = xhr.status;
        if (error.code === "membership_required") handleMembershipRequired();
        reject(error);
      });
      xhr.onerror = () => finish(() => {
        const message = backendErrorMessage(new Error("network error"));
        markNetworkFailure(message, "upload");
        const error = new Error(message);
        error.code = "network_error";
        reject(error);
      });
      xhr.ontimeout = () => finish(() => {
        const error = new Error(translate(messages, 'connection.uploadTimeout'));
        error.code = "upload_timeout";
        reject(error);
      });
      xhr.onabort = () => finish(() => {
        const error = new Error(translate(messages, 'connection.uploadCancelled'));
        error.name = "AbortError";
        error.code = "upload_cancelled";
        reject(error);
      });
      if (controller.signal.aborted) {
        xhr.abort();
        return;
      }
      controller.signal.addEventListener("abort", abortRequest, { once: true });
      try { xhr.send(body); } catch (error) { finish(() => reject(error)); }
    });
  }

  async function publicApi(path, body = {}, options = {}) {
    let response;
    try {
      response = await fetchWithTimeout(path, {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        controller: options.controller,
      }, options.timeoutMs || API_TIMEOUT_MS);
    } catch (error) {
      if (error.name === "AbortError") throw error;
      throw new Error(backendErrorMessage(error));
    }
    const data = await response.json().catch(() => ({}));
    if (response.ok || response.status < 500) markBackendReachable(data);
    if (!response.ok) {
      const error = new Error(responseMessage(data, path) || translate(messages, 'connection.failed'));
      error.code = data.code || "request_failed";
      error.status = response.status;
      throw error;
    }
    return data;
  }

  return Object.freeze({ api, apiGet, publicApi, requestJsonGet, uploadApi, uploadBinaryApi });
}
