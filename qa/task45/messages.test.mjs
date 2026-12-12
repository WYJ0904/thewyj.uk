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
    assert.equal(page('?version=unknown').status,404);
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
