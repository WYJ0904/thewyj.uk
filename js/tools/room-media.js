import { isThewyjAndroidApp } from "../core/session.js?release=20261213-aeris-admin-console-v2";
import { escapeHtml } from "../core/ui.js?release=20261213-aeris-admin-console-v2";
import { iconSvg } from "./catalog.js?release=20261213-aeris-admin-console-v2";
import { reconcileKeyedRows } from "../core/keyed-list.js?release=20261213-aeris-admin-console-v2";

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

export const attachmentButton = `<div class="room-attach">
  <button id="roomAttach" class="button-ghost" type="button" aria-label="添加附件" aria-controls="roomAttachMenu" aria-expanded="false">${paperclip}</button>
  <div id="roomAttachMenu" hidden>
    <button type="button" class="button-ghost" data-pick="roomPhotos">${iconSvg("image")}图片与视频</button>
    <button type="button" class="button-ghost" data-pick="roomFiles">${sheet}普通文件</button>
  </div>
  <input type="file" id="roomPhotos" accept="image/*,video/*" multiple hidden>
  <input type="file" id="roomFiles" multiple hidden>
</div>`;

export const mediaDialogs = `
<dialog id="roomReview" class="chat-window" aria-labelledby="roomReviewTitle">
  <header><h2 id="roomReviewTitle">发送附件</h2><button type="button" id="roomAdd" class="button-ghost">添加文件</button></header>
  <div id="roomSelection"></div>
  <input type="file" id="roomExtraFiles" multiple hidden>
  <div class="room-review-end">
    <textarea id="roomCaption" aria-label="附件说明" rows="2" placeholder="添加说明（可选）" maxlength="1024"></textarea>
    <small id="roomSelectionNotice" role="status"></small>
    <div class="chat-actions"><button id="roomCancelFiles" type="button" class="button-secondary">取消</button>
      <button id="roomSubmitFiles" type="button" class="primary">发送</button></div>
  </div>
</dialog>
<dialog id="roomViewer" class="chat-window" aria-labelledby="roomViewName">
  <header><button id="roomExitMedia" class="button-ghost" aria-label="退出查看" type="button">${cross}</button>
    <h2 id="roomViewName" dir="auto"></h2>
    <button class="button-ghost" id="roomSave" type="button">${arrow}保存</button></header>
  <div id="roomStage"></div>
  <div class="room-view-controls">
    <button class="button-ghost" id="roomPrev" aria-label="上一个" type="button">${icon("m15 5-7 7 7 7")}</button>
    <span id="roomPosition"></span>
    <button class="button-ghost" id="roomNext" aria-label="下一个" type="button">${icon("m9 5 7 7-7 7")}</button>
    <span role="status" id="roomSaveStatus"></span>
    <button class="button-ghost" id="roomZoom" type="button">放大</button>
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
  if (!valid) throw new Error("文件头与扩展名不符");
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
    find("roomReviewTitle").textContent = "发送 " + selected.length + " 个附件";
    selection.innerHTML = selected.map(({file, thumb, error}, i) =>
      `<div class="room-file-row">${preview(thumb)}${label(file)}<button type="button" class="button-ghost" data-remove="${i}" aria-label="移除 ${escapeHtml(file.name)}">${cross}</button>${error ? `<small>${escapeHtml(error)}</small>` : ""}</div>`).join("");
    submit.disabled = !selected.length || selected.some(item => !item.checked || item.error);
  }
  let processing = Promise.resolve();
  function add(files) {
    toggleMenu(false);
    if (!files.length || attach.disabled) return;
    const warning = message => review.open ? find("roomSelectionNotice").textContent = message : feedback(message, true);
    if (selected.length + files.length > 10) return warning("一次最多选择 10 个文件。");
    if (files.some(f => !f.size || f.size > 128 * 1048576)) return warning("每个文件应为 1 字节至 128 MiB。");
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
    find("roomSelectionNotice").textContent = "保留原文件 · 单个最多 128 MiB · 加密完成前刷新需重选";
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
      if (new TextEncoder().encode(caption.value).length > 1024) throw new Error("说明最多为 1024 字节");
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
        ${j.retry ? '<button type="button" class="button-ghost" data-retry>重试</button>' : ""}
        <button type="button" class="button-ghost" data-cancel aria-label="取消上传" ${j.publishing ? "disabled" : ""}>${cross}</button></div>`,
    });
    rows.forEach((job, i) => {
      const el = jobs.children[i];
      el.querySelector("small").textContent = job.phase + (job.progress ? " " + Math.floor(job.progress * 100) + "%" : "") +
        (job.temporary ? " · 刷新后需重选" : "");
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
    find("roomZoom").textContent = "放大";
    if (!viewer.open) { viewer.showModal(); enter(viewer); }
    stage.innerHTML = `<div class="room-loading"><button class="button-ghost room-action" aria-label="取消下载" type="button">${ring}${cross}</button>
      <p role="status">正在请求密文</p></div>`;
    stage.querySelector("button").onclick = exitViewer;
    const progress = (phase, value) => {
      if (controller.signal.aborted) return;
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
        notice(humanSize(file.size) + " · 已验签，未扫描文件内容。请仅打开可信文件。");
        return;
      }
      link = URL.createObjectURL(blob.slice(0, blob.size, mime));
      const image = mime.startsWith("image/");
      const el = document.createElement(image ? "img" : mime.startsWith("video/") ? "video" : "audio");
      el.onerror = () => { if (!controller.signal.aborted) notice("此设备无法预览，请保存后使用合适的应用打开。"); };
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
      notice(error.message || "附件无法解密或验证");
      const retry = document.createElement("button");
      retry.className = "button-secondary";
      retry.textContent = "重试";
      retry.onclick = () => show(item);
      stage.append(retry);
    }
  }
  function zoom() {
    if (!stage.querySelector("img")) return;
    find("roomZoom").textContent = stage.toggleAttribute("data-large") ? "还原" : "放大";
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
        status.textContent = "请更新应用后保存";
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
            done("保存失败");
          }
        } else if (event.data === "saved" && offset === blob.size) done("已保存");
        else done(event.data === "cancelled" ? "已取消" : "保存失败");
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
