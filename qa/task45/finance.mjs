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
    await page.click('#financeTabLedger');
    const record=page.locator('#financeTransactionList [data-finance-edit]').first();
    await record.waitFor({state:'attached'});
    for(const lang of ['en','zh-CN','ja']){
      await choose(lang);
      assert.deepEqual(await rows(),actual);
      assert.equal(await record.textContent(),({'zh-CN':'编辑',en:'Edit',ja:'編集'})[lang]);
      const when=await page.locator('#financeTransactionList .finance-transaction-time').first().textContent();
      assert.equal(when,new Intl.DateTimeFormat(lang,{timeZone:'Asia/Hong_Kong',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(timestamp));
      assert.equal(new URL(page.url()).pathname,'/finance');
      const amount=await page.textContent('#financeExpenseTotal');
      assert.equal(amount,new Intl.NumberFormat(lang,{style:'currency',currency:'CNY'}).format('1234.56'));
    }
    // Isolate the candidate display from external notification collection. The
    // ledger above is real local D1. These two pending rows are response fixtures.
    const candidate={kind:'candidate',state:'pending',amount_minor:1234,currency:'USD',amount_exponent:2,direction:'expense',
      occurred_at_ms:timestamp,merchant:'Store <b>原文</b>',currency_review_required:true};
    await page.route('**/api/notification/pending-summary',route=>route.fulfill({json:{ok:true,total_count:2,records:[
      {...candidate,id:'fx45',event_id:'review45'},
      {...candidate,id:'hold45',event_id:'preauth45',financial_phase:'AUTHORIZED',currency_review_required:false},
    ]}}));
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForSelector('[data-finance-candidate-edit="fx45"]',{state:'attached'});
    await page.click('#financeTabLedger');
    const section=page.locator('#financeCandidatesSection');
    if(!await section.evaluate(el=>el.open))await section.locator('summary').first().click();
    await page.click('[data-finance-candidate-edit="fx45"]');
    const editor=page.locator('[data-finance-candidate-editor="fx45"]');
    await editor.locator('[name="amount"]').fill('56.78');
    await editor.locator('[name="direction"]').selectOption('refund');
    await editor.locator('[name="merchant"]').fill('店 A <b>text</b>');
    for (const [lang,action] of [['zh-CN','核实币种并确认'],['en','Verify currency and confirm'],['ja','通貨を確認して確定']]){
      await choose(lang);
      assert.equal(await page.innerText('[data-finance-candidate-confirm="fx45"]'),action);
      assert(await editor.isVisible());
      assert.equal(await editor.locator('[name="currency"]').inputValue(),'USD');
      assert.equal(await editor.locator('[name="amount"]').inputValue(),'56.78');
      assert.equal(await editor.locator('[name="direction"]').inputValue(),'refund');
      assert.equal(await editor.locator('[name="merchant"]').inputValue(),'店 A <b>text</b>');
      assert.equal(await page.locator('[data-finance-candidate-confirm="hold45"]').count(),0);
      assert(await page.locator('[data-finance-candidate-save="hold45"]').isDisabled());
      assert.deepEqual(await rows(),actual);
    }
    console.log('PASS pending review retains draft, original currency, preauthorization block and unchanged ledger');
    assert.deepEqual(errors,[]);
    console.log('PASS synthetic ledger: malformed input rejected, open draft retained, grouped amount stored once and unchanged across languages');
  }finally{await browser.close()}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK16_CLOUD_READS_ENABLED:'true',TASK16_CLOUD_WRITES_ENABLED:'true',TASK21_NOTIFICATION_READS_ENABLED:'true'})});
