// Events and route templates must be code constants or matched route keys.
// Never serialize an exception, request, arbitrary properties, or body fields.
// Client-selected correlation IDs are echoed on the wire but may contain data.
const UUID = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const ERROR_NAMES = new Set(["Error", "TypeError", "RangeError", "SyntaxError", "AbortError", "TimeoutError", "D1_ERROR"]);
const ENVIRONMENTS = new Set(["development", "preview", "production"]);
const KINDS = new Set(["quota_exhausted", "binding_unavailable", "temporarily_unavailable"]);

export function safeRequestId(value) {
  return typeof value === "string" && UUID.test(value) ? value : undefined;
}

export function safeErrorName(error) {
  const name = error?.name;
  return ERROR_NAMES.has(name) ? name : "Error";
}

export function logServerError(event, error, { requestId, route, environment, kind } = {}) {
  const record = { event, error_name: safeErrorName(error), request_id: safeRequestId(requestId) };
  if (route) record.route = route;
  if (environment !== undefined) record.environment = ENVIRONMENTS.has(environment) ? environment : "unknown";
  if (KINDS.has(kind)) record.kind = kind;
  console.error(JSON.stringify(record));
}
