import {parseMoney} from '../../js/finance/money.js';
import assert from 'node:assert/strict';
import {withLocalApp} from '../task40/browser-local.mjs';
import {workflowCommand,portable,verifyPortable} from '../../functions/_lib/task42-api.mjs';
import {runAutomations} from '../../functions/_lib/task42-worker.mjs';
import {emitSystemNotification} from '../../functions/_lib/task34-notifications.mjs';
import {validateRule,evaluate} from '../../js/tools/workflow-rule.js';
import {randomUUID} from 'node:crypto';

await withLocalApp(async ({db,env})=>{
  env.TASK16_CLOUD_READS_ENABLED='true';
  env.TASK42_AUTOMATIONS_ENABLED='true';
  const user='t40learner', other='t40other';
  const query=(sql,...values)=>db.prepare(sql).bind(...values);
  const actor=id=>({id,entitlements:['all_features_access']});
  const api=(op,args={},u=user)=>workflowCommand(env,actor(u),{op,...args});
  const now=new Date().toISOString();
  const rule={schema_version:2,trigger:'confirmed',mode:'all',
    conditions:[{field:'amount',op:'gt',currency:'CNY',value:'4.01'},{field:'direction',op:'eq',value:'expense'}],
    yes:['notice','suggest'],no:[]};
  const id=randomUUID();
  const add=(id,rule)=>api('save',{id,rule,name:'隔离测试',base:0});
  const enable=(id,rule)=>api('enable',{id,rule,version:1,active:0,consent:true});
  const history=async (flow=id)=>(await api('history',{id:flow})).runs;
  const latest=async (flow=id)=>(await history(flow))[0];
  const dispatch=async (deliver)=>runAutomations(env,deliver);
  const insert=(amount=402,state='confirmed',owner=user)=>query(`INSERT INTO task16_finance_transactions
    (id,user_id,direction,amount_minor,currency,amount_exponent,occurred_at_ms,source_kind,created_at,updated_at,reconciliation_state)
    VALUES(?,?,'expense',?,'CNY',2,?,'manual',?,?,?)`,randomUUID(),owner,amount,Date.now(),now,now,state).run();
  const event=(key)=>emitSystemNotification(env,{userId:user,eventKey:key,category:'sync',sourceEvent:'sync_alert',
    title:'模拟同步',body:'PRIVATE-MUST-NOT-LOG'});
  const count=()=>query("SELECT count(*) AS n FROM task27_notifications WHERE source_event='workflow_action'").first('n');
  const measure=async (name,fn)=>{
    const start=performance.now(),result=await fn();
    console.log(name,(performance.now()-start).toFixed(2),'ms',result?.meta?.rows_written??'');
    return result;
  };
  assert.equal(evaluate(rule,{amount:401,currency:'CNY',direction:'expense'},parseMoney),'no');
  assert.equal(evaluate(rule,{amount:402,currency:'USD',direction:'expense'},parseMoney),'no');
  assert.throws(()=>validateRule({...rule,conditions:[{...rule.conditions[0],currency:'JPY'}]},false,parseMoney));
  for (const bad of [{yes:['shell']},{next:'self'},{conditions:[{field:'body',op:'contains',value:'x'}]}])
    assert.throws(()=>validateRule({...rule,...bad}));
  await measure('save',()=>add(id,rule));
  await add(id,rule);
  await assert.rejects(api('enable',{id,rule,version:1,active:0}));
  await assert.rejects(api('enable',{id,rule,version:1,active:0,consent:true},other));
  await measure('enable',()=>enable(id,rule));
  await assert.rejects(enable(id,rule));
  assert.equal((await api('save',{id,base:1,rule,name:'仅改名称'})).version,1);
  assert.equal((await api('list')).flows[0].active,1);
  await assert.rejects(api('enable',{id,active:0,version:1,rule:{...rule,no:['notice']},consent:true}));
  assert.equal(evaluate({...rule,mode:'any'},{direction:'income',currency:'CNY',amount:401},parseMoney),'no');
  assert.equal(evaluate({...rule,mode:'any'},{direction:'income',currency:'CNY',amount:402},parseMoney),'yes');
  await insert(402,'pending');
  await insert(402,'confirmed',other);
  assert.equal((await history()).length,0);
  await insert(400);
  await dispatch();
  assert.equal((await latest()).status,'skipped');
  await measure('trigger',()=>insert());
  assert.equal((await latest()).status,'waiting');
  await api('save',{id,rule:{...rule,yes:['done']},name:'新版',base:1});
  await measure('dispatch',()=>dispatch());
  const first=await measure('history',()=>latest());
  assert.equal(first.version,1);
  assert.equal(first.status,'confirmation');
  assert.equal(first.receipts.length,2);
  const {recordId}=await api('record',{id:first.id});
  assert(recordId);
  await assert.rejects(api('record',{id:first.id},other));
  const before=await query('SELECT * FROM task16_finance_transactions WHERE id=?',recordId).first();
  const flow2=randomUUID(),onReview={...rule,trigger:'review',conditions:[],yes:['notice']};
  await add(flow2,onReview);await enable(flow2,onReview);
  await insert(300,'review');
  assert.equal((await latest(flow2)).status,'waiting');
  await api('cancel',{id:(await latest(flow2)).id});
  await dispatch();
  assert.equal((await latest(flow2)).status,'cancelled');
  assert.deepEqual(await query('SELECT * FROM task16_finance_transactions WHERE id=?',recordId).first(),before);
  assert.equal(await count(),2);
  const inbox={schema_version:2,trigger:'inbox',mode:'any',conditions:[
    {field:'category',op:'eq',value:'security'},{field:'title',op:'contains',value:'同步'}],yes:['notice'],no:[]};
  for (const key of [randomUUID(),randomUUID()]) {
    await add(key,inbox); await enable(key,inbox);
  }
  await event('once'); await event('once');
  assert.equal(await dispatch(),2);
  assert.equal(await dispatch(),0);
  assert.equal(await count(),4);
  await insert();
  await dispatch(async (...args)=>{await emitSystemNotification(...args);throw Error('ack lost');});
  const failed=await latest();
  assert.equal(failed.status,'partial');
  assert.equal(failed.completed,1);
  await api('retry',{id:failed.id});
  await Promise.all([dispatch(),dispatch()]);
  assert.equal(await count(),6);
  await insert();
  await dispatch(async (...args)=>{await api('pause',{id});return emitSystemNotification(...args);});
  assert.equal((await latest()).status,'cancelled');
  assert.equal(await count(),6);
  await api('enable',{id,active:0,version:2,rule:{...rule,yes:['done']},consent:true});
  await insert();
  await dispatch(async (...args)=>{
    await query("INSERT INTO task13_user_entitlement_overrides(user_id,entitlement_code,allowed,updated_at) VALUES(?,'finance_access',0,?)",user,now).run();
    return emitSystemNotification(...args);
  });
  assert.equal(await count(),6);
  await insert(); await dispatch();
  assert.equal((await latest()).status,'expired');
  assert.equal((await api('history',{id},other)).runs.length,0);
  const template=await api('template',{name:'PRIVATE',description:'PRIVATE',definition:rule});
  const def=(await api('list')).templates[0].definition;
  assert.equal(def.conditions[0].value,'');
  assert.throws(()=>validateRule(def));
  const share=async ()=> (await api('share',{id:template.id,key:randomUUID(),minutes:10})).share.id;
  const code=await share();
  const copy=await api('import',{id:code},other);
  assert.deepEqual(copy.definition,def);
  assert.equal((await api('list',{},other)).flows.length,0);
  await assert.rejects(api('revoke',{id:code},other));
  await api('available',{id:code},other);
  await api('revoke',{id:code});
  await assert.rejects(api('available',{id:code},other));
  await assert.rejects(api('import',{id:code},other));
  const expired=await share();
  await query("UPDATE task14_shares SET expires_at='2020-01-01T00:00:00.000Z' WHERE id=?",expired).run();
  await assert.rejects(api('import',{id:expired},other));
  const v1=portable({schema_version:1,id:'wf_private',name:'PRIVATE',created_at:now,updated_at:now,
    steps:[{id:'step_private',tool_id:'text-watermark',enabled:true,config:{color:'#112233',text:'PRIVATE'}}]});
  assert(!JSON.stringify(v1).includes('PRIVATE'));
  assert.throws(()=>verifyPortable({...v1,steps:[{...v1.steps[0],tool_id:'__proto__'}]}));
  assert(!JSON.stringify(await history()).includes('PRIVATE'));
  const clone=await api('template',{name:'副本',definition:def,copy:true},other);
  const edit=await api('template',{id:clone.id,name:'重命名',description:'仅自己可见',definition:def,copy:true},other);
  assert.equal(edit.id,clone.id);
  await api('removeTemplate',{id:clone.id},other);
  assert.equal((await api('list',{},other)).templates.length,0);
  await api('delete',{id});
  assert.equal(await query("SELECT count(*) AS n FROM task42_runs WHERE flow=?",id).first('n'),0);
  console.log('PASS automation, grants, stopped dispatch, concurrency, redaction, revocation');
},{compareBaseline:false});
