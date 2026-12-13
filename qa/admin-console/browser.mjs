import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { withLocalApp } from "../task40/browser-local.mjs";
import { FINANCE_SYNC_STAGES } from "../../functions/_lib/task31-model.mjs";

const demo = process.argv.includes("--demo");
const before = process.argv.includes("--before");
const out = ".wrangler/qa";
await mkdir(out, { recursive: true });
const stamp = "2026-12-13T02:35:22Z";
const rules = [
  ["finance_backlog_stalled", "待核实或离线同步积压异常", "finance_sync", "backlog_events", "warn", 10, 60],
  ["api_5xx_rate_high", "API 5xx 错误率过高", "web_api", "error_rate_pct", "critical", 5, 15],
  ["r2_storage_errors", "R2 对象存储或文件中转异常", "file_transfer", "error_rate_pct", "error", 10, 30],
].map(([rule_key, title, domain, metric, severity, threshold_num, window_minutes]) =>
  ({ rule_key, title, domain, metric, severity, threshold_num, window_minutes }));
function fixture(hours, count = 30) {
  const finance_stages = FINANCE_SYNC_STAGES.map((stage, i) => {
    const samples = [200, 200, 0, 196, 200, 192, 190][i];
    const errors = [0, 0, 0, 0, 8, 2, 0][i];
    return { stage, samples, errors, error_rate_pct: samples ? +(errors / samples * 100).toFixed(2) : 0,
      avg_latency_ms: [12, 4, 0, 36, 310, 156, 232][i], max_latency_ms: [84, 9, 0, 85, 1600, 680, 946][i] };
  });
  const incidents = Array.from({ length: count }, (_, i) => {
    const rule = rules[i % 3], status = ["open", "acknowledged", "muted"][i] || "resolved";
    return { ...rule, id: "evt-" + i, status, opened_at: "2026-12-13T00:30:00Z", last_triggered_at: stamp,
      summary: rule.title + "（首次观测值 16）", trigger_count: 23 - i % 20, observed_value: i < 3 ? 18 : 0,
      acknowledged_at: i ? stamp : "", cooldown_until: "2026-12-13T03:35:22Z", resolved_at: i >= 3 ? stamp : "" };
  });
  return { ok: true, observability_ready: true, window_hours: hours, rules, incidents, finance_stages,
    probes: { checked_at: stamp, d1_storage: { status: "operational", latency_ms: 42 },
      r2_storage: { status: "operational", latency_ms: 126 }, finance_ai: { status: "paused" } },
    slos_1h: { api_availability_pct: 99.92, finance_sync_success_pct: 100 },
    samples_1h: { web_api: 1250, finance_sync: 48 }, overall_status: count ? "degraded" : "operational",
    finance_hint_queue: { pending: 32, confirmed: 148 },
    domains: [{ domain: "web_api", samples: 1250, errors: 1, error_rate_pct: 0.08, avg_latency_ms: 36, status: "operational" }],
    recent_errors: [{ created_at: stamp, domain: "finance_sync", stage: "cloud_upload", platform: "web", severity: "error",
      error_code: "sync_timeout", route_key: "/api/sync", summary: "Timeout" }],
    retention: { events_days: 14, buckets_days: 30, event_rows: 123, bucket_rows: 425 } };
}

await withLocalApp(async ({ after, password, errors }) => {
  const browser = await chromium.launch({ channel: "chrome" });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 }, serviceWorkers: "block",
    ...(demo && { recordVideo: { dir: out, size: { width: 1440, height: 960 } } }) });
  const r = await ctx.request.post(after + "/api/login", { data: { username: "t40owner", secret: password } });
  const { session } = await r.json();
  assert(session);
  await ctx.addInitScript(s => {
    localStorage.setItem("wyjAccountSession", s);
    localStorage.setItem("wyj_theme_preference_v1", "light");
  }, session);
  const p = await ctx.newPage();
  p.setDefaultTimeout(9000);
  p.on("console", m => { if (/Content Security Policy/i.test(m.text())) errors.push("CSP"); });
  p.on("pageerror", e => errors.push(e.message));
  await p.addLocatorHandler(p.locator("#siteMessageCloseBtn"), () => p.click("#siteMessageCloseBtn"));
  let mode = "normal";
  const posts = [], metrics = [];
  await p.route("**/api/admin/observability/**", async route => {
    const req = route.request();
    if (req.method() === "POST") {
      posts.push([new URL(req.url()).pathname, req.postDataJSON()]);
      return route.fulfill({ json: { ok: true } });
    }
    if (typeof mode === "number") return route.fulfill({ status: mode, json: { error: "Fixture " + mode } });
    const data = fixture(Number(new URL(req.url()).searchParams.get("hours")), mode === "healthy" ? 0 : 30);
    if (mode === "review") data.incidents[3].observed_value = 12;
    if (mode === "empty") data.samples_1h = { web_api: 0, finance_sync: 0 };
    if (mode === "slow") await new Promise(resolve => setTimeout(resolve, 600));
    await route.fulfill({ json: data });
  });
  const csp = (await readFile("_headers", "utf8")).match(/Content-Security-Policy: (.+)/)[1];
  await p.route(after + "/admin", async route => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), "content-security-policy": csp } });
  });
  const root = p.locator("#adminObservabilityRoot");
  async function shot(name, selector = root) {
    if (selector) await selector.evaluate(el => window.scrollBy({ top: el.getBoundingClientRect().top - 155, behavior: "instant" }));
    await p.waitForTimeout(275);
    await p.screenshot({ path: out + "/" + (before ? "before-" : "after-") + name + ".png" });
  }
  try {
    await p.goto(after + "/admin");
    await p.click("#adminObservabilityTab");
    await p.waitForSelector("#t31EvaluateBtn");
    if (demo) {
      const pause = () => p.waitForTimeout(1450);
      const reveal = async selector => {
        await p.locator(selector).evaluate(el => window.scrollBy({ top: el.getBoundingClientRect().top - 155, behavior: "smooth" }));
        await pause();
      };
      await reveal("#adminObservabilityRoot");
      await p.click("[data-sort=max_latency_ms]");
      await pause();
      await p.click("[data-sort=stage]");
      await p.selectOption("#t31WindowSelect", "168");
      await pause();
      await reveal(".t31-filters");
      await p.selectOption("#t31State", "current");
      await pause();
      await p.click("[data-incident='0'] button");
      await pause();
      await p.keyboard.press("Escape");
      await rows.first().locator("button").click();
      const selectedRange = await p.inputValue("#t31WindowSelect");
      const initialPosts = posts.length;
      for (const [lang,title] of [["ja","サービス監視とアラート"],["en","Service health and alerts"],["zh-CN","全链路可观测性与告警诊断"]]) {
        await p.selectOption("#sidebarLanguage select",lang);
        assert.equal(await root.locator("h2").first().innerText(),title);
        assert.equal(await p.inputValue("#t31WindowSelect"),selectedRange);
        assert.match(await p.innerText("#t31Details"), /finance_backlog_stalled/);
        assert.equal(posts.length, initialPosts);
      }
      await rows.first().locator("button").click();
      await p.selectOption("#t31State", "resolved");
      await pause();
      await p.selectOption("#t31Domain", "finance_sync");
      await pause();
      await p.locator("[data-incident] button").first().click();
      await pause();
      await ctx.close();
      await p.video().saveAs(out + "/demo.webm");
      return;
    }
    await shot("1440");
    if (!before) await writeFile(out + "/scope.html", await root.evaluate(el => el.outerHTML));
    await shot("alerts", root.locator("h3").nth(1));
    console.log(await root.evaluate(el => [el.offsetWidth, el.offsetHeight, el.closest("section").offsetWidth]));
    if (before) {
      await p.setViewportSize({ width: 390, height: 844 });
      await shot("390");
      await p.setViewportSize({ width: 1440, height: 960 });
      await p.click("#adminModerationTab");
      await p.click("#moderationRoot [data-tab='2']");
      await shot("telegram", p.locator("#moderationRoot"));
    } else {
      const ready = () => p.waitForSelector("#adminObservabilityRoot[aria-busy=false]");
      const refresh = async () => { await p.click("#t31RefreshBtn"); await ready(); };
      const rows = root.locator("[data-incident]");
      const stageRows = root.locator("#t31Stages tbody tr");
      assert.equal(await stageRows.count(), 7);
      assert.equal(await rows.count(), 30);
      assert.equal(await root.locator("[data-t31-action]").count(), 0);
      assert.match(await stageRows.nth(2).innerText(), /无样本/);
      assert.doesNotMatch(await stageRows.nth(2).innerText(), /0 ms|0%/);
      const frame = async selector => {
        const ms = await p.locator(selector).first().evaluate(el => new Promise(resolve => {
          const start = performance.now();
          el.click();
          requestAnimationFrame(() => resolve(performance.now() - start));
        }));
        metrics.push({ selector, clickToNextRAF: ms });
      };
      await frame("[data-incident] button");
      assert.match(await p.innerText("#t31Details"), /finance_backlog_stalled/);
      await shot("detail", p.locator(".t31-filters"));
      await p.keyboard.press("Escape");
      assert.equal(await p.locator("#t31Details").count(), 0);
      assert.ok(await rows.first().locator("button").evaluate(b => b === document.activeElement));
      await p.selectOption("#t31State", "resolved");
      assert.equal(await rows.count(), 27);
      await p.selectOption("#t31Domain", "finance_sync");
      assert.equal(await rows.count(), 9);
      await p.selectOption("#t31Severity", "critical");
      assert.equal(await rows.count(), 0);
      await p.selectOption("#t31Severity", "levels");
      await p.selectOption("#t31Domain", "categories");
      for (const state of ["muted", "acknowledged", "open", "all"]) {
        await p.selectOption("#t31State", state);
        assert.equal(await rows.count(), state === "all" ? 30 : 1);
      }
      await shot("sort", root);
      await frame("[data-sort=max_latency_ms]");
      assert.match(await stageRows.first().innerText(), /云端上传/);
      await p.selectOption("#t31WindowSelect", "168");
      await ready();
      assert.match(await root.innerText(), /最近 7 天/);
      assert.match(await root.innerText(), /最近 1 小时/);
      await p.click("[data-sort=stage]");
      await p.selectOption("#t31WindowSelect", "24");
      await ready();
      await rows.first().click();
      await p.click("[data-t31-action=mute]");
      await ready();
      assert.deepEqual(posts.at(-1), ["/api/admin/observability/alerts/action", { action: "mute", incident_id: "evt-0", mute_minutes: 60 }]);
      p.once("dialog", d => d.dismiss());
      await p.click("[data-t31-action=resolve]");
      p.once("dialog", d => d.dismiss());
      await p.click("#t31CleanupBtn");
      assert.equal(posts.length, 1);
      mode = "slow";
      await p.click("#t31RefreshBtn");
      assert.ok(await p.isDisabled("#t31EvaluateBtn"));
      await ready();
      for (const status of [500, 403]) {
        mode = status;
        await refresh();
        await p.waitForSelector("#adminObservabilityRoot [role=alert]");
        assert.equal(await rows.count(), 0);
      }
      mode = "review";
      await refresh();
      await p.selectOption("#t31State", "current");
      assert.equal(await rows.count(), 3);
      assert.match(await p.innerText(".t31-review"), /仍达阈值/);
      await p.selectOption("#t31State", "all");
      mode = "healthy";
      await refresh();
      assert.equal(await rows.count(), 0);
      await shot("healthy");
      mode = "empty";
      await refresh();
      assert.doesNotMatch(await p.innerText("#adminObservabilityRoot dl"), /100%/);
      mode = "normal";
      await p.emulateMedia({ reducedMotion: "reduce" });
      for (const [width, height, lang, theme] of [
        [1920,1080,"en","light"], [2560,1440,"ja","dark"], [1440,700,"zh-CN","dark"],
        [390,844,"zh-CN","light"], [390,667,"en","dark"], [844,390,"ja","light"], [320,568,"ja","dark"],
      ]) {
        await p.setViewportSize({ width, height });
        await p.evaluate(([lang, theme]) => {
          document.documentElement.lang = lang;
          document.documentElement.dataset.theme = theme;
        }, [lang, theme]);
        await refresh();
        await shot(width + "-" + lang);
        const geometry = await root.evaluate(el => ({
          width: innerWidth, rootWidth: el.clientWidth, overflow: el.scrollWidth - el.clientWidth,
          documentOverflow: document.documentElement.scrollWidth - innerWidth,
          row: el.querySelector("#t31Stages tbody tr").offsetHeight,
          alertRow: el.querySelector("[data-incident]").offsetHeight,
          minTarget: Math.min(...Array.from(el.querySelectorAll("button,select"), b => b.offsetHeight)),
        }));
        console.log(geometry);
        metrics.push(geometry);
        assert(geometry.overflow <= 1 && geometry.documentOverflow <= 1);
        if (width <= 844) assert(geometry.minTarget >= 44);
        else assert(geometry.row <= 44 && geometry.alertRow <= 44);
        await rows.first().locator("button").click();
        assert.equal(await p.locator("#t31Details section").evaluate(el => el.getAnimations().length), 0);
        if (width === 390) await shot("detail-" + lang, rows.first());
        await p.keyboard.press("Escape");
      }
      await p.setViewportSize({ width: 1440, height: 960 });
      await p.evaluate(() => { document.documentElement.lang = "zh-CN"; document.documentElement.dataset.theme = "light"; });
      await p.route("**/api/admin/email/preview", route => route.fulfill({ json: { ok: true, subject: "Test", body: "First\nSecond" } }));
      await p.click("#adminEmailTab");
      await p.click("[data-email-subtab=compose]");
      await p.click("#adminEmailPreviewBtn");
      const email = p.locator(".admin-email-body-preview");
      assert.equal(await email.evaluate(el => getComputedStyle(el).whiteSpace), "pre-wrap");
      assert.equal(await email.innerText(), "First\nSecond");
      await p.route("**/api/admin/cost/overview?*", route => route.fulfill({ json: {
        ok: true, metrics: { ai: { neurons_today: 1200 }, r2: { storage_gb: 5, storage_bytes: 5368709120, object_count: 500 }, d1: { storage_gb: 0, rows_read: null } },
        budgets: [{ budget_key:'aeris_total_monthly', monthly_limit_usd:100, enabled:1, overage_policy:'alert_only', warn_pct:80, critical_pct:100 }],
        alerts: ["open", "acknowledged", "muted", "resolved"].map(status => ({ status, title: "Budget" })),
      } }));
      await p.click("#adminCostTab");
      const bars = p.locator(".admin-cost-meter-fill");
      await bars.first().waitFor({ state: "attached" });
      await shot("cost-meters", p.locator("#adminCostRoot"));
      const widths = await bars.evaluateAll(nodes => nodes.map(el => Math.round(100 * el.offsetWidth / el.parentElement.offsetWidth)));
      const labels = await p.locator(".admin-cost-timeline-item .status-badge").allTextContents();
      console.log({ widths, labels });
      assert.deepEqual(widths, [12, 50, 0]);
      assert.deepEqual(labels, ["告警中", "已确认", "静默中", "已恢复"]);
      const budget=p.locator('form[data-budget-key="aeris_total_monthly"]');
      await budget.locator('[name=monthly_limit_usd]').fill('82.55');
      await budget.locator('[name=notes]').fill('Draft <b>仅自己</b>');
      await budget.locator('[name=enabled]').uncheck();
      for(const [lang,expected] of [['en',['Alert active','Acknowledged','Muted','Resolved']],['ja',['アラート発生中','確認済み','ミュート中','復旧済み']],['zh-CN',labels]]){
        await p.selectOption('#sidebarLanguage select',lang);
        assert.deepEqual(await p.locator(".admin-cost-timeline-item .status-badge").allTextContents(),expected);
        assert.equal(await budget.locator('[name=monthly_limit_usd]').inputValue(),'82.55');
        assert.equal(await budget.locator('[name=notes]').inputValue(),'Draft <b>仅自己</b>');
        assert.equal(await budget.locator('[name=enabled]').isChecked(),false);
        assert.equal(await budget.locator('[name=overage_policy]').inputValue(),'alert_only');
      }
      for (const name of ["Users","Recharge","ToolStats","Feedback","Messages","Email","Cost","Audit","Login","Roles","FeatureFlags","Moderation"]) {
        await p.click("#admin" + name + "Tab");
        await shot(name, p.locator("#admin" + name + "View"));
      }
      await p.click("#moderationRoot [data-tab='2']");
      await shot("telegram", p.locator("#moderationRoot"));
    }
    assert.deepEqual(errors, []);
    await ctx.close();
    await writeFile(out + (before ? "/baseline.json" : "/metrics.json"), JSON.stringify(metrics, null, 2));
  } catch (e) {
    await p.screenshot({ path: out + "/failure.png" });
    throw e;
  } finally { await browser.close(); }
}, { compareBaseline: false });
