// Reuse the Task39 isolated D1/R2 fixture. Run after the allowlisted build:
// node qa/task39/browser.mjs --locales
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';

export async function checkRecipients({browser,base,db,routes,password,sample,name,bytes,share,now,expiry}) {
  const out='.wrangler/task45/recipients';
  await mkdir(out,{recursive:true});
  const results=[],gaps=[],errors=[];
  const langs=['zh-CN','en','ja'];
  const text={
    file:['临时文件','Temporary file','一時ファイル'],workflow:['工作流模板','Workflow template','ワークフローテンプレート'],
    text:['临时文本','Temporary text','一時テキスト'],qr:['二维码分享','Shared QR code','QR コードの共有'],
    clipboard:['临时剪贴板','Temporary clipboard','一時クリップボード'],
    download:['下载文件','Download file','ファイルをダウンロード'],size:['字节','bytes','バイト'],
    wrong:['密码错误','Incorrect password','パスワードが違います'],
    copy:['复制文本','Copy text','テキストをコピー'],
    expired:['已过期','expired','期限切れ'],
  };
  const wf=crypto.randomUUID();
  const content=JSON.stringify({format:'aeris-template-1',definition:{schema_version:1,steps:[{tool_id:'dedupe-lines'}]}});
  await db.prepare("INSERT INTO task14_shares(id,owner_user_id,share_type,kind,content_text,password_hash,connection_code_digest,created_at,updated_at,expires_at,max_views,destroy_after_read,state) VALUES(?1,'task39-fixture','text','text',?2,'','',?3,?3,?4,100,0,'active')").bind(wf,content,now,expiry).run();
  routes.workflow='/share/workflow/'+wf;
  for(const type of ['file','workflow','text','qr','clipboard','transfer','expired']){
    const p=await browser.newPage({locale:'zh-CN',serviceWorkers:'block',viewport:{width:390,height:844}});
    p.setDefaultTimeout(6000);
    p.on('pageerror',e=>errors.push([type,e.name]));
    const requests=[];
    p.on('request',r=>{const url=new URL(r.url());if(url.pathname.startsWith('/api/'))requests.push(r.method()+' '+url.pathname)});
    const control='.recipient-language select';
    const title='#shareViewerTitle';
    const path=type==='expired'?'/share/text/'+crypto.randomUUID():routes[type];
    const choose=async i=>{
      const count=requests.length;
      await p.selectOption(control,langs[i]);
      await p.waitForFunction(lang=>document.documentElement.lang===lang,langs[i]);
      assert.equal(p.url(),base+path);
      assert.equal(requests.length,count,'language switch must not make an API request');
    };
    let phase='open';
    try{
      await p.goto(base+path);
      await p.waitForSelector(control);
      if(type==='transfer'){
        await p.fill('#transferSharePasswordInput','wrong');
        await p.click('#transferPasswordSubmitBtn');
        await p.waitForSelector('#transferPasswordModalError');
        await p.fill('#transferSharePasswordInput',password);
        await p.click('#transferSharePasswordReveal');
        for(const i of [1,2,0]){
          await choose(i);
          assert.equal(await p.inputValue('#transferSharePasswordInput'),password);
          assert.equal(await p.getAttribute('#transferSharePasswordInput','type'),'text');
          assert.equal(await p.getAttribute('#transferSharePasswordReveal','aria-label'),['隐藏密码','Hide password','パスワードを隠す'][i]);
          assert.equal(await p.textContent('#transferPasswordSubmitBtn'),['验证密码','Verify password','パスワードを確認'][i]);
          assert.ok((await p.textContent('#transferPasswordModalError')).includes(['访问密码不正确','Incorrect password','パスワードが違います'][i]));
        }
        await p.click('#transferPasswordSubmitBtn');
        await p.waitForSelector('[data-transfer-download]');
      }else{
        await p.waitForSelector('#openShareBtn');
        if(['file','text'].includes(type)){
          await p.fill('#sharePasswordInput','incorrect');
          await p.click('#openShareBtn');
          await p.waitForFunction(()=>document.querySelector('#shareViewerMessage').dataset.tone==='error');
          for(const i of [1,2,0]){
            await choose(i);
            assert.ok((await p.textContent('#shareViewerMessage')).includes(text.wrong[i]));
            assert.equal(await p.inputValue('#sharePasswordInput'),'incorrect');
          }
          await p.fill('#sharePasswordInput',password);
        }
        await p.click('#openShareBtn');
        if(type==='expired')await p.waitForSelector('#openShareBtn',{state:'hidden'});
        else await p.waitForSelector('#shareViewerOutput');
      }
      phase='labels';
      for(const i of [0,1,2]){
        await choose(i);
        if(type==='expired'){
          assert.ok((await p.textContent('#shareViewerMeta')).includes(text.expired[i]));
        }else if(type==='transfer'){
          assert.ok((await p.textContent('#transferRecipientSubtext')).includes(['密码已验证','Password verified','パスワード確認済み'][i]));
          assert.equal(await p.textContent('#transferShareFiles strong'),name);
          assert.equal(await p.textContent('[data-transfer-download]'),['下载','Download','ダウンロード'][i]);
        }else{
          assert.equal(await p.textContent(title),text[type][i]);
          const timing=type==='file'?['下载授权剩余','Download authorization expires in','ダウンロード許可の残り時間']:['本页内容剩余','Content available for','このページの残り表示時間'];
          if(!(await p.textContent('#shareViewerMeta')).includes(timing[i]))gaps.push([type,langs[i],'remaining time']);
          const shown=await p.textContent('#shareViewerOutput');
          if(type==='qr')assert.equal(await p.getAttribute('#shareViewerExtra img','alt'),['分享二维码','Sharing QR code','共有用 QR コード'][i]);
          if(type==='file'){
            assert.ok(shown.includes('temporary.txt'));
            assert.equal(await p.textContent('#shareViewerExtra a'),text.download[i]);
            if(!shown.includes(text.size[i]))gaps.push([type,langs[i],'byte unit']);
          }else if(type==='workflow'){
            if(!shown.startsWith(['手动模板','Manual template','手動テンプレート'][i]))gaps.push([type,langs[i],'summary']);
            assert.ok((await p.getAttribute('#shareViewerExtra a','href')).endsWith('#template='+wf));
          }else{
            assert.equal(shown,type==='text'?sample.repeat(20):'Aeris · 测试内容');
            assert.equal(await p.textContent('#shareViewerExtra button'),text.copy[i]);
            assert.equal(await p.evaluate(()=>window.unsafe),undefined);
          }
        }
        for(const width of [320,360,390,412,768,1024,1440,1920,2560]){
          await p.setViewportSize({width,height:900});
          for(const theme of ['light','dark']){
            await p.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
            const delta=await p.evaluate(async()=>{await new Promise(requestAnimationFrame);return document.documentElement.scrollWidth-document.documentElement.clientWidth});
            if(['file','workflow','expired'].includes(type)){
              const top=await p.locator(control).evaluate(el=>el.getBoundingClientRect().top);
              if(top<0)gaps.push([type,langs[i],width,theme,'language control',top]);
            }
            results.push([type,langs[i],width,theme,delta]);
            if(delta>0)gaps.push([type,langs[i],width,theme,delta]);
            if(width===390&&i===1&&theme==='light'&&['file','workflow','expired'].includes(type))await p.screenshot({path:out+'/'+type+'-en.png'});
          }
        }
      }
      if(type==='clipboard')assert.equal(requests.filter(x=>x.includes('/clipboard/read')).length,1);
      if(type==='transfer'){
        await p.click('[data-transfer-preview]');
        await p.waitForSelector('#transferPreview pre');
        await choose(1);
        assert.equal(await p.textContent('#transferPreview pre'),bytes.toString());
        const [download]=await Promise.all([p.waitForEvent('download'),p.click('[data-transfer-download]')]);
        assert.deepEqual(await readFile(await download.path()),bytes);
        assert.equal((await db.prepare('SELECT download_count FROM task22_shares WHERE id=?1').bind(share.id).first()).download_count,1);
      }
      console.log(type,'completed',results.length,'layout samples',gaps.length,'gaps');
    }catch(e){errors.push([type,phase,e.name,e.stack?.match(/recipients.mjs:(\d+)/)?.[1]]);console.log(type,phase,e.name,errors.at(-1)[3])}
    finally{await p.context().close()}
  }
  await writeFile(out+'/matrix.json',JSON.stringify({results,gaps,errors},null,2));
  console.log('done',results.length,'gaps',gaps.slice(0,8),'errors',errors);
  assert.deepEqual(gaps,[]);
  assert.deepEqual(errors,[]);
  assert.equal(results.length,378);
  await checkPolicies(browser,base,out);
  await checkGuestRoutes(browser,base,out);
}

async function checkPolicies(browser,base,out) {
  const page=await browser.newPage({locale:'en',serviceWorkers:'block',viewport:{width:320,height:850}});
  page.setDefaultTimeout(8000);
  const errors=[],writes=[],results=[];
  page.on('pageerror',err=>errors.push(err.name));
  page.on('request',request=>{if(request.method()!=='GET')writes.push(request.method())});
  const languages=['zh-CN','en','ja'];
  const names={
    '/terms':['使用条款','Terms of use','利用規約'],
    '/privacy':['隐私政策','Privacy policy','プライバシーポリシー'],
    '/security-privacy':['安全与隐私','Security and privacy','セキュリティとプライバシー'],
  };
  for(const [path,labels] of Object.entries(names)){
    for(const version of ['','2026-11-14-v1','2026-11-16-v1','2026-11-18-v1','unknown']){
      const missing=version==='unknown';
      const response=await page.goto(base+path+(version?'?version='+version:''));
      assert.equal(response.status(),missing?404:200);
      const select=page.locator('#policyLanguage select');
      await select.waitFor();
      const source=missing?null:await page.locator('article').innerHTML();
      if(missing)assert.equal(await page.locator('article').count(),0);
      for(const [index,lang] of languages.entries()){
        await select.selectOption(lang);
        assert.equal(await page.getAttribute('html','lang'),lang);
        assert.equal(await page.locator('.policy-nav a[href="'+path+'"]').textContent(),labels[index]);
        const title=missing?['政策版本不存在','Policy version not found','ポリシーのバージョンが見つかりません'][index]:labels[index];
        assert.equal(await page.title(),title+' · Aeris');
        if (missing)assert.equal(await page.textContent('h1'),title);
        else {
          assert.equal(await page.getAttribute('article','lang'),'zh-CN');
          assert.equal(await page.locator('article').innerHTML(),source);
          assert.equal(await page.locator('.policy-language-notice').isVisible(),index!==0);
        }
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
        assert.equal(await page.locator('.site-help-footer').evaluate(el=>getComputedStyle(el).textAlign),'center');
        results.push({path,version,lang,status:response.status(),overflow});
        if(path==='/privacy'&&lang==='en'&&(missing||!version))await page.screenshot({path:out+(missing?'/missing-en.png':'/privacy-en.png')});
      }
      if(missing){
        await page.click('[data-msg="policy.current"]');
        await page.waitForSelector('article[lang="zh-CN"]');
        assert.equal(new URL(page.url()).search,'');
      }
    }
  }
  await writeFile(out+'/policies.json',JSON.stringify({results,writes,errors},null,2));
  assert.deepEqual(errors,[]);
  assert.deepEqual(writes,[]);
  assert.deepEqual(results.filter(r=>r.overflow>0),[]);
  await page.context().close();
  console.log('PASS',results.length,'policy route/version/language combinations, no writes');
}

async function checkGuestRoutes(browser,base,out) {
  const results=[];
  const marker='ABCDEF0123456789';
  for(const [lang,login,reset] of [['zh-CN','登录','重置密码'],['en','Sign in','Reset password'],['ja','ログイン','パスワードを再設定']]){
    const page=await browser.newPage({locale:lang,serviceWorkers:'block',viewport:{width:360,height:800}});
    page.setDefaultTimeout(15000);
    const errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.name));
    page.on('request',r=>requests.push(r.url()));
    try{
      await page.goto(base+'/forgot-password');
      await page.waitForSelector('#task27Recovery');
      assert.equal(await page.textContent('#task27Recovery [data-forgot-password]'),reset);
      results.push([lang,'forgot-password','open']);
      await page.goto(base+'/qa45-unknown-route');
      await page.waitForSelector('#loginSubmitBtn');
      assert.equal(await page.textContent('#loginSubmitBtn'),login);
      results.push([lang,'unknown',new URL(page.url()).pathname]);
      await page.goto(base+'/share/pk/invite#pk='+marker);
      await page.waitForSelector('#loginSubmitBtn');
      assert.equal(await page.textContent('#loginSubmitBtn'),login);
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('pkInvite')),marker);
      assert.equal(new URL(page.url()).hash,'');
      assert.ok(!requests.some(url=>url.includes(marker)));
      assert.deepEqual(errors,[]);
      results.push([lang,'pk','preserved']);
    }finally{await page.context().close()}
  }
  await writeFile(out+'/guests.json',JSON.stringify(results));
  console.log('PASS',results.length,'direct recovery, unknown route and PK guest cases');
}
