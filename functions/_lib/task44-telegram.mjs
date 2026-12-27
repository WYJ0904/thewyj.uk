import {Task12Error} from './task12-model.mjs';
import {sha256Hex} from './cloudflare-foundation.mjs';
import {readJsonBounded} from './task27-api.mjs';
import {securityRate} from './task27-auth.mjs';
import {equalText} from './task27-crypto.mjs';
import {first,rows,run,stmt,assertion,atomic,fail,DAY} from './task27-store.mjs';
import {publicObservabilitySummary} from './task31-service.mjs';
import {adminPredicate,receipt} from './task44-cases.mjs';

export const commands=['/help','/status','/health','/alerts','/reviews','/rules','/operations'];
const operators=`FROM task44_operators o JOIN task12_users u ON u.id=o.user_id
  JOIN task44_settings s ON s.id=1 WHERE u.deleted=0 AND u.banned=0 AND u.permanent_ban=0 AND ${adminPredicate}`;
const text = {
  api_5xx_rate_high:['后台服务异常','Service errors','サービス障害'],
  finance_sync_failure_rate:['财务云同步异常','Ledger sync errors','家計簿の同期エラー'],
  finance_backlog_stalled:['同步积压','Sync backlog','同期の滞留'],
  d1_probe_slow_or_failed:['数据库探测异常','Database check failed or slow','データベースの応答異常'],
  r2_storage_errors:['文件服务异常','File service errors','ファイルサービス障害'],
  auth_sso_failure_spike:['认证服务异常','Authentication errors','認証サービス障害'],
  frontend_runtime_errors:['网页运行异常','Web runtime errors','ウェブの実行時エラー'],
  fallback:['服务告警','Service alert','サービスアラート'],
  preview:['仅限隔离预览后台','Isolated preview only','隔離プレビュー専用'],
  help:['仅限查询。账户操作请到管理后台。','Read-only commands. Use the admin console for account actions.','照会専用です。アカウント操作は管理画面で行ってください。'],
  noAlerts:['暂无有效告警','No active alerts','現在のアラートはありません'],
  reviews:['待复核','Awaiting review','審査待ち'],
  rules:['已启用规则','Active rules','有効なルール'],
  automation:['自动限制','Automatic restrictions: ','自動制限：'],
  on:['开启','on','オン'], off:['关闭','off','オフ'],
  pending:['待送达','Queued','配信待ち'], failed:['送达失败','Failed deliveries','配信失敗'],
  bound:['私聊绑定已生效','Private chat linked','個別チャットの連携が完了しました'],
  resolved:['已恢复','Resolved','復旧済み'], active:['告警中','Active alert','アラート発生中'],
  minutes:[' 分钟',' min','分'],
  moderation:['安全管理','Security administration','セキュリティ管理'],
  review:['需要人工复核','Manual review needed','手動審査が必要です'],
  protected:['管理账户需人工处理','Admin account requires manual handling','管理者アカウントには手動対応が必要です'],
  automation_failed:['自动化执行失败','Automation failed','自動処理に失敗しました'],
};
const healthNames = {
  web_api:['Web and core APIs','ウェブと主要 API'], d1_storage:['Cloud database (D1)','クラウド DB（D1）'],
  r2_storage:['Object storage (R2)','オブジェクトストレージ（R2）'],
  finance_sync:['Ledger and cloud sync','家計簿とクラウド同期'],file_transfer:['Secure file transfer','安全なファイル転送'],
  auth_sso:['Sign-in and DS SSO','ログインと DS SSO'],finance_ai:['Finance AI assistance','家計簿 AI 支援'],
};
function labels(locale) {
  const index = locale === 'en' ? 1 : locale === 'ja' ? 2 : 0;
  return key => text[Object.hasOwn(text,key) ? key : 'fallback'][index];
}

const deny=()=>fail('telegram_denied','请求未获授权',403);
const entry=(env,local)=>env.WYJ_ENVIRONMENT==='production'?'https://aeris.thewyj.uk/admin':local('preview');
const count=async(db,sql)=>(await first(db,'SELECT count(*) AS n FROM '+sql)).n;
export function configured(env){
  return {token:Boolean(env.TASK44_TELEGRAM_BOT_TOKEN),secret:/^[A-Za-z0-9_-]{32,256}$/.test(env.TASK44_WEBHOOK_SECRET||'')};
}
async function summary(env,cmd,locale){
  const local=labels(locale);
  const db=env.WYJ_DB;
  switch(cmd){
    case '/help':return commands.join(' ')+'\n'+local('help');
    case '/status':
    case '/health':{
      const health=await publicObservabilitySummary(env);
      return cmd==='/status'?health.overall_status+' · '+health.checked_at:
        health.components.map(c=>(healthNames[c.key]?.[locale==='en'?0:locale==='ja'?1:-1]||c.label)+' '+c.status).join('\n');
    }
    case '/alerts':{
      const alerts=await rows(db,"SELECT severity,rule_key,status FROM task31_alert_incidents WHERE status IN ('open','acknowledged') ORDER BY opened_at DESC LIMIT 8");
      return alerts.map(a=>a.severity+' · '+local(a.rule_key)+' · '+a.status).join('\n')||local('noAlerts');
    }
    case '/reviews':return local('reviews')+' '+await count(db,`task44_cases WHERE (state IN ('pending','active') AND reviewed=0 AND until_ms>${Date.now()}) OR (appeal<>'' AND reply='')`);
    case '/rules':return local('rules')+' '+await count(db,"task44_rules WHERE state='active'")+' · '+local('automation')+((await first(db,'SELECT automation FROM task44_settings')).automation?local('on'):local('off'));
    case '/operations':return local('pending')+' '+await count(db,"task44_delivery WHERE state='queued'")+' · '+local('failed')+' '+await count(db,"task44_delivery WHERE state='failed'");
    default:deny();
  }
}

export async function webhook(context){
  const {request,env}=context;
  const url=new URL(request.url);
  if(request.method!=='POST'||url.protocol!=='https:'||url.search)deny();
  const ready=configured(env);
  if(!ready.secret||!ready.token||!equalText(request.headers.get('X-Telegram-Bot-Api-Secret-Token')||'',env.TASK44_WEBHOOK_SECRET))deny();
  const update=await readJsonBounded(request,8192);
  const {update_id:id,message:m}=update;
  if(!Number.isSafeInteger(id)||id<0||!m||Object.keys(update).some(k=>!['message','update_id'].includes(k)))deny();
  // Telegram retries non-2xx deliveries. A permanent authorization denial
  // must not keep a malformed /bind in front of a subsequent valid command.
  try{
    return await handleMessage(context,id,m);
  }catch(error){
    if(error instanceof Task12Error && ['telegram_denied','task27_rate_limited'].includes(error.code)){
      return {ok:false,code:error.code,retryable:false};
    }
    throw error;
  }
}

async function handleMessage(context,id,m){
  const {env}=context,db=env.WYJ_DB,now=Date.now();
  if(!Number.isSafeInteger(m?.from?.id)||m.from.id<=0||m.from.is_bot!==false||m.chat?.type!=='private'||m.chat.id!==m.from.id||
    !Number.isSafeInteger(m.message_id)||!Number.isSafeInteger(m.date)||Math.abs(now-m.date*1000)>300000||
    m.forward_origin||m.via_bot||typeof m.text!=='string'||m.text.length>80)deny();
  const telegram=String(m.from.id);
  const actor=await first(db,`SELECT o.*,(SELECT locale FROM task45_display_language WHERE user_id=o.user_id) AS locale ${operators} AND s.webhook=1 AND s.commands=1 AND o.telegram=? AND o.chat=?`,[telegram,telegram]);
  if(!actor)deny();
  if(await first(db,'SELECT 1 FROM task44_updates WHERE id=?',[id]))return {duplicate:true};
  await securityRate(context,'telegram',actor.user_id,12,60);
  const bind=/^\/bind ([a-f0-9]{32})$/.exec(m.text);
  if(actor.proof){
    if(!bind||actor.proof_until<=now||!equalText(actor.proof,await sha256Hex(bind[1])))deny();
  }else if(!commands.includes(m.text)){
    await receipt(db,actor.user_id,'unknown','','rejected',now,'telegram').run();
    deny();
  }
  const command=actor.proof?'/bind':m.text;
  const local=labels(actor.locale);
  const body=(actor.proof?local('bound'):await summary(env,command,actor.locale))+'\n'+entry(env,local);
  const key='update:'+id;
  const statements=[
    ...assertion(db,`EXISTS(SELECT 1 ${operators} AND s.webhook=1 AND s.commands=1 AND o.binding=? AND o.proof=?)`,[actor.binding,actor.proof]),
    stmt(db,'INSERT INTO task44_updates VALUES(?,?)',[id,now]),
    stmt(db,'UPDATE task44_settings SET last_update=? WHERE id=1',[now]),
    receipt(db,actor.user_id,command,key,'accepted',now,'telegram'),
    stmt(db,'INSERT INTO task44_delivery(binding,key,body,due,updated) VALUES(?,?,?,?,?)',[actor.binding,key,body,now,now]),
  ];
  if(actor.proof)statements.push(stmt(db,"UPDATE task44_operators SET proof='',proof_until=0 WHERE binding=?",[actor.binding]));
  try{await atomic(db,statements)}
  catch(error){
    if(await first(db,'SELECT 1 FROM task44_updates WHERE id=?',[id]))return {duplicate:true};
    throw error;
  }
  const send=dispatch(env,actor.binding,key);
  if(context.waitUntil)context.waitUntil(send);
  else await send;
  return {accepted:true};
}

// An outbound attempt is leased once. Re-check the operator and the applicable
// switches on every retry. No Telegram API URL or upstream body enters logs.
export async function dispatch(env,binding,key,transport=fetch){
  if(!configured(env).token)return;
  const db=env.WYJ_DB,now=Date.now();
  const item=await first(db,`UPDATE task44_delivery SET state='sending',attempts=attempts+1,due=?,updated=?
    WHERE binding=? AND key=? AND state IN ('queued','sending') AND due<=? AND attempts<4 RETURNING *`,
    [now+60000,now,binding,key,now]);
  if(!item)return;
  const reply=key.startsWith('update:');
  const actor=await first(db,`SELECT o.chat,o.user_id ${operators} AND o.binding=? AND o.proof='' AND
    ${reply?'s.webhook=1 AND s.commands=1':'s.alerts=1'}`,[binding]);
  let state='cancelled',code='',delay=30000*2**(item.attempts-1);
  if(actor){
    try{
      const res=await transport('https://api.telegram.org/bot'+env.TASK44_TELEGRAM_BOT_TOKEN+'/sendMessage',{
        method:'POST',redirect:'manual',signal:AbortSignal.timeout(8000),
        headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:actor.chat,text:item.body,
          protect_content:true,link_preview_options:{is_disabled:true}})});
      // workerd supports manual redirects. Never follow one or trust its body.
      const data=res.status>=300&&res.status<400?{}:await res.json();
      if(res.ok&&data.ok===true)state='sent';
      else{
        code='telegram_'+res.status;
        if(res.status===429)delay=Math.max(delay,1000*Math.min(86400,Number(data.parameters?.retry_after)||60));
        state=res.status===429||res.status>=500?'queued':'failed';
      }
    }catch{state='queued';code='network_error'}
  }
  if(item.attempts>=4&&state==='queued')state='failed';
  await run(db,`UPDATE task44_delivery SET state=?,error=?,updated=?,due=?,body=CASE WHEN ?='queued' THEN body ELSE '' END
    WHERE binding=? AND key=? AND state='sending' AND attempts=?`,[state,code,now,now+delay,state,binding,key,item.attempts]);
}

export async function alerts(env,transport=fetch){
  const db=env.WYJ_DB,at=Date.now();
  if(!configured(env).token)return;
  const settings=await first(db,'SELECT * FROM task44_settings');
  if(settings.alerts){
    const since=Math.max(at-DAY,settings.enabled_since);
    const incidents=await rows(db,`SELECT id,rule_key,severity,status,opened_at,resolved_at FROM task31_alert_incidents
      WHERE (status IN ('open','acknowledged') OR (status='resolved' AND resolved_at>=?))
      ORDER BY updated_at DESC LIMIT 30`,[new Date(since).toISOString()]);
    const signals=incidents.map(r=>{
      const resolved=r.status==='resolved',start=Date.parse(r.opened_at),end=resolved?Date.parse(r.resolved_at):at;
      return {key:'alert:'+r.id+(resolved?':resolved':':open'),
        render:local=>[local(r.rule_key),r.severity,local(resolved?'resolved':'active'),r.opened_at,
          Math.max(0,Math.floor((end-start)/60000))+local('minutes')].join(' · ')};
    });
    const reviews=await rows(db,`SELECT seq,at,result FROM task44_log WHERE at>=? AND result IN ('review','protected','automation_failed')
      ORDER BY seq DESC LIMIT 30`,[since]);
    for(const r of reviews)signals.push({key:'review:'+r.seq,render:local=>local('moderation')+' · '+local(r.result)+' · '+new Date(r.at).toISOString()});
    if(signals.length){
      // One statement per event fans out only to validated bindings. An acknowledgement
      // does not start a new incident and cannot generate a second open alert.
      const body=(signal,locale)=>{
        const local=labels(locale);
        return signal.render(local)+'\n'+entry(env,local);
      };
      await db.batch(signals.map(s=>stmt(db,`INSERT OR IGNORE INTO task44_delivery(binding,key,body,due,updated)
        SELECT o.binding,?,CASE (SELECT locale FROM task45_display_language WHERE user_id=o.user_id)
          WHEN 'en' THEN ? WHEN 'ja' THEN ? ELSE ? END,?,? ${operators} AND s.alerts=1 AND o.proof=''`,
        [s.key,body(s,'en'),body(s,'ja'),body(s,'zh-CN'),at,at])));
    }
  }
  await run(db,"UPDATE task44_delivery SET state='failed',error='lease_expired',body='' WHERE state='sending' AND attempts>=4 AND due<=?",[at]);
  const due=await rows(db,"SELECT binding,key FROM task44_delivery WHERE state IN ('sending','queued') AND due<=? ORDER BY due LIMIT 10",[at]);
  for(const d of due)await dispatch(env,d.binding,d.key,transport);
}
