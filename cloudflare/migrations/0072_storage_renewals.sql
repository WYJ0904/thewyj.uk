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
  bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 9007199254740991),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1))
) STRICT;
CREATE TRIGGER task72_immutable_offer BEFORE UPDATE OF code,kind,bytes ON task72_offers BEGIN
  SELECT RAISE(ABORT,'use a new offer code');
END;
CREATE TABLE task72_plans (
  subject TEXT PRIMARY KEY NOT NULL REFERENCES task12_users(id),
  revision INTEGER NOT NULL DEFAULT 0, current_code TEXT REFERENCES task72_offers(code),
  next_code TEXT REFERENCES task72_offers(code), paid_until INTEGER NOT NULL DEFAULT 0,
  locale TEXT NOT NULL DEFAULT 'zh', failed_cycle TEXT, updated_at INTEGER NOT NULL
) STRICT;
CREATE INDEX task72_due ON task72_plans(paid_until) WHERE next_code IS NOT NULL;

CREATE TABLE task72_orders (
  id TEXT PRIMARY KEY NOT NULL, subject TEXT NOT NULL REFERENCES task72_plans(subject),
  revision INTEGER NOT NULL, code TEXT NOT NULL REFERENCES task72_offers(code),
  cycle_id TEXT NOT NULL REFERENCES task72_cycles(cycle_id), locale TEXT NOT NULL,
  bytes INTEGER NOT NULL CHECK(bytes>0), starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('quoted','processing','applied','declined','metering')),
  renewal INTEGER NOT NULL CHECK(renewal IN (0,1)), created_at INTEGER NOT NULL,
  CHECK(starts_at<ends_at)
) STRICT;
CREATE UNIQUE INDEX task72_busy ON task72_orders(subject) WHERE state IN ('processing','metering');
CREATE UNIQUE INDEX task72_settled ON task72_orders(subject,revision) WHERE state='applied';
CREATE INDEX task72_order_history ON task72_orders(subject,created_at);

CREATE TRIGGER task72_meter BEFORE UPDATE OF state ON task72_orders
WHEN NEW.state='metering' AND OLD.state='processing' BEGIN
  SELECT RAISE(ABORT,'missing metered reservation') WHERE NOT EXISTS(
    SELECT 1 FROM task69_usage WHERE subject=NEW.subject AND product='aeris' AND operation_id=NEW.id
      AND order_id=NEW.id AND state='dispatched' AND maximum>0 AND collected=0);
  SELECT RAISE(ABORT,'stale metered order') WHERE NOT EXISTS(
    SELECT 1 FROM task72_plans p JOIN task72_offers o ON o.code=NEW.code
    WHERE p.subject=NEW.subject AND p.revision=NEW.revision AND o.kind='metered' AND p.paid_until<=NEW.starts_at);
  INSERT INTO task71_grants(grant_id,subject,bytes,starts_at,expires_at)
    VALUES(NEW.id,NEW.subject,NEW.bytes,NEW.starts_at,NEW.ends_at);
  UPDATE task72_plans SET current_code=NEW.code,next_code=NEW.code,revision=revision+1,
    locale=NEW.locale,paid_until=NEW.ends_at,failed_cycle=NULL,updated_at=NEW.created_at
    WHERE subject=NEW.subject;
END;

CREATE TRIGGER task72_fulfil BEFORE UPDATE OF state ON task72_orders
WHEN NEW.state='applied' AND OLD.state='processing' BEGIN
  SELECT RAISE(ABORT,'storage receipt mismatch') WHERE NOT EXISTS(
    SELECT 1 FROM task69_usage WHERE subject=NEW.subject AND product='aeris' AND operation_id=NEW.id
      AND order_id=NEW.id AND state='settled' AND collected=maximum AND collected>0 AND refunded=0);
  SELECT RAISE(ABORT,'stale storage order') WHERE NOT EXISTS(
    SELECT 1 FROM task72_plans WHERE subject=NEW.subject AND revision=NEW.revision);
  INSERT INTO task71_grants(grant_id,subject,bytes,starts_at,expires_at)
    VALUES(NEW.id,NEW.subject,NEW.bytes,NEW.starts_at,NEW.ends_at);
  UPDATE task72_plans SET current_code=NEW.code,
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
  UPDATE task22_shares SET expires_at=MAX(expires_at,strftime('%Y-%m-%dT%H:%M:%fZ',NEW.paid_until/1000.0,'unixepoch'))
    WHERE id=NEW.share_id AND owner_kind='user' AND owner_ref=NEW.subject AND access_scope='private'
      AND state='active' AND one_time=0 AND unixepoch(expires_at,'subsec')>unixepoch('subsec');
  SELECT RAISE(ABORT,'private transfer unavailable') WHERE changes()<>1;
END;
CREATE TRIGGER task72_keep_renewal AFTER UPDATE OF paid_until ON task72_plans
WHEN NEW.paid_until>OLD.paid_until AND (SELECT kind FROM task72_offers WHERE code=NEW.current_code)='transfer' BEGIN
  UPDATE task22_shares SET expires_at=MAX(expires_at,strftime('%Y-%m-%dT%H:%M:%fZ',NEW.paid_until/1000.0,'unixepoch'))
    WHERE owner_kind='user' AND owner_ref=NEW.subject AND access_scope='private' AND state='active' AND one_time=0
      AND id IN (SELECT share_id FROM task72_retained WHERE subject=NEW.subject AND paid_until=OLD.paid_until);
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
