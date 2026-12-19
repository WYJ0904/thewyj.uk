import { logServerError } from "./server-log.mjs";
import {parseMoney} from '../../js/finance/money.js';
import {apiError,featureFlags,jsonResponse} from './cloudflare-foundation.mjs';
import {Task12Error} from './task12-model.mjs';
import {resolveTask12Account} from './task12-auth.mjs';
import {accountMembershipState} from './task13-service.mjs';
import {securityRate} from './task27-auth.mjs';
import {createTextShare,readTextShare} from './task14-service.mjs';
import {Task14Error} from './task14-model.mjs';
import {Task15Error} from './task15-model.mjs';
import {validateWorkflowConfig} from './task15-tools.mjs';
import {eligible} from './task42-worker.mjs';
import {check,keys,choices,validateRule,RuleError} from '../../js/tools/workflow-rule.js';

function deny(message='需要工具箱和云端保存权限') {
  throw new Task15Error(message,403,'workflow_denied');
}
function label(s,limit=80) {
  check(typeof s==='string' && s.trim() && s.length<=limit,'请检查名称或描述长度');
  return s.trim();
}
function changed(result) {
  if (!result.meta.changes) throw new Task15Error('内容已变更或达到上限，请刷新后重试',409,'workflow_conflict');
}
const uuid=()=>crypto.randomUUID();

// Discard identifiers, timestamps, names, free text and all account-specific values.
// Private descriptions live outside the portable definition.
export function portable(input) {
  if (input?.schema_version===2) {
    validateRule(input,false,parseMoney);
    return {...input,conditions:input.conditions.map(c=>({...c,value:choices[c.field]?c.value:''}))};
  }
  check(Array.isArray(input?.steps) && input.steps.every(s=>typeof s?.tool_id==='string'));
  const manual=validateWorkflowConfig(input,input?.name);
  check(manual.steps.length>0);
  return {schema_version:1,steps:manual.steps.map(({tool_id,enabled,config})=>{
    check(typeof tool_id==='string' && Object.values(config).every(x=>['string','number'].includes(typeof x)));
    return {tool_id,enabled,config:tool_id==='text-watermark'?{color:'#ffffff',text:'请填写水印'}:config};
  })};
}

export function verifyPortable(definition) {
  if (definition?.schema_version===2) return validateRule(definition,true);
  keys(definition,['schema_version','steps']);
  check(definition.schema_version===1 && Array.isArray(definition.steps) && definition.steps.length<=20);
  const now=new Date().toISOString();
  return portable({schema_version:1,id:'wf_sample01',name:'手动模板',created_at:now,updated_at:now,
    steps:definition.steps.map((step,i)=>{
      keys(step,['tool_id','enabled','config']);
      return {...step,id:'step_sample'+i};
    })});
}

export async function workflowCommand(env,actor,p,flags=featureFlags(env)) {
  const db=env.WYJ_DB,user=actor.id,now=new Date().toISOString();
  const stmt=(sql,...args)=>db.prepare(sql).bind(...args);
  const own=(sql,...args)=>stmt(sql,user,...args);
  const {op,id}=p;
  if (op==='pause' || op==='delete') {
    changed(await (op==='pause'
      ? stmt("UPDATE task42_flows SET active=0,grant_id='',updated_at=? WHERE user_id=? AND id=?",now,user,id)
      : own('DELETE FROM task42_flows WHERE user_id=? AND id=?',id)).run());
    return {};
  }
  if (op==='cancel') {
    changed(await stmt(`UPDATE task42_runs SET status=CASE WHEN completed>0 THEN 'partial' ELSE 'cancelled' END,
      finished=?,error='stopped' WHERE flow IN (SELECT id FROM task42_flows WHERE user_id=?)
      AND id=? AND status IN ('waiting','running')`,now,user,id).run());
    return {};
  }
  if (op==='removeTemplate') {
    changed(await own('DELETE FROM task42_templates WHERE user_id=? AND id=?',id).run());
    return {};
  }
  if (op==='revoke') {
    changed(await stmt(`UPDATE task14_shares SET state='deleted',content_text='',deleted_at=?,updated_at=?
      WHERE owner_user_id=? AND id=? AND id IN (SELECT share_id FROM task42_links WHERE share_id=?)`,now,now,user,id,id).run());
    return {};
  }
  if (!eligible(actor,'inbox')) deny();
  const authorize=trigger=>{
    if (!eligible(actor,trigger) || (trigger!=='inbox' && !flags.task16CloudReads)) deny('需要有效的财务访问权限');
  };
  if (op==='list') {
    const [flows,templates,links]=await db.batch([
      own(`SELECT f.id,f.name,f.latest,f.active,f.updated_at,v.rule FROM task42_flows f
        JOIN task42_versions v ON f.id=v.flow AND f.latest=v.version WHERE f.user_id=? ORDER BY f.updated_at DESC`),
      own('SELECT id,name,description,definition FROM task42_templates WHERE user_id=? ORDER BY updated_at DESC'),
      own(`SELECT s.id,l.template,s.expires_at,s.view_count,s.state FROM task42_links l JOIN task14_shares s
        ON s.id=l.share_id WHERE s.owner_user_id=? ORDER BY s.created_at DESC LIMIT 100`),
    ]);
    return {flows:flows.results.map(f=>({...f,rule:JSON.parse(f.rule)})),
      templates:templates.results.map(t=>({...t,definition:JSON.parse(t.definition)})),links:links.results};
  }
  if (op==='save') {
    const rule=validateRule(p.rule,false,parseMoney),name=label(p.name);
    authorize(rule.trigger);
    check(typeof id==='string' && /^[a-f0-9-]{36}$/.test(id) && Number.isSafeInteger(p.base) && p.base>=0);
    const json=JSON.stringify(rule);
    const cur=await own(`SELECT latest,name,rule FROM task42_flows f JOIN task42_versions v
      ON f.id=v.flow AND f.latest=v.version WHERE user_id=? AND f.id=?`,id).first();
    if (cur?.rule===json) {
      if (cur.name!==name) {
        check(cur.latest===p.base,'版本已更新');
        changed(await stmt('UPDATE task42_flows SET name=?,updated_at=? WHERE user_id=? AND id=? AND latest=?',
          name,now,user,id,p.base).run());
      }
      return {id,version:cur.latest};
    }
    const [result]=await db.batch([
      p.base===0 ? stmt(`INSERT INTO task42_flows(id,user_id,name,updated_at)
        SELECT ?,?,?,? WHERE (SELECT count(*) FROM task42_flows WHERE user_id=?)<50 ON CONFLICT DO NOTHING`,id,user,name,now,user)
        : stmt('UPDATE task42_flows SET name=?,latest=latest+1,updated_at=? WHERE user_id=? AND id=? AND latest=?',name,now,user,id,p.base),
      stmt('INSERT INTO task42_versions(flow,version,rule,saved_at) SELECT ?,?,?,? WHERE changes()=1',id,p.base+1,json,now),
    ]);
    changed(result);
    return {id,version:p.base+1};
  }
  if (op==='enable') {
    check(p.consent===true,'需明确授权');
    const rule=validateRule(p.rule,false,parseMoney);
    authorize(rule.trigger);
    changed(await stmt(`UPDATE task42_flows SET active=latest,grant_id=?,trigger_type=?,updated_at=?
      WHERE user_id=? AND id=? AND latest=? AND active=? AND active!=latest
      AND EXISTS(SELECT 1 FROM task42_versions WHERE flow=? AND version=? AND rule=?)`,
      uuid(),rule.trigger,now,user,id,p.version,p.active,id,p.version,JSON.stringify(rule)).run());
    return {};
  }
  if (op==='record') {
    authorize('confirmed');
    const record=await own(`SELECT t.id AS recordId FROM task42_flows f JOIN task42_runs r ON r.flow=f.id
      JOIN task16_finance_transactions t ON t.user_id=f.user_id AND t.id=r.record_id
      WHERE f.user_id=? AND r.id=? AND r.source!='inbox' AND t.status='active' AND t.system_superseded_by=''`,id).first();
    check(record,'该记录已不可用');
    return record;
  }
  if (op==='history') {
    const before=p.before||Number.MAX_SAFE_INTEGER;
    check(Number.isSafeInteger(before));
    const [runs,versions]=await db.batch([
      own(`SELECT r.id,r.version,r.source,r.status,r.created,r.started,r.finished,r.branch,r.completed,
        r.receipts,r.error,r.attempts,v.rule,f.active=r.version AND f.grant_id=r.grant_id AS current_grant
        FROM task42_flows f JOIN task42_runs r ON r.flow=f.id JOIN task42_versions v ON v.flow=r.flow AND v.version=r.version
        WHERE f.user_id=? AND f.id=? AND r.id<? ORDER BY r.id DESC LIMIT 20`,id,before),
      own(`SELECT v.version,v.saved_at,v.rule FROM task42_versions v JOIN task42_flows f ON f.id=v.flow
        WHERE f.user_id=? AND f.id=? ORDER BY v.version DESC LIMIT 20`,id),
    ]);
    return {versions:versions.results.map(v=>({...v,rule:JSON.parse(v.rule)})),
      runs:runs.results.map(({rule,receipts,...r})=>({...r,steps:JSON.parse(rule)[r.branch]||[],receipts:JSON.parse(receipts)}))};
  }
  if (op==='retry') {
    const run=await own(`SELECT source FROM task42_runs r JOIN task42_flows f ON f.id=r.flow WHERE f.user_id=? AND r.id=?`,id).first();
    check(run);
    authorize(run.source);
    changed(await stmt(`UPDATE task42_runs SET status='waiting',finished=NULL,error='' WHERE id=? AND attempts<4
      AND status IN ('failed','partial') AND error IN ('delivery','guard')
      AND EXISTS(SELECT 1 FROM task42_flows f WHERE f.id=task42_runs.flow AND user_id=?
      AND f.active=task42_runs.version AND f.grant_id=task42_runs.grant_id)`,id,user).run());
    return {};
  }
  if (op==='template') {
    const definition=p.copy ? verifyPortable(p.definition) : portable(p.definition);
    const name=label(p.name),description=p.description?label(p.description,240):'';
    const template=id||uuid();
    if (id) changed(await stmt('UPDATE task42_templates SET name=?,description=?,updated_at=? WHERE user_id=? AND id=?',
      name,description,now,user,id).run());
    else changed(await stmt(`INSERT INTO task42_templates SELECT ?,?,?,?,?,?
      WHERE (SELECT count(*) FROM task42_templates WHERE user_id=?)<50`,template,user,name,description,JSON.stringify(definition),now,user).run());
    return {id:template};
  }
  if (op==='share') {
    if (!flags.task14CloudWrites || !flags.task14TemporaryPrimary) deny('临时分享不可用');
    const t=await own('SELECT definition FROM task42_templates WHERE user_id=? AND id=?',id).first();
    check(t);
    const definition=verifyPortable(JSON.parse(t.definition));
    const share=await createTextShare(db,actor,env,{content:JSON.stringify({format:'aeris-template-1',definition}),
      minutes:p.minutes,max_views:100},'text',{idempotencyKey:label(p.key)});
    await stmt('INSERT INTO task42_links VALUES(?,?) ON CONFLICT DO NOTHING',share.id,id).run();
    return {share};
  }
  if (op==='available') {
    if (!flags.task14CloudReads) deny();
    check(typeof id==='string' && await stmt(`SELECT 1 FROM task42_links l JOIN task14_shares s ON s.id=l.share_id
      WHERE l.share_id=? AND s.state='active' AND s.expires_at>?`,id,now).first(),'分享已过期或被撤销');
    return {};
  }
  if (op==='import') {
    if (!flags.task14CloudReads) deny();
    check(typeof id==='string' && await stmt('SELECT 1 FROM task42_links WHERE share_id=?',id).first(),'分享无效或已撤销');
    const share=await readTextShare(db,env.WYJ_STORAGE,env,{id});
    return {definition:verifyPortable(JSON.parse(share.content).definition)};
  }
  if (op==='validate') return {definition:verifyPortable(p.definition)};
  throw new RuleError('不支持此操作');
}

export async function handleWorkflows(context) {
  const {env,request}=context;
  if (new URL(request.url).pathname!=='/api/workflows') return null;
  const rid=context.data?.requestId||'', flags=featureFlags(env);
  try {
    if (request.method!=='POST') return apiError('method_not_allowed','仅支持 POST',405,rid);
    if (!flags.cloudFoundation||!flags.task12CloudAccounts||!flags.task15CloudOnly||!flags.task13CloudReads||!flags.cloudReads) deny();
    const auth=await resolveTask12Account(context,{touch:false});
    if (!auth.authenticated) return apiError(auth.code,'请先登录',auth.status,rid);
    await securityRate(context,'POST /api/workflows',auth.account.id,90,60);
    check(Number(request.headers.get('Content-Length')||0)<=49152);
    const bytes=await request.arrayBuffer();
    check(bytes.byteLength<=49152);
    const p=JSON.parse(new TextDecoder().decode(bytes));
    check(p?.user===auth.account.id,'账户已切换，请刷新');
    if (!flags.cloudWrites && !['list','history','validate'].includes(p.op)) deny('云端写入暂不可用');
    const actor={...auth.account,...await accountMembershipState(env.WYJ_DB,auth.account,{readOnly:true})};
    const data=await workflowCommand(env,actor,p,flags);
    return jsonResponse({ok:true,...data},200,rid,{'Cache-Control':'private, no-store'});
  } catch (error) {
    if (error instanceof Task12Error||error instanceof Task15Error||error instanceof Task14Error) return apiError(error.code,error.message,error.status,rid);
    if (error instanceof RuleError||error instanceof SyntaxError) return apiError('workflow_invalid',error instanceof RuleError?error.message:'格式无效',400,rid);
    logServerError("workflow_error", error, { requestId: rid });
    return apiError('workflow_unavailable','工作流暂不可用，请稍后重试',503,rid);
  }
}
