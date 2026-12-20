// Comprehensive automated QA for Task79 complete curriculum packs.
// Checks: baseline SHA integrity, global ID uniqueness, zero audio_text, exhaustive grading,
// isolated Miniflare D1 import/idempotency/ACL/expiration/renewal/progress/rollback.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBuiltPacks } from '../../scripts/task79/complete/build.mjs';
import { editions } from '../../scripts/task79/title-errata.mjs';
import { pack as kanaScenesPack } from '../../scripts/task79/kana-scenes.mjs';
import {
  STARTER_JAPANESE_PACK,
  gradeCurriculumExercise as grade,
  validateContentPack,
} from '../../functions/_lib/task49-curriculum-pack.mjs';
import * as api from '../../functions/_lib/task49-curriculum-service.mjs';
import { withLocalApp } from '../task40/browser-local.mjs';

const args = process.argv.slice(2);
let levelFilter = 'all';
const idx = args.indexOf('--level');
if (idx !== -1 && args[idx + 1]) levelFilter = args[idx + 1];

function assertNoAudioText(node, path = 'root') {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) assertNoAudioText(node[i], `${path}[${i}]`);
    return;
  }
  for (const [k, v] of Object.entries(node)) {
    assert.notEqual(k, 'audio_text', `Forbidden audio_text at ${path}.${k}`);
    assertNoAudioText(v, `${path}.${k}`);
  }
}

function collectIds(pack) {
  const courseIds = [];
  const unitIds = [];
  const lessonIds = [];
  const exerciseIds = [];
  for (const c of pack.courses) {
    courseIds.push(c.id);
    for (const u of c.units) {
      unitIds.push(u.id);
      for (const l of u.lessons) {
        lessonIds.push(l.id);
        for (const e of l.exercises) exerciseIds.push(e.id);
      }
    }
  }
  return { courseIds, unitIds, lessonIds, exerciseIds };
}

function getAllSubsets(items) {
  const out = [];
  const total = 1 << items.length;
  for (let mask = 1; mask < total; mask++) {
    const sub = [];
    for (let i = 0; i < items.length; i++) {
      if (mask & (1 << i)) sub.push(items[i]);
    }
    out.push(sub);
  }
  return out;
}

const { active: baseline48, rows: baselineRows } = await editions();
assert.deepEqual(
  baselineRows,
  JSON.parse(await readFile('docs/task79/recommended.json', 'utf8')),
  'Baseline 48 recommended manifest drifted!',
);
const baselinePacks = [STARTER_JAPANESE_PACK, ...baseline48, kanaScenesPack];

const seenPackKeys = new Set();
const seenPackIds = new Set();
const seenCourses = new Set();
const seenUnits = new Set();
const seenLessons = new Set();
const seenExercises = new Set();

for (const bp of baselinePacks) {
  seenPackKeys.add(bp.pack_key);
  seenPackIds.add(bp.id);
  const ids = collectIds(bp);
  ids.courseIds.forEach((x) => seenCourses.add(x));
  ids.unitIds.forEach((x) => seenUnits.add(x));
  ids.lessonIds.forEach((x) => seenLessons.add(x));
  ids.exerciseIds.forEach((x) => seenExercises.add(x));
}

const built = await loadBuiltPacks(levelFilter);
assert.ok(built.length > 0, `No complete packs loaded for filter=${levelFilter}`);

let totalLessons = 0;
let totalExercises = 0;
let totalPositiveChecks = 0;
let totalNegativeChecks = 0;
const typeCounts = {};

for (const item of built) {
  const p = item.pack;
  // 1. Validate schema & size & zero audio_text
  assertNoAudioText(p, p.id);
  const validated = await validateContentPack(p);
  assert.equal(validated.contentSha256, item.contentSha256, `${p.id}: digest mismatch`);
  assert.ok(JSON.stringify(p).length < 512 * 1024, `${p.id}: exceeds 512KB limit`);

  // 2. Global ID uniqueness against baseline and sibling new packs
  assert.ok(!seenPackKeys.has(p.pack_key), `Duplicate pack_key: ${p.pack_key}`);
  assert.ok(!seenPackIds.has(p.id), `Duplicate pack.id: ${p.id}`);
  seenPackKeys.add(p.pack_key);
  seenPackIds.add(p.id);
  const ids = collectIds(p);
  for (const x of ids.courseIds) { assert.ok(!seenCourses.has(x), `Duplicate course.id: ${x}`); seenCourses.add(x); }
  for (const x of ids.unitIds) { assert.ok(!seenUnits.has(x), `Duplicate unit.id: ${x}`); seenUnits.add(x); }
  for (const x of ids.lessonIds) { assert.ok(!seenLessons.has(x), `Duplicate lesson.id: ${x}`); seenLessons.add(x); }
  for (const x of ids.exerciseIds) { assert.ok(!seenExercises.has(x), `Duplicate exercise.id: ${x}`); seenExercises.add(x); }

  // 3. Exhaustive grader verification on every exercise
  for (const c of p.courses) {
    for (const u of c.units) {
      for (const l of u.lessons) {
        totalLessons++;
        assert.equal(l.prerequisite_lesson_id, '', `${l.id}: must allow free navigation`);
        for (const e of l.exercises) {
          totalExercises++;
          typeCounts[e.exercise_type] = (typeCounts[e.exercise_type] || 0) + 1;
          const spec = e.answer_spec;
          if (spec.type === 'single_choice') {
            const opts = e.payload.options;
            assert.equal(new Set(opts.map((o) => o.text)).size, opts.length, `${e.id}: duplicate option text`);
            for (const o of opts) {
              const res = grade(e, o.id, p.language);
              if (o.id === spec.correct_option) {
                assert.equal(res.correct, true, `${e.id}: expected ${o.id} to be correct`);
                totalPositiveChecks++;
              } else {
                assert.equal(res.correct, false, `${e.id}: expected ${o.id} to be wrong`);
                totalNegativeChecks++;
              }
            }
          } else if (spec.type === 'multi_choice') {
            const opts = e.payload.options;
            assert.equal(new Set(opts.map((o) => o.text)).size, opts.length, `${e.id}: duplicate option text`);
            const expectedKey = [...spec.correct_options].sort().join(',');
            const subsets = getAllSubsets(opts.map((o) => o.id));
            for (const sub of subsets) {
              const res = grade(e, sub, p.language);
              const isMatch = [...sub].sort().join(',') === expectedKey;
              assert.equal(res.correct, isMatch, `${e.id}: multi subset [${sub.join(',')}] expected ${isMatch}`);
              if (isMatch) totalPositiveChecks++;
              else totalNegativeChecks++;
            }
          } else if (spec.type === 'fill_blank') {
            for (const acc of spec.accepted) {
              assert.equal(grade(e, acc, p.language).correct, true, `${e.id}: accepted "${acc}" failed`);
              totalPositiveChecks++;
            }
            const wrongProbe = '__INVALID_WRONG_ANSWER_ZZZ__';
            assert.equal(grade(e, wrongProbe, p.language).correct, false, `${e.id}: wrong probe passed!`);
            totalNegativeChecks++;
          } else if (spec.type === 'vocab_match') {
            const exact = spec.pairs;
            assert.equal(grade(e, exact, p.language).correct, true, `${e.id}: exact pairs failed`);
            totalPositiveChecks++;
            const keys = Object.keys(exact);
            if (keys.length >= 2) {
              const swapped = { ...exact, [keys[0]]: exact[keys[1]], [keys[1]]: exact[keys[0]] };
              assert.equal(grade(e, swapped, p.language).correct, false, `${e.id}: swapped pairs passed!`);
              totalNegativeChecks++;
            }
          } else if (spec.type === 'sentence_order') {
            assert.equal(grade(e, spec.expected_ids, p.language).correct, true, `${e.id}: expected order failed`);
            totalPositiveChecks++;
            const rev = [...spec.expected_ids].reverse();
            assert.equal(grade(e, rev, p.language).correct, false, `${e.id}: reversed order passed!`);
            totalNegativeChecks++;
            const swapped = [...spec.expected_ids];
            [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
            assert.equal(grade(e, swapped, p.language).correct, false, `${e.id}: swapped order passed!`);
            totalNegativeChecks++;
          } else {
            assert.fail(`${e.id}: unhandled answer_spec.type ${spec.type}`);
          }
        }
      }
    }
  }
}

console.log(
  `PASS offline: ${built.length} pack(s), ${totalLessons} lessons, ${totalExercises} exercises, ${totalPositiveChecks} positive / ${totalNegativeChecks} negative checks`,
);
console.log('EXERCISE_TYPES:', JSON.stringify(typeCounts));

const FREE_LEVELS = new Set(['starter', 'jlpt_n5', 'jlpt_n4', 'cefr_a1', 'cefr_a2']);
const owner = { id: 't40owner', role: 'super_admin' };
const freeUser = { id: 't40other', role: 'user', entitlements: [] };
const toolsUser = { id: 't40other', role: 'user', entitlements: ['tools_access'] };
const jpUser = { id: 't40other', role: 'user', entitlements: ['language_japanese_access'] };
const enUser = { id: 't40other', role: 'user', entitlements: ['language_english_access'] };
const dualUser = { id: 't40other', role: 'user', entitlements: ['language_all_access'] };
const allUser = { id: 't40other', role: 'user', entitlements: ['all_features_access'] };

function correctAnswerFor(e) {
  const s = e.answer_spec;
  if (s.type === 'single_choice') return s.correct_option;
  if (s.type === 'multi_choice') return s.correct_options;
  if (s.type === 'fill_blank') return s.accepted[0];
  if (s.type === 'vocab_match') return s.pairs;
  if (s.type === 'sentence_order') return s.expected_ids;
  throw new Error(`Unknown spec type: ${s.type}`);
}

await withLocalApp(
  async ({ db }) => {
    await db.prepare("DELETE FROM task13_user_entitlement_overrides WHERE user_id='t40other'").run();
    const install = (p) => api.importCurriculumPackAdmin(db, owner, p);

    // Import one baseline pack to confirm zero interference
    const baselineSample = baseline48.find((p) => p.pack_key === 'path-starter');
    await install(baselineSample);
    const baselineLesson = baselineSample.courses[0].units[0].lessons[0];
    await api.markLessonStudied(db, freeUser, baselineLesson.id);
    for (const e of baselineLesson.exercises) {
      await api.submitCurriculumExercise(db, freeUser, e.id, {
        answer: correctAnswerFor(e),
        attempt_idempotency_key: `base-${e.id}`,
      });
    }
    await api.completeCurriculumLesson(db, freeUser, baselineLesson.id);
    const baselineSnapshot = await api.getCurriculumLesson(db, freeUser, baselineLesson.id);
    assert.equal(baselineSnapshot.progress.status, 'completed');

    let rollbackChecked = false;
    for (const item of built) {
      const p = item.pack;
      const first = await install(p);
      assert.equal(first.imported, true, `${p.id}: first import failed`);
      const replay = await install(p);
      assert.equal(replay.imported, false, `${p.id}: replay should be idempotent no-op`);

      const isFree = FREE_LEVELS.has(p.level_code);
      const lessons = p.courses.flatMap((c) => c.units.flatMap((u) => u.lessons));
      const sampleFirst = lessons[0];
      const sampleLast = lessons.at(-1);
      let completedUser = freeUser;
      let savedProgress = null;
      let savedAttempts = null;

      if (isFree) {
        const view = await api.getCurriculumLesson(db, freeUser, sampleFirst.id);
        assert.equal(view.lesson.access, 'free', `${p.id}: should be free`);
        assert.ok(!JSON.stringify(view.exercises).includes('answer_spec'), `${p.id}: answer_spec leaked!`);
        // Complete last lesson directly to prove free non-sequential navigation
        await api.markLessonStudied(db, freeUser, sampleLast.id);
        for (const e of sampleLast.exercises) {
          const r = await api.submitCurriculumExercise(db, freeUser, e.id, {
            answer: correctAnswerFor(e),
            attempt_idempotency_key: `qa-${e.id}`,
          });
          assert.equal(r.correct, true, `${e.id}: live D1 submit should be correct`);
        }
        await api.completeCurriculumLesson(db, freeUser, sampleLast.id);
        const done = await api.getCurriculumLesson(db, freeUser, sampleLast.id);
        assert.equal(done.progress.status, 'completed', `${sampleLast.id}: should complete`);
        savedProgress = done.progress;
        savedAttempts = done.exercises.map((e) => e.last_attempt);
      } else {
        const rightEntitlement = p.language === 'japanese' ? 'language_japanese_access' : 'language_english_access';
        const rightUser = p.language === 'japanese' ? jpUser : enUser;
        const wrongUser = p.language === 'japanese' ? enUser : jpUser;
        completedUser = rightUser;
        // Free, tools, and opposite-language users must be denied with 403
        for (const denied of [freeUser, toolsUser, wrongUser]) {
          await assert.rejects(() => api.getCurriculumLesson(db, denied, sampleFirst.id), { status: 403 });
        }
        // Same-language, dual-language, and all-features users must be granted member access
        for (const allowed of [rightUser, dualUser, allUser]) {
          const check = await api.getCurriculumLesson(db, allowed, sampleFirst.id);
          assert.equal(check.lesson.access, 'member', `${p.id}: should be member`);
          assert.ok(!JSON.stringify(check.exercises).includes('answer_spec'), `${p.id}: answer_spec leaked!`);
        }
        // Entitled user can study, answer, and complete non-sequentially
        await api.markLessonStudied(db, rightUser, sampleLast.id);
        for (const e of sampleLast.exercises) {
          const r = await api.submitCurriculumExercise(db, rightUser, e.id, {
            answer: correctAnswerFor(e),
            attempt_idempotency_key: `qa-${e.id}`,
          });
          assert.equal(r.correct, true, `${e.id}: live D1 submit should be correct`);
        }
        await api.completeCurriculumLesson(db, rightUser, sampleLast.id);
        const done = await api.getCurriculumLesson(db, rightUser, sampleLast.id);
        assert.equal(done.progress.status, 'completed', `${sampleLast.id}: should complete`);
        savedProgress = done.progress;
        savedAttempts = done.exercises.map((e) => e.last_attempt);

        // Expiration and explicit revocation lock all 4 lesson endpoints with 403
        const revokedUser = { ...rightUser, revoked_entitlements: [rightEntitlement] };
        for (const expired of [freeUser, revokedUser]) {
          await assert.rejects(() => api.getCurriculumLesson(db, expired, sampleLast.id), { status: 403 });
          await assert.rejects(() => api.markLessonStudied(db, expired, sampleLast.id), { status: 403 });
          await assert.rejects(
            () =>
              api.submitCurriculumExercise(db, expired, sampleLast.exercises[0].id, {
                answer: correctAnswerFor(sampleLast.exercises[0]),
                attempt_idempotency_key: `qa-exp-${sampleLast.exercises[0].id}`,
              }),
            { status: 403 },
          );
          await assert.rejects(() => api.completeCurriculumLesson(db, expired, sampleLast.id), { status: 403 });
        }
        // Renewal restores access with completed progress intact
        const restored = await api.getCurriculumLesson(db, allUser, sampleLast.id);
        assert.equal(restored.progress.status, 'completed', `${sampleLast.id}: progress lost after renewal`);
      }

      // Real versioned upgrade + rollback check on first pack per run
      if (!rollbackChecked) {
        const next = structuredClone(p);
        Object.assign(next, { id: `${p.pack_key}-v2`, version_num: 2, version: '1.0.1' });
        next.courses[0].title += ' (v2 test)';
        const upgraded = await install(next);
        assert.equal(upgraded.action, 'update', `${p.id}: v2 upgrade failed`);
        const afterUp = await api.getCurriculumLesson(db, completedUser, sampleLast.id);
        assert.deepEqual(afterUp.progress, savedProgress, `${p.id}: progress changed on v2 upgrade`);
        assert.deepEqual(
          afterUp.exercises.map((e) => e.last_attempt),
          savedAttempts,
          `${p.id}: attempts changed on v2 upgrade`,
        );
        await api.rollbackCurriculumPackAdmin(db, owner, p.id);
        const afterRb = await api.getCurriculumLesson(db, completedUser, sampleLast.id);
        assert.deepEqual(afterRb.progress, savedProgress, `${p.id}: progress changed on v1 rollback`);
        assert.deepEqual(
          afterRb.exercises.map((e) => e.last_attempt),
          savedAttempts,
          `${p.id}: attempts changed on v1 rollback`,
        );
        rollbackChecked = true;
        console.log(`PASS D1 upgrade+rollback: ${p.id} -> ${next.id} -> ${p.id} (progress & attempts preserved)`);
      }

      console.log(
        `PASS D1: ${p.id} (free=${isFree}, idempotent, no answer leak, non-sequential complete, 6-tier ACL/expiry/revocation/renewal)`,
      );
    }

    // Confirm baseline progress and attempts completely untouched
    const baselineAfter = await api.getCurriculumLesson(db, freeUser, baselineLesson.id);
    assert.deepEqual(baselineAfter.progress, baselineSnapshot.progress);
    assert.deepEqual(
      baselineAfter.exercises.map((e) => e.last_attempt),
      baselineSnapshot.exercises.map((e) => e.last_attempt),
    );
    console.log('PASS baseline non-interference: path-starter progress and attempts byte-identical');
  },
  { compareBaseline: false },
);
