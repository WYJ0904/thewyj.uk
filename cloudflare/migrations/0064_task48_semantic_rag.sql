INSERT OR IGNORE INTO task48_metadata (key, value)
VALUES ('rag_schema_version', '2');

ALTER TABLE task48_knowledge_documents
  ADD COLUMN vector_status TEXT NOT NULL DEFAULT 'pending';

ALTER TABLE task48_knowledge_documents
  ADD COLUMN embed_model TEXT NOT NULL DEFAULT '';

ALTER TABLE task48_knowledge_documents
  ADD COLUMN embed_version TEXT NOT NULL DEFAULT '';

ALTER TABLE task48_knowledge_documents
  ADD COLUMN vector_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE task48_knowledge_documents
  ADD COLUMN vector_error_code TEXT NOT NULL DEFAULT '';

ALTER TABLE task48_knowledge_documents
  ADD COLUMN vector_error_message TEXT NOT NULL DEFAULT '';

ALTER TABLE task48_knowledge_documents
  ADD COLUMN last_embedded_at TEXT;

ALTER TABLE task48_knowledge_chunks
  ADD COLUMN vector_id TEXT NOT NULL DEFAULT '';

ALTER TABLE task48_knowledge_chunks
  ADD COLUMN embed_model TEXT NOT NULL DEFAULT '';

ALTER TABLE task48_knowledge_chunks
  ADD COLUMN embed_version TEXT NOT NULL DEFAULT '';

ALTER TABLE task48_knowledge_chunks
  ADD COLUMN text_sha256 TEXT NOT NULL DEFAULT '';

ALTER TABLE task48_knowledge_chunks
  ADD COLUMN vector_status TEXT NOT NULL DEFAULT 'pending';

ALTER TABLE task48_knowledge_chunks
  ADD COLUMN embedding_b64 TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_task48_chunks_vector_lookup
  ON task48_knowledge_chunks(user_id, doc_id, vector_id);

ALTER TABLE task48_knowledge_cleanup
  ADD COLUMN vector_ids_json TEXT NOT NULL DEFAULT '[]';

ALTER TABLE task48_knowledge_cleanup
  ADD COLUMN vector_count INTEGER NOT NULL DEFAULT 0;

DROP TRIGGER IF EXISTS task48_mark_docs_deleted_on_user_delete;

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

CREATE TABLE IF NOT EXISTS task48_knowledge_qa_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  scope_mode TEXT NOT NULL CHECK (scope_mode IN ('all', 'single', 'selected')),
  scope_doc_ids_json TEXT NOT NULL DEFAULT '[]',
  title TEXT NOT NULL DEFAULT '',
  message_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_task48_qa_sessions_user
  ON task48_knowledge_qa_sessions(user_id, deleted_at, updated_at DESC);

CREATE TABLE IF NOT EXISTS task48_knowledge_qa_messages (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES task48_knowledge_qa_sessions(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  turn_index INTEGER NOT NULL CHECK (turn_index >= 1),
  question_text TEXT NOT NULL,
  answer_text TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('completed', 'insufficient_evidence', 'refused_injection', 'cancelled', 'failed')),
  insufficient_evidence INTEGER NOT NULL DEFAULT 0 CHECK (insufficient_evidence IN (0, 1)),
  retrieval_mode TEXT NOT NULL DEFAULT 'hybrid',
  model_used TEXT NOT NULL DEFAULT '',
  prompt_tokens INTEGER NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
  completion_tokens INTEGER NOT NULL DEFAULT 0 CHECK (completion_tokens >= 0),
  search_latency_ms INTEGER NOT NULL DEFAULT 0 CHECK (search_latency_ms >= 0),
  generation_latency_ms INTEGER NOT NULL DEFAULT 0 CHECK (generation_latency_ms >= 0),
  citations_json TEXT NOT NULL DEFAULT '[]',
  error_code TEXT NOT NULL DEFAULT '',
  request_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_task48_qa_messages_session
  ON task48_knowledge_qa_messages(user_id, session_id, turn_index ASC);

CREATE INDEX IF NOT EXISTS idx_task48_qa_messages_req
  ON task48_knowledge_qa_messages(user_id, request_id);

CREATE TABLE IF NOT EXISTS task48_knowledge_ai_budgets (
  period_key TEXT NOT NULL,
  scope_key TEXT NOT NULL,
  embed_calls INTEGER NOT NULL DEFAULT 0 CHECK (embed_calls >= 0),
  embed_chunks INTEGER NOT NULL DEFAULT 0 CHECK (embed_chunks >= 0),
  rag_calls INTEGER NOT NULL DEFAULT 0 CHECK (rag_calls >= 0),
  input_tokens INTEGER NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens INTEGER NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (period_key, scope_key)
);
