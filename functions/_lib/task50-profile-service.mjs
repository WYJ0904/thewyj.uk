import {
  computePublishedVersionToken,
  emitModerationNotification,
  getPostAttribution,
  getPostAttributionsMap,
  hasTask78Schema,
  normalizeStudyItemsForLearning,
  publicStudyEnabled,
  recordPostAttribution,
  recordPostRevision,
  recordPublicIndexEvent,
  recordScreening,
  studyKind,
} from "./task78-public.mjs";
import { normalizeSearchText } from "./task35-search.mjs";
import { fundStorageGrowth, protectedStorage } from "./task72-renewals.mjs";
import { sharedSummary, sharedBase, reserveMedia } from "./task71-storage.mjs";
import { computeWordMetrics, extractMarkdownPlainSummary } from "../../js/profile/markdown.js";
import { sha256Hex } from "./cloudflare-foundation.mjs";
import { resolveAccountQuotaTier } from "./task48-knowledge-service.mjs";
import { recordMeteredUsage } from "./task32-service.mjs";
import { executeIdempotent } from "./task33-idempotency.mjs";
import { firstRow, allRows, runSql } from "./d1-statements.mjs";
import {
  ALLOWED_APPEAL_STATUSES,
  ALLOWED_MEDIA_PURPOSES,
  ALLOWED_POST_STATUSES,
  ALLOWED_REPORT_REASONS,
  ALLOWED_VISIBILITIES,
  cleanMediaId,
  cleanMultilineText,
  cleanPlainText,
  extractReferencedMediaIds,
  HANDLE_CHANGE_COOLDOWN_MS,
  HANDLE_REDIRECT_TTL_MS,
  mediaUrlForId,
  normalizeHandle,
  nowIso,
  ownerPostDto,
  ownerProfileDto,
  publicPostDetailDto,
  publicPostSummaryDto,
  publicProfileDto,
  safeJsonArray,
  Task50Error,
  TASK50_SCHEMA_VERSION,
  TASK50_TIER_DEFAULTS,
  validateHandle,
  validateHttpUrl,
  validateImageUpload,
  validateSlug,
  validateSocialLinks,
  validateTags,
} from "./task50-profile-model.mjs";

const POST_ID_RE = /^[A-Za-z0-9_-]{8,80}$/;

export async function hasTask50Schema(db) {
  if (!db) return false;
  try {
    const row = await firstRow(
      db,
      "SELECT value FROM task50_metadata WHERE key = 'schema_version'",
    );
    return String(row?.value || "") === TASK50_SCHEMA_VERSION;
  } catch (_) {
    return false;
  }
}

export async function ensureTask50Schema(db) {
  if (!(await hasTask50Schema(db))) {
    throw new Task50Error(
      "task50_schema_not_ready",
      "公开主页与博客数据表尚未完成迁移",
      503,
      { retryable: true },
    );
  }
}

function environmentPrefix(env) {
  const raw = String(env?.WYJ_ENVIRONMENT || "development").trim().toLowerCase();
  return ["production", "preview", "development"].includes(raw) ? raw : "development";
}

function buildMediaR2Key(env, userId, mediaId) {
  const cleanUser = String(userId || "").replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 80);
  return `public-profiles/v1/${environmentPrefix(env)}/${cleanUser}/${mediaId}`;
}

export async function getTask50QuotaConfig(db, account, env = {}) {
  const tier = resolveAccountQuotaTier(account);
  const fallback = TASK50_TIER_DEFAULTS[tier] || TASK50_TIER_DEFAULTS.free;
  const row = await firstRow(
    db,
    "SELECT tier, max_posts, max_media_count, max_media_bytes, max_file_bytes, max_posts_per_day FROM task50_quota_config WHERE tier = ?1",
    [tier],
  ).catch(() => null);
  const envMaxFile = Number(env?.TASK50_MAX_FILE_BYTES || 0);
  return {
    tier,
    maxPosts: Number(row?.max_posts || fallback.maxPosts),
    maxMediaCount: Number(row?.max_media_count || fallback.maxMediaCount),
    maxMediaBytes: Number(row?.max_media_bytes || fallback.maxMediaBytes),
    maxFileBytes: envMaxFile > 0 ? envMaxFile : Number(row?.max_file_bytes || fallback.maxFileBytes),
    maxPostsPerDay: Number(row?.max_posts_per_day || fallback.maxPostsPerDay),
  };
}

export async function getUserTask50Usage(db, userId) {
  const postStats = await firstRow(
    db,
    `SELECT
       COUNT(*) AS total_posts,
       SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published_posts,
       SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS draft_posts,
       SUM(CASE WHEN status = 'deleted' THEN 1 ELSE 0 END) AS deleted_posts
     FROM task50_posts WHERE user_id = ?1`,
    [userId],
  );
  const mediaStats = await firstRow(
    db,
    `SELECT
       COUNT(*) AS media_count,
       COALESCE(SUM(byte_size), 0) AS media_bytes
     FROM task50_media WHERE user_id = ?1 AND status != 'deleted'`,
    [userId],
  );
  return {
    totalPosts: Number(postStats?.total_posts || 0),
    publishedPosts: Number(postStats?.published_posts || 0),
    draftPosts: Number(postStats?.draft_posts || 0),
    deletedPosts: Number(postStats?.deleted_posts || 0),
    mediaCount: Number(mediaStats?.media_count || 0),
    mediaBytes: Number(mediaStats?.media_bytes || 0),
  };
}

function handleChangeEligibility(profileRow) {
  if (!profileRow || !profileRow.handle_changed_at) {
    return { allowed: true, nextAllowedAt: "" };
  }
  const lastMs = Date.parse(profileRow.handle_changed_at);
  if (!Number.isFinite(lastMs)) return { allowed: true, nextAllowedAt: "" };
  const nextMs = lastMs + HANDLE_CHANGE_COOLDOWN_MS;
  if (Date.now() >= nextMs) return { allowed: true, nextAllowedAt: "" };
  return { allowed: false, nextAllowedAt: nowIso(new Date(nextMs)) };
}

async function writeTask50Audit(db, entry) {
  await runSql(
    db,
    `INSERT INTO task50_audit_logs (
      id, actor_id, target_user_id, target_type, target_id, action, summary_json, request_id, created_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
    [
      `t50aud_${crypto.randomUUID()}`,
      String(entry.actorId || ""),
      String(entry.targetUserId || ""),
      String(entry.targetType || ""),
      String(entry.targetId || ""),
      String(entry.action || ""),
      JSON.stringify(entry.summary || {}),
      String(entry.requestId || ""),
      nowIso(),
    ],
  );
}

async function assertMediaOwnedByUser(db, userId, mediaId) {
  if (!mediaId) return "";
  const clean = cleanMediaId(mediaId);
  const row = await firstRow(
    db,
    "SELECT id, user_id, status FROM task50_media WHERE id = ?1",
    [clean],
  );
  if (!row || row.status === "deleted" || row.user_id !== userId) {
    throw new Task50Error("profile_media_forbidden", "所选图片资源不存在或无权引用", 403);
  }
  return clean;
}

async function assertReferencedMediaOwned(db, userId, markdown, coverMediaId) {
  const ids = extractReferencedMediaIds(markdown, coverMediaId);
  for (const id of ids) {
    await assertMediaOwnedByUser(db, userId, id);
  }
}

export async function checkHandleAvailability(db, account, rawHandle) {
  await ensureTask50Schema(db);
  const handle = validateHandle(rawHandle);
  const current = await firstRow(
    db,
    "SELECT user_id, handle_normalized FROM task50_profiles WHERE user_id = ?1",
    [account.id],
  );
  if (current && current.handle_normalized === handle) {
    return { handle, available: true, owned_by_self: true, reason: "current_handle" };
  }
  const ownerRow = await firstRow(
    db,
    "SELECT user_id FROM task50_profiles WHERE handle_normalized = ?1",
    [handle],
  );
  if (ownerRow) {
    return { handle, available: false, owned_by_self: false, reason: "already_taken" };
  }
  const redirectRow = await firstRow(
    db,
    "SELECT user_id, expires_at FROM task50_handle_redirects WHERE old_handle_normalized = ?1",
    [handle],
  );
  if (redirectRow && redirectRow.user_id !== account.id && Date.parse(redirectRow.expires_at) > Date.now()) {
    return { handle, available: false, owned_by_self: false, reason: "cooldown_reserved" };
  }
  return { handle, available: true, owned_by_self: false, reason: "available" };
}

export async function getMyProfileOverview(env, account) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const profileRow = await firstRow(db, "SELECT * FROM task50_profiles WHERE user_id = ?1", [account.id]);
  const quota = await getTask50QuotaConfig(db, account, env);
  const usage = await getUserTask50Usage(db, account.id);
  const mediaRows = await allRows(
    db,
    `SELECT id, post_id, purpose, file_name, mime_type, byte_size, width, height, alt_text, status, created_at
     FROM task50_media WHERE user_id = ?1 AND status != 'deleted' ORDER BY created_at DESC LIMIT 60`,
    [account.id],
  );
  return {
    study_materials: publicStudyEnabled(env),
    profile: ownerProfileDto(profileRow, handleChangeEligibility(profileRow)),
    quota,
    shared: await sharedSummary(db, account.id),
    usage,
    media: mediaRows.map((m) => ({
      id: m.id,
      post_id: m.post_id,
      purpose: m.purpose,
      file_name: m.file_name,
      mime_type: m.mime_type,
      byte_size: Number(m.byte_size || 0),
      width: Number(m.width || 0),
      height: Number(m.height || 0),
      alt_text: m.alt_text,
      status: m.status,
      url: mediaUrlForId(m.id, { preview: true }),
      created_at: m.created_at,
    })),
  };
}

export async function upsertMyProfile(env, account, input = {}, requestId = "") {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const existing = await firstRow(db, "SELECT * FROM task50_profiles WHERE user_id = ?1", [account.id]);

  if (existing && input.expected_revision !== undefined && Number(input.expected_revision) !== Number(existing.revision)) {
    throw new Task50Error("profile_revision_conflict", "个人主页设置已更新，请刷新后再保存", 409);
  }
  if (existing?.takedown_status === "restricted" && input.is_public === true) {
    throw new Task50Error("profile_restricted_by_moderation", "该公开主页已被管理员限制展示，暂时无法重新开启公开访问", 403);
  }

  const handle = input.handle !== undefined
    ? validateHandle(input.handle)
    : existing?.handle
      ? existing.handle
      : (() => { throw new Task50Error("profile_handle_required", "请先设置唯一的公开用户名", 400); })();

  const isHandleChanging = Boolean(existing && existing.handle_normalized !== handle);
  if (isHandleChanging) {
    const elig = handleChangeEligibility(existing);
    if (!elig.allowed) {
      throw new Task50Error(
        "profile_handle_cooldown",
        `公开用户名修改过于频繁，请于 ${elig.nextAllowedAt} 后再试`,
        429,
      );
    }
  }

  const conflictProfile = await firstRow(
    db,
    "SELECT user_id FROM task50_profiles WHERE handle_normalized = ?1 AND user_id != ?2",
    [handle, account.id],
  );
  if (conflictProfile) {
    throw new Task50Error("profile_handle_taken", "该公开用户名已被占用，请更换其他名称", 409);
  }
  const conflictRedirect = await firstRow(
    db,
    "SELECT user_id, expires_at FROM task50_handle_redirects WHERE old_handle_normalized = ?1",
    [handle],
  );
  if (conflictRedirect && conflictRedirect.user_id !== account.id && Date.parse(conflictRedirect.expires_at) > Date.now()) {
    throw new Task50Error("profile_handle_taken", "该公开用户名处于变更保留期，暂不可使用", 409);
  }

  const displayName = input.display_name !== undefined
    ? cleanPlainText(input.display_name, 60)
    : cleanPlainText(existing?.display_name || "", 60);
  if (!displayName) {
    throw new Task50Error("profile_display_name_required", "请填写公开显示名称", 400);
  }

  const bio = input.bio !== undefined ? cleanPlainText(input.bio, 500) : String(existing?.bio || "");
  const websiteUrl = input.website_url !== undefined
    ? validateHttpUrl(input.website_url, "个人网站")
    : String(existing?.website_url || "");
  const socialLinks = input.social_links !== undefined
    ? validateSocialLinks(input.social_links)
    : safeJsonArray(existing?.social_links_json);

  const avatarMediaId = input.avatar_media_id !== undefined
    ? await assertMediaOwnedByUser(db, account.id, input.avatar_media_id)
    : String(existing?.avatar_media_id || "");
  const coverMediaId = input.cover_media_id !== undefined
    ? await assertMediaOwnedByUser(db, account.id, input.cover_media_id)
    : String(existing?.cover_media_id || "");

  const wantPublic = input.is_public !== undefined ? Boolean(input.is_public) : Boolean(existing?.is_public);
  const wasPublic = Boolean(existing?.is_public);
  if (wantPublic && !wasPublic && input.confirm_public !== true) {
    throw new Task50Error(
      "profile_public_confirmation_required",
      "开启公开主页前必须明确确认将对外展示的公开字段",
      400,
    );
  }

  const allowSearchIndex = input.allow_search_index !== undefined
    ? Boolean(input.allow_search_index)
    : Boolean(existing?.allow_search_index);
  const showBio = input.show_bio !== undefined ? Boolean(input.show_bio) : (existing ? Boolean(existing.show_bio) : true);
  const showWebsite = input.show_website !== undefined ? Boolean(input.show_website) : (existing ? Boolean(existing.show_website) : true);
  const showSocialLinks = input.show_social_links !== undefined ? Boolean(input.show_social_links) : (existing ? Boolean(existing.show_social_links) : true);
  const showRss = input.show_rss !== undefined ? Boolean(input.show_rss) : (existing ? Boolean(existing.show_rss) : true);

  let pinnedPostId = input.pinned_post_id !== undefined
    ? cleanPlainText(input.pinned_post_id, 80)
    : String(existing?.pinned_post_id || "");
  if (pinnedPostId) {
    const pinnedPost = await firstRow(
      db,
      "SELECT id, user_id, status FROM task50_posts WHERE id = ?1 AND user_id = ?2 AND status != 'deleted'",
      [pinnedPostId, account.id],
    );
    if (!pinnedPost) {
      throw new Task50Error("profile_pinned_post_invalid", "置顶文章不存在或无权设置", 400);
    }
  }

  const now = nowIso();
  const publicConfirmedAt = wantPublic
    ? (existing?.public_confirmed_at && wasPublic ? existing.public_confirmed_at : now)
    : String(existing?.public_confirmed_at || "");
  const handleChangedAt = isHandleChanging ? now : String(existing?.handle_changed_at || "");
  const handleChangeCount = isHandleChanging
    ? Number(existing?.handle_change_count || 0) + 1
    : Number(existing?.handle_change_count || 0);

  if (!existing) {
    await runSql(
      db,
      `INSERT INTO task50_profiles (
        user_id, handle, handle_normalized, display_name, bio, avatar_media_id, cover_media_id,
        website_url, social_links_json, is_public, allow_search_index,
        show_bio, show_website, show_social_links, show_rss,
        public_confirmed_at, handle_changed_at, handle_change_count, pinned_post_id,
        revision, created_at, updated_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, '', 0, ?17, 1, ?18, ?18)`,
      [
        account.id,
        handle,
        handle,
        displayName,
        bio,
        avatarMediaId,
        coverMediaId,
        websiteUrl,
        JSON.stringify(socialLinks),
        wantPublic ? 1 : 0,
        allowSearchIndex ? 1 : 0,
        showBio ? 1 : 0,
        showWebsite ? 1 : 0,
        showSocialLinks ? 1 : 0,
        showRss ? 1 : 0,
        publicConfirmedAt,
        pinnedPostId,
        now,
      ],
    );
  } else {
    const updateRes = await runSql(
      db,
      `UPDATE task50_profiles SET
         handle = ?2,
         handle_normalized = ?3,
         display_name = ?4,
         bio = ?5,
         avatar_media_id = ?6,
         cover_media_id = ?7,
         website_url = ?8,
         social_links_json = ?9,
         is_public = ?10,
         allow_search_index = ?11,
         show_bio = ?12,
         show_website = ?13,
         show_social_links = ?14,
         show_rss = ?15,
         public_confirmed_at = ?16,
         handle_changed_at = ?17,
         handle_change_count = ?18,
         pinned_post_id = ?19,
         revision = revision + 1,
         updated_at = ?20
       WHERE user_id = ?1 AND revision = ?21`,
      [
        account.id,
        handle,
        handle,
        displayName,
        bio,
        avatarMediaId,
        coverMediaId,
        websiteUrl,
        JSON.stringify(socialLinks),
        wantPublic ? 1 : 0,
        allowSearchIndex ? 1 : 0,
        showBio ? 1 : 0,
        showWebsite ? 1 : 0,
        showSocialLinks ? 1 : 0,
        showRss ? 1 : 0,
        publicConfirmedAt,
        handleChangedAt,
        handleChangeCount,
        pinnedPostId,
        now,
        Number(existing.revision),
      ],
    );
    if (!Number(updateRes?.meta?.changes ?? updateRes?.changes ?? 0)) {
      throw new Task50Error("profile_revision_conflict", "个人主页设置已更新，请刷新后再试", 409);
    }
    if (isHandleChanging) {
      const expiresAt = nowIso(new Date(Date.now() + HANDLE_REDIRECT_TTL_MS));
      await runSql(
        db,
        `INSERT INTO task50_handle_redirects (old_handle_normalized, user_id, current_handle, created_at, expires_at)
         VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT(old_handle_normalized) DO UPDATE SET
           user_id = excluded.user_id,
           current_handle = excluded.current_handle,
           created_at = excluded.created_at,
           expires_at = excluded.expires_at`,
        [existing.handle_normalized, account.id, handle, now, expiresAt],
      );
      // Remove any stale redirect pointing back to the new handle
      await runSql(
        db,
        "DELETE FROM task50_handle_redirects WHERE old_handle_normalized = ?1",
        [handle],
      );
      await runSql(
        db,
        "UPDATE task50_handle_redirects SET current_handle = ?2 WHERE user_id = ?1",
        [account.id, handle],
      );
    }
  }

  await writeTask50Audit(db, {
    actorId: account.id,
    targetUserId: account.id,
    targetType: "profile",
    targetId: handle,
    action: !existing ? "profile_created" : (wantPublic !== wasPublic ? (wantPublic ? "profile_opened" : "profile_closed") : (isHandleChanging ? "profile_handle_changed" : "profile_updated")),
    summary: { is_public: wantPublic, allow_search_index: allowSearchIndex, handle_changed: isHandleChanging },
    requestId,
  });

  const saved = await firstRow(db, "SELECT * FROM task50_profiles WHERE user_id = ?1", [account.id]);
  if (isHandleChanging && existing?.handle) {
    await recordPublicIndexEvent(db, {
      targetType: "profile",
      targetId: account.id,
      handle: existing.handle,
      revision: Number(saved?.revision || 0),
      action: "revoked",
      reason: "handle_changed",
    });
  }
  const indexAction = wantPublic && allowSearchIndex && saved?.takedown_status === "none"
    ? (!wasPublic || !existing?.allow_search_index || isHandleChanging ? "indexed" : "updated")
    : (wasPublic && existing?.allow_search_index ? "revoked" : "");
  if (indexAction) {
    await recordPublicIndexEvent(db, {
      targetType: "profile",
      targetId: account.id,
      handle,
      revision: Number(saved?.revision || 0),
      action: indexAction,
      reason: wantPublic ? (allowSearchIndex ? "profile_saved" : "noindex") : "profile_closed",
    });
  }
  return { profile: ownerProfileDto(saved, handleChangeEligibility(saved)) };
}

export async function listMyPosts(env, account, query = {}) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const profile = await firstRow(db, "SELECT handle FROM task50_profiles WHERE user_id = ?1", [account.id]);
  const handle = profile?.handle || "";

  const statusFilter = String(query.status || "active").trim().toLowerCase();
  const visibilityFilter = String(query.visibility || "").trim().toLowerCase();
  const categoryFilter = cleanPlainText(query.category || "", 60).toLowerCase();
  const tagFilter = cleanPlainText(query.tag || "", 40).toLowerCase();
  const searchQuery = cleanPlainText(query.q || "", 120).toLowerCase();

  let whereSql = "user_id = ?1";
  const params = [account.id];
  if (statusFilter === "active") {
    whereSql += " AND status != 'deleted'";
  } else if (ALLOWED_POST_STATUSES.includes(statusFilter)) {
    params.push(statusFilter);
    whereSql += ` AND status = ?${params.length}`;
  }
  if (ALLOWED_VISIBILITIES.includes(visibilityFilter)) {
    params.push(visibilityFilter);
    whereSql += ` AND visibility = ?${params.length}`;
  }

  const rows = await allRows(
    db,
    `SELECT * FROM task50_posts WHERE ${whereSql} ORDER BY is_pinned DESC, updated_at DESC LIMIT 250`,
    params,
  );
  const filtered = rows.filter((row) => {
    const title = String(row.draft_title || row.published_title || "").toLowerCase();
    const summary = String(row.draft_summary || row.published_summary || "").toLowerCase();
    const slug = String(row.slug || "").toLowerCase();
    const cat = String(row.draft_category || row.published_category || "").toLowerCase();
    const tags = safeJsonArray(row.draft_tags_json).map((t) => String(t).toLowerCase());
    if (categoryFilter && cat !== categoryFilter) return false;
    if (tagFilter && !tags.includes(tagFilter)) return false;
    if (searchQuery && !title.includes(searchQuery) && !summary.includes(searchQuery) && !slug.includes(searchQuery) && !cat.includes(searchQuery) && !tags.some((t) => t.includes(searchQuery))) {
      return false;
    }
    return true;
  });

  const attrMap = await getPostAttributionsMap(db, account.id, filtered.map((r) => r.id));
  return {
    posts: filtered.map((row) => ownerPostDto(row, handle, { source_attribution: attrMap.get(row.id) || null })),
    total: filtered.length,
  };
}

export async function getMyPost(env, account, rawPostId) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const postId = cleanPlainText(rawPostId, 80);
  if (!POST_ID_RE.test(postId)) {
    throw new Task50Error("blog_post_id_invalid", "文章标识无效", 400);
  }
  const row = await firstRow(
    db,
    "SELECT * FROM task50_posts WHERE id = ?1 AND user_id = ?2",
    [postId, account.id],
  );
  if (!row) {
    throw new Task50Error("blog_post_not_found", "未找到对应文章", 404);
  }
  const profile = await firstRow(db, "SELECT handle FROM task50_profiles WHERE user_id = ?1", [account.id]);
  const attr = await getPostAttribution(db, postId, account.id);
  return { post: ownerPostDto(row, profile?.handle || "", { source_attribution: attr }) };
}

async function resolveUniquePostSlug(db, userId, requestedSlug, title, excludePostId = "") {
  const baseSlug = validateSlug(requestedSlug, title);
  const conflict = await firstRow(
    db,
    "SELECT id FROM task50_posts WHERE user_id = ?1 AND slug = ?2 AND id != ?3",
    [userId, baseSlug, excludePostId],
  );
  if (!conflict) {
    return baseSlug;
  }
  if (requestedSlug) {
    throw new Task50Error("blog_slug_conflict", "文章链接别名已被您的另一篇文章使用，请更换", 409);
  }
  const suffix = crypto.randomUUID().slice(0, 6);
  return `${baseSlug.slice(0, 72)}-${suffix}`;
}

function stripPublicMediaRefs(markdown) {
  return String(markdown || "")
    .replace(/!\[([^\]\n]*)\]\([^\n)]*\)/gu, "$1")
    .replace(/\[([^\]\n]*)\]\([^)\n]*\/api\/public-media\/[^)\n]*\)/gu, "$1")
    .replace(/\/api\/public-media\/[A-Za-z0-9_-]{8,96}/gu, "");
}

function rewritePublicMediaRefs(markdown, idMap) {
  const newIds = new Set(idMap.values());
  let out = String(markdown || "");
  out = out.replace(/!\[([^\]\n]*)\]\(([^)\n]*\/api\/public-media\/([A-Za-z0-9_-]{8,96})[^)\n]*)\)/gu, (match, alt, _url, id) => {
    const mapped = idMap.get(id);
    return mapped ? `![${alt}](/api/public-media/${mapped})` : (newIds.has(id) ? match : alt);
  });
  out = out.replace(/\[([^\]\n]*)\]\(([^)\n]*\/api\/public-media\/([A-Za-z0-9_-]{8,96})[^)\n]*)\)/gu, (match, label, _url, id) => {
    const mapped = idMap.get(id);
    return mapped ? `[${label}](/api/public-media/${mapped})` : (newIds.has(id) ? match : label);
  });
  out = out.replace(/\/api\/public-media\/([A-Za-z0-9_-]{8,96})/gu, (match, id) => {
    const mapped = idMap.get(id);
    return mapped ? `/api/public-media/${mapped}` : (newIds.has(id) ? match : "");
  });
  return out;
}

async function inspectSourceMediaForCopy(db, storage, sourceUserId, sourcePostRow) {
  const refIds = [...extractReferencedMediaIds(sourcePostRow.published_content_md || "", sourcePostRow.published_cover_media_id || "")];
  const copyable = [];
  const blocked = [];
  for (const mediaId of refIds) {
    const row = await firstRow(
      db,
      "SELECT id, user_id, purpose, file_name, mime_type, byte_size, width, height, sha256, alt_text, r2_key, status FROM task50_media WHERE id = ?1",
      [mediaId],
    );
    if (!row || row.status !== "active" || row.user_id !== sourceUserId) {
      blocked.push({ media_id: mediaId, reason: !row || row.status !== "active" ? "media_missing" : "media_not_owned_by_source" });
      continue;
    }
    if (!storage || !row.r2_key) {
      blocked.push({ media_id: mediaId, reason: "storage_unavailable" });
      continue;
    }
    copyable.push(row);
  }
  const requiredBytes = copyable.reduce((sum, item) => sum + Number(item.byte_size || 0), 0);
  return { refIds, copyable, blocked, requiredBytes };
}

export async function previewCopyPublicStudy(env, account, copySpec = {}) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  if (!publicStudyEnabled(env)) throw new Task50Error("public_post_not_found", "Unavailable", 404);
  const { handle, slug, updated_at: expectedUpdatedAt, version_token: expectedVersionToken } = copySpec || {};
  const bundle = await getPublicPostBundle(env, handle, slug);
  const post = bundle?.post;
  if (post?.visibility !== "public" || !studyKind(post.category)) {
    throw new Task50Error("public_post_not_found", "Unavailable", 404);
  }
  if (expectedUpdatedAt !== undefined && expectedUpdatedAt !== post.updated_at) {
    throw new Task50Error("study_source_changed", "Publication changed", 409, {
      details: { current_updated_at: post.updated_at, current_version_token: post.version_token },
    });
  }
  if (expectedVersionToken !== undefined && expectedVersionToken !== post.version_token) {
    throw new Task50Error("study_source_changed", "Publication changed", 409, {
      details: { current_updated_at: post.updated_at, current_version_token: post.version_token },
    });
  }
  const sourceRow = await firstRow(
    db,
    "SELECT id, user_id, slug, published_cover_media_id, published_content_md, published_category, published_title, published_updated_at FROM task50_posts WHERE id = ?1 AND status = 'published' AND visibility = 'public' AND moderation_status = 'active'",
    [post.id],
  );
  if (!sourceRow) throw new Task50Error("public_post_not_found", "Unavailable", 404);
  const mediaInfo = await inspectSourceMediaForCopy(db, env.WYJ_STORAGE, sourceRow.user_id, sourceRow);
  const quota = await getTask50QuotaConfig(db, account, env);
  const usage = await getUserTask50Usage(db, account.id);
  const isProtected = await protectedStorage(env, account.id);
  const shared = await sharedSummary(db, account.id);
  const postQuotaOk = usage.totalPosts < quota.maxPosts;
  const mediaCountOk = usage.mediaCount + mediaInfo.copyable.length <= quota.maxMediaCount;
  const mediaBytesOk = shared
    ? (shared.unlimited || shared.remainingBytes >= mediaInfo.requiredBytes)
    : (usage.mediaBytes + mediaInfo.requiredBytes <= quota.maxMediaBytes);
  const oversizedFiles = mediaInfo.copyable.filter((m) => Number(m.byte_size || 0) > quota.maxFileBytes).map((m) => m.id);
  const studyPreview = normalizeStudyItemsForLearning({
    id: sourceRow.id,
    published_category: sourceRow.published_category,
    published_content_md: sourceRow.published_content_md,
  });
  return {
    source: {
      handle: bundle.profile.handle,
      slug: post.slug,
      post_id: post.id,
      title: post.title,
      category: post.category,
      updated_at: post.updated_at,
      version_token: post.version_token,
      study_format: studyPreview.format,
      study_item_count: studyPreview.count,
    },
    media: {
      referenced_count: mediaInfo.refIds.length,
      copyable_count: mediaInfo.copyable.length,
      copyable: mediaInfo.copyable.map((m) => ({
        id: m.id,
        purpose: m.purpose,
        file_name: m.file_name,
        mime_type: m.mime_type,
        byte_size: Number(m.byte_size || 0),
      })),
      blocked: mediaInfo.blocked,
      oversized_ids: oversizedFiles,
      required_bytes: mediaInfo.requiredBytes,
    },
    recipient: {
      storage_protected: isProtected,
      can_copy: !isProtected && postQuotaOk,
      can_copy_media: !isProtected && postQuotaOk && mediaCountOk && mediaBytesOk && oversizedFiles.length === 0,
      quota,
      usage,
      shared,
    },
  };
}

export async function createMyPost(env, account, input = {}, { idempotencyKey = "", requestId = "" } = {}) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);

  let studySource;
  let wantCopyMedia = false;
  let sourceRowForMedia = null;
  if (input.copy_public) {
    if (!publicStudyEnabled(env)) throw new Task50Error("public_post_not_found", "Unavailable", 404);
    const { handle, slug } = input.copy_public;
    wantCopyMedia = Boolean(input.copy_public.copy_media);
    const bundle = await getPublicPostBundle(env, handle, slug);
    const post = bundle?.post;
    // Never transfer drafts, an unlisted URL or search preferences.
    if (post?.visibility !== "public" || !studyKind(post.category)) {
      throw new Task50Error("public_post_not_found", "Unavailable", 404);
    }
    if (Object.hasOwn(input.copy_public, "updated_at") && input.copy_public.updated_at !== post.updated_at) {
      throw new Task50Error("study_source_changed", "Publication changed", 409, {
        details: { current_updated_at: post.updated_at, current_version_token: post.version_token },
      });
    }
    if (Object.hasOwn(input.copy_public, "version_token") && input.copy_public.version_token !== post.version_token) {
      throw new Task50Error("study_source_changed", "Publication changed", 409, {
        details: { current_updated_at: post.updated_at, current_version_token: post.version_token },
      });
    }
    studySource = {
      id: post.id,
      updated_at: post.updated_at,
      version_token: post.version_token,
      slug: post.slug,
      handle: bundle.profile.handle,
      title: post.title,
      copy_media: wantCopyMedia,
    };
    if (wantCopyMedia) {
      sourceRowForMedia = await firstRow(
        db,
        "SELECT id, user_id, published_cover_media_id, published_content_md FROM task50_posts WHERE id = ?1 AND status = 'published' AND visibility = 'public' AND moderation_status = 'active'",
        [post.id],
      );
      if (!sourceRowForMedia) throw new Task50Error("public_post_not_found", "Unavailable", 404);
    }
    const content = wantCopyMedia ? String(post.content_md || "") : stripPublicMediaRefs(post.content_md);
    input = {
      title: post.title,
      category: post.category,
      content_md: content,
      visibility: "private",
      allow_search_index: false,
    };
  }
  const runCreate = async () => {
    if (await protectedStorage(env, account.id)) {
      throw new Task50Error("storage_protected", "容量超限，暂时仅可导出和删除", 403);
    }
    const quota = await getTask50QuotaConfig(db, account, env);
    const usage = await getUserTask50Usage(db, account.id);
    if (usage.totalPosts >= quota.maxPosts) {
      throw new Task50Error("blog_post_quota_exceeded", `已达到当前账户文章总数上限（${quota.maxPosts} 篇）`, 429);
    }
    const dayAgo = nowIso(new Date(Date.now() - 24 * 60 * 60 * 1000));
    const recentRow = await firstRow(
      db,
      "SELECT COUNT(*) AS cnt FROM task50_posts WHERE user_id = ?1 AND created_at >= ?2",
      [account.id, dayAgo],
    );
    if (Number(recentRow?.cnt || 0) >= quota.maxPostsPerDay) {
      throw new Task50Error("blog_daily_limit_exceeded", `24 小时内最多新建 ${quota.maxPostsPerDay} 篇文章`, 429);
    }

    const title = cleanPlainText(input.title || "", 160);
    if (!title) {
      throw new Task50Error("blog_title_required", "请填写文章标题", 400);
    }
    const postId = `post_${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`;
    const now = nowIso();
    let contentMd = cleanMultilineText(input.content_md || "", 120_000);
    let coverMediaId = "";
    const copiedMediaRecords = [];
    const rollbackMedia = async () => {
      for (const item of copiedMediaRecords) {
        if (item.inserted) {
          await runSql(db, "DELETE FROM task50_media WHERE id = ?1 AND user_id = ?2", [item.newId, account.id]).catch(() => {});
        }
        if (item.sharedReserved) {
          await runSql(db, "DELETE FROM task71_media_pending WHERE id = ?1 AND subject = ?2", [item.newId, account.id]).catch(() => {});
        }
        if (env.WYJ_STORAGE && item.r2Key) {
          await env.WYJ_STORAGE.delete(item.r2Key).catch(() => {});
        }
      }
    };

    if (studySource && wantCopyMedia && sourceRowForMedia) {
      const mediaInfo = await inspectSourceMediaForCopy(db, env.WYJ_STORAGE, sourceRowForMedia.user_id, sourceRowForMedia);
      if (mediaInfo.copyable.length > 0) {
        if (usage.mediaCount + mediaInfo.copyable.length > quota.maxMediaCount) {
          throw new Task50Error("profile_media_count_exceeded", `复制媒体将超出数量上限（${quota.maxMediaCount} 张）`, 429);
        }
        for (const m of mediaInfo.copyable) {
          if (Number(m.byte_size || 0) > quota.maxFileBytes) {
            throw new Task50Error("profile_media_too_large", "源媒体文件超出当前账户单文件上限", 413);
          }
        }
        const base = await sharedBase(db, account.id);
        if (base === undefined && usage.mediaBytes + mediaInfo.requiredBytes > quota.maxMediaBytes) {
          throw new Task50Error("profile_media_storage_exceeded", "复制媒体将超出账户媒体容量上限", 413);
        }
        const idMap = new Map();
        try {
          for (const src of mediaInfo.copyable) {
            const obj = await env.WYJ_STORAGE.get(src.r2_key);
            if (!obj) {
              throw new Task50Error("profile_media_missing", "源媒体对象暂不可用，已取消媒体复制", 409);
            }
            const rawBytes = new Uint8Array(await obj.arrayBuffer());
            if (!rawBytes.byteLength) {
              throw new Task50Error("profile_media_corrupted", "源媒体对象内容为空", 409);
            }
            const newMediaId = `med_${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`;
            const newR2Key = buildMediaR2Key(env, account.id, newMediaId);
            const tracked = {
              sourceId: src.id,
              newId: newMediaId,
              r2Key: newR2Key,
              byteSize: rawBytes.byteLength,
              sharedReserved: false,
              inserted: false,
            };
            copiedMediaRecords.push(tracked);

            if (base != null) await fundStorageGrowth(env, account.id, rawBytes.byteLength);
            if (base !== undefined) {
              const reserved = await reserveMedia(db, account.id, newMediaId, newR2Key, rawBytes.byteLength, base);
              if (!reserved) {
                throw new Task50Error("profile_media_storage_exceeded", "共享容量或并发上传数已达上限", 413);
              }
              tracked.sharedReserved = true;
            }
            await env.WYJ_STORAGE.put(newR2Key, rawBytes, {
              httpMetadata: { contentType: src.mime_type || "application/octet-stream" },
              customMetadata: {
                user_id: account.id,
                media_id: newMediaId,
                purpose: src.purpose === "post_cover" ? "post_cover" : "post_image",
                copied_from_media_id: src.id,
              },
            });
            await recordMeteredUsage(db, {
              serviceKey: "r2_ops",
              userId: account.id,
              r2ClassAOps: 1,
              r2ClassBOps: 1,
              r2BytesAdded: rawBytes.byteLength,
            }).catch(() => {});
            const digest = await sha256Hex(rawBytes);
            await runSql(
              db,
              `INSERT INTO task50_media (
                id, user_id, post_id, purpose, file_name, mime_type, byte_size, width, height, sha256, alt_text, r2_key, status, created_at, updated_at
              ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'active', ?13, ?13)`,
              [
                newMediaId,
                account.id,
                postId,
                src.purpose === "post_cover" ? "post_cover" : "post_image",
                src.file_name,
                src.mime_type,
                rawBytes.byteLength,
                Number(src.width || 0),
                Number(src.height || 0),
                digest,
                src.alt_text || "",
                newR2Key,
                now,
              ],
            );
            tracked.inserted = true;
            idMap.set(src.id, newMediaId);
          }
        } catch (error) {
          await rollbackMedia();
          throw error;
        }
        contentMd = rewritePublicMediaRefs(contentMd, idMap);
        coverMediaId = sourceRowForMedia.published_cover_media_id
          ? (idMap.get(sourceRowForMedia.published_cover_media_id) || "")
          : "";
      } else {
        contentMd = stripPublicMediaRefs(contentMd);
      }
    }

    const summary = input.summary !== undefined && String(input.summary).trim()
      ? cleanPlainText(input.summary, 320)
      : extractMarkdownPlainSummary(contentMd, 200);
    const category = cleanPlainText(input.category || "", 60);
    const tags = validateTags(input.tags);
    if (!studySource) {
      coverMediaId = input.cover_media_id ? await assertMediaOwnedByUser(db, account.id, input.cover_media_id) : "";
    }
    await assertReferencedMediaOwned(db, account.id, contentMd, coverMediaId);

    // Default private until the user explicitly chooses public or unlisted.
    const visibility = ALLOWED_VISIBILITIES.includes(String(input.visibility || ""))
      ? String(input.visibility)
      : "private";
    const allowSearchIndex = input.allow_search_index !== undefined ? Boolean(input.allow_search_index) : false;
    const isPinned = Boolean(input.is_pinned);
    const slug = await resolveUniquePostSlug(db, account.id, input.slug || "", title);
    const metrics = computeWordMetrics(contentMd);

    if (isPinned) {
      await runSql(db, "UPDATE task50_posts SET is_pinned = 0 WHERE user_id = ?1 AND is_pinned = 1", [account.id]);
    }
    // Revalidate in the insert itself. The source may have been withdrawn or
    // moderated while the copy request was checking the recipient's quota.
    const sourceGuard = studySource ? `WHERE EXISTS (
      SELECT 1 FROM task50_posts s JOIN task50_profiles p ON p.user_id=s.user_id
      WHERE s.id=?16 AND s.published_updated_at=?17 AND s.slug=?18 AND p.handle_normalized=?19
        AND s.status='published' AND s.visibility='public' AND s.moderation_status='active'
        AND p.is_public=1 AND p.takedown_status='none')` : "";
    let inserted;
    try {
      inserted = await runSql(
        db,
        `INSERT INTO task50_posts (
          id, user_id, slug, visibility, status, is_pinned, allow_search_index,
          draft_title, draft_summary, draft_content_md, draft_cover_media_id, draft_category, draft_tags_json, draft_updated_at,
          has_unpublished_changes, word_count, reading_minutes, revision, created_at, updated_at
        ) SELECT ?1, ?2, ?3, ?4, 'draft', ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, 1, ?14, ?15, 1, ?13, ?13 ${sourceGuard}`,
        [
          postId,
          account.id,
          slug,
          visibility,
          isPinned ? 1 : 0,
          allowSearchIndex ? 1 : 0,
          title,
          summary,
          contentMd,
          coverMediaId,
          category,
          JSON.stringify(tags),
          now,
          metrics.wordCount,
          metrics.readingMinutes,
          ...(studySource ? [studySource.id, studySource.updated_at, studySource.slug, studySource.handle] : []),
        ],
      );
      if (studySource && inserted.meta.changes !== 1) {
        throw new Task50Error("public_post_not_found", "Unavailable", 404);
      }
    } catch (error) {
      await rollbackMedia();
      throw error;
    }
    if (isPinned) {
      await runSql(
        db,
        "UPDATE task50_profiles SET pinned_post_id = ?2, updated_at = ?3 WHERE user_id = ?1",
        [account.id, postId, now],
      );
    }

    const profile = await firstRow(db, "SELECT handle FROM task50_profiles WHERE user_id = ?1", [account.id]);
    const created = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1", [postId]);
    const mediaMode = copiedMediaRecords.length > 0 ? "copied" : "stripped";
    const copiedMediaSummary = copiedMediaRecords.map((m) => ({
      source_media_id: m.sourceId,
      media_id: m.newId,
      byte_size: m.byteSize,
    }));
    const sourceAttribution = studySource
      ? {
          handle: studySource.handle,
          slug: studySource.slug,
          post_id: studySource.id,
          title: studySource.title,
          version_token: studySource.version_token,
          updated_at: studySource.updated_at,
          media_mode: mediaMode,
          copied_media: copiedMediaSummary,
          copied_at: now,
        }
      : null;
    if (sourceAttribution) {
      await recordPostAttribution(db, {
        postId,
        userId: account.id,
        source: studySource,
        mediaMode,
        copiedMedia: copiedMediaSummary,
        copiedAt: now,
      });
    }
    await recordPostRevision(db, created, {
      eventType: "create",
      actorId: account.id,
      note: studySource ? `copied_from:${studySource.handle}/${studySource.slug}` : "",
    });
    await writeTask50Audit(db, {
      actorId: account.id,
      targetUserId: account.id,
      targetType: "post",
      targetId: postId,
      action: studySource ? "post_copied_from_public" : "post_draft_created",
      summary: { slug, visibility, ...(sourceAttribution ? { source_attribution: sourceAttribution } : {}) },
      requestId,
    });
    return {
      post: ownerPostDto(created, profile?.handle || "", { source_attribution: sourceAttribution }),
      ...(sourceAttribution ? { source_attribution: sourceAttribution } : {}),
    };
  };

  if (idempotencyKey) {
    const res = await executeIdempotent({
      db,
      scope: "task50_post_create",
      ownerKey: account.id,
      idempotencyKey,
      payload: {
        ...(studySource ? { studySource } : {}),
        title: input.title || "",
        slug: input.slug || "",
        visibility: input.visibility || "private",
        content_md: input.content_md || "",
      },
      createError: (msg, status, code, retryable) => new Task50Error(code, msg, status, { retryable }),
      statusCode: 201,
      run: runCreate,
    });
    return { ...res.body, idempotent_replay: res.replayed, statusCode: res.status };
  }
  return { ...(await runCreate()), idempotent_replay: false, statusCode: 201 };
}

export async function updateMyPost(env, account, rawPostId, input = {}, requestId = "") {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const postId = cleanPlainText(rawPostId, 80);
  if (!POST_ID_RE.test(postId)) {
    throw new Task50Error("blog_post_id_invalid", "文章标识无效", 400);
  }
  const existing = await firstRow(
    db,
    "SELECT * FROM task50_posts WHERE id = ?1 AND user_id = ?2",
    [postId, account.id],
  );
  if (!existing) {
    throw new Task50Error("blog_post_not_found", "未找到对应文章", 404);
  }
  if (existing.status === "deleted") {
    throw new Task50Error("blog_post_deleted", "已删除的文章请先恢复后再编辑", 409);
  }
  if (input.expected_revision !== undefined && Number(input.expected_revision) !== Number(existing.revision)) {
    throw new Task50Error(
      "post_revision_conflict",
      "检测到其他设备或窗口已更新该文章，请刷新或对比草稿后重试",
      409,
      { details: { server_revision: Number(existing.revision), server_updated_at: existing.updated_at } },
    );
  }

  const title = input.title !== undefined ? cleanPlainText(input.title, 160) : existing.draft_title;
  if (!title) {
    throw new Task50Error("blog_title_required", "请填写文章标题", 400);
  }
  const contentMd = input.content_md !== undefined
    ? cleanMultilineText(input.content_md, 120_000)
    : existing.draft_content_md;
  const summary = input.summary !== undefined
    ? cleanPlainText(input.summary, 320)
    : existing.draft_summary;
  const category = input.category !== undefined
    ? cleanPlainText(input.category, 60)
    : existing.draft_category;
  const tags = input.tags !== undefined ? validateTags(input.tags) : safeJsonArray(existing.draft_tags_json);
  const coverMediaId = input.cover_media_id !== undefined
    ? (input.cover_media_id ? await assertMediaOwnedByUser(db, account.id, input.cover_media_id) : "")
    : existing.draft_cover_media_id;
  await assertReferencedMediaOwned(db, account.id, contentMd, coverMediaId);

  const visibility = input.visibility !== undefined
    ? (ALLOWED_VISIBILITIES.includes(String(input.visibility))
      ? String(input.visibility)
      : (() => { throw new Task50Error("blog_visibility_invalid", "无效的文章可见性设置", 400); })())
    : existing.visibility;
  const allowSearchIndex = input.allow_search_index !== undefined
    ? Boolean(input.allow_search_index)
    : Boolean(existing.allow_search_index);
  const isPinned = input.is_pinned !== undefined ? Boolean(input.is_pinned) : Boolean(existing.is_pinned);
  const slug = input.slug !== undefined
    ? await resolveUniquePostSlug(db, account.id, input.slug, title, postId)
    : existing.slug;

  const metrics = computeWordMetrics(contentMd);
  const now = nowIso();
  const tagsJson = JSON.stringify(tags);
  const draftDiffersFromPublished = existing.status === "published" && (
    title !== existing.published_title
    || summary !== existing.published_summary
    || contentMd !== existing.published_content_md
    || coverMediaId !== existing.published_cover_media_id
    || category !== existing.published_category
    || tagsJson !== existing.published_tags_json
  );
  const hasUnpublished = existing.status === "published" ? (draftDiffersFromPublished ? 1 : 0) : 1;

  if (isPinned && !existing.is_pinned) {
    await runSql(db, "UPDATE task50_posts SET is_pinned = 0 WHERE user_id = ?1 AND is_pinned = 1 AND id != ?2", [account.id, postId]);
  }
  const res = await runSql(
    db,
    `UPDATE task50_posts SET
       slug = ?3,
       visibility = ?4,
       is_pinned = ?5,
       allow_search_index = ?6,
       draft_title = ?7,
       draft_summary = ?8,
       draft_content_md = ?9,
       draft_cover_media_id = ?10,
       draft_category = ?11,
       draft_tags_json = ?12,
       draft_updated_at = ?13,
       has_unpublished_changes = ?14,
       word_count = ?15,
       reading_minutes = ?16,
       revision = revision + 1,
       updated_at = ?13
     WHERE id = ?1 AND user_id = ?2 AND revision = ?17`,
    [
      postId,
      account.id,
      slug,
      visibility,
      isPinned ? 1 : 0,
      allowSearchIndex ? 1 : 0,
      title,
      summary,
      contentMd,
      coverMediaId,
      category,
      tagsJson,
      now,
      hasUnpublished,
      metrics.wordCount,
      metrics.readingMinutes,
      Number(existing.revision),
    ],
  );
  if (!Number(res?.meta?.changes ?? res?.changes ?? 0)) {
    throw new Task50Error("post_revision_conflict", "文章草稿已被并发修改，请刷新后重试", 409);
  }
  if (isPinned) {
    await runSql(db, "UPDATE task50_profiles SET pinned_post_id = ?2, updated_at = ?3 WHERE user_id = ?1", [account.id, postId, now]);
  } else if (existing.is_pinned && !isPinned) {
    await runSql(db, "UPDATE task50_profiles SET pinned_post_id = '', updated_at = ?2 WHERE user_id = ?1 AND pinned_post_id = ?3", [account.id, now, postId]);
  }

  const updated = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1", [postId]);
  const profile = await firstRow(db, "SELECT handle FROM task50_profiles WHERE user_id = ?1", [account.id]);
  await recordPostRevision(db, updated, { eventType: "update", actorId: account.id });
  if (updated.status === "published" && profile?.handle) {
    const wasIndexable = existing.visibility === "public" && Boolean(existing.allow_search_index) && existing.moderation_status === "active";
    const nowIndexable = updated.visibility === "public" && Boolean(updated.allow_search_index) && updated.moderation_status === "active";
    if (wasIndexable && !nowIndexable) {
      await recordPublicIndexEvent(db, {
        targetType: "post", targetId: postId, handle: profile.handle, slug: updated.slug,
        revision: Number(updated.revision || 0), action: "revoked", reason: updated.visibility === "public" ? "noindex" : `visibility_${updated.visibility}`,
      });
    } else if (!wasIndexable && nowIndexable) {
      await recordPublicIndexEvent(db, {
        targetType: "post", targetId: postId, handle: profile.handle, slug: updated.slug,
        revision: Number(updated.revision || 0), action: "indexed", reason: "visibility_public",
      });
    }
  }
  const attr = await getPostAttribution(db, postId, account.id);
  return { post: ownerPostDto(updated, profile?.handle || "", { source_attribution: attr }) };
}

export async function publishMyPost(env, account, rawPostId, input = {}, { idempotencyKey = "", requestId = "" } = {}) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const postId = cleanPlainText(rawPostId, 80);
  if (!POST_ID_RE.test(postId)) {
    throw new Task50Error("blog_post_id_invalid", "文章标识无效", 400);
  }

  const runPublish = async () => {
    const profile = await firstRow(db, "SELECT * FROM task50_profiles WHERE user_id = ?1", [account.id]);
    if (!profile) {
      throw new Task50Error("profile_required_before_publish", "请先设置公开主页身份信息，再发布文章", 400);
    }
    const existing = await firstRow(
      db,
      "SELECT * FROM task50_posts WHERE id = ?1 AND user_id = ?2",
      [postId, account.id],
    );
    if (!existing) {
      throw new Task50Error("blog_post_not_found", "未找到对应文章", 404);
    }
    if (existing.status === "deleted") {
      throw new Task50Error("blog_post_deleted", "已删除文章无法直接发布，请先恢复", 409);
    }
    if (existing.moderation_status === "takedown") {
      throw new Task50Error("blog_post_takedown", "该文章已被管理员下架，无法重新发布", 403);
    }
    if (input.expected_revision !== undefined && Number(input.expected_revision) !== Number(existing.revision)) {
      throw new Task50Error("post_revision_conflict", "文章存在未同步更新，请先保存或刷新", 409);
    }
    if (!String(existing.draft_title || "").trim() || !String(existing.draft_content_md || "").trim()) {
      throw new Task50Error("blog_content_required", "文章标题和正文不能为空", 400);
    }
    const visibility = input.visibility !== undefined
      ? (ALLOWED_VISIBILITIES.includes(String(input.visibility))
        ? String(input.visibility)
        : (() => { throw new Task50Error("blog_visibility_invalid", "无效的可见性设置", 400); })())
      : existing.visibility;
    const allowSearchIndex = input.allow_search_index !== undefined
      ? Boolean(input.allow_search_index)
      : Boolean(existing.allow_search_index);

    await assertReferencedMediaOwned(db, account.id, existing.draft_content_md, existing.draft_cover_media_id);
    const summary = String(existing.draft_summary || "").trim() || extractMarkdownPlainSummary(existing.draft_content_md, 200);
    const metrics = computeWordMetrics(existing.draft_content_md);
    const now = nowIso();
    const publishedAt = existing.published_at || now;

    const res = await runSql(
      db,
      `UPDATE task50_posts SET
         status = 'published',
         visibility = ?3,
         allow_search_index = ?4,
         draft_summary = ?5,
         published_title = draft_title,
         published_summary = ?5,
         published_content_md = draft_content_md,
         published_cover_media_id = draft_cover_media_id,
         published_category = draft_category,
         published_tags_json = draft_tags_json,
         published_at = ?6,
         published_updated_at = ?7,
         has_unpublished_changes = 0,
         word_count = ?8,
         reading_minutes = ?9,
         revision = revision + 1,
         updated_at = ?7
       WHERE id = ?1 AND user_id = ?2 AND revision = ?10`,
      [
        postId,
        account.id,
        visibility,
        allowSearchIndex ? 1 : 0,
        summary,
        publishedAt,
        now,
        metrics.wordCount,
        metrics.readingMinutes,
        Number(existing.revision),
      ],
    );
    if (!Number(res?.meta?.changes ?? res?.changes ?? 0)) {
      throw new Task50Error("post_revision_conflict", "发布时文章状态发生变化，请重试", 409);
    }
    await writeTask50Audit(db, {
      actorId: account.id,
      targetUserId: account.id,
      targetType: "post",
      targetId: postId,
      action: "post_published",
      summary: { slug: existing.slug, visibility, allow_search_index: allowSearchIndex },
      requestId,
    });
    const updated = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1", [postId]);
    await recordPostRevision(db, updated, { eventType: "publish", actorId: account.id, usePublished: true });
    const nowIndexable = Boolean(profile.is_public) && Boolean(profile.allow_search_index) && profile.takedown_status === "none"
      && visibility === "public" && allowSearchIndex && updated.moderation_status === "active";
    await recordPublicIndexEvent(db, {
      targetType: "post",
      targetId: postId,
      handle: profile.handle,
      slug: updated.slug,
      revision: Number(updated.revision || 0),
      action: nowIndexable ? (existing.status === "published" ? "updated" : "indexed") : "revoked",
      reason: nowIndexable ? "post_published" : "post_not_indexable",
    });
    const attr = await getPostAttribution(db, postId, account.id);
    return { post: ownerPostDto(updated, profile.handle, { source_attribution: attr }) };
  };

  if (idempotencyKey) {
    const res = await executeIdempotent({
      db,
      scope: "task50_post_publish",
      ownerKey: account.id,
      idempotencyKey,
      payload: { post_id: postId, visibility: input.visibility || "", allow_search_index: input.allow_search_index },
      createError: (msg, status, code, retryable) => new Task50Error(code, msg, status, { retryable }),
      statusCode: 200,
      run: runPublish,
    });
    return { ...res.body, idempotent_replay: res.replayed };
  }
  return { ...(await runPublish()), idempotent_replay: false };
}

export async function withdrawMyPost(env, account, rawPostId, requestId = "") {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const postId = cleanPlainText(rawPostId, 80);
  if (!POST_ID_RE.test(postId)) {
    throw new Task50Error("blog_post_id_invalid", "文章标识无效", 400);
  }
  const existing = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1 AND user_id = ?2", [postId, account.id]);
  if (!existing) throw new Task50Error("blog_post_not_found", "未找到对应文章", 404);
  if (existing.status === "deleted") throw new Task50Error("blog_post_deleted", "已删除文章无法撤回", 409);

  const now = nowIso();
  await runSql(
    db,
    `UPDATE task50_posts SET
       status = 'withdrawn',
       has_unpublished_changes = 1,
       revision = revision + 1,
       updated_at = ?3
     WHERE id = ?1 AND user_id = ?2`,
    [postId, account.id, now],
  );
  await writeTask50Audit(db, {
    actorId: account.id,
    targetUserId: account.id,
    targetType: "post",
    targetId: postId,
    action: "post_withdrawn",
    summary: { slug: existing.slug },
    requestId,
  });
  const updated = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1", [postId]);
  const profile = await firstRow(db, "SELECT handle FROM task50_profiles WHERE user_id = ?1", [account.id]);
  await recordPostRevision(db, updated, { eventType: "withdraw", actorId: account.id });
  await recordPublicIndexEvent(db, {
    targetType: "post", targetId: postId, handle: profile?.handle || "", slug: updated.slug,
    revision: Number(updated.revision || 0), action: "revoked", reason: "author_withdrawn",
  });
  const attr = await getPostAttribution(db, postId, account.id);
  return { post: ownerPostDto(updated, profile?.handle || "", { source_attribution: attr }) };
}

export async function deleteMyPost(env, account, rawPostId, { permanent = false, requestId = "" } = {}) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const postId = cleanPlainText(rawPostId, 80);
  if (!POST_ID_RE.test(postId)) {
    throw new Task50Error("blog_post_id_invalid", "文章标识无效", 400);
  }
  const existing = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1 AND user_id = ?2", [postId, account.id]);
  if (!existing) throw new Task50Error("blog_post_not_found", "未找到对应文章", 404);
  const now = nowIso();

  if (permanent) {
    if (existing.status !== "deleted") {
      throw new Task50Error("blog_post_must_be_soft_deleted_first", "彻底删除前请先将文章移入回收站", 409);
    }
    const profileRow = await firstRow(
      db,
      "SELECT handle, avatar_media_id, cover_media_id FROM task50_profiles WHERE user_id = ?1",
      [account.id],
    );
    const otherPosts = await allRows(
      db,
      "SELECT draft_cover_media_id, published_cover_media_id, draft_content_md, published_content_md FROM task50_posts WHERE user_id = ?1 AND id != ?2 AND status != 'deleted'",
      [account.id, postId],
    );
    const stillReferenced = new Set();
    if (profileRow?.avatar_media_id) stillReferenced.add(profileRow.avatar_media_id);
    if (profileRow?.cover_media_id) stillReferenced.add(profileRow.cover_media_id);
    for (const op of otherPosts) {
      for (const mid of extractReferencedMediaIds(op.draft_content_md, op.draft_cover_media_id)) stillReferenced.add(mid);
      for (const mid of extractReferencedMediaIds(op.published_content_md, op.published_cover_media_id)) stillReferenced.add(mid);
    }
    const mediaRows = await allRows(
      db,
      "SELECT id, r2_key FROM task50_media WHERE user_id = ?1 AND post_id = ?2 AND status != 'deleted'",
      [account.id, postId],
    );
    for (const m of mediaRows) {
      if (stillReferenced.has(m.id)) {
        await runSql(db, "UPDATE task50_media SET post_id = '', updated_at = ?2 WHERE id = ?1 AND user_id = ?3", [m.id, now, account.id]);
        continue;
      }
      const sharedKey = await firstRow(
        db,
        "SELECT id FROM task50_media WHERE r2_key = ?1 AND id != ?2 AND status != 'deleted' LIMIT 1",
        [m.r2_key, m.id],
      );
      await runSql(
        db,
        "UPDATE task50_media SET status = 'deleted', deleted_at = ?3, updated_at = ?3 WHERE id = ?1 AND user_id = ?2",
        [m.id, account.id, now],
      );
      if (!sharedKey && env.WYJ_STORAGE && m.r2_key) {
        await env.WYJ_STORAGE.delete(m.r2_key).catch(() => {});
      }
    }
    await recordPublicIndexEvent(db, {
      targetType: "post", targetId: postId, handle: profileRow?.handle || "", slug: existing.slug,
      revision: Number(existing.revision || 0), action: "revoked", reason: "author_purged",
    });
    await runSql(db, "DELETE FROM task50_posts WHERE id = ?1 AND user_id = ?2", [postId, account.id]);
    await writeTask50Audit(db, {
      actorId: account.id,
      targetUserId: account.id,
      targetType: "post",
      targetId: postId,
      action: "post_purged",
      summary: { slug: existing.slug },
      requestId,
    });
    return { deleted: true, permanent: true, id: postId };
  }

  await runSql(
    db,
    `UPDATE task50_posts SET
       status = 'deleted',
       is_pinned = 0,
       deleted_at = ?3,
       revision = revision + 1,
       updated_at = ?3
     WHERE id = ?1 AND user_id = ?2`,
    [postId, account.id, now],
  );
  await runSql(
    db,
    "UPDATE task50_profiles SET pinned_post_id = '', updated_at = ?2 WHERE user_id = ?1 AND pinned_post_id = ?3",
    [account.id, now, postId],
  );
  await writeTask50Audit(db, {
    actorId: account.id,
    targetUserId: account.id,
    targetType: "post",
    targetId: postId,
    action: "post_deleted",
    summary: { slug: existing.slug },
    requestId,
  });
  const updated = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1", [postId]);
  const profile = await firstRow(db, "SELECT handle FROM task50_profiles WHERE user_id = ?1", [account.id]);
  await recordPostRevision(db, updated, { eventType: "delete", actorId: account.id });
  await recordPublicIndexEvent(db, {
    targetType: "post", targetId: postId, handle: profile?.handle || "", slug: updated.slug,
    revision: Number(updated.revision || 0), action: "revoked", reason: "author_deleted",
  });
  const attr = await getPostAttribution(db, postId, account.id);
  return { deleted: true, permanent: false, post: ownerPostDto(updated, profile?.handle || "", { source_attribution: attr }) };
}

export async function restoreMyPost(env, account, rawPostId, requestId = "") {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const postId = cleanPlainText(rawPostId, 80);
  if (!POST_ID_RE.test(postId)) {
    throw new Task50Error("blog_post_id_invalid", "文章标识无效", 400);
  }
  const existing = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1 AND user_id = ?2", [postId, account.id]);
  if (!existing) throw new Task50Error("blog_post_not_found", "未找到对应文章", 404);
  if (existing.status !== "deleted") {
    throw new Task50Error("blog_post_not_deleted", "仅回收站中的文章可恢复", 409);
  }
  const now = nowIso();
  await runSql(
    db,
    `UPDATE task50_posts SET
       status = 'draft',
       has_unpublished_changes = 1,
       deleted_at = '',
       revision = revision + 1,
       updated_at = ?3
     WHERE id = ?1 AND user_id = ?2`,
    [postId, account.id, now],
  );
  await writeTask50Audit(db, {
    actorId: account.id,
    targetUserId: account.id,
    targetType: "post",
    targetId: postId,
    action: "post_restored",
    summary: { slug: existing.slug },
    requestId,
  });
  const updated = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1", [postId]);
  const profile = await firstRow(db, "SELECT handle FROM task50_profiles WHERE user_id = ?1", [account.id]);
  await recordPostRevision(db, updated, { eventType: "restore", actorId: account.id });
  const attr = await getPostAttribution(db, postId, account.id);
  return { post: ownerPostDto(updated, profile?.handle || "", { source_attribution: attr }) };
}

export async function uploadProfileMedia(env, account, { fileName, declaredMime, bytes, purpose, postId = "", altText = "" }) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  if (!env.WYJ_STORAGE) {
    throw new Task50Error("storage_unavailable", "R2 存储绑定不可用", 503, { retryable: true });
  }
  const cleanPurpose = ALLOWED_MEDIA_PURPOSES.includes(String(purpose || "")) ? String(purpose) : "post_image";
  const cleanPostId = postId ? cleanPlainText(postId, 80) : "";
  if (cleanPostId) {
    const ownedPost = await firstRow(db, "SELECT id FROM task50_posts WHERE id = ?1 AND user_id = ?2", [cleanPostId, account.id]);
    if (!ownedPost) throw new Task50Error("blog_post_not_found", "关联文章不存在或无权绑定图片", 403);
  }

  const quota = await getTask50QuotaConfig(db, account, env);
  if (!bytes || bytes.byteLength <= 0) {
    throw new Task50Error("profile_media_empty", "图片文件不能为空", 400);
  }
  if (bytes.byteLength > quota.maxFileBytes) {
    throw new Task50Error(
      "profile_media_too_large",
      `单张图片不能超过 ${(quota.maxFileBytes / (1024 * 1024)).toFixed(1)} MiB`,
      413,
    );
  }

  const usage = await getUserTask50Usage(db, account.id);
  if (usage.mediaCount >= quota.maxMediaCount) {
    throw new Task50Error("profile_media_count_exceeded", `已达到媒体数量上限（${quota.maxMediaCount} 张）`, 429);
  }
  const base = await sharedBase(db, account.id);
  if (base === undefined && usage.mediaBytes + bytes.byteLength > quota.maxMediaBytes) {
    throw new Task50Error("profile_media_storage_exceeded", "图片存储容量已达账户上限，请清理未使用的图片后重试", 429);
  }

  const validated = validateImageUpload(fileName, declaredMime, bytes);
  const sha256 = await sha256Hex(bytes);
  const mediaId = `med_${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`;
  const r2Key = buildMediaR2Key(env, account.id, mediaId);
  const cleanAlt = cleanPlainText(altText, 200);
  const now = nowIso();

  if (base!=null) await fundStorageGrowth(env,account.id,bytes.byteLength);
  if (base !== undefined && !await reserveMedia(db, account.id, mediaId, r2Key, bytes.byteLength, base)) {
    throw new Task50Error("profile_media_storage_exceeded", "共享容量或并发上传数已达上限", 413);
  }
  try {
    await env.WYJ_STORAGE.put(r2Key, bytes, {
      httpMetadata: { contentType: validated.mimeType },
      customMetadata: { user_id: account.id, media_id: mediaId, purpose: cleanPurpose },
    });
    await recordMeteredUsage(db, {
      serviceKey: "r2_ops",
      userId: account.id,
      r2ClassAOps: 1,
      r2BytesAdded: bytes.byteLength,
    }).catch(() => {});

    await runSql(
      db,
      `INSERT INTO task50_media (
        id, user_id, post_id, purpose, file_name, mime_type, byte_size, width, height, sha256, alt_text, r2_key, status, created_at, updated_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'active', ?13, ?13)`,
      [
        mediaId,
        account.id,
        cleanPostId,
        cleanPurpose,
        validated.fileName,
        validated.mimeType,
        bytes.byteLength,
        validated.width,
        validated.height,
        sha256,
        cleanAlt,
        r2Key,
        now,
      ],
    );
  } catch (error) {
    if (base === undefined) {
      await env.WYJ_STORAGE.delete(r2Key).catch(() => {});
    } else {
      // Lost D1 acknowledgements must never cause deletion of a published object.
      await db.prepare("UPDATE task71_media_pending SET expires_at=0 WHERE id=?").bind(mediaId).run();
    }
    throw error;
  }

  return {
    media: {
      id: mediaId,
      post_id: cleanPostId,
      purpose: cleanPurpose,
      file_name: validated.fileName,
      mime_type: validated.mimeType,
      byte_size: bytes.byteLength,
      width: validated.width,
      height: validated.height,
      alt_text: cleanAlt,
      url: mediaUrlForId(mediaId, { preview: true }),
      public_url: mediaUrlForId(mediaId, { preview: false }),
      created_at: now,
    },
  };
}

export async function updateMediaAlt(env, account, rawMediaId, altText) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const mediaId = cleanMediaId(rawMediaId);
  const cleanAlt = cleanPlainText(altText, 200);
  const res = await runSql(
    db,
    "UPDATE task50_media SET alt_text = ?3, updated_at = ?4 WHERE id = ?1 AND user_id = ?2 AND status != 'deleted'",
    [mediaId, account.id, cleanAlt, nowIso()],
  );
  if (!Number(res?.meta?.changes ?? res?.changes ?? 0)) {
    throw new Task50Error("profile_media_not_found", "未找到图片或无权修改", 404);
  }
  return { id: mediaId, alt_text: cleanAlt };
}

export async function deleteProfileMedia(env, account, rawMediaId) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const mediaId = cleanMediaId(rawMediaId);
  const row = await firstRow(
    db,
    "SELECT id, user_id, r2_key, status FROM task50_media WHERE id = ?1 AND user_id = ?2",
    [mediaId, account.id],
  );
  if (!row || row.status === "deleted") {
    throw new Task50Error("profile_media_not_found", "未找到图片资源", 404);
  }
  const now = nowIso();
  await db.batch([
    db.prepare("UPDATE task50_media SET status = 'deleted', deleted_at = ?3, updated_at = ?3 WHERE id = ?1 AND user_id = ?2").bind(mediaId, account.id, now),
    db.prepare(`UPDATE task50_profiles SET
       avatar_media_id = CASE WHEN avatar_media_id = ?2 THEN '' ELSE avatar_media_id END,
       cover_media_id = CASE WHEN cover_media_id = ?2 THEN '' ELSE cover_media_id END,
       updated_at = ?3
     WHERE user_id = ?1 AND (avatar_media_id = ?2 OR cover_media_id = ?2)`).bind(account.id, mediaId, now),
    db.prepare(`UPDATE task50_posts SET
       draft_cover_media_id = CASE WHEN draft_cover_media_id = ?2 THEN '' ELSE draft_cover_media_id END,
       published_cover_media_id = CASE WHEN published_cover_media_id = ?2 THEN '' ELSE published_cover_media_id END,
       updated_at = ?3
     WHERE user_id = ?1 AND (draft_cover_media_id = ?2 OR published_cover_media_id = ?2)`).bind(account.id, mediaId, now),
  ]);
  const sharedKey = row.r2_key
    ? await firstRow(db, "SELECT id FROM task50_media WHERE r2_key = ?1 AND id != ?2 AND status != 'deleted' LIMIT 1", [row.r2_key, mediaId])
    : null;
  if (!sharedKey && env.WYJ_STORAGE && row.r2_key) {
    await env.WYJ_STORAGE.delete(row.r2_key).catch(() => {});
  }
  return { deleted: true, id: mediaId };
}

export async function cleanupOrphanedMedia(env, account) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const profile = await firstRow(
    db,
    "SELECT avatar_media_id, cover_media_id FROM task50_profiles WHERE user_id = ?1",
    [account.id],
  );
  const posts = await allRows(
    db,
    "SELECT draft_cover_media_id, published_cover_media_id, draft_content_md, published_content_md FROM task50_posts WHERE user_id = ?1 AND status != 'deleted'",
    [account.id],
  );
  const referenced = new Set();
  if (profile?.avatar_media_id) referenced.add(profile.avatar_media_id);
  if (profile?.cover_media_id) referenced.add(profile.cover_media_id);
  for (const post of posts) {
    for (const id of extractReferencedMediaIds(post.draft_content_md, post.draft_cover_media_id)) referenced.add(id);
    for (const id of extractReferencedMediaIds(post.published_content_md, post.published_cover_media_id)) referenced.add(id);
  }
  const allMedia = await allRows(
    db,
    "SELECT id, r2_key FROM task50_media WHERE user_id = ?1 AND status != 'deleted'",
    [account.id],
  );
  const now = nowIso();
  let cleaned = 0;
  for (const m of allMedia) {
    if (referenced.has(m.id)) continue;
    if (env.WYJ_STORAGE && m.r2_key) {
      await env.WYJ_STORAGE.delete(m.r2_key).catch(() => {});
    }
    await runSql(
      db,
      "UPDATE task50_media SET status = 'deleted', deleted_at = ?2, updated_at = ?2 WHERE id = ?1",
      [m.id, now],
    );
    cleaned += 1;
  }
  return { cleaned_count: cleaned };
}

export async function isMediaPubliclyAccessible(db, mediaRow) {
  if (!mediaRow || mediaRow.status !== "active") return { accessible: false, isPublicListing: false };
  const profile = await firstRow(
    db,
    "SELECT user_id, avatar_media_id, cover_media_id, is_public, takedown_status FROM task50_profiles WHERE user_id = ?1",
    [mediaRow.user_id],
  );
  if (!profile || Number(profile.is_public) !== 1 || profile.takedown_status !== "none") {
    return { accessible: false, isPublicListing: false };
  }
  if (mediaRow.id === profile.avatar_media_id || mediaRow.id === profile.cover_media_id) {
    return { accessible: true, isPublicListing: true };
  }
  const publishedPosts = await allRows(
    db,
    `SELECT id, visibility, published_cover_media_id, published_content_md
     FROM task50_posts
     WHERE user_id = ?1 AND status = 'published' AND visibility IN ('public', 'unlisted') AND moderation_status = 'active'`,
    [mediaRow.user_id],
  );
  let foundPublic = false;
  let foundUnlisted = false;
  for (const post of publishedPosts) {
    const refs = extractReferencedMediaIds(post.published_content_md, post.published_cover_media_id);
    if (refs.has(mediaRow.id)) {
      if (post.visibility === "public") foundPublic = true;
      else foundUnlisted = true;
    }
  }
  if (foundPublic) return { accessible: true, isPublicListing: true };
  if (foundUnlisted) return { accessible: true, isPublicListing: false };
  return { accessible: false, isPublicListing: false };
}

export async function servePublicMedia(env, rawMediaId, { viewerAccount = null, preview = false } = {}) {
  const db = env.WYJ_DB;
  if (!(await hasTask50Schema(db))) return null;
  let mediaId;
  try {
    mediaId = cleanMediaId(rawMediaId);
  } catch (_) {
    return null;
  }
  const media = await firstRow(db, "SELECT * FROM task50_media WHERE id = ?1", [mediaId]);
  if (!media || media.status === "deleted") return null;

  const isOwner = Boolean(viewerAccount && viewerAccount.id === media.user_id);
  let cachePublic = false;
  if (isOwner && preview) {
    cachePublic = false;
  } else {
    const access = await isMediaPubliclyAccessible(db, media);
    if (!access.accessible) {
      if (!isOwner) return null;
      cachePublic = false;
    } else {
      cachePublic = access.isPublicListing;
    }
  }

  if (!env.WYJ_STORAGE || !media.r2_key) return null;
  const obj = await env.WYJ_STORAGE.get(media.r2_key);
  if (!obj) return null;
  await recordMeteredUsage(db, {
    serviceKey: "r2_ops",
    userId: media.user_id,
    r2ClassBOps: 1,
  }).catch(() => {});

  const headers = new Headers({
    "Content-Type": media.mime_type || "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "sandbox; default-src 'none'",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": cachePublic
      ? "public, no-cache, must-revalidate, no-transform"
      : "private, no-store, no-transform",
  });
  if (!cachePublic) {
    headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
  }
  return new Response(obj.body, { status: 200, headers });
}

export async function resolvePublicProfileRecord(db, rawHandle) {
  if (!(await hasTask50Schema(db))) return { status: "unavailable" };
  let handle;
  try {
    handle = normalizeHandle(rawHandle);
    if (!handle || handle.length < 3 || handle.length > 32) return { status: "not_found" };
  } catch (_) {
    return { status: "not_found" };
  }

  const profile = await firstRow(
    db,
    "SELECT * FROM task50_profiles WHERE handle_normalized = ?1",
    [handle],
  );
  if (profile) {
    if (Number(profile.is_public) !== 1 || profile.takedown_status !== "none") {
      return { status: "not_found" };
    }
    if (profile.pinned_post_id && !await firstRow(db,
      `SELECT id FROM task50_posts WHERE id=?1 AND user_id=?2 AND visibility='public'
         AND status='published' AND moderation_status='active'`, [profile.pinned_post_id,profile.user_id])) {
      profile.pinned_post_id = "";
    }
    return { status: "ok", profile };
  }

  const redirect = await firstRow(
    db,
    "SELECT user_id, current_handle, expires_at FROM task50_handle_redirects WHERE old_handle_normalized = ?1",
    [handle],
  );
  if (redirect && Date.parse(redirect.expires_at) > Date.now()) {
    const target = await firstRow(
      db,
      "SELECT handle, is_public, takedown_status FROM task50_profiles WHERE user_id = ?1",
      [redirect.user_id],
    );
    if (target && Number(target.is_public) === 1 && target.takedown_status === "none") {
      return { status: "redirect", targetHandle: target.handle };
    }
  }
  return { status: "not_found" };
}

export async function getPublicProfileBundle(env, rawHandle, query = {}) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const resolved = await resolvePublicProfileRecord(db, rawHandle);
  if (resolved.status === "redirect") {
    return { redirected: true, target_handle: resolved.targetHandle };
  }
  if (resolved.status !== "ok") {
    throw new Task50Error("public_profile_not_found", "未找到该公开主页或主页未开启公开", 404);
  }
  const profile = resolved.profile;
  const search = cleanPlainText(query.q || "", 80).toLowerCase();
  const category = cleanPlainText(query.category || "", 60).toLowerCase();
  const tag = cleanPlainText(query.tag || "", 40).toLowerCase();

  const posts = await allRows(
    db,
    `SELECT * FROM task50_posts
     WHERE user_id = ?1 AND status = 'published' AND visibility = 'public' AND moderation_status = 'active'
     ORDER BY is_pinned DESC, published_at DESC LIMIT 200`,
    [profile.user_id],
  );

  const categories = new Set();
  const tags = new Set();
  const filteredPosts = [];
  for (const row of posts) {
    if (row.published_category) categories.add(row.published_category);
    for (const tg of safeJsonArray(row.published_tags_json)) tags.add(String(tg));
    const tMatch = !search || String(row.published_title || "").toLowerCase().includes(search) || String(row.published_summary || "").toLowerCase().includes(search);
    const cMatch = !category || String(row.published_category || "").toLowerCase() === category;
    const tagMatch = !tag || safeJsonArray(row.published_tags_json).some((t) => String(t).toLowerCase() === tag);
    if (tMatch && cMatch && tagMatch) {
      filteredPosts.push(publicPostSummaryDto(row, profile.handle));
    }
  }

  return {
    redirected: false,
    profile: publicProfileDto(profile),
    study_materials: publicStudyEnabled(env),
    posts: filteredPosts,
    categories: [...categories],
    tags: [...tags],
  };
}

export async function getPublicPostBundle(env, rawHandle, rawSlug) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const resolved = await resolvePublicProfileRecord(db, rawHandle);
  if (resolved.status === "redirect") {
    return { redirected: true, target_handle: resolved.targetHandle, slug: String(rawSlug || "").trim().toLowerCase() };
  }
  if (resolved.status !== "ok") {
    throw new Task50Error("public_post_not_found", "未找到该公开文章", 404);
  }
  const profile = resolved.profile;
  const slug = String(rawSlug || "").trim().toLowerCase();
  if (!slug || slug.length > 80) {
    throw new Task50Error("public_post_not_found", "未找到该公开文章", 404);
  }

  const post = await firstRow(
    db,
    `SELECT * FROM task50_posts
     WHERE user_id = ?1 AND slug = ?2 AND status = 'published' AND visibility IN ('public', 'unlisted') AND moderation_status = 'active'`,
    [profile.user_id, slug],
  );
  if (!post) {
    throw new Task50Error("public_post_not_found", "文章不存在、未公开发布或已撤回", 404);
  }

  const versionToken = await computePublishedVersionToken(post);
  return {
    redirected: false,
    profile: publicProfileDto(profile),
    study_materials: publicStudyEnabled(env),
    post: { ...publicPostDetailDto(post, profile.handle), version_token: versionToken },
    indexable: Boolean(profile.allow_search_index) && post.visibility === "public" && Boolean(post.allow_search_index),
  };
}

export async function getMyPreviewBundle(env, account, rawSlug = "") {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const profile = await firstRow(db, "SELECT * FROM task50_profiles WHERE user_id = ?1", [account.id]);
  if (!profile) {
    throw new Task50Error("profile_not_initialized", "请先填写并保存公开个人资料后再预览", 400);
  }
  if (rawSlug) {
    const slug = String(rawSlug).trim().toLowerCase();
    const post = await firstRow(
      db,
      "SELECT * FROM task50_posts WHERE user_id = ?1 AND slug = ?2 AND status != 'deleted'",
      [account.id, slug],
    );
    if (!post) throw new Task50Error("blog_post_not_found", "未找到对应文章", 404);
    return {
      profile: publicProfileDto(profile, { preview: true }),
      post: publicPostDetailDto(post, profile.handle, { preview: true }),
    };
  }
  const posts = await allRows(
    db,
    "SELECT * FROM task50_posts WHERE user_id = ?1 AND status != 'deleted' ORDER BY is_pinned DESC, updated_at DESC LIMIT 50",
    [account.id],
  );
  return {
    profile: publicProfileDto(profile, { preview: true }),
    posts: posts.map((row) => ({
      ...publicPostSummaryDto(row, profile.handle, { preview: true }),
      status: row.status,
      has_unpublished_changes: Boolean(row.has_unpublished_changes),
    })),
  };
}

export async function listIndexableSitemapEntries(db) {
  if (!(await hasTask50Schema(db))) return [];
  const profiles = await allRows(
    db,
    `SELECT user_id, handle, updated_at FROM task50_profiles
     WHERE is_public = 1 AND allow_search_index = 1 AND takedown_status = 'none'
     ORDER BY updated_at DESC LIMIT 500`,
  );
  const posts = await allRows(
    db,
    `SELECT p.slug, p.published_updated_at, p.published_at, pr.handle
     FROM task50_posts p
     JOIN task50_profiles pr ON pr.user_id = p.user_id
     WHERE pr.is_public = 1 AND pr.allow_search_index = 1 AND pr.takedown_status = 'none'
       AND p.status = 'published' AND p.visibility = 'public' AND p.allow_search_index = 1 AND p.moderation_status = 'active'
     ORDER BY p.published_at DESC LIMIT 2000`,
  );
  const entries = [];
  for (const pr of profiles) {
    const lastmod = String(pr.updated_at || "").slice(0, 10);
    entries.push({ path: `/u/${encodeURIComponent(pr.handle)}`, lastmod });
    entries.push({ path: `/u/${encodeURIComponent(pr.handle)}/blog`, lastmod });
  }
  for (const post of posts) {
    const lastmod = String(post.published_updated_at || post.published_at || "").slice(0, 10);
    entries.push({ path: `/u/${encodeURIComponent(post.handle)}/blog/${encodeURIComponent(post.slug)}`, lastmod });
  }
  return entries;
}

function escapeXml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export async function buildAuthorRssXml(env, rawHandle, origin) {
  const db = env.WYJ_DB;
  const resolved = await resolvePublicProfileRecord(db, rawHandle);
  if (resolved.status === "redirect") {
    return { status: "redirect", targetHandle: resolved.targetHandle };
  }
  if (resolved.status !== "ok" || !Number(resolved.profile.show_rss)) {
    return { status: "not_found" };
  }
  const profile = resolved.profile;
  // Never leak unlisted, private, draft, withdrawn, deleted, or moderated posts in RSS.
  const posts = await allRows(
    db,
    `SELECT slug, published_title, published_summary, published_at, published_category
     FROM task50_posts
     WHERE user_id = ?1 AND status = 'published' AND visibility = 'public' AND moderation_status = 'active'
     ORDER BY published_at DESC LIMIT 50`,
    [profile.user_id],
  );

  const profileUrl = `${origin}/u/${encodeURIComponent(profile.handle)}`;
  const blogUrl = `${profileUrl}/blog`;
  const feedUrl = `${profileUrl}/rss.xml`;
  const itemsXml = posts.map((post) => {
    const link = `${blogUrl}/${encodeURIComponent(post.slug)}`;
    const pubDate = new Date(post.published_at || Date.now()).toUTCString();
    return [
      "    <item>",
      `      <title>${escapeXml(post.published_title)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
      `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
      ...(post.published_category ? [`      <category>${escapeXml(post.published_category)}</category>`] : []),
      `      <description>${escapeXml(post.published_summary || post.published_title)}</description>`,
      "    </item>",
    ].join("\n");
  }).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(profile.display_name || profile.handle)} · Aeris Blog</title>
    <link>${escapeXml(blogUrl)}</link>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(profile.show_bio && profile.bio ? profile.bio : `${profile.display_name || profile.handle} 的公开博客`)}</description>
    <lastBuildDate>${escapeXml(new Date().toUTCString())}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;
  return {
    status: "ok",
    xml,
    indexable: Boolean(profile.allow_search_index),
  };
}

export async function submitPublicReport(env, { targetType, handle, slug = "", reason, details = "", reporterUserId = "", ipHash = "", requestId = "" }) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const type = targetType === "post" ? "post" : targetType === "profile" ? "profile" : "";
  if (!type) throw new Task50Error("report_target_invalid", "举报对象类型无效", 400);
  const cleanReason = ALLOWED_REPORT_REASONS.includes(String(reason || "")) ? String(reason) : "other";
  const cleanDetails = cleanPlainText(details, 600);
  const resolved = await resolvePublicProfileRecord(db, handle);
  if (resolved.status !== "ok") {
    throw new Task50Error("report_target_not_found", "举报目标不存在或未公开", 404);
  }
  const profile = resolved.profile;
  let targetId = profile.handle;
  let post;
  if (type === "post") {
    const cleanSlug = String(slug || "").trim().toLowerCase();
    post = await firstRow(
      db,
      `SELECT id,slug,revision,published_title,published_summary,published_content_md,
              published_category,published_tags_json,published_cover_media_id FROM task50_posts
       WHERE user_id = ?1 AND slug = ?2 AND status = 'published' AND visibility IN ('public', 'unlisted') AND moderation_status = 'active'`,
      [profile.user_id, cleanSlug],
    );
    if (!post) throw new Task50Error("report_target_not_found", "举报文章不存在或未公开", 404);
    targetId = post.id;
  }

  const reportId = `rep_${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`;
  const now = nowIso();
  if (publicStudyEnabled(env)) {
    return recordScreening(db, {
      id: reportId, type, target: targetId, owner: profile.user_id, profile: publicProfileDto(profile), post,
      reason: cleanReason, details: cleanDetails, reporter: reporterUserId, ipHash, now, requestId,
    });
  }
  await runSql(
    db,
    `INSERT INTO task50_reports (
      id, target_type, target_id, target_user_id, reason, details, reporter_user_id, reporter_ip_hash, status, created_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'open', ?9)`,
    [reportId, type, targetId, profile.user_id, cleanReason, cleanDetails, reporterUserId, ipHash, now],
  );
  await writeTask50Audit(db, {
    actorId: reporterUserId || "guest",
    targetUserId: profile.user_id,
    targetType: type,
    targetId,
    action: "public_content_reported",
    summary: { reason: cleanReason, report_id: reportId },
    requestId,
  });
  return { report_id: reportId, status: "open", created_at: now };
}

export async function listPublicReportsAdmin(env, query = {}) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const task78Ready = await hasTask78Schema(db);
  const statusFilter = String(query.status || "").trim().toLowerCase();
  const reasonFilter = String(query.reason || "").trim().toLowerCase();
  const targetTypeFilter = String(query.target_type || "").trim().toLowerCase();
  const verdictFilter = String(query.verdict || "").trim().toLowerCase();
  const searchFilter = cleanPlainText(query.q || "", 80).toLowerCase();
  const rawLimit = Number.parseInt(String(query.limit || "100"), 10);
  const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 100) : 100;

  const where = [];
  const params = [];
  if (["open", "resolved", "dismissed"].includes(statusFilter)) {
    params.push(statusFilter);
    where.push(`r.status = ?${params.length}`);
  }
  if (ALLOWED_REPORT_REASONS.includes(reasonFilter)) {
    params.push(reasonFilter);
    where.push(`r.reason = ?${params.length}`);
  }
  if (["profile", "post"].includes(targetTypeFilter)) {
    params.push(targetTypeFilter);
    where.push(`r.target_type = ?${params.length}`);
  }
  if (task78Ready && verdictFilter && /^[a-z_]{2,32}$/.test(verdictFilter)) {
    params.push(verdictFilter);
    where.push(`m.screen_verdict = ?${params.length}`);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const metaSelect = task78Ready
    ? `, m.target_revision AS target_revision, m.target_updated_at AS target_updated_at,
         m.target_content_sha256 AS target_content_sha256, m.screen_verdict AS screen_verdict,
         m.screen_rule AS screen_rule, m.screen_version AS screen_version`
    : `, NULL AS target_revision, '' AS target_updated_at, '' AS target_content_sha256,
         '' AS screen_verdict, '' AS screen_rule, '' AS screen_version`;
  const metaJoin = task78Ready ? "LEFT JOIN task78_report_meta m ON m.report_id = r.id" : "";

  // Strictly expose ONLY public profile handles/titles and report metadata — never private drafts or private files.
  const rows = await allRows(
    db,
    `SELECT r.id, r.target_type, r.target_id, r.target_user_id, r.reason, r.details, r.status,
            r.resolution_note, r.resolved_by, r.resolved_at, r.created_at,
            pr.handle AS profile_handle, pr.is_public AS profile_is_public, pr.takedown_status AS profile_takedown_status,
            CASE WHEN pr.is_public=1 AND po.status='published' AND po.visibility IN ('public','unlisted')
              THEN po.slug ELSE '' END AS post_slug,
            CASE WHEN pr.is_public=1 AND po.status='published' AND po.visibility IN ('public','unlisted')
              THEN po.published_title ELSE '' END AS post_title, po.status AS post_status,
            po.visibility AS post_visibility, po.moderation_status AS post_moderation_status
            ${metaSelect}
     FROM task50_reports r
     LEFT JOIN task50_profiles pr ON pr.user_id = r.target_user_id
     LEFT JOIN task50_posts po ON r.target_type = 'post' AND po.id = r.target_id
     ${metaJoin}
     ${whereSql}
     ORDER BY (r.status = 'open') DESC, r.created_at DESC LIMIT ${limit}`,
    params,
  );
  const reports = searchFilter
    ? rows.filter((r) => [r.id, r.profile_handle, r.post_slug, r.post_title, r.target_id, r.reason, r.screen_verdict]
      .some((v) => String(v || "").toLowerCase().includes(searchFilter)))
    : rows;

  const audits = await allRows(
    db,
    `SELECT id, actor_id, target_user_id, target_type, target_id, action, summary_json, created_at
     FROM task50_audit_logs
     WHERE action IN ('screen_dismiss_report', 'screen_refer_report', 'admin_takedown_post', 'admin_restore_post', 'admin_takedown_profile', 'admin_restore_profile', 'admin_resolve_report', 'admin_dismiss_report', 'admin_reopen_report', 'admin_approve_appeal', 'admin_reject_appeal')
     ORDER BY created_at DESC LIMIT 60`,
  );

  let appeals = [];
  if (task78Ready) {
    appeals = await allRows(
      db,
      `SELECT a.id, a.user_id, a.target_type, a.target_id, a.report_id, a.reason, a.correction_note,
              a.status, a.reviewed_by, a.review_note, a.reviewed_at, a.created_at, a.updated_at,
              pr.handle AS profile_handle,
              CASE WHEN a.target_type = 'post' AND po.status IN ('published', 'withdrawn')
                THEN po.slug ELSE '' END AS post_slug,
              CASE WHEN a.target_type = 'post' AND po.status IN ('published', 'withdrawn')
                THEN po.published_title ELSE '' END AS post_title
       FROM task78_appeals a
       LEFT JOIN task50_profiles pr ON pr.user_id = a.user_id
       LEFT JOIN task50_posts po ON a.target_type = 'post' AND po.id = a.target_id
       ORDER BY (a.status = 'open') DESC, a.created_at DESC LIMIT 60`,
    );
  }
  return { reports, appeals, audits, study_materials: publicStudyEnabled(env) };
}

export async function moderatePublicContentAdmin(env, adminAccount, input = {}, requestId = "") {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const action = String(input.action || "").trim();
  const reason = cleanPlainText(input.reason || "", 300);
  const targetId = cleanPlainText(input.target_id || "", 80);
  const reportId = cleanPlainText(input.report_id || "", 80);
  const appealId = cleanPlainText(input.appeal_id || "", 80);
  if (!reason) {
    throw new Task50Error("moderation_reason_required", "管理员处理公开内容必须填写明确原因", 400);
  }
  const now = nowIso();

  if (reportId && publicStudyEnabled(env) && (action.startsWith("takedown_") || action.startsWith("restore_"))) {
    const type = action.endsWith("_post") ? "post" : "profile";
    const found = await firstRow(db, `SELECT r.id FROM task50_reports r
      JOIN task50_profiles p ON p.user_id=r.target_user_id
      WHERE r.id=?1 AND r.target_type=?2 AND (
        (?2='profile' AND p.handle=?3) OR
        (?2='post' AND r.target_id=?3 AND EXISTS (
          SELECT 1 FROM task50_posts WHERE id=r.target_id AND user_id=r.target_user_id
            AND status='published' AND visibility IN ('public','unlisted'))))`, [reportId, type, targetId]);
    if (!found) throw new Task50Error("report_target_not_found", "Unavailable", 404);
  }
  if (action === "takedown_post" || action === "restore_post") {
    const post = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1", [targetId]);
    if (!post) throw new Task50Error("blog_post_not_found", "未找到目标文章", 404);
    // Admins may only moderate public/unlisted publications or already-moderated posts — never private drafts.
    if (action === "takedown_post" && post.visibility === "private" && post.moderation_status !== "takedown") {
      throw new Task50Error("blog_post_not_public", "管理员不可对私密草稿执行下架治理", 404);
    }
    const nextMod = action === "takedown_post" ? "takedown" : "active";
    await runSql(
      db,
      `UPDATE task50_posts SET
         moderation_status = ?2,
         moderation_reason = ?3,
         moderated_at = ?4,
         moderated_by = ?5,
         updated_at = ?4
       WHERE id = ?1`,
      [post.id, nextMod, action === "takedown_post" ? reason : "", now, adminAccount.id],
    );
    let reportRow = null;
    if (reportId) {
      reportRow = await firstRow(db, "SELECT id, reporter_user_id FROM task50_reports WHERE id = ?1", [reportId]);
      await runSql(
        db,
        "UPDATE task50_reports SET status = 'resolved', resolution_note = ?2, resolved_by = ?3, resolved_at = ?4 WHERE id = ?1",
        [reportId, reason, adminAccount.id, now],
      );
    }
    const updatedPost = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1", [post.id]);
    const ownerProfile = await firstRow(db, "SELECT handle FROM task50_profiles WHERE user_id = ?1", [post.user_id]);
    await recordPostRevision(db, updatedPost, {
      eventType: action === "takedown_post" ? "takedown" : "admin_restore",
      actorId: adminAccount.id,
      note: reason,
      usePublished: true,
    });
    await recordPublicIndexEvent(db, {
      targetType: "post",
      targetId: post.id,
      handle: ownerProfile?.handle || "",
      slug: post.slug,
      revision: Number(updatedPost?.revision || 0),
      action: action === "takedown_post" ? "revoked" : (updatedPost?.status === "published" && updatedPost?.visibility === "public" && updatedPost?.allow_search_index ? "indexed" : "updated"),
      reason: `admin_${action}`,
    });
    await writeTask50Audit(db, {
      actorId: adminAccount.id,
      targetUserId: post.user_id,
      targetType: "post",
      targetId: post.id,
      action: `admin_${action}`,
      summary: { reason, report_id: reportId, slug: post.slug },
      requestId,
    });
    await emitModerationNotification(env, {
      userId: post.user_id,
      sourceEvent: action === "takedown_post" ? "public_content_takedown" : "public_content_restored",
      eventKey: `t78:${action}:${post.id}:${now}`,
      title: action === "takedown_post" ? "公开内容已被限制展示" : "公开内容已恢复展示",
      body: action === "takedown_post"
        ? `您的公开内容「${post.published_title || post.slug}」已由管理员下架，原因：${reason}。如有异议可在创作工作台提交申诉。`
        : `您的公开内容「${post.published_title || post.slug}」已恢复展示，处理说明：${reason}。`,
      actionRoute: "/profile",
      actionLabel: "前往公开主页管理",
    });
    if (reportRow?.reporter_user_id && reportRow.reporter_user_id !== post.user_id) {
      await emitModerationNotification(env, {
        userId: reportRow.reporter_user_id,
        sourceEvent: "public_report_updated",
        eventKey: `t78:rep:${reportRow.id}:resolved:${now}`,
        title: "您的举报已处理",
        body: "感谢反馈，您提交的公开内容举报已完成人工审核并处置。",
        actionRoute: "/profile",
        actionLabel: "查看处理状态",
      });
    }
    return { ok: true, action, target_id: post.id, moderation_status: nextMod };
  }

  if (action === "takedown_profile" || action === "restore_profile") {
    const profile = await firstRow(
      db,
      "SELECT user_id, handle FROM task50_profiles WHERE handle_normalized = ?1 OR user_id = ?2",
      [normalizeHandle(targetId), targetId],
    );
    if (!profile) throw new Task50Error("public_profile_not_found", "未找到目标公开主页", 404);
    const nextStatus = action === "takedown_profile" ? "restricted" : "none";
    await runSql(
      db,
      `UPDATE task50_profiles SET
         takedown_status = ?2,
         takedown_reason = ?3,
         takedown_at = ?4,
         takedown_by = ?5,
         is_public = CASE WHEN ?2 = 'restricted' THEN 0 ELSE is_public END,
         updated_at = ?4
       WHERE user_id = ?1`,
      [profile.user_id, nextStatus, action === "takedown_profile" ? reason : "", now, adminAccount.id],
    );
    let reportRow = null;
    if (reportId) {
      reportRow = await firstRow(db, "SELECT id, reporter_user_id FROM task50_reports WHERE id = ?1", [reportId]);
      await runSql(
        db,
        "UPDATE task50_reports SET status = 'resolved', resolution_note = ?2, resolved_by = ?3, resolved_at = ?4 WHERE id = ?1",
        [reportId, reason, adminAccount.id, now],
      );
    }
    await recordPublicIndexEvent(db, {
      targetType: "profile",
      targetId: profile.user_id,
      handle: profile.handle,
      action: action === "takedown_profile" ? "revoked" : "updated",
      reason: `admin_${action}`,
    });
    await writeTask50Audit(db, {
      actorId: adminAccount.id,
      targetUserId: profile.user_id,
      targetType: "profile",
      targetId: profile.handle,
      action: `admin_${action}`,
      summary: { reason, report_id: reportId },
      requestId,
    });
    await emitModerationNotification(env, {
      userId: profile.user_id,
      sourceEvent: action === "takedown_profile" ? "public_profile_restricted" : "public_profile_restored",
      eventKey: `t78:${action}:${profile.user_id}:${now}`,
      title: action === "takedown_profile" ? "公开主页已被限制" : "公开主页限制已解除",
      body: action === "takedown_profile"
        ? `您的公开主页 @${profile.handle} 已被限制展示，原因：${reason}。如有异议可提交申诉。`
        : `您的公开主页 @${profile.handle} 限制已解除，处理说明：${reason}。`,
      actionRoute: "/profile",
      actionLabel: "前往公开主页管理",
    });
    if (reportRow?.reporter_user_id && reportRow.reporter_user_id !== profile.user_id) {
      await emitModerationNotification(env, {
        userId: reportRow.reporter_user_id,
        sourceEvent: "public_report_updated",
        eventKey: `t78:rep:${reportRow.id}:resolved:${now}`,
        title: "您的举报已处理",
        body: "感谢反馈，您提交的公开主页举报已完成人工审核并处置。",
        actionRoute: "/profile",
        actionLabel: "查看处理状态",
      });
    }
    return { ok: true, action, target_id: profile.handle, takedown_status: nextStatus };
  }

  if (action === "resolve_report" || action === "dismiss_report" || action === "reopen_report") {
    const rid = reportId || targetId;
    const reportRow = await firstRow(
      db,
      "SELECT id, target_user_id, target_type, target_id, reporter_user_id FROM task50_reports WHERE id = ?1",
      [rid],
    );
    if (!reportRow) {
      throw new Task50Error("report_not_found", "未找到举报记录", 404);
    }
    const nextStatus = action === "resolve_report" ? "resolved" : action === "dismiss_report" ? "dismissed" : "open";
    await runSql(
      db,
      action === "reopen_report"
        ? "UPDATE task50_reports SET status = 'open', resolution_note = ?2, resolved_by = ?3, resolved_at = '' WHERE id = ?1"
        : "UPDATE task50_reports SET status = ?2, resolution_note = ?3, resolved_by = ?4, resolved_at = ?5 WHERE id = ?1",
      action === "reopen_report"
        ? [rid, reason, adminAccount.id]
        : [rid, nextStatus, reason, adminAccount.id, now],
    );
    await writeTask50Audit(db, {
      actorId: adminAccount.id,
      targetUserId: reportRow.target_user_id || "",
      targetType: "report",
      targetId: rid,
      action: `admin_${action}`,
      summary: { reason, target_type: reportRow.target_type, target_id: reportRow.target_id },
      requestId,
    });
    if (reportRow.reporter_user_id && action !== "reopen_report") {
      await emitModerationNotification(env, {
        userId: reportRow.reporter_user_id,
        sourceEvent: "public_report_updated",
        eventKey: `t78:rep:${rid}:${nextStatus}:${now}`,
        title: "您的举报已处理",
        body: action === "dismiss_report"
          ? "感谢反馈，经核查暂未发现需处置违规，原内容保持公开。"
          : "感谢反馈，您提交的举报已完成人工处理。",
        actionRoute: "/profile",
        actionLabel: "查看处理状态",
      });
    }
    return { ok: true, action, report_id: rid, status: nextStatus };
  }

  if (action === "approve_appeal" || action === "reject_appeal") {
    if (!(await hasTask78Schema(db))) {
      throw new Task50Error("task78_schema_not_ready", "申诉数据表尚未迁移", 503);
    }
    const aid = appealId || targetId;
    const appeal = await firstRow(db, "SELECT * FROM task78_appeals WHERE id = ?1", [aid]);
    if (!appeal) throw new Task50Error("appeal_not_found", "未找到申诉记录", 404);
    if (appeal.status !== "open") {
      throw new Task50Error("appeal_already_reviewed", "该申诉已处理", 409);
    }
    const nextStatus = action === "approve_appeal" ? "approved" : "rejected";
    await runSql(
      db,
      "UPDATE task78_appeals SET status = ?2, reviewed_by = ?3, review_note = ?4, reviewed_at = ?5, updated_at = ?5 WHERE id = ?1",
      [aid, nextStatus, adminAccount.id, reason, now],
    );
    if (action === "approve_appeal") {
      if (appeal.target_type === "post") {
        await runSql(
          db,
          "UPDATE task50_posts SET moderation_status = 'active', moderation_reason = '', moderated_at = ?2, moderated_by = ?3, updated_at = ?2 WHERE id = ?1",
          [appeal.target_id, now, adminAccount.id],
        );
        const restored = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1", [appeal.target_id]);
        const ownerProfile = await firstRow(db, "SELECT handle FROM task50_profiles WHERE user_id = ?1", [appeal.user_id]);
        if (restored) {
          await recordPostRevision(db, restored, { eventType: "admin_restore", actorId: adminAccount.id, note: `appeal_approved:${reason}`, usePublished: true });
          await recordPublicIndexEvent(db, {
            targetType: "post", targetId: restored.id, handle: ownerProfile?.handle || "", slug: restored.slug,
            revision: Number(restored.revision || 0), action: restored.status === "published" && restored.visibility === "public" && restored.allow_search_index ? "indexed" : "updated",
            reason: "appeal_approved",
          });
        }
      } else {
        await runSql(
          db,
          "UPDATE task50_profiles SET takedown_status = 'none', takedown_reason = '', takedown_at = ?2, takedown_by = ?3, updated_at = ?2 WHERE user_id = ?1",
          [appeal.user_id, now, adminAccount.id],
        );
        await recordPublicIndexEvent(db, {
          targetType: "profile", targetId: appeal.user_id, handle: appeal.target_id,
          action: "updated", reason: "appeal_approved",
        });
      }
    }
    await writeTask50Audit(db, {
      actorId: adminAccount.id,
      targetUserId: appeal.user_id,
      targetType: appeal.target_type,
      targetId: appeal.target_id,
      action: `admin_${action}`,
      summary: { appeal_id: aid, reason },
      requestId,
    });
    await emitModerationNotification(env, {
      userId: appeal.user_id,
      sourceEvent: action === "approve_appeal" ? "public_appeal_approved" : "public_appeal_rejected",
      eventKey: `t78:appeal:${aid}:${nextStatus}`,
      title: action === "approve_appeal" ? "申诉已通过" : "申诉未通过",
      body: action === "approve_appeal"
        ? `您的申诉已通过复核，相关限制已解除。说明：${reason}`
        : `您的申诉已完成复核，暂维持原处理决定。说明：${reason}`,
      actionRoute: "/profile",
      actionLabel: "查看申诉结果",
    });
    return { ok: true, action, appeal_id: aid, status: nextStatus };
  }

  throw new Task50Error("moderation_action_invalid", "不支持的治理操作", 400);
}

export async function listMyPostRevisions(env, account, rawPostId) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const postId = cleanPlainText(rawPostId, 80);
  if (!POST_ID_RE.test(postId)) throw new Task50Error("blog_post_id_invalid", "文章标识无效", 400);
  const owned = await firstRow(db, "SELECT id FROM task50_posts WHERE id = ?1 AND user_id = ?2", [postId, account.id]);
  if (!owned) throw new Task50Error("blog_post_not_found", "未找到对应文章", 404);
  if (!(await hasTask78Schema(db))) return { post_id: postId, revisions: [] };
  const rows = await allRows(
    db,
    `SELECT id, post_id, revision, event_type, status, visibility, allow_search_index,
            title, summary, category, tags_json, moderation_status, actor_id, note, created_at
     FROM task78_post_revisions WHERE post_id = ?1 AND user_id = ?2
     ORDER BY revision DESC, created_at DESC LIMIT 50`,
    [postId, account.id],
  );
  return {
    post_id: postId,
    revisions: rows.map((r) => ({
      id: r.id,
      revision: Number(r.revision || 1),
      event_type: r.event_type,
      status: r.status,
      visibility: r.visibility,
      allow_search_index: Boolean(r.allow_search_index),
      title: r.title,
      summary: r.summary,
      category: r.category,
      tags: safeJsonArray(r.tags_json),
      moderation_status: r.moderation_status,
      actor_id: r.actor_id,
      note: r.note,
      created_at: r.created_at,
    })),
  };
}

export async function getMyPostStudyPreview(env, account, rawPostId) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const postId = cleanPlainText(rawPostId, 80);
  if (!POST_ID_RE.test(postId)) throw new Task50Error("blog_post_id_invalid", "文章标识无效", 400);
  const row = await firstRow(db, "SELECT * FROM task50_posts WHERE id = ?1 AND user_id = ?2", [postId, account.id]);
  if (!row) throw new Task50Error("blog_post_not_found", "未找到对应文章", 404);
  const attr = await getPostAttribution(db, postId, account.id);
  const extracted = normalizeStudyItemsForLearning(row);
  // Strictly read-only reuse helper for Task26: never writes duplicate task26_learning_events.
  return {
    post_id: row.id,
    title: row.draft_title || row.published_title,
    category: row.draft_category || row.published_category,
    source_attribution: attr,
    ...extracted,
  };
}

export async function searchPublicContent(env, query = {}) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const rawQ = cleanPlainText(query.q || "", 80);
  const normQ = normalizeSearchText(rawQ);
  const tokens = normQ ? normQ.split(" ").filter(Boolean).slice(0, 6) : [];
  const category = cleanPlainText(query.category || "", 60).toLowerCase();
  const tag = cleanPlainText(query.tag || "", 40).toLowerCase();
  const rawLimit = Number.parseInt(String(query.limit || "20"), 10);
  const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 40) : 20;

  // Strictly query ONLY publicly visible, indexable, active, unmoderated publications.
  const rows = await allRows(
    db,
    `SELECT p.*, pr.handle AS author_handle, pr.display_name AS author_display_name, pr.avatar_media_id AS author_avatar_media_id
     FROM task50_posts p
     JOIN task50_profiles pr ON pr.user_id = p.user_id
     WHERE pr.is_public = 1 AND pr.allow_search_index = 1 AND pr.takedown_status = 'none'
       AND p.status = 'published' AND p.visibility = 'public' AND p.allow_search_index = 1 AND p.moderation_status = 'active'
     ORDER BY p.published_at DESC LIMIT 200`,
  );

  const scored = [];
  for (const row of rows) {
    if (category && String(row.published_category || "").toLowerCase() !== category) continue;
    const tags = safeJsonArray(row.published_tags_json).map((t) => String(t).toLowerCase());
    if (tag && !tags.includes(tag)) continue;
    const hay = normalizeSearchText([
      row.published_title,
      row.published_summary,
      row.published_category,
      tags.join(" "),
      row.author_display_name,
      row.author_handle,
    ].join(" "));
    if (tokens.length > 0 && !tokens.every((tok) => hay.includes(tok))) continue;
    const titleNorm = normalizeSearchText(row.published_title || "");
    const score = tokens.reduce((acc, tok) => acc + (titleNorm.includes(tok) ? 10 : 3), 0);
    scored.push({
      ...publicPostSummaryDto(row, row.author_handle),
      author: {
        handle: String(row.author_handle || ""),
        display_name: String(row.author_display_name || row.author_handle || ""),
        avatar_url: mediaUrlForId(row.author_avatar_media_id),
      },
      score,
    });
  }
  scored.sort((a, b) => (b.score - a.score) || String(b.published_at).localeCompare(String(a.published_at)));
  return {
    q: rawQ,
    items: scored.slice(0, limit),
    total: scored.length,
    study_materials: publicStudyEnabled(env),
  };
}

export async function listMySubmittedReports(env, account) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const rows = await allRows(
    db,
    `SELECT r.id, r.target_type, r.target_id, r.reason, r.status, r.created_at, r.resolved_at,
            pr.handle AS target_handle,
            CASE WHEN r.target_type = 'post' AND pr.is_public = 1 AND po.status = 'published' AND po.visibility IN ('public','unlisted')
              THEN po.slug ELSE '' END AS target_slug
     FROM task50_reports r
     LEFT JOIN task50_profiles pr ON pr.user_id = r.target_user_id
     LEFT JOIN task50_posts po ON r.target_type = 'post' AND po.id = r.target_id
     WHERE r.reporter_user_id = ?1
     ORDER BY r.created_at DESC LIMIT 50`,
    [account.id],
  );
  // Strictly isolated to the signed-in reporter; never expose internal admin notes or reporter IP hashes.
  return {
    reports: rows.map((r) => ({
      report_id: r.id,
      target_type: r.target_type,
      target_handle: r.target_handle || "",
      target_slug: r.target_slug || "",
      reason: r.reason,
      status: r.status,
      review_outcome: r.status === "open" ? "under_review" : (r.status === "dismissed" ? "no_violation_or_closed" : "action_taken_or_resolved"),
      created_at: r.created_at,
      resolved_at: r.resolved_at || "",
    })),
  };
}

export async function submitMyAppeal(env, account, input = {}, requestId = "") {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  if (!(await hasTask78Schema(db))) {
    throw new Task50Error("task78_schema_not_ready", "申诉数据表尚未迁移", 503);
  }
  const targetType = input.target_type === "profile" ? "profile" : input.target_type === "post" ? "post" : "";
  if (!targetType) throw new Task50Error("appeal_target_invalid", "申诉目标类型无效", 400);
  const reason = cleanPlainText(input.reason || "", 600);
  const correctionNote = cleanPlainText(input.correction_note || "", 600);
  if (!reason) throw new Task50Error("appeal_reason_required", "请填写申诉或纠错说明", 400);
  const reportId = cleanPlainText(input.report_id || "", 80);

  let targetId = "";
  if (targetType === "post") {
    const postId = cleanPlainText(input.target_id || "", 80);
    const post = await firstRow(db, "SELECT id, moderation_status FROM task50_posts WHERE id = ?1 AND user_id = ?2", [postId, account.id]);
    if (!post) throw new Task50Error("blog_post_not_found", "未找到对应文章或无权申诉", 404);
    if (post.moderation_status !== "takedown") {
      throw new Task50Error("appeal_not_required", "仅被限制或下架的内容可提交申诉", 409);
    }
    targetId = post.id;
  } else {
    const profile = await firstRow(db, "SELECT handle, takedown_status FROM task50_profiles WHERE user_id = ?1", [account.id]);
    if (!profile) throw new Task50Error("public_profile_not_found", "未找到公开主页", 404);
    if (profile.takedown_status !== "restricted") {
      throw new Task50Error("appeal_not_required", "仅被限制的公开主页可提交申诉", 409);
    }
    targetId = profile.handle;
  }

  const dupOpen = await firstRow(
    db,
    "SELECT id FROM task78_appeals WHERE user_id = ?1 AND target_type = ?2 AND target_id = ?3 AND status = 'open'",
    [account.id, targetType, targetId],
  );
  if (dupOpen) {
    throw new Task50Error("appeal_already_open", "该内容已有待审核申诉，请勿重复提交", 409);
  }

  const appealId = `apl_${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`;
  const now = nowIso();
  await runSql(
    db,
    `INSERT INTO task78_appeals (
      id, user_id, target_type, target_id, report_id, reason, correction_note, status, created_at, updated_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'open', ?8, ?8)`,
    [appealId, account.id, targetType, targetId, reportId, reason, correctionNote, now],
  );
  await writeTask50Audit(db, {
    actorId: account.id,
    targetUserId: account.id,
    targetType,
    targetId,
    action: "author_appeal_submitted",
    summary: { appeal_id: appealId, report_id: reportId },
    requestId,
  });
  return {
    appeal: {
      id: appealId,
      target_type: targetType,
      target_id: targetId,
      report_id: reportId,
      reason,
      correction_note: correctionNote,
      status: "open",
      created_at: now,
    },
  };
}

export async function listMyAppeals(env, account, query = {}) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  if (!(await hasTask78Schema(db))) return { appeals: [] };
  const statusFilter = String(query.status || "").trim().toLowerCase();
  const hasStatus = ALLOWED_APPEAL_STATUSES.includes(statusFilter);
  const rows = await allRows(
    db,
    hasStatus
      ? "SELECT * FROM task78_appeals WHERE user_id = ?1 AND status = ?2 ORDER BY created_at DESC LIMIT 50"
      : "SELECT * FROM task78_appeals WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 50",
    hasStatus ? [account.id, statusFilter] : [account.id],
  );
  return {
    appeals: rows.map((a) => ({
      id: a.id,
      target_type: a.target_type,
      target_id: a.target_id,
      report_id: a.report_id,
      reason: a.reason,
      correction_note: a.correction_note,
      status: a.status,
      review_note: a.review_note,
      reviewed_at: a.reviewed_at,
      created_at: a.created_at,
      updated_at: a.updated_at,
    })),
  };
}

export async function exportUserPublicProfileData(db, userId) {
  if (!(await hasTask50Schema(db))) return null;
  const profile = await firstRow(db, "SELECT * FROM task50_profiles WHERE user_id = ?1", [userId]);
  const posts = await allRows(db, "SELECT * FROM task50_posts WHERE user_id = ?1 ORDER BY created_at DESC", [userId]);
  const media = await allRows(
    db,
    "SELECT id, post_id, purpose, file_name, mime_type, byte_size, width, height, alt_text, status, created_at FROM task50_media WHERE user_id = ?1 AND status != 'deleted'",
    [userId],
  );
  return {
    profile: profile ? ownerProfileDto(profile, handleChangeEligibility(profile)) : null,
    posts: posts.map((row) => ownerPostDto(row, profile?.handle || "")),
    media,
  };
}

export async function eraseUserTask50Data(db, storage, userId, now = nowIso()) {
  const mediaRows = await allRows(
    db,
    "SELECT id, r2_key FROM task50_media WHERE user_id = ?1 AND status != 'deleted'",
    [userId],
  ).catch(() => []);
  let r2Deleted = 0;
  for (const row of mediaRows) {
    if (storage && row.r2_key) {
      try {
        await storage.delete(row.r2_key);
        r2Deleted += 1;
      } catch (_) {}
    }
  }
  await recordPublicIndexEvent(db, {
    targetType: "profile", targetId: userId, action: "revoked", reason: "account_erased",
  });
  await runSql(db, "DELETE FROM task78_appeals WHERE user_id = ?1", [userId]).catch(() => {});
  await runSql(db, "DELETE FROM task78_post_attributions WHERE user_id = ?1", [userId]).catch(() => {});
  await runSql(db, "DELETE FROM task78_post_revisions WHERE user_id = ?1", [userId]).catch(() => {});
  await runSql(db, "DELETE FROM task50_handle_redirects WHERE user_id = ?1", [userId]).catch(() => {});
  await runSql(db, "DELETE FROM task50_media WHERE user_id = ?1", [userId]).catch(() => {});
  await runSql(db, "DELETE FROM task50_posts WHERE user_id = ?1", [userId]).catch(() => {});
  await runSql(db, "DELETE FROM task50_profiles WHERE user_id = ?1", [userId]).catch(() => {});
  await runSql(
    db,
    "DELETE FROM task33_idempotency_records WHERE scope IN ('task50_post_create', 'task50_post_publish') AND owner_key = ?1",
    [userId],
  ).catch(() => {});
  return { media_r2_deleted: r2Deleted, erased_at: now };
}
