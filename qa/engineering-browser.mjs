import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';

const browser=await chromium.launch({channel:'msedge'});
const page=await browser.newPage({viewport:{width:390,height:820},locale:'zh-CN'});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.setDefaultTimeout(6000);
const js=path.resolve('js');
const wave=Buffer.alloc(32044);
wave.write('RIFF');wave.writeUInt32LE(wave.length-8,4);wave.write('WAVEfmt ',8);
wave.writeUInt32LE(16,16);wave.writeUInt16LE(1,20);wave.writeUInt16LE(1,22);
wave.writeUInt32LE(8000,24);wave.writeUInt32LE(16000,28);wave.writeUInt16LE(2,32);
wave.writeUInt16LE(16,34);wave.write('data',36);wave.writeUInt32LE(wave.length-44,40);
let calls=0;
await page.route('**/*',async route=>{
  const u=new URL(route.request().url()),file=path.resolve('.'+u.pathname);
  if(u.origin!=='https://qa.invalid')return route.abort();
  if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<html lang="zh-CN"><div id="samples"></div><button id="openListening"></button><div id="studyView" class="active"><div id="learningDiagnosis"></div></div><div id="knowledgeDocumentList"></div></html>'});
  if(u.pathname==='/api/tts'){calls++;return route.fulfill({contentType:'audio/wav',body:wave});}
  if(file.startsWith(js+path.sep)&&file.endsWith('.js'))return route.fulfill({contentType:'application/javascript',body:await readFile(file)});
  return route.abort();
});
const wanted=process.argv.slice(2);
const run=n=>!wanted.length||wanted.includes(n);
try{
  await page.goto('https://qa.invalid/');
  const l=selector=>page.locator(selector);
  if(run('76')){
    await page.evaluate(async()=>{
      const {renderSamples}=await import('/js/core/public-trial.js');
      renderSamples(document.querySelector('#samples'),[{id:'l',level:'A',title:'demo',blocks:[],questions:[{id:'q',prompt:'question',explanation:'<b>reason</b>'}]}],{l:{total:1,results:{q:false}}},()=>true);
    });
    await l('#samples summary').click();
    assert.match(await l('#samples form [role=status]').innerText(),/<b>reason<\/b>/);
    assert.equal(await l('#samples b').count(),0);
    console.log('76 restored feedback, text only');
  }
  if(run('80')){
    await page.evaluate(async()=>{
      const {mountStudyCards}=await import('/js/knowledge/app.js');
      mountStudyCards({access:{languages:['english']},docs:[{id:'d',title:'D',status:'indexed'}],api:async()=>({cards:[{id:'a',front:'hello',back:'world',kind:'word',title:'D',quote:'test',page:1,paragraph:1}]}),current:()=>true});
    });
    await l('#knowledgeStudyCards summary').click();
    await l('.study-files input').check();
    await l('[data-study=preview]').click();
    await l('.study-card input').check();
    await l('[data-field=front]').fill('my edit');
    await l('[data-study=remove]').click();
    await l('[data-study=undoRemove]').click();
    assert.equal(await l('[data-field=front]').inputValue(),'my edit');
    assert.ok(await l('.study-card input').isChecked());
    console.log('80 undo restores edits and selection');
  }
  if(run('81')){
    await page.evaluate(async()=>{
      const {installListening}=await import('/js/language/listening.js');
      installListening({account:{id:'a',shadowing:{speech:true}},session:'qa'},()=> 'english').sync();
    });
    await l('#openListening').click();
    const media=id=>l('[data-l='+id+']');
    await media('repeat').check();await media('play').click();await media('pause').click();
    assert.equal(await media('pause').innerText(),'继续播放');
    await media('pause').click();
    await page.waitForFunction(()=>document.querySelector('[data-l=progress]').value>0.65);
    await page.waitForFunction(()=>document.querySelector('[data-l=progress]').value<0.3);
    assert.equal(calls,1);
    await media('close').click();
    console.log('81 pause, resume, loop with one synthetic audio response');
  }
  if(run('82')){
    await page.evaluate(async()=>{
      const {createDiagnosis}=await import('/js/language/diagnosis.js');
      window.reads=[];
      createDiagnosis({state:{account:{id:'a'},quizLanguage:'english'},apiGet:async u=>{
        reads.push(u);return {enabled:true,stats:{language:'english',attempts:2,errors:0,reviews:1,weak:[],topics:1,total:2},history:[],model:{id:'demo',name:'QA'}};
      }})();
    });
    const pick=l('#learningDiagnosis select');
    await pick.first().selectOption('7');
    await pick.last().selectOption('spelling');
    assert.match(await page.evaluate(()=>reads.at(-1)),/days=7&skill=spelling/);
    assert.doesNotMatch(await l('#learningDiagnosis').innerText(),/QA|\{n\}/);
    console.log('82 combined filter, no generation');
  }
  if(run('83')){
    await page.evaluate(async()=>{
      const {billDialog}=await import('/js/finance/bill-dialog.js');
      billDialog({owner:{accountId:'demo',controller:new AbortController(),store:{transactions:{},categories:{}}},live:()=>true,done:()=>{}});
    });
    const b=id=>l('[data-b='+id+']');
    const row='2026-12-17 08:30:24,Demo,支出,¥12.34,支付成功,';
    const csv='微信支付账单\r\n交易时间,交易对方,收/支,金额(元),当前状态,交易单号\r\n'+['123456781','123456782','123456782'].map(id=>row+id).join('\r\n');
    await b('csv').setInputFiles({name:'demo.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
    await b('currency').selectOption('CNY');await b('review').click();
    await b('similar').click();
    assert.match(await b('status').innerText(),/已排除 1.*复核 1/);
    assert.equal(await b('save').isVisible(),false);
    assert.equal(await l('#billImport input[type=checkbox]:visible').count(),1);
    await b('similar').click();
    assert.equal(await l('#billImport input[type=checkbox]:checked').count(),1);
    assert.ok(await b('save').isVisible());
    console.log('83 duplicates excluded, similar unchecked, no hidden selection commit');
  }
  if(run('76-retry')){
    const asks=[];
    await page.route('**/api/trial76/*',async route=>{
      const endpoint=route.request().url().split('/').at(-1);
      if(endpoint==='ask'){
        asks.push(route.request().postDataJSON());
        if(asks.length===1)return route.abort('connectionreset');
      }
      const payload={session:{enabled:true,ai:true},lessons:{lessons:[]},profile:{profile:{quiz:{},history:[]}},ask:{answer:'ok'}};
      await route.fulfill({json:payload[endpoint]});
    });
    await page.evaluate(async()=>{
      document.body.insertAdjacentHTML('beforeend','<div id="trialPage"><header class="trial-header"></header><div class="trial-tool-tabs"></div><footer class="trial-footer"></footer></div>');
      const {guestTools}=await import('/js/core/public-trial.js');
      await guestTools({state:{}}).show();
    });
    const ask=l('#trial76Ask button');
    await l('#trial76Ask textarea').fill('sample');
    await ask.click();await ask.click();
    await l('#trial76 [aria-live]').filter({hasText:'ok'}).waitFor();
    assert.equal(asks.length,2);
    assert.deepEqual(asks[0],asks[1]);
    await l('#trial76Ask textarea').fill('other');
    await ask.click();
    await page.waitForFunction(()=>!document.querySelector('#trial76Ask button').disabled);
    assert.notEqual(asks[1].id,asks[2].id);
    console.log('76 transport retry reuses operation, new question gets new ID');
  }
  if(run('80-version')){
    await page.evaluate(async()=>{
      const {mountStudyCards}=await import('/js/knowledge/app.js');
      window.mountDraft=(version,access=['english'])=>mountStudyCards({
        access:{languages:access},preserveDraft:true,current:()=>true,
        docs:[{id:'d',title:'D',file_id:'f',status:'indexed',indexed_at:version}],
        api:async(_,p)=>({more:p.offset===0,cards:[{id:'card'+p.offset,front:p.offset?'ＥＤＩＴ':'old',back:'same',kind:'word',title:'D',quote:'test',page:1,paragraph:1}]})
      });
      mountDraft('v1');
    });
    await l('#knowledgeStudyCards summary').click();
    await l('.study-files input').check();
    await l('[data-study=preview]').click();
    await l('[data-field=front]').fill('edit');
    await l('.study-card input').check();
    await page.evaluate(()=>mountDraft('v1'));
    assert.equal(await l('[data-field=front]').inputValue(),'edit');
    assert.equal(await l('.study-card input').isChecked(),true);
    await l('[data-study=next]').click();
    assert.match(await l('[data-study-note]').innerText(),/第 1 页第 1 张/);
    await page.evaluate(()=>mountDraft('v2'));
    assert.equal(await l('.study-card').count(),0);
    assert.equal(await l('.study-files input').isChecked(),false);
    console.log('80 same-index edit retained, cross-page match shown, replaced source removed');
  }
  if(run('83a')){
    await page.evaluate(async()=>{
      const {mountOfflineClips}=await import('/js/knowledge/clip.js');
      const envelope=await import('/js/account/backup-envelope.js');
      const schema='aeris.clip.local.v1',manifest=['one','two'];
      const hash=async value=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))))].map(v=>v.toString(16).padStart(2,'0')).join('');
      localStorage.setItem('wyjAccountSession','example');
      localStorage.setItem('wyjAccountCache',JSON.stringify({id:'a'}));
      const encrypted=await envelope.clientEncryptEnvelope({
        schema_version:schema,created_at:new Date().toISOString(),
        account_binding:{account_id_sha256:await hash([schema,'a','example'])},
        manifest,manifest_sha256:await hash(manifest),
        clips:[{id:'one',text:'ＡＢＣ <script>sample</script>'},{id:'two',text:'別の文章'}]
      },'offline-demo-pass');
      localStorage.setItem('kb.clip.offline.v1',JSON.stringify({encrypted,manifest}));
      Object.defineProperty(navigator,'onLine',{value:false});
      const recovery=document.createElement('aside');
      recovery.innerHTML='<div class="session-recovery-card"></div>';document.body.append(recovery);
      await mountOfflineClips(recovery,async()=>envelope);
    });
    const panel=l('#offlineClips');
    await panel.locator('[type=password]').fill('offline-demo-pass');
    await panel.locator('button').click();
    const search=panel.locator('[type=search]');
    await search.fill('abc');
    assert.equal(await panel.locator('[role=status]').innerText(),'ＡＢＣ <script>sample</script>');
    assert.equal(await panel.locator('script').count(),0);
    await search.fill('別の');
    assert.equal(await panel.locator('[role=status]').innerText(),'別の文章');
    await panel.locator('button').click();
    assert.equal(await search.inputValue(),'');
    assert.equal(await panel.locator('[role=status]').textContent(),'');
    await page.evaluate(()=>window.dispatchEvent(new Event('online')));
    assert.equal(await panel.count(),0);
    console.log('83a offline encrypted search, escaped text, lock and reconnect');
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
