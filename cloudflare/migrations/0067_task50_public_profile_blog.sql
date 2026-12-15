CREATE TABLE IF NOT EXISTS task50_metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT INTO task50_metadata (key, value, updated_at)
VALUES ('schema_version', '1', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
ON CONFLICT(key) DO UPDATE SET
  value = excluded.value,
  updated_at = excluded.updated_at;

CREATE TABLE IF NOT EXISTS task50_quota_config (
  tier TEXT PRIMARY KEY CHECK (tier IN ('free', 'member_full', 'admin')),
  max_posts INTEGER NOT NULL CHECK (max_posts >= 1 AND max_posts <= 100000),
  max_media_count INTEGER NOT NULL CHECK (max_media_count >= 1 AND max_media_count <= 200000),
  max_media_bytes INTEGER NOT NULL CHECK (max_media_bytes >= 1048576),
  max_file_bytes INTEGER NOT NULL CHECK (max_file_bytes >= 102400),
  max_posts_per_day INTEGER NOT NULL CHECK (max_posts_per_day >= 1 AND max_posts_per_day <= 5000),
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT 'system'
);

INSERT OR IGNORE INTO task50_quota_config (
  tier, max_posts, max_media_count, max_media_bytes, max_file_bytes, max_posts_per_day, updated_at, updated_by
) VALUES
  ('free', 50, 100, 52428800, 5242880, 20, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), 'migration_0067'),
  ('member_full', 500, 1000, 524288000, 10485760, 100, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), 'migration_0067'),
  ('admin', 2000, 5000, 2147483648, 15728640, 500, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), 'migration_0067');

CREATE TABLE IF NOT EXISTS task50_profiles (
  user_id TEXT PRIMARY KEY,
  handle TEXT NOT NULL UNIQUE,
  handle_normalized TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  avatar_media_id TEXT NOT NULL DEFAULT '',
  cover_media_id TEXT NOT NULL DEFAULT '',
  website_url TEXT NOT NULL DEFAULT '',
  social_links_json TEXT NOT NULL DEFAULT '[]',
  is_public INTEGER NOT NULL DEFAULT 0 CHECK (is_public IN (0, 1)),
  allow_search_index INTEGER NOT NULL DEFAULT 0 CHECK (allow_search_index IN (0, 1)),
  show_bio INTEGER NOT NULL DEFAULT 1 CHECK (show_bio IN (0, 1)),
  show_website INTEGER NOT NULL DEFAULT 1 CHECK (show_website IN (0, 1)),
  show_social_links INTEGER NOT NULL DEFAULT 1 CHECK (show_social_links IN (0, 1)),
  show_rss INTEGER NOT NULL DEFAULT 1 CHECK (show_rss IN (0, 1)),
  public_confirmed_at TEXT NOT NULL DEFAULT '',
  handle_changed_at TEXT NOT NULL DEFAULT '',
  handle_change_count INTEGER NOT NULL DEFAULT 0,
  pinned_post_id TEXT NOT NULL DEFAULT '',
  takedown_status TEXT NOT NULL DEFAULT 'none' CHECK (takedown_status IN ('none', 'restricted')),
  takedown_reason TEXT NOT NULL DEFAULT '',
  takedown_at TEXT NOT NULL DEFAULT '',
  takedown_by TEXT NOT NULL DEFAULT '',
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES task12_users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task50_profiles_public
  ON task50_profiles (is_public, allow_search_index, takedown_status, updated_at DESC);

CREATE TABLE IF NOT EXISTS task50_handle_redirects (
  old_handle_normalized TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  current_handle TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES task12_users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task50_redirects_user
  ON task50_handle_redirects (user_id, expires_at DESC);

CREATE TABLE IF NOT EXISTS task50_posts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  slug TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'unlisted', 'private')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'withdrawn', 'deleted')),
  is_pinned INTEGER NOT NULL DEFAULT 0 CHECK (is_pinned IN (0, 1)),
  allow_search_index INTEGER NOT NULL DEFAULT 1 CHECK (allow_search_index IN (0, 1)),
  draft_title TEXT NOT NULL DEFAULT '',
  draft_summary TEXT NOT NULL DEFAULT '',
  draft_content_md TEXT NOT NULL DEFAULT '',
  draft_cover_media_id TEXT NOT NULL DEFAULT '',
  draft_category TEXT NOT NULL DEFAULT '',
  draft_tags_json TEXT NOT NULL DEFAULT '[]',
  draft_updated_at TEXT NOT NULL,
  published_title TEXT NOT NULL DEFAULT '',
  published_summary TEXT NOT NULL DEFAULT '',
  published_content_md TEXT NOT NULL DEFAULT '',
  published_cover_media_id TEXT NOT NULL DEFAULT '',
  published_category TEXT NOT NULL DEFAULT '',
  published_tags_json TEXT NOT NULL DEFAULT '[]',
  published_at TEXT NOT NULL DEFAULT '',
  published_updated_at TEXT NOT NULL DEFAULT '',
  has_unpublished_changes INTEGER NOT NULL DEFAULT 0 CHECK (has_unpublished_changes IN (0, 1)),
  word_count INTEGER NOT NULL DEFAULT 0,
  reading_minutes INTEGER NOT NULL DEFAULT 1,
  moderation_status TEXT NOT NULL DEFAULT 'active' CHECK (moderation_status IN ('active', 'takedown')),
  moderation_reason TEXT NOT NULL DEFAULT '',
  moderated_at TEXT NOT NULL DEFAULT '',
  moderated_by TEXT NOT NULL DEFAULT '',
  deleted_at TEXT NOT NULL DEFAULT '',
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (user_id, slug),
  FOREIGN KEY (user_id) REFERENCES task12_users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task50_posts_owner
  ON task50_posts (user_id, status, is_pinned DESC, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_task50_posts_public
  ON task50_posts (user_id, status, visibility, moderation_status, is_pinned DESC, published_at DESC);

CREATE TABLE IF NOT EXISTS task50_media (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  post_id TEXT NOT NULL DEFAULT '',
  purpose TEXT NOT NULL CHECK (purpose IN ('avatar', 'cover', 'post_cover', 'post_image')),
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0),
  width INTEGER NOT NULL DEFAULT 0,
  height INTEGER NOT NULL DEFAULT 0,
  sha256 TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  r2_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'orphaned', 'deleted')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (user_id) REFERENCES task12_users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task50_media_user
  ON task50_media (user_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS task50_reports (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL CHECK (target_type IN ('profile', 'post')),
  target_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  reporter_user_id TEXT NOT NULL DEFAULT '',
  reporter_ip_hash TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  resolution_note TEXT NOT NULL DEFAULT '',
  resolved_by TEXT NOT NULL DEFAULT '',
  resolved_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_task50_reports_status
  ON task50_reports (status, created_at DESC);

CREATE TABLE IF NOT EXISTS task50_audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL DEFAULT '',
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  action TEXT NOT NULL,
  summary_json TEXT NOT NULL DEFAULT '{}',
  request_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_task50_audit_target
  ON task50_audit_logs (target_user_id, created_at DESC);
