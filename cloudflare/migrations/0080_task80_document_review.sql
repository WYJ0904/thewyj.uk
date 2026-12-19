CREATE TABLE task80_review (
  user_id TEXT NOT NULL REFERENCES task12_users(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK(language IN ('english','japanese')),
  card_id TEXT NOT NULL,
  doc_id TEXT NOT NULL REFERENCES task48_knowledge_documents(id) ON DELETE CASCADE,
  chunk_id TEXT NOT NULL REFERENCES task48_knowledge_chunks(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL DEFAULT 0,
  due_at INTEGER NOT NULL DEFAULT 0,
  last_event TEXT,
  state_json TEXT,
  PRIMARY KEY(user_id,language,card_id)
) STRICT;
CREATE INDEX task80_queue ON task80_review(user_id,language,due_at,card_id);
CREATE INDEX task80_docs ON task80_review(doc_id);
CREATE INDEX task80_chunks ON task80_review(chunk_id);
CREATE TRIGGER task80_drop_deleted AFTER UPDATE OF deleted_at,status ON task48_knowledge_documents
WHEN NEW.deleted_at IS NOT NULL OR NEW.status='deleted' BEGIN
  DELETE FROM task80_review WHERE doc_id=NEW.id;
END;
CREATE TRIGGER task80_guard BEFORE INSERT ON task80_review WHEN NOT EXISTS(
  SELECT 1 FROM task48_knowledge_documents d JOIN task48_knowledge_chunks c ON c.doc_id=d.id
  WHERE d.id=NEW.doc_id AND d.user_id=NEW.user_id AND c.user_id=NEW.user_id
    AND c.id=NEW.chunk_id AND d.status='indexed' AND d.deleted_at IS NULL
) BEGIN
  SELECT RAISE(ABORT,'task80_stale');
END;
