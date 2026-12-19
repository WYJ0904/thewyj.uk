CREATE TABLE task77_codes (
  subject TEXT PRIMARY KEY REFERENCES task12_users(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE CHECK(length(code)=32)
) STRICT;

CREATE TABLE task77_links (
  buyer TEXT PRIMARY KEY REFERENCES task12_users(id) ON DELETE CASCADE,
  inviter TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  linked TEXT NOT NULL,
  CHECK (buyer<>inviter)
) STRICT;
CREATE INDEX task77_incoming ON task77_links(inviter);

CREATE TABLE task77_sales (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  buyer TEXT NOT NULL UNIQUE,
  inviter TEXT NOT NULL,
  source TEXT NOT NULL UNIQUE,
  paid_at TEXT NOT NULL,
  month TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','applied','reversing','reversed','blocked')),
  settled TEXT,
  reversed TEXT,
  CHECK(buyer<>inviter)
) STRICT;
CREATE INDEX task77_month ON task77_sales(inviter,month,seq);
CREATE INDEX task77_work ON task77_sales(state,seq);

CREATE VIEW task77_eligible AS
 SELECT id FROM task12_users WHERE deleted=0 AND banned=0
 AND NOT EXISTS (SELECT 1 FROM task73_closures WHERE subject=task12_users.id)
 AND NOT EXISTS (SELECT 1 FROM task73_tombstones WHERE subject=task12_users.id);

CREATE VIEW task77_history AS
 SELECT user_id FROM task13_payment_orders WHERE status='approved' AND amount_cents>0
 UNION ALL SELECT user_id FROM task67_operations WHERE kind IN ('wallet','renewal') AND state='applied' AND amount>0
 UNION ALL SELECT user_id FROM task13_user_memberships WHERE source IN ('payment','wallet');

/* Capture only the first confirmed membership, never the order creation or a recharge. */
/* Enrollment is gated in the API. Existing enrolled pairs retain their events during a pause. */
CREATE TRIGGER task77_direct AFTER UPDATE OF status ON task13_payment_orders
WHEN NEW.status='approved' AND OLD.status='processing' AND NEW.amount_cents>0
 AND EXISTS (SELECT 1 FROM task77_links WHERE buyer=NEW.user_id)
BEGIN
 INSERT INTO task77_sales(buyer,inviter,source,paid_at,month)
 SELECT l.buyer,l.inviter,'direct:'||NEW.id,f.fulfilled_at,strftime('%Y-%m',f.fulfilled_at,'+8 hours')
 FROM task77_links l JOIN task13_payment_fulfillments f ON f.user_id=l.buyer
 JOIN task13_user_memberships m ON m.id=f.user_membership_id AND m.user_id=l.buyer
 WHERE l.buyer=NEW.user_id AND f.payment_order_id=NEW.id AND f.source='payment'
 AND f.plan_code=NEW.plan_code AND m.plan_code=f.plan_code AND m.source='payment'
 AND NOT EXISTS(SELECT 1 FROM task77_sales WHERE buyer=l.buyer);
END;

CREATE TRIGGER task77_wallet AFTER INSERT ON task13_user_memberships
WHEN NEW.source='wallet' AND EXISTS(SELECT 1 FROM task77_links WHERE buyer=NEW.user_id)
BEGIN
 INSERT INTO task77_sales(buyer,inviter,source,paid_at,month)
 SELECT l.buyer,l.inviter,'wallet:'||o.id,o.updated,strftime('%Y-%m',o.updated,'+8 hours')
 FROM task77_links l JOIN task67_operations o ON o.user_id=l.buyer
 WHERE l.buyer=NEW.user_id AND o.id=NEW.id AND o.kind='wallet' AND o.state='applied'
 AND o.plan=NEW.plan_code AND o.amount>0 AND json_extract(o.receipt,'$.paidMicros')=o.amount
 AND json_extract(o.receipt,'$.giftMicros')=0 AND json_extract(o.receipt,'$.state')='settled'
 AND json_extract(o.receipt,'$.operationId')=o.id
 AND NOT EXISTS(SELECT 1 FROM task77_sales WHERE buyer=l.buyer);
END;

/* Stable ordering is assigned on fulfillment, not by worker scheduling. Reversals do not reopen slots. */
CREATE VIEW task77_recipients AS
 SELECT seq,buyer AS subject FROM task77_sales
 UNION ALL
 SELECT s.seq,s.inviter FROM task77_sales s
 WHERE s.seq IN (SELECT p.seq FROM task77_sales p WHERE p.inviter=s.inviter AND p.month=s.month ORDER BY p.seq LIMIT 3);

CREATE TRIGGER task77_grant AFTER UPDATE OF state ON task77_sales
WHEN OLD.state='pending' AND NEW.state='applied'
BEGIN
 INSERT INTO task13_user_memberships(id,user_id,plan_code,starts_at,expires_at,status,source,source_ref,created_at,updated_at)
 SELECT lower(hex(randomblob(16))),subject,'all_access_monthly',begins,
   strftime('%Y-%m-%dT%H:%M:%SZ',begins,'+3 days'),'active','invitation','invite:'||NEW.seq,NEW.settled,NEW.settled
 FROM (SELECT r.subject,COALESCE((SELECT max(m.expires_at) FROM task13_user_memberships m
   WHERE m.user_id=r.subject AND m.plan_code='all_access_monthly' AND m.status='active'
   AND m.expires_at>NEW.settled),NEW.settled) AS begins
   FROM task77_recipients r WHERE r.seq=NEW.seq);
 UPDATE task67_subscriptions SET due=(SELECT expires_at FROM task13_user_memberships m
   WHERE m.user_id=task67_subscriptions.user_id AND m.source='invitation' AND m.source_ref='invite:'||NEW.seq),
   updated=NEW.settled WHERE plan='all_access_monthly' AND enabled=1
   AND user_id IN(SELECT subject FROM task77_recipients WHERE seq=NEW.seq);
END;

CREATE TRIGGER task77_refund AFTER INSERT ON task32_membership_refunds
WHEN NEW.refund_amount_cents>0
BEGIN
 UPDATE task77_sales SET state=CASE WHEN state='applied' THEN 'reversing' ELSE 'reversed' END,
 reversed=NEW.refunded_at WHERE source='direct:'||NEW.payment_order_id AND buyer=NEW.user_id
 AND state IN ('pending','applied','blocked');
END;

CREATE TRIGGER task77_revoke AFTER UPDATE OF state ON task77_sales
WHEN NEW.state='reversed' AND OLD.state='reversing'
BEGIN
 UPDATE task13_user_memberships SET status='cancelled',updated_at=NEW.reversed
 WHERE source='invitation' AND source_ref='invite:'||NEW.seq AND status='active' AND expires_at>NEW.reversed;
 UPDATE task67_subscriptions SET due=COALESCE((SELECT max(expires_at) FROM task13_user_memberships m
   WHERE m.user_id=task67_subscriptions.user_id AND plan_code='all_access_monthly' AND status='active'),due),
   updated=NEW.reversed WHERE plan='all_access_monthly' AND enabled=1
   AND user_id IN(SELECT subject FROM task77_recipients WHERE seq=NEW.seq);
END;

CREATE TRIGGER task77_erase AFTER UPDATE OF deleted ON task12_users
WHEN OLD.deleted=0 AND NEW.deleted=1
BEGIN
 DELETE FROM task77_codes WHERE subject=NEW.id;
 DELETE FROM task77_links WHERE buyer=NEW.id OR inviter=NEW.id;
 UPDATE task77_sales SET state='blocked' WHERE state='pending' AND (buyer=NEW.id OR inviter=NEW.id);
END;
