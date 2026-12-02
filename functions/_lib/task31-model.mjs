export const TASK31_SCHEMA_VERSION = "task31-observability-1";
export const TASK31_BUILD = "20261202-task31-v1";

export const TASK31_DOMAINS = Object.freeze(new Set([
  "web_api",
  "d1_storage",
  "r2_storage",
  "auth_sso",
  "finance_sync",
  "file_transfer",
  "finance_ai",
  "frontend_runtime",
  "android_client",
]));

export const FINANCE_SYNC_STAGES = Object.freeze([
  "notification_capture",
  "currency_resolve",
  "accessibility_scan",
  "local_persist",
  "cloud_upload",
  "cloud_receipt",
  "cross_client_sync",
]);

export const TASK31_SEVERITIES = Object.freeze(new Set([
  "info",
  "warn",
  "error",
  "critical",
]));

export const TASK31_PLATFORMS = Object.freeze(new Set([
  "edge",
  "web",
  "android",
]));

export const TASK31_INCIDENT_ACTIONS = Object.freeze(new Set([
  "acknowledge",
  "mute",
  "resolve",
]));

const SAFE_META_KEYS = Object.freeze(new Set([
  "retry_count",
  "queue_depth",
  "accessibility_phase",
  "currency_decision_source",
  "source_type",
  "sync_state",
  "business_state",
  "latency_ms",
  "http_status",
  "sampled",
  "component",
  "release",
  "online",
  "backlog_count",
  "duplicate_count",
]));

const SENSITIVE_TEXT_PATTERNS = [
  /Bearer\s+[A-Za-z0-9._~+/-]+=*/gi,
  /(?:cookie|authorization|token|password|passwd|secret|session_secret|apikey|api_key)\s*[:=]\s*[^\s,;]+/gi,
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
  /(?<![0-9])[0-9]{11,19}(?![0-9])/g,
];

export class Task31Error extends Error {
  constructor(message, status = 400, code = "task31_bad_request", details = undefined) {
    super(message);
    this.name = "Task31Error";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function isoNow(date = new Date()) {
  return date.toISOString();
}

export function bucketMinuteIso(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 16) + ":00.000Z";
  return d.toISOString().slice(0, 16) + ":00.000Z";
}

export function normalizeErrorCode(value, fallback = "unknown_error") {
  const cleaned = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.:-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
  return cleaned || fallback;
}

export function normalizeStage(value, fallback = "request") {
  const cleaned = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.:-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
  return cleaned || fallback;
}

export function normalizeRouteKey(pathname) {
  const raw = String(pathname || "").split("?")[0].trim();
  if (!raw) return "/";
  return raw
    .replace(/\/[A-Za-z0-9_-]{16,80}\/files\/[A-Za-z0-9_-]{16,80}\/parts\/[0-9]+/, "/:id/files/:fileId/parts/:part")
    .replace(/\/[A-Za-z0-9_-]{16,80}(?=\/|$)/g, "/:id")
    .replace(/\/[0-9]{4,}(?=\/|$)/g, "/:num")
    .slice(0, 120);
}

export function redactSummary(value) {
  let text = String(value || "").replace(/[\r\n\t]+/g, " ").trim();
  for (const pattern of SENSITIVE_TEXT_PATTERNS) {
    text = text.replace(pattern, "[redacted]");
  }
  return text.slice(0, 180);
}

export function sanitizeMeta(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const clean = {};
  for (const key of Object.keys(raw)) {
    const k = String(key).trim().toLowerCase();
    if (!SAFE_META_KEYS.has(k)) continue;
    const v = raw[key];
    if (typeof v === "boolean") {
      clean[k] = v;
    } else if (typeof v === "number" && Number.isFinite(v)) {
      clean[k] = Math.round(v * 100) / 100;
    } else if (typeof v === "string") {
      clean[k] = normalizeErrorCode(v, "none").slice(0, 48);
    }
  }
  return clean;
}

export function clampInt(value, min, max, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(n)));
}

export function normalizeClientEvent(raw, {
  platformFallback = "web",
  appVersionFallback = "",
  now = new Date(),
} = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Task31Error("监控事件格式无效", 400, "telemetry_invalid_event");
  }
  const domain = String(raw.domain || "").trim();
  if (!TASK31_DOMAINS.has(domain)) {
    throw new Task31Error("监控域不在允许范围内", 400, "telemetry_invalid_domain");
  }
  const severity = String(raw.severity || "info").trim().toLowerCase();
  if (!TASK31_SEVERITIES.has(severity)) {
    throw new Task31Error("监控级别无效", 400, "telemetry_invalid_severity");
  }
  const platformRaw = String(raw.platform || platformFallback).trim().toLowerCase();
  const platform = TASK31_PLATFORMS.has(platformRaw) ? platformRaw : platformFallback;
  const stage = normalizeStage(raw.stage, domain === "finance_sync" ? "cloud_upload" : "runtime");
  const errorCode = normalizeErrorCode(raw.error_code, severity === "info" ? "ok" : "client_error");
  const httpStatus = clampInt(raw.http_status, 0, 599, 0);
  const latencyMs = clampInt(raw.latency_ms, 0, 600000, 0);
  const routeKey = normalizeRouteKey(raw.route_key || "");
  const appVersion = String(raw.app_version || appVersionFallback || "")
    .trim()
    .replace(/[^A-Za-z0-9._-]/g, "")
    .slice(0, 48);
  const summary = redactSummary(raw.summary || `${domain}:${stage}:${errorCode}`);
  const meta = sanitizeMeta(raw.meta);
  const occurredAt = now instanceof Date ? now : new Date(now);
  return {
    domain,
    stage,
    severity,
    errorCode,
    platform,
    routeKey,
    httpStatus,
    latencyMs,
    appVersion,
    summary,
    meta,
    createdAt: isoNow(occurredAt),
    bucketMinute: bucketMinuteIso(occurredAt),
  };
}

export function domainStatusFromErrorRate(total, errors, paused = false) {
  if (paused) return "paused";
  if (total <= 0) return "operational";
  const rate = (errors / total) * 100;
  if (rate >= 10) return "outage";
  if (rate >= 2) return "degraded";
  return "operational";
}
