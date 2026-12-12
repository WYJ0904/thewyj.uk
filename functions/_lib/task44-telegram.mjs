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
const safeTypes=new Map(Object.entries({
  api_5xx_rate_high:'后台服务异常',finance_sync_failure_rate:'财务云同步异常',finance_backlog_stalled:'同步积压',
  d1_probe_slow_or_failed:'数据库探测异常',r2_storage_errors:'文件服务异常',auth_sso_failure_spike:'认证服务异常',
  frontend_runtime_errors:'网页运行异常'
}));
const deny=()=>fail('telegram_denied','请求未获授权',403);
const entry=env=>env.WYJ_ENVIRONMENT==='production'?'https://thewyj.uk/admin':'仅限隔离预览后台';
const count=async(db,sql)=>(await first(db,'SELECT count(*) AS n FROM '+sql)).n;
export function configured(env){
  return {token:Boolean(env.TASK44_TELEGRAM_BOT_TOKEN),secret:/^[A-Za-z0-9_-]{32,256}$/.test(env.TASK44_WEBHOOK_SECRET||'')};
}
async function summary(env,cmd){
  const db=env.WYJ_DB;
  switch(cmd){
    case '/help':return commands.join(' ')+'\n仅限查询。账户操作请到管理后台。';
    case '/status':
    case '/health':{
      const health=await publicObservabilitySummary(env);
      return cmd==='/status'?health.overall_status+' · '+health.checked_at:
        health.components.map(c=>c.label+' '+c.status).join('\n');
    }
    case '/alerts':{
      const alerts=await rows(db,"SELECT severity,rule_key,status FROM task31_alert_incidents WHERE status IN ('open','acknowledged') ORDER BY opened_at DESC LIMIT 8");
      return alerts.map(a=>a.severity+' · '+(safeTypes.get(a.rule_key)||'服务告警')+' · '+a.status).join('\n')||'暂无有效告警';
    }
    case '/reviews':return '待复核 '+await count(db,`task44_cases WHERE (state IN ('pending','active') AND reviewed=0 AND until_ms>${Date.now()}) OR (appeal<>'' AND reply='')`);
    case '/rules':return '已启用规则 '+await count(db,"task44_rules WHERE state='active'")+' · 自动限制'+((await first(db,'SELECT automation FROM task44_settings')).automation?'开启':'关闭');
    case '/operations':return '待送达 '+await count(db,"task44_delivery WHERE state='queued'")+' · 送达失败 '+await count(db,"task44_delivery WHERE state='failed'");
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
  const actor=await first(db,`SELECT o.* ${operators} AND s.webhook=1 AND s.commands=1 AND o.telegram=? AND o.chat=?`,[telegram,telegram]);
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
  const body=(actor.proof?'私聊绑定已生效':await summary(env,command))+'\n'+entry(env);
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
        text:[safeTypes.get(r.rule_key)||'服务告警',r.severity,resolved?'已恢复':'告警中',r.opened_at,
          Math.max(0,Math.floor((end-start)/60000))+' 分钟'].join(' · ')};
    });
    const reviews=await rows(db,`SELECT seq,at,result FROM task44_log WHERE at>=? AND result IN ('review','protected','automation_failed')
      ORDER BY seq DESC LIMIT 30`,[since]);
    for(const r of reviews)signals.push({key:'review:'+r.seq,text:'安全管理 · '+({review:'需要人工复核',protected:'管理账户需人工处理',automation_failed:'自动化执行失败'})[r.result]+' · '+new Date(r.at).toISOString()});
    if(signals.length){
      // One statement per event fans out only to validated bindings. An acknowledgement
      // does not start a new incident and cannot generate a second open alert.
      await db.batch(signals.map(s=>stmt(db,`INSERT OR IGNORE INTO task44_delivery(binding,key,body,due,updated)
        SELECT o.binding,?,?,?,? ${operators} AND s.alerts=1 AND o.proof=''`,[s.key,s.text+'\n'+entry(env),at,at])));
    }
  }
  await run(db,"UPDATE task44_delivery SET state='failed',error='lease_expired',body='' WHERE state='sending' AND attempts>=4 AND due<=?",[at]);
  const due=await rows(db,"SELECT binding,key FROM task44_delivery WHERE state IN ('sending','queued') AND due<=? ORDER BY due LIMIT 10",[at]);
  for(const d of due)await dispatch(env,d.binding,d.key,transport);
}
