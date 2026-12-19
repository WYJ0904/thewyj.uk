// Read-only against restored SQLite snapshots. Generated files contain private identifiers.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const key = (...parts) => createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0,32);
const quote = value => {
  if (Number.isSafeInteger(value)) return String(value);
  assert.ok(typeof value === "string" && !/[\x00-\x1f]/u.test(value), "Invalid migration value");
  return "'" + value.replaceAll("'", "''") + "'";
};

export function reconcile(aeris, ds, issuer, verify = false) {
  assert.equal(new URL(issuer).origin,issuer);
  const output = { aeris: [], ds: [] };
  const people = new Map();
  const account = user => {
    if (!people.has(user)) {
      const mapping = ds.prepare("SELECT subject FROM aeris_identities WHERE issuer=? AND user_id=?").all(issuer,user);
      assert.equal(mapping.length,1,"Missing or ambiguous identity");
      const { subject } = mapping[0];
      assert.ok(aeris.prepare("SELECT 1 FROM task12_users WHERE id=? AND deleted=0").get(subject),"Missing Aeris owner");
      people.set(user,subject);
    }
    return people.get(user);
  };
  const insert = (db,table,values) => {
    const [pk] = Object.keys(values);
    const source = db === "aeris" ? aeris : ds;
    const existing = source.prepare(`SELECT * FROM ${table} WHERE ${pk}=?`).get(values[pk]);
    if (existing) {
      for (const [column,value] of Object.entries(values)) {
        assert.ok(existing[column] === value,`Mismatch in ${table}.${column}`);
      }
      return;
    }
    assert.ok(!verify,`Missing row in ${table}`);
    output[db].push(`INSERT INTO ${table}(${Object.keys(values)}) VALUES(${Object.values(values).map(quote)}) ON CONFLICT(${pk}) DO NOTHING;`);
  };
  for (const db of [aeris,ds]) {
    assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
    assert.ok(!db.prepare("PRAGMA foreign_key_check").get(),"Broken foreign key");
  }
  assert.equal(aeris.prepare("SELECT enabled FROM task71_control WHERE id=1").get().enabled,0);
  const control = ds.prepare("SELECT enabled,issuer FROM ds_storage_control WHERE id=1").get();
  assert.equal(control.enabled,0);
  if (!control.issuer && !verify) output.ds.push(`UPDATE ds_storage_control SET issuer=${quote(issuer)} WHERE id=1 AND issuer='';`);
  else assert.equal(control.issuer,issuer);
  assert.ok(!ds.prepare("SELECT 1 FROM ds_account_merge_locks LIMIT 1").get(),"Drain merges");
  assert.ok(!ds.prepare("SELECT 1 FROM ds_history_originals WHERE state IN ('reserved','staged') LIMIT 1").get(),"Drain history imports");
  assert.ok(!ds.prepare("SELECT 1 FROM ds_library_files WHERE state='uploading' LIMIT 1").get(),"Drain library uploads");
  assert.ok(!aeris.prepare("SELECT 1 FROM task71_inventory WHERE reserved=1 LIMIT 1").get(),"Drain Aeris uploads");
  assert.ok(!aeris.prepare(`SELECT 1 FROM task48_knowledge_documents d WHERE d.deleted_at IS NULL AND NOT EXISTS(
    SELECT 1 FROM task71_inventory i WHERE i.domain='knowledge' AND i.item_id=d.file_id
      AND i.subject=d.user_id AND i.bytes=d.size_bytes)`).get(),"Missing knowledge source");
  assert.ok(!ds.prepare(`SELECT 1 FROM ds_library_files f WHERE state='ready' AND
    (SELECT COUNT(*) FROM ds_library_chunks c WHERE c.file_id=f.id AND stored=1) != (f.bytes+8388607)/8388608`).get(),
    "Incomplete library chunks");
  let count = 0, bytes = 0;
  const totals = new Map();
  for (const row of ds.prepare(`
    SELECT 'library' AS domain,user_id,id,bytes FROM ds_library_files WHERE state='ready'
    UNION ALL SELECT 'original',user_id,id,bytes FROM ds_history_originals WHERE state='ready'
    UNION ALL SELECT 'legacy',user_id,id,bytes FROM ds_history_original_legacy_sizes`).iterate()) {
    const subject = account(row.user_id);
    assert.ok(Number.isSafeInteger(row.bytes) && row.bytes>=0);
    const data = { operation_id:key("storage.v1",issuer,subject,row.domain,row.id),subject,domain:row.domain,bytes:row.bytes,state:"stored" };
    insert("ds","ds_storage_operations",{ ...data,user_id:row.user_id,item_id:row.id,synced:1 });
    insert("aeris","task71_remote",{ ...data,updated_at:0 });
    count++;
    bytes += row.bytes;
    totals.set(subject,(totals.get(subject) ?? 0)+row.bytes);
  }
  for (const row of ds.prepare("SELECT * FROM ds_library_capacity_grants").iterate()) {
    insert("aeris","task71_grants",{grant_id:"legacy-ds:"+row.id,subject:account(row.user_id),bytes:row.bytes,
      starts_at:row.starts_at*1000,expires_at:row.expires_at*1000});
  }
  for (const row of ds.prepare("SELECT user_id FROM ds_access_roles WHERE role IN ('admin','super_admin')").iterate()) {
    const data = {subject:account(row.user_id),revision:1,active:1};
    insert("ds","ds_storage_staff",{...data,synced:1});
    insert("aeris","task71_ds_staff",data);
  }
  if (verify) {
    assert.equal(ds.prepare("SELECT count(*) n FROM ds_storage_operations").get().n,count);
    assert.equal(aeris.prepare("SELECT count(*) n FROM task71_remote").get().n,count);
    for (const [subject,total] of totals) {
      assert.equal(aeris.prepare(`SELECT sum(bytes) n FROM task71_inventory WHERE subject=?
        AND domain IN ('library','original','legacy') AND reserved=0`).get(subject).n,total);
    }
    assert.equal(aeris.prepare("SELECT count(*) n FROM task71_grants WHERE grant_id LIKE 'legacy-ds:%'").get().n,
      ds.prepare("SELECT count(*) n FROM ds_library_capacity_grants").get().n);
    assert.equal(aeris.prepare("SELECT count(*) n FROM task71_ds_staff").get().n,
      ds.prepare("SELECT count(*) n FROM ds_access_roles WHERE role IN ('admin','super_admin')").get().n);
  }
  const local = aeris.prepare("SELECT count(*) n,coalesce(sum(bytes),0) bytes FROM task71_local_inventory").get();
  return { output, report:{ dsFiles:count, dsBytes:bytes, dsAccounts:totals.size, aerisFiles:local.n, aerisBytes:local.bytes, verified:verify } };
}

if (import.meta.main) {
  const [, , a,d,issuer,target] = process.argv;
  assert.ok(target, "Expected aeris.sqlite ds.sqlite issuer <new-private-directory|--verify>");
  const {output,report} = reconcile(new DatabaseSync(a,{readOnly:true}),new DatabaseSync(d,{readOnly:true}),issuer,target==="--verify");
  if (target!=="--verify") {
    mkdirSync(target,{mode:0o700});
    for (const [name,rows] of Object.entries(output)) writeFileSync(join(target,name+".sql"),rows.join("\n")+"\n",{flag:"wx",mode:0o600});
  }
  console.log(JSON.stringify(report));
}
