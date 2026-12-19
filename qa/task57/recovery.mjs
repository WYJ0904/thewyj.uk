import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { openFixture, session } from './session.mjs';

const base = process.argv[2]==='before';
const dir = '.wrangler/task57/'+(base?'before':'after');
await mkdir(dir,{recursive:true});
const fixture=await openFixture(process.cwd());
let browser;
const evidence=[];
try {
  browser=await chromium.launch({channel:'chrome'});
  const state=await session(browser,fixture,'aeris37a');
  const context=await browser.newContext({storageState:state,serviceWorkers:'block',
    viewport:{width:1280,height:840},recordVideo:{dir,size:{width:1024,height:672}}});
  const page=await context.newPage();
  page.setDefaultTimeout(15000);
  const urls=[];
  page.on('request', r=>urls.push(new URL(r.url()).pathname));
  const capture=async step=>{
    const data=await page.evaluate(()=>({
      route:location.pathname, boot:document.documentElement.dataset.bootState??null,
      mount:document.documentElement.dataset.workspaceMount??null,
      policy:document.documentElement.dataset.interfacePolicy,
      session:document.documentElement.dataset.sessionVerification??null,
      tools:window.WYJTools?.tools?.length??0, retry:!!document.querySelector('#entryRetry')?.getClientRects().length
    }));
    console.log(step,data);
    evidence.push({step,...data});
    return data;
  };
  const visit=async path=>page.goto(fixture.origin+path);
  await visit('/transfer');
  await page.locator('#transferPage').waitFor();
  await page.waitForFunction(()=>document.documentElement.dataset.bootState==='ready');
  // The original Hosted log had no boot or mount keys. Distinguish this from an API stall.
  await page.route('**/js/core/messages.js*',r=>r.fulfill({status:503,body:'unavailable'}));
  await visit('/tools');
  if(base) await page.waitForTimeout(15000);
  else await page.locator('#entryRetry').waitFor();
  const stalled=await capture('dictionary-503');
  assert.equal(stalled.tools,0);
  assert.equal(stalled.retry,!base);
  assert.equal(stalled.policy,'pending');
  if(!base) {
    await page.waitForTimeout(1100);
    urls.length=0;
    await page.unroute('**/js/core/messages.js*');
    await page.click('#entryRetry');
    await page.waitForFunction(()=>window.WYJTools?.tools?.length===104 && window.WYJTools.isReady());
    await page.locator('#toolCatalog').waitFor();
    await page.waitForLoadState('networkidle');
    assert.equal((await capture('recovered')).policy,'enabled');
    for(const name of ['policies','health','features','account/display-language','tools/access','tools/preferences']){
      assert.equal(urls.filter(url=>url==='/api/'+name).length,1,name);
    }
    await page.waitForTimeout(800);
    await page.keyboard.press('Control+k');
    await page.locator('#commandPaletteModal').waitFor();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    await page.route('**/assets/knowledge.css*',r=>r.fulfill({status:503}),{times:1});
    await visit('/knowledge');
    await page.locator('#routeAssetRetry').waitFor();
    await capture('style-503');
    await page.waitForTimeout(900);
    await page.click('#routeAssetRetry');
    await page.locator('#knowledgePage').waitFor();
    await page.waitForResponse(r=>r.url().endsWith('/api/knowledge/overview') && r.ok());
    await capture('style-retry');
    await page.waitForTimeout(900);
  }
  const video=page.video();
  await context.close();
  await video.saveAs(dir+'/recovery.webm');
  await writeFile(dir+'/recovery.json',JSON.stringify(evidence,null,2));
}finally{await browser?.close();await fixture.close()}
