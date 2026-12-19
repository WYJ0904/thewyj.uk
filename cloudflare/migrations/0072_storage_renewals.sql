CREATE TABLE task72_cycles (
  cycle_id TEXT PRIMARY KEY NOT NULL, starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL,
  evidence_sha256 TEXT NOT NULL CHECK(length(evidence_sha256)=64 AND evidence_sha256 NOT GLOB '*[^0-9a-f]*'),
  verified_at INTEGER NOT NULL, valid_until INTEGER NOT NULL,
  CHECK(ends_at>starts_at AND valid_until>verified_at AND starts_at>=0)
) STRICT;
CREATE TRIGGER task72_exclusive_period BEFORE INSERT ON task72_cycles BEGIN
  SELECT RAISE(ABORT,'overlapping storage period') WHERE EXISTS(
    SELECT 1 FROM task72_cycles WHERE starts_at<NEW.ends_at AND NEW.starts_at<ends_at);
END;
CREATE TRIGGER task72_immutable_period BEFORE UPDATE ON task72_cycles BEGIN
  SELECT RAISE(ABORT,'immutable storage period');
END;

CREATE TABLE task72_offers (
  code TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('fixed','transfer','once','metered')),
  bytes INTEGER NOT NULL CHECK(CASE kind WHEN 'fixed' THEN bytes=10000000000
    WHEN 'metered' THEN bytes=0 ELSE bytes BETWEEN 1 AND 9007199254740991 END),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1))
) STRICT;
INSERT INTO task72_offers VALUES('fixed','fixed',10000000000,1),('meter','metered',0,1);
CREATE UNIQUE INDEX task72_mode ON task72_offers(kind) WHERE kind IN ('fixed','metered');
CREATE TRIGGER task72_immutable_offer BEFORE UPDATE OF code,kind,bytes ON task72_offers BEGIN
  SELECT RAISE(ABORT,'use a new offer code');
END;
CREATE TABLE task72_plans (
  subject TEXT PRIMARY KEY NOT NULL REFERENCES task12_users(id),
  revision INTEGER NOT NULL DEFAULT 0, current_code TEXT REFERENCES task72_offers(code),
  current_bytes INTEGER NOT NULL DEFAULT 0, next_bytes INTEGER NOT NULL DEFAULT 0,
  next_code TEXT REFERENCES task72_offers(code), paid_until INTEGER NOT NULL DEFAULT 0,
  locale TEXT NOT NULL DEFAULT 'zh', failed_cycle TEXT, updated_at INTEGER NOT NULL
) STRICT;
CREATE INDEX task72_due ON task72_plans(paid_until) WHERE next_code IS NOT NULL;

CREATE TABLE task72_orders (
  id TEXT PRIMARY KEY NOT NULL, subject TEXT NOT NULL REFERENCES task72_plans(subject),
  revision INTEGER NOT NULL, code TEXT NOT NULL REFERENCES task72_offers(code),
  cycle_id TEXT NOT NULL REFERENCES task72_cycles(cycle_id), locale TEXT NOT NULL,
  bytes INTEGER NOT NULL CHECK(bytes>=0), target_bytes INTEGER NOT NULL CHECK(target_bytes>=0),
  growth INTEGER NOT NULL CHECK(growth IN (0,1)), offset_bytes INTEGER NOT NULL CHECK(offset_bytes>=0),
  starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('quoted','processing','applied','declined','metering')),
  renewal INTEGER NOT NULL CHECK(renewal IN (0,1)), created_at INTEGER NOT NULL,
  CHECK(starts_at<ends_at)
) STRICT;
CREATE UNIQUE INDEX task72_busy ON task72_orders(subject) WHERE state='processing';
CREATE INDEX task72_open_meters ON task72_orders(subject,cycle_id,revision) WHERE state='metering';
CREATE UNIQUE INDEX task72_settled ON task72_orders(subject,revision) WHERE state='applied';
CREATE INDEX task72_order_history ON task72_orders(subject,created_at);

CREATE TRIGGER task72_meter BEFORE UPDATE OF state ON task72_orders
WHEN NEW.state='metering' AND OLD.state='processing' BEGIN
  SELECT RAISE(ABORT,'missing metered reservation') WHERE NOT EXISTS(
    SELECT 1 FROM task69_usage WHERE subject=NEW.subject AND product='aeris' AND operation_id=NEW.id
      AND order_id=NEW.id AND state='dispatched' AND maximum>0 AND collected=0);
  SELECT RAISE(ABORT,'stale metered order') WHERE NOT EXISTS(
    SELECT 1 FROM task72_plans p JOIN task72_offers o ON o.code=NEW.code
    WHERE p.subject=NEW.subject AND p.revision=NEW.revision AND o.kind='metered' AND NEW.bytes>0
      AND ((NEW.growth=0 AND p.paid_until<=NEW.starts_at)
        OR (NEW.growth=1 AND p.current_code=NEW.code AND p.paid_until=NEW.ends_at)));
  INSERT INTO task71_grants(grant_id,subject,bytes,starts_at,expires_at)
    VALUES(NEW.id,NEW.subject,NEW.bytes,NEW.starts_at,NEW.ends_at);
  UPDATE task72_plans SET current_code=NEW.code,current_bytes=0,
    next_code=CASE WHEN NEW.growth=1 THEN next_code ELSE NEW.code END,
    next_bytes=CASE WHEN NEW.growth=1 THEN next_bytes ELSE 0 END,revision=revision+1,
    locale=NEW.locale,paid_until=NEW.ends_at,failed_cycle=NULL,updated_at=NEW.created_at
    WHERE subject=NEW.subject;
END;

CREATE TRIGGER task72_fulfil BEFORE UPDATE OF state ON task72_orders
WHEN NEW.state='applied' AND OLD.state='processing' BEGIN
  SELECT RAISE(ABORT,'storage receipt mismatch') WHERE NOT EXISTS(
    SELECT 1 FROM task69_usage WHERE subject=NEW.subject AND product='aeris' AND operation_id=NEW.id
      AND order_id=NEW.id AND refunded=0 AND collected=maximum
      AND ((state='settled' AND collected>0 AND NEW.bytes>0)
        OR (state='released' AND maximum=0 AND NEW.bytes=0 AND NEW.target_bytes=0
          AND json_extract(quote_json,'$.rates[0].storage.enrollment')=1
          AND json_extract(result_json,'$.outcome')='success'
          AND EXISTS(SELECT 1 FROM task72_offers WHERE code=NEW.code AND kind='metered'))));
  SELECT RAISE(ABORT,'stale storage order') WHERE NOT EXISTS(
    SELECT 1 FROM task72_plans WHERE subject=NEW.subject AND revision=NEW.revision);
  SELECT RAISE(ABORT,'invalid fixed quantity') WHERE EXISTS(
    SELECT 1 FROM task72_offers WHERE code=NEW.code AND kind='fixed'
    AND (NEW.target_bytes<10000000000 OR NEW.target_bytes%10000000000<>0 OR NEW.bytes%10000000000<>0));
  INSERT INTO task71_grants(grant_id,subject,bytes,starts_at,expires_at)
    SELECT NEW.id,NEW.subject,NEW.bytes,NEW.starts_at,NEW.ends_at WHERE NEW.bytes>0;
  UPDATE task72_plans SET current_code=NEW.code,current_bytes=NEW.target_bytes,next_bytes=NEW.target_bytes,
    next_code=CASE WHEN (SELECT kind FROM task72_offers WHERE code=NEW.code)='once' THEN NULL ELSE NEW.code END,
    revision=revision+1,locale=NEW.locale,paid_until=NEW.ends_at,failed_cycle=NULL,updated_at=NEW.created_at
    WHERE subject=NEW.subject;
END;

CREATE TABLE task72_retained (
  share_id TEXT PRIMARY KEY NOT NULL REFERENCES task22_shares(id) ON DELETE CASCADE,
  subject TEXT NOT NULL REFERENCES task72_plans(subject), paid_until INTEGER NOT NULL
) STRICT;
CREATE INDEX task72_retained_owner ON task72_retained(subject,paid_until);
CREATE TRIGGER task72_keep_private AFTER INSERT ON task72_retained BEGIN
  UPDATE task22_shares SET expires_at=MAX(expires_at,strftime('%Y-%m-%dT%H:%M:%fZ',(NEW.paid_until+2592000000)/1000.0,'unixepoch'))
    WHERE id=NEW.share_id AND owner_kind='user' AND owner_ref=NEW.subject AND access_scope='private'
      AND state='active' AND one_time=0 AND unixepoch(expires_at,'subsec')>unixepoch('subsec');
  SELECT RAISE(ABORT,'private transfer unavailable') WHERE changes()<>1;
END;
CREATE TRIGGER task72_extend_private AFTER UPDATE OF paid_until ON task72_retained
WHEN NEW.paid_until>OLD.paid_until BEGIN
  UPDATE task22_shares SET expires_at=MAX(expires_at,strftime('%Y-%m-%dT%H:%M:%fZ',(NEW.paid_until+2592000000)/1000.0,'unixepoch'))
    WHERE id=NEW.share_id AND owner_kind='user' AND owner_ref=NEW.subject AND access_scope='private'
      AND state='active' AND one_time=0;
END;
CREATE TRIGGER task72_keep_renewal AFTER UPDATE OF paid_until ON task72_plans
WHEN NEW.paid_until>OLD.paid_until AND (SELECT kind FROM task72_offers WHERE code=NEW.current_code)='transfer' BEGIN
  UPDATE task72_retained SET paid_until=NEW.paid_until WHERE subject=NEW.subject AND paid_until=OLD.paid_until;
END;

CREATE TABLE task72_measurements (
  order_id TEXT PRIMARY KEY NOT NULL REFERENCES task72_orders(id),
  byte_ms TEXT NOT NULL CHECK(length(byte_ms) BETWEEN 1 AND 40 AND byte_ms NOT GLOB '*[^0-9]*'),
  evidence_sha256 TEXT NOT NULL CHECK(length(evidence_sha256)=64 AND evidence_sha256 NOT GLOB '*[^0-9a-f]*'),
  verified_at INTEGER NOT NULL
) STRICT;
CREATE TRIGGER task72_measurement_once BEFORE UPDATE ON task72_measurements BEGIN
  SELECT RAISE(ABORT,'immutable meter evidence');
END;

CREATE TABLE task72_protection (
  subject TEXT PRIMARY KEY NOT NULL REFERENCES task12_users(id),
  observed_at INTEGER NOT NULL, deadline INTEGER NOT NULL, generation TEXT NOT NULL UNIQUE,
  CHECK(deadline-observed_at=2592000000)
) STRICT;
CREATE TABLE task72_cleanup (
  generation TEXT NOT NULL, subject TEXT NOT NULL, domain TEXT NOT NULL, item_id TEXT NOT NULL,
  bytes INTEGER NOT NULL CHECK(bytes>0), state TEXT NOT NULL CHECK(state IN ('pending','complete','cancelled')),
  PRIMARY KEY(generation,domain,item_id)
) STRICT;
CREATE UNIQUE INDEX task72_cleanup_serial ON task72_cleanup(subject) WHERE state='pending';

CREATE TABLE task72_samples (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, order_id TEXT NOT NULL REFERENCES task72_orders(id),
  observed_at INTEGER NOT NULL, stored_bytes INTEGER NOT NULL CHECK(stored_bytes>=0),
  other_grants INTEGER NOT NULL CHECK(other_grants>=0), metered_bytes INTEGER NOT NULL CHECK(metered_bytes>0),
  protected INTEGER NOT NULL CHECK(protected IN (0,1)), source TEXT NOT NULL
) STRICT;
CREATE INDEX task72_samples_order ON task72_samples(order_id,seq);
CREATE VIEW task72_meter_state AS SELECT o.subject,o.id AS order_id,
  CAST(round(unixepoch('subsec')*1000) AS INTEGER) AS observed_at,
  COALESCE((SELECT sum(i.bytes) FROM task71_inventory i WHERE i.subject=o.subject AND i.reserved=0),0) AS stored_bytes,
  COALESCE((SELECT sum(g.bytes) FROM task71_grants g WHERE g.subject=o.subject
    AND NOT EXISTS(SELECT 1 FROM task72_orders m WHERE m.id=g.grant_id AND m.cycle_id=o.cycle_id AND m.state='metering')
    AND g.starts_at<=unixepoch('subsec')*1000 AND g.expires_at>unixepoch('subsec')*1000),0) AS other_grants,
  o.offset_bytes+o.bytes AS metered_bytes,
  EXISTS(SELECT 1 FROM task72_protection WHERE subject=o.subject) AS protected
  FROM task72_orders o WHERE o.state='metering' AND o.ends_at>unixepoch('subsec')*1000
    AND o.revision=(SELECT max(m.revision) FROM task72_orders m
      WHERE m.subject=o.subject AND m.cycle_id=o.cycle_id AND m.state='metering');

CREATE TRIGGER task72_meter_start AFTER UPDATE OF state ON task72_orders
WHEN NEW.state='metering' AND OLD.state='processing' BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'activation' FROM task72_meter_state WHERE order_id=NEW.id;
END;

CREATE TRIGGER task72_meter_task72_protection_INSERT AFTER INSERT ON task72_protection
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=NEW.subject) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task72_protection' FROM task72_meter_state WHERE subject=NEW.subject;
END;
CREATE TRIGGER task72_meter_task72_protection_DELETE AFTER DELETE ON task72_protection
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=OLD.subject) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task72_protection' FROM task72_meter_state WHERE subject=OLD.subject;
END;
CREATE TRIGGER task72_meter_task71_remote_INSERT AFTER INSERT ON task71_remote
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=NEW.subject) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task71_remote' FROM task72_meter_state WHERE subject=NEW.subject;
END;
CREATE TRIGGER task72_meter_task71_remote_UPDATE AFTER UPDATE OF state,bytes ON task71_remote
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=NEW.subject) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task71_remote' FROM task72_meter_state WHERE subject=NEW.subject;
END;
CREATE TRIGGER task72_meter_task71_remote_DELETE AFTER DELETE ON task71_remote
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=OLD.subject) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task71_remote' FROM task72_meter_state WHERE subject=OLD.subject;
END;
CREATE TRIGGER task72_meter_task71_grants_INSERT AFTER INSERT ON task71_grants
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=NEW.subject) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task71_grants' FROM task72_meter_state WHERE subject=NEW.subject;
END;
CREATE TRIGGER task72_meter_task71_grants_UPDATE AFTER UPDATE OF bytes,starts_at,expires_at ON task71_grants
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=NEW.subject) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task71_grants' FROM task72_meter_state WHERE subject=NEW.subject;
END;
CREATE TRIGGER task72_meter_task71_grants_DELETE AFTER DELETE ON task71_grants
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=OLD.subject) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task71_grants' FROM task72_meter_state WHERE subject=OLD.subject;
END;
CREATE TRIGGER task72_meter_task38_files_INSERT AFTER INSERT ON task38_files
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=NEW.owner_ref) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task38_files' FROM task72_meter_state WHERE subject=NEW.owner_ref;
END;
CREATE TRIGGER task72_meter_task38_files_UPDATE AFTER UPDATE OF state,owner_ref,expires_at ON task38_files
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=OLD.owner_ref) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task38_files' FROM task72_meter_state WHERE subject=OLD.owner_ref;
END;
CREATE TRIGGER task72_meter_task38_files_DELETE AFTER DELETE ON task38_files
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=OLD.owner_ref) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task38_files' FROM task72_meter_state WHERE subject=OLD.owner_ref;
END;
CREATE TRIGGER task72_meter_task50_media_INSERT AFTER INSERT ON task50_media
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=NEW.user_id) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task50_media' FROM task72_meter_state WHERE subject=NEW.user_id;
END;
CREATE TRIGGER task72_meter_task50_media_UPDATE AFTER UPDATE OF status,byte_size ON task50_media
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=NEW.user_id) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task50_media' FROM task72_meter_state WHERE subject=NEW.user_id;
END;
CREATE TRIGGER task72_meter_task50_media_DELETE AFTER DELETE ON task50_media
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=OLD.user_id) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task50_media' FROM task72_meter_state WHERE subject=OLD.user_id;
END;
CREATE TRIGGER task72_meter_task22_shares_UPDATE AFTER UPDATE OF state,expires_at ON task22_shares
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=NEW.owner_ref) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task22_shares' FROM task72_meter_state WHERE subject=NEW.owner_ref;
END;
CREATE TRIGGER task72_meter_task22_shares_DELETE AFTER DELETE ON task22_shares
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=OLD.owner_ref) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task22_shares' FROM task72_meter_state WHERE subject=OLD.owner_ref;
END;
CREATE TRIGGER task72_meter_task22_share_files_INSERT AFTER INSERT ON task22_share_files
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=(SELECT owner_ref FROM task22_shares WHERE id=NEW.share_id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task22_share_files' FROM task72_meter_state WHERE subject=(SELECT owner_ref FROM task22_shares WHERE id=NEW.share_id);
END;
CREATE TRIGGER task72_meter_task22_share_files_DELETE AFTER DELETE ON task22_share_files
WHEN EXISTS(SELECT 1 FROM task72_orders WHERE state='metering' AND subject=(SELECT owner_ref FROM task22_shares WHERE id=OLD.share_id)) BEGIN
  INSERT INTO task72_samples(order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,source)
    SELECT order_id,observed_at,stored_bytes,other_grants,metered_bytes,protected,'task22_share_files' FROM task72_meter_state WHERE subject=(SELECT owner_ref FROM task22_shares WHERE id=OLD.share_id);
END;

CREATE TABLE task72_cleanup_receipts (
  generation TEXT NOT NULL, domain TEXT NOT NULL, item_id TEXT NOT NULL,
  subject TEXT NOT NULL, bytes INTEGER NOT NULL, manifest TEXT NOT NULL CHECK(json_valid(manifest)),
  completed_at INTEGER, PRIMARY KEY(generation,domain,item_id),
  FOREIGN KEY(generation,domain,item_id) REFERENCES task72_cleanup(generation,domain,item_id)
) STRICT;
CREATE TRIGGER task72_receipt_guard BEFORE INSERT ON task72_cleanup_receipts BEGIN
  SELECT RAISE(ABORT,'stale storage cleanup') WHERE NOT EXISTS(
    SELECT 1 FROM task72_cleanup c JOIN task72_protection p ON p.generation=c.generation AND p.subject=c.subject
    JOIN task71_inventory i ON i.subject=c.subject AND i.domain=c.domain AND i.item_id=c.item_id AND i.bytes=c.bytes
    WHERE c.generation=NEW.generation AND c.domain=NEW.domain AND c.item_id=NEW.item_id
      AND c.subject=NEW.subject AND c.bytes=NEW.bytes AND c.state='pending' AND i.reserved=0
      AND NOT EXISTS(SELECT 1 FROM task72_orders WHERE subject=c.subject AND state='processing'));
END;

CREATE TABLE task72_checkpoint (
  id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL DEFAULT 0,
  protection TEXT NOT NULL DEFAULT '', renewal TEXT NOT NULL DEFAULT ''
) STRICT;
INSERT INTO task72_checkpoint(id) VALUES(1);

/* Keep retained private shares during file-level review. */
CREATE TRIGGER task72_hold_retained BEFORE UPDATE OF deletion_reason ON task22_shares
WHEN NEW.deletion_reason='expired' AND OLD.state='active' AND OLD.access_scope='private'
  AND EXISTS(SELECT 1 FROM task72_retained r WHERE r.share_id=OLD.id AND r.subject=OLD.owner_ref
    AND (EXISTS(SELECT 1 FROM task72_protection p WHERE p.subject=r.subject)
      OR EXISTS(SELECT 1 FROM task72_cleanup j WHERE j.subject=r.subject AND j.state='pending')
      OR EXISTS(SELECT 1 FROM task72_orders o WHERE o.subject=r.subject AND o.state='processing')))
BEGIN
  SELECT RAISE(IGNORE);
END;
