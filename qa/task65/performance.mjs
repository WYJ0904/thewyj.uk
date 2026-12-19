import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { relative, sep } from "node:path";
import { chromium } from "playwright";
import { openFixture } from "../task37/fixture.mjs";
import { snapshot } from "../task54/snapshot.mjs";

const base = "a3ef3580db857a189f3fdfc2154243ebd4e4554f";
const sources = { before:snapshot(base), after:snapshot("HEAD") };
let phase;
const fixture = await openFixture(process.cwd(), {
  readAsset: async file => {
    const key = relative(process.cwd(),file).split(sep).join("/");
    assert(sources[phase].has(key),key);
    return sources[phase].get(key);
  },
});
const runs = [], errors = [];
let browser;
try {
  browser = await chromium.launch({channel:"chrome"});
  for (const current of ["before","after","after","before"]) {
    phase=current;
    const ctx=await browser.newContext({locale:"zh-CN",hasTouch:true,isMobile:true,
      viewport:{width:390,height:844},serviceWorkers:"block"});
    const p=await ctx.newPage();
    p.on("pageerror",e=>errors.push(e.message));
    p.setDefaultTimeout(20000);
    const c=await ctx.newCDPSession(p);
    await c.send("Performance.enable");
    let gets=0;
    p.on("request",r=>{if(r.url().endsWith("/api/changelog")) gets++;});
    await p.goto(fixture.origin+"/changelog");
    await p.waitForFunction(()=>document.documentElement.dataset.bootState==="ready" &&
      !document.querySelector("#entryScreen") && document.querySelector("#changelogList article"));
    await p.waitForLoadState("networkidle");
    const metrics=async()=>{
      await c.send("HeapProfiler.collectGarbage");
      const {metrics}=await c.send("Performance.getMetrics");
      return Object.fromEntries(metrics.map(m=>[m.name,m.value]));
    };
    const touch=(type,y)=>c.send("Input.dispatchTouchEvent",{type,touchPoints:y?[{x:170,y}]:[]});
    const cycle=async()=>{
      await touch("touchStart",258);
      for(let i=1;i<=6;i++) await touch("touchMove",258+7*i);
      assert.equal(await p.locator(".pull-refresh-status[data-phase=drag]").count(),phase==="after"?1:0);
      await touch("touchEnd");
      await p.waitForTimeout(450);
    };
    await cycle();
    const a=await metrics();
    await p.evaluate(()=>{
      const frames=[],tasks=[];
      let last,id;
      const tick=now=>{
        if(last) frames.push(now-last);
        last=now;
        id=requestAnimationFrame(tick);
      };
      const observer=new PerformanceObserver(list=>tasks.push(...list.getEntries().map(e=>e.duration)));
      observer.observe({type:"longtask"});
      id=requestAnimationFrame(tick);
      window.endSample=()=>{
        cancelAnimationFrame(id);
        observer.disconnect();
        frames.sort((a,b)=>a-b);
        return {count:frames.length,p50:frames[Math.floor(frames.length*.50)],p95:frames[Math.floor(frames.length*.95)],
          max:frames.at(-1),over25:frames.filter(x=>x>25).length,longTasks:tasks};
      };
    });
    for(let i=0;i<12;i++) await cycle();
    const frames=await p.evaluate(()=>window.endSample());
    const b=await metrics();
    const delta=Object.fromEntries(["JSHeapUsedSize","Nodes","JSEventListeners","LayoutCount","RecalcStyleCount","TaskDuration","ScriptDuration"]
      .map(key=>[key,b[key]-a[key]]));
    const scrollY=await p.evaluate(()=>window.scrollY);
    assert.equal(scrollY,0);
    assert.equal(gets,1);
    assert.equal(await p.locator(".pull-refresh-status[data-phase]").count(),0);
    const result={phase,frames,delta,scrollY,gets};
    console.log(result);
    runs.push(result);
    await ctx.close();
  }
  assert.deepEqual(errors,[]);
  await mkdir("artifacts/task65",{recursive:true});
  await writeFile("artifacts/task65/performance.json",JSON.stringify({base,browser:browser.version(),runs,errors},null,2)+"\n");
} finally {
  await browser?.close();
  await fixture.close();
}
