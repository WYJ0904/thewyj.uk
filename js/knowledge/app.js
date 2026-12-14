import { translate, formatDateTime } from "../core/locale.js?release=20261214-aeris-task47-devapi";
import { t as commonText } from "../core/i18n.js?release=20261214-aeris-task47-devapi";
import { escapeHtml } from "../core/ui.js?release=20261214-aeris-task47-devapi";
import { accountSessionHeaders } from "../core/session.js?release=20261214-aeris-task47-devapi";
import { setControlFeedbackState, showToast } from "../core/motion.js?release=20261214-aeris-task47-devapi";
import { reconcileKeyedRows } from "../core/keyed-list.js?release=20261214-aeris-task47-devapi";

export const kbUICopy = {
  "statusReady": ["知识库已就绪", "Knowledge base ready", "ナレッジベース準備完了"],
  "statusDisabled": ["功能开关未启用", "Feature disabled", "機能フラグ無効"],
  "statusLoading": ["正在加载私有资料库…", "Loading private library…", "非公開ライブラリを読み込み中…"],
  "quotaSummary": ["已存 {usedDocs} / {maxDocs} 份资料 · 已用 {usedSize} / {maxSize} · 已索引 {chunks} 个片段", "Documents {usedDocs} / {maxDocs} · Storage {usedSize} / {maxSize} · Indexed chunks {chunks}", "資料 {usedDocs} / {maxDocs} 件・容量 {usedSize} / {maxSize}・索引チャンク {chunks} 件"],
  "limitsHint": ["支持 TXT、Markdown（.md/.markdown）与可提取文字的 PDF · 单文件 ≤ {maxFile} · PDF ≤ {maxPages} 页", "Supports TXT, Markdown (.md/.markdown), and text-extractable PDF · Max {maxFile} · Max {maxPages} PDF pages", "TXT・Markdown（.md/.markdown）・テキスト抽出可能な PDF に対応 · 上限 {maxFile} · PDF 最大 {maxPages} ページ"],
  "selectedFile": ["已选择：{name}（{size}）", "Selected: {name} ({size})", "選択中: {name}（{size}）"],
  "noFile": ["尚未选择文件", "No file selected", "ファイル未選択"],
  "pickRequired": ["请先选择 TXT、Markdown 或 PDF 文件。", "Choose a TXT, Markdown, or PDF file first.", "先に TXT・Markdown・PDF ファイルを選択してください。"],
  "badExtension": ["第一阶段仅支持 TXT、Markdown（.md/.markdown）和可提取文字的 PDF 文件。", "Only TXT, Markdown (.md/.markdown), and text-extractable PDF files are supported in Phase 1.", "第1段階では TXT・Markdown（.md/.markdown）・テキスト抽出可能な PDF のみ対応しています。"],
  "fileEmpty": ["所选文件为空（0 字节），无法上传建立索引。", "The selected file is empty (0 bytes).", "選択したファイルは空（0 バイト）のため登録できません。"],
  "fileTooLarge": ["文件体积超出单文件上限（最大 {maxFile}）。", "File exceeds the maximum single-file size ({maxFile}).", "ファイルサイズが単体上限（最大 {maxFile}）を超えています。"],
  "stepInit": ["正在向 Task 28 申请私有上传通道…", "Initializing private upload channel…", "非公開アップロード経路を初期化中…"],
  "stepUploading": ["正在上传原始文件至私有存储…", "Uploading original file to private storage…", "原本ファイルを非公開ストレージにアップロード中…"],
  "stepIndexing": ["正在解析文档并建立全文索引…", "Parsing document and building full-text index…", "文書を解析して全文検索インデックスを作成中…"],
  "uploadIndexed": ["「{title}」已完成解析并加入全文索引（{pages} 页，{chunks} 段）。", "“{title}” parsed and indexed ({pages} pages, {chunks} passages).", "「{title}」の解析と全文インデックス作成が完了しました（{pages} ページ・{chunks} 段落）。"],
  "uploadParseFailed": ["文件已上传，但解析失败：{reason}", "File uploaded, but parsing failed: {reason}", "ファイルは保存されましたが解析に失敗しました: {reason}"],
  "retrying": ["正在重试解析与建立索引…", "Retrying parsing and indexing…", "解析とインデックス再作成を実行中…"],
  "rebuilding": ["正在重建文档全文索引…", "Rebuilding document full-text index…", "全文インデックスを再構築中…"],
  "rebuildDone": ["索引已重建，共 {chunks} 个可检索片段（无重复片段）。", "Index rebuilt with {chunks} searchable passages (no duplicates).", "インデックスを再構築しました（{chunks} 件・重複なし）。"],
  "rebuildFailed": ["索引重建失败：{reason}", "Index rebuild failed: {reason}", "インデックス再構築に失敗しました: {reason}"],
  "retryAction": ["重试解析", "Retry parse", "解析を再試行"],
  "rebuildAction": ["重建索引", "Rebuild index", "インデックス再構築"],
  "statusIndexed": ["已索引", "Indexed", "索引済み"],
  "statusFailed": ["解析失败", "Parse failed", "解析失敗"],
  "statusParsing": ["解析中", "Parsing", "解析中"],
  "statusUploaded": ["待索引", "Uploaded", "索引待ち"],
  "docMetaLine": ["{type} · {size} · {pages} 页 · {chunks} 段", "{type} · {size} · {pages} p · {chunks} passages", "{type} · {size} · {pages}p · {chunks}段落"],
  "pageBadge": ["第 {page} 页", "Page {page}", "{page} ページ"],
  "paraBadge": ["第 {para} 段", "Para {para}", "第 {para} 段落"],
  "lineBadge": ["第 {start}-{end} 行", "Lines {start}-{end}", "{start}-{end} 行"],
  "jumpBtn": ["定位原文", "Jump to passage", "該当箇所へ移動"],
  "searchSummary": ["找到 {total} 条匹配片段（当前显示 {shown} 条）", "Found {total} matching passages (showing {shown})", "一致する箇所が {total} 件見つかりました（{shown} 件表示）"],
  "searchEmpty": ["未找到匹配「{query}」的私有资料片段，请尝试其他关键词或检查文档是否已成功索引。", "No indexed passages matched “{query}”. Try another keyword or check failed documents.", "「{query}」に一致する索引済み箇所は見つかりませんでした。別のキーワードをお試しください。"],
  "searchQueryRequired": ["请输入搜索关键词。", "Enter a search query.", "検索キーワードを入力してください。"],
  "searching": ["正在检索私有全文索引…", "Searching private full-text index…", "非公開全文インデックスを検索中…"],
  "downloadFailed": ["获取私有下载授权失败：{reason}", "Couldn’t authorize private download: {reason}", "非公開ダウンロード許可の取得に失敗しました: {reason}"],
  "downloading": ["正在通过 Task 28 私有通道打开下载…", "Opening private download via Task 28…", "非公開経路でダウンロードを開始しています…"],
  "deleteConfirmTitle": ["删除私有知识库资料", "Delete private knowledge document", "非公開ナレッジ資料を削除"],
  "deleteConfirmBody": ["确认删除「{title}」？删除后将立即从列表与全文检索中移除，并触发私有文件及索引衍生清理。", "Delete “{title}”? It will be removed immediately from search and your library, and its private file and index derivatives will be queued for erasure.", "「{title}」を削除しますか？一覧と全文検索から即座に除外され、非公開ファイルとインデックス派生物の削除処理が実行されます。"],
  "deletedDone": ["已删除资料并从检索结果移除。", "Document deleted and removed from search.", "資料を削除し、検索対象から除外しました。"],
  "deleteFailed": ["删除失败：{reason}", "Delete failed: {reason}", "削除に失敗しました: {reason}"],
  "metaType": ["格式", "Format", "形式"],
  "metaSize": ["大小", "Size", "サイズ"],
  "metaPages": ["页数", "Pages", "ページ数"],
  "metaChunks": ["索引片段", "Passages", "チャンク数"],
  "metaAttempts": ["解析次数", "Attempts", "解析回数"],
  "metaUpdated": ["更新时间", "Updated", "更新日時"],
  "metaFileName": ["文件名", "File name", "ファイル名"],
  "metaSha256": ["SHA-256", "SHA-256", "SHA-256"],
  "emptyChunksFailed": ["该文档当前未能提取可检索文本：{reason}。请检查原文件是否为加密、损坏或无文字层的扫描 PDF 后重试或删除。", "No searchable passages were extracted: {reason}. Check whether the file is encrypted, corrupted, or scanned without a text layer, then retry or delete.", "検索可能なテキストを抽出できませんでした: {reason}。暗号化・破損・テキスト層なしのスキャン PDF でないか確認し、再試行または削除してください。"],
  "emptyChunksNone": ["当前范围内暂无文本片段。", "No passages in this range.", "この範囲にテキストチャンクはありません。"],
  "readerRange": ["显示第 {from}–{to} 段（共 {total} 段）", "Showing passages {from}–{to} of {total}", "{from}–{to} 段落を表示中（全 {total} 段落）"],
};

const ui = (id, params) => (id.startsWith("kbUI.") ? translate(kbUICopy, id.slice(5), params) : commonText(id, params));
const ALLOWED_EXT_RE = /\.(txt|md|markdown|pdf)$/i;
const DEFAULT_MAX_FILE_BYTES = 5 * 1024 * 1024;
const DEFAULT_MAX_PDF_PAGES = 120;

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

async function sha256HexBytes(bytes) {
  if (!globalThis.crypto?.subtle) return "";
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function docStatusLabel(status) {
  if (status === "indexed") return ui("kbUI.statusIndexed");
  if (status === "failed") return ui("kbUI.statusFailed");
  if (status === "parsing") return ui("kbUI.statusParsing");
  return ui("kbUI.statusUploaded");
}

function docStatusTone(status) {
  if (status === "indexed") return "success";
  if (status === "failed") return "error";
  if (status === "parsing") return "warning";
  return "info";
}

function formatTime(iso) {
  const ms = Date.parse(String(iso || ""));
  if (!Number.isFinite(ms)) return "";
  return formatDateTime(new Date(ms), {
    timeZone: "Asia/Hong_Kong",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

function $(id) {
  return document.getElementById(id);
}

export function createKnowledgeController({
  api,
  apiGet,
  getAccount,
  getSession,
  confirmAction,
  navigate,
}) {
  let bound = false;
  let ownerId = "";
  let featureDisabled = false;
  let quota = {
    max_docs: 20,
    max_total_bytes: 30 * 1024 * 1024,
    max_file_bytes: DEFAULT_MAX_FILE_BYTES,
    max_pdf_pages: DEFAULT_MAX_PDF_PAGES,
    used_docs: 0,
    used_bytes: 0,
    total_chunks: 0,
  };
  let documents = [];
  let selectedDocId = "";
  let selectedDetail = null;
  let targetChunkId = "";
  let currentOffset = 0;
  let pendingFile = null;
  let uploadInFlight = false;
  let searchQuery = "";
  let searchHits = [];
  let searchTotal = 0;
  let searchSequence = 0;
  let statusFilter = "";
  let typeFilter = "";
  let dragDepth = 0;

  function setStatusPill(text, tone = "info") {
    const pill = $("knowledgeStatusPill");
    if (!pill) return;
    pill.textContent = text;
    pill.dataset.tone = tone;
  }

  function setUploadFeedback(text, tone = "info") {
    const el = $("knowledgeUploadStatus");
    if (!el) return;
    el.textContent = text || "";
    el.dataset.tone = tone;
    el.classList.toggle("hidden", !text);
  }

  function clearAccountCache() {
    ownerId = "";
    documents = [];
    selectedDocId = "";
    selectedDetail = null;
    targetChunkId = "";
    currentOffset = 0;
    searchQuery = "";
    searchHits = [];
    searchTotal = 0;
    pendingFile = null;
    featureDisabled = false;
  }

  function setMobileDetailOpen(open) {
    const ws = $("knowledgeWorkspace");
    if (ws) ws.dataset.mobileDetail = open ? "open" : "closed";
  }

  function renderQuotaAndLimits() {
    const quotaEl = $("knowledgeQuotaSummary");
    const limitsEl = $("knowledgeLimitsHint");
    const disabledBanner = $("knowledgeDisabledBanner");
    if (disabledBanner) disabledBanner.classList.toggle("hidden", !featureDisabled);
    if (quotaEl) {
      quotaEl.textContent = ui("kbUI.quotaSummary", {
        usedDocs: quota.used_docs ?? documents.length,
        maxDocs: quota.max_docs ?? 20,
        usedSize: formatBytes(quota.used_bytes ?? 0),
        maxSize: formatBytes(quota.max_total_bytes ?? 30 * 1024 * 1024),
        chunks: quota.total_chunks ?? 0,
      });
    }
    if (limitsEl) {
      limitsEl.textContent = ui("kbUI.limitsHint", {
        maxFile: formatBytes(quota.max_file_bytes ?? DEFAULT_MAX_FILE_BYTES),
        maxPages: quota.max_pdf_pages ?? DEFAULT_MAX_PDF_PAGES,
      });
    }
  }

  function renderPendingFileState() {
    const infoEl = $("knowledgeSelectedFileName");
    const uploadBtn = $("knowledgeUploadBtn");
    if (infoEl) {
      infoEl.textContent = pendingFile
        ? ui("kbUI.selectedFile", { name: pendingFile.name, size: formatBytes(pendingFile.size) })
        : ui("kbUI.noFile");
    }
    if (uploadBtn) {
      uploadBtn.disabled = uploadInFlight || !pendingFile || featureDisabled;
    }
  }

  function filteredDocuments() {
    return documents.filter((doc) => {
      if (statusFilter && doc.status !== statusFilter) return false;
      if (typeFilter && doc.doc_type !== typeFilter) return false;
      return true;
    });
  }

  function renderDocumentList() {
    const list = $("knowledgeDocumentList");
    const empty = $("knowledgeEmptyState");
    if (!list || !empty) return;
    const rows = filteredDocuments();
    empty.classList.toggle("hidden", rows.length > 0);

    reconcileKeyedRows(list, rows, {
      key: (doc) => doc.id,
      signature: (doc) => [
        doc.id === selectedDocId ? "1" : "0",
        doc.status,
        doc.title || "",
        doc.file_name || "",
        doc.doc_type || "",
        doc.size_bytes || 0,
        doc.page_count || 0,
        doc.chunk_count || 0,
        doc.error_message || "",
        docStatusLabel(doc.status),
      ].join("|"),
      render: (doc) => {
        const selected = doc.id === selectedDocId;
        return `
          <div class="kb-doc-item${selected ? " is-selected" : ""}" role="option" tabindex="0" aria-selected="${selected ? "true" : "false"}" data-doc-id="${escapeHtml(doc.id)}">
            <div class="kb-doc-item-top">
              <strong class="kb-doc-title">${escapeHtml(doc.title || doc.file_name)}</strong>
              <span class="status-badge kb-status-badge" data-tone="${docStatusTone(doc.status)}">${escapeHtml(docStatusLabel(doc.status))}</span>
            </div>
            <div class="kb-doc-item-meta meta-line">
              ${escapeHtml(ui("kbUI.docMetaLine", {
                type: String(doc.doc_type || "").toUpperCase(),
                size: formatBytes(doc.size_bytes),
                pages: doc.page_count || 0,
                chunks: doc.chunk_count || 0,
              }))}
            </div>
            ${doc.status === "failed" && doc.error_message
              ? `<p class="kb-doc-error">${escapeHtml(doc.error_message)}</p>`
              : ""}
          </div>
        `;
      },
    });
  }

  function renderSearchResults() {
    const panel = $("knowledgeSearchResultsSection");
    const summaryEl = $("knowledgeSearchSummary");
    const list = $("knowledgeSearchResults");
    if (!panel || !summaryEl || !list) return;
    if (!searchQuery) {
      panel.classList.add("hidden");
      list.innerHTML = "";
      summaryEl.textContent = "";
      return;
    }
    panel.classList.remove("hidden");
    if (!searchHits.length) {
      summaryEl.textContent = ui("kbUI.searchEmpty", { query: searchQuery });
      list.innerHTML = "";
      return;
    }
    summaryEl.textContent = ui("kbUI.searchSummary", {
      total: searchTotal,
      shown: searchHits.length,
    });

    list.innerHTML = searchHits.map((hit) => {
      const snippetHtml = Array.isArray(hit.highlight_parts) && hit.highlight_parts.length
        ? hit.highlight_parts.map((part) => (
          part.match ? `<mark class="kb-hit-mark">${escapeHtml(part.text)}</mark>` : escapeHtml(part.text)
        )).join("")
        : escapeHtml(hit.content_preview || "");
      const sectionTag = hit.section_title
        ? `<span class="kb-location-chip">${escapeHtml(hit.section_title)}</span>`
        : "";
      return `
        <article class="kb-hit-card" data-doc-id="${escapeHtml(hit.doc_id)}" data-chunk-id="${escapeHtml(hit.chunk_id)}">
          <div class="kb-hit-head">
            <div class="kb-hit-title-row">
              <strong>${escapeHtml(hit.doc_title || hit.file_name)}</strong>
              <span class="kb-location-chip">${escapeHtml(String(hit.doc_type || "").toUpperCase())}</span>
              <span class="kb-location-chip">${escapeHtml(ui("kbUI.pageBadge", { page: hit.page_number }))}</span>
              <span class="kb-location-chip">${escapeHtml(ui("kbUI.paraBadge", { para: hit.paragraph_index }))}</span>
              <span class="kb-location-chip">${escapeHtml(ui("kbUI.lineBadge", { start: hit.line_start, end: hit.line_end }))}</span>
              ${sectionTag}
            </div>
            <button class="button-secondary kb-hit-jump-btn" type="button" data-kb-jump-doc="${escapeHtml(hit.doc_id)}" data-kb-jump-chunk="${escapeHtml(hit.chunk_id)}">${escapeHtml(ui("kbUI.jumpBtn"))}</button>
          </div>
          <p class="kb-hit-snippet">${snippetHtml}</p>
        </article>
      `;
    }).join("");
  }

  function renderDetailPane() {
    const empty = $("knowledgeDetailEmpty");
    const body = $("knowledgeDetailBody");
    const titleEl = $("knowledgeDetailTitle");
    const statusBadge = $("knowledgeDetailStatusBadge");
    const metaGrid = $("knowledgeDetailMetaGrid");
    const errorBox = $("knowledgeDetailErrorBox");
    const errorText = $("knowledgeDetailErrorText");
    const errorCodeEl = $("knowledgeDetailErrorCode");
    const readerList = $("knowledgeReaderList");
    const readerRangeEl = $("knowledgeReaderRange");
    const rebuildBtn = $("knowledgeRebuildBtn");
    const prevBtn = $("knowledgeChunksPrevBtn");
    const nextBtn = $("knowledgeChunksNextBtn");
    if (!empty || !body || !selectedDetail?.document) {
      empty?.classList.remove("hidden");
      body?.classList.add("hidden");
      if (body) body.hidden = true;
      return;
    }

    empty.classList.add("hidden");
    body.classList.remove("hidden");
    body.hidden = false;

    const doc = selectedDetail.document;
    if (titleEl) titleEl.textContent = doc.title || doc.file_name;
    if (statusBadge) {
      statusBadge.textContent = docStatusLabel(doc.status);
      statusBadge.dataset.tone = docStatusTone(doc.status);
    }
    if (rebuildBtn) {
      rebuildBtn.textContent = doc.status === "failed" ? ui("kbUI.retryAction") : ui("kbUI.rebuildAction");
      rebuildBtn.disabled = doc.status === "parsing";
    }
    if (metaGrid) {
      metaGrid.innerHTML = [
        [ui("kbUI.metaFileName"), doc.file_name],
        [ui("kbUI.metaType"), String(doc.doc_type || "").toUpperCase()],
        [ui("kbUI.metaSize"), formatBytes(doc.size_bytes)],
        [ui("kbUI.metaPages"), String(doc.page_count || 0)],
        [ui("kbUI.metaChunks"), String(doc.chunk_count || 0)],
        [ui("kbUI.metaAttempts"), String(doc.attempt_count || 0)],
        [ui("kbUI.metaUpdated"), formatTime(doc.updated_at)],
        [ui("kbUI.metaSha256"), doc.sha256_hex ? `${doc.sha256_hex.slice(0, 16)}…` : "—"],
      ].map(([label, val]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(val)}</dd></div>`).join("");
    }

    if (errorBox && errorText && errorCodeEl) {
      const hasErr = doc.status === "failed" && doc.error_message;
      errorBox.classList.toggle("hidden", !hasErr);
      errorBox.hidden = !hasErr;
      errorText.textContent = hasErr ? doc.error_message : "";
      errorCodeEl.textContent = hasErr && doc.error_code ? doc.error_code : "";
    }

    const chunks = Array.isArray(selectedDetail.chunks) ? selectedDetail.chunks : [];
    const totalChunks = Number(doc.chunk_count || 0);
    const offset = Number(selectedDetail.offset || 0);
    if (readerRangeEl) {
      readerRangeEl.textContent = chunks.length
        ? ui("kbUI.readerRange", { from: offset + 1, to: offset + chunks.length, total: totalChunks || chunks.length })
        : "";
    }
    if (prevBtn) prevBtn.disabled = offset <= 0;
    if (nextBtn) nextBtn.disabled = !chunks.length || (offset + chunks.length >= totalChunks);

    if (readerList) {
      if (!chunks.length) {
        const msg = doc.status === "failed"
          ? ui("kbUI.emptyChunksFailed", { reason: doc.error_message || doc.error_code || "parse_failed" })
          : ui("kbUI.emptyChunksNone");
        readerList.innerHTML = `<p class="meta-line kb-reader-empty">${escapeHtml(msg)}</p>`;
      } else {
        readerList.innerHTML = chunks.map((chunk) => {
          const isTarget = Boolean(targetChunkId && chunk.chunk_id === targetChunkId);
          return `
            <article class="kb-chunk-card ${isTarget ? "is-target" : ""}" id="kb-chunk-${escapeHtml(chunk.chunk_id)}" data-chunk-id="${escapeHtml(chunk.chunk_id)}" data-page="${chunk.page_number}">
              <header class="kb-chunk-meta">
                <span class="kb-location-chip">${escapeHtml(ui("kbUI.pageBadge", { page: chunk.page_number }))}</span>
                <span class="kb-location-chip">${escapeHtml(ui("kbUI.paraBadge", { para: chunk.paragraph_index }))}</span>
                <span class="kb-location-chip">${escapeHtml(ui("kbUI.lineBadge", { start: chunk.line_start, end: chunk.line_end }))}</span>
                ${chunk.section_title ? `<span class="kb-location-chip">${escapeHtml(chunk.section_title)}</span>` : ""}
              </header>
              <pre class="kb-chunk-text">${escapeHtml(chunk.content_text)}</pre>
            </article>
          `;
        }).join("");

        if (targetChunkId) {
          const hitEl = document.getElementById(`kb-chunk-${targetChunkId}`);
          hitEl?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
        }
      }
    }
  }

  async function loadOverview({ preserveSelection = true } = {}) {
    const account = getAccount?.();
    if (!account) return;
    ownerId = String(account.id);
    setStatusPill(ui("kbUI.statusLoading"), "info");
    try {
      const data = await apiGet("/api/knowledge/overview");
      featureDisabled = false;
      quota = data?.quota || quota;
      documents = Array.isArray(data?.documents) ? data.documents : [];
      if (!preserveSelection || !documents.some((d) => d.id === selectedDocId)) {
        selectedDocId = "";
        selectedDetail = null;
        setMobileDetailOpen(false);
      }
      renderQuotaAndLimits();
      renderPendingFileState();
      renderDocumentList();
      if (selectedDocId) {
        await openDocumentDetail(selectedDocId, { chunkId: targetChunkId, offset: currentOffset, openMobile: false });
      } else {
        renderDetailPane();
      }
      setStatusPill(ui("kbUI.statusReady"), "success");
    } catch (error) {
      if (error?.code === "knowledge_base_disabled" || error?.status === 503) {
        featureDisabled = true;
        setStatusPill(ui("kbUI.statusDisabled"), "warning");
        renderQuotaAndLimits();
        renderPendingFileState();
      } else {
        setStatusPill(error?.message || commonText("journey.knowledgeFailed"), "error");
      }
    }
  }

  async function openDocumentDetail(docId, { chunkId = "", offset = 0, openMobile = true } = {}) {
    if (!docId) return;
    selectedDocId = docId;
    targetChunkId = chunkId || "";
    currentOffset = Math.max(0, Number(offset || 0));
    renderDocumentList();
    if (openMobile) setMobileDetailOpen(true);

    const qs = new URLSearchParams();
    if (targetChunkId) qs.set("chunk_id", targetChunkId);
    else if (currentOffset > 0) qs.set("offset", String(currentOffset));
    qs.set("limit", "40");

    const detail = await apiGet(`/api/knowledge/documents/${encodeURIComponent(docId)}?${qs.toString()}`);
    selectedDetail = detail;
    currentOffset = Number(detail?.offset || 0);
    renderDetailPane();
  }

  function validateClientFile(file) {
    if (!file) {
      return { ok: false, message: ui("kbUI.pickRequired") };
    }
    if (!ALLOWED_EXT_RE.test(String(file.name || ""))) {
      return { ok: false, message: ui("kbUI.badExtension") };
    }
    if (Number(file.size || 0) < 1) {
      return { ok: false, message: ui("kbUI.fileEmpty") };
    }
    const maxFile = Number(quota.max_file_bytes || DEFAULT_MAX_FILE_BYTES);
    if (Number(file.size) > maxFile) {
      return { ok: false, message: ui("kbUI.fileTooLarge", { maxFile: formatBytes(maxFile) }) };
    }
    return { ok: true };
  }

  function pickFile(file) {
    if (!file) return;
    const check = validateClientFile(file);
    if (!check.ok) {
      pendingFile = null;
      renderPendingFileState();
      setUploadFeedback(check.message, "error");
      return;
    }
    pendingFile = file;
    const titleInput = $("knowledgeTitleInput");
    if (titleInput && !titleInput.value.trim()) {
      titleInput.value = String(file.name || "").replace(/\.[a-z0-9]{1,16}$/i, "");
    }
    setUploadFeedback("", "info");
    renderPendingFileState();
  }

  async function handleUploadAndIndex() {
    if (uploadInFlight) return;
    const check = validateClientFile(pendingFile);
    if (!check.ok) {
      setUploadFeedback(check.message, "error");
      return;
    }
    const uploadBtn = $("knowledgeUploadBtn");
    uploadInFlight = true;
    renderPendingFileState();
    setControlFeedbackState(uploadBtn, "busy");
    try {
      setUploadFeedback(ui("kbUI.stepInit"), "info");
      const initRes = await api("/api/knowledge/uploads/init", {
        file_name: pendingFile.name,
        mime_type: pendingFile.type || "application/octet-stream",
        size_bytes: pendingFile.size,
      });
      const upload = initRes?.upload;
      if (!upload?.file_id || !upload?.part_url) {
        throw new Error(ui("kbUI.stepInit"));
      }
      setUploadFeedback(ui("kbUI.stepUploading"), "info");
      const bytes = new Uint8Array(await pendingFile.arrayBuffer());
      const shaHex = await sha256HexBytes(bytes);
      const session = getSession?.();
      const partUrl = upload.part_url.replace("{part_number}", "1");
      const putResp = await fetch(partUrl, {
        method: "PUT",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/octet-stream",
          ...(shaHex ? { "X-Part-Sha256": shaHex } : {}),
          ...(session ? accountSessionHeaders(session) : {}),
        },
        body: bytes,
      });
      if (!putResp.ok) {
        const errJson = await putResp.json().catch(() => null);
        throw new Error(errJson?.error?.message || errJson?.message || `HTTP ${putResp.status}`);
      }

      setUploadFeedback(ui("kbUI.stepIndexing"), "info");
      const customTitle = $("knowledgeTitleInput")?.value?.trim() || "";
      const createRes = await api("/api/knowledge/documents", {
        session_id: upload.session_id || upload.file_id,
        file_id: upload.file_id,
        ...(customTitle ? { title: customTitle } : {}),
        auto_index: true,
      });
      const doc = createRes?.document;
      pendingFile = null;
      if ($("knowledgeFileInput")) $("knowledgeFileInput").value = "";
      if ($("knowledgeTitleInput")) $("knowledgeTitleInput").value = "";
      renderPendingFileState();

      if (doc) {
        selectedDocId = doc.id;
        targetChunkId = "";
        currentOffset = 0;
      }
      await loadOverview({ preserveSelection: true });
      if (doc?.status === "indexed") {
        setUploadFeedback(
          ui("kbUI.uploadIndexed", { title: doc.title, pages: doc.page_count, chunks: doc.chunk_count }),
          "success",
        );
        setControlFeedbackState(uploadBtn, "success");
      } else if (doc?.status === "failed") {
        setUploadFeedback(
          ui("kbUI.uploadParseFailed", { reason: createRes?.parse_error?.message || doc.error_message || doc.error_code }),
          "error",
        );
        setControlFeedbackState(uploadBtn, "error");
      }
      if (searchQuery) {
        await runSearch(searchQuery);
      }
    } catch (error) {
      setUploadFeedback(error?.message || ui("kbUI.uploadParseFailed", { reason: "unknown" }), "error");
      setControlFeedbackState(uploadBtn, "error");
    } finally {
      uploadInFlight = false;
      renderPendingFileState();
    }
  }

  async function runSearch(explicitQuery = null) {
    const input = $("knowledgeSearchInput");
    const q = (explicitQuery !== null ? String(explicitQuery) : String(input?.value || "")).trim();
    if (!q) {
      setStatusPill(ui("kbUI.searchQueryRequired"), "warning");
      return;
    }
    const seq = ++searchSequence;
    const searchBtn = $("knowledgeSearchBtn");
    searchQuery = q;
    searchHits = [];
    searchTotal = 0;
    if (input && input.value !== q) input.value = q;
    setControlFeedbackState(searchBtn, "busy");
    setStatusPill(ui("kbUI.searching"), "info");
    const panel = $("knowledgeSearchResultsSection");
    const summaryEl = $("knowledgeSearchSummary");
    const list = $("knowledgeSearchResults");
    if (panel && summaryEl && list) {
      panel.classList.remove("hidden");
      summaryEl.textContent = ui("kbUI.searching");
      list.innerHTML = "";
    }
    try {
      const qs = new URLSearchParams({ q, limit: "25" });
      if (typeFilter) qs.set("doc_type", typeFilter);
      const data = await apiGet(`/api/knowledge/search?${qs.toString()}`);
      if (seq !== searchSequence) return;
      searchHits = Array.isArray(data?.hits) ? data.hits : [];
      searchTotal = Number(data?.total || 0);
      renderSearchResults();
      setControlFeedbackState(searchBtn, "success");
      setStatusPill(ui("kbUI.statusReady"), "success");
    } catch (error) {
      if (seq !== searchSequence) return;
      setControlFeedbackState(searchBtn, "error");
      setStatusPill(error?.message || "Search failed", "error");
    }
  }

  async function handleRebuildSelected() {
    if (!selectedDocId || !selectedDetail?.document) return;
    const isRetry = selectedDetail.document.status === "failed";
    const btn = $("knowledgeRebuildBtn");
    setControlFeedbackState(btn, "busy");
    setStatusPill(isRetry ? ui("kbUI.retrying") : ui("kbUI.rebuilding"), "info");
    try {
      const endpoint = isRetry
        ? `/api/knowledge/documents/${encodeURIComponent(selectedDocId)}/retry`
        : `/api/knowledge/documents/${encodeURIComponent(selectedDocId)}/rebuild`;
      const res = await api(endpoint, {});
      targetChunkId = "";
      currentOffset = 0;
      await loadOverview({ preserveSelection: true });
      if (searchQuery) await runSearch(searchQuery);
      setStatusPill(ui("kbUI.rebuildDone", { chunks: res?.document?.chunk_count || 0 }), "success");
      setControlFeedbackState(btn, "success");
    } catch (error) {
      await loadOverview({ preserveSelection: true }).catch(() => {});
      setStatusPill(ui("kbUI.rebuildFailed", { reason: error?.message || "error" }), "error");
      setControlFeedbackState(btn, "error");
    }
  }

  async function handleDownloadSelected() {
    if (!selectedDocId) return;
    const btn = $("knowledgeDownloadBtn");
    setControlFeedbackState(btn, "busy");
    try {
      setStatusPill(ui("kbUI.downloading"), "info");
      const res = await api(`/api/knowledge/documents/${encodeURIComponent(selectedDocId)}/download`, {});
      const url = res?.download?.url;
      if (!url) throw new Error("download_url missing");
      const link = document.createElement("a");
      link.href = url;
      link.download = selectedDetail?.document?.file_name || "";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setStatusPill(ui("kbUI.statusReady"), "success");
      setControlFeedbackState(btn, "success");
    } catch (error) {
      setStatusPill(ui("kbUI.downloadFailed", { reason: error?.message || "error" }), "error");
      setControlFeedbackState(btn, "error");
    }
  }

  async function handleDeleteSelected() {
    const doc = selectedDetail?.document;
    if (!doc) return;
    const confirmed = await confirmAction({
      title: ui("kbUI.deleteConfirmTitle"),
      message: ui("kbUI.deleteConfirmBody", { title: doc.title || doc.file_name }),
      confirmText: commonText("common.delete"),
      danger: true,
    });
    if (!confirmed) return;

    const btn = $("knowledgeDeleteBtn");
    setControlFeedbackState(btn, "busy");
    try {
      await api(`/api/knowledge/documents/${encodeURIComponent(doc.id)}/delete`, {});
      searchHits = searchHits.filter((h) => h.doc_id !== doc.id);
      selectedDocId = "";
      selectedDetail = null;
      targetChunkId = "";
      setMobileDetailOpen(false);
      await loadOverview({ preserveSelection: false });
      if (searchQuery) await runSearch(searchQuery);
      setStatusPill(ui("kbUI.deletedDone"), "success");
      showToast(ui("kbUI.deletedDone"), { tone: "success" });
    } catch (error) {
      setStatusPill(ui("kbUI.deleteFailed", { reason: error?.message || "error" }), "error");
      setControlFeedbackState(btn, "error");
    }
  }

  function bindEvents() {
    if (bound) return;
    bound = true;

    if (typeof MutationObserver === "function" && document.documentElement) {
      let lastLang = document.documentElement.lang;
      const langObserver = new MutationObserver(() => {
        const nextLang = document.documentElement.lang;
        if (nextLang === lastLang) return;
        lastLang = nextLang;
        if (!getAccount?.() || $("knowledgePage")?.classList.contains("hidden")) return;
        renderQuotaAndLimits();
        renderPendingFileState();
        renderDocumentList();
        renderSearchResults();
        renderDetailPane();
        setStatusPill(featureDisabled ? ui("kbUI.statusDisabled") : ui("kbUI.statusReady"), featureDisabled ? "warning" : "success");
      });
      langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    }

    $("knowledgeBackBtn")?.addEventListener("click", () => navigate?.("/select"));
    $("knowledgeRefreshBtn")?.addEventListener("click", () => { void loadOverview({ preserveSelection: true }); });
    $("knowledgeChooseFileBtn")?.addEventListener("click", () => $("knowledgeFileInput")?.click());
    $("knowledgeFileInput")?.addEventListener("change", (event) => {
      const file = event.target?.files?.[0];
      if (file) pickFile(file);
    });
    $("knowledgeUploadBtn")?.addEventListener("click", () => { void handleUploadAndIndex(); });

    const dropZone = $("knowledgeUploadDropZone");
    if (dropZone) {
      dropZone.addEventListener("dragenter", (event) => {
        event.preventDefault();
        dragDepth += 1;
        dropZone.classList.add("is-dragover");
      });
      dropZone.addEventListener("dragover", (event) => {
        event.preventDefault();
      });
      dropZone.addEventListener("dragleave", () => {
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) dropZone.classList.remove("is-dragover");
      });
      dropZone.addEventListener("drop", (event) => {
        event.preventDefault();
        dragDepth = 0;
        dropZone.classList.remove("is-dragover");
        const file = event.dataTransfer?.files?.[0];
        if (file) pickFile(file);
      });
    }

    $("knowledgeSearchForm")?.addEventListener("submit", (event) => {
      event.preventDefault();
      void runSearch();
    });
    $("knowledgeSearchClearBtn")?.addEventListener("click", () => {
      searchQuery = "";
      searchHits = [];
      searchTotal = 0;
      if ($("knowledgeSearchInput")) $("knowledgeSearchInput").value = "";
      renderSearchResults();
    });
    $("knowledgeTypeFilter")?.addEventListener("change", (event) => {
      typeFilter = String(event.target?.value || "");
      renderDocumentList();
      if (searchQuery) void runSearch(searchQuery);
    });
    $("knowledgeStatusFilter")?.addEventListener("change", (event) => {
      statusFilter = String(event.target?.value || "");
      renderDocumentList();
    });

    $("knowledgeSearchResults")?.addEventListener("click", (event) => {
      const btn = event.target?.closest?.("[data-kb-jump-doc]");
      const card = event.target?.closest?.("[data-doc-id][data-chunk-id]");
      const docId = btn?.dataset?.kbJumpDoc || card?.dataset?.docId;
      const chunkId = btn?.dataset?.kbJumpChunk || card?.dataset?.chunkId;
      if (docId && chunkId) {
        void openDocumentDetail(docId, { chunkId, openMobile: true });
      }
    });

    $("knowledgeDocumentList")?.addEventListener("click", (event) => {
      const card = event.target?.closest?.("[data-doc-id]");
      if (card?.dataset?.docId) {
        void openDocumentDetail(card.dataset.docId, { openMobile: true });
      }
    });
    $("knowledgeDocumentList")?.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const card = event.target?.closest?.("[data-doc-id]");
      if (card?.dataset?.docId) {
        event.preventDefault();
        void openDocumentDetail(card.dataset.docId, { openMobile: true });
      }
    });

    $("knowledgeDetailBackMobileBtn")?.addEventListener("click", () => setMobileDetailOpen(false));
    $("knowledgeRebuildBtn")?.addEventListener("click", () => { void handleRebuildSelected(); });
    $("knowledgeDownloadBtn")?.addEventListener("click", () => { void handleDownloadSelected(); });
    $("knowledgeDeleteBtn")?.addEventListener("click", () => { void handleDeleteSelected(); });

    $("knowledgeChunksPrevBtn")?.addEventListener("click", () => {
      if (!selectedDocId) return;
      const nextOffset = Math.max(0, currentOffset - 40);
      void openDocumentDetail(selectedDocId, { offset: nextOffset, openMobile: false });
    });
    $("knowledgeChunksNextBtn")?.addEventListener("click", () => {
      if (!selectedDocId) return;
      const nextOffset = currentOffset + 40;
      void openDocumentDetail(selectedDocId, { offset: nextOffset, openMobile: false });
    });
  }

  return {
    async show(options = {}) {
      bindEvents();
      const account = getAccount?.();
      if (!account) return;
      if (ownerId && ownerId !== String(account.id)) {
        clearAccountCache();
      }
      await loadOverview({ preserveSelection: true });
      if (options?.docId) {
        await openDocumentDetail(options.docId, { chunkId: options.chunkId || "", openMobile: true });
      }
    },
    async prepare() {
      bindEvents();
    },
    async refresh() {
      if (!getAccount?.()) return;
      await loadOverview({ preserveSelection: true });
      renderSearchResults();
    },
    accountUpdated() {
      const account = getAccount?.();
      if (!account) {
        clearAccountCache();
        return;
      }
      if (ownerId && ownerId !== String(account.id)) {
        clearAccountCache();
      }
      renderQuotaAndLimits();
      renderPendingFileState();
      renderDocumentList();
      renderSearchResults();
      renderDetailPane();
    },
    clearAccountCache,
  };
}
