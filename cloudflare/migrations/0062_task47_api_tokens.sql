CREATE TABLE IF NOT EXISTS task47_metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO task47_metadata (key, value)
VALUES ('schema_version', '1');

CREATE TABLE IF NOT EXISTS task47_api_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  token_prefix TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  scopes_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  expires_at TEXT,
  revoked_at TEXT,
  revoke_reason TEXT NOT NULL DEFAULT '',
  last_used_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_task47_tokens_user_created
  ON task47_api_tokens(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS task47_api_usage_daily (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  usage_date TEXT NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, usage_date)
);

CREATE TABLE IF NOT EXISTS task47_api_token_usage_daily (
  token_id TEXT NOT NULL REFERENCES task47_api_tokens(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  usage_date TEXT NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (token_id, usage_date)
);

CREATE INDEX IF NOT EXISTS idx_task47_token_usage_user_date
  ON task47_api_token_usage_daily(user_id, usage_date);

CREATE TABLE IF NOT EXISTS task47_api_call_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  token_id TEXT,
  token_prefix TEXT NOT NULL DEFAULT '',
  endpoint TEXT NOT NULL,
  method TEXT NOT NULL,
  scope_checked TEXT NOT NULL DEFAULT '',
  status_code INTEGER NOT NULL,
  outcome TEXT NOT NULL,
  error_code TEXT NOT NULL DEFAULT '',
  latency_ms INTEGER NOT NULL DEFAULT 0,
  request_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_task47_logs_user_created
  ON task47_api_call_logs(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_task47_logs_created
  ON task47_api_call_logs(created_at);

CREATE TRIGGER IF NOT EXISTS task47_revoke_tokens_on_user_delete
AFTER UPDATE OF deleted ON task12_users
WHEN NEW.deleted = 1
BEGIN
  UPDATE task47_api_tokens
  SET status = 'revoked',
      revoked_at = COALESCE(revoked_at, strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
      revoke_reason = CASE WHEN revoke_reason = '' THEN 'account_deleted' ELSE revoke_reason END,
      updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  WHERE user_id = NEW.id AND status = 'active';
  DELETE FROM task47_api_call_logs WHERE user_id = NEW.id;
  DELETE FROM task47_api_usage_daily WHERE user_id = NEW.id;
  DELETE FROM task47_api_token_usage_daily WHERE user_id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS task47_revoke_tokens_on_user_ban
AFTER UPDATE OF banned ON task12_users
WHEN NEW.banned = 1
BEGIN
  UPDATE task47_api_tokens
  SET status = 'revoked',
      revoked_at = COALESCE(revoked_at, strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
      revoke_reason = CASE WHEN revoke_reason = '' THEN 'account_banned' ELSE revoke_reason END,
      updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  WHERE user_id = NEW.id AND status = 'active';
END;
