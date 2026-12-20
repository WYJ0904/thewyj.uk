import { apiError, enforceD1RateLimit, featureFlags, jsonResponse, sha256Hex } from './cloudflare-foundation.mjs';
import { resolveTask12Account } from './task12-auth.mjs';
import { enrichAccountsWithTask13 } from './task13-service.mjs';
import { hasLanguageEntitlement } from './task15-model.mjs';
import { readFeatureSnapshot } from './task25-service.mjs';
import { POINTS_BY_ID } from './task26-catalog.mjs';
import { membershipForBilling } from './task67-entitlements.mjs';
import { metered, unified } from './task70-ai.mjs';
import { basic, selectedModel, selectable } from './task70-providers.mjs';

const routes = ['GET /api/learning/diagnosis', 'POST /api/learning/diagnosis'];
const columns = 'id,model,locale,created,cursor,status';
const locales = ['zh-CN','en','ja'];
const fields = ['analysis','plan'];
function content(raw) {
  try {
    const obj = typeof raw.response === 'string' ? JSON.parse(raw.response) : raw.response;
    if (fields.every(k => typeof obj[k] === 'string' && obj[k].trim() && obj[k].length <= 3000))
      return obj.analysis.trim() + '\n\n' + obj.plan.trim();
  } catch { /* invalid provider JSON */ }
  return null;
}

export async function diagnosisProgress(db, user, language, {days,skill}={}, now=Date.now()) {
  const cutoff=days?new Date(now-Number(days)*86400000).toISOString():'';
  const {results} = await db.prepare(`SELECT knowledge_id AS topic,question_id AS question,
      count(*) AS attempts,sum(1-correct) AS errors,max(seq) AS cursor, sum(source='review') AS reviews, min(accepted_at) AS first, max(accepted_at) AS last
    FROM task26_learning_events WHERE user_id=? AND language=? AND kind='answer_submitted'
      AND correct IS NOT NULL AND accepted_at>=? GROUP BY knowledge_id,question_id ORDER BY cursor DESC`).bind(user,language,cutoff).all();
  const topics = new Map(), mistakes = [];
  let attempts = 0, errors = 0, reviews = 0, first, last;
  for (const row of results) {
    const point = POINTS_BY_ID.get(row.topic);
    if(skill && point?.questions.find(q=>q.id===row.question)?.kind!==skill)continue;
    attempts += row.attempts;
    errors += row.errors;
    reviews += row.reviews;
    if (!first || row.first<first) first=row.first;
    if (!last || row.last>last) last=row.last;
    const item = topics.get(row.topic) || {id:row.topic,label:point?.label || point?.word || row.topic,errors:0,attempts:0};
    item.attempts += row.attempts;
    item.errors += row.errors;
    topics.set(row.topic,item);
    if (row.errors) mistakes.push({prompt:point?.questions.find(q=>q.id===row.question)?.prompt || item.label,errors:row.errors});
  }
  const weak = [...topics.values()].filter(x=>x.errors && POINTS_BY_ID.has(x.id))
    .sort((a,b)=>b.errors/b.attempts - a.errors/a.attempts || b.errors-a.errors).slice(0,5);
  const builtin=[...topics.keys()].filter(id=>POINTS_BY_ID.get(id)?.language===language).length;
  return {language,cursor:results[0]?.cursor || 0,attempts,errors,topics:builtin,reviews,first,last,
    total:[...POINTS_BY_ID.values()].filter(x=>x.language===language && (!skill || x.questions.some(q=>q.kind===skill))).length,
    mistakes:mistakes.sort((a,b)=>b.errors-a.errors).slice(0,5),weak};
}

async function modelFor(context, actor) {
  if (!unified(context)) return null;
  const model = await selectedModel(context,actor,basic,'learning');
  const member = await membershipForBilling(context.env.WYJ_DB,actor.id);
  const option = selectable(context.env,member).find(m=>m.id===model && !m.reason);
  return option ? {id:model,name:option.name} : null;
}

async function generate(context,actor,stats,model,locale) {
  const db = context.env.WYJ_DB;
  const params = [actor.id,stats.language,stats.cursor,model];
  // Retain only Task70's derived operation ID for reconciliation, never the caller's header.
  const key = context.request.headers.get('X-Idempotency-Key') || context.data?.requestId;
  if (!key) throw new Error('request id required');
  const part = 'diagnosis:'+crypto.randomUUID();
  const id = await sha256Hex(JSON.stringify([actor.id,key,'learning',part]));
  const claim = await db.prepare(`INSERT INTO task82_reports
    (user_id,language,cursor,model,locale,created,status,snapshot,operation_id)
    VALUES(?,?,?,?,?,?,'processing',?,?)
    ON CONFLICT(user_id,language,cursor,model) DO UPDATE SET
      status='processing',created=excluded.created,locale=excluded.locale,operation_id=excluded.operation_id
    WHERE status='declined' RETURNING id`)
    .bind(...params,locale,Date.now(),JSON.stringify(stats),id).first();
  if (!claim) return;
  const signal = AbortSignal.timeout(90000);
  const {first,last,cursor,...summary}=stats;
  const input = {messages:[
    {role:'system',content:'Tutor. Respond in '+locale+'. Use only these graded practice aggregates. Explain weak topics and propose specific short exercises. Do not invent scores or dates. Return JSON with analysis and plan strings.'},
    {role:'user',content:JSON.stringify({...summary,weak:stats.weak.map(({label,attempts,errors})=>({label,attempts,errors}))})}
  ],max_tokens:700,temperature:0.1,response_format:{type:'json_schema',json_schema:{
    type:'object',properties:{analysis:{type:'string'},plan:{type:'string'}},required:fields,additionalProperties:false
  }}};
  let authorized = false;
  try {
    const {raw} = await metered(context,actor,'learning',model,input,{
      part,signal,validate:r=>!!content(r),
      authorize:async()=>{
        const auth = await resolveTask12Account(context,{touch:false});
        if (!auth.authenticated || auth.account.id!==actor.id || (await modelFor(context,actor))?.id!==model)
          throw new Error('authorization changed');
        const active = await db.prepare("SELECT id FROM task82_reports WHERE operation_id=? AND user_id=? AND status='processing'")
          .bind(id,actor.id).first();
        if (!active) throw new Error('report removed');
        authorized = true;
      }
    });
    await db.prepare("UPDATE task82_reports SET status='ready',report=? WHERE id=? AND user_id=? AND status='processing'")
      .bind(content(raw),claim.id,actor.id).run();
  } catch {
    // Never re-dispatch an ambiguous operation, including interrupted final settlement.
    const bill = await db.prepare('SELECT state FROM task70_ai WHERE id=?').bind(id).first();
    const status = !authorized && (!bill || bill.state==='void') ? 'declined' : 'review';
    await db.prepare("UPDATE task82_reports SET status=? WHERE id=? AND user_id=? AND status='processing'")
      .bind(status,claim.id,actor.id).run();
  }
}

function visible(row) {
  if (row.status==='processing' && Date.now()-row.created>180000) return {...row,status:'review'};
  return row;
}

export async function diagnosisQueue(db,user,language) {
  const {results}=await db.prepare(`SELECT id,report_id,topic FROM task82_pending
    WHERE user_id=? AND language=? ORDER BY id`).bind(user,language).all();
  return results.map(row=>{
    const point=POINTS_BY_ID.get(row.topic);
    return {...row,label:point?.label || point?.word || row.topic,available:point?.language===language};
  });
}

async function adoption(db,user,data,ok,fail) {
  const {language,action,report,topics,remove}=data;
  if (action==='remove') {
    if (!Number.isSafeInteger(remove) || remove<1) return fail(400);
    // A different session may have completed the exercise since this queue was shown.
    await db.prepare(`UPDATE task82_actions SET removed=?
      WHERE id IN (SELECT id FROM task82_pending WHERE id=? AND user_id=? AND language=?)`)
      .bind(Date.now(),remove,user,language).run();
    return ok({pending:await diagnosisQueue(db,user,language)});
  }
  if (action!=='adopt' || !Number.isSafeInteger(report) || report<1 || !Array.isArray(topics)
      || !topics.length || topics.length>5 || new Set(topics).size!==topics.length
      || topics.some(t=>POINTS_BY_ID.get(t)?.language!==language)) return fail(400);
  const row=await db.prepare(`SELECT snapshot FROM task82_reports
    WHERE id=? AND user_id=? AND language=? AND status='ready'`).bind(report,user,language).first();
  if (!row) return fail(404);
  const weak=JSON.parse(row.snapshot).weak;
  if (topics.some(t=>!weak.some(w=>w.id===t))) return fail(400);
  // One statement serializes overlapping selections and rechecks ownership if erasure raced the preview.
  const result=await db.prepare(`INSERT INTO task82_actions(report_id,topic,created,cursor)
    SELECT r.id,j.value,?,coalesce((SELECT max(seq) FROM task26_learning_events WHERE user_id=r.user_id AND language=r.language),0)
    FROM task82_reports r JOIN json_each(?) j
    WHERE r.id=? AND r.user_id=? AND r.language=? AND r.status='ready'
      AND NOT EXISTS(SELECT 1 FROM task82_pending p WHERE p.user_id=r.user_id AND p.language=r.language AND p.topic=j.value)
    ON CONFLICT(report_id,topic) DO NOTHING`)
    .bind(Date.now(),JSON.stringify(topics),report,user,language).run();
  return ok({added:result.meta.changes,pending:await diagnosisQueue(db,user,language)});
}

export async function handleTask82Request(context) {
  const {request,env} = context, url = new URL(request.url);
  if (url.pathname!=='/api/learning/diagnosis') return null;
  const id = context.data?.requestId || '';
  const ok = data=>jsonResponse({ok:true,...data},200,id,{'Cache-Control':'private, no-store'});
  const fail = status=>apiError('diagnosis_'+status,'Learning diagnosis unavailable',status,id);
  if (!routes.includes(request.method+' '+url.pathname)) return fail(405);
  const flags = featureFlags(env), post = request.method==='POST', db = env.WYJ_DB;
  if (env.TASK82_DIAGNOSIS_ENABLED!=='true' || !flags.task26AdaptiveLearning ||
      !flags.task12CloudAccounts || !flags.task25FeatureFlags || !flags.task11CloudReads)
    return post ? fail(403) : ok({enabled:false});
  const auth = await resolveTask12Account(context,{touch:false});
  if (!auth.authenticated) return fail(401);
  let data;
  if (post) {
    if (!flags.task11CloudWrites || request.headers.get('Origin')!==url.origin) return fail(403);
    if (url.search || request.headers.get('Content-Type')?.split(';')[0]!=='application/json' ||
        !(Number(request.headers.get('Content-Length'))<=1024)) return fail(400);
    const reader = request.body?.getReader();
    if (!reader) return fail(400);
    const bytes = new Uint8Array(1024);
    let length=0;
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if (length+value.length>bytes.length) { await reader.cancel(); return fail(413); }
      bytes.set(value,length);
      length+=value.length;
    }
    try { data=JSON.parse(new TextDecoder().decode(bytes.subarray(0,length))); } catch { return fail(400); }
    const allowed=data?.action==='adopt'?['language','locale','action','report','topics','confirmed']:
      data?.action==='remove'?['language','locale','action','remove','confirmed']:['language','model','locale','cursor'];
    if (!data || Object.keys(data).some(k=>!allowed.includes(k)) ||
        !locales.includes(data.locale)) return fail(400);
  } else {
    data = Object.fromEntries(url.searchParams);
    for(const k of url.searchParams.keys()){
      if(url.searchParams.getAll(k).length!==1)return fail(400);
      if(k==='language')continue;
      if(k==='days' && ['7','30','90'].includes(data.days))continue;
      if(k==='skill' && ['meaning','reading','spelling','cloze'].includes(data.skill))continue;
      if(!['before','report'].includes(k) || !/^[1-9]\d{0,14}$/.test(data[k]))return fail(400);
    }
    if(data.report && (data.days || data.skill))return fail(400);
  }
  const {language} = data;
  if (!['english','japanese'].includes(language)) return fail(400);
  const user = auth.account.id;
  const rate = await enforceD1RateLimit(context,{enabled:flags.d1RateLimit,limit:post?8:90,
    windowSeconds:60,scope:'task82:'+request.method,subject:user});
  if (!rate.allowed) return fail(429);
  const [actor] = await enrichAccountsWithTask13(db,[auth.account],{readOnly:true});
  const snapshot = await readFeatureSnapshot(db,user);
  if (!hasLanguageEntitlement(actor,language) || !snapshot.flags.adaptive_learning?.enabled ||
      !snapshot.flags.mastery_score?.enabled) return post ? fail(403) : ok({enabled:false});
  const canAdopt=env.TASK82_ACTIONS_ENABLED==='true' && snapshot.flags.adaptive_review?.enabled;
  if (post && data.action) {
    if (!canAdopt || data.confirmed!==true) return fail(403);
    return adoption(db,user,data,ok,fail);
  }
  if (data.report) {
    const report = await db.prepare(`SELECT ${columns},snapshot,report FROM task82_reports
      WHERE id=? AND user_id=? AND language=? AND status='ready'`).bind(Number(data.report),user,language).first();
    if (!report) return fail(404);
    const source=JSON.parse(report.snapshot);
    let suggestions=[];
    if (canAdopt) {
      const {results}=await db.prepare(`SELECT topic FROM task82_actions WHERE report_id=?
        UNION SELECT topic FROM task82_pending WHERE user_id=? AND language=?`).bind(report.id,user,language).all();
      suggestions=source.weak.filter(w=>POINTS_BY_ID.get(w.id)?.language===language)
        .map(w=>({id:w.id,label:w.label,used:results.some(p=>p.topic===w.id)}));
    }
    return ok({enabled:true,report:{...report,snapshot:source},suggestions});
  }
  const stats = await diagnosisProgress(db,user,language,data);
  // Report identity is keyed by the unfiltered cursor. Never reuse it for a filtered view.
  const model = data.days || data.skill ? null : await modelFor(context,actor);
  if (post) {
    if (!model || model.id!==data.model || !stats.attempts || data.cursor!==stats.cursor) return fail(409);
    await generate(context,actor,stats,model.id,data.locale);
  }
  const {results} = await db.prepare(`SELECT ${columns} FROM task82_reports
    WHERE user_id=? AND language=? AND id<? ORDER BY id DESC LIMIT 11`)
    .bind(user,language,Number(data.before || Number.MAX_SAFE_INTEGER)).all();
  const current = model && await db.prepare(`SELECT ${columns} FROM task82_reports
    WHERE user_id=? AND language=? AND model=? AND cursor=?`).bind(user,language,model.id,stats.cursor).first();
  return ok({enabled:true,stats,model,pending:canAdopt?await diagnosisQueue(db,user,language):[],current:current && visible(current),history:results.slice(0,10).map(visible),more:results.length>10});
}
