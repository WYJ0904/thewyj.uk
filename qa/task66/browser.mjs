import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { withCourse, signIn, openLesson } from "./fixture.mjs";
import { STARTER_JAPANESE_PACK } from "../../functions/_lib/task49-curriculum-pack.mjs";

const out = "artifacts/task66";
await mkdir(out, { recursive: true });
const lesson = STARTER_JAPANESE_PACK.courses[0].units[0].lessons[0];
const words = lesson.content_blocks.find(b => b.kind === "vocab_table").items;
const report = {errors: []};
const deck = p => p.locator(".cur-deck").first();
const card = p => deck(p).locator(".cur-window");
const center = l => l.evaluate(e => e.scrollIntoView({block:"center", behavior:"instant"}));

async function check(p, n, back = false) {
  const word = words[n-1];
  const a = await card(p).getAttribute("aria-label");
  assert.ok(a.startsWith(n + " / " + words.length + "　"), a);
  assert.ok(a.includes(back ? word.meaning : word.term), a);
  assert.equal(await card(p).locator('.cur-slot[aria-hidden=false] .cur-face[aria-hidden=false]').count(), 1);
  assert.equal(await card(p).locator('button, a, input, [tabindex]').count(), 0);
}

async function language(p, locale) {
  if (await p.locator("html").getAttribute("lang") === locale) return;
  const ack = p.waitForResponse(r=>r.url().endsWith("/api/account/display-language") && r.request().method()==="POST");
  await p.locator("select.display-language").first().evaluate((el, code) => {
    el.value = code;
    el.dispatchEvent(new Event("change",{bubbles:true}));
  },locale);
  assert.equal((await ack).status(),200);
  assert.equal(await p.locator("html").getAttribute("lang"),locale);
}

async function drag(p, l, path, {touch, delay=0, stop, dy=0} = {}) {
  await center(l);
  const box = await l.boundingBox();
  const x = Math.round(box.x + box.width/2), y = Math.round(box.y + box.height/2);
  const input = touch && await p.context().newCDPSession(p);
  const finger = (type, offset=0) => input.send("Input.dispatchTouchEvent", {
    type, touchPoints: type==="touchEnd" ? [] : [{x:x+offset,y:y+Math.round(dy*offset/path.at(-1))}],
  });
  if (input) await finger("touchStart");
  else { await p.mouse.move(x,y); await p.mouse.down(); }
  for (const d of path) {
    if (input) await finger("touchMove", d);
    else await p.mouse.move(x+d, y+dy*d/path.at(-1));
    if (delay) await p.waitForTimeout(delay);
  }
  if (stop) await stop();
  if (input) { await finger("touchEnd"); await input.detach(); }
  else await p.mouse.up();
}

async function study(p, f) {
  await openLesson(p,f);
  assert.equal(await p.locator(".cur-vocab-grid").first().locator(".cur-vocab-item:visible").count(),words.length);
  const writes = [];
  p.on("request",r=>{
    if(r.method()==="POST" && r.url().includes("/api/curriculum/")) writes.push(new URL(r.url()).pathname);
  });
  const ex = p.locator('[data-exercise-card="jp-u1-l1-ex1"]');
  const choice = ex.locator('input[value="a"]');
  const attempts = async () => (await f.db.prepare("SELECT count(*) AS n FROM task49_user_exercise_attempts").first()).n;
  assert.equal(await attempts(),0);
  await choice.check();
  const d = deck(p), v = card(p), turn=d.locator(".cur-turn"), toggle=p.locator(".cur-switch").first();
  await toggle.click();
  await check(p,1);
  await center(d);
  await p.screenshot({path:out+"/desktop.png"});
  await v.click();
  await check(p,1,true);
  await p.waitForTimeout(65);
  assert.ok(await v.evaluate(el=>el.getAnimations({subtree:true}).length>0));
  await v.press("Space");
  await check(p,1);
  await p.waitForTimeout(600);
  await drag(p,turn,[10,20,30,40,50,60,70,80],{delay:65,stop:async()=>{
    const angle = await v.locator(".cur-sheet").first().evaluate(el=>el.style.transform);
    assert.match(angle,/rotateY\(90deg\)/);
  }});
  await check(p,1,true);
  await drag(p,turn,[15,40,90,40,12],{delay:40});
  await check(p,1,true);
  await drag(p,v,[20,180,255]); // edge
  await check(p,1,true);
  await drag(p,v,[-10,-20,-30],{delay:90});
  await check(p,1,true);
  await drag(p,v,[-30,-165,-225,25,155],{delay:16});
  await check(p,1,true);
  await drag(p,v,[-8,-209,-290]);
  await check(p,2);
  await drag(p,v,[-8,-100,-235],{stop:()=>p.keyboard.press("Escape")});
  await check(p,2);
  await drag(p,v,[-30,-150],{stop:()=>v.evaluate(el=>el.dispatchEvent(new PointerEvent("pointercancel",{pointerId:1})))});
  await check(p,2);
  await drag(p,v,[15,175,205]);
  await check(p,1,true);
  await v.press("ArrowRight");
  await check(p,2);
  await v.press("ArrowLeft");
  await check(p,1,true);
  await language(p,"ja");
  await check(p,1,true);
  assert.equal(await turn.innerText(),"めくる");
  assert.ok(await choice.isChecked());
  assert.equal(await ex.locator(".cur-ex-feedback").count(),0);
  assert.deepEqual(writes,[]);
  assert.equal(await attempts(),0);
  await toggle.click();
  assert.equal(await d.isVisible(),false);
  await toggle.click();
  await check(p,1,true);
  await center(d);
  await p.waitForTimeout(600);
  await p.screenshot({path:out+"/reverse.png"});
  report.presentation = {noWrites:true,draftPreserved:true,frontBack:true,halfTurn:90,interrupt:true};
  console.log("PASS motion, draft and language");
  const c = p.context();
  await c.setOffline(true);
  await d.locator(".cur-next").click();
  await check(p,2);
  await ex.locator("[data-submit-ex]").click();
  await ex.locator('.cur-ex-feedback[data-tone="warning"]').waitFor();
  assert.equal(await attempts(),0);
  const queued = () => p.evaluate(()=>JSON.parse(localStorage.getItem("aerisCurriculumOutbox:v1:t40learner")||"[]").length);
  assert.equal(await queued(),1);
  const endpoint = "**/api/curriculum/exercises/jp-u1-l1-ex1/submit";
  let failed=0;
  await p.route(endpoint, async r=>{
    failed++;
    await r.fulfill({status:503,json:{ok:false,error:"temporarily_unavailable"}});
  });
  const failure = p.waitForResponse(r=>r.status()===503 && r.url().endsWith("/submit"));
  await c.setOffline(false);
  await failure;
  await p.waitForTimeout(400);
  await d.locator(".cur-turn").click();
  assert.equal(await queued(),1);
  assert.equal(await attempts(),0);
  await p.unroute(endpoint);
  const [saved]=await Promise.all([p.waitForResponse(r=>r.url().endsWith("/submit")),p.click("#curriculumRefreshBtn")]);
  assert.ok(saved.ok(), "Retry response "+saved.status());
  await ex.locator('.cur-ex-feedback[data-tone="success"]').waitFor();
  await check(p,2,true);
  assert.equal(await queued(),0);
  assert.equal(await attempts(),1);
  assert.equal(writes.length,failed+1);
  await p.reload();
  await ex.locator(".cur-ex-feedback").waitFor();
  assert.ok(await choice.isChecked());
  assert.equal(await attempts(),1);
  report.recovery = {failed,attempts:1,queued:0,reload:true};
  console.log("PASS offline, 503, sync, reload");
}

async function matrix(browser, storageState, f) {
  report.matrix=[];
  for (const [width,locale,colorScheme,mode] of [
    [390,"ja","dark","touch"], [320,"en","light","reduce"], [768,"zh-CN","dark","webview"],
    [1024,"ja","light","cpu"], [1440,"en","dark","keyboard"], [1920,"zh-CN","light","off"],
  ]) {
    const mobile=width<=768;
    const c=await browser.newContext({storageState,locale,colorScheme,serviceWorkers:"block",
      viewport:{width,height:mobile?844:960},isMobile:mobile,hasTouch:mobile,
      reducedMotion:mode==="reduce"?"reduce":"no-preference"});
    const p=await c.newPage();
    p.setDefaultTimeout(15000);
    p.on("pageerror",e=>report.errors.push(e.message));
    if (mode==="cpu") {
      await p.addInitScript(()=>Object.defineProperty(navigator,"hardwareConcurrency",{value:2}));
      await (await c.newCDPSession(p)).send("Emulation.setCPUThrottlingRate",{rate:4});
    }
    try {
      await openLesson(p,f);
      await language(p,locale);
      if(mode==="webview") await p.evaluate(()=>document.documentElement.dataset.androidReducedMotion="true");
      if(mode==="off") await p.evaluate(()=>document.documentElement.dataset.p07Ui="disabled");
      const t=p.locator(".cur-switch").first(),v=card(p),d=deck(p);
      if(mobile) await t.tap();
      else await t.press("Enter");
      await center(d);
      await check(p,1);
      const ui=await d.evaluate(el=>({
        theme:document.documentElement.dataset.theme,
        lang:document.documentElement.lang,
        overflow:Math.max(0, document.documentElement.scrollWidth-document.documentElement.clientWidth),
        scrollWidth:document.documentElement.scrollWidth,
        clientWidth:document.documentElement.clientWidth,
        heights:[...el.querySelectorAll("button")].map(b=>b.offsetHeight),
        width:el.offsetWidth,
        captions:el.querySelector(".cur-deck-nav").innerText,
        fits:[...el.querySelectorAll(".cur-deck-nav button,.cur-face")].every(b=>b.scrollWidth<=b.clientWidth+1),
      }));
      console.log(width,ui);
      assert.equal(ui.theme,colorScheme);
      assert.equal(ui.lang,locale);
      assert.equal(ui.overflow,0);
      assert.ok(ui.heights.every(h=>h>=44) && ui.fits);
      if (mobile) {
        await drag(p,v,[-15,-60,-123],{touch:true,delay:40});
        await check(p,2);
        await v.tap();
      } else {
        await v.focus();
        await v.press("ArrowRight");
        await v.press("Enter");
        assert.ok(await v.evaluate(el=>document.activeElement===el));
      }
      await check(p,2,true);
      const animations=await v.evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a instanceof Animation && a.effect.getKeyframes().some(k=>k.transform?.includes("rotateY"))).length);
      if(!["touch","keyboard"].includes(mode)) assert.equal(animations,0);
      await p.waitForTimeout(700);
      await p.screenshot({path:out+"/"+mode+".png"});
      await d.locator(".cur-prev").click();
      await check(p,1);
      assert.ok(await d.locator(".cur-prev").isDisabled());
      await d.locator(".cur-prev").press("Enter");
      await check(p,1);
      await v.press("ArrowRight");
      await p.locator(".cur-switch").last().click();
      await p.locator(".cur-deck").last().locator(".cur-turn").click();
      await check(p,2,true);
      await t.click();
      assert.equal(await v.isVisible(),false);
      report.matrix.push({viewport:width,mode,animations,...ui});
    } catch(e) {await p.screenshot({path:out+"/matrix-"+width+"-failure.png"});throw e;}
    finally {await c.close();}
  }
}

async function stress(p,f) {
  await openLesson(p,f);
  await p.locator(".cur-switch").first().click();
  const d=deck(p);
  await center(d);
  const cdp=await p.context().newCDPSession(p);
  await cdp.send("Performance.enable");
  const metrics=async()=>{
    await cdp.send("HeapProfiler.collectGarbage");
    return Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
  };
  const before=await metrics();
  const result=await d.evaluate(async el=>{
    const view=el.querySelector(".cur-window");
    const intervals=[],long=[];
    const observer=new PerformanceObserver(l=>long.push(...l.getEntries().map(e=>e.duration)));
    observer.observe({type:"longtask"});
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const start=await frame();
    let last=start;
    const sequence=[".cur-next",".cur-turn",".cur-prev",".cur-turn",".cur-next",".cur-turn",".cur-prev",".cur-turn"];
    let errors=0,peak=0;
    for(let i=0;i<320;i++){
      el.querySelector(sequence[i%sequence.length]).click();
      const expect=i%4<2 ? "2 /" : "1 /";
      if(!view.getAttribute("aria-label").startsWith(expect)) errors++;
      const tick=await frame();
      intervals.push(tick-last);
      last=tick;
      peak=Math.max(peak,view.getAnimations({subtree:true}).length);
    }
    await new Promise(r=>setTimeout(r,800));
    observer.disconnect();
    return {elapsed:last-start,errors,peak,long,intervals,remaining:view.getAnimations({subtree:true}).length};
  });
  const after=await metrics();
  await check(p,1);
  const delta={};
  for(const key of ["LayoutCount","RecalcStyleCount","ScriptDuration","TaskDuration","JSHeapUsedSize","Nodes","JSEventListeners"])delta[key]=after[key]-before[key];
  const sorted=result.intervals.slice().sort((a,b)=>a-b);
  const summary={p50:sorted[159],p95:sorted[303],max:sorted.at(-1),over25:sorted.filter(x=>x>25).length};
  report.stress={...result,delta,summary};
  console.log(summary,delta,result.peak);
  assert.equal(result.errors,0);
  assert.equal(result.remaining,0);
  assert.ok(result.peak>0);
  assert.equal((await f.db.prepare("SELECT count(*) AS n FROM task49_user_exercise_attempts").first()).n,0);
}

async function quiz(p,f) {
  report.rounds=[];
  for(const [name,word,answer,locale] of [
    ["japanese","先生|せんせい","先生せんせい","ja"],
    ["english","apple","apple","en"],
  ]) {
    await p.goto(f.after+"/language/"+name);
    await p.waitForSelector("#wordInput");
    await p.selectOption("#practiceModeSelect","dictation");
    await p.fill("#wordInput",word);
    await p.click("#startBtn");
    await p.fill("#answerInput",answer);
    await p.locator("#speechRateSlider").press("ArrowRight");
    await language(p,locale);
    await drag(p,p.locator("#wordLabel"),[-20,-80,-160]);
    assert.equal(await p.locator("#answerInput").inputValue(),answer);
    assert.equal(await p.locator(".cur-deck:visible").count(),0);
    assert.equal(await p.locator("#resultPanel").isVisible(),false);
    assert.equal(await p.locator("#nextNowBtn").isDisabled(),true);
    assert.equal(await p.locator("#progressLabel").innerText(),"1/1");
    const [ack]=await Promise.all([
      p.waitForResponse(r=>new URL(r.url()).pathname==="/api/learning/sync"
        && r.request().postDataJSON()?.changes?.some(x=>x.data_type==="test_history")),
      (async()=>{
        await p.click("#submitBtn");
        await p.locator("#nextNowBtn:enabled").waitFor();
        await p.click("#nextNowBtn");
        await p.waitForSelector("#roundSummaryModal");
      })()
    ]);
    assert.equal(ack.status(),200);
    assert.equal(await p.locator("#roundTotalCount").innerText(),"1");
    assert.equal(await p.locator("#roundCorrectCount").innerText(),"1");
    await p.click("#roundSetupBtn");
    const rows=await f.db.prepare("SELECT payload_json FROM task11_learning_sync_records WHERE user_id='t40learner' AND data_type='test_history' AND deleted=0").all();
    const rounds=rows.results.map(row=>JSON.parse(row.payload_json)).filter(x=>x.language===name);
    assert.equal(rounds.length,1);
    assert.equal(rounds[0].wrong,0);
    report.rounds.push({name,ack:ack.status(),count:rounds.length,wrong:rounds[0].wrong});
    console.log("PASS dictation",name);
  }
}

async function movie(browser, storageState, f) {
  const viewport={width:480,height:850};
  const c=await browser.newContext({storageState,viewport,recordVideo:{dir:out,size:viewport},
    serviceWorkers:"block",isMobile:true,hasTouch:true,colorScheme:"light"});
  const p=await c.newPage();
  p.on("pageerror",e=>report.errors.push(e.message));
  const d=deck(p);
  try {
    await openLesson(p,f);
    if(await p.locator("#dismissVersionNoticeBtn").isVisible()) await p.click("#dismissVersionNoticeBtn");
    const toggle=p.locator(".cur-switch").first();
    await center(toggle);
    await p.waitForTimeout(900);
    await toggle.tap();
    await center(d);
    await p.waitForTimeout(1100);
    await drag(p,d.locator(".cur-turn"),Array.from({length:26},(_,i)=>(i+1)*5),{touch:true,delay:45});
    await check(p,1,true);
    await p.waitForTimeout(950);
    await card(p).tap();
    await p.waitForTimeout(750);
    await drag(p,card(p),[-10,-20,-32,-45,-52,-54],{touch:true,delay:100});
    await check(p,1);
    await p.waitForTimeout(750);
    await drag(p,card(p),[-12,-32,-68,-99,-141,-171],{touch:true,delay:46});
    await check(p,2);
    await p.waitForTimeout(620);
    await drag(p,card(p),[-15,-55,-103,-151,-115,-70,-44,-26,-7],{touch:true,delay:75});
    await check(p,2);
    await p.waitForTimeout(650);
    for(let i=0;i<3;i++){
      await drag(p,card(p),[-16,-168],{touch:true});
      await p.waitForTimeout(370);
    }
    await check(p,5);
    await d.locator(".cur-turn").tap();
    await p.waitForTimeout(900);
    await d.locator(".cur-prev").tap();
    await p.waitForTimeout(850);
    await toggle.tap();
    const ex=p.locator('[data-exercise-card="jp-u1-l1-ex1"]');
    await center(ex);
    await p.waitForTimeout(1000);
    await ex.locator('input[value="a"]').tap();
    await p.waitForTimeout(700);
    await ex.locator("[data-submit-ex]").tap();
    await ex.locator('.cur-ex-feedback[data-tone="success"]').waitFor();
    await center(ex);
    await p.waitForTimeout(1650);
    report.recording="Japanese starter, lesson 1, study and graded exercise";
  } finally {
    await c.close();
    console.log(await p.video().path());
  }
}

const mode = process.argv[2] || "study";
await withCourse(async f=>{
  const browser = await chromium.launch({channel:"chrome"});
  report.chrome = browser.version();
  try {
    const c = await browser.newContext({viewport:{width:1366,height:880},serviceWorkers:"block"});
    const p=await c.newPage();
    p.setDefaultTimeout(15000);
    p.on("pageerror",e=>report.errors.push(e.message));
    await signIn(p,f);
    try {
      if(mode==="study") await study(p,f);
      if(mode==="stress") await stress(p,f);
      if(mode==="matrix") await matrix(browser,await c.storageState(),f);
      if(mode==="quiz") await quiz(p,f);
      if(mode==="movie") await movie(browser,await c.storageState(),f);
      assert.deepEqual(report.errors,[]);
      await writeFile(out+"/"+mode+".json",JSON.stringify(report,null,2));
    } catch (e) {
      console.error(report.errors);
      await p.screenshot({path:out+"/"+mode+"-failure.png"});
      throw e;
    }
  } finally {await browser.close();}
});
