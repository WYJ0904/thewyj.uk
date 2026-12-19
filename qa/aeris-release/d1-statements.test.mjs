import assert from "node:assert/strict";
import { test } from "node:test";
import { firstRow, allRows, runSql, guardedStatements } from "../../functions/_lib/d1-statements.mjs";

function fixture(method, result, failureAt) {
  const calls = [];
  const error = new Error("fixture D1 failure");
  const execute = (mode) => function (...args) {
    calls.push([mode, method, ...args]);
    return failureAt === method ? Promise.reject(error) : Promise.resolve(result);
  };
  const db = {
    prepare(sql) {
      calls.push(["prepare", sql]);
      if (failureAt === "prepare") throw error;
      return {
        [method]: execute("unbound"),
        bind(...params) {
          calls.push(["bind", ...params]);
          if (failureAt === "bind") throw error;
          return { [method]: execute("bound") };
        },
      };
    },
  };
  return { db, calls, error };
}

const row = { value: "fixture" };
const rows = [row];
const writeResult = { success: true, results: [], meta: { changes: 1 } };
for (const [helper, method, result, expected] of [
  [firstRow, "first", row, row],
  [allRows, "all", { results: rows }, rows],
  [runSql, "run", writeResult, writeResult],
]) {
  test(`${helper.name} uses unbound and bound statements without changing results`, async () => {
    const { db, calls } = fixture(method, result);
    assert.strictEqual(await helper(db, "SELECT 1"), expected);
    assert.strictEqual(await helper(db, "SELECT 2", []), expected);
    assert.strictEqual(await helper(db, "SELECT ?1, ?2, ?3", [0, null, ""]), expected);
    assert.deepEqual(calls, [
      ["prepare", "SELECT 1"], ["unbound", method],
      ["prepare", "SELECT 2"], ["unbound", method],
      ["prepare", "SELECT ?1, ?2, ?3"], ["bind", 0, null, ""], ["bound", method],
    ]);
  });

  test(`${helper.name} propagates prepare, bind, and execution errors`, async () => {
    for (const phase of ["prepare", "bind", method]) {
      const { db, error } = fixture(method, result, phase);
      await assert.rejects(helper(db, "SELECT ?1", [1]), (caught) => caught === error);
    }
  });
}

test("row helpers retain their original fallbacks", async () => {
  for (const value of [null, undefined, false, 0, ""]) {
    assert.strictEqual(await firstRow(fixture("first", value).db, "SELECT 1"), null);
  }
  for (const value of [null, undefined, {}, { results: null }, { results: "not an array" }]) {
    assert.deepEqual(await allRows(fixture("all", value).db, "SELECT 1"), []);
  }
});

test("guarded services validate each binding and preserve empty binds and raw D1 results", async () => {
  const unavailable = new Error("synthetic binding failure");
  let validations = 0;
  const helpers = guardedStatements(db => {
    validations++;
    if (!db) throw unavailable;
    return db;
  });
  for (const [method, value, expected] of [
    ["first", undefined, undefined],
    ["first", row, row],
    ["all", { results: rows }, rows],
    ["run", writeResult, writeResult],
  ]) {
    const { db, calls } = fixture(method, value);
    const invoke = helpers[method];
    await assert.rejects(invoke(null, "SELECT 1"), error => error === unavailable);
    assert.strictEqual(await invoke(db, "SELECT 1"), expected);
    assert.strictEqual(await invoke(db, "SELECT ?1, ?2", [0, null]), expected);
    assert.deepEqual(calls, [
      ["prepare", "SELECT 1"], ["bind"], ["bound", method],
      ["prepare", "SELECT ?1, ?2"], ["bind", 0, null], ["bound", method],
    ]);
    for (const phase of ["prepare", "bind", method]) {
      const failure = fixture(method, value, phase);
      await assert.rejects(invoke(failure.db, "SELECT ?1", ["x"]), error => error === failure.error);
      assert.equal(failure.calls.filter(([step]) => step === "prepare").length, 1);
    }
  }
  assert.equal(validations, 24);
  assert.deepEqual(await helpers.all(fixture("all", {}).db, "SELECT 1"), []);
});
