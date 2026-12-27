// Legacy erasure only. Live rooms never create database records.
const currentTime = "strftime('%Y-%m-%dT%H:%M:%SZ','now')";
const closeFields = `closed_at=${currentTime},owner_user_id=NULL,owner_id='',title='',secure=0,password_hash='',invite_hash=''`;

export async function eraseEncryptedRooms(db, userId, { ownedOnly = false } = {}) {
  const close = db.prepare(`UPDATE task38_rooms SET ${closeFields} WHERE owner_user_id=?1 RETURNING id`).bind(userId);
  if (ownedOnly) return { rooms: (await close.all()).results.length };
  // Keep only the room ID and expiry marker for closed rooms. For a member
  // leaving someone else's room, retain public verification data only while
  // needed by the room, disassociate the account and scrub their messages.
  const [own, sent, closed, departed] = await db.batch([
    db.prepare(`SELECT COUNT(*) AS n FROM task38_messages WHERE ciphertext<>'' AND
      room_id IN (SELECT id FROM task38_rooms WHERE owner_user_id=?1)`).bind(userId),
    db.prepare(`UPDATE task38_messages SET ciphertext='' WHERE ciphertext<>'' AND
      (room_id,member_id) IN (SELECT room_id,member_id FROM task38_members WHERE user_id=?1)
      AND room_id NOT IN (SELECT id FROM task38_rooms WHERE owner_user_id=?1)`).bind(userId),
    close,
    db.prepare(`UPDATE task38_members SET removed=CASE WHEN removed=0 THEN 1 ELSE removed END,
      user_id='',name='',last_seen='' WHERE user_id=?1 RETURNING member_id`).bind(userId),
  ]);
  return {
    rooms: closed.results.length, members: departed.results.length,
    messages: Number(own.results[0].n) + Number(sent.meta.changes),
  };
}
