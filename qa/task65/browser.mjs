import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { openFixture } from "../task37/fixture.mjs";

const mode = process.argv[2] || "matrix";
const origin = process.env.TASK65_PREVIEW;
if (origin) assert.match(origin, /^https:\/\/[0-9a-f]+\.thewyj-uk\.pages\.dev$/);
const out = "artifacts/task65/" + mode;
await mkdir(out, { recursive:true });
const fixture = origin ? { origin } : await openFixture(process.cwd());
const results = { mode, environment:origin || "Chrome + local Pages handlers and temporary D1", checks:[], reads:[], errors:[] };
const api = { status:"/api/observability/public", changelog:"/api/changelog" };
const marker = ".pull-refresh-status";
let browser;

async function scenario(path, options = {}) {
  const context = await browser.newContext({
    isMobile:true, hasTouch:true, locale:"zh-CN", viewport:{width:390,height:844},
    colorScheme:"light", serviceWorkers:"block",
    ...(mode === "record" && {recordVideo:{dir:out,size:{width:390,height:844}}}),
    ...options,
  });
  const p = await context.newPage();
  p.setDefaultTimeout(15000);
  p.on("pageerror", e => results.errors.push(e.message));
  const c = await context.newCDPSession(p);
  const endpoint = api[path];
  const button = p.locator("#"+path+"RefreshBtn");
  const page = p.locator("#"+path+"Page");
  const status = p.locator(marker);
  const url = fixture.origin + "/" + path;
  let action = "initial", fault = 0, wait = 0;
  const inflight = new Map();
  const calls = [];
  p.on("request", req => {
    const name = new URL(req.url()).pathname;
    if (name !== endpoint) {
      if (name.startsWith("/api/") && req.method() !== "GET" && name !== "/api/observability/client-events")
        results.errors.push([req.method(),name]);
      return;
    }
    const row = { action, path:name, method:req.method(), status:null };
    calls.push(row);
    results.reads.push(row);
    inflight.set(req,{row,start:performance.now()});
  });
  function end(req, code) {
    const entry = inflight.get(req);
    if (!entry) return;
    entry.row.status = code;
    entry.row.elapsedMs = Math.round(performance.now()-entry.start);
    inflight.delete(req);
  }
  p.on("requestfinished", async req => { if(inflight.has(req)) end(req,(await req.response())?.status()); });
  p.on("requestfailed", req => end(req,req.failure().errorText));
  if (!origin && mode!=="pwa") await p.route("**"+endpoint, async route => {
    const code = fault;
    if (wait) await new Promise(resolve=>setTimeout(resolve, wait));
    if (code) return route.fulfill({status:code,json:{ok:false}});
    return route.continue();
  });
  const send = (type, ...points) => c.send("Input.dispatchTouchEvent", {
    type,touchPoints:points.map(([x,y], id) => ({x,y,id})),
  });
  let startY=276;
  const down = (x=180,y=startY) => send("touchStart",[x,y]);
  const move = (dy,x=180) => send("touchMove",[x,startY+dy]);
  const up = () => send("touchEnd");
  const pull = async (dy=130,n=4,delay=0) => {
    if (action!=="nested" && action!=="non-top") {
      const heading=await page.locator("h1").boundingBox();
      startY=Math.round(heading.y+heading.height/2);
    } else startY=276;
    await down();
    for(let i=1;i<=n;i++){
      await move(Math.round(dy*i/n));
      if(delay) await p.waitForTimeout(delay);
    }
  };
  const phase = (name="") => p.waitForFunction(([selector,expected])=>{
    const node=document.querySelector(selector);
    return node && (node.dataset.phase || "")===expected;
  },[marker,name]);
  const top = () => p.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
  const scroll = () => p.evaluate(()=>scrollY);
  const shot = label => p.screenshot({path:out+"/"+path+"-"+label+".png"});
  const offset = () => page.evaluate(el=>parseFloat(el.style.translate.split(" ")[1])||0);
  const check = label => {
    console.log(path, label);
    results.checks.push(path+" "+label);
  };
  const ready = async () => {
    const [response] = await Promise.all([
      p.waitForResponse(r=>new URL(r.url()).pathname===endpoint),
      p.goto(url),
    ]);
    assert.equal(response.status(),200);
    await p.waitForFunction(()=>document.documentElement.dataset.bootState==="ready" && !document.querySelector("#entryScreen"));
    await p.locator(path==="status" ? ".status-summary-card" : "#changelogList article").first().waitFor();
    await phase();
    await p.waitForTimeout(380);
    assert.equal(await scroll(),0);
    await status.evaluate((el,endpoint)=>{
      window.refreshTimeline=[];
      new MutationObserver(()=>{
        const entries=performance.getEntriesByName(location.origin+endpoint);
        window.refreshTimeline.push({phase:el.dataset.phase || "idle",atMs:performance.now(),
          responseEndMs:entries.at(-1)?.responseEnd,completed:entries.length});
      }).observe(el,{attributes:true,attributeFilter:["data-phase"]});
    },endpoint);
  };
  try {
    await ready();
    assert.equal(calls.length,1);
    const first = calls.length;
    const content = p.locator(path==="status" ? ".status-summary-card" : "#changelogList");
    const before = await content.innerText();
    if(mode==="pwa"){
      await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:45000});
      action="offline";
      await context.setOffline(true);
      const cached=await p.reload();
      assert(cached.fromServiceWorker());
      await p.waitForFunction(()=>document.documentElement.dataset.bootState==="ready" &&
        !document.querySelector("#entryScreen") && document.documentElement.dataset.interfacePolicy==="error");
      await phase();
      await top();
      // On a new document Chrome may still report online while the transport
      // is disconnected. Check the exact feedback for the browser's signal.
      const online=await p.evaluate(()=>navigator.onLine);
      results[path]={cached:cached.fromServiceWorker(),online};
      await pull(); await phase("armed"); await up();
      await phase(online?"error":"offline");
      assert.equal(await status.innerText(),online?"刷新失败，请重试":"离线中，联网后重试");
      await phase();
      await context.setOffline(false);
      await p.waitForFunction(()=>navigator.onLine);
      action="reconnected";
      const n=calls.length;
      await top();
      await pull(); await phase("armed"); await up();
      await phase("success");
      await phase();
      await content.waitFor();
      assert.equal(calls.length,n+1);
      assert.equal(await scroll(),0);
      check("SW offline reload, pull, reconnect and live read");
      return;
    }
    if(mode==="lifecycle"){
      const gotoUpdates = async () => {
        await p.locator('#statusPage [data-site-nav="changelog"]').evaluate(el=>el.click());
        await p.locator("#changelogPage.pull-refresh").waitFor();
        assert.equal(await status.count(),1);
        assert.equal(await offset(),0);
      };
      const back = async () => {
        action="return";
        await p.goBack();
        await p.locator("#statusPage.pull-refresh").waitFor();
        await p.locator('#publicStatusRoot[aria-busy="false"] .status-summary-card').waitFor();
        assert.equal(await status.count(),1);
        await top();
      };
      action="abort";
      wait=1100;
      await pull(); await up();
      await phase("pending");
      await gotoUpdates();
      await p.waitForTimeout(1300);
      assert.equal(calls.at(-1).status,"net::ERR_ABORTED");
      assert.equal(await status.getAttribute("data-phase"),null);
      wait=0;
      await back();
      await c.send("Performance.enable");
      const listeners=async()=>{
        await p.waitForTimeout(500);
        await c.send("HeapProfiler.collectGarbage");
        return (await c.send("Performance.getMetrics")).metrics.find(m=>m.name==="JSEventListeners").value;
      };
      results.listeners=[await listeners()];
      for(let i=0;i<6;i++){
        await gotoUpdates(); await back();
        results.listeners.push(await listeners());
      }
      assert.equal(calls.length,9);
      assert.equal(results.listeners.at(-1),results.listeners[0]);
      check("SPA teardown, late read, repeated mount and GC listener counts");
      return;
    }
    if(mode==="record" || mode==="preview"){
      action="slow pull";
      wait=mode==="record"?1200:0;
      await pull(46,6,45);
      await phase("drag");
      await p.waitForTimeout(270);
      await up();
      await phase();
      assert.equal(calls.length,first);
      await p.waitForTimeout(280);
      await pull(142,16,40);
      await phase("armed");
      await shot("armed");
      await p.waitForTimeout(360);
      await up();
      if(wait) {
        await phase("pending");
        await p.waitForTimeout(450);
        await shot("pending");
      }
      await phase("success");
      await shot("success");
      await phase();
      assert.equal(calls.length,first+1);
      assert.equal(await scroll(),0);
      check("real touch refresh");
      if(mode==="record"){
        action="503";
        fault=503;
        wait=550;
        await pull(124,10,30);
        await up();
        await phase("error");
        assert((await content.innerText()).length>0);
        await phase();
        await p.waitForTimeout(650);
      }
      return;
    }
    if(mode==="variants"){
      for (const [variant,lang] of [["reduce","ja"],["webview","en"],["p07","zh-CN"]]){
        await p.selectOption("#navLanguage select",lang);
        await p.emulateMedia({reducedMotion:variant==="reduce"?"reduce":"no-preference"});
        await p.evaluate(v=>{
          document.documentElement.dataset.androidReducedMotion=String(v==="webview");
          document.documentElement.dataset.p07Ui=v==="p07"?"disabled":"enabled";
        },variant);
        action=variant;
        const n=calls.length;
        await pull();
        await phase("armed");
        assert.equal(await offset(),0);
        assert.equal(await status.innerText(),{en:"Release to refresh",ja:"指を離して更新","zh-CN":"松开刷新"}[lang]);
        await shot(variant);
        wait=500;
        await up();
        await phase("pending");
        assert.equal(await status.evaluate(el=>el.getAnimations({subtree:true}).length),0);
        await phase("success");
        await phase();
        assert.equal(calls.length,n+1);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        check(variant+" "+lang);
      }
      return;
    }
    if(mode==="desktop"){
      action="keyboard";
      wait=700;
      await button.focus();
      await p.keyboard.press("Enter");
      await phase("pending");
      await p.keyboard.press("Space");
      await phase("success");
      await phase();
      assert(await button.evaluate(b=>b===document.activeElement));
      assert.equal(calls.length,first+1);
      check("keyboard, busy and focus");
      return;
    }
    action="no refresh";
    await pull(40,8,18);
    await phase("drag");
    assert.equal(await offset(),40);
    await up();
    await phase();
    assert.equal(await offset(),0);
    await pull(120);
    await phase("armed");
    const resisted=await offset();
    assert(resisted>48 && resisted<120);
    await move(200);
    const far=await offset();
    assert(far>resisted && far-resisted<40);
    await move(25);
    await phase("drag");
    await up();
    await phase();
    check("slow, resistance and reversal");
    for(const kind of ["cancel","multitouch","escape","blur"]){
      await pull();
      await phase("armed");
      if(kind==="cancel") await send("touchCancel");
      else {
        if(kind==="multitouch") await send("touchStart",[180,startY+130],[230,startY+129]);
        if(kind==="escape") await p.keyboard.press("Escape");
        if(kind==="blur") await p.evaluate(()=>dispatchEvent(new Event("blur")));
        await up();
      }
      await phase();
      assert.equal(await offset(),0);
    }
    assert.equal(calls.length,first);
    check("touchcancel, second touch, Escape, blur");
    action="horizontal";
    await down(); await move(24,245); await move(140,300); await up();
    action="native";
    await pull(-110,10,25); await up();
    await p.waitForTimeout(500);
    assert(await scroll()>0);
    await p.evaluate(()=>scrollTo({top:450,behavior:"instant"}));
    assert.equal(await scroll(),450);
    action="non-top";
    await pull(110,12,25); await up();
    await p.waitForTimeout(480);
    assert(await scroll()<450);
    assert.equal(calls.length,first);
    action="nested";
    await top();
    await page.evaluate(el=>{
      const nested=document.createElement("div");
      nested.id="nestedProbe";
      nested.style.cssText="position:absolute;top:80px;height:200px;width:100%;overflow:auto";
      const item=document.createElement("div");
      item.style.height="1000px";
      nested.append(item);
      el.append(nested);
      nested.scrollTop=400;
    });
    assert(await p.evaluate(()=>document.elementFromPoint(180,276).closest("#nestedProbe")?.scrollTop===400));
    await pull(120,10,25); await up();
    await p.waitForTimeout(450);
    assert(await p.locator("#nestedProbe").evaluate(el=>el.scrollTop<400));
    await p.locator("#nestedProbe").evaluate(el=>el.remove());
    assert.equal(await scroll(),0);
    assert.equal(calls.length,first);
    check("horizontal, native scroll, non-top and nested scroll");
    if(path==="changelog") await fixture.db.prepare("UPDATE task11_changelog_entries SET title=?1 WHERE build='task65'").bind("Updated document").run();
    action="fast + repeated";
    wait=1450;
    await pull(140,2);
    await phase("armed");
    await up();
    await phase("pending");
    await p.waitForTimeout(360);
    await pull(); await up();
    await button.evaluate(el=>el.click());
    await p.selectOption("#navLanguage select","en");
    assert.equal(await status.innerText(),"Refreshing…");
    if(path==="status") {
      assert.match(await content.innerText(),/Aeris cloud|service|Aeris core/i);
      assert.equal(await p.locator("#publicStatusRoot").getAttribute("aria-busy"),"true");
    }
    assert.equal(calls.length,first+1);
    await shot("pending");
    await phase("success");
    if(path==="changelog") assert.match(await content.innerText(),/Updated document/);
    const timeline=await p.evaluate(()=>window.refreshTimeline);
    const completed=timeline.at(-1);
    assert.equal(completed.phase,"success");
    assert.equal(completed.completed,2);
    assert(completed.atMs>=completed.responseEndMs);
    results[path]=timeline;
    await phase();
    assert.equal(calls.length,first+1);
    assert.equal(await scroll(),0);
    assert.equal(await offset(),0);
    check("fast, delayed response, repeat, language and actual data");
    const loaded = await content.innerText();
    assert.notEqual(loaded,before);
    wait=0;
    for(const code of [500,503,"offline"]){
      action=String(code);
      fault=Number(code)||0;
      if(!fault) {
        await context.setOffline(true);
        await p.waitForFunction(()=>!navigator.onLine && document.documentElement.dataset.interfacePolicy==="error");
      }
      const n=calls.length;
      await pull(); await up();
      await phase(fault?"error":"offline");
      await shot(action);
      assert.equal(await content.innerText(),loaded);
      await phase();
      assert.equal(calls.length,n+1);
      assert.equal(await offset(),0);
      if(!fault) {
        await context.setOffline(false);
        await p.waitForFunction(()=>navigator.onLine && document.documentElement.dataset.interfacePolicy==="enabled");
      }
      check(action+" retained data");
    }
    action="reconnected";
    await pull(); await up();
    await phase("success");
    await phase();
    assert.equal(await scroll(),0);
    check("online recovery");
    action="abort";
    wait=950;
    await pull(); await up();
    await phase("pending");
    await p.keyboard.press("Escape");
    await phase();
    await p.waitForTimeout(1050);
    assert.equal(await status.getAttribute("data-phase"),null);
    assert.equal(await offset(),0);
    assert.match(calls.at(-1).status,/ABORTED/);
    check("abort pending read");
    if(path==="changelog"){
      wait=0;
      for (const target of ["/changelog?view=roadmap","/changelog?view=android","/trial"]){
        action="startup "+target;
        const [startup]=await Promise.all([
          p.waitForResponse(r=>new URL(r.url()).pathname===endpoint),
          p.goto(fixture.origin+target),
        ]);
        assert.equal(startup.status(),200);
        await p.waitForFunction(()=>document.documentElement.dataset.bootState==="ready");
        assert.equal(await status.count(),0);
        assert.equal(await button.isVisible(),false);
      }
      check("excluded views");
    }
  } catch(e) {
    await shot("failed");
    console.log(calls,await status.allTextContents(),results.errors);
    throw e;
  } finally {
    const video=p.video();
    await context.close();
    if(video) await video.saveAs(out+"/"+path+".webm");
  }
}

try {
  if(!origin) await fixture.db.prepare(`INSERT INTO task11_changelog_entries(version,build,release_date,title,created_at,updated_at)
    VALUES ('2026.01.01.1','task65','2026-01-01','Test document',datetime('now'),datetime('now'))`).run();
  browser = await chromium.launch({channel:"chrome"});
  results.browser=browser.version();
  for(const path of mode==="lifecycle"?["status"]:Object.keys(api)) await scenario(path,mode==="pwa"
    ? {serviceWorkers:"allow"} : mode==="desktop"
    ? {isMobile:false,hasTouch:false,viewport:{width:1440,height:960},locale:"en"}
    : mode==="variants" ? {viewport:{width:320,height:780},colorScheme:"dark"}
    : path==="changelog" && mode==="record" ? {locale:"ja",colorScheme:"dark"} : {});
  assert.deepEqual(results.errors,[]);
  assert(results.reads.every(r=>r.method==="GET" && (typeof r.status==="number" || r.status?.startsWith("net::"))));
  for (const row of results.reads) {
    if (row.action==="abort") assert.equal(row.status,"net::ERR_ABORTED");
    else if(row.action==="offline") {
      if(mode==="pwa") assert.match(row.status,/^net::ERR_(FAILED|INTERNET_DISCONNECTED)$/);
      else assert.equal(row.status,"net::ERR_INTERNET_DISCONNECTED");
    }
    else assert.equal(row.status,Number(row.action)||200);
  }
  if(!origin){
    const row=await fixture.db.prepare("SELECT count(*) AS n FROM task33_idempotency_records").first();
    assert.equal(row.n,0);
    results.outboxClaims=row.n;
  }
  results.passed=true;
} finally {
  await browser?.close();
  await fixture.close?.();
  await writeFile(out+"/network.json",JSON.stringify(results,null,2)+"\n");
}
