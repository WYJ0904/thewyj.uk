CREATE TABLE IF NOT EXISTS task82_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK(language IN ('english','japanese')),
  cursor INTEGER NOT NULL,
  model TEXT NOT NULL,
  locale TEXT NOT NULL CHECK(locale IN ('zh-CN','en','ja')),
  created INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('processing','ready','review','declined')),
  operation_id TEXT UNIQUE,
  snapshot TEXT NOT NULL,
  report TEXT,
  UNIQUE(user_id,language,cursor,model)
);
CREATE INDEX IF NOT EXISTS task82_history ON task82_reports(user_id,language,id DESC);
