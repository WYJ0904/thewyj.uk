CREATE TABLE IF NOT EXISTS task80_jobs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  operation_id TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('english', 'japanese')),
  mode TEXT NOT NULL CHECK (mode IN ('ai', 'rule')),
  model TEXT NOT NULL DEFAULT '',
  options_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(options_json)),
  scope_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(scope_json)),
  quote_json TEXT CHECK (quote_json IS NULL OR json_valid(quote_json)),
  status TEXT NOT NULL CHECK (status IN ('quoted', 'running', 'completed', 'partial', 'failed', 'cancelling', 'cancelled', 'needs_reconcile', 'expired')),
  draft_id TEXT,
  total_batches INTEGER NOT NULL DEFAULT 0 CHECK (total_batches >= 0),
  completed_batches INTEGER NOT NULL DEFAULT 0 CHECK (completed_batches >= 0),
  failed_batches INTEGER NOT NULL DEFAULT 0 CHECK (failed_batches >= 0),
  billing_summary_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(billing_summary_json)),
  quality_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(quality_json)),
  error_code TEXT NOT NULL DEFAULT '',
  cancelled_at INTEGER,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (user_id, operation_id)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task80_jobs_user_created ON task80_jobs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_task80_jobs_status ON task80_jobs(status, updated_at);

CREATE TABLE IF NOT EXISTS task80_job_batches (
  job_id TEXT NOT NULL REFERENCES task80_jobs(id) ON DELETE CASCADE,
  batch_index INTEGER NOT NULL CHECK (batch_index >= 0),
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  doc_refs_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(doc_refs_json)),
  status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled', 'needs_reconcile')),
  ai_operation_id TEXT,
  cache_key TEXT,
  cache_hit INTEGER NOT NULL DEFAULT 0 CHECK (cache_hit IN (0, 1)),
  input_tokens INTEGER NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens INTEGER NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  allowance_micros INTEGER NOT NULL DEFAULT 0 CHECK (allowance_micros >= 0),
  consumed_micros INTEGER NOT NULL DEFAULT 0 CHECK (consumed_micros >= 0),
  paid_micros INTEGER NOT NULL DEFAULT 0 CHECK (paid_micros >= 0),
  gift_micros INTEGER NOT NULL DEFAULT 0 CHECK (gift_micros >= 0),
  supplier_usd_micros INTEGER CHECK (supplier_usd_micros IS NULL OR supplier_usd_micros >= 0),
  card_count INTEGER NOT NULL DEFAULT 0 CHECK (card_count >= 0),
  error_code TEXT NOT NULL DEFAULT '',
  started_at INTEGER,
  finished_at INTEGER,
  PRIMARY KEY (job_id, batch_index)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task80_batches_user ON task80_job_batches(user_id, status);

CREATE TABLE IF NOT EXISTS task80_drafts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  job_id TEXT REFERENCES task80_jobs(id) ON DELETE SET NULL,
  language TEXT NOT NULL CHECK (language IN ('english', 'japanese')),
  title TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('active', 'committed', 'deleted', 'expired')),
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
  card_count INTEGER NOT NULL DEFAULT 0 CHECK (card_count >= 0),
  max_cards INTEGER NOT NULL DEFAULT 200 CHECK (max_cards > 0),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task80_drafts_user_active ON task80_drafts(user_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_task80_drafts_expires ON task80_drafts(expires_at) WHERE status = 'active';

CREATE TABLE IF NOT EXISTS task80_draft_cards (
  draft_id TEXT NOT NULL REFERENCES task80_drafts(id) ON DELETE CASCADE,
  card_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  doc_id TEXT NOT NULL,
  chunk_id TEXT NOT NULL,
  doc_version TEXT NOT NULL DEFAULT '',
  origin_kind TEXT NOT NULL CHECK (origin_kind IN ('word', 'concept', 'qa', 'exercise', 'grammar', 'example')),
  kind TEXT NOT NULL CHECK (kind IN ('word', 'concept', 'qa', 'exercise', 'grammar', 'example')),
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  origin_front TEXT NOT NULL,
  origin_back TEXT NOT NULL,
  edited INTEGER NOT NULL DEFAULT 0 CHECK (edited IN (0, 1)),
  source_quote TEXT NOT NULL DEFAULT '',
  source_quote_hash TEXT NOT NULL DEFAULT '',
  source_status TEXT NOT NULL DEFAULT 'available' CHECK (source_status IN ('available', 'stale_version', 'deleted', 'unavailable')),
  page_number INTEGER NOT NULL DEFAULT 1,
  section_title TEXT NOT NULL DEFAULT '',
  paragraph_index INTEGER NOT NULL DEFAULT 1,
  line_start INTEGER NOT NULL DEFAULT 1,
  line_end INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  selected INTEGER NOT NULL DEFAULT 1 CHECK (selected IN (0, 1)),
  removed INTEGER NOT NULL DEFAULT 0 CHECK (removed IN (0, 1)),
  removed_at INTEGER,
  duplicate_of TEXT,
  existing_card_id TEXT,
  similarity_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(similarity_json)),
  commit_status TEXT NOT NULL DEFAULT 'pending' CHECK (commit_status IN ('pending', 'committed', 'skipped_duplicate', 'failed')),
  committed_card_id TEXT,
  commit_error TEXT NOT NULL DEFAULT '',
  source_mode TEXT NOT NULL DEFAULT 'ai' CHECK (source_mode IN ('ai', 'rule')),
  card_revision INTEGER NOT NULL DEFAULT 0 CHECK (card_revision >= 0),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (draft_id, card_id)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task80_draft_cards_order ON task80_draft_cards(draft_id, removed, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_task80_draft_cards_doc ON task80_draft_cards(doc_id, chunk_id);
CREATE INDEX IF NOT EXISTS idx_task80_draft_cards_user ON task80_draft_cards(user_id, draft_id);

CREATE TABLE IF NOT EXISTS task80_commit_ops (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  draft_id TEXT NOT NULL REFERENCES task80_drafts(id) ON DELETE CASCADE,
  operation_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('processing', 'completed', 'partial', 'failed')),
  requested_card_ids_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(requested_card_ids_json)),
  results_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(results_json)),
  added_count INTEGER NOT NULL DEFAULT 0 CHECK (added_count >= 0),
  skipped_duplicate_count INTEGER NOT NULL DEFAULT 0 CHECK (skipped_duplicate_count >= 0),
  failed_count INTEGER NOT NULL DEFAULT 0 CHECK (failed_count >= 0),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (user_id, operation_id)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task80_commit_ops_user ON task80_commit_ops(user_id, draft_id, created_at DESC);

CREATE TABLE IF NOT EXISTS task80_generation_cache (
  cache_key TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  model TEXT NOT NULL,
  source_version_hash TEXT NOT NULL,
  options_hash TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('english', 'japanese')),
  payload_json TEXT NOT NULL CHECK (json_valid(payload_json)),
  input_tokens INTEGER NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens INTEGER NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task80_cache_user_exp ON task80_generation_cache(user_id, expires_at);

CREATE TABLE IF NOT EXISTS task80_cache_docs (
  cache_key TEXT NOT NULL REFERENCES task80_generation_cache(cache_key) ON DELETE CASCADE,
  doc_id TEXT NOT NULL,
  PRIMARY KEY (cache_key, doc_id)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task80_cache_docs_doc ON task80_cache_docs(doc_id);

CREATE TABLE IF NOT EXISTS task80_learning_history (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK (language IN ('english', 'japanese')),
  card_id TEXT NOT NULL,
  doc_id TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('word', 'concept', 'qa', 'exercise', 'grammar', 'example')),
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  score REAL NOT NULL DEFAULT 0,
  state TEXT NOT NULL DEFAULT 'new',
  source_available INTEGER NOT NULL DEFAULT 1 CHECK (source_available IN (0, 1)),
  last_reviewed_at TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, language, card_id)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task80_history_user_lang ON task80_learning_history(user_id, language, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_task80_history_doc ON task80_learning_history(doc_id) WHERE doc_id IS NOT NULL;

CREATE TRIGGER IF NOT EXISTS task80_scrub_draft_on_doc_delete
AFTER UPDATE OF deleted_at, status ON task48_knowledge_documents
WHEN NEW.deleted_at IS NOT NULL OR NEW.status = 'deleted'
BEGIN
  UPDATE task80_draft_cards
  SET source_quote = '',
      section_title = '',
      source_status = 'deleted',
      updated_at = CAST(unixepoch('now') * 1000 AS INTEGER)
  WHERE doc_id = NEW.id;
  DELETE FROM task80_generation_cache
  WHERE cache_key IN (SELECT cache_key FROM task80_cache_docs WHERE doc_id = NEW.id);
  UPDATE task80_learning_history
  SET source_available = 0,
      doc_id = NULL,
      updated_at = CAST(unixepoch('now') * 1000 AS INTEGER)
  WHERE doc_id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS task80_scrub_draft_on_chunk_delete
AFTER DELETE ON task48_knowledge_chunks
BEGIN
  UPDATE task80_draft_cards
  SET source_quote = '',
      source_status = 'stale_version',
      updated_at = CAST(unixepoch('now') * 1000 AS INTEGER)
  WHERE chunk_id = OLD.id AND source_status != 'deleted';
  UPDATE task80_draft_cards
  SET source_quote = '',
      updated_at = CAST(unixepoch('now') * 1000 AS INTEGER)
  WHERE chunk_id = OLD.id AND source_status = 'deleted';
  DELETE FROM task80_generation_cache
  WHERE cache_key IN (SELECT cache_key FROM task80_cache_docs WHERE doc_id = OLD.doc_id);
END;

CREATE TRIGGER IF NOT EXISTS task80_scrub_draft_on_doc_update
AFTER UPDATE OF sha256_hex, last_job_id ON task48_knowledge_documents
WHEN (NEW.sha256_hex != OLD.sha256_hex OR NEW.last_job_id != OLD.last_job_id) AND NEW.deleted_at IS NULL AND NEW.status != 'deleted'
BEGIN
  DELETE FROM task80_generation_cache
  WHERE cache_key IN (SELECT cache_key FROM task80_cache_docs WHERE doc_id = NEW.id);
END;

CREATE TRIGGER IF NOT EXISTS task80_purge_on_user_delete
AFTER UPDATE OF deleted ON task12_users
WHEN NEW.deleted = 1
BEGIN
  DELETE FROM task80_generation_cache WHERE user_id = NEW.id;
  DELETE FROM task80_draft_cards WHERE user_id = NEW.id;
  DELETE FROM task80_commit_ops WHERE user_id = NEW.id;
  DELETE FROM task80_drafts WHERE user_id = NEW.id;
  DELETE FROM task80_job_batches WHERE user_id = NEW.id;
  DELETE FROM task80_jobs WHERE user_id = NEW.id;
  DELETE FROM task80_learning_history WHERE user_id = NEW.id;
END;
