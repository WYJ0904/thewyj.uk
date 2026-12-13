import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname } from 'node:path';
import { chromium } from 'playwright';
import { isAllowedPagesFile } from '../../scripts/stage_pages_deploy.mjs';
import { ASSET_RELEASE } from '../../js/core/config.js';

const base = '8e5bbe64bcda45d3798d0413b3f90fabf419e252';
const previous = '20261212-aeris-owner-hotfix';
assert.notEqual(ASSET_RELEASE,previous);
const names = execFileSync('git',['ls-tree','-r','--name-only',base,'--','index.html','manifest.webmanifest','js','assets','vendor','*.css','*.js','*.png','*.ico'],{encoding:'utf8'}).trim().split('\n');
const files = execFileSync('git',['ls-tree','--name-only',base],{encoding:'utf8'}).trim().split('\n');
const old = new Map();
const targets=[...new Set([...names,...files])].filter(name=>isAllowedPagesFile(name)&&!name.startsWith('functions/'));
const source=execFileSync('git',['cat-file','--batch'],{input:targets.map(f=>base+':'+f+'\n').join(''),maxBuffer:64*1024*1024});
let pos=0;
for(const name of targets){
  const start=source.indexOf(10,pos)+1;
  const size=Number(source.toString('ascii',pos,start).match(/ blob (\d+)\n$/)[1]);
  old.set(name,source.subarray(start,start+size));
  pos=start+size+1;
}
let mode='old';
const failed=[];
const server=createServer(async (req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname.startsWith('/api/')){
    res.writeHead(503,{'Content-Type':'application/json'}).end('{"ok":false,"code":"offline"}');return;
  }
  const f=extname(url.pathname)?url.pathname.slice(1):'index.html';
  if(!isAllowedPagesFile(f)||f.startsWith('functions/'))return res.writeHead(404).end();
  if(mode==='broken' && f==='js/core/messages.js')return res.writeHead(503).end();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain'};
  try{
    const bytes=mode==='old'?old.get(f):await readFile(f);
    assert.ok(bytes,f);
    res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(bytes);
  }catch(e){failed.push(e.message);res.writeHead(404).end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
  browser=await chromium.launch({channel:'msedge'});
  // Both cold runs use the same static allowlist, 503 API fixture and a fresh
  // profile. No worker warm-up, external network or browser caches are shared.
  const cold=[];
  for(const version of ['old','current','current','old','old','current']){
    mode=version;
    const context=await browser.newContext({locale:'zh-CN',viewport:{width:390,height:844},serviceWorkers:'block'});
    const page=await context.newPage();
    try {
      page.on('pageerror',e=>failed.push(e.message));
      await page.addInitScript(()=>performance.setResourceTimingBufferSize(600));
      await page.goto(origin+'/login',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('#loginSubmitBtn',{state:'visible'});
      const row=await page.evaluate(async version=>{
        const ready=performance.now();
        const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        await paint();
        const firstFramePair=performance.now();
        const assets=performance.getEntriesByType('resource').filter(x=>new URL(x.name).pathname==='/js/core/messages.js');
        const start=performance.now();
        document.getElementById('showRegisterBtn').click();
        await paint();
        return {version,ready,firstFramePair,tabMs:performance.now()-start,
          tabVisible:!!document.querySelector('#registerForm')?.getClientRects().length,
          resources:assets.map(x=>({bytes:x.decodedBodySize,requestMs:x.duration})),
          overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth)};
      },version);
      assert.ok(row.tabVisible);
      assert.equal(row.resources.length,version==='old'?0:1);
      cold.push(row);
    }finally{await context.close();}
  }
  const dynamic=[];
  for (const version of ['old','current','current','old','old','current']) {
    mode=version;
    const context=await browser.newContext({locale:'zh-CN',viewport:{width:390,height:844},serviceWorkers:'block'});
    const page=await context.newPage();
    page.on('pageerror',err=>failed.push(err.message));
    try {
      await page.goto(origin+'/trial');
      await page.click('[data-trial-tool="json"]');
      await page.waitForSelector('#trialJsonInput');
      for(const lang of version==='old'?['zh-CN']:['zh-CN','en','ja']) {
        if(version==='current')await page.evaluate(language=>{
          const control=document.querySelector('select.display-language');
          control.value=language;
          control.dispatchEvent(new Event('change',{bubbles:true}));
        },lang);
        const long='["'+'日本語 test '.repeat(1600)+'",\n]';
        await page.fill('#trialJsonInput',long);
        const sample=await page.evaluate(async()=>{
          const input=document.getElementById('trialJsonInput');
          const check=document.getElementById('trialJsonValidateBtn');
          const message=document.getElementById('trialJsonMessage');
          const before=input.value;
          await new Promise(requestAnimationFrame);
          const start=performance.now();
          check.click();
          const syncMs=performance.now()-start;
          const text=message.textContent;
          const error=input.getAttribute('aria-invalid');
          const layout=message.getBoundingClientRect();
          await new Promise(requestAnimationFrame);
          return {syncMs,nextFrameMs:performance.now()-start,text,error,retained:input.value===before,
            chars:before.length,linesHeight:layout.height,overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth)};
        });
        assert.equal(sample.retained,true);
        assert.equal(sample.error,'true');
        assert.equal(sample.overflow,0);
        assert.ok(sample.text.startsWith({'zh-CN':'JSON 无效',en:'Invalid JSON',ja:'無効な JSON'}[lang]),lang);
        if(version==='current'){
          const next=({'zh-CN':'en',en:'ja',ja:'zh-CN'})[lang];
          const state=await page.evaluate(language=>{
            const control=document.querySelector('select.display-language');
            control.value=language;
            const start=performance.now();
            control.dispatchEvent(new Event('change',{bubbles:true}));
            return {changeMs:performance.now()-start,message:document.getElementById('trialJsonMessage').textContent};
          },next);
          sample.changeMs=state.changeMs;
          assert.ok(state.message.startsWith({'zh-CN':'JSON 无效',en:'Invalid JSON',ja:'無効な JSON'}[next]));
          assert.equal(await page.inputValue('#trialJsonInput'),long);
        }
        dynamic.push({version,lang,...sample});
      }
    }finally{await context.close();}
  }
  mode='old';
  const ctx=await browser.newContext({locale:'zh-CN',viewport:{width:390,height:844}});
  const p=await ctx.newPage();
  p.setDefaultTimeout(25000);
  p.on('pageerror',e=>failed.push(e.message));
  await p.goto(origin+'/login');
  const install=async release=>p.evaluate(async value=>{
    const reg=await navigator.serviceWorker.register('/sw.js?release='+value);
    const sw=reg.installing||reg.waiting||reg.active;
    if(!['activated','redundant'].includes(sw.state))await new Promise(resolve=>{
      sw.addEventListener('statechange',()=>{if(['activated','redundant'].includes(sw.state))resolve()});
    });
    return sw.state;
  },release);
  assert.equal(await install(previous),'activated');
  const active=release=>p.waitForFunction(release=>navigator.serviceWorker.controller?.scriptURL.includes(release),release);
  await active(previous);
  mode='broken';
  assert.equal(await install(ASSET_RELEASE),'redundant');
  await active(previous);
  mode='new';
  assert.equal(await install(ASSET_RELEASE),'activated');
  await active(ASSET_RELEASE);
  await p.reload();
  await p.waitForSelector('#navLanguage select');
  await ctx.setOffline(true);
  const results=[];
  for(const code of ['ja','en','zh-CN']){
    await p.selectOption('#navLanguage select',code);
    const start=performance.now();
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForSelector('#loginSubmitBtn');
    const elapsed=performance.now()-start;
    const info=await p.evaluate(()=>({
      language:document.documentElement.lang,
      button:document.querySelector('#loginSubmitBtn').textContent,
      css:[...document.styleSheets].filter(s=>s.href).length,
      worker:navigator.serviceWorker.controller.scriptURL.split('?')[1],
    }));
    assert.equal(info.language,code);
    assert.equal(info.button,({ja:'ログイン',en:'Sign in','zh-CN':'登录'})[code]);
    assert.ok(info.css>=6);
    results.push({...info,elapsedMs:elapsed});
  }
  assert.deepEqual(failed,[]);
  await mkdir('.wrangler/task45',{recursive:true});
  await writeFile('.wrangler/task45/pwa.json',JSON.stringify({base,previous,candidate:ASSET_RELEASE,brokenInstall:'redundant',cold,dynamic,results},null,2));
  console.log(results);
}finally{
  await browser?.close();
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
}
