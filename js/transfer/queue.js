

const QUEUE_STORAGE_KEY = "wyjTransferQueue:v1";
const GUEST_ID_KEY = "wyjTransferGuest:v1";
const PART_SIZE_HINT = 16 * 1024 * 1024;
const DEFAULT_EXPIRY_MINUTES = 1440;
/**
 * Controlled multipart concurrency. The previous implementation hashed and
 * uploaded one part at a time (hash → PUT → wait → next), which capped a real
 * 800 MB upload far below the available bandwidth. Three parallel parts keeps
 * the pipe busy without unbounded sockets; failures still stop the batch.
 */
export const UPLOAD_CONCURRENCY = 4;
const MAX_CONCURRENT_FILES = 4;
const MAX_ACTIVE_PUTS = 6;

/** Part numbers that still need a PUT, in stable order. */
export function missingPartNumbers(partCount, uploadedParts) {
  const done = new Set((Array.isArray(uploadedParts) ? uploadedParts : []).map(Number));
  const missing = [];
  for (let partNumber = 1; partNumber <= Number(partCount || 0); partNumber += 1) {
    if (!done.has(partNumber)) missing.push(partNumber);
  }
  return missing;
}

/** How many upload workers to start for one item (never zero for real work). */
export function uploadWorkerCount(partCount, uploadedParts, concurrency = UPLOAD_CONCURRENCY) {
  const missing = missingPartNumbers(partCount, uploadedParts).length;
  if (missing <= 0) return 0;
  return Math.max(1, Math.min(Number(concurrency) || 1, missing));
}

/** Hashed parts buffered ahead of the network so a PUT never waits on SHA-256. */
export const HASH_LOOK_AHEAD = 2;

/**
 * Task 24 reopen #9 - hash/upload pipeline.
 *
 * The first multipart rewrite only removed the serial `hash → PUT → wait` loop.
 * Hashing still ran inside the upload slot, so every worker idled for the digest
 * before it could use the socket. This runs two stages with one bounded queue:
 * a look-ahead stage hashes the next parts while the upload stage keeps
 * `workerCount` PUTs in flight. Integrity is untouched: the digest handed to
 * `uploadPart(part, hash)` is still the SHA-256 of exactly those part bytes.
 *
 * `shouldStop()` returns a reason (`"paused"` / `"cancelled"`) when the user
 * interrupted the item; the first upload failure is rethrown with `partNumber`
 * attached so the UI can retry that part.
 */
export async function runPartPipeline({
  parts,
  workerCount,
  hashPart,
  uploadPart,
  onUploaded,
  shouldStop,
  lookAhead = HASH_LOOK_AHEAD,
}) {
  const total = Array.isArray(parts) ? parts.length : 0;
  const metrics = { parts: total, uploaded: 0, bytes: 0, hashMs: 0, uploadMs: 0, stoppedBy: "" };
  if (total === 0) return metrics;
  const limit = Math.max(1, Math.min(Number(workerCount) || 1, total));
  const buffered = Math.max(0, Number(lookAhead) || 0);
  const hashPromises = new Map();
  let nextIndex = 0;
  let failure = null;
  let stopReason = "";

  const reasonNow = () => {
    if (failure) return "failed";
    if (typeof shouldStop !== "function") return "";
    const reason = shouldStop();
    if (!reason) return "";
    if (typeof reason === "string") return reason;
    return reason.kind || reason.reason || "stopped";
  };

  const scheduleHashes = () => {
    while (!reasonNow() && nextIndex < total && hashPromises.size < limit + buffered) {
      const part = parts[nextIndex];
      nextIndex += 1;
      const startedAt = Date.now();
      const promise = Promise.resolve()
        .then(() => hashPart(part))
        .then((hash) => {
          metrics.hashMs += Date.now() - startedAt;
          return { part, hash };
        });
      hashPromises.set(part.partNumber, promise);
    }
  };

  const takeJob = () => {
    scheduleHashes();
    const next = hashPromises.entries().next();
    if (next.done) return null;
    const [partNumber, promise] = next.value;
    hashPromises.delete(partNumber);
    scheduleHashes();
    return promise;
  };

  const worker = async () => {
    while (true) {
      const reason = reasonNow();
      if (reason) {
        stopReason = stopReason || reason;
        return;
      }
      let job;
      try {
        job = await takeJob();
      } catch (error) {
        failure = failure || error;
        stopReason = stopReason || "failed";
        return;
      }
      if (!job) {
        const idleReason = reasonNow();
        if (idleReason) stopReason = stopReason || idleReason;
        return;
      }
      const { part, hash } = job;
      const startedAt = Date.now();
      try {
        const uploadedBytes = await uploadPart(part, hash);
        metrics.uploadMs += Date.now() - startedAt;
        metrics.uploaded += 1;
        metrics.bytes += Number(uploadedBytes) || Number(part.length) || 0;
        onUploaded?.(part, uploadedBytes);
      } catch (error) {
        const interrupted = reasonNow();
        if (interrupted) {
          stopReason = stopReason || interrupted;
        } else {
          if (error && typeof error === "object" && error.partNumber === undefined) {
            error.partNumber = part.partNumber;
          }
          failure = failure || error;
          stopReason = stopReason || "failed";
        }
        return;
      }
    }
  };

  await Promise.all(Array.from({ length: limit }, () => worker()));
  if (failure) throw failure;
  metrics.stoppedBy = stopReason;
  return metrics;
}

/**
 * Upload timing for one item: hash stage, upload stage, wall clock and effective
 * throughput. Recorded on the queue item so a real network run reports numbers
 * instead of a guess.
 */
export function uploadPerformanceSummary({ bytes, hashMs, uploadMs, totalMs }) {
  const safeBytes = Math.max(0, Number(bytes) || 0);
  const safeTotalMs = Math.max(0, Number(totalMs) || 0);
  const seconds = safeTotalMs / 1000;
  const hash = Math.max(0, Number(hashMs) || 0);
  const upload = Math.max(0, Number(uploadMs) || 0);
  return {
    bytes: safeBytes,
    hashMs: hash,
    uploadMs: upload,
    totalMs: safeTotalMs,
    bytesPerSecond: seconds > 0 ? safeBytes / seconds : 0,
    /** Median-worth share of the wall clock spent hashing (per-part, summed). */
    hashShare: hash + upload > 0 ? hash / (hash + upload) : 0,
  };
}

/**
 * Account-scoped queue identity (Task 24.3 multi-account isolation). The queue
 * used to live under one global key, so switching accounts could adopt or
 * overwrite another user's pending uploads. Each owner now has its own key; the
 * legacy payload is imported once when it really belongs to that owner.
 */
export function transferQueueStorageKey(owner) {
  const safe = String(owner || "guest").trim().replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 96) || "guest";
  return `wyjTransferQueue:v2:${safe}`;
}

export function transferCleanupStorageKey(owner) {
  return transferQueueStorageKey(owner).replace("wyjTransferQueue:", "wyjTransferCleanup:");
}

/**
 * A stored queue may only replace the in-memory queue when the owner really
 * changed. Re-reading storage for the *same* owner (the transfer page being
 * shown again, or an account refresh) used to replace every live item with its
 * serialized copy - which has no File object - so a running upload silently
 * turned into「已恢复，请重新选择同一文件继续」 and never finished.
 */
export function shouldAdoptStoredQueue(currentOwner, loadedOwner) {
  return String(currentOwner || "") !== String(loadedOwner || "");
}

/**
 * Resolve the next queue slice when ownership changes. If the new owner has no
 * valid saved queue (including a mismatched legacy payload), return an empty
 * queue so the previous account's in-memory items never leak into the new view.
 */
export function restoreQueueStateForOwner(owner, primarySaved, legacySaved = null) {
  const candidate = (!primarySaved?.account || !Array.isArray(primarySaved?.queue)) && legacySaved
    ? legacySaved
    : primarySaved;
  if (candidate?.account === owner && Array.isArray(candidate?.queue)) {
    return { adopted: true, queue: candidate.queue.map(restoreQueueEntry) };
  }
  return { adopted: false, queue: [] };
}

/**
 * Restore one persisted queue item.
 *
 * A page reload cannot carry the File object, so an unfinished upload needs the
 * file again - except when every part was already uploaded (`uploaded >= size`).
 * That upload only waits for the server-side completion and must not be shown
 * as「已恢复，请重新选择同一文件继续」: Production evidence (2026-09-12,
 * UbisoftConnectInstaller.exe 252.5 MB) showed 100% progress while
 * 「创建分享链接」 kept answering「还有文件没有上传完成。」
 *
 * A persisted `uploading` status must also come back as `pending`: `run()` never
 * resumes `uploading`, so re-selecting the file left the item stuck forever.
 */
export function restoreQueueEntry(item) {
  const size = Number(item?.size) || 0;
  const uploaded = Number(item?.uploaded) || 0;
  const wasDone = String(item?.status || "") === "done";
  const fullyUploaded = size > 0 && uploaded >= size;
  const done = wasDone || fullyUploaded;
  return {
    ...item,
    file: null,
    controller: null,
    speed: 0,
    eta: 0,
    needsFile: !done,
    paused: Boolean(item?.paused) && !fullyUploaded,
    status: done ? "done" : "pending",
  };
}

/** Session that the persisted queue belongs to (survives a page reload). */
export function sessionIdForQueue(items) {
  const list = Array.isArray(items) ? items : [];
  const restored = list.find((item) => String(item?.sessionId || "").trim());
  return restored ? String(restored.sessionId) : "";
}

/**
 * Task 24 RC - one server session is one upload batch.
 *
 * `POST /api/transfer/uploads` fixes `file_count` and `total_bytes` for the whole
 * session, and `allocate()` refuses another file once that many exist
 * (`transfer_file_count_exceeded`). A user may pick one file, let it upload and
 * then add a second file before publishing, so the client has to decide whether
 * the current session can still carry the whole queue.
 *
 * The protocol has no cross-session part reuse, so [reuse] = false means: open a
 * new session for the *complete* current queue and re-upload the files (the old
 * session is aborted, never left orphaned).
 */
export function sessionPlan(queue, session) {
  const items = (Array.isArray(queue) ? queue : []).filter((item) => item && item.status !== "cancelled");
  const fileCount = items.length;
  const totalBytes = items.reduce((sum, item) => sum + Math.max(0, Number(item.size) || 0), 0);
  const id = String(session?.id || "").trim();
  if (!fileCount) return { reuse: Boolean(id), fileCount: 0, totalBytes: 0, reason: "empty" };
  if (!id) return { reuse: false, fileCount, totalBytes, reason: "no-session" };
  const declaredCount = Number(session?.fileCount) || 0;
  const declaredBytes = Number(session?.totalBytes) || 0;
  if (!declaredCount) {
    // Restored after a reload: the session object lost its declaration, but every
    // queued item still points at that server session. Its own complete() call
    // validates the count, so the queue stays publishable.
    const sameSession = items.every((item) => String(item.sessionId || "") === id);
    return { reuse: sameSession, fileCount, totalBytes, reason: sameSession ? "restored-session" : "restored-session-mismatch" };
  }
  if (declaredCount !== fileCount) {
    return { reuse: false, fileCount, totalBytes, reason: "file-count-grew" };
  }
  if (declaredBytes !== totalBytes) {
    return { reuse: false, fileCount, totalBytes, reason: "size-changed" };
  }
  const sameSession = items.every((item) => String(item.sessionId || "") === id);
  return { reuse: sameSession, fileCount, totalBytes, reason: sameSession ? "exact-batch" : "batch-changed" };
}

const RECOVERABLE_UPLOAD_SESSION_CODES = new Set([
  "transfer_session_not_found",
  "transfer_session_not_active",
  "transfer_session_expired",
  "transfer_file_not_found",
  "transfer_upload_not_initialized",
]);

/** A persisted server session may safely be replaced, never silently reused. */
export function isRecoverableUploadSessionError(error) {
  return RECOVERABLE_UPLOAD_SESSION_CODES.has(String(error?.code || ""));
}

/**
 * Clears every queue item owned by one stale batch while retaining its File
 * handle. The next pass opens one correctly-sized server session for the whole
 * queue; it cannot mix old file ids or uploaded-part counters into the retry.
 */
export function resetQueueForStaleSession(items, sessionId) {
  const stale = String(sessionId || "").trim();
  if (!stale || !Array.isArray(items)) return 0;
  let reset = 0;
  for (const item of items) {
    if (String(item?.sessionId || "") !== stale) continue;
    item.sessionId = "";
    item.fileId = "";
    item.partSize = 0;
    item.partCount = 0;
    item.uploadedParts = [];
    item.uploaded = 0;
    item.speed = 0;
    item.eta = 0;
    item.status = item.status === "cancelled" ? "cancelled" : "pending";
    item.needsFile = !item.file;
    delete item.error;
    delete item.failedPart;
    delete item.performance;
    reset += 1;
  }
  return reset;
}

export {
  QUEUE_STORAGE_KEY, GUEST_ID_KEY, PART_SIZE_HINT, DEFAULT_EXPIRY_MINUTES,
  MAX_CONCURRENT_FILES, MAX_ACTIVE_PUTS,
};
