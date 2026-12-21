import { sha256Hex } from './cloudflare-foundation.mjs';
import { POINTS_BY_ID } from './task26-catalog.mjs';
import { masteryView } from './task26-mastery.mjs';

export const DIAGNOSIS_SKILLS = Object.freeze([
  'vocabulary', 'grammar', 'reading', 'listening', 'speaking', 'writing',
]);
export const LEGACY_SKILLS = Object.freeze(['meaning', 'reading', 'spelling', 'cloze']);
export const MAX_WINDOW_DAYS = 366;
export const DEFAULT_RETENTION_DAYS = 365;

const DAY_MS = 86400000;
const CONTROL_BIDI_RE = /[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/gu;
const LEVEL_ORDER_EN = ['primary_1', 'primary_2', 'primary_3', 'primary_4', 'primary_5', 'primary_6', 'middle_1', 'middle_2', 'middle_3', 'high_1', 'high_2', 'high_3', 'a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
const LEVEL_ORDER_JA = ['kana', 'n5', 'n4', 'n3', 'n2', 'n1'];

export function sanitizeUntrustedText(value, maxLen = 200) {
  return String(value ?? '')
    .replace(CONTROL_BIDI_RE, '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function safeJson(raw, fallback) {
  if (raw && typeof raw === 'object') return raw;
  if (typeof raw !== 'string' || !raw) return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}

export function parseWindow({ days, from, to } = {}, now = Date.now()) {
  if (from || to) {
    if (days) throw new Error('window_conflict');
    const fromMs = parseTimeParam(from, false);
    const toMs = parseTimeParam(to, true);
    if (fromMs === null || toMs === null || fromMs > toMs) throw new Error('window_invalid');
    if (toMs > now + DAY_MS) throw new Error('window_future');
    const spanDays = Math.max(1, Math.ceil((toMs - fromMs) / DAY_MS));
    if (spanDays > MAX_WINDOW_DAYS) throw new Error('window_too_large');
    return {
      mode: 'custom',
      days: spanDays,
      fromMs,
      toMs,
      fromIso: new Date(fromMs).toISOString(),
      toIso: new Date(toMs).toISOString(),
    };
  }
  if (days !== undefined && days !== null && days !== '') {
    const n = Number(days);
    if (!Number.isInteger(n) || n < 1 || n > MAX_WINDOW_DAYS) throw new Error('window_invalid');
    const fromMs = now - n * DAY_MS;
    return {
      mode: [7, 30, 90].includes(n) ? `${n}d` : 'custom_days',
      days: n,
      fromMs,
      toMs: now,
      fromIso: new Date(fromMs).toISOString(),
      toIso: new Date(now).toISOString(),
    };
  }
  return {
    mode: 'all',
    days: null,
    fromMs: 0,
    toMs: now,
    fromIso: null,
    toIso: new Date(now).toISOString(),
  };
}

function parseTimeParam(raw, isEnd) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = Date.parse(trimmed + (isEnd ? 'T23:59:59.999Z' : 'T00:00:00.000Z'));
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (/^\d{13}$/.test(trimmed)) {
    const n = Number(trimmed);
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  }
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeSkillFilter(skill) {
  if (skill === undefined || skill === null || skill === '') return null;
  if (DIAGNOSIS_SKILLS.includes(skill) || LEGACY_SKILLS.includes(skill)) return skill;
  throw new Error('skill_invalid');
}

function mapTask26QuestionToSkill(point, questionKind) {
  if (questionKind === 'reading') {
    return point?.kind === 'vocabulary' ? 'vocabulary' : 'reading';
  }
  if (questionKind === 'cloze') return 'grammar';
  if (['meaning', 'spelling'].includes(questionKind)) return 'vocabulary';
  if (point?.kind === 'grammar') return 'grammar';
  return 'vocabulary';
}

function mapTask49ExerciseToSkill(exerciseType) {
  if (exerciseType === 'grammar' || exerciseType === 'sentence_order') return 'grammar';
  if (exerciseType === 'reading') return 'reading';
  if (exerciseType === 'listening') return 'listening';
  if (exerciseType === 'vocab_match' || exerciseType === 'fill_blank') return 'vocabulary';
  return 'vocabulary';
}

function mapTask80KindToSkill(kind) {
  if (kind === 'grammar') return 'grammar';
  if (kind === 'example' || kind === 'concept') return 'reading';
  return 'vocabulary';
}

function matchesSkillFilter(highSkill, fineSkill, filter) {
  if (!filter) return true;
  if (filter === highSkill) return true;
  if (fineSkill && filter === fineSkill) return true;
  return false;
}

export async function listExistingTables(db, names) {
  if (!db || !names.length) return new Set();
  try {
    const placeholders = names.map((_, i) => `?${i + 1}`).join(',');
    const { results } = await db.prepare(
      `SELECT name FROM sqlite_master WHERE type IN ('table','view') AND name IN (${placeholders})`,
    ).bind(...names).all();
    return new Set((results || []).map((r) => r.name));
  } catch {
    return new Set();
  }
}

function createSkillBucket(skill) {
  return {
    skill,
    attempts: 0,
    correct: 0,
    errors: 0,
    reviews: 0,
    sources: new Set(),
    evidence_kinds: new Set(),
    acoustic_scores: [],
    last_at: null,
  };
}

function finalizeSkillBucket(bucket) {
  const hasGraded = bucket.attempts > 0;
  const hasAcoustic = bucket.acoustic_scores.length > 0;
  const accuracy = hasGraded ? round4((bucket.attempts - bucket.errors) / bucket.attempts) : null;
  const acousticAvg = hasAcoustic
    ? round4(bucket.acoustic_scores.reduce((a, b) => a + b, 0) / bucket.acoustic_scores.length)
    : null;
  let status = 'no_data';
  if (hasGraded || hasAcoustic) {
    status = (bucket.attempts + bucket.acoustic_scores.length) >= 5 ? 'sufficient' : 'insufficient_samples';
  }
  return {
    skill: bucket.skill,
    status,
    attempts: bucket.attempts,
    correct: hasGraded ? bucket.attempts - bucket.errors : null,
    errors: hasGraded ? bucket.errors : null,
    accuracy,
    reviews: bucket.reviews,
    acoustic_sample_count: bucket.acoustic_scores.length,
    acoustic_score: acousticAvg,
    sources: [...bucket.sources].sort(),
    evidence_kinds: [...bucket.evidence_kinds].sort(),
    last_at: bucket.last_at,
  };
}

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

function inWindow(isoOrMs, win) {
  if (win.mode === 'all') return true;
  if (isoOrMs === null || isoOrMs === undefined || isoOrMs === '') return false;
  const ms = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
  if (!Number.isFinite(ms)) return false;
  return ms >= win.fromMs && ms <= win.toMs;
}

function dayOf(isoOrMs) {
  if (isoOrMs === null || isoOrMs === undefined || isoOrMs === '') return null;
  if (typeof isoOrMs === 'number') return new Date(isoOrMs).toISOString().slice(0, 10);
  const s = String(isoOrMs);
  return s.length >= 10 ? s.slice(0, 10) : null;
}

function levelIndex(language, levelCode) {
  if (!levelCode) return -1;
  const normalized = String(levelCode).toLowerCase();
  const order = language === 'japanese' ? LEVEL_ORDER_JA : LEVEL_ORDER_EN;
  return order.indexOf(normalized);
}

function computeConfidence(totalGraded, distinctDays, sourceCount, acousticCount, selfRatedCount) {
  const reasons = [];
  if (totalGraded === 0 && acousticCount === 0 && selfRatedCount === 0) {
    return { level: 'none', score: 0, sample_count: 0, distinct_days: 0, active_sources: 0, reasons: ['no_learning_records'] };
  }
  if (totalGraded === 0) {
    reasons.push('no_server_graded_records');
  } else if (totalGraded < 5) {
    reasons.push('few_graded_samples');
  } else if (totalGraded < 15) {
    reasons.push('moderate_graded_samples');
  }
  if (distinctDays < 2) reasons.push('single_day_sample');
  if (sourceCount < 2) reasons.push('single_data_source');
  if (acousticCount === 0) reasons.push('no_acoustic_pronunciation_assessment');

  const sampleFactor = Math.min(1, totalGraded / 20);
  const dayFactor = Math.min(1, distinctDays / 5);
  const sourceFactor = Math.min(1, sourceCount / 3);
  const score = round4(Math.min(1, sampleFactor * 0.55 + dayFactor * 0.25 + sourceFactor * 0.20));
  const level = score >= 0.7 && totalGraded >= 15 ? 'high'
    : score >= 0.35 && totalGraded >= 5 ? 'medium'
    : totalGraded > 0 || acousticCount > 0 || selfRatedCount > 0 ? 'low' : 'none';
  return {
    level,
    score,
    sample_count: totalGraded + acousticCount,
    distinct_days: distinctDays,
    active_sources: sourceCount,
    reasons,
  };
}

/**
 * Unified multi-source learning diagnosis aggregator.
 * Strictly read-only, never writes learning records or mastery, never invokes AI,
 * never treats missing data as zero score, and deduplicates overlapping events.
 */
export async function aggregateUnifiedDiagnosis(db, userId, language, options = {}, now = Date.now()) {
  const win = parseWindow(options, now);
  const skillFilter = normalizeSkillFilter(options.skill);
  const targetLevel = options.target_level ? sanitizeUntrustedText(options.target_level, 32).toLowerCase() : null;

  const tables = await listExistingTables(db, [
    'task26_learning_events',
    'task26_mastery_states',
    'task26_wrong_review_events',
    'task26_wrong_review_states',
    'task49_courses',
    'task49_lessons',
    'task49_user_enrollments',
    'task49_user_lesson_progress',
    'task49_user_exercise_attempts',
    'task11_learning_sync_records',
    'task15_quiz_sessions',
    'task80_learning_history',
    'task80_review',
    'task48_knowledge_documents',
    'task81_progress_events',
    'task81_attempts',
  ]);

  const skillBuckets = new Map(DIAGNOSIS_SKILLS.map((s) => [s, createSkillBucket(s)]));
  const activeDays = new Set();
  const seenEventIds = new Set();
  const topicAgg = new Map();
  const errorPatterns = new Map();
  const mistakes = [];
  const docRefs = new Set();
  const courseRefs = new Set();
  const activeSources = new Set();

  const recordTopic = (id, label, source, skill, correct, at, errorCode = '') => {
    const key = `${source}:${id}`;
    const entry = topicAgg.get(key) || {
      id,
      label: sanitizeUntrustedText(label, 120),
      source,
      skill,
      attempts: 0,
      errors: 0,
      last_at: null,
      error_codes: new Map(),
      practiceable: source === 'task26' && POINTS_BY_ID.get(id)?.language === language,
    };
    entry.attempts += 1;
    if (!correct) {
      entry.errors += 1;
      if (errorCode) entry.error_codes.set(errorCode, (entry.error_codes.get(errorCode) || 0) + 1);
    }
    if (at && (!entry.last_at || at > entry.last_at)) entry.last_at = at;
    topicAgg.set(key, entry);
  };

  const recordErrorPattern = (code, skill, source, label) => {
    const normalized = sanitizeUntrustedText(code || `${skill}_error`, 64);
    const entry = errorPatterns.get(normalized) || {
      code: normalized,
      skill,
      count: 0,
      sources: new Set(),
      sample_topics: new Set(),
    };
    entry.count += 1;
    entry.sources.add(source);
    if (label && entry.sample_topics.size < 3) entry.sample_topics.add(sanitizeUntrustedText(label, 80));
    errorPatterns.set(normalized, entry);
  };

  const sourceSummaries = {};
  let cursor = 0;
  let totalGradedAttempts = 0;
  let totalGradedErrors = 0;
  let totalReviews = 0;
  let firstAt = null;
  let lastAt = null;
  let selfRatedCount = 0;
  let acousticCount = 0;

  const trackTime = (isoOrMs) => {
    if (!isoOrMs) return;
    const iso = typeof isoOrMs === 'number' ? new Date(isoOrMs).toISOString() : String(isoOrMs);
    if (!firstAt || iso < firstAt) firstAt = iso;
    if (!lastAt || iso > lastAt) lastAt = iso;
    const d = dayOf(iso);
    if (d) activeDays.add(d);
  };

  // ── 1. Task26 Adaptive Learning & Mastery ─────────────────────────────
  let t26Summary = {
    available: tables.has('task26_learning_events'),
    evidence_kind: 'server_graded',
    status: 'no_data',
    attempts: 0,
    errors: 0,
    accuracy: null,
    reviews: 0,
    topics_practiced: 0,
    builtin_total: 0,
    mastered_count: 0,
    needs_review_count: 0,
    weak_count: 0,
  };
  const masteredPoints = [];
  const needsReviewPoints = [];
  const task26Weak = [];

  if (tables.has('task26_learning_events')) {
    const cutoff = win.mode === 'all' ? '' : win.fromIso;
    const toLimit = win.mode === 'all' ? '9999-12-31T23:59:59.999Z' : win.toIso;
    const { results: evRows } = await db.prepare(`
      SELECT seq, event_id, knowledge_id, question_id, family, correct, response_ms,
             accepted_at, source, mistake_code
      FROM task26_learning_events
      WHERE user_id = ?1 AND language = ?2 AND kind = 'answer_submitted'
        AND correct IS NOT NULL AND accepted_at >= ?3 AND accepted_at <= ?4
      ORDER BY seq DESC
    `).bind(userId, language, cutoff, toLimit).all();

    const t26Topics = new Set();
    const qMistakes = new Map();
    for (const row of evRows || []) {
      if (row.seq > cursor) cursor = row.seq;
      if (row.event_id) {
        if (seenEventIds.has(`t26:${row.event_id}`)) continue;
        seenEventIds.add(`t26:${row.event_id}`);
      }
      const point = POINTS_BY_ID.get(row.knowledge_id);
      const question = point?.questions?.find((q) => q.id === row.question_id);
      const fineSkill = question?.kind || row.family || null;
      const highSkill = mapTask26QuestionToSkill(point, fineSkill);
      if (!matchesSkillFilter(highSkill, fineSkill, skillFilter)) continue;

      const isCorrect = Number(row.correct) === 1;
      t26Summary.attempts += 1;
      totalGradedAttempts += 1;
      if (!isCorrect) {
        t26Summary.errors += 1;
        totalGradedErrors += 1;
      }
      if (row.source === 'review') {
        t26Summary.reviews += 1;
        totalReviews += 1;
      }
      if (point?.language === language) t26Topics.add(row.knowledge_id);
      trackTime(row.accepted_at);

      const bucket = skillBuckets.get(highSkill);
      bucket.attempts += 1;
      if (isCorrect) bucket.correct += 1; else bucket.errors += 1;
      if (row.source === 'review') bucket.reviews += 1;
      bucket.sources.add('task26');
      bucket.evidence_kinds.add('server_graded');
      if (!bucket.last_at || row.accepted_at > bucket.last_at) bucket.last_at = row.accepted_at;

      const label = point?.label || point?.word || row.knowledge_id;
      recordTopic(row.knowledge_id, label, 'task26', highSkill, isCorrect, row.accepted_at, row.mistake_code);
      if (!isCorrect) {
        recordErrorPattern(row.mistake_code || `${fineSkill || highSkill}_mistake`, highSkill, 'task26', label);
        const mk = `${row.knowledge_id}:${row.question_id}`;
        const existingM = qMistakes.get(mk) || {
          topic_id: row.knowledge_id,
          question_id: row.question_id,
          prompt: sanitizeUntrustedText(question?.prompt || label, 160),
          skill: highSkill,
          source: 'task26',
          errors: 0,
        };
        existingM.errors += 1;
        qMistakes.set(mk, existingM);
      }
    }
    mistakes.push(...qMistakes.values());
    t26Summary.topics_practiced = t26Topics.size;
    t26Summary.builtin_total = [...POINTS_BY_ID.values()].filter((p) => {
      if (p.language !== language) return false;
      if (!skillFilter) return true;
      return p.questions.some((q) => matchesSkillFilter(mapTask26QuestionToSkill(p, q.kind), q.kind, skillFilter));
    }).length;
    if (t26Summary.attempts > 0) {
      t26Summary.status = 'active';
      t26Summary.accuracy = round4((t26Summary.attempts - t26Summary.errors) / t26Summary.attempts);
      activeSources.add('task26');
    }
    // Weak points strictly from Task26 built-in catalog for remediation linking
    for (const entry of topicAgg.values()) {
      if (entry.source === 'task26' && entry.errors > 0 && POINTS_BY_ID.get(entry.id)?.language === language) {
        task26Weak.push({ id: entry.id, label: entry.label, errors: entry.errors, attempts: entry.attempts, skill: entry.skill });
      }
    }
    task26Weak.sort((a, b) => b.errors / b.attempts - a.errors / a.attempts || b.errors - a.errors);
  }

  // Task26 mastery states (snapshot view — never mutated)
  if (tables.has('task26_mastery_states')) {
    const { results: mRows } = await db.prepare(
      'SELECT knowledge_id, score, confidence, next_review_at, state_json, updated_at FROM task26_mastery_states WHERE user_id = ?1 AND language = ?2',
    ).bind(userId, language).all();
    for (const row of mRows || []) {
      const point = POINTS_BY_ID.get(row.knowledge_id);
      if (point?.language !== language) continue;
      let view;
      try {
        view = masteryView(safeJson(row.state_json, null), now);
      } catch {
        continue;
      }
      const item = {
        id: row.knowledge_id,
        label: sanitizeUntrustedText(point.label || point.word || row.knowledge_id, 120),
        skill: point.kind === 'grammar' ? 'grammar' : 'vocabulary',
        score: round4(view.score),
        confidence: round4(view.confidence),
        state: view.state,
        overdue: Boolean(view.overdue),
        source: 'task26_mastery',
      };
      if (view.state === 'mastered') {
        t26Summary.mastered_count += 1;
        masteredPoints.push(item);
      } else if (view.state === 'needs_review') {
        t26Summary.needs_review_count += 1;
        needsReviewPoints.push(item);
      } else if (view.score < 50 && view.attempt_count > 0) {
        t26Summary.weak_count += 1;
      }
    }
    masteredPoints.sort((a, b) => b.score - a.score);
    needsReviewPoints.sort((a, b) => a.score - b.score);
  }
  sourceSummaries.task26 = t26Summary;

  // ── 2. Task49 Systematic Courses (EN/JP) ──────────────────────────────
  let t49Summary = {
    available: tables.has('task49_user_exercise_attempts') && tables.has('task49_courses'),
    evidence_kind: 'server_graded',
    status: 'no_data',
    enrolled_courses: 0,
    completed_lessons: 0,
    attempts: 0,
    errors: 0,
    accuracy: null,
    deduplicated_with_task26: 0,
    highest_level_code: null,
    courses: [],
  };
  if (tables.has('task49_courses') && tables.has('task49_user_enrollments')) {
    const { results: enrollRows } = await db.prepare(`
      SELECT e.course_id, e.completed_lessons_count, e.total_lessons_snapshot,
             e.completion_rate, e.practice_accuracy, e.last_studied_at,
             c.level_code, c.level_label, c.title, c.status AS course_status
      FROM task49_user_enrollments e
      JOIN task49_courses c ON c.id = e.course_id
      WHERE e.user_id = ?1 AND c.language = ?2
    `).bind(userId, language).all();
    let bestLevelIdx = -1;
    for (const row of enrollRows || []) {
      t49Summary.enrolled_courses += 1;
      t49Summary.completed_lessons += Number(row.completed_lessons_count || 0);
      courseRefs.add(row.course_id);
      const idx = levelIndex(language, row.level_code);
      if (row.completed_lessons_count > 0 && idx > bestLevelIdx) {
        bestLevelIdx = idx;
        t49Summary.highest_level_code = row.level_code;
      }
      t49Summary.courses.push({
        course_id: row.course_id,
        title: row.course_status === 'active' ? sanitizeUntrustedText(row.title, 120) : null,
        level_code: row.level_code,
        completed_lessons: Number(row.completed_lessons_count || 0),
        total_lessons: Number(row.total_lessons_snapshot || 0),
        completion_rate: round4(Number(row.completion_rate || 0)),
        status: row.course_status,
      });
    }
  }
  if (tables.has('task49_user_exercise_attempts') && tables.has('task49_courses')) {
    const cutoff = win.mode === 'all' ? '' : win.fromIso;
    const toLimit = win.mode === 'all' ? '9999-12-31T23:59:59.999Z' : win.toIso;
    const { results: attemptRows } = await db.prepare(`
      SELECT a.id, a.attempt_idempotency_key, a.course_id, a.lesson_id, a.knowledge_id,
             a.exercise_type, a.correct, a.task26_event_id, a.created_at
      FROM task49_user_exercise_attempts a
      JOIN task49_courses c ON c.id = a.course_id
      WHERE a.user_id = ?1 AND c.language = ?2
        AND a.created_at >= ?3 AND a.created_at <= ?4
      ORDER BY a.created_at DESC
    `).bind(userId, language, cutoff, toLimit).all();

    for (const row of attemptRows || []) {
      if (row.task26_event_id && seenEventIds.has(`t26:${row.task26_event_id}`)) {
        t49Summary.deduplicated_with_task26 += 1;
        continue;
      }
      const dedupKey = `t49:${row.attempt_idempotency_key || row.id}`;
      if (seenEventIds.has(dedupKey)) continue;
      seenEventIds.add(dedupKey);

      const highSkill = mapTask49ExerciseToSkill(row.exercise_type);
      if (!matchesSkillFilter(highSkill, row.exercise_type, skillFilter)) continue;

      const isCorrect = Number(row.correct) === 1;
      t49Summary.attempts += 1;
      totalGradedAttempts += 1;
      if (!isCorrect) {
        t49Summary.errors += 1;
        totalGradedErrors += 1;
      }
      trackTime(row.created_at);
      courseRefs.add(row.course_id);

      const bucket = skillBuckets.get(highSkill);
      bucket.attempts += 1;
      if (isCorrect) bucket.correct += 1; else bucket.errors += 1;
      bucket.sources.add('task49');
      bucket.evidence_kinds.add('server_graded');
      if (!bucket.last_at || row.created_at > bucket.last_at) bucket.last_at = row.created_at;

      recordTopic(row.knowledge_id || row.lesson_id, row.knowledge_id || row.lesson_id, 'task49', highSkill, isCorrect, row.created_at);
      if (!isCorrect) {
        recordErrorPattern(`course_${row.exercise_type}_error`, highSkill, 'task49', row.knowledge_id || row.lesson_id);
      }
    }
    if (t49Summary.attempts > 0) {
      t49Summary.accuracy = round4((t49Summary.attempts - t49Summary.errors) / t49Summary.attempts);
      t49Summary.status = 'active';
      activeSources.add('task49');
    } else if (t49Summary.enrolled_courses > 0) {
      t49Summary.status = 'enrolled_only';
    }
  }
  sourceSummaries.task49 = t49Summary;

  // ── 3. Vocabulary, Study Plan & Local Quiz History (Task11) ───────────
  let vocabSummary = {
    available: tables.has('task11_learning_sync_records'),
    evidence_kind: 'self_rated',
    status: 'no_data',
    quiz_rounds: 0,
    total_answered: 0,
    correct_count: 0,
    accuracy: null,
    daily_goal: null,
    wrong_book_count: 0,
  };
  let localTargetLevel = targetLevel;
  if (tables.has('task11_learning_sync_records')) {
    const { results: syncRows } = await db.prepare(`
      SELECT data_type, record_id, payload_json, updated_at
      FROM task11_learning_sync_records
      WHERE user_id = ?1 AND deleted = 0
        AND data_type IN ('test_history', 'wrong_book', 'daily_goal', 'language_settings')
    `).bind(userId).all();

    for (const row of syncRows || []) {
      const payload = safeJson(row.payload_json, {});
      const rowLang = String(payload.language || '').toLowerCase();
      if (row.data_type === 'daily_goal' && row.record_id.includes(`|${language}`)) {
        const g = Number(payload.goal);
        if (Number.isInteger(g) && g > 0) vocabSummary.daily_goal = g;
        continue;
      }
      if (row.data_type === 'language_settings' && row.record_id.includes(`|${language}`)) {
        if (!localTargetLevel && typeof payload.targetLevel === 'string') {
          localTargetLevel = sanitizeUntrustedText(payload.targetLevel, 32).toLowerCase();
        }
        continue;
      }
      if (rowLang !== language) continue;
      if (row.data_type === 'wrong_book') {
        if (inWindow(payload.last_time || row.updated_at, win)) {
          vocabSummary.wrong_book_count += 1;
        }
        continue;
      }
      if (row.data_type === 'test_history') {
        const finishedAt = payload.finishedAt || row.updated_at;
        if (!inWindow(finishedAt, win)) continue;
        if (skillFilter && !matchesSkillFilter('vocabulary', 'meaning', skillFilter)) continue;
        const roundId = payload.id || row.record_id;
        if (seenEventIds.has(`t11h:${roundId}`)) continue;
        seenEventIds.add(`t11h:${roundId}`);
        const totalQ = Number(payload.total || payload.count || 0);
        const correctQ = Number(payload.correct ?? payload.right ?? 0);
        if (!Number.isFinite(totalQ) || totalQ <= 0 || !Number.isFinite(correctQ) || correctQ < 0) continue;
        vocabSummary.quiz_rounds += 1;
        vocabSummary.total_answered += totalQ;
        vocabSummary.correct_count += Math.min(totalQ, correctQ);
        selfRatedCount += totalQ;
        trackTime(finishedAt);
        const bucket = skillBuckets.get('vocabulary');
        bucket.sources.add('task11_vocab_quiz');
        bucket.evidence_kinds.add('self_rated');
        if (!bucket.last_at || finishedAt > bucket.last_at) bucket.last_at = finishedAt;
      }
    }
    if (vocabSummary.total_answered > 0) {
      vocabSummary.accuracy = round4(vocabSummary.correct_count / vocabSummary.total_answered);
      vocabSummary.status = 'active';
      activeSources.add('task11_vocab_quiz');
    } else if (vocabSummary.wrong_book_count > 0 || vocabSummary.daily_goal !== null) {
      vocabSummary.status = 'metadata_only';
    }
  }
  sourceSummaries.vocabulary_sync = vocabSummary;

  // ── 4. Task80 Document Flashcards & Review History ────────────────────
  let t80Summary = {
    available: tables.has('task80_learning_history'),
    evidence_kind: 'server_graded',
    status: 'no_data',
    cards_total: 0,
    cards_reviewed: 0,
    review_count: 0,
    correct_count: 0,
    accuracy: null,
    sources_deleted_count: 0,
    due_review_count: 0,
  };
  if (tables.has('task80_learning_history')) {
    const { results: cardRows } = await db.prepare(`
      SELECT card_id, doc_id, kind, review_count, correct_count, score, state,
             source_available, last_reviewed_at, updated_at
      FROM task80_learning_history
      WHERE user_id = ?1 AND language = ?2
    `).bind(userId, language).all();

    for (const row of cardRows || []) {
      const highSkill = mapTask80KindToSkill(row.kind);
      if (!matchesSkillFilter(highSkill, null, skillFilter)) continue;
      if (row.doc_id && Number(row.source_available) === 1) docRefs.add(row.doc_id);
      if (Number(row.source_available) === 0) t80Summary.sources_deleted_count += 1;

      t80Summary.cards_total += 1;
      const rc = Number(row.review_count || 0);
      const cc = Math.min(rc, Number(row.correct_count || 0));
      if (rc > 0 && inWindow(row.last_reviewed_at || row.updated_at, win)) {
        t80Summary.cards_reviewed += 1;
        t80Summary.review_count += rc;
        t80Summary.correct_count += cc;
        totalGradedAttempts += rc;
        totalGradedErrors += (rc - cc);
        totalReviews += rc;
        trackTime(row.last_reviewed_at || row.updated_at);

        const bucket = skillBuckets.get(highSkill);
        bucket.attempts += rc;
        bucket.correct += cc;
        bucket.errors += (rc - cc);
        bucket.reviews += rc;
        bucket.sources.add('task80');
        bucket.evidence_kinds.add('server_graded');
        const ts = row.last_reviewed_at || new Date(row.updated_at).toISOString();
        if (!bucket.last_at || ts > bucket.last_at) bucket.last_at = ts;
      }
    }
    if (t80Summary.review_count > 0) {
      t80Summary.accuracy = round4(t80Summary.correct_count / t80Summary.review_count);
      t80Summary.status = 'active';
      activeSources.add('task80');
    } else if (t80Summary.cards_total > 0) {
      t80Summary.status = 'cards_not_yet_reviewed';
    }
  }
  if (tables.has('task80_review')) {
    const dueRow = await db.prepare(
      'SELECT count(*) AS n FROM task80_review WHERE user_id = ?1 AND language = ?2 AND due_at <= ?3',
    ).bind(userId, language, now).first();
    t80Summary.due_review_count = Number(dueRow?.n || 0);
  }
  sourceSummaries.task80 = t80Summary;

  // ── 5. Task81 Listening, Shadowing & Speaking (Optional / PR #298) ────
  let t81Summary = {
    available: tables.has('task81_progress_events') || tables.has('task81_attempts'),
    evidence_kind: 'mixed',
    status: tables.has('task81_progress_events') || tables.has('task81_attempts') ? 'no_data' : 'module_not_migrated',
    listening_events: 0,
    listening_ms: 0,
    shadowing_events: 0,
    speaking_attempts: 0,
    text_alignment_count: 0,
    acoustic_assessment_count: 0,
    acoustic_avg_score: null,
  };
  if (tables.has('task81_progress_events')) {
    const fromMs = win.mode === 'all' ? 0 : win.fromMs;
    const { results: peRows } = await db.prepare(`
      SELECT id, idempotency_key, training_type, duration_ms, created_at
      FROM task81_progress_events
      WHERE user_id = ?1 AND language = ?2 AND created_at >= ?3 AND created_at <= ?4
    `).bind(userId, language, fromMs, win.toMs).all();
    for (const row of peRows || []) {
      const k = `t81p:${row.idempotency_key || row.id}`;
      if (seenEventIds.has(k)) continue;
      seenEventIds.add(k);
      const isListen = row.training_type === 'listening';
      const targetSkill = isListen ? 'listening' : 'speaking';
      if (!matchesSkillFilter(targetSkill, null, skillFilter)) continue;
      if (isListen) {
        t81Summary.listening_events += 1;
        t81Summary.listening_ms += Number(row.duration_ms || 0);
      } else {
        t81Summary.shadowing_events += 1;
      }
      selfRatedCount += 1;
      trackTime(row.created_at);
      const bucket = skillBuckets.get(targetSkill);
      bucket.sources.add('task81_practice');
      bucket.evidence_kinds.add('self_rated');
    }
  }
  if (tables.has('task81_attempts')) {
    const fromMs = win.mode === 'all' ? 0 : win.fromMs;
    const { results: attRows } = await db.prepare(`
      SELECT id, idempotency_key, stt_status, assessment_status, scores_json, created_at
      FROM task81_attempts
      WHERE user_id = ?1 AND language = ?2 AND deleted_at IS NULL
        AND created_at >= ?3 AND created_at <= ?4
    `).bind(userId, language, fromMs, win.toMs).all();
    const acousticScores = [];
    for (const row of attRows || []) {
      if (skillFilter && !matchesSkillFilter('speaking', null, skillFilter)) continue;
      const k = `t81a:${row.idempotency_key || row.id}`;
      if (seenEventIds.has(k)) continue;
      seenEventIds.add(k);
      t81Summary.speaking_attempts += 1;
      trackTime(row.created_at);
      const bucket = skillBuckets.get('speaking');
      if (row.stt_status === 'completed') {
        t81Summary.text_alignment_count += 1;
        bucket.sources.add('task81_stt');
        bucket.evidence_kinds.add('text_alignment');
      }
      if (row.assessment_status === 'completed' && row.scores_json) {
        const sc = safeJson(row.scores_json, {});
        const score = sc.pronunciation_accuracy;
        const overall = score?.status === 'supported' ? score.value : (sc.overall ?? sc.pronunciation ?? sc.accuracy);
        if (Number.isFinite(overall) && overall >= 0 && overall <= 100) {
          t81Summary.acoustic_assessment_count += 1;
          acousticCount += 1;
          acousticScores.push(overall);
          bucket.acoustic_scores.push(overall);
          bucket.sources.add('task81_acoustic');
          bucket.evidence_kinds.add('acoustic_assessment');
        }
      }
    }
    if (acousticScores.length > 0) {
      t81Summary.acoustic_avg_score = round4(acousticScores.reduce((a, b) => a + b, 0) / acousticScores.length);
    }
  }
  if (t81Summary.listening_events > 0 || t81Summary.shadowing_events > 0 || t81Summary.speaking_attempts > 0) {
    t81Summary.status = 'active';
    activeSources.add('task81');
  }
  sourceSummaries.task81 = t81Summary;

  // ── 6. Wrong Book Reviews & Quiz Sessions (Task26 Wrong Review / Task15) ─
  let wrongReviewSummary = {
    available: tables.has('task26_wrong_review_events'),
    evidence_kind: 'server_graded',
    status: 'no_data',
    attempts: 0,
    errors: 0,
    corrections: 0,
    accuracy: null,
    active_quiz_sessions: 0,
  };
  if (tables.has('task26_wrong_review_events')) {
    const cutoff = win.mode === 'all' ? '' : win.fromIso;
    const toLimit = win.mode === 'all' ? '9999-12-31T23:59:59.999Z' : win.toIso;
    const { results: wrRows } = await db.prepare(`
      SELECT event_id, attempt_id, review_id, kind, correct, corrects, accepted_at
      FROM task26_wrong_review_events
      WHERE user_id = ?1 AND language = ?2 AND accepted_at >= ?3 AND accepted_at <= ?4
      ORDER BY seq DESC
    `).bind(userId, language, cutoff, toLimit).all();

    const correctedIds = new Set(
      (wrRows || []).filter((r) => r.kind === 'correction' && r.corrects).map((r) => r.corrects),
    );
    for (const row of wrRows || []) {
      if (row.kind === 'correction') {
        wrongReviewSummary.corrections += 1;
        continue;
      }
      if (correctedIds.has(row.event_id) || correctedIds.has(row.attempt_id)) continue;
      if (skillFilter && !matchesSkillFilter('vocabulary', null, skillFilter)) continue;
      const k = `wr:${row.attempt_id || row.event_id}`;
      if (seenEventIds.has(k)) continue;
      seenEventIds.add(k);

      const isCorrect = Number(row.correct) === 1;
      wrongReviewSummary.attempts += 1;
      totalGradedAttempts += 1;
      if (!isCorrect) {
        wrongReviewSummary.errors += 1;
        totalGradedErrors += 1;
      }
      totalReviews += 1;
      trackTime(row.accepted_at);
      const bucket = skillBuckets.get('vocabulary');
      bucket.attempts += 1;
      if (isCorrect) bucket.correct += 1; else bucket.errors += 1;
      bucket.reviews += 1;
      bucket.sources.add('task26_wrong_review');
      bucket.evidence_kinds.add('server_graded');
    }
    if (wrongReviewSummary.attempts > 0) {
      wrongReviewSummary.accuracy = round4((wrongReviewSummary.attempts - wrongReviewSummary.errors) / wrongReviewSummary.attempts);
      wrongReviewSummary.status = 'active';
      activeSources.add('task26_wrong_review');
    }
  }
  if (tables.has('task15_quiz_sessions')) {
    const qRow = await db.prepare(
      'SELECT count(*) AS n FROM task15_quiz_sessions WHERE user_id = ?1 AND language = ?2 AND expires_at > ?3',
    ).bind(userId, language, new Date(now).toISOString()).first();
    wrongReviewSummary.active_quiz_sessions = Number(qRow?.n || 0);
  }
  sourceSummaries.wrong_review = wrongReviewSummary;

  // ── Finalize Skills, Errors, Level Gap & Confidence ───────────────────
  const skills = {};
  for (const s of DIAGNOSIS_SKILLS) {
    skills[s] = finalizeSkillBucket(skillBuckets.get(s));
  }

  const weakTopics = [...topicAgg.values()]
    .filter((t) => t.errors > 0)
    .sort((a, b) => b.errors / b.attempts - a.errors / a.attempts || b.errors - a.errors)
    .slice(0, 10)
    .map((t) => ({
      id: t.id,
      label: t.label,
      source: t.source,
      skill: t.skill,
      attempts: t.attempts,
      errors: t.errors,
      error_rate: round4(t.errors / t.attempts),
      practiceable: t.practiceable,
      last_at: t.last_at,
    }));

  const formattedErrorPatterns = [...errorPatterns.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map((p) => ({
      code: p.code,
      skill: p.skill,
      count: p.count,
      sources: [...p.sources].sort(),
      sample_topics: [...p.sample_topics],
    }));

  const currentLevel = t49Summary.highest_level_code || null;
  let levelGap;
  if (!currentLevel && !localTargetLevel) {
    levelGap = { status: 'insufficient_data', current_level: null, target_level: null, gap_steps: null, reason: 'no_level_or_target' };
  } else if (!currentLevel) {
    levelGap = { status: 'current_level_unknown', current_level: null, target_level: localTargetLevel, gap_steps: null, reason: 'no_completed_course_level' };
  } else if (!localTargetLevel) {
    levelGap = { status: 'target_not_set', current_level: currentLevel, target_level: null, gap_steps: null, reason: 'no_target_level_configured' };
  } else {
    const ci = levelIndex(language, currentLevel);
    const ti = levelIndex(language, localTargetLevel);
    if (ci < 0 || ti < 0) {
      levelGap = { status: 'uncomparable_levels', current_level: currentLevel, target_level: localTargetLevel, gap_steps: null, reason: 'unrecognized_level_code' };
    } else {
      levelGap = {
        status: ci >= ti ? 'target_reached' : 'gap_exists',
        current_level: currentLevel,
        target_level: localTargetLevel,
        gap_steps: Math.max(0, ti - ci),
        reason: ci >= ti ? 'at_or_above_target' : 'below_target_level',
      };
    }
  }

  const confidence = computeConfidence(
    totalGradedAttempts,
    activeDays.size,
    activeSources.size,
    acousticCount,
    selfRatedCount,
  );

  const missingDataReasons = [];
  if (totalGradedAttempts === 0) missingDataReasons.push('no_server_graded_attempts_in_window');
  if (!t81Summary.available) missingDataReasons.push('listening_speaking_module_not_enabled');
  else if (t81Summary.acoustic_assessment_count === 0) missingDataReasons.push('no_acoustic_pronunciation_data');
  if (skills.writing.status === 'no_data') missingDataReasons.push('no_writing_assessment_source');
  if (skills.listening.status === 'no_data') missingDataReasons.push('no_listening_data');
  if (skills.reading.status === 'no_data') missingDataReasons.push('no_reading_data');

  const overallAccuracy = totalGradedAttempts > 0
    ? round4((totalGradedAttempts - totalGradedErrors) / totalGradedAttempts)
    : null;

  const canonicalPayload = {
    schema_version: 'task82.snapshot.v2',
    language,
    window: { mode: win.mode, days: win.days, from: win.fromIso, to: win.toIso },
    skill_filter: skillFilter,
    cursor,
    activity: {
      active_days: activeDays.size,
      total_graded_attempts: totalGradedAttempts,
      total_graded_errors: totalGradedErrors,
      overall_accuracy: overallAccuracy,
      total_reviews: totalReviews,
      self_rated_samples: selfRatedCount,
      acoustic_samples: acousticCount,
      daily_goal: vocabSummary.daily_goal,
      first: firstAt,
      last: lastAt,
    },
    skills,
    sources: sourceSummaries,
    error_patterns: formattedErrorPatterns,
    mistakes: mistakes.sort((a, b) => b.errors - a.errors).slice(0, 8),
    mastered_points: masteredPoints.slice(0, 15),
    needs_review_points: needsReviewPoints.slice(0, 15),
    weak_topics: weakTopics,
    weak: task26Weak.slice(0, 5),
    level_gap: levelGap,
    confidence,
    missing_data_reasons: missingDataReasons,
    // Internal reference tracking for deletion/revocation triggers (stripped from AI prompts)
    _source_refs: {
      knowledge_docs: [...docRefs].sort(),
      task49_courses: [...courseRefs].sort(),
    },
  };

  // Stable digest excludes wall-clock `to` when mode='all' so repeat requests hit cache cleanly.
  const digestMaterial = {
    language,
    window_mode: win.mode,
    window_days: win.days,
    window_from: win.mode === 'custom' ? win.fromIso : null,
    window_to: win.mode === 'custom' ? win.toIso : null,
    skill_filter: skillFilter,
    target_level: localTargetLevel,
    cursor,
    total_graded_attempts: totalGradedAttempts,
    total_graded_errors: totalGradedErrors,
    total_reviews: totalReviews,
    self_rated_samples: selfRatedCount,
    acoustic_samples: acousticCount,
    skills: DIAGNOSIS_SKILLS.map((s) => [s, skills[s].attempts, skills[s].errors, skills[s].acoustic_sample_count]),
    weak_topics: weakTopics.map((w) => [w.source, w.id, w.attempts, w.errors]),
    t49_attempts: t49Summary.attempts,
    t80_reviews: t80Summary.review_count,
    wr_attempts: wrongReviewSummary.attempts,
    doc_refs: [...docRefs].sort(),
  };
  const dataDigest = await sha256Hex(JSON.stringify(digestMaterial));

  return { snapshot: canonicalPayload, dataDigest, window: win, skillFilter, targetLevel: localTargetLevel };
}

export function stripInternalRefs(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return snapshot;
  const { _source_refs, ...clean } = snapshot;
  return clean;
}
