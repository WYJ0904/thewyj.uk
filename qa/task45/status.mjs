import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {withLocalApp} from '../task40/browser-local.mjs';

await withLocalApp(async({after,errors})=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},serviceWorkers:'block'});
    p.setDefaultTimeout(12000);
    p.on('pageerror',e=>errors.push(e.message));
    let loads=0,mode='healthy';
    await p.route('**/api/observability/public',async route=>{
      loads++;
      if(mode==='error')return route.fulfill({status:503,json:{error:'internal synthetic failure'}});
      return route.fulfill({json:{
        overall_status:mode==='healthy'?'operational':'degraded',
        checked_at:'2026-12-13T00:30:00Z',slos_1h:{auth_sso_success_pct:96.25},
        components:[{key:'web_api',label:'网页与核心 API',status:'operational'},
          {key:'finance_ai',label:'财务 AI 辅助',status:'paused'},
          {key:'r2_storage',label:'对象存储 (R2)',status:mode==='healthy'?'unconfigured':'degraded',latency_ms:33}],
        active_incidents:mode==='healthy'?[]:[{title:'管理员 <b>原文</b>',opened_at:'2026-12-13T00:00:00Z',severity:'warn'}],
      }});
    });
    const root=p.locator('#publicStatusRoot');
    await p.goto(after+'/status');
    await root.locator('.status-banner-title').waitFor();
    const change=async lang=>p.selectOption('#navLanguage select',lang);
    const initialLoads=loads;
    for(const [lang,title] of [['en','Website and core API'],['ja','ウェブサイトと主要API'],['zh-CN','网页与核心 API']]){
      await change(lang);
      assert((await root.innerText()).includes(title));
      assert.equal(await root.locator('.status-impact').count(),0);
      assert.equal(loads,initialLoads);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await p.screenshot({path:'.wrangler/task45/status-'+lang+'.png',fullPage:true});
    }
    mode='degraded';
    await p.reload();
    await root.locator('.status-impact').waitFor();
    await change('en');
    assert.match(await root.locator('.status-impact').innerText(),/Object storage/);
    assert.doesNotMatch(await root.locator('.status-impact').innerText(),/Ledger AI/);
    assert.equal(await root.locator('b').count(),0);
    assert((await root.innerText()).includes('管理员 <b>原文</b>'));
    mode='error';
    await p.reload();
    await root.locator('.error').waitFor();
    await change('ja');
    assert.match(await root.innerText(),/稼働状況の概要/);
    assert.deepEqual(errors,[]);
    console.log('PASS published status, degraded impact, policy pause, escaped notices, 503 and language switch without refresh');
  }finally{await browser.close()}
},{compareBaseline:false});