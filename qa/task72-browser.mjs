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
      const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<500,colorScheme:width<500?"dark":"light",reducedMotion:"reduce",serviceWorkers:'block'});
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
        assert.equal(await panel.locator('button').count(),2);
        assert.ok(await page.locator('#transferSelectFilesBtn').isDisabled());
        assert.match(await panel.innerText(),/34 GB/);
        assert.match(await panel.innerText(),/720/);
        assert.equal(await panel.evaluate(node=>node.scrollWidth<=node.clientWidth+1),true);
        await page.screenshot({path:out+'/'+lang+'-'+width+'.png'});
      }
      const manage=panel.locator('button').first();
      if (width<500) await manage.tap(); else await manage.press("Enter");
      await page.locator('[data-transfer-tab="shares"][aria-selected="true"]').waitFor();
      // Exercise the real page with a synthetic transport after the D1 checks.
      // No wallet, provider or external origin is reachable in this browser.
      const offers=[{kind:"fixed",code:"fixed",bytes:1e9},{kind:"metered",code:"meter",bytes:2e9}];
      const state={offers,overBytes:0,deadline:null,current:null,next:null,history:[],retained:[],revision:0};
      const calls=[];
      const end=Date.now()+86400000;
      await page.route("**/api/transfer/capabilities",async route=>{
        const response=await route.fetch();
        const data=await response.json();
        const capacityBytes=state.current?2e9:1e9;
        Object.assign(data.shared,{usedBytes:500000000,overBytes:0,capacityBytes,remainingBytes:capacityBytes-500000000});
        await route.fulfill({response,json:{...data,stored_bytes:500000000,used_bytes:500000000,
          storage_limit_bytes:capacityBytes,expansion:state}});
      });
      await page.route("**/api/transfer/expansion",async route=>{
        const body=route.request().postDataJSON();
        calls.push(body);
        if(body.action==="quote"){
          if(body.code==="meter")return route.fulfill({status:409,json:{code:"PRICE_UNVERIFIED"}});
          return route.fulfill({json:{ok:true,result:{id:"fixture",bytes:1e9,amountMicros:123456,endsAt:end,recurring:true}}});
        }
        if(body.action==="confirm"){
          state.current="fixed"; state.next="fixed"; state.paidUntil=end;
          state.history=[{kind:"fixed",bytes:1e9,state:"applied",at:Date.now(),collectedMicros:123456}];
        } else state.next=body.code;
        state.revision++;
        return route.fulfill({json:{ok:true,result:{state:"applied"}}});
      });
      await page.goto(after+"/transfer");
      await panel.waitFor();
      const activate=async locator=>width<500?locator.tap():locator.press("Enter");
      if (!await panel.evaluate(n=>n.open)) await activate(panel.locator(":scope > summary"));
      await activate(panel.getByRole("button",{name:/2 GB/}));
      await panel.getByRole("status").filter({hasText:/料金|Pricing|价格/}).waitFor();
      await activate(panel.getByRole("button",{name:/1 GB/}));
      await panel.getByRole("status").filter({hasText:"¥0.123456"}).waitFor();
      const pay=panel.getByRole("button",{name:/ウォレット|Confirm wallet|确认钱包/});
      assert.ok(await pay.evaluate(n=>n===document.activeElement));
      await activate(pay);
      await panel.locator("details").waitFor();
      await activate(panel.locator("details summary"));
      await panel.locator("li").filter({hasText:"¥0.123456"}).waitFor();
      assert.match(await page.locator("#transferQuotaText").innerText(),/2 GB/);
      assert.ok(await page.locator(".tf-tab").evaluateAll(tabs=>tabs.every(tab=>tab.scrollWidth<=tab.clientWidth+1)));
      await page.screenshot({path:out+"/history-"+width+".png"});
      const stop=panel.getByRole("button",{name:/更新停止|Stop renewal|关闭续费/});
      await activate(stop);
      await stop.waitFor({state:"hidden"});
      assert.deepEqual(calls.map(row=>row.action),["quote","quote","confirm","schedule"]);
      assert.deepEqual(calls[2],{action:"confirm",id:"fixture"});
      assert.equal(calls[3].code,null);
      assert.equal(state.current,"fixed");
      assert.equal(await panel.evaluate(node=>node.scrollWidth<=node.clientWidth+1),true);
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS local account → transfer, 3 languages × 2 widths, overage and no unverified checkout');
  } finally {await browser.close();}
},{compareBaseline:false});
