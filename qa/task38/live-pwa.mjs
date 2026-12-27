import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {liveFixture} from './live-fixture.mjs';
const browser=await chromium.launch({channel:'chrome',args:['--ignore-certificate-errors']});
const site=await liveFixture(true);
try {
  const p=await browser.newPage({ignoreHTTPSErrors:true});
  p.setDefaultTimeout(30000);
  await p.goto(site.origin+'/probe');
  await p.evaluate(async()=>{
    await navigator.serviceWorker.register('/sw.js',{scope:'/'});
    await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Install timeout')),25000))]);
  });
  await p.reload();
  assert.ok(await p.evaluate(()=>Boolean(navigator.serviceWorker.controller)));
  const result=await p.evaluate(async()=>{
    const r=await fetch('/api/temporary/room/live',{method:'POST',body:'{}',headers:{'content-type':'application/json'}});
    const old=await fetch('/api/temporary/clipboard',{method:'POST',body:'{}',headers:{'content-type':'application/json'}});
    const paths=new Set();
    for(const name of await caches.keys()){
      const cache=await caches.open(name);
      for(const req of await cache.keys())paths.add(new URL(req.url).pathname);
    }
    return {status:r.status,retired:old.status,api:[...paths].filter(path=>path.startsWith('/api/')).length,
      rooms:[...paths].filter(path=>path.startsWith('/js/tools/room')).length};
  });
  assert.deepEqual(result,{status:400,retired:426,api:0,rooms:8});
  await p.context().setOffline(true);
  await p.evaluate(async()=>{
    await import('/js/tools/room-client.js?release=20261221-aeris-v70-accounts');
    if(await fetch('/api/temporary/room/live',{method:'POST',body:'{}'}).then(r=>r.ok,()=>false))
      throw Error('Offline API fallback');
  });
  console.log('PASS Chromium SW install, control, cached room modules, zero API cache entries, offline denial');
}finally{await browser.close();await site.close()}
