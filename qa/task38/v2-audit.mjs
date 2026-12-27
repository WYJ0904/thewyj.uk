import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LiveRooms} from '../../cloudflare/task38-live.mjs';
import * as pgp from '../../js/tools/room-crypto.js';

const id='r38_'+'a'.repeat(32), invite='1'.repeat(64);
const member=c=>({member_id:c.repeat(32),account:'fixture',token:c.repeat(64),fingerprint:c,privacy:true});
const host=member('a'), guest=member('b');
function socket() {
  return {frames:[],send(m){this.frames.push(m)},close(code){this.closed=code;}};
}
function setup(){
  const live=new LiveRooms();
  const create={id,invite,files:true,recovery:true,expires_at:new Date(Date.now()+60000).toISOString()};
  function connect(member,fields){
    const s=socket();
    live.attach(s,live.reserve({id,member,invite,...fields}).ticket);
    live.receive(s,'+');
    return s;
  }
  const a=connect(host,{create}),b=connect(guest);
  live.receive(a,'+');
  return {a,b,live,room:live.rooms.get(id),connect};
}
test('only the newest pending resume can take over the same socket',()=>{
  const {live}=setup();
  const issue=()=>live.reserve({id,member:guest,resume:'resume'}).ticket;
  const stale=issue(),latest=issue();
  live.attach(socket(),latest);
  assert.throws(()=>live.attach(socket(),stale));
  assert.equal(live.sockets.size,2);
});
test('owner revocation immediately removes all pending joins and disallows stale attach',()=>{
  const {a,live}=setup();
  const pending=live.reserve({id,invite,member:member('c')});
  live.receive(a,JSON.stringify({kind:'manage',action:'revoke'}));
  assert.equal(live.tickets.size,0);
  assert.throws(()=>live.attach(socket(),pending.ticket));
});
test('malformed invitation field cannot become room state',()=>{
  const {a,live,room}=setup();
  assert.throws(()=>live.receive(a,JSON.stringify({kind:'manage',action:'invite',invite:['2'.repeat(64)]})));
  assert.equal(room.invite,invite);
});
test('roster rejects a different alleged owner ID even with the pinned owner key',async()=>{
  const device={...await pgp.device(),id};
  device.ownerFingerprint=device.fingerprint;
  const initial={id,epoch:1,owner_id:device.member_id,members:[device]};
  const roster=await pgp.verifyRoster(device,initial);
  const fake={...device,member_id:pgp.randomHex(16)};
  await assert.rejects(pgp.verifyRoster({...device,member_id:fake.member_id},{id,epoch:2,owner_id:fake.member_id,members:[fake]},roster));
});
