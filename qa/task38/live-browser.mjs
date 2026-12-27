import assert from 'node:assert/strict';
import {chromium,firefox,webkit} from 'playwright';
import {liveFixture} from './live-fixture.mjs';
import {performance} from 'node:perf_hooks';
const engine=process.argv[2]||'chromium';
const privacy=process.argv[3]==='relay';
const fallback=process.argv[3]==='fallback';
const browser=await ({chromium,chrome:chromium,msedge:chromium,firefox,webkit})[engine].launch(
  ['firefox','webkit'].includes(engine)?{}:{channel:engine==='msedge'?'msedge':'chrome'});
const site=await liveFixture(true);
const errors=[];
const sizes=[];
const metrics={engine,privacy};
async function device(owner) {
  const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844}});
  if(owner)await context.addCookies([{name:site.cookie.split('=')[0],value:site.cookie.split('=')[1],url:site.origin,secure:true}]);
  const p=await context.newPage();
  p.on("response",r=>{if(!r.ok())console.warn(r.status(),new URL(r.url()).pathname)});
  p.on('requestfailed',r=>console.warn(new URL(r.url()).pathname,r.failure().errorText));
  p.on('pageerror',e=>errors.push(e.name));
  p.setDefaultTimeout(14000);
  p.on('websocket',ws=>ws.on('framesent',({payload})=>{
    sizes.push(Buffer.byteLength(payload));
    if(String(payload).includes('live-marker'))errors.push('plaintext');
  }));
  await p.goto(site.origin+'/probe');
  await p.evaluate(async({owner,privacy})=>{
    window.rtcCount=0;
    if (window.RTCPeerConnection) {
      const Native=RTCPeerConnection;
      window.RTCPeerConnection=class extends Native {constructor(...args){super(...args);window.rtcCount++}};
    }
    const {createRoomClient}=await import('/js/tools/room-client.js');
    async function api(path,body) {
      const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
      const data=await r.json();
      if(!r.ok)throw Object.assign(new Error(data.code),{code:data.code,status:r.status});
      return data;
    }
    window.client=createRoomClient({bridge:{trial:owner,api,publicApi:api,isAuthenticated:()=>false},onChange:s=>window.state=s,onTransfers:j=>window.jobs=j});
    if(owner)await client.create({title:'test',minutes:10,max_messages:12,name:'host',privacy,password:'test-password'});
  },{owner,privacy:owner&&privacy});
  return p;
}
try {
  const a=await device(true);
  const b=await device(false);
  const link=await a.evaluate(()=>state.inviteLink);
  assert.ok(link);
  const start=performance.now();
  await b.evaluate(link=>client.join({link,name:'peer',password:'test-password'}),link);
  const mode=privacy||fallback?'relay':'direct';
  metrics.rtcSupported=await b.evaluate(()=>typeof RTCPeerConnection==='function');
  if (fallback) await b.waitForTimeout(7500);
  for(const p of [a,b]) await p.waitForFunction(mode=>state.transport===mode && state.members.length===2,mode);
  metrics.joinMs=Math.round(performance.now()-start);
  if(privacy)for(const p of [a,b])assert.equal(await p.evaluate(()=>rtcCount),0);
  const mark=performance.now();
  await a.evaluate(()=>client.send('live-marker'));
  await b.waitForFunction(()=>state.messages.some(m=>m.text==='live-marker'));
  await a.waitForFunction(()=>state.messages.some(m=>m.status==='saved'));
  metrics.receiptMs=Math.round(performance.now()-mark);
  assert.equal(await b.evaluate(()=>state.messages.length),1);
  await b.evaluate(()=>client.send('live-marker-reply'));
  await a.waitForFunction(()=>state.messages.some(m=>m.text==='live-marker-reply'));
  metrics.transport=await b.evaluate(()=>state.transport);
  await a.evaluate(()=>client.manage('close'));
  await b.waitForFunction(()=>state.connection==='closed');
  metrics.sentBytes=sizes.reduce((x,y)=>x+y,0);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(metrics));
}finally{await browser.close();await site.close()}
