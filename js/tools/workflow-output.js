export function createWorkflowOutput(host) {
  const {
    wfText, statusText, CAPABILITY_REGISTRY, currentSessionKey, currentLastOutput, byId,
    createResource, cleanupResource, primitive, formatBytes, escapeHtml, getSessionState,
    renderInspector, downloadBlob,
  } = host;
  let previewUrl = "";
  let extraPreviewUrls = [];

  function renderItemResults(items = []) {
    const target = byId("workflowItemResults");
    if (!target) return;
    target.classList.toggle("hidden", !items.length);
    target.innerHTML = items.map((item) => `<p data-status="${item.status}"><strong>${escapeHtml(item.name)}</strong><span>${item.status === "success" ? wfText('success') : wfText('failure', {a:escapeHtml(item.error || wfText('error'))})}</span></p>`).join("");
  }

  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = "";
    for (const url of extraPreviewUrls) {
      try { URL.revokeObjectURL(url); } catch (_) {}
    }
    extraPreviewUrls = [];
    const preview = byId("workflowResultPreview");
    if (preview) preview.innerHTML = "";
  }

  async function releaseLastOutput(targetSession = null) {
    const session = targetSession || getSessionState();
    if (!targetSession || currentSessionKey() === currentSessionKey(session.workflowId)) {
      clearPreview();
    }
    if (session.lastOutput) await cleanupResource(session.lastOutput);
    session.lastOutput = null;
    session.downloadBundle = null;
    session.outputSummary = null;
    session.copyStatus = "";
    session.downloadDone = false;
  }

  function renderTypedOutputCard(kind, detailHtml) {
    const typed = byId("workflowTypedOutput");
    if (!typed) return;
    if (!kind) {
      typed.innerHTML = "";
      typed.classList.add("hidden");
      return;
    }
    typed.classList.remove("hidden");
    typed.dataset.outputKind = kind;
    typed.innerHTML = detailHtml;
    typed.querySelectorAll("[data-focus-failed-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        host.selectedStepId = btn.dataset.focusFailedStep;
        renderInspector();
      });
    });
    typed.querySelectorAll("[data-wf-download-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.wfDownloadItem);
        const out = currentLastOutput();
        if (!out || out.type !== "image-list" || !Array.isArray(out.value)) return;
        const entry = out.value[idx];
        const blob = entry?.resource?.value || entry?.value;
        const name = entry?.resource?.name || entry?.name || `image-${idx + 1}.png`;
        if (blob) downloadBlob(name, blob);
      });
    });
  }

  function renderPreviewForOutput(resource) {
    clearPreview();
    const container = byId("workflowResultPreview");
    if (!container || !resource) return;
    if (resource.type === "image" && resource.value) {
      previewUrl = URL.createObjectURL(resource.value);
      const image = document.createElement("img");
      image.src = previewUrl;
      image.alt = wfText('previewImage');
      container.appendChild(image);
      return;
    }
    if (resource.type === "image-list" && Array.isArray(resource.value)) {
      const succeeded = resource.value.filter((item) => item.status === "success" && (item.resource?.value || item.value));
      if (!succeeded.length) return;
      const gallery = document.createElement("div");
      gallery.className = "wf-image-gallery";
      succeeded.slice(0, 12).forEach((item, index) => {
        const blob = item.resource?.value || item.value;
        const name = item.resource?.name || item.name || `result-${index + 1}`;
        const url = URL.createObjectURL(blob);
        extraPreviewUrls.push(url);
        const card = document.createElement("div");
        card.className = "wf-image-thumb-card";
        const img = document.createElement("img");
        img.src = url;
        img.alt = wfText('resultName', {a:name});
        const caption = document.createElement("span");
        caption.textContent = name;
        caption.title = name;
        card.append(img, caption);
        gallery.appendChild(card);
      });
      container.appendChild(gallery);
    }
  }

  function restoreSessionResultUi(session) {
    if (!session) return;
    const textTarget = byId("workflowResultText");
    const textWrap = byId("workflowResultTextWrap");
    const textLabel = byId("workflowResultTextLabel");
    const copyButton = byId("copyWorkflowResultBtn");
    const downloadButton = byId("downloadWorkflowResultBtn");
    const statusesEl = byId("workflowStepStatuses");

    if (statusesEl) {
      const statuses = session.lastStatuses || [];
      statusesEl.innerHTML = statuses.map((status, index) => `<div data-workflow-step-status="${status.id}" data-status="${status.status}"><span>${index + 1}. ${escapeHtml(CAPABILITY_REGISTRY[status.tool_id]?.name || status.tool_id)}</span><strong>${statusText(status.status)}${status.duration_ms ? ` · ${status.duration_ms} ms` : ""}</strong>${status.error ? `<small>${escapeHtml(status.error)}</small>` : ""}</div>`).join("");
    }

    const summary = session.outputSummary;
    if (!summary) return;
    if (textTarget) textTarget.value = summary.resultText || "";
    if (textWrap) textWrap.classList.toggle("hidden", Boolean(summary.resultTextHidden));
    if (textLabel) textLabel.textContent = summary.resultTextLabel || wfText('finalResult');
    if (copyButton) {
      copyButton.disabled = !summary.canCopy;
      copyButton.textContent = session.copyStatus || copyButton.dataset.originalLabel || wfText('copyResult');
    }
    if (downloadButton) {
      downloadButton.disabled = !summary.canDownload;
      downloadButton.textContent = downloadButton.dataset.originalLabel || wfText('downloadResult');
    }
    renderTypedOutputCard(summary.kind, summary.detailHtml);
    renderPreviewForOutput(session.lastOutput);
  }

  function displayErrorOutput(error, targetSession = null) {
    const session = targetSession || getSessionState();
    const statuses = session.lastStatuses || host.lastStatuses || [];
    const failedStep = statuses.find((s) => s.status === "failed");
    const stepName = failedStep ? (CAPABILITY_REGISTRY[failedStep.tool_id]?.name || failedStep.tool_id) : "";
    const errObj = { stepId: failedStep?.id || "", message: error.message };
    session.runError = errObj;
    const detailHtml = `
      <div class="wf-output-banner" data-tone="error">
        <div>
          <strong>${failedStep ? wfText('stepFailed', {a:escapeHtml(stepName)}) : wfText('notRun')}</strong>
          <p>${escapeHtml(error.message)}</p>
        </div>
        ${failedStep ? `<button class="button-secondary" type="button" data-focus-failed-step="${failedStep.id}">${escapeHtml(wfText('find'))}</button>` : ""}
      </div>
    `;
    session.outputSummary = {
      kind: "error",
      detailHtml,
      resultText: error.message,
      resultTextLabel: wfText('detail'),
      resultTextHidden: false,
      canCopy: false,
      canDownload: false,
    };
    if (currentSessionKey() === currentSessionKey(session.workflowId)) {
      host.lastRunError = errObj;
      byId("workflowResultTextWrap")?.classList.remove("hidden");
      if (byId("workflowResultTextLabel")) byId("workflowResultTextLabel").textContent = wfText('detail');
      renderTypedOutputCard("error", detailHtml);
    }
  }

  async function buildImageListDownloadArchive(resource) {
    const items = Array.isArray(resource?.value) ? resource.value : [];
    const entries = [];
    for (const item of items) {
      if (item.status === "failed") continue;
      const child = item.resource || item;
      const blob = child?.value || child;
      if (!blob || typeof blob.arrayBuffer !== "function") continue;
      entries.push({
        name: child.name || item.name || `image-${entries.length + 1}.png`,
        data: new Uint8Array(await blob.arrayBuffer()),
      });
    }
    if (!entries.length) return null;
    return createResource("archive", primitive("zipBlob")(entries), {
      name: "workflow-images.zip",
      mime: "application/zip",
      owned: true,
    });
  }

  function displayOutput(resource, targetSession = null, downloadArchive = null) {
    const session = targetSession || getSessionState();
    const isCurrent = currentSessionKey() === currentSessionKey(session.workflowId);
    session.runError = null;
    session.copyStatus = "";
    session.downloadDone = false;

    let summary = null;
    if (resource.type === "text") {
      const value = String(resource.value);
      const blob = new Blob([value], { type: resource.mime || "text/plain;charset=utf-8" });
      session.lastOutput = createResource("file", blob, { name: resource.name || "workflow-result.txt", mime: blob.type, owned: true });
      const lines = value ? value.split(/\r?\n/).length : 0;
      summary = {
        kind: "text",
        detailHtml: `<div class="wf-output-banner" data-tone="success"><div><strong>${escapeHtml(wfText('textDone'))}</strong><p>${escapeHtml(wfText('metrics', {a:resource.name||'workflow-result.txt',b:value.length,c:lines}))}</p></div></div>`,
        resultText: value,
        resultTextLabel: wfText('outputText'),
        resultTextHidden: false,
        canCopy: true,
        canDownload: true,
      };
    } else if (resource.type === "json") {
      const formatted = JSON.stringify(resource.value, null, 2);
      const blob = new Blob([formatted], { type: "application/json" });
      session.lastOutput = createResource("file", blob, { name: resource.name || "workflow-result.json", mime: blob.type, owned: true });
      const countText = Array.isArray(resource.value) ? wfText('records', {a:resource.value.length}) : wfText('jsonObject');
      summary = {
        kind: "json",
        detailHtml: `<div class="wf-output-banner" data-tone="success"><div><strong>${escapeHtml(wfText('jsonDone'))}</strong><p>${escapeHtml(resource.name || "workflow.json")} · ${countText} · ${formatBytes(blob.size)}</p></div></div>`,
        resultText: formatted,
        resultTextLabel: wfText('outputJson'),
        resultTextHidden: false,
        canCopy: true,
        canDownload: true,
      };
    } else if (resource.type === "image") {
      session.lastOutput = resource;
      summary = {
        kind: "image",
        detailHtml: `<div class="wf-output-banner" data-tone="success"><div><strong>${escapeHtml(wfText('imageDone'))}</strong><p>${escapeHtml(resource.name || "output-image")} · ${escapeHtml(resource.mime || resource.value?.type || "")} · ${formatBytes(resource.value?.size || 0)}</p></div></div>`,
        resultText: wfText('bytes', {a:resource.name || wfText('results'),b:resource.mime || resource.value?.type || "",c:resource.value?.size ?? 0}),
        resultTextLabel: wfText('finalResult'),
        resultTextHidden: true,
        canCopy: false,
        canDownload: true,
      };
    } else if (resource.type === "image-list") {
      session.lastOutput = resource;
      session.downloadBundle = downloadArchive || null;
      const allItems = Array.isArray(resource.value) ? resource.value : [];
      const succeeded = allItems.filter((item) => item.status === "success");
      const failedCount = allItems.length - succeeded.length;
      const downloadButtons = allItems.map((item, idx) => {
        if (item.status !== "success") return "";
        const outName = item.resource?.name || item.name || `image-${idx + 1}`;
        return `<button class="button-ghost wf-node-act" type="button" data-wf-download-item="${idx}">${escapeHtml(wfText('download', {a:outName}))}</button>`;
      }).join("");
      summary = {
        kind: "image-list",
        detailHtml: `
          <div class="wf-output-banner" data-tone="success">
            <div>
              <strong>${escapeHtml(wfText('imagesDone'))}</strong>
              <p>${escapeHtml(wfText('imageCount', {a:succeeded.length,b:failedCount?wfText('imageFailures',{a:failedCount}):''}))}</p>
              ${downloadButtons ? `<div class="wf-item-downloads">${downloadButtons}</div>` : ""}
            </div>
          </div>
        `,
        resultText: succeeded.map((item) => `${item.resource?.name || item.name}: ${formatBytes(item.resource?.value?.size || 0)}`).join("\n"),
        resultTextLabel: wfText('imageList'),
        resultTextHidden: true,
        canCopy: false,
        canDownload: Boolean(downloadArchive || succeeded.length),
      };
    } else if (resource.type === "archive" || resource.type === "file") {
      session.lastOutput = resource;
      const itemCount = Array.isArray(resource.items) ? resource.items.filter((i) => i.status === "success").length : 0;
      summary = {
        kind: "archive",
        detailHtml: `<div class="wf-output-banner" data-tone="success"><div><strong>${resource.type === "archive" ? wfText('zipDone') : wfText('fileDone')}</strong><p>${escapeHtml(resource.name || "workflow-results.zip")} · ${formatBytes(resource.value?.size || 0)}${itemCount ? wfText('successCount', {a:itemCount}) : ""}</p></div></div>`,
        resultText: wfText('bytes', {a:resource.name || wfText('results'),b:resource.mime || resource.value?.type || "",c:resource.value?.size ?? 0}),
        resultTextLabel: wfText('finalResult'),
        resultTextHidden: true,
        canCopy: false,
        canDownload: true,
      };
    } else {
      session.lastOutput = resource;
      summary = {
        kind: "text",
        detailHtml: `<div class="wf-output-banner" data-tone="success"><div><strong>${escapeHtml(wfText('finished'))}</strong></div></div>`,
        resultText: wfText('finished'),
        resultTextLabel: wfText('finalResult'),
        resultTextHidden: false,
        canCopy: false,
        canDownload: false,
      };
    }

    session.outputSummary = summary;
    if (isCurrent) {
      host.lastRunError = null;
      restoreSessionResultUi(session);
    }
  }

  return {
    renderItemResults, clearPreview, releaseLastOutput, renderTypedOutputCard,
    restoreSessionResultUi, displayErrorOutput, buildImageListDownloadArchive, displayOutput,
  };
}
