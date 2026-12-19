import { check } from './task69-pricing.mjs';
import { requireObjectKey } from './secure-file-policy.mjs';
import { retireTransferFile } from './task22-service.mjs';
import { retireRoomFile } from './task38-files.mjs';
import { deleteKnowledgeDocument, resumeDeletedKnowledgeDocument } from './task48-knowledge-service.mjs';
import { vectorIdForChunk } from './task48-rag-service.mjs';
import { deleteProfileMedia } from './task50-profile-service.mjs';

const remote=new Set(['library','original','legacy']);

// No direct HTTP surface. Call only inside cleanupStep's verified cross-site
// freeze. Owner paths are looked up locally. A caller cannot supply an R2 key.
// Every physical object is bound to its captured opaque version before deletion.
export function storageCleanupPorts({db,env,assertFrozen,purgeDerived,verifyDerived,dsRemove,dsReceipt}) {
  const scope=env.WYJ_ENVIRONMENT, bucket=env.WYJ_STORAGE;
  check(env.TASK72_STORAGE==='1' && env.TASK72_CLEANUP==='1' && env.WYJ_DB===db
    && ['production','preview','development'].includes(scope)
    && typeof assertFrozen==='function','CLEANUP_DISABLED');
  const q=(sql,...args)=>db.prepare(sql).bind(...args);
  const row=job=>q(`SELECT manifest,completed_at FROM task72_cleanup_receipts
    WHERE generation=? AND domain=? AND item_id=? AND subject=? AND bytes=?`,
    job.generation,job.domain,job.item_id,job.subject,job.bytes).first();
  const live=job=>q(`SELECT 1 FROM task71_inventory WHERE subject=? AND domain=? AND item_id=? AND reserved=0`,
    job.subject,job.domain,job.item_id).first();

  async function capture({subject,domain,item_id:id,bytes}) {
    const keys=[], data={};
    if (domain==='transfer' || domain==='knowledge') {
      const {results}=await q(`SELECT f.share_id,f.object_key,s.file_count FROM task22_share_files f
        JOIN task22_shares s ON s.id=f.share_id WHERE f.file_id=?1 AND f.size_bytes=?2 AND s.owner_ref=?3
          AND s.owner_kind='user' AND s.state='active'
          AND NOT EXISTS(SELECT 1 FROM task22_share_files x WHERE x.share_id<>s.id
            AND (x.file_id=f.file_id OR (f.object_key<>'' AND x.object_key=f.object_key)))
          AND NOT EXISTS(SELECT 1 FROM task22_download_grants WHERE share_id=s.id AND active_request_id<>'')`,
        id,bytes,subject).all();
      check(results.length===1,'TRANSFER_REVIEW');
      const file=results[0];
      data.share=file.share_id;
      if (file.object_key) keys.push(requireObjectKey(file.object_key,'transfer',scope));
      const parts=await q("SELECT object_key FROM task22_upload_parts WHERE file_id=? AND object_key<>''",id).all();
      for (const part of parts.results) {
        const key=requireObjectKey(part.object_key,'transfer',scope);
        check(!await q(`SELECT 1 FROM task22_upload_parts WHERE object_key=?1 AND file_id<>?2
          UNION ALL SELECT 1 FROM task22_share_files WHERE object_key=?1 AND file_id<>?2`,key,id).first(),'SHARED_OBJECT');
        if (!keys.includes(key)) keys.push(key);
      }
      if (domain==='knowledge') {
        check(file.file_count===1 && !await q('SELECT 1 FROM task22_share_files WHERE share_id=? AND file_id<>?',data.share,id).first(),'KNOWLEDGE_REVIEW');
        const docs=await q(`SELECT id,vector_count FROM task48_knowledge_documents
          WHERE user_id=? AND share_id=? AND file_id=? AND deleted_at IS NULL`,subject,data.share,id).all();
        check(docs.results.length===1,'KNOWLEDGE_REVIEW');
        data.document=docs.results[0].id;
        const chunks=await q(`SELECT vector_id,chunk_index FROM task48_knowledge_chunks
          WHERE user_id=? AND doc_id=? ORDER BY chunk_index`,subject,data.document).all();
        data.vectors=chunks.results.map(c=>c.vector_id || vectorIdForChunk(data.document,c.chunk_index));
        check(data.vectors.length>=docs.results[0].vector_count && data.vectors.every((v,i)=>
          v===vectorIdForChunk(data.document,chunks.results[i].chunk_index)),'VECTOR_REVIEW');
        if (data.vectors.length) check(env.KNOWLEDGE_VECTORIZE?.deleteByIds && env.KNOWLEDGE_VECTORIZE?.getByIds,'VECTOR_REVIEW');
      }
    } else if (domain==='media') {
      const media=await q("SELECT r2_key FROM task50_media WHERE user_id=? AND id=? AND byte_size=? AND status!='deleted'",
        subject,id,bytes).first();
      const user=subject.replace(/[^A-Za-z0-9_-]/g,'_').slice(0,80);
      check(/^[A-Za-z0-9_-]{8,96}$/.test(id) && media?.r2_key===`public-profiles/v1/${scope}/${user}/${id}`,'MEDIA_REVIEW');
      keys.push(media.r2_key);
    } else if (domain==='chat') {
      const file=await q(`SELECT room_id,message_id FROM task38_files WHERE owner_ref=? AND object_id=?
        AND size_bytes=? AND state='published' AND upload_id=''`,subject,id,bytes).first();
      check(file && /^r38_[a-f0-9]{32}$/.test(file.room_id) && /^[a-f0-9]{32}$/.test(id),'ROOM_REVIEW');
      keys.push(`room-files/v1/${scope}/${file.room_id}/${id}`);
      data.room=file.room_id;
      data.message=file.message_id;
    } else throw new Error('UNKNOWN_DOMAIN');

    const objects=[];
    for (const key of keys) {
      const head=await bucket.head(key);
      check(head?.version && head.size>0,'OBJECT_MISSING');
      objects.push({key,version:head.version,size:head.size});
    }
    check(objects.reduce((n,obj)=>n+obj.size,0)===bytes,'INVENTORY_DRIFT');
    return { ...data,objects };
  }

  // Business services can retire records and links. Physical removal always
  // goes through the versioned manifest, including on a resumed operation.
  async function removeVersion(job,object) {
    const head=await bucket.head(object.key);
    if (!head) return;
    check(object.version===head.version && object.size===head.size,'OBJECT_REPLACED');
    check(await assertFrozen(job)===true,'FREEZE_REQUIRED');
    await bucket.delete(object.key);
    check(!await bucket.head(object.key),'OBJECT_PENDING');
  }
  function knowledgeEnv(job,manifest) {
    return {...env,WYJ_STORAGE:{async delete(key) {
      for (const candidate of Array.isArray(key)?key:[key]) {
        const object=manifest.objects.find(o=>o.key===candidate);
        check(object,'OBJECT_NOT_OWNED');
        await removeVersion(job,object);
      }
    }}};
  }

  async function revoke(job,manifest) {
    const {subject,domain,item_id:id,bytes}=job;
    if (domain==='transfer') await retireTransferFile(db,subject,manifest.share,id,bytes);
    if (domain==='chat') await retireRoomFile(db,subject,id,bytes);
    if (domain==='knowledge') await deleteKnowledgeDocument({env:knowledgeEnv(job,manifest)},{id:subject},manifest.document);
    if (domain==='media') await deleteProfileMedia({WYJ_DB:db},{id:subject},id);
    check(!await live(job),'CLEANUP_UNKNOWN');
  }

  async function reconcile(job,m) {
    const {domain,item_id:id,subject}=job;
    check(await assertFrozen(job)===true,'CLEANUP_UNKNOWN');
    if (domain==='knowledge') {
      check(await resumeDeletedKnowledgeDocument(knowledgeEnv(job,m),subject,m.document,m.share,id),'KNOWLEDGE_PENDING');
    }
    check(!await live(job),'CLEANUP_UNKNOWN');
    if (domain==='chat') {
      check(!await q("SELECT 1 FROM task38_messages WHERE room_id=? AND message_id=? AND ciphertext<>''",m.room,m.message).first(),
        'ROOM_REFERENCE');
    }
    if (domain==='media') check(await q("SELECT 1 FROM task50_media WHERE id=? AND user_id=? AND status='deleted'",
      id,subject).first(),'MEDIA_REFERENCE');
    if (domain==='transfer' || domain==='knowledge') {
      check(!await q('SELECT 1 FROM task22_share_files WHERE file_id=?',id).first(),'TRANSFER_REFERENCE');
      check(!await q("SELECT 1 FROM task22_download_grants WHERE share_id=? AND state='active'",m.share).first(),'GRANT_REFERENCE');
    }
    if (domain==='knowledge') {
      check(await q(`SELECT 1 FROM task48_knowledge_documents WHERE id=?1 AND user_id=?2 AND status='deleted'
        AND NOT EXISTS(SELECT 1 FROM task48_knowledge_fts WHERE doc_id=?1)
        AND NOT EXISTS(SELECT 1 FROM task48_knowledge_chunks WHERE doc_id=?1)`,m.document,subject).first(),'KNOWLEDGE_REFERENCE');
      for(let i=0;i<m.vectors.length;i+=100) {
        const ids=m.vectors.slice(i,i+100);
        const store=env.KNOWLEDGE_VECTORIZE;
        if ((await store.getByIds(ids)).length) await store.deleteByIds(ids);
        check((await store.getByIds(ids)).length===0,'VECTOR_PENDING');
      }
    }
    for (const object of m.objects) await removeVersion(job,object);
    if (domain==='chat') await db.batch([
      q('DELETE FROM task38_file_parts WHERE object_id=?',id),
      q("UPDATE task38_files SET state='deleted',member_id='',hashes='',upload_id='' WHERE object_id=? AND state='purge'",id)
    ]);
    await purgeDerived(job,m);
    check(await verifyDerived(job,m)===true,'DERIVED_PENDING');
    await q(`UPDATE task72_cleanup_receipts SET completed_at=unixepoch()
      WHERE generation=? AND domain=? AND item_id=? AND completed_at IS NULL`,job.generation,domain,id).run();
  }

  async function deleteOwned(job,authorize) {
    check(await assertFrozen(job)===true,'FREEZE_REQUIRED');
    if (remote.has(job.domain)) {
      check(typeof dsRemove==='function' && typeof dsReceipt==='function','DS_REVIEW');
      return dsRemove(job,async (target,stage)=> target.subject===job.subject && target.item_id===job.item_id
        && target.generation===job.generation && target.bytes===job.bytes && target.domain===job.domain
        && await assertFrozen(job)===true && (stage==='resume' || await authorize()));
    }
    check(typeof purgeDerived==='function' && typeof verifyDerived==='function','DERIVED_REVIEW');
    const existing=await row(job);
    const manifest=await capture(job);
    if (existing) check(existing.manifest===JSON.stringify(manifest),'OBJECT_REPLACED');
    else await q(`INSERT INTO task72_cleanup_receipts(generation,domain,item_id,subject,bytes,manifest)
      VALUES(?,?,?,?,?,?)`,job.generation,job.domain,job.item_id,job.subject,job.bytes,JSON.stringify(manifest)).run();
    check(await assertFrozen(job)===true && await authorize(),'STALE_CLEANUP');
    await revoke(job,manifest);
    await reconcile(job,manifest);
  }

  async function verifyReceipt(job) {
    check(await assertFrozen(job)===true,'FREEZE_REQUIRED');
    if (remote.has(job.domain)) return dsReceipt(job);
    const existing=await row(job);
    if (!existing) return 'cancelled';
    if (await live(job)) {
      if (job.domain!=='knowledge') return 'cancelled';
      const m=JSON.parse(existing.manifest);
      if (!await q("SELECT 1 FROM task48_knowledge_documents WHERE id=? AND user_id=? AND status='deleted'",m.document,job.subject).first()) return 'cancelled';
    }
    if (!existing.completed_at) await reconcile(job,JSON.parse(existing.manifest));
    return 'complete';
  }
  return {deleteOwned,verifyReceipt};
}
