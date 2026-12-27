import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as cryptoRoom from '../../js/tools/room-crypto.js';
import { LiveRooms } from '../../cloudflare/task38-live.mjs';

const id = 'r38_' + cryptoRoom.randomHex(16);
const owner = { member_id:'a'.repeat(32), name:'a', fingerprint:'a', privacy:false };
const peer = { member_id:'b'.repeat(32), name:'b', fingerprint:'b', privacy:true };
const invite = '1'.repeat(64);
const meta = {id,invite,expires_at:new Date(Date.now()+60000).toISOString(),files:true,max_messages:10};
function socket() {
  return { sent:[], send(data){this.sent.push(data)}, close(code){this.closed=code} };
}
function connect(live, member, create = false) {
  const s = socket();
  const {ticket} = live.reserve({id, member, invite, create: create ? meta : null});
  assert.ok(ticket);
  live.attach(s,ticket);
  assert.throws(()=>live.attach(socket(),ticket));
  return s;
}
test('identity, expiry, leave, destruction and restart are memory only', async () => {
  const live = new LiveRooms();
  const a = connect(live,owner,true);
  const b = connect(live,peer);
  assert.throws(()=>live.reserve({id,member:peer,invite}));
  const room = live.rooms.get(id);
  assert.equal(room.members.size,2);
  const first = room.epoch;
  live.receive(b,JSON.stringify({kind:'manage',action:'close'}));
  assert.equal(room.members.size,2);
  live.detach(b);
  assert.equal(room.members.size,1);
  assert.ok(room.epoch>first);
  assert.throws(()=>live.reserve({id,member:peer,invite:'0'.repeat(64)}));
  const restarted = new LiveRooms();
  assert.throws(()=>restarted.reserve({id,member:peer,invite}));
  live.receive(a,JSON.stringify({kind:'manage',action:'close'}));
  assert.equal(live.rooms.size,0);
  assert.equal(live.sockets.size,0);
  assert.equal(live.tickets.size,0);
  const c = connect(live,owner,true);
  live.tick(Date.now()+61000);
  assert.equal(live.rooms.size,0);
  assert.ok(c.closed);
});
test('relay has no storage, logging, queues or hibernation dependencies', async () => {
  const source = await readFile('cloudflare/task38-live.mjs','utf8');
  assert.doesNotMatch(source,/\.storage\b|\.put\(|\.prepare\(|\.log\(|console\.|serializeAttachment|acceptWebSocket|node:|\.waitUntil\(/);
  const live = new LiveRooms();
  const a = connect(live,owner,true);
  const b = connect(live,peer);
  const room = live.rooms.get(id);
  const frame = {kind:'data',to:peer.member_id,epoch:room.epoch,message_id:'f'.repeat(32),ciphertext:'synthetic plaintext'};
  const before = b.sent.length;
  assert.throws(()=>live.receive(a,JSON.stringify(frame)));
  assert.equal(b.sent.length,before);
  live.detach(a);
  assert.equal(live.rooms.size,0);
  assert.equal(live.sockets.size,0);
});

test('direct-only coordinator rejects incompatible admission, renewal and all content frames',()=>{
  const live=new LiveRooms();
  const host={...owner,policy:'direct-v1'};
  const guest={...peer,privacy:false,policy:'direct-v1'};
  const a=connect(live,host,true);
  assert.throws(()=>connect(live,peer));
  assert.throws(()=>connect(live,{...guest,privacy:true}));
  assert.throws(()=>live.reserve({id,member:owner,resume:'refresh'}));
  assert.ok(live.reserve({id,member:host,resume:'refresh'}).renewed);
  const b=connect(live,guest);
  const {room}=JSON.parse(b.sent.at(-1));
  assert.equal(room.policy,'direct-v1');
  const before=b.sent.length;
  for(const kind of ['data','clip','control']){
    const frame={kind,to:guest.member_id,epoch:room.epoch,message_id:'f'.repeat(32)};
    assert.throws(()=>live.receive(a,JSON.stringify(frame)),/room_input_invalid/);
  }
  const header=guest.member_id+room.epoch.toString(16).padStart(16,'0')+'f'.repeat(32)+'00000000';
  assert.throws(()=>live.receive(a,new TextEncoder().encode(header+'x').buffer));
  assert.equal(b.sent.length,before);
  live.detach(a);
});
