CREATE TABLE task41_matches (
  id TEXT PRIMARY KEY,
  invite TEXT NOT NULL UNIQUE,
  host TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  guest TEXT REFERENCES task12_users(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK(language IN ('english','japanese')),
  created INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  outcome TEXT CHECK(outcome IN ('host','guest','draw','expired','cancelled')),
  settled INTEGER,
  snapshot TEXT NOT NULL,
  game TEXT NOT NULL,
  CHECK(host <> guest)
);
CREATE INDEX task41_host ON task41_matches(host,created DESC);
CREATE INDEX task41_guest ON task41_matches(guest,created DESC);
CREATE TABLE task41_reports (
  match_id TEXT NOT NULL REFERENCES task41_matches(id) ON DELETE CASCADE,
  reporter TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  revision INTEGER NOT NULL,
  created INTEGER NOT NULL,
  PRIMARY KEY(match_id, reporter)
);
