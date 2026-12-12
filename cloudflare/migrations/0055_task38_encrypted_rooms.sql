/* Keep v1 separate from Task14 plaintext rows, including on application rollback. */
CREATE TABLE task38_rooms (
  id TEXT PRIMARY KEY CHECK(length(id)=36 AND substr(id,1,4)='r38_'),
  owner_user_id TEXT REFERENCES task12_users(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  title TEXT NOT NULL CHECK(length(title)<=60),
  secure INTEGER NOT NULL CHECK(secure IN (0,1)),
  password_hash TEXT NOT NULL,
  invite_hash TEXT NOT NULL CHECK(length(invite_hash) IN (0,64)),
  epoch INTEGER NOT NULL DEFAULT 1 CHECK(epoch>=1),
  max_messages INTEGER NOT NULL CHECK(max_messages BETWEEN 1 AND 200),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  closed_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX idx_task38_owner ON task38_rooms(owner_user_id);
CREATE INDEX idx_task38_expiry ON task38_rooms(expires_at);

CREATE TABLE task38_members (
  room_id TEXT NOT NULL REFERENCES task38_rooms(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL CHECK(length(member_id)=32),
  token_hash TEXT NOT NULL CHECK(length(token_hash)=64),
  user_id TEXT NOT NULL,
  name TEXT NOT NULL CHECK(length(name)<=30),
  public_key TEXT NOT NULL CHECK(length(public_key)<=4096),
  fingerprint TEXT NOT NULL CHECK(length(fingerprint)=64),
  proof TEXT NOT NULL CHECK(length(proof)<=6000),
  joined_after INTEGER NOT NULL DEFAULT 0,
  last_seen TEXT NOT NULL,
  removed INTEGER NOT NULL DEFAULT 0 CHECK(removed IN (0,1,2)),
  PRIMARY KEY(room_id,member_id),
  UNIQUE(room_id,token_hash),
  UNIQUE(room_id,fingerprint)
);
CREATE INDEX idx_task38_user ON task38_members(user_id,room_id) WHERE user_id<>'';

CREATE TABLE task38_messages (
  room_id TEXT NOT NULL,
  seq INTEGER NOT NULL CHECK(seq>=1),
  message_id TEXT NOT NULL CHECK(length(message_id)=32),
  member_id TEXT NOT NULL,
  epoch INTEGER NOT NULL,
  ciphertext TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY(room_id,seq),
  UNIQUE(room_id,message_id),
  FOREIGN KEY(room_id,member_id) REFERENCES task38_members(room_id,member_id) ON DELETE CASCADE
);
CREATE INDEX idx_task38_visible ON task38_messages(room_id,seq) WHERE ciphertext<>'';

CREATE TABLE task38_revoked_invites (
  room_id TEXT NOT NULL REFERENCES task38_rooms(id) ON DELETE CASCADE,
  invite_hash TEXT NOT NULL,
  PRIMARY KEY(room_id,invite_hash)
);

CREATE TABLE task38_reports (
  room_id TEXT NOT NULL,
  reporter TEXT NOT NULL,
  target TEXT NOT NULL,
  reason TEXT NOT NULL CHECK(reason IN ('spam','abuse','other')),
  created_at TEXT NOT NULL,
  PRIMARY KEY(room_id,reporter,target),
  FOREIGN KEY(room_id,reporter) REFERENCES task38_members(room_id,member_id) ON DELETE CASCADE,
  FOREIGN KEY(room_id,target) REFERENCES task38_members(room_id,member_id) ON DELETE CASCADE
);

/* The message ID survives a FIFO eviction until expiry, without its ciphertext. */
CREATE TRIGGER task38_trim AFTER INSERT ON task38_messages BEGIN
  UPDATE task38_messages SET ciphertext=''
  WHERE room_id=NEW.room_id AND seq=NEW.seq-(SELECT max_messages FROM task38_rooms WHERE id=NEW.room_id)
    AND ciphertext<>'';
END;
CREATE TRIGGER task38_join AFTER INSERT ON task38_members BEGIN
  UPDATE task38_rooms SET epoch=epoch+1 WHERE id=NEW.room_id AND owner_id<>NEW.member_id;
END;
CREATE TRIGGER task38_remove AFTER UPDATE OF removed ON task38_members WHEN OLD.removed=0 AND NEW.removed<>0 BEGIN
  UPDATE task38_rooms SET epoch=epoch+1,invite_hash = CASE WHEN NEW.removed=1 THEN '' ELSE invite_hash END
  WHERE id=NEW.room_id;
END;
CREATE TRIGGER task38_erase_departed AFTER UPDATE OF user_id ON task38_members
WHEN OLD.removed<>0 AND OLD.user_id<>'' AND NEW.user_id='' BEGIN
  UPDATE task38_rooms SET epoch=epoch+1 WHERE id=NEW.room_id;
END;
CREATE TRIGGER task38_revoke AFTER UPDATE OF invite_hash ON task38_rooms
WHEN OLD.invite_hash<>'' AND NEW.invite_hash<>OLD.invite_hash AND NEW.closed_at='' BEGIN
  INSERT INTO task38_revoked_invites(room_id,invite_hash) VALUES(OLD.id,OLD.invite_hash);
END;
CREATE TRIGGER task38_close AFTER UPDATE OF closed_at ON task38_rooms WHEN OLD.closed_at='' AND NEW.closed_at<>'' BEGIN
  DELETE FROM task38_members WHERE room_id=NEW.id;
  DELETE FROM task38_revoked_invites WHERE room_id=NEW.id;
END;

/* Legacy reads re-authorize and re-fetch. A receipt must never be a room archive. */
UPDATE task33_idempotency_records SET response_json='{}',payload_sha256=hex(zeroblob(32)),resource_id=''
WHERE scope='share_room_post';
INSERT INTO task14_metadata(key,value) VALUES('encrypted_room_protocol','openpgp-v1');
