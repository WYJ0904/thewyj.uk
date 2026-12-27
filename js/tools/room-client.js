import { translate } from '../core/locale.js?release=20261221-aeris-v70-accounts';
export const roomClientCopy = {
  'large': ["此浏览器无法暂存大附件密文","This browser cannot stage large encrypted attachments.","このブラウザでは大きな暗号化ファイルを一時保存できません"],
  'cleanup': ["本机密文清理未完成","Local ciphertext cleanup incomplete.","端末上の暗号化データの削除が未完了です"],
  'limit': ["文件过大或本机附件总量超过 500 MiB","File too large or local attachments exceed 500 MiB.","ファイルが大きすぎるか、端末の添付が合計500 MiBを超えています"],
  'report': ["成员举报","Member report","メンバーの通報"],
  'switch': ["账户或房间已切换","The account or room changed.","アカウントまたはルームが変わりました"],
  'unconfirmed': ["房间服务未确认，请稍后重试","No confirmation from the room service. Try again later.","ルームサービスから応答がありません。しばらくしてから再試行してください"],
  'left': ["已离开房间","Left the room","ルームを退出しました"],
  'account': ["账户已切换，请重新进入","Account changed. Reopen the room.","アカウントが変わりました。もう一度入室してください"],
  'logout': ["已退出登录","Signed out","ログアウトしました"],
  'protection': ["无法启用系统截图保护，请重新进入房间","Could not enable system screenshot protection. Reopen the room.","システムのスクリーンショット防止を有効にできません。もう一度入室してください"],
  'expired': ["房间已过期","Room expired","ルームの有効期限が切れました"],
  'incomplete': ["成员信息不完整，请重新进入","Member information is incomplete. Reopen the room.","メンバー情報が不完全です。もう一度入室してください"],
  'guest': ["访客","Guest","ゲスト"],
  'invalid': ["消息无法验证或解密","Cannot verify or decrypt the message.","メッセージを検証または復号できません"],
  'roster': ["成员已变化，请确认成员列表后重试","Members changed. Check the list and try again.","メンバーが変わりました。一覧を確認して再試行してください"],
  'ack': ["尚未收到保存确认","Save confirmation pending","保存の確認待ちです"],
  'untrusted': ["成员签名无效，已暂停发送。请房主移除未通过验证的设备","Sending paused due to an invalid member signature. Ask the owner to remove unverified devices.","メンバーの署名が無効なため送信を一時停止しました。オーナーに未確認の端末の削除を依頼してください"],
  'retry': ["连接中断，正在重试","Disconnected. Retrying…","接続が切れました。再試行中…"],
  'me': ["我","You","自分"],
  'corrupt': ["本机待发消息损坏，未发送","Pending message damaged on this device. Nothing sent.","この端末の送信待ちメッセージが破損しているため送信しませんでした"],
  'missing': ["附件密文不完整","Encrypted attachment is incomplete.","添付ファイルの暗号化データが不完全です"],
  'resume': ["等待确认续传","Waiting for approval to resume","再開の確認待ち"],
  'file': ["本机附件不完整，请重新选择","The local attachment is incomplete. Select it again.","この端末の添付ファイルが不完全です。選択し直してください"],
  'noKey': ["此设备没有房间密钥，请使用完整邀请链接加入。旧消息无法恢复","No room key on this device. Join with the full invitation link. Earlier messages cannot be recovered.","この端末にルーム鍵がありません。招待リンク全体を使って参加してください。過去のメッセージは復元できません"],
  'login': ["请先登录再创建房间","Sign in to create a room.","ルームの作成にはログインが必要です"],
  'verify': ["请先确认成员安全码","Verify member security codes first.","先にメンバーのセキュリティコードを確認してください"],
  'length': ["请输入 1 至 4096 字节的消息","Enter a message of 1–4096 bytes.","メッセージは1～4096バイトで入力してください"],
  'local': ["未能加密或保存到本机，请重试","Could not encrypt or save locally. Try again.","暗号化または端末への保存ができませんでした。再試行してください"],
  'changed': ["成员已变化，请取消后重新选择并核对","Members changed. Cancel, select again and verify.","メンバーが変わりました。キャンセルして選択し直し、確認してください"],
  'encrypt': ["正在加密","Encrypting","暗号化中"],
  'wait': ["等待联网","Waiting for connection","接続待ち"],
  'parts': ["核对分片","Checking parts","分割データを確認中"],
  'upload': ["上传中","Uploading","アップロード中"],
  'part': ["分片尚未确认","Part confirmation pending","分割データの確認待ち"],
  'confirm': ["确认存储","Confirming storage","保存を確認中"],
  'pending': ["存储尚未确认","Storage confirmation pending","保存の確認待ち"],
  'send': ["正在发送","Sending","送信中"],
  'sent': ["发送尚未确认","Send confirmation pending","送信の確認待ち"],
  'failed': ["发送失败","Send failed","送信失敗"],
  'refresh': [" · 刷新后需重选"," · Select again after reloading","・再読み込み後に再選択"],
  'rights': ["请先核对房间权限及成员","Check room permissions and members first.","先にルームの権限とメンバーを確認してください"],
  'max': ["最多同时排队 10 个文件","Queue up to 10 files at a time.","一度に待機できるファイルは10件までです"],
  'queued': ["排队中","Queued","待機中"],
  'unavailable': ["附件不可用","Attachment unavailable","添付ファイルを利用できません"],
  'downloadError': ["下载失败，请检查网络和房间权限","Download failed. Check your connection and room permissions.","ダウンロードできませんでした。接続とルームの権限を確認してください"],
  'download': ["下载中","Downloading","ダウンロード中"],
  'decrypt': ["正在解密并验签","Decrypting and verifying signature","復号・署名の検証中"],
  'removed': ["附件已移除","Attachment removed","添付ファイルは削除されました"],
  'leave': ["已退出房间","Left the room","ルームを退出しました"],
  'close': ["房间已关闭","Room closed","ルームは閉じられました"],
  'reopen': ["密钥状态已变化，请重新打开房间","Key status changed. Reopen the room.","鍵の状態が変わりました。ルームを開き直してください"],
  'owner': ["请先使用房主账户登录","Sign in with the room owner’s account first.","オーナーのアカウントでログインしてください"],
};
const ui = id => translate(roomClientCopy, id.slice(11));
import { eraseRoom, forgetInvitation, loadDevice, recentRooms, roomLink, saveDevice } from "./room-store.js?release=20261221-aeris-v70-accounts";
import { liveFiles } from "./room-files.js?release=20261221-aeris-v70-accounts";
import { liveTransport } from "./room-live.js?release=20261221-aeris-v70-accounts";
const cryptoModule = () => import("./room-crypto.js?release=20261221-aeris-v70-accounts");

// Retired Task33 hook. Never replay a legacy outbox into a live membership.
export async function resumeRoomQueue() { return false; }

function requestSecureScreen() {
  const bridge = window.WYJRoomScreen;
  if (!bridge) return Promise.resolve(false);
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(false), 1500);
    bridge.onmessage = event => {
      if (event.data !== "protected") return;
      clearTimeout(timer);
      resolve(true);
    };
    bridge.postMessage("protect");
  });
}

export function createRoomClient({ bridge, onChange, onTransfers }) {
  const account = () => bridge.isAuthenticated() ? bridge.accountId() : "guest";
  let current;
  let disposed = false;
  const active = s => s && current === s && s.device.account === account() && !s.controller.signal.aborted;
  function check(s) {
    if (!active(s)) throw new DOMException(ui('roomClient.switch'), "AbortError");
  }
  function publish(s) {
    if (!active(s) || !s.room) return;
    const { id, title, expires_at, max_messages, secure, owner_id, invite_active } = s.room;
    const { member_id, fragment } = s.device;
    const owner = member_id === owner_id;
    const inviteLink = owner && invite_active && fragment ? location.origin + "/share/room/" + id + "#invite=" + fragment : "";
    const members = Array.from(s.roster.values(), ({ member_id, name, fingerprint, last_seen, removed, key }) =>
      ({ member_id, name, fingerprint, last_seen, removed, verified: Boolean(key) }));
    onChange({ id, title, expires_at, max_messages, secure, owner, owner_id, member_id, inviteLink, members,
      files: Boolean(s.files && s.room.files), transport:s.live.route, privacy:s.device.privacy, protected: s.protected, connection: s.connection, notice: s.notice,
      messages: Array.from(s.view.values()).map(m => ({ ...m })) });
  }

  function stopCurrent() {
    const s = current;
    if (!s) return;
    s.live?.stop();
    if (s.saved) void eraseRoom(s.device.key,s.device.member_id);
    current = null;
    s.controller.abort();
    s.files?.reset();
    clearTimeout(s.expiry);
    s.view.clear();
    s.roster.clear();
    if (s.requested) window.WYJRoomScreen?.postMessage("release");
  }
  function finish(s, notice, erase = true) {
    if (current !== s) return;
    const id = s.device.id;
    onChange({ id, connection: "closed", notice, members: [], messages: [], inviteLink: "" });
    if (current === s) stopCurrent();
    if (erase) return eraseRoom(s.device.key, s.device.member_id);
  }
  function start(device, pgp) {
    if (disposed || device.account !== account()) throw new DOMException(ui('roomClient.left'), "AbortError");
    stopCurrent();
    const s = current = { device, pgp, controller: new AbortController(), view: new Map(), roster: new Map(),
      protected:false,connection:"connecting",notice:"" };
    const options = { signal: s.controller.signal };
    window.addEventListener("aeris-room-switch", () => { finish(s, ui('roomClient.account'), false); }, options);
    window.addEventListener("aeris-room-logout", () => { void finish(s, ui('roomClient.logout')); }, options);
    return s;
  }

  async function protection(s, secure) {
    if (secure) {
      if (!s.protected) {
        s.requested = Boolean(window.WYJRoomScreen);
        s.protected = await requestSecureScreen();
        check(s);
        if (s.requested && !s.protected) throw new Error(ui('roomClient.protection'));
      }
    } else if (s.requested) {
      window.WYJRoomScreen?.postMessage("release");
      s.requested = s.protected = false;
    }
  }

  function remember(s, item) {
    if (s.view.has(item.message_id)) throw Error(ui('roomClient.invalid'));
    s.view.set(item.message_id,item);
    while (s.view.size>s.room.max_messages) {
      const oldest=s.view.keys().next().value;
      s.view.delete(oldest);
      s.files?.drop(oldest);
    }
    publish(s);
  }

  async function enter(device,pgp,fields) {
    const s=start(device,pgp);
    const failure=ui('roomClient.unconfirmed');
    try {
      s.key=await pgp.unlock(device);
      check(s);
      const api=device.account==='guest'?bridge.publicApi:bridge.api;
      s.live=liveTransport({
        device,pgp,key:s.key,failure,valid:()=>active(s),
        post:(path,body)=>api(path,body,{controller:s.controller,timeoutMs:12000}),
        async rosterChanged(room,roster,untrusted) {
          await protection(s,room.secure);
          check(s);
          if (!s.room) {
            device.title=room.title;
            device.expires_at=room.expires_at;
            s.expiry=setTimeout(()=>void finish(s,ui('roomClient.expired')),Date.parse(room.expires_at)-Date.now());
            if (fields.action!=='resume') {
              await saveDevice(device,true);
              s.saved=true;
              if (!active(s)) { await eraseRoom(device.key,device.member_id); check(s); }
            }
          } else if (s.room.clear!==room.clear) s.view.clear();
          s.room=room;
          s.roster=roster;
          s.untrusted=untrusted;
          s.notice=untrusted?ui('roomClient.untrusted'):'';
        },
        changed(problem) {
          s.connection=s.live.online()?'online':'offline';
          if(problem==='invalid') s.notice=ui('roomClient.invalid');
          publish(s);
        },
        message(sender,id,value) {
          const file=typeof value==='object'?value:null;
          if (file && (!s.room.files || file.size>s.room.limit)) throw Error(failure);
          remember(s,{member_id:sender,message_id:id,created_at:new Date().toISOString(),
            name:s.roster.get(sender).name,text:file?file.caption:value,file,status:'saved',epoch:s.device.epoch});
        },
        closed:()=>void finish(s,ui('roomClient.close')),
        reset:()=>s.files?.reset(),
        control:(peer,body)=>{
          if (body.report && s.room.owner_id===device.member_id && s.roster.has(body.report) &&
              ['spam','abuse','other'].includes(body.reason)) {
            s.notice=ui('roomClient.report')+' '+s.roster.get(body.report).name+' · '+body.reason;
            publish(s);
            return;
          }
          return s.files?.control(peer,body);
        },
        chunk:(...args)=>s.files?.chunk(...args),
      });
      s.files=liveFiles(s,{ui,remember:item=>remember(s,item),valid:()=>active(s),
        transfers:rows=>{if(active(s))onTransfers?.(rows);},
        warn:text=>{s.notice=text;publish(s);}});
      await s.live.start(fields);
      check(s);
      forgetInvitation();
    } catch(error) {
      if (current===s) stopCurrent();
      if (fields.action==='resume' && ['room_closed','member_invalid'].includes(error.code)) await eraseRoom(device.key,device.member_id);
      throw error;
    }
  }

  async function resume(id) {
    const device=await loadDevice(account()+':'+id);
    if (!device || !device.live) throw Object.assign(new Error(ui('roomClient.noKey')), {code:'room_key_missing'});
    await enter(device,await cryptoModule(),{action:'resume',privacy:device.privacy});
  }

  async function join({link,password='',name='',privacy=false}) {
    const {id,fragment}=roomLink(link.trim());
    const identity=account();
    const key=identity+':'+id;
    const saved=await loadDevice(key);
    if (saved?.live) {
      if (privacy && !saved.privacy) throw new Error(ui('roomClient.reopen'));
      return resume(id);
    }
    const pgp=await cryptoModule();
    const device={...await pgp.device(),id,key,account:identity,privacy,live:true};
    const {proof,ownerFingerprint,invite}=await pgp.enroll(device,fragment);
    device.ownerFingerprint=ownerFingerprint;
    await enter(device,pgp,{action:'join',proof,name:name.trim()||'访客',password,invite,public_key:device.public_key,privacy});
  }

  async function create({title,name,password='',minutes,max_messages,secure,privacy=false}) {
    const identity=account();
    if (identity==='guest' && !bridge.trial) throw new Error(ui('roomClient.login'));
    const pgp=await cryptoModule();
    const id='r38_'+(identity==='guest'?'00'+pgp.randomHex(15):pgp.randomHex(16));
    const device={...await pgp.device(),id,key:identity+':'+id,account:identity,privacy,live:true};
    device.ownerFingerprint=device.fingerprint;
    const {invite,fragment}=await pgp.invitation(id,await pgp.unlock(device));
    device.fragment=fragment;
    await enter(device,pgp,{action:'create',name:name?.trim()||'房主',title:title?.trim()||'临时聊天',
      password,invite,minutes,max_messages,secure:Boolean(secure),public_key:device.public_key,privacy});
  }

  function ready() {
    const s=current;
    check(s);
    if (!s.live.online() || !s.room || s.untrusted || s.roster.size<2) throw Error(ui('roomClient.verify'));
    return s;
  }
  async function send(text,retryId) {
    const s=ready();
    if (!text.trim() || new TextEncoder().encode(text).length>4096) throw Error(ui('roomClient.length'));
    const {member_id,epoch}=s.device;
    const message_id=retryId || s.pgp.randomHex(16);
    const item=s.view.get(message_id) || {member_id,message_id,text,name:s.roster.get(member_id).name,
      created_at:new Date().toISOString(),epoch};
    if (item.epoch!==epoch) throw Error(ui('roomClient.roster'));
    item.status='sending';
    if (!retryId) remember(s,item);
    else publish(s);
    try {
      const row=await s.pgp.seal({...s.device},s.key,s.roster,message_id,text);
      check(s);
      await s.live.send(row);
      item.status='saved';
    } catch(error) {
      item.status='failed';
      throw error;
    } finally { publish(s); }
  }

  async function manage(action,value) {
    const s=current;
    check(s);
    const params={action};
    let fragment;
    if (action==='invite') {
      const invitation=await s.pgp.invitation(s.device.id,s.key);
      params.invite=invitation.invite;
      fragment=invitation.fragment;
    }
    if (action==='secure') params.secure=value;
    if (action==='remove') params.target=value;
    check(s);
    s.live.manage(params);
    if (action==='leave' || action==='close') return finish(s,ui('roomClient.'+action));
    if (['invite','remove','revoke'].includes(action)) {
      s.device.fragment=fragment;
      await saveDevice(s.device);
    }
  }

  return {
    create,join,resume,manage,send,
    queueFiles:(...args)=>ready().files.queueFiles(...args),
    downloadFile:(...args)=>ready().files.downloadFile(...args),
    pauseDownload:(...args)=>current?.files.pauseDownload(...args),
    controlUpload:(...args)=>current.files.controlUpload(...args),
    dispose(){ disposed=true;stopCurrent(); },
    recent:()=>recentRooms(account()),
    async report(target,reason) {
      const s=ready();
      if (s.room.owner_id===s.device.member_id || target===s.room.owner_id) throw Error(ui('roomClient.rights'));
      await s.live.command(s.room.owner_id,{report:target,reason});
    },
    async retry(id) {
      const item=current?.view.get(id);
      if (item?.status==='failed' && !item.file) return send(item.text,id);
    },
    async discardLost(id) {
      const key=account()+':'+id;
      try { await loadDevice(key); }
      catch(error) { if (error.code==='room_key_lost' && error.memberId) return eraseRoom(key,error.memberId); throw error; }
      throw Error(ui('roomClient.reopen'));
    },
    async closeLost(){ throw Error(ui('roomClient.noKey')); },
  };
}
