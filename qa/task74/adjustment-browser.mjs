import {withLocalApp} from '../task40/browser-local.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
await withLocalApp(async({after,password,errors})=>{
 const browser=await chromium.launch({channel:'msedge'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'en',colorScheme:'dark',serviceWorkers:'block'});
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
  let sent=0,operation;
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.origin!==after)return r.abort();
    const path=url.pathname;
    if(path.endsWith('/wallet/adjustments/pending'))return r.fulfill({json:{ok:true,pending:[]}});
    if(path.endsWith('/wallet/users'))return r.fulfill({json:{ok:true,users:[{id:'t40base',username:'t40base'}],total:1}});
    if(path.endsWith('/wallet/status'))return r.fulfill({json:{ok:true,targetUserId:'t40base',dsStatus:'available',walletInitialized:true,walletEligible:true}});
    if(path.endsWith('/adjustments/preview'))return r.fulfill({json:{ok:true,confirmationToken:'fixture',preview:{...r.request().postDataJSON(),eligible:true,balanceBefore:{paidMicros:40000},projectedAfter:{paidMicros:50000},activeHolds:[],giftLots:[]}}});
    if(path.endsWith('/wallet/adjustments')&&r.request().method()==='POST'){
      const data=r.request().postDataJSON();
      assert.ok(data.grant&&data.confirm&&data.operationId&&data.confirmationToken==='fixture');
      assert.equal(data.amountMicros,10000);assert.equal(data.targetUserId,'t40base');
      operation=data.operationId;sent++;return r.abort('connectionreset');
    }
    return r.continue();
  });
  await page.goto(after+'/login');
  await page.fill('#usernameInput','t40owner');await page.fill('#secretInput',password);
  await page.click('#loginSubmitBtn');await page.locator('#dashboardGreeting').filter({hasText:'t40owner'}).waitFor();
  await page.goto(after+'/admin');
  const root=page.locator('#adminControlCenter');
  await page.click('#adminOverviewTab');
  await root.locator('.ctl-headline').waitFor();
  await page.click('#adminRechargeTab');
  await root.locator('[data-section=adjustments]').click();
  await root.locator('[name=q]').fill('t40base');
  await root.locator('form').filter({has:page.locator('[name=q]')}).locator('button').click();
  await root.getByRole('button',{name:/t40base/}).click();
  const f=root.locator('form[data-draft=adjustment]');
  await f.locator('[name=amountYuan]').fill('0.010000');
  await f.locator('[name=reason]').fill('Synthetic issue');
  for(const lang of ['zh-CN','ja','en']){
    if(await page.locator('html').getAttribute('lang')!==lang){
      const wait=page.waitForResponse(r=>r.url().endsWith('/api/account/display-language')&&r.request().method()==='POST');
      await page.locator('#sidebarLanguage select').evaluate((s,v)=>{s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));},lang);
      assert.equal((await wait).status(),200);
    }
    await page.waitForFunction(()=>document.querySelector('#adminControlCenter [name=reason]')?.value==='Synthetic issue');
    assert.equal(await f.locator('[name=amountYuan]').inputValue(),'0.010000');
    assert(await root.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    console.log('draft and width',lang);
  }
  await f.locator('button[type=submit]').click();
  const modal=root.locator('dialog');
  await modal.waitFor();
  assert(await modal.locator('button').last().isDisabled());
  await modal.locator('button').first().click();
  assert.equal(sent,0);
  await f.locator('button[type=submit]').click();
  await modal.locator('input[type=checkbox]').check();await modal.locator('button').last().click();
  await page.fill('#task27Prompt input[name=password]',password);await page.click('#task27Prompt button[type=submit]');
  await root.locator('.ctl-body .ctl-chip').filter({hasText:'Reconciliation required'}).waitFor();
  assert.equal(sent,1);assert.ok((await root.innerText()).includes(operation));
  assert.equal(await root.locator('[name=amountYuan]').count(),0);
  await root.locator('.ctl-body > button').filter({hasText:'Reconcile'}).click();
  await root.locator('[data-section=reconciliation][aria-current=true]').waitFor();
  assert.equal(sent,1);
  assert.deepEqual(errors,[]);
  console.log('PASS synthetic interrupted adjustment, explicit confirmation, Task27 grant, same ID locked');
 }finally{await browser.close();}
},{compareBaseline:false});
