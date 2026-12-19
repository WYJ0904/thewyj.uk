// Re-run against both checkouts. Only request unsupported methods, without any bindings.
import { hash } from "node:crypto";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const receipts = [];
const routes = [];
for (const n of [11,12,13,14,15,16,18,20,21,31,32,47]) {
  const file = new URL(`../../functions/_lib/task${n}${n === 47 ? "-portal" : ""}-api.mjs`, import.meta.url);
  const mod = await import(file);
  const handle = mod[n === 47 ? "handleTask47PortalRequest" : `handleTask${n}Request`];
  const table = (await readFile(file, "utf8")).replaceAll("\r", "").match(/const ROUTES = new Map\(\[[\s\S]*?^\]\);/m)[0];
  routes.push(table);
  const methods = new Map();
  const keys = mod.__testing?.ROUTES?.keys() ?? Array.from(table.matchAll(/["']([A-Z]+ \/api\/[^"']+)["']/g), match => match[1]);
  for (const key of keys) {
    const [method, path] = key.split(" ");
    if (!methods.has(path)) methods.set(path, []);
    methods.get(path).push(method);
  }
  assert.ok(methods.size > 0, `empty Task${n} route set`);
  for (const [path, allowed] of methods) {
    const request = new Request("https://fixture.test" + path, { method: "PATCH" });
    const result = await handle({ request, data: { requestId: "task56-contract" }, env: {} });
    assert.equal(result.status, 405, path);
    assert.equal(result.headers.get("Allow"), allowed.join(", "), path);
    receipts.push([n, path, result.status, [...result.headers], await result.text()]);
  }
}
console.log({ paths: receipts.length, tables: hash("sha256", JSON.stringify(routes)), receipts: hash("sha256", JSON.stringify(receipts)) });
