import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { openFixture } from "../task37/fixture.mjs";

const mode = process.argv[2] || "matrix";
const out = ".wrangler/task61/" + mode;
const detail = "#workspaceDetailModal";
const search = "#commandPaletteModal";
const preview = '[data-workspace-preview="learning"]';
const trigger = "#homeLauncherSearchBtn";
const handle = ".ds-sheet-handle";
const viewport = {width:390, height:844};
const errors = [];
await mkdir(out, {recursive:true});
const fixture = await openFixture(process.cwd());
const browser = await chromium.launch({channel:"chrome"});

async function login(ctx, user = "aeris37a") {
  const p = await ctx.newPage();
  p.setDefaultTimeout(20000);
  p.on("pageerror", e => errors.push(e.message));
  await p.goto(fixture.origin + "/login");
  await p.fill("#usernameInput", user);
  await p.fill("#secretInput", fixture.password);
  await p.click("#loginSubmitBtn");
  await p.locator("#workspaceCustomizeBtn").waitFor();
  await p.waitForFunction(() => document.documentElement.dataset.bootState === "ready" &&
    !document.body.classList.contains("auth-transition-active"));
  await p.addLocatorHandler(p.locator("#siteMessageModal:visible"), async () => {
    await p.locator("#siteMessageAcknowledgeBtn:visible, #siteMessageCloseBtn:visible").first().click();
  });
  return p;
}

async function open(p, id) {
  await p.click(id === detail ? preview : trigger);
  await p.locator(id + " .modal-panel").waitFor();
  await p.waitForTimeout(430);
}

async function point(p, selector) {
  const r = await p.locator(selector).boundingBox();
  return [r.x + r.width / 2, r.y + r.height / 2];
}

async function benchmark(p) {
  for (const id of [search,detail]) {
    await open(p,id);
    await p.screenshot({path:out + "/" + id.slice(1) + ".png"});
    if (id === search) { await p.keyboard.press("Escape"); await p.waitForTimeout(350); }
  }
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Performance.enable");
  const metrics = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    return Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
  };
  const [x,y] = await point(p, detail + " " + handle);
  const start = await metrics();
  await p.evaluate(() => {
    const frames = [], tasks = [];
    let last, id;
    function tick(now) {
      if (last) frames.push(now-last);
      last = now;
      id = requestAnimationFrame(tick);
    }
    const observer = new PerformanceObserver(list => tasks.push(...list.getEntries().map(t=>t.duration)));
    observer.observe({type:"longtask"});
    id = requestAnimationFrame(tick);
    window.finishBench = () => {
      cancelAnimationFrame(id);
      observer.disconnect();
      return {frames, tasks};
    };
  });
  for (let i=0; i<8; i++) {
    await p.mouse.move(x,y);
    await p.mouse.down();
    await p.mouse.move(x,y+42,{steps:12});
    await p.waitForTimeout(95);
    const moved = (await point(p, detail+" "+handle))[1]-y;
    assert.ok(Math.abs(moved-42)<2, "drag displacement "+moved);
    await p.mouse.up();
    await p.waitForTimeout(500);
    assert.ok(Math.abs((await point(p, detail+" "+handle))[1]-y)<1);
  }
  const {frames,tasks} = await p.evaluate(() => finishBench());
  const end = await metrics();
  const sorted = frames.toSorted((a,b)=>a-b);
  const report = {chrome:browser.version(), count:frames.length, p50:sorted[Math.floor(frames.length*.5)],
    p95:sorted[Math.floor(frames.length*.95)], max:sorted.at(-1), over25:frames.filter(t=>t>25).length,
    missed60:frames.reduce((n,t)=>n+Math.max(0,Math.round(t*0.06)-1),0), tasks};
  for (const k of ["LayoutCount","RecalcStyleCount","TaskDuration","ScriptDuration","JSHeapUsedSize","JSEventListeners","Nodes"])
    report[k] = end[k]-start[k];
  console.log(report);
  await writeFile(out + "/performance.json",JSON.stringify({...report,frames},null,2)+"\n");
}
async function language(p, locale) {
  await p.locator("select.display-language").first().evaluate((el, value) => {
    el.value = value;
    el.dispatchEvent(new Event("change", {bubbles:true}));
  }, locale);
  await p.waitForFunction(value => document.documentElement.lang === value, locale);
}

async function matrix(p) {
  const rows = [];
  for (const lang of ["zh-CN","en","ja"]) {
    await language(p,lang);
    for (const theme of ["light","dark"]) {
      await p.emulateMedia({colorScheme:theme});
      await p.waitForFunction(t => document.documentElement.dataset.theme === t, theme);
      for (const width of [320,390,640,760,761,768,1024,1440,1920]) {
        await p.setViewportSize({width, height:width === 320 ? 568 : width > 980 ? 1080 : 844});
        for (const id of [detail,search]) {
          await open(p,id);
          const m = await p.locator(id).evaluate(layer => {
            const panel = layer.querySelector(".modal-panel");
            const grip = layer.querySelector(".ds-sheet-handle");
            const close = layer.querySelector(".modal-close");
            const r = panel.getBoundingClientRect();
            const hit = el => {
              const {x,y,width,height} = el.getBoundingClientRect();
              return el.contains(document.elementFromPoint(x+width/2,y+height/2));
            };
            return {mode:layer.dataset.sheetMode,stop:panel.dataset.sheetStop, top:r.top,
              bottomGap:innerHeight-r.bottom, bottomPadding:parseFloat(getComputedStyle(panel).paddingBottom), width:r.width, dx:panel.scrollWidth-panel.clientWidth,
              pageDX:document.documentElement.scrollWidth-innerWidth,
              focus:document.activeElement.id, lock:document.body.classList.contains("modal-open"),
              filterOverflow:[...layer.querySelectorAll("[data-cmd-filter]")].some(el=>el.scrollWidth>el.clientWidth+1),
              closeHeight:close.offsetHeight, named:Boolean(document.getElementById(panel.getAttribute("aria-labelledby"))?.textContent.trim()),
              close:hit(close) && !!close.getAttribute("aria-label"), grip:grip?.getAttribute("aria-label"),
              gripHeight:grip?.offsetHeight, gripHit:grip && hit(grip)};
          });
          const key = [lang,theme,width,id.slice(1)].join("-");
          rows.push({key,...m});
          if (width===320 || width===390 || (width===1440 && lang==="en"))
            await p.screenshot({path:out+"/"+key+".png"});
          const mobile = width <= 760;
          const ok = m.mode===(mobile?"drawer":"modal") && m.named && m.lock && m.close && m.dx<=1 &&
            m.pageDX<=1 && m.top>=-1 && m.bottomGap>=-1 &&
            (mobile ? m.bottomPadding>=8 && !m.filterOverflow && m.closeHeight>=44 && m.gripHeight>=44 && m.gripHit && Math.abs(m.bottomGap)<1 &&
              m.grip === ({"zh-CN":"展开面板",en:"Expand panel",ja:"パネルを広げる"})[lang] : !m.stop && !m.grip);
          if (!ok) {
            console.error(key,m);
            await p.screenshot({path:out+"/fail-"+key+".png"});
          }
          rows.at(-1).ok = ok;
          await p.keyboard.press("Escape");
          await p.waitForSelector(id,{state:"hidden"});
          assert.equal(await p.evaluate(()=>document.body.classList.contains("modal-open")),false);
        }
      }
      console.log(lang,theme,rows.length);
      await writeFile(out+"/results.json",JSON.stringify(rows,null,2)+"\n");
    }
  }
  assert.deepEqual(rows.filter(r=>!r.ok).map(r=>r.key),[]);
}

function touchDriver(cdp) {
  return (type,x,y) => cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x==null?[]:[{x,y,id:1}]});
}

async function gestures(p) {
  const cdp = await p.context().newCDPSession(p);
  const touch = touchDriver(cdp);
  const grip = id => id+" "+handle;
  const top = async id => (await p.locator(id+" .modal-panel").boundingBox()).y;
  const stop = async (id,expected) => {
    await p.waitForSelector(id+" [data-sheet-stop="+expected+"]:not([data-sheet-dragging])");
    assert.equal(await p.locator(id+" .modal-panel").evaluate(el=>el.style.translate),"");
  };
  const drag = async (id, offsets, delay=24, end="touchEnd") => {
    const [x,y] = await point(p,grip(id));
    await touch("touchStart",x,y);
    for (const dy of offsets) {
      await touch("touchMove",x,y+dy);
      await p.waitForTimeout(delay);
    }
    if (end) await touch(end);
  };
  const unlock = async id => {
    await p.waitForSelector(id,{state:"hidden"});
    assert.equal(await p.locator(id+" .modal-panel").evaluate(el=>[el.style.translate,el.style.getPropertyValue("--ds-sheet-rest"),el.dataset.sheetDragging,el.dataset.sheetStop].every(v=>!v)),true);
    assert.deepEqual(await p.evaluate(()=>[document.body.classList.contains("modal-open"),
      document.querySelector("#appShell")?.inert, document.querySelector("#v3AppFrame")?.inert]),[false,false,false]);
  };
  await open(p,detail);
  await stop(detail,"half");
  const lower = await top(detail);
  await drag(detail,[24,42,70,92,72,46,14],40);
  await stop(detail,"half");
  await drag(detail,[-22,-49,-78,-103,-136,-154],65);
  await stop(detail,"full");
  const upper = await top(detail);
  assert.ok(lower-upper>150);
  const footerY = (await point(p,"#workspaceDetailActions"))[1];
  await drag(detail,[-32,-72,-125],35,null);
  assert.ok(Math.abs((await point(p,"#workspaceDetailActions"))[1]-footerY)<1);
  const resisted = upper - await top(detail);
  assert.ok(resisted>15 && resisted<56, "upward resistance "+resisted);
  await touch("touchEnd");
  await stop(detail,"full");
  await drag(detail,[22,70,130,100,68,32],22);
  await stop(detail,"full");
  await drag(detail,[30,70,118,166,214,256],30,"touchCancel");
  await stop(detail,"full");
  await drag(detail,[25,61,115,159],30);
  await stop(detail,"half");
  await drag(detail,[42,115,180,230],35,"touchCancel");
  await stop(detail,"half");
  assert.equal(await top(detail),lower);
  console.log("drag, resistance, reversal and cancel", {lower,upper,resisted});

  // Catch a spring while it is travelling. Compare the actual drawn position
  // synchronously on pointerdown, before any movement by the new pointer.
  const button = p.locator(grip(detail));
  await button.evaluate(el=>{
    el.addEventListener("pointerdown",()=>{
      if (!el.closest("[data-sheet-dragging]")) return;
      const y = el.getBoundingClientRect().y;
      queueMicrotask(()=>{window.sheetJump = Math.abs(el.getBoundingClientRect().y-y);});
    });
  });
  const [x] = await point(p,grip(detail));
  const y = upper + 31;
  await p.mouse.move(x,y);
  await button.focus();
  await p.keyboard.press("Enter");
  await p.waitForFunction(y=>{
    const h=document.querySelector("#workspaceDetailModal [data-sheet-dragging] .ds-sheet-handle");
    return h && h.getBoundingClientRect().y<y;
  },y-4);
  await p.mouse.down();
  await p.mouse.move(x,y+86,{steps:5});
  await p.waitForTimeout(45);
  const jump = await p.evaluate(()=>window.sheetJump);
  console.log("interruption jump", jump);
  assert.ok(jump<1);
  assert.ok(await p.locator(detail+" [data-sheet-dragging]").count());
  await p.keyboard.press("Escape");
  await p.mouse.up();
  await stop(detail,"half");
  await p.waitForTimeout(320);
  assert.equal(await button.isVisible(),true);
  const [u,v] = await point(p,grip(detail));
  for (const action of ["blur","lost","horizontal"]) {
    await p.mouse.move(u,v);
    await p.mouse.down();
    if (action==="horizontal") await p.mouse.move(u+96,v+30,{steps:4});
    else {
      await p.mouse.move(u,v+176,{steps:6});
      await p.waitForSelector(detail+" [data-sheet-dragging]");
      if (action==="blur") await p.evaluate(()=>window.dispatchEvent(new Event("blur")));
      else await button.evaluate(el=>el.releasePointerCapture(1));
    }
    await p.mouse.up();
    await stop(detail,"half");
  }
  await button.focus();
  await p.keyboard.press("Enter");
  await stop(detail,"full");
  await p.keyboard.press("ArrowDown");
  await stop(detail,"half");
  await p.keyboard.press("Shift+Tab");
  assert.equal(await p.evaluate(()=>document.activeElement === document.querySelector("#workspaceDetailActions button:last-child")),true);
  await p.keyboard.press("Tab");
  assert.equal(await button.evaluate(el=>document.activeElement===el),true);
  await p.setViewportSize({width:761,height:840});
  await p.waitForSelector(detail+'[data-sheet-mode="modal"]');
  assert.equal(await p.evaluate(()=>document.activeElement.id),"closeWorkspaceDetailBtn");
  await p.setViewportSize(viewport);
  await stop(detail,"half");
  await p.keyboard.press("Escape");
  await unlock(detail);
  assert.equal(await p.locator(preview).evaluate(el=>el===document.activeElement),true);
  await open(p,detail);
  await drag(detail,[31,90,110],25,"touchCancel");
  await stop(detail,"half");
  await p.touchscreen.tap(190,140);
  await unlock(detail);
  console.log("interrupt, lost capture, blur, keyboard, focus, backdrop and scroll lock");
  await open(p,search);
  await stop(search,"half");
  assert.equal(await p.evaluate(()=>document.activeElement.id),"commandPaletteInput");
  await p.keyboard.press("Alt+ArrowUp");
  await stop(search,"full");
  await p.keyboard.press("Alt+ArrowDown");
  await stop(search,"half");
  const list = p.locator("#commandPaletteList");
  const [lx,ly] = await point(p,"#commandPaletteList");
  const background = await p.evaluate(()=>scrollY);
  const count = await list.locator("[role=option]").count();
  assert.ok(count>=20);
  for (const sign of [1,-1,1]) {
    await touch("touchStart",lx,ly+sign*72);
    for (let i=1;i<=9;i++) await touch("touchMove",lx,ly+sign*(72-i*16));
    await touch("touchEnd");
    await p.waitForTimeout(330);
    if (sign>0) assert.ok(await list.evaluate(el=>el.scrollTop>40));
    assert.equal(await p.evaluate(()=>scrollY),background);
    await stop(search,"half");
  }
  const bottom = await list.evaluate(el=>{ el.scrollTop=el.scrollHeight; return el.scrollTop; });
  assert.ok(bottom>0);
  await drag(search,[24,61,72],35,"touchCancel");
  await stop(search,"half");
  assert.equal(await list.evaluate(el=>el.scrollTop),bottom);
  console.log("native scroll",count,bottom);
  await p.fill("#commandPaletteInput","json");
  await language(p,"ja");
  await p.waitForTimeout(400);
  assert.equal(await p.inputValue("#commandPaletteInput"),"json");
  assert.equal(await p.getAttribute(grip(search),"aria-label"),"パネルを広げる");
  await p.locator("#commandPaletteInput").focus();
  for(let i=0;i<6;i++) await p.keyboard.press("Tab");
  assert.equal(await p.evaluate(()=>{
    const seg=document.querySelector("#commandPaletteFilters");
    const active=seg.querySelector("[aria-selected=true]").getBoundingClientRect();
    return active.right<=seg.getBoundingClientRect().right+1 && active.left>=seg.getBoundingClientRect().left-1;
  }),true);
  await p.locator("#commandPaletteInput").focus();
  await p.evaluate(()=>{
    Object.defineProperties(visualViewport,{height:{value:338,configurable:true},offsetTop:{value:43,configurable:true}});
    visualViewport.dispatchEvent(new Event("resize"));
    visualViewport.dispatchEvent(new Event("scroll"));
  });
  await p.waitForTimeout(350);
  await p.screenshot({path:out+"/keyboard.png"});
  const keyboard = await p.evaluate(()=>["#commandPaletteInput",".v3-cmd-close-btn","#commandPaletteModal .modal-panel"].map(s=>{
    const r = document.querySelector(s).getBoundingClientRect();
    return [r.top,r.bottom];
  }));
  assert.ok(keyboard.every(([a,b])=>a>=42&&b<=382),JSON.stringify(keyboard));
  assert.equal(await p.evaluate(()=>document.activeElement.id),"commandPaletteInput");
  await p.evaluate(()=>{
    delete visualViewport.height;
    delete visualViewport.offsetTop;
    visualViewport.dispatchEvent(new Event("resize"));
  });
  await p.waitForTimeout(280);
  await stop(search,"half");
  await drag(search,[28,90,155],28,null);
  await p.setViewportSize({width:844,height:390});
  await touch("touchCancel");
  await p.waitForTimeout(460);
  assert.equal(await p.getAttribute(search,"data-sheet-mode"),"modal");
  assert.equal(await p.locator(grip(search)).count(),0);
  assert.equal(await p.inputValue("#commandPaletteInput"),"json");
  await p.setViewportSize(viewport);
  await stop(search,"half");
  await touch("touchStart",4,395);
  await touch("touchMove",98,575);
  await touch("touchEnd");
  await stop(search,"half");
  await drag(search,[32,95,205],15);
  await unlock(search);
  console.log("locale, keyboard viewport, rotation, edge and fling", keyboard);
  await open(p,detail);
  await drag(detail,[35,95,162,212],16);
  await unlock(detail);
}

async function admin(p) {
  await p.goto(fixture.origin+"/admin");
  await p.waitForSelector("#adminPanel[aria-busy=false]");
  await p.locator("#adminUserList [data-user-id='aeris37a'] [data-admin-edit]").first().click();
  await p.waitForSelector("#adminEditModal .admin-detail-panel");
  await p.waitForTimeout(650);
  const writes = [];
  p.on("request", req => {
    if (req.method() !== "GET" && new URL(req.url()).pathname.startsWith("/api/admin/")) writes.push(req.method());
  });
  const input = p.locator("#adminMembershipNote");
  await input.fill("QA unsaved");
  const cdp = await p.context().newCDPSession(p);
  const touch = touchDriver(cdp);
  const [x,y] = await point(p,"#adminEditTitle");
  await touch("touchStart",x,y);
  await touch("touchMove",x,y+225);
  await touch("touchEnd");
  await p.waitForTimeout(520);
  assert.equal(await input.isVisible(),true);
  assert.equal(await input.inputValue(),"QA unsaved");
  assert.equal(await p.locator("#adminEditModal .ds-sheet-handle").count(),0);
  await p.keyboard.press("Escape");
  await p.waitForSelector("#confirmModal [role=alertdialog]");
  assert.equal(await p.locator("#confirmModal .ds-sheet-handle").count(),0);
  await touch("touchStart",...await point(p,"#confirmTitle"));
  await touch("touchMove",x,y+300);
  await touch("touchEnd");
  await p.waitForTimeout(400);
  assert.equal(await p.locator("#confirmModal").isVisible(),true);
  await p.click("#cancelConfirmBtn");
  await p.waitForSelector("#confirmModal",{state:"hidden"});
  assert.equal(await input.inputValue(),"QA unsaved");
  assert.equal(await p.evaluate(()=>document.body.classList.contains("modal-open")),true);
  assert.deepEqual(writes,[]);
  console.log("dirty admin, nested confirmation, draft and scroll lock preserved. No admin writes.");
}

async function recovery(p) {
  await p.goto(fixture.origin+"/?native-navigation=1");
  await p.waitForSelector(preview);
  await p.waitForFunction(()=>window.WYJAndroidNavigation && !document.body.classList.contains("auth-transition-active"));
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Performance.enable");
  const listeners = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    return (await cdp.send("Performance.getMetrics")).metrics.find(m=>m.name==="JSEventListeners").value;
  };
  const grip = p.locator(detail+" "+handle);
  await p.emulateMedia({reducedMotion:"reduce"});
  let before;
  for (let i=0;i<12;i++) {
    await p.click(preview);
    await grip.waitFor();
    await grip.tap();
    const attrs = await p.locator(detail+" .modal-panel").evaluate(el=>[el.dataset.sheetStop,el.style.translate,el.getAnimations().length]);
    assert.deepEqual(attrs,["full","",0]);
    assert.equal(await p.evaluate(()=>window.WYJAndroidNavigation.back()),true);
    await p.waitForSelector(detail,{state:"hidden"});
    assert.equal(await grip.count(),0);
    if (i===2) before = await listeners();
  }
  const after = await listeners();
  console.log("repeated openings, listeners",before,after);
  assert.ok(after<=before);
  await p.emulateMedia({reducedMotion:"no-preference"});
  await p.evaluate(()=>document.documentElement.dataset.androidReducedMotion="true");
  await open(p,search);
  await p.locator(search+" "+handle).tap();
  assert.equal(await p.getAttribute(search+" .modal-panel","data-sheet-stop"),"full");
  await p.click(search+" .modal-close");
  await p.waitForSelector(search,{state:"hidden"});
  await p.evaluate(()=>delete document.documentElement.dataset.androidReducedMotion);
  await open(p,detail);
  const [x,y]=await point(p,detail+" "+handle);
  await p.mouse.move(x,y);
  await p.mouse.down();
  await p.mouse.move(x,y+210,{steps:4});
  await p.mouse.up();
  await p.evaluate(()=>{window.WYJAndroidNavigation.back(); document.querySelector('[data-workspace-preview="learning"]').click();});
  await p.waitForTimeout(550);
  assert.equal(await p.getAttribute(detail+" .modal-panel","data-sheet-stop"),"half");
  await p.keyboard.press("Escape");
  await p.waitForSelector(detail,{state:"hidden"});
  await fixture.db.prepare("UPDATE task25_feature_flags SET enabled=0, revision=revision+1 WHERE flag_key='p07_accessibility'").run();
  await p.reload();
  await p.waitForSelector(preview);
  await p.waitForFunction(()=>document.documentElement.dataset.p07Ui==="disabled");
  await open(p,detail);
  await grip.tap();
  assert.equal(await p.getAttribute(detail+" .modal-panel","data-sheet-stop"),"full");
  await p.keyboard.press("Escape");
  await p.waitForSelector(detail,{state:"hidden"});
  await open(p,search);
  await p.screenshot({path:out+"/disabled.png"});
  assert.equal(await p.evaluate(()=>document.activeElement.id),"commandPaletteInput");
  await p.click(search+" .modal-close");
  await p.waitForSelector(search,{state:"hidden"});
  console.log("native navigation simulation, reduced motion, reopen, P07 disabled");
}

async function record(ctx) {
  const p = await ctx.newPage();
  await p.goto(fixture.origin+"/");
  await p.waitForSelector(preview);
  await p.waitForFunction(()=>!document.body.classList.contains("auth-transition-active"));
  const touch = touchDriver(await ctx.newCDPSession(p));
  const pause = ms=>p.waitForTimeout(ms);
  const swipe = async (id, points) => {
    const [x,y] = await point(p,id);
    await touch("touchStart",x,y);
    for (const [dy,steps] of points) {
      const from = swipe.dy || 0;
      for(let i=1;i<=steps;i++) {
        await touch("touchMove",x,y+from+(dy-from)*i/steps);
        await pause(19);
      }
      swipe.dy=dy;
    }
    swipe.dy=0;
    await touch("touchEnd");
    await pause(650);
  };
  await pause(1000);
  await open(p,detail);
  await swipe(detail+" "+handle,[[74,10],[-132,24]]);
  await swipe(detail+" "+handle,[[-104,14],[-78,4]]);
  await swipe(detail+" "+handle,[[118,18]]);
  await swipe(detail+" "+handle,[[238,4]]);
  await p.waitForSelector(detail,{state:"hidden"});
  await open(p,search);
  await swipe(search+" "+handle,[[-233,22]]);
  await swipe("#commandPaletteList",[[-175,18]]);
  await p.locator(search+" "+handle).tap();
  await pause(720);
  await swipe(search+" "+handle,[[102,12],[12,12]]);
  await swipe(search+" "+handle,[[242,5]]);
  await p.waitForSelector(search,{state:"hidden"});
  await pause(750);
  const video=p.video();
  await p.close();
  await video.saveAs(out+"/sheets.webm");
}

try {
  const ctx = await browser.newContext({recordVideo:mode==="record"?{dir:out,size:viewport}:undefined, viewport, isMobile:true, hasTouch:true, serviceWorkers:"block", locale:"zh-CN"});
  const p = await login(ctx, mode === "admin" ? "owner37x" : "aeris37a");
  if (mode === "matrix") await matrix(p);
  else if (mode === "before" || mode === "after") await benchmark(p);
  else if (mode === "admin") await admin(p);
  else if (mode==="recovery") await recovery(p);
  else if (mode==="record") await record(ctx);
  else await gestures(p);
  assert.deepEqual(errors, []);
  await ctx.close();
} finally {
  await browser.close();
  await fixture.close();
}
