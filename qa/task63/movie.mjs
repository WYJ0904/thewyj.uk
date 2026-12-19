import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

export async function run({p, rows, pause, out, direction}) {
  const list="#financeTransactionList";
  const sync=()=>p.waitForSelector('#financeSyncStatus[data-tone="success"]',{state:"attached"});
  await sync();
  const center=()=>p.locator(rows).first().evaluate(el=>el.scrollIntoView({behavior:"instant",block:"center"}));
  await center();
  if (process.env.TASK63_TRACE) await p.evaluate(()=>{
    const root = document.querySelector("#financeTransactionList");
    window.renders=[];
    new MutationObserver(()=>{
      const accountRows = [...root.querySelectorAll("[data-workspace-key]")].slice(0,5);
      window.renders.push([Math.round(performance.now()),root.getBoundingClientRect().top,
        accountRows.map(n=>[n.querySelector(".finance-transaction-title-col strong").textContent,n.offsetTop,n.offsetHeight,
          n.getAnimations().map(a=>a.effect.getKeyframes()[0].translate)])]);
    }).observe(root,{childList:true});
  });
  const start = await p.evaluate(()=>performance.now());
  await pause(850);
  const search = p.locator("#financeSearchInput");
  await search.click();
  await search.pressSequentially("Aeris 2",{delay:95});
  await pause(950);
  await search.press("Control+a");
  await search.press("Backspace");
  await pause(950);
  const target = "t37-row-3";
  const row = p.locator('[data-finance-transaction="'+target+'"]');
  await p.click('[data-finance-delete="'+target+'"]');
  await row.waitFor({state:"detached"});
  await sync();
  await pause(950);
  await p.click("#financeUndoBtn");
  await row.waitFor();
  await sync();
  await pause(950);
  await p.click('[data-finance-action="add"]:visible');
  await p.fill("#financeTransactionAmount","27.35");
  await p.fill("#financeTransactionMerchant","Aeris Studio");
  const future = await p.evaluate(()=>{
    const d=new Date(Date.now()+60000);
    return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
  });
  await p.fill("#financeTransactionTime",future);
  await pause(520);
  await p.click("#financeTransactionForm button[type=submit]");
  await sync();
  assert.ok((await p.locator(rows).first().innerText()).includes("Aeris Studio"));
  await pause(1100);
  const end = await p.evaluate(()=>performance.now());
  if (process.env.TASK63_TRACE) console.log(JSON.stringify(await p.evaluate(()=>window.renders)));
  await p.emulateMedia({reducedMotion:"reduce"});
  await p.evaluate(()=>{
    window.reducedTransitions=0;
    new MutationObserver(events=>{
      window.reducedTransitions += events.filter(r=>r.attributeName==="data-flip-moving").length;
    }).observe(document.querySelector("#financeTransactionList"),{attributes:true,subtree:true});
  });
  await center();
  const reducedStart=await p.evaluate(()=>performance.now());
  await p.click('[data-finance-delete="'+target+'"]');
  await row.waitFor({state:"detached"});
  await sync();
  await pause(600);
  await p.click("#financeUndoBtn");
  await row.waitFor();
  await sync();
  await pause(650);
  await p.click('[data-finance-action="add"]:visible');
  await p.fill("#financeTransactionAmount","10.01");
  await p.fill("#financeTransactionMerchant","Aeris Paper");
  await p.fill("#financeTransactionTime",future);
  await p.click("#financeTransactionForm button[type=submit]");
  await p.locator(rows).filter({hasText:"Aeris Paper"}).waitFor();
  await sync();
  await pause(750);
  assert.equal(await p.evaluate(()=>window.reducedTransitions),0);
  const reducedEnd=await p.evaluate(()=>performance.now());
  const captures = [];
  for (const mode of ["normal","reduced"]) {
    await p.emulateMedia({reducedMotion:mode==="normal"?"no-preference":"reduce"});
    await direction(p,"");
    await pause(500);
    await center();
    await pause(300);
    const folder=out+"/"+mode;
    await mkdir(folder,{recursive:true});
    const clip=await p.locator(rows).first().evaluate(n=>{
      const {left,top,width}=n.getBoundingClientRect();
      return {x:left,y:top,width,height:360};
    });
    const shot = name=>p.screenshot({path:folder+"/"+name+".png",clip});
    await shot("before");
    const data = await p.evaluate(()=>{
      const target = document.querySelector('[data-finance-transaction="t37-row-2"]');
      const y0=target.getBoundingClientRect().top;
      const field=document.querySelector("#financeDirectionFilter");
      field.value="expense";
      field.dispatchEvent(new Event("change",{bubbles:true}));
      const anims=[...document.querySelectorAll("#financeTransactionList [data-flip-moving]")].flatMap(n=>n.getAnimations());
      for (const a of anims) {a.pause();a.currentTime=0;}
      window.review = {target,anims};
      return {y0,count:anims.length};
    });
    const positions=[];
    for (const ms of [0,25,50,75,100,125,150,200,250,300]) {
      positions.push(await p.evaluate(t=>{
        for(const a of window.review.anims) a.currentTime=t;
        return window.review.target.getBoundingClientRect().top;
      },ms));
      await shot(String(ms).padStart(3,"0"));
    }
    await p.evaluate(()=>{for(const a of window.review.anims)a.finish();delete window.review;});
    await pause(300);
    await shot("settled");
    assert.equal(mode==="reduced",!data.count);
    captures.push({mode,...data,positions});
  }
  console.log({start,end,captures});
  return {start,end,reducedStart,reducedEnd,reducedTransitions:0,captures};
}
