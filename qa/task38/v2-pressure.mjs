import assert from 'node:assert/strict';
import {LiveRooms} from '../../cloudflare/task38-live.mjs';
import * as pgp from '../../js/tools/room-crypto.js';

assert.equal(typeof global.gc,'function','Run node --expose-gc');
const id='r38_'+pgp.randomHex(16);
const invite=pgp.randomHex(32);
const devices=await Promise.all(Array.from({length:9},async()=>{
  const {member_id,public_key,fingerprint,token}=await pgp.device();
  return {member_id,public_key,fingerprint,token,privacy:true,account:''};
}));
const realNow=Date.now;
let now=realNow(), slowDrops=0, reconnects=0, maxFlight=0, relayed=0;
const live=new LiveRooms();
const samples=[];
const sample=()=>{global.gc();samples.push(Math.round(process.memoryUsage().heapUsed/1024));};
const word=new TextEncoder();
function connect(i,fields={}){
  const member=devices[i];
  const s={send(data){if(data instanceof ArrayBuffer)relayed+=data.byteLength;},close(code){if(code===4008)slowDrops++;this.closed=code;}};
  live.attach(s,live.reserve({id,member,invite,...fields}).ticket);
  return s;
}
function drain(){
  for(const [s,p] of live.sockets){
    while(p.flight.length) live.receive(s,'+');
    assert.equal(p.bytes,0);
  }
}
function frame(sender,recipient) {
  // Synthetic fixed-size binary load, no real files or protocol secrets.
  const data=new Uint8Array(16384);
  const room=live.rooms.get(id);
  data.set(word.encode(devices[recipient].member_id+room.epoch.toString(16).padStart(16,'0')+'a'.repeat(40)));
  live.receive(sender,data.buffer);
}
try{
  Date.now=()=>now;
  const create={id,invite,recovery:true,files:true,expires_at:new Date(now+13*3600000).toISOString()};
  const sockets=[connect(0,{create})];
  for(let i=1;i<8;i++)sockets.push(connect(i));
  assert.throws(()=>connect(8));
  drain();
  sample();
  for(let step=1;step<=4320;step++){
    now+=10000;
    for(let i=0;i<8;i++){
      live.receive(sockets[i],'?');
      if(step%6===0)assert.ok(live.reserve({id,member:devices[i],resume:'refresh'}).renewed);
    }
    drain();
    if(step%4===0){
      live.detach(sockets[0],4000);
      assert.ok(live.rooms.get(id).pausedUntil>now);
      drain();
      sockets[0]=connect(0,{resume:'resume'});
      reconnects++;
      drain();
    }
    if(step%12===0){
      for(let j=0;j<65;j++){
        frame(sockets[1],7);
        maxFlight=Math.max(maxFlight,live.sockets.get(sockets[7])?.bytes||0);
      }
      assert.equal(sockets[7].closed,4008);
      sockets[7]=connect(7);
      drain();
    }
    for(let i=0;i<8;i++)frame(sockets[i],(i+1)%8);
    drain();
    live.tick(now);
    assert.equal(live.sockets.size,8);
    assert.equal(live.rooms.size,1);
    assert.equal(live.tickets.size+live.waiting.size,0);
    if(step%360===0)sample();
  }
  live.receive(sockets[0],JSON.stringify({kind:'manage',action:'close'}));
  assert.equal(live.sockets.size+live.rooms.size+live.tickets.size+live.waiting.size,0);
  assert.equal(slowDrops,360);
  assert.equal(maxFlight,1048576);
  sample();
  console.log(JSON.stringify({simulatedHours:12,devices:8,reconnects,slowDrops,maxFlight,relayed,samples,elapsedMs:realNow()-now+12*3600000}));
}finally{Date.now=realNow;}
