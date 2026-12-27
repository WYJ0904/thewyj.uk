import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");

test("I08 CSS layer, vector icon markup, Kill Switch warning, and SW invariants", () => {
  const spatial = fs.readFileSync(path.join(ROOT, "spatial-experience.css"), "utf8");
  const idx = spatial.indexOf("I08 Global Polish & Control Refinement Layer");
  assert.ok(idx >= 0, "Missing I08 Global Polish & Control Refinement Layer in spatial-experience.css");
  const commentEnd = spatial.indexOf("*/", idx);
  const i08Layer = spatial.slice(commentEnd >= 0 ? commentEnd + 2 : idx).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.equal(i08Layer.includes("!important"), false, "I08 layer must have 0 !important declarations");
  assert.match(i08Layer, /html:not\(\[data-p07-ui="enabled"\]\)\s*:is\(\.v3-nav-icon/);

  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const sidebarNav = html.match(/<nav class="v3-sidebar-nav"[^>]*>(.*?)<\/nav>/s)?.[1];
  assert.ok(sidebarNav);
  const links = [...sidebarNav.matchAll(/<a [^>]*data-v3-nav="([^"]+)"[^>]*>(.*?)<\/a>/gs)];
  assert.deepEqual(links.map(([, id]) => id), [
    "home", "language", "curriculum", "trial", "finance", "tools", "workflows", "clipboard",
    "transfer", "knowledge", "profile", "download", "changelog", "status", "recharge", "account", "admin",
  ]);
  for (const [, id, content] of links) {
    assert.match(content, /<span class="v3-nav-icon" aria-hidden="true"><svg\b/, id);
  }
  assert.equal((html.match(/class="v3-nav-icon"/g) || []).length, 19, "17 destinations plus command and theme");
  const settings = [...html.matchAll(/<button class="account-setting-row-btn"[^>]*data-account-jump="([^"]+)"[^>]*>(.*?)<\/button>/gs)];
  assert.deepEqual(settings.map(([, id]) => id), ["security", "membership", "data", "preferences", "sync", "developer"]);
  for (const [, id, row] of settings) {
    assert.match(row, /class="account-setting-action" data-msg="(?:account|dev)\.[a-zA-Z]+">[^<]+<\/span>/, id + " has a visible action");
    assert.ok(html.split("\n").some(line => line.includes('role="tab"') && line.includes('data-account-tab="' + id + '"')), id + " tab");
  }
  // Shortcuts now come from the user's layout. Their SVGs are checked by the browser suite.
  assert.ok(html.includes('id="homeQuickShortcuts"') && html.includes('id="customizeShortcutsBtn"'));
  assert.ok(html.includes('id="featureFlagKillWarning"'), "Missing #featureFlagKillWarning");
  assert.equal(html.includes("登录密钥"), false, "R02: index.html must not expose '登录密钥'");
  assert.ok(html.includes('<span data-msg="auth.password">登录密码</span>'), "R02: login form must label 登录密码");
  assert.ok(html.includes('for="currentSecretInput" data-msg="account.current">当前密码</label>'), "R02: account form must label 当前密码");
  assert.ok(html.includes('for="newSecretConfirmInput" data-msg="account.repeat">再次输入新密码</label>'), "R02: account form must label 再次输入新密码");

  const appJs = ["app.js", "js/admin/console.js"].map(file => fs.readFileSync(path.join(ROOT, file), "utf8")).join("\n");
  assert.match(appJs, /function syncShellInteractivity\(/);
  assert.match(appJs, /function applyWorkspaceRouteScroll\(pushHistory\)/);
  assert.ok(appJs.includes('pushRoute("/admin")'), "showAdminPanel must use pushRoute('/admin')");
  assert.ok((appJs.match(/applyWorkspaceRouteScroll\(pushHistory\)/g) || []).length >= 8, "All workspace routes must apply scroll governance");
  assert.equal(appJs.includes("登录密钥"), false, "R02: app.js must not expose '登录密钥'");

  const swSource = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const context = {
    URL,
    Response,
    AbortController,
    crypto,
    TextEncoder,
    setTimeout,
    clearTimeout,
    caches: {},
    fetch: async () => new Response(""),
    self: { location: { origin: "https://isolated.example" }, addEventListener() {} },
  };
  vm.runInNewContext(`${swSource}\n;globalThis.__I08_SHELL={core:CORE_SHELL.length,sharing:TASK39_SHELL,architecture:TASK54_SHELL.length,loading:TASK57_SHELL.length,capsule:TASK59_SHELL.length,required:REQUIRED_SHELL.length,install:INSTALL_SHELL.length};`, context);
  assert.equal(context.__I08_SHELL.core, 81);
  assert.equal(context.__I08_SHELL.architecture, 26 + 3 + 1);
  assert.equal(context.__I08_SHELL.loading, 4);
  assert.equal(context.__I08_SHELL.capsule, 1);
  assert.equal(context.__I08_SHELL.required, 109 + 26 + 4 + 1 + 2 + 4 + 4 + 3 + 1 + 3);
  assert.equal(context.__I08_SHELL.install, 109 + 26 + 4 + 1 + 2 + 4 + 4 + 3 + 1 + 3);
});
