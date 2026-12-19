// Restore into fresh local memory only. Never execute archive DDL or restore a remote binding.
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { tokenizeForFts } from "../../functions/_lib/task48-parser.mjs";

export function requireProof(condition, code) {
  if (!condition) throw new Error(code);
}
const check = requireProof;
const digest = (input) => createHash("sha256").update(input).digest("hex");
const ident = (name) => '"' + name.replaceAll('"', '""') + '"';
const trusted = new WeakMap();

export function newFixture(site, directory, through) {
  check(["aeris", "ds"].includes(site) && Number.isSafeInteger(through), "BASELINE");
  const scripts = readdirSync(directory)
    .filter((n) => /^\d{4}_.+\.sql$/.test(n) && Number(n.slice(0, 4)) <= through)
    .sort();
  check(Number(scripts.at(-1)?.slice(0, 4)) === through, "MISSING_MIGRATION");
  const db = new DatabaseSync(":memory:", { allowExtension: false });
  try {
    db.exec("PRAGMA foreign_keys=OFF; PRAGMA temp_store=MEMORY;");
    const files = scripts.map((name) => {
      const bytes = readFileSync(join(directory, name));
      db.exec(bytes.toString("utf8"));
      return [name, digest(bytes)];
    });
    db.exec("PRAGMA foreign_keys=ON; PRAGMA ignore_check_constraints=OFF;");
    const virtual = db
      .prepare("SELECT name FROM pragma_table_list WHERE schema='main' AND type='virtual' ORDER BY name")
      .all();
    const supported =
      site === "aeris" ? ["task48_knowledge_fts"] : ["ds_history_index_fts", "ds_history_index_short_fts"];
    check(JSON.stringify(virtual.map((x) => x.name)) === JSON.stringify(supported), "UNKNOWN_VIRTUAL_INDEX");
    const triggers = db
      .prepare("SELECT name,sql FROM sqlite_schema WHERE type='trigger' ORDER BY rowid")
      .all();
    const tables = db
      .prepare(
        "SELECT name,wr FROM pragma_table_list WHERE schema='main' AND type='table' AND (name NOT GLOB 'sqlite_*' OR name='sqlite_sequence') ORDER BY name='sqlite_sequence', name",
      )
      .all()
      .map(({ name, wr }) => {
        const description = db.prepare("SELECT * FROM pragma_table_xinfo(?) ORDER BY cid").all(name);
        const columns = description.filter((c) => !c.hidden).map((c) => c.name);
        const primary = description
          .filter((c) => c.pk)
          .sort((x, y) => x.pk - y.pk)
          .map((c) => c.name);
        if (
          !wr &&
          !(primary.length === 1 && description.find((c) => c.pk).type.toUpperCase() === "INTEGER")
        ) {
          check(!columns.includes("_rowid_"), "ROWID_ALIAS");
          columns.unshift("_rowid_");
        }
        return { name, columns, order: wr ? primary : ["_rowid_"] };
      });
    const schema = () =>
      digest(
        JSON.stringify(
          db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_schema ORDER BY type,name").all(),
        ),
      );
    trusted.set(db, { site, through, files, tables, triggers, schema, root: schema() });
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

function context(db) {
  const meta = trusted.get(db);
  check(meta && meta.schema() === meta.root, "DRIFTED_SCHEMA");
  return meta;
}
function integrity(db) {
  check(db.prepare("PRAGMA integrity_check").get().integrity_check === "ok", "SQLITE_INTEGRITY");
  check(!db.prepare("PRAGMA foreign_key_check").get(), "FOREIGN_KEY");
}
function encode(value) {
  if (typeof value === "bigint") return { i: String(value) };
  if (value instanceof Uint8Array) return { b: Buffer.from(value).toString("base64") };
  if (typeof value === "number") check(Number.isFinite(value), "NONFINITE");
  return value;
}
function decode(value) {
  if (!value || typeof value !== "object") return value;
  if (typeof value.i === "string") return BigInt(value.i);
  check(typeof value.b === "string", "INVALID_BLOB");
  return Buffer.from(value.b, "base64");
}

export function snapshot(db) {
  const { site, through, files, tables, root } = context(db);
  integrity(db);
  const records = tables.map(({ name, columns, order }) => {
    const query = db.prepare(
      "SELECT " +
        columns.map(ident).join(",") +
        " FROM " +
        ident(name) +
        " ORDER BY " +
        order.map(ident).join(","),
    );
    query.setReadBigInts(true);
    query.setReturnArrays(true);
    return { name, rows: query.all().map((row) => row.map(encode)) };
  });
  return { site, through, files, root, records };
}

function rebuild(db, site) {
  if (site === "ds") {
    for (const name of ["ds_history_index_fts", "ds_history_index_short_fts"]) {
      db.exec("INSERT INTO " + name + "(" + name + ") VALUES('rebuild')");
      db.exec("INSERT INTO " + name + "(" + name + ",rank) VALUES('integrity-check',1)");
    }
    return;
  }
  db.exec("DELETE FROM task48_knowledge_fts");
  const insert = db.prepare(
    "INSERT INTO task48_knowledge_fts(chunk_id,doc_id,user_id,title_tokens,content_tokens) VALUES(?,?,?,?,?)",
  );
  const docs = db.prepare(
    "SELECT c.*,d.title,d.file_name FROM task48_knowledge_chunks c JOIN task48_knowledge_documents d ON c.doc_id=d.id AND c.user_id=d.user_id WHERE d.status='indexed' AND d.deleted_at IS NULL ORDER BY c.doc_id,c.chunk_index",
  );
  for (const row of docs.all()) {
    insert.run(
      row.id,
      row.doc_id,
      row.user_id,
      row.chunk_index === 0 ? tokenizeForFts(row.title + " " + row.file_name) : "",
      tokenizeForFts(row.content_text),
    );
  }
  db.exec("INSERT INTO task48_knowledge_fts(task48_knowledge_fts) VALUES('integrity-check')");
}

export function restoreNew(image, site, directory, through) {
  const db = newFixture(site, directory, through);
  try {
    const { files, tables, triggers, root } = context(db);
    check(
      image.site === site &&
        image.through === through &&
        image.root === root &&
        JSON.stringify(files) === JSON.stringify(image.files) &&
        image.records.length === tables.length,
      "MIGRATION_MISMATCH",
    );
    // Replay materialized values once, without re-firing debit, notification or quota triggers.
    // All identifiers and trigger definitions are from this build's pinned migrations.
    db.exec("PRAGMA foreign_keys=OFF; BEGIN IMMEDIATE");
    for (const trigger of triggers) db.exec("DROP TRIGGER " + ident(trigger.name));
    for (const [index, { name, columns }] of tables.entries()) {
      const record = image.records[index];
      check(record.name === name, "TABLE_MISMATCH");
      db.exec("DELETE FROM " + ident(name));
      if (!record.rows.length) continue;
      const insert = db.prepare(
        "INSERT INTO " +
          ident(name) +
          "(" +
          columns.map(ident).join(",") +
          ") VALUES(" +
          columns.map(() => "?").join(",") +
          ")",
      );
      for (const row of record.rows) insert.run(...row.map(decode));
    }
    rebuild(db, site);
    for (const trigger of triggers) db.exec(trigger.sql);
    db.exec("COMMIT; PRAGMA foreign_keys=ON");
    check(db.prepare("PRAGMA foreign_keys").get().foreign_keys === 1, "FK_DISABLED");
    check(digest(JSON.stringify(snapshot(db))) === digest(JSON.stringify(image)), "REPLAY_MISMATCH");
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
