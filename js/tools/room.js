import { t } from '../core/i18n.js?release=20261212-aeris-task45-local';
import { createMotionScope, motionDuration, MOTION } from "../core/motion.js?release=20261212-aeris-task45-local";
import { reconcileKeyedRows } from "../core/keyed-list.js?release=20261212-aeris-task45-local";
import { escapeHtml } from "../core/ui.js?release=20261212-aeris-task45-local";
import { iconSvg } from "./catalog.js?release=20261212-aeris-task45-local";
import { readRoomDraft, writeRoomDraft } from "./room-store.js?release=20261212-aeris-task45-local";
import { attachmentButton, mediaDialogs, fileBubble, mountRoomMedia } from "./room-media.js?release=20261212-aeris-task45-local";
import { createRoomClient } from "./room-client.js?release=20261212-aeris-task45-local";

const encryptedId = /^r38_[0-9a-f]{32}$/;
const statusText = { pending: "等待同步", sending: "正在发送", saved: "服务端已保存", failed: "发送失败" };
const clock = new Intl.DateTimeFormat("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
const remaining = (end) => {
  const seconds = Math.ceil((Date.parse(end) - Date.now()) / 1000);
  if (seconds <= 0) return "已过期";
  if (seconds < 60) return `剩余 ${seconds} 秒`;
  if (seconds <= 3600) return `剩余 ${Math.ceil(seconds / 60)} 分钟`;
  return `剩余 ${Math.floor(seconds / 3600)} 小时 ${Math.floor(seconds / 60) % 60} 分`;
};

function setupView(shareId) {
  const legacy = shareId && !encryptedId.test(shareId);
  return `<div class="chat-start">
    ${shareId ? "" : `<section class="temporary-card">
      <h3 data-msg="toolsUI.roomCreate">${escapeHtml(t('toolsUI.roomCreate'))}</h3>
      <label>${escapeHtml(t('toolsUI.roomName'))}<input id="roomTitle" maxlength="60" autocomplete="off" placeholder="${escapeHtml(t('toolsUI.roomTitle'))}" /></label>
      <label>${escapeHtml(t('toolsUI.author'))}<input id="roomAuthor" maxlength="30" autocomplete="off" placeholder="${escapeHtml(t('toolsUI.guest'))}" /></label>
      <div class="chat-pair">
        <label>${escapeHtml(t('toolsUI.validity'))}<input id="tempMinutes" data-config="minutes" type="number" min="1" max="10080" value="60" required /></label>
        <label>${escapeHtml(t('toolsUI.retention'))}<input id="roomMaxMessages" data-config="maxMessages" type="number" min="1" max="200" value="50" required /></label>
      </div>
      <label>${escapeHtml(t('toolsUI.password'))}<input id="tempPassword" type="password" maxlength="128" autocomplete="new-password" /></label>
      <label class="chat-option"><input id="roomSecure" type="checkbox" data-config="secure" /> ${escapeHtml(t('toolsUI.screen'))}</label>
      <small data-msg="toolsUI.screenHint">${escapeHtml(t('toolsUI.screenHint'))}</small>
      <button class="primary" id="createTempBtn" type="button" data-msg="toolsUI.encrypt">${escapeHtml(t('toolsUI.encrypt'))}</button>
    </section>`}
    <section class="${shareId ? "chat-join" : "temporary-card"}">
      <h3>${legacy ? "打开旧版留言" : shareId ? "加入端到端加密房间" : t('toolsUI.join')}</h3>
      ${shareId && !legacy ? '<p class="room-invite-note">加入时验证邀请，进入后显示剩余时间。浏览器无法阻止系统截图或录屏。</p>' : ""}
      ${shareId ? "" : `<label>${escapeHtml(t('toolsUI.invite'))}<input id="roomId" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="${escapeHtml(t('toolsUI.inviteHint'))}" /></label>`}
      ${legacy ? "" : `<label>${escapeHtml(t('toolsUI.author'))}<input id="joinRoomAuthor" maxlength="30" autocomplete="off" placeholder="${escapeHtml(t('toolsUI.guest'))}" /></label>`}
      <label>${escapeHtml(t('share.password'))}<input id="roomPassword" type="password" autocomplete="off" maxlength="128" /></label>
      <small>${legacy ? "旧版留言未端到端加密，仅支持读取和房主清空。" : t('toolsUI.joinHint')}</small>
      <button class="${shareId ? "primary" : "button-secondary"}" type="button" id="openRoomBtn">${legacy ? "查看留言" : t('toolsUI.reopen')}</button>
      <button id="discardLostRoomBtn" type="button" class="button-secondary" hidden>清除本机损坏的房间密钥</button>
      <button id="closeLostRoomBtn" type="button" class="button-ghost" hidden>房主丢失密钥，关闭房间</button>
      ${legacy ? '<button class="button-ghost" type="button" id="copyOldRoomDraftBtn" hidden>复制本机未提交的旧版草稿</button>' : ""}
      <div id="roomRecent" hidden><h4>本机最近加入</h4><div></div></div>
    </section>
  </div>
  <p role="status" class="chat-feedback" id="roomSetupStatus"></p>`;
}

const conversation = `<dialog id="roomChat" aria-labelledby="roomName" class="chat-window">
  <header>
    <button id="roomBackBtn" class="button-ghost" type="button" aria-label="返回，保留房间" data-msg="common.back">${escapeHtml(t('common.back'))}</button>
    <div class="chat-heading">
      <h2 id="roomName"></h2>
      <div><span id="roomExpires"></span> · <span id="roomSyncStatus" role="status"></span></div>
    </div>
    <button id="roomInviteBtn" type="button" class="button-secondary">邀请</button>
    <button id="roomInfoBtn" type="button" class="button-ghost" aria-label="房间信息与管理">${iconSvg("users")}<span></span></button>
  </header>
  <div class="chat-security"><span id="roomEncryption"></span><span id="roomProtection" role="status"></span></div>
  <div class="chat-stream">
    <div id="roomMessages" role="log" aria-label="房间消息" tabindex="0" aria-relevant="additions"></div>
    <button id="roomJumpBtn" type="button" class="button-secondary" hidden>新消息 ↓</button>
  </div>
  <div class="chat-bottom">
    <p class="chat-feedback" id="roomNotice" role="status"></p>
    <p class="chat-feedback" id="roomFeedback" role="status"></p>
    <div id="roomTransfers" hidden></div>
    <div class="chat-composer">
      ${attachmentButton}
      <textarea id="roomMessage" rows="1" autocomplete="off" spellcheck="false" aria-label="输入消息" placeholder="输入消息" maxlength="4000"></textarea>
      <button type="button" class="primary" id="postRoomBtn">发送</button>
    </div>
  </div>
</dialog>
<dialog class="chat-window" id="roomInfo" aria-labelledby="roomInfoTitle">
  <header><h2 id="roomInfoTitle">房间信息</h2><button id="closeRoomInfoBtn" type="button" class="button-ghost">返回</button></header>
  <div class="chat-settings">
    <div id="roomInfoBody">
      <div id="roomInvitePanel" hidden>
        <p id="roomInviteStatus"></p>
        <div id="roomActiveInvite">
          <label>邀请链接<input id="roomInviteLink" readonly autocomplete="off" spellcheck="false" /></label>
          <div class="chat-actions">
            <button class="primary" id="copyRoomLinkBtn" type="button">复制链接</button>
            <button class="button-secondary" id="revokeRoomBtn" type="button">撤销邀请</button>
          </div>
          <details id="roomQr"><summary>显示邀请二维码</summary><div></div></details>
        </div>
        <button class="button-secondary" id="newRoomInviteBtn" type="button">生成新邀请</button>
        <small>链接与二维码仅交给信任的人。如有密码，请另行发送。</small>
      </div>
      <div id="roomDetails">
        <p id="roomCapacity"></p><small id="roomCode"></small>
        <small id="roomFileLimit" hidden>每批最多 10 个附件，房间内最多 500 MiB 密文。访客上传也会使用房主的文件额度和每日次数。</small>
        <div id="roomCapture">
          <p id="roomCaptureStatus"></p>
          <small>保护无法阻止外部拍摄或收回对方已保存的内容。</small>
          <button class="button-secondary" id="roomSecureBtn" type="button"></button>
          <small><a href="/vendor/openpgp-NOTICE.txt" target="_blank" rel="noopener noreferrer">OpenPGP.js 许可与源码</a></small>
        </div>
        <section id="roomPeople">
          <h3>成员</h3>
          <small>显示名称可重复。通过其他可信渠道核对密钥指纹，确认对方身份。最近同步时间不代表已读。</small>
          <div id="roomMembers"></div>
        </section>
        <div class="chat-actions">
          <button class="button-secondary" id="clearRoomBtn" type="button">清空留言</button>
          <button class="button-secondary" id="leaveRoomBtn" type="button">退出房间</button>
          <button class="button-secondary" id="closeRoomBtn" type="button">关闭房间</button>
        </div>
      </div>
    </div>
    <div id="roomConfirm" hidden>
      <p id="roomConfirmText"></p>
      <fieldset id="roomReason" hidden>
        <legend>举报原因</legend>
        <label class="chat-option"><input type="radio" name="roomReason" value="spam" checked /> 垃圾消息</label>
        <label class="chat-option"><input type="radio" name="roomReason" value="abuse" /> 骚扰或滥用</label>
        <label class="chat-option"><input type="radio" name="roomReason" value="other" /> 其他</label>
      </fieldset>
      <div class="chat-actions">
        <button class="button-secondary" id="cancelRoomActionBtn" type="button">取消</button>
        <button class="primary" id="confirmRoomActionBtn" type="button">确认</button>
      </div>
    </div>
  </div>
  <p id="roomInfoFeedback" role="status" class="chat-feedback"></p>
</dialog>`;

function bubble(message, mine) {
  const invalid = message.status === "invalid";
  const failed = mine && message.status === "failed";
  const date = new Date(message.created_at);
  return `<article class="chat-bubble${mine ? " is-mine" : ""}" data-message-id="${escapeHtml(message.message_id)}" data-status="${escapeHtml(message.status)}">
    ${message.file ? fileBubble(message.file) : `<div class="chat-content" dir="auto">${invalid ? "无法验证或解密此消息" : escapeHtml(message.text)}</div>`}
    <footer>${!mine && !invalid ? `<strong dir="auto">${escapeHtml(message.name)}</strong>` : ""}
      <time datetime="${date.toISOString()}" title="${date.toLocaleString("zh-CN")}">${clock.format(date)}</time>
      ${mine && !invalid ? `<span>${statusText[message.status] || ""}</span>` : ""}
      ${failed ? '<button class="button-ghost" type="button">重试</button>' : ""}
    </footer>
  </article>`;
}

export function mountTemporaryRoom({ root, bridge, showQrCode, shareId = "" }) {
  const scope = createMotionScope();
  root.innerHTML = setupView(shareId) + conversation + mediaDialogs;
  const find = (id) => root.querySelector("#" + id);
  const chat = find("roomChat");
  const info = find("roomInfo");
  const messages = find("roomMessages");
  const editor = find("roomMessage");
  const create = find("createTempBtn");
  const open = find("openRoomBtn");
  const lost = find("closeLostRoomBtn");
  const discard = find("discardLostRoomBtn");
  let current, state, confirmAction, timer;
  const media = mountRoomMedia({ find, scope, client: () => current, feedback, enter });
  let following = true;
  let busy = false;
  let unread = 0;

  let draft, draftTimer;
  let draftWrites = Promise.resolve();

  async function restoreDraft() {
    const account = bridge.isAuthenticated() ? bridge.accountId() : "guest";
    const source = draft = { key: account + ":" + state.id, memberId: state.member_id };
    try {
      await draftWrites;
      const text = await readRoomDraft(source.key, source.memberId);
      if (source !== draft || source.edited || !text) return;
      editor.value = text;
      growEditor();
      feedback("已恢复本机加密草稿。");
    } catch {
      if (source === draft) feedback("本机草稿无法解密，请重新输入。", true);
    }
  }

  function saveDraft() {
    scope.clearTimeout(draftTimer);
    if (!draft?.dirty) return;
    const source = draft;
    const text = editor.value;
    source.dirty = false;
    draftWrites = draftWrites.then(() => writeRoomDraft(source.key, source.memberId, text)).catch(() => {
      if (source === draft) feedback("本机草稿未能保存。", true);
    });
  }

  function maskPrivateContent(hidden) {
    if (hidden) saveDraft();
    media.mask(hidden && Boolean(state?.secure));
    for (const dialog of [chat, info]) dialog.toggleAttribute("data-room-masked", hidden && Boolean(state?.secure));
  }
  scope.listen(document, "visibilitychange", () => maskPrivateContent(document.hidden));
  scope.listen(window, "pagehide", () => maskPrivateContent(true));
  scope.listen(window, "pageshow", () => maskPrivateContent(document.hidden));

  function enter(node) {
    const duration = motionDuration("fast");
    if (duration && node.animate && document.documentElement.dataset.p07Ui !== "disabled") {
      scope.trackAnimation(node.animate([{ opacity: 0.5, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration, easing: MOTION.easing }));
    }
  }

  function feedback(text, error = false) {
    const line = find(info.open ? "roomInfoFeedback" : chat.open ? "roomFeedback" : "roomSetupStatus");
    line.textContent = text;
    line.classList.toggle("is-error", error);
  }

  function clearInvite() {
    find("roomInviteLink").value = "";
    find("roomQr").open = false;
    find("roomQr").querySelector("div").replaceChildren();
  }

  function closeInfo() {
    info.close();
    clearInvite();
    confirmAction = null;
    find("roomConfirm").hidden = true;
    find("roomInfoBody").hidden = false;
    find("roomInfoFeedback").textContent = "";
    find("roomConfirmText").textContent = "";
  }

  function clearConversation() {
    media.clear();
    closeInfo();
    chat.close();
    saveDraft();
    draft = null;
    scope.clearTimeout(timer);
    editor.value = "";
    editor.style.removeProperty("height");
    find("roomName").textContent = "";
    find("roomCode").textContent = "";
    find("roomNotice").textContent = "";
    find("roomFeedback").textContent = "";
    find("roomJumpBtn").hidden = true;
    unread = 0;
    following = true;
    for (const container of [messages, find("roomMembers")]) reconcileKeyedRows(container, [], {});
    state = null;
  }

  function endSession() {
    const previous = current;
    current = null;
    // Close the top layer and remove decrypted content before releasing the native window.
    clearConversation();
    previous?.dispose();
  }

  function newClient() {
    const session = createRoomClient({ bridge, onTransfers: media.drawJobs, onChange(next) {
      if (session === current && !scope.disposed) showRoom(next);
    } });
    current = session;
    return session;
  }

  async function listRecent() {
    if (shareId) return;
    const session = current;
    find("roomRecent").hidden = true;
    try {
      const rooms = await session.recent();
      if (session !== current || scope.disposed) return;
      const recent = find("roomRecent");
      recent.hidden = !rooms.length;
      const list = recent.querySelector("div");
      list.replaceChildren();
      for (const room of rooms) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button-ghost";
        button.dataset.roomResume = room.id;
        button.textContent = `${room.title} · ${remaining(room.expires_at)}`;
        list.append(button);
      }
    } catch (error) {
      if (session === current) feedback(error.message, true);
    }
  }

  function returnToStart(message = "", error = false) {
    if (message) draft = null;
    endSession();
    newClient();
    feedback(message, error);
    void listRecent();
    open.focus({ preventScroll: true });
  }

  function back() {
    if (media.back()) return true;
    if (info.open) {
      if (confirmAction) cancelConfirmation();
      else closeInfo();
      return true;
    }
    if (!chat.open) return false;
    returnToStart();
    return true;
  }

  function updateClock() {
    scope.clearTimeout(timer);
    const left = Date.parse(state.expires_at) - Date.now();
    if (left <= 0) {
      returnToStart("房间已过期，已停止同步。", true);
      return;
    }
    find("roomExpires").textContent = remaining(state.expires_at);
    timer = scope.timeout(updateClock, Math.min(left, left < 60000 ? 1000 : 15000));
  }

  function clearUnread() {
    unread = 0;
    find("roomJumpBtn").hidden = true;
  }
  function scrollToEnd() {
    messages.scrollTop = messages.scrollHeight;
    following = true;
    clearUnread();
  }

  function updateMessages(items, memberId, labels) {
    // Messages are immutable once saved. Reconcile only status/order changes or new rows.
    const oldIds = new Set([...messages.children].map(node => node.dataset.messageId));
    const added = items.filter(item => !oldIds.has(item.message_id));
    const atBottom = following;
    const top = atBottom ? 0 : messages.getBoundingClientRect().top;
    const anchor = !atBottom && [...messages.children].find(node => node.getBoundingClientRect().bottom >= top);
    const before = anchor && anchor.getBoundingClientRect().top;
    reconcileKeyedRows(messages, items, {
      key: item => item.message_id,
      signature: item => item.status + ":" + item.created_at + ":" + labels.get(item.member_id),
      render: item => bubble({ ...item, name: labels.get(item.member_id) || item.name }, item.member_id === memberId),
      empty: `<p class="chat-empty">${state.legacy ? "暂无旧版留言" : "还没有消息"}</p>`,
    });
    if (atBottom) {
      scrollToEnd();
      if (added.length && items.length) enter(messages.lastElementChild);
    } else {
      if (anchor?.isConnected) messages.scrollTop += anchor.getBoundingClientRect().top - before;
      unread += added.filter(item => item.member_id !== memberId).length;
      if (unread) {
        find("roomJumpBtn").hidden = false;
        find("roomJumpBtn").textContent = `${unread} 条新消息 ↓`;
      }
    }
  }

  function protection() {
    if (!state.secure) return "未请求截图保护";
    return state.protected ? "系统截图与录屏保护已开启" : "此设备不支持系统级截图保护。";
  }

  function updateInfo() {
    const people = state.members.filter(member => !member.removed);
    const isOwner = state.owner;
    const legacy = state.legacy;
    find("roomCapacity").textContent = `${bridge.formatDate(state.expires_at)} 到期 · 最多保留 ${state.max_messages} 条消息`;
    find("roomCode").textContent = `房间 ID · ${state.id}`;
    find("roomCapture").hidden = legacy;
    find("roomCaptureStatus").textContent = state.secure ? `房主已请求保护。${protection()}` : protection();
    find("roomSecureBtn").hidden = !isOwner;
    find("roomSecureBtn").textContent = state.secure ? "关闭截图保护" : "开启截图保护";
    find("clearRoomBtn").hidden = legacy ? !bridge.isAuthenticated() : !isOwner;
    find("closeRoomBtn").hidden = !isOwner;
    find("leaveRoomBtn").hidden = isOwner || legacy;
    find("roomPeople").hidden = legacy;
    if (!find("roomInvitePanel").hidden) {
      if (find("roomInviteLink").value !== state.inviteLink) clearInvite();
      if (state.inviteLink) find("roomInviteLink").value = state.inviteLink;
      find("roomActiveInvite").hidden = !state.inviteLink;
      find("newRoomInviteBtn").hidden = Boolean(state.inviteLink);
      find("roomInviteStatus").textContent = state.inviteLink ? `邀请有效至 ${bridge.formatDate(state.expires_at)}，撤销后立即失效。` : "当前没有可用的邀请链接。";
    }
    const list = find("roomMembers");
    reconcileKeyedRows(list, people, {
      key: member => member.member_id,
      render(member) {
        const self = member.member_id === state.member_id;
        const id = escapeHtml(member.member_id);
        return `<div class="chat-person">
          <div><strong dir="auto">${escapeHtml(member.displayName)}</strong>${member.member_id === state.owner_id ? " · 房主" : ""}${self ? "（我）" : ""}<small></small>
            ${!member.verified ? '<p class="chat-feedback is-error">设备签名验证失败</p>' :
              `<details><summary>密钥指纹</summary><code>${escapeHtml(member.fingerprint)}</code></details>`}
          </div>
          ${self ? "" : `<div class="chat-actions">
            <button type="button" class="button-ghost" data-room-report="${id}">举报</button>
            ${isOwner ? `<button type="button" class="button-secondary" data-room-remove="${id}">移除</button>` : ""}
          </div>`}
        </div>`;
      },
    });
    people.forEach((member, index) => {
      list.children[index].querySelector("small").textContent = member.last_seen ? `最近同步 ${bridge.formatDate(member.last_seen)}` : "尚无同步记录";
    });
  }

  function showRoom(next) {
    if (next.connection === "closed") {
      returnToStart(next.notice || "房间已关闭。", true);
      return;
    }
    if (!next.id) {
      feedback(next.notice || "正在连接…");
      return;
    }
    state = next;
    const counts = new Map();
    for (const { name } of state.members) counts.set(name, (counts.get(name) || 0) + 1);
    const labels = new Map();
    for (const member of state.members) {
      member.displayName = counts.get(member.name) > 1 ? member.name + " · " + (member.verified ? member.fingerprint : member.member_id).slice(0, 8) : member.name;
      labels.set(member.member_id, member.displayName);
    }
    updateClock();
    if (!state) return;
    find("roomName").textContent = state.title || "临时聊天";
    find("roomInviteBtn").hidden = !state.owner;
    find("roomFileLimit").hidden = !state.files;
    const people = state.members.filter(m => !m.removed);
    find("roomInfoBtn").querySelector("span").textContent = state.legacy ? "信息" : people.length;
    find("roomInfoBtn").setAttribute("aria-label", state.legacy ? "房间信息" : "房间信息与管理，共 " + people.length + " 名成员");
    find("postRoomBtn").disabled = people.some(member => !member.verified);
    const connection = state.legacy ? "只读" : ({
      online: "已连接", offline: navigator.onLine ? "重连中…" : "离线 · 联网后重试", connecting: "连接中…",
    })[state.connection];
    if (find("roomSyncStatus").textContent !== connection) find("roomSyncStatus").textContent = connection;
    const capture = state.legacy ? "" : protection();
    if (find("roomProtection").textContent !== capture) find("roomProtection").textContent = capture;
    find("roomProtection").classList.toggle("is-warning", state.secure && !state.protected);
    if (find("roomNotice").textContent !== state.notice) find("roomNotice").textContent = state.notice || "";
    editor.parentElement.hidden = Boolean(state.legacy);
    maskPrivateContent(document.hidden);
    if (!chat.open) {
      for (const field of root.querySelectorAll("input[type=password]")) field.value = "";
      if (find("roomId")) find("roomId").value = state.id;
      lost.hidden = discard.hidden = true;
      find("roomEncryption").innerHTML = state.legacy ? "旧版消息未端到端加密" : iconSvg("password") + "端到端加密";
      chat.showModal();
      enter(chat);
      if (!state.legacy) void restoreDraft();
    }
    updateMessages(state.messages, state.member_id, labels);
    media.update(state);
    if (info.open) updateInfo();
  }

  async function readLegacy(id, password) {
    const session = current;
    const { room } = await bridge.publicApi("/api/share/room/read", { id, password }, { timeoutMs: 12000 });
    if (session !== current) return;
    showRoom({
      ...room, title: "旧版留言", legacy: true, owner: false, members: [],
      messages: room.messages.map(item => ({
        message_id: item.id, member_id: "legacy", created_at: item.created_at, name: item.author, text: item.message, status: "saved",
      })),
    });
  }

  async function connect(mode, input = "") {
    if (busy || chat.open) return;
    if (mode === "create" && (!find("tempMinutes").reportValidity() || !find("roomMaxMessages").reportValidity())) return;
    busy = true;
    open.disabled = true;
    if (create) create.disabled = true;
    lost.hidden = discard.hidden = true;
    feedback(mode === "create" ? "正在创建房间…" : "正在连接房间…");
    const trigger = mode === "create" ? create : open;
    const label = trigger.textContent;
    trigger.textContent = mode === "create" ? "创建中…" : "连接中…";
    const session = current;
    try {
      if (mode === "create") {
        await session.create({
          title: find("roomTitle").value.trim() || "临时聊天",
          name: find("roomAuthor").value.trim() || "访客",
          password: find("tempPassword").value,
          minutes: find("tempMinutes").valueAsNumber,
          max_messages: find("roomMaxMessages").valueAsNumber,
          secure: find("roomSecure").checked,
        });
      } else if (mode === "resume" || (!shareId && encryptedId.test(input))) {
        await session.resume(input);
      } else if (!encryptedId.test(input) && /^[a-zA-Z0-9_-]+$/.test(input)) {
        await readLegacy(input, find("roomPassword").value);
      } else {
        await session.join({ link: input, password: find("roomPassword").value, name: find("joinRoomAuthor").value.trim() || "访客" });
      }
      if (current === session) find("roomSetupStatus").textContent = "";
    } catch (error) {
      if (session !== current) return;
      if (shareId && ["invite_invalid","invite_revoked","room_closed","room_expired","room_not_found"].includes(error.code)) {
        find("roomPassword").value = "";
        open.closest(".chat-join").hidden = true;
        feedback(error.code === "invite_revoked" ? error.message : error.message + "。请联系房主。", true);
      } else feedback(error.message, true);
      if (mode === "create" || mode === "join") void listRecent();
      if (error.code === "room_key_lost" && encryptedId.test(error.roomId)) {
        discard.dataset.id = error.roomId;
        discard.hidden = false;
      }
      const id = error.roomId || input;
      if (encryptedId.test(id) && bridge.isAuthenticated() && ["room_key_lost", "room_key_missing"].includes(error.code)) {
        lost.dataset.id = id;
        lost.hidden = false;
      }
    } finally {
      busy = false;
      trigger.textContent = label;
      open.disabled = false;
      if (create) create.disabled = false;
    }
  }

  const copyOldDraft = find("copyOldRoomDraftBtn");
  if (copyOldDraft && !bridge.isAuthenticated()) {
    const localDraft = () => {
      if (bridge.isAuthenticated()) return;
      const entry = bridge.offlineDrafts.get("guest", "room:share:" + shareId);
      if (entry?.kind === "temporary_room" && typeof entry.data?.message === "string") return entry.data.message;
    };
    copyOldDraft.hidden = !localDraft();
    scope.listen(copyOldDraft, "click", async () => {
      const text = localDraft();
      if (!text) { copyOldDraft.hidden = true; return; }
      const copied = await bridge.copyText(text);
      if (!scope.disposed) feedback(copied ? "旧版草稿已复制。" : "复制失败，请重试。", !copied);
    });
  }

  scope.listen(create, "click", () => void connect("create"));
  scope.listen(open, "click", () => {
    const input = shareId || find("roomId").value.trim();
    if (!input) return feedback("请先输入邀请链接或房间 ID。", true);
    void connect("join", input);
  });
  scope.listen(find("roomId"), "input", () => { lost.hidden = discard.hidden = true; });
  scope.listen(find("roomRecent"), "click", event => {
    const target = event.target.closest("[data-room-resume]");
    if (target) void connect("resume", target.dataset.roomResume);
  });

  function showInfo(invite) {
    find("roomInvitePanel").hidden = !invite;
    find("roomDetails").hidden = invite;
    find("roomInfoTitle").textContent = invite ? "邀请成员" : "房间信息";
    updateInfo();
    info.showModal();
    enter(info);
  }

  function confirm(prompt, label, action, success = "", report = false) {
    confirmAction = { action, success };
    find("roomInfoBody").hidden = true;
    find("roomReason").hidden = !report;
    find("roomConfirm").hidden = false;
    find("roomConfirmText").textContent = prompt;
    find("confirmRoomActionBtn").textContent = label;
    find("roomInfoFeedback").textContent = "";
    if (!info.open) info.showModal();
    find("cancelRoomActionBtn").focus({ preventScroll: true });
  }

  function cancelConfirmation() {
    if (!chat.open) return closeInfo();
    find("roomConfirm").hidden = true;
    find("roomInfoBody").hidden = false;
    confirmAction = null;
    feedback("");
    find("closeRoomInfoBtn").focus();
  }

  async function execute(button, action, message) {
    const session = current;
    button.disabled = true;
    feedback("正在处理…");
    try {
      await action();
      if (session !== current) return;
      if (confirmAction?.action === action) cancelConfirmation();
      feedback(message);
    } catch (error) {
      if (session === current) feedback(error.message, true);
    } finally {
      button.disabled = false;
    }
  }

  scope.listen(discard, "click", () => {
    find("roomInfoTitle").textContent = "清除本机房间密钥";
    const id = discard.dataset.id;
    confirm("清除后，本机将失去该房间的历史消息、草稿和待发消息，无法恢复。需要新的邀请链接才能重新加入。", "确认清除", async () => {
      await current.discardLost(id);
      discard.hidden = true;
      await listRecent();
    }, "本机损坏的密钥已清除，请向房主索取新的邀请链接。");
  });
  scope.listen(lost, "click", () => {
    find("roomInfoTitle").textContent = "房主关闭房间";
    const id = lost.dataset.id;
    confirm(`关闭 ${id} 后，所有人都将失去访问权。此操作无法撤销。`, "确认关闭", async () => {
      await current.closeLost(id);
      lost.hidden = discard.hidden = true;
      await listRecent();
    }, "房间已关闭。");
  });
  scope.listen(find("confirmRoomActionBtn"), "click", event => {
    if (confirmAction) void execute(event.currentTarget, confirmAction.action, confirmAction.success);
  });
  scope.listen(find("cancelRoomActionBtn"), "click", cancelConfirmation);
  scope.listen(find("roomBackBtn"), "click", back);
  scope.listen(find("closeRoomInfoBtn"), "click", back);
  for (const dialog of [info, chat]) {
    scope.listen(dialog, "cancel", event => { event.preventDefault(); back(); });
  }
  scope.listen(find("roomInfoBtn"), "click", () => showInfo(false));
  scope.listen(find("roomInviteBtn"), "click", () => showInfo(true));
  scope.listen(find("copyRoomLinkBtn"), "click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    const session = current;
    try {
      const copied = await bridge.copyText(find("roomInviteLink").value);
      if (session !== current || !info.open) return;
      if (!copied) {
        find("roomInviteLink").select();
        feedback("未能自动复制，请手动复制已选中的链接。", true);
      } else feedback("邀请链接已复制。");
    } catch {
      if (session === current && info.open) feedback("复制失败，请手动复制邀请链接。", true);
    } finally {
      button.disabled = false;
    }
  });
  scope.listen(find("roomQr"), "toggle", event => {
    const target = event.currentTarget.querySelector("div");
    target.replaceChildren();
    if (event.currentTarget.open && state?.inviteLink) {
      showQrCode(target, state.inviteLink);
      target.append("二维码包含完整邀请链接，请仅发给受邀人。");
    }
  });
  scope.listen(find("roomSecureBtn"), "click", event => {
    void execute(event.currentTarget, () => current.manage("secure", !state.secure), "已更新截图保护设置。");
  });
  scope.listen(find("newRoomInviteBtn"), "click", event => {
    void execute(event.currentTarget, () => current.manage("invite"), "新邀请已生成。");
  });
  scope.listen(find("revokeRoomBtn"), "click", () => {
    confirm("撤销后，旧链接和二维码立即失效。现有成员仍可访问。", "撤销邀请", () => current.manage("revoke"), "旧邀请已撤销。");
  });
  scope.listen(find("clearRoomBtn"), "click", () => {
    confirm("清空后，所有成员都无法再从服务器获取这些留言。已另存的副本无法收回。", "清空留言", async () => {
      if (!state.legacy) return current.manage("clear");
      const session = current;
      await bridge.api("/api/temporary/room/clear", { id: state.id });
      if (session === current) showRoom({ ...state, messages: [] });
    }, "房间已清空。");
  });
  scope.listen(find("closeRoomBtn"), "click", () => {
    confirm("房间关闭后所有成员都无法访问。此操作无法撤销。", "关闭房间", () => current.manage("close"));
  });
  scope.listen(find("leaveRoomBtn"), "click", () => {
    confirm("退出将删除本机房间密钥和待发消息。再次加入需要新邀请，不能恢复历史消息。", "退出房间", () => current.manage("leave"));
  });
  scope.listen(find("roomMembers"), "click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const id = button.dataset.roomRemove || button.dataset.roomReport;
    const member = state.members.find(item => item.member_id === id);
    if (button.dataset.roomRemove) {
      confirm(`移除“${member.displayName}”后，该设备将无法获取后续消息。已保存的消息无法收回。`, "移除成员", () => current.manage("remove", id), "成员已移除，旧邀请已失效。");
    } else {
      confirm(`举报“${member.displayName}”时仅提交成员标识与原因，不提交聊天正文。`, "提交举报",
        () => current.report(id, find("roomReason").querySelector(":checked").value), "举报已提交。", true);
    }
  });

  scope.listen(messages, "scroll", () => {
    following = messages.scrollTop + messages.clientHeight >= messages.scrollHeight - 32;
    if (following) clearUnread();
  }, { passive: true });
  scope.listen(messages, "click", event => {
    const button = event.target.closest("button");
    if (!button || button.hasAttribute("data-open-file")) return;
    if (find("postRoomBtn").disabled) return feedback("成员设备尚未通过验证，暂时不能重试。", true);
    void execute(button, () => current.retry(button.closest("article").dataset.messageId), "已请求重试。");
  });
  scope.listen(find("roomJumpBtn"), "click", scrollToEnd);
  const resize = new ResizeObserver(() => {
    if (!chat.open) return;
    chat.toggleAttribute("data-short", chat.clientHeight < 240);
    if (following) scrollToEnd();
  });
  resize.observe(chat);
  resize.observe(messages);
  scope.add(() => resize.disconnect());

  function growEditor() {
    editor.style.height = "auto";
    editor.style.height = (editor.scrollHeight + 2) + "px";
  }
  async function send() {
    const text = editor.value.trim();
    if (!draft || !text || find("postRoomBtn").disabled) return editor.focus();
    if (new TextEncoder().encode(text).length > 4096) {
      feedback("消息超过 4096 字节，请分段发送。", true);
      return;
    }
    const session = current;
    feedback("");
    draft.edited = draft.dirty = true;
    editor.value = "";
    growEditor();
    try {
      await session.send(text);
      if (session === current) saveDraft();
    } catch (error) {
      if (session !== current) return;
      if (!editor.value && !state.messages.some(item => item.status === "failed" && item.text === text)) {
        editor.value = text;
        growEditor();
      }
      saveDraft();
      feedback("发送失败，请检查房间状态后重试。", true);
    }
  }
  scope.listen(editor, "input", () => {
    growEditor();
    if (!draft) return;
    draft.edited = draft.dirty = true;
    scope.clearTimeout(draftTimer);
    draftTimer = scope.timeout(saveDraft, 250);
  });
  scope.listen(editor, "keydown", event => {
    if (event.key !== "Enter" || event.isComposing || event.keyCode === 229 || event.shiftKey) return;
    if (event.ctrlKey || event.metaKey || matchMedia("(pointer: fine)").matches) {
      event.preventDefault();
      void send();
    }
  });
  scope.listen(find("postRoomBtn"), "pointerdown", event => {
    if (document.activeElement === editor) event.preventDefault();
  });
  scope.listen(find("postRoomBtn"), "click", () => void send());

  function dispose() {
    scope.dispose();
    endSession();
    root.replaceChildren();
  }
  newClient();
  void listRecent();
  return { back, dispose };
}
