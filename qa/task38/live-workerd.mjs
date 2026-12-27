import assert from 'node:assert/strict';
import {liveFixture} from './live-fixture.mjs';
import * as pgp from '../../js/tools/room-crypto.js';
import {WebSocket} from 'ws';
import {once} from 'node:events';

const site=await liveFixture();
const {origin,db,bucket,cookie}=site;
const path=()=>site.origin+'/api/temporary/room/live';
const host=await pgp.device();
const id='r38_00'+pgp.randomHex(15);
const {invite}=await pgp.invitation(id,await pgp.unlock(host));
const auth={id,protocol:'openpgp-v1',member_id:host.member_id,token:host.token};
async function post(input,status=200) {
  const response=await fetch(path(),{method:'POST',headers:{Origin:site.origin,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({...auth,...input})});
  const data=await response.json();
  assert.equal(response.status,status,data.code);
  return data;
}
let ws;
try{
  const create={action:'create',name:'synthetic',public_key:host.public_key,privacy:false,invite,password:'',title:'test',secure:false,minutes:10};
  await post({...create,protocol:'legacy'},400);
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
  assert.ok((await post({action:'refresh'})).renewed);
  ws.terminate();
  await new Promise(resolve=>setTimeout(resolve,200));
  await post({action:'resume'},403);
  // Simulate abrupt worker runtime replacement with the same fixture D1/R2.
  const booked=await post(create);
  ws=new WebSocket(path().replace('http','ws'),'aeris.live.v1.00',{origin,handshakeTimeout:5000});
  await once(ws,'open');
  ws.send(booked.ticket);
  await once(ws,'message',{signal:AbortSignal.timeout(5000)});
  ws.send('+');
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
  for(const table of ['task38_rooms','task38_members','task38_messages','task38_files','task38_file_parts','task14_room_messages','task14_shares','task76_rooms']){
    assert.equal((await site.db.prepare('SELECT COUNT(*) AS n FROM '+table).first()).n,0,table);
  }
  assert.equal((await site.bucket.list()).objects.length,0);
  console.log('PASS local workerd admission, upgrade, invalid versions, disconnect, runtime replacement, D1/R2 empty');
}finally{ws?.terminate();await site.close()}
