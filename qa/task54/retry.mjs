import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { ASSET_RELEASE } from '../../js/core/config.js';
import { isAllowedPagesFile } from '../../scripts/stage_pages_deploy.mjs';

// Exercise the native module map with HTTP failures and the actual workflow graph.
// No account, service worker, live site or storage backend is used.
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
try {
  for (const failedPath of ['/workflows.js', '/js/tools/workflow-runner.js']) {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    const requests = [];
    let injected = false;
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      assert.equal(url.origin, 'https://fixture.invalid');
      if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Task54</title>' });
      const file = url.pathname.slice(1);
      assert.ok(file.endsWith('.js') && isAllowedPagesFile(file) && !file.startsWith('functions/'));
      assert.equal(url.searchParams.get('release'), ASSET_RELEASE);
      requests.push(url);
      if (!injected && url.pathname === failedPath) {
        injected = true;
        return route.fulfill({ status: 503, body: 'fixture unavailable' });
      }
      return route.fulfill({ contentType: 'text/javascript', body: await readFile(file) });
    });
    await page.goto('https://fixture.invalid/');
    const result = await page.evaluate(async release => {
      const url = path => new URL(path + '?release=' + release, location.href).href;
      const { createRetryableImport } = await import(url('/js/core/lazy-controller.js'));
      const load = createRetryableImport(url('/workflows.js'));
      const first = await Promise.allSettled([load(), load()]);
      if (first.some(x => x.status !== 'rejected')) return 'missing failure';
      try {
        await load();
        return typeof window.WYJWorkflows?.core?.validateWorkflow === 'function' ? 'recovered' : 'no owner';
      } catch (error) { return error.message; }
    }, ASSET_RELEASE);
    const entry = requests.filter(url => url.pathname === '/workflows.js');
    assert.deepEqual(entry.map(url => url.searchParams.get('module_retry')), [null, '1']);
    console.log(browser.version(), failedPath, result);
    assert.equal(result, 'recovered');
    if (failedPath === '/workflows.js') {
      const counts = await page.evaluate(async release => {
        // Count registrations without retaining any callbacks in the probe.
        const tool = 'https://fixture.invalid/tools.js?release=' + release;
        await import(tool);
        const add = EventTarget.prototype.addEventListener;
        let registrations = 0;
        EventTarget.prototype.addEventListener = function(...args) {
          registrations++;
          return Reflect.apply(add, this, args);
        };
        try {
          window.WYJTools.init({});
          const first = registrations;
          for (let i=0; i<20; i++) window.WYJTools.init({});
          return [first, registrations];
        } finally { EventTarget.prototype.addEventListener = add; }
      }, ASSET_RELEASE);
      assert.ok(counts[0] > 0);
      assert.equal(counts[0], counts[1]);
      console.log('Tool init registrations (1 and 21 calls)', counts);
    }
    await context.close();
  }
} finally {
  await browser.close();
}
