import { translate } from '../core/locale.js?release=20261221-aeris-v70-accounts';
import { t as commonText } from '../core/i18n.js?release=20261221-aeris-v70-accounts';
export const mediaCopy = {
  'pause': ["暂停","Pause","一時停止"],
  'resume': ["继续","Resume","再開"],
  'add': ["添加附件","Attach","添付"],
  'photos': ["图片与视频","Photos and videos","写真と動画"],
  'files': ["普通文件","Files","ファイル"],
  'title': ["发送附件","Send attachments","添付ファイルを送信"],
  'addFile': ["添加文件","Add files","ファイルを追加"],
  'caption': ["附件说明","Attachment caption","添付ファイルの説明"],
  'optional': ["添加说明（可选）","Add an optional caption","説明を追加（任意）"],
  'send': ["发送","Send","送信"],
  'exit': ["退出查看","Close viewer","ビューアを閉じる"],
  'save': ["保存","Save","保存"],
  'prev': ["上一个","Previous","前へ"],
  'next': ["下一个","Next","次へ"],
  'zoom': ["放大","Zoom in","拡大"],
  'invalid': ["文件头与扩展名不符","File header does not match the extension.","ファイルのヘッダーと拡張子が一致しません"],
  'count': ["发送 {count} 个附件","Send attachments ({count})","添付ファイルを{count}件送信"],
  'remove': ["移除 {name}","Remove {name}","{name}を削除"],
  'limit': ["一次最多选择 10 个文件。","Select up to 10 files at once.","一度に選択できるファイルは10件までです。"],
  'size': ["每个文件应为 1 字节至 128 MiB。","Each file must be between 1 byte and 128 MiB.","ファイルのサイズは1バイト以上128 MiB以下にしてください。"],
  'hint': ["发送方需保持在线，刷新后需重选文件","Stay online while sharing. Reselect files after a reload.","送信中は接続を維持してください。更新後はファイルの再選択が必要です。"],
  'long': ["说明最多为 1024 字节","Captions can be up to 1024 bytes.","説明は1024バイトまでです"],
  'cancel': ["取消上传","Cancel upload","アップロードをキャンセル"],
  'reselect': [" · 刷新后需重选"," · Select again after reloading","・再読み込み後に再選択"],
  'stop': ["取消下载","Cancel download","ダウンロードをキャンセル"],
  'fetch': ["正在请求密文","Requesting encrypted data","暗号化データを取得中"],
  'signed': [" · 已验签，未扫描文件内容。请仅打开可信文件。"," · Signature verified. File contents have not been scanned. Open only files you trust.","・署名は確認済みですが、ファイルの内容はスキャンしていません。信頼できるファイルのみ開いてください。"],
  'noPreview': ["此设备无法预览，请保存后使用合适的应用打开。","Preview unavailable on this device. Save the file and open it in a compatible app.","この端末ではプレビューできません。保存して対応するアプリで開いてください。"],
  'error': ["附件无法解密或验证","Could not decrypt or verify the attachment.","添付ファイルを復号または検証できません"],
  'restore': ["还原","Reset zoom","元の大きさに戻す"],
  'upgrade': ["请更新应用后保存","Update the app before saving.","アプリを更新してから保存してください"],
  'failed': ["保存失败","Save failed","保存できませんでした"],
  'saved': ["已保存","Saved","保存しました"],
  'cancelled': ["已取消","Cancelled","キャンセルしました"],
};
const ui = (id, params) => id.startsWith('media.')
  ? translate(mediaCopy, id.slice(6), params) : commonText(id,params);
import { isThewyjAndroidApp } from "../core/session.js?release=20261221-aeris-v70-accounts";
import { escapeHtml } from "../core/ui.js?release=20261221-aeris-v70-accounts";
import { iconSvg } from "./catalog.js?release=20261221-aeris-v70-accounts";
import { reconcileKeyedRows } from "../core/keyed-list.js?release=20261221-aeris-v70-accounts";

const icon = path => `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const paperclip = icon("M8 13.5 15.5 6a2 2 0 0 1 3 3l-9 9a4 4 0 1 1-6-6L13 2.5a6 6 0 0 1 8.5 8.5L12 20.5");
const sheet = icon("M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4");
const arrow = icon("M12 3v13m-5-5 5 5 5-5M5 19v2h14v-2");
const cross = icon("m6 6 12 12M6 18 18 6");
const ring = '<svg class="room-ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" pathLength="100"/></svg>';
const humanSize = size => size < 1024 ? size + " B" : size < 1048576 ? (size / 1024).toFixed(1) + " KiB" : (size / 1048576).toFixed(2) + " MiB";
const label = f => `<span class="room-label"><b dir="auto">${escapeHtml(f.name)}</b><small>${humanSize(f.size)}</small></span>`;
const preview = thumb => thumb ? `<img loading="lazy" decoding="async" alt="" src="data:image/jpeg;base64,${thumb}">` : sheet;
const video = /\.(mp4|m4v|webm)$/i;

export const attachmentButton = () => `<div class="room-attach">
  <button id="roomAttach" class="button-ghost" type="button" aria-label="${escapeHtml(ui('media.add'))}" data-msg="aria-label=media.add" aria-controls="roomAttachMenu" aria-expanded="false">${paperclip}</button>
  <div id="roomAttachMenu" hidden>
    <button type="button" class="button-ghost" data-pick="roomPhotos">${iconSvg("image")}<span data-msg="media.photos">${escapeHtml(ui('media.photos'))}</span></button>
    <button type="button" class="button-ghost" data-pick="roomFiles">${sheet}<span data-msg="media.files">${escapeHtml(ui('media.files'))}</span></button>
  </div>
  <input type="file" id="roomPhotos" accept="image/*,video/*" multiple hidden>
  <input type="file" id="roomFiles" multiple hidden>
</div>`;

export const mediaDialogs = () => `
<dialog id="roomReview" class="chat-window" aria-labelledby="roomReviewTitle">
  <header><h2 id="roomReviewTitle" data-msg="media.title">${escapeHtml(ui('media.title'))}</h2><button type="button" id="roomAdd" class="button-ghost" data-msg="media.addFile">${escapeHtml(ui('media.addFile'))}</button></header>
  <div id="roomSelection"></div>
  <input type="file" id="roomExtraFiles" multiple hidden>
  <div class="room-review-end">
    <textarea id="roomCaption" aria-label="${escapeHtml(ui('media.caption'))}" data-msg="aria-label=media.caption placeholder=media.optional" rows="2" placeholder="${escapeHtml(ui('media.optional'))}" maxlength="1024"></textarea>
    <small id="roomSelectionNotice" role="status"></small>
    <div class="chat-actions"><button id="roomCancelFiles" type="button" class="button-secondary" data-msg="common.cancel">${escapeHtml(ui('common.cancel'))}</button>
      <button id="roomSubmitFiles" type="button" class="primary" data-msg="media.send">${escapeHtml(ui('media.send'))}</button></div>
  </div>
</dialog>
<dialog id="roomViewer" class="chat-window" aria-labelledby="roomViewName">
  <header><button id="roomExitMedia" class="button-ghost" aria-label="${escapeHtml(ui('media.exit'))}" data-msg="aria-label=media.exit" type="button">${cross}</button>
    <h2 id="roomViewName" dir="auto"></h2>
    <button class="button-ghost" id="roomSave" type="button">${arrow}<span data-msg="media.save">${escapeHtml(ui('media.save'))}</span></button></header>
  <div id="roomStage"></div>
  <div class="room-view-controls">
    <button class="button-ghost" id="roomPrev" aria-label="${escapeHtml(ui('media.prev'))}" data-msg="aria-label=media.prev" type="button">${icon("m15 5-7 7 7 7")}</button>
    <span id="roomPosition"></span>
    <button class="button-ghost" id="roomNext" aria-label="${escapeHtml(ui('media.next'))}" data-msg="aria-label=media.next" type="button">${icon("m9 5 7 7-7 7")}</button>
    <span role="status" id="roomSaveStatus"></span>
    <button class="button-ghost" id="roomZoom" type="button" data-msg="media.zoom">${escapeHtml(ui('media.zoom'))}</button>
  </div>
</dialog>`;

export function fileBubble(file) {
  const cover = file.thumb ? `<span class="room-cover">${preview(file.thumb)}${video.test(file.name) ? '<i>▶</i>' : ""}</span>` : "";
  return `<div class="chat-content room-file">
    <button type="button" class="button-ghost" data-open-file>${cover}
      <span class="room-file-row"><span class="room-action">${ring}${arrow}</span>${label(file)}</span>
    </button>${file.caption ? `<div dir="auto">${escapeHtml(file.caption)}</div>` : ""}
    <small role="status"></small></div>`;
}

// Only allow recognized passive media. Declared MIME never chooses a renderer.
// Everything else (including PDF, HTML, SVG and scripts) is save-only.
async function inspect(blob, file) {
  const b = new Uint8Array(await blob.slice(0, 64).arrayBuffer());
  const prefix = (...bytes) => bytes.every((v,i) => b[i] === v);
  const str = (i,n) => String.fromCharCode(...b.slice(i,i+n));
  const ext = file.name.toLowerCase().split(".").pop();
  const jpg = ["image/jpeg", prefix(255,216,255)];
  const mp4 = ["video/mp4", str(4,4) === "ftyp"];
  const rules = {
    jpg, jpeg: jpg, png: ["image/png",prefix(137,80,78,71,13,10,26,10)],
    gif: ["image/gif",["GIF87a","GIF89a"].includes(str(0,6))],
    webp: ["image/webp",str(0,4) === "RIFF" && str(8,4) === "WEBP"],
    mp4, m4v: mp4, webm: ["video/webm",prefix(26,69,223,163)],
    wav: ["audio/wav", str(0,4) === "RIFF" && str(8,4) === "WAVE"],
    ogg: ["audio/ogg",str(0,4) === "OggS"],
    mp3: ["audio/mpeg",str(0,3) === "ID3" || (b[0] === 255 && (b[1] & 224) === 224)],
    pdf: ["", str(0,5) === "%PDF-"],
    zip: ["", prefix(80,75,3,4) || prefix(80,75,5,6) || prefix(80,75,7,8)],
  };
  if (!Object.hasOwn(rules, ext) || !file.name.includes(".")) return "";
  const [mime, valid] = rules[ext];
  if (!valid) throw new Error(ui('media.invalid'));
  const type = file.type.split(";")[0].toLowerCase();
  if (type && type !== "application/octet-stream" && type !== mime && !(ext === "m4v" && type === "video/x-m4v")) return "";
  return mime;
}

async function thumbnail(file, mime) {
  if (!/^(image|video)\//.test(mime)) return "";
  const movie = mime.startsWith("video");
  const el = document.createElement(movie ? "video" : "img");
  const url = URL.createObjectURL(file.slice(0, file.size, mime));
  let timer;
  try {
    await new Promise((resolve, reject) => {
      timer = setTimeout(reject, 5000);
      if (movie) {
        el.onloadeddata = () => {
          if (!Number.isFinite(el.duration) || el.duration <= 0) return resolve();
          el.onseeked = resolve;
          el.currentTime = Math.min(.25, el.duration / 2);
        };
      } else el.onload = resolve;
      el.onerror = reject;
      el.muted = true;
      el.src = url;
    });
    const w = el.videoWidth || el.naturalWidth, h = el.videoHeight || el.naturalHeight;
    const ratio = Math.min(1, 300 / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    canvas.getContext("2d").drawImage(el, 0, 0, canvas.width, canvas.height);
    for (const quality of [.78,.53,.32]) {
      const thumb = canvas.toDataURL("image/jpeg", quality).split(",")[1];
      if (thumb.length <= 12000) return thumb;
    }
    return "";
  } catch {
    // A codec or frame may not be locally available. Keep original bytes.
    return "";
  } finally {
    clearTimeout(timer);
    el.removeAttribute("src");
    if (movie) el.load();
    URL.revokeObjectURL(url);
  }
}

export function mountRoomMedia({ find, scope, client, feedback, enter }) {
  const chat = find("roomChat"), messages = find("roomMessages"), menu = find("roomAttachMenu");
  const review = find("roomReview"), selection = find("roomSelection"), caption = find("roomCaption");
  const viewer = find("roomViewer"), stage = find("roomStage"), jobs = find("roomTransfers");
  const attach = find("roomAttach"), submit = find("roomSubmitFiles");
  let selected = [], items = [], active, link, generation = 0;
  const click = (id, fn) => scope.listen(find(id), "click", fn);
  function toggleMenu(show) {
    menu.hidden = !show;
    attach.setAttribute("aria-expanded", String(show));
    if (show) { enter(menu); menu.querySelector("button").focus(); }
  }
  function closeReview() {
    generation++;
    review.close();
    selected = [];
    selection.replaceChildren();
    caption.value = "";
    find("roomSelectionNotice").textContent = "";
  }
  function renderSelection() {
    find("roomReviewTitle").textContent = ui('media.count',{count:selected.length});
    selection.innerHTML = selected.map(({file, thumb, error}, i) =>
      `<div class="room-file-row">${preview(thumb)}${label(file)}<button type="button" class="button-ghost" data-remove="${i}" aria-label="${escapeHtml(ui('media.remove',{name:file.name}))}">${cross}</button>${error ? `<small>${escapeHtml(error)}</small>` : ""}</div>`).join("");
    submit.disabled = !selected.length || selected.some(item => !item.checked || item.error);
  }
  let processing = Promise.resolve();
  function add(files) {
    toggleMenu(false);
    if (!files.length || attach.disabled) return;
    const warning = message => review.open ? find("roomSelectionNotice").textContent = message : feedback(message, true);
    if (selected.length + files.length > 10) return warning(ui('media.limit'));
    if (files.some(f => !f.size || f.size > 128 * 1048576)) return warning(ui('media.size'));
    const version = generation;
    for (const file of files) {
      const item = { file, thumb: "" };
      selected.push(item);
      processing = processing.then(async () => {
        if (version !== generation || !selected.includes(item)) return;
        try { item.thumb = await thumbnail(file, await inspect(file, file)); }
        catch (error) { item.error = error.message; }
        item.checked = true;
        if (version === generation) renderSelection();
      });
    }
    find("roomSelectionNotice").textContent = ui('media.hint');
    renderSelection();
    if (!review.open) { review.showModal(); enter(review); }
  }
  click("roomAttach", () => toggleMenu(menu.hidden));
  scope.listen(chat, "pointerdown", e => { if (!e.target.closest(".room-attach")) toggleMenu(false); });
  scope.listen(menu, "click", event => {
    const id = event.target.closest("[data-pick]")?.dataset.pick;
    if (id) { toggleMenu(false); find(id).click(); }
  });
  for (const id of ["roomPhotos","roomFiles","roomExtraFiles"]) scope.listen(find(id), "change", event => {
    add(Array.from(event.target.files));
    event.target.value = "";
  });
  click("roomAdd", () => find("roomExtraFiles").click());
  click("roomCancelFiles", closeReview);
  scope.listen(review, "cancel", e => { e.preventDefault(); closeReview(); });
  scope.listen(selection, "click", event => {
    const remove = event.target.closest("[data-remove]");
    if (!remove) return;
    selected.splice(Number(remove.dataset.remove), 1);
    if (selected.length) renderSelection();
    else closeReview();
  });
  click("roomSubmitFiles", () => {
    try {
      if (new TextEncoder().encode(caption.value).length > 1024) throw new Error(ui('media.long'));
      client().queueFiles(selected, caption.value.trim());
      closeReview();
    } catch (error) { find("roomSelectionNotice").textContent = error.message; }
  });
  for (const dialog of [chat,review]) {
    scope.listen(dialog, "dragover", e => {
      if (!e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      dialog.toggleAttribute("data-dropping", true);
    });
    scope.listen(dialog, "dragleave", e => { if (!dialog.contains(e.relatedTarget)) dialog.removeAttribute("data-dropping"); });
    scope.listen(dialog, "drop", e => {
      e.preventDefault();
      dialog.removeAttribute("data-dropping");
      add(Array.from(e.dataTransfer.files));
    });
    scope.listen(dialog, "paste", e => {
      const files = Array.from(e.clipboardData?.files || []).filter(f => f.type.startsWith("image/"));
      if (files.length) { e.preventDefault(); add(files); }
    });
  }
  function drawJobs(rows) {
    reconcileKeyedRows(jobs, rows, {
      key: j => j.id, signature: j => [j.name, j.retry, j.publishing].join(":"),
      render: j => `<div class="room-file-row"><span class="room-action">${ring}${iconSvg("transfer")}</span>
        <span class="room-label"><b dir="auto">${escapeHtml(j.name)}</b><small></small></span>
        ${j.retry ? `<button type="button" class="button-ghost" data-retry>${escapeHtml(ui('common.retry'))}</button>` : ""}
        <button type="button" class="button-ghost" data-cancel aria-label="${escapeHtml(ui('media.cancel'))}" ${j.publishing ? "disabled" : ""}>${cross}</button></div>`,
    });
    rows.forEach((job, i) => {
      const el = jobs.children[i];
      el.querySelector("small").textContent = job.phase + (job.progress ? " " + Math.floor(job.progress * 100) + "%" : "") +
        (job.temporary ? ui('media.reselect') : "");
      el.querySelector("circle").setAttribute("stroke-dashoffset", 100 - (job.progress || 0) * 100);
    });
    jobs.hidden = !rows.length;
  }
  scope.listen(jobs, "click", event => {
    const btn = event.target.closest("button");
    if (!btn) return;
    const session = client();
    session.controlUpload(btn.closest("[data-workspace-key]").dataset.workspaceKey, btn.hasAttribute("data-cancel"))
      .catch(error => { if (client() === session) feedback(error.message, true); });
  });
  function release() {
    if (active?.saving && window.WYJRoomSave) {
      window.WYJRoomSave.onmessage = null;
      window.WYJRoomSave.postMessage("cancel");
    }
    find("roomSaveStatus").textContent = "";
    active?.controller.abort();
    const player = stage.querySelector("video,audio");
    if (player) { player.pause(); player.removeAttribute("src"); player.load(); }
    if (link) URL.revokeObjectURL(link);
    link = active = null;
    stage.replaceChildren();
    stage.removeAttribute("data-large");
    find("roomViewName").textContent = "";
  }
  function exitViewer() {
    release();
    viewer.close();
  }
  function position() {
    const index = items.findIndex(row => row.message_id === active?.id);
    find("roomPosition").textContent = (index + 1) + " / " + items.length;
    find("roomPrev").disabled = index <= 0;
    find("roomNext").disabled = index >= items.length - 1;
    return index;
  }
  function notice(message) {
    stage.replaceChildren();
    const text = document.createElement("p");
    text.textContent = message;
    stage.append(text);
  }
  async function show(item) {
    release();
    const { message_id: id, file } = item;
    const controller = new AbortController();
    active = { id, controller, file };
    position();
    find("roomViewName").textContent = file.name;
    find("roomSave").disabled = true;
    find("roomZoom").hidden = true;
    find("roomZoom").textContent = ui('media.zoom');
    if (!viewer.open) { viewer.showModal(); enter(viewer); }
    stage.innerHTML = `<div class="room-loading"><button class="button-ghost room-action" aria-label="${escapeHtml(ui('media.stop'))}" type="button">${ring}${cross}</button>
      <button type="button" class="button-ghost" data-pause>${escapeHtml(ui('media.pause'))}</button>
      <p role="status">${escapeHtml(ui('media.fetch'))}</p></div>`;
    stage.querySelector("button").onclick = exitViewer;
    const pause=stage.querySelector("[data-pause]");
    let paused=false;
    pause.onclick=()=>{
      paused=!paused;
      client().pauseDownload(id,paused);
      pause.textContent=ui(paused?'media.resume':'media.pause');
    };
    const progress = (phase, value) => {
      if (controller.signal.aborted) return;
      pause.hidden=value>=1;
      stage.querySelector("p").textContent = phase + " " + Math.floor(value * 100) + "%";
      stage.querySelector("circle").setAttribute("stroke-dashoffset", 100 - value * 100);
    };
    try {
      const blob = await client().downloadFile(id, controller, progress);
      const mime = await inspect(blob, file);
      controller.signal.throwIfAborted();
      active.blob = blob;
      find("roomSave").disabled = false;
      if (!mime) {
        notice(humanSize(file.size) + ui('media.signed'));
        return;
      }
      link = URL.createObjectURL(blob.slice(0, blob.size, mime));
      const image = mime.startsWith("image/");
      const el = document.createElement(image ? "img" : mime.startsWith("video/") ? "video" : "audio");
      el.onerror = () => { if (!controller.signal.aborted) notice(ui('media.noPreview')); };
      if (image) {
        el.alt = file.name;
        find("roomZoom").hidden = false;
        el.ondblclick = zoom;
      } else {
        el.controls = true;
        el.playsInline = true;
        el.disablePictureInPicture = true;
        el.disableRemotePlayback = true;
        el.setAttribute("controlslist","nodownload nofullscreen noremoteplayback");
      }
      el.src = link;
      stage.replaceChildren(el);
    } catch (error) {
      if (controller.signal.aborted) return;
      notice(error.message || ui('media.error'));
      const retry = document.createElement("button");
      retry.className = "button-secondary";
      retry.textContent = ui('common.retry');
      retry.onclick = () => show(item);
      stage.append(retry);
    }
  }
  function zoom() {
    if (!stage.querySelector("img")) return;
    find("roomZoom").textContent = stage.toggleAttribute("data-large") ? ui('media.restore') : ui('media.zoom');
  }
  function next(direction) {
    const item = items[position() + direction];
    if (item) void show(item);
  }
  click("roomZoom", zoom);
  click("roomExitMedia", exitViewer);
  click("roomPrev", () => next(-1));
  click("roomNext", () => next(1));
  click("roomSave", async () => {
    if (!active?.blob) return;
    const { file, blob } = active;
    if (isThewyjAndroidApp()) {
      const save = window.WYJRoomSave;
      const status = find("roomSaveStatus");
      if (!save) {
        status.textContent = ui('media.upgrade');
        return;
      }
      const current = active;
      let offset = 0;
      current.saving = true;
      find("roomSave").disabled = true;
      const done = text => {
        save.onmessage = null;
        current.saving = false;
        find("roomSave").disabled = false;
        status.textContent = text;
      };
      save.onmessage = async event => {
        if (current !== active) return;
        if (event.data === "next" && offset < blob.size) {
          try {
            const bytes = await blob.slice(offset, offset + 262144).arrayBuffer();
            if (current !== active) return;
            offset += bytes.byteLength;
            status.textContent = Math.floor(offset * 100 / blob.size) + "%";
            save.postMessage(bytes);
          } catch {
            if (current !== active) return;
            save.postMessage("cancel");
            done(ui('media.failed'));
          }
        } else if (event.data === "saved" && offset === blob.size) done(ui('media.saved'));
        else done(event.data === "cancelled" ? ui('media.cancelled') : ui('media.failed'));
      };
      save.postMessage(blob.size + ":" + file.name);
      return;
    }
    const anchor = document.createElement("a");
    anchor.download = file.name;
    anchor.href = URL.createObjectURL(blob.slice(0, blob.size, "application/octet-stream"));
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
  });
  scope.listen(viewer, "cancel", event => { event.preventDefault(); exitViewer(); });
  scope.listen(viewer, "keydown", event => {
    if (event.target.matches("audio,video")) return;
    if (event.key === "ArrowLeft") next(-1);
    if (event.key === "ArrowRight") next(1);
    if (event.key === "+" || event.key === "-") zoom();
  });
  let touch;
  scope.listen(stage, "touchstart", event => {
    touch = !stage.hasAttribute("data-large") && event.touches.length === 1 && event.target.matches("img") && event.touches[0];
  }, { passive: true });
  scope.listen(stage, "touchend", event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX, dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 56 && Math.abs(dx) > 2 * Math.abs(dy)) next(dx < 0 ? 1 : -1);
  });
  scope.listen(messages, "click", event => {
    const button = event.target.closest("[data-open-file]");
    if (!button) return;
    const item = items.find(row => row.message_id === button.closest("article").dataset.messageId);
    if (item) void show(item);
  });
  return {
    drawJobs,
    update(state) {
      attach.disabled = !state.files || find("postRoomBtn").disabled;
      attach.parentElement.hidden = !state.files;
      items = state.messages.filter(row => row.file);
      if (active && (!state.files || position() < 0)) exitViewer();
    },
    mask(hidden) {
      for (const dialog of [viewer, review]) dialog.toggleAttribute("data-room-masked", hidden);
      if (hidden) stage.querySelector("video,audio")?.pause();
    },
    back() {
      if (viewer.open) exitViewer();
      else if (review.open) closeReview();
      else if (!menu.hidden) { toggleMenu(false); attach.focus(); }
      else return false;
      return true;
    },
    clear() {
      toggleMenu(false);
      exitViewer();
      closeReview();
      drawJobs([]);
      items = [];
    },
  };
}
