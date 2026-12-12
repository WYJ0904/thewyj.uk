import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';

await withLocalApp(async ({after,password,errors})=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const p=await browser.newPage({locale:'zh-CN',serviceWorkers:'block',viewport:{width:1440,height:900}});
    p.setDefaultTimeout(30000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if (r.status()>=400)console.log(r.status(),new URL(r.url()).pathname.split('/').slice(0,3).join('/'))});
    await p.addLocatorHandler(p.locator('#siteMessageCloseBtn'),()=>p.click('#siteMessageCloseBtn'));
    await p.goto(after+'/login');
    await p.fill('#usernameInput','t40owner');
    await p.fill('#secretInput',password);
    await p.click('#loginSubmitBtn');
    await p.locator('#dashboardGreeting').filter({hasText:'t40owner'}).waitFor();
    const choose=async code=>{
      const request=p.waitForResponse(r=>r.url()===after+'/api/account/display-language' && r.request().method()==='POST');
      await p.selectOption('#sidebarLanguage select',code);
      assert.equal(await p.locator('html').getAttribute('lang'),code);
      assert.ok((await request).ok());
    };
    await p.goto(after+'/clipboard');
    const input=p.locator('#clipboardComposerInput');
    await input.fill('QA <b>自分の内容</b> test');
    await choose('en');
    assert.equal(await input.inputValue(),'QA <b>自分の内容</b> test');
    const sent=p.waitForResponse(r=>r.url()===after+'/api/clipboard/items'&&r.request().method()==='POST');
    await p.click('#clipboardSendBtn');
    assert.ok((await sent).ok());
    await p.getByText('QA <b>自分の内容</b> test',{exact:true}).first().waitFor();
    await choose('ja');
    await p.getByText('QA <b>自分の内容</b> test',{exact:true}).first().waitFor();
    assert.equal(await p.locator('#clipboardPage b').filter({hasText:'自分の内容'}).count(),0);
    console.log('PASS clipboard draft, local and remote display, inert markup');
    await p.goto(after+'/transfer');
    const blocked=Promise.withResolvers(),resume=Promise.withResolvers();
    let attempts=0;
    await p.route('**/api/transfer/uploads/*/files/*/parts/*',async route=>{
      attempts++;
      blocked.resolve();
      await resume.promise;
      await route.continue();
    });
    await p.waitForSelector('#transferSelectFilesBtn:visible');
    await p.waitForFunction(()=>document.getElementById('transferLimitsLine').textContent.includes('MB') || document.getElementById('transferLimitsLine').textContent.includes('MiB'));
    const filename='共有-test-原名.txt';
    const before=p.url();
    const picker=p.waitForEvent('filechooser');
    await p.click('#transferSelectFilesBtn');
    await (await picker).setFiles({name:filename,mimeType:'text/plain',buffer:Buffer.from('synthetic payload')});
    const limit=setTimeout(()=>blocked.reject(new Error('part upload not observed')),30000);
    try{
      await blocked.promise;
      assert.equal(attempts,1);
      await choose('en');
      assert.equal(p.url(),before);
      assert.ok((await p.locator('#transferPage').textContent()).includes(filename));
    }finally{clearTimeout(limit);resume.resolve()}
    await p.waitForSelector('#transferCompleteBtn:enabled');
    const created=p.waitForResponse(r=>/\/api\/transfer\/uploads\/[^/]+\/complete/.test(r.url()));
    await p.click('#transferCompleteBtn');
    assert.equal((await created).ok(),true);
    await p.waitForFunction(()=>document.querySelector('#transferShareLink')?.value.includes('#share='));
    const link=await p.inputValue('#transferShareLink');
    await choose('ja');
    assert.equal(await p.inputValue('#transferShareLink'),link);
    assert.equal(attempts,1);
    console.log('PASS active multipart upload, original filename, unchanged fragment and no retry');
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
},{compareBaseline:false});
