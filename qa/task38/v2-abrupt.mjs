import {chromium} from 'playwright';
import {liveFixture} from './live-fixture.mjs';
import assert from 'node:assert/strict';

const site=await liveFixture(true,true,undefined,true);
const peerBrowser=await chromium.launch({channel:'chrome'});
// This process has its own disposable profile. Kill only this test process,
// not the browser running the receiver and not a user-managed session.
const child=await chromium.launchServer({channel:'chrome',host:'127.0.0.1'});
try {
  const ownerBrowser=await chromium.connect(child.wsEndpoint());
  const a=await ownerBrowser.newPage({ignoreHTTPSErrors:true});
  const b=await peerBrowser.newPage({ignoreHTTPSErrors:true});
  for(const p of [a,b]){
    const owner=p===a;
    if(owner)await p.context().addCookies([{name:site.cookie.split('=')[0],value:site.cookie.split('=')[1],url:site.origin,secure:true}]);
    await p.goto(site.origin+'/probe');
    await p.evaluate(async isOwner=>{
      const {createRoomClient}=await import('/js/tools/room-client.js');
      const api=async(path,body)=>{
        const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
        const data=await r.json();
        if(!r.ok)throw Object.assign(Error(data.code),{code:data.code,status:r.status});
        return data;
      };
      window.client=createRoomClient({bridge:{isAuthenticated:()=>false,trial:isOwner,publicApi:api},onChange:s=>{window.state=s;}});
      if(isOwner)await client.create({title:'fixture',privacy:true,minutes:5,max_messages:8});
    },owner);
  }
  await b.evaluate(link=>client.join({link}),await a.evaluate(()=>state.inviteLink));
  await a.waitForFunction(()=>state.members.length===2);
  await a.evaluate(()=>client.send('synthetic before exit'));
  assert.equal(await b.evaluate(()=>state.messages.length),1);
  const start=Date.now();
  await child.kill();
  await b.waitForFunction(()=>state.connection==='offline',null,{timeout:10000});
  const paused=Date.now();
  assert.ok(await b.evaluate(()=>client.send('blocked').then(()=>false,()=>true)));
  await b.waitForFunction(()=>state.connection==='closed',null,{timeout:26000});
  const closed=Date.now();
  assert.ok(closed-paused>=18500 && closed-paused<=24500);
  assert.equal(await b.evaluate(()=>state.messages.length),0);
  assert.equal(site.writes(),0);
  assert.equal((await site.bucket.list()).objects.length,0);
  console.log(JSON.stringify({pass:true,detectionMs:paused-start,graceMs:closed-paused,writes:site.writes()}));
} finally {
  if(child.process().exitCode===null && !child.process().signalCode)await child.kill();
  await peerBrowser.close();
  await site.close();
}
