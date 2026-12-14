INSERT OR IGNORE INTO task48_metadata (key, value)
VALUES ('capacity_schema_version', '3');

CREATE TABLE IF NOT EXISTS task48_quota_config (
  tier TEXT PRIMARY KEY CHECK (tier IN ('free', 'member_full', 'admin')),
  max_total_bytes INTEGER NOT NULL CHECK (max_total_bytes > 0),
  max_docs INTEGER NOT NULL CHECK (max_docs > 0),
  max_file_bytes INTEGER NOT NULL CHECK (max_file_bytes > 0),
  max_pdf_pages INTEGER NOT NULL CHECK (max_pdf_pages > 0),
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT ''
);

INSERT OR IGNORE INTO task48_quota_config (
  tier, max_total_bytes, max_docs, max_file_bytes, max_pdf_pages, updated_at, updated_by
) VALUES
  ('free', 524288000, 100, 52428800, 500, '2026-12-14T00:00:00Z', 'migration:0065'),
  ('member_full', 5368709120, 1000, 104857600, 1000, '2026-12-14T00:00:00Z', 'migration:0065'),
  ('admin', 21474836480, 5000, 209715200, 2000, '2026-12-14T00:00:00Z', 'migration:0065');

CREATE TABLE IF NOT EXISTS task48_knowledge_upload_reservations (
  session_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  file_id TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'aborted', 'expired')),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_task48_upload_res_user_active
  ON task48_knowledge_upload_reservations(user_id, status, expires_at);

ALTER TABLE task48_knowledge_documents
  ADD COLUMN parse_progress_json TEXT NOT NULL DEFAULT '{}';

ALTER TABLE task48_knowledge_documents
  ADD COLUMN indexed_batches INTEGER NOT NULL DEFAULT 0;

ALTER TABLE task48_knowledge_jobs
  ADD COLUMN cursor_json TEXT NOT NULL DEFAULT '{}';

ALTER TABLE task48_knowledge_jobs
  ADD COLUMN processed_chunks INTEGER NOT NULL DEFAULT 0;

CREATE TRIGGER IF NOT EXISTS task48_clear_upload_reservations_on_user_delete
AFTER UPDATE OF deleted ON task12_users
WHEN NEW.deleted = 1
BEGIN
  DELETE FROM task48_knowledge_upload_reservations WHERE user_id = NEW.id;
END;
