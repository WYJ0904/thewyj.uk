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

const target='http://127.0.0.1:8031';
const original=globalThis.fetch;
let reason='OPENAI_BUDGET_PERIOD_UNAVAILABLE';
let unexpected=0;
try {
  globalThis.fetch=async(url,init)=>{
    if(url===target+'/api/internal/aeris-ai/v1' && JSON.parse(init.body).action==='catalog')
      return Response.json({ok:false,error:reason});
    if(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(String(url?.url||url))) {
      unexpected++;
      throw Error('No external transport');
    }
    return original(url,init);
  };
  await withLocalApp(async ({db,after,password,errors})=>{
    await db.prepare(`INSERT INTO task13_user_memberships(id,user_id,plan_code,starts_at,is_lifetime,created_at,updated_at)
      VALUES('gpt-grant','t40base','all_access_lifetime',?1,1,?1,?1)`).bind(new Date().toISOString()).run();
    const browser=await chromium.launch({channel:'msedge'});
    try {
      for(const width of [360,1440]) {
        const page=await browser.newPage({viewport:{width,height:900},hasTouch:width===360,isMobile:width===360,
          locale:'zh-CN',serviceWorkers:'block'});
        page.setDefaultTimeout(9000);
        page.on('pageerror',e=>errors.push(e.message));
        await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
        await page.goto(after+'/login');
        await page.fill('#usernameInput','t40base');
        await page.fill('#secretInput',password);
        await page.click('#loginSubmitBtn');
        await page.locator('#dashboardGreeting').filter({hasText:'t40base'}).waitFor();
        for(const [code,phrases] of [
          ['OPENAI_BUDGET_PERIOD_UNAVAILABLE',['本期 GPT 赠额已用完','used up','使い切りました']],
          ['OPENAI_BUDGET_UNVERIFIED',['本期 GPT 赠额尚未到账','not arrived','付与または確認']],
        ]) {
          reason=code;
          await page.goto(after+'/account');
          await page.click('#accountTabMembership');
          await page.locator('#aiAllowance').waitFor();
          assert.equal(await page.locator('#aiChoice option[value="gpt-5.4-mini"]').isDisabled(),false);
          await page.selectOption('#aiChoice','gpt-5.4-mini');
          for(const [i,lang] of ['zh-CN','en','ja'].entries()) {
            if(await page.locator('html').getAttribute('lang')!==lang)
              await page.locator('#sidebarLanguage select').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));},lang);
            await page.locator('#aiModelNotice').filter({hasText:phrases[i]}).waitFor();
            assert.equal(await page.inputValue('#aiChoice'),'gpt-5.4-mini');
            const translated=await page.evaluate(async code=>{
              const { responseMessage }=await import('/js/core/api.js');
              return ['gpt_failed',code.endsWith('UNVERIFIED')?'gpt_pending':'gpt_exhausted']
                .map(code=>responseMessage({code,error:'fallback'},'/api/knowledge/qa/ask'));
            },code);
            assert.equal(translated[1],await page.innerText('#aiModelNotice'));
            assert.ok(translated[0].includes(['GPT 调用失败','GPT request failed','呼び出しに失敗'][i]));
            assert.ok(await page.locator('#aiAllowance').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
            await page.locator('#aiAllowance').screenshot({path:'.wrangler/task70/'+code+'-'+width+'-'+lang+'.png'});
          }
        }
        await page.close();
      }
      assert.deepEqual(errors,[]);
      assert.equal(unexpected,0);
      console.log('PASS GPT grant states, zh/en/ja at 360/1440');
    } finally {await browser.close();}
  },{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK70_AI_ENABLED:'true',TASK70_PAID_ENABLED:'true',
    DS_SHARED_WALLET_ENABLED:'true',DS_SHARED_WALLET_SECRET:'a'.repeat(43),AERIS_DS_SSO_ENABLED:'true',
    AERIS_DS_SSO_ISSUER:'http://127.0.0.1:8030',AERIS_DS_SSO_ORIGIN:target,AERIS_DS_SSO_CLIENT_ID:'fixture'})});
} finally {globalThis.fetch=original;}
