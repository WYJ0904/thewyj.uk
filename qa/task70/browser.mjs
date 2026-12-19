import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { withLocalApp } from '../task40/browser-local.mjs';

await mkdir('.wrangler/task70',{recursive:true});
await withLocalApp(async ({after,password,errors})=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    for (const width of [1440,360]) {
      const page=await browser.newPage({viewport:{width,height:900},hasTouch:width===360,isMobile:width===360,
        locale:'zh-CN',serviceWorkers:'block'});
      page.setDefaultTimeout(15000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
      await page.goto(after+'/login');
      await page.fill('#usernameInput','t40base');
      await page.fill('#secretInput',password);
      await page.click('#loginSubmitBtn');
      await page.locator('#dashboardGreeting').filter({hasText:'t40base'}).waitFor();
      await page.goto(after+'/account');
      const open=async()=>{
        await page.click('#accountTabMembership');
        await page.locator('#aiAllowance').waitFor();
      };
      await open();
      assert.equal(await page.locator('#aiChoice option[value="gpt-5.4-mini"]').isDisabled(),true);
      await page.selectOption('#aiChoice','@cf/meta/llama-3.3-70b-instruct-fp8-fast');
      await page.fill('#aiCap','0');
      await page.uncheck('#aiAuto');
      for(const [lang,help] of [['zh-CN','自动扣费'],['en','Automatic charging'],['ja','自動引き落とし']]){
        if(await page.locator('html').getAttribute('lang')!==lang){
          await page.locator('#sidebarLanguage select').evaluate((select,value)=>{
            select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));
          },lang);
        }
        await page.waitForFunction(value=>document.getElementById('aiBillingHelp').textContent.includes(value),help);
        assert.equal(await page.inputValue('#aiCap'),'0');
        assert.equal(await page.isChecked('#aiAuto'),false);
        assert.equal(await page.inputValue('#aiChoice'),'@cf/meta/llama-3.3-70b-instruct-fp8-fast');
        assert.match(await page.innerText('#aiRemaining'),/0\.10/);
        assert.ok(await page.locator('#aiAllowance').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
        await page.locator('#aiAllowance').screenshot({path:'.wrangler/task70/'+width+'-'+lang+'.png'});
      }
      const saved=page.waitForResponse(r=>r.url().endsWith('/api/ai/settings')&&r.request().method()==='POST');
      await page.click('#aiAllowance button');
      assert.equal((await saved).status(),200);
      await page.waitForFunction(()=>document.getElementById('aiNotice').textContent.length>0);
      await page.reload();
      await open();
      assert.equal(await page.inputValue('#aiCap'),'0');
      assert.equal(await page.isChecked('#aiAuto'),false);
      assert.equal(await page.inputValue('#aiChoice'),'@cf/meta/llama-3.3-70b-instruct-fp8-fast');
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS authenticated Task70 settings, reload, zh/en/ja and draft preservation at 360/1440');
  } finally {await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK70_AI_ENABLED:'true',TASK70_PAID_ENABLED:'true'})});
