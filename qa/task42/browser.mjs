import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {withLocalApp} from '../task40/browser-local.mjs';
import {emitSystemNotification} from '../../functions/_lib/task34-notifications.mjs';
import {runAutomations} from '../../functions/_lib/task42-worker.mjs';

const dir='.wrangler/task42';
await mkdir(dir,{recursive:true});
await withLocalApp(async ({env,after,password,errors})=>{
  env.TASK42_AUTOMATIONS_ENABLED='true';
  env.TASK16_CLOUD_READS_ENABLED='true';
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  const ctx=await browser.newContext({locale:'zh-CN',viewport:{width:1440,height:960},recordVideo:{dir,size:{width:1280,height:854}},serviceWorkers:'block'});
  const page=await ctx.newPage();
  page.setDefaultTimeout(12000);
  const metrics={};
  const click=selector=>page.locator(selector).first().click();
  const cmd=name=>click('[data-wa="'+name+'"]');
  const shot=async name=>{
    await page.waitForTimeout(300);
    await page.screenshot({path:dir+'/'+name+'.png'});
  };
  const time=async (name,fn)=>{
    const start=performance.now();await fn();metrics[name]=Math.round(performance.now()-start);
  };
  page.on('pageerror',e=>console.error(e.message));
  page.on('response',async r=>{
    if (r.url().endsWith('/api/workflows')&&!r.ok()) console.error(r.status(),(await r.json()).code);
  });
  try {
    await page.goto(after+'/login');
    await page.fill('#usernameInput','t40learner');
    await page.fill('#secretInput',password);
    await click('#loginSubmitBtn');
    await page.waitForFunction(()=>document.querySelector('#accountBadge')?.textContent.includes('t40learner'));
    await time('open',async()=>{
      await page.goto(after+'/tools/workflows',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('[data-wa="code"]',{timeout:30000});
    });
    for(const selector of ['#siteMessageCloseBtn','#dismissVersionNoticeBtn']) if (await page.isVisible(selector)) await click(selector);
    await shot('list');
    await page.selectOption('#sidebarLanguage select','en');
    await page.locator('[data-workflow-template="text-clean"]').filter({hasText:'Clean and sort text'}).first().waitFor();
    await page.selectOption('#sidebarLanguage select','zh-CN');
    await click('#newAutomation');
    await page.fill('#workflowNameInput','同步完成后提醒我');
    await cmd('condition:new');
    await page.selectOption('#waValue','sync');
    await cmd('apply:new');
    await shot('canvas');
    const originalName=await page.inputValue('#workflowNameInput');
    for (const [lang,trigger] of [['en','In-app message received'],['ja','サイト内メッセージを受信'],['zh-CN','收到站内消息']]) {
      await page.selectOption('#sidebarLanguage select',lang);
      await page.waitForFunction(t=>document.querySelector('#waTrigger option:checked')?.textContent===t,trigger);
      assert.equal(await page.inputValue('#workflowNameInput'),originalName);
      assert.equal(await page.inputValue('#waTrigger'),'inbox');
      await cmd('condition:0');
      assert.equal(await page.inputValue('#waValue'),'sync');
      await cmd('close');
      await shot('canvas-'+lang);
    }
    await cmd('test');
    await page.selectOption('#samplecategory','sync');
    await cmd('simulate');
    assert.match(await page.innerText('#waMessage'),/执行/);
    await cmd('close');
    await time('save',async()=>{await cmd('save');await page.waitForSelector('[data-wa="consent"]');});
    await cmd('consent');await shot('consent');
    await time('enable',async()=>{await cmd('enable');await page.waitForSelector('[data-wa="pause"]');});
    const event=key=>emitSystemNotification(env,{userId:'t40learner',sourceEvent:'sync_alert',eventKey:key,title:'测试同步',body:'隔离测试',category:'sync'});
    await event('cancel');
    await cmd('history');await click('dialog summary');
    await click('[data-wa^="cancel:"]');await page.locator('dialog').getByText(/已取消/).first().waitFor();
    await cmd('close');
    await event('fail');await runAutomations(env,async()=>{throw Error('isolated');});
    await cmd('history');await click('dialog summary');await click('[data-wa^="retry:"]');
    await page.locator('dialog').getByText(/等待执行/).first().waitFor();
    await cmd('close');
    await runAutomations(env);
    await time('history',async()=>{await cmd('history');await click('dialog summary');});
    await page.locator('dialog').getByText(/已送达/).first().waitFor();await shot('timeline');await cmd('close');
    await cmd('pause');await page.waitForSelector('[data-wa="consent"]');
    await cmd('store');await cmd('template');await page.waitForSelector('dialog',{state:'hidden'});
    await click('#workflowBackToListBtn');
    await cmd('view:0');await cmd('share:0');
    const code=await page.locator('#waCode').inputValue();
    await cmd('close');await cmd('code');await page.fill('#waCode',code);await cmd('import');await cmd('accept');
    assert.equal(await page.isVisible('[data-wa="enable"]'),false);
    for(const [width,height,theme] of [[390,844,'light'],[820,1080,'dark'],[1440,960,'dark'],[390,844,'dark'],[820,1080,'light']]){
      await page.setViewportSize({width,height});
      await page.evaluate(value=>document.documentElement.dataset.theme=value,theme);
      await page.waitForTimeout(400);
      const visible=await page.locator('#automationGraph').evaluate(el=>{
        const viewport=document.querySelector('#workflowCanvasViewport').getBoundingClientRect(),box=el.getBoundingClientRect();
        return box.left>=viewport.left-1 && box.right<=viewport.right+1 && (innerWidth<769 || box.bottom<=viewport.bottom+1);
      });
      assert(visible,'graph outside '+width);
      await shot('canvas-'+width+'-'+theme);
    }
    await click('#workflowBackToListBtn');
    await page.setViewportSize({width:1440,height:960});
    await click('[data-workflow-template="text-clean"]');
    await shot('manual');
    await time('picker',async()=>{await click('#openNodePickerBtn');await page.waitForSelector('#workflowNodePicker');});
    const nodes=page.locator('#workflowStepList li.wf-node');
    const n=await nodes.count();
    await time('connect',async()=>{
      await click('#workflowNodePickerList button[data-picker-tool]:enabled');
      await page.waitForFunction(count=>document.querySelectorAll('#workflowStepList li.wf-node').length===count+1,n);
    });
    await page.waitForTimeout(500);
    const handle=await page.locator('[data-wf-drag-handle]').first().boundingBox();
    await time('drag',async()=>{
      await page.mouse.move(handle.x+6,handle.y+6);await page.mouse.down();
      await page.mouse.move(handle.x+12,handle.y+66,{steps:10});await page.mouse.up();
    });
    await shot('connected');
    assert(await page.locator('#workflowCanvasEdges path').count()>0);
    await click('#saveWorkflowBtn');
    await page.waitForFunction(()=>/已保存到本机并同步到云端/.test(document.getElementById('workflowSaveState').textContent));
    assert.deepEqual(errors,[]);
    console.log(metrics);
    await writeFile(dir+'/browser.json',JSON.stringify(metrics));
  } catch(e) {
    console.error((await page.locator('body').innerText()).slice(-590));
    await shot('error');throw e;
  } finally {
    await ctx.close();await browser.close();
    console.log(await page.video().path());
  }
},{compareBaseline:false});
