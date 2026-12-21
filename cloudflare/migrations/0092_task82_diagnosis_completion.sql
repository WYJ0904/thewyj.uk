/* Task82 Learning Diagnosis & Personalized Remediation Completion.
   Migration 0092 — reserved after origin/main 0090_task72_interval_sources.sql
   and avoiding 0091_v70_admin_backend_completion.sql (PR #302 / #303).
   Additive only: preserves 0082_learning_diagnosis.sql, 0085_task82_actions.sql,
   Task26 immutable events, Task68/69/70 ledgers, and Task71/72 storage views. */

CREATE TABLE IF NOT EXISTS task82_report_meta (
  report_id INTEGER PRIMARY KEY REFERENCES task82_reports(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK(language IN ('english', 'japanese')),
  window_days INTEGER,
  window_from TEXT,
  window_to TEXT,
  skill_filter TEXT,
  target_level TEXT,
  data_digest TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision >= 1),
  expires_at INTEGER,
  compared_report_id INTEGER REFERENCES task82_reports(id) ON DELETE SET NULL,
  request_key TEXT,
  quote_id TEXT,
  cache_hit INTEGER NOT NULL DEFAULT 0 CHECK(cache_hit IN (0, 1)),
  billing_summary_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(billing_summary_json)),
  ai_validation_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(ai_validation_json)),
  source_revoked_at INTEGER,
  updated_at INTEGER NOT NULL
) STRICT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_task82_report_meta_req
  ON task82_report_meta(user_id, request_key)
  WHERE request_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_task82_report_meta_owner_exp
  ON task82_report_meta(user_id, language, expires_at);

CREATE TABLE IF NOT EXISTS task82_quotes (
  id TEXT PRIMARY KEY CHECK(length(id) BETWEEN 8 AND 96),
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK(language IN ('english', 'japanese')),
  locale TEXT NOT NULL CHECK(locale IN ('zh-CN', 'en', 'ja')),
  model TEXT NOT NULL,
  window_days INTEGER,
  window_from TEXT,
  window_to TEXT,
  skill_filter TEXT,
  target_level TEXT,
  data_digest TEXT NOT NULL,
  cursor INTEGER NOT NULL DEFAULT 0 CHECK(cursor >= 0),
  snapshot_json TEXT NOT NULL CHECK(json_valid(snapshot_json)),
  quote_json TEXT NOT NULL CHECK(json_valid(quote_json)),
  cache_hit INTEGER NOT NULL DEFAULT 0 CHECK(cache_hit IN (0, 1)),
  cache_key TEXT,
  status TEXT NOT NULL CHECK(status IN ('quoted', 'consumed', 'expired', 'cancelled')),
  report_id INTEGER REFERENCES task82_reports(id) ON DELETE SET NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task82_quotes_owner_status
  ON task82_quotes(user_id, status, expires_at);

CREATE TABLE IF NOT EXISTS task82_ai_cache (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  cache_key TEXT NOT NULL CHECK(length(cache_key) = 64),
  language TEXT NOT NULL CHECK(language IN ('english', 'japanese')),
  locale TEXT NOT NULL CHECK(locale IN ('zh-CN', 'en', 'ja')),
  model TEXT NOT NULL,
  data_digest TEXT NOT NULL,
  report_text TEXT NOT NULL,
  structured_json TEXT NOT NULL CHECK(json_valid(structured_json)),
  original_operation_id TEXT NOT NULL DEFAULT '',
  input_tokens INTEGER NOT NULL DEFAULT 0 CHECK(input_tokens >= 0),
  output_tokens INTEGER NOT NULL DEFAULT 0 CHECK(output_tokens >= 0),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY(user_id, cache_key)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task82_ai_cache_expiry
  ON task82_ai_cache(user_id, expires_at);

CREATE TABLE IF NOT EXISTS task82_cache_sources (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  cache_key TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK(source_type IN ('knowledge_doc', 'task49_course', 'task26_topic', 'wrong_book', 'task81_session')),
  source_id TEXT NOT NULL,
  PRIMARY KEY(user_id, cache_key, source_type, source_id),
  FOREIGN KEY(user_id, cache_key) REFERENCES task82_ai_cache(user_id, cache_key) ON DELETE CASCADE
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task82_cache_sources_lookup
  ON task82_cache_sources(source_type, source_id);

CREATE TABLE IF NOT EXISTS task82_report_sources (
  report_id INTEGER NOT NULL REFERENCES task82_reports(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL CHECK(source_type IN ('knowledge_doc', 'task49_course', 'task26_topic', 'wrong_book', 'task80_card', 'task81_session')),
  source_id TEXT NOT NULL,
  revoked_at INTEGER,
  revocation_reason TEXT NOT NULL DEFAULT '',
  PRIMARY KEY(report_id, source_type, source_id)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task82_report_sources_lookup
  ON task82_report_sources(source_type, source_id, user_id);

CREATE TABLE IF NOT EXISTS task82_plans (
  id TEXT PRIMARY KEY CHECK(length(id) BETWEEN 8 AND 96),
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK(language IN ('english', 'japanese')),
  report_id INTEGER REFERENCES task82_reports(id) ON DELETE SET NULL,
  operation_id TEXT,
  plan_key TEXT NOT NULL,
  title TEXT NOT NULL,
  target_level TEXT,
  status TEXT NOT NULL CHECK(status IN ('preview', 'active', 'completed', 'rejected', 'cancelled', 'superseded')),
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision >= 1),
  baseline_snapshot_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(baseline_snapshot_json)),
  notes TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  confirmed_at INTEGER,
  completed_at INTEGER,
  cancelled_at INTEGER
) STRICT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_task82_plans_user_op
  ON task82_plans(user_id, operation_id)
  WHERE operation_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_task82_plans_active_key
  ON task82_plans(user_id, language, plan_key)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_task82_plans_owner_lang
  ON task82_plans(user_id, language, status, updated_at DESC);

CREATE TABLE IF NOT EXISTS task82_plan_items (
  id TEXT PRIMARY KEY CHECK(length(id) BETWEEN 8 AND 96),
  plan_id TEXT NOT NULL REFERENCES task82_plans(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK(language IN ('english', 'japanese')),
  skill TEXT NOT NULL CHECK(skill IN ('vocabulary', 'grammar', 'reading', 'listening', 'speaking', 'writing')),
  item_type TEXT NOT NULL CHECK(item_type IN ('task26_topic', 'task49_lesson', 'vocab_review', 'wrong_book', 'task80_flashcard', 'task81_practice')),
  source_id TEXT NOT NULL,
  source_doc_id TEXT,
  source_ref_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(source_ref_json)),
  title TEXT NOT NULL,
  reason TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 50 CHECK(priority BETWEEN 0 AND 100),
  status TEXT NOT NULL CHECK(status IN ('pending', 'in_progress', 'completed', 'skipped', 'source_deleted', 'access_revoked')),
  target_count INTEGER NOT NULL DEFAULT 1 CHECK(target_count BETWEEN 1 AND 500),
  completed_count INTEGER NOT NULL DEFAULT 0 CHECK(completed_count >= 0),
  task26_action_id INTEGER REFERENCES task82_actions(id) ON DELETE SET NULL,
  baseline_metric_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(baseline_metric_json)),
  after_metric_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(after_metric_json)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER,
  UNIQUE(plan_id, item_type, source_id)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task82_plan_items_owner
  ON task82_plan_items(user_id, language, status);

CREATE INDEX IF NOT EXISTS idx_task82_plan_items_doc
  ON task82_plan_items(source_doc_id)
  WHERE source_doc_id IS NOT NULL;

/* When a Task48 knowledge document is deleted, revoke all dependent Task82
   report references, invalidate per-user cache entries, and mark active
   flashcard remediation items without erasing completed study history. */
CREATE TRIGGER IF NOT EXISTS task82_revoke_on_doc_delete
AFTER UPDATE OF deleted_at, status ON task48_knowledge_documents
WHEN NEW.deleted_at IS NOT NULL OR NEW.status = 'deleted'
BEGIN
  UPDATE task82_report_sources
  SET revoked_at = COALESCE(revoked_at, CAST(unixepoch('now') * 1000 AS INTEGER)),
      revocation_reason = 'source_document_deleted'
  WHERE source_type = 'knowledge_doc' AND source_id = NEW.id;

  UPDATE task82_report_meta
  SET source_revoked_at = COALESCE(source_revoked_at, CAST(unixepoch('now') * 1000 AS INTEGER)),
      updated_at = CAST(unixepoch('now') * 1000 AS INTEGER)
  WHERE report_id IN (
    SELECT report_id FROM task82_report_sources
    WHERE source_type = 'knowledge_doc' AND source_id = NEW.id
  );

  DELETE FROM task82_ai_cache
  WHERE (user_id, cache_key) IN (
    SELECT user_id, cache_key FROM task82_cache_sources
    WHERE source_type = 'knowledge_doc' AND source_id = NEW.id
  );

  UPDATE task82_plan_items
  SET status = 'source_deleted',
      source_ref_json = '{}',
      updated_at = CAST(unixepoch('now') * 1000 AS INTEGER)
  WHERE source_doc_id = NEW.id AND status IN ('pending', 'in_progress');

  UPDATE task82_plan_items
  SET source_ref_json = '{}',
      source_doc_id = NULL,
      updated_at = CAST(unixepoch('now') * 1000 AS INTEGER)
  WHERE source_doc_id = NEW.id AND status IN ('completed', 'skipped');
END;

/* Task73 account deletion linkage: wipe personal diagnosis artifacts while
   preserving Task68/69/70 financial ledgers. */
CREATE TRIGGER IF NOT EXISTS task82_purge_on_user_delete
AFTER UPDATE OF deleted ON task12_users
WHEN NEW.deleted = 1
BEGIN
  DELETE FROM task82_ai_cache WHERE user_id = NEW.id;
  DELETE FROM task82_quotes WHERE user_id = NEW.id;
  DELETE FROM task82_plan_items WHERE user_id = NEW.id;
  DELETE FROM task82_plans WHERE user_id = NEW.id;
  DELETE FROM task82_report_sources WHERE user_id = NEW.id;
  DELETE FROM task82_report_meta WHERE user_id = NEW.id;
  DELETE FROM task82_reports WHERE user_id = NEW.id;
END;
