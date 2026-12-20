// Only invoked after a report against an accessible Task50 publication,
// or for owner-triggered history/attribution/learning-reuse records.
// Never scans private knowledge bases, drafts, chats, or private files.
// Never invokes paid AI services.
import { sha256Hex } from "./cloudflare-foundation.mjs";
import { emitSystemNotification } from "./task34-notifications.mjs";
import { studyPairs } from "../../js/profile/markdown.js";
import { Task50Error } from "./task50-profile-model.mjs";

export const TASK78_SCHEMA_VERSION = "1";
export const TASK78_SCREEN_VERSION = "task78.v1";

export const publicStudyEnabled = (env) => env?.TASK78_PUBLIC_STUDY === "1";
export const studyKind = (category) => ["aeris-word-list", "aeris-study-note"].includes(category);

const MALICIOUS_LINK_RE = /(?:javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|file\s*:\/\/)/iu;
const CONTACT_OR_SCAM_RE = /(?:https?:\/\/|www\.|[\w.-]@[\w.-]{1,253}\.[a-z]{2,63}|(?:\d[\s-]?){9}|(?:私聊|加群|扫码|联系|DM me|連絡|登録).{0,32}(?:返利|转账|付款|发钱|送金|稼げ|crypto|payment)|(?:send|transfer|wire)\s+(?:cash|money|crypto)|(?:密码|验证码|password|暗証番号).{0,16}(?:发送|教えて|share|submit))/iu;
const REPEAT_SPAM_RE = /(.{8,80})\1{3}/u;
const BIDI_OVERRIDE_RE = /[\u202a-\u202e\u2066-\u2069]/u;

export function screenPublicationDetail({ text, media, reason, details }) {
  // Rights claims, threats and allegations needing verification are always for humans.
  if (!["spam", "other"].includes(reason)) {
    return { verdict: "claim", rule: `reason_${String(reason || "other")}`, version: TASK78_SCREEN_VERSION };
  }
  if (details) {
    return { verdict: "evidence", rule: "reporter_supplied_details", version: TASK78_SCREEN_VERSION };
  }
  if (media) {
    return { verdict: "media", rule: "contains_media_for_human_review", version: TASK78_SCREEN_VERSION };
  }
  const plain = String(text ?? "").normalize("NFKC").replace(/[\u200b-\u200f\ufeff]/gu, "").trim();
  if (!plain) {
    return { verdict: "uncertain", rule: "empty_after_normalize", version: TASK78_SCREEN_VERSION };
  }
  if (BIDI_OVERRIDE_RE.test(plain)) {
    return { verdict: "uncertain", rule: "bidi_override_chars", version: TASK78_SCREEN_VERSION };
  }
  if (MALICIOUS_LINK_RE.test(plain)) {
    return { verdict: "malicious_link", rule: "unsafe_uri_scheme", version: TASK78_SCREEN_VERSION };
  }
  // Flag conduct and combinations, never an isolated political, vulgar, or anatomical term.
  if (CONTACT_OR_SCAM_RE.test(plain)) {
    return { verdict: "contact", rule: "scam_or_contact_pattern", version: TASK78_SCREEN_VERSION };
  }
  if (REPEAT_SPAM_RE.test(plain)) {
    return { verdict: "repeat", rule: "repeated_text_block", version: TASK78_SCREEN_VERSION };
  }
  return { verdict: "clear", rule: "no_anomaly", version: TASK78_SCREEN_VERSION };
}

export function screenPublication(input) {
  return screenPublicationDetail(input).verdict;
}

export async function hasTask78Schema(db) {
  if (!db?.prepare) return false;
  try {
    const row = await db.prepare("SELECT value FROM task78_metadata WHERE key = 'schema_version'").first();
    return String(row?.value || "") === TASK78_SCHEMA_VERSION;
  } catch (_) {
    return false;
  }
}

export async function computePublishedVersionToken(post) {
  if (!post) return "";
  const canonical = JSON.stringify({
    updated_at: String(post.published_updated_at || post.updated_at || ""),
    title: String(post.published_title || post.title || ""),
    summary: String(post.published_summary || post.summary || ""),
    content_md: String(post.published_content_md || post.content_md || ""),
    category: String(post.published_category || post.category || ""),
    tags: String(post.published_tags_json || JSON.stringify(post.tags || [])),
    cover: String(post.published_cover_media_id || post.cover_url || ""),
  });
  const digest = await sha256Hex(canonical);
  return `v1_${digest.slice(0, 20)}`;
}

export async function recordScreening(db, {
  id, type, target, owner, profile, post, reason, details, reporter, ipHash, now, requestId,
}) {
  const task78Ready = await hasTask78Schema(db);
  const bucketHash = await sha256Hex(`t78bkt:${type}:${target}:${reporter ? `u:${reporter}` : `ip:${ipHash || "anon"}`}`);

  // A shared IP is not proof of report ownership. Only a signed-in reporter
  // may receive an earlier receipt, and only for the same empty-detail report.
  if (reporter && !details) {
    const windowStart = new Date(Date.parse(now) - 10 * 60 * 1000).toISOString();
    const dup = await db.prepare(
      `SELECT id, status, created_at FROM task50_reports
       WHERE target_type=?1 AND target_id=?2 AND reason=?3 AND reporter_user_id=?4
         AND details='' AND created_at>=?5 ORDER BY created_at DESC LIMIT 1`,
    ).bind(type, target, reason, reporter, windowStart).first();
    if (dup) {
      return {
        report_id: dup.id,
        status: dup.status,
        created_at: dup.created_at,
        review: dup.status === "dismissed" ? "closed" : "manual",
        duplicate: true,
      };
    }
  }

  // Malicious report flood throttling (never leaks prior report IDs or status).
  if (reporter) {
    const hourAgo = new Date(Date.parse(now) - 60 * 60 * 1000).toISOString();
    const recentUserCount = await db.prepare(
      `SELECT COUNT(*) AS cnt FROM task50_reports
       WHERE target_type=?1 AND target_id=?2 AND reporter_user_id=?3 AND created_at>=?4`,
    ).bind(type, target, reporter, hourAgo).first();
    if (Number(recentUserCount?.cnt || 0) >= 5) {
      throw new Task50Error("report_flood_limited", "对该内容的举报提交过于频繁，请稍后再试", 429, { retryable: true });
    }
  } else if (ipHash) {
    const tenMinAgo = new Date(Date.parse(now) - 10 * 60 * 1000).toISOString();
    const recentIpCount = await db.prepare(
      `SELECT COUNT(*) AS cnt FROM task50_reports
       WHERE target_type=?1 AND target_id=?2 AND reporter_user_id='' AND reporter_ip_hash=?3 AND created_at>=?4`,
    ).bind(type, target, ipHash, tenMinAgo).first();
    if (Number(recentIpCount?.cnt || 0) >= 5) {
      throw new Task50Error("report_flood_limited", "提交过于频繁，请稍后再试", 429, { retryable: true });
    }
  }

  const text = post
    ? [post.published_title, post.published_summary, post.published_content_md, post.published_category, post.published_tags_json]
    : [profile.handle, profile.display_name, profile.bio, profile.website_url, JSON.stringify(profile.social_links)];
  const media = post
    ? post.published_cover_media_id || /!\[/.test(post.published_content_md || "")
    : profile.avatar_url || profile.cover_url;
  const screening = screenPublicationDetail({ text: text.join("\n"), media, reason, details });
  const verdict = screening.verdict;
  const closed = verdict === "clear";
  const status = closed ? "dismissed" : "open";
  const targetRevision = post ? Number(post.revision || 0) : Number(profile.revision || 0);
  const targetUpdatedAt = post ? String(post.published_updated_at || post.updated_at || "") : String(profile.updated_at || "");
  const contentSha256 = await sha256Hex(text.join("\n"));

  const statement = db.prepare(
    `INSERT INTO task50_reports
      (id,target_type,target_id,target_user_id,reason,details,reporter_user_id,reporter_ip_hash,status,
       created_at,resolution_note,resolved_by,resolved_at)
     SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13
     WHERE EXISTS (SELECT 1 FROM task50_profiles WHERE user_id=?4 AND handle=?14 AND updated_at=?15
       AND is_public=1 AND takedown_status='none')
       AND (?2='profile' OR EXISTS (SELECT 1 FROM task50_posts WHERE id=?3 AND user_id=?4
         AND revision=?16 AND slug=?17 AND status='published' AND moderation_status='active'
         AND visibility IN ('public','unlisted')))`,
  ).bind(
    id, type, target, owner, reason, details, reporter, ipHash, status, now,
    closed ? "task78.clear" : "", closed ? TASK78_SCREEN_VERSION : "", closed ? now : "",
    profile.handle, profile.updated_at, post?.revision ?? 0, post?.slug ?? "",
  );
  const audit = (actor, action, summary) => db.prepare(
    `INSERT INTO task50_audit_logs
     (id,actor_id,target_user_id,target_type,target_id,action,summary_json,request_id,created_at)
     SELECT ?1,?2,target_user_id,target_type,target_id,?3,?4,?5,created_at FROM task50_reports WHERE id=?6`,
  ).bind("t50aud_" + crypto.randomUUID(), actor, action, JSON.stringify({ report_id: id, ...summary }), requestId, id);

  const stmts = [
    statement,
    audit(reporter || "guest", "public_content_reported", { reason, target_revision: targetRevision }),
    audit(TASK78_SCREEN_VERSION, closed ? "screen_dismiss_report" : "screen_refer_report", {
      verdict,
      rule: screening.rule,
      target_revision: targetRevision,
      target_updated_at: targetUpdatedAt,
    }),
  ];

  if (task78Ready) {
    stmts.push(
      db.prepare(
        `INSERT INTO task78_report_meta (
          report_id, target_type, target_id, target_revision, target_updated_at,
          target_content_sha256, screen_verdict, screen_rule, screen_version,
          reporter_bucket_hash, is_duplicate, created_at
        ) SELECT id, target_type, target_id, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 0, created_at
          FROM task50_reports WHERE id = ?1`,
      ).bind(id, targetRevision, targetUpdatedAt, contentSha256, verdict, screening.rule, TASK78_SCREEN_VERSION, bucketHash),
    );
  }

  const [row] = await db.batch(stmts);
  if (row.meta.changes !== 1) throw new Task50Error("report_target_not_found", "Publication changed.", 409);
  return {
    report_id: id,
    status,
    created_at: now,
    review: closed ? "closed" : "manual",
    target_updated_at: targetUpdatedAt,
  };
}

export async function recordPostRevision(db, postRow, { eventType, actorId = "", note = "", usePublished = false } = {}) {
  if (!postRow || !(await hasTask78Schema(db))) return;
  const pub = Boolean(usePublished && postRow.published_title);
  try {
    await db.prepare(
      `INSERT INTO task78_post_revisions (
        id, post_id, user_id, revision, event_type, status, visibility, allow_search_index,
        title, summary, content_md, cover_media_id, category, tags_json,
        moderation_status, actor_id, note, created_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18)`,
    ).bind(
      `rev_${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`,
      String(postRow.id || ""),
      String(postRow.user_id || ""),
      Number(postRow.revision || 1),
      String(eventType || "update"),
      String(postRow.status || "draft"),
      String(postRow.visibility || "private"),
      Number(postRow.allow_search_index ? 1 : 0),
      String(pub ? postRow.published_title : postRow.draft_title || ""),
      String(pub ? postRow.published_summary : postRow.draft_summary || ""),
      String(pub ? postRow.published_content_md : postRow.draft_content_md || ""),
      String(pub ? postRow.published_cover_media_id : postRow.draft_cover_media_id || ""),
      String(pub ? postRow.published_category : postRow.draft_category || ""),
      String(pub ? postRow.published_tags_json : postRow.draft_tags_json || "[]"),
      String(postRow.moderation_status || "active"),
      String(actorId || postRow.user_id || ""),
      String(note || "").slice(0, 300),
      String(postRow.updated_at || new Date().toISOString().replace(/\.\d{3}Z$/, "Z")),
    ).run();
  } catch (_) {
    // Non-blocking history recording if optional table is unavailable mid-rollout.
  }
}

export async function recordPostAttribution(db, {
  postId, userId, source, mediaMode = "stripped", copiedMedia = [], copiedAt,
}) {
  if (!postId || !userId || !source || !(await hasTask78Schema(db))) return;
  await db.prepare(
    `INSERT INTO task78_post_attributions (
      post_id, user_id, source_post_id, source_handle, source_slug, source_title,
      source_version_token, source_updated_at, media_mode, copied_media_json, copied_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
    ON CONFLICT(post_id) DO NOTHING`,
  ).bind(
    String(postId),
    String(userId),
    String(source.id || ""),
    String(source.handle || ""),
    String(source.slug || ""),
    String(source.title || ""),
    String(source.version_token || ""),
    String(source.updated_at || ""),
    mediaMode === "copied" ? "copied" : "stripped",
    JSON.stringify(Array.isArray(copiedMedia) ? copiedMedia : []),
    String(copiedAt || new Date().toISOString().replace(/\.\d{3}Z$/, "Z")),
  ).run();
}

export function formatAttributionRow(row) {
  if (!row) return null;
  let copiedMedia = [];
  try {
    const parsed = JSON.parse(String(row.copied_media_json || "[]"));
    if (Array.isArray(parsed)) copiedMedia = parsed;
  } catch (_) {
    copiedMedia = [];
  }
  return {
    handle: String(row.source_handle || ""),
    slug: String(row.source_slug || ""),
    post_id: String(row.source_post_id || ""),
    title: String(row.source_title || ""),
    version_token: String(row.source_version_token || ""),
    updated_at: String(row.source_updated_at || ""),
    media_mode: String(row.media_mode || "stripped"),
    copied_media: copiedMedia,
    copied_at: String(row.copied_at || ""),
  };
}

export async function getPostAttribution(db, postId, userId) {
  if (!postId || !userId || !(await hasTask78Schema(db))) return null;
  const row = await db.prepare(
    `SELECT * FROM task78_post_attributions WHERE post_id = ?1 AND user_id = ?2`,
  ).bind(postId, userId).first();
  return formatAttributionRow(row);
}

export async function getPostAttributionsMap(db, userId, postIds = []) {
  const map = new Map();
  if (!userId || !postIds.length || !(await hasTask78Schema(db))) return map;
  const rows = (await db.prepare(
    `SELECT * FROM task78_post_attributions WHERE user_id = ?1`,
  ).bind(userId).all())?.results || [];
  const wanted = new Set(postIds);
  for (const row of rows) {
    if (wanted.has(row.post_id)) {
      map.set(row.post_id, formatAttributionRow(row));
    }
  }
  return map;
}

export async function recordPublicIndexEvent(db, {
  targetType, targetId, handle = "", slug = "", revision = 0, action, reason = "",
}) {
  if (!targetType || !targetId || !(await hasTask78Schema(db))) return;
  try {
    await db.prepare(
      `INSERT INTO task78_public_index_events (
        id, target_type, target_id, handle, slug, revision, action, reason, created_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
    ).bind(
      `idx_${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`,
      targetType === "profile" ? "profile" : "post",
      String(targetId),
      String(handle || ""),
      String(slug || ""),
      Number(revision || 0),
      ["indexed", "updated", "revoked"].includes(action) ? action : "updated",
      String(reason || "").slice(0, 160),
      new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
    ).run();
  } catch (_) {
    // Non-blocking audit/index trace.
  }
}

export async function emitModerationNotification(env, {
  userId, sourceEvent, eventKey, title, body, actionRoute = "/profile", actionLabel = "查看详情",
}) {
  if (!env?.WYJ_DB || !userId || !title || !body) return { ok: false, delivered: false };
  try {
    return await emitSystemNotification(env, {
      userId,
      sourceEvent: sourceEvent || "public_content_moderation",
      eventKey,
      title,
      body,
      messageType: "system",
      category: "system",
      priority: "high",
      actionRoute,
      actionLabel,
      mandatory: true,
    });
  } catch (_) {
    return { ok: false, delivered: false };
  }
}

export function normalizeStudyItemsForLearning(postRow) {
  const category = String(postRow?.draft_category || postRow?.published_category || "");
  const content = String(postRow?.draft_content_md || postRow?.published_content_md || "");
  if (category === "aeris-word-list") {
    const pairs = studyPairs(content);
    if (Array.isArray(pairs)) {
      return {
        format: "word_list",
        count: pairs.length,
        items: pairs.slice(0, 1000).map(([term, meaning], index) => ({
          index,
          term: String(term || ""),
          meaning: String(meaning || ""),
          source_post_id: String(postRow.id || ""),
        })),
      };
    }
  }
  return {
    format: "markdown_note",
    count: content.trim() ? 1 : 0,
    items: [],
  };
}
