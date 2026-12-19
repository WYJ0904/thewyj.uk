import test from "node:test";
import assert from "node:assert/strict";
import { createWorkspaceNavigation, navigationKey, workspaceForPath, workspaceHref } from "../../js/core/router.js";

function storage() {
  const values = new Map();
  return {
    values, getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
}
const url = path => new URL(path, "https://example.invalid");

test("one module per path, common and privileged pages are never visits", () => {
  for (const path of ["/language", "/language/english", "/language/japanese", "/curriculum", "/knowledge"]) {
    assert.equal(workspaceForPath(path), "study");
  }
  for (const path of ["/tools", "/tools/text-stats", "/tools/workflows", "/transfer", "/clipboard", "/finance"]) {
    assert.equal(workspaceForPath(path), "tools");
  }
  for (const path of ["/", "/select", "/account", "/profile", "/admin", "/trial", "/share/text/a", "//other", "/tools/../admin", "/toolsX", "/language/x"]) {
    assert.equal(workspaceForPath(path), "");
  }
  assert.equal(navigationKey("/select"), "home");
  assert.equal(navigationKey("/tools/workflows"), "workflows");
  assert.equal(navigationKey("/tools/text-stats"), "tools");
  assert.equal(navigationKey("/developer"), "account");
});

test("same-tab restoration uses only allowlisted route data", () => {
  const local = storage(), session = storage();
  const a = createWorkspaceNavigation(local, session);
  a.account("a");
  a.remember(url("/curriculum?course=A&lesson=b-2&token=SECRET#SECRET"), 314, { input:"SECRET" });
  a.remember(url("/finance"), 81, { aerisFinanceTab:"ledger", notes:"SECRET" });
  for (const path of ["/account", "/admin", "/share/text/SECRET", "/transfer?share=SECRET", "/curriculum?view=admin"]) {
    a.remember(url(path), 0, {});
  }
  assert.doesNotMatch([...session.values.values()].join(), /SECRET/);
  const b = createWorkspaceNavigation(local, session);
  b.account("a");
  assert.equal(b.epoch, a.epoch);
  assert.equal(workspaceHref(b.destination("study")), "/curriculum?course=A&lesson=b-2");
  assert.equal(b.destination("study").scrollY,314);
  assert.deepEqual(b.destination("tools"), {path:"/finance",scrollY:81,aerisFinanceTab:"ledger"});
});

test("login preference survives sign out, tab visits do not cross accounts", () => {
  const local = storage(), session = storage();
  const nav = createWorkspaceNavigation(local, session);
  nav.account("a");
  assert.equal(nav.preference(), "ask");
  nav.setPreference("tools");
  nav.remember(url("/clipboard"), 100);
  nav.account("b");
  assert.equal(nav.preference(), "ask");
  assert.equal(nav.destination("tools", false).path, "/transfer");
  nav.account("a");
  assert.equal(nav.preference(), "tools");
  assert.equal(nav.destination("tools", true).path, "/tools");
  nav.setPreference("ask");
  nav.reset();
  assert.equal(session.values.size, 0);
  assert.equal(local.values.size, 0);
});

test("corrupt or forged visits cannot override a workspace, admin route or tab", () => {
  const session = storage(), local = storage();
  local.setItem("aerisWorkspaceDefault:v1:a", "constructor");
  for (const value of ["{", JSON.stringify({owner:"a",epoch:"x",study:{path:"/admin"},tools:{path:"//other"}}),
    JSON.stringify({owner:"b",epoch:"x",study:{path:"/knowledge"},tools:{path:"/finance"}})]) {
    session.setItem("aerisWorkspaceVisits:v1",value);
    const nav = createWorkspaceNavigation(local,session);
    nav.account("a");
    assert.equal(nav.preference(),"ask");
    assert.equal(nav.destination("study").path,"/language");
    assert.equal(nav.destination("tools",true).path,"/tools");
    nav.remember(url("/transfer"), -1, {aerisTransferTab:"invalid"});
    assert.deepEqual(nav.destination("tools"),{path:"/transfer",scrollY:0});
  }
});
