// Run from the repository root. The compiler is an isolated audit tool only.
import ts from '../../.wrangler/task54/node_modules/typescript/lib/typescript.js';
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import path from 'node:path/posix';
import assert from 'node:assert/strict';
import { ROOT_FILES } from '../../scripts/stage_pages_deploy.mjs';

const phase = process.argv[2];
assert.ok(['before', 'after'].includes(phase));
const dir = 'docs/task54/' + phase;
mkdirSync(dir, { recursive: true });
const read = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const files = [...ROOT_FILES.filter(f => f.endsWith('.js')), 'vendor/qrcode.js',
  ...readdirSync('js', { recursive: true }).filter(f => f.endsWith('.js')).map(f => 'js/' + f.replaceAll('\\', '/'))].sort();
const edges = [], sizes = [], globals = [], calls = [], state = [], duplicates = new Map();
const write = (file, headers, rows) => writeFileSync(dir + '/' + file + '.tsv',
  [headers, ...rows.map(row => row.join('\t'))].join('\n') + '\n');
const vendors = new Set(['js/tools/openpgp-6.3.3.js','vendor/qrcode.js']);
for (const file of files) {
  const source = read(file);
  sizes.push([file, Buffer.byteLength(source), source.trimEnd().split('\n').length]);
  if (vendors.has(file)) continue;
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  assert.equal(ast.parseDiagnostics.length, 0, file);
  const at = n => ast.getLineAndCharacterOfPosition(n.getStart()).line + 1;
  const text = n => n?.getText().replace(/\s+/g, ' ') ?? '';
  const sites = new Map();
  function walk(node, scope = 'module') {
    if (ts.isFunctionLike(node)) {
      scope = text(node.name) || text(node.parent.name) || scope;
      const body = text(node.body);
      if (body.length >= 80 && node.name) {
        if (!duplicates.has(body)) duplicates.set(body, []);
        duplicates.get(body).push(file + ':' + at(node) + ':' + scope);
      }
    }
    const call = ts.isCallExpression(node);
    const callee = call && text(node.expression);
    let spec = node.moduleSpecifier, kind = 'static';
    if (call && callee === 'import') {
      spec = node.arguments[0];
      kind = 'dynamic';
    } else if (call && callee === 'createRetryableImport') {
      spec = node.arguments[0].arguments?.[0];
      kind = 'retry';
    }
    if (spec) {
      const raw = text(spec).slice(1,-1).split('?')[0];
      edges.push([file,kind,raw.startsWith('.') ? path.join(path.dirname(file),raw) : text(spec),at(node)]);
    }
    if (ts.isPropertyAccessExpression(node)) {
      const expr = text(node);
      if (/^(window|globalThis|root|self)\??\.(WYJ|Aeris|__|wyj|aeris)/i.test(expr) && node.parent.expression !== node ||
          /^(window|globalThis|root|self)\??\.(WYJ|Aeris|__|wyj|aeris)/i.test(expr) && ts.isCallExpression(node.parent)) {
        globals.push([file,at(node),scope,expr.slice(0,110)]);
      }
      if (/^(?:state|bridge|context|[a-zA-Z]+Controller)\??\.(?:state|account|admin|session|finance|learning|tools|offline|workflow|transfer|profile|membership|feature|clipboard|knowledge|curriculum)/i.test(expr)
          && ts.isIdentifier(node.expression)) {
        const key = scope + ' ' + expr;
        if (!sites.has(key)) sites.set(key, []);
        sites.get(key).push(at(node));
      }
    }
    if (call && /(?:^|\.)(?:addEventListener|removeEventListener|setTimeout|clearTimeout|setInterval|clearInterval|requestAnimationFrame|cancelAnimationFrame|init|mount|dispose|destroy|unmount|abort|disconnect|observe)$/.test(callee)) {
      calls.push([file,at(node),scope,callee.slice(-90), /EventListener$/.test(callee) ? text(node.arguments[0]).slice(0,60) : '']);
    }
    ts.forEachChild(node, child => walk(child, scope));
  }
  walk(ast);
  for (const [key, lines] of sites) state.push([file,key,lines.join(',')]);
}
const stack = [], seen = new Set(), cycles = [];
function visit(file) {
  if (stack.includes(file)) cycles.push([...stack.slice(stack.indexOf(file)),file]);
  if (seen.has(file)) return;
  seen.add(file);
  stack.push(file);
  for (const [from,,to] of edges) if (from === file && files.includes(to)) visit(to);
  stack.pop();
}
files.forEach(visit);
const initial = new Set([...read('index.html').matchAll(/<script[^>]*\bsrc=["']\/?([^"'?]+)/g)].map(m => m[1]));
for (const file of initial) for (const [from,kind,to] of edges) if (from === file && kind === 'static') initial.add(to);
sizes.sort((a,b) => b[1]-a[1]);
const clones = [...duplicates].filter(([,v])=>v.length>1).map(([key,v])=>[key.length,v.join(' ')]);
write('files','path\tbytesLF\tlines\tlineRank\tinitialStatic',sizes.map(row=>[...row,sizes.toSorted((a,b)=>b[2]-a[2]).indexOf(row)+1,Number(initial.has(row[0]))]));
write('imports','source\tkind\ttarget\tline',edges);
write('globals','path\tline\tscope\taccess',globals);
write('lifecycle','path\tline\tscope\tcall\tevent',calls);
write('state','path\tscope and access\tlines',state);
write('duplicates','bodyChars\tsites',clones);
const summary = {files:files.length,largest:sizes[0],initial:[...initial].sort(),edges:edges.length,
  dynamic:edges.filter(e=>e[1]!=='static').length,cycles,clones:clones.length,globalSites:globals.length,
  listeners:calls.filter(r=>r[3].endsWith('addEventListener')).length, timers:calls.filter(r=>/set(Timeout|Interval)$/.test(r[3])).length};
writeFileSync(dir+'/summary.json',JSON.stringify(summary,null,2)+'\n');
console.log(summary);
