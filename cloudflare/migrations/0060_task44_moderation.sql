/* Private moderation. Time values are Unix milliseconds. */
CREATE TABLE task44_settings (
  id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL DEFAULT 1,
  automation INTEGER NOT NULL DEFAULT 0, webhook INTEGER NOT NULL DEFAULT 0,
  commands INTEGER NOT NULL DEFAULT 0, alerts INTEGER NOT NULL DEFAULT 0,
  enabled_since INTEGER NOT NULL DEFAULT 0, last_update INTEGER NOT NULL DEFAULT 0
);
INSERT INTO task44_settings(id) VALUES(1);
CREATE TABLE task44_rules (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
  threshold INTEGER NOT NULL CHECK(threshold BETWEEN 2 AND 10),
  minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 1440),
  review INTEGER NOT NULL CHECK(review IN (0,1)),
  state TEXT NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','active','paused')),
  revision INTEGER NOT NULL DEFAULT 1, updated INTEGER NOT NULL
);
CREATE UNIQUE INDEX task44_active_rule ON task44_rules(category) WHERE state='active';
CREATE TABLE task44_evidence (
  match_id TEXT NOT NULL, target TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  category TEXT NOT NULL, verifier TEXT NOT NULL, note TEXT NOT NULL,
  verified INTEGER NOT NULL, outcome TEXT NOT NULL, rule_id TEXT NOT NULL,
  PRIMARY KEY(match_id,target)
);
CREATE INDEX task44_recent ON task44_evidence(category,target,verified);
CREATE INDEX task44_rule_history ON task44_evidence(rule_id,verified);
CREATE INDEX task44_reports ON task41_reports(created DESC);
CREATE TABLE task44_cases (
  id TEXT PRIMARY KEY, target TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  source TEXT NOT NULL, event TEXT NOT NULL UNIQUE, rule_revision INTEGER NOT NULL,
  reason TEXT NOT NULL, evidence TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL CHECK(state IN ('pending','active','released','expired','dismissed')),
  created INTEGER NOT NULL, starts INTEGER NOT NULL, until_ms INTEGER NOT NULL,
  reviewed INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1,
  appeal TEXT NOT NULL DEFAULT '', reply TEXT NOT NULL DEFAULT '', updated INTEGER NOT NULL,
  CHECK(until_ms>starts AND until_ms-starts<=86400000)
);
CREATE INDEX task44_case_owner ON task44_cases(target,state,until_ms);
CREATE INDEX task44_expiry ON task44_cases(state,until_ms);
CREATE INDEX task44_updated ON task44_cases(updated DESC);
CREATE INDEX task44_appeals ON task44_cases(updated) WHERE appeal<>'' AND reply='';
/* One indexed deadline in the existing authentication query. Independent of permanent bans. */
CREATE TRIGGER task44_create_limit AFTER INSERT ON task44_cases WHEN NEW.state='active' BEGIN
  INSERT OR REPLACE INTO task12_metadata(key,value)
    SELECT 'task44:'||NEW.target,MAX(until_ms) FROM task44_cases WHERE target=NEW.target AND state='active';
END;
CREATE TRIGGER task44_change_limit AFTER UPDATE OF state,until_ms ON task44_cases BEGIN
  DELETE FROM task12_metadata WHERE key='task44:'||NEW.target;
  INSERT OR REPLACE INTO task12_metadata(key,value)
    SELECT 'task44:'||NEW.target,MAX(until_ms) FROM task44_cases WHERE target=NEW.target AND state='active' HAVING COUNT(*)>0;
END;
CREATE TRIGGER task44_drop_limit AFTER DELETE ON task44_cases BEGIN
  DELETE FROM task12_metadata WHERE key='task44:'||OLD.target;
  INSERT OR REPLACE INTO task12_metadata(key,value)
    SELECT 'task44:'||OLD.target,MAX(until_ms) FROM task44_cases WHERE target=OLD.target AND state='active' HAVING COUNT(*)>0;
END;
CREATE TABLE task44_log (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, actor TEXT NOT NULL,
  source TEXT NOT NULL, action TEXT NOT NULL, ref TEXT NOT NULL,
  result TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', notify TEXT NOT NULL DEFAULT '',
  attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX task44_pending_notice ON task44_log(seq) WHERE notify<>'';
CREATE TABLE task44_operators (
  user_id TEXT PRIMARY KEY REFERENCES task12_users(id) ON DELETE CASCADE,
  telegram TEXT NOT NULL UNIQUE, chat TEXT NOT NULL CHECK(chat=telegram),
  binding TEXT NOT NULL UNIQUE, created INTEGER NOT NULL,
  proof TEXT NOT NULL, proof_until INTEGER NOT NULL
);
CREATE TRIGGER task44_lost_admin AFTER DELETE ON task18_admin_roles BEGIN
  DELETE FROM task44_operators WHERE user_id=OLD.user_id;
END;
CREATE TRIGGER task44_lost_account AFTER UPDATE OF role,banned,deleted ON task12_users
WHEN NEW.banned=1 OR NEW.deleted=1 OR (OLD.role IN ('admin','super_admin') AND NEW.role='user') BEGIN
  DELETE FROM task44_operators WHERE user_id=NEW.id;
END;
CREATE TRIGGER task44_erased AFTER UPDATE OF deleted ON task12_users WHEN NEW.deleted=1 BEGIN
  DELETE FROM task44_evidence WHERE target=NEW.id;
  DELETE FROM task44_cases WHERE target=NEW.id;
  UPDATE task44_log SET notify='' WHERE notify=NEW.id;
END;
CREATE TABLE task44_updates (
  id INTEGER PRIMARY KEY, received INTEGER NOT NULL
);
CREATE INDEX task44_seen ON task44_updates(received);
CREATE TABLE task44_delivery (
  binding TEXT NOT NULL REFERENCES task44_operators(binding) ON DELETE CASCADE,
  key TEXT NOT NULL, body TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'queued',
  attempts INTEGER NOT NULL DEFAULT 0, due INTEGER NOT NULL, updated INTEGER NOT NULL,
  error TEXT NOT NULL DEFAULT '', PRIMARY KEY(binding,key)
);
CREATE INDEX task44_due ON task44_delivery(state,due);
CREATE INDEX task44_signals ON task31_alert_incidents(updated_at);
