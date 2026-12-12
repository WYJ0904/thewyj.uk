import { Task11Error } from "./task11-model.mjs";
import { auditStatement } from "./task18-service.mjs";

// Only the release operator records a verified Pages build or Stable download.
const releasePrefix = "task43.release.";
export async function requireRelease(db, key, required) {
  if (key === "" && !required) return;
  if (typeof key !== "string" || !key || key.length > 40 ||
      !await db.prepare("SELECT 1 FROM task11_metadata WHERE key=?").bind(releasePrefix + key).first()) {
    throw new Task11Error("请选择已核实的正式版本", 400, "release_invalid");
  }
}

const fields = "id,title,description,module,state,eta,release_key,updated_at";
export async function roadmap(db, admin = false) {
  const { results: items } = await db.prepare(admin
    ? "SELECT * FROM task43_roadmap ORDER BY updated_at DESC"
    : `SELECT ${fields} FROM task43_roadmap WHERE published=1 ORDER BY updated_at DESC`).all();
  if (admin) {
    const { results: history } = await db.prepare("SELECT target_id,action,created_at FROM task18_admin_action_audit WHERE target_type='roadmap' AND success=1 ORDER BY created_at DESC LIMIT 100").all();
    const { results } = await db.prepare("SELECT key FROM task11_metadata WHERE key GLOB ? ORDER BY updated_at DESC, key DESC")
      .bind(releasePrefix + "*").all();
    return { items, history, releases:results.map(row => row.key.slice(releasePrefix.length)) };
  }
  return { items };
}

export async function saveRoadmap(db, actor, input) {
  const invalid = () => { throw new Task11Error("请检查路线图内容、状态和公开确认", 400, "roadmap_invalid"); };
  const { action, id, revision } = input || {};
  if (id !== undefined && (typeof id !== "string" || id.length > 64)) invalid();
  if (!["draft","publish","withdraw"].includes(action) || (!id && action !== "draft")) invalid();
  const previous = id ? await db.prepare("SELECT * FROM task43_roadmap WHERE id=?").bind(id).first() : null;
  if (id && (!previous || revision !== previous.revision)) throw new Task11Error("条目已更新，请刷新后再试", 409, "roadmap_changed");
  if (action === "publish" && input.confirm !== true) invalid();
  if (action === "draft" && previous?.published) invalid();
  const source = action === "withdraw" ? previous : input;
  const values = {};
  for (const [key, limit] of Object.entries({title:100, description:600, module:40, state:16, eta:40, release_key:40, internal:2000})) {
    const value = source[key] ?? "";
    if (typeof value !== "string" || value.length > limit) invalid();
    values[key] = value.trim();
  }
  if (!values.title || !values.description || !values.module || !["planned","active","testing","live","paused"].includes(values.state)) invalid();
  await requireRelease(db, values.release_key, values.state === "live");
  if (values.state !== "live" && values.release_key) invalid();
  const targetId = id || crypto.randomUUID();
  const published = Number(action === "publish");
  const args = [...Object.values(values), published, new Date().toISOString(), targetId];
  const write = id
    ? db.prepare("UPDATE task43_roadmap SET title=?,description=?,module=?,state=?,eta=?,release_key=?,internal=?,published=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=?").bind(...args, revision)
    : db.prepare("INSERT INTO task43_roadmap(title,description,module,state,eta,release_key,internal,published,updated_at,id) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(...args);
  const audit = auditStatement(db, actor, {
    targetType:"roadmap", targetId, action:"roadmap_" + action,
    before:{ revision:previous?.revision || 0 }, after:{ state:values.state, published, release:values.release_key },
  });
  const [result] = await db.batch([write, audit]);
  if (!result.meta.changes) throw new Task11Error("请刷新后再试",409,"roadmap_changed");
  return { id:targetId };
}
