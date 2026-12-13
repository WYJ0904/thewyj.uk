import { sha256Hex } from "./cloudflare-foundation.mjs";
import { sessionStorageKey } from "./task12-crypto.mjs";
import { task20TokenFromRequest } from "./task20-model.mjs";
import { listSessions } from "./task27-security.mjs";
import { secureFilesV1 } from "./secure-file-service.mjs";
import { revokeShare } from "./task22-service.mjs";
import { recordMeteredUsage } from "./task32-service.mjs";
import { executeIdempotent } from "./task33-idempotency.mjs";
import { emitSystemNotification } from "./task34-notifications.mjs";
import { recordTelemetry } from "./task31-service.mjs";
import {
  ALLOWED_CLIPBOARD_IMAGE_MIMES,
  CLIPBOARD_FAVORITE_TTL_DAYS,
  CLIPBOARD_NORMAL_TTL_DAYS,
  CLIPBOARD_TOMBSTONE_TTL_DAYS,
  DAY_MS,
  MAX_CLIPBOARD_IMAGE_BYTES,
  MAX_CLIPBOARD_ITEMS_PER_USER,
  TASK36_SCHEMA_VERSION,
  Task36ClipboardError,
  buildClipboardPreview,
  classifyTextOrLink,
  cleanClientOpId,
  cleanClipboardId,
  cleanClipboardText,
  cleanDeviceLabel,
  cleanPlatform,
  clipboardContentSha256,
  detectSensitiveClipboardContent,
  expiresAfterDays,
  isoNow,
  randomClipboardId,
  serializeClipboardItem,
} from "./task36-clipboard-model.mjs";

const HKT_OFFSET_MS = 8 * 60 * 60 * 1000;

async function firstRow(db, sql, args = []) {
  return db.prepare(sql).bind(...args).first();
}

async function allRows(db, sql, args = []) {
  const result = await db.prepare(sql).bind(...args).all();
  return Array.isArray(result?.results) ? result.results : [];
}

async function runSql(db, sql, args = []) {
  return db.prepare(sql).bind(...args).run();
}

export async function hasTask36(db) {
  if (!db?.prepare) return false;
  try {
    const marker = await firstRow(
      db,
      "SELECT value FROM task12_metadata WHERE key = 'task36_schema_version'",
    );
    return String(marker?.value || "") === TASK36_SCHEMA_VERSION;
  } catch (_) {
    return false;
  }
}

export async function requireTask36Schema(db) {
  if (!(await hasTask36(db))) {
    throw new Task36ClipboardError(
      "云剪贴板数据结构尚未就绪，请先执行数据库迁移",
      503,
      "task36_schema_not_ready",
      true,
    );
  }
}

function summarizeUserAgent(ua) {
  const raw = String(ua || "");
  if (!raw) return "Web 浏览器";
  const androidApp = raw.match(/thewyj-android\/([A-Za-z0-9._+-]+)/i);
  if (androidApp) return `Aeris Android ${androidApp[1]}`;
  let browser = "浏览器";
  if (/Edg\//i.test(raw)) browser = "Edge";
  else if (/Chrome\//i.test(raw) && !/Chromium/i.test(raw)) browser = "Chrome";
  else if (/Firefox\//i.test(raw)) browser = "Firefox";
  else if (/Safari\//i.test(raw) && !/Chrome/i.test(raw)) browser = "Safari";
  let os = "";
  if (/Windows/i.test(raw)) os = "Windows";
  else if (/Android/i.test(raw)) os = "Android";
  else if (/iPhone|iPad|iOS/i.test(raw)) os = "iOS";
  else if (/Mac OS X|Macintosh/i.test(raw)) os = "macOS";
  else if (/Linux/i.test(raw)) os = "Linux";
  return os ? `${browser} · ${os}` : browser;
}

export async function resolveCurrentDeviceIdentity(context, account) {
  const db = context.env.WYJ_DB;
  const token = task20TokenFromRequest(context.request);
  const digest = token ? await sessionStorageKey(token) : "";
  const ua = context.request.headers.get("User-Agent") || "";
  const explicitPwa = context.request.headers.get("X-Aeris-Client") === "pwa";

  let deviceKey = "";
  let platform = explicitPwa ? "pwa" : "web";
  let defaultLabel = summarizeUserAgent(ua);

  if (digest) {
    const androidSession = await firstRow(
      db,
      `SELECT id, app_version FROM task20_device_sessions
       WHERE user_id = ?1 AND access_token_digest = ?2 AND revoked = 0 LIMIT 1`,
      [account.id, digest],
    );
    if (androidSession) {
      deviceKey = `android:${androidSession.id}`;
      platform = "android";
      defaultLabel = `Aeris Android ${androidSession.app_version || ""}`.trim();
    } else {
      const webSession = await firstRow(
        db,
        `SELECT public_id, client_kind FROM task12_sessions
         WHERE user_id = ?1 AND token_digest = ?2 AND revoked = 0 LIMIT 1`,
        [account.id, digest],
      );
      if (webSession?.public_id) {
        deviceKey = `web:${webSession.public_id}`;
        platform = explicitPwa || webSession.client_kind === "pwa" ? "pwa" : "web";
      }
    }
  }
  if (!deviceKey) {
    const fallbackDigest = digest ? digest.slice(0, 16) : (await sha256Hex(`dev:${account.id}:${ua}`)).slice(0, 16);
    deviceKey = `${platform}:${fallbackDigest}`;
  }

  const pref = await firstRow(
    db,
    "SELECT * FROM task36_device_preferences WHERE user_id = ?1 AND device_key = ?2",
    [account.id, deviceKey],
  );

  return {
    device_key: deviceKey,
    platform: cleanPlatform(pref?.platform || platform, platform),
    device_label: cleanDeviceLabel(pref?.device_label || defaultLabel, defaultLabel),
    sync_enabled: pref ? Number(pref.sync_enabled) === 1 : true,
    auto_write_clipboard: pref ? Number(pref.auto_write_clipboard) === 1 : false,
    last_sync_at: String(pref?.last_sync_at || ""),
  };
}

async function assertDeviceSyncEnabled(context, account) {
  const device = await resolveCurrentDeviceIdentity(context, account);
  if (!device.sync_enabled) {
    throw new Task36ClipboardError(
      "当前设备的云剪贴板同步权限已关闭，请在设备权限设置中重新启用",
      403,
      "clipboard_device_disabled",
    );
  }
  return device;
}

async function touchDeviceSync(db, userId, device) {
  const now = isoNow();
  await runSql(
    db,
    `INSERT INTO task36_device_preferences (
       user_id, device_key, device_label, platform, sync_enabled, auto_write_clipboard, last_sync_at, updated_at
     ) VALUES (?1, ?2, ?3, ?4, 1, 0, ?5, ?5)
     ON CONFLICT(user_id, device_key) DO UPDATE SET
       device_label = CASE WHEN task36_device_preferences.device_label = '' THEN excluded.device_label ELSE task36_device_preferences.device_label END,
       last_sync_at = excluded.last_sync_at,
       updated_at = excluded.updated_at`,
    [userId, device.device_key, device.device_label, device.platform, now],
  ).catch(() => {});
}

export async function listClipboardDevices(context, account) {
  await requireTask36Schema(context.env.WYJ_DB);
  const db = context.env.WYJ_DB;
  const current = await resolveCurrentDeviceIdentity(context, account);
  const sessions = await listSessions(context, account).catch(() => []);
  const prefsRows = await allRows(
    db,
    "SELECT * FROM task36_device_preferences WHERE user_id = ?1",
    [account.id],
  );
  const prefMap = new Map(prefsRows.map((row) => [String(row.device_key), row]));

  const devices = [];
  const seenKeys = new Set();
  for (const sess of sessions) {
    if (!sess.valid) continue;
    const deviceKey = `${sess.kind}:${sess.id}`;
    seenKeys.add(deviceKey);
    const pref = prefMap.get(deviceKey);
    devices.push({
      device_key: deviceKey,
      session_id: String(sess.id),
      session_kind: String(sess.kind),
      platform: cleanPlatform(pref?.platform || (sess.kind === "android" ? "android" : "web")),
      device_label: cleanDeviceLabel(pref?.device_label || sess.client || sess.kind),
      current: Boolean(sess.current) || deviceKey === current.device_key,
      sync_enabled: pref ? Number(pref.sync_enabled) === 1 : true,
      auto_write_clipboard: pref ? Number(pref.auto_write_clipboard) === 1 : false,
      created_at: String(sess.created_at || ""),
      last_seen_at: String(sess.last_seen_at || ""),
      last_sync_at: String(pref?.last_sync_at || ""),
    });
  }
  if (!seenKeys.has(current.device_key)) {
    devices.unshift({
      device_key: current.device_key,
      session_id: "",
      session_kind: current.platform === "android" ? "android" : "web",
      platform: current.platform,
      device_label: current.device_label,
      current: true,
      sync_enabled: current.sync_enabled,
      auto_write_clipboard: current.auto_write_clipboard,
      created_at: "",
      last_seen_at: isoNow(),
      last_sync_at: current.last_sync_at,
    });
  }
  return { current_device: current, devices };
}

export async function updateDeviceClipboardPreference(context, account, input) {
  await requireTask36Schema(context.env.WYJ_DB);
  const db = context.env.WYJ_DB;
  const deviceKey = String(input.device_key || "").trim().slice(0, 128);
  if (!/^(?:web|android|pwa):[A-Za-z0-9_.:-]{4,100}$/.test(deviceKey)) {
    throw new Task36ClipboardError("设备标识格式无效", 400, "clipboard_device_key_invalid");
  }
  const { devices } = await listClipboardDevices(context, account);
  const matched = devices.find((d) => d.device_key === deviceKey);
  if (!matched) {
    throw new Task36ClipboardError("设备不存在或会话已失效", 404, "clipboard_device_not_found");
  }
  const existing = await firstRow(
    db,
    "SELECT * FROM task36_device_preferences WHERE user_id = ?1 AND device_key = ?2",
    [account.id, deviceKey],
  );
  const syncEnabled = typeof input.sync_enabled === "boolean"
    ? (input.sync_enabled ? 1 : 0)
    : (existing ? Number(existing.sync_enabled) : 1);
  const autoWrite = typeof input.auto_write_clipboard === "boolean"
    ? (input.auto_write_clipboard ? 1 : 0)
    : (existing ? Number(existing.auto_write_clipboard) : 0);
  const label = input.device_label !== undefined
    ? cleanDeviceLabel(input.device_label, matched.device_label)
    : cleanDeviceLabel(existing?.device_label || matched.device_label);
  const now = isoNow();
  await runSql(
    db,
    `INSERT INTO task36_device_preferences (
       user_id, device_key, device_label, platform, sync_enabled, auto_write_clipboard, last_sync_at, updated_at
     ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
     ON CONFLICT(user_id, device_key) DO UPDATE SET
       device_label = excluded.device_label,
       sync_enabled = excluded.sync_enabled,
       auto_write_clipboard = excluded.auto_write_clipboard,
       updated_at = excluded.updated_at`,
    [account.id, deviceKey, label, matched.platform, syncEnabled, autoWrite, String(existing?.last_sync_at || ""), now],
  );
  return {
    device_key: deviceKey,
    device_label: label,
    platform: matched.platform,
    sync_enabled: syncEnabled === 1,
    auto_write_clipboard: autoWrite === 1,
    updated_at: now,
  };
}

async function receiptsForItems(db, userId, itemIds) {
  if (!itemIds.length) return new Map();
  const placeholders = itemIds.map((_, idx) => `?${idx + 2}`).join(", ");
  const rows = await allRows(
    db,
    `SELECT * FROM task36_clipboard_receipts WHERE user_id = ?1 AND item_id IN (${placeholders}) ORDER BY received_at ASC`,
    [userId, ...itemIds],
  );
  const map = new Map();
  for (const row of rows) {
    const id = String(row.item_id);
    if (!map.has(id)) map.set(id, []);
    map.get(id).push(row);
  }
  return map;
}

async function revokeLinkedAttachmentIfAny(db, storage, account, attachmentFileId) {
  const fileId = String(attachmentFileId || "").trim();
  if (!fileId) return;
  try {
    await secureFilesV1.revoke({ env: { WYJ_DB: db, WYJ_STORAGE: storage } }, account, {
      source: "transfer",
      file_id: fileId,
    });
  } catch (_) {
    // Share may already be deleted/expired; cleanup worker also sweeps orphans.
  }
}

async function recordTelemetrySafe(env, payload, requestId = "") {
  try {
    await recordTelemetry(env, {
      domain: payload.domain || "web_api",
      stage: payload.stage || "clipboard_sync",
      severity: payload.severity || "info",
      errorCode: payload.errorCode || "ok",
      platform: payload.platform || "edge",
      routeKey: payload.routeKey || "/api/clipboard",
      httpStatus: payload.httpStatus || 200,
      latencyMs: payload.latencyMs || 0,
      summary: payload.summary || "clipboard_sync",
      meta: payload.meta || {},
    }, { requestId });
  } catch (_) {}
}

export async function createClipboardItem(context, account, input, { idempotencyKey = "" } = {}) {
  const db = context.env.WYJ_DB;
  await requireTask36Schema(db);
  const device = await assertDeviceSyncEnabled(context, account);
  const rawType = String(input.item_type || "auto").trim().toLowerCase();
  const clientOpId = cleanClientOpId(input.client_op_id || idempotencyKey);
  const sourceLabel = input.source_device_label
    ? cleanDeviceLabel(input.source_device_label, device.device_label)
    : device.device_label;
  const sourceApp = String(input.source_app || "").replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 48);
  const sourcePlatform = cleanPlatform(input.source_platform || device.platform, device.platform);

  const performCreate = async () => {
    if (clientOpId) {
      const tomb = await firstRow(
        db,
        "SELECT item_id, reason FROM task36_tombstones WHERE user_id = ?1 AND client_op_id = ?2 LIMIT 1",
        [account.id, clientOpId],
      );
      if (tomb) {
        throw new Task36ClipboardError(
          "该记录已被撤回或删除，离线重传已安全拦截",
          409,
          "clipboard_already_deleted",
        );
      }
      const dup = await firstRow(
        db,
        "SELECT * FROM task36_clipboard_items WHERE user_id = ?1 AND client_op_id = ?2 LIMIT 1",
        [account.id, clientOpId],
      );
      if (dup) {
        const map = await receiptsForItems(db, account.id, [dup.id]);
        return { item: serializeClipboardItem(dup, map.get(dup.id) || [], { revealSensitive: false }), deduplicated: true };
      }
    }

    const now = new Date();
    const nowStr = isoNow(now);
    const favorite = Boolean(input.is_favorite);
    let expiresAt = expiresAfterDays(favorite ? CLIPBOARD_FAVORITE_TTL_DAYS : CLIPBOARD_NORMAL_TTL_DAYS, now);
    const id = randomClipboardId("clip");

    let itemType = "text";
    let contentText = "";
    let normalizedUrl = "";
    let linkHost = "";
    let charCount = 0;
    let byteSize = 0;
    let contentSha256 = "";
    let isSensitive = 0;
    let sensitiveReason = "";
    let attachmentFileId = "";
    let imageMime = "";
    let imageName = "";
    let imageWidth = 0;
    let imageHeight = 0;

    if (rawType === "image") {
      itemType = "image";
      attachmentFileId = cleanClipboardId(input.attachment_file_id, "图片附件标识");
      const share = await firstRow(
        db,
        `SELECT s.id AS share_id, s.state, s.expires_at, sf.file_name, sf.mime_type, sf.detected_mime, sf.size_bytes
         FROM task22_upload_files f
         JOIN task22_upload_sessions u ON u.id = f.session_id
         JOIN task22_shares s ON s.id = u.share_id
         JOIN task22_share_files sf ON sf.share_id = s.id AND sf.file_id = f.id
         WHERE f.id = ?1 AND s.owner_kind = 'user' AND s.owner_ref = ?2 AND s.access_scope = 'private'
         LIMIT 1`,
        [attachmentFileId, account.id],
      );
      if (!share || share.state !== "active" || share.expires_at <= nowStr) {
        throw new Task36ClipboardError("图片附件不存在或尚未完成上传", 404, "clipboard_image_not_ready");
      }
      if (share.expires_at < expiresAt) {
        expiresAt = String(share.expires_at);
      }
      const effectiveMime = String(share.detected_mime || share.mime_type || "").toLowerCase();
      if (!ALLOWED_CLIPBOARD_IMAGE_MIMES.has(effectiveMime)) {
        throw new Task36ClipboardError("仅支持 PNG / JPEG / WebP / GIF 图片", 400, "clipboard_image_mime_invalid");
      }
      byteSize = Number(share.size_bytes || 0);
      if (byteSize <= 0 || byteSize > MAX_CLIPBOARD_IMAGE_BYTES) {
        throw new Task36ClipboardError("剪贴板图片大小不能超过 10 MB", 413, "clipboard_image_too_large");
      }
      imageMime = effectiveMime;
      imageName = String(share.file_name || "image.png").slice(0, 120);
      imageWidth = Math.max(0, Math.min(20000, Number.parseInt(String(input.image_width || 0), 10) || 0));
      imageHeight = Math.max(0, Math.min(20000, Number.parseInt(String(input.image_height || 0), 10) || 0));
      contentText = String(input.caption || "").replace(/\0/g, "").trim().slice(0, 500);
      charCount = [...contentText].length;
      contentSha256 = await clipboardContentSha256(`img:${attachmentFileId}:${imageMime}:${byteSize}`);
    } else {
      const cleaned = cleanClipboardText(input.content_text);
      contentText = cleaned.text;
      byteSize = cleaned.byteLength;
      charCount = cleaned.charCount;
      const classified = classifyTextOrLink(contentText, rawType === "link" ? "link" : rawType === "text" ? "text" : "");
      itemType = classified.itemType;
      normalizedUrl = classified.normalizedUrl;
      linkHost = classified.linkHost;
      contentSha256 = await clipboardContentSha256(contentText);

      const detected = detectSensitiveClipboardContent(contentText, {
        systemSensitive: Boolean(input.system_sensitive || input.is_sensitive),
      });
      if (detected.sensitive) {
        if (input.confirm_sensitive !== true) {
          await recordTelemetrySafe(context.env, {
            stage: "clipboard_sensitive_blocked",
            severity: "warn",
            errorCode: "clipboard_sensitive_confirmation_required",
            platform: sourcePlatform === "android" ? "android" : "web",
            httpStatus: 409,
            summary: `clipboard:sensitive_blocked:${detected.reason}`,
          }, context.data?.requestId || "");
          throw new Task36ClipboardError(
            "检测到疑似密码、验证码、令牌或私密凭据，已阻止自动上传；如确需同步，请确认后再发送",
            409,
            "clipboard_sensitive_confirmation_required",
            false,
            { sensitive_reason: detected.reason },
          );
        }
        isSensitive = 1;
        sensitiveReason = detected.reason || String(input.sensitive_reason || "user_marked_sensitive").slice(0, 48);
      }
    }

    const preview = buildClipboardPreview(contentText, itemType, isSensitive === 1, imageName);
    await runSql(
      db,
      `INSERT INTO task36_clipboard_items (
         id, user_id, item_type, content_text, content_preview, normalized_url, link_host,
         char_count, byte_size, content_sha256, is_sensitive, sensitive_reason,
         is_favorite, favorite_updated_at, source_device_id, source_device_label, source_platform, source_app,
         attachment_file_id, image_mime, image_name, image_width, image_height,
         state, sync_revision, client_op_id, created_at, updated_at, expires_at
       ) VALUES (
         ?1, ?2, ?3, ?4, ?5, ?6, ?7,
         ?8, ?9, ?10, ?11, ?12,
         ?13, ?14, ?15, ?16, ?17, ?18,
         ?19, ?20, ?21, ?22, ?23,
         'active', 1, ?24, ?25, ?25, ?26
       )`,
      [
        id, account.id, itemType, contentText, preview, normalizedUrl, linkHost,
        charCount, byteSize, contentSha256, isSensitive, sensitiveReason,
        favorite ? 1 : 0, favorite ? nowStr : "", device.device_key, sourceLabel, sourcePlatform, sourceApp,
        attachmentFileId, imageMime, imageName, imageWidth, imageHeight,
        clientOpId, nowStr, expiresAt,
      ],
    );

    // Keep per-user active history bounded without removing favorites prematurely.
    await runSql(
      db,
      `UPDATE task36_clipboard_items
       SET state = 'expired', content_text = '', content_preview = '', normalized_url = '', link_host = '', updated_at = ?2
       WHERE id IN (
         SELECT id FROM task36_clipboard_items
         WHERE user_id = ?1 AND state = 'active' AND is_favorite = 0
         ORDER BY created_at DESC, id DESC
         LIMIT -1 OFFSET ?3
       )`,
      [account.id, nowStr, MAX_CLIPBOARD_ITEMS_PER_USER],
    ).catch(() => {});

    await touchDeviceSync(db, account.id, device);
    const created = await firstRow(db, "SELECT * FROM task36_clipboard_items WHERE id = ?1", [id]);
    await recordTelemetrySafe(context.env, {
      stage: "clipboard_upload",
      severity: "info",
      errorCode: "ok",
      platform: sourcePlatform === "android" ? "android" : "web",
      httpStatus: 201,
      summary: `clipboard:upload:${itemType}`,
      meta: { source_type: itemType, sampled: false },
    }, context.data?.requestId || "");
    return {
      item: serializeClipboardItem(created, [], { revealSensitive: false }),
      deduplicated: false,
    };
  };

  if (idempotencyKey) {
    let createdItem;
    const result = await executeIdempotent({
      db,
      scope: "task36_clipboard_create",
      ownerKey: account.id,
      idempotencyKey,
      payload: {
        item_type: rawType,
        content_text: String(input.content_text || ""),
        attachment_file_id: String(input.attachment_file_id || ""),
        client_op_id: clientOpId,
        confirm_sensitive: Boolean(input.confirm_sensitive),
      },
      createError: (msg, status, code, retryable) => new Task36ClipboardError(msg, status, code, retryable),
      statusCode: 201,
      run: async () => {
        const created = await performCreate();
        createdItem = created.item;
        return { item: { id: createdItem.id }, deduplicated: created.deduplicated };
      },
    });
    const itemId = result.body.item?.id;
    if (!itemId) {
      throw new Task36ClipboardError("剪贴板记录不存在、已撤回或已过期", 404, "clipboard_item_not_found");
    }
    const item = createdItem ?? (await getClipboardItemDetail(context, account, itemId)).item;
    return { item, deduplicated: Boolean(result.body.deduplicated), idempotent_replay: result.replayed };
  }
  return await performCreate();
}

function startOfHktTodayIso(nowMs = Date.now()) {
  const shifted = new Date(nowMs + HKT_OFFSET_MS);
  const startMs = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - HKT_OFFSET_MS;
  return isoNow(new Date(startMs));
}

// Metadata only. Viewing the dashboard is neither a delivery receipt nor a sync.
export async function clipboardOverview(context, account) {
  const db = context.env.WYJ_DB;
  await requireTask36Schema(db);
  const device = await assertDeviceSyncEnabled(context, account);
  const recent = await allRows(db, `SELECT i.item_type,i.source_platform,i.created_at,i.expires_at,
      (i.source_device_id != ?3 AND r.item_id IS NULL) AS pending_receive
    FROM task36_clipboard_items i
    LEFT JOIN task36_clipboard_receipts r ON r.item_id=i.id AND r.user_id=i.user_id AND r.device_id=?3
    WHERE i.user_id=?1 AND i.state='active' AND i.expires_at>?2 AND i.is_sensitive=0
    ORDER BY i.created_at DESC,i.id DESC LIMIT 3`, [account.id, isoNow(), device.device_key]);
  return {
    last_sync_at: device.last_sync_at,
    recent: recent.map(item => ({ ...item, pending_receive: Boolean(item.pending_receive) })),
  };
}

export async function listClipboardItems(context, account, query) {
  const db = context.env.WYJ_DB;
  await requireTask36Schema(db);
  const device = await assertDeviceSyncEnabled(context, account);
  const nowStr = isoNow();
  const type = String(query.get("type") || "all").trim().toLowerCase();
  if (!["all", "text", "link", "image"].includes(type)) {
    throw new Task36ClipboardError("内容筛选类型无效", 400, "clipboard_filter_invalid");
  }
  const favoriteOnly = query.get("favorite") === "1" || query.get("favorite") === "true";
  const deviceFilter = String(query.get("device") || "").trim().slice(0, 128);
  const range = String(query.get("range") || "all").trim().toLowerCase();
  if (!["all", "today", "7d", "30d"].includes(range)) {
    throw new Task36ClipboardError("时间范围无效", 400, "clipboard_range_invalid");
  }
  const q = String(query.get("q") || "").trim().slice(0, 120);
  const since = String(query.get("since") || "").trim().slice(0, 40);
  const limit = Math.max(1, Math.min(100, Number.parseInt(String(query.get("limit") || "30"), 10) || 30));
  const offset = Math.max(0, Math.min(5000, Number.parseInt(String(query.get("offset") || "0"), 10) || 0));

  const conditions = ["user_id = ?1", "state = 'active'", "expires_at > ?2"];
  const args = [account.id, nowStr];
  let idx = 3;

  if (type !== "all") {
    conditions.push(`item_type = ?${idx}`);
    args.push(type);
    idx += 1;
  }
  if (favoriteOnly) {
    conditions.push("is_favorite = 1");
  }
  if (deviceFilter) {
    conditions.push(`source_device_id = ?${idx}`);
    args.push(deviceFilter);
    idx += 1;
  }
  if (range === "today") {
    conditions.push(`created_at >= ?${idx}`);
    args.push(startOfHktTodayIso());
    idx += 1;
  } else if (range === "7d") {
    conditions.push(`created_at >= ?${idx}`);
    args.push(isoNow(new Date(Date.now() - 7 * DAY_MS)));
    idx += 1;
  } else if (range === "30d") {
    conditions.push(`created_at >= ?${idx}`);
    args.push(isoNow(new Date(Date.now() - 30 * DAY_MS)));
    idx += 1;
  }
  if (since) {
    conditions.push(`updated_at >= ?${idx}`);
    args.push(since);
    idx += 1;
  }
  if (q) {
    // Sensitive items are never matched or leaked by search queries.
    conditions.push("is_sensitive = 0");
    const like = `%${q.toLowerCase()}%`;
    conditions.push(`(LOWER(content_text) LIKE ?${idx} OR LOWER(link_host) LIKE ?${idx} OR LOWER(image_name) LIKE ?${idx} OR LOWER(source_device_label) LIKE ?${idx})`);
    args.push(like);
    idx += 1;
  }

  const rows = await allRows(
    db,
    `SELECT * FROM task36_clipboard_items
     WHERE ${conditions.join(" AND ")}
     ORDER BY is_favorite DESC, created_at DESC, id DESC
     LIMIT ?${idx} OFFSET ?${idx + 1}`,
    [...args, limit + 1, offset],
  );
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const receiptsMap = await receiptsForItems(db, account.id, pageRows.map((r) => String(r.id)));
  const items = pageRows.map((row) => serializeClipboardItem(row, receiptsMap.get(String(row.id)) || [], { revealSensitive: false }));

  const countsRow = await firstRow(
    db,
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN item_type = 'text' THEN 1 ELSE 0 END) AS text_count,
       SUM(CASE WHEN item_type = 'link' THEN 1 ELSE 0 END) AS link_count,
       SUM(CASE WHEN item_type = 'image' THEN 1 ELSE 0 END) AS image_count,
       SUM(CASE WHEN is_favorite = 1 THEN 1 ELSE 0 END) AS favorite_count
     FROM task36_clipboard_items
     WHERE user_id = ?1 AND state = 'active' AND expires_at > ?2`,
    [account.id, nowStr],
  );

  let tombstones = [];
  if (since) {
    tombstones = await allRows(
      db,
      `SELECT item_id, client_op_id, reason, deleted_at
       FROM task36_tombstones
       WHERE user_id = ?1 AND deleted_at >= ?2
       ORDER BY deleted_at DESC LIMIT 200`,
      [account.id, since],
    );
  }

  await touchDeviceSync(db, account.id, device);
  return {
    items,
    has_more: hasMore,
    next_offset: hasMore ? offset + pageRows.length : null,
    sync_cursor: nowStr,
    tombstones,
    current_device: device,
    counts: {
      all: Number(countsRow?.total || 0),
      text: Number(countsRow?.text_count || 0),
      link: Number(countsRow?.link_count || 0),
      image: Number(countsRow?.image_count || 0),
      favorite: Number(countsRow?.favorite_count || 0),
    },
  };
}

export async function getClipboardItemDetail(context, account, itemId, { reveal = false } = {}) {
  const db = context.env.WYJ_DB;
  await requireTask36Schema(db);
  await assertDeviceSyncEnabled(context, account);
  const id = cleanClipboardId(itemId);
  const row = await firstRow(
    db,
    "SELECT * FROM task36_clipboard_items WHERE id = ?1 AND user_id = ?2",
    [id, account.id],
  );
  if (!row || row.state !== "active" || row.expires_at <= isoNow()) {
    throw new Task36ClipboardError("剪贴板记录不存在、已撤回或已过期", 404, "clipboard_item_not_found");
  }
  const map = await receiptsForItems(db, account.id, [id]);
  return { item: serializeClipboardItem(row, map.get(id) || [], { revealSensitive: Boolean(reveal) }) };
}

export async function acknowledgeClipboardReceipts(context, account, input) {
  const db = context.env.WYJ_DB;
  await requireTask36Schema(db);
  const device = await assertDeviceSyncEnabled(context, account);
  const rawIds = Array.isArray(input.item_ids)
    ? input.item_ids
    : input.item_id ? [input.item_id] : [];
  if (!rawIds.length || rawIds.length > 50) {
    throw new Task36ClipboardError("请提供 1 到 50 条有效记录标识", 400, "clipboard_receipt_ids_invalid");
  }
  const event = String(input.event || "received").trim().toLowerCase();
  if (!["received", "copied"].includes(event)) {
    throw new Task36ClipboardError("回执事件类型无效", 400, "clipboard_receipt_event_invalid");
  }
  const ids = [...new Set(rawIds.map((v) => cleanClipboardId(v)))];
  const nowStr = isoNow();
  let updated = 0;
  let receipt;

  for (const id of ids) {
    const row = await firstRow(
      db,
      "SELECT id, source_device_id, state, expires_at FROM task36_clipboard_items WHERE id = ?1 AND user_id = ?2",
      [id, account.id],
    );
    if (!row || row.state !== "active" || row.expires_at <= nowStr) continue;
    // Only record cross-device delivery receipt if another authorized device received/copied it,
    // or copied_at if user explicitly copied it on a receiving device.
    if (event === "received" && row.source_device_id === device.device_key) continue;
    if (event === "copied") {
      const saved = await firstRow(
        db,
        `INSERT INTO task36_clipboard_receipts (item_id, user_id, device_id, device_label, platform, received_at, copied_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6)
         ON CONFLICT(item_id, device_id) DO UPDATE SET
           device_label = excluded.device_label,
           copied_at = excluded.copied_at
         RETURNING device_id, device_label, platform, received_at, copied_at`,
        [id, account.id, device.device_key, device.device_label, device.platform, nowStr],
      );
      await runSql(
        db,
        `UPDATE task36_clipboard_items
         SET updated_at = ?1, sync_revision = sync_revision + 1
         WHERE id = ?2 AND user_id = ?3`,
        [nowStr, id, account.id],
      );
      updated += 1;
      if (ids.length === 1) receipt = saved;
    } else {
      const ins = await runSql(
        db,
        `INSERT INTO task36_clipboard_receipts (item_id, user_id, device_id, device_label, platform, received_at, copied_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, '')
         ON CONFLICT(item_id, device_id) DO NOTHING`,
        [id, account.id, device.device_key, device.device_label, device.platform, nowStr],
      );
      if (Number(ins?.meta?.changes || 0) > 0) {
        await runSql(
          db,
          `UPDATE task36_clipboard_items
           SET updated_at = ?1, sync_revision = sync_revision + 1
           WHERE id = ?2 AND user_id = ?3`,
          [nowStr, id, account.id],
        );
      }
      updated += 1;
    }
  }
  return {
    ok: true,
    updated,
    device_key: device.device_key,
    ...(receipt ? { receipt } : {}),
  };
}

export async function toggleFavoriteClipboardItem(context, account, itemId, input) {
  const db = context.env.WYJ_DB;
  await requireTask36Schema(db);
  await assertDeviceSyncEnabled(context, account);
  const id = cleanClipboardId(itemId);
  const now = new Date();
  const nowStr = isoNow(now);
  const row = await firstRow(
    db,
    "SELECT * FROM task36_clipboard_items WHERE id = ?1 AND user_id = ?2",
    [id, account.id],
  );
  if (!row || row.state !== "active" || row.expires_at <= nowStr) {
    throw new Task36ClipboardError("剪贴板记录不存在或已失效", 404, "clipboard_item_not_found");
  }
  const nextFavorite = typeof input.favorite === "boolean" ? input.favorite : Number(row.is_favorite) !== 1;
  const clientFavTime = String(input.client_updated_at || "").trim();
  if (clientFavTime && row.favorite_updated_at && clientFavTime < row.favorite_updated_at) {
    const map = await receiptsForItems(db, account.id, [id]);
    return {
      item: serializeClipboardItem(row, map.get(id) || [], { revealSensitive: false }),
      conflict_resolved: "server_newer_preserved",
    };
  }
  const baseCreated = Date.parse(row.created_at) || now.getTime();
  let nextExpires = nextFavorite
    ? expiresAfterDays(CLIPBOARD_FAVORITE_TTL_DAYS, now)
    : (() => {
        const normalExp = expiresAfterDays(CLIPBOARD_NORMAL_TTL_DAYS, new Date(baseCreated));
        return normalExp > nowStr ? normalExp : expiresAfterDays(1, now);
      })();
  if (row.item_type === "image" && row.attachment_file_id) {
    const share = await firstRow(
      db,
      `SELECT s.expires_at FROM task22_upload_files f
       JOIN task22_upload_sessions u ON u.id = f.session_id
       JOIN task22_shares s ON s.id = u.share_id
       WHERE f.id = ?1 AND s.owner_kind = 'user' AND s.owner_ref = ?2 LIMIT 1`,
      [row.attachment_file_id, account.id],
    );
    if (share?.expires_at && share.expires_at < nextExpires) {
      nextExpires = String(share.expires_at);
    }
  }

  await runSql(
    db,
    `UPDATE task36_clipboard_items
     SET is_favorite = ?3, favorite_updated_at = ?4, updated_at = ?4, expires_at = ?5, sync_revision = sync_revision + 1
     WHERE id = ?1 AND user_id = ?2 AND state = 'active'`,
    [id, account.id, nextFavorite ? 1 : 0, nowStr, nextExpires],
  );
  const updated = await firstRow(db, "SELECT * FROM task36_clipboard_items WHERE id = ?1", [id]);
  const map = await receiptsForItems(db, account.id, [id]);
  return { item: serializeClipboardItem(updated, map.get(id) || [], { revealSensitive: false }) };
}

async function removeSingleClipboardItem(context, account, itemId, targetState) {
  const db = context.env.WYJ_DB;
  const storage = context.env.WYJ_STORAGE;
  await requireTask36Schema(db);
  await assertDeviceSyncEnabled(context, account);
  const id = cleanClipboardId(itemId);
  const now = new Date();
  const nowStr = isoNow(now);
  const row = await firstRow(
    db,
    "SELECT * FROM task36_clipboard_items WHERE id = ?1 AND user_id = ?2",
    [id, account.id],
  );
  if (!row) {
    throw new Task36ClipboardError("剪贴板记录不存在", 404, "clipboard_item_not_found");
  }
  if (row.state === targetState) {
    const map = await receiptsForItems(db, account.id, [id]);
    return { item: serializeClipboardItem(row, map.get(id) || []), already_removed: true };
  }
  const tombstoneExp = expiresAfterDays(CLIPBOARD_TOMBSTONE_TTL_DAYS, now);
  await db.batch([
    db.prepare(
      `UPDATE task36_clipboard_items
       SET state = ?3, content_text = '', content_preview = '', normalized_url = '', link_host = '',
           content_sha256 = '', is_favorite = 0, updated_at = ?4,
           recalled_at = CASE WHEN ?3 = 'recalled' THEN ?4 ELSE recalled_at END,
           deleted_at = CASE WHEN ?3 = 'deleted' THEN ?4 ELSE deleted_at END,
           sync_revision = sync_revision + 1
       WHERE id = ?1 AND user_id = ?2`,
    ).bind(id, account.id, targetState, nowStr),
    db.prepare(
      `INSERT INTO task36_tombstones (user_id, item_id, client_op_id, reason, deleted_at, expires_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(user_id, item_id) DO UPDATE SET
         reason = excluded.reason,
         deleted_at = excluded.deleted_at,
         expires_at = excluded.expires_at`,
    ).bind(account.id, id, String(row.client_op_id || ""), targetState, nowStr, tombstoneExp),
    db.prepare("DELETE FROM task36_clipboard_receipts WHERE item_id = ?1 AND user_id = ?2").bind(id, account.id),
  ]);
  await revokeLinkedAttachmentIfAny(db, storage, account, row.attachment_file_id);
  const updated = await firstRow(db, "SELECT * FROM task36_clipboard_items WHERE id = ?1", [id]);
  return { item: serializeClipboardItem(updated, []), already_removed: false };
}

export const recallClipboardItem = (context, account, itemId) => removeSingleClipboardItem(context, account, itemId, "recalled");
export const deleteClipboardItem = (context, account, itemId) => removeSingleClipboardItem(context, account, itemId, "deleted");

export async function clearClipboardHistory(context, account, input = {}) {
  const db = context.env.WYJ_DB;
  const storage = context.env.WYJ_STORAGE;
  await requireTask36Schema(db);
  await assertDeviceSyncEnabled(context, account);
  const includeFavorites = Boolean(input.include_favorites);
  const now = new Date();
  const nowStr = isoNow(now);
  const tombstoneExp = expiresAfterDays(CLIPBOARD_TOMBSTONE_TTL_DAYS, now);

  const targetRows = await allRows(
    db,
    `SELECT id, client_op_id, attachment_file_id FROM task36_clipboard_items
     WHERE user_id = ?1 AND state = 'active' ${includeFavorites ? "" : "AND is_favorite = 0"}`,
    [account.id],
  );
  if (!targetRows.length) return { cleared_count: 0 };

  const stmts = [];
  for (const row of targetRows) {
    stmts.push(
      db.prepare(
        `UPDATE task36_clipboard_items
         SET state = 'deleted', content_text = '', content_preview = '', normalized_url = '', link_host = '',
             content_sha256 = '', is_favorite = 0, deleted_at = ?3, updated_at = ?3, sync_revision = sync_revision + 1
         WHERE id = ?1 AND user_id = ?2`,
      ).bind(row.id, account.id, nowStr),
      db.prepare(
        `INSERT INTO task36_tombstones (user_id, item_id, client_op_id, reason, deleted_at, expires_at)
         VALUES (?1, ?2, ?3, 'cleared', ?4, ?5)
         ON CONFLICT(user_id, item_id) DO UPDATE SET
           reason = 'cleared', deleted_at = excluded.deleted_at, expires_at = excluded.expires_at`,
      ).bind(account.id, row.id, String(row.client_op_id || ""), nowStr, tombstoneExp),
      db.prepare("DELETE FROM task36_clipboard_receipts WHERE item_id = ?1 AND user_id = ?2").bind(row.id, account.id),
    );
  }
  await db.batch(stmts);
  for (const row of targetRows) {
    if (row.attachment_file_id) {
      await revokeLinkedAttachmentIfAny(db, storage, account, row.attachment_file_id);
    }
  }
  return { cleared_count: targetRows.length };
}

export async function initClipboardImageUpload(context, account, input) {
  const db = context.env.WYJ_DB;
  await requireTask36Schema(db);
  await assertDeviceSyncEnabled(context, account);
  const mime = String(input.mime_type || "").trim().toLowerCase().split(";", 1)[0];
  if (!ALLOWED_CLIPBOARD_IMAGE_MIMES.has(mime)) {
    throw new Task36ClipboardError("仅支持上传 PNG、JPEG、WebP 或 GIF 图片", 400, "clipboard_image_mime_invalid");
  }
  const sizeBytes = Number(input.size_bytes || 0);
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > MAX_CLIPBOARD_IMAGE_BYTES) {
    throw new Task36ClipboardError("剪贴板图片大小必须在 1 字节到 10 MB 之间", 413, "clipboard_image_too_large");
  }
  const upload = await secureFilesV1.initializeAttachment(context, account, {
    file_name: String(input.file_name || "clipboard-image.png").slice(0, 120),
    mime_type: mime,
    size_bytes: sizeBytes,
    minutes: CLIPBOARD_FAVORITE_TTL_DAYS * 24 * 60 > 10080 ? 10080 : 1440,
    max_downloads: 100,
    ...(input.idempotency_key ? { idempotency_key: String(input.idempotency_key) } : {}),
  });
  return { upload };
}

export async function completeClipboardImageUpload(context, account, fileId) {
  const db = context.env.WYJ_DB;
  await requireTask36Schema(db);
  await assertDeviceSyncEnabled(context, account);
  const cleanId = cleanClipboardId(fileId, "图片附件标识");
  const result = await secureFilesV1.complete(context, account, { session_id: cleanId, file_id: cleanId });
  await recordMeteredUsage(db, {
    serviceKey: "r2_ops",
    modelOrOp: "class_a_put",
    callCount: 1,
    bytesTotal: Number(result?.files?.[0]?.size_bytes || 0),
  }, { waitUntil: context.waitUntil?.bind(context) }).catch(() => {});
  return result;
}

export async function authorizeClipboardImageDownload(context, account, fileId) {
  const db = context.env.WYJ_DB;
  await requireTask36Schema(db);
  await assertDeviceSyncEnabled(context, account);
  const cleanId = cleanClipboardId(fileId, "图片附件标识");
  const download = await secureFilesV1.authorize(context, account, { source: "transfer", file_id: cleanId, password: "" });
  await recordMeteredUsage(db, {
    serviceKey: "r2_ops",
    modelOrOp: "class_b_get",
    callCount: 1,
    bytesTotal: 0,
  }, { waitUntil: context.waitUntil?.bind(context) }).catch(() => {});
  return { download };
}

export async function cleanupExpiredClipboardItems(db, storage, { limit = 50 } = {}) {
  if (!(await hasTask36(db))) return { ok: false, reason: "schema_not_ready", expired_cleaned: 0 };
  const now = new Date();
  const nowStr = isoNow(now);
  const tombstoneExp = expiresAfterDays(CLIPBOARD_TOMBSTONE_TTL_DAYS, now);

  const expiredRows = await allRows(
    db,
    `SELECT id, user_id, client_op_id, attachment_file_id
     FROM task36_clipboard_items
     WHERE state = 'active' AND expires_at <= ?1
     ORDER BY expires_at ASC LIMIT ?2`,
    [nowStr, Math.max(1, Math.min(200, Number(limit) || 50))],
  );

  let cleaned = 0;
  for (const row of expiredRows) {
    try {
      await db.batch([
        db.prepare(
          `UPDATE task36_clipboard_items
           SET state = 'expired', content_text = '', content_preview = '', normalized_url = '', link_host = '',
               content_sha256 = '', is_favorite = 0, updated_at = ?2, sync_revision = sync_revision + 1
           WHERE id = ?1`,
        ).bind(row.id, nowStr),
        db.prepare(
          `INSERT INTO task36_tombstones (user_id, item_id, client_op_id, reason, deleted_at, expires_at)
           VALUES (?1, ?2, ?3, 'expired', ?4, ?5)
           ON CONFLICT(user_id, item_id) DO UPDATE SET
             reason = 'expired', deleted_at = excluded.deleted_at, expires_at = excluded.expires_at`,
        ).bind(row.user_id, row.id, String(row.client_op_id || ""), nowStr, tombstoneExp),
        db.prepare("DELETE FROM task36_clipboard_receipts WHERE item_id = ?1").bind(row.id),
      ]);
      if (row.attachment_file_id && storage) {
        await revokeLinkedAttachmentIfAny(db, storage, { id: row.user_id }, row.attachment_file_id);
      }
      cleaned += 1;
    } catch (_) {
      await recordTelemetrySafe({ WYJ_DB: db }, {
        stage: "clipboard_cleanup",
        severity: "warn",
        errorCode: "clipboard_cleanup_failed",
        summary: "clipboard:cleanup_failed",
      });
    }
  }

  // Purge expired non-active rows older than 7 days and expired tombstones.
  const purgeCutoff = isoNow(new Date(now.getTime() - 7 * DAY_MS));
  await runSql(
    db,
    `DELETE FROM task36_clipboard_items
     WHERE rowid IN (
       SELECT rowid FROM task36_clipboard_items
       WHERE state IN ('recalled', 'deleted', 'expired') AND updated_at <= ?1
       LIMIT 100
     )`,
    [purgeCutoff],
  ).catch(() => {});
  await runSql(
    db,
    "DELETE FROM task36_tombstones WHERE expires_at <= ?1",
    [nowStr],
  ).catch(() => {});

  return { ok: true, expired_cleaned: cleaned };
}

export async function reportClipboardSyncIssueNotification(db, account, { label = "云剪贴板同步异常", errorCode = "sync_failed" } = {}) {
  try {
    await emitSystemNotification(db, {
      userId: account.id,
      category: "sync",
      priority: "normal",
      sourceEvent: "sync_outbox_failed",
      template: { id: "clipboard_sync", label: String(label || "云剪贴板同步异常").slice(0, 60), code: String(errorCode || "sync_failed").slice(0, 40) },
      title: "云剪贴板同步需要处理",
      body: `${String(label).slice(0, 60)}（${String(errorCode).slice(0, 40)}），请打开云剪贴板检查离线队列或设备权限。`,
      eventKey: `clipboard-sync-issue:${account.id}:${new Date().toISOString().slice(0, 13)}`,
      actionRoute: "/clipboard",
      actionLabel: "打开云剪贴板",
      ttlDays: 7,
    });
  } catch (_) {}
}
