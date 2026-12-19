import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const root=".wrangler/task55/";
const labels={admin:"管理后台",home:"个人首页",study:"学习",tools:"工具箱",finance:"财务",
  knowledge:"知识库",settings:"设置",inbox:"通知中心",public:"公开首页"};
const data=[];
const lines=["scene\tlang\ttheme\twidth\tbefore_sha256\tafter_sha256\tbefore_dx\tafter_dx\tbefore_tab_min\tafter_tab_min\tbefore_clip_candidates\tafter_clip_candidates\tbefore_small_controls\tafter_small_controls"];
const load=async dir=>JSON.parse(await readFile(root+dir+"/rows.json","utf8"));
const sources={};
for (const mode of ["before","after"]) {
  // An explicit admin rerun supplies all 36 admin cases, including scrolled rows.
  const primary=await load(mode);
  const admin=await load("admin/"+mode);
  assert.equal(primary.length,324);
  assert.equal(admin.length,36);
  const entries=new Map();
  for (const row of [...primary.filter(r=>!r.name.startsWith("admin-")),...admin]) {
    const {name,lang,theme,width,sha256,dx,tabs,clip,small}=row;
    const scene=name.split("-")[0];
    assert.equal(name,[scene,lang,theme,width].join("-"));
    assert.equal(row.p07,"enabled");
    assert.ok(Object.hasOwn(labels,scene));
    const path=(scene==="admin"?"admin/":"")+mode+"/"+name+".jpg";
    assert.equal(createHash("sha256").update(await readFile(root+path)).digest("hex"),sha256);
    const min=tabs.length ? Math.min(...tabs.map(t=>t[3])) : "";
    if (mode==="after") {
      assert.ok(dx<=1,name);
      assert.ok(!clip.some(v=>/^(task27InboxTitle|publicLanguageTrialBtn|gpt-search-placeholder|v3-cmd-label|nc-item|nc-item-hit|nc-seg-btn):/.test(v)),name);
      if (scene==="admin") {
        assert.equal(tabs.length,14);
        assert.deepEqual(row.overflow,[],name);
        assert.ok(tabs.every(([,x,,w,h,extra])=>x>=0 && x+w<=width+1 && extra<=1 &&
          (width>390 || (w>=120 && h>=44))),name);
        if (width<=390) {
          assert.equal(row.records.length,4);
          for (const r of row.records) {
            assert.ok(r.dx<=1 && r.left>=0 && r.right<=width+1,name);
            assert.equal(r.controls.length,2);
            assert.ok(r.controls.every(b=>b.clip<=1 && b.height>=44 && b.left>=0 && b.right<=width+1),name);
          }
        }
      }
    }
    entries.set(name,{path,sha256,dx,min,clip,small});
  }
  assert.equal(entries.size,324);
  sources[mode]=entries;
}
for (const scene of Object.keys(labels)) for (const lang of ["zh-CN","en","ja"]) {
  for (const theme of ["light","dark"]) for (const width of [390,320,768,1024,1440,1920]) {
    const name=[scene,lang,theme,width].join("-");
    const b=sources.before.get(name), a=sources.after.get(name);
    assert.ok(a && b);
    lines.push([scene,lang,theme,width,b.sha256,a.sha256,b.dx,a.dx,b.min,a.min,
      b.clip.join(","),a.clip.join(","),b.small.join(","),a.small.join(",")].map(value=>value===""?"-":value).join("\t"));
    data.push([scene,lang,theme,width,b.path,a.path,b.min,a.min]);
  }
}
await writeFile("docs/task55/matrix.tsv",lines.join("\n")+"\n");
await writeFile(root+"compare.html",`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Aeris · Task55</title>
<style>
body{font:15px system-ui;margin:16px auto;max-width:1900px;padding:0 14px;color:#242424;background:#f4f4f4}
header{position:sticky;top:0;display:flex;gap:10px;flex-wrap:wrap;padding:12px 0;align-items:center;background:#f4f4f4}
select,button{font:inherit;min-height:44px;padding:0 12px;background:white;border:1px solid #888;border-radius:6px}
main{display:grid;grid-template-columns:1fr 1fr;gap:14px}figure{margin:0;min-width:0}figcaption{padding:10px 0}img{display:block;max-width:100%;margin:auto}
@media(max-width:700px){main{grid-template-columns:1fr}}
</style><header><strong>Aeris · Task55</strong><button id="prev">上一组</button><button id="next">下一组</button>
<select aria-label="页面"></select><select aria-label="语言"></select><select aria-label="主题"></select><select aria-label="宽度"></select>
<output></output></header><main><figure><figcaption>修改前 · 930d7ae8</figcaption><a><img alt="修改前"></a></figure>
<figure><figcaption>修改后 · Task55</figcaption><a><img alt="修改后"></a></figure></main>
<script>
const rows=${JSON.stringify(data)},labels=${JSON.stringify({...labels,light:"浅色",dark:"深色"})};
const fields=[...document.querySelectorAll("select")];
function show(i){
  const n=(i+rows.length)%rows.length,r=rows[n];
  fields.forEach((e,k)=>e.value=r[k]);
  document.querySelectorAll("img").forEach((e,k)=>e.src=e.parentNode.href=r[k+4]);
  document.querySelector("output").textContent=(n+1)+" / 324"+(r[6]?"　最窄标签 "+r[6]+" → "+r[7]+" px":"");
  location.hash=n;
}
fields.forEach((e,k)=>{
  for (const v of new Set(rows.map(r=>r[k]))) e.add(new Option(labels[v]||v,v));
  e.onchange=()=>show(rows.findIndex(r=>fields.every((e,k)=>e.value===String(r[k]))));
});
const current=()=>Number(location.hash.slice(1))||0;
document.querySelector("#prev").onclick=()=>show(current()-1);
document.querySelector("#next").onclick=()=>show(current()+1);
onhashchange=()=>show(current());
show(current());
</script></html>`);
console.log("Verified",data.length,"matched pairs and all image hashes");
