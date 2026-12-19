import assert from 'node:assert/strict';
import { snapshot } from './snapshot.mjs';
import { relative, sep } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { openFixture } from '../task37/fixture.mjs';

// Keep both snapshots in memory. Only frontend assets change between contexts.
const before = snapshot('930d7ae8f80684e974851e7eedb8dc2a33571181');
const after = snapshot('HEAD');
let active;
const fixture = await openFixture(process.cwd(), { readAsset: async file => {
  const key = relative(process.cwd(),file).split(sep).join('/');
  assert.ok(active.has(key), key);
  return active.get(key);
} });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
try {
  const samples = [];
  for (const phase of ['before','after','after','before','after','before','before','after']) {
    active = phase === 'before' ? before : after;
    const context = await browser.newContext({ serviceWorkers:'block', reducedMotion:'reduce' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    await page.goto(fixture.origin+'/',{waitUntil:'domcontentloaded'});
    await page.locator('#guestHomeLauncher').waitFor();
    await page.waitForFunction(() => document.documentElement.dataset.bootState === 'ready');
    const row = await page.evaluate(() => ({
      ready: Math.round(performance.now()),
      dom: Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd),
      js: performance.getEntriesByType('resource').filter(r=>new URL(r.name).pathname.endsWith('.js')).length,
    }));
    assert.deepEqual(errors,[]);
    console.log(phase,row);
    samples.push({phase,...row});
    await context.close();
  }
  await writeFile('docs/task54/paired.json', JSON.stringify({chrome:browser.version(),samples},null,2)+'\n');
} finally {
  await browser.close();
  await fixture.close();
}
