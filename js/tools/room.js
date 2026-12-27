import { displayLanguage, translate, formatDateTime } from '../core/locale.js?release=20261221-aeris-v70-accounts';
import { t as commonText } from '../core/i18n.js?release=20261221-aeris-v70-accounts';
export const roomCopy = {
  'pending': ["等待同步","Waiting to sync","同期待ち"],
  'sending': ["正在发送","Sending","送信中"],
  'saved': ["已送达","Delivered","配信済み"],
  'privacy': ["隐私模式 · 仅使用加密中继","Privacy mode · Encrypted relay only","プライバシー保護・暗号化中継のみ"],
  'privateRoom': ["全房间仅使用加密中继","Encrypted relay only for everyone","全員が暗号化中継のみを使用"],
  'strict': ["严格直连 · 全员确认，断线不转中继","Direct only · Everyone must opt in, no relay fallback","直接接続限定・全員の同意が必要、中継なし"],
  'blocked': ["严格直连未就绪，发送已暂停","Direct path unverified. Sending paused.","直接接続を確認できないため送信を停止中"],
  'strictActive': ["严格直连","Direct only","直接接続限定"],
  'network': ["默认优先直连，失败或超时可转加密中继。直连可能暴露 IP。隐私模式仅走中继，服务可见连接信息。","Automatic mode may relay encrypted retries. Direct peers may see your IP. Privacy mode uses only the relay, which sees connection metadata.","自動では失敗時に暗号化中継を使用します。直接接続では相手に IP が見える場合があります。中継でも接続情報は見えます。"],
  'direct': ["自动 · 当前直连","Auto · Direct","自動・直接接続"],
  'relay': ["加密中继","Encrypted relay","暗号化中継"],
  'mixed': ["自动 · 含加密中继","Auto · Includes encrypted relay","自動・暗号化中継を含む"],
  'alone': ["等待对方加入","Waiting for a peer","参加待ち"],
  'localOnly': ["仅在线传送。房主退出或刷新即关房，意外断线最多等待 20 秒。","Online only. Leaving or refreshing as host ends the room. A dropped host connection has up to 20 seconds to return.","オンライン限定。ホストの退出・更新で終了し、予期しない切断時は最長20秒待ちます。"],
  'clip': ["通过邀请链接连接设备。可粘贴最多 100 KiB 的文字，接收端点「复制」。","Connect with the invitation link. Paste up to 100 KiB of text, then choose Copy on the receiving device.","招待リンクで端末を接続します。100 KiBまで貼り付け、受信側でコピーします。"],
  'copiedText': ["已复制","Copied","コピーしました"],
  'retired': ["旧版房间已停用，请使用新的加密邀请。","Older rooms are retired. Use a new encrypted invitation.","旧ルームは終了しました。新しい暗号化招待を使用してください。"],
  'failed': ["发送失败","Send failed","送信失敗"],
  'expired': ["已过期","Expired","期限切れ"],
  'seconds': ["剩余 {count} 秒","{count}s left","残り{count}秒"],
  'minutes': ["剩余 {count} 分钟","{count} min left","残り{count}分"],
  'hours': ["剩余 {hours} 小时 {minutes} 分","{hours}h {minutes}m left","残り{hours}時間{minutes}分"],
  'legacy': ["旧版房间已停用","Legacy rooms retired","旧ルームの提供は終了しました"],
  'join': ["加入端到端加密房间","Join an end-to-end encrypted room","エンドツーエンド暗号化されたルームに参加"],
  'inviteNote': ["加入时验证邀请，进入后显示剩余时间。浏览器无法阻止系统截图或录屏。","Your invitation is verified when you join. Time remaining appears inside. Browsers cannot block screenshots or screen recordings.","参加時に招待を確認し、入室後に残り時間を表示します。ブラウザではスクリーンショットや画面録画を防止できません。"],
  'legacyHint': ["请向房主索取新的加密邀请。","Ask the host for a new encrypted invitation.","ホストに新しい暗号化招待を依頼してください。"],
  'view': ["查看留言","View messages","メッセージを表示"],
  'discard': ["清除本机损坏的房间密钥","Delete damaged room key on this device","この端末の破損したルーム鍵を削除"],
  'lost': ["房主丢失密钥，关闭房间","Close as owner after losing the key","鍵を紛失したオーナーとしてルームを閉じる"],
  'copyDraft': ["复制本机未提交的旧版草稿","Copy unsent draft from the previous version","端末にある旧バージョンの未送信の下書きをコピー"],
  'recent': ["本机最近加入","Recently joined on this device","この端末で最近参加したルーム"],
  'back': ["退出聊天，房主退出会关闭房间","Leave chat. If the host leaves, the room closes.","チャットを退出します。ホストが退出するとルームは閉じます。"],
  'invite': ["邀请","Invite","招待"],
  'manage': ["房间信息与管理","Room details and settings","ルーム情報と管理"],
  'messages': ["房间消息","Room messages","ルームのメッセージ"],
  'jump': ["新消息 ↓","New messages ↓","新着メッセージ ↓"],
  'editor': ["输入消息","Type a message","メッセージを入力"],
  'send': ["发送","Send","送信"],
  'details': ["房间信息","Room details","ルーム情報"],
  'link': ["邀请链接","Invitation link","招待リンク"],
  'revoke': ["撤销邀请","Revoke invitation","招待を取り消す"],
  'qr': ["显示邀请二维码","Show invitation QR code","招待用QRコードを表示"],
  'scanStrict': ["此邀请要求严格直连。请核对网络风险并手动勾选后加入。","This invitation requires direct only. Review the network risks and opt in before joining.","直接接続限定の招待です。通信上のリスクを確認し、手動で同意してから参加してください。"],
  'newInvite': ["生成新邀请","Create new invitation","新しい招待を作成"],
  'warning': ["链接与二维码仅交给信任的人。如有密码，请另行发送。","Share the link and QR code only with people you trust. Send the password separately, if set.","リンクとQRコードは信頼できる相手にのみ共有してください。パスワードは別途送ってください。"],
  'limit': ["每批最多 10 个附件，接收时发送方须在线。","Up to 10 attachments per batch. The sender must remain online.","1回10件まで。受信時は送信者の接続が必要です。"],
  'protectionHint': ["保护无法阻止外部拍摄或收回对方已保存的内容。","Protection cannot prevent external recording or remove copies others have saved.","別の機器での撮影や相手が保存済みのコピーの回収はできません。"],
  'license': ["OpenPGP.js 许可与源码","OpenPGP.js license and source","OpenPGP.js のライセンスとソースコード"],
  'members': ["成员","Members","メンバー"],
  'identity': ["显示名称可重复。通过其他可信渠道核对密钥指纹，确认对方身份。最近同步时间不代表已读。","Names may be identical. Verify key fingerprints through another trusted channel to confirm identities. Last sync does not indicate a read receipt.","同じ表示名の人がいる場合があります。別の信頼できる手段で鍵のフィンガープリントを照合し、本人を確認してください。最終同期時刻は既読を示すものではありません。"],
  'clear': ["清空留言","Clear messages","メッセージをすべて削除"],
  'leave': ["退出房间","Leave room","ルームを退出"],
  'close': ["关闭房间","Close room","ルームを閉じる"],
  'reason': ["举报原因","Reason for reporting","通報理由"],
  'spam': ["垃圾消息","Spam","スパム"],
  'abuse': ["骚扰或滥用","Harassment or abuse","嫌がらせ・不正利用"],
  'other': ["其他","Other","その他"],
  'invalid': ["无法验证或解密此消息","Could not verify or decrypt this message","このメッセージを検証または復号できません"],
  'restored': ["已恢复本机加密草稿。","Encrypted draft restored from this device.","この端末の暗号化された下書きを復元しました。"],
  'draftError': ["本机草稿无法解密，请重新输入。","Could not decrypt your local draft. Please type it again.","この端末の下書きを復号できません。もう一度入力してください。"],
  'draftSave': ["本机草稿未能保存。","Could not save your draft on this device.","この端末に下書きを保存できませんでした。"],
  'end': ["房间已过期，已停止同步。","Room expired. Sync stopped.","ルームの期限が切れたため同期を停止しました。"],
  'legacyEmpty': ["暂无旧版留言","No earlier messages","旧バージョンのメッセージはありません"],
  'empty': ["还没有消息","No messages yet","まだメッセージはありません"],
  'unread': ["{count} 条新消息 ↓","New messages: {count} ↓","新着メッセージ{count}件 ↓"],
  'notRequested': ["未请求截图保护","Screen capture protection was not requested","画面キャプチャの保護は要求されていません"],
  'protected': ["系统截图与录屏保护已开启","System screenshot and recording protection is on","システムのスクリーンショット・録画防止が有効です"],
  'unsupported': ["此设备不支持系统级截图保护。","This device does not support system screenshot protection.","この端末はシステムによるスクリーンショット防止に対応していません。"],
  'capacity': ["{time} 到期 · 最多保留 {count} 条消息","Expires {time} · Message limit: {count}","{time}に期限切れ・最大{count}件を保持"],
  'id': ["房间 ID · {id}","Room ID · {id}","ルームID・{id}"],
  'requested': ["房主已请求保护。{status}","The owner requested protection. {status}","オーナーが保護を要求しています。{status}"],
  'off': ["关闭截图保护","Turn off screenshot protection","スクリーンショット防止をオフ"],
  'on': ["开启截图保护","Turn on screenshot protection","スクリーンショット防止をオン"],
  'expires': ["邀请有效至 {time}，撤销后立即失效。","Invitation valid until {time}. Revoking it takes effect immediately.","招待は{time}まで有効です。取り消すとすぐに無効になります。"],
  'noLink': ["当前没有可用的邀请链接。","No active invitation link.","有効な招待リンクはありません。"],
  'owner': [" · 房主"," · Owner","・オーナー"],
  'self': ["（我）"," (you)","（自分）"],
  'signature': ["设备签名验证失败","Device signature verification failed","端末の署名を検証できませんでした"],
  'fingerprint': ["密钥指纹","Key fingerprint","鍵のフィンガープリント"],
  'report': ["举报","Report","通報"],
  'sync': ["最近同步 {time}","Last sync {time}","最終同期 {time}"],
  'never': ["尚无同步记录","Never synced","未同期"],
  'closed': ["房间已关闭。","Room closed.","ルームが閉じられました。"],
  'connecting': ["正在连接…","Connecting…","接続しています…"],
  'info': ["信息","Info","情報"],
  'people': ["房间信息与管理，共 {count} 名成员","Room details and settings. Members: {count}","ルーム情報と管理、メンバー{count}人"],
  'readonly': ["只读","Read only","読み取り専用"],
  'reconnect': ["重连中…","Reconnecting…","再接続中…"],
  'offline': ["离线 · 联网后重试","Offline · Will retry when connected","オフライン・接続後に再試行"],
  'waiting': ["连接中…","Connecting…","接続中…"],
  'plain': ["旧版消息未端到端加密","Earlier messages lack end-to-end encryption","旧バージョンのメッセージはエンドツーエンド暗号化されていません"],
  'encrypted': ["端到端加密","End-to-end encrypted","エンドツーエンド暗号化"],
  'create': ["正在创建房间…","Creating room…","ルームを作成しています…"],
  'connect': ["正在连接房间…","Connecting to room…","ルームに接続しています…"],
  'busy': ["创建中…","Creating…","作成中…"],
  'contact': ["。请联系房主。"," Please contact the room owner."," ルームのオーナーにお問い合わせください。"],
  'copied': ["旧版草稿已复制。","Earlier draft copied.","旧バージョンの下書きをコピーしました。"],
  'copyError': ["复制失败，请重试。","Could not copy. Try again.","コピーできませんでした。もう一度お試しください。"],
  'needLink': ["请先输入邀请链接或房间 ID。","Enter an invitation link or room ID.","招待リンクまたはルームIDを入力してください。"],
  'inviteMembers': ["邀请成员","Invite members","メンバーを招待"],
  'processing': ["正在处理…","Working…","処理中…"],
  'deleteKey': ["清除本机房间密钥","Delete room key on this device","この端末のルーム鍵を削除"],
  'deleteWarn': ["清除后，本机将失去该房间的历史消息、草稿和待发消息，无法恢复。需要新的邀请链接才能重新加入。","This device will permanently lose the room’s history, drafts and pending messages. You’ll need a new invitation link to rejoin.","この端末の履歴、下書き、送信待ちのメッセージは復元できなくなります。再参加には新しい招待リンクが必要です。"],
  'delete': ["确认清除","Confirm deletion","削除する"],
  'deleted': ["本机损坏的密钥已清除，请向房主索取新的邀请链接。","Damaged local key deleted. Ask the owner for a new invitation link.","破損した鍵をこの端末から削除しました。オーナーに新しい招待リンクを依頼してください。"],
  'ownerClose': ["房主关闭房间","Close as owner","オーナーとしてルームを閉じる"],
  'closeId': ["关闭 {id} 后，所有人都将失去访问权。此操作无法撤销。","Closing {id} removes access for everyone. This cannot be undone.","{id}を閉じると全員がアクセスできなくなります。この操作は取り消せません。"],
  'confirmClose': ["确认关闭","Confirm closure","閉じる"],
  'manual': ["未能自动复制，请手动复制已选中的链接。","Automatic copy failed. Copy the selected link manually.","自動コピーできませんでした。選択されたリンクを手動でコピーしてください。"],
  'linkCopied': ["邀请链接已复制。","Invitation link copied.","招待リンクをコピーしました。"],
  'linkFailed': ["复制失败，请手动复制邀请链接。","Copy failed. Copy the invitation link manually.","コピーできませんでした。招待リンクを手動でコピーしてください。"],
  'secret': ["二维码包含完整邀请链接，请仅发给受邀人。","The QR code contains the full invitation link. Share it only with invitees.","QRコードには招待リンク全体が含まれます。招待する相手にのみ送ってください。"],
  'updated': ["已更新截图保护设置。","Screenshot protection updated.","スクリーンショット防止の設定を更新しました。"],
  'created': ["新邀请已生成。","New invitation created.","新しい招待を作成しました。"],
  'revokeHint': ["撤销后，旧链接和二维码立即失效。现有成员仍可访问。","The old link and QR code will stop working immediately. Current members will retain access.","以前のリンクとQRコードはすぐに無効になります。現在のメンバーは引き続きアクセスできます。"],
  'revoked': ["旧邀请已撤销。","Previous invitation revoked.","以前の招待を取り消しました。"],
  'clearHint': ["清空在线成员的消息窗口。已另存的副本无法收回。","Clear messages on connected devices. Saved copies cannot be recalled.","接続中の端末のメッセージを消去します。保存済みのコピーは回収できません。"],
  'cleared': ["房间已清空。","Room cleared.","ルームのメッセージを削除しました。"],
  'closeHint': ["房间关闭后所有成员都无法访问。此操作无法撤销。","Closing this room removes access for all members. This cannot be undone.","ルームを閉じると全員がアクセスできなくなります。この操作は取り消せません。"],
  'leaveHint': ["退出将删除本机房间密钥和待发消息。再次加入需要新邀请，不能恢复历史消息。","Leaving deletes this device’s room key and pending messages. Rejoining requires a new invitation and will not restore history.","退出するとこの端末のルーム鍵と送信待ちのメッセージが削除されます。再参加には新しい招待が必要で、履歴は復元できません。"],
  'removeWarn': ["移除“{name}”后，该设备将无法获取后续消息。已保存的消息无法收回。","Removing “{name}” blocks future messages on that device. Saved messages cannot be recalled.","「{name}」を削除すると、その端末で今後のメッセージを取得できなくなります。保存済みのメッセージは回収できません。"],
  'remove': ["移除成员","Remove member","メンバーを削除"],
  'removed': ["成员已移除，旧邀请已失效。","Member removed. Previous invitation invalidated.","メンバーを削除し、以前の招待を無効にしました。"],
  'reportHint': ["将对“{name}”的举报原因加密发送给在线房主，不含聊天正文。","Send the report reason about “{name}” to the online host, without chat text.","「{name}」の通報理由だけをオンラインのホストに暗号化して送信します。"],
  'submit': ["提交举报","Submit report","通報する"],
  'reported': ["举报已提交。","Report submitted.","通報を送信しました。"],
  'verify': ["成员设备尚未通过验证，暂时不能重试。","Member devices are unverified. Retry is unavailable.","メンバーの端末が未確認のため、再試行できません。"],
  'retry': ["已请求重试。","Retry requested.","再試行をリクエストしました。"],
  'tooLong': ["内容超过 100 KiB（UTF-8），请分段发送。","Split text larger than 100 KiB (UTF-8).","100 KiB（UTF-8）を超える場合は分けて送信してください。"],
  'sendError': ["发送失败，请检查房间状态后重试。","Send failed. Check room status and try again.","送信できませんでした。ルームの状態を確認して再試行してください。"],
};
const ui = (id, params) => id.startsWith('room.')
  ? translate(roomCopy, id.slice(5), params) : commonText(id,params);
import { bindMessages, t } from '../core/i18n.js?release=20261221-aeris-v70-accounts';
import { createMotionScope, motionDuration, MOTION } from "../core/motion.js?release=20261221-aeris-v70-accounts";
import { reconcileKeyedRows } from "../core/keyed-list.js?release=20261221-aeris-v70-accounts";
import { escapeHtml } from "../core/ui.js?release=20261221-aeris-v70-accounts";
import { iconSvg } from "./catalog.js?release=20261221-aeris-v70-accounts";
import { readRoomDraft, writeRoomDraft, roomLink } from "./room-store.js?release=20261221-aeris-v70-accounts";
import { mediaCopy, attachmentButton, mediaDialogs, fileBubble, mountRoomMedia } from "./room-media.js?release=20261221-aeris-v70-accounts";
import { createRoomClient } from "./room-client.js?release=20261221-aeris-v70-accounts";

const encryptedId = /^r38_[0-9a-f]{32}$/;
const statusText = { get pending(){return ui('room.pending')}, get sending(){return ui('room.sending')}, get saved(){return ui('room.saved')}, get failed(){return ui('room.failed')} };
const clock = date => formatDateTime(date,{hour:'2-digit',minute:'2-digit',hour12:false});
const remaining = (end) => {
  const seconds = Math.ceil((Date.parse(end) - Date.now()) / 1000);
  if (seconds <= 0) return ui('room.expired');
  if (seconds < 60) return ui('room.seconds',{count:seconds});
  if (seconds <= 3600) return ui('room.minutes',{count:Math.ceil(seconds/60)});
  return ui('room.hours',{hours:Math.floor(seconds/3600),minutes:Math.floor(seconds/60)%60});
};

function setupView(shareId,clipboard) {
  const privacyOption = id => `<label class="chat-option"><input type="checkbox" id="${id}" /> <span data-msg="${id === "roomPrivate" ? "room.privateRoom" : "room.privacy"}">${escapeHtml(ui(id === "roomPrivate" ? "room.privateRoom" : "room.privacy"))}</span></label>
    <label class="chat-option"><input type="checkbox" id="${id==='roomPrivate'?'roomStrict':'joinStrict'}" /> <span data-msg="room.strict">${escapeHtml(ui('room.strict'))}</span></label>
    <small data-msg="room.network">${escapeHtml(ui('room.network'))}</small>`;
  const legacy = shareId && !encryptedId.test(shareId);
  return `<p class="room-invite-note" data-msg="room.localOnly">${escapeHtml(ui('room.localOnly'))}</p>
  ${clipboard ? `<p class="room-invite-note" data-msg="room.clip">${escapeHtml(ui('room.clip'))}</p>` : ""}
  <div class="chat-start">
    ${shareId ? "" : `<section class="temporary-card">
      <h3 data-msg="toolsUI.roomCreate">${escapeHtml(t('toolsUI.roomCreate'))}</h3>
      <label><span data-msg="toolsUI.roomName">${escapeHtml(t('toolsUI.roomName'))}</span><input id="roomTitle" maxlength="60" autocomplete="off" data-msg="placeholder=toolsUI.roomTitle" placeholder="${escapeHtml(t('toolsUI.roomTitle'))}" /></label>
      <label><span data-msg="toolsUI.author">${escapeHtml(t('toolsUI.author'))}</span><input id="roomAuthor" maxlength="30" autocomplete="off" data-msg="placeholder=toolsUI.guest" placeholder="${escapeHtml(t('toolsUI.guest'))}" /></label>
      <div class="chat-pair">
        <label><span data-msg="toolsUI.validity">${escapeHtml(t('toolsUI.validity'))}</span><input id="tempMinutes" data-config="minutes" type="number" min="1" max="10080" value="60" required /></label>
        <label><span data-msg="toolsUI.retention">${escapeHtml(t('toolsUI.retention'))}</span><input id="roomMaxMessages" data-config="maxMessages" type="number" min="1" max="200" value="50" required /></label>
      </div>
      <label><span data-msg="toolsUI.password">${escapeHtml(t('toolsUI.password'))}</span><input id="tempPassword" type="password" maxlength="128" autocomplete="new-password" /></label>
      <label class="chat-option"><input id="roomSecure" type="checkbox" data-config="secure" /> <span data-msg="toolsUI.screen">${escapeHtml(t('toolsUI.screen'))}</span></label>
      <small data-msg="toolsUI.screenHint">${escapeHtml(t('toolsUI.screenHint'))}</small>
      ${privacyOption("roomPrivate")}
      <button class="primary" id="createTempBtn" type="button" data-msg="toolsUI.encrypt">${escapeHtml(t('toolsUI.encrypt'))}</button>
    </section>`}
    <section class="${shareId ? "chat-join" : "temporary-card"}">
      <h3 data-msg="${legacy ? 'room.legacy' : shareId ? 'room.join' : 'toolsUI.join'}">${legacy ? ui('room.legacy') : shareId ? ui('room.join') : t('toolsUI.join')}</h3>
      ${shareId && !legacy ? `<p class="room-invite-note" data-msg="room.inviteNote">${escapeHtml(ui('room.inviteNote'))}</p>` : ""}
      ${shareId ? "" : `<label><span data-msg="toolsUI.invite">${escapeHtml(t('toolsUI.invite'))}</span><input id="roomId" autocomplete="off" spellcheck="false" autocapitalize="off" data-msg="placeholder=toolsUI.inviteHint" placeholder="${escapeHtml(t('toolsUI.inviteHint'))}" /></label>`}
      ${legacy ? "" : `<label><span data-msg="toolsUI.author">${escapeHtml(t('toolsUI.author'))}</span><input id="joinRoomAuthor" maxlength="30" autocomplete="off" data-msg="placeholder=toolsUI.guest" placeholder="${escapeHtml(t('toolsUI.guest'))}" /></label>`}
      <label><span data-msg="share.password">${escapeHtml(t('share.password'))}</span><input id="roomPassword" type="password" autocomplete="off" maxlength="128" /></label>
      <small data-msg="${legacy ? 'room.legacyHint' : 'toolsUI.joinHint'}">${legacy ? ui('room.legacyHint') : t('toolsUI.joinHint')}</small>
      ${privacyOption("joinPrivate")}
      <small id="roomDirectHint" role="status" hidden data-msg="room.scanStrict">${escapeHtml(ui('room.scanStrict'))}</small>
      <button class="${shareId ? "primary" : "button-secondary"}" type="button" id="openRoomBtn" data-msg="${legacy ? 'room.view' : 'toolsUI.reopen'}">${legacy ? ui('room.view') : t('toolsUI.reopen')}</button>
      <button id="discardLostRoomBtn" type="button" class="button-secondary" hidden data-msg="room.discard">${escapeHtml(ui('room.discard'))}</button>
      <button id="closeLostRoomBtn" type="button" class="button-ghost" hidden data-msg="room.lost">${escapeHtml(ui('room.lost'))}</button>
      ${legacy ? `<button class="button-ghost" type="button" id="copyOldRoomDraftBtn" hidden data-msg="room.copyDraft">${escapeHtml(ui('room.copyDraft'))}</button>` : ""}
      <div id="roomRecent" hidden><h4 data-msg="room.recent">${escapeHtml(ui('room.recent'))}</h4><div></div></div>
    </section>
  </div>
  <p role="status" class="chat-feedback" id="roomSetupStatus"></p>`;
}

const conversation = () => `<dialog id="roomChat" aria-labelledby="roomName" class="chat-window">
  <header>
    <button id="roomBackBtn" class="button-ghost" type="button" aria-label="${escapeHtml(ui('room.back'))}" data-msg="aria-label=room.back common.back">${escapeHtml(t('common.back'))}</button>
    <div class="chat-heading">
      <h2 id="roomName"></h2>
      <div><span id="roomExpires"></span> · <span id="roomSyncStatus" role="status"></span></div>
    </div>
    <button id="roomInviteBtn" type="button" class="button-secondary" data-msg="room.invite">${escapeHtml(ui('room.invite'))}</button>
    <button id="roomInfoBtn" type="button" class="button-ghost" aria-label="${escapeHtml(ui('room.manage'))}">${iconSvg("users")}<span></span></button>
  </header>
  <div class="chat-security"><span id="roomEncryption"></span><span id="roomProtection" role="status"></span></div>
  <div class="chat-stream">
    <div id="roomMessages" role="log" aria-label="${escapeHtml(ui('room.messages'))}" data-msg="aria-label=room.messages" tabindex="0" aria-relevant="additions"></div>
    <button id="roomJumpBtn" type="button" class="button-secondary" hidden data-msg="room.jump">${escapeHtml(ui('room.jump'))}</button>
  </div>
  <div class="chat-bottom">
    <p class="chat-feedback" id="roomNotice" role="status"></p>
    <p class="chat-feedback" id="roomFeedback" role="status"></p>
    <div id="roomTransfers" hidden></div>
    <div class="chat-composer">
      ${attachmentButton()}
      <textarea id="roomMessage" rows="1" autocomplete="off" spellcheck="false" aria-label="${escapeHtml(ui('room.editor'))}" data-msg="aria-label=room.editor placeholder=room.editor" placeholder="${escapeHtml(ui('room.editor'))}" maxlength="102401"></textarea>
      <button type="button" class="primary" id="postRoomBtn" data-msg="room.send">${escapeHtml(ui('room.send'))}</button>
    </div>
  </div>
</dialog>
<dialog class="chat-window" id="roomInfo" aria-labelledby="roomInfoTitle">
  <header><h2 id="roomInfoTitle" data-msg="room.details">${escapeHtml(ui('room.details'))}</h2><button id="closeRoomInfoBtn" type="button" class="button-ghost" data-msg="common.back">${escapeHtml(ui('common.back'))}</button></header>
  <div class="chat-settings">
    <div id="roomInfoBody">
      <div id="roomInvitePanel" hidden>
        <p id="roomInviteStatus"></p>
        <div id="roomActiveInvite">
          <label><span data-msg="room.link">${escapeHtml(ui('room.link'))}</span><input id="roomInviteLink" readonly autocomplete="off" spellcheck="false" /></label>
          <div class="chat-actions">
            <button class="primary" id="copyRoomLinkBtn" type="button" data-msg="transfer.copy">${escapeHtml(ui('transfer.copy'))}</button>
            <button class="button-secondary" id="revokeRoomBtn" type="button" data-msg="room.revoke">${escapeHtml(ui('room.revoke'))}</button>
          </div>
          <details id="roomQr"><summary data-msg="room.qr">${escapeHtml(ui('room.qr'))}</summary><div></div></details>
        </div>
        <button class="button-secondary" id="newRoomInviteBtn" type="button" data-msg="room.newInvite">${escapeHtml(ui('room.newInvite'))}</button>
        <small data-msg="room.warning">${escapeHtml(ui('room.warning'))}</small>
      </div>
      <div id="roomDetails">
        <p id="roomCapacity"></p><small id="roomCode"></small>
        <small id="roomFileLimit" hidden data-msg="room.limit">${escapeHtml(ui('room.limit'))}</small>
        <div id="roomCapture">
          <p id="roomCaptureStatus"></p>
          <small data-msg="room.protectionHint">${escapeHtml(ui('room.protectionHint'))}</small>
          <button class="button-secondary" id="roomSecureBtn" type="button"></button>
          <small><a href="/vendor/openpgp-NOTICE.txt" target="_blank" rel="noopener noreferrer" data-msg="room.license">${escapeHtml(ui('room.license'))}</a></small>
        </div>
        <section id="roomPeople">
          <h3 data-msg="room.members">${escapeHtml(ui('room.members'))}</h3>
          <small data-msg="room.identity">${escapeHtml(ui('room.identity'))}</small>
          <div id="roomMembers"></div>
        </section>
        <div class="chat-actions">
          <button class="button-secondary" id="clearRoomBtn" type="button" data-msg="room.clear">${escapeHtml(ui('room.clear'))}</button>
          <button class="button-secondary" id="leaveRoomBtn" type="button" data-msg="room.leave">${escapeHtml(ui('room.leave'))}</button>
          <button class="button-secondary" id="closeRoomBtn" type="button" data-msg="room.close">${escapeHtml(ui('room.close'))}</button>
        </div>
      </div>
    </div>
    <div id="roomConfirm" hidden>
      <p id="roomConfirmText"></p>
      <fieldset id="roomReason" hidden>
        <legend data-msg="room.reason">${escapeHtml(ui('room.reason'))}</legend>
        <label class="chat-option"><input type="radio" name="roomReason" value="spam" checked /> <span data-msg="room.spam">${escapeHtml(ui('room.spam'))}</span></label>
        <label class="chat-option"><input type="radio" name="roomReason" value="abuse" /> <span data-msg="room.abuse">${escapeHtml(ui('room.abuse'))}</span></label>
        <label class="chat-option"><input type="radio" name="roomReason" value="other" /> <span data-msg="room.other">${escapeHtml(ui('room.other'))}</span></label>
      </fieldset>
      <div class="chat-actions">
        <button class="button-secondary" id="cancelRoomActionBtn" type="button" data-msg="common.cancel">${escapeHtml(ui('common.cancel'))}</button>
        <button class="primary" id="confirmRoomActionBtn" type="button" data-msg="shell.confirm">${escapeHtml(ui('shell.confirm'))}</button>
      </div>
    </div>
  </div>
  <p id="roomInfoFeedback" role="status" class="chat-feedback"></p>
</dialog>`;

function bubble(message, mine) {
  const invalid = message.status === "invalid";
  const failed = mine && message.status === "failed";
  const date = new Date(message.created_at);
  return `<article class="chat-bubble${mine ? " is-mine" : ""}" data-message-id="${escapeHtml(message.message_id)}" data-status="${escapeHtml(message.status)}">
    ${message.file ? fileBubble(message.file) : `<div class="chat-content" dir="auto">${invalid ? ui('room.invalid') : escapeHtml(message.text)}</div>`}
    <footer>${!mine && !invalid ? `<strong dir="auto">${escapeHtml(message.name)}</strong>` : ""}
      <time datetime="${date.toISOString()}" title="${formatDateTime(date,{dateStyle:'short',timeStyle:'medium'})}">${clock(date)}</time>
      ${mine && !invalid ? `<span>${statusText[message.status] || ""}</span>` : ""}
      ${!invalid && !message.file ? `<button type="button" class="button-ghost" data-copy-text>${escapeHtml(ui('transfer.copy'))}</button>` : ""}
      ${failed && !message.file ? `<button class="button-ghost" type="button">${escapeHtml(ui('common.retry'))}</button>` : ""}
    </footer>
  </article>`;
}

export function mountTemporaryRoom({ root, bridge, showQrCode, shareId = "", clipboard = false }) {
  const scope = createMotionScope();
  root.innerHTML = setupView(shareId,clipboard) + conversation() + mediaDialogs();
  const find = (id) => root.querySelector("#" + id);
  const chat = find("roomChat");
  const info = find("roomInfo");
  const messages = find("roomMessages");
  const editor = find("roomMessage");
  const create = find("createTempBtn");
  const open = find("openRoomBtn");
  const lost = find("closeLostRoomBtn");
  const discard = find("discardLostRoomBtn");
  let current, state, confirmAction, timer;
  const updateLabels = bindMessages(root,{room:roomCopy,media:mediaCopy});
  scope.listen(document, 'aeris-language-change', () => {
    updateLabels();
    if (state && chat.open) {
      find("roomEncryption").innerHTML = state.legacy ? ui('room.plain') : iconSvg("password") + ui('room.encrypted');
      if (info.open && state.id && !confirmAction) find("roomInfoTitle").textContent = find('roomInvitePanel').hidden ? ui('room.details') : ui('room.inviteMembers');
      showRoom(state);
    }
  });
  const media = mountRoomMedia({ find, scope, client: () => current, feedback, enter });
  let following = true;
  let busy = false;
  let unread = 0;

  let draft, draftTimer;
  let draftWrites = Promise.resolve();

  async function restoreDraft() {
    const account = bridge.isAuthenticated() ? bridge.accountId() : "guest";
    const source = draft = { key: account + ":" + state.id, memberId: state.member_id };
    if (state.strict) { source.memoryOnly=true; return; }
    try {
      await draftWrites;
      const text = await readRoomDraft(source.key, source.memberId);
      if (source !== draft || source.edited || !text) return;
      editor.value = text;
      growEditor();
      feedback(ui('room.restored'));
    } catch {
      if (source === draft) feedback(ui('room.draftError'), true);
    }
  }

  function saveDraft() {
    scope.clearTimeout(draftTimer);
    if (!draft?.dirty || draft.memoryOnly) return;
    const source = draft;
    const text = editor.value;
    source.dirty = false;
    draftWrites = draftWrites.then(() => writeRoomDraft(source.key, source.memberId, text)).catch(() => {
      if (source === draft) feedback(ui('room.draftSave'), true);
    });
  }

  function maskPrivateContent(hidden) {
    if (hidden) saveDraft();
    media.mask(hidden && Boolean(state?.secure));
    for (const dialog of [chat, info]) dialog.toggleAttribute("data-room-masked", hidden && Boolean(state?.secure));
  }
  scope.listen(document, "visibilitychange", () => maskPrivateContent(document.hidden));
  scope.listen(window, "pagehide", () => maskPrivateContent(true));
  scope.listen(window, "pageshow", () => maskPrivateContent(document.hidden));

  function enter(node) {
    const duration = motionDuration("fast");
    if (duration && node.animate && document.documentElement.dataset.p07Ui !== "disabled") {
      scope.trackAnimation(node.animate([{ opacity: 0.5, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration, easing: MOTION.easing }));
    }
  }

  function feedback(text, error = false) {
    const line = find(info.open ? "roomInfoFeedback" : chat.open ? "roomFeedback" : "roomSetupStatus");
    line.textContent = text;
    line.classList.toggle("is-error", error);
  }

  function clearInvite() {
    find("roomInviteLink").value = "";
    find("roomQr").open = false;
    find("roomQr").querySelector("div").replaceChildren();
  }

  function closeInfo() {
    info.close();
    clearInvite();
    confirmAction = null;
    find("roomConfirm").hidden = true;
    find("roomInfoBody").hidden = false;
    find("roomInfoFeedback").textContent = "";
    find("roomConfirmText").textContent = "";
  }

  function clearConversation() {
    media.clear();
    closeInfo();
    chat.close();
    saveDraft();
    draft = null;
    scope.clearTimeout(timer);
    editor.value = "";
    editor.style.removeProperty("height");
    find("roomName").textContent = "";
    find("roomCode").textContent = "";
    find("roomNotice").textContent = "";
    find("roomFeedback").textContent = "";
    find("roomJumpBtn").hidden = true;
    unread = 0;
    following = true;
    for (const container of [messages, find("roomMembers")]) reconcileKeyedRows(container, [], {});
    state = null;
  }

  function endSession() {
    const previous = current;
    current = null;
    // Close the top layer and remove decrypted content before releasing the native window.
    clearConversation();
    previous?.dispose();
  }

  function newClient() {
    const session = createRoomClient({ bridge, onTransfers: media.drawJobs, onChange(next) {
      if (session === current && !scope.disposed) showRoom(next);
    } });
    current = session;
    return session;
  }

  async function listRecent() {
    if (shareId) return;
    const session = current;
    find("roomRecent").hidden = true;
    try {
      const rooms = await session.recent();
      if (session !== current || scope.disposed) return;
      const recent = find("roomRecent");
      recent.hidden = !rooms.length;
      const list = recent.querySelector("div");
      list.replaceChildren();
      for (const room of rooms) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button-ghost";
        button.dataset.roomResume = room.id;
        button.textContent = `${room.title} · ${remaining(room.expires_at)}`;
        list.append(button);
      }
    } catch (error) {
      if (session === current) feedback(error.message, true);
    }
  }

  function returnToStart(message = "", error = false) {
    if (message) draft = null;
    endSession();
    newClient();
    feedback(message, error);
    void listRecent();
    open.focus({ preventScroll: true });
  }

  function back() {
    if (media.back()) return true;
    if (info.open) {
      if (confirmAction) cancelConfirmation();
      else closeInfo();
      return true;
    }
    if (!chat.open) return false;
    returnToStart();
    return true;
  }

  function updateClock() {
    scope.clearTimeout(timer);
    const left = Date.parse(state.expires_at) - Date.now();
    if (left <= 0) {
      returnToStart(ui('room.end'), true);
      return;
    }
    find("roomExpires").textContent = remaining(state.expires_at);
    timer = scope.timeout(updateClock, Math.min(left, left < 60000 ? 1000 : 15000));
  }

  function clearUnread() {
    unread = 0;
    find("roomJumpBtn").hidden = true;
  }
  function scrollToEnd() {
    messages.scrollTop = messages.scrollHeight;
    following = true;
    clearUnread();
  }

  function updateMessages(items, memberId, labels) {
    // Messages are immutable once saved. Reconcile only status/order changes or new rows.
    const oldIds = new Set([...messages.children].map(node => node.dataset.messageId));
    const added = items.filter(item => !oldIds.has(item.message_id));
    const atBottom = following;
    const top = atBottom ? 0 : messages.getBoundingClientRect().top;
    const anchor = !atBottom && [...messages.children].find(node => node.getBoundingClientRect().bottom >= top);
    const before = anchor && anchor.getBoundingClientRect().top;
    reconcileKeyedRows(messages, items, {
      key: item => item.message_id,
      signature: item => displayLanguage() + ":" + item.status + ":" + item.created_at + ":" + labels.get(item.member_id),
      render: item => bubble({ ...item, name: labels.get(item.member_id) || item.name }, item.member_id === memberId),
      empty: `<p class="chat-empty">${state.legacy ? ui('room.legacyEmpty') : ui('room.empty')}</p>`,
    });
    if (atBottom) {
      scrollToEnd();
      if (added.length && items.length) enter(messages.lastElementChild);
    } else {
      if (anchor?.isConnected) messages.scrollTop += anchor.getBoundingClientRect().top - before;
      unread += added.filter(item => item.member_id !== memberId).length;
      if (unread) {
        find("roomJumpBtn").hidden = false;
        find("roomJumpBtn").textContent = ui('room.unread',{count:unread});
      }
    }
  }

  function protection() {
    if (!state.secure) return ui('room.notRequested');
    return state.protected ? ui('room.protected') : ui('room.unsupported');
  }

  function updateInfo() {
    const people = state.members.filter(member => !member.removed);
    const isOwner = state.owner;
    const legacy = state.legacy;
    find("roomCapacity").textContent = ui('room.capacity',{time:bridge.formatDate(state.expires_at),count:state.max_messages});
    find("roomCode").textContent = ui('room.id',{id:state.id});
    find("roomCapture").hidden = legacy;
    find("roomCaptureStatus").textContent = state.secure ? ui('room.requested',{status:protection()}) : protection();
    find("roomSecureBtn").hidden = !isOwner;
    find("roomSecureBtn").textContent = state.secure ? ui('room.off') : ui('room.on');
    find("clearRoomBtn").hidden = legacy ? !bridge.isAuthenticated() : !isOwner;
    find("closeRoomBtn").hidden = !isOwner;
    find("leaveRoomBtn").hidden = isOwner || legacy;
    find("roomPeople").hidden = legacy;
    if (!find("roomInvitePanel").hidden) {
      if (find("roomInviteLink").value !== state.inviteLink) clearInvite();
      if (state.inviteLink) find("roomInviteLink").value = state.inviteLink;
      find("roomActiveInvite").hidden = !state.inviteLink;
      find("newRoomInviteBtn").hidden = Boolean(state.inviteLink);
      find("roomInviteStatus").textContent = state.inviteLink ? ui('room.expires',{time:bridge.formatDate(state.expires_at)}) : ui('room.noLink');
    }
    const list = find("roomMembers");
    reconcileKeyedRows(list, people, {
      key: member => member.member_id,
      render(member) {
        const self = member.member_id === state.member_id;
        const id = escapeHtml(member.member_id);
        return `<div class="chat-person">
          <div><strong dir="auto">${escapeHtml(member.displayName)}</strong>${member.member_id === state.owner_id ? ui('room.owner') : ""}${self ? ui('room.self') : ""}<small></small>
            ${!member.verified ? `<p class="chat-feedback is-error">${escapeHtml(ui('room.signature'))}</p>` :
              `<details><summary>${escapeHtml(ui('room.fingerprint'))}</summary><code>${escapeHtml(member.fingerprint)}</code></details>`}
          </div>
          ${self ? "" : `<div class="chat-actions">
            ${!isOwner && member.member_id !== state.owner_id ? `<button type="button" class="button-ghost" data-room-report="${id}">${escapeHtml(ui('room.report'))}</button>` : ""}
            ${isOwner ? `<button type="button" class="button-secondary" data-room-remove="${id}">${escapeHtml(ui('clip.remove'))}</button>` : ""}
          </div>`}
        </div>`;
      },
    });
    people.forEach((member, index) => {
      list.children[index].querySelector("small").textContent = member.last_seen ? ui('room.sync',{time:bridge.formatDate(member.last_seen)}) : ui('room.never');
    });
  }

  function showRoom(next) {
    if (next.connection === "closed") {
      returnToStart(next.notice || ui('room.closed'), true);
      return;
    }
    if (!next.id) {
      feedback(next.notice || ui('room.connecting'));
      return;
    }
    state = next;
    const counts = new Map();
    for (const { name } of state.members) counts.set(name, (counts.get(name) || 0) + 1);
    const labels = new Map();
    for (const member of state.members) {
      member.displayName = counts.get(member.name) > 1 ? member.name + " · " + (member.verified ? member.fingerprint : member.member_id).slice(0, 8) : member.name;
      labels.set(member.member_id, member.displayName);
    }
    updateClock();
    if (!state) return;
    find("roomName").textContent = state.title || ui('toolsUI.roomTitle');
    find("roomInviteBtn").hidden = !state.owner;
    find("roomFileLimit").hidden = !state.files;
    const people = state.members.filter(m => !m.removed);
    find("roomInfoBtn").querySelector("span").textContent = state.legacy ? ui('room.info') : people.length;
    find("roomInfoBtn").setAttribute("aria-label", state.legacy ? ui('room.details') : ui('room.people',{count:people.length}));
    find("postRoomBtn").disabled = state.connection !== "online" || state.transport==='blocked' || people.length < 2 || people.some(member => !member.verified);
    const connection = state.legacy ? ui('room.readonly') : ({
      online: state.transport === 'waiting' ? ui('room.alone') : ({blocked:ui('room.blocked'),direct:state.strict?ui('room.strictActive'):ui('room.direct'),relay:ui('room.relay'),mixed:ui('room.mixed')})[state.transport], offline: navigator.onLine ? ui('room.reconnect') : ui('room.offline'), connecting: ui('room.waiting'),
    })[state.connection];
    if (find("roomSyncStatus").textContent !== connection) find("roomSyncStatus").textContent = connection;
    const capture = state.legacy ? "" : protection();
    if (find("roomProtection").textContent !== capture) find("roomProtection").textContent = capture;
    find("roomProtection").classList.toggle("is-warning", state.secure && !state.protected);
    if (find("roomNotice").textContent !== state.notice) find("roomNotice").textContent = state.notice || "";
    editor.parentElement.hidden = Boolean(state.legacy);
    maskPrivateContent(document.hidden);
    if (!chat.open) {
      for (const field of root.querySelectorAll("input[type=password]")) field.value = "";
      if (find("roomId")) find("roomId").value = state.id;
      lost.hidden = discard.hidden = true;
      find("roomEncryption").innerHTML = state.legacy ? ui('room.plain') : iconSvg("password") + ui('room.encrypted');
      chat.showModal();
      enter(chat);
      if (!state.legacy) void restoreDraft();
    }
    updateMessages(state.messages, state.member_id, labels);
    media.update(state);
    if (info.open) updateInfo();
  }

  async function connect(mode, input = "") {
    if (busy || chat.open) return;
    if (mode === "create" && (!find("tempMinutes").reportValidity() || !find("roomMaxMessages").reportValidity())) return;
    busy = true;
    open.disabled = true;
    if (create) create.disabled = true;
    lost.hidden = discard.hidden = true;
    feedback(mode === "create" ? ui('room.create') : ui('room.connect'));
    const trigger = mode === "create" ? create : open;
    const label = trigger.textContent;
    trigger.textContent = mode === "create" ? ui('room.busy') : ui('room.waiting');
    const session = current;
    try {
      if (mode === "create") {
        await session.create({
          title: find("roomTitle").value.trim() || "临时聊天",
          name: find("roomAuthor").value.trim() || "访客",
          password: find("tempPassword").value,
          minutes: find("tempMinutes").valueAsNumber,
          max_messages: find("roomMaxMessages").valueAsNumber,
          privacy: find("roomPrivate").checked, strict: find('roomStrict').checked,
          secure: find("roomSecure").checked,
        });
      } else if (mode === "resume" || (!shareId && encryptedId.test(input))) {
        await session.resume(input, find('joinPrivate').checked, find('joinStrict').checked);
      } else if (!encryptedId.test(input) && /^[a-zA-Z0-9_-]+$/.test(input)) {
        throw Error(ui('room.retired'));
      } else {
        await session.join({ strict:find('joinStrict').checked, privacy: find("joinPrivate").checked, link: input, password: find("roomPassword").value, name: find("joinRoomAuthor").value.trim() || "访客" });
      }
      if (current === session) find("roomSetupStatus").textContent = "";
    } catch (error) {
      if (session !== current) return;
      if (error.code === "share_password_invalid") {
        find("roomPassword").value = "";
        find("roomPassword").focus();
      }
      if (shareId && ["invite_invalid","invite_revoked","room_closed","room_expired","room_not_found"].includes(error.code)) {
        find("roomPassword").value = "";
        open.closest(".chat-join").hidden = true;
        feedback(error.code === "invite_revoked" ? error.message : error.message + ui('room.contact'), true);
      } else feedback(error.message, true);
      if (mode === "create" || mode === "join") void listRecent();
      if (error.code === "room_key_lost" && encryptedId.test(error.roomId)) {
        discard.dataset.id = error.roomId;
        discard.hidden = false;
      }
      const id = error.roomId || input;
      if (mode === "resume" && encryptedId.test(id) && bridge.isAuthenticated() && ["room_key_lost", "room_key_missing"].includes(error.code)) {
        lost.dataset.id = id;
        lost.hidden = false;
      }
    } finally {
      busy = false;
      trigger.textContent = label;
      open.disabled = false;
      if (create) create.disabled = false;
    }
  }

  const copyOldDraft = find("copyOldRoomDraftBtn");
  if (copyOldDraft && !bridge.isAuthenticated()) {
    const localDraft = () => {
      if (bridge.isAuthenticated()) return;
      const entry = bridge.offlineDrafts.get("guest", "room:share:" + shareId);
      if (entry?.kind === "temporary_room" && typeof entry.data?.message === "string") return entry.data.message;
    };
    copyOldDraft.hidden = !localDraft();
    scope.listen(copyOldDraft, "click", async () => {
      const text = localDraft();
      if (!text) { copyOldDraft.hidden = true; return; }
      const copied = await bridge.copyText(text);
      if (!scope.disposed) feedback(copied ? ui('room.copied') : ui('room.copyError'), !copied);
    });
  }

  for (const prefix of ['room','join']) {
    const strict=find(prefix+'Strict'), privacy=find(prefix+'Private');
    if (!strict) continue;
    scope.listen(strict,'change',()=>{ privacy.disabled=strict.checked; });
    scope.listen(privacy,'change',()=>{ strict.disabled=privacy.checked; });
  }
  scope.listen(create, "click", () => void connect("create"));
  scope.listen(open, "click", () => {
    const input = shareId || find("roomId").value.trim();
    if (!input) return feedback(ui('room.needLink'), true);
    if (!shareId && input.includes("#invite=")) find("roomId").value = "";
    void connect("join", input);
  });
  // A scanned link may require consent. Never select a network policy for the user.
  function hintPolicy() {
    let strict=false;
    try { strict=roomLink(shareId || find("roomId").value.trim()).fragment.endsWith(".direct-v1"); }
    catch { /* Incomplete links are validated on Join. */ }
    find("roomDirectHint").hidden=!strict;
  }
  if (shareId) hintPolicy();
  scope.listen(find("roomId"), "input", () => { lost.hidden = discard.hidden = true; hintPolicy(); });
  scope.listen(find("roomRecent"), "click", event => {
    const target = event.target.closest("[data-room-resume]");
    if (target) void connect("resume", target.dataset.roomResume);
  });

  function showInfo(invite) {
    find("roomInvitePanel").hidden = !invite;
    find("roomDetails").hidden = invite;
    find("roomInfoTitle").textContent = invite ? ui('room.inviteMembers') : ui('room.details');
    updateInfo();
    info.showModal();
    enter(info);
  }

  function confirm(prompt, label, action, success = "", report = false) {
    confirmAction = { action, success };
    find("roomInfoBody").hidden = true;
    find("roomReason").hidden = !report;
    find("roomConfirm").hidden = false;
    find("roomConfirmText").textContent = prompt;
    find("confirmRoomActionBtn").textContent = label;
    find("roomInfoFeedback").textContent = "";
    if (!info.open) info.showModal();
    find("cancelRoomActionBtn").focus({ preventScroll: true });
  }

  function cancelConfirmation() {
    if (!chat.open) return closeInfo();
    find("roomConfirm").hidden = true;
    find("roomInfoBody").hidden = false;
    confirmAction = null;
    feedback("");
    find("closeRoomInfoBtn").focus();
  }

  async function execute(button, action, message) {
    const session = current;
    button.disabled = true;
    feedback(ui('room.processing'));
    try {
      await action();
      if (session !== current) return;
      if (confirmAction?.action === action) cancelConfirmation();
      feedback(message);
    } catch (error) {
      if (session === current) feedback(error.message, true);
    } finally {
      button.disabled = false;
    }
  }

  scope.listen(discard, "click", () => {
    find("roomInfoTitle").textContent = ui('room.deleteKey');
    const id = discard.dataset.id;
    confirm(ui('room.deleteWarn'), ui('room.delete'), async () => {
      await current.discardLost(id);
      discard.hidden = true;
      await listRecent();
    }, ui('room.deleted'));
  });
  scope.listen(lost, "click", () => {
    find("roomInfoTitle").textContent = ui('room.ownerClose');
    const id = lost.dataset.id;
    confirm(ui('room.closeId',{id}), ui('room.confirmClose'), async () => {
      await current.closeLost(id);
      lost.hidden = discard.hidden = true;
      await listRecent();
    }, ui('room.closed'));
  });
  scope.listen(find("confirmRoomActionBtn"), "click", event => {
    if (confirmAction) void execute(event.currentTarget, confirmAction.action, confirmAction.success);
  });
  scope.listen(find("cancelRoomActionBtn"), "click", cancelConfirmation);
  scope.listen(find("roomBackBtn"), "click", back);
  scope.listen(find("closeRoomInfoBtn"), "click", back);
  for (const dialog of [info, chat]) {
    scope.listen(dialog, "cancel", event => { event.preventDefault(); back(); });
  }
  scope.listen(find("roomInfoBtn"), "click", () => showInfo(false));
  scope.listen(find("roomInviteBtn"), "click", () => showInfo(true));
  scope.listen(find("copyRoomLinkBtn"), "click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    const session = current;
    try {
      const copied = await bridge.copyText(find("roomInviteLink").value);
      if (session !== current || !info.open) return;
      if (!copied) {
        find("roomInviteLink").select();
        feedback(ui('room.manual'), true);
      } else feedback(ui('room.linkCopied'));
    } catch {
      if (session === current && info.open) feedback(ui('room.linkFailed'), true);
    } finally {
      button.disabled = false;
    }
  });
  scope.listen(find("roomQr"), "toggle", event => {
    const target = event.currentTarget.querySelector("div");
    target.replaceChildren();
    if (event.currentTarget.open && state?.inviteLink) {
      showQrCode(target, state.inviteLink);
      target.append(ui('room.secret'));
      target.querySelector("img")?.scrollIntoView({block:"nearest"});
    }
  });
  scope.listen(find("roomSecureBtn"), "click", event => {
    void execute(event.currentTarget, () => current.manage("secure", !state.secure), ui('room.updated'));
  });
  scope.listen(find("newRoomInviteBtn"), "click", event => {
    void execute(event.currentTarget, () => current.manage("invite"), ui('room.created'));
  });
  scope.listen(find("revokeRoomBtn"), "click", () => {
    confirm(ui('room.revokeHint'), ui('room.revoke'), () => current.manage("revoke"), ui('room.revoked'));
  });
  scope.listen(find("clearRoomBtn"), "click", () => {
    confirm(ui('room.clearHint'), ui('room.clear'), async () => {
      if (!state.legacy) return current.manage("clear");
      const session = current;
      await bridge.api("/api/temporary/room/clear", { id: state.id });
      if (session === current) showRoom({ ...state, messages: [] });
    }, ui('room.cleared'));
  });
  scope.listen(find("closeRoomBtn"), "click", () => {
    confirm(ui('room.closeHint'), ui('room.close'), () => current.manage("close"));
  });
  scope.listen(find("leaveRoomBtn"), "click", () => {
    confirm(ui('room.leaveHint'), ui('room.leave'), () => current.manage("leave"));
  });
  scope.listen(find("roomMembers"), "click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const id = button.dataset.roomRemove || button.dataset.roomReport;
    const member = state.members.find(item => item.member_id === id);
    if (button.dataset.roomRemove) {
      confirm(ui('room.removeWarn',{name:member.displayName}), ui('room.remove'), () => current.manage("remove", id), ui('room.removed'));
    } else {
      confirm(ui('room.reportHint',{name:member.displayName}), ui('room.submit'),
        () => current.report(id, find("roomReason").querySelector(":checked").value), ui('room.reported'), true);
    }
  });

  scope.listen(messages, "scroll", () => {
    following = messages.scrollTop + messages.clientHeight >= messages.scrollHeight - 32;
    if (following) clearUnread();
  }, { passive: true });
  scope.listen(messages, "click", event => {
    const button = event.target.closest("button");
    if (!button || button.hasAttribute("data-open-file")) return;
    if (button.hasAttribute("data-copy-text")) {
      const item = state.messages.find(m => m.message_id === button.closest("article").dataset.messageId);
      if (item) void execute(button, async () => {
        if (!await bridge.copyText(item.text)) throw Error(ui('room.copyError'));
      }, ui('room.copiedText'));
      return;
    }
    if (find("postRoomBtn").disabled) return feedback(ui('room.verify'), true);
    void execute(button, () => current.retry(button.closest("article").dataset.messageId), ui('room.retry'));
  });
  scope.listen(find("roomJumpBtn"), "click", scrollToEnd);
  const resize = new ResizeObserver(() => {
    if (!chat.open) return;
    chat.toggleAttribute("data-short", chat.clientHeight < 240);
    if (following) scrollToEnd();
  });
  resize.observe(chat);
  resize.observe(messages);
  scope.add(() => resize.disconnect());

  function growEditor() {
    editor.style.height = "auto";
    editor.style.height = (editor.scrollHeight + 2) + "px";
  }
  async function send() {
    const text = editor.value;
    if (!draft || !text || find("postRoomBtn").disabled) return editor.focus();
    if (new TextEncoder().encode(text).length > 100 * 1024) {
      feedback(ui('room.tooLong'), true);
      return;
    }
    const session = current;
    feedback("");
    draft.edited = draft.dirty = true;
    editor.value = "";
    growEditor();
    try {
      await session.send(text);
      if (session === current) saveDraft();
    } catch (error) {
      if (session !== current) return;
      if (!editor.value && !state.messages.some(item => item.status === "failed" && item.text === text)) {
        editor.value = text;
        growEditor();
      }
      saveDraft();
      feedback(state.strict ? error.message : ui('room.sendError'), true);
    }
  }
  scope.listen(editor, "input", () => {
    growEditor();
    if (!draft) return;
    draft.edited = draft.dirty = true;
    scope.clearTimeout(draftTimer);
    draftTimer = scope.timeout(saveDraft, 250);
  });
  scope.listen(editor, "keydown", event => {
    if (event.key !== "Enter" || event.isComposing || event.keyCode === 229 || event.shiftKey) return;
    if (event.ctrlKey || event.metaKey || matchMedia("(pointer: fine)").matches) {
      event.preventDefault();
      void send();
    }
  });
  scope.listen(find("postRoomBtn"), "pointerdown", event => {
    if (document.activeElement === editor) event.preventDefault();
  });
  scope.listen(find("postRoomBtn"), "click", () => void send());

  function dispose() {
    scope.dispose();
    endSession();
    root.replaceChildren();
  }
  newClient();
  void listRecent();
  return { back, dispose };
}
