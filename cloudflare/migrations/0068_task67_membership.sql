UPDATE task13_membership_plans SET purchasable=0
 WHERE code IN ('japanese_lifetime','dual_language_lifetime','all_access_lifetime');
UPDATE task13_membership_plans SET price_cents=3000 WHERE code='all_access_monthly';

CREATE TABLE IF NOT EXISTS task67_direct_terms (
  order_id TEXT PRIMARY KEY REFERENCES task13_payment_orders(id) ON DELETE CASCADE,
  renew INTEGER NOT NULL CHECK(renew IN (0,1))
);

CREATE TABLE IF NOT EXISTS task67_operations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES task12_users(id),
  request_key TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('direct','wallet','renewal')),
  plan TEXT NOT NULL REFERENCES task13_membership_plans(code),
  language TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK(amount>0),
  renew INTEGER NOT NULL CHECK(renew IN (0,1)),
  state TEXT NOT NULL CHECK(state IN ('pending','applied','declined')),
  lease TEXT NOT NULL,
  snapshot TEXT,
  receipt TEXT,
  created TEXT NOT NULL,
  updated TEXT NOT NULL,
  UNIQUE(user_id,request_key)
);
CREATE UNIQUE INDEX IF NOT EXISTS task67_one_pending ON task67_operations(user_id) WHERE state='pending';
CREATE INDEX IF NOT EXISTS task67_recovery ON task67_operations(state,updated);
CREATE TABLE IF NOT EXISTS task67_credits (
  source_id TEXT PRIMARY KEY,
  membership_id TEXT NOT NULL UNIQUE,
  operation_id TEXT NOT NULL REFERENCES task67_operations(id),
  micros INTEGER NOT NULL CHECK(micros>=0)
);
CREATE TABLE IF NOT EXISTS task67_subscriptions (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL,
  language TEXT NOT NULL,
  membership_id TEXT NOT NULL UNIQUE,
  due TEXT NOT NULL,
  enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
  updated TEXT NOT NULL,
  PRIMARY KEY(user_id,plan,language)
);
CREATE INDEX IF NOT EXISTS task67_due ON task67_subscriptions(enabled,due);

CREATE TABLE IF NOT EXISTS task67_codes (
  id TEXT PRIMARY KEY, digest TEXT UNIQUE NOT NULL, plan TEXT NOT NULL REFERENCES task13_membership_plans(code),
  language TEXT NOT NULL, days INTEGER NOT NULL CHECK(days BETWEEN 1 AND 3650),
  max_uses INTEGER NOT NULL CHECK(max_uses BETWEEN 1 AND 10000),
  target TEXT NOT NULL, issuer TEXT NOT NULL, created TEXT NOT NULL, expires TEXT NOT NULL,
  revoked TEXT, revoked_by TEXT
);
CREATE TABLE IF NOT EXISTS task67_redemptions (
  code_id TEXT NOT NULL REFERENCES task67_codes(id), user_id TEXT NOT NULL,
  membership_id TEXT NOT NULL UNIQUE, redeemed TEXT NOT NULL,
  PRIMARY KEY(code_id,user_id)
);

CREATE TRIGGER IF NOT EXISTS task67_block_insert BEFORE INSERT ON task13_user_memberships
WHEN EXISTS(SELECT 1 FROM task67_operations WHERE user_id=NEW.user_id AND state='pending')
BEGIN SELECT RAISE(ABORT,'membership_busy'); END;

CREATE TRIGGER IF NOT EXISTS task67_block_update BEFORE UPDATE ON task13_user_memberships
WHEN NEW.status!='expired' AND EXISTS(SELECT 1 FROM task67_operations WHERE user_id=OLD.user_id AND state='pending')
BEGIN SELECT RAISE(ABORT,'membership_busy'); END;

CREATE TRIGGER IF NOT EXISTS task67_block_order_change BEFORE UPDATE OF status ON task13_payment_orders
WHEN OLD.status='user_paid' AND EXISTS(SELECT 1 FROM task67_operations WHERE user_id=OLD.user_id AND state='pending')
BEGIN SELECT RAISE(ABORT,'membership_busy'); END;

CREATE TRIGGER IF NOT EXISTS task67_block_refund BEFORE INSERT ON task32_membership_refunds
WHEN EXISTS(SELECT 1 FROM task67_credits WHERE source_id='direct:'||NEW.payment_order_id)
 OR EXISTS(SELECT 1 FROM task67_operations WHERE user_id=NEW.user_id AND state='pending')
BEGIN SELECT RAISE(ABORT,'membership_refund_locked'); END;

CREATE TRIGGER IF NOT EXISTS task67_stop_cancelled AFTER UPDATE OF status ON task13_user_memberships
WHEN NEW.status='cancelled'
BEGIN UPDATE task67_subscriptions SET enabled=0,updated=NEW.updated_at WHERE membership_id=NEW.id; END;

CREATE TRIGGER IF NOT EXISTS task67_stop_lifetime AFTER INSERT ON task13_user_memberships
WHEN NEW.plan_code='all_access_lifetime' AND NEW.status='active'
BEGIN UPDATE task67_subscriptions SET enabled=0,updated=NEW.updated_at WHERE user_id=NEW.user_id; END;

CREATE TRIGGER IF NOT EXISTS task67_restore_lifetime AFTER UPDATE ON task13_user_memberships
WHEN NEW.plan_code='all_access_lifetime' AND NEW.status='active'
BEGIN UPDATE task67_subscriptions SET enabled=0,updated=NEW.updated_at WHERE user_id=NEW.user_id; END;

CREATE TRIGGER IF NOT EXISTS task67_order_guard BEFORE INSERT ON task13_payment_orders
WHEN NEW.status='pending_payment' AND (EXISTS(SELECT 1 FROM task67_operations WHERE user_id=NEW.user_id AND state='pending')
 OR EXISTS(SELECT 1 FROM task13_user_memberships WHERE user_id=NEW.user_id AND status='active' AND plan_code='all_access_lifetime'))
BEGIN SELECT RAISE(ABORT,'membership_busy'); END;

CREATE INDEX IF NOT EXISTS task67_gift_history ON task67_redemptions(user_id,redeemed);
CREATE INDEX IF NOT EXISTS task67_order_history ON task67_operations(user_id,created);
