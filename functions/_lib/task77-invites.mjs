import { isoNow, Task13Error } from './task13-model.mjs';

export const invitesEnabled = env => env?.TASK77_INVITES === '1';
const unavailable = () => new Task13Error('Invitation unavailable',409,'invitation_unavailable');

export async function inviteSummary(db, user, env) {
  if (!invitesEnabled(env)) return null;
  const month = new Date(Date.now()+8*3600000).toISOString().slice(0,7);
  const row = await db.prepare(`SELECT
    (SELECT code FROM task77_codes WHERE subject=?1) AS code,
    EXISTS(SELECT 1 FROM task77_links WHERE buyer=?1) AS linked,
    EXISTS(SELECT 1 FROM task77_history WHERE user_id=?1) AS paid,
    (SELECT count(*) FROM task77_sales WHERE inviter=?1 AND month=?2) AS slots,
    (SELECT count(*) FROM task13_user_memberships WHERE user_id=?1 AND source='invitation' AND status!='cancelled') AS rewards
    WHERE EXISTS(SELECT 1 FROM task77_eligible WHERE id=?1)`).bind(user.id,month).first();
  if (!row) return null;
  return { code:row.code, linked:!!row.linked, eligible:!row.linked && !row.paid, slots:Math.min(3,row.slots), days:row.rewards*3 };
}

export async function inviteAction(db, user, env, input) {
  if (!invitesEnabled(env)) throw unavailable();
  if (input.action==='issue' && input.code===undefined) {
    await db.prepare(`INSERT INTO task77_codes(subject,code)
      SELECT id,?2 FROM task77_eligible WHERE id=?1 ON CONFLICT(subject) DO NOTHING`)
      .bind(user.id,crypto.randomUUID().replaceAll('-','')).run();
  } else if(input.action==='link' && typeof input.code==='string' && /^[a-f0-9]{32}$/.test(input.code)){
    // Resolve the entire ancestry in the same write. UNION terminates even for damaged cycles.
    const result = await db.prepare(`WITH RECURSIVE chain(id) AS (
      SELECT subject FROM task77_codes WHERE code=?2
      UNION SELECT l.inviter FROM task77_links l JOIN chain a ON a.id=l.buyer
    ) INSERT INTO task77_links(buyer,inviter,linked)
      SELECT ?1,c.subject,?3 FROM task77_codes c
      JOIN task77_eligible u ON u.id=c.subject WHERE c.code=?2
      AND EXISTS(SELECT 1 FROM task77_eligible WHERE id=?1)
      AND NOT EXISTS(SELECT 1 FROM chain WHERE id=?1)
      AND NOT EXISTS(SELECT 1 FROM task77_links WHERE buyer=?1)
      AND NOT EXISTS(SELECT 1 FROM task77_sales WHERE buyer=?1)
      AND NOT EXISTS(SELECT 1 FROM task77_history WHERE user_id=?1)
      AND NOT EXISTS(SELECT 1 FROM task67_operations WHERE user_id=?1 AND state='pending')
      AND NOT EXISTS(SELECT 1 FROM task13_payment_orders WHERE user_id=?1 AND
        (status IN ('user_paid','processing') OR (status='pending_payment' AND expires_at>?3)))`)
      .bind(user.id,input.code,isoNow()).run();
    if(!result.meta.changes && !await db.prepare(`SELECT 1 FROM task77_links l JOIN task77_codes c ON c.subject=l.inviter
      WHERE l.buyer=?1 AND c.code=?2`).bind(user.id,input.code).first()) throw unavailable();
  } else throw unavailable();
  const invitation=await inviteSummary(db,user,env);
  if(!invitation)throw unavailable();
  return { invitation };
}

// A single state transition and its triggers commit both grants, or neither.
// A conflicting Task67 lease delays delivery without touching the payment receipt.
export async function settleInvites(env) {
  if(!invitesEnabled(env)) return 0;
  const db=env.WYJ_DB;
  const {meta}=await db.prepare(`UPDATE task77_sales SET
    state=CASE WHEN state='reversing' THEN 'reversed'
      WHEN (SELECT count(*) FROM task77_eligible WHERE id IN (buyer,inviter))=2 THEN 'applied'
      ELSE 'blocked' END,
    settled=CASE WHEN state='pending' THEN ?1 ELSE settled END
    WHERE seq IN(SELECT s.seq FROM task77_sales s WHERE s.state IN ('pending','reversing')
      AND NOT EXISTS(SELECT 1 FROM task67_operations o WHERE o.user_id IN (s.buyer,s.inviter) AND o.state='pending')
      ORDER BY s.seq LIMIT 20)`).bind(isoNow()).run();
  return meta.changes;
}

export async function trySettleInvites(env) {
  try { await settleInvites(env); }
  catch { console.error('task77_settlement_pending'); }
}
