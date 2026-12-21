/* V7.0 Admin & Shared Wallet Backend Completion (sequential after 0090_task72_interval_sources.sql).
 * 1. Enforces single posted reversal per adjustment posting.
 * 2. Append-only server-side operation event journal for cross-device pending adjustment recovery.
 */

CREATE UNIQUE INDEX IF NOT EXISTS idx_task74_adj_single_reversal
  ON task74_wallet_adjustments(source_posting_id)
  WHERE direction='reversal' AND source_posting_id<>'' AND state='posted';

CREATE TABLE IF NOT EXISTS task74_wallet_operation_events (
  id TEXT PRIMARY KEY CHECK(length(id) BETWEEN 1 AND 120),
  operation_id TEXT NOT NULL CHECK(length(operation_id) BETWEEN 1 AND 128),
  event_type TEXT NOT NULL CHECK(event_type IN ('preview','execute_attempt','posted','failed','reconcile_required','lookup','reconciled_posted','replay_attempt','reversal_posted','reversal_failed')),
  state TEXT NOT NULL,
  actor_user_id TEXT NOT NULL,
  actor_username TEXT NOT NULL DEFAULT '',
  detail_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(detail_json)),
  request_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_task74_wallet_op_events ON task74_wallet_operation_events(operation_id, created_at DESC);
CREATE TRIGGER IF NOT EXISTS task74_wallet_op_events_no_update BEFORE UPDATE ON task74_wallet_operation_events
BEGIN SELECT RAISE(ABORT,'task74_audit_immutable'); END;
CREATE TRIGGER IF NOT EXISTS task74_wallet_op_events_no_delete BEFORE DELETE ON task74_wallet_operation_events
BEGIN SELECT RAISE(ABORT,'task74_audit_immutable'); END;
