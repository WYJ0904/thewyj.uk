import assert from "node:assert/strict";
import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { fixture } from "./fixture.mjs";

const out = ".wrangler/files-" + Date.now();
await mkdir(out, { recursive: true });
console.log(out);
const video = out + "/sample.mp4";
execFileSync("ffmpeg", ["-loglevel","error","-f","lavfi","-i","testsrc2=size=640x360:rate=24","-t","3","-threads","2","-c:v","libx264",video], {windowsHide:true});
const site = await fixture();
const browser = await chromium.launch({ channel: "chrome" });
const errors = [], results = {};
const click = (p, id) => p.locator("#" + id).click();
const shot = (p, name) => p.screenshot({path:out+"/"+name+".png"});
const arrived = (p, name) => p.locator("[data-open-file]").filter({hasText:name}).first().waitFor({timeout:45000});
const file = (name,mimeType,bytes) => ({ name,mimeType,buffer:Buffer.from(bytes) });
const page = async (width,height,colorScheme,record) => {
  const context = await browser.newContext({ locale:"zh-CN",viewport:{width,height},hasTouch:width<600,colorScheme,serviceWorkers:"block",
    recordVideo:record ? {dir:out,size:{width,height}} : undefined });
  const p = await context.newPage();
  p.setDefaultTimeout(20000);
  p.on("pageerror",e=>{console.log("pageerror",e.message.slice(0,130));errors.push(e.name);});
  p.on("response",r=>{if (r.status()>=400 && r.url().includes("/room/"))console.log("room response", new URL(r.url()).pathname.slice(0,30),r.status());});
  return p;
};
const submit = async (p,files,caption="") => {
  await p.setInputFiles("#roomFiles",files);
  await p.fill("#roomCaption",caption);
  await click(p,"roomSubmitFiles");
};
let owner, guest;
try {
  owner=await page(1366,850,"light");
  await owner.goto(site.origin+"/login");
  await owner.fill("#usernameInput","roomhost38");
  await owner.fill("#secretInput",site.password);
  await click(owner,"loginSubmitBtn");
  await owner.waitForFunction(()=>document.getElementById("accountBadge")?.textContent.includes("roomhost38"));
  await owner.goto(site.origin+"/tools/temporary-room");
  await owner.fill("#roomAuthor","阿言");
  await owner.fill("#roomTitle","周末路线讨论");
  await owner.check("#roomSecure");
  await click(owner,"createTempBtn");
  await owner.locator("#roomChat[open]").waitFor();
  await click(owner,"roomInviteBtn");
  const link = await owner.inputValue("#roomInviteLink");
  await click(owner,"closeRoomInfoBtn");
  guest=await page(390,844,"dark",true);
  await guest.goto(link);
  await guest.fill("#joinRoomAuthor","小禾");
  await click(guest,"openRoomBtn");
  await guest.locator("#roomChat[open]").waitFor();
  await owner.waitForFunction(()=>document.querySelector("#roomInfoBtn span").textContent==="2");
  // Real pre-attachment view and decryption on the previous Task39 client.
  const legacy=await page(390,844,"dark");
  const before = new Map();
  for (const path of ["index.html","app.js","tools.js","share-entry.js","spatial-experience.css",
    "js/tools/room.js","js/tools/room-client.js","js/tools/room-store.js","js/tools/room-crypto.js"]) {
    before.set(path,execFileSync("git",["show","27f9a47c:"+path],{windowsHide:true,maxBuffer:5000000}));
  }
  await legacy.route("**/*",route=>{
    const path=route.request().isNavigationRequest()?"index.html":new URL(route.request().url()).pathname.slice(1);
    if (!before.has(path)) return route.continue();
    return route.fulfill({contentType:path.endsWith(".html")?"text/html; charset=utf-8":path.endsWith(".css")?"text/css":"text/javascript",body:before.get(path)});
  });
  await legacy.goto(link);
  await legacy.fill("#joinRoomAuthor","旧版访客");
  await click(legacy,"openRoomBtn");
  await legacy.locator("#roomChat[open]").waitFor().catch(async error=>{
    console.log("previous client",await legacy.locator("#roomSetupStatus").textContent());throw error;
  });
  await owner.waitForFunction(()=>document.querySelector("#roomInfoBtn span").textContent==="3");
  const pics=await owner.evaluate(()=>["东岸步道","周日集合点"].map((text,i)=>{
    const canvas=document.createElement("canvas");canvas.width=600;canvas.height=360;
    const ctx=canvas.getContext("2d");ctx.fillStyle=i?"#d8e7d3":"#d2e6f2";ctx.fillRect(0,0,600,360);
    for (let j=0;j<15;j++) {ctx.strokeStyle=i?"#acc99b":"#97c8d9";ctx.lineWidth=5;ctx.beginPath();ctx.arc(550,365,j*28,0,Math.PI*2);ctx.stroke();}
    ctx.fillStyle="#153c4d";ctx.font="bold 42px sans-serif";ctx.fillText(text,48,120);
    ctx.font="22px sans-serif";ctx.fillText(i?"09:00    北门":"08:30    沿河出发",48,178);
    return canvas.toDataURL().split(",")[1];
  }));
  const images=pics.map((data,i)=> file(i?"集合点.png":"步道.png","image/png",Buffer.from(data,"base64")));
  await owner.fill("#roomMessage","我做了两张路线卡片，看看在哪儿碰面。");
  await click(owner,"postRoomBtn");
  await guest.locator("#roomMessages .chat-content").first().waitFor();
  await legacy.locator("#roomMessages .chat-content").first().waitFor();
  assert.equal(await legacy.locator("#roomAttach").count(),0);
  await shot(legacy,"before");
  results.menu = await guest.evaluate(()=>new Promise(resolve=>{
    const t=performance.now();document.querySelector("#roomAttach").click();const dom=performance.now()-t;
    requestAnimationFrame(()=>resolve({dom,frame:performance.now()-t}));
  }));
  await shot(guest,"menu-dark");
  await guest.keyboard.press("Escape");
  await click(owner,"roomAttach");
  await shot(owner,"menu-desktop");
  const [chooser] = await Promise.all([owner.waitForEvent("filechooser"),owner.locator("[data-pick=roomPhotos]").click()]);
  assert(chooser.isMultiple());
  await chooser.setFiles(images[0]);
  const [more]=await Promise.all([owner.waitForEvent("filechooser"),click(owner,"roomAdd")]);
  await more.setFiles(images[1]);
  await owner.fill("#roomCaption","周末出发");
  await owner.locator("#roomSubmitFiles:enabled").waitFor();
  await shot(owner,"review");
  await click(owner,"roomSubmitFiles");
  await arrived(guest,"集合点.png");
  await shot(guest,"images");
  await legacy.locator("#roomMessages .chat-content").filter({hasText:"请更新 Aeris"}).nth(1).waitFor();
  await shot(legacy,"fallback");
  await legacy.context().close();
  results.previousClient="authenticated fallback";
  await owner.context().setOffline(true);
  await guest.locator("[data-open-file]").first().tap();
  await guest.locator("#roomStage img").waitFor();
  await shot(guest,"viewer");
  await click(guest,"roomZoom");
  assert(await guest.locator("#roomStage[data-large]").count());
  await guest.keyboard.press("ArrowRight");
  await guest.locator("#roomStage img").waitFor();
  const [download]=await Promise.all([guest.waitForEvent("download"),click(guest,"roomSave")]);
  assert.deepEqual(await readFile(await download.path()),images[1].buffer);
  await guest.keyboard.press("Escape");
  await owner.context().setOffline(false);
  console.log("PASS photo selection, two images, offline sender, original download and viewer navigation");
  const pdf=file("徒步手册.pdf","application/pdf","%PDF-1.7\nsynthetic\n%%EOF");
  const zip=file("资料包.zip","application/zip",Buffer.from([80,75,5,6,...Array(18).fill(0)]));
  await guest.setInputFiles("#roomFiles",[pdf,zip,images[1]]);
  await guest.locator("[data-remove]").last().tap();
  await guest.fill("#roomCaption","北门见");
  await shot(guest,"documents");
  await click(guest,"roomSubmitFiles");
  await arrived(owner,"资料包.zip");
  await owner.locator("[data-open-file]").filter({hasText:pdf.name}).click();
  await owner.locator("#roomSave:enabled").waitFor();
  assert.equal(await owner.locator("#roomStage iframe,#roomStage object").count(),0);
  await click(owner,"roomExitMedia");
  await submit(guest,video,"路上拍的短片");
  await arrived(owner,"sample.mp4");
  await owner.locator("[data-open-file]").filter({hasText:"sample.mp4"}).click();
  await owner.locator("#roomStage video").waitFor();
  await owner.locator("#roomStage video").evaluate(v=>v.play());
  await owner.waitForFunction(()=>document.querySelector("#roomStage video").currentTime>.1);
  await shot(owner,"video");
  await click(owner,"roomExitMedia");
  await shot(guest,"file-bubbles");
  await guest.emulateMedia({reducedMotion:"reduce"});
  for(const [width,height] of [[320,568],[740,320],[390,844]]){
    await guest.setViewportSize({width,height});
    await guest.evaluate(()=>{const el=document.querySelector("#roomMessages");el.scrollTop=el.scrollHeight;});
    results[width] = await guest.evaluate(()=>{
      const box=id=>document.querySelector(id).getBoundingClientRect();
      return {touch:box("#roomAttach").width,scroll:box("#roomMessages").height,
        overflow:document.querySelector("#roomMessages").scrollWidth-document.querySelector("#roomMessages").clientWidth,
        overlap:box("#roomMessages").bottom-box("#roomMessage").top};
    });
    assert(results[width].touch>=44&&results[width].overflow===0&&results[width].overlap<=0);
    await shot(guest,"layout-"+width);
  }
  console.log("PASS guest documents, zip, video playback, reduced motion and geometry");
  const native=guest.video();
  await guest.context().close();
  await copyFile(await native.path(),out+"/guest.webm");
  guest=null;
  await owner.evaluate(data=>{
    const dt=new DataTransfer();
    dt.items.add(new File([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],"剪贴板.png",{type:"image/png"}));
    document.querySelector("#roomMessage").dispatchEvent(new ClipboardEvent("paste",{clipboardData:dt,bubbles:true,cancelable:true}));
  },pics[0]);
  await click(owner,"roomSubmitFiles");
  await arrived(owner,"剪贴板.png");
  await owner.evaluate(()=>{
    const dt=new DataTransfer();
    dt.items.add(new File(["<svg onload='alert(1)'></svg>"],"测试.svg",{type:"image/svg+xml"}));
    document.querySelector("#roomChat").dispatchEvent(new DragEvent("drop",{dataTransfer:dt,bubbles:true,cancelable:true}));
  });
  await click(owner,"roomSubmitFiles");
  await arrived(owner,"测试.svg");
  await owner.locator("[data-open-file]").last().click();
  await owner.locator("#roomSave:enabled").waitFor();
  assert.equal(await owner.locator("#roomStage img,#roomStage svg,#roomStage iframe").count(),0);
  await click(owner,"roomExitMedia");
  const gif=file("动图.gif","image/gif",Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==","base64"));
  const audio=out+"/sample.wav";
  execFileSync("ffmpeg",["-loglevel","error","-f","lavfi","-i","sine=frequency=440:duration=1",audio],{windowsHide:true});
  await submit(owner,[gif,file("音频.wav","audio/wav",await readFile(audio))]);
  await arrived(owner,"音频.wav");
  await owner.locator("[data-open-file]").filter({hasText:gif.name}).click();
  await owner.locator("#roomStage img").waitFor();
  await click(owner,"roomNext");
  await owner.locator("#roomStage audio").waitFor();
  await owner.locator("#roomStage audio").evaluate(a=>a.play());
  await click(owner,"roomExitMedia");
  await owner.context().setOffline(true);
  await submit(owner,[file("网络恢复.txt","text/plain","offline upload")]);
  await owner.locator("#roomTransfers").filter({hasText:"等待联网"}).waitFor();
  await owner.context().setOffline(false);
  await arrived(owner,"网络恢复.txt");
  const large=out+"/百兆样本.bin";
  const mib=128;
  await writeFile(large,Buffer.alloc(mib*1048576,88));
  let parts=0;
  await owner.route("**/room/part",async route=>{
    parts++;
    if(parts===2)return route.abort("internetdisconnected");
    return route.continue();
  });
  const monitor=await owner.context().newCDPSession(owner);
  await monitor.send("Performance.enable");
  const memory=async()=> (await monitor.send("Runtime.getHeapUsage"));
  results.before=await memory();
  let peak=0,external=0;
  const sampler=setInterval(async()=>{try{const m=await memory();peak=Math.max(peak,m.usedSize);external=Math.max(external,m.backingStorageSize);}catch{}},120);
  sampler.unref();
  await owner.setInputFiles("#roomFiles",large);
  await owner.locator("#roomSubmitFiles:enabled").waitFor();
  await owner.evaluate(()=>{
    const root=document.querySelector("#roomTransfers");
    window.filePhases=[];
    const start=performance.now();
    const observe=new MutationObserver(()=>{
      const phase=root.querySelector("small")?.textContent;
      if(phase&&phase!==window.filePhases.at(-1)?.phase)window.filePhases.push({phase,ms:performance.now()-start});
    });
    observe.observe(root,{childList:true,subtree:true,characterData:true});
    document.querySelector("#roomSubmitFiles").click();
  });
  const start=performance.now();
  await owner.fill("#roomMessage","大文件发送时仍能打字");
  await click(owner,"postRoomBtn");
  await owner.locator("article[data-status=saved]").filter({hasText:"仍能打字"}).waitFor();
  await owner.locator("#roomTransfers [data-retry]").waitFor({timeout:90000});
  results.interruptedMs=performance.now()-start;
  results.uploadPhases=await owner.evaluate(()=>window.filePhases);
  await shot(owner,"retry");
  await owner.reload();
  await owner.locator("#roomRecent button").first().click();
  await owner.locator("#roomTransfers [data-retry]").waitFor();
  const t=performance.now();
  await owner.locator("#roomTransfers [data-retry]").click();
  await owner.waitForFunction(()=>document.querySelector("#roomTransfers")?.textContent.includes("上传中"));
  await shot(owner,"progress");
  await arrived(owner,"百兆样本.bin");
  results.resumedMs=performance.now()-t;
  assert.equal(parts,18);
  await owner.evaluate(()=>{
    const root=document.querySelector("#roomStage");
    window.downloadPhases=[];
    const start=performance.now();
    new MutationObserver(()=>{
      const phase=root.textContent?.trim().split(" ")[0];
      if (phase&&phase!==window.downloadPhases.at(-1)?.phase)window.downloadPhases.push({phase,ms:performance.now()-start});
    }).observe(root,{childList:true,subtree:true,characterData:true});
  });
  const dl=performance.now();
  await owner.locator("[data-open-file]").last().click();
  await owner.locator("#roomSave:enabled").waitFor({timeout:90000});
  results.receivedMs=performance.now()-dl;
  results.downloadPhases=await owner.evaluate(()=>window.downloadPhases);
  const [largeDownload]=await Promise.all([owner.waitForEvent("download"),click(owner,"roomSave")]);
  assert((await readFile(await largeDownload.path())).equals(await readFile(large)));
  await click(owner,"roomExitMedia");
  clearInterval(sampler);
  Object.assign(results,{peak,external,parts,mib});
  await submit(owner,large);
  await owner.locator("#roomTransfers [data-cancel]").click();
  await owner.locator("#roomTransfers").waitFor({state:"hidden"});
  assert.deepEqual(errors,[]);
  console.log("PASS drag, paste, download only, 128 MiB retry after refresh, cancellation", JSON.stringify(results));
  await writeFile(out+"/results.json",JSON.stringify(results,null,2));
} catch(error) {
  console.log("stage",site.calls.slice(-4).map(({path,status,code})=>({path,status,code})));
  for(const p of [owner,guest]) if(p&&!p.isClosed()){
    console.log((await p.locator("#roomChat").innerText({timeout:1000}).catch(()=>"")).slice(-280));
    await shot(p,p===owner?"error-owner":"error-guest");
  }
  throw error;
} finally {
  await browser.close();
  await site.close();
}
