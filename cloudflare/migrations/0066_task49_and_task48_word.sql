/* Task 48 Word (.docx/.doc) support + Task 49 Systematic Language Curriculum */
PRAGMA defer_foreign_keys = on;

INSERT OR IGNORE INTO task48_metadata (key, value)
VALUES ('word_schema_version', '4');

CREATE TABLE task48_knowledge_chunks_v66_tmp AS
SELECT
  id, doc_id, user_id, chunk_index, page_number, paragraph_index,
  section_title, line_start, line_end, content_text, created_at,
  vector_id, embed_model, embed_version, text_sha256, vector_status, embedding_b64
FROM task48_knowledge_chunks;

CREATE TABLE task48_knowledge_jobs_v66_tmp AS
SELECT
  id, doc_id, user_id, action, status, error_code, error_message,
  duration_ms, started_at, finished_at, cursor_json, processed_chunks
FROM task48_knowledge_jobs;

DROP TRIGGER IF EXISTS task48_mark_docs_deleted_on_user_delete;

DROP TABLE task48_knowledge_chunks;
DROP TABLE task48_knowledge_jobs;

CREATE TABLE task48_knowledge_documents_v66 (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  file_id TEXT NOT NULL,
  share_id TEXT NOT NULL,
  title TEXT NOT NULL,
  file_name TEXT NOT NULL,
  doc_type TEXT NOT NULL CHECK (doc_type IN ('txt', 'md', 'pdf', 'docx', 'doc')),
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  sha256_hex TEXT NOT NULL DEFAULT '',
  page_count INTEGER NOT NULL DEFAULT 0,
  chunk_count INTEGER NOT NULL DEFAULT 0,
  char_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'parsing', 'indexed', 'failed', 'deleted')),
  error_code TEXT NOT NULL DEFAULT '',
  error_message TEXT NOT NULL DEFAULT '',
  attempt_count INTEGER NOT NULL DEFAULT 0,
  last_job_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  indexed_at TEXT,
  deleted_at TEXT,
  vector_status TEXT NOT NULL DEFAULT 'pending',
  embed_model TEXT NOT NULL DEFAULT '',
  embed_version TEXT NOT NULL DEFAULT '',
  vector_count INTEGER NOT NULL DEFAULT 0,
  vector_error_code TEXT NOT NULL DEFAULT '',
  vector_error_message TEXT NOT NULL DEFAULT '',
  last_embedded_at TEXT,
  parse_progress_json TEXT NOT NULL DEFAULT '{}',
  indexed_batches INTEGER NOT NULL DEFAULT 0
);

INSERT INTO task48_knowledge_documents_v66 (
  id, user_id, file_id, share_id, title, file_name, doc_type, mime_type,
  size_bytes, sha256_hex, page_count, chunk_count, char_count, status,
  error_code, error_message, attempt_count, last_job_id, created_at, updated_at,
  indexed_at, deleted_at, vector_status, embed_model, embed_version, vector_count,
  vector_error_code, vector_error_message, last_embedded_at, parse_progress_json, indexed_batches
)
SELECT
  id, user_id, file_id, share_id, title, file_name, doc_type, mime_type,
  size_bytes, sha256_hex, page_count, chunk_count, char_count, status,
  error_code, error_message, attempt_count, last_job_id, created_at, updated_at,
  indexed_at, deleted_at, vector_status, embed_model, embed_version, vector_count,
  vector_error_code, vector_error_message, last_embedded_at, parse_progress_json, indexed_batches
FROM task48_knowledge_documents;

DROP TABLE task48_knowledge_documents;
ALTER TABLE task48_knowledge_documents_v66 RENAME TO task48_knowledge_documents;

CREATE INDEX IF NOT EXISTS idx_task48_docs_user_active
  ON task48_knowledge_documents(user_id, deleted_at, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_task48_docs_file
  ON task48_knowledge_documents(file_id);

CREATE TABLE task48_knowledge_chunks (
  id TEXT PRIMARY KEY,
  doc_id TEXT NOT NULL REFERENCES task48_knowledge_documents(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  page_number INTEGER NOT NULL DEFAULT 1,
  paragraph_index INTEGER NOT NULL DEFAULT 1,
  section_title TEXT NOT NULL DEFAULT '',
  line_start INTEGER NOT NULL DEFAULT 1,
  line_end INTEGER NOT NULL DEFAULT 1,
  content_text TEXT NOT NULL,
  created_at TEXT NOT NULL,
  vector_id TEXT NOT NULL DEFAULT '',
  embed_model TEXT NOT NULL DEFAULT '',
  embed_version TEXT NOT NULL DEFAULT '',
  text_sha256 TEXT NOT NULL DEFAULT '',
  vector_status TEXT NOT NULL DEFAULT 'pending',
  embedding_b64 TEXT NOT NULL DEFAULT ''
);

INSERT INTO task48_knowledge_chunks (
  id, doc_id, user_id, chunk_index, page_number, paragraph_index,
  section_title, line_start, line_end, content_text, created_at,
  vector_id, embed_model, embed_version, text_sha256, vector_status, embedding_b64
)
SELECT
  id, doc_id, user_id, chunk_index, page_number, paragraph_index,
  section_title, line_start, line_end, content_text, created_at,
  vector_id, embed_model, embed_version, text_sha256, vector_status, embedding_b64
FROM task48_knowledge_chunks_v66_tmp;

DROP TABLE task48_knowledge_chunks_v66_tmp;

CREATE INDEX IF NOT EXISTS idx_task48_chunks_doc
  ON task48_knowledge_chunks(doc_id, chunk_index ASC);

CREATE INDEX IF NOT EXISTS idx_task48_chunks_user_doc
  ON task48_knowledge_chunks(user_id, doc_id);

CREATE INDEX IF NOT EXISTS idx_task48_chunks_vector_lookup
  ON task48_knowledge_chunks(user_id, doc_id, vector_id);

CREATE TABLE task48_knowledge_jobs (
  id TEXT PRIMARY KEY,
  doc_id TEXT NOT NULL REFERENCES task48_knowledge_documents(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('index', 'retry', 'rebuild')),
  status TEXT NOT NULL CHECK (status IN ('running', 'succeeded', 'failed')),
  error_code TEXT NOT NULL DEFAULT '',
  error_message TEXT NOT NULL DEFAULT '',
  duration_ms INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  cursor_json TEXT NOT NULL DEFAULT '{}',
  processed_chunks INTEGER NOT NULL DEFAULT 0
);

INSERT INTO task48_knowledge_jobs (
  id, doc_id, user_id, action, status, error_code, error_message,
  duration_ms, started_at, finished_at, cursor_json, processed_chunks
)
SELECT
  id, doc_id, user_id, action, status, error_code, error_message,
  duration_ms, started_at, finished_at, cursor_json, processed_chunks
FROM task48_knowledge_jobs_v66_tmp;

DROP TABLE task48_knowledge_jobs_v66_tmp;

CREATE INDEX IF NOT EXISTS idx_task48_jobs_user_doc
  ON task48_knowledge_jobs(user_id, doc_id, started_at DESC);

CREATE TRIGGER IF NOT EXISTS task48_mark_docs_deleted_on_user_delete
AFTER UPDATE OF deleted ON task12_users
WHEN NEW.deleted = 1
BEGIN
  INSERT OR IGNORE INTO task48_knowledge_cleanup (
    doc_id, user_id, file_id, share_id, vector_ids_json, vector_count, status, attempts, last_error, deleted_at
  )
  SELECT
    id,
    user_id,
    file_id,
    share_id,
    '[]',
    MAX(chunk_count, vector_count),
    'pending',
    0,
    '',
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  FROM task48_knowledge_documents
  WHERE user_id = NEW.id AND deleted_at IS NULL;

  UPDATE task48_knowledge_documents
  SET status = 'deleted',
      vector_status = 'deleted',
      chunk_count = 0,
      vector_count = 0,
      deleted_at = COALESCE(deleted_at, strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
      updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  WHERE user_id = NEW.id AND deleted_at IS NULL;

  DELETE FROM task48_knowledge_fts WHERE user_id = NEW.id;
  DELETE FROM task48_knowledge_chunks WHERE user_id = NEW.id;
END;

CREATE TABLE IF NOT EXISTS task49_metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO task49_metadata (key, value)
VALUES ('schema_version', '1');

CREATE TABLE IF NOT EXISTS task49_content_packs (
  id TEXT PRIMARY KEY,
  pack_key TEXT NOT NULL,
  version TEXT NOT NULL,
  version_num INTEGER NOT NULL CHECK (version_num >= 1),
  language TEXT NOT NULL CHECK (language IN ('japanese', 'english')),
  level_code TEXT NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  provider TEXT NOT NULL,
  source_url TEXT NOT NULL DEFAULT '',
  license_type TEXT NOT NULL,
  license_notice TEXT NOT NULL,
  commercial_allowed INTEGER NOT NULL DEFAULT 1 CHECK (commercial_allowed IN (0, 1)),
  attribution_required INTEGER NOT NULL DEFAULT 0 CHECK (attribution_required IN (0, 1)),
  redistribution_notes TEXT NOT NULL DEFAULT '',
  content_sha256 TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'archived')),
  pack_json TEXT NOT NULL CHECK (json_valid(pack_json)),
  published_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  created_by TEXT NOT NULL DEFAULT 'system',
  UNIQUE (pack_key, version_num)
);

CREATE INDEX IF NOT EXISTS idx_task49_packs_active
  ON task49_content_packs(status, language, pack_key);

CREATE TABLE IF NOT EXISTS task49_courses (
  id TEXT PRIMARY KEY,
  pack_id TEXT NOT NULL REFERENCES task49_content_packs(id),
  pack_key TEXT NOT NULL,
  version TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('japanese', 'english')),
  category TEXT NOT NULL,
  level_code TEXT NOT NULL,
  level_label TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  target_audience TEXT NOT NULL,
  objectives_json TEXT NOT NULL CHECK (json_valid(objectives_json)),
  prerequisites_json TEXT NOT NULL CHECK (json_valid(prerequisites_json)),
  estimated_minutes INTEGER NOT NULL DEFAULT 120 CHECK (estimated_minutes >= 1),
  unit_count INTEGER NOT NULL DEFAULT 0 CHECK (unit_count >= 0),
  lesson_count INTEGER NOT NULL DEFAULT 0 CHECK (lesson_count >= 0),
  exercise_count INTEGER NOT NULL DEFAULT 0 CHECK (exercise_count >= 0),
  source_summary TEXT NOT NULL,
  license_summary TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_task49_courses_filter
  ON task49_courses(status, language, level_code, sort_order);

CREATE TABLE IF NOT EXISTS task49_units (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES task49_courses(id) ON DELETE CASCADE,
  unit_order INTEGER NOT NULL CHECK (unit_order >= 1),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  objectives_json TEXT NOT NULL CHECK (json_valid(objectives_json)),
  estimated_minutes INTEGER NOT NULL DEFAULT 30 CHECK (estimated_minutes >= 1),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled'))
);

CREATE INDEX IF NOT EXISTS idx_task49_units_course
  ON task49_units(course_id, unit_order ASC);

CREATE TABLE IF NOT EXISTS task49_lessons (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES task49_courses(id) ON DELETE CASCADE,
  unit_id TEXT NOT NULL REFERENCES task49_units(id) ON DELETE CASCADE,
  lesson_order INTEGER NOT NULL CHECK (lesson_order >= 1),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  objectives_json TEXT NOT NULL CHECK (json_valid(objectives_json)),
  prerequisite_lesson_id TEXT NOT NULL DEFAULT '',
  knowledge_ids_json TEXT NOT NULL CHECK (json_valid(knowledge_ids_json)),
  content_blocks_json TEXT NOT NULL CHECK (json_valid(content_blocks_json)),
  review_tasks_json TEXT NOT NULL CHECK (json_valid(review_tasks_json)),
  min_pass_accuracy REAL NOT NULL DEFAULT 0.6 CHECK (min_pass_accuracy >= 0 AND min_pass_accuracy <= 1),
  estimated_minutes INTEGER NOT NULL DEFAULT 15 CHECK (estimated_minutes >= 1),
  pack_version TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled'))
);

CREATE INDEX IF NOT EXISTS idx_task49_lessons_course_unit
  ON task49_lessons(course_id, unit_id, lesson_order ASC);

CREATE TABLE IF NOT EXISTS task49_exercises (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES task49_courses(id) ON DELETE CASCADE,
  unit_id TEXT NOT NULL REFERENCES task49_units(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL REFERENCES task49_lessons(id) ON DELETE CASCADE,
  exercise_order INTEGER NOT NULL CHECK (exercise_order >= 1),
  exercise_type TEXT NOT NULL CHECK (exercise_type IN (
    'single_choice', 'multi_choice', 'fill_blank', 'vocab_match',
    'sentence_order', 'grammar', 'reading', 'listening'
  )),
  difficulty INTEGER NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 5),
  knowledge_id TEXT NOT NULL,
  knowledge_label TEXT NOT NULL,
  prompt TEXT NOT NULL,
  instruction TEXT NOT NULL,
  question_payload_json TEXT NOT NULL CHECK (json_valid(question_payload_json)),
  answer_spec_json TEXT NOT NULL CHECK (json_valid(answer_spec_json)),
  explanation TEXT NOT NULL,
  points INTEGER NOT NULL DEFAULT 10 CHECK (points >= 1),
  pack_version TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled'))
);

CREATE INDEX IF NOT EXISTS idx_task49_exercises_lesson
  ON task49_exercises(lesson_id, exercise_order ASC);

CREATE TABLE IF NOT EXISTS task49_user_enrollments (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL,
  last_lesson_id TEXT NOT NULL DEFAULT '',
  last_unit_id TEXT NOT NULL DEFAULT '',
  completed_lessons_count INTEGER NOT NULL DEFAULT 0 CHECK (completed_lessons_count >= 0),
  total_lessons_snapshot INTEGER NOT NULL DEFAULT 0 CHECK (total_lessons_snapshot >= 0),
  completion_rate REAL NOT NULL DEFAULT 0 CHECK (completion_rate >= 0 AND completion_rate <= 1),
  practice_accuracy REAL NOT NULL DEFAULT 0 CHECK (practice_accuracy >= 0 AND practice_accuracy <= 1),
  started_at TEXT NOT NULL,
  last_studied_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS task49_user_lesson_progress (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  study_read_at TEXT,
  total_exercises INTEGER NOT NULL DEFAULT 0 CHECK (total_exercises >= 0),
  attempted_exercises INTEGER NOT NULL DEFAULT 0 CHECK (attempted_exercises >= 0),
  correct_exercises INTEGER NOT NULL DEFAULT 0 CHECK (correct_exercises >= 0),
  best_accuracy REAL NOT NULL DEFAULT 0 CHECK (best_accuracy >= 0 AND best_accuracy <= 1),
  last_accuracy REAL NOT NULL DEFAULT 0 CHECK (last_accuracy >= 0 AND last_accuracy <= 1),
  completed_at TEXT,
  pack_version_studied TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_task49_lesson_prog_user_course
  ON task49_user_lesson_progress(user_id, course_id, status);

CREATE TABLE IF NOT EXISTS task49_user_exercise_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  attempt_idempotency_key TEXT NOT NULL,
  course_id TEXT NOT NULL,
  unit_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  knowledge_id TEXT NOT NULL,
  exercise_type TEXT NOT NULL,
  submitted_answer_json TEXT NOT NULL,
  correct INTEGER NOT NULL CHECK (correct IN (0, 1)),
  score_awarded INTEGER NOT NULL DEFAULT 0,
  response_ms INTEGER NOT NULL DEFAULT 0 CHECK (response_ms BETWEEN 0 AND 600000),
  pack_version TEXT NOT NULL,
  task26_event_id TEXT NOT NULL DEFAULT '',
  wrong_record_id TEXT NOT NULL DEFAULT '',
  client_device_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE (user_id, attempt_idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_task49_attempts_user_lesson
  ON task49_user_exercise_attempts(user_id, lesson_id, exercise_id, created_at DESC);

CREATE TABLE IF NOT EXISTS task49_pack_audit_logs (
  id TEXT PRIMARY KEY,
  pack_id TEXT NOT NULL,
  pack_key TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('import', 'update', 'disable', 'enable', 'rollback')),
  actor_id TEXT NOT NULL,
  from_version TEXT NOT NULL DEFAULT '',
  to_version TEXT NOT NULL DEFAULT '',
  details_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(details_json)),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_task49_pack_audit_time
  ON task49_pack_audit_logs(created_at DESC);

CREATE TRIGGER IF NOT EXISTS task49_clear_user_data_on_user_delete
AFTER UPDATE OF deleted ON task12_users
WHEN NEW.deleted = 1
BEGIN
  DELETE FROM task49_user_exercise_attempts WHERE user_id = NEW.id;
  DELETE FROM task49_user_lesson_progress WHERE user_id = NEW.id;
  DELETE FROM task49_user_enrollments WHERE user_id = NEW.id;
END;
