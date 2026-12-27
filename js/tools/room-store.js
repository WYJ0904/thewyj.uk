import { translate } from '../core/locale.js?release=20261221-aeris-v70-accounts';
export const roomStorageCopy = {
  'invite': ["请输入房主发来的完整邀请链接","Enter the full invitation link from the owner.","オーナーから届いた招待リンク全体を入力してください"],
  'local': ["无法保护本机房间数据","Cannot protect room data on this device.","この端末のルームデータを保護できません"],
  'confirm': ["确认加入状态","Check membership","参加状況を確認"],
  'deleted': ["本机房间密钥已清除","Room key deleted from this device.","この端末からルーム鍵を削除しました"],
  'expired': ["房间已过期，本机密钥已清除","Room expired. Local key deleted.","ルームの期限が切れたため、この端末の鍵を削除しました"],
  'locked': ["无法解锁本机密钥，服务器不能恢复历史消息。请通过新邀请加入","Cannot unlock the local key. The server cannot recover earlier messages. Join with a new invitation.","この端末の鍵を解除できません。サーバーから履歴を復元することはできません。新しい招待で参加してください"],
  'missing': ["房间密钥已清除或过期","Room key deleted or expired.","ルーム鍵は削除されたか期限切れです"],
};
const ui = id => translate(roomStorageCopy, id.slice(12));
// Keep the invitation in memory only. Strip it before routing, analytics or redirects.
let incoming;
if (/^\/share\/room\/r38_[a-f0-9]{32}\/?$/.test(location.pathname) && location.hash) {
  incoming = new URL(location.href);
  history.replaceState(history.state, "", location.pathname);
}
export function roomLink(input) {
  if (typeof input !== "string" || input.length>8192) throw new Error(ui('roomStorage.invite'));
  const url = input === incoming?.pathname.split("/")[3] ? incoming : new URL(input, location.origin);
  const match = /^\/share\/room\/(r38_[a-f0-9]{32})\/?$/.exec(url.pathname);
  if (url.origin !== location.origin || url.search || url.username || url.password || !match || !url.hash.startsWith("#invite=")) {
    throw new Error(ui('roomStorage.invite'));
  }
  return { id: match[1], fragment: url.hash.slice(8) };
}
export function forgetInvitation() { incoming = null; }

const codec = new TextEncoder();
const dbName = "aeris-room-v1";
async function transaction(mode, operation) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("rooms", { keyPath: "key" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("rooms", mode);
      const request = operation(tx.objectStore("rooms"));
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = () => reject(tx.error || new Error(ui('roomStorage.local')));
    });
  } finally {
    db.close();
  }
}

export function pruneRooms(account, ownedOnly = false) {
  return transaction("readwrite", store => {
    const cursor = store.openCursor();
    cursor.onsuccess = () => {
      const row = cursor.result;
      if (!row) return;
      const current = row.value;
      if (Date.parse(current.expires_at) <= Date.now() || (current.account === account && (!ownedOnly || current.owned))) row.delete();
      else if (current.draft?.expires <= Date.now()) {
        delete current.draft;
        row.update(current);
      }
      row.continue();
    };
  });
}
export async function recentRooms(account) {
  await pruneRooms();
  const rows = await transaction("readonly", store => store.getAll());
  return rows.filter(row => row.account === account && row.live).map(({ id, title, expires_at }) => ({ id, title: title || ui('roomStorage.confirm'), expires_at }));
}
export async function pendingRoomKeys(account) {
  const rows = await transaction("readonly", store => store.getAll());
  return rows.filter(row => row.account === account && row.queue.length && Date.parse(row.expires_at) > Date.now())
    .map(row => row.key);
}
export function eraseRoom(key, memberId) {
  return transaction("readwrite", store => {
    if (!memberId) return store.delete(key);
    const request = store.get(key);
    request.onsuccess = () => {
      if (request.result?.member_id === memberId) store.delete(key);
    };
  });
}

// AES-GCM is only the local vault. The wrapping key is not exportable and is
// deleted with this row. Queue entries are already signed OpenPGP ciphertext.
export async function saveDevice(record, initial = false) {
  const { key, id, account, title, expires_at, secret, token, fragment, public_key, fingerprint, ownerFingerprint, member_id } = record;
  // Invitation rotation updates the encrypted device record, not the device identity.
  const previous = initial ? null : await transaction("readonly", store => store.get(key));
  if (!initial && !previous) throw new Error(ui('roomStorage.deleted'));
  const wrappingKey = previous?.wrappingKey ?? await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = codec.encode(JSON.stringify({ live:record.live, privacy:record.privacy, secret, token, fragment, public_key, fingerprint, ownerFingerprint, member_id }));
  const vault = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: codec.encode(key) }, wrappingKey, data);
  const row = { key, id, member_id, account, title, expires_at, wrappingKey, iv, vault, live:record.live, owned: ownerFingerprint === fingerprint };
  if (initial) return transaction("readwrite", store => store.add({ ...row, queue: [] }));
  return changeRow(key, member_id, current => Object.assign(current, row));
}
export async function loadDevice(key) {
  const row = await transaction("readonly", store => store.get(key));
  if (!row) return null;
  if (Date.parse(row.expires_at) <= Date.now()) {
    await eraseRoom(key, row.member_id);
    throw new Error(ui('roomStorage.expired'));
  }
  try {
    const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: row.iv, additionalData: codec.encode(key) }, row.wrappingKey, row.vault);
    const { account, title, id, expires_at, queue, uploads = [] } = row;
    return { key, id, account, title, expires_at, queue, uploads, ...JSON.parse(new TextDecoder().decode(data)) };
  } catch {
    throw Object.assign(new Error(ui('roomStorage.locked')), {
      code: "room_key_lost", roomId: row.id, memberId: row.member_id,
    });
  }
}

async function changeRow(key, memberId, change) {
  let updated = false;
  await transaction("readwrite", store => {
    const request = store.get(key);
    request.onsuccess = () => {
      const row = request.result;
      if (!row || row.member_id !== memberId || Date.parse(row.expires_at) <= Date.now()) return;
      change(row);
      store.put(row);
      updated = true;
    };
  });
  if (!updated) throw new Error(ui('roomStorage.missing'));
}

export function updateQueue({ key, member_id }, messageId, replacement) {
  return changeRow(key, member_id, row => {
    row.queue = row.queue.filter(entry => entry.message_id !== messageId);
    if (replacement) row.queue.push(replacement);
  });
}

// The signed descriptor and complete encrypted Blob are the only recovery
// material. Never put the original File in the generic offline outbox.
export function saveRoomUpload({ key, member_id }, id, entry) {
  return changeRow(key, member_id, row => {
    row.uploads = (row.uploads || []).filter(u => u.row.message_id !== id);
    if (entry) row.uploads.push(entry);
  });
}

// Drafts never enter the generic plaintext draft list or the delivery queue.
export async function readRoomDraft(key, memberId) {
  const row = await transaction("readonly", store => store.get(key));
  const draft = row?.draft;
  if (!draft || row.member_id !== memberId || draft.expires <= Date.now() || Date.parse(row.expires_at) <= Date.now()) return "";
  const additionalData = codec.encode(`draft-v1:${key}:${memberId}:${draft.expires}`);
  const text = await crypto.subtle.decrypt({ name: "AES-GCM", iv: draft.iv, additionalData }, row.wrappingKey, draft.vault);
  return new TextDecoder().decode(text);
}

export async function writeRoomDraft(key, memberId, text) {
  if (!text) return changeRow(key, memberId, current => { delete current.draft; });
  const row = await transaction("readonly", store => store.get(key));
  if (!row || row.member_id !== memberId || Date.parse(row.expires_at) <= Date.now()) return;
  const expires = Math.min(Date.now() + 86400000, Date.parse(row.expires_at));
  const additionalData = codec.encode(`draft-v1:${key}:${memberId}:${expires}`);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const vault = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData }, row.wrappingKey, codec.encode(text));
  await changeRow(key, memberId, current => { current.draft = { expires, iv, vault }; });
}
