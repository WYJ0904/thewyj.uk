CREATE TABLE task71_control (
  id INTEGER PRIMARY KEY CHECK(id=1), enabled INTEGER NOT NULL CHECK(enabled IN (0,1))
);
INSERT INTO task71_control VALUES(1,0);
CREATE TABLE task71_grants (
  grant_id TEXT PRIMARY KEY NOT NULL, subject TEXT NOT NULL, bytes INTEGER NOT NULL CHECK(bytes>0),
  starts_at INTEGER NOT NULL, expires_at INTEGER NOT NULL CHECK(expires_at>starts_at)
) STRICT;
CREATE INDEX task71_grants_owner ON task71_grants(subject,expires_at);

CREATE TABLE task71_ds_staff (
  subject TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL, active INTEGER NOT NULL CHECK(active IN (0,1))
) STRICT;
CREATE TABLE task71_remote (
  operation_id TEXT PRIMARY KEY NOT NULL, subject TEXT NOT NULL,
  domain TEXT NOT NULL CHECK(domain IN ('library','original','legacy')),
  bytes INTEGER NOT NULL CHECK(bytes>=0), state TEXT NOT NULL CHECK(state IN ('held','stored','released')),
  updated_at INTEGER NOT NULL
) STRICT;
CREATE INDEX task71_remote_owner ON task71_remote(subject,state);
CREATE TABLE task71_media_pending (
  id TEXT PRIMARY KEY NOT NULL, subject TEXT NOT NULL, object_key TEXT NOT NULL UNIQUE,
  bytes INTEGER NOT NULL CHECK(bytes>0), expires_at INTEGER NOT NULL
) STRICT;
CREATE INDEX task71_media_expiry ON task71_media_pending(expires_at);
CREATE INDEX task71_media_owner ON task71_media_pending(subject);

CREATE VIEW task71_local_inventory(subject,domain,item_id,bytes,reserved) AS
SELECT u.owner_ref,CASE WHEN EXISTS(SELECT 1 FROM task48_knowledge_upload_reservations k
  WHERE k.session_id=u.id AND k.user_id=u.owner_ref) THEN 'knowledge' ELSE 'transfer' END,u.id,u.total_bytes,1
FROM task22_upload_sessions u WHERE u.owner_kind='user' AND u.state='active' AND unixepoch(u.expires_at)>unixepoch()
UNION ALL
SELECT s.owner_ref,CASE WHEN EXISTS(SELECT 1 FROM task48_knowledge_documents k
  WHERE k.file_id=f.file_id AND k.user_id=s.owner_ref AND k.share_id=s.id) THEN 'knowledge' ELSE 'transfer' END,
  f.file_id,f.size_bytes,0
FROM task22_shares s JOIN task22_share_files f ON f.share_id=s.id
WHERE s.owner_kind='user' AND unixepoch(s.expires_at)>unixepoch() AND (s.state='active' OR
  (s.state='delete_pending' AND s.deletion_reason='download_limit' AND EXISTS(
    SELECT 1 FROM task22_download_grants g WHERE g.share_id=s.id AND g.state IN ('active','completed')
    AND unixepoch(g.expires_at)>unixepoch())))
UNION ALL
SELECT owner_ref,'chat',object_id,size_bytes,state!='published' FROM task38_files
WHERE owner_ref!='' AND unixepoch(expires_at)>unixepoch() AND (state='published' OR
  (state IN ('allocating','uploading','ready') AND unixepoch(upload_until)>unixepoch()))
UNION ALL
SELECT user_id,'media',id,byte_size,0 FROM task50_media WHERE status!='deleted'
UNION ALL
SELECT subject,'media',id,bytes,1 FROM task71_media_pending WHERE expires_at>unixepoch();
CREATE VIEW task71_inventory AS SELECT * FROM task71_local_inventory
UNION ALL
SELECT subject,domain,operation_id,bytes,state='held' FROM task71_remote WHERE state!='released';

CREATE TRIGGER task71_media_publish BEFORE INSERT ON task50_media
WHEN (SELECT enabled FROM task71_control WHERE id=1)=1 BEGIN
  SELECT RAISE(ABORT,'missing storage reservation') WHERE NOT EXISTS(
    SELECT 1 FROM task71_media_pending WHERE id=NEW.id AND subject=NEW.user_id
    AND object_key=NEW.r2_key AND bytes=NEW.byte_size AND expires_at>unixepoch());
  DELETE FROM task71_media_pending WHERE id=NEW.id;
END;
