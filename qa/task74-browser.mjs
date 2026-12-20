import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { withLocalApp } from './task40/browser-local.mjs';

await mkdir('.wrangler/task74',{recursive:true});
await withLocalApp(async ({db,env,after,password,errors})=>{
  const time=new Date().toISOString();
  await db.prepare("INSERT INTO task18_admin_roles VALUES('t40base','admin','t40owner','t40owner',?1,?1)").bind(time).run();
  const day=86400000;
  const end=Math.floor((Date.now()+28800000)/day)*day-28800000;
  for (const [i,n] of [1,2,3,1,2,3,4].entries()){
    for(const id of ["t40base","t40learner","t40owner","t40other"].slice(0,n)){
      await db.prepare("INSERT INTO task70_ai(id,subject,business,model,created,cache_hit,waived,allowance,state) VALUES(?,?,'learning','fixture',?,0,?,0,'complete')")
        .bind(id+i,id,end-(7-i)*day,Number(["t40base","t40owner"].includes(id))).run();
    }
  }
  // Day zero is registration in UTC+8. Both return dates land yesterday.
  for(const [user,age] of [['t40base',8],['t40other',31]]) {
    await db.prepare("UPDATE task12_users SET registered_at=? WHERE id=?")
      .bind(new Date(end-age*day).toISOString(),user).run();
  }
  const yesterday=new Date(end-day).toISOString();
  await db.prepare("INSERT INTO task67_operations(id,user_id,request_key,kind,plan,language,amount,renew,state,lease,created,updated) VALUES('test-renewal','t40owner','renew:key','renewal','all_access_monthly','',30000000,1,'pending','',?1,?1)")
    .bind(yesterday).run();
  await db.exec("INSERT INTO task69_policy(subject,product) VALUES('t40owner','aeris')");
  await db.prepare("INSERT INTO task69_usage(operation_id,subject,product,order_id,request_json,quote_json,state,maximum,result_json,expires_at,updated_at) VALUES('t40owner6','t40owner','aeris','order','{}',?1,'settled',0,?2,?3,?3)")
    .bind(JSON.stringify({resource:'ai'}),JSON.stringify({costKind:'actual',costMicros:0}),end-day).run();
  const ds=process.env.TASK74_DS;
  const browser=await chromium.launch({channel:'msedge'});
  let detach;
  try {
    if(ds){
      const paired=await import(pathToFileURL(join(ds,'scripts/db/task74-browser-fixture.mjs')));
      detach=await paired.attachSummary(env);
    }
    for (const [width,user] of [[1366,'t40base'],[390,'t40owner']]) {
      const page=await browser.newPage({viewport:{width,height:920},hasTouch:width===390,isMobile:width===390,
        locale:'zh-CN',serviceWorkers:'block'});
      page.setDefaultTimeout(15000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
      await page.goto(after+'/login');
      await page.fill('#usernameInput',user);
      await page.fill('#secretInput',password);
      await page.click('#loginSubmitBtn');
      await page.locator('#dashboardGreeting').filter({hasText:user}).waitFor();
      if (width===1366) {
        await page.click('#accountMenu summary');
        await page.click('#adminBtn');
      } else await page.goto(after+'/admin');
      await page.click('#adminOverviewTab');
      await page.locator('#operationsDashboard > summary').waitFor();
      const pending=page.waitForResponse(r=>r.url().includes('/api/admin/operations?days=30'));
      await page.click('#operationsDashboard > summary');
      const response=await pending;
      assert.equal(response.status(),200);
      assert.match(response.headers()['cache-control'],/no-store/);
      const summary=await response.json();
      const [current]=summary.aeris.periods;
      // The older account also reached day seven 24 days ago, with no activity that day.
      assert.deepEqual([current.eligible7,current.returned7,current.eligible30,current.returned30],[2,1,1,1]);
      if(ds) assert.equal(summary.ds.periods[0].active,1);
      else assert.equal(summary.ds,null);
      await page.locator('.ops-live').first().waitFor();
      assert.equal(await page.locator('.ops-live').count(),ds ? 2 : 1);
      const week=page.waitForResponse(r=>r.url().includes('/api/admin/operations?days=7'));
      await page.selectOption('#operationsDays','7');
      const [seven]=(await (await week).json()).aeris.periods;
      assert.deepEqual([seven.eligible7,seven.returned7,seven.eligible30,seven.returned30],[1,1,1,1]);
      await page.locator('.ops-live').first().waitFor();
      assert.equal(await page.locator('.ops-live').count(),ds ? 2 : 1);
      const slider=page.locator('#trend-Aeris-active');
      await slider.focus();
      await slider.press('Home');
      assert.match(await slider.getAttribute('aria-valuetext'),/1$/);
      await page.locator('.ops-trend').filter({has:slider}).locator('g').last().click();
      assert.match(await slider.getAttribute('aria-valuetext'),/4$/);
      await page.selectOption('#operationsScope','DS');
      assert.equal(await page.locator('.ops-live').count(),ds ? 1 : 0);
      if(ds) {
        await page.locator('#trend-DS-active').waitFor();
        await page.selectOption('#operationsScope','both');
        assert.equal(await page.locator('.ops-live').count(),2);
      } else await page.selectOption('#operationsScope','Aeris');
      for(const [lang,title] of [['zh-CN','双站运营总览'],['en','Product overview'],['ja','両サイトの運営状況']]){
        if(await page.locator('html').getAttribute('lang')!==lang) {
          await page.locator('#sidebarLanguage select').evaluate((select,value)=>{
            select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));
          },lang);
        }
        await page.waitForFunction(value=>document.querySelector('#adminOverviewTab .admin-tab-label').textContent===value,title);
        assert.equal(await page.locator('#operationsDays').inputValue(),'7');
        const [pendingLabel,waivedLabel,storageLabel]={
          'zh-CN':['续费待处理','其中管理员豁免（凭据）','存储估算成本'],
          en:['Renewals pending','Of which admin waivers (receipted)','Estimated storage cost'],
          ja:['更新処理待ち','うち管理者免除分（証憑あり）','ストレージ費用（推定）'],
        }[lang];
        const cells=label=>page.locator('.ops-history tr').filter({has:page.getByRole('rowheader',{name:label,exact:true})}).locator('td').allTextContents();
        assert.deepEqual(await cells(pendingLabel),['1','0','—','0','—']);
        const zero=new Intl.NumberFormat(lang,{style:'currency',currency:'CNY',maximumFractionDigits:6}).format(0);
        assert.deepEqual(await cells(waivedLabel),[zero,'—','—','—','—']);
        assert.deepEqual(await cells(storageLabel),Array(5).fill('—'));
        assert.ok(await page.locator('#operationsDashboard').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        await page.locator('#operationsDashboard').evaluate(el=>el.scrollIntoView({block:"start"}));
        await page.screenshot({path:'.wrangler/task74/'+width+'-'+lang+'.png'});
      }
      await page.click('[data-ops-jump="adminCostView"]');
      await page.locator('#adminCostView.active').waitFor();
      assert.equal(await page.locator('#operationsContent').innerText(),'');
      if(user==='t40base'){
        await db.exec("DELETE FROM task18_admin_roles WHERE user_id='t40base'");
        await page.click('#adminOverviewTab');
        const denied=page.waitForResponse(r=>r.url().includes('/api/admin/operations?days=7'));
        await page.click('#operationsDashboard > summary');
        assert.equal((await denied).status(),403);
        assert.equal(await page.locator('.ops-live').count(),0);
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS local admin + owner access, revoked role, 7/30, three languages, cost link',ds?'signed DS':'DS unavailable');
  } finally {await browser.close(); await detach?.();}
},{compareBaseline:false});
