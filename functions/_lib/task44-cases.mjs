import { messages } from '../../js/core/messages.js';
import { translate } from '../../js/core/locale.js';
import {assertion, atomic, DAY, fail, first, rows, run, stmt} from './task27-store.mjs';
import {emitSystemNotification} from './task34-notifications.mjs';
import {requireAllowedFields} from './task12-model.mjs';
import {auditStatement} from './task18-service.mjs';
import {authorize} from './task27-security.mjs';
import {sha256Hex} from './cloudflare-foundation.mjs';

export const adminPredicate = "(u.role IN ('admin','super_admin') OR EXISTS(SELECT 1 FROM task18_admin_roles a WHERE a.user_id=u.id AND a.role='admin'))";
const eligible = "u.deleted=0 AND u.banned=0 AND u.permanent_ban=0";
const ordinary = eligible+' AND NOT '+adminPredicate;
const reports = `SELECT r.match_id,r.reason AS category,r.created,
 CASE WHEN r.reporter=m.host THEN m.guest ELSE m.host END AS target
 FROM task41_reports r JOIN task41_matches m ON m.id=r.match_id
 WHERE m.guest IS NOT NULL AND r.reporter IN (m.host,m.guest)`;
const categories = ['邀请滥用','异常答题','其他违规'];

export function receipt(db,actor,action,ref,result,at,source='web',note='',notify=''){
  return stmt(db,'INSERT INTO task44_log(at,actor,source,action,ref,result,note,notify) VALUES(?,?,?,?,?,?,?,?)',
    [at,actor,source,action,ref,result,note,notify]);
}
function check(ok,code='invalid_action',message='请核对操作、时长和必填内容',status=400){
  if(!ok)fail(code,message,status);
}
function text(value,max=240){
  check(typeof value==='string' && value.trim() && value.length<=max && !/[\x00-\x08\x0b-\x1f\x7f]/.test(value));
  return value.trim();
}
function duration(minutes){
  check(Number.isInteger(minutes) && minutes>=1 && minutes<=1440);
  return minutes*60000;
}
const fields=(p,names)=>requireAllowedFields(p,new Set(['op',...names.split(' ')]));
const current=(row,p)=>check(row && row.revision===p.revision,'revision_changed','记录已更新，请刷新后重试',409);
const expectChange=db=>assertion(db,'changes()=1');
const publicCase=`id,reason,starts,until_ms,appeal,reply,revision,
  CASE WHEN state='active' AND until_ms<=unixepoch('subsec')*1000 THEN 'expired' ELSE state END AS state`;

export async function personal(db,id){
  return rows(db,`SELECT ${publicCase} FROM task44_cases WHERE target=? AND state IN ('active','expired','released')
    ORDER BY (state='active' AND until_ms>?) DESC,updated DESC LIMIT 30`,[id,Date.now()]);
}
export async function appeal(db,actor,p){
  fields(p,'id revision message');
  const at=Date.now(),id=text(p.id,64);
  check(Number.isSafeInteger(p.revision));
  await atomic(db,[stmt(db,`UPDATE task44_cases SET appeal=?,revision=revision+1,updated=?
    WHERE id=? AND revision=? AND target=? AND state IN ('active','expired','released') AND appeal=''`,
    [text(p.message,800),at,id,p.revision,actor.id]),...expectChange(db),
    receipt(db,actor.id,'appeal',id,'review',at,'account')]);
}
export async function dashboard(db,actor){
  const at=Date.now();
  const batch=await db.batch([
    stmt(db,'SELECT * FROM task44_settings WHERE id=1'),
    stmt(db,`SELECT r.*,(SELECT outcome FROM task44_evidence e WHERE e.rule_id=r.id ORDER BY verified DESC LIMIT 1) AS latest
      FROM task44_rules r ORDER BY updated DESC LIMIT 40`),
    stmt(db,`SELECT c.*,u.username FROM task44_cases c JOIN task12_users u ON c.target=u.id
      ORDER BY (appeal<>'' AND reply='') DESC,(state='pending') DESC,(state='active' AND until_ms>?) DESC,updated DESC LIMIT 100`,[at]),
    stmt(db,`SELECT r.*,u.username FROM (${reports}) r JOIN task12_users u ON r.target=u.id
      WHERE r.created>? AND u.deleted=0 AND NOT EXISTS(SELECT 1 FROM task44_evidence e WHERE e.match_id=r.match_id AND e.target=r.target)
      ORDER BY created DESC LIMIT 40`,[at-DAY]),
    stmt(db,'SELECT * FROM task44_evidence ORDER BY verified DESC LIMIT 50'),
    stmt(db,'SELECT seq,at,actor,source,action,ref,result,note FROM task44_log ORDER BY seq DESC LIMIT 100'),
    stmt(db,`SELECT o.user_id,o.telegram,o.chat,o.created,(o.proof='') AS verified,o.proof_until,u.username FROM task44_operators o
      JOIN task12_users u ON u.id=o.user_id WHERE ?=1 OR user_id=?`,[Number(actor.is_super_admin),actor.id]),
    stmt(db,"SELECT state,attempts,error,updated FROM task44_delivery ORDER BY updated DESC LIMIT 12"),
  ]);
  const [[settings],rules,cases,incoming,evidence,history,operators,delivery]=batch.map(r=>r.results);
  return {owner:actor.is_super_admin,settings,rules,cases,incoming,evidence,history,operators,delivery,categories};
}
function createCase(db,{id,target,source,event,reason,review,ms,at,revision=0,evidence=''}){
  return stmt(db,`INSERT INTO task44_cases(id,target,source,event,rule_revision,reason,evidence,state,created,starts,until_ms,updated)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,[id,target,source,event,revision,reason,evidence,review?'pending':'active',at,at,at+ms,at]);
}

// Reports never trigger enforcement. A human must check an independent match,
// identify the other participant and attest to the violation with evidence.
async function verify(db,actor,p,at,steps){
  fields(p,'match target note');
  const match=text(p.match,100),target=text(p.target,80),note=text(p.note);
  const report=await first(db,`SELECT r.*,(${adminPredicate}) AS protected FROM (${reports}) r
    JOIN task12_users u ON u.id=r.target WHERE r.match_id=? AND r.target=? AND r.created>? AND ${eligible}`,[match,target,at-DAY]);
  check(report && target!==actor.id,'report_unavailable','举报不存在或已过核实期限',409);
  if(await first(db,'SELECT 1 FROM task44_evidence WHERE match_id=? AND target=?',[match,target]))return 'duplicate';
  const rule=await first(db,`SELECT r.* FROM task44_rules r JOIN task44_settings s ON s.id=1
    WHERE r.category=? AND r.state='active' AND s.automation=1`,[report.category]);
  const past=await rows(db,`SELECT match_id FROM task44_evidence WHERE category=? AND target=? AND verified>?
    ORDER BY verified DESC LIMIT 10`,[report.category,target,at-DAY]);
  const result=report.protected?'protected':!rule?'recorded':past.length+1<rule.threshold?'below':rule.review?'review':'active';
  steps.push(...assertion(db,`EXISTS(SELECT 1 FROM task12_users u WHERE u.id=? AND ${eligible} AND (${adminPredicate})=?)
    AND EXISTS(SELECT 1 FROM task41_reports WHERE match_id=? AND reason=?)
    AND NOT EXISTS(SELECT 1 FROM task44_evidence WHERE target=? AND category=? AND verified>=?)`,
    [target,report.protected,match,report.category,target,report.category,at]),
    stmt(db,'INSERT INTO task44_evidence VALUES(?,?,?,?,?,?,?,?)',[match,target,report.category,actor.id,note,at,result,rule?.id||'']));
  if(rule){
    steps.push(...assertion(db,`EXISTS(SELECT 1 FROM task44_rules r JOIN task44_settings s ON s.id=1
      WHERE r.id=? AND r.state='active' AND r.revision=? AND s.automation=1)
      AND min(11,(SELECT count(*) FROM task44_evidence WHERE target=? AND category=? AND verified>?))=?`,
      [rule.id,rule.revision,target,report.category,at-DAY,past.length+1]));
  }
  if(result==='active'||result==='review'){
    const id=crypto.randomUUID();
    steps.push(createCase(db,{id,target,source:rule.id,event:match+':'+target,reason:'多次核实的单词 PK '+report.category,
      review:rule.review,ms:duration(rule.minutes),at,revision:rule.revision,
      evidence:[match,...past.slice(0,rule.threshold-1).map(r=>r.match_id)].join(',')}),
      receipt(db,actor.id,'rule_match',id,result,at,'rule',rule.name,result==='active'?target:''));
  }
  return result;
}

export async function moderate(context,actor,p){
  const db=context.env.WYJ_DB,at=Date.now();
  check(actor.is_admin,'forbidden','无管理员权限',403);
  const {guards}=await authorize(context,actor,context.request.headers.get('X-Aeris-Stepup'),
    'moderation:'+await sha256Hex(JSON.stringify(p)));
  const steps=[...guards,...assertion(db,`EXISTS(SELECT 1 FROM task12_users u WHERE u.id=? AND ${eligible} AND ${adminPredicate})`,[actor.id])];
  let ref=crypto.randomUUID(),result='ok',notice='',note='',simulation=[],pairing;
  if(p.op==='rule'){
    fields(p,'name category threshold minutes review');
    check(categories.includes(p.category)&&Number.isInteger(p.threshold)&&p.threshold>=2&&p.threshold<=10&&typeof p.review==='boolean');
    duration(p.minutes);
    steps.push(...assertion(db,'(SELECT count(*) FROM task44_rules)<40'),
      stmt(db,'INSERT INTO task44_rules(id,name,category,threshold,minutes,review,updated) VALUES(?,?,?,?,?,?,?)',
        [ref,text(p.name,60),p.category,p.threshold,p.minutes,Number(p.review),at]));
    result='draft';
  }else if(['activate','pause','simulate'].includes(p.op)){
    fields(p,'id revision');
    ref=text(p.id,64);
    const rule=await first(db,'SELECT * FROM task44_rules WHERE id=?',[ref]);
    current(rule,p);
    if(p.op==='simulate'){
      simulation=await rows(db,`SELECT e.target,u.username,count(*) AS hits,max(verified) AS latest,(${adminPredicate}) AS protected
        FROM task44_evidence e JOIN task12_users u ON u.id=e.target WHERE category=? AND verified>? AND ${eligible}
        GROUP BY target ORDER BY hits DESC LIMIT 40`,[rule.category,at-DAY]);
      result='dry_run';
    }else{
      const state=p.op==='activate'?'active':'paused';
      if(state==='active')check(!await first(db,"SELECT 1 FROM task44_rules WHERE category=? AND state='active'",[rule.category]),
        'rule_conflict','请先暂停同类规则',409);
      steps.push(stmt(db,'UPDATE task44_rules SET state=?,revision=revision+1,updated=? WHERE id=? AND revision=?',[state,at,ref,p.revision]),...expectChange(db));
      result=state;
    }
  }else if(p.op==='verify'){
    result=await verify(db,actor,p,at,steps);
    ref=p.match;
  }else if(p.op==='restrict'){
    fields(p,'target minutes reason');
    const target=text(p.target,80);
    steps.push(...assertion(db,`EXISTS(SELECT 1 FROM task12_users u WHERE u.id=? AND ${ordinary})`,[target]),
      createCase(db,{id:ref,target,event:ref,source:'manual',reason:text(p.reason),ms:duration(p.minutes),at}));
    notice=target;
    result='active';
  }else if(['approve','release','adjust','reply','confirm'].includes(p.op)){
    fields(p,p.op==='adjust'?'id revision note minutes':'id revision note');
    ref=text(p.id,64);
    const c=await first(db,'SELECT * FROM task44_cases WHERE id=?',[ref]);
    current(c,p);
    note=text(p.note,400);
    const pending=c.state==='pending';
    if(p.op==='reply'){
      check(c.appeal&&!c.reply);
      steps.push(stmt(db,`UPDATE task44_cases SET reply=?,revision=revision+1,updated=? WHERE id=? AND revision=?`,[note,at,ref,c.revision]));
      note='';
      notice=c.target;
      result='replied';
    }else{
      check((pending||c.state==='active')&&c.until_ms>at,'case_closed','限制已结束',409);
      check(p.op==='release'||(pending?p.op==='approve':p.op!=='approve'));
      const end=p.op==='adjust'?c.starts+duration(p.minutes):pending?at+c.until_ms-c.starts:c.until_ms;
      check(end>at);
      result=p.op==='release'?(pending?'dismissed':'released'):'active';
      if(result==='active')steps.push(...assertion(db,`EXISTS(SELECT 1 FROM task12_users u WHERE u.id=? AND ${ordinary})`,[c.target]));
      steps.push(stmt(db,`UPDATE task44_cases SET state=?,reviewed=1,starts=?,until_ms=?,updated=?,revision=revision+1
        WHERE id=? AND revision=? AND until_ms>?`,[result,pending?at:c.starts,end,at,ref,c.revision,at]));
      if(result!=='dismissed'&&p.op!=='confirm')notice=c.target;
    }
    steps.push(...expectChange(db));
  }else{
    check(actor.is_super_admin,'owner_required','仅限站点所有者',403);
    if(p.op==='switch'){
      fields(p,'key enabled revision');
      check(['automation','webhook','commands','alerts'].includes(p.key)&&typeof p.enabled==='boolean'&&Number.isSafeInteger(p.revision));
      if(p.enabled && p.key!=='automation')check(context.env.TASK44_TELEGRAM_BOT_TOKEN && (p.key==='alerts'||context.env.TASK44_WEBHOOK_SECRET),
        'telegram_unconfigured','请先完成密钥配置',409);
      ref=p.key;
      steps.push(stmt(db,`UPDATE task44_settings SET ${p.key}=?,revision=revision+1${p.key==='alerts'?',enabled_since='+at:''} WHERE id=1 AND revision=?`,[Number(p.enabled),p.revision]),...expectChange(db));
      if(!p.enabled && p.key!=='automation')steps.push(stmt(db,`UPDATE task44_delivery SET state='cancelled',body='' WHERE state IN ('queued','sending') AND key ${p.key==='alerts'?'NOT ':''}LIKE 'update:%'`));
      result=p.enabled?'enabled':'disabled';
    }else if(p.op==='bind'){
      fields(p,'target telegram chat');
      ref=text(p.target,80);
      check(typeof p.telegram==='string'&&/^[1-9]\d{0,15}$/.test(p.telegram)&&Number.isSafeInteger(Number(p.telegram))&&p.chat===p.telegram);
      pairing=crypto.randomUUID().replaceAll('-','');
      steps.push(...assertion(db,`(SELECT COUNT(*) FROM task44_operators)<10 AND EXISTS(SELECT 1 FROM task12_users u WHERE u.id=? AND ${eligible} AND ${adminPredicate})`,[ref]),
        stmt(db,'INSERT INTO task44_operators VALUES(?,?,?,?,?,?,?)',[ref,p.telegram,p.chat,crypto.randomUUID(),at,await sha256Hex(pairing),at+300000]));
    }else if(p.op==='unbind'){
      fields(p,'target telegram');
      ref=text(p.target,80);
      steps.push(stmt(db,'DELETE FROM task44_operators WHERE user_id=? AND telegram=?',[ref,text(p.telegram,16)]),...expectChange(db));
    }else fail('action_forbidden','不支持此管理操作',403);
  }
  steps.push(receipt(db,actor.id,p.op,ref,result,at,'web',note,notice),
    auditStatement(db,actor,{action:'moderation_'+p.op,targetType:'task44',targetId:ref,after:{result,revision:p.revision,minutes:p.minutes,threshold:p.threshold,
      review:p.review,category:p.category,target:p.target},requestId:context.data?.requestId}));
  await atomic(db,steps);
  return {ref,result,simulation,pairing};
}

export async function deliverNotices(env){
  const db=env.WYJ_DB;
  const notices=await rows(db,"SELECT seq,notify,result,(SELECT locale FROM task45_display_language WHERE user_id=notify) AS locale FROM task44_log WHERE notify<>'' AND attempts<5 ORDER BY seq LIMIT 12");
  for(const n of notices){
    const template={active:'moderation.updated',released:'moderation.lifted',expired:'moderation.ended',replied:'moderation.responseReady'}[n.result];
    const title=translate(messages,template,{},n.locale);
    const sent=await emitSystemNotification(env,{userId:n.notify,sourceEvent:'moderation',eventKey:'moderation:'+n.seq,
      category:'security',mandatory:true,title,body:translate(messages,'moderation.body',{},n.locale),actionRoute:'/account',actionLabel:translate(messages,'common.more',{},n.locale)});
    await run(db,"UPDATE task44_log SET notify=CASE WHEN ? THEN '' ELSE notify END,attempts=attempts+1 WHERE seq=?",[Number(sent.ok),n.seq]);
  }
}

export async function settleCases(env){
  const db=env.WYJ_DB,at=Date.now();
  const due=await rows(db,"SELECT id FROM task44_cases WHERE state IN ('pending','active') AND until_ms<=? ORDER BY until_ms LIMIT 30",[at]);
  for(const {id} of due){
    await db.batch([
      stmt(db,`INSERT INTO task44_log(at,actor,source,action,ref,result,notify)
        SELECT ?,'system','cron','expiry',id,'expired',CASE WHEN state='active' THEN target ELSE '' END
        FROM task44_cases WHERE id=? AND state IN ('pending','active') AND until_ms<=?`,[at,id,at]),
      stmt(db,`UPDATE task44_cases SET state=CASE WHEN state='pending' THEN 'dismissed' ELSE 'expired' END,revision=revision+1,updated=?
        WHERE id=? AND state IN ('pending','active') AND until_ms<=?`,[at,id,at])
    ]);
  }
  await deliverNotices(env);
  await db.batch([
    stmt(db,"DELETE FROM task44_cases WHERE state IN ('released','expired','dismissed') AND updated<? AND (appeal='' OR reply<>'' OR updated<?)",[at-90*DAY,at-180*DAY]),
    stmt(db,"DELETE FROM task44_evidence WHERE verified<?",[at-90*DAY]),
    stmt(db,"DELETE FROM task44_updates WHERE received<?",[at-2*DAY]),
    stmt(db,"DELETE FROM task44_delivery WHERE updated<?",[at-30*DAY]),
    stmt(db,"DELETE FROM task44_log WHERE at<?",[at-90*DAY]),
  ]);
}
