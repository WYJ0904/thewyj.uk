import { studyPairs } from "../../js/profile/markdown.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { withLocalApp } from "../task40/browser-local.mjs";
import { screenPublication } from "../../functions/_lib/task78-public.mjs";
import { publicPostDetailDto } from "../../functions/_lib/task50-profile-model.mjs";
import {
  upsertMyProfile, createMyPost, publishMyPost, updateMyPost, getPublicPostBundle,
  getPublicProfileBundle, submitPublicReport, listPublicReportsAdmin, moderatePublicContentAdmin,
  listIndexableSitemapEntries, buildAuthorRssXml, withdrawMyPost,
} from "../../functions/_lib/task50-profile-service.mjs";

test("report screening flags conduct and verifiable claims, not subjects or isolated terms", () => {
  assert.deepEqual(studyPairs("cell — 细胞\n\nheart\t心臓"),[["cell","细胞"],["heart","心臓"]]);
  assert.equal(studyPairs("a — b\n<img src=x onerror=alert(1)> — attack"),null);
  assert.equal(studyPairs("heading\none — 一"),null);
  const check = (text, reason="spam", details="") => screenPublication({ text,reason,details });
  for (const term of ["anatomy — human sexual anatomy", "政治批评及教学词汇：政府与反对意见", "日本語の授業：パスワード", "付款、密码（英语词汇）"]) {
    assert.equal(check(term), "clear");
    assert.equal(check(term, "illegal_or_harmful"), "claim");
    assert.equal(check(term, "other", "requires context"), "evidence");
  }
  assert.equal(check("https://example.invalid/"),"contact");
  assert.equal(check("扫码领返利"),"contact");
  assert.equal(check("Buy now!".repeat(4)),"repeat");
  const dto = publicPostDetailDto({status:"published",draft_title:"secret",draft_summary:"secret",draft_content_md:"secret"},"fixture");
  assert.ok(!JSON.stringify(dto).includes("secret"));
});

import { seedStudy } from "./fixture.mjs";
test("isolated D1 publication, private copy, report triage, staff audit, takedown and restore", async () => {
  await withLocalApp(async ({env,db})=>{
    const on={...env,TASK78_PUBLIC_STUDY:"1"};
    const {author,where,make,id}=await seedStudy(on);
    const reader={id:"t40other",role:"user"};
    const admin={id:"t40owner",role:"super_admin"};
    const report={targetType:"post",...where,reason:"spam"};
    assert.equal((await submitPublicReport(env,report)).status,"open");
    await assert.rejects(createMyPost(env,reader,{copy_public:where}),{status:404});
    const before = await getPublicPostBundle(on,where.handle,where.slug);
    await updateMyPost(on,author,id,{title:"secret-title",summary:"secret-summary",content_md:"secret draft https://hidden.invalid/"});
    const detail=await getPublicPostBundle(on,where.handle,where.slug);
    assert.equal(detail.post.word_count,before.post.word_count);
    assert.equal(detail.indexable,true);
    assert.ok(!JSON.stringify(detail).includes("secret"));
    const note=await make("lesson","public","aeris-study-note","政治批评及人体解剖教学词汇");
    const privateId=await make("private","private");
    await updateMyPost(on,author,privateId,{is_pinned:true});
    assert.equal((await getPublicProfileBundle(on,where.handle)).profile.pinned_post_id,"");
    await make("hidden","unlisted");
    const list=await getPublicProfileBundle(on,where.handle,{category:"aeris-word-list"});
    assert.deepEqual(list.posts.map(p=>p.slug),["biology"]);
    const sitemap=JSON.stringify(await listIndexableSitemapEntries(db));
    const rss=JSON.stringify(await buildAuthorRssXml(on,where.handle,"https://example.invalid"));
    for (const data of [sitemap,rss]) {
      assert.match(data,/biology/);
      assert.doesNotMatch(data,/secret|\/private|\/hidden/);
    }
    const copy=()=>createMyPost(on,reader,{copy_public:where,is_pinned:true,visibility:"public",allow_search_index:true},
      {idempotencyKey:"task78_copy_1234567890"});
    const saved=(await copy()).post;
    assert.equal((await copy()).post.id,saved.id);
    assert.equal(saved.visibility,"private");
    assert.equal(saved.status,"draft");
    assert.equal(saved.allow_search_index,false);
    assert.equal(saved.draft_content_md,detail.post.content_md);
    for (const slug of ["private","hidden"]) await assert.rejects(createMyPost(on,reader,{copy_public:{...where,slug}}),{status:404});
    await assert.rejects(submitPublicReport(on,{...report,slug:"private"}),{status:404});
    assert.equal((await submitPublicReport(on,{...report,targetType:"profile"})).review,"closed");
    assert.equal((await submitPublicReport(on,report)).review,"closed");
    assert.equal((await submitPublicReport(on,{...report,slug:"lesson"})).review,"closed");
    const flagged=await submitPublicReport(on,{...report,reason:"copyright"});
    assert.equal(flagged.review,"manual");
    assert.equal((await getPublicPostBundle(on,where.handle,where.slug)).post.id,id);
    const act=(action,target_id=id)=>moderatePublicContentAdmin(on,admin,{action,target_id,report_id:flagged.report_id,reason:"synthetic rights review"});
    await assert.rejects(act("takedown_post",note),{status:404});
    await act("takedown_post");
    await assert.rejects(copy(),{status:404});
    assert.ok(!JSON.stringify(await listIndexableSitemapEntries(db)).includes("biology"));
    await act("restore_post");
    assert.equal((await getPublicPostBundle(on,where.handle,where.slug)).post.id,id);
    const {reports,audits}=await listPublicReportsAdmin(on);
    assert.equal(reports.find(r=>r.id===flagged.report_id).status,"resolved");
    assert.doesNotMatch(JSON.stringify({reports,audits}),/secret|hidden.invalid/);
    for (const action of ["screen_refer_report","screen_dismiss_report","admin_takedown_post","admin_restore_post"])
      assert.ok(audits.some(x=>x.action===action));
    const raceDb = {
      prepare(sql) {
        const statement=db.prepare(sql);
        if (!sql.includes("INSERT INTO task50_posts (")) return statement;
        return { bind(...params) {return { async run(){
          await withdrawMyPost(on,author,id);
          return statement.bind(...params).run();
        }}}};
      }
    };
    await assert.rejects(createMyPost({...on,WYJ_DB:raceDb},reader,{copy_public:where}),{status:404});
    assert.equal((await db.prepare("SELECT count(*) n FROM task50_posts WHERE user_id=?").bind(reader.id).first()).n,1);
    await assert.rejects(submitPublicReport(on,report),{status:404});
    await assert.rejects(copy(),{status:404});
  }, {compareBaseline:false});
});
