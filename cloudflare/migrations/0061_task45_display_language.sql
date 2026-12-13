CREATE TABLE IF NOT EXISTS task45_display_language (
    user_id TEXT PRIMARY KEY REFERENCES task12_users(id) ON DELETE CASCADE,
    locale TEXT NOT NULL CHECK (locale IN ('zh-CN','en','ja')),
    revision INTEGER NOT NULL CHECK (revision > 0)
);
CREATE TRIGGER IF NOT EXISTS task45_clear_deleted_display_language
AFTER UPDATE OF deleted ON task12_users WHEN NEW.deleted = 1
BEGIN
    DELETE FROM task45_display_language WHERE user_id = NEW.id;
END;
