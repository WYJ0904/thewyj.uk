import { trialOn, guestSession, dayTag, halfHour } from "./task76-guest.mjs";
import { protectedStorage } from './task72-renewals.mjs';
import { roomFile } from './task38-files.mjs';
import { sha256Hex } from './cloudflare-foundation.mjs';
import { hashTemporaryPassword, verifyTemporaryPassword } from './task14-crypto.mjs';
import {
  cleanString, expiryValue, isoNow, requireAllowedFields, safeInteger, Task14Error,
} from './task14-model.mjs';
import { consumeCreateQuota, requireTemporaryEntitlement } from './task14-service.mjs';
import { checkJoinProof, encryptedRecipients, encryptionFingerprint } from './task38-envelope.mjs';

const fields = {
  create: ['name', 'public_key', 'password', 'invite', 'minutes', 'max_messages', 'title', 'secure'],
  join: ['name', 'public_key', 'password', 'invite', 'proof'],
  sync: ['after', 'epoch'],
  send: ['message_id', 'ciphertext', 'epoch'],
  file: ['action', 'message_id', 'epoch', 'size', 'hashes'],
  part: ['message_id', 'part'],
  download: ['message_id'],
  publish: ['message_id', 'ciphertext', 'epoch'],
  manage: ['action', 'target', 'invite', 'secure'],
  report: ['target', 'reason'],
};
const isId = value => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);
const isToken = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const pageSize = 25;
const currentTime = "strftime('%Y-%m-%dT%H:%M:%SZ','now')";
const active = `r.closed_at='' AND r.expires_at>${currentTime}`;
const authorized = `r.id=?1 AND m.member_id=?2 AND m.token_hash=?3 AND m.user_id=?4 AND m.removed=0 AND ${active}`;
const memberFrom = 'FROM task38_rooms r JOIN task38_members m ON m.room_id=r.id';
const maxSeq = 'SELECT COALESCE(MAX(seq),0) FROM task38_messages WHERE room_id=?1';

function reject(code, message, status = 400) {
  throw new Task14Error(message, status, code);
}
function validate(condition) {
  if (!condition) reject('room_input_invalid', '房间请求格式无效');
}

function requireLive(room) {
  if (!room) reject('room_not_found', '房间不存在或已清理', 404);
  if (room.closed_at) reject('room_closed', '房主已关闭房间', 410);
  if (Date.parse(room.expires_at) <= Date.now()) reject('room_expired', '房间已过期', 410);
  return room;
}

function requireMember(room) {
  requireLive(room);
  if (room.removed == null) reject('member_invalid', '当前设备没有房间访问权', 403);
  if (room.removed) reject('member_removed', '已退出房间或成员资格已被撤销', 403);
  return room;
}

function epochChanged() {
  reject('epoch_changed', '房间成员已变化，请同步后重新加密', 409);
}

function memberStatus(db, auth, epoch = 0, after = 0) {
  return db.prepare(`SELECT r.id,r.title,r.owner_id,r.expires_at,r.max_messages,r.epoch,r.secure,r.closed_at,
    CASE WHEN ?6>0 AND r.epoch<>?5 AND m.removed=0 THEN
      (SELECT json_group_array(seq) FROM task38_messages WHERE room_id=?1 AND seq<=?6
        AND seq>MAX(m.joined_after,(${maxSeq})-r.max_messages) AND ciphertext='') END AS purged,
    r.invite_hash<>'' AS invite_active,m.removed,m.joined_after
    FROM task38_rooms r LEFT JOIN task38_members m ON m.room_id=r.id
      AND m.member_id=?2 AND m.token_hash=?3 AND m.user_id=?4 WHERE r.id=?1`).bind(...auth, epoch, after);
}

async function create(db, env, account, input, auth, fingerprint, request) {
  if (account) await requireTemporaryEntitlement(db, account);
  else if (!trialOn(env) || !request || !await guestSession({env,request})) reject('room_owner_required','请先打开试玩页',403);
  validate(typeof input.secure === 'boolean' && typeof input.title === 'string');
  const title = cleanString(input.title, 60, '房间名称') || '临时房间';
  const maxMessages = safeInteger(input.max_messages, 1, 200, 50, '最大消息数量');
  const expiresAt = account ? expiryValue(input.minutes) : isoNow(new Date(Date.now()+halfHour));
  const now = isoNow();
  const existing = await memberStatus(db, auth).first();
  if (existing) {
    if (requireMember(existing).owner_id !== input.member_id) reject('room_conflict', '房间标识已占用', 409);
    return;
  }
  const passwordHash = await hashTemporaryPassword(input.password, env.WYJ_TASK14_TEMPORARY_SECRET);
  if (account) await consumeCreateQuota(db, account.id);
  const sponsor=account ? null : await dayTag(env,request.headers.get('CF-Connecting-IP'),Date.now());
  await db.batch([
    db.prepare(`INSERT INTO task38_rooms
      (id,owner_user_id,owner_id,title,secure,password_hash,invite_hash,max_messages,created_at,expires_at)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)`)
      .bind(input.id, account?.id ?? null, input.member_id, title, Number(input.secure), passwordHash,
        await sha256Hex(input.invite), maxMessages, now, expiresAt),
    ...(account ? [] : [db.prepare(`INSERT INTO task76_rooms(room,sponsor,expires)
      VALUES(?1,CASE WHEN (SELECT count(*) FROM task76_rooms WHERE sponsor=?2 AND expires>?3)<4 THEN ?2 END,?4)`)
      .bind(input.id,sponsor,now,expiresAt)]),
    db.prepare(`INSERT INTO task38_members
      (room_id,member_id,token_hash,user_id,name,public_key,fingerprint,proof,last_seen)
      VALUES (?1,?2,?3,?4,?5,?6,?7,'',?8)`).bind(...auth, input.name, input.public_key, fingerprint, now),
  ]);
}

async function validateInvite(db, input, digest) {
  const room = requireLive(await db.prepare(`SELECT closed_at,expires_at,invite_hash,password_hash,
    EXISTS(SELECT 1 FROM task38_revoked_invites WHERE room_id=?1 AND invite_hash=?2) AS revoked
    FROM task38_rooms WHERE id=?1`).bind(input.id, digest).first());
  if (room.revoked) reject('invite_revoked', '邀请已撤销，请向房主索取新链接', 403);
  if (room.invite_hash !== digest) reject('invite_invalid', '邀请无效', 403);
  return room;
}

async function join(db, env, input, auth, fingerprint) {
  checkJoinProof(input.proof);
  const digest = await sha256Hex(input.invite);
  const room = await validateInvite(db, input, digest);
  if (!await verifyTemporaryPassword(input.password, room.password_hash, env.WYJ_TASK14_TEMPORARY_SECRET)) {
    reject('share_password_invalid', '访问密码错误', 403);
  }
  // Re-check the invitation inside the write after the password verification.
  const created = await db.prepare(`INSERT INTO task38_members
    (room_id,member_id,token_hash,user_id,name,public_key,fingerprint,proof,last_seen,joined_after)
    SELECT r.id,?2,?3,?4,?5,?6,?7,?8,?9,(${maxSeq}) FROM task38_rooms r
    WHERE r.id=?1 AND ${active} AND r.invite_hash=?10
      AND NOT EXISTS(SELECT 1 FROM task38_members WHERE room_id=?1 AND user_id=?4 AND ?4<>'' AND removed=1)
    ON CONFLICT DO NOTHING RETURNING member_id`)
    .bind(...auth, input.name, input.public_key, fingerprint, input.proof, isoNow(), digest).first();
  if (!created) {
    await validateInvite(db, input, digest);
    const previous = await db.prepare(`SELECT removed,member_id,token_hash,user_id,public_key FROM task38_members
      WHERE room_id=?1 AND (member_id=?2 OR token_hash=?3 OR fingerprint=?4 OR (user_id=?5 AND ?5<>'' AND removed=1))
      ORDER BY removed DESC LIMIT 1`).bind(input.id, input.member_id, auth[2], fingerprint, auth[3]).first();
    if (previous?.removed) reject('member_removed', '设备已退出或被移除，请重新申请加入', 403);
    if (previous?.member_id !== input.member_id || previous.token_hash !== auth[2]
        || previous.user_id !== auth[3] || previous.public_key !== input.public_key) {
      reject('member_invalid', '设备身份已变化，请重新加入', 403);
    }
  }
}

async function sync(db, input, auth) {
  validate(Number.isSafeInteger(input.after) && input.after >= 0 && Number.isSafeInteger(input.epoch) && input.epoch >= 0);
  const now = isoNow();
  const [state, roster, history] = await db.batch([
    memberStatus(db, auth, input.epoch, input.after),
    db.prepare(`SELECT d.member_id,d.last_seen,d.removed,
      CASE WHEN r.epoch<>?5 THEN d.name END AS name,
      CASE WHEN r.epoch<>?5 THEN d.public_key END AS public_key,
      CASE WHEN r.epoch<>?5 THEN d.proof END AS proof
      ${memberFrom} JOIN task38_members d ON d.room_id=r.id
      WHERE ${authorized} AND (r.epoch<>?5 OR d.removed=0) ORDER BY d.rowid`).bind(...auth, input.epoch),
    db.prepare(`SELECT msg.seq,msg.message_id,msg.member_id,msg.epoch,msg.ciphertext,msg.created_at,
      MAX(m.joined_after+1,COALESCE(
        (SELECT MIN(seq) FROM task38_messages WHERE room_id=?1 AND ciphertext<>''),(${maxSeq})+1)) AS floor
      ${memberFrom} LEFT JOIN task38_messages msg ON msg.room_id=r.id AND msg.seq>MAX(m.joined_after,?5)
        AND msg.ciphertext<>'' WHERE ${authorized} ORDER BY msg.seq LIMIT ?6`).bind(...auth, input.after, pageSize + 1),
    db.prepare(`UPDATE task38_members SET last_seen=?5 WHERE room_id=?1 AND member_id=?2 AND token_hash=?3
      AND user_id=?4 AND removed=0 AND last_seen<?6 AND EXISTS(SELECT 1 FROM task38_rooms r WHERE r.id=?1 AND ${active})`)
      .bind(...auth, now, isoNow(new Date(Date.now() - 30000))),
  ]);
  const { id, title, owner_id, expires_at, max_messages, epoch, secure, invite_active } = requireMember(state.results[0]);
  const rows = history.results;
  const room = {
    id, title, owner_id, expires_at, max_messages, epoch, secure: Boolean(secure), invite_active: Boolean(invite_active),
    floor: rows[0].floor, more: rows.length > pageSize,
    messages: rows[0].seq == null ? [] : rows.slice(0, pageSize).map(({ floor, ...message }) => message),
  };
  if (state.results[0].purged) room.purged = JSON.parse(state.results[0].purged);
  if (epoch !== input.epoch) room.members = roster.results.map(m => ({ ...m, removed: Boolean(m.removed) }));
  else room.presence = roster.results.map(({ member_id, last_seen }) => ({ member_id, last_seen }));
  return { room };
}

async function send(db, input, auth, file = false) {
  validate(isId(input.message_id) && Number.isSafeInteger(input.epoch) && input.epoch > 0);
  const recipients = encryptedRecipients(input.ciphertext);
  // The INSERT, epoch check and recipient set check share a D1 snapshot.
  const [insert, state, duplicate] = await db.batch([
    db.prepare(`INSERT INTO task38_messages(room_id,seq,message_id,member_id,epoch,ciphertext,created_at)
      SELECT ?1,(${maxSeq})+1,?5,?2,r.epoch,?7,?8 ${memberFrom}
      WHERE ${authorized} AND r.epoch=?6
        ${file ? `AND EXISTS(SELECT 1 FROM task38_files WHERE room_id=?1 AND message_id=?5
          AND member_id=?2 AND epoch=?6 AND state='ready' AND upload_until>${currentTime})` : ''}
        AND (SELECT COUNT(*) FROM task38_members WHERE room_id=?1 AND removed=0)=?9
        AND NOT EXISTS(SELECT 1 FROM task38_members WHERE room_id=?1 AND removed=0
          AND fingerprint NOT IN (SELECT value FROM json_each(?10)))
      ON CONFLICT(room_id,message_id) DO NOTHING RETURNING seq,created_at`)
      .bind(...auth, input.message_id, input.epoch, input.ciphertext, isoNow(), recipients.size, JSON.stringify([...recipients])),
    memberStatus(db, auth),
    db.prepare(`SELECT seq,created_at,member_id,epoch,ciphertext='' AS erased,ciphertext=?6 AS matches
      FROM task38_messages WHERE room_id=?1 AND message_id=?5
        AND EXISTS(SELECT 1 ${memberFrom} WHERE ${authorized})`).bind(...auth, input.message_id, input.ciphertext),
  ]);
  if (insert.results.length) return insert.results[0];
  const room = requireMember(state.results[0]);
  const old = duplicate.results[0];
  if (old) {
    if (old.erased) reject('message_removed', '消息已清空或超出房间保留范围', 410);
    if (!old.matches || old.member_id !== input.member_id || old.epoch !== input.epoch) {
      reject('idempotency_conflict', '同一消息标识对应不同内容', 409);
    }
    return { seq: old.seq, created_at: old.created_at };
  }
  if (room.epoch !== input.epoch) epochChanged();
  if (file) reject('room_file_not_ready', '附件未就绪或收件范围已变化', 409);
  reject('recipient_mismatch', '密文收件设备与房间成员不一致', 409);
}

const closeFields = `closed_at=${currentTime},owner_user_id=NULL,owner_id='',title='',secure=0,password_hash='',invite_hash=''`;

async function manage(db, input, auth) {
  const action = input.action;
  validate(['remove', 'leave', 'close', 'clear', 'revoke', 'invite', 'secure'].includes(action));
  const user = auth[3];
  if (action === 'close') {
    // An authenticated owner who lost the device key can still close the room.
    const result = await db.prepare(`UPDATE task38_rooms AS r SET ${closeFields}
      WHERE r.id=?1 AND r.owner_user_id=?2 AND ${active} RETURNING id`).bind(input.id, user).first();
    if (result) return;
    requireLive(await db.prepare('SELECT closed_at,expires_at FROM task38_rooms WHERE id=?1').bind(input.id).first());
    reject('room_owner_required', '仅房主可以关闭房间', 403);
  }
  const room = requireMember(await memberStatus(db, auth).first());
  const owner = room.owner_id === input.member_id;
  if (action === 'leave' && owner) reject('owner_cannot_leave', '请房主关闭房间或仅离开当前页面', 409);
  if (action !== 'leave' && !owner) reject('room_owner_required', '仅房主可以管理房间', 403);
  const guard = `EXISTS(SELECT 1 ${memberFrom} WHERE ${authorized} AND r.owner_id=?2 AND COALESCE(r.owner_user_id,'')=?4)`;
  if (action === 'remove' || action === 'leave') {
    const target = action === 'remove' ? input.target : input.member_id;
    validate(isId(target) && target !== room.owner_id);
    const permission = action === 'leave' ? `EXISTS(SELECT 1 ${memberFrom} WHERE ${authorized})` : guard;
    const row = await db.prepare(`UPDATE task38_members SET removed=?6 WHERE room_id=?1
      AND member_id=?5 AND removed=0 AND ${permission} RETURNING member_id`)
      .bind(...auth, target, action === 'remove' ? 1 : 2).first();
    if (!row) reject('member_invalid', '该成员已不在房间', 403);
    return;
  }
  if (action === 'clear') {
    const [state] = await db.batch([
      db.prepare(`UPDATE task38_rooms SET epoch=epoch+1 WHERE id=?1 AND ${guard} RETURNING epoch`).bind(...auth),
      db.prepare(`UPDATE task38_messages SET ciphertext='' WHERE room_id=?1 AND ciphertext<>'' AND ${guard}`).bind(...auth),
    ]);
    if (!state.results.length) reject('room_closed', '房间已关闭或过期', 410);
    return;
  }
  let update;
  if (action === 'secure') {
    validate(typeof input.secure === 'boolean');
    update = db.prepare(`UPDATE task38_rooms SET secure=?5 WHERE id=?1 AND ${guard} RETURNING id`)
      .bind(...auth, Number(input.secure));
  } else {
    if (action === 'invite') validate(isToken(input.invite) && input.invite !== input.token);
    const digest = action === 'invite' ? await sha256Hex(input.invite) : '';
    update = db.prepare(`UPDATE task38_rooms SET invite_hash=?5 WHERE id=?1 AND ${guard}
      AND NOT EXISTS(SELECT 1 FROM task38_revoked_invites WHERE room_id=?1 AND invite_hash=?5) RETURNING id`)
      .bind(...auth, digest);
  }
  if (!await update.first()) {
    requireMember(await memberStatus(db, auth).first());
    reject('invite_revoked', '不可再次使用已撤销的邀请', 403);
  }
}

async function report(db, input, auth) {
  validate(isId(input.target) && input.target !== input.member_id && ['spam', 'abuse', 'other'].includes(input.reason));
  const row = await db.prepare(`INSERT INTO task38_reports(room_id,reporter,target,reason,created_at)
    SELECT ?1,?2,?5,?6,?7 ${memberFrom} WHERE ${authorized}
      AND EXISTS(SELECT 1 FROM task38_members WHERE room_id=?1 AND member_id=?5)
    ON CONFLICT(room_id,reporter,target) DO UPDATE SET reason=excluded.reason,created_at=excluded.created_at RETURNING target`)
    .bind(...auth, input.target, input.reason, isoNow()).first();
  if (!row) {
    requireMember(await memberStatus(db, auth).first());
    reject('member_invalid', '未找到举报对象', 403);
  }
}

export async function handleEncryptedRoom(db, env, account, op, input, request) {
  requireAllowedFields(input, new Set(['protocol', 'id', 'member_id', 'token', ...fields[op]]));
  if (input.protocol !== 'openpgp-v1') reject('room_upgrade_required', '请更新应用以使用端到端加密房间', 426);
  validate(typeof input.id === 'string' && /^r38_[0-9a-f]{32}$/.test(input.id));
  if (op === 'manage' && input.action === 'close') {
    if (!account) {
      if (!trialOn(env)) reject('room_owner_required', '请房主登录后关闭房间', 403);
      validate(isId(input.member_id) && isToken(input.token));
      const result=await db.prepare(`UPDATE task38_rooms SET ${closeFields} WHERE id=?1 AND owner_user_id IS NULL
        AND owner_id=?2 AND closed_at='' AND EXISTS(SELECT 1 FROM task38_members WHERE room_id=?1 AND member_id=?2
        AND token_hash=?3 AND user_id='' AND removed=0) RETURNING id`).bind(input.id,input.member_id,await sha256Hex(input.token)).first();
      if (!result) reject('room_owner_required','请房主关闭房间',403);
      return;
    }
    return await manage(db, input, [input.id, '', '', account.id]);
  }
  validate(isId(input.member_id) && isToken(input.token));
  const auth = [input.id, input.member_id, await sha256Hex(input.token), account?.id || ''];
  if (op === 'create' || op === 'join') {
    validate(isToken(input.invite) && input.invite !== input.token && typeof input.name === 'string'
      && (input.password === undefined || (typeof input.password === 'string' && input.password.length <= 128)));
    input.name = cleanString(input.name, 30, '显示名称', { required: true });
    const fingerprint = await encryptionFingerprint(input.public_key);
    if (op === 'create') return await create(db, env, account, input, auth, fingerprint, request);
    return await join(db, env, input, auth, fingerprint);
  }
  // Storage belongs to the room sponsor, including guest uploads.
  if (env.TASK72_STORAGE==='1' && ['file','part','publish'].includes(op) && input.action!=='cancel') {
    const sponsor=await db.prepare(`SELECT r.owner_user_id AS subject ${memberFrom} WHERE ${authorized}`)
      .bind(...auth).first();
    if (sponsor?.subject && await protectedStorage(env,sponsor.subject)) {
      throw new Task14Error("房间容量超限，暂时仅可导出和删除",403,"storage_protected");
    }
  }
  if (['file','part','download'].includes(op)) {
    validate(isId(input.message_id));
    return roomFile(db, env, input, auth, op, request, memberFrom, authorized);
  }
  if (op === 'publish') return send(db, input, auth, true);
  if (op === 'sync') return await sync(db, input, auth);
  if (op === 'send') return await send(db, input, auth);
  if (op === 'report') return await report(db, input, auth);
  return await manage(db, input, auth);
}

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
