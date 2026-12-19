// From the repo root: node qa/task59/browser.mjs before|paired|transfer|recovery|knowledge|matrix|lifecycle|webview
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { relative, sep } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import { openFixture, session } from "../task57/session.mjs";
import { webview } from "./browser-webview.mjs";
import { snapshot } from "../task54/snapshot.mjs";

const baseline = "a3ef3580db857a189f3fdfc2154243ebd4e4554f";
const head = execFileSync("git", ["rev-parse","HEAD"], {encoding:"utf8"}).trim();
const mode = process.argv[2];
const out = "artifacts/task59/" + mode;
const errors = [], rows = [];
const old = ["before", "paired"].includes(mode) && snapshot(baseline);
let before = false, browser;
const part = /\/api\/transfer\/uploads\/[^/]+\/files\/[^/]+\/parts\/\d+$/;
const transfer = "#transferFileInput";
const task = (name, state) => '[data-capsule-task="' + name + '"]' + (state ? '[data-state="' + state + '"]' : "");
const action = name => '[data-capsule-action="' + name + '"]';
const toggle = "#statusCapsuleToggle", panel = "#statusCapsulePanel";
const complete = "#transferCompleteBtn:enabled";
const files = [1, 2, 3].map(i => ({
  name: "Atlas-" + i + ".txt", mimeType: "text/plain", buffer: Buffer.alloc(i * 131072, 64+i),
}));
const total = files.reduce((n, f) => n + f.buffer.length, 0);
const desktop = {width:1440, height:960};
const visible = (p, selector) => p.locator(selector).first().waitFor({state:"visible"});

async function login(p, account = "aeris37a") {
  p.setDefaultTimeout(15000);
  p.on("pageerror", e => errors.push(e.message));
  await p.goto(fixture.origin + "/login");
  await p.fill("#usernameInput", account);
  await p.fill("#secretInput", fixture.password);
  await p.press("#secretInput", "Enter");
  await p.waitForFunction(name => document.querySelector("#accountBadge")?.textContent.includes(name), account);
  await visible(p, "#authHomeLauncher");
  return p;
}

async function ready(p, route = "/transfer", target = "#transferPage") {
  await p.goto(fixture.origin + route, {waitUntil:"domcontentloaded"});
  await p.waitForFunction(() => document.documentElement.dataset.bootState === "ready");
  await visible(p, target);
  await p.addLocatorHandler(p.locator("#siteMessageModal:visible"), async () => {
    await p.locator("#siteMessageAcknowledgeBtn:visible, #siteMessageCloseBtn:visible").first().click();
  });
}

async function measure(p) {
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Performance.enable");
  const sample = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    return Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m => [m.name, m.value]));
  };
  const initial = await sample();
  await p.evaluate(() => {
    const frames = [], long = [];
    const observer = new PerformanceObserver(list => long.push(...list.getEntries().map(e => e.duration)));
    observer.observe({type:"longtask"});
    let last, id;
    function tick(t) {
      if (last !== undefined) frames.push(t-last);
      last = t;
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    const start = performance.now();
    window.endSample = () => {
      cancelAnimationFrame(id);
      observer.disconnect();
      frames.sort((a,b) => a-b);
      return {ms:performance.now()-start, count:frames.length, long,
        p50:frames[Math.floor(frames.length*0.5)], p95:frames[Math.floor(frames.length*0.95)],
        max:frames.at(-1), over25:frames.filter(t=>t>25).length};
    };
  });
  return async () => {
    const result = await p.evaluate(() => window.endSample());
    const final = await sample();
    for (const key of ["TaskDuration","ScriptDuration","LayoutCount","RecalcStyleCount","Nodes","JSEventListeners","JSHeapUsedSize"])
      result[key] = final[key] - initial[key];
    await cdp.detach();
    return result;
  };
}

async function benchmark(ctx) {
  const p = await login(await ctx.newPage());
  await ready(p);
  const puts = [];
  let active = 0, peak = 0;
  await p.route(part, async route => {
    peak = Math.max(peak, ++active);
    await delay(450);
    active--;
    await route.continue();
  });
  p.on("response", r => {
    if (part.test(r.url())) puts.push(r.status());
    if (r.status() >= 400 && r.url().includes("/api/transfer/"))
      console.error(new URL(r.url()).pathname.replace(/uploads\/.*/, "uploads"), r.status());
  });
  const bytes = async () => (await fixture.db.prepare("SELECT coalesce(sum(size_bytes),0) n FROM task22_upload_parts").first()).n;
  const start = await bytes();
  await delay(800);
  const end = await measure(p);
  try {
    await p.setInputFiles(transfer, files);
    await visible(p, complete);
    await delay(500);
  } catch (error) {
    console.error(await p.locator("#transferPage").innerText().then(s => s.slice(0,600)));
    throw error;
  }
  const result = {before, peak, puts, ...await end(), bytes:(await bytes())-start};
  console.log(result);
  rows.push(result);
  assert.ok(peak >= 2 && puts.length === 3 && puts.every(code => code === 201));
  assert.equal(result.bytes, total);
  assert.equal(await p.locator('[data-transfer-item][data-state="done"]').count(), 3);
  assert.equal(await p.locator("#statusCapsule").count(), before ? 0 : 1);
}

assert.ok(["before","paired","transfer","recovery","knowledge","matrix","lifecycle","webview"].includes(mode));
await mkdir(out, {recursive:true});
const fixture = await openFixture(process.cwd(), {
  readAsset: async file => {
    if (!before) return readFile(file);
    const key = relative(process.cwd(),file).split(sep).join("/");
    assert.ok(old.has(key), key);
    return old.get(key);
  },
});
try {
  if (mode !== "webview") browser = await chromium.launch({channel:"chrome"});
  if (old) {
    for (before of mode === "paired" ? [true,false,false,true,true,false] : [true]) {
      const ctx = await browser.newContext({viewport:desktop, locale:"zh-CN", serviceWorkers:"block"});
      try { await benchmark(ctx); } finally { await ctx.close(); }
    }
  }
  if (mode === "webview") {
    await webview(out, async (p, background) => {
      await login(p);
      await ready(p);
      const pending = Promise.withResolvers();
      await p.route(part, async r => { await pending.promise; await r.continue(); });
      await p.setInputFiles(transfer, files[0]);
      await open(p);
      await visible(p, task("transfer","uploading"));
      const layout = await geometry(p);
      await p.evaluate(() => {
        window.visibilityLog = [];
        document.addEventListener("visibilitychange", () => window.visibilityLog.push(document.visibilityState));
      });
      await background();
      await p.waitForFunction(() => !document.hidden);
      const visibility = await p.evaluate(() => window.visibilityLog);
      rows.push({visibility});
      assert.ok(visibility.includes("hidden") && visibility.at(-1) === "visible");
      await visible(p,'#statusCapsule[data-state="uploading"]');
      rows.push({expandedAfterReturn:await p.getAttribute(toggle,"aria-expanded")});
      await open(p);
      await visible(p,task("transfer","uploading"));
      await p.press(toggle,"Escape");
      await p.locator(panel).waitFor({state:"hidden"});
      pending.resolve();
      await visible(p, complete);
      await open(p);
      await visible(p, task("transfer", "ready"));
      rows.push({layout, engine:await p.evaluate(() => navigator.userAgent), upload:"ready"});
    });
  }
  if (mode === "matrix") await matrix();
  if (mode === "lifecycle") await lifecycle();
  if (["transfer","recovery","knowledge"].includes(mode)) await flow();
  assert.deepEqual(errors, []);
  assert.ok(rows.length);
} finally {
  await browser?.close();
  await fixture.close();
  await writeFile(out + "/report.json", JSON.stringify({chrome:browser?.version(), baseline, head, rows, errors}, null, 2)+"\n");
}

async function open(p, touch = false) {
  if (await p.getAttribute(toggle, "aria-expanded") !== "true") {
    if (touch) await p.tap(toggle);
    else await p.click(toggle);
  }
  await visible(p, panel);
  assert.equal(await p.getAttribute(toggle, "aria-expanded"), "true");
}

async function geometry(p) {
  await delay(550);
  const result = await p.evaluate(() => {
    const box = document.querySelector("#statusCapsule");
    const btn = document.querySelector("#statusCapsuleToggle");
    const bounds = box.getBoundingClientRect();
    const hits = [...box.querySelectorAll("button")].filter(b => b.getClientRects().length).map(b => {
      const r = b.getBoundingClientRect();
      return [b.id || b.dataset.capsuleAction, r.height,
        b.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2))];
    });
    return {
      width:innerWidth, language:document.documentElement.lang, theme:document.documentElement.dataset.theme,
      overflow:Math.max(0,document.documentElement.scrollWidth - document.documentElement.clientWidth),
      left:bounds.left, right:bounds.right, top:bounds.top, bottom:bounds.bottom, hits,
      header:btn.innerText, text:box.innerText, policy:document.documentElement.dataset.p07Ui,
      clipped:[...box.querySelectorAll(".capsule-label,.capsule-detail")].some(el => el.scrollWidth > el.clientWidth + 1),
    };
  });
  assert.ok(result.left >= -0.5 && result.right <= result.width + 0.5 && !result.overflow, JSON.stringify(result));
  assert.ok(result.hits.length && result.hits.every(([,h,hit]) => h >= 44 && hit), JSON.stringify(result));
  return result;
}

async function matrix() {
  for (const [locale, colorScheme, touch, reduce, policy] of [
    ["zh-CN","light",true,false,1], ["en","dark",true,true,1], ["ja","light",true,false,1],
    ["ja","dark",false,false,1], ["en","light",false,false,0], ["zh-CN","dark",false,false,1],
  ]) {
    await fixture.db.prepare("UPDATE task25_feature_flags SET enabled=?1 WHERE flag_key='p07_accessibility'").bind(policy).run();
    const storageState = await session(browser, fixture, "aeris37a", locale);
    const ctx = await browser.newContext({
      locale, storageState, colorScheme, isMobile:touch, hasTouch:touch, serviceWorkers:"block",
      viewport:touch ? {width:390,height:844} : desktop, reducedMotion:reduce ? "reduce" : "no-preference",
    });
    const p = await ctx.newPage();
    p.on("pageerror", e => errors.push(e.message));
    try {
      const noWAAPI = !touch && locale === "zh-CN";
      if (noWAAPI) await p.addInitScript(() => { delete Element.prototype.animate; });
      for (const source of ["knowledge","offline"]) {
        const offline = source === "offline";
        if (offline) await ready(p, "/tools/json-format", "#textToolInput");
        else await ready(p, "/knowledge", '#knowledgeStatusPill[data-tone="success"]');
        await p.waitForFunction(expected => document.documentElement.dataset.interfacePolicy === expected,
          policy ? "enabled" : "disabled");
        await p.waitForLoadState("networkidle");
        if (offline) {
          await p.fill("#textToolInput", '{"note":"unsubmitted"}');
          await ctx.setOffline(true);
          await p.click("#favoriteToolBtn");
          await p.waitForFunction(() => !document.getElementById("offlineSyncStatusPill").hidden);
        } else await p.setInputFiles("#knowledgeFileInput", files[0]);
        await visible(p, toggle);
        for (const width of touch ? [320,390,768] : [1024,1440,1920]) {
          await p.setViewportSize({width,height:touch ? 844 : 960});
          await open(p, touch);
          await visible(p, task(source));
          const running = await p.locator("#statusCapsule .capsule-shell").evaluate(el => el.getAnimations().length);
          if (reduce || noWAAPI || !policy || offline) assert.equal(running,0);
          const row = await geometry(p);
          Object.assign(row,{source,reduce,noWAAPI,running});
          rows.push(row);
          console.log(locale,colorScheme,width,row.header);
          assert.equal(row.language, locale);
          assert.equal(row.theme, colorScheme);
          assert.equal(row.width, width);
          // Offline clears the decision in js/core/feature-flags.js.
          assert.equal(row.policy, policy && !offline ? "enabled" : "disabled");
          assert.equal(row.clipped,false);
          assert.doesNotMatch(row.text,/unsubmitted|undefined|NaN/);
          if (width === 320 || width === 1440) await p.screenshot({path:out+"/"+source+"-"+locale+"-"+colorScheme+".png"});
          if (touch) await p.tap(toggle);
          else await p.press(toggle,"Space");
          await p.locator(panel).waitFor({state:"hidden"});
          assert.equal(await p.getAttribute(toggle,"aria-expanded"),"false");
          if (offline) assert.equal(await p.inputValue("#textToolInput"), '{"note":"unsubmitted"}');
        }
      }
    } catch (e) {
      await p.screenshot({path:out+"/failure.png"});
      throw e;
    } finally { await ctx.close(); }
  }
}

async function flow() {
  const mobile = mode === "recovery";
  const locale = mobile ? "ja" : "zh-CN";
  const viewport = mobile ? {width:390,height:844} : {width:1280,height:840};
  const storageState = await session(browser,fixture,"aeris37a",locale);
  const ctx = await browser.newContext({
    storageState, locale, viewport, serviceWorkers:"block", colorScheme:mobile ? "dark" : "light",
    isMobile:mobile, hasTouch:mobile, recordVideo:{dir:out, size:viewport},
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  p.on("pageerror", e => errors.push(e.message));
  const requests = [];
  p.on("response", r => {
    const path = new URL(r.url()).pathname;
    if (path.startsWith("/api/") && r.request().method() !== "GET") {
      requests.push([path.split("/").slice(1,3).join("/"),path.split("/").pop(),r.status()]);
    }
  });
  const mark = async event => {
    const data = await p.evaluate(() => {
      const root = document.getElementById("statusCapsule");
      return {ms:Math.round(performance.now()),route:location.pathname, primary:root?.hidden ? null : root?.dataset.state,
        focus:document.activeElement.id || document.activeElement.dataset.capsuleAction,
        text:root?.hidden ? "" : root?.innerText};
    });
    console.log(event, data);
    rows.push({event,...data});
    assert.doesNotMatch(data.text, /Atlas-|unsubmitted|undefined|NaN|PrivateClip/);
  };
  try {
    if (mode === "transfer") await uploads(p, mark);
    if (mode === "recovery") await recovery(p, mark);
    if (mode === "knowledge") await knowledge(p, mark);
    await delay(1100);
  } catch (e) {
    await mark("failure");
    await p.screenshot({path:out+"/failure.png"});
    throw e;
  } finally {
    rows.push({requests});
    await ctx.close();
    await p.video().saveAs(out+"/continuous.webm");
    await p.video().delete();
  }
}

async function uploads(p, mark) {
  const parts = [];
  // Hold transport only. Real handlers issue all success responses.
  await p.route(part, r => { parts.push(r); });
  await ready(p);
  if (!await p.locator("#transferConfigDisclosure[open]").count()) await p.click("#transferConfigDisclosure summary");
  await p.check("#transferPrivate");
  await p.click("#transferConfigDisclosure summary");
  await p.setInputFiles(transfer, files);
  const waitParts = async n => {
    for (let i=0; i<400 && parts.length < n; i++) await delay(50);
    assert.equal(parts.length,n);
  };
  await waitParts(3);
  await visible(p, toggle);
  await p.focus(toggle);
  await p.keyboard.press("Enter");
  await visible(p,task("transfer"));
  await mark("three outstanding");
  assert.equal(await p.locator('[data-transfer-item][data-state="uploading"]').count(),3);
  await p.keyboard.press("Tab");
  assert.equal(await p.locator(action("transfer")).evaluate(el => el === document.activeElement),true);
  await p.keyboard.press("Escape");
  assert.equal(await p.evaluate(() => document.activeElement.id), "statusCapsuleToggle");
  await open(p);
  await parts[1].continue();
  await visible(p,'[data-transfer-item][data-state="done"]');
  const persisted = await fixture.db.prepare("SELECT count(*) n, sum(size_bytes) bytes FROM task22_upload_parts").first();
  assert.equal(persisted.n,1);
  await p.waitForFunction(percent => document.querySelector('[data-capsule-task="transfer"] progress')?.value === percent,
    Math.round(persisted.bytes*100/total));
  await mark("one acknowledged");
  assert.equal(await p.isEnabled("#transferCompleteBtn"),false);
  await parts[0].fulfill({status:422,json:{ok:false,code:"part_failed"}});
  await visible(p, task("transfer","error"));
  assert.equal(await p.getAttribute("#statusCapsule","data-state"),"error");
  await mark("rejected while another outstanding");
  await parts[2].continue();
  await p.waitForFunction(() => document.querySelectorAll('[data-transfer-item][data-state="done"]').length===2);
  await p.screenshot({path:out+"/error.png"});
  await p.keyboard.press("Escape");
  await p.click('#v3Sidebar [data-v3-nav="tools"]');
  await visible(p,"#toolCatalog");
  await open(p);
  await visible(p, task("transfer","error"));
  await mark("routed away");
  await p.click(action("transfer"));
  await visible(p,"#transferPage");
  await p.click("[data-transfer-retry]");
  await waitParts(4);
  assert.equal(parts[0].request().url(),parts[3].request().url());
  await open(p);
  await parts[3].continue();
  await visible(p,complete);
  await visible(p,task("transfer","ready"));
  assert.equal((await fixture.db.prepare("SELECT count(*) n FROM task22_shares").first()).n,0);
  await mark("ready without publication");
  await p.keyboard.press("Escape");
  const publish = /\/api\/transfer\/uploads\/[^/]+\/complete$/;
  await p.route(publish,async r => {
    await delay(1400);
    await r.fulfill({status:503,json:{ok:false,code:"unavailable"}});
  },{times:1});
  await p.click(complete);
  await visible(p,'#statusCapsule[data-state="publishing"]');
  await visible(p,'#statusCapsule[data-state="shareError"]');
  assert.equal((await fixture.db.prepare("SELECT count(*) n FROM task22_shares").first()).n,0);
  await open(p);
  await mark("no publication on 503");
  await p.keyboard.press("Escape");
  const receipt = p.waitForResponse(r => publish.test(r.url()) && r.ok());
  await p.click(complete);
  const response = await receipt;
  assert.equal((await response.json()).share.access_scope,"private");
  await visible(p,'#statusCapsule[data-state="stored"]');
  await visible(p,"#transferShareCard");
  await open(p);
  await mark("confirmed private attachment");
  const stored = await fixture.db.prepare("SELECT count(*) n, sum(size_bytes) bytes FROM task22_share_files").first();
  assert.equal(stored.n,3);
  assert.equal(stored.bytes,total);
  rows.push({stored});
  await p.locator("#statusCapsule").waitFor({state:"hidden"});
  await p.setInputFiles(transfer,{...files[0],name:"Cancel.txt"});
  await waitParts(5);
  await p.click("[data-transfer-pause]");
  await visible(p,'#statusCapsule[data-state="paused"]');
  await mark("pause");
  await p.click("[data-transfer-resume]");
  await waitParts(6);
  const cancel = Promise.withResolvers();
  await p.route("**/api/transfer/uploads/*/abort",async r => {
    await cancel.promise;
    await r.fulfill({status:503,json:{ok:false,code:"unavailable"}});
  },{times:1});
  await p.click("[data-transfer-cancel]");
  await visible(p,'#statusCapsule[data-state="cancelling"]');
  await mark("cancel requested");
  cancel.resolve();
  await visible(p,'#statusCapsule[data-state="cleanup"]');
  assert.equal(await p.locator("[data-transfer-item]").count(),0);
  assert.equal((await fixture.db.prepare("SELECT count(*) n FROM task22_upload_sessions WHERE state='active'").first()).n,1);
  await open(p);
  await mark("release failed");
  await p.context().setOffline(true);
  await delay(750);
  const aborted = p.waitForResponse(r => r.url().endsWith("/abort") && r.ok());
  await p.context().setOffline(false);
  await aborted;
  await open(p);
  await visible(p,task("transfer","cancelled"));
  await mark("cancel confirmed");
  assert.equal((await fixture.db.prepare("SELECT count(*) n FROM task22_upload_sessions WHERE state='aborted'").first()).n,1);
  assert.equal((await fixture.db.prepare("SELECT count(*) n FROM task22_shares").first()).n,1);
  await p.locator("#statusCapsule").waitFor({state:"hidden"});
}


async function recovery(p, mark) {
  const ctx = p.context();
  await ready(p, "/tools/json-format", "#textToolInput");
  await p.fill("#textToolInput",'{"note":"unsubmitted"}');
  await ctx.setOffline(true);
  await p.tap("#favoriteToolBtn");
  await visible(p,"#offlineSyncStatusPill");
  await open(p,true);
  await visible(p,task("offline","pending"));
  await mark("queued");
  const favorites = async () => (await fixture.db.prepare(
    "SELECT count(*) n FROM task15_tool_favorites WHERE tool_id='json-format' AND user_id='aeris37a'").first()).n;
  assert.equal(await favorites(),0);
  await p.tap(action("offline"));
  await visible(p,"#offlineRecoveryModal");
  await p.tap("#offlineRecoveryModal .modal-close");
  await p.tap("#offlineSyncStatusPill");
  await visible(p,"#offlineRecoveryModal");
  await p.tap("#offlineRecoveryModal .modal-close");
  await open(p,true);
  await p.route("**/api/tools/favorite", async r => {
    await delay(700);
    await r.fulfill({status:422,json:{ok:false,code:"invalid_request"}});
  },{times:1});
  const syncGate = Promise.withResolvers();
  let retry = false;
  await p.route("**/api/learning/sync",async r => {
    if (retry) return r.continue();
    await syncGate.promise;
    await r.fulfill({status:503,json:{ok:false,code:"unavailable"}});
  });
  await ctx.setOffline(false);
  await visible(p,task("study","syncing"));
  await visible(p,task("offline","error"));
  assert.equal(await p.getAttribute("#statusCapsule","data-state"),"error");
  assert.equal(await favorites(),0);
  await mark("offline error competes with sync");
  await visible(p,task("study","syncing"));
  await p.screenshot({path:out+"/competition.png"});
  const failed = p.waitForResponse(r => r.url().endsWith("/api/learning/sync") && r.status() === 503);
  syncGate.resolve();
  await failed;
  await visible(p,task("study","error"));
  await mark("both failed");
  const study = p.waitForResponse(r => r.url().endsWith("/api/learning/sync") && r.ok());
  retry = true;
  await p.tap(action("study"));
  await study;
  await open(p,true);
  await visible(p,task("study","success"));
  await mark("study recovered, favorite not yet saved");
  await p.tap(action("offline"));
  await visible(p,"#offlineRecoveryModal");
  const replay = p.waitForResponse(r => r.url().endsWith("/api/tools/favorite") && r.ok());
  await p.tap("[data-offline-retry]");
  await replay;
  await p.tap("#offlineRecoveryModal .modal-close");
  await open(p,true);
  await visible(p,task("offline","success"));
  assert.equal(await favorites(),1);
  assert.equal(await p.inputValue("#textToolInput"),'{"note":"unsubmitted"}');
  await mark("receipt and draft");
  await p.locator("#statusCapsule").waitFor({state:"hidden"});
}

async function knowledge(p, mark) {
  await ready(p,"/knowledge","#knowledgePage");
  await visible(p,'#knowledgeStatusPill[data-tone="success"]');
  const notes = [1,2].map(i => ({name:"Atlas-guide-"+i+".md",mimeType:"text/markdown",
    buffer:Buffer.from("# Atlas "+i+"\n\nAeris test document "+i+".\n\nReading notes for the local index.")}));
  await p.setInputFiles("#knowledgeFileInput",notes);
  await open(p);
  await visible(p,task("knowledge","pending"));
  await mark("waiting for user to start");
  await p.keyboard.press("Escape");
  const failure = Promise.withResolvers();
  await p.route("**/api/knowledge/uploads/init",async r => {
    await failure.promise;
    await r.fulfill({status:422,json:{ok:false,code:"unsupported_file"}});
  },{times:1});
  await p.click("#knowledgeUploadBtn");
  await open(p);
  await visible(p,task("knowledge","indexing"));
  failure.resolve();
  await visible(p,task("knowledge","error"));
  await visible(p,'[data-kb-queue-status="indexed"]');
  await visible(p,'[data-kb-queue-status="failed"]');
  await mark("mixed batch");
  for (const selector of ['#statusCapsule [role="status"]',task("knowledge")+" .capsule-detail"]) {
    assert.match(await p.textContent(selector),/1\s*\/\s*2/);
  }
  const indexed = async () => (await fixture.db.prepare(
    "SELECT count(*) n FROM task48_knowledge_documents WHERE status='indexed' AND user_id='aeris37a'").first()).n;
  assert.equal(await indexed(),1);
  assert.equal(await p.getAttribute("#statusCapsule","data-state"),"error");
  await p.keyboard.press("Escape");
  await p.click("[data-kb-queue-retry]");
  await open(p);
  await visible(p,task("knowledge","indexing"));
  await visible(p,task("knowledge","success"));
  assert.equal(await indexed(),2);
  await mark("both indexed");
  await p.locator("#statusCapsule").waitFor({state:"hidden"});
}

async function lifecycle() {
  for (const admin of [false,true]) {
    const ctx = await browser.newContext({serviceWorkers:"block", locale:"en", viewport:desktop});
    const p = await login(await ctx.newPage(), admin ? "owner37x" : "aeris37a");
    try {
      await ready(p,"/knowledge","#knowledgePage");
      await visible(p,'#knowledgeStatusPill[data-tone="success"]');
      await p.setInputFiles("#knowledgeFileInput",files[0]);
      await visible(p,'#statusCapsule[data-state="pending"]');
      await open(p);
      if (admin) {
        await p.click("#accountMenu summary");
        await p.click("#adminBtn");
        await visible(p,'#adminPanel[aria-busy="false"]');
        assert.equal(await p.isVisible(toggle), false);
        rows.push({admin:"hidden"});
        continue;
      }

      let commits = 0;
      p.on("request", r => { if (r.url().endsWith("/api/notifications/read-all")) commits++; });
      await p.click("#accountMenu summary");
      await p.click("#notificationInboxMenuBtn");
      await p.click("[data-read-all]:enabled");
      await visible(p,"#task27Prompt");
      const prompt = await p.evaluate(() => {
        const dialog = document.querySelector("#task27Prompt");
        const button = dialog.querySelector("button[type=submit]");
        const rect = button.getBoundingClientRect();
        return {
          focus:dialog.contains(document.activeElement),
          clear:button.contains(document.elementFromPoint(rect.x + rect.width/2, rect.y + rect.height/2)),
          expanded:document.getElementById("statusCapsuleToggle").getAttribute("aria-expanded"),
        };
      });
      rows.push({prompt});
      assert.ok(prompt.focus && prompt.clear && prompt.expanded === "false",JSON.stringify(prompt));
      await p.keyboard.press("Escape");
      await p.locator("#task27Prompt").waitFor({state:"hidden"});
      await p.keyboard.press("Escape");
      await p.locator("#task27Inbox").waitFor({state:"hidden"});
      assert.equal(commits,0);

      await p.focus(toggle);
      await delay(650);
      await open(p);
      await visible(p,task("knowledge","pending"));
      await p.press(toggle,"Escape");
      await delay(650);

      for (let batch=0; batch<2; batch++) {
        const end = await measure(p);
        const reversal = await p.evaluate(async () => {
          const btn = document.getElementById("statusCapsuleToggle");
          const shell = document.querySelector("#statusCapsule .capsule-shell");
          const bounds = () => {
            const {x,y,width,height} = shell.getBoundingClientRect();
            return [x,y,width,height];
          };
          const jumps = [];
          let animated = 0;
          for (let i=0; i<20; i++) {
            btn.click();
            await new Promise(r => setTimeout(r,55));
            if (shell.getAnimations({subtree:true}).length) animated++;
            const current = bounds();
            btn.click();
            const next = bounds();
            jumps.push(Math.max(...next.map((v,j) => Math.abs(current[j]-v))));
            await new Promise(r => setTimeout(r,55));
          }
          return {maxJump:Math.max(...jumps),animated};
        });
        await delay(750);
        const leaked = await p.locator("#statusCapsule").evaluate(root =>
          root.getAnimations({subtree:true}).length + root.querySelectorAll("[data-flip-moving]").length);
        const metrics = await end();
        rows.push({batch,reversal,leaked,metrics});
        console.log({batch,reversal,leaked,metrics});
        assert.equal(leaked,0);
        assert.ok(reversal.animated>0 && reversal.maxJump<2);
        assert.equal(await p.getAttribute(toggle,"aria-expanded"),"false");
      }
      await p.click("#accountMenu summary");
      await p.click("#logoutBtn");
      await visible(p,"#usernameInput");
      assert.equal(await p.isVisible(toggle),false);
      await p.fill("#usernameInput","aeris37b");
      await p.fill("#secretInput",fixture.password);
      await p.press("#secretInput","Enter");
      await visible(p,"#authHomeLauncher");
      assert.equal(await p.locator('#statusCapsule [data-capsule-task="knowledge"]:not([hidden])').count(),0);
      rows.push({otherAccount:"no stale knowledge task"});
    } catch(e) {
      if (await p.isVisible("#statusCapsule")) await p.screenshot({path:out+"/failure.png"});
      throw e;
    } finally { await ctx.close(); }
  }
}
