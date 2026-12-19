export function createWorkflowInput(host) {
  const {
    wfText, currentActiveRun, byId, selectedWorkflow, fileSizeTotal, getWorkflowInputPolicy,
    fileMatchErrorForPolicy, validateInputFilesForPolicy, formatBytes, escapeHtml,
    createEmptySessionState, getSessionState,
  } = host;
  function renderInputValidation(session) {
    const el = byId("workflowInputValidation");
    if (!el) return;
    const validation = session?.inputValidation;
    if (!validation?.message) {
      el.innerHTML = "";
      el.classList.add("hidden");
      delete el.dataset.tone;
      return;
    }
    el.dataset.tone = validation.tone || "error";
    el.classList.remove("hidden");
    el.innerHTML = `<span>${escapeHtml(validation.message)}</span>`;
  }

  function reconcileSessionFilesWithPolicy(workflow, session) {
    const policy = getWorkflowInputPolicy(workflow);
    if (!session) return policy;
    if (!policy.ready || !policy.acceptsFiles) {
      if (session.queuedFiles.length || session.rejectedFiles.length) {
        session.queuedFiles = [];
        session.rejectedFiles = [];
        session.inputValidation = null;
      }
      return policy;
    }

    const survivingQueue = [];
    const movedRejected = [];
    for (const file of session.queuedFiles) {
      const issue = fileMatchErrorForPolicy(policy, file);
      if (issue) {
        movedRejected.push({ file, kind: "type", reason: issue });
      } else if (survivingQueue.length >= policy.maxFiles) {
        movedRejected.push({ file, kind: "over-limit", reason: wfText('over', {a:policy.maxFiles}) });
      } else if (fileSizeTotal(survivingQueue) + Number(file.size || 0) > policy.maxBytes) {
        movedRejected.push({ file, kind: "size", reason: wfText('fileLimit') });
      } else {
        survivingQueue.push(file);
      }
    }

    if (movedRejected.length) {
      session.queuedFiles = survivingQueue;
      session.rejectedFiles = [...movedRejected, ...session.rejectedFiles];
    }

    if (session.rejectedFiles.length) {
      // Check if only valid-type rejected files exist and whether queued + validRejected now fit!
      const typeBad = [];
      const candidateGood = [];
      for (const entry of session.rejectedFiles) {
        const issue = fileMatchErrorForPolicy(policy, entry.file);
        if (issue) typeBad.push({ file: entry.file, kind: "type", reason: issue });
        else candidateGood.push(entry.file);
      }
      const combined = [...session.queuedFiles, ...candidateGood];
      const fitCheck = candidateGood.length ? validateInputFilesForPolicy(policy, combined) : { valid: false };
      if (fitCheck.valid) {
        session.queuedFiles = combined;
        session.rejectedFiles = typeBad;
        session.inputValidation = typeBad.length
          ? { tone: "error", message: wfText('queuedRest', {a:candidateGood.length,b:typeBad.length}) }
          : { tone: "info", message: wfText('readyAll', {a:combined.length,b:policy.unitLabel}) };
      } else if (candidateGood.length) {
        const combinedCheck = validateInputFilesForPolicy(policy, combined);
        session.rejectedFiles = [
          ...typeBad,
          ...candidateGood.map((file) => ({
            file,
            kind: combinedCheck.reason === "size" ? "size" : "over-limit",
            reason: combinedCheck.reason === "size" ? wfText('overSize') : wfText('overflow', {a:combined.length,b:policy.maxFiles}),
          })),
        ];
        session.inputValidation = {
          tone: "error",
          message: combinedCheck.message || wfText('reduce'),
        };
      } else if (typeBad.length) {
        session.rejectedFiles = typeBad;
        session.inputValidation = {
          tone: "error",
          message: wfText('removeBad', {a:typeBad.length}),
        };
      }
    } else if (session.inputValidation?.tone === "error") {
      const qCheck = validateInputFilesForPolicy(policy, session.queuedFiles);
      if (qCheck.valid || !session.queuedFiles.length) session.inputValidation = null;
    }

    return policy;
  }

  function handleIncomingWorkflowFiles(workflow, incomingFiles, { mode = "replace" } = {}) {
    if (!workflow) return;
    const policy = getWorkflowInputPolicy(workflow);
    const session = getSessionState(workflow.id, workflow);
    const incoming = [...(incomingFiles || [])].filter(Boolean);
    if (!incoming.length) return;

    if (!policy.ready || !policy.acceptsFiles) {
      session.rejectedFiles = incoming.map((file) => ({ file, kind: "type", reason: policy.hint }));
      session.inputValidation = { tone: "error", message: policy.hint };
      renderSelectedFilesManifest();
      return;
    }

    const baseQueued = mode === "append" ? [...session.queuedFiles] : [];
    const baseRejected = mode === "append" ? [...session.rejectedFiles.filter((e) => e.kind !== "type")] : [];
    const compatible = [];
    const badType = [];

    for (const file of incoming) {
      const issue = fileMatchErrorForPolicy(policy, file);
      if (issue) badType.push({ file, kind: "type", reason: issue });
      else compatible.push(file);
    }

    const stagedGood = [...baseRejected.map((e) => e.file), ...compatible];
    const combined = [...baseQueued, ...stagedGood];

    if (!stagedGood.length && badType.length) {
      session.queuedFiles = baseQueued;
      session.rejectedFiles = badType;
      session.inputValidation = {
        tone: "error",
        message: wfText('unsupportedList', {a:badType.length,b:badType.slice(0, 3).map((b) => b.file.name).join("、"),c:badType.length > 3 ? wfText('etc') : ""}),
      };
      renderSelectedFilesManifest();
      return;
    }

    const check = validateInputFilesForPolicy(policy, combined);
    if (check.valid && !badType.length) {
      session.queuedFiles = combined;
      session.rejectedFiles = [];
      session.inputValidation = null;
      renderSelectedFilesManifest();
      return;
    }

    if (check.valid && badType.length) {
      session.queuedFiles = combined;
      session.rejectedFiles = badType;
      session.inputValidation = {
        tone: "error",
        message: wfText('remainingFiles', {a:badType.length,b:combined.length,c:policy.unitLabel}),
      };
      renderSelectedFilesManifest();
      return;
    }

    // Over count or over size: NEVER push over-limit items into executable queuedFiles, and NEVER silently truncate!
    session.queuedFiles = baseQueued;
    const tagReason = check.reason === "size"
      ? wfText('sizeOver', {a:formatBytes(fileSizeTotal(combined)),b:formatBytes(policy.maxBytes)})
      : wfText('notQueued', {a:combined.length,b:policy.maxFiles});
    session.rejectedFiles = [
      ...badType,
      ...stagedGood.map((file) => ({
        file,
        kind: check.reason === "size" ? "size" : "over-limit",
        reason: tagReason,
      })),
    ];
    session.inputValidation = {
      tone: "error",
      message: check.message,
      excessCount: check.excessCount || 0,
      excessBytes: check.excessBytes || 0,
    };
    renderSelectedFilesManifest();
  }

  function renderInputControls(workflow) {
    const policy = getWorkflowInputPolicy(workflow);
    const session = workflow ? getSessionState(workflow.id, workflow) : createEmptySessionState();
    reconcileSessionFilesWithPolicy(workflow, session);

    byId("workflowTextInputWrap")?.classList.toggle("hidden", !policy.acceptsText);
    const textInput = byId("workflowTextInput");
    if (textInput && policy.acceptsText && textInput.value !== (session.textInput || "")) {
      textInput.value = session.textInput || "";
    }

    byId("workflowFileInputWrap")?.classList.toggle("hidden", !policy.acceptsFiles);
    byId("workflowBatchToggleWrap")?.classList.toggle("hidden", !policy.supportsBatch);
    const batchToggle = byId("workflowBatchToggle");
    if (batchToggle) {
      if (!policy.supportsBatch) {
        session.batchRequested = false;
        batchToggle.checked = false;
      } else {
        if (!session.batchTouched) session.batchRequested = Boolean(policy.requiresBatch);
        batchToggle.checked = Boolean(session.batchRequested);
      }
    }
    const batchLabel = byId("workflowBatchToggleLabel");
    if (batchLabel) {
      batchLabel.textContent = policy.supportsArchive ? wfText('batchZip') : wfText('batchQueue');
    }

    const fileInput = byId("workflowFileInput");
    if (fileInput) {
      fileInput.multiple = Boolean(policy.multiple);
      fileInput.accept = policy.accept || "";
    }
    if (byId("workflowFileInputLabel")) byId("workflowFileInputLabel").textContent = policy.label;
    if (byId("workflowFileDropSub")) byId("workflowFileDropSub").textContent = policy.dropSub || wfText('drop');
    if (byId("workflowInputHint")) byId("workflowInputHint").textContent = policy.hint;

    const runBtn = byId("runWorkflowBtn");
    if (runBtn) runBtn.disabled = !policy.ready || Boolean(currentActiveRun());
    renderSelectedFilesManifest();
  }

  function renderSelectedFilesManifest() {
    const container = byId("workflowSelectedFiles");
    const workflow = selectedWorkflow();
    if (!container) return;
    if (!workflow) {
      renderInputValidation(null);
      container.innerHTML = "";
      container.classList.add("hidden");
      return;
    }
    const policy = getWorkflowInputPolicy(workflow);
    const session = getSessionState(workflow.id, workflow);
    renderInputValidation(session);

    const queued = session.queuedFiles || [];
    const rejected = session.rejectedFiles || [];
    if (!queued.length && !rejected.length) {
      container.innerHTML = "";
      container.classList.add("hidden");
      return;
    }

    const queuedBytes = fileSizeTotal(queued);
    const stagedBytes = fileSizeTotal([...queued, ...rejected.filter((e) => e.kind !== "type").map((e) => e.file)]);
    container.classList.remove("hidden");
    container.innerHTML = `
      <div class="wf-files-head">
        <div class="wf-files-summary">
          <span class="wf-files-count-pill">${escapeHtml(wfText('queued', {a:queued.length,b:policy.maxFiles,c:policy.unitLabel}))}</span>
          <span>${escapeHtml(wfText('total', {a:formatBytes(queuedBytes),b:formatBytes(policy.maxBytes)}))}</span>
        </div>
        <div class="wf-files-actions">
          ${policy.multiple ? `<button class="button-ghost wf-files-append" type="button" id="appendWorkflowFilesBtn">${escapeHtml(wfText('addMore'))}</button>` : ""}
          <button class="button-ghost wf-files-clear" type="button" id="clearWorkflowFilesBtn">${escapeHtml(wfText('clearAll'))}</button>
        </div>
      </div>
      ${queued.length ? `
        <ul class="wf-files-list" id="workflowReadyFileList" aria-label="${escapeHtml(wfText('fileQueue'))}">
          ${queued.map((file, index) => `
            <li data-wf-file-idx="${index}">
              <div class="wf-file-main">
                <span class="wf-file-index">${index + 1}.</span>
                <span class="wf-file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</span>
              </div>
              <div class="wf-file-meta">
                <span>${formatBytes(file.size)}</span>
                <span class="wf-file-status" data-tone="ok">${escapeHtml(wfText('ready'))}</span>
                <button class="wf-file-remove" type="button" data-wf-remove-file="${index}" aria-label="${escapeHtml(wfText('removeFile', {a:file.name}))}" title="${escapeHtml(wfText('removeThis'))}">${escapeHtml(wfText('removeItem'))}</button>
              </div>
            </li>
          `).join("")}
        </ul>
      ` : ""}
      ${rejected.length ? `
        <div class="wf-rejected-section" id="workflowRejectedFilesSection">
          <div class="wf-files-head">
            <span>${escapeHtml(wfText('rejected', {a:rejected.length,b:queued.length+rejected.filter(e=>e.kind!=='type').length,c:policy.maxFiles,d:formatBytes(stagedBytes)}))}</span>
            <button class="button-ghost wf-files-clear" type="button" id="clearRejectedFilesBtn">${escapeHtml(wfText('clearRejected'))}</button>
          </div>
          <ul class="wf-files-list wf-files-list--rejected" id="workflowRejectedFileList" aria-label="${escapeHtml(wfText('excluded'))}">
            ${rejected.map((entry, index) => `
              <li class="is-rejected" data-wf-rejected-idx="${index}">
                <div class="wf-file-main">
                  <span class="wf-file-index">•</span>
                  <span class="wf-file-name" title="${escapeHtml(entry.file.name)}">${escapeHtml(entry.file.name)}</span>
                </div>
                <div class="wf-file-meta">
                  <span>${formatBytes(entry.file.size)}</span>
                  <span class="wf-file-status" data-tone="error">${escapeHtml(entry.reason)}</span>
                  <button class="wf-file-remove" type="button" data-wf-remove-rejected="${index}" aria-label="${escapeHtml(wfText('removeRejected', {a:entry.file.name}))}" title="${escapeHtml(wfText('removeEntry'))}">${escapeHtml(wfText('removeItem'))}</button>
                </div>
              </li>
            `).join("")}
          </ul>
        </div>
      ` : ""}
    `;

    byId("appendWorkflowFilesBtn")?.addEventListener("click", () => {
      const fileInput = byId("workflowFileInput");
      if (!fileInput) return;
      host.pendingFilePickerMode = "append";
      fileInput.value = "";
      fileInput.click();
    });

    byId("clearWorkflowFilesBtn")?.addEventListener("click", () => {
      session.queuedFiles = [];
      session.rejectedFiles = [];
      session.inputValidation = null;
      const fileInput = byId("workflowFileInput");
      if (fileInput) fileInput.value = "";
      renderSelectedFilesManifest();
    });

    byId("clearRejectedFilesBtn")?.addEventListener("click", () => {
      session.rejectedFiles = [];
      session.inputValidation = null;
      renderSelectedFilesManifest();
    });

    container.querySelectorAll("[data-wf-remove-file]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.wfRemoveFile);
        if (!Number.isInteger(idx) || idx < 0 || idx >= session.queuedFiles.length) return;
        session.queuedFiles.splice(idx, 1);
        reconcileSessionFilesWithPolicy(workflow, session);
        renderSelectedFilesManifest();
      });
    });

    container.querySelectorAll("[data-wf-remove-rejected]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.wfRemoveRejected);
        if (!Number.isInteger(idx) || idx < 0 || idx >= session.rejectedFiles.length) return;
        session.rejectedFiles.splice(idx, 1);
        reconcileSessionFilesWithPolicy(workflow, session);
        renderSelectedFilesManifest();
      });
    });
  }

  return {
    handleIncomingWorkflowFiles, renderInputControls, renderSelectedFilesManifest,
  };
}
