/* Task74: Complete Aeris x DS unified admin console backend schema.
 * Sequential migration after 0086_task77_invite_events.sql. All audit tables are append-only.
 */

CREATE TABLE IF NOT EXISTS task74_audit_chain (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE CHECK(length(id) BETWEEN 1 AND 120),
  prev_hash TEXT NOT NULL CHECK(length(prev_hash)=64),
  entry_hash TEXT NOT NULL UNIQUE CHECK(length(entry_hash)=64),
  actor_user_id TEXT NOT NULL CHECK(length(actor_user_id) BETWEEN 1 AND 128),
  actor_username TEXT NOT NULL DEFAULT '',
  actor_role TEXT NOT NULL CHECK(actor_role IN ('admin','super_admin','user','system')),
  domain TEXT NOT NULL CHECK(length(domain) BETWEEN 1 AND 48),
  action TEXT NOT NULL CHECK(length(action) BETWEEN 1 AND 80),
  target_type TEXT NOT NULL CHECK(length(target_type) BETWEEN 1 AND 48),
  target_id TEXT NOT NULL DEFAULT '',
  success INTEGER NOT NULL CHECK(success IN (0,1)),
  reason TEXT NOT NULL DEFAULT '',
  payload_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(payload_json)),
  request_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_task74_audit_domain ON task74_audit_chain(domain, seq DESC);
CREATE INDEX IF NOT EXISTS idx_task74_audit_target ON task74_audit_chain(target_type, target_id, seq DESC);
CREATE TRIGGER IF NOT EXISTS task74_audit_no_update BEFORE UPDATE ON task74_audit_chain
BEGIN SELECT RAISE(ABORT,'task74_audit_immutable'); END;
CREATE TRIGGER IF NOT EXISTS task74_audit_no_delete BEFORE DELETE ON task74_audit_chain
BEGIN SELECT RAISE(ABORT,'task74_audit_immutable'); END;

CREATE TABLE IF NOT EXISTS task74_confirmation_tokens (
  token_digest TEXT PRIMARY KEY CHECK(length(token_digest) BETWEEN 32 AND 128),
  actor_user_id TEXT NOT NULL CHECK(length(actor_user_id) BETWEEN 1 AND 128),
  session_digest TEXT NOT NULL CHECK(length(session_digest) BETWEEN 16 AND 128),
  action_kind TEXT NOT NULL CHECK(length(action_kind) BETWEEN 1 AND 64),
  payload_sha256 TEXT NOT NULL CHECK(length(payload_sha256)=64),
  preview_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(preview_json)),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  consumed_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_task74_confirm_expires ON task74_confirmation_tokens(expires_at);

CREATE TABLE IF NOT EXISTS task74_wallet_adjustments (
  id TEXT PRIMARY KEY CHECK(length(id) BETWEEN 1 AND 120),
  operation_id TEXT NOT NULL UNIQUE CHECK(length(operation_id) BETWEEN 1 AND 128),
  target_user_id TEXT NOT NULL CHECK(length(target_user_id) BETWEEN 1 AND 128),
  product TEXT NOT NULL CHECK(product IN ('aeris','ds','shared')),
  fund_type TEXT NOT NULL CHECK(fund_type IN ('paid','gift')),
  direction TEXT NOT NULL CHECK(direction IN ('credit','debit','reversal')),
  amount_micros INTEGER NOT NULL CHECK(amount_micros > 0 AND amount_micros <= 1000000000000),
  currency TEXT NOT NULL DEFAULT 'CNY' CHECK(currency='CNY'),
  gift_expires_at INTEGER,
  source_ref TEXT NOT NULL DEFAULT '',
  source_posting_id TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 5 AND 500),
  actor_user_id TEXT NOT NULL CHECK(length(actor_user_id) BETWEEN 1 AND 128),
  actor_username TEXT NOT NULL DEFAULT '',
  stepup_scope TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('pending','posted','failed','reconcile_required')),
  ds_posting_id TEXT NOT NULL DEFAULT '',
  ds_receipt_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(ds_receipt_json)),
  error_code TEXT NOT NULL DEFAULT '',
  request_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_task74_adj_target ON task74_wallet_adjustments(target_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_task74_adj_state ON task74_wallet_adjustments(state, created_at DESC);
CREATE TRIGGER IF NOT EXISTS task74_adj_no_delete BEFORE DELETE ON task74_wallet_adjustments
BEGIN SELECT RAISE(ABORT,'task74_adjustment_immutable'); END;
CREATE TRIGGER IF NOT EXISTS task74_adj_immutable BEFORE UPDATE ON task74_wallet_adjustments
WHEN NEW.id IS NOT OLD.id
  OR NEW.operation_id IS NOT OLD.operation_id
  OR NEW.target_user_id IS NOT OLD.target_user_id
  OR NEW.product IS NOT OLD.product
  OR NEW.fund_type IS NOT OLD.fund_type
  OR NEW.direction IS NOT OLD.direction
  OR NEW.amount_micros IS NOT OLD.amount_micros
  OR NEW.currency IS NOT OLD.currency
  OR NEW.gift_expires_at IS NOT OLD.gift_expires_at
  OR NEW.source_ref IS NOT OLD.source_ref
  OR NEW.source_posting_id IS NOT OLD.source_posting_id
  OR NEW.reason IS NOT OLD.reason
  OR NEW.actor_user_id IS NOT OLD.actor_user_id
  OR NEW.stepup_scope IS NOT OLD.stepup_scope
  OR NEW.created_at IS NOT OLD.created_at
  OR OLD.state = 'posted'
BEGIN SELECT RAISE(ABORT,'task74_adjustment_immutable'); END;

CREATE TABLE IF NOT EXISTS task74_config_versions (
  id TEXT PRIMARY KEY CHECK(length(id) BETWEEN 1 AND 120),
  version_number INTEGER NOT NULL UNIQUE CHECK(version_number >= 1),
  status TEXT NOT NULL CHECK(status IN ('draft','scheduled','active','superseded','rolled_back','publish_failed')),
  scope TEXT NOT NULL CHECK(scope IN ('aeris','ds','both')),
  config_json TEXT NOT NULL CHECK(json_valid(config_json)),
  config_sha256 TEXT NOT NULL CHECK(length(config_sha256)=64),
  diff_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(diff_json)),
  impact_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(impact_json)),
  reason TEXT NOT NULL DEFAULT '',
  effective_at TEXT NOT NULL DEFAULT '',
  parent_version INTEGER,
  rollback_from_version INTEGER,
  created_by TEXT NOT NULL,
  published_by TEXT NOT NULL DEFAULT '',
  ds_sync_status TEXT NOT NULL DEFAULT 'not_required' CHECK(ds_sync_status IN ('not_required','pending','synced','failed')),
  ds_sync_receipt_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(ds_sync_receipt_json)),
  created_at TEXT NOT NULL,
  published_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_task74_config_status ON task74_config_versions(status, version_number DESC);

CREATE TABLE IF NOT EXISTS task74_config_audit (
  id TEXT PRIMARY KEY,
  config_id TEXT NOT NULL,
  version_number INTEGER NOT NULL,
  action TEXT NOT NULL,
  actor_user_id TEXT NOT NULL,
  actor_username TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT '',
  meta_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(meta_json)),
  request_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS task74_config_audit_no_update BEFORE UPDATE ON task74_config_audit
BEGIN SELECT RAISE(ABORT,'task74_audit_immutable'); END;
CREATE TRIGGER IF NOT EXISTS task74_config_audit_no_delete BEFORE DELETE ON task74_config_audit
BEGIN SELECT RAISE(ABORT,'task74_audit_immutable'); END;

CREATE TABLE IF NOT EXISTS task74_support_grants (
  id TEXT PRIMARY KEY CHECK(length(id) BETWEEN 1 AND 120),
  user_id TEXT NOT NULL REFERENCES task12_users(id),
  requested_by_admin_id TEXT NOT NULL DEFAULT '',
  granted_to_admin_id TEXT NOT NULL DEFAULT '',
  purpose TEXT NOT NULL CHECK(length(trim(purpose)) BETWEEN 5 AND 500),
  scopes_json TEXT NOT NULL CHECK(json_valid(scopes_json)),
  target_resources_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(target_resources_json)),
  status TEXT NOT NULL CHECK(status IN ('requested','active','revoked','expired','rejected')),
  duration_minutes INTEGER NOT NULL CHECK(duration_minutes BETWEEN 15 AND 1440),
  token_digest TEXT NOT NULL DEFAULT '',
  requested_at TEXT NOT NULL,
  approved_at TEXT NOT NULL DEFAULT '',
  expires_at TEXT NOT NULL DEFAULT '',
  revoked_at TEXT NOT NULL DEFAULT '',
  revoked_by TEXT NOT NULL DEFAULT '',
  revoke_reason TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_task74_support_user ON task74_support_grants(user_id, status, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_task74_support_admin ON task74_support_grants(granted_to_admin_id, status, expires_at);

CREATE TABLE IF NOT EXISTS task74_support_access_audit (
  id TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL DEFAULT '',
  admin_user_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  scope_used TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  resource_ref TEXT NOT NULL DEFAULT '',
  redaction_summary TEXT NOT NULL DEFAULT '',
  outcome TEXT NOT NULL CHECK(outcome IN ('allowed','denied')),
  error_code TEXT NOT NULL DEFAULT '',
  request_id TEXT NOT NULL DEFAULT '',
  accessed_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_task74_support_audit_user ON task74_support_access_audit(target_user_id, accessed_at DESC);
CREATE TRIGGER IF NOT EXISTS task74_support_audit_no_update BEFORE UPDATE ON task74_support_access_audit
BEGIN SELECT RAISE(ABORT,'task74_audit_immutable'); END;
CREATE TRIGGER IF NOT EXISTS task74_support_audit_no_delete BEFORE DELETE ON task74_support_access_audit
BEGIN SELECT RAISE(ABORT,'task74_audit_immutable'); END;

CREATE TABLE IF NOT EXISTS task74_operating_expenses (
  id TEXT PRIMARY KEY CHECK(length(id) BETWEEN 1 AND 120),
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 160),
  category TEXT NOT NULL CHECK(category IN ('server','cloudflare','chatgpt','google_ai_pro','domain','email','other')),
  amount_minor INTEGER NOT NULL CHECK(amount_minor >= 0),
  currency TEXT NOT NULL CHECK(currency IN ('CNY','USD','EUR','JPY')),
  fx_rate_to_cny TEXT NOT NULL DEFAULT '',
  fx_source TEXT NOT NULL DEFAULT '',
  fx_observed_at TEXT NOT NULL DEFAULT '',
  billing_cycle TEXT NOT NULL CHECK(billing_cycle IN ('one_time','monthly','quarterly','yearly')),
  allocation_start TEXT NOT NULL,
  allocation_end TEXT NOT NULL,
  evidence_ref TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','archived')),
  created_by TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_task74_expenses_period ON task74_operating_expenses(status, allocation_start, allocation_end);

CREATE TABLE IF NOT EXISTS task74_operating_expense_audit (
  id TEXT PRIMARY KEY,
  expense_id TEXT NOT NULL,
  action TEXT NOT NULL,
  actor_user_id TEXT NOT NULL,
  actor_username TEXT NOT NULL DEFAULT '',
  before_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(before_json)),
  after_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(after_json)),
  reason TEXT NOT NULL DEFAULT '',
  request_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS task74_expense_audit_no_update BEFORE UPDATE ON task74_operating_expense_audit
BEGIN SELECT RAISE(ABORT,'task74_audit_immutable'); END;
CREATE TRIGGER IF NOT EXISTS task74_expense_audit_no_delete BEFORE DELETE ON task74_operating_expense_audit
BEGIN SELECT RAISE(ABORT,'task74_audit_immutable'); END;

CREATE TABLE IF NOT EXISTS task74_alert_channel_configs (
  channel TEXT PRIMARY KEY CHECK(channel IN ('in_app','telegram','email')),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
  min_severity TEXT NOT NULL CHECK(min_severity IN ('info','warn','error','critical')),
  mode TEXT NOT NULL DEFAULT 'immediate' CHECK(mode IN ('immediate','digest')),
  escalation_minutes INTEGER NOT NULL DEFAULT 30 CHECK(escalation_minutes BETWEEN 1 AND 1440),
  throttle_minutes INTEGER NOT NULL DEFAULT 15 CHECK(throttle_minutes BETWEEN 1 AND 1440),
  recipients_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(recipients_json)),
  updated_by TEXT NOT NULL DEFAULT 'system',
  updated_at TEXT NOT NULL
);
INSERT OR IGNORE INTO task74_alert_channel_configs
  (channel,enabled,min_severity,mode,escalation_minutes,throttle_minutes,recipients_json,updated_by,updated_at)
VALUES
  ('in_app',1,'warn','digest',60,15,'[]','system','2026-12-21T00:00:00.000Z'),
  ('telegram',0,'critical','immediate',15,15,'[]','system','2026-12-21T00:00:00.000Z'),
  ('email',0,'error','immediate',30,30,'[]','system','2026-12-21T00:00:00.000Z');

CREATE TABLE IF NOT EXISTS task74_alert_events (
  id TEXT PRIMARY KEY CHECK(length(id) BETWEEN 1 AND 120),
  dedup_key TEXT NOT NULL CHECK(length(dedup_key) BETWEEN 1 AND 200),
  source_domain TEXT NOT NULL CHECK(length(source_domain) BETWEEN 1 AND 64),
  severity TEXT NOT NULL CHECK(severity IN ('info','warn','error','critical')),
  status TEXT NOT NULL CHECK(status IN ('open','acknowledged','escalated','resolved')),
  title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 160),
  summary TEXT NOT NULL DEFAULT '' CHECK(length(summary) <= 500),
  occurrence_count INTEGER NOT NULL DEFAULT 1 CHECK(occurrence_count >= 1),
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  claimed_by TEXT NOT NULL DEFAULT '',
  claimed_at TEXT NOT NULL DEFAULT '',
  escalated_at TEXT NOT NULL DEFAULT '',
  resolved_by TEXT NOT NULL DEFAULT '',
  resolved_at TEXT NOT NULL DEFAULT '',
  resolution_note TEXT NOT NULL DEFAULT '',
  related_type TEXT NOT NULL DEFAULT '',
  related_id TEXT NOT NULL DEFAULT '',
  meta_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(meta_json)),
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_task74_alerts_dedup ON task74_alert_events(dedup_key, status);
CREATE INDEX IF NOT EXISTS idx_task74_alerts_status ON task74_alert_events(status, severity, last_seen_at DESC);

CREATE TABLE IF NOT EXISTS task74_alert_deliveries (
  id TEXT PRIMARY KEY CHECK(length(id) BETWEEN 1 AND 120),
  event_id TEXT NOT NULL REFERENCES task74_alert_events(id),
  channel TEXT NOT NULL CHECK(channel IN ('in_app','telegram','email')),
  event_phase TEXT NOT NULL CHECK(event_phase IN ('open','escalated','resolved')),
  delivery_key TEXT NOT NULL UNIQUE CHECK(length(delivery_key) BETWEEN 1 AND 240),
  status TEXT NOT NULL CHECK(status IN ('queued','sending','sent','failed','skipped_unconfigured','simulated_test')),
  recipient_ref TEXT NOT NULL DEFAULT '',
  attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts >= 0),
  next_retry_at TEXT NOT NULL DEFAULT '',
  last_error_code TEXT NOT NULL DEFAULT '',
  provider_message_id TEXT NOT NULL DEFAULT '',
  sent_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_task74_deliveries_retry ON task74_alert_deliveries(status, next_retry_at);

CREATE TABLE IF NOT EXISTS task74_alert_audit (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  action TEXT NOT NULL,
  actor_user_id TEXT NOT NULL,
  actor_username TEXT NOT NULL DEFAULT '',
  meta_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(meta_json)),
  request_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS task74_alert_audit_no_update BEFORE UPDATE ON task74_alert_audit
BEGIN SELECT RAISE(ABORT,'task74_audit_immutable'); END;
CREATE TRIGGER IF NOT EXISTS task74_alert_audit_no_delete BEFORE DELETE ON task74_alert_audit
BEGIN SELECT RAISE(ABORT,'task74_audit_immutable'); END;
