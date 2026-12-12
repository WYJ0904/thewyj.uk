import {chromium} from 'playwright';
import {withLocalApp} from '../../qa/task40/browser-local.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('.wrangler/task42',{recursive:true});
import {runAutomations} from '../../functions/_lib/task42-worker.mjs';
await withLocalApp(async ({env,after,password,db,errors})=>{
 env.TASK16_CLOUD_READS_ENABLED='true';env.TASK42_AUTOMATIONS_ENABLED='true';
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const page=await ctx.newPage();
 page.setDefaultTimeout(20000);
 const cmd=name=>page.locator('[data-wa="'+name+'"]').first().tap();
 const shot=name=>page.screenshot({path:'.wrangler/task42/'+name+'.png'});
 try{
  await page.goto(after+'/login');
  await page.fill('#usernameInput','t40other');await page.fill('#secretInput',password);
  await page.tap('#loginSubmitBtn');
  await page.waitForFunction(()=>document.querySelector('#accountBadge')?.textContent.includes('t40other'));
  await page.goto(after+'/tools/workflows');
  await page.waitForSelector('[data-wa="code"]');
  for(const sel of ['#siteMessageCloseBtn','#dismissVersionNoticeBtn']) if(await page.isVisible(sel))await page.tap(sel);
  await page.tap('#newAutomation');
  await page.fill('#workflowNameInput','核对大额支出');
  await page.selectOption('#waTrigger','confirmed');
  await cmd('condition:new');
  await page.selectOption('#waCurrency','HKD');
  await page.fill('#waValue','50.25');
  await shot('mobile-amount');
  await cmd('apply:new');
  await cmd('condition:new');
  await page.selectOption('#waField','direction');await page.selectOption('#waValue','expense');
  await cmd('apply:new');
  await cmd('add:yes');await cmd('append:yes:suggest');
  await cmd('add:no');await cmd('append:no:done');
  await shot('mobile-branches');
  await cmd('save');await cmd('consent');await shot('mobile-confirm');await cmd('enable');
  await page.waitForSelector('[data-wa="pause"]');
  const now=new Date().toISOString();
  for(const minor of [5025,5026]){
   await db.prepare(`INSERT INTO task16_finance_transactions(id,user_id,direction,amount_minor,currency,amount_exponent,occurred_at_ms,source_kind,created_at,updated_at)
      VALUES(?,'t40other','expense',?,'HKD',2,?,'manual',?,?)`).bind(crypto.randomUUID(),minor,Date.now(),now,now).run();
  }
  await page.close();
  assert.equal(await runAutomations(env),2);
  const runs=(await db.prepare('SELECT status,branch,completed FROM task42_runs ORDER BY id').all()).results;
  assert.deepEqual(runs,[{status:'success',branch:'no',completed:1},{status:'confirmation',branch:'yes',completed:2}]);
  assert.deepEqual(errors,[]);console.log(runs);
 }catch(e){if (!page.isClosed()){await shot('mobile-error');console.log((await page.locator('body').innerText()).slice(-450));}throw e;}
 finally {await browser.close();}
},{compareBaseline:false});
