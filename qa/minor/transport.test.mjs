import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveFiles} from '../../js/tools/room-files.js';
import {liveTransport} from '../../js/tools/room-live.js';

test('valid slow file frames extend the window, duplicates and wrong senders cannot',async t=>{
  t.mock.timers.enable({apis:['setTimeout','Date']});
  t.mock.method(performance,'now',()=>Date.now());
  const frame=16384-88, id='b'.repeat(32);
  const requests=[];
  const state={
    room:{files:true}, device:{epoch:7}, roster:new Map([['sender',{}]]),
    view:new Map([[id,{file:{encrypted:frame+1},member_id:'sender',epoch:7}]]),
    live:{online:()=>true,direct:()=>false,async command(peer,data){requests.push(data)}},
    pgp:{async openFile(key,peer,info,blob){return blob}}
  };
  const files=liveFiles(state,{valid:()=>true,ui:x=>x,transfers(){}});
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  let finished=files.downloadFile(id,new AbortController(),()=>{});
  await flush();
  t.mock.timers.tick(5100);
  files.chunk('sender',id,0,new Uint8Array(frame));
  t.mock.timers.tick(4900);
  files.chunk('sender',id,frame,new Uint8Array([42]));
  assert.equal((await finished).size,frame+1);
  assert.equal(requests.length,1);
  const controller=new AbortController();
  finished=files.downloadFile(id,controller,()=>{});
  await flush();
  files.chunk('sender',id,0,new Uint8Array(frame));
  t.mock.timers.tick(5500);
  files.chunk('sender',id,0,new Uint8Array(frame));
  files.chunk('other',id,frame,new Uint8Array([1]));
  t.mock.timers.tick(501);
  await flush();
  assert.equal(requests.length,3);
  controller.abort();
  await assert.rejects(finished);
});

test('offline cancels scheduled retry, network return coalesces dials and probes stale sockets',async t=>{
  t.mock.timers.enable({apis:['setTimeout','setInterval']});
  const sockets=[];
  const saved=Object.getOwnPropertyDescriptors(globalThis);
  const originals=['window','document','location','WebSocket'];
  t.after(()=>{
    for(const key of originals) {
      if(saved[key]) Object.defineProperty(globalThis,key,saved[key]); else delete globalThis[key];
    }
    delete navigator.onLine;
  });
  globalThis.window=new EventTarget();
  globalThis.document=new EventTarget();
  globalThis.location=new URL('https://local.invalid');
  Object.defineProperty(navigator,'onLine',{value:true,configurable:true});
  let revision=0;
  const device={id:'r38_'+'a'.repeat(32),member_id:'b'.repeat(32),epoch:0};
  globalThis.WebSocket=class {
    readyState=1; bufferedAmount=0; probes=0;
    constructor(){sockets.push(this);queueMicrotask(()=>this.onopen())}
    send(data){
      if(data==='?')this.probes++;
      if(data==='ticket')this.onmessage({data:JSON.stringify({kind:'roster',room:{id:device.id,epoch:++revision,
        members:[],expires_at:new Date(Date.now()+120000).toISOString()}})});
    }
    close(code){this.readyState=3;this.onclose({code})}
  };
  const transport=liveTransport({device,valid:()=>true,pgp:{verifyRoster:async()=>new Map()},
    post:async()=>({ok:true,ticket:'ticket'}),rosterChanged(){},reset(){},changed(){},closed(){}});
  await transport.start({action:'create',privacy:true});
  t.after(()=>transport.stop());
  sockets[0].close(4000);
  window.dispatchEvent(new Event('offline'));
  t.mock.timers.tick(2000);
  assert.equal(sockets.length,1);
  for(let i=0;i<3;i++) window.dispatchEvent(new Event('online'));
  t.mock.timers.tick(320);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(sockets.length,2);
  assert.ok(transport.online());
  window.dispatchEvent(new Event('online'));
  assert.equal(sockets[1].probes,0);
  t.mock.timers.tick(1100);
  assert.equal(sockets[1].probes,1);
  t.mock.timers.tick(3901);
  assert.equal(sockets[1].readyState,3);
  assert.equal(transport.online(),false);
});
