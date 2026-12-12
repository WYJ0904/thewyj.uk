import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';

await withLocalApp(async ({after,password,db,errors})=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    const page=await browser.newPage({locale:'zh-CN',serviceWorkers:'block',timezoneId:'Asia/Hong_Kong'});
    page.setDefaultTimeout(25000);
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',r=>{if(r.status()>=400&&r.url().includes('/api/finance/'))console.log(new URL(r.url()).pathname,r.status())});
    await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
    await page.goto(after+'/login');
    await page.fill('#usernameInput','t40owner');
    await page.fill('#secretInput',password);
    await page.click('#loginSubmitBtn');
    await page.locator('#dashboardGreeting').filter({hasText:'t40owner'}).waitFor();
    await page.goto(after+'/finance');
    await page.waitForSelector('#financeAddTransactionBtn');
    const rows=async()=> (await db.prepare('SELECT user_id, currency, amount_minor, occurred_at_ms, revision, note FROM task16_finance_transactions').all()).results;
    const choose=async lang=>{
      const saved=page.waitForResponse(r=>r.url().endsWith('/api/account/display-language')&&r.request().method()==='POST');
      await page.selectOption('#sidebarLanguage select',lang);
      assert.equal((await saved).status(),200);
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
    };
    await page.click('#financeAddTransactionBtn');
    const input=page.locator('#financeTransactionAmount');
    const send=()=>page.locator('#financeTransactionForm [type=submit]').click();
    await input.fill('1,00.50');
    await send();
    assert.ok(await input.evaluate(el=>!el.validity.valid));
    assert.equal((await rows()).length,0);
    await input.fill('1,234.56');
    await page.fill('#financeTransactionNote','fixture 日本語 <b>test</b>');
    const draft=()=>page.evaluate(()=>Array.from(document.querySelector('#financeTransactionForm').elements).map(el=>el.value));
    const frozen=await draft();
    const timestamp=await page.evaluate(()=>new Date(document.querySelector('#financeTransactionTime').value).getTime());
    // Exercise an in-place language change without closing the modal to reach the sidebar.
    await page.locator('#sidebarLanguage select').evaluate(control=>{
      control.value='ja';
      control.dispatchEvent(new Event('change',{bubbles:true}));
    });
    await page.waitForFunction(()=>document.documentElement.lang==='ja');
    assert.deepEqual(await draft(),frozen);
    assert.equal((await rows()).length,0);
    await send();
    await page.locator('#financeTransactionModal').waitFor({state:'hidden'});
    for(let i=0;i<80&&!(await rows()).length;i++)await page.waitForTimeout(250);
    const actual=await rows();
    assert.equal(actual.length,1);
    const entry=actual[0];
    assert.equal(entry.user_id,'t40owner');
    assert.equal(entry.currency,'CNY');
    assert.equal(entry.amount_minor,123456);
    assert.equal(entry.occurred_at_ms,timestamp);
    assert.equal(entry.note,'fixture 日本語 <b>test</b>');
    for(const lang of ['en','zh-CN','ja']){
      await choose(lang);
      assert.deepEqual(await rows(),actual);
      assert.equal(new URL(page.url()).pathname,'/finance');
      const amount=await page.textContent('#financeExpenseTotal');
      assert.equal(amount,new Intl.NumberFormat(lang,{style:'currency',currency:'CNY'}).format('1234.56'));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS synthetic ledger: malformed input rejected, open draft retained, grouped amount stored once and unchanged across languages');
  }finally{await browser.close()}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK16_CLOUD_READS_ENABLED:'true',TASK16_CLOUD_WRITES_ENABLED:'true',TASK21_NOTIFICATION_READS_ENABLED:'true'})});
