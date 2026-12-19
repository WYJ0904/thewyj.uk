import assert from "node:assert/strict";
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
import { openFixture, session } from "../task57/session.mjs";
import { ASSET_RELEASE } from "../../js/core/config.js";

const fixture=await openFixture(process.cwd());
const browser=await chromium.launch({channel:"chrome"});
const rows=[],errors=[];
try {
  const storageState=await session(browser,fixture,"aeris37a");
  const p=await browser.newPage({storageState,isMobile:true,hasTouch:true,serviceWorkers:"block",viewport:{width:390,height:844}});
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(fixture.origin+"/tools/json-format");
  await p.waitForSelector("#textToolInput");
  await p.fill("#textToolInput","{}");
  await p.waitForSelector("#offlineSyncStatusPill");
  await p.evaluate(async release=>{
    const {createOfflineRecovery}=await import("/js/core/offline-recovery.js?release="+release);
    const {createStatusCapsule}=await import("/js/core/status-capsule.js?release="+release);
    const store=new Map();
    const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
    Object.defineProperty(window,"indexedDB",{value:null,configurable:true});
    const owner="matrix";
    const api=createOfflineRecovery({localStorage:storage,state:{session:true,account:{id:owner}},backendAvailable:true});
    delete window.indexedDB;
    api.offlineDraftStore.set(owner,"sample","clipboard_compose",{content_text:"{}"});
    const capsule=createStatusCapsule(document.getElementById("statusCapsule"),{offline:()=>{}});
    window.check=async state=>{
      const now=Date.now();
      storage.setItem("aerisOfflineOutbox:v1:"+owner,JSON.stringify(state==="draft"?[]:[{
        owner_id:owner,op_id:"sample",kind:"clipboard_send",state,created_at:now,updated_at:now
      }]));
      await api.renderOfflineRecoveryUI();
      capsule.report("offline",{state:state==="failed"?"error":state==="draft"?"pending":state==="queued"?"pending":"syncing",total:1});
      await new Promise(requestAnimationFrame);
      const controls=[...document.querySelector(".site-nav-bar").children].filter(n=>n.offsetHeight);
      const bounds=controls.map(n=>n.getBoundingClientRect());
      const label=document.getElementById("offlineSyncStatusPill");
      const actual=getComputedStyle(label,"::after").content;
      return {state,actual,tone:label.dataset.syncTone,
        height:document.querySelector(".site-nav-bar").offsetHeight,
        visible:["homeSearchBtn","themeToggleBtn","offlineSyncStatusPill"].every(id=>controls.some(c=>c.id===id)),
        aligned:bounds.every(b=>Math.abs(b.y-bounds[0].y)<3),
        fits:bounds.every((b,i)=>b.left>=0&&b.right<=innerWidth+1&&(!i||b.left>=bounds[i-1].right-1)),
        overflow:document.documentElement.scrollWidth-innerWidth};
    };
  },ASSET_RELEASE);
  for(const locale of ["zh-CN","en","ja"]){
    await p.locator("select.display-language").first().evaluate((n,v)=>{n.value=v;n.dispatchEvent(new Event("change",{bubbles:true}))},locale);
    await p.waitForFunction(v=>document.documentElement.lang===v,locale);
    for(const theme of ["light","dark"]){
      await p.emulateMedia({colorScheme:theme});
      await p.waitForFunction(v=>document.documentElement.dataset.theme===v,theme);
      for(const width of [320,360,390,412,430,768]){
        await p.setViewportSize({width,height:844});
        for(const state of ["draft","queued","syncing","failed"]){
          const row={locale,theme,width,...await p.evaluate(s=>check(s),state)};
          rows.push(row);
          if(width===320&&state==="failed")await p.screenshot({path:".wrangler/"+locale+theme+".png"});
        }
      }
    }
  }
  const failed=rows.filter(r=>!r.visible||!r.aligned||!r.fits||r.overflow>0||r.tone!==({draft:"info",queued:"warning",syncing:"info",failed:"error"})[r.state]);
  console.log({total:rows.length,failed:failed.length,sample:failed.slice(0,4),errors});
  assert.equal(failed.length,0);
  assert.deepEqual(errors,[]);
} finally {
  await writeFile("docs/hotfix66/matrix.json",JSON.stringify(rows,null,2));
  await browser.close();
  await fixture.close();
}
