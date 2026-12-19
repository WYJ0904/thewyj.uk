import { t, setMessageText } from "./i18n.js?release=20261219-aeris-task62-fluid-navigation";
import { $, writeClipboardText, jsonDiagnostic, showJsonResult } from "./ui.js?release=20261219-aeris-task62-fluid-navigation";

export function createPublicTrial({
  normalizeKana, normalizeQuizLanguage, state, renderAccountUi,
}) {
  const TRIAL_MAX_QUESTIONS = 10;
  const TRIAL_MAX_TEXT_CHARS = 200000;
  const TRIAL_MAX_IMAGE_BYTES = 12 * 1024 * 1024;
  const TRIAL_MAX_IMAGE_PIXELS = 20 * 1000 * 1000;
  // Only these catalog tools have local, public equivalents. All other catalog
  // entries still require an authenticated tools/access decision.
  const TRIAL_BY_TOOL = new Map([
    ["text-stats", "text"],
    ["json-format", "json"],
    ["json-validate", "json"],
    ["image-compress", "image-compress"],
    ["image-format", "image-format"],
  ]);
  const TRIAL_TOOL_IDS = new Set(["quiz", ...TRIAL_BY_TOOL.values()]);

  const TRIAL_QUESTION_BANKS = {
    english: [
      { prompt: "你好", answers: ["hello"] },
      { prompt: "世界", answers: ["world"] },
      { prompt: "学习", answers: ["study", "learn"] },
      { prompt: "朋友", answers: ["friend"] },
      { prompt: "学校", answers: ["school"] },
      { prompt: "水", answers: ["water"] },
      { prompt: "书", answers: ["book"] },
      { prompt: "时间", answers: ["time"] },
      { prompt: "音乐", answers: ["music"] },
      { prompt: "家庭", answers: ["family"] },
    ],
    japanese: [
      { prompt: "水", answers: ["水", "みず"] },
      { prompt: "电话", answers: ["電話", "でんわ"] },
      { prompt: "学校", answers: ["学校", "がっこう"] },
      { prompt: "朋友", answers: ["友達", "ともだち"] },
      { prompt: "时间", answers: ["時間", "じかん"] },
      { prompt: "音乐", answers: ["音楽", "おんがく"] },
      { prompt: "家人", answers: ["家族", "かぞく"] },
      { prompt: "雪", answers: ["雪", "ゆき"] },
      { prompt: "花", answers: ["花", "はな"] },
      { prompt: "词语", answers: ["言葉", "ことば"] },
    ],
  };

  let trialImageObjectUrl = "";
  const trialState = {
    tool: "quiz",
    imageMode: "compress",
    quiz: null,
  };

  function releaseTrialImageOutput() {
    if (trialImageObjectUrl) URL.revokeObjectURL(trialImageObjectUrl);
    trialImageObjectUrl = "";
    const result = $("trialImageResult");
    const preview = $("trialImagePreview");
    const download = $("trialImageDownload");
    result?.classList.add("hidden");
    if (preview) preview.removeAttribute("src");
    if (download) download.removeAttribute("href");
  }

  function setTrialMessage(id, key, status = "", params) {
    const node = $(id);
    if (!node) return;
    setMessageText(node, key, params);
    node.classList.remove("is-error", "is-success");
    if (status) node.classList.add(`is-${status}`);
  }

  function shuffledTrialQuestions(items) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
      let randomValue;
      if (globalThis.crypto?.getRandomValues) {
        const values = new Uint32Array(1);
        globalThis.crypto.getRandomValues(values);
        randomValue = values[0] / 0x100000000;
      } else {
        randomValue = Math.random();
      }
      const swapIndex = Math.floor(randomValue * (index + 1));
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }

  function normalizeTrialAnswer(value, language) {
    const compact = String(value || "").normalize("NFKC").trim().replace(/\s+/g, language === "english" ? " " : "");
    return language === "japanese" ? normalizeKana(compact) : compact.toLocaleLowerCase("en");
  }

  function resetTrialQuiz() {
    trialState.quiz = null;
    $("trialQuizSetup")?.classList.remove("hidden");
    $("trialQuizRun")?.classList.add("hidden");
    $("trialQuizSummary")?.classList.add("hidden");
    if ($("trialQuizAnswer")) $("trialQuizAnswer").value = "";
    setTrialMessage("trialQuizMessage");
  }

  function renderTrialQuestion() {
    const quiz = trialState.quiz;
    if (!quiz || !quiz.questions[quiz.index]) return;
    const item = quiz.questions[quiz.index];
    $("trialQuizProgress").textContent = `${quiz.index + 1} / ${quiz.questions.length}`;
    $("trialQuizScore").textContent = t('trial.score',{count:quiz.correct});
    $("trialQuizInstruction").textContent = quiz.language === "japanese"
      ? t('trial.japanese')
      : t('trial.english');
    $("trialQuizPrompt").textContent = item.prompt;
    $("trialQuizAnswer").value = "";
    $("trialQuizAnswer").disabled = false;
    $("trialQuizSubmitBtn").disabled = false;
    $("trialQuizNextBtn").classList.add("hidden");
    setTrialMessage("trialQuizMessage");
    $("trialQuizAnswer").focus({ preventScroll: true });
  }

  function startTrialQuiz() {
    const language = normalizeQuizLanguage($("trialQuizLanguage").value) || "english";
    const rawCount = Number.parseInt($("trialQuizCount").value, 10);
    const count = Math.max(1, Math.min(TRIAL_MAX_QUESTIONS, Number.isInteger(rawCount) ? rawCount : 5));
    $("trialQuizCount").value = String(count);
    trialState.quiz = {
      language,
      questions: shuffledTrialQuestions(TRIAL_QUESTION_BANKS[language]).slice(0, count),
      index: 0,
      correct: 0,
      answered: false,
    };
    $("trialQuizSetup").classList.add("hidden");
    $("trialQuizSummary").classList.add("hidden");
    $("trialQuizRun").classList.remove("hidden");
    renderTrialQuestion();
  }

  function submitTrialQuizAnswer(event) {
    event?.preventDefault();
    const quiz = trialState.quiz;
    const item = quiz?.questions?.[quiz.index];
    if (!quiz || !item || quiz.answered) return;
    const answer = $("trialQuizAnswer").value.trim();
    if (!answer) {
      setTrialMessage("trialQuizMessage", 'trial.required', "error");
      $("trialQuizAnswer").focus({ preventScroll: true });
      return;
    }
    const normalized = normalizeTrialAnswer(answer, quiz.language);
    const correct = item.answers.some((candidate) => normalizeTrialAnswer(candidate, quiz.language) === normalized);
    if (correct) quiz.correct += 1;
    quiz.answered = true;
    quiz.lastCorrect = correct;
    $("trialQuizScore").textContent = t('trial.score',{count:quiz.correct});
    $("trialQuizAnswer").disabled = true;
    $("trialQuizSubmitBtn").disabled = true;
    setTrialMessage(
      "trialQuizMessage",
      correct ? 'trial.correct' : 'trial.solution',
      correct ? 'success' : 'error',
      () => ({answer:item.answers.join(' / ')}),
    );
    $("trialQuizNextBtn").textContent = quiz.index + 1 >= quiz.questions.length ? t('trial.result') : t('trial.next');
    $("trialQuizNextBtn").classList.remove("hidden");
    $("trialQuizNextBtn").focus({ preventScroll: true });
  }

  function nextTrialQuestion() {
    const quiz = trialState.quiz;
    if (!quiz?.answered) return;
    if (quiz.index + 1 >= quiz.questions.length) {
      $("trialQuizRun").classList.add("hidden");
      $("trialQuizSummary").classList.remove("hidden");
      $("trialQuizFinalScore").textContent = `${quiz.correct} / ${quiz.questions.length}`;
      $("trialQuizRegisterBtn").focus({ preventScroll: true });
      return;
    }
    quiz.index += 1;
    quiz.answered = false;
    renderTrialQuestion();
  }

  function countTrialWords(text) {
    if (!text.trim()) return 0;
    try {
      const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });
      return [...segmenter.segment(text)].filter((item) => item.isWordLike).length;
    } catch (_) {
      return (text.match(/[A-Za-z0-9]+|[\u3400-\u9fff\u3040-\u30ff]/gu) || []).length;
    }
  }

  function updateTrialTextStats() {
    const text = $("trialTextInput").value.slice(0, TRIAL_MAX_TEXT_CHARS);
    if (text !== $("trialTextInput").value) $("trialTextInput").value = text;
    const words = countTrialWords(text);
    $("trialTextCharacters").textContent = String(Array.from(text).length);
    $("trialTextWords").textContent = String(words);
    $("trialTextLines").textContent = String(text ? text.split(/\r?\n/).length : 0);
    $("trialTextParagraphs").textContent = String(text.trim() ? text.trim().split(/(?:\r?\n){2,}/).filter(Boolean).length : 0);
    $("trialTextReading").textContent = t('share.minutes',{count:words ? Math.max(1, Math.ceil(words / 220)) : 0});
  }

  function resetTrialJsonResult() {
    $("trialJsonOutput").textContent = "";
    $("trialJsonOutput").classList.add("hidden");
    $("trialJsonCopy").hidden = true;
    $("trialJsonInput").removeAttribute("aria-invalid");
    setTrialMessage("trialJsonMessage");
  }

  function processTrialJson(format) {
    const raw = $("trialJsonInput").value;
    resetTrialJsonResult();
    try {
      const length = raw.trim().length;
      if (!length || length > TRIAL_MAX_TEXT_CHARS) {
        $('trialJsonInput').setAttribute('aria-invalid','true');
        const reason = length ? 'trial.jsonLimit' : 'trial.jsonRequired';
        setTrialMessage('trialJsonMessage','trial.invalid','error',()=>({detail:t(reason)}));
        return;
      }
      const parsed = JSON.parse(raw);
      if (format) {
        showJsonResult($("trialJsonOutput"), JSON.stringify(parsed, null, 2));
        $("trialJsonOutput").classList.remove("hidden");
        $("trialJsonCopy").hidden = false;
      }
      setTrialMessage("trialJsonMessage", format ? 'trial.formatted' : 'trial.valid', "success");
    } catch (error) {
      $("trialJsonInput").setAttribute("aria-invalid", "true");
      setTrialMessage('trialJsonMessage','trial.invalid','error',()=>({detail:jsonDiagnostic(raw,error)}));
    }
  }

  function bindTrialJson() {
    const input = $("trialJsonInput");
    const undo = $("trialJsonUndo");
    let saved;
    let expiry;
    function forget() {
      clearTimeout(expiry);
      saved = undefined;
      undo.hidden = true;
    }
    input.addEventListener("paste", event => {
      const pasted = event.clipboardData?.getData("text/plain");
      if (pasted && input.value.length - (input.selectionEnd - input.selectionStart) + pasted.length > TRIAL_MAX_TEXT_CHARS) {
        event.preventDefault();
        setTrialMessage("trialJsonMessage", 'trial.pasteLimit', "error");
      }
    });
    input.addEventListener("input", () => { forget(); resetTrialJsonResult(); });
    $("trialJsonFormatBtn").addEventListener("click", () => processTrialJson(true));
    $("trialJsonValidateBtn").addEventListener("click", () => processTrialJson(false));
    $("trialJsonClearBtn").addEventListener("click", () => {
      if (!input.value) return;
      saved = { text: input.value, owner: state.account?.id, start: input.selectionStart, end: input.selectionEnd };
      input.value = "";
      resetTrialJsonResult();
      undo.hidden = false;
      expiry = setTimeout(forget, 10000);
      setTrialMessage("trialJsonMessage", 'trial.cleared');
      input.focus({ preventScroll: true });
    });
    undo.addEventListener("click", () => {
      if (!saved || saved.owner !== state.account?.id || input.value) return forget();
      input.value = saved.text;
      input.focus({ preventScroll: true });
      input.setSelectionRange(saved.start, saved.end);
      forget();
      setTrialMessage("trialJsonMessage", 'trial.restored', "success");
    });
    $("trialJsonCopy").addEventListener("click", async () => {
      const result = $("trialJsonOutput").textContent;
      if (!result) return;
      const copied = await writeClipboardText(result);
      if (result === $("trialJsonOutput").textContent) {
        setTrialMessage("trialJsonMessage", copied ? 'trial.copied' : 'trial.failed', copied ? "success" : "error");
      }
    });
  }

  async function decodeTrialImage(file) {
    if (typeof createImageBitmap === "function") {
      try {
        const bitmap = await createImageBitmap(file);
        return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close?.() };
      } catch (_) {
        // Safari and some embedded browsers need the HTMLImageElement fallback.
      }
    }
    const sourceUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error(t('trial.decode')));
        image.src = sourceUrl;
      });
      return { source: image, width: image.naturalWidth, height: image.naturalHeight, close: () => {} };
    } finally {
      URL.revokeObjectURL(sourceUrl);
    }
  }

  function canvasToTrialBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error(t('trial.formatError'))), type, quality);
    });
  }

  function trialImageFileName(originalName, mimeType) {
    const base = String(originalName || "image").replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80) || "image";
    const extension = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }[mimeType] || "png";
    return `${base}-trial.${extension}`;
  }

  function formatTrialBytes(bytes) {
    const value = Math.max(0, Number(bytes) || 0);
    if (value < 1024) return `${value} B`;
    if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
    return `${(value / (1024 * 1024)).toFixed(2)} MB`;
  }

  async function processTrialImage() {
    const button = $("trialImageProcessBtn");
    const file = $("trialImageInput").files?.[0];
    const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
    releaseTrialImageOutput();
    setTrialMessage("trialImageMessage");
    if (!file) {
      setTrialMessage("trialImageMessage", 'trial.pickFirst', "error");
      return;
    }
    if (!allowedTypes.has(file.type)) {
      setTrialMessage("trialImageMessage", 'trial.types', "error");
      return;
    }
    if (file.size > TRIAL_MAX_IMAGE_BYTES) {
      setTrialMessage("trialImageMessage", 'trial.large', "error");
      return;
    }
    button.disabled = true;
    button.textContent = t('trial.busy');
    let decoded;
    try {
      decoded = await decodeTrialImage(file);
      if (!decoded.width || !decoded.height || decoded.width * decoded.height > TRIAL_MAX_IMAGE_PIXELS) {
        throw new Error(t('trial.pixels'));
      }
      const canvas = document.createElement("canvas");
      canvas.width = decoded.width;
      canvas.height = decoded.height;
      const context = canvas.getContext("2d", { alpha: true });
      if (!context) throw new Error(t('trial.canvas'));
      const requestedType = trialState.imageMode === "format"
        ? $("trialImageFormat").value
        : (file.type === "image/png" ? "image/webp" : file.type);
      if (requestedType === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.drawImage(decoded.source, 0, 0, canvas.width, canvas.height);
      const quality = Math.max(0.2, Math.min(0.95, Number($("trialImageQuality").value) / 100 || 0.82));
      const blob = await canvasToTrialBlob(canvas, requestedType, quality);
      trialImageObjectUrl = URL.createObjectURL(blob);
      $("trialImagePreview").src = trialImageObjectUrl;
      $("trialImageDownload").href = trialImageObjectUrl;
      $("trialImageDownload").download = trialImageFileName(file.name, blob.type);
      const imageDetails = {a:decoded.width,b:decoded.height,c:formatTrialBytes(file.size),d:formatTrialBytes(blob.size),e:blob.type.replace('image/', '').toUpperCase()};
      setMessageText($('trialImageDetails'), 'journey.image', () => imageDetails);
      $("trialImageResult").classList.remove("hidden");
      const larger = trialState.imageMode === "compress" && blob.size >= file.size;
      setTrialMessage("trialImageMessage", larger ? 'trial.notSmaller' : 'trial.completed', larger ? "" : "success");
    } catch (error) {
      setTrialMessage("trialImageMessage", null, "error");
      $("trialImageMessage").textContent = error.message;
    } finally {
      decoded?.close?.();
      button.disabled = false;
      button.textContent = trialState.imageMode === "format" ? t('trial.convertBtn') : t('trial.compress');
    }
  }

  function setTrialTool(value) {
    const tool = TRIAL_TOOL_IDS.has(value) ? value : "quiz";
    trialState.tool = tool;
    document.querySelectorAll("[data-trial-tool]").forEach((button) => {
      const active = button.dataset.trialTool === tool;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll("[data-trial-panel]").forEach((panel) => {
      const panelName = tool.startsWith("image-") ? "image" : tool;
      const isTarget = panel.dataset.trialPanel === panelName;
      panel.classList.toggle("hidden", !isTarget);
      if (isTarget) {
        panel.removeAttribute("hidden");
      }
    });
    if (tool.startsWith("image-")) {
      trialState.imageMode = tool === "image-format" ? "format" : "compress";
      $("trialImageTitle").textContent = trialState.imageMode === "format" ? t('trial.single') : t('trial.image');
      $("trialImageDescription").textContent = trialState.imageMode === "format"
        ? t('trial.localFormat')
        : t('trial.quality');
      $("trialImageQualityField").classList.toggle("hidden", trialState.imageMode === "format");
      $("trialImageFormatField").classList.toggle("hidden", trialState.imageMode !== "format");
      $("trialImageProcessBtn").textContent = trialState.imageMode === "format" ? t('trial.convertBtn') : t('trial.compress');
      releaseTrialImageOutput();
      setTrialMessage("trialImageMessage");
    }
    renderAccountUi();
  }

  return {
    TRIAL_BY_TOOL, trialState, releaseTrialImageOutput, setTrialMessage, resetTrialQuiz,
    startTrialQuiz, submitTrialQuizAnswer, nextTrialQuestion, updateTrialTextStats,
    bindTrialJson, processTrialImage, setTrialTool,
  };
}
