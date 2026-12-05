/* Keep the minimum replay record separate from expiring browser grants. */
CREATE TABLE IF NOT EXISTS aeris_ds_erasure_events (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL UNIQUE CHECK (length(event_id) = 32),
  issuer TEXT NOT NULL,
  client_id TEXT NOT NULL,
  audience_origin TEXT NOT NULL,
  subject TEXT NOT NULL,
  deleted_at TEXT NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER NOT NULL DEFAULT 0,
  acknowledged_at INTEGER,
  UNIQUE (issuer, client_id, audience_origin, subject)
) STRICT;

CREATE INDEX IF NOT EXISTS aeris_ds_erasure_events_audience
  ON aeris_ds_erasure_events (issuer, client_id, audience_origin, sequence);
CREATE INDEX IF NOT EXISTS aeris_ds_erasure_events_pending
  ON aeris_ds_erasure_events (issuer, client_id, audience_origin, next_attempt_at, sequence)
  WHERE acknowledged_at IS NULL;

/* Every permanent closure path (self-service, privacy center, admin) invalidates
   the same durable account row. A ban, logout or proof expiry does not change it. */
CREATE TRIGGER IF NOT EXISTS aeris_ds_account_erasure_event
AFTER UPDATE OF deleted ON task12_users
WHEN OLD.deleted = 0 AND NEW.deleted = 1
BEGIN
  INSERT OR IGNORE INTO aeris_ds_erasure_events (event_id, issuer, client_id, audience_origin, subject, deleted_at)
    SELECT lower(hex(randomblob(16))), registered.issuer, registered.client_id, registered.redirect_uri, NEW.id,
      strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    FROM (
      SELECT DISTINCT issuer, client_id, redirect_uri FROM aeris_ds_sso_grants WHERE user_id = NEW.id
    ) AS registered;
END;

/* Backfill older permanently closed accounts that previously used this client. */
INSERT OR IGNORE INTO aeris_ds_erasure_events (event_id, issuer, client_id, audience_origin, subject, deleted_at)
SELECT lower(hex(randomblob(16))), registered.issuer, registered.client_id, registered.redirect_uri, users.id,
  coalesce(strftime('%Y-%m-%dT%H:%M:%fZ', users.updated_at), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
FROM task12_users AS users
JOIN (SELECT DISTINCT user_id, issuer, client_id, redirect_uri FROM aeris_ds_sso_grants) AS registered
  ON registered.user_id = users.id
WHERE users.deleted = 1;
