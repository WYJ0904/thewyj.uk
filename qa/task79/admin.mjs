import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';
import {compile} from '../../scripts/task79/packs.mjs';
import {validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';

await withLocalApp(async({after,password,errors})=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1366,height:900},serviceWorkers:'block'});
    page.setDefaultTimeout(30000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
    page.on('response',r=>{if(r.url().includes('/curriculum/') && r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname);});
    await page.goto(after+'/login');
    await page.fill('#usernameInput','t40owner');
    await page.fill('#secretInput',password);
    await page.click('#loginSubmitBtn');
    await page.locator('#dashboardGreeting').filter({hasText:'t40owner'}).waitFor();
    await page.goto(after+'/curriculum');
    await page.click('#curriculumOpenAdminBtn');
    await page.locator('#curriculumAdminPackList').filter({hasText:'jp-starter-v2'}).waitFor();
    for(const p of await compile()){
      await page.fill('#curriculumAdminPackJson',JSON.stringify(p,null,2));
      const pending=page.waitForResponse(r=>r.url().endsWith('/api/admin/curriculum/packs/import'));
      await page.click('#curriculumAdminImportBtn');
      const response=await pending;
      const result=await response.json();
      assert.equal(response.status(),201,p.id+' '+result.code);
      assert.ok(result.imported);
      assert.equal(result.pack.content_sha256,(await validateContentPack(p)).contentSha256);
      await page.locator('[data-pack-id="'+p.id+'"][data-pack-status="disabled"]').waitFor();
      console.log('PASS',p.id);
    }
    // The final import refreshes the dashboard after rendering the active pack.
    await page.waitForFunction(()=>document.querySelectorAll('.cur-course-card').length===13);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK49_CURRICULUM_ENABLED:'true'})});
