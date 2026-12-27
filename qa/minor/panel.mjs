import {chromium} from 'playwright';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {capture,deliver} from '../../extensions/aeris-ds/bridge.mjs';
import {readDeepSeek} from '../../extensions/aeris-ds/deepseek.mjs';
import {readFile} from 'node:fs/promises';

const folder=resolve(process.env.PACKAGE_DIR || 'extensions/aeris-ds');
const manifest=JSON.parse(await readFile(folder+'/manifest.json','utf8'));
assert.equal(manifest.manifest_version,3);
assert.deepEqual(manifest.permissions,['sidePanel','activeTab','scripting']);
assert.equal(manifest.host_permissions,undefined);
assert.equal(manifest.content_scripts,undefined);
const ctx=await chromium.launchPersistentContext('',{
  channel:process.argv[2]||'chromium',headless:true,
  args:['--disable-extensions-except='+folder,'--load-extension='+folder]
});
try {
  const errors=[];
  const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:10000});
  const page=await ctx.newPage();
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',e=>{if(['error','warning'].includes(e.type()))errors.push(e.text())});
  await page.setViewportSize({width:340,height:840});
  await page.goto(new URL('panel.html',worker.url()).href);
  assert.equal(await page.title(),'Aeris × DS');
  assert.equal(await page.evaluate(async()=> (await chrome.sidePanel.getOptions({})).path),'panel.html');
  await page.evaluate(()=>localStorage.setItem('favorites',JSON.stringify(['旧收藏'])));
  await page.reload();
  await page.selectOption('#favorites','0');
  assert.equal(await page.inputValue('#prompt'),'旧收藏');
  assert.equal(await page.evaluate(()=>localStorage.getItem('favorites')),null);
  await page.fill('#prompt','提取日期');
  await page.click('#save');
  await page.locator('#status').filter({hasText:'已收藏到本机'}).waitFor();
  assert.ok(await page.evaluate(async()=>{
    const db=await new Promise(resolve=>{const r=indexedDB.open('aeris-panel');r.onsuccess=()=>resolve(r.result);});
    const row=await new Promise(resolve=>{const r=db.transaction('local').objectStore('local').get('favorites');r.onsuccess=()=>resolve(r.result);});
    db.close();
    return row.key.extractable===false && row.key.algorithm.name==='AES-GCM' && row.iv.length===12 &&
      !new TextDecoder().decode(row.box).includes('提取日期');
  }));
  await page.reload();
  await page.selectOption('#favorites','0');
  assert.equal(await page.inputValue('#prompt'),'提取日期');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.fill('#body','只在本机');
  const download=page.waitForEvent('download');
  await page.click('#export');
  assert.match(await readFile(await (await download).path(),'utf8'),/只在本机/);
  if(process.env.PANEL_SCREEN)await page.screenshot({path:process.env.PANEL_SCREEN,fullPage:true});
  const source=await ctx.newPage();
  await source.route('https://fixture.invalid/**',r=>r.fulfill({contentType:'text/html',body:
    '<title>Demo</title><main><p>Visible</p><form>PRIVATE</form><div hidden>hidden</div><b style="opacity:0">secret</b><textarea>PRIVATE</textarea></main>'}));
  await source.goto('https://fixture.invalid/post?a=1#secret');
  assert.deepEqual(await source.evaluate(capture,'article'),{title:'Demo',url:'https://fixture.invalid/post',text:'Visible'});
  assert.equal((await source.evaluate(capture,'link')).text,'');
  await source.evaluate(()=>getSelection().selectAllChildren(document.querySelector('p')));
  assert.equal((await source.evaluate(capture,'selection')).text,'Visible');
  await source.evaluate(()=>document.querySelector('textarea').select());
  assert.equal(await source.evaluate(capture,'selection'),null);
  const payload={kind:'draft',origin:'https://ds.thewyj.uk',text:'draft'};
  assert.equal(await source.evaluate(deliver,payload),'wrong');
  await source.route('https://ds.thewyj.uk/**',r=>r.fulfill({contentType:'text/html',body:'<form id="chat-composer"><textarea id="draft"></textarea></form>'}));
  await source.goto(payload.origin);
  assert.equal(await source.evaluate(deliver,payload),'ok');
  assert.equal(await source.evaluate(deliver,{...payload,text:'overwrite'}),'occupied');
  assert.equal(await source.inputValue('#draft'),'draft');
  assert.equal(await source.evaluate(readDeepSeek),null);
  await source.setContent('<div data-chat-message="m"><article class="user-message"><div class="user-bubble">Question</div></article>'+
    '<article class="assistant-message"><details open><div class="ds-markdown">thinking</div></details>'+
    '<div class="ds-markdown"><strong>answer</strong><button>copy</button></div>'+
    '<details open><section class="chat-earlier-reply"><div class="ds-markdown">previous</div></section></details></article></div>');
  const fromDS=await source.evaluate(readDeepSeek,"ds");
  assert.deepEqual(fromDS.messages,[{role:"user",text:"Question"},{role:"assistant",text:"**answer**"}]);
  await source.route("https://chat.deepseek.com/**",r=>r.fulfill({contentType:'text/html',body:
    '<title>Test</title><div class="ds-message">one<button>copy</button></div><div class="ds-message"><div class="ds-markdown"><strong>two</strong><span hidden>hidden</span></div></div>'}));
  await source.goto('https://chat.deepseek.com/a/chat/test');
  const data=await source.evaluate(readDeepSeek);
  assert.equal(await source.evaluate(readDeepSeek,"ds"),null);
  assert.deepEqual(data.messages,[{role:"user",text:"one"},{role:"assistant",text:"**two**"}]);
  await page.bringToFront();
  await page.click("#chat");
  await page.setInputFiles("#file",{name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(data))});
  await page.locator("#turns article").last().waitFor();
  await page.locator("#turns input").last().uncheck();
  const json=page.waitForEvent('download');
  await page.click("#json");
  const chat=JSON.parse(await readFile(await (await json).path(),'utf8'));
  assert.equal(chat.messages.length,1);
  assert.equal(chat.messages[0].fragments[0].content,"one");
  await page.click("#all");
  // Keep the host clipboard untouched, including when testing the denial path.
  const beforeCopy=ctx.pages().map(p=>p.url());
  await page.evaluate(()=>{
    Object.defineProperty(navigator,"clipboard",{value:{writeText:async text=>{window.copied=text;}}});
  });
  await page.click("#copyContext");
  assert.equal(await page.evaluate(()=>window.copied),"## 用户\n\none\n\n## 助手\n\n**two**");
  await page.locator("#turns input").first().uncheck();
  await page.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error("denied")};});
  await page.click("#copyContext");
  assert.equal(await page.inputValue("#manualCopy"),"## 助手\n\n**two**");
  await page.click("#all");
  assert.equal(await page.isVisible("#manualCopy"),false);
  assert.deepEqual(ctx.pages().map(p=>p.url()),beforeCopy);
  await page.emulateMedia({colorScheme:"dark"});
  if(process.env.CHAT_SCREEN)await page.screenshot({path:process.env.CHAT_SCREEN,fullPage:true});
  const load=async raw=>{
    await page.setInputFiles("#file",{name:"mixed.json",mimeType:"application/json",buffer:Buffer.from(raw)});
    await page.locator('#batch').waitFor();
  };
  const noText={messages:[{role:"user",text:""}]};
  const broken={current_node:"wrong",mapping:{}};
  await load(JSON.stringify([noText,data,broken,{unknown:true},{...data,title:"next"}]));
  assert.equal(await page.innerText("#summary"),"本地解析成功 2 · 跳过 2 · 失败 1");
  await page.click("#reasons summary");
  assert.equal(await page.locator("#reasons li").count(),3);
  await page.selectOption("#sessions","1");
  assert.equal(await page.inputValue("#subject"),"next");
  if(process.env.BATCH_SCREEN)await page.screenshot({path:process.env.BATCH_SCREEN,fullPage:true});
  await load(JSON.stringify([noText,broken]));
  assert.equal(await page.innerText("#summary"),"本地解析成功 0 · 跳过 1 · 失败 1");
  assert.equal(await page.isVisible("#review"),false);
  await load("{");
  assert.match(await page.innerText("#status"),/无法解析 JSON/);
  await page.click("#reset");
  assert.equal(await page.locator("#turns article").count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS',process.argv[2]||'chromium', 'MV3, panel, prompts, MD, visible capture, origin, draft, batch isolation and copy');
} finally {await ctx.close()}
