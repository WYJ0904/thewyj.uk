import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile,readdir} from 'node:fs/promises';
import {Miniflare} from 'miniflare';
import {storageCleanupPorts} from '../functions/_lib/task72-objects.mjs';

test('synthetic frozen business adapters preserve unrelated objects, retire links, vectors and caches',async t=>{
  const mf=new Miniflare({modules:true,script:'export default {}',d1Databases:['DB'],r2Buckets:['FILES'],cf:false,outboundService(){throw Error('offline')}});
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database('DB'),bucket=await mf.getR2Bucket('FILES');
  const dir=new URL('../cloudflare/migrations/',import.meta.url);
  for(const name of (await readdir(dir)).filter(x=>x.endsWith('.sql')).sort()){
    await db.exec((await readFile(new URL(name,dir),'utf8')).replace(/\r?\n/g,' '));
  }
  const q=(sql,...args)=>db.prepare(sql).bind(...args);
  const subject='test-owner',generation=crypto.randomUUID(),bytes=240;
  const room='r38_'+'a'.repeat(32),member='b'.repeat(32),message='c'.repeat(32),chat='d'.repeat(32);
  const media='med_12345678901234567890',doc='doc-0123456789',vectors=new Set([doc+':0']);
  const transfer='fixture-transfer-12345',sibling='fixture-sibling-123456',knowledge='fixture-document-12345';
  const env={WYJ_DB:db,WYJ_STORAGE:bucket,WYJ_ENVIRONMENT:'development',TASK72_STORAGE:'1',TASK72_CLEANUP:'1',
    KNOWLEDGE_VECTORIZE:{getByIds:async ids=>ids.filter(id=>vectors.has(id)),deleteByIds:async ids=>ids.forEach(id=>vectors.delete(id))}};
  const cleared=new Set();
  const ports=storageCleanupPorts({db,env,assertFrozen:async()=>true,purgeDerived:async j=>cleared.add(j.item_id),
    verifyDerived:async j=>cleared.has(j.item_id)});
  const key=id=>'transfers/v2/development/objects/'+id+'/file';
  const mediaKey='public-profiles/v1/development/'+subject+'/'+media,roomKey='room-files/v1/development/'+room+'/'+chat;
  await q(`INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,
    registered_at,created_at,updated_at,source_updated_at) VALUES(?1,?1,?1,'','reset_required',0,'user','','','','')`,subject).run();
  await q('INSERT INTO task72_protection VALUES(?,0,2592000000,?)',subject,generation).run();
  await q(`INSERT INTO task50_media(id,user_id,purpose,file_name,mime_type,byte_size,sha256,r2_key,created_at,updated_at)
    VALUES(?,?,'avatar','file.png','image/png',240,'',?,'','')`,media,subject,mediaKey).run();
  await q(`INSERT INTO task38_rooms(id,owner_user_id,owner_id,title,secure,password_hash,invite_hash,max_messages,created_at,expires_at)
    VALUES(?,?,?,'',0,'','',10,'','2090-01-01')`,room,subject,member).run();
  await q(`INSERT INTO task38_members(room_id,member_id,token_hash,user_id,name,public_key,fingerprint,proof,last_seen)
    VALUES(?,?,?,?,'name','',?,'','')`,room,member,'a'.repeat(64),subject,'b'.repeat(64)).run();
  await q(`INSERT INTO task38_messages(room_id,seq,message_id,member_id,epoch,ciphertext,created_at)
    VALUES(?,1,?,?,1,'secret','')`,room,message,member).run();
  await q(`INSERT INTO task38_files(room_id,message_id,member_id,epoch,owner_ref,object_id,size_bytes,hashes,upload_id,state,upload_until,expires_at)
    VALUES(?,?,?,1,?,?,240,'hash','','published','','2090-01-01')`,room,message,member,subject,chat).run();
  for(const [share,ids] of [['synthetic-knowledge-share',[knowledge]],['synthetic-transfer-share',[transfer,sibling]]]){
    await q(`INSERT INTO task22_shares(id,owner_kind,owner_ref,state,created_at,updated_at,expires_at,access_scope,file_count,total_bytes)
      VALUES(?,'user',?,'active','','','2090-01-01T00:00:00.000Z','private',?,?)`,share,subject,ids.length,bytes*ids.length).run();
    for(const id of ids) await q(`INSERT INTO task22_share_files(share_id,file_id,relative_path,file_name,size_bytes,part_count,preview_policy,object_key)
      VALUES(?,?,?,?,240,1,'download_only',?)`,share,id,id,id,key(id)).run();
  }
  await q(`INSERT INTO task48_knowledge_documents(id,user_id,file_id,share_id,title,file_name,doc_type,mime_type,size_bytes,status,created_at,updated_at,vector_count,chunk_count)
    VALUES(?,?,?,'synthetic-knowledge-share','sample','sample.txt','txt','text/plain',240,'indexed','','',1,1)`,doc,subject,knowledge).run();
  await q(`INSERT INTO task48_knowledge_chunks(id,doc_id,user_id,chunk_index,content_text,created_at,vector_id)
    VALUES('chunk',?,?,0,'test','',?)`,doc,subject,doc+':0').run();
  await q("INSERT INTO task48_knowledge_fts VALUES('chunk',?,?,'test','test')",doc,subject).run();
  await db.exec("UPDATE task22_shares SET access_scope='share' WHERE id='synthetic-transfer-share'");
  await q(`INSERT INTO task22_download_grants(token_digest,share_id,created_at,expires_at)
    VALUES(?,'synthetic-transfer-share','','2090-01-01T00:00:00.000Z')`,'c'.repeat(64)).run();
  const grantState=()=>q("SELECT state FROM task22_download_grants WHERE share_id='synthetic-transfer-share'").first('state');
  await bucket.put(key(sibling),new Uint8Array(bytes));
  for(const [domain,item_id,path] of [['transfer',transfer,key(transfer)],['chat',chat,roomKey],['media',media,mediaKey],['knowledge',knowledge,key(knowledge)]]){
    await bucket.put(path,new Uint8Array(bytes));
    const job={generation,domain,item_id,subject,bytes};
    await q("INSERT INTO task72_cleanup VALUES(?,?,?,?,?,'pending')",generation,subject,domain,item_id,bytes).run();
    await assert.rejects(ports.deleteOwned(job,async()=>false),/STALE_CLEANUP/);
    assert.ok(await bucket.head(path));
    if(domain==='transfer'){
      // Inject a failure both at link revocation and after the grant update.
      // The D1 batch must roll back before any R2 or derivative deletion.
      for(const point of ['UPDATE OF state ON task22_download_grants','DELETE ON task22_share_files']){
        await db.exec(`CREATE TRIGGER fixture_failure BEFORE ${point} BEGIN SELECT RAISE(ABORT,'fixture rollback'); END;`);
        await assert.rejects(ports.deleteOwned(job,async()=>true),/fixture rollback/);
        await db.exec('DROP TRIGGER fixture_failure');
        assert.equal(await grantState(),'active');
        assert.equal(await q("SELECT count(*) AS n FROM task22_share_files WHERE share_id='synthetic-transfer-share'").first('n'),2);
        assert.ok(await bucket.head(path));
        assert.equal(cleared.size,0);
      }
    }
    if(domain==='media'){
      const altered=storageCleanupPorts({db,env:{...env,WYJ_STORAGE:{head:async k=>({...await bucket.head(k),version:'changed'})}},
        assertFrozen:async()=>true,purgeDerived:async()=>{},verifyDerived:async()=>true});
      await assert.rejects(altered.deleteOwned(job,async()=>true),/OBJECT_REPLACED/);
      assert.ok(await bucket.head(path));
    }
    if(domain==='knowledge'){
      const remove=env.KNOWLEDGE_VECTORIZE.deleteByIds;
      env.KNOWLEDGE_VECTORIZE.deleteByIds=async()=>{throw Error('vector store unavailable');};
      await assert.rejects(ports.deleteOwned(job,async()=>true),/CLEANUP_UNKNOWN|KNOWLEDGE_PENDING|vector store unavailable/);
      assert.ok(await bucket.head(path));
      env.KNOWLEDGE_VECTORIZE.deleteByIds=remove;
    }else await ports.deleteOwned(job,async()=>true);
    assert.equal(await ports.verifyReceipt(job),'complete');
    assert.equal(await ports.verifyReceipt(job),'complete');
    assert.equal(await bucket.head(path),null);
    assert.equal(await grantState(),'revoked');
    assert.ok(await bucket.head(key(sibling)));
    assert.ok(await q("SELECT 1 FROM task71_inventory WHERE item_id=?",sibling).first());
    await q("UPDATE task72_cleanup SET state='complete' WHERE item_id=?",item_id).run();
  }
  assert.equal(vectors.size,0);
  assert.equal(cleared.size,4);
  assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results,[]);
});
