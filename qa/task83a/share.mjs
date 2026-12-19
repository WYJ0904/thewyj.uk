import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {computePublication,readWorkerRelease} from "../../scripts/release_contract.mjs";
import {isAllowedPagesFile} from "../../scripts/stage_pages_deploy.mjs";
import {onRequestGet} from "../../functions/clip-manifest.js";
import {safeSource} from "../../js/knowledge/clip.js";

for(const bad of ["javascript:alert(1)","data:,hello","file:///path","https://u:p@host","https://evil.test\\@trusted.test"])assert.throws(()=>safeSource(bad));
assert.equal(safeSource("https://example.test/page?token=x#private"),"https://example.test/page");
assert.equal((await onRequestGet({env:{}})).status,404);
assert.equal((await onRequestGet({env:{TASK83_CLIP:"1"}})).status,404);
const env={TASK48_KNOWLEDGE_ENABLED:"true",TASK83_CLIP:"1",ASSETS:{fetch:async()=>new Response(await readFile("manifest.webmanifest"))}};
const manifest=await (await onRequestGet({env,request:new Request("https://example.test/clip-manifest")})).json();
assert.equal(manifest.share_target.method,"POST");
assert.equal(manifest.share_target.enctype,"multipart/form-data");
let worker=await readFile("sw.js","utf8");
const {integrity,publicationHash}=await computePublication(readWorkerRelease(worker),file=>readFile(file));
worker=worker.replace(/const TASK26_INTEGRITY = Object.freeze\(\{[\s\S]*?\}\);/,"const TASK26_INTEGRITY = Object.freeze("+JSON.stringify(integrity,null,2)+");")
  .replace(/const PUBLICATION_HASH = "[a-f0-9]{64}";/,'const PUBLICATION_HASH = "'+publicationHash+'";');
let leaked=0;
const host=createServer(async(req,res)=>{
  const path=new URL(req.url,"http://localhost").pathname.slice(1);
  if(req.method==="POST"){leaked++;res.writeHead(400).end();return;}
  if(path==="sample"){res.setHeader("Content-Type","text/html");res.end("<title>Share fixture</title>");return;}
  if(path==="clip-manifest"){res.setHeader("Content-Type","application/manifest+json");res.end(JSON.stringify(manifest));return;}
  if(path==="sw.js"){res.setHeader("Content-Type","application/javascript");res.end(worker);return;}
  const file=!path.includes(".")?"index.html":path;
  if(!isAllowedPagesFile(file)||file.startsWith("functions/"))return res.writeHead(404).end();
  try{
    const data=await readFile(file);
    res.setHeader("Content-Type",file.endsWith(".html")?"text/html":file.endsWith(".js")?"application/javascript":"application/octet-stream");
    res.end(data);
  }catch{console.warn("missing fixture",file);res.writeHead(404).end();}
});
await new Promise(done=>host.listen(0,"127.0.0.1",done));
const browser=await chromium.launch({channel:"msedge"});
try{
  const page=await browser.newPage();
  const site="http://127.0.0.1:"+host.address().port;
  await page.addInitScript(()=>{
    const id=new URL(location.href).searchParams.get("clip83");
    if(!id)return;
    const claim=()=>new Promise(resolve=>{
      const c=new MessageChannel();c.port1.onmessage=e=>resolve(e.data);
      navigator.serviceWorker.controller.postMessage({type:"task83-claim",id},[c.port2]);
    });
    (async()=>{
      const first=await claim(),second=await claim();
      window.shareResult={title:first?.title,blob:first?.image?.size,second};
    })();
  });
  await page.goto(site+"/sample");
  await page.evaluate(async()=>{
    await navigator.serviceWorker.register("/sw.js");
    await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error("SW install failed")),25000))]);
  });
  await page.reload();
  assert.ok(await page.evaluate(()=>!!navigator.serviceWorker.controller));
  await page.evaluate(async target=>{
    const f=document.createElement("form");
    Object.assign(f,{action:target.action,method:target.method,enctype:target.enctype});
    const title=document.createElement("input");title.name="title";title.value="Synthetic private title";
    const image=document.createElement("input");image.name="image";image.type="file";
    const blob=await new Promise(resolve=>document.createElement("canvas").toBlob(resolve));
    const transfer=new DataTransfer();transfer.items.add(new File([blob],"a.png",{type:"image/png"}));image.files=transfer.files;
    f.append(title,image);document.body.append(f);f.submit();
  },manifest.share_target);
  await page.waitForURL(/knowledge\?clip83=/);
  assert.ok(!page.url().includes("Synthetic"));
  await page.waitForFunction(()=>window.shareResult);
  const result=await page.evaluate(()=>window.shareResult);
  assert.equal(result.title,"Synthetic private title");assert.ok(result.blob);assert.equal(result.second,null);
  assert.equal(leaked,0);
  console.log("PASS local SW install, multipart navigation, one-use image + title, no POST on wire, scheme/credential checks, default-off manifest");
}finally{await browser.close();host.close();}
