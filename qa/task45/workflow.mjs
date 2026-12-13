import {withLocalApp} from '../task40/browser-local.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

await withLocalApp(async({after,password,errors})=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const p=await browser.newPage({locale:'zh-CN',viewport:{width:1440,height:940},serviceWorkers:'block'});
    p.setDefaultTimeout(16000);
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await p.addLocatorHandler(p.locator('#siteMessageCloseBtn'),()=>p.click('#siteMessageCloseBtn'));
    await p.goto(after+'/login');
    await p.fill('#usernameInput','t40learner');
    await p.fill('#secretInput',password);
    await p.click('#loginSubmitBtn');
    await p.locator('#dashboardGreeting').filter({hasText:'t40learner'}).waitFor();
    const actions=[];
    p.on('request',r=>{
      if(new URL(r.url()).pathname==='/api/workflows' && r.method()==='POST')actions.push(r.postDataJSON().op);
    });
    const template='task45-local-template';
    for(const [lang,title] of [['en','Import private template'],['ja','非公開テンプレートを読み込む'],['zh-CN','导入私人模板']]){
      if((await p.getAttribute('html','lang'))!==lang){
        const saved=p.waitForResponse(r=>r.url()===after+'/api/account/display-language'&&r.request().method()==='POST');
        await p.selectOption('#sidebarLanguage select',lang);
        assert.equal((await saved).status(),200);
      }
      await p.goto(after+'/tools/workflows#template='+template);
      await p.waitForSelector('dialog[open] #waCode');
      assert.equal(await p.textContent('#waTitle'),title);
      assert.equal(await p.inputValue('#waCode'),template);
      await p.click('dialog[open] [data-wa="close"]');
      await p.waitForSelector('#waCode',{state:'hidden'});
      await p.goto(after+'/tools');
      await p.waitForSelector('#toolCatalog');
    }
    assert.ok(actions.includes('list'));
    assert.deepEqual(actions.filter(op=>op!=='list'),[]);
    console.log('PASS private template entry and cancel in three languages without granting or importing');
    await p.goto(after+'/tools/workflows');
    await p.click('[data-workflow-template="text-clean"]');
    const name='原文 <b>Name</b>';
    await p.fill('#workflowNameInput',name);
    // Pause just our local file read to deliver a preference change in the middle of the real run.
    await p.evaluate(()=>{
      const read=File.prototype.arrayBuffer;
      const gate=new Promise(resolve=>window.releaseRead=resolve);
      File.prototype.arrayBuffer=async function(){
        if(this.name==='fixture.txt'){
          window.reads=(window.reads||0)+1;
          await gate;
        }
        return read.call(this);
      };
    });
    await p.setInputFiles('#workflowFileInput',{name:'fixture.txt',mimeType:'text/plain',buffer:Buffer.from('beta\n\nalpha\nbeta')});
    await p.click('#runWorkflowBtn');
    await p.waitForFunction(()=>window.reads===1 && window.WYJWorkflows.test.isRunning());
    const session=await p.evaluate(()=>window.WYJWorkflows.test.runningSessions());
    for(const [lang,running] of [['en','Running'],['ja','実行中']]){
      const saved=p.waitForResponse(r=>r.url()===after+'/api/account/display-language' && r.request().method()==='POST');
      await p.selectOption('#sidebarLanguage select',lang);
      assert.equal((await saved).status(),200);
      assert.equal(await p.inputValue('#workflowNameInput'),name);
      assert.equal(await p.textContent('#workflowRunState'),running);
      assert.deepEqual(await p.evaluate(()=>window.WYJWorkflows.test.runningSessions()),session);
      assert.equal(await p.evaluate(()=>window.WYJWorkflows.test.queuedFiles()[0].name),'fixture.txt');
    }
    await p.evaluate(()=>window.releaseRead());
    await p.waitForFunction(()=>!window.WYJWorkflows.test.isRunning());
    assert.equal(await p.inputValue('#workflowResultText'),'alpha\nbeta');
    assert.equal(await p.textContent('#workflowRunState'),'完了');
    assert.equal(await p.evaluate(()=>window.reads),1);
    assert.deepEqual(errors,[]);
    console.log('PASS one local read, same run, retained name and queue, sorted and deduplicated output');
  }finally{await browser.close()}
},{compareBaseline:false});
