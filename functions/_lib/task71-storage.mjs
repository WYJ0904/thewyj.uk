import { userById } from "./task12-service.mjs";
import { isAdminAccount } from "./task12-model.mjs";
import { accountMembershipState } from "./task13-service.mjs";

const GB = 1_000_000_000;
export const uploadSlots = 8;

export async function sharedEnabled(db) {
  if (!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='task71_control'").first()) return false;
  return (await db.prepare("SELECT enabled FROM task71_control WHERE id=1").first())?.enabled === 1;
}

export function baseCapacity({ plans, entitlements, revoked = [] }, admin) {
  if (admin) return null;
  if (plans.includes("all_access_lifetime")) return 30 * GB;
  if (plans.includes("all_access_monthly")) return 20 * GB;
  const rights = new Set(entitlements);
  const items = [
    !revoked.includes("language_english_access") && (rights.has("language_english_access") || rights.has("language_all_access")),
    !revoked.includes("language_japanese_access") && (rights.has("language_japanese_access") || rights.has("language_all_access")),
    rights.has("finance_access"), rights.has("notification_archive_access"),
    rights.has("tools_access"),
  ].filter(Boolean).length;
  return [1, 2.5, 5, 7.5][Math.min(items, 3)] * GB;
}

async function baseFor(db, subject) {
  const user = await userById(db, subject);
  if (!user || user.deleted || user.banned) throw new Error("Storage account unavailable");
  if (isAdminAccount(user) || await db.prepare("SELECT 1 FROM task71_ds_staff WHERE subject=? AND active=1")
    .bind(subject).first()) return null;
  // Same Task13 read-only source as membership.v1. Never accept a tier from the caller.
  const { memberships, entitlements, revoked_entitlements: revoked } =
    await accountMembershipState(db, { id: subject }, { readOnly: true });
  // Older Task13 readers also return future-dated rows. A feature override alone is not a subscription.
  const now = Date.now();
  const active = memberships.filter(m => !m.starts_at || Date.parse(m.starts_at) <= now);
  const granted = new Set(active.flatMap(m => m.entitlements));
  return baseCapacity({ plans: active.map(m => m.plan_code), entitlements: entitlements.filter(code => granted.has(code)), revoked }, false);
}

const grants = ref => `COALESCE((SELECT SUM(bytes) FROM task71_grants WHERE subject=${ref}
  AND starts_at<=unixepoch('subsec')*1000 AND expires_at>unixepoch('subsec')*1000),0)`;

// This predicate belongs inside the INSERT, never a read-then-write capacity decision.
export function admitSql(ref, bytes, base) {
  return `(SELECT COALESCE(SUM(reserved),0)<${uploadSlots} AND
    (${base} IS NULL OR COALESCE(SUM(bytes),0)+${bytes}<=${base}+${grants(ref)})
    FROM task71_inventory WHERE subject=${ref})`;
}

export async function sharedBase(db, subject) {
  return subject && await sharedEnabled(db) ? baseFor(db, subject) : undefined;
}

export async function storageV1(db, subject) {
  const baseBytes = await baseFor(db, subject);
  const { usedBytes, reservedBytes, activeUploads, extraBytes } = await db.prepare(`
    SELECT COALESCE(SUM(bytes*(1-reserved)),0) AS usedBytes,COALESCE(SUM(bytes*reserved),0) AS reservedBytes,
    COALESCE(SUM(reserved),0) AS activeUploads,${grants("?1")} AS extraBytes
    FROM task71_inventory WHERE subject=?1`).bind(subject).first();
  const unlimited = baseBytes === null;
  const capacityBytes = unlimited ? null : baseBytes + extraBytes;
  return { version: "storage.v1", baseBytes, extraBytes, capacityBytes, usedBytes, reservedBytes, activeUploads,
    unlimited, remainingBytes: unlimited ? null : Math.max(0, capacityBytes - usedBytes - reservedBytes),
    overBytes: unlimited ? 0 : Math.max(0, usedBytes - capacityBytes) };
}

export async function sharedSummary(db, subject) {
  return subject && await sharedEnabled(db) ? storageV1(db, subject) : null;
}

export async function reserveMedia(db, subject, id, key, bytes, base) {
  return db.prepare(`INSERT INTO task71_media_pending(id,subject,object_key,bytes,expires_at)
    SELECT ?1,?2,?3,?4,unixepoch()+900 WHERE ${admitSql("?2","?4","?5")} RETURNING id`)
    .bind(id, subject, key, bytes, base).first();
}

export async function sweepMedia(db, bucket) {
  if (!await sharedEnabled(db)) return;
  const { results } = await db.prepare(`SELECT id,object_key FROM task71_media_pending
    WHERE expires_at<=unixepoch() AND NOT EXISTS(SELECT 1 FROM task50_media WHERE r2_key=object_key)
    ORDER BY expires_at LIMIT 8`).all();
  for (const row of results) {
    await bucket.delete(row.object_key);
    await db.prepare("DELETE FROM task71_media_pending WHERE id=? AND object_key=?").bind(row.id, row.object_key).run();
  }
}
