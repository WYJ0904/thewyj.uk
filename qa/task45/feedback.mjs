import { chromium } from 'playwright';
import { withLocalApp } from '../task40/browser-local.mjs';
import assert from 'node:assert/strict';
await withLocalApp(async({after,password,errors})=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:960},locale:'zh-CN',serviceWorkers:'block'});
    page.setDefaultTimeout(15000);
    page.on('pageerror',error=>errors.push(error.message));
    await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
    await page.goto(after+'/login');
    await page.fill('#usernameInput','t40learner');
    await page.fill('#secretInput',password);
    await page.click('#loginSubmitBtn');
    await page.locator('#dashboardGreeting').filter({hasText:'t40learner'}).waitFor();
    await page.selectOption('#sidebarLanguage select','en');
    await page.click('#accountMenu summary');
    await page.click('#feedbackBtn');
    const trigger=page.locator('.ds-select-host:has(#feedbackType) .ds-select-trigger');
    await trigger.click();
    await page.getByRole('option',{name:'Bug report',exact:true}).click();
    const title='合成测试 <b>Title</b>',body='Example draft 原文を保持 <b>文字</b>';
    await page.fill('#feedbackTitleInput',title);
    await page.fill('#feedbackContent',body);
    const changes=[];
    page.on('request',r=>{if(r.method()==='POST' && new URL(r.url()).pathname==='/api/feedback')changes.push(r.postDataJSON().type)});
    for(const [language,label] of [['zh-CN','Bug 报告'],['en','Bug report'],['ja','不具合報告']]){
      const saved=page.waitForResponse(r=>r.url()===after+'/api/account/display-language'&&r.request().method()==='POST');
      await page.evaluate(lang=>{
        const control=document.querySelector('#sidebarLanguage select');
        control.value=lang;
        control.dispatchEvent(new Event('change'));
      },language);
      assert.equal((await saved).status(),200);
      assert((await trigger.innerText()).includes(label));
      assert.equal(await page.inputValue('#feedbackType'),'bug');
      assert.equal(await page.inputValue('#feedbackTitleInput'),title);
      assert.equal(await page.inputValue('#feedbackContent'),body);
      assert.deepEqual(changes,[]);
      await page.screenshot({path:'.wrangler/task45/feedback-'+language+'.png'});
    }
    await page.click('#submitFeedbackBtn');
    const card=page.locator('#myFeedbackList article').first();
    await card.waitFor();
    assert.deepEqual(changes,['bug']);
    assert.equal(await card.locator('b').count(),0);
    assert((await card.textContent()).includes(body));
    assert((await card.textContent()).includes('不具合報告'));
    assert.deepEqual(errors,[]);
    console.log('PASS feedback selector relabeling, draft, stable type, single submission and literal receipt');
  } finally {await browser.close()}
},{compareBaseline:false});
