// Run with the isolated audit packages documented in docs/task55. No build dependency.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import assert from "node:assert/strict";
const require = createRequire(new URL("../../.wrangler/task55/package.json", import.meta.url));
const postcss = require("postcss");
const parser = require("postcss-selector-parser");
const { selectorSpecificity } = require("@csstools/selector-specificity");
const baseline = "930d7ae8f80684e974851e7eedb8dc2a33571181";
const files = [...readFileSync("index.html","utf8").matchAll(/rel="stylesheet" href="\/([^?"]+\.css)/g)].map(x=>x[1]);
assert.equal(files.length,6);
const top = counts => Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,12);
const inc = (counts,item) => counts[item] = (counts[item] || 0) + 1;
function analyze(before) {
  const selectors = [], duplicateBlocks = [], important = [], definitions = new Set(), uses = new Set();
  const breakpoints = {}, hardcoded = {}, totals = {}, sources = {};
  const seen = new Map(), bodies = new Map();
  for (const file of files) {
    const css = (before ? execFileSync("git",["show",baseline+":"+file],{encoding:"utf8"}) :
      readFileSync(file,"utf8")).replaceAll("\r\n","\n");
    const stat = sources[file] = {bytes:Buffer.byteLength(css), gzip:gzipSync(css).length,
      rules:0,selectors:0,withId:0,multiId:0,important:0,empty:0,exactDuplicates:0,repeatedBodies:0,hardcoded:0};
    const root = postcss.parse(css,{from:file});
    root.walkAtRules("media",rule=>{
      for (const [,width] of rule.params.matchAll(/(?:min|max)-width:\s*(\d+(?:\.\d+)?(?:px|em|rem))/g)) inc(breakpoints,width);
    });
    root.walkRules(rule=>{
      if (rule.parent.name?.endsWith("keyframes")) return;
      stat.rules++;
      const loc = file + ":" + rule.source.start.line;
      const context = [];
      for (let p=rule.parent;p.type!=="root";p=p.parent) context.push(p.name+" "+p.params);
      const decls = rule.nodes.filter(n=>n.type==="decl");
      if (!decls.length) stat.empty++;
      const body = decls.map(d=>d.prop+":"+d.value+(d.important?"!important":"")).join(";");
      const key = JSON.stringify([context,rule.selector.replace(/\s+/g," "),body]);
      if (body && seen.has(key)) {
        stat.exactDuplicates++;
        duplicateBlocks.push([seen.get(key),loc,rule.selector]);
      }
      seen.set(key,loc);
      if (decls.length>=2 && bodies.has(body)) stat.repeatedBodies++;
      bodies.set(body,loc);
      for (const d of decls) {
        if (d.important) {
          stat.important++;
          important.push([file+":"+d.source.start.line,d.prop]);
        }
        if (d.prop.startsWith("--")) definitions.add(d.prop);
        for (const [,token] of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) uses.add(token);
        if (!d.prop.startsWith("--")) {
          for (const [value] of d.value.replace(/var\([^()]*\)/g,"").matchAll(/#[a-f0-9]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem)\b/ig)) {
            inc(hardcoded,value);
            stat.hardcoded++;
          }
        }
      }
      for (const s of parser().astSync(rule.selector).nodes) {
        const {a,b,c} = selectorSpecificity(s);
        selectors.push({a,b,c,loc,selector:s.toString().trim()});
        stat.selectors++;
        if (a) stat.withId++;
        if (a>=2) stat.multiId++;
      }
    });
    for (const [key,value] of Object.entries(stat)) totals[key]=(totals[key]||0)+value;
  }
  selectors.sort((x,y)=>x.a-y.a||x.b-y.b||x.c-y.c);
  const rank = fraction => {
    const {a,b,c} = selectors[Math.ceil(fraction*selectors.length)-1];
    return [a,b,c];
  };
  const result = {sources,totals,p50:rank(.5),p95:rank(.95),max:selectors.at(-1),definitions:definitions.size,
    references:uses.size,breakpoints,hardcoded:top(hardcoded),important,duplicateBlocks};
  console.log(before?"before":"after",totals,result.p50,result.p95,result.max);
  return result;
}
writeFileSync("docs/task55/audit.json", JSON.stringify({baseline,before:analyze(true),after:analyze(false)},null,2)+"\n");
