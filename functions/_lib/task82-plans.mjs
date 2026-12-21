import { POINTS_BY_ID } from './task26-catalog.mjs';
import { listExistingTables, sanitizeUntrustedText, safeJson } from './task82-data.mjs';

const PLAN_ITEM_TYPES = ['task26_topic', 'task49_lesson', 'vocab_review', 'wrong_book', 'task80_flashcard', 'task81_practice'];

function makePlanKey(language, itemDescriptors) {
  return `${language}:` + itemDescriptors
    .map((x) => `${x.item_type}:${x.source_id}`)
    .sort()
    .join('|')
    .slice(0, 240);
}

/**
 * Generates a free preview of a structured remediation plan from a diagnosis snapshot.
 * Strictly validates that every recommended item currently exists and belongs to the
 * user/language. Never modifies any study plan, mastery state, or Task26 queue.
 */
export async function previewRemediationPlan(db, userId, language, snapshot, { reportId = null, targetLevel = null } = {}) {
  const tables = await listExistingTables(db, [
    'task49_courses',
    'task49_lessons',
    'task49_user_lesson_progress',
    'task26_wrong_review_states',
    'task80_review',
    'task48_knowledge_documents',
    'task81_sessions',
  ]);
  const candidates = [];
  const seen = new Set();

  const pushCandidate = (item) => {
    const key = `${item.item_type}:${item.source_id}`;
    if (seen.has(key) || candidates.length >= 12) return;
    seen.add(key);
    candidates.push(item);
  };

  // 1. Task26 adaptive weak topics (verified against built-in catalog + language)
  for (const w of snapshot.weak || []) {
    const point = POINTS_BY_ID.get(w.id);
    if (point?.language !== language) continue;
    pushCandidate({
      skill: point.kind === 'grammar' ? 'grammar' : 'vocabulary',
      item_type: 'task26_topic',
      source_id: w.id,
      source_doc_id: null,
      source_ref: { knowledge_id: w.id, mode: 'weak' },
      title: sanitizeUntrustedText(point.label || point.word || w.label, 120),
      reason: 'weak_adaptive_topic',
      priority: Math.round(Math.min(100, 60 + ((w.errors || 1) / Math.max(1, w.attempts || 1)) * 35)),
      target_count: 3,
      baseline_metric: { attempts: w.attempts || 0, errors: w.errors || 0 },
    });
  }

  // 2. Task49 active course lessons for weak skills or uncompleted courses
  if (tables.has('task49_courses') && tables.has('task49_lessons')) {
    const weakSkills = new Set((snapshot.weak_topics || []).slice(0, 3).map((w) => w.skill));
    const { results: lessonRows } = await db.prepare(`
      SELECT l.id AS lesson_id, l.course_id, l.title, l.summary, c.level_code,
             COALESCE(p.status, 'not_started') AS progress_status
      FROM task49_lessons l
      JOIN task49_courses c ON c.id = l.course_id
      LEFT JOIN task49_user_lesson_progress p ON p.user_id = ?1 AND p.lesson_id = l.id
      WHERE c.language = ?2 AND c.status = 'active' AND l.status = 'active'
        AND COALESCE(p.status, 'not_started') != 'completed'
      ORDER BY CASE WHEN p.status = 'in_progress' THEN 0 ELSE 1 END, l.lesson_order ASC
      LIMIT 3
    `).bind(userId, language).all();
    for (const row of lessonRows || []) {
      const skill = weakSkills.has('grammar') ? 'grammar' : 'vocabulary';
      pushCandidate({
        skill,
        item_type: 'task49_lesson',
        source_id: row.lesson_id,
        source_doc_id: null,
        source_ref: { course_id: row.course_id, lesson_id: row.lesson_id, level_code: row.level_code },
        title: sanitizeUntrustedText(row.title, 120),
        reason: row.progress_status === 'in_progress' ? 'continue_course_lesson' : 'recommended_course_lesson',
        priority: row.progress_status === 'in_progress' ? 75 : 55,
        target_count: 1,
        baseline_metric: { status: row.progress_status },
      });
    }
  }

  // 3. Wrong book items needing review
  if (tables.has('task26_wrong_review_states')) {
    const { results: wrRows } = await db.prepare(`
      SELECT profile, review_id, state_json
      FROM task26_wrong_review_states
      WHERE user_id = ?1 AND language = ?2
      LIMIT 2
    `).bind(userId, language).all();
    for (const row of wrRows || []) {
      const st = safeJson(row.state_json, {});
      pushCandidate({
        skill: 'vocabulary',
        item_type: 'wrong_book',
        source_id: `${row.profile}:${row.review_id}`.slice(0, 120),
        source_doc_id: null,
        source_ref: { profile: row.profile, review_id: row.review_id },
        title: sanitizeUntrustedText(row.review_id.split(':').slice(3, 4)[0] || row.review_id, 120),
        reason: 'unresolved_wrong_book_item',
        priority: 70,
        target_count: 2,
        baseline_metric: { wrong_count: Number(st.wrong_count || 0) },
      });
    }
  }

  // 4. Task80 active document flashcards (strictly live, non-deleted, indexed sources only)
  if (tables.has('task80_review') && tables.has('task48_knowledge_documents')) {
    const { results: cardRows } = await db.prepare(`
      SELECT r.card_id, r.doc_id, r.due_at
      FROM task80_review r
      JOIN task48_knowledge_documents d ON d.id = r.doc_id
      WHERE r.user_id = ?1 AND r.language = ?2 AND d.user_id = ?1
        AND d.status = 'indexed' AND d.deleted_at IS NULL
      ORDER BY r.due_at ASC
      LIMIT 2
    `).bind(userId, language).all();
    for (const row of cardRows || []) {
      pushCandidate({
        skill: 'vocabulary',
        item_type: 'task80_flashcard',
        source_id: row.card_id,
        source_doc_id: row.doc_id,
        source_ref: { card_id: row.card_id, doc_id: row.doc_id },
        title: sanitizeUntrustedText(row.card_id, 120),
        reason: 'due_document_flashcard',
        priority: 65,
        target_count: 1,
        baseline_metric: { due_at: row.due_at },
      });
    }
  }

  // 5. Task81 listening/shadowing practice (only if Task81 table exists & has user sessions)
  if (tables.has('task81_sessions')) {
    const { results: sRows } = await db.prepare(`
      SELECT id, mode, source_title
      FROM task81_sessions
      WHERE user_id = ?1 AND language = ?2 AND status = 'active' AND source_deleted = 0
      ORDER BY updated_at DESC
      LIMIT 1
    `).bind(userId, language).all();
    for (const row of sRows || []) {
      pushCandidate({
        skill: row.mode === 'listening' ? 'listening' : 'speaking',
        item_type: 'task81_practice',
        source_id: row.id,
        source_doc_id: null,
        source_ref: { session_id: row.id, mode: row.mode },
        title: sanitizeUntrustedText(row.source_title || row.mode, 120),
        reason: 'listening_speaking_practice',
        priority: 50,
        target_count: 1,
        baseline_metric: { mode: row.mode },
      });
    }
  }

  candidates.sort((a, b) => b.priority - a.priority);
  return {
    language,
    report_id: reportId,
    target_level: targetLevel || snapshot.level_gap?.target_level || null,
    plan_key: makePlanKey(language, candidates),
    item_count: candidates.length,
    items: candidates,
    requires_confirmation: true,
    note: candidates.length === 0 ? 'no_eligible_remediation_resources' : 'preview_only_no_changes_applied',
  };
}

export async function adoptRemediationPlan(db, userId, language, {
  operationId, reportId = null, title = '', targetLevel = null, items, snapshot, now = Date.now(),
}) {
  if (!Array.isArray(items) || !items.length || items.length > 12) {
    return { ok: false, status: 400, code: 'invalid_plan_items' };
  }
  // Idempotent replay by operationId
  const existingByOp = await db.prepare(
    'SELECT id FROM task82_plans WHERE user_id=?1 AND operation_id=?2',
  ).bind(userId, operationId).first();
  if (existingByOp) {
    return { ok: true, replayed: true, plan: await getRemediationPlan(db, userId, existingByOp.id, language) };
  }

  // Re-validate every selected item against live preview candidates (prevents client injecting fake/foreign resources).
  const allowedPreview = await previewRemediationPlan(db, userId, language, snapshot, { reportId, targetLevel });
  const allowedMap = new Map(allowedPreview.items.map((x) => [`${x.item_type}:${x.source_id}`, x]));
  const selected = [];
  const dedup = new Set();
  for (const rawItem of items) {
    const type = String(rawItem?.item_type || '');
    const srcId = String(rawItem?.source_id || '');
    if (!PLAN_ITEM_TYPES.includes(type) || !srcId) {
      return { ok: false, status: 400, code: 'invalid_plan_item' };
    }
    const key = `${type}:${srcId}`;
    if (dedup.has(key)) return { ok: false, status: 400, code: 'duplicate_plan_item' };
    dedup.add(key);
    const verified = allowedMap.get(key);
    if (!verified) {
      return { ok: false, status: 400, code: 'plan_item_unavailable_or_unauthorized', item: key };
    }
    const targetCount = Number.isInteger(rawItem?.target_count) && rawItem.target_count >= 1 && rawItem.target_count <= 20
      ? rawItem.target_count
      : verified.target_count;
    selected.push({ ...verified, target_count: targetCount });
  }

  // Prevent duplicate active plan with the same plan_key
  const planKey = makePlanKey(language, selected);
  const existingActive = await db.prepare(
    "SELECT id FROM task82_plans WHERE user_id=?1 AND language=?2 AND plan_key=?3 AND status='active'",
  ).bind(userId, language, planKey).first();
  if (existingActive) {
    return { ok: true, deduplicated: true, plan: await getRemediationPlan(db, userId, existingActive.id, language) };
  }

  // Verify report ownership if linked
  if (reportId !== null) {
    const reportRow = await db.prepare(
      "SELECT id FROM task82_reports WHERE id=?1 AND user_id=?2 AND language=?3 AND status='ready'",
    ).bind(Number(reportId), userId, language).first();
    if (!reportRow) return { ok: false, status: 404, code: 'report_not_found' };
  }

  const planId = `t82p_${crypto.randomUUID().replace(/-/g, '')}`;
  const baseline = {
    captured_at: now,
    overall_accuracy: snapshot.activity?.overall_accuracy ?? null,
    total_graded_attempts: snapshot.activity?.total_graded_attempts ?? 0,
    total_graded_errors: snapshot.activity?.total_graded_errors ?? 0,
    skills: Object.fromEntries(
      Object.entries(snapshot.skills || {}).map(([k, v]) => [k, { attempts: v.attempts, accuracy: v.accuracy }]),
    ),
  };

  const stmts = [
    db.prepare(`
      INSERT INTO task82_plans (
        id, user_id, language, report_id, operation_id, plan_key, title,
        target_level, status, revision, baseline_snapshot_json, created_at, updated_at, confirmed_at
      ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,'active',1,?9,?10,?10,?10)
    `).bind(
      planId, userId, language, reportId ? Number(reportId) : null, operationId, planKey,
      sanitizeUntrustedText(title || `${language} remediation plan`, 120),
      targetLevel || snapshot.level_gap?.target_level || null,
      JSON.stringify(baseline), now,
    ),
  ];

  selected.forEach((item, idx) => {
    const itemId = `t82i_${crypto.randomUUID().replace(/-/g, '')}`;
    stmts.push(
      db.prepare(`
        INSERT INTO task82_plan_items (
          id, plan_id, user_id, language, skill, item_type, source_id, source_doc_id,
          source_ref_json, title, reason, priority, status, target_count, completed_count,
          baseline_metric_json, sort_order, updated_at
        ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,'pending',?13,0,?14,?15,?16)
      `).bind(
        itemId, planId, userId, language, item.skill, item.item_type, item.source_id, item.source_doc_id,
        JSON.stringify(item.source_ref || {}), item.title, item.reason, item.priority,
        item.target_count, JSON.stringify(item.baseline_metric || {}), idx, now,
      ),
    );
  });

  await db.batch(stmts);
  return { ok: true, replayed: false, plan: await getRemediationPlan(db, userId, planId, language) };
}

export async function listRemediationPlans(db, userId, language, { status = null, limit = 20 } = {}) {
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const params = [userId, language];
  let where = 'WHERE user_id=?1 AND language=?2';
  if (status) {
    where += ' AND status=?3';
    params.push(status);
  }
  const { results } = await db.prepare(
    `SELECT * FROM task82_plans ${where} ORDER BY updated_at DESC LIMIT ${safeLimit}`,
  ).bind(...params).all();
  const plans = [];
  for (const row of results || []) {
    const counts = await db.prepare(
      `SELECT count(*) AS total,
              sum(status='completed') AS completed,
              sum(status='source_deleted') AS source_deleted,
              sum(status IN ('pending','in_progress')) AS open_count
       FROM task82_plan_items WHERE plan_id=?1 AND user_id=?2`,
    ).bind(row.id, userId).first();
    plans.push({
      id: row.id,
      language: row.language,
      report_id: row.report_id,
      title: row.title,
      target_level: row.target_level,
      status: row.status,
      revision: row.revision,
      progress: {
        total: Number(counts?.total || 0),
        completed: Number(counts?.completed || 0),
        open: Number(counts?.open_count || 0),
        source_deleted: Number(counts?.source_deleted || 0),
      },
      created_at: row.created_at,
      updated_at: row.updated_at,
      confirmed_at: row.confirmed_at,
      completed_at: row.completed_at,
      cancelled_at: row.cancelled_at,
    });
  }
  return plans;
}

export async function getRemediationPlan(db, userId, planId, language = null) {
  const params = language ? [planId, userId, language] : [planId, userId];
  const row = await db.prepare(
    `SELECT * FROM task82_plans WHERE id=?1 AND user_id=?2${language ? ' AND language=?3' : ''}`,
  ).bind(...params).first();
  if (!row) return null;
  const { results: items } = await db.prepare(
    'SELECT * FROM task82_plan_items WHERE plan_id=?1 AND user_id=?2 ORDER BY sort_order ASC, id ASC',
  ).bind(row.id, userId).all();

  const formattedItems = (items || []).map((i) => ({
    id: i.id,
    skill: i.skill,
    item_type: i.item_type,
    source_id: i.status === 'source_deleted' ? null : i.source_id,
    source_ref: i.status === 'source_deleted' ? null : safeJson(i.source_ref_json, {}),
    title: i.status === 'source_deleted' ? '[source deleted]' : i.title,
    reason: i.reason,
    priority: i.priority,
    status: i.status,
    target_count: i.target_count,
    completed_count: i.completed_count,
    baseline_metric: safeJson(i.baseline_metric_json, {}),
    after_metric: safeJson(i.after_metric_json, {}),
    updated_at: i.updated_at,
    completed_at: i.completed_at,
  }));

  const completedCount = formattedItems.filter((i) => i.status === 'completed').length;
  const openCount = formattedItems.filter((i) => i.status === 'pending' || i.status === 'in_progress').length;
  return {
    id: row.id,
    language: row.language,
    report_id: row.report_id,
    title: row.title,
    target_level: row.target_level,
    status: row.status,
    revision: row.revision,
    baseline_snapshot: safeJson(row.baseline_snapshot_json, {}),
    notes: row.notes,
    progress: {
      total: formattedItems.length,
      completed: completedCount,
      open: openCount,
      source_deleted: formattedItems.filter((i) => i.status === 'source_deleted').length,
    },
    items: formattedItems,
    created_at: row.created_at,
    updated_at: row.updated_at,
    confirmed_at: row.confirmed_at,
    completed_at: row.completed_at,
    cancelled_at: row.cancelled_at,
  };
}

export async function updateRemediationPlan(db, userId, planId, language, {
  expectedRevision, action, title, notes, itemUpdates, now = Date.now(),
}) {
  if (!Number.isInteger(expectedRevision) || expectedRevision < 1) {
    return { ok: false, status: 400, code: 'plan_revision_required' };
  }
  const current = await db.prepare(
    'SELECT * FROM task82_plans WHERE id=?1 AND user_id=?2 AND language=?3',
  ).bind(planId, userId, language).first();
  if (!current) return { ok: false, status: 404, code: 'plan_not_found' };
  if (current.revision !== expectedRevision) {
    return { ok: false, status: 409, code: 'plan_version_conflict', details: { current_revision: current.revision } };
  }

  let nextStatus = current.status;
  let completedAt = current.completed_at;
  let cancelledAt = current.cancelled_at;
  if (action === 'cancel') {
    if (!['preview', 'active'].includes(current.status)) {
      return { ok: false, status: 409, code: 'plan_transition_invalid' };
    }
    nextStatus = 'cancelled';
    cancelledAt = now;
  } else if (action === 'reject') {
    if (!['preview', 'active'].includes(current.status)) {
      return { ok: false, status: 409, code: 'plan_transition_invalid' };
    }
    nextStatus = 'rejected';
    cancelledAt = now;
  } else if (action === 'complete') {
    if (current.status !== 'active') return { ok: false, status: 409, code: 'plan_transition_invalid' };
    nextStatus = 'completed';
    completedAt = now;
  } else if (action === 'update' || action === 'progress') {
    if (!['active', 'preview'].includes(current.status)) {
      return { ok: false, status: 409, code: 'plan_not_editable' };
    }
  } else {
    return { ok: false, status: 400, code: 'invalid_plan_action' };
  }

  const stmts = [];
  if (Array.isArray(itemUpdates) && itemUpdates.length > 0) {
    for (const upd of itemUpdates.slice(0, 20)) {
      if (typeof upd?.id !== 'string' || !upd.id) return { ok: false, status: 400, code: 'invalid_item_update' };
      const itemRow = await db.prepare(
        'SELECT * FROM task82_plan_items WHERE id=?1 AND plan_id=?2 AND user_id=?3',
      ).bind(upd.id, planId, userId).first();
      if (!itemRow) return { ok: false, status: 404, code: 'plan_item_not_found' };
      // Preserve completed/source_deleted items from unintended rollback.
      if (['source_deleted','access_revoked'].includes(itemRow.status)) continue;
      let itemStatus = itemRow.status;
      let itemCompletedCount = itemRow.completed_count;
      let itemCompletedAt = itemRow.completed_at;
      if (Number.isInteger(upd.completed_count) && upd.completed_count >= 0 && upd.completed_count <= 500) {
        itemCompletedCount = Math.max(itemRow.completed_count, upd.completed_count);
      }
      if (upd.status && ['pending', 'in_progress', 'completed', 'skipped'].includes(upd.status)) {
        if (itemRow.status === 'completed' && upd.status !== 'completed') continue;
        itemStatus = upd.status;
      }
      if (itemCompletedCount >= itemRow.target_count && itemStatus !== 'skipped') {
        itemStatus = 'completed';
      }
      if (itemStatus === 'completed' && !itemCompletedAt) itemCompletedAt = now;
      stmts.push(
        db.prepare(`
          UPDATE task82_plan_items
          SET status=?1, completed_count=?2, completed_at=?3, updated_at=?4
          WHERE id=?5 AND plan_id=?6 AND user_id=?7 AND changes()=1 AND status NOT IN ('source_deleted','access_revoked')
        `).bind(itemStatus, itemCompletedCount, itemCompletedAt, now, itemRow.id, planId, userId),
      );
    }
  }

  const nextTitle = title !== undefined ? sanitizeUntrustedText(title, 120) || current.title : current.title;
  const nextNotes = notes !== undefined ? sanitizeUntrustedText(notes, 500) : current.notes;

  const updatePlan = db.prepare(`
    UPDATE task82_plans
    SET status=?1, title=?2, notes=?3, revision=revision+1, updated_at=?4, completed_at=?5, cancelled_at=?6
    WHERE id=?7 AND user_id=?8 AND revision=?9
  `).bind(nextStatus, nextTitle, nextNotes, now, completedAt, cancelledAt, planId, userId, expectedRevision);
  const [cas] = await db.batch([updatePlan, ...stmts]);
  if (!cas?.meta?.changes) {
    return { ok: false, status: 409, code: 'plan_version_conflict' };
  }


  // Auto-mark plan completed if every non-deleted/non-skipped item is completed.
  if (nextStatus === 'active') {
    const remaining = await db.prepare(
      "SELECT count(*) AS n FROM task82_plan_items WHERE plan_id=?1 AND user_id=?2 AND status IN ('pending','in_progress')",
    ).bind(planId, userId).first();
    const done = await db.prepare(
      "SELECT count(*) AS n FROM task82_plan_items WHERE plan_id=?1 AND user_id=?2 AND status='completed'",
    ).bind(planId, userId).first();
    if (Number(remaining?.n || 0) === 0 && Number(done?.n || 0) > 0) {
      await db.prepare("UPDATE task82_plans SET status='completed', completed_at=?1, updated_at=?1 WHERE id=?2 AND user_id=?3 AND status='active' AND revision=?4")
        .bind(now, planId, userId, expectedRevision+1).run();
    }
  }

  return { ok: true, plan: await getRemediationPlan(db, userId, planId, language) };
}

export function comparePlanProgress(plan, currentSnapshot) {
  const baseline = plan.baseline_snapshot || {};
  const baseAcc = baseline.overall_accuracy ?? null;
  const curAcc = currentSnapshot.activity?.overall_accuracy ?? null;
  const skillComparison = {};
  for (const [skill, before] of Object.entries(baseline.skills || {})) {
    const after = currentSnapshot.skills?.[skill];
    const bAcc = before?.accuracy ?? null;
    const aAcc = after?.accuracy ?? null;
    skillComparison[skill] = {
      before_attempts: before?.attempts ?? 0,
      after_attempts: after?.attempts ?? 0,
      before_accuracy: bAcc,
      after_accuracy: aAcc,
      accuracy_delta: bAcc !== null && aAcc !== null ? Math.round((aAcc - bAcc) * 10000) / 10000 : null,
    };
  }
  return {
    plan_id: plan.id,
    language: plan.language,
    status: plan.status,
    progress: plan.progress,
    baseline_captured_at: baseline.captured_at || plan.created_at,
    attempts_delta: (currentSnapshot.activity?.total_graded_attempts ?? 0) - (baseline.total_graded_attempts ?? 0),
    errors_delta: (currentSnapshot.activity?.total_graded_errors ?? 0) - (baseline.total_graded_errors ?? 0),
    before_accuracy: baseAcc,
    after_accuracy: curAcc,
    accuracy_delta: baseAcc !== null && curAcc !== null ? Math.round((curAcc - baseAcc) * 10000) / 10000 : null,
    skills: skillComparison,
  };
}
