import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openFixture, session } from './session.mjs';

const f=await openFixture(process.cwd());
let browser;
try {
  browser=await chromium.launch({channel:'chrome'});
  const identity=await session(browser,f,'aeris37a');
  const ctx=await browser.newContext({serviceWorkers:'block', storageState:identity});
  const page=await ctx.newPage();
  const requests=[];
  page.on('request', r=>requests.push(new URL(r.url()).pathname));
  let release;
  const barrier=new Promise(resolve=>{release=resolve});
  await page.route('**/api/features', async route=>{
    // Hold the first decision beyond the splash deadline. No authority until it arrives.
    const original=await route.fetch();
    await barrier;
    await route.fulfill({response:original});
  },{times:1});
  const requested=page.waitForRequest(r=>r.url().endsWith('/api/features'));
  await page.goto(f.origin+'/tools');
  await requested;
  await page.locator('#retryInterfacePolicyBtn').waitFor({timeout:15000});
  assert.equal(await page.locator('html').getAttribute('data-interface-policy'),'pending');
  assert.equal(await page.locator('#toolsPanel').isVisible(),false);
  assert.ok(!requests.includes('/api/tools/access'));
  await page.click('#retryInterfacePolicyBtn');
  await page.waitForFunction(()=>window.WYJTools?.isReady() && window.WYJTools.tools.length===104);
  release();
  await page.waitForLoadState('networkidle');
  assert.equal(await page.locator('html').getAttribute('data-interface-policy'),'enabled');
  assert.equal(requests.filter(x=>x==='/api/features').length,2);
  assert.equal(requests.filter(x=>x==='/api/tools/access').length,1);
  console.log('Verified session, stalled policy, user retry, single toolbox mount and late response passed');
} finally {await browser?.close();await f.close()}
