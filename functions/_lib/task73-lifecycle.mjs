import { featureFlags } from './cloudflare-foundation.mjs';
import { assertion, DAY, first, rows, run, stmt } from './task27-store.mjs';
import { PRIVACY_CATEGORY_ORDER } from './task30-privacy-catalog.mjs';
import { executeAccountErasure, hasTask30 } from './task30-privacy-service.mjs';
import { accountErasureWalletStatus, accountErasureWalletGuards, prepareAccountErasureWallet,
  runAccountErasureOutbox } from './ds-account-erasure.mjs';
import { sendTransactionalEmail } from './email-service.mjs';


async function noticeLead(db,revision) {
  const policy=await first(db,'SELECT * FROM task73_policy WHERE revision=coalesce(?,(SELECT max(revision) FROM task73_policy))',[revision??null]);
  if(!policy)throw new Error('Missing lifecycle policy');
  return Math.max(7,policy.notice_days??7)*DAY;
}
const clockSQL = `SELECT c.*,c.anchor+c.days*86400000 AS due,CASE WHEN n.security_version<>c.security_version THEN 'review' ELSE n.status END AS status,n.id AS notice,n.sent
  FROM task73_clocks c LEFT JOIN task73_notices n ON n.subject=c.subject AND n.due=c.anchor+c.days*86400000 AND n.revision=c.revision
  WHERE c.subject=?`;

export async function lifecycleEnabled(env) {
  if (env?.TASK73_LIFECYCLE !== '1') return false;
  const flags=featureFlags(env);
  return flags.cloudFoundation && flags.task30Privacy &&
    Boolean(await first(env.WYJ_DB,"SELECT 1 FROM task25_feature_flags WHERE flag_key='task30_privacy_v1' AND enabled=1 AND kill_switch=0")) &&
    Boolean(await first(env.WYJ_DB,'SELECT 1 FROM task73_control WHERE id=1 AND enabled=1'));
}

export async function lifecycleOverview(env,subject) {
  if (!await lifecycleEnabled(env)) return undefined;
  const clock = await first(env.WYJ_DB,clockSQL,[subject]);
  if (!clock || !Number.isSafeInteger(clock.anchor) || clock.anchor<=0) return { state:'review' };
  const details={lastLogin:clock.logged_in ? new Date(clock.anchor).toISOString() : null,days:clock.days};
  if (!clock.days) return { ...details,state:'exempt',reason:clock.permanent?'lifetime':'staff' };
  details.reviewAt=new Date(clock.due).toISOString();
  const wallet = await accountErasureWalletStatus(env.WYJ_DB,env,subject);
  if (wallet?.protected) return { ...details,days:0,state:'exempt',reason:'staff' };
  if (!actions(env).automatic || !wallet || clock.banned || ['review','sending','retry'].includes(clock.status) || !clock.email || wallet.blocked ||
      await first(env.WYJ_DB,'SELECT 1 FROM task73_busy WHERE subject=?',[subject])) return { ...details,state:'review' };
  const warningLeadMs = await noticeLead(env.WYJ_DB,clock.revision);
  return { ...details,state:'scheduled',warningDaysBeforeDeletion:warningLeadMs/DAY,
    expectedAt:new Date(Math.max(clock.due,(clock.sent || Date.now())+warningLeadMs)).toISOString() };
}

// Trusted maintenance only. Bind actor from the authenticated administrator, never a public payload.
export async function changeRetention(db,actor,{revision,standard,specialty,fullMonth,reason}) {
  return first(db,`INSERT INTO task73_policy(standard,specialty,full_month,actor,reason)
    SELECT ?,?,?,?,? WHERE (SELECT max(revision) FROM task73_policy)=? RETURNING revision`,
    [standard,specialty,fullMonth,actor,reason,revision]);
}

// SELECT only, also available before activation. DS and all live guards still apply at commit.
export async function previewLifecycle(db,now=Date.now(),after='') {
  const lead=await noticeLead(db);
  return rows(db,`SELECT subject,days,anchor,anchor+days*86400000 AS due,revision,
    CASE WHEN banned OR email IS NULL OR email='' OR EXISTS(SELECT 1 FROM task73_busy b WHERE b.subject=c.subject)
    THEN 'review' WHEN anchor+days*86400000<=? THEN 'due' ELSE 'notice' END AS phase
    FROM task73_clocks c WHERE subject>? AND days>0 AND anchor>0 AND anchor+days*86400000<=?
    ORDER BY subject LIMIT 100`,[now,after,now+lead]);
}

const noticeText = {
  'zh-CN': ['请登录以保留账户','因长期未登录，你的 Aeris 和 DS 账户预计将于以下时间注销。请在此之前登录任一站点以重置期限。注销将停止扣费并移除数据和文件，余额不会自动退款。如需人工核对，请联系 support@thewyj.uk。'],
  en: ['Sign in to keep your account','Your Aeris and DS account is scheduled for closure due to inactivity. Sign in to either site before the date below to reset the deadline. Closure stops billing and removes data and files. Balances are not refunded automatically. Contact support@thewyj.uk for manual review.'],
  ja: ['アカウントを維持するにはログインしてください','長期間ログインがないため、以下の日時に Aeris と DS のアカウントを削除する予定です。それまでにどちらかのサイトにログインすると期限が更新されます。課金は停止し、データとファイルは削除されます。残高は自動返金されません。確認は support@thewyj.uk にご連絡ください。'],
};

const current = `EXISTS(SELECT 1 FROM task73_clocks c WHERE subject=? AND anchor=? AND days=? AND revision=? AND security_version=?
  AND email=? AND session_version=? AND banned=0) AND EXISTS(SELECT 1 FROM task73_control WHERE enabled=1)
  AND EXISTS(SELECT 1 FROM task25_feature_flags WHERE flag_key='task30_privacy_v1' AND enabled=1 AND kill_switch=0)`;
const parameters = c => [c.subject,c.anchor,c.days,c.revision,c.security_version,c.email,c.session_version];

function actions(env) {
  const scan=env.TASK73_SCAN==='1';
  const reminders=scan && env.TASK73_REMINDERS==='1';
  return {scan,reminders,automatic:reminders && env.TASK73_AUTOMATIC==='1'};
}

const reviewText = {
  'zh-CN':['请登录以延长账户保留期限','你的 Aeris 和 DS 账户即将进入长期未登录复核。自动注销目前已暂停。若恢复自动注销，最早注销时间如下。登录任一站点即可重置期限。注销会停止扣费并移除数据和文件，余额不会自动退款。如需核对，请联系 support@thewyj.uk。'],
  en:['Sign in to extend account retention','Your Aeris and DS account is due for inactivity review. Automatic closure is paused. If it resumes, the earliest possible closure date is shown below. Sign in on either site to reset the deadline. Closure stops billing and removes files and data. Balances are not refunded automatically. Contact support@thewyj.uk for help.'],
  ja:['ログインして保持期間を延長してください','長期間ログインがないため、Aeris と DS のアカウントは確認対象になります。自動削除は一時停止中です。再開時の最短の削除日時を以下に示します。どちらかのサイトにログインすると期限が更新されます。削除後は課金が停止し、データとファイルが削除されます。残高は自動返金されません。お問い合わせは support@thewyj.uk まで。'],
};

async function warn(env,c,now,send,lead) {
  const db=env.WYJ_DB;
  const id='lifecycle-'+crypto.randomUUID();
  const claim=await first(db,`INSERT INTO task73_notices(subject,due,security_version,id,claimed,revision,status)
    SELECT ?,?,?,?,?,?,'sending' WHERE ${current}
    ON CONFLICT(subject,due,revision) DO UPDATE SET id=excluded.id,claimed=excluded.claimed,
      attempts=attempts+1,status='sending'
    WHERE status='retry' AND security_version=excluded.security_version AND attempts<4 AND claimed+900000<=excluded.claimed
    RETURNING id`,
    [c.subject,c.due,c.security_version,id,now,c.revision,...parameters(c)]);
  if (!claim) return 'stale';
  let accepted=false, retry=false;
  try {
    const locale=await first(db,'SELECT locale FROM task45_display_language WHERE user_id=?',[c.subject]);
    const copy=actions(env).automatic ? noticeText : reviewText;
    const [subject,text]=copy[locale?.locale] || copy['zh-CN'];
    if (!await first(db,`SELECT 1 WHERE ${current}`,parameters(c))) return 'stale';
    const result=await send(env,{kind:'admin_service_notice',to:c.email,subject,
      requireVerifiedEmail:true,locale:locale?.locale || 'zh-CN',channel:'transactional',
      body:text+'\n'+new Date(Math.max(c.due,now+lead)).toISOString(),targetUserId:c.subject,
      deliveryId:id,idempotencyKey:id,triggerSource:'system_event'});
    accepted=result?.ok===true && result.delivery_status==='delivered';
  } catch (error) {
    retry=error.retryable===true && error.details?.delivery_status==='failed' && !error.details.outcome_unknown;
  } finally {
    // An ambiguous provider response must never trigger another dispatch or deletion.
    await run(db,'UPDATE task73_notices SET status=?,sent=? WHERE id=? AND status=\'sending\'',
      [accepted?'sent':retry?'retry':'review',accepted?Math.max(now,Date.now()):null,id]);
  }
  return accepted?'notified':'review';
}

// A queued email is not a delivery. Correlate the single final provider event
// to the persisted delivery and the current clock before starting seven full days.
async function confirmQueued(env,c,now) {
  const token=env.TASK73_ANALYTICS_TOKEN,account=env.EMAIL_CLOUDFLARE_ACCOUNT_ID;
  if(!token || !/^[a-f0-9]{32}$/.test(account))return false;
  const delivery=await first(env.WYJ_DB,`SELECT provider_message_id AS message,claimed FROM email_center_deliveries d
    JOIN task73_notices n ON n.id=d.delivery_id AND d.idempotency_key=n.id
    WHERE n.id=? AND n.subject=? AND d.target_user_id=n.subject AND d.recipient_email=? AND d.kind='admin_service_notice'
      AND d.from_email='noreply@thewyj.uk' AND d.status='queued' AND n.status='review'`,[c.notice,c.subject,c.email]);
  if(!delivery || !/^<[-a-zA-Z0-9._]+@thewyj[.]uk>$/.test(delivery.message)
      || now-delivery.claimed>2*DAY || delivery.claimed>now)return false;
  const at=ms=>JSON.stringify(new Date(ms).toISOString().replace(/\.\d{3}Z$/,'Z'));
  const query=`{viewer{accounts(filter:{accountTag:${JSON.stringify(account)}}){
    emailSendingAdaptive(limit:2,filter:{datetime_geq:${at(delivery.claimed-1000)},datetime_lt:${at(Math.min(now+1000,delivery.claimed+DAY-2000))},messageId:${JSON.stringify(delivery.message)}}){
      datetime status messageId envelopeTo envelopeTos isLastEvent sampleInterval sendingDomain
    }}}}`;
  const response=await fetch('https://api.cloudflare.com/client/v4/graphql',{method:'POST',redirect:'error',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({query}),signal:AbortSignal.timeout(8000)});
  if(!response.ok)return false;
  const {data,errors}=await response.json();
  const events=data?.viewer?.accounts?.[0]?.emailSendingAdaptive;
  if(errors?.length || events?.length!==1)return false;
  const e=events[0],timestamp=Date.parse(e.datetime);
  if(e.status!=='delivered'||e.sendingDomain!=='thewyj.uk'||e.messageId!==delivery.message||e.isLastEvent!==1||
      e.sampleInterval!==1||e.envelopeTo!==c.email||e.envelopeTos!==c.email||
      !Number.isFinite(timestamp)||timestamp<delivery.claimed-1000||timestamp>now)return false;
  return Boolean(await first(env.WYJ_DB,`UPDATE task73_notices SET status='sent',sent=?
    WHERE id=? AND status='review' AND security_version=? AND ${current}
      AND EXISTS(SELECT 1 FROM email_center_deliveries WHERE delivery_id=? AND status='queued' AND provider_message_id=?)
    RETURNING id`,[Math.max(now,Date.now()),c.notice,c.security_version,...parameters(c),c.notice,delivery.message]));
}

async function close(env,c,wallet,now,lead) {
  const db=env.WYJ_DB;
  const id='privreq:'+crypto.randomUUID(), iso=new Date(now).toISOString();
  if (!env.WYJ_STORAGE || !await hasTask30(db) || !c.sent || now<c.sent+lead || now<c.due) return 'review';
  const lease=wallet.linked ? await prepareAccountErasureWallet(env,c.subject,wallet.walletRevision,false,true) : undefined;
  if (wallet.linked && (!lease || typeof lease==='string')) return 'review';
  // Check the exact login, right, role, notice, email and pending writes again inside D1.
  // Keep the request truthful: an automatic closure never impersonates a step-up.
  await db.batch([
    ...assertion(db,`${current} AND NOT EXISTS(SELECT 1 FROM task73_busy WHERE subject=?)
      AND EXISTS(SELECT 1 FROM task73_notices WHERE id=? AND subject=? AND due=? AND sent=? AND status='sent')`,
      [...parameters(c),c.subject,c.notice,c.subject,c.due,c.sent]),
    stmt(db,`INSERT INTO task73_closures(subject,request_id,due,notice_id,intent,closed) VALUES (?,?,?,?,?,?)`,
      [c.subject,id,c.due,c.notice,lease?.intentId??null,now]),
    stmt(db,`INSERT INTO task30_erasure_requests(id,user_id,request_type,scope_type,categories_json,mode,status,
      stepup_scope,stepup_verified,access_revoked_at,requested_by,request_id,preview_json,result_json,
      exception_summary_json,attempt_count,created_at,updated_at)
      VALUES(?1,?2,'account_erasure','account',?3,'commit','access_revoked','inactivity',0,?4,'worker:task73',?1,'{}','{}','[]',1,?4,?4)`,
      [id,c.subject,JSON.stringify(PRIVACY_CATEGORY_ORDER),iso]),
    stmt(db,`UPDATE task12_users SET password_hash='',password_scheme='invalid',password_iterations=0,
      deleted=1,session_version=session_version+1,updated_at=?1,source_updated_at=?1 WHERE id=?2 AND deleted=0`,[iso,c.subject]),
    stmt(db,'UPDATE task12_sessions SET revoked=1,revoked_at=? WHERE user_id=? AND revoked=0',[iso,c.subject]),
    ...accountErasureWalletGuards(db,c.subject,wallet,lease),
  ]);
  await executeAccountErasure(db,env.WYJ_STORAGE,{id:c.subject},{existingRequestId:id,httpRequestId:id,
    skipUserSessions:true,environment:env.WYJ_ENVIRONMENT});
  if (wallet.linked) await runAccountErasureOutbox(env,c.subject);
  return 'revoked';
}

export async function runLifecycle(env,{now=Date.now(),send=sendTransactionalEmail}={}) {
  if (!await lifecycleEnabled(env)) return { disabled:true };
  if (!Number.isSafeInteger(now) || (env.WYJ_ENVIRONMENT==='production' && (send!==sendTransactionalEmail ||
      Math.abs(now-Date.now())>1000))) throw new Error('Invalid lifecycle clock');
  const db=env.WYJ_DB;
  // Retries for already closed accounts must outlive the inactivity switch.
  const media=env.WYJ_STORAGE ? await cleanupLifecycleMedia(env,now) : 0;
  const {scan,reminders,automatic}=actions(env);
  if (!scan) return {disabled:true,media};
  const scanLead=await noticeLead(db);
  const candidates=await rows(db,`SELECT subject FROM task73_clocks WHERE days>0 AND anchor>0
    AND anchor+days*86400000<=? AND banned=0 AND email<>'' AND subject>(SELECT cursor FROM task73_control WHERE id=1)
    ORDER BY subject LIMIT 8`,[now+scanLead]);
  const stats={checked:0,notified:0,revoked:0,review:0,stale:0,paused:0,media};
  for(const {subject} of candidates){
    stats.checked++;
    try {
      const c=await first(db,clockSQL,[subject]);
      if (!c || !c.days || c.anchor<=0) continue;
      const lead=await noticeLead(db,c.revision);
      if (now<c.due-lead ||
          (c.status==='sent' && now<c.sent+lead)) continue;
      if (c.status==='review' && reminders && !c.banned && c.email && await confirmQueued(env,c,now)) {
        stats.notified++;
        continue;
      }
      if (c.banned || !c.email || (c.status && !['sent','retry'].includes(c.status)) ||
         await first(db,'SELECT 1 FROM task73_busy WHERE subject=? LIMIT 1',[subject])) { stats.review++; continue; }
      if (c.status==='sent' ? !automatic : !reminders) { stats.paused++; continue; }
      const wallet=await accountErasureWalletStatus(db,env,subject);
      if (!wallet || wallet.blocked || wallet.protected) { stats.review++; continue; }
      const action=c.status==='sent' ? await close(env,c,wallet,now,lead) : await warn(env,c,now,send,lead);
      stats[action]++;
    } catch {
      stats.review++;
    }
  }
  await run(db,'UPDATE task73_control SET cursor=? WHERE id=1',[candidates.length===8?candidates.at(-1).subject:'']);
  return stats;
}

// Pre-traffic restoration only. The caller supplies a verified, independent, current tombstone set.
// A match quarantines the restored database until Task30 has been replayed and audited.
export async function verifyRestoredSubjects(db,tombstones) {
  if (!Array.isArray(tombstones)) throw new Error('Required closure manifest missing');
  for(const {subject,deleted_at:deletedAt} of tombstones){
    if (!subject || !Number.isFinite(Date.parse(deletedAt))) throw new Error('Invalid closure manifest');
    const match=await first(db,`SELECT 1 FROM task73_tombstones t WHERE t.subject=?1 AND t.deleted_at=?2
      AND NOT EXISTS(SELECT 1 FROM task12_users u WHERE u.id=?1 AND u.deleted=0)
      AND NOT EXISTS(SELECT 1 FROM task73_media_cleanup WHERE subject=?1)
      AND NOT EXISTS(SELECT 1 FROM task38_files WHERE owner_ref=?1 AND state!='deleted')
      AND NOT EXISTS(SELECT 1 FROM task48_knowledge_cleanup WHERE user_id=?1 AND status!='completed')
      AND NOT EXISTS(SELECT 1 FROM task30_erasure_tasks WHERE user_id=?1 AND status NOT IN ('completed','skipped','blocked_by_retention'))
      AND EXISTS(SELECT 1 FROM task30_erasure_requests WHERE user_id=?1 AND scope_type='account' AND mode='commit'
        AND status IN ('completed','partially_completed','blocked_by_retention'))
      AND NOT EXISTS(SELECT 1 FROM aeris_ds_sso_grants g WHERE g.user_id=?1 AND NOT EXISTS(
        SELECT 1 FROM aeris_ds_erasure_events e WHERE e.subject=?1 AND e.issuer=g.issuer
          AND e.client_id=g.client_id AND e.audience_origin=g.redirect_uri))
      AND NOT EXISTS(SELECT 1 FROM aeris_ds_erasure_events e WHERE e.subject=?1 AND e.acknowledged_at IS NULL)`,
      [subject,deletedAt]);
    if (!match) throw new Error('Closure replay required before restore');
  }
  return true;
}


async function cleanupLifecycleMedia(env,now) {
  const db=env.WYJ_DB,bucket=env.WYJ_STORAGE;
  let removed=0;
  const items=await rows(db,`SELECT m.* FROM task73_media_cleanup m JOIN task73_tombstones t
    ON t.subject=m.subject WHERE retry<=? ORDER BY retry,media_id LIMIT 8`,[now]);
  for(const item of items){
    const {media_id:id,object_key:key,subject}=item;
    try {
      const owner=subject.replace(/[^A-Za-z0-9_-]/g,'_').slice(0,80);
      if (!['production','preview','development'].includes(env.WYJ_ENVIRONMENT) ||
          key!=='public-profiles/v1/'+env.WYJ_ENVIRONMENT+'/'+owner+'/'+id || !/^med_[a-f0-9]{20}$/.test(id)) {
        throw new Error('Media key mismatch');
      }
      const object=await bucket.head(key);
      if (object) {
        if (!object.version || object.customMetadata?.user_id!==subject || object.customMetadata?.media_id!==id ||
            object.size!==item.bytes) throw new Error('Media identity mismatch');
        const claimed=await first(db,`UPDATE task73_media_cleanup SET version=?1
          WHERE media_id=?2 AND (version IS NULL OR version=?1)
          AND NOT EXISTS(SELECT 1 FROM task50_media WHERE r2_key=?3 AND (id<>?2 OR user_id<>?4))
          RETURNING version`,[object.version,id,key,subject]);
        if (!claimed || (await bucket.head(key))?.version!==claimed.version) throw new Error('Media replaced');
        await bucket.delete(key);
        if (await bucket.head(key)) throw new Error('Media deletion pending');
      }
      await run(db,'DELETE FROM task73_media_cleanup WHERE media_id=?',[id]);
      removed++;
    } catch {
      await run(db,'UPDATE task73_media_cleanup SET attempts=attempts+1,retry=? WHERE media_id=?',[now+60000,id]);
    }
  }
  return removed;
}
