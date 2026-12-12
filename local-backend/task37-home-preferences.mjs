import assert from "node:assert/strict";
import { onRequest } from "../functions/api/[[path]].js";
import { defaultWorkspaceBento, setWorkspaceModuleHidden } from "../js/core/home-widget-layout.js";

export async function verifyHomePreferences({ db, env, tokenA, tokenB, userA, userB }) {
  const base = "http://127.0.0.1:8788";
  const call = async (token, body, origin = base) => {
    const headers = new Headers({ Origin: origin, "Content-Type": "application/json" });
    if (token) headers.set("X-Session-Token", token);
    const request = new Request(base + "/api/account/home-preferences", {
      method: body ? "POST" : "GET", headers, body: JSON.stringify(body),
    });
    const response = await onRequest({ request, env, data: { requestId: crypto.randomUUID() }, waitUntil() {} });
    return { status: response.status, data: await response.json(), headers: response.headers };
  };
  const preferences = {
    contentModes: { learning: "streak", finance: "income", tools: "favorites" },
    workspace: setWorkspaceModuleHidden(defaultWorkspaceBento(), "tools", true),
    quickShortcuts: ["messages", "search", "language"], privacy: true,
  };
  const create = { owner_id: userA, base_revision: 0, preferences };
  assert.equal((await call("")).status, 401);
  assert.equal((await call(tokenA, create, "https://example.invalid")).status, 403);
  assert.equal((await call(tokenB, create)).data.code, "account_changed");
  for (const bad of [
    { recentCommands: ["local-only"] }, { privacy: "true" }, { quickShortcuts: ["/admin"] },
    { workspace: { ...preferences.workspace, hidden: ["unknown"] } },
    { workspace: { ...preferences.workspace, extra: "private" } }, { layouts: {} },
    { contentModes: { ...preferences.contentModes, tools: "arbitrary" } },
  ]) {
    assert.equal((await call(tokenA, { ...create, preferences: { ...preferences, ...bad } })).status, 400);
  }
  assert.equal((await call(tokenA, { ...create, base_revision: -1 })).status, 400);
  assert.equal((await call(tokenA)).data.revision, 0);
  assert.equal((await call(tokenA, create)).data.revision, 1);
  assert.equal((await call(tokenA, create)).data.revision, 1, "retry after a lost response must not advance the version");
  const first = await call(tokenA);
  assert.match(first.headers.get("Cache-Control"), /no-store/);
  assert.deepEqual(first.data.preferences, preferences);
  assert.equal(first.data.owner_id, userA);
  assert.equal((await call(tokenB)).data.preferences, null);
  assert.equal((await call(tokenB, { ...create, owner_id: userB })).data.revision, 1, "no membership gate");
  const writes = [{ privacy: false }, { quickShortcuts: ["account"] }].map(patch => ({
    owner_id: userA, base_revision: 1, preferences: { ...preferences, ...patch },
  }));
  const race = await Promise.all(writes.map(payload => call(tokenA, payload)));
  assert.deepEqual(race.map(r => r.status).sort(), [200, 409]);
  assert.equal(race.find(r => r.status === 409).data.code, "home_preferences_conflict");
  const winner = await call(tokenA);
  assert.equal(winner.data.revision, 2);
  assert.deepEqual(winner.data.preferences, writes[race.findIndex(r => r.status === 200)].preferences);
  assert.deepEqual((await call(tokenB)).data.preferences, preferences);

  // Both self-service closure and administrative deletion soft-delete users.
  const disposable = "t37-pref-erasure";
  await db.prepare(`INSERT INTO task12_users(id,username,username_normalized,registered_at,created_at,updated_at,source_updated_at)
    VALUES(?1,?1,?1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`).bind(disposable).run();
  await db.prepare("INSERT INTO task37_home_preferences(user_id,revision,preferences_json) VALUES(?1,1,?2)")
    .bind(disposable, JSON.stringify(preferences)).run();
  await db.prepare("UPDATE task12_users SET deleted=1 WHERE id=?1").bind(disposable).run();
  assert.equal(await db.prepare("SELECT revision FROM task37_home_preferences WHERE user_id=?1").bind(disposable).first(), null);
  console.log("Task37 home preferences D1: authentication, isolation, schema, compare-and-set, replay, erasure PASS");
}
