import {withLocalApp} from '../../qa/task40/browser-local.mjs';
import {workflowCommand} from '../../functions/_lib/task42-api.mjs';
import {runAutomations} from '../../functions/_lib/task42-worker.mjs';
import assert from 'node:assert/strict';
await withLocalApp(async ({db,env})=>{
 let metrics={};
 const base={calls:0,statements:0,rows_read:0,rows_written:0,sql_ms:0};
 let m={...base};
 const record=res=>{
   m.statements++;
   m.rows_read+=res.meta.rows_read;
   m.rows_written+=res.meta.rows_written;
   m.sql_ms+=res.meta.duration;
   return res;
 };
 function stmt(query){
   async function invoke(method) {m.calls++;return record(await query[method]());}
   return {query,bind:(...a)=>stmt(query.bind(...a)),run:()=>invoke('run'),all:()=>invoke('all'),
     first:async key=>{const row=(await invoke('all')).results[0];return key?row?.[key]:row||null;}};
 }
 env.WYJ_DB={prepare:sql=>stmt(db.prepare(sql)),async batch(stmts){m.calls++;return (await db.batch(stmts.map(s=>s.query))).map(record);}};
 env.TASK42_AUTOMATIONS_ENABLED='true';
 const id=crypto.randomUUID(), actor={id:'t40learner',entitlements:['all_features_access']};
 const rule={schema_version:2,trigger:'inbox',conditions:[],yes:['notice'],no:[],mode:'all'};
 const api=(op,params={})=>workflowCommand(env,actor,{op,id,...params});
 async function measure(label,fn){
   m={...base};const start=performance.now();const value=await fn();
   metrics[label]={...m,elapsed_ms:+(performance.now()-start).toFixed(2)};
   return value;
 }
 await measure('save',()=>api('save',{base:0,name:'isolated',rule}));
 await measure('enable',()=>api('enable',{consent:true,version:1,rule,active:0}));
 await measure('list',()=>api('list'));
 await measure('match',()=>env.WYJ_DB.prepare(`INSERT INTO task27_notifications (id,user_id,message_type,title,body,event_key,created_at,source_event)
 VALUES ('a','t40learner','system','test','synthetic','test',?,'sync')`).bind(new Date().toISOString()).run());
 await measure('worker',()=>runAutomations(env));
 assert.equal((await measure('history',()=>api('history'))).runs[0].status,'success');
 await db.prepare(`WITH RECURSIVE seq(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM seq WHERE i<2500)
 INSERT INTO task42_runs(flow,version,grant_id,source,record_id,revision,status)
 SELECT ?,1,'perf','inbox','f-'||i,0,'skipped' FROM seq`).bind(id).run();
 const results=await measure('page2501',()=>api('history'));
 assert.equal(results.runs.length,20);
 const next=await measure('next2501',()=>api('history',{before:results.runs.at(-1).id}));
 assert(next.runs[0].id<results.runs.at(-1).id);
 console.log(metrics);
},{compareBaseline:false});
