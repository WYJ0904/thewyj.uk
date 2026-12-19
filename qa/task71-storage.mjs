import { initKnowledgeUpload, abortKnowledgeUpload } from "../functions/_lib/task48-knowledge-service.mjs";
import { uploadProfileMedia, deleteProfileMedia } from "../functions/_lib/task50-profile-service.mjs";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { Miniflare } from "miniflare";
import { sharedStorageText } from "../js/core/locale.js";
import { baseCapacity, reserveMedia, storageV1, sweepMedia, uploadSlots } from "../functions/_lib/task71-storage.mjs";
import { remoteAction } from "../functions/_lib/task71-api.mjs";
import { createUploadSession, abortUploadSession, transferCapabilities } from "../functions/_lib/task22-service.mjs";

test("storage.v1 counts distinct rights, caps bundles, and localizes reserved and unlimited storage", () => {
  const gb = 1e9;
  const capacity = (entitlements, plans = [], admin = false) => baseCapacity({ plans, entitlements }, admin);
  const rights = ["language_english_access","language_japanese_access","finance_access","notification_archive_access","tools_access"];
  for (const [i, size] of [1,2.5,5,7.5,7.5,7.5].entries()) assert.equal(capacity(rights.slice(0,i)), size * gb);
  assert.equal(capacity(["language_all_access", ...rights.slice(0,2)]), 5 * gb);
  assert.equal(capacity(["tools_access","tools_batch_access","temporary_share_access"]), 2.5 * gb);
  assert.equal(capacity(rights, ["all_access_monthly"]), 20 * gb);
  assert.equal(capacity(rights, ["all_access_monthly","all_access_lifetime"]), 30 * gb);
  assert.equal(capacity([], [], true), null);
  for (const [lang, label] of [["zh-CN","不限"],["en","Unlimited"],["ja","無制限"]]) {
    const summary = { usedBytes: 1, reservedBytes: 3000, capacityBytes: 2.5 * gb };
    assert.ok(sharedStorageText(summary, lang).includes("2.5 GB"));
    assert.ok(sharedStorageText({ ...summary, unlimited: true }, lang).includes(label));
  }
});

test("D1 holds across products serialize, publication does not double count and late packets cannot resurrect released bytes", async t => {
  const mf = new Miniflare({ modules:true, script:"export default {}", d1Databases:["DB"], r2Buckets:["BUCKET"], cf:false });
  t.after(() => mf.dispose());
  const db = await mf.getD1Database("DB");
  const bucket = await mf.getR2Bucket("BUCKET");
  const dir = new URL("../cloudflare/migrations/", import.meta.url);
  for (const name of (await readdir(dir)).filter(n=>n.endsWith(".sql")).sort()) {
    await db.exec((await readFile(new URL(name, dir), "utf8")).replace(/\r?\n/g, " "));
  }
  await db.exec("UPDATE task71_control SET enabled=1");
  for (const [id,role] of [["task71-alice","user"],["bob","user"],["owner","super_admin"]]) {
    await db.prepare(`INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,
      registered_at,created_at,updated_at,source_updated_at) VALUES(?1,?1,?1,'','reset_required',0,?2,'','','','')`).bind(id,role).run();
  }
  const subject = "task71-alice";
  const user = { id:subject };
  const env = { WYJ_DB:db, WYJ_TASK14_TEMPORARY_SECRET:crypto.randomUUID(), WYJ_STORAGE: bucket, WYJ_ENVIRONMENT:"preview" };
  const op = { subject, version:"storage.v1", operationId:"a".repeat(32), domain:"library", bytes:600000000 };
  const call = (action, input={}) => remoteAction(db,{ ...op, action, ...input });
  const start = (bytes, privateFile=false) => createUploadSession(db,user,env,
    { total_bytes:bytes, file_count:1, minutes:60, access_scope: privateFile ? "private" : "share" },
    privateFile ? {internalQuotaBypass:true} : null);
  const summary = () => storageV1(db, subject);
  const [ds, transfer] = await Promise.all([call("reserve"), start(op.bytes).catch(e=>{if (!e.code) throw e; return e.code;})]);
  assert.equal(Number(ds.ok)+Number(typeof transfer === "object"),1);
  if (ds.ok) assert.equal(transfer,"transfer_storage_quota_exceeded");
  else {
    assert.equal(ds.status,413);
    await abortUploadSession(db,bucket,user,{session_id:transfer.id});
  }
  assert.equal((await call("reserve")).status,200);
  assert.equal((await call("reserve")).status,200);
  assert.equal((await call("release",{subject:"bob"})).status,409);
  assert.equal((await call("commit",{bytes:1})).status,409);
  assert.equal((await summary()).reservedBytes,op.bytes);
  await assert.rejects(start(400000001,true),e=>e.code==="transfer_storage_quota_exceeded");
  const held = await start(400000000,true);
  assert.equal((await call("commit")).status,200);
  assert.equal((await call("commit")).status,200);
  assert.equal((await summary()).remainingBytes,0);
  assert.equal((await transferCapabilities(db,user)).used_bytes,1e9);
  await abortUploadSession(db,bucket,user,{session_id:held.id});
  await db.exec("INSERT INTO task71_grants VALUES('paid','task71-alice',1000,0,4102444800000)");
  assert.equal((await summary()).remainingBytes,400001000);
  await db.exec("UPDATE task71_grants SET expires_at=1");
  assert.equal((await summary()).remainingBytes,400000000);
  assert.ok((await call("release")).ok);
  assert.ok((await call("release")).ok);
  assert.equal((await call("reserve")).status,409);
  assert.equal((await summary()).usedBytes,0);
  const knowledge = await initKnowledgeUpload({ env },user,{file_name:"memo.txt",mime_type:"text/plain",size_bytes:31});
  assert.equal(knowledge.limits.max_total_bytes,1e9);
  assert.equal((await summary()).reservedBytes,31);
  assert.equal((await db.prepare("SELECT domain FROM task71_inventory WHERE subject=?").bind(subject).first()).domain,"knowledge");
  await abortKnowledgeUpload({env},user,knowledge.upload.session_id);
  assert.equal((await summary()).reservedBytes,0);

  const bytes = new Uint8Array(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j2ZkAAAAASUVORK5CYII=","base64"));
  const media = {fileName:"pixel.png",declaredMime:"image/png",bytes,purpose:"avatar"};
  const result = await uploadProfileMedia(env,user,media);
  assert.equal((await summary()).usedBytes,bytes.byteLength);
  assert.equal((await summary()).reservedBytes,0);
  await assert.rejects(deleteProfileMedia(env,{id:"bob"},result.media.id));
  assert.equal((await summary()).usedBytes,bytes.byteLength);
  await deleteProfileMedia(env,user,result.media.id);
  assert.equal((await summary()).usedBytes,0);
  await assert.rejects(uploadProfileMedia({...env,WYJ_STORAGE:{put:async()=>{throw Error("put failed");}}},user,media),/put failed/);
  assert.equal((await summary()).reservedBytes,0);
  await sweepMedia(db,bucket);
  const pending = await Promise.all(Array.from({length:uploadSlots+1},(_,i)=>reserveMedia(db,subject,"m"+i,"k"+i,1,1e9)));
  assert.equal(pending.filter(Boolean).length,uploadSlots);
  await db.exec("UPDATE task71_media_pending SET expires_at=0");
  await sweepMedia(db,bucket);
  assert.equal((await summary()).reservedBytes,0);
  assert.equal((await storageV1(db,"owner")).capacityBytes,null);
  assert.equal((await storageV1(db,"bob")).usedBytes,0);
  await db.prepare(`INSERT INTO task13_user_memberships(id,user_id,plan_code,starts_at,expires_at,is_lifetime,status,
    source,source_ref,created_by,metadata_json,created_at,updated_at)
    VALUES('task71-future',?,'all_access_monthly','2090-01-01T00:00:00Z','2090-01-31T00:00:00Z',0,
    'active','admin','task71-grant','','{}','','')`).bind(subject).run();
  assert.equal((await summary()).capacityBytes,1e9);
  await db.exec("UPDATE task13_user_memberships SET starts_at='2020-01-01T00:00:00Z'");
  assert.equal((await summary()).capacityBytes,20e9);
});
