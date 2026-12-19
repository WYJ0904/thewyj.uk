import { apiError, sameOriginResult, sha256Hex } from './cloudflare-foundation.mjs';
import { response, requestId, routeRateLimit } from './server-http.mjs';
import { readFileJson } from './secure-file-policy.mjs';
import { resolveTask12Account } from './task12-auth.mjs';
import { task20TokenFromRequest } from './task20-model.mjs';
import { calculate, lockQuote, resourceRequest } from './task69-pricing.mjs';
import { basic, meters } from './task70-providers.mjs';
import { acknowledgeTrial } from './task22-service.mjs';
import { trialLessons } from './task76-lessons.mjs';
import { trialOn, guestSession, dayTag, clockDay } from './task76-guest.mjs';

export async function admitGuest(db,{id,session,at,tag,ceiling}) {
  if (!Number.isSafeInteger(ceiling) || ceiling<=0 || ceiling>20_000) return false;
  const day=clockDay(at);
  // A single serialized insert holds the maximum before dispatch. The day tag
  // rotates independently of cookies, and neither counter joins the wallet.
  const row=await db.prepare(`INSERT INTO task76_ai(id,session,day,address_tag,ceiling,cost,created)
    SELECT ?1,?2,?3,?4,?5,?5,?6
    WHERE EXISTS(SELECT 1 FROM task76_sessions WHERE id=?2 AND expires>?6 AND owner IS NULL)
      AND (SELECT count(*)<10 AND coalesce(sum(cost),0)+?5<=20000 FROM task76_ai WHERE day=?3 AND address_tag=?4)
      AND (SELECT coalesce(sum(cost),0)+?5<=5000000 FROM task76_ai WHERE day=?3)
      AND (SELECT coalesce(sum(cost),0)+?5<=150000000 FROM task76_ai WHERE day>=?7 AND day<=?3)
    ON CONFLICT(id) DO NOTHING RETURNING id`).bind(id,session,day,tag,ceiling,at,day.slice(0,7)+'-01').first();
  return !!row;
}

export async function askGuest(context,session,body,ports={}) {
  const {env,request}=context, db=env.WYJ_DB, at=Date.now();
  const ip=request.headers.get('CF-Connecting-IP');
  const tag=await dayTag(env,ip,at);
  const question=body.question.trim();
  const id=await sha256Hex(session+':'+body.id);
  const input={messages:[{role:'system',content:'Explain this language-learning question briefly in '+body.locale+'.'},
    {role:'user',content:question}],max_tokens:192};
  const lines=meters(basic,input);
  const quote=await lockQuote({db,...ports,membershipForBilling:async()=>({version:'membership.v1',
    userId:session,paidMember:false,asOf:new Date(at).toISOString()})},
    session,resourceRequest({product:'aeris',resource:'ai',thinking:'off',lines}),at);
  const ceiling=quote.estimate.costMicros;
  if (!await admitGuest(db,{id,session,at,tag,ceiling})) {
    const existing=await db.prepare("SELECT answer FROM task76_ai WHERE id=? AND session=? AND question=? AND status='done'").bind(id,session,question).first();
    return existing?.answer || null;
  }
  try {
    const result=await env.AI.run(basic,input);
    const usage=[result.usage?.prompt_tokens,result.usage?.completion_tokens];
    if (!usage[0] || !usage[1] || typeof result.response!=='string') throw Error('USAGE_UNKNOWN');
    const cost=calculate(quote,{outcome:'success',usage:usage.map(units=>({units}))}).costMicros;
    const answer=result.response.slice(0,4096);
    await db.prepare("UPDATE task76_ai SET cost=?,status='done',question=iif(session='', '', ?),answer=iif(session='', '', ?) WHERE id=? AND status='held'")
      .bind(cost,question,answer,id).run();
    return answer;
  } catch {
    await db.prepare("UPDATE task76_ai SET status='review' WHERE id=? AND status='held'").bind(id).run();
    throw Error('GUEST_AI_UNAVAILABLE');
  }
}

const trialActions = new Map([
  ['POST /api/trial76/session', 'session'],
  ['POST /api/trial76/archive', 'archive'],
  ['POST /api/trial76/profile', 'profile'],
  ['POST /api/trial76/received', 'received'],
  ['POST /api/trial76/lessons', 'lessons'],
  ['POST /api/trial76/answer', 'answer'],
  ['POST /api/trial76/study', 'study'],
  ['POST /api/trial76/ask', 'ask'],
]);
export async function handleTrial(context) {
  const {request,env}=context, url=new URL(request.url);
  if (!url.pathname.startsWith('/api/trial76/')) return null;
  const action=trialActions.get(request.method+' '+url.pathname);
  if(!action) return apiError('trial_route','Not found',404,requestId(context));
  const fail=(code,status=400)=>apiError(code,'试玩请求未完成',status,requestId(context));
  const ok=(data={},cookie)=>response({ok:true,...data},200,context,{'Cache-Control':'private, no-store',...(cookie?{'Set-Cookie':cookie}:{})});
  if (!trialOn(env)) return action==='session'||action==='archive'?ok({enabled:false}):fail('trial_disabled',404);
  if (request.method!=='POST'||url.search||!sameOriginResult(request).allowed||
      request.headers.get('Origin')!==url.origin || request.headers.get('X-Trial')!=='1') return fail('trial_origin',403);
  try {
    const db=env.WYJ_DB;
    if (['session','ask','lessons','answer'].includes(action)) {
      const subject=await dayTag(env,request.headers.get('CF-Connecting-IP'),Date.now());
      const rate=await routeRateLimit(context,{d1RateLimit:true},{limit:60,window:60},{scope:'trial76:'+action,subject});
      if (!rate.allowed || rate.degraded) return fail('trial_throttled',429);
    }
    const body=await readFileJson(request,4096);
    if (!body || typeof body!=='object'||Array.isArray(body)) return fail('trial_input');
    if (action==='received') {
      if (!/^[a-zA-Z0-9_-]{16,128}$/.test(body.grant)) return fail('trial_input');
      return await acknowledgeTrial(db,env.WYJ_STORAGE,body.grant) ? ok() : fail('trial_receipt',409);
    }
    const auth=await resolveTask12Account(context,{touch:false});
    if (action==='archive' && !auth.authenticated) return fail('trial_auth',401);
    if (action!=='archive' && (auth.authenticated || task20TokenFromRequest(request))) return fail('trial_guest_only',403);
    const guest=action==='archive'?null:await guestSession(context,action==='session');
    if (action==='session') return ok({enabled:true,ai:!!env.AI && env.TASK70_AI_ENABLED==='true'},guest.cookie);
    if (!guest && action!=='archive') return fail('trial_expired',401);
    if (action==='lessons') return ok({lessons:await trialLessons(db,guest.id)});
    if (action==='answer') {
      const saved=await trialLessons(db,guest.id,body);
      return saved ? ok(saved) : fail('trial_answer',409);
    }
    if (action==='profile'||action==='archive') {
      const row=await db.prepare('SELECT id,locale,language,quiz,expires FROM task76_sessions WHERE '+(guest?"id=? AND owner IS NULL AND expires>unixepoch('subsec')*1000":'owner=?'))
        .bind(guest?.id||auth.account.id).first();
      if (!row) return ok({profile:null});
      const history=(await db.prepare("SELECT question,answer FROM task76_ai WHERE session=? AND status='done' ORDER BY created DESC LIMIT 10").bind(row.id).all()).results;
      return ok({remainingMs:guest?Math.max(0,row.expires-Date.now()):undefined,profile:{locale:row.locale,language:row.language,quiz:JSON.parse(row.quiz),history}});
    }
    if (!['zh-CN','en','ja','ja-JP','en-US'].includes(body.locale)) return fail('trial_locale');
    if (action==='study' && ['english','japanese','en','ja'].includes(body.language) &&
        Number.isInteger(body.correct)&&Number.isInteger(body.count)&&body.correct>=0&&body.count>=body.correct&&body.count<=10) {
      const items=body.items;
      if (items!==undefined && (!Array.isArray(items) || items.length!==body.count ||
          items.some(x=>typeof x?.prompt!=='string'||x.prompt.length>100||typeof x.correct!=='boolean') ||
          items.filter(x=>x.correct).length!==body.correct)) return fail('trial_input');
      const saved=await db.prepare(`UPDATE task76_sessions SET language=?,locale=?,
          quiz=json_patch(json_remove(quiz,'$.items'),?) WHERE id=? AND owner IS NULL
          AND expires>unixepoch('subsec')*1000 RETURNING id`)
        .bind(body.language,body.locale,JSON.stringify({correct:body.correct,count:body.count,items:items?.map(({prompt,correct})=>({prompt,correct}))}),guest.id).first();
      if(!saved)return fail('trial_expired',401);
      return ok();
    }
    if (action==='ask' && env.AI && env.TASK70_AI_ENABLED==='true' && typeof body.question==='string' &&
        body.question.trim() && body.question.length<=512 && /^[a-f0-9-]{36}$/.test(body.id)) {
      const answer=await askGuest(context,guest.id,body);
      return answer ? ok({answer}) : fail('trial_budget',429);
    }
    return fail('trial_input');
  } catch { return fail('trial_unavailable',503); }
}
