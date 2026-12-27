// Legacy cleanup only. No live upload, download or reservation.
import { Task14Error, isoNow } from './task14-model.mjs';
import { cleanupStorageBudget } from './secure-file-cleanup.mjs';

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
