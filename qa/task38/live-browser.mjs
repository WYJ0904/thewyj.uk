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
  const member=owner && Number(process.argv[4])>=95;
  if(member)await context.setExtraHTTPHeaders({"X-Session-Token":site.token});
  if(owner && !member)await context.addCookies([{name:site.cookie.split('=')[0],value:site.cookie.split('=')[1],url:site.origin,secure:true}]);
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
  await p.evaluate(async({owner,privacy,member})=>{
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
    window.client=createRoomClient({bridge:{trial:owner&&!member,api,publicApi:api,isAuthenticated:()=>member,accountId:()=>"fixture-live-38"},onChange:s=>window.state=s,onTransfers:j=>window.jobs=j});
    if(owner)await client.create({title:'test',minutes:10,max_messages:12,name:'host',privacy,password:'test-password'});
  },{owner,member,privacy:owner&&privacy});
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
  const mib=Number(process.argv[4]);
  if (mib) {
    const size=mib*1048576+(mib===128?0:13);
    const t=performance.now();
    const before=sizes.reduce((x,y)=>x+y,0);
    const meter = async p=>p.evaluate(()=>{
      window.largest=0;
      const read=Blob.prototype.arrayBuffer;
      Blob.prototype.arrayBuffer=function() {
        window.largest=Math.max(window.largest,this.size);
        if(this.size>8388608) throw Error('unbounded read');
        return read.call(this);
      };
      window.peak=0;
      setInterval(()=>window.peak=Math.max(window.peak,performance.memory?.usedJSHeapSize||0),50);
    });
    await meter(a);await meter(b);
    await a.evaluate(size=>{
      const part=new Blob([new Uint8Array(1048576).fill(77)]);
      const file=new File([...Array(Math.floor(size/part.size)).fill(part),part.slice(0,size%part.size)],'live-marker.bin');
      client.queueFiles([{file,thumb:''},{file:new File(['abc'],'live-marker.txt'),thumb:''}],'live-marker-caption');
    },size);
    await b.waitForFunction(()=>state.messages.filter(m=>m.file).length===2,null,{timeout:60000});
    metrics.prepareMs=Math.round(performance.now()-t);
    const elapsed=performance.now();
    const actual=await b.evaluate(async()=>{
      const offers=state.messages.filter(m=>m.file);
      const result=await Promise.all(offers.map(async({message_id,file})=>{
        const controller=new AbortController();
        let paused=false,resumed=false;
        const data=await client.downloadFile(message_id,controller,(_phase,fraction)=>{
          if (file.size>1048576 && !paused && fraction>0 && fraction<1) {
            paused=true;
            client.pauseDownload(message_id,true);
            setTimeout(()=>{resumed=true;client.pauseDownload(message_id,false)},200);
          }
        });
        if(file.size>1048576 && (!paused || !resumed)) throw Error('pause did not complete');
        if(file.size===3) { if(await data.text()!=='abc')throw Error('invalid small file'); }
        else {
          for(let i=0;i<data.size;i+=1048576) {
            const part=new Uint8Array(await data.slice(i,i+1048576).arrayBuffer());
            if(part.some(b=>b!==77))throw Error('bad bytes');
          }
        }
        return data.size;
      }));
      return result;
    });
    assert.deepEqual(actual.sort((x,y)=>x-y),[3,size]);
    metrics.fileBytes=size;
    metrics.fetchVerifyMs=Math.round(performance.now()-elapsed);
    metrics.fileSocketBytes=sizes.reduce((x,y)=>x+y,0)-before;
    metrics.memory=await Promise.all([a,b].map(p=>p.evaluate(()=>({largest,peak}))));
    assert.equal((await site.bucket.list()).objects.length,0);
    for(const table of ['task38_rooms','task38_members','task38_messages','task38_files','task38_file_parts','task14_room_messages','task14_shares','task76_rooms'])
      assert.equal((await site.db.prepare('SELECT COUNT(*) AS n FROM '+table).first()).n,0,table);
  }
  await a.evaluate(()=>client.manage('close'));
  await b.waitForFunction(()=>state.connection==='closed');
  metrics.sentBytes=sizes.reduce((x,y)=>x+y,0);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(metrics));
}finally{await browser.close();await site.close()}
