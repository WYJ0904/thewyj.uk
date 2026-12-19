import { snapshot } from './snapshot.mjs';
import { relative, sep } from 'node:path';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { openFixture } from '../task37/fixture.mjs';

const phase = process.argv[2];
assert.ok(['before', 'after'].includes(phase));
const lifecycleOnly = process.argv.includes('--lifecycle-only');
const paced = process.argv.includes('--paced');
const baseline = phase === 'before' ? snapshot('930d7ae8f80684e974851e7eedb8dc2a33571181') : null;
const fixture = await openFixture(process.cwd(), baseline ? { readAsset: async file => {
  const key = relative(process.cwd(), file).split(sep).join('/');
  assert.ok(baseline.has(key), key);
  return baseline.get(key);
} } : undefined);
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
const errors = [];
const result = { chrome: browser.version(), pages: {}, lifecycle: [] };
try {
  const context = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(15000);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  async function probe(route, selector) {
    await page.goto(fixture.origin + route, {waitUntil:'domcontentloaded'});
    await page.locator(selector).waitFor();
    await page.waitForFunction(() => document.documentElement.dataset.bootState === 'ready');
    const measurement = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      return { ready: Math.round(performance.now()), dom: Math.round(nav.domContentLoadedEventEnd),
        scripts: performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname).filter(s=>s.endsWith('.js')).sort() };
    });
    const {scripts, ...times} = measurement;
    const row = result.pages[route] ??= {scripts, samples: []};
    row.samples.push(times);
    console.log(route,times);
  }
  if (!lifecycleOnly) for (let i=0;i<3;i++) await probe('/', '#guestHomeLauncher');
  await probe('/login','#authPanel');
  await page.fill('#usernameInput','aeris37a');
  await page.fill('#secretInput',fixture.password);
  await page.click('#loginSubmitBtn');
  await page.locator('#workspaceCustomizeBtn').waitFor();
  for (const [route, selector] of [['/select','#authHomeLauncher'],['/language/english','#workspace'],
    ['/finance','#financePage'],['/transfer','#transferPage'],['/tools/workflows','#workflowListView']]) {
    if (lifecycleOnly && route !== '/tools/workflows') continue;
    for (let i=0;i<(lifecycleOnly ? 1 : 3);i++) await probe(route,selector);
  }
  // Re-enter the same mounted owner. GC between batches separates retained nodes from temporary DOM.
  const accessChecks = [];
  const started = new Map();
  page.on("requestfailed", request => {
    if (accessChecks.includes(request)) console.error("tools access", accessChecks.indexOf(request), request.failure()?.errorText, Date.now()-started.get(request));
  });
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/api/tools/access') {
      started.set(request, Date.now());
      accessChecks.push(request);
    }
  });
  const sample = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const {metrics} = await cdp.send('Performance.getMetrics');
    const row = Object.fromEntries(metrics.filter(m=>['JSHeapUsedSize','Nodes','JSEventListeners','ScriptDuration','LayoutCount'].includes(m.name)).map(m=>[m.name,m.value]));
    result.lifecycle.push(row);
    console.log(row);
  };
  const enter = count => page.evaluate(async n => {
    for (let i=0;i<n;i++) {
      window.WYJTools.hide();
      await window.WYJTools.show('/tools/workflows', {});
    }
  }, count);
  for (let batch=0;batch<4;batch++) {
    if (paced) {
      for (let i=0;i<5;i++) {
        const access = page.waitForResponse(r => new URL(r.url()).pathname === '/api/tools/access');
        await enter(1);
        assert.equal((await access).status(), 200);
        await page.waitForLoadState('networkidle');
      }
    } else {
      await enter(5);
    }
    await page.locator('#workflowListView').waitFor();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await sample();
  }
  // Wait after the last timing/GC sample so that closing the fixture cannot
  // abort background access checks started by the final show calls.
  result.accessStatuses = await Promise.all(accessChecks.map(async request => {
    const response = await request.response();
    if (!response) return request.failure()?.errorText ?? "no response";
    await response.finished();
    return response.status();
  }));
  console.log("Background access checks", result.accessStatuses);
  // Preserve failed measurements as well as passing runs.
  await writeFile('docs/task54/'+phase+(paced ? '/paced.json' : lifecycleOnly ? '/lifecycle.json' : '/browser.json'),JSON.stringify(result,null,2)+'\n');
  assert.equal(result.accessStatuses.length, 20);
  assert.ok(result.accessStatuses.every(code => code === 200));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await fixture.close();
}
