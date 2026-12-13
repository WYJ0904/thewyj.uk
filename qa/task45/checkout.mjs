import { chromium } from 'playwright';
import { withLocalApp } from '../task40/browser-local.mjs';
import assert from 'node:assert/strict';

await withLocalApp(async({after,password,errors})=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    const p=await browser.newPage({locale:'zh-CN',serviceWorkers:'block',viewport:{width:1440,height:960}});
    p.setDefaultTimeout(18000);
    p.on('pageerror',error=>{errors.push(error.message);console.error(error.message)});
    const writes=[];
    p.on('request',r=>{if(r.method()!=='GET'&&r.url().startsWith(after+'/api/recharge/'))writes.push(new URL(r.url()).pathname)});
    await p.addLocatorHandler(p.locator('#siteMessageCloseBtn'),()=>p.click('#siteMessageCloseBtn'));
    await p.goto(after+'/login');
    await p.fill('#usernameInput','t40base');
    await p.fill('#secretInput',password);
    await p.click('#loginSubmitBtn');
    await p.locator('#dashboardGreeting').filter({hasText:'t40base'}).waitFor();
    await p.goto(after+'/recharge');
    await p.click('#membershipModal [data-card-variant="notification_archive_access"]:enabled');
    await p.click('[data-plan="notification_archive_access"] [data-plan-buy]');
    const method=p.locator('#paymentMethodList input[value=alipay]');
    await method.locator('..').click();
    const terms=p.locator('#paymentAgreementCheckbox');
    const summary=p.locator('#purchaseSummary');
    await summary.waitFor();
    const price=await summary.locator('strong').last().textContent();
    assert.match(price,/CNY/);
    assert(!await terms.isChecked());
    const cases=[['en','Alipay',false],['ja','Alipay',true],['zh-CN','支付宝',true]];
    for(const [lang,expected,agreed] of cases){
      if(agreed&&!await terms.isChecked())await terms.check();
      const saved=p.waitForResponse(r=>r.url()===after+'/api/account/display-language'&&r.request().method()==='POST');
      await p.selectOption('#sidebarLanguage select',lang);
      assert.equal((await saved).status(),200);
      assert(await method.isChecked());
      assert.equal(await terms.isChecked(),agreed);
      assert.equal(await p.isDisabled('#submitRechargeBtn'),!agreed);
      assert.equal(await summary.locator('strong').last().textContent(),price);
      assert((await summary.textContent()).includes(expected));
      assert.equal(new URL(p.url()).pathname,'/recharge');
      const visible=await p.innerText('#membershipModal');
      if(lang==='en') assert.doesNotMatch(visible,/\p{Script=Han}/u);
      assert.equal(await p.innerText('#membershipTabOrders'),({'zh-CN':'订单管理',en:'Orders',ja:'注文の管理'})[lang]);
      assert.equal(await p.innerText('#membershipSelectedPlanCard h2'),({'zh-CN':'通知保存',en:'Notification archive',ja:'通知の保存'})[lang]);
      await p.screenshot({path:'.wrangler/task45/checkout-'+lang+'.png'});
    }
    assert.deepEqual(writes,[]);
    assert.deepEqual(errors,[]);
    console.log('PASS synthetic checkout retained method, original displayed price and consent. No order submitted.');
  }finally{await browser.close()}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK13_CLOUD_READS_ENABLED:'true',TASK13_CLOUD_WRITES_ENABLED:'true'})});
