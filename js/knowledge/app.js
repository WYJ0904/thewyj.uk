import { mountClip, forgetOfflineClips } from "./clip.js?release=20261221-aeris-v70-accounts";
import { translate, formatDateTime, sharedStorageText } from "../core/locale.js?release=20261221-aeris-v70-accounts";
import { t as commonText } from "../core/i18n.js?release=20261221-aeris-v70-accounts";
import { escapeHtml } from "../core/ui.js?release=20261221-aeris-v70-accounts";
import { accountSessionHeaders } from "../core/session.js?release=20261221-aeris-v70-accounts";
import { setControlFeedbackState, showToast } from "../core/motion.js?release=20261221-aeris-v70-accounts";
import { reconcileKeyedRows } from "../core/keyed-list.js?release=20261221-aeris-v70-accounts";

export const kbUICopy = {
  "statusReady": ["知识库已就绪", "Knowledge base ready", "ナレッジベース準備完了"],
  "statusDisabled": ["功能开关未启用", "Feature disabled", "機能フラグ無効"],
  "statusLoading": ["正在加载私有资料库…", "Loading private library…", "非公開ライブラリを読み込み中…"],
  "sharedSummary": ["资料 {usedDocs}/{maxDocs} · {storage} · 已索引 {chunks} 段", "Documents {usedDocs}/{maxDocs} · {storage} · Indexed chunks {chunks}", "資料 {usedDocs}/{maxDocs} 件・{storage}・索引 {chunks} 件"],
  "quotaSummary": ["已存 {usedDocs} / {maxDocs} 份资料 · 已用 {usedSize} / {maxSize}（剩余 {remSize}）· 已索引 {chunks} 段", "Documents {usedDocs} / {maxDocs} · Used {usedSize} / {maxSize} (Remaining {remSize}) · Indexed chunks {chunks}", "資料 {usedDocs} / {maxDocs} 件・使用済み {usedSize} / {maxSize}（残り {remSize}）・索引 {chunks} 件"],
  "quotaOverWarning": ["当前权益配额上限为 {maxDocs} 份 / {maxSize}，已存资料（{usedDocs} 份 / {usedSize}）将全部保留并支持阅读、检索、下载与删除；清理至配额以内或升级权益后可恢复上传。", "Current plan quota is {maxDocs} docs / {maxSize}. Your existing {usedDocs} docs ({usedSize}) remain readable, searchable, downloadable, and deletable; free space or renew plan to upload more.", "現在のプラン上限は {maxDocs} 件・{maxSize} です。既存の {usedDocs} 件（{usedSize}）は閲覧・検索・ダウンロード・削除が可能ですが、新規アップロードには整理またはプラン更新が必要です。"],
  "limitsHint": ["支持 TXT、Markdown（.md/.markdown）、Word（.docx/.doc）与可提取文字的 PDF · 支持批量上传 · 单文件 ≤ {maxFile} · 旧版 .doc 解析上限 {docMax}（超出请在上传前另存为 .docx/.pdf）· DOCX 解压总量 ≤ {docxMax} · PDF ≤ {maxPages} 页", "Supports TXT, Markdown (.md/.markdown), Word (.docx/.doc), and text-extractable PDF · Batch upload · Max {maxFile} (legacy .doc ≤ {docMax}, convert to .docx/.pdf if larger; DOCX extracted ≤ {docxMax}) · Max {maxPages} PDF pages", "TXT・Markdown（.md/.markdown）・Word（.docx/.doc）・テキスト抽出可能な PDF に対応（一括アップロード対応）· 上限 {maxFile}（旧 .doc 上限 {docMax}、超える場合は .docx/.pdf へ変換）· DOCX 展開上限 {docxMax} · PDF 最大 {maxPages} ページ"],
  "selectedFile": ["已选择：{name}（{size}）", "Selected: {name} ({size})", "選択中: {name}（{size}）"],
  "selectedMulti": ["待传队列已加入 {count} 个文件（{waiting} 个待上传）", "{count} files in queue ({waiting} waiting)", "キューに {count} 件（待機 {waiting} 件）"],
  "noFile": ["尚未选择文件", "No file selected", "ファイル未選択"],
  "pickRequired": ["请先选择 TXT、Markdown、Word（.docx/.doc）或 PDF 文件。", "Choose TXT, Markdown, Word (.docx/.doc), or PDF files first.", "先に TXT・Markdown・Word（.docx/.doc）・PDF ファイルを選択してください。"],
  "badExtension": ["仅支持 TXT、Markdown（.md/.markdown）、Word（.docx/.doc）和可提取文字的 PDF 文件。", "Only TXT, Markdown (.md/.markdown), Word (.docx/.doc), and text-extractable PDF files are supported.", "TXT・Markdown（.md/.markdown）・Word（.docx/.doc）・テキスト抽出可能な PDF のみ対応しています。"],
  "fileEmpty": ["所选文件为空（0 字节），无法上传建立索引。", "The selected file is empty (0 bytes).", "選択したファイルは空（0 バイト）のため登録できません。"],
  "fileTooLarge": ["文件体积超出单文件上限（最大 {maxFile}）。", "File exceeds the maximum single-file size ({maxFile}).", "ファイルサイズが単体上限（最大 {maxFile}）を超えています。"],
  "docTooLargeForBinary": ["旧版二进制 .doc 受边缘解析内存限制，单文件上限为 {docMax}；为避免上传后解析失败，请先另存为 .docx 或 .pdf（仍享 {maxFile} 单文件额度）。", "Legacy binary .doc files are capped at {docMax} for safe edge memory parsing. Save as .docx or .pdf to keep your {maxFile} single-file limit.", "旧バイナリ .doc はメモリ保護のため {docMax} が上限です。{maxFile} 上限のまま利用するには .docx または .pdf で保存してください。"],
  "stepInit": ["正在向 Task 28 申请私有上传通道…", "Initializing private upload channel…", "非公開アップロード経路を初期化中…"],
  "stepUploading": ["正在上传原始文件至私有存储…", "Uploading original file to private storage…", "原本ファイルを非公開ストレージにアップロード中…"],
  "stepUploadingPart": ["正在分片上传原件（第 {part} / {total} 片）…", "Uploading part {part} of {total} to private storage…", "原本を分割アップロード中（{part} / {total}）…"],
  "stepIndexing": ["正在解析文档并建立全文与向量索引…", "Parsing document and building search & vector indexes…", "文書を解析して検索・ベクトル索引を作成中…"],
  "stepIndexingProgress": ["正在分批解析与建立索引（{percent}% · 已处理 {chunks} 段）…", "Batch indexing in progress ({percent}% · {chunks} chunks)…", "バッチ索引を作成中（{percent}% · {chunks} 件）…"],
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
  "metaVector": ["向量索引", "Vector index", "ベクトル索引"],
  "vectorReady": ["已向量化 ({count})", "Embedded ({count})", "ベクトル済み ({count})"],
  "vectorPending": ["待向量化", "Vector pending", "ベクトル待ち"],
  "vectorFailed": ["向量失败：{reason}", "Vector failed: {reason}", "ベクトル失敗: {reason}"],
  "vectorDisabled": ["仅关键词模式", "Keyword-only", "キーワードのみ"],
  "aiShared": ["向量化与问答共用 AI 额度，可在账户的会员与权益中查看。","Embeddings and answers share your AI allowance. See Account → Membership.","ベクトル化と質問回答は AI 枠を共有します。アカウントの会員特典で確認できます。"],
  "aiQuotaReady": ["向量引擎：{embedModel} · 今日向量 {embedUsed}/{embedLimit} · 问答 {ragUsed}/{ragLimit}", "Vectors: {embedModel} · Daily embed {embedUsed}/{embedLimit} · Q&A {ragUsed}/{ragLimit}", "ベクトル: {embedModel} · 本日の埋込 {embedUsed}/{embedLimit} · Q&A {ragUsed}/{ragLimit}"],
  "aiQuotaDisabled": ["当前环境仅开启关键词全文检索（Workers AI / Vectorize 未启用）", "Keyword-only mode active (Workers AI / Vectorize unavailable in this environment).", "キーワード全文検索モード（Workers AI / Vectorize 無効）。"],
  "sourceKeyword": ["关键词", "Keyword", "キーワード"],
  "sourceSemantic": ["语义 {score}", "Semantic {score}", "意味 {score}"],
  "sourceHybrid": ["混合 {score}", "Hybrid {score}", "統合 {score}"],
  "qaEmpty": ["选择资料范围并输入问题，系统将基于混合检索结果生成带可点击来源引用的回答。", "Choose a scope and ask a question to receive a grounded answer with clickable source citations.", "対象範囲を選択して質問すると、出典リンク付きの根拠ある回答を生成します。"],
  "qaLoading": ["正在混合检索私有资料并生成带引用回答…", "Retrieving private passages and generating cited answer…", "関連箇所を検索し出典付き回答を生成中…"],
  "qaNeedQuestion": ["请输入问题内容。", "Please enter a question.", "質問を入力してください。"],
  "qaNeedSingleDoc": ["请先在上方列表中选择一份已索引资料。", "Select an indexed document first.", "先に索引済みの資料を1件選択してください。"],
  "qaNeedSelectedDocs": ["请勾选至少一份已索引资料作为问答范围。", "Select at least one indexed document for Q&A scope.", "Q&A の対象とする索引済み資料を1件以上チェックしてください。"],
  "qaCancelled": ["已取消本次问答生成。", "Generation cancelled.", "回答生成をキャンセルしました。"],
  "qaCopied": ["已复制回答内容与来源摘要", "Answer copied to clipboard", "回答をコピーしました"],
  "qaCopyBtn": ["复制回答", "Copy answer", "回答をコピー"],
  "qaCitationsTitle": ["已核验原文来源（点击跳转原文）", "Verified sources (click to jump)", "検証済み出典（クリックで移動）"],
  "qaNoCitations": ["当前资料中无足够可核验依据，未引用来源。", "No verifiable source citations support an answer here.", "十分な検証済み根拠がないため出典はありません。"],
  "qaStatusDone": ["生成完成 · {ms} ms", "Answered · {ms} ms", "完了 · {ms} ms"],
  "qaStatusInsuff": ["依据不足（未编造回答）", "Insufficient evidence", "根拠不足"],
  "qaStatusRefused": ["已拦截不安全指令", "Blocked unsafe prompt", "不正プロンプトを拒否"],
  "qaCleared": ["已清空当前问答会话", "Conversation cleared", "会話をクリアしました"],
  "emptyChunksFailed": ["该文档当前未能提取可检索文本：{reason}。请检查原文件是否为加密、损坏或无文字层的扫描 PDF 后重试或删除。", "No searchable passages were extracted: {reason}. Check whether the file is encrypted, corrupted, or scanned without a text layer, then retry or delete.", "検索可能なテキストを抽出できませんでした: {reason}。暗号化・破損・テキスト層なしのスキャン PDF でないか確認し、再試行または削除してください。"],
  "emptyChunksNone": ["当前范围内暂无文本片段。", "No passages in this range.", "この範囲にテキストチャンクはありません。"],
  "readerRange": ["显示第 {from}–{to} 段（共 {total} 段）", "Showing passages {from}–{to} of {total}", "{from}–{to} 段落を表示中（全 {total} 段落）"],
  "queueWaiting": ["等待上传", "Waiting", "アップロード待ち"],
  "queueUploading": ["正在上传 {percent}%", "Uploading {percent}%", "アップロード中 {percent}%"],
  "queueParsing": ["正在解析与建立索引 {percent}%", "Parsing & indexing {percent}%", "解析・索引作成中 {percent}%"],
  "queueIndexed": ["处理完成（{chunks} 段）", "Indexed ({chunks} passages)", "完了（{chunks} 段落）"],
  "queueFailed": ["处理失败", "Failed", "失敗"],
  "queueCancelled": ["已取消", "Cancelled", "キャンセル済み"],
  "queueRemove": ["移除", "Remove", "削除"],
  "queueCancel": ["取消", "Cancel", "キャンセル"],
  "queueRetry": ["重试", "Retry", "再試行"],
  "batchSummary": ["共 {total} 个文件 · 已完成 {done} · 失败 {failed} · 待处理 {pending}（总进度 {percent}%）", "{total} files · {done} indexed · {failed} failed · {pending} pending ({percent}%)", "全 {total} 件・完了 {done}・失敗 {failed}・待機/処理中 {pending}（{percent}%）"],
  "batchDone": ["批量处理结束：成功 {done} 个，失败 {failed} 个。", "Batch finished: {done} indexed, {failed} failed.", "一括処理完了: 成功 {done} 件・失敗 {failed} 件。"],
};

const ui = (id, params) => (id.startsWith("kbUI.") ? translate(kbUICopy, id.slice(5), params) : commonText(id, params));
const ALLOWED_EXT_RE = /\.(txt|md|markdown|pdf|docx|doc)$/i;
const MAX_BATCH_CONCURRENCY = 2;
const DEFAULT_MAX_FILE_BYTES = 50 * 1024 * 1024;
const DEFAULT_MAX_BINARY_DOC_BYTES = 32 * 1024 * 1024;
const DEFAULT_MAX_DOCX_TOTAL_BYTES = 80 * 1024 * 1024;
const DEFAULT_MAX_PDF_PAGES = 500;

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  if (n < 1024 * 1024 * 1024) {
    const mib = n / (1024 * 1024);
    return `${mib >= 100 && Number.isInteger(mib) ? mib.toFixed(0) : mib.toFixed(mib % 1 === 0 ? 0 : 2)} MiB`;
  }
  const gib = n / (1024 * 1024 * 1024);
  return `${gib.toFixed(gib % 1 === 0 ? 0 : 2)} GiB`;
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

const studyText = {
  drafts:['我的草稿','Drafts','下書き'],jobs:['生成任务','Generation jobs','生成履歴'],history:['学习历史','Study history','学習履歴'],
  aiQuote:['AI 制卡报价','Get AI quote','AI 生成の見積もり'],ruleDraft:['保存规则草稿（免费）','Create free rule-based draft','無料で下書きを作成'],
  confirmAi:['确认生成并按用量结算','Generate and bill for usage','生成して従量課金を承認'],
  estimate:['预估上限 {max} · 免费额度 {free} · 钱包最多 {paid}','Estimate up to {max} · allowance {free} · wallet up to {paid}','見積上限 {max} · 無料枠 {free} · ウォレット上限 {paid}'],
  range:['选择页码、章节和题型','Pages, sections and card types','ページ、章、カードの種類'],
  concept:['概念','Concept','概念'],qa:['问答','Question and answer','一問一答'],
  exportCards:['导出 JSON','Export JSON','JSON を出力'],drop:['删除这份草稿','Delete draft','下書きを削除'],
  editCard:['保存修改','Save edits','変更を保存'],duplicates:['全稿查重','Check all duplicates','全体の重複を確認'],
  similarCard:['有相似或重复项','Similar or duplicate','類似または重複あり'],
  recovery:['核对原操作','Check original operation','元の操作を確認'],cancelJob:['取消后续批次','Cancel remaining batches','残りの処理を中止'],
  missing:['来源不可用','Source unavailable','参照元は利用できません'],empty:['暂无记录','No records yet','記録なし'],
  readOnly:['存储保护期内可查看、导出或删除草稿。','During storage protection you can view, export or delete drafts.','容量保護期間中は閲覧、出力、削除ができます。'],
  checkAll:['全选','Select all','すべて選択'],clearAll:['取消全选','Clear selection','すべて解除'],
  conflict:['草稿有新版本，请重新打开核对。','Reopen to review a newer draft.','下書きが更新されました。開き直してください。'],
  retryFailed:['只重试失败项','Retry failed cards only','失敗したカードだけ再試行'],failed:['失败','Failed','失敗'],
  selected:['选择','Select','選択'],closed:['已完成','Completed','完了'],running:['处理中','In progress','処理中'],
  partial:['部分完成','Partially complete','一部完了'],cancelled:['已取消','Cancelled','キャンセル済み'],
  quoted:['已报价','Quoted','見積済み'],needs_reconcile:['待核对','Pending verification','確認待ち'],
  expiresOn:['有效至','Expires','有効期限'],expired:['已到期','Expired','期限切れ'],
  paid:['钱包扣款','Wallet charge','ウォレット決済'],stats:['已采纳 / 候选','Accepted / proposed','採用 / 候補'],
  pageFrom:['起始页','First page','開始ページ'],pageTo:['结束页','Last page','終了ページ'],
  allSections:['全部章节','All sections','すべての章'],scan:['扫描件没有可用文字层','Scanned PDF without text','テキスト層のない PDF'],
  refreshCards:['刷新','Refresh','更新'],

  title:["资料制卡","Study cards","資料からカード作成"],
  choose:["选择最多 6 份已索引资料。预览不收费，确认后才加入私人复习。重建索引或删除原文会移除关联卡片。","Choose up to 6 indexed files. Preview is free. Only confirmed cards enter private review. Reindexing or deleting a source removes its cards.","索引済みの資料を6件まで選択。プレビューは無料です。確認後に個人の復習に追加します。再索引・削除時は関連カードも消えます。"],
  english:["英语","English","英語"],japanese:["日语","Japanese","日本語"],
  preview:["预览卡片","Preview cards","プレビュー"],queue:["到期复习","Review due cards","今日の復習"],
  save:["确认加入复习","Add selected to review","選択して復習に追加"],
  none:["本页没有合适的原文，请换一页或资料。","No suitable text here. Try another page or file.","別のページまたは資料をお試しください。"],
  source:["回到原文","Open source","原文を開く"],next:["下一页","Next page","次のページ"],
  previous:["上一页","Previous page","前のページ"],
  ai:["AI 推荐（按用量计费）","AI picks (usage charges apply)","AI おすすめ（従量課金）"],
  consent:["将本页前 12 张卡片的内容交给所选模型，按 AI 额度与钱包规则结算。继续吗？","Send the first 12 prompts and answers to your selected model? AI allowance and wallet charges apply.","先頭12枚の問題と解答を選択中のモデルに送信します。AI 枠とウォレットが適用されます。続行しますか？"],
  fail:["操作未完成，请刷新核对后再试。","Refresh to check the result before retrying.","更新して結果を確認してください。"],
  limit:["每次最多加入 40 张卡片。","Select up to 40 cards at a time.","一度に選択できるのは40枚までです。"],
  saved:["新增 {n} 张，已存在 {d} 张。","Added {n}. Already saved: {d}.","追加 {n} 枚、登録済み {d} 枚。"],
  done:["暂无到期卡片。","No cards due.","復習するカードはありません。"],
  word:["生词","Vocabulary","単語"],grammar:["语法","Grammar","文法"],example:["续写例句","Complete the example","例文の続き"],exercise:["填空","Fill the gap","穴埋め"],
  front:["题面","Prompt","問題"],back:["答案","Answer","答え"],
  types:["全部题型","All card types","すべての種類"],
  up:["上移","Move up","上へ"],down:["下移","Move down","下へ"],remove:["移除","Remove","除外"],
  undoRemove:["撤销移除","Undo removal","除外を元に戻す"],
  otherPage:["与第 {p} 页第 {n} 张重复","Matches card {n} on page {p}","{p}ページの{n}枚目と重複"],
  duplicate:["与第 {n} 张重复","Duplicate of card {n}","{n} 枚目と重複"],
  invalid:["请填写不同的题面和答案。","Enter a distinct prompt and answer.","問題と答えに異なる内容を入力してください。"],
  count:["预览 {n} 张，已选 {s} 张","{n} cards · {s} selected","プレビュー {n} 枚・選択中 {s} 枚"],
  smaller:["内容过长，请分批确认。","Select fewer cards per batch.","内容が長いため、分けて追加してください。"],
  resetDraft:["重置本页","Reset page","このページをリセット"],
  discard:["更换资料或学习语言会清除所有预览页的修改，继续吗？","Changing files or study language discards edits on all preview pages. Continue?","資料または学習言語を変更すると、全ページの編集が失われます。続行しますか？"],
  resetConfirm:["放弃本页的编辑和选择吗？","Discard edits and selections on this page?","このページの編集と選択を破棄しますか？"],
  answer:["输入答案","Your answer","解答を入力"],check:["核对答案","Check answer","答え合わせ"],
  right:["正确","Correct","正解"],wrong:["参考答案","Expected answer","正答"],
  location:["第 {p} 页 · 第 {n} 段","Page {p} · Paragraph {n}","{p} ページ・第 {n} 段落"],
  pending:["处理中…","Working…","処理中…"],help:["请选择资料或卡片。","Select a file or card first.","資料またはカードを選択してください。"]
};
const studyLabel=(id,values)=>translate(studyText,id,values);

export function mountStudyCards({ access, docs, api, apiGet, jump, current, preserveDraft }) {
  const list=document.getElementById("knowledgeDocumentList");
  const oldPanel=document.getElementById("knowledgeStudyCards");
  const wasOpen=oldPanel?.open;
  const versions=new Map(docs.filter(doc=>doc.status==="indexed").map(doc=>[
    doc.id,JSON.stringify([doc.file_id,doc.sha256_hex,doc.indexed_at,doc.last_job_id])
  ]));
  const candidate=preserveDraft && oldPanel?.studyDraft?.();
  const previous=candidate && access?.languages?.includes(candidate.language) &&
    candidate.docs.every(id=>versions.has(id) && versions.get(id)===candidate.versions.get(id)) ? candidate : null;
  oldPanel?.remove();
  if (!list || !access?.languages?.length) return;
  function node(parent,tag,text,cls){
    const el=document.createElement(tag);
    if(text!==undefined) el.textContent=text;
    if(cls) el.className=cls;
    parent.append(el);
    return el;
  }
  const t=studyLabel;
  const panel=document.createElement("details");
  panel.id="knowledgeStudyCards";
  panel.open=!!wasOpen;
  list.before(panel);
  node(panel,"summary",t("title"));
  const wrapper=node(panel,"div",undefined,"study-wrap");
  const lang=node(wrapper,"select");
  lang.setAttribute("aria-label",t("title"));
  for(const code of access.languages) node(lang,"option",t(code)).value=code;
  const status=node(wrapper,"div","","meta-line");
  status.setAttribute("role","status");
  const body=node(wrapper,"div",undefined,"study-wrap");
  const choices=new Set(previous?.docs);
  if(previous)lang.value=previous.language;
  let work=false;
  const drafts=previous?.drafts || new Map();
  let studyLanguage=lang.value;
  function changed({rows,cards}){
    return rows.length!==cards.length || rows.some((r,i)=>r.card!==cards[i] || r.front!==r.card.front || r.back!==r.card.back);
  }
  function allowClear(){
    return ![...drafts.values()].some(data=>changed(data)||data.rows.some(row=>row.selected)) || window.confirm(t("discard"));
  }
  let activeOffset=previous?.offset;
  panel.studyDraft=()=>current() && !work && {docs:[...choices],language:lang.value,drafts,versions,offset:activeOffset};
  const alive=()=>panel.isConnected && current();
  const invoke=(action,input={})=>api("/api/knowledge/cards",{action,language:lang.value,...input});
  function button(parent,key,action,primary=false){
    const el=node(parent,"button",t(key),primary?"primary":"button-secondary");
    el.type="button"; el.dataset.study=key;
    el.onclick=async()=>{
      if(work||!alive())return;
      work=true;
      wrapper.inert=true;
      status.textContent=t("pending");
      try {
        const message=await action();
        if(alive())status.textContent=message||"";
      } catch(e) { if(alive())status.textContent=e.code==='draft_version_conflict'?t('conflict'):e.code==='storage_protected'?t('readOnly'):t('fail')+(e.code?' · '+e.code:''); }
      finally { work=false;wrapper.inert=false; }
    };
    return el;
  }
  const controls=node(wrapper,"div",undefined,"study-buttons");
  wrapper.insertBefore(controls,status);
  const docBox=node(wrapper,"div",undefined,"study-files");
  wrapper.insertBefore(docBox,controls);
  node(docBox,"p",t("choose"),"meta-line");
  for(const doc of docs.filter(d=>d.status==="indexed")){
    const label=node(docBox,"label");
    const input=node(label,"input");input.type="checkbox";
    input.checked=choices.has(doc.id);
    node(label,"span",doc.title||doc.file_name);
    input.onchange=()=>{
      if(input.checked && choices.size>=6){input.checked=false;status.textContent=t("choose");return;}
      if(!allowClear()){input.checked=!input.checked;return;}
      input.checked?choices.add(doc.id):choices.delete(doc.id);
      clear();
    };
  }
  function clear(){body.replaceChildren();status.textContent="";drafts.clear();activeOffset=undefined;}
  lang.onchange=()=>{
    if(!allowClear()){lang.value=studyLanguage;return;}
    studyLanguage=lang.value;
    clear();
  };
  function reference(box,c){
    const link=button(box,"source",()=>jump(c.doc,{chunkId:c.chunk}));
    link.textContent+=" · "+c.title+" · "+t("location",{p:c.page,n:c.paragraph});
  }
  async function preview(offset){
    if(!choices.size)return t("help");
    const batch={docs:[...choices],offset};
    let data=drafts.get(offset);
    if(!data){
      data=await invoke("preview",batch);
      if(!alive())return;
      data.rows=data.cards.map(card=>({card,front:card.front,back:card.back,selected:false}));
      drafts.set(offset,data);
    }
    activeOffset=offset;
    body.replaceChildren();
    const filter=node(body,"select");
    filter.dataset.study="filter";
    filter.setAttribute("aria-label",t("types"));
    node(filter,"option",t("types")).value="";
    for(const kind of new Set(data.cards.map(card=>card.kind)))node(filter,"option",t(kind)).value=kind;
    filter.value=data.kind||"";
    filter.onchange=()=>{data.kind=filter.value;render();};
    const visible=row=>!filter.value||row.card.kind===filter.value;
    const count=node(body,"div","","meta-line");
    count.setAttribute("aria-live","polite");
    const {rows}=data;
    const ai=data.cards.length&&access.ai?button(body,"ai",async()=>{
      if(!window.confirm(t("consent")))return;
      const {suggested}=await invoke("rank",{...batch,selection:data.cards.slice(0,12).map(({id,chunk})=>({id,chunk}))});
      for(const row of rows)row.selected=suggested.includes(row.card.id);
      render();
    }):null;
    const save=button(body,"save",async()=>{
      const selection=[];
      for(const row of rows){
        if(!row.selected || !visible(row))continue;
        if(row.invalid)return t("invalid");
        const {card}=row;
        const item={id:card.id,chunk:card.chunk};
        if(row.front!==card.front || row.back!==card.back)item.edit={front:row.front,back:row.back};
        selection.push(item);
      }
      if(!selection.length)return t("help");
      if(selection.length>40)return t("limit");
      const payload={...batch,selection};
      if(new TextEncoder().encode(JSON.stringify({action:"save",language:lang.value,...payload})).length>16384)return t("smaller");
      const {added,total}=await invoke("save",payload);
      for(const row of rows)if(visible(row))row.selected=false;
      render();
      return t("saved",{n:added,d:total-added});
    },true);
    const reset=button(body,"resetDraft",()=>{
      if(!window.confirm(t("resetConfirm")))return;
      drafts.delete(offset);
      return preview(offset);
    });
    const removed=data.removed ||= [];
    const undo=button(body,"undoRemove",()=>{
      const entry=removed.pop();
      rows.splice(entry.index,0,entry.row);
      render();
    });
    const grid=node(body,"div",undefined,"study-wrap");
    const fold=value=>value.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();
    function validate(){
      const seen=new Map();
      for(const [start,page] of drafts){
        if(start>=offset)continue;
        for(const [index,row] of page.rows.entries()){
          const key=JSON.stringify([fold(row.front),fold(row.back)]);
          if(!seen.has(key))seen.set(key,t("otherPage",{p:start/3+1,n:index+1}));
        }
      }
      undo.hidden=!removed.length;
      const shown=rows.filter(visible);
      count.textContent=t("count",{n:shown.length,s:shown.filter(r=>r.selected).length});
      save.hidden=!shown.length;
      const edited=changed(data);
      reset.hidden=!edited && !rows.some(row=>row.selected);
      // AI consent covers only the original order and unedited content.
      if(ai)ai.hidden=edited||!!filter.value;
      for(const [i,row] of rows.entries()){
        const front=fold(row.front),back=fold(row.back);
        const key=JSON.stringify([front,back]);
        row.invalid=!front || !back || front===back;
        const note=grid.children[i].querySelector("[data-study-note]");
        note.textContent=row.invalid?t("invalid"):seen.get(key)||"";
        note.hidden=!note.textContent;
        if(!seen.has(key))seen.set(key,t("duplicate",{n:i+1}));
      }
    }
    function render(){
      grid.replaceChildren();
      for(const [i,row] of rows.entries()){
        const c=row.card;
        const box=node(grid,"article",undefined,"study-card");
        box.hidden=!visible(row);
        const label=node(box,"label");
        const input=node(label,"input");input.type="checkbox";input.checked=row.selected;
        input.onchange=()=>{row.selected=input.checked;validate();};
        node(label,"strong",(i+1)+" · "+t(c.kind));
        for(const key of ["front","back"]){
          const caption=node(box,"label",t(key),"meta-line");
          const field=node(box,"textarea");
          caption.htmlFor=field.id="study-"+key+"-"+i;
          field.setAttribute("aria-label",t(key)+" "+(i+1));
          field.dataset.field=key;field.value=row[key];field.rows=2;
          field.maxLength=key==="front"?300:150;field.autocomplete="off";field.spellcheck=false;
          field.oninput=()=>{row[key]=field.value;validate();};
        }
        node(box,"div","","meta-line").dataset.studyNote="";
        node(box,"blockquote",c.quote,"meta-line");reference(box,c);
        const tools=node(box,"div",undefined,"study-buttons");
        function move(to){
          rows.splice(i,1);
          if(to!==null)rows.splice(to,0,row);
          else removed.push({index:i,row});
          render();
          requestAnimationFrame(()=>{
            const target=grid.children[to??Math.min(i,rows.length-1)];
            (target&&!target.hidden?target.querySelector("input"):filter).focus();
          });
        }
        button(tools,"up",()=>move(i-1)).disabled=!!filter.value||i===0;
        button(tools,"down",()=>move(i+1)).disabled=!!filter.value||i===rows.length-1;
        button(tools,"remove",()=>move(null));
      }
      validate();
    }
    render();
    const pager=node(body,"div",undefined,"study-buttons");
    if(offset)button(pager,"previous",()=>preview(offset-3));
    if(data.more)button(pager,"next",()=>preview(offset+3));
    if(!data.cards.length)return t("none");
  }
  if(activeOffset!==undefined)void preview(activeOffset);
  if(apiGet){
    const endpoints={
      drafts:'/api/knowledge/cards/drafts',jobs:'/api/knowledge/cards/jobs',history:'/api/knowledge/cards/history',
      sources:'/api/knowledge/cards/sources',generate:'/api/knowledge/cards/generate',quote:'/api/knowledge/cards/quote',
      receipt:'/api/knowledge/cards/commits/:id'
    };
    const read=path=>apiGet(path);
    const post=(path,payload={},opts)=>api(path,payload,opts);
    const money=n=>Number.isSafeInteger(n)?'¥'+(n/1e6).toFixed(6):'—';
    const when=n=>new Date(n).toLocaleString(document.documentElement.lang);
    const box=node(wrapper,'div',undefined,'study-wrap');
    wrapper.insertBefore(box,body);
    const opts=node(wrapper,'details');
    wrapper.insertBefore(opts,controls);
    node(opts,'summary',t('range'));
    const filters=node(opts,'div',undefined,'study-buttons');
    const kinds=['word','concept','qa','exercise','grammar','example'].map(key=>{
      const label=node(filters,'label'),input=node(label,'input');
      input.type='checkbox';input.value=key;input.checked=true;label.append(t(key));return input;
    });
    const ranges=new Map();
    opts.ontoggle=async()=>{
      if(!opts.open||ranges.size)return;
      try{
        const {sources}=await read(endpoints.sources+'?limit=100');
        if(!alive())return;
        for(const d of sources){
          if(!d.selectable){node(opts,'p',d.title+' · '+(d.error_code==='knowledge_pdf_no_text_layer'?t('scan'):t('missing')));continue;}
          const row=node(opts,'div',undefined,'study-buttons');node(row,'span',d.title);
          const from=node(row,'input'),to=node(row,'input'),section=node(row,'select');
          for(const [input,key] of [[from,'pageFrom'],[to,'pageTo']]){
            input.type='number';input.min='1';input.placeholder=t(key);input.setAttribute('aria-label',t(key));
          }
          section.setAttribute('aria-label',t('allSections'));node(section,'option',t('allSections')).value='';
          for(const value of d.sections)node(section,'option',value);
          ranges.set(d.doc_id,{from,to,section});
        }
      }catch{status.textContent=t('fail');}
    };
    function request(){
      const input={language:lang.value,docs:[...choices],kinds:kinds.filter(n=>n.checked).map(n=>n.value),ranges:{}};
      for(const id of choices){
        const values=ranges.get(id);if(!values)continue;
        const {from,to,section}=values;
        input.ranges[id]={};
        if(from.value)input.ranges[id].page_from=Number(from.value);
        if(to.value)input.ranges[id].page_to=Number(to.value);
        if(section.value)input.ranges[id].sections=[section.value];
      }
      return input;
    }
    const reset=()=>{box.replaceChildren();body.replaceChildren();};
    function pages(count,offset,fn){
      const nav=node(box,'div',undefined,'study-buttons');
      if(offset)button(nav,'previous',()=>fn(offset-20));
      if(count===20)button(nav,'next',()=>fn(offset+20));
    }
    async function browse(offset=0){
      const result=await read(endpoints.drafts+'?status=all&limit=20&offset='+offset);
      if(!alive())return;
      reset();
      node(box,'strong',t('drafts')+' · '+result.active_count+'/'+result.max_active_drafts);
      if(!result.drafts.length)node(box,'p',t('empty'));
      for(const d of result.drafts){
        const b=button(box,'drafts',()=>openDraft(d.id));
        b.textContent=[d.title,t(d.language),d.card_count,t('expiresOn')+' '+when(d.expires_at)].join(' · ');
      }
      pages(result.drafts.length,offset,browse);
    }
    async function openDraft(id){
      const path=endpoints.drafts+'/'+encodeURIComponent(id);
      const {draft:d,cards,storage_protected:locked}=await read(path+'?include_removed=1&limit=200');
      if(!alive())return;
      reset();
      node(box,'strong',d.title+' · v'+d.revision+' · '+t('expiresOn')+' '+when(d.expires_at));
      const bar=node(box,'div',undefined,'study-buttons');
      const writable=!locked&&d.status==='active';
      const patch=async change=>{
        await post(path,{expected_revision:d.revision,...change},{method:'PATCH'});
        if(alive())await openDraft(id);
      };
      button(bar,'exportCards',async()=>{
        const output=await read(path+'/export');
        if(!alive())return;
        const a=document.createElement('a');
        a.download=id+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(output,null,2)],{type:'application/json'}));
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      });
      if(d.status==='active')button(bar,'drop',async()=>{
        if(!window.confirm(t('drop')+' · '+d.title+'?'))return;
        await post(path+'/delete');if(alive())await browse();
      });
      button(bar,'refreshCards',()=>openDraft(id));
      if(writable){
        button(bar,'duplicates',()=>patch({op:'check_duplicates'}));
        for(const [key,selected] of [['checkAll',true],['clearAll',false]])button(bar,key,()=>patch({op:'bulk_select',selected}));
        const ids=cards.filter(c=>c.selected&&!c.removed&&c.commit_status!=='committed').map(c=>c.card_id);
        const operation_id=crypto.randomUUID();
        const receipt=result=>{
          if(!alive())return;
          reset();
          node(box,'strong',t('saved',{n:result.added_count,d:result.skipped_duplicate_count})+' · '+t('failed')+' '+result.failed_count);
          for(const r of result.results||[])if(r.error_code)node(box,'p',r.card_id+' · '+r.error_code);
          if(result.failed_count)button(box,'retryFailed',()=>commit(true));
          button(box,'drafts',browse);
        };
        const commit=async retry=>{
          if(!ids.length)return t('help');
          if(ids.length>40)return t('limit');
          if(!window.confirm(t(retry?'retryFailed':'save')+' · '+ids.length+'?'))return;
          try{receipt(await post(path+'/commit',{confirm:true,operation_id,card_ids:ids,expected_revision:d.revision,retry_failed:retry}));}
          catch(e){
            if(alive())button(box,'recovery',async()=>receipt(await read(endpoints.receipt.replace(':id',operation_id))));
            throw e;
          }
        };
        const add=button(bar,'save',()=>commit(false),true);
        add.textContent+=' · '+ids.length;add.disabled=!ids.length;
      }
      if(!cards.length)node(box,'p',t('none'));
      const grid=node(box,'div',undefined,'study-grid');
      for(const [i,c] of cards.entries()){
        const row=node(grid,'article',undefined,'study-card');
        node(row,'strong',t(c.kind)+' · '+(i+1));
        if(c.duplicate_of||c.existing_card_id||c.similar?.length)node(row,'small',t('similarCard'));
        const editable=writable&&c.commit_status!=='committed';
        if(c.removed){
          node(row,'p',c.front);
          if(editable)button(row,'undoRemove',()=>patch({op:'restore',card_ids:[c.card_id]}));
          continue;
        }
        const fields=['front','back'].map(k=>{
          const label=node(row,'label',t(k)),field=node(label,'textarea');field.rows=2;field.value=c[k];field.readOnly=!editable;return field;
        });
        if(c.source_status==='available'){
          node(row,'blockquote',c.source_quote);
          reference(row,{doc:c.doc_id,chunk:c.chunk_id,title:c.doc_title,page:c.page_number,paragraph:c.paragraph_index});
        }else node(row,'small',t('missing'));
        if(!editable)continue;
        const actions=node(row,'div',undefined,'study-buttons');
        button(actions,'editCard',()=>patch({op:'edit',card_id:c.card_id,front:fields[0].value,back:fields[1].value}));
        button(actions,'remove',()=>patch({op:'remove',card_ids:[c.card_id]}));
        const pick=button(actions,'selected',()=>patch({op:'select',card_ids:[c.card_id],selected:!c.selected}));
        pick.setAttribute('aria-pressed',String(c.selected));pick.textContent=(c.selected?'✓ ':'')+t('selected');
        for(const [key,j] of [['up',i-1],['down',i+1]])if(cards[j]){
          button(actions,key,()=>{
            const order=cards.map(x=>x.card_id);[order[i],order[j]]=[order[j],order[i]];
            return patch({op:'reorder',order});
          });
        }
      }
    }
    function quote(q){
      return q.model_name+' · '+t('estimate',{max:money(q.estimated_max_micros),free:money(q.estimated_free_covered_micros),paid:money(q.estimated_paid_max_micros)});
    }
    async function jobs(offset=0){
      const result=await read(endpoints.jobs+'?limit=20&offset='+offset);
      if(!alive())return;
      reset();
      if(!result.jobs.length)node(box,'p',t('empty'));
      for(const j of result.jobs){
        const row=node(box,'article',undefined,'study-card');
        const state=({completed:'closed',cancelling:'running'})[j.status]||j.status;
        node(row,'strong',[j.model||t('ruleDraft'),t(state),j.completed_batches+'/'+j.total_batches].join(' · '));
        if(j.error_code)node(row,'p',j.error_code);
        if(j.mode==='ai'){
          node(row,'p',t('paid')+' '+money(j.billing_summary?.total_paid_micros)+' · '+t('stats')+' '+(j.quality?.accepted??'—')+'/'+(j.quality?.received??'—'));
        }
        if(j.draft_id)button(row,'drafts',()=>openDraft(j.draft_id));
        if(['quoted','running'].includes(j.status))button(row,'cancelJob',async()=>{await post(endpoints.jobs+'/'+j.job_id+'/cancel');return jobs(offset);});
        if(j.status==='needs_reconcile')button(row,'recovery',async()=>{await post(endpoints.jobs+'/'+j.job_id+'/recover');return jobs(offset);});
        button(row,'refreshCards',async()=>{
          const detail=await read(endpoints.jobs+'/'+j.job_id);
          if(!alive())return;
          const info=node(row,'div');
          if(detail.quote?.model_name)node(info,'p',quote(detail.quote));
          for(const b of detail.batches)node(info,'p',[b.status,b.error_code].filter(Boolean).join(' · '));
        });
      }
      pages(result.jobs.length,offset,jobs);
    }
    button(controls,'drafts',browse);button(controls,'jobs',jobs);
    button(controls,'history',async()=>{
      const {history}=await read(endpoints.history+'?language='+encodeURIComponent(lang.value));
      if(!alive())return;
      reset();
      if(!history.length)return t('empty');
      for(const h of history)node(box,'p',[t(h.kind),t('right')+' '+h.correct_count+'/'+h.review_count,h.source_available?'':t('missing')].filter(Boolean).join(' · '));
    });
    if(access.protected){node(box,'p',t('readOnly'));docBox.hidden=opts.hidden=true;return;}
    button(controls,'ruleDraft',async()=>{
      if(!choices.size)return t('help');
      const r=await post(endpoints.drafts,request());
      if(alive())return openDraft(r.draft_id);
    });
    if(access.ai)button(controls,'aiQuote',async()=>{
      if(!choices.size)return t('help');
      const payload=request(),signature=JSON.stringify(payload);
      const r=await post(endpoints.quote,{...payload,mode:'ai'});
      if(!alive())return;
      reset();node(box,'p',quote(r.quote));
      const run=button(box,'confirmAi',async()=>{
        if(signature!==JSON.stringify(request()))return t('conflict');
        if(!window.confirm(quote(r.quote)+'\n'+t('confirmAi')+'?'))return;
        run.disabled=true;
        try{
          const result=await post(endpoints.generate,{language:lang.value,quote_id:r.quote_id,operation_id:r.operation_id,confirm:true});
          if(alive())return result.draft_id?openDraft(result.draft_id):jobs();
        }catch(e){if(alive())await jobs();throw e;}
      },true);
    });
    controls.addEventListener('click',event=>{if(['preview','queue'].includes(event.target.dataset.study))box.replaceChildren();});
    lang.addEventListener('change',()=>box.replaceChildren());
  }
  button(controls,"preview",()=>preview(0));
  button(controls,"queue",async()=>{
    const {cards}=await invoke("queue");
    if(!alive())return;
    body.replaceChildren();activeOffset=undefined;
    if(!cards.length)return t("done");
    for(const c of cards){
      const box=node(body,"article",undefined,"study-card");
      node(box,"strong",t(c.kind));node(box,"div",c.front);
      const input=node(box,"input");input.type="text";input.placeholder=t("answer");input.maxLength=300;
      input.setAttribute("aria-label",t("answer"));input.autocomplete="off";
      const event=crypto.randomUUID();
      const check=button(box,"check",async()=>{
        if(!input.value.trim())return t("answer");
        const {correct,back}=await invoke("review",{id:c.id,revision:c.revision,event,answer:input.value});
        input.disabled=true;check.remove();
        node(box,"b",(correct?t("right"):t("wrong"))+" · "+back);
        reference(box,c);
      });
      input.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)check.click();};
    }
  });
}


export function createKnowledgeController({
  loadClipEnvelope,
  onActivity,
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
    tier: "free",
    max_docs: 100,
    max_total_bytes: 500 * 1024 * 1024,
    max_file_bytes: DEFAULT_MAX_FILE_BYTES,
    max_pdf_pages: DEFAULT_MAX_PDF_PAGES,
    used_docs: 0,
    remaining_docs: 100,
    used_bytes: 0,
    remaining_bytes: 500 * 1024 * 1024,
    over_quota: false,
    total_chunks: 0,
  };
  let parseLimits = {
    doc_max_binary_bytes: DEFAULT_MAX_BINARY_DOC_BYTES,
    docx_max_total_bytes: DEFAULT_MAX_DOCX_TOTAL_BYTES,
    docx_max_entry_bytes: 24 * 1024 * 1024,
    docx_max_entries: 4096,
    docx_max_compression_ratio: 120,
  };
  let documents = [];
  let disposeClip=null;
  document.addEventListener("aeris-clip-erased",()=>{
    disposeClip?.();disposeClip=null;
    for(const doc of documents)delete doc.clip_note;
    if(ownerId && !$("knowledgePage")?.classList.contains("hidden"))void loadOverview({skipSessionReload:true});
  });
  function renderClip(enabled,readOnly){
    if(!enabled){disposeClip?.();disposeClip=null;return;}
    if(disposeClip){disposeClip.sync(documents,readOnly);return;}
    const id=ownerId;
    disposeClip=mountClip({
      loadClipEnvelope,
      owner:id,documents,api,apiGet,readOnly,
      reload:()=>loadOverview({preserveSelection:true,skipSessionReload:true}),
      openDoc:(id,chunk)=>openDocumentDetail(id,{chunkId:chunk}),
      exists:name=>documents.some(d=>d.file_name===name)||uploadQueue.some(i=>i.name===name&&["queued","uploading","parsing"].includes(i.status)),
      current:()=>!!getSession()&&id===ownerId&&String(getAccount()?.id)===id,
      enqueue:(file,title,clipIntent)=>{
        const check=validateClientFile(file);
        if(!check.ok)return check.message;
        const pending=uploadQueue.filter(i=>["queued","uploading","parsing"].includes(i.status));
        if(uploadInFlight||quota.over_quota||pending.length+Number(quota.used_docs??documents.length)>=Number(quota.max_docs??100)||
          pending.reduce((n,item)=>n+item.size,file.size)>Number(quota.remaining_bytes??Infinity))return true;
        addFilesToQueue([file]);
        uploadQueue.at(-1).clipIntent=clipIntent;
        if(!pending.length&&$("knowledgeTitleInput"))$("knowledgeTitleInput").value=title;
        return false;
      }
    });
  }
  let studyAccess = null;
  function renderStudy(preserveDraft=false){
    const owner=getSession();
    mountStudyCards({preserveDraft,access:studyAccess,docs:documents,api,apiGet,jump:openDocumentDetail,current:()=>owner===getSession()&&String(getAccount()?.id)===ownerId});
  }
  let selectedDocId = "";
  let selectedDetail = null;
  let targetChunkId = "";
  let currentOffset = 0;
  let pendingFile = null;
  let uploadQueue = [];
  let uploadInFlight = false;
  let searchQuery = "";
  let searchHits = [];
  let searchTotal = 0;
  let searchSequence = 0;
  let searchMode = "hybrid";
  let aiSummary = null;
  let qaScopeMode = "all";
  let qaSelectedDocIds = new Set();
  let qaSessionId = "";
  let qaMessages = [];
  let qaInFlight = false;
  let qaAbortController = null;
  let lastQaQuestion = "";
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
    renderClip(false);
    studyAccess=null;
    document.getElementById("knowledgeStudyCards")?.remove();
    ownerId = "";
    documents = [];
    selectedDocId = "";
    selectedDetail = null;
    targetChunkId = "";
    currentOffset = 0;
    searchQuery = "";
    searchHits = [];
    searchTotal = 0;
    searchMode = "hybrid";
    aiSummary = null;
    qaScopeMode = "all";
    qaSelectedDocIds = new Set();
    qaSessionId = "";
    qaMessages = [];
    qaAbortController?.abort?.();
    qaAbortController = null;
    qaInFlight = false;
    lastQaQuestion = "";
    pendingFile = null;
    for (const item of uploadQueue) {
      item.abortController?.abort?.();
    }
    uploadQueue = [];
    onActivity?.(uploadQueue);
    uploadInFlight = false;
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
    const maxDocs = Number(quota.max_docs ?? 100);
    const maxBytes = Number(quota.max_total_bytes ?? 500 * 1024 * 1024);
    const usedDocs = Number(quota.used_docs ?? documents.length);
    const usedBytes = Number(quota.used_bytes ?? 0);
    const remBytes = Number(quota.remaining_bytes ?? Math.max(0, maxBytes - usedBytes));
    const overQuota = Boolean(quota.over_quota || usedDocs > maxDocs || usedBytes > maxBytes);
    if (quotaEl) {
      quotaEl.textContent = ui(quota.shared ? "kbUI.sharedSummary" : "kbUI.quotaSummary", {
        storage: quota.shared ? sharedStorageText(quota.shared) : "",
        usedDocs,
        maxDocs,
        usedSize: formatBytes(usedBytes),
        maxSize: formatBytes(maxBytes),
        remSize: formatBytes(remBytes),
        chunks: quota.total_chunks ?? 0,
      });
    }
    if (limitsEl) {
      limitsEl.textContent = ui("kbUI.limitsHint", {
        maxFile: formatBytes(quota.max_file_bytes ?? DEFAULT_MAX_FILE_BYTES),
        docMax: formatBytes(parseLimits.doc_max_binary_bytes ?? DEFAULT_MAX_BINARY_DOC_BYTES),
        docxMax: formatBytes(parseLimits.docx_max_total_bytes ?? DEFAULT_MAX_DOCX_TOTAL_BYTES),
        maxPages: quota.max_pdf_pages ?? DEFAULT_MAX_PDF_PAGES,
      });
    }
    if (!uploadInFlight) {
      const uploadStatusEl = $("knowledgeUploadStatus");
      if (overQuota && uploadStatusEl && (!uploadStatusEl.textContent || uploadStatusEl.dataset.tone === "warning")) {
        setUploadFeedback(
          ui("kbUI.quotaOverWarning", {
            usedDocs,
            maxDocs,
            usedSize: formatBytes(usedBytes),
            maxSize: formatBytes(maxBytes),
          }),
          "warning",
        );
      } else if (!overQuota && uploadStatusEl?.dataset?.tone === "warning") {
        setUploadFeedback("", "info");
      }
    }
    const aiEl = $("knowledgeAiQuotaSummary");
    if (aiEl) {
      if (aiSummary && (aiSummary.semantic_enabled || aiSummary.rag_enabled)) {
        aiEl.textContent = aiSummary.unified ? ui("kbUI.aiShared") : ui("kbUI.aiQuotaReady", {
          embedModel: aiSummary.embed_model || "@cf/baai/bge-m3",
          embedUsed: aiSummary.daily_embed_chunks_used ?? 0,
          embedLimit: aiSummary.daily_embed_chunks_limit ?? 400,
          ragUsed: aiSummary.daily_rag_calls_used ?? 0,
          ragLimit: aiSummary.daily_rag_calls_limit ?? 30,
        });
      } else {
        aiEl.textContent = ui("kbUI.aiQuotaDisabled");
      }
    }
  }

  function queueFormatLabel(name) {
    const m = /\.([a-z0-9]{1,16})$/i.exec(String(name || ""));
    return m ? m[1].toUpperCase() : "FILE";
  }

  function queueItemStatusLabel(item) {
    if (item.status === "uploading") return ui("kbUI.queueUploading", { percent: item.progressPercent || 0 });
    if (item.status === "parsing") return ui("kbUI.queueParsing", { percent: item.progressPercent || 0 });
    if (item.status === "indexed") return ui("kbUI.queueIndexed", { chunks: item.chunkCount || 0 });
    if (item.status === "failed") return ui("kbUI.queueFailed");
    if (item.status === "cancelled") return ui("kbUI.queueCancelled");
    return ui("kbUI.queueWaiting");
  }

  function queueItemTone(status) {
    if (status === "indexed") return "success";
    if (status === "failed") return "error";
    if (status === "uploading" || status === "parsing") return "warning";
    return "info";
  }

  function renderBatchQueue() {
    if (ownerId && ownerId === String(getAccount?.()?.id)) onActivity?.(uploadQueue);
    const panel = $("knowledgeBatchQueuePanel");
    const summaryEl = $("knowledgeBatchSummary");
    const progressEl = $("knowledgeBatchProgress");
    const listEl = $("knowledgeBatchQueueList");
    const retryFailedBtn = $("knowledgeBatchRetryFailedBtn");
    if (!panel || !summaryEl || !progressEl || !listEl) return;
    if (!uploadQueue.length) {
      panel.classList.add("hidden");
      panel.hidden = true;
      listEl.innerHTML = "";
      summaryEl.textContent = "";
      progressEl.value = 0;
      if (retryFailedBtn) retryFailedBtn.classList.add("hidden");
      return;
    }
    panel.classList.remove("hidden");
    panel.hidden = false;
    const total = uploadQueue.length;
    const done = uploadQueue.filter((i) => i.status === "indexed").length;
    const failed = uploadQueue.filter((i) => i.status === "failed").length;
    const pending = uploadQueue.filter((i) => ["queued", "uploading", "parsing"].includes(i.status)).length;
    const sumPercent = uploadQueue.reduce((acc, item) => {
      if (item.status === "indexed" || item.status === "failed" || item.status === "cancelled") return acc + 100;
      if (item.status === "uploading") return acc + Math.round((item.progressPercent || 0) * 0.5);
      if (item.status === "parsing") return acc + 50 + Math.round((item.progressPercent || 0) * 0.5);
      return acc;
    }, 0);
    const overallPercent = Math.min(100, Math.round(sumPercent / Math.max(1, total)));
    summaryEl.textContent = ui("kbUI.batchSummary", { total, done, failed, pending, percent: overallPercent });
    progressEl.value = overallPercent;
    if (retryFailedBtn) retryFailedBtn.classList.toggle("hidden", failed === 0 || uploadInFlight);

    listEl.innerHTML = uploadQueue.map((item) => {
      const canCancel = ["queued", "uploading", "parsing"].includes(item.status);
      const canRetry = (item.status === "failed" || item.status === "cancelled") && Boolean(item.file);
      const canRemove = !["uploading", "parsing"].includes(item.status);
      return `
        <div class="kb-batch-item" data-kb-queue-id="${escapeHtml(item.queueId)}" data-kb-queue-status="${escapeHtml(item.status)}">
          <div class="kb-batch-item-main">
            <div class="kb-batch-item-title">
              <span class="kb-location-chip">${escapeHtml(queueFormatLabel(item.name))}</span>
              <span class="kb-batch-item-name">${escapeHtml(item.name)}</span>
              <span class="meta-line tabular-nums">${escapeHtml(formatBytes(item.size))}</span>
              <span class="status-badge kb-status-badge" data-tone="${queueItemTone(item.status)}">${escapeHtml(queueItemStatusLabel(item))}</span>
            </div>
            ${item.errorMessage ? `<p class="kb-batch-item-error">${escapeHtml(item.errorMessage)}</p>` : ""}
          </div>
          <div class="kb-batch-item-controls">
            ${canRetry ? `<button class="button-secondary" type="button" data-kb-queue-retry="${escapeHtml(item.queueId)}">${escapeHtml(ui("kbUI.queueRetry"))}</button>` : ""}
            ${canCancel ? `<button class="button-ghost" type="button" data-kb-queue-cancel="${escapeHtml(item.queueId)}">${escapeHtml(ui("kbUI.queueCancel"))}</button>` : ""}
            ${canRemove ? `<button class="button-ghost" type="button" data-kb-queue-remove="${escapeHtml(item.queueId)}">${escapeHtml(ui("kbUI.queueRemove"))}</button>` : ""}
          </div>
        </div>
      `;
    }).join("");
  }

  function renderPendingFileState() {
    const infoEl = $("knowledgeSelectedFileName");
    const uploadBtn = $("knowledgeUploadBtn");
    const waitingCount = uploadQueue.filter((i) => i.status === "queued").length;
    if (infoEl) {
      if (uploadQueue.length > 1) {
        infoEl.textContent = ui("kbUI.selectedMulti", { count: uploadQueue.length, waiting: waitingCount });
      } else if (uploadQueue.length === 1) {
        infoEl.textContent = ui("kbUI.selectedFile", { name: uploadQueue[0].name, size: formatBytes(uploadQueue[0].size) });
      } else if (pendingFile) {
        infoEl.textContent = ui("kbUI.selectedFile", { name: pendingFile.name, size: formatBytes(pendingFile.size) });
      } else {
        infoEl.textContent = ui("kbUI.noFile");
      }
    }
    if (uploadBtn) {
      const overQuota = Boolean(quota.over_quota || Number(quota.used_docs || 0) > Number(quota.max_docs || 100) || Number(quota.used_bytes || 0) > Number(quota.max_total_bytes || 500 * 1024 * 1024));
      uploadBtn.disabled = uploadInFlight || (waitingCount === 0 && !pendingFile) || featureDisabled || overQuota;
    }
    renderBatchQueue();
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
              <span class="kb-location-chip">${escapeHtml(
                hit.retrieval_source === "hybrid"
                  ? ui("kbUI.sourceHybrid", { score: hit.semantic_score != null ? Number(hit.semantic_score).toFixed(2) : "RRF" })
                  : (hit.retrieval_source === "semantic"
                      ? ui("kbUI.sourceSemantic", { score: hit.semantic_score != null ? Number(hit.semantic_score).toFixed(2) : "vec" })
                      : ui("kbUI.sourceKeyword")),
              )}</span>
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
      const vecText = doc.vector_status === "indexed"
        ? ui("kbUI.vectorReady", { count: doc.vector_count || doc.chunk_count || 0 })
        : (doc.vector_status === "failed"
            ? ui("kbUI.vectorFailed", { reason: doc.vector_error_message || doc.vector_error_code || "error" })
            : (doc.vector_status === "disabled" ? ui("kbUI.vectorDisabled") : ui("kbUI.vectorPending")));
      metaGrid.innerHTML = [
        [ui("kbUI.metaFileName"), doc.file_name],
        [ui("kbUI.metaType"), String(doc.doc_type || "").toUpperCase()],
        [ui("kbUI.metaSize"), formatBytes(doc.size_bytes)],
        [ui("kbUI.metaPages"), String(doc.page_count || 0)],
        [ui("kbUI.metaChunks"), String(doc.chunk_count || 0)],
        [ui("kbUI.metaVector"), vecText],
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

  function setQaFeedback(text, tone = "info") {
    const el = $("knowledgeQaStatus");
    if (!el) return;
    el.textContent = text || "";
    el.dataset.tone = tone;
    el.classList.toggle("hidden", !text);
  }

  function renderQaScopeDocs() {
    const box = $("knowledgeQaSelectedDocs");
    const select = $("knowledgeQaScopeSelect");
    if (select && select.value !== qaScopeMode) select.value = qaScopeMode;
    if (!box) return;
    if (qaScopeMode !== "selected") {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    const indexedDocs = documents.filter((d) => d.status === "indexed");
    box.classList.remove("hidden");
    box.innerHTML = indexedDocs.length
      ? indexedDocs.map((doc) => {
        const checked = qaSelectedDocIds.has(doc.id);
        return `
          <label class="kb-qa-doc-check">
            <input type="checkbox" data-kb-qa-doc-check="${escapeHtml(doc.id)}" ${checked ? "checked" : ""} />
            <span>${escapeHtml(doc.title || doc.file_name)}</span>
          </label>
        `;
      }).join("")
      : `<span class="meta-line">${escapeHtml(ui("kbUI.qaNeedSelectedDocs"))}</span>`;
  }

  function renderQaPanel() {
    renderQaScopeDocs();
    const msgList = $("knowledgeQaMessages");
    const submitBtn = $("knowledgeQaSubmitBtn");
    const cancelBtn = $("knowledgeQaCancelBtn");
    const retryBtn = $("knowledgeQaRetryBtn");
    if (submitBtn) submitBtn.disabled = qaInFlight || featureDisabled;
    if (cancelBtn) cancelBtn.classList.toggle("hidden", !qaInFlight);
    if (retryBtn) retryBtn.classList.toggle("hidden", qaInFlight || !lastQaQuestion);
    if (!msgList) return;
    if (!qaMessages.length) {
      msgList.innerHTML = `<p class="meta-line kb-qa-empty">${escapeHtml(ui("kbUI.qaEmpty"))}</p>`;
      return;
    }
    msgList.innerHTML = qaMessages.map((msg, idx) => {
      const insuff = Boolean(msg.insufficient_evidence || msg.status === "insufficient_evidence" || msg.status === "refused_injection");
      const statusBadge = msg.status === "refused_injection"
        ? ui("kbUI.qaStatusRefused")
        : (insuff
            ? ui("kbUI.qaStatusInsuff")
            : ui("kbUI.qaStatusDone", { ms: Number(msg.search_latency_ms || 0) + Number(msg.generation_latency_ms || 0) }));
      const cites = Array.isArray(msg.citations) ? msg.citations : [];
      const citeHtml = cites.length
        ? `
          <div class="kb-qa-citations">
            <span class="meta-line">${escapeHtml(ui("kbUI.qaCitationsTitle"))}</span>
            ${cites.map((c) => `
              <button class="kb-cite-item" type="button" data-kb-cite-doc="${escapeHtml(c.doc_id)}" data-kb-cite-chunk="${escapeHtml(c.chunk_id)}">
                <span class="kb-cite-head">
                  <span>[${escapeHtml(c.source_ref || "ref")}]</span>
                  <span>${escapeHtml(c.doc_title || c.file_name)}</span>
                  <span class="kb-location-chip">${escapeHtml(ui("kbUI.pageBadge", { page: c.page_number }))}</span>
                  <span class="kb-location-chip">${escapeHtml(ui("kbUI.paraBadge", { para: c.paragraph_index }))}</span>
                </span>
                ${c.quote ? `<span class="kb-cite-quote">“${escapeHtml(c.quote)}”</span>` : ""}
              </button>
            `).join("")}
          </div>
        `
        : `<p class="meta-line">${escapeHtml(ui("kbUI.qaNoCitations"))}</p>`;
      return `
        <article class="kb-qa-turn" data-qa-msg-index="${idx}" data-qa-status="${escapeHtml(msg.status || "completed")}">
          <div class="kb-qa-question">Q: ${escapeHtml(msg.question_text || "")}</div>
          <p class="kb-qa-answer${insuff ? " is-insufficient" : ""}">${escapeHtml(msg.answer_text || "")}</p>
          <div class="kb-qa-meta-row">
            <span class="meta-line">${escapeHtml(statusBadge)}${msg.model_used ? ` · ${escapeHtml(msg.model_used)}` : ""}</span>
            <button class="button-ghost kb-qa-copy-btn" type="button" data-kb-copy-index="${idx}">${escapeHtml(ui("kbUI.qaCopyBtn"))}</button>
          </div>
          ${citeHtml}
        </article>
      `;
    }).join("");
  }

  async function submitQaQuestion(explicitQuestion = null) {
    if (qaInFlight) return;
    const input = $("knowledgeQaInput");
    const question = (explicitQuestion !== null ? String(explicitQuestion) : String(input?.value || "")).trim();
    if (!question) {
      setQaFeedback(ui("kbUI.qaNeedQuestion"), "warning");
      return;
    }
    const body = {
      question,
      scope_mode: qaScopeMode,
      locale: document.documentElement?.lang || "zh-CN",
      ...(qaSessionId ? { session_id: qaSessionId } : {}),
    };
    if (qaScopeMode === "single") {
      if (!selectedDocId) {
        setQaFeedback(ui("kbUI.qaNeedSingleDoc"), "warning");
        return;
      }
      body.doc_id = selectedDocId;
    } else if (qaScopeMode === "selected") {
      const activeIds = documents.filter((d) => d.status === "indexed" && qaSelectedDocIds.has(d.id)).map((d) => d.id);
      if (!activeIds.length) {
        setQaFeedback(ui("kbUI.qaNeedSelectedDocs"), "warning");
        return;
      }
      body.doc_ids = activeIds;
    }

    lastQaQuestion = question;
    qaInFlight = true;
    qaAbortController = new AbortController();
    const submitBtn = $("knowledgeQaSubmitBtn");
    setControlFeedbackState(submitBtn, "busy");
    setQaFeedback(ui("kbUI.qaLoading"), "info");
    renderQaPanel();
    try {
      const res = await api("/api/knowledge/qa/ask", body, { signal: qaAbortController.signal });
      if (res?.session_id) qaSessionId = res.session_id;
      if (res?.message) qaMessages = [...qaMessages, res.message];
      if (input && explicitQuestion === null) input.value = "";
      qaInFlight = false;
      qaAbortController = null;
      setQaFeedback("", "info");
      setControlFeedbackState(submitBtn, "success");
      renderQaPanel();
      await loadOverview({ preserveSelection: true, skipSessionReload: true }).catch(() => {});
    } catch (error) {
      if (error?.name === "AbortError") {
        setQaFeedback(ui("kbUI.qaCancelled"), "warning");
      } else {
        setQaFeedback(error?.message || "Q&A failed", "error");
      }
      setControlFeedbackState(submitBtn, "error");
    } finally {
      qaInFlight = false;
      qaAbortController = null;
      renderQaPanel();
    }
  }

  async function handleClearQaSession() {
    if (qaInFlight) return;
    if (qaSessionId) {
      await api(`/api/knowledge/qa/sessions/${encodeURIComponent(qaSessionId)}/delete`, {}).catch(() => {});
    }
    qaSessionId = "";
    qaMessages = [];
    lastQaQuestion = "";
    setQaFeedback(ui("kbUI.qaCleared"), "success");
    renderQaPanel();
  }

  async function loadOverview({ preserveSelection = true, skipSessionReload = false } = {}) {
    const account = getAccount?.();
    if (!account) return;
    ownerId = String(account.id);
    setStatusPill(ui("kbUI.statusLoading"), "info");
    try {
      const atStart=getSession();
      const data = await apiGet("/api/knowledge/overview");
      if (atStart!==getSession()||ownerId!==String(account.id))return;
      featureDisabled = false;
      quota = data?.quota || quota;
      if (data?.parse_limits) parseLimits = { ...parseLimits, ...data.parse_limits };
      aiSummary = data?.ai || null;
      documents = Array.isArray(data?.documents) ? data.documents : [];
      if(data?.clip!==true)forgetOfflineClips();
      renderClip(data?.clip===true,data?.clip_read_only===true);
      studyAccess=data?.cards||null;
      renderStudy(true);
      const activeIds = new Set(documents.map((d) => d.id));
      qaSelectedDocIds = new Set([...qaSelectedDocIds].filter((id) => activeIds.has(id)));
      if (!preserveSelection || !documents.some((d) => d.id === selectedDocId)) {
        selectedDocId = "";
        selectedDetail = null;
        setMobileDetailOpen(false);
      }
      if (!skipSessionReload && !qaSessionId && aiSummary?.rag_enabled) {
        const sessList = await apiGet("/api/knowledge/qa/sessions?limit=1").catch(() => null);
        const latest = sessList?.sessions?.[0];
        if (latest?.id) {
          const detail = await apiGet(`/api/knowledge/qa/sessions/${encodeURIComponent(latest.id)}`).catch(() => null);
          if (detail?.session?.id) {
            qaSessionId = detail.session.id;
            qaMessages = Array.isArray(detail.messages) ? detail.messages : [];
          }
        }
      }
      renderQuotaAndLimits();
      renderPendingFileState();
      renderDocumentList();
      renderQaPanel();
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
        renderQaPanel();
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

    const owner = getSession();
    let detail;
    try {
      detail = await apiGet(`/api/knowledge/documents/${encodeURIComponent(docId)}?${qs.toString()}`);
    } catch (error) {
      if (owner !== getSession() || selectedDocId !== docId) return;
      if (error?.status !== 404 || error.code !== "knowledge_document_not_found") throw error;
      // Only an authoritative missing-source response invalidates private drafts.
      forgetDocument(documents.find(doc => doc.id === docId) || { id: docId });
      setStatusPill(error.message, "error");
      return;
    }
    if (owner !== getSession() || selectedDocId !== docId) return;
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
    const maxDocBinary = Number(parseLimits.doc_max_binary_bytes || DEFAULT_MAX_BINARY_DOC_BYTES);
    if (/\.doc$/i.test(String(file.name || "")) && Number(file.size) > maxDocBinary) {
      return {
        ok: false,
        message: ui("kbUI.docTooLargeForBinary", {
          docMax: formatBytes(maxDocBinary),
          maxFile: formatBytes(maxFile),
        }),
      };
    }
    if (Number(file.size) > maxFile) {
      return { ok: false, message: ui("kbUI.fileTooLarge", { maxFile: formatBytes(maxFile) }) };
    }
    return { ok: true };
  }

  function addFilesToQueue(fileList) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    let firstValid = null;
    for (const file of files) {
      const duplicateActive = uploadQueue.some(
        (item) => item.name === file.name && item.size === file.size && item.lastModified === (file.lastModified || 0) && ["queued", "uploading", "parsing"].includes(item.status),
      );
      if (duplicateActive) continue;
      const check = validateClientFile(file);
      const queueId = `kbq_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
      uploadQueue.push({
        queueId,
        file,
        name: String(file.name || "untitled"),
        size: Number(file.size || 0),
        lastModified: Number(file.lastModified || 0),
        status: check.ok ? "queued" : "failed",
        progressPercent: 0,
        chunkCount: 0,
        errorMessage: check.ok ? "" : check.message,
        docId: "",
        sessionId: "",
        committedDoc: false,
        abortController: null,
        idempotencyKey: `kb_${crypto.randomUUID()}`,
      });
      if (check.ok && !firstValid) firstValid = file;
    }
    if (files.length === 1 && firstValid) {
      pendingFile = firstValid;
      const titleInput = $("knowledgeTitleInput");
      if (titleInput && !titleInput.value.trim()) {
        titleInput.value = String(firstValid.name || "").replace(/\.[a-z0-9]{1,16}$/i, "");
      }
    } else {
      pendingFile = null;
      if ($("knowledgeTitleInput")) $("knowledgeTitleInput").value = "";
    }
    if ($("knowledgeFileInput")) $("knowledgeFileInput").value = "";
    setUploadFeedback("", "info");
    renderPendingFileState();
  }

  async function advanceBatchedIndexing(initialRes, onProgress, abortSignal = null) {
    let current = initialRes;
    while (current?.document?.id && current?.document?.status === "parsing" && current?.has_more) {
      if (abortSignal?.aborted) {
        const err = new Error("cancelled");
        err.name = "AbortError";
        throw err;
      }
      if (typeof onProgress === "function") onProgress(current);
      current = await api(`/api/knowledge/documents/${encodeURIComponent(current.document.id)}/index-step`, {}, { signal: abortSignal });
    }
    return current;
  }

  async function processSingleQueueItem(item, customTitle = "") {
    if (!item || item.status !== "queued") return;
    const validation = validateClientFile(item.file);
    if (!validation.ok) {
      item.status = "failed";
      item.errorMessage = validation.message;
      renderBatchQueue();
      return;
    }
    item.abortController = new AbortController();
    item.errorMessage = "";
    item.progressPercent = 0;
    const signal = item.abortController.signal;

    // If document was already uploaded in an earlier attempt and only parsing/indexing failed, retry indexing directly!
    if (item.committedDoc && item.docId) {
      item.status = "parsing";
      renderBatchQueue();
      try {
        let res = await api(`/api/knowledge/documents/${encodeURIComponent(item.docId)}/retry`, {}, { signal });
        res = await advanceBatchedIndexing(res, (stepRes) => {
          const prog = stepRes?.progress || stepRes?.document?.parse_progress || {};
          item.progressPercent = Number(prog.percent ?? 0);
          item.chunkCount = Number(prog.chunks_indexed ?? stepRes?.document?.chunk_count ?? 0);
          renderBatchQueue();
        }, signal);
        const doc = res?.document;
        if (doc?.status === "indexed") {
          item.status = "indexed";
          item.progressPercent = 100;
          item.chunkCount = Number(doc.chunk_count || 0);
          selectedDocId = doc.id;
        } else {
          item.status = "failed";
          item.errorMessage = res?.parse_error?.message || doc?.error_message || doc?.error_code || ui("kbUI.queueFailed");
        }
      } catch (error) {
        item.status = error?.name === "AbortError" ? "cancelled" : "failed";
        item.errorMessage = error?.name === "AbortError" ? "" : (error?.message || ui("kbUI.queueFailed"));
      } finally {
        item.abortController = null;
        renderBatchQueue();
      }
      return;
    }

    item.status = "uploading";
    item.sessionId = "";
    item.committedDoc = false;
    renderBatchQueue();
    try {
      const initRes = await api("/api/knowledge/uploads/init", {
        file_name: item.name,
        mime_type: item.file.type || "application/octet-stream",
        size_bytes: item.size,
        idempotency_key: item.idempotencyKey,
      }, { signal });
      const upload = initRes?.upload;
      if (!upload?.file_id || !upload?.part_url) {
        throw new Error(ui("kbUI.stepInit"));
      }
      item.sessionId = String(upload.session_id || upload.file_id);
      if(item.clipIntent){
        const result=await api('/api/knowledge/clips',{...item.clipIntent,upload_session_id:item.sessionId,
          idempotency_key:item.idempotencyKey},{signal});
        if(result.clip.status==='active'){
          await api('/api/knowledge/uploads/:id/abort'.replace(':id',encodeURIComponent(item.sessionId)),{});
          item.sessionId='';item.status='indexed';item.docId=result.clip.doc_id;item.progressPercent=100;
          selectedDocId=item.docId;return;
        }
        if(result.clip.status!=='pending_upload')throw Error(ui('kbUI.queueFailed'));
        item.clipId=result.clip.id;
      }
      const partSize = Math.max(1, Number(upload.part_size || item.size));
      const partCount = Math.max(1, Number(upload.part_count || 1));
      const session = getSession?.();

      for (let partNumber = 1; partNumber <= partCount; partNumber += 1) {
        if (signal.aborted) {
          const err = new Error("cancelled");
          err.name = "AbortError";
          throw err;
        }
        const start = (partNumber - 1) * partSize;
        const end = Math.min(item.size, start + partSize);
        const sliceBytes = new Uint8Array(await item.file.slice(start, end).arrayBuffer());
        const shaHex = await sha256HexBytes(sliceBytes);
        const partUrl = upload.part_url.replace("{part_number}", String(partNumber));
        const putResp = await fetch(partUrl, {
          method: "PUT",
          credentials: "same-origin",
          signal,
          headers: {
            "Content-Type": "application/octet-stream",
            ...(shaHex ? { "X-Part-Sha256": shaHex } : {}),
            ...(session ? accountSessionHeaders(session) : {}),
          },
          body: sliceBytes,
        });
        if (!putResp.ok) {
          const errJson = await putResp.json().catch(() => null);
          throw new Error(errJson?.error?.message || errJson?.message || `HTTP ${putResp.status}`);
        }
        item.progressPercent = Math.round((partNumber / partCount) * 100);
        renderBatchQueue();
      }

      item.status = "parsing";
      item.progressPercent = 0;
      renderBatchQueue();

      item.finalizingClip=!!item.clipId;
      let createRes = await api("/api/knowledge/documents", {
        session_id: item.sessionId,
        file_id: upload.file_id,
        ...(customTitle ? { title: customTitle } : {}),
        auto_index: true,
      }, { signal });
      item.committedDoc = true;
      if (createRes?.document?.id) item.docId = createRes.document.id;

      if(item.clipId&&item.docId){
        await api('/api/knowledge/clips/:id/attach'.replace(':id',encodeURIComponent(item.clipId)),{doc_id:item.docId},{signal});
      }
      createRes = await advanceBatchedIndexing(createRes, (stepRes) => {
        const prog = stepRes?.progress || stepRes?.document?.parse_progress || {};
        item.progressPercent = Number(prog.percent ?? 0);
        item.chunkCount = Number(prog.chunks_indexed ?? stepRes?.document?.chunk_count ?? 0);
        renderBatchQueue();
      }, signal);

      const doc = createRes?.document;
      if (doc?.id) {
        item.docId = doc.id;
        selectedDocId = doc.id;
        targetChunkId = "";
        currentOffset = 0;
      }
      if (doc?.status === "indexed") {
        item.status = "indexed";
        item.progressPercent = 100;
        item.chunkCount = Number(doc.chunk_count || 0);
      } else if (doc?.status === "failed") {
        item.status = "failed";
        item.errorMessage = createRes?.parse_error?.message || doc.error_message || doc.error_code || ui("kbUI.queueFailed");
      } else {
        item.status = "failed";
        item.errorMessage = createRes?.parse_error?.message || ui("kbUI.queueFailed");
      }
    } catch (error) {
      if (item.sessionId && !item.committedDoc) {
        if(item.clipId && !item.finalizingClip){
          await api('/api/knowledge/clips/:id/abort'.replace(':id',encodeURIComponent(item.clipId)),{}).catch(()=>{item.errorMessage=ui("kbUI.queueFailed");});
          item.clipId='';
        }
        await api(`/api/knowledge/uploads/${encodeURIComponent(item.sessionId)}/abort`, {}).catch(() => {});
        item.sessionId = "";
        item.idempotencyKey = `kb_${crypto.randomUUID()}`;
      }
      if (error?.name === "AbortError" || item.status === "cancelled") {
        item.status = "cancelled";
        item.errorMessage = "";
      } else {
        item.status = "failed";
        item.errorMessage = error?.message || ui("kbUI.queueFailed");
      }
    } finally {
      item.abortController = null;
      renderBatchQueue();
    }
  }

  async function handleUploadAndIndex() {
    if (uploadInFlight) return;
    if (!uploadQueue.some((i) => i.status === "queued")) {
      if (pendingFile) {
        addFilesToQueue([pendingFile]);
      } else {
        setUploadFeedback(ui("kbUI.pickRequired"), "error");
        return;
      }
    }
    const queuedItems = uploadQueue.filter((i) => i.status === "queued");
    if (!queuedItems.length) {
      setUploadFeedback(ui("kbUI.pickRequired"), "error");
      return;
    }

    const uploadBtn = $("knowledgeUploadBtn");
    const useCustomTitle = uploadQueue.length === 1 ? ($("knowledgeTitleInput")?.value?.trim() || "") : "";
    uploadInFlight = true;
    renderPendingFileState();
    setControlFeedbackState(uploadBtn, "busy");
    setUploadFeedback(
      queuedItems.length === 1 ? ui("kbUI.stepInit") : ui("kbUI.selectedMulti", { count: uploadQueue.length, waiting: queuedItems.length }),
      "info",
    );

    try {
      for (;;) {
        const queuedNow = uploadQueue.filter((i) => i.status === "queued");
        if (!queuedNow.length) break;
        const nextQueued = () => uploadQueue.find((i) => i.status === "queued");
        const workerCount = Math.min(MAX_BATCH_CONCURRENCY, queuedNow.length);
        const workers = Array.from({ length: workerCount }, async () => {
          for (;;) {
            const item = nextQueued();
            if (!item) break;
            await processSingleQueueItem(item, uploadQueue.length === 1 ? useCustomTitle : "");
          }
        });
        await Promise.all(workers);
      }

      pendingFile = null;
      if ($("knowledgeTitleInput")) $("knowledgeTitleInput").value = "";

      const doneCount = uploadQueue.filter((i) => i.status === "indexed").length;
      const failCount = uploadQueue.filter((i) => i.status === "failed").length;
      if (uploadQueue.length === 1 && doneCount === 1) {
        setControlFeedbackState(uploadBtn, "success");
      } else if (uploadQueue.length === 1 && failCount === 1) {
        setUploadFeedback(
          ui("kbUI.uploadParseFailed", { reason: uploadQueue[0].errorMessage || "error" }),
          "error",
        );
        setControlFeedbackState(uploadBtn, "error");
      } else {
        setUploadFeedback(
          ui("kbUI.batchDone", { done: doneCount, failed: failCount }),
          failCount > 0 && doneCount === 0 ? "error" : (failCount > 0 ? "warning" : "success"),
        );
        setControlFeedbackState(uploadBtn, failCount > 0 && doneCount === 0 ? "error" : "success");
      }

      uploadInFlight = false;
      renderPendingFileState();
      await loadOverview({ preserveSelection: true });
      if (uploadQueue.length === 1 && doneCount === 1 && selectedDetail?.document) {
        setUploadFeedback(
          ui("kbUI.uploadIndexed", {
            title: selectedDetail.document.title,
            pages: selectedDetail.document.page_count,
            chunks: selectedDetail.document.chunk_count,
          }),
          "success",
        );
      }
      if (searchQuery) await runSearch(searchQuery);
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
      const qs = new URLSearchParams({ q, limit: "25", mode: searchMode || "hybrid" });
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
      let res = await api(endpoint, {});
      res = await advanceBatchedIndexing(res, (stepRes) => {
        const prog = stepRes?.progress || stepRes?.document?.parse_progress || {};
        setStatusPill(
          ui("kbUI.stepIndexingProgress", {
            percent: prog.percent ?? 0,
            chunks: prog.chunks_indexed ?? stepRes?.document?.chunk_count ?? 0,
          }),
          "info",
        );
      });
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

  function forgetDocument(doc) {
    documents = documents.filter(item => item.id !== doc.id);
    if (doc.file_name?.startsWith("aeris-clip-")) forgetOfflineClips();
    if (doc.file_name) disposeClip?.forget(doc.file_name);
    searchHits = searchHits.filter((h) => h.doc_id !== doc.id);
    qaSelectedDocIds.delete(doc.id);
    qaMessages = qaMessages.map((m) => ({
      ...m,
      citations: (m.citations || []).filter((c) => c.doc_id !== doc.id),
    }));
    selectedDocId = "";
    selectedDetail = null;
    targetChunkId = "";
    setMobileDetailOpen(false);
    $("knowledgeReaderList")?.replaceChildren();
    $("knowledgeDetailTitle")?.replaceChildren();
    renderDetailPane();
    renderDocumentList();
    renderSearchResults();
    renderQaPanel();
    renderStudy();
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
      forgetDocument(doc);
      await loadOverview({ preserveSelection: false, skipSessionReload: true });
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
    document.addEventListener("aeris-language-change",renderStudy);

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
        renderQaPanel();
        setStatusPill(featureDisabled ? ui("kbUI.statusDisabled") : ui("kbUI.statusReady"), featureDisabled ? "warning" : "success");
      });
      langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    }

    $("knowledgeBackBtn")?.addEventListener("click", () => navigate?.("/select"));
    $("knowledgeRefreshBtn")?.addEventListener("click", () => { void loadOverview({ preserveSelection: true }); });
    $("knowledgeChooseFileBtn")?.addEventListener("click", () => $("knowledgeFileInput")?.click());
    $("knowledgeFileInput")?.addEventListener("change", (event) => {
      if (event.target?.files?.length) addFilesToQueue(event.target.files);
    });
    $("knowledgeUploadBtn")?.addEventListener("click", () => { void handleUploadAndIndex(); });
    $("knowledgeBatchRetryFailedBtn")?.addEventListener("click", () => {
      for (const item of uploadQueue) {
        if ((item.status === "failed" || item.status === "cancelled") && item.file) {
          item.status = "queued";
          item.errorMessage = "";
          if (!item.committedDoc) item.idempotencyKey = `kb_${crypto.randomUUID()}`;
        }
      }
      renderPendingFileState();
      void handleUploadAndIndex();
    });
    $("knowledgeBatchClearBtn")?.addEventListener("click", () => {
      uploadQueue = uploadQueue.filter((i) => ["uploading", "parsing"].includes(i.status));
      pendingFile = null;
      setUploadFeedback("", "info");
      renderPendingFileState();
    });
    $("knowledgeBatchQueueList")?.addEventListener("click", (event) => {
      const removeBtn = event.target?.closest?.("[data-kb-queue-remove]");
      if (removeBtn?.dataset?.kbQueueRemove) {
        uploadQueue = uploadQueue.filter((i) => i.queueId !== removeBtn.dataset.kbQueueRemove || ["uploading", "parsing"].includes(i.status));
        renderPendingFileState();
        return;
      }
      const cancelBtn = event.target?.closest?.("[data-kb-queue-cancel]");
      if (cancelBtn?.dataset?.kbQueueCancel) {
        const target = uploadQueue.find((i) => i.queueId === cancelBtn.dataset.kbQueueCancel);
        if (target) {
          target.status = "cancelled";
          target.errorMessage = "";
          target.abortController?.abort?.();
          renderPendingFileState();
        }
        return;
      }
      const retryBtn = event.target?.closest?.("[data-kb-queue-retry]");
      if (retryBtn?.dataset?.kbQueueRetry) {
        const target = uploadQueue.find((i) => i.queueId === retryBtn.dataset.kbQueueRetry);
        if (target && target.file) {
          target.status = "queued";
          target.errorMessage = "";
          if (!target.committedDoc) target.idempotencyKey = `kb_${crypto.randomUUID()}`;
          renderPendingFileState();
          void handleUploadAndIndex();
        }
      }
    });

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
        if (event.dataTransfer?.files?.length) addFilesToQueue(event.dataTransfer.files);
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
    $("knowledgeSearchModeSelect")?.addEventListener("change", (event) => {
      const next = String(event.target?.value || "hybrid");
      searchMode = ["hybrid", "semantic", "keyword"].includes(next) ? next : "hybrid";
      if (searchQuery) void runSearch(searchQuery);
    });
    $("knowledgeQaScopeSelect")?.addEventListener("change", (event) => {
      const next = String(event.target?.value || "all");
      qaScopeMode = ["all", "single", "selected"].includes(next) ? next : "all";
      renderQaScopeDocs();
    });
    $("knowledgeQaSelectedDocs")?.addEventListener("change", (event) => {
      const cb = event.target?.closest?.("[data-kb-qa-doc-check]");
      const docId = cb?.dataset?.kbQaDocCheck;
      if (!docId) return;
      if (cb.checked) qaSelectedDocIds.add(docId);
      else qaSelectedDocIds.delete(docId);
    });
    $("knowledgeQaForm")?.addEventListener("submit", (event) => {
      event.preventDefault();
      void submitQaQuestion();
    });
    $("knowledgeQaCancelBtn")?.addEventListener("click", () => {
      qaAbortController?.abort?.();
    });
    $("knowledgeQaRetryBtn")?.addEventListener("click", () => {
      if (lastQaQuestion) void submitQaQuestion(lastQaQuestion);
    });
    $("knowledgeQaClearBtn")?.addEventListener("click", () => {
      void handleClearQaSession();
    });
    $("knowledgeQaMessages")?.addEventListener("click", async (event) => {
      const citeBtn = event.target?.closest?.("[data-kb-cite-doc]");
      if (citeBtn?.dataset?.kbCiteDoc && citeBtn?.dataset?.kbCiteChunk) {
        await openDocumentDetail(citeBtn.dataset.kbCiteDoc, { chunkId: citeBtn.dataset.kbCiteChunk, openMobile: true });
        return;
      }
      const copyBtn = event.target?.closest?.("[data-kb-copy-index]");
      if (copyBtn) {
        const msg = qaMessages[Number(copyBtn.dataset.kbCopyIndex)];
        if (msg?.answer_text && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(msg.answer_text).catch(() => {});
          showToast(ui("kbUI.qaCopied"), { tone: "success" });
        }
      }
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
      renderQaPanel();
      renderStudy(true);
    },
    clearAccountCache,
  };
}
