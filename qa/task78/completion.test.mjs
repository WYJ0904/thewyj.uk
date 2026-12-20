import test from "node:test";
import assert from "node:assert/strict";
import { withLocalApp } from "../task40/browser-local.mjs";
import { seedStudy } from "./fixture.mjs";
import { screenPublicationDetail } from "../../functions/_lib/task78-public.mjs";
import { handleTask50ProfileRequest } from "../../functions/_lib/task50-profile-api.mjs";
import {
  createMyPost,
  deleteMyPost,
  getMyPost,
  getMyPostStudyPreview,
  getPublicPostBundle,
  listMyAppeals,
  listMyPostRevisions,
  listMyPosts,
  listMySubmittedReports,
  listPublicReportsAdmin,
  moderatePublicContentAdmin,
  previewCopyPublicStudy,
  publishMyPost,
  restoreMyPost,
  searchPublicContent,
  servePublicMedia,
  submitMyAppeal,
  submitPublicReport,
  updateMyPost,
  upsertMyProfile,
  withdrawMyPost,
} from "../../functions/_lib/task50-profile-service.mjs";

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

async function seedMediaRow(env, db, { id, userId, postId = "", purpose = "post_image", putR2 = true }) {
  const r2Key = `public-profiles/v1/development/${userId}/${id}`;
  if (putR2) {
    await env.WYJ_STORAGE.put(r2Key, VALID_1X1_PNG, { httpMetadata: { contentType: "image/png" } });
  }
  await db.prepare(`INSERT INTO task71_media_pending(id,subject,object_key,bytes,expires_at)
    VALUES(?1,?2,?3,?4,unixepoch()+300)`).bind(id, userId, r2Key, VALID_1X1_PNG.byteLength).run();
  await db.prepare(`INSERT INTO task50_media
    (id,user_id,post_id,purpose,file_name,mime_type,byte_size,width,height,sha256,alt_text,r2_key,status,created_at,updated_at)
    VALUES(?1,?2,?3,?4,'img.png','image/png',?5,1,1,'sha','diagram',?6,'active',?7,?7)`)
    .bind(id, userId, postId, purpose, VALID_1X1_PNG.byteLength, r2Key, new Date().toISOString()).run();
  return r2Key;
}

test("Task78 screening detail flags malicious URI schemes while keeping political/vulgar/anatomy/teaching terms clear", () => {
  const mal = screenPublicationDetail({ text: "Click javascript:alert(1)", media: false, reason: "spam", details: "" });
  assert.equal(mal.verdict, "malicious_link");
  assert.equal(mal.rule, "unsafe_uri_scheme");
  const clear = screenPublicationDetail({ text: "政治批评、粗俗词 damn、人体解剖术语、日本語の勉強", media: false, reason: "spam", details: "" });
  assert.equal(clear.verdict, "clear");
  assert.equal(clear.rule, "no_anomaly");
});

test("Task78 completion: default-private, version token, media copy & rollback, ref-safe delete, search, flood limit, appeals & notifications", async () => {
  await withLocalApp(async ({ env, db }) => {
    await db.prepare("UPDATE task71_control SET enabled=1 WHERE id=1").run();
    const on = { ...env, TASK78_PUBLIC_STUDY: "1", TASK72_STORAGE: "1" };
    const { author, where, make, id } = await seedStudy(on);
    const reader = { id: "t40other", role: "user" };
    const admin = { id: "t40owner", role: "super_admin" };

    // 1. Default visibility is private and allow_search_index is false when omitted.
    const defaultPost = await createMyPost(on, author, {
      slug: "default-private-check",
      title: "Unlisted? No, Private Default",
      content_md: "Should stay private by default.",
    });
    assert.equal(defaultPost.post.visibility, "private");
    assert.equal(defaultPost.post.allow_search_index, false);

    // 2. Opaque version_token does not change on unpublished draft edits; changes on publish.
    const pubV1 = await getPublicPostBundle(on, where.handle, where.slug);
    assert.match(pubV1.post.version_token, /^v1_[a-f0-9]{20}$/);
    await updateMyPost(on, author, id, { title: "Draft-only edit v2", content_md: "secret draft line" });
    const pubStillV1 = await getPublicPostBundle(on, where.handle, where.slug);
    assert.equal(pubStillV1.post.version_token, pubV1.post.version_token);

    // 3. Seed two author media objects + one reader-owned private media object (to verify no bypass).
    const med1 = "med_copy_source_0001";
    const med2 = "med_copy_source_0002";
    const otherMed = "med_foreign_priv_0003";
    const key1 = await seedMediaRow(on, db, { id: med1, userId: author.id, postId: id });
    await seedMediaRow(on, db, { id: med2, userId: author.id, postId: id });
    await seedMediaRow(on, db, { id: otherMed, userId: reader.id, postId: "" });

    await updateMyPost(on, author, id, {
      title: "Biology · 生物",
      cover_media_id: med1,
      content_md: `cell — 细胞\nheart — 心脏\n![Diagram1](/api/public-media/${med1})\n![Diagram2](/api/public-media/${med2})`,
    });
    await publishMyPost(on, author, id, { visibility: "public", allow_search_index: true });
    const pubV2 = await getPublicPostBundle(on, where.handle, where.slug);
    assert.notEqual(pubV2.post.version_token, pubV1.post.version_token);

    // Public media Cache-Control must revalidate immediately on revocation.
    const pubMediaRes = await servePublicMedia(on, med1, { viewerAccount: null });
    assert.equal(pubMediaRes.status, 200);
    assert.match(pubMediaRes.headers.get("Cache-Control") || "", /no-cache.*must-revalidate/);

    // 4. Copy preview: checks version_token, media bytes, recipient quota, study items (no DB write).
    await assert.rejects(
      previewCopyPublicStudy(on, reader, { handle: where.handle, slug: where.slug, version_token: pubV1.post.version_token }),
      { code: "study_source_changed", status: 409 },
    );
    const preview = await previewCopyPublicStudy(on, reader, {
      handle: where.handle,
      slug: where.slug,
      version_token: pubV2.post.version_token,
    });
    assert.equal(preview.source.study_format, "markdown_note");
    assert.equal(preview.media.copyable_count, 2);
    assert.equal(preview.media.required_bytes, VALID_1X1_PNG.byteLength * 2);
    assert.equal(preview.recipient.can_copy_media, true);

    // 5. Partial copy failure rollback: delete med2's R2 blob so 2nd object copy fails.
    const key2 = `public-profiles/v1/development/${author.id}/${med2}`;
    await env.WYJ_STORAGE.delete(key2);
    await assert.rejects(
      createMyPost(on, reader, {
        copy_public: { handle: where.handle, slug: where.slug, version_token: pubV2.post.version_token, copy_media: true },
      }),
      { code: "profile_media_missing", status: 409 },
    );
    const readerMediaAfterRollback = await db.prepare(
      "SELECT COUNT(*) AS n FROM task50_media WHERE user_id=?1 AND id!=?2",
    ).bind(reader.id, otherMed).first("n");
    assert.equal(readerMediaAfterRollback, 0);
    const readerPostsAfterRollback = await db.prepare(
      "SELECT COUNT(*) AS n FROM task50_posts WHERE user_id=?1",
    ).bind(reader.id).first("n");
    assert.equal(readerPostsAfterRollback, 0);

    // Restore med2 blob and perform a real lawful media copy.
    await env.WYJ_STORAGE.put(key2, VALID_1X1_PNG, { httpMetadata: { contentType: "image/png" } });
    const copied = await createMyPost(on, reader, {
      copy_public: { handle: where.handle, slug: where.slug, version_token: pubV2.post.version_token, copy_media: true },
    }, { idempotencyKey: "t78_media_copy_0001" });
    assert.equal(copied.post.visibility, "private");
    assert.equal(copied.source_attribution.media_mode, "copied");
    assert.equal(copied.source_attribution.copied_media.length, 2);
    assert.ok(!copied.post.draft_content_md.includes(med1));
    assert.ok(!copied.post.draft_content_md.includes(med2));
    const copiedMed1 = copied.source_attribution.copied_media[0].media_id;
    assert.ok(copied.post.draft_content_md.includes(`/api/public-media/${copiedMed1}`));

    // Attribution persists across getMyPost and listMyPosts.
    const fetchedCopy = await getMyPost(on, reader, copied.post.id);
    assert.equal(fetchedCopy.post.source_attribution.slug, where.slug);
    const listedCopies = await listMyPosts(on, reader, { status: "active" });
    assert.equal(listedCopies.posts.find((p) => p.id === copied.post.id).source_attribution.handle, where.handle);

    // Read-only Task26 study preview does not insert into task26_learning_events.
    const eventsBefore = await db.prepare("SELECT COUNT(*) AS n FROM task26_learning_events WHERE user_id=?1").bind(reader.id).first("n");
    const studyPreview = await getMyPostStudyPreview(on, reader, copied.post.id);
    assert.equal(studyPreview.source_attribution.post_id, id);
    const eventsAfter = await db.prepare("SELECT COUNT(*) AS n FROM task26_learning_events WHERE user_id=?1").bind(reader.id).first("n");
    assert.equal(eventsAfter, eventsBefore);

    // 6. Pure word list extraction check.
    const pureWl = await createMyPost(on, reader, {
      slug: "pure-wl",
      title: "Pure Word List",
      category: "aeris-word-list",
      content_md: "apple — 苹果\nbanana\t香蕉",
    });
    const wlPreview = await getMyPostStudyPreview(on, reader, pureWl.post.id);
    assert.equal(wlPreview.format, "word_list");
    assert.equal(wlPreview.count, 2);

    // 7. Reference-safe permanent delete: med1 referenced by author's profile avatar must survive permanent post delete.
    await upsertMyProfile(on, author, { avatar_media_id: med1 });
    const tempPost = await createMyPost(on, author, {
      slug: "temp-ref-post",
      title: "Temp Post",
      visibility: "private",
      content_md: "Temp",
    });
    await db.prepare("UPDATE task50_media SET post_id=?1 WHERE id=?2").bind(tempPost.post.id, med1).run();
    await deleteMyPost(on, author, tempPost.post.id, { permanent: false });
    await deleteMyPost(on, author, tempPost.post.id, { permanent: true });
    const survivingMed1 = await db.prepare("SELECT status, post_id FROM task50_media WHERE id=?1").bind(med1).first();
    assert.equal(survivingMed1.status, "active");
    assert.equal(survivingMed1.post_id, "");
    assert.ok(await env.WYJ_STORAGE.head(key1));

    // 8. Owner-only revision history records lifecycle transitions.
    const revs = await listMyPostRevisions(on, author, id);
    assert.ok(revs.revisions.some((r) => r.event_type === "create"));
    assert.ok(revs.revisions.some((r) => r.event_type === "publish"));
    await assert.rejects(listMyPostRevisions(on, reader, id), { status: 404 });

    // 9. Cross-author public search excludes default-noindex, private, unlisted, noindex, withdrawn, deleted & takedown.
    const defaultNoindexPost = await createMyPost(on, author, {
      slug: "public-default-noindex",
      title: "Quantum default noindex",
      visibility: "public",
      category: "aeris-study-note",
      content_md: "Quantum default noindex",
    });
    await publishMyPost(on, author, defaultNoindexPost.post.id, { visibility: "public" });
    const searchablePost = await createMyPost(on, author, {
      slug: "public-searchable",
      title: "Quantum grammar guide",
      visibility: "public",
      allow_search_index: true,
      category: "aeris-study-note",
      content_md: "Quantum grammar guide",
    });
    await publishMyPost(on, author, searchablePost.post.id, { visibility: "public", allow_search_index: true });
    await make("unlisted-hidden", "unlisted", "aeris-study-note", "Quantum unlisted secret");
    const noindexPost = await createMyPost(on, author, {
      slug: "public-noindex",
      title: "Quantum noindex note",
      visibility: "public",
      allow_search_index: false,
      content_md: "Quantum noindex content",
    });
    await publishMyPost(on, author, noindexPost.post.id, { visibility: "public", allow_search_index: false });
    const searchRes = await searchPublicContent(on, { q: "quantum" });
    assert.deepEqual(searchRes.items.map((x) => x.slug), ["public-searchable"]);

    // 10. Author withdrawal revokes public access & search, while reader's copied media remains accessible to reader!
    await withdrawMyPost(on, author, id);
    await assert.rejects(getPublicPostBundle(on, where.handle, where.slug), { status: 404 });
    const readerOwnCopyMedia = await servePublicMedia(on, copiedMed1, { viewerAccount: reader, preview: true });
    assert.equal(readerOwnCopyMedia?.status, 200);
    // Stranger still cannot access reader's private copied media.
    assert.equal(await servePublicMedia(on, copiedMed1, { viewerAccount: null }), null);

    // 11. Report meta, flood protection, admin private-draft guard, filtering, notifications & appeals.
    const pubNote = await make("appeal-target", "public", "aeris-study-note", "Regular study content for appeal test");
    const rep = await submitPublicReport(on, {
      targetType: "post", handle: where.handle, slug: "appeal-target",
      reason: "copyright", details: "need manual check", reporterUserId: reader.id, ipHash: "h1",
    });
    const meta = await db.prepare("SELECT screen_verdict, screen_rule, target_revision FROM task78_report_meta WHERE report_id=?1").bind(rep.report_id).first();
    assert.equal(meta.screen_verdict, "claim");
    assert.equal(meta.screen_rule, "reason_copyright");
    assert.ok(meta.target_revision >= 1);

    // Flood cap: 4 more reports with distinct details succeed, 6th throws 429 report_flood_limited.
    for (let i = 0; i < 4; i += 1) {
      await submitPublicReport(on, {
        targetType: "post", handle: where.handle, slug: "appeal-target",
        reason: "other", details: `extra detail ${i}`, reporterUserId: reader.id, ipHash: "h1",
      });
    }
    await assert.rejects(
      submitPublicReport(on, {
        targetType: "post", handle: where.handle, slug: "appeal-target",
        reason: "other", details: "extra detail flood", reporterUserId: reader.id, ipHash: "h1",
      }),
      { code: "report_flood_limited", status: 429 },
    );

    // Signed-in reporter sees only their own submissions (no internal notes/IPs).
    const myReports = await listMySubmittedReports(on, reader);
    assert.ok(myReports.reports.some((r) => r.report_id === rep.report_id));
    assert.ok(!("reporter_ip_hash" in myReports.reports[0]));

    // Admin CANNOT take down a strictly private draft post.
    await assert.rejects(
      moderatePublicContentAdmin(on, admin, { action: "takedown_post", target_id: defaultPost.post.id, reason: "must fail" }),
      { code: "blog_post_not_public", status: 404 },
    );

    // Admin filters reports queue by verdict=claim & status=open.
    const filteredQueue = await listPublicReportsAdmin(on, { status: "open", verdict: "claim" });
    assert.ok(filteredQueue.reports.some((r) => r.id === rep.report_id));
    assert.ok(filteredQueue.reports.every((r) => r.screen_verdict === "claim" && r.status === "open"));

    // Admin takedown sends notification to author & reporter, revokes index & public search.
    await moderatePublicContentAdmin(on, admin, {
      action: "takedown_post", target_id: pubNote, report_id: rep.report_id, reason: "temporary verification",
    });
    const idxRevoked = await db.prepare(
      "SELECT action FROM task78_public_index_events WHERE target_id=?1 AND action='revoked' ORDER BY created_at DESC LIMIT 1",
    ).bind(pubNote).first();
    assert.equal(idxRevoked?.action, "revoked");
    const authorNotifs = await db.prepare("SELECT title FROM task27_notifications WHERE user_id=?1").bind(author.id).all();
    assert.ok(authorNotifs.results.length >= 1);

    // Author appeal workflow: submit -> duplicate blocked -> admin approve_appeal auto-restores!
    const appealRes = await submitMyAppeal(on, author, {
      target_type: "post", target_id: pubNote, report_id: rep.report_id,
      reason: "Original educational content with permission", correction_note: "Added citation",
    });
    assert.equal(appealRes.appeal.status, "open");
    await assert.rejects(
      submitMyAppeal(on, author, { target_type: "post", target_id: pubNote, reason: "dup" }),
      { code: "appeal_already_open", status: 409 },
    );
    const adminWithAppeal = await listPublicReportsAdmin(on);
    assert.ok(adminWithAppeal.appeals.some((a) => a.id === appealRes.appeal.id));

    const approved = await moderatePublicContentAdmin(on, admin, {
      action: "approve_appeal", appeal_id: appealRes.appeal.id, reason: "verified legitimate study note",
    });
    assert.equal(approved.status, "approved");
    const authorAppeals = await listMyAppeals(on, author);
    assert.equal(authorAppeals.appeals.find((a) => a.id === appealRes.appeal.id).status, "approved");
    // Restored post is publicly reachable again!
    const restoredBundle = await getPublicPostBundle(on, where.handle, "appeal-target");
    assert.equal(restoredBundle.post.id, pubNote);

    // Report resolve/reopen audits record real target_user_id (no empty target).
    await moderatePublicContentAdmin(on, admin, {
      action: "reopen_report", report_id: rep.report_id, reason: "audit check",
    });
    const reopenAudit = await db.prepare(
      "SELECT target_user_id FROM task50_audit_logs WHERE action='admin_reopen_report' AND target_id=?1 ORDER BY created_at DESC LIMIT 1",
    ).bind(rep.report_id).first();
    assert.equal(reopenAudit?.target_user_id, author.id);

    // Public search HTTP route works and sets no-store Cache-Control.
    const httpSearchReq = new Request("http://127.0.0.1:8788/api/public/search?q=quantum", { method: "GET" });
    const httpSearchRes = await handleTask50ProfileRequest({
      request: httpSearchReq,
      env: { ...on, TASK50_PUBLIC_PROFILE: "true", WYJ_CLOUD_FOUNDATION: "true", TASK12_CLOUD_ACCOUNTS: "true" },
      data: { requestId: "r-search" },
    });
    assert.equal(httpSearchRes.status, 200);
    assert.match(httpSearchRes.headers.get("Cache-Control") || "", /no-store/);
    const searchJson = await httpSearchRes.json();
    assert.deepEqual(searchJson.items.map((x) => x.slug), ["public-searchable"]);
  }, { compareBaseline: false });
});
