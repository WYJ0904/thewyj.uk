import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { reconcile } from "../scripts/task71-reconcile.mjs";

function restore(dir) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=OFF");
  for (const name of readdirSync(dir).filter(n=>n.endsWith(".sql")).sort()) db.exec(readFileSync(join(dir,name),"utf8"));
  db.exec("PRAGMA foreign_keys=ON");
  return db;
}

test("offline cutover preserves a populated library, existing grants and staff; rejects drift and ambiguous mappings", () => {
  const aeris = restore("cloudflare/migrations");
  const ds = restore(join(process.env.TASK71_DS,"migrations"));
  const issuer = "https://example.invalid";
  aeris.exec(`INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,
    registered_at,created_at,updated_at,source_updated_at) VALUES('aeris-alice','alice','alice','','reset_required',0,'user','','','','')`);
  ds.exec(`INSERT INTO users(id,status,created_at) VALUES('ds-alice','active',1);
    INSERT INTO aeris_identities VALUES('${issuer}','aeris-alice','ds-alice');
    INSERT INTO ds_access_roles(user_id,role) VALUES('ds-alice','admin');
    INSERT INTO ds_library_capacity_grants VALUES('old','ds-alice',1000,1,1000);
    INSERT INTO ds_library_files VALUES('00000000-0000-0000-0000-000000000000','ds-alice','old.pdf',4,'ready',1,1,1);
    INSERT INTO ds_library_chunks VALUES('00000000-0000-0000-0000-000000000000',0,'${"a".repeat(43)}','private-key',1);`);
  const files = () => ds.prepare("SELECT * FROM ds_library_files JOIN ds_library_chunks ON id=file_id").all();
  const before = files();
  const { output } = reconcile(aeris,ds,issuer);
  for (let n=0;n<2;n++) {
    aeris.exec(output.aeris.join("\n"));
    ds.exec(output.ds.join("\n"));
    const { report } = reconcile(aeris,ds,issuer,true);
    assert.equal(report.dsFiles,1);
    assert.equal(report.dsBytes,4);
    assert.deepEqual(files(),before);
  }
  aeris.exec("UPDATE task71_remote SET bytes=5");
  assert.throws(()=>reconcile(aeris,ds,issuer,true),/Mismatch/);
  ds.exec(`INSERT INTO aeris_identities VALUES('${issuer}','another','ds-alice')`);
  assert.throws(()=>reconcile(aeris,ds,issuer,true),/ambiguous/);
});
