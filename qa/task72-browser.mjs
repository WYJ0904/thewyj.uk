import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {withLocalApp} from './task40/browser-local.mjs';

await withLocalApp(async ({after,db,password,errors,env})=>{
  const out='.wrangler/task72';
  await mkdir(out,{recursive:true});
  await db.exec('UPDATE task71_control SET enabled=1');
  await db.exec("INSERT INTO task71_remote VALUES('synthetic','t40base','library',35000000000,'stored',1)");
  env.TASK72_STORAGE='1';
  const browser=await chromium.launch({channel:'msedge'});
  try {
    for (const width of [390,1366]) {
      const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<500,serviceWorkers:'block'});
      page.setDefaultTimeout(15000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(after).origin?r.continue():r.abort());
      await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
      await page.goto(after+'/login');
      await page.fill('#usernameInput','t40base');
      await page.fill('#secretInput',password);
      await page.click('#loginSubmitBtn');
      await page.locator('#dashboardGreeting').filter({hasText:'t40base'}).waitFor();
      await page.goto(after+'/transfer');
      const panel=page.locator('#transferExpansion');
      await panel.waitFor();
      console.log(width,await panel.textContent());
      for (const [lang,word] of [['zh-CN','仅可导出'],['en','Only export'],['ja','エクスポート']]) {
        if (await page.locator('html').getAttribute('lang')!==lang) {
          const done=page.waitForResponse(r=>r.url().endsWith('/api/account/display-language') && r.request().method()==='POST');
          await page.locator('#sidebarLanguage select').evaluate((s,value)=>{
            s.value=value;s.dispatchEvent(new Event('change',{bubbles:true}));
          },lang);
          assert.equal((await done).status(),200);
        }
        await panel.filter({hasText:word}).waitFor();
        assert.equal(await panel.locator('button').count(),0);
        assert.equal(await panel.evaluate(node=>node.scrollWidth<=node.clientWidth+1),true);
        await page.screenshot({path:out+'/'+lang+'-'+width+'.png'});
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS local account → transfer, 3 languages × 2 widths, overage and no unverified checkout');
  } finally {await browser.close();}
},{compareBaseline:false});
