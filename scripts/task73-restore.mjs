// Offline only, outside the Pages allowlist. Supply an independently verified manifest
// AFTER restoring the newest wallet journal and BEFORE exposing either service.
// No credentials, network calls, live destinations, grant revivals or balance rewrites.
import { PRIVACY_CATEGORY_ORDER } from '../functions/_lib/task30-privacy-catalog.mjs';
import { assertion, first, rows, stmt } from '../functions/_lib/task27-store.mjs';

export async function stageRestoredClosures(db,records) {
  if (!Array.isArray(records)) throw new Error('Verified closure manifest required');
  const unique=new Set();
  let staged=0;
  for (const record of records) {
    const {subject,deleted_at:deletedAt,events}=record;
    if (typeof subject!=='string' || !subject || unique.has(subject) || !Number.isFinite(Date.parse(deletedAt)) ||
        !Array.isArray(events)) throw new Error('Invalid closure manifest');
    unique.add(subject);
    const user=await first(db,'SELECT deleted FROM task12_users WHERE id=?',[subject]);
    if (!user) throw new Error('Reconcile missing user before restore');
    const grants=await rows(db,`SELECT DISTINCT issuer,client_id,redirect_uri AS audience_origin
      FROM aeris_ds_sso_grants WHERE user_id=?`,[subject]);
    if (grants.some(g=>!events.some(e=>e.issuer===g.issuer && e.client_id===g.client_id &&
        e.audience_origin===g.audience_origin))) throw new Error('Missing original DS event');
    const steps=[];
    const seen=new Set();
    for(const e of events) {
      const key=JSON.stringify([e.issuer,e.client_id,e.audience_origin]);
      if (seen.has(key) || e.subject!==subject || !/^[0-9a-f]{32}$/.test(e.event_id) ||
          !Number.isFinite(Date.parse(e.deleted_at)) || !e.issuer || !e.client_id || !e.audience_origin) {
        throw new Error('Invalid original DS event');
      }
      seen.add(key);
      const args=[e.event_id,e.issuer,e.client_id,e.audience_origin,subject,e.deleted_at];
      steps.push(stmt(db,`INSERT INTO aeris_ds_erasure_events(event_id,issuer,client_id,audience_origin,subject,deleted_at)
        VALUES(?,?,?,?,?,?) ON CONFLICT(event_id) DO NOTHING`,args),
        ...assertion(db,`EXISTS(SELECT 1 FROM aeris_ds_erasure_events WHERE event_id=? AND issuer=? AND client_id=?
          AND audience_origin=? AND subject=? AND deleted_at=?)`,args));
    }
    if (user.deleted) {
      steps.push(...assertion(db,'EXISTS(SELECT 1 FROM task73_tombstones WHERE subject=? AND deleted_at=?)',
        [subject,deletedAt]));
    } else {
      const id='privreq:'+crypto.randomUUID();
      steps.push(...assertion(db,`NOT EXISTS(SELECT 1 FROM task73_busy WHERE subject=?)
        AND EXISTS(SELECT 1 FROM task12_users WHERE id=? AND deleted=0 AND role='user')
        AND NOT EXISTS(SELECT 1 FROM task18_admin_roles WHERE user_id=?)
        AND NOT EXISTS(SELECT 1 FROM task71_ds_staff WHERE subject=? AND active=1)
        AND EXISTS(SELECT 1 FROM task73_control WHERE enabled=1)`,[subject,subject,subject,subject]),
        stmt(db,`INSERT INTO task30_erasure_requests(id,user_id,request_type,scope_type,categories_json,mode,status,
          stepup_scope,stepup_verified,access_revoked_at,requested_by,request_id,preview_json,result_json,
          exception_summary_json,attempt_count,created_at,updated_at)
          VALUES(?1,?2,'account_erasure','account',?3,'commit','access_revoked','offline_restore',0,?4,
            'restore:task73',?1,'{}','{}','[]',1,?4,?4)`,[id,subject,JSON.stringify(PRIVACY_CATEGORY_ORDER),deletedAt]),
        stmt(db,`UPDATE task12_users SET deleted=1,password_hash='',password_scheme='invalid',password_iterations=0,
          session_version=session_version+1,updated_at=?1,source_updated_at=?1 WHERE id=?2 AND deleted=0`,[deletedAt,subject]),
        stmt(db,'UPDATE task12_sessions SET revoked=1,revoked_at=? WHERE user_id=? AND revoked=0',[deletedAt,subject]));
      staged++;
    }
    await db.batch(steps);
  }
  return {staged};
}
