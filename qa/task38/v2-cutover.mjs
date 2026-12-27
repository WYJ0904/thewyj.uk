// Local only. No account, user input, remote target or cleanup operation.
import assert from 'node:assert/strict';
import {liveFixture} from './live-fixture.mjs';
import {readFile} from 'node:fs/promises';
const site=await liveFixture(false,true,undefined,true);
const paths=['temporary/room','temporary/clipboard','share/clipboard/read','share/room/read','share/room/post',
  ...'create join sync send file part publish download report manage'.split(' ').map(x=>'temporary/room/'+x)];
try {
  const id='r38_'+crypto.randomUUID().replaceAll('-','');
  const key='room-files/v1/development/'+id+'/fixture';
  const sql=(await readFile('docs/task38/release-c0b531bd/LEGACY.md','utf8')).split('```sql')[1].split('```')[0].trim();
  assert.match(sql,/^SELECT[^;]+;$/i);
  const snapshot=async()=>{
    const row=await site.db.prepare(sql).first();
    assert.equal(Object.keys(row).length,16);
    const object=await site.bucket.get(key);
    assert.ok(object && await object.text()==='fixture');
    return row;
  };
  await site.db.prepare("INSERT INTO task38_rooms(id,owner_id,title,secure,password_hash,invite_hash,max_messages,created_at,expires_at) VALUES(?1,'fixture','fixture',0,'','',10,datetime('now'),datetime('now','+1 hour'))").bind(id).run();
  await site.db.prepare("INSERT INTO task38_files(room_id,message_id,member_id,epoch,owner_ref,object_id,size_bytes,hashes,state,upload_until,expires_at) VALUES(?1,hex(zeroblob(16)),'fixture',1,'','fixture',120,'','uploading',datetime('now','+1 hour'),datetime('now','+1 hour'))").bind(id).run();
  await site.bucket.put(key,'fixture');
  const initial=await snapshot();
  assert.equal(initial.rooms,1);
  assert.equal(initial.unfinished,1);
  let blocked=0;
  for(let round=0;round<3;round++){
    if(round===2)await site.restart();
    await Promise.all(paths.map(async path=>{
      const res=await fetch(site.origin+'/api/'+path,{method:path.endsWith('/part')?'PUT':'POST',redirect:'error',
        headers:{Origin:site.origin,'Content-Type':'application/json'},body:JSON.stringify({id})});
      assert.equal(res.status,426,path);
      assert.equal((await res.json()).code,'room_upgrade_required');
      assert.match(res.headers.get('cache-control'),/no-store/);
      blocked++;
    }));
    assert.deepEqual(await snapshot(),initial);
    assert.equal(site.writes(),0);
  }
  console.log(JSON.stringify({blocked,rounds:3,fields:16,retainedUpload:true,retainedObject:true,writes:site.writes()}));
}finally{await site.close()}
