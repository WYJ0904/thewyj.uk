/* Older closures can outlive their user row. Do not recreate a user to seal the subject. */
INSERT INTO task73_tombstones(subject, deleted_at)
SELECT r.user_id, min(r.access_revoked_at)
FROM task30_erasure_requests r
WHERE r.request_type = 'account_erasure' AND r.scope_type = 'account'
  AND r.mode = 'commit' AND r.stepup_verified = 1
  AND r.status IN ('access_revoked','cleanup_pending','retry_pending','completed','partially_completed','failed')
  AND length(r.user_id) > 0 AND julianday(r.access_revoked_at) IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM task12_users u WHERE u.id = r.user_id)
  AND NOT EXISTS (SELECT 1 FROM task73_tombstones t WHERE t.subject = r.user_id)
GROUP BY r.user_id;
