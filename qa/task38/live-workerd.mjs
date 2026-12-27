import assert from 'node:assert/strict';
import {liveFixture} from './live-fixture.mjs';
import * as pgp from '../../js/tools/room-crypto.js';
import {WebSocket} from 'ws';
import {once} from 'node:events';

const split=process.argv.includes('--split');
const site=await liveFixture(false,true,undefined,split);
const password=crypto.randomUUID();
const {origin,cookie}=site;
const path=()=>site.origin+'/api/temporary/room/live';
const host=await pgp.device();
const id='r38_00'+pgp.randomHex(15);
const {invite,fragment}=await pgp.invitation(id,await pgp.unlock(host));
const auth={id,protocol:'openpgp-v1',member_id:host.member_id,token:host.token};
async function post(input,status=200,session=cookie) {
  const response=await fetch(path(),{method:'POST',headers:{Origin:site.origin,Cookie:session,'Content-Type':'application/json'},body:JSON.stringify({...auth,...input})});
  const data=await response.json();
  assert.equal(response.status,status,data.code);
  return data;
}
let ws,other;
async function exchange() {
  const peer={...await pgp.device(),id};
  const {proof}=await pgp.enroll(peer,fragment);
  const creds={member_id:peer.member_id,token:peer.token,action:'join',name:'synthetic-2',
    public_key:peer.public_key,privacy:true,invite,proof,password};
  await post({...creds,invite:pgp.randomHex(32)},403);
  await post({...creds,password:'invalid-fixture'},403);
  const slot=await post(creds);
  other=new WebSocket(path().replace('http','ws'),'aeris.live.v1.00',{origin,handshakeTimeout:5000});
  await once(other,'open');
  const receive=socket=>once(socket,'message',{signal:AbortSignal.timeout(5000)}).then(([data])=>{
    socket.send('+');
    return JSON.parse(data);
  });
  const updated=receive(ws);
  const directory=receive(other);
  other.send(slot.ticket);
  const {room}=await updated;
  assert.equal((await directory).room.epoch,room.epoch);
  const device={...host,id,ownerFingerprint:host.fingerprint,epoch:room.epoch};
  const roster=await pgp.verifyRoster(device,room);
  const marker='synthetic-'+pgp.randomHex(16);
  const row=await pgp.seal(device,await pgp.unlock(host),roster,pgp.randomHex(16),marker);
  const incoming=receive(other);
  ws.send(JSON.stringify({...row,kind:'data',to:peer.member_id}));
  const frame=await incoming;
  assert.ok(!frame.ciphertext.includes(marker));
  assert.equal(await pgp.open(peer,await pgp.unlock(peer),roster,frame),marker);
}
async function empty(){
  for (const table of ['task38_rooms','task38_members','task38_messages','task38_files','task38_file_parts','task14_room_messages','task14_shares','task76_rooms','task33_idempotency_records']) {
    assert.equal((await site.db.prepare('SELECT COUNT(*) AS n FROM '+table).first()).n,0,table);
  }
  assert.equal((await site.bucket.list()).objects.length,0);
  assert.equal(site.writes(),0);
}
try{
  const create={action:'create',name:'synthetic',public_key:host.public_key,privacy:false,invite,password,title:'test',secure:false,minutes:10};
  await post({...create,protocol:'legacy'},400);
  await post({...create,policy:'direct-v1',privacy:true},400);
  await post({...create,policy:'unknown'},400);
  await post({...create,content:'test'},400);
  const {ticket}=await post(create);
  ws=new WebSocket(path().replace('http','ws'),'aeris.live.v1.00',{origin,handshakeTimeout:5000});
  await once(ws,'open');
  ws.send(ticket);
  const [payload]=await once(ws,'message',{signal:AbortSignal.timeout(4000)});
  const {room}=JSON.parse(payload);
  assert.equal(room.owner_id,host.member_id);
  assert.equal(room.files,true);
  ws.send('+');
  await post({action:'resume'},403,'');
  await post({action:'refresh'},403,'');
  await post({action:'refresh',policy:'direct-v1'},403);
  assert.ok((await post({action:'refresh'})).renewed);
  await exchange();
  await empty();
  ws.terminate();
  await new Promise(resolve=>setTimeout(resolve,200));
  await post({action:'resume'},403);
  await empty();
  // Simulate abrupt worker runtime replacement with the same fixture D1/R2.
  const booked=await post(create);
  ws=new WebSocket(path().replace('http','ws'),'aeris.live.v1.00',{origin,handshakeTimeout:5000});
  await once(ws,'open');
  ws.send(booked.ticket);
  await once(ws,'message',{signal:AbortSignal.timeout(5000)});
  ws.send('+');
  await exchange();
  const {ticket:stale}=await post({action:'resume'});
  assert.ok(stale);
  const prior=(await site.db.prepare('SELECT COUNT(*) AS n FROM task76_sessions').first()).n;
  assert.ok(prior);
  await site.restart();
  assert.equal((await site.db.prepare('SELECT COUNT(*) AS n FROM task76_sessions').first()).n,prior);
  await post({action:'resume'},403);
  const invalid=new WebSocket(path().replace('http','ws'),'aeris.live.v1.00',{origin:site.origin,handshakeTimeout:5000});
  await once(invalid,'open');
  invalid.send(stale);
  const [code]=await once(invalid,'close',{signal:AbortSignal.timeout(6000)});
  assert.equal(code,4003);
  await empty();
  console.log(split?'split':'combined','PASS local workerd admission, upgrade, invalid versions, disconnect, runtime replacement, D1/R2 empty');
}finally{other?.terminate();ws?.terminate();await site.close()}
