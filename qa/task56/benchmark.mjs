// Optional comparison directory contains only git-archived base modules.
import { pathToFileURL } from "node:url";
import { hash } from "node:crypto";
import assert from "node:assert/strict";
import { fixture } from "../task38/fixture.mjs";
import { ensureTask13Schema } from "../../functions/_lib/task13-service.mjs";
import { handleTask13Request } from "../../functions/_lib/task13-api.mjs";

const current = { name: "current", ensureTask13Schema, handleTask13Request, query: [], response: [] };
const versions = [current];
if (process.argv[2]) {
  const base = pathToFileURL(process.argv[2] + "/functions/_lib/");
  versions.unshift({
    name: "base", query: [], response: [],
    ensureTask13Schema: (await import(new URL("task13-service.mjs", base))).ensureTask13Schema,
    handleTask13Request: (await import(new URL("task13-api.mjs", base))).handleTask13Request,
  });
}

const { env, db, close } = await fixture();
try {
  let statements = 0;
  const counted = { prepare(sql) { statements++; return db.prepare(sql); } };
  const context = {
    env: { ...env, WYJ_DB: counted, TASK13_CLOUD_READS_ENABLED: "true", D1_RATE_LIMIT_ENABLED: "false" },
    data: { requestId: "task56-benchmark" },
  };
  let reference;
  async function measure(version, i) {
    statements = 0;
    const start = performance.now();
    const ready = await version.ensureTask13Schema(counted);
    const queryMs = performance.now() - start;
    assert.equal(ready, true);
    assert.equal(statements, 1);
    statements = 0;
    context.request = new Request("https://fixture.test/api/membership/plans");
    const begin = performance.now();
    const result = await version.handleTask13Request(context);
    const body = await result.text();
    const responseMs = performance.now() - begin;
    assert.equal(result.status, 200);
    assert.equal(statements, 3);
    assert.ok(JSON.parse(body).plans.length);
    reference ??= body;
    assert.equal(body, reference);
    if (i >= 0) {
      version.query.push(queryMs);
      version.response.push(responseMs);
    }
  }
  for (let i = -10; i < 100; i++) {
    for (const version of versions) await measure(version, i);
    versions.reverse();
  }
  for (const { name, query, response } of versions) {
    for (const [metric, ms] of Object.entries({ query, response })) {
      ms.sort((a, b) => a - b);
      console.log({ name, metric, n: ms.length, p50: ms[49], p95: ms[94] });
    }
  }
  console.log({ bytes: Buffer.byteLength(reference), sha256: hash("sha256", reference) });
} finally {
  await close();
}
