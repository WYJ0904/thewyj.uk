import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { openFixture } from '../task37/fixture.mjs';

const phase = process.argv[2];
assert.ok(['before', 'after'].includes(phase));
const fixture = await openFixture(process.cwd());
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
  for (let i=0;i<3;i++) await probe('/', '#guestHomeLauncher');
  await probe('/login','#authPanel');
  await page.fill('#usernameInput','aeris37a');
  await page.fill('#secretInput',fixture.password);
  await page.click('#loginSubmitBtn');
  await page.locator('#workspaceCustomizeBtn').waitFor();
  for (const [route, selector] of [['/select','#authHomeLauncher'],['/language/english','#workspace'],
    ['/finance','#financePage'],['/transfer','#transferPage'],['/tools/workflows','#workflowListView']]) {
    for (let i=0;i<3;i++) await probe(route,selector);
  }
  // Re-enter the same mounted owner. GC between batches separates retained nodes from temporary DOM.
  const sample = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const {metrics} = await cdp.send('Performance.getMetrics');
    const row = Object.fromEntries(metrics.filter(m=>['JSHeapUsedSize','Nodes','JSEventListeners','ScriptDuration','LayoutCount'].includes(m.name)).map(m=>[m.name,m.value]));
    result.lifecycle.push(row);
    console.log(row);
  };
  for (let batch=0;batch<4;batch++) {
    await page.evaluate(async () => {
      for (let i=0;i<5;i++) {
        window.WYJTools.hide();
        await window.WYJTools.show('/tools/workflows', {});
      }
    });
    await page.locator('#workflowListView').waitFor();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await sample();
  }
  assert.deepEqual(errors, []);
  await writeFile('docs/task54/'+phase+'/browser.json',JSON.stringify(result,null,2)+'\n');
} finally {
  await browser.close();
  await fixture.close();
}
