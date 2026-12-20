import assert from 'node:assert/strict';
import test from 'node:test';
import { withLocalApp } from './task40/browser-local.mjs';
import { loginAccount } from '../functions/_lib/task12-service.mjs';
import { syncLearningData } from '../functions/_lib/task11-service.mjs';
import { POINTS_BY_ID } from '../functions/_lib/task26-catalog.mjs';
import { PLAN_ID, dayKey } from '../js/language/study-plan.js';

test('Task82: cross-session completion, queued-only removal and report isolation', async () => {
  await withLocalApp(async ({db,env,password,after,errors})=>{
    env.TASK82_DIAGNOSIS_ENABLED='true';
    env.TASK82_ACTIONS_ENABLED='true';
    const learner='t40learner', language='english', zone='Asia/Hong_Kong';
    const endpoint='/api/learning/diagnosis', summary=endpoint+'?language=english';
    const review='/api/learning/review?language=english';
    const [one,two,three]=[...POINTS_BY_ID.values()].filter(p=>p.language===language).map(p=>p.id);
    async function client(user) {
      const {session}=await loginAccount(db,user,password,new Request(after+'/login'),{
        env,passwordPepper:env.WYJ_TASK12_PASSWORD_PEPPER,requestId:crypto.randomUUID()
      });
      assert.ok(session);
      return async (path,body,status=200)=>{
        const response=await fetch(after+path,{
          method:body?'POST':'GET',headers:{'X-Session-Token':session,'Content-Type':'application/json',Origin:after},
          body:JSON.stringify(body)
        });
        const result=await response.json();
        assert.equal(response.status,status,path+' '+result.code);
        return result;
      };
    }
    const first=await client(learner), second=await client(learner), other=await client('t40other');
    await syncLearningData(db,{id:learner},{
      schema_version:1,client_id:'task82-planner',client_version:'v1',since_version:0,
      changes:[{data_type:'learning_config',record_id:PLAN_ID,updated_at:new Date().toISOString(),
        deleted:false,payload:{zone,entries:[{profile:'Study',language,from:dayKey(Date.now(),zone),
          goal:10,review:2,weekly:5,days:[1,2,3,4,5],reminder:'goal',time:'19:30'}]}}]
    });
    const original=async()=> (await db.batch([
      db.prepare('SELECT * FROM task11_learning_sync_records WHERE user_id=?').bind(learner),
      db.prepare('SELECT * FROM task26_learning_events WHERE user_id=? ORDER BY seq').bind(learner),
      db.prepare('SELECT * FROM task26_mastery_states WHERE user_id=? ORDER BY language,knowledge_id').bind(learner)
    ])).map(q=>q.results);
    const [plan]=await original();
    assert.equal(JSON.parse(plan[0].payload_json).entries[0].goal,10);
    const answer=async (device,topic,kind='answer_submitted',correct=false)=>{
      const {question}=await device('/api/learning/adaptive/next',{language,knowledge_id:topic,mode:'adaptive'});
      const event={event_id:crypto.randomUUID(),ticket_id:question.ticket_id,kind};
      if(kind==='answer_submitted') event.answer='incorrect fixture';
      if(correct) {
        // Retrieve the expected answer from this isolated ticket, never from a client field.
        const ticket=await db.prepare('SELECT question_json FROM task26_question_tickets WHERE id=?')
          .bind(question.ticket_id).first();
        event.answer=JSON.parse(ticket.question_json).answers[0];
      }
      const receipt=await device('/api/learning/events',event);
      if(event.answer) assert.equal(receipt.correct,correct);
      return event;
    };
    assert.equal((await first(summary)).stats.attempts,0);
    const old=await answer(first,one);
    await answer(second,two);
    await answer(first,one);
    await answer(first,three,'timeout');
    await answer(second,two,'answer_submitted',true);
    const {stats}=await second(summary);
    assert.deepEqual([stats.attempts,stats.errors,stats.topics,stats.reviews],[4,3,2,0]);
    assert.deepEqual(stats.weak.map(w=>[w.id,w.errors]),[[one,2],[two,1]]);
    assert.equal(stats.mistakes.reduce((n,m)=>n+m.errors,0),3);
    const attempts=(await original())[1].filter(e=>e.kind==='answer_submitted');
    assert.equal(attempts.length,4);
    assert.deepEqual([stats.first,stats.last,stats.cursor],[attempts[0].accepted_at,attempts.at(-1).accepted_at,attempts.at(-1).seq]);
    const report=async model=>db.prepare(`INSERT INTO task82_reports(user_id,language,cursor,model,locale,created,status,snapshot,report)
        VALUES(?,?,?,?,'en',?,'ready',?,'private fixture') RETURNING id`)
      .bind(learner,language,stats.cursor,model,Date.now(),JSON.stringify(stats)).first('id');
    const a=await report('fixture-a'), b=await report('fixture-b');
    const common={language,locale:'en',confirmed:true};
    const adopt={...common,action:'adopt',report:a,topics:[one,two]};
    const remove=id=>({...common,action:'remove',remove:id});
    const baseline=await original();
    await first(endpoint,{...adopt,topics:[one,three]},400);
    assert.deepEqual((await first(summary)).pending,[]);
    const {pending,added}=await first(endpoint,adopt);
    assert.equal(added,2);
    const done=pending.find(p=>p.topic===one).id;
    const undo=pending.find(p=>p.topic===two).id;
    assert.equal((await second(endpoint,{...adopt,report:b})).added,0);
    assert.deepEqual((await second(review)).diagnosis_tasks,pending);
    await other(endpoint,remove(undo));
    await other(summary+'&report='+a,undefined,404);
    assert.deepEqual((await other(review)).diagnosis_tasks,[]);
    assert.deepEqual(await original(),baseline);

    // Revoke the account grant after both sessions have already received the task ids.
    const grant=allowed=>db.prepare("UPDATE task13_user_entitlement_overrides SET allowed=? WHERE user_id=? AND entitlement_code='all_features_access'")
      .bind(allowed,learner).run();
    await grant(0);
    assert.equal((await second(summary+'&report='+a)).enabled,false);
    assert.equal((await first(summary)).enabled,false);
    await second(review,undefined,403);
    await second(endpoint,remove(undo),403);
    await first(endpoint,adopt,403);
    await grant(1);
    assert.deepEqual((await first(summary)).pending,pending);
    assert.deepEqual(await original(),baseline);

    // Old receipts, skipped practice, other accounts and unrelated topics do not clear the assignment.
    await second('/api/learning/events',old);
    await answer(second,one,'skipped');
    await answer(other,one);
    await answer(second,three);
    assert.deepEqual((await first(review)).diagnosis_tasks,pending);
    await answer(second,one,'answer_submitted',true);
    assert.deepEqual((await first(summary)).pending.map(p=>p.id),[undo]);
    const afterAnswer=await original();
    assert.deepEqual(afterAnswer[0],plan);
    assert.deepEqual(afterAnswer[1].slice(0,baseline[1].length),baseline[1]);
    const action=id=>db.prepare('SELECT * FROM task82_actions WHERE id=?').bind(id).first();
    const completed=await action(done);
    assert.equal(completed.removed,null);
    await first(endpoint,remove(done));
    assert.deepEqual(await action(done),completed,'late removal must not reclassify a completed assignment');
    await first(endpoint,remove(undo));
    const removed=await action(undo);
    assert.ok(removed.removed);
    await second(endpoint,remove(undo));
    assert.deepEqual(await action(undo),removed);
    assert.equal((await second(endpoint,adopt)).added,0);
    assert.equal((await second(endpoint,{...adopt,report:b})).added,2);
    await db.prepare('DELETE FROM task82_reports WHERE id=? AND user_id=?').bind(b,learner).run();
    await second(summary+'&report='+b,undefined,404);
    await second(endpoint,{...adopt,report:b},404);
    assert.deepEqual((await first(review)).diagnosis_tasks,[]);
    assert.deepEqual((await first(summary+'&report='+a)).report.snapshot,stats);
    assert.deepEqual((await db.prepare('SELECT * FROM task82_actions ORDER BY id').all()).results,[completed,removed].sort((x,y)=>x.id-y.id));
    assert.deepEqual(await original(),afterAnswer);
    for(const table of ['task70_ai','task69_usage']) assert.equal(await db.prepare('SELECT count(*) n FROM '+table).first('n'),0);
    assert.deepEqual(errors,[]);
  },{compareBaseline:false});
});
