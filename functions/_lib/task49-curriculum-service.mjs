import { sha256Hex } from "./cloudflare-foundation.mjs";
import { hasLanguageEntitlement } from "./task15-model.mjs";
import { COURSE_VERSION } from "./task26-catalog.mjs";
import { ALGORITHM_VERSION, masteryView } from "./task26-mastery.mjs";
import { reconcilePoint } from "./task26-service.mjs";
import { wrongRecordPrefix } from "./task26-wrong-review.mjs";
import { recordCurriculumStudyRound } from "./task11-service.mjs";
import { DEFAULT_PROFILE } from "../../js/language/quiz.js";
import { PLAN_ID, activityStreak, countStudyDays, dayKey, planAt, progressFor } from "../../js/language/study-plan.js";
import { base64url } from "./task27-crypto.mjs";
import { stableStringify } from "./task11-model.mjs";
import { firstRow, allRows } from "./d1-statements.mjs";
import {
  CurriculumError,
  STARTER_JAPANESE_PACK,
  TASK49_LEVEL_TAXONOMY,
  gradeCurriculumExercise,
  validateContentPack,
} from "./task49-curriculum-pack.mjs";

function nowIso(now = new Date()) {
  return now.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function safeJsonParse(raw, fallback) {
  if (!raw || typeof raw !== "string") return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function hasTask49Schema(db) {
  if (!db) return false;
  try {
    const row = await firstRow(
      db,
      "SELECT value FROM task49_metadata WHERE key = 'schema_version'",
    );
    return String(row?.value || "") === "1";
  } catch {
    return false;
  }
}

export async function requireTask49Schema(db) {
  if (!(await hasTask49Schema(db))) {
    throw new CurriculumError(
      "系统化课程数据表尚未完成迁移（需要 0066）",
      503,
      "curriculum_schema_not_ready",
      true,
    );
  }
}

function buildMaterializePackStatements(db, validatedPack, actorId, action, fromVersion = "", newEdition = false) {
  const now = nowIso();
  const pack = validatedPack.pack;
  // The version column is NOT NULL. A concurrent import or disable must abort
  // the D1 batch before it can archive a newer edition or replace its contents.
  const version = newEdition ? `(SELECT ?4 WHERE NOT EXISTS (
    SELECT 1 FROM task49_content_packs WHERE id = ?1 OR (pack_key = ?2 AND version_num >= ?4)
  ) AND (NOT EXISTS (SELECT 1 FROM task49_content_packs WHERE pack_key = ?2)
    OR EXISTS (SELECT 1 FROM task49_content_packs WHERE pack_key = ?2 AND status = 'active')))` : "?4";
  const stmts = [
    db.prepare(
      `INSERT INTO task49_content_packs (
        id, pack_key, version, version_num, language, level_code, title, author,
        provider, source_url, license_type, license_notice, commercial_allowed,
        attribution_required, redistribution_notes, content_sha256, status,
        pack_json, published_at, updated_at, created_by
      ) VALUES (?1, ?2, ?3, ${version}, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, 'active', ?17, ?18, ?19, ?20)
      ON CONFLICT(id) DO UPDATE SET
        version = excluded.version,
        version_num = excluded.version_num,
        language = excluded.language,
        level_code = excluded.level_code,
        title = excluded.title,
        author = excluded.author,
        provider = excluded.provider,
        source_url = excluded.source_url,
        license_type = excluded.license_type,
        license_notice = excluded.license_notice,
        commercial_allowed = excluded.commercial_allowed,
        attribution_required = excluded.attribution_required,
        redistribution_notes = excluded.redistribution_notes,
        content_sha256 = excluded.content_sha256,
        status = 'active',
        pack_json = excluded.pack_json,
        updated_at = excluded.updated_at`,
    ).bind(
      validatedPack.id,
      validatedPack.packKey,
      validatedPack.version,
      validatedPack.versionNum,
      validatedPack.language,
      validatedPack.levelCode,
      validatedPack.title,
      validatedPack.author,
      validatedPack.provider,
      validatedPack.sourceUrl,
      validatedPack.licenseType,
      validatedPack.licenseNotice,
      validatedPack.commercialAllowed,
      validatedPack.attributionRequired,
      validatedPack.redistributionNotes,
      validatedPack.contentSha256,
      JSON.stringify(pack),
      validatedPack.publishedAt,
      now,
      actorId,
    ),
    db.prepare(
      `UPDATE task49_content_packs
       SET status = 'archived', updated_at = ?2
       WHERE pack_key = ?1 AND status = 'active' AND id != ?3`,
    ).bind(validatedPack.packKey, now, validatedPack.id),
  ];

  // Disable prior entities belonging to this pack_key before upserting active items;
  // never DELETE so user attempts & progress rows remain intact.
  stmts.push(
    db.prepare("UPDATE task49_courses SET status = 'disabled', updated_at = ?2 WHERE pack_key = ?1").bind(validatedPack.packKey, now),
    db.prepare(
      `UPDATE task49_units SET status = 'disabled'
       WHERE course_id IN (SELECT id FROM task49_courses WHERE pack_key = ?1)`,
    ).bind(validatedPack.packKey),
    db.prepare(
      `UPDATE task49_lessons SET status = 'disabled'
       WHERE course_id IN (SELECT id FROM task49_courses WHERE pack_key = ?1)`,
    ).bind(validatedPack.packKey),
    db.prepare(
      `UPDATE task49_exercises SET status = 'disabled'
       WHERE course_id IN (SELECT id FROM task49_courses WHERE pack_key = ?1)`,
    ).bind(validatedPack.packKey),
  );

  for (const course of pack.courses) {
    const unitCount = course.units.length;
    const lessonCount = course.units.reduce((sum, u) => sum + u.lessons.length, 0);
    const exerciseCount = course.units.reduce(
      (sum, u) => sum + u.lessons.reduce((lSum, l) => lSum + l.exercises.length, 0),
      0,
    );
    stmts.push(
      db.prepare(
        `INSERT INTO task49_courses (
          id, pack_id, pack_key, version, language, category, level_code, level_label,
          title, subtitle, description, target_audience, objectives_json, prerequisites_json,
          estimated_minutes, unit_count, lesson_count, exercise_count, source_summary,
          license_summary, status, sort_order, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, 'active', ?21, ?22)
        ON CONFLICT(id) DO UPDATE SET
          pack_id = excluded.pack_id,
          pack_key = excluded.pack_key,
          version = excluded.version,
          language = excluded.language,
          category = excluded.category,
          level_code = excluded.level_code,
          level_label = excluded.level_label,
          title = excluded.title,
          subtitle = excluded.subtitle,
          description = excluded.description,
          target_audience = excluded.target_audience,
          objectives_json = excluded.objectives_json,
          prerequisites_json = excluded.prerequisites_json,
          estimated_minutes = excluded.estimated_minutes,
          unit_count = excluded.unit_count,
          lesson_count = excluded.lesson_count,
          exercise_count = excluded.exercise_count,
          source_summary = excluded.source_summary,
          license_summary = excluded.license_summary,
          status = 'active',
          sort_order = excluded.sort_order,
          updated_at = excluded.updated_at`,
      ).bind(
        course.id,
        validatedPack.id,
        validatedPack.packKey,
        validatedPack.version,
        course.language || validatedPack.language,
        course.category || "foundations",
        course.level_code || validatedPack.levelCode,
        course.level_label || course.level_code || validatedPack.levelCode,
        course.title,
        course.subtitle || "",
        course.description,
        course.target_audience,
        JSON.stringify(course.objectives || []),
        JSON.stringify(course.prerequisites || []),
        Number(course.estimated_minutes || 120),
        unitCount,
        lessonCount,
        exerciseCount,
        `${validatedPack.provider} · ${validatedPack.author}`,
        validatedPack.licenseType,
        Number(course.sort_order || 0),
        now,
      ),
    );

    for (const unit of course.units) {
      stmts.push(
        db.prepare(
          `INSERT INTO task49_units (
            id, course_id, unit_order, title, summary, objectives_json, estimated_minutes, status
          ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'active')
          ON CONFLICT(id) DO UPDATE SET
            course_id = excluded.course_id,
            unit_order = excluded.unit_order,
            title = excluded.title,
            summary = excluded.summary,
            objectives_json = excluded.objectives_json,
            estimated_minutes = excluded.estimated_minutes,
            status = 'active'`,
        ).bind(
          unit.id,
          course.id,
          Number(unit.unit_order || 1),
          unit.title,
          unit.summary,
          JSON.stringify(unit.objectives || []),
          Number(unit.estimated_minutes || 30),
        ),
      );

      for (const lesson of unit.lessons) {
        stmts.push(
          db.prepare(
            `INSERT INTO task49_lessons (
              id, course_id, unit_id, lesson_order, title, summary, objectives_json,
              prerequisite_lesson_id, knowledge_ids_json, content_blocks_json,
              review_tasks_json, min_pass_accuracy, estimated_minutes, pack_version, status
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, 'active')
            ON CONFLICT(id) DO UPDATE SET
              course_id = excluded.course_id,
              unit_id = excluded.unit_id,
              lesson_order = excluded.lesson_order,
              title = excluded.title,
              summary = excluded.summary,
              objectives_json = excluded.objectives_json,
              prerequisite_lesson_id = excluded.prerequisite_lesson_id,
              knowledge_ids_json = excluded.knowledge_ids_json,
              content_blocks_json = excluded.content_blocks_json,
              review_tasks_json = excluded.review_tasks_json,
              min_pass_accuracy = excluded.min_pass_accuracy,
              estimated_minutes = excluded.estimated_minutes,
              pack_version = excluded.pack_version,
              status = 'active'`,
          ).bind(
            lesson.id,
            course.id,
            unit.id,
            Number(lesson.lesson_order || 1),
            lesson.title,
            lesson.summary,
            JSON.stringify(lesson.objectives || []),
            String(lesson.prerequisite_lesson_id || ""),
            JSON.stringify(lesson.knowledge_ids || []),
            JSON.stringify(lesson.content_blocks || []),
            JSON.stringify(lesson.review_tasks || []),
            Number(lesson.min_pass_accuracy ?? 0.6),
            Number(lesson.estimated_minutes || 15),
            validatedPack.version,
          ),
        );

        for (const ex of lesson.exercises) {
          stmts.push(
            db.prepare(
              `INSERT INTO task49_exercises (
                id, course_id, unit_id, lesson_id, exercise_order, exercise_type,
                difficulty, knowledge_id, knowledge_label, prompt, instruction,
                question_payload_json, answer_spec_json, explanation, points, pack_version, status
              ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, 'active')
              ON CONFLICT(id) DO UPDATE SET
                course_id = excluded.course_id,
                unit_id = excluded.unit_id,
                lesson_id = excluded.lesson_id,
                exercise_order = excluded.exercise_order,
                exercise_type = excluded.exercise_type,
                difficulty = excluded.difficulty,
                knowledge_id = excluded.knowledge_id,
                knowledge_label = excluded.knowledge_label,
                prompt = excluded.prompt,
                instruction = excluded.instruction,
                question_payload_json = excluded.question_payload_json,
                answer_spec_json = excluded.answer_spec_json,
                explanation = excluded.explanation,
                points = excluded.points,
                pack_version = excluded.pack_version,
                status = 'active'`,
            ).bind(
              ex.id,
              course.id,
              unit.id,
              lesson.id,
              Number(ex.exercise_order || 1),
              ex.exercise_type,
              Number(ex.difficulty || 1),
              ex.knowledge_id,
              ex.knowledge_label,
              ex.prompt,
              ex.instruction,
              JSON.stringify(ex.payload || {}),
              JSON.stringify(ex.answer_spec || {}),
              ex.explanation,
              Number(ex.points || 10),
              validatedPack.version,
            ),
          );
        }
      }
    }
  }

  stmts.push(
    db.prepare(
      `INSERT INTO task49_pack_audit_logs (
        id, pack_id, pack_key, action, actor_id, from_version, to_version, details_json, created_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
    ).bind(
      `t49aud_${crypto.randomUUID().replace(/-/g, "")}`,
      validatedPack.id,
      validatedPack.packKey,
      action,
      actorId,
      fromVersion,
      validatedPack.version,
      JSON.stringify({ sha256: validatedPack.contentSha256, version_num: validatedPack.versionNum }),
      now,
    ),
  );

  return stmts;
}

async function runStatementsInBatches(db, stmts, batchSize = 24) {
  for (let i = 0; i < stmts.length; i += batchSize) {
    await db.batch(stmts.slice(i, i + batchSize));
  }
}

export async function ensureBuiltinCurriculumSeeded(db) {
  await requireTask49Schema(db);
  const maxRow = await firstRow(
    db,
    "SELECT MAX(version_num) AS max_ver FROM task49_content_packs WHERE pack_key = ?1",
    [STARTER_JAPANESE_PACK.pack_key],
  );
  const maxVer = Number(maxRow?.max_ver || 0);
  const activeRow = await firstRow(
    db,
    "SELECT id, version, version_num FROM task49_content_packs WHERE pack_key = ?1 AND status = 'active' ORDER BY version_num DESC LIMIT 1",
    [STARTER_JAPANESE_PACK.pack_key],
  );
  if (maxVer > 0 && !activeRow) return; // Respect admin disable of pack
  if (maxVer >= STARTER_JAPANESE_PACK.version_num) {
    if (Number(activeRow?.version_num || 0) !== STARTER_JAPANESE_PACK.version_num) return;
    const expectedExercises = STARTER_JAPANESE_PACK.courses.reduce(
      (sum, c) => sum + c.units.reduce((uSum, u) => uSum + u.lessons.reduce((lSum, l) => lSum + l.exercises.length, 0), 0),
      0,
    );
    const activeExRow = await firstRow(
      db,
      "SELECT COUNT(*) AS n FROM task49_exercises WHERE pack_version = ?1 AND status = 'active'",
      [STARTER_JAPANESE_PACK.version],
    );
    if (Number(activeExRow?.n || 0) >= expectedExercises) return;
  }
  const validated = await validateContentPack(STARTER_JAPANESE_PACK);
  const action = activeRow ? "update" : "import";
  const stmts = buildMaterializePackStatements(db, validated, "system", action, activeRow?.version || "");
  await runStatementsInBatches(db, stmts);
}

function serializePackMeta(row) {
  if (!row) return null;
  return {
    id: row.id,
    pack_key: row.pack_key,
    version: row.version,
    version_num: Number(row.version_num || 1),
    language: row.language,
    level_code: row.level_code,
    title: row.title,
    author: row.author,
    provider: row.provider,
    source_url: row.source_url,
    license_type: row.license_type,
    license_notice: row.license_notice,
    commercial_allowed: row.commercial_allowed === 1,
    attribution_required: row.attribution_required === 1,
    redistribution_notes: row.redistribution_notes,
    content_sha256: row.content_sha256,
    status: row.status,
    published_at: row.published_at,
    updated_at: row.updated_at,
  };
}

// The caller resolves the current Task13 account on every request. Never trust a
// client-supplied level, plan, earlier attempt receipt or review ticket as a grant.
const freeLevels = new Set(["starter", "jlpt_n5", "jlpt_n4", "cefr_a1", "cefr_a2"]);
export function curriculumAccess(actor, course) {
  const level = TASK49_LEVEL_TAXONOMY.find(entry => entry.code === course.level_code && entry.language === course.language);
  if (!level) return "locked";
  if (freeLevels.has(level.code)) return "free";
  const revoked = actor?.revoked_entitlements || [];
  if (revoked.includes("language_" + level.language + "_access")) return "locked";
  return hasLanguageEntitlement(actor, level.language) ? "member" : "locked";
}

function requireCourseAccess(actor, course) {
  if (!course || course.status !== "active") throw new CurriculumError("课程已停用", 404, "curriculum_course_not_found");
  if (curriculumAccess(actor, course) === "locked") {
    throw new CurriculumError("需要当前语言的会员权益，原有进度已保留", 403, "curriculum_language_required");
  }
}

async function checkLessonCourse(db, actor, lesson) {
  const course = await firstRow(db, "SELECT language, level_code, status FROM task49_courses WHERE id = ?1", [lesson.course_id]);
  requireCourseAccess(actor, course);
}

export async function listCurriculumCourses(db, actor, { language = "", level = "", category = "" } = {}) {
  await ensureBuiltinCurriculumSeeded(db);
  const clauses = ["c.status = 'active'", "p.status = 'active'"];
  const params = [];
  if (language && ["japanese", "english"].includes(language)) {
    params.push(language);
    clauses.push(`c.language = ?${params.length}`);
  }
  if (level) {
    params.push(level);
    clauses.push(`c.level_code = ?${params.length}`);
  }
  if (category) {
    params.push(category);
    clauses.push(`c.category = ?${params.length}`);
  }

  const courses = await allRows(
    db,
    `SELECT c.*, p.author, p.provider, p.source_url, p.license_type, p.license_notice,
            p.commercial_allowed, p.attribution_required, p.redistribution_notes, p.published_at
     FROM task49_courses c
     JOIN task49_content_packs p ON p.id = c.pack_id
     WHERE ${clauses.join(" AND ")}
     ORDER BY c.sort_order ASC, c.title ASC`,
    params,
  );

  const enrollments = actor?.id
    ? await allRows(db, "SELECT * FROM task49_user_enrollments WHERE user_id = ?1", [actor.id])
    : [];
  const enrollmentByCourse = new Map(enrollments.map((e) => [e.course_id, e]));

  return {
    level_taxonomy: TASK49_LEVEL_TAXONOMY,
    courses: courses.map((c) => {
      const enr = enrollmentByCourse.get(c.id);
      return {
        id: c.id,
        access: curriculumAccess(actor, c),
        pack_id: c.pack_id,
        pack_key: c.pack_key,
        version: c.version,
        language: c.language,
        category: c.category,
        level_code: c.level_code,
        level_label: c.level_label,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        target_audience: c.target_audience,
        objectives: safeJsonParse(c.objectives_json, []),
        prerequisites: safeJsonParse(c.prerequisites_json, []),
        estimated_minutes: Number(c.estimated_minutes || 0),
        unit_count: Number(c.unit_count || 0),
        lesson_count: Number(c.lesson_count || 0),
        exercise_count: Number(c.exercise_count || 0),
        licensing: {
          author: c.author,
          provider: c.provider,
          source_url: c.source_url,
          license_type: c.license_type,
          license_notice: c.license_notice,
          commercial_allowed: c.commercial_allowed === 1,
          attribution_required: c.attribution_required === 1,
          redistribution_notes: c.redistribution_notes,
          published_at: c.published_at,
        },
        progress: enr
          ? {
              enrolled: true,
              last_lesson_id: enr.last_lesson_id || "",
              last_unit_id: enr.last_unit_id || "",
              completed_lessons: Number(enr.completed_lessons_count || 0),
              total_lessons: Number(c.lesson_count || enr.total_lessons_snapshot || 0),
              completion_rate: Number(c.lesson_count ? Math.min(1, Number(enr.completed_lessons_count || 0) / Number(c.lesson_count)) : enr.completion_rate || 0),
              practice_accuracy: Number(enr.practice_accuracy || 0),
              last_studied_at: enr.last_studied_at,
            }
          : {
              enrolled: false,
              last_lesson_id: "",
              last_unit_id: "",
              completed_lessons: 0,
              total_lessons: Number(c.lesson_count || 0),
              completion_rate: 0,
              practice_accuracy: 0,
              last_studied_at: null,
            },
      };
    }),
  };
}

export async function getCurriculumCourseDetail(db, actor, courseIdRaw) {
  await ensureBuiltinCurriculumSeeded(db);
  const courseId = String(courseIdRaw || "").trim();
  const course = await firstRow(
    db,
    `SELECT c.*, p.author, p.provider, p.source_url, p.license_type, p.license_notice,
            p.commercial_allowed, p.attribution_required, p.redistribution_notes, p.published_at, p.content_sha256
     FROM task49_courses c
     JOIN task49_content_packs p ON p.id = c.pack_id
     WHERE c.id = ?1 AND c.status = 'active' AND p.status = 'active'`,
    [courseId],
  );
  if (!course) {
    throw new CurriculumError("课程不存在或已下线", 404, "curriculum_course_not_found");
  }

  requireCourseAccess(actor, course);
  const units = await allRows(
    db,
    "SELECT * FROM task49_units WHERE course_id = ?1 AND status = 'active' ORDER BY unit_order ASC",
    [courseId],
  );
  const lessons = await allRows(
    db,
    `SELECT l.*, (SELECT COUNT(*) FROM task49_exercises e WHERE e.lesson_id = l.id AND e.status = 'active') AS exercise_total
     FROM task49_lessons l
     JOIN task49_units u ON u.id = l.unit_id
     WHERE l.course_id = ?1 AND l.status = 'active'
     ORDER BY u.unit_order ASC, l.lesson_order ASC`,
    [courseId],
  );
  const progressRows = actor?.id
    ? await allRows(db, "SELECT * FROM task49_user_lesson_progress WHERE user_id = ?1 AND course_id = ?2", [actor.id, courseId])
    : [];
  const enrollment = actor?.id
    ? await firstRow(db, "SELECT * FROM task49_user_enrollments WHERE user_id = ?1 AND course_id = ?2", [actor.id, courseId])
    : null;
  const progressMap = new Map(progressRows.map((p) => [p.lesson_id, p]));

  const knowledgeIds = new Set();
  for (const l of lessons) {
    for (const kid of safeJsonParse(l.knowledge_ids_json, [])) knowledgeIds.add(kid);
  }
  const masteryRows = actor?.id && knowledgeIds.size
    ? await allRows(
        db,
        `SELECT knowledge_id, state_json FROM task26_mastery_states
         WHERE user_id = ?1 AND language = ?2 AND knowledge_id IN (SELECT value FROM json_each(?3))`,
        [actor.id, course.language, JSON.stringify([...knowledgeIds])],
      )
    : [];
  const masteryMap = new Map();
  for (const r of masteryRows) {
    try {
      masteryMap.set(r.knowledge_id, masteryView(JSON.parse(r.state_json)));
    } catch {
      // Skip malformed legacy states safely
    }
  }

  const lessonsByUnit = new Map();
  let firstIncompleteId = "";
  const orderedLessons = [];
  for (const l of lessons) {
    const prog = progressMap.get(l.id);
    const prereqId = String(l.prerequisite_lesson_id || "");
    const prereqDone = !prereqId || progressMap.get(prereqId)?.status === "completed";
    const status = prog?.status || "not_started";
    if (!firstIncompleteId && status !== "completed") firstIncompleteId = l.id;
    const item = {
      id: l.id,
      unit_id: l.unit_id,
      lesson_order: Number(l.lesson_order),
      title: l.title,
      summary: l.summary,
      objectives: safeJsonParse(l.objectives_json, []),
      prerequisite_lesson_id: prereqId,
      prerequisite_met: prereqDone,
      knowledge_ids: safeJsonParse(l.knowledge_ids_json, []),
      estimated_minutes: Number(l.estimated_minutes || 15),
      exercise_total: Number(l.exercise_total || 0),
      min_pass_accuracy: Number(l.min_pass_accuracy ?? 0.6),
      status,
      attempted_exercises: Number(prog?.attempted_exercises || 0),
      correct_exercises: Number(prog?.correct_exercises || 0),
      best_accuracy: Number(prog?.best_accuracy || 0),
      last_accuracy: Number(prog?.last_accuracy || 0),
      completed_at: prog?.completed_at || null,
    };
    orderedLessons.push(item);
    if (!lessonsByUnit.has(l.unit_id)) lessonsByUnit.set(l.unit_id, []);
    lessonsByUnit.get(l.unit_id).push(item);
  }

  const completedCount = orderedLessons.filter((l) => l.status === "completed").length;
  const totalLessons = orderedLessons.length;
  const continueLessonId = (enrollment?.last_lesson_id && orderedLessons.some((l) => l.id === enrollment.last_lesson_id))
    ? enrollment.last_lesson_id
    : (firstIncompleteId || orderedLessons[0]?.id || "");
  const masteryList = [...masteryMap.values()];
  const avgMastery = masteryList.length
    ? Math.round((masteryList.reduce((s, m) => s + Number(m.score || 0), 0) / masteryList.length) * 10) / 10
    : 0;

  return {
    course: {
      access: curriculumAccess(actor, course),
      id: course.id,
      pack_id: course.pack_id,
      pack_key: course.pack_key,
      version: course.version,
      language: course.language,
      category: course.category,
      level_code: course.level_code,
      level_label: course.level_label,
      title: course.title,
      subtitle: course.subtitle,
      description: course.description,
      target_audience: course.target_audience,
      objectives: safeJsonParse(course.objectives_json, []),
      prerequisites: safeJsonParse(course.prerequisites_json, []),
      estimated_minutes: Number(course.estimated_minutes || 0),
      unit_count: units.length,
      lesson_count: totalLessons,
      exercise_count: Number(course.exercise_count || 0),
      licensing: {
        author: course.author,
        provider: course.provider,
        source_url: course.source_url,
        license_type: course.license_type,
        license_notice: course.license_notice,
        commercial_allowed: course.commercial_allowed === 1,
        attribution_required: course.attribution_required === 1,
        redistribution_notes: course.redistribution_notes,
        published_at: course.published_at,
        content_sha256: course.content_sha256,
      },
    },
    progress: {
      enrolled: Boolean(enrollment),
      continue_lesson_id: continueLessonId,
      recommended_next_lesson_id: firstIncompleteId || orderedLessons[0]?.id || "",
      completed_lessons: completedCount,
      total_lessons: totalLessons,
      completion_rate: totalLessons ? Math.round((completedCount / totalLessons) * 1000) / 1000 : 0,
      practice_accuracy: Number(enrollment?.practice_accuracy || 0),
      last_studied_at: enrollment?.last_studied_at || null,
    },
    mastery_summary: {
      knowledge_points_total: knowledgeIds.size,
      studied_points: masteryList.length,
      average_mastery: avgMastery,
      mastered_points: masteryList.filter((m) => m.state === "mastered").length,
      due_review_points: masteryList.filter((m) => m.overdue).length,
    },
    units: units.map((u) => ({
      id: u.id,
      unit_order: Number(u.unit_order),
      title: u.title,
      summary: u.summary,
      objectives: safeJsonParse(u.objectives_json, []),
      estimated_minutes: Number(u.estimated_minutes || 30),
      lessons: (lessonsByUnit.get(u.id) || []).sort((a, b) => a.lesson_order - b.lesson_order),
    })),
  };
}

export async function getCurriculumLesson(db, actor, lessonIdRaw) {
  await ensureBuiltinCurriculumSeeded(db);
  const lessonId = String(lessonIdRaw || "").trim();
  const lesson = await firstRow(
    db,
    `SELECT l.*, c.language, c.title AS course_title, c.level_code, c.level_label, c.pack_id, c.version AS course_version,
            u.title AS unit_title, u.unit_order
     FROM task49_lessons l
     JOIN task49_courses c ON c.id = l.course_id
     JOIN task49_units u ON u.id = l.unit_id
     WHERE l.id = ?1 AND l.status = 'active' AND c.status = 'active'`,
    [lessonId],
  );
  if (!lesson) {
    throw new CurriculumError("章节不存在或已停用", 404, "curriculum_lesson_not_found");
  }
  await checkLessonCourse(db, actor, lesson);

  const exercises = await allRows(
    db,
    "SELECT * FROM task49_exercises WHERE lesson_id = ?1 AND status = 'active' ORDER BY exercise_order ASC",
    [lessonId],
  );
  const lessonProg = actor?.id
    ? await firstRow(db, "SELECT * FROM task49_user_lesson_progress WHERE user_id = ?1 AND lesson_id = ?2", [actor.id, lessonId])
    : null;
  const prereqProg = actor?.id && lesson.prerequisite_lesson_id
    ? await firstRow(db, "SELECT status FROM task49_user_lesson_progress WHERE user_id = ?1 AND lesson_id = ?2", [actor.id, lesson.prerequisite_lesson_id])
    : null;
  const attempts = actor?.id
    ? await allRows(
        db,
        `SELECT exercise_id, submitted_answer_json, correct, score_awarded, created_at
         FROM task49_user_exercise_attempts
         WHERE user_id = ?1 AND lesson_id = ?2
         ORDER BY created_at DESC`,
        [actor.id, lessonId],
      )
    : [];
  const latestAttemptByEx = new Map();
  for (const a of attempts) {
    if (!latestAttemptByEx.has(a.exercise_id)) {
      latestAttemptByEx.set(a.exercise_id, {
        correct: a.correct === 1,
        score_awarded: Number(a.score_awarded || 0),
        submitted_answer: safeJsonParse(a.submitted_answer_json, null),
        created_at: a.created_at,
      });
    }
  }

  const knowledgeIds = safeJsonParse(lesson.knowledge_ids_json, []);
  const masteryRows = actor?.id && knowledgeIds.length
    ? await allRows(
        db,
        `SELECT knowledge_id, state_json FROM task26_mastery_states
         WHERE user_id = ?1 AND language = ?2 AND knowledge_id IN (SELECT value FROM json_each(?3))`,
        [actor.id, lesson.language, JSON.stringify(knowledgeIds)],
      )
    : [];
  const masteryPoints = masteryRows.map((r) => ({
    knowledge_id: r.knowledge_id,
    ...masteryView(JSON.parse(r.state_json)),
  }));

  const siblingLessons = await allRows(
    db,
    `SELECT l.id, l.title, l.lesson_order
     FROM task49_lessons l
     JOIN task49_units u ON u.id = l.unit_id
     WHERE l.course_id = ?1 AND l.status = 'active'
     ORDER BY u.unit_order ASC, l.lesson_order ASC`,
    [lesson.course_id],
  );
  const curIdx = siblingLessons.findIndex((s) => s.id === lesson.id);
  const prevLesson = curIdx > 0 ? siblingLessons[curIdx - 1] : null;
  const nextLesson = curIdx >= 0 && curIdx + 1 < siblingLessons.length ? siblingLessons[curIdx + 1] : null;

  return {
    lesson: {
      access: curriculumAccess(actor, lesson),
      id: lesson.id,
      course_id: lesson.course_id,
      course_title: lesson.course_title,
      level_label: lesson.level_label,
      language: lesson.language,
      unit_id: lesson.unit_id,
      unit_title: lesson.unit_title,
      lesson_order: Number(lesson.lesson_order),
      title: lesson.title,
      summary: lesson.summary,
      objectives: safeJsonParse(lesson.objectives_json, []),
      prerequisite_lesson_id: lesson.prerequisite_lesson_id || "",
      prerequisite_met: !lesson.prerequisite_lesson_id || prereqProg?.status === "completed",
      knowledge_ids: knowledgeIds,
      content_blocks: safeJsonParse(lesson.content_blocks_json, []),
      review_tasks: safeJsonParse(lesson.review_tasks_json, []),
      min_pass_accuracy: Number(lesson.min_pass_accuracy ?? 0.6),
      estimated_minutes: Number(lesson.estimated_minutes || 15),
      pack_version: lesson.pack_version,
      prev_lesson: prevLesson ? { id: prevLesson.id, title: prevLesson.title } : null,
      next_lesson: nextLesson ? { id: nextLesson.id, title: nextLesson.title } : null,
    },
    progress: lessonProg
      ? {
          status: lessonProg.status,
          study_read_at: lessonProg.study_read_at,
          total_exercises: exercises.length,
          attempted_exercises: Number(lessonProg.attempted_exercises || 0),
          correct_exercises: Number(lessonProg.correct_exercises || 0),
          best_accuracy: Number(lessonProg.best_accuracy || 0),
          last_accuracy: Number(lessonProg.last_accuracy || 0),
          completed_at: lessonProg.completed_at,
        }
      : {
          status: "not_started",
          study_read_at: null,
          total_exercises: exercises.length,
          attempted_exercises: 0,
          correct_exercises: 0,
          best_accuracy: 0,
          last_accuracy: 0,
          completed_at: null,
        },
    mastery: masteryPoints,
    // Strip answer_spec_json strictly so answers are never leaked to the client!
    exercises: exercises.map((ex) => ({
      id: ex.id,
      exercise_order: Number(ex.exercise_order),
      exercise_type: ex.exercise_type,
      difficulty: Number(ex.difficulty || 1),
      knowledge_id: ex.knowledge_id,
      knowledge_label: ex.knowledge_label,
      prompt: ex.prompt,
      instruction: ex.instruction,
      payload: safeJsonParse(ex.question_payload_json, {}),
      points: Number(ex.points || 10),
      last_attempt: latestAttemptByEx.get(ex.id) || null,
    })),
  };
}

export async function markLessonStudied(db, actor, lessonIdRaw) {
  await ensureBuiltinCurriculumSeeded(db);
  const lessonId = String(lessonIdRaw || "").trim();
  const lesson = await firstRow(
    db,
    `SELECT l.id, l.course_id, l.unit_id, l.pack_version,
            (SELECT COUNT(*) FROM task49_exercises e WHERE e.lesson_id = l.id AND e.status = 'active') AS ex_count,
            (SELECT COUNT(*) FROM task49_lessons l2 WHERE l2.course_id = l.course_id AND l2.status = 'active') AS lesson_count
     FROM task49_lessons l
     WHERE l.id = ?1 AND l.status = 'active'`,
    [lessonId],
  );
  if (!lesson) {
    throw new CurriculumError("章节不存在或已停用", 404, "curriculum_lesson_not_found");
  }
  await checkLessonCourse(db, actor, lesson);
  const now = nowIso();
  await db.batch([
    db.prepare(
      `INSERT INTO task49_user_enrollments (
        user_id, course_id, last_lesson_id, last_unit_id, completed_lessons_count,
        total_lessons_snapshot, completion_rate, practice_accuracy, started_at, last_studied_at, updated_at
      ) VALUES (?1, ?2, ?3, ?4, 0, ?5, 0, 0, ?6, ?6, ?6)
      ON CONFLICT(user_id, course_id) DO UPDATE SET
        last_lesson_id = excluded.last_lesson_id,
        last_unit_id = excluded.last_unit_id,
        total_lessons_snapshot = excluded.total_lessons_snapshot,
        last_studied_at = excluded.last_studied_at,
        updated_at = excluded.updated_at`,
    ).bind(actor.id, lesson.course_id, lesson.id, lesson.unit_id, Number(lesson.lesson_count || 1), now),
    db.prepare(
      `INSERT INTO task49_user_lesson_progress (
        user_id, course_id, lesson_id, status, study_read_at, total_exercises,
        attempted_exercises, correct_exercises, best_accuracy, last_accuracy,
        pack_version_studied, updated_at
      ) VALUES (?1, ?2, ?3, 'in_progress', ?4, ?5, 0, 0, 0, 0, ?6, ?4)
      ON CONFLICT(user_id, lesson_id) DO UPDATE SET
        study_read_at = COALESCE(task49_user_lesson_progress.study_read_at, excluded.study_read_at),
        status = CASE WHEN task49_user_lesson_progress.status = 'not_started' THEN 'in_progress' ELSE task49_user_lesson_progress.status END,
        total_exercises = excluded.total_exercises,
        pack_version_studied = excluded.pack_version_studied,
        updated_at = excluded.updated_at`,
    ).bind(actor.id, lesson.course_id, lesson.id, now, Number(lesson.ex_count || 0), lesson.pack_version),
  ]);
  return { lesson_id: lesson.id, course_id: lesson.course_id, studied_at: now };
}

function buildWrongBookWord(exercise, language) {
  const label = String(exercise.knowledge_label || "").trim();
  const prompt = String(exercise.prompt || "").replace(/\s+/g, " ").trim();
  if (language === "japanese") {
    const base = /[\u3040-\u30ff\u3400-\u9fff]/u.test(prompt) ? prompt : `${label} (${prompt})`;
    return base.slice(0, 120);
  }
  const alphaToken = /[A-Za-z][A-Za-z'-]*/.exec(label)?.[0] || /[A-Za-z][A-Za-z'-]*/.exec(prompt)?.[0] || "vocabulary";
  return alphaToken.slice(0, 80);
}

async function getActiveLearningProfile(db, userId) {
  const profileRow = await firstRow(
    db,
    "SELECT payload_json FROM task11_learning_sync_records WHERE user_id = ?1 AND data_type = 'learning_config' AND record_id = 'v1|config|YWN0aXZlX3Byb2ZpbGU' AND deleted = 0 LIMIT 1",
    [userId],
  );
  const syncedProfile = String(safeJsonParse(profileRow?.payload_json, {})?.profile || "").trim();
  return syncedProfile && syncedProfile.length <= 40 ? syncedProfile : DEFAULT_PROFILE;
}

async function upsertCurriculumWrongBookRecord(db, actor, {
  exercise,
  course,
  lesson,
  graded,
  eventId,
  now,
}) {
  const word = buildWrongBookWord(exercise, course.language);
  const key = `@wr1:${course.language}:meaning:${exercise.id}`;
  const activeProfile = await getActiveLearningProfile(db, actor.id);
  const prefix = wrongRecordPrefix(activeProfile, "history");
  const recordId = prefix + base64url(new TextEncoder().encode(key));

  const existingRow = await firstRow(
    db,
    "SELECT payload_json, server_version, deleted, created_at FROM task11_learning_sync_records WHERE user_id = ?1 AND data_type = 'wrong_book' AND record_id = ?2",
    [actor.id, recordId],
  );
  const prev = existingRow && !existingRow.deleted ? safeJsonParse(existingRow.payload_json, {}) : {};
  const reviewId = String(prev.review_id || `v1:${course.language}:meaning:${word.length}:${word}:${crypto.randomUUID()}`).slice(0, 320);
  const existingEvents = Array.isArray(prev.review?.events) ? prev.review.events : [];
  const nextEvents = existingEvents.some((e) => e.id === eventId)
    ? existingEvents
    : [...existingEvents.slice(-24), { id: eventId, attempt_id: eventId, at: now, correct: false, kind: "mistake" }];
  const payload = {
    word,
    review_id: reviewId,
    review: {
      version: 1,
      algorithm: "wrong-review-v1",
      base_wrong_count: Number(prev.review?.base_wrong_count ?? Math.max(0, Number(prev.wrong_count || 0) - existingEvents.filter((e) => e.correct === false && e.kind !== "correction").length)),
      events: nextEvents,
    },
    wrong_count: Number(prev.wrong_count || 0) + 1,
    last_answer: String(graded.userDisplay || "").slice(0, 240),
    original_answer: String(graded.userDisplay || "").slice(0, 240),
    correct_answer: String(graded.correctAnswerSummary || "").slice(0, 240),
    accepted: [String(graded.correctAnswerSummary || "").slice(0, 120)].filter(Boolean),
    skipped: false,
    last_time: now,
    review_updated_at: now,
    question_type: "meaning",
    language: course.language,
    grading_mode: "normal",
    round_id: `curriculum:${lesson.id}`,
    rubric: {
      gloss: String(graded.correctAnswerSummary || "").slice(0, 240),
      accepted: [String(graded.correctAnswerSummary || "").slice(0, 120)].filter(Boolean),
      notes: String(exercise.explanation || "").slice(0, 400),
    },
    curriculum: {
      course_id: course.id,
      course_title: course.title,
      unit_id: exercise.unit_id,
      lesson_id: lesson.id,
      lesson_title: lesson.title,
      exercise_id: exercise.id,
      knowledge_id: exercise.knowledge_id,
    },
  };

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const headRow = await firstRow(db, "SELECT version FROM task11_learning_sync_heads WHERE user_id = ?1", [actor.id]);
    const headVersion = Number(headRow?.version || 0);
    const nextVersion = headVersion + 1;
    const latestRec = await firstRow(
      db,
      "SELECT server_version, created_at FROM task11_learning_sync_records WHERE user_id = ?1 AND data_type = 'wrong_book' AND record_id = ?2",
      [actor.id, recordId],
    );
    const expectedRecVersion = Number(latestRec?.server_version || 0);
    const existsFlag = latestRec ? 1 : 0;
    const payloadJson = stableStringify(payload);
    const mutationId = crypto.randomUUID();
    const res = await db.batch([
      db.prepare("INSERT INTO task11_learning_sync_heads(user_id, version, updated_at) VALUES(?1, ?2, ?3) ON CONFLICT(user_id) DO NOTHING").bind(actor.id, headVersion, now),
      db.prepare("UPDATE task11_learning_sync_heads SET version = version + 1, updated_at = ?1 WHERE user_id = ?2 AND version = ?3").bind(now, actor.id, headVersion),
      db.prepare(
        `INSERT INTO task11_learning_sync_changes (
          user_id, user_version, data_type, record_id, payload_json, updated_at, deleted, client_id, client_version, mutation_id, created_at
        ) SELECT ?1, version, 'wrong_book', ?2, ?3, ?4, 0, 'curriculum-server', '1', ?5, ?4
        FROM task11_learning_sync_heads WHERE user_id = ?1 AND version = ?6
        ON CONFLICT(user_id, user_version) DO NOTHING`,
      ).bind(actor.id, recordId, payloadJson, now, mutationId, nextVersion),
      db.prepare(
        `INSERT INTO task11_learning_sync_records (
          user_id, data_type, record_id, payload_json, updated_at, deleted, client_id, client_version, server_version, created_at, server_updated_at
        ) SELECT ?1, 'wrong_book', ?2, ?3, ?4, 0, 'curriculum-server', '1', ?5, ?6, ?4
        FROM task11_learning_sync_changes WHERE user_id = ?1 AND user_version = ?5 AND mutation_id = ?7
        ON CONFLICT(user_id, data_type, record_id) DO UPDATE SET
          payload_json = excluded.payload_json,
          updated_at = excluded.updated_at,
          deleted = 0,
          server_version = excluded.server_version,
          server_updated_at = excluded.server_updated_at
        WHERE (?8 = 0 OR task11_learning_sync_records.server_version = ?9)`,
      ).bind(actor.id, recordId, payloadJson, now, nextVersion, latestRec?.created_at || now, mutationId, existsFlag, expectedRecVersion),
    ]);
    if (Number(res[2]?.meta?.changes || 0) === 1 && Number(res[3]?.meta?.changes || 0) === 1) {
      return recordId;
    }
  }
  return recordId;
}

async function recomputeLessonAndEnrollmentProgress(db, userId, courseId, lessonId, minPassAccuracy, prereqMet, packVersion, now) {
  const lessonExRows = await allRows(
    db,
    "SELECT id FROM task49_exercises WHERE lesson_id = ?1 AND status = 'active'",
    [lessonId],
  );
  const totalExercises = lessonExRows.length;
  const attemptRows = await allRows(
    db,
    `SELECT exercise_id, correct, created_at
     FROM task49_user_exercise_attempts
     WHERE user_id = ?1 AND lesson_id = ?2
     ORDER BY created_at DESC, rowid DESC`,
    [userId, lessonId],
  );
  const latestByExercise = new Map();
  for (const r of attemptRows) {
    if (!latestByExercise.has(r.exercise_id)) {
      latestByExercise.set(r.exercise_id, r.correct === 1);
    }
  }
  const attemptedExercises = latestByExercise.size;
  const correctExercises = [...latestByExercise.values()].filter(Boolean).length;
  const accuracy = totalExercises ? Math.round((correctExercises / totalExercises) * 1000) / 1000 : 0;

  const existingProg = await firstRow(
    db,
    "SELECT status, best_accuracy, completed_at, study_read_at FROM task49_user_lesson_progress WHERE user_id = ?1 AND lesson_id = ?2",
    [userId, lessonId],
  );
  const bestAccuracy = Math.max(Number(existingProg?.best_accuracy || 0), accuracy);
  const qualified = totalExercises > 0 && attemptedExercises >= totalExercises && accuracy >= minPassAccuracy && prereqMet;
  const nextStatus = existingProg?.status === "completed" || qualified ? "completed" : (attemptedExercises > 0 ? "in_progress" : (existingProg?.status || "in_progress"));
  const completedAt = existingProg?.completed_at || (nextStatus === "completed" ? now : null);

  await db.prepare(
    `INSERT INTO task49_user_lesson_progress (
      user_id, course_id, lesson_id, status, study_read_at, total_exercises,
      attempted_exercises, correct_exercises, best_accuracy, last_accuracy,
      completed_at, pack_version_studied, updated_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)
    ON CONFLICT(user_id, lesson_id) DO UPDATE SET
      status = CASE WHEN task49_user_lesson_progress.status = 'completed' THEN 'completed' ELSE excluded.status END,
      study_read_at = COALESCE(task49_user_lesson_progress.study_read_at, excluded.study_read_at),
      total_exercises = excluded.total_exercises,
      attempted_exercises = excluded.attempted_exercises,
      correct_exercises = excluded.correct_exercises,
      best_accuracy = MAX(task49_user_lesson_progress.best_accuracy, excluded.best_accuracy),
      last_accuracy = excluded.last_accuracy,
      completed_at = COALESCE(task49_user_lesson_progress.completed_at, excluded.completed_at),
      pack_version_studied = excluded.pack_version_studied,
      updated_at = excluded.updated_at`,
  ).bind(
    userId,
    courseId,
    lessonId,
    nextStatus,
    existingProg?.study_read_at || now,
    totalExercises,
    attemptedExercises,
    correctExercises,
    bestAccuracy,
    accuracy,
    completedAt,
    packVersion,
    now,
  ).run();

  const totalLessonsRow = await firstRow(
    db,
    "SELECT COUNT(*) AS cnt FROM task49_lessons WHERE course_id = ?1 AND status = 'active'",
    [courseId],
  );
  const completedLessonsRow = await firstRow(
    db,
    `SELECT COUNT(*) AS cnt FROM task49_user_lesson_progress p
     JOIN task49_lessons l ON l.id = p.lesson_id
     WHERE p.user_id = ?1 AND p.course_id = ?2 AND p.status = 'completed' AND l.status = 'active'`,
    [userId, courseId],
  );
  const accRow = await firstRow(
    db,
    `SELECT COUNT(*) AS total, COALESCE(SUM(correct), 0) AS ok_cnt
     FROM task49_user_exercise_attempts
     WHERE user_id = ?1 AND course_id = ?2`,
    [userId, courseId],
  );
  const totalLessons = Number(totalLessonsRow?.cnt || 0);
  const completedLessons = Number(completedLessonsRow?.cnt || 0);
  const completionRate = totalLessons ? Math.round((completedLessons / totalLessons) * 1000) / 1000 : 0;
  const practiceAccuracy = Number(accRow?.total || 0) > 0
    ? Math.round((Number(accRow.ok_cnt) / Number(accRow.total)) * 1000) / 1000
    : 0;

  const lessonMeta = await firstRow(db, "SELECT unit_id FROM task49_lessons WHERE id = ?1", [lessonId]);
  await db.prepare(
    `INSERT INTO task49_user_enrollments (
      user_id, course_id, last_lesson_id, last_unit_id, completed_lessons_count,
      total_lessons_snapshot, completion_rate, practice_accuracy, started_at, last_studied_at, updated_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9, ?9)
    ON CONFLICT(user_id, course_id) DO UPDATE SET
      last_lesson_id = excluded.last_lesson_id,
      last_unit_id = excluded.last_unit_id,
      completed_lessons_count = excluded.completed_lessons_count,
      total_lessons_snapshot = excluded.total_lessons_snapshot,
      completion_rate = excluded.completion_rate,
      practice_accuracy = excluded.practice_accuracy,
      last_studied_at = excluded.last_studied_at,
      updated_at = excluded.updated_at`,
  ).bind(
    userId,
    courseId,
    lessonId,
    lessonMeta?.unit_id || "",
    completedLessons,
    totalLessons,
    completionRate,
    practiceAccuracy,
    now,
  ).run();

  return {
    lesson_progress: {
      status: nextStatus,
      total_exercises: totalExercises,
      attempted_exercises: attemptedExercises,
      correct_exercises: correctExercises,
      best_accuracy: bestAccuracy,
      last_accuracy: accuracy,
      completed_at: completedAt,
    },
    enrollment: {
      completed_lessons: completedLessons,
      total_lessons: totalLessons,
      completion_rate: completionRate,
      practice_accuracy: practiceAccuracy,
    },
  };
}

export async function submitCurriculumExercise(db, actor, exerciseIdRaw, input = {}, request = null) {
  await ensureBuiltinCurriculumSeeded(db);
  const exerciseId = String(exerciseIdRaw || "").trim();
  const idempotencyKey = String(input.attempt_idempotency_key || "").trim();
  if (!/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)) {
    throw new CurriculumError("练习提交需要有效的幂等标识 attempt_idempotency_key", 400, "curriculum_idempotency_invalid");
  }
  const responseMs = input.response_ms === undefined
    ? 1000
    : (Number.isSafeInteger(input.response_ms) && input.response_ms >= 0 && input.response_ms <= 600000
        ? input.response_ms
        : -1);
  if (responseMs < 0) {
    throw new CurriculumError("作答耗时参数无效", 400, "curriculum_invalid_input");
  }

  const exercise = await firstRow(
    db,
    "SELECT * FROM task49_exercises WHERE id = ?1 AND status = 'active'",
    [exerciseId],
  );
  if (!exercise) {
    throw new CurriculumError("练习题不存在或已停用", 404, "curriculum_exercise_not_found");
  }
  const lesson = await firstRow(
    db,
    "SELECT * FROM task49_lessons WHERE id = ?1 AND status = 'active'",
    [exercise.lesson_id],
  );
  const course = await firstRow(
    db,
    "SELECT * FROM task49_courses WHERE id = ?1 AND status = 'active'",
    [exercise.course_id],
  );
  if (!lesson || !course) {
    throw new CurriculumError("所属课程或章节不可用", 404, "curriculum_lesson_not_found");
  }

  requireCourseAccess(actor, course);
  const requestDigest = await sha256Hex(JSON.stringify({ exerciseId, answer: input.answer ?? null }));
  const existingAttempt = await firstRow(
    db,
    "SELECT * FROM task49_user_exercise_attempts WHERE user_id = ?1 AND attempt_idempotency_key = ?2",
    [actor.id, idempotencyKey],
  );
  if (existingAttempt) {
    const storedDigest = await sha256Hex(JSON.stringify({
      exerciseId: existingAttempt.exercise_id,
      answer: safeJsonParse(existingAttempt.submitted_answer_json, null),
    }));
    if (storedDigest !== requestDigest) {
      throw new CurriculumError("同一提交标识不能用于不同答案或题目", 409, "curriculum_idempotency_conflict");
    }
    const spec = safeJsonParse(exercise.answer_spec_json, {});
    const payload = safeJsonParse(exercise.question_payload_json, {});
    const graded = gradeCurriculumExercise({ payload, answer_spec: spec, explanation: exercise.explanation, points: exercise.points, exercise_type: exercise.exercise_type }, safeJsonParse(existingAttempt.submitted_answer_json, null), course.language);
    const prereqMet = !lesson.prerequisite_lesson_id
      || (await firstRow(db, "SELECT status FROM task49_user_lesson_progress WHERE user_id = ?1 AND lesson_id = ?2", [actor.id, lesson.prerequisite_lesson_id]))?.status === "completed";
    const progressSnapshot = await recomputeLessonAndEnrollmentProgress(
      db,
      actor.id,
      course.id,
      lesson.id,
      Number(lesson.min_pass_accuracy ?? 0.6),
      prereqMet,
      lesson.pack_version,
      existingAttempt.created_at,
    );
    const mRow = await firstRow(db, "SELECT state_json FROM task26_mastery_states WHERE user_id = ?1 AND language = ?2 AND knowledge_id = ?3", [actor.id, course.language, exercise.knowledge_id]);
    return {
      idempotent_replay: true,
      attempt_id: existingAttempt.id,
      exercise_id: exercise.id,
      correct: existingAttempt.correct === 1,
      score_awarded: Number(existingAttempt.score_awarded || 0),
      user_answer: graded.userDisplay,
      correct_answer: graded.correctAnswerSummary,
      explanation: exercise.explanation,
      wrong_record_id: existingAttempt.wrong_record_id || "",
      mastery: mRow ? masteryView(JSON.parse(mRow.state_json)) : null,
      ...progressSnapshot,
    };
  }

  const graded = gradeCurriculumExercise(exercise, input.answer, course.language);
  const now = nowIso();
  const attemptId = `t49att_${crypto.randomUUID().replace(/-/g, "")}`;
  const ticketId = crypto.randomUUID();
  const task26EventId = crypto.randomUUID();
  const resultEventId = `${task26EventId}:result`;
  const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
  const platform = request?.headers?.get?.("Cookie")?.includes("__Host-wyj_app_access=") ? "webview" : "browser";
  const answerDigest = await sha256Hex(String(graded.userDisplay || ""));
  const inputDigest = await sha256Hex(JSON.stringify({ ticket_id: ticketId, exercise_id: exercise.id, idempotencyKey }));
  const resultDigest = await sha256Hex(inputDigest + (graded.correct ? "answer_correct" : "answer_incorrect"));

  const ticketQuestion = { id: exercise.id, family: exercise.exercise_type, kind: exercise.exercise_type, prompt: exercise.prompt, instruction: exercise.instruction, answers: [graded.correctAnswerSummary] };
  const ticketPoint = { id: exercise.knowledge_id, label: exercise.knowledge_label, difficulty: Number(exercise.difficulty || 1), language: course.language };

  await db.batch([
    db.prepare(
      `INSERT INTO task26_question_tickets (
        id, user_id, language, knowledge_id, question_id, question_json, point_json,
        course_version, algorithm_version, mode, issued_at, expires_at, outcome_event_id
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'adaptive', ?10, ?11, ?12)`,
    ).bind(
      ticketId,
      actor.id,
      course.language,
      exercise.knowledge_id,
      exercise.id,
      JSON.stringify(ticketQuestion),
      JSON.stringify(ticketPoint),
      COURSE_VERSION,
      ALGORITHM_VERSION,
      now,
      expiresAt,
      task26EventId,
    ),
    db.prepare(
      `INSERT INTO task26_learning_events (
        user_id, event_id, ticket_id, language, knowledge_id, question_id, family, kind,
        correct, response_ms, timing_verified, difficulty, accepted_at, algorithm_version,
        source, platform, channel, input_digest, answer_digest, mistake_code
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'answer_submitted', ?8, ?9, 1, ?10,
        (SELECT MAX(?11, COALESCE(MAX(accepted_at), ?11)) FROM task26_learning_events WHERE user_id = ?1 AND knowledge_id = ?5),
        ?12, 'adaptive', ?13, 'stable', ?14, ?15, ?16)
      ON CONFLICT(user_id, event_id) DO NOTHING`,
    ).bind(
      actor.id,
      task26EventId,
      ticketId,
      course.language,
      exercise.knowledge_id,
      exercise.id,
      exercise.exercise_type,
      graded.correct ? 1 : 0,
      responseMs,
      Number(exercise.difficulty || 1),
      now,
      ALGORITHM_VERSION,
      platform,
      inputDigest,
      answerDigest,
      graded.correct ? "" : `curriculum_${exercise.exercise_type}`,
    ),
    db.prepare(
      `INSERT INTO task26_learning_events (
        user_id, event_id, ticket_id, language, knowledge_id, question_id, family, kind,
        correct, response_ms, timing_verified, difficulty, accepted_at, algorithm_version,
        source, platform, channel, input_digest, answer_digest, mistake_code
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 0, 0, ?10,
        (SELECT MAX(?11, COALESCE(MAX(accepted_at), ?11)) FROM task26_learning_events WHERE user_id = ?1 AND knowledge_id = ?5),
        ?12, 'adaptive', ?13, 'stable', ?14, '', '')
      ON CONFLICT(user_id, event_id) DO NOTHING`,
    ).bind(
      actor.id,
      resultEventId,
      ticketId,
      course.language,
      exercise.knowledge_id,
      exercise.id,
      exercise.exercise_type,
      graded.correct ? "answer_correct" : "answer_incorrect",
      graded.correct ? 1 : 0,
      Number(exercise.difficulty || 1),
      now,
      ALGORITHM_VERSION,
      platform,
      resultDigest,
    ),
  ]);

  const masteryState = await reconcilePoint(db, actor.id, course.language, exercise.knowledge_id);

  let wrongRecordId = "";
  if (!graded.correct) {
    wrongRecordId = await upsertCurriculumWrongBookRecord(db, actor, {
      exercise,
      course,
      lesson,
      graded,
      eventId: task26EventId,
      now,
    });
  }

  await db.prepare(
    `INSERT INTO task49_user_exercise_attempts (
      id, user_id, attempt_idempotency_key, course_id, unit_id, lesson_id, exercise_id,
      knowledge_id, exercise_type, submitted_answer_json, correct, score_awarded,
      response_ms, pack_version, task26_event_id, wrong_record_id, client_device_id, created_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18)`,
  ).bind(
    attemptId,
    actor.id,
    idempotencyKey,
    course.id,
    exercise.unit_id,
    lesson.id,
    exercise.id,
    exercise.knowledge_id,
    exercise.exercise_type,
    JSON.stringify(input.answer),
    graded.correct ? 1 : 0,
    graded.pointsAwarded,
    responseMs,
    lesson.pack_version,
    task26EventId,
    wrongRecordId,
    String(input.device_id || "").slice(0, 64),
    now,
  ).run();

  const prereqMet = !lesson.prerequisite_lesson_id
    || (await firstRow(db, "SELECT status FROM task49_user_lesson_progress WHERE user_id = ?1 AND lesson_id = ?2", [actor.id, lesson.prerequisite_lesson_id]))?.status === "completed";
  const progressSnapshot = await recomputeLessonAndEnrollmentProgress(
    db,
    actor.id,
    course.id,
    lesson.id,
    Number(lesson.min_pass_accuracy ?? 0.6),
    prereqMet,
    lesson.pack_version,
    now,
  );

  return {
    idempotent_replay: false,
    attempt_id: attemptId,
    exercise_id: exercise.id,
    correct: graded.correct,
    score_awarded: graded.pointsAwarded,
    user_answer: graded.userDisplay,
    correct_answer: graded.correctAnswerSummary,
    explanation: exercise.explanation,
    wrong_record_id: wrongRecordId,
    mastery: masteryView(masteryState),
    ...progressSnapshot,
  };
}

export async function completeCurriculumLesson(db, actor, lessonIdRaw) {
  await ensureBuiltinCurriculumSeeded(db);
  const lessonId = String(lessonIdRaw || "").trim();
  const lesson = await firstRow(
    db,
    "SELECT * FROM task49_lessons WHERE id = ?1 AND status = 'active'",
    [lessonId],
  );
  if (!lesson) {
    throw new CurriculumError("章节不存在或已停用", 404, "curriculum_lesson_not_found");
  }
  await checkLessonCourse(db, actor, lesson);
  const prereqMet = !lesson.prerequisite_lesson_id
    || (await firstRow(db, "SELECT status FROM task49_user_lesson_progress WHERE user_id = ?1 AND lesson_id = ?2", [actor.id, lesson.prerequisite_lesson_id]))?.status === "completed";
  if (!prereqMet) {
    throw new CurriculumError("请先完成前置章节练习后再标记本节完成", 409, "curriculum_prerequisite_unmet");
  }

  const now = nowIso();
  const snapshot = await recomputeLessonAndEnrollmentProgress(
    db,
    actor.id,
    lesson.course_id,
    lesson.id,
    Number(lesson.min_pass_accuracy ?? 0.6),
    prereqMet,
    lesson.pack_version,
    now,
  );
  if (snapshot.lesson_progress.status !== "completed") {
    throw new CurriculumError(
      `需完成全部 ${snapshot.lesson_progress.total_exercises} 道章节练习且正确率达到 ${Math.round(Number(lesson.min_pass_accuracy ?? 0.6) * 100)}% 后才可完成本节`,
      409,
      "curriculum_completion_requirements_unmet",
      false,
      snapshot.lesson_progress,
    );
  }
  const courseRow = await firstRow(db, "SELECT language FROM task49_courses WHERE id = ?1", [lesson.course_id]);
  const activeProfile = await getActiveLearningProfile(db, actor.id);
  let studyPlanRound = null;
  if (Number(snapshot.lesson_progress.total_exercises || 0) > 0) {
    studyPlanRound = await recordCurriculumStudyRound(db, actor, {
      profile: activeProfile,
      roundId: `cur:${lesson.id}`,
      language: courseRow?.language || "japanese",
      total: Number(snapshot.lesson_progress.total_exercises || 1),
      correct: Number(snapshot.lesson_progress.correct_exercises || 0),
      mode: "normal",
      finishedAt: snapshot.lesson_progress.completed_at || now,
    }).catch(() => null);
  }
  return {
    ...snapshot,
    study_plan_profile: activeProfile,
    study_plan_round: studyPlanRound,
  };
}

async function getStudyPlanSnapshot(db, userId, activeProfile, language = "japanese") {
  const planRow = await firstRow(
    db,
    "SELECT payload_json FROM task11_learning_sync_records WHERE user_id = ?1 AND data_type = 'learning_config' AND record_id = ?2 AND deleted = 0 LIMIT 1",
    [userId, PLAN_ID],
  );
  const planPayload = safeJsonParse(planRow?.payload_json, null);
  const zone = typeof planPayload?.zone === "string" && planPayload.zone ? planPayload.zone : "Asia/Hong_Kong";
  let today = "2026-01-01";
  try {
    today = dayKey(Date.now(), zone);
  } catch {
    today = dayKey(Date.now(), "UTC");
  }
  const activePlan = planPayload ? planAt(planPayload, activeProfile, language, today) : null;
  const profilePrefix = `v1|history|${base64url(new TextEncoder().encode(activeProfile))}|`;
  const historyRows = await allRows(
    db,
    `SELECT payload_json
     FROM task11_learning_sync_records
     WHERE user_id = ?1 AND data_type = 'test_history' AND deleted = 0 AND record_id LIKE ?2
     ORDER BY updated_at DESC LIMIT 500`,
    [userId, `${profilePrefix}%`],
  );
  const records = historyRows
    .map((r) => safeJsonParse(r.payload_json, null))
    .filter(Boolean);
  const countsMap = countStudyDays(records, language, zone, Date.now());
  const todayCounts = countsMap.get(today) || { total: 0, review: 0, rounds: 0, correct: 0 };
  const prog = progressFor(activePlan, todayCounts, today);
  const streak = activityStreak(countsMap, today);
  return {
    active_profile: activeProfile,
    language,
    zone,
    today,
    configured: Boolean(activePlan?.goal > 0),
    daily_goal: Number(activePlan?.goal || 0),
    review_goal: Number(activePlan?.review || 0),
    weekly_goal: Number(activePlan?.weekly || 0),
    scheduled_today: prog.scheduled,
    today_complete: prog.complete,
    today_total: todayCounts.total,
    today_review: todayCounts.review,
    today_rounds: todayCounts.rounds,
    remaining_today: prog.remaining,
    review_remaining_today: prog.reviewRemaining,
    streak_current: streak.current,
    streak_longest: streak.longest,
    study_days_count: countsMap.size,
    curriculum_rounds_recorded: records.filter((r) => String(r.id || "").startsWith("cur:") || String(r.id || "").startsWith("currev:")).length,
  };
}

export async function getNextCurriculumDueReview(db, actor, { language = "" } = {}) {
  await ensureBuiltinCurriculumSeeded(db);
  const langFilter = ["japanese", "english"].includes(language) ? language : "";
  const masteryRows = langFilter
    ? await allRows(db, "SELECT language, knowledge_id, state_json FROM task26_mastery_states WHERE user_id = ?1 AND language = ?2 LIMIT 256", [actor.id, langFilter])
    : await allRows(db, "SELECT language, knowledge_id, state_json FROM task26_mastery_states WHERE user_id = ?1 LIMIT 256", [actor.id]);

  const now = Date.now();
  const overduePoints = [];
  for (const r of masteryRows) {
    try {
      const view = masteryView(JSON.parse(r.state_json), now);
      if (view.overdue) {
        overduePoints.push({ language: r.language, knowledge_id: r.knowledge_id, view });
      }
    } catch {
      // Ignore malformed rows
    }
  }
  overduePoints.sort((a, b) => b.view.review_priority - a.view.review_priority);
  if (!overduePoints.length) {
    return { due_count: 0, review: null, reason: "review_complete" };
  }

  const exercises = await allRows(
    db,
    `SELECT e.*, l.title AS lesson_title, c.title AS course_title, c.language AS course_language, c.level_code
     FROM task49_exercises e
     JOIN task49_lessons l ON l.id = e.lesson_id
     JOIN task49_courses c ON c.id = e.course_id
     WHERE e.status = 'active' AND l.status = 'active' AND c.status = 'active'`,
  );
  const recentTicket = await firstRow(
    db,
    "SELECT question_id FROM task26_question_tickets WHERE user_id = ?1 AND mode = 'review' ORDER BY issued_at DESC, rowid DESC LIMIT 1",
    [actor.id],
  );

  let chosenPoint = null;
  let chosenEx = null;
  const visible = new Map();
  for (const ex of exercises) {
    if (curriculumAccess(actor, { language: ex.course_language, level_code: ex.level_code }) === "locked") continue;
    const key = ex.course_language + ":" + ex.knowledge_id;
    if (!visible.has(key)) visible.set(key, []);
    visible.get(key).push(ex);
  }
  const due = overduePoints.filter(pt => visible.has(pt.language + ":" + pt.knowledge_id));
  for (const pt of due) {
    const matches = visible.get(pt.language + ":" + pt.knowledge_id);
    if (!matches.length) continue;
    chosenPoint = pt;
    chosenEx = matches.find((ex) => ex.id !== recentTicket?.question_id) || matches[0];
    break;
  }
  if (!chosenPoint || !chosenEx) {
    return { due_count: 0, review: null, reason: "no_curriculum_exercises_due" };
  }

  const ticketId = crypto.randomUUID();
  const issuedIso = nowIso();
  const expiresIso = new Date(now + 7 * 86400000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const answerSpec = safeJsonParse(chosenEx.answer_spec_json, {});
  const questionPayload = safeJsonParse(chosenEx.question_payload_json, {});
  const ticketQuestion = {
    id: chosenEx.id,
    family: chosenEx.exercise_type,
    kind: chosenEx.exercise_type,
    prompt: chosenEx.prompt,
    instruction: chosenEx.instruction,
    answers: [String(answerSpec.correct_option || "")],
  };
  const ticketPoint = {
    id: chosenPoint.knowledge_id,
    label: chosenEx.knowledge_label,
    difficulty: Number(chosenEx.difficulty || 1),
    language: chosenPoint.language,
  };
  const shownEventId = crypto.randomUUID();
  const reviewEventId = crypto.randomUUID();
  const digestShown = await sha256Hex(`${ticketId}:shown`);
  const digestReview = await sha256Hex(`${ticketId}:review`);

  await db.batch([
    db.prepare(
      `INSERT INTO task26_question_tickets (
        id, user_id, language, knowledge_id, question_id, question_json, point_json,
        course_version, algorithm_version, mode, issued_at, expires_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'review', ?10, ?11)`,
    ).bind(
      ticketId,
      actor.id,
      chosenPoint.language,
      chosenPoint.knowledge_id,
      chosenEx.id,
      JSON.stringify(ticketQuestion),
      JSON.stringify(ticketPoint),
      COURSE_VERSION,
      ALGORITHM_VERSION,
      issuedIso,
      expiresIso,
    ),
    db.prepare(
      `INSERT INTO task26_learning_events (
        user_id, event_id, ticket_id, language, knowledge_id, question_id, family, kind,
        correct, response_ms, timing_verified, difficulty, accepted_at, algorithm_version,
        source, platform, channel, input_digest, answer_digest, mistake_code
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'question_shown', NULL, 0, 0, ?8,
        (SELECT MAX(?9, COALESCE(MAX(accepted_at), ?9)) FROM task26_learning_events WHERE user_id = ?1 AND knowledge_id = ?5),
        ?10, 'review', 'browser', 'stable', ?11, '', '')`,
    ).bind(actor.id, shownEventId, ticketId, chosenPoint.language, chosenPoint.knowledge_id, chosenEx.id, chosenEx.exercise_type, Number(chosenEx.difficulty || 1), issuedIso, ALGORITHM_VERSION, digestShown),
    db.prepare(
      `INSERT INTO task26_learning_events (
        user_id, event_id, ticket_id, language, knowledge_id, question_id, family, kind,
        correct, response_ms, timing_verified, difficulty, accepted_at, algorithm_version,
        source, platform, channel, input_digest, answer_digest, mistake_code
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'review_started', NULL, 0, 0, ?8,
        (SELECT MAX(?9, COALESCE(MAX(accepted_at), ?9)) FROM task26_learning_events WHERE user_id = ?1 AND knowledge_id = ?5),
        ?10, 'review', 'browser', 'stable', ?11, '', '')`,
    ).bind(actor.id, reviewEventId, ticketId, chosenPoint.language, chosenPoint.knowledge_id, chosenEx.id, chosenEx.exercise_type, Number(chosenEx.difficulty || 1), issuedIso, ALGORITHM_VERSION, digestReview),
  ]);

  return {
    due_count: due.length,
    review: {
      ticket_id: ticketId,
      language: chosenPoint.language,
      knowledge_id: chosenPoint.knowledge_id,
      knowledge_label: chosenEx.knowledge_label,
      course_id: chosenEx.course_id,
      course_title: chosenEx.course_title,
      lesson_id: chosenEx.lesson_id,
      lesson_title: chosenEx.lesson_title,
      mastery: chosenPoint.view,
      exercise: {
        id: chosenEx.id,
        exercise_order: Number(chosenEx.exercise_order || 1),
        exercise_type: chosenEx.exercise_type,
        difficulty: Number(chosenEx.difficulty || 1),
        knowledge_id: chosenEx.knowledge_id,
        knowledge_label: chosenEx.knowledge_label,
        prompt: chosenEx.prompt,
        instruction: chosenEx.instruction,
        payload: questionPayload,
        points: Number(chosenEx.points || 10),
      },
    },
  };
}

export async function submitCurriculumDueReview(db, actor, input = {}, request = null) {
  await ensureBuiltinCurriculumSeeded(db);
  const ticketId = String(input.ticket_id || "").trim();
  if (!ticketId) {
    throw new CurriculumError("缺少复习凭据 ticket_id", 400, "curriculum_review_ticket_required");
  }
  const ticket = await firstRow(
    db,
    "SELECT * FROM task26_question_tickets WHERE id = ?1 AND user_id = ?2 AND mode = 'review'",
    [ticketId, actor.id],
  );
  if (!ticket) {
    throw new CurriculumError("复习题目不存在或不属于当前账户", 404, "curriculum_review_ticket_not_found");
  }
  const exercise = await firstRow(
    db,
    "SELECT * FROM task49_exercises WHERE id = ?1",
    [ticket.question_id],
  );
  if (!exercise || exercise.status !== "active") {
    throw new CurriculumError("关联课程练习题已下线", 404, "curriculum_exercise_not_found");
  }
  const lesson = await firstRow(db, "SELECT * FROM task49_lessons WHERE id = ?1", [exercise.lesson_id]);
  const course = await firstRow(db, "SELECT * FROM task49_courses WHERE id = ?1", [exercise.course_id]);
  requireCourseAccess(actor, course);
  const eventId = String(input.event_id || ticketId).trim().slice(0, 100);
  const digest = await sha256Hex(JSON.stringify({ ticket_id: ticketId, event_id: eventId, answer: input.answer ?? null }));
  const existingEv = await firstRow(
    db,
    "SELECT * FROM task26_learning_events WHERE user_id = ?1 AND event_id = ?2",
    [actor.id, eventId],
  );
  if (existingEv && existingEv.input_digest !== digest) {
    throw new CurriculumError("同一复习事件标识不可用于不同作答", 409, "curriculum_idempotency_conflict");
  }
  if (existingEv && ticket.receipt_json) {
    return { idempotent_replay: true, ...JSON.parse(ticket.receipt_json) };
  }
  if (ticket.outcome_event_id && ticket.outcome_event_id !== eventId) {
    throw new CurriculumError("该复习凭据已完成作答，请获取下一到期知识点", 409, "curriculum_review_ticket_already_answered");
  }
  if (!existingEv && Date.parse(ticket.expires_at) < Date.now()) {
    throw new CurriculumError("复习凭据已过期，请刷新获取最新待复习题", 410, "curriculum_review_ticket_expired");
  }

  const graded = gradeCurriculumExercise(exercise, input.answer, ticket.language);
  const now = nowIso();
  const responseMs = Math.max(0, Math.min(600_000, Math.trunc(Number(input.response_ms || 0))));
  const platform = request?.headers?.get?.("Cookie")?.includes("__Host-wyj_app_access=") ? "webview" : "browser";
  const answerDigest = await sha256Hex(String(graded.userDisplay || ""));
  const resultDigest = await sha256Hex(`${digest}:result`);
  const reviewDoneDigest = await sha256Hex(`${digest}:review_completed`);

  await db.batch([
    db.prepare(
      `INSERT INTO task26_learning_events (
        user_id, event_id, ticket_id, language, knowledge_id, question_id, family, kind,
        correct, response_ms, timing_verified, difficulty, accepted_at, algorithm_version,
        source, platform, channel, input_digest, answer_digest, mistake_code
      ) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, 'answer_submitted', ?8, ?9, 1, ?10,
        (SELECT MAX(?11, COALESCE(MAX(accepted_at), ?11)) FROM task26_learning_events WHERE user_id = ?1 AND knowledge_id = ?5),
        ?12, 'review', ?13, 'stable', ?14, ?15, ?16
      FROM task26_question_tickets WHERE id = ?3 AND user_id = ?1 AND outcome_event_id IS NULL
      ON CONFLICT(user_id, event_id) DO NOTHING`,
    ).bind(
      actor.id, eventId, ticketId, ticket.language, ticket.knowledge_id, exercise.id, exercise.exercise_type,
      graded.correct ? 1 : 0, responseMs, Number(exercise.difficulty || 1), now, ALGORITHM_VERSION, platform,
      digest, answerDigest, graded.correct ? "" : `curriculum_review_${exercise.exercise_type}`,
    ),
    db.prepare(
      `UPDATE task26_question_tickets
       SET outcome_event_id = ?1
       WHERE id = ?2 AND user_id = ?3 AND outcome_event_id IS NULL
         AND EXISTS (SELECT 1 FROM task26_learning_events WHERE user_id = ?3 AND event_id = ?1 AND input_digest = ?4)`,
    ).bind(eventId, ticketId, actor.id, digest),
    db.prepare(
      `INSERT INTO task26_learning_events (
        user_id, event_id, ticket_id, language, knowledge_id, question_id, family, kind,
        correct, response_ms, timing_verified, difficulty, accepted_at, algorithm_version,
        source, platform, channel, input_digest, answer_digest, mistake_code
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 0, 0, ?10,
        (SELECT MAX(?11, COALESCE(MAX(accepted_at), ?11)) FROM task26_learning_events WHERE user_id = ?1 AND knowledge_id = ?5),
        ?12, 'review', ?13, 'stable', ?14, '', '')
      ON CONFLICT(user_id, event_id) DO NOTHING`,
    ).bind(
      actor.id, `${eventId}:result`, ticketId, ticket.language, ticket.knowledge_id, exercise.id, exercise.exercise_type,
      graded.correct ? "answer_correct" : "answer_incorrect", graded.correct ? 1 : 0,
      Number(exercise.difficulty || 1), now, ALGORITHM_VERSION, platform, resultDigest,
    ),
    db.prepare(
      `INSERT INTO task26_learning_events (
        user_id, event_id, ticket_id, language, knowledge_id, question_id, family, kind,
        correct, response_ms, timing_verified, difficulty, accepted_at, algorithm_version,
        source, platform, channel, input_digest, answer_digest, mistake_code
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'review_completed', ?8, 0, 0, ?9,
        (SELECT MAX(?10, COALESCE(MAX(accepted_at), ?10)) FROM task26_learning_events WHERE user_id = ?1 AND knowledge_id = ?5),
        ?11, 'review', ?12, 'stable', ?13, '', '')
      ON CONFLICT(user_id, event_id) DO NOTHING`,
    ).bind(
      actor.id, `${eventId}:review`, ticketId, ticket.language, ticket.knowledge_id, exercise.id, exercise.exercise_type,
      graded.correct ? 1 : 0, Number(exercise.difficulty || 1), now, ALGORITHM_VERSION, platform, reviewDoneDigest,
    ),
  ]);

  const masteryState = await reconcilePoint(db, actor.id, ticket.language, ticket.knowledge_id);
  let wrongRecordId = "";
  if (!graded.correct && course && lesson) {
    wrongRecordId = await upsertCurriculumWrongBookRecord(db, actor, {
      exercise,
      course,
      lesson,
      graded,
      eventId,
      now,
    });
  }

  const activeProfile = await getActiveLearningProfile(db, actor.id);
  const studyPlanRound = await recordCurriculumStudyRound(db, actor, {
    profile: activeProfile,
    roundId: `currev:${ticketId}`,
    language: ticket.language,
    total: 1,
    correct: graded.correct ? 1 : 0,
    mode: "review-history",
    finishedAt: now,
  }).catch(() => null);

  const responsePayload = {
    ticket_id: ticketId,
    exercise_id: exercise.id,
    knowledge_id: ticket.knowledge_id,
    correct: graded.correct,
    user_answer: graded.userDisplay,
    correct_answer: graded.correctAnswerSummary,
    explanation: exercise.explanation,
    wrong_record_id: wrongRecordId,
    mastery: masteryView(masteryState),
    study_plan_profile: activeProfile,
    study_plan_round: studyPlanRound,
  };
  await db.prepare("UPDATE task26_question_tickets SET receipt_json = ?1 WHERE id = ?2 AND user_id = ?3")
    .bind(JSON.stringify(responsePayload), ticketId, actor.id)
    .run();

  return {
    idempotent_replay: false,
    ...responsePayload,
  };
}

export async function getCurriculumOverview(db, actor) {
  await ensureBuiltinCurriculumSeeded(db);
  const catalog = await listCurriculumCourses(db, actor);
  const readable = new Set(catalog.courses.filter(c => c.access !== "locked").map(c => c.id));
  const enrollments = catalog.courses.filter((c) => c.progress.enrolled);

  const masteryRows = await allRows(
    db,
    "SELECT language, knowledge_id, state_json FROM task26_mastery_states WHERE user_id = ?1 ORDER BY updated_at DESC LIMIT 256",
    [actor.id],
  );
  const exerciseMetaRows = await allRows(
    db,
    `SELECT DISTINCT e.knowledge_id, e.knowledge_label, e.lesson_id, e.course_id, l.title AS lesson_title
     FROM task49_exercises e
     JOIN task49_lessons l ON l.id = e.lesson_id
     WHERE e.status = 'active'`,
  );
  const knowledgeMeta = new Map(exerciseMetaRows.map((r) => [r.knowledge_id, r]));

  const now = Date.now();
  const masteryPoints = [];
  for (const r of masteryRows) {
    try {
      const view = masteryView(JSON.parse(r.state_json), now);
      const meta = knowledgeMeta.get(r.knowledge_id);
      masteryPoints.push({
        language: r.language,
        knowledge_id: r.knowledge_id,
        label: meta?.knowledge_label || r.knowledge_id,
        course_id: meta?.course_id || "",
        lesson_id: meta?.lesson_id || "",
        lesson_title: meta?.lesson_title || "",
        ...view,
      });
    } catch {
      // Ignore malformed rows
    }
  }
  const dueReviews = masteryPoints
    .filter((p) => p.overdue && readable.has(p.course_id))
    .sort((a, b) => b.review_priority - a.review_priority)
    .slice(0, 20);

  const activeProfile = await getActiveLearningProfile(db, actor.id);
  const wrongPrefix = wrongRecordPrefix(activeProfile, "history");
  const wrongRows = await allRows(
    db,
    `SELECT record_id, payload_json, updated_at
     FROM task11_learning_sync_records
     WHERE user_id = ?1 AND data_type = 'wrong_book' AND deleted = 0 AND record_id LIKE ?2
     ORDER BY server_updated_at DESC LIMIT 60`,
    [actor.id, `${wrongPrefix}%`],
  );
  const curriculumWrongItems = [];
  for (const r of wrongRows) {
    const payload = safeJsonParse(r.payload_json, null);
    if (payload?.curriculum?.lesson_id && readable.has(payload.curriculum.course_id)) {
      curriculumWrongItems.push({
        record_id: r.record_id,
        word: payload.word,
        wrong_count: Number(payload.wrong_count || 1),
        last_answer: payload.last_answer || "",
        correct_answer: payload.correct_answer || "",
        last_time: payload.last_time || r.updated_at,
        curriculum: payload.curriculum,
      });
    }
  }

  const activeLanguage = enrollments[0]?.language || catalog.courses[0]?.language || "japanese";
  const studyPlan = await getStudyPlanSnapshot(db, actor.id, activeProfile, activeLanguage);

  const avgMastery = masteryPoints.length
    ? Math.round((masteryPoints.reduce((s, p) => s + Number(p.score || 0), 0) / masteryPoints.length) * 10) / 10
    : 0;

  return {
    enrollments,
    mastery_summary: {
      studied_points: masteryPoints.length,
      mastered_points: masteryPoints.filter((p) => p.state === "mastered").length,
      due_review_count: dueReviews.length,
      average_mastery: avgMastery,
      points: masteryPoints.slice(0, 24),
    },
    due_reviews: dueReviews,
    wrong_items: curriculumWrongItems,
    study_plan: {
      ...studyPlan,
      suggestions: [
        ...(dueReviews.length ? [{ type: "review", label: `进入智能复习队列（${dueReviews.length} 个到期课程知识点）`, lesson_id: dueReviews[0].lesson_id }] : []),
        ...(curriculumWrongItems.length ? [{ type: "wrong_book", label: `错题本有 ${curriculumWrongItems.length} 条课程错题可回到原章节巩固`, lesson_id: curriculumWrongItems[0].curriculum.lesson_id }] : []),
        ...(catalog.courses[0]?.progress?.last_lesson_id
          ? [{ type: "continue", label: `继续学习：${catalog.courses[0].title}`, course_id: catalog.courses[0].id, lesson_id: catalog.courses[0].progress.last_lesson_id }]
          : (catalog.courses[0] ? [{ type: "start", label: `开始系统学习：${catalog.courses[0].title}`, course_id: catalog.courses[0].id }] : [])),
      ],
    },
  };
}

export async function listCurriculumPacksAdmin(db) {
  await ensureBuiltinCurriculumSeeded(db);
  const packs = await allRows(
    db,
    "SELECT * FROM task49_content_packs ORDER BY pack_key ASC, version_num DESC",
  );
  const logs = await allRows(
    db,
    "SELECT * FROM task49_pack_audit_logs ORDER BY created_at DESC LIMIT 40",
  );
  return {
    packs: packs.map(serializePackMeta),
    audit_logs: logs.map((l) => ({
      id: l.id,
      pack_id: l.pack_id,
      pack_key: l.pack_key,
      action: l.action,
      actor_id: l.actor_id,
      from_version: l.from_version,
      to_version: l.to_version,
      details: safeJsonParse(l.details_json, {}),
      created_at: l.created_at,
    })),
  };
}

export async function importCurriculumPackAdmin(db, actor, rawPack) {
  await ensureBuiltinCurriculumSeeded(db);
  const validated = await validateContentPack(rawPack);
  const existingSame = await firstRow(
    db,
    "SELECT * FROM task49_content_packs WHERE id = ?1 OR (pack_key = ?2 AND version_num = ?3)",
    [validated.id, validated.packKey, validated.versionNum],
  );
  if (existingSame) {
    if (existingSame.content_sha256 === validated.contentSha256 && existingSame.id === validated.id) {
      return { imported: false, pack: serializePackMeta(existingSame) };
    }
    throw new CurriculumError(
      `内容包 ${validated.packKey} 的版本序号 ${validated.versionNum} 已存在且内容不一致，请递增 version_num`,
      409,
      "curriculum_pack_version_conflict",
    );
  }
  const previous = await firstRow(
    db,
    `SELECT MAX(version_num) AS newest,
            MAX(CASE WHEN status = 'active' THEN version END) AS active_version
       FROM task49_content_packs WHERE pack_key = ?1`,
    [validated.packKey],
  );
  const conflict = () => new CurriculumError(
    "课程包已停用或版本冲突，请刷新后核对当前版本",
    409,
    "curriculum_pack_version_conflict",
  );
  if (previous.newest != null && (!previous.active_version || previous.newest >= validated.versionNum)) {
    throw conflict();
  }
  const action = previous.active_version ? "update" : "import";
  const stmts = buildMaterializePackStatements(db, validated, String(actor.id), action, previous.active_version || "", true);
  try {
    if (stmts.length <= 100) await db.batch(stmts);
    else await runStatementsInBatches(db, stmts);
  } catch (error) {
    if (String(error.message).includes("NOT NULL constraint failed: task49_content_packs.version_num")) throw conflict();
    throw error;
  }
  const saved = await firstRow(db, "SELECT * FROM task49_content_packs WHERE id = ?1", [validated.id]);
  return { imported: true, action, pack: serializePackMeta(saved) };
}

export async function setCurriculumPackStatusAdmin(db, actor, packIdRaw, nextStatus) {
  await ensureBuiltinCurriculumSeeded(db);
  const packId = String(packIdRaw || "").trim();
  if (!["active", "disabled"].includes(nextStatus)) {
    throw new CurriculumError("状态仅支持 active 或 disabled", 400, "curriculum_pack_status_invalid");
  }
  const packRow = await firstRow(db, "SELECT * FROM task49_content_packs WHERE id = ?1", [packId]);
  if (!packRow) {
    throw new CurriculumError("内容包不存在", 404, "curriculum_pack_not_found");
  }
  const now = nowIso();
  if (nextStatus === "disabled") {
    await db.batch([
      db.prepare("UPDATE task49_content_packs SET status = 'disabled', updated_at = ?2 WHERE id = ?1").bind(packId, now),
      db.prepare("UPDATE task49_courses SET status = 'disabled', updated_at = ?2 WHERE pack_id = ?1").bind(packId, now),
      db.prepare(
        `INSERT INTO task49_pack_audit_logs (
          id, pack_id, pack_key, action, actor_id, from_version, to_version, details_json, created_at
        ) VALUES (?1, ?2, ?3, 'disable', ?4, ?5, ?5, '{}', ?6)`,
      ).bind(`t49aud_${crypto.randomUUID().replace(/-/g, "")}`, packId, packRow.pack_key, String(actor.id), packRow.version, now),
    ]);
  } else {
    const validated = await validateContentPack(JSON.parse(packRow.pack_json));
    const stmts = buildMaterializePackStatements(db, validated, String(actor.id), "enable", packRow.version);
    await runStatementsInBatches(db, stmts);
  }
  const updated = await firstRow(db, "SELECT * FROM task49_content_packs WHERE id = ?1", [packId]);
  return { pack: serializePackMeta(updated) };
}

export async function rollbackCurriculumPackAdmin(db, actor, targetPackIdRaw) {
  await ensureBuiltinCurriculumSeeded(db);
  const targetPackId = String(targetPackIdRaw || "").trim();
  const target = await firstRow(db, "SELECT * FROM task49_content_packs WHERE id = ?1", [targetPackId]);
  if (!target) {
    throw new CurriculumError("目标回滚内容包版本不存在", 404, "curriculum_pack_not_found");
  }
  const active = await firstRow(
    db,
    "SELECT version FROM task49_content_packs WHERE pack_key = ?1 AND status = 'active' LIMIT 1",
    [target.pack_key],
  );
  const validated = await validateContentPack(JSON.parse(target.pack_json));
  const stmts = buildMaterializePackStatements(db, validated, String(actor.id), "rollback", active?.version || "");
  await runStatementsInBatches(db, stmts);
  const updated = await firstRow(db, "SELECT * FROM task49_content_packs WHERE id = ?1", [targetPackId]);
  return { rolled_back: true, pack: serializePackMeta(updated) };
}
