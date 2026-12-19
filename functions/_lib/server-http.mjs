import { apiError, enforceD1RateLimit, jsonResponse } from "./cloudflare-foundation.mjs";

// The middleware is the only place that generates a correlation ID.
export function requestId(context) {
  return context.data?.requestId || "";
}

export function response(payload, status, context, headers = {}) {
  return jsonResponse(payload, status, requestId(context), headers);
}

// Keep declaration order for Allow. Dispatch, feature flags and authorization
// stay with the route owner.
export function methodsByPath(routes) {
  const methods = new Map();
  for (const key of routes.keys()) {
    const [method, path] = key.split(" ");
    if (!methods.has(path)) methods.set(path, new Set());
    methods.get(path).add(method);
  }
  return methods;
}

export function methodNotAllowed(allowed, id, message = "此接口不支持当前请求方法") {
  return apiError("method_not_allowed", message, 405, id, {
    headers: { Allow: [...allowed].join(", ") },
  });
}

// The handler owns identity, bucket scope, call order and failure policy.
export function routeRateLimit(context, flags, descriptor, { scope, subject }) {
  return enforceD1RateLimit(context, {
    enabled: flags.d1RateLimit,
    limit: descriptor.limit,
    windowSeconds: descriptor.window,
    scope,
    subject,
  });
}

// For the arrayBuffer-based handlers only. Stream limits, strict UTF-8 and
// signed bodies are separate contracts.
export function jsonReader(ErrorType, {
  objectOnly = false,
  skipWithoutLimit = false,
  tooLarge = "请求内容过大",
  invalid = "请求 JSON 格式无效",
} = {}) {
  return async function readJson(request, maximumBytes) {
    if (skipWithoutLimit && !maximumBytes) return {};
    if (Number(request.headers.get("Content-Length") || 0) > maximumBytes) {
      throw new ErrorType(tooLarge, 413, "request_too_large");
    }
    const body = await request.arrayBuffer();
    if (body.byteLength > maximumBytes) throw new ErrorType(tooLarge, 413, "request_too_large");
    let payload;
    try {
      payload = JSON.parse(new TextDecoder().decode(body) || "{}");
    } catch {
      throw new ErrorType(invalid, 400, "invalid_json");
    }
    if (objectOnly && (!payload || typeof payload !== "object" || Array.isArray(payload))) {
      throw new ErrorType(invalid, 400, "invalid_json");
    }
    return payload;
  };
}

// Called only after each handler recognizes its own public error types.
export function localizedError(error, context) {
  return apiError(error.code, error.message, error.status, requestId(context), {
    retryable: error.retryable,
    details: error.messageParams && { message_params: error.messageParams },
  });
}
