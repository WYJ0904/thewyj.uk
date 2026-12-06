/* Task33 universal offline recovery idempotency records */
CREATE TABLE IF NOT EXISTS task33_idempotency_records (
  scope TEXT NOT NULL CHECK (length(scope) BETWEEN 1 AND 64),
  owner_key TEXT NOT NULL CHECK (length(owner_key) BETWEEN 1 AND 128),
  idempotency_key TEXT NOT NULL CHECK (length(idempotency_key) BETWEEN 8 AND 128),
  payload_sha256 TEXT NOT NULL CHECK (length(payload_sha256) = 64),
  resource_id TEXT NOT NULL DEFAULT '',
  status_code INTEGER NOT NULL DEFAULT 0,
  response_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (scope, owner_key, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_task33_idempotency_created
ON task33_idempotency_records (created_at);
