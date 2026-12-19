// Synthetic session only. No form credentials or browser state are recorded.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { openFixture } from "../task37/fixture.mjs";

const out="artifacts/task62";
await mkdir(out,{recursive:true});
const fixture=await openFixture(process.cwd());
const browser=await chromium.launch({channel:"chrome"});
const size={width:1280,height:900};
const options={serviceWorkers:"block",viewport:size,locale:"zh-CN"};
const nav=id=>'#v3Sidebar [data-nav-group] [data-v3-nav="'+id+'"]';
const marks={};
async function capture(label,storageState) {
  const slow=label==="slow";
  const p=await browser.newPage({...options,storageState,recordVideo:{dir:out,size}});
  const video=p.video(), start=Date.now();
  const times=marks[label]={};
  const mark=name=>{times[name]=(Date.now()-start)/1000;};
  if (slow) {
    await p.addInitScript(()=>{
      const animate=Element.prototype.animate;
      Element.prototype.animate=function(...args){
        const a=animate.apply(this,args);
        if(this.matches("#v3SidebarIndicator,.ds-tab-indicator")) a.playbackRate=0.25;
        return a;
      };
    });
  }
  await p.goto(fixture.origin+(slow?"/trial":"/select"));
  await p.waitForFunction(()=>document.documentElement.dataset.bootState==="ready" && !document.getElementById("entryScreen"));
  if (!slow) {
    await p.locator(".workspace-choice [data-enter-workspace=study]").waitFor();
    if(await p.locator("#dismissVersionNoticeBtn").isVisible()) await p.click("#dismissVersionNoticeBtn");
  }
  await p.waitForTimeout(600);
  mark("ready");
  await p.waitForTimeout(900);
  if (slow) {
    for(const id of ["json","image-format","text"]) {
      await p.click('[data-trial-tool="'+id+'"]');
      mark(id);
      await p.mouse.move(900,250);
      await p.waitForTimeout(1380);
    }
    await p.click(nav("download"));
    await p.waitForURL(u=>u.pathname==="/download");
    mark("download");
    await p.waitForTimeout(1400);
    await p.goBack();
    await p.waitForSelector(".trial-tool-tabs");
    mark("back");
  } else {
    await p.click(".workspace-choice [data-enter-workspace=study]");
    await p.click('[data-project="english"]');
    await p.locator("#wordInput").pressSequentially("island\ngarden\nharbour",{delay:42});
    mark("words");
    await p.waitForTimeout(500);
    await p.click("#workspaceSwap");
    await p.waitForSelector("#toolSearchInput");
    mark("tools");
    await p.waitForTimeout(600);
    await p.click(nav("transfer"));
    await p.waitForSelector("#transferTabShares");
    mark("transfer");
    for(const id of ["Shares","Unfinished","Send","Shares"]) {
      await p.click("#transferTab"+id);
      await p.waitForTimeout(65);
    }
    await p.waitForTimeout(500);
    await p.click(nav("clipboard"));
    await p.waitForSelector("#clipboardTypeFilters");
    mark("clipboard");
    for (const type of ["link","image","favorite","text","all"]) {
      await p.click('[data-clip-filter="'+type+'"]');
      await p.waitForTimeout(65);
    }
    await p.waitForTimeout(500);
    await p.click("#workspaceSwap");
    await p.waitForSelector("#wordInput");
    assert.equal(await p.inputValue("#wordInput"),"island\ngarden\nharbour");
    mark("restored");
  }
  await p.waitForTimeout(1700);
  mark("end");
  await p.context().close();
  await video.saveAs(out+"/"+label+".webm");
  await writeFile(out+"/marks.json",JSON.stringify(marks,null,2)+"\n");
  console.log(label,times);
}
try {
  await capture("slow");
  const login=await browser.newPage(options);
  await login.goto(fixture.origin+"/login");
  await login.fill("#usernameInput","aeris37a");
  await login.fill("#secretInput",fixture.password);
  await login.click("#loginSubmitBtn");
  await login.waitForSelector(".workspace-choice [data-enter-workspace=study]");
  const state=await login.context().storageState();
  await login.context().close();
  await capture("continuous",state);
} finally {
  await browser.close();
  await fixture.close();
}
