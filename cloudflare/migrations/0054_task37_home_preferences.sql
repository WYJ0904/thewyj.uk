CREATE TABLE IF NOT EXISTS task37_home_preferences (
    user_id TEXT PRIMARY KEY REFERENCES task12_users(id) ON DELETE CASCADE,
    revision INTEGER NOT NULL CHECK (revision > 0),
    preferences_json TEXT NOT NULL CHECK (json_valid(preferences_json) AND length(preferences_json) <= 4096),
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER IF NOT EXISTS task37_clear_deleted_home_preferences
AFTER UPDATE OF deleted ON task12_users WHEN NEW.deleted = 1
BEGIN
    DELETE FROM task37_home_preferences WHERE user_id = NEW.id;
END;
