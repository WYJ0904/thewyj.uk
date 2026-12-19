import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { openFixture } from "../task37/fixture.mjs";

const mode = process.argv[2] || "flows";
const out = ".wrangler/task53";
await mkdir(out, { recursive: true });
const fixture = await openFixture(process.cwd());
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
const errors = [], cases = [];
const member = "aeris37a", free = "aeris37b", admin = "owner37x";
const study = ".workspace-choice [data-enter-workspace=study]";
const tools = ".workspace-choice [data-enter-workspace=tools]";
const swap = "#workspaceSwap";
const nav = id => `#v3Sidebar [data-nav-group] [data-v3-nav="${id}"]`;
const ready = p => p.waitForFunction(() => document.documentElement.dataset.bootState === "ready"
  && !document.body.classList.contains("auth-transition-active"));
const at = async (p, path, selector) => {
  await p.waitForURL(url => url.pathname === path);
  await p.locator(selector).waitFor();
  await ready(p);
};
async function page(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 },
    locale: "zh-CN", serviceWorkers: "block", ...options });
  const p = await context.newPage();
  p.setDefaultTimeout(16000);
  p.on("pageerror", e => { errors.push(e.message); console.error(e.message); });
  await p.addLocatorHandler(p.locator("#siteMessageModal:visible"), async () => {
    await p.locator("#siteMessageAcknowledgeBtn:visible, #siteMessageCloseBtn:visible").first().click();
  });
  return p;
}
async function login(p, user = member, target = "/", node = study, start = "/login") {
  if (start) await p.goto(fixture.origin + start);
  await p.fill("#usernameInput", user);
  await p.fill("#secretInput", fixture.password);
  await p.click("#loginSubmitBtn");
  await at(p, target, node);
  await p.locator(node).first().click({ trial: true });
  if (await p.locator("#dismissVersionNoticeBtn").isVisible()) await p.click("#dismissVersionNoticeBtn");
}
async function language(p, lang) {
  await p.locator("select.display-language").first().evaluate((el, value) => {
    el.value = value;
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }, lang);
  await p.waitForFunction(value => document.documentElement.lang === value, lang);
}
async function shot(p, name) {
  await p.mouse.move(1, 1);
  await p.waitForTimeout(420);
  await p.screenshot({ path: out + "/" + name + ".png" });
}
async function settings(p, option) {
  await p.click(nav("account"));
  await at(p, "/account", "#accountTabPreferences");
  await p.click("#accountTabPreferences");
  await p.check(`input[name=workspaceDefault][value=${option}]`);
}
async function logout(p) {
  await p.click("#accountMenu summary");
  await p.click("#logoutBtn");
  await at(p, "/login", "#usernameInput");
  assert.equal(await p.evaluate(() => sessionStorage.getItem("aerisWorkspaceVisits:v1")), null);
  assert.equal(await p.locator(".workspace-choice").isVisible(), false);
}
async function matrix() {
  for (const mobile of [true, false]) {
    const p = await page({ isMobile: mobile, hasTouch: mobile, reducedMotion: mobile ? "reduce" : "no-preference" });
    await login(p);
    const change = mobile ? "#workspaceMobileSwap" : swap;
    const use = sel => mobile ? p.tap(sel) : p.click(sel);
    for (const width of mobile ? [320, 390, 768] : [1024, 1440, 1920]) {
      await p.setViewportSize({ width, height: mobile ? 844 : 960 });
      for (const lang of ["zh-CN", "en", "ja"]) {
        await language(p, lang);
        for (const theme of ["light", "dark"]) {
          await p.emulateMedia({ colorScheme: theme });
          await p.waitForFunction(t => document.documentElement.dataset.theme === t, theme);
          const name = [width, lang, theme].join("-");
          async function inspect(selector) {
            const result = await p.locator(selector).evaluate(el => {
              const box = el.getBoundingClientRect();
              return [document.documentElement.scrollWidth <= innerWidth + 1,
                box.width >= 44 && box.height >= 44, box.x >= 0 && box.right <= innerWidth + 1,
                el.scrollWidth <= el.clientWidth + 1,
                document.querySelectorAll("#v3Sidebar [aria-current=page]").length === 1];
            });
            assert.ok(result.every(Boolean), [name, selector, result].join(" "));
          }
          if (mobile) {
            const row = await p.evaluate(() => ["#siteNavToggle", "#accountBar .site-brand", "#themeToggleBtn",
              "#notificationBellBtn", "#homeSearchBtn"].map(id => {
              const {x,y,width,height} = document.querySelector(id).getBoundingClientRect();
              return [x, y+height/2, width, height];
            }));
            assert.ok(row.every(([x, center, w, h]) => Math.abs(row[0][1]-center) <= 3 && x >= 0 && w >= 24 && h >= 24 && x+w <= width), JSON.stringify({name,row}));
          }
          await inspect(study);
          await inspect(tools);
          if (["320-en-dark","390-ja-dark","1440-zh-CN-light"].includes(name)) await shot(p, "home-" + name);
          await use(study);
          await at(p, "/language", "#projectPicker");
          await inspect(change);
          assert.equal(await p.locator(nav("tools")).isVisible(), false);
          assert.equal(await p.locator(nav("knowledge")).evaluate(el => el.hidden), false);
          if (["390-ja-dark","1024-en-light"].includes(name)) await shot(p, "study-" + name);
          await use(change);
          await at(p, "/tools", "#toolsDashboard");
          await inspect(change);
          assert.equal(await p.locator(nav("language")).isVisible(), false);
          assert.equal(await p.locator(nav("knowledge")).isVisible(), false);
          assert.equal(await p.locator(nav("knowledge")).evaluate(el => el.hidden), true);
          if (["1440-en-dark","390-zh-CN-light"].includes(name)) await shot(p, "tools-" + name);
          await use(mobile ? "#accountBar .site-brand" : nav("home"));
          await at(p, "/", study);
          cases.push(name);
          console.log(name);
        }
      }
    }
    if (mobile) {
      await p.setViewportSize({ width: 390, height: 844 });
      await use(tools);
      await use("#siteNavToggle");
      await shot(p, "drawer");
      await use(nav("transfer"));
      await at(p, "/transfer", "#transferPage");
      assert.equal(await p.getAttribute("#siteNavToggle", "aria-expanded"), "false");
      await use(change);
      await at(p, "/language", "#projectPicker");
      await use(change);
      await at(p, "/transfer", "#transferPage");
      cases.push("touch drawer + transfer restore");
    }
    await p.context().close();
  }
}
async function flows() {
  const p = await page({ viewport:{width:1280,height:760} });
  await p.goto(fixture.origin);
  await at(p, "/", "#guestHomeLauncher");
  assert.equal(await p.locator("#v3Sidebar [data-v3-nav=home]").count(), 1);
  assert.equal(await p.getAttribute("#v3Sidebar [data-v3-nav=home]", "aria-current"), "page");
  await p.click(nav("changelog"));
  await at(p, "/changelog", "#changelogPage");
  assert.equal(await p.getAttribute(nav("changelog"), "aria-current"), "page");
  await p.click("#v3Sidebar .v3-sidebar-brand");
  await at(p, "/", "#guestHomeLauncher");
  assert.equal(await p.getAttribute(nav("home"), "aria-current"), "page");
  assert.equal(await p.locator(".workspace-choice:visible, .workspace-swap:visible").count(), 0);
  await p.click("#navLoginBtn");
  await login(p, member, "/", study, "");
  const mark = name => { console.log(name); cases.push(name); };
  mark("guest + member");
  await p.waitForTimeout(650);
  await p.focus(study);
  await p.keyboard.press("Enter");
  await at(p, "/language", "#projectPicker");
  await p.click('[data-project="english"]');
  await at(p, "/language/english", "#wordInput");
  const words = "island\ngarden\nharbour";
  await p.locator("#wordInput").pressSequentially(words, {delay:40});
  await p.fill("#wordInput", words);
  await p.waitForTimeout(400);
  const position = () => p.evaluate(() => window.scrollY);
  const scroll = async y => {
    await p.evaluate(y => window.scrollTo({top:y,behavior:"instant"}),y);
    await p.waitForTimeout(300);
    const top = await position();
    assert.ok(top > 40, "scroll test requires a tall page");
    return top;
  };
  const near = async y => {
    await p.waitForFunction(y => Math.abs(window.scrollY-y) < 3, y);
    await p.waitForTimeout(250);
    assert.ok(Math.abs(await position()-y) < 3, "restored scroll moved");
  };
  const studyY = await scroll(215);
  await p.focus(swap);
  await p.keyboard.press("Space");
  await at(p, "/tools", "#toolSearchInput");
  await p.waitForSelector("#toolCatalog .tool-card");
  const toolsY = await scroll(430);
  await p.click(swap);
  await at(p, "/language/english", "#wordInput");
  await near(studyY);
  assert.equal(await p.inputValue("#wordInput"),words);
  await p.click(swap);
  await at(p, "/tools", "#toolsDashboard");
  await near(toolsY);
  mark("keyboard + two independent scroll positions + word draft");
  const forwardY = await scroll(Math.floor(toolsY / 2));
  assert.notEqual(forwardY, toolsY);
  await p.goBack();
  await at(p, "/language/english", "#wordInput");
  await near(studyY);
  await p.goForward();
  await at(p, "/tools", "#toolsDashboard");
  await near(forwardY);
  await p.reload();
  await at(p, "/tools", "#toolsDashboard");
  await near(forwardY);
  mark("Back + Forward + reload");
  await p.fill("#toolSearchInput", "文本统计");
  await p.click('[data-tool-card=text-stats] .tool-open');
  await p.fill("#textToolInput","Aeris draft");
  await p.click(swap);
  await at(p, "/language/english", "#wordInput");
  await language(p,"en");
  assert.equal(await p.inputValue("#wordInput"),words);
  await p.click(swap);
  await at(p, "/tools/text-stats", "#textToolInput");
  assert.equal(await p.inputValue("#textToolInput"), "Aeris draft");
  await p.waitForTimeout(750);
  mark("text tool + live locale change");
  await p.goto(fixture.origin + "/tools/rename-preview");
  await at(p, "/tools/rename-preview", "#toolWorkbench");
  await p.setInputFiles("#fileToolInput", { name:"draft.txt",mimeType:"text/plain",buffer:Buffer.from("sample") });
  await p.fill("#fileToolParameter", "project-A");
  await p.click(swap);
  await at(p, "/language/english", "#wordInput");
  await p.click(swap);
  await at(p, "/tools/rename-preview", "#fileToolParameter");
  assert.equal(await p.inputValue("#fileToolParameter"),"project-A");
  assert.equal(await p.locator("#fileToolInput").evaluate(el=>el.files[0]?.name),"draft.txt");
  mark("unsaved file and parameter");
  await p.click(nav("transfer"));
  await p.click("#transferTabShares");
  await p.click(swap);
  await at(p, "/language/english", "#wordInput");
  await p.click(swap);
  await at(p, "/transfer", "#transferSharesPanel");
  await p.click(nav("finance"));
  await p.click("#financeTabSettings");
  await p.click(swap);
  await at(p, "/language/english", "#wordInput");
  await p.click(swap);
  await at(p, "/finance", "#financePanelSettings");
  mark("ledger and transfer tabs");
  await settings(p,"study");
  await shot(p,"preference");
  await p.context().close();

  const q = await page();
  await login(q);
  await settings(q,"study");
  await logout(q);
  await login(q,member,"/language","#projectPicker","");
  await settings(q,"tools");
  await logout(q);
  await login(q,member,"/tools","#toolsDashboard","");
  await logout(q);
  await login(q,member,"/language/japanese","#wordInput","/language/japanese?from=link#study");
  assert.equal(new URL(q.url()).search + new URL(q.url()).hash,"?from=link#study");
  await settings(q,"ask");
  await logout(q);
  await login(q,member,"/",study,"");
  mark("all login defaults + deep link priority");
  await q.click(tools);
  await q.fill("#toolSearchInput","private-filter");
  await q.click(swap);
  await logout(q);
  await login(q,free,"/",study,"");
  assert.equal(await q.getAttribute(tools,"href"),"/transfer");
  assert.equal(await q.inputValue("#toolSearchInput"),"");
  assert.equal(await q.locator(nav("admin")).isVisible(),false);
  await q.click(tools);
  await at(q,"/transfer","#transferPage");
  await q.click(nav("tools"));
  await q.waitForSelector("#membershipModal:visible");
  assert.equal(await q.locator("#toolsDashboard").isVisible(),false);
  mark("account isolation + free membership gate");
  await logout(q);
  await login(q,admin,"/",study,"");
  await q.click(nav("admin"));
  await at(q,"/admin","#adminPanel");
  assert.equal(await q.locator(".workspace-swap:visible,[data-nav-group=tools]:visible,[data-nav-group=study]:visible").count(),0);
  await q.click(nav("home"));
  await at(q,"/",study);
  await q.click(study);
  assert.equal(await q.locator(nav("admin")).isVisible(),false);
  mark("admin isolated");
  await q.goto(fixture.origin + "/select?native-navigation=1");
  await at(q,"/select",study);
  await q.waitForFunction(()=>window.WYJAndroidNavigation);
  assert.equal(await q.evaluate(()=>window.WYJAndroidNavigation.navigate("//other.invalid/")),false);
  await q.evaluate(()=>{document.documentElement.dataset.androidReducedMotion="true";return window.WYJAndroidNavigation.navigate("/language/english");});
  await at(q,"/language/english","#wordInput");
  await q.click(swap);
  await at(q,"/tools","#toolsDashboard");
  mark("legacy /select + WebView bridge in Chrome");
  await fixture.db.prepare("UPDATE task12_sessions SET revoked = 1 WHERE user_id = ?").bind(admin).run();
  await q.reload();
  await at(q,"/login","#usernameInput");
  assert.equal(await q.evaluate(()=>sessionStorage.getItem("aerisWorkspaceVisits:v1")),null);
  mark("revoked session");
  await q.context().close();
  const guest = await page();
  const share = crypto.randomUUID(), now = new Date().toISOString();
  await fixture.db.prepare(`INSERT INTO task14_shares(id,owner_user_id,share_type,kind,content_text,password_hash,
    connection_code_digest,created_at,updated_at,expires_at,max_views,destroy_after_read,state)
    VALUES(?1,'aeris37a','text','text','workspace fixture','','',?2,?2,?3,5,0,'active')`)
    .bind(share,now,new Date(Date.now()+3600000).toISOString()).run();
  await guest.goto(fixture.origin + "/share/text/" + share);
  await at(guest,"/share/text/" + share,"#openShareBtn");
  assert.equal(await guest.locator(".workspace-swap:visible, .workspace-choice:visible").count(),0);
  await guest.click("#openShareBtn");
  await guest.waitForSelector("#shareViewerOutput");
  assert.equal(await guest.textContent("#shareViewerOutput"),"workspace fixture");
  await guest.context().close();
  mark("guest share URL + explicit open");
}
async function offline() {
  const p = await page({ serviceWorkers:"allow" });
  await login(p);
  await p.click(study);
  await p.click('[data-project="english"]');
  await p.fill("#wordInput","offline draft");
  await p.click(swap);
  await at(p,"/tools","#toolsDashboard");
  await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:70000});
  await p.context().setOffline(true);
  await p.reload({waitUntil:"domcontentloaded"});
  await p.waitForSelector("#sessionRecovery:visible");
  assert.equal(await p.locator("#toolsDashboard").isVisible(),false);
  assert.equal(new URL(p.url()).pathname,"/tools");
  await p.context().setOffline(false);
  await at(p,"/tools","#toolsDashboard");
  await p.click(swap);
  await at(p,"/language/english","#wordInput");
  assert.equal(await p.inputValue("#wordInput"),"offline draft");
  cases.push("offline SW reload, protected recovery, reconnect, other workspace draft");
  await p.context().close();
}
async function demo() {
  const user = await page();
  await login(user);
  const storageState = await user.context().storageState();
  await user.context().close();
  const size = {width:1280,height:780};
  const p = await page({storageState, viewport:size,recordVideo:{dir:out,size}});
  const video = p.video();
  await p.goto(fixture.origin + "/select");
  await at(p,"/select",study);
  const pause = () => p.waitForTimeout(1450);
  await p.locator(study).hover();
  await pause();
  await p.click(study);
  await at(p, "/language", "#projectPicker");
  await pause();
  await p.click('[data-project="english"]');
  await p.waitForSelector("#wordInput");
  await p.fill("#wordInput","island\ngarden\n");
  await p.locator("#wordInput").pressSequentially("harbour", {delay:125});
  await pause();
  await p.click(swap);
  await at(p,"/tools","#toolSearchInput");
  await pause();
  await p.locator("#toolSearchInput").pressSequentially("JSON",{delay:180});
  await pause();
  await p.click(swap);
  await at(p,"/language/english","#wordInput");
  assert.match(await p.inputValue("#wordInput"),/harbour/);
  await pause();
  await p.click(swap);
  await at(p,"/tools","#toolsDashboard");
  assert.equal(await p.inputValue("#toolSearchInput"),"JSON");
  await pause();
  await settings(p,"study");
  await pause();
  await p.context().close();
  await video.saveAs(out + "/demo.webm");
  cases.push("word draft, toolbox filter and preference");
}
try {
  if (mode === "matrix") await matrix();
  else if (mode === "flows") await flows();
  else if (mode === "offline") await offline();
  else if (mode === "demo") await demo();
  else throw new Error(mode);
  assert.deepEqual(errors, []);
  await writeFile(out + "/" + mode + ".json", JSON.stringify({ browser: browser.version(), mode, cases, errors }, null, 2)+"\n");
} catch (error) {
  for (const context of browser.contexts()) for (const p of context.pages()) {
    console.log(new URL(p.url()).pathname, await p.evaluate(() => document.documentElement.dataset.bootState));
    await p.screenshot({path: out + "/" + mode + "-error.png"}).catch(() => {});
  }
  throw error;
} finally { await browser.close(); await fixture.close(); }
