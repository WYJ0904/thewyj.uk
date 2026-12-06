/* Task34: Unified System Notifications, User Preferences, and Delivery Reliability */

ALTER TABLE task27_notifications ADD COLUMN category TEXT NOT NULL DEFAULT 'security';
ALTER TABLE task27_notifications ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal';
ALTER TABLE task27_notifications ADD COLUMN source_event TEXT NOT NULL DEFAULT '';
ALTER TABLE task27_notifications ADD COLUMN action_route TEXT NOT NULL DEFAULT '';
ALTER TABLE task27_notifications ADD COLUMN action_label TEXT NOT NULL DEFAULT '';
ALTER TABLE task27_notifications ADD COLUMN expires_at TEXT NOT NULL DEFAULT '';
ALTER TABLE task27_notifications ADD COLUMN archived_at TEXT NOT NULL DEFAULT '';
ALTER TABLE task27_notifications ADD COLUMN deleted_at TEXT NOT NULL DEFAULT '';
ALTER TABLE task27_notifications ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_task27_notifications_inbox
ON task27_notifications(user_id, deleted_at, archived_at, category, read_at, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_task27_notifications_expires
ON task27_notifications(expires_at) WHERE expires_at != '';

ALTER TABLE admin_messages ADD COLUMN category TEXT NOT NULL DEFAULT 'system';
ALTER TABLE admin_messages ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal';
ALTER TABLE admin_messages ADD COLUMN action_route TEXT NOT NULL DEFAULT '';
ALTER TABLE admin_messages ADD COLUMN action_label TEXT NOT NULL DEFAULT '';
ALTER TABLE admin_messages ADD COLUMN is_internal_alert INTEGER NOT NULL DEFAULT 0;

UPDATE admin_messages SET is_internal_alert = 1 WHERE request_id = 'task31-alert';

ALTER TABLE admin_message_receipts ADD COLUMN archived_at TEXT NOT NULL DEFAULT '';
ALTER TABLE admin_message_receipts ADD COLUMN deleted_at TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS task34_notification_preferences (
  user_id TEXT PRIMARY KEY REFERENCES task12_users(id) ON DELETE CASCADE,
  membership_expiry INTEGER NOT NULL DEFAULT 1 CHECK (membership_expiry IN (0, 1)),
  sync_alerts INTEGER NOT NULL DEFAULT 1 CHECK (sync_alerts IN (0, 1)),
  backup_notices INTEGER NOT NULL DEFAULT 1 CHECK (backup_notices IN (0, 1)),
  system_announcements INTEGER NOT NULL DEFAULT 1 CHECK (system_announcements IN (0, 1)),
  email_optional_enabled INTEGER NOT NULL DEFAULT 1 CHECK (email_optional_enabled IN (0, 1)),
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS task34_notification_deliveries (
  id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80),
  user_id TEXT NOT NULL DEFAULT '' CHECK (length(user_id) <= 80),
  event_key TEXT NOT NULL CHECK (length(event_key) BETWEEN 1 AND 180),
  category TEXT NOT NULL CHECK (category IN ('security', 'membership', 'sync', 'backup', 'system', 'admin')),
  source_event TEXT NOT NULL CHECK (length(source_event) BETWEEN 1 AND 80),
  payload_json TEXT NOT NULL CHECK (length(payload_json) <= 8000),
  status TEXT NOT NULL CHECK (status IN ('pending', 'delivered', 'skipped_pref', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 10),
  last_error TEXT NOT NULL DEFAULT '' CHECK (length(last_error) <= 300),
  next_retry_at TEXT NOT NULL DEFAULT '',
  delivered_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, event_key)
);

CREATE INDEX IF NOT EXISTS idx_task34_deliveries_status
ON task34_notification_deliveries(status, next_retry_at, updated_at DESC);

INSERT INTO task12_metadata(key, value, updated_at)
VALUES('task34_schema_version', '1', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at;
