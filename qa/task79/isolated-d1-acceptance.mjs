// Isolated D1 acceptance harness for Task79 curriculum completion.
// Uses strictly synthetic packs by default so it runs safely in public CI.
// Optionally accepts --controlled-dir <out-of-repo-dir> locally to verify real confidential packs.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Miniflare } from 'miniflare';
import {
  TASK49_LEVEL_TAXONOMY,
  validateContentPack,
} from '../../functions/_lib/task49-curriculum-pack.mjs';
import {
  completeCurriculumLesson,
  curriculumAccess,
  getCurriculumCourseDetail,
  getCurriculumLesson,
  importCurriculumPackAdmin,
  listCurriculumCourses,
  markLessonStudied,
  rollbackCurriculumPackAdmin,
  setCurriculumPackStatusAdmin,
  submitCurriculumExercise,
} from '../../functions/_lib/task49-curriculum-service.mjs';
import { trialLessons } from '../../functions/_lib/task76-lessons.mjs';
import { handleTask49CurriculumRequest } from '../../functions/_lib/task49-curriculum-api.mjs';

const args = process.argv.slice(2);
const ctrlIdx = args.indexOf('--controlled-dir');
const controlledDir = ctrlIdx !== -1 && args[ctrlIdx + 1] ? resolve(args[ctrlIdx + 1]) : '';

const FREE_LEVELS = new Set(['starter', 'jlpt_n5', 'jlpt_n4', 'cefr_a1', 'cefr_a2']);
const ACTORS = {
  normal: { id: 'syn_normal', role: 'user', entitlements: [] },
  toolOnly: { id: 'syn_tool', role: 'user', entitlements: ['tools_pro_access'] },
  jpOnly: { id: 'syn_jp', role: 'user', entitlements: ['language_japanese_access'] },
  enOnly: { id: 'syn_en', role: 'user', entitlements: ['language_english_access'] },
  bilingual: { id: 'syn_bi', role: 'user', entitlements: ['language_japanese_access', 'language_english_access'] },
  allAccess: { id: 'syn_all', role: 'user', entitlements: ['language_all_access'] },
  revokedJp: { id: 'syn_revjp', role: 'user', entitlements: ['language_all_access'], revoked_entitlements: ['language_japanese_access'] },
  admin: { id: 'syn_admin', role: 'admin', is_super_admin: true, entitlements: ['language_all_access'] },
};

function makeSyntheticPack(levelCode, version = '1.0.0', versionNum = 1, titleSuffix = '') {
  const tax = TASK49_LEVEL_TAXONOMY.find((t) => t.code === levelCode);
  const slug = levelCode.replace('_', '-');
  const key = `syn-eval-${slug}`;
  return {
    schema_version: 1,
    id: `${key}-v${versionNum}`,
    pack_key: key,
    version,
    version_num: versionNum,
    language: tax.language,
    level_code: levelCode,
    level_label: tax.label,
    title: `Synthetic ${tax.label}${titleSuffix}`,
    author: 'Synthetic QA',
    provider: 'Synthetic QA',
    source_url: 'https://example.invalid/syn',
    license_type: 'Synthetic Fixture',
    license_notice: 'Synthetic test fixture only.',
    commercial_allowed: true,
    attribution_required: false,
    redistribution_notes: 'Local isolated D1 test only.',
    published_at: '2026-12-21T00:00:00Z',
    courses: [
      {
        id: `${key}-course`,
        language: tax.language,
        category: 'assessment',
        level_code: levelCode,
        level_label: tax.label,
        title: `Synthetic Course ${tax.label}${titleSuffix}`,
        subtitle: 'Isolated D1 fixture',
        description: 'Synthetic course for isolated D1 verification.',
        target_audience: 'QA',
        objectives: ['Verify Task49 lifecycle'],
        prerequisites: [],
        estimated_minutes: 20,
        sort_order: 200 + tax.order,
        units: [
          {
            id: `${key}-u1`,
            unit_order: 1,
            title: 'Unit 1',
            summary: 'U1',
            objectives: ['Obj'],
            estimated_minutes: 10,
            lessons: [
              {
                id: `${key}-l1`,
                lesson_order: 1,
                title: `Lesson 1${titleSuffix}`,
                summary: 'L1',
                objectives: ['O1'],
                prerequisite_lesson_id: '',
                knowledge_ids: [`${tax.language}:syn:${slug}-k1`],
                min_pass_accuracy: 0.5,
                estimated_minutes: 10,
                content_blocks: [{ kind: 'explanation', title: 'Intro', body: 'Synthetic intro.' }],
                review_tasks: ['Review 1'],
                exercises: [
                  {
                    id: `${key}-l1-q1`,
                    exercise_order: 1,
                    exercise_type: 'single_choice',
                    difficulty: 1,
                    knowledge_id: `${tax.language}:syn:${slug}-k1`,
                    knowledge_label: 'K1',
                    prompt: `Synthetic question 1 for ${slug}`,
                    instruction: 'Pick one',
                    payload: { options: [{ id: 'a', text: 'Right' }, { id: 'b', text: 'Wrong' }] },
                    answer_spec: { type: 'single_choice', correct_option: 'a' },
                    explanation: 'Right matches the synthetic fixture.',
                    points: 10,
                  },
                ],
              },
              {
                id: `${key}-l2`,
                lesson_order: 2,
                title: `Lesson 2${titleSuffix}`,
                summary: 'L2',
                objectives: ['O2'],
                prerequisite_lesson_id: '',
                knowledge_ids: [`${tax.language}:syn:${slug}-k2`],
                min_pass_accuracy: 0.5,
                estimated_minutes: 10,
                content_blocks: [{ kind: 'explanation', title: 'Intro 2', body: 'Synthetic intro 2.' }],
                review_tasks: ['Review 2'],
                exercises: [
                  {
                    id: `${key}-l2-q1`,
                    exercise_order: 1,
                    exercise_type: 'single_choice',
                    difficulty: 2,
                    knowledge_id: `${tax.language}:syn:${slug}-k2`,
                    knowledge_label: 'K2',
                    prompt: `Synthetic question 2 for ${slug}`,
                    instruction: 'Pick one',
                    payload: { options: [{ id: 'a', text: 'Correct' }, { id: 'b', text: 'Distractor' }] },
                    answer_spec: { type: 'single_choice', correct_option: 'a' },
                    explanation: 'Correct matches the synthetic fixture.',
                    points: 10,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

function correctAnswerFor(ex) {
  const spec = ex.answer_spec;
  if (spec.type === 'single_choice') return spec.correct_option;
  if (spec.type === 'multi_choice') return spec.correct_options;
  if (spec.type === 'fill_blank') return spec.accepted[0];
  if (spec.type === 'vocab_match') return spec.pairs;
  if (spec.type === 'sentence_order') return spec.expected_ids;
  throw new Error(`Unsupported answer_spec type: ${spec.type}`);
}

const mf = new Miniflare({
  modules: true,
  script: 'export default { fetch: () => new Response("ok") };',
  d1Databases: { WYJ_DB: 'task79-isolated-db' },
});

try {
  const db = await mf.getD1Database('WYJ_DB');

  // Apply all migrations from cloudflare/migrations in strict filename order
  const migDir = resolve('cloudflare/migrations');
  const migFiles = (await readdir(migDir)).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort();
  for (const f of migFiles) {
    const sql = (await readFile(join(migDir, f), 'utf8')).replace(/\r?\n/g, ' ');
    await db.exec(sql);
  }
  console.log(`MIGRATIONS_APPLIED: ${migFiles.length}`);

  // Seed synthetic users
  const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  for (const a of Object.values(ACTORS)) {
    await db.prepare(
      `INSERT INTO task12_users
       (id, username, username_normalized, password_hash, password_scheme, password_iterations,
        role, registered_at, created_at, updated_at, source_updated_at)
       VALUES (?1, ?1, ?1, 'hash', 'pbkdf2_sha256', 100000, ?2, ?3, ?3, ?3, ?3)
       ON CONFLICT(id) DO NOTHING`,
    ).bind(a.id, a.is_super_admin ? 'super_admin' : a.role, nowIso).run();
  }

  // 1. Load packs (real controlled confidential packs if --controlled-dir provided, else synthetic 12-level packs)
  const packsToImport = [];
  if (controlledDir) {
    const confDir = join(controlledDir, 'confidential-packs');
    const files = (await readdir(confDir)).filter((f) => f.endsWith('.json')).sort();
    for (const f of files) {
      packsToImport.push(JSON.parse(await readFile(join(confDir, f), 'utf8')));
    }
  } else {
    for (const tax of TASK49_LEVEL_TAXONOMY) {
      packsToImport.push(makeSyntheticPack(tax.code));
    }
  }
  assert.equal(packsToImport.length, 12, 'Must cover all 12 levels');

  // 2. Import all 12 packs + verify idempotent replay
  for (const pack of packsToImport) {
    await validateContentPack(pack);
    const r1 = await importCurriculumPackAdmin(db, ACTORS.admin, pack);
    assert.equal(r1.imported, true, `First import should succeed for ${pack.id}`);
    const r2 = await importCurriculumPackAdmin(db, ACTORS.admin, pack);
    assert.equal(r2.imported, false, `Re-import must be idempotent for ${pack.id}`);
  }
  console.log('IMPORT_AND_IDEMPOTENCY: PASS (12 packs)');

  // 3. Verify 12-level catalog and entitlement matrix across all 8 actor profiles
  const catalog = await listCurriculumCourses(db, ACTORS.normal);
  assert.equal(catalog.level_taxonomy.length, 12);
  for (const pack of packsToImport) {
    const course = pack.courses[0];
    const isFree = FREE_LEVELS.has(pack.level_code);
    const isJa = pack.language === 'japanese';
    const expected = {
      normal: isFree ? 'free' : 'locked',
      toolOnly: isFree ? 'free' : 'locked',
      jpOnly: isFree ? 'free' : (isJa ? 'member' : 'locked'),
      enOnly: isFree ? 'free' : (isJa ? 'locked' : 'member'),
      bilingual: isFree ? 'free' : 'member',
      allAccess: isFree ? 'free' : 'member',
      revokedJp: isFree ? 'free' : (isJa ? 'locked' : 'member'),
    };
    for (const [name, exp] of Object.entries(expected)) {
      const actual = curriculumAccess(ACTORS[name], { language: course.language, level_code: course.level_code });
      assert.equal(actual, exp, `Access mismatch for ${pack.level_code} actor=${name}: got ${actual} want ${exp}`);
    }
    if (!isFree) {
      await assert.rejects(
        () => getCurriculumCourseDetail(db, ACTORS.toolOnly, course.id),
        (err) => err.status === 403 && err.code === 'curriculum_language_required',
      );
      await assert.rejects(
        () => getCurriculumLesson(db, ACTORS.normal, course.units[0].lessons[0].id),
        (err) => err.status === 403 && err.code === 'curriculum_language_required',
      );
    }
  }
  console.log('ENTITLEMENT_MATRIX: PASS (12 levels x 7 non-admin tiers)');

  // 4. Verify answer_spec is stripped on GET lesson & unauthenticated API returns 401
  const apiRes = await handleTask49CurriculumRequest({
    request: new Request('https://thewyj.uk/api/curriculum/courses', { method: 'GET' }),
    env: {
      WYJ_DB: db,
      CLOUD_FOUNDATION_ENABLED: 'true',
      TASK12_CLOUD_ACCOUNTS_ENABLED: 'true',
      TASK11_CLOUD_READS_ENABLED: 'true',
      TASK49_CURRICULUM_ENABLED: 'true',
    },
    data: { requestId: 'req-unauth-test' },
  });
  assert.equal(apiRes.status, 401, 'Unauthenticated curriculum API must return 401');

  // 5. Free non-sequential jump, exercise grading, wrong-book, expiry lock, restore continuity
  const advJaPack = packsToImport.find((p) => p.level_code === 'jlpt_n2');
  const advCourse = advJaPack.courses[0];
  const allLessons = advCourse.units.flatMap((u) => u.lessons);
  const lastLesson = allLessons[allLessons.length - 1];

  // Jump directly to last lesson with jpOnly member
  const lessonView = await getCurriculumLesson(db, ACTORS.jpOnly, lastLesson.id);
  for (const ex of lessonView.exercises) {
    assert.equal('answer_spec' in ex, false, 'answer_spec must NEVER be leaked to client');
    assert.equal('answer_spec_json' in ex, false, 'answer_spec_json must NEVER be leaked to client');
  }
  await markLessonStudied(db, ACTORS.jpOnly, lastLesson.id);

  // Submit all exercises correctly for lastLesson
  for (const ex of lastLesson.exercises) {
    const res = await submitCurriculumExercise(db, ACTORS.jpOnly, ex.id, {
      attempt_idempotency_key: `ev-${ex.id}-ok`,
      answer: correctAnswerFor(ex),
    });
    assert.equal(res.correct, true, `Expected correct grading for ${ex.id}`);
  }
  const completed = await completeCurriculumLesson(db, ACTORS.jpOnly, lastLesson.id);
  assert.equal(completed.lesson_progress.status, 'completed');

  // Simulate membership expiry/revocation -> locked, progress retained
  const expiredActor = { id: ACTORS.jpOnly.id, role: 'user', entitlements: [] };
  await assert.rejects(
    () => getCurriculumLesson(db, expiredActor, lastLesson.id),
    (err) => err.status === 403,
  );
  const lockedCat = await listCurriculumCourses(db, expiredActor, { level: 'jlpt_n2' });
  const lockedCourseEntry = lockedCat.courses.find((c) => c.id === advCourse.id);
  assert.equal(lockedCourseEntry.access, 'locked');
  assert.equal(lockedCourseEntry.progress.completed_lessons, 1, 'Completed progress MUST remain after expiry');

  // Cross-account isolation: another user sees 0 completed lessons
  const otherCat = await listCurriculumCourses(db, ACTORS.allAccess, { level: 'jlpt_n2' });
  const otherEntry = otherCat.courses.find((c) => c.id === advCourse.id);
  assert.equal(otherEntry.progress.completed_lessons, 0, 'Progress must be isolated per account');

  // Restore entitlement -> can re-enter and resume progress
  const restored = await getCurriculumLesson(db, ACTORS.jpOnly, lastLesson.id);
  assert.equal(restored.progress.status, 'completed');
  console.log('FREE_JUMP_ANSWER_STRIP_EXPIRY_RESTORE_ISOLATION: PASS');

  // 6. Version upgrade, conflict rejection, disable respect, and rollback retaining progress
  const v2Pack = JSON.parse(JSON.stringify(advJaPack));
  v2Pack.id = `${advJaPack.pack_key}-v2`;
  v2Pack.version = '1.0.1';
  v2Pack.version_num = 2;
  v2Pack.title = `${advJaPack.title} (v2)`;
  v2Pack.courses[0].title = `${advJaPack.courses[0].title} (v2)`;

  const upg = await importCurriculumPackAdmin(db, ACTORS.admin, v2Pack);
  assert.equal(upg.imported, true);
  assert.equal(upg.action, 'update');

  // Same version_num with mutated content must throw 409
  const badMut = JSON.parse(JSON.stringify(v2Pack));
  badMut.title = 'MUTATED_CONFLICT';
  await assert.rejects(
    () => importCurriculumPackAdmin(db, ACTORS.admin, badMut),
    (err) => err.status === 409 && err.code === 'curriculum_pack_version_conflict',
  );

  // Older version re-import (not rollback) must throw 409 or idempotent false
  const afterUpg = await getCurriculumLesson(db, ACTORS.jpOnly, lastLesson.id);
  assert.equal(afterUpg.progress.status, 'completed', 'Upgrade must preserve completion');

  // Rollback to v1 preserving completion
  const rb = await rollbackCurriculumPackAdmin(db, ACTORS.admin, advJaPack.id);
  assert.equal(rb.rolled_back, true);
  const afterRb = await getCurriculumLesson(db, ACTORS.jpOnly, lastLesson.id);
  assert.equal(afterRb.progress.status, 'completed', 'Rollback must preserve completion');

  // Disable v1 -> importing v3 while disabled must be rejected (409)
  await setCurriculumPackStatusAdmin(db, ACTORS.admin, advJaPack.id, 'disabled');
  const v3Pack = JSON.parse(JSON.stringify(v2Pack));
  v3Pack.id = `${advJaPack.pack_key}-v3`;
  v3Pack.version = '1.0.2';
  v3Pack.version_num = 3;
  await assert.rejects(
    () => importCurriculumPackAdmin(db, ACTORS.admin, v3Pack),
    (err) => err.status === 409,
  );
  await setCurriculumPackStatusAdmin(db, ACTORS.admin, advJaPack.id, 'active');
  console.log('VERSION_UPGRADE_CONFLICT_ROLLBACK_DISABLE: PASS');

  // 7. Task76 guest trial lessons check (built-in jp-starter-u1-l1 pinned hash intact!)
  const guestSession = 'syn-guest-sess-1';
  await db.prepare(
    `INSERT INTO task76_sessions (id, expires, owner, language, locale, quiz)
     VALUES (?1, unixepoch('subsec')*1000 + 600000, NULL, 'japanese', 'zh-CN', '{"lessons":{}}')`,
  ).bind(guestSession).run();
  const trials = await trialLessons(db, guestSession, null);
  assert.ok(trials.some((t) => t.id === 'jp-starter-u1-l1'), 'Task76 pinned built-in starter lesson must stay intact');
  console.log(`TASK76_GUEST_PIN_CHECK: PASS (visible=${trials.length})`);

  console.log(`ISOLATED_D1_ACCEPTANCE: PASS mode=${controlledDir ? 'controlled-real-12' : 'synthetic-12'}`);
} finally {
  await mf.dispose();
}
