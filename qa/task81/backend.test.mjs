import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { Miniflare } from "miniflare";
import { issueTask12Session } from "../../functions/_lib/task12-service.mjs";
import { enrichAccountWithTask13 } from "../../functions/_lib/task13-service.mjs";
import { POINTS_BY_ID } from "../../functions/_lib/task26-catalog.mjs";
import { referenceRate } from "../../functions/_lib/finance-fx.mjs";
import { storageV1 } from "../../functions/_lib/task71-storage.mjs";
import { withListening } from "../../functions/_lib/task81.mjs";
import {
  alignTranscript,
  buildTargetedSuggestions,
  inspectRecordingAudio,
  parseWavDurationMs,
  segmentScriptText,
} from "../../functions/_lib/task81-audio.mjs";
import { buildHonestScores, resolveSpeechCapabilities } from "../../functions/_lib/task81-speech-providers.mjs";
import {
  countTask81UserData,
  createSession,
  deleteAttempt,
  eraseTask81UserData,
  generateAttemptCoaching,
  getTask81LearningSummary,
  getTask81Task82Feed,
  quoteTask81Action,
  submitSpeakingAttempt,
  updateConsent,
  updateSessionProgress,
} from "../../functions/_lib/task81-service.mjs";
import { handleTask81Request } from "../../functions/_lib/task81-api.mjs";
import { getPrivacyOverview } from "../../functions/_lib/task30-privacy-service.mjs";

function makeWav({ durationMs = 2000, sampleRate = 8000 } = {}) {
  const numSamples = Math.max(1, Math.round((sampleRate * durationMs) / 1000));
  const dataBytes = numSamples * 2;
  const buf = new Uint8Array(44 + dataBytes);
  const view = new DataView(buf.buffer);
  const writeAscii = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) buf[offset + i] = str.charCodeAt(i);
  };
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, dataBytes, true);
  for (let i = 0; i < numSamples; i += 1) {
    view.setInt16(44 + i * 2, Math.round(1200 * Math.sin(i * 0.2)), true);
  }
  return buf;
}

async function applyAllMigrations(db) {
  const dir = new URL("../../cloudflare/migrations/", import.meta.url);
  const files = (await readdir(dir)).filter((n) => n.endsWith(".sql")).sort();
  for (const name of files) {
    const raw = await readFile(new URL(name, dir), "utf8");
    await db.exec(raw.replace(/\r?\n/g, " "));
  }
  return files;
}

test("Task81 unit: audio validation, WAV duration, segmentation, alignment, and honest capability reporting", () => {
  const wav = makeWav({ durationMs: 2500 });
  const parsed = inspectRecordingAudio(wav, "audio/wav");
  assert.equal(parsed.ok, true);
  assert.equal(parsed.container_format, "wav");
  assert.equal(parsed.duration_verified, true);
  assert.equal(parseWavDurationMs(wav), 2500);

  // Empty, corrupt, MIME mismatch, oversized, >60s WAV
  assert.equal(inspectRecordingAudio(new Uint8Array(0), "audio/wav").code, "audio_empty");
  assert.equal(inspectRecordingAudio(new TextEncoder().encode("not an audio file at all!!"), "audio/wav").code, "audio_unsupported_format");
  assert.equal(inspectRecordingAudio(wav, "audio/mpeg").code, "audio_mime_mismatch");
  assert.equal(inspectRecordingAudio(new Uint8Array(8 * 1024 * 1024 + 1), "audio/wav").code, "audio_too_large");
  assert.equal(inspectRecordingAudio(makeWav({ durationMs: 65_000 }), "audio/wav").code, "audio_duration_exceeded");

  // Segmentation preserves paragraph index, UTF-16 offsets, and 240-cp TTS limit
  const segs = segmentScriptText("First sentence. Second sentence.\n\n" + "a".repeat(260), "english");
  assert.equal(segs.segments[0].paragraph_index, 0);
  assert.equal(segs.segments[2].paragraph_index, 1);
  assert.equal(segs.segments[2].code_points, 240);
  assert.equal(segs.segments[3].code_points, 20);
  for (const s of segs.segments) {
    assert.equal(segs.script.slice(s.start_offset, s.end_offset), s.text);
  }

  // English alignment detects omission, substitution, repetition
  const enDiff = alignTranscript("I drink water every morning", "I coffee every", "english", 3000);
  assert.equal(enDiff.source, "text_alignment");
  assert.equal(enDiff.omitted.length, 2);
  assert.deepEqual(enDiff.substituted.map((x) => [x.expected, x.actual]), [["water", "coffee"]]);
  assert.equal(enDiff.speech_rate.unit, "words_per_min");

  const repDiff = alignTranscript("I drink water", "I drink drink water", "english", 2000);
  assert.equal(repDiff.repeated[0].token, "drink");
  assert.equal(repDiff.inserted[0].token, "drink");

  // Japanese alignment + targeted suggestions
  const jaDiff = alignTranscript("駅の前で会いましょう", "駅のまえで会いましょう", "japanese", 2500);
  assert.equal(jaDiff.source, "text_alignment");
  assert.equal(jaDiff.speech_rate.unit, "chars_per_min");
  assert.ok(jaDiff.text_completeness > 0 && jaDiff.text_completeness < 100);
  const jaTips = buildTargetedSuggestions({ language: "japanese", diff: jaDiff, scores: null, practiceMode: "sentence" });
  assert.ok(jaTips.some((t) => t.kind === "substitution" && t.language === "japanese"));

  // Default environment must report STT & acoustic assessment honestly as unavailable/unsupported
  const caps = resolveSpeechCapabilities({});
  assert.equal(caps.stt.available, false);
  assert.equal(caps.pronunciation_assessment.available, false);
  const honest = buildHonestScores({ diff: enDiff, acousticResult: null, sttAvailable: true, assessmentCap: caps.pronunciation_assessment });
  assert.equal(honest.pronunciation_accuracy.status, "unsupported");
  assert.equal(honest.pronunciation_accuracy.value, null);
  assert.equal(honest.pronunciation_accuracy.reason, "unsupported_by_stt_only");
  assert.equal(honest.text_completeness.source, "text_alignment");
});

test("Task81 unit: existing withListening backwards compatibility preserved", async () => {
  const acct = { id: "example-user" };
  assert.equal(await withListening(acct, {}), acct);
  assert.deepEqual((await withListening(acct, { TASK81_SHADOWING: "1" })).shadowing, {
    speech: false,
    cloud: false,
  });
});

test("Task81 integration: EN/JA, isolation, STT vs acoustic honesty, Task70 billing, Task71/72 storage, Task26/82 feed, and Task30 lifecycle", async (t) => {
  const mf = new Miniflare({ modules: true, script: "export default {}", d1Databases: ["DB"], r2Buckets: ["BUCKET"], cf: false });
  t.after(() => mf.dispose());
  const db = await mf.getD1Database("DB");
  const storage = await mf.getR2Bucket("BUCKET");
  const appliedFiles = await applyAllMigrations(db);
  assert.ok(appliedFiles.includes("0090_task81_listening_speaking.sql"));

  const nowIso = "2026-12-20T00:00:00Z";
  const learnerId = "task81_learner_01";
  const otherId = "task81_other_02";
  const adminId = "task81_admin_03";
  for (const [id, role] of [[learnerId, "user"], [otherId, "user"], [adminId, "super_admin"]]) {
    await db
      .prepare(
        `INSERT INTO task12_users(id, username, username_normalized, password_hash, password_scheme, password_iterations,
           role, registered_at, created_at, updated_at, source_updated_at)
         VALUES(?1, ?1, ?1, '', 'reset_required', 0, ?2, ?3, ?3, ?3, ?3)`,
      )
      .bind(id, role, nowIso)
      .run();
  }
  await db.exec("UPDATE task71_control SET enabled=1");

  // Grant EN/JA entitlements to both isolated test users
  for (const uid of [learnerId, otherId]) {
    await db
      .prepare(
        `INSERT INTO task13_user_memberships(id, user_id, plan_code, status, starts_at, expires_at, created_at, updated_at)
         VALUES(?1, ?2, 'all_access_monthly', 'active', '2025-01-01T00:00:00Z', '2099-01-01T00:00:00Z', ?3, ?3)`,
      )
      .bind(`mem_${uid}`, uid, nowIso)
      .run();
  }

  let aiCalls = 0;
  const env = {
    WYJ_ENVIRONMENT: "development",
    WYJ_DB: db,
    WYJ_STORAGE: storage,
    TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
    TASK13_CLOUD_READS_ENABLED: "true",
    TASK25_FEATURE_FLAGS_ENABLED: "true",
    TASK26_ADAPTIVE_LEARNING_ENABLED: "true",
    TASK30_PRIVACY_ENABLED: "true",
    TASK81_SHADOWING: "1",
    TASK81_CLOUD_SAVE: "1",
    TASK72_STORAGE: "1",
    TTS_MODE: "azure",
    AZURE_SPEECH_REGION: "eastasia",
    AZURE_SPEECH_KEY: "synthetic-local-key-not-real",
    TASK70_AI_ENABLED: "true",
    TASK70_PAID_ENABLED: "false",
    TASK70_SPEECH_PHASE: "existing-f0",
    AI: {
      run: async () => {
        aiCalls += 1;
        return {
          response: JSON.stringify({
            summary: "Focus on pronouncing 'water' clearly and keeping steady pace.",
            tips: ["Slow down around substituted words.", "Shadow the model sentence twice."],
          }),
          usage: { prompt_tokens: 45, completion_tokens: 28 },
        };
      },
    },
  };

  // Seed synthetic FX quote for Task70 unit verification
  const date = new Date().toISOString().slice(0, 10);
  await referenceRate(db, "USD", "CNY", date, { fetcher: async () => Response.json({ date, base: "USD", quote: "CNY", rate: 7.1 }) });

  const origin = "https://task81.local.invalid";
  const learnerSess = await issueTask12Session(db, await db.prepare("SELECT * FROM task12_users WHERE id=?1").bind(learnerId).first(), new Request(origin + "/login"), { env });
  const otherSess = await issueTask12Session(db, await db.prepare("SELECT * FROM task12_users WHERE id=?1").bind(otherId).first(), new Request(origin + "/login"), { env });

  const learnerActor = await enrichAccountWithTask13(db, { id: learnerId, is_admin: false }, { readOnly: true });
  const otherActor = await enrichAccountWithTask13(db, { id: otherId, is_admin: false }, { readOnly: true });

  const callApi = async (sessionToken, path, { method = "GET", body, headers = {} } = {}) => {
    const reqHeaders = new Headers({
      "X-Session-Token": sessionToken,
      Origin: origin,
      ...headers,
    });
    if (body !== undefined && !(body instanceof Uint8Array) && !reqHeaders.has("Content-Type")) {
      reqHeaders.set("Content-Type", "application/json");
    }
    const req = new Request(origin + path, {
      method,
      headers: reqHeaders,
      body: body instanceof Uint8Array ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
    const res = await handleTask81Request({ request: req, env, data: { requestId: crypto.randomUUID() } });
    return { status: res.status, data: await res.json(), headers: res.headers };
  };

  // 1. Capabilities & quotes honestly reflect Azure F0 free TTS and unavailable STT/assessment
  const capRes = await callApi(learnerSess.session, "/api/listening/capabilities?language=english");
  assert.equal(capRes.status, 200);
  assert.equal(capRes.headers.get("Cache-Control"), "private, no-store");
  assert.equal(capRes.data.providers.tts.existing_f0_phase, true);
  assert.equal(capRes.data.providers.stt.available, false);
  assert.equal(capRes.data.providers.pronunciation_assessment.available, false);
  assert.equal(capRes.data.billing.multiplier, 1.6); // paid member discount!

  const ttsQuote = await quoteTask81Action({ env }, learnerActor, { language: "english", action: "tts", text: "Hello world." });
  assert.equal(ttsQuote.billable, false);
  assert.equal(ttsQuote.reason, "existing_f0_free");
  const sttQuote = await quoteTask81Action({ env }, learnerActor, { language: "english", action: "stt" });
  assert.equal(sttQuote.billing_mode, "unavailable");

  // 2. Plain text claiming recorded_original WITHOUT verified audio MUST be downgraded!
  const fakeOrig = await createSession(db, env, learnerActor, {
    language: "english",
    mode: "listening",
    source_type: "article",
    script_text: "Meet me at the station. Bring a blue umbrella.",
    audio_origin: "recorded_original",
  });
  assert.equal(fakeOrig.audio_origin, "none");
  assert.equal(fakeOrig.audio_playable, false);
  assert.equal(fakeOrig.audio_meta.downgraded_from, "recorded_original");

  // 3. Task49 course lesson source + language mismatch guard
  await db.prepare(
    `INSERT INTO task49_content_packs(id, pack_key, version, version_num, language, level_code, title, author, provider, license_type, license_notice, content_sha256, status, pack_json, published_at, updated_at)
     VALUES('pk_t81', 'pk-t81', '1.0.0', 1, 'japanese', 'n5', 'JP Pack', 'Aeris', 'Aeris', 'CC0', 'ok', '0000', 'active', '{}', ?1, ?1)`,
  ).bind(nowIso).run();
  await db.prepare(
    `INSERT INTO task49_courses(id, pack_id, pack_key, version, language, category, level_code, level_label, title, description, target_audience, objectives_json, prerequisites_json, source_summary, license_summary, status, updated_at)
     VALUES('c_t81', 'pk_t81', 'pk-t81', '1.0.0', 'japanese', 'core', 'n5', 'N5', 'Starter JP', 'desc', 'all', '[]', '[]', 'src', 'CC0', 'active', ?1)`,
  ).bind(nowIso).run();
  await db.prepare(
    `INSERT INTO task49_units(id, course_id, unit_order, title, summary, objectives_json, status)
     VALUES('u_t81', 'c_t81', 1, 'Unit 1', 'sum', '[]', 'active')`,
  ).run();
  await db.prepare(
    `INSERT INTO task49_lessons(id, course_id, unit_id, lesson_order, title, summary, objectives_json, knowledge_ids_json, content_blocks_json, review_tasks_json, pack_version, status)
     VALUES('l_t81', 'c_t81', 'u_t81', 1, 'Lesson 1', 'sum', '[]', '[]', '[{"id":"b1","text":"おはようございます。今日はいい天気ですね。"}]', '[]', '1.0.0', 'active')`,
  ).run();

  const courseSession = await createSession(db, env, learnerActor, {
    language: "japanese",
    mode: "listening",
    source_type: "course_lesson",
    source_id: "l_t81",
  });
  assert.equal(courseSession.segment_count, 2);
  assert.equal(courseSession.audio_origin, "synthesized_tts");
  await assert.rejects(
    () => createSession(db, env, learnerActor, { language: "english", source_type: "course_lesson", source_id: "l_t81" }),
    (e) => e.code === "source_language_mismatch",
  );

  // 4. Word/example session + cross-device resume + CAS + idempotency
  const enWord = [...POINTS_BY_ID.values()].find((p) => p.language === "english");
  const wordSession = await createSession(db, env, learnerActor, {
    language: "english",
    mode: "shadowing",
    source_type: "example",
    source_id: enWord.id,
  });
  const p1 = await updateSessionProgress(db, learnerId, wordSession.id, {
    current_segment_index: 0,
    position_ms: 1200,
    duration_ms: 2400,
    completed_segment: true,
    expected_revision: 1,
  }, { idempotencyKey: "prog-key-0001" });
  assert.equal(p1.replayed, false);
  assert.equal(p1.session.revision, 2);
  assert.equal(p1.session.status, "completed");

  const p1Replay = await updateSessionProgress(db, learnerId, wordSession.id, {
    current_segment_index: 0,
    position_ms: 1200,
    duration_ms: 2400,
    completed_segment: true,
  }, { idempotencyKey: "prog-key-0001" });
  assert.equal(p1Replay.replayed, true);
  assert.equal(p1Replay.session.listened_ms, 2400);

  await assert.rejects(
    () => updateSessionProgress(db, learnerId, wordSession.id, { expected_revision: 1, position_ms: 500 }),
    (e) => e.code === "revision_conflict" && e.status === 409,
  );

  // Cross-account isolation on sessions
  const otherRead = await callApi(otherSess.session, `/api/listening/sessions/${wordSession.id}`);
  assert.equal(otherRead.status, 404);

  // 5. Private Task48 knowledge doc source + owner isolation
  const docId = "doc_t81_private_01";
  const chunkId = "chk_t81_private_01";
  await db.prepare(
    `INSERT INTO task48_knowledge_documents(id, user_id, file_id, share_id, title, file_name, doc_type, mime_type, size_bytes, status, created_at, updated_at, indexed_at)
     VALUES(?1, ?2, 'f_t81_01', 's_t81_01', 'Japanese Dialogue', 'jp.txt', 'txt', 'text/plain', 120, 'indexed', ?3, ?3, ?3)`,
  ).bind(docId, learnerId, nowIso).run();
  await db.prepare(
    `INSERT INTO task48_knowledge_chunks(id, doc_id, user_id, chunk_index, page_number, paragraph_index, content_text, created_at)
     VALUES(?1, ?2, ?3, 0, 2, 3, '駅の前で会いましょう。青い傘を持っています。', ?4)`,
  ).bind(chunkId, docId, learnerId, nowIso).run();

  await assert.rejects(
    () => createSession(db, env, otherActor, { language: "japanese", source_type: "knowledge_doc", source_id: docId }),
    (e) => e.status === 404,
  );
  const jpDocSession = await createSession(db, env, learnerActor, {
    language: "japanese",
    mode: "shadowing",
    source_type: "knowledge_doc",
    source_id: docId,
    source_chunk_id: chunkId,
  });
  assert.equal(jpDocSession.source_ref.page_number, 2);

  // 6. Consent gate + missing provider honesty (no fake scores!)
  const wav = makeWav({ durationMs: 2000 });
  const unconsentedSave = await callApi(learnerSess.session, "/api/listening/attempts", {
    method: "POST",
    body: wav,
    headers: {
      "Content-Type": "audio/wav",
      "X-Idempotency-Key": "att-unconsented-01",
      "X-Task81-Language": "english",
      "X-Task81-Target-Text": encodeURIComponent("I drink water."),
      "X-Task81-Cloud-Save-Consent": "true",
    },
  });
  assert.equal(unconsentedSave.status, 403);
  assert.equal(unconsentedSave.data.code, "cloud_save_consent_required");

  await updateConsent(db, storage, learnerId, "external_speech_stt", true);
  await updateConsent(db, storage, learnerId, "pronunciation_assessment", true);
  await updateConsent(db, storage, otherId, "external_speech_stt", true);
  await updateConsent(db, storage, otherId, "pronunciation_assessment", true);

  const noProvRes = await submitSpeakingAttempt(
    { env },
    learnerActor,
    {
      language: "english",
      practice_mode: "sentence",
      target_text: "I drink water.",
      audio_bytes: wav,
      mime_type: "audio/wav",
      idempotency_key: "att-noprov-0001",
      request_stt: true,
      request_assessment: true,
    },
    { db, storage },
  );
  assert.equal(noProvRes.attempt.state, "partial_unavailable");
  assert.equal(noProvRes.attempt.audio_persisted, false);
  assert.equal(noProvRes.attempt.assessment.scores.pronunciation_accuracy.status, "unsupported");
  assert.equal(noProvRes.attempt.assessment.scores.pronunciation_accuracy.value, null);

  // 7. Mock STT-only -> text alignment + account-isolated cache hit (other user CANNOT hit learner's cache!)
  let sttCalls = 0;
  const mockStt = async () => {
    sttCalls += 1;
    return { status: "completed", provider: "mock_stt", model: "mock-whisper", transcript: "I drink coffee." };
  };
  const stt1 = await submitSpeakingAttempt(
    { env },
    learnerActor,
    {
      language: "english",
      practice_mode: "sentence",
      source_type: "knowledge_doc",
      source_id: docId,
      target_text: "I drink water.",
      audio_bytes: wav,
      mime_type: "audio/wav",
      idempotency_key: "att-stt-0001",
      request_stt: true,
      request_assessment: true,
    },
    { db, storage, stt: mockStt },
  );
  assert.equal(sttCalls, 1);
  assert.equal(stt1.attempt.assessment.scores.pronunciation_accuracy.reason, "unsupported_by_stt_only");

  const stt2 = await submitSpeakingAttempt(
    { env },
    learnerActor,
    {
      language: "english",
      practice_mode: "sentence",
      source_type: "knowledge_doc",
      source_id: docId,
      target_text: "I drink water.",
      audio_bytes: wav,
      mime_type: "audio/wav",
      idempotency_key: "att-stt-0002",
      request_stt: true,
      request_assessment: true,
    },
    { db, storage, stt: mockStt },
  );
  assert.equal(sttCalls, 1);
  assert.equal(stt2.cache_hit, true);
  assert.equal(stt2.attempt.billing.mode, "cached");

  // Other user submitting identical audio/text MUST NOT hit learner's cache!
  const otherStt = await submitSpeakingAttempt(
    { env },
    otherActor,
    {
      language: "english",
      practice_mode: "sentence",
      target_text: "I drink water.",
      audio_bytes: wav,
      mime_type: "audio/wav",
      idempotency_key: "att-other-0001",
      request_stt: true,
      request_assessment: true,
    },
    { db, storage, stt: mockStt },
  );
  assert.equal(sttCalls, 2);
  assert.equal(otherStt.cache_hit, false);

  // 8. Task70 AI coaching billing: uses unified Task70 ledger, caches result without double billing!
  const coachCtx = {
    env,
    request: new Request(origin + "/api/listening/attempts/" + stt1.attempt.id + "/coaching", {
      method: "POST",
      headers: { "X-Idempotency-Key": "coach-key-0001" },
    }),
  };
  const coach1 = await generateAttemptCoaching(coachCtx, learnerActor, stt1.attempt.id, { locale: "en", billing_confirmed: true }, { db });
  assert.equal(aiCalls, 1);
  assert.equal(coach1.billing.cache_hit, false);
  assert.ok(coach1.coaching[0].summary.includes("water"));
  const aiLedgerRows = await db.prepare("SELECT state, business FROM task70_ai WHERE subject = ?1").bind(learnerId).all();
  assert.equal(aiLedgerRows.results.length, 1);
  assert.equal(aiLedgerRows.results[0].business, "learning");
  assert.equal(aiLedgerRows.results[0].state, "complete");

  const coach2 = await generateAttemptCoaching(coachCtx, learnerActor, stt1.attempt.id, { locale: "en", billing_confirmed: true, idempotency_key: "coach-key-0002" }, { db });
  assert.equal(aiCalls, 1);
  assert.equal(coach2.billing.cache_hit, true);

  // 9. Idempotency replay & conflict + AbortSignal cancel
  const replay = await submitSpeakingAttempt(
    { env },
    learnerActor,
    {
      language: "english",
      practice_mode: "sentence",
      source_type: "knowledge_doc",
      source_id: docId,
      target_text: "I drink water.",
      audio_bytes: wav,
      mime_type: "audio/wav",
      idempotency_key: "att-stt-0001",
      request_stt: true,
      request_assessment: true,
    },
    { db, storage, stt: mockStt },
  );
  assert.equal(replay.replayed, true);
  await assert.rejects(
    () => submitSpeakingAttempt(
      { env },
      learnerActor,
      { language: "english", practice_mode: "sentence", target_text: "Different.", audio_bytes: wav, mime_type: "audio/wav", idempotency_key: "att-stt-0001" },
      { db, storage },
    ),
    (e) => e.code === "idempotency_conflict" && e.status === 409,
  );
  const ac = new AbortController();
  ac.abort();
  const cancelled = await submitSpeakingAttempt(
    { env },
    learnerActor,
    { language: "english", practice_mode: "sentence", target_text: "Hello.", audio_bytes: wav, mime_type: "audio/wav", idempotency_key: "att-cancel-0001", request_stt: true, signal: ac.signal },
    { db, storage, stt: mockStt },
  );
  assert.equal(cancelled.attempt.state, "cancelled");

  // 10. Consented Task22 cloud save -> counted by Task71 storageV1 -> Task72 over-quota blocks new saves!
  const beforeStorage = await storageV1(db, learnerId);
  await updateConsent(db, storage, learnerId, "cloud_recording_save", true);
  const saved = await submitSpeakingAttempt(
    { env },
    learnerActor,
    { language: "english", practice_mode: "word", target_text: "water", audio_bytes: wav, mime_type: "audio/wav", idempotency_key: "att-cloudsave-0001", cloud_save_consent: true, storage_action: "save" },
    { db, storage },
  );
  assert.equal(saved.attempt.storage_mode, "task22_private");
  assert.equal((await storageV1(db, learnerId)).usedBytes, beforeStorage.usedBytes + wav.byteLength);

  // Trigger genuine Task72 over-quota state (used > capacity) and verify new cloud save is refused!
  await db.prepare(
    `INSERT INTO task22_shares(id, owner_kind, owner_ref, password_hash, total_bytes, file_count, max_downloads, one_time, state, created_at, updated_at, expires_at, access_scope)
     VALUES('t81_huge_share_01', 'user', ?1, '', 25000000000, 1, 5, 0, 'active', ?2, ?2, '2099-01-01T00:00:00Z', 'private')`,
  ).bind(learnerId, nowIso).run();
  await db.prepare(
    `INSERT INTO task22_share_files(share_id, file_id, relative_path, file_name, mime_type, size_bytes, part_size, part_count, sha256_hex, preview_policy)
     VALUES('t81_huge_share_01', 't81_huge_file_001', 'big.bin', 'big.bin', 'application/octet-stream', 25000000000, 16777216, 1500, '', 'download_only')`,
  ).run();
  assert.ok((await storageV1(db, learnerId)).overBytes > 0);
  await assert.rejects(
    () => submitSpeakingAttempt(
      { env },
      learnerActor,
      { language: "english", practice_mode: "word", target_text: "over", audio_bytes: wav, mime_type: "audio/wav", idempotency_key: "att-overquota-0001", cloud_save_consent: true, storage_action: "save" },
      { db, storage },
    ),
    (e) => e.code === "storage_over_quota_protected" && e.status === 409,
  );
  // Remove synthetic huge fixture
  await db.prepare("DELETE FROM task22_share_files WHERE share_id = 't81_huge_share_01'").run();
  await db.prepare("DELETE FROM task22_shares WHERE id = 't81_huge_share_01'").run();
  await db.prepare("DELETE FROM task72_protection WHERE subject = ?1").bind(learnerId).run();

  // Delete recording releases quota cleanly
  await deleteAttempt(db, storage, learnerId, saved.attempt.id, { recordingOnly: true });
  assert.equal((await storageV1(db, learnerId)).usedBytes, beforeStorage.usedBytes);

  // Revoke cloud_recording_save revokes active saved recordings
  const saved2 = await submitSpeakingAttempt(
    { env },
    learnerActor,
    { language: "english", practice_mode: "word", target_text: "apple", audio_bytes: wav, mime_type: "audio/wav", idempotency_key: "att-cloudsave-0002", cloud_save_consent: true, storage_action: "save" },
    { db, storage },
  );
  assert.equal(saved2.attempt.audio_persisted, true);
  const rev = await updateConsent(db, storage, learnerId, "cloud_recording_save", false);
  assert.equal(rev.effects.revoked_cloud_recordings, 1);
  assert.equal((await storageV1(db, learnerId)).usedBytes, beforeStorage.usedBytes);

  // 10b. Verify summary & Task82 feed include weak tokens BEFORE source deletion!
  const summaryBeforeDel = await getTask81LearningSummary(db, learnerActor, { language: "english", days: 30 });
  assert.equal(summaryBeforeDel.schema_version, "task81.summary.v1");
  assert.ok(summaryBeforeDel.listening.event_count >= 1);
  assert.ok(summaryBeforeDel.speaking.attempt_count >= 1);
  assert.equal(summaryBeforeDel.speaking.verified_acoustic_count, 0);
  assert.equal(summaryBeforeDel.speaking.average_acoustic_pronunciation, null);
  assert.ok(summaryBeforeDel.weak_items.tokens.some((t) => t.token === "water"));

  // 11. Source deletion trigger clears private doc script, segments, assessment cache, and attempt diff!
  await db.prepare("UPDATE task48_knowledge_documents SET status = 'deleted', deleted_at = ?1 WHERE id = ?2").bind(nowIso, docId).run();
  const afterDocDel = await db.prepare("SELECT source_deleted, script_text, audio_playable FROM task81_sessions WHERE id = ?1").bind(jpDocSession.id).first();
  assert.equal(afterDocDel.source_deleted, 1);
  assert.equal(afterDocDel.script_text, "");
  assert.equal(afterDocDel.audio_playable, 0);
  const cacheLeft = await db.prepare("SELECT COUNT(*) AS n FROM task81_assessment_cache WHERE user_id = ?1 AND source_id = ?2").bind(learnerId, docId).first();
  assert.equal(cacheLeft.n, 0);

  // 12. Summary & Task82 feed after source deletion MUST NOT leak deleted private doc tokens!
  const summary = await getTask81LearningSummary(db, learnerActor, { language: "english", days: 30 });
  assert.equal(summary.weak_items.tokens.some((t) => t.token === "water"), false);
  const feed = await getTask81Task82Feed(db, learnerActor, { language: "english", days: 30 });
  assert.equal(feed.contract, "task81-to-task82.v1");
  assert.equal(feed.graded_mastery_mutated, false);

  // 13. Task30 privacy overview + erasure + account soft-delete trigger
  const tables = new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()).results.map((r) => r.name));
  assert.ok((await countTask81UserData(db, tables, learnerId)).total_items > 0);
  const overview = await getPrivacyOverview({ env }, learnerActor);
  assert.ok(overview.categories.find((c) => c.key === "learning").cloud_counts.listening_speaking > 0);
  await eraseTask81UserData(db, storage, tables, learnerId);
  assert.equal((await countTask81UserData(db, tables, learnerId)).total_items, 0);

  // Verify account soft-delete trigger clears otherId's cache and revokes consents
  assert.equal((await db.prepare("SELECT granted FROM task81_consents WHERE user_id = ?1 AND scope = 'external_speech_stt'").bind(otherId).first()).granted, 1);
  await db.prepare("UPDATE task12_users SET deleted = 1 WHERE id = ?1").bind(otherId).run();
  assert.equal((await db.prepare("SELECT granted FROM task81_consents WHERE user_id = ?1 AND scope = 'external_speech_stt'").bind(otherId).first()).granted, 0);
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM task81_assessment_cache WHERE user_id = ?1").bind(otherId).first()).n, 0);
});
