import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { openFixture, stageBaseline } from "../task37/fixture.mjs";

const mode = process.argv[2] || "flows";
const out = ".wrangler/task63/" + mode;
await mkdir(out, { recursive: true });
const baseline = mode === "before" && await stageBaseline(out,"a3ef3580db857a189f3fdfc2154243ebd4e4554f");
const fixture = await openFixture(process.cwd(), {
  compiled: !process.env.TASK63_NODE,
  readAsset: baseline ? file => readFile(path.join(baseline,path.relative(process.cwd(),file))) : readFile,
});
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
const list = "#financeTransactionList";
const rows = list + " [data-finance-transaction]";
const dir = "#financeDirectionFilter";
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function login(context) {
  const p = await context.newPage();
  p.on("pageerror", err => errors.push(err.message));
  if (process.env.TASK63_TRACE) {
    p.on("requestfinished", r => {
      const path = new URL(r.url()).pathname;
      if (path.startsWith("/api/finance/")) console.log(path, Math.round(r.timing().responseEnd), "ms");
    });
    p.on("response", r => { if (r.status() >= 400) console.log(new URL(r.url()).pathname, r.status()); });
  }
  p.setDefaultTimeout(10000);
  await p.goto(fixture.origin + "/login", {waitUntil:"domcontentloaded"});
  await p.fill("#usernameInput", "aeris37a");
  await p.fill("#secretInput", fixture.password);
  await p.click("#loginSubmitBtn");
  await p.waitForSelector("#workspaceCustomizeBtn");
  await p.waitForFunction(() => document.documentElement.dataset.bootState === "ready" &&
    !document.body.classList.contains("auth-transition-active"));
  await p.addLocatorHandler(p.locator("#siteMessageModal:visible"), async () => {
    await p.locator("#siteMessageAcknowledgeBtn:visible, #siteMessageCloseBtn:visible").first().click();
  });
  return p;
}

async function ledger(p) {
  await p.goto(fixture.origin + "/finance", {waitUntil:"domcontentloaded"});
  await p.click("#financeTabLedger");
  await p.waitForFunction(sel => document.querySelectorAll(sel).length === 100, rows);
  await p.locator(rows).first().evaluate(node => node.scrollIntoView({block:"center", behavior:"instant"}));
  await pause(550);
}

async function direction(p, value) {
  await p.locator(dir).evaluate((field, v) => {
    field.value = v;
    field.dispatchEvent(new Event("change", {bubbles:true}));
  }, value);
}

async function bench(p) {
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Performance.enable");
  const metrics = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    return Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m => [m.name, m.value]));
  };
  await direction(p, "expense");
  await direction(p, "");
  await pause(550);
  const start = await metrics();
  const {frames, tasks, updates, peak} = await p.evaluate(async selector => {
    const frames = [], tasks = [], updates = [];
    const observer = new PerformanceObserver(list => tasks.push(...list.getEntries().map(t => t.duration)));
    observer.observe({type:"longtask"});
    let last, raf, peak = 0;
    function tick(time) {
      if (last) frames.push(time - last);
      last = time;
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    const field = document.querySelector(selector);
    const root = document.querySelector("#financeTransactionList");
    for (let i = 0; i < 24; i++) {
      const t = performance.now();
      field.value = i % 2 ? "" : "expense";
      field.dispatchEvent(new Event("change", {bubbles:true}));
      updates.push(performance.now() - t);
      if (root.childElementCount !== 100 || root.firstElementChild.dataset.financeTransaction !== (i%2 ? "t37-row-1" : "t37-row-2")) throw Error("order");
      peak = Math.max(peak, root.querySelectorAll("[data-flip-moving]").length);
      await new Promise(done => setTimeout(done, i < 12 ? 60 : 380));
    }
    cancelAnimationFrame(raf);
    observer.disconnect();
    return {frames, tasks, updates, peak};
  }, dir);
  const end = await metrics();
  const stats = values => {
    const sorted = values.toSorted((a, b) => a-b);
    return {count:values.length, p50:sorted[Math.floor(values.length*.5)], p95:sorted[Math.floor(values.length*.95)], max:sorted.at(-1)};
  };
  const result = {version:browser.version(), frames:stats(frames), over25:frames.filter(t => t > 25).length,
    missed60:frames.reduce((n,t) => n+Math.max(0,Math.round(t*.06)-1),0), tasks, updates:stats(updates), peak};
  for (const k of ["LayoutCount","RecalcStyleCount","TaskDuration","ScriptDuration","JSHeapUsedSize","JSEventListeners","Nodes"])
    result[k] = end[k] - start[k];
  await cdp.detach();
  return result;
}

try {
  await fixture.db.exec("UPDATE task16_finance_transactions SET merchant = 'Aeris ' || substr(id,9), note = ''");
  let context = await browser.newContext({viewport:{width:1440,height:960},serviceWorkers:"block",
    hasTouch:mode==="matrix"});
  let p = await login(context);
  if (mode === "movie" || mode === "lists") {
    const storageState = await context.storageState({indexedDB:true});
    await context.close();
    const size = {width:1280,height:850};
    context = await browser.newContext({storageState,viewport:size,serviceWorkers:"block",recordVideo:{dir:out,size}});
    p = await context.newPage();
    p.on("pageerror",err=>errors.push(err.message));
  }
  try {
    await ledger(p);
    await p.screenshot({path:out+"/ledger.png"});
    if (["before","after"].includes(mode)) {
      const results = [];
      for (let i=0;i<3;i++) {
        results.push(await bench(p));
        console.log(results.at(-1));
      }
      await writeFile(out+"/metrics.json", JSON.stringify(results,null,2));
    }
    if (mode === "flows") {
      const { flows } = await import("./flows.mjs");
      const report = await flows({p,fixture,rows,direction,pause,out});
      await writeFile(out+"/results.json", JSON.stringify(report,null,2));
    }
    if (["lists","matrix","movie"].includes(mode)) {
      const {run} = await import("./"+mode+".mjs");
      const result = await run({p,fixture,rows,direction,pause,out});
      await writeFile(out+"/results.json", JSON.stringify(result,null,2));
    }
    assert.deepEqual(errors, []);
  } catch (e) {
    console.log(errors, new URL(p.url()).pathname, await p.locator(rows).count(), await p.locator("#financeWorkspace").getAttribute("data-finance-active-tab",{timeout:1000}).catch(() => null));
    await p.screenshot({path:out+"/failure.png"});
    throw e;
  } finally {
    await context.close();
    if (p.video()) await p.video().saveAs(out+"/source.webm");
  }
} finally {
  await browser.close();
  await fixture.close();
}
