import assert from 'node:assert/strict';
import { fixture } from './task38/fixture.mjs';
import * as pgp from '../js/tools/room-crypto.js';

import { guestSession } from '../functions/_lib/task76-guest.mjs';
const { env, db, origin, close } = await fixture();
env.D1_RATE_LIMIT_ENABLED = 'false';
env.TASK76_GUEST='1';
env.TASK76_SECRET=crypto.randomUUID();
const guest=await guestSession({env,request:new Request(origin)},true);
const storage = env.WYJ_STORAGE;
const sql = (q,...args) => db.prepare(q).bind(...args);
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
  headers['CF-Connecting-IP']='192.0.2.8'; if (d === host) headers.Cookie=guest.cookie.split(';')[0];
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
try {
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
  const f = await prepared(peer);
  await f.file('start');
  await f.part(1);
  await f.file('complete');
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
  const receipt={message_id:f.message_id,action:'received'};
  await call(peer,'file',receipt,400);
  await call(late,'file',receipt,400);
  await call(host,'file',receipt);
  await f.download(host,403);
  assert.equal(await storage.head(obj.key),null);
  console.log('PASS guest room attachment encryption, access control, acknowledgement and deletion');
} finally { await close(); }
