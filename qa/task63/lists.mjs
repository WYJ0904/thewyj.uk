import assert from "node:assert/strict";

export async function run({p,fixture,rows,pause,out}) {
  const report = {};
  const check = (name, result) => { report[name] = result; console.log(name,result); };
  const settled = () => p.waitForFunction(()=>!document.querySelector("[data-flip-moving]"));
  const input = "#commandPaletteInput", list = "#commandPaletteList";
  const keys = () => p.locator(list + " [role=option]").evaluateAll(ns=>ns.map(n=>n.dataset.flipKey));
  const focus = () => p.waitForFunction(()=>document.activeElement.id === "commandPaletteInput");
  await p.keyboard.press("Control+k");
  await focus();
  const slow = p.waitForRequest(r=>r.url().includes("/api/search?") && r.url().includes("Delayed"));
  await p.route("**/api/search?*",async route=>{
    if (route.request().url().includes("Delayed")) {
      await pause(400);
      await route.fulfill({json:{results:[{domain:"finance",id:"stale",title:"Delayed"}]}});
    } else await route.continue();
  });
  await p.fill(input,"Delayed");
  await slow;
  await p.fill(input,"");
  const cleared = await keys();
  await pause(600);
  assert.deepEqual(await keys(),cleared);
  check("clearBeforeLateResponse",cleared.length);
  await p.unroute("**/api/search?*");
  await fixture.db.exec("UPDATE task16_finance_transactions SET merchant=CASE id WHEN 't37-row-1' THEN 'Blue Orchid' WHEN 't37-row-2' THEN 'Orchid Park' ELSE 'Orchid' END WHERE id IN ('t37-row-1','t37-row-2','t37-row-3')");
  const results = p.waitForResponse(r => r.url().includes("/api/search?") && r.ok());
  await p.fill(input,"Orchid");
  await results;
  await p.waitForFunction(()=>document.querySelectorAll("#commandPaletteList [role=option]").length >= 2);
  await settled();
  const first = await keys();
  assert.equal(first.length,3);
  const recent = p.waitForResponse(r=>r.url().includes("/api/search?") && r.url().includes("sort=recent") && r.ok());
  await p.click("#commandPaletteSortBtn");
  await recent;
  await p.waitForFunction(key=>document.querySelector("#commandPaletteList [role=option]")?.dataset.flipKey!==key,first[0]);
  const second = await keys();
  assert.deepEqual(first.toSorted(),second.toSorted());
  assert.notDeepEqual(first,second);
  await p.click("#commandPaletteSortBtn");
  await settled();
  const sort = await p.evaluate(async () => {
    const list = document.querySelector("#commandPaletteList");
    const samples = [];
    for (let i=0;i<10;i++) {
      document.querySelector("#commandPaletteSortBtn").click();
      const options = [...list.querySelectorAll("[role=option]")];
      samples.push({order:options.map(n=>n.dataset.flipKey), active:list.querySelectorAll("[aria-selected=true]").length,
        unique:new Set(options.map(n=>n.dataset.flipKey)).size, moving:list.querySelectorAll("[data-flip-moving]").length});
      await new Promise(done=>setTimeout(done,40));
    }
    return samples;
  });
  assert.ok(sort.every(s=>s.active===1 && s.unique===s.order.length && s.order.every(k=>k.startsWith("item:"))));
  assert.ok(sort.some(s=>s.moving), "sort must cause a real transition");
  await settled();
  assert.deepEqual(await keys(),first);
  assert.equal(await p.locator("#commandPaletteSortBtn").getAttribute("data-sort"),"relevance");
  await p.keyboard.press("ArrowDown");
  const active = await p.locator(input).getAttribute("aria-activedescendant");
  assert.equal(await p.locator("#"+active).getAttribute("aria-selected"),"true");
  await p.keyboard.press("Escape");
  await p.waitForSelector("#commandPaletteModal",{state:"hidden"});
  assert.equal(await p.locator(list+" [data-flip-moving]").count(),0);
  check("sort", {results:first.length,turns:sort.length,peak:Math.max(...sort.map(s=>s.moving)),active});

  const big = await p.evaluate(async () => {
    const path = performance.getEntriesByType("resource").find(e=>e.name.includes("/core/keyed-list.js")).name;
    const {reconcileKeyedRows} = await import(path);
    const root = document.createElement("div");
    Object.assign(root.style,{position:"fixed",top:"90px",left:"24px",width:"400px",height:"460px",display:"grid",gridAutoRows:"46px",overflowY:"auto",overflowAnchor:"none",background:"white"});
    document.body.append(root);
    const data = Array.from({length:2000},(_,i)=>({id:"row-"+i,version:1}));
    const render = item => '<button type="button">'+item.id+'</button>';
    const options = {key:item=>item.id,signature:item=>item.version,render,flip:{list:true}};
    reconcileKeyedRows(root,data,{...options,flip:false});
    root.scrollTop=46000;
    const startY=root.children[1003].getBoundingClientRect().top;
    if (root.scrollTop!==46000 || startY!==228) throw Error("stress fixture geometry "+root.scrollTop+"/"+startY);
    let reads=0, peak=0, maxReads=0, replacements=0;
    const rect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function() {
      if (this.parentElement===root) reads++;
      return rect.call(this);
    };
    try {
      const start = performance.now();
      const target = data[1003];
      root.children[1003].focus({preventScroll:true});
      const orig = root.children[1003];
      target.version++;
      reconcileKeyedRows(root,data,options);
      const focus = orig!==document.activeElement && document.activeElement.dataset.workspaceKey===target.id;
      for (let i=0;i<24;i++) {
        root.scrollTop += i%2 ? -8 : 8;
        const prev = root.children[1004];
        [data[1003],data[1004]]=[data[1004],data[1003]];
        data[1004].version++;
        reads=0;
        const control = reconcileKeyedRows(root,data,options);
        maxReads=Math.max(maxReads, reads);
        peak=Math.max(peak, control.animatedCount);
        if (root.children[1003]!==prev || root.children[1004].dataset.workspaceKey!==data[1004].id) throw Error("identity");
        replacements++;
        await new Promise(requestAnimationFrame);
      }
      const elapsed = performance.now()-start;
      await new Promise(done=>setTimeout(done,400));
      return {rows:root.children.length,peak,maxReads,elapsed,focus,replacements,scroll:root.scrollTop,
        remaining:root.getAnimations({subtree:true}).length,marks:root.querySelectorAll("[data-flip-moving]").length};
    } finally {
      Element.prototype.getBoundingClientRect=rect;
      root.remove();
    }
  });
  check("syntheticStress",big);
  assert.ok(big.rows===2000 && big.peak>0 && big.peak<=40 && big.maxReads<150 && big.focus && big.replacements===24 && big.scroll===46000 && !big.remaining && !big.marks);

  await fixture.db.exec("WITH RECURSIVE rows(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM rows WHERE n<90) INSERT INTO task36_clipboard_items(id,user_id,item_type,content_text,content_preview,source_device_label,is_sensitive,state,created_at,updated_at,expires_at) SELECT 'motion-pin-'||n,'aeris37a','text','Sample '||n,'Sample '||n,'Web',0,'active',created_at,updated_at,expires_at FROM rows,task36_clipboard_items WHERE user_id='aeris37a' AND state='active' AND is_sensitive=0 AND expires_at>created_at LIMIT 90");
  await p.goto(fixture.origin+"/clipboard",{waitUntil:"domcontentloaded"});
  const items = p.locator("#clipboardHistoryList [data-clip-id]");
  await items.nth(39).waitFor({state:"attached"});
  await p.click("#clipboardLoadMoreBtn");
  await items.nth(79).waitFor({state:"attached"});
  const count = await items.count();
  await items.nth(3).click();
  const key = await items.nth(3).getAttribute("data-clip-id");
  await settled();
  await p.click("#clipboardDetailFavoriteBtn");
  await p.waitForSelector("#clipboardHistoryList [data-flip-moving]");
  await settled();
  assert.equal(await items.first().getAttribute("data-clip-id"),key);
  await items.first().focus();
  await p.keyboard.press("ArrowDown");
  await p.waitForFunction(()=>document.querySelectorAll("#clipboardHistoryList [aria-selected=true]").length===1);
  assert.ok(await items.nth(1).evaluate(n=>n===document.activeElement && n.getAttribute("aria-selected")==="true"));
  const heads = await p.locator("#clipboardHistoryList .clip-group-header").evaluateAll(ns=>ns.map(n=>n.dataset.workspaceKey));
  assert.ok(heads.length>=2 && heads[0]==="hdr:clipUI.pinned");
  await p.click('[data-clip-filter="favorite"]');
  assert.equal(await items.count(),1);
  await p.click('[data-clip-filter="all"]');
  assert.equal(await items.count(),count);
  await settled();
  await p.screenshot({path:out+"/pinned.png"});
  check("pinAndGroup",{count,heads});
  return report;
}
