import assert from 'node:assert/strict';
import {chromium,firefox,webkit} from 'playwright';
import {liveFixture} from './live-fixture.mjs';
import {performance} from 'node:perf_hooks';
import {execFileSync} from 'node:child_process';

// Measure this fixture's processes only. Exclude other browsers and workers.
function fixtureWorkerMetrics() {
  if(process.platform!=='win32')return null;
  const command = `$list=Get-CimInstance Win32_Process -Filter "ParentProcessId=${process.pid} AND Name='workerd.exe'"
    if (@($list).Count -eq 1 -and $list) {
      $worker=Get-Process -Id $list.ProcessId
      @{cpuMs=$worker.TotalProcessorTime.TotalMilliseconds;peak=$worker.PeakWorkingSet64} | ConvertTo-Json -Compress
    }`;
  const data=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{windowsHide:true,encoding:'utf8'});
  return data.trim()?JSON.parse(data):null;
}
const engine=process.argv[2]||'chromium';
const strict=process.argv[3]==='strict';
const fault=process.argv[3]==='fault';
const privacy=process.argv[3]==='relay'||fault;
const fallback=process.argv[3]==='fallback';
const browser=await ({chromium,chrome:chromium,msedge:chromium,firefox,webkit})[engine].launch(
  ['firefox','webkit'].includes(engine)?{}:{channel:engine==='msedge'?'msedge':'chrome'});
const routing=process.argv[4]==='routing';
const site=await liveFixture(true,routing,undefined,routing,routing);
const errors=[];
const sizes=[];
const metrics={engine,privacy,strict};
const relay={framesent:0,framereceived:0};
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
  p.on('websocket',ws=>{
    for(const event of Object.keys(relay)) ws.on(event,({payload})=>{
      if (typeof payload!=='string' || (payload.startsWith('{') &&
          ['clip','data','control'].includes(JSON.parse(payload).kind))) relay[event]++;
    });
    ws.on('framesent',({payload})=>{
      sizes.push(Buffer.byteLength(payload));
      if(String(payload).includes('live-marker'))errors.push('plaintext');
    });
  });
  await p.goto(site.origin+'/probe');
  await p.evaluate(async({owner,privacy,member,strict})=>{
    window.rtcCount=0;
    const NativeSocket=WebSocket;
    window.socketCount=0;
    window.WebSocket=class extends NativeSocket {
      constructor(...args){super(...args);window.latestSocket=this;window.socketCount++;}
    };
    if (window.RTCPeerConnection) {
      const Native=RTCPeerConnection;
      window.RTCPeerConnection=class extends Native {constructor(...args){super(...args);window.rtcCount++;window.testPc=this}};
    }
    const {createRoomClient}=await import('/js/tools/room-client.js');
    async function api(path,body) {
      const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
      const data=await r.json();
      if(!r.ok)throw Object.assign(new Error(data.code),{code:data.code,status:r.status});
      return data;
    }
    window.client=createRoomClient({bridge:{trial:owner&&!member,api,publicApi:api,isAuthenticated:()=>member,accountId:()=>"fixture-live-38"},onChange:s=>window.state=s,onTransfers:j=>window.jobs=j});
    if(owner)await client.create({strict,title:'test',minutes:10,max_messages:12,name:'host',privacy,password:'test-password'});
  },{owner,member,strict,privacy:owner&&privacy});
  return p;
}
try {
  const a=await device(true);
  const b=await device(false);
  const link=await a.evaluate(()=>state.inviteLink);
  assert.ok(link);
  const start=performance.now();
  await b.evaluate(({link,strict})=>client.join({link,strict,name:'peer',password:'test-password'}),{link,strict});
  const mode=privacy||fallback?'relay':'direct';
  metrics.rtcSupported=await b.evaluate(()=>typeof RTCPeerConnection==='function');
  if (fallback) await b.waitForTimeout(7500);
  for(const p of [a,b]) await p.waitForFunction(mode=>state.transport===mode && state.members.length===2,mode);
  metrics.joinMs=Math.round(performance.now()-start);
  if(privacy)for(const p of [a,b])assert.equal(await p.evaluate(()=>rtcCount),0);
  if(fault) {
    await a.evaluate(()=>{
      window.lost=0;
      window.duplicate=0;
      const send=WebSocket.prototype.send;
      WebSocket.prototype.send=function(data) {
        if (typeof data==='string' && data.startsWith('{') && JSON.parse(data).kind==='data' && !window.duplicate){
          window.duplicate++;
          send.call(this,data);
        }
        if (data instanceof ArrayBuffer && data.byteLength>88 && !window.lost) { window.lost++; return; }
        send.call(this,data);
      };
    });
  }
  const mark=performance.now();
  await a.evaluate(()=>client.send('live-marker'));
  await b.waitForFunction(()=>state.messages.some(m=>m.text==='live-marker'));
  await a.waitForFunction(()=>state.messages.some(m=>m.status==='saved'));
  metrics.receiptMs=Math.round(performance.now()-mark);
  assert.equal(await b.evaluate(()=>state.messages.length),1);
  await b.evaluate(()=>client.send('live-marker-reply'));
  await a.waitForFunction(()=>state.messages.some(m=>m.text==='live-marker-reply'));
  metrics.transport=await b.evaluate(()=>state.transport);
  if (process.argv[4]==='clipboard') {
    const marker='live-marker';
    const clip=marker+'你🙂'.repeat(14627);
    assert.equal(Buffer.byteLength(clip),102400);
    const start=performance.now();
    await a.evaluate(t=>client.send(t),clip);
    metrics.clipboardMs=Math.round(performance.now()-start);
    for (const p of [a,b]) assert.equal(await p.evaluate(t=>state.messages.filter(m=>m.text===t&&m.status==='saved').length,clip),1);
    assert.ok(await b.evaluate(async t=>{
      try {await client.send(t+'x');return false;} catch {return true;}
    },clip));
    assert.equal((await site.bucket.list()).objects.length,0);
    for(const tbl of ['task38_messages','task14_shares','task36_clipboard_items','task33_idempotency_records']){
      assert.equal((await site.db.prepare('SELECT COUNT(*) AS n FROM '+tbl).first()).n,0,tbl);
    }
  }
  const mib=Number(process.argv[4]);
  if (mib) {
    const size=mib*1048576+(mib===128?0:13);
    const cpu=[];
    if(['chrome','chromium','msedge'].includes(engine)) {
      for (const p of [a,b]) {
        const session=await p.context().newCDPSession(p);
        await session.send('Performance.enable');
        const time=async()=>(await session.send('Performance.getMetrics')).metrics.find(m=>m.name==='TaskDuration').value;
        cpu.push({time,before:await time()});
      }
    }
    const browserSession=cpu.length && await browser.newBrowserCDPSession();
    const cpuUsed=async()=>browserSession?(await browserSession.send('SystemInfo.getProcessInfo')).processInfo.reduce((n,p)=>n+p.cpuTime,0):0;
    const worker=fixtureWorkerMetrics();
    const browserCpu=await cpuUsed();
    const t=performance.now();
    const before=sizes.reduce((x,y)=>x+y,0);
    const meter = async p=>p.evaluate(()=>{
      window.largest=0;
      const stats=window.counters={dcFrames:0,dcPeak:0,dcLowEvents:0,wsFrames:0,wsPeak:0,windowCount:0};
      const track=(obj,name,tag,include=()=>true)=>{
        if(!obj?.[name])return;
        const original=obj[name];
        obj[name]=async function(...args){
          if(!include(...args))return original.apply(this,args);
          const start=performance.now();
          try {return await original.apply(this,args);}
          finally {
            stats[tag+'Ms']=(stats[tag+'Ms']||0)+performance.now()-start;
            stats[tag+'Calls']=(stats[tag+'Calls']||0)+1;
          }
        };
      };
      track(crypto.subtle,'digest','sha',(_,bytes)=>bytes.byteLength>=65536);
      track(crypto.subtle,'encrypt','aead',(_,key,bytes)=>key.algorithm.name==='AES-GCM' && bytes.byteLength>=1024);
      track(crypto.subtle,'decrypt','open',(_,key,bytes)=>key.algorithm.name==='AES-GCM' && bytes.byteLength>=1024);
      track(window.FileSystemWritableFileStream?.prototype,'write','write');
      track(Blob.prototype,'arrayBuffer','read');
      const watched=new WeakSet();
      for(const [tag,proto] of [['dc',window.RTCDataChannel?.prototype],['ws',WebSocket.prototype]]){
        if(!proto)continue;
        const orig=proto.send;
        proto.send=function(data){
          if(data instanceof ArrayBuffer && data.byteLength>88){
            stats[tag+'Frames']++;
            if(tag==='dc' && !watched.has(this)){
              watched.add(this);
              this.addEventListener('bufferedamountlow',()=>stats.dcLowEvents++);
            }
          }
          const result=orig.call(this,data);
          stats[tag+'Peak']=Math.max(stats[tag+'Peak'],this.bufferedAmount);
          return result;
        };
      }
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
      const started=performance.now();
      const offers=state.messages.filter(m=>m.file);
      const result=await Promise.all(offers.map(async({message_id,file})=>{
        const controller=new AbortController();
        let paused=false,resumed=false;
        const data=await client.downloadFile(message_id,controller,(_phase,fraction)=>{
          if(file.size>1048576){
            if(fraction<1)counters.windowCount++;
            else if(!counters.pullMs)counters.pullMs=performance.now()-started;
          }
          if (file.size>1048576 && !paused && fraction>0 && fraction<1) {
            paused=true;
            client.pauseDownload(message_id,true);
            setTimeout(()=>{resumed=true;client.pauseDownload(message_id,false)},200);
          }
        });
        if(file.size>1048576)counters.verifiedMs=performance.now()-started;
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
    metrics.rendererTaskMs=await Promise.all(cpu.map(async c=>Math.round((await c.time()-c.before)*1000)));
    metrics.fetchVerifyMs=Math.round(performance.now()-elapsed);
    if(browserSession)metrics.browserCpuMs=Math.round(((await cpuUsed())-browserCpu)*1000);
    const finish=fixtureWorkerMetrics();
    if(worker && finish) {
      metrics.workerCpuMs=Math.round(finish.cpuMs-worker.cpuMs);
      metrics.workerPeak=finish.peak;
    }
    metrics.fileSocketBytes=sizes.reduce((x,y)=>x+y,0)-before;
    metrics.stages=await Promise.all([a,b].map(p=>p.evaluate(()=>Object.fromEntries(
      Object.entries(counters).map(([k,v])=>[k,Math.round(v*10)/10])))));
    metrics.sctp=await a.evaluate(async()=>{
      const pc=window.testPc;
      if(!pc?.sctp)return null;
      const stats=Array.from((await pc.getStats()).values());
      const sctp=stats.find(s=>s.type==='sctp-transport');
      return {maxMessageSize:pc.sctp.maxMessageSize,state:pc.sctp.state,
        cwnd:sctp?.congestionWindow??null,rwnd:sctp?.receiverWindow??null,
        retransmits:sctp?.retransmittedPacketsSent??null};
    });
    const transmitter=metrics.stages[0];
    if(!privacy && !fallback) {
      assert.ok(transmitter.dcFrames>0);
      assert.equal(transmitter.wsFrames,0,'direct benchmark must not include fallback data');
    } else {
      assert.ok(transmitter.wsFrames>0);
      assert.equal(transmitter.dcFrames,0);
    }
    metrics.memory=await Promise.all([a,b].map(p=>p.evaluate(()=>({largest,peak}))));
    assert.equal((await site.bucket.list()).objects.length,0);
    for(const table of ['task38_rooms','task38_members','task38_messages','task38_files','task38_file_parts','task14_room_messages','task14_shares','task76_rooms'])
      assert.equal((await site.db.prepare('SELECT COUNT(*) AS n FROM '+table).first()).n,0,table);
  }
  if(fault) {
    assert.equal(await a.evaluate(()=>window.duplicate),1);
    if (mib) {
      assert.equal(await a.evaluate(()=>window.lost),1);
      await b.evaluate(async()=>{
        const file=state.messages.find(m=>m.file?.size>1048576);
        const controller=new AbortController();
        try {
          await client.downloadFile(file.message_id,controller,()=>controller.abort());
          throw Error('cancel returned data');
        } catch(e) {if(!controller.signal.aborted || e.message==='cancel returned data') throw e;}
      });
    }
    await b.evaluate(()=>window.latestSocket.close(4000));
    await b.waitForFunction(()=>window.socketCount===2 && state.connection==='online' && state.members.length===2);
    await a.waitForFunction(()=>state.members.length===2);
    await b.evaluate(()=>client.send('post-reconnect'));
    await a.waitForFunction(()=>state.messages.some(m=>m.text==='post-reconnect'));
    metrics.rejoined=true;
  }
  if(!privacy && !fallback) {
    const start=performance.now();
    for(const p of [a,b]) {
      assert.equal(await p.evaluate(()=>{
        window.dispatchEvent(new Event('offline'));
        return state.connection;
      }),'offline');
    }
    await Promise.all([a,b].map(p=>p.evaluate(()=>{
      window.dispatchEvent(new Event('online'));
      window.dispatchEvent(new Event('online'));
    })));
    await b.waitForTimeout(500);
    for (const p of [a,b]) await p.waitForFunction(()=>state.transport==='direct');
    for(const p of [a,b])assert.equal(await p.evaluate(()=>window.rtcCount),1);
    metrics.restartMs=Math.round(performance.now()-start);
    await b.evaluate(()=>client.send('post-network'));
    assert.equal(await a.evaluate(()=>state.messages.filter(m=>m.text==='post-network').length),1);
  }
  if (routing) {
    assert.deepEqual(relay,{framesent:0,framereceived:0});
    // Drop the first authentic receipt while the DataChannel stays open.
    await b.evaluate(()=>{
      const send=RTCDataChannel.prototype.send;
      window.dropped=0;
      RTCDataChannel.prototype.send=function(data){
        if (!window.dropped && typeof data==='string' && JSON.parse(data).kind==='control'){
          window.dropped++;
          return;
        }
        return send.call(this,data);
      };
    });
    const attempt=async text=>a.evaluate(async text=>{
      let failed=false;
      try { await client.send(text); } catch { failed=true; }
      return [failed,state.messages.find(m=>m.text===text)?.status,state.transport];
    },text);
    metrics.receiptLoss=await attempt('lost-receipt');
    assert.deepEqual(metrics.receiptLoss,strict?[true,'failed','direct']:[false,'saved','mixed']);
    assert.equal(await b.evaluate(()=>dropped),1);
    assert.equal(await b.evaluate(()=>state.messages.filter(m=>m.text==='lost-receipt').length),1);
    assert.equal(await b.evaluate(()=>state.transport),strict?'direct':'mixed');
    if(strict){
      // A third member with no WebRTC must suspend delivery to all.
      const c=await device(false);
      await c.evaluate(async link=>{
        window.RTCPeerConnection=undefined;
        await client.join({link,strict:true,name:'third',password:'test-password'});
      },link);
      for(const p of [a,b,c]) await p.waitForFunction(()=>state.members.length===3 && state.transport==='blocked');
      assert.deepEqual(await attempt('must-block'),[true,undefined,'blocked']);
      await c.evaluate(()=>client.manage('leave'));
      for(const p of [a,b]) await p.waitForFunction(()=>state.members.length===2 && state.transport==='direct');
      await a.evaluate(()=>{
        const file=new File([new Uint8Array(1048576)],'live-marker.bin');
        client.queueFiles([{file,thumb:''}],'');
      });
      await b.waitForFunction(()=>state.messages.some(m=>m.file));
      await a.evaluate(()=>{
        const send=RTCDataChannel.prototype.send;
        window.binarySent=0;
        RTCDataChannel.prototype.send=function(data){
          if(data instanceof ArrayBuffer && ++window.binarySent===2)throw Error('fixture file disconnect');
          return send.call(this,data);
        };
      });
      assert.equal(await b.evaluate(async()=>{
        const file=state.messages.find(m=>m.file);
        try { await client.downloadFile(file.message_id,new AbortController(),()=>{});return false; }
        catch { return true; }
      }),true);
      assert.equal(await a.evaluate(()=>binarySent),2);
      await a.waitForFunction(()=>state.transport==='blocked');
      // Renew the roster to exercise a fresh pair after the interrupted file.
      await a.evaluate(()=>client.manage('invite'));
      for(const p of [a,b]) await p.waitForFunction(()=>state.transport==='direct');
    }
    await a.evaluate(()=>{
      const send=RTCDataChannel.prototype.send;
      RTCDataChannel.prototype.send=function(data){
        if(typeof data==='string' && JSON.parse(data).kind==='data')throw Error('fixture send failure');
        return send.call(this,data);
      };
    });
    metrics.directFailure=await attempt('direct-failure');
    assert.deepEqual(metrics.directFailure,strict?[true,'failed','blocked']:[false,'saved','relay']);
    assert.equal(await b.evaluate(()=>state.messages.filter(m=>m.text==='direct-failure').length),strict?0:1);
    if(!strict)assert.ok(relay.framesent>=2 && relay.framereceived>=2);
    assert.equal(site.writes(),0);
  }
  await a.evaluate(()=>client.manage('close'));
  await b.waitForFunction(()=>state.connection==='closed');
  if(mib>=9) for(const p of [a,b]) await p.waitForFunction(async()=>{
    const root=await navigator.storage.getDirectory();
    const dir=await root.getDirectoryHandle('aeris-live-cipher-v1');
    for await (const _ of dir.keys()) return false;
    return true;
  });
  metrics.relay=relay;
  if(routing){
    metrics.coordinator=site.counts;
    assert.ok(site.counts['/in/signal']>0 && site.counts['/out/signal']>0);
    assert.equal(site.counts['/in/content']||0,relay.framesent);
    assert.equal(site.counts['/out/content']||0,relay.framereceived);
  }
  if (strict) assert.deepEqual(relay,{framesent:0,framereceived:0},'strict content on WebSocket');
  metrics.sentBytes=sizes.reduce((x,y)=>x+y,0);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(metrics));
}finally{await browser.close();await site.close()}
