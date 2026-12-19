import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ready} from './owned-browser.mjs';
export async function verifyPublication(p,origin,routes){
 const results=[];
 const newest={
   title:{
     'zh-CN':'Aeris V6.3 — 工作台与移动导航',
     en:'Aeris V6.3 — Dashboard and mobile navigation',
     ja:'Aeris V6.3 — ダッシュボードとモバイルナビ',
   },
   version:'v2026.12.19.4',
   date:'2026-12-19',
   build:'changelog-2026-12-19-aeris-hotfix-66',
 };
 const history=[
   "changelog-2026-12-19-aeris-workspace-grid",
   "changelog-2026-12-19-aeris-workspaces",
   "changelog-2026-12-19-aeris-motion",
   "changelog-2026-12-15-aeris-public-profile-blog",
   "changelog-2026-12-15-aeris-curriculum-remediation",
   "changelog-2026-12-14-aeris-curriculum-word",
   "changelog-2026-12-14-aeris-knowledge-rag",
   "changelog-2026-12-14-aeris-knowledge-fts",
   "changelog-2026-12-14-aeris-developer-api",
   "changelog-2026-12-13-aeris-public-seo-i18n",
   "changelog-2026-12-13-aeris-moderation44",
   "changelog-2026-12-12-aeris-owner-hotfix",
   "changelog-2026-12-12-aeris-feedback43",
   "changelog-2026-12-12-aeris-launcher-plus",
   "changelog-2026-12-12-aeris-room-files38a",
   "changelog-2026-12-12-aeris-workflow42",
   "changelog-2026-12-12-aeris-pk41",
   "changelog-2026-12-12-aeris-share39",
   "changelog-2026-12-12-aeris-temporary-chat38",
   "changelog-2026-12-12-aeris-study-planner40",
   "changelog-2026-12-12-aeris-task37-dashboard",
   "changelog-2026-12-11-aeris-task36-finalization",
   "changelog-2026-12-07-aeris-v63-five-skill-audit",
   "changelog-2026-12-07-aeris-task35-unified-search",
   "changelog-2026-12-07-aeris-task34-ui-ux-hotfix",
   "changelog-2026-12-07-aeris-task34-notification-center",
   "changelog-2026-12-06-aeris-task33-pwa-offline-recovery",
   "changelog-2026-12-06-aeris-v63-ui-ux-polish",
   "changelog-2026-12-06-aeris-p0-login-persistence",
   "changelog-2026-12-06-aeris-task32-audit",
   "changelog-2026-12-05-aeris-ds-recharge-1.3.44",
   "changelog-2026-12-03-aeris-task32-1.3.43",
   "changelog-2026-12-03-aeris-task31-1.3.42",
   "changelog-2026-11-18-aeris-task30-web-release",
   "changelog-2026-11-18-aeris-task29-web-release",
   "changelog-2026-11-17-aeris-task28-1.3.41",
   "changelog-2026-11-16-aeris-task27-1.3.40",
   "changelog-2026-11-15-aeris-s0-p0-release",
   "changelog-2026-11-09-aeris-p07-web-release"
 ];
 for(const [route,id]of routes){
  await p.send('Page.navigate',{url:origin+route});
  await ready(p,id);
  if(route==='/changelog'){
   await p.waitFor(`document.querySelector('#changelogList > article:first-child h2')?.textContent===(${JSON.stringify(newest.title)})[document.documentElement.lang]`,10000,'new website changelog is latest');
   const latest=await p.evaluate("({version:document.getElementById('changelogCurrentVersion').textContent,date:document.querySelector('#changelogList > article:first-child time').dateTime,build:document.querySelector('#changelogList > article:first-child').id})");
   assert.equal(latest.version,newest.version);
   assert.equal(latest.date,newest.date);
   assert.equal(latest.build,newest.build);
   for(const build of history){
    assert.equal(await p.evaluate(`Boolean(document.getElementById(${JSON.stringify(build)}))`),true,build+' remains in history');
   }
  }
  await p.evaluate("document.getElementById('siteHelpFooter').scrollIntoView({block:'end',behavior:'instant'})");await p.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  const row=await p.evaluate(`(()=>{const f=document.getElementById('siteHelpFooter'),e=document.getElementById('siteHelpEmail'),m=document.getElementById('appShell'),r=f.getBoundingClientRect(),link=e.getBoundingClientRect(),s=getComputedStyle(f);return{route:location.pathname,text:f.textContent.replace(/\\s+/g,' ').trim(),href:e.getAttribute('href'),top:r.top,bottom:r.bottom,width:r.width,height:r.height,center:(r.left+r.right)/2,viewport:{width:innerWidth,height:innerHeight},mainBottom:m.getBoundingClientRect().bottom,linkHeight:link.height,paddingBottom:parseFloat(s.paddingBottom),nestedInMain:!!f.closest('main'),position:s.position,visible:f.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})}})()`);
  if (row.viewport.width >= 981) assert.ok(row.height <= 68, "compact desktop footer " + route);
  assert.ok(Math.abs(row.center - row.viewport.width / 2) <= 1, "footer is centered on the viewport " + route);
  assert.ok(await p.evaluate("document.body.scrollWidth <= document.documentElement.clientWidth + 1"), "footer fits the usable page width " + route);
  assert.equal(row.href,'mailto:support@thewyj.uk');assert.ok(row.text.includes('遇到问题？请联系 support@thewyj.uk'));assert.ok(row.text.includes('回复邮件可能使用其他邮箱地址。'));assert.equal(row.nestedInMain,false);assert.equal(row.position,'static');assert.ok(row.visible&&row.linkHeight>=44);assert.ok(row.paddingBottom>=16);assert.ok(row.top>=row.mainBottom-2,'footer overlaps main content');assert.ok(row.bottom<=row.viewport.height+2,'footer is not reachable at document end');assert.ok(row.width<=row.viewport.width+1,'footer overflows mobile width');results.push(row);
 }
 return results;
}
export async function verifyFooterThemes(p){const rows=[];for(const width of [375,768,1440])for(const theme of ['light','dark']){await p.send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});await p.evaluate(`(()=>{document.documentElement.dataset.theme=${JSON.stringify(theme)};document.getElementById('siteHelpFooter').scrollIntoView({block:'end',behavior:'instant'});const nodes=[...document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(e=>e.tabIndex>=0&&!e.disabled&&!e.closest('[inert]')&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}));const i=nodes.findIndex(e=>e.id==='siteHelpEmail');if(i<1)throw Error('footer preceding focus target missing');nodes[i-1].focus();return true;})()`);await p.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await p.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});const focus=await p.evaluate("({active:document.activeElement.id,outline:parseFloat(getComputedStyle(document.activeElement).outlineWidth),focusVisible:document.activeElement.matches(':focus-visible'),overflow:document.documentElement.scrollWidth>innerWidth+1})");assert.equal(focus.active,'siteHelpEmail');assert.ok(focus.focusVisible&&focus.outline>=2,JSON.stringify({width,theme,focus}));assert.equal(focus.overflow,false);await p.evaluate(await readFile('qa/p07-f/vendor/axe.min.js','utf8'));const axe=await p.evaluate("axe.run(document.getElementById('siteHelpFooter')).then(r=>({violations:r.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)})),incomplete:r.incomplete.map(v=>v.id)}))");assert.deepEqual(axe.violations,[],'footer axe '+width+' '+theme);rows.push({width,theme,focus,axe});}return rows;}
