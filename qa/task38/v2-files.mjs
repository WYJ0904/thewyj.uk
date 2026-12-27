import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as pgp from '../../js/tools/room-crypto.js';

test('bounded staged writes avoid one browser I/O per OpenPGP chunk without changing file-v1', async()=>{
  const d={...await pgp.device(),epoch:2,id:'r38_'+pgp.randomHex(16)};
  const key=await pgp.unlock(d);
  const members=new Map([[d.member_id,{key:key.toPublic()}]]);
  const parts=[];
  const store={async write(bytes){parts.push(new Blob([bytes]));},async finish(){return new Blob(parts);}};
  const file=new File([new Uint8Array(9*1048576+27).fill(65)],'limit.bin');
  const {blob,info}=await pgp.sealFile(d,key,members,pgp.randomHex(16),file,'','',new AbortController().signal,store);
  assert.ok(parts.every(p=>p.size<=524288));
  assert.ok(parts.length<=Math.ceil(blob.size/524288),String(parts.length));
  assert.equal(info.kind,'file-v1');
  const data=await pgp.openFile(key,key.toPublic(),info,blob);
  assert.equal(file.size,data.size);
  assert.equal(await data.slice(-4).text(),'AAAA');
});
