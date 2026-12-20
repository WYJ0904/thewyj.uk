import {trialOn,guestLimit} from "./task76-guest.mjs";
import { fundStorageGrowth } from "./task72-renewals.mjs";
import { sharedBase, admitSql } from "./task71-storage.mjs";
import { accountPayload } from './task12-model.mjs';
import { Task14Error, isoNow } from './task14-model.mjs';
import { partRange, USER_DAILY_CREATE_LIMIT, FREE_STORAGE_LIMIT_BYTES } from './task22-model.mjs';
import { storageLimitBytes, roomBytesSql, transferBytesSql } from './task22-service.mjs';
import { fileSha256Hex, readBoundedBytes, secureDownloadHeaders } from './secure-file-policy.mjs';
import { cleanupStorageBudget } from './secure-file-cleanup.mjs';
import { fileRecipients } from './task38-envelope.mjs';

const partSize = 8 * 1024 * 1024;
const maxBytes = 129 * 1024 * 1024; // 128 MiB plus bounded OpenPGP overhead
const pending = "('allocating','uploading','ready')";
const now = "strftime('%Y-%m-%dT%H:%M:%SZ','now')";
function fail(message = '附件请求无效', status = 400, code = 'room_file_invalid') {
  throw new Task14Error(message, status, code, status >= 500);
}
function objectKey(environment, row) {
  if (!['development','preview','production'].includes(environment) ||
    !/^r38_[a-f0-9]{32}$/.test(row.room_id) || !/^[a-f0-9]{32}$/.test(row.object_id)) {
    fail('附件存储范围无效', 503);
  }
  return 'room-files/v1/' + environment + '/' + row.room_id + '/' + row.object_id;
}

function checkObject(object, row) {
  if (object?.size !== row.size_bytes || object.customMetadata?.object !== row.object_id) {
    fail('密文对象未确认，请重试', 503, 'room_file_unconfirmed');
  }
}

// Insert a durable allocation intent and charge the sponsor once, including
// concurrent ordinary transfers. No account is synthesized for the guest.
async function reserve(db, env, input, auth, from, guard) {
  const { size, hashes, epoch, message_id } = input;
  if (!Number.isSafeInteger(size) || size < 120 || size > maxBytes || !Number.isSafeInteger(epoch)
    || !Array.isArray(hashes) || hashes.length !== Math.ceil(size / partSize)
    || !hashes.every(h => typeof h === 'string' && /^[a-f0-9]{64}$/.test(h))) fail();
  let owner = await db.prepare(`SELECT u.id,u.role,u.username ${from}
    JOIN task12_users u ON u.id=r.owner_user_id WHERE ${guard} AND r.epoch=?5 AND u.deleted=0 AND u.banned=0`)
    .bind(...auth, epoch).first();
  if (!owner && trialOn(env)) {
    const trial=await db.prepare(`SELECT g.room FROM task76_rooms g WHERE g.room=?1 AND g.expires>${now}`).bind(auth[0]).first();
    if (trial && size<=guestLimit) owner={id:'trial:'+trial.room,trial:true};
  }
  if (!owner) fail('房间权限或成员已变化，请重新确认', 409, 'epoch_changed');
  const base = owner.trial ? undefined : await sharedBase(db, owner.id);
  if (!owner.trial && base != null) await fundStorageGrowth(env, owner.id, size);
  const limit = owner.trial ? guestLimit : base !== undefined ? base : await storageLimitBytes(db, accountPayload(owner));
  const object_id = crypto.randomUUID().replaceAll('-', '');
  const [created] = await db.batch([
    db.prepare(`INSERT INTO task38_files
      (room_id,message_id,member_id,epoch,owner_ref,object_id,size_bytes,hashes,state,upload_until,expires_at)
      SELECT ?1,?5,?2,?6,?7,?8,?9,?10,'allocating',MIN(r.expires_at,?11),r.expires_at
      ${from} WHERE ${guard} AND r.epoch=?6 AND ${owner.trial ? "r.owner_user_id IS NULL AND ?7=('trial:'||r.id)" : "r.owner_user_id=?7"}
      AND NOT EXISTS (SELECT 1 FROM task38_messages WHERE room_id=?1 AND message_id=?5)
      AND ${base !== undefined ? admitSql('?7','?9','?12') : `?9 + ${transferBytesSql("'user'", '?7', now)} + ${roomBytesSql('?7', now)} <= ?12`}
      AND ?9 + COALESCE((SELECT SUM(size_bytes) FROM task38_files WHERE room_id=?1 AND
        (state='published' OR (state IN ${pending} AND upload_until>${now}))),0) <= ?13
      AND COALESCE((SELECT create_count FROM task22_usage_daily WHERE owner_ref=?7 AND usage_date=date('now')),0)<?14
      ON CONFLICT(room_id,message_id) DO NOTHING RETURNING *`)
      .bind(...auth, message_id, epoch, owner.id, object_id, size, JSON.stringify(hashes),
        isoNow(new Date(Date.now() + 3600000)), limit, FREE_STORAGE_LIMIT_BYTES, USER_DAILY_CREATE_LIMIT),
    db.prepare(`INSERT INTO task22_usage_daily(owner_ref,usage_date,create_count,updated_at)
      SELECT ?1,date('now'),1,${now} WHERE EXISTS(SELECT 1 FROM task38_files WHERE object_id=?2)
      ON CONFLICT(owner_ref,usage_date) DO UPDATE SET create_count=create_count+1,updated_at=excluded.updated_at`)
      .bind(owner.id, object_id),
  ]);
  const row = created.results[0];
  if (!row) return;
  const storage = env.WYJ_STORAGE;
  const key = objectKey(env.WYJ_ENVIRONMENT, row);
  const upload = await storage.createMultipartUpload(key, {
    httpMetadata: { contentType: 'application/octet-stream', cacheControl: 'private, no-store' },
    customMetadata: { object: object_id },
  }).catch(async error => {
    await db.prepare("UPDATE task38_files SET state='purge',owner_ref='' WHERE object_id=? AND state='allocating'").bind(object_id).run();
    throw error;
  });
  const saved = await db.prepare(`UPDATE task38_files SET upload_id=?1,
    state=CASE WHEN state='allocating' THEN 'uploading' ELSE 'purge' END
    WHERE object_id=?2 AND state IN ('allocating','purge') RETURNING state`).bind(upload.uploadId, object_id).first();
  if (!saved) await upload.abort();
}

async function uploadPart(db, bucket, row, key, input, request) {
  const hashes = JSON.parse(row.hashes);
  const part = input.part;
  if (!Number.isInteger(part) || part < 1 || part > hashes.length || row.state !== 'uploading') fail();
  const { length } = partRange(part, partSize, row.size_bytes);
  const data = await readBoundedBytes(request, length, length);
  if (await fileSha256Hex(data) !== hashes[part - 1]) fail('密文分片校验失败');
  if (part === 1) {
    const recipients = fileRecipients(data);
    const { results } = await db.prepare('SELECT fingerprint FROM task38_members WHERE room_id=?1 AND removed=0')
      .bind(row.room_id).all();
    if (results.length !== recipients.size || results.some(m => !recipients.has(m.fingerprint))) {
      fail('密文接收设备不符', 409, 'recipient_mismatch');
    }
  }
  const { etag } = await bucket.resumeMultipartUpload(key, row.upload_id).uploadPart(part, data);
  const written = await db.prepare(`INSERT INTO task38_file_parts(object_id,part,etag)
    SELECT ?1,?2,?3 WHERE EXISTS(SELECT 1 FROM task38_files WHERE object_id=?1 AND state='uploading' AND upload_until>${now})
    ON CONFLICT(object_id,part) DO UPDATE SET etag=excluded.etag RETURNING part`)
    .bind(row.object_id, part, etag).first();
  if (!written) fail('附件上传已停止', 410);
  return written;
}

async function complete(db, bucket, row, key, parts) {
  if (parts.length !== Math.ceil(row.size_bytes / partSize) || parts.some((p,i) => p.part !== i + 1)) {
    fail('请先上传所有分片', 409, 'room_file_incomplete');
  }
  // A timed-out complete can have committed on R2. Reconcile the exact unique
  // object before retrying or advancing to ready. Never expose the MPU ID.
  let object = await bucket.head(key);
  if (!object) {
    try {
      await bucket.resumeMultipartUpload(key, row.upload_id)
        .complete(parts.map(p => ({ partNumber: p.part, etag: p.etag })));
    } catch (error) {
      // A concurrent or lost complete may already have stored the object.
      object = await bucket.head(key);
      if (!object) throw error;
    }
    // Hosted R2 can omit customMetadata from complete(). Read the persisted
    // metadata before publishing even when the completion call succeeded.
    object ??= await bucket.head(key);
  }
  checkObject(object, row);
  const updated = await db.prepare(`UPDATE task38_files SET state='ready',upload_id=''
    WHERE object_id=?1 AND state IN ('uploading','ready') AND upload_until>${now} RETURNING state`)
    .bind(row.object_id).first();
  if (!updated) fail('附件上传已停止', 410);
  return { state: updated.state };
}

export async function roomFile(db, env, input, auth, op, request, from, guard) {
  const { message_id, action } = input;
  const args = [...auth, message_id];
  const bucket = env.WYJ_STORAGE;
  if (op==='file' && action==='received' && trialOn(env)) {
    const marked=await db.prepare(`UPDATE task38_files SET state='purge',owner_ref=''
      WHERE room_id=?1 AND message_id=?5 AND member_id<>?2 AND state='published'
      AND owner_ref='trial:'||?1 AND EXISTS(SELECT 1 ${from}
        JOIN task38_messages t ON t.room_id=r.id AND t.message_id=?5 AND t.seq>m.joined_after
        WHERE ${guard} AND r.owner_user_id IS NULL) RETURNING object_id`).bind(...args).first();
    if(!marked) fail();
    await cleanupRoomFiles(db,bucket,env.WYJ_ENVIRONMENT,8);
    return {received:true};
  }
  if (op === 'download') {
    const row = await db.prepare(`SELECT f.* ${from}
      JOIN task38_messages t ON t.room_id=r.id AND t.message_id=?5 AND t.ciphertext<>'' AND t.seq>m.joined_after
      JOIN task38_files f ON f.room_id=t.room_id AND f.message_id=t.message_id AND f.member_id=t.member_id AND f.epoch=t.epoch
      WHERE ${guard} AND f.state='published'`).bind(...args).first();
    if (!row) fail('附件不可用或无权限', 403, 'room_file_denied');
    const object = await bucket.get(objectKey(env.WYJ_ENVIRONMENT, row));
    checkObject(object, row);
    const headers = secureDownloadHeaders({ file_name: 'encrypted.pgp' });
    headers.delete('Accept-Ranges');
    if(row.owner_ref.startsWith('trial:') && row.member_id!==auth[1]) headers.set('X-Trial-Receipt','1');
    headers.set('Content-Length', String(object.size));
    return new Response(object.body, { headers });
  }
  if (op === 'file' && !['start','complete','cancel'].includes(action)) fail();
  if (action === 'cancel') {
    await db.prepare(`UPDATE task38_files SET state='purge',owner_ref='' WHERE room_id=?1 AND member_id=?2
      AND message_id=?5 AND state IN ${pending} AND EXISTS(SELECT 1 ${from} WHERE ${guard})`).bind(...args).run();
    return { state: 'stopped' };
  }
  const lookup = () => db.prepare(`SELECT f.*,r.epoch AS current_epoch ${from}
    JOIN task38_files f ON f.room_id=r.id AND f.member_id=m.member_id AND f.message_id=?5
    WHERE ${guard}`).bind(...args).first();
  let row = await lookup();
  if (!row && action === 'start') {
    await reserve(db, env, input, auth, from, guard);
    row = await lookup();
    if (!row) fail('房间容量、房主剩余额度或每日次数不足', 413, 'room_file_quota');
  }
  if (!row) fail('附件不可用或无权限', 403, 'room_file_denied');
  if (action === 'start' && row.state !== 'deleted' &&
    (row.size_bytes !== input.size || row.hashes !== JSON.stringify(input.hashes) || row.epoch !== input.epoch)) {
    fail('上传标识已被使用', 409, 'idempotency_conflict');
  }
  if (row.state === 'published') return { state: 'published' };
  if (row.current_epoch !== row.epoch) fail('房间成员已变化，请重新选择并确认', 409, 'epoch_changed');
  if (row.state === 'purge' || row.state === 'deleted' || Date.parse(row.upload_until) <= Date.now()) {
    fail('上传已取消或过期，请重新选择', 410, 'room_file_expired');
  }
  if (row.state === 'allocating') fail('尚未确认上传，请稍后重试或取消并重新选择', 503);
  const key = objectKey(env.WYJ_ENVIRONMENT, row);
  if (op === 'part') return uploadPart(db, bucket, row, key, input, request);
  if (row.state === 'ready') return { state: 'ready' };
  const { results } = await db.prepare('SELECT part,etag FROM task38_file_parts WHERE object_id=?1 ORDER BY part')
    .bind(row.object_id).all();
  if (action === 'complete') return complete(db, bucket, row, key, results);
  return { state: 'uploading', parts: results.map(p => p.part), until: row.upload_until };
}

// Keep tombstones until room expiry. An unacknowledged create cannot be
// aborted by key through the binding. Retain its intent for reconciliation.
export async function cleanupRoomFiles(db, storage, environment, limit) {
  const bucket = cleanupStorageBudget(storage);
  await db.prepare(`UPDATE task38_files SET state='purge',owner_ref='' WHERE object_id IN
    (SELECT object_id FROM task38_files WHERE state IN ${pending} AND upload_until<=${now} LIMIT ?1)`)
    .bind(limit).run();
  const { results } = await db.prepare(`SELECT * FROM task38_files WHERE state='purge' AND retry_at<=${now}
    AND attempts<8 ORDER BY retry_at,upload_until LIMIT ?1`).bind(limit).all();
  let cleaned = 0, failed = 0;
  for (const row of results) {
    if (bucket.cleanupRemaining < 2) break;
    try {
      const key = objectKey(environment, row);
      if (row.upload_id === null) {
        // Keep the durable intent visible for bucket lifecycle reconciliation.
        throw new Error('Unconfirmed multipart allocation');
      }
      if (row.upload_id) {
        try { await bucket.resumeMultipartUpload(key, row.upload_id).abort(); }
        catch (error) {
          if (Number(error.status || error.statusCode) !== 404 && !/NoSuchUpload|upload.*not found|upload.*does not exist/i.test(String(error.code || error.message))) throw error;
        }
      }
      await bucket.delete(key);
      await db.batch([
        db.prepare('DELETE FROM task38_file_parts WHERE object_id=?1').bind(row.object_id),
        db.prepare(`UPDATE task38_files SET state='deleted',member_id='',hashes='',upload_id=''
          WHERE object_id=?1 AND state='purge'`).bind(row.object_id),
      ]);
      cleaned++;
    } catch {
      failed++;
      await db.prepare(`UPDATE task38_files SET attempts=attempts+1,retry_at=?2 WHERE object_id=?1 AND state='purge'`)
        .bind(row.object_id, isoNow(new Date(Date.now() + Math.min(86400000, 900000 * 2 ** row.attempts)))).run();
    }
  }
  await db.prepare(`DELETE FROM task38_files WHERE object_id IN (SELECT object_id FROM task38_files
    WHERE state='deleted' AND expires_at<=${now} LIMIT ?1)`).bind(limit).run();
  const review = await db.prepare("SELECT COUNT(*) AS count FROM task38_files WHERE state='purge' AND attempts>=8").first();
  return { cleaned, failed, review: review.count };
}

// Frozen Task72 maintenance only. Invalidate the exact attachment message
// through the existing trim trigger so other room messages stay available.
export async function retireRoomFile(db,subject,id,bytes) {
  const row=await db.prepare(`UPDATE task38_messages SET ciphertext='' WHERE ciphertext<>'' AND EXISTS(
    SELECT 1 FROM task38_files f WHERE f.room_id=task38_messages.room_id AND f.message_id=task38_messages.message_id
    AND f.owner_ref=? AND f.object_id=? AND f.size_bytes=? AND f.state='published') RETURNING message_id`)
    .bind(subject,id,bytes).first();
  if (!row) fail('附件状态已变化',409,'room_file_cleanup_conflict');
}
