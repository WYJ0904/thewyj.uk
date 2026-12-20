import { computeWordMetrics } from "../../js/profile/markdown.js";
import { inspectFileBytes, SecureFileError } from "./secure-file-policy.mjs";

export const TASK50_SCHEMA_VERSION = "1";
export const HANDLE_MIN_LEN = 3;
export const HANDLE_MAX_LEN = 32;
export const HANDLE_CHANGE_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
export const HANDLE_REDIRECT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_IMAGE_DIMENSION = 8192;
export const MAX_IMAGE_PIXELS = 40_000_000;

export const TASK50_TIER_DEFAULTS = Object.freeze({
  free: Object.freeze({
    tier: "free",
    maxPosts: 50,
    maxMediaCount: 100,
    maxMediaBytes: 50 * 1024 * 1024,
    maxFileBytes: 5 * 1024 * 1024,
    maxPostsPerDay: 20,
  }),
  member_full: Object.freeze({
    tier: "member_full",
    maxPosts: 500,
    maxMediaCount: 1000,
    maxMediaBytes: 500 * 1024 * 1024,
    maxFileBytes: 10 * 1024 * 1024,
    maxPostsPerDay: 100,
  }),
  admin: Object.freeze({
    tier: "admin",
    maxPosts: 2000,
    maxMediaCount: 5000,
    maxMediaBytes: 2 * 1024 * 1024 * 1024,
    maxFileBytes: 15 * 1024 * 1024,
    maxPostsPerDay: 500,
  }),
});

export const RESERVED_HANDLES = Object.freeze(new Set([
  "admin", "administrator", "aeris", "api", "app", "assets", "auth", "blog",
  "cdn", "changelog", "clipboard", "curriculum", "developer", "download",
  "en", "faq", "finance", "forgot-password", "help", "home", "index", "ja",
  "knowledge", "language", "login", "logout", "mail", "me", "media",
  "moderator", "null", "official", "owner", "privacy", "profile", "public",
  "recharge", "register", "robots", "root", "rss", "security", "security-privacy",
  "select", "settings", "share", "sitemap", "staff", "static", "status",
  "support", "system", "terms", "thewyj", "tools", "transfer", "trial",
  "u", "undefined", "user", "users", "www", "wyj", "wyj0904",
]));

export const ALLOWED_VISIBILITIES = Object.freeze(["public", "unlisted", "private"]);
export const ALLOWED_POST_STATUSES = Object.freeze(["draft", "published", "withdrawn", "deleted"]);
export const ALLOWED_MEDIA_PURPOSES = Object.freeze(["avatar", "cover", "post_cover", "post_image"]);
export const ALLOWED_REPORT_REASONS = Object.freeze([
  "spam",
  "harassment",
  "impersonation",
  "copyright",
  "illegal_or_harmful",
  "other",
]);
export const ALLOWED_APPEAL_STATUSES = Object.freeze(["open", "approved", "rejected"]);

const ALLOWED_IMAGE_EXTENSIONS = Object.freeze({
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "image/webp": ".webp",
});

export class Task50Error extends Error {
  constructor(code, message, status = 400, options = {}) {
    super(message);
    this.name = "Task50Error";
    this.code = code;
    this.status = status;
    this.retryable = Boolean(options.retryable);
    this.details = options.details ?? null;
  }
}

export function nowIso(date = new Date()) {
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function cleanPlainText(value, maxLen = 200) {
  return String(value ?? "")
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function cleanMultilineText(value, maxLen = 120_000) {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "")
    .slice(0, maxLen);
}

export function normalizeHandle(raw) {
  return String(raw ?? "").trim().toLowerCase();
}

export function validateHandle(raw) {
  const handle = normalizeHandle(raw);
  if (handle.length < HANDLE_MIN_LEN || handle.length > HANDLE_MAX_LEN) {
    throw new Task50Error("profile_handle_invalid", "公开用户名长度需在 3 到 32 个字符之间", 400);
  }
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(handle) || handle.includes("--")) {
    throw new Task50Error(
      "profile_handle_invalid",
      "公开用户名仅支持小写字母、数字和单个连字符（不能以连字符开头或结尾）",
      400,
    );
  }
  if (RESERVED_HANDLES.has(handle) || /^(?:admin|system|official|support|aeris)[-_]/.test(handle)) {
    throw new Task50Error("profile_handle_reserved", "该公开用户名属于系统保留标识，请更换其他名称", 400);
  }
  return handle;
}

export function validateSlug(raw, fallbackTitle = "") {
  let slug = String(raw ?? "").trim().toLowerCase();
  if (!slug && fallbackTitle) {
    slug = String(fallbackTitle)
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64);
  }
  if (!slug) {
    slug = `post-${crypto.randomUUID().slice(0, 8)}`;
  }
  if (slug.length < 2 || slug.length > 80 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(slug) || slug.includes("--")) {
    throw new Task50Error(
      "blog_slug_invalid",
      "文章链接别名（slug）需为 2–80 位小写字母、数字和单个连字符",
      400,
    );
  }
  if (new Set(["new", "edit", "rss", "rss.xml", "sitemap", "admin", "api"]).has(slug)) {
    throw new Task50Error("blog_slug_reserved", "该文章别名不可用，请更换其他别名", 400);
  }
  return slug;
}

export function validateHttpUrl(raw, fieldLabel = "链接") {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  if (value.length > 512 || /[\x00-\x1f\x7f\s]/.test(value)) {
    throw new Task50Error("profile_url_invalid", `${fieldLabel}格式无效`, 400);
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch (_) {
    throw new Task50Error("profile_url_invalid", `${fieldLabel}必须为有效的 https:// 或 http:// 地址`, 400);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Task50Error("profile_url_invalid", `${fieldLabel}仅支持 http/https 协议`, 400);
  }
  if (parsed.username || parsed.password) {
    throw new Task50Error("profile_url_invalid", `${fieldLabel}不得包含凭据信息`, 400);
  }
  return parsed.href;
}

export function validateSocialLinks(raw) {
  if (raw === undefined || raw === null || raw === "") return [];
  let list = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch (_) {
      throw new Task50Error("profile_social_invalid", "社交链接格式无效", 400);
    }
  }
  if (!Array.isArray(list)) {
    throw new Task50Error("profile_social_invalid", "社交链接必须为列表", 400);
  }
  if (list.length > 8) {
    throw new Task50Error("profile_social_invalid", "外部社交链接最多支持 8 条", 400);
  }
  const normalized = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const label = cleanPlainText(item.label || item.platform || "", 40);
    const url = validateHttpUrl(item.url || "", label || "社交链接");
    if (!label && !url) continue;
    if (!label || !url) {
      throw new Task50Error("profile_social_invalid", "每条社交链接需同时填写平台名称和链接地址", 400);
    }
    normalized.push({ label, url });
  }
  return normalized;
}

export function validateTags(raw) {
  let arr = raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        arr = JSON.parse(trimmed);
      } catch (_) {
        arr = trimmed.split(",");
      }
    } else {
      arr = trimmed.split(/[,，]/);
    }
  }
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const tag = cleanPlainText(item, 32);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= 10) break;
  }
  return out;
}

export function cleanMediaId(raw) {
  const val = String(raw ?? "").trim();
  if (!val) return "";
  if (!/^[A-Za-z0-9_-]{8,96}$/.test(val)) {
    throw new Task50Error("profile_media_invalid", "媒体资源标识无效", 400);
  }
  return val;
}

export function safeJsonArray(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(String(raw || "[]"));
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

export function mediaUrlForId(mediaId, { preview = false } = {}) {
  if (!mediaId) return "";
  return `/api/public-media/${encodeURIComponent(mediaId)}${preview ? "?preview=1" : ""}`;
}

export function extractReferencedMediaIds(markdown, coverMediaId = "") {
  const ids = new Set();
  if (coverMediaId) ids.add(coverMediaId);
  const re = /\/api\/public-media\/([A-Za-z0-9_-]{8,96})/g;
  let match;
  while ((match = re.exec(String(markdown || "")))) {
    ids.add(match[1]);
  }
  return ids;
}

function readUint16BE(bytes, offset) {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readUint32BE(bytes, offset) {
  return ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;
}

function readUint16LE(bytes, offset) {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

export function parseImageDimensions(mimeType, bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 12) {
    throw new Task50Error("profile_media_corrupted", "图片数据不完整或已损坏", 400);
  }
  if (mimeType === "image/png") {
    if (bytes.length < 24 || String.fromCharCode(...bytes.subarray(12, 16)) !== "IHDR") {
      throw new Task50Error("profile_media_corrupted", "PNG 文件头结构无效", 400);
    }
    return { width: readUint32BE(bytes, 16), height: readUint32BE(bytes, 20) };
  }
  if (mimeType === "image/gif") {
    if (bytes.length < 10) throw new Task50Error("profile_media_corrupted", "GIF 文件头结构无效", 400);
    return { width: readUint16LE(bytes, 6), height: readUint16LE(bytes, 8) };
  }
  if (mimeType === "image/jpeg") {
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = bytes[offset + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      if (marker === 0xd9 || marker === 0xda) break;
      const len = readUint16BE(bytes, offset + 2);
      if (len < 2 || offset + 2 + len > bytes.length) break;
      // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
      if (
        (marker >= 0xc0 && marker <= 0xc3)
        || (marker >= 0xc5 && marker <= 0xc7)
        || (marker >= 0xc9 && marker <= 0xcb)
        || (marker >= 0xcd && marker <= 0xcf)
      ) {
        if (offset + 9 > bytes.length) break;
        return { width: readUint16BE(bytes, offset + 7), height: readUint16BE(bytes, offset + 5) };
      }
      offset += 2 + len;
    }
    throw new Task50Error("profile_media_corrupted", "无法识别有效的 JPEG 尺寸信息", 400);
  }
  if (mimeType === "image/webp") {
    if (bytes.length < 30 || String.fromCharCode(...bytes.subarray(8, 12)) !== "WEBP") {
      throw new Task50Error("profile_media_corrupted", "WebP 文件头结构无效", 400);
    }
    const chunk = String.fromCharCode(...bytes.subarray(12, 16));
    if (chunk === "VP8 " && bytes.length >= 30) {
      const width = readUint16LE(bytes, 26) & 0x3fff;
      const height = readUint16LE(bytes, 28) & 0x3fff;
      return { width, height };
    }
    if (chunk === "VP8L" && bytes.length >= 25) {
      const b0 = bytes[21], b1 = bytes[22], b2 = bytes[23], b3 = bytes[24];
      const width = (b0 | ((b1 & 0x3f) << 8)) + 1;
      const height = (((b1 & 0xc0) >> 6) | (b2 << 2) | ((b3 & 0x0f) << 10)) + 1;
      return { width, height };
    }
    if (chunk === "VP8X" && bytes.length >= 30) {
      const width = (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)) + 1;
      const height = (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16)) + 1;
      return { width, height };
    }
    throw new Task50Error("profile_media_corrupted", "不支持或损坏的 WebP 编码", 400);
  }
  throw new Task50Error("profile_media_unsupported", "仅支持 PNG、JPEG、WebP 或 GIF 图片", 400);
}

export function validateImageUpload(fileName, declaredMime, bytes) {
  const safeName = cleanPlainText(fileName, 140) || "image";
  let inspected;
  try {
    inspected = inspectFileBytes(safeName, declaredMime, bytes, { complete: true });
  } catch (error) {
    if (error instanceof SecureFileError) {
      throw new Task50Error("profile_media_invalid", error.message, error.status || 400);
    }
    throw error;
  }
  if (!ALLOWED_IMAGE_EXTENSIONS[inspected.detected_mime]) {
    throw new Task50Error("profile_media_unsupported", "仅支持上传 PNG、JPG、WebP 或 GIF 图片", 400);
  }
  const dims = parseImageDimensions(inspected.detected_mime, bytes);
  if (
    !Number.isFinite(dims.width) || !Number.isFinite(dims.height)
    || dims.width < 1 || dims.height < 1
    || dims.width > MAX_IMAGE_DIMENSION || dims.height > MAX_IMAGE_DIMENSION
    || dims.width * dims.height > MAX_IMAGE_PIXELS
  ) {
    throw new Task50Error(
      "profile_media_dimensions_exceeded",
      `图片尺寸超出安全限制（最大 ${MAX_IMAGE_DIMENSION}×${MAX_IMAGE_DIMENSION} 像素）`,
      400,
    );
  }
  return {
    fileName: safeName,
    mimeType: inspected.detected_mime,
    width: dims.width,
    height: dims.height,
  };
}

export function publicProfileDto(row, { preview = false } = {}) {
  if (!row) return null;
  const showBio = Boolean(row.show_bio);
  const showWebsite = Boolean(row.show_website);
  const showSocial = Boolean(row.show_social_links);
  const showRss = Boolean(row.show_rss);
  return {
    handle: String(row.handle || ""),
    display_name: String(row.display_name || row.handle || ""),
    bio: (preview || showBio) ? String(row.bio || "") : "",
    avatar_url: mediaUrlForId(row.avatar_media_id, { preview }),
    cover_url: mediaUrlForId(row.cover_media_id, { preview }),
    website_url: (preview || showWebsite) ? String(row.website_url || "") : "",
    social_links: (preview || showSocial) ? safeJsonArray(row.social_links_json) : [],
    show_bio: showBio,
    show_website: showWebsite,
    show_social_links: showSocial,
    show_rss: showRss,
    allow_search_index: Boolean(row.allow_search_index),
    pinned_post_id: String(row.pinned_post_id || ""),
    is_public: Boolean(row.is_public),
    updated_at: String(row.updated_at || ""),
  };
}

export function publicPostSummaryDto(row, handle, { preview = false } = {}) {
  // The editor updates the same counters as the public version on every autosave.
  const published = !preview && row.has_unpublished_changes
    ? computeWordMetrics(row.published_content_md || "") : null;
  const title = preview && row.status !== "published"
    ? String(row.draft_title || "")
    : String(row.published_title || "");
  const summary = preview && row.status !== "published"
    ? String(row.draft_summary || "")
    : String(row.published_summary || "");
  const coverId = preview && row.status !== "published"
    ? String(row.draft_cover_media_id || "")
    : String(row.published_cover_media_id || "");
  const category = preview && row.status !== "published"
    ? String(row.draft_category || "")
    : String(row.published_category || "");
  const tags = safeJsonArray(
    preview && row.status !== "published" ? row.draft_tags_json : row.published_tags_json,
  );
  return {
    id: String(row.id || ""),
    slug: String(row.slug || ""),
    url: `/u/${encodeURIComponent(handle)}/blog/${encodeURIComponent(row.slug)}`,
    title,
    summary,
    cover_url: mediaUrlForId(coverId, { preview }),
    category,
    tags,
    visibility: String(row.visibility || "public"),
    is_pinned: Boolean(row.is_pinned),
    allow_search_index: Boolean(row.allow_search_index) && row.visibility === "public",
    word_count: published?.wordCount ?? Number(row.word_count || 0),
    reading_minutes: published?.readingMinutes ?? Number(row.reading_minutes || 1),
    published_at: String(row.published_at || row.updated_at || ""),
    updated_at: String(row.published_updated_at || row.updated_at || ""),
  };
}

export function publicPostDetailDto(row, handle, { preview = false } = {}) {
  const base = publicPostSummaryDto(row, handle, { preview });
  const contentMd = preview && row.status !== "published"
    ? String(row.draft_content_md || "")
    : String(row.published_content_md || "");
  return {
    ...base,
    content_md: contentMd,
  };
}

export function ownerProfileDto(row, handleEligibility) {
  if (!row) return null;
  return {
    handle: String(row.handle || ""),
    display_name: String(row.display_name || ""),
    bio: String(row.bio || ""),
    avatar_media_id: String(row.avatar_media_id || ""),
    avatar_url: mediaUrlForId(row.avatar_media_id, { preview: true }),
    cover_media_id: String(row.cover_media_id || ""),
    cover_url: mediaUrlForId(row.cover_media_id, { preview: true }),
    website_url: String(row.website_url || ""),
    social_links: safeJsonArray(row.social_links_json),
    is_public: Boolean(row.is_public),
    allow_search_index: Boolean(row.allow_search_index),
    show_bio: Boolean(row.show_bio),
    show_website: Boolean(row.show_website),
    show_social_links: Boolean(row.show_social_links),
    show_rss: Boolean(row.show_rss),
    public_confirmed_at: String(row.public_confirmed_at || ""),
    handle_changed_at: String(row.handle_changed_at || ""),
    handle_change_count: Number(row.handle_change_count || 0),
    can_change_handle: Boolean(handleEligibility?.allowed),
    next_handle_change_at: String(handleEligibility?.nextAllowedAt || ""),
    pinned_post_id: String(row.pinned_post_id || ""),
    takedown_status: String(row.takedown_status || "none"),
    takedown_reason: String(row.takedown_reason || ""),
    revision: Number(row.revision || 1),
    created_at: String(row.created_at || ""),
    updated_at: String(row.updated_at || ""),
    public_url: row.handle ? `/u/${encodeURIComponent(row.handle)}` : "",
  };
}

export function ownerPostDto(row, handle = "", extra = {}) {
  return {
    id: String(row.id || ""),
    slug: String(row.slug || ""),
    visibility: String(row.visibility || "public"),
    status: String(row.status || "draft"),
    is_pinned: Boolean(row.is_pinned),
    allow_search_index: Boolean(row.allow_search_index),
    draft_title: String(row.draft_title || ""),
    draft_summary: String(row.draft_summary || ""),
    draft_content_md: String(row.draft_content_md || ""),
    draft_cover_media_id: String(row.draft_cover_media_id || ""),
    draft_cover_url: mediaUrlForId(row.draft_cover_media_id, { preview: true }),
    draft_category: String(row.draft_category || ""),
    draft_tags: safeJsonArray(row.draft_tags_json),
    draft_updated_at: String(row.draft_updated_at || ""),
    published_title: String(row.published_title || ""),
    published_summary: String(row.published_summary || ""),
    published_content_md: String(row.published_content_md || ""),
    published_cover_media_id: String(row.published_cover_media_id || ""),
    published_cover_url: mediaUrlForId(row.published_cover_media_id, { preview: true }),
    published_category: String(row.published_category || ""),
    published_tags: safeJsonArray(row.published_tags_json),
    published_at: String(row.published_at || ""),
    published_updated_at: String(row.published_updated_at || ""),
    has_unpublished_changes: Boolean(row.has_unpublished_changes),
    word_count: Number(row.word_count || 0),
    reading_minutes: Number(row.reading_minutes || 1),
    moderation_status: String(row.moderation_status || "active"),
    moderation_reason: String(row.moderation_reason || ""),
    deleted_at: String(row.deleted_at || ""),
    revision: Number(row.revision || 1),
    created_at: String(row.created_at || ""),
    updated_at: String(row.updated_at || ""),
    public_url: handle && row.slug ? `/u/${encodeURIComponent(handle)}/blog/${encodeURIComponent(row.slug)}` : "",
    ...(extra?.source_attribution ? { source_attribution: extra.source_attribution } : {}),
  };
}
