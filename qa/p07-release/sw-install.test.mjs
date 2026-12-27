import { checkArchitectureLayer, task52Baseline } from '../task54/shell.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const source=fs.readFileSync(new URL('../../sw.js',import.meta.url),'utf8'),origin='https://isolated.example';
function metadata(s){const c={self:{addEventListener(){}}};vm.runInNewContext(s+';globalThis.meta={core:CORE_SHELL,cache:CACHE,release:RELEASE,publication:PUBLICATION_CACHE,layer:TASK26_SHELL,finance:FINANCE_SHELL,security:TASK27_SHELL,dashboard:TASK37_SHELL,rooms:TASK38_SHELL,planner:TASK40_SHELL,workflows:TASK42_SHELL,architecture:TASK54_SHELL,loading:TASK57_SHELL,capsule:TASK59_SHELL,rewards:TASK77_SHELL,learning:LEARNING_SHELL,bills:IMPORT_SHELL,i18n:TASK45_SHELL,sharing:TASK39_SHELL,pk:TASK41_SHELL,required:REQUIRED_SHELL,integrity:TASK26_INTEGRITY,fingerprint:PUBLICATION_HASH};',c);return JSON.parse(JSON.stringify(c.meta));}
const meta=metadata(source),normalize=s=>s.replace(/\d{8}-aeris-[a-z0-9-]+/g,'RELEASE');
function worker(network,{script=source,stores=new Map(),activeScriptURL,scriptURL}={}){
 const handlers=new Map(),timers=new Map();let timerId=0,skipped=0;
 const key=v=>new URL(typeof v==='string'?v:v.url,origin).href;
 const caches={keys:async()=>[...stores.keys()],delete:async n=>stores.delete(n),open:async n=>{if(!stores.has(n))stores.set(n,new Map());const m=stores.get(n);return{put:async(k,r)=>{const bytes=await r.arrayBuffer();m.set(key(k),new Response(bytes,{status:r.status,headers:r.headers}));},match:async k=>m.get(key(k))?.clone(),keys:async()=>[...m.keys()].map(url=>({url}))};}};
 vm.runInNewContext(script,{URL,Response,AbortController,crypto,TextEncoder,caches,fetch:network,setTimeout:f=>{timers.set(++timerId,f);return timerId;},clearTimeout:id=>timers.delete(id),self:{location:{origin,href:scriptURL||(origin+'/sw.js?v='+meta.release)},registration:{active:activeScriptURL?{scriptURL:activeScriptURL}:null},addEventListener:(k,v)=>handlers.set(k,v),clients:{claim:async()=>{}},skipWaiting:async()=>{skipped++;}}});
 return{stores,timers,caches,skipped:()=>skipped,install:()=>{let p;handlers.get('install')({waitUntil:x=>p=x});return p;},fetch:(path,mode='cors')=>{let p;handlers.get('fetch')({request:{method:'GET',url:new URL(path,origin).href,mode},respondWith:x=>p=x});return p;}};
}
const html=fs.readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const assetPath=asset=>new URL(typeof asset==='string'?asset:asset.url,origin).pathname;
// Use actual publication bytes where the worker verifies integrity. All five
// original RC5 assertions below remain unchanged, including length and hash.
const response=asset=>{const pathname=assetPath(asset),key=typeof asset==='string'?asset:new URL(asset.url).pathname;return new Response(Object.hasOwn(meta.integrity,key)||pathname==='/index.html'||pathname==='/'?fs.readFileSync(new URL('../..'+(pathname==='/'?'/index.html':pathname),import.meta.url)):'exact bytes');};
const turn=()=>new Promise(r=>setImmediate(r));
test('all 81 required RC5 resources remain required after release renaming',()=>{
 // Fingerprint independently taken from the exact RC5 Git blob; no shallow-CI dependency.
 assert.equal(meta.core.length,81);
 assert.equal(createHash('sha256').update(JSON.stringify(meta.core.map(normalize))).digest('hex'),'a33d01c43f6f20a6963ab1384fb2305ee3b2447e0e68dc8c1f3015f1a2a6deae');
});
test('six bounded downloads publish HTML only after every required resource',async()=>{
 let active=0,max=0;const pending=[];const w=worker((asset)=>new Promise(resolve=>{active++;max=Math.max(max,active);pending.push(()=>{active--;resolve(response(asset));});}));
 const install=w.install();await turn();assert.equal(pending.length,6);assert.equal(w.stores.has(meta.cache),false);
 while(w.skipped()===0){if(pending.length)pending.shift()();await turn();}
 await install;assert.equal(max,6);assert.equal(w.stores.get(meta.cache).has(origin+'/index.html'),true);assert.ok(![...w.stores.keys()].some(x=>x.endsWith('-installing')));
});
test('one required 503 rejects atomic installation and preserves prior and user caches',async()=>{
 const w=worker(async asset=>asset.includes('/js/core/config.js')?new Response('unavailable',{status:503}):response(asset));
 await (await w.caches.open('user-retained')).put('/data',new Response('retain'));await (await w.caches.open('wyj-shell-old-retained')).put('/old',new Response('old bytes'));
 await assert.rejects(w.install(),/Release shell is incomplete/);assert.equal(w.skipped(),0);assert.equal(w.stores.has(meta.cache),false);assert.deepEqual([...w.stores.keys()].sort(),['user-retained','wyj-shell-old-retained']);
});
test('deadline remains live while a response body is stalled',async()=>{
 let bodyController;
 const w=worker(async(asset,options)=>{
  if(!asset.includes('/js/core/config.js'))return response(asset);
  return new Response(new ReadableStream({start(c){bodyController=c;options.signal.addEventListener('abort',()=>c.error(new DOMException('Aborted','AbortError')));}}));
 });
 const install=w.install();for(let i=0;i<100&&!bodyController;i++)await turn();
 assert.ok(bodyController,'stalled config.js stream should start');
 assert.ok(w.timers.size>0,'headers alone must not release the body deadline');
 for(const f of [...w.timers.values()])f();
 await assert.rejects(install,/Release shell is incomplete/);assert.ok(bodyController);assert.equal(w.stores.has(meta.cache),false);assert.equal(w.skipped(),0);
});
test('a mismatched release HTML still rejects the whole installation',async()=>{
 const w=worker(async asset=>new Response(asset==='/index.html'?'<script src="/app.js?release=20260101-aeris-other"></script>':'bytes'));
 await assert.rejects(w.install(),/Release shell is incomplete/);assert.equal(w.stores.has(meta.cache),false);
});

test('the Task26 layer is required and bound to its source fingerprint',async()=>{
 assert.equal(meta.layer.length,2);assert.ok(meta.layer.every(x=>!meta.core.includes(x)));
 assert.equal(createHash('sha256').update(JSON.stringify(Object.entries(meta.integrity))).digest('hex'),meta.fingerprint);
 assert.notEqual(meta.publication,meta.cache);
 const w=worker(async asset=>response(asset));await w.install();
 for(const name of [meta.cache,meta.publication])for(const asset of [...meta.core,...meta.layer])
  assert.ok(await (await w.caches.open(name)).match(asset),`${name}: ${asset}`);
});
test('a failed Task26 import cannot publish or overwrite a legacy shell',async()=>{
 const w=worker(async asset=>meta.layer.includes(asset)?new Response('failed',{status:503}):response(asset));
 const legacy=await w.caches.open(meta.cache);await legacy.put('/index.html',new Response('original legacy HTML'));
 await assert.rejects(w.install(),/Release shell is incomplete/);
 assert.equal(w.stores.has(meta.publication),false);assert.equal(w.skipped(),0);
 assert.equal(await (await legacy.match('/index.html')).text(),'original legacy HTML');
 assert.ok(![...w.stores.keys()].some(x=>x.endsWith('-installing')));
});

test('finance money is required without replacing any of the 81 RC5 or two Task26 assets',()=>{
 assert.equal(meta.finance.length,1);assert.equal(meta.core.length+meta.layer.length+meta.finance.length,84);checkArchitectureLayer(meta, meta.release);
assert.equal(meta.required.length,109+26+3+4+1 + 2 + 4 + 4 + 3 + 1);
 assert.ok(meta.finance[0].startsWith('/js/finance/money.js?'));
 assert.ok(!meta.core.includes(meta.finance[0])&&!meta.layer.includes(meta.finance[0]));
 assert.ok(meta.integrity[meta.finance[0]]);
});
test('all five Task27 imports are mandatory and independently fingerprinted',async()=>{
 assert.equal(meta.security.length,5);assert.equal(new Set(meta.required).size,109+26+3+4+1 + 2 + 4 + 4 + 3 + 1);
 for(const asset of meta.security){
  assert.ok(meta.required.includes(asset));assert.ok(meta.integrity[asset]);
  const w=worker(async candidate=>candidate===asset?new Response('missing security module',{status:503}):response(candidate));
  await (await w.caches.open('synthetic-user-cache')).put('/retained',new Response('keep'));
  await assert.rejects(w.install(),/Release shell is incomplete/);assert.equal(w.stores.has(meta.publication),false);
  assert.equal(await(await(await w.caches.open('synthetic-user-cache')).match('/retained')).text(),'keep');
 }
});

test('Task38 code and crypto library must all pass integrity before publication',async()=>{
 assert.deepEqual(meta.rooms,["room-files","room-peer","room-live","room-store",'room-client','room-crypto','room-media','openpgp-6.3.3','room'].map(name=>'/js/tools/'+name+'.js?release='+meta.release));
 for(const asset of meta.rooms){
  assert.ok(meta.required.includes(asset));assert.match(meta.integrity[asset],/^[a-f0-9]{64}$/);
  const w=worker(async candidate=>candidate===asset?new Response('stale room code'):response(candidate));
  await assert.rejects(w.install());assert.equal(w.stores.has(meta.publication),false);
 }
});

test('Task37 and Task40 extend the exact prior 89-resource graph with three maintained imports',async()=>{
 const prior=[...meta.core,...meta.layer,...meta.finance,...meta.security];
 assert.equal(prior.length,89);
 assert.equal(createHash('sha256').update(JSON.stringify(prior.map(normalize))).digest('hex'),'605f1bf9cc180d9681d7f57ecf2eb9ef59033a132f7282d82bc86c7d8fa512f6');
 assert.deepEqual(meta.planner,['study-plan','study-planner-view'].map(name=>`/js/language/${name}.js?release=${meta.release}`));
 assert.deepEqual(meta.required,[...prior,...meta.dashboard,...meta.rooms,...meta.planner,...meta.sharing,...meta.pk,...meta.workflows,...meta.i18n,...meta.architecture,...meta.loading,...meta.capsule,...meta.rewards,...meta.learning,...meta.bills]);
 assert.deepEqual(meta.workflows,["workflow-rule","workflow-automation"].map(name=>"/js/tools/"+name+".js?release="+meta.release));
 assert.deepEqual(meta.sharing,['js/tools/share-viewer','share-entry'].map(name=>`/${name}.js?release=${meta.release}`));
 assert.deepEqual(meta.pk,[`/js/language/pk.js?release=${meta.release}`]);
 assert.equal(Object.keys(meta.integrity).length,100+26+3+4+1 + 2 + 4 + 4 + 3 + 1);
 const w=worker(async asset=>response(asset));await w.install();
 for(const asset of [...meta.planner,...meta.sharing,...meta.pk,...meta.workflows]){
  assert.match(meta.integrity[asset],/^[a-f0-9]{64}$/);
  for(const name of [meta.cache,meta.publication])assert.ok(await(await w.caches.open(name)).match(asset));
  assert.equal(await(await w.fetch(asset)).text(),fs.readFileSync(new URL('../..'+assetPath(asset),import.meta.url),'utf8'));
 }
});
test('missing or stale Task40 or Task39 code preserves the prior publication',async()=>{
 for(const asset of [...meta.planner,...meta.sharing,...meta.pk,...meta.workflows])for(const status of [503,200]){
  const w=worker(async candidate=>candidate===asset?new Response('stale planner',{status}):response(candidate));
  const prior=await w.caches.open('wyj-shell-old-retained');
  await prior.put('/index.html',new Response('previous shell'));
  await assert.rejects(w.install(),/Release shell is incomplete/);
  assert.equal(w.skipped(),0);
  assert.deepEqual([...w.stores.keys()],['wyj-shell-old-retained']);
  assert.equal(await(await prior.match('/index.html')).text(),'previous shell');
 }
});
test('missing or stale finance money rejects the entire new publication and preserves user cache',async()=>{
 for(const reply of [new Response('missing',{status:503}),new Response('stale money source')]){
  const w=worker(async asset=>meta.finance.includes(asset)?reply.clone():response(asset));
  await (await w.caches.open('synthetic-user-cache')).put('/retained',new Response('keep'));
  await assert.rejects(w.install(),/Release shell is incomplete/);
  assert.equal(w.stores.has(meta.publication),false);assert.equal(w.skipped(),0);
  assert.equal(await (await (await w.caches.open('synthetic-user-cache')).match('/retained')).text(),'keep');
 }
});
test('a stale same-URL Task26 source fails integrity before publishing',async()=>{
 const w=worker(async asset=>asset.startsWith('/app.js?')?new Response('stale main app'):response(asset));
 await assert.rejects(w.install(),/Release shell is incomplete/);
 assert.equal(w.stores.has(meta.publication),false);assert.equal(w.stores.has(meta.cache),false);
});
test('a delayed stale navigation cannot replace committed publication HTML',async()=>{
 let release;const w=worker(async asset=>typeof asset==='string'?response(asset):new Promise(resolve=>{release=resolve;}));
 const late=w.fetch('/','navigate');await turn();await w.install();
 release(new Response(`<script type="module" src="/app.js?release=${meta.release}"></script>`));
 assert.equal(await (await late).text(),html);
 assert.equal(await (await (await w.caches.open(meta.publication)).match('/index.html')).text(),html);
});
test('legacy asynchronous cache writes cannot cover current Task26 assets',async()=>{
 const w=worker(async asset=>response(asset));const legacy=await w.caches.open(meta.cache);
 await legacy.put('/index.html',new Response('legacy HTML'));await w.install();
 // The previous worker owns only its original cache name, even if it finishes late.
 await legacy.put('/index.html',new Response('late old navigation'));
 const app=`/app.js?release=${meta.release}`;await legacy.put(app,new Response('late old app'));
 assert.equal(await (await w.fetch(app)).text(),fs.readFileSync(new URL('../../app.js',import.meta.url),'utf8'));
 assert.equal(await (await (await w.caches.open(meta.publication)).match('/index.html')).text(),html);
});
test('an absent publication never falls back to a partial legacy graph',async()=>{
 const w=worker(async()=>{throw Error('must not fetch a partial release');});
 await (await w.caches.open(meta.cache)).put(`/app.js?release=${meta.release}`,new Response('old app'));
 assert.equal((await w.fetch(`/app.js?release=${meta.release}`)).status,503);
 assert.equal(w.stores.has(meta.publication),false);
});
test('older releases retain their own bytes and unobserved future misses fail closed',async()=>{
 const w=worker(async asset=>response(asset));await w.install();
 const older='20260101-aeris-older',path=`/js/core/api.js?release=${older}`;
 await (await w.caches.open(`wyj-shell-${older}-es-modules`)).put(path,new Response('exact older bytes'));
 assert.equal(await (await w.fetch(path)).text(),'exact older bytes');
 assert.equal((await w.fetch('/app.js?release=20270101-aeris-unobserved')).status,503);
});
test('reinstalling a committed publication is immutable and needs no network',async()=>{
 const first=worker(async asset=>response(asset));await first.install();
 const again=worker(async()=>{throw Error('committed publication must remain immutable');},{stores:first.stores});
 await again.install();assert.equal(again.skipped(),1);
 assert.equal(await (await (await again.caches.open(meta.publication)).match('/index.html')).text(),html);
});
test('observed future HTML cannot be covered by an older cache reusing its release',async()=>{
 const future='20261201-aeris-next',path=`/app.js?release=${future}`;
 const w=worker(async asset=>typeof asset==='string'?response(asset):assetPath(asset)==='/'?new Response(`<script src="/app.js?release=${future}"></script>`):new Response('fresh future bytes'));
 await w.install();
 await (await w.caches.open(`wyj-shell-${future}-es-modules`)).put(path,new Response('stale reused-release bytes'));
 await w.fetch('/','navigate');
 assert.equal(await (await w.fetch(path)).text(),'fresh future bytes');
 assert.equal(await (await (await w.caches.open(meta.publication)).match('/index.html')).text(),html);
});
test('a distinct release receives a complete compatibility graph for retained clients',async()=>{
 const w=worker(async asset=>response(asset),{activeScriptURL:origin+'/sw.js?v=20260101-aeris-previous'});await w.install();
 for(const asset of [...meta.core,...meta.layer])assert.ok(await (await w.caches.open(meta.cache)).match(asset));
});
test('a same-release active legacy writer cannot race compatibility-cache seeding',async()=>{
 const w=worker(async asset=>response(asset),{activeScriptURL:origin+'/sw.js?v='+meta.release});await w.install();
 assert.equal(w.stores.has(meta.cache),false);assert.ok(w.stores.has(meta.publication));
});
test('a worker registered under a mismatched release script URL rejects installation',async()=>{
 const w=worker(async asset=>response(asset),{scriptURL:origin+'/sw.js?v=20260101-aeris-stale'});
 await assert.rejects(w.install(),/Release changed during installation/);
 assert.equal(w.skipped(),0);
 assert.equal(w.stores.size,0);
});

test("Task37 preferences remain mandatory and the retired renderer is never installed", async () => {
  assert.deepEqual(meta.dashboard.map(url => url.split("?")[0]), ["/js/core/home-preferences.js"]);
  assert.doesNotMatch(source, /home-floating\.js/);
  assert.equal(fs.existsSync(new URL("../../js/core/home-floating.js", import.meta.url)), false);
  for (const asset of meta.dashboard) {
    assert.ok(meta.required.includes(asset) && meta.integrity[asset]);
    const w = worker(async candidate => candidate === asset ? new Response("stale") : response(candidate));
    await assert.rejects(w.install(), /Release shell is incomplete/);
    assert.equal(w.stores.has(meta.publication), false);
  }
});

test('Task45 preserves the pre-language baseline except the retired renderer and rejects an incomplete language layer',async()=>{
 const names=['account/event-copy','tools/catalog-locales','core/locale','core/messages','core/language-preference','core/i18n'];
 assert.deepEqual(meta.i18n,names.map(name=>'/js/'+name+'.js?release='+meta.release));
 assert.equal(meta.required.filter(asset=>!meta.i18n.includes(asset)&&!meta.architecture.includes(asset)&&!meta.loading.includes(asset)&&!meta.capsule.includes(asset)&&!meta.rewards.includes(asset)&&!meta.learning.includes(asset)&&!meta.bills.includes(asset)).length,103+3);
 for(const asset of meta.i18n){
  assert.ok(meta.required.includes(asset));
  assert.match(meta.integrity[asset],/^[a-f0-9]{64}$/);
  const w=worker(async candidate=>candidate===asset?new Response('wrong language bundle'):response(candidate));
  await assert.rejects(w.install());
  assert.equal(w.stores.has(meta.publication),false);
 }
});

test('Task54 rejects a corrupt or unavailable extracted module without publishing a partial shell',async()=>{
 for (const asset of meta.architecture) {
  const w=worker(async candidate=>candidate===asset?new Response('corrupt module'):response(candidate));
  const prior=await w.caches.open('wyj-shell-old-retained');
  await prior.put('/index.html',new Response('previous shell'));
  await assert.rejects(w.install(),/Release shell is incomplete/);
  assert.equal(w.skipped(),0);
  assert.deepEqual([...w.stores.keys()],['wyj-shell-old-retained']);
  assert.equal(await(await prior.match('/index.html')).text(),'previous shell');
 }
});

test('Task57 and Task59 append four loading assets and the capsule after Task52 and Task54',async()=>{
 const prior = task52Baseline(meta.required.slice(0,109+3), meta.release).map(normalize);
 assert.equal(createHash('sha256').update(JSON.stringify(prior)).digest('hex'),'3e101b46353e81fca43c7de89ee9e03fde8f2f3ef77a9f16e670134ee5162567');
 assert.deepEqual(meta.loading,['/js/core/entry-guard.js','/assets/knowledge.css','/assets/curriculum.css','/assets/profile.css'].map(path=>path+'?release='+meta.release));
 assert.deepEqual(meta.required.slice(109+3),[...meta.architecture,...meta.loading,...meta.capsule,...meta.rewards,...meta.learning,...meta.bills]);
 for(const asset of [...meta.loading,...meta.capsule,...meta.rewards,...meta.learning,...meta.bills]){
  assert.match(meta.integrity[asset],/^[a-f0-9]{64}$/);
  const w=worker(async candidate=>candidate===asset?new Response('damaged'):response(candidate));
  await assert.rejects(w.install(),/Release shell is incomplete/);
  assert.equal(w.skipped(),0);
 }
});

test('packed core modules use fewer requests and a corrupt packed body cannot publish',async()=>{
 const packed=vm.runInNewContext(source+';SMALL_MODULES',{self:{addEventListener(){}}});
 const urls=meta.core.filter(url=>packed[meta.integrity[url]] !== undefined);
 assert.ok(urls.length>0 && urls.length<=24);
 assert.deepEqual([...new Set(urls.map(url=>meta.integrity[url]))].sort(),Object.keys(packed).sort(),'packed fingerprints must match the current release');
 for(const [hash,body] of Object.entries(packed))assert.equal(createHash('sha256').update(body).digest('hex'),hash);
 const requested=new Set();
 const good=worker(async asset=>{requested.add(asset);return response(asset)});
 await good.install();
 for(const url of urls){
  assert.ok(!requested.has(url));
  const stored=await (await good.caches.open(meta.publication)).match(url);
  assert.match(stored.headers.get('content-type'),/^text\/javascript/);
  assert.equal(createHash('sha256').update(await stored.text()).digest('hex'),meta.integrity[url]);
 }
 const bad=worker(response,{script:source.replace('new Response(packed,','new Response(packed+"!",')});
 await assert.rejects(bad.install(),/Release shell is incomplete/);
 assert.equal(bad.stores.has(meta.publication),false);
 assert.equal(bad.skipped(),0);
});
