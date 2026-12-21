import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';
import {mkdir} from 'node:fs/promises';
const out='.wrangler/task74';
await mkdir(out,{recursive:true});
await withLocalApp(async({after,db,password,errors,env})=>{
  const t=Date.now();
  await env.WYJ_STORAGE.put('task75/ops/scheduler-v1.json',JSON.stringify({
    schema:'task75.scheduler.v1',observedAt:t,endedAt:t-1000,lastFullAt:t-3000,lastFinanceAt:t-2000,
    nextRunAt:t+360000,exitCode:0,reason:'ok',releases:{aeris:{sha:'a'.repeat(40),run:42,ci:'success',
      deployed:'b'.repeat(40),pages:'success',version:'11111111-2222-3333-4444-555555555555'}}
  }));
  const browser=await chromium.launch({channel:'msedge'});
  try{
    async function login(username,width){
      const page=await browser.newPage({viewport:{width,height:900},locale:'zh-CN',serviceWorkers:'block',colorScheme:width<500?'dark':'light'});
      page.setDefaultTimeout(22000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('dialog',d=>d.accept());
      await page.route('**/*',r=>new URL(r.request().url()).origin===after?r.continue():r.abort());
      await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
      await page.goto(after+'/login');
      await page.fill('#usernameInput',username);await page.fill('#secretInput',password);
      await page.click('#loginSubmitBtn');await page.locator('#dashboardGreeting').filter({hasText:username}).waitFor();
      return page;
    }
    const p=await login('t40owner',1366);
    const center=p.locator('#adminControlCenter');
    async function wait(route,trigger,expected=200){
      const [response]=await Promise.all([p.waitForResponse(x=>new URL(x.url()).pathname==='/api/admin/v74/'+route),trigger()]);
      assert.equal(response.status(),expected,route+' '+response.status());
      await response.finished();
      console.log(route,response.status());
    }
    await p.goto(after+'/admin');
    const tab=async k=>{
      const section=Object.entries({Overview:['overview'],Growth:['growth'],Storage:['storage'],Ai:['ai'],Recharge:['wallet','orders','ledger','reconciliation','adjustments'],Users:['users','support'],Audit:['config','audit'],Observability:['ops','alerts'],Cost:['finance','expenses'],PublicContent:['moderation']}).find(([,keys])=>keys.includes(k))[0];
      const main=p.locator('#admin'+section+'Tab');
      if(await main.getAttribute('aria-selected')!=='true')await main.click();
      if(!['overview','ai','storage','growth'].includes(k))await center.locator('[data-section="'+k+'"]').click();
    };

    await wait('overview',()=>tab('overview'));
    await center.locator('.ctl-headline').waitFor();
    await center.screenshot({path:out+'/overview.png'});
    for(const [k,path] of Object.entries({wallet:'wallet/overview',orders:'wallet/orders',ledger:'wallet/ledger',reconciliation:'wallet/reconciliation',adjustments:'wallet/adjustments',finance:'finance/analytics',expenses:'finance/expenses',ai:'ai/overview',storage:'storage/overview',growth:'growth/overview',moderation:'moderation/queue',ops:'ops/overview',alerts:'alerts',config:'config',audit:'audit',users:'users'})){
      await wait(path,()=>tab(k));
      await center.locator('.ctl-body > *').first().waitFor();
      assert.ok(await center.evaluate(e=>e.scrollWidth<=e.clientWidth+1),k);
      if(k==='ops'){
        await center.getByText('主线检查与线上提交不同。').waitFor();
        assert.equal(await center.getByText('CI · success · aaaaaaaa').getAttribute('href'),'https://github.com/WYJ0904/thewyj.uk/actions/runs/42');
        await center.getByText('Pages · success · bbbbbbbb · 11111111').waitFor();
        await center.getByText('Pages · 未获取').waitFor();
      }
      if(k==='config'){
        const settings=center.locator('[data-draft^="settings-"]');
        await settings.waitFor();
        assert.equal(await settings.locator('[name="membership.dualLanguageMonthlyCents"]').inputValue(),'2000');
        assert.equal(await settings.locator('[name="ai.openaiGrantHardCapUsd"],[name="storage.expansionStepGb"],[name="security.allowRootDeletion"]').count(),0);
        assert.equal(await settings.locator('[data-search]').count(),32);
        assert.equal(await settings.locator('[name="storage.protectionDays"]').inputValue(),'30');
        assert.equal(await settings.locator('[name="retention.warningDaysBeforeDeletion"]').getAttribute('min'),'7');
        assert.equal(await settings.locator('[name="recharge.memberBonus888Micros"]').inputValue(),'112.00');
      }
      if(k==='audit')await wait('audit/verify',()=>center.locator('.ctl-body button').first().click());
    }
    await wait('alerts',()=>tab('alerts'));
    for(const name of ['telegram','email']){
      const form=center.locator('form[data-channel="'+name+'"]');
      await center.locator('.ctl-fold').filter({has:p.locator('form[data-channel="'+name+'"]')}).locator('summary').first().click();
      assert.equal(await form.locator('[name=enabled]').isChecked(),false);
      await form.locator('[name=recipients]').fill(name==='telegram'?'-123456':'ops@example.com');
      await form.locator('[type=submit]').click();
      await center.locator('dialog input[name=confirm]').check();
      await center.locator('dialog button').last().click();
      await p.fill('#task27Prompt input[name=password]',password);
      await wait('alerts/channels/'+name,()=>p.click('#task27Prompt button[type=submit]'));
      const row=await db.prepare('SELECT enabled,recipients_json FROM task74_alert_channel_configs WHERE channel=?').bind(name).first();
      assert.equal(row.enabled,0);
      assert.deepEqual(JSON.parse(row.recipients_json),[name==='telegram'?'-123456':'ops@example.com']);
    }
    const channel=center.locator('.ctl-fold').filter({has:p.locator('form:not([data-channel]) input[name=escalationMinutes]')});
    await channel.locator('summary').click();
    await channel.locator('input[name=throttleMinutes]').fill('23');
    await channel.locator('button[type=submit]').click();
    const confirm=center.locator('dialog');
    await confirm.locator('input[name=confirm]').check();
    await confirm.locator('button').last().click();
    await p.fill('#task27Prompt input[name=password]',password);
    await wait('alerts/channels/in_app',()=>p.click('#task27Prompt button[type=submit]'));
    assert.equal((await db.prepare("SELECT throttle_minutes FROM task74_alert_channel_configs WHERE channel='in_app'").first()).throttle_minutes,23);
    await wait('users',()=>tab('users'));
    const owner=center.locator('details.ctl-fold').filter({hasText:'t40owner'}).first();
    await owner.locator('summary').first().click();
    await wait('users/t40owner',()=>owner.locator('button').first().click());
    assert.equal(await owner.locator('select[name=action]').count(),0);

    await wait('support-access',()=>tab('support'));
    const form=center.locator('.ctl-body form').first();
    await form.locator('[name=userId]').fill('t40base');
    await form.locator('[name=purpose]').fill('Synthetic diagnostics');
    await form.locator('[name=learning_summary]').check();
    await form.locator('button').click();
    const dialog=center.locator('dialog');
    await dialog.locator('[name=confirm]').check();
    await wait('support-access/request',()=>dialog.locator('button').last().click());
    const user=await login('t40base',390);
    await user.goto(after+'/account');await user.click('#accountTabData');
    const consent=user.locator('#supportConsentCenter');
    await consent.locator('summary').click();
    await consent.getByText('Synthetic diagnostics').waitFor();
    await consent.screenshot({path:out+'/consent.png'});
    const grant=consent.locator('.ctl-record').first();
    await grant.locator('button').first().click();
    await grant.locator('time').waitFor();
    await wait('support-access',()=>tab('support'));
    const g=center.locator('.ctl-fold').first();
    await g.locator('summary').click();
    await g.locator('select[name=scope]').waitFor();
    const gid=(await db.prepare("SELECT id FROM task74_support_grants WHERE user_id='t40base'").first()).id;
    await wait('support-access/'+gid+'/inspect',()=>g.locator('form').filter({has:p.locator('select[name=scope]')}).locator('button[type=submit]').click());
    await grant.locator('button').first().click();
    await consent.locator('article').first().waitFor();
    assert.equal((await db.prepare("SELECT status FROM task74_support_grants WHERE id=?").bind(gid).first()).status,'revoked');
    assert.deepEqual(errors,[]);
    console.log('PASS signed-in admin, support approval, inspection, revocation and audit');
  }finally{await browser.close();}
},{compareBaseline:false});
