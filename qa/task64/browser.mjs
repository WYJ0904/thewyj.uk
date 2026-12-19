import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { openFixture } from "../task37/fixture.mjs";

const mode = process.argv[2] || "flow";
const out = "artifacts/task64/" + mode;
await mkdir(out, {recursive:true});
const fixture = await openFixture(process.cwd());
const errors = [], results = [];
let browser;
const ledger = "#financeTransactionList .finance-transaction";
const inbox = "#task27Inbox .nc-item";
const action = ".swipe-action";
const archive = "/api/notifications/archive";
const wait = ms => new Promise(r=>setTimeout(r,ms));

async function setup({locale="zh-CN", colorScheme="light", width=390, reduce=false, p07=true}={}) {
  await fixture.db.prepare("UPDATE task25_feature_flags SET enabled=?1 WHERE flag_key='p07_accessibility'").bind(Number(p07)).run();
  const mobile = width < 768;
  const viewport = {width,height:mobile ? 844 : 960};
  const ctx = await browser.newContext({viewport,locale,colorScheme,isMobile:mobile,hasTouch:true,
    reducedMotion:reduce?"reduce":"no-preference",serviceWorkers:"block"});
  const p = await ctx.newPage();
  p.setDefaultTimeout(12000);
  const cdp = await ctx.newCDPSession(p);
  p.on("pageerror",e=>errors.push(e.message));
  const writes = [];
  p.on("request",r=>{
    const path = new URL(r.url()).pathname;
    if(r.method()==="POST" && /^\/api\/(notifications|finance|messages)\//.test(path)) writes.push(path);
  });
  await p.addLocatorHandler(p.locator("#siteMessageModal:visible"), async () => {
    await p.locator("#siteMessageAcknowledgeBtn:visible, #siteMessageCloseBtn:visible").first().click();
  });
  const visible = selector=>p.locator(selector).first().waitFor({state:"visible"});
  const ready = ()=>p.waitForFunction(()=>document.documentElement.dataset.bootState==="ready"
    && !document.body.classList.contains("auth-transition-active"));
  async function login(user="aeris37a",navigate=true) {
    if(navigate)await p.goto(fixture.origin+"/login");
    await ready();
    await p.fill("#usernameInput",user);
    await p.fill("#secretInput",fixture.password);
    await p.press("#secretInput","Enter");
    await p.waitForFunction(name=>document.querySelector("#accountBadge")?.textContent.includes(name),user);
    await visible("#authHomeLauncher");
    if(await p.locator("#dismissVersionNoticeBtn").isVisible())await p.click("#dismissVersionNoticeBtn");
    if(await p.locator("html").getAttribute("lang")!==locale){
      const saved = p.waitForResponse(r=>r.url().endsWith("/api/account/display-language")&&r.request().method()==="POST");
      await p.locator("select.display-language").first().evaluate((el,lang)=>{
        el.value=lang;
        el.dispatchEvent(new Event("change",{bubbles:true}));
      },locale);
      assert.equal((await saved).status(),200);
    }
  }
  async function bell() {
    if(await p.locator("#notificationBellBtn").isVisible()) await p.click("#notificationBellBtn");
    else {
      await p.click("#accountMenu > summary");
      await p.click("#notificationInboxMenuBtn");
    }
    await visible(inbox);
    await p.locator("#task27Inbox [data-nc-progress]").waitFor({state:"hidden"});
    await wait(250);
  }
  async function finance() {
    await p.goto(fixture.origin+"/finance");
    await ready();
    await p.click("#financeTabLedger");
    await visible(ledger);
    await wait(650);
  }
  const point = async row=>{
    await row.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    await wait(90);
    const {x,y,width,height} = await row.boundingBox();
    return {x:Math.round(x+width*.63),y:Math.round(y+Math.min(height*.32,32))};
  };
  const touch = (type,pt,timestamp)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:pt?[pt]:[],timestamp});
  async function swipe(row, distances=[18,42,77,103], {cancel=false, pause=15, start, vertical=false, sample=false}={}) {
    const {x,y}=start || await point(row);
    const trace=[];
    await touch("touchStart",{x,y});
    for(const delta of distances){
      await touch("touchMove",vertical?{x:x-2,y:y-delta}:{x:x-delta,y});
      if(pause)await wait(pause);
      if(sample)trace.push(await row.evaluate(el=>({
        offset:parseFloat(el.style.getPropertyValue("--swipe-x"))||0,
        opacity:Number(el.querySelector(".swipe-action")?.style.opacity)||0
      })));
    }
    await touch(cancel?"touchCancel":"touchEnd");
    return trace;
  }
  const quiet=async()=>{
    await p.locator(action).waitFor({state:"detached"});
    assert.equal(await p.locator("[data-swiping]").count(),0);
  };
  const expanded=async(row)=>{
    await row.locator(".swipe-action:enabled").waitFor({state:"visible"});
    assert.equal(await p.locator(action).count(),1);
  };
  const shot=name=>p.screenshot({path:out+"/"+name+".png"});
  return {p,ctx,cdp,login,bell,finance,point,touch,swipe,quiet,expanded,shot,writes,visible};
}

async function flow() {
  const {p,ctx,login,bell,finance,swipe,quiet,expanded,shot,writes,visible,point,touch}=await setup();
  const row=p.locator(inbox).first();
  const tx=p.locator(ledger).first();
  try {
    await login();
    await bell();
    // Login can acknowledge a site message. Track every write from this point.
    writes.splice(0);
    const trace=await swipe(row,[12,25,40,55,70,90],{pause:45,sample:true});
    console.log("trace",trace);
    await expanded(row);
    assert.ok(trace[1].opacity>0 && trace[1].opacity<trace[4].opacity);
    assert.ok(trace[4].offset<trace[1].offset);
    await wait(350);
    await shot("inbox");
    assert.equal(writes.length,0);
    await swipe(row,[-14,-36,-80]);
    await quiet();
    await swipe(row,[15,42,71,42,15,6]);
    await quiet();
    await swipe(row,[8,17,32],{pause:100});
    await quiet();
    // Same 32 px, below half the 80 px action. Only the fast release snaps open.
    const start=await point(row);
    const at=Date.now()/1000-.04;
    await touch("touchStart",start,at);
    await touch("touchMove",{...start,x:start.x-15},at+.012);
    await touch("touchMove",{...start,x:start.x-32},at+.025);
    await touch("touchEnd",null,at+.030);
    await expanded(row);
    await p.keyboard.press("Escape");
    await quiet();
    await visible(inbox);
    await swipe(row,[15,62],{cancel:true});
    await quiet();
    const {y}=await point(row);
    await swipe(row,[16,40,64],{start:{x:382,y}});
    await quiet();
    await swipe(row,[-14,-38,-84],{start:{x:8,y}});
    await quiet();
    await swipe(row,[18,35,90]);
    await expanded(row);
    await p.tap(".nc-item-hit");
    await quiet();
    assert.equal(await p.locator(".nc-root.is-detail-open").count(),0);
    assert.deepEqual(writes,[]);
    console.log("swipes done");
    await swipe(row);
    await expanded(row);
    const key=await row.getAttribute("data-nc-key");
    const [source,id]=key.split(":");
    assert.equal(source,"security");
    await p.tap(action);
    await p.locator('[data-nc-key="'+key+'"]').waitFor({state:"detached"});
    assert.deepEqual(writes,[archive]);
    const archived=async()=>fixture.db.prepare("SELECT archived_at FROM task27_notifications WHERE id=?1 AND user_id='aeris37a'").bind(id).first("archived_at");
    assert.ok(await archived());
    await p.click('[data-nc-filter="archived"]');
    const moved=p.locator('[data-nc-key="'+key+'"]');
    await swipe(moved);
    await expanded(moved);
    await p.tap(action);
    await moved.waitFor({state:"detached"});
    assert.equal(await archived(),"");
    assert.deepEqual(writes,[archive,archive]);
    console.log("archive done");
    await p.click("#task27Inbox [data-task27-close]");
    await finance();
    await swipe(tx,[12,60,90,135,180]);
    await expanded(tx);
    assert.equal(await tx.locator("[data-finance-delete]").isVisible(),false);
    await p.keyboard.press("Escape");
    await quiet();
    assert.equal(await tx.locator("[data-finance-delete]").isVisible(),true);
    assert.equal(await p.locator("#financeTransactionModal").isVisible(),false);
    await swipe(tx);
    await expanded(tx);
    await wait(350);
    await shot("ledger");
    const editId=await tx.getAttribute("data-finance-transaction");
    await p.tap(action);
    await visible("#financeTransactionModal");
    assert.equal(await p.inputValue("#financeTransactionId"), editId);
    await p.click("#financeTransactionModal .modal-close");
    await quiet();
    assert.deepEqual(writes,[archive,archive]);
    results.push({trace,writes,edit:true,slowPx:32,fastPx:32,fastMs:30,edges:[8,382]});
  } catch(error) {
    console.log(errors,writes);
    await shot("failure");
    throw error;
  } finally {await ctx.close();}
}

async function failures() {
  const {p,ctx,login,bell,swipe,expanded,quiet,shot,writes}=await setup({locale:"en",colorScheme:"dark"});
  const row=p.locator(inbox).first();
  const status=p.locator("#task27Inbox [data-task27-status]");
  const path="**"+archive;
  try {
    await login();
    await bell();
    const key=await row.getAttribute("data-nc-key");
    const id=key.slice(key.indexOf(":")+1);
    writes.splice(0);
    for(const fault of [503,403,"invalid","offline","timeout"]){
      let dispatches=0;
      const start=writes.length;
      if(fault!=="offline")await p.route(path,async route=>{
        dispatches++;
        if(fault==="timeout")return; // keep the response pending until the product aborts
        await wait(350);
        if(fault==="invalid")return route.fulfill({status:200,json:{ok:true,id:"stale"}});
        await route.fulfill({status:fault,json:{ok:false,code:"request_failed",error:"Unavailable"}});
      });
      await swipe(row);
      await expanded(row);
      if(fault==="offline")await ctx.setOffline(true);
      const at=Date.now();
      await p.locator(action).evaluate(el=>{el.click();el.click();});
      await status.waitFor({state:"visible",timeout:fault==="timeout"?36000:8000});
      await quiet();
      assert.equal(await status.getAttribute("data-tone"),"error");
      assert.equal(await row.getAttribute("data-nc-key"),key);
      assert.equal(await row.evaluate(el=>el.querySelector(".nc-item-hit")===document.activeElement),true);
      assert.equal(await row.evaluate(el=>el.getBoundingClientRect().height>44&&getComputedStyle(el).opacity==="1"),true);
      assert.equal(await fixture.db.prepare("SELECT archived_at FROM task27_notifications WHERE id=?1").bind(id).first("archived_at"),"");
      assert.deepEqual(writes.slice(start),[archive]);
      assert.equal(dispatches,fault==="offline"?0:1);
      if(fault==="timeout")assert.ok(Date.now()-at>=29500);
      if(fault===503)await shot("503");
      if(fault==="offline")await ctx.setOffline(false);
      else await p.unroute(path);
      results.push({fault,requests:writes.length-start,elapsed:Date.now()-at});
      console.log(results.at(-1));
      await wait(500);
    }
  } catch(e){
    console.log(errors,writes);
    await shot("failure");
    throw e;
  } finally { await ctx.close(); }
}

async function matrix() {
  for(const spec of [
    {width:320,locale:"ja",colorScheme:"dark",reduce:true},
    {width:390,locale:"en",colorScheme:"light",webview:true},
    {width:390,locale:"zh-CN",colorScheme:"dark",p07:false},
    {width:1440,locale:"en",colorScheme:"dark"},
  ]){
    const {p,ctx,login,bell,finance,swipe,quiet,expanded,shot,writes,visible}=await setup(spec);
    const row=p.locator(inbox).first(), tx=p.locator(ledger).first();
    const check=async(item,label)=>{
      await swipe(item,[20,45,70,108,140]);
      await expanded(item);
      const report=await p.locator(action).evaluate(el=>{
        const rect=el.getBoundingClientRect(), doc=document.documentElement;
        const row=el.parentElement;
        const text=row.querySelector(".nc-item-main,.finance-transaction-title-col");
        const time=row.querySelector(".nc-item-top time");
        const badge=time?.previousElementSibling?.getBoundingClientRect();
        const stamp=time?.getBoundingClientRect();
        return {text:el.textContent, width:rect.width,height:rect.height,
          textInset:text.getBoundingClientRect().left-row.getBoundingClientRect().left,
          overlap:!!(stamp && badge && stamp.left<badge.right && stamp.top<badge.bottom && stamp.bottom>badge.top),
          overflow:Math.max(0,rect.right-doc.clientWidth,doc.scrollWidth-doc.clientWidth),
          lang:doc.lang,theme:doc.dataset.theme,p07:doc.dataset.p07Ui};
      });
      console.log(label,report);
      assert.equal(report.lang,spec.locale);
      assert.equal(report.theme,spec.colorScheme);
      assert.equal(report.p07,spec.p07===false?"disabled":"enabled");
      assert.equal(report.overflow,0);
      assert.ok(report.width>=44&&report.height>=44);
      assert.ok(report.textInset>=10);
      assert.equal(report.overlap,false);
      assert.equal(report.text,label);
      await shot(label+"-"+spec.width);
      await p.keyboard.press("Escape");
      await quiet();
      return report;
    };
    try {
      if(spec.webview)await p.addInitScript(()=>document.addEventListener("DOMContentLoaded",()=>{document.documentElement.dataset.androidReducedMotion="true";}));
      await login();
      await bell();
      writes.splice(0);
      const notice=await check(row,{"zh-CN":"归档",en:"Archive",ja:"アーカイブ"}[spec.locale]);
      if(spec.width===1440){
        await row.locator(".nc-item-hit").click();
        const standard=p.locator(".nc-detail-actions [data-archive-id]");
        await p.route("**"+archive,async route=>{
          await wait(400);
          await route.fulfill({status:503,json:{ok:false,code:"request_failed"}});
        },{times:1});
        await swipe(row);
        await expanded(row);
        await p.evaluate(()=>{
          document.querySelector(".swipe-action").click();
          document.querySelector(".nc-detail-actions [data-archive-id]").click();
        });
        await visible("#task27Inbox [data-task27-status]");
        await quiet();
        assert.equal(writes.filter(path=>path===archive).length,1);
        await standard.focus();
        await p.keyboard.press("Enter");
        await p.waitForFunction(()=>document.activeElement.matches(".nc-item-hit"));
        assert.equal(writes.filter(path=>path===archive).length,2);
      }
      await p.click("#task27Inbox [data-task27-close]");
      await finance();
      const transaction=await check(tx,await tx.locator("[data-finance-edit]").textContent());
      if(spec.webview)assert.equal(await p.locator("html").getAttribute("data-android-reduced-motion"),"true");
      if(spec.width===1440){
        const standard=tx.locator("[data-finance-edit]");
        await standard.focus();
        await p.keyboard.press("Enter");
        await visible("#financeTransactionModal");
        await p.click("#financeTransactionModal .modal-close");
        await standard.click();
        await visible("#financeTransactionModal");
        await p.click("#financeTransactionModal .modal-close");
      }
      assert.deepEqual(writes.filter(path=>path.startsWith("/api/finance/")),[]);
      results.push({spec,notice,transaction,writes});
    } catch(e){
      console.error(errors,writes);
      await shot("failure");
      throw e;
    } finally { await ctx.close(); }
  }
}

async function lifecycle(){
  const {p,ctx,login,bell,finance,swipe,quiet,expanded,shot,writes,visible,point,touch,cdp}=await setup();
  const row=p.locator(inbox).first(), tx=p.locator(ledger).first();
  try {
    await login();
    await bell();
    writes.splice(0);
    await swipe(row);
    await expanded(row);
    const next=p.locator(inbox).nth(1);
    await swipe(next);
    await expanded(next);
    assert.equal(await row.locator(action).count(),0);
    await p.tap("#task27InboxTitle");
    await quiet();
    const pane=p.locator("[data-nc-list-pane]");
    const count=await p.locator(inbox).count();
    assert.ok(count>=30);
    await swipe(p.locator(inbox).nth(3),[19,60,105,170],{vertical:true});
    await quiet();
    const scroll=await pane.evaluate(el=>el.scrollTop);
    assert.ok(scroll>40);
    assert.equal(await p.locator("#task27Inbox").isVisible(),true);
    assert.deepEqual(writes,[]);
    await p.click("#task27Inbox [data-task27-close]");
    await finance();
    const second=p.locator(ledger).nth(1);
    const size=await p.locator(ledger).count();
    assert.ok(size>=40);
    const from=await point(second);
    const previousY=await p.evaluate(()=>window.scrollY);
    await p.evaluate(()=>{window.scrolled=false;document.addEventListener("scrollend",()=>{window.scrolled=true;},{once:true});});
    await swipe(second,[23,61,95,167],{vertical:true,start:from});
    await quiet();
    await p.waitForFunction(()=>window.scrolled);
    assert.ok(await p.evaluate(()=>window.scrollY)>previousY+40);
    const pt=await point(tx);
    await touch("touchStart",pt);
    await touch("touchMove",{...pt,x:pt.x-16});
    await touch("touchMove",{...pt,x:pt.x-70});
    await visible(action);
    await touch("touchCancel");
    await quiet();
    await swipe(tx);
    await expanded(tx);
    await p.evaluate(()=>document.querySelector("#financeTabSettings").click());
    await quiet();
    await p.click("#financeTabLedger");
    await swipe(tx);
    await expanded(tx);
    const swap=".workspace-swap:visible";
    await p.locator(swap).first().evaluate(el=>el.click());
    await p.waitForURL(url=>!url.pathname.startsWith("/finance"));
    await quiet();
    await p.locator(swap).first().click();
    await visible("#financePanelLedger");
    assert.equal(await p.evaluate(()=>history.state.aerisFinanceTab),"ledger");
    await quiet();
    await wait(800);
    console.log("workspace return",await swipe(tx,undefined,{sample:true}));
    await expanded(tx);
    await p.goBack();
    await quiet();
    await p.goForward();
    await visible("#financePanelLedger");
    await quiet();
    await wait(800);
    assert.deepEqual(writes.filter(path=>path.startsWith("/api/finance/")),[]);
    console.log("lifecycle",count,scroll,size);
    const measure=async()=>{
      await cdp.send("HeapProfiler.collectGarbage");
      const counters=await cdp.send("Memory.getDOMCounters");
      const {metrics}=await cdp.send("Performance.getMetrics");
      return {...counters,...Object.fromEntries(metrics.filter(m=>["LayoutCount","RecalcStyleCount","JSHeapUsedSize","ScriptDuration","TaskDuration"].includes(m.name)).map(m=>[m.name,m.value]))};
    };
    await cdp.send("Performance.enable");
    const at=await point(tx);
    const cycle=async()=>{
      await swipe(tx,[10,28,47,72,96],{start:at,pause:0});
      await expanded(tx);
      await swipe(tx,[-14,-40,-64,-87],{start:at,pause:0});
      await quiet();
    };
    await cycle();
    await p.evaluate(()=>{
      const probe=window.probe={deltas:[],long:[],peak:0};
      const tick=time=>{
        if(probe.last)probe.deltas.push(time-probe.last);
        probe.peak=Math.max(probe.peak,document.querySelectorAll(".swipe-action").length);
        probe.last=time;
        probe.raf=requestAnimationFrame(tick);
      };
      probe.obs=new PerformanceObserver(list=>probe.long.push(...list.getEntries().map(e=>e.duration)));
      probe.obs.observe({type:"longtask"});
      probe.raf=requestAnimationFrame(tick);
    });
    const batches=[await measure()];
    for(let batch=0;batch<3;batch++){
      for(let i=0;i<8;i++)await cycle();
      batches.push(await measure());
    }
    const perf=await p.evaluate(()=>{
      const {deltas,long,peak,raf,obs}=window.probe;
      cancelAnimationFrame(raf);obs.disconnect();
      deltas.sort((a,b)=>a-b);
      return {frames:deltas.length,p50:deltas[Math.floor(deltas.length*.5)],p95:deltas[Math.floor(deltas.length*.95)],
        max:deltas.at(-1),above25:deltas.filter(n=>n>25).length,long,peak,remaining:document.querySelectorAll("[data-swiping],.swipe-action").length};
    });
    console.log("measured",perf,batches);
    assert.equal(perf.peak,1);
    assert.equal(perf.remaining,0);
    assert.ok(batches.at(-1).jsEventListeners<=batches[0].jsEventListeners);
    await swipe(tx);
    await expanded(tx);
    await p.evaluate(()=>document.querySelector("#logoutBtn").click());
    await visible("#usernameInput");
    await quiet();
    await login("aeris37b",false);
    let financeStatus;
    await p.route(fixture.origin+"/api/notifications?**",async route=>{
      const denied=await route.fetch({url:fixture.origin+"/api/finance/bootstrap"});
      financeStatus=denied.status();
      await route.continue();
    },{times:1});
    await bell();
    assert.equal(await p.locator('[data-nc-key="security:message-37"]').count(),0);
    assert.equal(await p.locator(ledger).count(),0);
    assert.equal(await p.locator(action).count(),0);
    // Keep B's actual authenticated context in the local request. Only the
    // synthetic notification ID changes. Never serialize headers or cookies.
    const cross=[];
    await p.route(fixture.origin+archive,async route=>{
      const denied=await route.fetch({postData:{source:"security",id:"message-37",archived:true}});
      cross.push(denied.status(),financeStatus);
      await route.fulfill({response:denied});
    });
    await swipe(row);
    await expanded(row);
    await p.tap(action);
    await visible("#task27Inbox [data-task27-status]");
    assert.deepEqual(cross,[404,403]);
    assert.equal(await fixture.db.prepare("SELECT archived_at FROM task27_notifications WHERE id='message-37'").first("archived_at"),"");
    results.push({count,scroll,size,cross,cycles:24,perf,batches});
  } catch(e){
    console.error(errors,writes);
    await shot("failure");
    throw e;
  } finally { await ctx.close(); }
}

async function demo(reduce) {
  const {p,ctx,login,bell,finance,swipe,quiet,expanded,shot,writes,visible}=await setup({reduce});
  const prefix=reduce?"reduced":"swipe";
  const row=p.locator(inbox).first(),tx=p.locator(ledger).nth(1);
  const show=async (el,distances=[9,16,25,39,50,62,79,88,97])=>{
    await swipe(el,distances,{pause:54});
    await expanded(el);
    await wait(550);
  };
  try {
    await login();
    await finance();
    await tx.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    await wait(500);
    writes.splice(0);
    await p.screencast.start({path:out+"/"+prefix+".webm",size:p.viewportSize(),fps:30,quality:92});
    await wait(600);
    await show(tx);
    await shot(prefix+"-edit");
    await swipe(tx,[-9,-18,-26,-42,-56,-67,-78],{pause:52});
    await quiet();
    await wait(500);
    await show(tx,[25,72,110]);
    await p.tap(action);
    await visible("#financeTransactionModal");
    await wait(800);
    await p.click("#financeTransactionModal .modal-close");
    await wait(500);
    await bell();
    await wait(300);
    await swipe(row,[15,30,52,65,56,41,22,10],{pause:68});
    await quiet();
    await show(row);
    await shot(prefix+"-archive");
    const key=await row.getAttribute("data-nc-key");
    await p.tap(action);
    await p.locator('[data-nc-key="'+key+'"]').waitFor({state:"detached"});
    await wait(650);
    await p.click('[data-nc-filter="archived"]');
    const restored=p.locator('[data-nc-key="'+key+'"]');
    await restored.waitFor({state:"visible"});
    await wait(600);
    await show(restored);
    await p.tap(action);
    await restored.waitFor({state:"detached"});
    await wait(700);
    await p.screencast.stop();
    assert.deepEqual(writes,[archive,archive]);
    results.push({prefix,writes});
  } finally { await ctx.close(); }
}

try {
  if(mode!=="webview")browser=await chromium.launch({channel:"chrome"});
  await fixture.db.prepare("WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i<42) INSERT INTO task27_notifications(id,user_id,message_type,title,body,event_key,created_at,category,priority) SELECT 'notice-'||i,'aeris37a','security','Aeris','Notification '||i,'event-swipe-'||i,?1,'security','normal' FROM n")
    .bind(new Date(Date.now()-60000).toISOString()).run();
  if(mode==="flow") await flow();
  else if(mode==="failures") await failures();
  else if(mode==="matrix") await matrix();
  else if(mode==="lifecycle") await lifecycle();
  else if(mode==="demo"){
    await fixture.db.prepare("UPDATE task16_finance_transactions SET merchant='样本 '||sync_version,note='' WHERE user_id='aeris37a'").run();
    await fixture.db.prepare("UPDATE task27_notifications SET title='同步提醒',body='本地测试消息 '||rowid WHERE user_id='aeris37a'").run();
    await demo(false);
    await demo(true);
  }
  else if(mode==="webview"){
    const proc=spawn("powershell.exe",["-NoProfile","-STA","-File","qa/task64/webview.ps1",fixture.origin,out+"/windows.json"],
      {stdio:["pipe","inherit","inherit"],windowsHide:true});
    proc.stdin.end(fixture.password+"\n");
    const [exit]=await once(proc,"exit");
    assert.equal(exit,0);
  }
  else throw Error(mode);
  assert.deepEqual(errors,[]);
  if(browser)await writeFile(out+"/result.json",JSON.stringify({browser:browser.version(),results},null,2)+"\n");
  console.log(mode,"passed");
} finally {
  await browser?.close();
  await fixture.close();
}
