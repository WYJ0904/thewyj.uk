import assert from "node:assert/strict";
import { test } from "node:test";
import { cloudMiddleware } from "../../functions/_lib/cloudflare-foundation.mjs";
import { response, localizedError } from "../../functions/_lib/server-http.mjs";
import { logServerError } from "../../functions/_lib/server-log.mjs";
import { Task12Error } from "../../functions/_lib/task12-model.mjs";
import { routeAccount } from "../../functions/_lib/task12-auth.mjs";
import shares from "../../cloudflare/task14-cleanup-worker.mjs";
import transfers from "../../cloudflare/task22-cleanup-worker.mjs";
import retention from "../../cloudflare/task30-retention-worker.mjs";

const post = (body, headers) => new Request("https://fixture.test/api/example", { method: "POST", body, headers });
const context = { data: { requestId: "contract-id" } };

for (const n of [11, 12, 13, 15, 16, 18, 20, 21]) {
  test(`Task${n} preserves body, byte limits and domain errors`, async () => {
    const { __testing: { readJson } } = await import(`../../functions/_lib/task${n}-api.mjs`);
    const name = "Task" + (n === 20 ? 12 : n) + "Error";
    const tooLarge = { name, status: 413, code: "request_too_large", message: "请求内容过大" + (n === 11 ? "。" : "") };
    const invalid = { name, status: 400, code: "invalid_json", message: "请求 JSON 格式无效" + (n === 11 ? "。" : "") };
    const declared = post("{}", { "Content-Length": "20" });
    await assert.rejects(readJson(declared, 10), tooLarge);
    assert.equal(declared.bodyUsed, false);
    const body = '{"a":"中"}';
    assert.equal(Buffer.byteLength(body), 11);
    await assert.rejects(readJson(post(body, { "Content-Length": "2" }), 10), tooLarge);
    assert.deepEqual(await readJson(post(body), 11), { a: "中" });
    assert.deepEqual(await readJson(post(""), 10), {});
    await assert.rejects(readJson(post(" "), 10), invalid);
    const ignored = post("invalid");
    if ([12, 13, 18].includes(n)) {
      assert.deepEqual(await readJson(ignored, 0), {});
      assert.equal(ignored.bodyUsed, false);
    } else {
      await assert.rejects(readJson(ignored, 0), tooLarge);
    }
    for (const json of ["null", "[]", "1"]) {
      if ([13, 16, 18, 21].includes(n)) await assert.rejects(readJson(post(json), 16), invalid);
      else assert.deepEqual(await readJson(post(json), 16), JSON.parse(json));
    }
    if (n === 21) {
      const deep = '{"a":'.repeat(32) + "{}" + "}".repeat(32);
      await assert.rejects(readJson(post(deep), 1024), { name, code: "json_depth_exceeded", status: 400 });
    }
  });
}

test("custom headers, repeated cookies, request IDs and translation parameters survive serialization", async () => {
  const result = response({ ok: true, request_id: "business-id" }, 201, context, {
    "Set-Cookie": ["a=; Max-Age=0", "b=; Max-Age=0"], "Cache-Control": "private, no-store",
  });
  assert.equal(result.status, 201);
  assert.equal(result.headers.get("Cache-Control"), "private, no-store");
  assert.deepEqual(result.headers.getSetCookie(), ["a=; Max-Age=0", "b=; Max-Age=0"]);
  assert.equal((await result.json()).request_id, "business-id");
  const err = new Task12Error("fixture", 400, "secret_too_short", false, { min: 8 });
  assert.deepEqual(await localizedError(err, context).json(), {
    ok: false, error: "fixture", code: "secret_too_short", retryable: false,
    request_id: "contract-id", message_params: { min: 8 },
  });
});

test("admin access never implies ownership and a failed session wins over role flags", async () => {
  const account = { is_admin: true, is_super_admin: false };
  const admin = { authenticated: true, account };
  assert.strictEqual(routeAccount(admin, "admin", context), account);
  const denied = routeAccount(admin, "owner", context);
  assert.equal(denied.status, 403);
  assert.equal((await denied.json()).code, "owner_required");
  const failed = routeAccount({ account, authenticated: false, status: 428, code: "policy_consent_required" }, "admin", context);
  assert.equal(failed.status, 428);
  assert.equal((await failed.json()).code, "policy_consent_required");
});

test("unexpected exceptions cannot log body, raw name, user path, query or arbitrary client ID", async t => {
  const marker = "private-fixture-value";
  const logs = [];
  t.mock.method(console, "error", line => logs.push(JSON.parse(line)));
  const failure = Object.assign(new Error(marker), { name: marker, details: { nested: marker } });
  const request = new Request("https://fixture.test/api/" + marker + "?q=" + marker,
    { headers: { "X-Request-ID": marker, Authorization: "Bearer " + marker } });
  const result = await cloudMiddleware({ data: {}, env: {}, request, next() { throw failure; } });
  assert.equal(result.status, 500);
  assert.equal(result.headers.get("X-Request-ID"), marker);
  assert.deepEqual(await result.json(), {
    ok: false, error: "服务暂时不可用，请稍后重试。", code: "internal_error", retryable: true, request_id: marker,
  });
  logServerError("fixture_failure", failure, { environment: marker, kind: marker, extra: marker });
  assert.deepEqual(logs, [
    { event: "pages_function_error", error_name: "Error", route: "/api/" },
    { event: "fixture_failure", error_name: "Error", environment: "unknown" },
  ]);
});

test("maintenance Workers preserve health-only access and no-store responses", async () => {
  for (const [worker, service] of [[shares, "wyj-task14-cleanup"], [transfers, "wyj-task22-cleanup"],
    [retention, "thewyj-task30-retention"]]) {
    const env = { WYJ_ENVIRONMENT: "development" };
    const result = await worker.fetch(new Request("https://fixture.test/health"), env);
    assert.equal(result.status, 200);
    assert.equal(result.headers.get("Cache-Control"), "no-store");
    assert.equal(result.headers.get("X-Content-Type-Options"), "nosniff");
    assert.deepEqual(await result.json(), { ok: true, service, environment: "development",
      ...(worker === retention ? { schema_ready: false } : {}) });
    for (const [method, path] of [["POST", "/health"], ["GET", "/"], ["HEAD", "/health"]]) {
      const denied = await worker.fetch(new Request("https://fixture.test" + path, { method }), env);
      assert.equal(denied.status, 404);
      assert.equal(await denied.text(), "Not found");
    }
  }
});
