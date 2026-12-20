import { t, setMessageText } from "./i18n.js?release=20261221-aeris-v70-accounts";
import { $, writeClipboardText, jsonDiagnostic, showJsonResult } from "./ui.js?release=20261221-aeris-v70-accounts";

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
      answers: [],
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
    quiz.answers.push({prompt:item.prompt,correct});
    document.dispatchEvent(new CustomEvent('aeris-trial-study',{detail:{language:quiz.language,count:quiz.index+1,
      correct:quiz.correct,items:quiz.answers.slice()}}));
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

// The existing local quiz and tools remain usable when the guest service is disabled.
const guestCopy = {
  clear:['清除试玩记录','Clear trial data','体験データを消去'],
  confirmClear:['清除试玩进度、偏好、AI 记录与临时快传？清除后注册也无法恢复。','Clear progress, preferences, AI history and temporary transfers? Signing up later cannot restore them.','進捗、設定、AI 履歴と一時転送を消去しますか？ 登録後も復元できません。'],
  until:['有效至','Expires','有効期限'],
  left:['今日 AI 剩余','AI remaining today','本日の AI 残り'],
  reset:['重置时间','Resets','リセット日時'],
  claim:['接收剩余文件','Claim remaining files','残りのファイルを引き継ぐ'],
  received:['已接收','Transferred','引き継ぎ済み'],
  skipped:['已失效或已签收','Unavailable or received','無効または受取済み'],
  waiting:['待接收','Pending','保留中'],
  capacity:['存储空间不足，请先管理容量。','Free up storage before retrying.','空き容量を確保してください。'],
  review:['上一次请求待核对，请勿重复提交。','The previous request is under review. Do not submit it again.','前回のリクエストを確認中です。再送しないでください。'],
  unpublished:['未发布','Unpublished','未公開'],
  disabled:['暂停开放','Paused','一時停止中'],
  review_required:['内容复核中','Under review','確認中'],
  duplicate:['已保留首次作答','First answer retained','初回の回答を保持しました'],
  retry:['重新读取','Retry','再読み込み'],

  title:['继续试玩','Try more','さらに試す'],
  intro:['访客资料保留 24 小时。注册可接收仍有效的进度、偏好、AI 记录和快传文件，聊天不会转入账户。','Your guest session lasts 24 hours. Register to keep your study progress, preferences, AI history and active transfers. Chats stay temporary.','ゲスト情報は24時間有効です。登録すると有効な学習記録、設定、AI履歴、転送ファイルを引き継げます。チャットは対象外です。'],
  prompt:['输入一个语言学习问题','Ask a language question','語学の質問を入力'],
  ask:['询问 AI','Ask AI','AI に質問'],
  limits:['同一 IP 每日最多 10 次，成本上限 ¥0.02。额度用尽不影响其他工具。','Up to 10 requests and ¥0.02 of cost per IP daily. Other tools stay available.','同一 IP の上限は1日10回かつ原価 ¥0.02 です。他の機能は引き続き使えます。'],
  transfer:['快传文件','Transfer a file','ファイルを送る'],
  chat:['加密聊天','Encrypted chat','暗号化チャット'],
  expire:['文件每个最多 100 MB，30 分钟后或确认接收即删除。加密房间 30 分钟有效。','Up to 100 MB per file. Files expire in 30 minutes or on receipt. Encrypted rooms last 30 minutes.','ファイルは各100 MBまで。30分後または受取確認時に削除します。暗号化ルームの有効期限は30分です。'],
  expired:['本次试玩已到期，请重新进入试玩页。','This guest session expired. Reopen the trial page.','体験の有効期限が切れました。体験ページを開き直してください。'],
  lessons:['免费体验课','Free sample lessons','無料の体験レッスン'],
  lessonInfo:['每题记录首次作答。注册后可查看试玩记录，继续学习免费课程。','Your first answer counts. Register to keep your trial history and continue the free courses.','各問の初回の解答を記録します。登録すると履歴を確認し、無料コースを続けられます。'],
  check:['提交答案','Check answer','解答する'],
  right:['回答正确','Correct','正解'],
  wrong:['回答有误','Incorrect','不正解'],
  saved:['已作答','Answered','解答済み'],
  lessonError:['未能保存，请重试。若试玩已过期，请重新进入。','Could not save. Try again or reopen the trial if your session expired.','保存できませんでした。再試行してください。期限切れの場合は体験ページを開き直してください。'],
  archive:['试玩记录','Trial history','お試し履歴'],
  paused:['游客 AI 额度已用完，其他工具仍可使用。','Guest AI budget reached. Other tools are available.','ゲスト AI の上限に達しました。他の機能は利用できます。'],
  unavailable:['此功能暂不可用，请稍后再试。','Temporarily unavailable. Try again later.','現在利用できません。後でもう一度お試しください。'],
  pending:['正在生成…','Thinking…','生成中…'],
  score:['答对','Correct','正解'],
};
const guestLocale=()=>document.documentElement.lang.split('-')[0];
const copy=key=>guestCopy[key][({en:1,ja:2})[guestLocale()]||0];
let opening;
const trialRoutes = Object.freeze({
  session: '/api/trial76/session',
  permissions:'/api/trial76/permissions',
  budget:'/api/trial76/budget',
  clear:'/api/trial76/clear',
  preferences:'/api/trial76/preferences',
  claim:'/api/trial76/claim',
  archive: '/api/trial76/archive',
  profile: '/api/trial76/profile',
  received: '/api/trial76/received',
  lessons: '/api/trial76/lessons',
  answer: '/api/trial76/answer',
  study: '/api/trial76/study',
  ask: '/api/trial76/ask',
});
export async function trialRequest(action,body={},headers={}) {
  if (!Object.hasOwn(trialRoutes,action)) throw Error('unavailable');
  const result=await fetch(trialRoutes[action],{method:'POST',credentials:'same-origin',
    redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','X-Trial':'1',...headers},body:JSON.stringify(body)});
  if (!result.ok) {
    const data=await result.json().catch(()=>null);
    throw Object.assign(Error(result.status===429?'paused':'unavailable'),{code:data?.error?.code||data?.code,status:result.status});
  }
  return result.json();
}
export function openGuestSession() {
  return opening ||= trialRequest('session').catch(()=>null).finally(()=>{opening=null});
}
function lessonProgress(record) {
  const results=Object.values(record.results);
  return copy('saved')+' '+results.length+'/'+record.total+' · '+copy('score')+' '+results.filter(Boolean).length;
}

export function renderSamples(container,lessons,records,valid) {
  function add(parent,tag,text=''){
    const node=document.createElement(tag);
    node.textContent=text;parent.append(node);
    return node;
  }
  if(!lessons.length)return;
  add(container,'h3').dataset.label='lessons';
  add(container,'p').dataset.label='lessonInfo';
  const updates=[];
  for(const lesson of lessons){
    const section=add(container,'details');
    const summary=add(section,'summary');
    let record=records[lesson.id]||{total:lesson.questions.length,results:{}};
    const update=()=>summary.textContent=lesson.level+' · '+lesson.title+' · '+lessonProgress(record);
    updates.push(update);
    for(const block of lesson.blocks){
      add(section,'h4',block.title);
      if(block.body)add(section,'p',block.body);
      if(block.items){
        const list=add(section,'ul');
        for(const item of block.items)add(list,'li',[item.term,item.reading,item.meaning].filter(Boolean).join(' · '));
      }
    }
    for(const q of lesson.questions){
      const form=add(section,'form');
      if(q.passage)add(form,'p',q.passage);
      const prompt=add(form,'p',q.prompt);
      prompt.id='trial76-'+q.id;
      form.setAttribute('aria-labelledby',prompt.id);
      form.style.scrollMarginTop='calc(var(--header-height, 4rem) + 1rem)';
      const fields=add(form,'div');
      if(q.options){
        for(const option of q.options){
          const label=add(add(fields,'p'),'label');
          const input=add(label,'input');
          input.type='radio';input.name='answer';input.value=option.id;input.required=true;
          label.append(' '+option.text);
        }
      }else{
        const input=add(add(fields,'label',q.instruction),'input');
        input.name='answer';input.maxLength=100;input.required=true;
      }
      const button=add(form,'button');
      button.type='submit';button.className='button-secondary';button.dataset.label='check';
      const message=add(form,'p');
      message.setAttribute('role','status');
      const outcome=add(message,'strong');
      function showResult(){
        fields.hidden=button.hidden=true;
        outcome.dataset.label=record.results[q.id]?'right':'wrong';
        outcome.textContent=copy(outcome.dataset.label);
      }
      if(Object.hasOwn(record.results,q.id)){
        showResult();
        if(q.explanation)message.append(' '+q.explanation);
      }
      form.onsubmit=async event=>{
        event.preventDefault();
        const answer=new FormData(form).get('answer');
        if(!valid()||button.disabled||button.hidden||!answer?.trim())return;
        button.disabled=true;
        fields.inert=true;
        try{
          const {progress,explanation,duplicate}=await trialRequest('answer',{lesson:lesson.id,exercise:q.id,answer});
          if(!valid())return;
          record={...progress,results:{...record.results,...progress.results}};
          update();showResult();
          message.append(' '+explanation);
          if(duplicate)add(message,'span',copy('duplicate')).dataset.label='duplicate';
        }catch{
          if(!valid())return;
          fields.inert=button.disabled=false;
          outcome.dataset.label='lessonError';
          outcome.textContent=copy('lessonError');
        }
      };
    }
  }
  container.updateProgress=()=>updates.forEach(update=>update());
}

export function guestTools({state,bridge,transfer,loadRoomTools}) {
  let room, expiryTimer, generation=0,active=false;
  function localNotices(hidden){
    for(const node of $('trialPage').querySelectorAll('[data-msg="trial.privacy"],[data-msg="trial.scores"]'))node.hidden=hidden;
  }
  function leave(){
    generation++;active=false;
    clearTimeout(expiryTimer);
    localNotices(false);
    $('trial76Intro')?.remove();
    $('trial76Lessons')?.remove();
    room?.dispose();room=null;
    $('trial76')?.remove();
  }
  function history(box,profile){
    box.replaceChildren();
    if(!profile)return;
    if(profile.language) {
      const label=document.createElement('p');
      label.textContent=copy('score')+' '+profile.quiz.correct+'/'+profile.quiz.count+' · '+profile.locale;
      box.append(label);
      if(profile.quiz.items?.length){
        const list=document.createElement('ol');
        for(const item of profile.quiz.items){
          const line=document.createElement('li');
          line.textContent=(item.correct?'✓ ':'✗ ')+item.prompt;
          list.append(line);
        }
        box.append(list);
      }
      if(!state.session && !$('trialQuizRun')?.matches(':not(.hidden)')) $('trialQuizLanguage').value=profile.language;
    }
    if(state.session)for(const record of Object.values(profile.quiz.lessons||{})){
      const line=document.createElement('p');
      line.textContent=record.level+' · '+record.title+' · '+lessonProgress(record);
      box.append(line);
    }
    for(const item of profile.history){
      const detail=document.createElement('details'),summary=document.createElement('summary'),p=document.createElement('p');
      summary.textContent=item.question;p.textContent=item.answer;
      detail.append(summary,p);box.append(detail);
    }
  }
  async function show(){
    leave();
    const version=generation;
    const session=state.session, accountId=state.account?.id;
    const member=!!session;
    const valid=()=>generation===version && session===state.session && accountId===state.account?.id && !$('trialPage').classList.contains('hidden');
    const status=member?null:await openGuestSession();
    if(!valid()||status?.enabled===false)return;
    function retry(){
      const btn=document.createElement('button');
      btn.type='button';btn.id='trial76Intro';btn.textContent=copy('unavailable')+' '+copy('retry');
      btn.onclick=show;
      $('trialPage').querySelector('.trial-header').append(btn);
    }
    if(!member&&!status)return retry();
    const started=performance.now();
    const existing=await trialRequest(member?'archive':'profile',{},member?bridge.roomHeaders():{}).catch(()=>null);
    if(!valid())return;
    if(!existing)return retry();
    if(!existing.profile)return;
    active=!member;
    const root=document.createElement('section');
    root.id='trial76';root.className='trial-workbench';
    root.innerHTML=`<h2></h2>
      <div class="public-actions"><button type="button" class="button-secondary" data-label="transfer"></button>
      <button type="button" class="button-secondary" data-label="chat"></button></div>
      <p data-label="expire"></p><p id="trial76Budget" role="status"></p><div id="trial76Room"></div>
      <form id="trial76Ask"><label><span data-label="prompt"></span><textarea maxlength="512" rows="2" required></textarea></label>
      <div class="public-actions"><button class="primary" data-label="ask"></button><small data-label="limits"></small></div></form>
      <p aria-live="polite"></p><div id="trial76History"></div>
      <div class="public-actions"><button type="button" class="button-ghost" data-label="retry"></button>
      <button type="button" class="button-ghost danger-text" data-label="clear"></button></div>`;
    const find=selector=>root.querySelector(selector),historyBox=find('#trial76History'),msg=find('[aria-live]');
    $('trialPage').querySelector('.trial-footer').before(root);
    const samples=document.createElement('section');
    const intro=document.createElement('p');
    if(!member){
      localNotices(true);
      intro.id='trial76Intro';
      $('trialPage').querySelector('.trial-header').append(intro);
      samples.id='trial76Lessons';
      samples.className='trial-workbench';
      samples.hidden=true;
      $('trialPage').querySelector('.trial-tool-tabs').before(samples);
      if(Number.isFinite(existing.remainingMs))expiryTimer=setTimeout(()=>{
        if(!valid())return;
        leave();
        intro.textContent=copy('expired');
        $('trialPage').querySelector('.trial-header').append(intro);
      },Math.max(0,existing.remainingMs-(performance.now()-started)));
    }
    let budget=status?.budget,access,inheritance=existing.inheritance;
    const budgetNode=find('#trial76Budget');
    const formatDate=value=>new Date(value).toLocaleString(document.documentElement.lang);
    function allowances(){
      if(!valid()||member)return;
      const remain=budget?.ipUsage;
      const quota=remain?copy('left')+' '+remain.callsRemaining+'/'+budget.ipLimits.maxCallsPerDay+' · ¥'+(remain.costMicrosRemaining/1e6).toFixed(6)+' · '+copy('reset')+' '+formatDate(budget.resetsAt):copy('unavailable');
      const canAsk=budget?.aiEnabled && !budget.reasonCode && budget.siteStatus==='available' && !!remain;
      budgetNode.textContent=copy('until')+' '+formatDate(existing.expiresAt)+' · '+quota+(canAsk?'':' · '+copy(budget?.aiEnabled?'paused':'unavailable'));
      find('[data-label=ask]').disabled=!canAsk || find('textarea').readOnly;
      for(const [name,key] of [['transfer','guest_temp_transfer'],['chat','guest_temp_room']]){
        const blocked=access?.find(x=>x.id===key)?.allowed===false;
        const b=find('[data-label='+name+']');
        b.disabled=blocked && !(room&&name==='chat');
        b.textContent=copy(name)+(b.disabled?' · '+copy('disabled'):'');
      }
    }
    function archive(){
      history(historyBox,existing.profile);
      if(!inheritance)return;
      const info=document.createElement('p');
      info.textContent=[[copy('received'),inheritance.inheritedShares],[copy('waiting'),inheritance.pendingShares],[copy('skipped'),inheritance.skippedShares]].map(([key,v])=>key+' '+v.length).join(' · ');
      historyBox.prepend(info);
      if(!inheritance.pendingShares.length)return;
      const claim=document.createElement('button');claim.type='button';claim.textContent=copy('claim');
      info.append(' ',claim);
      claim.onclick=async()=>{
        claim.disabled=true;
        try{
          const r=await trialRequest('claim',{},bridge.roomHeaders());
          if(valid()){inheritance=r;archive();}
        }catch(e){
          if(!valid())return;
          claim.disabled=false;
          const link=document.createElement('a');link.href='/transfer#transferExpansion';
          link.textContent=copy(e.status===413?'capacity':'unavailable');info.append(link);
        }
      };
    }
    const labels=()=>{
      find('h2').textContent=copy(member?'archive':'title');
      intro.textContent=copy('intro');
      samples.updateProgress?.();
      samples.querySelectorAll('[data-label]').forEach(n=>n.textContent=copy(n.dataset.label));
      if(member)archive();
      root.querySelectorAll('[data-label]').forEach(n=>n.textContent=copy(n.dataset.label));
      allowances();
    };
    labels();
    root.updateLabels=labels;
    if(!member)history(historyBox,existing?.profile);
    if(existing?.profile?.language && $('trialQuizSetup')?.classList.contains('hidden')===false)
      $('trialQuizLanguage').value=existing.profile.language;
    if(member){for(const node of [...root.children])if(node!==historyBox&&node.tagName!=='H2')node.remove();return}
    root.refresh=async()=>{
      try{
        const r=await trialRequest('permissions');
        if(!valid())return;
        if(r.permissions?.mode!=='guest'){leave();retry();return;}
        access=r.permissions.features;budget=r.permissions.budget;
        allowances();
      }catch{if(valid())msg.textContent=copy('unavailable');}
    };
    void root.refresh();
    find('[data-label=retry]').onclick=root.refresh;
    root.savePreferences=()=>{
      const locale=guestLocale()==='zh'?'zh-CN':guestLocale();
      if(valid())void trialRequest('preferences',{locale,language:$('trialQuizLanguage').value}).catch(()=>{if(valid())msg.textContent=copy('unavailable');});
    };
    find('[data-label=clear]').onclick=async event=>{
      if(!valid()||!window.confirm(copy('confirmClear')))return;
      const b=event.currentTarget;b.disabled=true;
      try{
        const r=await trialRequest('clear');
        if(!valid())return;
        if(!r.cleared)throw Error('not cleared');
        leave();
        try{
          const id=localStorage.getItem('wyjTransferGuest:v1');
          if(/^guest:[A-Za-z0-9-]{16,80}$/.test(id||'')){
            const suffix=('guest:'+id).replaceAll(':','_');
            localStorage.removeItem('wyjTransferQueue:v2:'+suffix);
            localStorage.removeItem('wyjTransferGuest:v1');
          }
        }catch{ /* Browsers may block local storage. The server has cleared the trial. */ }
        location.replace(location.pathname.replace(/trial\/?$/,''));
      }catch{if(valid()){msg.textContent=copy('unavailable');b.disabled=false;}}
    };
    trialRequest('lessons').then(({lessons,catalog})=>{
      if(!valid())return;
      renderSamples(samples,lessons,existing.profile.quiz.lessons||{},valid);
      for(const slot of catalog?.slots||[]){
        if(slot.status==='available')continue;
        const row=document.createElement('p'),note=document.createElement('span');
        note.dataset.label=slot.status;row.append(slot.levelCode+' · ',note);samples.append(row);
      }
      samples.hidden=!samples.childElementCount;
      labels();
    }).catch(()=>{
      if(valid()){
        samples.textContent=copy('unavailable');
        samples.hidden=false;
      }
    });
    find('[data-label=transfer]').onclick=()=>transfer();
    find('[data-label=chat]').onclick=async()=>{
      const target=find('#trial76Room');
      if(room){room.dispose();room=null;target.replaceChildren();return}
      try{
        const [{mountTemporaryRoom},{showQrCode}]=await loadRoomTools();
        if(!valid()||room)return;
        room=mountTemporaryRoom({root:target,bridge,showQrCode});
        const minutes=find('#tempMinutes');
        if(minutes){minutes.value='30';minutes.disabled=true}
        target.scrollIntoView({block:'nearest'});
      }catch{msg.textContent=copy('unavailable')}
    };
    const form=find('#trial76Ask');
    allowances();
    let pendingAsk;
    form.onsubmit=async event=>{
      event.preventDefault();
      const button=find('[data-label=ask]'),field=find('textarea');
      const question=field.value.trim();
      if(!valid() || button.disabled || !question)return;
      const locale=guestLocale()==='zh'?'zh-CN':guestLocale();
      // A lost response must not reserve another guest allowance on retry.
      if(pendingAsk?.question!==question || pendingAsk.locale!==locale){
        pendingAsk={question,id:crypto.randomUUID(),locale};
      }
      button.disabled=true;field.readOnly=true;
      msg.textContent=copy('pending');
      try{
        const {answer,budget:after}=await trialRequest('ask',pendingAsk);
        if(valid()){msg.textContent=answer;pendingAsk=null;budget=after;}
      }catch(e){
        if(valid()){
          msg.textContent=copy(['trial_ai_in_progress','trial_ai_review_pending'].includes(e.code)?'review':e.message==='paused'?'paused':'unavailable');
          await root.refresh();
        }
      }finally{field.readOnly=false;allowances();}
    };
  }
  document.addEventListener('aeris-language-change',()=>{$('trial76')?.updateLabels?.();$('trial76')?.savePreferences?.();});
  $('trialQuizLanguage')?.addEventListener('change',()=>$('trial76')?.savePreferences?.());
  window.addEventListener('focus',()=>{if(active)$('trial76')?.refresh?.();});
  document.addEventListener('aeris-trial-study',event=>{
    if(!active||state.session)return;
    void trialRequest('study',{...event.detail,locale:guestLocale()==='zh'?'zh-CN':guestLocale()}).catch(()=>{});
  });
  return {show,leave};
}
