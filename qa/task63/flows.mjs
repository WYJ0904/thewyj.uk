import assert from "node:assert/strict";
import { syncFinance } from "../../functions/_lib/task16-service.mjs";

export async function flows({p, fixture, rows, direction, pause, out}) {
  const {db} = fixture;
  const report = {};
  const pass = (name, result = true) => { report[name] = result; console.log(name, result); };
  const row = id => p.locator('[data-finance-transaction="' + id + '"]');
  const source = () => db.prepare("SELECT * FROM task16_finance_transactions WHERE user_id='aeris37a' ORDER BY occurred_at_ms DESC,id DESC").all().then(r => r.results);
  const getStore = () => p.evaluate(() => JSON.parse(localStorage.getItem("wyjFinance:v1:aeris37a")));
  const countMoving = () => p.locator("#financeTransactionList [data-flip-moving]").count();
  const settle = () => p.waitForFunction(() => !document.querySelector("[data-flip-moving]"));
  const synced = () => p.waitForSelector('#financeSyncStatus[data-tone="success"]',{state:"attached"});
  await synced();
  const initial = await source();
  const local = await getStore();
  assert.equal(initial.length,501);
  assert.equal(Object.keys(local.transactions).length,501);
  await p.evaluate(() => {
    window.exits = [];
    const list = document.querySelector("#financeTransactionList");
    new MutationObserver(records => {
      for (const r of records) for (const node of r.addedNodes) {
        if (node.matches?.("[data-flip-exit]")) window.exits.push({
          hidden:node.getAttribute("aria-hidden"), inert:node.inert, target:node.hasAttribute("data-finance-transaction"),
          actions:node.querySelectorAll("[data-finance-delete],[data-finance-restore],[data-finance-edit]").length,
          hit:getComputedStyle(node).pointerEvents, ms:node.getAnimations()[0]?.effect.getTiming().duration
        });
      }
    }).observe(list,{childList:true});
  });
  const reversal = await p.evaluate(async () => {
    const node = document.querySelector('[data-finance-transaction="t37-row-2"]');
    const field = document.querySelector("#financeDirectionFilter");
    const turn = value => { field.value=value; field.dispatchEvent(new Event("change",{bubbles:true})); };
    turn("expense");
    await new Promise(done => setTimeout(done, 50));
    const y = node.getBoundingClientRect().top;
    turn("");
    return {jump:Math.abs(node.getBoundingClientRect().top-y),same:node.isConnected, moving:node.hasAttribute("data-flip-moving")};
  });
  assert.ok(reversal.jump < 1 && reversal.same && reversal.moving, JSON.stringify(reversal));
  pass("reversal",reversal);
  await settle();
  for (let i=0;i<5;i++) await p.locator("#financeLedgerMoreBtn").evaluate(b => b.click());
  assert.deepEqual(await p.locator(rows).evaluateAll(ns=>ns.map(n=>n.dataset.financeTransaction)),initial.map(t=>t.id));
  await p.locator(rows).nth(355).evaluate(n => n.scrollIntoView({block:"center",behavior:"instant"}));
  await pause(100);
  assert.equal(await countMoving(),0);
  await direction(p,"expense");
  assert.ok(await countMoving() <= 40);
  await direction(p,"");
  await p.locator(rows).first().evaluate(n => n.scrollIntoView({block:"center",behavior:"instant"}));
  for (const v of ["Aeris 44","Aeris 111","Aeris 222","Aeris 501"]) await p.fill("#financeSearchInput",v);
  await row("t37-row-501").waitFor();
  assert.equal(await p.locator(rows).count(),1);
  await p.fill("#financeSearchInput","");
  await p.locator(rows).nth(99).waitFor({state:"attached"});
  await settle();
  assert.deepEqual((await getStore()).transactions,local.transactions);
  assert.deepEqual(await source(),initial);
  pass("allRowsAndRapidFilters",initial.length);

  const id = "t37-row-2";
  const current = () => db.prepare("SELECT * FROM task16_finance_transactions WHERE id=?").bind(id).first();
  const original = await current();
  const deleteBtn = row(id).locator("[data-finance-delete]");
  const confirmPending = async () => {
    await row(id).waitFor();
    assert.ok(await p.locator("#financeUndoBar").evaluate(b => b.classList.contains("is-pending")));
    assert.equal(await p.locator("#financeUndoBar span").getAttribute("data-msg"),"ledger.removalPending");
    assert.equal(await p.locator("#financeMessage").isVisible(),false);
    assert.equal(await p.evaluate(()=>window.exits.length),0);
    assert.deepEqual(await current(),original);
    const store = await getStore();
    assert.equal(store.pending.filter(op=>op.type==="transaction.delete" && op.entity_id===id).length,1);
    return store.pending[0].operation_id;
  };
  const attempts = [];
  let status = 500;
  await p.route("**/api/finance/sync", async route => {
    attempts.push(route.request().postDataJSON().operations[0].operation_id);
    await pause(200);
    if (status===200) await route.fulfill({status,json:{operation_results:[{transaction:{id:"unrelated",status:"deleted"}}]}});
    else if (status) await route.fulfill({status,json:{error:"fixture",code:"server_error"}});
    else await route.continue();
  });
  await deleteBtn.click();
  const op = await confirmPending();
  await p.waitForSelector('#financeSyncStatus[data-tone="error"]',{state:"attached"});
  assert.equal(await confirmPending(),op);
  pass("http500");
  status=503;
  await p.locator("#financeSyncBtn").evaluate(b=>b.click());
  await p.waitForSelector('#financeSyncStatus[data-tone="error"]',{state:"attached"});
  assert.equal(await confirmPending(),op);
  pass("http503");
  status=200;
  await p.locator("#financeSyncBtn").evaluate(b=>b.click());
  await p.waitForSelector('#financeSyncStatus[data-tone="error"]',{state:"attached"});
  assert.equal(await confirmPending(),op);
  pass("mismatchedReceipt");
  await p.context().setOffline(true);
  await p.waitForFunction(()=>!navigator.onLine);
  await p.locator("#financeSyncBtn").evaluate(b=>b.click());
  await p.waitForSelector('#financeSyncStatus[data-tone="error"]',{state:"attached"});
  assert.equal(await confirmPending(),op);
  pass("offline");
  await row(id).evaluate(n=>n.scrollIntoView({block:"center",behavior:"instant"}));
  status=0;
  const reconnect = Date.now();
  await p.context().setOffline(false);
  try {
    await synced();
  } catch (timeout) {
    // Preserve the failure. Observe the next ten seconds separately to
    // distinguish a slow fixture from data loss or a stalled queue.
    console.log("reconnect timeout",Date.now()-reconnect,"ms");
    const settled = await synced().then(()=>true,()=>false);
    console.log("late observation",Date.now()-reconnect,"ms",{
      settled, status:(await current()).status, pending:(await getStore()).pending.length,
      exits:await p.evaluate(()=>window.exits.length)
    });
    throw timeout;
  }
  pass("reconnectMs",Date.now()-reconnect);
  assert.ok(attempts.length >= 4 && attempts.every(a => a === op));
  await p.unroute("**/api/finance/sync");
  assert.equal(await row(id).count(),0);
  const removed = await current();
  assert.equal(removed.status,"deleted");
  assert.equal(removed.revision,original.revision+1);
  assert.equal((await getStore()).pending.length,0);
  const exits = await p.evaluate(()=>window.exits);
  assert.equal(await p.locator("#financeUndoBar span").getAttribute("data-msg"),"ledger.removed");
  assert.ok(!await p.locator("#financeUndoBar").evaluate(b => b.classList.contains("is-pending")));
  assert.deepEqual(exits,[{hidden:"true",inert:true,target:false,actions:0,hit:"none",ms:140}]);
  await settle();
  assert.equal(await p.locator("[data-flip-exit]").count(),0);
  pass("confirmedExit",exits);
  await p.click("#financeUndoBtn");
  await synced();
  await row(id).waitFor();
  const restored = await current();
  assert.equal(restored.revision,original.revision+2);
  for (const key of Object.keys(original)) if (!["revision","updated_at","sync_version"].includes(key)) assert.equal(restored[key],original[key],key);
  pass("restoredExactFields");

  const before = await source();
  const instant = Date.now();
  for (let batch=0;batch<3;batch++) {
    const operations = Array.from({length:4},(_,i)=>({
      operation_id:"operation:batch:"+batch+":"+i, type:"transaction.upsert", entity_id:"transaction:batch:"+batch+":"+i, base_revision:0,
      payload:{direction:i%2?"expense":"income",amount_minor:1123+i,currency:"CNY",merchant:"Motion "+batch+"."+i,occurred_at_ms:instant+batch}
    }));
    await syncFinance(db,{id:"aeris37a",entitlements:["finance_access"]},{schema_version:1,device_id:"device:batch",platform:"web",since_version:0,operations});
    await p.evaluate(()=>{for(let i=0;i<5;i++)document.dispatchEvent(new Event("thewyj:payment-updated"))});
    await row(operations[3].entity_id).waitFor();
    await synced();
  }
  const after = await source();
  assert.deepEqual(after.slice(12),before);
  assert.deepEqual(await p.locator(rows).evaluateAll(ns=>ns.map(n=>n.dataset.financeTransaction)),after.slice(0,100).map(t=>t.id));
  const store = await getStore();
  for(const tx of after.slice(0,12)) for(const key of ["id","amount_minor","currency","direction","status","occurred_at_ms","revision"])
    assert.equal(store.transactions[tx.id][key],tx[key]);
  pass("threeBursts",after.length);

  await p.locator(rows).first().evaluate(n => n.scrollIntoView({block:"center",behavior:"instant"}));
  const route = await p.evaluate(()=>{
    const field = document.querySelector("#financeDirectionFilter");
    field.value="income";
    field.dispatchEvent(new Event("change",{bubbles:true}));
    const count = () => document.querySelectorAll("#financeTransactionList [data-flip-moving]").length;
    const before = count();
    document.querySelector("#financeTabAnalytics").click();
    return {before,after:count()};
  });
  assert.ok(route.before>0 && route.after===0,JSON.stringify(route));
  pass("leaveLedger",route);
  await p.click("#financeTabLedger");
  await p.locator(rows).first().evaluate(n=>n.scrollIntoView({block:"center",behavior:"instant"}));
  await settle();
  const leaving = await p.evaluate(()=>{
    const field=document.querySelector("#financeDirectionFilter");
    field.value="";
    field.dispatchEvent(new Event("change",{bubbles:true}));
    window.movingBeforeRoute=[...document.querySelectorAll("#financeTransactionList [data-flip-moving]")];
    document.querySelector('[data-v3-nav="home"]').click();
    return window.movingBeforeRoute.length;
  });
  assert.ok(leaving>0);
  await p.waitForFunction(()=>location.pathname==="/" && document.querySelector("#financePage").classList.contains("hidden"));
  assert.ok(await p.evaluate(()=>window.movingBeforeRoute.every(n=>!n.isConnected && !n.hasAttribute("data-flip-moving") && !n.getAnimations().length)));
  pass("routeToHome",leaving);
  return report;
}
