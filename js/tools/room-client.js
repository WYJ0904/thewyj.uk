import { translate } from '../core/locale.js?release=20261221-aeris-v70-accounts';
export const roomClientCopy = {
  'large': ["此浏览器无法暂存大附件密文","This browser cannot stage large encrypted attachments.","このブラウザでは大きな暗号化ファイルを一時保存できません"],
  'cleanup': ["本机密文清理未完成","Local ciphertext cleanup incomplete.","端末上の暗号化データの削除が未完了です"],
  'limit': ["文件过大或本机附件总量超过 500 MiB","File too large or local attachments exceed 500 MiB.","ファイルが大きすぎるか、端末の添付が合計500 MiBを超えています"],
  'report': ["成员举报","Member report","メンバーの通報"],
  'switch': ["账户或房间已切换","The account or room changed.","アカウントまたはルームが変わりました"],
  'recovering': ["房主暂时断线，最多等待 20 秒。发送已暂停。","Host disconnected. Sending paused for up to 20 seconds.","ホストの切断により最長20秒間送信を一時停止します。"],
  'unconfirmed': ["房间服务未确认，请稍后重试","No confirmation from the room service. Try again later.","ルームサービスから応答がありません。しばらくしてから再試行してください"],
  'left': ["已离开房间","Left the room","ルームを退出しました"],
  'account': ["账户已切换，请重新进入","Account changed. Reopen the room.","アカウントが変わりました。もう一度入室してください"],
  'logout': ["已退出登录","Signed out","ログアウトしました"],
  'protection': ["无法启用系统截图保护，请重新进入房间","Could not enable system screenshot protection. Reopen the room.","システムのスクリーンショット防止を有効にできません。もう一度入室してください"],
  'expired': ["房间已过期","Room expired","ルームの有効期限が切れました"],
  'invalid': ["消息无法验证或解密","Cannot verify or decrypt the message.","メッセージを検証または復号できません"],
  'roster': ["成员已变化，请确认成员列表后重试","Members changed. Check the list and try again.","メンバーが変わりました。一覧を確認して再試行してください"],
  'untrusted': ["成员签名无效，已暂停发送。请房主移除未通过验证的设备","Sending paused due to an invalid member signature. Ask the owner to remove unverified devices.","メンバーの署名が無効なため送信を一時停止しました。オーナーに未確認の端末の削除を依頼してください"],
  'noKey': ["此设备没有房间密钥，请使用完整邀请链接加入。旧消息无法恢复","No room key on this device. Join with the full invitation link. Earlier messages cannot be recovered.","この端末にルーム鍵がありません。招待リンク全体を使って参加してください。過去のメッセージは復元できません"],
  'login': ["请先登录再创建房间","Sign in to create a room.","ルームの作成にはログインが必要です"],
  'verify': ["请先确认成员安全码","Verify member security codes first.","先にメンバーのセキュリティコードを確認してください"],
  'length': ["请输入 1 至 4096 字节的消息","Enter a message of 1–4096 bytes.","メッセージは1～4096バイトで入力してください"],
  'encrypt': ["正在加密","Encrypting","暗号化中"],
  'send': ["正在发送","Sending","送信中"],
  'failed': ["发送失败","Send failed","送信失敗"],
  'rights': ["请先核对房间权限及成员","Check room permissions and members first.","先にルームの権限とメンバーを確認してください"],
  'max': ["最多同时排队 10 个文件","Queue up to 10 files at a time.","一度に待機できるファイルは10件までです"],
  'queued': ["排队中","Queued","待機中"],
  'unavailable': ["附件不可用","Attachment unavailable","添付ファイルを利用できません"],
  'download': ["下载中","Downloading","ダウンロード中"],
  'decrypt': ["正在解密并验签","Decrypting and verifying signature","復号・署名の検証中"],
  'leave': ["已退出房间","Left the room","ルームを退出しました"],
  'close': ["房间已关闭","Room closed","ルームは閉じられました"],
  'reopen': ["密钥状态已变化，请重新打开房间","Key status changed. Reopen the room.","鍵の状態が変わりました。ルームを開き直してください"],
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
      files: Boolean(s.files && s.room.files), transport:s.live.route, privacy:s.device.privacy || s.room.privacy, protected: s.protected, connection: s.connection, notice: s.notice,
      messages: Array.from(s.view.values()).map(m => ({ ...m })) });
  }

  function stopCurrent() {
    const s = current;
    if (!s) return;
    s.live?.stop();
    if (s.saved) void eraseRoom(s.device.key,s.device.member_id);
    forgetInvitation();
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
    window.addEventListener('pagehide', () => { void finish(s,ui('roomClient.left')); }, options);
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
          if(problem==='suspended') s.notice=ui('roomClient.recovering');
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
      s.saved=true;
      check(s);
      forgetInvitation();
    } catch(error) {
      if (current===s) stopCurrent();
      if (fields.action==='resume' && ['room_closed','member_invalid'].includes(error.code)) await eraseRoom(device.key,device.member_id);
      throw error;
    }
  }

  async function resume(id,privacy=false) {
    const device=await loadDevice(account()+':'+id);
    if (!device || !device.live) throw Object.assign(new Error(ui('roomClient.noKey')), {code:'room_key_missing'});
    if (privacy && !device.privacy) throw new Error(ui('roomClient.reopen'));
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
    await enter(device,pgp,{action:'create',recovery:true,name:name?.trim()||'房主',title:title?.trim()||'临时聊天',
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
    if (action==='leave' || action==='close') return finish(s,action==='leave'?ui('roomClient.leave'):ui('roomClient.close'));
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
