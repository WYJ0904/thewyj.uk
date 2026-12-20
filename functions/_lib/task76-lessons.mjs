import {curriculumAccess} from './task49-curriculum-service.mjs';
import {gradeCurriculumExercise, CurriculumError} from './task49-curriculum-pack.mjs';
import {GUEST_FREE_LEVELS, GUEST_MEMBER_LEVELS} from './task76-guest.mjs';

// Reviewed excerpts only. Never seed, publish or reactivate a pack from a guest request.
// Pin the canonical Task49 digest as well as the lesson, so replacements require review.
const samples = [
  ['jp-starter-u1-l1','129f34c99a0fc4627062f3d0d68f2058f280424c9799e7f78bcdbe67be04375f','japanese','starter'],
  ['path-starter-l1','118715aa1032ebd1b41b39e6a0a6bf2022f2b19c1c8f40a8b8dcd5e200f0b248','japanese','starter'],
  ['path-jlpt-n5-l1','1abf17a11c9a0cac87c0c0e18966891385157da7263ec0eed493b58f30fd7eba','japanese','jlpt_n5'],
  ['path-jlpt-n4-l1','bc023ee23f050662aac7274d449ebb86835c3a08c7a392a425719dc8f01f4cc4','japanese','jlpt_n4'],
  ['path-cefr-a1-l1','84e336d9aea5a7d3c398a0395868f18db29ad03395a45abff85080465243b946','english','cefr_a1'],
  ['path-cefr-a2-l1','148974e4e146cf89b6c2f9c76fdbe5b73ef417e3ec4a2e9b4bdfdfec8ca50d85','english','cefr_a2'],
];
const published=`FROM task49_lessons l
  JOIN task49_courses c ON c.id=l.course_id AND c.version=l.pack_version
  JOIN task49_content_packs p ON p.id=c.pack_id AND p.version=c.version
    AND p.language=c.language AND p.level_code=c.level_code
  JOIN task49_units u ON u.id=l.unit_id AND u.course_id=c.id
  JOIN task49_exercises e ON e.lesson_id=l.id AND e.unit_id=u.id AND e.course_id=c.id AND e.pack_version=p.version
  WHERE l.status='active' AND c.status='active' AND p.status='active' AND u.status='active' AND e.status='active'
    AND p.pack_key=c.pack_key AND u.unit_order=1 AND l.lesson_order=1 AND e.exercise_type IN ('single_choice','grammar','reading','fill_blank')`;

function enrichProgress(progress) {
  if (!progress) return null;
  const entries = Object.entries(progress.results || {});
  const wrongExercises = entries.filter(([, ok]) => ok === false).map(([id]) => id);
  const correctCount = entries.filter(([, ok]) => ok === true).length;
  const answeredCount = entries.length;
  const status = answeredCount === 0 ? 'unstarted' : answeredCount >= progress.total ? 'completed' : 'in_progress';
  return { ...progress, answeredCount, correctCount, wrongExercises, status };
}

export async function trialLessonCatalog(db, availableIds = new Set()) {
  const { results } = await db.prepare(`SELECT l.id, l.status AS lesson_status, c.status AS course_status,
    p.status AS pack_status, p.content_sha256
    FROM task49_lessons l
    JOIN task49_courses c ON c.id=l.course_id
    JOIN task49_content_packs p ON p.id=c.pack_id
    WHERE l.id IN (${samples.map(() => '?').join(',')})`).bind(...samples.map(([id]) => id)).all();
  const byId = new Map();
  for (const row of results || []) {
    if (!byId.has(row.id) || row.pack_status === 'active') byId.set(row.id, row);
  }
  return {
    freeAfterSignupLevels: GUEST_FREE_LEVELS,
    memberOnlyLevels: GUEST_MEMBER_LEVELS,
    slots: samples.map(([id, expectedSha, language, levelCode]) => {
      if (availableIds.has(id)) return { id, language, levelCode, status: 'available', freeAfterSignup: true };
      const found = byId.get(id);
      if (!found) return { id, language, levelCode, status: 'unpublished', freeAfterSignup: true };
      if (found.pack_status !== 'active' || found.course_status !== 'active' || found.lesson_status !== 'active') {
        return { id, language, levelCode, status: 'disabled', freeAfterSignup: true };
      }
      if (found.content_sha256 !== expectedSha) {
        return { id, language, levelCode, status: 'review_required', freeAfterSignup: true };
      }
      return { id, language, levelCode, status: 'unpublished', freeAfterSignup: true };
    }),
  };
}

export async function trialLessons(db,session,submission) {
  if (submission && (typeof submission.answer!=='string' || !submission.answer.trim() ||
      submission.answer.length>100 || typeof submission.exercise!=='string' ||
      !samples.some(([id])=>id===submission.lesson))) return null;
  const targets=submission?samples.filter(([id])=>id===submission.lesson):samples;
  const {results}=await db.prepare(`SELECT l.id,l.title,l.content_blocks_json,c.language,c.level_code,c.level_label,
    p.content_sha256,e.id AS exercise,e.prompt,e.instruction,e.question_payload_json,e.answer_spec_json,e.explanation
    ${published} AND (l.id,p.content_sha256) IN (VALUES ${targets.map(()=>'(?,?)').join(',')})
    ORDER BY l.id,e.exercise_order`).bind(...targets.flatMap(([id,sha])=>[id,sha])).all();
  const prior=!submission && await db.prepare(`SELECT quiz FROM task76_sessions
    WHERE id=? AND owner IS NULL AND expires>unixepoch('subsec')*1000`).bind(session).first();
  const answered=prior ? JSON.parse(prior.quiz).lessons : null;
  const lessons=new Map();
  for(const row of results){
    if(curriculumAccess(null,row)!=='free')continue;
    if(!lessons.has(row.id)){
      const blocks=JSON.parse(row.content_blocks_json)
        .filter(b=>b.kind==='explanation'||b.kind==='vocab_table')
        .map(({title,body,items})=>({title,body,items:items?.map(({term,reading,meaning})=>({term,reading,meaning}))}));
      const progress = enrichProgress(answered?.[row.id]);
      lessons.set(row.id,{id:row.id,title:row.title,level:row.level_label,language:row.language,levelCode:row.level_code,freeAfterSignup:true,blocks,questions:[],...(progress?{progress}:{})});
    }
    const {options,passage}=JSON.parse(row.question_payload_json);
    const question={id:row.exercise,prompt:row.prompt,instruction:row.instruction,options,passage};
    if(Object.hasOwn(answered?.[row.id]?.results || {},row.exercise)){
      question.explanation=row.explanation;
      question.answered=true;
      question.recordedCorrect=answered[row.id].results[row.exercise];
    }
    lessons.get(row.id).questions.push(question);
  }
  if(!submission)return samples.map(([id])=>lessons.get(id)).filter(Boolean);
  const lesson=lessons.get(submission.lesson);
  const row=results.find(r=>r.id===submission.lesson && r.exercise===submission.exercise);
  if(!lesson || !row)return null;
  let grade;
  try {grade=gradeCurriculumExercise(row,submission.answer,row.language)}
  catch(error){if(error instanceof CurriculumError)return null;throw error}
  const priorSession=await db.prepare(`SELECT quiz FROM task76_sessions
    WHERE id=? AND owner IS NULL AND expires>unixepoch('subsec')*1000`).bind(session).first();
  if(!priorSession)return null;
  const hadPrior=Object.hasOwn(JSON.parse(priorSession.quiz || '{}').lessons?.[row.id]?.results || {},row.exercise);
  const path='$.lessons."'+row.id+'"';
  const resultPath=path+'.results."'+row.exercise+'"';
  // The first submission wins, including concurrent retries. Only store an outcome,
  // never the guest's free text. The registration batch claims this same session.
  const saved=await db.prepare(`UPDATE task76_sessions SET quiz=json_insert(
      json_insert(quiz,?,json(?)),?,json(?))
    WHERE id=? AND owner IS NULL AND expires>unixepoch('subsec')*1000
    AND EXISTS(SELECT 1 ${published} AND l.id=? AND p.content_sha256=? AND e.id=?)
    RETURNING quiz`).bind(path,JSON.stringify({title:lesson.title,level:lesson.level,total:lesson.questions.length,results:{}}),
      resultPath,JSON.stringify(grade.correct),session,row.id,row.content_sha256,row.exercise).first();
  if(!saved)return null;
  const rawProgress=JSON.parse(saved.quiz).lessons[row.id];
  return {
    progress: rawProgress,
    summary: enrichProgress(rawProgress),
    explanation: row.explanation,
    recordedCorrect: rawProgress.results[row.exercise],
    duplicate: hadPrior,
  };
}
