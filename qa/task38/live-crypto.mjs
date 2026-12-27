import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as pgp from '../../js/tools/room-crypto.js';

const a = {id:'r38_'+pgp.randomHex(16), epoch:3, ...await pgp.device()};
const k = await pgp.unlock(a);
a.ownerFingerprint=a.fingerprint;
const room={id:a.id,owner_id:a.member_id,epoch:3,members:[a]};
const roster=await pgp.verifyRoster(a,room);
test('a device and owner must agree on the signed invitation policy',async()=>{
  for(const strict of [true,false]){
    const b={id:a.id,strict,...await pgp.device()};
    const {fragment}=await pgp.invitation(a.id,k,strict);
    Object.assign(b,await pgp.enroll(b,fragment));
    const pair={...room,members:[a,b]};
    assert.ok((await pgp.verifyRoster(b,pair)).get(b.member_id).key);
    await assert.rejects(pgp.verifyRoster({...b,strict:!strict},pair));
    assert.equal((await pgp.verifyRoster({...a,strict:!strict},pair)).get(b.member_id).key,null);
  }
});
test('transport purpose and destination cannot be changed',async()=>{
  const id=pgp.randomHex(16);
  const purpose='signal-v1:'+a.member_id;
  const row={...await pgp.seal(a,k,roster,id,'test',undefined,purpose),member_id:a.member_id};
  assert.equal(await pgp.open(a,k,roster,row,purpose),'test');
  for (const wrong of ['text-v1','control-v1:'+a.member_id,'signal-v1:'+pgp.randomHex(16)])
    await assert.rejects(pgp.open(a,k,roster,row,wrong));
});
test('roster rejects unsafe ids, missing or invalid epochs and duplicate primary keys', async()=>{
  for (const epoch of [NaN,undefined,3.1,Number.MAX_VALUE]) await assert.rejects(pgp.verifyRoster(a,{...room,epoch}));
  for (const member_id of ['bad',pgp.randomHex(16)])
    await assert.rejects(pgp.verifyRoster(a,{...room,members:[a,{...a,member_id}]}));
});
test('reject unsafe filenames before reading any bytes',async()=>{
  for(const name of ['../a','..','a\\b','a.txt:stream','CoN.txt','AUX','LPT2.prn','a.','b ','\u202eexe','a\0b','a*','x'.repeat(256)]) {
    let read=false;
    await assert.rejects(pgp.sealFile(a,k,roster,pgp.randomHex(16),{name,size:1,stream(){read=true;throw Error()}},'',''));
    assert.equal(read,false);
  }
});
