import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { Miniflare } from "miniflare";
import { onRequest } from "../functions/api/[[path]].js";
import { onRequest as sitemapOnGet } from "../functions/sitemap.xml.js";
import { hashSecret, PASSWORD_HASH_ITERATIONS, sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { consentStatement } from "../functions/_lib/task27-policy.mjs";
import { executeAccountClosureSteps } from "../functions/_lib/task30-privacy-service.mjs";
import {
  computeWordMetrics,
  escapeHtml,
  extractMarkdownPlainSummary,
  renderSafeMarkdown,
  sanitizeHref,
  sanitizeImageSrc,
} from "../js/profile/markdown.js";
import {
  Task50Error,
  validateHandle,
  validateHttpUrl,
  validateImageUpload,
  validateSlug,
  validateSocialLinks,
} from "../functions/_lib/task50-profile-model.mjs";
import { buildAuthorRssXml } from "../functions/_lib/task50-profile-service.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const MIGRATIONS_DIR = path.join(ROOT, "cloudflare", "migrations");
const ORIGIN = "http://127.0.0.1:8788";

// Minimal valid 1x1 RGBA PNG (IHDR + IDAT + IEND)
const VALID_1X1_PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54,
  0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01,
  0x0d, 0x0a, 0x2d, 0xb4,
  0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44,
  0xae, 0x42, 0x60, 0x82,
]);

function makeOversizedPngHeader(width, height) {
  const bytes = new Uint8Array(VALID_1X1_PNG);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  return bytes;
}

async function loadMigrations(db) {
  const files = (await fs.readdir(MIGRATIONS_DIR))
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort();
  for (const file of files) {
    const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    await db.exec(sql.replace(/\r?\n/g, " "));
  }
}

async function callApi(env, method, route, { sessionToken = "", body = null, rawBody = null, headers = {}, origin = ORIGIN } = {}) {
  const reqHeaders = new Headers({ ...headers });
  if (origin !== null) reqHeaders.set("Origin", origin);
  if (sessionToken) reqHeaders.set("X-Session-Token", sessionToken);
  if (body !== null && !reqHeaders.has("Content-Type")) {
    reqHeaders.set("Content-Type", "application/json");
  }
  const req = new Request(`${ORIGIN}${route}`, {
    method,
    headers: reqHeaders,
    body: rawBody !== null ? rawBody : (body !== null ? JSON.stringify(body) : undefined),
  });
  const tasks = [];
  const res = await onRequest({
    request: req,
    env,
    data: { requestId: `t50-${Date.now()}-${Math.random().toString(16).slice(2, 6)}` },
    waitUntil: (p) => tasks.push(p),
  });
  await Promise.all(tasks);
  const ct = String(res.headers.get("Content-Type") || "");
  const bytes = ct.startsWith("image/") ? new Uint8Array(await res.arrayBuffer()) : null;
  const text = bytes ? "" : await res.text();
  return {
    status: res.status,
    headers: res.headers,
    text,
    bytes,
    json: ct.includes("json") && text ? JSON.parse(text) : null,
  };
}

async function createUser(db, pepper, { id, username, role = "user" }) {
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const expiresAt = new Date(Date.now() + 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const pwHash = await hashSecret("ProfileTest#2026", pepper);
  await db.prepare(
    `INSERT INTO task12_users (
      id, username, username_normalized, password_hash, password_scheme, password_iterations,
      role, registered_at, created_at, updated_at, source_updated_at
    ) VALUES (?1, ?2, ?3, ?4, 'pbkdf2_sha256', ?5, ?6, ?7, ?7, ?7, ?7)`,
  ).bind(id, username, username.toLowerCase(), pwHash, PASSWORD_HASH_ITERATIONS, role, now).run();
  await consentStatement(db, id, "task50-profile-test").run();
  const token = `sess_${id}_${"p".repeat(32)}`.slice(0, 44);
  const digest = await sessionStorageKey(token);
  await db.prepare(
    `INSERT INTO task12_sessions (token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind)
     VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')`,
  ).bind(digest, id, now, expiresAt).run();
  return token;
}

function runPureUnitTests() {
  // Markdown XSS & CSP safety
  assert.equal(escapeHtml(`<script>alert("x")</script>`), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
  assert.equal(sanitizeHref("javascript:alert(1)"), "");
  assert.equal(sanitizeHref("vbscript:msgbox(1)"), "");
  assert.equal(sanitizeHref("data:text/html,<script>1</script>"), "");
  assert.equal(sanitizeHref("https://example.com/path?a=1"), "https://example.com/path?a=1");
  assert.equal(sanitizeHref("/u/alice/blog"), "/u/alice/blog");

  assert.equal(sanitizeImageSrc("https://evil.example/tracker.png"), "");
  assert.equal(sanitizeImageSrc("data:image/svg+xml,<svg onload=alert(1)>"), "");
  assert.equal(sanitizeImageSrc("/api/public-media/pm_x"), "");
  assert.equal(sanitizeImageSrc("/api/public-media/pm_valid1234"), "/api/public-media/pm_valid1234");
  assert.equal(sanitizeImageSrc("/assets/logo.png"), "/assets/logo.png");
  assert.equal(sanitizeImageSrc("blob:http://127.0.0.1/abc"), "");
  assert.equal(sanitizeImageSrc("blob:http://127.0.0.1/abc", { allowBlob: true }), "blob:http://127.0.0.1/abc");

  const unsafeMd = `# Title <img src=x onerror=alert(1)>\n\n<script>alert(1)</script>\n<iframe src="https://evil.com"></iframe>\n\n[Bad](javascript:alert(1)) ![Tracker](https://evil.com/pixel.png) ![Safe](/api/public-media/pm_valid1234)\n\n| A | B |\n| --- | --- |\n| 1 | 2 |`;
  const rendered = renderSafeMarkdown(unsafeMd);
  assert.doesNotMatch(rendered.html, /<script|<iframe|javascript:|src="https:\/\/evil\.com\/pixel\.png"/i);
  assert.match(rendered.html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(rendered.html, /<p>Bad <a href="https:\/\/evil\.com\/pixel\.png"/);
  assert.match(rendered.html, /src="\/api\/public-media\/pm_valid1234"/);
  assert.match(rendered.html, /<table>/);
  assert.equal(rendered.headings.length, 1);

  const metrics = computeWordMetrics("Hello **world** 测试中文文本");
  assert.ok(metrics.wordCount >= 6);
  assert.ok(metrics.readingMinutes >= 1);
  assert.equal(extractMarkdownPlainSummary("# Heading\n\nFirst paragraph **bold**."), "Heading First paragraph bold.");

  // Handle & model validation
  assert.equal(validateHandle("Alice-01"), "alice-01");
  assert.throws(() => validateHandle("admin"), Task50Error);
  assert.throws(() => validateHandle("api"), Task50Error);
  assert.throws(() => validateHandle("ab"), Task50Error);
  assert.throws(() => validateHandle("a--b"), Task50Error);
  assert.equal(validateSlug("hello-world-2026"), "hello-world-2026");
  assert.throws(() => validateSlug("../etc/passwd"), Task50Error);
  assert.throws(() => validateHttpUrl("ftp://bad.example"), Task50Error);
  assert.equal(validateHttpUrl("https://thewyj.uk"), "https://thewyj.uk/");
  assert.deepEqual(
    validateSocialLinks([{ label: "GitHub", url: "https://github.com/WYJ0904" }]),
    [{ label: "GitHub", url: "https://github.com/WYJ0904" }],
  );
  assert.throws(() => validateSocialLinks([{ label: "Bad", url: "javascript:1" }]), Task50Error);

  const parsedPng = validateImageUpload("test.png", "image/png", VALID_1X1_PNG);
  assert.equal(parsedPng.mimeType, "image/png");
  assert.equal(parsedPng.width, 1);
  assert.equal(parsedPng.height, 1);
  assert.throws(() => validateImageUpload("bad.svg", "image/png", new TextEncoder().encode("<svg></svg>")), Task50Error);
  assert.throws(() => validateImageUpload("wide.png", "image/png", makeOversizedPngHeader(9000, 100)), Task50Error);
  console.log("PASS 1. Pure unit tests: Markdown XSS/CSP sanitization & model validators");
}

async function main() {
  runPureUnitTests();

  const mf = new Miniflare({
    modules: true,
    script: "export default { async fetch() { return new Response('ok'); } };",
    d1Databases: { WYJ_DB: "wyj-profile-test-db" },
    r2Buckets: { WYJ_STORAGE: "wyj-profile-test-r2" },
  });
  const db = await mf.getD1Database("WYJ_DB");
  const r2 = await mf.getR2Bucket("WYJ_STORAGE");
  await loadMigrations(db);

  const config = JSON.parse(await fs.readFile(path.join(ROOT, "wrangler.jsonc"), "utf8"));
  const pepper = "task50-synthetic-test-pepper-0123456789";
  const env = {
    ...config.vars,
    WYJ_DB: db,
    WYJ_STORAGE: r2,
    WYJ_ENVIRONMENT: "preview",
    CLOUD_FOUNDATION_ENABLED: "true",
    TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
    TASK13_MEMBERSHIP_ENABLED: "true",
    TASK28_SECURE_FILES_ENABLED: "true",
    TASK30_PRIVACY_ENABLED: "true",
    TASK32_COST_CONTROL_ENABLED: "true",
    TASK50_PUBLIC_PROFILE_ENABLED: "true",
    D1_RATE_LIMIT_ENABLED: "false",
    WYJ_TASK12_PASSWORD_PEPPER: pepper,
    WYJ_TASK14_TEMPORARY_SECRET: "task50-synthetic-temp-secret-0123456",
    WYJ_TASK20_DEVICE_SESSION_SECRET: "task50-synthetic-dev-secret-01234567",
    WYJ_TASK12_SECRET: "task50-synthetic-session-secret-012345",
  };

  try {
    const userA = "u_t50_author_a";
    const userB = "u_t50_author_b";
    const adminId = "u_t50_admin_01";
    const tokenA = await createUser(db, pepper, { id: userA, username: "PrivateLoginEmailA" });
    const tokenB = await createUser(db, pepper, { id: userB, username: "PrivateLoginEmailB" });
    const tokenAdmin = await createUser(db, pepper, { id: adminId, username: "AdminUser50", role: "super_admin" });

    // 2. Auth, CSRF, Default-OFF, Handle isolation
    const unauth = await callApi(env, "GET", "/api/profile/me");
    assert.equal(unauth.status, 401);

    const badOrigin = await callApi(env, "PUT", "/api/profile/me", {
      sessionToken: tokenA,
      origin: "https://evil.example",
      body: { handle: "alice", display_name: "Alice" },
    });
    assert.equal(badOrigin.status, 403);

    const initOverview = await callApi(env, "GET", "/api/profile/me", { sessionToken: tokenA });
    assert.equal(initOverview.status, 200);
    assert.equal(initOverview.json.profile, null);
    assert.equal(initOverview.json.quota.tier, "free");

    // Enabling public without confirm_public must fail
    const noConfirm = await callApi(env, "PUT", "/api/profile/me", {
      sessionToken: tokenA,
      body: { handle: "alice-dev", display_name: "Alice Dev", is_public: true, confirm_public: false },
    });
    assert.equal(noConfirm.status, 400);

    // Reserved handle rejected with 400; valid handle available with 200
    const reservedCheck = await callApi(env, "GET", "/api/profile/handle-check?handle=admin", { sessionToken: tokenA });
    assert.equal(reservedCheck.status, 400);
    assert.equal(reservedCheck.json.code, "profile_handle_reserved");
    const availCheck = await callApi(env, "GET", "/api/profile/handle-check?handle=Alice-Dev", { sessionToken: tokenA });
    assert.equal(availCheck.status, 200);
    assert.equal(availCheck.json.available, true);
    assert.equal(availCheck.json.handle, "alice-dev");

    // Save private profile first (default-OFF)
    const saveDraftProfile = await callApi(env, "PUT", "/api/profile/me", {
      sessionToken: tokenA,
      body: {
        handle: "Alice-Dev",
        display_name: "Alice Studio",
        bio: "Systems writer",
        website_url: "https://thewyj.uk",
        social_links: [{ label: "GitHub", url: "https://github.com/WYJ0904" }],
        is_public: false,
        allow_search_index: false,
      },
    });
    assert.equal(saveDraftProfile.status, 200);
    assert.equal(saveDraftProfile.json.profile.handle, "alice-dev");
    assert.equal(saveDraftProfile.json.profile.is_public, false);

    // Guest cannot view default-OFF profile
    const guestOff = await callApi(env, "GET", "/api/public/u/alice-dev");
    assert.equal(guestOff.status, 404);

    // User B cannot steal alice-dev handle
    const clashCheck = await callApi(env, "PUT", "/api/profile/me", {
      sessionToken: tokenB,
      body: { handle: "ALICE-DEV", display_name: "Bob", is_public: false },
    });
    assert.equal(clashCheck.status, 409);

    // Explicitly turn profile public + indexable
    const openPublic = await callApi(env, "PUT", "/api/profile/me", {
      sessionToken: tokenA,
      body: {
        handle: "alice-dev",
        display_name: "Alice Studio",
        bio: "Systems writer",
        website_url: "https://thewyj.uk",
        social_links: [{ label: "GitHub", url: "https://github.com/WYJ0904" }],
        show_bio: true,
        show_website: true,
        show_social_links: true,
        show_rss: true,
        is_public: true,
        allow_search_index: true,
        confirm_public: true,
        expected_revision: saveDraftProfile.json.profile.revision,
      },
    });
    assert.equal(openPublic.status, 200);
    assert.equal(openPublic.json.profile.is_public, true);

    // Verify guest view exposes public fields and zero private login username/user_id
    const guestOn = await callApi(env, "GET", "/api/public/u/alice-dev");
    assert.equal(guestOn.status, 200);
    assert.equal(guestOn.json.profile.handle, "alice-dev");
    assert.equal(guestOn.json.profile.display_name, "Alice Studio");
    assert.ok(!guestOn.text.includes("PrivateLoginEmailA"));
    assert.ok(!guestOn.text.includes(userA));

    console.log("PASS 2. Default-OFF, confirmation gate, handle uniqueness/reserved & PII isolation");

    // 3. Media upload, ACL, invalid magic bytes, dimension limit & preview vs public
    const badMime = await callApi(env, "POST", "/api/profile/media", {
      sessionToken: tokenA,
      rawBody: "<svg onload='alert(1)'></svg>",
      headers: { "Content-Type": "image/png", "X-File-Name": "evil.png", "X-Media-Purpose": "post_image" },
    });
    assert.equal(badMime.status, 400);

    const tooWide = await callApi(env, "POST", "/api/profile/media", {
      sessionToken: tokenA,
      rawBody: makeOversizedPngHeader(9000, 100),
      headers: { "Content-Type": "image/png", "X-File-Name": "wide.png", "X-Media-Purpose": "post_image" },
    });
    assert.equal(tooWide.status, 400);

    const upPostImg = await callApi(env, "POST", "/api/profile/media", {
      sessionToken: tokenA,
      rawBody: VALID_1X1_PNG,
      headers: { "Content-Type": "image/png", "X-File-Name": "diagram.png", "X-Media-Purpose": "post_image", "X-Alt-Text": "Architecture" },
    });
    assert.equal(upPostImg.status, 201);
    const mediaId = upPostImg.json.media.id;

    const upOrphanImg = await callApi(env, "POST", "/api/profile/media", {
      sessionToken: tokenA,
      rawBody: VALID_1X1_PNG,
      headers: { "Content-Type": "image/png", "X-File-Name": "orphan.png", "X-Media-Purpose": "post_image" },
    });
    assert.equal(upOrphanImg.status, 201);
    const orphanId = upOrphanImg.json.media.id;

    // Unbound post_image must NOT be accessible by guest or User B, even with preview=1
    assert.equal((await callApi(env, "GET", `/api/public-media/${mediaId}`)).status, 404);
    assert.equal((await callApi(env, "GET", `/api/public-media/${mediaId}?preview=1`, { sessionToken: tokenB })).status, 404);
    // Owner preview succeeds
    const ownerMediaPreview = await callApi(env, "GET", `/api/public-media/${mediaId}?preview=1`, { sessionToken: tokenA });
    assert.equal(ownerMediaPreview.status, 200);
    assert.equal(ownerMediaPreview.bytes.length, VALID_1X1_PNG.length);

    console.log("PASS 3. Media magic-byte/dimension rejection, R2 upload & pre-publish private ACL");

    // 4. Blog lifecycle: Idempotency, Draft isolation, Edit-without-publish, Concurrency, Visibility, Pinning
    const createBody = {
      title: "Cloudflare Architecture Notes",
      slug: "cf-arch-notes",
      summary: "How we build edge apps cleanly.",
      category: "Engineering",
      tags: ["cloudflare", "d1"],
      visibility: "public",
      allow_search_index: true,
      is_pinned: true,
      content_md: `# Intro\n\n![Arch](/api/public-media/${mediaId})\n\n<script>alert(1)</script>`,
    };
    const create1 = await callApi(env, "POST", "/api/profile/posts", {
      sessionToken: tokenA,
      headers: { "X-Idempotency-Key": "create-cf-post-1" },
      body: createBody,
    });
    assert.equal(create1.status, 201);
    const postId = create1.json.post.id;
    assert.equal(create1.json.post.status, "draft");

    // Replay returns exact same post without creating duplicate
    const createReplay = await callApi(env, "POST", "/api/profile/posts", {
      sessionToken: tokenA,
      headers: { "X-Idempotency-Key": "create-cf-post-1" },
      body: createBody,
    });
    assert.equal(createReplay.json.post.id, postId);
    assert.equal(createReplay.json.idempotent_replay, true);

    // Draft must remain inaccessible to guests & its bound media must remain 404 to guests!
    assert.equal((await callApi(env, "GET", "/api/public/u/alice-dev/posts/cf-arch-notes")).status, 404);
    assert.equal((await callApi(env, "GET", `/api/public-media/${mediaId}`)).status, 404);

    // Publish post
    const pub1 = await callApi(env, "POST", `/api/profile/posts/${postId}/publish`, {
      sessionToken: tokenA,
      headers: { "X-Idempotency-Key": "pub-cf-post-1" },
      body: { expected_revision: create1.json.post.revision },
    });
    assert.equal(pub1.status, 200);
    assert.equal(pub1.json.post.status, "published");
    assert.equal(pub1.json.post.has_unpublished_changes, false);

    // Now guest CAN read the published post AND its bound media!
    const guestPost = await callApi(env, "GET", "/api/public/u/alice-dev/posts/cf-arch-notes");
    assert.equal(guestPost.status, 200);
    assert.equal(guestPost.json.post.title, "Cloudflare Architecture Notes");
    assert.equal((await callApi(env, "GET", `/api/public-media/${mediaId}`)).status, 200);

    // Edit draft WITHOUT re-publishing -> guest MUST STILL see v1!
    const editDraft = await callApi(env, "PUT", `/api/profile/posts/${postId}`, {
      sessionToken: tokenA,
      body: {
        title: "SECRET UNPUBLISHED V2 TITLE",
        content_md: "# Top secret draft body",
        expected_revision: pub1.json.post.revision,
      },
    });
    assert.equal(editDraft.status, 200);
    assert.equal(editDraft.json.post.has_unpublished_changes, true);
    assert.equal(editDraft.json.post.draft_title, "SECRET UNPUBLISHED V2 TITLE");
    assert.equal(editDraft.json.post.published_title, "Cloudflare Architecture Notes");

    const guestStillV1 = await callApi(env, "GET", "/api/public/u/alice-dev/posts/cf-arch-notes");
    assert.equal(guestStillV1.json.post.title, "Cloudflare Architecture Notes");
    assert.ok(!guestStillV1.text.includes("SECRET UNPUBLISHED V2"));

    // Optimistic locking conflict check (stale revision -> 409)
    const conflict = await callApi(env, "PUT", `/api/profile/posts/${postId}`, {
      sessionToken: tokenA,
      body: { title: "Stale write", expected_revision: pub1.json.post.revision },
    });
    assert.equal(conflict.status, 409);

    // User B IDOR attempt rejected
    assert.equal((await callApi(env, "GET", `/api/profile/posts/${postId}`, { sessionToken: tokenB })).status, 404);
    assert.equal((await callApi(env, "DELETE", `/api/profile/posts/${postId}`, { sessionToken: tokenB })).status, 404);

    // Create Unlisted + Private + Noindex posts to verify SEO, Sitemap, RSS isolation
    const unlistedCreate = await callApi(env, "POST", "/api/profile/posts", {
      sessionToken: tokenA,
      body: { title: "Unlisted Secret Share", slug: "unlisted-secret", visibility: "unlisted", content_md: "Share only body." },
    });
    await callApi(env, "POST", `/api/profile/posts/${unlistedCreate.json.post.id}/publish`, { sessionToken: tokenA, body: {} });

    const privateCreate = await callApi(env, "POST", "/api/profile/posts", {
      sessionToken: tokenA,
      body: { title: "Private Diary Entry", slug: "private-diary", visibility: "private", content_md: "Strictly private diary." },
    });
    await callApi(env, "POST", `/api/profile/posts/${privateCreate.json.post.id}/publish`, { sessionToken: tokenA, body: {} });

    const noindexCreate = await callApi(env, "POST", "/api/profile/posts", {
      sessionToken: tokenA,
      body: { title: "Public Noindex Essay", slug: "public-noindex", visibility: "public", allow_search_index: false, content_md: "Public but noindex." },
    });
    await callApi(env, "POST", `/api/profile/posts/${noindexCreate.json.post.id}/publish`, { sessionToken: tokenA, body: {} });

    // Unlisted readable directly, marked indexable=false, NEVER in public list
    const unlistedGuest = await callApi(env, "GET", "/api/public/u/alice-dev/posts/unlisted-secret");
    assert.equal(unlistedGuest.status, 200);
    assert.equal(unlistedGuest.json.indexable, false);
    assert.match(unlistedGuest.headers.get("X-Robots-Tag") || "", /noindex/i);
    // Private strictly 404 even by direct slug or User B
    assert.equal((await callApi(env, "GET", "/api/public/u/alice-dev/posts/private-diary")).status, 404);
    assert.equal((await callApi(env, "GET", "/api/public/u/alice-dev/posts/private-diary", { sessionToken: tokenB })).status, 404);

    const listGuest = await callApi(env, "GET", "/api/public/u/alice-dev/posts");
    const listSlugs = listGuest.json.posts.map((p) => p.slug);
    assert.ok(listSlugs.includes("cf-arch-notes"));
    assert.ok(listSlugs.includes("public-noindex"));
    assert.ok(!listSlugs.includes("unlisted-secret"));
    assert.ok(!listSlugs.includes("private-diary"));

    // Verify dynamic sitemap & RSS exclusion rules
    const sitemapRes = await sitemapOnGet({
      request: new Request("https://thewyj.uk/sitemap.xml"),
      env: { ...env, WYJ_ENVIRONMENT: "production" },
    });
    const sitemapXml = await sitemapRes.text();
    assert.match(sitemapXml, /\/u\/alice-dev<\/loc>/);
    assert.match(sitemapXml, /\/u\/alice-dev\/blog\/cf-arch-notes<\/loc>/);
    assert.doesNotMatch(sitemapXml, /unlisted-secret|private-diary|public-noindex/);

    const rss = await buildAuthorRssXml(env, "alice-dev", "https://thewyj.uk");
    assert.equal(rss.status, "ok");
    assert.match(rss.xml, /cf-arch-notes/);
    assert.match(rss.xml, /public-noindex/);
    assert.doesNotMatch(rss.xml, /unlisted-secret|private-diary|SECRET UNPUBLISHED/);

    console.log("PASS 4. Blog lifecycle, draft/publish separation, visibility, concurrency, IDOR, sitemap & RSS isolation");

    // 5. Orphan media cleanup + Reporting + Admin Moderation + Withdraw + Trash/Restore + Export
    const cleanupRes = await callApi(env, "POST", "/api/profile/media/cleanup", { sessionToken: tokenA, body: {} });
    assert.equal(cleanupRes.status, 200);
    assert.equal(cleanupRes.json.cleaned_count, 1);
    assert.equal((await callApi(env, "GET", `/api/public-media/${orphanId}?preview=1`, { sessionToken: tokenA })).status, 404);

    // Guest submits report against public post
    const repRes = await callApi(env, "POST", "/api/public/reports", {
      body: { target_type: "post", handle: "alice-dev", slug: "cf-arch-notes", reason: "spam", details: "QA test report" },
    });
    assert.equal(repRes.status, 201);
    const reportId = repRes.json.report_id;

    // Non-admin blocked from admin moderation API
    assert.equal((await callApi(env, "GET", "/api/admin/public-content/reports", { sessionToken: tokenB })).status, 403);

    const adminReports = await callApi(env, "GET", "/api/admin/public-content/reports", { sessionToken: tokenAdmin });
    assert.equal(adminReports.status, 200);
    assert.ok(adminReports.json.reports.some((r) => r.id === reportId));

    // Admin takedown immediately blocks post and media
    const takedown = await callApi(env, "POST", "/api/admin/public-content/moderate", {
      sessionToken: tokenAdmin,
      body: { action: "takedown_post", target_id: postId, report_id: reportId, reason: "Policy violation QA", confirm: true },
    });
    assert.equal(takedown.status, 200);
    assert.equal((await callApi(env, "GET", "/api/public/u/alice-dev/posts/cf-arch-notes")).status, 404);
    assert.equal((await callApi(env, "GET", `/api/public-media/${mediaId}`)).status, 404);

    const auditCount = await db.prepare("SELECT COUNT(*) AS cnt FROM task50_audit_logs WHERE target_id = ?1").bind(postId).first();
    assert.ok(auditCount.cnt >= 2);

    // Restore post -> accessible again
    const restoreMod = await callApi(env, "POST", "/api/admin/public-content/moderate", {
      sessionToken: tokenAdmin,
      body: { action: "restore_post", target_id: postId, reason: "Appeal approved", confirm: true },
    });
    assert.equal(restoreMod.status, 200);
    assert.equal((await callApi(env, "GET", "/api/public/u/alice-dev/posts/cf-arch-notes")).status, 200);

    // Withdraw -> Trash -> Restore
    assert.equal((await callApi(env, "POST", `/api/profile/posts/${postId}/withdraw`, { sessionToken: tokenA, body: {} })).status, 200);
    assert.equal((await callApi(env, "GET", "/api/public/u/alice-dev/posts/cf-arch-notes")).status, 404);
    assert.equal((await callApi(env, "DELETE", `/api/profile/posts/${postId}`, { sessionToken: tokenA })).status, 200);
    assert.equal((await callApi(env, "POST", `/api/profile/posts/${postId}/restore`, { sessionToken: tokenA, body: {} })).status, 200);

    // Export data contains posts & media
    const exp = await callApi(env, "GET", "/api/profile/export", { sessionToken: tokenA });
    assert.equal(exp.status, 200);
    assert.ok(exp.json.data.posts.length >= 4);

    console.log("PASS 5. Orphan cleanup, reporting, admin moderation/audit, withdraw/trash/restore & JSON export");

    // 6. Handle change + 302 redirect + cooldown + Closing profile + Task 30 Erasure
    const rename = await callApi(env, "PUT", "/api/profile/me", {
      sessionToken: tokenA,
      body: {
        handle: "alice-studio-new",
        display_name: "Alice Studio",
        bio: "Renamed",
        is_public: true,
        confirm_public: true,
      },
    });
    assert.equal(rename.status, 200);
    assert.equal(rename.json.profile.handle, "alice-studio-new");

    const oldLookup = await callApi(env, "GET", "/api/public/u/alice-dev");
    assert.equal(oldLookup.status, 200);
    assert.equal(oldLookup.json.redirected, true);
    assert.equal(oldLookup.json.target_handle, "alice-studio-new");

    // Second rename within 7-day cooldown must fail
    const cooldownDeny = await callApi(env, "PUT", "/api/profile/me", {
      sessionToken: tokenA,
      body: { handle: "alice-third", display_name: "Alice Studio", is_public: true, confirm_public: true },
    });
    assert.equal(cooldownDeny.status, 429);

    // Close public profile -> immediately 404 everywhere
    const closeProf = await callApi(env, "PUT", "/api/profile/me", {
      sessionToken: tokenA,
      body: { handle: "alice-studio-new", display_name: "Alice Studio", is_public: false },
    });
    assert.equal(closeProf.status, 200);
    assert.equal((await callApi(env, "GET", "/api/public/u/alice-studio-new")).status, 404);
    assert.equal((await callApi(env, "GET", "/api/public/u/alice-dev")).status, 404);

    // Re-publish post and verify Task 30 account closure removes D1 + R2 completely
    const tableSet = new Set(["task12_users", "task12_sessions", "task50_profiles", "task50_handle_redirects", "task50_posts", "task50_media", "task33_idempotency_records"]);
    const mediaRowBefore = await db.prepare("SELECT r2_key FROM task50_media WHERE id = ?1").bind(mediaId).first();
    assert.ok(mediaRowBefore?.r2_key);
    assert.ok((await r2.get(mediaRowBefore.r2_key)) !== null);

    await executeAccountClosureSteps(db, userA, new Date().toISOString(), tableSet, { storage: r2 });
    const profAfter = await db.prepare("SELECT COUNT(*) AS cnt FROM task50_profiles WHERE user_id = ?1").bind(userA).first();
    const postAfter = await db.prepare("SELECT COUNT(*) AS cnt FROM task50_posts WHERE user_id = ?1").bind(userA).first();
    const mediaAfter = await db.prepare("SELECT COUNT(*) AS cnt FROM task50_media WHERE user_id = ?1").bind(userA).first();
    assert.equal(profAfter.cnt, 0);
    assert.equal(postAfter.cnt, 0);
    assert.equal(mediaAfter.cnt, 0);
    assert.equal(await r2.get(mediaRowBefore.r2_key), null);

    console.log("PASS 6. Handle rename/redirect/cooldown, profile closure & Task 30 full D1+R2 erasure");
    console.log("ALL TASK 50 MINIFLARE/D1/R2/SECURITY/SEO TESTS PASSED.");
  } finally {
    await mf.dispose();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
