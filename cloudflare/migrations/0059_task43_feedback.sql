ALTER TABLE task11_feedback_items ADD COLUMN category TEXT NOT NULL DEFAULT '';
ALTER TABLE task11_feedback_items ADD COLUMN stage TEXT NOT NULL DEFAULT '';
ALTER TABLE task11_feedback_items ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal';
ALTER TABLE task11_feedback_items ADD COLUMN roadmap_id TEXT NOT NULL DEFAULT '';
ALTER TABLE task11_feedback_items ADD COLUMN release_key TEXT NOT NULL DEFAULT '';
CREATE INDEX task43_feedback_plan ON task11_feedback_items(roadmap_id, status);
CREATE TABLE task43_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  feedback_id TEXT NOT NULL REFERENCES task11_feedback_items(id) ON DELETE CASCADE,
  stage TEXT NOT NULL, reply TEXT NOT NULL, release_key TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX task43_history ON task43_events(feedback_id, id DESC);
CREATE TABLE task43_roadmap (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL,
  module TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('planned','active','testing','live','paused')),
  eta TEXT NOT NULL DEFAULT '', release_key TEXT NOT NULL DEFAULT '',
  internal TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1)),
  revision INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL
);
CREATE INDEX task43_public ON task43_roadmap(published, updated_at DESC);
INSERT INTO task43_roadmap(id,title,description,module,state,release_key,published,updated_at) VALUES
('room-files','临时聊天加密附件','在临时房间发送原图、音视频和文件。','临时聊天','live','Web 2026.12.12.7',1,strftime('%Y-%m-%dT%H:%M:%fZ','now')),
('workflow','事件自动化与私人模板','设置站内消息和记账触发条件，查看运行记录。','工作流','live','Web 2026.12.12.6',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'));

INSERT INTO task11_metadata(key,value) VALUES
('task43.release.Web 2026.12.12.8','2026-12-12-aeris-launcher-plus'),
('task43.release.Web 2026.12.12.6','2026-12-12-aeris-workflow42'),
('task43.release.Web 2026.12.12.7','2026-12-12-aeris-room-files38a'),
('task43.release.Android 1.3.46','2026-12-12-aeris-task38-android-1.3.46'),
('task43.release.Android 1.3.47','2026-12-12-aeris-task38a-android-1.3.47');
