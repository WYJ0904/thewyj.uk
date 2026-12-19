import assert from "node:assert/strict";
import { test } from "node:test";
import { fixture } from "../task38/fixture.mjs";
import { cloudMiddleware } from "../../functions/_lib/cloudflare-foundation.mjs";
import { onRequest } from "../../functions/api/[[path]].js";
import { sessionStorageKey } from "../../functions/_lib/task12-crypto.mjs";
import { handleTask13Request } from "../../functions/_lib/task13-api.mjs";

test("Pages preserves actor scope, guarded writes, replay receipts and revocation", async t => {
  const { db, env, close } = await fixture();
  t.after(close);
  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 3600000).toISOString();
  const tokens = [crypto.randomUUID(), crypto.randomUUID()];
  for (const [index, user] of ["roomhost38", "roompeer38"].entries()) {
    await db.prepare(`INSERT INTO task12_sessions
      (token_digest,user_id,session_version,created_at,last_seen_at,expires_at,client_kind)
      VALUES (?1,?2,1,?3,?3,?4,'browser')`)
      .bind(await sessionStorageKey(tokens[index]), user, now, expires).run();
  }

  const request = async (path, token, body, extra = {}) => {
    const headers = new Headers(extra);
    const id = crypto.randomUUID();
    headers.set("X-Request-ID", id);
    if (token) headers.set("X-Session-Token", token);
    if (body !== undefined) headers.set("Content-Type", "application/json");
    const tasks = [];
    const context = {
      env, data: {}, waitUntil: task => tasks.push(task),
      request: new Request("https://fixture.test" + path, { method: body === undefined ? "GET" : "POST", headers, body }),
      next: () => onRequest(context),
    };
    const result = await cloudMiddleware(context);
    await Promise.all(tasks);
    assert.equal(result.headers.get("X-Request-ID"), id);
    assert.equal(result.headers.get("X-Content-Type-Options"), "nosniff");
    assert.equal(result.headers.get("X-Frame-Options"), "DENY");
    assert.match(result.headers.get("Cache-Control"), /no-store/);
    const payload = await result.json();
    assert.equal(payload.request_id, id);
    return { status: result.status, payload };
  };
  const [a, b] = tokens;
  const deny = async (promise, status, code) => {
    const result = await promise;
    assert.equal(result.status, status, code + " got " + result.payload.code);
    assert.equal(result.payload.code, code);
    assert.equal(result.payload.ok, false);
    assert.equal(result.payload.retryable, false);
  };
  await deny(request("/api/feedback/mine"), 401, "authentication_required");
  await deny(request("/api/admin/recharge", a), 403, "forbidden");
  // Task18 requires exactly one active owner before it can authorize a role request.
  const unavailable = await request("/api/admin/roles", a);
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.payload.code, "task18_schema_not_ready");
  assert.equal(unavailable.payload.retryable, true);
  await db.prepare(`INSERT INTO task12_users
    (id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at,source_updated_at)
    VALUES ('owner56','owner56','owner56','','reset_required',0,'super_admin',?1,?1,?1,?1)`).bind(now).run();
  await deny(request("/api/admin/roles", a), 403, "owner_required");
  await deny(request("/api/recharge/request", a, "[]"), 400, "invalid_json");
  await deny(request("/api/feedback", a, "{", { Origin: "https://other.test" }), 403, "cross_origin_rejected");
  const submit = content => request("/api/feedback", a,
    JSON.stringify({ type: "other", title: "Task56 fixture", content }), { "X-Idempotency-Key": "task56-same-key" });
  const bodies = ["synthetic entry A", "synthetic entry B"];
  const results = await Promise.all(bodies.map(submit));
  const winner = results.findIndex(result => result.status === 201);
  assert.ok(winner >= 0);
  await deny(results[1 - winner], 409, "idempotency_conflict");
  const replay = await submit(bodies[winner]);
  assert.equal(replay.status, 201);
  assert.equal(replay.payload.idempotent_replay, true);
  assert.deepEqual(replay.payload.feedback, results[winner].payload.feedback);
  assert.equal((await request("/api/feedback/mine", a)).payload.feedback.length, 1);
  assert.deepEqual((await request("/api/feedback/mine", b)).payload.feedback, []);

  // A failed second statement must roll back the first, including revocation.
  const revoke = db.prepare("UPDATE task12_sessions SET revoked=1 WHERE token_digest=?").bind(await sessionStorageKey(a));
  await assert.rejects(db.batch([revoke, db.prepare("INSERT INTO task12_sessions SELECT * FROM task12_sessions")]),
    /UNIQUE constraint failed/);
  assert.equal((await request("/api/feedback/mine", a)).status, 200);
  await revoke.run();
  await deny(request("/api/feedback/mine", a), 401, "session_revoked");
  await deny(request("/api/feedback/mine", a), 401, "canonical_session_invalid");
  assert.equal((await request("/api/feedback/mine", b)).status, 200);
});

test("a D1 failure produces one retryable receipt with no implicit retry or exception data", async t => {
  const logs = [];
  t.mock.method(console, "error", line => logs.push(JSON.parse(line)));
  const marker = "private-fixture-value";
  let calls = 0;
  const db = { prepare() {
    calls++;
    throw Object.assign(new Error("database unavailable " + marker), { name: marker });
  } };
  const requestId = crypto.randomUUID();
  const result = await handleTask13Request({
    env: { WYJ_DB: db, TASK13_CLOUD_READS_ENABLED: "true" }, data: { requestId },
    request: new Request("https://fixture.test/api/membership/plans?x=" + marker),
  });
  assert.equal(calls, 1);
  assert.equal(result.status, 503);
  assert.deepEqual(await result.json(), {
    ok: false, error: "云端会员与支付服务暂时不可用，请稍后重试", code: "task13_binding_unavailable",
    retryable: true, request_id: requestId,
  });
  assert.deepEqual(logs, [{
    event: "task13_cloud_error", error_name: "Error", request_id: requestId, route: "/api/membership/plans",
  }]);
});

test("membership rate limit uses its original scope, window, status and retry header", async t => {
  const time = 1800000015;
  t.mock.method(Date, "now", () => time * 1000);
  const first = [];
  const db = {
    prepare(sql) {
      return { bind: (...values) => ({
        async first() {
          first.push(values);
          return sql.includes("task13_metadata") ? { value: "1" } : { request_count: 121 };
        },
        async run() {}, // sampled cleanup
      }) };
    },
  };
  const result = await handleTask13Request({
    env: { WYJ_DB: db, TASK13_CLOUD_READS_ENABLED: "true", D1_RATE_LIMIT_ENABLED: "true" },
    data: { requestId: "limited-fixture" },
    request: new Request("https://fixture.test/api/membership/plans"),
  });
  assert.equal(first.length, 2);
  assert.deepEqual(first[1].slice(1), ["/api/membership/plans:GET:/api/membership/plans", time - 15, time + 45, 120]);
  assert.equal(result.status, 429);
  assert.equal(result.headers.get("Retry-After"), "45");
  assert.deepEqual(await result.json(), {
    ok: false, error: "会员与支付操作过于频繁，请稍后再试", code: "task13_rate_limited",
    retryable: true, request_id: "limited-fixture",
  });
});
