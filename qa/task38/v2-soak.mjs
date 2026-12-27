import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {liveFixture} from './live-fixture.mjs';
import {setTimeout as wait} from 'node:timers/promises';
const minutes=Number(process.argv[2]??20);
assert.ok(minutes>=0 && minutes<=25);
const site=await liveFixture(true,true);
const browser=await chromium.launch({channel:'chrome'});
const pages=[],errors=[];
const start=Date.now();
let seq=0,joins=0,hostDrops=0,guestDrops=0;
async function open(owner=false){
  const ctx=await browser.newContext({ignoreHTTPSErrors:true});
  if(owner)await ctx.addCookies([{name:site.cookie.split('=')[0],value:site.cookie.split('=')[1],url:site.origin,secure:true}]);
  const p=await ctx.newPage();
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>errors.push(e.name));
  await p.goto(site.origin+'/probe');
  await p.evaluate(async owner=>{
    const WS=WebSocket;
    window.opens=0;
    window.WebSocket=class extends WS{constructor(...args){super(...args);window.socket=this;opens++;}};
    const {createRoomClient}=await import('/js/tools/room-client.js');
    async function api(path,body){
      const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
      const data=await r.json();
      if(!r.ok)throw Object.assign(Error(data.code),{status:r.status,code:data.code});
      return data;
    }
    window.client=createRoomClient({bridge:{trial:owner,isAuthenticated:()=>false,publicApi:api},onChange:s=>{window.state=s;}});
    if(owner)await client.create({title:'stability',name:'host',privacy:true,minutes:29,max_messages:12});
  },owner);
  if(!owner){
    await p.evaluate(link=>client.join({link,name:'test'}),await pages[0].evaluate(()=>state.inviteLink));
    joins++;
  }
  p.cdp=await ctx.newCDPSession(p);
  pages.push(p);
  await settled();
}
async function settled(){
  await Promise.all(pages.map(p=>p.waitForFunction(n=>state.connection==='online'&&state.members.length===n&&
    (n===1||state.transport==='relay'),pages.length)));
}
async function exchange(){
  await Promise.all(pages.map((p,i)=>p.evaluate(text=>client.send(text),'marker-'+(++seq)+'-'+i)));
  for (const p of pages)assert.ok(await p.evaluate(()=>state.messages.length<=12&&state.messages.every(m=>m.status==='saved')));
}
async function drop(i){
  const p=pages[i];
  const prior=await p.evaluate(()=>{socket.close(4000);return opens;});
  if(!i) {
    await pages[1].waitForFunction(()=>state.connection==='offline');
    assert.equal(await pages[1].evaluate(()=>client.send('blocked').then(()=>false,()=>true)),true);
    hostDrops++;
  } else guestDrops++;
  await p.waitForFunction(n=>opens>n && state.connection==='online',prior);
  await settled();
}
async function sample(){
  const heap=[];
  for(const p of pages){
    await p.cdp.send('HeapProfiler.collectGarbage');
    heap.push(Math.round((await p.cdp.send('Runtime.getHeapUsage')).usedSize/1024));
  }
  console.log(JSON.stringify({seconds:Math.round((Date.now()-start)/1000),heapKiB:heap,seq,joins,hostDrops,guestDrops}));
}
try{
  await open(true);
  await open();await open();await open();
  await exchange();
  await drop(0);await exchange();await drop(2);await exchange();
  await sample();
  const begin=Date.now();
  let round=0;
  while(Date.now()-begin<minutes*60000){
    await wait(4500);
    await exchange();
    round++;
    if(round%20===0)await drop(0);
    if(round%10===0)await drop(1+(Math.floor(round/10)%3));
    if(round%25===0){
      const last=pages.pop();
      await last.context().close();
      await settled();
      await open();
      assert.equal(await pages.at(-1).evaluate(()=>state.messages.length),0);
    }
    if(round%12===0)await sample();
  }
  await sample();
  await pages[0].evaluate(()=>client.manage('close'));
  await Promise.all(pages.slice(1).map(p=>p.waitForFunction(()=>state.connection==='closed')));
  assert.deepEqual(errors,[]);
  assert.equal(site.writes(),0);
  assert.equal((await site.bucket.list()).objects.length,0);
  console.log(JSON.stringify({pass:true,round,seq,seconds:Math.round((Date.now()-start)/1000),writes:site.writes()}));
}finally{await browser.close();await site.close()}
