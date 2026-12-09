/* Task36: Cross-Device Cloud Clipboard (Text, Links, Images via Task28, Device Preferences & Anti-Resurrection) */

CREATE TABLE IF NOT EXISTS task36_clipboard_items (
  id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 8 AND 80),
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('text', 'link', 'image')),
  content_text TEXT NOT NULL DEFAULT '',
  content_preview TEXT NOT NULL DEFAULT '',
  normalized_url TEXT NOT NULL DEFAULT '',
  link_host TEXT NOT NULL DEFAULT '',
  char_count INTEGER NOT NULL DEFAULT 0,
  byte_size INTEGER NOT NULL DEFAULT 0,
  content_sha256 TEXT NOT NULL DEFAULT '',
  is_sensitive INTEGER NOT NULL DEFAULT 0 CHECK (is_sensitive IN (0, 1)),
  sensitive_reason TEXT NOT NULL DEFAULT '',
  is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1)),
  favorite_updated_at TEXT NOT NULL DEFAULT '',
  source_device_id TEXT NOT NULL DEFAULT '',
  source_device_label TEXT NOT NULL DEFAULT '',
  source_platform TEXT NOT NULL DEFAULT 'web' CHECK (source_platform IN ('web', 'android', 'pwa')),
  source_app TEXT NOT NULL DEFAULT '',
  attachment_file_id TEXT NOT NULL DEFAULT '',
  image_mime TEXT NOT NULL DEFAULT '',
  image_name TEXT NOT NULL DEFAULT '',
  image_width INTEGER NOT NULL DEFAULT 0,
  image_height INTEGER NOT NULL DEFAULT 0,
  state TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'recalled', 'deleted', 'expired')),
  sync_revision INTEGER NOT NULL DEFAULT 1,
  client_op_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  recalled_at TEXT NOT NULL DEFAULT '',
  deleted_at TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_task36_items_user_list
ON task36_clipboard_items(user_id, state, is_favorite, updated_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_task36_items_user_sync
ON task36_clipboard_items(user_id, updated_at, id);

CREATE INDEX IF NOT EXISTS idx_task36_items_expires
ON task36_clipboard_items(state, expires_at);

CREATE UNIQUE INDEX IF NOT EXISTS idx_task36_items_client_op
ON task36_clipboard_items(user_id, client_op_id)
WHERE client_op_id != '';

CREATE TABLE IF NOT EXISTS task36_clipboard_receipts (
  item_id TEXT NOT NULL REFERENCES task36_clipboard_items(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL CHECK (length(device_id) BETWEEN 1 AND 128),
  device_label TEXT NOT NULL DEFAULT '',
  platform TEXT NOT NULL DEFAULT 'web' CHECK (platform IN ('web', 'android', 'pwa')),
  received_at TEXT NOT NULL,
  copied_at TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (item_id, device_id)
);

CREATE INDEX IF NOT EXISTS idx_task36_receipts_user_time
ON task36_clipboard_receipts(user_id, received_at DESC);

CREATE TABLE IF NOT EXISTS task36_device_preferences (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  device_key TEXT NOT NULL CHECK (length(device_key) BETWEEN 1 AND 128),
  device_label TEXT NOT NULL DEFAULT '',
  platform TEXT NOT NULL DEFAULT 'web' CHECK (platform IN ('web', 'android', 'pwa')),
  sync_enabled INTEGER NOT NULL DEFAULT 1 CHECK (sync_enabled IN (0, 1)),
  auto_write_clipboard INTEGER NOT NULL DEFAULT 0 CHECK (auto_write_clipboard IN (0, 1)),
  last_sync_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, device_key)
);

CREATE TABLE IF NOT EXISTS task36_tombstones (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL CHECK (length(item_id) BETWEEN 8 AND 80),
  client_op_id TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL CHECK (reason IN ('recalled', 'deleted', 'cleared', 'expired', 'erased')),
  deleted_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  PRIMARY KEY (user_id, item_id)
);

CREATE INDEX IF NOT EXISTS idx_task36_tombstones_user_time
ON task36_tombstones(user_id, deleted_at DESC);

CREATE INDEX IF NOT EXISTS idx_task36_tombstones_expires
ON task36_tombstones(expires_at);

INSERT INTO task12_metadata(key, value, updated_at)
VALUES('task36_schema_version', '1', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at;
