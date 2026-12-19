import assert from "node:assert/strict";
import { chromium } from "playwright";
import { openFixture,session } from "../task57/session.mjs";
import { ASSET_RELEASE } from "../../js/core/config.js";

const fixture=await openFixture(process.cwd());
const browser=await chromium.launch({channel:"chrome"});
try {
  const storageState=await session(browser,fixture,"aeris37a");
  const p=await browser.newPage({storageState,viewport:{width:1366,height:840},serviceWorkers:"block"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  const devices=["browser","browser","mobile_browser"].map((device_label,i)=>({
    device_key:"dev"+i,device_label,platform:device_label,sync_enabled:true
  }));
  const items=devices.map(({device_key,device_label},i)=>({
    id:"item"+i,source_device_id:device_key,source_device_label:device_label,source_platform:device_label,
    state:"active",item_type:"text",content_text:["red","gold","blue"][i],created_at:new Date().toISOString()
  }));
  await p.route("**/api/clipboard/capabilities",r=>r.fulfill({json:{ok:true,devices}}));
  let release;
  const slow=new Promise(r=>release=r);
  let held;
  const started=new Promise(r=>held=r);
  await p.route("**/api/clipboard/items?**",async route=>{
    const q=new URL(route.request().url()).searchParams.get("q");
    if(q==="red"){held();await slow;}
    await route.fulfill({json:{ok:true,items:items.filter(i=>!q||i.content_text.includes(q))}});
  });
  await p.goto(fixture.origin+"/clipboard");
  const detail=p.locator("#clipboardDetailStage");
  await detail.filter({hasText:"red"}).waitFor();
  const labels=await p.locator("#clipboardDeviceFilter option").allTextContents();
  assert.equal(new Set(labels).size,4);
  assert.doesNotMatch(labels.join(" "),/mobile_browser/);
  await p.selectOption("#clipboardDeviceFilter","dev2");
  assert.equal(await detail.innerText(),"blue");
  await p.click("#clipboardRefreshBtn");
  await p.selectOption("#clipboardDeviceFilter","dev1");
  assert.equal(await detail.innerText(),"gold");
  await p.selectOption("#clipboardDeviceFilter","");
  const search="#clipboardSearchInput";
  await p.fill(search,"red");
  await started;
  await p.fill(search,"blue");
  await p.waitForResponse(r=>r.url().includes("q=blue"));
  release();
  await p.waitForTimeout(450);
  assert.equal(await detail.innerText(),"blue");
  await p.selectOption("#clipboardDeviceFilter","dev0");
  assert.equal(await detail.textContent(),"");
  assert.equal(await p.isVisible("#clipboardDetailDeleteBtn"),false);
  assert.equal(await p.isVisible("#clipboardDetailRecallBtn"),false);
  const tones=await p.evaluate(async release=>{
    const {createToastManager}=await import("/js/core/motion.js?release="+release);
    const manager=createToastManager({doc:document});
    const result=[];
    for(const tone of ["pending","error","warn","info","success"]){
      manager.show("test", {tone,dedupeKey:"test"});
      result.push(manager.snapshot().visible.map(e=>e.tone));
    }
    manager.dispose();
    return result;
  },ASSET_RELEASE);
  assert.deepEqual(tones,[["pending"],["error"],["warning"],["info"],["success"]]);
  assert.deepEqual(errors,[]);
  console.log({labels,tones,lateResponseIgnored:true,emptyActions:false});
}finally{
  await browser.close();
  await fixture.close();
}
