import { TTS_MAX_TEXT_CHARS } from "./tts-api.mjs";

export const TASK81_MAX_SCRIPT_CHARS = 12_000;
export const TASK81_MAX_RECORDING_BYTES = 8 * 1024 * 1024;
export const TASK81_MAX_DIRECT_SAVE_BYTES = 4 * 1024 * 1024;
export const TASK81_MAX_RECORDING_DURATION_MS = 60_000;
export const TASK81_MIN_AUDIO_BYTES = 16;

const ALLOWED_AUDIO_MIMES = new Map([
  ["wav", new Set(["audio/wav", "audio/x-wav", "audio/wave", "application/octet-stream"])],
  ["webm", new Set(["audio/webm", "video/webm", "application/octet-stream"])],
  ["ogg", new Set(["audio/ogg", "application/ogg", "audio/opus", "application/octet-stream"])],
  ["mp4", new Set(["audio/mp4", "audio/x-m4a", "audio/m4a", "video/mp4", "application/octet-stream"])],
  ["mp3", new Set(["audio/mpeg", "audio/mp3", "application/octet-stream"])],
]);

const CANONICAL_AUDIO_MIME = Object.freeze({
  wav: "audio/wav",
  webm: "audio/webm",
  ogg: "audio/ogg",
  mp4: "audio/mp4",
  mp3: "audio/mpeg",
});

const ascii = (bytes, start, end) => String.fromCharCode(...bytes.subarray(start, end));
const sig = (bytes, pattern, offset = 0) =>
  bytes.length >= offset + pattern.length && pattern.every((v, i) => bytes[offset + i] === v);

/**
 * Inspect raw audio bytes by magic header (never trusting MIME alone).
 * Parses exact WAV duration when RIFF/WAVE fmt + data chunks are present.
 */
export function inspectRecordingAudio(bytes, declaredMime = "", declaredDurationMs = null) {
  if (!(bytes instanceof Uint8Array)) {
    return { ok: false, code: "audio_invalid_payload", message: "音频数据无效" };
  }
  if (bytes.byteLength === 0) {
    return { ok: false, code: "audio_empty", message: "录音为空，请重新录制" };
  }
  if (bytes.byteLength > TASK81_MAX_RECORDING_BYTES) {
    return {
      ok: false,
      code: "audio_too_large",
      message: `录音文件超过上限（最大 ${Math.round(TASK81_MAX_RECORDING_BYTES / (1024 * 1024))} MB）`,
      max_bytes: TASK81_MAX_RECORDING_BYTES,
    };
  }
  if (bytes.byteLength < TASK81_MIN_AUDIO_BYTES) {
    return { ok: false, code: "audio_invalid_format", message: "录音文件过短或已损坏" };
  }

  let container = "";
  let wavDurationMs = null;
  if (bytes.byteLength >= 44 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WAVE") {
    container = "wav";
    wavDurationMs = parseWavDurationMs(bytes);
    if (wavDurationMs === null) {
      return { ok: false, code: "audio_invalid_format", message: "WAV 音频头无效或缺少有效数据块" };
    }
    if (wavDurationMs <= 0) {
      return { ok: false, code: "audio_empty", message: "WAV 录音不包含有效音频时长" };
    }
  } else if (sig(bytes, [0x1a, 0x45, 0xdf, 0xa3])) {
    container = "webm";
  } else if (ascii(bytes, 0, 4) === "OggS") {
    container = "ogg";
  } else if (bytes.byteLength >= 12 && ascii(bytes, 4, 8) === "ftyp") {
    container = "mp4";
  } else if (isMp3Header(bytes)) {
    container = "mp3";
  } else {
    return { ok: false, code: "audio_unsupported_format", message: "不支持的音频格式，仅支持 WAV、WebM、Ogg、MP4、MP3" };
  }

  const normalizedMime = String(declaredMime || "").toLowerCase().split(";", 1)[0].trim() || "application/octet-stream";
  if (!ALLOWED_AUDIO_MIMES.get(container)?.has(normalizedMime)) {
    return {
      ok: false,
      code: "audio_mime_mismatch",
      message: "音频文件头与声明的 Content-Type 不一致",
      detected_format: container,
    };
  }

  let durationMs = wavDurationMs;
  if (durationMs === null) {
    if (declaredDurationMs === null || declaredDurationMs === undefined || declaredDurationMs === "") {
      durationMs = 0;
    } else {
      const parsed = Number(declaredDurationMs);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return { ok: false, code: "audio_invalid_duration", message: "录音时长参数无效" };
      }
      durationMs = Math.round(parsed);
    }
  } else if (declaredDurationMs !== null && declaredDurationMs !== undefined && declaredDurationMs !== "") {
    const parsed = Number(declaredDurationMs);
    if (Number.isFinite(parsed) && parsed > TASK81_MAX_RECORDING_DURATION_MS) {
      return {
        ok: false,
        code: "audio_duration_exceeded",
        message: "录音时长超过 60 秒限制",
        max_duration_ms: TASK81_MAX_RECORDING_DURATION_MS,
      };
    }
  }

  if (durationMs > TASK81_MAX_RECORDING_DURATION_MS) {
    return {
      ok: false,
      code: "audio_duration_exceeded",
      message: "录音时长超过 60 秒限制",
      duration_ms: durationMs,
      max_duration_ms: TASK81_MAX_RECORDING_DURATION_MS,
    };
  }

  return {
    ok: true,
    container_format: container,
    mime_type: CANONICAL_AUDIO_MIME[container],
    byte_size: bytes.byteLength,
    duration_ms: durationMs,
    duration_verified: wavDurationMs !== null,
  };
}

function isMp3Header(bytes) {
  let offset = 0;
  if (bytes.byteLength >= 10 && ascii(bytes, 0, 3) === "ID3") {
    if (bytes.subarray(6, 10).some((b) => b & 0x80)) return false;
    offset = 10 + ((bytes[6] << 21) | (bytes[7] << 14) | (bytes[8] << 7) | bytes[9]);
    if (bytes[5] & 0x10) offset += 10;
  }
  return (
    offset + 4 <= bytes.byteLength &&
    bytes[offset] === 0xff &&
    (bytes[offset + 1] & 0xe0) === 0xe0 &&
    (bytes[offset + 1] & 0x18) !== 0x08 &&
    (bytes[offset + 1] & 0x06) !== 0 &&
    (bytes[offset + 2] & 0xf0) !== 0xf0 &&
    (bytes[offset + 2] & 0x0c) !== 0x0c
  );
}

/**
 * Walk RIFF/WAVE chunks cleanly to find fmt byteRate and data byteSize.
 */
export function parseWavDurationMs(bytes) {
  if (!bytes || bytes.byteLength < 44) return null;
  if (ascii(bytes, 0, 4) !== "RIFF" || ascii(bytes, 8, 12) !== "WAVE") return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let byteRate = 0;
  let dataSize = -1;
  let pos = 12;
  while (pos + 8 <= bytes.byteLength) {
    const chunkId = ascii(bytes, pos, pos + 4);
    const chunkSize = view.getUint32(pos + 4, true);
    const dataStart = pos + 8;
    if (dataStart > bytes.byteLength) break;
    if (chunkId === "fmt " && chunkSize >= 16 && dataStart + 16 <= bytes.byteLength) {
      byteRate = view.getUint32(dataStart + 8, true);
    } else if (chunkId === "data") {
      dataSize = Math.min(chunkSize, bytes.byteLength - dataStart);
      break;
    }
    pos = dataStart + chunkSize + (chunkSize & 1);
  }
  if (byteRate <= 0 || dataSize < 0) return null;
  return Math.round((dataSize * 1000) / byteRate);
}

export function normalizeScriptText(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ufffe\uffff]/g, " ")
    .toWellFormed()
    .replace(/\r\n?/g, "\n")
    .trim();
}

/**
 * Split passage into paragraphs and sentences with exact UTF-16 offsets and
 * TTS-safe chunk length (<= 240 code points, matching tts-api.mjs).
 */
export function segmentScriptText(rawText, language, { baseLocator = {}, audioOrigin = "none", audioPlayable = false } = {}) {
  const script = normalizeScriptText(rawText);
  if (!script) return { script: "", segments: [] };
  const locale = language === "japanese" ? "ja" : "en";
  const segments = [];
  let cursor = 0;
  const paragraphs = script.split(/\n{2,}/);
  for (let pIdx = 0; pIdx < paragraphs.length; pIdx += 1) {
    const para = paragraphs[pIdx];
    const paraStart = script.indexOf(para, cursor);
    if (paraStart < 0) continue;
    cursor = paraStart + para.length;
    if (!para.trim()) continue;

    let parts;
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
      parts = Array.from(new Intl.Segmenter(locale, { granularity: "sentence" }).segment(para), (s) => ({
        text: s.segment,
        offset: paraStart + s.index,
      }));
    } else {
      parts = [];
      const re = /[^。！？!?\n]+[。！？!?\n]*|[^\n]+/gu;
      let m;
      while ((m = re.exec(para)) !== null) {
        parts.push({ text: m[0], offset: paraStart + m.index });
      }
    }

    for (const part of parts) {
      const trimmed = part.text.trim();
      if (!trimmed) continue;
      const leadWs = part.text.length - part.text.trimStart().length;
      const baseOffset = part.offset + leadWs;
      const chars = Array.from(trimmed);
      let utf16Cursor = 0;
      for (let i = 0; i < chars.length; i += TTS_MAX_TEXT_CHARS) {
        const chunk = chars.slice(i, i + TTS_MAX_TEXT_CHARS).join("");
        const chunkTrim = chunk.trim();
        if (chunkTrim) {
          const innerLead = chunk.length - chunk.trimStart().length;
          const startOffset = baseOffset + utf16Cursor + innerLead;
          const endOffset = startOffset + chunkTrim.length;
          segments.push({
            index: segments.length,
            paragraph_index: pIdx,
            start_offset: startOffset,
            end_offset: endOffset,
            text: chunkTrim,
            code_points: Array.from(chunkTrim).length,
            source_locator: {
              ...baseLocator,
              paragraph_index: pIdx,
              start_offset: startOffset,
              end_offset: endOffset,
            },
            audio_origin: audioOrigin,
            audio_playable: Boolean(audioPlayable),
          });
        }
        utf16Cursor += chunk.length;
      }
    }
  }
  return { script, segments };
}

/**
 * Tokenize target/transcript text deterministically for alignment diffing.
 * NOTE: Japanese character/token alignment is strictly text alignment, NOT morphological phoneme scoring.
 */
export function tokenizeForAlignment(text, language) {
  const normalized = String(text ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u3000\s]+/g, " ")
    .trim();
  if (!normalized) return [];
  if (language === "japanese") {
    const cleaned = normalized.replace(/[。、！？!?,.;:「」『』（）()\[\]"'・ー\-—…]/g, "").replace(/\s+/g, "");
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
      return Array.from(new Intl.Segmenter("ja", { granularity: "word" }).segment(cleaned))
        .filter((s) => s.isWordLike || s.segment.trim().length > 0)
        .map((s) => s.segment);
    }
    return Array.from(cleaned);
  }
  return normalized
    .replace(/[^\p{L}\p{N}'\- ]+/gu, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^'+|'+$/g, ""))
    .filter(Boolean);
}

/**
 * Compute honest token-level alignment between target text and an STT transcript.
 * Explicitly labeled `text_alignment` — never masquerades as acoustic pronunciation scoring.
 */
export function alignTranscript(targetText, transcriptText, language, durationMs = 0) {
  const target = tokenizeForAlignment(targetText, language);
  const spoken = tokenizeForAlignment(transcriptText, language);

  if (!spoken.length && !target.length) {
    return {
      source: "text_alignment",
      target_tokens: 0,
      spoken_tokens: 0,
      matched: 0,
      omitted: [],
      substituted: [],
      inserted: [],
      repeated: [],
      operations: [],
      text_completeness: null,
      speech_rate: null,
    };
  }

  // Free speaking: no target text, only repetition & speech-rate stats from transcript.
  if (!target.length) {
    const repeated = detectRepetitions(spoken);
    return {
      source: "text_alignment",
      target_tokens: 0,
      spoken_tokens: spoken.length,
      matched: 0,
      omitted: [],
      substituted: [],
      inserted: [],
      repeated,
      operations: spoken.map((token) => ({ op: "spoken", target: null, spoken: token })),
      text_completeness: null,
      speech_rate: computeSpeechRate(spoken, transcriptText, language, durationMs),
    };
  }

  const m = target.length;
  const n = spoken.length;
  const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
  for (let i = 1; i <= m; i += 1) dp[i][0] = i;
  for (let j = 1; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      if (target[i - 1] === spoken[j - 1]) dp[i][j] = dp[i - 1][j - 1];
      else dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
    }
  }

  const ops = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && target[i - 1] === spoken[j - 1]) {
      ops.push({ op: "match", target: target[i - 1], spoken: spoken[j - 1], target_index: i - 1 });
      i -= 1;
      j -= 1;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      ops.push({ op: "substitute", target: target[i - 1], spoken: spoken[j - 1], target_index: i - 1 });
      i -= 1;
      j -= 1;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      ops.push({ op: "omit", target: target[i - 1], spoken: null, target_index: i - 1 });
      i -= 1;
    } else {
      ops.push({ op: "insert", target: null, spoken: spoken[j - 1], target_index: null });
      j -= 1;
    }
  }
  ops.reverse();

  const omitted = [];
  const substituted = [];
  const inserted = [];
  let matched = 0;
  for (const op of ops) {
    if (op.op === "match") matched += 1;
    else if (op.op === "omit") omitted.push({ token: op.target, index: op.target_index });
    else if (op.op === "substitute") substituted.push({ expected: op.target, actual: op.spoken, index: op.target_index });
    else if (op.op === "insert") inserted.push({ token: op.spoken });
  }
  const repeated = detectRepetitions(spoken);
  const textCompleteness = Math.round((matched / m) * 1000) / 10;

  return {
    source: "text_alignment",
    target_tokens: m,
    spoken_tokens: n,
    matched,
    omitted,
    substituted,
    inserted,
    repeated,
    operations: ops.slice(0, 200),
    text_completeness: textCompleteness,
    speech_rate: computeSpeechRate(spoken, transcriptText, language, durationMs),
  };
}

function detectRepetitions(tokens) {
  const repeated = [];
  for (let i = 1; i < tokens.length; i += 1) {
    if (tokens[i] === tokens[i - 1]) {
      if (repeated.length && repeated[repeated.length - 1].token === tokens[i]) {
        repeated[repeated.length - 1].count += 1;
      } else {
        repeated.push({ token: tokens[i], count: 2, index: i - 1 });
      }
    }
  }
  return repeated;
}

function computeSpeechRate(tokens, transcriptText, language, durationMs) {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return null;
  const minutes = durationMs / 60_000;
  if (language === "japanese") {
    const chars = Array.from(String(transcriptText || "").replace(/[\s。、！？!?,.;:「」『』（）()]/g, "")).length;
    if (chars === 0) return null;
    return { value: Math.round(chars / minutes), unit: "chars_per_min", source: "transcript_duration_estimate" };
  }
  if (!tokens.length) return null;
  return { value: Math.round(tokens.length / minutes), unit: "words_per_min", source: "transcript_duration_estimate" };
}

/**
 * Generate language-specific, strictly evidence-grounded coaching suggestions.
 * Never fabricates advice when there is no real diff or acoustic score.
 */
export function buildTargetedSuggestions({ language, diff, scores, practiceMode }) {
  const suggestions = [];
  if (!diff && !scores) return suggestions;

  if (diff) {
    if (diff.omitted?.length) {
      const sample = diff.omitted.slice(0, 5).map((x) => x.token).join(language === "japanese" ? "、" : ", ");
      suggestions.push({
        kind: "omission",
        source: "text_alignment",
        language,
        message:
          language === "japanese"
            ? `有 ${diff.omitted.length} 处可能漏读（${sample}），建议放慢语速逐拍跟读。`
            : `检测到 ${diff.omitted.length} 个可能漏读词（${sample}），建议关注弱读词和句尾辅音。`,
        tokens: diff.omitted.slice(0, 5).map((x) => x.token),
      });
    }
    if (diff.substituted?.length) {
      const pairs = diff.substituted
        .slice(0, 4)
        .map((x) => `${x.expected} → ${x.actual}`)
        .join(language === "japanese" ? "、" : ", ");
      suggestions.push({
        kind: "substitution",
        source: "text_alignment",
        language,
        message:
          language === "japanese"
            ? `识别结果存在差异（${pairs}），请检查长音、促音或清浊音是否清晰区分。`
            : `识别结果与原文存在替换（${pairs}），建议核对元音长度、重音及相近辅音。`,
        pairs: diff.substituted.slice(0, 4),
      });
    }
    if (diff.repeated?.length) {
      const sample = diff.repeated.slice(0, 4).map((x) => x.token).join(language === "japanese" ? "、" : ", ");
      suggestions.push({
        kind: "repetition",
        source: "text_alignment",
        language,
        message:
          language === "japanese"
            ? `检测到连续重复（${sample}），可先默读确认停顿位置再整句跟读。`
            : `检测到重复词（${sample}），建议先按意群停顿练习再连贯输出。`,
        tokens: diff.repeated.slice(0, 4).map((x) => x.token),
      });
    }
    if (diff.speech_rate?.value) {
      const v = diff.speech_rate.value;
      if (language === "japanese") {
        if (v < 140) {
          suggestions.push({
            kind: "speech_rate",
            source: "transcript_duration_estimate",
            language,
            message: `估算语速偏慢（约 ${v} 字/分钟），熟悉句型后可尝试保持更均匀的モーラ节奏。`,
          });
        } else if (v > 380) {
          suggestions.push({
            kind: "speech_rate",
            source: "transcript_duration_estimate",
            language,
            message: `估算语速偏快（约 ${v} 字/分钟），注意保留促音和长音时长。`,
          });
        }
      } else {
        if (v < 75) {
          suggestions.push({
            kind: "speech_rate",
            source: "transcript_duration_estimate",
            language,
            message: `估算语速偏慢（约 ${v} 词/分钟），可在意群内适度连读并减少不必要停顿。`,
          });
        } else if (v > 185) {
          suggestions.push({
            kind: "speech_rate",
            source: "transcript_duration_estimate",
            language,
            message: `估算语速偏快（约 ${v} 词/分钟），建议放慢至 120–150 词/分钟以确保辅音清晰。`,
          });
        }
      }
    }
    if (
      practiceMode !== "free_speaking" &&
      diff.target_tokens > 0 &&
      !diff.omitted?.length &&
      !diff.substituted?.length &&
      !diff.repeated?.length
    ) {
      suggestions.push({
        kind: "text_match_complete",
        source: "text_alignment",
        language,
        message:
          language === "japanese"
            ? "识别文本与目标原文一致（仅基于文字转写对照，不等同于专业声学发音评分）。"
            : "识别文本与目标原文一致（仅基于文字转写对照，不等同于专业声学发音评分）。",
      });
    }
  }

  if (scores?.pronunciation_accuracy?.status === "supported" && Number.isFinite(scores.pronunciation_accuracy.value)) {
    const acc = scores.pronunciation_accuracy.value;
    if (acc < 70) {
      suggestions.push({
        kind: "acoustic_accuracy",
        source: scores.pronunciation_accuracy.source,
        language,
        message:
          language === "japanese"
            ? `声学准确度为 ${acc}，建议结合原声慢速模式逐句比对音节与高低音调。`
            : `声学准确度为 ${acc}，建议对照原声慢速模式重点纠正弱项音素与重音。`,
      });
    }
  }

  return suggestions;
}
