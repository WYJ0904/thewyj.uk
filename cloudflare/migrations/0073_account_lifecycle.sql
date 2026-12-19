CREATE TABLE task73_control(
  id INTEGER PRIMARY KEY CHECK(id=1), enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
  cursor TEXT NOT NULL DEFAULT ''
) STRICT;
INSERT INTO task73_control(id,enabled) VALUES(1,0);

CREATE TABLE task73_tombstones(subject TEXT PRIMARY KEY,deleted_at TEXT NOT NULL) STRICT;
INSERT INTO task73_tombstones SELECT id,coalesce(nullif(updated_at,''),strftime('%Y-%m-%dT%H:%M:%fZ','now')) FROM task12_users WHERE deleted=1;
CREATE TRIGGER task73_no_revive BEFORE UPDATE ON task12_users
WHEN NEW.deleted=0 AND EXISTS(SELECT 1 FROM task73_tombstones WHERE subject=NEW.id)
BEGIN SELECT RAISE(ABORT,'ACCOUNT_TOMBSTONE'); END;
CREATE TRIGGER task73_no_restore BEFORE INSERT ON task12_users
WHEN NEW.deleted=0 AND EXISTS(SELECT 1 FROM task73_tombstones WHERE subject=NEW.id)
BEGIN SELECT RAISE(ABORT,'ACCOUNT_TOMBSTONE'); END;
CREATE TRIGGER task73_no_remove BEFORE DELETE ON task73_tombstones
BEGIN SELECT RAISE(ABORT,'ACCOUNT_TOMBSTONE'); END;
CREATE TRIGGER task73_no_amend BEFORE UPDATE ON task73_tombstones
BEGIN SELECT RAISE(ABORT,'ACCOUNT_TOMBSTONE'); END;

CREATE TABLE task73_highest(subject TEXT PRIMARY KEY,days INTEGER NOT NULL CHECK(days IN (240,365,0))) STRICT;
CREATE VIEW task73_rights AS SELECT m.user_id AS subject,
 CASE WHEN m.is_lifetime=1 OR p.lifetime=1 OR m.plan_code LIKE '%lifetime' THEN 0
 WHEN m.plan_code='all_access_monthly' THEN 365
 WHEN m.plan_code IN ('legacy_all_monthly','trial_single_language','finance_monthly','notification_archive_access','dual_language_monthly','tools_monthly') THEN 240
 ELSE 0 END AS days
 FROM task13_user_memberships m LEFT JOIN task13_membership_plans p ON p.code=m.plan_code;
INSERT INTO task73_highest SELECT subject,CASE WHEN min(days)=0 THEN 0 ELSE max(days) END FROM task73_rights GROUP BY subject;
CREATE TRIGGER task73_join AFTER INSERT ON task13_user_memberships BEGIN
 INSERT INTO task73_highest SELECT subject,days FROM task73_rights WHERE subject=NEW.user_id
 ON CONFLICT(subject) DO UPDATE SET days=iif(min(days,excluded.days)=0,0,max(days,excluded.days));
END;
CREATE TRIGGER task73_change AFTER UPDATE OF user_id,plan_code,is_lifetime ON task13_user_memberships BEGIN
 INSERT INTO task73_highest SELECT subject,days FROM task73_rights WHERE subject=NEW.user_id
 ON CONFLICT(subject) DO UPDATE SET days=iif(min(days,excluded.days)=0,0,max(days,excluded.days));
END;

CREATE TABLE task73_notices(
 subject TEXT NOT NULL, due INTEGER NOT NULL, security_version INTEGER NOT NULL,
 id TEXT NOT NULL UNIQUE, claimed INTEGER NOT NULL, revision INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 1, sent INTEGER, status TEXT NOT NULL CHECK(status IN ('sending','sent','review','retry')),
 PRIMARY KEY(subject,due,revision)
) STRICT;
CREATE TABLE task73_closures(
 subject TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, due INTEGER NOT NULL,
 notice_id TEXT NOT NULL REFERENCES task73_notices(id), intent TEXT, closed INTEGER NOT NULL
) STRICT;
CREATE TABLE task73_policy(
 revision INTEGER PRIMARY KEY AUTOINCREMENT,
 standard INTEGER NOT NULL CHECK(standard BETWEEN 8 AND 36500),
 specialty INTEGER NOT NULL CHECK(specialty BETWEEN standard AND 36500),
 full_month INTEGER NOT NULL CHECK(full_month BETWEEN specialty AND 36500),
 actor TEXT NOT NULL, reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 240),
 changed INTEGER NOT NULL DEFAULT(unixepoch())
) STRICT;
INSERT INTO task73_policy(standard,specialty,full_month,actor,reason) VALUES(180,240,365,'migration','Task73');
CREATE TRIGGER task73_policy_admin BEFORE INSERT ON task73_policy
WHEN NOT EXISTS(SELECT 1 FROM task12_users WHERE id=NEW.actor AND role='super_admin' AND deleted=0 AND banned=0)
BEGIN SELECT RAISE(ABORT,'POLICY_FORBIDDEN'); END;
CREATE TRIGGER task73_policy_keep BEFORE DELETE ON task73_policy BEGIN SELECT RAISE(ABORT,'AUDIT_REQUIRED'); END;
CREATE TRIGGER task73_policy_fixed BEFORE UPDATE ON task73_policy BEGIN SELECT RAISE(ABORT,'AUDIT_REQUIRED'); END;
CREATE VIEW task73_clocks AS
 SELECT u.id AS subject,CASE WHEN u.role<>'user' OR EXISTS(SELECT 1 FROM task18_admin_roles r WHERE r.user_id=u.id)
 OR EXISTS(SELECT 1 FROM task71_ds_staff f WHERE f.subject=u.id AND f.active=1) THEN 0 ELSE CASE h.days WHEN 0 THEN 0 WHEN 365 THEN p.full_month WHEN 240 THEN p.specialty ELSE p.standard END END AS days,
 p.revision, h.days=0 AS permanent,
 (nullif(u.last_login_at,'') IS NOT NULL OR EXISTS(SELECT 1 FROM aeris_ds_sso_grants WHERE user_id=u.id)) AS logged_in,
 max(CAST(round(unixepoch(coalesce(nullif(u.last_login_at,''),u.registered_at),'subsec')*1000) AS INTEGER),
     coalesce((SELECT max(g.issued_at)*1000 FROM aeris_ds_sso_grants g WHERE g.user_id=u.id),0)) AS anchor,
 s.version AS security_version,CASE WHEN s.email_verified_at<>'' THEN s.verified_email END AS email,
 u.session_version, u.banned
 FROM task12_users u CROSS JOIN (SELECT * FROM task73_policy ORDER BY revision DESC LIMIT 1) p LEFT JOIN task73_highest h ON h.subject=u.id
 LEFT JOIN task27_security s ON s.user_id=u.id WHERE u.deleted=0;

CREATE VIEW task73_busy AS
 SELECT id AS subject FROM task12_users u WHERE
 EXISTS(SELECT 1 FROM task67_operations WHERE user_id=u.id AND state='pending')
 OR EXISTS(SELECT 1 FROM task69_usage WHERE subject=u.id AND state NOT IN ('quoted','settled','released','expired','refunded','declined'))
 OR EXISTS(SELECT 1 FROM task70_ai WHERE subject=u.id AND state IN ('held','sending','review'))
 OR EXISTS(SELECT 1 FROM task72_cleanup WHERE subject=u.id AND state='pending')
 OR EXISTS(SELECT 1 FROM task72_orders WHERE subject=u.id AND state IN ('processing','metering'))
 OR EXISTS(SELECT 1 FROM task13_payment_orders WHERE user_id=u.id AND status IN ('user_paid','processing'))
 OR EXISTS(SELECT 1 FROM task71_inventory WHERE subject=u.id AND reserved=1)
 OR EXISTS(SELECT 1 FROM aeris_ds_merges m WHERE m.state IN ('REGISTERED','STAGED')
    AND (m.keep_id=u.id OR m.actor_id=u.id OR m.config_id=u.id OR EXISTS(SELECT 1 FROM json_each(m.members_json) j WHERE j.value=u.id)));
CREATE TRIGGER task73_prevent_busy BEFORE UPDATE OF deleted ON task12_users
WHEN OLD.deleted=0 AND NEW.deleted=1 AND (SELECT enabled FROM task73_control WHERE id=1)=1
AND (EXISTS(SELECT 1 FROM task73_busy WHERE subject=NEW.id) OR EXISTS(SELECT 1 FROM task18_admin_roles WHERE user_id=NEW.id)
 OR NEW.role<>'user' OR EXISTS(SELECT 1 FROM task71_ds_staff WHERE subject=NEW.id AND active=1))
BEGIN SELECT RAISE(ABORT,'ACCOUNT_BUSY'); END;

CREATE TABLE task73_media_cleanup(
  media_id TEXT PRIMARY KEY, subject TEXT NOT NULL, object_key TEXT NOT NULL UNIQUE,
  bytes INTEGER NOT NULL, version TEXT, retry INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE INDEX task73_media_retry ON task73_media_cleanup(retry);
CREATE TRIGGER task73_closed AFTER UPDATE OF deleted ON task12_users WHEN OLD.deleted=0 AND NEW.deleted=1 BEGIN
 INSERT OR IGNORE INTO task73_tombstones VALUES(NEW.id,NEW.updated_at);
 UPDATE task67_subscriptions SET enabled=0,updated=NEW.updated_at WHERE user_id=NEW.id AND enabled=1;
 UPDATE task69_policy SET automatic=0,limit_micros=0,revision=revision+1 WHERE subject=NEW.id;
 UPDATE task72_plans SET next_code=NULL,next_bytes=0,revision=revision+1 WHERE subject=NEW.id;
 DELETE FROM task70_preferences WHERE subject=NEW.id;
 INSERT INTO task73_media_cleanup(media_id,subject,object_key,bytes)
 SELECT id,user_id,r2_key,byte_size FROM task50_media WHERE user_id=NEW.id AND (SELECT enabled FROM task73_control)=1;
 UPDATE task38_files SET state='purge' WHERE owner_ref=NEW.id AND state NOT IN ('purge','deleted')
  AND (SELECT enabled FROM task73_control)=1;
END;
CREATE TRIGGER task73_closed_membership BEFORE INSERT ON task67_operations
WHEN EXISTS(SELECT 1 FROM task73_tombstones WHERE subject=NEW.user_id)
BEGIN SELECT RAISE(ABORT,'ACCOUNT_CLOSED'); END;
CREATE TRIGGER task73_closed_billing BEFORE INSERT ON task69_usage
WHEN EXISTS(SELECT 1 FROM task73_tombstones WHERE subject=NEW.subject)
BEGIN SELECT RAISE(ABORT,'ACCOUNT_CLOSED'); END;
CREATE TRIGGER task73_closed_dispatch BEFORE UPDATE OF state ON task69_usage
WHEN NEW.state IN ('reserving','dispatching') AND EXISTS(SELECT 1 FROM task73_tombstones WHERE subject=NEW.subject)
BEGIN SELECT RAISE(ABORT,'ACCOUNT_CLOSED'); END;
CREATE TRIGGER task73_closed_ai BEFORE INSERT ON task70_ai
WHEN EXISTS(SELECT 1 FROM task73_tombstones WHERE subject=NEW.subject)
BEGIN SELECT RAISE(ABORT,'ACCOUNT_CLOSED'); END;
CREATE TRIGGER task73_closed_storage BEFORE INSERT ON task72_orders
WHEN EXISTS(SELECT 1 FROM task73_tombstones WHERE subject=NEW.subject)
BEGIN SELECT RAISE(ABORT,'ACCOUNT_CLOSED'); END;

CREATE TRIGGER task73_closed_eviction BEFORE INSERT ON task72_cleanup
WHEN EXISTS(SELECT 1 FROM task73_tombstones WHERE subject=NEW.subject)
BEGIN SELECT RAISE(ABORT,'ACCOUNT_CLOSED'); END;
