CREATE TABLE task83_clip_notes (
  document_id TEXT PRIMARY KEY REFERENCES task48_knowledge_documents(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK(length(body) <= 4000),
  revision INTEGER NOT NULL CHECK(revision > 0)
) STRICT;

CREATE TRIGGER task83_forget_note AFTER UPDATE OF deleted_at ON task48_knowledge_documents
WHEN NEW.deleted_at IS NOT NULL
BEGIN
  DELETE FROM task83_clip_notes WHERE document_id = NEW.id;
END;
