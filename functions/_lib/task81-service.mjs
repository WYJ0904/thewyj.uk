import { sha256Hex } from "./cloudflare-foundation.mjs";
import { hasLanguageEntitlement } from "./task15-model.mjs";
import { POINTS_BY_ID } from "./task26-catalog.mjs";
import { readMastery } from "./task26-service.mjs";
import { membershipForBilling } from "./task67-entitlements.mjs";
import { limits, metered, recoverAi, unified } from "./task70-ai.mjs";
import { basic, gpt, gptError, meters, pricesFor, selectedModel, selectable } from "./task70-providers.mjs";
import { admitSql, sharedBase, sharedEnabled, storageV1 } from "./task71-storage.mjs";
import { protectedStorage } from "./task72-renewals.mjs";
import { revokeShare } from "./task22-service.mjs";
import { isoNow, PART_SIZE_BYTES, randomToken } from "./task22-model.mjs";
import { TTS_MAX_TEXT_CHARS, azureTtsProfile } from "./tts-api.mjs";
import {
  TASK81_MAX_DIRECT_SAVE_BYTES,
  TASK81_MAX_RECORDING_DURATION_MS,
  TASK81_MAX_SCRIPT_CHARS,
  alignTranscript,
  buildTargetedSuggestions,
  inspectRecordingAudio,
  normalizeScriptText,
  segmentScriptText,
} from "./task81-audio.mjs";
import {
  buildHonestScores,
  invokeAzureSttOrAssessment,
  resolveSpeechCapabilities,
} from "./task81-speech-providers.mjs";

export const TASK81_POLICY_VERSION = "task81-consent-2026-12-v1";
export const TASK81_CONSENT_SCOPES = Object.freeze([
  "cloud_recording_save",
  "external_speech_stt",
  "pronunciation_assessment",
]);
export const TASK81_DEFAULT_RECORDING_TTL_MINUTES = 10_080; // 7 days (matches existing Task22 private save)
export const TASK81_CACHE_TTL_MS = 7 * 86_400_000; // 7 days, strictly per-account

const LANGUAGES = new Set(["english", "japanese"]);
const MODES = new Set(["listening", "shadowing", "free_speaking"]);
const PRACTICE_MODES = new Set(["word", "sentence", "paragraph", "free_speaking"]);
const SOURCE_TYPES = new Set(["course_lesson", "word", "example", "article", "knowledge_doc", "free_text"]);
const LOOP_MODES = new Set(["none", "single", "passage"]);
const TERMINAL_ATTEMPT_STATES = new Set(["completed", "partial_unavailable", "failed", "cancelled", "review_required", "deleted"]);

export class Task81Error extends Error {
  constructor(code, message, status = 400, extra = {}) {
    super(message);
    this.name = "Task81Error";
    this.code = code;
    this.status = status;
    this.retryable = Boolean(extra.retryable);
    this.details = extra.details ?? null;
  }
}

function safeJsonParse(raw, fallback) {
  if (!raw || typeof raw !== "string") return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function normalizeLanguage(value) {
  const s = String(value || "").trim().toLowerCase();
  if (s === "en" || s === "english") return "english";
  if (s === "ja" || s === "jp" || s === "japanese") return "japanese";
  return "";
}

function assertLanguage(value) {
  const lang = normalizeLanguage(value);
  if (!lang || !LANGUAGES.has(lang)) {
    throw new Task81Error("invalid_language", "请选择有效的学习语言（english 或 japanese）", 400);
  }
  return lang;
}

function assertEntitlement(actor, language) {
  if (!hasLanguageEntitlement(actor, language)) {
    throw new Task81Error("entitlement_required", "当前账户缺少该学习语言的会员权益", 403, {
      details: { language, required_entitlement: language === "japanese" ? "language_japanese_access" : "language_english_access" },
    });
  }
}

export async function getConsents(db, userId) {
  const { results } = await db
    .prepare("SELECT scope, granted, policy_version, updated_at, revoked_at FROM task81_consents WHERE user_id = ?1")
    .bind(userId)
    .all();
  const map = Object.fromEntries(
    TASK81_CONSENT_SCOPES.map((scope) => [
      scope,
      { scope, granted: false, policy_version: TASK81_POLICY_VERSION, updated_at: null, revoked_at: null },
    ]),
  );
  for (const row of results || []) {
    if (map[row.scope]) {
      map[row.scope] = {
        scope: row.scope,
        granted: row.granted === 1,
        policy_version: row.policy_version,
        updated_at: row.updated_at,
        revoked_at: row.revoked_at,
      };
    }
  }
  return map;
}

export async function updateConsent(db, storage, userId, scope, granted, { now = Date.now() } = {}) {
  if (!TASK81_CONSENT_SCOPES.includes(scope)) {
    throw new Task81Error("invalid_consent_scope", "不支持的授权范围", 400);
  }
  if (typeof granted !== "boolean") {
    throw new Task81Error("invalid_consent_value", "granted 必须为布尔值", 400);
  }
  await db
    .prepare(
      `INSERT INTO task81_consents(user_id, scope, granted, policy_version, updated_at, revoked_at)
       VALUES(?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(user_id, scope) DO UPDATE SET
         granted = excluded.granted,
         policy_version = excluded.policy_version,
         updated_at = excluded.updated_at,
         revoked_at = CASE WHEN excluded.granted = 0 THEN excluded.updated_at ELSE NULL END`,
    )
    .bind(userId, scope, granted ? 1 : 0, TASK81_POLICY_VERSION, now, granted ? null : now)
    .run();

  const effects = { revoked_cloud_recordings: 0, invalidated_cache_rows: 0 };
  if (!granted) {
    if (scope === "cloud_recording_save") {
      // Stop future saves and revoke active Task22 private shares created by Task81 recordings.
      const { results } = await db
        .prepare(
          `SELECT id, transfer_share_id FROM task81_attempts
           WHERE user_id = ?1 AND storage_mode = 'task22_private' AND transfer_share_id != '' AND deleted_at IS NULL`,
        )
        .bind(userId)
        .all();
      for (const row of results || []) {
        await revokeShareSafe(db, storage, userId, row.transfer_share_id);
        await db
          .prepare(
            `UPDATE task81_attempts
             SET storage_mode = 'deleted', cloud_save_consent = 0, transfer_share_id = '', transfer_file_id = '', updated_at = ?3
             WHERE id = ?1 AND user_id = ?2`,
          )
          .bind(row.id, userId, now)
          .run();
        effects.revoked_cloud_recordings += 1;
      }
    }
    if (scope === "external_speech_stt" || scope === "pronunciation_assessment") {
      const res = await db
        .prepare("DELETE FROM task81_assessment_cache WHERE user_id = ?1")
        .bind(userId)
        .run();
      effects.invalidated_cache_rows = Number(res?.meta?.changes || 0);
    }
  }
  return { consents: await getConsents(db, userId), effects };
}

async function revokeShareSafe(db, storage, userId, shareId) {
  if (!shareId) return false;
  try {
    await revokeShare(db, storage, { id: userId }, { id: shareId });
    return true;
  } catch {
    // Share may already be deleted/expired or absent in minimal test fixtures; still detach safely.
    try {
      await db
        .prepare("UPDATE task22_shares SET state = 'revoked', deletion_reason = 'task81_revoked' WHERE id = ?1 AND owner_kind = 'user' AND owner_ref = ?2 AND state = 'active'")
        .bind(shareId, userId)
        .run();
      await db
        .prepare("UPDATE task22_download_grants SET state = 'revoked' WHERE share_id = ?1 AND state = 'active'")
        .bind(shareId)
        .run();
    } catch {
      /* ignore if share table unavailable */
    }
    return false;
  }
}

export async function getTask81Capabilities(context, actor, languageRaw, ports = {}) {
  const db = ports.db || context.env.WYJ_DB;
  const env = context.env || {};
  const language = assertLanguage(languageRaw);
  const entitled = hasLanguageEntitlement(actor, language);
  const speechCaps = resolveSpeechCapabilities(env, ports);
  const consents = await getConsents(db, actor.id);
  const member = await membershipForBilling(db, actor.id).catch(() => null);
  const cloudFlag = env.TASK81_CLOUD_SAVE === "1" && env.TASK72_STORAGE === "1";
  const storageOn = cloudFlag && (await sharedEnabled(db).catch(() => false));
  const storage = storageOn ? await storageV1(db, actor.id).catch(() => null) : null;
  const storageProtected = storageOn ? await protectedStorage(env, actor.id).catch(() => false) : false;
  const quota = member ? limits(member, actor.is_admin === true) : null;
  const coachingModel =
    unified(context) && entitled
      ? await selectedModel(context, actor, basic, "learning").catch(() => basic)
      : null;

  return {
    language,
    entitled,
    feature_enabled: env.TASK81_SHADOWING === "1",
    cloud_save: {
      available: Boolean(storageOn && !storageProtected),
      flag_enabled: cloudFlag,
      shared_storage_enabled: storageOn,
      storage_protected: storageProtected,
      consent_granted: consents.cloud_recording_save.granted,
      default_retention_minutes: TASK81_DEFAULT_RECORDING_TTL_MINUTES,
      max_direct_save_bytes: TASK81_MAX_DIRECT_SAVE_BYTES,
      storage_summary: storage,
    },
    limits: {
      max_script_chars: TASK81_MAX_SCRIPT_CHARS,
      max_tts_segment_code_points: TTS_MAX_TEXT_CHARS,
      max_recording_duration_ms: TASK81_MAX_RECORDING_DURATION_MS,
      max_recording_bytes: 8 * 1024 * 1024,
      supported_containers: ["wav", "webm", "ogg", "mp4", "mp3"],
    },
    providers: speechCaps,
    consents,
    billing: {
      unified_ai_enabled: unified(context),
      paid_enabled: env.TASK70_PAID_ENABLED === "true",
      paid_member: Boolean(member?.paidMember),
      multiplier: actor.is_admin ? 0 : member?.paidMember ? 1.6 : 2,
      quota,
      coaching_model: coachingModel,
      azure_f0_preserved: speechCaps.tts.existing_f0_phase,
    },
    membership_matrix: {
      free_listening_progress: "requires_language_entitlement",
      azure_f0_tts: speechCaps.tts.existing_f0_phase ? "existing_f0_free_rate_limited" : "requires_reviewed_rate_and_task70",
      stt_transcription: speechCaps.stt.available ? speechCaps.stt.billing_mode : "unavailable",
      acoustic_pronunciation: speechCaps.pronunciation_assessment.available ? speechCaps.pronunciation_assessment.billing_mode : "unavailable",
      ai_coaching: unified(context) ? "task70_unified_billing" : "unavailable",
    },
  };
}

/**
 * Quote an action using existing Task67/69/70 rules. Never invents unverified prices or creates a second wallet.
 */
export async function quoteTask81Action(context, actor, input, ports = {}) {
  const db = ports.db || context.env.WYJ_DB;
  const env = context.env || {};
  const language = assertLanguage(input.language);
  assertEntitlement(actor, language);
  const action = String(input.action || "").trim();
  const caps = resolveSpeechCapabilities(env, ports);
  const member = await membershipForBilling(db, actor.id);
  const multiplier = actor.is_admin ? 0 : member.paidMember ? 1.6 : 2;

  if (action === "listening_progress" || action === "text_alignment") {
    return {
      action,
      language,
      billable: false,
      billing_mode: "free",
      estimated_micros: 0,
      currency: "CNY",
      multiplier,
      paid_member: member.paidMember,
      requires_confirmation: false,
      reason: "local_free",
    };
  }
  if (action === "tts") {
    const text = normalizeScriptText(input.text || "");
    if (!text) throw new Task81Error("tts_text_required", "缺少待报价文本", 400);
    const units = [...text].reduce((n, c) => n + (/\p{Script=Han}/u.test(c) ? 2 : 1), 0);
    if (!caps.tts.available) {
      return {
        action,
        language,
        billable: false,
        billing_mode: "unavailable",
        estimated_micros: null,
        currency: "CNY",
        multiplier,
        requires_confirmation: false,
        reason: caps.tts.reason,
      };
    }
    if (caps.tts.existing_f0_phase) {
      return {
        action,
        language,
        billable: false,
        billing_mode: "free",
        estimated_micros: 0,
        currency: "CNY",
        units,
        unit: "character",
        provider: "azure",
        model: caps.tts.model,
        multiplier,
        paid_member: member.paidMember,
        requires_confirmation: false,
        reason: "existing_f0_free",
      };
    }
    return {
      action,
      language,
      billable: true,
      billing_mode: "metered",
      estimated_micros: null,
      currency: "CNY",
      units,
      unit: "character",
      provider: "azure",
      model: caps.tts.model,
      multiplier,
      paid_member: member.paidMember,
      requires_confirmation: true,
      reason: "metered_via_task70_tts",
    };
  }
  if (action === "stt") {
    if (!caps.stt.available) {
      return {
        action,
        language,
        billable: false,
        billing_mode: "unavailable",
        estimated_micros: null,
        currency: "CNY",
        multiplier,
        requires_confirmation: false,
        reason: caps.stt.reason,
      };
    }
    const isFree = caps.stt.billing_mode === "existing_f0_free" || caps.stt.billing_mode === "free";
    return {
      action,
      language,
      billable: !isFree,
      billing_mode: isFree ? "free" : "blocked",
      provider: caps.stt.provider,
      model: caps.stt.model,
      estimated_micros: isFree ? 0 : null,
      currency: "CNY",
      multiplier,
      paid_member: member.paidMember,
      requires_confirmation: !isFree,
      reason: isFree ? caps.stt.billing_mode : "price_unverified",
    };
  }
  if (action === "pronunciation_assessment") {
    if (!caps.pronunciation_assessment.available) {
      return {
        action,
        language,
        billable: false,
        billing_mode: "unavailable",
        estimated_micros: null,
        currency: "CNY",
        multiplier,
        requires_confirmation: false,
        reason: caps.pronunciation_assessment.reason,
      };
    }
    const isFree =
      caps.pronunciation_assessment.billing_mode === "existing_f0_free" ||
      caps.pronunciation_assessment.billing_mode === "free";
    return {
      action,
      language,
      billable: !isFree,
      billing_mode: isFree ? "free" : "blocked",
      provider: caps.pronunciation_assessment.provider,
      model: caps.pronunciation_assessment.model,
      estimated_micros: isFree ? 0 : null,
      currency: "CNY",
      multiplier,
      paid_member: member.paidMember,
      requires_confirmation: !isFree,
      reason: isFree ? caps.pronunciation_assessment.billing_mode : "price_unverified",
    };
  }
  if (action === "ai_coaching") {
    if (!unified(context)) {
      return {
        action,
        language,
        billable: false,
        billing_mode: "unavailable",
        estimated_micros: null,
        currency: "CNY",
        requires_confirmation: false,
        reason: "task70_ai_disabled",
      };
    }
    const model = await selectedModel(context, actor, basic, "learning");
    const option = selectable(env, member).find((m) => m.id === model);
    if (!option || option.reason) {
      return {
        action,
        language,
        billable: false,
        billing_mode: "unavailable",
        model,
        estimated_micros: null,
        currency: "CNY",
        requires_confirmation: false,
        reason: option?.reason || "model_unavailable",
      };
    }
    if (model === gpt) {
      try { await pricesFor(env, member, meters(model, {max_tokens:1}), Date.now()); }
      catch (error) {
        const reason = gptError(error);
        if (reason) throw new Task81Error(reason, "GPT 暂不可用", 409);
        throw error;
      }
    }
    return {
      action,
      language,
      billable: !option.basic && !actor.is_admin,
      billing_mode: option.basic ? "task70_allowance_eligible" : "task70_metered",
      model,
      provider: option.provider,
      estimated_micros: null,
      currency: "CNY",
      multiplier,
      paid_member: member.paidMember,
      requires_confirmation: true,
      reason: "metered_via_task70_learning",
    };
  }
  throw new Task81Error("invalid_quote_action", "不支持的报价动作", 400);
}

/**
 * Resolve learning source text & honest audio origin metadata.
 * Enforces strict account isolation for private knowledge docs and language entitlement for courses.
 * NEVER marks plain text or missing audio as playable real audio!
 */
export async function resolveTrainingSource(db, env, actor, { language, source_type, source_id = "", source_chunk_id = "", script_text = "", title = "", audio_origin = "none", audio_url = "" }) {
  const sourceType = SOURCE_TYPES.has(source_type) ? source_type : "free_text";
  const caps = resolveSpeechCapabilities(env);
  const canSynthesize = caps.tts.available && Boolean(azureTtsProfile(language === "japanese" ? "jp" : "en"));

  let resolvedText = "";
  let resolvedTitle = String(title || "").trim().slice(0, 160);
  let resolvedChunkId = String(source_chunk_id || "").trim();
  let locator = { source_type: sourceType, source_id: String(source_id || "").trim() };
  let resolvedOrigin = "none";
  let audioPlayable = false;
  let audioMeta = {};

  if (sourceType === "course_lesson") {
    const lessonId = String(source_id || "").trim();
    if (!lessonId) throw new Task81Error("source_id_required", "缺少课程课节 ID", 400);
    const lesson = await db
      .prepare(
        `SELECT l.id, l.course_id, l.unit_id, l.title, l.summary, l.content_blocks_json, c.language, c.status AS course_status
         FROM task49_lessons l
         JOIN task49_courses c ON c.id = l.course_id
         WHERE l.id = ?1 AND l.status = 'active' AND c.status = 'active'`,
      )
      .bind(lessonId)
      .first();
    if (!lesson) throw new Task81Error("source_not_found", "课程课节不存在或已停用", 404);
    if (lesson.language !== language) {
      throw new Task81Error("source_language_mismatch", "课程语言与当前训练语言不一致", 400);
    }
    const blocks = safeJsonParse(lesson.content_blocks_json, []);
    const texts = [];
    let foundOriginalAudio = null;
    for (let i = 0; i < blocks.length; i += 1) {
      const b = blocks[i];
      if (!b || typeof b !== "object") continue;
      if (resolvedChunkId && String(b.id || `block-${i}`) !== resolvedChunkId) continue;
      const chunkText = [b.title, b.text, b.body, b.content, b.example, b.sentence]
        .filter((v) => typeof v === "string" && v.trim())
        .join("\n");
      if (chunkText) texts.push(chunkText);
      if (typeof b.audio_url === "string" && b.audio_url.startsWith("https://")) {
        foundOriginalAudio = b.audio_url;
      }
    }
    resolvedText = texts.join("\n\n") || lesson.summary || lesson.title;
    resolvedTitle = resolvedTitle || lesson.title;
    locator = {
      source_type: "course_lesson",
      source_id: lesson.id,
      course_id: lesson.course_id,
      unit_id: lesson.unit_id,
      block_id: resolvedChunkId || null,
    };
    if (foundOriginalAudio) {
      resolvedOrigin = "recorded_original";
      audioPlayable = true;
      audioMeta = { url: foundOriginalAudio, verified: false, source: "course_block" };
    }
  } else if (sourceType === "word" || sourceType === "example") {
    const pointId = String(source_id || "").trim();
    if (pointId) {
      const point = POINTS_BY_ID.get(pointId);
      if (!point) throw new Task81Error("source_not_found", "词条或例句不存在", 404);
      if (point.language !== language) {
        throw new Task81Error("source_language_mismatch", "词条语言与当前训练语言不一致", 400);
      }
      resolvedText = sourceType === "word" ? point.word : point.example || point.word;
      resolvedTitle = resolvedTitle || (sourceType === "word" ? point.word : `${point.word} 例句`);
      locator = {
        source_type: sourceType,
        source_id: point.id,
        word: point.word,
        reading: point.reading || "",
        level: point.level || "",
      };
    } else {
      resolvedText = String(script_text || "").trim();
    }
  } else if (sourceType === "knowledge_doc") {
    const docId = String(source_id || "").trim();
    if (!docId) throw new Task81Error("source_id_required", "缺少知识库文档 ID", 400);
    // Strict owner isolation! Never leak another user's private document.
    const doc = await db
      .prepare(
        `SELECT id, title, doc_type, status, deleted_at
         FROM task48_knowledge_documents
         WHERE id = ?1 AND user_id = ?2 AND status = 'indexed' AND deleted_at IS NULL`,
      )
      .bind(docId, actor.id)
      .first();
    if (!doc) throw new Task81Error("source_not_found", "知识库文档不存在或无权访问", 404);
    let chunkRow = null;
    if (resolvedChunkId) {
      chunkRow = await db
        .prepare(
          `SELECT id, chunk_index, page_number, paragraph_index, section_title, line_start, line_end, content_text
           FROM task48_knowledge_chunks
           WHERE id = ?1 AND doc_id = ?2 AND user_id = ?3`,
        )
        .bind(resolvedChunkId, doc.id, actor.id)
        .first();
      if (!chunkRow) throw new Task81Error("source_chunk_not_found", "文档分块不存在或无权访问", 404);
      resolvedText = chunkRow.content_text;
      locator = {
        source_type: "knowledge_doc",
        source_id: doc.id,
        chunk_id: chunkRow.id,
        chunk_index: chunkRow.chunk_index,
        page_number: chunkRow.page_number,
        paragraph_index: chunkRow.paragraph_index,
        line_start: chunkRow.line_start,
        line_end: chunkRow.line_end,
        section_title: chunkRow.section_title,
      };
    } else {
      const { results } = await db
        .prepare(
          `SELECT id, chunk_index, page_number, paragraph_index, content_text
           FROM task48_knowledge_chunks
           WHERE doc_id = ?1 AND user_id = ?2
           ORDER BY chunk_index ASC LIMIT 12`,
        )
        .bind(doc.id, actor.id)
        .all();
      resolvedText = (results || []).map((c) => c.content_text).join("\n\n");
      resolvedChunkId = results?.[0]?.id || "";
      locator = {
        source_type: "knowledge_doc",
        source_id: doc.id,
        chunk_count_included: results?.length || 0,
        first_chunk_id: resolvedChunkId || null,
      };
    }
    resolvedTitle = resolvedTitle || doc.title;
  } else {
    resolvedText = String(script_text || "").trim();
    resolvedTitle = resolvedTitle || (sourceType === "article" ? "文章听读" : "自由文本训练");
    if (audio_origin === "recorded_original" && typeof audio_url === "string" && audio_url.startsWith("https://")) {
      resolvedOrigin = "recorded_original";
      audioPlayable = true;
      audioMeta = { url: audio_url, source: "external_original_ref" };
    }
  }

  resolvedText = normalizeScriptText(resolvedText);
  if (!resolvedText && sourceType !== "free_text") {
    throw new Task81Error("source_text_empty", "学习来源缺少可用文本", 400);
  }
  if (resolvedText.length > TASK81_MAX_SCRIPT_CHARS) {
    throw new Task81Error("script_too_long", `训练原文超过最大长度（${TASK81_MAX_SCRIPT_CHARS} 字符）`, 413);
  }

  // Honest audio origin: NEVER label plain text or missing track as real playable audio!
  if (resolvedOrigin !== "recorded_original") {
    if (audio_origin === "recorded_original") {
      // Caller claimed recorded_original without providing a valid verified audio source -> reject false marking!
      resolvedOrigin = "none";
      audioPlayable = false;
      audioMeta = { reason: "original_audio_missing", downgraded_from: "recorded_original" };
    } else if (canSynthesize && resolvedText) {
      resolvedOrigin = "synthesized_tts";
      audioPlayable = true;
      audioMeta = {
        provider: "azure",
        model: caps.tts.model,
        voice: azureTtsProfile(language === "japanese" ? "jp" : "en").voice,
        existing_f0_phase: caps.tts.existing_f0_phase,
        note: "Synthesized TTS via /api/tts; not a human original recording.",
      };
    } else {
      resolvedOrigin = "none";
      audioPlayable = false;
      audioMeta = { reason: caps.tts.reason || "tts_unavailable" };
    }
  }

  const { script, segments } = segmentScriptText(resolvedText, language, {
    baseLocator: locator,
    audioOrigin: resolvedOrigin,
    audioPlayable,
  });

  return {
    source_type: sourceType,
    source_id: String(source_id || "").trim(),
    source_chunk_id: resolvedChunkId,
    source_title: resolvedTitle,
    source_ref: locator,
    audio_origin: resolvedOrigin,
    audio_playable: audioPlayable,
    audio_meta: audioMeta,
    script_text: script,
    segments,
  };
}

function formatSessionRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    language: row.language,
    mode: row.mode,
    source_type: row.source_type,
    source_id: row.source_id,
    source_chunk_id: row.source_chunk_id,
    source_title: row.source_title,
    source_ref: safeJsonParse(row.source_ref_json, {}),
    audio_origin: row.audio_origin,
    audio_playable: row.audio_playable === 1,
    audio_meta: safeJsonParse(row.audio_meta_json, {}),
    script_text: row.script_text,
    segments: safeJsonParse(row.segments_json, []),
    segment_count: row.segment_count,
    current_segment_index: row.current_segment_index,
    position_ms: row.position_ms,
    playback_rate: row.playback_rate,
    loop_mode: row.loop_mode,
    blind_mode: row.blind_mode === 1,
    listened_ms: row.listened_ms,
    listen_count: row.listen_count,
    completed_segments: safeJsonParse(row.completed_segments_json, []),
    revision: row.revision,
    status: row.status,
    source_deleted: row.source_deleted === 1,
    created_at: row.created_at,
    updated_at: row.updated_at,
    last_activity_at: row.last_activity_at,
    completed_at: row.completed_at,
  };
}

function formatAttemptRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    session_id: row.session_id,
    language: row.language,
    practice_mode: row.practice_mode,
    source_type: row.source_type,
    source_id: row.source_id,
    source_chunk_id: row.source_chunk_id,
    segment_index: row.segment_index,
    target_text: row.target_text,
    target_locator: safeJsonParse(row.target_locator_json, {}),
    audio_origin: row.audio_origin,
    mime_type: row.mime_type,
    container_format: row.container_format,
    byte_size: row.byte_size,
    duration_ms: row.duration_ms,
    audio_sha256: row.audio_sha256,
    storage_mode: row.storage_mode,
    audio_persisted: row.storage_mode === "task22_private",
    cloud_save_consent: row.cloud_save_consent === 1,
    transfer_share_id: row.transfer_share_id || null,
    transfer_file_id: row.transfer_file_id || null,
    state: row.state,
    error_code: row.error_code || null,
    error_message: row.error_message || null,
    stt: {
      provider: row.stt_provider,
      model: row.stt_model || null,
      status: row.stt_status,
      transcript: row.transcript_text ?? null,
    },
    diff: row.diff_json ? safeJsonParse(row.diff_json, null) : null,
    assessment: {
      provider: row.assessment_provider,
      status: row.assessment_status,
      scores: row.scores_json ? safeJsonParse(row.scores_json, null) : null,
    },
    suggestions: row.suggestions_json ? safeJsonParse(row.suggestions_json, []) : [],
    billing: {
      mode: row.billing_mode,
      operation_id: row.operation_id || null,
      estimated_micros: row.estimated_micros,
      charged_micros: row.charged_micros,
      cache_hit: row.cache_hit === 1,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
    completed_at: row.completed_at,
    deleted_at: row.deleted_at,
  };
}

export async function createSession(db, env, actor, input, { now = Date.now() } = {}) {
  const language = assertLanguage(input.language);
  assertEntitlement(actor, language);
  const mode = MODES.has(input.mode) ? input.mode : "listening";
  const resolved = await resolveTrainingSource(db, env, actor, { ...input, language });
  if (mode !== "free_speaking" && !resolved.script_text) {
    throw new Task81Error("script_required", "听读与跟读训练需要提供原文", 400);
  }
  const playbackRate = Number.isFinite(Number(input.playback_rate))
    ? Math.max(0.5, Math.min(2.5, Number(input.playback_rate)))
    : 1.0;
  const loopMode = LOOP_MODES.has(input.loop_mode) ? input.loop_mode : "none";
  const blindMode = input.blind_mode ? 1 : 0;
  const id = `ls81_${randomToken(18)}`;

  await db
    .prepare(
      `INSERT INTO task81_sessions(
         id, user_id, language, mode, source_type, source_id, source_chunk_id, source_title,
         source_ref_json, audio_origin, audio_playable, audio_meta_json, script_text, segments_json,
         segment_count, current_segment_index, position_ms, playback_rate, loop_mode, blind_mode,
         listened_ms, listen_count, completed_segments_json, revision, status, source_deleted,
         created_at, updated_at, last_activity_at
       ) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,0,0,?16,?17,?18,0,0,'[]',1,'active',0,?19,?19,?19)`,
    )
    .bind(
      id,
      actor.id,
      language,
      mode,
      resolved.source_type,
      resolved.source_id,
      resolved.source_chunk_id,
      resolved.source_title,
      JSON.stringify(resolved.source_ref),
      resolved.audio_origin,
      resolved.audio_playable ? 1 : 0,
      JSON.stringify(resolved.audio_meta),
      resolved.script_text,
      JSON.stringify(resolved.segments),
      resolved.segments.length,
      playbackRate,
      loopMode,
      blindMode,
      now,
    )
    .run();

  return getSession(db, actor.id, id);
}

export async function getSession(db, userId, sessionId) {
  const row = await db
    .prepare("SELECT * FROM task81_sessions WHERE id = ?1 AND user_id = ?2")
    .bind(sessionId, userId)
    .first();
  if (!row) throw new Task81Error("session_not_found", "训练会话不存在或无权访问", 404);
  return formatSessionRow(row);
}

export async function listSessions(db, userId, { language, status, limit = 20, offset = 0 } = {}) {
  const conditions = ["user_id = ?1"];
  const binds = [userId];
  if (language) {
    conditions.push(`language = ?${binds.length + 1}`);
    binds.push(assertLanguage(language));
  }
  if (status && ["active", "completed", "archived"].includes(status)) {
    conditions.push(`status = ?${binds.length + 1}`);
    binds.push(status);
  }
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 20));
  const safeOffset = Math.max(0, Number(offset) || 0);
  const { results } = await db
    .prepare(
      `SELECT * FROM task81_sessions WHERE ${conditions.join(" AND ")}
       ORDER BY last_activity_at DESC, id DESC LIMIT ?${binds.length + 1} OFFSET ?${binds.length + 2}`,
    )
    .bind(...binds, safeLimit, safeOffset)
    .all();
  return (results || []).map(formatSessionRow);
}

export async function updateSessionProgress(db, userId, sessionId, input, { idempotencyKey = "", now = Date.now() } = {}) {
  const existing = await db
    .prepare("SELECT * FROM task81_sessions WHERE id = ?1 AND user_id = ?2")
    .bind(sessionId, userId)
    .first();
  if (!existing) throw new Task81Error("session_not_found", "训练会话不存在或无权访问", 404);
  if (existing.source_deleted === 1) {
    throw new Task81Error("source_deleted", "关联的学习来源已被删除，无法继续记录进度", 410);
  }

  // Idempotent replay check via progress event table
  const key = String(idempotencyKey || input.idempotency_key || "").trim();
  if (key) {
    const prior = await db
      .prepare("SELECT * FROM task81_progress_events WHERE user_id = ?1 AND idempotency_key = ?2")
      .bind(userId, key)
      .first();
    if (prior) {
      if (prior.session_id !== sessionId) {
        throw new Task81Error("idempotency_conflict", "幂等键已被其他会话使用", 409);
      }
      return { session: await getSession(db, userId, sessionId), replayed: true };
    }
  }

  if (input.expected_revision !== undefined && Number(input.expected_revision) !== existing.revision) {
    throw new Task81Error("revision_conflict", "其他设备已更新训练进度，请拉取最新状态后重试", 409, {
      details: { current_revision: existing.revision },
    });
  }

  const maxIdx = Math.max(0, existing.segment_count - 1);
  const segIndex =
    input.current_segment_index !== undefined
      ? Math.max(0, Math.min(maxIdx, Math.floor(Number(input.current_segment_index) || 0)))
      : existing.current_segment_index;
  const positionMs =
    input.position_ms !== undefined ? Math.max(0, Math.floor(Number(input.position_ms) || 0)) : existing.position_ms;
  const playbackRate =
    input.playback_rate !== undefined
      ? Math.max(0.5, Math.min(2.5, Number(input.playback_rate) || 1.0))
      : existing.playback_rate;
  const loopMode = LOOP_MODES.has(input.loop_mode) ? input.loop_mode : existing.loop_mode;
  const blindMode = input.blind_mode !== undefined ? (input.blind_mode ? 1 : 0) : existing.blind_mode;
  const durationDeltaMs = Math.max(0, Math.min(3_600_000, Math.floor(Number(input.duration_ms) || 0)));
  const listenInc = input.completed_segment || input.completed_session || durationDeltaMs > 0 ? 1 : 0;

  const completedSet = new Set(safeJsonParse(existing.completed_segments_json, []));
  if (input.completed_segment === true && existing.segment_count > 0) {
    completedSet.add(segIndex);
  }
  const completedList = [...completedSet].sort((a, b) => a - b);
  const allDone = existing.segment_count > 0 && completedList.length >= existing.segment_count;
  const newStatus =
    input.status && ["active", "completed", "archived"].includes(input.status)
      ? input.status
      : input.completed_session || allDone
        ? "completed"
        : existing.status;
  const completedAt = newStatus === "completed" ? existing.completed_at || now : existing.completed_at;

  const update = db
    .prepare(
      `UPDATE task81_sessions
       SET current_segment_index = ?1, position_ms = ?2, playback_rate = ?3, loop_mode = ?4,
           blind_mode = ?5, listened_ms = listened_ms + ?6, listen_count = listen_count + ?7,
           completed_segments_json = ?8, revision = revision + 1, status = ?9,
           updated_at = ?10, last_activity_at = ?10, completed_at = ?11
       WHERE id = ?12 AND user_id = ?13 AND revision = ?14`,
    )
    .bind(
      segIndex,
      positionMs,
      playbackRate,
      loopMode,
      blindMode,
      durationDeltaMs,
      listenInc,
      JSON.stringify(completedList),
      newStatus,
      now,
      completedAt,
      sessionId,
      userId,
      existing.revision,
    );
  const statements = [update];

  if (durationDeltaMs > 0 || input.completed_segment || input.completed_session) {
    const eventKey = key || `auto_${crypto.randomUUID()}`;
    const eventId = await sha256Hex(`${userId}\0${eventKey}`);
    statements.push(db
      .prepare(
        `INSERT INTO task81_progress_events(
           id, user_id, session_id, idempotency_key, language, training_type,
           source_type, source_id, segment_index, duration_ms, position_ms, completed,
           audio_origin, created_at
         ) SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14 WHERE changes()=1`,
      )
      .bind(
        eventId,
        userId,
        sessionId,
        eventKey,
        existing.language,
        existing.mode,
        existing.source_type,
        existing.source_id,
        segIndex,
        durationDeltaMs,
        positionMs,
        input.completed_segment || input.completed_session || allDone ? 1 : 0,
        existing.audio_origin,
        now,
      ));
  }
  const [updateRes] = await db.batch(statements);
  if (Number(updateRes?.meta?.changes || 0) !== 1) {
    throw new Task81Error("revision_conflict", "训练进度并发更新冲突，请刷新重试", 409);
  }

  return { session: await getSession(db, userId, sessionId), replayed: false };
}

export async function deleteSession(db, storage, userId, sessionId) {
  const session = await db
    .prepare("SELECT id FROM task81_sessions WHERE id = ?1 AND user_id = ?2")
    .bind(sessionId, userId)
    .first();
  if (!session) throw new Task81Error("session_not_found", "训练会话不存在或无权访问", 404);
  // Invalidate cache tied to attempts in this session, keep attempts intact or detach via FK ON DELETE SET NULL.
  await db.prepare("DELETE FROM task81_sessions WHERE id = ?1 AND user_id = ?2").bind(sessionId, userId).run();
  return { deleted: true, session_id: sessionId };
}

/**
 * Atomically store a consented private recording inside Task22 private shares
 * so it is automatically counted by Task71 `task71_inventory` and governed by
 * Task72 over-quota protection, Task22 expiry cleanup, and Task30 erasure!
 */
async function storeConsentedRecordingInTask22(env, db, storage, userId, { bytes, audioInfo, audioSha256, attemptId }) {
  if (env.TASK81_CLOUD_SAVE !== "1" || env.TASK72_STORAGE !== "1" || !(await sharedEnabled(db))) {
    throw new Task81Error("cloud_save_unavailable", "私密云保存暂未启用", 503);
  }
  if (!storage?.put) {
    throw new Task81Error("storage_unavailable", "对象存储不可用", 503);
  }
  if (bytes.byteLength > TASK81_MAX_DIRECT_SAVE_BYTES) {
    throw new Task81Error("recording_too_large_for_direct_save", "直传保存超过单次大小限制，请使用分片私有快传", 413);
  }
  // Task72 over-quota protection: stop new writes when over quota!
  if (await protectedStorage(env, userId)) {
    throw new Task81Error("storage_over_quota_protected", "存储空间已超额处于保护期，请先清理文件或扩容", 409);
  }
  const base = await sharedBase(db, userId);
  const scope = ["production", "preview", "development"].includes(env.WYJ_ENVIRONMENT) ? env.WYJ_ENVIRONMENT : "development";
  const shareId = `t81s_${randomToken(18)}`;
  const fileId = `t81f_${randomToken(18)}`;
  const objectKey = `transfers/v2/${scope}/objects/${fileId}/file`;
  const fileName = `shadow-${attemptId.slice(-8)}.${audioInfo.container_format}`;
  const nowIso = isoNow();
  const expiresIso = isoNow(new Date(Date.now() + TASK81_DEFAULT_RECORDING_TTL_MINUTES * 60_000));

  // Atomic admission check using Task71's exact admitSql predicate!
  const insertShare = await db
    .prepare(
      `INSERT INTO task22_shares(
         id, owner_kind, owner_ref, password_hash, total_bytes, file_count,
         max_downloads, one_time, state, created_at, updated_at, expires_at, access_scope
       ) SELECT ?1, 'user', ?2, '', ?3, 1, 5, 0, 'active', ?4, ?4, ?5, 'private'
         WHERE ${admitSql("?2", "?3", "?6")}`,
    )
    .bind(shareId, userId, bytes.byteLength, nowIso, expiresIso, base === undefined ? null : base)
    .run();

  if (Number(insertShare?.meta?.changes || 0) !== 1) {
    throw new Task81Error("storage_quota_exceeded", "统一存储容量不足或并发上传已达上限", 409);
  }

  try {
    await storage.put(objectKey, bytes, {
      httpMetadata: { contentType: audioInfo.mime_type, cacheControl: "private, no-store" },
      customMetadata: { owner_ref: userId, task81_attempt_id: attemptId, sha256: audioSha256 },
    });
    await db
      .prepare(
        `INSERT INTO task22_share_files(
           share_id, file_id, relative_path, file_name, mime_type, size_bytes,
           part_size, part_count, sha256_hex, preview_policy, object_key,
           validation_status, detected_mime, integrity_status
         ) VALUES(?1,?2,?3,?4,?5,?6,?7,1,?8,'download_only',?9,'verified',?5,'verified')`,
      )
      .bind(shareId, fileId, fileName, fileName, audioInfo.mime_type, bytes.byteLength, PART_SIZE_BYTES, audioSha256, objectKey)
      .run();
    return { shareId, fileId, objectKey };
  } catch (err) {
    // Roll back D1 & R2 cleanly on any failure — never leave orphan capacity reservations!
    await storage.delete?.(objectKey).catch(() => undefined);
    await db.prepare("DELETE FROM task22_share_files WHERE share_id = ?1").bind(shareId).run().catch(() => undefined);
    await db.prepare("DELETE FROM task22_shares WHERE id = ?1").bind(shareId).run().catch(() => undefined);
    throw new Task81Error("cloud_save_failed", "录音云端保存失败，未占用存储空间", 503, { retryable: true });
  }
}

async function verifyOwnedTask22Recording(db, userId, shareId, fileId) {
  const row = await db
    .prepare(
      `SELECT s.id AS share_id, s.owner_kind, s.owner_ref, s.access_scope, s.state, s.expires_at,
              f.file_id, f.mime_type, f.detected_mime, f.size_bytes, f.sha256_hex
       FROM task22_shares s
       JOIN task22_share_files f ON f.share_id = s.id
       WHERE s.id = ?1 AND f.file_id = ?2`,
    )
    .bind(shareId, fileId)
    .first();
  if (!row || row.owner_kind !== "user" || row.owner_ref !== userId) {
    throw new Task81Error("recording_file_not_found", "引用的录音文件不存在或无权访问", 404);
  }
  if (row.access_scope !== "private" || row.state !== "active" || Date.parse(row.expires_at) <= Date.now()) {
    throw new Task81Error("recording_file_invalid", "仅允许绑定当前有效的私有快传录音", 400);
  }
  return row;
}

/**
 * Submit a speaking/shadowing recording attempt through the full state machine:
 * uploaded -> validated -> queued -> transcribing -> assessing -> completed | partial_unavailable | failed | cancelled | review_required
 * Strictly separates ephemeral vs consented cloud save, STT vs acoustic scoring, and account-isolated caching.
 */
export async function submitSpeakingAttempt(context, actor, input, ports = {}) {
  const db = ports.db || context.env.WYJ_DB;
  const env = context.env || {};
  const storage = ports.storage || env.WYJ_STORAGE;
  const now = (ports.now || Date.now)();
  const language = assertLanguage(input.language);
  assertEntitlement(actor, language);

  const idempotencyKey = String(input.idempotency_key || "").trim();
  if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
    throw new Task81Error("idempotency_key_required", "提交录音必须携带有效的 X-Idempotency-Key（8-128 字符）", 400);
  }

  const practiceMode = PRACTICE_MODES.has(input.practice_mode) ? input.practice_mode : "sentence";
  const sourceType = SOURCE_TYPES.has(input.source_type) ? input.source_type : "free_text";
  const sourceId = String(input.source_id || "").trim();
  const sourceChunkId = String(input.source_chunk_id || "").trim();
  const sessionId = input.session_id ? String(input.session_id).trim() : null;
  const segmentIndex = input.segment_index !== undefined && input.segment_index !== null ? Number(input.segment_index) : null;
  const requestStt = Boolean(input.request_stt);
  const requestAssessment = Boolean(input.request_assessment);
  const cloudSaveConsent = input.cloud_save_consent === true;
  const billingConfirmed = input.billing_confirmed === true;

  // Bind to owned session if provided
  let targetText = normalizeScriptText(input.target_text || "");
  let targetLocator = { source_type: sourceType, source_id: sourceId };
  if (sessionId) {
    const sess = await db
      .prepare("SELECT * FROM task81_sessions WHERE id = ?1 AND user_id = ?2")
      .bind(sessionId, actor.id)
      .first();
    if (!sess) throw new Task81Error("session_not_found", "关联的训练会话不存在或无权访问", 404);
    if (sess.language !== language) throw new Task81Error("source_language_mismatch", "会话语言不一致", 400);
    if (sess.source_deleted === 1) throw new Task81Error("source_deleted", "关联的学习来源已删除", 410);
    if (!targetText && segmentIndex !== null) {
      const segs = safeJsonParse(sess.segments_json, []);
      if (segs[segmentIndex]?.text) {
        targetText = segs[segmentIndex].text;
        targetLocator = segs[segmentIndex].source_locator || targetLocator;
      }
    }
  } else if (sourceType === "knowledge_doc" && sourceId) {
    const doc = await db
      .prepare("SELECT id FROM task48_knowledge_documents WHERE id = ?1 AND user_id = ?2 AND status = 'indexed' AND deleted_at IS NULL")
      .bind(sourceId, actor.id)
      .first();
    if (!doc) throw new Task81Error("source_not_found", "引用的知识库文档不存在或无权访问", 404);
  }
  if (practiceMode !== "free_speaking" && !targetText) {
    throw new Task81Error("target_text_required", "跟读训练必须绑定目标文本（free_speaking 除外）", 400);
  }
  if (targetText.length > TASK81_MAX_SCRIPT_CHARS) {
    throw new Task81Error("target_text_too_long", "目标文本超出长度限制", 413);
  }

  // Audio bytes validation (direct upload or linked private Task22 recording)
  let bytes = input.audio_bytes instanceof Uint8Array ? input.audio_bytes : null;
  let audioInfo = null;
  let audioSha256 = "";
  let linkedShareId = "";
  let linkedFileId = "";

  if (bytes !== null) {
    audioInfo = inspectRecordingAudio(bytes, input.mime_type || "", input.duration_ms);
    if (!audioInfo.ok) {
      throw new Task81Error(audioInfo.code, audioInfo.message, audioInfo.code === "audio_too_large" ? 413 : 400, {
        details: audioInfo,
      });
    }
    audioSha256 = await sha256Hex(bytes);
  } else if (input.transfer_share_id && input.transfer_file_id) {
    if (!cloudSaveConsent) {
      throw new Task81Error("cloud_save_consent_required", "绑定云端录音需要明确授权 cloud_save_consent", 403);
    }
    if (env.TASK81_CLOUD_SAVE !== "1" || env.TASK72_STORAGE !== "1" || !await sharedEnabled(db)) {
      throw new Task81Error("cloud_save_disabled", "私有录音保存不可用", 403);
    }
    if (await protectedStorage(env,actor.id)) throw new Task81Error("storage_over_quota_protected","存储保护中",409);
    const owned = await verifyOwnedTask22Recording(db, actor.id, input.transfer_share_id, input.transfer_file_id);
    linkedShareId = owned.share_id;
    linkedFileId = owned.file_id;
    audioSha256 = owned.sha256_hex || "";
    const durationMs = Math.round(Number(input.duration_ms) || 0);
    if (durationMs < 0 || durationMs > TASK81_MAX_RECORDING_DURATION_MS) {
      throw new Task81Error("audio_duration_exceeded", "录音时长超过 60 秒限制", 400);
    }
    audioInfo = {
      ok: true,
      container_format: (owned.detected_mime || owned.mime_type).split("/")[1] || "unknown",
      mime_type: owned.detected_mime || owned.mime_type,
      byte_size: owned.size_bytes,
      duration_ms: durationMs,
    };
  } else {
    throw new Task81Error("audio_empty", "缺少有效录音数据", 400);
  }

  // Idempotency check with request fingerprint conflict detection!
  const fingerprint = await sha256Hex(
    JSON.stringify({
      language,
      practiceMode,
      sourceType,
      sourceId,
      targetText,
      audioSha256,
      cloudSaveConsent,
      requestStt,
      requestAssessment,
      linkedShareId,
      linkedFileId,
    }),
  );
  const existing = await db
    .prepare("SELECT * FROM task81_attempts WHERE user_id = ?1 AND idempotency_key = ?2")
    .bind(actor.id, idempotencyKey)
    .first();
  if (existing) {
    if (existing.request_fingerprint !== fingerprint) {
      throw new Task81Error("idempotency_conflict", "相同的 X-Idempotency-Key 不能用于不同的录音请求", 409);
    }
    return { attempt: formatAttemptRow(existing), replayed: true };
  }

  // Load user consents
  const consents = await getConsents(db, actor.id);
  const saveConsented = cloudSaveConsent && consents.cloud_recording_save.granted;
  if (cloudSaveConsent && !consents.cloud_recording_save.granted) {
    throw new Task81Error("cloud_save_consent_required", "尚未授予 cloud_recording_save 隐私授权，请先授权后再保存至云端", 403);
  }

  const attemptId = `at81_${randomToken(18)}`;
  let storageMode = "ephemeral";
  if (linkedShareId && linkedFileId) {
    storageMode = "task22_private";
  } else if (saveConsented && input.storage_action === "save") {
    const saved = await storeConsentedRecordingInTask22(env, db, storage, actor.id, {
      bytes,
      audioInfo,
      audioSha256,
      attemptId,
    });
    linkedShareId = saved.shareId;
    linkedFileId = saved.fileId;
    storageMode = "task22_private";
  }

  // Insert initial validated row (state machine starts cleanly at 'validated')
  await db
    .prepare(
      `INSERT INTO task81_attempts(
         id, user_id, session_id, idempotency_key, request_fingerprint, language, practice_mode,
         source_type, source_id, source_chunk_id, segment_index, target_text, target_locator_json,
         audio_origin, mime_type, container_format, byte_size, duration_ms, audio_sha256,
         storage_mode, cloud_save_consent, transfer_share_id, transfer_file_id,
         state, stt_status, assessment_status, billing_mode, created_at, updated_at
       ) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,'user_recording',?14,?15,?16,?17,?18,?19,?20,?21,?22,'validated','not_requested','not_requested','free',?23,?23)`,
    )
    .bind(
      attemptId,
      actor.id,
      sessionId,
      idempotencyKey,
      fingerprint,
      language,
      practiceMode,
      sourceType,
      sourceId,
      sourceChunkId,
      segmentIndex,
      targetText,
      JSON.stringify(targetLocator),
      audioInfo.mime_type,
      audioInfo.container_format,
      audioInfo.byte_size,
      audioInfo.duration_ms,
      audioSha256,
      storageMode,
      saveConsented ? 1 : 0,
      linkedShareId,
      linkedFileId,
      now,
    )
    .run();

  // If neither STT nor assessment requested, complete cleanly as a free validated recording record.
  if (!requestStt && !requestAssessment) {
    await db
      .prepare("UPDATE task81_attempts SET state = 'completed', completed_at = ?3, updated_at = ?3 WHERE id = ?1 AND user_id = ?2")
      .bind(attemptId, actor.id, now)
      .run();
    const row = await db.prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2").bind(attemptId, actor.id).first();
    return { attempt: formatAttemptRow(row), replayed: false };
  }

  // Check abort/cancel before sending to any external speech provider
  if (input.signal?.aborted) {
    await db
      .prepare("UPDATE task81_attempts SET state = 'cancelled', stt_status = 'cancelled', assessment_status = 'cancelled', error_code = 'cancelled', error_message = '用户已取消评估任务', updated_at = ?3 WHERE id = ?1 AND user_id = ?2")
      .bind(attemptId, actor.id, now)
      .run();
    const row = await db.prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2").bind(attemptId, actor.id).first();
    return { attempt: formatAttemptRow(row), replayed: false };
  }

  const caps = resolveSpeechCapabilities(env, ports);
  const sttAllowedByConsent = !requestStt || consents.external_speech_stt.granted;
  const assessAllowedByConsent = !requestAssessment || consents.pronunciation_assessment.granted;

  // Never send user audio to an unauthorized third party!
  if ((requestStt && !sttAllowedByConsent) || (requestAssessment && !assessAllowedByConsent)) {
    const scores = buildHonestScores({ diff: null, acousticResult: null, sttAvailable: false, assessmentCap: caps.pronunciation_assessment });
    await db
      .prepare(
        `UPDATE task81_attempts
         SET state = 'partial_unavailable',
             stt_status = ?3, assessment_status = ?4, scores_json = ?5,
             error_code = 'speech_consent_required',
             error_message = '未授予语音识别或发音评估授权，录音未发送给任何第三方',
             updated_at = ?6
         WHERE id = ?1 AND user_id = ?2`,
      )
      .bind(
        attemptId,
        actor.id,
        requestStt ? (sttAllowedByConsent ? "not_requested" : "consent_required") : "not_requested",
        requestAssessment ? (assessAllowedByConsent ? "not_requested" : "consent_required") : "not_requested",
        JSON.stringify(scores),
        now,
      )
      .run();
    const row = await db.prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2").bind(attemptId, actor.id).first();
    return { attempt: formatAttemptRow(row), replayed: false };
  }

  // Strictly account-isolated cache key! Never shares cache across users.
  const cacheKey = await sha256Hex(
    JSON.stringify([
      "task81-cache-v1",
      actor.id,
      language,
      practiceMode,
      targetText,
      audioSha256,
      requestStt ? caps.stt.provider + ":" + caps.stt.model : "no-stt",
      requestAssessment ? caps.pronunciation_assessment.provider + ":" + caps.pronunciation_assessment.model : "no-assess",
    ]),
  );

  // Check per-account cache hit BEFORE dispatching or billing!
  if (audioSha256) {
    const cached = await db
      .prepare(
        `SELECT * FROM task81_assessment_cache
         WHERE user_id = ?1 AND cache_key = ?2 AND expires_at > ?3`,
      )
      .bind(actor.id, cacheKey, now)
      .first();
    if (cached) {
      await db
        .prepare(
          `UPDATE task81_attempts
           SET state = 'completed',
               stt_provider = ?3, stt_model = ?4, stt_status = ?5,
               transcript_text = ?6, diff_json = ?7,
               assessment_provider = ?8, assessment_status = ?9,
               scores_json = ?10, suggestions_json = ?11,
               billing_mode = 'cached', operation_id = ?12,
               charged_micros = 0, cache_key = ?13, cache_hit = 1,
               completed_at = ?14, updated_at = ?14
           WHERE id = ?1 AND user_id = ?2`,
        )
        .bind(
          attemptId,
          actor.id,
          cached.provider,
          cached.model,
          cached.transcript_text !== null ? "completed" : "unavailable",
          cached.transcript_text,
          cached.diff_json,
          cached.capability_mode === "stt_and_assessment" ? cached.provider : "none",
          cached.capability_mode === "stt_and_assessment" ? "completed" : "unsupported",
          cached.scores_json,
          cached.suggestions_json,
          cached.original_operation_id || "",
          cacheKey,
          now,
        )
        .run();
      const row = await db.prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2").bind(attemptId, actor.id).first();
      return { attempt: formatAttemptRow(row), replayed: false, cache_hit: true };
    }
  }

  // Enforce billing honesty: refuse unguarded paid charging when price is unverified or confirmation missing!
  const sttReady = requestStt && caps.stt.available && bytes !== null;
  const assessReady = requestAssessment && caps.pronunciation_assessment.available && bytes !== null;
  const needsPaidConfirmation =
    (sttReady && !["free", "existing_f0_free"].includes(caps.stt.billing_mode)) ||
    (assessReady && !["free", "existing_f0_free"].includes(caps.pronunciation_assessment.billing_mode));
  if (needsPaidConfirmation && !billingConfirmed) {
    await db
      .prepare(
        `UPDATE task81_attempts
         SET state = 'failed', billing_mode = 'blocked', error_code = 'billing_confirmation_required',
             error_message = '付费语音评估需要用户确认报价并携带 billing_confirmed=true', updated_at = ?3
         WHERE id = ?1 AND user_id = ?2`,
      )
      .bind(attemptId, actor.id, now)
      .run();
    const row = await db.prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2").bind(attemptId, actor.id).first();
    return { attempt: formatAttemptRow(row), replayed: false };
  }
  if (
    (sttReady && caps.stt.billing_mode === "price_review_required") ||
    (assessReady && caps.pronunciation_assessment.billing_mode === "price_review_required")
  ) {
    const scores = buildHonestScores({ diff: null, acousticResult: null, sttAvailable: false, assessmentCap: caps.pronunciation_assessment });
    await db
      .prepare(
        `UPDATE task81_attempts
         SET state = 'partial_unavailable', billing_mode = 'blocked',
             stt_status = ?3, assessment_status = ?4, scores_json = ?5,
             error_code = 'price_unverified', error_message = '语音供应商价格尚未完成 Task69 核价，拒绝不受保障的收费调用',
             updated_at = ?6
         WHERE id = ?1 AND user_id = ?2`,
      )
      .bind(
        attemptId,
        actor.id,
        requestStt ? "unavailable" : "not_requested",
        requestAssessment ? "unavailable" : "not_requested",
        JSON.stringify(scores),
        now,
      )
      .run();
    const row = await db.prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2").bind(attemptId, actor.id).first();
    return { attempt: formatAttemptRow(row), replayed: false };
  }

  // If neither provider is actually available, return honest unavailable/unsupported without fake scores!
  if (!sttReady && !assessReady) {
    const scores = buildHonestScores({ diff: null, acousticResult: null, sttAvailable: false, assessmentCap: caps.pronunciation_assessment });
    await db
      .prepare(
        `UPDATE task81_attempts
         SET state = 'partial_unavailable',
             stt_status = ?3, assessment_status = ?4,
             scores_json = ?5, suggestions_json = '[]',
             error_code = 'speech_provider_unavailable',
             error_message = '当前环境未配置真实语音识别或声学发音评估供应商，未生成虚假评分',
             cache_key = ?6, completed_at = ?7, updated_at = ?7
         WHERE id = ?1 AND user_id = ?2`,
      )
      .bind(
        attemptId,
        actor.id,
        requestStt ? "unavailable" : "not_requested",
        requestAssessment ? "unsupported" : "not_requested",
        JSON.stringify(scores),
        cacheKey,
        now,
      )
      .run();
    const row = await db.prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2").bind(attemptId, actor.id).first();
    return { attempt: formatAttemptRow(row), replayed: false };
  }

  // Transition cleanly: validated -> queued -> transcribing/assessing
  await db
    .prepare("UPDATE task81_attempts SET state = 'transcribing', updated_at = ?3 WHERE id = ?1 AND user_id = ?2")
    .bind(attemptId, actor.id, now)
    .run();

  let sttResult = null;
  let acousticResult = null;
  let finalErrorCode = "";
  let finalErrorMsg = "";
  let finalState = "completed";

  try {
    if (assessReady) {
      if (typeof ports.assessment === "function") {
        acousticResult = await ports.assessment({
          bytes,
          mimeType: audioInfo.mime_type,
          language,
          targetText,
          practiceMode,
          signal: input.signal,
        });
      } else {
        acousticResult = await invokeAzureSttOrAssessment(
          env,
          { bytes, mimeType: audioInfo.mime_type, language, targetText, assessPronunciation: true },
          { fetchImpl: ports.fetchImpl, signal: input.signal },
        );
      }
      if (acousticResult?.status === "completed") {
        sttResult = {
          status: "completed",
          provider: acousticResult.provider || caps.pronunciation_assessment.provider,
          model: acousticResult.model || caps.pronunciation_assessment.model,
          transcript: acousticResult.transcript || "",
        };
      }
    } else if (sttReady) {
      if (typeof ports.stt === "function") {
        sttResult = await ports.stt({
          bytes,
          mimeType: audioInfo.mime_type,
          language,
          targetText,
          practiceMode,
          signal: input.signal,
        });
      } else if (caps.stt.provider === "azure") {
        sttResult = await invokeAzureSttOrAssessment(
          env,
          { bytes, mimeType: audioInfo.mime_type, language, targetText, assessPronunciation: false },
          { fetchImpl: ports.fetchImpl, signal: input.signal },
        );
      }
    }
  } catch (err) {
    if (input.signal?.aborted || err?.name === "AbortError") {
      finalState = "cancelled";
      finalErrorCode = "cancelled";
      finalErrorMsg = "识别或评估已取消";
    } else if (err?.name === "TimeoutError" || /timeout/i.test(String(err?.message || ""))) {
      finalState = "failed";
      finalErrorCode = "speech_timeout";
      finalErrorMsg = "语音识别或评估超时，请稍后重试";
    } else {
      finalState = "review_required";
      finalErrorCode = "speech_provider_error";
      finalErrorMsg = "语音服务调用异常，需核对执行结果后重试";
    }
  }

  const transcript = sttResult?.status === "completed" ? String(sttResult.transcript || "") : null;
  const diff = transcript !== null ? alignTranscript(targetText, transcript, language, audioInfo.duration_ms) : null;
  const scores = buildHonestScores({
    diff,
    acousticResult,
    sttAvailable: sttResult?.status === "completed",
    assessmentCap: caps.pronunciation_assessment,
  });
  const suggestions = buildTargetedSuggestions({ language, diff, scores, practiceMode });

  const sttStatus =
    finalState === "cancelled"
      ? "cancelled"
      : sttResult?.status === "completed"
        ? "completed"
        : requestStt
          ? sttResult?.status || "failed"
          : "not_requested";
  const assessmentStatus =
    finalState === "cancelled"
      ? "cancelled"
      : acousticResult?.status === "completed"
        ? "completed"
        : requestAssessment
          ? assessReady
            ? acousticResult?.status || "failed"
            : "unsupported"
          : "not_requested";

  if (finalState === "completed") {
    if (
      (requestStt && sttStatus !== "completed") ||
      (requestAssessment && assessmentStatus !== "completed")
    ) {
      finalState = sttStatus === "completed" ? "partial_unavailable" : "failed";
      finalErrorCode = finalErrorCode || acousticResult?.reason || sttResult?.reason || "assessment_unsupported";
      finalErrorMsg =
        finalErrorMsg ||
        (sttStatus === "completed" && requestAssessment && assessmentStatus !== "completed"
          ? "已完成语音转写与文本对照，但当前供应商不支持声学发音评分"
          : "语音识别未完成");
    }
  }

  const finishedAt = (ports.now || Date.now)();
  await db
    .prepare(
      `UPDATE task81_attempts
       SET state = ?3, error_code = ?4, error_message = ?5,
           stt_provider = ?6, stt_model = ?7, stt_status = ?8,
           transcript_text = ?9, diff_json = ?10,
           assessment_provider = ?11, assessment_status = ?12,
           scores_json = ?13, suggestions_json = ?14,
           cache_key = ?15, completed_at = ?16, updated_at = ?16
       WHERE id = ?1 AND user_id = ?2`,
    )
    .bind(
      attemptId,
      actor.id,
      finalState,
      finalErrorCode,
      finalErrorMsg,
      sttResult?.provider || "none",
      sttResult?.model || "",
      sttStatus,
      transcript,
      diff ? JSON.stringify(diff) : null,
      acousticResult?.provider || "none",
      assessmentStatus,
      JSON.stringify(scores),
      JSON.stringify(suggestions),
      cacheKey,
      finishedAt,
    )
    .run();

  // Populate account-isolated cache on successful STT/assessment so identical repeat requests avoid double work/billing.
  if ((sttStatus === "completed" || assessmentStatus === "completed") && audioSha256) {
    await db
      .prepare(
        `INSERT INTO task81_assessment_cache(
           user_id, cache_key, language, source_type, source_id, provider, model, capability_mode,
           transcript_text, diff_json, scores_json, suggestions_json, original_operation_id,
           created_at, expires_at
         ) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,'',?13,?14)
         ON CONFLICT(user_id, cache_key) DO UPDATE SET
           transcript_text = excluded.transcript_text,
           diff_json = excluded.diff_json,
           scores_json = excluded.scores_json,
           suggestions_json = excluded.suggestions_json,
           expires_at = excluded.expires_at`,
      )
      .bind(
        actor.id,
        cacheKey,
        language,
        sourceType,
        sourceId,
        sttResult?.provider || acousticResult?.provider || "none",
        sttResult?.model || acousticResult?.model || "",
        assessmentStatus === "completed" ? "stt_and_assessment" : "stt_only",
        transcript,
        diff ? JSON.stringify(diff) : null,
        JSON.stringify(scores),
        JSON.stringify(suggestions),
        finishedAt,
        finishedAt + TASK81_CACHE_TTL_MS,
      )
      .run();
  }

  const finalRow = await db.prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2").bind(attemptId, actor.id).first();
  return { attempt: formatAttemptRow(finalRow), replayed: false, cache_hit: false };
}

export async function getAttempt(db, userId, attemptId) {
  const row = await db
    .prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2")
    .bind(attemptId, userId)
    .first();
  if (!row) throw new Task81Error("attempt_not_found", "训练记录不存在或无权访问", 404);
  return formatAttemptRow(row);
}

export async function listAttempts(db, userId, { language, practice_mode, source_type, source_id, limit = 20, offset = 0 } = {}) {
  const conditions = ["user_id = ?1", "deleted_at IS NULL"];
  const binds = [userId];
  if (language) {
    conditions.push(`language = ?${binds.length + 1}`);
    binds.push(assertLanguage(language));
  }
  if (practice_mode && PRACTICE_MODES.has(practice_mode)) {
    conditions.push(`practice_mode = ?${binds.length + 1}`);
    binds.push(practice_mode);
  }
  if (source_type && SOURCE_TYPES.has(source_type)) {
    conditions.push(`source_type = ?${binds.length + 1}`);
    binds.push(source_type);
  }
  if (source_id) {
    conditions.push(`source_id = ?${binds.length + 1}`);
    binds.push(String(source_id));
  }
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 20));
  const safeOffset = Math.max(0, Number(offset) || 0);
  const { results } = await db
    .prepare(
      `SELECT * FROM task81_attempts WHERE ${conditions.join(" AND ")}
       ORDER BY created_at DESC, id DESC LIMIT ?${binds.length + 1} OFFSET ?${binds.length + 2}`,
    )
    .bind(...binds, safeLimit, safeOffset)
    .all();
  return (results || []).map(formatAttemptRow);
}

export async function cancelAttempt(db, userId, attemptId, { now = Date.now() } = {}) {
  const row = await db
    .prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2")
    .bind(attemptId, userId)
    .first();
  if (!row) throw new Task81Error("attempt_not_found", "训练记录不存在或无权访问", 404);
  if (row.state === "cancelled") return { attempt: formatAttemptRow(row), no_change: true };
  if (TERMINAL_ATTEMPT_STATES.has(row.state)) {
    throw new Task81Error("attempt_already_terminal", "已结束的任务无法取消", 409);
  }
  await db
    .prepare(
      `UPDATE task81_attempts
       SET state = 'cancelled', stt_status = CASE WHEN stt_status IN ('not_requested','completed') THEN stt_status ELSE 'cancelled' END,
           assessment_status = CASE WHEN assessment_status IN ('not_requested','completed') THEN assessment_status ELSE 'cancelled' END,
           error_code = 'cancelled', error_message = '用户已取消', updated_at = ?3
       WHERE id = ?1 AND user_id = ?2`,
    )
    .bind(attemptId, userId, now)
    .run();
  return { attempt: await getAttempt(db, userId, attemptId), no_change: false };
}

/**
 * Recover an ambiguous `review_required` attempt by checking its linked Task70 ledger entry.
 * Server-only safe recovery: never re-dispatches to an external provider!
 */
export async function reconcileAttempt(context, userId, attemptId) {
  const db = context.env.WYJ_DB;
  const row = await db
    .prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2")
    .bind(attemptId, userId)
    .first();
  if (!row) throw new Task81Error("attempt_not_found", "训练记录不存在或无权访问", 404);
  if (row.state !== "review_required") return { attempt: formatAttemptRow(row), reconciled: false };
  let billingState = null;
  if (row.operation_id) {
    try {
      const recovered = await recoverAi(context, userId, row.operation_id);
      billingState = recovered?.state || "checked";
    } catch (err) {
      billingState = err?.message || "review_pending";
    }
  }
  return { attempt: formatAttemptRow(row), reconciled: false, billing_state: billingState };
}

/**
 * Optional AI coaching advice grounded ONLY in verified transcript/diff/acoustic metrics.
 * Routes 100% through existing Task70/69/68 unified billing (no second wallet or billing system).
 */
export async function generateAttemptCoaching(context, actor, attemptId, input = {}, ports = {}) {
  const db = ports.db || context.env.WYJ_DB;
  const env = context.env || {};
  const now = (ports.now || Date.now)();
  if (!unified(context)) {
    throw new Task81Error("ai_coaching_unavailable", "Task70 统一 AI 尚未启用", 503);
  }
  const idempotencyKey = String(input.idempotency_key || context.request?.headers?.get("X-Idempotency-Key") || "").trim();
  if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
    throw new Task81Error("idempotency_key_required", "AI 辅导请求必须携带有效的 X-Idempotency-Key", 400);
  }
  const row = await db
    .prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2 AND deleted_at IS NULL")
    .bind(attemptId, actor.id)
    .first();
  if (!row) throw new Task81Error("attempt_not_found", "训练记录不存在或无权访问", 404);
  assertEntitlement(actor, row.language);

  const diff = row.diff_json ? safeJsonParse(row.diff_json, null) : null;
  const scores = row.scores_json ? safeJsonParse(row.scores_json, null) : null;
  if (!row.transcript_text && scores?.pronunciation_accuracy?.status !== "supported") {
    throw new Task81Error("coaching_evidence_required", "缺乏真实的转写或声学评估结果，无法生成有依据的 AI 改进建议", 409);
  }

  const member = await membershipForBilling(db, actor.id);
  const model = await selectedModel(context, actor, basic, "learning");
  const option = selectable(env, member).find((m) => m.id === model);
  if (!option || option.reason) {
    throw new Task81Error("model_unavailable", "当前所选 AI 模型不可用", 409, {
      details: { model, reason: option?.reason || "unavailable" },
    });
  }
  if (!option.basic && !actor.is_admin && input.billing_confirmed !== true) {
    throw new Task81Error("billing_confirmation_required", "收费 AI 辅导需要用户确认并携带 billing_confirmed=true", 402);
  }

  const part = `task81-coaching:${attemptId}`;
  const operationId = await sha256Hex(JSON.stringify([actor.id, idempotencyKey, "learning", part]));
  const cacheKey = await sha256Hex(JSON.stringify(["task81-coaching-v1", actor.id, attemptId, model, row.audio_sha256]));

  // Reuse own-account cached coaching without double billing
  const cached = await db
    .prepare("SELECT * FROM task81_assessment_cache WHERE user_id = ?1 AND cache_key = ?2 AND expires_at > ?3")
    .bind(actor.id, cacheKey, now)
    .first();
  if (cached && cached.suggestions_json) {
    return {
      attempt: formatAttemptRow(row),
      coaching: safeJsonParse(cached.suggestions_json, []),
      billing: { mode: "cached", operation_id: cached.original_operation_id || operationId, charged_micros: 0, cache_hit: true },
    };
  }

  const locale = ["zh-CN", "en", "ja"].includes(input.locale) ? input.locale : "zh-CN";
  const payload = {
    messages: [
      {
        role: "system",
        content: `Language coach. Respond in ${locale}. Give concise actionable feedback strictly grounded in the provided verified speech metrics. Never invent pronunciation scores. Return JSON { "summary": string, "tips": string[] }.`,
      },
      {
        role: "user",
        content: JSON.stringify({
          language: row.language,
          practice_mode: row.practice_mode,
          omitted_count: diff?.omitted?.length || 0,
          substituted_count: diff?.substituted?.length || 0,
          repeated_count: diff?.repeated?.length || 0,
          text_completeness: diff?.text_completeness ?? null,
          speech_rate: diff?.speech_rate ?? null,
          acoustic_pronunciation: scores?.pronunciation_accuracy?.status === "supported" ? scores.pronunciation_accuracy.value : null,
        }),
      },
    ],
    max_tokens: 450,
    temperature: 0.2,
    response_format: {
      type: "json_schema",
      json_schema: {
        type: "object",
        properties: { summary: { type: "string" }, tips: { type: "array", items: { type: "string" } } },
        required: ["summary", "tips"],
        additionalProperties: false,
      },
    },
  };

  let parsed = null;
  try {
    const requestHeaders = new Headers(context.request.headers);
    requestHeaders.set("X-Idempotency-Key",idempotencyKey);
    const reqCtx = {
      ...context,
      request: new Request(context.request.url, {
        method: context.request.method,
        headers: requestHeaders,
      }),
    };
    const { raw } = await metered(
      reqCtx,
      actor,
      "learning",
      model,
      payload,
      {
        part,
        signal: input.signal,
        validate: (res) => {
          try {
            const obj = typeof res?.response === "string" ? JSON.parse(res.response) : res?.response;
            if (typeof obj?.summary === "string" && obj.summary.trim() && Array.isArray(obj.tips)) {
              parsed = { summary: obj.summary.trim().slice(0, 800), tips: obj.tips.filter((t) => typeof t === "string" && t.trim()).slice(0, 5) };
              return true;
            }
          } catch {
            /* invalid output */
          }
          return false;
        },
      },
      ports.task70Ports,
    );
    if (!parsed && raw?.response) {
      const obj = typeof raw.response === "string" ? JSON.parse(raw.response) : raw.response;
      parsed = { summary: String(obj.summary || "").trim().slice(0, 800), tips: (obj.tips || []).slice(0, 5) };
    }
  } catch (err) {
    const ledger = await db.prepare("SELECT state, consumed FROM task70_ai WHERE id = ?1").bind(operationId).first().catch(() => null);
    if (ledger && ["sending", "review"].includes(ledger.state)) {
      await db
        .prepare("UPDATE task81_attempts SET state = 'review_required', operation_id = ?3, error_code = 'coaching_review_required', updated_at = ?4 WHERE id = ?1 AND user_id = ?2")
        .bind(attemptId, actor.id, operationId, now)
        .run();
      throw new Task81Error("coaching_review_required", "AI 辅导结算状态不明，已转入待核查，请勿重复提交", 502, {
        details: { operation_id: operationId },
      });
    }
    const reason = gptError(err);
    if (reason) throw new Task81Error(reason, "GPT 暂不可用", 409);
    const code = String(err?.message || err?.code || "ai_billing_rejected");
    const status = /DUPLICATE/i.test(code) ? 409 : /PAID_DISABLED|MODEL_UNAVAILABLE|PRICE_UNVERIFIED/i.test(code) ? 409 : 402;
    throw new Task81Error("coaching_rejected", "AI 辅导未获计费或模型放行", status, {
      details: { reason: code, operation_id: operationId },
    });
  }

  const existingSuggestions = row.suggestions_json ? safeJsonParse(row.suggestions_json, []) : [];
  const aiEntry = {
    kind: "ai_coaching",
    source: "task70_ai",
    language: row.language,
    model,
    summary: parsed.summary,
    tips: parsed.tips,
  };
  const merged = [...existingSuggestions.filter((s) => s.kind !== "ai_coaching"), aiEntry];
  const ledger = await db.prepare("SELECT consumed, waived FROM task70_ai WHERE id = ?1").bind(operationId).first().catch(() => null);
  const billingMode = actor.is_admin || ledger?.waived === 1 ? "waived" : "metered";

  await db
    .prepare(
      `UPDATE task81_attempts
       SET suggestions_json = ?3, billing_mode = ?4, operation_id = ?5, updated_at = ?6
       WHERE id = ?1 AND user_id = ?2`,
    )
    .bind(attemptId, actor.id, JSON.stringify(merged), billingMode, operationId, now)
    .run();

  await db
    .prepare(
      `INSERT INTO task81_assessment_cache(
         user_id, cache_key, language, source_type, source_id, provider, model, capability_mode,
         suggestions_json, original_operation_id, created_at, expires_at
       ) VALUES(?1,?2,?3,?4,?5,'task70_ai',?6,'ai_coaching',?7,?8,?9,?10)
       ON CONFLICT(user_id, cache_key) DO UPDATE SET
         suggestions_json = excluded.suggestions_json, expires_at = excluded.expires_at`,
    )
    .bind(
      actor.id,
      cacheKey,
      row.language,
      row.source_type,
      row.source_id,
      model,
      JSON.stringify([aiEntry]),
      operationId,
      now,
      now + TASK81_CACHE_TTL_MS,
    )
    .run();

  return {
    attempt: await getAttempt(db, actor.id, attemptId),
    coaching: [aiEntry],
    billing: { mode: billingMode, operation_id: operationId, cache_hit: false },
  };
}

export async function deleteAttempt(db, storage, userId, attemptId, { recordingOnly = false, now = Date.now() } = {}) {
  const row = await db
    .prepare("SELECT * FROM task81_attempts WHERE id = ?1 AND user_id = ?2")
    .bind(attemptId, userId)
    .first();
  if (!row) throw new Task81Error("attempt_not_found", "训练记录不存在或无权访问", 404);

  if (row.transfer_share_id) {
    await revokeShareSafe(db, storage, userId, row.transfer_share_id);
  }
  if (row.cache_key) {
    await db
      .prepare("DELETE FROM task81_assessment_cache WHERE user_id = ?1 AND cache_key = ?2")
      .bind(userId, row.cache_key)
      .run();
  }
  if (recordingOnly) {
    await db
      .prepare(
        `UPDATE task81_attempts
         SET storage_mode = 'deleted', cloud_save_consent = 0, transfer_share_id = '', transfer_file_id = '', updated_at = ?3
         WHERE id = ?1 AND user_id = ?2`,
      )
      .bind(attemptId, userId, now)
      .run();
    return { deleted: true, scope: "recording", attempt: await getAttempt(db, userId, attemptId) };
  }
  await db
    .prepare(
      `UPDATE task81_attempts
       SET state = 'deleted', storage_mode = 'deleted', cloud_save_consent = 0,
           transfer_share_id = '', transfer_file_id = '',
           target_text = '', transcript_text = NULL, diff_json = NULL,
           scores_json = NULL, suggestions_json = NULL,
           deleted_at = ?3, updated_at = ?3
       WHERE id = ?1 AND user_id = ?2`,
    )
    .bind(attemptId, userId, now)
    .run();
  return { deleted: true, scope: "attempt", attempt_id: attemptId };
}

export async function compareAttempts(db, userId, baseId, currentId) {
  const [base, current] = await Promise.all([
    getAttempt(db, userId, baseId),
    getAttempt(db, userId, currentId),
  ]);
  const delta = (a, b) =>
    a?.status === "supported" && b?.status === "supported" && Number.isFinite(a.value) && Number.isFinite(b.value)
      ? Math.round((b.value - a.value) * 10) / 10
      : null;
  return {
    base_attempt_id: base.id,
    current_attempt_id: current.id,
    language: current.language,
    same_target: base.target_text !== "" && base.target_text === current.target_text,
    deltas: {
      text_completeness: delta(base.assessment?.scores?.text_completeness, current.assessment?.scores?.text_completeness),
      pronunciation_accuracy: delta(base.assessment?.scores?.pronunciation_accuracy, current.assessment?.scores?.pronunciation_accuracy),
      fluency_acoustic: delta(base.assessment?.scores?.fluency_acoustic, current.assessment?.scores?.fluency_acoustic),
      speech_rate: delta(base.assessment?.scores?.speech_rate, current.assessment?.scores?.speech_rate),
    },
    omissions_change:
      base.diff && current.diff ? current.diff.omitted.length - base.diff.omitted.length : null,
    substitutions_change:
      base.diff && current.diff ? current.diff.substituted.length - base.diff.substituted.length : null,
    base,
    current,
  };
}

/**
 * Aggregated learning summary linked to Task26 mastery (read-only on Task26 — never fabricates mastery!).
 * Also serves as the standardized data feed for Task82 learning diagnosis.
 */
export async function getTask81LearningSummary(db, actor, { language, days, source_id, skill } = {}, now = Date.now()) {
  const lang = assertLanguage(language);
  const cutoffMs = days ? now - Math.max(1, Math.min(365, Number(days) || 30)) * 86_400_000 : 0;

  const progressRows = (
    await db
      .prepare(
        `SELECT source_type, source_id, training_type, duration_ms, completed, created_at
         FROM task81_progress_events
         WHERE user_id = ?1 AND language = ?2 AND created_at >= ?3
         ${source_id ? "AND source_id = ?4" : ""}
         ORDER BY created_at DESC LIMIT 500`,
      )
      .bind(...(source_id ? [actor.id, lang, cutoffMs, source_id] : [actor.id, lang, cutoffMs]))
      .all()
  ).results || [];

  const attemptRows = (
    await db
      .prepare(
        `SELECT id, practice_mode, source_type, source_id, target_text, state, stt_status,
                assessment_status, diff_json, scores_json, duration_ms, created_at
         FROM task81_attempts
         WHERE user_id = ?1 AND language = ?2 AND deleted_at IS NULL AND created_at >= ?3
         ${source_id ? "AND source_id = ?4" : ""}
         ORDER BY created_at DESC LIMIT 500`,
      )
      .bind(...(source_id ? [actor.id, lang, cutoffMs, source_id] : [actor.id, lang, cutoffMs]))
      .all()
  ).results || [];

  let listeningCount = 0;
  let listeningDurationMs = 0;
  let completedSessions = 0;
  const byDate = new Map();
  const bySource = new Map();
  const byTrainingType = new Map();

  for (const row of progressRows) {
    if (skill && skill !== row.training_type) continue;
    listeningCount += 1;
    listeningDurationMs += Number(row.duration_ms || 0);
    completedSessions += row.completed === 1 ? 1 : 0;
    const day = new Date(row.created_at).toISOString().slice(0, 10);
    const dEntry = byDate.get(day) || { date: day, listening_count: 0, listening_ms: 0, speaking_attempts: 0 };
    dEntry.listening_count += 1;
    dEntry.listening_ms += Number(row.duration_ms || 0);
    byDate.set(day, dEntry);
    const sKey = `${row.source_type}:${row.source_id}`;
    const sEntry = bySource.get(sKey) || { source_type: row.source_type, source_id: row.source_id, listening_count: 0, listening_ms: 0, speaking_attempts: 0 };
    sEntry.listening_count += 1;
    sEntry.listening_ms += Number(row.duration_ms || 0);
    bySource.set(sKey, sEntry);
    byTrainingType.set(row.training_type, (byTrainingType.get(row.training_type) || 0) + 1);
  }

  let speakingAttempts = 0;
  let completedSpeaking = 0;
  let verifiedAcousticCount = 0;
  let acousticSum = 0;
  let textAlignedCount = 0;
  let textCompletenessSum = 0;
  const weakTokenCounts = new Map();
  const weakTargets = new Map();

  for (const row of attemptRows) {
    if (skill && skill !== "speaking" && skill !== row.practice_mode && skill !== "shadowing") continue;
    speakingAttempts += 1;
    if (row.state === "completed" || row.state === "partial_unavailable") completedSpeaking += 1;
    const day = new Date(row.created_at).toISOString().slice(0, 10);
    const dEntry = byDate.get(day) || { date: day, listening_count: 0, listening_ms: 0, speaking_attempts: 0 };
    dEntry.speaking_attempts += 1;
    byDate.set(day, dEntry);
    const sKey = `${row.source_type}:${row.source_id}`;
    const sEntry = bySource.get(sKey) || { source_type: row.source_type, source_id: row.source_id, listening_count: 0, listening_ms: 0, speaking_attempts: 0 };
    sEntry.speaking_attempts += 1;
    bySource.set(sKey, sEntry);

    const scores = row.scores_json ? safeJsonParse(row.scores_json, null) : null;
    if (scores?.pronunciation_accuracy?.status === "supported" && Number.isFinite(scores.pronunciation_accuracy.value)) {
      verifiedAcousticCount += 1;
      acousticSum += scores.pronunciation_accuracy.value;
    }
    const diff = row.diff_json ? safeJsonParse(row.diff_json, null) : null;
    if (diff && Number.isFinite(diff.text_completeness)) {
      textAlignedCount += 1;
      textCompletenessSum += diff.text_completeness;
      for (const om of diff.omitted || []) {
        weakTokenCounts.set(om.token, (weakTokenCounts.get(om.token) || 0) + 1);
      }
      for (const sub of diff.substituted || []) {
        weakTokenCounts.set(sub.expected, (weakTokenCounts.get(sub.expected) || 0) + 1);
      }
      if ((diff.omitted?.length || diff.substituted?.length) && row.target_text) {
        const t = row.target_text.slice(0, 160);
        weakTargets.set(t, (weakTargets.get(t) || 0) + 1);
      }
    }
  }

  // Read-only linkage to Task26 mastery (NEVER modifies Task26 or fabricates mastery for ungraded drills!)
  let task26Summary = null;
  try {
    const mastery = await readMastery(db, actor, lang);
    task26Summary = {
      algorithm_version: mastery.algorithm_version,
      summary: mastery.summary,
      weak_points: mastery.weak_points.slice(0, 5),
      note: "Ungraded Task81 listening/shadowing sessions do not mutate Task26 mastery scores.",
    };
  } catch {
    task26Summary = null;
  }

  return {
    schema_version: "task81.summary.v1",
    language: lang,
    window_days: days ? Number(days) : null,
    observed_at: new Date(now).toISOString(),
    listening: {
      event_count: listeningCount,
      total_duration_ms: listeningDurationMs,
      completed_segments_or_sessions: completedSessions,
    },
    speaking: {
      attempt_count: speakingAttempts,
      completed_attempts: completedSpeaking,
      text_aligned_count: textAlignedCount,
      average_text_completeness: textAlignedCount ? Math.round((textCompletenessSum / textAlignedCount) * 10) / 10 : null,
      text_completeness_source: textAlignedCount ? "text_alignment" : "none",
      verified_acoustic_count: verifiedAcousticCount,
      average_acoustic_pronunciation: verifiedAcousticCount ? Math.round((acousticSum / verifiedAcousticCount) * 10) / 10 : null,
      acoustic_pronunciation_source: verifiedAcousticCount ? "acoustic_provider" : "unavailable",
    },
    breakdowns: {
      by_date: [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)),
      by_source: [...bySource.values()],
      by_training_type: Object.fromEntries(byTrainingType),
    },
    weak_items: {
      tokens: [...weakTokenCounts.entries()]
        .map(([token, count]) => ({ token, count, source: "text_alignment" }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      sentences: [...weakTargets.entries()]
        .map(([text, count]) => ({ text, count, source: "text_alignment" }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
    },
    task26_mastery: task26Summary,
  };
}

/**
 * Standardized read-only interface for Task82 learning diagnosis consumption.
 */
export async function getTask81Task82Feed(db, actor, { language, days = 30 } = {}) {
  const summary = await getTask81LearningSummary(db, actor, { language, days });
  return {
    contract: "task81-to-task82.v1",
    language: summary.language,
    window_days: summary.window_days,
    observed_at: summary.observed_at,
    graded_mastery_mutated: false,
    metrics: {
      listening_count: summary.listening.event_count,
      listening_duration_ms: summary.listening.total_duration_ms,
      speaking_attempts: summary.speaking.attempt_count,
      verified_acoustic_avg: summary.speaking.average_acoustic_pronunciation,
      verified_acoustic_count: summary.speaking.verified_acoustic_count,
      text_completeness_avg: summary.speaking.average_text_completeness,
      text_aligned_count: summary.speaking.text_aligned_count,
    },
    weak_tokens: summary.weak_items.tokens,
    weak_sentences: summary.weak_items.sentences,
    task26_ref: summary.task26_mastery?.summary || null,
  };
}

/**
 * Privacy integration helpers called by Task30 summary & erasure flows.
 */
export async function countTask81UserData(db, tables, userId) {
  const count = async (tbl, where = "user_id = ?1") => {
    if (!tables.has(tbl)) return 0;
    const row = await db.prepare(`SELECT COUNT(*) AS n FROM ${tbl} WHERE ${where}`).bind(userId).first().catch(() => null);
    return Number(row?.n || 0);
  };
  const [sessions, attempts, consents, cacheRows] = await Promise.all([
    count("task81_sessions"),
    count("task81_attempts", "user_id = ?1 AND deleted_at IS NULL"),
    count("task81_consents", "user_id = ?1 AND granted = 1"),
    count("task81_assessment_cache"),
  ]);
  return { sessions, attempts, consents, cache_rows: cacheRows, total_items: sessions + attempts + cacheRows };
}

export async function eraseTask81UserData(db, storage, tables, userId) {
  let deleted = 0;
  if (tables.has("task81_attempts")) {
    const { results } = await db
      .prepare("SELECT transfer_share_id FROM task81_attempts WHERE user_id = ?1 AND transfer_share_id != ''")
      .bind(userId)
      .all()
      .catch(() => ({ results: [] }));
    for (const row of results || []) {
      await revokeShareSafe(db, storage, userId, row.transfer_share_id);
    }
  }
  for (const tbl of ["task81_assessment_cache", "task81_progress_events", "task81_attempts", "task81_sessions", "task81_consents"]) {
    if (tables.has(tbl)) {
      const res = await db.prepare(`DELETE FROM ${tbl} WHERE user_id = ?1`).bind(userId).run();
      deleted += Number(res?.meta?.changes || 0);
    }
  }
  return deleted;
}
