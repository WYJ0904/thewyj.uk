import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import {aerisSummary} from "../functions/_lib/task74-operations.mjs";

function setup(t) {
  const sql = new DatabaseSync(":memory:");
  t.after(()=>sql.close());
  sql.exec(`
    CREATE TABLE task12_users(id TEXT PRIMARY KEY,registered_at TEXT);
    CREATE TABLE task26_learning_events(user_id TEXT,kind TEXT,accepted_at TEXT);
    CREATE TABLE task70_ai(id TEXT PRIMARY KEY,subject TEXT,created INTEGER,state TEXT,waived INTEGER);
    CREATE TABLE task13_payment_orders(user_id TEXT,status TEXT,requested_at TEXT);
    CREATE TABLE task67_operations(user_id TEXT,state TEXT,created TEXT,kind TEXT);
    CREATE TABLE task69_usage(operation_id TEXT PRIMARY KEY,subject TEXT,quote_json TEXT,updated_at INTEGER,result_json TEXT,product TEXT,state TEXT);
    CREATE TABLE task69_supplier_bill(operation_id TEXT,bill_json TEXT);
    CREATE TABLE task50_reports(status TEXT);
    CREATE TABLE task31_alert_incidents(status TEXT);
    CREATE TABLE task25_feature_flags(kill_switch INTEGER);
    CREATE TABLE task71_control(id INTEGER,enabled INTEGER);
    CREATE TABLE task71_inventory(bytes INTEGER,reserved INTEGER);
  `);
  const db={
    prepare(q){
      const stmt=sql.prepare(q);
      return {bind:(...args)=>()=>stmt.all(Object.fromEntries(args.map((v,i)=>[i+1,v]))),all:()=>stmt.all()};
    },
    batch:stmts=>stmts.map(s=>({results:typeof s==="function"?s():s.all()}))
  };
  const day=86400000, end=Date.parse("2026-12-19T16:00:00Z");
  const iso=ms=>new Date(ms).toISOString();
  return {sql,db,day,end,iso};
}

test("D7/D30 cohorts use UTC+8 calendar dates, distinct accounts and fully observed return days", async t=>{
  const {sql,db,day,end,iso}=setup(t);
  for(const [id,at] of [["a",end-14*day],["b",end-8*day],["c",end-30*day-1],["d",end-7*day],["e",end-37*day-1]]){
    sql.prepare("INSERT INTO task12_users VALUES(?,?)").run(id,iso(at));
  }
  for(const at of [end-7*day,end-7*day+1]){
    sql.prepare("INSERT INTO task26_learning_events VALUES('a','answer_submitted',?)").run(iso(at));
  }
  for(const [id,at] of [["a",end-7*day],["b",end-day-1],["c",end-1],["d",end]]){
    sql.prepare("INSERT INTO task70_ai(subject,created,state,waived) VALUES(?,?,'complete',0)").run(id,at);
  }
  const [now,prior,year]=(await aerisSummary(db,end,7)).periods;
  assert.deepEqual([now.eligible7,now.returned7,now.eligible30,now.returned30],[2,1,1,1]);
  assert.equal(prior.eligible30,1);
  assert.equal(year.eligible7,0);
  assert.equal(now.actual,null);
});

test("Renewals count operations, separate pending and declined, and never inflate the acquisition funnel",async t=>{
  const {sql,db,day,end,iso}=setup(t);
  const order=sql.prepare("INSERT INTO task67_operations VALUES('private-account',?,?,?)");
  for(const [state,offset] of [["applied",7*day],["applied",1],["pending",2],["declined",3],["declined",0],["pending",7*day+1]]) {
    order.run(state,iso(end-offset),"renewal");
  }
  order.run("declined",iso(end-1),"wallet");
  order.run("applied",iso(end-1),"direct");
  const report=await aerisSummary(db,end,7);
  const [now,prior,year]=report.periods;
  assert.deepEqual([now.renewalOrders,now.renewalApplied,now.renewalPending,now.renewalDeclined],[4,2,1,1]);
  assert.deepEqual([now.applicants,now.buyers,prior.renewalPending,year.renewalOrders],[1,0,1,0]);
  assert.doesNotMatch(JSON.stringify(report),/private-account/);
});

test("Resource costs prefer receipts once, distinguish zero from missing and bind waivers to completed subject and operation",async t=>{
  const {sql,db,end}=setup(t);
  const record=sql.prepare("INSERT INTO task69_usage VALUES(?,?,?,?,?,?,?)");
  const bill=(costKind,costMicros)=>JSON.stringify({costKind,costMicros});
  function add(id,resource,cost,product="aeris",state="settled") {
    record.run(id,"private-account",JSON.stringify({resource}),end-1,cost,product,state);
  }
  add("admin","ai",bill("estimated",300));
  sql.prepare("INSERT INTO task69_supplier_bill VALUES('admin',?)").run(bill("actual",50));
  add("wrong","ai",bill("actual",20));
  add("incomplete","ai",bill("estimated",12));
  for(const [id,user,state] of [["admin","private-account","complete"],["wrong","other","complete"],["incomplete","private-account","review"]]){
    sql.prepare("INSERT INTO task70_ai VALUES(?,?,?,?,1)").run(id,user,end-1,state);
  }
  add("stored","storage",bill("actual",0));
  add("expanded","expansion",bill("estimated",40));
  add("fixed","capacity",bill("estimated",7));
  add("legacy","resource",bill("actual",5));
  add("reserved","ai",bill("estimated",123),"aeris","reserved");
  add("other","storage",bill("actual",45),"ds");
  add("missing","ai",null,"aeris","released");
  const report=await aerisSummary(db,end,7);
  const [now,prior]=report.periods;
  assert.deepEqual([now.actual,now.estimated,now.missing],[75,59,1]);
  assert.deepEqual([now.aiActual,now.aiEstimated,now.waivedActual,now.waivedEstimated],[70,12,50,null]);
  assert.deepEqual([now.storageActual,now.storageEstimated,prior.storageActual],[0,47,null]);
  assert.deepEqual(report.daily.map(row=>({...row})),[{position:6,active:2,actual:75,estimated:59}]);
  assert.doesNotMatch(JSON.stringify(report),/private-account/);
});

test("new signup conversion excludes existing customers, prior orders and renewals",async t=>{
  const {sql,db,end,iso,day}=setup(t);
  const time=iso(end-day);
  sql.prepare("INSERT INTO task12_users VALUES(?,?)").run("old",iso(end-40*day));
  for(const id of ["paid","pending","prior","renew"])sql.prepare("INSERT INTO task12_users VALUES(?,?)").run(id,time);
  for(const id of ["paid","old","prior"])sql.prepare("INSERT INTO task13_payment_orders VALUES(?,?,?)").run(id,"approved",id==="prior"?iso(end-2*day):time);
  for(const [id,state,kind] of [["paid","applied","wallet"],["pending","pending","wallet"],["renew","applied","renewal"]])
    sql.prepare("INSERT INTO task67_operations VALUES(?,?,?,?)").run(id,state,time,kind);
  const [now,previous]=(await aerisSummary(db,end,7)).periods;
  assert.deepEqual([now.signups,now.signupApplicants,now.signupBuyers],[4,2,1]);
  assert.equal(previous.signupBuyers,0);
});
