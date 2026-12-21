import { apiError, sameOriginResult, sha256Hex } from './cloudflare-foundation.mjs';
import { response, requestId, routeRateLimit } from './server-http.mjs';
import { readFileJson } from './secure-file-policy.mjs';
import { resolveTask12Account } from './task12-auth.mjs';
import { task20TokenFromRequest } from './task20-model.mjs';
import { enrichAccountWithTask13 } from './task13-service.mjs';
import { calculate, lockQuote, resourceRequest } from './task69-pricing.mjs';
import { basic, meters, normalizeCloudflareOutput } from './task70-providers.mjs';
import { acknowledgeTrial } from './task22-service.mjs';
import { trialLessons, trialLessonCatalog } from './task76-lessons.mjs';
import {
  GUEST_AI_IP_CALL_LIMIT,
  GUEST_AI_IP_COST_MICROS,
  GUEST_AI_SITE_DAILY_MICROS,
  GUEST_AI_SITE_MONTHLY_MICROS,
  trialOn,
  guestSession,
  dayTag,
  clockDay,
  clearedGuestCookie,
  clearGuestData,
  guestInheritanceSummary,
  retryGuestShareClaim,
} from './task76-guest.mjs';
import { buildWorkspacePermissions, guestBudgetStatus } from './task76-permissions.mjs';
import { getEffectiveConfigSnapshot, resolveGuestAiLimits } from './task74-config-runtime.mjs';

const VALID_LOCALES = new Set(['zh-CN', 'en', 'ja', 'ja-JP', 'en-US']);
const VALID_LANGUAGES = new Set(['english', 'japanese', 'en', 'ja']);

function isConfirmedPreDispatchFailure(error) {
  if (!error) return false;
  if (error.billed === false) return true;
  if (error.name === 'AbortError' && error.dispatched !== true) return true;
  const code = String(error.code || error.message || '');
  return code === 'PRE_DISPATCH_ABORT' || code === 'PRE_DISPATCH_VALIDATION';
}

function summarizeArchiveQuiz(rawQuiz) {
  const quiz = rawQuiz && typeof rawQuiz === 'object' ? rawQuiz : {};
  const lessons = quiz.lessons && typeof quiz.lessons === 'object' ? quiz.lessons : {};
  let trialLessonsCompleted = 0;
  let trialLessonAnswers = 0;
  let trialLessonCorrect = 0;
  const trialWrongExercises = [];
  for (const [lessonId, entry] of Object.entries(lessons)) {
    const entries = Object.entries(entry?.results || {});
    trialLessonAnswers += entries.length;
    trialLessonCorrect += entries.filter(([, ok]) => ok === true).length;
    if (entry?.total && entries.length >= entry.total) trialLessonsCompleted += 1;
    for (const [exerciseId, ok] of entries) {
      if (ok === false) trialWrongExercises.push({ lessonId, exerciseId });
    }
  }
  return {
    trialQuizCorrect: Number.isInteger(quiz.correct) ? quiz.correct : 0,
    trialQuizCount: Number.isInteger(quiz.count) ? quiz.count : 0,
    trialLessonsCompleted,
    trialLessonAnswers,
    trialLessonCorrect,
    trialWrongExercises,
  };
}

export async function admitGuest(db,{id,session,at,tag,ceiling}) {
  const limits = resolveGuestAiLimits((await getEffectiveConfigSnapshot(db, new Date(at).toISOString())).config);
  if (!Number.isSafeInteger(ceiling) || ceiling<=0 || ceiling>limits.ipCostMicros) return false;
  const day=clockDay(at);
  // A single serialized insert holds the maximum before dispatch. The day tag
  // rotates independently of cookies, and neither counter joins the wallet.
  const row=await db.prepare(`INSERT INTO task76_ai(id,session,day,address_tag,ceiling,cost,created)
    SELECT ?1,?2,?3,?4,?5,?5,?6
    WHERE EXISTS(SELECT 1 FROM task76_sessions WHERE id=?2 AND expires>?6 AND owner IS NULL)
      AND (SELECT count(*)<${limits.ipCallLimit} AND coalesce(sum(cost),0)+?5<=${limits.ipCostMicros} FROM task76_ai WHERE day=?3 AND address_tag=?4)
      AND (SELECT coalesce(sum(cost),0)+?5<=${limits.siteDailyMicros} FROM task76_ai WHERE day=?3)
      AND (SELECT coalesce(sum(cost),0)+?5<=${limits.siteMonthlyMicros} FROM task76_ai WHERE day>=?7 AND day<=?3)
    ON CONFLICT(id) DO NOTHING RETURNING id`).bind(id,session,day,tag,ceiling,at,day.slice(0,7)+'-01').first();
  return !!row;
}

async function diagnoseAdmissionRejection(db, { id, session, question, at, tag, ceiling }) {
  const limits = resolveGuestAiLimits((await getEffectiveConfigSnapshot(db, new Date(at).toISOString())).config);
  const existing = await db.prepare('SELECT session,question,answer,status,cost FROM task76_ai WHERE id=?1').bind(id).first();
  if (existing) {
    if (existing.session !== session || (existing.question && existing.question !== question)) {
      return { ok: false, code: 'trial_idempotency_conflict', status: 409, retryable: false };
    }
    if (existing.status === 'done') {
      return { ok: true, answer: existing.answer, cached: true, replayed: true, costMicros: 0 };
    }
    if (existing.status === 'held') {
      return { ok: false, code: 'trial_ai_in_progress', status: 409, retryable: true };
    }
    return { ok: false, code: 'trial_ai_review_pending', status: 503, retryable: false };
  }
  const activeSession = await db.prepare('SELECT 1 FROM task76_sessions WHERE id=?1 AND expires>?2 AND owner IS NULL').bind(session, at).first();
  if (!activeSession) return { ok: false, code: 'trial_expired', status: 401, retryable: false };
  const day = clockDay(at);
  const monthStart = day.slice(0, 7) + '-01';
  const [ipRow, dayRow, monthRow] = await Promise.all([
    db.prepare('SELECT count(*) AS calls, coalesce(sum(cost),0) AS cost FROM task76_ai WHERE day=?1 AND address_tag=?2').bind(day, tag).first(),
    db.prepare('SELECT coalesce(sum(cost),0) AS cost FROM task76_ai WHERE day=?1').bind(day).first(),
    db.prepare('SELECT coalesce(sum(cost),0) AS cost FROM task76_ai WHERE day>=?1 AND day<=?2').bind(monthStart, day).first(),
  ]);
  if (Number(ipRow?.calls || 0) >= limits.ipCallLimit) {
    return { ok: false, code: 'trial_budget_ip_calls', status: 429, retryable: false };
  }
  if (Number(ipRow?.cost || 0) + ceiling > limits.ipCostMicros) {
    return { ok: false, code: 'trial_budget_ip_cost', status: 429, retryable: false };
  }
  if (Number(dayRow?.cost || 0) + ceiling > limits.siteDailyMicros) {
    return { ok: false, code: 'trial_budget_site_daily', status: 429, retryable: false };
  }
  if (Number(monthRow?.cost || 0) + ceiling > limits.siteMonthlyMicros) {
    return { ok: false, code: 'trial_budget_site_monthly', status: 429, retryable: false };
  }
  return { ok: false, code: 'trial_budget', status: 429, retryable: false };
}

export async function askGuestDetailed(context, session, body, ports = {}) {
  const { env, request } = context, db = env.WYJ_DB, at = Date.now();
  if (body.model !== undefined && body.model !== basic) {
    return { ok: false, code: 'trial_model_forbidden', status: 403, retryable: false };
  }
  const ip = request.headers.get('CF-Connecting-IP');
  const tag = await dayTag(env, ip, at);
  const question = body.question.trim();
  const id = await sha256Hex(session + ':' + body.id);

  // Explicit opt-in session-scoped cache check (never alters direct askGuest callers' dispatch semantics).
  if (body.useCache === true) {
    const cachedRow = await db.prepare("SELECT answer FROM task76_ai WHERE session=?1 AND question=?2 AND status='done' AND answer<>'' ORDER BY created DESC LIMIT 1")
      .bind(session, question).first();
    if (cachedRow?.answer) {
      return { ok: true, answer: cachedRow.answer, cached: true, replayed: false, costMicros: 0, model: basic };
    }
  }

  const input = {
    messages: [
      { role: 'system', content: 'Explain this language-learning question briefly in ' + body.locale + '.' },
      { role: 'user', content: question },
    ],
    max_tokens: 192,
  };
  const lines = meters(basic, input);
  let quote;
  try {
    quote = await lockQuote(
      {
        db,
        ...ports,
        membershipForBilling: async () => ({
          version: 'membership.v1',
          userId: session,
          paidMember: false,
          asOf: new Date(at).toISOString(),
        }),
      },
      session,
      resourceRequest({ product: 'aeris', resource: 'ai', thinking: 'off', lines }),
      at,
    );
  } catch {
    return { ok: false, code: 'trial_pricing_unavailable', status: 503, retryable: true };
  }
  const ceiling = quote.estimate.costMicros;
  if (!await admitGuest(db, { id, session, at, tag, ceiling })) {
    return diagnoseAdmissionRejection(db, { id, session, question, at, tag, ceiling });
  }
  // Pre-dispatch abort releases the reservation cleanly without charging call count or cost.
  if (ports.signal?.aborted) {
    await db.prepare("DELETE FROM task76_ai WHERE id=?1 AND status='held'").bind(id).run();
    return { ok: false, code: 'trial_ai_cancelled', status: 499, retryable: true };
  }
  let dispatched = false;
  try {
    dispatched = true;
    const raw = await env.AI.run(basic, input);
    const result = normalizeCloudflareOutput(raw);
    const usage = [result.usage?.prompt_tokens, result.usage?.completion_tokens];
    if (!Number.isSafeInteger(usage[0]) || usage[0] <= 0 || !Number.isSafeInteger(usage[1]) || usage[1] <= 0 || typeof result.response !== 'string') {
      throw Error('USAGE_UNKNOWN');
    }
    const cost = calculate(quote, { outcome: 'success', usage: usage.map(units => ({ units })) }).costMicros;
    if (!Number.isSafeInteger(cost) || cost < 0 || cost > ceiling) {
      throw Error('COST_OVERFLOW');
    }
    const answer = result.response.slice(0, 4096);
    await db.prepare("UPDATE task76_ai SET cost=?,status='done',question=iif(session='', '', ?),answer=iif(session='', '', ?) WHERE id=? AND status='held'")
      .bind(cost, question, answer, id).run();
    return { ok: true, answer, cached: false, replayed: false, costMicros: cost, ceilingMicros: ceiling, model: basic };
  } catch (error) {
    if (!dispatched || isConfirmedPreDispatchFailure(error)) {
      await db.prepare("DELETE FROM task76_ai WHERE id=?1 AND status='held'").bind(id).run();
      return { ok: false, code: error?.name === 'AbortError' ? 'trial_ai_cancelled' : 'trial_ai_rejected', status: 503, retryable: true };
    }
    // Post-dispatch unknown cost / missing receipt: retain ceiling as review, never auto-release.
    await db.prepare("UPDATE task76_ai SET status='review' WHERE id=? AND status='held'").bind(id).run();
    return { ok: false, code: 'trial_ai_unavailable', status: 503, retryable: false, reviewPending: true };
  }
}

// Backward-compatible wrapper preserving string return / Error semantics for existing callers.
export async function askGuest(context, session, body, ports = {}) {
  const result = await askGuestDetailed(context, session, body, ports);
  if (result.ok) return result.answer;
  if (result.code?.startsWith('trial_budget') || result.code === 'trial_expired') return null;
  if (result.code === 'trial_pricing_unavailable') throw Error('PRICE_UNVERIFIED');
  if (result.code === 'trial_model_forbidden') throw Error('MODEL_FORBIDDEN');
  throw Error('GUEST_AI_UNAVAILABLE');
}

const trialActions = new Map([
  ['POST /api/trial76/session', 'session'],
  ['POST /api/trial76/permissions', 'permissions'],
  ['POST /api/trial76/budget', 'budget'],
  ['POST /api/trial76/archive', 'archive'],
  ['POST /api/trial76/claim', 'claim'],
  ['POST /api/trial76/profile', 'profile'],
  ['POST /api/trial76/preferences', 'preferences'],
  ['POST /api/trial76/clear', 'clear'],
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
  const fail=(code,status=400,extra={})=>apiError(code,'试玩请求未完成',status,requestId(context),extra);
  const ok=(data={},cookie)=>response({ok:true,...data},200,context,{'Cache-Control':'private, no-store',...(cookie?{'Set-Cookie':cookie}:{})});
  if (!trialOn(env)) {
    if (action==='session'||action==='archive') return ok({enabled:false});
    if (action==='permissions') {
      const permissions=await buildWorkspacePermissions({env,account:null,guest:null,ip:null});
      return ok({enabled:false,permissions});
    }
    return fail('trial_disabled',404);
  }
  if (request.method!=='POST'||url.search||!sameOriginResult(request).allowed||
      request.headers.get('Origin')!==url.origin || request.headers.get('X-Trial')!=='1') return fail('trial_origin',403);
  try {
    const db=env.WYJ_DB;
    if (['session','ask','lessons','answer','clear','claim','preferences'].includes(action)) {
      const subject=await dayTag(env,request.headers.get('CF-Connecting-IP'),Date.now());
      const rate=await routeRateLimit(context,{d1RateLimit:true},{limit:60,window:60},{scope:'trial76:'+action,subject});
      if (!rate.allowed || rate.degraded) return fail('trial_throttled',429,{retryable:true});
    }
    const body=await readFileJson(request,4096);
    if (!body || typeof body!=='object'||Array.isArray(body)) return fail('trial_input');
    if (action==='received') {
      if (!/^[a-zA-Z0-9_-]{16,128}$/.test(body.grant)) return fail('trial_input');
      const receipt=await acknowledgeTrial(db,env.WYJ_STORAGE,body.grant,{detailed:true});
      return receipt.acknowledged ? ok({duplicate:receipt.duplicate,cleanupPending:receipt.cleanupPending}) : fail('trial_receipt',409);
    }
    const auth=await resolveTask12Account(context,{touch:false});
    const ip=request.headers.get('CF-Connecting-IP');
    if (action==='permissions') {
      const account=auth.authenticated ? await enrichAccountWithTask13(db,auth.account).catch(()=>auth.account) : null;
      const guest=auth.authenticated ? null : await guestSession(context,false);
      const permissions=await buildWorkspacePermissions({env,account,guest,ip});
      return ok({enabled:true,permissions});
    }
    if ((action==='archive'||action==='claim') && !auth.authenticated) return fail('trial_auth',401);
    if (action!=='archive' && action!=='claim' && (auth.authenticated || task20TokenFromRequest(request))) return fail('trial_guest_only',403);
    if (action==='claim') {
      const claimed=await retryGuestShareClaim(db,env,auth.account);
      if (!claimed.ok) return fail(claimed.code,claimed.status,{details:{requiredBytes:claimed.requiredBytes,remainingBytes:claimed.remainingBytes,reason:claimed.reason,pendingShares:claimed.pendingShares,skippedShares:claimed.skippedShares}});
      return ok(claimed);
    }
    if (action==='clear') {
      const existing=await guestSession(context,false);
      const result=existing ? await clearGuestData(db,existing.id) : {cleared:false,sharesRevoked:0,grantsRevoked:0,uploadsAborted:0};
      return ok({cleared:true,...result},clearedGuestCookie());
    }
    const guest=action==='archive'?null:await guestSession(context,action==='session');
    if (action==='session') {
      const budget=await guestBudgetStatus(env,ip);
      return ok({enabled:true,ai:!!env.AI && env.TASK70_AI_ENABLED==='true',expiresAt:guest.expires,remainingMs:Math.max(0,guest.expires-Date.now()),serverTime:Date.now(),budget},guest.cookie);
    }
    if (!guest && action!=='archive') return fail('trial_expired',401);
    if (action==='budget') {
      const budget=await guestBudgetStatus(env,ip);
      return ok({budget,expiresAt:guest.expires,remainingMs:Math.max(0,guest.expires-Date.now()),serverTime:Date.now()});
    }
    if (action==='lessons') {
      const lessons=await trialLessons(db,guest.id);
      const catalog=await trialLessonCatalog(db,new Set(lessons.map(l=>l.id)));
      return ok({lessons,catalog});
    }
    if (action==='answer') {
      const saved=await trialLessons(db,guest.id,body);
      return saved ? ok(saved) : fail('trial_answer',409);
    }
    if (action==='profile'||action==='archive') {
      const now=Date.now();
      const row=await db.prepare('SELECT id,locale,language,quiz,expires,claimed_at FROM task76_sessions WHERE '+(guest?"id=? AND owner IS NULL AND expires>unixepoch('subsec')*1000":'owner=?'))
        .bind(guest?.id||auth.account.id).first();
      if (!row) return ok({profile:null,serverTime:now});
      const quiz=JSON.parse(row.quiz);
      const history=(await db.prepare("SELECT question,answer FROM task76_ai WHERE session=? AND status='done' AND answer<>'' ORDER BY created DESC LIMIT 10").bind(row.id).all()).results;
      const inheritance=action==='archive' ? await guestInheritanceSummary(db,auth.account.id,row.id) : undefined;
      return ok({
        serverTime:now,
        expiresAt:row.expires,
        remainingMs:guest?Math.max(0,row.expires-now):undefined,
        claimedAt:action==='archive'?row.claimed_at:undefined,
        profile:{locale:row.locale,language:row.language,quiz,history},
        ...(action==='archive'?{summary:summarizeArchiveQuiz(quiz),inheritance}:{}),
      });
    }
    if (!VALID_LOCALES.has(body.locale)) return fail('trial_locale');
    if (action==='preferences') {
      if (body.language !== undefined && body.language !== '' && !VALID_LANGUAGES.has(body.language)) return fail('trial_input');
      const saved=await db.prepare(`UPDATE task76_sessions SET locale=?,language=coalesce(?,language)
          WHERE id=? AND owner IS NULL AND expires>unixepoch('subsec')*1000 RETURNING expires`)
        .bind(body.locale,body.language || null,guest.id).first();
      if (!saved) return fail('trial_expired',401);
      return ok({locale:body.locale,expiresAt:saved.expires,remainingMs:Math.max(0,saved.expires-Date.now())});
    }
    if (action==='study' && VALID_LANGUAGES.has(body.language) &&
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
    if (action==='ask' && typeof body.question==='string' &&
        body.question.trim() && body.question.length<=512 && /^[a-f0-9-]{36}$/.test(body.id)) {
      if (body.model !== undefined && body.model !== basic) return fail('trial_model_forbidden',403);
      if (!env.AI || env.TASK70_AI_ENABLED!=='true') return fail('ai_unavailable',503,{retryable:true});
      const result=await askGuestDetailed(context,guest.id,body);
      if (result.ok) {
        const budget=await guestBudgetStatus(env,ip);
        return ok({answer:result.answer,cached:result.cached,replayed:result.replayed,model:basic,costMicros:result.costMicros,budget});
      }
      return fail(result.code,result.status,{retryable:result.retryable,...(result.reviewPending?{details:{reviewPending:true}}:{})});
    }
    return fail('trial_input');
  } catch { return fail('trial_unavailable',503); }
}
