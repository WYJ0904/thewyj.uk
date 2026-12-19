import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { openFixture } from "../task37/fixture.mjs";

const out = "artifacts/task62";
const mode = process.argv[2] || "chrome";
await mkdir(out, { recursive:true });
const fixture = await openFixture(process.cwd());
const browser = mode === "webkit" ? await webkit.launch() : await chromium.launch({channel:"chrome"});
const report = { engine:mode, version:browser.version(), checks:[], geometry:[], errors:[] };
const trial = ".trial-tool-tabs", rail = "#v3SidebarIndicator";
const nav = key => '#v3Sidebar [data-v3-nav="' + key + '"]';
const tool = key => '[data-trial-tool="' + key + '"]';
const mark = name => { console.log(name); report.checks.push(name); };
const frame = p => p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
async function page(options={}) {
  const p = await browser.newPage({viewport:{width:1440,height:1000}, locale:"zh-CN", serviceWorkers:"block", ...options});
  p.setDefaultTimeout(15000);
  p.on("pageerror",e=>{ console.error(e.message); report.errors.push(e.message); });
  await p.addLocatorHandler(p.locator("#siteMessageModal:visible"), async () => {
    await p.locator("#siteMessageAcknowledgeBtn:visible, #siteMessageCloseBtn:visible").first().click();
  });
  return p;
}
async function open(p, path) {
  await p.goto(fixture.origin+path);
  await p.waitForFunction(()=>document.documentElement.dataset.bootState==="ready" && !document.getElementById("entryScreen"));
  await frame(p);
}
async function language(p, lang) {
  await p.locator("select.display-language").first().evaluate((el,lang)=>{
    el.value=lang;
    el.dispatchEvent(new Event("change",{bubbles:true}));
  },lang);
  await p.waitForFunction(lang=>document.documentElement.lang===lang,lang);
}
async function aligned(p, selector, instant=false) {
  const sidebar = selector===rail;
  const marker = p.locator(sidebar ? rail : selector + " .ds-tab-indicator");
  await frame(p);
  if (!instant) await marker.evaluate(m=>Promise.all(m.getAnimations().map(a=>a.finished)));
  const check = await marker.evaluate((marker,sidebar)=>{
    const selected = marker.parentElement.querySelectorAll(sidebar ? '[data-v3-nav][aria-current="page"]' : '[role=tab][aria-selected=true]');
    const el = selected[0], a=el.getBoundingClientRect(), b=marker.getBoundingClientRect();
    const gap = sidebar ? [a.top+a.height/2-b.top-b.height/2, a.height-10-b.height] : [a.left-b.left,a.width-b.width];
    if (marker.classList.contains("seg-indicator")) gap.push(a.top-b.top,a.height-b.height);
    return { current:el.dataset.v3Nav||el.dataset.trialTool||el.id||el.textContent.trim(),
      delta:Math.max(...gap.map(Math.abs)), selected:selected.length,
      visible:b.width>0 && b.height>0 && getComputedStyle(marker).opacity==="1",
      animations:marker.getAnimations().length, hidden:marker.getAttribute("aria-hidden"),
      size:innerWidth, lang:document.documentElement.lang };
  },sidebar);
  report.geometry.push(check);
  assert.equal(check.selected,1);
  assert.equal(check.hidden,"true");
  assert.ok(check.visible && check.delta<=1 && !check.animations,JSON.stringify(check));
  return check.current;
}

async function trialChecks() {
  const p=await page();
  await open(p,"/trial");
  await language(p,"en");
  await p.click(tool("text"));
  await p.fill("#trialTextInput","Keep 草稿 ずっと");
  await aligned(p,trial);
  const history=await p.evaluate(()=>window.history.length);
  const continuity=await p.evaluate(async () => {
    const group=document.querySelector(".trial-tool-tabs"), marker=group.querySelector(".seg-indicator");
    const select=key=>group.querySelector('[data-trial-tool="'+key+'"]').click();
    const box=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.width,r.height];};
    const ready=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
    const first=box(marker);
    select("image-compress");
    await ready();
    const old=marker.getAnimations()[0];
    old.pause(); old.currentTime=40;
    const midway=box(marker), target=box(group.querySelector('[aria-selected=true]'));
    select("quiz");
    await ready();
    const current=marker.getAnimations()[0];
    current.pause(); current.currentTime=0;
    const start=box(marker);
    current.play();
    await current.finished;
    return {first,midway,target,start,old:old.playState,
      jump:Math.max(...start.map((v,i)=>Math.abs(v-midway[i]))), final:box(marker)};
  });
  report.continuity=continuity;
  console.log(continuity);
  assert.equal(continuity.old,"idle");
  assert.ok(continuity.jump<0.5);
  for (const axis of [0,2]) {
    const a=continuity.first[axis], b=continuity.target[axis], m=continuity.midway[axis];
    assert.ok(Math.abs(a-b)>2 && m>Math.min(a,b) && m<Math.max(a,b));
  }
  assert.equal(await aligned(p,trial),"quiz");
  mark("in-flight width and position, reverse at 40 ms");
  await p.hover(tool("quiz"));
  assert.equal(await p.locator(tool("quiz")).evaluate(el=>getComputedStyle(el).backgroundColor),"rgba(0, 0, 0, 0)");
  await p.focus(tool("quiz"));
  for (const [key,id] of [["ArrowRight","text"],["End","image-format"],["ArrowRight","quiz"],["ArrowLeft","image-format"],["Home","quiz"]]) {
    await p.keyboard.press(key);
    const tab=p.locator(tool(id));
    assert.ok(await tab.evaluate(el=>el.matches(":focus-visible[aria-selected=true]") && el.tabIndex===0 &&
      getComputedStyle(el).outlineStyle!=="none" && document.getElementById(el.getAttribute("aria-controls")).getClientRects().length>0), key);
    assert.match(await tab.ariaSnapshot(), /tab .*\[selected\]/);
  }
  await p.click(tool("text"));
  assert.equal(await p.inputValue("#trialTextInput"),"Keep 草稿 ずっと");
  assert.equal(await p.evaluate(()=>window.history.length),history);
  mark("keyboard, visible focus, accessible selected state, draft, unchanged history");
  for (const [width,height] of [[320,720],[844,390],[1024,768],[1440,960]]) {
    await p.setViewportSize({width,height});
    for (const lang of ["zh-CN","en","ja"]) {
      await language(p, lang);
      await p.click(tool("image-format"));
      assert.equal(await aligned(p,trial),"image-format");
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.ok(await p.locator(trial+" [role=tab]").evaluateAll(tabs=>
        tabs.every(t=>t.scrollWidth <= t.clientWidth+1 && t.scrollHeight <= t.clientHeight+1)), lang+" "+width);
      await p.click(tool("text"));
      assert.equal(await p.inputValue("#trialTextInput"),"Keep 草稿 ずっと");
      await aligned(p,trial);
      if (width===320 || width===1440) await p.locator(trial).screenshot({path:out+"/"+mode+"-tabs-"+width+"-"+lang+".png"});
    }
  }
  mark("three live languages, wrapping, orientation, resize");
  // Isolate an async owner without changing a production handler. Focus or a
  // rejected click must not move the marker; a later ARIA commit must move it.
  const lifecycle = await p.evaluate(async () => {
    const next=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const list=document.createElement("div");
    list.setAttribute("role","tablist");
    list.setAttribute("aria-orientation","vertical");
    list.className="ds-segmented";
    list.style.cssText="display:flex;flex-direction:column;align-items:start;width:260px";
    const tabs=["A","A longer label"].map((name,i)=>{
      const tab=document.createElement("button");
      tab.setAttribute("role","tab");
      tab.setAttribute("aria-selected",String(i===0));
      tab.textContent=name;
      list.append(tab);
      return tab;
    });
    document.body.append(list);
    await next();
    const marker=list.querySelector(".seg-indicator");
    const rect=()=>marker.getBoundingClientRect();
    const initial=rect();
    tabs[1].click();
    await next();
    const rejected=rect().y===initial.y && !marker.getAnimations().length;
    tabs[0].setAttribute("aria-selected","false");
    tabs[1].setAttribute("aria-selected","true");
    await next();
    const started=marker.getAnimations().length;
    list.hidden=true;
    await next(); await next();
    const hidden=marker.getAnimations().length===0 && marker.style.opacity==="0";
    list.hidden=false;
    await next(); await next();
    const shown=Math.abs(rect().y-tabs[1].getBoundingClientRect().y)<1 && !marker.getAnimations().length;
    tabs[1].setAttribute("aria-selected","false");
    tabs[0].setAttribute("aria-selected","true");
    await next();
    list.remove();
    await next();
    return {rejected,started,hidden,shown,disposed:!marker.parentNode && marker.getAnimations().length===0};
  });
  assert.deepEqual(lifecycle,{rejected:true,started:1,hidden:true,shown:true,disposed:true});
  mark("delayed selection, vertical tabs, hide, show, detach");
  await p.context().close();
}

async function routes() {
  const p=await page();
  await open(p,"/trial?source=qa#tools");
  assert.equal(await aligned(p,rail),"trial");
  await p.locator(".v3-sidebar-nav").screenshot({path:out+"/"+mode+"-rail.png"});
  const start=await p.evaluate(()=>history.length);
  // Freeze the actual first WAAPI effect as it starts. A slow changelog
  // render can otherwise outlast the effect before Playwright regains control.
  await p.locator(rail).evaluate(m=>{
    m.animate=function(...args) {
      delete m.animate;
      const a=this.animate(...args);
      a.pause();
      a.currentTime=50;
      return a;
    };
  });
  await p.focus(nav("changelog"));
  await p.keyboard.press("Enter");
  await p.waitForURL(u=>u.pathname==="/changelog");
  const middle=await p.locator(rail).evaluate(m=>{
    const a=m.getAnimations()[0];
    if (!a) return null;
    if (a.currentTime!==50) return null;
    const pos=m.getBoundingClientRect().y;
    const y=key=>m.parentElement.querySelector('[data-v3-nav="'+key+'"]').getBoundingClientRect().y+5;
    return { pos,from:y("trial"),to:y("changelog") };
  });
  report.sidebar=middle;
  console.log("sidebar",middle);
  assert.ok(middle && middle.pos>middle.from && middle.pos<middle.to);
  await p.goBack();
  await p.waitForURL(u=>u.pathname==="/trial");
  assert.equal(new URL(p.url()).search+new URL(p.url()).hash,"?source=qa#tools");
  assert.equal(await aligned(p,rail),"trial");
  await p.goForward();
  await p.waitForURL(u=>u.pathname==="/changelog");
  assert.equal(await aligned(p,rail),"changelog");
  assert.equal(await p.evaluate(()=>history.length),start+1);
  assert.equal(await p.locator("#v3Sidebar [data-v3-nav]").count(),17);
  await p.click("#sidebarCollapseBtn");
  await p.waitForTimeout(420);
  assert.equal(await aligned(p,rail),"changelog");
  await p.click("#sidebarCollapseBtn");
  await p.waitForTimeout(420);
  await p.click(nav("trial"));
  assert.equal(await aligned(p,rail),"trial");
  mark("sidebar, keyboard, mid-transition back, forward, deep link, collapse");
  await open(p,"/login");
  const count=await p.evaluate(()=>history.length);
  await p.locator("#showLoginBtn").press("ArrowRight");
  await p.waitForURL(u=>u.pathname==="/register");
  assert.equal(await aligned(p,".auth-tabs"),"showRegisterBtn");
  assert.equal(await p.evaluate(()=>history.length),count+1);
  await p.goBack();
  await p.waitForURL(u=>u.pathname==="/login");
  assert.equal(await aligned(p,".auth-tabs"),"showLoginBtn");
  mark("one key, one confirmed route and one history entry");
  await p.fill("#usernameInput","aeris37a");
  await p.fill("#secretInput",fixture.password);
  await p.click("#loginSubmitBtn");
  await p.waitForSelector(".workspace-choice [data-enter-workspace=tools]");
  if (await p.locator("#dismissVersionNoticeBtn").isVisible()) await p.click("#dismissVersionNoticeBtn");
  await p.click(".workspace-choice [data-enter-workspace=tools]");
  await p.waitForSelector("#toolsDashboard");
  assert.equal(await aligned(p,rail),"tools");
  await p.click(nav("clipboard"));
  await p.waitForSelector("#clipboardTypeFilters");
  assert.equal(await aligned(p,rail),"clipboard");
  const group="#clipboardTypeFilters";
  await p.locator("[data-clip-filter=all]").press("ArrowRight");
  assert.equal(await p.locator("[data-clip-filter=text]").getAttribute("aria-selected"),"false");
  assert.ok(await p.locator("[data-clip-filter=text]").evaluate(t=>t.matches(":focus-visible")));
  await p.keyboard.press("Space");
  assert.equal(await p.locator("[data-clip-filter=text]").getAttribute("aria-selected"),"true");
  await aligned(p,group);
  await p.click("#workspaceSwap");
  await p.waitForSelector("#projectPicker");
  assert.equal(await aligned(p,rail),"language");
  await p.click("#workspaceSwap");
  await p.waitForSelector(group);
  assert.equal(await aligned(p,rail),"clipboard");
  mark("manual filter activation, account, actual workspace restore");
  await p.click("#v3CmdTrigger");
  await p.waitForSelector("#commandPaletteFilters [data-cmd-filter=all]");
  await p.locator("[data-cmd-filter=all]").press("End");
  assert.equal(await p.locator("[data-cmd-filter=module]").getAttribute("aria-selected"),"false");
  await p.keyboard.press("Enter");
  await p.waitForSelector('[data-cmd-filter=module][aria-selected=true]');
  await aligned(p,"#commandPaletteFilters");
  await p.keyboard.press("Escape");
  await p.waitForSelector("#commandPaletteModal",{state:"hidden"});
  await p.click("#accountMenu > summary");
  await p.click("#notificationInboxMenuBtn");
  await p.waitForSelector("#task27Inbox .nc-item");
  await p.locator("#task27Inbox [data-nc-filter=all]").press("End");
  assert.equal(await p.locator("[data-nc-filter=archived]").getAttribute("aria-selected"),"false");
  await p.keyboard.press("Space");
  await p.waitForSelector("#task27Inbox .nc-empty");
  await p.waitForSelector('[data-nc-filter=archived][aria-selected=true]');
  await aligned(p,"#task27Inbox .nc-status-tabs");
  mark("manual activation of search and dynamically mounted inbox filters");
  await p.context().close();
}

async function variants() {
  const touch=await page({isMobile:true,hasTouch:true,colorScheme:"dark",viewport:{width:390,height:844}});
  await open(touch,"/trial");
  await language(touch,"ja");
  await touch.tap(tool("image-format"));
  await aligned(touch,trial);
  await touch.tap("#siteNavToggle");
  await touch.waitForSelector("#v3Sidebar.mobile-drawer-open");
  await touch.waitForTimeout(360);
  assert.equal(await aligned(touch,rail),"trial");
  await touch.tap(nav("changelog"));
  await touch.waitForURL(u=>u.pathname==="/changelog");
  assert.equal(await touch.locator(rail).evaluate(m=>m.getAnimations().length),0);
  await touch.tap("#siteNavToggle");
  await touch.waitForTimeout(360);
  assert.equal(await aligned(touch,rail),"changelog");
  await touch.context().close();
  mark("touch, dark, ja, drawer exit and reopen");

  for(const variant of ["reduce","native","no-waapi","light","policy-off"]) {
    if (variant==="light" && mode==="webkit") continue;
    if (variant==="policy-off") await fixture.db.prepare("UPDATE task25_feature_flags SET enabled=0, revision=revision+1 WHERE flag_key='p07_accessibility'").run();
    const p=await page({ reducedMotion:variant==="reduce"?"reduce":"no-preference" });
    if (variant==="no-waapi") await p.addInitScript(()=>{ delete Element.prototype.animate; });
    if (variant==="light") {
      await p.addInitScript(()=>{ Object.defineProperty(navigator,"hardwareConcurrency",{value:2}); });
      const cdp=await p.context().newCDPSession(p);
      await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
    }
    await open(p,"/trial");
    assert.equal(await p.locator("html").getAttribute("data-p07-ui"),variant==="policy-off"?"disabled":"enabled");
    if (variant==="native") await p.evaluate(()=>{document.documentElement.dataset.androidReducedMotion="true";});
    // Record the real effect as it starts. On a throttled renderer the
    // round trip to the next Playwright command may take more than 140 ms.
    const marker = p.locator(trial+" .seg-indicator");
    await marker.evaluate(m=>{
      m.__effects=[];
      const start=m.animate;
      if (start) m.animate=function(...args) {
        const a=start.apply(this,args);
        m.__effects.push([a.effect.getTiming().duration,a.effect.getKeyframes().length]);
        return a;
      };
    });
    await p.click(tool("json"));
    await frame(p);
    const timing=await marker.evaluate(m=>m.__effects);
    assert.deepEqual(timing,variant==="light"?[[140,2]]:[]);
    assert.equal(await aligned(p,trial,variant!=="light"),"json");
    if (variant==="native") {
      await p.evaluate(()=>{document.documentElement.dataset.androidReducedMotion="false";});
      await p.click(tool("text"));
      await p.emulateMedia({reducedMotion:"reduce"});
      assert.equal(await aligned(p,trial,true),"text");
    }
    await p.context().close();
    mark(variant);
  }
}

try {
  await trialChecks();
  await routes();
  await variants();
  assert.deepEqual(report.errors,[]);
} catch(e) {
  for(const ctx of browser.contexts()) for (const p of ctx.pages()) {
    console.error(new URL(p.url()).pathname);
    await p.screenshot({path:out+"/"+mode+"-failure.png"}).catch(()=>{});
  }
  throw e;
} finally {
  await writeFile(out+"/"+mode+".json",JSON.stringify(report,null,2)+"\n");
  await browser.close();
  await fixture.close();
}
