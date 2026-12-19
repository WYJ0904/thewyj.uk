import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { openFixture } from "../task37/fixture.mjs";

const out = "artifacts/task62";
await mkdir(out, { recursive:true });
const fixture=await openFixture(process.cwd());
const browser=await chromium.launch({channel:"chrome"});
const errors=[], points=[];
try {
  const p=await browser.newPage({viewport:{width:1280,height:900},serviceWorkers:"block"});
  p.on("pageerror",e=>errors.push(e.message));
  const session=await p.context().newCDPSession(p);
  await p.goto(fixture.origin+"/login");
  await p.waitForFunction(()=>document.documentElement.dataset.bootState==="ready" && !document.getElementById("entryScreen"));
  await p.fill("#usernameInput","kept-local");
  async function sample() {
    await p.waitForTimeout(650);
    await session.send("HeapProfiler.collectGarbage");
    return { ...await session.send("Memory.getDOMCounters"), ...await p.evaluate(()=>({
      elements: document.getElementsByTagName("*").length,
      markers:document.querySelectorAll(".auth-tabs .seg-indicator").length,
      moving:document.querySelector(".auth-tabs .seg-indicator").getAnimations().length,
      draft:document.getElementById("usernameInput").value==="kept-local",
    })) };
  }
  const switchRoutes=count=>p.evaluate(async count=>{
    let peak=0, active=0;
    for(let i=0;i<count;i++) {
      const register=i%2===0, path=register ? "/register" : "/login";
      const button=document.getElementById(register?"showRegisterBtn":"showLoginBtn");
      button.click();
      if(location.pathname!==path || button.getAttribute("aria-selected")!=="true" ||
          !document.getElementById(button.getAttribute("aria-controls")).getClientRects().length) {
        throw Error("inconsistent route, selection or panel at "+i);
      }
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const n=document.querySelector(".auth-tabs .seg-indicator").getAnimations().length;
      if(n) active++;
      peak=Math.max(peak,n);
    }
    return {active,peak};
  },count);
  await switchRoutes(4);
  points.push({...await sample(),switches:0});
  for(let batch=1;batch<=8;batch++) {
    // Each real navigation saves scroll with replaceState before pushState.
    // Separate rapid bursts to stay inside the browser's History API limit.
    if(batch>1) await p.waitForTimeout(31000);
    const moves=await switchRoutes(40);
    const point={...await sample(),switches:40*batch,...moves};
    console.log(point);
    points.push(point);
  }
  await p.goBack();
  await p.waitForURL(u=>u.pathname==="/register");
  await p.locator("#registerTabPanel").waitFor();
  await p.goForward();
  await p.waitForURL(u=>u.pathname==="/login");
  assert.equal(await p.inputValue("#usernameInput"),"kept-local");
  assert.deepEqual(errors,[]);
  assert.ok(points.slice(1).every(pt=>pt.peak===1 && pt.active>0 && pt.moving===0 && pt.markers===1 && pt.draft));
  for(const key of ["elements","nodes","jsEventListeners"]) {
    assert.ok(points.at(-1)[key]<=points[0][key],key+" growth");
  }
} finally {
  await writeFile(out+"/history.json",JSON.stringify({browser:browser.version(),points,errors},null,2)+"\n");
  await browser.close();
  await fixture.close();
}
