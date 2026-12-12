import { sha256Hex } from "./cloudflare-foundation.mjs";

export const TASK36_SCHEMA_VERSION = "1";
export const TASK36_BUILD = "2026-12-08-task36-cloud-clipboard";

export const MAX_CLIPBOARD_TEXT_BYTES = 100 * 1024;
export const MAX_CLIPBOARD_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_CLIPBOARD_ITEMS_PER_USER = 500;
export const CLIPBOARD_NORMAL_TTL_DAYS = 14;
export const CLIPBOARD_FAVORITE_TTL_DAYS = 90;
export const CLIPBOARD_IMAGE_TTL_DAYS = 7;
export const CLIPBOARD_TOMBSTONE_TTL_DAYS = 90;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const ALLOWED_CLIPBOARD_TYPES = Object.freeze(new Set(["text", "link", "image"]));
export const ALLOWED_CLIPBOARD_PLATFORMS = Object.freeze(new Set(["web", "android", "pwa"]));
export const ALLOWED_CLIPBOARD_IMAGE_MIMES = Object.freeze(
  new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]),
);

const CONTROL_PATTERN = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g;
const ID_PATTERN = /^[A-Za-z0-9_.:-]{8,80}$/;
const CLIENT_OP_PATTERN = /^[A-Za-z0-9_.:-]{8,120}$/;

const SENSITIVE_PATTERNS = Object.freeze([
  { reason: "private_key", pattern: /-----BEGIN\s+(?:RSA\s+|EC\s+|DSA\s+|OPENSSH\s+|PGP\s+)?PRIVATE\s+KEY-----/i },
  { reason: "api_key", pattern: /\b(?:sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9_]{24,}|github_pat_[A-Za-z0-9_]{24,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|xox[bpoa]-[A-Za-z0-9-]{16,})\b/ },
  { reason: "bearer_token", pattern: /\bBearer\s+[A-Za-z0-9._~+/-]{20,}=*/i },
  { reason: "credential_pair", pattern: /(?:^|[\s;,])(?:[A-Za-z0-9_.-]{0,24}[_-])?(?:password|passwd|passphrase|api[_-]?key|secret[_-]?key|access[_-]?token|refresh[_-]?token|session[_-]?token|cookie|authorization)\s*[:=]\s*\S{6,}/i },
  { reason: "recovery_code", pattern: /(?:[A-Z2-7]{4,8}-[A-Z2-7]{4,8}(?:\s+|\n|$)){3,}/ },
  {
    reason: "otp_code",
    pattern: /(?:验证码|校验码|动态码|安全码|一次性密码|verification\s*code|one[-\s]?time\s*(?:code|password|pin)|passcode|2fa|mfa|otp)[^\n]{0,40}?\b\d{4,8}\b|\b\d{4,8}\b[^\n]{0,24}?(?:验证码|校验码|动态码|verification\s*code|one[-\s]?time|passcode|2fa|otp)/i,
  },
]);

export class Task36ClipboardError extends Error {
  constructor(message, status = 400, code = "clipboard_invalid_request", retryable = false, details = undefined) {
    super(message);
    this.name = "Task36ClipboardError";
    this.status = status;
    this.code = code;
    this.retryable = retryable;
    this.details = details;
  }
}

export function isoNow(date = new Date()) {
  return (date instanceof Date ? date : new Date(date)).toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function expiresAfterDays(days, from = new Date()) {
  const base = from instanceof Date ? from.getTime() : Number(from) || Date.now();
  return isoNow(new Date(base + days * DAY_MS));
}

export function randomClipboardId(prefix = "clip") {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const token = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  return `${prefix}_${token}`;
}

export function cleanClipboardId(value, label = "剪贴板记录标识") {
  const clean = String(value || "").trim();
  if (!ID_PATTERN.test(clean)) {
    throw new Task36ClipboardError(`${label}无效`, 400, "clipboard_id_invalid");
  }
  return clean;
}

export function cleanClientOpId(value) {
  const clean = String(value || "").trim();
  if (!clean) return "";
  if (!CLIENT_OP_PATTERN.test(clean)) {
    throw new Task36ClipboardError("客户端操作标识格式无效", 400, "clipboard_client_op_invalid");
  }
  return clean;
}

export function cleanPlatform(value, fallback = "web") {
  const clean = String(value || fallback).trim().toLowerCase();
  return ALLOWED_CLIPBOARD_PLATFORMS.has(clean) ? clean : fallback;
}

export function cleanDeviceLabel(value, fallback = "未知设备") {
  const clean = String(value || "")
    .replace(CONTROL_PATTERN, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return clean || fallback;
}

export function cleanClipboardText(value) {
  const raw = String(value ?? "").replace(/\0/g, "").replace(/\r\n?/g, "\n").replace(CONTROL_PATTERN, "");
  if (!raw.trim()) {
    throw new Task36ClipboardError("剪贴板文本内容不能为空", 400, "clipboard_content_required");
  }
  const byteLength = new TextEncoder().encode(raw).byteLength;
  if (byteLength > MAX_CLIPBOARD_TEXT_BYTES) {
    throw new Task36ClipboardError(
      `剪贴板文本不能超过 ${Math.floor(MAX_CLIPBOARD_TEXT_BYTES / 1024)} KB`,
      413,
      "clipboard_text_too_large",
      false,
      { message_params: { kb: MAX_CLIPBOARD_TEXT_BYTES / 1024 } },
    );
  }
  return { text: raw, byteLength, charCount: [...raw].length };
}

export function classifyTextOrLink(text, explicitType = "") {
  const trimmed = String(text || "").trim();
  const singleLine = !/[\s\n\r]/.test(trimmed);
  let normalizedUrl = "";
  let linkHost = "";
  if (singleLine && /^https?:\/\/\S+$/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if ((parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.hostname) {
        normalizedUrl = parsed.toString();
        linkHost = parsed.hostname.toLowerCase().slice(0, 120);
      }
    } catch (_) {
      normalizedUrl = "";
      linkHost = "";
    }
  }
  if (explicitType === "link" && !normalizedUrl) {
    throw new Task36ClipboardError("仅支持有效的 http/https 链接", 400, "clipboard_link_invalid");
  }
  const itemType = explicitType === "text"
    ? "text"
    : normalizedUrl
      ? "link"
      : "text";
  return { itemType, normalizedUrl, linkHost };
}

export function detectSensitiveClipboardContent(text, { systemSensitive = false } = {}) {
  if (systemSensitive) {
    return { sensitive: true, reason: "system_sensitive" };
  }
  const source = String(text || "");
  if (!source) return { sensitive: false, reason: "" };
  for (const rule of SENSITIVE_PATTERNS) {
    if (rule.pattern.test(source)) {
      return { sensitive: true, reason: rule.reason };
    }
  }
  return { sensitive: false, reason: "" };
}

export function buildClipboardPreview(text, itemType, isSensitive, imageName = "") {
  if (isSensitive) return "[已隐藏疑似敏感内容，点击查看详情后按需显示]";
  if (itemType === "image") return imageName ? `图片 · ${imageName}` : "图片剪贴板";
  const single = String(text || "").replace(/\s+/g, " ").trim();
  if (single.length <= 220) return single;
  return `${single.slice(0, 219)}…`;
}

export async function clipboardContentSha256(text) {
  return sha256Hex(String(text || ""));
}

export function computeHonestDeliveryStatus(row, receipts = []) {
  const now = isoNow();
  if (row.state === "recalled") {
    return { sync_status: "recalled", sync_label: "已撤回", delivered_device_count: 0, copied_device_count: 0 };
  }
  if (row.state === "deleted") {
    return { sync_status: "deleted", sync_label: "已删除", delivered_device_count: 0, copied_device_count: 0 };
  }
  if (row.state === "expired" || (row.expires_at && row.expires_at <= now)) {
    return { sync_status: "expired", sync_label: "已过期", delivered_device_count: 0, copied_device_count: 0 };
  }
  const otherReceipts = receipts.filter((r) => r.device_id && r.device_id !== row.source_device_id);
  const copiedDevices = otherReceipts.filter((r) => Boolean(r.copied_at));
  if (copiedDevices.length > 0) {
    return {
      sync_status: "copied_on_target",
      sync_label: `已在 ${copiedDevices.length} 台接收设备复制`,
      delivered_device_count: otherReceipts.length,
      copied_device_count: copiedDevices.length,
    };
  }
  if (otherReceipts.length > 0) {
    return {
      sync_status: "delivered_to_device",
      sync_label: `已送达 ${otherReceipts.length} 台设备`,
      delivered_device_count: otherReceipts.length,
      copied_device_count: 0,
    };
  }
  return {
    sync_status: "synced_to_cloud",
    sync_label: "已同步至云端",
    delivered_device_count: 0,
    copied_device_count: 0,
  };
}

export function serializeClipboardItem(row, receipts = [], { revealSensitive = false } = {}) {
  const isSensitive = Boolean(Number(row.is_sensitive || 0));
  const hideContent = isSensitive && !revealSensitive;
  const delivery = computeHonestDeliveryStatus(row, receipts);
  return {
    id: String(row.id),
    item_type: String(row.item_type),
    content_text: hideContent ? "" : String(row.content_text || ""),
    content_preview: buildClipboardPreview(row.content_text, row.item_type, hideContent, row.image_name),
    content_masked: hideContent,
    is_sensitive: isSensitive,
    sensitive_reason: String(row.sensitive_reason || ""),
    normalized_url: hideContent ? "" : String(row.normalized_url || ""),
    link_host: hideContent ? "" : String(row.link_host || ""),
    char_count: Number(row.char_count || 0),
    byte_size: Number(row.byte_size || 0),
    content_sha256: String(row.content_sha256 || ""),
    is_favorite: Boolean(Number(row.is_favorite || 0)),
    favorite_updated_at: String(row.favorite_updated_at || ""),
    source_device_id: String(row.source_device_id || ""),
    source_device_label: String(row.source_device_label || ""),
    source_platform: String(row.source_platform || "web"),
    source_app: String(row.source_app || ""),
    attachment_file_id: String(row.attachment_file_id || ""),
    image_mime: String(row.image_mime || ""),
    image_name: String(row.image_name || ""),
    image_width: Number(row.image_width || 0),
    image_height: Number(row.image_height || 0),
    state: String(row.state || "active"),
    sync_revision: Number(row.sync_revision || 1),
    client_op_id: String(row.client_op_id || ""),
    created_at: String(row.created_at || ""),
    updated_at: String(row.updated_at || ""),
    expires_at: String(row.expires_at || ""),
    recalled_at: String(row.recalled_at || ""),
    deleted_at: String(row.deleted_at || ""),
    ...delivery,
    receipts: receipts.map((r) => ({
      device_id: String(r.device_id),
      device_label: String(r.device_label || ""),
      platform: String(r.platform || "web"),
      received_at: String(r.received_at || ""),
      copied_at: String(r.copied_at || ""),
    })),
  };
}
