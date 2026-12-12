import assert from 'node:assert/strict';
import { fixture } from './fixture.mjs';
import { sessionStorageKey } from '../../functions/_lib/task12-crypto.mjs';
import { cleanupRoomFiles } from '../../functions/_lib/task38-files.mjs';
import { runPrivacyRetentionCleanup, executeAccountErasure } from '../../functions/_lib/task30-privacy-service.mjs';
import { transferCapabilities } from '../../functions/_lib/task22-service.mjs';
import * as pgp from '../../js/tools/room-crypto.js';

const { env, db, origin, close } = await fixture();
env.D1_RATE_LIMIT_ENABLED = 'false';
const storage = env.WYJ_STORAGE;
const sql = (q,...args) => db.prepare(q).bind(...args);
const session = pgp.randomHex(32);
const member = async id => {
  const item = { id, ...await pgp.device() };
  item.key = await pgp.unlock(item);
  return item;
};
const host = await member('r38_' + pgp.randomHex(16));
const peer = await member(host.id);
const late = await member(host.id);
async function call(d, op, fields, status = 200, blob) {
  const payload = { protocol: 'openpgp-v1', id: d.id, member_id: d.member_id, token: d.token, ...fields };
  const headers = { Origin: origin, 'Content-Type': blob ? 'application/octet-stream' : 'application/json' };
  if (d === host) headers['X-Session-Token'] = session;
  if (blob) headers['X-Room-Part'] = JSON.stringify(payload);
  const res = await fetch(origin + '/api/temporary/room/' + op,
    { method: blob ? 'PUT' : 'POST', headers, body: blob || JSON.stringify(payload) });
  if (res.status !== status) throw new Error(op + ' ' + res.status + ' ' + (await res.json()).code + ' expected ' + status);
  if (op === 'download' && res.ok) {
    assert.match(res.headers.get('cache-control'), /no-store/);
    assert.match(res.headers.get('content-disposition'), /attachment.*encrypted.pgp/);
    return res.blob();
  }
  return res.json();
}
async function refresh(d) {
  const { room } = await call(d, 'sync', { after: 0, epoch: 0 });
  d.roster = await pgp.verifyRoster(d, room, d.roster);
  d.epoch = room.epoch;
  return room;
}
async function prepared(d, size = 400) {
  const message_id = pgp.randomHex(16);
  const original = new File(['confidential-file',new Uint8Array(size)], 'private-test.zip');
  const { blob, row, info } = await pgp.sealFile(d, d.key, d.roster, message_id, original, 'private-caption', '');
  const start = { action: 'start', message_id, epoch: row.epoch, hashes: info.hashes, size: blob.size };
  const part = (number, status, bytes) => call(d, 'part', {message_id, part:number}, status,
    bytes || blob.slice((number-1)*pgp.filePartSize,number*pgp.filePartSize));
  const file = (action, status) => call(d, 'file', action === 'start' ? start : { action, message_id }, status);
  const download = (who, status) => call(who, 'download', {message_id}, status);
  const publish = status => call(d, 'publish', row, status);
  return { message_id, row, original, start, part, file, download, publish, blob };
}
const purge = bucket => cleanupRoomFiles(db, bucket || storage, 'development', 25);
try {
  const now = new Date().toISOString();
  await sql(`INSERT INTO task12_sessions(token_digest,user_id,session_version,created_at,last_seen_at,expires_at,client_kind)
    VALUES (?1,'roomhost38',1,?2,?2,?3,'browser')`,await sessionStorageKey(session), now, new Date(Date.now()+600000).toISOString()).run();
  const invitation = await pgp.invitation(host.id, host.key);
  host.ownerFingerprint = host.fingerprint;
  await call(host,'create',{public_key:host.public_key,invite:invitation.invite,name:'A',title:'测试',secure:true,minutes:30,max_messages:2},201);
  const join = async d => {
    const { proof, ownerFingerprint, invite } = await pgp.enroll(d, invitation.fragment);
    d.ownerFingerprint = ownerFingerprint;
    await call(d, 'join', {proof,invite,public_key:d.public_key,name:'B'});
    await refresh(d);
  };
  await join(peer);
  const f = await prepared(peer, 9 * 1024 * 1024);
  await f.publish(409);
  await f.file('start');
  assert.equal((await sql("SELECT create_count AS n FROM task22_usage_daily WHERE owner_ref='roomhost38'").first()).n, 1);
  const caps = await transferCapabilities(db, {id:'roomhost38'});
  assert.ok(JSON.stringify(caps).includes(String(f.blob.size)));
  await f.part(1,400,new Blob(['x', f.blob.slice(1,pgp.filePartSize)]));
  await f.part(1);
  await f.file('complete',409);
  assert.deepEqual((await f.file('start')).parts,[1]);
  await f.part(2);
  // Hosted R2 may acknowledge MPU completion without custom metadata.
  env.WYJ_STORAGE = {
    head: key => storage.head(key),
    resumeMultipartUpload: (key, id) => ({
      async complete(parts) {
        const { size } = await storage.resumeMultipartUpload(key,id).complete(parts);
        return { size };
      },
    }),
  };
  await f.file('complete');
  env.WYJ_STORAGE = storage;
  assert.equal((await f.file('complete')).state,'ready');
  await f.download(host,403);
  const ack = await f.publish();
  assert.equal((await f.publish()).seq,ack.seq);
  await f.download({...peer,token:pgp.randomHex(32)},403);
  await f.download(late,403);
  const room = await refresh(host);
  const info = await pgp.open(host,host.key,host.roster,room.messages[0]);
  const ciphertext = await f.download(host);
  const data = await pgp.openFile(host.key,host.roster.get(peer.member_id).key,info,ciphertext);
  assert.deepEqual(await data.arrayBuffer(),await f.original.arrayBuffer());
  const obj = (await storage.list({prefix:'room-files/'})).objects[0];
  const stored = Buffer.from(await (await storage.get(obj.key)).arrayBuffer());
  assert.deepEqual(stored,Buffer.from(await f.blob.arrayBuffer()));
  const metadata = JSON.stringify(await sql('SELECT * FROM task38_files JOIN task38_messages USING(room_id,message_id)').all());
  for (const marker of ['private-test.zip','private-caption','confidential-file']) {
    assert.ok(!stored.includes(marker) && !metadata.includes(marker));
  }
  console.log('PASS guest MPU, quota, resumed parts, actual stored bytes, lost completion and publish acknowledgements');
  const stale = await prepared(peer);
  await stale.file('start'); await stale.part(1);
  await join(late);
  await stale.file('complete',409); await stale.publish(409);
  await f.download(late,403);
  await call(host,'manage',{action:'remove',target:peer.member_id});
  await f.download(peer,403);
  await f.download(host);
  await refresh(host);
  const cancel = await prepared(host);
  await cancel.file('start'); await cancel.part(1); await cancel.file('cancel');
  await cancel.file('start',410);
  const orphan = await prepared(host);
  await orphan.file('start'); await orphan.part(1); await orphan.file('complete');
  await sql("UPDATE task38_files SET upload_until='2000-01-01' WHERE message_id=?1",orphan.message_id).run();
  await orphan.publish(409);
  assert.equal((await purge()).cleaned,3);
  assert.equal((await storage.list({prefix:'room-files/'})).objects.length,1);
  console.log('PASS no pre-join history, revocation, epoch rollover, cancelled MPU and unpublished ciphertext purge');
  for (let i=0;i<2;i++) await call(host,'send',await pgp.seal(host,host.key,host.roster,pgp.randomHex(16),'text'));
  await f.download(host,403);
  await storage.put('unrelated/control', 'keep');
  assert.equal((await purge({delete:async()=>{throw new Error('simulated failure');}})).failed,1);
  assert.equal((await sql("SELECT state FROM task38_files WHERE message_id=?1",f.message_id).first()).state,'purge');
  await sql("UPDATE task38_files SET retry_at='' WHERE state='purge'").run();
  assert.equal((await purge()).cleaned,1);
  const send = async () => {
    const next = await prepared(host);
    await next.file('start'); await next.part(1); await next.file('complete'); await next.publish(); return next;
  };
  const clear = await send();
  await call(host,'manage',{action:'clear'}); await refresh(host);
  await clear.download(host,403); await clear.publish(410);
  const last = await send();
  await sql("UPDATE task38_rooms SET expires_at='2000-01-01' WHERE id=?1",host.id).run();
  await last.download(host,403);
  await runPrivacyRetentionCleanup({env},{includeLegacyShareSweep:false});
  assert.equal((await storage.list({prefix:'room-files/'})).objects.length,0);
  assert.equal(await (await storage.get('unrelated/control')).text(),'keep');
  console.log('PASS FIFO, clear, tombstone, retained failed deletion, isolated Task30 expiry cleanup');

  host.id = 'r38_' + pgp.randomHex(16);
  host.epoch = 0;
  host.roster = undefined;
  await call(host,'create',{public_key:host.public_key,invite:pgp.randomHex(32),name:'A',title:'清理',secure:false,minutes:20,max_messages:10},201);
  await refresh(host);
  const retained = await send();
  const interrupted = await prepared(host);
  await interrupted.file('start'); await interrupted.part(1);
  await sql("UPDATE task14_metadata SET value='disabled' WHERE key='room_files'").run();
  await retained.download(host,503);
  await interrupted.file('complete',503);
  await call(host,'send',await pgp.seal(host,host.key,host.roster,pgp.randomHex(16),'text while files disabled'));
  assert.equal((await refresh(host)).files,false);
  await sql("UPDATE task14_metadata SET value='openpgp-v1' WHERE key='room_files'").run();
  await retained.download(host);
  await executeAccountErasure(db,storage,{id:'roomhost38'});
  assert.equal((await retained.download(host,403)).code, 'account_deleted');
  assert.equal((await sql("SELECT count(*) AS n FROM task38_files WHERE room_id=?1 AND state='purge'",host.id).first()).n,2);
  await runPrivacyRetentionCleanup({env},{includeLegacyShareSweep:false});
  assert.equal((await storage.list({prefix:'room-files/'})).objects.length,0);
  assert.equal(await (await storage.get('unrelated/control')).text(),'keep');
  console.log('PASS independent rollback, text continuity, account erasure and scheduled purge');
} finally {
  await close();
}
