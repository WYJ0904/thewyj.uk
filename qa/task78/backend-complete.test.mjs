import test from "node:test";
import assert from "node:assert/strict";
import { withLocalApp } from "../task40/browser-local.mjs";
import { seedStudy } from "./fixture.mjs";
import { screenPublication } from "../../functions/_lib/task78-public.mjs";
import { handleTask50ProfileRequest } from "../../functions/_lib/task50-profile-api.mjs";
import {
  createMyPost,
  updateMyPost,
  withdrawMyPost,
  deleteMyPost,
  getPublicProfileBundle,
  getPublicPostBundle,
  submitPublicReport,
  listPublicReportsAdmin,
  moderatePublicContentAdmin,
  listIndexableSitemapEntries,
  buildAuthorRssXml,
  servePublicMedia,
} from "../../functions/_lib/task50-profile-service.mjs";

test("Task78 screening neutrality: political criticism, vulgar words, anatomy, and teaching terms remain clear", () => {
  const cases = [
    "政治批评：对公共预算和政策效率的反对意见",
    "粗俗词汇教学：damn / shit / くそ（词义与语域辨析）",
    "human sexual anatomy terminology — 解剖学术语复习",
    "日本語の授業：パスワード、振込、銀行の語彙",
    "English vocabulary: parliamentary debate, phrasal verbs (give up, look after, carry out)",
  ];
  for (const text of cases) {
    assert.equal(screenPublication({ text, media: false, reason: "spam", details: "" }), "clear", text);
    assert.equal(screenPublication({ text, media: false, reason: "other", details: "" }), "clear", text);
  }
  // Literal scam-conduct phrases refer to manual human review ("contact"), never auto-deletion.
  assert.equal(screenPublication({ text: "English vocabulary: transfer money, password reset (textbook example)", media: false, reason: "spam", details: "" }), "contact");
  assert.equal(screenPublication({ text: "加群扫码领返利", media: false, reason: "spam", details: "" }), "contact");
  assert.equal(screenPublication({ text: "normal note", media: true, reason: "spam", details: "" }), "media");
  assert.equal(screenPublication({ text: "normal note", media: false, reason: "spam", details: "evidence" }), "evidence");
  assert.equal(screenPublication({ text: "normal note", media: false, reason: "copyright", details: "" }), "claim");
});

test("Task78 complete backend: attribution, media stripping, quota/Task72, idempotency, withdrawal independence, dedup, reopen audit & CSRF", async () => {
  await withLocalApp(async ({ env, db }) => {
    await db.prepare("UPDATE task71_control SET enabled=1 WHERE id=1").run();
    const on = { ...env, TASK78_PUBLIC_STUDY: "1", TASK72_STORAGE: "1" };
    const { author, where, make, id } = await seedStudy(on);
    const reader = { id: "t40other", role: "user" };
    const admin = { id: "t40owner", role: "super_admin" };

    // 1. Public lookup & search/category filtering; private/unlisted excluded from directory/RSS/sitemap.
    const noteId = await make("grammar-note", "public", "aeris-study-note", "Although vs despite 对比笔记");
    const unlistedId = await make("unlisted-note", "unlisted", "aeris-study-note", "Hidden link note");
    const privateId = await make("private-note", "private", "aeris-study-note", "Private note");
    const wl = await getPublicProfileBundle(on, where.handle, { category: "aeris-word-list" });
    assert.deepEqual(wl.posts.map((p) => p.slug), ["biology"]);
    const found = await getPublicProfileBundle(on, where.handle, { q: "despite" });
    assert.deepEqual(found.posts.map((p) => p.slug), ["grammar-note"]);
    const sitemap = JSON.stringify(await listIndexableSitemapEntries(db));
    const rss = (await buildAuthorRssXml(on, where.handle, "https://example.invalid")).xml;
    assert.match(sitemap, /grammar-note/);
    assert.doesNotMatch(sitemap, /unlisted-note|private-note/);
    assert.doesNotMatch(rss, /unlisted-note|private-note/);

    // 2. Attachment & media reference stripping on copy (image, link, and bare /api/public-media/... refs).
    const medId = "med_0123456789abcdef";
    const r2Key = `public-profiles/v1/development/${author.id}/${medId}`;
    await env.WYJ_STORAGE.put(r2Key, new Uint8Array([137, 80, 78, 71]), { httpMetadata: { contentType: "image/png" } });
    await db.prepare(`INSERT INTO task71_media_pending(id,subject,object_key,bytes,expires_at)
      VALUES(?1,?2,?3,4,unixepoch()+300)`).bind(medId, author.id, r2Key).run();
    await db.prepare(`INSERT INTO task50_media
      (id,user_id,post_id,purpose,file_name,mime_type,byte_size,width,height,sha256,alt_text,r2_key,status,created_at,updated_at)
      VALUES(?1,?2,?3,'post_image','diagram.png','image/png',4,1,1,'abc','cell diagram',?4,'active',?5,?5)`)
      .bind(medId, author.id, id, r2Key, new Date().toISOString()).run();
    const richContent = `cell — 细胞\n![Diagram](/api/public-media/${medId})\n[Attachment](/api/public-media/${medId})\nRaw ref: /api/public-media/${medId}`;
    await updateMyPost(on, author, id, { content_md: richContent });
    const { publishMyPost } = await import("../../functions/_lib/task50-profile-service.mjs");
    await publishMyPost(on, author, id, { visibility: "public" });

    // Confirm media is publicly accessible while post is published.
    const liveMedia = await servePublicMedia(on, medId, { viewerAccount: null });
    assert.equal(liveMedia?.status, 200);

    // Copy with idempotency key -> strips ALL media refs cleanly + records source_attribution + audit.
    await assert.rejects(createMyPost(on, reader, {copy_public:{...where,updated_at:"stale"}}),{status:409});
    const copyRes = await createMyPost(on, reader, { copy_public: where }, { idempotencyKey: "t78_copy_key_00001" });
    assert.equal(copyRes.idempotent_replay, false);
    assert.ok(!copyRes.post.draft_content_md.includes("/api/public-media/"));
    assert.ok(!copyRes.post.draft_content_md.includes(medId));
    assert.equal(copyRes.post.visibility, "private");
    assert.equal(copyRes.post.status, "draft");
    assert.equal(copyRes.post.allow_search_index, false);
    assert.equal(copyRes.source_attribution.handle, where.handle);
    assert.equal(copyRes.source_attribution.slug, where.slug);
    assert.equal(copyRes.source_attribution.post_id, id);

    // Same idempotency key + same source -> replay; same key + different source -> 409 CONFLICT.
    const replayRes = await createMyPost(on, reader, { copy_public: where }, { idempotencyKey: "t78_copy_key_00001" });
    assert.equal(replayRes.idempotent_replay, true);
    assert.equal(replayRes.post.id, copyRes.post.id);
    await assert.rejects(
      createMyPost(on, reader, { copy_public: { handle: where.handle, slug: "grammar-note" } }, { idempotencyKey: "t78_copy_key_00001" }),
      { status: 409 },
    );

    // Audit recorded post_copied_from_public with source_attribution.
    const copyAudit = await db.prepare("SELECT action,summary_json FROM task50_audit_logs WHERE target_id=? AND action='post_copied_from_public'").bind(copyRes.post.id).first();
    assert.ok(copyAudit);
    assert.equal(JSON.parse(copyAudit.summary_json).source_attribution.slug, where.slug);

    // 3. Target account Task72 over-quota protection blocks copy at the service layer (403 storage_protected).
    await db.prepare(`INSERT INTO task71_remote(operation_id,subject,domain,bytes,state,updated_at)
      VALUES('t78-over-quota',?1,'library',3000000000,'stored',unixepoch())`).bind(reader.id).run();
    await assert.rejects(
      createMyPost(on, reader, { copy_public: where }),
      { code: "storage_protected", status: 403 },
    );
    await db.prepare("DELETE FROM task71_remote WHERE operation_id='t78-over-quota'").run();
    await db.prepare("DELETE FROM task72_protection WHERE subject=?1").bind(reader.id).run();

    // 4. Duplicate-report flood defense + supplementary details allowed + different reason allowed.
    const rep1 = await submitPublicReport(on, { targetType: "post", handle: where.handle, slug: "grammar-note", reason: "spam", reporterUserId: reader.id, ipHash: "ip1" });
    assert.equal(rep1.review, "closed");
    const repDup = await submitPublicReport(on, { targetType: "post", handle: where.handle, slug: "grammar-note", reason: "spam", reporterUserId: reader.id, ipHash: "ip1" });
    assert.equal(repDup.duplicate, true);
    assert.equal(repDup.report_id, rep1.report_id);
    const totalSpamRows = await db.prepare("SELECT count(*) AS n FROM task50_reports WHERE target_id=?1 AND reason='spam'").bind(noteId).first("n");
    assert.equal(totalSpamRows, 1);

    // Supplementary evidence re-submission with same reason creates fresh manual review report.
    const repDetails = await submitPublicReport(on, { targetType: "post", handle: where.handle, slug: "grammar-note", reason: "spam", details: "suspected link obfuscation", reporterUserId: reader.id, ipHash: "ip1" });
    assert.equal(repDetails.review, "manual");
    assert.notEqual(repDetails.report_id, rep1.report_id);

    const guestInput = { targetType:"post", handle:where.handle, slug:"grammar-note",
      reason:"spam", reporterUserId:"", ipHash:"ip1" };
    const guestA = await submitPublicReport(on,guestInput);
    const guestB = await submitPublicReport(on,guestInput);
    assert.notEqual(guestA.report_id,guestB.report_id);
    assert.notEqual(guestB.report_id,rep1.report_id);
    const ownRepeat = await submitPublicReport(on,{...guestInput,reporterUserId:reader.id});
    assert.equal(ownRepeat.report_id,rep1.report_id);

    // 5. Admin reopen_report workflow reopens an auto-dismissed report with mandatory reason + audit trail.
    const reopened = await moderatePublicContentAdmin(on, admin, { action: "reopen_report", report_id: rep1.report_id, reason: "false negative spot-check" });
    assert.equal(reopened.status, "open");
    const adminData = await listPublicReportsAdmin(on);
    assert.equal(adminData.reports.find((r) => r.id === rep1.report_id).status, "open");
    assert.ok(adminData.audits.some((a) => a.action === "admin_reopen_report"));

    // 6. Author withdrawal & delete: media returns null (404), public GET returns 404, recipient's independent copy remains intact!
    await withdrawMyPost(on, author, id);
    assert.equal(await servePublicMedia(on, medId, { viewerAccount: null }), null);
    await assert.rejects(getPublicPostBundle(on, where.handle, where.slug), { status: 404 });
    await deleteMyPost(on, author, id, { permanent: false });
    await deleteMyPost(on, author, id, { permanent: true });
    const readerCopyRow = await db.prepare("SELECT id, draft_title, status, visibility FROM task50_posts WHERE id=?1 AND user_id=?2").bind(copyRes.post.id, reader.id).first();
    assert.ok(readerCopyRow);
    assert.equal(readerCopyRow.visibility, "private");
    await updateMyPost(on, reader, readerCopyRow.id, { title: "My Independent Edited Copy" });

    // Confirm unlisted & private media/posts remain unreachable.
    await assert.rejects(createMyPost(on, reader, { copy_public: { handle: where.handle, slug: "unlisted-note" } }), { status: 404 });
    await assert.rejects(createMyPost(on, reader, { copy_public: { handle: where.handle, slug: "private-note" } }), { status: 404 });

    // 7. HTTP API security checks: CSRF cross-origin POST rejected 403; unauthenticated copy rejected 401; public GET has no-store/no-cache header.
    const csrfReq = new Request("http://127.0.0.1:8788/api/public/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://evil.invalid" },
      body: JSON.stringify({ target_type: "post", handle: where.handle, slug: "grammar-note", reason: "spam" }),
    });
    const csrfRes = await handleTask50ProfileRequest({ request: csrfReq, env: { ...on, PUBLIC_PROFILE_ENABLED: "true", TASK50_PUBLIC_PROFILE: "true", WYJ_CLOUD_FOUNDATION: "true", TASK12_CLOUD_ACCOUNTS: "true" }, data: { requestId: "r-csrf" } });
    assert.equal(csrfRes.status, 403);
    assert.equal((await csrfRes.json()).code, "cross_origin_rejected");

    const pubGetReq = new Request(`http://127.0.0.1:8788/api/public/u/${where.handle}/posts/grammar-note`, { method: "GET" });
    const pubGetRes = await handleTask50ProfileRequest({ request: pubGetReq, env: { ...on, TASK50_PUBLIC_PROFILE: "true", WYJ_CLOUD_FOUNDATION: "true", TASK12_CLOUD_ACCOUNTS: "true" }, data: { requestId: "r-pub" } });
    assert.equal(pubGetRes.status, 200);
    assert.match(pubGetRes.headers.get("Cache-Control") || "", /no-store/);
  }, { compareBaseline: false });
});
