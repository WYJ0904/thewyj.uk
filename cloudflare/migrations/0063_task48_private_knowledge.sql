CREATE TABLE IF NOT EXISTS task48_metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO task48_metadata (key, value)
VALUES ('schema_version', '1');

CREATE TABLE IF NOT EXISTS task48_knowledge_documents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  file_id TEXT NOT NULL,
  share_id TEXT NOT NULL,
  title TEXT NOT NULL,
  file_name TEXT NOT NULL,
  doc_type TEXT NOT NULL CHECK (doc_type IN ('txt', 'md', 'pdf')),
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
  deleted_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_task48_docs_user_active
  ON task48_knowledge_documents(user_id, deleted_at, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_task48_docs_file
  ON task48_knowledge_documents(file_id);

CREATE TABLE IF NOT EXISTS task48_knowledge_chunks (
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
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_task48_chunks_doc
  ON task48_knowledge_chunks(doc_id, chunk_index ASC);

CREATE INDEX IF NOT EXISTS idx_task48_chunks_user_doc
  ON task48_knowledge_chunks(user_id, doc_id);

CREATE VIRTUAL TABLE IF NOT EXISTS task48_knowledge_fts USING fts5(
  chunk_id UNINDEXED,
  doc_id UNINDEXED,
  user_id UNINDEXED,
  title_tokens,
  content_tokens,
  tokenize='unicode61'
);

CREATE TABLE IF NOT EXISTS task48_knowledge_jobs (
  id TEXT PRIMARY KEY,
  doc_id TEXT NOT NULL REFERENCES task48_knowledge_documents(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('index', 'retry', 'rebuild')),
  status TEXT NOT NULL CHECK (status IN ('running', 'succeeded', 'failed')),
  error_code TEXT NOT NULL DEFAULT '',
  error_message TEXT NOT NULL DEFAULT '',
  duration_ms INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL,
  finished_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_task48_jobs_user_doc
  ON task48_knowledge_jobs(user_id, doc_id, started_at DESC);

CREATE TABLE IF NOT EXISTS task48_knowledge_cleanup (
  doc_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  file_id TEXT NOT NULL,
  share_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'retry_pending')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT NOT NULL DEFAULT '',
  deleted_at TEXT NOT NULL,
  cleaned_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_task48_cleanup_status
  ON task48_knowledge_cleanup(status, deleted_at);

CREATE TRIGGER IF NOT EXISTS task48_mark_docs_deleted_on_user_delete
AFTER UPDATE OF deleted ON task12_users
WHEN NEW.deleted = 1
BEGIN
  INSERT OR IGNORE INTO task48_knowledge_cleanup (
    doc_id, user_id, file_id, share_id, status, attempts, last_error, deleted_at
  )
  SELECT id, user_id, file_id, share_id, 'pending', 0, '', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  FROM task48_knowledge_documents
  WHERE user_id = NEW.id AND deleted_at IS NULL;
  UPDATE task48_knowledge_documents
  SET status = 'deleted',
      chunk_count = 0,
      deleted_at = COALESCE(deleted_at, strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
      updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  WHERE user_id = NEW.id AND deleted_at IS NULL;
  DELETE FROM task48_knowledge_fts WHERE user_id = NEW.id;
  DELETE FROM task48_knowledge_chunks WHERE user_id = NEW.id;
END;
