import assert from "node:assert/strict";
import { test } from "node:test";
import { activityOrder, knowledgeActivity, outboxActivity } from "../../js/core/status-capsule.js";

test("active errors outrank current work, queued items, then recent receipts", () => {
  const tasks = new Map([
    ["study", {state:"success"}],
    ["knowledge", {state:"pending"}],
    ["offline", {state:"error"}],
    ["transfer", {state:"uploading", percent:99}],
  ]);
  assert.deepEqual(activityOrder(tasks), ["offline","transfer","knowledge","study"]);
  tasks.set("transfer", {state:"shareError"});
  assert.deepEqual(activityOrder(tasks), ["transfer","offline","knowledge","study"]);
  tasks.set("transfer", {state:"ready"});
  tasks.set("offline", {state:"syncing"});
  assert.equal(activityOrder(tasks)[0], "offline");
  assert.deepEqual(activityOrder(new Map()), []);
});

test("only indexed documents count as done, with no title or file in the summary", () => {
  const project = (...states) => knowledgeActivity(states.map(status => ({
    status, name:"private.txt", file:{}, progressPercent:100, errorMessage:"private message",
  })));
  assert.equal(project(), null);
  assert.equal(project("queued").state, "pending");
  assert.equal(project("uploading","parsing").state, "indexing");
  assert.deepEqual(project("failed","indexed","cancelled","parsing"), {
    state:"error", total:4, done:1, failed:1, cancelled:1,
  });
  assert.equal(project("cancelled","indexed").state, "cancelled");
  assert.equal(project("indexed","indexed").state, "success");
});

test("unsubmitted drafts and retained receipts never become queued operations", () => {
  const base = { pendingCount:0, syncingCount:0, failedCount:0, attentionCount:0,
    draftCount:3, syncedCount:10, owner:"private", drafts:[{text:"private"}] };
  assert.equal(outboxActivity(base), null);
  assert.deepEqual(outboxActivity({...base, pendingCount:1}), {state:"pending",total:1,failed:0});
  assert.deepEqual(outboxActivity({...base, pendingCount:1,syncingCount:1}), {state:"syncing",total:2,failed:0});
  assert.deepEqual(outboxActivity({...base, failedCount:2,attentionCount:1,syncingCount:1}),
    {state:"error",total:4,failed:3});
});
