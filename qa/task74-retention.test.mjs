import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import {aerisSummary} from "../functions/_lib/task74-operations.mjs";

test("D7/D30 cohorts use UTC+8 calendar dates, distinct accounts and fully observed return days", async t=>{
  const sql = new DatabaseSync(":memory:");
  t.after(()=>sql.close());
  sql.exec(`
    CREATE TABLE task12_users(id TEXT PRIMARY KEY,registered_at TEXT);
    CREATE TABLE task26_learning_events(user_id TEXT,kind TEXT,accepted_at TEXT);
    CREATE TABLE task70_ai(subject TEXT,created INTEGER,state TEXT,waived INTEGER);
    CREATE TABLE task13_payment_orders(user_id TEXT,status TEXT,requested_at TEXT);
    CREATE TABLE task67_operations(user_id TEXT,state TEXT,created TEXT,kind TEXT);
    CREATE TABLE task69_usage(operation_id TEXT,updated_at INTEGER,result_json TEXT,product TEXT,state TEXT);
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
  for(const [id,at] of [["a",end-14*day],["b",end-8*day],["c",end-30*day-1],["d",end-7*day],["e",end-37*day-1]]){
    sql.prepare("INSERT INTO task12_users VALUES(?,?)").run(id,iso(at));
  }
  for(const at of [end-7*day,end-7*day+1]){
    sql.prepare("INSERT INTO task26_learning_events VALUES('a','answer_submitted',?)").run(iso(at));
  }
  for(const [id,at] of [["a",end-7*day],["b",end-day-1],["c",end-1],["d",end]]){
    sql.prepare("INSERT INTO task70_ai VALUES(?,?,'complete',0)").run(id,at);
  }
  const [now,prior,year]=(await aerisSummary(db,end,7)).periods;
  assert.deepEqual([now.eligible7,now.returned7,now.eligible30,now.returned30],[2,1,1,1]);
  assert.equal(prior.eligible30,1);
  assert.equal(year.eligible7,0);
  assert.equal(now.actual,null);
});
