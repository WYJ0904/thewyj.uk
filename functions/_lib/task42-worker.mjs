import {parseMoney} from '../../js/finance/money.js';
import {accountMembershipState} from './task13-service.mjs';
import {hasAccountEntitlement} from './task13-model.mjs';
import {emitSystemNotification} from './task34-notifications.mjs';
import {evaluate, validateRule} from '../../js/tools/workflow-rule.js';

export function eligible(actor, trigger) {
  return ['tools_access','save_tool_config',...(trigger==='inbox'?[]:['finance_access'])]
    .every(code=>hasAccountEntitlement(actor,code));
}

async function sourceData(db, run, rule) {
  const title=rule.conditions.some(c=>c.field==='title');
  const event=await db.prepare(run.source==='inbox'
    ? `SELECT category${title?',title':''} FROM task27_notifications
       WHERE id=? AND user_id=? AND deleted_at='' AND (expires_at='' OR expires_at>strftime('%Y-%m-%dT%H:%M:%fZ','now'))
       AND source_event NOT LIKE 'workflow_%'`
    : `SELECT direction,source_kind AS source,
       CASE WHEN currency_review_required=0 AND amount_exponent IS (CASE WHEN currency='JPY' THEN 0 ELSE 2 END)
       THEN currency END AS currency,amount_minor AS amount,c.name AS label
       FROM task16_finance_transactions t LEFT JOIN task16_finance_categories c
       ON t.category_id=c.id AND t.user_id=c.user_id AND c.status='active'
       WHERE t.id=? AND t.user_id=? AND t.revision=? AND t.status='active' AND t.system_superseded_by=''`)
    .bind(run.record_id,run.user_id,...(run.source==='inbox'?[]:[run.revision])).first();
  if (event) event.time=new Date(Date.parse(run.created)+28800000).toISOString().slice(11,16);
  return event;
}

async function dispatch(env, run, deliver) {
  const db=env.WYJ_DB;
  const finish=async (status,error='')=>{
    const row=await db.prepare(`UPDATE task42_runs SET status=CASE WHEN completed>0 AND ? IN ('failed','expired','skipped')
      THEN 'partial' ELSE ? END,error=?,finished=? WHERE id=? AND status='running' AND attempts=? RETURNING status`)
      .bind(status,status,error,new Date().toISOString(),run.id,run.attempts).first();
    if (!row || !['failed','expired'].includes(status)) return;
    if (status==='expired') await db.prepare(`UPDATE task42_flows SET active=0,grant_id='',updated_at=?
      WHERE id=? AND grant_id=?`).bind(new Date().toISOString(),run.flow,run.grant_id).run();
    await emitSystemNotification(env,{userId:run.user_id,sourceEvent:'workflow_status',
      eventKey:'workflow-status:'+run.id,template:{id:status==='expired'?'workflow_expired':'workflow_unfinished'},
      title:status==='expired'?'自动化授权已失效':'自动化未完成',
      body:'请在工作流运行记录里查看原因。',actionRoute:'/tools/workflows',actionLabel:'查看工作流'});
  };
  const rule=validateRule(JSON.parse(run.rule),false,parseMoney);
  for (;;) {
    // Read the revision before resolving live Task13 overrides and payment snapshots.
    const actor=await db.prepare(`SELECT u.id,u.role,f.auth_revision FROM task42_flows f JOIN task12_users u ON u.id=f.user_id
      WHERE f.id=? AND f.active=? AND f.grant_id=? AND u.deleted=0 AND u.banned=0 AND u.permanent_ban=0
        AND NOT EXISTS (SELECT 1 FROM task12_metadata WHERE key='task44:'||u.id AND CAST(value AS INTEGER)>unixepoch('subsec')*1000)`)
      .bind(run.flow,run.version,run.grant_id).first();
    if (!actor) return finish('expired','rights');
    actor.is_super_admin=actor.role==='super_admin';
    const rights=await accountMembershipState(db,actor,{readOnly:true});
    if (!eligible({...actor,...rights},run.source)) return finish('expired','rights');
    const deadline=rights.memberships.filter(m=>!m.is_lifetime && m.expires_at).map(m=>m.expires_at).sort()[0] || '9999';
    const event=await sourceData(db,run,rule);
    if (!event) return finish('skipped','changed');
    if (!run.branch) {
      run.branch=evaluate(rule,event,parseMoney);
      await db.prepare("UPDATE task42_runs SET branch=? WHERE id=? AND status='running' AND attempts=?")
        .bind(run.branch,run.id,run.attempts).run();
    }
    const path=rule[run.branch];
    if (!path.length) return finish('skipped');
    if (run.completed===path.length) return finish(path.includes('suggest')?'confirmation':'success');
    const action=path[run.completed];
    const advice=action==='suggest';
    // Anonymous placeholders follow Task34's first 13 bindings. Both cancellation
    // and permission changes invalidate the INSERT itself, including in-flight calls.
    const receipt=await deliver(env,{
      userId:run.user_id,sourceEvent:'workflow_action',eventKey:'w42:'+run.id+':'+run.completed,
      template:{id:advice?'workflow_check':action==='done'?'workflow_matched':'workflow_reminder'},
      title:advice?'有一笔记录建议核对':action==='done'?'工作流已匹配':'工作流提醒',
      body:advice?'请打开工作流的运行记录核对来源。建议不会修改账本。':'已满足你设置的自动化分支，请查看运行记录。',
      actionRoute:'/tools/workflows',actionLabel:'查看工作流',
    },{
      sql:`EXISTS (SELECT 1 FROM task42_runs r JOIN task42_flows f ON f.id=r.flow JOIN task12_users u ON u.id=f.user_id
        WHERE r.id=? AND r.attempts=? AND r.status='running' AND r.completed=? AND f.active=r.version
        AND f.grant_id=r.grant_id AND f.auth_revision=? AND u.role=? AND u.deleted=0 AND u.banned=0 AND u.permanent_ban=0
        AND NOT EXISTS (SELECT 1 FROM task12_metadata WHERE key='task44:'||u.id AND CAST(value AS INTEGER)>unixepoch('subsec')*1000)
        AND strftime('%Y-%m-%dT%H:%M:%fZ','now')<? AND ${run.source==='inbox'
          ? "EXISTS(SELECT 1 FROM task27_notifications n WHERE n.id=r.record_id AND n.user_id=u.id AND n.deleted_at='')"
          : "EXISTS(SELECT 1 FROM task16_finance_transactions t WHERE t.id=r.record_id AND t.user_id=u.id AND t.revision=r.revision AND t.status='active' AND t.system_superseded_by='')"})`,
      args:[run.id,run.attempts,run.completed,actor.auth_revision,actor.role,deadline],
    });
    if (!receipt.delivered) return finish('failed','guard');
    run.completed++;
    if (run.completed===path.length) return finish(path.includes('suggest')?'confirmation':'success');
  }
}

export async function runAutomations(env, deliver=emitSystemNotification) {
  if (env.TASK42_AUTOMATIONS_ENABLED!=='true') return 0;
  const db=env.WYJ_DB;
  const now=new Date().toISOString();
  await db.prepare("DELETE FROM task42_runs WHERE id IN (SELECT id FROM task42_runs WHERE created<? LIMIT 200)")
    .bind(new Date(Date.now()-30*86400000).toISOString()).run();
  const jobs=await db.prepare(`UPDATE task42_runs SET status='running',attempts=attempts+1,started=?,finished=NULL,error=''
    WHERE id IN (SELECT id FROM task42_runs WHERE status='waiting' OR (status='running' AND started<?)
      ORDER BY id LIMIT 8) RETURNING id`).bind(now,new Date(Date.now()-300000).toISOString()).all();
  for (const {id} of jobs.results) {
    const run=await db.prepare(`SELECT r.*,f.user_id,v.rule FROM task42_runs r JOIN task42_flows f ON f.id=r.flow
      JOIN task42_versions v ON v.flow=r.flow AND v.version=r.version WHERE r.id=? AND r.status='running'`).bind(id).first();
    if (!run) continue;
    try {
      if (run.attempts>4) throw new Error('retry_limit');
      await dispatch(env,run,deliver);
    } catch {
      // Task34 and the receipt trigger commit together. Even on a lost acknowledgement
      // the next attempt resumes at the persisted cursor.
      const failure=await db.prepare(`UPDATE task42_runs SET status=CASE WHEN completed>0 THEN 'partial' ELSE 'failed' END,
        finished=?,error='delivery' WHERE id=? AND status='running' AND attempts=?`)
        .bind(new Date().toISOString(),id,run.attempts).run();
      if (failure.meta.changes) {
        await emitSystemNotification(env,{userId:run.user_id,sourceEvent:'workflow_status',eventKey:'workflow-status:'+run.id,
          template:{id:'workflow_interrupted'},
          title:'自动化投递中断',body:'请在工作流运行记录中检查未完成的步骤。',actionRoute:'/tools/workflows',actionLabel:'查看工作流'});
      }
    }
  }
  return jobs.results.length;
}
