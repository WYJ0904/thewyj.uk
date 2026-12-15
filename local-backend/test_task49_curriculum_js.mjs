import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { Miniflare } from "miniflare";
import { onRequest } from "../functions/api/[[path]].js";
import { hashSecret, PASSWORD_HASH_ITERATIONS, sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { consentStatement } from "../functions/_lib/task27-policy.mjs";
import { STARTER_JAPANESE_PACK } from "../functions/_lib/task49-curriculum-pack.mjs";
import { executeAccountClosureSteps } from "../functions/_lib/task30-privacy-service.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const MIGRATIONS_DIR = path.join(ROOT, "cloudflare", "migrations");

async function loadMigrations(db) {
  const files = (await fs.readdir(MIGRATIONS_DIR))
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort();
  for (const file of files) {
    const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    await db.exec(sql.replace(/\r?\n/g, " "));
  }
}

async function callApi(env, method, route, { sessionToken = "", body = null, headers = {}, origin = "http://127.0.0.1:8788" } = {}) {
  const reqHeaders = new Headers({ ...headers });
  if (origin !== null) reqHeaders.set("Origin", origin);
  if (sessionToken) reqHeaders.set("X-Session-Token", sessionToken);
  if (body !== null) reqHeaders.set("Content-Type", "application/json");
  const req = new Request(`http://127.0.0.1:8788${route}`, {
    method,
    headers: reqHeaders,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  const tasks = [];
  const res = await onRequest({
    request: req,
    env,
    data: { requestId: `t49-${Date.now()}-${Math.random().toString(16).slice(2, 6)}` },
    waitUntil: (p) => tasks.push(p),
  });
  await Promise.all(tasks);
  const ct = String(res.headers.get("Content-Type") || "");
  const text = await res.text();
  return { status: res.status, headers: res.headers, text, json: ct.includes("json") && text ? JSON.parse(text) : null };
}

async function createUser(db, pepper, { id, username, isAdmin = false }) {
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const expiresAt = new Date(Date.now() + 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const pwHash = await hashSecret("CurriculumTest#2026", pepper);
  await db.prepare(
    `INSERT INTO task12_users (
      id, username, username_normalized, password_hash, password_scheme, password_iterations,
      role, registered_at, created_at, updated_at, source_updated_at
    ) VALUES (?1, ?2, ?3, ?4, 'pbkdf2_sha256', ?5, ?6, ?7, ?7, ?7, ?7)`,
  ).bind(id, username, username.toLowerCase(), pwHash, PASSWORD_HASH_ITERATIONS, isAdmin ? "super_admin" : "user", now).run();
  await consentStatement(db, id, "task49-curriculum-test").run();
  const token = `sess_${id}_${"c".repeat(32)}`.slice(0, 43);
  const digest = await sessionStorageKey(token);
  await db.prepare(
    `INSERT INTO task12_sessions (token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind)
     VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')`,
  ).bind(digest, id, now, expiresAt).run();
  return token;
}

function buildExpectedAnswerForExercise(ex) {
  const type = ex.exercise_type;
  const spec = ex.answer_spec || {};
  if (type === "single_choice" || type === "reading" || type === "listening" || (type === "grammar" && spec.type === "single_choice")) {
    return spec.correct_option;
  }
  if (type === "multi_choice") return spec.correct_options;
  if (type === "fill_blank" || (type === "grammar" && spec.type === "fill_blank")) return spec.accepted[0];
  if (type === "vocab_match") return { pairs: spec.pairs };
  if (type === "sentence_order") return spec.expected_ids;
  throw new Error(`Unexpected exercise spec: ${ex.id}`);
}

async function main() {
  const mf = new Miniflare({
    modules: true,
    script: "export default { async fetch() { return new Response('ok'); } };",
    d1Databases: { WYJ_DB: "wyj-curriculum-db" },
    r2Buckets: { WYJ_STORAGE: "wyj-curriculum-r2" },
  });
  const db = await mf.getD1Database("WYJ_DB");
  const r2 = await mf.getR2Bucket("WYJ_STORAGE");
  await loadMigrations(db);
  const config = JSON.parse(await fs.readFile(path.join(ROOT, "wrangler.jsonc"), "utf8"));

  const env = {
    ...config.vars,
    WYJ_ENVIRONMENT: "preview",
    WYJ_DB: db,
    WYJ_STORAGE: r2,
    WYJ_TASK12_PASSWORD_PEPPER: "task49-cur-pepper-0123456789abcdef",
    WYJ_TASK14_TEMPORARY_SECRET: "task49-cur-temp-0123456789abcdef",
    WYJ_TASK20_DEVICE_SESSION_SECRET: "task49-cur-dev-0123456789abcdef",
    TASK49_CURRICULUM_ENABLED: "true",
    D1_RATE_LIMIT_ENABLED: "true",
    WORKERS_AI_ENABLED: "false",
    EMAIL_SENDING_ENABLED: "false",
  };

  const aliceToken = await createUser(db, env.WYJ_TASK12_PASSWORD_PEPPER, { id: "u_cur_alice", username: "curalice" });
  const bobToken = await createUser(db, env.WYJ_TASK12_PASSWORD_PEPPER, { id: "u_cur_bob", username: "curbob" });
  const adminToken = await createUser(db, env.WYJ_TASK12_PASSWORD_PEPPER, { id: "u_cur_admin", username: "curadmin", isAdmin: true });
  console.log("[t49] migrations & users ready");

  // 1. Auth & security check
  const anonRes = await callApi(env, "GET", "/api/curriculum/courses");
  assert.equal(anonRes.status, 401);

  const disabledEnv = { ...env, TASK49_CURRICULUM_ENABLED: "false" };
  const disRes = await callApi(disabledEnv, "GET", "/api/curriculum/courses", { sessionToken: aliceToken });
  assert.equal(disRes.status, 503);
  assert.equal(disRes.json.code, "curriculum_disabled");

  // 2. Catalog, taxonomy & course detail (verify no answers leaked!)
  const catRes = await callApi(env, "GET", "/api/curriculum/courses?language=japanese&level=starter", { sessionToken: aliceToken });
  assert.equal(catRes.status, 200, catRes.text);
  assert.equal(catRes.headers.get("Cache-Control"), "private, no-store, no-transform");
  assert.ok(catRes.json.level_taxonomy.some((l) => l.code === "jlpt_n5"));
  assert.ok(catRes.json.level_taxonomy.some((l) => l.code === "cefr_b2"), "R05 missing cefr_b2");
  assert.ok(catRes.json.level_taxonomy.some((l) => l.code === "cefr_c1"), "R05 missing cefr_c1");
  assert.equal(catRes.json.courses.length, 1);
  assert.equal(catRes.json.courses[0].id, "jp-starter-core");
  assert.equal(catRes.json.courses[0].version, "1.1.0");
  assert.equal(catRes.json.courses[0].level_code, "starter");
  assert.ok(catRes.json.courses[0].licensing.license_notice.includes("非 JLPT 官方真题"));

  const l1Check = await callApi(env, "GET", "/api/curriculum/lessons/jp-starter-u1-l1", { sessionToken: aliceToken });
  const l1BlocksText = JSON.stringify(l1Check.json.lesson.content_blocks);
  for (const ch of ["あ / ア", "か / カ", "し / シ", "す / ス", "そ / ソ"]) {
    assert.ok(l1BlocksText.includes(ch), `R04 missing 15-kana table item ${ch}`);
  }
  for (const unit of STARTER_JAPANESE_PACK.courses[0].units) {
    for (const lesson of unit.lessons) {
      for (const ex of lesson.exercises) {
        if (ex.exercise_type === "fill_blank" && Array.isArray(ex.answer_spec?.accepted)) {
          const ph = String(ex.payload?.placeholder || "");
          for (const ans of ex.answer_spec.accepted) {
            assert.equal(ph.includes(ans), false, `R04 placeholder leaked answer on ${ex.id}: ${ph}`);
          }
        }
      }
    }
  }

  const detailRes = await callApi(env, "GET", "/api/curriculum/courses/jp-starter-core", { sessionToken: aliceToken });
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.json.units.length, 4);
  const allLessons = detailRes.json.units.flatMap((u) => u.lessons);
  assert.equal(allLessons.length, 8);

  // 3. Anti-fake-completion & sequential prerequisite enforcement
  const l1Detail = await callApi(env, "GET", "/api/curriculum/lessons/jp-starter-u1-l1", { sessionToken: aliceToken });
  assert.equal(l1Detail.status, 200);
  for (const ex of l1Detail.json.exercises) {
    assert.equal(ex.answer_spec, undefined, "answer_spec must never leak in GET lesson response");
  }
  await callApi(env, "POST", "/api/curriculum/lessons/jp-starter-u1-l1/study", { sessionToken: aliceToken, body: {} });
  const fakeComplete = await callApi(env, "POST", "/api/curriculum/lessons/jp-starter-u1-l1/complete", { sessionToken: aliceToken, body: {} });
  assert.equal(fakeComplete.status, 409);
  assert.equal(fakeComplete.json.code, "curriculum_completion_requirements_unmet");

  const prereqBlocked = await callApi(env, "POST", "/api/curriculum/lessons/jp-starter-u1-l2/complete", { sessionToken: aliceToken, body: {} });
  assert.equal(prereqBlocked.status, 409);
  assert.equal(prereqBlocked.json.code, "curriculum_prerequisite_unmet");

  // 4. Complete full 8-lesson Japanese Starter course exercising all 8 types + intentional wrong answers + idempotency
  const ex1 = l1Detail.json.exercises[0];
  const wrongKey = `cur_wrong_test_${crypto.randomUUID()}`;
  const wrongSubmit = await callApi(env, "POST", `/api/curriculum/exercises/${ex1.id}/submit`, {
    sessionToken: aliceToken,
    body: { answer: "d", attempt_idempotency_key: wrongKey, device_id: "dev_a" },
  });
  assert.equal(wrongSubmit.status, 200, wrongSubmit.text);
  assert.equal(wrongSubmit.json.correct, false);
  assert.ok(wrongSubmit.json.wrong_record_id);
  assert.ok(wrongSubmit.json.mastery.score >= 0);

  const replayRes = await callApi(env, "POST", `/api/curriculum/exercises/${ex1.id}/submit`, {
    sessionToken: aliceToken,
    body: { answer: "d", attempt_idempotency_key: wrongKey, device_id: "dev_a" },
  });
  assert.equal(replayRes.status, 200);
  assert.equal(replayRes.json.idempotent_replay, true);

  const wrongAgain = await callApi(env, "POST", `/api/curriculum/exercises/${ex1.id}/submit`, {
    sessionToken: aliceToken,
    body: { answer: "d", attempt_idempotency_key: `cur_wrong_2_${crypto.randomUUID()}`, device_id: "dev_b" },
  });
  assert.equal(wrongAgain.json.wrong_record_id, wrongSubmit.json.wrong_record_id);

  const conflictRes = await callApi(env, "POST", `/api/curriculum/exercises/${ex1.id}/submit`, {
    sessionToken: aliceToken,
    body: { answer: "a", attempt_idempotency_key: wrongKey, device_id: "dev_a" },
  });
  assert.equal(conflictRes.status, 409);

  // Seed Task 11 Study Plan (PLAN_ID) for Alice across two profiles before finishing lessons (R06)
  const todayStr = new Date().toISOString().slice(0, 10);
  const seedPlanRes = await callApi(env, "POST", "/api/learning/sync", {
    sessionToken: aliceToken,
    body: {
      schema_version: 1,
      client_id: "t49-test-sync-client",
      client_version: "1",
      since_version: 0,
      changes: [
        {
          data_type: "learning_config",
          record_id: "v1|config|c3R1ZHktcGxhbm5lcg",
          payload: {
            zone: "UTC",
            entries: [
              { profile: "我", language: "japanese", from: todayStr, goal: 10, review: 2, weekly: 40, days: [1, 2, 3, 4, 5, 6, 7], reminder: "off", time: "20:00" },
              { profile: "work", language: "japanese", from: todayStr, goal: 25, review: 5, weekly: 80, days: [1, 2, 3, 4, 5, 6, 7], reminder: "off", time: "20:00" },
            ],
          },
          updated_at: `${todayStr}T00:01:00Z`,
          deleted: false,
          base_server_version: 0,
        },
      ],
    },
  });
  assert.equal(seedPlanRes.status, 200, seedPlanRes.text);
  assert.equal(seedPlanRes.json.accepted_count, 1, seedPlanRes.text);

  const seenTypes = new Set();
  for (const unit of STARTER_JAPANESE_PACK.courses[0].units) {
    for (const lesson of unit.lessons) {
      await callApi(env, "POST", `/api/curriculum/lessons/${lesson.id}/study`, { sessionToken: aliceToken, body: {} });
      for (const ex of lesson.exercises) {
        seenTypes.add(ex.exercise_type);
        const answer = buildExpectedAnswerForExercise(ex);
        const sub = await callApi(env, "POST", `/api/curriculum/exercises/${ex.id}/submit`, {
          sessionToken: aliceToken,
          body: { answer, attempt_idempotency_key: `cur_pass_${ex.id}_${crypto.randomUUID()}`, device_id: "dev_b" },
        });
        assert.equal(sub.status, 200, `Exercise ${ex.id} failed: ${sub.text}`);
        assert.equal(sub.json.correct, true, `Exercise ${ex.id} should be correct: ${sub.text}`);
      }
      const comp = await callApi(env, "POST", `/api/curriculum/lessons/${lesson.id}/complete`, { sessionToken: aliceToken, body: {} });
      assert.equal(comp.status, 200, `Complete lesson ${lesson.id} failed: ${comp.text}`);
      assert.equal(comp.json.lesson_progress.status, "completed");
    }
  }
  assert.equal(seenTypes.size, 8);
  console.log("[t49] 8 lessons + 32 exercises completed");

  // 5. Overview metrics, Task 26 mastery + wrong_book + due review + study plan
  const ovRes = await callApi(env, "GET", "/api/curriculum/overview", { sessionToken: aliceToken });
  assert.equal(ovRes.status, 200, ovRes.text);
  assert.equal(ovRes.json.enrollments[0].progress.completion_rate, 1);
  assert.equal(ovRes.json.enrollments[0].progress.completed_lessons, 8);
  assert.ok(ovRes.json.mastery_summary.studied_points >= 8);
  assert.equal(ovRes.json.wrong_items.length, 1);
  assert.equal(ovRes.json.wrong_items[0].wrong_count, 2);
  assert.equal(ovRes.json.wrong_items[0].curriculum.lesson_id, "jp-starter-u1-l1");

  // 5.5 R06 Verify Task 26 Study Plan progress, Task 26 due review execution & profile isolation!
  assert.equal(ovRes.json.study_plan.configured, true, ovRes.text);
  assert.equal(ovRes.json.study_plan.active_profile, "我");
  assert.equal(ovRes.json.study_plan.daily_goal, 10);
  assert.ok(ovRes.json.study_plan.today_total >= 32, `Expected completed 8 lessons (~32 exercises) in study plan, got ${ovRes.json.study_plan.today_total}`);
  assert.equal(ovRes.json.study_plan.curriculum_rounds_recorded, 8);

  // Switch Alice active profile to 'work' and verify plan isolation & wrong_book isolation
  const switchHead = await db.prepare("SELECT version FROM task11_learning_sync_heads WHERE user_id = 'u_cur_alice'").first();
  const swWorkRes = await callApi(env, "POST", "/api/learning/sync", {
    sessionToken: aliceToken,
    body: {
      schema_version: 1,
      client_id: "t49-test-sync-client",
      client_version: "1",
      since_version: Number(switchHead?.version || 0),
      changes: [{
        data_type: "learning_config",
        record_id: "v1|config|YWN0aXZlX3Byb2ZpbGU",
        payload: { profile: "work" },
        updated_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
        deleted: false,
        base_server_version: 0,
      }],
    },
  });
  assert.equal(swWorkRes.status, 200, swWorkRes.text);
  assert.equal(swWorkRes.json.accepted_count, 1, swWorkRes.text);
  const workOv = await callApi(env, "GET", "/api/curriculum/overview", { sessionToken: aliceToken });
  assert.equal(workOv.json.study_plan.active_profile, "work");
  assert.equal(workOv.json.study_plan.daily_goal, 25);
  assert.equal(workOv.json.study_plan.today_total, 0);
  assert.equal(workOv.json.wrong_items.length, 0);

  // Switch back to default '我' before running overdue Task 26 review test
  const recWork = await db.prepare("SELECT server_version FROM task11_learning_sync_records WHERE user_id = 'u_cur_alice' AND record_id = 'v1|config|YWN0aXZlX3Byb2ZpbGU'").first();
  const swBackHead = await db.prepare("SELECT version FROM task11_learning_sync_heads WHERE user_id = 'u_cur_alice'").first();
  const swBackRes = await callApi(env, "POST", "/api/learning/sync", {
    sessionToken: aliceToken,
    body: {
      schema_version: 1,
      client_id: "t49-test-sync-client",
      client_version: "1",
      since_version: Number(swBackHead?.version || 0),
      changes: [{
        data_type: "learning_config",
        record_id: "v1|config|YWN0aXZlX3Byb2ZpbGU",
        payload: { profile: "我" },
        updated_at: new Date(Date.now() + 1000).toISOString().replace(/\.\d{3}Z$/, "Z"),
        deleted: false,
        base_server_version: Number(recWork?.server_version || 0),
      }],
    },
  });
  assert.equal(swBackRes.status, 200, swBackRes.text);
  assert.equal(swBackRes.json.accepted_count, 1, swBackRes.text);

  // Force one curriculum mastery point overdue in Task 26 state and run real Task 26 due review queue!
  const seionRow = await db.prepare("SELECT state_json FROM task26_mastery_states WHERE user_id = 'u_cur_alice' AND language = 'japanese' AND knowledge_id = 'japanese:kana:seion-1'").first();
  const overdueState = JSON.parse(seionRow.state_json);
  const pastIso = new Date(Date.now() - 3600_000).toISOString();
  overdueState.next_review_at = pastIso;
  await db.prepare("UPDATE task26_mastery_states SET state_json = ?1, next_review_at = ?2 WHERE user_id = 'u_cur_alice' AND language = 'japanese' AND knowledge_id = 'japanese:kana:seion-1'")
    .bind(JSON.stringify(overdueState), pastIso).run();

  const nextRev = await callApi(env, "GET", "/api/curriculum/reviews/next?language=japanese", { sessionToken: aliceToken });
  assert.equal(nextRev.status, 200, nextRev.text);
  assert.equal(nextRev.json.due_count, 1);
  assert.equal(nextRev.json.review.knowledge_id, "japanese:kana:seion-1");
  assert.equal(nextRev.json.review.exercise.answer_spec, undefined);

  const crossUserRev = await callApi(env, "POST", "/api/curriculum/reviews/submit", {
    sessionToken: bobToken,
    body: { ticket_id: nextRev.json.review.ticket_id, event_id: "steal_rev_1", answer: "kaki" },
  });
  assert.equal(crossUserRev.status, 404);

  const dueExFull = STARTER_JAPANESE_PACK.courses[0].units
    .flatMap((u) => u.lessons)
    .flatMap((l) => l.exercises)
    .find((e) => e.id === nextRev.json.review.exercise.id);
  const revSub = await callApi(env, "POST", "/api/curriculum/reviews/submit", {
    sessionToken: aliceToken,
    body: {
      ticket_id: nextRev.json.review.ticket_id,
      event_id: `rev_ev_${crypto.randomUUID()}`,
      answer: buildExpectedAnswerForExercise(dueExFull),
    },
  });
  assert.equal(revSub.status, 200, revSub.text);
  assert.equal(revSub.json.correct, true);
  assert.ok(revSub.json.mastery.review_count >= 1, `Expected review_count >= 1, got ${revSub.json.mastery.review_count}`);
  assert.equal(revSub.json.mastery.overdue, false, "Completed due review must clear overdue state");
  assert.equal(revSub.json.study_plan_round?.payload?.mode, "review-history");

  const postRevOv = await callApi(env, "GET", "/api/curriculum/overview", { sessionToken: aliceToken });
  assert.equal(postRevOv.json.due_reviews.length, 0);
  assert.ok(postRevOv.json.study_plan.today_review >= 1, `Expected today_review >= 1, got ${postRevOv.json.study_plan.today_review}`);
  console.log("[t49] R06 study plan & due review verified");

  // 6. Account isolation & admin RBAC
  const bobOv = await callApi(env, "GET", "/api/curriculum/overview", { sessionToken: bobToken });
  assert.equal(bobOv.status, 200);
  assert.equal(bobOv.json.enrollments.length, 0);
  assert.equal(bobOv.json.wrong_items.length, 0);

  const userAdminAttempt = await callApi(env, "GET", "/api/admin/curriculum/packs", { sessionToken: aliceToken });
  assert.equal(userAdminAttempt.status, 403);
  assert.equal(userAdminAttempt.json.code, "curriculum_admin_required");

  // 7. Admin content pack validation, update & rollback preserving learner progress!
  const unsafePack = structuredClone(STARTER_JAPANESE_PACK);
  unsafePack.id = "bad-script-pack";
  unsafePack.pack_key = "bad-pack";
  unsafePack.courses[0].title = "<script>alert(1)</script>";
  const badImport = await callApi(env, "POST", "/api/admin/curriculum/packs/import", {
    sessionToken: adminToken,
    body: { pack: unsafePack },
  });
  assert.equal(badImport.status, 400);
  assert.equal(badImport.json.code, "curriculum_pack_unsafe_content");

  const packV3 = structuredClone(STARTER_JAPANESE_PACK);
  packV3.id = "jp-starter-v3";
  packV3.version = "2.0.0";
  packV3.version_num = 3;
  packV3.courses[0].subtitle = "Version 2 Revised Subtitle";
  const v3Import = await callApi(env, "POST", "/api/admin/curriculum/packs/import", {
    sessionToken: adminToken,
    body: { pack: packV3 },
  });
  assert.equal(v3Import.status, 201, v3Import.text);
  assert.equal(v3Import.json.pack.version, "2.0.0");

  const badLevelPack = structuredClone(STARTER_JAPANESE_PACK);
  badLevelPack.id = "bad-level-pack";
  badLevelPack.pack_key = "bad-level";
  badLevelPack.level_code = "cefr_z9";
  const badLevelRes = await callApi(env, "POST", "/api/admin/curriculum/packs/import", {
    sessionToken: adminToken,
    body: { pack: badLevelPack },
  });
  assert.equal(badLevelRes.status, 400);

  const afterUpdateCat = await callApi(env, "GET", "/api/curriculum/courses", { sessionToken: aliceToken });
  assert.equal(afterUpdateCat.json.courses[0].subtitle, "Version 2 Revised Subtitle");
  assert.equal(afterUpdateCat.json.courses[0].progress.completed_lessons, 8);

  const rollbackRes = await callApi(env, "POST", "/api/admin/curriculum/packs/jp-starter-v2/rollback", {
    sessionToken: adminToken,
    body: {},
  });
  assert.equal(rollbackRes.status, 200, rollbackRes.text);
  assert.equal(rollbackRes.json.rolled_back, true);

  const afterRollbackCat = await callApi(env, "GET", "/api/curriculum/courses", { sessionToken: aliceToken });
  assert.equal(afterRollbackCat.json.courses[0].version, "1.1.0");
  assert.equal(afterRollbackCat.json.courses[0].progress.completed_lessons, 8);

  // Verify builtin v1 -> v2 upgrade path completes cleanly against pre-seeded v1 pack
  await db.prepare(
    `INSERT OR IGNORE INTO task49_content_packs (
      id, pack_key, version, version_num, language, level_code, title, author, provider, source_url,
      license_type, license_notice, commercial_allowed, attribution_required, redistribution_notes,
      content_sha256, status, pack_json, published_at, updated_at, created_by
    ) VALUES ('jp-starter-v1', 'jp-starter', '1.0.0', 1, 'japanese', 'starter', 'Legacy V1', 'Aeris', 'Aeris', '', 'CC0', 'notice', 1, 0, '', 'oldsha', 'active', '{}', '2026-12-14T00:00:00Z', '2026-12-14T00:00:00Z', 'system')`,
  ).run();
  await db.prepare("UPDATE task49_courses SET pack_id = 'jp-starter-v1' WHERE pack_key = 'jp-starter'").run();
  await db.prepare("DELETE FROM task49_content_packs WHERE id IN ('jp-starter-v2', 'jp-starter-v3')").run();
  const upgradedCat = await callApi(env, "GET", "/api/curriculum/courses", { sessionToken: bobToken });
  assert.equal(upgradedCat.status, 200, upgradedCat.text);
  assert.equal(upgradedCat.json.courses[0].version, "1.1.0");
  assert.equal(upgradedCat.json.courses[0].exercise_count, 32);
  const all32Active = await db.prepare("SELECT COUNT(*) AS n FROM task49_exercises WHERE pack_version = '1.1.0' AND status = 'active'").first();
  assert.equal(Number(all32Active?.n || 0), 32);

  // 8. Account deletion privacy erasure check (Task 30)
  const tableRows = await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all();
  const tableSet = new Set((tableRows?.results || []).map((r) => r.name));
  await executeAccountClosureSteps(db, "u_cur_alice", new Date().toISOString().replace(/\.\d{3}Z$/, "Z"), tableSet);
  const aliceRemainingAttempts = await db.prepare("SELECT COUNT(*) AS n FROM task49_user_exercise_attempts WHERE user_id = 'u_cur_alice'").first();
  assert.equal(Number(aliceRemainingAttempts?.n || 0), 0);

  await mf.dispose();
  console.log("PASS: test_task49_curriculum_js.mjs");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
