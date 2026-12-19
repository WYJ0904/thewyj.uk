import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { chromium } from "playwright";
import { withLocalApp } from "../task40/browser-local.mjs";

const base = "930d7ae8f80684e974851e7eedb8dc2a33571181";
const [mode, ...filter] = process.argv.slice(2);
assert.ok(["before", "after"].includes(mode));
const out = ".wrangler/task55/" + (filter.length ? filter.join("-")+"/" : "") + mode;
await mkdir(out, { recursive: true });
const scenes = {
  admin: ["/admin", "#adminPanel[aria-busy=false]"],
  home: ["/", "#workspaceCustomizeBtn"],
  study: ["/language", "#projectPicker"],
  tools: ["/tools", "#toolsPanel"],
  finance: ["/finance", "#financePage"],
  knowledge: ["/knowledge", "#knowledgePage"],
  settings: ["/account", "#accountModal"],
  inbox: ["/", "#task27Inbox"],
  public: ["/", "#guestHomeLauncher"],
};
const sizes = [[390,844], [320,640], [768,1024], [1024,768], [1440,900], [1920,1080]];
const rows = [];
const failures = [];

// A content-visibility:auto card outside the viewport can retain its previous
// layout across a resize. Expose every row and measure its live controls.
async function checkRecords(page, name) {
  const cards=page.locator("#adminUserList .admin-user-card");
  const count=await cards.count();
  assert.equal(count,4);
  const records=[];
  for (let i=0; i<count; i++) {
    const card=cards.nth(i);
    await card.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const record=await card.evaluate(el=>{
      const r=el.getBoundingClientRect();
      const controls=[...el.querySelectorAll(".admin-user-actions button")].map(b=>{
        const {left,right,width,height}=b.getBoundingClientRect();
        return {left,right,width,height,clip:b.scrollWidth-b.clientWidth};
      });
      return {left:r.left,right:r.right,dx:el.scrollWidth-el.clientWidth,controls};
    });
    if (i===0) await page.screenshot({path:out+"/"+name+"-record.jpg",quality:86,animations:"disabled"});
    records.push(record);
  }
  await page.evaluate(()=>{
    for (const el of [document.scrollingElement,document.getElementById("v3MainCanvas")])
      el.scrollTo({top:0,behavior:"instant"});
  });
  return records;
}

function inspect() {
  const root = document.documentElement;
  const clip = [], small = [], overflow = [], tabs = [];
  const label = el => el.id || el.classList[0] || el.localName;
  for (const el of document.querySelectorAll("body *")) {
    if (!(el instanceof HTMLElement) || !el.offsetWidth || el.closest("[inert], [aria-hidden=true]")) continue;
    const r = el.getBoundingClientRect();
    const name = label(el);
    const style = getComputedStyle(el);
    const control = el.matches("button, a[href], input:not([type=hidden]), select, [role=tab]");
    if (control && (r.height < 43.9 || r.width < 43.9)) small.push(name);
    if (r.width > 2 && (r.right > innerWidth+1 || r.left < -1) && (control || el.children.length === 0))
      overflow.push(name);
    if (el.scrollWidth > el.clientWidth+1 && el.clientWidth > 2 &&
        (control || style.overflowX === "hidden" || style.overflowX === "clip"))
      clip.push(name + ":" + (el.scrollWidth - el.clientWidth));
    if (el.matches(".admin-tabs button")) {
      tabs.push([name, r.x, r.y, r.width, r.height, el.scrollWidth-el.clientWidth]);
    }
  }
  const unique = list => [...new Set(list)];
  return {lang:root.lang, theme:root.dataset.theme, p07:root.dataset.p07Ui,
    dx:root.scrollWidth-innerWidth, clip:unique(clip), small:unique(small), overflow:unique(overflow), tabs};
}

await withLocalApp(async ({ after:origin, password, errors, db }) => {
  const browser = await chromium.launch({channel:"chrome"});
  const css = new Map();
  try {
    for (const signedIn of [true, false]) {
      const selected = Object.keys(scenes).filter(key => (key !== "public") === signedIn &&
        (!filter.length || filter.includes(key)));
      if (!selected.length) continue;
      const ctx = await browser.newContext({viewport:{width:390,height:844}, locale:"zh-CN",
        serviceWorkers:"block", colorScheme:"light", reducedMotion:"reduce"});
      if (mode === "before") await ctx.route(/\.css(?:\?|$)/, route => {
        const file = new URL(route.request().url()).pathname.slice(1);
        if (!css.has(file)) css.set(file,execFileSync("git", ["show",base+":"+file]));
        return route.fulfill({contentType:"text/css",body:css.get(file)});
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(25000);
      page.on("pageerror", e => errors.push(e.message));
      await page.addLocatorHandler(page.locator("#siteMessageModal:visible"), async () => {
        await page.locator("#siteMessageAcknowledgeBtn:visible,#siteMessageCloseBtn:visible").first().click();
      });
      await page.goto(origin + "/login");
      if (signedIn) {
        await page.fill("#usernameInput","t40owner");
        await page.fill("#secretInput",password);
        await page.click("#loginSubmitBtn");
        await page.waitForSelector("#workspaceCustomizeBtn");
      }
      const settle = () => page.waitForFunction(() => document.documentElement.dataset.bootState === "ready" &&
        !document.body.classList.contains("auth-transition-active") && !document.getElementById("entryScreen"));
      await settle();
      for (const lang of ["zh-CN","en","ja"]) {
        if (lang !== "zh-CN") {
          await page.setViewportSize({width:390,height:844});
          await page.goto(origin + (signedIn ? "/" : "/login"));
          await settle();
          const saved = signedIn && page.waitForResponse(r => r.url().endsWith("/api/account/display-language") && r.request().method() === "POST");
          await page.locator("#navLanguage select").selectOption(lang, {timeout:8000});
          if (saved) assert.ok((await saved).ok());
          await page.waitForFunction(code => document.documentElement.lang === code,lang);
        }
        for (const key of selected) {
          console.log(lang,key);
          const [path, selector] = scenes[key];
          await page.setViewportSize({width:390,height:844});
          await page.goto(origin + (!signedIn && lang !== "zh-CN" ? "/" + lang : path));
          await settle();
          if (key === "inbox") await page.click("#notificationBellBtn");
          await page.waitForSelector(selector);
          if (key === "settings") await page.click("#accountTabPreferences");
          await page.waitForFunction(code => document.documentElement.lang === code,lang);
          await page.evaluate(() => document.fonts.ready);
          for (const theme of ["light","dark"]) {
            await page.emulateMedia({colorScheme:theme});
            await page.waitForFunction(t => document.documentElement.dataset.theme === t,theme);
            for (const [width,height] of sizes) {
              await page.setViewportSize({width,height});
              await page.waitForTimeout(180);
              const name = [key,lang,theme,width].join("-");
              const shot = await page.screenshot({path:out+"/"+name+".jpg",quality:86,animations:"disabled"});
              const row = {name,width,sha256:createHash("sha256").update(shot).digest("hex"), ...await page.evaluate(inspect)};
              if (key==="admin" && width<=390) {
                row.records=await checkRecords(page,name);
                row.preScrollOverflow=row.overflow;
                row.overflow=(await page.evaluate(inspect)).overflow;
                if (row.records.some(r=>r.dx>1 || r.left<0 || r.right>width+1 || r.controls.length!==2 ||
                  r.controls.some(b=>b.left<0 || b.right>width+1 || b.clip>1 || b.height<44))) failures.push(name+" records");
              }
              rows.push(row);
              assert.equal(row.p07,"enabled");
              if (key === "admin") assert.ok(row.tabs.length >= 10, name);
              if (row.dx > 1 || row.tabs.some(([,x,,w,h,dx]) => x < 0 || x+w > width+1 || dx > 1 ||
                  (width <= 390 && (w < 120 || h < 44)))) failures.push(name);
              if (mode === "after" && (row.clip.some(v => /^(task27InboxTitle|publicLanguageTrialBtn|gpt-search-placeholder|v3-cmd-label|nc-item|nc-seg-btn):/.test(v)) ||
                  (key === "admin" && row.overflow.length))) failures.push(name);
              if (width===390 && theme==="light") console.log(row.dx,row.tabs.map(t=>t[3]),row.clip.slice(0,8),row.overflow.slice(0,8));
            }
          }
          await writeFile(out+"/rows.json", JSON.stringify(rows));
        }
      }
      await ctx.close();
    }
    assert.deepEqual(errors,[]);
    console.log(browser.version(), rows.length, failures);
    assert.equal(rows.length, (filter.length || Object.keys(scenes).length) * sizes.length * 6);
    if (mode === "after") assert.deepEqual(failures,[]);
  } finally {
    await browser.close();
  }
},{compareBaseline:false});
