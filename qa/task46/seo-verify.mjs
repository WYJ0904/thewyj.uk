import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { Miniflare } from "miniflare";
import { chromium } from "playwright";

const ROOT = path.resolve(import.meta.dirname, "../..");
const STAGE = path.join(ROOT, ".wrangler/pages-output");
const WORKER_SCRIPT = path.join(ROOT, ".wrangler/functions-build/index.js");
const PRODUCTION_ORIGIN = "https://aeris.thewyj.uk";

function mimeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
  }[ext] || "application/octet-stream";
}

async function createMiniflare(envMode) {
  const config = JSON.parse(await readFile(path.join(ROOT, "wrangler.jsonc"), "utf8"));
  const vars = envMode === "production" ? config.env.production.vars : config.env.preview.vars;
  return new Miniflare({
    modules: true,
    scriptPath: WORKER_SCRIPT,
    compatibilityDate: config.compatibility_date,
    d1Databases: ["WYJ_DB"],
    r2Buckets: ["WYJ_STORAGE"],
    bindings: {
      ...vars,
      WYJ_ENVIRONMENT: envMode,
      D1_RATE_LIMIT_ENABLED: "false",
      WORKERS_AI_ENABLED: "false",
      EMAIL_SENDING_ENABLED: "false",
      WYJ_TASK12_PASSWORD_PEPPER: "task46-seo-synthetic-pepper-0123456789",
      WYJ_TASK14_TEMPORARY_SECRET: "task46-seo-synthetic-temp-0123456789",
      WYJ_TASK20_DEVICE_SESSION_SECRET: "task46-seo-synthetic-device-0123456789",
    },
    serviceBindings: {
      ASSETS: async (request) => {
        const url = new URL(request.url);
        let rel = url.pathname === "/" ? "index.html" : url.pathname.replace(/^\/+/, "");
        if (!rel || !path.extname(rel)) rel = "index.html";
        if (request.headers.get("if-none-match") === '"seo-verify-etag"' && rel !== "index.html") {
          return new Response(null, { status: 304, headers: { ETag: '"seo-verify-etag"' } });
        }
        try {
          const data = await readFile(path.join(STAGE, rel));
          return new Response(data, { status: 200, headers: { "Content-Type": mimeFor(rel), ETag: '"seo-verify-etag"' } });
        } catch (_) {
          // Mimic Cloudflare Pages SPA fallback when 404.html is absent.
          const html = await readFile(path.join(STAGE, "index.html"));
          return new Response(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
        }
      },
    },
  });
}

function parseMetaTag(html, attrName, attrVal) {
  const re = new RegExp(`<meta\\b[^>]*\\b${attrName}=["']${attrVal}["'][^>]*>`, "i");
  const match = html.match(re);
  if (!match) return null;
  const content = match[0].match(/\bcontent=["']([^"']*)["']/i);
  return content ? content[1] : "";
}

function parseLinkTags(html, rel) {
  const results = [];
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    if (!new RegExp(`\\brel=["']${rel}["']`, "i").test(tag)) continue;
    const href = tag.match(/\bhref=["']([^"']*)["']/i)?.[1] || "";
    const hreflang = tag.match(/\bhreflang=["']([^"']*)["']/i)?.[1] || "";
    results.push({ href, hreflang });
  }
  return results;
}

function parseSitemapUrls(xml) {
  return [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].map((m) => ({
    loc: m[1],
    alternates: [...m[2].matchAll(/<xhtml:link[^>]*hreflang="([^"]+)"[^>]*href="([^"]+)"/g)].map(
      ([, hreflang, href]) => ({ hreflang, href }),
    ),
  }));
}

async function runWorkerChecks() {
  const prodMf = await createMiniflare("production");
  const prevMf = await createMiniflare("preview");
  try {
    // 1. Seed D1 schema on prodMf so API auth checks run realistically without missing tables.
    const db = await prodMf.getD1Database("WYJ_DB");
    for (const file of (await readdir(path.join(ROOT, "cloudflare/migrations"))).filter((n) => /^\d{4}_.+\.sql$/.test(n)).sort()) {
      await db.exec((await readFile(path.join(ROOT, "cloudflare/migrations", file), "utf8")).replace(/\r?\n/g, " "));
    }

    // 2. Production robots.txt & sitemap.xml
    const prodRobots = await prodMf.dispatchFetch(`${PRODUCTION_ORIGIN}/robots.txt`);
    assert.equal(prodRobots.status, 200);
    assert.equal(prodRobots.headers.get("X-Robots-Tag"), null);
    const prodRobotsTxt = await prodRobots.text();
    assert.match(prodRobotsTxt, /Allow:\s*\//);
    assert.match(prodRobotsTxt, /Disallow:\s*\/api\//);
    assert.match(prodRobotsTxt, /Sitemap:\s*https:\/\/aeris\.thewyj\.uk\/sitemap\.xml/);
    // Ensure non-indexable HTML routes aren't blocked in robots.txt so crawlers can observe noindex.
    for (const pathItem of ["/status", "/terms", "/privacy", "/extension-privacy", "/login", "/transfer"]) {
      assert.ok(!prodRobotsTxt.includes(`Disallow: ${pathItem}`), `robots.txt must not block reading noindex on ${pathItem}`);
    }

    const prodSitemapRes = await prodMf.dispatchFetch(`${PRODUCTION_ORIGIN}/sitemap.xml`);
    assert.equal(prodSitemapRes.status, 200);
    assert.equal(prodSitemapRes.headers.get("X-Robots-Tag"), null);
    const sitemapXml = await prodSitemapRes.text();
    const sitemapEntries = parseSitemapUrls(sitemapXml);
    const expectedLocs = [
      "https://aeris.thewyj.uk/",
      "https://aeris.thewyj.uk/en",
      "https://aeris.thewyj.uk/ja",
      "https://aeris.thewyj.uk/trial",
      "https://aeris.thewyj.uk/en/trial",
      "https://aeris.thewyj.uk/ja/trial",
      "https://aeris.thewyj.uk/download",
      "https://aeris.thewyj.uk/en/download",
      "https://aeris.thewyj.uk/ja/download",
      "https://aeris.thewyj.uk/changelog",
    ];
    assert.deepEqual(sitemapEntries.map((e) => e.loc), expectedLocs);
    assert.equal(new Set(sitemapEntries.map((e) => e.loc)).size, expectedLocs.length);

    // 3. Verify every URL in sitemap.xml: 200, canonical, lang, reciprocal hreflang, x-default, OG, JSON-LD, distinct copy
    const pageHtmlByLoc = new Map();
    for (const entry of sitemapEntries) {
      const res = await prodMf.dispatchFetch(entry.loc, {
        headers: {
          "Accept-Language": "en-US,ja;q=0.9,zh-CN;q=0.8",
          Cookie: "wyj_lang=ja",
          "X-Forwarded-Host": "evil.attacker.example",
        },
        redirect: "manual",
      });
      assert.equal(res.status, 200, `Expected 200 for ${entry.loc}, got ${res.status}`);
      assert.equal(res.headers.get("X-Robots-Tag"), null, `Unexpected X-Robots-Tag on ${entry.loc}`);
      const html = await res.text();
      pageHtmlByLoc.set(entry.loc, html);
      assert.equal(parseMetaTag(html, "name", "robots"), null, `Unexpected meta robots on ${entry.loc}`);

      const expectedLang = entry.loc.includes("/en") ? "en" : entry.loc.includes("/ja") ? "ja" : "zh-CN";
      const htmlLang = html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i)?.[1];
      assert.equal(htmlLang, expectedLang, `Wrong <html lang> on ${entry.loc}`);

      const canonicals = parseLinkTags(html, "canonical");
      assert.deepEqual(canonicals.map((c) => c.href), [entry.loc], `Canonical mismatch on ${entry.loc}`);

      const ogUrl = parseMetaTag(html, "property", "og:url");
      assert.equal(ogUrl, entry.loc, `og:url mismatch on ${entry.loc}`);
      assert.ok(parseMetaTag(html, "property", "og:title"), `Missing og:title on ${entry.loc}`);
      assert.ok(parseMetaTag(html, "property", "og:description"), `Missing og:description on ${entry.loc}`);
      assert.ok(parseMetaTag(html, "property", "og:image")?.startsWith(`${PRODUCTION_ORIGIN}/assets/brand/aeris-og.png`), `Missing og:image on ${entry.loc}`);
      assert.ok(parseMetaTag(html, "name", "twitter:image")?.startsWith(`${PRODUCTION_ORIGIN}/assets/brand/aeris-og.png`), `Missing twitter:image on ${entry.loc}`);
      assert.ok(parseMetaTag(html, "name", "description"), `Missing description on ${entry.loc}`);

      const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
      assert.ok(ldMatch, `Missing JSON-LD on ${entry.loc}`);
      const ld = JSON.parse(ldMatch[1]);
      assert.equal(ld.url, entry.loc);
      assert.equal(ld.inLanguage, expectedLang);
      assert.ok(!JSON.stringify(ld).includes("aggregateRating"), "No fabricated rating");

      const alternates = parseLinkTags(html, "alternate").filter((a) => a.hreflang);
      if (entry.loc.endsWith("/changelog")) {
        assert.equal(alternates.length, 0, "Monolingual changelog must not declare en/ja hreflang");
        assert.ok(html.includes("changelog-2026-12-14-aeris-knowledge-rag"), "Changelog SSR must include newest Web release entry");
        assert.ok(html.includes("v2026.12.14.3"), "Changelog SSR must include latest version");
      } else {
        assert.equal(alternates.length, 4, `Expected 4 hreflang links on ${entry.loc}`);
        assert.deepEqual(
          new Set(alternates.map((a) => a.hreflang)),
          new Set(["zh-CN", "en", "ja", "x-default"]),
        );
        // Check reciprocal hreflang links match sitemap alternates.
        assert.deepEqual(
          alternates.map((a) => `${a.hreflang}=${a.href}`).sort(),
          entry.alternates.map((a) => `${a.hreflang}=${a.href}`).sort(),
        );
      }
      if (entry.loc.includes("/download")) {
        assert.ok(html.includes("v1.3.47 (60)"), `Download SSR missing version on ${entry.loc}`);
        assert.ok(html.includes("209b0393b704323cea6f9208248603ac59217f01266367602650fd23fea2fdbd"), `Download SSR missing SHA on ${entry.loc}`);
      }
    }

    // Ensure trilingual pages have distinct localized content (not identical Chinese copy with different lang tags).
    for (const [zhUrl, enUrl, jaUrl] of [
      ["https://aeris.thewyj.uk/", "https://aeris.thewyj.uk/en", "https://aeris.thewyj.uk/ja"],
      ["https://aeris.thewyj.uk/trial", "https://aeris.thewyj.uk/en/trial", "https://aeris.thewyj.uk/ja/trial"],
      ["https://aeris.thewyj.uk/download", "https://aeris.thewyj.uk/en/download", "https://aeris.thewyj.uk/ja/download"],
    ]) {
      const zhTitle = pageHtmlByLoc.get(zhUrl).match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1];
      const enTitle = pageHtmlByLoc.get(enUrl).match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1];
      const jaTitle = pageHtmlByLoc.get(jaUrl).match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1];
      assert.equal(new Set([zhTitle, enTitle, jaTitle]).size, 3, `Distinct titles required for ${zhUrl}`);
      assert.ok(zhTitle.startsWith("Aeris") && enTitle.startsWith("Aeris") && jaTitle.startsWith("Aeris"), `All titles must start with Aeris for ${zhUrl}`);
      assert.doesNotMatch(enTitle, /\p{Script=Han}/u, `English title must not contain Han: ${enTitle}`);
      assert.match(jaTitle, /[\p{Script=Hiragana}\p{Script=Katakana}]/u, `Japanese title must contain Kana: ${jaTitle}`);
    }

    // 4. Trailing slashes redirect 301 without leaking Host, and unknown/untranslated routes return 404.
    for (const slashPath of ["/en/", "/ja/", "/trial/", "/en/trial/", "/download/", "/changelog/"]) {
      const res = await prodMf.dispatchFetch(`${PRODUCTION_ORIGIN}${slashPath}`, { redirect: "manual" });
      assert.equal(res.status, 301, `Expected 301 for ${slashPath}`);
      assert.equal(res.headers.get("Location"), slashPath.slice(0, -1));
    }
    for (const badPath of ["/en/changelog", "/ja/changelog", "/en/status", "/en/admin", "/zh-cn", "/nonexistent-seo-page", "/package.json", "/.git/config"]) {
      const res = await prodMf.dispatchFetch(`${PRODUCTION_ORIGIN}${badPath}`, { redirect: "manual" });
      assert.equal(res.status, 404, `Expected 404 for ${badPath}, got ${res.status}`);
      assert.match(res.headers.get("X-Robots-Tag") || "", /noindex/);
    }
    const cachedAsset304 = await prodMf.dispatchFetch(`${PRODUCTION_ORIGIN}/styles.css?release=test`, {
      headers: { "If-None-Match": '"seo-verify-etag"' },
    });
    assert.equal(cachedAsset304.status, 304, "304 cached static assets must pass through without 404 HTML rewrite");

    // 5. Public-noindex and private/auth-required routes must all emit noindex & never canonicalize to /.
    for (const noindexPath of [
      "/status", "/terms", "/privacy", "/extension-privacy", "/security-privacy", "/login", "/register", "/forgot-password",
      "/transfer", "/changelog?view=android", "/changelog?view=roadmap", "/share/text/abc123",
      "/select", "/language", "/language/english", "/tools", "/tools/json-format", "/tools/workflows",
      "/finance", "/account", "/recharge", "/admin", "/clipboard",
    ]) {
      const res = await prodMf.dispatchFetch(`${PRODUCTION_ORIGIN}${noindexPath}`, { redirect: "manual" });
      assert.equal(res.status, 200, `Expected 200 shell/page for ${noindexPath}`);
      assert.match(res.headers.get("X-Robots-Tag") || "", /noindex/, `Missing X-Robots-Tag on ${noindexPath}`);
      const html = await res.text();
      if (noindexPath === "/extension-privacy") {
        assert.match(html, /Aeris × DS 浏览器扩展隐私政策/);
        assert.match(html, /Aeris × DS extension privacy policy/);
        assert.doesNotMatch(html, /<script\b/i);
      }
      assert.match(parseMetaTag(html, "name", "robots") || "", /noindex/, `Missing meta robots on ${noindexPath}`);
      assert.equal(parseLinkTags(html, "canonical").length, 0, `Noindex route ${noindexPath} must not emit canonical`);
      assert.equal(parseLinkTags(html, "alternate").filter((a) => a.hreflang).length, 0, `Noindex route ${noindexPath} must not emit hreflang`);
    }

    // 6. Unauthenticated private APIs remain locked and emit X-Robots-Tag: noindex.
    for (const apiPath of ["/api/me", "/api/finance/transactions", "/api/clipboard", "/api/admin/users", "/api/account/display-language"]) {
      const res = await prodMf.dispatchFetch(`${PRODUCTION_ORIGIN}${apiPath}`);
      assert.ok([401, 403, 404].includes(res.status), `Expected auth block on ${apiPath}, got ${res.status}`);
      assert.match(res.headers.get("X-Robots-Tag") || "", /noindex/);
    }

    // 7. Preview environment MUST keep entire site noindex & never mix Production config.
    const previewOrigin = "https://task46-preview.thewyj-uk.pages.dev";
    const prevRobots = await prevMf.dispatchFetch(`${previewOrigin}/robots.txt`);
    assert.equal(prevRobots.status, 200);
    assert.match(prevRobots.headers.get("X-Robots-Tag") || "", /noindex/);
    const prevRobotsTxt = await prevRobots.text();
    assert.doesNotMatch(prevRobotsTxt, /Sitemap:/i, "Preview robots.txt must not advertise Sitemap");

    const prevSitemap = await prevMf.dispatchFetch(`${previewOrigin}/sitemap.xml`);
    assert.equal(prevSitemap.status, 200);
    assert.match(prevSitemap.headers.get("X-Robots-Tag") || "", /noindex/);
    const prevSitemapXml = await prevSitemap.text();
    assert.doesNotMatch(prevSitemapXml, /pages\.dev/, "Sitemap must never contain preview pages.dev URLs");

    for (const pathItem of ["/", "/en", "/ja", "/trial", "/en/trial", "/download", "/en/download", "/changelog"]) {
      const res = await prevMf.dispatchFetch(`${previewOrigin}${pathItem}`, {
        headers: { "X-Forwarded-Host": "evil.attacker.example" },
      });
      assert.equal(res.status, 200);
      assert.match(res.headers.get("X-Robots-Tag") || "", /noindex/, `Preview ${pathItem} missing X-Robots-Tag noindex`);
      const html = await res.text();
      if (pathItem !== "/") {
        assert.match(parseMetaTag(html, "name", "robots") || "", /noindex/, `Preview ${pathItem} missing meta robots noindex`);
      }
      assert.doesNotMatch(html, /evil\.attacker\.example|pages\.dev/, `Preview ${pathItem} leaked preview/attacker host in HTML`);
    }

    console.log("PASS worker SEO, sitemap, robots, canonical, hreflang, 404, auth-API, and preview-noindex checks");
    return prodMf;
  } finally {
    await prevMf.dispose();
  }
}

async function runBrowserChecks(mf) {
  // Bridge Miniflare via a local HTTP server so Playwright can connect over loopback HTTP with JS on & off.
  const server = createServer(async (req, res) => {
    const targetUrl = new URL(req.url, "http://127.0.0.1");
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (k.toLowerCase() === "host") continue;
      if (typeof v === "string") headers.set(k, v);
    }
    const body = ["GET", "HEAD"].includes(req.method) ? undefined : await new Promise((resolve) => {
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => resolve(Buffer.concat(chunks)));
    });
    const mfRes = await mf.dispatchFetch(`${PRODUCTION_ORIGIN}${targetUrl.pathname}${targetUrl.search}`, {
      method: req.method,
      headers,
      body,
      redirect: "manual",
    });
    const outHeaders = {};
    for (const [k, v] of mfRes.headers.entries()) {
      if (k.toLowerCase() === "content-encoding" || k.toLowerCase() === "content-length") continue;
      outHeaders[k] = v;
    }
    res.writeHead(mfRes.status, outHeaders);
    res.end(Buffer.from(await mfRes.arrayBuffer()));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch({ channel: "msedge" });

    // A. No-JS incognito checks (javaScriptEnabled: false)
    const noJsCtx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
    const noJsPage = await noJsCtx.newPage();
    try {
      for (const [route, expectedLang, selector, expectedText] of [
        ["/", "zh-CN", "#guestHomeLauncher", "先在本机试用"],
        ["/en", "en", "#guestHomeLauncher", "Try it on this device"],
        ["/ja", "ja", "#guestHomeLauncher", "この端末で試せます"],
        ["/trial", "zh-CN", "#trialPage", "本机试用"],
        ["/en/trial", "en", "#trialPage", "Try on this device"],
        ["/ja/trial", "ja", "#trialPage", "この端末で体験"],
        ["/download", "zh-CN", "#downloadPage", "v1.3.47 (60)"],
        ["/en/download", "en", "#downloadPage", "Download the stable app"],
        ["/ja/download", "ja", "#downloadPage", "正式版アプリのダウンロード"],
        ["/changelog", "zh-CN", "#changelogPage", "Aeris V6.3"],
      ]) {
        await noJsPage.goto(`${baseUrl}${route}`, { waitUntil: "load" });
        const state = await noJsPage.evaluate((sel) => {
          const el = document.querySelector(sel);
          const rect = el ? el.getBoundingClientRect() : null;
          return {
            lang: document.documentElement.lang,
            title: document.title,
            visible: Boolean(el && rect && rect.width > 0 && rect.height > 0 && getComputedStyle(el).display !== "none"),
            text: el ? el.innerText : "",
            overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
          };
        }, selector);
        assert.equal(state.lang, expectedLang, `No-JS lang mismatch on ${route}`);
        assert.equal(state.visible, true, `No-JS target section not visible on ${route}`);
        assert.ok(state.text.includes(expectedText), `No-JS localized text missing on ${route}`);
        assert.equal(state.overflow, 0, `No-JS horizontal overflow on ${route}`);
      }
    } finally {
      await noJsCtx.close();
    }

    // B. JS-enabled incognito checks: URL language preserved even when browser locale differs, Task45 preference preserved on /, private routes gate to login.
    const jsCtx = await browser.newContext({ locale: "zh-CN", viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
    const jsPage = await jsCtx.newPage();
    const pageErrors = [];
    jsPage.on("pageerror", (e) => pageErrors.push(e.message));
    try {
      for (const [route, expectedLang, selector] of [
        ["/en", "en", "#guestHomeLauncher"],
        ["/ja", "ja", "#guestHomeLauncher"],
        ["/en/trial", "en", "#trialPage"],
        ["/ja/trial", "ja", "#trialPage"],
        ["/en/download", "en", "#downloadPage"],
        ["/ja/download", "ja", "#downloadPage"],
      ]) {
        await jsPage.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
        await jsPage.locator("#entryScreen").waitFor({ state: "detached" });
        await jsPage.locator(selector).waitFor({ state: "visible" });
        assert.equal(await jsPage.locator("html").getAttribute("lang"), expectedLang, `JS boot overwrote URL lang on ${route}`);
        assert.equal(new URL(jsPage.url()).pathname, route, `JS boot unexpectedly redirected ${route}`);
      }
      // Verify SPA navigation from /en to Trial keeps /en/trial.
      await jsPage.goto(`${baseUrl}/en`, { waitUntil: "domcontentloaded" });
      await jsPage.locator("#entryScreen").waitFor({ state: "detached" });
      await jsPage.click("#publicLanguageTrialBtn");
      await jsPage.locator("#trialPage").waitFor({ state: "visible" });
      assert.equal(new URL(jsPage.url()).pathname, "/en/trial");
      assert.equal(await jsPage.locator("html").getAttribute("lang"), "en");

      // Verify unauthenticated private route gates to login.
      await jsPage.goto(`${baseUrl}/finance`, { waitUntil: "domcontentloaded" });
      await jsPage.locator("#authPanel").waitFor({ state: "visible" });
      assert.equal(new URL(jsPage.url()).pathname, "/login");

      assert.deepEqual(pageErrors, []);
    } finally {
      await jsCtx.close();
    }

    // C. Verify Task45 guest browser locale negotiation on / without forced URL redirect.
    const enCtx = await browser.newContext({ locale: "en-US", viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
    const enPage = await enCtx.newPage();
    try {
      await enPage.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded" });
      await enPage.locator("#entryScreen").waitFor({ state: "detached" });
      assert.equal(new URL(enPage.url()).pathname, "/");
      assert.equal(await enPage.locator("html").getAttribute("lang"), "en");
    } finally {
      await enCtx.close();
    }

    console.log("PASS browser no-JS visibility, JS hydration, SPA localized navigation, private route gating, and Task45 locale preservation");
  } finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

const prodMf = await runWorkerChecks();
try {
  await runBrowserChecks(prodMf);
} finally {
  await prodMf.dispose();
}
