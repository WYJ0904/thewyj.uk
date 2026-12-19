import { translate, formatDateTime, formatRelative } from '../core/locale.js?release=20261219-aeris-commerce-integration';
import { t as commonText } from '../core/i18n.js?release=20261219-aeris-commerce-integration';
export const clipUICopy = {
  'browser': ["浏览器","Browser","ブラウザー"],
  'mobileBrowser': ["手机浏览器","Mobile browser","モバイルブラウザー"],
  'earlier': ["更早","Earlier","以前"],
  'yesterday': ["昨天","Yesterday","昨日"],
  'now': ["刚刚","Just now","たった今"],
  'png': ["PNG 转换失败","Couldn’t convert to PNG.","PNG への変換に失敗しました"],
  'receipt': ["已在 {count} 台接收设备复制","Copied on {count} receiving devices","受信した{count}台でコピー済み"],
  'draft': ["云剪贴板草稿","Clipboard draft","クリップボードの下書き"],
  'localImage': ["待发送的本机图片","Local image ready to send","送信待ちの端末内画像"],
  'localDraft': ["本机草稿","Local draft","端末内の下書き"],
  'selected': ["图片 {name} ({size})","Image: {name} ({size})","画像：{name}（{size}）"],
  'size': ["{count} 字 · {size} / 100 KB","Characters: {count} · {size} / 100 KB","{count}文字・{size} / 100 KB"],
  'private_key': ["私钥内容","private key","秘密鍵"],
  'api_key': ["API Key / 访问令牌","API key or access token","API キー・アクセストークン"],
  'bearer_token': ["Bearer 凭据","bearer token","Bearer トークン"],
  'credential': ["密码或凭据字段","password or credentials","パスワードや認証情報"],
  'recovery_code': ["一次性恢复码","one-time recovery code","使い捨てリカバリーコード"],
  'otp_code': ["短信或双重验证验证码","SMS or two-factor code","SMS・2要素認証コード"],
  'sensitive': ["检测到疑似{type}，已暂停自动预览与默认上传。若确认需要跨设备同步，请点击下方「确认仍要发送」。","Possible {type} detected. Automatic preview and default upload paused. To sync across devices, choose Send anyway below.","{type}の可能性があるため、自動プレビューとアップロードを一時停止しました。端末間で同期する場合は「このまま送信」を選んでください。"],
  'hide': ["隐藏输入","Hide input","入力を隠す"],
  'types': ["仅支持 PNG、JPEG、WebP 或 GIF 图片格式。","Only PNG, JPEG, WebP and GIF are supported.","PNG、JPEG、WebP、GIF の画像のみ利用できます。"],
  'maxSize': ["图片大小需在 1 B 到 10 MB 之间。","Choose an image from 1 B to 10 MB.","1 B～10 MB の画像を選択してください。"],
  'pinned': ["已收藏置顶","Pinned in favorites","お気に入りに固定済み"],
  'waiting': ["等待上传","Waiting to upload","アップロード待ち"],
  'syncing': ["正在同步","Syncing","同期中"],
  'synced': ["已同步至云端","Synced to cloud","クラウドに同期済み"],
  'mask': ["••••••••（敏感内容已隐藏）","•••••••• (sensitive content hidden)","••••••••（機密情報は非表示）"],
  'imageItem': ["图片记录","Image item","画像の履歴"],
  'authorization': ["无法获取图片下载授权","Couldn’t authorize image download.","画像ダウンロードの許可を取得できません"],
  'loadError': ["图片读取失败 ({status})","Couldn’t load image ({status})","画像を読み込めません（{status}）"],
  'masked': [" · 敏感已隐藏"," · Sensitive content hidden","・機密情報は非表示"],
  'warning': ["该记录包含疑似敏感内容（{reason}），默认隐藏以防旁窥或误泄露。","This item may contain sensitive information ({reason}). It is hidden by default to prevent accidental disclosure.","機密情報（{reason}）が含まれる可能性があるため、のぞき見や誤った開示を防ぐ目的で非表示にしています。"],
  'reveal': ["显示原内容","Show original","原文を表示"],
  'loading': ["正在加载图片预览…","Loading the image through private access…","非公開の経路で画像プレビューを読み込み中…"],
  'imageAlt': ["云剪贴板图片","Cloud clipboard image","クラウドクリップボードの画像"],
  'imageFailed': ["图片加载失败，可稍后重试。","Couldn’t load the image. Try again later.","画像を読み込めませんでした。しばらくしてからお試しください。"],
  'linkHint': ["Aeris 不会自动访问您保存的链接，仅在您主动点击「打开链接」时跳转。","Aeris visits saved links only when you select Open link.","保存したリンクには「リンクを開く」を選んだときだけアクセスします。"],
  'external': ["外部链接","External link","外部リンク"],
  'received': ["已收到","Received","受信済み"],
  'noReceipts': ["暂无其他设备确认回执（仅在目标设备实际获取或复制时更新）","No receipts from other devices. Receipts update only when a device fetches or copies the item.","他の端末の受信確認はありません。実際に取得またはコピーされたときだけ更新されます"],
  'source': ["来源设备","Source device","送信元端末"],
  'unknown': ["未知设备","Unknown device","不明な端末"],
  'status': ["同步状态","Sync status","同期状態"],
  'offline': ["等待上传（本地离线队列）","Waiting to upload (offline queue)","アップロード待ち（端末のオフラインキュー）"],
  'retry': ["同步失败，可在恢复中心重试","Sync failed. Retry in the recovery center.","同期できません。復旧画面から再試行してください"],
  'receipts': ["设备回执","Device receipts","端末の受信確認"],
  'contentSize': ["内容规模","Content size","データ量"],
  'characters': ["{count} 字符 · {size}","Characters: {count} · {size}","{count}文字・{size}"],
  'expires': ["有效期至","Expires","有効期限"],
  'longLife': ["90 天内有效","Valid for 90 days","90日間有効"],
  'shortLife': ["14 天内有效","Valid for 14 days","14日間有効"],
  'noSensitive': ["无法读取敏感内容","Can’t read sensitive content.","機密情報を読み取れません"],
  'localDevice': ["本机（等待联网）","This device (offline)","この端末（接続待ち）"],
  'devices': ["已同步 · {count} 台已授权设备","Synced · Authorized devices: {count}","同期済み・許可済み端末{count}台"],
  'cached': ["离线模式 · 仅展示本机缓存","Offline · Showing only cached items","オフライン・端末のキャッシュのみ表示"],
  'progress': ["正在同步…","Syncing…","同期中…"],
  'disabled': ["当前设备剪贴板同步已关闭","Clipboard sync is off for this device","この端末のクリップボード同期はオフです"],
  'unavailable': ["云端暂不可达 · 已显示本机缓存","Cloud unavailable · Showing cached items","クラウドに接続できないためキャッシュを表示しています"],
  'initError': ["图片上传会话初始化失败","Couldn’t start the image upload.","画像のアップロードを開始できませんでした"],
  'uploadError': ["图片上传失败 ({status})","Upload failed ({status})","画像のアップロードに失敗しました（{status}）"],
  'offlineImage': ["离线状态下暂不支持上传图片，请联网后重试；纯文本或链接可加入离线发送队列。","Reconnect to upload images. Text and links can be queued offline.","画像はオンラインでアップロードしてください。テキストとリンクはオフラインでも送信待ちに追加できます。"],
  'confirmHint': ["检测到疑似{type}，请点击上方「确认仍要发送」按钮后再上传。","Possible {type} detected. Choose Send anyway before uploading.","{type}の可能性があります。「このまま送信」を選んでからアップロードしてください。"],
  'uploading': ["正在上传图片至私有存储…","Uploading image to private storage…","非公開ストレージに画像をアップロード中…"],
  'uploaded': ["图片已安全同步至云剪贴板","Image securely synced to cloud clipboard","画像をクラウドクリップボードに安全に同期しました"],
  'queued': ["当前离线：内容已加入安全发送队列，恢复联网后自动同步。","Offline. Queued securely for automatic sync when you reconnect.","オフラインです。安全な送信キューに追加し、再接続時に自動で同期します。"],
  'wait': ["等待联网上传","Waiting for a connection to upload","接続後にアップロード"],
  'sent': ["已发送至云剪贴板","Sent to cloud clipboard","クラウドクリップボードに送信しました"],
  'serverWarning': ["服务端检测到疑似敏感凭据，请在上方明确确认后再发送。","The server detected possible credentials. Confirm above before sending.","サーバーが認証情報の可能性を検出しました。上で確認してから送信してください。"],
  'queueFallback': ["网络暂不可达：已暂存到待提交队列，恢复后自动上传。","Network unavailable. Queued for automatic upload when you reconnect.","接続できません。送信待ちに保存し、復旧後に自動でアップロードします。"],
  'sendError': ["发送失败，请稍后重试。","Couldn’t send. Try again later.","送信に失敗しました。しばらくしてから再試行してください。"],
  'nativeHint': ["提示：在 Android App 中也可点击「打开原生读取/分享」直接读取剪贴板或从其他应用分享。","On Android, open the native clipboard panel to read the clipboard or share from another app.","Android アプリでは専用パネルからクリップボードを読み取るか、他のアプリから共有できます。"],
  'unsupported': ["当前浏览器上下文不支持 Clipboard API 读取，请直接在输入框粘贴（Ctrl+V / 长按粘贴）或选择图片上传。","This browser can’t read the clipboard here. Paste with Ctrl+V or a long press, or choose an image.","ここではクリップボードを読み取れません。Ctrl+V や長押しで貼り付けるか、画像を選択してください。"],
  'readImage': ["已读取剪贴板图片，预览确认后点击「发送到云剪贴板」。","Clipboard image loaded. Check the preview and select Send to cloud clipboard.","画像を読み込みました。プレビューを確認して「クラウドクリップボードに送信」を選択してください。"],
  'readText': ["已读取本机剪贴板文本，请检查后发送。","Clipboard text loaded. Review before sending.","端末のテキストを読み取りました。送信前に確認してください。"],
  'empty': ["本机剪贴板为空，或仅包含当前浏览器不可读取的格式。","The clipboard is empty or contains only unsupported formats.","クリップボードが空か、このブラウザで読めない形式です。"],
  'paste': ["当前浏览器不支持读取剪贴板，请直接粘贴（Ctrl+V）或上传图片。","This browser can’t read the clipboard. Paste with Ctrl+V or upload an image.","クリップボードを読み取れません。Ctrl+V で貼り付けるか画像をアップロードしてください。"],
  'denied': ["浏览器未授权读取剪贴板（例如权限被拒或嵌入式浏览器限制），请直接在下方输入框粘贴或选择图片。","Clipboard access is blocked by permissions or browser restrictions. Paste below or choose an image.","権限やブラウザの制限により読み取れません。下に貼り付けるか、画像を選んでください。"],
  'copied': ["已复制到本机剪贴板","Copied to this device","端末のクリップボードにコピーしました"],
  'deniedWrite': ["浏览器拒绝写入剪贴板，请手动选中文本复制","Browser blocked copying. Select the text and copy manually.","ブラウザがコピーを拒否しました。手動で選択してコピーしてください"],
  'copiedImage': ["图片已复制","Image copied","画像をコピーしました"],
  'copiedLocalImage': ["图片已复制到本机剪贴板","Image copied to this device","端末のクリップボードに画像をコピーしました"],
  'saveImage': ["当前浏览器不支持复制图片，请点击「下载图片」保存","Image copying isn’t supported. Download the image to save it.","画像をコピーできません。ダウンロードして保存してください"],
  'downloadError': ["下载图片失败","Couldn’t download image","画像のダウンロードに失敗しました"],
  'extended': ["已收藏并延长保留期限","Added to favorites and retention extended","お気に入りに追加し、保存期間を延長しました"],
  'removed': ["已取消收藏","Removed from favorites","お気に入りから削除しました"],
  'favoriteError': ["收藏操作失败","Couldn’t update favorites","お気に入りを更新できませんでした"],
  'unqueued': ["已移出离线待发送队列","Removed from offline queue","オフラインの送信待ちから削除しました"],
  'recall': ["撤回云剪贴板记录","Recall clipboard item","クリップボードの項目を取り消す"],
  'delete': ["删除云剪贴板记录","Delete clipboard item","クリップボードの項目を削除"],
  'recallWarning': ["撤回后，其他设备将无法再从 Aeris 获取此记录及图片附件；但若其他设备已手动复制或下载到本机，无法远程删除其本机副本。","After recall, other devices can’t retrieve this item or its images from Aeris. Copies already saved or downloaded on other devices can’t be deleted remotely.","取り消すと他の端末からこの項目や画像を取得できなくなります。すでにコピー・ダウンロードされた内容は遠隔削除できません。"],
  'deleteWarning': ["确认删除该记录？删除后将写入防复活墓碑并清理关联图片存储。","Delete this item? A deletion marker will prevent it from returning and associated images will be removed.","この項目を削除しますか？復活を防ぐ削除マーカーを記録し、関連画像を削除します。"],
  'recalled': ["已撤回记录并清理云端内容","Item recalled and cloud content removed","取り消してクラウドの内容を削除しました"],
  'deleted': ["已删除记录","Item deleted","削除しました"],
  'failed': ["操作失败","Action failed","操作に失敗しました"],
  'clear': ["清空普通剪贴板历史","Clear non-favorite history","お気に入り以外の履歴を消去"],
  'clearHint': ["将删除所有未收藏的云剪贴板记录并清理关联图片，收藏置顶记录将保留。此操作不可撤销。","Delete all cloud clipboard items and images except favorites. Pinned favorites stay. This can’t be undone.","お気に入り以外の履歴と関連画像をすべて削除し、固定したお気に入りは保持します。元に戻せません。"],
  'cleared': ["已清空 {count} 条普通剪贴板记录","Items cleared: {count}","通常の履歴を{count}件消去しました"],
  'clearFailed': ["清空历史失败","Couldn’t clear history","履歴を消去できませんでした"],
  'noDevices': ["暂无已登录设备信息。","No signed-in device information.","ログイン端末の情報はありません。"],
  'allow': ["允许同步","Allow sync","同期を許可"],
  'quick': ["允许快速写入","Allow quick writes","クイック書き込みを許可"],
  'current': ["当前设备","This device","この端末"],
  'enabled': ["同步已开启","Sync on","同期オン"],
  'paused': ["已暂停","Paused","一時停止中"],
  'session': ["当前会话","Current session","現在のセッション"],
  'enabledDevice': ["已开启该设备的剪贴板同步","Clipboard sync enabled on this device","この端末の同期を有効にしました"],
  'pausedDevice': ["已暂停该设备的剪贴板同步","Clipboard sync paused on this device","この端末の同期を一時停止しました"],
  'updateError': ["更新设备权限失败","Couldn’t update device permissions","端末の権限を更新できませんでした"],
  'writeError': ["更新设备写入设置失败","Couldn’t update write settings","書き込み設定を更新できませんでした"],
};
const ui = (id, params) => id.startsWith('clipUI.')
  ? translate(clipUICopy, id.slice(7), params) : commonText(id,params);
import { escapeHtml, formatLocalDateTime, writeClipboardText } from "../core/ui.js?release=20261219-aeris-commerce-integration";
import { getSafeStorage, safeStorageSet } from "../core/storage.js?release=20261219-aeris-commerce-integration";
import { accountSessionHeaders, isThewyjAndroidApp, queueNativeBridgeNavigation } from "../core/session.js?release=20261219-aeris-commerce-integration";
import {
  cancelFlips,
  setControlFeedbackState,
  showToast,
} from "../core/motion.js?release=20261219-aeris-commerce-integration";
import { reconcileKeyedRows } from "../core/keyed-list.js?release=20261219-aeris-commerce-integration";

export const CLIPBOARD_CACHE_PREFIX = "aerisCloudClipboardCache:v1:";
const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX_TEXT_BYTES = 100 * 1024;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const DRAFT_ID = "clipboard:compose";

const SENSITIVE_PATTERNS = Object.freeze([
  { reason: "private_key", get label() { return ui('clipUI.private_key'); }, pattern: /-----BEGIN\s+(?:RSA\s+|EC\s+|DSA\s+|OPENSSH\s+|PGP\s+)?PRIVATE\s+KEY-----/i },
  { reason: "api_key", get label() { return ui('clipUI.api_key'); }, pattern: /\b(?:sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9_]{24,}|github_pat_[A-Za-z0-9_]{24,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|xox[bpoa]-[A-Za-z0-9-]{16,})\b/ },
  { reason: "bearer_token", get label() { return ui('clipUI.bearer_token'); }, pattern: /\bBearer\s+[A-Za-z0-9._~+/-]{20,}=*/i },
  { reason: "credential_pair", get label() { return ui('clipUI.credential'); }, pattern: /(?:^|[\s;,])(?:[A-Za-z0-9_.-]{0,24}[_-])?(?:password|passwd|passphrase|api[_-]?key|secret[_-]?key|access[_-]?token|refresh[_-]?token|session[_-]?token|cookie|authorization)\s*[:=]\s*\S{6,}/i },
  { reason: "recovery_code", get label() { return ui('clipUI.recovery_code'); }, pattern: /(?:[A-Z2-7]{4,8}-[A-Z2-7]{4,8}(?:\s+|\n|$)){3,}/ },
  {
    reason: "otp_code",
    get label() { return ui('clipUI.otp_code'); },
    pattern: /(?:验证码|校验码|动态码|安全码|一次性密码|verification\s*code|one[-\s]?time\s*(?:code|password|pin)|passcode|2fa|mfa|otp)[^\n]{0,40}?\b\d{4,8}\b|\b\d{4,8}\b[^\n]{0,24}?(?:验证码|校验码|动态码|verification\s*code|one[-\s]?time|passcode|2fa|otp)/i,
  },
]);

export function detectSensitiveInput(text) {
  const source = String(text || "");
  if (!source) return { sensitive: false, reason: "", label: "" };
  for (const rule of SENSITIVE_PATTERNS) {
    if (rule.pattern.test(source)) {
      return { sensitive: true, reason: rule.reason, label: rule.label };
    }
  }
  return { sensitive: false, reason: "", label: "" };
}

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

const groupDate = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Hong_Kong", year: "numeric", month: "2-digit", day: "2-digit",
});

function formatShortTime(iso) {
  const ms = Date.parse(String(iso || ""));
  if (!Number.isFinite(ms)) return "";
  const d = new Date(ms);
  const diff = Date.now() - ms;
  if (diff >= 0 && diff < 60_000) return ui('clipUI.now');
  if (diff >= 0 && diff < 3600_000) return formatRelative(-Math.floor(diff / 60_000), 'minute');
  return formatDateTime(d, {
    timeZone: "Asia/Hong_Kong",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

function typeLabel(type) {
  return type === "image" ? ui('search.image') : type === "link" ? ui('search.link') : ui('search.text');
}

function typeIconSvg(type) {
  if (type === "link") {
    return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
  }
  if (type === "image") {
    return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10.5" r="1.5"/><path d="m21 15-4.5-4.5L9 18"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>';
}

function generateOpId() {
  if (typeof globalThis.crypto?.randomUUID === "function") return `clipop_${globalThis.crypto.randomUUID()}`;
  return `clipop_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

async function sha256HexBytes(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function convertBlobToPng(blob) {
  if (blob.type === "image/png") return blob;
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bitmap, 0, 0);
    return await new Promise((resolve, reject) => {
      canvas.toBlob((out) => (out ? resolve(out) : reject(new Error(ui('clipUI.png')))), "image/png");
    });
  } finally {
    bitmap.close?.();
  }
}

export function createCloudClipboardController({
  api,
  apiGet,
  getAccount,
  getSession,
  openModal,
  closeModal,
  confirmAction,
  offlineDrafts = null,
  offlineOutbox = null,
  registerBackgroundSync = () => {},
  navigate = () => {},
} = {}) {
  const $ = (id) => document.getElementById(id);
  const storage = getSafeStorage("localStorage");

  let active = false;
  let bound = false;
  let ownerId = "";
  let currentFilter = "all"; // all | text | link | image | favorite
  let currentDeviceFilter = "";
  let currentRange = "all";
  let currentQuery = "";
  let items = [];
  let counts = { all: 0, text: 0, link: 0, image: 0, favorite: 0 };
  let devices = [];
  let currentDevice = null;
  let selectedId = "";
  let revealedSensitiveIds = new Set();
  let syncCursor = "";
  let hasMore = false;
  let nextOffset = 0;
  let loading = false;
  let syncInFlight = false;
  let pendingImageFile = null; // { file, objectUrl, width, height, name, mime, size }
  let pendingSensitiveConfirm = false;
  let sensitiveMaskRevealedInComposer = false;
  let imagePreviewCache = new Map(); // attachment_file_id -> { objectUrl, blob, mime, downloadUrl }
  let imagePreviewPending = new Map();
  let channel = null;
  let searchDebounce = 0;
  let listFetchSeq = 0;
  function invalidateListFetch() {
    listFetchSeq += 1;
    loading = false;
  }
  let capabilitiesLoaded = false;
  let copyFeedbackTimer = 0;

  try {
    if (typeof globalThis.BroadcastChannel === "function") {
      channel = new globalThis.BroadcastChannel("aeris-clipboard-sync");
      channel.addEventListener("message", (event) => {
        if (!active || !ownerId || event?.data?.owner_id !== ownerId) return;
        void refreshFromServer({ incremental: true, silent: true });
      });
    }
  } catch (_) {
    channel = null;
  }

  function cacheKeyFor(id) {
    return `${CLIPBOARD_CACHE_PREFIX}${encodeURIComponent(String(id || ""))}`;
  }

  function broadcastChange() {
    try { channel?.postMessage?.({ owner_id: ownerId, at: Date.now() }); } catch (_) {}
  }

  function loadLocalCache(id) {
    if (!id) return null;
    try {
      const parsed = JSON.parse(storage.getItem(cacheKeyFor(id)) || "null");
      if (!parsed || !Array.isArray(parsed.items)) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function saveLocalCache() {
    if (!ownerId) return;
    const bounded = items
      .filter((item) => item.state === "active")
      .slice(0, 120)
      .map((item) => ({
        ...item,
        // Never cache revealed sensitive plaintext in localStorage.
        ...(item.is_sensitive ? { content_text: "", content_masked: true, normalized_url: "", link_host: "" } : {}),
      }));
    safeStorageSet(storage, cacheKeyFor(ownerId), JSON.stringify({
      saved_at: Date.now(),
      sync_cursor: syncCursor,
      counts,
      items: bounded,
    }));
  }

  function adjustCountsDelta({ itemType = "text", activeDelta = 0, favoriteDelta = 0 } = {}) {
    counts = {
      ...counts,
      all: Math.max(0, Number(counts.all || 0) + activeDelta),
      favorite: Math.max(0, Number(counts.favorite || 0) + favoriteDelta),
      text: itemType === "text" ? Math.max(0, Number(counts.text || 0) + activeDelta) : Number(counts.text || 0),
      link: itemType === "link" ? Math.max(0, Number(counts.link || 0) + activeDelta) : Number(counts.link || 0),
      image: itemType === "image" ? Math.max(0, Number(counts.image || 0) + activeDelta) : Number(counts.image || 0),
    };
  }

  function mergeConfirmedCopyReceipt(itemId, receipt) {
    const item = items.find((entry) => entry.id === itemId);
    if (!item || !receipt?.device_id || !receipt?.copied_at) return false;
    const previous = item.receipts || [];
    const existing = previous.find((entry) => entry.device_id === receipt.device_id);
    if (existing?.copied_at && existing.copied_at >= receipt.copied_at) return true;

    item.receipts = [...previous.filter((entry) => entry.device_id !== receipt.device_id), receipt]
      .sort((a, b) => a.received_at.localeCompare(b.received_at));
    if (item.source_device_id !== receipt.device_id) {
      const recipients = item.receipts.filter((entry) => entry.device_id !== item.source_device_id);
      const copied = recipients.filter((entry) => entry.copied_at).length;
      item.delivered_device_count = recipients.length;
      item.copied_device_count = copied;
      item.sync_status = "copied_on_target";
      item.sync_label = ui('clipUI.receipt',{count:copied});
    }
    saveLocalCache();
    renderList();
    return true;
  }

  async function recordLocalCopy(item) {
    if (item._localOnly || navigator.onLine === false) return;
    const copyOwner = ownerId;
    try {
      const response = await api(`/api/clipboard/items/${encodeURIComponent(item.id)}/receipt`, { event: "copied" });
      if (copyOwner !== ownerId) return;
      if (!mergeConfirmedCopyReceipt(item.id, response?.receipt) && response?.updated > 0) {
        // Earlier API deployments confirm the write without returning the receipt.
        await refreshFromServer({ incremental: true, silent: true });
      }
    } catch (_) {
      // The browser has already confirmed the local write.
    }
  }

  function revokeImageCaches() {
    for (const entry of imagePreviewCache.values()) {
      try { if (entry?.objectUrl) URL.revokeObjectURL(entry.objectUrl); } catch (_) {}
    }
    imagePreviewCache.clear();
    imagePreviewPending.clear();
  }

  function clearPendingImage() {
    if (pendingImageFile?.objectUrl) {
      try { URL.revokeObjectURL(pendingImageFile.objectUrl); } catch (_) {}
    }
    pendingImageFile = null;
    const fileInput = $("clipboardImageInput");
    if (fileInput) fileInput.value = "";
    renderComposerAttachment();
  }

  let showingDeviceCount = false;
  function setStatus(text, tone = "info", deviceCount = false) {
    showingDeviceCount = deviceCount;
    const pill = $("clipboardStatusPill");
    if (pill) {
      pill.textContent = text;
      pill.dataset.tone = tone;
    }
  }

  function setComposerHint(text, tone = "muted") {
    const el = $("clipboardComposerHint");
    if (!el) return;
    el.textContent = text;
    el.dataset.tone = tone;
    el.classList.toggle("hidden", !text);
  }

  function saveComposerDraft(text) {
    if (!ownerId || !offlineDrafts) return;
    if (!String(text || "").trim()) {
      offlineDrafts.remove(ownerId, DRAFT_ID);
      return;
    }
    const sensitive = detectSensitiveInput(text);
    // Never store raw sensitive strings (passwords/OTP/keys) inside localStorage draft store.
    if (sensitive.sensitive) return;
    offlineDrafts.set(ownerId, DRAFT_ID, "clipboard_compose", { content_text: String(text || "") }, { label: ui('clipUI.draft') });
  }

  function restoreComposerDraft() {
    if (!ownerId || !offlineDrafts) return;
    const draft = offlineDrafts.get(ownerId, DRAFT_ID);
    const input = $("clipboardComposerInput");
    if (input && !input.value && draft?.data?.content_text) {
      input.value = String(draft.data.content_text);
      updateComposerMetrics();
    }
  }

  function updateComposerMetrics() {
    const input = $("clipboardComposerInput");
    const counter = $("clipboardComposerCounter");
    const sendBtn = $("clipboardSendBtn");
    const text = input?.value || "";
    const bytes = new TextEncoder().encode(text).byteLength;
    const detected = detectSensitiveInput(text);
    const origin = $("clipboardDraftOrigin");
    if (origin) origin.textContent = pendingImageFile ? ui('clipUI.localImage') : text ? ui('clipUI.localDraft') : ui('clip.edit');
    if (counter) {
      counter.textContent = pendingImageFile
        ? ui('clipUI.selected',{name:pendingImageFile.name,size:formatBytes(pendingImageFile.size)})
        : ui('clipUI.size',{count:[...text].length,size:formatBytes(bytes)});
    }
    const sensBox = $("clipboardSensitiveGuard");
    const sensText = $("clipboardSensitiveReason");
    if (sensBox) {
      const showSens = Boolean(detected.sensitive && !pendingImageFile);
      sensBox.classList.toggle("hidden", !showSens);
      sensBox.hidden = !showSens;
      if (showSens && sensText) {
        sensText.textContent = ui('clipUI.sensitive',{type:detected.label});
      }
      if (!showSens) {
        pendingSensitiveConfirm = false;
        sensitiveMaskRevealedInComposer = false;
      }
      if (input) {
        input.classList.toggle("is-sensitive-masked", showSens && !sensitiveMaskRevealedInComposer);
      }
      const revealBtn = $("clipboardRevealComposerBtn");
      if (revealBtn) revealBtn.textContent = sensitiveMaskRevealedInComposer ? ui('clipUI.hide') : ui('clip.reveal');
    }
    if (sendBtn) {
      const hasPayload = Boolean(pendingImageFile || text.trim());
      sendBtn.disabled = !hasPayload || bytes > MAX_TEXT_BYTES || syncInFlight;
    }
  }

  function renderComposerAttachment() {
    const wrap = $("clipboardComposerAttachment");
    const img = $("clipboardComposerPreviewImg");
    const nameEl = $("clipboardComposerAttachmentName");
    if (!wrap) return;
    if (!pendingImageFile) {
      wrap.classList.add("hidden");
      wrap.hidden = true;
      if (img) img.removeAttribute("src");
    } else {
      wrap.classList.remove("hidden");
      wrap.hidden = false;
      if (img) img.src = pendingImageFile.objectUrl;
      if (nameEl) {
        nameEl.textContent = `${pendingImageFile.name} · ${formatBytes(pendingImageFile.size)}${pendingImageFile.width ? ` · ${pendingImageFile.width}×${pendingImageFile.height}` : ""}`;
      }
    }
    updateComposerMetrics();
  }

  async function stageImageFile(file) {
    if (!file) return;
    const mime = String(file.type || "").toLowerCase().split(";", 1)[0];
    if (!ALLOWED_IMAGE_MIMES.has(mime)) {
      setComposerHint(ui('clipUI.types'), "error");
      return;
    }
    if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
      setComposerHint(ui('clipUI.maxSize'), "error");
      return;
    }
    clearPendingImage();
    const objectUrl = URL.createObjectURL(file);
    let width = 0;
    let height = 0;
    try {
      const dims = await new Promise((resolve) => {
        const probe = new Image();
        probe.onload = () => resolve({ w: probe.naturalWidth || 0, h: probe.naturalHeight || 0 });
        probe.onerror = () => resolve({ w: 0, h: 0 });
        probe.src = objectUrl;
      });
      width = dims.w;
      height = dims.h;
    } catch (_) {}
    pendingImageFile = {
      file,
      objectUrl,
      width,
      height,
      name: String(file.name || "clipboard-image.png").slice(0, 120),
      mime,
      size: file.size,
    };
    setComposerHint("");
    renderComposerAttachment();
  }

  function deviceName(label, platform) {
    const name = String(label || "").trim();
    if (name && !/^(?:mobile_browser|desktop_browser|browser|web)(?:\s*\(browser\))?$/i.test(name)) return name;
    if (platform === "android") return "Android";
    return ui([name,platform].includes("mobile_browser") ? "clipUI.mobileBrowser" : "clipUI.browser");
  }

  function filteredItems() {
    const day = 86400000;
    const now = Date.now();
    const start = currentRange === "today" ? Math.floor((now + day / 3) / day) * day - day / 3
      : currentRange === "7d" ? now - 7 * day : currentRange === "30d" ? now - 30 * day : 0;
    const q = currentQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (item.state !== "active" || (start && Date.parse(item.created_at) < start)) return false;
      if (currentFilter === "favorite" && !item.is_favorite) return false;
      if (["text", "link", "image"].includes(currentFilter) && item.item_type !== currentFilter) return false;
      if (currentDeviceFilter && item.source_device_id !== currentDeviceFilter) return false;
      if (q) {
        if (item.is_sensitive) return false;
        const hay = `${item.content_text || ""} ${item.link_host || ""} ${item.image_name || ""} ${item.source_device_label || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderFilterCounts() {
    const tabButtons = document.querySelectorAll("#clipboardTypeFilters [data-clip-filter]");
    tabButtons.forEach((btn) => {
      const f = btn.dataset.clipFilter;
      const isActive = f === currentFilter;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
      btn.tabIndex = isActive ? 0 : -1;
      const badge = btn.querySelector(".clip-tab-count");
      if (badge) {
        const val = counts[f] ?? 0;
        badge.textContent = String(val);
        badge.hidden = val <= 0;
      }
    });
    const deviceSelect = $("clipboardDeviceFilter");
    if (deviceSelect) {
      const seen = new Map();
      for (const dev of devices) {
        seen.set(dev.device_key, deviceName(dev.device_label, dev.platform));
      }
      for (const item of items) {
        if (item.source_device_id && !seen.has(item.source_device_id)) {
          seen.set(item.source_device_id, deviceName(item.source_device_label, item.source_platform));
        }
      }
      const options = [`<option value="">${escapeHtml(ui('clip.all'))}</option>`];
      if (currentDeviceFilter && !seen.has(currentDeviceFilter)) {
        seen.set(currentDeviceFilter, deviceSelect.selectedOptions[0]?.textContent || ui('clipUI.unknown'));
      }
      const labels = [...seen.values()];
      const numbers = new Map();
      for (const [k, name] of seen) {
        const number = (numbers.get(name) || 0) + 1;
        numbers.set(name, number);
        const label = labels.indexOf(name) === labels.lastIndexOf(name) ? name : name + " " + number;
        options.push(`<option value="${escapeHtml(k)}">${escapeHtml(label)}</option>`);
      }
      deviceSelect.innerHTML = options.join("");
      deviceSelect.value = currentDeviceFilter;
    }
  }

  function statusToneForItem(item) {
    if (item._localState === "failed" || item.sync_status === "failed") return "error";
    if (item._localState === "queued" || item._localState === "syncing") return "warning";
    if (item.sync_status === "copied_on_target" || item.sync_status === "delivered_to_device") return "success";
    return "info";
  }

  function renderList() {
    const listEl = $("clipboardHistoryList");
    const emptyEl = $("clipboardEmptyState");
    const loadMoreBtn = $("clipboardLoadMoreBtn");
    if (!listEl) return;

    const visible = filteredItems();
    renderFilterCounts();

    if (!visible.length) {
      selectedId = "";
      openMobileDetail(false);
      reconcileKeyedRows(listEl, [], {});
      if (emptyEl) {
        emptyEl.classList.remove("hidden");
        emptyEl.hidden = false;
      }
      if (loadMoreBtn) loadMoreBtn.hidden = true;
      renderDetail();
      return;
    }
    if (emptyEl) {
      emptyEl.classList.add("hidden");
      emptyEl.hidden = true;
    }

    if (!selectedId || !visible.some((i) => i.id === selectedId)) {
      if (selectedId) openMobileDetail(false);
      selectedId = visible[0].id;
    }

    // Group: Pinned favorites first, then 今天 / 昨天 / 更早
    const pinned = visible.filter((i) => i.is_favorite);
    const regular = visible.filter((i) => !i.is_favorite);
    const groups = [];
    if (pinned.length) groups.push({ key: 'clipUI.pinned', rows: pinned });
    const now = Date.now();
    const today = groupDate.format(now);
    const yesterday = groupDate.format(now - 86400_000);
    const byDay = new Map();
    for (const row of regular) {
      const ms = Date.parse(row.created_at || "");
      const day = Number.isFinite(ms) ? groupDate.format(ms) : "";
      const g = day === today ? 'search.today' : day === yesterday ? 'clipUI.yesterday' : 'clipUI.earlier';
      if (!byDay.has(g)) byDay.set(g, []);
      byDay.get(g).push(row);
    }
    for (const [g, rows] of byDay.entries()) {
      groups.push({ key: g, rows });
    }

    const rowData = [];
    for (const grp of groups) {
      rowData.push({ key: `hdr:${grp.key}`, kind: "header", title: ui(grp.key) });
      for (const item of grp.rows) {
        rowData.push({ key: `item:${item.id}`, kind: "item", item });
      }
    }

    reconcileKeyedRows(listEl, rowData, {
      key: (entry) => entry.key,
      signature: (entry) => {
        if (entry.kind === "header") return `h:${entry.title}`;
        const it = entry.item;
        const activeRow = it.id === selectedId ? "1" : "0";
        const syncBadge = it._localState === "queued"
          ? ui('clipUI.waiting')
          : it._localState === "syncing"
            ? ui('clipUI.syncing')
            : it._localState === "failed"
              ? ui('ledger.syncError')
              : it.sync_label || ui('clipUI.synced');
        return `${activeRow}:${Number(Boolean(it.is_favorite))}:${syncBadge}:${deviceName(it.source_device_label,it.source_platform)}:${it.content_masked ? "m" : "o"}:${formatShortTime(it.created_at)}`;
      },
      render: (entry) => {
        if (entry.kind === "header") {
          return `<div class="clip-group-header">${escapeHtml(entry.title)}</div>`;
        }
        const item = entry.item;
        const activeRow = item.id === selectedId;
        const titleText = item.is_sensitive
          ? ui('clipUI.mask')
          : item.item_type === "image"
            ? (item.image_name || ui('clipUI.imageItem'))
            : (item.content_preview || item.content_text || "").slice(0, 120);
        const syncBadge = item._localState === "queued"
          ? ui('clipUI.waiting')
          : item._localState === "syncing"
            ? ui('clipUI.syncing')
            : item._localState === "failed"
              ? ui('ledger.syncError')
              : item.sync_label || ui('clipUI.synced');
        return `
          <button type="button" class="clip-list-row${activeRow ? " active" : ""}" data-clip-id="${escapeHtml(item.id)}" role="option" aria-selected="${activeRow}">
            <span class="clip-row-icon" data-type="${escapeHtml(item.item_type)}" aria-hidden="true">${typeIconSvg(item.item_type)}</span>
            <span class="clip-row-main">
              <span class="clip-row-title-line">
                <span class="clip-row-title">${escapeHtml(titleText)}</span>
                ${item.is_favorite ? `<span class="clip-row-pin" aria-label="${escapeHtml(ui('search.bookmarked'))}">★</span>` : ""}
              </span>
              <span class="clip-row-meta-line">
                <span>${escapeHtml(deviceName(item.source_device_label,item.source_platform))}</span>
                <span aria-hidden="true">·</span>
                <span class="clip-row-sync" data-tone="${escapeHtml(statusToneForItem(item))}">${escapeHtml(syncBadge)}</span>
              </span>
            </span>
            <span class="clip-row-right">
              <time class="clip-row-time">${escapeHtml(formatShortTime(item.created_at))}</time>
            </span>
          </button>
        `;
      },
      flip: active && { list: true, scrollport: listEl.parentElement },
    });

    if (loadMoreBtn) {
      loadMoreBtn.hidden = !hasMore;
      loadMoreBtn.disabled = loading;
    }
    renderDetail();
  }

  function openMobileDetail(open) {
    const shell = $("clipboardWorkspace");
    if (!shell) return;
    shell.dataset.mobileDetail = open ? "open" : "closed";
  }

  async function ensureImagePreviewLoaded(item) {
    const fileId = item?.attachment_file_id;
    if (!fileId) return null;
    if (imagePreviewCache.has(fileId)) return imagePreviewCache.get(fileId);
    if (imagePreviewPending.has(fileId)) return imagePreviewPending.get(fileId);
    const previewOwner = ownerId;
    const promise = (async () => {
      const authRes = await api(`/api/clipboard/images/${encodeURIComponent(fileId)}/authorize`, {});
      const downloadUrl = authRes?.download?.url;
      if (!downloadUrl) throw new Error(ui('clipUI.authorization'));
      const session = getSession?.();
      const resp = await fetch(downloadUrl, {
        credentials: "same-origin",
        headers: session ? accountSessionHeaders(session) : {},
      });
      if (!resp.ok) throw new Error(ui('clipUI.loadError',{status:resp.status}));
      const blob = await resp.blob();
      if (previewOwner !== ownerId || imagePreviewPending.get(fileId) !== promise) return null;
      const objectUrl = URL.createObjectURL(blob);
      const entry = { objectUrl, blob, mime: blob.type || item.image_mime || "image/png", downloadUrl };
      imagePreviewCache.set(fileId, entry);
      return entry;
    })().finally(() => {
      if (imagePreviewPending.get(fileId) === promise) imagePreviewPending.delete(fileId);
    });
    imagePreviewPending.set(fileId, promise);
    return promise;
  }

  function renderDetail() {
    const detailEl = $("clipboardDetailBody");
    const emptyDetailEl = $("clipboardDetailEmpty");
    if (!detailEl) return;
    const item = items.find((i) => i.id === selectedId && i.state === "active");
    if (!item) {
      $("clipboardDetailStage")?.replaceChildren();
      $("clipboardDetailMetaGrid")?.replaceChildren();
      $("clipboardDetailOpenLinkBtn")?.removeAttribute("href");
      detailEl.classList.add("hidden");
      detailEl.hidden = true;
      if (emptyDetailEl) {
        emptyDetailEl.classList.remove("hidden");
        emptyDetailEl.hidden = false;
      }
      return;
    }
    if (emptyDetailEl) {
      emptyDetailEl.classList.add("hidden");
      emptyDetailEl.hidden = true;
    }
    detailEl.classList.remove("hidden");
    detailEl.hidden = false;

    const typeBadge = $("clipboardDetailTypeBadge");
    const timeEl = $("clipboardDetailTime");
    const stageEl = $("clipboardDetailStage");
    const metaGrid = $("clipboardDetailMetaGrid");
    const favBtn = $("clipboardDetailFavoriteBtn");
    const copyBtn = $("clipboardDetailCopyBtn");
    const copyImgBtn = $("clipboardDetailCopyImageBtn");
    const downloadImgBtn = $("clipboardDetailDownloadImageBtn");
    const openLinkBtn = $("clipboardDetailOpenLinkBtn");
    const recallBtn = $("clipboardDetailRecallBtn");
    const deleteBtn = $("clipboardDetailDeleteBtn");

    if (typeBadge) {
      typeBadge.textContent = typeLabel(item.item_type) + (item.is_sensitive ? ui('clipUI.masked') : "");
    }
    if (timeEl) {
      timeEl.textContent = formatLocalDateTime(item.created_at);
    }
    if (favBtn) {
      favBtn.textContent = item.is_favorite ? ui('tool.unstar') : ui('clip.pin');
      favBtn.setAttribute("aria-pressed", String(Boolean(item.is_favorite)));
      favBtn.disabled = Boolean(item._localOnly);
    }
    if (recallBtn) recallBtn.disabled = Boolean(item._localOnly);
    if (deleteBtn) deleteBtn.disabled = false;

    if (openLinkBtn) {
      const showLink = item.item_type === "link" && !item.content_masked && Boolean(item.normalized_url);
      openLinkBtn.hidden = !showLink;
      openLinkBtn.classList.toggle("hidden", !showLink);
      if (showLink) openLinkBtn.href = item.normalized_url;
    }
    if (copyImgBtn) {
      const canCopyImg = item.item_type === "image" && typeof navigator.clipboard?.write === "function" && typeof globalThis.ClipboardItem === "function";
      copyImgBtn.hidden = !canCopyImg;
      copyImgBtn.classList.toggle("hidden", !canCopyImg);
      if (copyImgBtn.dataset.feedbackItemId !== item.id) {
        setControlFeedbackState(copyImgBtn, "idle");
        copyImgBtn.textContent = copyImgBtn.dataset.copyLabel || ui('clip.copyImage');
        copyImgBtn.dataset.feedbackItemId = item.id;
      }
    }
    if (downloadImgBtn) {
      const showDl = item.item_type === "image" && Boolean(item.attachment_file_id);
      downloadImgBtn.hidden = !showDl;
      downloadImgBtn.classList.toggle("hidden", !showDl);
    }
    if (copyBtn) {
      const showCopyText = item.item_type !== "image";
      copyBtn.hidden = !showCopyText;
      copyBtn.classList.toggle("hidden", !showCopyText);
      copyBtn.disabled = Boolean(item.content_masked);
      if (copyBtn.dataset.feedbackItemId !== item.id) {
        setControlFeedbackState(copyBtn, "idle");
        copyBtn.textContent = copyBtn.dataset.copyLabel || ui('clip.copy');
        delete copyBtn.dataset.lastCopyPerfMs;
        copyBtn.dataset.feedbackItemId = item.id;
      }
    }

    if (stageEl) {
      stageEl.replaceChildren();
      if (item.is_sensitive && item.content_masked && !revealedSensitiveIds.has(item.id)) {
        const box = document.createElement("div");
        box.className = "clip-sensitive-detail-box";
        box.innerHTML = `
          <p>${escapeHtml(ui('clipUI.warning',{reason:item.sensitive_reason || 'sensitive'}))}</p>
          <button type="button" class="button-secondary" id="clipboardDetailRevealBtn">${escapeHtml(ui('clipUI.reveal'))}</button>
        `;
        box.querySelector("#clipboardDetailRevealBtn")?.addEventListener("click", () => {
          void revealSensitiveItem(item.id);
        });
        stageEl.append(box);
      } else if (item.item_type === "image") {
        const fig = document.createElement("figure");
        fig.className = "clip-image-stage";
        const statusMsg = document.createElement("p");
        statusMsg.className = "meta-line";
        statusMsg.textContent = ui('clipUI.loading');
        fig.append(statusMsg);
        stageEl.append(fig);
        void ensureImagePreviewLoaded(item)
          .then((entry) => {
            if (!entry || selectedId !== item.id || !fig.isConnected) return;
            fig.replaceChildren();
            const img = document.createElement("img");
            img.src = entry.objectUrl;
            img.alt = item.image_name || ui('clipUI.imageAlt');
            img.className = "clip-preview-image";
            fig.append(img);
          })
          .catch((err) => {
            if (selectedId !== item.id) return;
            statusMsg.textContent = err?.message || ui('clipUI.imageFailed');
          });
      } else if (item.item_type === "link") {
        const card = document.createElement("div");
        card.className = "clip-link-stage";
        card.innerHTML = `
          <span class="clip-link-host">${escapeHtml(item.link_host || ui('clipUI.external'))}</span>
          <p class="clip-link-url">${escapeHtml(item.normalized_url || item.content_text)}</p>
          <p class="meta-line">${escapeHtml(ui('clipUI.linkHint'))}</p>
        `;
        stageEl.append(card);
      } else {
        const pre = document.createElement("pre");
        pre.className = "clip-text-stage";
        pre.textContent = item.content_text || item.content_preview || "";
        stageEl.append(pre);
      }
    }

    if (metaGrid) {
      const receipts = Array.isArray(item.receipts) ? item.receipts : [];
      const receiptText = receipts.length
        ? receipts.map((r) => `${deviceName(r.device_label,r.platform)}（${r.copied_at ? ui('share.copied') : ui('clipUI.received')} · ${formatShortTime(r.copied_at || r.received_at)}）`).join("；")
        : ui('clipUI.noReceipts');

      const rows = [
        [ui('clipUI.source'), deviceName(item.source_device_label,item.source_platform)],
        [ui('clipUI.status'), item._localState === "queued" ? ui('clipUI.offline') : item._localState === "failed" ? ui('clipUI.retry') : item.sync_label || ui('clipUI.synced')],
        [ui('clipUI.receipts'), receiptText],
        [ui('clipUI.contentSize'), item.item_type === "image" ? `${formatBytes(item.byte_size)}${item.image_width ? ` · ${item.image_width}×${item.image_height}` : ""}` : ui('clipUI.characters',{count:item.char_count || 0,size:formatBytes(item.byte_size)})],
        [ui('clipUI.expires'), item.expires_at ? formatLocalDateTime(item.expires_at) : (item.is_favorite ? ui('clipUI.longLife') : ui('clipUI.shortLife'))],
      ];
      metaGrid.innerHTML = rows.map(([k, v]) => `
        <div class="clip-meta-row">
          <dt>${escapeHtml(k)}</dt>
          <dd>${escapeHtml(v)}</dd>
        </div>
      `).join("");
    }
  }

  async function revealSensitiveItem(itemId) {
    try {
      const res = await apiGet(`/api/clipboard/items/${encodeURIComponent(itemId)}?reveal=1`);
      if (res?.item?.id === itemId && selectedId === itemId) {
        revealedSensitiveIds.add(itemId);
        items = items.map((i) => (i.id === itemId ? { ...i, ...res.item, content_masked: false } : i));
        renderDetail();
      }
    } catch (err) {
      showToast(err?.message || ui('clipUI.noSensitive'), { tone: "error" });
    }
  }

  async function ackReceivedItems(serverItems) {
    if (!currentDevice || !Array.isArray(serverItems) || !serverItems.length) return;
    const toAck = serverItems
      .filter((item) => item.source_device_id && item.source_device_id !== currentDevice.device_key)
      .filter((item) => !(item.receipts || []).some((r) => r.device_id === currentDevice.device_key))
      .slice(0, 30)
      .map((item) => item.id);
    if (!toAck.length) return;
    try {
      await api("/api/clipboard/receipts/ack", { item_ids: toAck, event: "received" });
    } catch (_) {}
  }

  async function mergeQueuedLocalItems() {
    if (!ownerId || !offlineOutbox) return;
    const pendingOwner = ownerId;
    const outboxRows = await offlineOutbox.list(pendingOwner).catch(() => []);
    if (pendingOwner !== ownerId) return;
    const clipRows = outboxRows.filter((r) => r.kind === "clipboard_send" && r.state !== "synced");
    const nonQueued = items.filter((i) => !i._localOnly);
    const localSynthetic = clipRows.map((r) => ({
      id: r.op_id,
      item_type: r.payload?.item_type === "link" ? "link" : "text",
      content_text: String(r.payload?.content_text || ""),
      content_preview: String(r.payload?.content_text || "").slice(0, 160),
      content_masked: false,
      is_sensitive: Boolean(r.payload?.is_sensitive),
      is_favorite: false,
      source_device_id: currentDevice?.device_key || "local",
      source_device_label: currentDevice?.device_label || ui('clipUI.localDevice'),
      source_platform: currentDevice?.platform || "web",
      char_count: [...String(r.payload?.content_text || "")].length,
      byte_size: new TextEncoder().encode(String(r.payload?.content_text || "")).byteLength,
      state: "active",
      created_at: new Date(r.created_at || Date.now()).toISOString(),
      updated_at: new Date(r.updated_at || Date.now()).toISOString(),
      expires_at: "",
      sync_status: r.state === "failed" ? "failed" : "queued",
      sync_label: r.state === "failed" ? ui('ledger.syncError') : ui('clipUI.waiting'),
      receipts: [],
      _localOnly: true,
      _localState: r.state,
    }));
    items = [...localSynthetic, ...nonQueued];
  }

  function syncedStatus() {
    return ui('clipUI.devices',{count:devices.filter(device => device.sync_enabled !== false).length || 1});
  }

  async function refreshFromServer({ incremental = false, offset = 0, append = false, silent = false, refreshDevices = false } = {}) {
    if (!ownerId) return;
    const fetchSeq = ++listFetchSeq;
    const fetchOwner = ownerId;
    if (navigator.onLine === false) {
      loading = false;
      setStatus(ui('clipUI.cached'), "warning");
      await mergeQueuedLocalItems();
      renderList();
      return;
    }
    loading = true;
    if (!silent) setStatus(ui('clipUI.progress'), "info");
    try {
      const params = new URLSearchParams({ limit: "40", offset: String(offset) });
      if (incremental && syncCursor && !append && !currentQuery) {
        params.set("since", syncCursor);
      }
      if (currentQuery.trim()) params.set("q", currentQuery.trim());
      if (currentRange !== "all") params.set("range", currentRange);

      const needCapabilities = refreshDevices || !capabilitiesLoaded;
      const capabilities = needCapabilities
        ? apiGet("/api/clipboard/capabilities").then((result) => {
          if (fetchSeq !== listFetchSeq || fetchOwner !== ownerId) return;
          capabilitiesLoaded = true;
          if (result?.current_device) currentDevice = result.current_device;
          if (Array.isArray(result?.devices)) devices = result.devices;
          const dialog = $("clipboardDevicesModal");
          if (dialog && !dialog.classList.contains("hidden")) renderDevicesModal();
          renderFilterCounts();
        }).catch(() => {})
        : Promise.resolve();
      const listRes = await apiGet(`/api/clipboard/items?${params.toString()}`);
      if (fetchSeq !== listFetchSeq || fetchOwner !== ownerId) return;
      const serverItems = Array.isArray(listRes?.items) ? listRes.items : [];
      const tombstones = Array.isArray(listRes?.tombstones) ? listRes.tombstones : [];
      if (listRes?.sync_cursor) syncCursor = listRes.sync_cursor;
      if (listRes?.counts) counts = listRes.counts;
      if (!params.has("since")) {
        hasMore = Boolean(listRes?.has_more);
        nextOffset = Number(listRes?.next_offset || 0);
      }

      if (params.has("since")) {
        const tombIds = new Set(tombstones.map((t) => String(t.item_id)));
        const existingMap = new Map(items.filter((i) => !i._localOnly && !tombIds.has(i.id)).map((i) => [i.id, i]));
        for (const it of serverItems) existingMap.set(it.id, it);
        items = [...existingMap.values()].sort((a, b) => Number(b.is_favorite) - Number(a.is_favorite) || String(b.created_at).localeCompare(String(a.created_at)));
      } else if (append) {
        const existingMap = new Map(items.filter((i) => !i._localOnly).map((i) => [i.id, i]));
        for (const it of serverItems) existingMap.set(it.id, it);
        items = [...existingMap.values()];
      } else {
        items = serverItems;
      }

      await mergeQueuedLocalItems();
      if (fetchSeq !== listFetchSeq || fetchOwner !== ownerId) return;
      saveLocalCache();
      renderList();
      setStatus(capabilitiesLoaded ? syncedStatus() : ui('nav.synced'), "success",capabilitiesLoaded);
      const hintEl = $("clipboardComposerHint");
      if (hintEl && hintEl.dataset.tone === "warning") setComposerHint("");
      void capabilities.then(() => {
        if (fetchSeq !== listFetchSeq || fetchOwner !== ownerId) return;
        if (needCapabilities && capabilitiesLoaded) setStatus(syncedStatus(), "success",true);
        void ackReceivedItems(serverItems);
      });
    } catch (err) {
      if (fetchSeq !== listFetchSeq || fetchOwner !== ownerId) return;
      if (err?.code === "clipboard_device_disabled") {
        setStatus(ui('clipUI.disabled'), "error");
        setComposerHint(err.message, "error");
      } else {
        setStatus(ui('clipUI.unavailable'), "warning");
      }
      await mergeQueuedLocalItems();
      renderList();
    } finally {
      if (fetchSeq === listFetchSeq && fetchOwner === ownerId) {
        loading = false;
        const loadMoreBtn = $("clipboardLoadMoreBtn");
        if (loadMoreBtn) loadMoreBtn.disabled = false;
      }
    }
  }

  async function uploadClipboardImage(fileObj) {
    const idemp = generateOpId();
    const initRes = await api("/api/clipboard/images/init", {
      file_name: fileObj.name,
      mime_type: fileObj.mime,
      size_bytes: fileObj.size,
      idempotency_key: idemp,
    });
    const upload = initRes?.upload;
    if (!upload?.file_id || !upload?.part_url) throw new Error(ui('clipUI.initError'));
    const partUrl = upload.part_url.replace("{part_number}", "1");
    const bytes = new Uint8Array(await fileObj.file.arrayBuffer());
    const hash = await sha256HexBytes(bytes);
    const session = getSession?.();
    const putResp = await fetch(partUrl, {
      method: "PUT",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/octet-stream",
        "X-Part-Sha256": hash,
        ...(session ? accountSessionHeaders(session) : {}),
      },
      body: bytes,
    });
    if (!putResp.ok) {
      const errJson = await putResp.json().catch(() => null);
      throw new Error(errJson?.error?.message || errJson?.message || ui('clipUI.uploadError',{status:putResp.status}));
    }
    await api(`/api/clipboard/images/${encodeURIComponent(upload.file_id)}/complete`, {});
    return upload.file_id;
  }

  async function sendClipboardPayload({ confirmSensitive = false } = {}) {
    if (!ownerId || syncInFlight) return;
    const input = $("clipboardComposerInput");
    const rawText = input?.value || "";
    const hasImage = Boolean(pendingImageFile);
    if (!hasImage && !rawText.trim()) return;

    if (hasImage && navigator.onLine === false) {
      setComposerHint(ui('clipUI.offlineImage'), "warning");
      return;
    }

    const detected = hasImage ? { sensitive: false } : detectSensitiveInput(rawText);
    if (detected.sensitive && !confirmSensitive && !pendingSensitiveConfirm) {
      setComposerHint(ui('clipUI.confirmHint',{type:detected.label}), "warning");
      return;
    }

    syncInFlight = true;
    updateComposerMetrics();
    const sendBtn = $("clipboardSendBtn");
    setControlFeedbackState(sendBtn, "busy");
    const opId = generateOpId();

    try {
      if (hasImage) {
        setStatus(ui('clipUI.uploading'), "info");
        const fileId = await uploadClipboardImage(pendingImageFile);
        const created = await api("/api/clipboard/items", {
          item_type: "image",
          attachment_file_id: fileId,
          image_width: pendingImageFile.width,
          image_height: pendingImageFile.height,
          caption: rawText.trim().slice(0, 500),
          client_op_id: opId,
          source_platform: window.matchMedia?.("(display-mode: standalone)").matches ? "pwa" : "web",
        }, { headers: { "X-Idempotency-Key": opId } });
        if (created?.item) {
          const isNew = !items.some((i) => i.id === created.item.id);
          items = [created.item, ...items.filter((i) => i.id !== created.item.id)];
          if (isNew) adjustCountsDelta({ itemType: created.item.item_type || "image", activeDelta: 1, favoriteDelta: created.item.is_favorite ? 1 : 0 });
          selectedId = created.item.id;
        }
        clearPendingImage();
        if (input) input.value = "";
        offlineDrafts?.remove?.(ownerId, DRAFT_ID);
        saveLocalCache();
        renderList();
        setControlFeedbackState(sendBtn, "success", { duration: 1200 });
        showToast(ui('clipUI.uploaded'), { tone: "success" });
        broadcastChange();
        return;
      }

      const payload = {
        item_type: "auto",
        content_text: rawText,
        client_op_id: opId,
        source_platform: window.matchMedia?.("(display-mode: standalone)").matches ? "pwa" : "web",
        ...(detected.sensitive ? { is_sensitive: true, sensitive_reason: detected.reason, confirm_sensitive: true } : {}),
      };

      if (navigator.onLine === false && offlineOutbox && !detected.sensitive) {
        await offlineOutbox.enqueue({
          ownerId,
          kind: "clipboard_send",
          payload,
          label: ui('recoveryUI.clipSend'),
          refKey: opId,
          opId,
        });
        registerBackgroundSync();
        if (input) input.value = "";
        offlineDrafts?.remove?.(ownerId, DRAFT_ID);
        await mergeQueuedLocalItems();
        renderList();
        setComposerHint(ui('clipUI.queued'), "warning");
        setStatus(ui('clipUI.wait'), "warning");
        return;
      }

      const created = await api("/api/clipboard/items", payload, { headers: { "X-Idempotency-Key": opId } });
      if (created?.item) {
        const isNew = !items.some((i) => i.id === created.item.id);
        items = [created.item, ...items.filter((i) => i.id !== created.item.id)];
        if (isNew) adjustCountsDelta({ itemType: created.item.item_type || "text", activeDelta: 1, favoriteDelta: created.item.is_favorite ? 1 : 0 });
        selectedId = created.item.id;
      }
      if (input) input.value = "";
      pendingSensitiveConfirm = false;
      sensitiveMaskRevealedInComposer = false;
      offlineDrafts?.remove?.(ownerId, DRAFT_ID);
      saveLocalCache();
      renderList();
      setComposerHint("");
      setControlFeedbackState(sendBtn, "success", { duration: 1200 });
      showToast(ui('clipUI.sent'), { tone: "success" });
      broadcastChange();
    } catch (err) {
      if (err?.code === "clipboard_sensitive_confirmation_required") {
        pendingSensitiveConfirm = false;
        setComposerHint(ui('clipUI.serverWarning'), "warning");
      } else if (offlineOutbox && !hasImage && !detected.sensitive && (!err?.status || err.status >= 500)) {
        await offlineOutbox.enqueue({
          ownerId,
          kind: "clipboard_send",
          payload: {
            item_type: "auto",
            content_text: rawText,
            client_op_id: opId,
            source_platform: window.matchMedia?.("(display-mode: standalone)").matches ? "pwa" : "web",
          },
          label: ui('recoveryUI.clipSend'),
          refKey: opId,
          opId,
        });
        registerBackgroundSync();
        if (input) input.value = "";
        offlineDrafts?.remove?.(ownerId, DRAFT_ID);
        await mergeQueuedLocalItems();
        renderList();
        setComposerHint(ui('clipUI.queueFallback'), "warning");
      } else {
        setControlFeedbackState(sendBtn, "error", { duration: 1200 });
        setComposerHint(err?.message || ui('clipUI.sendError'), "error");
      }
    } finally {
      syncInFlight = false;
      updateComposerMetrics();
    }
  }

  async function readSystemClipboardIntoComposer() {
    if (isThewyjAndroidApp()) {
      setComposerHint(ui('clipUI.nativeHint'), "info");
    }
    if (!globalThis.isSecureContext || !navigator.clipboard) {
      setComposerHint(ui('clipUI.unsupported'), "warning");
      $("clipboardComposerInput")?.focus();
      return;
    }
    try {
      if (typeof navigator.clipboard.read === "function") {
        const clipItems = await navigator.clipboard.read();
        for (const clipItem of clipItems) {
          const imgType = clipItem.types.find((t) => ALLOWED_IMAGE_MIMES.has(t));
          if (imgType) {
            const blob = await clipItem.getType(imgType);
            const ext = imgType.split("/")[1] || "png";
            const file = new File([blob], `clipboard-${Date.now()}.${ext}`, { type: imgType });
            await stageImageFile(file);
            setComposerHint(ui('clipUI.readImage'), "info");
            return;
          }
          if (clipItem.types.includes("text/plain")) {
            const blob = await clipItem.getType("text/plain");
            const text = await blob.text();
            if (text) {
              const input = $("clipboardComposerInput");
              if (input) {
                input.value = text;
                saveComposerDraft(text);
                updateComposerMetrics();
              }
              setComposerHint(ui('clipUI.readText'), "info");
              return;
            }
          }
        }
      }
      if (typeof navigator.clipboard.readText === "function") {
        const text = await navigator.clipboard.readText();
        if (text) {
          const input = $("clipboardComposerInput");
          if (input) {
            input.value = text;
            saveComposerDraft(text);
            updateComposerMetrics();
          }
          setComposerHint(ui('clipUI.readText'), "info");
          return;
        }
        setComposerHint(ui('clipUI.empty'), "warning");
        return;
      }
      setComposerHint(ui('clipUI.paste'), "warning");
      $("clipboardComposerInput")?.focus();
    } catch (_) {
      setComposerHint(ui('clipUI.denied'), "warning");
      $("clipboardComposerInput")?.focus();
    }
  }

  function showCopyFeedback(btn, itemId, ok, successLabel) {
    if (!btn || selectedId !== itemId) return;
    window.clearTimeout(copyFeedbackTimer);
    const label = btn.dataset.copyLabel || btn.textContent;
    btn.dataset.copyLabel = label;
    btn.textContent = ok ? successLabel : label;
    setControlFeedbackState(btn, ok ? "success" : "error");
    copyFeedbackTimer = window.setTimeout(() => {
      if (btn.dataset.feedbackItemId === itemId) {
        setControlFeedbackState(btn, "idle");
        btn.textContent = label;
      }
    }, 1200);
  }

  async function copySelectedText() {
    const item = items.find((i) => i.id === selectedId);
    if (!item || item.item_type === "image" || item.content_masked) return;
    const copyOwner = ownerId;
    const startedAt = performance.now();
    const text = item.item_type === "link" ? (item.normalized_url || item.content_text) : item.content_text;
    const ok = await writeClipboardText(text);
    if (copyOwner !== ownerId) return;
    const btn = $("clipboardDetailCopyBtn");
    if (btn && selectedId === item.id) {
      showCopyFeedback(btn, item.id, ok, ui('share.copied'));
      if (ok) btn.dataset.lastCopyPerfMs = String(Math.max(1, Math.round(performance.now() - startedAt)));
    }
    if (ok) {
      showToast(ui('clipUI.copied'), { tone: "success" });
      void recordLocalCopy(item);
    } else {
      showToast(ui('clipUI.deniedWrite'), { tone: "warning" });
    }
  }

  async function copySelectedImage() {
    const item = items.find((i) => i.id === selectedId && i.item_type === "image");
    if (!item) return;
    const copyOwner = ownerId;
    const btn = $("clipboardDetailCopyImageBtn");
    try {
      const entry = await ensureImagePreviewLoaded(item);
      if (!entry || selectedId !== item.id) return;
      const pngBlob = await convertBlobToPng(entry.blob);
      if (copyOwner !== ownerId || selectedId !== item.id) return;
      await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
      if (copyOwner !== ownerId) return;
      showCopyFeedback(btn, item.id, true, ui('clipUI.copiedImage'));
      showToast(ui('clipUI.copiedLocalImage'), { tone: "success" });
      void recordLocalCopy(item);
    } catch (_) {
      if (copyOwner !== ownerId) return;
      showCopyFeedback(btn, item.id, false);
      showToast(ui('clipUI.saveImage'), { tone: "warning" });
    }
  }

  async function downloadSelectedImage() {
    const item = items.find((i) => i.id === selectedId && i.item_type === "image");
    if (!item) return;
    try {
      const entry = await ensureImagePreviewLoaded(item);
      if (!entry || selectedId !== item.id) return;
      const a = document.createElement("a");
      a.href = entry.objectUrl;
      a.download = item.image_name || "clipboard-image.png";
      a.rel = "noopener";
      document.body.append(a);
      a.click();
      a.remove();
      api(`/api/clipboard/items/${encodeURIComponent(item.id)}/receipt`, { event: "copied" }).catch(() => {});
    } catch (err) {
      showToast(err?.message || ui('clipUI.downloadError'), { tone: "error" });
    }
  }

  async function toggleSelectedFavorite() {
    const actionOwner = ownerId;
    const item = items.find((i) => i.id === selectedId && !i._localOnly);
    if (!item) return;
    try {
      invalidateListFetch();
      const res = await api(`/api/clipboard/items/${encodeURIComponent(item.id)}/favorite`, {
        favorite: !item.is_favorite,
        client_updated_at: item.favorite_updated_at || item.updated_at,
      });
      if (actionOwner === ownerId && res?.item?.id === item.id) {
        invalidateListFetch();
        const favDelta = Number(Boolean(res.item.is_favorite)) - Number(Boolean(item.is_favorite));
        if (favDelta) adjustCountsDelta({ favoriteDelta: favDelta });
        items = items.map((i) => (i.id === item.id ? res.item : i));
        saveLocalCache();
        renderList();
        showToast(res.item.is_favorite ? ui('clipUI.extended') : ui('clipUI.removed'), { tone: "success" });
        broadcastChange();
      }
    } catch (err) {
      showToast(err?.message || ui('clipUI.favoriteError'), { tone: "error" });
    }
  }

  async function removeSelected(mode) {
    const item = items.find((i) => i.id === selectedId);
    if (!item) return;
    if (item._localOnly && offlineOutbox) {
      await offlineOutbox.discard(ownerId, item.id);
      items = items.filter((i) => i.id !== item.id);
      selectedId = "";
      renderList();
      showToast(ui('clipUI.unqueued'), { tone: "info" });
      return;
    }
    const actionOwner = ownerId;
    const isRecall = mode === "recall";
    const confirmed = await confirmAction?.(
      isRecall ? ui('clipUI.recall') : ui('clipUI.delete'),
      isRecall
        ? ui('clipUI.recallWarning')
        : ui('clipUI.deleteWarning'),
    );
    if (!confirmed || actionOwner !== ownerId || item.id !== selectedId) return;
    try {
      invalidateListFetch();
      await api(`/api/clipboard/items/${encodeURIComponent(item.id)}/${isRecall ? "recall" : "delete"}`, {});
      if (actionOwner !== ownerId) return;
      invalidateListFetch();
      items = items.filter((i) => i.id !== item.id);
      adjustCountsDelta({ itemType: item.item_type || "text", activeDelta: -1, favoriteDelta: item.is_favorite ? -1 : 0 });
      if (selectedId === item.id) {
        selectedId = "";
        openMobileDetail(false);
      }
      saveLocalCache();
      renderList();
      showToast(isRecall ? ui('clipUI.recalled') : ui('clipUI.deleted'), { tone: "success" });
      broadcastChange();
    } catch (err) {
      showToast(err?.message || ui('clipUI.failed'), { tone: "error" });
    }
  }

  async function clearHistoryPrompt() {
    const actionOwner = ownerId;
    const confirmed = await confirmAction?.(
      ui('clipUI.clear'),
      ui('clipUI.clearHint'),
    );
    if (!confirmed || actionOwner !== ownerId) return;
    try {
      invalidateListFetch();
      const res = await api("/api/clipboard/clear", { include_favorites: false });
      if (actionOwner !== ownerId) return;
      invalidateListFetch();
      items = items.filter((i) => i.is_favorite || i._localOnly);
      selectedId = items[0]?.id || "";
      saveLocalCache();
      renderList();
      showToast(ui('clipUI.cleared',{count:Number(res?.cleared_count || 0)}), { tone: "success" });
      broadcastChange();
      await refreshFromServer({ silent: true });
    } catch (err) {
      showToast(err?.message || ui('clipUI.clearFailed'), { tone: "error" });
    }
  }

  function renderDevicesModal() {
    const listEl = $("clipboardDevicesList");
    if (!listEl) return;
    if (!devices.length) {
      listEl.innerHTML = `<p class="meta-line">${escapeHtml(ui('clipUI.noDevices'))}</p>`;
      return;
    }
    listEl.innerHTML = devices.map((dev) => `
      <div class="clip-device-row" data-device-key="${escapeHtml(dev.device_key)}">
        <div class="clip-device-info">
          <div class="clip-device-title-row">
            <strong>${escapeHtml(deviceName(dev.device_label,dev.platform))}</strong>
            ${dev.current ? `<span class="offline-state-pill" data-tone="info">${escapeHtml(ui('clipUI.current'))}</span>` : ""}
            <span class="offline-state-pill" data-tone="${dev.sync_enabled ? "success" : "warning"}">${dev.sync_enabled ? ui('clipUI.enabled') : ui('clipUI.paused')}</span>
          </div>
          <p class="meta-line">${escapeHtml(ui('feedbackUI.device',{a:deviceName('',dev.platform),b:dev.last_seen_at ? formatLocalDateTime(dev.last_seen_at) : ui('clipUI.session')}))}</p>
        </div>
        <div class="clip-device-controls">
          <label class="clip-device-switch">
            <input type="checkbox" class="clip-dev-sync-toggle" data-device-key="${escapeHtml(dev.device_key)}" ${dev.sync_enabled ? "checked" : ""} />
            <span>${escapeHtml(ui('clipUI.allow'))}</span>
          </label>
          <label class="clip-device-switch">
            <input type="checkbox" class="clip-dev-autowrite-toggle" data-device-key="${escapeHtml(dev.device_key)}" ${dev.auto_write_clipboard ? "checked" : ""} />
            <span>${escapeHtml(ui('clipUI.quick'))}</span>
          </label>
        </div>
      </div>
    `).join("");

    listEl.querySelectorAll(".clip-dev-sync-toggle").forEach((input) => {
      input.addEventListener("change", async () => {
        const key = input.dataset.deviceKey;
        const checked = input.checked;
        try {
          const res = await api("/api/clipboard/devices/preferences", { device_key: key, sync_enabled: checked });
          devices = devices.map((d) => (d.device_key === key ? { ...d, ...res.device } : d));
          renderDevicesModal();
          showToast(checked ? ui('clipUI.enabledDevice') : ui('clipUI.pausedDevice'), { tone: "info" });
          await refreshFromServer({ incremental: false, silent: true });
        } catch (err) {
          input.checked = !checked;
          showToast(err?.message || ui('clipUI.updateError'), { tone: "error" });
        }
      });
    });

    listEl.querySelectorAll(".clip-dev-autowrite-toggle").forEach((input) => {
      input.addEventListener("change", async () => {
        const key = input.dataset.deviceKey;
        const checked = input.checked;
        try {
          const res = await api("/api/clipboard/devices/preferences", { device_key: key, auto_write_clipboard: checked });
          devices = devices.map((d) => (d.device_key === key ? { ...d, ...res.device } : d));
          renderDevicesModal();
        } catch (err) {
          input.checked = !checked;
          showToast(err?.message || ui('clipUI.writeError'), { tone: "error" });
        }
      });
    });
  }

  function wireEvents() {
    if (bound) return;
    bound = true;

    $("clipboardBackBtn")?.addEventListener("click", () => navigate("/select"));
    $("clipboardReadSystemBtn")?.addEventListener("click", () => { void readSystemClipboardIntoComposer(); });
    $("clipboardNativeOpenBtn")?.addEventListener("click", () => {
      queueNativeBridgeNavigation("thewyj://clipboard/open");
    });
    $("clipboardRefreshBtn")?.addEventListener("click", () => {
      void refreshFromServer({ incremental: true, refreshDevices: true });
    });
    $("clipboardClearHistoryBtn")?.addEventListener("click", () => { void clearHistoryPrompt(); });
    $("clipboardDevicesBtn")?.addEventListener("click", () => {
      renderDevicesModal();
      openModal?.("clipboardDevicesModal", $("clipboardDevicesBtn"));
      if (navigator.onLine !== false) {
        void refreshFromServer({ incremental: true, silent: true, refreshDevices: true });
      }
    });
    $("clipboardManageSecurityDevicesBtn")?.addEventListener("click", () => {
      closeModal?.("clipboardDevicesModal", true);
      navigate("/account");
    });

    $("clipboardChooseImageBtn")?.addEventListener("click", () => $("clipboardImageInput")?.click());
    $("clipboardImageInput")?.addEventListener("change", (e) => {
      const file = e.target?.files?.[0];
      if (file) void stageImageFile(file);
    });
    $("clipboardRemoveAttachmentBtn")?.addEventListener("click", clearPendingImage);
    $("clipboardSendBtn")?.addEventListener("click", () => { void sendClipboardPayload(); });
    $("clipboardConfirmSensitiveSendBtn")?.addEventListener("click", () => {
      pendingSensitiveConfirm = true;
      void sendClipboardPayload({ confirmSensitive: true });
    });
    $("clipboardCancelSensitiveBtn")?.addEventListener("click", () => {
      const input = $("clipboardComposerInput");
      if (input) input.value = "";
      pendingSensitiveConfirm = false;
      sensitiveMaskRevealedInComposer = false;
      offlineDrafts?.remove?.(ownerId, DRAFT_ID);
      updateComposerMetrics();
    });
    $("clipboardRevealComposerBtn")?.addEventListener("click", () => {
      sensitiveMaskRevealedInComposer = !sensitiveMaskRevealedInComposer;
      updateComposerMetrics();
    });

    const composerInput = $("clipboardComposerInput");
    composerInput?.addEventListener("input", () => {
      updateComposerMetrics();
      saveComposerDraft(composerInput.value);
    });
    composerInput?.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        void sendClipboardPayload();
      }
    });
    composerInput?.addEventListener("paste", (e) => {
      const clipFiles = [...(e.clipboardData?.files || [])];
      const imgFile = clipFiles.find((f) => ALLOWED_IMAGE_MIMES.has(String(f.type || "").toLowerCase()));
      if (imgFile) {
        e.preventDefault();
        void stageImageFile(imgFile);
      }
    });

    $("clipboardHistoryList")?.addEventListener("click", (e) => {
      const btn = e.target?.closest?.(".clip-list-row[data-clip-id]");
      if (!btn) return;
      selectedId = btn.dataset.clipId || "";
      const mobile = window.innerWidth <= 900;
      openMobileDetail(mobile);
      renderList();
      if (mobile) {
        const back = $("clipboardDetailBackMobileBtn");
        back?.focus({ preventScroll: true });
        back?.scrollIntoView({ block: "center" });
      }
    });

    document.addEventListener('aeris-language-change', () => {
      if (!ownerId || $('clipboardPage').classList.contains('hidden')) return;
      if (showingDeviceCount) setStatus(syncedStatus(), 'success', true);
      updateComposerMetrics();
      renderList();
    });
    document.querySelectorAll("#clipboardTypeFilters [data-clip-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.dataset.clipFilter || "all";
        if (next === currentFilter) return;
        currentFilter = next;
        renderList();
      });
    });

    $("clipboardSearchInput")?.addEventListener("input", (e) => {
      currentQuery = String(e.target?.value || "");
      invalidateListFetch();
      hasMore = false;
      renderList();
      window.clearTimeout(searchDebounce);
      searchDebounce = window.setTimeout(() => {
        if (active && navigator.onLine !== false) void refreshFromServer({ incremental: false, silent: true });
      }, 280);
    });
    $("clipboardDeviceFilter")?.addEventListener("change", (e) => {
      currentDeviceFilter = String(e.target?.value || "");
      renderList();
    });
    $("clipboardRangeFilter")?.addEventListener("change", (e) => {
      currentRange = String(e.target?.value || "all");
      hasMore = false;
      renderList();
      void refreshFromServer({ incremental: false, silent: true });
    });
    $("clipboardLoadMoreBtn")?.addEventListener("click", () => {
      if (hasMore && !loading) void refreshFromServer({ incremental: false, offset: nextOffset, append: true });
    });

    $("clipboardDetailBackMobileBtn")?.addEventListener("click", () => {
      openMobileDetail(false);
      const selected = $("clipboardHistoryList")?.querySelector(`[data-clip-id="${CSS.escape(selectedId)}"]`);
      selected?.focus();
    });
    $("clipboardDetailCopyBtn")?.addEventListener("click", () => { void copySelectedText(); });
    $("clipboardDetailCopyImageBtn")?.addEventListener("click", () => { void copySelectedImage(); });
    $("clipboardDetailDownloadImageBtn")?.addEventListener("click", () => { void downloadSelectedImage(); });
    $("clipboardDetailFavoriteBtn")?.addEventListener("click", () => { void toggleSelectedFavorite(); });
    $("clipboardDetailRecallBtn")?.addEventListener("click", () => { void removeSelected("recall"); });
    $("clipboardDetailDeleteBtn")?.addEventListener("click", () => { void removeSelected("delete"); });

    $("clipboardHistoryList")?.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        // Pinning changes visual order without reordering the source array.
        const rows = [...e.currentTarget.querySelectorAll("[data-clip-id]")];
        const index = rows.indexOf(e.target.closest("[data-clip-id]"));
        const next = rows[index + (e.key === "ArrowDown" ? 1 : -1)];
        if (!next) return;
        selectedId = next.dataset.clipId;
        renderList();
        e.currentTarget.querySelector('[aria-selected="true"]')?.focus();
      } else if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        void copySelectedText();
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (active && document.visibilityState === "visible" && ownerId) {
        void refreshFromServer({ incremental: true, silent: true });
      }
    });
    window.addEventListener("online", () => {
      if (active && ownerId) void refreshFromServer({ incremental: true, silent: true });
    });
    window.addEventListener("offline", () => {
      if (active) setStatus(ui('clipUI.cached'), "warning");
    });
  }

  function accountUpdated() {
    const nextOwner = String(getAccount?.()?.id || "").trim();
    if (nextOwner !== ownerId) {
      invalidateListFetch();
      window.clearTimeout(searchDebounce);
      currentDeviceFilter = "";
      ownerId = nextOwner;
      items = [];
      devices = [];
      currentDevice = null;
      capabilitiesLoaded = false;
      reconcileKeyedRows($("clipboardHistoryList"), [], {});
      selectedId = "";
      syncCursor = "";
      revealedSensitiveIds.clear();
      counts = { all: 0, text: 0, link: 0, image: 0, favorite: 0 };
      hasMore = false;
      nextOffset = 0;
      clearPendingImage();
      revokeImageCaches();
      const input = $("clipboardComposerInput");
      if (input) input.value = "";
      if (ownerId) {
        const cached = loadLocalCache(ownerId);
        if (cached) {
          items = cached.items;
          counts = cached.counts || counts;
          syncCursor = cached.sync_cursor || "";
        }
        restoreComposerDraft();
      }
      renderList();
    }
  }

  async function show({ focusId = "" } = {}) {
    const showT0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    wireEvents();
    active = true;
    accountUpdated();
    const nativeBtn = $("clipboardNativeOpenBtn");
    if (nativeBtn) nativeBtn.hidden = !isThewyjAndroidApp();
    openMobileDetail(false);
    if (focusId) selectedId = String(focusId);
    renderList();
    const hasWarmCache = items.length > 0 || Boolean(syncCursor);
    if (hasWarmCache) {
      const pageEl = $("clipboardPage");
      if (pageEl) {
        const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - showT0;
        pageEl.dataset.lastOpenCachedPerfMs = String(Math.max(1, Math.round(elapsed)));
      }
    }
    const seqBefore = listFetchSeq;
    const syncPromise = refreshFromServer({ silent: hasWarmCache }).then(() => {
      if (focusId && listFetchSeq === seqBefore + 1) {
        selectedId = String(focusId);
        renderList();
      }
    });
    if (!hasWarmCache) {
      await syncPromise;
    }
  }

  function hide() {
    cancelFlips($("clipboardHistoryList"));
    active = false;
    openMobileDetail(false);
  }

  function clearAccountCache(targetOwnerId) {
    const clean = String(targetOwnerId || ownerId || "").trim();
    if (clean) storage.removeItem(cacheKeyFor(clean));
    if (!targetOwnerId || clean === ownerId) {
      items = [];
      devices = [];
      capabilitiesLoaded = false;
      reconcileKeyedRows($("clipboardHistoryList"), [], {});
      selectedId = "";
      syncCursor = "";
      revealedSensitiveIds.clear();
      clearPendingImage();
      revokeImageCaches();
    }
  }

  function onOutboxSynced(outboxItem, result) {
    if (!ownerId || !outboxItem) return;
    if (outboxItem.owner_id && String(outboxItem.owner_id) !== ownerId) return;
    if (outboxItem.kind === "clipboard_send" && result?.item) {
      const serverItem = result.item;
      const wasExisting = items.some((i) => !i._localOnly && i.id === serverItem.id);
      items = [
        serverItem,
        ...items.filter((i) => i.id !== outboxItem.op_id && i.id !== serverItem.id),
      ];
      if (!wasExisting) {
        adjustCountsDelta({
          itemType: serverItem.item_type || "text",
          activeDelta: 1,
          favoriteDelta: serverItem.is_favorite ? 1 : 0,
        });
      }
      if (selectedId === outboxItem.op_id) selectedId = serverItem.id;
      saveLocalCache();
      renderList();
      if (active && navigator.onLine !== false) setStatus(capabilitiesLoaded ? syncedStatus() : ui('nav.synced'), "success");
      broadcastChange();
    } else if (outboxItem.kind === "clipboard_receipt" && result?.receipt && outboxItem.payload?.item_id) {
      mergeConfirmedCopyReceipt(outboxItem.payload.item_id, result.receipt);
    }
  }

  return Object.freeze({
    show,
    hide,
    accountUpdated,
    clearAccountCache,
    onOutboxSynced,
    refresh: () => refreshFromServer({ incremental: true }),
    localSearchSnapshot: () => items.filter((item) => item && item.state === "active" && !item.is_sensitive && !item.content_masked),
    focusItem: (id) => {
      selectedId = String(id || "");
      renderList();
      openMobileDetail(true);
    },
  });
}
