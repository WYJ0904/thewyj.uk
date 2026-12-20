/* Each active usage sample has a second, immutable breakdown. Durations are
   reconstructed from exact entitlement and object boundaries, never polling. */
CREATE TABLE task72_interval_sources (
  seq INTEGER PRIMARY KEY REFERENCES task72_samples(seq),
  staff INTEGER NOT NULL CHECK(staff IN (0,1)),
  rights TEXT NOT NULL CHECK(json_valid(rights)),
  overrides TEXT NOT NULL CHECK(json_valid(overrides)),
  occupied TEXT NOT NULL CHECK(json_valid(occupied)),
  grants TEXT NOT NULL CHECK(json_valid(grants)),
  protection INTEGER NOT NULL CHECK(protection IN (0,1))
) STRICT;
CREATE TRIGGER task72_source_frozen BEFORE UPDATE ON task72_interval_sources
BEGIN SELECT RAISE(ABORT,'immutable storage interval'); END;
CREATE TRIGGER task72_source_keep BEFORE DELETE ON task72_interval_sources
BEGIN SELECT RAISE(ABORT,'immutable storage interval'); END;
CREATE TRIGGER task72_sample_frozen BEFORE UPDATE ON task72_samples
BEGIN SELECT RAISE(ABORT,'immutable storage sample'); END;

CREATE VIEW task72_occupied_until(subject,bytes,until_ms) AS
SELECT s.owner_ref,f.size_bytes,1000*CASE WHEN s.state='active' THEN unixepoch(s.expires_at)
  ELSE min(unixepoch(s.expires_at),(SELECT max(unixepoch(g.expires_at)) FROM task22_download_grants g
    WHERE g.share_id=s.id AND g.state IN ('active','completed'))) END
FROM task22_shares s JOIN task22_share_files f ON f.share_id=s.id
WHERE s.owner_kind='user' AND (s.state='active' OR (s.state='delete_pending' AND s.deletion_reason='download_limit'))
UNION ALL SELECT owner_ref,size_bytes,1000*unixepoch(expires_at) FROM task38_files WHERE state='published'
UNION ALL SELECT user_id,byte_size,9007199254740991 FROM task50_media WHERE status!='deleted'
UNION ALL SELECT subject,bytes,9007199254740991 FROM task71_remote WHERE state='stored';

CREATE TRIGGER task72_capture_interval AFTER INSERT ON task72_samples BEGIN
  INSERT INTO task72_interval_sources
  SELECT NEW.seq,
    u.role IN ('admin','super_admin') OR u.banned OR u.deleted OR
    EXISTS(SELECT 1 FROM task18_admin_roles WHERE user_id=o.subject AND role='admin') OR
    EXISTS(SELECT 1 FROM task71_ds_staff WHERE subject=o.subject AND active=1),
    (SELECT json_group_array(json_object('plan_code',m.plan_code,'starts_at',m.starts_at,'expires_at',m.expires_at,
      'is_lifetime',m.is_lifetime OR p.lifetime,'source',m.source,
      'metadata_json',CASE WHEN json_valid(m.metadata_json) THEN
        CASE WHEN json_type(m.metadata_json,'$.entitlements_snapshot') IS NOT NULL THEN
          json_object('language',json_extract(m.metadata_json,'$.language'),'entitlements_snapshot',json_extract(m.metadata_json,'$.entitlements_snapshot'))
        ELSE json_object('language',json_extract(m.metadata_json,'$.language')) END ELSE '{}' END,
      'entitlements_csv',(SELECT group_concat(entitlement_code) FROM task13_membership_entitlements e WHERE e.plan_code=m.plan_code)))
      FROM task13_user_memberships m JOIN task13_membership_plans p ON p.code=m.plan_code
      WHERE m.user_id=o.subject AND m.status='active'),
    (SELECT json_group_array(json_object('entitlement_code',entitlement_code,'allowed',allowed))
      FROM task13_user_entitlement_overrides WHERE user_id=o.subject),
    (SELECT json_group_array(json_array(until_ms,n)) FROM
      (SELECT until_ms,sum(bytes) AS n FROM task72_occupied_until
        WHERE subject=o.subject AND until_ms>NEW.observed_at GROUP BY until_ms ORDER BY until_ms)),
    (SELECT json_group_array(json_array(starts_at,expires_at,bytes)) FROM task71_grants g
      WHERE g.subject=o.subject AND g.expires_at>NEW.observed_at AND g.starts_at<o.ends_at
        AND NOT EXISTS(SELECT 1 FROM task72_orders m WHERE m.id=g.grant_id AND m.cycle_id=o.cycle_id AND m.state='metering')),
    EXISTS(SELECT 1 FROM task72_protection WHERE subject=o.subject)
    FROM task72_orders o JOIN task12_users u ON u.id=o.subject WHERE o.id=NEW.order_id;
  SELECT RAISE(ABORT,'missing storage interval') WHERE changes()!=1;
END;

CREATE TRIGGER task72_rights_task12_users_UPDATE AFTER UPDATE OF role,banned,deleted ON task12_users
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.id,OLD.id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task12_users'
    FROM task72_meter_state WHERE subject IN (NEW.id,OLD.id);
END;

CREATE TRIGGER task72_rights_task18_admin_roles_INSERT AFTER INSERT ON task18_admin_roles
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.user_id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task18_admin_roles'
    FROM task72_meter_state WHERE subject IN (NEW.user_id);
END;

CREATE TRIGGER task72_rights_task18_admin_roles_UPDATE AFTER UPDATE OF role,user_id ON task18_admin_roles
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.user_id,OLD.user_id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task18_admin_roles'
    FROM task72_meter_state WHERE subject IN (NEW.user_id,OLD.user_id);
END;

CREATE TRIGGER task72_rights_task18_admin_roles_DELETE AFTER DELETE ON task18_admin_roles
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (OLD.user_id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task18_admin_roles'
    FROM task72_meter_state WHERE subject IN (OLD.user_id);
END;

CREATE TRIGGER task72_rights_task71_ds_staff_INSERT AFTER INSERT ON task71_ds_staff
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.subject)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task71_ds_staff'
    FROM task72_meter_state WHERE subject IN (NEW.subject);
END;

CREATE TRIGGER task72_rights_task71_ds_staff_UPDATE AFTER UPDATE OF active,subject ON task71_ds_staff
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.subject,OLD.subject)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task71_ds_staff'
    FROM task72_meter_state WHERE subject IN (NEW.subject,OLD.subject);
END;

CREATE TRIGGER task72_rights_task71_ds_staff_DELETE AFTER DELETE ON task71_ds_staff
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (OLD.subject)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task71_ds_staff'
    FROM task72_meter_state WHERE subject IN (OLD.subject);
END;

CREATE TRIGGER task72_rights_task13_user_memberships_INSERT AFTER INSERT ON task13_user_memberships
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.user_id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task13_user_memberships'
    FROM task72_meter_state WHERE subject IN (NEW.user_id);
END;

CREATE TRIGGER task72_rights_task13_user_memberships_UPDATE AFTER UPDATE OF plan_code,status,is_lifetime,starts_at,expires_at,source,metadata_json,user_id ON task13_user_memberships
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.user_id,OLD.user_id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task13_user_memberships'
    FROM task72_meter_state WHERE subject IN (NEW.user_id,OLD.user_id);
END;

CREATE TRIGGER task72_rights_task13_user_memberships_DELETE AFTER DELETE ON task13_user_memberships
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (OLD.user_id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task13_user_memberships'
    FROM task72_meter_state WHERE subject IN (OLD.user_id);
END;

CREATE TRIGGER task72_rights_task13_user_entitlement_overrides_INSERT AFTER INSERT ON task13_user_entitlement_overrides
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.user_id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task13_user_entitlement_overrides'
    FROM task72_meter_state WHERE subject IN (NEW.user_id);
END;

CREATE TRIGGER task72_rights_task13_user_entitlement_overrides_UPDATE AFTER UPDATE OF entitlement_code,allowed,user_id ON task13_user_entitlement_overrides
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.user_id,OLD.user_id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task13_user_entitlement_overrides'
    FROM task72_meter_state WHERE subject IN (NEW.user_id,OLD.user_id);
END;

CREATE TRIGGER task72_rights_task13_user_entitlement_overrides_DELETE AFTER DELETE ON task13_user_entitlement_overrides
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (OLD.user_id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task13_user_entitlement_overrides'
    FROM task72_meter_state WHERE subject IN (OLD.user_id);
END;

CREATE TRIGGER task72_rights_task22_download_grants_INSERT AFTER INSERT ON task22_download_grants
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (SELECT owner_ref FROM task22_shares WHERE id IN (NEW.share_id))) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task22_download_grants'
    FROM task72_meter_state WHERE subject IN (SELECT owner_ref FROM task22_shares WHERE id IN (NEW.share_id));
END;

CREATE TRIGGER task72_rights_task22_download_grants_UPDATE AFTER UPDATE OF share_id,state,expires_at ON task22_download_grants
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (SELECT owner_ref FROM task22_shares WHERE id IN (NEW.share_id,OLD.share_id))) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task22_download_grants'
    FROM task72_meter_state WHERE subject IN (SELECT owner_ref FROM task22_shares WHERE id IN (NEW.share_id,OLD.share_id));
END;

CREATE TRIGGER task72_rights_task22_download_grants_DELETE AFTER DELETE ON task22_download_grants
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (SELECT owner_ref FROM task22_shares WHERE id IN (OLD.share_id))) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task22_download_grants'
    FROM task72_meter_state WHERE subject IN (SELECT owner_ref FROM task22_shares WHERE id IN (OLD.share_id));
END;

CREATE TRIGGER task72_rights_task22_share_files_UPDATE AFTER UPDATE OF size_bytes,share_id ON task22_share_files
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (SELECT owner_ref FROM task22_shares WHERE id IN (NEW.share_id,OLD.share_id))) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task22_share_files'
    FROM task72_meter_state WHERE subject IN (SELECT owner_ref FROM task22_shares WHERE id IN (NEW.share_id,OLD.share_id));
END;

CREATE TRIGGER task72_rights_task22_shares_UPDATE AFTER UPDATE OF owner_kind,owner_ref,deletion_reason ON task22_shares
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.owner_ref,OLD.owner_ref)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task22_shares'
    FROM task72_meter_state WHERE subject IN (NEW.owner_ref,OLD.owner_ref);
END;

CREATE TRIGGER task72_rights_task71_remote_UPDATE AFTER UPDATE OF subject ON task71_remote
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.subject,OLD.subject)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task71_remote'
    FROM task72_meter_state WHERE subject IN (NEW.subject,OLD.subject);
END;

CREATE TRIGGER task72_rights_task71_grants_UPDATE AFTER UPDATE OF subject ON task71_grants
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.subject,OLD.subject)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task71_grants'
    FROM task72_meter_state WHERE subject IN (NEW.subject,OLD.subject);
END;

CREATE TRIGGER task72_rights_task50_media_UPDATE AFTER UPDATE OF user_id ON task50_media
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.user_id,OLD.user_id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task50_media'
    FROM task72_meter_state WHERE subject IN (NEW.user_id,OLD.user_id);
END;

CREATE TRIGGER task72_rights_task38_files_UPDATE AFTER UPDATE OF owner_ref ON task38_files
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (NEW.owner_ref,OLD.owner_ref)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task38_files'
    FROM task72_meter_state WHERE subject IN (NEW.owner_ref,OLD.owner_ref);
END;

CREATE TRIGGER task72_rights_task13_membership_entitlements_INSERT AFTER INSERT ON task13_membership_entitlements
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (SELECT user_id FROM task13_user_memberships WHERE plan_code IN (NEW.plan_code))) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task13_membership_entitlements'
    FROM task72_meter_state WHERE subject IN (SELECT user_id FROM task13_user_memberships WHERE plan_code IN (NEW.plan_code));
END;

CREATE TRIGGER task72_rights_task13_membership_entitlements_UPDATE AFTER UPDATE OF plan_code,entitlement_code ON task13_membership_entitlements
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (SELECT user_id FROM task13_user_memberships WHERE plan_code IN (NEW.plan_code,OLD.plan_code))) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task13_membership_entitlements'
    FROM task72_meter_state WHERE subject IN (SELECT user_id FROM task13_user_memberships WHERE plan_code IN (NEW.plan_code,OLD.plan_code));
END;

CREATE TRIGGER task72_rights_task13_membership_entitlements_DELETE AFTER DELETE ON task13_membership_entitlements
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (SELECT user_id FROM task13_user_memberships WHERE plan_code IN (OLD.plan_code))) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task13_membership_entitlements'
    FROM task72_meter_state WHERE subject IN (SELECT user_id FROM task13_user_memberships WHERE plan_code IN (OLD.plan_code));
END;

CREATE TRIGGER task72_rights_task13_membership_plans_UPDATE AFTER UPDATE OF lifetime ON task13_membership_plans
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject IN (SELECT user_id FROM task13_user_memberships WHERE plan_code IN (NEW.code,OLD.code))) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task13_membership_plans'
    FROM task72_meter_state WHERE subject IN (SELECT user_id FROM task13_user_memberships WHERE plan_code IN (NEW.code,OLD.code));
END;
