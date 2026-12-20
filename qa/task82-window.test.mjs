import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import test from 'node:test';
import {POINTS_BY_ID} from '../functions/_lib/task26-catalog.mjs';
import {diagnosisProgress} from '../functions/_lib/task82-api.mjs';

test('diagnosis combines rolling cutoff, skill, graded answers and owner isolation',async t=>{
  const sql=new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  sql.exec('CREATE TABLE task26_learning_events(seq INTEGER PRIMARY KEY,user_id,language,knowledge_id,question_id,correct,accepted_at,source,kind)');
  const db={prepare:q=>({bind:(...args)=>({all:()=>({results:sql.prepare(q).all(...args)})})})};
  const point=[...POINTS_BY_ID.values()].find(p=>p.language==='english' && p.questions.some(x=>x.kind==='spelling'));
  const now=Date.parse('2026-12-20T04:00:00Z'),edge=now-7*86400000;
  function insert(stamp,correct,kind='spelling',user='u'){
    sql.prepare("INSERT INTO task26_learning_events VALUES(NULL,?,'english',?,?,?,?,'review','answer_submitted')")
      .run(user,point.id,point.questions.find(x=>x.kind===kind).id,correct,new Date(stamp).toISOString());
  }
  insert(edge-1,1);insert(edge,0);insert(edge+2,1,'meaning');insert(edge+3,null);insert(now,1,'spelling','other');
  const s=await diagnosisProgress(db,'u','english',{days:'7',skill:'spelling'},now);
  assert.deepEqual([s.attempts,s.reviews,s.errors,s.topics,s.weak.length],[1,1,1,1,1]);
  assert.equal((await diagnosisProgress(db,'u','english',{days:'30'},now)).attempts,3);
  assert.equal((await diagnosisProgress(db,'u','english',{skill:'reading'},now)).attempts,0);
});
