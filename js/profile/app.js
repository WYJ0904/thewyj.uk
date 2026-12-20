import { ASSET_RELEASE } from "../core/config.js?release=20261221-aeris-v70-accounts";
import { t as commonText } from "../core/i18n.js?release=20261221-aeris-v70-accounts";
import { createRetryableImport } from "../core/lazy-controller.js?release=20261221-aeris-v70-accounts";
import { formatDateTime, translate, sharedStorageText } from "../core/locale.js?release=20261221-aeris-v70-accounts";
import { showToast } from "../core/motion.js?release=20261221-aeris-v70-accounts";
import { accountSessionHeaders } from "../core/session.js?release=20261221-aeris-v70-accounts";
import { getSafeStorage, safeStorageSet } from "../core/storage.js?release=20261221-aeris-v70-accounts";
import { $, escapeHtml, writeClipboardText } from "../core/ui.js?release=20261221-aeris-v70-accounts";

const loadMarkdown = createRetryableImport(
  new URL(`./markdown.js?release=${encodeURIComponent(ASSET_RELEASE)}`, import.meta.url),
);

const profileCopy = {
  discover:["搜索全部公开文章","Search all public posts","公開記事を横断検索"],
  emptyResults:["暂无记录","No results","該当なし"],
  versions:["版本与学习预览","Versions and study preview","版と学習プレビュー"],
  sourceCopy:["复制自","Copied from","コピー元"],
  caseLog:["我的举报与申诉","My reports and appeals","通報と異議申し立て"],
  appeal:["提交申诉","Appeal","異議申し立て"],
  appealWhy:["请说明申诉理由和修正内容","Explain your appeal and any corrections","申し立て理由と修正内容を入力してください"],
  allowAppeal:["同意申诉并恢复","Approve and restore","承認して復元"],
  rejectAppeal:["驳回申诉","Reject appeal","申し立てを却下"],
  approved:["已同意","Approved","承認済み"],
  rejected:["已驳回","Rejected","却下済み"],
  reopen:["重新审查","Reopen","再審査"],
  resolve:["处理完成","Resolve","対応完了"],
  mediaConsent:["同时复制有权使用的媒体？需要 {bytes} 存储空间。取消则只复制文字。","Include media you have permission to use? Requires {bytes} of storage. Cancel for text only.","使用許諾のあるメディアもコピーしますか？ {bytes} 必要です。キャンセルで本文のみをコピーします。"],
  copyWithMedia:["将正文与已获授权的媒体保存为独立私人草稿？","Save a private copy of the text and authorized media?","本文と許諾済みメディアを非公開で保存しますか？"],
  capacityNeeded:["存储空间或草稿额度不足，请先管理存储。","Check storage space and your draft limit.","保存容量と下書きの上限をご確認ください。"],

  spam: ["垃圾广告","Spam","迷惑広告"],
  impersonation: ["身份冒用","Impersonation","なりすまし"],
  harassment: ["骚扰辱骂","Harassment","嫌がらせ"],
  copyright: ["侵权内容","Copyright infringement","著作権侵害"],
  illegal_or_harmful: ["违法或有害信息","Illegal or harmful material","違法・有害な情報"],
  other: ["其他","Other","その他"],
  open: ["待人工复核","Awaiting review","確認待ち"],
  dismissed: ["已关闭，保留原文","Closed without removal","対応不要で終了"],
  resolved: ["已处理","Resolved","対応済み"],
  studyWordList: ["词单","Word list","単語リスト"],
  studyNote: ["学习笔记","Study note","学習ノート"],
  studyType: ["学习资料类型","Study material","学習資料の種類"],
  wordHint: ["每行填写「词 — 释义」。仅发布后可复制，请勿填写私人资料。","Enter “word — meaning” on each line. Published text can be copied. Keep personal details out.","「単語 — 意味」を1行ずつ入力します。公開後はコピーできます。個人情報は書かないでください。"],
  noteHint: ["可用 Markdown 组织例句与讲解。仅发布后可复制。","Use Markdown for examples and explanations. Published text can be copied.","Markdownで例文や解説を書けます。公開後はコピーできます。"],
  termsCount: ["{n} 个词条","Entries: {n}","全 {n} 語"],
  copyStudy: ["复制正文","Copy text","本文をコピー"],
  studyCopied: ["已复制正文","Text copied","本文をコピーしました"],
  copyFallback: ["无法访问剪贴板，请选中正文复制","Select the text to copy it manually.","本文を選択してコピーしてください"],
  saveStudy: ["存为私人草稿","Save private draft","非公開の下書きに保存"],
  confirmStudy: ["将公开正文复制为私人草稿？不包含原文媒体。","Copy the published text to a private draft without media?","公開本文のみを非公開の下書きにコピーしますか？画像は含まれません。"],
  studyChanged: ["原文已更新，请刷新后重新确认。","The source changed. Refresh and confirm again.","原文が更新されました。再読み込みして確認してください。"],
  studySaved: ["已存到主页工作台的草稿","Saved in your profile drafts","プロフィールの下書きに保存しました"],
  studyFailed: ["无法保存，请检查原文是否仍公开及草稿额度","Check that the post is still public and you have space for drafts.","記事の公開状態と下書きの空き容量を確認してください"],
  clearReport: ["已核查并关闭举报，内容仍公开。有其他证据可再次提交。","Report closed. The content remains available. You can submit further evidence.","確認の結果、公開を継続します。追加の情報がある場合は再度通報できます。"],
  humanReport: ["已转交管理员复核","Sent for human review","管理者に確認を依頼しました"],
  autoClosed: ["脚本核查通过，保留原文","Screened and retained","自動確認済み・公開継続"],
  inspectPublic: ["查看公开原文","View publication","公開内容を確認"],
  statusReady: ["主页工作台已就绪", "Studio ready", "スタジオ準備完了"],
  statusLoading: ["正在加载公开主页工作台…", "Loading studio…", "スタジオを読み込み中…"],
  statusDisabled: ["公开主页功能未启用", "Public profile disabled", "公開プロフィール機能は無効です"],
  sharedLine: ["文章 {posts}/{maxPosts} · 图片 {media}/{maxMedia} · {storage} · 单图 ≤ {maxFile}", "Posts {posts}/{maxPosts} · Media {media}/{maxMedia} · {storage} · Max image {maxFile}", "記事 {posts}/{maxPosts} · 画像 {media}/{maxMedia} · {storage} · 画像上限 {maxFile}"],
  quotaLine: ["文章 {posts}/{maxPosts} · 图片 {media}/{maxMedia} · 存储 {usedBytes}/{maxBytes}（单图 ≤ {maxFile} · {tier}）", "Posts {posts}/{maxPosts} · Media {media}/{maxMedia} · Storage {usedBytes}/{maxBytes} (Max image {maxFile} · {tier})", "記事 {posts}/{maxPosts} · 画像 {media}/{maxMedia} · 容量 {usedBytes}/{maxBytes}（単体上限 {maxFile} · {tier}）"],
  handleAvailable: ["用户名可用：/u/{handle}", "Available: /u/{handle}", "利用可能: /u/{handle}"],
  handleTaken: ["该用户名不可用或处于保留期", "Handle unavailable or reserved", "このユーザー名は使用中または予約済みです"],
  profileSaved: ["公开主页设置已保存", "Profile settings saved", "プロフィール設定を保存しました"],
  profileRestrictedDefault: ["公开主页当前已被管理员限制展示。", "Your public profile is currently restricted by moderation.", "公開プロフィールは管理者により表示制限されています。"],
  confirmPublicRequired: ["请先勾选确认对外公开的字段清单", "Confirm the public fields checklist first.", "公開する項目の確認チェックを入れてください。"],
  titleRequired: ["请先填写文章标题", "Enter an article title first.", "先に記事タイトルを入力してください。"],
  handleRequiredBeforePublish: ["请先在「公开资料」中保存您的公开用户名，再发布文章", "Save your public handle in Public Profile before publishing.", "記事を公開する前に、公開プロフィールでユーザー名を保存してください。"],
  publishedBadge: ["已发布", "Published", "公開済み"],
  publishedUnpublishedBadge: ["已发布 · 有未发布修改", "Published · Unsaved edits", "公開済み・未反映の変更あり"],
  withdrawnBadge: ["已撤回", "Withdrawn", "取り下げ済み"],
  trashBadge: ["回收站", "Trash", "ゴミ箱"],
  draftBadge: ["草稿", "Draft", "下書き"],
  visPublicShort: ["公开", "Public", "公開"],
  visUnlistedShort: ["仅链接可见", "Unlisted", "限定公開"],
  visPrivateShort: ["私密", "Private", "非公開"],
  pinnedBadge: ["置顶", "Pinned", "固定"],
  takedownBadge: ["已下架", "Taken down", "非公開措置"],
  editAction: ["编辑", "Edit", "編集"],
  restoreDraftAction: ["恢复为草稿", "Restore draft", "下書きに復元"],
  purgeAction: ["彻底删除", "Delete permanently", "完全に削除"],
  deleteAction: ["移入回收站", "Move to trash", "ゴミ箱へ移動"],
  withdrawAction: ["撤回发布", "Withdraw", "取り下げ"],
  copyLink: ["复制链接", "Copy link", "リンクをコピー"],
  copiedLink: ["公开链接已复制", "Link copied", "リンクをコピーしました"],
  copyMd: ["复制 Markdown", "Copy Markdown", "Markdownをコピー"],
  copiedMd: ["已复制图片 Markdown 语法", "Copied image Markdown.", "画像のMarkdownをコピーしました。"],
  deleteMediaAction: ["删除", "Delete", "削除"],
  deletedMedia: ["已删除图片", "Image deleted.", "画像を削除しました。"],
  emptyMedia: ["暂无已上传的图片资源。", "No uploaded images yet.", "アップロード済みの画像はありません。"],
  emptyPosts: ["还没有文章，点击「新建文章」开始创作。", "No articles yet. Click “New article” to write your first post.", "記事がまだありません。「新規記事」から書き始めましょう。"],
  untitledPost: ["未命名文章", "Untitled article", "無題の記事"],
  modePreview: ["在此预览正文排版", "Article preview appears here", "ここに本文のプレビューが表示されます"],
  syncSaved: ["云端草稿已同步", "Draft synced to cloud", "クラウド同期済み"],
  syncSaving: ["正在保存草稿…", "Saving draft…", "保存中…"],
  syncOffline: ["当前离线：已安全保存本地草稿，联网后可同步", "Offline: draft saved locally, pending sync", "オフライン：ローカルに下書きを保存しました（未同期）"],
  syncRestoredLocal: ["已恢复本地未同步草稿", "Restored unsynced local draft", "未同期のローカル下書きを復元しました"],
  syncNewDraft: ["新草稿", "New draft", "新規下書き"],
  syncPublishing: ["正在发布到线上…", "Publishing…", "公開処理中…"],
  syncPublished: ["已正式发布", "Published", "公開しました"],
  syncConflict: ["检测到云端版本较新，请确认是否覆盖或重新载入", "Cloud version is newer; reload or resolve conflict", "クラウド側に新しい版があります。競合を確認してください"],
  uploadingMedia: ["正在上传图片 {pct}%…", "Uploading image {pct}%…", "画像をアップロード中 {pct}%…"],
  uploadFailed: ["图片上传失败", "Image upload failed", "画像アップロードに失敗しました"],
  uploadInserted: ["图片已上传并插入正文", "Image uploaded and inserted.", "画像をアップロードして本文に挿入しました。"],
  cleanupDone: ["已清理 {count} 张未引用图片", "Cleaned up {count} unused images.", "未使用の画像 {count} 件を削除しました。"],
  trashConfirmTitle: ["移入回收站", "Move to trash", "ゴミ箱へ移動"],
  trashConfirmBody: ["确认将该文章移入回收站？公开访客将立即无法访问。", "Move this article to trash? Visitors will immediately lose access.", "この記事をゴミ箱に移動しますか？公開アクセスは即座に停止されます。"],
  trashedToast: ["已移入回收站", "Moved to trash.", "ゴミ箱に移動しました。"],
  restoredToast: ["已恢复为草稿", "Restored to drafts.", "下書きに復元しました。"],
  purgeConfirmTitle: ["彻底删除文章", "Delete permanently", "完全に削除"],
  purgeConfirmBody: ["彻底删除后无法恢复，且会删除关联文章图片。确认继续？", "Permanently delete this article and its bound images? This cannot be undone.", "完全に削除しますか？関連画像も削除され、元に戻せません。"],
  purgedToast: ["已彻底删除", "Permanently deleted.", "完全に削除しました。"],
  withdrawnToast: ["已撤回发布", "Article withdrawn.", "公開を取り下げました。"],
  wordsRead: ["{words} 字 · {min} 分钟阅读", "{words} words · {min} min read", "{words} 文字 · 約 {min} 分"],
  previewVisitorTag: ["访客预览", "Visitor preview", "プレビュー"],
  previewPublicOn: ["已公开", "Public", "公開中"],
  previewPublicOff: ["未开启公开（仅预览）", "Private (preview only)", "非公開（プレビューのみ）"],
  previewEmptyPosts: ["暂无文章", "No articles yet", "記事がありません"],
  previewFailed: ["预览失败", "Preview failed", "プレビューに失敗しました"],
  saveFailed: ["保存失败", "Save failed", "保存に失敗しました"],
  exportFailed: ["导出失败", "Export failed", "エクスポートに失敗しました"],
  snippetHeading: ["小节标题", "Section heading", "見出し"],
  snippetSubheading: ["三级标题", "Subheading", "小見出し"],
  snippetBold: ["重点内容", "bold text", "太字"],
  snippetItalic: ["斜体文本", "italic text", "斜体"],
  snippetQuote: ["引用内容", "Quote text", "引用テキスト"],
  snippetList: ["列表项", "List item", "リスト項目"],
  snippetOrdered: ["步骤一", "First step", "手順1"],
  snippetLink: ["链接描述", "Link text", "リンク名"],
  snippetTable: ["\n| 列 1 | 列 2 |\n| --- | --- |\n| 内容 | 内容 |\n", "\n| Column 1 | Column 2 |\n| --- | --- |\n| Value | Value |\n", "\n| 列 1 | 列 2 |\n| --- | --- |\n| 内容 | 内容 |\n"],
  reportBtn: ["举报内容", "Report", "通報"],
  reportDone: ["举报已提交，管理员将核实处理。", "Report submitted for review.", "通報を受け付けました。"],
  reportFailed: ["举报提交失败", "Failed to submit report.", "通報の送信に失敗しました。"],
  backHome: ["返回首页", "Back to Aeris", "ホームへ戻る"],
  backProfile: ["作者主页", "Author profile", "著者ページ"],
  allPosts: ["全部文章", "All articles", "すべての記事"],
  publicPosts: ["公开文章", "Public articles", "公開記事"],
  viewAllPosts: ["查看文章列表", "View all articles", "すべての記事を見る"],
  noPublicPosts: ["暂未公开发布文章。", "No public articles published yet.", "まだ公開記事はありません。"],
  manageInStudio: ["在创作台编辑", "Edit in Studio", "スタジオで編集"],
  tocHeading: ["目录", "Contents", "目次"],
  searchPostsPlaceholder: ["搜索文章标题或摘要…", "Search post title or summary…", "記事タイトルや概要を検索…"],
  searchPostsAria: ["搜索文章", "Search articles", "記事を検索"],
  allCategories: ["全部分类", "All categories", "すべてのカテゴリ"],
  filterCategoryAria: ["按分类筛选", "Filter by category", "カテゴリで絞り込む"],
  notFoundTitle: ["内容不可访问", "Content unavailable", "ページを表示できません"],
  notFoundBody: ["未找到对应公开主页或文章。", "This public profile or article is unavailable.", "指定された公開プロフィールまたは記事は見つかりません。"],
  authorNavAria: ["作者导航", "Author navigation", "著者ナビゲーション"],
  articleNavAria: ["文章导航", "Article navigation", "記事ナビゲーション"],
  adminLoading: ["正在加载举报与公开内容列表…", "Loading public content reports…", "通報と公開コンテンツを読み込み中…"],
  adminEmptyReports: ["暂无待处理公开内容举报。", "No public content reports found.", "処理対象の公開コンテンツ通報はありません。"],
  adminEmptyAudits: ["暂无治理审计记录。", "No moderation audit logs yet.", "モデレーション監査ログはまだありません。"],
  adminTakedownPost: ["下架文章", "Take down post", "記事を非公開にする"],
  adminRestorePost: ["恢复文章", "Restore post", "記事を復元"],
  adminTakedownProfile: ["限制主页", "Restrict profile", "プロフィールを制限"],
  adminRestoreProfile: ["恢复主页", "Restore profile", "プロフィールを復元"],
  adminDismissReport: ["驳回举报", "Dismiss report", "通報を却下"],
  adminReasonPrompt: ["请输入处理原因（将记入不可变审计日志）：", "Enter moderation reason (recorded in audit log):", "対応理由を入力してください（監査ログに記録されます）："],
  adminReasonDefault: ["核实违反公开内容规范", "Violates public content policy", "公開コンテンツ規定違反を確認"],
  adminActionDone: ["治理操作已执行并记录审计日志", "Moderation action applied and audited.", "対応を実行し監査ログに記録しました。"],
  adminActionFailed: ["操作失败", "Action failed", "操作に失敗しました"],
  adminMetaLine: ["原因：{reason} · 状态：{status} · {details}", "Reason: {reason} · Status: {status} · {details}", "理由: {reason} · 状態: {status} · {details}"],
  adminNoDetails: ["无补充说明", "No details", "補足なし"],
};

const ui = (id, params) => (id.startsWith("p50.") ? translate(profileCopy, id.slice(4), params) : commonText(id, params));
function studyLabel(category) {
  return category === "aeris-word-list" ? ui("p50.studyWordList")
    : category === "aeris-study-note" ? ui("p50.studyNote") : "";
}

function studyControls(enabled) {
  const category = $("profilePostCategoryInput");
  if (!category) return;
  $("studyMaterialPicker")?.remove();
  if (!enabled) return;
  const picker = document.createElement("div");
  picker.id = "studyMaterialPicker";
  picker.className = "study-material-picker";
  picker.setAttribute("role", "group");
  picker.setAttribute("aria-label", ui("p50.studyType"));
  for (const kind of ["aeris-word-list", "aeris-study-note"]) {
    const button = document.createElement("button");
    button.className = "button-secondary";
    button.type = "button";
    button.dataset.studyKind = kind;
    button.textContent = studyLabel(kind);
    button.addEventListener("click", () => {
      category.value = category.value === kind ? "" : kind;
      category.dispatchEvent(new Event("input", {bubbles:true}));
    });
    picker.append(button);
  }
  const hint = document.createElement("span");
  hint.className = "meta-line";
  hint.setAttribute("aria-live","polite");
  picker.append(hint);
  category.closest(".profile-editor-meta-grid").before(picker);
  syncStudyControls();
}

function syncStudyControls() {
  const picker = $("studyMaterialPicker");
  if (!picker) return;
  const kind = $("profilePostCategoryInput").value;
  for (const button of picker.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.studyKind === kind));
  }
  picker.querySelector("span").textContent = kind === "aeris-word-list" ? ui("p50.wordHint")
    : kind === "aeris-study-note" ? ui("p50.noteHint") : ui("p50.studyType");
}

const STORAGE = () => getSafeStorage("localStorage");
const DRAFT_KEY_PREFIX = "aerisProfileDraft:v1:";

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
}

function formatIsoDateTime(isoValue) {
  const ms = Date.parse(String(isoValue || ""));
  if (!Number.isFinite(ms)) return "";
  return formatDateTime(ms);
}

function draftStorageKey(accountId, postId = "new") {
  return `${DRAFT_KEY_PREFIX}${encodeURIComponent(String(accountId || ""))}:${encodeURIComponent(String(postId || "new"))}`;
}

function clearAccountProfileDrafts(accountId) {
  if (!accountId) return;
  const st = STORAGE();
  const prefix = `${DRAFT_KEY_PREFIX}${encodeURIComponent(String(accountId))}:`;
  const keys = [];
  for (let i = 0; i < st.length; i += 1) {
    const k = st.key(i);
    if (k && k.startsWith(prefix)) keys.push(k);
  }
  for (const k of keys) st.removeItem(k);
}

function uploadMediaWithProgress(url, file, { purpose, postId = "", altText = "", headers = {}, onProgress = () => {} }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);
    xhr.withCredentials = true;
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.setRequestHeader("X-File-Name", encodeURIComponent(file.name || "image.png"));
    xhr.setRequestHeader("X-Media-Purpose", purpose);
    if (postId) xhr.setRequestHeader("X-Post-Id", postId);
    if (altText) xhr.setRequestHeader("X-Alt-Text", encodeURIComponent(altText));
    for (const [k, v] of Object.entries(headers || {})) {
      if (v) xhr.setRequestHeader(k, String(v));
    }
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
      }
    };
    xhr.onerror = () => reject(new Error(ui("p50.uploadFailed")));
    xhr.ontimeout = () => reject(new Error(ui("p50.uploadFailed")));
    xhr.onload = () => {
      let parsed = null;
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch (_) {}
      if (xhr.status >= 200 && xhr.status < 300 && parsed?.ok) {
        onProgress(100);
        resolve(parsed);
      } else {
        const err = new Error(parsed?.error || `${ui("p50.uploadFailed")} (HTTP ${xhr.status})`);
        err.code = parsed?.code || "upload_failed";
        err.status = xhr.status;
        reject(err);
      }
    };
    xhr.timeout = 60_000;
    xhr.send(file);
  });
}

export function createProfileStudioController(ctx) {
  const { api, apiGet, getAccount, getSession, confirmAction, navigate, openModal } = ctx;
  let activeTab = "profile";
  let overview = null;
  document.addEventListener("aeris-language-change", () => {
    if (overview?.study_materials) studyControls(true);
  });
  let posts = [];
  let selectedPostId = "";
  let editorRevision = 1;
  let editorMode = "split";
  let undoStack = [];
  let redoStack = [];
  let autosaveTimer = 0;
  let inFlightSavePromise = null;
  let editorSessionGen = 0;
  let pendingSyncState = null;
  let pendingUploadRetry = null;
  let editorDirty = false;
  let currentAccountId = "";
  let bound = false;

  const root = () => $("profileStudioPage");

  function setStatusPill(text, tone = "info") {
    const pill = $("profileStudioStatusPill");
    if (!pill) return;
    pill.textContent = text;
    pill.dataset.tone = tone;
  }

  function setSyncBanner(text, tone = "info", showRetry = false) {
    const el = $("profileEditorSyncStatus");
    if (el) {
      el.textContent = text;
      el.dataset.tone = tone;
    }
    $("profileEditorRetrySyncBtn")?.classList.toggle("hidden", !showRetry);
  }

  function getEditorValues() {
    return {
      title: $("profilePostTitleInput")?.value || "",
      slug: $("profilePostSlugInput")?.value || "",
      summary: $("profilePostSummaryInput")?.value || "",
      category: $("profilePostCategoryInput")?.value || "",
      tags: $("profilePostTagsInput")?.value || "",
      visibility: $("profilePostVisibilitySelect")?.value || "private",
      allow_search_index: Boolean($("profilePostIndexableCheck")?.checked),
      is_pinned: Boolean($("profilePostPinnedCheck")?.checked),
      cover_media_id: $("profilePostCoverIdInput")?.value || "",
      content_md: $("profilePostMarkdownInput")?.value || "",
    };
  }

  function saveLocalDraftSnapshot() {
    const acc = getAccount();
    if (!acc?.id) return;
    const vals = getEditorValues();
    safeStorageSet(
      STORAGE(),
      draftStorageKey(acc.id, selectedPostId || "new"),
      JSON.stringify({
        ...vals,
        post_id: selectedPostId || "",
        revision: editorRevision,
        saved_at: new Date().toISOString(),
      }),
    );
  }

  function restoreLocalDraftIfNewer(postId, serverPost) {
    const acc = getAccount();
    if (!acc?.id) return null;
    try {
      const raw = STORAGE().getItem(draftStorageKey(acc.id, postId || "new"));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      if (!serverPost) return parsed;
      const localTs = Date.parse(parsed.saved_at || "");
      const serverTs = Date.parse(serverPost.draft_updated_at || serverPost.updated_at || "");
      if (Number.isFinite(localTs) && (!Number.isFinite(serverTs) || localTs > serverTs + 1000)) {
        return parsed;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  function pushUndoSnapshot() {
    const content = $("profilePostMarkdownInput")?.value ?? "";
    if (!undoStack.length || undoStack[undoStack.length - 1] !== content) {
      undoStack.push(content);
      if (undoStack.length > 80) undoStack.shift();
      redoStack = [];
    }
    updateUndoButtons();
  }

  function updateUndoButtons() {
    if ($("profileEditorUndoBtn")) $("profileEditorUndoBtn").disabled = undoStack.length <= 1;
    if ($("profileEditorRedoBtn")) $("profileEditorRedoBtn").disabled = redoStack.length === 0;
  }

  async function renderEditorPreview() {
    const md = await loadMarkdown();
    const vals = getEditorValues();
    const metrics = md.computeWordMetrics(vals.content_md);
    if ($("profileEditorWordStats")) {
      $("profileEditorWordStats").textContent = ui("p50.wordsRead", { words: metrics.wordCount, min: metrics.readingMinutes });
    }
    const previewEl = $("profileEditorPreviewPane");
    if (previewEl) {
      const previewMd = String(vals.content_md || "").replace(
        /(\/api\/public-media\/[A-Za-z0-9_-]{8,96})(?!\?preview=1)/g,
        "$1?preview=1",
      );
      const rendered = md.renderSafeMarkdown(previewMd, { allowBlob: true });
      previewEl.innerHTML = `<h1 class="pub-article-preview-title">${md.escapeHtml(vals.title || ui("p50.untitledPost"))}</h1>${rendered.html || `<p class="meta-line">${md.escapeHtml(ui("p50.modePreview"))}</p>`}`;
    }
  }

  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll("[data-profile-tab]").forEach((btn) => {
      const active = btn.dataset.profileTab === tab;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll("[data-profile-panel]").forEach((panel) => {
      const show = panel.dataset.profilePanel === tab;
      panel.classList.toggle("hidden", !show);
      panel.hidden = !show;
    });
    if (tab === "editor") {
      void renderEditorPreview();
    }
  }

  function applyEditorMode(mode) {
    editorMode = mode;
    const wrap = $("profileEditorWorkspace");
    if (wrap) wrap.dataset.editorMode = mode;
    document.querySelectorAll("[data-editor-mode-btn]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.editorModeBtn === mode);
      btn.setAttribute("aria-pressed", String(btn.dataset.editorModeBtn === mode));
    });
    if (mode !== "edit") void renderEditorPreview();
  }

  function renderMediaPreviewThumb(containerId, url) {
    const el = $(containerId);
    if (!el) return;
    if (url) {
      el.innerHTML = `<img src="${escapeHtml(url)}" alt="" />`;
      el.classList.remove("hidden");
    } else {
      el.replaceChildren();
      el.classList.add("hidden");
    }
  }

  function renderMediaLibrary(items) {
    const list = $("profileMediaList");
    if (!list) return;
    if (!items.length) {
      list.innerHTML = `<p class="meta-line">${escapeHtml(ui("p50.emptyMedia"))}</p>`;
      return;
    }
    list.innerHTML = items.map((m) => `
      <article class="profile-media-item" data-media-id="${escapeHtml(m.id)}">
        <img src="${escapeHtml(m.url)}" alt="${escapeHtml(m.alt_text || m.file_name)}" loading="lazy" />
        <div class="profile-media-meta">
          <strong>${escapeHtml(m.file_name)}</strong>
          <small>${escapeHtml(m.purpose)} · ${escapeHtml(m.width)}×${escapeHtml(m.height)} · ${escapeHtml(formatBytes(m.byte_size))}</small>
          <div class="action-row">
            <button type="button" class="button-ghost" data-media-action="copy" data-media-url="/api/public-media/${escapeHtml(m.id)}" data-media-alt="${escapeHtml(m.alt_text || m.file_name)}">${escapeHtml(ui("p50.copyMd"))}</button>
            <button type="button" class="button-ghost" data-media-action="delete" data-media-id="${escapeHtml(m.id)}">${escapeHtml(ui("p50.deleteMediaAction"))}</button>
          </div>
        </div>
      </article>
    `).join("");
  }

  function populateProfileForm(data) {
    overview = data;
    const p = data?.profile || null;
    const q = data?.quota || {};
    const u = data?.usage || {};
    if ($("profileQuotaSummary")) {
      $("profileQuotaSummary").textContent = ui(data?.shared ? "p50.sharedLine" : "p50.quotaLine", {
        storage: data?.shared ? sharedStorageText(data.shared) : "",
        posts: u.totalPosts || 0,
        maxPosts: q.maxPosts || 50,
        media: u.mediaCount || 0,
        maxMedia: q.maxMediaCount || 100,
        usedBytes: formatBytes(u.mediaBytes || 0),
        maxBytes: formatBytes(q.maxMediaBytes || 50 * 1024 * 1024),
        maxFile: formatBytes(q.maxFileBytes || 5 * 1024 * 1024),
        tier: q.tier || "free",
      });
    }
    const handleInput = $("profileHandleInput");
    if (handleInput && (p || !handleInput.value)) handleInput.value = p?.handle || "";
    const nameInput = $("profileDisplayNameInput");
    if (nameInput && (p || !nameInput.value)) nameInput.value = p?.display_name || "";
    if ($("profileBioInput")) $("profileBioInput").value = p?.bio || "";
    if ($("profileWebsiteInput")) $("profileWebsiteInput").value = p?.website_url || "";
    if ($("profileSocialLinksInput")) {
      $("profileSocialLinksInput").value = Array.isArray(p?.social_links)
        ? p.social_links.map((s) => `${s.label} | ${s.url}`).join("\n")
        : "";
    }
    if ($("profileAvatarIdInput")) $("profileAvatarIdInput").value = p?.avatar_media_id || "";
    if ($("profileCoverIdInput")) $("profileCoverIdInput").value = p?.cover_media_id || "";
    renderMediaPreviewThumb("profileAvatarPreview", p?.avatar_url || "");
    renderMediaPreviewThumb("profileCoverPreview", p?.cover_url || "");
    if ($("profileIsPublicCheck")) $("profileIsPublicCheck").checked = Boolean(p?.is_public);
    if ($("profileAllowIndexCheck")) $("profileAllowIndexCheck").checked = Boolean(p?.allow_search_index);
    if ($("profileShowBioCheck")) $("profileShowBioCheck").checked = p ? Boolean(p.show_bio) : true;
    if ($("profileShowWebsiteCheck")) $("profileShowWebsiteCheck").checked = p ? Boolean(p.show_website) : true;
    if ($("profileShowSocialCheck")) $("profileShowSocialCheck").checked = p ? Boolean(p.show_social_links) : true;
    if ($("profileShowRssCheck")) $("profileShowRssCheck").checked = p ? Boolean(p.show_rss) : true;
    if ($("profileConfirmPublicCheck")) $("profileConfirmPublicCheck").checked = Boolean(p?.is_public);

    const openBtn = $("profileOpenPublicBtn");
    if (openBtn) {
      const canOpen = Boolean(p?.is_public && p?.handle);
      openBtn.classList.toggle("hidden", !canOpen);
      openBtn.hidden = !canOpen;
      if (canOpen) openBtn.dataset.publicUrl = `/u/${encodeURIComponent(p.handle)}`;
    }
    const moderationNotice = $("profileModerationNotice");
    if (moderationNotice) {
      const restricted = p?.takedown_status === "restricted";
      moderationNotice.classList.toggle("hidden", !restricted);
      if (restricted) moderationNotice.textContent = p.takedown_reason || ui("p50.profileRestrictedDefault");
    }
    renderMediaLibrary(data?.media || []);
  }

  function renderPostsList() {
    const list = $("profilePostsList");
    if (!list) return;
    if (!posts.length) {
      list.innerHTML = `<p class="meta-line">${escapeHtml(ui("p50.emptyPosts"))}</p>`;
      return;
    }
    list.innerHTML = posts.map((post) => {
      const badgeStatus = post.status === "published"
        ? (post.has_unpublished_changes ? ui("p50.publishedUnpublishedBadge") : ui("p50.publishedBadge"))
        : post.status === "withdrawn"
          ? ui("p50.withdrawnBadge")
          : post.status === "deleted"
            ? ui("p50.trashBadge")
            : ui("p50.draftBadge");
      const visLabel = post.visibility === "private"
        ? ui("p50.visPrivateShort")
        : post.visibility === "unlisted"
          ? ui("p50.visUnlistedShort")
          : ui("p50.visPublicShort");
      const title = post.draft_title || post.published_title || ui("p50.untitledPost");
      const canShare = post.status === "published" && post.visibility !== "private" && overview?.profile?.is_public && post.public_url;
      return `
        <article class="profile-post-row" data-post-id="${escapeHtml(post.id)}">
          <div class="profile-post-row-main">
            <div class="profile-post-badges">
              <span class="profile-badge" data-status="${escapeHtml(post.status)}">${escapeHtml(badgeStatus)}</span>
              <span class="profile-badge">${escapeHtml(visLabel)}</span>
              ${post.is_pinned ? `<span class="profile-badge">${escapeHtml(ui("p50.pinnedBadge"))}</span>` : ""}
              ${post.moderation_status === "takedown" ? `<span class="profile-badge" data-status="deleted">${escapeHtml(ui("p50.takedownBadge"))}</span>` : ""}
            </div>
            <h3>${escapeHtml(title)}</h3>
            <p class="meta-line">${escapeHtml(post.draft_summary || post.published_summary || "")}</p>
            <small class="meta-line">/${escapeHtml(post.slug)} · ${escapeHtml(ui("p50.wordsRead", { words: post.word_count || 0, min: post.reading_minutes || 1 }))} · ${escapeHtml(formatIsoDateTime(post.updated_at))}</small>
          </div>
          <div class="profile-post-row-actions">
            ${overview?.study_materials ? `<button type="button" class="button-ghost" data-post-action="history" data-post-id="${escapeHtml(post.id)}">${escapeHtml(ui('p50.versions'))}</button>` : ''}
            ${overview?.study_materials && post.moderation_status==='takedown' ? `<button type="button" class="button-secondary" data-post-action="appeal" data-post-id="${escapeHtml(post.id)}">${escapeHtml(ui('p50.appeal'))}</button>` : ''}
            ${post.status !== "deleted" ? `<button type="button" class="button-secondary" data-post-action="edit" data-post-id="${escapeHtml(post.id)}">${escapeHtml(ui("p50.editAction"))}</button>` : ""}
            ${canShare ? `<button type="button" class="button-ghost" data-post-action="copy-link" data-post-url="${escapeHtml(post.public_url)}">${escapeHtml(ui("p50.copyLink"))}</button>` : ""}
            ${post.status === "published" ? `<button type="button" class="button-ghost" data-post-action="withdraw" data-post-id="${escapeHtml(post.id)}">${escapeHtml(ui("p50.withdrawAction"))}</button>` : ""}
            ${post.status === "deleted"
              ? `<button type="button" class="button-secondary" data-post-action="restore" data-post-id="${escapeHtml(post.id)}">${escapeHtml(ui("p50.restoreDraftAction"))}</button>
                 <button type="button" class="button-ghost danger-text" data-post-action="purge" data-post-id="${escapeHtml(post.id)}">${escapeHtml(ui("p50.purgeAction"))}</button>`
              : `<button type="button" class="button-ghost danger-text" data-post-action="delete" data-post-id="${escapeHtml(post.id)}">${escapeHtml(ui("p50.deleteAction"))}</button>`}
          </div>
        </article>
      `;
    }).join("");
  }

  function loadPostIntoEditor(post = null) {
    if (autosaveTimer) {
      clearTimeout(autosaveTimer);
      autosaveTimer = 0;
    }
    editorSessionGen += 1;
    selectedPostId = post?.id || "";
    editorRevision = Number(post?.revision || 1);
    const localNewer = restoreLocalDraftIfNewer(selectedPostId, post);
    const source = localNewer || post || {};
    $("profilePostTitleInput").value = source.title ?? source.draft_title ?? "";
    $("profilePostSlugInput").value = source.slug ?? "";
    $("profilePostSummaryInput").value = source.summary ?? source.draft_summary ?? "";
    $("profilePostCategoryInput").value = source.category ?? source.draft_category ?? "";
    syncStudyControls();
    const tagsVal = Array.isArray(source.draft_tags) ? source.draft_tags.join(", ") : (source.tags || "");
    $("profilePostTagsInput").value = tagsVal;
    $("profilePostVisibilitySelect").value = source.visibility || "private";
    $("profilePostIndexableCheck").checked = source.allow_search_index !== undefined ? Boolean(source.allow_search_index) : false;
    $("profilePostPinnedCheck").checked = Boolean(source.is_pinned);
    $("profilePostCoverIdInput").value = source.cover_media_id ?? source.draft_cover_media_id ?? "";
    renderMediaPreviewThumb("profilePostCoverPreview", post?.draft_cover_url || (source.cover_media_id ? `/api/public-media/${encodeURIComponent(source.cover_media_id)}?preview=1` : ""));
    $("profilePostMarkdownInput").value = source.content_md ?? source.draft_content_md ?? "";

    undoStack = [$("profilePostMarkdownInput").value];
    redoStack = [];
    updateUndoButtons();
    editorDirty = Boolean(localNewer);

    $("profileUnlistedWarning")?.classList.toggle("hidden", $("profilePostVisibilitySelect").value !== "unlisted");
    $("profileUnpublishedChangesNote")?.classList.toggle("hidden", !post?.has_unpublished_changes);
    const publishBtn = $("profilePublishPostBtn");
    if (publishBtn) {
      publishBtn.textContent = post?.status === "published" ? commonText("p50pub.publishChangesBtn") : commonText("p50pub.publishBtn");
    }
    $("profileWithdrawPostBtn")?.classList.toggle("hidden", post?.status !== "published");
    setSyncBanner(
      localNewer ? ui("p50.syncRestoredLocal") : (post ? ui("p50.syncSaved") : ui("p50.syncNewDraft")),
      localNewer ? "warning" : "info",
      Boolean(localNewer),
    );
    switchTab("editor");
    void renderEditorPreview();
  }

  async function submitAppeal(target){
    const reason=window.prompt(ui('p50.appealWhy'))?.trim();
    if(!reason)return;
    const owner=getAccount()?.id;
    try{
      await api('/api/profile/appeals',{target_type:target?'post':'profile',target_id:target||'',reason});
      if(owner===getAccount()?.id)await showCases();
    }catch(e){showToast(e.message||ui('p50.studyFailed'),{tone:'error'});}
  }

  async function showCases(){
    const owner=getAccount()?.id,box=$('profileCases');
    if(!owner||!box)return;
    box.textContent=ui('p50.adminLoading');
    try{
      const [{reports},{appeals}]=await Promise.all([apiGet('/api/profile/reports'),apiGet('/api/profile/appeals')]);
      if(!box.isConnected||owner!==getAccount()?.id)return;
      box.replaceChildren();
      for(const r of [...reports,...appeals]){
        const line=document.createElement('p');
        const status=Object.hasOwn(profileCopy,r.status)?translate(profileCopy,r.status):r.status;
        const reason=Object.hasOwn(profileCopy,r.reason)?translate(profileCopy,r.reason):r.reason;
        line.textContent=[formatIsoDateTime(r.created_at),r.target_handle||r.target_id,r.target_slug,reason,status,r.review_note].filter(Boolean).join(' · ');
        box.append(line);
      }
      if(!box.childElementCount)box.textContent=ui('p50.emptyResults');
      box.scrollIntoView({block:'nearest'});
    }catch(e){if(owner===getAccount()?.id)box.textContent=e.message||ui('p50.studyFailed');}
  }
  function caseControls(data){
    $('profileCaseControls')?.remove();
    if(!data.study_materials)return;
    const block=document.createElement('div');block.id='profileCaseControls';
    const actions=document.createElement('div');actions.className='action-row';
    for(const [k,fn] of [['caseLog',showCases],['appeal',()=>submitAppeal('')]]){
      if(k==='appeal'&&data.profile?.takedown_status!=='restricted')continue;
      const b=document.createElement('button');b.type='button';b.className='button-secondary';b.textContent=ui('p50.'+k);b.onclick=fn;actions.append(b);
    }
    const cases=document.createElement('div');cases.id='profileCases';cases.role='status';
    block.append(actions,cases);$('profilePostsList')?.before(block);
  }
  async function refreshOverview() {
    const data = await apiGet("/api/profile/me");
    populateProfileForm(data);
    studyControls(data.study_materials);
    caseControls(data);
    return data;
  }

  async function refreshPosts() {
    const params = new URLSearchParams();
    const status = $("profilePostsStatusFilter")?.value || "active";
    const vis = $("profilePostsVisibilityFilter")?.value || "";
    const q = $("profilePostsSearchInput")?.value?.trim() || "";
    if (status) params.set("status", status);
    if (vis) params.set("visibility", vis);
    if (q) params.set("q", q);
    const data = await apiGet(`/api/profile/posts?${params.toString()}`);
    posts = data.posts || [];
    renderPostsList();
    return posts;
  }

  async function saveProfileSettings() {
    const wantPublic = Boolean($("profileIsPublicCheck")?.checked);
    const wasPublic = Boolean(overview?.profile?.is_public);
    const confirmPublic = Boolean($("profileConfirmPublicCheck")?.checked);
    if (wantPublic && !wasPublic && !confirmPublic) {
      showToast(ui("p50.confirmPublicRequired"), { tone: "warning" });
      $("profileConfirmPublicCheck")?.focus();
      return;
    }
    const rawSocial = ($("profileSocialLinksInput")?.value || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const social_links = rawSocial.map((line) => {
      const [label, url] = line.split("|").map((part) => part.trim());
      return { label: label || "", url: url || "" };
    });
    const payload = {
      handle: $("profileHandleInput")?.value?.trim() || "",
      display_name: $("profileDisplayNameInput")?.value?.trim() || "",
      bio: $("profileBioInput")?.value || "",
      website_url: $("profileWebsiteInput")?.value?.trim() || "",
      social_links,
      avatar_media_id: $("profileAvatarIdInput")?.value || "",
      cover_media_id: $("profileCoverIdInput")?.value || "",
      is_public: wantPublic,
      confirm_public: confirmPublic,
      allow_search_index: Boolean($("profileAllowIndexCheck")?.checked),
      show_bio: Boolean($("profileShowBioCheck")?.checked),
      show_website: Boolean($("profileShowWebsiteCheck")?.checked),
      show_social_links: Boolean($("profileShowSocialCheck")?.checked),
      show_rss: Boolean($("profileShowRssCheck")?.checked),
      ...(overview?.profile?.revision ? { expected_revision: overview.profile.revision } : {}),
    };
    const res = await api("/api/profile/me", payload, { method: "PUT" });
    populateProfileForm({ ...overview, profile: res.profile });
    showToast(ui("p50.profileSaved"), { tone: "success" });
  }

  async function performSaveEditorDraft({ silent = false, sessionGen = editorSessionGen } = {}) {
    const acc = getAccount();
    if (!acc?.id || sessionGen !== editorSessionGen) return null;
    const vals = getEditorValues();
    if (!vals.title.trim()) {
      if (!silent) showToast(ui("p50.titleRequired"), { tone: "warning" });
      return null;
    }
    setSyncBanner(ui("p50.syncSaving"), "info", false);
    const payload = {
      ...vals,
      expected_revision: selectedPostId ? editorRevision : undefined,
    };
    try {
      let res;
      if (!selectedPostId) {
        const idemKey = `t50create_${crypto.randomUUID().replaceAll("-", "").slice(0, 18)}`;
        res = await api("/api/profile/posts", payload, {
          headers: { "X-Idempotency-Key": idemKey },
        });
      } else {
        res = await api(`/api/profile/posts/${encodeURIComponent(selectedPostId)}`, payload, { method: "PUT" });
      }
      if (sessionGen !== editorSessionGen) return res.post;
      if (!selectedPostId) {
        STORAGE().removeItem(draftStorageKey(acc.id, "new"));
      }
      selectedPostId = res.post.id;
      editorRevision = Number(res.post.revision || 1);
      editorDirty = false;
      pendingSyncState = null;
      STORAGE().removeItem(draftStorageKey(acc.id, selectedPostId));
      setSyncBanner(ui("p50.syncSaved"), "success", false);
      $("profileUnpublishedChangesNote")?.classList.toggle("hidden", !res.post.has_unpublished_changes);
      if (!silent) showToast(ui("p50.syncSaved"), { tone: "success" });
      void refreshPosts();
      return res.post;
    } catch (error) {
      saveLocalDraftSnapshot();
      pendingSyncState = { kind: "save", error };
      if (error?.code === "post_revision_conflict") {
        setSyncBanner(ui("p50.syncConflict"), "error", true);
      } else {
        setSyncBanner(navigator.onLine === false ? ui("p50.syncOffline") : (error?.message || ui("p50.saveFailed")), "warning", true);
      }
      if (!silent) showToast(error?.message || ui("p50.syncOffline"), { tone: "warning" });
      return null;
    }
  }

  async function saveEditorDraft({ silent = false } = {}) {
    if (autosaveTimer) {
      clearTimeout(autosaveTimer);
      autosaveTimer = 0;
    }
    const sessionGen = editorSessionGen;
    while (inFlightSavePromise) {
      await inFlightSavePromise.catch(() => null);
    }
    if (sessionGen !== editorSessionGen) return null;
    const task = performSaveEditorDraft({ silent, sessionGen });
    inFlightSavePromise = task;
    try {
      return await task;
    } finally {
      if (inFlightSavePromise === task) inFlightSavePromise = null;
    }
  }

  async function publishCurrentEditorPost() {
    if (!overview?.profile?.handle) {
      showToast(ui("p50.handleRequiredBeforePublish"), { tone: "warning" });
      switchTab("profile");
      return;
    }
    const saved = await saveEditorDraft({ silent: true });
    if (!saved) return;
    setSyncBanner(ui("p50.syncPublishing"), "info", false);
    const idemKey = `t50pub_${selectedPostId}_${editorRevision}`;
    const res = await api(
      `/api/profile/posts/${encodeURIComponent(selectedPostId)}/publish`,
      {
        visibility: $("profilePostVisibilitySelect").value,
        allow_search_index: Boolean($("profilePostIndexableCheck").checked),
        expected_revision: editorRevision,
      },
      { headers: { "X-Idempotency-Key": idemKey } },
    );
    editorRevision = Number(res.post.revision || 1);
    setSyncBanner(ui("p50.syncPublished"), "success", false);
    $("profileUnpublishedChangesNote")?.classList.add("hidden");
    $("profileWithdrawPostBtn")?.classList.remove("hidden");
    $("profilePublishPostBtn").textContent = commonText("p50pub.publishChangesBtn");
    showToast(ui("p50.syncPublished"), { tone: "success" });
    await refreshPosts();
  }

  async function handleImageUpload(file, purpose, onSuccess) {
    if (!file) return;
    const prog = $("profileUploadProgress");
    const retryBtn = $("profileUploadRetryBtn");
    pendingUploadRetry = () => handleImageUpload(file, purpose, onSuccess);
    if (prog) {
      prog.classList.remove("hidden");
      prog.textContent = ui("p50.uploadingMedia", { pct: 0 });
    }
    retryBtn?.classList.add("hidden");
    try {
      const headers = await accountSessionHeaders(getSession());
      const res = await uploadMediaWithProgress("/api/profile/media", file, {
        purpose,
        postId: purpose.startsWith("post") ? selectedPostId : "",
        altText: file.name.replace(/\.[^.]+$/, ""),
        headers,
        onProgress: (pct) => {
          if (prog) prog.textContent = ui("p50.uploadingMedia", { pct });
        },
      });
      pendingUploadRetry = null;
      prog?.classList.add("hidden");
      onSuccess(res.media);
      await refreshOverview();
    } catch (error) {
      if (prog) prog.textContent = error?.message || ui("p50.uploadFailed");
      retryBtn?.classList.remove("hidden");
      showToast(error?.message || ui("p50.uploadFailed"), { tone: "error" });
    }
  }

  function insertMarkdownSnippet(before, after = "", placeholder = "") {
    const textarea = $("profilePostMarkdownInput");
    if (!textarea) return;
    pushUndoSnapshot();
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    const selected = textarea.value.slice(start, end) || placeholder;
    const next = textarea.value.slice(0, start) + before + selected + after + textarea.value.slice(end);
    textarea.value = next;
    textarea.focus();
    const cursorPos = start + before.length + selected.length;
    textarea.setSelectionRange(cursorPos, cursorPos);
    pushUndoSnapshot();
    editorDirty = true;
    saveLocalDraftSnapshot();
    void renderEditorPreview();
  }

  async function openVisitorPreviewModal(slug = "") {
    try {
      const data = await apiGet(`/api/profile/preview${slug ? `?slug=${encodeURIComponent(slug)}` : ""}`);
      const md = await loadMarkdown();
      const bodyEl = $("profilePreviewModalBody");
      if (bodyEl) {
        if (data.post) {
          const rendered = md.renderSafeMarkdown(data.post.content_md || "");
          bodyEl.innerHTML = `<div class="pub-article-header"><p class="meta-line">${md.escapeHtml(ui("p50.previewVisitorTag"))} · @${md.escapeHtml(data.profile.handle)}</p><h2>${md.escapeHtml(data.post.title)}</h2></div><div class="pub-article-body">${rendered.html}</div>`;
        } else {
          const visText = data.profile.is_public ? ui("p50.previewPublicOn") : ui("p50.previewPublicOff");
          bodyEl.innerHTML = `<div class="pub-profile-identity"><div><p class="meta-line">@${md.escapeHtml(data.profile.handle)} · ${md.escapeHtml(visText)}</p><h2>${md.escapeHtml(data.profile.display_name)}</h2>${data.profile.bio ? `<p>${md.escapeHtml(data.profile.bio)}</p>` : ""}</div></div><hr /><div class="pub-post-list">${(data.posts || []).map((p) => `<article class="pub-post-item"><h3>${md.escapeHtml(p.title)}</h3><p class="meta-line">${md.escapeHtml(p.summary)}</p></article>`).join("") || `<p class="meta-line">${md.escapeHtml(ui("p50.previewEmptyPosts"))}</p>`}</div>`;
        }
      }
      openModal?.("profilePreviewModal");
    } catch (error) {
      showToast(error?.message || ui("p50.previewFailed"), { tone: "error" });
    }
  }

  function bindEvents() {
    if (bound) return;
    bound = true;

    document.querySelectorAll("[data-profile-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.profileTab));
    });
    document.querySelectorAll("[data-editor-mode-btn]").forEach((btn) => {
      btn.addEventListener("click", () => applyEditorMode(btn.dataset.editorModeBtn));
    });
    $("profileCheckHandleBtn")?.addEventListener("click", async () => {
      try {
        const handle = $("profileHandleInput")?.value?.trim() || "";
        const res = await apiGet(`/api/profile/handle-check?handle=${encodeURIComponent(handle)}`);
        const hint = $("profileHandleCheckResult");
        if (hint) {
          hint.textContent = res.available
            ? ui("p50.handleAvailable", { handle: res.handle })
            : ui("p50.handleTaken");
          hint.dataset.tone = res.available ? "success" : "error";
        }
      } catch (error) {
        const hint = $("profileHandleCheckResult");
        if (hint) {
          hint.textContent = error?.message || ui("p50.handleTaken");
          hint.dataset.tone = "error";
        }
      }
    });
    $("profileProfileForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await saveProfileSettings();
      } catch (error) {
        showToast(error?.message || ui("p50.saveFailed"), { tone: "error" });
      }
    });
    $("profileOpenPublicBtn")?.addEventListener("click", () => {
      const target = $("profileOpenPublicBtn")?.dataset?.publicUrl;
      if (target) navigate(target);
    });
    $("profilePreviewVisitorBtn")?.addEventListener("click", () => void openVisitorPreviewModal());
    $("profileExportJsonBtn")?.addEventListener("click", async () => {
      try {
        const res = await apiGet("/api/profile/export");
        const blob = new Blob([JSON.stringify(res, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `aeris-public-profile-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (error) {
        showToast(error?.message || ui("p50.exportFailed"), { tone: "error" });
      }
    });
    $("profilePostCategoryInput")?.addEventListener("input", syncStudyControls);
    $("profileNewPostBtn")?.addEventListener("click", () => loadPostIntoEditor(null));
    $("profilePostsStatusFilter")?.addEventListener("change", () => void refreshPosts());
    $("profilePostsVisibilityFilter")?.addEventListener("change", () => void refreshPosts());
    $("profilePostsSearchInput")?.addEventListener("input", () => void refreshPosts());

    $("profilePostsList")?.addEventListener("click", async (e) => {
      const btn = e.target?.closest?.("[data-post-action]");
      if (!btn) return;
      const action = btn.dataset.postAction;
      const postId = btn.dataset.postId;
      if(action==='appeal')return submitAppeal(postId);
      if(action==='history'){
        const row=btn.closest('article'),prior=row.querySelector('[data-revisions]');
        if(prior){prior.remove();return;}
        const panel=document.createElement('div');panel.dataset.revisions='';row.querySelector('.profile-post-row-main').append(panel);
        const versionPath='/api/profile/posts/:id/revisions';
        const itemsPath='/api/profile/posts/:id/study-items';
        const owner=getAccount()?.id;
        btn.disabled=true;
        try{
          const [{revisions},preview]=await Promise.all([apiGet(versionPath.replace(':id',encodeURIComponent(postId))),apiGet(itemsPath.replace(':id',encodeURIComponent(postId)))]);
          if(!row.isConnected||getAccount()?.id!==owner)return;
          const line=value=>{const p=document.createElement('p');p.textContent=value;panel.append(p);};
          const source=preview.source_attribution;
          if(source)line(ui('p50.sourceCopy')+' @'+source.handle+' · '+source.title+' · '+formatIsoDateTime(source.updated_at));
          for(const v of revisions)line('v'+v.revision+' · '+formatIsoDateTime(v.created_at)+' · '+v.title+' · '+v.event_type);
          if(preview.items?.length)line(ui('p50.termsCount',{n:preview.count}));
          for(const item of preview.items||[])line(item.term+' — '+item.meaning);
          if(!panel.childElementCount)line(ui('p50.emptyResults'));
        }catch(error){panel.textContent=error.message||ui('p50.studyFailed');}
        finally{btn.disabled=false;}
        return;
      }
      if (action === "edit") {
        const res = await apiGet(`/api/profile/posts/${encodeURIComponent(postId)}`);
        loadPostIntoEditor(res.post);
      } else if (action === "copy-link") {
        await writeClipboardText(`${location.origin}${btn.dataset.postUrl}`);
        showToast(ui("p50.copiedLink"), { tone: "success" });
      } else if (action === "withdraw") {
        await api(`/api/profile/posts/${encodeURIComponent(postId)}/withdraw`, {});
        showToast(ui("p50.withdrawnToast"), { tone: "success" });
        await refreshPosts();
      } else if (action === "delete") {
        const ok = await confirmAction?.(ui("p50.trashConfirmBody"), { title: ui("p50.trashConfirmTitle") });
        if (!ok) return;
        await api(`/api/profile/posts/${encodeURIComponent(postId)}`, undefined, { method: "DELETE" });
        showToast(ui("p50.trashedToast"), { tone: "success" });
        await refreshPosts();
      } else if (action === "restore") {
        await api(`/api/profile/posts/${encodeURIComponent(postId)}/restore`, {});
        showToast(ui("p50.restoredToast"), { tone: "success" });
        await refreshPosts();
      } else if (action === "purge") {
        const ok = await confirmAction?.(ui("p50.purgeConfirmBody"), { title: ui("p50.purgeConfirmTitle") });
        if (!ok) return;
        await api(`/api/profile/posts/${encodeURIComponent(postId)}?permanent=1`, undefined, { method: "DELETE" });
        showToast(ui("p50.purgedToast"), { tone: "success" });
        await refreshPosts();
      }
    });

    $("profileAvatarFileInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      void handleImageUpload(file, "avatar", (media) => {
        $("profileAvatarIdInput").value = media.id;
        renderMediaPreviewThumb("profileAvatarPreview", media.url);
      });
    });
    $("profileClearAvatarBtn")?.addEventListener("click", () => {
      $("profileAvatarIdInput").value = "";
      renderMediaPreviewThumb("profileAvatarPreview", "");
    });
    $("profileCoverFileInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      void handleImageUpload(file, "cover", (media) => {
        $("profileCoverIdInput").value = media.id;
        renderMediaPreviewThumb("profileCoverPreview", media.url);
      });
    });
    $("profileClearCoverBtn")?.addEventListener("click", () => {
      $("profileCoverIdInput").value = "";
      renderMediaPreviewThumb("profileCoverPreview", "");
    });
    $("profilePostCoverFileInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      void handleImageUpload(file, "post_cover", (media) => {
        $("profilePostCoverIdInput").value = media.id;
        renderMediaPreviewThumb("profilePostCoverPreview", media.url);
        editorDirty = true;
        saveLocalDraftSnapshot();
      });
    });
    $("profileClearPostCoverBtn")?.addEventListener("click", () => {
      $("profilePostCoverIdInput").value = "";
      renderMediaPreviewThumb("profilePostCoverPreview", "");
      editorDirty = true;
      saveLocalDraftSnapshot();
    });
    $("profileEditorImageFileInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      void handleImageUpload(file, "post_image", (media) => {
        const alt = media.alt_text || media.file_name || "image";
        insertMarkdownSnippet(`\n![${alt}](${media.public_url})\n`);
        showToast(ui("p50.uploadInserted"), { tone: "success" });
      });
    });
    $("profileUploadRetryBtn")?.addEventListener("click", () => {
      if (typeof pendingUploadRetry === "function") void pendingUploadRetry();
    });

    $("profileMediaList")?.addEventListener("click", async (e) => {
      const btn = e.target?.closest?.("[data-media-action]");
      if (!btn) return;
      if (btn.dataset.mediaAction === "copy") {
        await writeClipboardText(`![${btn.dataset.mediaAlt || "image"}](${btn.dataset.mediaUrl})`);
        showToast(ui("p50.copiedMd"), { tone: "success" });
      } else if (btn.dataset.mediaAction === "delete") {
        await api(`/api/profile/media/${encodeURIComponent(btn.dataset.mediaId)}`, undefined, { method: "DELETE" });
        showToast(ui("p50.deletedMedia"), { tone: "success" });
        await refreshOverview();
      }
    });
    $("profileCleanupMediaBtn")?.addEventListener("click", async () => {
      const res = await api("/api/profile/media/cleanup", {});
      showToast(ui("p50.cleanupDone", { count: res.cleaned_count || 0 }), { tone: "success" });
      await refreshOverview();
    });

    document.querySelectorAll("[data-md-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tool = btn.dataset.mdTool;
        if (tool === "h2") insertMarkdownSnippet("\n## ", "\n", ui("p50.snippetHeading"));
        else if (tool === "h3") insertMarkdownSnippet("\n### ", "\n", ui("p50.snippetSubheading"));
        else if (tool === "bold") insertMarkdownSnippet("**", "**", ui("p50.snippetBold"));
        else if (tool === "italic") insertMarkdownSnippet("*", "*", ui("p50.snippetItalic"));
        else if (tool === "quote") insertMarkdownSnippet("\n> ", "\n", ui("p50.snippetQuote"));
        else if (tool === "ul") insertMarkdownSnippet("\n- ", "\n", ui("p50.snippetList"));
        else if (tool === "ol") insertMarkdownSnippet("\n1. ", "\n", ui("p50.snippetOrdered"));
        else if (tool === "link") insertMarkdownSnippet("[", "](https://example.com)", ui("p50.snippetLink"));
        else if (tool === "code") insertMarkdownSnippet("`", "`", "code");
        else if (tool === "codeblock") insertMarkdownSnippet("\n```js\n", "\n```\n", "// code");
        else if (tool === "table") insertMarkdownSnippet(ui("p50.snippetTable"));
        else if (tool === "hr") insertMarkdownSnippet("\n---\n");
      });
    });

    $("profileEditorUndoBtn")?.addEventListener("click", () => {
      if (undoStack.length <= 1) return;
      const cur = undoStack.pop();
      redoStack.push(cur);
      $("profilePostMarkdownInput").value = undoStack[undoStack.length - 1] || "";
      updateUndoButtons();
      void renderEditorPreview();
    });
    $("profileEditorRedoBtn")?.addEventListener("click", () => {
      if (!redoStack.length) return;
      const next = redoStack.pop();
      undoStack.push(next);
      $("profilePostMarkdownInput").value = next;
      updateUndoButtons();
      void renderEditorPreview();
    });

    const onEditorInput = () => {
      editorDirty = true;
      pushUndoSnapshot();
      saveLocalDraftSnapshot();
      void renderEditorPreview();
      if (autosaveTimer) clearTimeout(autosaveTimer);
      autosaveTimer = setTimeout(() => {
        if (editorDirty && navigator.onLine !== false && ($("profilePostTitleInput")?.value || "").trim()) {
          void saveEditorDraft({ silent: true });
        }
      }, 1600);
    };
    ["profilePostTitleInput", "profilePostSlugInput", "profilePostSummaryInput", "profilePostCategoryInput", "profilePostTagsInput", "profilePostMarkdownInput"].forEach((id) => {
      $(id)?.addEventListener("input", onEditorInput);
    });
    $("profilePostVisibilitySelect")?.addEventListener("change", () => {
      $("profileUnlistedWarning")?.classList.toggle("hidden", $("profilePostVisibilitySelect").value !== "unlisted");
      editorDirty = true;
      saveLocalDraftSnapshot();
    });
    ["profilePostIndexableCheck", "profilePostPinnedCheck"].forEach((id) => {
      $(id)?.addEventListener("change", () => {
        editorDirty = true;
        saveLocalDraftSnapshot();
      });
    });

    $("profileSaveDraftBtn")?.addEventListener("click", () => void saveEditorDraft({ silent: false }));
    $("profilePublishPostBtn")?.addEventListener("click", async () => {
      try {
        await publishCurrentEditorPost();
      } catch (error) {
        setSyncBanner(error?.message || ui("p50.saveFailed"), "error", true);
        showToast(error?.message || ui("p50.saveFailed"), { tone: "error" });
      }
    });
    $("profileWithdrawPostBtn")?.addEventListener("click", async () => {
      if (!selectedPostId) return;
      await api(`/api/profile/posts/${encodeURIComponent(selectedPostId)}/withdraw`, {});
      showToast(ui("p50.withdrawnToast"), { tone: "success" });
      $("profileWithdrawPostBtn")?.classList.add("hidden");
      await refreshPosts();
    });
    $("profilePreviewPostBtn")?.addEventListener("click", async () => {
      const saved = await saveEditorDraft({ silent: true });
      if (saved?.slug) await openVisitorPreviewModal(saved.slug);
    });
    $("profileEditorRetrySyncBtn")?.addEventListener("click", () => void saveEditorDraft({ silent: false }));

    window.addEventListener("online", () => {
      if (pendingSyncState && editorDirty && getAccount()?.id) {
        void saveEditorDraft({ silent: true });
      }
    });
    window.addEventListener("beforeunload", (event) => {
      if (editorDirty && !root()?.classList?.contains("hidden")) {
        saveLocalDraftSnapshot();
        event.preventDefault();
        event.returnValue = "";
      }
    });
  }

  return {
    async show(options = {}) {
      bindEvents();
      const acc = getAccount();
      currentAccountId = acc?.id || "";
      setStatusPill(ui("p50.statusLoading"), "info");
      try {
        await refreshOverview();
        await refreshPosts();
        setStatusPill(ui("p50.statusReady"), "success");
        if (options.postId) {
          const res = await apiGet(`/api/profile/posts/${encodeURIComponent(options.postId)}`);
          loadPostIntoEditor(res.post);
        } else if (options.tab) {
          switchTab(options.tab);
        }
      } catch (error) {
        setStatusPill(error?.message || ui("p50.statusDisabled"), "error");
      }
    },
    hide() {
      if (autosaveTimer) {
        clearTimeout(autosaveTimer);
        autosaveTimer = 0;
      }
    },
    accountUpdated() {
      const nextId = getAccount()?.id || "";
      if (currentAccountId && currentAccountId !== nextId) {
        clearAccountProfileDrafts(currentAccountId);
      }
      currentAccountId = nextId;
    },
    clearAccountCache() {
      if (currentAccountId) clearAccountProfileDrafts(currentAccountId);
      $('profileCaseControls')?.remove();
      $('profilePostsList')?.replaceChildren();
      overview = null;
      posts = [];
      selectedPostId = "";
      editorDirty = false;
      currentAccountId = "";
    },
  };
}

export function createPublicProfileReaderController({ api, apiGet, getAccount, navigate, openModal, closeModal }) {
  let currentRoute = null;
  document.addEventListener("aeris-language-change", () => {
    const copy = $("copyStudyText");
    const save = $("saveStudyDraft");
    if (copy) copy.textContent = ui("p50.copyStudy");
    if (save) save.textContent = save.disabled ? ui("p50.studySaved") : ui("p50.saveStudy");
    for (const label of document.querySelectorAll("[data-study-label]")) {
      label.textContent = studyLabel(label.dataset.studyLabel);
    }
    const count = document.querySelector("[data-study-count]");
    if (count) count.textContent = ui("p50.termsCount",{n:count.dataset.studyCount});
  });

  function renderProfileHeader(profile, handle) {
    const base = `/u/${encodeURIComponent(handle)}`;
    const isOwner = Boolean(getAccount()?.id);
    const avatar = profile.avatar_url
      ? `<img class="pub-profile-avatar" src="${escapeHtml(profile.avatar_url)}" alt="${escapeHtml(profile.display_name || handle)}" />`
      : `<span class="pub-profile-avatar-fallback" aria-hidden="true">${escapeHtml((profile.display_name || handle).slice(0, 1).toUpperCase())}</span>`;
    const cover = profile.cover_url
      ? `<div class="pub-profile-cover"><img src="${escapeHtml(profile.cover_url)}" alt="" /></div>`
      : "";
    const links = [
      profile.website_url ? `<a class="pub-profile-link" href="${escapeHtml(profile.website_url)}" target="_blank" rel="noopener noreferrer nofollow ugc">${escapeHtml(profile.website_url)}</a>` : "",
      ...(profile.social_links || []).map((s) => `<a class="pub-profile-link" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer nofollow ugc">${escapeHtml(s.label)}</a>`),
      profile.show_rss ? `<a class="pub-profile-link" href="${escapeHtml(base)}/rss.xml">RSS</a>` : "",
    ].filter(Boolean).join("");
    return `${cover}
    <header class="pub-profile-hero">
      <div class="pub-profile-identity">
        ${avatar}
        <div>
          <p class="pub-profile-handle">@${escapeHtml(handle)}</p>
          <h1>${escapeHtml(profile.display_name || handle)}</h1>
          ${profile.bio ? `<p class="pub-profile-bio">${escapeHtml(profile.bio)}</p>` : ""}
        </div>
      </div>
      <div class="pub-profile-actions">
        <nav class="pub-profile-nav" aria-label="${escapeHtml(ui("p50.authorNavAria"))}">
          <a href="${escapeHtml(base)}" data-pub-link="${escapeHtml(base)}">${escapeHtml(ui("p50.backProfile"))}</a>
          <a href="${escapeHtml(base)}/blog" data-pub-link="${escapeHtml(base)}/blog">${escapeHtml(ui("p50.allPosts"))}</a>
          ${links}
        </nav>
        <div class="action-row">
          <button type="button" class="button-ghost" data-pub-copy-url="${escapeHtml(location.origin + location.pathname)}">${escapeHtml(ui("p50.copyLink"))}</button>
          <button type="button" class="button-ghost" data-pub-report="profile" data-pub-handle="${escapeHtml(handle)}">${escapeHtml(ui("p50.reportBtn"))}</button>
          ${isOwner ? `<button type="button" class="button-secondary" data-pub-link="/profile">${escapeHtml(ui("p50.manageInStudio"))}</button>` : ""}
        </div>
      </div>
    </header>`;
  }

  function bindInteractiveEvents(container) {
    container.querySelectorAll("[data-pub-link]").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(el.dataset.pubLink || el.getAttribute("href") || "/");
      });
    });
    container.querySelectorAll("[data-pub-copy-url]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await writeClipboardText(btn.dataset.pubCopyUrl || location.href);
        showToast(ui("p50.copiedLink"), { tone: "success" });
      });
    });
    container.querySelectorAll("[data-pub-report]").forEach((btn) => {
      btn.addEventListener("click", () => {
        for (const option of $("publicReportReason").options) {
          if (Object.hasOwn(profileCopy,option.value)) option.textContent = translate(profileCopy,option.value);
        }
        $("publicReportTargetType").value = btn.dataset.pubReport || "profile";
        $("publicReportHandle").value = btn.dataset.pubHandle || "";
        $("publicReportSlug").value = btn.dataset.pubSlug || "";
        $("publicReportDetails").value = "";
        openModal?.("publicReportModal", btn);
      });
    });
  }

  const reportForm = $("publicReportForm");
  if (reportForm && !reportForm.dataset.bound) {
    reportForm.dataset.bound = "1";
    reportForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const result = await api("/api/public/reports", {
          target_type: $("publicReportTargetType").value,
          handle: $("publicReportHandle").value,
          slug: $("publicReportSlug").value,
          reason: $("publicReportReason").value,
          details: $("publicReportDetails").value,
        });
        closeModal?.("publicReportModal", true);
        showToast(result.review === "closed" ? ui("p50.clearReport") : result.review === "manual" ? ui("p50.humanReport") : ui("p50.reportDone"), { tone: "success" });
      } catch (error) {
        showToast(error?.message || ui("p50.reportFailed"), { tone: "error" });
      }
    });
  }

  return {
    async show(route) {
      currentRoute = route;
      const pageEl = $("publicProfilePage");
      if (!pageEl) return;
      try {
        if (route.mode === "post") {
          const data = await apiGet(`/api/public/u/${encodeURIComponent(route.handle)}/posts/${encodeURIComponent(route.slug)}`);
          if (data.redirected) {
            navigate(`/u/${encodeURIComponent(data.target_handle)}/blog/${encodeURIComponent(data.slug || route.slug)}`, true);
            return;
          }
          const md = await loadMarkdown();
          const { profile, post } = data;
          const study = data.study_materials && post.visibility === "public" && studyLabel(post.category);
          const pairs = study && post.category === "aeris-word-list" ? md.studyPairs(post.content_md) : null;
          const rendered = md.renderSafeMarkdown(post.content_md || "");
          const definitions = pairs && `<dl class="study-definitions">${pairs.map(([term, meaning]) =>
            `<div><dt>${escapeHtml(term)}</dt><dd>${escapeHtml(meaning)}</dd></div>`).join("")}</dl>`;
          const showSummary = post.summary && (!study || post.summary !== md.extractMarkdownPlainSummary(post.content_md, 200));
          const toc = rendered.headings.length >= 2
            ? `<nav class="pub-article-toc" aria-label="${escapeHtml(ui("p50.tocHeading"))}"><strong>${escapeHtml(ui("p50.tocHeading"))}</strong><ul>${rendered.headings.map((h) => `<li data-level="${h.level}"><a href="#${escapeHtml(h.id)}">${escapeHtml(h.text)}</a></li>`).join("")}</ul></nav>`
            : "";
          pageEl.innerHTML = `<div class="pub-reader-shell">
            <nav class="pub-article-crumb" aria-label="${escapeHtml(ui("p50.articleNavAria"))}">
              <a href="/u/${escapeHtml(profile.handle)}" data-pub-link="/u/${escapeHtml(profile.handle)}">@${escapeHtml(profile.handle)}</a>
              <span aria-hidden="true">/</span>
              <a href="/u/${escapeHtml(profile.handle)}/blog" data-pub-link="/u/${escapeHtml(profile.handle)}/blog">Blog</a>
              <span class="pub-crumb-spacer"></span>
              <button type="button" class="button-ghost" data-pub-copy-url="${escapeHtml(location.origin + location.pathname)}">${escapeHtml(ui("p50.copyLink"))}</button>
              <button type="button" class="button-ghost" data-pub-report="post" data-pub-handle="${escapeHtml(profile.handle)}" data-pub-slug="${escapeHtml(post.slug)}">${escapeHtml(ui("p50.reportBtn"))}</button>
            </nav>
            <article class="pub-article">
              <header class="pub-article-header">
                <div class="pub-post-meta">
                  ${post.visibility === "unlisted" ? `<span class="pub-unlisted-badge">${escapeHtml(ui("p50.visUnlistedShort"))}</span>` : ""}
                  ${post.category ? `<span${study ? ` data-study-label="${escapeHtml(post.category)}"` : ""}>${escapeHtml((data.study_materials && studyLabel(post.category)) || post.category)}</span>` : ""}
                  <time datetime="${escapeHtml(post.published_at)}">${escapeHtml(String(post.published_at || "").slice(0, 10))}</time>
                  <span${pairs ? ` data-study-count="${pairs.length}"` : ""}>${escapeHtml(pairs ? ui("p50.termsCount", {n:pairs.length}) : ui("p50.wordsRead", { words: post.word_count || 0, min: post.reading_minutes || 1 }))}</span>
                </div>
                <h1>${escapeHtml(post.title)}</h1>
                ${showSummary ? `<p class="pub-article-lead">${escapeHtml(post.summary)}</p>` : ""}
              </header>
              ${post.cover_url ? `<figure class="pub-article-cover"><img src="${escapeHtml(post.cover_url)}" alt="${escapeHtml(post.title)}" /></figure>` : ""}
              ${study
                ? `<div class="study-material-picker">
                  <button type="button" class="button-secondary" id="copyStudyText">${escapeHtml(ui("p50.copyStudy"))}</button>
                  ${getAccount?.()?.id ? `<button type="button" class="button-ghost" id="saveStudyDraft">${escapeHtml(ui("p50.saveStudy"))}</button>` : ""}
                </div>` : ""}
              ${toc}
              <div class="pub-article-body">${definitions || rendered.html}</div>
              ${post.tags?.length ? `<div class="pub-article-tags">${post.tags.map((tg) => `<span>#${escapeHtml(tg)}</span>`).join(" ")}</div>` : ""}
            </article>
          </div>`;
          document.title = `${post.title} — ${profile.display_name || profile.handle} · Aeris`;
          bindInteractiveEvents(pageEl);
          $("copyStudyText")?.addEventListener("click", async () => {
            const text = pairs ? pairs.map(row => row.join(" — ")).join("\n")
              : pageEl.querySelector(".pub-article-body").innerText;
            const copied = await writeClipboardText(text).catch(() => false);
            showToast(copied ? ui("p50.studyCopied") : ui("p50.copyFallback"), {tone:copied?"success":"error"});
          });
          const save = $("saveStudyDraft");
          if (save) {
            const key = "copy_" + crypto.randomUUID();
            const accountId = getAccount().id;
            save.addEventListener("click", async () => {
              if (save.disabled || accountId !== getAccount()?.id) return;
              save.disabled=true;
              try {
                const source={handle:profile.handle,slug:post.slug,updated_at:post.updated_at,version_token:post.version_token};
                const preview=await api('/api/profile/copy-preview',source);
                if(!save.isConnected||accountId!==getAccount()?.id)return;
                if(!preview.recipient.can_copy){
                  save.disabled=false;
                  showToast(ui('p50.capacityNeeded'),{tone:'error'});return;
                }
                const media=preview.media;
                const include=preview.recipient.can_copy_media && media.copyable_count>0 && !media.blocked.length &&
                  window.confirm(ui('p50.mediaConsent',{bytes:formatBytes(media.required_bytes)}));
                if(!window.confirm(ui(include?'p50.copyWithMedia':'p50.confirmStudy')+'\n'+post.title)){
                  save.disabled=false;return;
                }
                await api("/api/profile/posts", {copy_public:{...source,copy_media:include}},
                  {headers:{"X-Idempotency-Key":key}});
                if (save.isConnected && accountId === getAccount()?.id) save.textContent = ui("p50.studySaved");
              } catch (error) {
                if (!save.isConnected || accountId !== getAccount()?.id) return;
                save.disabled = false;
                showToast(ui(error.code==="study_source_changed"?"p50.studyChanged":"p50.studyFailed"), {tone:"error"});
              }
            });
          }
          return;
        }

        const params = new URLSearchParams();
        if (route.q) params.set("q", route.q);
        if (route.category) params.set("category", route.category);
        if (route.tag) params.set("tag", route.tag);
        const qs = params.toString();
        const data = await apiGet(`/api/public/u/${encodeURIComponent(route.handle)}${route.mode === "blog" ? "/posts" : ""}${qs ? `?${qs}` : ""}`);
        if (data.redirected) {
          navigate(`/u/${encodeURIComponent(data.target_handle)}${route.mode === "blog" ? "/blog" : ""}`, true);
          return;
        }
        const { profile, posts = [], categories = [] } = data;
        const handle = profile.handle;
        const searchBar = route.mode === "blog"
          ? `<div class="pub-blog-filters">
              <input id="pubBlogSearchInput" type="search" value="${escapeHtml(route.q || "")}" placeholder="${escapeHtml(ui("p50.searchPostsPlaceholder"))}" aria-label="${escapeHtml(ui("p50.searchPostsAria"))}" />
              <select id="pubBlogCategorySelect" aria-label="${escapeHtml(ui("p50.filterCategoryAria"))}">
                <option value="">${escapeHtml(ui("p50.allCategories"))}</option>
                ${categories.map((c) => `<option value="${escapeHtml(c)}"${data.study_materials && studyLabel(c) ? ` data-study-label="${escapeHtml(c)}"` : ""}${route.category === c ? " selected" : ""}>${escapeHtml((data.study_materials && studyLabel(c)) || c)}</option>`).join("")}
              </select>
            </div>`
          : "";
        const listHtml = posts.length
          ? `<div class="pub-post-list">${posts.map((p) => `<article class="pub-post-item${p.is_pinned ? " is-pinned" : ""}">
              <div class="pub-post-meta">
                ${p.is_pinned ? `<span class="pub-pin-badge">${escapeHtml(ui("p50.pinnedBadge"))}</span>` : ""}
                ${p.category ? `<span${data.study_materials && studyLabel(p.category) ? ` data-study-label="${escapeHtml(p.category)}"` : ""}>${escapeHtml((data.study_materials && studyLabel(p.category)) || p.category)}</span>` : ""}
                <time datetime="${escapeHtml(p.published_at)}">${escapeHtml(String(p.published_at || "").slice(0, 10))}</time>
                <span>${escapeHtml(ui("p50.wordsRead", { words: p.word_count || 0, min: p.reading_minutes || 1 }))}</span>
              </div>
              <h2><a href="${escapeHtml(p.url)}" data-pub-link="${escapeHtml(p.url)}">${escapeHtml(p.title)}</a></h2>
              ${p.summary ? `<p class="pub-post-summary">${escapeHtml(p.summary)}</p>` : ""}
              ${p.tags?.length ? `<div class="pub-post-tags">${p.tags.map((tg) => `<span>#${escapeHtml(tg)}</span>`).join(" ")}</div>` : ""}
            </article>`).join("")}</div>`
          : `<p class="pub-empty">${escapeHtml(ui("p50.noPublicPosts"))}</p>`;

        pageEl.innerHTML = `<div class="pub-reader-shell">
          ${renderProfileHeader(profile, handle)}
          <section class="pub-posts-section">
            <div class="pub-section-head">
              <h2>${escapeHtml(route.mode === "blog" ? ui("p50.allPosts") : ui("p50.publicPosts"))}</h2>
              ${route.mode === "profile" ? `<a href="/u/${escapeHtml(handle)}/blog" data-pub-link="/u/${escapeHtml(handle)}/blog">${escapeHtml(ui("p50.viewAllPosts"))}</a>` : ""}
            </div>
            ${data.study_materials?`<form id="publicStudySearch" class="pub-blog-filters">
              <input type="search" required maxlength="100" name="q" aria-label="${escapeHtml(ui('p50.discover'))}" placeholder="${escapeHtml(ui('p50.discover'))}">
              <button type="submit" class="button-secondary">${escapeHtml(ui('p50.discover'))}</button></form>
              <div id="publicStudyResults" class="pub-post-list" role="status"></div>`:''}
            ${searchBar}
            ${listHtml}
          </section>
        </div>`;
        document.title = route.mode === "blog"
          ? `${profile.display_name || handle} Blog · Aeris`
          : `${profile.display_name || handle} (@${handle}) · Aeris`;
        bindInteractiveEvents(pageEl);
        $('publicStudySearch')?.addEventListener('submit',async event=>{
          event.preventDefault();
          const form=event.currentTarget,out=$('publicStudyResults'),button=form.querySelector('button');
          if(button.disabled)return;
          const query=form.elements.q.value.trim();
          if(!query)return;
          button.disabled=true;
          try{
            const {items}=await apiGet('/api/public/search?q='+encodeURIComponent(query));
            out.replaceChildren();
            for(const item of items){
              const a=document.createElement('a');a.className='pub-post-item';
              a.href='/u/'+encodeURIComponent(item.author.handle)+'/blog/'+encodeURIComponent(item.slug);
              a.textContent=item.title+' · @'+item.author.handle;out.append(a);
            }
            if(!items.length)out.textContent=ui('p50.emptyResults');
          }catch(e){out.textContent=e.message||ui('p50.studyFailed');}
          finally{button.disabled=false;}
        });
        if (route.mode === "blog") {
          const rerun = () => {
            void this.show({
              ...currentRoute,
              q: $("pubBlogSearchInput")?.value?.trim() || "",
              category: $("pubBlogCategorySelect")?.value || "",
            });
          };
          $("pubBlogSearchInput")?.addEventListener("change", rerun);
          $("pubBlogCategorySelect")?.addEventListener("change", rerun);
        }
      } catch (error) {
        pageEl.innerHTML = `<div class="pub-reader-shell pub-empty-state"><h1>${escapeHtml(ui("p50.notFoundTitle"))}</h1><p>${escapeHtml(error?.message || ui("p50.notFoundBody"))}</p><p><a href="/" data-pub-link="/">${escapeHtml(ui("p50.backHome"))}</a></p></div>`;
        bindInteractiveEvents(pageEl);
      }
    },
    hide() {},
  };
}

export async function loadPublicContentModeration({ api, apiGet }) {
  const listEl = $("adminPublicContentList");
  const auditEl = $("adminPublicContentAuditList");
  if (!listEl) return;
  listEl.innerHTML = `<p class="meta-line">${escapeHtml(ui("p50.adminLoading"))}</p>`;
  try {
    const data = await apiGet("/api/admin/public-content/reports");
    const reports = data.reports || [];
    listEl.innerHTML = reports.length
      ? reports.map((r) => `
          <article class="admin-user-row">
            <div>
              <strong>${escapeHtml(r.target_type === "post" ? (r.post_title || r.target_id) : `@${r.profile_handle || r.target_id}`)}</strong>
              ${data.study_materials && r.resolved_by==="task78.v1" ? `<small class="meta-line">${escapeHtml(ui("p50.autoClosed"))}</small>` : ""}
              ${data.study_materials && r.profile_is_public && (r.target_type==="profile" || r.post_slug)
                ? `<a href="/u/${encodeURIComponent(r.profile_handle)}${r.post_slug?"/blog/"+encodeURIComponent(r.post_slug):""}" target="_blank" rel="noopener noreferrer">${escapeHtml(ui("p50.inspectPublic"))}</a>` : ""}
              <small class="meta-line">${escapeHtml(ui("p50.adminMetaLine", { reason: Object.hasOwn(profileCopy,r.reason)?translate(profileCopy,r.reason):r.reason, status: Object.hasOwn(profileCopy,r.status)?translate(profileCopy,r.status):r.status, details: r.details || ui("p50.adminNoDetails") }))}</small>
            </div>
            <div class="action-row">
              ${r.target_type === "post"
                ? `<button type="button" class="button-secondary" data-pub-mod="takedown_post" data-target="${escapeHtml(r.target_id)}" data-report="${escapeHtml(r.id)}">${escapeHtml(ui("p50.adminTakedownPost"))}</button>
                   <button type="button" class="button-ghost" data-pub-mod="restore_post" data-target="${escapeHtml(r.target_id)}" data-report="${escapeHtml(r.id)}">${escapeHtml(ui("p50.adminRestorePost"))}</button>`
                : `<button type="button" class="button-secondary" data-pub-mod="takedown_profile" data-target="${escapeHtml(r.profile_handle || r.target_id)}" data-report="${escapeHtml(r.id)}">${escapeHtml(ui("p50.adminTakedownProfile"))}</button>
                   <button type="button" class="button-ghost" data-pub-mod="restore_profile" data-target="${escapeHtml(r.profile_handle || r.target_id)}" data-report="${escapeHtml(r.id)}">${escapeHtml(ui("p50.adminRestoreProfile"))}</button>`}
              <button type="button" class="button-ghost" data-pub-mod="dismiss_report" data-target="${escapeHtml(r.target_id)}" data-report="${escapeHtml(r.id)}">${escapeHtml(ui("p50.adminDismissReport"))}</button>
            </div>
          </article>
        `).join("")
      : `<p class="meta-line">${escapeHtml(ui("p50.adminEmptyReports"))}</p>`;
    if(data.study_materials){
      for(const [i,r] of reports.entries()){
        const row=listEl.children[i],actions=row.querySelector('.action-row');
        const status=document.createElement('small');status.textContent=[r.screen_verdict,r.screen_rule].filter(Boolean).join(' · ');
        row.firstElementChild.append(status);
        const b=document.createElement('button');b.type='button';b.className='button-secondary';
        b.textContent=ui(r.status==='open'?'p50.resolve':'p50.reopen');
        b.dataset.pubMod=r.status==='open'?'resolve_report':'reopen_report';b.dataset.target=r.target_id;b.dataset.report=r.id;
        actions.append(b);
      }
      for(const a of data.appeals||[]){
        const row=document.createElement('article');row.className='admin-user-row';
        const p=document.createElement('p');p.textContent=[a.profile_handle,a.post_title,a.reason,a.correction_note,a.review_note].filter(Boolean).join(' · ');row.append(p);
        if(a.status==='open')for(const [key,action] of [['allowAppeal','approve_appeal'],['rejectAppeal','reject_appeal']]){
          const b=document.createElement('button');b.type='button';b.className='button-secondary';b.textContent=ui('p50.'+key);b.dataset.pubMod=action;b.dataset.target=a.id;row.append(b);
        }
        listEl.prepend(row);
      }
    }
    if (auditEl) {
      auditEl.innerHTML = (data.audits || []).map((a) => `
        <div class="meta-line">${escapeHtml(a.created_at)} · ${escapeHtml(a.action)} · ${escapeHtml(a.target_type)}:${escapeHtml(a.target_id)}</div>
      `).join("") || `<p class="meta-line">${escapeHtml(ui("p50.adminEmptyAudits"))}</p>`;
    }
    if (!listEl.dataset.bound) {
      listEl.dataset.bound = "1";
      listEl.addEventListener("click", async (e) => {
        const btn = e.target?.closest?.("[data-pub-mod]");
        if (!btn) return;
        const reason = window.prompt(ui("p50.adminReasonPrompt"), ui("p50.adminReasonDefault"));
        if (!reason || !reason.trim()) return;
        try {
          await api("/api/admin/public-content/moderate", {
            action: btn.dataset.pubMod,
            target_id: btn.dataset.target,
            report_id: btn.dataset.report,
            reason: reason.trim(),
          });
          showToast(ui("p50.adminActionDone"), { tone: "success" });
          await loadPublicContentModeration({ api, apiGet });
        } catch (error) {
          showToast(error?.message || ui("p50.adminActionFailed"), { tone: "error" });
        }
      });
    }
  } catch (error) {
    listEl.innerHTML = `<p class="meta-line">${escapeHtml(error?.message || ui("p50.adminActionFailed"))}</p>`;
  }
}
