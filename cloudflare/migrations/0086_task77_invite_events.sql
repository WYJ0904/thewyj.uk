-- Additive Task77 migration: signed DS refund/reconciliation receipts and non-sensitive Task74 audit events.
-- No triggers; preserves 0077_task77_invites.sql and all historical data untouched.

CREATE TABLE IF NOT EXISTS task77_signed_events (
  event_id TEXT PRIMARY KEY CHECK(length(event_id)>=16 AND length(event_id)<=96),
  kind TEXT NOT NULL CHECK(kind IN ('wallet_refund','wallet_refund_partial','wallet_refund_unconfirmed','reconcile')),
  source TEXT NOT NULL,
  buyer TEXT NOT NULL,
  operation_id TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('applied','ignored','review_required','already_reversed','not_found')),
  refund_micros INTEGER NOT NULL DEFAULT 0 CHECK(refund_micros>=0),
  original_micros INTEGER NOT NULL DEFAULT 0 CHECK(original_micros>=0),
  receipt_json TEXT NOT NULL,
  received_at TEXT NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS task77_signed_events_source ON task77_signed_events(source, received_at);

CREATE TABLE IF NOT EXISTS task77_audit_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL CHECK(event_type IN (
    'sale_settled',
    'reward_revoked',
    'sale_blocked',
    'cap_reached',
    'wallet_refund_applied',
    'partial_refund_review',
    'unconfirmed_refund_ignored',
    'abuse_review_flagged'
  )),
  sale_seq INTEGER,
  month TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT '',
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS task77_audit_events_time ON task77_audit_events(created_at, event_type);
CREATE INDEX IF NOT EXISTS task77_audit_events_month ON task77_audit_events(month, event_type);
