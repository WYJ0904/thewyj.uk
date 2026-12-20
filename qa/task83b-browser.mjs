import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { withLocalApp } from './task40/browser-local.mjs';
import { scan } from '../functions/_lib/task83b.mjs';

const out='.wrangler/task83b';
await mkdir(out,{recursive:true});
const csv='微信支付账单\r\n交易时间,交易对方,收/支,金额(元),当前状态,交易单号\r\n2026-12-17 08:30:24,"Demo, ""A""",支出,¥12.34,支付成功,0000123456789012345678\t\r\n';
const fixture={time:'2026-12-16T11:20:00',amount:'65.40',currency:'USD',currencyEvidence:'$',merchant:'Example',direction:'expense'};
let enabled=false;
await withLocalApp(async ({after,password,db,errors})=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const p=await browser.newPage({viewport:{width:390,height:860},hasTouch:true,isMobile:true,locale:'zh-CN',serviceWorkers:'block'});
    p.setDefaultTimeout(40000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(!r.ok() && r.url().includes('/api/finance/'))console.log(r.status(),new URL(r.url()).pathname);});
    await p.addLocatorHandler(p.locator('#siteMessageCloseBtn'),()=>p.click('#siteMessageCloseBtn'));
    await p.addLocatorHandler(p.locator('#dismissVersionNoticeBtn'),()=>p.click('#dismissVersionNoticeBtn'));
    await p.goto(after+'/login');
    await p.fill('#usernameInput','t40learner');await p.fill('#secretInput',password);
    await p.click('#loginSubmitBtn');
    await p.locator('#dashboardGreeting').filter({hasText:'t40learner'}).waitFor();
    const synced=()=>p.waitForFunction(()=>document.querySelector('#financeSyncStatus')?.textContent==='已同步');
    await p.goto(after+'/finance');await synced();
    assert.equal(await p.locator('#financeImportBills').count(),0);
    enabled=true;
    await p.reload();
    const open=()=>p.click('#financeImportBills');
    const d=p.locator('#billImport'),b=k=>p.locator('[data-b="'+k+'"]');
    const upload=()=>b('csv').setInputFiles({name:'demo.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
    const query=()=>db.prepare("SELECT currency,amount_minor,direction FROM task16_finance_transactions WHERE user_id='t40learner' ORDER BY currency").all().then(r=>r.results);
    await open();await upload();await b('review').click();
    assert.equal(await b('save').isVisible(),false);
    await b('currency').selectOption('CNY');await b('review').click();await b('save').waitFor();
    assert.deepEqual(await query(),[]);
    assert.ok(await d.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await d.screenshot({path:out+'/csv.png'});
    await b('none').click();
    assert.equal(await b('save').isVisible(),false);
    await d.locator('summary').click();
    await d.locator('details input').nth(1).fill('11.29');
    await b('review').click();
    await b('all').waitFor();
    assert.equal(await b('save').isVisible(),false);
    await b('all').click();
    assert.match(await b('status').textContent(),/CNY 支出 11.29/);
    await d.locator('summary').click();
    await d.screenshot({path:out+'/edited.png'});
    await b('close').click();assert.deepEqual(await query(),[]);
    await open();
    const broken=csv.split('\r\n')[2].replace('12.34','12.345').replace('5678','9191');
    await b('csv').setInputFiles({name:'mixed.csv',mimeType:'text/csv',buffer:Buffer.from(csv+broken+'\r\n2026-12-17 08:30,Demo,支出,1,支付成功')});
    await b('currency').selectOption('CNY');await b('review').click();
    const repair=d.locator('[aria-invalid=true]');
    await repair.waitFor();
    await d.locator('summary').filter({hasText:'已跳过 1'}).click();
    assert.match(await d.innerText(),/缺少订单号，请核对原文件 · 账单记录 3/);
    assert.deepEqual(await query(),[]);
    async function confirm(){
      const result=p.waitForResponse(r=>r.url().endsWith('/api/finance/sync')&&r.request().method()==='POST');
      await b('save').click();
      const response=await result;
      assert.equal(response.status(),200);await synced();
    }
    await confirm();
    assert.deepEqual(await query(),[{currency:'CNY',amount_minor:1234,direction:'expense'}]);
    await repair.waitFor();
    assert.equal(await b('save').isVisible(),false);
    await repair.fill('8.64');
    await b('review').click();
    await d.locator('input[type=checkbox]').waitFor();
    assert.equal(await b('save').isVisible(),false);
    assert.equal((await query()).length,1);
    await d.locator('input[type=checkbox]').check();
    await confirm();
    assert.deepEqual((await query()).map(r=>r.amount_minor).sort((a,b)=>a-b),[864,1234]);
    await p.reload();await open();await upload();await b('currency').selectOption('USD');await b('review').click();
    await p.waitForFunction(()=>document.querySelector('[data-b=status]').textContent.includes('确定重复，已排除 1'));
    assert.equal(await b('save').isVisible(),false);
    await b('close').click();
    console.log('CSV passed');
    await p.route('**/api/finance/bootstrap',async route=>{
      const r=await route.fetch();
      await route.fulfill({response:r,json:{...await r.json(),bill_import:{vision:true}}});
    });
    let calls=0;
    await p.route('**/api/finance/ai/config',r=>r.fulfill({json:{ok:true,available:true,consent:{enabled:1,revision:1}}}));
    await p.route('**/api/finance/ai/receipt',async r=>{
      calls++;
      const payload=r.request().postDataJSON();
      const result=await scan({request:{headers:new Headers(r.request().headers())}}, {id:'t40learner'},payload,{
        ready:()=>true,config:async()=>({available:true,consent:{enabled:1,revision:1}}),
        run:async(ctx,acct,business,model,input,options)=>{
          assert.equal(business,'finance');assert.ok(input.image.length>10);await options.authorize();
          return {raw:{response:JSON.stringify(fixture)}};
        },
      });
      await r.fulfill({json:{ok:true,...result}});
    });
    await p.setViewportSize({width:1280,height:900});await p.reload();await open();
    const buf=await p.screenshot();
    await b('image').setInputFiles({name:'demo.png',mimeType:'image/png',buffer:buf});
    await b('ai').waitFor();assert.equal(calls,0);await b('ai').click();
    await b('amount').waitFor();assert.equal(calls,1);
    assert.equal(await b('currency').inputValue(),'');
    assert.equal(await b('direction').inputValue(),'expense');
    assert.equal(await b('direction').isVisible(),true);
    assert.match(await b('time').inputValue(),/^2026-12-16T11:20/);
    await b('time').fill('2026-12-16T12:45:00');
    await b('currency').selectOption('JPY');await b('review').click();
    assert.equal(await b('save').isVisible(),false);
    await b('amount').fill('65');await b('review').click();await b('save').waitFor();
    assert.equal((await query()).length,2);
    await d.screenshot({path:out+'/receipt.png'});await confirm();
    assert.deepEqual((await query()).sort((a,b)=>a.amount_minor-b.amount_minor),[{currency:'JPY',amount_minor:65,direction:'expense'},{currency:'CNY',amount_minor:864,direction:'expense'},{currency:'CNY',amount_minor:1234,direction:'expense'}]);
    for(const lang of ['en','ja']){
      const change=p.waitForResponse(r=>r.url().endsWith('/api/account/display-language')&&r.request().method()==='POST');
      await p.locator('#sidebarLanguage select').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));},lang);
      assert.equal((await change).status(),200);
      await p.waitForFunction(v=>document.documentElement.lang===v,lang);
      await p.reload();await open();await upload();await b('review').waitFor();
      assert.equal(await b('review').textContent(),lang==='en'?'Review entries':'明細を確認');
      await d.screenshot({path:out+'/'+lang+'.png'});await b('close').click();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS synthetic vision and local D1');
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK16_CLOUD_READS_ENABLED:'true',TASK16_CLOUD_WRITES_ENABLED:'true',TASK83B_IMPORT:enabled?'1':'0'})});
