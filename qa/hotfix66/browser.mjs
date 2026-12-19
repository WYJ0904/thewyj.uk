import { chromium } from "playwright";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { relative, join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { openFixture } from "../task37/fixture.mjs";

const before = process.argv.includes("before");
const out = "docs/hotfix66/" + (before ? "before" : "after");
await mkdir(out,{recursive:true});
const fixture = await openFixture(process.cwd(), before ? {
  readAsset:file=>readFile(join(".wrangler/hf-base",relative(process.cwd(),file)))
} : {});
const browser = await chromium.launch({channel:"chrome"});
const report = {errors:[]};
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
const rows = ".workspace-bento-card:not([hidden])";
const inbox = "#task27Inbox .nc-item";

async function run(name, width, height, test) {
  const mobile = width < 769, viewport = {width,height};
  const ctx = await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:"block",
    locale:"zh-CN",colorScheme:mobile?"dark":"light",recordVideo:{dir:".wrangler/video",size:viewport}});
  const p = await ctx.newPage();
  const video=p.video();
  p.setDefaultTimeout(28000);
  p.on("pageerror",e=>report.errors.push(e.message));
  const shot = id=>p.screenshot({path:out+"/"+id+".png"});
  await p.addLocatorHandler(p.locator("#siteMessageModal:visible"), async()=>{
    await p.locator("#siteMessageAcknowledgeBtn:visible, #siteMessageCloseBtn:visible").first().click();
  });
  try {
    await p.goto(fixture.origin+"/login");
    await p.fill("#usernameInput","aeris37a");
    await p.fill("#secretInput",fixture.password);
    await p.click("#loginSubmitBtn");
    await p.waitForSelector("#workspaceCustomizeBtn");
    await p.waitForFunction(()=>!document.body.classList.contains("auth-transition-active"));
    await wait(500);
    const start=Date.now();
    await test(p,shot);
    await wait(450);
    await ctx.close();
    const path=await video.path();
    const len=(Date.now()-start)/1000;
    execFileSync("ffmpeg",["-loglevel","error","-y","-sseof","-"+len,"-i",path,"-c:v","libx264","-crf","19","-pix_fmt","yuv420p","-movflags","+faststart",out+"/"+name+".mp4"]);
  } catch(e) { if(!p.isClosed()) await shot(name+"-problem"); throw e; }
  finally {await ctx.close();}
}

async function desktop(p,shot) {
  await p.click("#workspaceCustomizeBtn");
  const cards=p.locator(rows);
  await cards.first().evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  await wait(550);
  const h=await cards.first().locator("[data-workspace-drag-handle]").boundingBox();
  const x=h.x+h.width/2,y=h.y+h.height/2;
  const slots=await cards.evaluateAll(ns=>ns.map(n=>{const {x,y,width,height}=n.getBoundingClientRect();return [x,y,width,height]}));
  console.log({slots,x,y});
  await p.mouse.move(x,y);
  await p.mouse.down();
  await p.evaluate(({rows,x,y})=>{
    const all=()=>[...document.querySelectorAll(rows)];
    const first=all()[0], box=first.getBoundingClientRect();
    const ox=x-box.x,oy=y-box.y;
    window.trace=[]; window.phase="start";
    document.addEventListener("pointermove",e=>{x=e.clientX;y=e.clientY});
    function sample(t) {
      const r=first.getBoundingClientRect();
      trace.push({t,phase,scrollY:window.scrollY+document.querySelector("#v3MainCanvas").scrollTop,x,y,index:all().indexOf(first),dx:r.x+ox-x,dy:r.y+oy-y,w:r.width,
        positions:all().map(n=>[n.dataset.workspaceCard,Math.round(n.getBoundingClientRect().x),Math.round(n.getBoundingClientRect().y+scrollY)])});
    }
    document.addEventListener("pointermove",()=>requestAnimationFrame(sample),false);
    window.tick=()=>new Promise(resolve=>requestAnimationFrame(t=>{sample(t);resolve()}));
  },{rows,x,y});
  const phase=s=>p.evaluate(s=>window.phase=s,s);
  const move=(x,y,steps=8)=>p.mouse.move(x,y,{steps});
  const [a,b,w,k]=slots[1];
  const u=a+w*.44,v=b+k*.44,left=slots[0][0]+slots[0][2]*.55;
  await move(u,v,16);
  await phase("hold");
  for(let i=0;i<26;i++) await p.evaluate(()=>tick());
  await phase("reverse");
  for(let i=0;i<3;i++){await move(left,v);await move(u,v);}
  await phase("edge");
  for(let i=0;i<10;i++) await move(a-15+i%2*19,v,2);
  await shot("drag");
  await phase("cross");
  await move(left,Math.min(691,slots[2][1]+68),15);
  await phase("scroll");
  await move(left,684);
  for(let i=0;i<33;i++) await p.evaluate(()=>tick());
  await phase("wheel");
  for(let i=0;i<15;i++) await p.evaluate(async()=>{document.querySelector("#v3MainCanvas").scrollBy({top:-8,behavior:"instant"});await tick();await tick()});
  await phase("release");
  await move(u,v,15);
  await p.mouse.up();
  await wait(450);
  const trace=await p.evaluate(()=>window.trace);
  await writeFile(out+"/frames.json",JSON.stringify(trace));
  report.drag={};
  for(const key of new Set(trace.map(r=>r.phase))){
    const parts=trace.filter(r=>r.phase===key);
    report.drag[key]={frames:parts.length,changes:parts.filter((r,i)=>i&&parts[i-1].index!==r.index).length,
      maxError:Math.max(...parts.map(r=>Math.abs(r.dy))).toFixed(1),widths:[...new Set(parts.map(r=>Math.round(r.w)))],
      scroll:parts.at(-1).scrollY-parts[0].scrollY};
  }

  await p.click("#workspaceDiscardBtn"); await p.click('[data-v3-nav="clipboard"]');
  await p.waitForSelector("#clipboardDetailDeleteBtn");
  await wait(400);
  await p.click('[data-clip-filter="image"]');
  await wait(700);
  report.staleDetail=await p.isVisible("#clipboardDetailDeleteBtn");
  await shot("empty");
  await p.click('[data-clip-filter="all"]');
  await p.fill("#clipboardSearchInput","no-matches-xyz");
  await wait(160);
  report.staleSearch=await p.isVisible("#clipboardDetailDeleteBtn");
  await wait(500);
}

async function mobile(p,shot){
  const cdp=await p.context().newCDPSession(p);
  const touch=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y}]:[]});
  if(await p.isVisible("#notificationBellBtn"))await p.click("#notificationBellBtn");
  else {await p.click("#accountMenu > summary");await p.click("#notificationInboxMenuBtn");}
  await p.waitForSelector(inbox);
  await p.waitForSelector("[data-nc-progress]",{state:"hidden"});
  await wait(450);
  const box=await p.locator('[data-nc-key="security:message-37"]').boundingBox();
  const x=box.x+box.width*.64,y=box.y+35;
  await touch("touchStart",x,y);
  for(const d of [15,37,55,76,97])await touch("touchMove",x-d,y);
  await touch("touchEnd");
  await wait(460);
  await shot("swipe");
  await p.route("**/api/notifications/archive",async r=>{await wait(1400);await r.continue()});
  await p.route("**/api/notifications?**",async r=>{await wait(800);await r.continue()});
  await p.click(".swipe-action");
  await wait(410);
  await shot("pending");
  await p.touchscreen.tap(x,y);
  await wait(130);
  await p.locator('[data-nc-key="security:message-37"] .nc-item-hit').evaluate(button=>button.click());
  await wait(280);
  report.detailWhilePending=await p.isVisible(".nc-root.is-detail-open");
  if(report.detailWhilePending)await p.click("[data-nc-back]");
  await p.waitForSelector('[data-nc-key="security:message-37"]',{state:"detached"});
  await p.click('[data-nc-filter="archived"]');
  await wait(200);
  report.oldFilter=await p.isVisible(".task27-inbox-list");
  await wait(950);
  await p.waitForSelector(inbox);
  report.archived=!!await fixture.db.prepare("SELECT archived_at FROM task27_notifications WHERE id='message-37'").first("archived_at");
  await p.goto(fixture.origin+"/tools/json-format");
  await p.fill("#textToolInput",'{"note":"unsubmitted"}');
  await wait(1100);
  await shot("nav");
  report.nav=await p.evaluate(()=>[...document.querySelector(".site-nav-bar").children].filter(el=>el.offsetWidth).map(el=>[el.id||el.className,el.offsetTop,el.offsetWidth,el.offsetHeight]));
  await p.click("#homeSearchBtn");
  await p.fill("#commandPaletteInput","json");
  await wait(450);
  await p.evaluate(()=>{
    Object.defineProperties(visualViewport,{height:{value:338,configurable:true},offsetTop:{value:43,configurable:true}});
    visualViewport.dispatchEvent(new Event("resize"));
  });
  await wait(600);
  report.resultsHeight=(await p.locator("#commandPaletteList").boundingBox())?.height;
  await shot("keyboard");
  await p.keyboard.press("Escape");
  await Promise.all([
    p.waitForResponse(r=>r.url().endsWith("/api/observability/public")),
    p.goto(fixture.origin+"/status")
  ]);
  await p.waitForSelector("#statusPage .status-summary-card");
  await p.waitForFunction(()=>!document.querySelector("#entryScreen"));
  await p.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
  await wait(600);
  await p.route("**/api/observability/public",async r=>{await wait(980);await r.continue()});
  const heading=await p.locator("#statusPage h1").boundingBox();
  const sy=heading.y+heading.height/2;
  await touch("touchStart",180,sy);
  for(let i=1;i<=12;i++)await touch("touchMove",180,sy+i*11);
  await p.waitForSelector('.pull-refresh-status[data-phase="armed"]',{timeout:3000});
  await touch("touchEnd");
  await p.waitForSelector('.pull-refresh-status[data-phase="pending"]');
  await wait(300);
  report.pullHeight=(await p.locator('.pull-refresh-status[data-phase="pending"]').boundingBox()).height;
  await shot("pull");
  await wait(1600);
  await p.goto(fixture.origin+"/language");
  await p.waitForFunction(()=>document.documentElement.dataset.bootState==="ready");
  await p.route("**/api/tts**",r=>r.fulfill({status:503,json:{ok:false,code:"tts_auth_failed",error:"云端语音认证失败，请联系管理员检查 Azure 密钥和区域"}}));
  await p.evaluate(async()=>{
    const release=new URL(performance.getEntriesByType("resource").find(r=>r.name.includes("/app.js?release")).name).search;
    const {createStudyDashboard}=await import("/js/language/study-dashboard.js"+release);
    const {createPractice}=await import("/js/language/practice.js"+release);
    const host={state:{words:["test"],index:0,quizLanguage:"english"},localStorage};
    createPractice({...host,...createStudyDashboard(host)}).speakCurrentWord();
  });
  await p.waitForSelector(".ds-toast");
  await wait(550);
  report.toast=await p.locator(".ds-toast").last().innerText();
  report.tone=await p.locator(".ds-toast").last().getAttribute("data-tone");
  await shot("speech");
  await wait(650);
}
try{
  if(process.argv.includes("mobile"))Object.assign(report,JSON.parse(await readFile(out+"/results.json","utf8")));
  else await run("desktop",1366,760,desktop);
  if(!process.argv.includes("desktop"))await run("mobile",390,844,mobile);
  if(!before && !process.argv[3]){
    assert.equal(report.staleDetail||report.staleSearch||report.detailWhilePending||report.oldFilter,false);
    assert.equal(report.archived,true);
    assert.equal(report.tone,"error");
    assert.equal(report.drag.hold.changes,0);
    assert.equal(report.drag.edge.changes,0);
    assert.equal(report.drag.reverse.changes,6);
    assert.ok(report.drag.scroll.scroll>0);
    assert.ok(+report.drag.scroll.maxError<1);
    assert.ok(report.resultsHeight>170);
    assert.ok(report.pullHeight<=44);
    assert.deepEqual(report.errors,[]);
  }
}finally{
  console.log(report);
  await writeFile(out+"/results.json",JSON.stringify(report,null,2));
  await browser.close();
  await fixture.close();
}
