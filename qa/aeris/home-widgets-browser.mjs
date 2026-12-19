import {ASSET_RELEASE} from '../asset-release.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {openPage} from '../../local-backend/browser_harness.mjs';
const baseUrl=process.env.WYJ_TEST_BASE||'http://127.0.0.1:8894';assert.equal(new URL(baseUrl).hostname,'127.0.0.1');
const p=await openPage({cdpUrl:process.env.WYJ_CDP_URL||'http://127.0.0.1:9225',baseUrl,width:1366,height:1000,mobile:false});
const result={};
const ready="!document.getElementById('entryScreen')&&!document.querySelector('#publicHome').classList.contains('hidden')";
try {
 await p.navigate('/');await p.waitFor(ready);assert.equal(await p.evaluate("document.querySelector('#publicHomeTitle').textContent.trim()"),'Aeris');
 assert.equal(await p.evaluate("document.querySelectorAll('.hero-scene-card,#publicBentoWall .bento-tile').length"),0,'V6.3 Phase 1 removes legacy tilted hero cards and bento wall cleanly');
 assert.equal(await p.evaluate("document.querySelector('#v3Sidebar [data-v3-nav=home]')?.getAttribute('aria-current')"),'page');
 await p.click('#publicLoginBtn');await p.waitFor("location.pathname==='/login'");await p.setFields({'#usernameInput':process.env.WYJ_TEST_ADMIN_USER||'wyj','#secretInput':process.env.WYJ_TEST_ADMIN_SECRET});await p.click('#loginSubmitBtn');await p.waitFor(ready+"&&document.querySelector('#publicHome').dataset.sessionMode==='authenticated'",30000);
 await p.waitFor('Boolean(window.state?.account?.id)');
 assert.equal(await p.evaluate("document.querySelector('#authHomeLauncher').hidden"),false);
 assert.equal(await p.evaluate("document.querySelectorAll('#personalFloatingCards,#floatingCardTemplate,#homeWidgetEditor,.hero-scene-card,[data-widget-drag]').length"),0);
 assert.equal(await p.evaluate("document.querySelectorAll('#workspaceBentoGrid [data-workspace-card]').length"),8);
 assert.equal(await p.evaluate("performance.getEntriesByType('resource').some(r=>new URL(r.name).pathname==='/js/core/home-floating.js')"),false);
 // Verify the workspace controller and per-account preference contract.
 result.layoutModule=await p.evaluate(`(async()=>{const m=await import('/js/core/home-widgets.js?release=${ASSET_RELEASE}');const ctrl=m.createHomeWidgets({root:document.querySelector('#publicHome'),accountId:()=>'QA-A',navigate:()=>{}});ctrl.render({});const snap=ctrl.snapshot();ctrl.dispose();return {hasVersion:snap.version===m.HOME_WIDGET_VERSION,keyA:m.homeWidgetStorageKey('a'),keyB:m.homeWidgetStorageKey('b')};})()`);
 assert.equal(result.layoutModule.hasVersion,true);
 assert.notEqual(result.layoutModule.keyA,result.layoutModule.keyB);
 await p.navigate('/?native-navigation=1');await p.waitFor(ready+'&&!!window.WYJAndroidNavigation');
 await p.evaluate("window.__homeContinuity='retained';WYJAndroidNavigation.navigate('/tools')");await p.waitFor("location.pathname==='/tools'");await p.evaluate("WYJAndroidNavigation.navigate('/')");await p.waitFor(ready);assert.equal(await p.evaluate('__homeContinuity'),'retained');
 await p.evaluate("document.querySelector('#accountMenu').open=true");await p.click('#logoutBtn');await p.waitFor("document.querySelector('#publicHome').dataset.sessionMode==='guest'");
 assert.deepEqual(p.runtimeErrors,[]);
 Object.assign(result,{pass:true,i03CleanHome:true,accountContinuity:true,layoutMathPreserved:true,errors:p.runtimeErrors});
 const out=path.resolve(process.env.HOME_WIDGET_OUTPUT||'artifacts/aeris-home/widget-browser.json');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify({pass:true,i03CleanHome:true,layoutMathPreserved:true}));
}finally{await p.close();}
