import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';

await withLocalApp(async({after,password,errors,db})=>{
  // The Task40 fixture only seeds learning flags. Match the Task30 local harness.
  await db.prepare("UPDATE task25_feature_flags SET enabled=1,kill_switch=0 WHERE flag_key='task30_privacy_v1'").run();
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const p=await browser.newPage({locale:'zh-CN',serviceWorkers:'block',viewport:{width:1440,height:940}});
    p.setDefaultTimeout(16000);
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await p.addLocatorHandler(p.locator('#siteMessageCloseBtn'),()=>p.click('#siteMessageCloseBtn'));
    await p.goto(after+'/login');
    await p.fill('#usernameInput','t40learner');
    await p.fill('#secretInput',password);
    await p.click('#loginSubmitBtn');
    await p.locator('#dashboardGreeting').filter({hasText:'t40learner'}).waitFor();
    await p.goto(after+'/account');
    p.on('response',r=>{
      const path=new URL(r.url()).pathname;
      if(path.startsWith('/api/privacy/')) console.log(path,r.status());
    });
    const actions=[];
    await p.route('**/api/privacy/v1/erasure/**',route=>{
      const {pathname}=new URL(route.request().url());
      actions.push(pathname);
      // Only the preview response is simulated. Block writes and calls to DS.
      if(pathname.endsWith('/preview')) return route.fulfill({json:{ok:true,preview:{
        request_id:'synthetic',scope_type:'account',categories:['account_security'],
        required_confirmation:'DELETE ACCOUNT',ds_wallet_acknowledgement_required:true,
        admin_protected:false,r2_objects_count:0,multipart_uploads_count:0,
      }}});
      return route.abort();
    });
    let i=0;
    for(const [lang,warning] of [['en',/not be refunded automatically/],['ja',/自動返金はありません/],['zh-CN',/不会自动退款/]]){
      await p.click('#accountTabPreferences');
      const saved=p.waitForResponse(r=>r.url()===after+'/api/account/display-language' && r.request().method()==='POST');
      await p.selectOption('#accountLanguage select',lang);
      assert.equal((await saved).status(),200);
      await p.click('#accountTabData');
      await p.click('#accountBackupOpen');
      await p.locator('#backupExportFormat').waitFor();
      assert.equal(await p.inputValue('#backupExportFormat'),'encrypted');
      assert(await p.isDisabled('#backupCommitRestoreBtn'));
      assert((await p.innerText('#task29BackupModal')).includes('AES-256-GCM'));
      await p.click('#task29BackupModal [data-task27-close]');
      await p.click('#accountPrivacyOpen');
      await p.locator('#task30PrivacyModal [data-privacy-tab="erasure"],#task30PrivacyModal .task27-status:not([hidden]):not(:empty)').first().waitFor();
      const tab=p.locator('#task30PrivacyModal [data-privacy-tab="erasure"]');
      if (!await tab.isVisible()) throw Error('Privacy did not open: '+(await p.locator('#task30PrivacyModal .task27-status').first().textContent()).slice(0,140));
      await tab.click();
      await p.check('input[name=privacyEraseScope][value=account]');
      await p.click('#task30PrivacyModal [data-privacy-preview]');
      await p.locator('#dsErasureWalletAcknowledgement').waitFor();
      assert.match(await p.innerText('#dsErasureWalletNotice'),warning);
      assert.equal(await p.getAttribute('#privacyConfirmInput','placeholder'),'DELETE ACCOUNT');
      assert.equal(await p.inputValue('#privacyConfirmInput'),'');
      assert(!await p.isChecked('#dsErasureWalletAcknowledgement'));
      await p.fill('#privacyConfirmInput','DELETE ACCOUNT');
      await p.click('#task30PrivacyModal [data-privacy-commit]');
      await p.waitForFunction(()=>document.activeElement.id==='dsErasureWalletAcknowledgement');
      assert.equal(actions.length,++i);
      assert(actions.every(x=>x.endsWith('/preview')));
      await p.screenshot({path:'.wrangler/task45/erasure-'+lang+'.png'});
      await p.click('#task30PrivacyModal [data-task27-close]');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS backup defaults and mock account erasure preview in three languages. No commit.');
  }finally{await browser.close()}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK29_BACKUP_ENABLED:'true',TASK30_PRIVACY_ENABLED:'true'})});
