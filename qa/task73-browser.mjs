import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {chromium} from 'playwright';
import {withLocalApp} from './task40/browser-local.mjs';

await withLocalApp(async ({after,db,password,errors,env})=>{
  const out='.wrangler/task73';
  await mkdir(out,{recursive:true});
  const issuer='http://localhost:8787',target='http://localhost:8788',client='test73';
  const token=()=>randomBytes(32).toString('base64url');
  Object.assign(env,{TASK73_LIFECYCLE:'1',TASK73_SCAN:'1',TASK73_REMINDERS:'1',TASK73_AUTOMATIC:'1',TASK30_PRIVACY_ENABLED:'true',CLOUD_FOUNDATION_ENABLED:'true',
    AERIS_DS_SSO_ISSUER:issuer,AERIS_DS_SSO_ORIGIN:target,AERIS_DS_SSO_CLIENT_ID:client,
    AERIS_DS_SSO_CLIENT_SECRET:token(),DS_ACCOUNT_ERASURE_SECRET:token()});
  await db.exec("UPDATE task73_control SET enabled=1; UPDATE task25_feature_flags SET enabled=1,kill_switch=0 WHERE flag_key='task30_privacy_v1'");
  await db.prepare(`INSERT INTO aeris_ds_sso_grants (grant_id, issuer, client_id, redirect_uri, user_id,
    session_digest, session_version, security_version, terms_version, privacy_version, security_policy_version, issued_at, expires_at)
    VALUES (?, ?, ?, ?, 't40base','fixture', 1, 1, 'fixture', 'fixture', 'fixture', 1, 2)`).bind(token(),issuer,client,target).run();
  const original=globalThis.fetch;
  globalThis.fetch=async(url,options)=>{
    if(String(url)===target+'/api/internal/aeris-account-erasure/wallet-status/v1') {
      return Response.json({requiresAcknowledgement:true,walletRevision:token(),paid:'2400001',gift:'100000',blocked:false,protected:false});
    }
    if(new URL(url.url||url).origin===new URL(after).origin)return original(url,options);
    throw Error('Unexpected external request');
  };
  const browser=await chromium.launch({channel:'msedge'});
  try {
    for (const width of [390,1366]) for (const colorScheme of ['light','dark']) {
      const page=await browser.newPage({colorScheme,viewport:{width,height:900},hasTouch:width<500,serviceWorkers:'block'});
      page.setDefaultTimeout(15000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(after).origin?r.continue():r.abort());
      await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
      await page.goto(after+'/login');
      await page.fill('#usernameInput','t40base');
      await page.fill('#secretInput',password);
      await page.click('#loginSubmitBtn');
      await page.locator('#dashboardGreeting').filter({hasText:'t40base'}).waitFor();
      for (const [lang,word,split] of [['zh-CN','预计注销','实付余额'],['en','Estimated closure','Paid balance'],['ja','削除予定日','支払い済み残高']]){
        await page.goto(after+'/account');
        await page.locator('#accountTabData').waitFor();
        if (await page.locator('html').getAttribute('lang')!==lang) {
          const done=page.waitForResponse(r=>r.url().endsWith('/api/account/display-language') && r.request().method()==='POST');
          await page.locator('#sidebarLanguage select').evaluate((s,value)=>{
            s.value=value;s.dispatchEvent(new Event('change',{bubbles:true}));
          },lang);
          assert.equal((await done).status(),200);
        }
        await page.click('#accountTabData');
        await page.click('#accountPrivacyOpen');
        await page.locator('#accountLifecycle').filter({hasText:word}).waitFor();
        assert.match(await page.locator('#accountLifecycle').innerText(),/180/);
        assert.equal(await page.locator('html').getAttribute('data-theme'),colorScheme);
        await page.locator('#accountLifecycle').scrollIntoViewIfNeeded();
        await page.screenshot({path:out+'/'+colorScheme+'-'+width+'-'+lang+'-schedule.png'});
        await page.click('#task30PrivacyModal [data-privacy-tab="erasure"]');
        await page.click('input[name="privacyEraseScope"][value="account"]');
        await page.click('#task30PrivacyModal [data-privacy-preview]');
        const amount=page.locator('#accountClosureAmounts');
        await amount.filter({hasText:split}).waitFor();
        assert.match(await amount.innerText(),/2\.400001.*0\.100000/);
        await page.fill('#privacyConfirmInput','DELETE ACCOUNT');
        await page.click('#task30PrivacyModal [data-privacy-commit]');
        await page.waitForFunction(()=>document.activeElement.id==='dsErasureWalletAcknowledgement');
        assert.equal(await db.prepare("SELECT deleted FROM task12_users WHERE id='t40base'").first('deleted'),0);
        assert.equal(await page.locator('#task30PrivacyModal .modal-panel').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
        await amount.scrollIntoViewIfNeeded();
        await page.screenshot({path:out+'/'+colorScheme+'-'+width+'-'+lang+'-split.png'});
      }
      env.TASK73_AUTOMATIC='0';
      await page.goto(after+'/account');
      await page.click('#accountTabData');
      await page.click('#accountPrivacyOpen');
      const paused=page.locator('#accountLifecycle');
      await paused.filter({hasText:'自動削除を一時停止'}).waitFor();
      assert.doesNotMatch(await paused.innerText(),/削除予定日/);
      Object.assign(env,{TASK73_SCAN:'1',TASK73_REMINDERS:'1',TASK73_AUTOMATIC:'1'});
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS local settings, three languages, 390/1366, split balances and missing acknowledgement');
  } finally {globalThis.fetch=original;await browser.close();}
},{compareBaseline:false});
