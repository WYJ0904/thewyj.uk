import { t } from '../core/i18n.js?release=20261212-aeris-task45-local';
import { eventCopy } from './event-copy.js?release=20261212-aeris-task45-local';
import { displayLanguage, formatDateTime } from '../core/locale.js?release=20261212-aeris-task45-local';

function inboxCopy(message) {
  if (message.source !== 'security' || message.type !== 'security') return message;
  return eventCopy(message.template_event, displayLanguage()) || message;
}
import { updateCopyrightYear } from './policy-page.js?release=20261212-aeris-task45-local';
import { POLICY_VERSIONS } from './policy-version.js?release=20261212-aeris-task45-local';
import { wireNewPasswordField,wirePasswordVisibility } from './password-fields.js?release=20261212-aeris-task45-local';
import { prefersReducedMotion } from '../core/motion.js?release=20261212-aeris-task45-local';

const esc=value=>String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=value=>value?new Date(value).toLocaleString():'尚无记录';
const labels={none:'未开启',email:'邮箱验证码',totp:'TOTP 验证器'};
const eventLabels={password_changed:'登录密码已修改',password_reset:'管理员已重置密码',password_recovered:'账户密码已恢复',email_changed:'绑定邮箱已变更',mfa_enabled:'双重验证已开启',mfa_disabled:'双重验证已关闭',mfa_changed:'双重验证方式已变更',mfa_recovered:'已通过独立程序恢复双重验证',recovery_used:'一次性恢复码已使用',recovery_regenerated:'恢复码已重新生成',session_revoked:'登录会话已撤销',refresh_reuse:'检测到刷新凭据重复使用'};
const mailLabels={draft:'草稿',sending:'处理中，结果待核实',sent:'已提交邮件服务',partial:'部分投递待处理',accepted:'服务已接受',queued:'服务排队中',provider_delivered:'收件服务器已接受',failed:'发送失败，可受控重试',rejected:'服务已拒绝',unknown:'发送结果未知，需人工核实',pending:'待发送'};

const BACKUP_FORMAT='aeris-encrypted-backup';
const BACKUP_CONTAINER_VER=1;
const BACKUP_SCHEMA_VER='aeris.backup.v1';
const BACKUP_MAX_BYTES=16*1024*1024;
const backupEnc=new TextEncoder();
const backupDec=new TextDecoder('utf-8',{fatal:true});

function backupCanonicalJson(value) {
  if(value===null||typeof value!=='object')return JSON.stringify(value);
  if(Array.isArray(value))return `[${value.map(backupCanonicalJson).join(',')}]`;
  const pairs=[];
  for(const k of Object.keys(value).sort()) {
    if(value[k]===undefined)continue;
    pairs.push(`${JSON.stringify(k)}:${backupCanonicalJson(value[k])}`);
  }
  return `{${pairs.join(',')}}`;
}
async function backupSha256Hex(input) {
  const bytes=typeof input==='string'?backupEnc.encode(input):new Uint8Array(input);
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
function backupBytesToB64(bytes) {
  const view=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
  let bin='';
  for(let i=0;i<view.length;i+=0x8000)bin+=String.fromCharCode(...view.subarray(i,i+0x8000));
  return btoa(bin);
}
function backupB64ToBytes(b64) {
  const bin=atob(String(b64||'').trim());
  const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i+=1)bytes[i]=bin.charCodeAt(i);
  return bytes;
}
function backupAad(h) {
  return backupEnc.encode(backupCanonicalJson({
    format:String(h.format||''),
    container_version:Number(h.container_version||0),
    schema_version:String(h.schema_version||''),
    account_id_sha256:String(h.account_id_sha256||''),
    export_id:String(h.export_id||''),
    created_at:String(h.created_at||''),
    manifest_sha256:String(h.manifest_sha256||''),
  }));
}
async function deriveClientBackupKey(passphrase,salt,iterations,usages) {
  if(iterations<=100000) {
    const base=await crypto.subtle.importKey('raw',backupEnc.encode(passphrase),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations},base,{name:'AES-GCM',length:256},false,usages);
  }
  let rem=iterations,cur=backupEnc.encode(passphrase);
  while(rem>0) {
    const chunk=Math.min(100000,rem);
    const key=await crypto.subtle.importKey('raw',cur,'PBKDF2',false,['deriveBits']);
    cur=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:chunk},key,256));
    rem-=chunk;
  }
  return crypto.subtle.importKey('raw',cur,{name:'AES-GCM',length:256},false,usages);
}
async function clientEncryptEnvelope(envelope,passphrase) {
  if(typeof passphrase!=='string'||passphrase.length<10||passphrase.length>256)throw new Error('备份口令需在 10 到 256 个字符之间');
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const iterations=100000;
  const key=await deriveClientBackupKey(passphrase,salt,iterations,['encrypt']);
  const header={
    format:BACKUP_FORMAT,
    container_version:BACKUP_CONTAINER_VER,
    schema_version:String(envelope.schema_version||BACKUP_SCHEMA_VER),
    account_id_sha256:String(envelope.account_binding?.account_id_sha256||''),
    export_id:String(envelope.export_id||''),
    created_at:String(envelope.created_at||''),
    manifest_sha256:String(envelope.manifest_sha256||''),
  };
  const plain=backupEnc.encode(JSON.stringify(envelope));
  if(plain.byteLength>BACKUP_MAX_BYTES)throw new Error('备份体积超过 16 MiB 单包上限');
  const cipherBuf=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:backupAad(header),tagLength:128},key,plain);
  return {
    format:BACKUP_FORMAT,
    container_version:BACKUP_CONTAINER_VER,
    schema_version:header.schema_version,
    export_id:header.export_id,
    created_at:header.created_at,
    account_binding:{account_id_sha256:header.account_id_sha256,binding_version:1},
    manifest_sha256:header.manifest_sha256,
    privacy_declaration:envelope.privacy_declaration||{},
    crypto:{
      cipher:'AES-256-GCM',
      kdf:'PBKDF2-HMAC-SHA256',
      iterations,
      salt_b64:backupBytesToB64(salt),
      iv_b64:backupBytesToB64(iv),
      tag_bits:128,
      aad_fields:['format','container_version','schema_version','account_id_sha256','export_id','created_at','manifest_sha256'],
    },
    ciphertext_b64:backupBytesToB64(new Uint8Array(cipherBuf)),
  };
}
async function clientDecryptContainer(container,passphrase) {
  if(!container||container.format!==BACKUP_FORMAT)throw new Error('不是有效的 Aeris 加密备份容器');
  if(container.container_version!==BACKUP_CONTAINER_VER)throw new Error(`不支持的加密容器版本：${container.container_version}`);
  if(typeof passphrase!=='string'||passphrase.length<10)throw new Error('请输入至少 10 位解密口令');
  const cm=container.crypto||{};
  if(cm.cipher!=='AES-256-GCM'||cm.kdf!=='PBKDF2-HMAC-SHA256')throw new Error('加密算法 metadata 无效');
  const iterations=Number(cm.iterations);
  if(!Number.isSafeInteger(iterations)||iterations<100000||iterations>600000)throw new Error('KDF 迭代参数不在安全允许范围内');
  const salt=backupB64ToBytes(cm.salt_b64),iv=backupB64ToBytes(cm.iv_b64),cipher=backupB64ToBytes(container.ciphertext_b64);
  if(salt.byteLength!==16||iv.byteLength!==12||cipher.byteLength<16)throw new Error('加密容器头部参数损坏');
  const aad=backupAad({
    format:container.format,
    container_version:container.container_version,
    schema_version:container.schema_version,
    account_id_sha256:container.account_binding?.account_id_sha256,
    export_id:container.export_id,
    created_at:container.created_at,
    manifest_sha256:container.manifest_sha256,
  });
  const key=await deriveClientBackupKey(passphrase,salt,iterations,['decrypt']);
  let buf;
  try{buf=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,cipher);}
  catch(_){throw new Error('本地解密验证失败：备份口令错误、密文或认证标签已损坏');}
  let env;
  try{env=JSON.parse(backupDec.decode(new Uint8Array(buf)));}
  catch(_){throw new Error('解密后的备份数据格式损坏');}
  const recomputedManifest=await backupSha256Hex(backupCanonicalJson(env.manifest));
  if(recomputedManifest!==container.manifest_sha256)throw new Error('清单摘要与加密容器头签名不匹配');
  return env;
}
function triggerBrowserDownload(filename,content,mime) {
  const blob=new Blob([content],{type:mime});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=filename;a.rel='noopener';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}

export function ownerBoundRequest(request,getOwner) {
  const changed=()=>{const error=new Error('账户已切换，请重新打开账户安全中心');error.code='account_changed';return error;};
  return async(...args)=>{const owner=getOwner();try{const result=await request(...args);if(owner!==getOwner())throw changed();return result;}catch(error){if(owner!==getOwner())throw changed();throw error;}};
}

export function createSecurityCenter({
  api,
  apiGet,
  publicApi,
  getSession,
  getAccount,
  openModal,
  closeModal,
  onInvalidated,
  onNativeLogout=()=>{},
  onRoomsErased=()=>{},
  offlineOutbox=null,
  offlineDrafts=null,
  getOfflineOwner=()=>'',
  registerBackgroundSync=()=>{},
  showToast=()=>{},
  onNavigateAction=null,
  openAccountTab=null,
}) {
  const $=id=>document.getElementById(id);
  let pendingPrompt=null,owner='',badgeAt=0,badgePromise=null,filter='all',category='',page=1,selectedKey='',inboxSeq=0,inboxState=null,inboxOffline=false,mailState=null,policyConfig=null,consentPromise=null,backupPrecheckState=null,privacyState=null,privacyPreviewState=null,privacyRequestsState=null,privacyTab='data',prefsState=null,prefsPromise=null;
  const inboxCache=new Map();
  let activeDetailAnim=null,activeListAnim=null,activeSwipeAnim=null,inboxShellBound=false;
  const inboxCacheKey=(f=filter,c=category,p=page)=>`${f}|${c}|${p}`;
  const key=()=>`${getSession() || ''}:${getAccount()?.id || ''}`;
  api=ownerBoundRequest(api,key);apiGet=ownerBoundRequest(apiGet,key);
  let notifChannel=null;
  try {
    if(typeof BroadcastChannel==='function'){
      notifChannel=new BroadcastChannel('aeris-notification-sync');
      notifChannel.unref?.();
      notifChannel.addEventListener('message',event=>{
        const msg=event?.data;
        if(!msg||msg.owner!==key()||!getSession()||!getAccount())return;
        if(typeof msg.unread_count==='number')setBadge(msg.unread_count);
        inboxCache.clear();
        const inboxEl=$('task27Inbox');
        if(inboxEl&&!inboxEl.classList.contains('hidden'))void drawInbox({silent:true}).catch(()=>{});
        void refreshBadge(true);
      });
    }
  }catch(_){notifChannel=null;}
  function broadcastNotifSync(unreadCount=null){
    try{notifChannel?.postMessage({owner:key(),unread_count:unreadCount,at:Date.now()});}catch(_){}
  }
  function modal(id,title) {
    let node=$(id);
    if (!node) {
      node=document.createElement('div');node.id=id;node.className='modal-layer hidden task27-modal';node.setAttribute('aria-hidden','true');
      const panelCls=id==='task27Inbox'?'modal-panel task27-panel notification-inbox-panel':'modal-panel task27-panel';
      if(id==='task27Inbox'){
        node.innerHTML=`<section class="${panelCls}" role="dialog" aria-modal="true" aria-labelledby="${id}Title"><div data-task27-body></div></section>`;
      }else{
        node.innerHTML=`<section class="${panelCls}" role="dialog" aria-modal="true" aria-labelledby="${id}Title"><button class="modal-close" type="button" data-task27-close aria-label="关闭">×</button><h2 id="${id}Title">${esc(title)}</h2><p class="error task27-status" data-task27-status data-tone="error" role="status" aria-live="polite" hidden></p><div data-task27-body></div></section>`;
        node.querySelector('[data-task27-close]').addEventListener('click',()=>closeModal(id,true));
      }
      document.body.append(node);
      new MutationObserver(()=>{if(node.classList.contains('hidden')){if(id==='task27Prompt'&&pendingPrompt){pendingPrompt.reject(Object.assign(new Error(t('connection.cancel')),{code:'security_prompt_cancelled'}));pendingPrompt=null;}node.querySelectorAll('input[type=password],input[autocomplete=one-time-code]').forEach(input=>{input.value='';});if(id==='task29BackupModal'){backupPrecheckState=null;const fi=node.querySelector('#backupRestoreFileInput');if(fi)fi.value='';}if(id==='task27Secrets'||id==='task27Prompt')node.querySelector('[data-task27-body]').replaceChildren();}}).observe(node,{attributes:true,attributeFilter:['class']});
    }
    return node;
  }
  const body=node=>node.querySelector('[data-task27-body]');
  const status=(node,text,tone='error')=>{const box=node?.querySelector?.('[data-task27-status]');if(!box)return;box.textContent=text||'';box.dataset.tone=tone;box.className=tone==='info'?'task27-status is-info':'error task27-status is-error';box.hidden=!text;if(text){const panel=node.querySelector('.modal-panel');if(panel)panel.scrollTop=0;if(typeof box.scrollIntoView==='function')box.scrollIntoView({block:'nearest'});}};
  function bind(node,selector,callback) {node.querySelectorAll(selector).forEach(button=>button.addEventListener('click',async()=>{if(button.disabled)return;button.disabled=true;status(node,'');try{await callback(button);}catch(error){const cancelled=error?.code === 'security_prompt_cancelled';status(node,cancelled?'已取消当前验证步骤，未保存任何更改（当前登录状态保持不变）。':(error?.message||'操作失败'),cancelled?'info':'error');}finally{if(button.isConnected)button.disabled=false;}}));}
  async function prompt(title,fields,{message='',content='',button='继续',onMount=null}={}) {
    if(pendingPrompt){pendingPrompt.reject(Object.assign(new Error(t('connection.cancel')),{code:'security_prompt_cancelled'}));pendingPrompt=null;}
    const node=modal('task27Prompt',title);$('task27PromptTitle').textContent=title;status(node,'');
    body(node).innerHTML=`${message?`<p>${esc(message)}</p>`:''}${content}<form class="stack-form">${fields.map(field=>`<label class="field-label"><span>${esc(field.label)}</span><input name="${esc(field.name)}" type="${field.type || 'text'}" ${field.type==='checkbox'?'':'maxlength="256"'} ${field.autocomplete?`autocomplete="${esc(field.autocomplete)}"`:'autocomplete="off"'} ${field.required===false?'':'required'}></label>`).join('')}<button class="primary" type="submit">${esc(button)}</button></form>`;
    const promise=new Promise((resolve,reject)=>{pendingPrompt={resolve,reject};});
    body(node).querySelector('form').addEventListener('submit',event=>{event.preventDefault();const values={};for(const field of fields){const input=body(node).querySelector(`[name="${field.name}"]`);values[field.name]=field.type==='checkbox'?input.checked:input.value;}body(node).querySelectorAll('select[name]').forEach(select=>{values[select.name]=select.value;});const waiting=pendingPrompt;pendingPrompt=null;body(node).querySelectorAll('input').forEach(input=>{input.value='';input.checked=false;});closeModal('task27Prompt',true);waiting?.resolve(values);});
    body(node).querySelectorAll('input[type=password]').forEach(input=>{if(input.name==='new_secret')wireNewPasswordField(input);else wirePasswordVisibility(input);});
    if(typeof onMount==='function')onMount(body(node));
    openModal('task27Prompt');return promise;
  }
  async function codePrompt(method,title='完成安全验证') {return (await prompt(title,[{name:'code',label:method==='totp'?'六位验证器验证码或一次性恢复码':'六位邮件验证码',autocomplete:'one-time-code'}],{message:method==='email'?'验证码已交给邮件服务发送，请检查绑定邮箱。有效期约五分钟。':'请输入验证器当前验证码；无法使用验证器时，可输入一个未使用的恢复码。'})).code.trim();}
  async function stepup(scope,password) {
    const snapshot=key();
    if(password===undefined)password=(await prompt('重新验证身份',[{name:'password',label:'当前登录密码',type:'password',autocomplete:'current-password'}],{message:'本次授权仅用于当前操作，约五分钟有效，只能使用一次。'})).password;
    let result=await api('/api/security/stepup',{password,scope});password='';
    if(result.challenge)result=await api('/api/security/stepup/verify',{challenge:result.challenge,code:await codePrompt(result.method)});
    if(snapshot!==key())throw new Error('账户已切换，请重新开始');
    return result.grant;
  }
  async function completeLogin(result) {
    if(result.mfa_required)result=await publicApi('/api/security/login/verify',{challenge:result.challenge,code:await codePrompt(result.method,'登录双重验证')});
    if(result.password_change_required){
      const values=await prompt('设置新的登录密码',[{name:'new_secret',label:'新密码（至少 8 位混合密码）',type:'password',autocomplete:'new-password'},{name:'confirm_secret',label:'再次输入新密码',type:'password',autocomplete:'new-password'}],{message:'临时密码只能用于设置新密码。完成后请重新登录。'});
      await publicApi('/api/security/password/complete',{challenge:result.password_change_token,...values});
      throw new Error('密码已修改，请使用新密码重新登录');
    }
    return result;
  }
  async function showCodes(codes) {
    const node=modal('task27Secrets','妥善保存一次性恢复码');
    body(node).innerHTML=`<p>恢复码只显示这一次。每个码只能使用一次；重新生成会撤销全部旧码。请保存到安全位置。</p><pre class="task27-codes" tabindex="0">${codes.map(esc).join('\n')}</pre><button type="button" data-copy-codes>复制恢复码</button><label class="admin-checkbox"><input type="checkbox" data-saved-codes>我已安全保存恢复码</label><button type="button" class="primary" data-finish-codes disabled>完成</button>`;
    status(node,'');
    body(node).querySelector('[data-copy-codes]').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(codes.join('\n'));status(node,'已复制，请保存到安全位置。');}catch(_){status(node,'无法复制，请手动安全保存。');}});
    const done=body(node).querySelector('[data-finish-codes]');body(node).querySelector('[data-saved-codes]').addEventListener('change',event=>{done.disabled=!event.target.checked;});
    const finished=new Promise(resolve=>{const observer=new MutationObserver(()=>{if(node.classList.contains('hidden')){observer.disconnect();resolve();}});observer.observe(node,{attributes:true,attributeFilter:['class']});done.addEventListener('click',()=>closeModal('task27Secrets',true));});
    openModal('task27Secrets');await finished;
  }
  async function invalidate(result,message) {
    for(const id of ['task27Security','task27Inbox','task27Mail','task30PrivacyModal'])if($(id))closeModal(id,true);
    privacyState=null;privacyPreviewState=null;privacyRequestsState=null;
    onInvalidated(message,{deferNative:Boolean(result.recovery_codes?.length)});
    if(result.recovery_codes?.length){await showCodes(result.recovery_codes);onNativeLogout();}
  }
  async function handleEmailChangeFlow(data, statusTarget) {
    const allowlistHint=data.email_test_allowlist_active?'步骤 1/3：请输入要绑定的邮箱。完成身份验证并输入 6 位邮箱验证码前，邮箱不会保存。（注意：当前测试环境启用了收件人白名单限制，仅授权测试邮箱可收信。）':'步骤 1/3：请输入要绑定的邮箱。完成身份验证并输入 6 位邮箱验证码前，邮箱不会保存。';
    const email=(await prompt('绑定并验证邮箱',[{name:'email',label:'新邮箱地址',type:'email',autocomplete:'email'}],{message:allowlistHint,button:'下一步：验证身份'})).email;
    const grant=await stepup('email_change');
    status(statusTarget,`步骤 2/3：已完成身份验证，正在向 ${email} 请求发送 6 位验证码（当前尚未绑定邮箱），请稍候。`,'info');
    const start=await api('/api/security/email/start',{email,grant});
    const sentHint=`步骤 3/3：验证码已提交邮件服务（状态：${start.delivery_status||'accepted'}，尚未确认送达收件箱）。请输入发往 ${email} 的 6 位数字验证码确认绑定；取消不会保存。`;
    status(statusTarget,sentHint,'info');
    const result=await api('/api/security/email/confirm',{challenge:start.challenge,code:await codePrompt('email','步骤 3/3：确认邮箱验证码')});
    await invalidate(result,'邮箱已验证并更新，旧会话已撤销，请重新登录');
  }

  async function handleMfaSetupFlow(data, method, statusTarget) {
    if(method==='email'&&!data.email){status(statusTarget,'无法切换为邮箱双重验证：请先点击“绑定并验证邮箱”。现有双重验证保持不变，请勿提前删除验证器。','error');return;}
    const grant=await stepup('mfa_change');
    if(method==='email')status(statusTarget,`步骤 2/3：已完成身份验证，正在向已验证邮箱 ${data.email} 请求发送开启验证码（当前双重验证方式尚未变更），请稍候。`,'info');
    const start=await api('/api/security/mfa/start',{method,grant});
    let code;
    if(method==='totp') {
      const uri=new URL(start.otpauth_uri);
      if(uri.protocol!=='otpauth:'||uri.hostname!=='totp'||uri.searchParams.get('secret')!==start.secret||uri.searchParams.get('issuer')!=='Aeris'||uri.searchParams.get('algorithm')!=='SHA1'||uri.searchParams.get('digits')!=='6'||uri.searchParams.get('period')!=='30')throw new Error('验证器配置无效，请重新开始');
      const answer=prompt('绑定 TOTP 验证器',[{name:'code',label:'验证器当前六位验证码',autocomplete:'one-time-code'}],{message:'任选二维码、验证器链接或手动密钥添加账户。输入正确验证码后才会启用；取消不会改变现有登录保护。',content:`<div class="task27-qr" id="task27TotpQr"></div><p><a id="task27OpenAuthenticator" rel="noreferrer noopener" class="button-secondary">在验证器 App 中打开</a></p><p id="task27AuthenticatorFallback" role="status">如未打开验证器或提示没有可处理的应用，请扫描二维码，或复制下面密钥手动添加。</p><p>账户标签：Aeris · ${esc(getAccount()?.username || '')}<br>参数：TOTP · SHA-1 · 6 位验证码 · 30 秒周期</p><p class="task27-key" tabindex="0">${esc(start.secret)}</p><button type="button" id="task27CopyTotpSecret">复制设置密钥</button><p class="meta-line">若复制不可用，可选中密钥手动复制；添加后验证码仍不匹配时，请确认验证器时间自动同步并重新输入当前验证码。</p>`});
      const target=$('task27TotpQr');
      if(typeof window.qrcode==='function'){const qr=window.qrcode(0,'M');qr.addData(start.otpauth_uri);qr.make();target.innerHTML=qr.createSvgTag({cellSize:4,margin:16});target.setAttribute('role','img');target.setAttribute('aria-label','Aeris 验证器绑定二维码');}
      else target.textContent='二维码暂不可用，请使用验证器链接或手动密钥。';
      $('task27OpenAuthenticator').href=start.otpauth_uri;
      $('task27OpenAuthenticator').addEventListener('click',()=>{$('task27AuthenticatorFallback').textContent='已请求系统打开验证器；如没有打开，请使用二维码或手动复制密钥。此步骤尚未启用双重验证。';});
      $('task27CopyTotpSecret').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(start.secret);$('task27AuthenticatorFallback').textContent='设置密钥已复制。请在验证器中手动添加 Aeris 账户，然后输入当前六位验证码。';}catch(_){$('task27AuthenticatorFallback').textContent='当前环境无法自动复制，请选中上方设置密钥手动复制。';}});
      code=(await answer).code;
    } else {
      status(statusTarget,`步骤 3/3：验证码已提交邮件服务（状态：${start.delivery_status||'accepted'}，尚未确认送达收件箱），请输入发往 ${data.email} 的 6 位验证码确认切换；确认前原有双重验证不会改变。`,'info');
      code=await codePrompt('email','步骤 3/3：确认开启邮箱双重验证');
    }
    const result=await api('/api/security/mfa/confirm',{challenge:start.challenge,code:code.trim()});
    await invalidate(result,'双重验证已更新，请重新登录');
  }

  async function openSecurity() {
    const snapshot=key(),node=modal('task27Security','账户安全');body(node).textContent='正在读取安全状态…';status(node,'');openModal('task27Security');
    try {
      const data=await apiGet('/api/security/overview');if(snapshot!==key())return;
      const valid=data.sessions.filter(session=>session.valid);
      body(node).innerHTML=`<div class="task27-security-summary"><article><h3>登录密码</h3><p>${data.password_changed_at?`最近修改：${esc(date(data.password_changed_at))}`:'历史修改时间未知，从功能启用后开始计算提醒。'}</p><p>30 天提醒仅为个人安全建议，不强制修改。</p><button type="button" data-security-password>修改密码</button></article><article><h3>绑定邮箱</h3><p>${esc(data.email || '尚未绑定已验证邮箱')}</p>${data.email_test_allowlist_active?'<p class="task27-note">测试环境仅允许向授权测试邮箱发送验证码。</p>':''}<button type="button" data-security-email>${data.email?'更换邮箱':'绑定并验证邮箱'}</button></article><article><h3>双重验证</h3><p>当前方式：${esc(labels[data.mfa_method])}</p><p>普通用户自主开启，不影响会员权益。</p>${data.enrollment_enabled&&!data.email?'<p class="task27-note">需先完成“绑定并验证邮箱”，才能切换为邮箱双重验证。</p>':''}<div class="action-row">${data.enrollment_enabled?'<button type="button" data-security-mfa="email">使用邮箱</button><button type="button" data-security-mfa="totp">使用验证器</button>':'<p>新的验证方式设置尚未开放。</p>'}${data.mfa_method!=='none'?'<button type="button" data-security-disable>关闭双重验证</button>':''}</div></article><article><h3>一次性恢复码</h3><p>${data.mfa_method==='totp'?`剩余 ${Number(data.recovery_codes_remaining)} 个；已有恢复码无法再次查看。`:'开启 TOTP 后可获得恢复码。'}</p>${data.mfa_method==='totp'?'<button type="button" data-security-recovery>重新生成恢复码</button>':''}</article><article><h3>数据导出与加密备份</h3><p>导出云端财务账目、审核候选与云端结构化通知（不含 Android 本地原始正文），支持加密恢复与只读预检。</p><button type="button" data-security-backup>打开数据备份中心</button></article><article><h3>隐私与数据管理</h3><p>查看云端与设备端数据分类、撤回可选处理授权、发起不可逆安全删除并查看结果报告。</p><button type="button" data-security-privacy>打开隐私控制中心</button></article></div><h3>登录设备与会话</h3><p>Web 会话显示可确认的客户端类型，不推测具体设备型号。</p><div class="task27-session-list">${valid.map(session=>`<article><div><strong>${esc(session.client || '浏览器会话')}${session.current?' · 当前会话':''}</strong><p>创建：${esc(date(session.created_at))}<br>最近活动：${esc(date(session.last_seen_at))}</p></div><button type="button" data-revoke-id="${esc(session.id)}" data-kind="${session.kind}">退出此会话</button></article>`).join('') || '<p>暂无有效会话。</p>'}</div><div class="action-row"><button type="button" data-revoke-mode="others">退出其他设备</button><button type="button" data-revoke-mode="all">退出全部设备</button></div><h3>最近安全活动</h3><ul>${data.events.map(event=>`<li>${esc(eventLabels[event.event_type] || '账户安全操作')} · ${esc(date(event.created_at))}</li>`).join('') || '<li>暂无记录</li>'}</ul>`;
      const summary = body(node).querySelector('.task27-security-summary');
      void apiGet('/api/account/profile').then(profile => {
        if (!summary?.isConnected || snapshot !== key()) return;
        const card = document.createElement('article');
        const heading = document.createElement('h3');
        const current = document.createElement('p');
        const edit = document.createElement('button');
        heading.textContent = '账户资料';
        current.textContent = profile.username;
        edit.type = 'button';
        edit.textContent = '修改账号名';
        edit.dataset.securityProfile = '';
        card.append(heading, current);
        if (profile.username_editable) card.append(edit);
        summary.prepend(card);
        bind(node, '[data-security-profile]', async () => {
          const latest = await apiGet('/api/account/profile');
          const values = await prompt('修改账号名', [{name:'username',label:'新账号名',autocomplete:'username'}]);
          const grant = await stepup('profile_change');
          const saved = await api('/api/account/profile', { username: values.username, expected_revision: latest.revision, grant });
          if (snapshot === key()) current.textContent = saved.username;
          status(node, '账号名已更新，下次登录请使用新账号名。');
        });
      }).catch(() => {});
      bind(node,'[data-security-password]',async()=>{
        const grant=await stepup('password_change');
        const values=await prompt('修改登录密码',[{name:'new_secret',label:'新密码（至少 8 位混合密码）',type:'password',autocomplete:'new-password'},{name:'confirm_secret',label:'再次输入新密码',type:'password',autocomplete:'new-password'}]);
        await invalidate(await api('/api/account/secret',{grant,...values}),'密码已修改，请重新登录');
      });
      bind(node,'[data-security-email]',()=>handleEmailChangeFlow(data,node));
      bind(node,'[data-security-mfa]',button=>handleMfaSetupFlow(data,button.dataset.securityMfa,node));
      bind(node,'[data-security-disable]',async()=>{await prompt('确认关闭双重验证',[{name:'confirm',label:'我确认关闭双重验证',type:'checkbox'}],{button:'继续验证'});await invalidate(await api('/api/security/mfa/disable',{grant:await stepup('mfa_change')}),'双重验证已关闭，请重新登录');});
      bind(node,'[data-security-recovery]',async()=>{const result=await api('/api/security/recovery/regenerate',{grant:await stepup('recovery_regenerate')});await showCodes(result.recovery_codes);});
      bind(node,'[data-security-backup]',()=>{closeModal('task27Security',true);void openBackupCenter();});
      bind(node,'[data-security-privacy]',()=>{closeModal('task27Security',true);void openPrivacyCenter();});
      const revoke=async payload=>{await prompt('确认退出登录会话',[{name:'confirm',label:'我确认退出所选设备',type:'checkbox'}]);const result=await api('/api/security/sessions/revoke',{...payload,grant:await stepup('sessions_revoke')});if(result.session_invalidated)await invalidate(result,'会话已退出，请重新登录');else await openSecurity();};
      bind(node,'[data-revoke-id]',button=>revoke({mode:'single',id:button.dataset.revokeId,kind:button.dataset.kind}));
      bind(node,'[data-revoke-mode]',button=>revoke({mode:button.dataset.revokeMode}));
    } catch(error){status(node,error.message);}
  }
  const NC_CATEGORIES = [
    { key: '', label: '全部类别' },
    { key: 'security', label: '账户安全' },
    { key: 'membership', label: '会员权益' },
    { key: 'sync', label: '同步恢复' },
    { key: 'backup', label: '备份隐私' },
    { key: 'system', label: '系统公告' },
  ];
  const NC_CAT_LABELS = { security: '账户安全', membership: '会员权益', sync: '同步恢复', backup: '备份隐私', system: '系统公告', admin: '运营告警' };
  const NC_CAT_ICONS = {
    security: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>',
    membership: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z"/></svg>',
    sync: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
    backup: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>',
    system: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>',
    admin: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>',
  };
  const msgKey = m => `${m.source}:${m.id}`;
  function shanghaiDayKey(iso){
    try{
      const d=iso?new Date(iso):new Date();
      return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
    }catch(_){return String(iso||'').slice(0,10);}
  }
  function dateGroupLabel(iso){
    const day=shanghaiDayKey(iso), today=shanghaiDayKey(new Date().toISOString()), yest=shanghaiDayKey(new Date(Date.now()-86400000).toISOString());
    if(day===today)return '今天';
    if(day===yest)return '昨天';
    return '更早';
  }
  function formatTimeShort(iso){
    if(!iso)return '';
    try{
      return new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(iso));
    }catch(_){return String(iso);}
  }
  function isActionUnavailable(msg){
    if(!msg?.action_route)return {disabled:true,reason:''};
    if(msg.expires_at&&Number.isFinite(Date.parse(msg.expires_at))&&Date.parse(msg.expires_at)<=Date.now()){
      return {disabled:true,reason:'该通知操作已过期'};
    }
    if(msg.action_route.startsWith('https://ds.thewyj.uk/')&&!getAccount()?.is_admin){
      return {disabled:true,reason:'仅授权管理员可访问 DS 后台'};
    }
    return {disabled:false,reason:''};
  }
  function cacheInboxSnapshot(data){
    const offOwner=getOfflineOwner();
    if(!offlineDrafts||!offOwner)return;
    try{
      offlineDrafts.set(offOwner,'notifications:inbox','notifications',{
        filter,category,page,unread_count:data.unread_count,unread_by_category:data.unread_by_category||{},
        total:data.total,messages:(data.messages||[]).slice(0,30),cached_at:new Date().toISOString(),
      },{label:'通知中心离线快照'});
    }catch(_){}
  }
  function readCachedInboxSnapshot(){
    const offOwner=getOfflineOwner();
    if(!offlineDrafts||!offOwner)return null;
    try{return offlineDrafts.get(offOwner,'notifications:inbox')?.data||null;}catch(_){return null;}
  }
  async function pendingReadQueueSet(){
    const offOwner=getOfflineOwner();
    if(!offlineOutbox||!offOwner)return new Set();
    try{
      const rows=await offlineOutbox.list(offOwner);
      return new Set(rows.filter(r=>r.kind==='notification_read'&&r.state!=='synced').map(r=>`${r.payload?.source}:${r.payload?.id}`));
    }catch(_){return new Set();}
  }
  async function queueOfflineReadReceipt(source,id){
    const offOwner=getOfflineOwner();
    if(!offlineOutbox||!offOwner)return false;
    await offlineOutbox.enqueue({
      ownerId:offOwner,
      kind:'notification_read',
      payload:{source,id},
      label:'同步个人通知已读状态',
      refKey:`notif_read:${source}:${id}`,
      opId:crypto.randomUUID(),
    });
    registerBackgroundSync();
    return true;
  }
  const NC_CHECK_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  const NC_CHECK_ALL_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/></svg>';
  const NC_PREFS_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>';
  const NC_REFRESH_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>';
  let lastInboxSyncAt=0,inboxPendingReadKeys=new Set(),readSeq=0,readPersistChain=Promise.resolve();

  function animateElement(el,keyframes,durationMs,easing='cubic-bezier(0.16, 1, 0.3, 1)',prevAnimRef=null){
    if(prevAnimRef){try{prevAnimRef.cancel();}catch(_){}}
    if(!el||prefersReducedMotion(window)||typeof el.animate!=='function')return null;
    try{
      const anim=el.animate(keyframes,{duration:durationMs,easing,fill:'none'});
      anim.finished?.catch?.(()=>{});
      return anim;
    }catch(_){return null;}
  }

  function ensureInboxShell(node){
    const host=body(node);
    let root=host.querySelector('.nc-root');
    if(root)return root;
    const cats=[...NC_CATEGORIES,...(getAccount()?.is_admin?[{key:'admin',label:'运营告警'}]:[])];
    host.innerHTML=`
      <div class="nc-root">
        <header class="nc-header">
          <div class="nc-header-title-wrap">
            <h2 id="task27InboxTitle">消息与通知中心</h2>
            <span class="nc-header-summary" data-nc-summary></span>
          </div>
          <div class="nc-header-actions">
            <button type="button" class="button-ghost nc-header-action-btn" data-read-all disabled aria-label="全部标记已读" title="全部标记已读">${NC_CHECK_ALL_ICON}<span class="nc-btn-label">全部已读 (0)</span></button>
            <button type="button" class="button-ghost nc-header-action-btn" data-inbox-prefs aria-label="通知偏好" title="通知偏好">${NC_PREFS_ICON}<span class="nc-btn-label">通知偏好</span></button>
            <button type="button" class="button-ghost nc-icon-btn" data-inbox-refresh aria-label="刷新通知" title="刷新">${NC_REFRESH_ICON}</button>
            <button type="button" class="modal-close nc-close-btn" data-task27-close aria-label="关闭">×</button>
          </div>
        </header>
        <div class="nc-progress-line" data-nc-progress hidden aria-hidden="true"></div>
        <p class="error task27-status" data-task27-status data-tone="error" role="status" aria-live="polite" hidden></p>
        <div class="nc-filter-bar" data-nc-filter-bar>
          <div class="nc-status-tabs ds-segmented" role="tablist" aria-label="通知状态筛选" data-indicator-style="pill">
            ${[['all','全部'],['unread','未读'],['read','已读'],['archived','已归档']].map(([v,lbl])=>`<button type="button" role="tab" aria-selected="${filter===v?'true':'false'}" class="nc-seg-btn${filter===v?' is-active':''}" data-nc-filter="${v}">${esc(lbl)}</button>`).join('')}
          </div>
          <div class="nc-cat-bar" role="tablist" aria-label="业务分类筛选">
            ${cats.map(c=>`<button type="button" role="tab" aria-selected="${category===c.key?'true':'false'}" class="nc-cat-chip${category===c.key?' is-active':''}" data-nc-cat="${esc(c.key)}">${esc(c.label)}</button>`).join('')}
          </div>
        </div>
        <div class="nc-banners" data-nc-banners hidden></div>
        <div class="nc-shell" data-nc-shell>
          <section class="nc-list-col" aria-label="通知列表">
            <div class="nc-list-pane" data-nc-list-pane tabindex="-1"></div>
            <div class="nc-pagination" data-nc-pagination hidden>
              <button type="button" class="button-ghost" data-inbox-prev disabled>上一页</button>
              <span class="meta-line" data-nc-page-label>第 1 页</span>
              <button type="button" class="button-ghost" data-inbox-next disabled>下一页</button>
            </div>
          </section>
          <section class="nc-detail-pane" data-nc-detail-pane aria-label="通知详情"></section>
        </div>
      </div>`;
    root=host.querySelector('.nc-root');
    if(!inboxShellBound){
      inboxShellBound=true;
      host.addEventListener('click',event=>{
        const target=event.target;
        if(!(target instanceof Element))return;
        if(target.closest('[data-task27-close]')){closeModal('task27Inbox');return;}
        const filterBtn=target.closest('[data-nc-filter]');
        if(filterBtn){
          const nextFilter=filterBtn.dataset.ncFilter||'all';
          if(nextFilter===filter&&page===1)return;
          filter=nextFilter;page=1;selectedKey='';
          void switchInboxView(node);
          return;
        }
        const catBtn=target.closest('[data-nc-cat]');
        if(catBtn){
          const nextCat=catBtn.dataset.ncCat||'';
          if(nextCat===category&&page===1)return;
          category=nextCat;page=1;selectedKey='';
          void switchInboxView(node);
          return;
        }
        if(target.closest('[data-nc-back]')){
          selectedKey='';
          syncMobileDetailState(node,false);
          const listPane=root.querySelector('[data-nc-list-pane]');
          activeSwipeAnim=animateElement(listPane,[{opacity:0.45,transform:'translate3d(-14px,0,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],170,'cubic-bezier(0.16, 1, 0.3, 1)',activeSwipeAnim);
          return;
        }
        if(target.closest('[data-inbox-prefs]')){
          closeModal('task27Inbox',true);
          if(typeof openAccountTab==='function')openAccountTab('preferences');
          return;
        }
        if(target.closest('[data-inbox-refresh]')){
          void drawInbox({animateList:true,forceNetwork:true}).catch(e=>status(node,e.message));
          return;
        }
        if(target.closest('[data-inbox-retry]')){
          renderInboxSkeleton(node);
          void drawInbox({animateList:true,forceNetwork:true}).catch(e=>status(node,e.message));
          return;
        }
        const readBtn=target.closest('[data-read-id]');
        if(readBtn&&!readBtn.disabled){
          void handleMarkReadAction(node,readBtn.dataset.readSource,readBtn.dataset.readId,readBtn);
          return;
        }
        const ackBtn=target.closest('[data-ack-id]');
        if(ackBtn&&!ackBtn.disabled){
          void runInboxButton(node,ackBtn,async()=>{
            await prompt('明确确认消息',[{name:'confirm',label:'我已阅读并明确确认这条消息',type:'checkbox'}]);
            await api('/api/messages/receipt',{message_id:ackBtn.dataset.ackId,action:'acknowledge'});
            inboxCache.clear();broadcastNotifSync();await drawInbox({forceNetwork:true});
          });
          return;
        }
        const archBtn=target.closest('[data-archive-id]');
        if(archBtn&&!archBtn.disabled){
          const s=archBtn.dataset.archiveSource,id=archBtn.dataset.archiveId,nextArch=archBtn.dataset.archiveNext==='true';
          void runInboxButton(node,archBtn,async()=>{
            await animateItemDismiss(node,`${s}:${id}`);
            await api('/api/notifications/archive',{source:s,id,archived:nextArch});
            if(selectedKey===`${s}:${id}`)selectedKey='';
            inboxCache.clear();broadcastNotifSync();await drawInbox({forceNetwork:true});
          });
          return;
        }
        const delBtn=target.closest('[data-delete-id]');
        if(delBtn&&!delBtn.disabled){
          const s=delBtn.dataset.deleteSource,id=delBtn.dataset.deleteId;
          void runInboxButton(node,delBtn,async()=>{
            await animateItemDismiss(node,`${s}:${id}`);
            await api('/api/notifications/delete',{source:s,id});
            if(selectedKey===`${s}:${id}`)selectedKey='';
            inboxCache.clear();broadcastNotifSync();await drawInbox({forceNetwork:true});
          });
          return;
        }
        const readAllBtn=target.closest('[data-read-all]');
        if(readAllBtn&&!readAllBtn.disabled){
          void runInboxButton(node,readAllBtn,async()=>{
            const preview=await api('/api/notifications/read-all/preview',{});
            if(!preview.count){inboxCache.clear();await drawInbox({forceNetwork:true});return;}
            await prompt('确认全部已读',[{name:'confirm',label:`将 ${preview.count} 条消息标记为已读`,type:'checkbox'}],{message:'此操作只更新普通阅读状态。需要明确确认的消息仍需逐条确认。',button:'确认标记已读'});
            const res=await api('/api/notifications/read-all',{confirmation:preview.confirmation,confirm:true});
            inboxCache.clear();broadcastNotifSync(res.unread_count);await drawInbox({forceNetwork:true});
          });
          return;
        }
        const actionBtn=target.closest('[data-nc-action-route]');
        if(actionBtn){
          const route=actionBtn.dataset.ncActionRoute||'';
          if(!route)return;
          if(route.startsWith('https://')){window.open(route,'_blank','noopener,noreferrer');return;}
          closeModal('task27Inbox',true);
          if(typeof onNavigateAction==='function')onNavigateAction(route);
          return;
        }
        const prevBtn=target.closest('[data-inbox-prev]');
        if(prevBtn&&!prevBtn.disabled){page=Math.max(1,page-1);selectedKey='';void switchInboxView(node);return;}
        const nextBtn=target.closest('[data-inbox-next]');
        if(nextBtn&&!nextBtn.disabled){page+=1;selectedKey='';void switchInboxView(node);return;}
        const hitBtn=target.closest('[data-select-id]');
        if(hitBtn){
          void selectMessageInPlace(node,hitBtn.dataset.selectSource,hitBtn.dataset.selectId);
        }
      });
      node.addEventListener('keydown',event=>{
        if(node.classList.contains('hidden'))return;
        if(event.key==='Escape'&&window.innerWidth<768&&root.classList.contains('is-detail-open')){
          event.preventDefault();event.stopPropagation();
          selectedKey='';syncMobileDetailState(node,false);return;
        }
        if(['ArrowDown','ArrowUp','j','k'].includes(event.key)&&!event.metaKey&&!event.ctrlKey&&!event.altKey){
          const activeTag=document.activeElement?.tagName;
          if(activeTag==='INPUT'||activeTag==='TEXTAREA'||activeTag==='SELECT')return;
          const items=inboxState?.messages||[];
          if(!items.length)return;
          event.preventDefault();
          const idx=items.findIndex(m=>msgKey(m)===selectedKey);
          const delta=(event.key==='ArrowDown'||event.key==='j')?1:-1;
          const nextIdx=idx<0?0:Math.max(0,Math.min(items.length-1,idx+delta));
          const targetItem=items[nextIdx];
          if(targetItem&&msgKey(targetItem)!==selectedKey){
            void selectMessageInPlace(node,targetItem.source,targetItem.id);
            const rowEl=root.querySelector(`.nc-item[data-nc-key="${CSS.escape(msgKey(targetItem))}"]`);
            rowEl?.scrollIntoView?.({block:'nearest'});
          }
        }
      });
    }
    return root;
  }

  async function runInboxButton(node,button,callback){
    if(button.disabled)return;
    button.disabled=true;status(node,'');
    try{await callback();}
    catch(error){
      const cancelled=error?.code === 'security_prompt_cancelled';
      status(node,cancelled?'已取消当前验证步骤，未保存任何更改（当前登录状态保持不变）。':(error?.message||'操作失败'),cancelled?'info':'error');
    }finally{if(button.isConnected)button.disabled=false;}
  }

  async function animateItemDismiss(node,itemKey){
    const row=node.querySelector(`.nc-item[data-nc-key="${CSS.escape(itemKey)}"]`);
    if(!row||prefersReducedMotion(window)||typeof row.animate!=='function')return;
    const h=row.getBoundingClientRect().height;
    try{
      await row.animate([
        {opacity:1,transform:'translate3d(0,0,0)',maxHeight:`${h}px`},
        {opacity:0,transform:'translate3d(-12px,0,0)',maxHeight:'0px',paddingTop:'0px',paddingBottom:'0px'},
      ],{duration:180,easing:'cubic-bezier(0.16, 1, 0.3, 1)',fill:'forwards'}).finished;
    }catch(_){}
  }

  function setInboxLoading(node,loading){
    const bar=node?.querySelector?.('[data-nc-progress]');
    const refBtn=node?.querySelector?.('[data-inbox-refresh]');
    if(bar)bar.hidden=!loading;
    if(refBtn)refBtn.classList.toggle('is-spinning',Boolean(loading));
  }

  function syncMobileDetailState(node,open){
    const root=node?.querySelector?.('.nc-root');
    const shell=node?.querySelector?.('[data-nc-shell]');
    if(shell)shell.classList.toggle('has-selection',Boolean(open));
    if(root)root.classList.toggle('is-detail-open',Boolean(open));
    node?.querySelectorAll?.('.nc-item.is-selected').forEach(el=>{
      if(!open)el.classList.remove('is-selected');
    });
  }

  function syncInboxControls(node,data,offline,pendingCount){
    const root=ensureInboxShell(node);
    const unreadTotal=Number(data?.unread_count||0);
    const summaryEl=root.querySelector('[data-nc-summary]');
    if(summaryEl)summaryEl.textContent=unreadTotal?`${unreadTotal} 条未读`:'已全部阅读';
    const readAllBtn=root.querySelector('[data-read-all]');
    if(readAllBtn){
      const labelSpan=readAllBtn.querySelector('.nc-btn-label');
      if(labelSpan)labelSpan.textContent=`全部已读 (${unreadTotal})`;
      readAllBtn.setAttribute('aria-label',`全部标记已读 (${unreadTotal})`);
      readAllBtn.title=`全部标记已读 (${unreadTotal})`;
      readAllBtn.disabled=!unreadTotal||offline;
    }
    const refreshBtn=root.querySelector('[data-inbox-refresh]');
    if(refreshBtn)refreshBtn.disabled=Boolean(offline);
    root.querySelectorAll('[data-nc-filter]').forEach(btn=>{
      const v=btn.dataset.ncFilter||'all',active=filter===v;
      btn.classList.toggle('is-active',active);
      btn.setAttribute('aria-selected',active?'true':'false');
      if(v==='unread')btn.textContent=unreadTotal?`未读 (${unreadTotal})`:'未读';
    });
    const cats=[...NC_CATEGORIES,...(getAccount()?.is_admin?[{key:'admin',label:'运营告警'}]:[])];
    root.querySelectorAll('[data-nc-cat]').forEach(btn=>{
      const cKey=btn.dataset.ncCat||'',active=category===cKey;
      const meta=cats.find(c=>c.key===cKey);
      const cnt=cKey?Number(data?.unread_by_category?.[cKey]||0):0;
      btn.classList.toggle('is-active',active);
      btn.setAttribute('aria-selected',active?'true':'false');
      btn.innerHTML=`${esc(meta?.label||cKey)}${cnt>0?` <span>${cnt}</span>`:''}`;
    });
    const bannerHost=root.querySelector('[data-nc-banners]');
    if(bannerHost){
      const lines=[];
      if(offline)lines.push('<p class="task27-status is-info">当前处于离线或网络受限状态，正在展示本机最近缓存；标记已读将加入离线队列，联网后自动提交云端确认。</p>');
      if(pendingCount&&!offline)lines.push(`<p class="task27-status is-info">有 ${pendingCount} 条已读状态正在等待后台队列同步至云端。</p>`);
      bannerHost.innerHTML=lines.join('');
      bannerHost.hidden=!lines.length;
    }
  }

  function renderDetailMarkup(selected,offline){
    if(!selected){
      return '<div class="nc-detail-empty"><div class="nc-empty-ghost-rows" aria-hidden="true"><span></span><span></span><span></span></div><p>选择左侧一条通知，查看完整事件详情与快捷操作。</p></div>';
    }
    const cat=selected.category||'security',prio=selected.priority||'normal';
    const actionCheck=isActionUnavailable(selected);
    const isArchived=Boolean(selected.archived_at);
    const readLabel=selected._pending_sync?'已读（待同步）':selected.read_at?'已读':'未读';
    return `
      <div class="nc-detail-topbar">
        <button type="button" class="button-ghost" data-nc-back>← 返回列表</button>
        <span class="nc-detail-read-state">${esc(readLabel)}</span>
      </div>
      <div class="nc-detail-scroll">
        <div class="nc-detail-card">
          <div class="nc-detail-head">
            <div class="nc-detail-badges">
              <span class="nc-detail-cat is-${esc(cat)}">${NC_CAT_ICONS[cat]||''}<span>${esc(NC_CAT_LABELS[cat]||selected.type)}</span></span>
              ${prio==='urgent'?'<span class="nc-prio is-urgent">紧急</span>':prio==='high'?'<span class="nc-prio is-high">重要</span>':''}
              <span class="nc-detail-read-state">${esc(readLabel)}</span>
              ${isArchived?'<span class="status-badge">已归档</span>':''}
            </div>
            <h3>${esc(inboxCopy(selected).title)}</h3>
            <p class="nc-detail-meta">发送时间：${esc(date(selected.created_at))}${selected.expires_at?` · 有效期至：${esc(date(selected.expires_at))}`:''}</p>
          </div>
          <div class="task27-message-body nc-detail-body">${esc(inboxCopy(selected).body)}</div>
          <div class="nc-detail-actions">
            ${selected.action_route?(actionCheck.disabled?`<span class="meta-line">${esc(actionCheck.reason)}</span>`:`<button type="button" class="primary" data-nc-action-route="${esc(selected.action_route)}">${esc(selected.action_label||'前往处理')}</button>`):''}
            ${!selected.read_at&&!selected._pending_sync?`<button type="button" class="button-secondary" data-read-source="${esc(selected.source)}" data-read-id="${esc(selected.id)}">标记已读</button>`:''}
            ${selected.requires_confirmation&&!selected.acknowledged_at?`<button type="button" class="primary" data-ack-id="${esc(selected.id)}">明确确认</button>`:''}
            ${!offline?`<button type="button" class="button-ghost" data-archive-source="${esc(selected.source)}" data-archive-id="${esc(selected.id)}" data-archive-next="${isArchived?'false':'true'}">${isArchived?'移出归档':'归档'}</button>`:''}
            ${!offline&&!(selected.requires_confirmation&&!selected.acknowledged_at)?`<button type="button" class="button-ghost danger-text" data-delete-source="${esc(selected.source)}" data-delete-id="${esc(selected.id)}">删除</button>`:''}
          </div>
        </div>
      </div>`;
  }

  function renderDetailPane(node,selected,offline,{animate=false,mobileSlide=false}={}){
    const root=ensureInboxShell(node);
    const pane=root.querySelector('[data-nc-detail-pane]');
    if(!pane)return;
    pane.innerHTML=renderDetailMarkup(selected,offline);
    const scrollEl=pane.querySelector('.nc-detail-scroll');
    if(scrollEl)scrollEl.scrollTop=0;
    if(mobileSlide){
      activeSwipeAnim=animateElement(pane,[{opacity:0.4,transform:'translate3d(18px,0,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],190,'cubic-bezier(0.16, 1, 0.3, 1)',activeSwipeAnim);
    }else if(animate){
      const card=pane.querySelector('.nc-detail-card');
      activeDetailAnim=animateElement(card,[{opacity:0.35,transform:'translate3d(0,6px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],150,'cubic-bezier(0.16, 1, 0.3, 1)',activeDetailAnim);
    }
  }

  function renderInboxSkeleton(node){
    const root=ensureInboxShell(node);
    const listPane=root.querySelector('[data-nc-list-pane]');
    if(listPane)listPane.innerHTML='<div class="nc-skeleton-list"><div class="nc-skeleton-row"></div><div class="nc-skeleton-row"></div><div class="nc-skeleton-row"></div><div class="nc-skeleton-row"></div></div>';
    renderDetailPane(node,null,false);
  }

  async function renderInboxState(node,data,{offline=false,animateList=false,preserveScroll=true}={}){
    const root=ensureInboxShell(node);
    const listPane=root.querySelector('[data-nc-list-pane]');
    const prevScrollTop=preserveScroll&&listPane?listPane.scrollTop:0;
    inboxState=data;inboxOffline=offline;setBadge(data.unread_count);
    const pendingSet=await pendingReadQueueSet();
    inboxPendingReadKeys=pendingSet;
    const messages=(data.messages||[]).map(m=>pendingSet.has(msgKey(m))?{...m,_pending_sync:true}:m);
    inboxState={...data,messages};
    let selected=messages.find(m=>msgKey(m)===selectedKey)||null;
    if(!selected&&messages.length&&window.innerWidth>=768){selected=messages[0];selectedKey=msgKey(selected);}
    syncInboxControls(node,inboxState,offline,pendingSet.size);
    syncMobileDetailState(node,Boolean(selectedKey&&selected));

    const groups=[];
    for(const m of messages){
      const lbl=dateGroupLabel(m.created_at);
      let g=groups.find(x=>x.label===lbl);
      if(!g){g={label:lbl,items:[]};groups.push(g);}
      g.items.push(m);
    }
    const emptyText=filter==='unread'?'太好了，当前没有未读通知。':filter==='archived'?'暂无已归档的历史通知。':category?`「${NC_CAT_LABELS[category]||category}」分类下暂无通知。`:'暂无个人系统通知。';
    const listHtml=groups.length?groups.map(g=>`<div class="nc-date-group"><div class="nc-date-heading">${esc(g.label)}</div>${g.items.map(m=>{
      const k=msgKey(m),unread=!m.read_at&&!m._pending_sync,sel=selected&&msgKey(selected)===k;
      const cat=m.category||'security',prio=m.priority||'normal';
      const snippet=String(inboxCopy(m).body||'').replace(/\s+/g,' ').trim().slice(0,84);
      return `<article class="nc-item${unread?' is-unread':''}${sel?' is-selected':''}" data-nc-key="${esc(k)}">
        <button type="button" class="nc-item-hit" data-select-id="${esc(m.id)}" data-select-source="${esc(m.source)}">
          <span class="nc-item-icon-wrap"><span class="nc-item-icon is-${esc(cat)}">${NC_CAT_ICONS[cat]||NC_CAT_ICONS.security}</span></span>
          <span class="nc-item-main">
            <span class="nc-item-top">
              <span class="nc-item-cat">${esc(NC_CAT_LABELS[cat]||m.type||'通知')}</span>
              ${prio==='urgent'?'<span class="nc-prio is-urgent">紧急</span>':prio==='high'?'<span class="nc-prio is-high">重要</span>':''}
              ${m._pending_sync?'<span class="nc-sync-pill">待联网同步</span>':''}
              ${m.acknowledged_at?'<span class="nc-ack-tag">已确认</span>':''}
              <time class="tabular-nums">${esc(formatTimeShort(m.created_at))}</time>
            </span>
            <span class="nc-item-title-row">
              ${unread?'<span class="nc-unread-dot" aria-label="未读"></span>':''}
              <strong class="nc-item-title">${esc(inboxCopy(m).title)}</strong>
            </span>
            <span class="nc-item-snippet">${esc(snippet)}</span>
          </span>
        </button>
        ${(unread||(m.requires_confirmation&&!m.acknowledged_at))?`<div class="nc-item-trailing">
          ${unread?`<button type="button" class="button-ghost nc-quick-read-btn" data-read-source="${esc(m.source)}" data-read-id="${esc(m.id)}" aria-label="标记已读" title="标记已读">${NC_CHECK_ICON}</button>`:''}
          ${m.requires_confirmation&&!m.acknowledged_at?`<button type="button" class="primary nc-quick-ack-btn" data-ack-id="${esc(m.id)}">确认</button>`:''}
        </div>`:''}
      </article>`;
    }).join('')}</div>`).join(''):`<div class="nc-empty"><div class="nc-empty-ghost-rows" aria-hidden="true"><span></span><span></span><span></span></div><div class="nc-empty-icon">${NC_CAT_ICONS[category||'system']||NC_CAT_ICONS.system}</div><p>${esc(emptyText)}</p></div>`;

    if(listPane){
      listPane.innerHTML=`<div class="task27-inbox-list">${listHtml}</div>`;
      listPane.scrollTop=preserveScroll?prevScrollTop:0;
      if(animateList){
        const listWrap=listPane.querySelector('.task27-inbox-list');
        activeListAnim=animateElement(listWrap,[{opacity:0.5,transform:'translate3d(0,4px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],140,'cubic-bezier(0.16, 1, 0.3, 1)',activeListAnim);
      }
    }
    const pagEl=root.querySelector('[data-nc-pagination]');
    if(pagEl){
      const total=Number(data.total||messages.length||0);
      const showPag=page>1||total>30||messages.length>=30;
      pagEl.hidden=!showPag;
      if(showPag){
        const prevB=pagEl.querySelector('[data-inbox-prev]'),nextB=pagEl.querySelector('[data-inbox-next]'),lblEl=pagEl.querySelector('[data-nc-page-label]');
        if(prevB)prevB.disabled=page<=1||offline;
        if(nextB)nextB.disabled=messages.length<30||offline;
        if(lblEl)lblEl.textContent=`第 ${page} 页`;
      }
    }
    renderDetailPane(node,selected,offline,{animate:animateList});
  }

  function applyLocalReadPatch(node,source,id,{pendingSync=false}={}){
    if(!inboxState)return null;
    const k=`${source}:${id}`;
    const now=new Date().toISOString();
    let changedMsg=null;
    const nextMessages=(inboxState.messages||[]).map(m=>{
      if(msgKey(m)!==k)return m;
      const wasUnread=!m.read_at&&!m._pending_sync;
      changedMsg={...m,read_at:pendingSync?m.read_at:now,_pending_sync:pendingSync||m._pending_sync,_wasUnread:wasUnread};
      return changedMsg;
    });
    if(!changedMsg)return null;
    const nextUnreadByCat={...(inboxState.unread_by_category||{})};
    let nextUnread=Number(inboxState.unread_count||0);
    if(changedMsg._wasUnread&&!pendingSync){
      nextUnread=Math.max(0,nextUnread-1);
      const cat=changedMsg.category||'security';
      if(nextUnreadByCat[cat])nextUnreadByCat[cat]=Math.max(0,Number(nextUnreadByCat[cat])-1);
    }
    inboxState={...inboxState,unread_count:nextUnread,unread_by_category:nextUnreadByCat,messages:nextMessages};
    setBadge(nextUnread);
    syncInboxControls(node,inboxState,inboxOffline,inboxPendingReadKeys.size);
    const rowEl=node.querySelector(`.nc-item[data-nc-key="${CSS.escape(k)}"]`);
    if(rowEl){
      if(!pendingSync){
        rowEl.classList.remove('is-unread');
        rowEl.querySelector('.nc-unread-dot')?.remove();
        rowEl.querySelector('[data-read-id]')?.remove();
      }else{
        rowEl.classList.remove('is-unread');
        rowEl.querySelector('.nc-unread-dot')?.remove();
        rowEl.querySelector('[data-read-id]')?.remove();
        const topEl=rowEl.querySelector('.nc-item-top');
        if(topEl&&!topEl.querySelector('.nc-sync-pill')){
          const pill=document.createElement('span');
          pill.className='nc-sync-pill';pill.textContent='待联网同步';
          const timeEl=topEl.querySelector('time');
          if(timeEl)topEl.insertBefore(pill,timeEl);else topEl.append(pill);
        }
      }
    }
    // Keep cache consistent
    for(const [cKey,cVal] of inboxCache.entries()){
      if(!cVal)continue;
      const updatedMsgs=(cVal.messages||[]).map(m=>msgKey(m)===k?{...m,read_at:changedMsg.read_at,_pending_sync:changedMsg._pending_sync}:m);
      inboxCache.set(cKey,{...cVal,unread_count:nextUnread,unread_by_category:nextUnreadByCat,messages:updatedMsgs});
    }
    return changedMsg;
  }

  function persistReadReceipt(node,source,id){
    const snapshot=key(),opSeq=++readSeq;
    const task=readPersistChain.then(async()=>{
      if(snapshot!==key())return;
      try{
        if(navigator.onLine===false)throw Object.assign(new Error('offline'),{status:0});
        const res=await api('/api/notifications/read',{source,id,filter,category,page:String(page)});
        if(snapshot!==key())return;
        lastInboxSyncAt=Date.now();
        inboxState=inboxState?{...inboxState,unread_count:res.unread_count,unread_by_category:res.unread_by_category||inboxState.unread_by_category}:res;
        inboxCache.set(inboxCacheKey(),res);
        cacheInboxSnapshot(res);
        setBadge(res.unread_count);
        broadcastNotifSync(res.unread_count);
        if(opSeq===readSeq){
          syncInboxControls(node,inboxState,false,inboxPendingReadKeys.size);
          if(selectedKey===`${source}:${id}`){
            const currentSelected=(inboxState.messages||[]).find(m=>msgKey(m)===selectedKey);
            if(currentSelected)renderDetailPane(node,currentSelected,false,{animate:false});
          }
        }
      }catch(err){
        if(snapshot!==key())return;
        if(navigator.onLine===false||!err?.status||err.status>=500){
          if(await queueOfflineReadReceipt(source,id)){
            inboxPendingReadKeys.add(`${source}:${id}`);
            applyLocalReadPatch(node,source,id,{pendingSync:true});
            showToast('已标记本地已读，联网后将同步云端',{tone:'info'});
            if(selectedKey===`${source}:${id}`){
              const currentSelected=(inboxState?.messages||[]).find(m=>msgKey(m)===selectedKey);
              if(currentSelected)renderDetailPane(node,currentSelected,navigator.onLine===false||inboxOffline,{animate:false});
            }
            return;
          }
        }
        throw err;
      }
    });
    readPersistChain=task.catch(()=>{});
    return task;
  }

  async function selectMessageInPlace(node,source,id){
    const nextKey=`${source}:${id}`;
    const prevKey=selectedKey;
    selectedKey=nextKey;
    const isMobile=window.innerWidth<768;
    const wasDetailOpen=node.querySelector('.nc-root')?.classList.contains('is-detail-open');
    node.querySelectorAll('.nc-item.is-selected').forEach(el=>el.classList.remove('is-selected'));
    node.querySelector(`.nc-item[data-nc-key="${CSS.escape(nextKey)}"]`)?.classList.add('is-selected');
    syncMobileDetailState(node,true);
    let clicked=(inboxState?.messages||[]).find(m=>msgKey(m)===nextKey)||null;
    const wasUnread=Boolean(clicked&&!clicked.read_at&&!clicked._pending_sync);
    if(wasUnread){
      clicked=applyLocalReadPatch(node,source,id,{pendingSync:false})||clicked;
    }
    renderDetailPane(node,clicked,inboxOffline,{
      animate:prevKey!==nextKey,
      mobileSlide:isMobile&&!wasDetailOpen,
    });
    if(wasUnread){
      void persistReadReceipt(node,source,id).catch(()=>{});
    }
  }

  async function handleMarkReadAction(node,source,id,button){
    if(button)button.disabled=true;
    applyLocalReadPatch(node,source,id,{pendingSync:false});
    if(selectedKey===`${source}:${id}`){
      const currentSelected=(inboxState?.messages||[]).find(m=>msgKey(m)===selectedKey);
      if(currentSelected)renderDetailPane(node,currentSelected,inboxOffline,{animate:false});
    }
    try{
      await persistReadReceipt(node,source,id);
    }catch(error){
      status(node,error?.message||'标记已读失败');
    }finally{
      if(button?.isConnected)button.disabled=false;
    }
  }

  function buildOptimisticFilteredView(){
    const baseAll=inboxCache.get('all||1');
    if(!baseAll||Number(baseAll.total||0)>30||filter==='archived'||page!==1)return null;
    const filtered=(baseAll.messages||[]).filter(m=>{
      if(filter==='unread'&&(m.read_at||m._pending_sync))return false;
      if(filter==='read'&&!m.read_at)return false;
      if(category&&(m.category||'security')!==category)return false;
      return true;
    });
    return {...baseAll,messages:filtered,total:filtered.length,page:1};
  }

  async function switchInboxView(node){
    const cKey=inboxCacheKey();
    const cached=inboxCache.get(cKey)||buildOptimisticFilteredView();
    syncInboxControls(node,cached||inboxState||{unread_count:0,unread_by_category:{}},inboxOffline,inboxPendingReadKeys.size);
    if(cached){
      await renderInboxState(node,cached,{offline:inboxOffline,animateList:true,preserveScroll:false});
    }
    try{
      await drawInbox({silent:Boolean(cached),animateList:!cached,preserveScroll:false});
    }catch(error){
      if(!cached)status(node,error.message);
    }
  }

  async function drawInbox({silent=false,animateList=false,preserveScroll=true,forceNetwork=false}={}) {
    const seq=++inboxSeq,snapshot=key(),node=modal('task27Inbox','消息与通知中心');
    ensureInboxShell(node);
    if(!silent)status(node,'');
    setInboxLoading(node,true);
    const params=new URLSearchParams({filter,page:String(page)});
    if(category)params.set('category',category);
    try{
      if(navigator.onLine===false)throw Object.assign(new Error('offline'),{status:0});
      const data=await apiGet(`/api/notifications?${params.toString()}`);
      if(snapshot!==key()||seq!==inboxSeq)return;
      lastInboxSyncAt=Date.now();
      inboxCache.set(inboxCacheKey(),data);
      if(filter==='all'&&!category&&page===1)cacheInboxSnapshot(data);
      await renderInboxState(node,data,{offline:false,animateList,preserveScroll});
    }catch(error){
      if(snapshot!==key()||seq!==inboxSeq)return;
      const cached=inboxCache.get(inboxCacheKey())||(filter==='all'&&!category&&page===1?readCachedInboxSnapshot():null)||readCachedInboxSnapshot();
      if(cached&&(navigator.onLine===false||!error?.status||error.status>=500)){
        await renderInboxState(node,cached,{offline:true,animateList,preserveScroll});
        return;
      }
      if(!silent){
        const listPane=node.querySelector('[data-nc-list-pane]');
        if(listPane)listPane.innerHTML=`<div class="nc-empty"><p>${esc(error?.message||'无法同步通知列表，请检查网络连接。')}</p><button type="button" class="button-secondary" data-inbox-retry>重试加载</button></div>`;
      }
      throw error;
    }finally{
      if(seq===inboxSeq)setInboxLoading(node,false);
    }
  }

  async function openInbox({initialFilter='',initialCategory='',selectId='',selectSource=''}={}){
    if(initialFilter)filter=initialFilter;
    if(initialCategory!==undefined&&initialCategory!=='')category=initialCategory;
    if(selectId)selectedKey=`${selectSource||'inbox'}:${selectId}`;
    const node=modal('task27Inbox','消息与通知中心');
    ensureInboxShell(node);
    const memCached=inboxCache.get(inboxCacheKey());
    const diskCached=!memCached&&filter==='all'&&!category&&page===1?readCachedInboxSnapshot():null;
    const warm=memCached||diskCached;
    if(warm){
      await renderInboxState(node,warm,{offline:navigator.onLine===false,animateList:false,preserveScroll:true});
    }else{
      renderInboxSkeleton(node);
    }
    openModal('task27Inbox');
    try{await drawInbox({silent:Boolean(warm),animateList:!warm,preserveScroll:Boolean(warm)});}catch(error){if(!warm)status(node,error.message);}
    if(selectId&&selectedKey){
      const row=node.querySelector(`[data-nc-key="${CSS.escape(selectedKey)}"]`);
      if(row){
        row.scrollIntoView({block:'nearest',behavior:'smooth'});
        row.classList.add('is-search-focus');
        window.setTimeout(()=>row.classList.remove('is-search-focus'),2200);
      }
    }
  }
  function cachedNotifications(){
    if(!getSession()||!getAccount())return [];
    const seen=new Set();
    const out=[];
    const collect=(list)=>{
      if(!Array.isArray(list))return;
      for(const item of list){
        if(!item||!item.id)continue;
        const k=msgKey(item);
        if(seen.has(k))continue;
        seen.add(k);
        out.push(item);
      }
    };
    collect(inboxCache.get(inboxCacheKey())?.messages);
    for(const entry of inboxCache.values())collect(entry?.messages);
    collect(readCachedInboxSnapshot()?.messages);
    return out;
  }
  async function loadNotificationPreferences({force=false}={}) {
    const section=$('accountNotificationPrefsSection'),container=$('accountNotificationPrefsBody');
    if(!section||!container)return null;
    if(!getSession()||!getAccount()){section.classList.add('hidden');return null;}
    const snapshot=key();
    const supported=await isSupported().catch(()=>false);
    if(snapshot!==key())return null;
    section.classList.toggle('hidden',!supported);
    if(!supported)return null;
    if(!force&&prefsState&&snapshot===owner){renderNotificationPreferences(container,prefsState);return prefsState;}
    if(prefsPromise&&!force)return prefsPromise;
    container.innerHTML='<p class="meta-line">正在读取通知偏好设置…</p>';
    prefsPromise=(async()=>{
      const [prefs,sec]=await Promise.all([apiGet('/api/notifications/preferences'),apiGet('/api/security/overview').catch(()=>null)]);
      if(snapshot!==key())return null;
      prefsState={...prefs,verified_email:sec?.email||''};
      renderNotificationPreferences(container,prefsState);
      return prefsState;
    })().catch(error=>{
      if(snapshot===key())container.innerHTML=`<p class="error">${esc(error?.message||'读取通知偏好失败')}</p>`;
      return null;
    }).finally(()=>{prefsPromise=null;});
    return prefsPromise;
  }
  function renderNotificationPreferences(container,prefs){
    const emailLabel=prefs.verified_email?`已绑定 ${esc(prefs.verified_email)}`:'未绑定已验证邮箱（可选邮件将不发送）';
    const items=[
      ['membership_expiry','会员到期与续费提醒','在会员即将到期时于站内提醒；永久会员不受影响。'],
      ['sync_alerts','同步异常与离线恢复提醒','仅在持续同步积压或队列多次重试失败时提醒，不打扰正常自动同步。'],
      ['backup_notices','数据导出与备份结果通知','包含加密备份导出与数据恢复完成通知；失败与回滚始终保留提醒。'],
      ['system_announcements','系统公告与服务状态通知','接收非强制性系统公告及服务恢复说明；重大政策或紧急事件仍按规范展示。'],
      ['email_optional_enabled','通过已验证邮箱接收上述可选提醒',`当前邮箱状态：${emailLabel}`],
    ];
    container.innerHTML=`
      <p class="task27-status is-info" id="accountNotifPrefStatus" hidden role="status" aria-live="polite"></p>
      <div class="nc-pref-list">
        <div class="nc-pref-row is-locked">
          <div class="account-setting-main">
            <strong>账户与安全必要通知（始终开启）</strong>
            <small>新设备或新会话登录、密码变更、MFA 变更、会话撤销与隐私数据擦除通知不可退订。</small>
          </div>
          <span class="status-badge">必要通知 · 不可关闭</span>
        </div>
        ${items.map(([k,title,desc])=>`
          <label class="nc-pref-row">
            <span class="account-setting-main">
              <strong>${esc(title)}</strong>
              <small>${desc}</small>
            </span>
            <input type="checkbox" class="nc-pref-toggle" data-notif-pref="${esc(k)}" ${prefs[k]?'checked':''}>
          </label>`).join('')}
      </div>
      <p class="meta-line">投递渠道说明：站内消息中心已启用；浏览器后台推送当前未启用且不强迫授权。</p>`;
    const prefStatus=$('accountNotifPrefStatus');
    container.querySelectorAll('[data-notif-pref]').forEach(input=>input.addEventListener('change',async()=>{
      const field=input.dataset.notifPref,nextVal=input.checked,snapshot=key();
      input.disabled=true;
      if(prefStatus){prefStatus.hidden=false;prefStatus.className='task27-status is-info';prefStatus.textContent='正在保存通知偏好…';}
      try{
        const updated=await api('/api/notifications/preferences',{[field]:nextVal});
        if(snapshot!==key())return;
        prefsState={...prefsState,...updated};
        if(prefStatus){prefStatus.hidden=false;prefStatus.textContent='通知偏好已保存。';}
      }catch(err){
        input.checked=!nextVal;
        if(prefStatus){prefStatus.hidden=false;prefStatus.className='error task27-status is-error';prefStatus.textContent=err?.message||'保存失败';}
      }finally{
        if(input.isConnected)input.disabled=false;
      }
    }));
  }
  function onOutboxSynced(item,result){
    if(item?.kind!=='notification_read')return;
    inboxCache.clear();
    const unread=typeof result?.unread_count==='number'?result.unread_count:null;
    if(unread!==null)setBadge(unread);
    broadcastNotifSync(unread);
    const inboxEl=$('task27Inbox');
    if(inboxEl&&!inboxEl.classList.contains('hidden'))void drawInbox({silent:true}).catch(()=>{});
    void refreshBadge(true);
  }
  function renderBackupDiffItems(preview) {
    const groups=[
      ['added','将新增（Added）','is-add'],
      ['skipped_identical','将跳过相同项（Skipped）','is-skip'],
      ['conflicts','冲突已拦截（Conflict）','is-conflict'],
      ['rejected','不合法已拒绝（Rejected）','is-reject'],
    ];
    const html=[];
    for(const [k,label,cls] of groups) {
      const list=Array.isArray(preview?.[k])?preview[k]:[];
      for(const item of list.slice(0,25)) {
        const desc=item.detail||`${item.summary||item.section} ${item.currency||''} ${item.amount_minor??''}`;
        html.push(`<li class="sc-backup-diff-item ${cls}"><span class="sc-backup-badge ${cls}">${esc(label)}</span><strong>${esc(item.section)}</strong> <code>${esc(item.id)}</code> — <span>${esc(desc)}</span></li>`);
      }
      if(list.length>25)html.push(`<li class="sc-backup-diff-item">……该类别其余 ${list.length-25} 条省略展示</li>`);
    }
    return html.length?`<ul class="sc-backup-diff-list" tabindex="0" aria-label="备份差异明细">${html.join('')}</ul>`:'<p class="task27-note">该备份与当前云端数据一致，无新增或变更差异。</p>';
  }
  async function openBackupCenter() {
    const snapshot=key();
    const node=modal('task29BackupModal','数据导出、加密备份与可验证恢复');
    backupPrecheckState=null;
    body(node).innerHTML='<p class="task27-note">正在读取当前账户的数据范围与导出摘要…</p>';
    status(node,'');
    openModal('task29BackupModal');
    let overview;
    try {
      overview=await apiGet('/api/backup/v1/scopes');
      if(snapshot!==key())return;
    } catch(error) {
      status(node,error?.message||'无法读取备份范围');
      return;
    }
    const counts=overview.scope_counts||{};
    const notice=overview.privacy_declaration?.notice||'';
    body(node).innerHTML=`
      <div class="sc-backup-privacy-banner" role="note" aria-label="隐私边界声明">
        <strong>云端与本地隐私边界声明</strong>
        <p>${esc(notice)}</p>
        <ul>
          <li><span class="sc-backup-badge is-add">已包含</span> 云端财务账目与汇总规则（<code>${Number(counts.finance_core?.total||0)}</code> 条） / 审核候选与提示（<code>${Number(counts.finance_review?.total||0)}</code> 条） / 云端结构化通知事件摘要（<code>${Number(counts.notifications_cloud?.total||0)}</code> 条）</li>
          <li><span class="sc-backup-badge is-reject">不包含</span> Android 设备本地 Room 原始通知标题与正文、短信原文、验证码原文及本地截图（从未上传至云端，不会伪造已备份）。</li>
        </ul>
      </div>
      <div class="sc-backup-grid">
        <section class="sc-backup-card" aria-labelledby="backupExportHeading">
          <h3 id="backupExportHeading">1. 导出当前账户数据</h3>
          <p class="task27-note">JSON 与加密备份包包含完整校验清单与关系外键；CSV 仅供查看与统计分析（已防公式注入与浮点误差），不可直接无损恢复。</p>
          <fieldset class="sc-backup-scopes">
            <legend>选择导出数据范围</legend>
            <label class="admin-checkbox"><input type="checkbox" id="backupScopeFinanceCore" checked> 财务账目与规则（${Number(counts.finance_core?.total||0)}）</label>
            <label class="admin-checkbox"><input type="checkbox" id="backupScopeFinanceReview" checked> 财务审核候选与待确认（${Number(counts.finance_review?.total||0)}）</label>
            <label class="admin-checkbox"><input type="checkbox" id="backupScopeNotificationsCloud" checked> 云端结构化通知事件（${Number(counts.notifications_cloud?.total||0)}）</label>
          </fieldset>
          <label class="field-label"><span>导出格式</span>
            <select id="backupExportFormat">
              <option value="encrypted">加密备份包 (.aeris-backup.json · 推荐)</option>
              <option value="json">结构化 JSON (.json · 明文归档)</option>
              <option value="csv">CSV 表格 (.csv · 仅分析不可恢复)</option>
            </select>
          </label>
          <div id="backupExportPassphraseBox" class="stack-form">
            <label class="field-label"><span>设置备份口令（至少 10 个字符）</span>
              <input id="backupExportPassphrase" type="password" minlength="10" maxlength="256" autocomplete="new-password" placeholder="用于本地 Web Crypto AES-256-GCM 加密">
            </label>
            <label class="field-label"><span>再次确认备份口令</span>
              <input id="backupExportPassphraseConfirm" type="password" minlength="10" maxlength="256" autocomplete="new-password" placeholder="请牢记口令，系统不存储、无法找回">
            </label>
            <p class="task27-note">加密密钥在浏览器本地通过 Web Crypto API (PBKDF2-HMAC-SHA256 + AES-256-GCM) 派生，口令绝不上传或写入服务器。遗失口令后无法解密或恢复。</p>
          </div>
          <div class="action-row">
            <button type="button" class="primary" id="backupExportSubmitBtn">生成并下载导出文件</button>
          </div>
          <p class="task27-note" id="backupExportStatus" role="status" aria-live="polite"></p>
        </section>

        <section class="sc-backup-card" aria-labelledby="backupRestoreHeading">
          <h3 id="backupRestoreHeading">2. 验证、预检与可控制恢复</h3>
          <p class="task27-note">上传备份文件后先执行严格只读模拟预检，确认差异预览后再通过 Step-up 身份核验写入。同账户重复恢复严格幂等，冲突项默认拒绝覆盖。</p>
          <label class="field-label"><span>选择备份文件 (.aeris-backup.json 或 .json)</span>
            <input id="backupRestoreFileInput" type="file" accept=".json,.aeris-backup.json,application/json">
          </label>
          <label class="field-label"><span>解密口令（若为加密备份包）</span>
            <input id="backupRestorePassphrase" type="password" maxlength="256" autocomplete="off" placeholder="加密备份包需输入导出时的口令">
          </label>
          <label class="field-label"><span>冲突处理策略</span>
            <select id="backupConflictPolicy">
              <option value="skip_identical_reject_conflict">仅跳过一致记录，发现冲突则拦截恢复（推荐）</option>
              <option value="skip_all_existing">跳过所有已存在/冲突记录（绝不静默覆盖）</option>
            </select>
          </label>
          <div class="action-row">
            <button type="button" id="backupPrecheckBtn">验证并预览恢复结果（只读预检）</button>
          </div>
          <div id="backupPrecheckResult" hidden>
            <div class="sc-backup-summary-grid" id="backupPrecheckSummary"></div>
            <div id="backupPrecheckWarnings"></div>
            <div id="backupPrecheckDiffList"></div>
            <label class="admin-checkbox"><input type="checkbox" id="backupConfirmCheckbox"> 我已核对预检差异结果，确认通过身份重新验证后仅写入新增项（绝不覆盖现有记录）。</label>
            <div class="action-row">
              <button type="button" class="primary" id="backupCommitRestoreBtn" disabled>确认身份并执行恢复</button>
              <button type="button" id="backupCancelJobBtn">取消预检作业</button>
            </div>
          </div>
          <div id="backupRestoreReport" hidden></div>
        </section>
      </div>
    `;

    const exportPassBox=$('backupExportPassphraseBox');
    const formatSel=$('backupExportFormat');
    const togglePassBox=()=>{if(exportPassBox)exportPassBox.hidden=formatSel.value!=='encrypted';};
    formatSel.addEventListener('change',togglePassBox);
    togglePassBox();
    wirePasswordVisibility($('backupExportPassphrase'));
    wirePasswordVisibility($('backupExportPassphraseConfirm'));
    wirePasswordVisibility($('backupRestorePassphrase'));

    const selectedScopes=()=>{
      const out=[];
      if($('backupScopeFinanceCore')?.checked)out.push('finance_core');
      if($('backupScopeFinanceReview')?.checked)out.push('finance_review');
      if($('backupScopeNotificationsCloud')?.checked)out.push('notifications_cloud');
      return out;
    };

    $('backupExportSubmitBtn').addEventListener('click',async()=>{
      const btn=$('backupExportSubmitBtn');
      const expStatus=$('backupExportStatus');
      const fmt=formatSel.value;
      const scopes=selectedScopes();
      if(!scopes.length){status(node,'请至少勾选一个导出范围。');return;}
      let passphrase='',confirmPass='';
      if(fmt==='encrypted'){
        passphrase=$('backupExportPassphrase').value;
        confirmPass=$('backupExportPassphraseConfirm').value;
        if(passphrase.length<10){status(node,'备份口令长度不能少于 10 个字符。');return;}
        if(passphrase!==confirmPass){status(node,'两次输入的备份口令不一致，请检查后重试。');return;}
      }
      btn.disabled=true;status(node,'');
      if(expStatus)expStatus.textContent='正在获取账户一致快照并校验隐私边界…';
      try {
        if(fmt==='encrypted'){
          const res=await api('/api/backup/v1/export',{format:'json',scopes});
          if(snapshot!==key())return;
          if(expStatus)expStatus.textContent='正在浏览器本地使用 Web Crypto AES-256-GCM 加密打包…';
          const container=await clientEncryptEnvelope(res.envelope,passphrase);
          if(snapshot!==key())return;
          const filename=`aeris-encrypted-backup-${String(res.export_id||'').slice(0,12)}.aeris-backup.json`;
          triggerBrowserDownload(filename,JSON.stringify(container,null,2),'application/json; charset=utf-8');
          if(expStatus)expStatus.textContent=`已生成并下载加密备份包 ${filename}（共 ${Number(res.manifest?.total_records||0)} 条记录）。口令未上传服务器。`;
          status(node,'加密备份包已通过浏览器 Web Crypto 生成并触发下载，请妥善保管备份文件与口令。','info');
          $('backupExportPassphrase').value='';$('backupExportPassphraseConfirm').value='';
        } else if(fmt==='csv'){
          const res=await api('/api/backup/v1/export',{format:'csv',scopes});
          if(snapshot!==key())return;
          triggerBrowserDownload(res.filename,res.csv,'text/csv; charset=utf-8');
          if(expStatus)expStatus.textContent=`已下载 CSV ${res.filename}（仅供分析查看，不可直接无损恢复复杂关系）。`;
          status(node,'CSV 文件已下载。请注意 CSV 仅用于查看统计，完整恢复请使用加密备份包。','info');
        } else {
          const res=await api('/api/backup/v1/export',{format:'json',scopes});
          if(snapshot!==key())return;
          triggerBrowserDownload(res.filename,JSON.stringify(res.envelope,null,2),'application/json; charset=utf-8');
          if(expStatus)expStatus.textContent=`已下载结构化 JSON ${res.filename}（共 ${Number(res.manifest?.total_records||0)} 条记录）。`;
          status(node,'结构化 JSON 归档已下载。','info');
        }
      } catch(error) {
        if(expStatus)expStatus.textContent='';
        status(node,error?.message||'导出失败');
      } finally {
        if(btn.isConnected)btn.disabled=false;
      }
    });

    const commitBtn=$('backupCommitRestoreBtn');
    const confirmCb=$('backupConfirmCheckbox');
    const updateCommitEnabled=()=>{
      if(!commitBtn)return;
      commitBtn.disabled=!(backupPrecheckState?.can_restore && backupPrecheckState?.job_id && confirmCb?.checked);
    };
    confirmCb?.addEventListener('change',updateCommitEnabled);

    $('backupPrecheckBtn').addEventListener('click',async()=>{
      const btn=$('backupPrecheckBtn');
      const file=$('backupRestoreFileInput')?.files?.[0];
      const pass=$('backupRestorePassphrase')?.value||'';
      const policy=$('backupConflictPolicy')?.value||'skip_identical_reject_conflict';
      if(!file){status(node,'请先选择要预检的备份文件。');return;}
      if(file.size>BACKUP_MAX_BYTES){status(node,'备份文件超过 16 MiB 安全大小限制，已拒绝读取。');return;}
      btn.disabled=true;status(node,'');
      $('backupRestoreReport').hidden=true;
      try {
        const rawText=await file.text();
        if(snapshot!==key())return;
        const cleanText=rawText.replace(/^\uFEFF/,'').trim();
        if(cleanText.startsWith('record_section,')){
          throw new Error('所选文件为 CSV 分析导出文件，不支持无损关系恢复；请选择加密备份包 (.aeris-backup.json) 或结构化 JSON。');
        }
        let parsed;
        try{parsed=JSON.parse(cleanText);}catch(_){throw new Error('备份文件不是有效的 JSON / 加密容器格式。');}
        let pkgForPrecheck=parsed;
        if(parsed?.format===BACKUP_FORMAT){
          pkgForPrecheck=await clientDecryptContainer(parsed,pass);
          if(snapshot!==key())return;
        }
        const precheck=await api('/api/backup/v1/precheck',{package:pkgForPrecheck,conflict_policy:policy,create_job:true});
        if(snapshot!==key())return;
        backupPrecheckState=precheck;
        const sum=precheck.summary||{};
        $('backupPrecheckSummary').innerHTML=`
          <article><span>将新增</span><strong>${Number(sum.added||0)}</strong></article>
          <article><span>跳过一致</span><strong>${Number(sum.skipped_identical||0)}</strong></article>
          <article><span>冲突拦截</span><strong>${Number(sum.conflicts||0)}</strong></article>
          <article><span>不合法拒绝</span><strong>${Number(sum.rejected||0)}</strong></article>
        `;
        const warnList=[...(precheck.warnings||[]).map(w=>w.detail),...(precheck.limitations||[])];
        $('backupPrecheckWarnings').innerHTML=warnList.length?`<div class="sc-backup-limitations"><strong>预检提示与 P03-P06 范围说明</strong><ul>${warnList.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></div>`:'';
        $('backupPrecheckDiffList').innerHTML=renderBackupDiffItems(precheck.diff_preview);
        confirmCb.checked=false;
        $('backupPrecheckResult').hidden=false;
        updateCommitEnabled();
        status(node,precheck.can_restore?'只读预检完成：校验与账户归属全部通过，可勾选确认后执行 Step-up 恢复。':'只读预检完成：存在冲突或校验未通过项目，已阻止写入（不会破坏当前账户任何账目）。',precheck.can_restore?'info':'error');
      } catch(error) {
        backupPrecheckState=null;
        $('backupPrecheckResult').hidden=true;
        status(node,error?.message||'预检失败');
      } finally {
        if(btn.isConnected)btn.disabled=false;
      }
    });

    commitBtn.addEventListener('click',async()=>{
      if(!backupPrecheckState?.job_id||!backupPrecheckState?.can_restore)return;
      const jobId=backupPrecheckState.job_id;
      commitBtn.disabled=true;status(node,'');
      try {
        const grant=await stepup(`backup_restore:${jobId}`);
        if(snapshot!==key())return;
        const result=await api(`/api/backup/v1/restore/jobs/${encodeURIComponent(jobId)}/commit`,{grant});
        if(snapshot!==key())return;
        const rs=result.result_summary||{};
        $('backupRestoreReport').hidden=false;
        $('backupRestoreReport').innerHTML=`
          <div class="sc-backup-privacy-banner" role="status">
            <strong>${result.idempotent_replay?'幂等重放完成（未重复记账）':'备份恢复已完成'}</strong>
            <p>作业编号：<code>${esc(result.job_id)}</code> · 财务同步版本：<code>v${Number(rs.finance_server_version||0)}</code></p>
            <p>新写入：<strong>${Number(rs.inserted_total||0)}</strong> 条 · 跳过一致：<strong>${Number(rs.skipped_identical||0)}</strong> 条 · 跳过冲突：<strong>${Number(rs.conflicts_skipped||0)}</strong> 条 · 拒绝：<strong>${Number(rs.rejected||0)}</strong> 条</p>
          </div>
        `;
        $('backupRestorePassphrase').value='';
        confirmCb.checked=false;
        updateCommitEnabled();
        window.dispatchEvent(new CustomEvent('aeris:finance-data-restored',{detail:result}));
        status(node,result.idempotent_replay?'该备份已执行过相同恢复，本次为幂等重放，未生成重复账目或消耗额外配额。':'数据恢复成功！已保留原有记录并同步推进版本号。','info');
      } catch(error) {
        status(node,error?.code === 'security_prompt_cancelled'?'已取消身份核验，未写入任何数据。':(error?.message||'恢复提交失败'));
        updateCommitEnabled();
      }
    });

    $('backupCancelJobBtn').addEventListener('click',async()=>{
      if(!backupPrecheckState?.job_id)return;
      const btn=$('backupCancelJobBtn');btn.disabled=true;
      try {
        await api(`/api/backup/v1/restore/jobs/${encodeURIComponent(backupPrecheckState.job_id)}/cancel`,{});
        if(snapshot!==key())return;
        backupPrecheckState=null;
        $('backupPrecheckResult').hidden=true;
        status(node,'已取消该次预检作业，未写入任何业务数据。','info');
      } catch(error) {
        status(node,error?.message||'取消作业失败');
      } finally {
        if(btn.isConnected)btn.disabled=false;
      }
    });
  }
  function setBadge(count){
    const bell=$('notificationBellBtn'),badge=$('notificationUnreadCount'),menuBadge=$('menuNotificationBadge');
    const n=Math.max(0,Number(count)||0),text=n>99?'99+':String(n);
    const prev=badge?.textContent||'';
    if(bell&&badge){
      badge.textContent=text;badge.classList.toggle('hidden',!n);bell.classList.toggle('has-unread',n>0);
      bell.setAttribute('aria-label',n?`个人通知，${n} 条未读`:'个人通知，无未读消息');
      if(n>0&&prev!==text)animateElement(badge,[{transform:'scale(0.84)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],180);
    }
    if(menuBadge){menuBadge.textContent=text;menuBadge.classList.toggle('hidden',!n);}
  }
  async function refreshBadge(force=false) {
    if(!getSession()||!getAccount()||document.hidden)return;
    const capabilityOwner=key();
    let supported;try{supported=await isSupported();}catch(_){return;}
    if(!supported||capabilityOwner!==key()||!getSession()||!getAccount())return;
    if(badgePromise)return badgePromise;
    const recent=Date.now()-Math.max(badgeAt,lastInboxSyncAt);
    if((!force&&recent<30000)||(force&&recent<1500))return;
    const snapshot=key();badgeAt=Date.now();
    badgePromise=apiGet('/api/notifications?filter=unread&summary=1').then(data=>{if(snapshot===key())setBadge(data.unread_count);}).catch(()=>{}).finally(()=>{badgePromise=null;});return badgePromise;
  }
  let inlineSecurityPromise=null,inlineSecurityData=null,inlineProfileData=null;
  function setOverviewEmailLabel(text){
    const el=$('accountOverviewEmailStatus');
    if(el)el.textContent=text;
  }
  function inlineStatus(text,tone='error'){
    const box=$('accountSecurityInlineStatus');
    if(!box)return;
    box.textContent=text||'';
    box.dataset.tone=tone;
    box.className=tone==='info'?'task27-status is-info':'error task27-status is-error';
    box.hidden=!text;
  }
  function renderInlineSecurity(data,profile){
    const container=$('accountSecurityInlineBody');
    if(!container||!data)return;
    const valid=(data.sessions||[]).filter(session=>session.valid);
    const currentSessions=valid.filter(s=>s.current);
    const otherSessions=valid.filter(s=>!s.current);
    const sortedSessions=[...currentSessions,...otherSessions];
    const events=Array.isArray(data.events)?data.events:[];
    container.innerHTML=`
      <p class="error task27-status" id="accountSecurityInlineStatus" data-tone="error" role="status" aria-live="polite" hidden></p>
      <div class="account-security-rows">
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>账号名</strong>
            <small id="accountInlineUsernameText">${esc(profile?.username || getAccount()?.username || '-')}</small>
          </div>
          ${profile?.username_editable?'<button class="button-secondary" type="button" data-inline-security-profile>修改账号名</button>':'<span class="meta-line">当前不可自助修改</span>'}
        </div>
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>登录密码状态</strong>
            <small>${data.password_changed_at?`最近修改：${esc(date(data.password_changed_at))}`:'历史修改时间未知，建议定期检查强度（30 天提醒仅作参考）。'}</small>
          </div>
          <button class="button-ghost" type="button" data-inline-focus-password>前往下方修改</button>
        </div>
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>绑定邮箱与验证</strong>
            <small>${data.email?`${esc(data.email)}（已验证）`:'尚未绑定已验证邮箱'}${data.email_test_allowlist_active?' · 当前环境仅允许授权测试收件邮箱':''}</small>
          </div>
          <button class="button-secondary" type="button" data-inline-security-email>${data.email?'更换邮箱':'绑定并验证邮箱'}</button>
        </div>
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>双重验证（2FA）</strong>
            <small>当前方式：${esc(labels[data.mfa_method] || '未开启')}${data.enrollment_enabled&&!data.email?' · 开启邮箱验证需先绑定并验证邮箱':''}</small>
          </div>
          <div class="action-row compact">
            ${data.enrollment_enabled?'<button class="button-secondary" type="button" data-inline-security-mfa="totp">配置验证器</button><button class="button-secondary" type="button" data-inline-security-mfa="email">使用邮箱验证</button>':'<span class="meta-line">暂未开放</span>'}
            ${data.mfa_method!=='none'?'<button class="button-ghost danger-text" type="button" data-inline-security-disable>关闭双重验证</button>':''}
          </div>
        </div>
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>一次性恢复码</strong>
            <small>${data.mfa_method==='totp'?`当前剩余 ${Number(data.recovery_codes_remaining)} 个未使用的恢复码；已有恢复码无法再次查看。`:'开启 TOTP 验证器后将自动生成一次性恢复码。'}</small>
          </div>
          ${data.mfa_method==='totp'?'<button class="button-secondary" type="button" data-inline-security-recovery>重新生成</button>':'<span class="meta-line">需先开启 TOTP</span>'}
        </div>
      </div>
      <div class="account-security-subsection">
        <div class="account-group-head">
          <div>
            <h3>登录设备与活跃会话</h3>
            <p class="meta-line">仅显示可确认的客户端类型与活动时间，不推测未知设备型号。</p>
          </div>
          <div class="action-row compact">
            <button class="button-secondary" type="button" data-inline-revoke-mode="others" ${otherSessions.length?'':'disabled'}>退出其他设备</button>
            <button class="button-ghost danger-text" type="button" data-inline-revoke-mode="all" ${valid.length?'':'disabled'}>退出全部设备</button>
          </div>
        </div>
        <div class="account-session-list">
          ${sortedSessions.map(session=>`<article class="account-session-row${session.current?' is-current':''}">
            <div class="account-session-meta">
              <div class="account-session-title">
                <strong>${esc(session.client || '浏览器会话')}</strong>
                ${session.current?'<span class="status-badge">当前会话</span>':''}
                <span class="meta-line">${session.kind==='android'?'Android 客户端':'Web 浏览器'}</span>
              </div>
              <small>登录：${esc(date(session.created_at))} · 最近活动：${esc(date(session.last_seen_at))}</small>
            </div>
            <button class="button-ghost" type="button" data-inline-revoke-id="${esc(session.id)}" data-kind="${esc(session.kind)}">退出此会话</button>
          </article>`).join('') || '<p class="meta-line">暂无有效登录会话。</p>'}
        </div>
      </div>
      <div class="account-security-subsection">
        <div class="account-group-head">
          <div>
            <h3>最近安全活动</h3>
            <p class="meta-line">密码、邮箱、双重验证与会话撤销记录（仅展示本人账户）。</p>
          </div>
          <button class="button-ghost" type="button" data-inline-forgot-password>账户恢复入口</button>
        </div>
        <ul class="account-security-events">
          ${events.slice(0,12).map(event=>`<li><span>${esc(eventLabels[event.event_type] || '账户安全操作')}</span><time>${esc(date(event.created_at))}</time></li>`).join('') || '<li class="meta-line">暂无安全事件记录</li>'}
        </ul>
      </div>
    `;
    const proxyHost={querySelector:sel=>sel==='[data-task27-status]'?$('accountSecurityInlineStatus'):container.querySelector(sel)};
    const bindInline=(selector,fn)=>{
      container.querySelectorAll(selector).forEach(btn=>btn.addEventListener('click',async()=>{
        if(btn.disabled)return;
        btn.disabled=true;inlineStatus('');
        try{await fn(btn);}
        catch(err){const cancelled=err?.code === 'security_prompt_cancelled';inlineStatus(cancelled?'已取消验证，安全设置未改变。':(err?.message||'操作失败'),cancelled?'info':'error');}
        finally{if(btn.isConnected)btn.disabled=false;}
      }));
    };
    bindInline('[data-inline-focus-password]',()=>{
      const form=$('changeSecretForm');
      form?.scrollIntoView?.({behavior:'smooth',block:'nearest'});
      $('currentSecretInput')?.focus();
    });
    bindInline('[data-inline-forgot-password]',()=>forgotPassword());
    bindInline('[data-inline-security-profile]',async()=>{
      const snapshot=key();
      const latest=await apiGet('/api/account/profile');
      const values=await prompt('修改账号名',[{name:'username',label:'新账号名',autocomplete:'username'}]);
      const grant=await stepup('profile_change');
      const saved=await api('/api/account/profile',{username:values.username,expected_revision:latest.revision,grant});
      if(snapshot===key()){
        inlineProfileData=saved;
        const nameEl=$('accountInlineUsernameText');if(nameEl)nameEl.textContent=saved.username;
        const headerName=$('accountProfileUsername');if(headerName)headerName.textContent=saved.username;
        inlineStatus('账号名已更新，下次登录请使用新账号名。','info');
      }
    });
    bindInline('[data-inline-security-email]',()=>handleEmailChangeFlow(data,proxyHost));
    bindInline('[data-inline-security-mfa]',btn=>handleMfaSetupFlow(data,btn.dataset.inlineSecurityMfa,proxyHost));
    bindInline('[data-inline-security-disable]',async()=>{
      await prompt('确认关闭双重验证',[{name:'confirm',label:'我确认关闭双重验证',type:'checkbox'}],{button:'继续验证'});
      await invalidate(await api('/api/security/mfa/disable',{grant:await stepup('mfa_change')}),'双重验证已关闭，请重新登录');
    });
    bindInline('[data-inline-security-recovery]',async()=>{
      const result=await api('/api/security/recovery/regenerate',{grant:await stepup('recovery_regenerate')});
      await showCodes(result.recovery_codes);
      await loadInlineSecurity({force:true});
    });
    const revokeInline=async payload=>{
      await prompt('确认退出登录会话',[{name:'confirm',label:'我确认退出所选设备',type:'checkbox'}]);
      const result=await api('/api/security/sessions/revoke',{...payload,grant:await stepup('sessions_revoke')});
      if(result.session_invalidated)await invalidate(result,'会话已退出，请重新登录');
      else await loadInlineSecurity({force:true});
    };
    bindInline('[data-inline-revoke-id]',btn=>revokeInline({mode:'single',id:btn.dataset.inlineRevokeId,kind:btn.dataset.kind}));
    bindInline('[data-inline-revoke-mode]',btn=>revokeInline({mode:btn.dataset.inlineRevokeMode}));
  }
  async function loadInlineSecurity({force=false}={}) {
    const container=$('accountSecurityInlineBody');
    if(!getSession()||!getAccount()){
      setOverviewEmailLabel('未登录');
      if(container)container.innerHTML='';
      return null;
    }
    const snapshot=key();
    if(!force && inlineSecurityData && snapshot===owner){
      setOverviewEmailLabel(inlineSecurityData.email?t('global.verified',{email:inlineSecurityData.email}):t('global.notBound'));
      renderInlineSecurity(inlineSecurityData,inlineProfileData);
      return inlineSecurityData;
    }
    if(inlineSecurityPromise && !force)return inlineSecurityPromise;
    setOverviewEmailLabel('读取中…');
    if(container && !inlineSecurityData)container.innerHTML='<p class="meta-line">正在读取账户安全状态…</p>';
    inlineSecurityPromise=(async()=>{
      const supported=await isSupported();
      if(snapshot!==key())return null;
      if(!supported){
        setOverviewEmailLabel('基础模式');
        if(container)container.innerHTML='<p class="meta-line">当前运行环境仅启用基础密码管理，可使用下方表单修改密码。</p>';
        return null;
      }
      const [overviewRes,profileRes]=await Promise.allSettled([apiGet('/api/security/overview'),apiGet('/api/account/profile')]);
      if(snapshot!==key())return null;
      if(overviewRes.status==='rejected')throw overviewRes.reason;
      inlineSecurityData=overviewRes.value;
      inlineProfileData=profileRes.status==='fulfilled'?profileRes.value:null;
      setOverviewEmailLabel(inlineSecurityData.email?t('global.verified',{email:inlineSecurityData.email}):t('global.notBound'));
      renderInlineSecurity(inlineSecurityData,inlineProfileData);
      return inlineSecurityData;
    })().catch(error=>{
      if(snapshot===key()){
        setOverviewEmailLabel('读取失败');
        if(container)container.innerHTML=`<p class="error">${esc(error?.message||'无法读取账户安全概览，请稍后重试。')}</p><button class="button-secondary" type="button" id="retryInlineSecurityBtn">重新加载安全状态</button>`;
        $('retryInlineSecurityBtn')?.addEventListener('click',()=>{void loadInlineSecurity({force:true});});
      }
      return null;
    }).finally(()=>{inlineSecurityPromise=null;});
    return inlineSecurityPromise;
  }
  function updateAccount(){const current=key();if(current!==owner){owner=current;badgeAt=0;lastInboxSyncAt=0;selectedKey='';inboxState=null;inboxOffline=false;inboxCache.clear();inboxPendingReadKeys=new Set();prefsState=null;prefsPromise=null;mailState=null;backupPrecheckState=null;privacyState=null;privacyPreviewState=null;privacyRequestsState=null;inlineSecurityData=null;inlineProfileData=null;inlineSecurityPromise=null;setBadge(0);setOverviewEmailLabel(getSession()&&getAccount()?'读取中…':'未登录');for(const id of ['task27Security','task27Inbox','task27Mail','task27Prompt','task27Secrets','task29BackupModal','task30PrivacyModal'])if($(id))closeModal(id,true);}
    void isSupported().then(supported=>{if(current!==key())return;const authenticated=Boolean(getSession()&&getAccount());$('notificationBellBtn')?.classList.toggle('hidden',!authenticated||!supported);$('securityCenterMenuBtn')?.classList.toggle('hidden',!authenticated||!supported);$('openSecurityCenterBtn')?.classList.toggle('hidden',!supported);$('accountBackupOpen')?.classList.toggle('hidden',!authenticated);$('accountPrivacyOpen')?.classList.toggle('hidden',!authenticated);$('finOpenBackupBtn')?.classList.toggle('hidden',!authenticated);$('task27MailOpenBtn')?.classList.toggle('hidden',!getAccount()?.is_admin||!supported||policyConfig?.mail_center_integrated===true);$('forgotPasswordBtn')?.classList.toggle('hidden',!supported);$('adminNewSecretInput')?.closest('.admin-secret-field')?.classList.toggle('hidden',supported);$('adminNewSecretInput')?.closest('.admin-secret-field')?.setAttribute('aria-hidden',String(supported));$('generateAdminSecretBtn')?.classList.toggle('hidden',supported);if($('generateAdminSecretBtn'))$('generateAdminSecretBtn').disabled=supported;if(authenticated&&supported)void refreshBadge();if(authenticated&&!$('accountModal')?.classList.contains('hidden'))void loadInlineSecurity();}).catch(()=>{});}
  async function policies(){if(!policyConfig){const response=await fetch('/api/policies',{cache:'no-store'});if(response.status===404){policyConfig={legacy:true,versions:POLICY_VERSIONS,security_center_ready:false};return policyConfig;}if(!response.ok)throw new Error('无法读取当前政策版本，请稍后重试');policyConfig=await response.json();}return policyConfig;}
  async function isSupported(){return (await policies()).security_center_ready===true;}
  async function registrationConsent(){if(!$('registerTermsConsent')?.checked)throw new Error('请主动勾选同意使用条款');return {terms_accepted:true,policy_versions:(await policies()).versions};}
  async function reaccept(){if(consentPromise)return consentPromise;consentPromise=(async()=>{const config=await policies();await prompt('确认更新后的政策',[{name:'terms_accepted',label:'我已阅读并同意当前使用条款，并已获提供隐私政策及安全与隐私说明。',type:'checkbox'}],{content:'<p><a href="/terms" target="_blank" rel="noopener">使用条款</a> · <a href="/privacy" target="_blank" rel="noopener">隐私政策</a> · <a href="/security-privacy" target="_blank" rel="noopener">安全与隐私</a></p>'});await api('/api/policies/accept',{terms_accepted:true,policy_versions:config.versions});})().finally(()=>{consentPromise=null;});return consentPromise;}
  async function forgotPassword(){
    const node=modal('task27Recovery','找回密码与账户恢复');body(node).innerHTML='<p>普通密码重置保留已有双重验证。若同时丢失所有恢复方式，请联系 support@thewyj.uk。</p><button type="button" data-forgot-password>重置密码</button><button type="button" data-lost-mfa>丢失验证器：独立恢复</button>';status(node,'');openModal('task27Recovery');
    bind(node,'[data-forgot-password]',async()=>{
      const values=await prompt('申请重置密码',[{name:'username',label:'用户名',autocomplete:'username'},{name:'email',label:'绑定的已验证邮箱',type:'email',autocomplete:'email'}],{
        content:'<label>恢复方式 <select name="method" id="task27ResetMethod"><option value="email">已验证邮箱</option><option value="totp">TOTP 验证器</option><option value="recovery">一次性恢复码</option></select></label><p class="task27-note">选择“已验证邮箱”时必须填写与该用户名绑定的邮箱；仅当信息完全匹配且满足发送条件时才会尝试发信，响应不泄露账户状态。</p>',
        onMount:panel=>{
          const select=panel.querySelector('#task27ResetMethod'),emailInput=panel.querySelector('[name="email"]'),emailWrap=emailInput?.closest('label');
          const sync=()=>{const byEmail=(select?.value||'email')==='email';if(emailInput){emailInput.required=byEmail;if(!byEmail)emailInput.value='';}if(emailWrap)emailWrap.hidden=!byEmail;};
          select?.addEventListener('change',sync);sync();
        }
      });
      const method=values.method || 'email';
      const start=await publicApi('/api/security/password/request',{username:values.username,email:method==='email'?(values.email||''):'',method});
      const result=await prompt('验证并设置新密码',[{name:'code',label:method==='email'?'六位邮件验证码':method==='totp'?'六位 TOTP 验证码':'一次性恢复码',autocomplete:'one-time-code'},{name:'new_secret',label:'新密码',type:'password',autocomplete:'new-password'},{name:'confirm_secret',label:'再次输入新密码',type:'password',autocomplete:'new-password'}],{message:start.message});
      await publicApi('/api/security/password/reset',{challenge:start.challenge,...result});status(node,'密码已重置，原双重验证保留。请关闭此窗口并重新登录。','info');
    });
    bind(node,'[data-lost-mfa]',async()=>{const values=await prompt('独立恢复双重验证',[{name:'username',label:'用户名'},{name:'password',label:'当前密码',type:'password',autocomplete:'current-password'}],{message:'此流程需要当前密码及一个未使用的恢复码，成功后关闭原验证器并撤销全部旧会话。'});const start=await publicApi('/api/security/mfa/recover/request',values);const code=(await prompt('验证一次性恢复码',[{name:'code',label:'恢复码',autocomplete:'one-time-code'}])).code;await publicApi('/api/security/mfa/recover/confirm',{challenge:start.challenge,code});status(node,'双重验证已通过独立程序恢复。请重新登录并重新配置。');});
  }
  async function openMail(){
    if((await policies()).mail_center_integrated){
      const tab=document.querySelector('[data-admin-view="adminEmailView"]');
      if(!tab||!policyConfig.mail_center_ready)throw new Error('邮件中心尚未就绪，请稍后重试');
      tab.click();return;
    }
    const node=modal('task27Mail','服务邮件管理');openModal('task27Mail');body(node).textContent='正在读取发送记录…';status(node,'');
    try{mailState=await apiGet('/api/admin/email/drafts');await renderMail(node);}catch(error){status(node,error.message);}
  }
  async function renderMail(node){
    body(node).innerHTML=`<p>发件：${esc(mailState.from)} · 回复：${esc(mailState.reply_to)}</p><p>仅向已验证邮箱发送必要的服务通信，每次最多 20 个账户。发送状态不代表抵达收件箱。当前没有站内入站邮件读取功能。</p><form class="stack-form" id="task27MailForm"><label class="field-label"><span>搜索已验证邮箱的用户</span><input id="task27MailSearch" type="search" maxlength="40"></label><button type="button" data-mail-search>搜索用户</button><div class="task27-mail-recipients" id="task27MailRecipients"></div><label class="field-label"><span>主题</span><input name="subject" maxlength="120" required></label><label class="field-label"><span>正文（纯文本）</span><textarea name="body" maxlength="4000" required></textarea></label><button class="primary" type="submit">保存草稿</button></form><h3>草稿与发送记录</h3><div class="task27-mail-records">${mailState.drafts.map(draft=>`<article><h4>${esc(draft.subject)}</h4><p>${esc(mailLabels[draft.status])} · ${draft.recipient_ids.length} 个收件用户</p><p>通信编号：${esc(draft.thread_id)}</p><div>${mailState.jobs.filter(job=>job.draft_id===draft.id).map(job=>`<p>${esc(mailLabels[job.status])} · 尝试 ${job.attempts}/3${job.error_code?' · '+esc(job.error_code):''}</p>`).join('')}</div>${draft.status==='draft'||draft.status==='partial'?`<button type="button" data-mail-preview="${esc(draft.id)}">预览${draft.status==='partial'?'与受控重试':'并发送'}</button>`:''}</article>`).join('') || '<p>暂无草稿或发送记录。</p>'}</div>`;
    bind(node,'[data-mail-search]',async()=>{const result=await apiGet(`/api/admin/email/recipients?q=${encodeURIComponent($('task27MailSearch').value)}`);$('task27MailRecipients').innerHTML=result.recipients.map(user=>`<label class="admin-checkbox"><input type="checkbox" value="${esc(user.id)}">${esc(user.username)}</label>`).join('')||'<p>没有符合条件的已验证邮箱账户。</p>';});
    $('task27MailForm').addEventListener('submit',async event=>{event.preventDefault();const button=event.submitter;button.disabled=true;try{const form=new FormData(event.currentTarget);await api('/api/admin/email/drafts',{subject:form.get('subject'),body:form.get('body'),recipient_ids:[...$('task27MailRecipients').querySelectorAll('input:checked')].map(input=>input.value)});await openMail();}catch(error){status(node,error.message);}finally{button.disabled=false;}});
    bind(node,'[data-mail-preview]',async button=>{const preview=await api('/api/admin/email/preview',{id:button.dataset.mailPreview});const draft=preview.draft;await prompt(draft.status==='partial'?'确认受控重试':'确认发送服务邮件',[{name:'confirm',label:`确认向 ${preview.recipients.length} 个已验证邮箱发送`,type:'checkbox'}],{message:'已接受、排队或结果未知的投递不会重复发送。失败投递至少等待一分钟，最多尝试三次。',content:`<article><h3>${esc(draft.subject)}</h3><p>${preview.recipients.map(r=>esc(r.username+' · '+r.email_masked)).join('<br>')}</p><p class="task27-message-body">${esc(draft.body)}</p></article>`,button:'继续身份验证'});await api('/api/admin/email/send',{id:draft.id,revision:draft.revision,preview:preview.preview,confirm:true,retry:draft.status==='partial',grant:await stepup(`email_send:${draft.id}:${draft.revision}`)});await openMail();});
  }
  const privacyStatusLabels={
    requested:'已预览待确认',
    verified:'身份已核验',
    access_revoked:'主访问已立即撤销',
    cleanup_pending:'正在异步安全清理',
    completed:'已完成安全删除',
    retry_pending:'访问已禁用 · R2 清理待重试',
    partially_completed:'部分清理（含法定/安全保留例外）',
    blocked_by_retention:'受保留例外保护（已按规则保留）',
    failed:'清理失败',
    cancelled:'已取消',
  };
  const privacyCountSummary=(counts={})=>Object.entries(counts).filter(([k])=>k!=='total_items').map(([k,v])=>`${k}: ${v}`).join(' · ');
  async function loadPrivacyData() {
    const [overview,requests]=await Promise.all([apiGet('/api/privacy/v1/overview'),apiGet('/api/privacy/v1/requests')]);
    privacyState=overview;privacyRequestsState=requests;
    return overview;
  }
  async function openPrivacyCenter(initialTab='') {
    if(initialTab)privacyTab=initialTab;
    const snapshot=key(),node=modal('task30PrivacyModal','隐私与数据管理');
    privacyPreviewState=null;
    body(node).innerHTML='<p class="task27-note">正在读取当前账户的数据目录、授权状态与删除记录…</p>';
    status(node,'');
    openModal('task30PrivacyModal');
    try {
      await loadPrivacyData();
      if(snapshot!==key())return;
      renderPrivacyCenter(node);
    } catch(error) {
      status(node,error?.message||'无法读取隐私与数据管理信息');
    }
  }
  function renderPrivacyCenter(node) {
    if(!privacyState)return;
    const tabs=[
      ['data','我的数据'],
      ['consents','授权和同意'],
      ['erasure','删除我的数据'],
      ['requests','数据请求记录'],
    ];
    const navHtml=`<div class="sc-privacy-tabs" role="tablist" aria-label="隐私与数据管理功能分组">${tabs.map(([id,label])=>`<button type="button" role="tab" aria-selected="${privacyTab===id?'true':'false'}" class="sc-privacy-tab ${privacyTab===id?'is-active':''}" data-privacy-tab="${id}">${esc(label)}</button>`).join('')}</div>`;
    let panelHtml='';
    if(privacyTab==='data') {
      panelHtml=`<div class="sc-privacy-banner"><p>基线政策版本：<strong>${esc(privacyState.policy_version)}</strong> · 账号：<strong>${esc(privacyState.account?.username||'')}</strong>（仅展示本人账号数据，严格隔离）。</p>${privacyState.last_cleanup_run?`<p class="task27-note">最近定期保留清理：${esc(privacyState.last_cleanup_run.status)} · 完成于 ${esc(date(privacyState.last_cleanup_run.finished_at||privacyState.last_cleanup_run.started_at))}</p>`:''}</div>
        <div class="sc-privacy-grid">${(privacyState.categories||[]).map(cat=>`<article class="sc-privacy-card" data-privacy-category="${esc(cat.key)}">
          <div class="sc-privacy-card-head"><h3>${esc(cat.title)}</h3><span class="sc-privacy-pill">${esc(cat.retention_badge||'按规则保留')}</span></div>
          <p>${esc(cat.summary)}</p>
          <p class="task27-note"><strong>存储位置：</strong>${esc(cat.residency_label)}</p>
          <p class="task27-note"><strong>云端计数：</strong>${Number(cat.cloud_counts?.total_items||0)} 项（${esc(privacyCountSummary(cat.cloud_counts)||'0 项')}）</p>
          <p class="task27-note"><strong>留存策略：</strong>${esc(cat.retention_policy)}</p>
          ${cat.erasure_generation?`<p class="task27-note">已执行安全删除代际：v${Number(cat.erasure_generation)}（${esc(date(cat.last_erasure_at))}）</p>`:''}
          ${cat.active_request?`<p class="sc-privacy-active-tag">存在进行中/待处理请求：${esc(privacyStatusLabels[cat.active_request.status]||cat.active_request.status)}</p>`:''}
          ${(cat.retention_exceptions||[]).length?`<p class="task27-note"><strong>留存例外：</strong>${cat.retention_exceptions.map(e=>esc(e.label)).join('、')}</p>`:''}
          <div class="action-row">${cat.can_export_via_task29?'<button type="button" class="button-secondary" data-privacy-open-backup>用 Task29 导出备份</button>':''}<button type="button" class="button-secondary" data-privacy-goto-erase="${esc(cat.key)}">前往删除此类别</button></div>
        </article>`).join('')}</div>`;
    } else if(privacyTab==='consents') {
      const consents=privacyState.consents||[];
      const deviceDisclosures=privacyState.device_permissions_disclosure||[];
      const essential=privacyState.essential_processing||[];
      panelHtml=`<section class="sc-privacy-section"><h3>可选授权与同意（可随时在网页撤回）</h3>
        <div class="sc-privacy-list">${consents.map(c=>`<article class="sc-privacy-card" data-consent-card="${esc(c.key)}">
          <div class="sc-privacy-card-head"><h4>${esc(c.title)}</h4><span class="sc-privacy-pill ${c.granted?'is-on':'is-off'}">${c.granted?'已启用/有效':'已撤回/未启用'}</span></div>
          <p>${esc(c.description)}</p>
          <p class="task27-note"><strong>撤回效果：</strong>${esc(c.revoke_effect)}</p>
          ${c.key==='active_shares_and_grants'?`<p class="task27-note">当前有效数量：临时分享 ${Number(c.active_temporary_shares||0)} · 私有文件分享 ${Number(c.active_file_shares||0)} · 上传会话 ${Number(c.active_upload_sessions||0)}</p>`:''}
          ${c.requires_os_action?`<p class="sc-privacy-warn-inline"><strong>设备权限边界：</strong>${esc(c.os_action_notice)}</p>`:''}
          <div class="action-row">
            ${c.key==='active_shares_and_grants'?`<button type="button" data-privacy-consent="${esc(c.key)}" data-next-granted="false" ${Number(c.total_active_grants||0)>0?'':'disabled'}>一键撤销全部有效分享与下载授权</button>`:
              `<button type="button" data-privacy-consent="${esc(c.key)}" data-next-granted="${c.granted?'false':'true'}">${c.granted?'立即撤回此授权':'开启此可选授权'}</button>`}
          </div>
        </article>`).join('')}</div></section>
        <section class="sc-privacy-section"><h3>Android 系统与本机设备权限（不能由网页远程修改）</h3>
        <div class="sc-privacy-list">${deviceDisclosures.map(d=>`<article class="sc-privacy-card">
          <div class="sc-privacy-card-head"><h4>${esc(d.title)}</h4><span class="sc-privacy-pill">${esc(d.platform)}</span></div>
          <p class="task27-note">${esc(d.how_to_revoke||d.note||'')}</p>
        </article>`).join('')}</div></section>
        <section class="sc-privacy-section"><h3>账户运行必需处理与底层边界</h3>
        <div class="sc-privacy-list">${essential.map(e=>`<article class="sc-privacy-card">
          <h4>${esc(e.title)}</h4><p class="task27-note"><strong>依据：</strong>${esc(e.basis)}</p><p>${esc(e.description)}</p>
        </article>`).join('')}</div></section>`;
    } else if(privacyTab==='erasure') {
      const cats=privacyState.categories||[];
      const prev=privacyPreviewState;
      panelHtml=`<section class="sc-privacy-section"><h3>选择要安全删除的数据范围</h3>
        <p class="task27-note">安全删除会先立即切断主业务读取与分享下载入口，再执行异步清理。财务与云端通知彻底清除后将写入永久防复活墓碑，旧设备或旧加密备份不可再次复活。</p>
        <div class="sc-privacy-erase-options">
          <label class="admin-checkbox"><input type="radio" name="privacyEraseScope" value="category" ${!prev||prev.scope_type==='category'?'checked':''}> 按数据类别删除（保留账号登录态，未选类别不受影响）</label>
          <label class="admin-checkbox"><input type="radio" name="privacyEraseScope" value="account" ${prev?.scope_type==='account'?'checked':''}> 永久注销账户并擦除全部可删关联数据</label>
        </div>
        <div class="sc-privacy-cat-checks" id="privacyCategoryCheckboxes">${cats.map(cat=>`<label class="admin-checkbox"><input type="checkbox" value="${esc(cat.key)}" ${prev?.categories?.includes(cat.key)?'checked':''}> <span><strong>${esc(cat.title)}</strong>（云端 ${Number(cat.cloud_counts?.total_items||0)} 项）</span></label>`).join('')}</div>
        <div class="action-row"><button type="button" class="primary" data-privacy-preview>第 1 步：生成删除影响预检报告</button><button type="button" class="button-secondary" data-privacy-open-backup>删除前用 Task29 导出加密备份</button></div>
        ${prev?`<div class="sc-privacy-preview-box" id="privacyPreviewBox">
          <h4>不可逆安全删除影响预检报告</h4>
          <p class="danger-note">此操作不可撤销！请核实影响范围后再通过身份核验提交。</p>
          <p><strong>范围：</strong>${esc(prev.categories.join(', '))} · <strong>待清理 R2 对象：</strong>${Number(prev.r2_objects_count||0)} 个 · <strong>分片上传：</strong>${Number(prev.multipart_uploads_count||0)} 个</p>
          ${prev.admin_protected?'<p class="sc-privacy-warn-inline">管理员角色保护：此账号持有管理员权限，禁止通过自助注销接口直接删除账户。</p>':''}
          ${(prev.impact_summary||[]).map(i=>`<p class="task27-note">· <strong>${esc(i.title)}：</strong>${esc(i.immediate_effect)}</p>`).join('')}
          ${(prev.retention_exceptions||[]).length?`<div class="sc-privacy-warn-inline"><strong>明确留存例外说明：</strong><ul>${prev.retention_exceptions.map(e=>`<li>${esc(e.label)}：${esc(e.user_facing_reason)}</li>`).join('')}</ul></div>`:''}
          <label class="field-label"><span>输入准确确认口令：<code>${esc(prev.required_confirmation)}</code></span><input id="privacyConfirmInput" type="text" maxlength="80" placeholder="${esc(prev.required_confirmation)}" autocomplete="off"></label>
          ${prev.ds_wallet_acknowledgement_required?`<p class="danger-note" id="dsErasureWalletNotice">注销后将无法登录 DS，余额无法继续使用，也不会自动退款。实付余额及未结资金事项会保留，可联系 support@thewyj.uk 核对。</p>
          <label class="admin-checkbox"><input type="checkbox" id="dsErasureWalletAcknowledgement" aria-describedby="dsErasureWalletNotice"> 我已了解 DS 注销后的余额处理方式</label>`:''}
          <div class="action-row"><button type="button" class="primary" data-privacy-commit>第 2 步：完成身份验证并不可逆删除</button><button type="button" class="button-secondary" data-privacy-cancel-preview>取消此次删除请求</button></div>
        </div>`:''}
      </section>`;
    } else if(privacyTab==='requests') {
      const reqs=privacyRequestsState?.requests||privacyState.recent_requests||[];
      const exports=privacyRequestsState?.exports||[];
      panelHtml=`<section class="sc-privacy-section">
        <div class="action-row"><button type="button" class="button-secondary" data-privacy-refresh>刷新最新处理进度与结果报告</button></div>
        <h3>删除与授权撤销请求记录</h3>
        <div class="sc-privacy-list">${reqs.map(r=>`<article class="sc-privacy-card" data-privacy-req="${esc(r.id)}">
          <div class="sc-privacy-card-head"><strong>${esc(r.request_type==='consent_revocation'?'同意/授权撤回':r.request_type==='account_erasure'?'账户注销与全量清除':'分类安全删除')}</strong><span class="sc-privacy-pill ${r.status==='completed'?'is-on':r.status==='retry_pending'||r.status==='failed'?'is-warn':''}">${esc(privacyStatusLabels[r.status]||r.status)}</span></div>
          <p class="task27-note">请求编号：<code>${esc(r.id)}</code> · 类别：${esc((r.categories||[]).join(', '))}</p>
          <p class="task27-note">提交时间：${esc(date(r.created_at))}${r.access_revoked_at?` · 访问失效：${esc(date(r.access_revoked_at))}`:''}${r.completed_at?` · 完成时间：${esc(date(r.completed_at))}`:''}</p>
          ${r.error_message?`<p class="sc-privacy-warn-inline">${esc(r.error_message)}</p>`:''}
          ${(r.exceptions||[]).length?`<p class="task27-note">留存例外说明：${r.exceptions.map(e=>esc(e.label)).join('、')}</p>`:''}
          <div class="action-row">
            <button type="button" class="button-secondary" data-privacy-detail="${esc(r.id)}">查看可核验结果详情</button>
            ${r.status==='retry_pending'?`<button type="button" class="primary" data-privacy-retry="${esc(r.id)}">立即重试清理待完成项</button>`:''}
          </div>
          <div class="sc-privacy-detail-slot" data-privacy-detail-slot="${esc(r.id)}" hidden></div>
        </article>`).join('')||'<p class="task27-note">暂无隐私删除或授权撤销记录。</p>'}</div>
        <h3>我的数据导出记录（Task29）</h3>
        <div class="sc-privacy-list">${exports.map(ex=>`<article class="sc-privacy-card">
          <p><strong>${esc(String(ex.format||'').toUpperCase())} 导出</strong> · <code>${esc(ex.id)}</code> · ${esc(date(ex.created_at))}</p>
          <p class="task27-note">导出范围：${esc((ex.scopes||[]).join(', '))}</p>
        </article>`).join('')||'<p class="task27-note">暂无加密备份或结构化导出历史。</p>'}</div>
      </section>`;
    }
    body(node).innerHTML=`${navHtml}<div class="sc-privacy-panel">${panelHtml}</div>`;
    bind(node,'[data-privacy-tab]',async b=>{privacyTab=b.dataset.privacyTab||'data';renderPrivacyCenter(node);});
    bind(node,'[data-privacy-open-backup]',()=>{closeModal('task30PrivacyModal',true);void openBackupCenter();});
    bind(node,'[data-privacy-goto-erase]',b=>{privacyTab='erasure';privacyPreviewState={scope_type:'category',categories:[b.dataset.privacyGotoErase],required_confirmation:`DELETE ${String(b.dataset.privacyGotoErase||'').toUpperCase()}`,stepup_scope:'privacy_data_delete',impact_summary:[],retention_exceptions:[]};renderPrivacyCenter(node);const cb=node.querySelector(`#privacyCategoryCheckboxes input[value="${CSS.escape(b.dataset.privacyGotoErase||'')}"]`);if(cb)cb.checked=true;});
    bind(node,'[data-privacy-consent]',async b=>{
      const consentKey=b.dataset.privacyConsent,nextGranted=b.dataset.nextGranted==='true';
      if(!nextGranted){await prompt('确认撤回可选授权',[{name:'confirm',label:'我理解撤回后将立即停止对应云端处理或废除有效分享链接',type:'checkbox'}],{button:'确认撤回'});}
      await api('/api/privacy/v1/consents',{consent_key:consentKey,granted:nextGranted});
      if(consentKey==='active_shares_and_grants'&&!nextGranted) await onRoomsErased(true);
      await loadPrivacyData();
      renderPrivacyCenter(node);
      status(node,nextGranted?'已重新开启可选授权。':'授权已撤回并在服务端立即生效（若涉及 Android 系统权限请在手机设置中确认）。','info');
    });
    const scopeRadios=node.querySelectorAll('input[name="privacyEraseScope"]');
    scopeRadios.forEach(r=>r.addEventListener('change',()=>{
      const isAcc=node.querySelector('input[name="privacyEraseScope"]:checked')?.value==='account';
      const boxWrap=$('privacyCategoryCheckboxes');
      if(boxWrap)boxWrap.querySelectorAll('input').forEach(cb=>{cb.disabled=isAcc;if(isAcc)cb.checked=true;});
    }));
    bind(node,'[data-privacy-preview]',async()=>{
      const scopeType=node.querySelector('input[name="privacyEraseScope"]:checked')?.value||'category';
      const checked=[...node.querySelectorAll('#privacyCategoryCheckboxes input:checked')].map(i=>i.value);
      const res=await api('/api/privacy/v1/erasure/preview',{scope_type:scopeType,categories:scopeType==='account'?['account_security']:checked});
      privacyPreviewState=res.preview;
      renderPrivacyCenter(node);
      status(node,'已生成不可逆删除影响预检报告，请在核对范围与例外后确认执行。','info');
    });
    bind(node,'[data-privacy-cancel-preview]',async()=>{
      if(!privacyPreviewState?.request_id)return;
      await api('/api/privacy/v1/erasure/cancel',{request_id:privacyPreviewState.request_id});
      privacyPreviewState=null;
      await loadPrivacyData();
      renderPrivacyCenter(node);
      status(node,'已取消该删除预览请求，业务数据保持原样。','info');
    });
    bind(node,'[data-privacy-commit]',async()=>{
      if(!privacyPreviewState)return;
      const conf=$('privacyConfirmInput')?.value?.trim()||'';
      if(conf!==privacyPreviewState.required_confirmation)throw new Error(`请准确输入确认口令：${privacyPreviewState.required_confirmation}`);
      const walletAck=$('dsErasureWalletAcknowledgement');
      if(walletAck && !walletAck.checked){walletAck.focus();throw new Error('请确认已了解 DS 注销后的余额处理方式');}
      const grant=await stepup(privacyPreviewState.stepup_scope||'privacy_data_delete');
      const res=await api('/api/privacy/v1/erasure/commit',{
        scope_type:privacyPreviewState.scope_type,
        categories:privacyPreviewState.categories,
        preview_request_id:privacyPreviewState.request_id||'',
        confirmation_text:conf,
        ...(walletAck?.checked?{ds_wallet_acknowledged:true}:{}),
        idempotency_key:`ui-${crypto.randomUUID()}`,
        grant,
      });
      if(!res.account_deleted&&privacyPreviewState.categories?.includes('temporary')) await onRoomsErased(false);
      privacyPreviewState=null;
      if(res.account_deleted){
        await invalidate(res,'账户已安全注销并撤销所有登录会话，关联数据清理已启动。');
        return;
      }
      privacyTab='requests';
      await loadPrivacyData();
      renderPrivacyCenter(node);
      status(node,`删除请求已提交，当前状态：${privacyStatusLabels[res.request?.status]||res.request?.status}`,'info');
    });
    bind(node,'[data-privacy-refresh]',async()=>{await loadPrivacyData();renderPrivacyCenter(node);});
    bind(node,'[data-privacy-retry]',async b=>{
      const res=await api('/api/privacy/v1/erasure/retry',{request_id:b.dataset.privacyRetry});
      await loadPrivacyData();
      renderPrivacyCenter(node);
      status(node,`重试完成，状态：${privacyStatusLabels[res.request?.status]||res.request?.status}`,'info');
    });
    bind(node,'[data-privacy-detail]',async b=>{
      const id=b.dataset.privacyDetail;
      const slot=node.querySelector(`[data-privacy-detail-slot="${CSS.escape(id)}"]`);
      if(!slot)return;
      const detail=await apiGet(`/api/privacy/v1/requests/detail?request_id=${encodeURIComponent(id)}`);
      slot.innerHTML=`<pre class="sc-privacy-json">${esc(JSON.stringify({status:detail.request?.status,result:detail.request?.result,tasks:detail.tasks,audit:detail.audit_trail},null,2))}</pre>`;
      slot.hidden=false;
    });
  }
  $('notificationBellBtn')?.addEventListener('click',()=>void openInbox());
  wirePasswordVisibility($('secretInput'));wireNewPasswordField($('registerSecretInput'));wirePasswordVisibility($('registerConfirmInput'));wireNewPasswordField($('newSecretInput'));
  $('securityCenterMenuBtn')?.addEventListener('click',()=>void openSecurity());$('openSecurityCenterBtn')?.addEventListener('click',()=>void openSecurity());
  $('accountBackupOpen')?.addEventListener('click',()=>void openBackupCenter());$('finOpenBackupBtn')?.addEventListener('click',()=>void openBackupCenter());
  $('accountPrivacyOpen')?.addEventListener('click',()=>void openPrivacyCenter());
  $('forgotPasswordBtn')?.addEventListener('click',()=>void forgotPassword());$('task27MailOpenBtn')?.addEventListener('click',()=>void openMail());
  $('accountPrefsOpenInboxBtn')?.addEventListener('click',()=>void openInbox());
  window.addEventListener('focus',()=>void refreshBadge(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshBadge(true);});window.setInterval(()=>void refreshBadge(),60000);
  updateCopyrightYear();
  return {stepup,completeLogin,openSecurity,loadInlineSecurity,loadNotificationPreferences,onOutboxSynced,openBackupCenter,openPrivacyCenter,openInbox,cachedNotifications,updateAccount,registrationConsent,reaccept,forgotPassword,openMail,refreshBadge,isSupported};
}

// Private moderation receipts stay in the account security surface.
const restrictionEndpoint='/api/account/restrictions';
const restrictionTime=value=>formatDateTime(new Date(value), {dateStyle:'medium',timeStyle:'long',hourCycle:'h23'});

export async function loadRestrictions({root,api,apiGet,escapeHtml:e,valid}){
  root.textContent=t('moderation.reading');
  try{
    const {cases}=await apiGet(restrictionEndpoint);
    if(!valid())return;
    root.innerHTML=cases.map((c,i)=>{
      const active=c.state==='active'&&c.until_ms>Date.now();
      const label=t(active?'moderation.limited':c.state==='released'?'moderation.released':'moderation.expired');
      return `<article><strong>${label} · ${e(c.reason)}</strong>
        <p>${restrictionTime(c.starts)} — ${restrictionTime(c.until_ms)}</p>
        ${c.appeal?'<p>'+e(t('moderation.appeal'))+' · '+e(c.appeal)+'</p><p>'+(c.reply?e(t('moderation.response'))+' · '+e(c.reply):e(t('moderation.waiting')))+'</p>':
        `<form data-case="${i}"><label>${e(t('moderation.private'))}<textarea name="message" maxlength="800" rows="3" required></textarea></label>
          <button type="submit">${e(t('moderation.send'))}</button><p role="status"></p></form>`}</article>`;
    }).join('')||'<p>'+e(t('moderation.empty'))+'</p>';
    for(const form of root.querySelectorAll('form'))form.addEventListener('submit',async event=>{
      event.preventDefault();
      const {id,revision}=cases[Number(form.dataset.case)];
      const status=form.querySelector('[role=status]'),button=form.querySelector('button');
      if(!valid()||button.disabled)return;
      button.disabled=true;
      status.textContent=t('moderation.sending');
      try{
        await api(restrictionEndpoint,{op:'appeal',id,revision,message:form.elements.message.value.trim()});
        if(valid())await loadRestrictions({root,api,apiGet,escapeHtml:e,valid});
      }catch(error){button.disabled=false;status.textContent=error.message}
    });
  }catch(error){if(valid())root.textContent=error.message}
}
