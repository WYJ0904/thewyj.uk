import { publicStudyEnabled, recordScreening, studyKind } from "./task78-public.mjs";
import { fundStorageGrowth, protectedStorage } from "./task72-renewals.mjs";
import { sharedSummary, sharedBase, reserveMedia } from "./task71-storage.mjs";
import { computeWordMetrics, extractMarkdownPlainSummary } from "../../js/profile/markdown.js";
import { sha256Hex } from "./cloudflare-foundation.mjs";
import { resolveAccountQuotaTier } from "./task48-knowledge-service.mjs";
import { recordMeteredUsage } from "./task32-service.mjs";
import { executeIdempotent } from "./task33-idempotency.mjs";
import { firstRow, allRows, runSql } from "./d1-statements.mjs";
import {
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

  return {
    posts: filtered.map((row) => ownerPostDto(row, handle)),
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
  return { post: ownerPostDto(row, profile?.handle || "") };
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

export async function createMyPost(env, account, input = {}, { idempotencyKey = "", requestId = "" } = {}) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);

  let studySource;
  if (input.copy_public) {
    if (!publicStudyEnabled(env)) throw new Task50Error("public_post_not_found","Unavailable",404);
    const {handle,slug} = input.copy_public;
    const {post} = await getPublicPostBundle(env,handle,slug);
    // Never transfer media ownership, drafts, an unlisted URL or search preferences.
    if (post?.visibility !== "public" || !studyKind(post.category)) {
      throw new Task50Error("public_post_not_found","Unavailable",404);
    }
    if (Object.hasOwn(input.copy_public,"updated_at") && input.copy_public.updated_at !== post.updated_at) {
      throw new Task50Error("study_source_changed","Publication changed",409);
    }
    studySource = { id:post.id, updated_at:post.updated_at, slug:post.slug, handle:normalizeHandle(handle), title:post.title };
    // Never transfer media ownership, drafts, an unlisted URL or search preferences.
    const content = post.content_md
      .replace(/!\[([^\]\n]*)\]\([^\n)]*\)/gu,"$1")
      .replace(/\[([^\]\n]*)\]\([^)\n]*\/api\/public-media\/[^)\n]*\)/gu,"$1")
      .replace(/\/api\/public-media\/[A-Za-z0-9_-]{8,96}/gu,"");
    input = { title:post.title, category:post.category, content_md:content,
      visibility:"private",allow_search_index:false };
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
    const contentMd = cleanMultilineText(input.content_md || "", 120_000);
    const summary = input.summary !== undefined && String(input.summary).trim()
      ? cleanPlainText(input.summary, 320)
      : extractMarkdownPlainSummary(contentMd, 200);
    const category = cleanPlainText(input.category || "", 60);
    const tags = validateTags(input.tags);
    const coverMediaId = input.cover_media_id ? await assertMediaOwnedByUser(db, account.id, input.cover_media_id) : "";
    await assertReferencedMediaOwned(db, account.id, contentMd, coverMediaId);

    const visibility = ALLOWED_VISIBILITIES.includes(String(input.visibility || "public"))
      ? String(input.visibility || "public")
      : "public";
    const allowSearchIndex = input.allow_search_index !== undefined ? Boolean(input.allow_search_index) : true;
    const isPinned = Boolean(input.is_pinned);
    const slug = await resolveUniquePostSlug(db, account.id, input.slug || "", title);
    const metrics = computeWordMetrics(contentMd);
    const postId = `post_${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`;
    const now = nowIso();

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
    const inserted = await runSql(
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
        ...(studySource ? [studySource.id,studySource.updated_at,studySource.slug,studySource.handle] : []),
      ],
    );
    if (studySource && inserted.meta.changes !== 1) {
      throw new Task50Error("public_post_not_found","Unavailable",404);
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
    const sourceAttribution = studySource
      ? { handle: studySource.handle, slug: studySource.slug, post_id: studySource.id, title: studySource.title, copied_at: now }
      : null;
    await writeTask50Audit(db, {
      actorId: account.id,
      targetUserId: account.id,
      targetType: "post",
      targetId: postId,
      action: studySource ? "post_copied_from_public" : "post_draft_created",
      summary: { slug, visibility, ...(sourceAttribution ? { source_attribution: sourceAttribution } : {}) },
      requestId,
    });
    return { post: ownerPostDto(created, profile?.handle || ""), ...(sourceAttribution ? { source_attribution: sourceAttribution } : {}) };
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
        visibility: input.visibility || "public",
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
  return { post: ownerPostDto(updated, profile?.handle || "") };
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
    return { post: ownerPostDto(updated, profile.handle) };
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
  return { post: ownerPostDto(updated, profile?.handle || "") };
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
    const mediaRows = await allRows(
      db,
      "SELECT id, r2_key FROM task50_media WHERE user_id = ?1 AND post_id = ?2 AND status != 'deleted'",
      [account.id, postId],
    );
    for (const m of mediaRows) {
      if (env.WYJ_STORAGE && m.r2_key) {
        await env.WYJ_STORAGE.delete(m.r2_key).catch(() => {});
      }
    }
    await runSql(
      db,
      "UPDATE task50_media SET status = 'deleted', deleted_at = ?3, updated_at = ?3 WHERE user_id = ?1 AND post_id = ?2",
      [account.id, postId, now],
    );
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
  return { deleted: true, permanent: false, post: ownerPostDto(updated, profile?.handle || "") };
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
  return { post: ownerPostDto(updated, profile?.handle || "") };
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
  if (env.WYJ_STORAGE && row.r2_key) {
    await env.WYJ_STORAGE.delete(row.r2_key).catch(() => {});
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
      ? "public, max-age=120, must-revalidate, no-transform"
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

  return {
    redirected: false,
    profile: publicProfileDto(profile),
    study_materials: publicStudyEnabled(env),
    post: publicPostDetailDto(post, profile.handle),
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

export async function listPublicReportsAdmin(env) {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  // Strictly expose ONLY public profile handles/titles and report metadata — never private drafts or private files.
  const reports = await allRows(
    db,
    `SELECT r.id, r.target_type, r.target_id, r.target_user_id, r.reason, r.details, r.status,
            r.resolution_note, r.resolved_by, r.resolved_at, r.created_at,
            pr.handle AS profile_handle, pr.is_public AS profile_is_public, pr.takedown_status AS profile_takedown_status,
            CASE WHEN pr.is_public=1 AND po.status='published' AND po.visibility IN ('public','unlisted')
              THEN po.slug ELSE '' END AS post_slug,
            CASE WHEN pr.is_public=1 AND po.status='published' AND po.visibility IN ('public','unlisted')
              THEN po.published_title ELSE '' END AS post_title, po.status AS post_status,
            po.visibility AS post_visibility, po.moderation_status AS post_moderation_status
     FROM task50_reports r
     LEFT JOIN task50_profiles pr ON pr.user_id = r.target_user_id
     LEFT JOIN task50_posts po ON r.target_type = 'post' AND po.id = r.target_id
     ORDER BY (r.status = 'open') DESC, r.created_at DESC LIMIT 100`,
  );
  const audits = await allRows(
    db,
    `SELECT id, actor_id, target_user_id, target_type, target_id, action, summary_json, created_at
     FROM task50_audit_logs
     WHERE action IN ('screen_dismiss_report', 'screen_refer_report', 'admin_takedown_post', 'admin_restore_post', 'admin_takedown_profile', 'admin_restore_profile', 'admin_resolve_report', 'admin_dismiss_report', 'admin_reopen_report')
     ORDER BY created_at DESC LIMIT 60`,
  );
  return { reports, audits, study_materials: publicStudyEnabled(env) };
}

export async function moderatePublicContentAdmin(env, adminAccount, input = {}, requestId = "") {
  const db = env.WYJ_DB;
  await ensureTask50Schema(db);
  const action = String(input.action || "").trim();
  const reason = cleanPlainText(input.reason || "", 300);
  const targetId = cleanPlainText(input.target_id || "", 80);
  const reportId = cleanPlainText(input.report_id || "", 80);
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
            AND status='published' AND visibility IN ('public','unlisted'))))`, [reportId,type,targetId]);
    if (!found) throw new Task50Error("report_target_not_found","Unavailable",404);
  }
  if (action === "takedown_post" || action === "restore_post") {
    const post = await firstRow(db, "SELECT id, user_id, slug FROM task50_posts WHERE id = ?1", [targetId]);
    if (!post) throw new Task50Error("blog_post_not_found", "未找到目标文章", 404);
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
    if (reportId) {
      await runSql(
        db,
        "UPDATE task50_reports SET status = 'resolved', resolution_note = ?2, resolved_by = ?3, resolved_at = ?4 WHERE id = ?1",
        [reportId, reason, adminAccount.id, now],
      );
    }
    await writeTask50Audit(db, {
      actorId: adminAccount.id,
      targetUserId: post.user_id,
      targetType: "post",
      targetId: post.id,
      action: `admin_${action}`,
      summary: { reason, report_id: reportId, slug: post.slug },
      requestId,
    });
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
    if (reportId) {
      await runSql(
        db,
        "UPDATE task50_reports SET status = 'resolved', resolution_note = ?2, resolved_by = ?3, resolved_at = ?4 WHERE id = ?1",
        [reportId, reason, adminAccount.id, now],
      );
    }
    await writeTask50Audit(db, {
      actorId: adminAccount.id,
      targetUserId: profile.user_id,
      targetType: "profile",
      targetId: profile.handle,
      action: `admin_${action}`,
      summary: { reason, report_id: reportId },
      requestId,
    });
    return { ok: true, action, target_id: profile.handle, takedown_status: nextStatus };
  }

  if (action === "resolve_report" || action === "dismiss_report" || action === "reopen_report") {
    const nextStatus = action === "resolve_report" ? "resolved" : action === "dismiss_report" ? "dismissed" : "open";
    const res = await runSql(
      db,
      action === "reopen_report"
        ? "UPDATE task50_reports SET status = 'open', resolution_note = ?2, resolved_by = ?3, resolved_at = '' WHERE id = ?1"
        : "UPDATE task50_reports SET status = ?2, resolution_note = ?3, resolved_by = ?4, resolved_at = ?5 WHERE id = ?1",
      action === "reopen_report"
        ? [reportId || targetId, reason, adminAccount.id]
        : [reportId || targetId, nextStatus, reason, adminAccount.id, now],
    );
    if (!Number(res?.meta?.changes ?? res?.changes ?? 0)) {
      throw new Task50Error("report_not_found", "未找到举报记录", 404);
    }
    await writeTask50Audit(db, {
      actorId: adminAccount.id,
      targetUserId: "",
      targetType: "report",
      targetId: reportId || targetId,
      action: `admin_${action}`,
      summary: { reason },
      requestId,
    });
    return { ok: true, action, report_id: reportId || targetId, status: nextStatus };
  }

  throw new Task50Error("moderation_action_invalid", "不支持的治理操作", 400);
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
