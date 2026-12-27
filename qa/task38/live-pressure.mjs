import { test } from 'node:test';
import assert from 'node:assert/strict';
import {LiveRooms} from '../../cloudflare/task38-live.mjs';
import * as pgp from '../../js/tools/room-crypto.js';
import {encryptionFingerprint} from '../../functions/_lib/task38-envelope.mjs';

const id='r38_'+pgp.randomHex(16);
const invite=pgp.randomHex(32);
const meta={id,invite,files:true,expires_at:new Date(Date.now()+600000).toISOString()};
async function make() {
  const device={...await pgp.device(),id};
  const member={member_id:device.member_id,public_key:device.public_key,
    fingerprint:await encryptionFingerprint(device.public_key),account:'test',token:pgp.randomHex(32)};
  const key=await pgp.unlock(device);
  return {device,member,key};
}
const a=await make(), b=await make();
function setup(){
  const live=new LiveRooms();
  const sockets=[a,b].map(({member},i)=>{
    const socket={close(code){this.closed=code;},send(data){this.last=data;}};
    live.attach(socket,live.reserve({id,member,invite,create:i?null:meta}).ticket);
    return socket;
  });
  return {live,sockets,room:live.rooms.get(id)};
}
test('no retained frame, no offline delivery or reattachment after restart',async()=>{
  const {live,room,sockets:[host,peer]}=setup();
  const roster=new Map([a,b].map(x=>[x.member.member_id,{key:x.key.toPublic()}]));
  const row=await pgp.seal({...a.device,epoch:room.epoch},a.key,roster,pgp.randomHex(16),'synthetic marker');
  live.receive(host,JSON.stringify({...row,to:b.member.member_id,kind:'data',member_id:b.member.member_id}));
  const frame=JSON.parse(peer.last);
  assert.equal(frame.member_id,a.member.member_id);
  assert.equal(await pgp.open(b.device,b.key,roster,frame),'synthetic marker');
  for (const p of live.sockets.values()) {
    assert.deepEqual(Object.keys(p.flight.at(-1)).sort(),['size','time']);
    assert.ok(!JSON.stringify(p.flight).includes(row.ciphertext));
  }
  const slot=live.reserve({id,member:b.member,resume:'resume'});
  assert.throws(()=>new LiveRooms().attach({},slot.ticket));
  live.tick(Date.now()+9000);
  assert.equal(live.rooms.size,0);
  assert.equal(live.sockets.size,0);
  assert.equal(live.tickets.size,0);
});
test('slow receiver is isolated before further buffering',()=>{
  const {live,room,sockets:[host,peer]}=setup();
  const head=b.member.member_id+room.epoch.toString(16).padStart(16,'0')+'a'.repeat(40);
  for(let i=0;i<68;i++){
    const packet=new Uint8Array(16384);
    packet.set(new TextEncoder().encode(head));
    live.receive(host,packet.buffer);
  }
  assert.equal(peer.closed,4008);
  assert.equal(live.sockets.size,1);
  assert.ok(live.sockets.has(host));
});
test('wrong account or token cannot resume, revocation cancels a pending join',async()=>{
  const {live,sockets:[host]}=setup();
  for (const change of [{account:'wrong'},{token:'0'.repeat(64)}])
    assert.throws(()=>live.reserve({id,member:{...b.member,...change},resume:'resume'}));
  const c=await make();
  const {ticket}=live.reserve({id,member:c.member,invite});
  live.receive(host,JSON.stringify({kind:'manage',action:'revoke'}));
  assert.throws(()=>live.attach({},ticket));
  assert.equal(live.sockets.size,2);
});
test('guest sponsorship and challenge capacity count pending reservations',()=>{
  const live=new LiveRooms();
  function book(){
    const id='r38_00'+pgp.randomHex(15);
    live.reserve({id,member:a.member,invite,create:{...meta,id,sponsor:'one'}});
  }
  for(let i=0;i<4;i++)book();
  assert.throws(book);
  live.tick(Date.now()+11000);
  assert.equal(live.tickets.size,0);
  book();
});
