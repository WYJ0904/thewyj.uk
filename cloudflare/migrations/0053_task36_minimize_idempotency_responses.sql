/* Keep Task36 replay identity and remove duplicate clipboard data from stored responses. */
UPDATE task33_idempotency_records
SET response_json = CASE WHEN json_valid(response_json) THEN json_object(
  'item', json_object('id', json_extract(response_json, '$.item.id')),
  'deduplicated', json(CASE WHEN json_extract(response_json, '$.deduplicated') = 1 THEN 'true' ELSE 'false' END)
) ELSE '{}' END
WHERE scope = 'task36_clipboard_create' AND status_code > 0;
