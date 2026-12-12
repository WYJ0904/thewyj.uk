/* One private R2 object per signed room message. Survives cascades for deletion.
   No file names, media types, plaintext hashes, thumbnails or recipient grants. */
CREATE TABLE task38_files (
  room_id TEXT NOT NULL,
  message_id TEXT NOT NULL CHECK(length(message_id)=32),
  member_id TEXT NOT NULL,
  epoch INTEGER NOT NULL,
  owner_ref TEXT NOT NULL,
  object_id TEXT NOT NULL UNIQUE,
  size_bytes INTEGER NOT NULL CHECK(size_bytes BETWEEN 120 AND 135266304),
  hashes TEXT NOT NULL,
  upload_id TEXT,
  state TEXT NOT NULL CHECK(state IN ('allocating','uploading','ready','published','purge','deleted')),
  upload_until TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  retry_at TEXT NOT NULL DEFAULT '',
  PRIMARY KEY(room_id,message_id)
);
CREATE INDEX idx_task38_files_owner ON task38_files(owner_ref,state,expires_at);
CREATE INDEX idx_task38_files_cleanup ON task38_files(state,retry_at,upload_until);
CREATE INDEX idx_task38_files_expiry ON task38_files(expires_at);
CREATE TABLE task38_file_parts (
  object_id TEXT NOT NULL REFERENCES task38_files(object_id) ON DELETE CASCADE,
  part INTEGER NOT NULL,
  etag TEXT NOT NULL,
  PRIMARY KEY(object_id,part)
);

/* Stop access atomically with the existing room transitions. Never let a
   delayed complete or retry promote a discarded reservation. */
CREATE TRIGGER task38_file_publish AFTER INSERT ON task38_messages BEGIN
  UPDATE task38_files SET state='published' WHERE room_id=NEW.room_id AND message_id=NEW.message_id
    AND member_id=NEW.member_id AND epoch=NEW.epoch AND state='ready'
    AND upload_until>strftime('%Y-%m-%dT%H:%M:%SZ','now');
END;
CREATE TRIGGER task38_file_epoch AFTER UPDATE OF epoch ON task38_rooms WHEN NEW.epoch<>OLD.epoch BEGIN
  UPDATE task38_files SET state='purge',owner_ref='' WHERE room_id=OLD.id
    AND state IN ('allocating','uploading','ready') AND epoch<>NEW.epoch;
END;
CREATE TRIGGER task38_file_trim AFTER UPDATE OF ciphertext ON task38_messages WHEN NEW.ciphertext='' BEGIN
  UPDATE task38_files SET state='purge',owner_ref='' WHERE room_id=OLD.room_id AND message_id=OLD.message_id AND state='published';
END;
CREATE TRIGGER task38_file_close AFTER UPDATE OF closed_at ON task38_rooms WHEN NEW.closed_at<>'' BEGIN
  UPDATE task38_files SET state='purge',owner_ref='' WHERE room_id=OLD.id AND state<>'deleted';
END;
CREATE TRIGGER task38_file_expire BEFORE DELETE ON task38_rooms BEGIN
  UPDATE task38_files SET state='purge',owner_ref='' WHERE room_id=OLD.id AND state<>'deleted';
END;
INSERT INTO task14_metadata(key,value) VALUES('room_files','openpgp-v1');
