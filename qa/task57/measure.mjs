import assert from 'node:assert/strict';
import { mkdir, appendFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { openFixture, session } from './session.mjs';

const routes = [
  ['/', '#guestHomeLauncher'], ['/login','#loginSubmitBtn'], ['/register','#registerForm'],
  ['/language/english','#workspace','learning/sync'], ['/tools','#toolCatalog','tools/preferences'],
  ['/finance','#financePage','finance/changes'], ['/knowledge','#knowledgePage','knowledge/overview'],
  ['/admin','#adminPanel','admin/users'],
];
const profiles = {
  desktop: { locale:'zh-CN',colorScheme:'light',viewport:{width:1440,height:960} },
  mobile: { locale:'ja',colorScheme:'dark',isMobile:true,hasTouch:true,viewport:{width:390,height:844} },
  slow: { locale:'en',colorScheme:'dark',isMobile:true,hasTouch:true,viewport:{width:390,height:844} },
};
const [label,profile='desktop',rounds='3'] = process.argv.slice(2);
const settings = profiles[profile];
assert.ok(settings && /^[\w-]+$/.test(label));
const output = '.wrangler/task57/'+label+'-'+profile+'.ndjson';
await mkdir('.wrangler/task57',{recursive:true});
const compressed = new Map();
function staticResponse({res,file,url,bytes,mime,csp}) {
  const ext = extname(file);
  const gzip = ['.js','.css','.html','.json','.svg'].includes(ext);
  if (gzip && !compressed.has(file)) compressed.set(file,gzipSync(bytes));
  res.writeHead(200,{
    'Content-Type': mime[ext] || (ext==='.svg'?'image/svg+xml':'application/octet-stream'),
    'Content-Security-Policy': csp,
    'Cache-Control': ext!=='.html' && (url.searchParams.has('release')||url.searchParams.has('v')) ? 'public, max-age=600' : 'no-store',
    ...(gzip?{'Content-Encoding':'gzip'}:{}),
  }).end(gzip ? compressed.get(file) : bytes);
}
const f = await openFixture(process.cwd(),{staticResponse});
let browser;
try {
  browser = await chromium.launch({channel:'chrome'});
  const states = {};
  for (const user of ['aeris37a','owner37x']) states[user]=await session(browser,f,user,settings.locale);
  for(let n=1;n<=Number(rounds);n++) for(const [path,target,required] of routes) {
    const ctx=await browser.newContext({...settings,serviceWorkers:'block',
      storageState:required?states[path==='/admin'?'owner37x':'aeris37a']:undefined});
    try {
      for(const cache of ['cold','warm']) {
        const p=await ctx.newPage();
        const c=await ctx.newCDPSession(p);
        const errors=[],requests=[],trace=[];
        p.on('pageerror',e=>errors.push(e.message));
        p.on('response',r=>requests.push([new URL(r.url()).pathname,r.status()]));
        await c.send('Performance.enable');
        if(profile==='slow'){
          await c.send('Emulation.setCPUThrottlingRate',{rate:4});
          await c.send('Network.enable');
          await c.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:400000,uploadThroughput:125000});
        }
        await p.addInitScript(()=>{
          const m=window.lab={lcp:null,cls:0,long:[],tab:null};
          let start=0,end=0,sum=0;
          for(const type of ['largest-contentful-paint','layout-shift','longtask']) {
            new PerformanceObserver(list=>{
              for (const e of list.getEntries()){
                if(type==='longtask')m.long.push(e.duration);
                if(type==='largest-contentful-paint'){m.lcp=e.startTime;m.element=e.element?.id||e.element?.tagName}
                if(type==='layout-shift'&&!e.hadRecentInput) {
                  if(!start||e.startTime-end>=1000||e.startTime-start>=5000){start=e.startTime;sum=0}
                  end=e.startTime;sum+=e.value;m.cls=Math.max(m.cls,sum);
                }
              }
            }).observe({type,buffered:true});
          }
          addEventListener('keydown',e=>{
            if(e.key==='Tab') requestAnimationFrame(()=>requestAnimationFrame(()=>{m.tab=performance.now()-e.timeStamp}));
          },true);
        });
        c.on('Tracing.dataCollected',({value})=>trace.push(...value));
        await c.send('Tracing.start',{categories:'devtools.timeline,v8,disabled-by-default-v8.compile'});
        console.log('begin',profile,n,path,cache);
        const data=required?p.waitForResponse(r=>new URL(r.url()).pathname==='/api/'+required && r.ok(),{timeout:60000}):null;
        await Promise.all([data,p.goto(f.origin+path,{timeout:60000})]);
        await p.waitForFunction(({target,locale})=>{
          const root=document.documentElement;
          return root.dataset.bootState==='ready' && !document.querySelector('#entryScreen') &&
            root.lang===locale && root.dataset.sessionVerification==='ready' &&
            root.dataset.interfacePolicy==='enabled' && document.querySelector(target)?.getClientRects().length;
        },{target,locale:settings.locale},{timeout:60000});
        if (path==='/finance') await p.waitForFunction(()=>Object.keys(JSON.parse(localStorage.getItem('wyjFinance:v1:aeris37a'))?.transactions||{}).length===501);
        const ready=await p.evaluate(()=>performance.now());
        await p.waitForLoadState('networkidle',{timeout:60000});
        assert.equal(new URL(p.url()).pathname,path);
        assert.equal(await p.locator('html').getAttribute('data-theme'),settings.colorScheme);
        for(const api of required?['health','features','account/display-language']:['ui/features']){
          assert.ok(requests.some(([url,status])=>url==='/api/'+api&&status===200),api);
        }
        const vitals=await p.evaluate(()=>{
          const resources=['navigation','resource'].flatMap(k=>performance.getEntriesByType(k))
            .map(r=>[new URL(r.name).pathname,r.transferSize,r.decodedBodySize,Math.round(r.duration)]);
          return {...window.lab,resources};
        });
        const metrics=Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
        const done=once(c,'Tracing.tracingComplete');
        await c.send('Tracing.end');await done;
        const compile=trace.filter(e=>['v8.compile','v8.compileModule','v8.parseOnBackgroundParsing'].includes(e.name)&&e.ph==='X');
        await p.keyboard.press('Tab');
        await p.waitForFunction(()=>window.lab.tab!==null);
        const tab=await p.evaluate(()=>window.lab.tab);
        const {resources,long,...other}=vitals;
        const row={profile,n,path,cache,chrome:browser.version(),...other,ready,tab,
          requests:requests.length,wire:resources.reduce((s,r)=>s+r[1],0),
          compileMs:compile.reduce((s,e)=>s+e.dur,0)/1000,compileEvents:compile.length,
          scriptMs:metrics.ScriptDuration*1000,longCount:long.length,longMs:long.reduce((a,b)=>a+b,0),
          heap:metrics.JSHeapUsedSize,resources,long,errors,bad:requests.filter(r=>r[1]>=400)};
        await appendFile(output,JSON.stringify(row)+'\n');
        console.log(n,path,cache,row.lcp,Math.round(ready),row.wire,row.compileMs,row.bad,errors);
        await p.close();
      }
    } finally {await ctx.close()}
  }
} finally {await browser?.close();await f.close()}
