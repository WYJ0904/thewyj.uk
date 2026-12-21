import assert from 'node:assert/strict';
import test from 'node:test';
import { handleTask16Request } from '../../functions/_lib/task16-api.mjs';
const call=(path,method)=>handleTask16Request({request:new Request('https://fixture.test/api/finance/imports/'+path,{method,headers:{Origin:'https://fixture.test'}}),data:{},env:{}});
test('Task83 method negotiation precedes feature checks for concrete IDs and never dispatches placeholders',async()=>{
  for(const [path,allow] of Object.entries({'batches/:id/rows/:rowIndex':'PATCH','batches/batch123/rows/0':'PATCH','rules/rule-123':'PATCH, DELETE','rules/suggestions':'GET','batches/batch123/commit':'POST','batches/batch123/export':'GET'})){
    const r=await call(path,path.includes(':')?'PATCH':'PUT');
    assert.equal(r.status,405,path);assert.equal(r.headers.get('Allow'),allow);
  }
  assert.equal((await call('batches/batch123/rows/0','PATCH')).status,503);
  assert.equal(await call('batches/batch123/rows/no','PATCH'),null);
});
