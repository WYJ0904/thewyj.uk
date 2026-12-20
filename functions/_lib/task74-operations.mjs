import { isAdminAccount } from './task12-model.mjs';
import { userById } from './task12-service.mjs';
import { auditStatement } from './task18-service.mjs';
import { signedOperationsRequest } from './task68-wallet.mjs';
import { readInviteOperations } from './task77-invites.mjs';
import { readGuestOperations } from './task76-operations.mjs';

const day = 86400000;
const zone = 8*3600000;
const iso = time => new Date(time).toISOString();
const dsPeriod = ['active','cohort','retained','signups','generations','unpriced','funding','dsUsage','aerisUsage'];
const dsLive = ['paid','gift','reserved','mismatches','unknown','unknownAmount','reports','lastGeneration'];

function numbers(record, keys) {
  if (!record || !keys.every(key => Number.isSafeInteger(record[key]) && record[key]>=0)) {
    throw Error('Invalid aggregate');
  }
  return Object.fromEntries(keys.map(key => [key,record[key]]));
}

export function validateSummary(input, payload) {
  if (!payload?.ok || input.end !== payload.end || input.days !== payload.days
    || !Number.isSafeInteger(payload.observed) || Math.abs(payload.observed-Date.now())>300000
    || !Array.isArray(payload.periods) || payload.periods.length !== 3) throw Error('Invalid summary');
  const periods = payload.periods.map(row => numbers(row,dsPeriod));
  if (periods.some(p => p.retained>Math.min(p.active,p.cohort))) throw Error('Invalid cohort');
  if (!Array.isArray(payload.daily) || payload.daily.length>input.days) throw Error('Invalid daily counts');
  const daily=payload.daily.map(item=>numbers(item,['position','active']));
  if (daily.some((item,i)=>item.position>=input.days || item.active>periods[0].active
    || (i>0 && item.position<=daily[i-1].position))) throw Error('Invalid daily window');
  return {ok:true, observed:payload.observed, periods, snapshot:numbers(payload.snapshot,dsLive), daily};
}

function period(db, stop, width) {
  // Bind UTC strings for ISO columns and epoch ms for usage. Boundaries are HK midnights.
  const start = stop-width;
  return db.prepare(`
    WITH events AS (
      SELECT user_id,accepted_at>=?1 recent,1 learning, date(accepted_at,'+8 hours') active_date FROM task26_learning_events
       WHERE kind='answer_submitted' AND accepted_at>=?3 AND accepted_at<?2
      UNION ALL
      SELECT subject,created>=?4,0,date(created/1000,'unixepoch','+8 hours') FROM task70_ai WHERE created>=?6 AND created<?5 AND state='complete'
    ), return_days AS (
      SELECT u.id, offsets.lag, date(u.registered_at,'+8 hours','+'||offsets.lag||' days') expected
      FROM task12_users u CROSS JOIN (SELECT 7 lag UNION ALL SELECT 30) offsets
      WHERE expected >= date(?1,'+8 hours') AND expected < date(?2,'+8 hours')
    ), retention AS (
      SELECT r.id,r.lag,max(e.user_id IS NOT NULL) returned FROM return_days r
      LEFT JOIN events e ON e.user_id=r.id AND e.recent=1 AND e.active_date=r.expected
      GROUP BY r.id,r.lag
    ), people AS (
      SELECT user_id,max(recent) current_window,min(recent)=0 previous_window,
        max(recent AND learning) learns,max(recent AND NOT learning) usesAI
      FROM events GROUP BY user_id
    ), orders AS (
      SELECT user_id,requested_at ordered,status='approved' paid FROM task13_payment_orders WHERE requested_at>=?1 AND requested_at<?2
      UNION ALL
      SELECT user_id,created,state='applied' FROM task67_operations WHERE created>=?1 AND created<?2 AND kind='wallet'
    ), funnel AS (
      SELECT user_id,max(paid) paid FROM orders GROUP BY user_id
    ), signup_orders AS (
      SELECT u.id,max(o.paid) paid FROM task12_users u JOIN orders o ON o.user_id=u.id
        AND o.ordered>=u.registered_at
      WHERE u.registered_at>=?1 AND u.registered_at<?2 GROUP BY u.id
    ), renewals AS (
      SELECT count(*) renewalOrders,
        count(*) FILTER(WHERE state='applied') renewalApplied,
        count(*) FILTER(WHERE state='pending') renewalPending,
        count(*) FILTER(WHERE state='declined') renewalDeclined
      FROM task67_operations WHERE kind='renewal' AND created>=?1 AND created<?2
    ), costs AS (
      SELECT coalesce(b.bill_json,u.result_json) result, json_extract(u.quote_json,'$.resource') resource,
        a.waived FROM task69_usage u
      LEFT JOIN task70_ai a ON a.id=u.operation_id AND a.subject=u.subject AND a.state='complete'
      LEFT JOIN task69_supplier_bill b ON b.operation_id=u.operation_id
      WHERE u.updated_at>=?4 AND u.updated_at<?5 AND u.product='aeris'
        AND u.state IN ('settled','released','refunded')
    ), amounts AS (
      SELECT resource,waived,json_extract(result,'$.costKind') kind,json_extract(result,'$.costMicros') micros FROM costs
    ), expenses AS (
      SELECT sum(micros) FILTER(WHERE kind='actual') actual,
        sum(micros) FILTER(WHERE kind='estimated') estimated,
        count(*) FILTER(WHERE micros IS NULL OR coalesce(kind,'') NOT IN ('actual','estimated')) missing,
        sum(micros) FILTER(WHERE resource='ai' AND kind='actual') aiActual,
        sum(micros) FILTER(WHERE resource='ai' AND kind='estimated') aiEstimated,
        sum(micros) FILTER(WHERE resource='ai' AND waived=1 AND kind='actual') waivedActual,
        sum(micros) FILTER(WHERE resource='ai' AND waived=1 AND kind='estimated') waivedEstimated,
        sum(micros) FILTER(WHERE resource IN ('storage','capacity','expansion') AND kind='actual') storageActual,
        sum(micros) FILTER(WHERE resource IN ('storage','capacity','expansion') AND kind='estimated') storageEstimated
      FROM amounts
    ), activity AS (
      SELECT count(*) FILTER(WHERE current_window) AS active,
      count(*) FILTER(WHERE previous_window) AS cohort,
      count(*) FILTER(WHERE current_window AND previous_window) AS retained,
      (SELECT count(*) FROM retention WHERE lag=7) AS eligible7,
      (SELECT count(*) FROM retention WHERE lag=7 AND returned) AS returned7,
      (SELECT count(*) FROM retention WHERE lag=30) AS eligible30,
      (SELECT count(*) FROM retention WHERE lag=30 AND returned) AS returned30,
      count(*) FILTER(WHERE learns) AS learners,count(*) FILTER(WHERE usesAI) AS aiUsers,
      (SELECT count(*) FROM task12_users WHERE registered_at>=?1 AND registered_at<?2) AS signups,
      (SELECT count(*) FROM signup_orders) AS signupApplicants,
      (SELECT count(*) FROM signup_orders WHERE paid) AS signupBuyers,
      (SELECT count(*) FROM funnel) AS applicants,(SELECT count(*) FROM funnel WHERE paid) AS buyers,
      (SELECT count(*) FROM task70_ai WHERE created>=?4 AND created<?5 AND state='complete' AND waived=1) AS waived
      FROM people
    )
    SELECT * FROM activity CROSS JOIN renewals CROSS JOIN expenses
  `).bind(iso(start),iso(stop),iso(start-width),start,stop,start-width);
}

export async function aerisSummary(db, end, days) {
  const width = days*day;
  const result = await db.batch([
    ...[end,end-width,end-365*day].map(stop=>period(db,stop,width)),
    db.prepare(`SELECT
      (SELECT count(*) FROM task50_reports WHERE status='open') AS reports,
      (SELECT count(*) FROM task31_alert_incidents WHERE status!='resolved') AS incidents,
      (SELECT count(*) FROM task25_feature_flags WHERE kill_switch=1) AS stopped,
      (SELECT count(*) FROM task13_payment_orders WHERE status='user_paid') AS pending,
      (SELECT max(accepted_at) FROM task26_learning_events WHERE kind='answer_submitted') AS lastLearning,
      (SELECT max(created) FROM task70_ai WHERE state='complete') AS lastAI,
      (SELECT enabled FROM task71_control WHERE id=1) AS shared,
      coalesce(sum(bytes) FILTER(WHERE reserved=0),0) AS used,
      coalesce(sum(bytes) FILTER(WHERE reserved=1),0) AS reserved FROM task71_inventory`),
    db.prepare(`WITH events AS (
        SELECT user_id,CAST((round(unixepoch(accepted_at,'subsec')*1000)-?1)/86400000 AS INTEGER) position
        FROM task26_learning_events WHERE kind='answer_submitted' AND accepted_at>=?3 AND accepted_at<?4
        UNION ALL
        SELECT subject,CAST((created-?1)/86400000 AS INTEGER) FROM task70_ai WHERE created>=?1 AND created<?2 AND state='complete'
      ), activity AS (
        SELECT position,count(DISTINCT user_id) active FROM events GROUP BY position
      ), costs AS (
        SELECT CAST((u.updated_at-?1)/86400000 AS INTEGER) position,coalesce(b.bill_json,u.result_json) result
        FROM task69_usage u LEFT JOIN task69_supplier_bill b ON b.operation_id=u.operation_id
        WHERE u.updated_at>=?1 AND u.updated_at<?2 AND u.product='aeris'
          AND u.state IN ('settled','released','refunded')
      ), totals AS (
        SELECT position,
          sum(json_extract(result,'$.costMicros')) FILTER(WHERE json_extract(result,'$.costKind')='actual') actual,
          sum(json_extract(result,'$.costMicros')) FILTER(WHERE json_extract(result,'$.costKind')='estimated') estimated
        FROM costs GROUP BY position
      )
      SELECT position,coalesce(active,0) active,actual,estimated FROM activity FULL JOIN totals USING(position)
      ORDER BY position`).bind(end-width,end,iso(end-width),iso(end))
  ]);
  const periods=result.slice(0,3).map(x=>x.results[0]);
  const snapshot=result[3].results[0];
  const daily=result[4].results;
  for (const row of [...periods,snapshot,...daily]) {
    for (const [key,value] of Object.entries(row)) {
      if (key==='lastLearning' || value===null) continue;
      if (!Number.isSafeInteger(value) || value<0) throw Error('Invalid metric');
    }
  }
  const lastLearning=Date.parse(snapshot.lastLearning);
  snapshot.lastLearning=Number.isFinite(lastLearning)?lastLearning:null;
  if (!snapshot.shared) snapshot.used=snapshot.reserved=null;
  return {periods,snapshot,daily,observed:Date.now()};
}

export async function readOperations(env, actor, days, requestId) {
  if (!actor?.is_admin || actor.banned || actor.deleted || ![7,30,90].includes(days)) throw Error('Forbidden');
  const db=env.WYJ_DB;
  const end=Math.floor((Date.now()+zone)/day)*day-zone;
  const audit=(success,ds)=>auditStatement(db,actor,{
    action:'operations.read',targetType:'dashboard',targetId:'operations.v1',
    requestId,success,after:{days,end,ds},
  }).run();
  const [local,remote,invites,guest]=await Promise.allSettled([
    aerisSummary(db,end,days),
    signedOperationsRequest(env,{subject:'operations',days,end},validateSummary),
    readInviteOperations(db,{startIso:iso(end-days*day),stopIso:iso(end)}),
    readGuestOperations(db,{startMs:end-days*day,stopMs:end,nowMs:Date.now()}),
  ]);
  const ds=remote.status==='fulfilled' && remote.value.ok ? remote.value : null;
  // A remote response may arrive after this role was revoked.
  const allowed=isAdminAccount(await userById(db,actor.id));
  await audit(allowed && local.status==='fulfilled',Boolean(ds));
  if (!allowed) throw Error('Forbidden');
  if (local.status!=='fulfilled') throw local.reason;
  return {days,end,aeris:{...local.value,invites:invites.status==='fulfilled'?invites.value:null,guest:guest.status==='fulfilled'?guest.value:null},ds};
}
