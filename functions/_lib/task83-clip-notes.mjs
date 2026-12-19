const clipName = /^aeris-clip-[a-f0-9-]{36}\.(txt|docx)$/;

export async function attachClipNotes(db, user, documents) {
  const clips = documents.filter(doc => clipName.test(doc.file_name));
  if (!clips.length) return;
  const { results } = await db.prepare(`
    SELECT n.document_id, n.body, n.revision FROM task83_clip_notes n
    JOIN task48_knowledge_documents d ON d.id=n.document_id
    WHERE d.user_id=?1 AND d.deleted_at IS NULL
      AND d.id IN (SELECT value FROM json_each(?2))
  `).bind(user, JSON.stringify(clips.map(d => d.id))).all();
  const notes = new Map(results.map(n => [n.document_id, n]));
  for (const doc of clips) {
    const note = notes.get(doc.id);
    doc.clip_note = { body: note?.body ?? "", revision: note?.revision ?? 0 };
  }
}

export async function saveClipNote(db, user, { id, revision, body }) {
  if (typeof id !== "string" || !id || id.length > 128 ||
      typeof body !== "string" || body.length > 4000 || body.includes("\0") ||
      !Number.isSafeInteger(revision) || revision < 0 || revision >= Number.MAX_SAFE_INTEGER) {
    return null;
  }
  const doc = await db.prepare(`SELECT file_name FROM task48_knowledge_documents
    WHERE id=?1 AND user_id=?2 AND deleted_at IS NULL`).bind(id,user).first();
  if (!doc || !clipName.test(doc.file_name)) return null;

  // Check ownership, deletion and revision together at write time. A lost
  // acknowledgement is safe to replay only while that exact edit is current.
  const saved = await db.prepare(`
    INSERT INTO task83_clip_notes(document_id,body,revision)
    SELECT id, ?3, ?4+1 FROM task48_knowledge_documents
    WHERE id=?1 AND user_id=?2 AND deleted_at IS NULL AND file_name=?5
      AND (?4=0 OR EXISTS(SELECT 1 FROM task83_clip_notes WHERE document_id=?1))
    ON CONFLICT(document_id) DO UPDATE SET body=excluded.body,revision=excluded.revision
    WHERE revision=?4 OR (revision=?4+1 AND body=?3)
    RETURNING revision
  `).bind(id,user,body,revision,doc.file_name).first();
  return saved;
}
