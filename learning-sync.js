(function learningSyncModule(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.WYJLearningSync = api;
}(typeof globalThis !== "undefined" ? globalThis : this, function createLearningSyncApi(root) {
  "use strict";

  const SCHEMA_VERSION = 1;
  const BACKUP_TYPE = "wyj-learning-data-backup";
  const STORE_PREFIX = "wyjLearningSync:v1:";
  const CLIENT_ID_KEY = "wyjLearningSyncClient:v1";
  const STUDY_PLAN_ID = "v1|config|c3R1ZHktcGxhbm5lcg";
  const MAX_RECORDS = 8220;
  const MAX_CHANGE_COUNT = 200;
  const MAX_RECORD_BYTES = 384 * 1024;
  const MAX_REQUEST_BYTES = 440 * 1024;
  const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
  const MAX_QUARANTINED_RECORDS = 100;
  const DATA_TYPES = new Set([
    "wrong_book",
    "achievement",
    "test_history",
    "daily_goal",
    "language_settings",
    "learning_config",
  ]);
  const RECORD_KIND_RULES = Object.freeze({
    wrong: Object.freeze({ dataType: "wrong_book", components: 3 }),
    achievement: Object.freeze({ dataType: "achievement", components: 2 }),
    history: Object.freeze({ dataType: "test_history", components: 2 }),
    goal: Object.freeze({ dataType: "daily_goal", components: 2 }),
    settings: Object.freeze({ dataType: "language_settings", components: 1 }),
    config: Object.freeze({ dataType: "learning_config", components: 1 }),
  });
  const KIND_BY_DATA_TYPE = Object.freeze(Object.fromEntries(
    Object.entries(RECORD_KIND_RULES).map(([kind, rule]) => [rule.dataType, kind]),
  ));
  const syncCopy = {
    'synced': ["已同步","Synced","同期済み"],
    'pending': ["等待同步","Waiting to sync","同期待ち"],
    'syncing': ["正在同步","Syncing","同期中"],
    'failed': ["同步失败","Sync failed","同期失敗"],
    'merged': ["已合并","Merged","統合済み"],
    'kind': ["学习记录类型无效","Invalid learning record type.","学習記録の種類が無効です。"],
    'record': ["学习记录格式无效","Invalid learning record format.","学習記録の形式が無効です。"],
    'type': ["学习数据类型无效","Invalid learning data type.","学習データの種類が無効です。"],
    'id': ["学习记录标识无效","Invalid learning record ID.","学習記録の ID が無効です。"],
    'achievements': ["成就记录只能增加","Achievements can only be added.","実績は追加のみ可能です。"],
    'content': ["学习记录内容无效","Invalid learning record contents.","学習記録の内容が無効です。"],
    'size': ["单项学习数据过大","A learning record is too large.","学習記録のサイズが1件あたりの上限を超えています。"],
    'updated': ["学习记录更新时间无效","Invalid update time for this learning record.","学習記録の更新日時が無効です。"],
    'version': ["服务器同步版本无效","Invalid server sync version.","サーバーの同期バージョンが無効です。"],
    'backup': ["学习数据备份不能超过 5 MB","Learning backups can’t exceed 5 MB.","学習データのバックアップは 5 MB 以下にしてください。"],
    'json': ["学习数据备份不是有效 JSON","The learning backup isn’t valid JSON.","学習データのバックアップが正しい JSON 形式ではありません。"],
    'format': ["学习数据备份格式或版本不受支持","Unsupported learning backup format or version.","この形式またはバージョンの学習データには対応していません。"],
    'owner': ["该备份不属于当前登录账号","This backup doesn’t belong to the signed-in account.","このバックアップはログイン中のアカウントのものではありません。"],
    'count': ["学习数据备份记录数量无效","Invalid record count in the learning backup.","学習データのバックアップの件数が無効です。"],
    'duplicate': ["学习数据备份包含重复记录","The learning backup contains duplicate records.","学習データのバックアップに重複した記録があります。"],
    'offline': ["离线时已保存在本机，联网后自动同步","Saved on this device. Sync will resume automatically when you reconnect.","端末に保存しました。オンラインになると自動で同期します。"],
    'client': ["同步账号或客户端版本无效","Invalid account or sync client version.","同期アカウントまたはクライアントのバージョンが無効です。"],
    'migrated': ["已兼容 {count} 项旧记录","Older records converted: {count}","旧形式の記録を{count}件変換しました"],
    'isolated': ["{count} 项无法识别的旧记录已隔离","Unrecognized older records set aside: {count}","認識できない古い記録を{count}件隔離しました"],
    'storage': ["浏览器存储空间不足","Not enough browser storage.","ブラウザーの空き容量が不足しています。"],
    'limit': ["本地学习同步记录数量已达上限","The local limit for learning sync records has been reached.","端末に保存できる学習同期記録の件数が上限に達しました。"],
    'response': ["服务器同步响应版本无效","Invalid sync response version.","同期応答のバージョンが無効です。"],
    'plan': ["其他设备已更新学习计划，已加载最新计划，请确认后重新修改","Another device updated the study plan. Review the latest plan before editing again.","別の端末で学習プランが更新されました。最新の内容を確認してから再度編集してください。"],
    'settings': ["学习计划未通过校验，请检查设置后重新保存","The study plan didn’t pass validation. Check the settings and save again.","学習プランを検証できませんでした。設定を確認し、保存し直してください。"],
    'invalid': ["部分学习记录已删除或未通过校验，未重复计入","Deleted or invalid learning records weren’t counted again.","削除済みまたは無効な学習記録は重複して集計していません。"],
    'changes': ["已合并或兼容 {count} 项设备变更","Device changes merged or converted: {count}","端末の変更を{count}件統合または変換しました"],
    'remaining': ["{count} 项无法识别的旧记录已隔离，其余记录已同步","Unrecognized older records set aside: {count}. All others synced.","認識できない古い記録を{count}件隔離し、残りは同期しました。"],
    'network': ["网络暂时不可用","The network is temporarily unavailable.","一時的にネットワークを利用できません。"],
    'export': ["请先登录后再导出学习数据","Sign in to export learning data.","学習データを書き出すにはログインしてください。"],
    'import': ["请先登录后再导入学习数据","Sign in to import learning data.","学習データを取り込むにはログインしてください。"],
    'imported': ["已导入 {count} 项，等待同步","Records imported and waiting to sync: {count}","{count}件取り込みました。同期待ちです。"],
  };
  let translator;
  function syncText(id, params) {
    return translator ? translator(syncCopy, id, params) :
      syncCopy[id][0].replace(/\{(\w+)\}/g, (_, name) => String(params[name]));
  }
  const STATUS_LABELS = Object.freeze({
    get synced() { return syncText('synced'); },
    get pending() { return syncText('pending'); },
    get syncing() { return syncText('syncing'); },
    get failed() { return syncText('failed'); },
    get merged() { return syncText('merged'); },
  });

  function utf8Bytes(value) {
    const text = String(value || "");
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(text);
    if (typeof Buffer !== "undefined") return Uint8Array.from(Buffer.from(text, "utf8"));
    return Uint8Array.from(unescape(encodeURIComponent(text)), (character) => character.charCodeAt(0));
  }

  function encodeBase64Url(value) {
    const bytes = utf8Bytes(value);
    let encoded;
    if (typeof Buffer !== "undefined") encoded = Buffer.from(bytes).toString("base64");
    else {
      let binary = "";
      for (let index = 0; index < bytes.length; index += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
      }
      encoded = btoa(binary);
    }
    return encoded.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function decodeBase64Url(value) {
    const encoded = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
    const padded = encoded + "=".repeat((4 - (encoded.length % 4)) % 4);
    let bytes;
    if (typeof Buffer !== "undefined") bytes = Uint8Array.from(Buffer.from(padded, "base64"));
    else bytes = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
    if (typeof TextDecoder !== "undefined") return new TextDecoder().decode(bytes);
    if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("utf8");
    return decodeURIComponent(escape(String.fromCharCode(...bytes)));
  }

  function makeRecordId(kind, components) {
    const cleanKind = String(kind || "").trim();
    const rule = RECORD_KIND_RULES[cleanKind];
    const values = Array.isArray(components) ? components.map((item) => String(item ?? "")) : [];
    if (!rule || values.length > rule.components || values.some((item) => !validRecordComponent(item))) {
      throw new Error(syncText('kind'));
    }
    return ["v1", cleanKind, ...values.map((item) => encodeBase64Url(item))].join("|");
  }

  function validRecordComponent(value) {
    const text = String(value ?? "");
    return text.length >= 1 && text.length <= 300 && !/[\u0000-\u001f\u007f]/.test(text);
  }

  function parseRecordId(recordId, expectedDataType = "") {
    const parts = String(recordId || "").split("|");
    const rule = RECORD_KIND_RULES[parts[1]];
    if (
      parts[0] !== "v1"
      || !rule
      || (expectedDataType && rule.dataType !== expectedDataType)
      || parts.length !== rule.components + 2
      || parts.slice(2).some((part) => !/^[A-Za-z0-9_-]+$/.test(part))
    ) return null;
    try {
      const components = parts.slice(2).map(decodeBase64Url);
      if (
        components.some((item) => !validRecordComponent(item))
        || components.some((item, index) => encodeBase64Url(item) !== parts[index + 2])
      ) return null;
      return { kind: parts[1], components };
    } catch (_) {
      return null;
    }
  }

  function legacyRecordComponents(dataType, recordId) {
    const expectedKind = KIND_BY_DATA_TYPE[dataType];
    const rule = RECORD_KIND_RULES[expectedKind];
    if (!expectedKind || !rule) return null;
    for (const separator of ["|", ":"]) {
      const parts = String(recordId || "").split(separator);
      if (parts[0] !== expectedKind) continue;
      let components = parts.slice(1);
      if (separator === ":" && expectedKind === "wrong" && components.length === 1) {
        components = ["默认", "history", components[0]];
      }
      if (components.length === rule.components && components.every(validRecordComponent)) return components;
    }
    return null;
  }

  function derivedRecordComponents(dataType, raw, payload) {
    const profile = String(raw.profile || payload.profile || "默认").trim();
    const language = String(raw.language || payload.language || "").trim().toLowerCase();
    if (dataType === "wrong_book") {
      const word = String(raw.word || payload.word || payload.term || "").trim();
      const scope = String(raw.scope || payload.scope || "history").trim();
      return [profile, scope, word].every(validRecordComponent) && ["current", "history"].includes(scope)
        ? [profile, scope, word]
        : null;
    }
    if (dataType === "achievement") {
      const id = String(raw.achievement_id || payload.achievement_id || payload.id || raw.id || "").trim();
      return [profile, id].every(validRecordComponent) ? [profile, id] : null;
    }
    if (dataType === "test_history") {
      const id = String(raw.history_id || payload.id || raw.id || "").trim();
      return [profile, id].every(validRecordComponent) ? [profile, id] : null;
    }
    if (dataType === "daily_goal") {
      return validRecordComponent(profile) && ["english", "japanese"].includes(language)
        ? [profile, language]
        : null;
    }
    if (dataType === "language_settings") {
      return ["english", "japanese"].includes(language) ? [language] : null;
    }
    if (dataType === "learning_config" && validRecordComponent(payload.profile)) return ["active_profile"];
    return null;
  }

  function recordIdFromStorageKey(value) {
    const text = String(value || "");
    const separator = text.indexOf("\u001f");
    return separator >= 0 ? text.slice(separator + 1) : "";
  }

  function canonicalizeRecordId(dataType, raw, options = {}) {
    const payload = raw?.payload && typeof raw.payload === "object" && !Array.isArray(raw.payload)
      ? raw.payload
      : {};
    const candidate = String(
      raw?.record_id
      || raw?.recordId
      || raw?.id
      || recordIdFromStorageKey(options.storageKeyHint)
      || "",
    ).trim();
    if (candidate && parseRecordId(candidate, dataType)) return candidate;
    const legacyComponents = candidate ? legacyRecordComponents(dataType, candidate) : null;
    const components = legacyComponents || derivedRecordComponents(dataType, raw || {}, payload);
    const kind = KIND_BY_DATA_TYPE[dataType];
    return kind && components ? makeRecordId(kind, components) : "";
  }

  function recordKey(dataType, recordId) {
    return `${dataType}\u001f${recordId}`;
  }

  function stableValue(value) {
    if (Array.isArray(value)) return value.map(stableValue);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableValue(value[key])]));
    }
    return value;
  }

  function stableStringify(value) {
    return JSON.stringify(stableValue(value));
  }

  async function planAttemptDigest(owner, client, base, record) {
    const bytes = new TextEncoder().encode(stableStringify([
      owner, client, base, Date.parse(record.updated_at), record.payload,
    ]));
    const hash = await root.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
  }

  function clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }

  function isoTimestamp(value, fallback = "") {
    const date = new Date(value || fallback);
    return Number.isFinite(date.getTime()) ? date.toISOString() : "";
  }

  function compareRecords(left, right) {
    const leftTime = Date.parse(left?.updated_at || "") || 0;
    const rightTime = Date.parse(right?.updated_at || "") || 0;
    if (leftTime !== rightTime) return leftTime - rightTime;
    return String(left?.client_id || "").localeCompare(String(right?.client_id || ""));
  }

  function mergeUnique(left, right, limit = 2000) {
    const result = [];
    const seen = new Set();
    [...(Array.isArray(left) ? left : []), ...(Array.isArray(right) ? right : [])].forEach((item) => {
      const marker = stableStringify(item);
      if (!seen.has(marker) && result.length < limit) {
        seen.add(marker);
        result.push(clone(item));
      }
    });
    return result;
  }

  function mergeMonotonic(current, incoming) {
    if (typeof current === "boolean" && typeof incoming === "boolean") return current || incoming;
    if (typeof current === "number" && typeof incoming === "number") return Math.max(current, incoming);
    if (Array.isArray(current) && Array.isArray(incoming)) return mergeUnique(current, incoming);
    if (current && incoming && typeof current === "object" && typeof incoming === "object") {
      const result = clone(current);
      Object.entries(incoming).forEach(([key, value]) => {
        result[key] = key in result ? mergeMonotonic(result[key], value) : clone(value);
      });
      return result;
    }
    return current === null || current === undefined || current === "" ? clone(incoming) : clone(current);
  }

  function mergeWrongPayload(current, incoming, incomingNewer = true) {
    const left = current && typeof current === "object" ? current : {};
    const right = incoming && typeof incoming === "object" ? incoming : {};
    const preferred = incomingNewer ? right : left;
    const fallback = incomingNewer ? left : right;
    const merged = { ...clone(fallback), ...clone(preferred) };
    merged.wrong_count = Math.max(Number(left.wrong_count) || 0, Number(right.wrong_count) || 0);
    const preferredCorrect = String(preferred.correct_answer || "").trim();
    const fallbackCorrect = String(fallback.correct_answer || "").trim();
    if (preferredCorrect || fallbackCorrect) {
      merged.correct_answer = preferredCorrect ? preferred.correct_answer : fallback.correct_answer;
    }
    if (left.review_id && left.review_id === right.review_id) {
      const events = new Map();
      for (const event of [...(Array.isArray(left.review?.events)?left.review.events:[]), ...(Array.isArray(right.review?.events)?right.review.events:[])]) {
        if (!event || typeof event.id !== 'string' || typeof event.at !== 'string') continue;
        const previous = events.get(event.id);
        if (!previous || stableStringify(event) < stableStringify(previous)) events.set(event.id,event);
      }
      merged.review = {version:1,algorithm:'wrong-review-v1',base_wrong_count:Math.max(Number(left.review?.base_wrong_count)||0,Number(right.review?.base_wrong_count)||0),
        truncated:Boolean(left.review?.truncated||right.review?.truncated||events.size>128),events:[...events.values()]
        .sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id)).slice(-128)};
      if(!merged.review.truncated)merged.wrong_count=Math.min(9999,Math.max(merged.wrong_count,merged.review.base_wrong_count+merged.review.events.filter(event=>event.correct===false&&event.kind!=='correction').length));
    }
    const accepted = mergeUnique(left.accepted, right.accepted, 50);
    if (accepted.length) merged.accepted = accepted;
    const leftRubric = left.rubric && typeof left.rubric === "object" ? left.rubric : {};
    const rightRubric = right.rubric && typeof right.rubric === "object" ? right.rubric : {};
    if (Object.keys(leftRubric).length || Object.keys(rightRubric).length) {
      const preferredRubric = incomingNewer ? rightRubric : leftRubric;
      const fallbackRubric = incomingNewer ? leftRubric : rightRubric;
      merged.rubric = { ...clone(fallbackRubric), ...clone(preferredRubric) };
      for (const field of ["language", "gloss", "notes", "reading"]) {
        const prefVal = String(preferredRubric[field] || "").trim();
        const fallVal = String(fallbackRubric[field] || "").trim();
        if (prefVal || fallVal) {
          merged.rubric[field] = prefVal ? preferredRubric[field] : fallbackRubric[field];
        }
      }
      const rubricAccepted = mergeUnique(leftRubric.accepted, rightRubric.accepted, 50);
      if (rubricAccepted.length) merged.rubric.accepted = rubricAccepted;
    }
    return merged;
  }

  function mergePayload(dataType, current, incoming, incomingNewer = true) {
    if (dataType === "achievement") return mergeMonotonic(current, incoming);
    if (dataType === "wrong_book") return mergeWrongPayload(current, incoming, incomingNewer);
    return clone(incomingNewer ? incoming : current);
  }

  function validJsonValue(value, depth = 0) {
    if (depth > 8) return false;
    if (value === null || typeof value === "boolean" || typeof value === "string") return true;
    if (typeof value === "number") return Number.isFinite(value);
    if (Array.isArray(value)) return value.length <= 2000 && value.every((item) => validJsonValue(item, depth + 1));
    if (value && typeof value === "object") {
      const entries = Object.entries(value);
      return entries.length <= 300 && entries.every(([key, item]) => (
        key.length > 0 && key.length <= 100 && validJsonValue(item, depth + 1)
      ));
    }
    return false;
  }

  function normalizeRecord(raw, options = {}) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error(syncText('record'));
    const dataType = String(raw.data_type || raw.dataType || "").trim();
    const recordId = canonicalizeRecordId(dataType, raw, options);
    if (!DATA_TYPES.has(dataType)) throw new Error(syncText('type'));
    if (!/^[A-Za-z0-9._~|:-]{1,700}$/.test(recordId) || !parseRecordId(recordId, dataType)) {
      throw new Error(syncText('id'));
    }
    const deleted = raw.deleted === true;
    if (dataType === "achievement" && deleted) throw new Error(syncText('achievements'));
    const payload = deleted ? {} : clone(raw.payload || {});
    if (!payload || typeof payload !== "object" || Array.isArray(payload) || !validJsonValue(payload)) {
      throw new Error(syncText('content'));
    }
    if (utf8Bytes(stableStringify(payload)).length > MAX_RECORD_BYTES) throw new Error(syncText('size'));
    const updatedAt = isoTimestamp(raw.updated_at, options.now || new Date().toISOString());
    if (!updatedAt || Date.parse(updatedAt) > Date.now() + 5 * 60 * 1000) throw new Error(syncText('updated'));
    const serverVersion = Number.parseInt(raw.server_version, 10) || 0;
    if (serverVersion < 0) throw new Error(syncText('version'));
    return {
      data_type: dataType,
      record_id: recordId,
      payload,
      updated_at: updatedAt,
      deleted,
      client_id: String(raw.client_id || options.clientId || "").slice(0, 80),
      client_version: String(raw.client_version || options.clientVersion || "").slice(0, 80),
      server_version: serverVersion,
      dirty: raw.dirty === true,
      revision: Math.max(0, Number.parseInt(raw.revision, 10) || 0),
      restore_revision: Math.max(0, Number.parseInt(raw.restore_revision,10)||0),
    };
  }

  function emptyState(accountId) {
    return {
      schema_version: SCHEMA_VERSION,
      account_id: accountId,
      server_version: 0,
      migration_complete: false,
      records: {},
      quarantined_records: [],
      migration_stats: { migrated: 0, isolated: 0 },
    };
  }

  function quarantinedRecord(raw, error, source, storageKeyHint = "") {
    const candidate = String(raw?.record_id || raw?.recordId || raw?.id || recordIdFromStorageKey(storageKeyHint) || "");
    const value = {
      source: String(source || "local").slice(0, 20),
      data_type: String(raw?.data_type || raw?.dataType || "").slice(0, 40),
      record_id: candidate.slice(0, 700),
      reason: String(error?.message || "学习记录无法兼容").slice(0, 160),
      record: clone(raw),
    };
    if (utf8Bytes(stableStringify(value)).length > MAX_RECORD_BYTES) delete value.record;
    return value;
  }

  function mergeStoredRecord(current, incoming) {
    if (!current) return incoming;
    const incomingNewer = compareRecords(current, incoming) <= 0;
    const winner = incomingNewer ? incoming : current;
    const loser = incomingNewer ? current : incoming;
    if (winner.deleted || loser.deleted) {
      const tombstoneWins = winner.deleted || (
        compareRecords(current, incoming) === 0
        && Math.max(current.server_version || 0, incoming.server_version || 0) === (current.deleted ? current.server_version : incoming.server_version)
      );
      const selected = tombstoneWins ? (current.deleted ? current : incoming) : winner;
      return {
        ...selected,
        server_version: Math.max(current.server_version || 0, incoming.server_version || 0),
        dirty: current.dirty || incoming.dirty,
        revision: Math.max(current.revision || 0, incoming.revision || 0),
      };
    }
    const payload = ["wrong_book", "achievement"].includes(winner.data_type)
      ? mergePayload(winner.data_type, loser.payload, winner.payload, true)
      : winner.payload;
    return {
      ...winner,
      payload,
      server_version: Math.max(current.server_version || 0, incoming.server_version || 0),
      dirty: current.dirty || incoming.dirty,
      revision: Math.max(current.revision || 0, incoming.revision || 0),
    };
  }

  function randomClientId(cryptoObject) {
    if (cryptoObject?.randomUUID) return `client-${cryptoObject.randomUUID()}`;
    const bytes = new Uint8Array(16);
    if (cryptoObject?.getRandomValues) cryptoObject.getRandomValues(bytes);
    else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
    return `client-${[...bytes].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
  }

  function parseStoredState(text, accountId) {
    const state = emptyState(accountId);
    try {
      const value = JSON.parse(text || "{}");
      if (value.schema_version !== SCHEMA_VERSION || value.account_id !== accountId) throw new Error();
      state.server_version = Math.max(0, Number.parseInt(value.server_version, 10) || 0);
      state.migration_complete = value.migration_complete === true;
      state.quarantined_records = Array.isArray(value.quarantined_records)
        ? value.quarantined_records.slice(0, MAX_QUARANTINED_RECORDS).map(clone)
        : [];
      state.migration_stats = {
        migrated: Math.max(0, Number.parseInt(value.migration_stats?.migrated, 10) || 0),
        isolated: state.quarantined_records.length,
      };
      const entries = Array.isArray(value.records)
        ? value.records.map((raw, index) => [String(index), raw])
        : Object.entries(value.records || {});
      entries.slice(0, MAX_RECORDS).forEach(([storageKey, raw]) => {
        try {
          const originalId = String(raw?.record_id || raw?.recordId || raw?.id || recordIdFromStorageKey(storageKey) || "").trim();
          const record = normalizeRecord(raw, { storageKeyHint: storageKey });
          if (record.record_id === STUDY_PLAN_ID && record.dirty && Array.isArray(raw.plan_attempts)) {
            record.plan_attempts = raw.plan_attempts.filter(digest => /^[a-f0-9]{64}$/.test(digest)).slice(-8);
          }
          if (record.record_id !== originalId || raw?.data_type === undefined || raw?.record_id === undefined) {
            record.dirty = true;
            record.revision = Math.max(1, record.revision || 0);
            state.migration_stats.migrated += 1;
          }
          const key = recordKey(record.data_type, record.record_id);
          state.records[key] = mergeStoredRecord(state.records[key], record);
        } catch (error) {
          if (state.quarantined_records.length < MAX_QUARANTINED_RECORDS) {
            state.quarantined_records.push(quarantinedRecord(raw, error, "local", storageKey));
          }
          state.migration_stats.isolated += 1;
        }
      });
      return state;
    } catch (_) {
      return state;
    }
  }

  function validateBackup(text, accountId) {
    if (utf8Bytes(text).length > MAX_BACKUP_BYTES) throw new Error(syncText('backup'));
    let data;
    try {
      data = JSON.parse(text);
    } catch (_) {
      throw new Error(syncText('json'));
    }
    if (!data || data.type !== BACKUP_TYPE || data.schema_version !== SCHEMA_VERSION) {
      throw new Error(syncText('format'));
    }
    if (String(data.account_id || "") !== String(accountId || "")) {
      throw new Error(syncText('owner'));
    }
    if (!Array.isArray(data.records) || data.records.length > MAX_RECORDS) {
      throw new Error(syncText('count'));
    }
    const seen = new Set();
    const records = data.records.map((raw) => {
      const record = normalizeRecord(raw);
      const key = recordKey(record.data_type, record.record_id);
      if (seen.has(key)) throw new Error(syncText('duplicate'));
      seen.add(key);
      return record;
    });
    return { data, records };
  }

  class LearningSyncManager {
    constructor(options = {}) {
      this.storage = options.storage || root.localStorage;
      this.transport = options.transport;
      this.applyRecord = options.applyRecord || (() => {});
      this.onStatus = options.onStatus || (() => {});
      this.onlineSource = options.onlineSource || root;
      this.crypto = options.crypto || root.crypto;
      this.accountId = "";
      this.clientVersion = "";
      this.clientId = "";
      this.state = null;
      this.syncPromise = null;
      this.syncController = null;
      this.timer = null;
      this.retryCount = 0;
      this.status = "synced";
      this.lastDetail = "";
      this.generation = 0;
      this.boundOnline = () => this.schedule(50);
      this.boundOffline = () => {
        clearTimeout(this.timer);
        this.timer = null;
        this.syncController?.abort();
        this.syncController = null;
        if (this.state && this.dirtyRecords().length) {
          this.emitStatus("pending", () => syncText('offline'));
        }
      };
      this.onlineSource?.addEventListener?.("online", this.boundOnline);
      this.onlineSource?.addEventListener?.("offline", this.boundOffline);
    }

    start({ accountId, clientVersion, legacyRecords = [] }) {
      this.stop(false);
      this.generation += 1;
      this.accountId = String(accountId || "");
      this.clientVersion = String(clientVersion || "").slice(0, 80);
      if (!this.accountId || !this.clientVersion) throw new Error(syncText('client'));
      this.clientId = String(this.storage.getItem(CLIENT_ID_KEY) || "");
      if (!/^[A-Za-z0-9._~:-]{8,80}$/.test(this.clientId)) {
        this.clientId = randomClientId(this.crypto).slice(0, 80);
        this.storage.setItem(CLIENT_ID_KEY, this.clientId);
      }
      this.state = parseStoredState(this.storage.getItem(this.storageKey()), this.accountId);
      // Preserve a legacy pending delete across the required page refresh.
      // Its old equal timestamp was ambiguous; a newly loaded client can give
      // the still-pending same-device intent a strictly increasing timestamp.
      let rebasedDelete = false;
      for (const record of Object.values(this.state.records)) {
        if (record.dirty && record.deleted && record.client_id === this.clientId) {
          record.updated_at = new Date(Math.max(Date.now(), Date.parse(record.updated_at) + 1)).toISOString();
          record.revision = (record.revision || 0) + 1;
          rebasedDelete = true;
        }
      }
      if (rebasedDelete) this.persist();
      if (!this.state.migration_complete) {
        legacyRecords.slice(0, MAX_RECORDS).forEach((raw) => {
          try {
            this.upsert(raw, { schedule: false, migrate: true });
          } catch (error) {
            this.quarantine(raw, error, "legacy");
          }
        });
        this.state.migration_complete = true;
        this.persist();
      }
      const migrated = Number(this.state.migration_stats?.migrated || 0);
      const isolated = Number(this.state.migration_stats?.isolated || 0);
      const detail = () => [
        migrated ? syncText('migrated',{count:migrated}) : "",
        isolated ? syncText('isolated',{count:isolated}) : "",
      ].filter(Boolean).join(root.document?.documentElement.lang === 'en' ? ' · ' : '；');
      this.emitStatus(this.dirtyRecords().length ? "pending" : isolated ? "merged" : "synced", detail);
      this.schedule(400);
      return this.snapshot();
    }

    stop(clearIdentity = true) {
      this.generation += 1;
      clearTimeout(this.timer);
      this.syncController?.abort();
      this.syncController = null;
      this.timer = null;
      this.syncPromise = null;
      this.retryCount = 0;
      if (clearIdentity) {
        this.detailText = null;
        this.accountId = "";
        this.clientVersion = "";
        this.clientId = "";
        this.state = null;
      }
    }

    destroy() {
      this.stop();
      this.onlineSource?.removeEventListener?.("online", this.boundOnline);
      this.onlineSource?.removeEventListener?.("offline", this.boundOffline);
    }

    storageKey() {
      return `${STORE_PREFIX}${encodeURIComponent(this.accountId)}`;
    }

    snapshot() {
      return clone(this.state);
    }

    getRecord(dataType, recordId) {
      return clone(this.state?.records[recordKey(dataType, recordId)] || null);
    }

    recordsFor(dataType, groupPrefix) {
      return clone(Object.values(this.state?.records || {}).filter(record =>
        record.data_type === dataType && record.record_id.startsWith(groupPrefix)));
    }

    persist() {
      if (!this.state) return false;
      try {
        this.storage.setItem(this.storageKey(), JSON.stringify(this.state));
        return true;
      } catch (_) {
        this.emitStatus("failed", () => syncText('storage'));
        return false;
      }
    }

    emitStatus(status, detail = "") {
      this.status = status;
      this.detailText = typeof detail === "function" ? detail : null;
      this.lastDetail = this.detailText ? "" : String(detail || "").slice(0, 160);
      this.refreshStatusText();
    }

    refreshStatusText() {
      const status = this.status;
      if (this.detailText) this.lastDetail = this.detailText().slice(0, 160);
      this.onStatus({
        status,
        label: STATUS_LABELS[status] || status,
        detail: this.lastDetail,
        pending: this.dirtyRecords().length,
        server_version: this.state?.server_version || 0,
      });
    }

    quarantine(raw, error, source = "local", storageKeyHint = "") {
      if (!this.state) return;
      if (!Array.isArray(this.state.quarantined_records)) this.state.quarantined_records = [];
      const entry = quarantinedRecord(raw, error, source, storageKeyHint);
      const marker = `${entry.source}\u001f${entry.data_type}\u001f${entry.record_id}\u001f${entry.reason}`;
      const exists = this.state.quarantined_records.some((item) => (
        `${item.source}\u001f${item.data_type}\u001f${item.record_id}\u001f${item.reason}` === marker
      ));
      if (!exists && this.state.quarantined_records.length < MAX_QUARANTINED_RECORDS) {
        this.state.quarantined_records.push(entry);
      }
      this.state.migration_stats = this.state.migration_stats || { migrated: 0, isolated: 0 };
      this.state.migration_stats.isolated = this.state.quarantined_records.length;
    }

    dirtyRecords() {
      return Object.values(this.state?.records || {}).filter((record) => record.dirty);
    }

    upsert(raw, options = {}) {
      if (!this.state) return null;
      const record = normalizeRecord({
        ...raw,
        client_id: this.clientId,
        client_version: this.clientVersion,
        updated_at: raw.updated_at || new Date().toISOString(),
      }, { clientId: this.clientId, clientVersion: this.clientVersion });
      const key = recordKey(record.data_type, record.record_id);
      const existing = this.state.records[key];
      if (existing?.deleted && options.migrate && !record.deleted) return existing;
      const unchanged = existing
        && existing.deleted === record.deleted
        && stableStringify(existing.payload) === stableStringify(record.payload);
      if (unchanged) return existing;
      if (!existing && Object.keys(this.state.records).length >= MAX_RECORDS) throw new Error(syncText('limit'));
      const nextUpdatedAt = raw.updated_at
        ? record.updated_at
        : new Date(Math.max(Date.now(), (Date.parse(existing?.updated_at || "") || 0) + 1)).toISOString();
      const next = {
        ...record,
        ...(existing?.plan_attempts ? { plan_attempts: existing.plan_attempts } : {}),
        updated_at: nextUpdatedAt,
        server_version: existing?.server_version || 0,
        dirty: true,
        revision: (existing?.revision || 0) + 1,
        restore_revision: record.deleted?0:existing?.deleted?existing.revision:existing?.restore_revision||0,
      };
      this.state.records[key] = next;
      if (!options.batch && this.persist()) this.emitStatus("pending");
      if (options.schedule !== false) this.schedule(900);
      return next;
    }

    removeHistory(recordIds) {
      if (!this.state) return;
      let changed = false;
      for (const id of recordIds) {
        const record = this.state.records[recordKey("test_history", id)];
        if (!record || record.deleted) continue;
        this.upsert({ data_type: "test_history", record_id: id, payload: {}, deleted: true },
          { batch: true, schedule: false });
        changed = true;
      }
      if (!changed) return;
      if (this.persist()) this.emitStatus("pending");
      this.schedule(900);
    }

    replaceGroup(dataType, groupPrefix, records) {
      if (!this.state) return;
      const incoming = new Set();
      records.forEach((raw) => {
        incoming.add(raw.record_id);
        this.upsert({ ...raw, data_type: dataType }, { schedule: false });
      });
      Object.values(this.state.records).forEach((existing) => {
        if (
          existing.data_type === dataType
          && existing.record_id.startsWith(groupPrefix)
          && !existing.deleted
          && !incoming.has(existing.record_id)
        ) {
          this.upsert({
            data_type: dataType,
            record_id: existing.record_id,
            payload: {},
            deleted: true,
          }, { schedule: false });
        }
      });
      this.schedule(900);
    }

    schedule(delayMs = 900) {
      if (!this.state || !this.accountId) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        this.timer = null;
        this.syncNow().catch(() => {});
      }, Math.max(0, delayMs));
    }

    requestBatch() {
      const selected = [];
      let totalBytes = 0;
      for (const record of this.dirtyRecords().sort((a, b) => compareRecords(a, b))) {
        const change = {
          data_type: record.data_type,
          record_id: record.record_id,
          payload: record.deleted ? {} : record.payload,
          updated_at: record.updated_at,
          deleted: record.deleted,
          base_server_version: record.server_version || 0,
        };
        const bytes = utf8Bytes(JSON.stringify(change)).length;
        if (selected.length && totalBytes + bytes > MAX_REQUEST_BYTES) break;
        if (bytes > MAX_RECORD_BYTES + 4096) throw new Error(syncText('size'));
        selected.push({ change, revision: record.revision, key: recordKey(record.data_type, record.record_id) });
        totalBytes += bytes;
        if (selected.length >= MAX_CHANGE_COUNT) break;
      }
      return selected;
    }

    applyServerRecord(raw, submittedRevisions = new Map(), issue = "") {
      const remote = normalizeRecord(raw, { clientId: this.clientId, clientVersion: this.clientVersion });
      const key = recordKey(remote.data_type, remote.record_id);
      const local = this.state.records[key];
      const submittedRevision = submittedRevisions.get(key);
      let next = { ...remote, dirty: false, revision: (local?.revision || 0) + 1 };
      const changedDuringRequest = local?.dirty && submittedRevision !== undefined && local.revision !== submittedRevision;
      const unsentLocal = local?.dirty && submittedRevision === undefined;
      const plan = remote.data_type === "learning_config" && remote.record_id === STUDY_PLAN_ID;
      // A pull page can predate a write receipt, or arrive while our edit is
      // waiting for the next batch. Never grant a stale edit a newer base.
      if (!issue && (plan || remote.data_type === "test_history") && local && remote.server_version < local.server_version) return local;
      if (plan && unsentLocal) return local;
      const unseenRemoteDeletion = local
        && !local.deleted
        && remote.deleted
        && Number(local.server_version || 0) < Number(remote.server_version || 0);
      // An old server can reject a newer same-device offline delete solely
      // because its preceding acknowledgement was lost. Rebase that pending
      // intent on the observed version; never rebase across another device.
      const retryOwnDelete = local?.dirty && local.deleted && !remote.deleted &&
        remote.client_id === this.clientId && local.client_id === this.clientId &&
        Date.parse(local.updated_at) > Date.parse(remote.updated_at) &&
        Number(local.server_version || 0) < Number(remote.server_version || 0);
      // Preserve saved nonempty meanings when talking to a legacy server that
      // canonicalizes an acknowledgement to an older empty rubric.
      if (local && !remote.deleted && !local.deleted && remote.data_type === "wrong_book") {
        next.payload = mergePayload("wrong_book", local.payload, remote.payload, true);
        if (remote.client_id === this.clientId && submittedRevision !== undefined &&
            !changedDuringRequest && stableStringify(next.payload) !== stableStringify(remote.payload)) {
          next.dirty = true;
          next.client_id = this.clientId;
          // Legacy Python servers round to seconds. Advance beyond their
          // canonical timestamp when repairing an acknowledged empty meaning.
          next.updated_at = new Date(Math.max(Date.now(), Date.parse(local.updated_at) + 1,
            Date.parse(remote.updated_at) + 1000)).toISOString();
        }
      }
      const deliberateRestore = local?.restore_revision > 0 && local.restore_revision === submittedRevision;
      if (issue) {
        if (!remote.server_version && local) this.quarantine(local, new Error("学习配置或记录未通过校验"), "local");
      } else if (retryOwnDelete) {
        next = { ...local, server_version: remote.server_version, dirty: true };
      } else if (local && changedDuringRequest && (!unseenRemoteDeletion || deliberateRestore)) {
        const mergeable = remote.data_type === "wrong_book" || remote.data_type === "achievement";
        next = {
          ...local,
          payload: local.deleted
            ? {}
            : mergeable && !remote.deleted
              ? mergePayload(remote.data_type, remote.payload, local.payload, true)
              : local.payload,
          deleted: local.deleted,
          server_version: Math.max(local.server_version || 0, remote.server_version || 0),
          dirty: true,
        };
      } else if (local && !unseenRemoteDeletion && unsentLocal) {
        const localNewer = compareRecords(local, remote) > 0;
        if (remote.data_type === "wrong_book" || remote.data_type === "achievement") {
          const payload = remote.deleted
            ? (localNewer ? local.payload : {})
            : mergePayload(remote.data_type, remote.payload, local.payload, localNewer);
          const keepLocal = localNewer || stableStringify(payload) !== stableStringify(remote.payload);
          next = keepLocal
            ? {
              ...local,
              payload,
              deleted: remote.deleted && !localNewer,
              server_version: Math.max(local.server_version || 0, remote.server_version || 0),
              dirty: true,
            }
            : next;
        } else if (localNewer) {
          next = {
            ...local,
            server_version: Math.max(local.server_version || 0, remote.server_version || 0),
            dirty: true,
          };
        }
      }
      this.state.records[key] = next;
      this.applyRecord(issue ? { ...clone(next), [issue]: true } : clone(next));
      return next;
    }

    async syncNow() {
      if (!this.state || !this.accountId || typeof this.transport !== "function") return { ok: false };
      if (this.syncPromise) return this.syncPromise;
      if (this.onlineSource?.navigator?.onLine === false) {
        this.emitStatus("pending", () => syncText('offline'));
        return { ok: false, offline: true };
      }
      const syncGeneration = this.generation;
      const syncController = typeof AbortController === "function" ? new AbortController() : null;
      this.syncController = syncController;
      const operation = (async () => {
        this.emitStatus("syncing");
        let mergedCount = 0;
        let ignoredTombstones = 0;
        const issues = new Set();
        let loops = 0;
        do {
          if (this.onlineSource?.navigator?.onLine === false) {
            this.emitStatus("pending", () => syncText('offline'));
            return { ok: false, offline: true };
          }
          const batch = this.requestBatch();
          const submitted = new Map(batch.map((item) => [item.key, item.revision]));
          const planKey = recordKey("learning_config", STUDY_PLAN_ID);
          const planned = batch.find(item => item.key === planKey)?.change;
          if (planned && root.crypto?.subtle) {
            // Remember exactly what left this device, even if it goes offline
            // before receiving the write receipt. No copy of the plan is kept.
            const digest = await planAttemptDigest(this.accountId, this.clientId, planned.base_server_version, planned);
            if (syncGeneration !== this.generation) return { ok: false, cancelled: true };
            const local = this.state.records[planKey];
            if (!local.plan_attempts?.includes(digest)) {
              local.plan_attempts = [...(local.plan_attempts || []), digest].slice(-8);
              this.persist();
            }
          }
          const response = await this.transport({
            schema_version: SCHEMA_VERSION,
            client_id: this.clientId,
            client_version: this.clientVersion,
            since_version: this.state.server_version || 0,
            changes: batch.map((item) => item.change),
          }, syncController ? { signal: syncController.signal } : {});
          if (syncGeneration !== this.generation) return { ok: false, cancelled: true };
          if (syncController?.signal?.aborted || this.onlineSource?.navigator?.onLine === false) {
            this.emitStatus("pending", () => syncText('offline'));
            return { ok: false, offline: true };
          }
          if (!response || response.schema_version !== SCHEMA_VERSION) throw new Error(syncText('response'));
          const remoteByKey = new Map();
          const issueByKey = new Map();
          let planReceipt;
          for (const result of response.results || []) {
            if (result?.record_id === STUDY_PLAN_ID) planReceipt = result;
            const issue = ["plan_conflict", "plan_invalid", "history_invalid"].find(name => result?.[name] === true);
            if (issue) {
              issues.add(issue);
              issueByKey.set(recordKey(result.data_type, result.record_id), issue);
            }
          }
          let compatibleCount = 0;
          [...(response.results || []), ...(response.changes || [])].forEach((record) => {
            let normalized;
            try {
              normalized = normalizeRecord(record);
            } catch (error) {
              const version = Number.parseInt(record?.server_version, 10) || 0;
              if (record?.deleted === true && version > 0) {
                ignoredTombstones += 1;
                return;
              }
              this.quarantine(record, error, "remote");
              return;
            }
            if (String(record.record_id || "") !== normalized.record_id) compatibleCount += 1;
            const key = recordKey(normalized.data_type, normalized.record_id);
            const previous = remoteByKey.get(key);
            if (!previous || Number(normalized.server_version) >= Number(previous.server_version)) {
              remoteByKey.set(key, normalized);
            }
          });
          // Another device may write between our accepted edit and the pull
          // inside the same response. Never rebase an in-flight draft over it.
          if (planReceipt && remoteByKey.get(planKey)?.server_version > planReceipt.server_version) {
            issues.add("plan_conflict");
            issueByKey.set(planKey, "plan_conflict");
          } else if (planReceipt?.plan_conflict && planned && root.crypto?.subtle &&
              planReceipt.client_id === this.clientId && !planReceipt.deleted &&
              planReceipt.server_version > planned.base_server_version &&
              Date.parse(planReceipt.updated_at) < Date.parse(planned.updated_at)) {
            const digest = await planAttemptDigest(this.accountId, this.clientId, planned.base_server_version, planReceipt);
            if (syncGeneration !== this.generation) return { ok: false, cancelled: true };
            const local = this.state.records[planKey];
            if (local.plan_attempts?.includes(digest)) {
              // Only our own unacknowledged predecessor is safe to retry.
              // The next request still has to pass the server's version check.
              local.server_version = planReceipt.server_version;
              delete local.plan_attempts;
              remoteByKey.delete(planKey);
              issues.delete("plan_conflict");
            }
          }
          [...remoteByKey.entries()]
            .sort(([, left], [, right]) => left.server_version - right.server_version)
            .forEach(([key, record]) => this.applyServerRecord(record, submitted, issueByKey.get(key)));
          this.state.server_version = Math.max(0, Number.parseInt(response.next_since_version, 10) || 0);
          mergedCount += Number.parseInt(response.merged_count, 10) || 0;
          mergedCount += compatibleCount;
          this.persist();
          loops += 1;
          if (!response.has_more && !this.dirtyRecords().length) break;
        } while (loops < 20);
        this.retryCount = 0;
        const pending = this.dirtyRecords().length;
        const isolated = Number(this.state.migration_stats?.isolated || 0);
        const detail = () => [
          issues.has("plan_conflict") ? syncText('plan') : "",
          issues.has("plan_invalid") ? syncText('settings') : "",
          issues.has("history_invalid") ? syncText('invalid') : "",
          mergedCount ? syncText('changes',{count:mergedCount}) : "",
          isolated ? syncText('remaining',{count:isolated}) : "",
        ].filter(Boolean).join(root.document?.documentElement.lang === 'en' ? ' · ' : '；');
        this.emitStatus(mergedCount || isolated ? "merged" : pending ? "pending" : "synced", detail);
        if (pending) this.schedule(500);
        return {
          ok: !pending,
          merged_count: mergedCount,
          pending,
          isolated_count: isolated,
          ignored_tombstones: ignoredTombstones,
          plan_conflict: issues.has("plan_conflict"),
          plan_invalid: issues.has("plan_invalid"),
        };
      })().catch((error) => {
        if (syncGeneration !== this.generation || !this.state || !this.accountId) {
          return { ok: false, cancelled: true };
        }
        if (this.onlineSource?.navigator?.onLine === false || syncController?.signal?.aborted) {
          this.emitStatus("pending", () => syncText('offline'));
          return { ok: false, offline: true };
        }
        this.retryCount += 1;
        this.emitStatus("failed", String(error?.message || syncText('network')).slice(0, 160));
        const delay = Math.min(60_000, 1000 * (2 ** Math.min(this.retryCount, 6))) + Math.floor(Math.random() * 500);
        this.schedule(delay);
        return { ok: false, error };
      });
      this.syncPromise = operation;
      operation.finally(() => {
        if (this.syncPromise === operation) this.syncPromise = null;
        if (this.syncController === syncController) this.syncController = null;
      });
      return operation;
    }

    exportBackup() {
      if (!this.state) throw new Error(syncText('export'));
      return JSON.stringify({
        type: BACKUP_TYPE,
        schema_version: SCHEMA_VERSION,
        account_id: this.accountId,
        client_version: this.clientVersion,
        server_version: this.state.server_version || 0,
        exported_at: new Date().toISOString(),
        records: Object.values(this.state.records).map((record) => ({
          data_type: record.data_type,
          record_id: record.record_id,
          payload: record.deleted ? {} : record.payload,
          updated_at: record.updated_at,
          deleted: record.deleted,
          server_version: record.server_version || 0,
        })),
        quarantined_records: clone(this.state.quarantined_records || []),
      }, null, 2);
    }

    importBackup(text) {
      if (!this.state) throw new Error(syncText('import'));
      const { records } = validateBackup(text, this.accountId);
      let imported = 0;
      let ignored = 0;
      records.forEach((backupRecord) => {
        const key = recordKey(backupRecord.data_type, backupRecord.record_id);
        const local = this.state.records[key];
        if (local && backupRecord.record_id === STUDY_PLAN_ID &&
            (local.dirty || backupRecord.server_version <= local.server_version)) {
          ignored += 1;
          return;
        }
        if (local?.deleted && !backupRecord.deleted && (local.server_version || 0) >= (backupRecord.server_version || 0)) {
          ignored += 1;
          return;
        }
        const backupNewer = !local || compareRecords(local, backupRecord) < 0;
        if (local && !backupNewer && !["wrong_book", "achievement"].includes(backupRecord.data_type)) {
          ignored += 1;
          return;
        }
        const payload = local && !local.deleted && !backupRecord.deleted
          ? mergePayload(backupRecord.data_type, local.payload, backupRecord.payload, backupNewer)
          : backupRecord.payload;
        const updatedAt = backupNewer ? backupRecord.updated_at : local?.updated_at;
        const importedRecord = this.upsert({
          ...backupRecord,
          payload,
          updated_at: updatedAt,
          server_version: local?.server_version || 0,
        }, { schedule: false });
        if (importedRecord) this.applyRecord(clone(importedRecord));
        imported += 1;
      });
      this.persist();
      if (imported) {
        this.emitStatus("pending", () => syncText('imported',{count:imported}));
        this.schedule(50);
      }
      return { imported, ignored };
    }
  }

  return {
    BACKUP_TYPE,
    DATA_TYPES,
    LearningSyncManager,
    MAX_BACKUP_BYTES,
    MAX_RECORDS,
    SCHEMA_VERSION,
    STATUS_LABELS,
    setTranslator(translate) { translator = translate; },
    makeRecordId,
    mergePayload,
    normalizeRecord,
    canonicalizeRecordId,
    parseRecordId,
    recordKey,
    stableStringify,
    validateBackup,
  };
}));
