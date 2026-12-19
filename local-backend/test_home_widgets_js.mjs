import assert from 'node:assert/strict';
import {defaultHomeWidgets,sanitizeHomeWidgets,homeWidgetStorageKey,legacyHomeWidgetStorageKey} from '../js/core/home-widgets.js';
import {projectHomeWidgets} from '../js/core/home-widget-data.js';
const defaults=defaultHomeWidgets();
assert.deepEqual(sanitizeHomeWidgets(null),defaults);
assert.deepEqual(sanitizeHomeWidgets({version:99,learning:{size:'large'}}),defaults,'future schema is never interpreted as current');
const clean=sanitizeHomeWidgets({version:1,learning:{size:'huge',rotation:99,x:-10,y:8,contentMode:'unsafe',amount:900},finance:{size:'large',rotation:-2.24,x:.5,y:.1,contentMode:'income'}});
assert.deepEqual(clean.learning.layouts.desktop,{size:'medium',rotation:6,x:0,y:1});assert.equal(clean.learning.contentMode,'latest');
assert.equal(clean.finance.layouts.desktop.rotation,-2);assert.equal(clean.finance.layouts.desktop.size,'large');assert.equal(clean.finance.contentMode,'income');
assert.deepEqual(clean.finance.layouts.mobile,defaults.finance.layouts.mobile,'migration must not derive mobile geometry from desktop');
assert.equal(sanitizeHomeWidgets({version:1,learning:{rotation:null,x:null}}).learning.layouts.desktop.rotation,2);
assert.notEqual(homeWidgetStorageKey('a'),legacyHomeWidgetStorageKey('a'));assert.equal(clean.version,2);
assert.notEqual(homeWidgetStorageKey('user:a'),homeWidgetStorageKey('user:b'));assert.notEqual(homeWidgetStorageKey(),homeWidgetStorageKey('a'));
// Old clients still own geometry. Verify independent v2 profiles survive a full grid save.
const { mergeHomeWidgetsRecord, defaultWorkspaceBento } = await import('../js/core/home-widget-layout.js');
for(const size of ['small','medium','large'])for(const rotation of [-6,-2,0,2,6])for(const x of [0,1]){
 const record=defaultHomeWidgets();
 for(const id of ['learning','finance','tools'])Object.assign(record[id].layouts.mobile,{size,rotation,x,y:1});
 const before=structuredClone(record);
 const grid={...defaultWorkspaceBento(),density:'compact',hidden:['messages'],wide:['tools'],customized:true};
 const saved=mergeHomeWidgetsRecord(record,grid);
 assert.deepEqual(sanitizeHomeWidgets(saved),before);
 assert.deepEqual(record,before);
 assert.deepEqual(saved.workspace,grid);
}
const now=new Date('2026-10-06T12:00:00Z'),record={id:'fixture-only',language:'japanese',finishedAt:now.toISOString(),total:6,accuracy:83};
const input={records:[record],wrongCount:35,streak:3,finance:{balance_minor:1,income_minor:2,expense_minor:1,count:1,last_sync_at:now.toISOString()},financeKnown:true,tools:{recent:[{tool_id:'json-format',name:'JSON',used_at:now.toISOString()}],favorites:[]},money:x=>'¥ '+(x/100).toFixed(2),language:x=>x==='japanese'?'日语':x,now};
const ready=projectHomeWidgets(input);assert.equal(ready.learning.modes.latest.detail,'6 题 · 正确率 83%');assert.equal(ready.finance.modes.balance.value,'¥ 0.01');assert.equal(ready.tools.continuePath,'/tools/json-format');assert.equal(ready.activity.length,2);
assert.equal(projectHomeWidgets({...input,demo:true}).activity.length,0,'guest must not project authenticated records');
assert.equal(projectHomeWidgets({financeKnown:false}).finance.modes.balance.value,'尚未读取','unread owner must not fabricate zero balance');
assert.equal(projectHomeWidgets({online:false,financeKnown:false}).finance.modes.balance.state,'error');assert.equal(projectHomeWidgets({learningStatus:{status:'syncing'}}).learning.modes.latest.state,'loading');assert.equal(projectHomeWidgets({learningStatus:{status:'failed'}}).learning.modes.latest.state,'error');assert.equal(projectHomeWidgets().tools.modes.recent.state,'empty');
console.log('Home widget preferences, projection, legacy profile round-trips, states and account namespaces PASS');
