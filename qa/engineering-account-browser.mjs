import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {withLocalApp} from './task40/browser-local.mjs';
import {seedStudy} from './task78/fixture.mjs';
const run=id=>process.argv.length===2 || process.argv.slice(2).includes(id);
await withLocalApp(async({env,db,after,password,errors})=>{
  if(run('78'))await seedStudy(env);
  const browser=await chromium.launch({channel:'msedge'});
  try{
    for (const [id,user] of [['78','t40other'],['74','t40owner']]){
      if(!run(id))continue;
      const page=await browser.newPage({serviceWorkers:'block',locale:'zh-CN'});
      page.setDefaultTimeout(18000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
      await page.goto(after+'/login');
      await page.fill('#usernameInput',user);await page.fill('#secretInput',password);
      await page.click('#loginSubmitBtn');
      await page.locator('#dashboardGreeting').filter({hasText:user}).waitFor();
      if(id==='78'){
        await page.goto(after+'/u/atlas-study');
        await page.fill('#publicStudySearch input','Biology');
        await page.click('#publicStudySearch button');
        await page.locator('#publicStudyResults a').first().click();
        await page.waitForURL(after+'/u/atlas-study/blog/biology');
        const copies=()=>db.prepare("SELECT count(*) n FROM task50_posts WHERE user_id='t40other' AND visibility='private'").first('n');
        page.once('dialog',d=>d.dismiss());
        await page.click('#saveStudyDraft');
        await page.waitForFunction(()=>!document.querySelector('#saveStudyDraft').disabled);
        assert.equal(await copies(),0);
        page.once('dialog',d=>d.accept());
        const result=page.waitForResponse(r=>r.url().endsWith('/api/profile/posts')&&r.request().method()==='POST');
        await page.click('#saveStudyDraft');
        const response=await result;
        assert.ok(response.request().postDataJSON().copy_public.updated_at);
        assert.match(response.request().postDataJSON().copy_public.version_token,/^v1_/);
        assert.equal(response.status(),201);
        assert.equal(await copies(),1);
        await page.goto(after+'/profile');
        await page.locator('#profilePostsVisibilityFilter').waitFor({state:'attached'});
        assert.equal(await page.inputValue('#profilePostsVisibilityFilter'),'');
        assert.equal(await page.inputValue('#profilePostVisibilitySelect'),'private');
        assert.equal(await page.locator('#profilePostIndexableCheck').isChecked(),false);
        console.log('78 declined without write, accepted one version-bound private copy');
      }else{
        await page.goto(after+'/admin');
        await page.click('#adminOverviewTab');
        await page.click('#operationsDashboard > summary');
        await page.getByText('同期注册至购买转化率',{exact:true}).waitFor();
        assert.equal(await page.locator('.ops-history tr').filter({hasText:'新注册后'}).count(),2);
        console.log('74 new registration cohort rendered');
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK50_PUBLIC_PROFILE_ENABLED:'true',TASK78_PUBLIC_STUDY:'1'})});
