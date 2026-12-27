import { checkArchitectureLayer } from '../task54/shell.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {buildRollback} from './rollback-artifact.mjs';

test('rollback build can only restrict P07 presentation, never enable an OFF policy',async()=>{
 const saved=globalThis.document;let legacy=false;globalThis.document={documentElement:{dataset:{}},querySelector:()=>legacy?{content:'legacy'}:null};
 try{const m=await import('../../js/core/design-system.js?test=rollback');assert.equal(m.setInterfaceEnhancementsEnabled(true),true);assert.equal(document.documentElement.dataset.p07Ui,'enabled');legacy=true;assert.equal(m.setInterfaceEnhancementsEnabled(true),false);assert.equal(document.documentElement.dataset.p07Ui,'disabled');assert.equal(m.setInterfaceEnhancementsEnabled(false),false);legacy=false;assert.equal(m.setInterfaceEnhancementsEnabled(false),false);assert.equal(m.setInterfaceEnhancementsEnabled('true'),false);}finally{globalThis.document=saved;}
});
test('derived rollback preserves RC5 identities, encrypted room assets and the study planner',async()=>{
 const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',windowsHide:true}).trim();
 const root=path.resolve('.wrangler/task26-v63-rollback-unit',`${Date.now()}-${process.pid}`);
 const proof=await buildRollback(sha,root),worker=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 const context={self:{addEventListener(){}}};
 vm.runInNewContext(worker+';globalThis.meta={core:CORE_SHELL,layer:TASK26_SHELL,dashboard:TASK37_SHELL,planner:TASK40_SHELL,rooms:TASK38_SHELL,workflows:TASK42_SHELL,sharing:TASK39_SHELL,pk:TASK41_SHELL,architecture:TASK54_SHELL,loading:TASK57_SHELL,capsule:TASK59_SHELL,rewards:TASK77_SHELL,learning:LEARNING_SHELL,bills:IMPORT_SHELL,i18n:TASK45_SHELL,required:REQUIRED_SHELL,integrity:TASK26_INTEGRITY,hash:PUBLICATION_HASH};',context);
 const meta=JSON.parse(JSON.stringify(context.meta));
 assert.equal(meta.core.length,81);assert.equal(meta.layer.length,2);
 assert.deepEqual(meta.planner,['study-plan','study-planner-view'].map(name=>`/js/language/${name}.js?release=${proof.rollback_release}`));
 assert.deepEqual(meta.dashboard,["home-preferences"].map(name=>`/js/core/${name}.js?release=${proof.rollback_release}`));
 assert.deepEqual(meta.rooms,["room-files","room-peer","room-live","room-store","room-client","room-crypto","room-media","openpgp-6.3.3","room"].map(name=>`/js/tools/${name}.js?release=${proof.rollback_release}`));
 assert.deepEqual(meta.i18n,['account/event-copy','tools/catalog-locales','core/locale','core/messages','core/language-preference','core/i18n'].map(name=>'/js/'+name+'.js?release='+proof.rollback_release));
checkArchitectureLayer(meta, proof.rollback_release);
assert.equal(meta.required.length,109+26+3+4+1 + 2 + 4 + 4 + 3 + 1);
 assert.deepEqual(meta.pk,[`/js/language/pk.js?release=${proof.rollback_release}`]);
assert.deepEqual(meta.workflows,["workflow-rule","workflow-automation"].map(name=>"/js/tools/"+name+".js?release="+proof.rollback_release));
 assert.deepEqual(meta.sharing,['js/tools/share-viewer','share-entry'].map(name=>`/${name}.js?release=${proof.rollback_release}`));
assert.equal(Object.keys(meta.integrity).length,100+26+3+4+1 + 2 + 4 + 4 + 3 + 1);
 for(const url of [...meta.dashboard,...meta.planner,...meta.rooms,...meta.sharing,...meta.pk,...meta.workflows,...meta.i18n,...meta.architecture,...meta.loading,...meta.capsule,...meta.rewards,...meta.learning,...meta.bills])assert.ok(meta.required.includes(url)&&meta.integrity[url]);
 assert.equal(createHash('sha256').update(JSON.stringify(meta.core.map(s=>s.replace(/\d{8}-aeris-[a-z0-9-]+/g,'RELEASE')))).digest('hex'),'a33d01c43f6f20a6963ab1384fb2305ee3b2447e0e68dc8c1f3015f1a2a6deae');
 for(const[url,expected]of Object.entries(meta.integrity)){
  const p=new URL(url,'https://isolated.example').pathname;
  const bytes=fs.readFileSync(path.join(proof.output,p==='/'?'index.html':p.slice(1)),'utf8').replace(/\r\n?/g,'\n');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,url);
 }
 assert.equal(createHash('sha256').update(JSON.stringify(Object.entries(meta.integrity))).digest('hex'),meta.hash);
 assert.match(fs.readFileSync(path.join(proof.output,'index.html'),'utf8'),/name="aeris-p07-presentation" content="legacy"/);
});
