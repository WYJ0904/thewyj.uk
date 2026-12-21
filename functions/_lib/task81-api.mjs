import { apiError, enforceD1RateLimit, featureFlags, jsonResponse } from "./cloudflare-foundation.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { enrichAccountWithTask13 } from "./task13-service.mjs";
import { readBoundedBytes, SecureFileError } from "./secure-file-policy.mjs";
import { TASK81_MAX_RECORDING_BYTES } from "./task81-audio.mjs";
import {
  Task81Error,
  cancelAttempt,
  compareAttempts,
  createSession,
  deleteAttempt,
  deleteSession,
  generateAttemptCoaching,
  getAttempt,
  getConsents,
  getSession,
  getTask81Capabilities,
  getTask81LearningSummary,
  getTask81Task82Feed,
  listAttempts,
  listSessions,
  quoteTask81Action,
  reconcileAttempt,
  submitSpeakingAttempt,
  updateConsent,
  updateSessionProgress,
} from "./task81-service.mjs";

const BASE = "/api/listening";
const MAX_JSON_BYTES = 64 * 1024;
const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

function ok(data, status = 200, requestId = "") {
  return jsonResponse({ ok: true, ...data }, status, requestId, PRIVATE_HEADERS);
}

function handleErr(err, requestId) {
  if (err instanceof Task81Error || err instanceof SecureFileError) {
    return apiError(err.code, err.message, err.status, requestId, {
      retryable: Boolean(err.retryable),
      details: err.details ?? null,
      headers: PRIVATE_HEADERS,
    });
  }
  return apiError("listening_internal_error", "听读与口语服务暂不可用", 500, requestId, {
    retryable: true,
    headers: PRIVATE_HEADERS,
  });
}

async function readJson(request) {
  const ct = String(request.headers.get("Content-Type") || "").split(";", 1)[0].trim().toLowerCase();
  if (ct !== "application/json") {
    throw new Task81Error("invalid_content_type", "请求必须为 application/json", 415);
  }
  const bytes = await readBoundedBytes(request, MAX_JSON_BYTES);
  try {
    const data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes) || "{}");
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("not object");
    return data;
  } catch {
    throw new Task81Error("invalid_json", "请求 JSON 格式无效", 400);
  }
}

function decodeBase64(b64) {
  if (typeof b64 !== "string" || !b64.trim()) return new Uint8Array(0);
  const cleaned = b64.replace(/^data:[^;]+;base64,/, "").replace(/\s+/g, "");
  try {
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    throw new Task81Error("audio_invalid_base64", "音频 Base64 编码无效", 400);
  }
}

export async function handleTask81Request(context, ports = {}) {
  const url = new URL(context.request.url);
  const path = url.pathname;
  if (path !== BASE && !path.startsWith(`${BASE}/`)) return null;

  const requestId = context.data?.requestId || "";
  const method = context.request.method.toUpperCase();
  const env = context.env || {};
  const flags = featureFlags(env);

  if (env.TASK81_SHADOWING !== "1") {
    return apiError("task81_disabled", "听读与口语训练后端尚未启用", 403, requestId, { headers: PRIVATE_HEADERS });
  }
  if (!flags.task12CloudAccounts) {
    return apiError("cloud_accounts_disabled", "云端账户服务未启用", 503, requestId, { headers: PRIVATE_HEADERS });
  }

  // CSRF Origin check for all mutating requests
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const origin = context.request.headers.get("Origin");
    if (origin && origin !== url.origin) {
      return apiError("origin_mismatch", "跨站请求已拒绝", 403, requestId, { headers: PRIVATE_HEADERS });
    }
  }

  const auth = await resolveTask12Account(context, { touch: false });
  if (!auth.authenticated) {
    return apiError("authentication_required", "请先登录后使用听读与口语训练", 401, requestId, { headers: PRIVATE_HEADERS });
  }

  const db = ports.db || env.WYJ_DB;
  const storage = ports.storage || env.WYJ_STORAGE;
  const isWrite = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  const rate = await enforceD1RateLimit(context, {
    enabled: flags.d1RateLimit,
    limit: isWrite ? 60 : 120,
    windowSeconds: 60,
    scope: `task81:${isWrite ? "write" : "read"}`,
    subject: auth.account.id,
  });
  if (!rate.allowed) {
    return apiError("rate_limited", "请求过于频繁，请稍后再试", 429, requestId, {
      retryable: true,
      headers: { ...PRIVATE_HEADERS, "Retry-After": "60" },
    });
  }

  const actor = await enrichAccountWithTask13(db, auth.account, { readOnly: true });
  const sub = path.slice(BASE.length);

  try {
    // 1. Capabilities & membership matrix
    if (sub === "/capabilities" && method === "GET") {
      const lang = url.searchParams.get("language") || "english";
      return ok(await getTask81Capabilities(context, actor, lang, ports), 200, requestId);
    }

    // 2. Pricing & billing quote
    if (sub === "/quote" && method === "POST") {
      const body = await readJson(context.request);
      return ok(await quoteTask81Action(context, actor, body, ports), 200, requestId);
    }

    // 3. Explicit user consents
    if (sub === "/consents" && method === "GET") {
      return ok({ consents: await getConsents(db, actor.id) }, 200, requestId);
    }
    if (sub === "/consents" && method === "POST") {
      const body = await readJson(context.request);
      return ok(await updateConsent(db, storage, actor.id, body.scope, body.granted, ports), 200, requestId);
    }

    // 4. Listening/shadowing sessions & cross-device progress
    if (sub === "/sessions" && method === "GET") {
      const sessions = await listSessions(db, actor.id, {
        language: url.searchParams.get("language") || undefined,
        status: url.searchParams.get("status") || undefined,
        limit: url.searchParams.get("limit"),
        offset: url.searchParams.get("offset"),
      });
      return ok({ sessions }, 200, requestId);
    }
    if (sub === "/sessions" && method === "POST") {
      const body = await readJson(context.request);
      const session = await createSession(db, env, actor, body, ports);
      return ok({ session }, 201, requestId);
    }
    const sessionProgressMatch = /^\/sessions\/([A-Za-z0-9_-]{8,96})\/progress$/.exec(sub);
    if (sessionProgressMatch && method === "POST") {
      const body = await readJson(context.request);
      const key = context.request.headers.get("X-Idempotency-Key") || body.idempotency_key || "";
      const res = await updateSessionProgress(db, actor.id, sessionProgressMatch[1], body, {
        idempotencyKey: key,
        now: (ports.now || Date.now)(),
      });
      return ok(res, 200, requestId);
    }
    const sessionMatch = /^\/sessions\/([A-Za-z0-9_-]{8,96})$/.exec(sub);
    if (sessionMatch) {
      if (method === "GET") {
        return ok({ session: await getSession(db, actor.id, sessionMatch[1]) }, 200, requestId);
      }
      if (method === "DELETE") {
        return ok(await deleteSession(db, storage, actor.id, sessionMatch[1]), 200, requestId);
      }
    }

    // 5. Speaking & shadowing recording attempts
    if (sub === "/attempts" && method === "GET") {
      const attempts = await listAttempts(db, actor.id, {
        language: url.searchParams.get("language") || undefined,
        practice_mode: url.searchParams.get("practice_mode") || undefined,
        source_type: url.searchParams.get("source_type") || undefined,
        source_id: url.searchParams.get("source_id") || undefined,
        limit: url.searchParams.get("limit"),
        offset: url.searchParams.get("offset"),
      });
      return ok({ attempts }, 200, requestId);
    }
    if (sub === "/attempts" && method === "POST") {
      const ct = String(context.request.headers.get("Content-Type") || "").split(";", 1)[0].trim().toLowerCase();
      const idempotencyKey = context.request.headers.get("X-Idempotency-Key") || "";
      let input;
      if (ct === "application/json") {
        const body = await readJson(context.request);
        const audioBytes = body.audio_base64 !== undefined ? decodeBase64(body.audio_base64) : null;
        input = {
          ...body,
          audio_bytes: audioBytes,
          idempotency_key: idempotencyKey || body.idempotency_key || "",
          signal: context.request.signal,
        };
      } else {
        // Binary audio body with metadata in query/headers
        const audioBytes = await readBoundedBytes(context.request, TASK81_MAX_RECORDING_BYTES);
        input = {
          language: url.searchParams.get("language") || context.request.headers.get("X-Task81-Language"),
          practice_mode: url.searchParams.get("practice_mode") || context.request.headers.get("X-Task81-Mode") || "sentence",
          source_type: url.searchParams.get("source_type") || "free_text",
          source_id: url.searchParams.get("source_id") || "",
          source_chunk_id: url.searchParams.get("source_chunk_id") || "",
          session_id: url.searchParams.get("session_id") || null,
          segment_index: url.searchParams.has("segment_index") ? Number(url.searchParams.get("segment_index")) : null,
          target_text: context.request.headers.get("X-Task81-Target-Text")
            ? decodeURIComponent(context.request.headers.get("X-Task81-Target-Text"))
            : url.searchParams.get("target_text") || "",
          mime_type: ct,
          duration_ms: url.searchParams.get("duration_ms"),
          cloud_save_consent: context.request.headers.get("X-Task81-Cloud-Save-Consent") === "true",
          storage_action: url.searchParams.get("storage_action") || "ephemeral",
          request_stt: url.searchParams.get("request_stt") === "true",
          request_assessment: url.searchParams.get("request_assessment") === "true",
          billing_confirmed: context.request.headers.get("X-Task81-Billing-Confirmed") === "true",
          idempotency_key: idempotencyKey,
          audio_bytes: audioBytes,
          signal: context.request.signal,
        };
      }
      const result = await submitSpeakingAttempt(context, actor, input, ports);
      return ok(result, result.replayed ? 200 : 201, requestId);
    }

    if (sub === "/attempts/compare" && method === "GET") {
      const baseId = url.searchParams.get("base") || "";
      const currentId = url.searchParams.get("current") || "";
      if (!baseId || !currentId) throw new Task81Error("compare_ids_required", "需要提供 base 与 current 两个记录 ID", 400);
      return ok(await compareAttempts(db, actor.id, baseId, currentId), 200, requestId);
    }

    const attemptCancelMatch = /^\/attempts\/([A-Za-z0-9_-]{8,96})\/cancel$/.exec(sub);
    if (attemptCancelMatch && method === "POST") {
      return ok(await cancelAttempt(db, actor.id, attemptCancelMatch[1], ports), 200, requestId);
    }

    const attemptReconcileMatch = /^\/attempts\/([A-Za-z0-9_-]{8,96})\/reconcile$/.exec(sub);
    if (attemptReconcileMatch && method === "POST") {
      return ok(await reconcileAttempt(context, actor.id, attemptReconcileMatch[1]), 200, requestId);
    }

    const attemptCoachingMatch = /^\/attempts\/([A-Za-z0-9_-]{8,96})\/coaching$/.exec(sub);
    if (attemptCoachingMatch && method === "POST") {
      const body = await readJson(context.request);
      return ok(
        await generateAttemptCoaching(
          context,
          actor,
          attemptCoachingMatch[1],
          {
            ...body,
            idempotency_key: context.request.headers.get("X-Idempotency-Key") || body.idempotency_key || "",
            signal: context.request.signal,
          },
          ports,
        ),
        200,
        requestId,
      );
    }

    const attemptRecMatch = /^\/attempts\/([A-Za-z0-9_-]{8,96})\/recording$/.exec(sub);
    if (attemptRecMatch && method === "DELETE") {
      return ok(await deleteAttempt(db, storage, actor.id, attemptRecMatch[1], { recordingOnly: true, now: (ports.now || Date.now)() }), 200, requestId);
    }

    const attemptMatch = /^\/attempts\/([A-Za-z0-9_-]{8,96})$/.exec(sub);
    if (attemptMatch) {
      if (method === "GET") {
        return ok({ attempt: await getAttempt(db, actor.id, attemptMatch[1]) }, 200, requestId);
      }
      if (method === "DELETE") {
        return ok(await deleteAttempt(db, storage, actor.id, attemptMatch[1], { recordingOnly: false, now: (ports.now || Date.now)() }), 200, requestId);
      }
    }

    // 6. Task26-linked summary & standardized Task82 diagnostic feed
    if (sub === "/summary" && method === "GET") {
      return ok(
        await getTask81LearningSummary(db, actor, {
          language: url.searchParams.get("language") || "english",
          days: url.searchParams.get("days"),
          source_id: url.searchParams.get("source_id") || undefined,
          skill: url.searchParams.get("skill") || undefined,
        }),
        200,
        requestId,
      );
    }
    if (sub === "/diagnosis-feed" && method === "GET") {
      return ok(
        await getTask81Task82Feed(db, actor, {
          language: url.searchParams.get("language") || "english",
          days: url.searchParams.get("days") || 30,
        }),
        200,
        requestId,
      );
    }

    return apiError("api_route_not_found", "听读与口语接口不存在", 404, requestId, { headers: PRIVATE_HEADERS });
  } catch (err) {
    return handleErr(err, requestId);
  }
}
