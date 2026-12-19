import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { relative, sep } from "node:path";
import { chromium } from "playwright";
import { openFixture } from "../task37/fixture.mjs";
import { snapshot } from "../task54/snapshot.mjs";

const mode = process.argv[2];
assert.ok(["before","after","record","paired","inspect","probe","desktop","mobile","fallback","toolbar"].includes(mode));
const out = "artifacts/task60/" + mode;
await mkdir(out, { recursive:true });
let assets;
const fixture = await openFixture(process.cwd(), mode === "paired" ? {
  readAsset: async file => {
    const key=relative(process.cwd(),file).split(sep).join("/");
    assert.ok(assets.has(key),key);
    return assets.get(key);
  },
} : undefined);
const browser = await chromium.launch({channel:"chrome"});
const errors = [];
const card = id => '#toolCatalog [data-open-tool="' + id + '"]';
const back = "#closeToolWorkbenchBtn";
const wait = ms => new Promise(resolve => setTimeout(resolve,ms));

async function session({width=1280, locale="zh-CN", colorScheme="light", video=false, ...options}={}) {
  const viewport = {width, height: width < 800 ? 844 : 800};
  const ctx = await browser.newContext({ viewport, locale, colorScheme, serviceWorkers:"block",
    ...(width < 800 ? {hasTouch:true,isMobile:true} : {}),
    ...(video ? {recordVideo:{dir:out,size:viewport}} : {}), ...options });
  const p = await ctx.newPage();
  p.setDefaultTimeout(12000);
  p.on("pageerror", e=>errors.push(e.message));
  await p.addLocatorHandler(p.locator("#siteMessageModal:visible"), async () => {
    await p.locator("#siteMessageAcknowledgeBtn:visible, #siteMessageCloseBtn:visible").first().click();
  });
  await p.goto(fixture.origin + "/login");
  await p.fill("#usernameInput","aeris37a");
  await p.fill("#secretInput",fixture.password);
  await p.press("#secretInput","Enter");
  await p.waitForFunction(()=>document.querySelector("#accountBadge")?.textContent.includes("aeris37a"));
  await p.waitForSelector("#authHomeLauncher");
  if (await p.locator("html").getAttribute("lang") !== locale) {
    const save = p.waitForResponse(r=>r.url().endsWith("/api/account/display-language") && r.request().method()==="POST");
    await p.locator("select.display-language").first().evaluate((el,lang)=>{
      el.value=lang;
      el.dispatchEvent(new Event("change",{bubbles:true}));
    },locale);
    assert.equal((await save).status(),200);
  }
  await p.goto(fixture.origin + "/tools");
  await p.waitForSelector("#toolCatalog .tool-open");
  await wait(480);
  assert.deepEqual(await p.evaluate(()=>[document.documentElement.lang,document.documentElement.dataset.theme]),[locale,colorScheme]);
  return p;
}

async function inspect() {
  for (const width of [1280,390]) {
    const p=await session({width});
    const snapshot = async (name, selectors) => {
      await p.screenshot({path:out+"/"+width+name+".png"});
      console.log(name,await p.evaluate(list=>[location.pathname,scrollY,document.documentElement.scrollHeight,
        document.activeElement.id,document.activeElement.dataset.openTool,document.documentElement.dataset.p07Ui,...list.map(sel=>{
          const el=document.querySelector(sel);
          if(!el)return null;
          const {x,y,width,height}=el.getBoundingClientRect(),s=getComputedStyle(el);
          return [sel,x,y,width,height,s.backgroundColor,s.borderRadius,s.border,s.boxShadow,s.overflowY,el.scrollTop];
        })],selectors));
    };
    console.log(await p.locator("#toolCatalog .tool-open").evaluateAll(els=>els.map(e=>e.dataset.openTool).slice(0,18)));
    await snapshot("list",[".tool-card",".tool-open",".tool-tile-name","#toolsPanel","#toolCatalog","#toolsDashboard"]);
    await p.locator("#toolCatalog .tool-open").nth(10).click();
    await wait(450);
    await snapshot("open",["#toolWorkbench",".tool-workbench-header","#toolWorkbenchTitle","#toolWorkbenchBody"]);
    await p.click(back);
    await wait(400);
    await snapshot("back",["#toolsShelves",".tool-card"]);
    await p.context().close();
  }
}

async function record() {
  const p = await session({ video:true });
  console.log("video",await p.video().path());
  await wait(1000);
  for (const id of ["text-stats","letter-case","dedupe-lines"]) {
    await p.click(card(id));
    await wait(850);
    await p.click(back);
    await wait(700);
  }
  await p.click(card("text-stats"));
  await wait(650);
  await p.goBack();
  await wait(850);
  await p.context().close();
}

async function measure(name="results") {
  const p=await session();
  const cdp=await p.context().newCDPSession(p);
  await cdp.send("Performance.enable");
  const counters=async()=>{
    await cdp.send("HeapProfiler.collectGarbage");
    const data=await cdp.send("Performance.getMetrics");
    return Object.fromEntries(data.metrics.map(m=>[m.name,m.value]));
  };
  await p.evaluate(()=>{
    window.samples=[];
    window.longTasks=[];
    new PerformanceObserver(records=>longTasks.push(...records.getEntries().map(e=>e.duration))).observe({type:"longtask"});
    window.sample=async selector=>{
      const button=document.querySelector(selector);
      const start=performance.now();
      button.click();
      const sync=performance.now()-start;
      const path=location.pathname;
      let prev=start;
      const frames=[];
      await new Promise(resolve=>requestAnimationFrame(function step(){
        const now=performance.now();
        frames.push(+(now-prev).toFixed(2));
        prev=now;
        if(now-start<360) requestAnimationFrame(step);
        else resolve();
      }));
      samples.push({path,sync:+sync.toFixed(2),frames});
    };
  });
  const loop=async n=>{
    for(let i=0;i<n;i++) {
      await p.evaluate(sel=>window.sample(sel),card("text-stats"));
      await p.evaluate(sel=>window.sample(sel),back);
    }
  };
  await loop(2);
  await p.evaluate(()=>{samples.length=longTasks.length=0;});
  const start=await counters();
  await loop(10);
  const end=await counters();
  const {samples,longTasks}=await p.evaluate(()=>({samples,longTasks}));
  for (const [i,s] of samples.entries()) assert.equal(s.path,i%2?"/tools":"/tools/text-stats");
  const delta={};
  for (const key of ["LayoutCount","RecalcStyleCount","TaskDuration","ScriptDuration","JSHeapUsedSize","Nodes","JSEventListeners"])
    delta[key]=+(end[key]-start[key]).toFixed(6);
  function stats(list){
    list.sort((a,b)=>a-b);
    return {count:list.length,median:list[Math.ceil(list.length/2)-1],p95:list[Math.ceil(list.length*.95)-1],max:list.at(-1),over25:list.filter(v=>v>25).length};
  }
  const summary={chrome:browser.version(),sync:stats(samples.map(s=>s.sync)),firstFrame:stats(samples.map(s=>s.frames[0])),
    intervals:stats(samples.flatMap(s=>s.frames.slice(1))),delta,longTasks};
  console.log(summary);
  await writeFile(out+"/"+name+".json",JSON.stringify({summary,samples})+"\n");
  await p.context().close();
}

async function probe() {
  const p=await session();
  await p.clock.install();
  await p.clock.pauseAt(new Date(Date.now()+2000));
  await p.evaluate(sel=>{
    const a=document.querySelector(sel);
    const layout=el=>el.getBoundingClientRect().toJSON();
    window.first=layout(a.closest(".tool-card"));
    a.click();
    window.effects=document.getAnimations().filter(a=>a.effect.target?.closest("[data-shared-transition], #toolWorkbench"));
    for(const effect of effects)effect.pause();
  },card("letter-case"));
  for (const time of [0,45,105,205]) {
    console.log(time,await p.evaluate(t=>{
      for(const e of effects)e.currentTime=t;
      const box=document.querySelector("[data-flip-key=box]");
      const rect=box?.getBoundingClientRect();
      return [first.x,first.y,rect?.x,rect?.y,rect?.width,rect?.height,box && getComputedStyle(box).opacity,document.activeElement.tagName,document.activeElement.id, effects.length];
    },time));
    await p.screenshot({path:out+"/"+time+".png"});
  }
  await p.context().close();
}

const layer = "[data-shared-transition]";
const cases=[];
async function settled(p) {
  await p.waitForSelector(layer,{state:"detached"});
  assert.equal(await p.locator("[data-flip-moving]").count(),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth));
}
async function focus(p,selector) {
  assert.ok(await p.evaluate(s=>document.activeElement.matches(s),selector),
    selector+" expected, got "+await p.evaluate(()=>document.activeElement.outerHTML.slice(0,100)));
}
async function desktop(p) {
  const tile=card("letter-case");
  const recent='#recentToolsList [data-open-tool="letter-case"]';
  const favorite='#favoriteToolsList [data-open-tool="letter-case"]';
  // Same-task state and geometry are checked before awaiting any animation.
  const result=await p.evaluate(async ({tile,back,layer})=>{
    const button=document.querySelector(tile);
    const start=button.closest(".tool-card").getBoundingClientRect();
    const historyStart=history.length;
    const bounds=()=>document.querySelector(layer+" [data-flip-key=box]").getBoundingClientRect();
    const diff=(a,b)=>Math.max(...["x","y","width","height"].map(k=>Math.abs(a[k]-b[k])));
    const samples=[];
    button.click();
    button.click();
    const immediate={path:location.pathname, focus:document.activeElement.className,
      error:diff(start,bounds()), history:history.length-historyStart};
    const enter=performance.now();
    do {
      const workbench=document.querySelector("#toolWorkbench");
      samples.push({ms:performance.now()-enter,w:bounds().width,
        opacity:Number(getComputedStyle(workbench).opacity),focus:workbench.contains(document.activeElement),
        count:document.querySelectorAll(layer).length, hit:document.elementFromPoint(370,210)?.closest(layer) != null});
      await new Promise(requestAnimationFrame);
    } while(performance.now()-enter < 85);
    const before=bounds();
    document.querySelector(back).click();
    const reverse=diff(before,bounds());
    const focused=document.activeElement===button && location.pathname==="/tools";
    const shrink=bounds();
    button.click();
    const reopen=diff(shrink,bounds());
    return {immediate, samples, reverse, focused, reopen};
  },{tile,back,layer});
  console.log("reversals",result.immediate,result.samples.length,result.reverse,result.focused,result.reopen);
  assert.equal(result.immediate.path,"/tools/letter-case");
  assert.equal(result.immediate.history,1);
  assert.ok(result.immediate.error<.5 && result.reverse<.5 && result.reopen<.5 && result.focused);
  assert.ok(result.samples.length>1 && result.samples.every((v,i,a)=>v.opacity>.35 && v.focus && v.count===1 && !v.hit && (!i||v.w>=a[i-1].w)));
  await focus(p,".ds-select-trigger");
  await settled(p);
  await p.click(back);
  await settled(p);
  await focus(p,tile);
  cases.push({name:"synchronous duplicate click, in-flight reverse and reopen",...result});
  await p.click(recent);
  await p.click("#favoriteToolBtn");
  await p.click(back);
  await settled(p);
  await focus(p,recent);
  await p.click(favorite);
  await p.click(back);
  await settled(p);
  await focus(p,favorite);
  await p.click(favorite);
  await p.click("#favoriteToolBtn");
  await p.click(back);
  await p.waitForSelector(favorite,{state:"detached"});
  await focus(p,"#toolSearchInput");
  assert.equal(await p.locator(layer).count(),0);
  cases.push("recent, favorite, removal while open, safe focus fallback");
  await p.fill("#toolSearchInput","JSON");
  await p.waitForSelector("#toolsDashboard[data-searching]");
  await p.press("#toolSearchInput","Enter");
  await p.waitForSelector(back);
  await p.press("body","Escape");
  await settled(p);
  await focus(p,"#toolSearchInput");
  assert.equal(await p.inputValue("#toolSearchInput"),"JSON");
  await p.click("#toolSearchClearBtn");
  cases.push("keyboard search, Enter and Escape");
  const interrupted=await p.evaluate(({sel,layer,back})=>{
    const first=document.querySelector(sel);
    first.click();
    const hadLayer=Boolean(document.querySelector(layer));
    window.dispatchEvent(new Event("pagehide"));
    const hidden=!document.querySelector(layer);
    document.querySelector(back).click();
    const returning=Boolean(document.querySelector(layer));
    window.dispatchEvent(new Event("resize"));
    return {hadLayer,hidden,returning,resized:!document.querySelector(layer)};
  },{sel:tile,layer,back});
  assert.deepEqual(interrupted,{hadLayer:true,hidden:true,returning:true,resized:true});
  cases.push({name:"pagehide and resize during active playback",...interrupted});
  await p.evaluate(()=>scrollTo(0,220));
  await wait(170);
  await p.click(tile);
  await p.goBack();
  await p.waitForSelector(tile);
  await settled(p);
  await focus(p,tile);
  assert.equal(await p.evaluate(()=>scrollY),220);
  await p.goForward();
  await p.waitForSelector(back);
  await settled(p);
  await focus(p,".ds-select-trigger");
  await p.goBack();
  await p.waitForSelector(tile);
  await settled(p);
  await focus(p,tile);
  cases.push("History back during open, forward and back with scroll 220");
  await p.evaluate(sel=>{
    document.querySelector(sel).click();
    document.querySelector("#toolCatalog").prepend(document.querySelector(sel).closest("article"));
  },tile);
  await p.click(back);
  await settled(p);
  await focus(p,tile);
  assert.equal(await p.evaluate(()=>scrollY),220);
  cases.push("reorder while open");
  await p.evaluate(sel=>document.querySelector(sel).click(),tile);
  await p.setViewportSize({width:960,height:810});
  await p.waitForFunction(()=>!document.querySelector("[data-shared-transition]"));
  await focus(p,".ds-select-trigger");
  await p.click(back);
  await settled(p);
  cases.push("viewport resize");
  await p.click(recent);
  await p.reload();
  await p.waitForSelector(back);
  assert.equal(await p.locator(layer).count(),0);
  await p.click(back);
  await settled(p);
  await focus(p,recent);
  cases.push("refresh a recent tool, then return to its own shelf");
  await p.evaluate(sel=>{
    const button=document.querySelector(sel);
    button.click();
    document.querySelector("#workspaceSwap").click();
  },tile);
  await p.waitForURL("**/language");
  assert.equal(await p.locator(layer).count(),0);
  cases.push("workspace switch during open");
  await p.goto(fixture.origin+"/tools/text-stats");
  await p.waitForSelector("#textToolInput");
  assert.equal(await p.locator(layer).count(),0);
  await p.reload();
  await p.waitForSelector("#textToolInput");
  await p.click(back);
  assert.equal(await p.locator(layer).count(),0);
  await focus(p,card("text-stats"));
  cases.push("deep link and reload without origin");
}

async function mobile() {
  const p=await session({width:390,locale:"ja",colorScheme:"dark"});
  const sel=card("line-suffix");
  await p.locator(sel).scrollIntoViewIfNeeded();
  await wait(160);
  const y=await p.evaluate(()=>scrollY);
  const title=await p.locator(sel+" .tool-tile-name").textContent();
  assert.ok(y>400);
  await p.tap(sel);
  assert.equal(await p.textContent("#toolWorkbenchTitle"),title);
  await focus(p,"#textToolParameter");
  await settled(p);
  assert.equal(await p.evaluate(()=>scrollY),0);
  await p.screenshot({path:out+"/detail.png"});
  await p.tap(back);
  await settled(p);
  assert.equal(await p.evaluate(()=>scrollY),y);
  await focus(p,sel);
  await p.screenshot({path:out+"/return.png"});
  cases.push({name:"390px ja dark touch",y});
  await p.context().setOffline(true);
  await p.waitForFunction(()=>!navigator.onLine);
  await p.locator(sel).scrollIntoViewIfNeeded();
  await wait(300);
  const offlineY=await p.evaluate(()=>scrollY);
  await p.evaluate(sel=>document.querySelector(sel).addEventListener("click",()=>{window.clickedY=scrollY;},{once:true}),sel);
  await p.tap(sel);
  const capturedY=await p.evaluate(()=>window.clickedY);
  assert.equal(await p.evaluate(()=>history.state.toolOrigin.scrollY),capturedY);
  await p.fill("#textToolInput","Aeris");
  await p.fill("#textToolParameter","!");
  await p.tap("#runTextToolBtn");
  assert.equal(await p.inputValue("#textToolOutput"),"Aeris!");
  await p.tap(back);
  await settled(p);
  await focus(p,sel);
  assert.equal(await p.evaluate(()=>scrollY),capturedY);
  await p.context().setOffline(false);
  cases.push({name:"offline operation and return in mounted tool",offlineY,capturedY});
  await p.context().close();
}
async function fallback() {
  const p=await session({width:1024,locale:"en"});
  const cdp=await p.context().newCDPSession(p);
  for(const variant of ["reduce","android","low","no-api","partial","p07"]) {
    if (variant==="p07") {
      await fixture.db.prepare("UPDATE task25_feature_flags SET enabled=0 WHERE flag_key='p07_accessibility'").run();
      await p.reload();
      await p.waitForSelector(card("dedupe-lines"));
      await p.waitForFunction(()=>document.documentElement.dataset.p07Ui==="disabled");
    }
    if(variant==="reduce")await p.emulateMedia({reducedMotion:"reduce"});
    if(variant==="low")await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
    const outcome=await p.evaluate(({variant,sel,back,layer})=>{
      const html=document.documentElement;
      const animate=Element.prototype.animate;
      if(variant==="android") html.dataset.androidReducedMotion="true";
      if(variant==="low") Object.defineProperty(navigator,"hardwareConcurrency",{configurable:true,value:2});
      if(variant==="no-api") Element.prototype.animate=undefined;
      if(variant==="partial") Element.prototype.animate=function(...args){
        if(this.closest(layer)) throw new DOMException("Unavailable","NotSupportedError");
        return animate.apply(this,args);
      };
      const button=document.querySelector(sel);
      button.click();
      const path=location.pathname;
      const active=document.querySelector("#toolWorkbench").contains(document.activeElement);
      const during=document.querySelectorAll(layer).length;
      document.querySelector("#textToolInput").value="a\na\nb";
      document.querySelector("#runTextToolBtn").click();
      const text=document.querySelector("#textToolOutput").value;
      document.querySelector(back).click();
      if (variant==="p07" && html.dataset.p07Ui!=="disabled") throw Error("P07 enabled during return");
      const returned=document.activeElement===button && location.pathname==="/tools";
      const after=document.querySelectorAll(layer).length;
      Element.prototype.animate=animate;
      delete html.dataset.androidReducedMotion;
      delete navigator.hardwareConcurrency;
      return {path,active,during,text,returned,after};
    },{variant,sel:card("dedupe-lines"),back,layer});
    console.log(variant,outcome);
    assert.deepEqual(outcome,{path:"/tools/dedupe-lines",active:true,during:0,text:"a\nb",returned:true,after:0});
    cases.push({name:variant,...outcome});
    if(variant==="reduce")await p.emulateMedia({reducedMotion:"no-preference"});
    if(variant==="low")await cdp.send("Emulation.setCPUThrottlingRate",{rate:1});
  }
  await fixture.db.prepare("UPDATE task25_feature_flags SET enabled=1 WHERE flag_key='p07_accessibility'").run();
  await p.reload();
  await p.waitForFunction(()=>document.documentElement.dataset.p07Ui==="enabled");
  await p.fill("#toolSearchInput","image compress");
  await p.click(card("image-compress"));
  await p.setInputFiles("#imageToolInput",{name:"invalid.png",mimeType:"image/png",buffer:Buffer.from("bad image")});
  await p.click("#runImageToolBtn");
  await p.waitForSelector("#runImageToolBtn:enabled");
  await settled(p);
  const message=await p.textContent("#toolWorkbenchMessage");
  assert.ok(message && await p.isDisabled("#downloadImageToolBtn"));
  await p.click(back);
  await settled(p);
  await focus(p,card("image-compress"));
  assert.match(message,/decode/i);
  cases.push({name:"bad image",message});
  await p.context().close();
}

async function toolbar() {
  const p=await session({width:390,locale:"ja",colorScheme:"dark"});
  const sel=card("json-format");
  await p.fill("#toolSearchInput","JSON");
  await p.waitForSelector(sel);
  await p.evaluate(sel=>{
    window.positions=[];
    document.querySelector(sel).addEventListener("click",()=>{
      requestAnimationFrame(function frame(){
        const title=document.querySelector("#toolWorkbenchTitle");
        const {x,y}=title.getBoundingClientRect();
        const focused=document.querySelector("#toolWorkbench").contains(document.activeElement);
        const moving=!!document.querySelector("[data-shared-transition]");
        positions.push({x,y,focused,moving});
        if(moving)requestAnimationFrame(frame);
      });
    },{once:true});
  },sel);
  await p.tap(sel);
  await settled(p);
  await p.waitForFunction(()=>positions.length && !positions.at(-1).moving);
  const positions=await p.evaluate(()=>window.positions);
  assert.ok(positions.some(row=>row.moving));
  assert.ok(positions.every(row=>row.focused&&Math.abs(row.x-positions[0].x)<1&&Math.abs(row.y-positions[0].y)<1));
  const rows=[];
  for(const locale of ["ja","en","zh-CN"]) {
    await p.locator("select.display-language").first().evaluate((e,lang)=>{
      e.value=lang; e.dispatchEvent(new Event("change",{bubbles:true}));
    },locale);
    await p.waitForFunction(lang=>document.documentElement.lang===lang,locale);
    for(const toggle of ["#favoriteToolBtn","#pinToolBtn","#favoriteToolBtn"]) {
      const prior=await p.textContent(toggle);
      await p.tap(toggle);
      await p.waitForFunction(({toggle,prior})=>document.querySelector(toggle).textContent!==prior,{toggle,prior});
      await settled(p);
      for(const width of [390,320,480,600]) {
        await p.setViewportSize({width,height:844});
        await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const buttons=await p.evaluate(()=>{
          return ["closeToolWorkbenchBtn","favoriteToolBtn","pinToolBtn"].map(id=>{
            const el=document.getElementById(id);
            const b=el.getBoundingClientRect();
            const range=document.createRange();
            range.selectNodeContents(el.querySelector("span")||el);
            const r=range.getBoundingClientRect();
            const hit=el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
            return {text:el.textContent.trim(),x:r.left,right:r.right,top:r.top,bottom:r.bottom,
              fits:r.left>=b.left-.5 && r.right<=b.right+.5 && r.top>=b.top-.5 && r.bottom<=b.bottom+.5,
              height:b.height,hit};
          });
        });
        const ok=buttons.every((a,i)=>a.fits&&a.hit&&a.height>=44&&buttons.slice(i+1).every(b=>
          a.right<=b.x||b.right<=a.x||a.bottom<=b.top||b.bottom<=a.top));
        const state=rows.length;
        if(width===390 && !state) {
          console.log(buttons);
          await p.screenshot({path:out+"/ja-json.png"});
        }
        rows.push({locale,width,ok,buttons});
      }
    }
  }
  await writeFile(out+"/buttons.json",JSON.stringify(rows,null,2)+"\n");
  await p.tap(back);
  await settled(p);
  await focus(p,sel);
  const failures=rows.filter(r=>!r.ok);
  console.log("toolbar",rows.length,failures.map(r=>r.locale+"-"+r.width));
  assert.equal(failures.length,0);
  cases.push({name:"JSON toolbar",rows:rows.length,positions});
  await p.context().close();
}

try {
  if(mode==="toolbar") await toolbar();
  if(mode==="paired") {
    const before=snapshot("a3ef3580db857a189f3fdfc2154243ebd4e4554f");
    const after=snapshot("HEAD");
    for(const name of ["before1","after1","after2","before2"]) {
      assets=name.startsWith("before") ? before : after;
      await measure(name);
    }
  }
  if(mode==="mobile") await mobile();
  if(mode==="fallback") await fallback();
  if(mode==="desktop") await desktop(await session());
  if(mode==="probe") await probe();
  if(mode==="record") await record();
  if(mode==="inspect") await inspect();
  if(mode==="before"||mode==="after") {await measure();await record();}
  assert.deepEqual(errors,[]);
  await writeFile(out+"/matrix.json",JSON.stringify({mode,chrome:browser.version(),cases,errors},null,2)+"\n");
} catch (e) {
  console.error(cases.map(c=>c.name||c),errors);
  for(const c of browser.contexts()) for(const p of c.pages()) await p.screenshot({path:out+"/error.png"});
  throw e;
} finally {
  await browser.close();
  await fixture.close();
}
