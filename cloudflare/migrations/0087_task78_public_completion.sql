CREATE TABLE IF NOT EXISTS task78_metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT INTO task78_metadata (key, value, updated_at)
VALUES ('schema_version', '1', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
ON CONFLICT(key) DO UPDATE SET
  value = excluded.value,
  updated_at = excluded.updated_at;

CREATE TABLE IF NOT EXISTS task78_post_revisions (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('create', 'update', 'publish', 'withdraw', 'delete', 'restore', 'takedown', 'admin_restore')),
  status TEXT NOT NULL,
  visibility TEXT NOT NULL,
  allow_search_index INTEGER NOT NULL CHECK (allow_search_index IN (0, 1)),
  title TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  content_md TEXT NOT NULL DEFAULT '',
  cover_media_id TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  moderation_status TEXT NOT NULL DEFAULT 'active',
  actor_id TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES task12_users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task78_post_revisions_post
  ON task78_post_revisions (post_id, revision DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_task78_post_revisions_user
  ON task78_post_revisions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS task78_post_attributions (
  post_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  source_post_id TEXT NOT NULL,
  source_handle TEXT NOT NULL,
  source_slug TEXT NOT NULL,
  source_title TEXT NOT NULL DEFAULT '',
  source_version_token TEXT NOT NULL DEFAULT '',
  source_updated_at TEXT NOT NULL DEFAULT '',
  media_mode TEXT NOT NULL DEFAULT 'stripped' CHECK (media_mode IN ('stripped', 'copied')),
  copied_media_json TEXT NOT NULL DEFAULT '[]',
  copied_at TEXT NOT NULL,
  FOREIGN KEY (post_id) REFERENCES task50_posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES task12_users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task78_post_attributions_user
  ON task78_post_attributions (user_id, copied_at DESC);

CREATE INDEX IF NOT EXISTS idx_task78_post_attributions_source
  ON task78_post_attributions (source_post_id);

CREATE TABLE IF NOT EXISTS task78_report_meta (
  report_id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL CHECK (target_type IN ('profile', 'post')),
  target_id TEXT NOT NULL,
  target_revision INTEGER NOT NULL DEFAULT 0,
  target_updated_at TEXT NOT NULL DEFAULT '',
  target_content_sha256 TEXT NOT NULL DEFAULT '',
  screen_verdict TEXT NOT NULL DEFAULT 'clear',
  screen_rule TEXT NOT NULL DEFAULT '',
  screen_version TEXT NOT NULL DEFAULT 'task78.v1',
  reporter_bucket_hash TEXT NOT NULL DEFAULT '',
  is_duplicate INTEGER NOT NULL DEFAULT 0 CHECK (is_duplicate IN (0, 1)),
  created_at TEXT NOT NULL,
  FOREIGN KEY (report_id) REFERENCES task50_reports(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task78_report_meta_target
  ON task78_report_meta (target_type, target_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_task78_report_meta_verdict
  ON task78_report_meta (screen_verdict, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_task78_report_meta_bucket
  ON task78_report_meta (reporter_bucket_hash, target_type, target_id, created_at DESC);

CREATE TABLE IF NOT EXISTS task78_appeals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'profile')),
  target_id TEXT NOT NULL,
  report_id TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL,
  correction_note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'approved', 'rejected')),
  reviewed_by TEXT NOT NULL DEFAULT '',
  review_note TEXT NOT NULL DEFAULT '',
  reviewed_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES task12_users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task78_appeals_status
  ON task78_appeals (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_task78_appeals_user
  ON task78_appeals (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_task78_appeals_target
  ON task78_appeals (target_type, target_id, status);

CREATE TABLE IF NOT EXISTS task78_public_index_events (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL CHECK (target_type IN ('profile', 'post')),
  target_id TEXT NOT NULL,
  handle TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL DEFAULT '',
  revision INTEGER NOT NULL DEFAULT 0,
  action TEXT NOT NULL CHECK (action IN ('indexed', 'updated', 'revoked')),
  reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_task78_index_events_target
  ON task78_public_index_events (target_type, target_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_task78_index_events_created
  ON task78_public_index_events (created_at DESC);
