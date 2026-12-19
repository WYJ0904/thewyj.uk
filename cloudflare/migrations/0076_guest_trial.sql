/* Short-lived capability digests only. No guest IPs, messages or decryption keys. */
CREATE TABLE task76_sessions (
  id TEXT PRIMARY KEY, expires INTEGER NOT NULL, owner TEXT UNIQUE REFERENCES task12_users(id) ON DELETE CASCADE,
  language TEXT NOT NULL DEFAULT '', locale TEXT NOT NULL DEFAULT '', quiz TEXT NOT NULL DEFAULT '{}',
  claimed_at INTEGER
) STRICT;
CREATE INDEX task76_expiry ON task76_sessions(expires);
CREATE TABLE task76_ai (
  id TEXT PRIMARY KEY, session TEXT NOT NULL, day TEXT NOT NULL, address_tag TEXT NOT NULL,
  ceiling INTEGER NOT NULL CHECK(ceiling>0), cost INTEGER NOT NULL CHECK(cost BETWEEN 0 AND ceiling),
  status TEXT NOT NULL DEFAULT 'held' CHECK(status IN ('held','done','review')),
  created INTEGER NOT NULL, question TEXT NOT NULL DEFAULT '', answer TEXT NOT NULL DEFAULT ''
) STRICT;
CREATE INDEX task76_day ON task76_ai(day,address_tag);
CREATE INDEX task76_history ON task76_ai(session,created);
CREATE TABLE task76_rooms (
  room TEXT PRIMARY KEY REFERENCES task38_rooms(id) ON DELETE CASCADE,
  sponsor TEXT NOT NULL, expires TEXT NOT NULL
) STRICT;
CREATE INDEX task76_room_sponsor ON task76_rooms(sponsor,expires);
CREATE TABLE task76_receipts (
  share TEXT PRIMARY KEY REFERENCES task22_shares(id) ON DELETE CASCADE,
  acknowledged INTEGER
) STRICT;
CREATE TRIGGER task76_erase AFTER UPDATE OF deleted ON task12_users WHEN NEW.deleted=1
BEGIN
  DELETE FROM task76_sessions WHERE owner=NEW.id;
END;
CREATE TRIGGER task76_anonymize AFTER DELETE ON task76_sessions
BEGIN
  UPDATE task76_ai SET session='',question='',answer='' WHERE session=OLD.id;
END;
