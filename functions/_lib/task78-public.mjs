// Only invoked after a report against an accessible Task50 publication.
import { Task50Error } from "./task50-profile-model.mjs";

export const publicStudyEnabled = env => env.TASK78_PUBLIC_STUDY === "1";
export const studyKind = category => ["aeris-word-list","aeris-study-note"].includes(category);

export function screenPublication({ text, media, reason, details }) {
  // Rights claims, threats and allegations needing verification are always for humans.
  if (!["spam", "other"].includes(reason)) return "claim";
  if (details) return "evidence";
  if (media) return "media";
  const plain = text.normalize("NFKC").replace(/[\u200b-\u200f\ufeff]/gu, "").trim();
  if (!plain || /[\u202a-\u202e\u2066-\u2069]/u.test(plain)) return "uncertain";
  // Flag conduct and combinations, never an isolated political or anatomical term.
  if (/(?:https?:\/\/|www\.|[\w.-]@[\w.-]{1,253}\.[a-z]{2,63}|(?:\d[\s-]?){9}|(?:私聊|加群|扫码|联系|DM me|連絡|登録).{0,32}(?:返利|转账|付款|发钱|送金|稼げ|crypto|payment)|(?:send|transfer|wire)\s+(?:cash|money|crypto)|(?:密码|验证码|password|暗証番号).{0,16}(?:发送|教えて|share|submit))/iu.test(plain)) return "contact";
  if (/(.{8,80})\1{3}/u.test(plain)) return "repeat";
  return "clear";
}

export async function recordScreening(db, {
  id, type, target, owner, profile, post, reason, details, reporter, ipHash, now, requestId
}) {
  // Suppress identical duplicate reports from the same actor/IP within 10 minutes
  // unless new supplementary evidence/details are provided.
  if (!details) {
    const windowStart = new Date(Date.parse(now) - 10 * 60 * 1000).toISOString();
    const dup = reporter
      ? await db.prepare(
          `SELECT id, status, created_at FROM task50_reports
           WHERE target_type=?1 AND target_id=?2 AND reason=?3 AND reporter_user_id=?4
             AND created_at>=?5 ORDER BY created_at DESC LIMIT 1`,
        ).bind(type, target, reason, reporter, windowStart).first()
      : ipHash
        ? await db.prepare(
            `SELECT id, status, created_at FROM task50_reports
             WHERE target_type=?1 AND target_id=?2 AND reason=?3 AND reporter_user_id=''
               AND reporter_ip_hash=?4 AND created_at>=?5 ORDER BY created_at DESC LIMIT 1`,
          ).bind(type, target, reason, ipHash, windowStart).first()
        : null;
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
  const text = post
    ? [post.published_title, post.published_summary, post.published_content_md, post.published_category, post.published_tags_json]
    : [profile.handle, profile.display_name, profile.bio, profile.website_url, JSON.stringify(profile.social_links)];
  const media = post ? post.published_cover_media_id || /!\[/.test(post.published_content_md)
    : profile.avatar_url || profile.cover_url;
  const verdict = screenPublication({text:text.join("\n"), media, reason, details});
  const closed = verdict === "clear";
  const status = closed ? "dismissed" : "open";
  const statement = db.prepare(
    `INSERT INTO task50_reports
      (id,target_type,target_id,target_user_id,reason,details,reporter_user_id,reporter_ip_hash,status,
       created_at,resolution_note,resolved_by,resolved_at)
     SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13
     WHERE EXISTS (SELECT 1 FROM task50_profiles WHERE user_id=?4 AND handle=?14 AND updated_at=?15
       AND is_public=1 AND takedown_status='none')
       AND (?2='profile' OR EXISTS (SELECT 1 FROM task50_posts WHERE id=?3 AND user_id=?4
         AND revision=?16 AND slug=?17 AND status='published' AND moderation_status='active'
         AND visibility IN ('public','unlisted')))`
  ).bind(id,type,target,owner,reason,details,reporter,ipHash,status,now,closed?"task78.clear":"",
    closed?"task78.v1":"",closed?now:"",profile.handle,profile.updated_at,post?.revision ?? 0,post?.slug ?? "");
  const audit = (actor, action, summary) => db.prepare(
    `INSERT INTO task50_audit_logs
     (id,actor_id,target_user_id,target_type,target_id,action,summary_json,request_id,created_at)
     SELECT ?1,?2,target_user_id,target_type,target_id,?3,?4,?5,created_at FROM task50_reports WHERE id=?6`
  ).bind("t50aud_"+crypto.randomUUID(),actor,action,JSON.stringify({report_id:id,...summary}),requestId,id);
  const [row] = await db.batch([statement,
    audit(reporter || "guest","public_content_reported",{reason}),
    audit("task78.v1",closed ? "screen_dismiss_report" : "screen_refer_report",{verdict}),
  ]);
  if (row.meta.changes !== 1) throw new Task50Error("report_target_not_found","Publication changed.",409);
  return { report_id:id, status, created_at:now, review:closed?"closed":"manual" };
}
