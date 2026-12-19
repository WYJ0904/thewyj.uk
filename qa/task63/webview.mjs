import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { openFixture } from "../task37/fixture.mjs";

const out = ".wrangler/task63/webview";
await mkdir(out,{recursive:true});
const f = await openFixture(process.cwd(),{compiled:true});
try {
  await new Promise((resolve,reject) => {
    const child = execFile("powershell.exe",["-NoProfile","-STA","-File","qa/task63/webview.ps1",
      f.origin,out+"/result.json"],{windowsHide:true,timeout:130000}, err=>err?reject(err):resolve());
    child.stdin.end(f.password+"\n");
  });
  const result = JSON.parse((await readFile(out+"/result.json","utf8")).replace(/^\uFEFF/,""));
  assert.equal(result.rows,100);
  assert.equal(result.first,"t37-row-2");
  assert.ok(result.moving>0 && result.moving<=40 && result.rest===0 && result.reduced===0);
  console.log(result);
} finally {await f.close();}
