import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import * as pgp from '../../js/tools/room-crypto.js';
import {liveTransport} from '../../js/tools/room-live.js';

test('receipts follow signature verification and successful local delivery, even on replay', async t=>{
  const id='r38_'+pgp.randomHex(16);
  const a={id,...await pgp.device()}, b={id,...await pgp.device()};
  const host=await pgp.unlock(a), key=await pgp.unlock(b);
  const {fragment}=await pgp.invitation(id,host);
  Object.assign(b,await pgp.enroll(b,fragment));
  const room={id,owner_id:a.member_id,epoch:31,privacy:true,expires_at:new Date(Date.now()+90000).toISOString(),
    members:[a,b].map(({member_id,public_key,proof})=>({member_id,public_key,proof,privacy:true}))};
  const roster=await pgp.verifyRoster(b,room);
  const outbound=[];
  let socket,notifications=0,delivered=0,blocked=false;
  class LocalSocket {
    constructor(){
      socket=this;
      this.readyState=1;
      queueMicrotask(()=>this.onopen());
    }
    send(str){
      if(str==='fixture')queueMicrotask(()=>this.inbound({kind:'roster',room}));
      else if(str!=='+')outbound.push(JSON.parse(str));
    }
    inbound(body){ this.onmessage({data:JSON.stringify(body)}); }
    close(){this.readyState=3;}
  }
  const globals={window:new EventTarget(),document:new EventTarget(),location:{origin:'https://fixture.invalid',protocol:'https:'},WebSocket:LocalSocket,navigator:{onLine:true,userAgent:'Node.js fixture'}};
  for (const [name,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>previous?Object.defineProperty(globalThis,name,previous):delete globalThis[name]);
  }
  const transport=liveTransport({device:b,pgp,key,post:async()=>({ok:true,ticket:'fixture'}),
    valid:()=>true,rosterChanged:()=>{},changed:e=>{if(e==='invalid')notifications++},
    message:()=>{if(blocked)throw Error('not accepted');delivered++},closed:()=>{},reset:()=>{}});
  const until=async fn=>{
    const stop=Date.now()+3000;
    while(!fn() && Date.now()<stop)await delay(5);
    assert.ok(fn());
  };
  try{
    await transport.start({privacy:true,action:'join'});
    const make=async purpose=>({...await pgp.seal({...a,epoch:31},host,roster,pgp.randomHex(16),'fixture',undefined,purpose),kind:'data',member_id:a.member_id});
    const row=await make('text-v1');
    socket.inbound(row);
    await until(()=>outbound.length===1);
    socket.inbound({...row,ciphertext:'invalid'});
    await until(()=>notifications===1);
    assert.equal(outbound.length,1);
    socket.inbound(row);
    await until(()=>outbound.length===2);
    assert.equal(delivered,1);
    const receipt=await pgp.open(a,host,roster,{...outbound[1],member_id:b.member_id},'control-v1:'+a.member_id);
    assert.equal(JSON.parse(receipt).ack,row.message_id);
    const misdirected=await make('signal-v1:'+a.member_id);
    socket.inbound({...misdirected,kind:'signal'});
    await until(()=>notifications===2);
    blocked=true;
    const refused=await make('text-v1');
    socket.inbound(refused);
    socket.inbound(refused);
    await until(()=>notifications===4);
    assert.equal(outbound.length,2);
    blocked=false;
    socket.inbound({...row,epoch:30});
    socket.inbound(refused);
    await until(()=>outbound.length===3);
    assert.equal(delivered,2);
    assert.equal(notifications,4);
  }finally{transport.stop();}
});
