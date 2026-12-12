import { eraseRoom, forgetInvitation, loadDevice, recentRooms, roomLink, saveDevice, updateQueue } from "./room-store.js?release=20261212-aeris-temporary-chat38-r2";
import { retryDelayWithJitter, isTransientNetworkError } from "../core/api.js?release=20261212-aeris-temporary-chat38-r2";

const cryptoModule = () => import("./room-crypto.js?release=20261212-aeris-temporary-chat38-r2");
const protocol = "openpgp-v1";
const routes = {
  create: "/api/temporary/room/create",
  join: "/api/temporary/room/join",
  sync: "/api/temporary/room/sync",
  send: "/api/temporary/room/send",
  manage: "/api/temporary/room/manage",
  report: "/api/temporary/room/report",
};
const ended = new Set(["member_removed", "member_invalid", "room_closed", "room_expired", "room_not_found"]);
const openRooms = new Set();

// Task33 may wake us after the user has closed the room. Only already confirmed,
// signed entries can be retried. Never issue new ciphertext for changed members.
export async function resumeRoomQueue(keys, api, isCurrent) {
  for (const key of keys) {
    if (openRooms.has(key) || !isCurrent()) continue;
    let device;
    try {
      device = await loadDevice(key);
      if (!device?.queue.length || !isCurrent() || openRooms.has(key)) continue;
      const auth = { id: device.id, member_id: device.member_id, token: device.token, protocol };
      const { room } = await api(routes.sync, { ...auth, epoch: device.queue[0].epoch, after: Number.MAX_SAFE_INTEGER });
      for (const entry of device.queue) {
        if (!isCurrent() || openRooms.has(key) || room.epoch !== entry.epoch) break;
        const { message_id, epoch, ciphertext } = entry;
        const ack = await api(routes.send, { ...auth, message_id, epoch, ciphertext });
        if (ack.ok && Number.isSafeInteger(ack.seq)) await updateQueue(device, message_id, null);
      }
    } catch (error) {
      if (device && ended.has(error.code)) await eraseRoom(key, device.member_id);
      else if (error.code !== "room_key_lost" && isTransientNetworkError(error)) return true;
      // Keep unconfirmed entries for review when the room is opened.
    }
  }
}
const byTime = (a, b) => a.seq && b.seq ? a.seq - b.seq : a.seq ? -1 : b.seq ? 1 : a.created_at.localeCompare(b.created_at);

function requestSecureScreen() {
  const bridge = window.WYJRoomScreen;
  if (!bridge) return Promise.resolve(false);
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(false), 1500);
    bridge.onmessage = event => {
      if (event.data !== "protected") return;
      clearTimeout(timer);
      resolve(true);
    };
    bridge.postMessage("protect");
  });
}

export function createRoomClient({ bridge, onChange }) {
  const account = () => bridge.isAuthenticated() ? bridge.accountId() : "guest";
  let current;
  let disposed = false;
  const active = s => s && current === s && s.device.account === account() && !s.controller.signal.aborted;
  function check(s) {
    if (!active(s)) throw new DOMException("账户或房间已切换", "AbortError");
  }
  function publish(s) {
    if (!active(s) || !s.room) return;
    const { id, title, expires_at, max_messages, secure, owner_id, invite_active } = s.room;
    const { member_id, fragment } = s.device;
    const owner = member_id === owner_id;
    const inviteLink = owner && invite_active && fragment ? location.origin + "/share/room/" + id + "#invite=" + fragment : "";
    const members = Array.from(s.roster.values(), ({ member_id, name, fingerprint, last_seen, removed, key }) =>
      ({ member_id, name, fingerprint, last_seen, removed, verified: Boolean(key) }));
    onChange({ id, title, expires_at, max_messages, secure, owner, owner_id, member_id, inviteLink, members,
      protected: s.protected, connection: s.connection, notice: s.notice,
      messages: Array.from(s.view.values()).sort(byTime).map(m => ({ ...m })) });
  }

  function stopCurrent() {
    const s = current;
    if (!s) return;
    openRooms.delete(s.device.key);
    current = null;
    s.controller.abort();
    clearTimeout(s.timer);
    clearTimeout(s.expiry);
    s.view.clear();
    s.roster.clear();
    if (s.requested) window.WYJRoomScreen?.postMessage("release");
  }
  function finish(s, notice, erase = true) {
    if (current !== s) return;
    const id = s.device.id;
    onChange({ id, connection: "closed", notice, members: [], messages: [], inviteLink: "" });
    if (current === s) stopCurrent();
    if (erase) return eraseRoom(s.device.key, s.device.member_id);
  }
  async function post(s, operation, fields) {
    check(s);
    const { id, token, member_id, account } = s.device;
    const api = account === "guest" ? bridge.publicApi : bridge.api;
    const data = await api(routes[operation], { protocol, id, token, member_id, ...fields },
      { controller: s.controller, timeoutMs: 12000 });
    check(s);
    if (data.ok !== true) throw new Error("房间服务未确认，请稍后重试");
    return data;
  }

  function start(device, pgp) {
    if (disposed || device.account !== account()) throw new DOMException("已离开房间", "AbortError");
    stopCurrent();
    openRooms.add(device.key);
    const s = current = { device, pgp, controller: new AbortController(), view: new Map(), roster: new Map(),
      after: 0, protected: false, connection: "connecting", notice: "", delay: 0, serial: Promise.resolve() };
    const options = { signal: s.controller.signal };
    window.addEventListener("aeris-room-switch", () => { finish(s, "账户已切换，请重新进入", false); }, options);
    window.addEventListener("aeris-room-logout", () => { void finish(s, "已退出登录"); }, options);
    window.addEventListener("online", () => schedule(s, 0), options);
    window.addEventListener("offline", () => {
      s.connection = "offline";
      clearTimeout(s.timer);
      publish(s);
    }, options);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clearTimeout(s.timer);
      else schedule(s, 0);
    }, options);
    window.addEventListener("pageshow", () => schedule(s, 0), options);
    return s;
  }

  function schedule(s, delay) {
    clearTimeout(s.timer);
    if (!active(s) || document.hidden || !navigator.onLine || !s.room) return;
    s.timer = setTimeout(() => { void cycle(s); }, delay);
  }

  async function protection(s, secure) {
    if (secure) {
      if (!s.protected) {
        s.requested = Boolean(window.WYJRoomScreen);
        s.protected = await requestSecureScreen();
        check(s);
        if (s.requested && !s.protected) throw new Error("无法启用系统截图保护，请重新进入房间");
      }
    } else if (s.requested) {
      window.WYJRoomScreen?.postMessage("release");
      s.requested = s.protected = false;
    }
  }

  async function receive(s) {
    const device = s.device;
    let more;
    do {
      const { room } = await post(s, "sync", { after: s.after, epoch: device.epoch || 0 });
      if (room.id !== device.id || Date.parse(room.expires_at) <= Date.now()) {
        throw Object.assign(new Error("房间已过期"), { code: "room_expired" });
      }
      await protection(s, room.secure);
      if (room.members) {
        const roster = await s.pgp.verifyRoster(device, room, s.roster);
        check(s);
        s.roster = roster;
        device.epoch = room.epoch;
      }
      if (device.epoch !== room.epoch || !s.roster.size) throw new Error("成员信息不完整，请重新进入");
      for (const entry of room.presence || []) {
        const member = s.roster.get(entry.member_id);
        if (member) member.last_seen = entry.last_seen;
      }
      if (!s.room) {
        device.expires_at = room.expires_at;
        device.title = room.title;
        s.expiry = setTimeout(() => { void finish(s, "房间已过期"); }, Math.max(0, Date.parse(room.expires_at) - Date.now()));
        if (s.newDevice || s.recovering) await saveDevice(device);
      }
      check(s);
      s.room = room;
      const purged = new Set(room.purged);
      for (const [id, m] of s.view) if (m.seq && (m.seq < room.floor || purged.has(m.seq))) s.view.delete(id);
      const rows = room.messages.sort((a, b) => a.seq - b.seq);
      for (const row of rows) {
        if (row.seq <= s.after) continue;
        const { member_id, message_id, created_at, seq } = row;
        const name = s.roster.get(member_id)?.name || "访客";
        let text, status;
        try {
          text = await s.pgp.open(device, s.key, s.roster, row);
          status = "saved";
        } catch {
          text = "消息无法验证或解密";
          status = "invalid";
        }
        check(s);
        if (member_id === device.member_id && s.pending.has(message_id) && status === "saved") {
          await updateQueue(device, message_id, null);
          s.pending.delete(message_id);
        }
        s.view.set(message_id, { member_id, message_id, created_at, name, text, status, seq });
        s.after = seq;
      }
      more = room.more && rows.length;
    } while (more);
  }

  async function deliver(s) {
    for (const [id, row] of s.pending) {
      check(s);
      const item = s.view.get(id);
      if (!item || item.status === "failed" || item.status === "invalid") continue;
      if (s.untrusted || row.epoch !== s.device.epoch) {
        item.status = "failed";
        s.notice = "成员已变化，请确认成员列表后重试";
        continue;
      }
      item.status = "sending";
      publish(s);
      try {
        const { ciphertext, message_id, epoch } = row;
        const ack = await post(s, "send", { ciphertext, message_id, epoch });
        if (!Number.isSafeInteger(ack.seq) || !ack.created_at) throw new Error("尚未收到保存确认");
        await updateQueue(s.device, id, null);
        s.pending.delete(id);
        Object.assign(item, { seq: ack.seq, created_at: ack.created_at, status: "saved" });
      } catch (error) {
        if (ended.has(error.code) || error.code === "epoch_changed" || isTransientNetworkError(error)) {
          item.status = "pending";
          throw error;
        }
        item.status = "failed";
        s.notice = error.message;
      }
      publish(s);
    }
  }

  async function cycle(s) {
    if (s.busy) { s.again = true; return s.busy; }
    clearTimeout(s.timer);
    s.busy = (async () => {
      try {
        await receive(s);
        check(s);
        s.connection = "online";
        s.delay = 0;
        s.notice = "";
        s.untrusted = [...s.roster.values()].some(m => !m.removed && !m.key);
        if (s.untrusted) s.notice = "成员签名无效，已暂停发送。请房主移除未通过验证的设备";
        await deliver(s);
        publish(s);
      } catch (error) {
        if (!active(s)) return;
        if (ended.has(error.code)) { await finish(s, error.message); return; }
        if (!s.room) throw error;
        if (error.code === "epoch_changed") { s.again = true; return; }
        s.connection = "offline";
        s.delay = error.status === 429 ? 60000 : retryDelayWithJitter(Math.min(30000, (s.delay || 1000) * 2));
        s.notice = error.message || "连接中断，正在重试";
        publish(s);
      } finally {
        s.busy = null;
        schedule(s, s.again ? 0 : s.delay || 5000);
        s.again = false;
      }
    })();
    return s.busy;
  }

  async function enter(device, pgp, fields, operation) {
    const s = start(device, pgp);
    try {
      s.key = await pgp.unlock(device);
      s.newDevice = Boolean(operation);
      s.recovering = !device.title;
      if (operation) {
        // Preserve the device even when the server committed but its reply was lost.
        // A provisional record is short lived until a successful authenticated sync.
        device.expires_at = new Date(Date.now() + Math.min(fields.minutes || 60, 60) * 60000).toISOString();
        check(s);
        await saveDevice(device, true);
        try {
          await post(s, operation, fields);
        } catch (error) {
          if (!active(s) || (error.status && error.status < 500)) await eraseRoom(device.key, device.member_id);
          throw error;
        }
      }
      s.pending = new Map(device.queue?.map(row => [row.message_id, row]));
      for (const row of s.pending.values()) {
        const { member_id, message_id, created_at } = row;
        try {
          const text = await pgp.open(device, s.key, new Map([[member_id, { key: s.key.toPublic() }]]), row);
          s.view.set(message_id, { member_id, message_id, created_at, text, name: "我", status: "pending" });
        } catch {
          await updateQueue(device, message_id, null);
          s.notice = "本机待发消息损坏，未发送";
          s.pending.delete(message_id);
        }
      }
      await cycle(s);
      if (!active(s)) return;
      forgetInvitation();
    } catch (error) {
      if (current === s) stopCurrent();
      throw error;
    }
  }

  async function resume(id) {
    const device = await loadDevice(account() + ":" + id);
    if (!device) throw Object.assign(new Error("此设备没有房间密钥，请使用完整邀请链接加入。旧消息无法恢复"), { code: "room_key_missing" });
    await enter(device, await cryptoModule());
  }

  async function join({ link, password = "", name = "" }) {
    if (/^r38_[0-9a-f]{32}$/.test(link) && await loadDevice(account() + ":" + link)) return resume(link);
    const { id, fragment } = roomLink(link.trim());
    const identity = account();
    const key = identity + ":" + id;
    if (await loadDevice(key)) return resume(id);
    const pgp = await cryptoModule();
    const device = { ...await pgp.device(), id, key, account: identity };
    const { proof, ownerFingerprint, invite } = await pgp.enroll(device, fragment);
    device.ownerFingerprint = ownerFingerprint;
    await enter(device, pgp, { proof, name: name.trim() || "访客", password, invite, public_key: device.public_key }, "join");
  }

  async function create({ title, name, password = "", minutes, max_messages, secure }) {
    const identity = account();
    if (identity === "guest") throw new Error("请先登录再创建房间");
    const pgp = await cryptoModule();
    const id = "r38_" + pgp.randomHex(16);
    const device = { ...await pgp.device(), id, key: identity + ":" + id, account: identity };
    device.ownerFingerprint = device.fingerprint;
    const { invite, fragment } = await pgp.invitation(id, await pgp.unlock(device));
    device.fragment = fragment;
    await enter(device, pgp, { name: name?.trim() || "房主", title: title?.trim() || "临时留言房间",
      password, invite, minutes, max_messages, secure: Boolean(secure), public_key: device.public_key }, "create");
  }

  function send(text, retryId) {
    const s = current;
    check(s);
    if (!s.room || s.untrusted) throw new Error("请先确认成员安全码");
    if (!text.trim() || new TextEncoder().encode(text).length > 4096) throw new Error("请输入 1 至 4096 字节的消息");
    const { member_id } = s.device;
    const message_id = retryId || s.pgp.randomHex(16);
    const created_at = new Date().toISOString();
    const item = { member_id, message_id, text, created_at, name: s.roster.get(member_id).name, status: "pending" };
    s.view.set(message_id, item);
    publish(s);
    const recipients = s.roster;
    const device = { ...s.device };
    const write = s.serial.then(async () => {
      check(s);
      let row = s.pending.get(message_id);
      if (!row || row.epoch !== device.epoch) {
        const sealed = await s.pgp.seal(device, s.key, recipients, message_id, text);
        check(s);
        row = { ...sealed, member_id, created_at };
        await updateQueue(device, message_id, row);
      }
      check(s);
      s.pending.set(message_id, row);
      schedule(s, 0);
    });
    s.serial = write.catch(() => {
      item.status = "failed";
      s.notice = "未能加密或保存到本机，请重试";
      publish(s);
    });
    return write.catch(() => { throw new Error("未能加密或保存到本机，请重试"); });
  }

  async function manage(action, value) {
    const s = current;
    check(s);
    const params = { action };
    let fragment;
    if (action === "invite") {
      const invitation = await s.pgp.invitation(s.device.id, s.key);
      params.invite = invitation.invite;
      fragment = invitation.fragment;
    }
    if (action === "secure") params.secure = value;
    if (action === "remove") params.target = value;
    await post(s, "manage", params);
    if (action === "leave" || action === "close") return finish(s, action === "leave" ? "已退出房间" : "房间已关闭");
    if (["invite", "remove", "revoke"].includes(action)) {
      s.device.fragment = fragment;
      await saveDevice(s.device);
    }
    if (s.busy) await s.busy;
    check(s);
    await cycle(s);
  }

  return {
    create, join, resume, manage,
    dispose() { disposed = true; stopCurrent(); },
    recent: () => recentRooms(account()),
    send: async text => send(text),
    report: (target, reason) => post(current, "report", { target, reason }),
    async retry(id) {
      const item = current?.view.get(id);
      if (!item || item.status !== "failed") return;
      return send(item.text, id);
    },
    async discardLost(id) {
      const key = account() + ":" + id;
      try {
        await loadDevice(key);
      } catch (error) {
        if (error.code === "room_key_lost" && error.memberId) return eraseRoom(key, error.memberId);
        throw error;
      }
      throw new Error("密钥状态已变化，请重新打开房间");
    },
    async closeLost(id) {
      if (!bridge.isAuthenticated()) throw new Error("请先使用房主账户登录");
      const key = account() + ":" + id;
      await bridge.api(routes.manage, { protocol, id, action: "close" });
      await eraseRoom(key);
    },
  };
}
