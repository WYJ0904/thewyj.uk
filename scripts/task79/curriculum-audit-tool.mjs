// Generic Task79 curriculum pack auditor (zero private content embedded).
// Validates Task49 schema, SHA-256 digests, ID collisions, audio_text / prerequisite gates,
// grading invariants, and exact + n-gram near-duplicate overlap across pack groups.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TASK49_LEVEL_TAXONOMY,
  gradeCurriculumExercise,
  validateContentPack,
} from '../../functions/_lib/task49-curriculum-pack.mjs';

const LEVEL_SET = new Set(TASK49_LEVEL_TAXONOMY.map((t) => t.code));

export function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

export function normalizeText(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{Cf}\p{P}]+/gu, '');
}

export function normalizeKeepSpaces(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\p{Cf}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildShingles(value) {
  const clean = normalizeText(value);
  const set = new Set();
  if (!clean) return set;
  // Use character 3-grams for compact scripts (CJK/kana) and mixed prompts,
  // plus word 2-grams when Latin words dominate.
  const hasCjk = /[\u3040-\u30ff\u3400-\u9fff]/u.test(clean);
  if (hasCjk || clean.length < 18) {
    const n = 3;
    if (clean.length <= n) {
      set.add(clean);
    } else {
      for (let i = 0; i <= clean.length - n; i += 1) {
        set.add(clean.slice(i, i + n));
      }
    }
  } else {
    const words = normalizeKeepSpaces(value)
      .replace(/[^\p{L}\p{N}\s']/gu, ' ')
      .split(/\s+/)
      .filter(Boolean);
    if (words.length <= 2) {
      set.add(words.join(' '));
    } else {
      for (let i = 0; i <= words.length - 2; i += 1) {
        set.add(`${words[i]} ${words[i + 1]}`);
      }
    }
  }
  return set;
}

export function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  for (const item of small) {
    if (large.has(item)) inter += 1;
  }
  return inter / (a.size + b.size - inter);
}

function countAudioText(node, path = 'root', hits = []) {
  if (!node || typeof node !== 'object') return hits;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) countAudioText(node[i], `${path}[${i}]`, hits);
    return hits;
  }
  for (const [k, v] of Object.entries(node)) {
    if (k === 'audio_text') hits.push(path);
    countAudioText(v, `${path}.${k}`, hits);
  }
  return hits;
}

function* iterPackExercises(pack) {
  for (const course of pack.courses || []) {
    for (const unit of course.units || []) {
      for (const lesson of unit.lessons || []) {
        for (const exercise of lesson.exercises || []) {
          yield { course, unit, lesson, exercise };
        }
      }
    }
  }
}

export function exerciseCheckSummary(exercise, language) {
  const type = String(exercise.answer_spec?.type || exercise.exercise_type || '');
  const payload = exercise.payload || {};
  const spec = exercise.answer_spec || {};
  let passed = 0;
  let failed = 0;
  const errors = [];

  const run = (label, ans, expectCorrect) => {
    try {
      const res = gradeCurriculumExercise(exercise, ans, language);
      if (Boolean(res.correct) === expectCorrect) passed += 1;
      else {
        failed += 1;
        errors.push(`${label}: expected ${expectCorrect} got ${res.correct}`);
      }
    } catch (err) {
      failed += 1;
      errors.push(`${label}: threw ${err.message}`);
    }
  };

  if (type === 'single_choice') {
    const opts = Array.isArray(payload.options) ? payload.options : [];
    const correctHits = opts.filter((o) => o.id === spec.correct_option).length;
    if (opts.length < 2) errors.push('single_choice fewer than 2 options');
    if (correctHits !== 1) errors.push(`single_choice expected 1 correct option, got ${correctHits}`);
    for (const opt of opts) run(`sc:${opt.id}`, opt.id, opt.id === spec.correct_option);
  } else if (type === 'multi_choice') {
    const opts = Array.isArray(payload.options) ? payload.options : [];
    const expected = new Set(spec.correct_options || []);
    if (!expected.size) errors.push('multi_choice empty correct_options');
    run('mc:exact', [...expected], true);
    if (opts.length <= 6) {
      const total = 1 << opts.length;
      for (let mask = 1; mask < total; mask += 1) {
        const chosen = [];
        for (let i = 0; i < opts.length; i += 1) if (mask & (1 << i)) chosen.push(opts[i].id);
        const ok = chosen.length === expected.size && chosen.every((id) => expected.has(id));
        run(`mc:mask${mask}`, chosen, ok);
      }
    }
  } else if (type === 'vocab_match') {
    const pairs = spec.pairs || {};
    const keys = Object.keys(pairs);
    if (!keys.length) errors.push('vocab_match empty pairs');
    else {
      run('vm:exact', pairs, true);
      if (keys.length >= 2) {
        const swapped = { ...pairs, [keys[0]]: pairs[keys[1]], [keys[1]]: pairs[keys[0]] };
        if (pairs[keys[0]] !== pairs[keys[1]]) run('vm:swap01', swapped, false);
      }
    }
  } else if (type === 'fill_blank') {
    const accepted = Array.isArray(spec.accepted) ? spec.accepted : [];
    if (!accepted.length) errors.push('fill_blank empty accepted');
    for (const ans of accepted) run(`fb:acc`, ans, true);
    run('fb:neg', '__INVALID_SENTINEL_XYZ_999__', false);
  } else if (type === 'sentence_order') {
    const exp = Array.isArray(spec.expected_ids) ? spec.expected_ids : [];
    if (exp.length < 2) errors.push('sentence_order fewer than 2 tiles');
    else {
      run('so:exact', exp, true);
      run('so:rev', [...exp].reverse(), false);
    }
  } else {
    errors.push(`unsupported_grader_type:${type}`);
  }

  return { passed, failed, errors, type };
}

export function promptFingerprintText(exercise) {
  const parts = [exercise.prompt || ''];
  if (exercise.payload?.passage) parts.push(exercise.payload.passage);
  return parts.join(' ');
}

export async function loadPackGroup(label, dirPath) {
  const entries = (await readdir(dirPath)).filter((f) => f.endsWith('.json')).sort();
  const packs = [];
  for (const file of entries) {
    const full = join(dirPath, file);
    const bytes = await readFile(full);
    const raw = JSON.parse(bytes.toString('utf8'));
    const validated = await validateContentPack(raw);
    const audioHits = countAudioText(raw);
    let unitCount = 0;
    let lessonCount = 0;
    let exerciseCount = 0;
    let prereqNonEmpty = 0;
    let graderPassed = 0;
    let graderFailed = 0;
    const graderErrors = [];
    const typeCounts = {};

    for (const c of raw.courses || []) {
      unitCount += (c.units || []).length;
      for (const u of c.units || []) {
        lessonCount += (u.lessons || []).length;
        for (const l of u.lessons || []) {
          if (String(l.prerequisite_lesson_id || '').trim()) prereqNonEmpty += 1;
          exerciseCount += (l.exercises || []).length;
          for (const ex of l.exercises || []) {
            const g = exerciseCheckSummary(ex, raw.language);
            graderPassed += g.passed;
            graderFailed += g.failed;
            typeCounts[g.type] = (typeCounts[g.type] || 0) + 1;
            if (g.errors.length) {
              for (const err of g.errors) graderErrors.push(`${ex.id}: ${err}`);
            }
          }
        }
      }
    }

    packs.push({
      group: label,
      file,
      file_sha256: sha256(bytes),
      bytes: bytes.length,
      id: validated.id,
      pack_key: validated.packKey,
      version: validated.version,
      version_num: validated.versionNum,
      language: validated.language,
      level_code: validated.levelCode,
      content_sha256: validated.contentSha256,
      course_count: (raw.courses || []).length,
      unit_count: unitCount,
      lesson_count: lessonCount,
      exercise_count: exerciseCount,
      type_counts: typeCounts,
      audio_text_hits: audioHits.length,
      prereq_non_empty: prereqNonEmpty,
      grader_passed: graderPassed,
      grader_failed: graderFailed,
      grader_errors: graderErrors,
      raw,
    });
  }
  return packs;
}

export function analyzeGroups(allPacks, { jaccardThreshold = 0.55 } = {}) {
  const seenPackIds = new Map();
  const seenCourseIds = new Map();
  const seenUnitIds = new Map();
  const seenLessonIds = new Map();
  const seenExerciseIds = new Map();
  const collisions = [];

  const recordId = (map, kind, id, owner) => {
    if (map.has(id)) {
      collisions.push({ kind, id, first: map.get(id), duplicate: owner });
    } else {
      map.set(id, owner);
    }
  };

  const stemIndex = [];
  const exactStemMap = new Map();
  const exactMatches = [];

  for (const p of allPacks) {
    if (!LEVEL_SET.has(p.level_code)) {
      collisions.push({ kind: 'invalid_level', id: p.level_code, first: p.id, duplicate: p.group });
    }
    recordId(seenPackIds, 'pack', p.id, `${p.group}:${p.file}`);
    for (const c of p.raw.courses || []) {
      recordId(seenCourseIds, 'course', c.id, `${p.group}:${p.id}`);
      for (const u of c.units || []) {
        recordId(seenUnitIds, 'unit', u.id, `${p.group}:${p.id}`);
        for (const l of u.lessons || []) {
          recordId(seenLessonIds, 'lesson', l.id, `${p.group}:${p.id}`);
          for (const ex of l.exercises || []) {
            recordId(seenExerciseIds, 'exercise', ex.id, `${p.group}:${p.id}`);
            const text = promptFingerprintText(ex);
            const norm = normalizeText(text);
            const item = {
              group: p.group,
              pack_id: p.id,
              pack_key: p.pack_key,
              level_code: p.level_code,
              language: p.language,
              lesson_id: l.id,
              exercise_id: ex.id,
              exercise_type: ex.exercise_type,
              norm,
              shingles: buildShingles(text),
              stem_sha256: sha256(Buffer.from(norm, 'utf8')),
            };
            if (exactStemMap.has(norm)) {
              const prev = exactStemMap.get(norm);
              exactMatches.push({
                a_group: prev.group,
                a_exercise: prev.exercise_id,
                a_level: prev.level_code,
                b_group: item.group,
                b_exercise: item.exercise_id,
                b_level: item.level_code,
                stem_sha256: item.stem_sha256,
              });
            } else {
              exactStemMap.set(norm, item);
            }
            stemIndex.push(item);
          }
        }
      }
    }
  }

  // Pairwise n-gram Jaccard within same language across distinct groups (and same-group high overlap)
  const nearMatches = [];
  for (let i = 0; i < stemIndex.length; i += 1) {
    const a = stemIndex[i];
    if (a.shingles.size < 4) continue;
    for (let j = i + 1; j < stemIndex.length; j += 1) {
      const b = stemIndex[j];
      if (a.language !== b.language) continue;
      if (a.norm === b.norm) continue;
      if (b.shingles.size < 4) continue;
      // Quick size upper bound pruning
      const minS = Math.min(a.shingles.size, b.shingles.size);
      const maxS = Math.max(a.shingles.size, b.shingles.size);
      if (minS / maxS < jaccardThreshold) continue;
      const sim = jaccard(a.shingles, b.shingles);
      if (sim >= jaccardThreshold) {
        nearMatches.push({
          a_group: a.group,
          a_exercise: a.exercise_id,
          a_level: a.level_code,
          b_group: b.group,
          b_exercise: b.exercise_id,
          b_level: b.level_code,
          similarity: Math.round(sim * 1000) / 1000,
        });
      }
    }
  }

  const groupTotals = {};
  const levelTotals = {};
  for (const p of allPacks) {
    const g = (groupTotals[p.group] ||= { packs: 0, courses: 0, units: 0, lessons: 0, exercises: 0, audio_text_hits: 0, prereq_non_empty: 0, grader_passed: 0, grader_failed: 0 });
    g.packs += 1;
    g.courses += p.course_count;
    g.units += p.unit_count;
    g.lessons += p.lesson_count;
    g.exercises += p.exercise_count;
    g.audio_text_hits += p.audio_text_hits;
    g.prereq_non_empty += p.prereq_non_empty;
    g.grader_passed += p.grader_passed;
    g.grader_failed += p.grader_failed;

    const lv = (levelTotals[p.level_code] ||= { packs: 0, lessons: 0, exercises: 0, by_group: {} });
    lv.packs += 1;
    lv.lessons += p.lesson_count;
    lv.exercises += p.exercise_count;
    lv.by_group[p.group] = (lv.by_group[p.group] || 0) + p.exercise_count;
  }

  return {
    group_totals: groupTotals,
    level_totals: levelTotals,
    collisions,
    exact_matches: exactMatches,
    near_matches: nearMatches,
    pack_summaries: allPacks.map(({ raw, ...rest }) => rest),
    stem_fingerprints: stemIndex.map(({ shingles, norm, ...rest }) => rest),
  };
}

function parseArgs(argv) {
  const groups = [];
  let outDir = '';
  let threshold = 0.55;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--group' && argv[i + 1]) {
      const val = argv[++i];
      const eq = val.indexOf('=');
      if (eq === -1) throw new Error(`Invalid --group value (expected label=dir): ${val}`);
      groups.push({ label: val.slice(0, eq), dir: resolve(val.slice(eq + 1)) });
    } else if (arg === '--out-dir' && argv[i + 1]) {
      outDir = resolve(argv[++i]);
    } else if (arg === '--threshold' && argv[i + 1]) {
      threshold = Number(argv[++i]);
    }
  }
  return { groups, outDir, threshold };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { groups, outDir, threshold } = parseArgs(process.argv.slice(2));
  if (!groups.length) {
    console.error('Usage: node scripts/task79/curriculum-audit-tool.mjs --group label=dir [--group ...] [--out-dir dir] [--threshold 0.55]');
    process.exit(1);
  }
  const allPacks = [];
  for (const g of groups) {
    const loaded = await loadPackGroup(g.label, g.dir);
    allPacks.push(...loaded);
  }
  const report = analyzeGroups(allPacks, { jaccardThreshold: threshold });
  const sanitized = {
    generated_at: new Date().toISOString(),
    threshold,
    group_totals: report.group_totals,
    level_totals: report.level_totals,
    collision_count: report.collisions.length,
    exact_match_count: report.exact_matches.length,
    near_match_count: report.near_matches.length,
    cross_group_exact_matches: report.exact_matches.filter((m) => m.a_group !== m.b_group).length,
    cross_group_near_matches: report.near_matches.filter((m) => m.a_group !== m.b_group).length,
    grader_failures: report.pack_summaries.reduce((s, p) => s + p.grader_failed, 0),
    pack_summaries: report.pack_summaries,
  };
  if (outDir) {
    await mkdir(outDir, { recursive: true });
    await writeFile(join(outDir, 'audit-report.json'), JSON.stringify({ ...sanitized, collisions: report.collisions, exact_matches: report.exact_matches, near_matches: report.near_matches }, null, 2), 'utf8');
    await writeFile(join(outDir, 'sanitized-summary.json'), JSON.stringify(sanitized, null, 2), 'utf8');
    await writeFile(join(outDir, 'stem-fingerprints.json'), JSON.stringify(report.stem_fingerprints), 'utf8');
  }
  console.log(JSON.stringify(sanitized, null, 2));
  if (sanitized.collision_count > 0 || sanitized.grader_failures > 0) process.exitCode = 2;
}
