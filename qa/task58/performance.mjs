// Five cold guest loads per configuration. Compare identical routes, input and milestones.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { openFixture } from "../task37/fixture.mjs";
import { relative, sep } from "node:path";
import { snapshot } from "../task54/snapshot.mjs";

const [label, baseline] = process.argv.slice(2);
assert.match(label, /^[a-z0-9-]+$/);
const out = "artifacts/task58/" + label;
await mkdir(out, { recursive: true });
if (baseline) assert.match(baseline, /^[a-f0-9]{40}$/);
const sources = baseline ? { before:snapshot(baseline), after:snapshot("HEAD") } : null;
let phase;
const fixture = await openFixture(process.cwd(), sources ? {
  readAsset: async file => {
    const key = relative(process.cwd(),file).split(sep).join("/");
    assert.ok(sources[phase].has(key), key);
    return sources[phase].get(key);
  },
} : undefined);
const samples = [], errors = [];
let browser;
try {
  browser = await chromium.launch({channel:"chrome"});
  for (const mobile of [false, true]) {
    const order = sources ? ["before","after","after","before","before","after","after","before","before","after"] : Array(5).fill("after");
    for (const [i, current] of order.entries()) {
      phase = current;
      const run = sources ? Math.floor(i / 2) + 1 : i + 1;
      const ctx = await browser.newContext({
        viewport: mobile ? {width:390, height:844} : {width:1440, height:960},
        locale:"zh-CN", colorScheme:mobile ? "dark" : "light",
        serviceWorkers:"block", hasTouch:mobile, isMobile:mobile,
      });
      try {
        const p = await ctx.newPage();
        p.setDefaultTimeout(60000);
        const cdp = await ctx.newCDPSession(p);
        await cdp.send("Network.enable");
        await cdp.send("Network.setCacheDisabled", {cacheDisabled:true});
        if (mobile) {
          await cdp.send("Emulation.setCPUThrottlingRate", {rate:4});
          await cdp.send("Network.emulateNetworkConditions", {
            offline:false, latency:80, downloadThroughput:1500000, uploadThroughput:375000,
          });
        }
        p.on("pageerror", e => errors.push(e.message));
        await p.addInitScript(() => {
          window.probe = {lcp:0, shifts:[], tasks:[]};
          for (const type of ["largest-contentful-paint", "layout-shift", "longtask"]) {
            new PerformanceObserver(list => {
              for (const e of list.getEntries()) {
                if (type === "largest-contentful-paint") window.probe.lcp = e.startTime;
                if (type === "layout-shift" && !e.hadRecentInput) window.probe.shifts.push(e.value);
                if (type === "longtask") window.probe.tasks.push(e.duration);
              }
            }).observe({type, buffered:true});
          }
        });
        await p.goto(fixture.origin + "/trial", { waitUntil:"commit" });
        await p.waitForFunction(() => document.documentElement.dataset.bootState === "ready" &&
          document.querySelector('[data-trial-tool="json"]')?.getClientRects().length);
        const ready = await p.evaluate(() => performance.now());
        await p.waitForLoadState("load");
        await p.waitForTimeout(1000);
        const metrics = await p.evaluate(() => {
          const entries = performance.getEntriesByType("resource");
          const assets = entries.filter(r => /\.(js|css)$/.test(new URL(r.name).pathname));
          return {
            fcp:performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
            ...window.probe, requests:entries.length, assets:assets.length,
            decoded:assets.reduce((s, r) => s+r.decodedBodySize, 0),
            files:assets.map(r => new URL(r.name).pathname),
          };
        });
        assert.ok(metrics.fcp > 0 && metrics.lcp > 0 && metrics.decoded > 0);
        await p.click('[data-trial-tool="json"]');
        await p.fill("#trialJsonInput", "[1,]");
        await p.click("#trialJsonValidateBtn");
        await p.waitForSelector('#trialJsonInput[aria-invalid="true"]');
        assert.equal(await p.inputValue("#trialJsonInput"), "[1,]");
        samples.push({ phase, mobile, run, ready, ...metrics });
        console.log({ phase, mobile, run, ready, fcp:metrics.fcp, lcp:metrics.lcp, assets:metrics.assets, decoded:metrics.decoded });
      } finally {
        await ctx.close();
      }
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await fixture.close();
  await writeFile(out + "/perf.json", JSON.stringify({ chrome:browser?.version(), baseline, samples, errors }, null, 2)+"\n");
}
