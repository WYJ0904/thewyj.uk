import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync as rawReadFileSync, readdirSync } from 'node:fs';
const readFileSync = (file, encoding) => rawReadFileSync(file, encoding).replace(/\r\n?/g, '\n');
import { translate, LANGUAGES, matchLanguage, formatNumber, formatRelative } from '../../js/core/locale.js';
import { messages } from '../../js/core/messages.js';
import { createLanguagePreference } from '../../js/core/language-preference.js';
import { SUPPORTED_CURRENCIES, currencyDigits, parseMoney, moneyText } from '../../js/finance/money.js';
import { validateAmountText } from '../../js/finance/app.js';
import { formatFinanceMoney } from '../../js/finance/format.js';
import { dayKey, dayState, nextDayStart } from '../../js/language/study-plan.js';

test('locale negotiation skips malformed and unsupported choices', () => {
  for (const [choices, want] of [[['EN-us'],'en'],[['de','JA-JP'],'ja'],[['zh-Hant','en'],'zh-CN'],
    [['en-../','ja-u-'],'zh-CN'],[['ja_JP','en-GB'],'en'],[[], 'zh-CN']]) assert.equal(matchLanguage(choices), want);
});

test('three complete columns, unique ids, matching placeholders, text only, valid plural forms', () => {
  const entry = readFileSync('js/core/messages.js','utf8');
  const sections = [...entry.matchAll(/from "\.\/(messages\/\w+\.js)\?/g)].map(m=>m[1]);
  assert.deepEqual([...sections].sort(), readdirSync('js/core/messages').map(f=>'messages/'+f).sort());
  const source = [...sections.map(f => readFileSync('js/core/'+f,'utf8')),entry].join('\n');
  const ids = [...source.matchAll(/^  '([^']+)': /gm)].map(m => m[1]);
  assert.deepEqual(ids,Object.keys(messages));
  const variables = s => [...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
  for(const [id,entry] of Object.entries(messages)){
    assert.match(id,/^[a-z][\w.]+$/);
    assert.equal(entry.length,3,id);
    const expected = variables(entry[0].other || entry[0]);
    entry.forEach((value,index)=>{
      assert.equal(typeof value,typeof entry[0],id);
      if(typeof value==='object'){
        assert.ok(expected.includes('count'),id);
        assert.deepEqual(Object.keys(value).sort(),new Intl.PluralRules(LANGUAGES[index]).resolvedOptions().pluralCategories.sort(),id);
      }
      for(const text of typeof value==='string'?[value]:Object.values(value)){
        assert.ok(text.trim(),id);
        assert.deepEqual(variables(text),expected,id);
        if(id==='shell.example' || id==='shell.jsonExample'){
          const json=text.slice(text.indexOf('{'));
          assert.equal(json,entry[0].slice(entry[0].indexOf('{')));
          assert.equal(typeof JSON.parse(json),'object');
          assert.doesNotMatch(text,/[<>]/);
        }else assert.doesNotMatch(text.replace(/\{\w+\}/g,''),/[<{}]/,id);
      }
    });
  }
  for (const [,spec] of readFileSync('index.html','utf8').matchAll(/ data-msg="([^"]+)"/g)) {
    for (const binding of spec.split(' ')) {
      const [a,b] = binding.split('=');
      assert.ok(Object.hasOwn(messages,b||a),binding);
      if (b) assert.match(a,/^(?:aria-label|placeholder|title|alt|data-v3-tooltip|data-tab-label|content)$/);
    }
  }
});

test('plural, interpolation, missing locale and parameters',()=>{
  assert.equal(translate(messages,'home.questions',{count:1},'en'),'1 question');
  assert.equal(translate(messages,'home.questions',{count:0},'en'),'0 questions');
  assert.equal(translate(messages,'home.questions',{count:2},'ja'),'2問');
  assert.equal(translate(messages,'nav.login',{},'../../en'),'登录');
  assert.equal(translate({x:['中文',null,'日本語']},'x',{},'en'),'中文');
  assert.throws(()=>translate(messages,'home.questions',{},'ja'),TypeError);
  assert.throws(()=>translate(messages,'home.late',{},'en'),TypeError);
  assert.equal(translate(messages,'home.morning',{name:'{x} <b>'},'en'),'Good morning, {x} <b>.');
});

test('precision, currency, date keys, DST, percent and relative time across three languages',()=>{
  const at = [Date.parse('2026-03-08T05:00Z'),Date.parse('2026-11-01T04:00Z'),Date.parse('2026-12-31T15:59:59Z')];
  for (const lang of LANGUAGES) {
    globalThis.document = {documentElement:{lang}};
    for (const currency of SUPPORTED_CURRENCIES) {
      const digits=currencyDigits(currency);
      for (const minor of [0,1,-1,1234567,-1234567,Number.MAX_SAFE_INTEGER,-Number.MAX_SAFE_INTEGER]) {
        const input=moneyText(minor,currency);
        assert.equal(parseMoney(input,currency),minor);
        const value = formatFinanceMoney(minor,currency);
        assert.equal(value.replace(/\D/g,''),String(Math.abs(minor)).padStart(digits+1,'0'));
        assert.equal(value.includes('-'),minor<0);
        assert.equal(value,new Intl.NumberFormat(lang,{style:'currency',currency,minimumFractionDigits:digits,maximumFractionDigits:digits}).format(input));
      }
    }
    assert.equal(formatNumber(.125,{style:'percent',maximumFractionDigits:1}),'12.5%');
    assert.equal(formatRelative(-1,'day'),new Intl.RelativeTimeFormat(lang,{numeric:'auto'}).format(-1,'day'));
    for(const zone of ['Asia/Hong_Kong','Asia/Tokyo','America/New_York','UTC']) for(const t of at){
      const key=dayKey(t,zone), next=nextDayStart(t,zone);
      assert.equal(dayKey(next-1,zone),key);
      assert.notEqual(dayKey(next,zone),key);
    }
  }
  delete globalThis.document;
});

test('only complete comma groups are accepted in forms, never in the storage parser',()=>{
  assert.equal(validateAmountText('1,234.56','金额','CNY').amountMinor,123456);
  assert.equal(validateAmountText('123,456,789','金额','JPY').amountMinor,123456789);
  assert.throws(()=>parseMoney('1,234.56','CNY'));
  for(const input of ['1,23','1.234,50','0,001','1,234.567','1e3','1 234','-1','12,000,00','1,,000','1,000.','1,000,000,000,000']) {
    assert.equal(validateAmountText(input,'金额','USD').valid,false,input);
  }
  assert.equal(validateAmountText('1,000.00','金额','JPY').valid,false);
});

function device(opts={}) {
  const values = new Map(Object.entries(opts.stored || {}));
  const storage = {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
  const renders=[];
  const client=createLanguagePreference({storage,languages:['en-US'],render:(...r)=>renders.push(r),...opts});
  return {client,values,renders};
}
test('legacy guest and accounts without explicit settings retain Chinese',async()=>{
  const d=device({stored:{vocabAppVersion:'old'},apiGet:async()=>({owner_id:'a',locale:null,revision:0})});
  d.client.account();
  assert.deepEqual(d.renders.at(-1),['zh-CN','']);
  d.client.choose('ja');
  await d.client.account('a');
  assert.equal(d.renders.at(-1)[0],'zh-CN');
  d.client.account();
  assert.equal(d.renders.at(-1)[0],'ja');
});

test('a stale response after account change cannot overwrite a different owner',async()=>{
  const signal=Promise.withResolvers();
  const d=device({apiGet:(_,options)=>signal.promise});
  const task=d.client.account('a');
  d.client.account();
  signal.resolve({owner_id:'a',locale:'ja',revision:8});
  await task;
  assert.deepEqual(d.renders.at(-1),['en','']);
});

test('rapid active choices during a save coalesce without reverting the display',async()=>{
  const saved=Promise.withResolvers(),writes=[];
  const d=device({apiGet:async()=>({owner_id:'a',locale:null,revision:0}),api:async(_,body)=>{
    writes.push(body);
    await saved.promise;
    return {owner_id:'a',locale:body.locale,revision:body.base_revision+1};
  }});
  await d.client.account('a');
  const a=d.client.choose('ja');
  d.client.choose('en');
  saved.resolve();
  await a;
  assert.deepEqual(writes.map(x=>[x.locale,x.base_revision]),[['ja',0],['en',1]]);
  assert.deepEqual(d.renders.at(-1),['en','saved']);
});

test('offline changes survive restart and require confirmation on a stale revision', async()=>{
  let revision=1;
  const apiGet=async()=>({owner_id:'a',locale:'zh-CN',revision});
  const d=device({apiGet,api:async()=>{throw new Error('offline')}});
  await d.client.account('a');
  await d.client.choose('ja');
  assert.deepEqual(d.renders.at(-1),['ja','pending']);
  revision=2;
  const b=device({stored:Object.fromEntries(d.values),apiGet,api:async()=>{throw Object.assign(new Error(),{code:'locale_conflict'})}});
  await b.client.account('a');
  assert.deepEqual(b.renders.at(-1),['ja','conflict']);
  b.client.useRemote();
  assert.deepEqual(b.renders.at(-1),['zh-CN','']);
});

test('tool IDs, labels, help, retired IDs and multilingual aliases remain consistent',async()=>{
  const {TOOLS,searchTools,CATALOG_TOOLS} = await import('../../js/tools/catalog.js');
  const {toolCopy} = await import('../../js/tools/catalog-locales.js');
  assert.deepEqual(Object.keys(toolCopy).sort(),TOOLS.map(tool=>tool.id).sort());
  assert.equal(CATALOG_TOOLS.length,103);
  for(const lang of LANGUAGES){
    globalThis.document = {documentElement:{lang}};
    for(const tool of TOOLS){
      assert.equal(toolCopy[tool.id].length,4);
      assert.ok(tool.name.trim() && tool.description.trim());
      assert.doesNotMatch(tool.name+tool.description,/[<>]/);
      if(lang==='en')assert.doesNotMatch(tool.name+tool.description,/\p{Script=Han}/u);
    }
    for (const query of ['File Transfer','ファイル転送','文件传输']) {
      assert.equal(searchTools(query)[0]?.id,'file-transfer');
    }
    assert.ok(searchTools('JSON').some(t=>t.id==='json-format'));
    assert.ok(!searchTools('临时文件分享').some(t=>t.id==='temporary-file'));
  }
  delete globalThis.document;
});

test('every resource has a caller or belongs to a checked dynamic family',()=>{
  const modules = readdirSync('js',{recursive:true}).filter(f=>f.endsWith('.js')&&f.replaceAll('\\','/')!=='core/messages.js'&&!f.replaceAll('\\','/').startsWith('core/messages/')&&!f.includes('openpgp')).map(f=>'js/'+f);
  const files=['app.js','tools.js','workflows.js','share-entry.js','index.html','functions/_lib/task27-policy.mjs','functions/_lib/task44-cases.mjs',...modules];
  const source=files.map(f=>readFileSync(f,'utf8')).join('\n');
  const dynamic=new Set();
  for(const [group,names] of Object.entries({
    reportField:['title','content','route','tool_id','app_version','browser_info','error_code','feedback_id','admin_note','reply','merged_into_id','query'],
    language:['local','saving','saved','pending','temporary','unavailable','conflict'],
    planDescription:['trial_single_language','dual_language_monthly','japanese_lifetime','finance_monthly','tools_monthly','all_access_monthly','all_access_lifetime','notification_archive_access'],
    theme:['system','light','dark'], home:['morning','noon','afternoon','evening'],
    auth:['length','upper','lower','digit','symbol','maximum','control','common'],
  }))for(const name of names)dynamic.add(group+'.'+name);
  for(const key of dynamic)assert.ok(Object.hasOwn(messages,key),key);
  const server=readFileSync('cloudflare/task38-live.mjs','utf8')+readdirSync('functions/_lib').filter(f=>f.endsWith('.mjs')).map(f=>readFileSync('functions/_lib/'+f,'utf8')).join('\n');
  for(const id of Object.keys(messages)){
    if(dynamic.has(id)||source.includes(id))continue;
    assert.ok(id.startsWith('error.') && server.includes(id.slice(6)),id);
  }
});

test('Android resources share names, positional variables and format types',()=>{
  function entries(dir){
    const src=readFileSync('android/app/src/main/res/'+dir+'/strings.xml','utf8');
    return [...src.matchAll(/<string name="([a-z0-9_]+)">([^<]+)<\/string>/g)].map(([,id,value])=>{
      assert.ok(value.trim(),id);
      return [id,[...value.matchAll(/%\d+\$[ds]/g)].map(m=>m[0]).sort()];
    });
  }
  const base=entries('values');
  assert.equal(base.length,new Set(base.map(([name])=>name)).size);
  for(const dir of ['values-en','values-ja'])assert.deepEqual(entries(dir),base);
});

test('shared native session codes match the web catalog in every locale',()=>{
  const source=readFileSync('android/app/src/main/java/uk/thewyj/app/core/session/SessionMessages.kt','utf8');
  const ids=new Set([...source.matchAll(/R\.string\.session_(\w+)/g)].map(m=>m[1]));
  for(const code of ['invalid_credentials','verification','app_session_revoked','policy_consent_required'])assert.ok(ids.has(code));
  for(const [index,dir] of ['values','values-en','values-ja'].entries()){
    const xml=readFileSync('android/app/src/main/res/'+dir+'/strings.xml','utf8');
    for(const code of ids){
      if(['network_unavailable','invalid_server_response','policy_unavailable'].includes(code)) continue;
      const text=messages['error.'+code][index];
      assert.ok(xml.includes('<string name="session_'+code+'">'+text+'</string>'),code+' '+dir);
    }
  }
});

test('moderation keys have three text-only translations and matching tokens',async()=>{
  const {moderationCopy}=await import('../../js/admin/moderation.js');
  const module=readFileSync('js/admin/moderation.js','utf8');
  for(const [key,values] of Object.entries(moderationCopy)){
    assert.equal(values.length,3,key);
    assert.ok(module.includes("m('"+key+"')")||key==='pairing'||['abuse','cheating','other'].includes(key),key);
    for(const value of values){
      assert.ok(value.trim(),key);
      assert.doesNotMatch(value,/[<>]/,key);
      assert.deepEqual(value.match(/\{\w+\}/g),values[0].match(/\{\w+\}/g),key);
    }
  }
});

test('the legacy capability path keeps local language and never calls a missing route',async()=>{
  let calls=0;
  const d=device({canSync:async()=>false,apiGet:()=>calls++,api:()=>calls++});
  await d.client.account('a');
  await d.client.choose('ja');
  await d.client.account('b');
  assert.equal(d.renders.at(-1)[0],'zh-CN');
  await d.client.account('a');
  assert.deepEqual(d.renders.at(-1),['ja','local']);
  assert.equal(calls,0);
});

test('Module translations cover exact variables without markup',async ctx=>{
  // The room invitation module consumes and strips URL fragments at import.
  globalThis.location = new URL('https://isolated.example/');
  globalThis.document={querySelectorAll:()=>[]};
  ctx.after(()=>{delete globalThis.location;delete globalThis.document});
  const {clipUICopy} = await import('../../js/clipboard/app.js');
  const {transferUICopy} = await import('../../js/transfer/app.js');

  const {battleCopy} = await import('../../js/language/pk.js');
  const {ruleCopy} = await import('../../js/tools/workflow-rule.js');
  const {automationCopy} = await import('../../js/tools/workflow-automation.js');
  for(const [name,catalog,source] of [
    ['room',(await import('../../js/tools/room.js')).roomCopy,'js/tools/room.js'],
    ['media',(await import('../../js/tools/room-media.js')).mediaCopy,'js/tools/room-media.js'],
    ['roomClient',(await import('../../js/tools/room-client.js')).roomClientCopy,'js/tools/room-client.js'],
    ['roomStorage',(await import('../../js/tools/room-store.js')).roomStorageCopy,'js/tools/room-store.js'],
    ['roomCrypto',(await import('../../js/tools/room-crypto.js')).roomCryptoCopy,'js/tools/room-crypto.js'],
    ['dataUI',(await import('../../js/account/security-center.js')).dataUICopy,'js/account/security-center.js'],
    ['security',(await import('../../js/account/security-center.js')).securityCopy,'js/account/security-center.js'],
    ['flag',(await import('../../js/core/feature-console.js')).flagCopy,'js/core/feature-console.js'],
    ['service',(await import('../../js/core/observability.js')).serviceCopy,'js/core/observability.js'],
    ['cost',(await import('../../js/admin/cost-control.js')).costCopy,'js/admin/cost-control.js'],
    ['mail',(await import('../../js/admin/formatters.js')).mailCopy,'js/admin/formatters.js'],
    ['moneyUI',(await import('../../js/finance/app.js')).moneyUICopy,'js/finance/app.js'],
    ['advice',(await import('../../js/finance/ai-assistance.js')).adviceCopy,'js/finance/ai-assistance.js'],
    ['candidate',(await import('../../js/finance/candidates.js')).candidateCopy,'js/finance/candidates.js'],
    ['battle', battleCopy,'js/language/pk.js'],
    ['rule',ruleCopy,'js/tools/workflow-rule.js'],
    ['automation',automationCopy,'js/tools/workflow-automation.js'],
    ['clipUI',clipUICopy,'js/clipboard/app.js'],['transferUI',transferUICopy,'js/transfer/app.js']]){
    const parts = {
      roomClient: ['js/tools/room-files.js'],
      security: ['js/account/security-copy.js','js/account/backup-envelope.js'],
      dataUI: ['js/account/security-copy.js','js/account/backup-envelope.js'],
      moneyUI: ['js/finance/ledger-model.js'],
    };
    const code=[source,...(parts[name]||[])].map(f=>readFileSync(f,'utf8')).join('\n');
    const declared=code.split('export const '+name+'Copy = {')[1].split('\n};')[0];
    assert.deepEqual([...declared.matchAll(/^  '([^']+)': /gm)].map(m=>m[1]),Object.keys(catalog));
    for(const [id,entry] of Object.entries(catalog)){
      assert.equal(entry.length,3,id);
      if (name==='service' && ['web_api','d1_storage','r2_storage','finance_sync','file_transfer','auth_sso','finance_ai'].includes(id)){
        const service=readFileSync('functions/_lib/task31-service.mjs','utf8');
        assert.ok(service.includes('key: "'+id+'", label: "'+entry[0]+'"'),id);
      }else if(name==='advice' && ['food','transport','shopping','housing','health','education','entertainment','income','transfer','refund','other'].includes(id)){
        assert.ok(code.includes("'"+id+"'") && code.includes("ui('advice.' + checked.advice.category)"),id);
      }else assert.ok(code.includes(name+'.'+id),id);
      for(const value of entry){
        assert.ok(value.trim(),id);
        assert.doesNotMatch(value,/</);
        assert.deepEqual((value.match(/\{\w+\}/g)||[]).sort(),(entry[0].match(/\{\w+\}/g)||[]).sort(),id);
      }
    }
  }
});

test('workflow resources have unique ids, callers and matching plain text parameters',()=>{
  const code=["js/tools/workflow-runner.js", "workflows.js","js/tools/workflow-edges.js","js/tools/workflow-io.js"].map(f=>readFileSync(f,'utf8')).join('\n');
  const section=code.slice(code.indexOf('const workflowCopy = {'),code.indexOf('function wfText'));
  const uses=code.slice(code.indexOf('function wfText'));
  const seen=new Set();
  for(const line of section.trim().split('\n').slice(1,-1)){
    const [,id,values]=line.match(/^\s*'([a-zA-Z0-9_]+)': (\[.*\]),\s*$/);
    assert.ok(!seen.has(id),id);
    seen.add(id);
    assert.ok(uses.includes("'"+id+"'")||uses.includes('"'+id+'"'),id);
    const texts=JSON.parse(values);
    assert.equal(texts.length,3,id);
    for(const value of texts){
      assert.ok(value.trim(),id);
      assert.doesNotMatch(value,/</);
      assert.deepEqual((value.match(/\{\w+\}/g)||[]).sort(),(texts[0].match(/\{\w+\}/g)||[]).sort(),id);
    }
  }
  assert.ok(seen.has('clean')&&seen.has('tools'));
});

test('localized amount validation keeps minor units, rejection and decimal limits identical',ctx=>{
  ctx.after(()=>{delete globalThis.document});
  for (const [lang,pattern] of [['zh-CN',/日元/],['en',/whole yen/],['ja',/日本円/]]){
    globalThis.document={documentElement:{lang}};
    const invalid=validateAmountText('1.10',undefined,'JPY');
    assert.equal(invalid.valid,false);
    assert.match(invalid.message,pattern);
    for (const currency of SUPPORTED_CURRENCIES){
      const unit=currencyDigits(currency);
      const value=validateAmountText(unit?'1,234.56':'1,234',undefined,currency);
      assert.equal(value.amountMinor,unit?123456:1234);
      assert.equal(value.currency,currency);
      assert.equal(validateAmountText('12,34.56',undefined,currency).valid,false);
      assert.equal(validateAmountText('-1',undefined,currency).valid,false);
    }
  }
});

test('cached study days follow the display language without shifting the calendar or counts',ctx=>{
  const today='2026-12-13';
  const plan={goal:3,review:0,days:[1,2,3,4,5,6,7]};
  const current=dayState(plan,{total:3,review:1,rounds:2},today,today);
  ctx.after(()=>{delete globalThis.document});
  for(const [lang,label] of [['ja','目標達成'],['en','Goal reached'],['zh-CN','已达标']]){
    globalThis.document={documentElement:{lang}};
    assert.equal(current.label,label);
    assert.equal(current.day,today);
    assert.equal(current.complete,true);
    assert.equal(current.total,3);
    assert.equal(current.review,1);
    assert.equal(current.rounds,2);
    assert.equal(current.plan,plan);
  }
});

test('diagnostic status vocabulary has unique IDs and trilingual, text-only entries',async()=>{
  const {diagnosticCopy}=await import('../../js/admin/observability.js');
  const block=readFileSync('js/admin/observability.js','utf8').split('const diagnosticCopy = {')[1].split('\n};')[0];
  const ids=[...block.matchAll(/^  (\w+): \[/gm)].map(m=>m[1]);
  assert.deepEqual(ids.sort(),Object.keys(diagnosticCopy).sort());
  for(const [id,values] of Object.entries(diagnosticCopy)){
    assert.equal(values.length,3,id);
    for(const text of values){
      assert.ok(text.trim(),id);
      assert.doesNotMatch(text,/</,id);
    }
  }
  for(const lang of [0,1,2]){
    assert.equal(new Set(['open','acknowledged','muted','resolved'].map(id=>diagnosticCopy[id][lang])).size,4);
  }
});

test('checkout labels track display language independently of payment codes and workflow status',async ctx=>{
  const pay=await import('../../js/membership/recharge.js');
  ctx.after(()=>{delete globalThis.document});
  const methods=[{code:'wechat',name:'微信支付'},{code:'alipay',name:'支付宝'}];
  const snapshot=structuredClone(methods);
  for(const [lang,pending,paid] of [['zh-CN','等待付款','用户已确认付款'],['ja','支払い待ち','ユーザーから支払い連絡あり'],['en','Awaiting payment','User reported payment']]){
    globalThis.document={documentElement:{lang}};
    assert.equal(pay.normalizedPaymentMethod('wechat',methods),'wechat');
    assert.equal(pay.normalizedPaymentMethod('WeChat Pay',methods),'');
    assert.equal(pay.paymentMethodLabel('alipay',methods),lang==='zh-CN'?'支付宝':'Alipay');
    assert.equal(pay.paymentMethodLabel('wechat',[{code:'wechat',name:'Customized'}]),'Customized');
    assert.equal(pay.paymentStatusLabel('pending_payment'),pending);
    assert.equal(pay.rechargeStatusLabel('user_paid'),paid);
    assert.notEqual(pay.paymentStatusLabel('user_paid'),pay.paymentStatusLabel('approved'));
    assert.notEqual(pay.rechargeStatusLabel('processing'),pay.rechargeStatusLabel('approved'));
    assert.deepEqual(methods,snapshot);
  }
});

test('Task30 explanations are versioned and preserve the original, account values and unknown fields',async ctx=>{
  globalThis.document={querySelectorAll:()=>[]};
  ctx.after(()=>{delete globalThis.document});
  const {privacyField,privacyGlossary}=await import('../../js/account/security-center.js');
  const {TASK30_CATALOG_VERSION:version,PRIVACY_DATA_CATALOG:categories,CONSENT_DEFINITIONS,DEVICE_OS_PERMISSIONS_DISCLOSURE,ESSENTIAL_SERVICE_PROCESSING}=await import('../../functions/_lib/task30-privacy-catalog.mjs');
  const records=[...Object.values(categories),...CONSENT_DEFINITIONS,...DEVICE_OS_PERMISSIONS_DISCLOSURE,...ESSENTIAL_SERVICE_PROCESSING,...Object.values(categories).flatMap(c=>c.retention_exceptions)];
  assert.equal(Object.keys(privacyGlossary).length,records.length);
  for(const record of records){
    const key=record.key||record.code;
    const copy=privacyGlossary[key];
    assert.ok(copy,key);
    for(const [field,pair] of Object.entries(copy)){
      assert.ok(record[field],key+'.'+field);
      assert.equal(pair.length,2);
      for(const [index,language] of ['en','ja'].entries()){
        assert.equal(privacyField(record,field,version,language),pair[index]);
        assert.ok(pair[index].trim());
        assert.doesNotMatch(pair[index],/[<>]/);
        assert.equal(privacyField(record,field,'future',language),record[field]);
      }
      assert.equal(privacyField(record,field,version,'zh-CN'),record[field]);
    }
  }
  const phrase={key:'finance',required_confirmation:'EXACT'};
  assert.equal(privacyField(phrase,'required_confirmation',version,'ja'),'EXACT');
});

test('classic learning sync translates status without touching IDs, records or the transport',async ctx=>{
  const {createRequire}=await import('node:module');
  const sync=createRequire(import.meta.url)('../../learning-sync.js');
  const src=readFileSync('learning-sync.js','utf8');
  const section=src.split('const syncCopy = {')[1].split('\n  };')[0].trim();
  const ids=new Set();
  for(const line of section.split('\n')){
    const [,id,values]=line.match(/^\s*'(\w+)': (\[.*\]),$/);
    assert.ok(!ids.has(id) && src.includes("syncText('"+id+"'"),id);
    ids.add(id);
    const entry=JSON.parse(values);
    assert.equal(entry.length,3,id);
    for(const text of entry){
      assert.ok(text.trim());
      assert.doesNotMatch(text,/[<>]/);
      assert.deepEqual(text.match(/\{\w+\}/g),entry[0].match(/\{\w+\}/g),id);
    }
  }
  sync.setTranslator(translate);
  const saved=new Map();
  let status,requests=0;
  const manager=new sync.LearningSyncManager({
    storage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)},
    onlineSource:{navigator:{onLine:false}},
    transport:async()=>{requests++;},
    onStatus:next=>{status=next},
  });
  ctx.after(()=>{manager.destroy();sync.setTranslator(null);delete globalThis.document;});
  const id=sync.makeRecordId('wrong',['默认','history','電話']);
  manager.start({accountId:'qa45-local',clientVersion:'test',legacyRecords:[{
    data_type:'wrong_book',record_id:id,payload:{wrong_count:1,correct_answer:'电话'},updated_at:new Date().toISOString(),
  }]});
  manager.stop(false);
  assert.equal((await manager.syncNow()).offline,true);
  const before=[...saved];
  for(const [lang,label,detail] of [['en','Waiting to sync',/Saved on this device/],['ja','同期待ち',/端末に保存/],['zh-CN','等待同步',/离线时已保存在本机/]]){
    globalThis.document={documentElement:{lang}};
    manager.refreshStatusText();
    assert.equal(status.status,'pending');
    assert.equal(status.pending,1);
    assert.equal(status.label,label);
    assert.match(status.detail,detail);
    assert.equal(sync.makeRecordId('wrong',['默认','history','電話']),id);
    assert.equal(manager.dirtyRecords()[0].payload.correct_answer,'电话');
    assert.deepEqual([...saved],before);
    assert.equal(requests,0);
  }
});

test('PDF copy has matching variables, complete translations and callers',async()=>{
  const {pdfCopy}=await import('../../js/language/pdf.js');
  const source=readFileSync('js/language/pdf.js','utf8');
  assert.deepEqual([...source.matchAll(/^  '(\w+)': /gm)].map(m=>m[1]),Object.keys(pdfCopy));
  for(const [key,values] of Object.entries(pdfCopy)){
    assert.equal(values.length,3);
    assert.ok(source.includes("text('"+key+"'")||source.includes("translate(pdfCopy,'"+key+"'"),key);
    for(const v of values){
      assert.ok(v.trim());
      assert.deepEqual(v.match(/\{\w+\}/g)?.sort(),values[0].match(/\{\w+\}/g)?.sort(),key);
      assert.doesNotMatch(v,/[<>]/);
    }
  }
});

test('review copy keeps disabled AI inactive and does not expose an apply action',async ctx=>{
  const {financeAiMessage,financeAiMarkup}=await import('../../js/finance/ai-assistance.js');
  ctx.after(()=>{delete globalThis.document});
  for(const [lang,warning] of [['en',/No entry has been recorded/],['ja',/まだ記帳されていません/],['zh-CN',/尚未写账/]]){
    globalThis.document={documentElement:{lang}};
    assert.match(financeAiMessage('suggestion'),warning);
    assert.equal(financeAiMessage('unknown'),'');
    assert.equal(financeAiMarkup('qa',{},null,false,String), '');
    const html=financeAiMarkup('qa',{available:false,consent:{enabled:1}},null,false,String);
    assert.match(html,/data-finance-ai-action="disable"/);
    assert.doesNotMatch(html,/data-finance-ai-action="(?:request|use|consent)"/);
  }
});

test('duration and native JSON diagnostics follow the current language',async ctx=>{
  const {formatDuration}=await import('../../js/language/history.js');
  const {jsonDiagnostic}=await import('../../js/core/ui.js');
  ctx.after(()=>{delete globalThis.document});
  for(const [lang,duration,position,suggestion] of [['en','1h 1m',/Line 2, column 1/,/extra comma/],['ja','1時間1分',/2行目、1列目/,/余分なカンマ/],['zh-CN','1小时1分',/第 2 行，第 1 列/,/多余的逗号/]]){
    globalThis.document={documentElement:{lang}};
    assert.equal(formatDuration(3661),duration);
    const diagnostic=jsonDiagnostic('[1,\n]',new SyntaxError('Unexpected token at position 4'));
    assert.match(diagnostic,position);
    assert.match(diagnostic,suggestion);
    assert.equal(jsonDiagnostic('unchanged', new Error('original')), 'original');
  }
});

test('text statistics and JSON labels change without changing transformations',async ctx=>{
  const {runTextOperation}=await import('../../js/tools/text.js');
  ctx.after(()=>{delete globalThis.document});
  for(const [lang,paragraphs,array] of [['en','Paragraphs: 2','Root type: array'],['ja','段落数：2','ルートの型：配列'],['zh-CN','段落：2','根类型：数组']]){
    globalThis.document={documentElement:{lang}};
    assert.ok(runTextOperation('text-stats','Hello 世界\n\nNext').includes(paragraphs));
    assert.ok(runTextOperation('json-validate','[1,2]').includes(array));
    assert.equal(runTextOperation('json-minify','[ 1, "原文" ]'),'[1,"原文"]');
  }
});

test('native clipboard and transfer errors resolve the same code in all three resources',()=>{
  const kotlin=readFileSync('android/app/src/main/java/uk/thewyj/app/core/network/TransferMessages.kt','utf8');
  const entries=Object.entries(messages).filter(([key])=>/^error\.(transfer_|clipboard_)/.test(key));
  assert.ok(entries.length>0);
  for(const [index,dir] of ['values','values-en','values-ja'].entries()){
    const xml=readFileSync('android/app/src/main/res/'+dir+'/strings.xml','utf8');
    for(const [key,values] of entries){
      const code=key.slice(6);
      assert.ok(kotlin.includes('"'+code+'" -> getString(R.string.service_'+code+')'),code);
      assert.ok(xml.includes('<string name="service_'+code+'">'+values[index]+'</string>'),key+' '+dir);
    }
  }
});
