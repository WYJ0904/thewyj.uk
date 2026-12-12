/* Only owner-scoped pointers enter the queue. No payloads or device notifications. */
CREATE TABLE task42_flows (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, latest INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 0, trigger_type TEXT NOT NULL DEFAULT '',
  grant_id TEXT NOT NULL DEFAULT '', auth_revision INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
CREATE INDEX task42_owner ON task42_flows(user_id,trigger_type,active);
CREATE TABLE task42_versions (
  flow TEXT NOT NULL REFERENCES task42_flows(id) ON DELETE CASCADE,
  version INTEGER NOT NULL, rule TEXT NOT NULL, saved_at TEXT NOT NULL,
  PRIMARY KEY(flow,version)
);
CREATE TABLE task42_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT, flow TEXT NOT NULL,
  version INTEGER NOT NULL, grant_id TEXT NOT NULL,
  source TEXT NOT NULL, record_id TEXT NOT NULL, revision INTEGER NOT NULL,
  created TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  status TEXT NOT NULL DEFAULT 'waiting', started TEXT, finished TEXT,
  branch TEXT, completed INTEGER NOT NULL DEFAULT 0, receipts TEXT NOT NULL DEFAULT '[]',
  attempts INTEGER NOT NULL DEFAULT 0, error TEXT NOT NULL DEFAULT '',
  FOREIGN KEY(flow,version) REFERENCES task42_versions(flow,version) ON DELETE CASCADE,
  UNIQUE(flow,source,record_id,revision)
);
CREATE INDEX task42_history ON task42_runs(flow,id DESC);
CREATE INDEX task42_work ON task42_runs(status,started,id);
CREATE INDEX task42_retention ON task42_runs(created);
CREATE TABLE task42_templates (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, description TEXT NOT NULL, definition TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX task42_library ON task42_templates(user_id,updated_at);
CREATE TABLE task42_links (
  share_id TEXT PRIMARY KEY REFERENCES task14_shares(id) ON DELETE CASCADE,
  template TEXT NOT NULL REFERENCES task42_templates(id) ON DELETE CASCADE
);
CREATE INDEX task42_template_links ON task42_links(template);
CREATE TRIGGER task42_unlink BEFORE DELETE ON task42_templates BEGIN
  UPDATE task14_shares SET state='deleted',content_text='',deleted_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE id IN (SELECT share_id FROM task42_links WHERE template=OLD.id);
END;
CREATE TRIGGER task42_finance_create AFTER INSERT ON task16_finance_transactions
WHEN NEW.status='active' AND NEW.source_kind!='legacy_import' BEGIN
  INSERT INTO task42_runs(flow,version,grant_id,source,record_id,revision)
  SELECT id,active,grant_id,trigger_type,NEW.id,NEW.revision FROM task42_flows
  WHERE user_id=NEW.user_id AND active>0 AND (trigger_type='saved' OR trigger_type=CASE WHEN (NEW.currency_review_required=1 OR NEW.currency NOT IN ('CNY','USD','EUR','JPY','HKD','GBP') OR NEW.amount_exponent IS NOT (CASE WHEN NEW.currency='JPY' THEN 0 ELSE 2 END) OR NEW.reconciliation_state IN ('review','pending')) THEN 'review' WHEN NEW.reconciliation_state='confirmed' THEN 'confirmed' END)
  ON CONFLICT(flow,source,record_id,revision) DO NOTHING;
END;
CREATE TRIGGER task42_finance_change AFTER UPDATE ON task16_finance_transactions
WHEN NEW.status='active' AND NEW.source_kind!='legacy_import' AND (
  OLD.reconciliation_state!=NEW.reconciliation_state OR OLD.currency_review_required!=NEW.currency_review_required
  OR OLD.category_id!=NEW.category_id) BEGIN
  INSERT INTO task42_runs(flow,version,grant_id,source,record_id,revision)
  SELECT id,active,grant_id,trigger_type,NEW.id,NEW.revision FROM task42_flows
  WHERE user_id=NEW.user_id AND active>0 AND ((trigger_type='category' AND OLD.category_id!=NEW.category_id) OR
    ((OLD.reconciliation_state!=NEW.reconciliation_state OR OLD.currency_review_required!=NEW.currency_review_required)
      AND trigger_type=CASE WHEN (NEW.currency_review_required=1 OR NEW.currency NOT IN ('CNY','USD','EUR','JPY','HKD','GBP') OR NEW.amount_exponent IS NOT (CASE WHEN NEW.currency='JPY' THEN 0 ELSE 2 END) OR NEW.reconciliation_state IN ('review','pending')) THEN 'review' WHEN NEW.reconciliation_state='confirmed' THEN 'confirmed' END))
  ON CONFLICT(flow,source,record_id,revision) DO NOTHING;
END;
CREATE TRIGGER task42_inbox AFTER INSERT ON task27_notifications
WHEN NEW.source_event NOT LIKE 'workflow_%' AND NEW.deleted_at='' BEGIN
  INSERT INTO task42_runs(flow,version,grant_id,source,record_id,revision)
  SELECT id,active,grant_id,trigger_type,NEW.id,0 FROM task42_flows
  WHERE user_id=NEW.user_id AND active>0 AND trigger_type='inbox'
  ON CONFLICT(flow,source,record_id,revision) DO NOTHING;
END;
/* The Task34 receipt advances the cursor in the same transaction as the message. */
CREATE TRIGGER task42_receipt AFTER INSERT ON task27_notifications
WHEN NEW.source_event='workflow_action' BEGIN
  UPDATE task42_runs SET completed=completed+1,
    receipts=json_insert(receipts,'$[#]',json_object('id',NEW.id,'at',NEW.created_at))
  WHERE id=CAST(substr(NEW.event_key,5) AS INTEGER) AND status='running'
    AND NEW.event_key='w42:'||id||':'||completed;
END;
CREATE TRIGGER task42_stop AFTER UPDATE OF grant_id ON task42_flows
WHEN NEW.grant_id!=OLD.grant_id BEGIN
  UPDATE task42_runs SET status=CASE WHEN completed>0 THEN 'partial' ELSE 'cancelled' END,
    finished=NEW.updated_at,error='stopped' WHERE flow=NEW.id AND grant_id=OLD.grant_id AND status IN ('waiting','running');
END;
CREATE TRIGGER task42_rights_0_INSERT AFTER INSERT ON task13_user_memberships BEGIN
  UPDATE task42_flows SET auth_revision=auth_revision+1 WHERE user_id=NEW.user_id;
END;
CREATE TRIGGER task42_rights_0_UPDATE AFTER UPDATE ON task13_user_memberships BEGIN
  UPDATE task42_flows SET auth_revision=auth_revision+1 WHERE user_id=NEW.user_id;
END;
CREATE TRIGGER task42_rights_0_DELETE AFTER DELETE ON task13_user_memberships BEGIN
  UPDATE task42_flows SET auth_revision=auth_revision+1 WHERE user_id=OLD.user_id;
END;
CREATE TRIGGER task42_rights_1_INSERT AFTER INSERT ON task13_user_entitlement_overrides BEGIN
  UPDATE task42_flows SET auth_revision=auth_revision+1 WHERE user_id=NEW.user_id;
END;
CREATE TRIGGER task42_rights_1_UPDATE AFTER UPDATE ON task13_user_entitlement_overrides BEGIN
  UPDATE task42_flows SET auth_revision=auth_revision+1 WHERE user_id=NEW.user_id;
END;
CREATE TRIGGER task42_rights_1_DELETE AFTER DELETE ON task13_user_entitlement_overrides BEGIN
  UPDATE task42_flows SET auth_revision=auth_revision+1 WHERE user_id=OLD.user_id;
END;
