import {ensureBuiltinCurriculumSeeded} from '../functions/_lib/task49-curriculum-service.mjs';
import {referenceRate} from '../functions/_lib/finance-fx.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { withLocalApp } from './task40/browser-local.mjs';

const secret=crypto.randomUUID();
await mkdir('.wrangler/task76',{recursive:true});
await withLocalApp(async ({after,errors,db})=>{
  await ensureBuiltinCurriculumSeeded(db);
  const day=new Date().toISOString().slice(0,10);
  await referenceRate(db,'USD','CNY',day,{fetcher:async()=>Response.json({date:day,base:'USD',quote:'CNY',rate:7})});
  const browser=await chromium.launch({channel:'msedge'});
  try {
    for (const width of [390,1366]) {
      const page=await browser.newPage({viewport:{width,height:900},hasTouch:width===390,isMobile:width===390,
        locale:'zh-CN',serviceWorkers:'block',extraHTTPHeaders:{'CF-Connecting-IP':'192.0.2.17'}});
      page.setDefaultTimeout(15000);
      page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
      page.on('response',r=>{if(r.url().includes('/api/')&&r.status()>=400)console.log(new URL(r.url()).pathname,r.status())});
      await page.route('**/*',route=>new URL(route.request().url()).origin===after?route.continue():route.abort());
      await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
      await page.goto(after+'/');
      await page.click('#publicTrialBtn');
      await page.locator('#trial76').waitFor();
      await page.locator('#trial76Budget').filter({hasText:/10.*¥/}).waitFor();
      const samples=page.locator('#trial76Lessons');
      const summary=samples.locator('summary');
      await summary.waitFor();
      assert.equal(await page.locator('[data-msg="trial.privacy"]').isVisible(),false);
      assert.ok(await samples.evaluate(el=>el.nextElementSibling.classList.contains('trial-tool-tabs')));
      await summary.focus();
      await page.keyboard.press('Enter');
      await samples.locator('input[type=radio][value=a]').check();
      await samples.locator('form').first().locator('[type=submit]').click();
      await summary.filter({hasText:'1/2'}).waitFor();
      await samples.locator('input:not([type=radio])').fill('あいす');
      await samples.locator('form').last().locator('[type=submit]').click();
      await summary.filter({hasText:'2/2'}).waitFor();
      assert.equal(await samples.locator('[data-label=right]').count(),2);
      await page.screenshot({path:'.wrangler/task76/'+width+'-lesson.png'});
      for(const [locale,prefix,label] of [['zh','','加密聊天'],['en','/en','Encrypted chat'],['ja','/ja','暗号化チャット']]){
        await page.goto(after+prefix+'/trial');
        await page.locator('#trial76 [data-label=chat]').filter({hasText:label}).waitFor();
        await summary.filter({hasText:'2/2'}).waitFor();
        assert.equal(await samples.locator('h3').textContent(),{zh:'免费体验课',en:'Free sample lessons',ja:'無料の体験レッスン'}[locale]);
        await summary.click();
        assert.equal(await samples.locator('[data-label=right]').count(),2);
        assert.ok(await samples.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
        await summary.click();
        await page.locator('#trial76').scrollIntoViewIfNeeded();
        assert.ok(await page.locator('#trial76').evaluate(el=>el.scrollWidth<=el.clientWidth+2));
        await page.screenshot({path:'.wrangler/task76/'+width+'-'+locale+'.png'});
      }
      await page.fill('#trial76Ask textarea','How to say hello?');
      await page.click('#trial76 [data-label=ask]');
      await page.locator('#trial76 [aria-live]').filter({hasText:'Hello QA'}).waitFor();
      await page.click('#trial76 [data-label=chat]');
      await page.locator('#trial76Room #createTempBtn').waitFor();
      assert.equal(await page.inputValue('#trial76Room #tempMinutes'),'30');
      await page.fill('#roomTitle','Temporary QA');
      await page.fill('#roomAuthor','Guest QA');
      await page.click('#trial76Room #createTempBtn');
      await page.locator('#roomChat[open]').waitFor({timeout:35000});
      await page.goto(after+'/trial');
      await page.click('#trial76 [data-label=transfer]');
      await page.click('#transferConfigDisclosure summary');
      await page.locator('#transferGuestExpiryHint').filter({hasText:'100 MB'}).waitFor();
      assert.equal(await page.inputValue('#transferExpiry'),'30');
      await page.setInputFiles('#transferFileInput',{name:'guest.txt',mimeType:'text/plain',buffer:Buffer.from('hello')});
      await page.click("#transferCompleteBtn",{timeout:30000});
      await page.waitForFunction(()=>document.querySelector('#transferShareLink').value.includes('#share='));
      const shareLink=await page.inputValue('#transferShareLink');
      assert.equal(new URL(shareLink).origin,after);
      await page.goto(shareLink);
      await page.locator('#transferShareFiles').filter({hasText:'guest.txt'}).waitFor();
      await page.goto(after+'/trial');
      page.once('dialog',d=>d.accept());
      const before=await db.prepare("SELECT count(*) n FROM task76_sessions WHERE owner IS NULL").first('n');
      const cleared=page.waitForResponse(r=>r.url().endsWith('/api/trial76/clear'));
      await page.click('#trial76 [data-label=clear]');
      assert.equal((await cleared).status(),200);
      assert.equal(await db.prepare("SELECT count(*) n FROM task76_sessions WHERE owner IS NULL").first('n'),before-1);
      await page.waitForURL(after+'/');
      await page.close();
      console.log('PASS guest entry, languages, encrypted room and transfer',width);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK76_GUEST:'1',TASK76_SECRET:secret,TASK70_AI_ENABLED:'true',AI:{run:async model=>{assert.match(model,/granite/);return {response:'Hello QA',usage:{prompt_tokens:10,completion_tokens:2}}}}})});
