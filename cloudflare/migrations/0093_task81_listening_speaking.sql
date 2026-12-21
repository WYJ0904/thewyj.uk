/* Task81: AI Listening, Shadowing, Speaking Training & Honest Speech Assessment Backend.
   Additive migration after 0087 (0088 reserved for Task78 candidate, 0089 reserved for Task80 candidate).
   Never modifies Task26 immutable events, Task71 inventory views, or existing wallets/billing tables. */

CREATE TABLE IF NOT EXISTS task81_sessions (
  id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 8 AND 96),
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK (language IN ('english', 'japanese')),
  mode TEXT NOT NULL CHECK (mode IN ('listening', 'shadowing', 'free_speaking')),
  source_type TEXT NOT NULL CHECK (source_type IN ('course_lesson', 'word', 'example', 'article', 'knowledge_doc', 'free_text')),
  source_id TEXT NOT NULL DEFAULT '',
  source_chunk_id TEXT NOT NULL DEFAULT '',
  source_title TEXT NOT NULL DEFAULT '',
  source_ref_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(source_ref_json)),
  audio_origin TEXT NOT NULL CHECK (audio_origin IN ('none', 'recorded_original', 'synthesized_tts')),
  audio_playable INTEGER NOT NULL DEFAULT 0 CHECK (audio_playable IN (0, 1)),
  audio_meta_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(audio_meta_json)),
  script_text TEXT NOT NULL DEFAULT '',
  segments_json TEXT NOT NULL CHECK (json_valid(segments_json)),
  segment_count INTEGER NOT NULL DEFAULT 0 CHECK (segment_count >= 0),
  current_segment_index INTEGER NOT NULL DEFAULT 0 CHECK (current_segment_index >= 0),
  position_ms INTEGER NOT NULL DEFAULT 0 CHECK (position_ms >= 0),
  playback_rate REAL NOT NULL DEFAULT 1.0 CHECK (playback_rate >= 0.5 AND playback_rate <= 2.5),
  loop_mode TEXT NOT NULL DEFAULT 'none' CHECK (loop_mode IN ('none', 'single', 'passage')),
  blind_mode INTEGER NOT NULL DEFAULT 0 CHECK (blind_mode IN (0, 1)),
  listened_ms INTEGER NOT NULL DEFAULT 0 CHECK (listened_ms >= 0),
  listen_count INTEGER NOT NULL DEFAULT 0 CHECK (listen_count >= 0),
  completed_segments_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(completed_segments_json)),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  source_deleted INTEGER NOT NULL DEFAULT 0 CHECK (source_deleted IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  last_activity_at INTEGER NOT NULL,
  completed_at INTEGER
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task81_sessions_owner
  ON task81_sessions(user_id, language, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_task81_sessions_source
  ON task81_sessions(user_id, source_type, source_id);

CREATE TABLE IF NOT EXISTS task81_progress_events (
  id TEXT PRIMARY KEY CHECK (length(id) = 64),
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL REFERENCES task81_sessions(id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL CHECK (length(idempotency_key) BETWEEN 8 AND 128),
  language TEXT NOT NULL CHECK (language IN ('english', 'japanese')),
  training_type TEXT NOT NULL CHECK (training_type IN ('listening', 'shadowing', 'free_speaking')),
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL DEFAULT '',
  segment_index INTEGER NOT NULL DEFAULT 0 CHECK (segment_index >= 0),
  duration_ms INTEGER NOT NULL DEFAULT 0 CHECK (duration_ms >= 0 AND duration_ms <= 3600000),
  position_ms INTEGER NOT NULL DEFAULT 0 CHECK (position_ms >= 0),
  completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
  audio_origin TEXT NOT NULL CHECK (audio_origin IN ('none', 'recorded_original', 'synthesized_tts', 'user_recording')),
  created_at INTEGER NOT NULL,
  UNIQUE (user_id, idempotency_key)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task81_progress_owner_time
  ON task81_progress_events(user_id, language, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_task81_progress_session
  ON task81_progress_events(session_id, created_at DESC);

CREATE TABLE IF NOT EXISTS task81_consents (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  scope TEXT NOT NULL CHECK (scope IN ('cloud_recording_save', 'external_speech_stt', 'pronunciation_assessment')),
  granted INTEGER NOT NULL CHECK (granted IN (0, 1)),
  policy_version TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  revoked_at INTEGER,
  PRIMARY KEY (user_id, scope)
) STRICT;

CREATE TABLE IF NOT EXISTS task81_attempts (
  id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 8 AND 96),
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  session_id TEXT REFERENCES task81_sessions(id) ON DELETE SET NULL,
  idempotency_key TEXT NOT NULL CHECK (length(idempotency_key) BETWEEN 8 AND 128),
  request_fingerprint TEXT NOT NULL CHECK (length(request_fingerprint) = 64),
  language TEXT NOT NULL CHECK (language IN ('english', 'japanese')),
  practice_mode TEXT NOT NULL CHECK (practice_mode IN ('word', 'sentence', 'paragraph', 'free_speaking')),
  source_type TEXT NOT NULL DEFAULT 'free_text' CHECK (source_type IN ('course_lesson', 'word', 'example', 'article', 'knowledge_doc', 'free_text')),
  source_id TEXT NOT NULL DEFAULT '',
  source_chunk_id TEXT NOT NULL DEFAULT '',
  segment_index INTEGER,
  target_text TEXT NOT NULL DEFAULT '',
  target_locator_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(target_locator_json)),
  audio_origin TEXT NOT NULL DEFAULT 'user_recording' CHECK (audio_origin = 'user_recording'),
  mime_type TEXT NOT NULL DEFAULT '',
  container_format TEXT NOT NULL DEFAULT '',
  byte_size INTEGER NOT NULL DEFAULT 0 CHECK (byte_size >= 0),
  duration_ms INTEGER NOT NULL DEFAULT 0 CHECK (duration_ms >= 0 AND duration_ms <= 60000),
  audio_sha256 TEXT NOT NULL DEFAULT '',
  storage_mode TEXT NOT NULL DEFAULT 'ephemeral' CHECK (storage_mode IN ('ephemeral', 'task22_private', 'deleted')),
  cloud_save_consent INTEGER NOT NULL DEFAULT 0 CHECK (cloud_save_consent IN (0, 1)),
  transfer_share_id TEXT NOT NULL DEFAULT '',
  transfer_file_id TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL CHECK (state IN ('uploaded', 'validated', 'queued', 'transcribing', 'assessing', 'completed', 'partial_unavailable', 'failed', 'cancelled', 'review_required', 'deleted')),
  error_code TEXT NOT NULL DEFAULT '',
  error_message TEXT NOT NULL DEFAULT '',
  stt_provider TEXT NOT NULL DEFAULT 'none',
  stt_model TEXT NOT NULL DEFAULT '',
  stt_status TEXT NOT NULL DEFAULT 'not_requested' CHECK (stt_status IN ('not_requested', 'completed', 'unavailable', 'unsupported', 'failed', 'cancelled', 'consent_required')),
  transcript_text TEXT,
  diff_json TEXT CHECK (diff_json IS NULL OR json_valid(diff_json)),
  assessment_provider TEXT NOT NULL DEFAULT 'none',
  assessment_status TEXT NOT NULL DEFAULT 'not_requested' CHECK (assessment_status IN ('not_requested', 'completed', 'unavailable', 'unsupported', 'failed', 'cancelled', 'consent_required')),
  scores_json TEXT CHECK (scores_json IS NULL OR json_valid(scores_json)),
  suggestions_json TEXT CHECK (suggestions_json IS NULL OR json_valid(suggestions_json)),
  billing_mode TEXT NOT NULL DEFAULT 'free' CHECK (billing_mode IN ('free', 'cached', 'metered', 'waived', 'blocked')),
  operation_id TEXT NOT NULL DEFAULT '',
  estimated_micros INTEGER NOT NULL DEFAULT 0 CHECK (estimated_micros >= 0),
  charged_micros INTEGER NOT NULL DEFAULT 0 CHECK (charged_micros >= 0),
  cache_key TEXT NOT NULL DEFAULT '',
  cache_hit INTEGER NOT NULL DEFAULT 0 CHECK (cache_hit IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER,
  deleted_at INTEGER,
  UNIQUE (user_id, idempotency_key)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task81_attempts_owner_time
  ON task81_attempts(user_id, language, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_task81_attempts_state
  ON task81_attempts(user_id, state, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_task81_attempts_source
  ON task81_attempts(user_id, source_type, source_id);

CREATE INDEX IF NOT EXISTS idx_task81_attempts_cache
  ON task81_attempts(user_id, cache_key);

CREATE INDEX IF NOT EXISTS idx_task81_attempts_share
  ON task81_attempts(transfer_share_id)
  WHERE transfer_share_id != '';

CREATE TABLE IF NOT EXISTS task81_assessment_cache (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  cache_key TEXT NOT NULL CHECK (length(cache_key) = 64),
  language TEXT NOT NULL CHECK (language IN ('english', 'japanese')),
  source_type TEXT NOT NULL DEFAULT '',
  source_id TEXT NOT NULL DEFAULT '',
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  capability_mode TEXT NOT NULL,
  transcript_text TEXT,
  diff_json TEXT CHECK (diff_json IS NULL OR json_valid(diff_json)),
  scores_json TEXT CHECK (scores_json IS NULL OR json_valid(scores_json)),
  suggestions_json TEXT CHECK (suggestions_json IS NULL OR json_valid(suggestions_json)),
  original_operation_id TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, cache_key)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_task81_cache_expiry
  ON task81_assessment_cache(expires_at);

CREATE INDEX IF NOT EXISTS idx_task81_cache_source
  ON task81_assessment_cache(user_id, source_type, source_id)
  WHERE source_id != '';

CREATE TRIGGER IF NOT EXISTS task81_mark_doc_deleted
AFTER UPDATE OF deleted_at, status ON task48_knowledge_documents
WHEN NEW.deleted_at IS NOT NULL OR NEW.status = 'deleted'
BEGIN
  UPDATE task81_sessions
  SET source_deleted = 1,
      script_text = '',
      segments_json = '[]',
      segment_count = 0,
      audio_playable = 0,
      updated_at = CAST(unixepoch('subsec') * 1000 AS INTEGER)
  WHERE user_id = NEW.user_id
    AND source_type = 'knowledge_doc'
    AND source_id = NEW.id;

  DELETE FROM task81_assessment_cache
  WHERE user_id = NEW.user_id
    AND source_type = 'knowledge_doc'
    AND source_id = NEW.id;

  UPDATE task81_attempts
  SET target_text = '',
      transcript_text = NULL,
      diff_json = NULL,
      updated_at = CAST(unixepoch('subsec') * 1000 AS INTEGER)
  WHERE user_id = NEW.user_id
    AND source_type = 'knowledge_doc'
    AND source_id = NEW.id
    AND deleted_at IS NULL;
END;

CREATE TRIGGER IF NOT EXISTS task81_clear_cache_on_user_delete
AFTER UPDATE OF deleted ON task12_users
WHEN NEW.deleted = 1
BEGIN
  DELETE FROM task81_assessment_cache WHERE user_id = NEW.id;
  UPDATE task81_consents
  SET granted = 0,
      revoked_at = COALESCE(revoked_at, CAST(unixepoch('subsec') * 1000 AS INTEGER)),
      updated_at = CAST(unixepoch('subsec') * 1000 AS INTEGER)
  WHERE user_id = NEW.id;
END;
