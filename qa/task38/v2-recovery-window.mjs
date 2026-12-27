// Local loopback. Mobile browser emulation and an induced WS outage, not a carrier network.
import assert from 'node:assert/strict';
import {chromium,devices} from 'playwright';
import {setTimeout as wait} from 'node:timers/promises';
import {liveFixture} from './live-fixture.mjs';

const site=await liveFixture(false,true,undefined,true,true);
const browser=await chromium.launch({channel:'chrome'});
let phase='start';
async function open(owner,strict){
  const ctx=await browser.newContext(owner?devices['Pixel 7']:{});
  if(owner)await ctx.addCookies([{name:site.cookie.split('=')[0],value:site.cookie.split('=')[1],domain:'127.0.0.1',path:'/',secure:true}]);
  const p=await ctx.newPage();
  p.setDefaultTimeout(12500);
  await p.goto(site.origin+'/probe');
  await p.evaluate(async({owner,strict})=>{
    const WS=WebSocket;
    window.WebSocket=class extends WS{constructor(...args){super(...args);window.socket=this;}};
    const {createRoomClient}=await import('/js/tools/room-client.js');
    async function api(path,body){
      const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
      const data=await r.json();
      if(!r.ok)throw Object.assign(Error(data.code),{status:r.status,code:data.code});
      return data;
    }
    window.client=createRoomClient({bridge:{trial:owner,isAuthenticated:()=>false,publicApi:api},onChange:s=>{window.state=s;}});
    if(owner)await client.create({title:'test',name:'test',privacy:!strict,strict,minutes:10,max_messages:12});
  },{owner,strict});
  return p;
}
async function message(sender,receiver,tag){
  const text=tag.repeat(1024);
  await sender.evaluate(t=>client.send(t),text);
  for(const p of [sender,receiver])assert.equal(await p.evaluate(t=>state.messages.filter(m=>m.text===t&&m.status==='saved').length,text),1);
}
async function run(seconds){
  const strict=seconds===18;
  const before=site.counts['/in/content']||0;
  phase='open';
  const a=await open(true,strict),b=await open(false,strict);
  phase='join';
  await b.evaluate(({link,strict})=>client.join({link,name:'peer',strict}),{link:await a.evaluate(()=>state.inviteLink),strict});
  const settle=()=>Promise.all([a,b].map(p=>p.waitForFunction(route=>state.connection==='online'&&state.members.length===2&&state.transport===route,strict?'direct':'relay')));
  await settle();
  phase='exchange';
  await message(a,b,'a');
  if(seconds===5){
    const cdp=await a.context().newCDPSession(a);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:120,downloadThroughput:524288,uploadThroughput:262144,connectionType:'cellular3g'});
    await b.evaluate(()=>client.queueFiles([{file:new File([new Uint8Array(1048576).fill(37)],'fixture.bin'),thumb:''}],''));
    await a.waitForFunction(()=>state.messages.some(m=>m.file));
    assert.ok(await a.evaluate(async()=>{
      const data=await client.downloadFile(state.messages.find(m=>m.file).message_id,new AbortController(),()=>{});
      return data.size===1048576 && new Uint8Array(await data.arrayBuffer()).every(n=>n===37);
    }));
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1,connectionType:'wifi'});
  }
  phase='suspend';
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  let intercepted=0;
  await a.route('**/api/temporary/room/live',async r=>{intercepted++;await gate;await r.continue()});
  await a.evaluate(()=>socket.close(4000));
  await b.waitForFunction(()=>state.connection==='offline');
  const start=performance.now();
  const rejected=await b.evaluate(()=>client.send('blocked').then(()=>false,()=>true));
  assert.equal(rejected,true);
  await wait(Math.max(0,seconds*1000-(performance.now()-start)));
  phase='resume';
  release();
  assert.ok(intercepted>0);
  if(seconds<20){
    await settle();
    await message(b,a,'b');
    await a.evaluate(()=>client.manage('close'));
  } else {
    await a.waitForFunction(()=>state.connection==='closed');
    assert.equal(await a.evaluate(()=>client.send('blocked').then(()=>false,()=>true)),true);
  }
  await b.waitForFunction(()=>state.connection==='closed');
  const content=(site.counts['/in/content']||0)-before;
  if(strict)assert.equal(content,0);
  assert.equal(site.writes(),0);
  console.log(JSON.stringify({seconds,strict,intercepted,rejected,restored:seconds<20,closed:true,content,writes:site.writes(),fileBytes:seconds===5?1048576:0}));
  for(const p of [a,b])await p.context().close();
}
try{
  for(const sec of [5,18,22])await run(sec);
}catch(e){
  console.error(phase,e.name,e.message.match(/\b[a-z]+_[a-z_]+\b/)?.[0]||'',e.stack.split('\n').find(x=>x.includes('v2-recovery-window'))?.split('mjs:').pop());
  process.exitCode=1;
}finally{await browser.close();await site.close()}
