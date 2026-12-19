import { isAdminAccount, isOwnerAccount } from "./task12-model.mjs";
import { userById } from "./task12-service.mjs";
import { targetAccount } from "./task13-service.mjs";
import { cleanId, isoNow, PURCHASABLE_PLAN_CODES, Task13Error, validateTrialLanguage } from "./task13-model.mjs";

const invalid = () => new Task13Error("兑换码无效、已使用或已过期", 409, "membership_code_invalid");
const day = 86400000;
async function digest(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, "0")).join("");
}

function audit(db, actor, action, target, details, now) {
  return db.prepare(`INSERT INTO task13_admin_audit_logs
    (id,actor_user_id,actor_username,action,target_user_id,after_json,created_at)
    SELECT ?,?,?,?,?,?,? WHERE changes()=1`)
    .bind(crypto.randomUUID(), actor.id, actor.username, action, target, JSON.stringify(details), now);
}

export async function listCodes(db, actor) {
  return (await db.prepare(`SELECT id,plan,language,days,max_uses,target,created,expires,revoked,
    (SELECT count(*) FROM task67_redemptions WHERE code_id=c.id) AS uses
    FROM task67_codes c WHERE issuer=? OR ?=1 ORDER BY created DESC LIMIT 100`)
    .bind(actor.id, Number(isOwnerAccount(actor))).all()).results;
}

export async function issueCode(db, actor, input) {
  const { plan, days, max_uses: uses, valid_days: valid } = input;
  if (!isAdminAccount(actor)) throw new Task13Error("无权赠送会员", 403, "admin_required");
  const target = input.user_id ? (await targetAccount(db, actor, cleanId(input.user_id))).id : "";
  if (!PURCHASABLE_PLAN_CODES.includes(plan) || ![days, uses, valid].every(Number.isSafeInteger)
    || days < 1 || days > 3650 || valid < 1 || valid > 3650 || uses < 1 || uses > 10000 || (target && uses !== 1))
    throw new Task13Error("赠送方案、天数或次数无效", 400, "membership_code_terms");
  const language = validateTrialLanguage(plan, input.trial_language);
  const code = crypto.randomUUID().replaceAll("-", "").toUpperCase();
  const id = crypto.randomUUID();
  const now = isoNow();
  const expires = isoNow(new Date(Date.parse(now) + valid * day));
  await db.batch([
    db.prepare(`INSERT INTO task67_codes(id,digest,plan,language,days,max_uses,target,issuer,created,expires)
      VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(id, await digest(code), plan, language, days, uses, target, actor.id, now, expires),
    audit(db, actor, "code_issue", target, { id, plan, language, days, uses, expires }, now),
  ]);
  return { id, code, expires };
}

export async function revokeCode(db, actor, id) {
  const now = isoNow();
  const [result] = await db.batch([
    db.prepare("UPDATE task67_codes SET revoked=?,revoked_by=? WHERE id=? AND revoked IS NULL AND (issuer=? OR ?=1)")
      .bind(now, actor.id, cleanId(id), actor.id, Number(isOwnerAccount(actor))),
    audit(db, actor, "code_revoke", "", { id }, now),
  ]);
  if (!result.meta.changes) throw invalid();
}

async function resolveCode(db, user, value) {
  const code = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (!/^[A-F0-9]{32}$/.test(code) || isOwnerAccount(user)) throw invalid();
  const row = await db.prepare("SELECT * FROM task67_codes WHERE digest=?").bind(await digest(code)).first();
  if (!row) throw invalid();
  const issuer = await userById(db, row.issuer);
  if (!isAdminAccount(issuer) || (!isOwnerAccount(issuer) && (isAdminAccount(user) || row.issuer === user.id))) throw invalid();
  return { row, issuer };
}

export async function previewGift(db, user, value) {
  const { row } = await resolveCode(db, user, value);
  if (row.revoked || row.expires <= isoNow() || (row.target && row.target !== user.id)) throw invalid();
  const check = await db.prepare(`SELECT COUNT(*) AS uses,MAX(user_id=?) AS claimed
    FROM task67_redemptions WHERE code_id=?`).bind(user.id, row.id).first();
  if (check.claimed || check.uses >= row.max_uses) throw invalid();
  return { plan: row.plan, language: row.language, days: row.days, expires: row.expires };
}

export async function redeem(db, user, value) {
  const { row, issuer } = await resolveCode(db, user, value);
  const id = crypto.randomUUID();
  const now = isoNow();
  // A single conditional insert serializes capacity, revocation and per-account uniqueness.
  const [result] = await db.batch([
    db.prepare(`INSERT INTO task67_redemptions(code_id,user_id,membership_id,redeemed)
      SELECT id,?1,?2,?3 FROM task67_codes c WHERE id=?4 AND (target='' OR target=?1)
      AND revoked IS NULL AND expires>?3 AND max_uses>(SELECT count(*) FROM task67_redemptions WHERE code_id=c.id)
      AND NOT EXISTS(SELECT 1 FROM task67_redemptions WHERE code_id=c.id AND user_id=?1)
      AND NOT EXISTS(SELECT 1 FROM task13_user_memberships WHERE user_id=?1 AND status='active' AND plan_code='all_access_lifetime')`)
      .bind(user.id, id, now, row.id),
    db.prepare(`INSERT INTO task13_user_memberships
      (id,user_id,plan_code,starts_at,expires_at,status,source,source_ref,created_by,metadata_json,created_at,updated_at)
      SELECT ?1,?2,?3,start,strftime('%Y-%m-%dT%H:%M:%SZ',start,?4),'active','gift',?5,?6,?7,?8,?8
      FROM (SELECT COALESCE(MAX(expires_at),?8) AS start FROM task13_user_memberships
        WHERE user_id=?2 AND plan_code=?3 AND status='active' AND expires_at>?8
        AND COALESCE(json_extract(metadata_json,'$.language'),'')=?9)
      WHERE EXISTS(SELECT 1 FROM task67_redemptions WHERE code_id=?10 AND membership_id=?1)`)
      .bind(id, user.id, row.plan, "+" + row.days + " days", "gift:" + row.id, issuer.username,
        JSON.stringify({ language: row.language }), now, row.language, row.id),
    audit(db, user, "code_redeem", user.id, { id: row.id, membership: id, days: row.days, plan: row.plan }, now),
    db.prepare(`UPDATE task67_subscriptions SET due=(SELECT expires_at FROM task13_user_memberships WHERE id=?1),updated=?2
      WHERE user_id=?3 AND plan=?4 AND language=?5 AND enabled=1 AND EXISTS(SELECT 1 FROM task13_user_memberships WHERE id=?1)`)
      .bind(id, now, user.id, row.plan, row.language),
  ]);
  if (!result.meta.changes) throw invalid();
  return { plan: row.plan, days: row.days };
}
