export function createWorkflowRunner({
  root, wfText, CAPABILITY_REGISTRY, isPlainObject, cloneJson, outputTypesFor, validateStepSequence,
  validateWorkflow, requirePermission, formatTypesLabel, formatBytes,
}) {
  const MAX_FILES = 50;
  const MAX_IMAGES = 20;
  const MAX_TOTAL_BYTES = 50 * 1024 * 1024;

  function createResource(type, value, metadata = {}) {
    return { type, value, name: metadata.name || "", mime: metadata.mime || "", owned: Boolean(metadata.owned), cleanup: metadata.cleanup || null, items: metadata.items || null };
  }

  async function cleanupResource(resource) {
    if (!resource) return;
    try {
      if (typeof resource.cleanup === "function") await resource.cleanup();
      if (resource.value && typeof resource.value.close === "function") resource.value.close();
      if (Array.isArray(resource.value)) {
        for (const item of resource.value) {
          if (item?.resource) await cleanupResource(item.resource);
          else if (item?.value && typeof item.value.close === "function") item.value.close();
        }
      }
    } catch (_) {
      // Cleanup is best-effort and must not replace the original workflow error.
    }
  }

  function abortError() {
    const error = new Error(wfText('cancelledRun'));
    error.name = "AbortError";
    return error;
  }

  function throwIfAborted(signal) {
    if (signal?.aborted) throw abortError();
  }

  function primitive(name) {
    const value = root.WYJTools?.primitives?.[name];
    if (typeof value !== "function") throw new Error(wfText('primitive', {a:name}));
    return value;
  }

  function namedBlob(blob, name) {
    if (typeof File === "function") return new File([blob], name || "workflow-file", { type: blob.type || "application/octet-stream", lastModified: Date.now() });
    try { Object.defineProperty(blob, "name", { value: name || "workflow-file", configurable: true }); } catch (_) { /* Blob still remains usable. */ }
    return blob;
  }

  function imageDefaults(config = {}) {
    return {
      width: Number(config.width || 0), height: Number(config.height || 0), scale: 100,
      quality: Number(config.quality || 0.85), format: config.format || "image/png", angle: 0,
      flip: "horizontal", radius: 0, text: config.text || "WYJ", color: config.color || "#ffffff",
      background: "#ffffff", x: 0, y: 0, regionWidth: 100, regionHeight: 100,
      blur: 0, gradientEnd: "#000000", gradientAngle: 0,
    };
  }

  async function runTextCapability(toolId, resource, config, signal) {
    throwIfAborted(signal);
    if (toolId === "text-encoding") {
      const file = resource.value;
      const text = await primitive("decodeLocalText")(file, config.encoding);
      throwIfAborted(signal);
      return createResource("text", text, { name: `${resource.name || file.name || "text"}.txt`, mime: "text/plain;charset=utf-8", owned: true });
    }
    if (toolId === "csv-json") {
      const rows = primitive("validateCsvTable")(primitive("parseCsv")(String(resource.value)), resource.name || "CSV");
      const headers = rows.shift() || [];
      const names = headers.map((header, index) => String(header).trim() || `column_${index + 1}`);
      if (new Set(names).size !== names.length) throw new Error(wfText('csvHeader'));
      const value = rows.map((row) => Object.fromEntries(names.map((header, index) => [header, row[index] ?? ""])));
      return createResource("json", value, { name: "workflow.json", mime: "application/json", owned: true });
    }
    if (toolId === "json-csv") {
      const value = resource.value;
      if (!Array.isArray(value) || value.some((item) => !isPlainObject(item))) throw new Error(wfText('objectList'));
      const headers = [...new Set(value.flatMap((item) => Object.keys(item)))];
      const text = primitive("csvString")([headers, ...value.map((item) => headers.map((header) => item[header] ?? ""))]);
      return createResource("text", text, { name: "workflow.csv", mime: "text/csv;charset=utf-8", owned: true });
    }
    if (toolId === "text-split") {
      const lines = String(resource.value || "").replace(/\r\n?/g, "\n").split("\n");
      if (lines[lines.length - 1] === "") lines.pop();
      if (!lines.length) throw new Error(wfText('emptyRows'));
      const entries = [];
      for (let index = 0; index < lines.length; index += config.lines) {
        throwIfAborted(signal);
        entries.push({ name: `part-${String(entries.length + 1).padStart(3, "0")}.txt`, data: new TextEncoder().encode(lines.slice(index, index + config.lines).join("\n")) });
      }
      return createResource("archive", primitive("zipBlob")(entries), { name: "workflow-text-parts.zip", mime: "application/zip", owned: true });
    }
    const option = toolId === "sort-lines" ? config.order : "";
    const text = primitive("runTextOperation")(toolId, String(resource.value ?? ""), "", "", option);
    return createResource("text", text, { name: resource.name || "workflow.txt", mime: "text/plain;charset=utf-8", owned: true });
  }

  async function transformImageItem(toolId, item, config, signal) {
    throwIfAborted(signal);
    const source = item.resource || item;
    const blob = source.value;
    const sourceName = source.name || "image";
    if (toolId === "exif-remove" && (source.mime || blob.type) === "image/jpeg") {
      const bytes = new Uint8Array(await blob.arrayBuffer());
      throwIfAborted(signal);
      const clean = primitive("stripJpegMetadata")(bytes);
      return createResource("image", new Blob([clean], { type: "image/jpeg" }), { name: sourceName.replace(/\.[^.]+$/, "") + "-clean.jpg", mime: "image/jpeg", owned: true });
    }
    const input = namedBlob(blob, sourceName);
    const bitmap = await primitive("bitmapFromFile")(input);
    let canvas = null;
    try {
      throwIfAborted(signal);
      const canvasTool = toolId === "exif-remove" || toolId === "image-format" ? "image-format" : toolId;
      const values = imageDefaults(config);
      if (toolId !== "image-format") values.format = source.mime || blob.type || "image/png";
      canvas = await primitive("imageCanvas")(canvasTool, bitmap, values);
      throwIfAborted(signal);
      const mime = toolId === "image-format" ? config.format : (source.mime || blob.type || "image/png");
      const safeMime = ["image/png", "image/jpeg", "image/webp"].includes(mime) ? mime : "image/png";
      const output = await primitive("canvasBlob")(canvas, safeMime, toolId === "image-format" ? config.quality : 0.92);
      throwIfAborted(signal);
      const extension = safeMime === "image/jpeg" ? "jpg" : safeMime === "image/webp" ? "webp" : "png";
      return createResource("image", output, { name: `${sourceName.replace(/\.[^.]+$/, "")}-${toolId}.${extension}`, mime: safeMime, owned: true });
    } finally {
      if (canvas) { canvas.width = 1; canvas.height = 1; }
      primitive("releaseBitmap")(bitmap);
    }
  }

  async function runImageCapability(toolId, resource, config, signal) {
    if (resource.type === "image") return transformImageItem(toolId, resource, config, signal);
    const output = [];
    for (const item of resource.value) {
      throwIfAborted(signal);
      if (item.status === "failed") { output.push(item); continue; }
      try {
        output.push({ name: item.name, status: "success", resource: await transformImageItem(toolId, item, config, signal) });
      } catch (error) {
        if (error.name === "AbortError") throw error;
        output.push({ name: item.name, status: "failed", error: error.message });
      }
    }
    const succeeded = output.filter((item) => item.status === "success").length;
    if (!succeeded) throw new Error(wfText('batchFailed'));
    return createResource("image-list", output, { owned: true, items: output.map(({ name, status, error = "" }) => ({ name, status, error })) });
  }

  async function runZipCapability(resource, signal) {
    const entries = [];
    const items = Array.isArray(resource.value) ? resource.value : [];
    for (const item of items) {
      throwIfAborted(signal);
      if (item.status === "failed") continue;
      const child = item.resource || item;
      const blob = child.value || child;
      entries.push({ name: child.name || item.name || `file-${entries.length + 1}`, data: new Uint8Array(await blob.arrayBuffer()) });
    }
    if (!entries.length) throw new Error(wfText('noOutput'));
    return createResource("archive", primitive("zipBlob")(entries), { name: "workflow-results.zip", mime: "application/zip", owned: true, items: resource.items });
  }

  async function runCapability(step, resource, signal) {
    const toolId = step.tool_id;
    if (["text-encoding", "remove-empty-lines", "dedupe-lines", "sort-lines", "csv-json", "json-csv", "text-split"].includes(toolId)) {
      return runTextCapability(toolId, resource, step.config, signal);
    }
    if (["image-resize", "image-format", "text-watermark", "exif-remove"].includes(toolId)) {
      return runImageCapability(toolId, resource, step.config, signal);
    }
    if (toolId === "files-zip") return runZipCapability(resource, signal);
    throw new Error(wfText('runner', {a:toolId}));
  }

  async function executeWorkflow(workflowInput, inputResource, options = {}) {
    const workflow = validateWorkflow(workflowInput);
    const signal = options.signal;
    const activeSteps = workflow.steps.filter((step) => step.enabled);
    if (!activeSteps.length) throw new Error(wfText('needStep'));
    requirePermission("tools_access", wfText('runPermission'));
    const isBatch = inputResource.type.endsWith("-list") || Boolean(options.batch);
    if (isBatch) requirePermission("tools_batch_access", wfText('batchPermission'));
    const first = CAPABILITY_REGISTRY[activeSteps[0].tool_id];
    if (!first.input_types.includes(inputResource.type)) throw new Error(wfText('firstType', {a:inputResource.type}));
    const statuses = workflow.steps.map((step) => ({ id: step.id, tool_id: step.tool_id, status: "waiting", duration_ms: 0, error: "", items: [] }));
    const report = () => options.onStatus?.(cloneJson(statuses));
    report();
    let current = inputResource;
    let currentOwned = Boolean(inputResource.owned);
    try {
      for (let index = 0; index < workflow.steps.length; index += 1) {
        const step = workflow.steps[index];
        const status = statuses[index];
        if (!step.enabled) { status.status = "skipped"; report(); continue; }
        throwIfAborted(signal);
        const capabilityItem = CAPABILITY_REGISTRY[step.tool_id];
        if (!capabilityItem.input_types.includes(current.type)) throw new Error(wfText('inputType', {a:capabilityItem.name,b:current.type}));
        status.status = "running";
        const started = performance.now();
        report();
        try {
          const next = await runCapability(step, current, signal);
          throwIfAborted(signal);
          status.duration_ms = Math.max(0, Math.round(performance.now() - started));
          status.status = "success";
          status.items = next.items || [];
          if (currentOwned && current !== next) await cleanupResource(current);
          current = next;
          currentOwned = Boolean(next.owned);
          report();
        } catch (error) {
          status.duration_ms = Math.max(0, Math.round(performance.now() - started));
          status.status = error.name === "AbortError" ? "cancelled" : "failed";
          status.error = error.message;
          if (error.name === "AbortError") {
            statuses.slice(index + 1).forEach((item) => { if (item.status === "waiting") item.status = "cancelled"; });
          }
          report();
          throw error;
        }
      }
      return { output: current, statuses };
    } catch (error) {
      if (currentOwned) await cleanupResource(current);
      throw error;
    }
  }

  function createRunner() {
    let running = null;
    return Object.freeze({
      run(workflow, input, options = {}) {
        if (running) throw new Error(wfText('busy'));
        const controller = options.controller || new AbortController();
        const promise = executeWorkflow(workflow, input, { ...options, signal: controller.signal }).finally(() => {
          if (running?.promise === promise) running = null;
        });
        running = { controller, promise };
        return promise;
      },
      cancel() { running?.controller.abort(); },
      isRunning() { return Boolean(running); },
    });
  }

  function inputTypesFor(workflow) {
    const first = workflow?.steps?.find((step) => step.enabled);
    return first ? [...CAPABILITY_REGISTRY[first.tool_id].input_types] : [];
  }

  function sequenceOutputTypes(workflow) {
    return [...validateStepSequence(workflow?.steps || [])];
  }

  function fileSizeTotal(files) {
    return files.reduce((total, file) => total + Number(file.size || 0), 0);
  }

  function chainOutputForInputType(activeSteps, inputType) {
    if (!activeSteps.length) return new Set();
    let current = new Set([inputType]);
    for (const step of activeSteps) {
      const cap = CAPABILITY_REGISTRY[step.tool_id];
      if (!cap) return new Set();
      const accepted = new Set([...current].filter((type) => cap.input_types.includes(type)));
      if (!accepted.size) return new Set();
      current = outputTypesFor(cap, accepted);
      if (!current.size) return new Set();
    }
    return current;
  }

  function isImageFile(file) {
    if (!file) return false;
    const mime = String(file.type || "").toLowerCase();
    if (mime.startsWith("image/")) return true;
    return /\.(png|jpe?g|webp)$/i.test(String(file.name || ""));
  }

  function isTextDataFile(file) {
    if (!file) return false;
    const mime = String(file.type || "").toLowerCase();
    if (mime.startsWith("text/") || mime === "application/json") return true;
    return /\.(txt|csv|json|tsv|log|md)$/i.test(String(file.name || ""));
  }

  function getWorkflowInputPolicy(workflow) {
    const activeSteps = (workflow?.steps || []).filter((step) => step.enabled);
    if (!activeSteps.length) {
      return {
        ready: false,
        mode: "empty",
        types: [],
        outputTypes: [],
        acceptsText: false,
        acceptsFiles: false,
        multiple: false,
        supportsSingle: false,
        supportsBatch: false,
        requiresBatch: false,
        supportsArchive: false,
        maxFiles: 0,
        maxBytes: MAX_TOTAL_BYTES,
        accept: "",
        unitLabel: wfText('fileUnits'),
        get label(){ return wfText('manualEnable'); },
        hint: wfText('needNode'),
        dropSub: wfText('setup'),
      };
    }

    let outputTypes = [];
    try {
      outputTypes = [...validateStepSequence(activeSteps)];
    } catch (error) {
      return {
        ready: false,
        mode: "invalid-sequence",
        sequenceError: error.message,
        types: inputTypesFor(workflow),
        outputTypes: [],
        acceptsText: false,
        acceptsFiles: false,
        multiple: false,
        supportsSingle: false,
        supportsBatch: false,
        requiresBatch: false,
        supportsArchive: false,
        maxFiles: 0,
        maxBytes: MAX_TOTAL_BYTES,
        accept: "",
        unitLabel: wfText('fileUnits'),
        get label(){ return wfText('incompatibleNodes'); },
        hint: wfText('sequence', {a:error.message}),
        dropSub: wfText('adjust'),
      };
    }

    const firstCap = CAPABILITY_REGISTRY[activeSteps[0].tool_id];
    const types = [...firstCap.input_types];
    const outForText = types.includes("text") ? chainOutputForInputType(activeSteps, "text") : new Set();
    const outForTextFile = types.includes("text-file") ? chainOutputForInputType(activeSteps, "text-file") : new Set();
    const outForImageSingle = types.includes("image") ? chainOutputForInputType(activeSteps, "image") : new Set();
    const outForImageList = types.includes("image-list") ? chainOutputForInputType(activeSteps, "image-list") : new Set();
    const outForFileList = types.includes("file-list") ? chainOutputForInputType(activeSteps, "file-list") : new Set();

    if (outForFileList.size > 0) {
      return {
        ready: true,
        mode: "file-list",
        types,
        outputTypes,
        acceptsText: false,
        acceptsFiles: true,
        multiple: true,
        supportsSingle: true,
        supportsBatch: true,
        requiresBatch: true,
        supportsArchive: outForFileList.has("archive"),
        maxFiles: MAX_FILES,
        maxBytes: MAX_TOTAL_BYTES,
        accept: "",
        unitLabel: wfText('fileUnits'),
        label: wfText('selectFiles', {a:MAX_FILES}),
        hint: wfText('fileHint', {a:formatTypesLabel(types),b:MAX_FILES,c:Math.round(MAX_TOTAL_BYTES / (1024 * 1024))}),
        dropSub: wfText('dropFiles', {a:MAX_FILES}),
      };
    }

    if (outForImageSingle.size > 0 || outForImageList.size > 0) {
      const supportsSingle = outForImageSingle.size > 0;
      const supportsBatch = outForImageList.size > 0;
      const supportsArchive = outForImageList.has("archive") || outForImageSingle.has("archive");
      const maxFiles = supportsBatch ? MAX_IMAGES : 1;
      return {
        ready: true,
        mode: supportsBatch ? "image-batch" : "image-single",
        types,
        outputTypes,
        acceptsText: false,
        acceptsFiles: true,
        multiple: supportsBatch,
        supportsSingle,
        supportsBatch,
        requiresBatch: !supportsSingle && supportsBatch,
        supportsArchive,
        maxFiles,
        maxBytes: MAX_TOTAL_BYTES,
        accept: "image/png,image/jpeg,image/webp",
        unitLabel: wfText('imageUnits'),
        label: supportsBatch ? wfText('selectImages', {a:maxFiles}) : wfText('oneImage'),
        hint: supportsBatch
          ? wfText('imageHint', {a:formatTypesLabel(types),b:maxFiles,c:Math.round(MAX_TOTAL_BYTES / (1024 * 1024))})
          : wfText('singleHint', {a:formatTypesLabel(types),b:Math.round(MAX_TOTAL_BYTES / (1024 * 1024))}),
        dropSub: supportsBatch ? wfText('dropImages', {a:maxFiles}) : wfText('dropImage'),
      };
    }

    if (outForTextFile.size > 0) {
      return {
        ready: true,
        mode: "text-file",
        types,
        outputTypes,
        acceptsText: false,
        acceptsFiles: true,
        multiple: false,
        supportsSingle: true,
        supportsBatch: false,
        requiresBatch: false,
        supportsArchive: outForTextFile.has("archive"),
        maxFiles: 1,
        maxBytes: MAX_TOTAL_BYTES,
        accept: ".txt,.csv,.json,text/plain,text/csv,application/json",
        unitLabel: wfText('textUnits'),
        get label(){ return wfText('chooseText'); },
        hint: wfText('textHint', {a:formatTypesLabel(types),b:Math.round(MAX_TOTAL_BYTES / (1024 * 1024))}),
        dropSub: wfText('dropText'),
      };
    }

    if (outForText.size > 0) {
      return {
        ready: true,
        mode: "text",
        types,
        outputTypes,
        acceptsText: true,
        acceptsFiles: false,
        multiple: false,
        supportsSingle: true,
        supportsBatch: false,
        requiresBatch: false,
        supportsArchive: outForText.has("archive"),
        maxFiles: 0,
        maxBytes: MAX_TOTAL_BYTES,
        accept: "",
        unitLabel: wfText('blocks'),
        get label(){ return wfText('textInput'); },
        hint: wfText('paste', {a:formatTypesLabel(types)}),
        dropSub: "",
      };
    }

    return {
      ready: false,
      mode: "unsupported-start",
      types,
      outputTypes,
      acceptsText: false,
      acceptsFiles: false,
      multiple: false,
      supportsSingle: false,
      supportsBatch: false,
      requiresBatch: false,
      supportsArchive: false,
      maxFiles: 0,
      maxBytes: MAX_TOTAL_BYTES,
      accept: "",
      unitLabel: wfText('fileUnits'),
      get label(){ return wfText('convertFirst'); },
      hint: wfText('addInput', {a:formatTypesLabel(types)}),
      dropSub: "",
    };
  }

  function fileMatchErrorForPolicy(policy, file) {
    if (!file) return wfText('invalidFile');
    if (policy.mode === "image-batch" || policy.mode === "image-single") {
      if (!isImageFile(file)) return wfText('notImage');
      return "";
    }
    if (policy.mode === "text-file") {
      if (!isTextDataFile(file)) return wfText('notText');
      return "";
    }
    if (policy.mode === "file-list") return "";
    return wfText('noFile');
  }

  function validateInputFilesForPolicy(policy, files = []) {
    if (!policy.ready) {
      return { valid: false, reason: "policy", message: policy.hint || wfText('notReady') };
    }
    if (!policy.acceptsFiles) {
      return { valid: false, reason: "no-file-input", message: policy.hint };
    }
    const list = Array.isArray(files) ? [...files] : [];
    if (!list.length) {
      return { valid: false, reason: "empty", message: policy.mode === "image-batch" || policy.mode === "image-single" ? wfText('pickImage') : wfText('pickFile') };
    }
    const typeIssues = list
      .map((file, index) => ({ index, file, issue: fileMatchErrorForPolicy(policy, file) }))
      .filter((entry) => Boolean(entry.issue));
    if (typeIssues.length) {
      return {
        valid: false,
        reason: "type",
        typeIssues,
        message: wfText('unsupported', {a:typeIssues.length,b:typeIssues.slice(0, 3).map((item) => item.file.name).join("、"),c:typeIssues.length > 3 ? wfText('etc') : ""}),
      };
    }
    if (list.length > policy.maxFiles) {
      const excessCount = list.length - policy.maxFiles;
      return {
        valid: false,
        reason: "count",
        excessCount,
        message: policy.maxFiles === 1
          ? wfText('only', {a:policy.unitLabel,b:excessCount})
          : wfText('tooMany', {a:list.length,b:policy.unitLabel,c:policy.maxFiles,d:policy.unitLabel,e:excessCount}),
      };
    }
    const totalBytes = fileSizeTotal(list);
    if (totalBytes > policy.maxBytes) {
      const excessBytes = totalBytes - policy.maxBytes;
      return {
        valid: false,
        reason: "size",
        excessBytes,
        totalBytes,
        message: wfText('tooBig', {a:formatBytes(totalBytes),b:formatBytes(policy.maxBytes),c:formatBytes(excessBytes)}),
      };
    }
    return { valid: true, totalBytes, count: list.length };
  }

  function resourceFromFiles(workflow, files, batchRequested) {
    const policy = getWorkflowInputPolicy(workflow);
    const check = validateInputFilesForPolicy(policy, files);
    if (!check.valid) throw new Error(check.message);
    if (policy.mode === "text-file") {
      return createResource("text-file", files[0], { name: files[0].name, mime: files[0].type, owned: false });
    }
    if (policy.mode === "image-batch" || policy.mode === "image-single") {
      const batch = policy.requiresBatch || Boolean(batchRequested) || files.length > 1;
      if (batch) {
        if (!policy.supportsBatch) throw new Error(wfText('onlyImage'));
        return createResource("image-list", files.map((file) => ({ name: file.name, status: "success", resource: createResource("image", file, { name: file.name, mime: file.type, owned: false }) })), { owned: false });
      }
      return createResource("image", files[0], { name: files[0].name, mime: files[0].type, owned: false });
    }
    if (policy.mode === "file-list") {
      return createResource("file-list", files.map((file) => ({ name: file.name, status: "success", resource: createResource("file", file, { name: file.name, mime: file.type, owned: false }) })), { owned: false });
    }
    throw new Error(wfText('incompatibleInput'));
  }

  return {
    createResource, cleanupResource, primitive, executeWorkflow, createRunner, inputTypesFor,
    sequenceOutputTypes, fileSizeTotal, getWorkflowInputPolicy, fileMatchErrorForPolicy,
    validateInputFilesForPolicy, resourceFromFiles,
  };
}
