import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { renderTransactionalEmail } from '../../functions/_lib/email-service.mjs';
import { EVENT_TEXT } from '../../functions/_lib/task27-store.mjs';
import { EVENT_NOTIFICATION_META } from '../../functions/_lib/task34-notifications.mjs';
import { actionCopy, noticeCopy, inboxCopy, eventCopy } from '../../js/account/event-copy.js';
import { policyPage, POLICY_VERSIONS } from '../../functions/_lib/task27-policy.mjs';
import { LANGUAGES } from '../../js/core/locale.js';
import { createApiClient, userErrorKey } from '../../js/core/api.js';

test('verification templates keep OTP, time, warnings, escaping and sensitivity',()=>{
  for(const locale of LANGUAGES) for(const purpose of ['register','bind','recovery','step_up','login_mfa','mfa_enable']){
    const code = '0A1234';
    const email = renderTransactionalEmail({kind:'verification_code',locale,code,purpose,username:'<b>sample</b>',expiresMinutes:5});
    assert.equal(email.sensitiveOtp,true);
    assert.ok(email.html.includes('<html lang="'+locale+'">'));
    assert.doesNotMatch(email.html,/<b>sample/);
    assert.match(email.html,/&lt;b&gt;sample/);
    assert.ok(!email.subject.includes(code));
    for(const body of [email.text,email.html]){
      assert.equal(body.split(code).length,2);
      assert.ok(body.includes({'zh-CN':'5 分钟',en:'5 minutes',ja:'5分'}[locale]));
      assert.ok(body.includes({'zh-CN':'请勿向任何人',en:'Never forward',ja:'誰にも'}[locale]));
      assert.ok(body.includes({'zh-CN':'检查安全中心会话',en:'review your sessions',ja:'セッションを確認'}[locale]));
    }
  }
});

test('account messages and supplied text are distinguished',()=>{
  for(const lang of ['ja','en']) {
    for(const event of Object.keys(EVENT_TEXT)){
      const copy=eventCopy(event,lang);
      assert.ok(copy?.title && copy.body,event);
      assert.notEqual(copy.body,EVENT_TEXT[event][1]);
    }
    for(const kind of ['password_reset_notice','password_changed_notice','mfa_changed_notice','account_security_notice','order_status_notice','membership_change_notice','support_auto_ack']){
      const mail=renderTransactionalEmail({kind,locale:lang});
      assert.ok(mail.subject && mail.html.includes('lang="'+lang+'"'));
      if(lang==='en') assert.doesNotMatch(mail.text+mail.subject,/\p{Script=Han}/u);
    }
    const body='保留原文 <em>ABC</em> https://example.invalid/a?q=1&b=2';
    const mail=renderTransactionalEmail({kind:'support_reply',body,locale:lang});
    assert.ok(mail.text.includes(body));
    assert.ok(mail.html.includes('&lt;em&gt;ABC&lt;/em&gt;'));
    assert.equal(eventCopy('__proto__',lang),null);
  }
  assert.equal(eventCopy('password_changed','zh-CN'),null);
  assert.equal(userErrorKey('invalid_credentials','/api/login'),'error.invalid_credentials');
  assert.equal(userErrorKey('invalid_credentials','/api/security/stepup'),'error.verification');
  assert.equal(userErrorKey('membership_required','/api/quiz'),null);
  const fallback=renderTransactionalEmail({kind:'verification_code',locale:'../xx',code:'123456'});
  assert.match(fallback.html,/lang="zh-CN"/);
  assert.match(fallback.text,/验证码/);
});

test('legal originals and versions stay accessible',async()=>{
  for(const name of ['terms','security','privacy']){
    const page=version=>policyPage({request:new Request('https://isolated.example/'+name+version)},name);
    const current=await page('').text();
    assert.ok(current.includes(POLICY_VERSIONS[name]));
    assert.ok(current.includes('<article lang="zh-CN">'));
    assert.ok(current.includes('policy.chinese'));
    assert.ok((await page('?version=2026-11-14-v1').text()).includes('policy.draft'));
    assert.ok(current.includes('id="policyLanguage"'));
    const missing=page('?version=unknown');
    assert.equal(missing.status,404);
    const html=await missing.text();
    assert.match(html,/data-msg="policy.missing"/);
    assert.match(html,/data-msg="policy.current"/);
    assert.doesNotMatch(html,/<article|<form|data-msg="policy.active"/);
  }
});

test('localized error paths preserve HTTP status, stable codes, legacy text and unknown errors',async ctx=>{
  const original=globalThis.fetch;
  ctx.after(()=>{globalThis.fetch=original;delete globalThis.document});
  const client=createApiClient({markBackendReachable:()=>{}});
  for(const [path,code,status,en,ja] of [
    ['/api/temporary/room/join','room_expired',410,/expired/,/期限/],
    ['/api/transfer/part','transfer_part_hash_mismatch',409,/SHA-256/,/SHA-256/],
    ['/api/clipboard','clipboard_sensitive_confirmation_required',409,/password/,/パスワード/],
    ['/api/workflows','workflow_limit_reached',409,/50/,/50/],
    ['/api/login','invalid_credentials',401,/password/,/パスワード/],
    ['/api/account','invalid_credentials',403,/Verification/,/認証/],
    ['/api/feedback','feedback_vote_unavailable',403,/Voting/,/投票/],
    ['/api/account','policy_consent_required',428,/Terms of Use/,/利用規約/],
    ['/api/admin/payments','payment_already_refunded',409,/refund is already/,/返金が記録/],
    ['/api/temporary/download','temporary_download_limit_reached',410,/download limit/,/上限/],
    ['/api/finance','finance_write_conflict',409,/another device/,/別の端末/],
    ['/api/finance','payment_lifecycle_not_settled',409,/Preauthorizations/,/仮承認/],
    ['/api/admin/messages','message_channel_mismatch',400,/individual inboxes/,/受信箱/],
    ['/api/admin/mail','mail_preview_stale',409,/Preview/,/プレビュー/],
    ['/api/learning','learning_ticket_expired',410,/won’t be deleted/,/削除されません/],
    ['/api/privacy','erasure_cannot_cancel',409,/irreversible/,/キャンセルできません/],
    ['/api/admin/budget','budget_limit_invalid',400,/100,000 USD/,/100,000 米ドル/],
    ['/api/home','home_preferences_conflict',409,/layout/,/レイアウト/],
    ['/api/temporary/room','owner_cannot_leave',409,/host/,/オーナー/],
    ['/api/unknown','unmapped',400,/原始错误/,/原始错误/],
  ]) {
    globalThis.fetch=async()=>Response.json({code,error:'原始错误'},{status});
    for(const [lang,expected] of [['en',en],['ja',ja],['zh-CN',/原始错误/]]){
      globalThis.document={documentElement:{lang}};
      await assert.rejects(client.publicApi(path),err=>{
        assert.equal(err.status,status);
        assert.equal(err.code,code);
        assert.match(err.message,expected);
        return true;
      });
    }
  }
});

test('worker without a cached shell returns a localized 503 without loading the application',async()=>{
  const source=readFileSync('sw.js','utf8');
  const worker=new vm.Script(source.slice(source.indexOf('function offlineNavigation()'),source.indexOf('async function publicationCache()'))+'\nofflineNavigation()');
  for(const [languages,expected,pattern] of [
    [['fr','ja-JP'],'ja',/再読み込み/],
    [['en-GB','ja'],'en',/Reconnect/],
    [['zh-Hant','en'],'zh-CN',/联网/],
    [['de'],'zh-CN',/联网/],
  ]){
    const response=worker.runInNewContext({Response,self:{navigator:{languages}}});
    assert.equal(response.status,503);
    assert.equal(response.headers.get('Content-Language'),expected);
    assert.match(await response.text(),pattern);
  }
});

test('only recognized system notification templates and actions change with the viewer language',()=>{
  for(const catalog of [actionCopy,noticeCopy])for(const values of Object.values(catalog)){
    assert.equal(values.length,3);
    for(const value of values){assert.ok(value.trim());assert.doesNotMatch(value,/[<>{}]/);}
  }
  for(const [source_event,meta] of Object.entries(EVENT_NOTIFICATION_META)){
    const raw={source:'security',source_event,title:'本文 <raw>',body:'Original 文字',action_label:meta.action_label};
    for(const language of ['ja','en']){
      const shown=inboxCopy(raw,language);
      assert.equal(shown.title,raw.title);
      assert.equal(shown.body,raw.body);
      assert.notEqual(shown.action_label,raw.action_label,source_event);
      const custom={...raw,action_label:'管理者の指定'};
      assert.equal(inboxCopy(custom,language).action_label,custom.action_label);
    }
  }
  for(const [source_event,title,body] of [
    ['password_advice','advice','suggestion'],['vocabulary_pk','battle','battleBody'],
    ['feedback_progress','replied','follow'],['feedback_progress','updated','follow'],
    ['workflow_action','matched','automation'],['workflow_action','reminder','automation'],
    ['workflow_action','check','checkBody'],['workflow_status','expired','history'],
    ['workflow_status','unfinished','history'],['workflow_status','interrupted','steps'],
  ]){
    const message=Object.freeze({source:'security',source_event,title:noticeCopy[title][0],body:noticeCopy[body][0]});
    for(const [i,lang] of LANGUAGES.entries()){
      assert.equal(inboxCopy(message,lang).title,noticeCopy[title][i]);
      assert.equal(inboxCopy(message,lang).body,noticeCopy[body][i]);
      assert.equal(inboxCopy({...message,source:'admin'},lang).body,message.body);
      assert.equal(inboxCopy({...message,body:'original'},lang).title,message.title);
      assert.equal(inboxCopy({...message,source_event:'__proto__'},lang).title,message.title);
    }
  }
});

test('parameterized failures preserve legacy explanations, limits and entitlement distinctions',async ctx=>{
  const {responseMessage}=await import('../../js/core/api.js');
  const {validateSecret,MIN_SECRET_LENGTH}=await import('../../functions/_lib/task12-model.mjs');
  const {validateFileMetadata}=await import('../../functions/_lib/task14-model.mjs');
  const {createQuizSession}=await import('../../functions/_lib/task15-service.mjs');
  const {requireToolEntitlement}=await import('../../functions/_lib/task15-tools.mjs');
  const {handleTtsRequest,TTS_MAX_TEXT_CHARS}=await import('../../functions/_lib/tts-api.mjs');
  ctx.after(()=>{delete globalThis.document});
  function verify(data,en,ja){
    for(const [lang,pattern] of [['en',en],['ja',ja],['zh-CN',null]]){
      globalThis.document={documentElement:{lang}};
      const message=responseMessage(data,'/api/test');
      if(pattern) assert.match(message,pattern); else assert.equal(message,data.error);
      assert.equal(responseMessage({...data,message_params:null},'/api/test'),data.error);
    }
  }
  const large=31*1024*1024;
  const sample='lowercaseonly';
  for(const [call,code,status,params,en,ja] of [
    [()=>validateSecret('Ab1!'),'secret_too_short',400,{min:MIN_SECRET_LENGTH},/at least 8/,/8文字/],
    [()=>validateSecret(sample),'secret_policy_failed',400,{rules:['upper','digit','symbol'],min:MIN_SECRET_LENGTH},/uppercase.*digit.*symbol/,/英大文字.*数字.*記号/],
    [()=>validateFileMetadata('test.mp4','video/mp4',large),'file_too_large',413,{media:'video',mb:30},/videos.*30 MB/,/動画.*30 MB/],
    [()=>validateFileMetadata('test.png','image/png',large),'file_too_large',413,{media:'file',mb:20},/files.*20 MB/,/ファイル.*20 MB/],
    [()=>createQuizSession(null,{},'english',[...'abcdefghijklmnop']),'membership_required',403,{feature:'quiz',limit:15},/15 words/,/15語/],
    [()=>requireToolEntitlement({}),'membership_required',403,{feature:'tools'},/Online tools/,/オンラインツール/],
    [()=>requireToolEntitlement({},'save_tool_config'),'membership_required',403,{feature:'config'},/settings/,/設定/],
  ]){
    await assert.rejects(async()=>call(),err=>{
      assert.equal(err.code,code);
      assert.equal(err.status,status);
      assert.equal(err.retryable,false);
      assert.deepEqual(err.messageParams,params);
      assert.ok(!JSON.stringify(err.messageParams).includes(sample));
      verify({code,error:err.message,message_params:err.messageParams},en,ja);
      return true;
    });
  }
  const tooLong=await handleTtsRequest({request:new Request('https://example.test/api/tts?lang=en&text='+'a'.repeat(TTS_MAX_TEXT_CHARS+1))});
  assert.equal(tooLong.status,413);
  const error=await tooLong.json();
  assert.equal(error.code,'tts_text_too_long');
  assert.equal(error.retryable,false);
  assert.equal(error.error,'单次朗读最长 240 个字符');
  verify(error,/240 characters/,/240文字/);
  globalThis.document={documentElement:{lang:'en'}};
  for(const [code,message_params] of [['file_too_large',{media:'file',mb:'<b>'}],['membership_required',{feature:'other'}],['secret_policy_failed',{rules:['__proto__'],min:8}]]){
    assert.equal(responseMessage({code,message_params,error:'original'},'/api/test'),'original');
  }
});

test('backup and workflow failures keep sensitive content out of structured parameters',async ctx=>{
  const {responseMessage}=await import('../../js/core/api.js');
  const {validateWorkflowConfig}=await import('../../functions/_lib/task15-tools.mjs');
  const {validateFeedbackInput}=await import('../../functions/_lib/task11-model.mjs');
  const {validateBackupPassphrase,MIN_PASSPHRASE_LENGTH,MAX_PASSPHRASE_LENGTH}=await import('../../functions/_lib/task29-backup-crypto.mjs');
  const {cleanClipboardText}=await import('../../functions/_lib/task36-clipboard-model.mjs');
  ctx.after(()=>{delete globalThis.document});
  const time=new Date().toISOString();
  const config={schema_version:1,id:'wf_abcdef',name:'QA',created_at:time,updated_at:time,
    steps:[{id:'step_abcdef',enabled:true,tool_id:'dedupe-lines',config:{}},
      {id:'step_ghijkl',enabled:true,tool_id:'sort-lines',config:{order:'not-an-order'}}]};
  const privateText='QA draft value';
  for(const [call,expectedCode,expectedStatus,params,en,ja] of [
    [()=>validateWorkflowConfig(config,'QA'),'workflow_config_invalid',400,{step:2,setting:'sort'},/sort order in step 2/,/ステップ2.*並べ替え/],
    [()=>validateFeedbackInput({type:'other',title:'',content:privateText}),'feedback_field_required',400,{field:'title'},/Title is required/,/タイトルは必須/],
    [()=>validateFeedbackInput({type:'other',title:privateText,content:privateText.repeat(200)}),'feedback_field_too_long',400,{field:'content',limit:2000},/Feedback.*2,000/,/フィードバック.*2,000/],
    [()=>cleanClipboardText('A'.repeat(102401)),'clipboard_text_too_large',413,{kb:100},/100 KB/,/100 KB/],
    [()=>validateBackupPassphrase('A'.repeat(MIN_PASSPHRASE_LENGTH-1)),'BACKUP_PASSPHRASE_TOO_SHORT',400,undefined,new RegExp(MIN_PASSPHRASE_LENGTH+' characters'),new RegExp(MIN_PASSPHRASE_LENGTH+'文字')],
    [()=>validateBackupPassphrase('A'.repeat(MAX_PASSPHRASE_LENGTH+1)),'BACKUP_PASSPHRASE_TOO_LONG',400,undefined,new RegExp(MAX_PASSPHRASE_LENGTH+' characters'),new RegExp(MAX_PASSPHRASE_LENGTH+'文字')],
  ]){
    assert.throws(call,err=>{
      assert.equal(err.code,expectedCode);
      assert.equal(err.status,expectedStatus);
      const payload={code:err.code,error:err.message,message_params:err.messageParams||err.details?.message_params};
      assert.deepEqual(payload.message_params,params);
      assert.ok(!JSON.stringify(payload).includes(privateText));
      for(const [lang,match] of [['zh-CN',null],['en',en],['ja',ja]]){
        globalThis.document={documentElement:{lang}};
        const message=responseMessage(payload,'/api/test');
        if(match)assert.match(message,match);else assert.equal(message,err.message);
      }
      return true;
    });
  }
  for(const lang of ['en','ja']){
    globalThis.document={documentElement:{lang}};
    const raw={code:'privacy_confirmation_mismatch',error:'legacy'};
    for(const phrase of ['DELETE ACCOUNT','DELETE SELECTED DATA','DELETE LEARNING_PROGRESS']){
      const message=responseMessage({...raw,message_params:{phrase}},'/api/privacy/v1/erasure/commit');
      assert.ok(message.endsWith(phrase));
    }
    assert.equal(responseMessage({...raw,message_params:{phrase:'<span>unsafe</span>'}},'/api/privacy/v1/erasure/commit'),'legacy');
  }
});

test('system notification templates render structured values once and preserve the business timezone',async()=>{
  const {systemNotificationText,systemTemplates}=await import('../../functions/_lib/task45-notice.mjs');
  const source=readFileSync('functions/_lib/task45-notice.mjs','utf8').split('export const systemTemplates = {')[1].split('\n};')[0];
  assert.deepEqual([...source.matchAll(/^  ([a-z_]+): /gm)].map(m=>m[1]),Object.keys(systemTemplates));
  const callers=['task11-service','task12-api','task13-api','task13-service','task29-backup-service','task34-notifications','task36-clipboard-service','task41-pk','task42-worker']
    .map(name=>readFileSync('functions/_lib/'+name+'.mjs','utf8')).join('\n');
  const at='2026-02-28T17:06:00Z';
  for(const [id,locales] of Object.entries(systemTemplates)){
    assert.ok(callers.includes("'"+id+"'")||callers.includes('"'+id+'"'),id);
    assert.equal(locales.length,2);
    const vars=text=>[...text.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
    const template={id,plan:'Plan {time}',operation:'QA name',order:'R-1',feature:'tools',error:'code',agent:'Agent 1',count:1234,
      skipped:2,job:'job-1',format:'JSON',area:'r2_storage_errors',code:'test',action:'extend'};
    assert.equal(systemNotificationText(template,'zh-CN',at),null);
    assert.equal(systemNotificationText(template,'xx',at),null);
    for(const part of [0,1]){
      assert.deepEqual(vars(locales[0][part]),vars(locales[1][part]),id);
      for(const locale of locales){
        assert.ok(locale[part].trim(),id);
        assert.doesNotMatch(locale[part],/[<>]/,id);
      }
    }
    for(const locale of ['en','ja']){
      const {title,body}=systemNotificationText(template,locale,at);
      assert.ok(title && body,id);
      if(locales[0][1].includes('{time}')){
        const expected = new Intl.DateTimeFormat(locale,{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZoneName:'shortOffset'});
        const parts=Object.fromEntries(expected.formatToParts(new Date(at)).map(p=>[p.type,p.value]));
        assert.deepEqual([parts.month,parts.day,parts.hour,parts.minute,parts.second],['03','01','01','06','00']);
        assert.ok(body.includes(expected.format(new Date(at))),id);
      }
      if(locales[0][1].includes('{plan}'))assert.ok(body.includes('Plan {time}'),id);
    }
  }
  assert.equal(systemNotificationText({id:'activated'},'en',at),null);
  assert.equal(systemNotificationText({id:'__proto__'},'ja',at),null);
});

test('only explicit billing templates localize, without changing order references or manual mail',()=>{
  for(const [locale,label] of [['en','Refund recorded'],['ja','返金の記録'],['zh-CN','退款登记']]){
    const options={kind:'order_status_notice',username:'QA',locale,orderId:'A-45',
      statusLabel:'退款登记',detail:'原系统文案',billingTemplate:{id:'refund_mail',order:'A-45'}};
    const mail=renderTransactionalEmail(options);
    assert.ok(mail.text.includes(label),locale);
    assert.ok(mail.text.includes('A-45'),locale);
    assert.equal(mail.text.includes('原系统文案'),locale==='zh-CN');
    const custom=renderTransactionalEmail({...options,billingTemplate:undefined,detail:'原文 <b>test</b>'});
    assert.ok(custom.text.includes('原文 <b>test</b>'));
    assert.ok(!custom.html.includes('<b>test</b>'));
  }
});

test('search language is scoped to account result presentation and not added to the query',async ctx=>{
  const original=globalThis.fetch;
  ctx.after(()=>{globalThis.fetch=original;delete globalThis.document});
  const client=createApiClient({getSession:()=>'',markGetReachable:()=>{}});
  const calls=[];
  globalThis.fetch=async(path,options)=>{
    calls.push([path,new Headers(options.headers).get('X-Aeris-Display-Language')]);
    return Response.json({ok:true,results:[]});
  };
  const query='/api/search?q=test&type=all';
  for(const lang of ['en','ja','zh-CN']){
    globalThis.document={documentElement:{lang}};
    await client.apiGet(query);
    assert.deepEqual(calls.at(-1),[query,lang]);
  }
  await client.apiGet('/api/status');
  assert.deepEqual(calls.at(-1),['/api/status',null]);
});

test('payment, email and range failures show exact limits without retrying or modifying the receipt',async ctx=>{
  const {responseMessage}=await import('../../js/core/api.js');
  const {__testing:mail}=await import('../../functions/_lib/email-api.mjs');
  const {safeInteger}=await import('../../functions/_lib/task22-model.mjs');
  const {MAX_MESSAGE_RECIPIENTS}=await import('../../functions/_lib/task18-model.mjs');
  ctx.after(()=>{delete globalThis.document});
  assert.throws(()=>safeInteger(151,1,100,1,'数量'),error=>{
    assert.equal(error.code,'transfer_number_invalid');
    assert.deepEqual(error.details.message_params,{min:1,max:100});
    return true;
  });
  for(const [code,message_params,en,ja] of [
    ['payment_status_invalid',{reason:'confirmed'},/can’t cancel/,/キャンセル.*できません/],
    ['payment_processing_failed',{reason:'failed'},/hasn’t changed/,/変更はありません/],
    ['request_already_processed',{reason:'completed'},/Top-up complete/,/完了しています/],
    ['email_confirm_phrase_invalid',{phrase:mail.ALL_VERIFIED_CONFIRM_PHRASE},/CONFIRM-ALL-VERIFIED/,/CONFIRM-ALL-VERIFIED/],
    ['email_batch_limit_exceeded',{scope:'selected',limit:mail.MAX_SELECTED_RECIPIENTS},/20 recipients/,/20人/],
    ['message_multiple_targets_invalid',{limit:MAX_MESSAGE_RECIPIENTS},/2 to 100/,/2〜100/],
    ['transfer_number_invalid',{min:0,max:2048},/0 to 2,048/,/0から2,048/],
    ['email_delivery_status_unknown',undefined,/Automatic retries are blocked/,/自動再送は行いません/],
  ]){
    const original=Object.freeze({code,error:'旧版提示',message_params,retryable:false});
    for(const [lang,want] of [['en',en],['ja',ja],['zh-CN',/旧版提示/]]){
      globalThis.document={documentElement:{lang}};
      assert.match(responseMessage(original,'/api/test'),want);
    }
  }
});

test('system action labels, dictation guidance and route/schema errors localize in all locales',async ctx=>{
  const {systemActionLabel,systemNotificationText}=await import('../../functions/_lib/task45-notice.mjs');
  const {evaluateDictation}=await import('../../js/language/quiz.js');
  const {responseMessage}=await import('../../js/core/api.js');
  ctx.after(()=>{delete globalThis.document});
  assert.equal(systemActionLabel('查看反馈','en'),'View feedback');
  assert.equal(systemActionLabel('查看反馈','ja'),'フィードバックを表示');
  assert.equal(systemActionLabel('查看反馈','zh-CN'),null);
  assert.equal(systemActionLabel('未知按钮','en'),null);
  const clip=systemNotificationText({id:'clipboard_sync',code:'sync_outbox_failed'},'ja','2026-02-28T17:06:00Z');
  assert.match(clip.body,/sync_outbox_failed/);
  const workflow=systemNotificationText({id:'workflow_matched'},'en','2026-02-28T17:06:00Z');
  assert.match(workflow.title,/Workflow conditions met/);
  assert.match(workflow.body,/automation matched/i);
  for(const [lang,guidance] of [['zh-CN',/同时填写汉字/],['en',/Enter both kanji/],['ja',/の両方を入力してください/]]){
    globalThis.document={documentElement:{lang}};
    const res=evaluateDictation('学生','がくせい',{language:'japanese',readings:{'学生':'がくせい'},writtenForms:{'学生':'学生'}});
    assert.equal(res.correct,false);
    assert.match(res.guidance,guidance);
    assert.ok(evaluateDictation('学生','がくせい',{language:'japanese'}).guidance);
  }
  for(const [code,en,ja] of [
    ['account_changed',/Reopen Home/,/ホームを開き直してください/],
    ['clipboard_id_invalid',/Invalid clipboard record ID/,/クリップボードの記録IDが無効/],
    ['task16_schema_not_ready',/Cloud finance storage/,/クラウド家計簿用のデータベース/],
    ['task22_route_not_found',/File transfer endpoint/,/ファイル転送のエンドポイント/],
  ]){
    const payload={code,error:'中文兜底'};
    globalThis.document={documentElement:{lang:'en'}};
    assert.match(responseMessage(payload,'/api/test'),en);
    globalThis.document={documentElement:{lang:'ja'}};
    assert.match(responseMessage(payload,'/api/test'),ja);
    globalThis.document={documentElement:{lang:'zh-CN'}};
    assert.equal(responseMessage(payload,'/api/test'),'中文兜底');
  }
});
