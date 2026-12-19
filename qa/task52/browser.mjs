import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { openFixture } from "../task37/fixture.mjs";

const mode = process.argv[2] || "after";
const out = ".wrangler/task52/" + mode;
await mkdir(out, { recursive: true });
const fixture = await openFixture(process.cwd());
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
const errors = [];
const grid = "#workspaceBentoGrid";
const cards = grid + " [data-workspace-card]:visible";
const grip = "[data-workspace-drag-handle]";
const order = page => page.locator(cards).evaluateAll(nodes => nodes.map(n => n.dataset.workspaceCard));

async function editor(context) {
  const p = await context.newPage();
  p.setDefaultTimeout(8000);
  p.on("pageerror", e => errors.push(e.message));
  await p.goto(fixture.origin + "/login");
  await p.fill("#usernameInput", "aeris37a");
  await p.fill("#secretInput", fixture.password);
  await p.click("#loginSubmitBtn");
  await p.locator("#workspaceCustomizeBtn").waitFor().catch(async e => {
    console.log(new URL(p.url()).pathname,errors, (await p.locator("body").innerText()).slice(0,390)); throw e;
  });
  await p.waitForFunction(() => document.documentElement.dataset.bootState === "ready" &&
    !document.body.classList.contains("auth-transition-active"));
  await p.addLocatorHandler(p.locator("#siteMessageModal:visible"), async () => {
    await p.locator("#siteMessageAcknowledgeBtn:visible, #siteMessageCloseBtn:visible").first().click();
  });
  await p.click("#workspaceCustomizeBtn");
  await p.locator(cards).first().evaluate(el => el.scrollIntoView({block:"center", behavior:"instant"}));
  await p.waitForTimeout(650);
  return p;
}

async function points(p) {
  const a = await p.locator(cards).first().locator(grip).boundingBox();
  const b = await p.locator(cards).nth(1).boundingBox();
  return [a.x+a.width/2, a.y+a.height/2, b.x+b.width/2, b.y+b.height/2];
}

async function benchmark(context) {
  const p = await editor(context);
  const cdp = await context.newCDPSession(p);
  await cdp.send("Performance.enable");
  const metrics = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    return Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
  };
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
    tick(performance.now());
    window.finishBench = () => {
      cancelAnimationFrame(id);
      observer.disconnect();
      return {frames:frames.slice(1), tasks};
    };
  });
  for (let i=0;i<8;i++) {
    const [x,y,u,v] = await points(p);
    const before = await order(p);
    assert.ok(await p.evaluate(([x,y,grip])=>Boolean(document.elementFromPoint(x,y)?.closest(grip)),[x,y,grip]), "unobstructed handle at "+[x,y]);
    await p.mouse.move(x,y);
    await p.mouse.down();
    await p.mouse.move(u,v,{steps:12});
    await p.mouse.up();
    await p.waitForTimeout(500);
    assert.equal((await order(p))[1], before[0]);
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

async function matrix(options) {
  await fixture.db.exec("WITH RECURSIVE rows(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM rows WHERE n<80) INSERT INTO task36_clipboard_items(id,user_id,item_type,content_text,content_preview,source_device_label,is_sensitive,state,created_at,updated_at,expires_at) SELECT 'motion-'||n,'aeris37a','text','Sample '||n,'Sample '||n,'Web',0,'active',created_at,updated_at,expires_at FROM rows,task36_clipboard_items WHERE user_id='aeris37a' AND state='active' AND is_sensitive=0 AND expires_at > created_at LIMIT 80");
  assert.equal((await fixture.db.prepare("SELECT count(*) n FROM task36_clipboard_items WHERE id LIKE 'motion-%' AND expires_at>?").bind(new Date().toISOString()).first()).n,80);
  const context = await browser.newContext({...options,recordVideo:{dir:out,size:{width:1080,height:720}}});
  const p = await editor(context);
  const video = p.video();
  const first = p.locator(cards).first();
  const initial = await order(p);
  const idle = async () => p.waitForFunction(() => !document.querySelector("[data-flip-moving],[data-dragging],[data-drag-active]"));
  const shot = name => p.screenshot({path:out+"/"+name+".png"});
  await p.evaluate(() => document.addEventListener("gotpointercapture", e => window.captureId=e.pointerId));
  async function drag(steps) {
    const [x,y,u,v] = await points(p);
    await p.mouse.move(x,y);
    await p.mouse.down();
    await p.mouse.move(u,v,{steps});
    await p.waitForSelector("#workspaceBentoGrid[data-drag-active]");
    await p.waitForFunction(() => workspaceBentoGrid.hasPointerCapture(window.captureId));
    assert.equal((await order(p))[1], initial[0]);
    return [x,y,u,v];
  }
  const gap = await p.evaluate(async () => {
    const card = workspaceBentoGrid.querySelector("[data-workspace-card]:not([hidden])");
    const handle = card.querySelector("[data-workspace-drag-handle]");
    const key = key => handle.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true}));
    card.style.transform = "translateY(3px)";
    key("ArrowDown");
    await new Promise(r=>setTimeout(r,55));
    const live = card.getBoundingClientRect();
    key("ArrowUp");
    const start = card.getBoundingClientRect();
    if (card.style.transform!=="translateY(3px)") throw Error("layout transform clobbered");
    card.style.transform = "";
    return Math.hypot(live.x-start.x,live.y-start.y);
  });
  console.log("reversal discontinuity px",gap);
  assert.ok(gap < 1);
  await idle();
  for (const reason of ["Escape","pointercancel","lostpointercapture","reverse"]) {
    const [x,y] = await drag(reason==="Escape" ? 35 : 3);
    if (reason === "Escape") {
      await shot("drag");
      await p.keyboard.press("Escape");
    } else if (reason === "pointercancel") {
      await p.evaluate(()=>workspaceBentoGrid.dispatchEvent(new PointerEvent("pointercancel",{bubbles:true,pointerId:captureId})));
    } else if (reason === "lostpointercapture") {
      await p.evaluate(()=>workspaceBentoGrid.releasePointerCapture(captureId));
      await p.mouse.move(x,y);
    } else {
      await p.mouse.move(x,y,{steps:10});
    }
    await p.mouse.up();
    await idle();
    assert.deepEqual(await order(p),initial,reason);
    assert.ok(await p.locator("#workspaceSaveBtn").isDisabled());
    console.log(reason);
  }
  await drag(2);
  await p.mouse.up();
  assert.ok(await p.locator("[data-flip-moving]").count());
  await idle();
  const handle = p.locator(cards).nth(1).locator(grip);
  await handle.focus();
  await p.keyboard.press("ArrowUp");
  for (let i=0;i<10;i++) {
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("ArrowUp");
  }
  assert.ok(await first.locator(grip).evaluate(el=>el===document.activeElement));
  await idle();
  assert.deepEqual(await order(p),initial);
  await drag(10);
  await p.mouse.up();
  const changed = await order(p);
  const pref = () => fixture.db.prepare("SELECT revision FROM task37_home_preferences WHERE user_id='aeris37a'").first();
  assert.equal(await pref(), null);
  let writes = 0;
  await p.route("**/api/account/home-preferences", async route => {
    if (route.request().method()==="GET") return route.continue();
    writes++;
    await p.waitForTimeout(400);
    return writes===1 ? route.fulfill({status:503,json:{error:"offline"}}) : route.continue();
  });
  await p.click("#workspaceSaveBtn");
  await p.waitForSelector("#workspaceSyncStatus[data-state=pending]");
  assert.equal(writes,1);
  assert.equal(await pref(),null);
  await shot("pending");
  await context.setOffline(true);
  await context.setOffline(false);
  await p.waitForSelector("#workspaceSyncStatus[data-state=synced]");
  assert.equal(writes,2);
  assert.equal((await pref()).revision,1);
  await p.reload();
  await p.waitForSelector("#workspaceSyncStatus[data-state=synced]");
  assert.deepEqual(await order(p),changed);
  console.log("single revision after 503 and reconnect");
  await p.click("#workspaceCustomizeBtn");
  await p.evaluate(() => {
    document.querySelector("[data-workspace-action=down]:not(:disabled)").click();
    if (!document.querySelector("[data-flip-moving]")) throw Error("no active FLIP");
    document.querySelector("[data-workspace-card=clipboard] [data-workspace-route]").click();
  });
  await p.waitForSelector("#clipboardPage");
  assert.equal(await p.locator(grid+" [data-flip-moving]").count(),0);
  const rows = p.locator("#clipboardHistoryList [data-clip-id]");
  await rows.nth(39).waitFor({state:"attached"});
  await p.click("#clipboardLoadMoreBtn");
  await rows.nth(79).waitFor({state:"attached"});
  console.log("clipboard rows",await rows.count());
  await rows.nth(1).click();
  const id = await rows.nth(1).getAttribute("data-clip-id");
  await p.click("#clipboardDetailFavoriteBtn");
  await p.waitForSelector("#clipboardHistoryList [data-flip-moving]");
  assert.equal(await rows.first().getAttribute("data-clip-id"),id);
  await idle();
  await shot("list");
  console.log("route and clipboard favorite");
  await context.close();
  await video.saveAs(out+"/editor.webm");
}

async function variants(options) {
  for (const kind of ["touch","reduced","webview","lightweight","no-waapi"]) {
    const mobile = kind==="touch";
    const lang = mobile ? "ja" : "en";
    const ctx = await browser.newContext({...options,locale:lang,colorScheme:mobile?"dark":"light",
      hasTouch:mobile,isMobile:mobile,viewport:mobile ? {width:390,height:844} : options.viewport,
      reducedMotion:kind==="reduced"?"reduce":"no-preference"});
    const p = await editor(ctx);
    await p.locator("select.display-language").first().evaluate((el, lang)=>{
      el.value=lang;
      el.dispatchEvent(new Event("change",{bubbles:true}));
    },lang);
    await p.waitForFunction(lang=>document.documentElement.lang===lang,lang);
    await p.locator(cards).first().evaluate(el => el.scrollIntoView({block:"center",behavior:"instant"}));
    await p.waitForTimeout(350);
    console.log(kind,await p.evaluate(()=>[document.documentElement.lang,document.documentElement.dataset.theme]));
    assert.equal(await p.locator("html").getAttribute("lang"),lang);
    assert.equal(await p.locator("html").getAttribute("data-theme"),mobile?"dark":"light");
    const before = await order(p);
    const cdp = await ctx.newCDPSession(p);
    if (kind==="lightweight") {
      await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
      await p.evaluate(()=>Object.defineProperty(navigator,"hardwareConcurrency",{value:2}));
    }
    if (kind==="webview") await p.evaluate(()=>document.documentElement.dataset.androidReducedMotion="true");
    if (kind==="no-waapi") await p.evaluate(()=>Element.prototype.animate=undefined);
    if (mobile) {
      const [x,y,u,v] = await points(p);
      const send = (type,x,y) => cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y}]:[]});
      await send("touchStart",x,y);
      await send("touchMove",x,y+24);
      await send("touchMove",u,v);
      await p.waitForSelector(grid+"[data-drag-active]");
      await send("touchEnd");
    } else {
      await p.locator(cards).first().locator(grip).press("ArrowDown");
    }
    const durations = await p.locator(cards).evaluateAll(nodes => nodes.flatMap(n=>n.getAnimations()
      .filter(a=>a.effect.getKeyframes()[0].translate).map(a=>a.effect.getTiming().duration)));
    if (kind==="lightweight") assert.ok(durations.length && durations.every(d=>d===140));
    else if (!mobile) assert.deepEqual(durations,[]);
    assert.equal((await order(p))[1],before[0]);
    await p.waitForTimeout(400);
    await p.screenshot({path:out+"/"+kind+".png"});
    await p.click("#workspaceDiscardBtn");
    await ctx.close();
  }
}

try {
  const options = { viewport:{width:1440,height:960}, serviceWorkers:"block", locale:"zh-CN" };
  if (mode==="matrix") {
    await matrix(options);
    await variants(options);
  } else if (mode==="variants") await variants(options);
  else {
    const context = await browser.newContext(options);
    await benchmark(context);
    await context.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await fixture.close();
}
