// Shared offline compiler & strict linter for Task79 complete curriculum packs.
// Compiled JSON packs contain answer_spec and must NEVER be placed in static Pages assets or git.
import assert from 'node:assert/strict';
import {
  TASK49_LEVEL_TAXONOMY,
  TASK49_PACK_SCHEMA_VERSION,
  validateContentPack,
  gradeCurriculumExercise,
} from '../../../functions/_lib/task49-curriculum-pack.mjs';

function assertNoAudioText(node, path = 'root') {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) assertNoAudioText(node[i], `${path}[${i}]`);
    return;
  }
  for (const [k, v] of Object.entries(node)) {
    assert.notEqual(
      k,
      'audio_text',
      `Forbidden audio_text field at ${path}.${k} (Azure TTS is paused; keep listening scripts as plain text)`,
    );
    assertNoAudioText(v, `${path}.${k}`);
  }
}

export function single(opts) {
  const {
    id,
    type = 'single_choice',
    difficulty = 2,
    knowledge_id,
    knowledge_label,
    prompt,
    instruction = '请选择最恰当的一项。',
    options,
    correct,
    explanation,
    passage,
    passage_translation,
    points = 10,
  } = opts;
  assert.ok(Array.isArray(options) && options.length >= 3, `${id}: need >= 3 options`);
  assert.ok(Number.isInteger(correct) && correct >= 0 && correct < options.length, `${id}: invalid correct index`);
  const optionTexts = options.map((t) => String(t).trim());
  assert.equal(new Set(optionTexts).size, optionTexts.length, `${id}: duplicate option text`);
  const ids = 'abcdef'.slice(0, options.length).split('');
  const payload = {
    options: optionTexts.map((text, idx) => ({ id: ids[idx], text })),
    ...(passage ? { passage } : {}),
    ...(passage_translation ? { passage_translation } : {}),
  };
  return {
    id,
    exercise_type: type,
    difficulty,
    knowledge_id,
    knowledge_label,
    prompt,
    instruction,
    payload,
    answer_spec: { type: 'single_choice', correct_option: ids[correct] },
    explanation,
    points,
  };
}

export function multi(opts) {
  const {
    id,
    difficulty = 2,
    knowledge_id,
    knowledge_label,
    prompt,
    instruction = '选出所有符合要求的选项（多选）。',
    options,
    correct,
    explanation,
    passage,
    passage_translation,
    points = 15,
  } = opts;
  assert.ok(Array.isArray(options) && options.length >= 3, `${id}: need >= 3 options`);
  assert.ok(Array.isArray(correct) && correct.length >= 2 && correct.length < options.length, `${id}: multi needs >=2 and <all correct`);
  const optionTexts = options.map((t) => String(t).trim());
  assert.equal(new Set(optionTexts).size, optionTexts.length, `${id}: duplicate option text`);
  const ids = 'abcdef'.slice(0, options.length).split('');
  const correctIds = [...new Set(correct)].map((idx) => {
    assert.ok(Number.isInteger(idx) && idx >= 0 && idx < options.length, `${id}: invalid correct index ${idx}`);
    return ids[idx];
  });
  const payload = {
    options: optionTexts.map((text, idx) => ({ id: ids[idx], text })),
    ...(passage ? { passage } : {}),
    ...(passage_translation ? { passage_translation } : {}),
  };
  return {
    id,
    exercise_type: 'multi_choice',
    difficulty,
    knowledge_id,
    knowledge_label,
    prompt,
    instruction,
    payload,
    answer_spec: { type: 'multi_choice', correct_options: correctIds },
    explanation,
    points,
  };
}

export function fill(opts) {
  const {
    id,
    difficulty = 2,
    knowledge_id,
    knowledge_label,
    prompt,
    instruction = '请输入正确内容。',
    placeholder = '在此输入答案',
    mode = 'kana',
    accepted,
    wrongSample,
    explanation,
    points = 10,
  } = opts;
  assert.ok(Array.isArray(accepted) && accepted.length >= 1, `${id}: fill_blank needs accepted answers`);
  const cleanAccepted = accepted.map((a) => String(a).trim()).filter(Boolean);
  assert.ok(cleanAccepted.length === accepted.length, `${id}: blank accepted answer`);
  return {
    id,
    exercise_type: 'fill_blank',
    difficulty,
    knowledge_id,
    knowledge_label,
    prompt,
    instruction,
    payload: { placeholder, ...(wrongSample ? { _wrong_hint_excluded: undefined } : {}) },
    answer_spec: { type: 'fill_blank', mode, accepted: cleanAccepted },
    explanation,
    points,
  };
}

export function match(opts) {
  const {
    id,
    difficulty = 2,
    knowledge_id,
    knowledge_label,
    prompt,
    instruction = '将左侧各项与右侧正确释义配对。',
    pairs, // array of [leftText, rightText]
    explanation,
    points = 15,
  } = opts;
  assert.ok(Array.isArray(pairs) && pairs.length >= 3, `${id}: vocab_match needs >= 3 pairs`);
  const leftTexts = pairs.map((p) => String(p[0]).trim());
  const rightTexts = pairs.map((p) => String(p[1]).trim());
  assert.equal(new Set(leftTexts).size, leftTexts.length, `${id}: duplicate left text`);
  assert.equal(new Set(rightTexts).size, rightTexts.length, `${id}: duplicate right text`);
  const left = leftTexts.map((text, i) => ({ id: `l${i + 1}`, text }));
  // Deterministic non-identity permutation for right side
  const n = pairs.length;
  const shift = n > 2 ? Math.floor(n / 2) : 1;
  const right = pairs.map((_, i) => {
    const srcIdx = (i + shift) % n;
    return { id: `r${srcIdx + 1}`, text: rightTexts[srcIdx] };
  });
  const answerPairs = {};
  for (let i = 0; i < n; i++) answerPairs[`l${i + 1}`] = `r${i + 1}`;
  return {
    id,
    exercise_type: 'vocab_match',
    difficulty,
    knowledge_id,
    knowledge_label,
    prompt,
    instruction,
    payload: { left, right },
    answer_spec: { type: 'vocab_match', pairs: answerPairs },
    explanation,
    points,
  };
}

export function order(opts) {
  const {
    id,
    difficulty = 2,
    knowledge_id,
    knowledge_label,
    prompt,
    instruction = '按正确语序排列以下词块。',
    chunks,
    separator = '',
    explanation,
    points = 15,
  } = opts;
  assert.ok(Array.isArray(chunks) && chunks.length >= 3, `${id}: sentence_order needs >= 3 chunks`);
  const clean = chunks.map((c) => String(c).trim());
  assert.equal(new Set(clean).size, clean.length, `${id}: duplicate chunk text`);
  const orderedTiles = clean.map((text, i) => ({ id: `t${i + 1}`, text }));
  // Rotate/interleave deterministically so shuffled != expected
  const shuffled = [...orderedTiles.slice(1), orderedTiles[0]];
  if (clean.length >= 4) shuffled.reverse();
  const expectedIds = orderedTiles.map((t) => t.id);
  assert.notDeepEqual(shuffled.map((t) => t.id), expectedIds, `${id}: shuffled order equals expected`);
  return {
    id,
    exercise_type: 'sentence_order',
    difficulty,
    knowledge_id,
    knowledge_label,
    prompt,
    instruction,
    payload: { tiles: shuffled, word_separator: separator },
    answer_spec: { type: 'sentence_order', expected_ids: expectedIds },
    explanation,
    points,
  };
}

export async function buildCompletePack(spec) {
  const taxonomy = TASK49_LEVEL_TAXONOMY.find((t) => t.code === spec.level_code);
  assert.ok(taxonomy, `Unknown level_code: ${spec.level_code}`);
  assert.equal(taxonomy.language, spec.language, `Language mismatch for ${spec.level_code}`);

  const versionNum = spec.version_num ?? 1;
  const version = spec.version ?? `1.0.${versionNum - 1}`;
  const packId = spec.id ?? `${spec.pack_key}-v${versionNum}`;
  const prefix = spec.prefix;
  assert.ok(prefix, `Missing ID prefix for ${spec.pack_key}`);

  const units = spec.units.map((u, ui) => {
    const uNum = ui + 1;
    const unitId = u.id ?? `${prefix}-u${uNum}`;
    const lessons = u.lessons.map((l, li) => {
      const lNum = li + 1;
      const lessonId = l.id ?? `${unitId}-l${lNum}`;
      assert.ok(Array.isArray(l.objectives) && l.objectives.length >= 1, `${lessonId}: missing objectives`);
      assert.ok(Array.isArray(l.content_blocks) && l.content_blocks.length >= 3, `${lessonId}: need >= 3 content_blocks`);
      const hasVocab = l.content_blocks.some((b) => b.kind === 'vocab_table' && Array.isArray(b.items) && b.items.length >= 3);
      assert.ok(hasVocab, `${lessonId}: missing structured vocab_table (>= 3 items)`);
      const hasExplanation = l.content_blocks.some((b) => b.kind === 'explanation' && b.body && b.body.length >= 40);
      assert.ok(hasExplanation, `${lessonId}: missing substantive explanation block`);
      assert.ok(Array.isArray(l.review_tasks) && l.review_tasks.length >= 2, `${lessonId}: need >= 2 review_tasks`);
      assert.ok(Array.isArray(l.exercises) && l.exercises.length >= 3, `${lessonId}: need >= 3 exercises`);

      const defaultKnowledgeId = l.knowledge_ids?.[0] ?? `${spec.language}:${prefix}:${unitId}-l${lNum}`;
      const knowledgeIds = l.knowledge_ids?.length ? l.knowledge_ids : [defaultKnowledgeId];
      const exercises = l.exercises.map((ex, ei) => {
        const exId = ex.id ?? `${lessonId}-q${ei + 1}`;
        const built = {
          ...ex,
          id: exId,
          exercise_order: ei + 1,
          knowledge_id: ex.knowledge_id ?? defaultKnowledgeId,
          knowledge_label: ex.knowledge_label ?? l.title,
        };
        assert.ok(built.explanation && built.explanation.trim().length >= 8, `${exId}: explanation too short`);
        return built;
      });

      return {
        id: lessonId,
        lesson_order: lNum,
        title: l.title,
        summary: l.summary,
        objectives: l.objectives,
        prerequisite_lesson_id: '', // V7.0-79-03: free navigation within entitlement
        knowledge_ids: knowledgeIds,
        min_pass_accuracy: l.min_pass_accuracy ?? 0.65,
        estimated_minutes: l.estimated_minutes ?? 20,
        content_blocks: l.content_blocks,
        review_tasks: l.review_tasks,
        exercises,
      };
    });
    return {
      id: unitId,
      unit_order: uNum,
      title: u.title,
      summary: u.summary,
      objectives: u.objectives ?? lessons.map((x) => x.title),
      estimated_minutes: lessons.reduce((s, x) => s + x.estimated_minutes, 0),
      lessons,
    };
  });

  const allLessons = units.flatMap((u) => u.lessons);
  const allExercises = allLessons.flatMap((l) => l.exercises);
  const courseId = spec.course_id ?? `${prefix}-core`;
  const course = {
    id: courseId,
    language: spec.language,
    category: spec.category ?? 'comprehensive',
    level_code: spec.level_code,
    level_label: spec.level_label ?? taxonomy.label,
    title: spec.title,
    subtitle: spec.subtitle ?? `${taxonomy.label} · ${units.length} 单元 · ${allLessons.length} 课 · ${allExercises.length} 题`,
    description: spec.description,
    target_audience: spec.target_audience,
    objectives: spec.objectives ?? units.map((u) => `${u.title}：${u.summary}`),
    prerequisites: spec.prerequisites ?? ['按自身目标自由选课；无需前置解锁门槛。'],
    estimated_minutes: units.reduce((s, u) => s + u.estimated_minutes, 0),
    sort_order: spec.sort_order ?? (taxonomy.order + 20),
    units,
  };

  const pack = {
    schema_version: TASK49_PACK_SCHEMA_VERSION,
    id: packId,
    pack_key: spec.pack_key,
    version,
    version_num: versionNum,
    language: spec.language,
    level_code: spec.level_code,
    level_label: spec.level_label ?? taxonomy.label,
    title: spec.title,
    author: spec.author ?? 'Aeris 课程教研组（原创）',
    provider: spec.provider ?? 'Aeris Original Curriculum',
    source_url: spec.source_url ?? 'https://thewyj.uk/curriculum',
    license_type: spec.license_type ?? 'Aeris First-Party Original Content',
    license_notice:
      spec.license_notice ??
      '本课程为 Aeris 原创教学内容，未复制商业教材、官方真题或未经授权音频。听辨材料为纯文本脚本，真实音频与外部教师审校待补。非官方词汇表或认证课程。',
    commercial_allowed: true,
    attribution_required: false,
    redistribution_notes: '仅供 Aeris Task49 受控管理环境版本化导入；禁止将含答案文件放入静态 Pages 目录。',
    published_at: spec.published_at ?? '2026-12-20T12:30:00+08:00',
    courses: [course],
  };

  // Hard invariants
  assertNoAudioText(pack);
  const serializedPretty = JSON.stringify(pack, null, 2) + '\n';
  const serializedCompact = JSON.stringify(pack);
  assert.ok(
    serializedCompact.length < 512 * 1024,
    `${pack.id}: compact JSON size ${serializedCompact.length} exceeds Task49 512 KB limit`,
  );
  const validated = await validateContentPack(pack);

  // Quick smoke check against real grader for fill_blank accepted answers
  for (const ex of allExercises) {
    if (ex.exercise_type === 'fill_blank') {
      for (const acc of ex.answer_spec.accepted) {
        const res = gradeCurriculumExercise(ex, acc, spec.language);
        assert.equal(res.correct, true, `${ex.id}: accepted answer "${acc}" failed grader normalization`);
      }
    }
  }

  return {
    pack,
    contentSha256: validated.contentSha256,
    stats: {
      id: pack.id,
      pack_key: pack.pack_key,
      language: pack.language,
      level_code: pack.level_code,
      version: pack.version,
      version_num: pack.version_num,
      units: units.length,
      lessons: allLessons.length,
      exercises: allExercises.length,
      compact_bytes: serializedCompact.length,
      pretty_bytes: Buffer.byteLength(serializedPretty, 'utf8'),
      content_sha256: validated.contentSha256,
    },
  };
}
