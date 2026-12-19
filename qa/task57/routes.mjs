import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openFixture, session } from './session.mjs';

const f = await openFixture(process.cwd());
let browser;
try {
  browser=await chromium.launch({channel:'chrome'});
  const storageState=await session(browser,f,'aeris37a');
  const context=await browser.newContext({storageState,serviceWorkers:'block',viewport:{width:1440,height:960}});
  const p=await context.newPage();
  const errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>requests.push(new URL(r.url()).pathname));
  const css=()=>p.evaluate(()=>[...document.querySelectorAll('link[data-business-style]')].filter(x=>x.sheet).map(x=>x.dataset.businessStyle));
  const navigate=path=>p.evaluate(route=>{
    history.pushState({},'',route);
    dispatchEvent(new PopStateEvent('popstate'));
  },path);
  await p.goto(f.origin+'/admin');
  await p.locator('#authHomeLauncher').waitFor();
  assert.equal(await p.locator('#adminPanel').isVisible(),false);
  assert.ok(!requests.some(path=>path.startsWith('/js/admin/')||path.startsWith('/api/admin/')));
  assert.deepEqual(await css(),[]);
  await p.locator('#homeLauncherSearchBtn').click();
  await p.waitForSelector('#commandPaletteInput');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#commandPaletteModal',{state:'hidden'});
  assert.equal(requests.filter(x=>x==='/js/core/unified-search.js').length,1);
  let release;
  const blocked=new Promise(resolve=>{release=resolve});
  await p.route('**/assets/knowledge.css*',async route=>{await blocked;await route.continue()});
  const requested=p.waitForRequest('**/assets/knowledge.css*');
  await navigate('/knowledge');
  await requested;
  await navigate('/profile');
  await p.waitForSelector('#profileStudioPage');
  release();
  await p.waitForLoadState('networkidle');
  assert.ok(await p.locator('#profileStudioPage').isVisible());
  assert.ok(!await p.locator('#knowledgePage').isVisible());
  assert.ok(!requests.includes('/api/knowledge/overview'));
  await navigate('/curriculum');
  await p.waitForSelector('#curriculumPage');
  await navigate('/knowledge');
  await p.waitForSelector('#knowledgePage');
  assert.deepEqual(await css(),['knowledge','curriculum','profile']);
  await navigate('/u/task57');
  await p.waitForSelector('#publicProfilePage');
  for(const name of ['profile','knowledge','curriculum']){
    assert.equal(requests.filter(x=>x==='/assets/'+name+'.css').length,1);
    assert.equal(requests.filter(x=>x==='/js/'+name+'/app.js').length,1);
  }
  assert.deepEqual(errors,[]);
  console.log('Non-admin access, search, stale CSS, cascaded styles, single import and public reader passed');
} finally {await browser?.close();await f.close()}
