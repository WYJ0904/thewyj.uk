// Exercise the existing handlers. Each change must commit its tab and panel.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { relative, sep } from "node:path";
import { chromium } from "playwright";
import { openFixture } from "../task37/fixture.mjs";
import { snapshot } from "../task54/snapshot.mjs";

const out = "artifacts/task62";
await mkdir(out, { recursive: true });
const baseline = "a3ef3580db857a189f3fdfc2154243ebd4e4554f";
const original = snapshot(baseline);
const errors = [], results = [];
let before;
const fixture = await openFixture(process.cwd(), { readAsset: file => before
  ? original.get(relative(process.cwd(), file).split(sep).join("/")) : readFile(file) });
const browser = await chromium.launch({ channel: "chrome" });

async function sample(p, cdp) {
  await p.waitForTimeout(650);
  await cdp.send("HeapProfiler.collectGarbage");
  const { metrics } = await cdp.send("Performance.getMetrics");
  const counters = Object.fromEntries(metrics.filter(({ name }) =>
    ["Nodes","JSEventListeners","LayoutCount","RecalcStyleCount","JSHeapUsedSize","ScriptDuration","TaskDuration"].includes(name))
    .map(m => [m.name, m.value]));
  return { ...counters, ...await p.evaluate(() => ({
    elements: document.getElementsByTagName("*").length,
    indicators: document.querySelectorAll(".ds-tab-indicator,#v3SidebarIndicator").length,
    animations: document.getAnimations().filter(a => a.effect.target?.matches(".ds-tab-indicator,#v3SidebarIndicator")).length,
    history: history.length,
  })) };
}

async function run() {
  const p = await browser.newPage({ viewport:{width:1440,height:960}, locale:"en", serviceWorkers:"block" });
  p.on("pageerror", e => errors.push(e.message));
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Performance.enable");
  await p.goto(fixture.origin + "/trial");
  await p.waitForFunction(() => document.documentElement.dataset.bootState === "ready" &&
    document.querySelector(".trial-tool-tabs .seg-indicator")?.offsetWidth > 0);
  await p.click("[data-trial-tool=text]");
  await p.fill("#trialTextInput", "Aeris 62");
  const cycle = count => p.evaluate(async count => {
    const group = document.querySelector(".trial-tool-tabs");
    const indicator = group.querySelector(".seg-indicator");
    const buttons = Array.from(group.querySelectorAll("[role=tab]"));
    const next = () => new Promise(requestAnimationFrame);
    const gaps = [], times = [];
    let peak = 0, active = 0;
    let last = await next();
    for (let i=0; i<count; i++) {
      const tab = buttons[[2,0,1][i%3]];
      const start = performance.now();
      tab.click();
      times.push(performance.now()-start);
      if (location.pathname !== "/trial" || !tab.matches('[aria-selected=true]') ||
          !document.getElementById(tab.getAttribute("aria-controls")).getClientRects().length ||
          group.querySelectorAll("[aria-selected=true]").length !== 1) throw Error("uncommitted switch " + i);
      for (let j=0; j<2; j++) {
        const now = await next();
        gaps.push(now-last);
        last = now;
      }
      const animations = indicator.getAnimations().length;
      peak = Math.max(peak, animations);
      if (animations) active++;
    }
    return { gaps, times, peak, active };
  },count);
  await cycle(18);
  const points = [await sample(p,cdp)], batches = [];
  for (let batch=0; batch<6; batch++) {
    batches.push(await cycle(60));
    points.push(await sample(p,cdp));
  }
  assert.equal(await p.inputValue("#trialTextInput"), "Aeris 62");
  const first = points[0], last = points.at(-1);
  const delta = Object.fromEntries(Object.keys(first).map(key => [key,last[key]-first[key]]));
  const stats = key => {
    const a = batches.flatMap(b => b[key]).sort((a,b)=>a-b);
    return { samples:a.length, p50:a[Math.floor(a.length*.5)], p95:a[Math.floor(a.length*.95)], max:a.at(-1), over25:a.filter(v=>v>25).length };
  };
  const result = { source:before ? baseline : "working tree", switches:360, framesMs:stats("gaps"), clickHandlerMs:stats("times"),
    peakMarkerAnimations:Math.max(...batches.map(b=>b.peak)), movingSamples:batches.reduce((n,b)=>n+b.active,0), delta, points };
  console.log(JSON.stringify(result));
  results.push(result);
  await p.context().close();
  if (!before) {
    assert.ok(result.movingSamples > 300);
    assert.equal(result.peakMarkerAnimations,1);
    for (const point of points) {
      assert.equal(point.animations,0);
      for (const key of ["elements","indicators","JSEventListeners","history"]) assert.equal(point[key],first[key],key);
    }
    assert.ok(delta.Nodes <= 0, "retained DOM nodes");
  }
}

try {
  for (before of [true,false]) await run();
  assert.deepEqual(errors,[]);
} finally {
  await writeFile(out+"/performance.json", JSON.stringify({ browser:browser.version(),results,errors }, null, 2)+"\n");
  await browser.close();
  await fixture.close();
}
