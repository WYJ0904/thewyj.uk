/* Diagnosis supplements the planner without overwriting daily goals or mastery projections. */
CREATE TABLE task82_actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_id INTEGER NOT NULL REFERENCES task82_reports(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  created INTEGER NOT NULL,
  cursor INTEGER NOT NULL,
  removed INTEGER,
  UNIQUE(report_id,topic)
);
CREATE VIEW task82_pending AS
 SELECT a.id, a.report_id, a.topic, r.user_id, r.language
 FROM task82_actions a JOIN task82_reports r ON r.id=a.report_id
 WHERE a.removed IS NULL AND r.status='ready' AND NOT EXISTS (
   SELECT 1 FROM task26_learning_events e
   WHERE e.user_id=r.user_id AND e.language=r.language AND e.knowledge_id=a.topic
     AND e.seq>a.cursor AND e.kind='answer_submitted' AND e.correct IS NOT NULL
 );
