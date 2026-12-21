/* Task83 Web Clipper & Finance Import Completion
   Migration number: 0095 (0090=task72, 0091=admin, 0092=protection-terms, 0093=task81, 0094=task82)
   Strictly additive; preserves 0084_task83_clip_notes.sql and all historical tables. */

INSERT OR IGNORE INTO task48_metadata (key, value)
VALUES ('task83_clips_schema_version', '1');

/* ==================== Task83-A: Web Clipper Registry, Versions & Sync ==================== */

CREATE TABLE IF NOT EXISTS task83_clips (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  doc_id TEXT REFERENCES task48_knowledge_documents(id) ON DELETE SET NULL,
  idempotency_key TEXT NOT NULL,
  device_id TEXT NOT NULL DEFAULT '',
  source_type TEXT NOT NULL DEFAULT 'manual' CHECK (source_type IN ('bookmarklet', 'share_target', 'manual')),
  title TEXT NOT NULL DEFAULT '' CHECK (length(title) <= 200),
  canonical_url TEXT NOT NULL DEFAULT '' CHECK (length(canonical_url) <= 2048),
  url_hash TEXT NOT NULL DEFAULT '',
  content_sha256 TEXT NOT NULL DEFAULT '',
  version_number INTEGER NOT NULL DEFAULT 1 CHECK (version_number >= 1),
  parent_clip_id TEXT,
  selection_excerpt TEXT NOT NULL DEFAULT '' CHECK (length(selection_excerpt) <= 10000),
  has_image INTEGER NOT NULL DEFAULT 0 CHECK (has_image IN (0, 1)),
  mime_type TEXT NOT NULL DEFAULT 'text/plain' CHECK (length(mime_type) <= 160),
  size_bytes INTEGER NOT NULL DEFAULT 0 CHECK (size_bytes >= 0),
  upload_session_id TEXT NOT NULL DEFAULT '',
  file_id TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags_json)),
  category TEXT NOT NULL DEFAULT '' CHECK (length(category) <= 64),
  favorite INTEGER NOT NULL DEFAULT 0 CHECK (favorite IN (0, 1)),
  archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
  reading_progress INTEGER NOT NULL DEFAULT 0 CHECK (reading_progress BETWEEN 0 AND 100),
  last_chunk_id TEXT NOT NULL DEFAULT '',
  last_read_at TEXT,
  status TEXT NOT NULL DEFAULT 'pending_upload' CHECK (status IN ('pending_upload', 'active', 'deleted')),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
  sync_version INTEGER NOT NULL DEFAULT 0 CHECK (sync_version >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  UNIQUE (user_id, idempotency_key)
) STRICT;

/* Prevent cross-device concurrent duplicate clips for the same canonical URL + content digest.
   Same URL with different content_sha256 is permitted and recorded as a new version_number. */
CREATE UNIQUE INDEX IF NOT EXISTS idx_task83_clips_active_digest
  ON task83_clips(user_id, url_hash, content_sha256)
  WHERE status = 'active' AND content_sha256 != '';

CREATE INDEX IF NOT EXISTS idx_task83_clips_user_updated
  ON task83_clips(user_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_task83_clips_user_url_ver
  ON task83_clips(user_id, url_hash, version_number DESC)
  WHERE url_hash != '';

CREATE INDEX IF NOT EXISTS idx_task83_clips_user_doc
  ON task83_clips(user_id, doc_id)
  WHERE doc_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS task83_clip_annotations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  clip_id TEXT NOT NULL REFERENCES task83_clips(id) ON DELETE CASCADE,
  doc_id TEXT,
  chunk_id TEXT NOT NULL DEFAULT '',
  quote_text TEXT NOT NULL DEFAULT '' CHECK (length(quote_text) <= 2000),
  note_body TEXT NOT NULL DEFAULT '' CHECK (length(note_body) <= 4000),
  color TEXT NOT NULL DEFAULT 'yellow' CHECK (color IN ('yellow', 'green', 'blue', 'pink', 'purple')),
  char_start INTEGER NOT NULL DEFAULT 0 CHECK (char_start >= 0),
  char_end INTEGER NOT NULL DEFAULT 0 CHECK (char_end >= 0),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
  sync_version INTEGER NOT NULL DEFAULT 0 CHECK (sync_version >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'deleted')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task83_annotations_clip
  ON task83_clip_annotations(user_id, clip_id, status, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_task83_annotations_doc
  ON task83_clip_annotations(user_id, doc_id)
  WHERE doc_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS task83_clip_sync_state (
  user_id TEXT PRIMARY KEY REFERENCES task12_users(id) ON DELETE CASCADE,
  server_version INTEGER NOT NULL DEFAULT 0 CHECK (server_version >= 0),
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS task83_clip_sync_changes (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  version INTEGER NOT NULL CHECK (version >= 1),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('clip', 'note', 'annotation')),
  entity_id TEXT NOT NULL,
  doc_id TEXT NOT NULL DEFAULT '',
  operation TEXT NOT NULL CHECK (operation IN ('upsert', 'delete')),
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
  payload_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(payload_json)),
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, version)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task83_sync_changes_user_doc
  ON task83_clip_sync_changes(user_id, doc_id, version DESC);

CREATE TABLE IF NOT EXISTS task83_clip_sync_operations (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  operation_id TEXT NOT NULL,
  device_id TEXT NOT NULL DEFAULT '',
  payload_digest TEXT NOT NULL,
  result_version INTEGER NOT NULL DEFAULT 0 CHECK (result_version >= 0),
  result_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(result_json)),
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, operation_id)
) STRICT;

/* When a Task48 document is soft-deleted, scrub clip excerpt & annotation content,
   mark the clip deleted, and emit deletion tombstones into task83_clip_sync_changes. */
CREATE TRIGGER IF NOT EXISTS task83_cascade_clip_on_doc_delete
AFTER UPDATE OF deleted_at, status ON task48_knowledge_documents
WHEN NEW.deleted_at IS NOT NULL OR NEW.status = 'deleted'
BEGIN
  INSERT INTO task83_clip_sync_state (user_id, server_version, updated_at)
  VALUES (NEW.user_id, 0, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
  ON CONFLICT(user_id) DO NOTHING;

  UPDATE task83_clip_sync_state
  SET server_version = server_version + 1,
      updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  WHERE user_id = NEW.user_id
    AND EXISTS (SELECT 1 FROM task83_clips WHERE user_id = NEW.user_id AND doc_id = NEW.id AND status != 'deleted');

  INSERT INTO task83_clip_sync_changes (
    user_id, version, entity_type, entity_id, doc_id, operation, revision, payload_json, created_at
  )
  SELECT
    NEW.user_id,
    (SELECT server_version FROM task83_clip_sync_state WHERE user_id = NEW.user_id),
    'clip',
    c.id,
    NEW.id,
    'delete',
    c.revision + 1,
    json_object('id', c.id, 'doc_id', NEW.id, 'status', 'deleted', 'reason', 'source_deleted'),
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  FROM task83_clips c
  WHERE c.user_id = NEW.user_id AND c.doc_id = NEW.id AND c.status != 'deleted'
  LIMIT 1;

  UPDATE task83_clips
  SET status = 'deleted',
      selection_excerpt = '',
      canonical_url = '',
      tags_json = '[]',
      category = '',
      revision = revision + 1,
      sync_version = COALESCE((SELECT server_version FROM task83_clip_sync_state WHERE user_id = NEW.user_id), sync_version),
      deleted_at = COALESCE(deleted_at, strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
      updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  WHERE user_id = NEW.user_id AND doc_id = NEW.id AND status != 'deleted';

  UPDATE task83_clip_annotations
  SET status = 'deleted',
      quote_text = '',
      note_body = '',
      revision = revision + 1,
      deleted_at = COALESCE(deleted_at, strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
      updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  WHERE user_id = NEW.user_id AND doc_id = NEW.id AND status != 'deleted';
END;

/* ==================== Task83-B: Finance Import Batches, Rules & Receipt Cache ==================== */

CREATE TABLE IF NOT EXISTS task83b_import_batches (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL,
  device_id TEXT NOT NULL DEFAULT '',
  source_format TEXT NOT NULL CHECK (source_format IN ('wechat_csv', 'alipay_csv', 'generic_csv', 'receipt_image')),
  file_name_label TEXT NOT NULL DEFAULT '' CHECK (length(file_name_label) <= 140),
  file_sha256 TEXT NOT NULL DEFAULT '',
  timezone TEXT NOT NULL DEFAULT 'UTC' CHECK (length(timezone) <= 64),
  default_currency TEXT NOT NULL DEFAULT '' CHECK (length(default_currency) <= 3),
  status TEXT NOT NULL DEFAULT 'preview' CHECK (status IN ('preview', 'committing', 'committed', 'partial', 'cancelled', 'undone')),
  total_rows INTEGER NOT NULL DEFAULT 0 CHECK (total_rows >= 0),
  ready_rows INTEGER NOT NULL DEFAULT 0 CHECK (ready_rows >= 0),
  duplicate_rows INTEGER NOT NULL DEFAULT 0 CHECK (duplicate_rows >= 0),
  suspected_rows INTEGER NOT NULL DEFAULT 0 CHECK (suspected_rows >= 0),
  invalid_rows INTEGER NOT NULL DEFAULT 0 CHECK (invalid_rows >= 0),
  excluded_rows INTEGER NOT NULL DEFAULT 0 CHECK (excluded_rows >= 0),
  committed_rows INTEGER NOT NULL DEFAULT 0 CHECK (committed_rows >= 0),
  failed_rows INTEGER NOT NULL DEFAULT 0 CHECK (failed_rows >= 0),
  undone_rows INTEGER NOT NULL DEFAULT 0 CHECK (undone_rows >= 0),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
  commit_operation_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  committed_at TEXT,
  undone_at TEXT,
  UNIQUE (user_id, idempotency_key)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task83b_batches_user_created
  ON task83b_import_batches(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS task83b_import_rows (
  batch_id TEXT NOT NULL REFERENCES task83b_import_batches(id) ON DELETE CASCADE,
  row_index INTEGER NOT NULL CHECK (row_index >= 0),
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  record_number INTEGER NOT NULL DEFAULT 1 CHECK (record_number >= 1),
  source_key_hash TEXT NOT NULL DEFAULT '',
  source_provider TEXT NOT NULL DEFAULT 'generic' CHECK (source_provider IN ('wechat', 'alipay', 'generic', 'receipt')),
  source_status TEXT NOT NULL DEFAULT '' CHECK (length(source_status) <= 64),
  direction TEXT NOT NULL DEFAULT 'unknown' CHECK (direction IN ('income', 'expense', 'refund', 'transfer', 'non_budget', 'unknown')),
  amount_text TEXT NOT NULL DEFAULT '' CHECK (length(amount_text) <= 48),
  amount_minor INTEGER NOT NULL DEFAULT 0 CHECK (amount_minor >= 0),
  amount_exponent INTEGER NOT NULL DEFAULT 2 CHECK (amount_exponent IN (0, 2)),
  currency TEXT NOT NULL DEFAULT '' CHECK (length(currency) <= 3),
  occurred_at_ms INTEGER NOT NULL DEFAULT 0 CHECK (occurred_at_ms >= 0),
  occurred_at_raw TEXT NOT NULL DEFAULT '' CHECK (length(occurred_at_raw) <= 64),
  timezone TEXT NOT NULL DEFAULT '' CHECK (length(timezone) <= 64),
  merchant_raw TEXT NOT NULL DEFAULT '' CHECK (length(merchant_raw) <= 160),
  merchant_normalized TEXT NOT NULL DEFAULT '' CHECK (length(merchant_normalized) <= 160),
  suggested_category_id TEXT NOT NULL DEFAULT '',
  category_id TEXT NOT NULL DEFAULT '',
  category_source TEXT NOT NULL DEFAULT 'none' CHECK (category_source IN ('none', 'user_rule', 'history', 'manual', 'ai')),
  note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 500),
  dedup_state TEXT NOT NULL DEFAULT 'independent' CHECK (dedup_state IN ('independent', 'confirmed_duplicate', 'suspected_duplicate')),
  dedup_reason TEXT NOT NULL DEFAULT '' CHECK (length(dedup_reason) <= 120),
  matched_transaction_id TEXT NOT NULL DEFAULT '',
  similarity_score REAL NOT NULL DEFAULT 0 CHECK (similarity_score BETWEEN 0 AND 1),
  validation_status TEXT NOT NULL DEFAULT 'valid' CHECK (validation_status IN ('valid', 'invalid', 'excluded')),
  validation_error TEXT NOT NULL DEFAULT '' CHECK (length(validation_error) <= 120),
  selected INTEGER NOT NULL DEFAULT 0 CHECK (selected IN (0, 1)),
  row_status TEXT NOT NULL DEFAULT 'pending' CHECK (row_status IN ('pending', 'committed', 'skipped', 'failed', 'undone')),
  transaction_id TEXT NOT NULL DEFAULT '',
  error_code TEXT NOT NULL DEFAULT '' CHECK (length(error_code) <= 80),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (batch_id, row_index)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task83b_rows_user_source
  ON task83b_import_rows(user_id, source_key_hash)
  WHERE source_key_hash != '';

CREATE INDEX IF NOT EXISTS idx_task83b_rows_tx
  ON task83b_import_rows(user_id, transaction_id)
  WHERE transaction_id != '';

CREATE TABLE IF NOT EXISTS task83b_merchant_rules (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  match_type TEXT NOT NULL CHECK (match_type IN ('exact', 'prefix', 'contains')),
  pattern_raw TEXT NOT NULL CHECK (length(pattern_raw) BETWEEN 1 AND 120),
  pattern_norm TEXT NOT NULL CHECK (length(pattern_norm) BETWEEN 1 AND 120),
  direction TEXT NOT NULL DEFAULT 'both' CHECK (direction IN ('income', 'expense', 'refund', 'both')),
  canonical_merchant TEXT NOT NULL DEFAULT '' CHECK (length(canonical_merchant) <= 120),
  category_id TEXT NOT NULL DEFAULT '',
  priority INTEGER NOT NULL DEFAULT 100 CHECK (priority BETWEEN 1 AND 1000),
  hit_count INTEGER NOT NULL DEFAULT 0 CHECK (hit_count >= 0),
  source TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('user', 'correction')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (user_id, match_type, pattern_norm, direction)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task83b_rules_user_active
  ON task83b_merchant_rules(user_id, active, priority ASC);

CREATE TABLE IF NOT EXISTS task83b_receipt_cache (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  image_sha256 TEXT NOT NULL,
  model_version TEXT NOT NULL,
  suggestion_json TEXT NOT NULL CHECK (json_valid(suggestion_json)),
  confidence_json TEXT NOT NULL CHECK (json_valid(confidence_json)),
  unrecognized_json TEXT NOT NULL CHECK (json_valid(unrecognized_json)),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  PRIMARY KEY (user_id, image_sha256, model_version)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task83b_receipt_cache_exp
  ON task83b_receipt_cache(expires_at);

/* Account lifecycle (Task73) erasure trigger for all Task83 tables. */
CREATE TRIGGER IF NOT EXISTS task83_purge_on_user_delete
AFTER UPDATE OF deleted ON task12_users
WHEN NEW.deleted = 1
BEGIN
  DELETE FROM task83_clip_annotations WHERE user_id = NEW.id;
  DELETE FROM task83_clips WHERE user_id = NEW.id;
  DELETE FROM task83_clip_sync_changes WHERE user_id = NEW.id;
  DELETE FROM task83_clip_sync_operations WHERE user_id = NEW.id;
  DELETE FROM task83_clip_sync_state WHERE user_id = NEW.id;
  DELETE FROM task83b_import_rows WHERE user_id = NEW.id;
  DELETE FROM task83b_import_batches WHERE user_id = NEW.id;
  DELETE FROM task83b_merchant_rules WHERE user_id = NEW.id;
  DELETE FROM task83b_receipt_cache WHERE user_id = NEW.id;
END;
