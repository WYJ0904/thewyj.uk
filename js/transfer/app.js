import {openGuestSession,trialRequest} from "../core/public-trial.js?release=20261221-aeris-v70-accounts";
import {
  QUEUE_STORAGE_KEY, GUEST_ID_KEY, PART_SIZE_HINT, DEFAULT_EXPIRY_MINUTES,
  MAX_CONCURRENT_FILES, MAX_ACTIVE_PUTS, missingPartNumbers, uploadWorkerCount,
  runPartPipeline, uploadPerformanceSummary, transferQueueStorageKey,
  transferCleanupStorageKey, shouldAdoptStoredQueue, restoreQueueStateForOwner,
  sessionIdForQueue, sessionPlan, isRecoverableUploadSessionError, resetQueueForStaleSession,
} from "./queue.js?release=20261221-aeris-v70-accounts";
export {
  UPLOAD_CONCURRENCY, missingPartNumbers, uploadWorkerCount, HASH_LOOK_AHEAD,
  runPartPipeline, uploadPerformanceSummary, transferQueueStorageKey,
  transferCleanupStorageKey, shouldAdoptStoredQueue, restoreQueueStateForOwner,
  restoreQueueEntry, sessionIdForQueue, sessionPlan, isRecoverableUploadSessionError,
  resetQueueForStaleSession,
} from "./queue.js?release=20261221-aeris-v70-accounts";
import { escapeHtml } from "../core/html.js?release=20261221-aeris-v70-accounts";
import { displayLanguage, translate, formatDateTime, sharedStorageText } from '../core/locale.js?release=20261221-aeris-v70-accounts';
import { responseMessage } from '../core/api.js?release=20261221-aeris-v70-accounts';
import { t as commonText } from '../core/i18n.js?release=20261221-aeris-v70-accounts';
export const transferUICopy = {
  'paused': ["已暂停","Paused","一時停止中"],
  'waiting': ["等待上传","Waiting to upload","アップロード待ち"],
  'uploading': ["上传中","Uploading","アップロード中"],
  'confirming': ["服务端确认中","Awaiting server confirmation","サーバー確認中"],
  'uploaded': ["上传完成","Uploaded","アップロード完了"],
  'failed': ["上传失败","Upload failed","アップロード失敗"],
  'cancelled': ["已取消","Cancelled","キャンセル済み"],
  'stopped': ["上传已暂停或取消。","Upload paused or cancelled.","アップロードを一時停止またはキャンセルしました。"],
  'loading': ["正在获取可用传输限额与存储配额…","Checking transfer limits and storage…","転送上限と空き容量を確認中…"],
  'trialGuest': ["每次一个文件，最多 100 MB。30 分钟后或确认接收即删除。","One file up to 100 MB. Deleted in 30 minutes or on receipt.","1回1ファイル、最大100 MB。30分後または受取確認時に削除します。"],
  'trialReceived': ["已收到，删除临时文件","Received, delete temporary file","受け取り済み、一時ファイルを削除"],
  'receiptRetry': ["请在下载完成后确认。","Confirm after the download finishes.","ダウンロード完了後に確認してください。"],
  'guest': ["当前为游客模式：单次分享有效期上限 1 天；登录后可选 3 天 / 7 天并保存私有附件。","Guest shares last up to one day. Sign in for 3 or 7 days and private attachments.","ゲストの共有期限は最長1日です。ログインすると3日間または7日間を選択でき、非公開の添付ファイルも保存できます。"],
  'verify': ["正在校验完整性并生成分享…","Verifying integrity and creating share…","整合性を確認して共有を作成中…"],
  'ready': ["分片与完整性已确认，可创建分享","Parts verified. You can create a share.","分割データの整合性を確認しました。共有を作成できます"],
  'confirm': ["分片已发完，正在等待服务端确认…","All parts sent. Waiting for the server…","すべての分割データを送信しました。サーバーの確認待ちです…"],
  'prepare': ["正在分配文件并校验分片…","Preparing files and checking parts…","ファイルの割り当てと分割データの検証中…"],
  'session': ["正在创建安全上传会话…","Starting secure upload…","安全なアップロードセッションを作成中…"],
  'someFailed': ["部分文件上传失败，可点击重试继续","Some uploads failed. Select Retry to continue.","一部のアップロードに失敗しました。再試行で続行できます"],
  'restored': ["已恢复上传进度，请重新选择原文件继续","Progress restored. Select the original file again to resume.","進捗を復元しました。元のファイルを選び直して再開してください"],
  'pausedHint': ["上传已暂停，进度与已确认分片已保留","Upload paused. Progress and confirmed parts are saved.","一時停止中です。進捗と確認済みの分割データは保持されます"],
  'locked': ["会话已创建 · 本批参数已锁定","Session started · Settings locked for this batch","セッション開始済み・この一括処理の設定は固定されています"],
  'single': ["阅后即焚（限 1 次）","One download only","1回限り"],
  'needsPassword': ["需密码","Password required","パスワードが必要"],
  'private': ["私有附件","Private attachment","非公開の添付ファイル"],
  'save': ["保存私有附件","Save private attachment","非公開で保存"],
  'noFiles': ["还没有选择文件。拖入文件、选择文件夹或按 Ctrl+V 粘贴文件。","No files yet. Drop files, choose a folder or paste with Ctrl+V.","ファイルをドロップするか、フォルダを選択するか、Ctrl+V で貼り付けてください。"],
  'starting': ["· 正在创建安全上传任务","· Starting secure upload","・安全なアップロードを開始中"],
  'resume': ["开始/继续","Start / resume","開始・再開"],
  'pause': ["暂停","Pause","一時停止"],
  'preparing': ["准备中…","Preparing…","準備中…"],
  'sameFile': ["· 已恢复，请重新选择同一文件继续","· Select the same file to resume","・同じファイルを再選択して再開"],
  'emptyFile': ["文件大小为 0 B，不支持空文件","Empty files (0 B) can’t be uploaded.","空のファイル（0 B）はアップロードできません"],
  'reservation': ["旧上传任务尚未释放，请联网后重试。","Previous upload is still reserved. Reconnect and retry.","以前のアップロード予約が残っています。接続後に再試行してください。"],
  'noQueue': ["当前上传队列为空。","The upload queue is empty.","アップロードキューは空です。"],
  'changed': ["上传列表在创建任务时变化，已释放旧任务；请继续上传。","The file list changed during setup. The previous session was released. Continue uploading.","準備中にファイル一覧が変更されたため、以前のセッションを解放しました。アップロードを続けてください。"],
  'recreated': ["已按当前文件列表重新创建上传任务，正在重新上传。","Restarting the upload with the current file list.","現在のファイル一覧でアップロードを開始し直しています。"],
  'released': ["旧上传任务已释放；可继续上传保留的文件。","Previous session released. Continue uploading the remaining files.","以前のセッションを解放しました。残りのファイルを続けてアップロードできます。"],
  'expiredSession': ["旧上传任务已失效，正在创建新任务继续上传。","Previous session expired. Creating a new one to resume.","以前のセッションが失効しました。新しいセッションで再開します。"],
  'prepareError': ["上传任务准备失败，请重试。","Couldn’t prepare upload. Try again.","アップロードの準備に失敗しました。再試行してください。"],
  'rebuilt': ["上传任务状态已失效，已安全重建；请继续上传。","The session expired and was safely rebuilt. Resume uploading.","セッションが無効になったため安全に再作成しました。アップロードを続けてください。"],
  'readyShare': ["全部文件已上传，可以创建分享链接。","All files uploaded. Create your share link.","すべてアップロードしました。共有リンクを作成できます。"],
  'sessionFailed': ["上传会话创建失败，请重试。","Couldn’t start an upload session. Try again.","アップロードセッションを作成できません。再試行してください。"],
  'unfinished': ["还有文件没有上传完成。","Some files are still uploading.","アップロードが完了していないファイルがあります。"],
  'changedAgain': ["文件列表已变化，正在重新上传后再创建分享…","File list changed. Uploading again before sharing…","ファイル一覧が変更されました。再アップロード後に共有します…"],
  'restartFailed': ["重新上传任务创建失败，请重试。","Couldn’t restart upload. Try again.","再アップロードを開始できませんでした。再試行してください。"],
  'waitShare': ["已按当前文件列表重新上传，请稍候再创建分享。","Uploading the current file list again. Wait before creating a share.","現在の一覧で再アップロードしています。共有作成までお待ちください。"],
  'creating': ["正在创建分享…","Creating share…","共有を作成中…"],
  'privateSaved': ["私有附件已保存，仅当前账户可获取下载授权。","Private attachment saved. Only this account can authorize downloads.","非公開の添付ファイルを保存しました。ダウンロードできるのはこのアカウントのみです。"],
  'created': ["分享已创建。","Share created.","共有を作成しました。"],
  'createError': ["创建分享失败。","Couldn’t create share.","共有を作成できませんでした。"],
  'network': ["无法连接服务，请检查网络后重试。","Can’t connect. Check your network and try again.","接続できません。ネットワークを確認して再試行してください。"],
  'passwordRequired': ["需要访问密码才能查看文件。","Enter the password to view the files.","ファイルを見るにはパスワードが必要です。"],
  'access': ["授权已失效或当前账户无权访问，请重新验证。","Authorization expired or this account doesn’t have access. Verify again.","許可が失効したか、アカウントに権限がありません。再度認証してください。"],
  'receiveError': ["无法接收文件","Can’t receive files","ファイルを受信できません"],
  'revokedBySender': ["分享已被创建者撤销","Sender revoked this share","送信者が共有を取り消しました"],
  'cannotRead': ["该分享已失效，无法继续查看或下载文件。","These files can no longer be viewed or downloaded.","ファイルの閲覧とダウンロードはできなくなりました。"],
  'limitReached': ["已达最大下载次数","Download limit reached","ダウンロード上限に達しました"],
  'exhausted': ["该分享的可用下载配额已用尽，或已触发阅后即焚销毁。","No downloads remain or the one-time share has been destroyed.","ダウンロード可能な回数を使い切ったか、1回限りの共有が削除されました。"],
  'expiredShare': ["分享已过期","Share expired","共有の期限切れ"],
  'expiredHint': ["该分享超过了设定的有效期，服务端已关闭授权。","This share expired. The server has ended access.","期限を過ぎたため、サーバーがアクセスを終了しました。"],
  'unavailable': ["分享已失效或无权访问","Share unavailable or access denied","共有が無効か、権限がありません"],
  'unavailableHint': ["链接可能已过期、撤销或删除。请联系分享者，私有附件需使用原账户访问。","The link may have expired or been revoked or deleted. Contact the sender. Private attachments require the original account.","期限切れ、取り消し、削除の可能性があります。共有者にご連絡ください。非公開の添付ファイルには元のアカウントが必要です。"],
  'passwordNeeded': ["需要访问密码","Password required","パスワードが必要です"],
  'verifyPassword': ["验证密码","Verify password","パスワードを確認"],
  'verified': ["密码已验证","Password verified","パスワード確認済み"],
  'authorized': ["访问已授权","Access granted","アクセス許可済み"],
  'protected': ["密码保护","Password-protected","パスワード保護"],
  'link': ["链接分享","Shared link","リンク共有"],
  'attachment': ["私有附件已保存","Private attachment saved","非公開で保存しました"],
  'received': ["收到文件分享","File share received","ファイル共有を受信しました"],
  'revokeAttachment': ["撤销这个附件","Revoke attachment","添付ファイルを取り消す"],
  'replace': ["附件内容不能就地更改；撤销后可以重新选择文件保存新附件。","Attachments can’t be modified in place. Revoke and reselect files to save a new attachment.","添付ファイルは直接変更できません。取り消してからファイルを選び直し、新たに保存してください。"],
  'download': ["下载","Download","ダウンロード"],
  'hash': ["完整文件 SHA-256 已校验","File SHA-256 verified","ファイル全体の SHA-256 確認済み"],
  'parts': ["分片 SHA-256 已校验","Part SHA-256 verified","分割データの SHA-256 確認済み"],
  'old': ["历史文件","Legacy file","旧形式のファイル"],
  'preview': ["预览","Preview","プレビュー"],
  'previewHint': ["预览会占用下载次数。授权有效期内，下载同一文件可复用授权。","Previewing uses one download. The same file can reuse the authorization while it’s valid.","プレビューでダウンロード1回分を消費します。有効期間内は同じファイルのダウンロードに許可を再利用できます。"],
  'loadingPreview': ["正在获取预览…","Loading preview…","プレビューを取得中…"],
  'requesting': ["正在请求下载…","Requesting download…","ダウンロードをリクエスト中…"],
  'downloadCancelled': ["已取消下载。","Download cancelled.","ダウンロードをキャンセルしました。"],
  'noPreview': ["文件预览不可用","Preview unavailable","プレビューを表示できません"],
  'incomplete': ["文件不完整","Incomplete file","ファイルが不完全です"],
  'closePreview': ["关闭预览","Close preview","プレビューを閉じる"],
  'fallback': ["图片无法显示，请下载原文件。","Image unavailable. Download the original file.","画像を表示できません。元のファイルをダウンロードしてください。"],
  'opened': ["预览已打开。","Preview open.","プレビューを開きました。"],
  'android': ["正在交给 Android 下载，请等待完整性校验。","Sending to Android. Wait for integrity verification.","Android にダウンロードを引き継いでいます。整合性の確認をお待ちください。"],
  'started': ["下载已开始，请查看浏览器下载列表。","Download started. Check your browser’s downloads.","ダウンロードを開始しました。ブラウザのダウンロード一覧をご確認ください。"],
  'cancelledHint': ["下载已取消，需要时可再次点击下载。","Download cancelled. Select Download to try again.","ダウンロードをキャンセルしました。再度ダウンロードできます。"],
  'wrong': ["访问密码不正确，请点击下载重新输入。","Wrong password. Select Download to try again.","パスワードが違います。ダウンロードを選んで再入力してください。"],
  'ended': ["分享已失效或达到下载上限。","Share expired or download limit reached.","共有の有効期限が切れたか、ダウンロード回数の上限に達しました。"],
  'downloadError': ["下载失败。","Download failed.","ダウンロードに失敗しました。"],
  'none': ["还没有创建过文件分享或私有附件。","No file shares or private attachments yet.","ファイル共有や非公開の添付ファイルはまだありません。"],
  'noMatch': ["当前筛选条件下没有匹配的分享记录。","No shares match your filters.","条件に一致する共有はありません。"],
  'noName': ["文件名暂不可用","File name unavailable","ファイル名を取得できません"],
  'view': ["查看","View","表示"],
  'revocation': ["撤销后分享链接立即失效","Revoking immediately disables the link","取り消すとリンクは直ちに無効になります"],
  'later': ["请稍后重试","Try again later","しばらくしてから再試行してください"],
  'removed': ["已清理失效的旧上传任务，请重新选择原文件继续。","Old session removed. Select the original file again.","古いセッションを削除しました。元のファイルを選び直してください。"],
  'selectAgain': ["旧上传任务已过期，请重新选择原文件继续。","Upload expired. Select the original file again.","アップロードの期限が切れました。元のファイルを選び直してください。"],
  'viewList': ["该分享受访问密码保护，请输入访问密码以查看文件列表。","This share requires a password to view the file list.","ファイル一覧を見るには共有パスワードを入力してください。"],
  'passwordError': ["需要输入正确的访问密码才能查看此分享。","Enter the correct password to open this share.","正しいパスワードを入力してください。"],
  'cancelPassword': ["已取消输入分享密码。","Password entry cancelled.","パスワードの入力をキャンセルしました。"],
  'wrongPassword': ["访问密码不正确，请重试。","Incorrect password. Try again.","パスワードが違います。再試行してください。"],
  'notFound': ["分享不存在或已过期。","Share not found or expired.","共有が見つからないか、期限切れです。"],
  'revoked': ["分享已撤销。","Share revoked.","共有を取り消しました。"],
  'revokeError': ["撤销失败。","Couldn’t revoke share.","共有を取り消せませんでした。"],
  'noPending': ["没有未完成的云端上传任务。","No unfinished cloud uploads.","未完了のクラウドアップロードはありません。"],
  'current': ["当前活跃队列","Active queue","現在のキュー"],
  'expired': ["已过期","Expired","期限切れ"],
  'reserved': ["云端预留中","Reserved in cloud","クラウドで予約中"],
  'release': ["释放预留","Release reservation","予約を解放"],
  'freed': ["云端上传预留已释放；本机文件仍可重新选择继续。","Upload space released. Select your local files again to continue.","クラウドの予約容量を解放しました。端末のファイルを再選択すると続行できます。"],
  'laterRelease': ["释放请求暂未成功，已保留并将在联网后重试。","Couldn’t release space yet. Request saved for retry when online.","容量を解放できませんでした。リクエストを保存し、再接続後に再試行します。"],
  'cancelRelease': ["取消已保存，云端预留释放失败；联网后会重试，剩余文件暂不上传。","Cancellation saved. Couldn’t release cloud storage. We’ll retry when online. Remaining files won’t upload yet.","キャンセルを保存しました。予約容量の解放に失敗したため、オンラインで再試行します。残りのアップロードは保留します。"],
  'copiedShare': ["分享链接已复制。","Share link copied.","共有リンクをコピーしました。"],
  'copyHint': ["复制失败，请点击查看后复制。","Copy failed. Open the share to copy the link.","コピーできませんでした。共有を開いてコピーしてください。"],
  'failure': ["失败","Failed","失敗"],
  'copiedLink': ["链接已复制。","Link copied.","リンクをコピーしました。"],
  'copyManually': ["复制失败，请手动复制。","Copy failed. Copy the link manually.","コピーできません。手動でコピーしてください。"],
  'copyFailed': ["复制失败","Copy failed","コピー失敗"],
  'badQuota': ["配额响应不完整","Incomplete quota response","容量情報が不完全です"],
  'enterPassword': ["请输入访问密码","Enter access password","アクセス用パスワードを入力"],
  'verifying': ["正在验证密码…","Checking password…","パスワードを確認中…"],
  'complete': ["下载完成。","Download complete.","ダウンロードが完了しました。"],
  'retryDownload': ["下载未完成，请重试。","Download incomplete. Try again.","ダウンロードが完了していません。再試行してください。"],
  'downloading': ["正在下载。","Downloading.","ダウンロード中です。"],
  'invalid': ["分享链接格式无效或已损坏。","Invalid or damaged share link.","共有リンクが無効または破損しています。"],
  'invalidLink': ["分享链接无效。","Invalid share link.","共有リンクが無効です。"],
  'loadingShares': ["正在加载当前账户的分享与附件…","Loading this account’s shares and attachments…","このアカウントの共有と添付ファイルを読み込み中…"],
  'loadingTasks': ["正在加载当前账户的上传任务…","Loading this account’s uploads…","このアカウントのアップロードを読み込み中…"],
  'limits': ["单次最多 {count} 个文件 · 单批上限 {max} · 当前可用配额 {left} · 分片 {part}","Up to {count} files · {max} per batch · {left} available · {part} per part","最大{count}ファイル・1回の上限 {max}・空き容量 {left}・分割サイズ {part}"],
  'quota': ["已存储 {stored} · 上传预留 {reserved} · 总计 {used} / {limit}","Stored {stored} · Reserved for uploads {reserved} · Total {used} / {limit}","保存済み {stored}・アップロード予約 {reserved}・合計 {used} / {limit}"],
  'usage': ["已用 {used} / {limit}","Used {used} / {limit}","使用済み {used} / {limit}"],
  'maxDownloads': ["最多 {count} 次","Up to {count} downloads","最大{count}回"],
  'progress': ["正在分片上传（{active}/{total} 个文件进行中）","Uploading parts ({active}/{total} files in progress)","分割アップロード中（{total}件中{active}件を転送中）"],
  'pending': ["已就绪 {count} 个文件，准备开始上传","Ready to upload: {count}","{count}件のアップロードを開始します"],
  'eta': ["预计剩余 {seconds}s","About {seconds}s left","残り約{seconds}秒"],
  'fileProgress': ["{name} 上传进度","Upload progress for {name}","{name} のアップロード進捗"],
  'remaining': [" · 剩余 {time}"," · {time} left","・残り{time}"],
  'privateUntil': ["仅当前账户可访问，{time} 到期。","Only this account can access the attachment. Expires {time}.","このアカウントだけがアクセスできます。有効期限：{time}"],
  'expires': ["{time} 到期","Expires {time}","期限：{time}"],
  'singleUse': ["阅后即焚（限 1 次 · 已下载 {count}/1 次）","Single use · Downloads {count}/1","1回限り・ダウンロード {count}/1回"],
  'downloadCount': ["下载 {count} / {max} 次","Downloads: {count} / {max}","ダウンロード {count} / {max}回"],
  'grants': ["已授权 {count} / {max} 次","Authorized: {count} / {max}","許可済み {count} / {max}回"],
  'requestError': ["请求失败（HTTP {status}）","Request failed (HTTP {status})","リクエスト失敗（HTTP {status}）"],
  'reselect': ["当前本机队列中有 {count} 个文件保留了已确认分片，回到「发送文件」重新选择同名原文件即可断点续传。","Files with saved parts on this device: {count}. In Send files, choose the original files with the same names to resume.","確認済みの分割データが端末内に{count}件あります。「ファイルを送信」で同名の元ファイルを選択すると再開できます。"],
  'rejected': ["未加入传输队列的文件数：{count}。请先调整或清理后重试。","Files not added to the queue: {count}. Adjust your selection or free up space and try again.","転送キューに追加できなかったファイルは{count}件です。選択内容または空き容量を確認して、もう一度お試しください。"],
  'moreRejected': ["其余 {count} 个文件同样超出当前限制","Additional files over the limit: {count}","ほか{count}件のファイルも制限を超えています"],
  'batchCount': ["已达单批数量上限（最多 {count} 个文件）","File limit reached (up to {count} per batch)","1回の転送上限（{count}件）に達しました"],
  'batchSize': ["超出单批总体积上限（{size}）","Batch size exceeds {size}","合計サイズが1回の転送上限（{size}）を超えています"],
  'meterBlocked': ["无法预占新增存储费用。请核对钱包余额、消费上限和并发上传。","Could not reserve storage. Check your wallet, spending limit and active uploads.","追加容量を確保できません。残高、利用上限、同時アップロードをご確認ください。"],
  'quotaLeft': ["超出当前可用存储配额（可用 {size}）","Not enough storage ({size} available)","保存容量が足りません（空き容量：{size}）"],
  'rejectReason': ["未加入队列的文件数：{count}。{reason}","Files not queued: {count}. {reason}","キューに追加できなかったファイルは{count}件です。{reason}"],
  'secure': ["安全下载","Secure download","安全にダウンロード"],
  'revoking': ["撤销中…","Revoking…","取り消し中…"],
  'listFailed': ["分享列表加载失败：{reason}","Couldn’t load shares: {reason}","共有一覧を読み込めませんでした：{reason}"],
  'reservedSize': ["预留 {size}","{size} reserved","予約済み {size}"],
  'uploadedSize': ["已上传 {size}","{size} uploaded","アップロード済み {size}"],
  'createdAt': ["{time} 创建","Created {time}","作成日時：{time}"],
  'currentQueue': ["当前队列","Current queue","現在のキュー"],
  'sessionsFailed': ["未完成上传暂时无法读取：{reason}","Can’t load unfinished uploads: {reason}","未完了のアップロードを読み込めません：{reason}"],
  'quotaFailed': ["配额刷新失败，保留上次结果：{reason}","Showing the last quota because the refresh failed: {reason}","容量を更新できないため、前回の値を表示しています：{reason}"],
  'downloadingSize': ["正在下载 {received} / {size}","Downloading {received} / {size}","ダウンロード中 {received} / {size}"],
};
const ui = (id, params) => id.startsWith('transferUI.')
  ? translate(transferUICopy, id.slice(11), params) : commonText(id,params);
import { randomId } from "../core/capabilities.js?release=20261221-aeris-v70-accounts";
import { ACCOUNT_SESSION_KEY, accountSessionHeaders, isThewyjAndroidApp } from "../core/session.js?release=20261221-aeris-v70-accounts";
import { getSafeStorage } from "../core/storage.js?release=20261221-aeris-v70-accounts";
import { withInteractionFeedback } from "../core/perf.js?release=20261221-aeris-v70-accounts";
import { createTransferUpdateScheduler } from "./updates.js?release=20261221-aeris-v70-accounts";
import { putPartWithRecovery } from "./upload-part.js?release=20261221-aeris-v70-accounts";
import { reconcileKeyedRows } from "../core/keyed-list.js?release=20261221-aeris-v70-accounts";
import { attachFileDropFeedback } from "../core/motion.js?release=20261221-aeris-v70-accounts";

/** Rendering and click behaviour share one authoritative item action. */
export function transferItemAction(item) {
  if (item?.paused) return "resume";
  if (item?.status === "preparing") return "preparing";
  if (item?.status === "uploading") return "pause";
  if (item?.status === "error") return "retry";
  if (item?.status === "pending") return "resume";
  return "none";
}

/** Pause is an intent flag even after interrupted PUTs settle to pending. */
export function transferItemStatusLabel(item) {
  if (item?.paused && !["done", "cancelled"].includes(item.status)) return ui('transferUI.paused');
  return { pending: ui('transferUI.waiting'), uploading: ui('transferUI.uploading'), confirming: ui('transferUI.confirming'), paused: ui('transferUI.paused'), done: ui('transferUI.uploaded'), error: ui('transferUI.failed'), cancelled: ui('transferUI.cancelled') }[item?.status] || ui('ledger.preparing');
}

/** Ids of the queue items a session was opened for. */
export function sessionBatchIds(queue) {
  return (Array.isArray(queue) ? queue : [])
    .filter((item) => item && item.status !== "cancelled")
    .map((item) => String(item.id || ""))
    .filter(Boolean);
}


function formatBytes(bytes) {
  const value = Number(bytes || 0);
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KiB`;
  if (value < 1024 * 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MiB`;
  return `${(value / 1024 / 1024 / 1024).toFixed(2)} GiB`;
}

function formatQuotaBytes(bytes) {
  const value = Number(bytes || 0);
  return value < 1024 * 1024 ? (value === 0 ? "0 MiB" : `${(value / 1048576).toFixed(2)} MiB`) : formatBytes(value);
}

function safeFileRelativePath(file) {
  const full = String(file.aerisRelativePath || file.webkitRelativePath || file.relativePath || file.name || "").replace(/\\/g, "/");
  const parts = full.split("/").filter((part) => part && part !== "." && part !== "..");
  return parts.length ? parts.join("/") : String(file.name || "unnamed");
}

function fileTypeIconSvg(fileName) {
  const ext = String(fileName || "").split(".").pop()?.toLowerCase() || "";
  if (["png", "jpg", "jpeg", "webp", "gif", "svg", "avif", "bmp"].includes(ext)) {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>';
  }
  if (["zip", "rar", "7z", "tar", "gz", "bz2", "xz"].includes(ext)) {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 8v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8"/><path d="M10 12h4"/><path d="M3 4h18v4H3z"/></svg>';
  }
  if (["mp4", "mov", "webm", "mkv", "avi", "mp3", "wav", "flac", "aac", "ogg"].includes(ext)) {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3V9z"/></svg>';
  }
  if (["json", "csv", "ts", "js", "mjs", "py", "html", "css", "md", "yaml", "yml", "xml", "sql"].includes(ext)) {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m8 9-4 3 4 3"/><path d="m16 9 4 3-4 3"/><path d="m13 7-2 10"/></svg>';
  }
  if (["pdf", "doc", "docx", "txt", "rtf", "xls", "xlsx", "ppt", "pptx"].includes(ext)) {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>';
}

function canPreview(file) {
  if (file.preview_policy !== "preview" || !["header_verified","content_verified"].includes(file.validation_status)) return false;
  return (file.size_bytes <= 256 * 1024 && /\.(txt|md|csv|json|log)$/i.test(file.file_name)) ||
    (file.size_bytes <= 4 * 1024 * 1024 && /\.(png|jpe?g|webp)$/i.test(file.file_name) && /^image\/(png|jpeg|webp)$/.test(file.mime_type));
}

export function createTransferController({
  onActivity,
  storage = getSafeStorage("localStorage"),
  account = () => null,
  hasEntitlement = () => false,
  isSuperAdmin = () => false,
  navigate = () => {},
  appVersion = "",
}) {
  let initialized = false;
  let visible = false;
  let activeTab = "send";
  let publishingShare = false;
  let transferNotice = "";
  let queue = [];
  let queueOwner = "";
  let activeSession = null;
  let currentShare = null;
  let ownedShareIds = new Set();
  let loadedShares = [];
  let sharesSearchQuery = "";
  let sharesFilter = "all";
  let ownerGeneration = 0;
  let sharesListGeneration = 0;
  let quotaGeneration = 0;
  const revokingShares = new Set();
  const downloadGrants = new Map();
  const unlockedSharePasswords = new Map();
  let shareRequestGeneration = 0;
  let serverSessions = [];
  let running = false;
  let rerunRequested = false;
  let sessionOpening = null;
  let cleanupOwner = "";
  let cleanupPending = new Set();
  let cleanupInFlight = null;
  let capabilities = { storage_limit_bytes: 500 * 1024 * 1024,
    stored_bytes: 0, reserved_bytes: 0, used_bytes: 0,
    max_share_bytes: 5 * 1024 * 1024 * 1024, max_files_per_share: 500, part_size_bytes: PART_SIZE_HINT };
  let progressNodes = new Map();
  let activePasswordResolver = null;
  let passwordForFileList = false;
  let recipientFailure = null;
  let passwordLastTrigger = null;
  let activePutSlots = 0;
  const putWaiters = [];
  const updates = createTransferUpdateScheduler({
    generation: () => ownerGeneration,
    updateProgress: () => visible ? patchQueueProgress() : updateOverallProgress(true),
    persist: writeQueue,
  });

  async function acquirePutSlot(signal) {
    if (signal?.aborted) throw Object.assign(new Error(ui('transferUI.stopped')), { name: "AbortError", code: "request_aborted" });
    if (activePutSlots < MAX_ACTIVE_PUTS) {
      activePutSlots += 1;
      return;
    }
    await new Promise((resolve, reject) => {
      const entry = {
        resolve: () => {
          signal?.removeEventListener("abort", onAbort);
          resolve();
        },
      };
      const onAbort = () => {
        const idx = putWaiters.indexOf(entry);
        if (idx >= 0) putWaiters.splice(idx, 1);
        reject(Object.assign(new Error(ui('transferUI.stopped')), { name: "AbortError", code: "request_aborted" }));
      };
      signal?.addEventListener("abort", onAbort, { once: true });
      putWaiters.push(entry);
    });
  }

  function releasePutSlot() {
    while (putWaiters.length) {
      const next = putWaiters.shift();
      if (next) {
        next.resolve();
        return;
      }
    }
    activePutSlots = Math.max(0, activePutSlots - 1);
  }

  function itemInFlightBytes(item) {
    if (!item?._partWire || item.paused || item.status === "cancelled" || item.status === "done") return 0;
    let sum = 0;
    for (const v of item._partWire.values()) sum += Number(v) || 0;
    return sum;
  }

  function itemLiveUploadedBytes(item) {
    if (!item) return 0;
    if (item.status === "done") return Number(item.size || 0);
    return Math.min(Number(item.size || 0), Number(item.uploaded || 0) + itemInFlightBytes(item));
  }

  function itemDisplayPercent(item) {
    if (!item) return 0;
    const size = Number(item.size || 0);
    if (item.status === "done") return 100;
    if (!size) return 0;
    const bytes = (item.status === "uploading" || item.status === "confirming")
      ? itemLiveUploadedBytes(item)
      : Number(item.uploaded || 0);
    return Math.min(99, Math.round((bytes / size) * 100));
  }

  function recordItemWireProgress(item) {
    if (!item || item.paused || item.status !== "uploading") return;
    const now = Date.now();
    const liveBytes = itemLiveUploadedBytes(item);
    const samples = (item._wireSamples = Array.isArray(item._wireSamples) ? item._wireSamples : []);
    const last = samples[samples.length - 1];
    if (!last || now - last.t >= 120 || liveBytes > last.bytes) {
      if (!last || now - last.t >= 120) samples.push({ t: now, bytes: liveBytes });
      else last.bytes = liveBytes;
    }
    const cutoff = now - 3500;
    while (samples.length > 2 && samples[1].t <= cutoff) samples.shift();
    const oldest = samples[0];
    if (oldest && now - oldest.t >= 200) {
      const delta = liveBytes - oldest.bytes;
      const elapsedSec = (now - oldest.t) / 1000;
      if (delta > 0 && elapsedSec > 0) {
        const instantSpeed = delta / elapsedSec;
        item.speed = Number(item.speed) > 0 ? item.speed * 0.45 + instantSpeed * 0.55 : instantSpeed;
        const remaining = Math.max(0, Number(item.size || 0) - liveBytes);
        item.eta = remaining > 0 ? remaining / Math.max(1, item.speed) : 0;
      }
    }
    if ((visible || onActivity) && !document.hidden && document.documentElement?.dataset?.androidWebActive !== "false") {
      updates.progress();
    }
  }

  const element = (id) => document.getElementById(id);
  const authenticated = () => Boolean(account()?.id);

  function guestId() {
    let value = String(storage.getItem(GUEST_ID_KEY) || "").trim();
    if (!/^guest:[A-Za-z0-9-]{16,80}$/.test(value)) {
      value = `guest:${randomId()}`;
      storage.setItem(GUEST_ID_KEY, value);
    }
    return value;
  }

  function headers(extra = {}, includeBody = false) {
    const value = {
      ...accountSessionHeaders(storage.getItem(ACCOUNT_SESSION_KEY)),
      ...extra,
    };
    if (!authenticated()) value["X-Transfer-Guest-Id"] = guestId();
    if (includeBody && (value["X-Session-Token"] || value["X-Aeris-Session-Context"])) value["Content-Type"] = "application/json";
    return value;
  }

  async function request(path, options = {}) {
    const init = { method: options.method || "GET", headers: headers(options.headers, options.body !== undefined) };
    if (options.body !== undefined) init.body = JSON.stringify(options.body);
    if (options.bytes) init.body = options.bytes;
    const response = await fetch(path, init);
    const contentType = response.headers.get("Content-Type") || "";
    const payload = contentType.startsWith("application/json") ? await response.json().catch(() => ({})) : null;
    if (!response.ok) {
      const unfunded=capabilities.shared?.metered && payload?.code==="transfer_storage_quota_exceeded";
      const error = new Error(unfunded ? ui("transferUI.meterBlocked")
        : responseMessage(payload,path) || ui('transferUI.requestError',{status:response.status}));
      error.code = payload?.code || "request_failed";
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  function writeQueue() {
    const value = { account: authenticated() ? String(account().id) : `guest:${guestId()}`, queue };
    const serializable = {
      account: value.account,
    queue: queue.map(({ file, controller, controllers, activeUploads, ...item }) => item),
    };
    storage.setItem(transferQueueStorageKey(value.account), JSON.stringify(serializable));
  }

  // Allocation, pause/error/done and cleanup boundaries stay immediately durable.
  function persistQueue() { updates.persistNow(); }

  function currentOwner() {
    return authenticated() ? String(account().id) : `guest:${guestId()}`;
  }

  function restoreCleanupQueue() {
    const owner = currentOwner();
    if (cleanupOwner === owner) return;
    cleanupOwner = owner;
    try {
      const saved = JSON.parse(storage.getItem(transferCleanupStorageKey(owner)) || "[]");
      cleanupPending = new Set(Array.isArray(saved)
        ? saved.filter((id) => /^[A-Za-z0-9_-]{16,80}$/.test(id)).slice(0, 200) : []);
    } catch (_) {
      cleanupPending = new Set();
    }
  }

  function persistCleanupQueue() {
    storage.setItem(transferCleanupStorageKey(cleanupOwner), JSON.stringify([...cleanupPending]));
  }

  function restoreQueue() {
    try {
      const owner = authenticated() ? String(account().id) : `guest:${guestId()}`;
      if (!shouldAdoptStoredQueue(owner, queueOwner)) return;
      // The owner really changed: stop the previous owner's in-flight uploads
      // before their queue is replaced. Their session and parts belong to the
      // old owner and must not be attached to the new owner's account.
      for (const item of queue) {
        if (!item.file) continue;
        item.status = "cancelled";
        try {
          item.controllers?.forEach((controller) => controller.abort());
          item.controllers?.clear?.();
          item.controller?.abort?.();
        } catch (_) { /* controller already settled */ }
      }
      queueOwner = owner;
      transferNotice = "";
      activeSession = null;
      const primarySaved = JSON.parse(storage.getItem(transferQueueStorageKey(owner)) || "{}");
      // One-time import of the pre-account-scoping payload, only when it really
      // belongs to this owner (multi-account isolation: another account's queue
      // must never be adopted, and this account's queue must survive a switch).
      const legacyRaw = (!primarySaved.account || !Array.isArray(primarySaved.queue))
        ? storage.getItem(QUEUE_STORAGE_KEY)
        : "";
      const legacySaved = legacyRaw ? JSON.parse(legacyRaw || "{}") : null;
      const restored = restoreQueueStateForOwner(owner, primarySaved, legacySaved);
      queue = restored.queue;
      if (restored.adopted) persistQueue();
    } catch (_) {
      queue = [];
    }
  }


  function maxFilesLimit() {
    return Math.max(1, Number(capabilities.max_files_per_share || 500));
  }

  function maxShareBytesLimit() {
    return Math.max(1024, Number(capabilities.max_share_bytes || (5 * 1024 * 1024 * 1024)));
  }

  function effectiveRemainingQuota() {
    if (capabilities.shared?.metered && !capabilities.expansion?.deadline) return maxShareBytesLimit();
    const limit = Number(capabilities.storage_limit_bytes || 0);
    if (!limit) return 0;
    const used = Number(capabilities.used_bytes ?? (Number(capabilities.stored_bytes || 0) + Number(capabilities.reserved_bytes || 0)));
    const sessionReserved = activeSession?.id ? Number(activeSession.totalBytes || 0) : 0;
    return Math.max(0, limit - Math.max(0, used - sessionReserved));
  }

  function syncTabUi(pushState = false) {
    const page = element("transferPage");
    const isRecipient = recipientShareId() !== null;
    if (page) {
      page.dataset.transferMode = isRecipient ? "recipient" : "sender";
      page.dataset.transferTab = activeTab;
    }
    element("transferRecipientBar")?.classList.toggle("hidden", !isRecipient);
    const tabs = [
      { key: "send", tab: element("transferTabSend"), panel: element("transferSendPanel") },
      { key: "shares", tab: element("transferTabShares"), panel: element("transferSharesPanel") },
      { key: "unfinished", tab: element("transferTabUnfinished"), panel: element("transferUnfinishedPanel") },
    ];
    for (const entry of tabs) {
      const selected = !isRecipient && activeTab === entry.key;
      if (entry.tab) {
        entry.tab.classList.toggle("active", selected);
        entry.tab.setAttribute("aria-selected", selected ? "true" : "false");
        entry.tab.tabIndex = selected ? 0 : -1;
      }
      if (entry.panel) entry.panel.classList.toggle("hidden", !selected);
    }
    if (pushState && !isRecipient && location.pathname === "/transfer") {
      try {
        history.replaceState({ ...(history.state || {}), aerisTransferTab: activeTab }, "");
      } catch (_) {}
    }
  }

  function setActiveTab(tab, { pushState = true } = {}) {
    if (!["send", "shares", "unfinished"].includes(tab)) return;
    activeTab = tab;
    syncTabUi(pushState);
  }

  function updateTabCounts() {
    const sendCount = queue.filter((i) => i.status !== "cancelled").length;
    const sharesCount = loadedShares.filter((s) => s.state !== "revoked").length;
    const unfinishedCount = serverSessions.length + queue.filter((i) => i.needsFile).length;
    const setBadge = (id, count) => {
      const node = element(id);
      if (!node) return;
      node.textContent = String(count);
      node.classList.toggle("hidden", count <= 0);
    };
    setBadge("transferTabSendCount", sendCount);
    setBadge("transferTabSharesCount", sharesCount);
    setBadge("transferTabUnfinishedCount", unfinishedCount);
  }

  function expiryTime(value) {
    return formatDateTime(new Date(value), {dateStyle:'medium',timeStyle:'long',hourCycle:'h23'});
  }

  function renderLimits(labelsOnly = false) {
    const partSize = Number(capabilities.part_size_bytes || PART_SIZE_HINT);
    const limit = Number(capabilities.storage_limit_bytes || 0);
    if (!limit && capabilities.ok === undefined) {
      setText("transferLimitsLine", ui('transferUI.loading'));
    } else {
      const remaining = effectiveRemainingQuota();
      setText(
        "transferLimitsLine",
        ui('transferUI.limits',{count:maxFilesLimit(),max:formatBytes(maxShareBytesLimit()),left:capabilities.shared?.metered
          ? (displayLanguage()==="en"?"Pay as you go":displayLanguage()==="ja"?"従量制":"按量计费")
          : formatBytes(remaining),part:formatBytes(partSize)}),
      );
    }
    const expiry = element("transferExpiry");
    const guestHint = element("transferGuestExpiryHint");
    const isGuest = !authenticated();
    if(expiry && !labelsOnly) {
      const prior=expiry.querySelector('option[value="30"]');
      if(prior && !isGuest) element('transferOneTime').checked=false;
      prior?.remove();
      if(isGuest && capabilities.trial){
        expiry.add(new Option('30 min','30'));expiry.value='30';
        element('transferOneTime').checked=true;
      }
    }
    if (expiry && !labelsOnly) {
      for (const option of [...expiry.options]) {
        const mins = Number(option.value || 0);
        option.disabled = isGuest && mins > DEFAULT_EXPIRY_MINUTES;
      }
      if (isGuest && Number(expiry.value || 0) > DEFAULT_EXPIRY_MINUTES) {
        expiry.value = String(DEFAULT_EXPIRY_MINUTES);
      }
    }
    if (guestHint) {
      guestHint.textContent = isGuest ? (capabilities.trial ? ui('transferUI.trialGuest') : ui('transferUI.guest')) : "";
      guestHint.classList.toggle("hidden", !isGuest);
    }
    renderConfigSummary(labelsOnly);
  }

  function updateOverallProgress(activityOnly = false) {
    const panel = element("transferProgressPanel");
    if (!panel) return;
    const activeItems = queue.filter((item) => item.status !== "cancelled");
    const totalBytes = activeItems.reduce((sum, item) => sum + Number(item.size || 0), 0);
    const uploadedBytes = activeItems.reduce((sum, item) => sum + itemLiveUploadedBytes(item), 0);
    const allDone = activeItems.length > 0 && activeItems.every((i) => i.status === "done");
    const percent = allDone ? 100 : (totalBytes > 0 ? Math.min(99, Math.round((uploadedBytes / totalBytes) * 100)) : 0);

    let tone = "waiting";
    let stageTitle = ui('transfer.waiting');
    let activeStage = "";
    const doneStages = new Set();
    const errorStages = new Set();

    const anyError = activeItems.some((i) => i.status === "error");
    const anyNeedsFile = activeItems.some((i) => i.needsFile);
    const anyUploading = activeItems.some((i) => i.status === "uploading" && !i.paused);
    const anyPreparing = activeItems.some((i) => i.status === "preparing" && !i.paused);
    const anyConfirming = activeItems.some((i) => i.status === "confirming");
    const anyPaused = activeItems.some((i) => i.paused && i.status !== "done");

    if (onActivity && queueOwner && (authenticated() ? queueOwner === String(account().id) : queueOwner.startsWith("guest:"))) {
      const total = activeItems.length;
      const failed = activeItems.filter(item => item.status === "error").length;
      const done = activeItems.filter(item => item.status === "done").length;
      let state;
      if (transferNotice === "publishing") state = "publishing";
      else if (!total) state = transferNotice;
      else if (anyError || transferNotice === "error") state = "error";
      else if (allDone) state = transferNotice === "shareError" ? "shareError" : "ready";
      else if (anyUploading) state = "uploading";
      else if (anyConfirming) state = "confirming";
      else if (anyPreparing || sessionOpening) state = "working";
      else if (anyNeedsFile) state = "missing";
      else if (anyPaused) state = "paused";
      else state = "pending";
      const measured = totalBytes > 0 && (state === "uploading" || state === "paused");
      onActivity(state ? {state, total, failed, done, percent: measured ? percent : null} : null);
    }
    if (activityOnly) return;

    if (publishingShare) {
      tone = "active";
      stageTitle = ui('transferUI.verify');
      ["prepare", "session", "upload", "confirm"].forEach((s) => doneStages.add(s));
      activeStage = "share";
    } else if (allDone) {
      tone = "complete";
      stageTitle = ui('transferUI.ready');
      ["prepare", "session", "upload", "confirm"].forEach((s) => doneStages.add(s));
      activeStage = "share";
    } else if (anyConfirming) {
      tone = "active";
      stageTitle = ui('transferUI.confirm');
      ["prepare", "session", "upload"].forEach((s) => doneStages.add(s));
      activeStage = "confirm";
    } else if (anyUploading) {
      tone = "active";
      const uploadingCount = activeItems.filter((i) => i.status === "uploading" && !i.paused).length;
      stageTitle = ui('transferUI.progress',{active:uploadingCount,total:activeItems.length});
      ["prepare", "session"].forEach((s) => doneStages.add(s));
      activeStage = "upload";
    } else if (anyPreparing || sessionOpening) {
      tone = "active";
      if (activeSession?.id) {
        doneStages.add("prepare");
        activeStage = "session";
        stageTitle = ui('transferUI.prepare');
      } else {
        activeStage = "prepare";
        stageTitle = ui('transferUI.session');
      }
    } else if (anyError) {
      tone = "error";
      stageTitle = ui('transferUI.someFailed');
      errorStages.add("upload");
    } else if (anyNeedsFile) {
      tone = "paused";
      stageTitle = ui('transferUI.restored');
      if (activeSession?.id) {
        doneStages.add("prepare");
        doneStages.add("session");
      }
    } else if (anyPaused) {
      tone = "paused";
      stageTitle = ui('transferUI.pausedHint');
      if (activeSession?.id) {
        doneStages.add("prepare");
        doneStages.add("session");
      }
    } else if (activeItems.length > 0) {
      tone = "waiting";
      stageTitle = ui('transferUI.pending',{count:activeItems.length});
      activeStage = "prepare";
    }

    const totalSpeed = activeItems.reduce((sum, item) => (
      item.status === "uploading" && !item.paused && Number(item.speed) > 0 ? sum + Number(item.speed) : sum
    ), 0);
    const remainingBytes = Math.max(0, totalBytes - uploadedBytes);
    const reliableEta = totalSpeed > 0 && remainingBytes > 0 ? Math.ceil(remainingBytes / totalSpeed) : 0;
    const telemetryParts = [];
    if (activeItems.length > 0) telemetryParts.push(ui('home.filesCount',{count:activeItems.length}));
    if (totalSpeed > 0) telemetryParts.push(`${formatBytes(totalSpeed)}/s`);
    if (reliableEta > 0) telemetryParts.push(ui('transferUI.eta',{seconds:reliableEta}));

    panel.dataset.tone = tone;
    setText("transferStageTitle", stageTitle);
    setText("transferTelemetryText", telemetryParts.join(" · "));
    setText("transferOverallPercent", `${percent}%`);
    const fill = element("transferOverallFill");
    if (fill) fill.style.transform = `scaleX(${(percent / 100).toFixed(4)})`;
    const ring = element("transferOverallRingCircle");
    if (ring) ring.style.strokeDashoffset = (94.25 * (1 - percent / 100)).toFixed(2);
    const bar = element("transferOverallProgressbar");
    if (bar) bar.setAttribute("aria-valuenow", String(percent));

    const pipeline = element("transferPipeline");
    if (pipeline) {
      pipeline.querySelectorAll("li").forEach((li) => {
        const s = li.dataset.stage;
        if (errorStages.has(s)) li.dataset.stepState = "error";
        else if (doneStages.has(s)) li.dataset.stepState = "done";
        else if (activeStage === s) li.dataset.stepState = "active";
        else delete li.dataset.stepState;
      });
    }
  }

  function renderQuota(labelsOnly = false) {
    const hasBreakdown = capabilities.stored_bytes !== undefined &&
      capabilities.reserved_bytes !== undefined;
    const stored = Number(capabilities.stored_bytes || 0);
    const reserved = Number(capabilities.reserved_bytes || 0);
    const used = Number(capabilities.used_bytes ?? (stored + reserved));
    const limit = Number(capabilities.storage_limit_bytes || 0);
    const text = (!limit && capabilities.ok === undefined)
      ? ui('transfer.quota')
      : (hasBreakdown
        ? ui('transferUI.quota',{stored:formatQuotaBytes(stored),reserved:formatQuotaBytes(reserved),used:formatQuotaBytes(used),limit:formatQuotaBytes(limit)})
        : ui('transferUI.usage',{used:formatQuotaBytes(used),limit:formatQuotaBytes(limit)}));
    setText("transferQuotaText", capabilities.shared ? sharedStorageText(capabilities.shared) : text);
    const progress = element("transferQuotaBar");
    if (progress) progress.hidden = Boolean(capabilities.shared?.unlimited || capabilities.shared?.metered);
    if (progress && Number(progress.max) !== Math.max(1, limit)) progress.max = Math.max(1, limit);
    if (progress && Number(progress.value) !== Math.min(limit, used)) progress.value = Math.min(limit, used);
    setText("transferUploadedBytes", formatBytes(queue.reduce((sum, item) => sum + (item.uploaded || 0), 0)));
    setText("transferTotalBytes", formatBytes(queue.reduce((sum, item) => sum + item.size, 0)));
    renderLimits(labelsOnly);
    updateOverallProgress();
    updateTabCounts();
  }

  function setText(id, value) {
    const node = element(id);
    if (node && node.textContent !== value) node.textContent = value;
  }

  function itemById(id) {
    return queue.find((item) => item.id === id);
  }

  function renderConfigSummary(labelsOnly = false) {
    const summary = element("transferConfigSummary");
    const locked = Boolean(activeSession?.id);
    const lockBadge = element("transferConfigLockBadge");
    if (lockBadge) {
      lockBadge.dataset.locked = locked ? "true" : "false";
      lockBadge.textContent = locked ? ui('transferUI.locked') : ui('transfer.before');
    }
    const isGuest = !authenticated();
    const oneTimeChecked = Boolean(element("transferOneTime")?.checked);
    const maxDlField = element("transferMaxDownloads");
    if (maxDlField && labelsOnly !== true) {
      if (oneTimeChecked) {
        if (!maxDlField.dataset.prevMaxDownloads && maxDlField.value && maxDlField.value !== "1") {
          maxDlField.dataset.prevMaxDownloads = maxDlField.value;
        }
        maxDlField.value = "1";
      } else if (maxDlField.dataset.prevMaxDownloads) {
        maxDlField.value = maxDlField.dataset.prevMaxDownloads;
        delete maxDlField.dataset.prevMaxDownloads;
      }
    }
    for (const id of ["transferExpiry", "transferPassword", "transferMaxDownloads", "transferOneTime"]) {
      const field = element(id);
      if (field) field.disabled = locked || (isGuest && capabilities.trial && id!=="transferPassword") || (id === "transferMaxDownloads" && oneTimeChecked);
    }
    if (!summary) return;
    const expiryEl = element("transferExpiry");
    const expiryLabel = expiryEl?.selectedOptions?.[0]?.textContent?.trim() || ui('transfer.day');
    const maxDl = oneTimeChecked ? 1 : Number(maxDlField?.value || 5);
    const parts = [expiryLabel, oneTimeChecked ? ui('transferUI.single') : ui('transferUI.maxDownloads',{count:maxDl})];
    if (element("transferPassword")?.value?.trim()) parts.push(ui('transferUI.needsPassword'));
    if (element("transferPrivate")?.checked && !isGuest) parts.push(ui('transferUI.private'));
    summary.textContent = parts.join(" · ");
  }

  function renderQueue(labelsOnly = false) {
    renderConfigSummary(labelsOnly);
    const dropZone = element("transferDropZone");
    if (dropZone) dropZone.dataset.hasFiles = queue.length > 0 ? "true" : "false";
    const privacy = element('transferPrivate');
    if (privacy && !labelsOnly) {
      privacy.disabled = !authenticated() || Boolean(activeSession?.id);
      if (activeSession?.accessScope) privacy.checked = activeSession.accessScope === 'private';
      setText('transferCompleteBtn',privacy.checked ? ui('transferUI.save') : ui('transfer.create'));
    }
    if (!labelsOnly) updates.cancelProgress();
    const list = element("transferQueue");
    if (!list) return;
    reconcileKeyedRows(list, queue, {
      key: item => item.id,
      // Numeric progress is patched by the existing rAF scheduler. A status
      // change in one file must not replace other uploading files or controls.
      signature: item => JSON.stringify([displayLanguage(), item.name, item.relativePath, item.size, item.status,
        item.error, item.needsFile, transferItemAction(item)]),
      empty: `<div class="transfer-empty">${escapeHtml(ui('transferUI.noFiles'))}</div>`,
      render: (item) => {
        const liveBytes = itemLiveUploadedBytes(item);
        const percent = itemDisplayPercent(item);
        const action = transferItemAction(item);
        const stateKey = item.paused && !["done", "cancelled"].includes(item.status) ? "paused" : (item.status || "pending");
        const phase = action === "preparing" ? " " + escapeHtml(ui("transferUI.starting")) : item.error ? ` · ${escapeHtml(item.error)}` : "";
        const primaryAction = action === "resume"
          ? `<button class="button-secondary" type="button" data-transfer-resume="${escapeHtml(item.id)}">${escapeHtml(ui('transferUI.resume'))}</button>`
          : action === "pause"
            ? `<button class="button-secondary" type="button" data-transfer-pause="${escapeHtml(item.id)}">${escapeHtml(ui('transferUI.pause'))}</button>`
            : action === "preparing"
              ? `<span class="transfer-item-state" data-status="preparing" role="status">${escapeHtml(ui('transferUI.preparing'))}</span>`
              : "";
        return `<article class="transfer-item" data-transfer-item="${escapeHtml(item.id)}" data-state="${escapeHtml(stateKey)}">
          <div class="tf-item-icon" aria-hidden="true">${fileTypeIconSvg(item.name)}</div>
          <div class="transfer-item-main">
            <div class="transfer-item-heading">
              <strong class="tf-item-name" title="${escapeHtml(item.relativePath)}" data-transfer-expand-path="${escapeHtml(item.id)}">${escapeHtml(item.name)}</strong>
              <span class="transfer-item-state" data-status="${escapeHtml(stateKey)}">${escapeHtml(transferItemStatusLabel(item))}</span>
              <span class="transfer-item-percent tabular-nums">${percent}%</span>
            </div>
            <small>${escapeHtml(item.relativePath)} · ${formatBytes(liveBytes)} / ${formatBytes(item.size)}${item.speed ? ` · ${formatBytes(item.speed)}/s` : ""}${item.eta ? ui('transferUI.remaining',{time:ui('share.seconds',{count:Math.ceil(item.eta)})}) : ""}${item.needsFile ? " " + escapeHtml(ui("transferUI.sameFile")) : ""}${phase}</small>
            <progress max="100" value="${percent}" aria-label="${escapeHtml(ui('transferUI.fileProgress',{name:item.name}))}"></progress>
          </div>
          <div class="transfer-item-actions">
            ${primaryAction}
            ${action === "retry" ? `<button class="button-secondary" type="button" data-transfer-retry="${escapeHtml(item.id)}">${escapeHtml(ui('common.retry'))}</button>` : ""}
            <button class="button-ghost danger-text" type="button" data-transfer-cancel="${escapeHtml(item.id)}">${escapeHtml(ui('common.cancel'))}</button>
          </div>
        </article>`;
      },
    });
    progressNodes = new Map();
    list.querySelectorAll?.("[data-transfer-item]").forEach((row) => {
      progressNodes.set(row.dataset.transferItem, {
        row, detail: row.querySelector?.("small"), progress: row.querySelector?.("progress"), percent: row.querySelector?.(".transfer-item-percent"),
      });
    });
    const complete = queue.length > 0 && queue.every((item) => item.status === "done");
    if (!labelsOnly) element("transferCompleteBtn").disabled = !complete;
    patchQueueProgress(labelsOnly);
    updateTabCounts();
  }

  function patchQueueProgress(labelsOnly = false) {
    for (const item of queue) {
      if (item.status !== "uploading") continue;
      const nodes = progressNodes.get(item.id);
      if (!nodes?.row.isConnected) continue;
      const liveBytes = itemLiveUploadedBytes(item);
      const percent = itemDisplayPercent(item);
      const text = `${item.relativePath} · ${formatBytes(liveBytes)} / ${formatBytes(item.size)}`
        + (item.speed ? ` · ${formatBytes(item.speed)}/s` : "")
        + (item.eta ? ui('transferUI.remaining',{time:ui('share.seconds',{count:Math.ceil(item.eta)})}) : "");
      if (nodes.detail && nodes.detail.textContent !== text) nodes.detail.textContent = text;
      if (nodes.progress && Number(nodes.progress.value) !== percent) nodes.progress.value = percent;
      if (nodes.percent && nodes.percent.textContent !== `${percent}%`) nodes.percent.textContent = `${percent}%`;
    }
    renderQuota(labelsOnly);
    updateOverallProgress();
  }

  function setMessage(message, tone = "") {
    const target = element("transferMessage");
    if (!target) return;
    target.textContent = message;
    target.dataset.tone = tone;
  }

  function showValidationErrors(rejections) {
    const banner = element("transferValidationBanner");
    const list = element("transferValidationList");
    if (!banner || !list) return;
    if (!rejections.length) {
      banner.classList.add("hidden");
      list.innerHTML = "";
      return;
    }
    setText("transferValidationTitle", ui("transferUI.rejected",{count:rejections.length}));
    list.innerHTML = rejections.slice(0, 12).map((entry) => (
      `<li><strong>${escapeHtml(entry.name)}</strong>：${escapeHtml(entry.reason)}</li>`
    )).join("") + (rejections.length > 12 ? `<li>${escapeHtml(ui('transferUI.moreRejected',{count:rejections.length-12}))}</li>` : "");
    banner.classList.remove("hidden");
  }

  function addFiles(fileList) {
    if (capabilities.expansion?.deadline) {
      setActiveTab("shares");
      element("transferExpansion")?.querySelector("summary")?.focus();
      return;
    }
    const rawFiles = [...(fileList || [])].filter(Boolean);
    if (!rawFiles.length) return;
    const rejections = [];
    const accepted = [];
    let reattached = false;

    const currentActiveCount = queue.filter((i) => i.status !== "cancelled").length;
    const currentBytes = queue.reduce((sum, i) => sum + (i.status !== "cancelled" ? Number(i.size || 0) : 0), 0);
    const maxFiles = maxFilesLimit();
    const maxBatchBytes = maxShareBytesLimit();
    const quotaRemaining = effectiveRemainingQuota();
    let projectedCount = currentActiveCount;
    let projectedBytes = currentBytes;

    for (const file of rawFiles) {
      const fileName = String(file.name || "unnamed");
      const relPath = safeFileRelativePath(file);
      if (!Number.isFinite(file.size) || file.size <= 0) {
        rejections.push({ name: fileName, reason: ui('transferUI.emptyFile') });
        continue;
      }
      const existing = queue.find((item) => item.needsFile && item.relativePath === relPath && item.size === file.size)
        || queue.find((item) => item.needsFile && item.name === fileName && item.size === file.size);
      if (existing) {
        existing.file = file;
        existing.needsFile = false;
        existing.status = existing.status === "error" ? "pending" : existing.status;
        reattached = true;
        continue;
      }
      if (projectedCount + 1 > maxFiles) {
        rejections.push({ name: relPath, reason: ui('transferUI.batchCount',{count:maxFiles}) });
        continue;
      }
      if (projectedBytes + file.size > maxBatchBytes) {
        rejections.push({ name: relPath, reason: ui('transferUI.batchSize',{size:formatBytes(maxBatchBytes)}) });
        continue;
      }
      if ((quotaRemaining > 0 || capabilities.shared) && projectedBytes + file.size > quotaRemaining) {
        rejections.push({ name: relPath, reason: ui('transferUI.quotaLeft',{size:formatBytes(quotaRemaining)}) });
        continue;
      }
      projectedCount += 1;
      projectedBytes += file.size;
      accepted.push({
        id: randomId(),
        file,
        name: fileName,
        relativePath: relPath,
        size: file.size,
        uploaded: 0,
        speed: 0,
        eta: 0,
        paused: false,
        status: "pending",
        sessionId: activeSession?.id || "",
        fileId: "",
        partSize: 0,
        partCount: 0,
        uploadedParts: [],
      });
    }

    if (accepted.length) queue.push(...accepted);
    showValidationErrors(rejections);
    if (rejections.length) {
      setMessage(ui('transferUI.rejectReason',{count:rejections.length,reason:rejections[0].reason}), 'warning');
    } else if (reattached || accepted.length) {
      setMessage("");
    }
    if (!reattached && !accepted.length) return;
    transferNotice = "";
    // Clear the previous completed share card once a new batch/file starts so the user never mistakes it for the new upload.
    if (currentShare && recipientShareId() === null) clearShare();
    persistQueue();
    renderQueue();
    void run();
  }

  async function ensureSession() {
    if (!activeSession) {
      const restoredSessionId = sessionIdForQueue(queue);
      if (restoredSessionId) activeSession = { id: restoredSessionId, expiresAt: "" };
    }
    const plan = sessionPlan(queue, activeSession);
    if (plan.reuse && activeSession) return activeSession;
    return openSessionForBatch(plan);
  }

  /**
   * Opens the session that matches the *current* queue. Everything uploaded into
   * the previous session is reset and re-uploaded: the upload protocol has no way
   * to move parts between sessions, so a new batch is an explicit re-upload
   * rather than a silent mix of two server sessions. The previous session is
   * aborted so no orphan session (and no ghost object) is left behind.
   */
  async function openSessionForBatch(plan) {
    // Serialize concurrent appends: two quick "add file" taps must never create
    // two sessions for the same batch.
    if (sessionOpening) {
      await sessionOpening.catch(() => {});
      const settled = sessionPlan(queue, activeSession);
      if (settled.reuse && activeSession) return activeSession;
    }
    const previous = activeSession;
    let openedPlan = plan;
    let openingIds = [];
    sessionOpening = (async () => {
      if (previous?.id) {
        if (!await abortSession(previous.id)) {
          throw new Error(ui('transferUI.reservation'));
        }
        resetQueueForStaleSession(queue, previous.id);
        if (activeSession?.id === previous.id) activeSession = null;
        persistQueue();
        renderQueue();
      }
      openedPlan = sessionPlan(queue, null);
      if (!openedPlan.fileCount) throw new Error(ui('transferUI.noQueue'));
      openingIds = sessionBatchIds(queue);
      const body = {
        minutes: Number(element("transferExpiry")?.value || DEFAULT_EXPIRY_MINUTES),
        max_downloads: Boolean(element("transferOneTime")?.checked) ? 1 : Number(element("transferMaxDownloads")?.value || 5),
        one_time: Boolean(element("transferOneTime")?.checked),
        password: String(element("transferPassword")?.value || ""),
        file_count: openedPlan.fileCount,
        total_bytes: openedPlan.totalBytes,
        idempotency_key: randomId(),
      };
      if (authenticated() && element('transferPrivate')?.checked) body.access_scope = 'private';
      if (!authenticated()) body.guest_id = guestId();
      return await request("/api/transfer/uploads", { method: "POST", body });
    })();
    let payload;
    try {
      payload = await sessionOpening;
    } finally {
      sessionOpening = null;
    }
    const batchIds = sessionBatchIds(queue);
    if (batchIds.length !== openingIds.length || batchIds.some((id, index) => id !== openingIds[index])) {
      await abortSession(payload.upload.id);
      throw new Error(ui('transferUI.changed'));
    }
    activeSession = {
      id: payload.upload.id,
      expiresAt: payload.upload.expires_at,
      accessScope: payload.upload.access_scope || 'share',
      fileCount: openedPlan.fileCount,
      totalBytes: openedPlan.totalBytes,
      batchIds,
    };
    for (const item of queue) {
      if (item.status === "cancelled") continue;
      if (String(item.sessionId || "") === activeSession.id) continue;
      item.sessionId = activeSession.id;
      // A different session cannot reuse this file's allocation: drop it and let
      // the pipeline re-upload the file into the new batch.
      item.fileId = "";
      item.partSize = 0;
      item.partCount = 0;
      item.uploadedParts = [];
      item.uploaded = 0;
      item.speed = 0;
      item.eta = 0;
      delete item.error;
      delete item.failedPart;
      if (item.status === "done" || item.status === "uploading") item.status = "pending";
    }
    persistQueue();
    renderQueue();
    void Promise.all([loadCapabilities(), loadUnfinishedSessions()]);
    if (plan.reason === "file-count-grew" || plan.reason === "size-changed") {
      setMessage(ui('transferUI.recreated'));
    }
    return activeSession;
  }

  /** Persist failed aborts; the server cron is the backstop when this page is gone. */
  async function abortSession(sessionId) {
    if (!sessionId) return true;
    restoreCleanupQueue();
    cleanupPending.add(sessionId);
    persistCleanupQueue();
    try {
      const body = {};
      if (!authenticated()) body.guest_id = guestId();
      await request(`/api/transfer/uploads/${sessionId}/abort`, { method: "POST", body });
      cleanupPending.delete(sessionId);
      persistCleanupQueue();
      return true;
    } catch (error) {
      if (error?.code === "transfer_session_not_found") {
        cleanupPending.delete(sessionId);
        persistCleanupQueue();
        return true;
      }
      return false;
    }
  }

  async function retryCleanupPending() {
    restoreCleanupQueue();
    if (!cleanupPending.size) return;
    if (cleanupInFlight) return cleanupInFlight;
    cleanupInFlight = (async () => {
      for (const sessionId of [...cleanupPending].slice(0, 20)) {
        if (!await abortSession(sessionId)) continue;
        const affected = queue.filter((item) => item.sessionId === sessionId);
        if (resetQueueForStaleSession(queue, sessionId)) {
          if (activeSession?.id === sessionId) activeSession = null;
          for (const item of affected) item.paused = true;
          persistQueue();
          renderQueue();
          setMessage(ui('transferUI.released'), "success");
        }
      }
      if (!queue.length && !cleanupPending.size && transferNotice === "cleanup") {
        transferNotice = "cancelled";
        updateOverallProgress(true);
      }
      await loadCapabilities();
    })();
    try { await cleanupInFlight; } finally { cleanupInFlight = null; }
  }

  /** SHA-256 of exactly one part's bytes; the pipeline runs this ahead of the PUT. */
  async function hashPartBytes(item, part) {
    const slice = item.file.slice(part.offset, part.offset + part.length);
    const partDigest = await crypto.subtle.digest("SHA-256", await slice.arrayBuffer());
    return [...new Uint8Array(partDigest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
  }

  async function uploadPartBytes(item, part, partHash) {
    const partNumber = part.partNumber;
    const body = item.file.slice(part.offset, part.offset + part.length);
    const controller = new AbortController();
    // Several parts are in flight at once: keep every controller so pause and
    // cancel stop all active requests, and run() can see the item is busy.
    item.controllers = item.controllers || new Set();
    item._partWire = item._partWire || new Map();
    item.controllers.add(controller);
    item.controller = controller;
    item.activeUploads = (Number(item.activeUploads) || 0) + 1;
    await acquirePutSlot(controller.signal).then(async () => {
      try {
        await putPartWithRecovery({
          url: `/api/transfer/uploads/${item.sessionId}/files/${item.fileId}/parts/${partNumber}`,
          headers: () => headers({ "Content-Type": "application/octet-stream", "X-Part-Sha256": partHash }),
          body,
          signal: controller.signal,
          onAttemptReset: () => {
            item._partWire?.delete(partNumber);
          },
          onProgress: (loaded) => {
            if (item.paused || item.status === "cancelled") return;
            item._partWire?.set(partNumber, Math.min(part.length, Number(loaded) || 0));
            recordItemWireProgress(item);
          },
        });
      } finally {
        releasePutSlot();
      }
    }).finally(() => {
      item._partWire?.delete(partNumber);
      item.controllers?.delete(controller);
      item.activeUploads = Math.max(0, (Number(item.activeUploads) || 1) - 1);
      if (item.activeUploads === 0) item.controller = null;
    });
    return body.size;
  }

  async function allocateItem(item) {
    if (item.fileId) return;
    const body = {
      session_id: item.sessionId,
      file_id: `file-${randomId().replaceAll("-", "").slice(0, 20)}`,
      relative_path: item.relativePath,
      file_name: item.name,
      mime_type: item.file.type || "application/octet-stream",
      size_bytes: item.size,
    };
    if (!authenticated()) body.guest_id = guestId();
    const payload = await request("/api/transfer/uploads/files", { method: "POST", body });
    item.fileId = payload.file.file_id;
    item.partSize = payload.file.part_size;
    item.partCount = payload.file.part_count;
    item.uploadedParts = [];
    persistQueue();
  }

  async function uploadItem(item) {
    if (!item.file) {
      item.status = "pending";
      item.needsFile = true;
      renderQueue();
      return;
    }
    item.status = "preparing";
    item.paused = false;
    persistQueue();
    renderQueue();
    let prepared = false;
    for (let attempt = 0; attempt < 2 && !prepared; attempt += 1) {
      try {
        await ensureSession();
        if (item.sessionId !== activeSession.id) item.sessionId = activeSession.id;
        persistQueue();
        await allocateItem(item);
        prepared = true;
      } catch (error) {
        const staleSessionId = String(item.sessionId || activeSession?.id || "");
        if (attempt === 0 && staleSessionId && isRecoverableUploadSessionError(error)) {
          resetQueueForStaleSession(queue, staleSessionId);
          if (activeSession?.id === staleSessionId) activeSession = null;
          persistQueue();
          renderQueue();
          setMessage(ui('transferUI.expiredSession'), "info");
          continue;
        }
        item.status = "error";
        item.error = error?.message || ui('transferUI.prepareError');
        item.controller = null;
        item.activeUploads = 0;
        persistQueue();
        renderQueue();
        setMessage(item.error, "error");
        return;
      }
    }
    if (!prepared) return;
    item.status = "uploading";
    item._partWire = new Map();
    if (item.partCount === 0) item.partCount = Math.max(1, Math.ceil(item.size / item.partSize));
    item.uploadedParts = Array.isArray(item.uploadedParts) ? item.uploadedParts : [];
    // Progress is acknowledged bytes, not "highest part seen": parallel parts
    // finish out of order, and the old formula could jump straight to 100%.
    item.uploaded = item.uploadedParts.reduce((sum, partNumber) => {
      const offset = (Number(partNumber) - 1) * item.partSize;
      return sum + Math.min(item.partSize, item.size - offset);
    }, 0);
    item._wireSamples = [{ t: Date.now(), bytes: item.uploaded }];
    persistQueue();
    renderQueue();
    const queueParts = missingPartNumbers(item.partCount, item.uploadedParts);
    const startedAt = Date.now();
    const startBytes = item.uploaded;
    const plan = queueParts.map((partNumber) => {
      const offset = (partNumber - 1) * item.partSize;
      const length = Math.min(item.partSize, item.size - offset);
      return { partNumber, offset, length };
    });
    let metrics = null;
    let failure = null;
    try {
      metrics = await runPartPipeline({
        parts: plan,
        workerCount: uploadWorkerCount(item.partCount, item.uploadedParts),
        hashPart: (part) => hashPartBytes(item, part),
        uploadPart: (part, hash) => uploadPartBytes(item, part, hash),
        shouldStop: () => {
          if (item.status === "cancelled") return "cancelled";
          if (item.paused) return "paused";
          return "";
        },
        onUploaded: (part, uploadedBytes) => {
          const partNumber = part.partNumber;
          const length = part.length;
          item._partWire?.delete(partNumber);
          if (!item.uploadedParts.includes(partNumber)) item.uploadedParts.push(partNumber);
          item.uploaded = Math.min(item.size, item.uploaded + (uploadedBytes || length));
          delete item.failedPart;
          updates.persistLater();
          const elapsed = (Date.now() - startedAt) / 1000;
          if (!item.speed && elapsed > 0.05 && item.uploaded > startBytes) {
            item.speed = (item.uploaded - startBytes) / Math.max(0.05, elapsed);
          }
          if (item.speed > 0) {
            const live = itemLiveUploadedBytes(item);
            item.eta = item.size > live ? (item.size - live) / Math.max(1, item.speed) : 0;
          }
          if ((visible || onActivity) && !document.hidden && document.documentElement?.dataset?.androidWebActive !== "false") updates.progress();
        },
      });
    } catch (error) {
      failure = error;
    }
    if (!failure && !(item.paused || item.status === "cancelled")) {
      item.status = "confirming";
      renderQueue();
    }
    if (metrics) {
      item.performance = uploadPerformanceSummary({
        bytes: metrics.bytes,
        hashMs: metrics.hashMs,
        uploadMs: metrics.uploadMs,
        totalMs: Date.now() - startedAt,
      });
    }
    if (item.status === "cancelled") {
      item._partWire?.clear();
      item.speed = 0;
      item.eta = 0;
      item.controller = null;
      item.activeUploads = 0;
      return;
    }
    // A pause interrupts the in-flight PUTs; acknowledged parts stay recorded and
    // the rest resume. It is not a finished upload, so the item must not be
    // marked done (that used to make「开始/继续」a no-op after pausing).
    if (metrics?.stoppedBy === "paused" || item.paused) {
      item._partWire?.clear();
      item.speed = 0;
      item.eta = 0;
      item.status = "pending";
      item.controller = null;
      item.activeUploads = 0;
      persistQueue();
      renderQueue();
      return;
    }
    if (failure) {
      item._partWire?.clear();
      item.speed = 0;
      item.eta = 0;
      if (item.uploaded === 0 && isRecoverableUploadSessionError(failure)) {
        const staleSessionId = String(item.sessionId || activeSession?.id || "");
        resetQueueForStaleSession(queue, staleSessionId);
        if (activeSession?.id === staleSessionId) activeSession = null;
        item.controller = null;
        item.activeUploads = 0;
        persistQueue();
        renderQueue();
        setMessage(ui('transferUI.rebuilt'), "warning");
        return;
      }
      item.status = "error";
      item.error = failure.message;
      item.failedPart = Number(failure.partNumber) || 0;
      item.controller = null;
      item.activeUploads = 0;
      persistQueue();
      renderQueue();
      return;
    }
    item._partWire?.clear();
    item.eta = 0;
    item.status = "done";
    item.controller = null;
    item.activeUploads = 0;
    persistQueue();
    renderQueue();
    if (queue.every((entry) => entry.status === "done")) setMessage(ui('transferUI.readyShare'));
  }

  async function run() {
    if (running) {
      rerunRequested = true;
      return;
    }
    running = true;
    const activityOwner = queueOwner;
    transferNotice = "";
    try {
      // Ensure one shared batch session before launching bounded parallel file workers
      // so concurrent workers never yank or abort an active session mid-PUT.
      for (let pass = 0; pass < 4; pass += 1) {
        const isRunnable = (item) => Boolean(
          item.file
          && !item.paused
          && item.status !== "done"
          && item.status !== "cancelled"
          && item.status !== "error"
          && !item.controller
          && !(Number(item.activeUploads) > 0),
        );
        const initialBatch = queue.filter(isRunnable);
        if (!initialBatch.length) break;
        try {
          await ensureSession();
        } catch (error) {
          if (queueOwner === activityOwner && queue.length) {
            transferNotice = "error";
            updateOverallProgress(true);
          }
          setMessage(error?.message || ui('transferUI.sessionFailed'), "error");
          break;
        }
        const attempted = new Set();
        let progressed = false;
        const pickNextItem = () => {
          if (!sessionPlan(queue, activeSession).reuse) return null;
          for (const item of queue) {
            if (attempted.has(item.id)) continue;
            if (isRunnable(item)) {
              attempted.add(item.id);
              return item;
            }
          }
          return null;
        };
        const fileWorkerCount = Math.min(MAX_CONCURRENT_FILES, Math.max(1, initialBatch.length));
        await Promise.all(Array.from({ length: fileWorkerCount }, async () => {
          while (true) {
            const next = pickNextItem();
            if (!next) return;
            await uploadItem(next);
            progressed = true;
          }
        }));
        const needsWork = queue.some((item) =>
          item.file
          && !item.paused
          && item.status !== "done"
          && item.status !== "cancelled"
          && item.status !== "error");
        const plan = sessionPlan(queue, activeSession);
        if (!progressed && plan.reuse) break;
        if (!needsWork && plan.reuse) break;
      }
    } finally {
      running = false;
      if (rerunRequested) {
        rerunRequested = false;
        void run();
      }
    }
  }

  async function complete() {
    const operationOwner=currentOwner();
    if (!queue.length || queue.some((item) => item.status !== "done")) {
      setMessage(ui('transferUI.unfinished'), "error");
      return;
    }
    if (!activeSession) {
      // The queue survives a page reload; the in-memory session object does
      // not. The persisted session id is the same server-side upload task, so
      // an already uploaded queue can still be published.
      const restoredSessionId = sessionIdForQueue(queue);
      if (restoredSessionId) activeSession = { id: restoredSessionId, expiresAt: "" };
    }
    if (!activeSession) {
      setMessage(ui('transferUI.unfinished'), "error");
      return;
    }
    // The queue may have grown after the upload finished (a file added while the
    // last one was still uploading). Publishing must never mix two server
    // sessions, so this re-opens the batch when the plan no longer matches.
    const plan = sessionPlan(queue, activeSession);
    if (!plan.reuse) {
      setMessage(ui('transferUI.changedAgain'));
      try {
        await ensureSession();
      } catch (error) {
        if(operationOwner!==currentOwner())return;
        setMessage(error.message || ui('transferUI.restartFailed'), "error");
        return;
      }
      if(operationOwner!==currentOwner())return;
      void run();
      setMessage(ui('transferUI.waitShare'), "info");
      return;
    }
    setMessage(ui('transferUI.creating'));
    transferNotice = "publishing";
    publishingShare = true;
    updateOverallProgress();
    try {
      const body = {};
      if (!authenticated()) body.guest_id = guestId();
      const payload = await request(`/api/transfer/uploads/${activeSession.id}/complete`, { method: "POST", body });
      if(operationOwner!==currentOwner())return;
      currentShare = payload.share;
      transferNotice = payload.share?.id ? (payload.share.access_scope === "private" ? "stored" : "shared") : "shareError";
      queue = [];
      activeSession = null;
      persistQueue();
      ownedShareIds.add(payload.share.id);
      renderQueue();
      renderShare(payload.share);
      setMessage("", "info");
      const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
      element("transferShareCard")?.scrollIntoView({ block: "start", behavior: reducedMotion ? "auto" : "smooth" });
      setMessage(payload.share.access_scope === 'private' ? ui('transferUI.privateSaved') : ui('transferUI.created'), "success");
      // Publication moves the reservation into stored usage; renderShare() already refreshes my-shares.
      void Promise.all([loadCapabilities(), loadUnfinishedSessions()]);
    } catch (error) {
      if(operationOwner!==currentOwner())return;
      transferNotice = "shareError";
      setMessage(error.message || ui('transferUI.createError'), "error");
    } finally {
      publishingShare = false;
      updateOverallProgress();
    }
  }

  function qrDataUrl(value) {
    const canvas = element("transferQr");
    if (!canvas || typeof window.qrcode !== "function") return;
    const utf8Encoder = window.qrcode.stringToBytesFuncs?.["UTF-8"];
    if (utf8Encoder) window.qrcode.stringToBytes = utf8Encoder;
    const qr = window.qrcode(0, "M");
    qr.addData(String(value));
    qr.make();
    const cellSize = 6;
    const quiet = 3;
    const count = qr.getModuleCount();
    canvas.width = (count + quiet * 2) * cellSize;
    canvas.height = canvas.width;
    const context = canvas.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#000000";
    for (let row = 0; row < count; row += 1) {
      for (let column = 0; column < count; column += 1) {
        if (!qr.isDark(row, column)) continue;
        context.fillRect((column + quiet) * cellSize, (row + quiet) * cellSize, cellSize, cellSize);
      }
    }
  }

  function updateCurrentShareActions() {
    const actions = element("transferShareOwnerActions");
    const revoke = element("transferCurrentRevokeBtn");
    const owned = Boolean(currentShare?.id && ownedShareIds.has(currentShare.id));
    actions?.classList.toggle("hidden", !owned);
    if (revoke) {
      if (owned) revoke.dataset.transferRevoke = currentShare.id;
      else delete revoke.dataset.transferRevoke;
    }
  }

  let expiryTimer;
  let previewUrl;
  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    element("transferPreview")?.remove();
  }

  function renderRecipientError(error) {
    clearShare();
    const card = element("transferRecipientError");
    if (!card) return;
    element("transferShareCard")?.classList.add("hidden");
    const code = String(error?.code || "");
    const status = Number(error?.status || 0);
    recipientFailure = {status, code};
    renderRecipientFailureLabels(recipientFailure);
    card.classList.remove('hidden');
  }

  function renderRecipientFailureLabels({status, code}) {
    let title = ui('transfer.error');
    let body = status === 429 ? ui('share.limit') : status >= 500 ? ui('share.down') : ui('transferUI.network');
    if (code === "share_password_required") body = ui('transferUI.passwordRequired');
    else if (status === 401 || status === 403) body = ui('transferUI.access');
    setText("transferRecipientSubtext", ui('transferUI.receiveError'));
    element("transferRecipientRetryBtn").hidden = [404,410].includes(status);
    if (code === "share_revoked") {
      title = ui('transferUI.revokedBySender');
      body = ui('transferUI.cannotRead');
    } else if (code === "transfer_download_limit_reached") {
      title = ui('transferUI.limitReached');
      body = ui('transferUI.exhausted');
    } else if (status === 410 || code.includes("expired")) {
      title = ui('transferUI.expiredShare');
      body = ui('transferUI.expiredHint');
    } else if (status === 404) {
      title = ui('transferUI.unavailable');
      body = ui('transferUI.unavailableHint');
    }
    setText("transferRecipientErrorTitle", title);
    setText("transferRecipientErrorBody", body);
  }

  function clearRecipientError() {
    recipientFailure = null;
    element("transferRecipientError")?.classList.add("hidden");
  }

  function closePasswordModal(result = null) {
    const modal = element("transferPasswordModal");
    const input = element("transferSharePasswordInput");
    const err = element("transferPasswordModalError");
    const resolver = activePasswordResolver;
    activePasswordResolver = null;
    if (input) {
      input.value = "";
      input.type = "password";
    }
    renderPasswordVisibility();
    if (err) {
      err.textContent = "";
      err.classList.add("hidden");
    }
    if (modal) {
      modal.classList.add("hidden");
      modal.setAttribute("aria-hidden", "true");
    }
    if (passwordLastTrigger?.focus && passwordLastTrigger.isConnected) {
      try { passwordLastTrigger.focus(); } catch (_) {}
    }
    passwordLastTrigger = null;
    if (resolver) resolver(result);
  }

  function renderPasswordVisibility() {
    const button = element("transferSharePasswordReveal");
    if (!button) return;
    const revealed = element("transferSharePasswordInput")?.type === "text";
    button.textContent = revealed ? ui('common.hide') : ui('auth.show');
    button.setAttribute("aria-label", ui(revealed ? 'auth.hidePassword' : 'auth.showPassword'));
    button.setAttribute("aria-pressed", String(revealed));
  }

  function renderPasswordLabels() {
    if (recipientShareId() !== null) setText('transferRecipientSubtext',ui('transferUI.passwordNeeded'));
    setText('transferPasswordModalDesc', passwordForFileList ? ui('transferUI.viewList') : ui('transfer.passwordInfo'));
    setText('transferPasswordSubmitBtn', passwordForFileList ? ui('transferUI.verifyPassword') : ui('transfer.download'));
    renderPasswordVisibility();
    const err = element('transferPasswordModalError');
    if (err && !err.classList.contains('hidden')) err.textContent = ui('transferUI.wrongPassword');
  }

  function promptSharePassword(forFileList = false, initialError = '') {
    const modal = element("transferPasswordModal");
    const input = element("transferSharePasswordInput");
    if (!modal || !input) return Promise.resolve("");
    if (activePasswordResolver) closePasswordModal(null);
    passwordLastTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    passwordForFileList = forFileList;
    renderPasswordLabels();
    modal.classList.remove("hidden");
    modal.setAttribute("aria-hidden", "false");
    const err = element("transferPasswordModalError");
    if (err) {
      err.textContent = initialError;
      err.classList.toggle("hidden", !initialError);
    }
    input.value = "";
    setTimeout(() => { try { input.focus(); } catch (_) {} }, 20);
    return new Promise((resolve) => {
      activePasswordResolver = resolve;
    });
  }

  function renderShareLabels(share) {
    const privateFile = share.access_scope === 'private';
    const scopeBadge = element("transferShareScopeBadge");
    if (scopeBadge) {
      scopeBadge.textContent = privateFile ? ui('transferUI.private') : share.password_required ? ui('transferUI.protected') : ui('transferUI.link');
      scopeBadge.dataset.tone = privateFile ? "info" : "success";
    }
    setText('transferShareTitle', privateFile ? ui('transferUI.attachment') : (recipientShareId() !== null ? ui('transferUI.received') : ui('transfer.created')));
    setText('transferShareAccessHint', privateFile ? ui('transferUI.privateUntil',{time:expiryTime(share.expires_at)}) : ui('transfer.copyHint'));
    setText('transferCurrentRevokeLabel',privateFile ? ui('transferUI.revokeAttachment') : ui('transfer.revoke'));
    setText('transferShareOwnerNote',privateFile ? ui('transferUI.replace') : ui('transfer.replace'));

    const metaChips = element("transferShareMetaChips");
    if (metaChips) {
      const dlCount = Number(share.download_count || 0);
      const chips = [
        ui('home.filesCount',{count:Number(share.file_count || share.files?.length || 0)}),
        formatBytes(share.total_bytes || 0),
        share.one_time
          ? ui('transferUI.singleUse',{count:Math.min(1,dlCount)})
          : ui('transferUI.downloadCount',{count:dlCount,max:Number(share.max_downloads||0)}),
        ui('transferUI.expires',{time:expiryTime(share.expires_at)}),
      ];
      if (share.password_required) chips.push(ui('transferUI.protected'));
      metaChips.innerHTML = chips.map((c) => `<span class="tf-meta-chip">${escapeHtml(c)}</span>`).join("");
    }
    if (recipientShareId() !== null && share.files.some(canPreview)) setText('transferShareAccessHint', ui('transferUI.previewHint'));
  }

  function renderRecipientTime(share) {
    const seconds = Math.ceil((Date.parse(share.expires_at)-Date.now())/1000);
    if (seconds <= 0) return renderRecipientError({status:410});
    setText("transferRecipientSubtext", (share.password_required ? ui('transferUI.verified') : ui('transferUI.authorized')) +
      ui('transferUI.remaining',{time:seconds >= 60 ? ui('share.minutes',{count:Math.ceil(seconds/60)}) : ui('share.seconds',{count:seconds})}));
  }

  function renderShare(share) {
    currentShare = share;
    clearRecipientError();
    clearPreview();
    clearInterval(expiryTimer);
    if (recipientShareId() !== null) {
      expiryTimer = setInterval(() => renderRecipientTime(share),1000);
      renderRecipientTime(share);
      if (!currentShare) return;
    }
    element("transferShareCard")?.classList.remove("hidden");
    renderShareLabels(share);
    const privateFile = share.access_scope === 'private';
    element('transferSharePublicBox')?.classList.toggle('hidden', privateFile);
    element('transferShareLink')?.parentElement?.classList.toggle('hidden', privateFile);
    element('transferQr')?.classList.toggle('hidden', privateFile);
    const url = privateFile ? '' : `${location.origin}/transfer#share=${encodeURIComponent(share.id)}`;
    element("transferShareLink").value = url;
    element("transferShareLink").href = url;
    if (!privateFile) qrDataUrl(url);
    element("transferShareFiles").innerHTML = (share.files || []).map((file) => `<div class="transfer-share-file">
      <div class="tf-share-file-meta">
        <div class="tf-item-icon" aria-hidden="true">${fileTypeIconSvg(file.file_name)}</div>
        <div class="tf-share-file-copy">
          <strong title="${escapeHtml(file.relative_path || file.file_name)}">${escapeHtml(file.file_name)}</strong>
          <small>${escapeHtml(file.relative_path === file.file_name ? file.mime_type : file.relative_path)} · ${formatBytes(file.size_bytes)} · ${file.integrity_status === 'full_sha256_verified' ? ui('transferUI.hash') : file.integrity_status === 'parts_verified' ? ui('transferUI.parts') : ui('transferUI.old')} · <span data-secure-download>${escapeHtml(ui('transferUI.secure'))}</span></small>
        </div>
      </div>
      ${recipientShareId() !== null && canPreview(file) ? `<button type="button" class="button-secondary" data-transfer-preview="${escapeHtml(share.id)}|${escapeHtml(file.file_id)}">${escapeHtml(ui('transferUI.preview'))}</button>` : ""}
      <button class="button-secondary" type="button" data-transfer-download="${escapeHtml(share.id)}|${escapeHtml(file.file_id)}">${escapeHtml(ui('transferUI.download'))}</button>
    </div>`).join("");
    updateCurrentShareActions();
    if (recipientShareId() === null) void loadMyShares();
  }

  async function downloadShareFile(shareId, fileId, passwordRequired = false, preview = false) {
    const generation = shareRequestGeneration;
    setMessage(preview ? ui('transferUI.loadingPreview') : ui('transferUI.requesting'), "info");
    const operationOwner=currentOwner();
    // Only a share that really carries a password may open a modal prompt: an
    // unconditional prompt blocked the renderer (and every headless
    // browser flow) even for public shares, and asked users for a password that
    // does not exist.
    const privateFile = currentShare?.id === shareId && currentShare.access_scope === 'private';
    const grantKey = privateFile ? `${operationOwner}:${shareId}:${fileId}` : shareId;
    const cached = downloadGrants.get(grantKey);
    const reusable = cached && cached.expiresAt > Date.now() + 5_000;
    const password = !reusable && passwordRequired
      ? (unlockedSharePasswords.get(shareId) ?? await promptSharePassword())
      : "";
    if (password === null) {
      setMessage(ui('transferUI.downloadCancelled'), "info");
      return;
    }
    try {
      const payload = reusable ? cached.payload
        : await request(`/api/transfer/shares/${shareId}/authorize`, { method: "POST", body: { password, ...(privateFile ? {file_id:fileId} : {}) } });
      if(operationOwner!==currentOwner() || generation !== shareRequestGeneration)return;
      if (!reusable) downloadGrants.set(grantKey, {
        payload, expiresAt: Date.parse(payload.download.expires_at) || 0,
      });
      if (!reusable && recipientShareId() !== null) {
        const usage = element("transferShareMetaChips")?.children[2];
        const {download_count, max_downloads} = payload.download.share;
        if (usage) usage.textContent = ui('transferUI.grants',{count:download_count,max:max_downloads});
      }
      const token = payload.download.token;
      const meta = payload.download.share.files.find((file) => file.file_id === fileId);
      const downloadUrl = `/api/transfer/shares/${shareId}/download?file=${encodeURIComponent(fileId)}&grant=${encodeURIComponent(token)}`;
      if (payload.download.trial && !element('trial76Receipt')) {
        const button=document.createElement('button');
        button.type='button'; button.id='trial76Receipt'; button.className='button-secondary';
        button.textContent=ui('transferUI.trialReceived');
        button.onclick=async()=>{
          if(generation!==shareRequestGeneration)return;
          try{await trialRequest('received',{grant:token});button.remove();renderRecipientError({status:410})}
          catch{setMessage(ui('transferUI.receiptRetry'),'info')}
        };
        element('transferShareFiles').after(button);
      }
      if (preview) {
        if (!canPreview(meta)) return;
        const response = await fetch(downloadUrl, { cache:"no-store", redirect:"error" });
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          throw Object.assign(new Error(ui('transferUI.noPreview')), {status:response.status,code:error.code});
        }
        const blob = await response.blob();
        if (generation !== shareRequestGeneration || operationOwner !== currentOwner()) return;
        if (blob.size !== meta.size_bytes) throw new Error(ui('transferUI.incomplete'));
        clearPreview();
        const box = document.createElement("section");
        box.id = "transferPreview";
        box.className = "share-preview";
        const close = document.createElement("button");
        close.textContent = ui('transferUI.closePreview');
        close.onclick = clearPreview;
        box.append(close);
        if (/\.(png|jpe?g|webp)$/i.test(meta.file_name)) {
          const image = new Image();
          image.alt = meta.file_name;
          previewUrl = URL.createObjectURL(blob.slice(0,blob.size,meta.mime_type));
          image.src = previewUrl;
          image.onerror = () => image.replaceWith(ui('transferUI.fallback'));
          box.append(image);
        } else {
          const text = document.createElement("pre");
          text.textContent = await blob.text();
          if (generation !== shareRequestGeneration) return;
          box.append(text);
        }
        element("transferShareFiles").after(box);
        close.focus();
        setMessage(ui('transferUI.opened'), "success");
        return;
      }
      const nativeDownload = isThewyjAndroidApp();
      // The authorized endpoint streams an attachment. Browser download and
      // Android's existing DownloadListener handle the bytes, resume and disk
      // destination; advertising a save picker must never change this path.
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = meta?.file_name || "download";
      anchor.rel = "noopener";
      anchor.referrerPolicy = "no-referrer";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setMessage(nativeDownload ? ui('transferUI.android') : ui('transferUI.started'),
        nativeDownload ? "info" : "success");
    } catch (error) {
      if(operationOwner!==currentOwner() || generation !== shareRequestGeneration)return;
      if (recipientShareId() !== null && [401,403,404,410].includes(error.status)) {
        renderRecipientError(error);
        setMessage("", "info");
        return;
      }
      if (error?.name === "AbortError") setMessage(ui('transferUI.cancelledHint'), "info");
      else if (error?.status === 403 || error?.code === "share_password_invalid") {
        unlockedSharePasswords.delete(shareId);
        setMessage(ui('transferUI.wrong'), "error");
      }
      else if (error?.status === 410 || error?.code === "share_revoked" || error?.code === "transfer_download_limit_reached") {
        setMessage(error.message || ui('transferUI.ended'), "error");
        if (recipientShareId() === shareId) renderRecipientError(error);
      } else setMessage(error.message || ui('transferUI.downloadError'), "error");
    }
  }

  function renderFilteredShares() {
    const list = element("transferMyShares");
    if (!list) return;
    if (!loadedShares.length) {
      list.innerHTML = `<div class="transfer-empty">${escapeHtml(ui('transferUI.none'))}</div>`;
      return;
    }
    const query = sharesSearchQuery.trim().toLowerCase();
    const filtered = loadedShares.filter((share) => {
      if (sharesFilter === "public" && share.access_scope === "private") return false;
      if (sharesFilter === "private" && share.access_scope !== "private") return false;
      if (sharesFilter === "password" && !share.password_required) return false;
      if (sharesFilter === "onetime" && !share.one_time) return false;
      if (!query) return true;
      const names = (share.files || []).map((f) => String(f.file_name || "").toLowerCase()).join(" ");
      return names.includes(query) || String(share.id || "").toLowerCase().includes(query);
    });
    if (!filtered.length) {
      list.innerHTML = `<div class="transfer-empty">${escapeHtml(ui('transferUI.noMatch'))}</div>`;
      return;
    }
    reconcileKeyedRows(list, filtered, {
      key: share => share.id,
      signature: share => displayLanguage() + JSON.stringify([share,capabilities.expansion?.canRetain,capabilities.expansion?.retained?.includes(share.id)]),
      render: share => {
        const isPrivate = share.access_scope === "private";
        const tags = [
          `<span class="status-badge" data-tone="${isPrivate ? "info" : "success"}">${isPrivate ? ui('transferUI.private') : ui('transfer.public')}</span>`,
          share.password_required ? `<span class="tf-meta-chip">${escapeHtml(ui('transfer.protected'))}</span>` : "",
          share.one_time ? `<span class="tf-meta-chip">${escapeHtml(ui('transfer.single'))}</span>` : "",
        ].filter(Boolean).join("");
        const fileSummary = (share.files || []).map((file) => file.file_name).join(displayLanguage()==='en'?', ':'、') || ui('transferUI.noName');
        const dlCount = Number(share.download_count || 0);
        const dlSummary = share.one_time
          ? ui('transferUI.singleUse',{count:Math.min(1,dlCount)})
          : ui('transferUI.downloadCount',{count:dlCount,max:Number(share.max_downloads)});
        return `<article class="transfer-share-row">
        <div class="tf-share-row-info">
          <div class="tf-share-row-head">${tags}<strong>${isPrivate ? ui('transferUI.private') + ' · ' : ''}${escapeHtml(ui('home.filesCount',{count:Number(share.file_count)}))} · ${formatBytes(share.total_bytes)}</strong></div>
          <small>${escapeHtml(fileSummary)}</small>
          <small>${escapeHtml(ui('transferUI.expires',{time:expiryTime(share.expires_at)}))} · ${escapeHtml(dlSummary)}</small>
        </div>
        <div class="transfer-share-actions">
          ${!isPrivate ? `<button class="button-ghost" type="button" data-transfer-copy-share="${escapeHtml(share.id)}">${escapeHtml(ui('transfer.copy'))}</button>` : ""}
          ${isPrivate && !share.one_time && capabilities.expansion?.canRetain && !capabilities.expansion.retained.includes(share.id)
            ? `<button class="button-secondary" type="button" data-transfer-keep="${escapeHtml(share.id)}">${displayLanguage()==="en"?"Keep with plan":displayLanguage()==="ja"?"契約中は保存":"随套餐保留"}</button>` : ""}
          <button class="button-secondary" type="button" data-transfer-open="${escapeHtml(share.id)}">${escapeHtml(ui('transferUI.view'))}</button>
          <button class="button-ghost danger-text" type="button" title="${escapeHtml(ui('transferUI.revocation'))}" data-transfer-revoke="${escapeHtml(share.id)}"><span data-pending-label="${escapeHtml(ui('transferUI.revoking'))}">${escapeHtml(ui('transfer.revoke'))}</span></button>
        </div>
      </article>`;
      },
    });
  }

  async function loadMyShares() {
    const list = element("transferMyShares");
    if (!list) return;
    const generation = ++sharesListGeneration;
    const owner = ownerGeneration;
    try {
      const query = authenticated() ? "" : `?guest_id=${encodeURIComponent(guestId())}`;
      const payload = await request(`/api/transfer/shares${query}`);
      if (generation !== sharesListGeneration || owner !== ownerGeneration) return;
      const shares = payload.shares || [];
      loadedShares = shares;
      ownedShareIds = new Set(shares.filter((share) => share.state !== "revoked").map((share) => share.id));
      updateCurrentShareActions();
      updateTabCounts();
      renderFilteredShares();
    } catch (error) {
      if (generation !== sharesListGeneration || owner !== ownerGeneration) return;
      list.innerHTML = `<div class="transfer-empty">${escapeHtml(ui('transferUI.listFailed',{reason:error.message || ui('transferUI.later')}))}</div>`;
    }
  }

  async function refreshQueueState() {
    const operationOwner=currentOwner();
    for (const item of queue) {
      if (!item.sessionId || item.status === "done" || item.status === "cancelled") continue;
      try {
        const query = authenticated() ? "" : `?guest_id=${encodeURIComponent(guestId())}`;
        const payload = await request(`/api/transfer/uploads/${item.sessionId}${query}`);
        if(operationOwner!==currentOwner())return;
        if (!["active", "published"].includes(String(payload.state || ""))) {
          const staleSessionId = item.sessionId;
          resetQueueForStaleSession(queue, staleSessionId);
          if (activeSession?.id === staleSessionId) activeSession = null;
          setMessage(ui('transferUI.removed'), "warning");
          continue;
        }
        const file = payload.files?.find((entry) => entry.file_id === item.fileId);
        if (file && Array.isArray(file.uploaded_parts)) {
          item.uploadedParts = file.uploaded_parts;
          const partSize = file.part_size || item.partSize;
          item.partSize = partSize;
          item.partCount = file.part_count || item.partCount;
          item.uploaded = file.uploaded_parts.reduce(
            (sum, partNumber) => sum + Math.min(partSize, item.size - (partNumber - 1) * partSize),
            0,
          );
        }
        if (payload.state === "published" && payload.share_id) {
          item.status = "done";
          item.uploaded = item.size;
          const sharePayload = await request(`/api/transfer/shares/${payload.share_id}`);
          if(operationOwner!==currentOwner())return;
          currentShare = sharePayload.share;
          renderShare(currentShare);
        }
      } catch (error) {
        if(operationOwner!==currentOwner())return;
        if (isRecoverableUploadSessionError(error)) {
          const staleSessionId = item.sessionId;
          resetQueueForStaleSession(queue, staleSessionId);
          if (activeSession?.id === staleSessionId) activeSession = null;
          setMessage(ui('transferUI.selectAgain'), "warning");
        }
      }
    }
    persistQueue();
    renderQueue();
  }

  async function openShare(shareId) {
    const generation = ++shareRequestGeneration;
    clearRecipientError();
    try {
      const savedPw = unlockedSharePasswords.get(shareId) || "";
      const metadata = password => request(`/api/transfer/shares/${shareId}`, {
        headers: password ? {"X-Aeris-Share-Password":encodeURIComponent(password)} : {},
      });
      let payload;
      try {
        payload = await metadata(savedPw);
      } catch (firstErr) {
        if (generation !== shareRequestGeneration) return;
        if (firstErr?.code !== "share_password_invalid") throw firstErr;
        unlockedSharePasswords.delete(shareId);
        let hint = "";
        while (generation === shareRequestGeneration) {
          const entered = await promptSharePassword(
            true,
            hint,
          );
          if (generation !== shareRequestGeneration) return;
          if (entered === null) {
            renderRecipientError({ status: 403, code: "share_password_required", message: ui('transferUI.passwordError') });
            setMessage(ui('transferUI.cancelPassword'), "info");
            return;
          }
          try {
            payload = await metadata(entered);
            if (generation !== shareRequestGeneration) return;
            unlockedSharePasswords.set(shareId, entered);
            break;
          } catch (retryErr) {
            if (retryErr?.code === "share_password_invalid") {
              hint = ui('transferUI.wrongPassword');
              continue;
            }
            throw retryErr;
          }
        }
      }
      if (generation !== shareRequestGeneration || !payload) return;
      if (recipientShareId() !== null && payload.share.can_authorize === false) {
        renderRecipientError({status:410,code:"transfer_download_limit_reached"});
        return;
      }
      currentShare = payload.share;
      if (recipientShareId() === null && activeTab !== "send") {
        setActiveTab("send");
      }
      renderShare(payload.share);
      const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
      element("transferShareCard")?.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
    } catch (error) {
      if (generation !== shareRequestGeneration) return;
      if (recipientShareId() !== null) {
        renderRecipientError(error);
        setMessage("", "info");
      } else {
        setMessage(error.message || ui('transferUI.notFound'), "error");
      }
    }
  }

  function recipientShareId() {
    if (!location.hash.startsWith("#share=")) return null;
    try {
      const id = decodeURIComponent(location.hash.slice(7));
      return /^[A-Za-z0-9_-]{16,80}$/.test(id) ? id : "";
    } catch (_) {
      return "";
    }
  }

  function clearShare() {
    element('trial76Receipt')?.remove();
    clearInterval(expiryTimer);
    clearPreview();
    if (currentShare) unlockedSharePasswords.delete(currentShare.id);
    downloadGrants.clear();
    setText("transferRecipientSubtext",ui('transfer.check'));
    shareRequestGeneration += 1;
    currentShare = null;
    clearRecipientError();
    element("transferShareCard")?.classList.add("hidden");
    updateCurrentShareActions();
    if (element("transferShareMetaChips")) element("transferShareMetaChips").innerHTML = "";
    if (element("transferShareFiles")) element("transferShareFiles").innerHTML = "";
    if (element("transferShareLink")) element("transferShareLink").value = "";
    if (element('transferShareLink')) element('transferShareLink').href='';
    const qr=element('transferQr');if(qr){qr.width=0;qr.height=0;}
    setText('transferShareAccessHint','');
  }

  async function revokeShare(shareId) {
    if (revokingShares.has(shareId)) return;
    revokingShares.add(shareId);
    ownerGeneration += 1;
    try {
      const body = {};
      if (!authenticated()) body.guest_id = guestId();
      await request(`/api/transfer/shares/${shareId}/revoke`, { method: "POST", body });
      ownedShareIds.delete(shareId);
      if (currentShare?.id === shareId) clearShare();
      setMessage(ui('transferUI.revoked'), "success");
      await Promise.all([loadMyShares(), loadCapabilities()]);
    } catch (error) {
      setMessage(error.message || ui('transferUI.revokeError'), "error");
      throw error;
    } finally {
      revokingShares.delete(shareId);
    }
  }

  function renderUnfinishedSessions() {
    const list = element("transferUnfinishedSessions");
    const localBanner = element("transferUnfinishedLocalBanner");
    const reselectItems = queue.filter((i) => i.needsFile && i.status !== "cancelled");
    if (localBanner) {
      if (reselectItems.length) {
        localBanner.textContent = ui('transferUI.reselect',{count:reselectItems.length});
        localBanner.classList.remove("hidden");
      } else {
        localBanner.textContent = "";
        localBanner.classList.add("hidden");
      }
    }
    updateTabCounts();
    if (!list) return;
    if (!serverSessions.length) {
      list.innerHTML = `<div class="transfer-empty">${escapeHtml(ui('transferUI.noPending'))}</div>`;
      return;
    }
    list.innerHTML = serverSessions.map((session) => {
      const isCurrent = session.id === activeSession?.id;
      const expired = Date.parse(session.expires_at) <= Date.now();
      const statusBadge = isCurrent
        ? `<span class="status-badge" data-tone="info">${escapeHtml(ui('transferUI.current'))}</span>`
        : expired
          ? `<span class="status-badge" data-tone="error">${escapeHtml(ui('transferUI.expired'))}</span>`
          : `<span class="status-badge" data-tone="warning">${escapeHtml(ui('transferUI.reserved'))}</span>`;
      return `<article class="transfer-share-row">
      <div class="tf-share-row-info">
        <div class="tf-share-row-head">${statusBadge}<strong>${escapeHtml(ui('home.filesCount',{count:Number(session.file_count)}))} · ${escapeHtml(ui('transferUI.reservedSize',{size:formatBytes(session.total_bytes)}))}</strong></div>
        <small>${escapeHtml(ui('transferUI.uploadedSize',{size:formatBytes(session.uploaded_bytes)}))} · ${escapeHtml(ui('transferUI.createdAt',{time:expiryTime(session.created_at)}))} · ${escapeHtml(ui('transferUI.expires',{time:expiryTime(session.expires_at)}))}${isCurrent ? ' · ' + ui('transferUI.currentQueue') : ''}</small>
      </div>
      <div class="transfer-share-actions"><button class="button-ghost danger-text" type="button"
        data-transfer-release-session="${escapeHtml(session.id)}">${escapeHtml(ui('transferUI.release'))}</button></div>
    </article>`;
    }).join("");
  }

  async function loadUnfinishedSessions() {
    const operationOwner=currentOwner();
    try {
      const query = authenticated() ? "" : `?guest_id=${encodeURIComponent(guestId())}`;
      const payload = await request(`/api/transfer/uploads${query}`);
      if(operationOwner!==currentOwner())return;
      serverSessions = Array.isArray(payload.uploads) ? payload.uploads : [];
      renderUnfinishedSessions();
    } catch (error) {
      if(operationOwner!==currentOwner())return;
      const list = element("transferUnfinishedSessions");
      if (list) list.innerHTML = `<div class="transfer-empty">${escapeHtml(ui('transferUI.sessionsFailed',{reason:error.message || ui('transferUI.later')}))}</div>`;
    }
  }

  async function releaseServerSession(sessionId) {
    const affected = queue.filter((item) => item.sessionId === sessionId);
    for (const item of affected) {
      item.controllers?.forEach((controller) => controller.abort());
      item.controllers?.clear();
      item.paused = true;
    }
    const released = await abortSession(sessionId);
    if (released) {
      resetQueueForStaleSession(queue, sessionId);
      if (activeSession?.id === sessionId) activeSession = null;
      persistQueue();
      renderQueue();
      setMessage(ui('transferUI.freed'), "success");
    } else {
      setMessage(ui('transferUI.laterRelease'), "warning");
    }
    await Promise.all([loadCapabilities(), loadUnfinishedSessions()]);
  }

  async function cancelItem(id) {
    const item = itemById(id);
    if (!item) return;
    const sessionId = String(item.sessionId || "");
    const survivors = sessionId
      ? queue.filter((entry) => entry.id !== id && entry.sessionId === sessionId) : [];
    const priorPause = new Map(survivors.map((entry) => [entry.id, entry.paused]));
    for (const entry of [item, ...survivors]) {
      entry.controllers?.forEach((controller) => controller.abort());
      entry.controllers?.clear();
      entry.paused = true;
    }
    item.status = "cancelled";
    item.controller = null;
    queue = queue.filter((entry) => entry.id !== id);
    const cancelledOwner = queueOwner;
    transferNotice = queue.length ? "" : sessionId ? "cancelling" : "cancelled";
    persistQueue();
    renderQueue();
    if (sessionId) {
      const released = await abortSession(sessionId);
      if (queueOwner === cancelledOwner && !queue.length && transferNotice === "cancelling") {
        transferNotice = released ? "cancelled" : "cleanup";
        updateOverallProgress(true);
      }
      if (!released) {
        setMessage(ui('transferUI.cancelRelease'), "warning");
        await Promise.all([loadCapabilities(), loadUnfinishedSessions()]);
        return;
      }
      resetQueueForStaleSession(queue, sessionId);
      if (activeSession?.id === sessionId) activeSession = null;
      for (const entry of survivors) entry.paused = priorPause.get(entry.id);
      persistQueue();
      renderQueue();
    }
    await Promise.all([loadCapabilities(), loadUnfinishedSessions()]);
    if (survivors.some((entry) => entry.file && !entry.paused)) void run();
  }

  function pauseItem(id) {
    const item = itemById(id);
    if (!item) return;
    item.paused = true;
    // Stop every in-flight part; acknowledged parts stay recorded, so resume
    // simply re-uploads whatever did not finish.
    item.controllers?.forEach((controller) => controller.abort());
    item.controllers?.clear();
    item._partWire?.clear();
    item.speed = 0;
    item.eta = 0;
    item.controller = null;
    renderQueue();
  }

  function resumeItem(id) {
    const item = itemById(id);
    if (!item) return;
    item.paused = false;
    if (item.status === "error") item.status = "pending";
    renderQueue();
    void run();
  }

  function handleClick(event) {
    const expandPathNode = event.target.closest("[data-transfer-expand-path]");
    if (expandPathNode) {
      expandPathNode.dataset.expanded = expandPathNode.dataset.expanded === "true" ? "false" : "true";
      return;
    }
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.transferTab) {
      setActiveTab(button.dataset.transferTab);
      return;
    }
    if (button.dataset.transferShareFilter) {
      sharesFilter = button.dataset.transferShareFilter;
      element("transferSharesPanel")?.querySelectorAll("[data-transfer-share-filter]").forEach((chip) => {
        chip.classList.toggle("active", chip.dataset.transferShareFilter === sharesFilter);
      });
      renderFilteredShares();
      return;
    }
    if (button.id === "transferValidationDismissBtn") {
      showValidationErrors([]);
      return;
    }
    if (button.id === "transferPasswordToggle") {
      const input = element("transferPassword");
      if (!input) return;
      const reveal = input.type === "password";
      input.type = reveal ? "text" : "password";
      button.textContent = reveal ? ui('common.hide') : ui('auth.show');
      button.setAttribute("aria-pressed", reveal ? "true" : "false");
      return;
    }
    if (button.id === "transferRefreshSharesBtn") {
      void withInteractionFeedback(button, "transfer-refresh-shares", () => loadMyShares()).catch(() => undefined);
      return;
    }
    if (button.id === "transferRefreshUnfinishedBtn") {
      void withInteractionFeedback(button, "transfer-refresh-unfinished", () => loadUnfinishedSessions()).catch(() => undefined);
      return;
    }
    if (button.id === "transferGoSendBtn" || button.id === "transferRecipientHomeBtn") {
      navigate("/transfer");
      return;
    }
    if (button.id === "transferRecipientRetryBtn") {
      const id = recipientShareId();
      if (id) void openShare(id);
      return;
    }
    if (button.dataset.transferCopyShare) {
      const shareUrl = `${location.origin}/transfer#share=${encodeURIComponent(button.dataset.transferCopyShare)}`;
      const applyRowCopy = (ok) => {
        setMessage(ok ? ui('transferUI.copiedShare') : ui('transferUI.copyHint'), ok ? "success" : "error");
        const prev = button.dataset.origLabel || button.textContent;
        button.dataset.origLabel = prev;
        button.textContent = ok ? ui('share.copied') : ui('transferUI.failure');
        window.setTimeout(() => { if (button.isConnected) button.textContent = prev; }, 1200);
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(shareUrl).then(() => applyRowCopy(true)).catch(() => applyRowCopy(false));
      } else {
        applyRowCopy(false);
      }
      return;
    }
    if (button.id === "transferSelectFilesBtn") element("transferFileInput")?.click();
    else if (button.id === "transferSelectFolderBtn") element("transferFolderInput")?.click();
    // #7: creating the share and downloading a file both wait on the server; the
    // pressed control shows the pending state before the first await.
    else if (button.id === "transferCompleteBtn") {
      void withInteractionFeedback(button, "transfer-complete", () => complete()).catch(() => undefined);
    }
    else if (button.id === "transferCopyLinkBtn") {
      const link = element("transferShareLink");
      const value = link?.value || "";
      link?.select();
      const applyCopyUi = (copied) => {
        setMessage(copied ? ui('transferUI.copiedLink') : ui('transferUI.copyManually'), copied ? "success" : "error");
        if (!button.dataset.originalLabel) button.dataset.originalLabel = button.textContent;
        const prevTimer = Number(button.dataset.copyTimer || 0);
        if (prevTimer) window.clearTimeout(prevTimer);
        button.textContent = copied ? ui('share.copied') : ui('transferUI.copyFailed');
        button.dataset.copyTimer = String(window.setTimeout(() => {
          delete button.dataset.copyTimer;
          if (button.isConnected && button.dataset.originalLabel) button.textContent = button.dataset.originalLabel;
        }, 1200));
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(value).then(() => applyCopyUi(true)).catch(() => {
          let copied = false;
          try { copied = document.execCommand("copy"); } catch (_) { copied = false; }
          applyCopyUi(copied);
        });
      } else {
        let copied = false;
        try { copied = document.execCommand("copy"); } catch (_) { copied = false; }
        applyCopyUi(copied);
      }
    }
    else if (button.id === "transferBackBtn") navigate("/select");
    else if (button.dataset.transferPause) pauseItem(button.dataset.transferPause);
    else if (button.dataset.transferResume) resumeItem(button.dataset.transferResume);
    else if (button.dataset.transferRetry) resumeItem(button.dataset.transferRetry);
    else if (button.dataset.transferCancel) void cancelItem(button.dataset.transferCancel);
    else if (button.dataset.transferReleaseSession) {
      void withInteractionFeedback(button, "transfer-release-session",
        () => releaseServerSession(button.dataset.transferReleaseSession)).catch(() => undefined);
    }
    else if (button.dataset.transferDownload || button.dataset.transferPreview) {
      const [shareId, fileId] = (button.dataset.transferDownload || button.dataset.transferPreview).split("|");
      void withInteractionFeedback(
        button,
        "transfer-download",
        () => downloadShareFile(shareId, fileId, Boolean(currentShare?.password_required), Boolean(button.dataset.transferPreview)),
      ).catch(() => undefined);
    }
    else if (button.dataset.transferOpen) void openShare(button.dataset.transferOpen);
    else if (button.dataset.transferKeep) {
      void withInteractionFeedback(button,"transfer-keep",async()=>{
        await request("/api/transfer/expansion",{method:"POST",body:{action:"retain",
          revision:capabilities.expansion.revision,id:button.dataset.transferKeep}});
        await loadCapabilities();
        await loadMyShares();
      }).catch(()=>setMessage(ui("transferUI.later"),"error"));
    }
    else if (button.dataset.transferRevoke) {
      void withInteractionFeedback(button, "transfer-revoke", () => revokeShare(button.dataset.transferRevoke))
        .catch(() => undefined);
    }
  }

  async function readDroppedEntries(items) {
    const collected = [];
    const readEntry = async (entry, prefix = "") => {
      if (!entry) return;
      if (entry.isFile) {
        const file = await new Promise((resolve) => entry.file(resolve, () => resolve(null)));
        if (file) {
          const rel = prefix ? `${prefix}/${file.name}` : file.name;
          try { Object.defineProperty(file, "aerisRelativePath", { value: rel, configurable: true }); } catch (_) {}
          collected.push(file);
        }
      } else if (entry.isDirectory) {
        const reader = entry.createReader();
        const batchPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
        const readAll = async () => {
          const batch = await new Promise((resolve) => reader.readEntries(resolve, () => resolve([])));
          if (!batch?.length) return;
          for (const child of batch) await readEntry(child, batchPrefix);
          await readAll();
        };
        await readAll();
      }
    };
    const entries = [...items]
      .filter((item) => item?.kind === "file" && typeof item.webkitGetAsEntry === "function")
      .map((item) => item.webkitGetAsEntry())
      .filter(Boolean);
    for (const entry of entries) await readEntry(entry, "");
    return collected;
  }

  function handleDrop(event) {
    event.preventDefault();
    const items = event.dataTransfer?.items;
    const hasDirectoryEntry = items && [...items].some((item) => item?.kind === "file" && typeof item.webkitGetAsEntry === "function" && item.webkitGetAsEntry()?.isDirectory);
    if (hasDirectoryEntry) {
      void readDroppedEntries(items).then((files) => {
        if (files.length) addFiles(files);
      });
      return;
    }
    const files = event.dataTransfer?.files;
    if (files?.length) addFiles(files);
  }

  function handlePaste(event) {
    // This listener survives SPA navigation. A paste into another screen or
    // an editable control belongs to that control, never to the upload queue.
    if (!visible || location.pathname !== "/transfer" || recipientShareId() !== null || event.defaultPrevented) return;
    const targets = typeof event.composedPath === "function" ? event.composedPath() : [event.target];
    if (targets.some((target) => target?.isContentEditable
      || target?.matches?.('input, textarea, select, [role="textbox"], [role="searchbox"]'))) return;
    const pasteOwner = ownerGeneration;
    const items = event.clipboardData?.items || [];
    const files = [];
    const textParts = [];
    for (const item of items) {
      if (item.kind === "file") {
        const file = item.getAsFile();
        if (file) files.push(file);
      } else if (item.kind === "string") {
        textParts.push(item);
      }
    }
    if (!files.length && !textParts.length) return;
    event.preventDefault();
    if (files.length) addFiles(files);
    if (textParts.length) {
      const values = [];
      let pending = textParts.length;
      textParts.forEach((item) => item.getAsString((value) => {
        values.push(value);
        pending -= 1;
        if (pending === 0 && values.join("\n").trim() && pasteOwner === ownerGeneration
          && visible && location.pathname === "/transfer" && recipientShareId() === null) {
          addFiles([new File([values.join("\n")], `粘贴文本-${Date.now()}.txt`, { type: "text/plain" })]);
        }
      }));
    }
  }

  function renderExpansion() {
    const parent = element("transferPage")?.querySelector(".tf-header-copy");
    if (!parent) return;
    const old = element("transferExpansion");
    const open = old?.open;
    old?.remove();
    const blocked = !!capabilities.expansion?.deadline && authenticated();
    for (const id of ["transferSelectFilesBtn","transferSelectFolderBtn","transferFileInput","transferFolderInput"]) {
      const control = element(id);
      if (control) control.disabled = blocked;
    }
    if (!authenticated() || !capabilities.expansion || recipientShareId() !== null) return;
    const panel = document.createElement("details");
    panel.id = "transferExpansion";
    panel.open = open || !!capabilities.expansion.deadline || location.hash==='#transferExpansion';
    parent.append(panel);
    const generation = ownerGeneration;
    renderExpansionPanel(panel,capabilities.expansion,displayLanguage(),async body => {
      if (generation !== ownerGeneration || !panel.isConnected) return;
      if (body.action==="files") {
        setActiveTab("shares");
        element("transferPage")?.querySelector('[data-transfer-tab="shares"]')?.focus();
        return;
      }
      if (body.action==="refresh") return loadCapabilities();
      const payload = await request("/api/transfer/expansion",{method:"POST",body});
      if (generation !== ownerGeneration) return;
      if (payload.result?.state==="declined") {
        setMessage(displayLanguage()==="en"?"Payment declined. Check your balance and spending limit.":
          displayLanguage()==="ja"?"決済できませんでした。残高と利用上限をご確認ください。":"扣费未通过，请核对余额、自动扣费与消费上限。","error");
      }
      if (body.action !== "quote") await loadCapabilities();
      return payload.result;
    });
  }

  async function loadCapabilities() {
    const generation = ++quotaGeneration;
    const owner = ownerGeneration;
    try {
      const query = authenticated() ? "" : `?guest_id=${encodeURIComponent(guestId())}`;
      if(!authenticated()) await openGuestSession();
      const payload = await request(`/api/transfer/capabilities${query}`);
      if (generation !== quotaGeneration || owner !== ownerGeneration) return;
      if (!payload || typeof payload.storage_limit_bytes !== "number") {
        throw new Error(ui('transferUI.badQuota'));
      }
      capabilities = payload;
      renderExpansion();
      if (loadedShares.length) renderFilteredShares();
      const privacy = element('transferPrivate');
      if (privacy) { privacy.disabled = !authenticated() || Boolean(activeSession?.id); if (!authenticated()) privacy.checked = false; }
      renderQuota();
    } catch (error) {
      if (generation !== quotaGeneration || owner !== ownerGeneration) return;
      setMessage(ui('transferUI.quotaFailed',{reason:error.message || ui('transferUI.later')}), 'error');
    }
  }

  function initialize() {
    if (initialized) return;
    initialized = true;
    document.addEventListener('aeris-language-change', () => {
      if (!visible || element('transferPage')?.classList.contains('hidden')) return;
      if (recipientFailure) renderRecipientFailureLabels(recipientFailure);
      if (activePasswordResolver) renderPasswordLabels();
      if (currentShare && recipientShareId() !== null) renderRecipientTime(currentShare);
      if (currentShare) {
        renderShareLabels(currentShare);
        const files = element('transferShareFiles');
        for (const [selector,id] of [['[data-secure-download]','transferUI.secure'], ['[data-transfer-preview]','transferUI.preview'], ['[data-transfer-download]','transferUI.download']]) {
          files?.querySelectorAll(selector).forEach(node => { node.textContent = ui(id); });
        }
      }
      if (recipientShareId() !== null) return;
      renderExpansion();
      if (queue.length) renderQueue(true);
      else renderQuota(true);
      if (loadedShares.length) renderFilteredShares();
      if (serverSessions.length) renderUnfinishedSessions();
    });
    document.addEventListener("thewyj:webview-active", (event) => {
      if (event.detail?.active && visible) {
        renderQueue();
        patchQueueProgress();
      } else {
        updates.cancelProgress();
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) updates.cancelProgress();
      else if (visible) patchQueueProgress();
    });
    element("transferPage")?.addEventListener("click", handleClick);
    element("transferSubnav")?.addEventListener("keydown", (event) => {
      const tabs = ["send", "shares", "unfinished"];
      const tabBtn = event.target?.closest?.("[data-transfer-tab]");
      const current = tabBtn?.dataset?.transferTab;
      const idx = tabs.indexOf(current);
      if (idx === -1) return;
      let nextIdx = -1;
      if (event.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIdx = 0;
      else if (event.key === "End") nextIdx = tabs.length - 1;
      if (nextIdx === -1) return;
      event.preventDefault();
      const targetTab = tabs[nextIdx];
      setActiveTab(targetTab);
      const btnId = targetTab === "send" ? "transferTabSend" : targetTab === "shares" ? "transferTabShares" : "transferTabUnfinished";
      element(btnId)?.focus();
    });
    element("transferSharesSearch")?.addEventListener("input", (event) => {
      sharesSearchQuery = String(event.target?.value || "");
      renderFilteredShares();
    });
    const pwModal = element("transferPasswordModal");
    element("transferPasswordModalForm")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = element("transferSharePasswordInput");
      const val = String(input?.value || "");
      if (!val.trim()) {
        const err = element("transferPasswordModalError");
        if (err) { err.textContent = ui('transferUI.enterPassword'); err.classList.remove("hidden"); }
        input?.focus();
        return;
      }
      setMessage(ui('transferUI.verifying'), "info");
      closePasswordModal(val);
    });
    element("transferPasswordCancelBtn")?.addEventListener("click", () => closePasswordModal(null));
    element("transferPasswordCloseBtn")?.addEventListener("click", () => closePasswordModal(null));
    element("transferSharePasswordReveal")?.addEventListener("click", () => {
      const input = element("transferSharePasswordInput");
      if (!input) return;
      const showPw = input.type === "password";
      input.type = showPw ? "text" : "password";
      renderPasswordVisibility();
    });
    pwModal?.addEventListener("click", (event) => {
      if (event.target === pwModal) closePasswordModal(null);
    });
    document.addEventListener("keydown", (event) => {
      if (!activePasswordResolver) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closePasswordModal(null);
      }
    }, true);
    element('transferPrivate')?.addEventListener('change', () => renderQueue());
    for (const id of ["transferExpiry", "transferPassword", "transferMaxDownloads", "transferOneTime"]) {
      element(id)?.addEventListener("input", renderConfigSummary);
      element(id)?.addEventListener("change", renderConfigSummary);
    }
    const dropZone = element("transferDropZone");
    attachFileDropFeedback(dropZone, {
      doc: document,
      onDropEvent: (event) => handleDrop(event),
    });
    element("transferFileInput")?.addEventListener("change", (event) => {
      addFiles(event.target.files);
      event.target.value = "";
    });
    element("transferFolderInput")?.addEventListener("change", (event) => {
      addFiles(event.target.files);
      event.target.value = "";
    });
    document.addEventListener("paste", handlePaste);
    window.addEventListener("thewyj:transfer-download", (event) => {
      const detail = event.detail || {};
      if (detail.state === "progress") {
        setMessage(ui('transferUI.downloadingSize',{received:formatBytes(detail.bytes),size:formatBytes(detail.total)}), 'info');
      } else if (detail.state === "completed") {
        setMessage(detail.message || ui('transferUI.complete'), "success");
      } else if (detail.state === "failed") {
        setMessage(detail.message || ui('transferUI.retryDownload'), "error");
      } else if (detail.state === "started") {
        setMessage(detail.message || ui('transferUI.downloading'), "info");
      }
    });
    window.addEventListener("online", () => {
      if (location.pathname === "/transfer" && recipientShareId() === null) {
        void retryCleanupPending();
        void loadUnfinishedSessions();
      }
    });
    window.addEventListener("hashchange", () => {
      if (location.pathname === "/transfer") void show();
    });
    window.addEventListener("popstate", () => {
      if (location.pathname === "/transfer" && recipientShareId() === null) {
        const st = history.state?.aerisTransferTab;
        if (["send", "shares", "unfinished"].includes(st)) {
          activeTab = st;
          syncTabUi(false);
        }
      }
    });
  }

  async function show() {
    visible = true;
    initialize();
    const recipient = recipientShareId();
    if (recipient === null) {
      restoreQueue();
      restoreCleanupQueue();
      void retryCleanupPending();
    }
    if (recipient === null && ["send", "shares", "unfinished"].includes(history.state?.aerisTransferTab)) {
      activeTab = history.state.aerisTransferTab;
    }
    syncTabUi(false);
    renderQueue();
    if (recipient !== null) {
      if (currentShare?.id !== recipient) clearShare();
      if (!recipient) {
        renderRecipientError({ status: 404, message: ui('transferUI.invalid') });
        setMessage(ui('transferUI.invalidLink'), "error");
        return true;
      }
      await openShare(recipient);
      return true;
    }
    clearRecipientError();
    void loadCapabilities().then(()=>Promise.all([loadMyShares(), loadUnfinishedSessions(), refreshQueueState()])).catch(()=>{});
    return true;
  }

  function hide() {
    // Pausing is safe: queue state persists and resumes on the next visit.
    visible = false;
    if (recipientShareId() !== null) clearShare();
    unlockedSharePasswords.clear();
    if (activePasswordResolver) closePasswordModal(null);
    updates.flushPending();
    updates.cancelProgress();
  }

  function accountUpdated({deferLoad=false}={}) {
    const ownerChanged=currentOwner()!==queueOwner;
    updates.cancel();
    ownerGeneration += 1;
    ownedShareIds = new Set();
    if(ownerChanged) {
      if (activePasswordResolver) closePasswordModal(null);
      clearShare();downloadGrants.clear();unlockedSharePasswords.clear();serverSessions=[];loadedShares=[];
      capabilities={storage_limit_bytes:0,stored_bytes:0,reserved_bytes:0,used_bytes:0,
        max_share_bytes:5*1024*1024*1024,max_files_per_share:500,part_size_bytes:PART_SIZE_HINT};
      if(element('transferPrivate'))element('transferPrivate').checked=false;
      if(element('transferMyShares'))element('transferMyShares').innerHTML=`<div class="transfer-empty">${escapeHtml(ui('transferUI.loadingShares'))}</div>`;
      if(element('transferQueue'))element('transferQueue').innerHTML='';progressNodes=new Map();
      if(element('transferUnfinishedSessions'))element('transferUnfinishedSessions').innerHTML=`<div class="transfer-empty">${escapeHtml(ui('transferUI.loadingTasks'))}</div>`;
      element('transferExpansion')?.remove();
      setText('transferQuotaText',ui('transfer.quota'));
      const quotaBar=element('transferQuotaBar');if(quotaBar){quotaBar.value=0;quotaBar.max=1;}
      showValidationErrors([]);
      setMessage('');
      updateTabCounts();
    }
    updateCurrentShareActions();
    restoreQueue();
    restoreCleanupQueue();
    if(deferLoad || (!authenticated() && Boolean(storage.getItem(ACCOUNT_SESSION_KEY)))) {visible=false;return;}
    if (visible) {
      renderQueue();
      void loadCapabilities();
      void loadMyShares();
    }
    if (location.pathname === "/transfer" && recipientShareId() === null) {
      void Promise.all([loadUnfinishedSessions(), retryCleanupPending()]);
    }
  }

  const dashboardSummary = () => ({ count: queue.length, paused: queue.filter(entry => entry.paused).length, running });
  return Object.freeze({ show, hide, accountUpdated, addFiles, renderQueue, dashboardSummary });
}

export function renderExpansionPanel(panel,state,language,submit) {
  const lang = language.split("-")[0];
  const tr = (zh,en,ja) => lang==="ja"?ja:lang==="en"?en:zh;
  const add = (tag,text,parent=panel) => {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  };
  const date = at => new Date(at).toLocaleString(language);
  const size = bytes => (bytes / 1e9).toLocaleString(language,{maximumFractionDigits:9})+" GB";
  const names = {
    metered:tr("按量存储","Pay as you go","従量制"),
    fixed:tr("固定容量","Fixed storage","固定容量"),
    transfer:tr("快传周期扩容","Recurring transfer storage","転送用の定期拡張"),
    once:tr("快传单次扩容","One-time transfer storage","転送用の単発拡張")
  };
  const label = item => item.kind==="metered" ? names.metered : names[item.kind]+" · "+size(item.bytes);
  const title = add("summary",tr("扩容与续费","Storage plans","容量と更新"));
  const terms = state.terms ?? {minGb:10,maxGb:1000,stepGb:10,fixed:2,metered:2,member:1.6};
  const selected = state.selections ?? state.offers;
  const selection = (code,bytes) => {
    const item=selected.find(o=>o.code===code);
    return item?.kind==="fixed" ? {...item,bytes} : item;
  };
  const current = selection(state.current,state.currentBytes);
  const next = selection(state.next,state.nextBytes);
  const money = value => "¥"+(value/1e6).toFixed(6);
  if (current) title.textContent += " · "+label(current);
  if (state.deadline) {
    const left = Math.ceil((state.deadline-Date.now())/3600000);
    add("p",tr("超出","Over limit","超過")+" "+size(state.overBytes)+" · "+(left>0?
      tr("保护期还剩 "+left+" 小时",left+" h of protection left","保護期間の残り "+left+" 時間"):
      tr("保护期已结束","Protection ended","保護期間終了"))).setAttribute("role","status");
    add("p",tr("仅可导出、下载或删除。保护期内超额费用由平台承担，无需补缴。扩容或释放足够空间即解锁，逾期从最大文件开始清理。",
      "Only export, download and deletion are available. We cover overage during protection. Nothing to repay. Add or free enough space to unlock before cleanup starts with the largest files.",
      "エクスポート、ダウンロード、削除が可能です。保護期間の超過分は当社負担で、後払いは不要です。容量を確保するとすぐ解除されます。期限後は大きいファイルから削除されます。")+" "+date(state.deadline));
  }
  if (state.current) add("p",tr("本期截止","Paid through","有効期限")+" "+date(state.paidUntil));
  if (state.renewalFailed) add("p",tr("续费未成功。请核对钱包余额和消费上限后重新购买。",
    "Renewal failed. Check your wallet and spending limit before buying again.",
    "更新できませんでした。残高と利用上限を確認して再購入してください。")).setAttribute("role","alert");
  else if (state.next) add("p",tr("下期自动续费","Renews automatically","次回の自動更新")+(next?" · "+label(next):""));
  if (!state.offers.length) add("p",tr("暂时无法报价。","Quotes are unavailable.","現在見積もりを取得できません。"));
  if (state.history?.length) {
    const details = add("details","");
    add("summary",tr("最近消费明细","Recent charges","最近の利用明細"),details);
    const list = add("ol","",details);
    for (const item of state.history) {
      const status = item.state==="metering" ? tr("预占上限","Maximum hold","最大確保額")+" "+money(item.maximumMicros)
        : item.state==="processing" ? tr("核对中","Pending","確認中")
        : item.state==="declined" ? tr("未扣款","No charge","請求なし")
        : tr("已扣","Charged","請求額")+" "+money(item.collectedMicros);
      const info=[date(item.at),label(item),status];
      if (item.renewal) info.push(tr("自动续费","Auto-renewal","自動更新"));
      if (item.refundedMicros) info.push(tr("已退","Refunded","返金済み")+" "+money(item.refundedMicros));
      add("li",info.join(" · "),list);
    }
  }
  const actions = add("div","");
  const notice = add("p","");
  notice.setAttribute("role","status");
  const confirmation = add("div","");
  let busy=false;
  const button=(parent,text,body)=>{
    const control=add("button",text,parent);
    control.type="button";
    control.className="button-secondary";
    control.onclick=async()=>{
      if (busy) return;
      const input=typeof body==="function"?body():body;
      if (!input) return;
      busy=true;
      control.disabled=true;
      notice.textContent=tr("正在核对…","Checking…","確認中…");
      confirmation.replaceChildren();
      try {
        const result=await submit(input);
        if (!result || !panel.isConnected) return;
        if (input.fixedGB!==undefined && input.fixedGB!==panel.querySelector('input[type="number"]')?.valueAsNumber) return;
        if (input.action==="quote") {
          const amount=(result.metered?tr("本次预占 ","Hold now ","今回の確保額 "):"")+money(result.amountMicros);
          const detail=result.metered ? [names.metered,"×"+result.multiplierTenths/10]
            : [tr("本期增加","Additional storage","今期の追加容量"),size(result.bytes)];
          notice.textContent = [...detail,amount,
            tr("截止","Until","期限"),date(result.endsAt),result.recurring?
              tr("下期按届时价格自动续费","Auto-renews at the next cycle’s price","次回は更新時の料金で自動更新"):
              tr("不续费","No renewal","更新なし")].join(" · ");
          button(confirmation,result.metered?tr("确认按量计费","Confirm pay as you go","従量制を確認"):tr("确认钱包支付","Confirm wallet payment","ウォレットで支払う"),{action:"confirm",id:result.id}).focus();
        } else notice.textContent=tr("状态已更新","Status updated","状態を更新しました");
      } catch (error) {
        const messages={
          INVALID_CAPACITY:tr("请输入 10 GB 的正整数倍。","Enter a positive multiple of 10 GB.","10 GB単位で入力してください。"),
          PLAN_CHANGED:tr("方案已变更或报价已过期，请刷新。","Plan changed or quote expired. Refresh to continue.","プランが変更されたか見積もりの期限が切れました。再読み込みしてください。"),
          PERIOD_UNVERIFIED:tr("账期尚未确认，暂时无法报价。","Waiting for the verified billing period.","請求期間の確認中です。"),
          PRICE_UNVERIFIED:tr("价格暂未确认。","Pricing is unavailable.","料金を確認できません。"),
          FX_UNVERIFIED:tr("汇率暂未确认。","Exchange rate unavailable.","為替レートを確認できません。"),
          OFFER_UNAVAILABLE:tr("此方案暂不可用。","Plan unavailable.","このプランは利用できません。")
        };
        notice.textContent=messages[error.code] || tr("请刷新核对钱包和容量，勿重复下单。","Refresh to check wallet and storage before ordering again.","再注文前に更新して残高と容量をご確認ください。");
      } finally {busy=false;control.disabled=false;}
    };
    return control;
  };
  if (state.deadline) {
    button(actions,tr("管理已有文件","Manage files","ファイルを管理"),{action:"files"});
    button(actions,tr("重新检查","Check again","再確認"),{action:"refresh"});
  }
  if (state.pending) {
    button(actions,tr("核对未决订单","Check pending order","未処理の注文を確認"),{action:"confirm",id:state.pending});
    return;
  }
  const fixed=state.offers.find(o=>o.kind==="fixed");
  if (fixed) {
    const group=add("div","");
    actions.before(group);
    const caption=add("label",tr("固定扩容总量（GB）","Total fixed storage to add (GB)","固定追加容量の合計（GB）"),group);
    const quantity=add("input","",caption);
    quantity.type="number";
    quantity.min=String(terms.minGb);quantity.max=String(terms.maxGb);quantity.step=String(terms.stepGb);
    quantity.inputMode="numeric";
    quantity.required=true;
    quantity.value=String(current?.kind==="fixed"?Math.min(terms.maxGb,Math.max(terms.minGb,current.bytes/1e9)):terms.minGb);
    const defer=()=>current && (current.kind!=="fixed" || quantity.valueAsNumber<=current.bytes/1e9);
    const choose=button(group,"",()=>{
      if (!quantity.reportValidity()) return;
      return {action:defer()?"schedule":"quote",code:fixed.code,fixedGB:quantity.valueAsNumber,revision:state.revision,locale:lang};
    });
    const update=()=>{
      confirmation.replaceChildren();
      notice.textContent="";
      choose.textContent=defer()?tr("下期生效","Apply next cycle","次回から適用"):tr("查看报价","Get quote","見積もり");
      choose.disabled=!quantity.validity.valid || (next?.kind==="fixed" && next.bytes===quantity.valueAsNumber*1e9);
    };
    quantity.oninput=update;
    update();
    add("small",terms.minGb+"–"+terms.maxGb+" GB · "+tr("每 10 GB 一档。固定和快传周期包按成本 ×"+terms.fixed+"，降级或取消下期生效，本期不退款。",
      "Choose in 10 GB steps. Fixed and recurring transfer packs cost "+terms.fixed+"× for everyone. Downgrades and cancellations apply next cycle without a refund.",
      "10 GB単位。固定容量と転送の定期パックは原価の"+terms.fixed+"倍です。減量・解約は次回から適用し、今期分の返金はありません。"),group);
  }
  if (state.offers.some(o=>o.kind==="metered") || current?.kind==="metered") {
    const rate=add("p",tr("按量无需设置容量上限。普通用户按成本 ×"+terms.metered+"，付费会员 ×"+terms.member+"。按新增占用预占本期剩余费用，按实际用量结算，受钱包余额和消费上限约束。",
      "No capacity cap to set. Pay "+terms.metered+"× cost, or "+terms.member+"× as a paid member. New usage places a hold for the rest of the cycle, subject to your wallet and spending limit. Only actual usage is charged.",
      "容量上限の設定は不要です。通常は原価の"+terms.metered+"倍、有料会員は"+terms.member+"倍です。残高と利用上限の範囲で増加分の残期間の料金を確保し、実際の利用量で精算します。"));
    actions.before(rate);
    if (current?.kind==="metered" && state.overBytes) {
      button(actions,tr("核对恢复费用","Review new hold","再開時の確保額を確認"),
        {action:"quote",code:current.code,revision:state.revision,locale:lang});
    }
  }
  for (const item of state.offers) {
    if (item.kind==="fixed") continue;
    const defer=state.current && (!current || current.kind!==item.kind || item.bytes<=current.bytes);
    if (defer && (item.kind==="once" || item.code===state.next || !current || (current.kind===item.kind && item.bytes>current.bytes))) continue;
    button(actions,(defer?tr("下期改为","Switch next cycle","次回から変更"):tr("查看报价","Quote","見積もり"))+" · "+label(item),
      {action:defer?"schedule":"quote",code:item.code,revision:state.revision,locale:lang});
  }
  if (state.next) button(actions,tr("关闭续费，保留本期容量","Stop renewal and keep this period","今期の容量を保ち更新停止"),
    {action:"schedule",code:null,revision:state.revision});
}
