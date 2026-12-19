import assert from 'node:assert/strict';
import { snapshot } from '../task54/snapshot.mjs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, relative, sep } from 'node:path';
import { chromium } from 'playwright';
import { readWorkerRelease } from '../../scripts/release_contract.mjs';
import { ASSET_RELEASE } from '../../js/core/config.js';
import { openFixture, session } from './session.mjs';

const ref = '930d7ae8f80684e974851e7eedb8dc2a33571181';
const old = snapshot(ref);
const meta = readWorkerRelease(old.get('sw.js').toString());
assert.notEqual(meta.release, ASSET_RELEASE);
const retired = 'js/core/home-floating.js';
assert.ok(old.has(retired));
let mode='new';
function readAsset(path) {
  // Read the historical tree first. It includes assets absent from this checkout.
  const name = relative(process.cwd(), path).split(sep).join('/');
  return mode === 'old' && old.has(name) ? old.get(name) : readFile(path);
}
function staticResponse({res,file,bytes,mime,url,csp}) {
  if(url.pathname==='/probe')return res.writeHead(200,{'Content-Type':'text/html'}).end('<title>SW</title>');
  if(mode==='503' && file==='assets/knowledge.css')return res.writeHead(503).end();
  if(file==='js/core/messages.js'){
    if(mode==='missing')return res.writeHead(404).end();
    if(mode==='corrupt')bytes=Buffer.concat([bytes,Buffer.from('// bad digest')]);
  }
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream',
    'Cache-Control':'no-store','Content-Security-Policy':csp}).end(bytes);
}
const f=await openFixture(process.cwd(),{readAsset,staticResponse});
const evidence={ref,old:meta.release,current:ASSET_RELEASE,updates:[]};
let browser;
try {
  browser=await chromium.launch({channel:'chrome'});
  const ctx=await browser.newContext({locale:'ja'});
  const p=await ctx.newPage();
  await p.goto(f.origin+'/probe');
  for(mode of ['old','503','missing','corrupt','new']) {
    const release=mode==='old'?meta.release:ASSET_RELEASE;
    const result=await p.evaluate(async ({mode,release})=>{
      const reg=await navigator.serviceWorker.register('/sw.js?v='+release+'&test='+mode);
      const sw=reg.installing||reg.waiting||reg.active;
      if(!['activated','redundant'].includes(sw.state))await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(new Error('install timeout')),45000);
        sw.addEventListener('statechange',()=>{if(['activated','redundant'].includes(sw.state)){clearTimeout(timer);resolve()}});
      });
      return sw.state;
    },{mode,release});
    const expected=mode==='new'?ASSET_RELEASE:meta.release;
    assert.equal(result,['new','old'].includes(mode)?'activated':'redundant');
    await p.waitForFunction(release=>navigator.serviceWorker.controller?.scriptURL.includes(release),expected);
    await ctx.setOffline(true);
    const intact=await p.evaluate(async release=>{
      const html=await (await fetch('/index.html')).text();
      const {messages}=await import('/js/core/messages.js?release='+release);
      return html.includes('/app.js?release='+release)&&
        messages['language.local'].length===3&&messages['language.local'].every(value=>value.length>0);
    },expected);
    assert.ok(intact);
    const prior = await p.evaluate(async url => (await fetch(url)).text(),
      '/' + retired + '?release=' + meta.release);
    assert.equal(prior, old.get(retired).toString(), 'old clients retain the exact versioned bytes');
    const source = await p.evaluate(async () => (await fetch('/index.html')).text());
    assert.equal(source.includes('id="personalFloatingCards"'), mode !== 'new');
    await ctx.setOffline(false);
    evidence.updates.push({mode,result,controller:expected,intact});
    console.log(mode,result,expected);
  }
  await ctx.setOffline(true);
  await p.goto(f.origin+'/login');
  await p.waitForSelector('#loginSubmitBtn');
  assert.equal(await p.locator('html').getAttribute('lang'),'ja');
  evidence.offlineLogin=true;
  await ctx.close();

  const state=await session(browser,f,'aeris37a');
  const device=await browser.newContext({storageState:state});
  const page=await device.newPage();
  await page.goto(f.origin+'/tools/json-format');
  await page.waitForSelector('#textToolInput');
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
  await page.waitForLoadState('networkidle');
  await device.setOffline(true);
  await page.fill('#textToolInput','{"offline":57}');
  await page.click('#favoriteToolBtn');
  const queue = expected => new Promise((resolve,reject)=>{
    const open=indexedDB.open('aeris-offline-outbox-v1');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      if(!db.objectStoreNames.contains('ops')){db.close();return reject(new Error('Outbox store missing'))}
      const req=db.transaction('ops').objectStore('ops').getAll();
      req.onsuccess=()=>{db.close();
        const rows=req.result.filter(x=>x.kind==='tool_favorite' && x.owner_id==='aeris37a');
        resolve(rows.length===1 && rows[0].state===expected)};
      req.onerror=()=>reject(req.error);
    };
  });
  await page.waitForFunction(queue,'queued');
  const draft=()=>localStorage.getItem('aerisOfflineDrafts:v1:aeris37a')?.includes('offline')===true;
  assert.ok(await page.evaluate(draft));
  const count=async()=>Number((await f.db.prepare("SELECT COUNT(*) AS n FROM task15_tool_favorites WHERE tool_id='json-format' AND user_id='aeris37a'").first()).n);
  assert.equal(await count(),0);
  const sent=page.waitForResponse(r=>r.url().endsWith('/api/tools/favorite')&&r.ok(),{timeout:45000});
  await device.setOffline(false);
  await sent;
  await page.waitForFunction(queue,'synced',{timeout:10000});
  assert.equal(await page.evaluate(queue,'synced'),true);
  assert.equal(await count(),1);
  await page.reload();
  await page.waitForSelector('#textToolInput');
  assert.equal(await page.inputValue('#textToolInput'),'{"offline":57}');
  evidence.draftReplay={offline:0,online:1,draftRestored:true,states:['queued','synced']};
  // A second browser profile starts clean. In the other identity fixture keep
  // A's local draft present, so lookup under B must actually exclude it.
  const otherAccount=await session(browser,f,'owner37x');
  const key='aerisOfflineDrafts:v1:aeris37a';
  const value=await page.evaluate(k=>localStorage.getItem(k),key);
  otherAccount.origins.find(x=>x.origin===f.origin).localStorage.push({name:key,value});
  for (const [scope,other] of [['device',state],['owner',otherAccount]]) {
    const test=await browser.newContext({storageState:other,serviceWorkers:'block'});
    const tab=await test.newPage();
    await tab.goto(f.origin+'/tools/json-format');
    await tab.waitForSelector('#textToolInput');
    assert.equal(await tab.inputValue('#textToolInput'),'');
    assert.equal(await tab.evaluate(draft),scope==='owner');
    await test.close();
    evidence[scope]=true;
  }
  console.log(evidence);
} finally {
  await mkdir('.wrangler/task57',{recursive:true});
  await writeFile('.wrangler/task57/pwa.json',JSON.stringify(evidence,null,2));
  await browser?.close();await f.close();
}
