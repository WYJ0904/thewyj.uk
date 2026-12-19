import { t } from "../core/i18n.js?release=20261219-aeris-task62-fluid-navigation";
import { formatDateTime } from "../core/locale.js?release=20261219-aeris-task62-fluid-navigation";
import { iconSvg } from "./catalog.js?release=20261219-aeris-task62-fluid-navigation";
import { csvString, decodeLocalText, digestFile, joinBytes, parseCsv, validateCsvTable, zipBlob } from "./file.js?release=20261219-aeris-task62-fluid-navigation";
import { exifSummary, parseColorValue, rgbToHex, rgbToHsl, stripJpegMetadata } from "./image.js?release=20261219-aeris-task62-fluid-navigation";

export function createFileImageView({
    byId, setMessage, formatBytes, escapeHtml, downloadBlob, copyText, renderConfigControls,
    bindConfigControls,
}) {
  let currentDownload = null;
  function clearDownload() { currentDownload = null; }

  function pdfBytesFromJpegs(images) {
    const encoder = new TextEncoder();
    const objectCount = 2 + images.length * 3;
    const pageIds = images.map((_, index) => 3 + index * 3);
    const objects = new Map();
    objects.set(1, encoder.encode("<< /Type /Catalog /Pages 2 0 R >>"));
    objects.set(2, encoder.encode(`<< /Type /Pages /Count ${images.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>`));
    images.forEach((image, index) => {
      const pageId = 3 + index * 3;
      const imageId = pageId + 1;
      const contentId = pageId + 2;
      const pageWidth = 595;
      const pageHeight = 842;
      const scale = Math.min(pageWidth / image.width, pageHeight / image.height);
      const width = Math.round(image.width * scale * 100) / 100;
      const height = Math.round(image.height * scale * 100) / 100;
      const x = Math.round((pageWidth - width) / 2 * 100) / 100;
      const y = Math.round((pageHeight - height) / 2 * 100) / 100;
      const commands = encoder.encode(`q ${width} 0 0 ${height} ${x} ${y} cm /Im${index + 1} Do Q`);
      objects.set(pageId, encoder.encode(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im${index + 1} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`));
      objects.set(imageId, joinBytes([encoder.encode(`<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.bytes.length} >>\nstream\n`), image.bytes, encoder.encode("\nendstream")]));
      objects.set(contentId, joinBytes([encoder.encode(`<< /Length ${commands.length} >>\nstream\n`), commands, encoder.encode("\nendstream")]));
    });
    const parts = [encoder.encode("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n")];
    const offsets = [0];
    let offset = parts[0].length;
    for (let id = 1; id <= objectCount; id += 1) {
      offsets[id] = offset;
      const part = joinBytes([encoder.encode(`${id} 0 obj\n`), objects.get(id), encoder.encode("\nendobj\n")]);
      parts.push(part);
      offset += part.length;
    }
    const xrefOffset = offset;
    let xref = `xref\n0 ${objectCount + 1}\n0000000000 65535 f \n`;
    for (let id = 1; id <= objectCount; id += 1) xref += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
    xref += `trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
    parts.push(encoder.encode(xref));
    return joinBytes(parts);
  }

  async function fileToJpeg(file) {
    const bitmap = await bitmapFromFile(file);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d", { alpha: false });
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0);
    releaseBitmap(bitmap);
    const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error(t('toolRun.conversion'))), "image/jpeg", 0.9));
    return { width: canvas.width, height: canvas.height, bytes: new Uint8Array(await blob.arrayBuffer()) };
  }

  async function readLocalFiles(input, maximumFiles = 50, maximumBytes = 50 * 1024 * 1024) {
    const files = [...(input.files || [])];
    if (!files.length) throw new Error(t('toolRun.selectFile'));
    if (files.length > maximumFiles) throw new Error(t('toolRun.limit',{a:maximumFiles}));
    const total = files.reduce((sum, file) => sum + file.size, 0);
    if (total > maximumBytes) throw new Error(t('toolRun.size',{a:formatBytes(maximumBytes)}));
    return files;
  }

  async function processFileTool(tool, files, parameter, encoding) {
    if (tool.id.startsWith("file-sha") || tool.id === "file-md5") {
      const algorithm = { "file-md5": "MD5", "file-sha1": "SHA-1", "file-sha256": "SHA-256", "file-sha512": "SHA-512" }[tool.id];
      return { text: (await Promise.all(files.map(async (file) => `${await digestFile(file, algorithm)}  ${file.name}`))).join("\n") };
    }
    if (tool.id === "file-info") return { text: files.map((file) => t('toolRun.fileInfo',{a:file.name,b:file.type||t('ideas.unknown'),c:formatBytes(file.size),d:formatDateTime(new Date(file.lastModified),{dateStyle:'short',timeStyle:'medium'})})).join("\n\n") };
    if (tool.id === "images-pdf") {
      const images = await Promise.all(files.map(fileToJpeg));
      return { blob: new Blob([pdfBytesFromJpegs(images)], { type: "application/pdf" }), name: `images-${Date.now()}.pdf`, text: t('toolRun.pdf',{a:images.length}) };
    }
    if (["files-zip", "batch-zip"].includes(tool.id)) {
      const entries = await Promise.all(files.map(async (file) => ({ name: file.name, data: new Uint8Array(await file.arrayBuffer()) })));
      return { blob: zipBlob(entries), name: `files-${Date.now()}.zip`, text: t('toolRun.packaged',{a:files.length}) };
    }
    if (tool.id === "rename-preview") {
      const prefix = parameter || "file";
      return { text: files.map((file, index) => `${file.name}  →  ${prefix}-${String(index + 1).padStart(3, "0")}${file.name.includes(".") ? `.${file.name.split(".").pop()}` : ""}`).join("\n") };
    }
    if (["txt-merge", "csv-merge", "json-array-merge"].includes(tool.id)) {
      const texts = await Promise.all(files.map((file) => decodeLocalText(file, encoding)));
      if (tool.id === "txt-merge") {
        const output = texts.reduce((merged, text, index) => {
          const separator = index > 0 && merged && text && !merged.endsWith("\n") && !text.startsWith("\n") ? "\n" : "";
          return `${merged}${separator}${text}`;
        }, "");
        return { text: output, blob: new Blob([output], { type: "text/plain;charset=utf-8" }), name: `merged-${Date.now()}.txt` };
      }
      if (tool.id === "csv-merge") {
        const tables = texts.map((text, index) => validateCsvTable(parseCsv(text), files[index].name));
        const header = tables[0][0].map((cell) => String(cell).trim());
        const mismatch = tables.findIndex((table) => table[0].length !== header.length || table[0].some((cell, index) => String(cell).trim() !== header[index]));
        if (mismatch >= 0) throw new Error(t('toolRun.columns',{a:files[mismatch].name}));
        const merged = [tables[0][0], ...tables.flatMap((table) => table.slice(1))];
        const output = csvString(merged);
        return { text: output, blob: new Blob(["\ufeff", output], { type: "text/csv;charset=utf-8" }), name: `merged-${Date.now()}.csv` };
      }
      const output = JSON.stringify(texts.flatMap((text) => { const value = JSON.parse(text); if (!Array.isArray(value)) throw new Error(t('toolRun.arrays')); return value; }), null, 2);
      return { text: output, blob: new Blob([output], { type: "application/json" }), name: `merged-${Date.now()}.json` };
    }
    const file = files[0];
    const text = await decodeLocalText(file, encoding);
    if (tool.id === "csv-json") {
      const rows = validateCsvTable(parseCsv(text), file.name); const headers = rows.shift() || [];
      const names = headers.map((header, index) => String(header).trim() || `column_${index + 1}`);
      if (new Set(names).size !== names.length) throw new Error(t('toolRun.duplicate'));
      const output = JSON.stringify(rows.map((row) => Object.fromEntries(names.map((header, index) => [header, row[index] ?? ""]))), null, 2);
      return { text: output, blob: new Blob([output], { type: "application/json" }), name: `${file.name.replace(/\.[^.]+$/, "")}.json` };
    }
    if (tool.id === "json-csv") {
      const parsed = JSON.parse(text); if (!Array.isArray(parsed)) throw new Error(t('toolRun.array'));
      if (parsed.some((item) => !item || typeof item !== "object" || Array.isArray(item))) throw new Error(t('toolRun.object'));
      const headers = [...new Set(parsed.flatMap((item) => Object.keys(item)))];
      if (parsed.length && !headers.length) throw new Error(t('toolRun.noFields'));
      const output = csvString([headers, ...parsed.map((item) => headers.map((header) => item?.[header] ?? ""))]);
      return { text: output, blob: new Blob(["\ufeff", output], { type: "text/csv;charset=utf-8" }), name: `${file.name.replace(/\.[^.]+$/, "")}.csv` };
    }
    if (tool.id === "text-encoding") return { text, blob: new Blob([text], { type: "text/plain;charset=utf-8" }), name: `${file.name.replace(/\.[^.]+$/, "")}-utf8.txt` };
    if (["text-split", "csv-split"].includes(tool.id)) {
      const size = Math.max(1, Math.min(100000, Number(parameter || 1000)));
      const entries = [];
      if (tool.id === "csv-split") {
        const rows = validateCsvTable(parseCsv(text), file.name);
        const header = rows.shift();
        for (let index = 0; index < rows.length; index += size) {
          const output = csvString([header, ...rows.slice(index, index + size)]);
          entries.push({ name: `part-${String(entries.length + 1).padStart(3, "0")}.csv`, data: new TextEncoder().encode(`\ufeff${output}`) });
        }
      } else {
        const lines = text ? text.replace(/\r\n?/g, "\n").split("\n") : [];
        if (lines[lines.length - 1] === "") lines.pop();
        for (let index = 0; index < lines.length; index += size) {
          entries.push({ name: `part-${String(entries.length + 1).padStart(3, "0")}.txt`, data: new TextEncoder().encode(lines.slice(index, index + size).join("\n")) });
        }
      }
      if (!entries.length) throw new Error(t('toolRun.noRows'));
      return { text: t('toolRun.split',{a:entries.length}), blob: zipBlob(entries), name: `split-${Date.now()}.zip` };
    }
    throw new Error(t('toolRun.unsupported'));
  }

  function aerisDropzoneMarkup({ id, inputId, title, hint, buttonText = t('workflow.files'), accept = "", multiple = false }) {
    return `<label class="file-drop aeris-file-drop" id="${id}" for="${inputId}">
      <span class="aeris-file-drop-icon" aria-hidden="true">${iconSvg("transfer", "ui-icon")}</span>
      <span class="file-drop-title">${escapeHtml(title)}</span>
      <span class="aeris-file-drop-action"><span class="button-secondary aeris-file-trigger-pill">${escapeHtml(buttonText)}</span><span class="aeris-file-drop-sub" data-msg="toolsUI.dropZone">${escapeHtml(t('toolsUI.dropZone'))}</span></span>
      ${hint ? `<small class="file-drop-hint">${escapeHtml(hint)}</small>` : ""}
      <input class="visually-hidden aeris-file-native" id="${inputId}" type="file" ${multiple ? "multiple" : ""} ${accept ? `accept="${escapeHtml(accept)}"` : ""} />
    </label>`;
  }

  function bindAerisDropzone({ dropzoneId, inputId, manifestId, emptyLabel = t('toolRun.file'), maxPreview = 8 }) {
    const dropzone = byId(dropzoneId);
    const input = byId(inputId);
    const manifest = manifestId ? byId(manifestId) : null;
    if (!input) return;

    const renderManifest = () => {
      const list = [...(input.files || [])];
      dropzone?.classList.toggle("has-files", list.length > 0);
      if (!manifest) return;
      manifest.classList.toggle("hidden", !list.length);
      if (!list.length) { manifest.innerHTML = ""; return; }
      const total = list.reduce((sum, f) => sum + f.size, 0);
      manifest.innerHTML = `<div class="tool-file-manifest-head">
        <strong>${escapeHtml(t('toolRun.selected',{a:list.length,b:emptyLabel,c:formatBytes(total)}))}</strong>
        <span class="tool-file-manifest-actions">
          <button class="button-ghost" type="button" data-file-reselect>${escapeHtml(t('toolRun.selectAgain'))}</button>
          <button class="button-ghost danger-text" type="button" data-file-clear data-msg="common.clear">${escapeHtml(t('common.clear'))}</button>
        </span>
      </div>
      <ul>${list.slice(0, maxPreview).map((f) => `<li><span title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</span><small>${formatBytes(f.size)}</small></li>`).join("")}${list.length > maxPreview ? `<li><span>${escapeHtml(t('toolRun.more',{a:list.length-maxPreview,b:emptyLabel}))}</span></li>` : ""}</ul>`;
    };

    manifest?.addEventListener("click", (event) => {
      if (event.target.closest("[data-file-reselect]")) {
        input.click();
      } else if (event.target.closest("[data-file-clear]")) {
        input.value = "";
        renderManifest();
      }
    });

    input.addEventListener("change", renderManifest);
    if (dropzone) {
      dropzone.addEventListener("dragover", (event) => { event.preventDefault(); dropzone.classList.add("is-dragover"); });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
      dropzone.addEventListener("drop", (event) => {
        event.preventDefault();
        dropzone.classList.remove("is-dragover");
        if (event.dataTransfer?.files?.length) {
          try { input.files = event.dataTransfer.files; renderManifest(); } catch (_) {}
        }
      });
    }
  }

  function renderFileTool(tool) {
    const multiple = !["csv-json", "json-csv", "text-encoding", "text-split", "csv-split"].includes(tool.id);
    const acceptsImages = tool.id === "images-pdf";
    const parameterLabel = ["text-split", "csv-split"].includes(tool.id) ? t('toolsUI.rows') : tool.id === "rename-preview" ? t('toolsUI.rename') : t('toolRun.parameter');
    const hasParam = ["text-split", "csv-split", "rename-preview"].includes(tool.id);
    const hasEnc = ["csv-json", "json-csv", "text-encoding", "text-split", "csv-split", "txt-merge", "csv-merge", "json-array-merge"].includes(tool.id);
    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form file-tool-form" data-workspace-kind="file-pipeline">
      <div class="tool-file-pipeline-grid">
        <div class="tool-file-input-col">
          ${aerisDropzoneMarkup({
            id: "fileToolDropzone",
            inputId: "fileToolInput",
            title: t(multiple ? 'toolsUI.dropFiles' : 'toolsUI.dropFile'),
            hint: t('toolsUI.limits'),
            buttonText: multiple ? t('toolsUI.chooseMany') : t('workflow.files'),
            accept: acceptsImages ? "image/*" : "",
            multiple,
          })}
          <div class="tool-file-manifest hidden" id="fileToolManifest" aria-live="polite"></div>
          <div class="tool-options${hasParam || hasEnc ? "" : " hidden"}">
            ${hasParam ? `<label><span>${parameterLabel}</span><input id="fileToolParameter" data-config="parameter" value="${tool.id === "rename-preview" ? "file" : "1000"}" /></label>` : '<input id="fileToolParameter" type="hidden" />'}
            ${hasEnc ? `<label><span data-msg="toolsUI.encoding">${escapeHtml(t('toolsUI.encoding'))}</span><select id="fileToolEncoding" data-config="encoding"><option value="utf-8">UTF-8</option><option value="gbk">GBK</option><option value="big5">Big5</option><option value="shift_jis">Shift-JIS</option></select></label>` : '<select id="fileToolEncoding" class="hidden"><option value="utf-8"></option></select>'}
          </div>
          <div class="tool-command-row"><button class="primary" id="runFileToolBtn" type="button" data-msg="toolsUI.start">${escapeHtml(t('toolsUI.start'))}</button><button class="button-secondary" id="downloadFileToolBtn" type="button" disabled data-msg="workflow.download">${escapeHtml(t('workflow.download'))}</button><button class="button-ghost" id="copyFileToolBtn" type="button" data-msg="toolsUI.copyText">${escapeHtml(t('toolsUI.copyText'))}</button></div>
        </div>
        <div class="tool-file-output-col">
          <div class="tool-pane-head"><span data-msg="toolsUI.result">${escapeHtml(t('toolsUI.result'))}</span><small data-msg="toolsUI.local">${escapeHtml(t('toolsUI.local'))}</small></div>
          <pre class="file-result" id="fileToolResult" data-msg="toolsUI.waitFile">${escapeHtml(t('toolsUI.waitFile'))}</pre>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;
    currentDownload = null;
    bindAerisDropzone({ dropzoneId: "fileToolDropzone", inputId: "fileToolInput", manifestId: "fileToolManifest", emptyLabel: t('toolRun.file'), maxPreview: 8 });
    byId("fileToolInput")?.addEventListener("change", () => {
      byId("fileToolResult")?.classList.remove("is-error");
    });
    byId("runFileToolBtn").addEventListener("click", async () => {
      const button = byId("runFileToolBtn");
      const outEl = byId("fileToolResult");
      button.disabled = true;
      outEl?.classList.remove("is-error");
      setMessage(t('toolRun.busy'));
      try {
        const files = await readLocalFiles(byId("fileToolInput"));
        const result = await processFileTool(tool, files, byId("fileToolParameter").value, byId("fileToolEncoding").value);
        if (outEl) outEl.textContent = result.text || t('toolRun.done');
        currentDownload = result.blob ? { blob: result.blob, name: result.name } : null;
        byId("downloadFileToolBtn").disabled = !currentDownload;
        setMessage(t('toolRun.localDone'));
      } catch (error) {
        if (outEl) {
          outEl.textContent = error.message;
          outEl.classList.add("is-error");
        }
        setMessage(error.message, true);
      } finally { button.disabled = false; }
    });
    byId("downloadFileToolBtn").addEventListener("click", () => currentDownload && downloadBlob(currentDownload.name, currentDownload.blob));
    byId("copyFileToolBtn").addEventListener("click", (event) => copyText(byId("fileToolResult").textContent, event.currentTarget));
    bindConfigControls();
  }

  function canvasBlob(canvas, type = "image/png", quality = 0.88) {
    return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error(t('toolRun.format'))), type, quality));
  }

  function releaseBitmap(bitmap) {
    if (bitmap && typeof bitmap.close === "function") bitmap.close();
  }

  async function bitmapFromFile(file) {
    if (!file.type.startsWith("image/")) throw new Error(t('toolRun.invalidImage',{a:file.name}));
    if (typeof createImageBitmap === "function") {
      try { return await createImageBitmap(file); } catch (_error) { /* Use the image element fallback below. */ }
    }
    return new Promise((resolve, reject) => {
      const source = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => { URL.revokeObjectURL(source); resolve(image); };
      image.onerror = () => { URL.revokeObjectURL(source); reject(new Error(t('toolRun.decode',{a:file.name}))); };
      image.src = source;
    });
  }

  function roundedPath(context, x, y, width, height, radius) {
    const safe = Math.max(0, Math.min(radius, width / 2, height / 2));
    context.beginPath();
    context.moveTo(x + safe, y);
    context.arcTo(x + width, y, x + width, y + height, safe);
    context.arcTo(x + width, y + height, x, y + height, safe);
    context.arcTo(x, y + height, x, y, safe);
    context.arcTo(x, y, x + width, y, safe);
    context.closePath();
  }

  function imageControlValues() {
    const value = (id, fallback = "") => byId(id)?.value ?? fallback;
    return {
      width: Number(value("imageWidth", 0)), height: Number(value("imageHeight", 0)), scale: Number(value("imageScale", 100)),
      quality: Number(value("imageQuality", 85)) / 100, format: value("imageFormat", "image/png"), angle: Number(value("imageAngle", 90)),
      flip: value("imageFlip", "horizontal"),
      radius: Number(value("imageRadius", 32)), text: value("imageWatermarkText", "WYJ"), color: value("imageColorText", value("imageColor", "#7ed8ff")),
      background: value("imageBackground", "#07111f"), x: Number(value("imageRegionX", 25)), y: Number(value("imageRegionY", 25)),
      regionWidth: Number(value("imageRegionWidth", 50)), regionHeight: Number(value("imageRegionHeight", 30)), blur: Number(value("imageBlur", 8)),
      gradientEnd: value("imageGradientEnd", "#246da8"), gradientAngle: Number(value("imageGradientAngle", 135)),
    };
  }

  async function imageCanvas(toolId, bitmap, values, overlayBitmap = null) {
    let sourceX = 0; let sourceY = 0; let sourceWidth = bitmap.width; let sourceHeight = bitmap.height;
    let width = bitmap.width; let height = bitmap.height;
    const ratioMap = { "crop-square": 1, "crop-four-three": 4 / 3, "crop-sixteen-nine": 16 / 9 };
    if (toolId === "image-resize") { width = Math.max(1, Math.round(values.width || bitmap.width)); height = Math.max(1, Math.round(values.height || bitmap.height)); }
    if (toolId === "image-scale") { width = Math.max(1, Math.round(bitmap.width * values.scale / 100)); height = Math.max(1, Math.round(bitmap.height * values.scale / 100)); }
    if (ratioMap[toolId]) {
      const ratio = ratioMap[toolId];
      if (bitmap.width / bitmap.height > ratio) { sourceWidth = bitmap.height * ratio; sourceX = (bitmap.width - sourceWidth) / 2; }
      else { sourceHeight = bitmap.width / ratio; sourceY = (bitmap.height - sourceHeight) / 2; }
      width = Math.round(sourceWidth); height = Math.round(sourceHeight);
    }
    if (toolId === "image-crop") {
      sourceX = bitmap.width * values.x / 100; sourceY = bitmap.height * values.y / 100;
      sourceWidth = bitmap.width * values.regionWidth / 100; sourceHeight = bitmap.height * values.regionHeight / 100;
      width = Math.max(1, Math.round(sourceWidth)); height = Math.max(1, Math.round(sourceHeight));
    }
    const rotation = toolId === "image-rotate" ? ((values.angle % 360) + 360) % 360 : 0;
    if (rotation === 90 || rotation === 270) [width, height] = [height, width];
    const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
    const context = canvas.getContext("2d"); context.imageSmoothingQuality = "high";
    if (["image-format", "image-compress"].includes(toolId) && values.format === "image/jpeg") { context.fillStyle = values.background; context.fillRect(0, 0, width, height); }
    context.save();
    if (rotation) { context.translate(width / 2, height / 2); context.rotate(rotation * Math.PI / 180); context.translate(-(rotation === 90 || rotation === 270 ? height : width) / 2, -(rotation === 90 || rotation === 270 ? width : height) / 2); }
    if (toolId === "image-flip") {
      if (values.flip === "vertical") { context.translate(0, height); context.scale(1, -1); }
      else if (values.flip === "both") { context.translate(width, height); context.scale(-1, -1); }
      else { context.translate(width, 0); context.scale(-1, 1); }
    }
    if (toolId === "image-rounded") { roundedPath(context, 0, 0, width, height, values.radius); context.clip(); }
    if (toolId === "image-avatar") { context.beginPath(); context.arc(width / 2, height / 2, Math.min(width, height) / 2, 0, Math.PI * 2); context.clip(); }
    if (toolId === "image-blur") context.filter = `blur(${Math.max(0, Math.min(40, values.blur))}px)`;
    const drawWidth = rotation === 90 || rotation === 270 ? height : width;
    const drawHeight = rotation === 90 || rotation === 270 ? width : height;
    context.drawImage(bitmap, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, drawWidth, drawHeight);
    context.restore();
    if (["text-watermark", "tile-watermark"].includes(toolId)) {
      context.save(); context.fillStyle = values.color; context.globalAlpha = 0.55; context.font = `600 ${Math.max(16, Math.round(Math.min(width, height) / 18))}px sans-serif`;
      if (toolId === "tile-watermark") {
        context.rotate(-20 * Math.PI / 180);
        for (let y = -height; y < height * 2; y += 120) for (let x = -width; x < width * 2; x += 220) context.fillText(values.text, x, y);
      } else { context.textAlign = "right"; context.textBaseline = "bottom"; context.fillText(values.text, width - 24, height - 20); }
      context.restore();
    }
    if (toolId === "image-watermark" && overlayBitmap) {
      const targetWidth = width * 0.24; const targetHeight = overlayBitmap.height * targetWidth / overlayBitmap.width;
      context.save(); context.globalAlpha = 0.75; context.drawImage(overlayBitmap, width - targetWidth - 20, height - targetHeight - 20, targetWidth, targetHeight); context.restore();
    }
    if (["image-mosaic", "image-redact"].includes(toolId)) {
      const x = Math.round(width * values.x / 100); const y = Math.round(height * values.y / 100);
      const regionWidth = Math.max(1, Math.round(width * values.regionWidth / 100)); const regionHeight = Math.max(1, Math.round(height * values.regionHeight / 100));
      if (toolId === "image-redact") { context.fillStyle = "#000"; context.fillRect(x, y, regionWidth, regionHeight); }
      else {
        const small = document.createElement("canvas"); small.width = Math.max(1, Math.round(regionWidth / 14)); small.height = Math.max(1, Math.round(regionHeight / 14));
        small.getContext("2d").drawImage(canvas, x, y, regionWidth, regionHeight, 0, 0, small.width, small.height);
        context.imageSmoothingEnabled = false; context.drawImage(small, 0, 0, small.width, small.height, x, y, regionWidth, regionHeight); context.imageSmoothingEnabled = true;
      }
    }
    return canvas;
  }

  function extractColors(canvas, count = 8) {
    const context = canvas.getContext("2d");
    const sample = document.createElement("canvas"); sample.width = 80; sample.height = 80;
    sample.getContext("2d").drawImage(canvas, 0, 0, 80, 80);
    const data = sample.getContext("2d").getImageData(0, 0, 80, 80).data;
    const colors = new Map();
    for (let index = 0; index < data.length; index += 16) {
      if (data[index + 3] < 128) continue;
      const rgb = [data[index], data[index + 1], data[index + 2]].map((value) => Math.round(value / 32) * 32).map((value) => Math.min(255, value));
      const key = rgb.join(","); colors.set(key, (colors.get(key) || 0) + 1);
    }
    return [...colors.entries()].sort((a, b) => b[1] - a[1]).slice(0, count).map(([key]) => `#${key.split(",").map((value) => Number(value).toString(16).padStart(2, "0")).join("")}`);
  }

  function imageFields(toolId) {
    const fields = [];
    if (toolId === "image-resize") fields.push(`<label><span data-msg="toolsUI.width">${escapeHtml(t('toolsUI.width'))}</span><input id="imageWidth" data-config="width" type="number" min="1" value="1200" /></label><label><span data-msg="toolsUI.height">${escapeHtml(t('toolsUI.height'))}</span><input id="imageHeight" data-config="height" type="number" min="1" value="800" /></label>`);
    if (toolId === "image-scale") fields.push(`<label><span data-msg="toolsUI.scale">${escapeHtml(t('toolsUI.scale'))}</span><input id="imageScale" data-config="scale" type="number" min="1" max="1000" value="50" /></label>`);
    if (["image-compress", "image-batch-compress", "image-format"].includes(toolId)) fields.push(`<label><span data-msg="toolsUI.format">${escapeHtml(t('toolsUI.format'))}</span><select id="imageFormat" data-config="format"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label><label><span data-msg="toolsUI.quality">${escapeHtml(t('toolsUI.quality'))}</span><input id="imageQuality" data-config="quality" type="number" min="10" max="100" value="85" /></label>`);
    if (toolId === "image-rotate") fields.push(`<label><span data-msg="home.rotation">${escapeHtml(t('home.rotation'))}</span><select id="imageAngle" data-config="angle"><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></label>`);
    if (toolId === "image-flip") fields.push(`<label><span data-msg="toolsUI.flip">${escapeHtml(t('toolsUI.flip'))}</span><select id="imageFlip" data-config="flip"><option value="horizontal" data-msg="toolsUI.horizontal">${escapeHtml(t('toolsUI.horizontal'))}</option><option value="vertical" data-msg="toolsUI.vertical">${escapeHtml(t('toolsUI.vertical'))}</option><option value="both" data-msg="toolsUI.both">${escapeHtml(t('toolsUI.both'))}</option></select></label>`);
    if (toolId === "image-rounded") fields.push(`<label><span data-msg="toolsUI.radius">${escapeHtml(t('toolsUI.radius'))}</span><input id="imageRadius" data-config="radius" type="number" min="0" value="32" /></label>`);
    if (["text-watermark", "tile-watermark"].includes(toolId)) fields.push(`<label><span data-msg="toolsUI.watermark">${escapeHtml(t('toolsUI.watermark'))}</span><input id="imageWatermarkText" data-config="text" value="WYJ" /></label><label><span data-msg="toolsUI.watermarkColor">${escapeHtml(t('toolsUI.watermarkColor'))}</span><input id="imageColor" data-config="color" type="color" value="#7ed8ff" /></label>`);
    if (["image-crop", "image-mosaic", "image-redact"].includes(toolId)) fields.push(`<label><span data-msg="toolsUI.left">${escapeHtml(t('toolsUI.left'))}</span><input id="imageRegionX" data-config="x" type="number" min="0" max="100" value="25" /></label><label><span data-msg="toolsUI.top">${escapeHtml(t('toolsUI.top'))}</span><input id="imageRegionY" data-config="y" type="number" min="0" max="100" value="25" /></label><label><span data-msg="toolsUI.widthPct">${escapeHtml(t('toolsUI.widthPct'))}</span><input id="imageRegionWidth" data-config="regionWidth" type="number" min="1" max="100" value="50" /></label><label><span data-msg="toolsUI.heightPct">${escapeHtml(t('toolsUI.heightPct'))}</span><input id="imageRegionHeight" data-config="regionHeight" type="number" min="1" max="100" value="30" /></label>`);
    if (toolId === "image-blur") fields.push(`<label><span data-msg="toolsUI.blur">${escapeHtml(t('toolsUI.blur'))}</span><input id="imageBlur" data-config="blur" type="number" min="0" max="40" value="8" /></label>`);
    if (["gradient-generator", "gradient-css"].includes(toolId)) fields.push(`<label><span data-msg="toolsUI.startColor">${escapeHtml(t('toolsUI.startColor'))}</span><input id="imageColor" data-config="color" type="color" value="#07111f" /></label><label><span data-msg="toolsUI.endColor">${escapeHtml(t('toolsUI.endColor'))}</span><input id="imageGradientEnd" data-config="gradientEnd" type="color" value="#246da8" /></label><label><span data-msg="toolsUI.angle">${escapeHtml(t('toolsUI.angle'))}</span><input id="imageGradientAngle" data-config="gradientAngle" type="number" value="135" /></label>`);
    if (toolId === "color-convert") fields.push(`<label class="tool-wide"><span data-msg="toolsUI.hex">${escapeHtml(t('toolsUI.hex'))}</span><input id="imageColorText" data-config="color" value="#246da8" placeholder="#246da8 / rgb(36,109,168) / hsl(204,65%,40%)" /></label>`);
    if (toolId === "solid-image") fields.push(`<label><span data-msg="toolsUI.color">${escapeHtml(t('toolsUI.color'))}</span><input id="imageColor" data-config="color" type="color" value="#246da8" /></label>`);
    if (["solid-image", "gradient-generator"].includes(toolId)) fields.push(`<label><span data-msg="toolsUI.width">${escapeHtml(t('toolsUI.width'))}</span><input id="imageWidth" data-config="width" type="number" min="1" value="1200" /></label><label><span data-msg="toolsUI.height">${escapeHtml(t('toolsUI.height'))}</span><input id="imageHeight" data-config="height" type="number" min="1" value="630" /></label>`);
    return fields.join("");
  }

  async function processImageTool(tool, files, overlayFile) {
    const values = imageControlValues();
    if (tool.id === "color-convert") {
      const [red, green, blue] = parseColorValue(values.color); const [hue, saturation, light] = rgbToHsl(red, green, blue);
      const hex = rgbToHex(red, green, blue).toUpperCase();
      const canvas = document.createElement("canvas"); canvas.width = 480; canvas.height = 180;
      const context = canvas.getContext("2d"); context.fillStyle = hex; context.fillRect(0, 0, canvas.width, canvas.height);
      return { text: `${hex}\nRGB(${red}, ${green}, ${blue})\nHSL(${hue}, ${saturation}%, ${light}%)`, canvas };
    }
    if (["gradient-generator", "gradient-css", "solid-image"].includes(tool.id)) {
      const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.min(4096, values.width || 1200)); canvas.height = Math.max(1, Math.min(4096, values.height || 630));
      const context = canvas.getContext("2d");
      if (tool.id === "solid-image") context.fillStyle = values.color;
      else {
        const angle = values.gradientAngle * Math.PI / 180; const x = Math.cos(angle); const y = Math.sin(angle);
        const gradient = context.createLinearGradient(canvas.width * (0.5 - x / 2), canvas.height * (0.5 - y / 2), canvas.width * (0.5 + x / 2), canvas.height * (0.5 + y / 2));
        gradient.addColorStop(0, values.color); gradient.addColorStop(1, values.gradientEnd); context.fillStyle = gradient;
      }
      context.fillRect(0, 0, canvas.width, canvas.height);
      const code = tool.id === "solid-image" ? `background: ${values.color};` : `background: linear-gradient(${values.gradientAngle}deg, ${values.color}, ${values.gradientEnd});`;
      if (tool.id === "gradient-css") return { text: code, canvas };
      return { text: code, canvas, blob: await canvasBlob(canvas), name: `${tool.id}-${Date.now()}.png` };
    }
    if (!files.length) throw new Error(t('toolRun.selectImage'));
    if (tool.id === "image-pdf") {
      const images = await Promise.all(files.map(fileToJpeg));
      return { text: t('toolRun.pdf',{a:images.length}), blob: new Blob([pdfBytesFromJpegs(images)], { type: "application/pdf" }), name: `image-${Date.now()}.pdf` };
    }
    if (["exif-view", "gps-warning"].includes(tool.id)) return { text: exifSummary(new Uint8Array(await files[0].arrayBuffer())) };
    const batch = ["image-batch-compress"].includes(tool.id);
    const sourceFiles = batch ? files : [files[0]];
    const overlay = overlayFile ? await bitmapFromFile(overlayFile) : null;
    const outputs = [];
    let previewCanvas = null;
    for (const file of sourceFiles) {
      const bitmap = await bitmapFromFile(file);
      const effectiveTool = tool.id === "image-batch-compress" ? "image-compress" : ["exif-remove", "favicon-generator", "multi-icon-zip", "color-extract"].includes(tool.id) ? "image-format" : tool.id;
      let canvas = await imageCanvas(effectiveTool, bitmap, values, overlay);
      if (tool.id === "favicon-generator") {
        const resized = document.createElement("canvas"); resized.width = 32; resized.height = 32; resized.getContext("2d").drawImage(canvas, 0, 0, 32, 32); canvas = resized;
      }
      previewCanvas = canvas;
      if (tool.id === "color-extract") { releaseBitmap(bitmap); releaseBitmap(overlay); return { text: extractColors(canvas).join("\n"), canvas }; }
      if (tool.id === "exif-remove" && file.type === "image/jpeg") {
        const cleanBytes = stripJpegMetadata(new Uint8Array(await file.arrayBuffer()));
        const blob = new Blob([cleanBytes], { type: "image/jpeg" });
        outputs.push({ name: `${file.name.replace(/\.[^.]+$/, "")}-metadata-removed.jpg`, data: cleanBytes, blob });
        releaseBitmap(bitmap);
        continue;
      }
      if (tool.id === "multi-icon-zip") {
        const entries = [];
        for (const size of [16, 32, 48, 64, 128, 192, 512]) {
          const icon = document.createElement("canvas"); icon.width = size; icon.height = size; icon.getContext("2d").drawImage(canvas, 0, 0, size, size);
          entries.push({ name: `icon-${size}.png`, data: new Uint8Array(await (await canvasBlob(icon)).arrayBuffer()) });
        }
        releaseBitmap(bitmap); releaseBitmap(overlay);
        return { text: t('toolRun.icons'), canvas, blob: zipBlob(entries), name: `icons-${Date.now()}.zip` };
      }
      const format = tool.id === "image-format" || tool.id.includes("compress")
        ? values.format
        : tool.id === "exif-remove" && file.type === "image/webp" ? "image/webp" : "image/png";
      const blob = await canvasBlob(canvas, format, values.quality);
      const extension = blob.type === "image/jpeg" ? "jpg" : blob.type === "image/webp" ? "webp" : "png";
      outputs.push({ name: `${file.name.replace(/\.[^.]+$/, "")}-${tool.id}.${extension}`, data: new Uint8Array(await blob.arrayBuffer()), blob });
      releaseBitmap(bitmap);
    }
    releaseBitmap(overlay);
    if (outputs.length > 1) return { text: t('toolRun.images',{a:outputs.length}), canvas: previewCanvas, blob: zipBlob(outputs), name: `images-${Date.now()}.zip` };
    return { text: t('toolRun.output',{a:formatBytes(outputs[0].blob.size)}), canvas: previewCanvas, blob: outputs[0].blob, name: outputs[0].name };
  }

  function renderImageTool(tool) {
    const standalone = ["color-convert", "gradient-generator", "gradient-css", "solid-image"].includes(tool.id);
    const multiple = ["image-batch-compress", "image-pdf"].includes(tool.id);
    const fieldsMarkup = imageFields(tool.id);
    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form image-tool-form" data-workspace-kind="studio-preview">
      <div class="tool-studio-grid">
        <div class="tool-studio-controls">
          ${standalone ? "" : `${aerisDropzoneMarkup({
            id: "imageToolDropzone",
            inputId: "imageToolInput",
            title: t(multiple ? 'toolsUI.images' : 'toolsUI.image'),
            hint: t('toolsUI.imageLimits'),
            buttonText: multiple ? t('toolsUI.imagesMulti') : t('trial.pick'),
            accept: "image/png,image/jpeg,image/webp,image/gif",
            multiple,
          })}<div class="tool-file-manifest hidden" id="imageToolManifest" aria-live="polite"></div>`}
          ${tool.id === "image-watermark" ? `${aerisDropzoneMarkup({
            id: "imageOverlayDropzone",
            inputId: "imageOverlayInput",
            title: t('toolsUI.watermarkImage'),
            hint: t('toolsUI.transparent'),
            buttonText: t('toolsUI.pickWatermark'),
            accept: "image/*",
            multiple: false,
          })}<div class="tool-file-manifest hidden" id="imageOverlayManifest" aria-live="polite"></div>` : ""}
          ${fieldsMarkup ? `<div class="tool-options">${fieldsMarkup}</div>` : ""}
          <div class="tool-command-row"><button class="primary" id="runImageToolBtn" type="button" data-msg="toolsUI.start">${escapeHtml(t('toolsUI.start'))}</button><button class="button-secondary" id="downloadImageToolBtn" type="button" disabled data-msg="workflow.download">${escapeHtml(t('workflow.download'))}</button><button class="button-ghost" id="copyImageTextBtn" type="button" data-msg="toolsUI.copyInfo">${escapeHtml(t('toolsUI.copyInfo'))}</button></div>
        </div>
        <div class="tool-studio-stage">
          <div class="tool-pane-head"><span data-msg="toolsUI.preview">${escapeHtml(t('toolsUI.preview'))}</span><small data-msg="toolsUI.compareImage">${escapeHtml(t('toolsUI.compareImage'))}</small></div>
          <div class="image-preview" id="imageToolPreview"><span class="image-preview-placeholder" data-msg="toolsUI.processed">${escapeHtml(t('toolsUI.processed'))}</span></div>
          <pre class="file-result" id="imageToolResult" data-msg="toolsUI.waiting">${escapeHtml(t('toolsUI.waiting'))}</pre>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;
    currentDownload = null;
    if (!standalone) {
      bindAerisDropzone({ dropzoneId: "imageToolDropzone", inputId: "imageToolInput", manifestId: "imageToolManifest", emptyLabel: t('search.image'), maxPreview: 4 });
    }
    if (tool.id === "image-watermark") {
      bindAerisDropzone({ dropzoneId: "imageOverlayDropzone", inputId: "imageOverlayInput", manifestId: "imageOverlayManifest", emptyLabel: t('toolRun.watermark'), maxPreview: 1 });
    }
    byId("runImageToolBtn").addEventListener("click", async () => {
      const button = byId("runImageToolBtn"); button.disabled = true; setMessage(t('toolRun.processing'));
      try {
        const files = standalone ? [] : await readLocalFiles(byId("imageToolInput"), 20, 50 * 1024 * 1024);
        const result = await processImageTool(tool, files, byId("imageOverlayInput")?.files?.[0]);
        byId("imageToolResult").textContent = result.text || t('toolRun.done');
        const preview = byId("imageToolPreview"); preview.innerHTML = "";
        if (result.canvas) { const shown = document.createElement("canvas"); const scale = Math.min(1, 720 / result.canvas.width, 460 / result.canvas.height); shown.width = Math.max(1, Math.round(result.canvas.width * scale)); shown.height = Math.max(1, Math.round(result.canvas.height * scale)); shown.getContext("2d").drawImage(result.canvas, 0, 0, shown.width, shown.height); preview.appendChild(shown); }
        else { preview.innerHTML = `<span class="image-preview-placeholder">${escapeHtml(t('toolRun.document'))}</span>`; }
        currentDownload = result.blob ? { blob: result.blob, name: result.name } : null;
        byId("downloadImageToolBtn").disabled = !currentDownload;
        setMessage(t('toolRun.localDone'));
      } catch (error) { setMessage(error.message, true); }
      finally { button.disabled = false; }
    });
    byId("downloadImageToolBtn").addEventListener("click", () => currentDownload && downloadBlob(currentDownload.name, currentDownload.blob));
    byId("copyImageTextBtn").addEventListener("click", (event) => copyText(byId("imageToolResult").textContent, event.currentTarget));
    bindConfigControls();
  }

  return {
    clearDownload, renderFileTool, canvasBlob, releaseBitmap, bitmapFromFile, imageCanvas, renderImageTool,
  };
}
