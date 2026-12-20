import { noFollow } from "./no-follow.mjs";
import { azureSpeechConfig, TTS_DEFAULT_MODEL } from "./tts-api.mjs";
import { unified } from "./task70-ai.mjs";

const LOCALE_MAP = Object.freeze({
  english: "en-US",
  japanese: "ja-JP",
});

const STT_TIMEOUT_MS = 15_000;

function parseReview(raw) {
  if (!raw || typeof raw !== "string") return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Check real, honest provider availability without assuming unconfigured paid services.
 * Preserves existing Azure F0 free TTS phase; never upgrades to S1 or enables paid tiers silently.
 */
export function resolveSpeechCapabilities(env = {}, injected = {}) {
  const ttsMode = String(env.TTS_MODE || "azure").trim().toLowerCase();
  const hasAzureCreds = (() => {
    try {
      azureSpeechConfig(env);
      return true;
    } catch {
      return false;
    }
  })();
  const existingF0 =
    env.TASK70_SPEECH_PHASE === "existing-f0" &&
    ttsMode === "azure" &&
    String(env.AZURE_SPEECH_REGION || "").trim().toLowerCase() === "eastasia" &&
    !env.TASK70_AZURE_REVIEW;
  const azureTtsReview = parseReview(env.TASK70_AZURE_REVIEW);
  const ttsPriced =
    azureTtsReview?.model === TTS_DEFAULT_MODEL &&
    azureTtsReview.currency === "USD" &&
    Date.parse(azureTtsReview.validUntil || 0) > Date.now();
  const ttsAvailable = ttsMode === "azure" && hasAzureCreds && (!unified({ env }) || existingF0 || ttsPriced);

  // STT capability: strictly opt-in, never assumes paid Whisper or Azure S1 without config + review.
  const sttMode = String(env.TASK81_STT_PROVIDER || "none").trim().toLowerCase();
  const azureSttReview = parseReview(env.TASK81_AZURE_STT_REVIEW);
  const workersAiSttReview = parseReview(env.TASK81_WORKERS_AI_STT_REVIEW);
  let stt = {
    available: false,
    provider: "none",
    model: "",
    billing_mode: "unavailable",
    reason: "provider_not_configured",
    supports_acoustic_pronunciation: false,
  };
  if (typeof injected.stt === "function") {
    stt = {
      available: true,
      provider: injected.sttProvider || "injected_test",
      model: injected.sttModel || "test-stt",
      billing_mode: injected.sttBillingMode || "free",
      reason: null,
      supports_acoustic_pronunciation: false,
    };
  } else if (sttMode === "azure" && hasAzureCreds) {
    if (existingF0 || azureSttReview?.currency === "USD") {
      stt = {
        available: true,
        provider: "azure",
        model: "azure/speech-stt",
        billing_mode: existingF0 ? "existing_f0_free" : "price_review_required",
        reason: existingF0 ? null : "price_unverified",
        supports_acoustic_pronunciation: false,
      };
      if (!existingF0 && !(env.TASK70_PAID_ENABLED === "true" && azureSttReview?.rateId)) {
        stt.available = false;
        stt.reason = "price_unverified";
      }
    } else {
      stt.reason = "price_unverified";
      stt.provider = "azure";
    }
  } else if (sttMode === "workers_ai" && env.AI?.run) {
    const model = String(env.TASK81_WORKERS_AI_STT_MODEL || "@cf/openai/whisper").trim();
    if (workersAiSttReview?.model === model && workersAiSttReview?.currency === "USD" && env.TASK70_PAID_ENABLED === "true") {
      stt = {
        available: true,
        provider: "workers_ai",
        model,
        billing_mode: "price_review_required",
        reason: null,
        supports_acoustic_pronunciation: false,
      };
    } else {
      stt = {
        available: false,
        provider: "workers_ai",
        model,
        billing_mode: "unavailable",
        reason: "price_unverified",
        supports_acoustic_pronunciation: false,
      };
    }
  }

  // Acoustic pronunciation assessment: strictly separate from ordinary STT!
  const assessMode = String(env.TASK81_ASSESSMENT_PROVIDER || "none").trim().toLowerCase();
  const azureAssessReview = parseReview(env.TASK81_AZURE_ASSESSMENT_REVIEW);
  let assessment = {
    available: false,
    provider: "none",
    model: "",
    billing_mode: "unavailable",
    reason: "provider_not_configured",
    metrics: {
      pronunciation_accuracy: "unavailable",
      phoneme_accuracy: "unavailable",
      fluency_acoustic: "unavailable",
      completeness_acoustic: "unavailable",
      prosody: "unavailable",
    },
  };
  if (typeof injected.assessment === "function") {
    assessment = {
      available: true,
      provider: injected.assessmentProvider || "injected_test",
      model: injected.assessmentModel || "test-pronunciation",
      billing_mode: injected.assessmentBillingMode || "free",
      reason: null,
      metrics: {
        pronunciation_accuracy: "supported",
        phoneme_accuracy: "supported",
        fluency_acoustic: "supported",
        completeness_acoustic: "supported",
        prosody: "supported",
      },
    };
  } else if (assessMode === "azure" && hasAzureCreds) {
    if (existingF0) {
      assessment = {
        available: true,
        provider: "azure",
        model: "azure/speech-pronunciation-assessment",
        billing_mode: "existing_f0_free",
        reason: null,
        metrics: {
          pronunciation_accuracy: "supported",
          phoneme_accuracy: "supported",
          fluency_acoustic: "supported",
          completeness_acoustic: "supported",
          prosody: "unavailable",
        },
      };
    } else if (azureAssessReview?.currency === "USD" && env.TASK70_PAID_ENABLED === "true" && azureAssessReview?.rateId) {
      assessment = {
        available: true,
        provider: "azure",
        model: "azure/speech-pronunciation-assessment",
        billing_mode: "price_review_required",
        reason: null,
        metrics: {
          pronunciation_accuracy: "supported",
          phoneme_accuracy: "supported",
          fluency_acoustic: "supported",
          completeness_acoustic: "supported",
          prosody: "unavailable",
        },
      };
    } else {
      assessment.provider = "azure";
      assessment.reason = "price_unverified";
    }
  }

  return {
    tts: {
      available: ttsAvailable,
      provider: ttsAvailable ? "azure" : ttsMode === "cache-only" ? "cache-only" : "none",
      model: TTS_DEFAULT_MODEL,
      billing_mode: existingF0 ? "existing_f0_free" : ttsPriced ? "metered" : "unavailable",
      reason: ttsAvailable ? null : ttsMode === "cache-only" ? "cache_only" : !hasAzureCreds ? "provider_not_configured" : "price_unverified",
      existing_f0_phase: existingF0,
      languages: ["english", "japanese"],
    },
    stt,
    pronunciation_assessment: assessment,
    text_alignment: {
      available: true,
      provider: "aeris-local-alignment",
      note: "Deterministic token alignment on real transcripts only; NOT an acoustic pronunciation score.",
    },
    ai_coaching: {
      available: unified({ env }) && Boolean(env.AI?.run),
      provider: unified({ env }) ? "task70-unified" : "none",
      billing_mode: unified({ env }) ? "task70_metered" : "unavailable",
      reason: unified({ env }) ? null : "task70_ai_disabled",
    },
  };
}

/**
 * Construct an honest, typed scores object. Every metric explicitly carries status + source.
 * Ordinary STT never populates acoustic pronunciation metrics.
 */
export function buildHonestScores({ diff, acousticResult, sttAvailable, assessmentCap }) {
  const unavailable = (reason) => ({ status: "unavailable", value: null, source: "none", reason });
  const unsupported = (reason) => ({ status: "unsupported", value: null, source: "none", reason });

  const acousticSupported = acousticResult?.status === "completed" && acousticResult?.scores;
  const pronReason = !assessmentCap?.available
    ? sttAvailable
      ? "unsupported_by_stt_only"
      : assessmentCap?.reason || "provider_not_configured"
    : acousticResult?.reason || "not_requested";

  const numOrNull = (v) => (Number.isFinite(v) && v >= 0 && v <= 100 ? Math.round(v * 10) / 10 : null);

  return {
    pronunciation_accuracy:
      acousticSupported && numOrNull(acousticResult.scores.accuracy) !== null
        ? { status: "supported", value: numOrNull(acousticResult.scores.accuracy), source: "acoustic_provider", provider: acousticResult.provider }
        : assessmentCap?.available
          ? unavailable(pronReason)
          : unsupported(pronReason),
    fluency_acoustic:
      acousticSupported && numOrNull(acousticResult.scores.fluency) !== null
        ? { status: "supported", value: numOrNull(acousticResult.scores.fluency), source: "acoustic_provider", provider: acousticResult.provider }
        : assessmentCap?.available
          ? unavailable(pronReason)
          : unsupported(pronReason),
    completeness_acoustic:
      acousticSupported && numOrNull(acousticResult.scores.completeness) !== null
        ? { status: "supported", value: numOrNull(acousticResult.scores.completeness), source: "acoustic_provider", provider: acousticResult.provider }
        : assessmentCap?.available
          ? unavailable(pronReason)
          : unsupported(pronReason),
    prosody:
      acousticSupported && numOrNull(acousticResult.scores.prosody) !== null
        ? { status: "supported", value: numOrNull(acousticResult.scores.prosody), source: "acoustic_provider", provider: acousticResult.provider }
        : unavailable("provider_metric_unsupported"),
    text_completeness:
      diff && diff.text_completeness !== null && diff.text_completeness !== undefined
        ? { status: "supported", value: diff.text_completeness, source: "text_alignment", note: "Token match ratio only; not acoustic pronunciation accuracy." }
        : unavailable(diff ? "no_target_text" : "transcript_unavailable"),
    speech_rate: diff?.speech_rate
      ? { status: "supported", value: diff.speech_rate.value, unit: diff.speech_rate.unit, source: diff.speech_rate.source }
      : unavailable(diff ? "duration_or_transcript_missing" : "transcript_unavailable"),
  };
}

function azureSttEndpoint(env, language) {
  const region = String(env.AZURE_SPEECH_REGION || "").trim().toLowerCase();
  const key = String(env.AZURE_SPEECH_KEY || "").trim();
  if (!/^[a-z][a-z0-9]{1,39}$/.test(region) || !key || /[\r\n]/.test(key) || /^replace-/i.test(key)) {
    throw Object.assign(new Error("Azure Speech credentials not configured"), { code: "provider_not_configured" });
  }
  const locale = LOCALE_MAP[language] || "en-US";
  return {
    url: `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${encodeURIComponent(locale)}&format=detailed`,
    key,
  };
}

function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

/**
 * Call configured Azure Speech Short Audio REST API for STT or Pronunciation Assessment.
 * Never forwards subscription keys on redirects. Respects AbortSignal timeout.
 */
export async function invokeAzureSttOrAssessment(
  env,
  { bytes, mimeType, language, targetText = "", assessPronunciation = false },
  { fetchImpl = fetch, signal } = {},
) {
  if (mimeType !== "audio/wav" && mimeType !== "audio/ogg") {
    return { status: "unsupported", reason: "azure_rest_requires_wav_or_ogg" };
  }
  const { url, key } = azureSttEndpoint(env, language);
  const headers = {
    "Ocp-Apim-Subscription-Key": key,
    "Content-Type": mimeType === "audio/wav" ? "audio/wav; codecs=audio/pcm; samplerate=16000" : "audio/ogg; codecs=opus",
    Accept: "application/json",
  };
  if (assessPronunciation && targetText) {
    headers["Pronunciation-Assessment"] = toBase64(
      JSON.stringify({
        ReferenceText: targetText,
        GradingSystem: "HundredMark",
        Granularity: "Phoneme",
        Dimension: "Comprehensive",
        EnableMiscue: true,
      }),
    );
  }
  const timeoutSignal = AbortSignal.timeout(STT_TIMEOUT_MS);
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
  const response = await fetchImpl(url, {
    method: "POST",
    redirect: noFollow,
    cache: "no-store",
    headers,
    body: bytes,
    signal: combinedSignal,
  });
  if (!response.ok || response.redirected) {
    await response.body?.cancel?.().catch(() => undefined);
    if (response.status === 429) return { status: "failed", reason: "provider_rate_limited" };
    if (response.status === 401 || response.status === 403) return { status: "failed", reason: "provider_auth_failed" };
    return { status: "failed", reason: `provider_http_${response.status}` };
  }
  const data = await response.json().catch(() => null);
  if (!data || data.RecognitionStatus !== "Success") {
    return { status: "failed", reason: data?.RecognitionStatus || "provider_invalid_response" };
  }
  const best = data.NBest?.[0];
  const transcript = String(best?.Display || best?.Lexical || data.DisplayText || "").trim();
  const scores = assessPronunciation && best
    ? {
        accuracy: best.AccuracyScore,
        fluency: best.FluencyScore,
        completeness: best.CompletenessScore,
        prosody: best.ProsodyScore,
        overall: best.PronScore,
      }
    : null;
  return {
    status: "completed",
    provider: "azure",
    model: assessPronunciation ? "azure/speech-pronunciation-assessment" : "azure/speech-stt",
    transcript,
    scores,
  };
}
