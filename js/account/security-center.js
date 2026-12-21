import {
  ui, privacyField, dataText,
} from "./security-copy.js?release=20261221-aeris-v70-accounts";
export {
  securityCopy, privacyGlossary, privacyField, dataUICopy,
} from "./security-copy.js?release=20261221-aeris-v70-accounts";
import {
  BACKUP_FORMAT, BACKUP_MAX_BYTES, clientEncryptEnvelope, clientDecryptContainer,
  triggerBrowserDownload,
} from "./backup-envelope.js?release=20261221-aeris-v70-accounts";
import { escapeHtml as esc } from "../core/html.js?release=20261221-aeris-v70-accounts";
import { t } from '../core/i18n.js?release=20261221-aeris-v70-accounts';
import { inboxCopy } from './event-copy.js?release=20261221-aeris-v70-accounts';
import { displayLanguage, formatDateTime } from '../core/locale.js?release=20261221-aeris-v70-accounts';

import { updateCopyrightYear } from './policy-page.js?release=20261221-aeris-v70-accounts';
import { POLICY_VERSIONS } from './policy-version.js?release=20261221-aeris-v70-accounts';
import { wireNewPasswordField,wirePasswordVisibility } from './password-fields.js?release=20261221-aeris-v70-accounts';
import { attachSwipeActions, prefersReducedMotion } from '../core/motion.js?release=20261221-aeris-v70-accounts';

const date=value=>value && Number.isFinite(Date.parse(value)) ? formatDateTime(new Date(value),{dateStyle:'short',timeStyle:'medium'}) : ui('security.noRecord');
const labels={get none(){return ui('security.off')},get email(){return ui('security.email')},get totp(){return ui('security.totp')}};
const eventLabels={get password_changed(){return ui('security.passwordChanged')},get password_reset(){return ui('security.passwordReset')},get password_recovered(){return ui('security.recovered')},get email_changed(){return ui('security.emailChanged')},get mfa_enabled(){return ui('security.enabled')},get mfa_disabled(){return ui('security.disabled')},get mfa_changed(){return ui('security.methodChanged')},get mfa_recovered(){return ui('security.mfaRecovered')},get recovery_used(){return ui('security.used')},get recovery_regenerated(){return ui('security.regenerated')},get session_revoked(){return ui('security.revoked')},get refresh_reuse(){return ui('security.reuse')}};
const mailLabels={get draft(){return ui('security.draft')},get sending(){return ui('security.sending')},get sent(){return ui('security.sent')},get partial(){return ui('security.partial')},get accepted(){return ui('security.accepted')},get queued(){return ui('security.queued')},get provider_delivered(){return ui('security.delivered')},get failed(){return ui('security.failed')},get rejected(){return ui('security.rejected')},get unknown(){return ui('security.unknown')},get pending(){return ui('security.pending')}};

import { mountConsent } from "./support.js?release=20261221-aeris-v70-accounts";

export function ownerBoundRequest(request,getOwner) {
  const changed=()=>{const error=new Error(ui('security.owner'));error.code='account_changed';return error;};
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
  onLearningErased=()=>{},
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
  let inboxSwipe, archiving=new Set();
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
        node.innerHTML=`<section class="${panelCls}" role="dialog" aria-modal="true" aria-labelledby="${id}Title"><button class="modal-close" type="button" data-task27-close aria-label="${esc(ui('common.close'))}">×</button><h2 id="${id}Title">${esc(title)}</h2><p class="error task27-status" data-task27-status data-tone="error" role="status" aria-live="polite" hidden></p><div data-task27-body></div></section>`;
        node.querySelector('[data-task27-close]').addEventListener('click',()=>closeModal(id,true));
      }
      document.body.append(node);
      new MutationObserver(()=>{if(node.classList.contains('hidden')){if(id==='task27Inbox')inboxSwipe?.reset();if(id==='task27Prompt'&&pendingPrompt){pendingPrompt.reject(Object.assign(new Error(t('connection.cancel')),{code:'security_prompt_cancelled'}));pendingPrompt=null;}node.querySelectorAll('input[type=password],input[autocomplete=one-time-code]').forEach(input=>{input.value='';});if(id==='task29BackupModal'){backupPrecheckState=null;const fi=node.querySelector('#backupRestoreFileInput');if(fi)fi.value='';}if(id==='task27Secrets'||id==='task27Prompt')node.querySelector('[data-task27-body]').replaceChildren();}}).observe(node,{attributes:true,attributeFilter:['class']});
    }
    return node;
  }
  const body=node=>node.querySelector('[data-task27-body]');
  const status=(node,text,tone='error')=>{const box=node?.querySelector?.('[data-task27-status]');if(!box)return;box.textContent=text||'';box.dataset.tone=tone;box.className=tone==='info'?'task27-status is-info':'error task27-status is-error';box.hidden=!text;if(text){const panel=node.querySelector('.modal-panel');if(panel)panel.scrollTop=0;if(typeof box.scrollIntoView==='function')box.scrollIntoView({block:'nearest'});}};
  function bind(node,selector,callback) {node.querySelectorAll(selector).forEach(button=>button.addEventListener('click',async()=>{if(button.disabled)return;button.disabled=true;status(node,'');try{await callback(button);}catch(error){const cancelled=error?.code === 'security_prompt_cancelled';status(node,cancelled?ui('security.cancelled'):(error?.message||ui('security.failure')),cancelled?'info':'error');}finally{if(button.isConnected)button.disabled=false;}}));}
  async function prompt(title,fields,{message='',content='',button=ui('security.next'),onMount=null}={}) {
    if(pendingPrompt){pendingPrompt.reject(Object.assign(new Error(t('connection.cancel')),{code:'security_prompt_cancelled'}));pendingPrompt=null;}
    const node=modal('task27Prompt',title);$('task27PromptTitle').textContent=title;status(node,'');
    body(node).innerHTML=`${message?`<p>${esc(message)}</p>`:''}${content}<form class="stack-form">${fields.map(field=>`<label class="field-label"><span>${esc(field.label)}</span><input name="${esc(field.name)}" type="${field.type || 'text'}" ${field.type==='checkbox'?'':'maxlength="256"'} ${field.autocomplete?`autocomplete="${esc(field.autocomplete)}"`:'autocomplete="off"'} ${field.required===false?'':'required'}></label>`).join('')}<button class="primary" type="submit">${esc(button)}</button></form>`;
    const promise=new Promise((resolve,reject)=>{pendingPrompt={resolve,reject};});
    body(node).querySelector('form').addEventListener('submit',event=>{event.preventDefault();const values={};for(const field of fields){const input=body(node).querySelector(`[name="${field.name}"]`);values[field.name]=field.type==='checkbox'?input.checked:input.value;}body(node).querySelectorAll('select[name]').forEach(select=>{values[select.name]=select.value;});const waiting=pendingPrompt;pendingPrompt=null;body(node).querySelectorAll('input').forEach(input=>{input.value='';input.checked=false;});closeModal('task27Prompt',true);waiting?.resolve(values);});
    body(node).querySelectorAll('input[type=password]').forEach(input=>{if(input.name==='new_secret')wireNewPasswordField(input);else wirePasswordVisibility(input);});
    if(typeof onMount==='function')onMount(body(node));
    openModal('task27Prompt');return promise;
  }
  async function codePrompt(method,title=ui('security.verify')) {return (await prompt(title,[{name:'code',label:method==='totp'?ui('security.code'):ui('security.mailCode'),autocomplete:'one-time-code'}],{message:method==='email'?ui('security.check'):ui('security.codeHint')})).code.trim();}
  async function stepup(scope,password) {
    const snapshot=key();
    if(password===undefined)password=(await prompt(ui('security.stepUp'),[{name:'password',label:ui('security.password'),type:'password',autocomplete:'current-password'}],{message:ui('security.once')})).password;
    let result=await api('/api/security/stepup',{password,scope});password='';
    if(result.challenge)result=await api('/api/security/stepup/verify',{challenge:result.challenge,code:await codePrompt(result.method)});
    if(snapshot!==key())throw new Error(ui('security.restart'));
    return result.grant;
  }
  async function completeLogin(result) {
    if(result.mfa_required)result=await publicApi('/api/security/login/verify',{challenge:result.challenge,code:await codePrompt(result.method,ui('security.login'))});
    if(result.password_change_required){
      const values=await prompt(ui('security.set'),[{name:'new_secret',label:ui('security.newPassword'),type:'password',autocomplete:'new-password'},{name:'confirm_secret',label:ui('security.repeat'),type:'password',autocomplete:'new-password'}],{message:ui('security.temporary')});
      await publicApi('/api/security/password/complete',{challenge:result.password_change_token,...values});
      throw new Error(ui('security.changed'));
    }
    return result;
  }
  async function showCodes(codes) {
    const node=modal('task27Secrets',ui('security.safe'));
    body(node).innerHTML=`<p>${esc(ui('security.codesHint'))}</p><pre class="task27-codes" tabindex="0">${codes.map(esc).join('\n')}</pre><button type="button" data-copy-codes>${esc(ui('security.copy'))}</button><label class="admin-checkbox"><input type="checkbox" data-saved-codes>${esc(ui('security.saved'))}</label><button type="button" class="primary" data-finish-codes disabled>${esc(ui('clip.done'))}</button>`;
    status(node,'');
    body(node).querySelector('[data-copy-codes]').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(codes.join('\n'));status(node,ui('security.copied'));}catch(_){status(node,ui('security.manual'));}});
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
    const allowlistHint=data.email_test_allowlist_active?ui('security.firstTest'):ui('security.first');
    const email=(await prompt(ui('security.bind'),[{name:'email',label:ui('security.address'),type:'email',autocomplete:'email'}],{message:allowlistHint,button:ui('security.identity')})).email;
    const grant=await stepup('email_change');
    status(statusTarget,ui('security.sendingCode',{email}),'info');
    const start=await api('/api/security/email/start',{email,grant});
    const sentHint=ui('security.delivery',{status:start.delivery_status||'accepted',email});
    status(statusTarget,sentHint,'info');
    const result=await api('/api/security/email/confirm',{challenge:start.challenge,code:await codePrompt('email',ui('security.confirmEmail'))});
    await invalidate(result,ui('security.bound'));
  }

  async function handleMfaSetupFlow(data, method, statusTarget) {
    if(method==='email'&&!data.email){status(statusTarget,ui('security.require'),'error');return;}
    const grant=await stepup('mfa_change');
    if(method==='email')status(statusTarget,ui('security.sendEnable',{email:data.email}),'info');
    const start=await api('/api/security/mfa/start',{method,grant});
    let code;
    if(method==='totp') {
      const uri=new URL(start.otpauth_uri);
      if(uri.protocol!=='otpauth:'||uri.hostname!=='totp'||uri.searchParams.get('secret')!==start.secret||uri.searchParams.get('issuer')!=='Aeris'||uri.searchParams.get('algorithm')!=='SHA1'||uri.searchParams.get('digits')!=='6'||uri.searchParams.get('period')!=='30')throw new Error(ui('security.badConfig'));
      const answer=prompt(ui('security.setup'),[{name:'code',label:ui('security.six'),autocomplete:'one-time-code'}],{message:ui('security.options'),content:`<div class="task27-qr" id="task27TotpQr"></div><p><a id="task27OpenAuthenticator" rel="noreferrer noopener" class="button-secondary">${esc(ui('security.open'))}</a></p><p id="task27AuthenticatorFallback" role="status">${esc(ui('security.fallback'))}</p><p>${esc(ui('security.issuer'))}${esc(getAccount()?.username || '')}<br>${esc(ui('security.parameters'))}</p><p class="task27-key" tabindex="0">${esc(start.secret)}</p><button type="button" id="task27CopyTotpSecret">${esc(ui('security.copySecret'))}</button><p class="meta-line">${esc(ui('security.clock'))}</p>`});
      const target=$('task27TotpQr');
      if(typeof window.qrcode==='function'){const qr=window.qrcode(0,'M');qr.addData(start.otpauth_uri);qr.make();target.innerHTML=qr.createSvgTag({cellSize:4,margin:16});target.setAttribute('role','img');target.setAttribute('aria-label',ui('security.qr'));}
      else target.textContent=ui('security.qrError');
      $('task27OpenAuthenticator').href=start.otpauth_uri;
      $('task27OpenAuthenticator').addEventListener('click',()=>{$('task27AuthenticatorFallback').textContent=ui('security.requested');});
      $('task27CopyTotpSecret').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(start.secret);$('task27AuthenticatorFallback').textContent=ui('security.secretCopied');}catch(_){$('task27AuthenticatorFallback').textContent=ui('security.selectKey');}});
      code=(await answer).code;
    } else {
      status(statusTarget,ui('security.switchCode',{status:start.delivery_status||'accepted',email:data.email}),'info');
      code=await codePrompt('email',ui('security.confirmEnable'));
    }
    const result=await api('/api/security/mfa/confirm',{challenge:start.challenge,code:code.trim()});
    await invalidate(result,ui('security.updated'));
  }

  async function openSecurity() {
    const snapshot=key(),node=modal('task27Security',ui('security.security'));body(node).textContent=ui('security.loading');status(node,'');openModal('task27Security');
    try {
      const data=await apiGet('/api/security/overview');if(snapshot!==key())return;
      const valid=data.sessions.filter(session=>session.valid);
      body(node).innerHTML=`<div class="task27-security-summary"><article><h3>${esc(ui('security.secret'))}</h3><p>${data.password_changed_at?esc(ui('security.last',{time:date(data.password_changed_at)})):ui('security.unavailable')}</p><p>${esc(ui('security.advice'))}</p><button type="button" data-security-password>${esc(ui('security.change'))}</button></article><article><h3>${esc(ui('security.linked'))}</h3><p>${esc(data.email || ui('security.noEmail'))}</p>${data.email_test_allowlist_active?`<p class="task27-note">${esc(ui('security.test'))}</p>`:''}<button type="button" data-security-email>${data.email?ui('security.changeEmail'):ui('security.bind')}</button></article><article><h3>${esc(ui('security.mfa'))}</h3><p>${esc(ui('security.method'))}${esc(labels[data.mfa_method])}</p><p>${esc(ui('security.optional'))}</p>${data.enrollment_enabled&&!data.email?`<p class="task27-note">${esc(ui('security.need'))}</p>`:''}<div class="action-row">${data.enrollment_enabled?`<button type="button" data-security-mfa="email">${esc(ui('security.useEmail'))}</button><button type="button" data-security-mfa="totp">${esc(ui('security.useApp'))}</button>`:`<p>${esc(ui('security.notAvailable'))}</p>`}${data.mfa_method!=='none'?`<button type="button" data-security-disable>${esc(ui('security.disable'))}</button>`:''}</div></article><article><h3>${esc(ui('security.codes'))}</h3><p>${data.mfa_method==='totp'?esc(ui('security.remaining',{count:Number(data.recovery_codes_remaining)})):ui('security.turnOn')}</p>${data.mfa_method==='totp'?`<button type="button" data-security-recovery>${esc(ui('security.regenerate'))}</button>`:''}</article><article><h3>${esc(ui('security.backup'))}</h3><p>${esc(ui('security.export'))}</p><button type="button" data-security-backup>${esc(ui('security.backupCenter'))}</button></article><article><h3>${esc(ui('security.privacy'))}</h3><p>${esc(ui('security.privacyHelp'))}</p><button type="button" data-security-privacy>${esc(ui('security.privacyCenter'))}</button></article></div><h3>${esc(ui('security.devices'))}</h3><p>${esc(ui('security.models'))}</p><div class="task27-session-list">${valid.map(session=>`<article><div><strong>${esc(session.client || ui('security.browser'))}${session.current?ui('security.thisSession'):''}</strong><p>${esc(ui('security.created'))}${esc(date(session.created_at))}<br>${esc(ui('security.seen'))}${esc(date(session.last_seen_at))}</p></div><button type="button" data-revoke-id="${esc(session.id)}" data-kind="${session.kind}">${esc(ui('security.logout'))}</button></article>`).join('') || `<p>${esc(ui('security.noSessions'))}</p>`}</div><div class="action-row"><button type="button" data-revoke-mode="others">${esc(ui('security.others'))}</button><button type="button" data-revoke-mode="all">${esc(ui('security.all'))}</button></div><h3>${esc(ui('security.activity'))}</h3><ul>${data.events.map(event=>`<li>${esc(eventLabels[event.event_type] || ui('security.event'))} · ${esc(date(event.created_at))}</li>`).join('') || `<li>${esc(ui('security.noEvents'))}</li>`}</ul>`;
      const summary = body(node).querySelector('.task27-security-summary');
      void apiGet('/api/account/profile').then(profile => {
        if (!summary?.isConnected || snapshot !== key()) return;
        const card = document.createElement('article');
        const heading = document.createElement('h3');
        const current = document.createElement('p');
        const edit = document.createElement('button');
        heading.textContent = ui('security.profile');
        current.textContent = profile.username;
        edit.type = 'button';
        edit.textContent = ui('security.rename');
        edit.dataset.securityProfile = '';
        card.append(heading, current);
        if (profile.username_editable) card.append(edit);
        summary.prepend(card);
        bind(node, '[data-security-profile]', async () => {
          const latest = await apiGet('/api/account/profile');
          const values = await prompt(ui('security.rename'), [{name:'username',label:ui('security.newName'),autocomplete:'username'}]);
          const grant = await stepup('profile_change');
          const saved = await api('/api/account/profile', { username: values.username, expected_revision: latest.revision, grant });
          if (snapshot === key()) current.textContent = saved.username;
          status(node, ui('security.changedName'));
        });
      }).catch(() => {});
      bind(node,'[data-security-password]',async()=>{
        const grant=await stepup('password_change');
        const values=await prompt(ui('security.changePassword'),[{name:'new_secret',label:ui('security.newPassword'),type:'password',autocomplete:'new-password'},{name:'confirm_secret',label:ui('security.repeat'),type:'password',autocomplete:'new-password'}]);
        await invalidate(await api('/api/account/secret',{grant,...values}),ui('security.reauth'));
      });
      bind(node,'[data-security-email]',()=>handleEmailChangeFlow(data,node));
      bind(node,'[data-security-mfa]',button=>handleMfaSetupFlow(data,button.dataset.securityMfa,node));
      bind(node,'[data-security-disable]',async()=>{await prompt(ui('security.confirmDisable'),[{name:'confirm',label:ui('security.agree'),type:'checkbox'}],{button:ui('security.continue')});await invalidate(await api('/api/security/mfa/disable',{grant:await stepup('mfa_change')}),ui('security.disabledLogin'));});
      bind(node,'[data-security-recovery]',async()=>{const result=await api('/api/security/recovery/regenerate',{grant:await stepup('recovery_regenerate')});await showCodes(result.recovery_codes);});
      bind(node,'[data-security-backup]',()=>{closeModal('task27Security',true);void openBackupCenter();});
      bind(node,'[data-security-privacy]',()=>{closeModal('task27Security',true);void openPrivacyCenter();});
      const revoke=async payload=>{await prompt(ui('security.confirmLogout'),[{name:'confirm',label:ui('security.logoutSelected'),type:'checkbox'}]);const result=await api('/api/security/sessions/revoke',{...payload,grant:await stepup('sessions_revoke')});if(result.session_invalidated)await invalidate(result,ui('security.signIn'));else await openSecurity();};
      bind(node,'[data-revoke-id]',button=>revoke({mode:'single',id:button.dataset.revokeId,kind:button.dataset.kind}));
      bind(node,'[data-revoke-mode]',button=>revoke({mode:button.dataset.revokeMode}));
    } catch(error){status(node,error.message);}
  }
  const NC_CATEGORIES = [
    { key: '', get label(){return ui('security.categories')} },
    { key: 'security', get label(){return ui('security.security')} },
    { key: 'membership', get label(){return ui('security.membership')} },
    { key: 'sync', get label(){return ui('security.sync')} },
    { key: 'backup', get label(){return ui('security.backups')} },
    { key: 'system', get label(){return ui('security.system')} },
  ];
  const NC_CAT_LABELS = { get security(){return ui('security.security')}, get membership(){return ui('security.membership')}, get sync(){return ui('security.sync')}, get backup(){return ui('security.backups')}, get system(){return ui('security.system')}, get admin(){return ui('security.admin')} };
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
    if(day===today)return ui('security.today');
    if(day===yest)return ui('security.yesterday');
    return ui('security.earlier');
  }
  function formatTimeShort(iso){
    if(!iso)return '';
    try{
      return formatDateTime(new Date(iso),{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    }catch(_){return String(iso);}
  }
  function isActionUnavailable(msg){
    if(!msg?.action_route)return {disabled:true,reason:''};
    if(msg.expires_at&&Number.isFinite(Date.parse(msg.expires_at))&&Date.parse(msg.expires_at)<=Date.now()){
      return {disabled:true,reason:ui('security.expired')};
    }
    if(msg.action_route.startsWith('https://ds.thewyj.uk/')&&!getAccount()?.is_admin){
      return {disabled:true,reason:ui('security.adminOnly')};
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
      },{label:ui('security.snapshot')});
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
      label:ui('security.receipt'),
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
    if(root?.lang===displayLanguage())return root;
    inboxSwipe?.reset();
    const cats=[...NC_CATEGORIES,...(getAccount()?.is_admin?[{key:'admin',label:ui('security.admin')}]:[])];
    host.innerHTML=`
      <div class="nc-root" lang="${displayLanguage()}">
        <header class="nc-header">
          <div class="nc-header-title-wrap">
            <h2 id="task27InboxTitle">${esc(ui('security.inbox'))}</h2>
            <span class="nc-header-summary" data-nc-summary></span>
          </div>
          <div class="nc-header-actions">
            <button type="button" class="button-ghost nc-header-action-btn" data-read-all disabled aria-label="${esc(ui('security.readAll'))}" title="${esc(ui('security.readAll'))}">${NC_CHECK_ALL_ICON}<span class="nc-btn-label">${esc(ui('security.total',{count:0}))}</span></button>
            <button type="button" class="button-ghost nc-header-action-btn" data-inbox-prefs aria-label="${esc(ui('security.preferences'))}" title="${esc(ui('security.preferences'))}">${NC_PREFS_ICON}<span class="nc-btn-label">${esc(ui('security.preferences'))}</span></button>
            <button type="button" class="button-ghost nc-icon-btn" data-inbox-refresh aria-label="${esc(ui('security.refresh'))}" title="${esc(ui('common.refresh'))}">${NC_REFRESH_ICON}</button>
            <button type="button" class="modal-close nc-close-btn" data-task27-close aria-label="${esc(ui('common.close'))}">×</button>
          </div>
        </header>
        <div class="nc-progress-line" data-nc-progress hidden aria-hidden="true"></div>
        <p class="error task27-status" data-task27-status data-tone="error" role="status" aria-live="polite" hidden></p>
        <div class="nc-filter-bar" data-nc-filter-bar>
          <div class="nc-status-tabs ds-segmented" role="tablist" aria-label="${esc(ui('security.filter'))}" data-indicator-style="pill">
            ${[['all',ui('security.any')],['unread',ui('security.unread')],['read',ui('security.readStatus')],['archived',ui('security.archived')]].map(([v,lbl])=>`<button type="button" role="tab" aria-selected="${filter===v?'true':'false'}" class="nc-seg-btn${filter===v?' is-active':''}" data-nc-filter="${v}">${esc(lbl)}</button>`).join('')}
          </div>
          <div class="nc-cat-bar" role="tablist" aria-label="${esc(ui('security.category'))}">
            ${cats.map(c=>`<button type="button" role="tab" aria-selected="${category===c.key?'true':'false'}" class="nc-cat-chip${category===c.key?' is-active':''}" data-nc-cat="${esc(c.key)}">${esc(c.label)}</button>`).join('')}
          </div>
        </div>
        <div class="nc-banners" data-nc-banners hidden></div>
        <div class="nc-shell" data-nc-shell>
          <section class="nc-list-col" aria-label="${esc(ui('security.list'))}">
            <div class="nc-list-pane" data-nc-list-pane tabindex="-1"></div>
            <div class="nc-pagination" data-nc-pagination hidden>
              <button type="button" class="button-ghost" data-inbox-prev disabled>${esc(ui('security.previous'))}</button>
              <span class="meta-line" data-nc-page-label>${esc(ui('security.page',{page:1}))}</span>
              <button type="button" class="button-ghost" data-inbox-next disabled>${esc(ui('security.nextPage'))}</button>
            </div>
          </section>
          <section class="nc-detail-pane" data-nc-detail-pane aria-label="${esc(ui('security.detail'))}"></section>
        </div>
      </div>`;
    root=host.querySelector('.nc-root');
    if(!inboxShellBound){
      inboxShellBound=true;
      inboxSwipe=attachSwipeActions(host,'.nc-item[data-nc-key]',row=>{
        const message=inboxState?.messages?.find(m=>msgKey(m)===row.dataset.ncKey);
        if(!message||inboxOffline||archiving.has(msgKey(message))||node.classList.contains('hidden'))return;
        const control=row.querySelector('.nc-item-hit');
        return {
          label:ui(message.archived_at?'security.restore':'security.archive'),
          text:row.querySelector('.nc-item-main'),
          header:row.querySelector('.nc-item-top'),
          control,
          run:button=>archiveMessage(node,button,message,control),
        };
      });
      host.addEventListener('click',event=>{
        const target=event.target;
        if(!(target instanceof Element))return;
        if(target.closest('.nc-item[aria-busy=true],.nc-detail-actions[aria-busy=true]'))return;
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
            await prompt(ui('security.acknowledge'),[{name:'confirm',label:ui('security.acknowledged'),type:'checkbox'}]);
            await api('/api/messages/receipt',{message_id:ackBtn.dataset.ackId,action:'acknowledge'});
            inboxCache.clear();broadcastNotifSync();await drawInbox({forceNetwork:true});
          });
          return;
        }
        const archBtn=target.closest('[data-archive-id]');
        if(archBtn&&!archBtn.disabled){
          const message=inboxState?.messages?.find(m=>m.source===archBtn.dataset.archiveSource&&m.id===archBtn.dataset.archiveId);
          if(message)void archiveMessage(node,archBtn,message);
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
            await prompt(ui('security.confirmRead'),[{name:'confirm',label:ui('security.markCount',{count:preview.count}),type:'checkbox'}],{message:ui('security.readHint'),button:ui('security.readButton')});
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

  function syncArchiveFeedback(node,message){
    const k=msgKey(message),busy=archiving.has(k);
    const row=node.querySelector(`.nc-item[data-nc-key="${CSS.escape(k)}"]`);
    const actions=selectedKey===k?node.querySelector('.nc-detail-actions'):null;
    const label=ui(message.archived_at?'security.restoring':'security.archiving');
    for(const area of [row,actions]){
      if(!area)continue;
      if(busy)area.setAttribute('aria-busy','true');
      else area.removeAttribute('aria-busy');
      for(const control of area.querySelectorAll('button')){
        if(control.matches('.nc-item-hit'))control.setAttribute('aria-disabled',String(busy));
        else control.disabled=busy;
        if(control.matches('.swipe-action,[data-archive-id]')){
          control.textContent=busy?label:ui(message.archived_at?'security.restore':'security.archive');
        }
      }
    }
    const snippet=row?.querySelector('.nc-item-snippet');
    if(snippet){
      snippet.setAttribute('role','status');
      snippet.textContent=busy?label:String(inboxCopy(message).body||'').replace(/\s+/g,' ').trim().slice(0,84);
    }
    const all=node.querySelector('[data-read-all]');
    if(all)all.disabled=archiving.size>0||!inboxState?.unread_count||inboxOffline;
  }

  async function archiveMessage(node,button,message,anchor=button){
    const itemKey=msgKey(message),pending=archiving,snapshot=key();
    if(inboxOffline||pending.has(itemKey)||!getSession()||!getAccount())return;
    const {source,id}=message,archived=!message.archived_at;
    const index=inboxState.messages.indexOf(message),viewKey=inboxCacheKey();
    if(index<0)return;
    const current=()=>snapshot===key()&&pending===archiving;
    pending.add(itemKey);
    syncArchiveFeedback(node,message);
    status(node,'');
    try{
      const reply=await api('/api/notifications/archive',{source,id,archived});
      if(!current())return;
      if(reply?.ok!==true||reply.source!==source||reply.id!==id||reply.action!==(archived?'archive':'unarchive')){
        throw new Error(ui('security.failure'));
      }
      ++inboxSeq;
      ++readSeq;
      inboxCache.clear();
      const offOwner=getOfflineOwner();
      if(offOwner)offlineDrafts?.remove(offOwner,'notifications:inbox');
      broadcastNotifSync();
      if(node.classList.contains('hidden'))return;
      const restore=docFocus()&&viewKey===inboxCacheKey();
      const row=node.querySelector(`.nc-item[data-nc-key="${CSS.escape(itemKey)}"]`);
      if(row && (filter==='archived')!==archived){
        if(selectedKey===itemKey){
          selectedKey='';
          syncMobileDetailState(node,false);
          renderDetailPane(node,null,false);
        }
        inboxState.messages=inboxState.messages.filter(m=>msgKey(m)!==itemKey);
        const exit=animateElement(row,[{opacity:1},{opacity:0,transform:'translateX(-12px)'}],150);
        if(exit)await exit.finished.catch(()=>{});
        row.remove();
      }
      if(!current()||node.classList.contains('hidden'))return;
      await drawInbox({forceNetwork:true});
      if(current()&&restore&&viewKey===inboxCacheKey()&&docFocus()&&!node.classList.contains('hidden')){
        const hits=node.querySelectorAll('.nc-item-hit');
        (hits[Math.min(index,hits.length-1)]||node.querySelector('[data-inbox-refresh]'))?.focus({preventScroll:true});
      }
    }catch(error){
      if(current())status(node,error.message||ui('security.failure'));
    }finally{
      pending.delete(itemKey);
      if(current())syncArchiveFeedback(node,inboxState?.messages?.find(m=>msgKey(m)===itemKey)||message);
      if(button.isConnected&&current()){
        button.disabled=false;
        if(docFocus()&&!node.classList.contains('hidden'))anchor.focus({preventScroll:true});
      }
    }
    function docFocus(){
      return document.activeElement===anchor||document.activeElement===document.body;
    }
  }

  async function runInboxButton(node,button,callback){
    if(button.disabled)return;
    button.disabled=true;status(node,'');
    try{await callback();}
    catch(error){
      const cancelled=error?.code === 'security_prompt_cancelled';
      status(node,cancelled?ui('security.cancelled'):(error?.message||ui('security.failure')),cancelled?'info':'error');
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
    if(summaryEl)summaryEl.textContent=unreadTotal?ui('security.unreadTotal',{count:unreadTotal}):ui('security.allRead');
    const readAllBtn=root.querySelector('[data-read-all]');
    if(readAllBtn){
      const labelSpan=readAllBtn.querySelector('.nc-btn-label');
      if(labelSpan)labelSpan.textContent=ui('security.total',{count:unreadTotal});
      readAllBtn.setAttribute('aria-label',ui('security.countAll',{count:unreadTotal}));
      readAllBtn.title=ui('security.countAll',{count:unreadTotal});
      readAllBtn.disabled=!unreadTotal||offline||archiving.size>0;
    }
    const refreshBtn=root.querySelector('[data-inbox-refresh]');
    if(refreshBtn)refreshBtn.disabled=Boolean(offline);
    root.querySelectorAll('[data-nc-filter]').forEach(btn=>{
      const v=btn.dataset.ncFilter||'all',active=filter===v;
      btn.classList.toggle('is-active',active);
      btn.setAttribute('aria-selected',active?'true':'false');
      btn.tabIndex=active?0:-1;
      if(v==='unread')btn.textContent=unreadTotal?ui('security.countUnread',{count:unreadTotal}):ui('security.unread');
    });
    const cats=[...NC_CATEGORIES,...(getAccount()?.is_admin?[{key:'admin',label:ui('security.admin')}]:[])];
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
      if(offline)lines.push(`<p class="task27-status is-info">${esc(ui('security.offline'))}</p>`);
      if(pendingCount&&!offline)lines.push(`<p class="task27-status is-info">${esc(ui('security.pendingSync',{count:pendingCount}))}</p>`);
      bannerHost.innerHTML=lines.join('');
      bannerHost.hidden=!lines.length;
    }
  }

  function renderDetailMarkup(selected,offline){
    if(!selected){
      return `<div class="nc-detail-empty"><div class="nc-empty-ghost-rows" aria-hidden="true"><span></span><span></span><span></span></div><p>${esc(ui('security.pick'))}</p></div>`;
    }
    const cat=selected.category||'security',prio=selected.priority||'normal';
    const actionCheck=isActionUnavailable(selected);
    const copy=inboxCopy(selected);
    const isArchived=Boolean(selected.archived_at);
    const readLabel=selected._pending_sync?ui('security.localRead'):selected.read_at?ui('security.readStatus'):ui('security.unread');
    return `
      <div class="nc-detail-topbar">
        <button type="button" class="button-ghost" data-nc-back>${esc(ui('security.back'))}</button>
        <span class="nc-detail-read-state">${esc(readLabel)}</span>
      </div>
      <div class="nc-detail-scroll">
        <div class="nc-detail-card">
          <div class="nc-detail-head">
            <div class="nc-detail-badges">
              <span class="nc-detail-cat is-${esc(cat)}">${NC_CAT_ICONS[cat]||''}<span>${esc(NC_CAT_LABELS[cat]||selected.type)}</span></span>
              ${prio==='urgent'?`<span class="nc-prio is-urgent">${esc(ui('security.urgent'))}</span>`:prio==='high'?`<span class="nc-prio is-high">${esc(ui('security.high'))}</span>`:''}
              <span class="nc-detail-read-state">${esc(readLabel)}</span>
              ${isArchived?`<span class="status-badge">${esc(ui('security.archived'))}</span>`:''}
            </div>
            <h3>${esc(copy.title)}</h3>
            <p class="nc-detail-meta">${esc(ui('security.sentTime'))}${esc(date(selected.created_at))}${selected.expires_at?`${esc(ui('security.expires'))}${esc(date(selected.expires_at))}`:''}</p>
          </div>
          <div class="task27-message-body nc-detail-body">${esc(copy.body)}</div>
          <div class="nc-detail-actions">
            ${selected.action_route?(actionCheck.disabled?`<span class="meta-line">${esc(actionCheck.reason)}</span>`:`<button type="button" class="primary" data-nc-action-route="${esc(selected.action_route)}">${esc(copy.action_label||ui('security.action'))}</button>`):''}
            ${!selected.read_at&&!selected._pending_sync?`<button type="button" class="button-secondary" data-read-source="${esc(selected.source)}" data-read-id="${esc(selected.id)}">${esc(ui('security.mark'))}</button>`:''}
            ${selected.requires_confirmation&&!selected.acknowledged_at?`<button type="button" class="primary" data-ack-id="${esc(selected.id)}">${esc(ui('security.explicit'))}</button>`:''}
            ${!offline?`<button type="button" class="button-ghost" data-archive-source="${esc(selected.source)}" data-archive-id="${esc(selected.id)}" data-archive-next="${isArchived?'false':'true'}">${isArchived?ui('security.restore'):ui('security.archive')}</button>`:''}
            ${!offline&&!(selected.requires_confirmation&&!selected.acknowledged_at)?`<button type="button" class="button-ghost danger-text" data-delete-source="${esc(selected.source)}" data-delete-id="${esc(selected.id)}">${esc(ui('common.delete'))}</button>`:''}
          </div>
        </div>
      </div>`;
  }

  function renderDetailPane(node,selected,offline,{animate=false,mobileSlide=false}={}){
    const root=ensureInboxShell(node);
    const pane=root.querySelector('[data-nc-detail-pane]');
    if(!pane)return;
    pane.innerHTML=renderDetailMarkup(selected,offline);
    if(selected&&archiving.has(msgKey(selected)))syncArchiveFeedback(node,selected);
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
    inboxSwipe?.reset();
    const root=ensureInboxShell(node);
    const listPane=root.querySelector('[data-nc-list-pane]');
    if(listPane)listPane.innerHTML='<div class="nc-skeleton-list"><div class="nc-skeleton-row"></div><div class="nc-skeleton-row"></div><div class="nc-skeleton-row"></div><div class="nc-skeleton-row"></div></div>';
    renderDetailPane(node,null,false);
  }

  async function renderInboxState(node,data,{offline=false,animateList=false,preserveScroll=true}={}){
    const seq=inboxSeq,snapshot=key();
    const root=ensureInboxShell(node);
    const listPane=root.querySelector('[data-nc-list-pane]');
    const prevScrollTop=preserveScroll&&listPane?listPane.scrollTop:0;
    inboxState=data;inboxOffline=offline;setBadge(data.unread_count);
    const pendingSet=await pendingReadQueueSet();
    if(seq!==inboxSeq||snapshot!==key())return;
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
    const emptyText=filter==='unread'?ui('security.emptyUnread'):filter==='archived'?ui('security.emptyArchive'):category?ui('security.emptyCategory',{category:NC_CAT_LABELS[category]||category}):ui('security.emptyAll');
    const listHtml=groups.length?groups.map(g=>`<div class="nc-date-group"><div class="nc-date-heading">${esc(g.label)}</div>${g.items.map(m=>{
      const k=msgKey(m),unread=!m.read_at&&!m._pending_sync,sel=selected&&msgKey(selected)===k;
      const cat=m.category||'security',prio=m.priority||'normal';
      const copy=inboxCopy(m);
      const snippet=String(copy.body||'').replace(/\s+/g,' ').trim().slice(0,84);
      return `<article class="nc-item${unread?' is-unread':''}${sel?' is-selected':''}" data-nc-key="${esc(k)}">
        <button type="button" class="nc-item-hit" data-swipe-hit data-select-id="${esc(m.id)}" data-select-source="${esc(m.source)}">
          <span class="nc-item-icon-wrap"><span class="nc-item-icon is-${esc(cat)}">${NC_CAT_ICONS[cat]||NC_CAT_ICONS.security}</span></span>
          <span class="nc-item-main">
            <span class="nc-item-top">
              <span class="nc-item-cat">${esc(NC_CAT_LABELS[cat]||m.type||ui('security.notification'))}</span>
              ${prio==='urgent'?`<span class="nc-prio is-urgent">${esc(ui('security.urgent'))}</span>`:prio==='high'?`<span class="nc-prio is-high">${esc(ui('security.high'))}</span>`:''}
              ${m._pending_sync?`<span class="nc-sync-pill">${esc(ui('security.wait'))}</span>`:''}
              ${m.acknowledged_at?`<span class="nc-ack-tag">${esc(ui('security.confirmed'))}</span>`:''}
              <time class="tabular-nums">${esc(formatTimeShort(m.created_at))}</time>
            </span>
            <span class="nc-item-title-row">
              ${unread?`<span class="nc-unread-dot" aria-label="${esc(ui('security.unread'))}"></span>`:''}
              <strong class="nc-item-title">${esc(copy.title)}</strong>
            </span>
            <span class="nc-item-snippet">${esc(snippet)}</span>
          </span>
        </button>
        ${(unread||(m.requires_confirmation&&!m.acknowledged_at))?`<div class="nc-item-trailing">
          ${unread?`<button type="button" class="button-ghost nc-quick-read-btn" data-read-source="${esc(m.source)}" data-read-id="${esc(m.id)}" aria-label="${esc(ui('security.mark'))}" title="${esc(ui('security.mark'))}">${NC_CHECK_ICON}</button>`:''}
          ${m.requires_confirmation&&!m.acknowledged_at?`<button type="button" class="primary nc-quick-ack-btn" data-ack-id="${esc(m.id)}">${esc(ui('shell.confirm'))}</button>`:''}
        </div>`:''}
      </article>`;
    }).join('')}</div>`).join(''):`<div class="nc-empty"><div class="nc-empty-ghost-rows" aria-hidden="true"><span></span><span></span><span></span></div><div class="nc-empty-icon">${NC_CAT_ICONS[category||'system']||NC_CAT_ICONS.system}</div><p>${esc(emptyText)}</p></div>`;

    if(listPane){
      inboxSwipe?.reset();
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
        if(lblEl)lblEl.textContent=ui('security.page',{page});
      }
    }
    renderDetailPane(node,selected,offline,{animate:animateList});
    for(const m of messages)if(archiving.has(msgKey(m)))syncArchiveFeedback(node,m);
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
          pill.className='nc-sync-pill';pill.textContent=ui('security.wait');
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
    const snapshot=key(),opSeq=++readSeq,viewKey=inboxCacheKey();
    const params={source,id,filter,category,page:String(page)};
    const task=readPersistChain.then(async()=>{
      if(snapshot!==key())return;
      try{
        if(navigator.onLine===false)throw Object.assign(new Error('offline'),{status:0});
        const res=await api('/api/notifications/read',params);
        if(snapshot!==key()||opSeq!==readSeq||viewKey!==inboxCacheKey())return;
        lastInboxSyncAt=Date.now();
        inboxState=inboxState?{...inboxState,unread_count:res.unread_count,unread_by_category:res.unread_by_category||inboxState.unread_by_category}:res;
        inboxCache.set(inboxCacheKey(),res);
        if(viewKey==='all||1')cacheInboxSnapshot(res);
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
            showToast(ui('security.localOnly'),{tone:'info'});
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
    if(archiving.has(nextKey)||!inboxState?.messages?.some(m=>msgKey(m)===nextKey))return;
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
      status(node,error?.message||ui('security.readFailure'));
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
    const switchSeq=++inboxSeq;
    const cKey=inboxCacheKey();
    const cached=inboxCache.get(cKey)||buildOptimisticFilteredView();
    syncInboxControls(node,cached||inboxState||{unread_count:0,unread_by_category:{}},inboxOffline,inboxPendingReadKeys.size);
    syncMobileDetailState(node,false);
    if(cached){
      await renderInboxState(node,cached,{offline:inboxOffline,animateList:true,preserveScroll:false});
      if(switchSeq!==inboxSeq)return;
    }else{
      inboxState=null;
      renderInboxSkeleton(node);
      node.querySelector('[data-nc-pagination]').hidden=true;
    }
    try{
      await drawInbox({silent:Boolean(cached),animateList:!cached,preserveScroll:false});
    }catch(error){
      if(!cached)status(node,error.message);
    }
  }

  async function drawInbox({silent=false,animateList=false,preserveScroll=true,forceNetwork=false}={}) {
    const seq=++inboxSeq,snapshot=key(),node=modal('task27Inbox',ui('security.inbox'));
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
      const cached=inboxCache.get(inboxCacheKey())||(filter==='all'&&!category&&page===1?readCachedInboxSnapshot():null);
      if(cached&&(navigator.onLine===false||!error?.status||error.status>=500)){
        await renderInboxState(node,cached,{offline:true,animateList,preserveScroll});
        return;
      }
      if(!silent){
        const listPane=node.querySelector('[data-nc-list-pane]');
        inboxSwipe?.reset();
        inboxState=null;
        selectedKey='';
        syncMobileDetailState(node,false);
        renderDetailPane(node,null,false);
        if(listPane)listPane.innerHTML=`<div class="nc-empty"><p>${esc(error?.message||ui('security.syncFailure'))}</p><button type="button" class="button-secondary" data-inbox-retry>${esc(ui('security.retry'))}</button></div>`;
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
    const node=modal('task27Inbox',ui('security.inbox'));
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
    container.innerHTML=`<p class="meta-line">${esc(ui('security.loadingPrefs'))}</p>`;
    prefsPromise=(async()=>{
      const [prefs,sec]=await Promise.all([apiGet('/api/notifications/preferences'),apiGet('/api/security/overview').catch(()=>null)]);
      if(snapshot!==key())return null;
      prefsState={...prefs,verified_email:sec?.email||''};
      renderNotificationPreferences(container,prefsState);
      return prefsState;
    })().catch(error=>{
      if(snapshot===key())container.innerHTML=`<p class="error">${esc(error?.message||ui('security.prefsFailure'))}</p>`;
      return null;
    }).finally(()=>{prefsPromise=null;});
    return prefsPromise;
  }
  function renderNotificationPreferences(container,prefs){
    const emailLabel=prefs.verified_email?ui('security.boundTo',{email:prefs.verified_email}):ui('security.unbound');
    const items=[
      ['membership_expiry',ui('security.renew'),ui('security.renewHint')],
      ['sync_alerts',ui('security.issues'),ui('security.issuesHint')],
      ['backup_notices',ui('security.results'),ui('security.resultsHint')],
      ['system_announcements',ui('security.announcements'),ui('security.announcementHint')],
      ['email_optional_enabled',ui('security.optionalEmail'),ui('security.emailState',{email:emailLabel})],
    ];
    container.innerHTML=`
      <p class="task27-status is-info" id="accountNotifPrefStatus" hidden role="status" aria-live="polite"></p>
      <div class="nc-pref-list">
        <div class="nc-pref-row is-locked">
          <div class="account-setting-main">
            <strong>${esc(ui('security.essential'))}</strong>
            <small>${esc(ui('security.mandatory'))}</small>
          </div>
          <span class="status-badge">${esc(ui('security.fixed'))}</span>
        </div>
        ${items.map(([k,title,desc])=>`
          <label class="nc-pref-row">
            <span class="account-setting-main">
              <strong>${esc(title)}</strong>
              <small>${esc(desc)}</small>
            </span>
            <input type="checkbox" class="nc-pref-toggle" data-notif-pref="${esc(k)}" ${prefs[k]?'checked':''}>
          </label>`).join('')}
      </div>
      <p class="meta-line">${esc(ui('security.channels'))}</p>`;
    const prefStatus=$('accountNotifPrefStatus');
    container.querySelectorAll('[data-notif-pref]').forEach(input=>input.addEventListener('change',async()=>{
      const field=input.dataset.notifPref,nextVal=input.checked,snapshot=key();
      input.disabled=true;
      if(prefStatus){prefStatus.hidden=false;prefStatus.className='task27-status is-info';prefStatus.textContent=ui('security.saving');}
      try{
        const updated=await api('/api/notifications/preferences',{[field]:nextVal});
        if(snapshot!==key())return;
        prefsState={...prefsState,...updated};
        if(prefStatus){prefStatus.hidden=false;prefStatus.textContent=ui('security.savedPrefs');}
      }catch(err){
        input.checked=!nextVal;
        if(prefStatus){prefStatus.hidden=false;prefStatus.className='error task27-status is-error';prefStatus.textContent=err?.message||ui('security.saveError');}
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
      ['added',dataText('dataUI.added'),'is-add'],
      ['skipped_identical',dataText('dataUI.skipped'),'is-skip'],
      ['conflicts',dataText('dataUI.conflict'),'is-conflict'],
      ['rejected',dataText('dataUI.rejected'),'is-reject'],
    ];
    const html=[];
    for(const [k,label,cls] of groups) {
      const list=Array.isArray(preview?.[k])?preview[k]:[];
      for(const item of list.slice(0,25)) {
        const desc=item.detail||`${item.summary||item.section} ${item.currency||''} ${item.amount_minor??''}`;
        html.push(`<li class="sc-backup-diff-item ${cls}"><span class="sc-backup-badge ${cls}">${esc(label)}</span><strong>${esc(item.section)}</strong> <code>${esc(item.id)}</code> — <span>${esc(desc)}</span></li>`);
      }
      if(list.length>25)html.push(`<li class="sc-backup-diff-item">${esc(dataText('dataUI.omitted', {a:list.length-25}))}</li>`);
    }
    return html.length?`<ul class="sc-backup-diff-list" tabindex="0" aria-label="${esc(dataText('dataUI.diff'))}">${html.join('')}</ul>`:`<p class="task27-note">${esc(dataText('dataUI.identical'))}</p>`;
  }
  async function openBackupCenter() {
    const snapshot=key();
    const node=modal('task29BackupModal',dataText('dataUI.backup'));
    backupPrecheckState=null;
    body(node).innerHTML=`<p class="task27-note">${esc(dataText('dataUI.loading'))}</p>`;
    status(node,'');
    openModal('task29BackupModal');
    let overview;
    try {
      overview=await apiGet('/api/backup/v1/scopes');
      if(snapshot!==key())return;
    } catch(error) {
      status(node,error?.message||dataText('dataUI.unavailable'));
      return;
    }
    const counts=overview.scope_counts||{};
    const notice=overview.privacy_declaration?.notice||'';
    body(node).innerHTML=`
      <div class="sc-backup-privacy-banner" role="note" aria-label="${esc(dataText('dataUI.notice'))}">
        <strong>${esc(dataText('dataUI.boundary'))}</strong>
        <p>${esc(notice)}</p>
        <ul>
          <li><span class="sc-backup-badge is-add">${esc(dataText('dataUI.include'))}</span> ${esc(dataText('dataUI.includedData', {finance:Number(counts.finance_core?.total||0),review:Number(counts.finance_review?.total||0),events:Number(counts.notifications_cloud?.total||0)}))}</li>
          <li><span class="sc-backup-badge is-reject">${esc(dataText('dataUI.exclude'))}</span> ${esc(dataText('dataUI.local'))}</li>
        </ul>
      </div>
      <div class="sc-backup-grid">
        <section class="sc-backup-card" aria-labelledby="backupExportHeading">
          <h3 id="backupExportHeading">${esc(dataText('dataUI.export'))}</h3>
          <p class="task27-note">${esc(dataText('dataUI.jsonHint'))}</p>
          <fieldset class="sc-backup-scopes">
            <legend>${esc(dataText('dataUI.scope'))}</legend>
            <label class="admin-checkbox"><input type="checkbox" id="backupScopeFinanceCore" checked> ${esc(dataText('dataUI.finance', {a:Number(counts.finance_core?.total||0)}))}</label>
            <label class="admin-checkbox"><input type="checkbox" id="backupScopeFinanceReview" checked> ${esc(dataText('dataUI.candidate', {a:Number(counts.finance_review?.total||0)}))}</label>
            <label class="admin-checkbox"><input type="checkbox" id="backupScopeNotificationsCloud" checked> ${esc(dataText('dataUI.notification', {a:Number(counts.notifications_cloud?.total||0)}))}</label>
          </fieldset>
          <label class="field-label"><span>${esc(dataText('dataUI.format'))}</span>
            <select id="backupExportFormat">
              <option value="encrypted">${esc(dataText('dataUI.encrypted'))}</option>
              <option value="json">${esc(dataText('dataUI.json'))}</option>
              <option value="csv">${esc(dataText('dataUI.csv'))}</option>
            </select>
          </label>
          <div id="backupExportPassphraseBox" class="stack-form">
            <label class="field-label"><span>${esc(dataText('dataUI.passphrase'))}</span>
              <input id="backupExportPassphrase" type="password" minlength="10" maxlength="256" autocomplete="new-password" placeholder="${esc(dataText('dataUI.forEncryption'))}">
            </label>
            <label class="field-label"><span>${esc(dataText('dataUI.repeat'))}</span>
              <input id="backupExportPassphraseConfirm" type="password" minlength="10" maxlength="256" autocomplete="new-password" placeholder="${esc(dataText('dataUI.keep'))}">
            </label>
            <p class="task27-note">${esc(dataText('dataUI.security'))}</p>
          </div>
          <div class="action-row">
            <button type="button" class="primary" id="backupExportSubmitBtn">${esc(dataText('dataUI.create'))}</button>
          </div>
          <p class="task27-note" id="backupExportStatus" role="status" aria-live="polite"></p>
        </section>

        <section class="sc-backup-card" aria-labelledby="backupRestoreHeading">
          <h3 id="backupRestoreHeading">${esc(dataText('dataUI.restore'))}</h3>
          <p class="task27-note">${esc(dataText('dataUI.restoreHint'))}</p>
          <label class="field-label"><span>${esc(dataText('dataUI.select'))}</span>
            <input id="backupRestoreFileInput" type="file" accept=".json,.aeris-backup.json,application/json">
          </label>
          <label class="field-label"><span>${esc(dataText('dataUI.decrypt'))}</span>
            <input id="backupRestorePassphrase" type="password" maxlength="256" autocomplete="off" placeholder="${esc(dataText('dataUI.enter'))}">
          </label>
          <label class="field-label"><span>${esc(dataText('dataUI.policy'))}</span>
            <select id="backupConflictPolicy">
              <option value="skip_identical_reject_conflict">${esc(dataText('dataUI.stop'))}</option>
              <option value="skip_all_existing">${esc(dataText('dataUI.skip'))}</option>
            </select>
          </label>
          <div class="action-row">
            <button type="button" id="backupPrecheckBtn">${esc(dataText('dataUI.precheck'))}</button>
          </div>
          <div id="backupPrecheckResult" hidden>
            <div class="sc-backup-summary-grid" id="backupPrecheckSummary"></div>
            <div id="backupPrecheckWarnings"></div>
            <div id="backupPrecheckDiffList"></div>
            <label class="admin-checkbox"><input type="checkbox" id="backupConfirmCheckbox"> ${esc(dataText('dataUI.accept'))}</label>
            <div class="action-row">
              <button type="button" class="primary" id="backupCommitRestoreBtn" disabled>${esc(dataText('dataUI.confirm'))}</button>
              <button type="button" id="backupCancelJobBtn">${esc(dataText('dataUI.cancel'))}</button>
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
      if(!scopes.length){status(node,dataText('dataUI.choose'));return;}
      let passphrase='',confirmPass='';
      if(fmt==='encrypted'){
        passphrase=$('backupExportPassphrase').value;
        confirmPass=$('backupExportPassphraseConfirm').value;
        if(passphrase.length<10){status(node,dataText('dataUI.short'));return;}
        if(passphrase!==confirmPass){status(node,dataText('dataUI.mismatch'));return;}
      }
      btn.disabled=true;status(node,'');
      if(expStatus)expStatus.textContent=dataText('dataUI.snapshot');
      try {
        if(fmt==='encrypted'){
          const res=await api('/api/backup/v1/export',{format:'json',scopes});
          if(snapshot!==key())return;
          if(expStatus)expStatus.textContent=dataText('dataUI.pack');
          const container=await clientEncryptEnvelope(res.envelope,passphrase);
          if(snapshot!==key())return;
          const filename=`aeris-encrypted-backup-${String(res.export_id||'').slice(0,12)}.aeris-backup.json`;
          triggerBrowserDownload(filename,JSON.stringify(container,null,2),'application/json; charset=utf-8');
          if(expStatus)expStatus.textContent=dataText('dataUI.encryptedFile',{a:filename,b:Number(res.manifest?.total_records||0)});
          status(node,dataText('dataUI.download'),'info');
          $('backupExportPassphrase').value='';$('backupExportPassphraseConfirm').value='';
        } else if(fmt==='csv'){
          const res=await api('/api/backup/v1/export',{format:'csv',scopes});
          if(snapshot!==key())return;
          triggerBrowserDownload(res.filename,res.csv,'text/csv; charset=utf-8');
          if(expStatus)expStatus.textContent=dataText('dataUI.csvFile',{a:res.filename});
          status(node,dataText('dataUI.csvHint'),'info');
        } else {
          const res=await api('/api/backup/v1/export',{format:'json',scopes});
          if(snapshot!==key())return;
          triggerBrowserDownload(res.filename,JSON.stringify(res.envelope,null,2),'application/json; charset=utf-8');
          if(expStatus)expStatus.textContent=dataText('dataUI.jsonFile',{a:res.filename,b:Number(res.manifest?.total_records||0)});
          status(node,dataText('dataUI.jsonDone'),'info');
        }
      } catch(error) {
        if(expStatus)expStatus.textContent='';
        status(node,error?.message||dataText('dataUI.exportFailed'));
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
      if(!file){status(node,dataText('dataUI.pick'));return;}
      if(file.size>BACKUP_MAX_BYTES){status(node,dataText('dataUI.large'));return;}
      btn.disabled=true;status(node,'');
      $('backupRestoreReport').hidden=true;
      try {
        const rawText=await file.text();
        if(snapshot!==key())return;
        const cleanText=rawText.replace(/^\uFEFF/,'').trim();
        if(cleanText.startsWith('record_section,')){
          throw new Error(dataText('dataUI.wrongFormat'));
        }
        let parsed;
        try{parsed=JSON.parse(cleanText);}catch(_){throw new Error(dataText('dataUI.invalid'));}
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
          <article><span>${esc(dataText('dataUI.add'))}</span><strong>${Number(sum.added||0)}</strong></article>
          <article><span>${esc(dataText('dataUI.same'))}</span><strong>${Number(sum.skipped_identical||0)}</strong></article>
          <article><span>${esc(dataText('dataUI.blocked'))}</span><strong>${Number(sum.conflicts||0)}</strong></article>
          <article><span>${esc(dataText('dataUI.bad'))}</span><strong>${Number(sum.rejected||0)}</strong></article>
        `;
        const warnList=[...(precheck.warnings||[]).map(w=>w.detail),...(precheck.limitations||[])];
        $('backupPrecheckWarnings').innerHTML=warnList.length?`<div class="sc-backup-limitations"><strong>${esc(dataText('dataUI.previewHint'))}</strong><ul>${warnList.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></div>`:'';
        $('backupPrecheckDiffList').innerHTML=renderBackupDiffItems(precheck.diff_preview);
        confirmCb.checked=false;
        $('backupPrecheckResult').hidden=false;
        updateCommitEnabled();
        status(node,precheck.can_restore?dataText('dataUI.verified'):dataText('dataUI.notVerified'),precheck.can_restore?'info':'error');
      } catch(error) {
        backupPrecheckState=null;
        $('backupPrecheckResult').hidden=true;
        status(node,error?.message||dataText('dataUI.checkFailed'));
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
            <strong>${result.idempotent_replay?dataText('dataUI.replay'):dataText('dataUI.done')}</strong>
            <p>${esc(dataText('dataUI.job'))}<code>${esc(result.job_id)}</code> ${esc(dataText('dataUI.revision'))}<code>v${Number(rs.finance_server_version||0)}</code></p>
            <p>${esc(dataText('dataUI.written'))}<strong>${Number(rs.inserted_total||0)}</strong> ${esc(dataText('dataUI.unchanged'))}<strong>${Number(rs.skipped_identical||0)}</strong> ${esc(dataText('dataUI.conflicts'))}<strong>${Number(rs.conflicts_skipped||0)}</strong> ${esc(dataText('dataUI.refused'))}<strong>${Number(rs.rejected||0)}</strong> ${esc(dataText('dataUI.entries'))}</p>
          </div>
        `;
        $('backupRestorePassphrase').value='';
        confirmCb.checked=false;
        updateCommitEnabled();
        window.dispatchEvent(new CustomEvent('aeris:finance-data-restored',{detail:result}));
        status(node,result.idempotent_replay?dataText('dataUI.replayed'):dataText('dataUI.success'),'info');
      } catch(error) {
        status(node,error?.code === 'security_prompt_cancelled'?dataText('dataUI.noWrite'):(error?.message||dataText('dataUI.failed')));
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
        status(node,dataText('dataUI.cancelled'),'info');
      } catch(error) {
        status(node,error?.message||dataText('dataUI.cancelFailed'));
      } finally {
        if(btn.isConnected)btn.disabled=false;
      }
    });
  }
  let lastBadge=0;
  function setBadge(count){
    lastBadge=count;
    const bell=$('notificationBellBtn'),badge=$('notificationUnreadCount'),menuBadge=$('menuNotificationBadge');
    const n=Math.max(0,Number(count)||0),text=n>99?'99+':String(n);
    const prev=badge?.textContent||'';
    if(bell&&badge){
      badge.textContent=text;badge.classList.toggle('hidden',!n);bell.classList.toggle('has-unread',n>0);
      bell.setAttribute('aria-label',n?ui('security.notificationBadge',{count:n}):t('nav.noAlerts'));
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
  globalThis.document?.addEventListener?.('aeris-language-change',()=>{
    setBadge(lastBadge);
    if (!owner || owner!==key()) return;
    const preferences=$('accountNotificationPrefsBody');
    if (preferences && prefsState && !preferences.querySelector('[data-notif-pref]:disabled')) renderNotificationPreferences(preferences,prefsState);
    const inbox=$('task27Inbox');
    if (inboxState && inbox && !inbox.classList.contains('hidden')) void renderInboxState(inbox,inboxState,{offline:inboxOffline});
    if (inlineSecurityData) {
      setOverviewEmailLabel(inlineSecurityData.email?t('global.verified',{email:inlineSecurityData.email}):t('global.notBound'));
      renderInlineSecurity(inlineSecurityData, inlineProfileData);
    }
  });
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
            <strong>${esc(ui('security.username'))}</strong>
            <small id="accountInlineUsernameText">${esc(profile?.username || getAccount()?.username || '-')}</small>
          </div>
          ${profile?.username_editable?`<button class="button-secondary" type="button" data-inline-security-profile>${esc(ui('security.rename'))}</button>`:`<span class="meta-line">${esc(ui('security.locked'))}</span>`}
        </div>
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>${esc(ui('security.passwordState'))}</strong>
            <small>${data.password_changed_at?esc(ui('security.last',{time:date(data.password_changed_at)})):ui('security.strength')}</small>
          </div>
          <button class="button-ghost" type="button" data-inline-focus-password>${esc(ui('security.below'))}</button>
        </div>
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>${esc(ui('security.verifyEmail'))}</strong>
            <small>${data.email?`${esc(data.email)}${esc(ui('security.verified'))}`:ui('security.noEmail')}${data.email_test_allowlist_active?ui('security.restricted'):''}</small>
          </div>
          <button class="button-secondary" type="button" data-inline-security-email>${data.email?ui('security.changeEmail'):ui('security.bind')}</button>
        </div>
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>${esc(ui('security.twoFactor'))}</strong>
            <small>${esc(ui('security.method'))}${esc(labels[data.mfa_method] || ui('security.off'))}${data.enrollment_enabled&&!data.email?ui('security.emailFirst'):''}</small>
          </div>
          <div class="action-row compact">
            ${data.enrollment_enabled?`<button class="button-secondary" type="button" data-inline-security-mfa="totp">${esc(ui('security.setupApp'))}</button><button class="button-secondary" type="button" data-inline-security-mfa="email">${esc(ui('security.emailVerify'))}</button>`:`<span class="meta-line">${esc(ui('security.notYet'))}</span>`}
            ${data.mfa_method!=='none'?`<button class="button-ghost danger-text" type="button" data-inline-security-disable>${esc(ui('security.disable'))}</button>`:''}
          </div>
        </div>
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>${esc(ui('security.codes'))}</strong>
            <small>${data.mfa_method==='totp'?esc(ui('security.unused',{count:Number(data.recovery_codes_remaining)})):ui('security.automatic')}</small>
          </div>
          ${data.mfa_method==='totp'?`<button class="button-secondary" type="button" data-inline-security-recovery>${esc(ui('security.newCodes'))}</button>`:`<span class="meta-line">${esc(ui('security.required'))}</span>`}
        </div>
      </div>
      <div class="account-security-subsection">
        <div class="account-group-head">
          <div>
            <h3>${esc(ui('security.active'))}</h3>
            <p class="meta-line">${esc(ui('security.activeHint'))}</p>
          </div>
          <div class="action-row compact">
            <button class="button-secondary" type="button" data-inline-revoke-mode="others" ${otherSessions.length?'':'disabled'}>${esc(ui('security.others'))}</button>
            <button class="button-ghost danger-text" type="button" data-inline-revoke-mode="all" ${valid.length?'':'disabled'}>${esc(ui('security.all'))}</button>
          </div>
        </div>
        <div class="account-session-list">
          ${sortedSessions.map(session=>`<article class="account-session-row${session.current?' is-current':''}">
            <div class="account-session-meta">
              <div class="account-session-title">
                <strong>${esc(session.client || ui('security.browser'))}</strong>
                ${session.current?`<span class="status-badge">${esc(ui('security.current'))}</span>`:''}
                <span class="meta-line">${session.kind==='android'?ui('security.android'):ui('security.web')}</span>
              </div>
              <small>${esc(ui('security.signedIn'))}${esc(date(session.created_at))} · ${esc(ui('security.seen'))}${esc(date(session.last_seen_at))}</small>
            </div>
            <button class="button-ghost" type="button" data-inline-revoke-id="${esc(session.id)}" data-kind="${esc(session.kind)}">${esc(ui('security.logout'))}</button>
          </article>`).join('') || `<p class="meta-line">${esc(ui('security.noActive'))}</p>`}
        </div>
      </div>
      <div class="account-security-subsection">
        <div class="account-group-head">
          <div>
            <h3>${esc(ui('security.activity'))}</h3>
            <p class="meta-line">${esc(ui('security.history'))}</p>
          </div>
          <button class="button-ghost" type="button" data-inline-forgot-password>${esc(ui('security.recovery'))}</button>
        </div>
        <ul class="account-security-events">
          ${events.slice(0,12).map(event=>`<li><span>${esc(eventLabels[event.event_type] || ui('security.event'))}</span><time>${esc(date(event.created_at))}</time></li>`).join('') || `<li class="meta-line">${esc(ui('security.empty'))}</li>`}
        </ul>
      </div>
    `;
    const proxyHost={querySelector:sel=>sel==='[data-task27-status]'?$('accountSecurityInlineStatus'):container.querySelector(sel)};
    const bindInline=(selector,fn)=>{
      container.querySelectorAll(selector).forEach(btn=>btn.addEventListener('click',async()=>{
        if(btn.disabled)return;
        btn.disabled=true;inlineStatus('');
        try{await fn(btn);}
        catch(err){const cancelled=err?.code === 'security_prompt_cancelled';inlineStatus(cancelled?ui('security.cancel'):(err?.message||ui('security.failure')),cancelled?'info':'error');}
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
      const values=await prompt(ui('security.rename'),[{name:'username',label:ui('security.newName'),autocomplete:'username'}]);
      const grant=await stepup('profile_change');
      const saved=await api('/api/account/profile',{username:values.username,expected_revision:latest.revision,grant});
      if(snapshot===key()){
        inlineProfileData=saved;
        const nameEl=$('accountInlineUsernameText');if(nameEl)nameEl.textContent=saved.username;
        const headerName=$('accountProfileUsername');if(headerName)headerName.textContent=saved.username;
        inlineStatus(ui('security.changedName'),'info');
      }
    });
    bindInline('[data-inline-security-email]',()=>handleEmailChangeFlow(data,proxyHost));
    bindInline('[data-inline-security-mfa]',btn=>handleMfaSetupFlow(data,btn.dataset.inlineSecurityMfa,proxyHost));
    bindInline('[data-inline-security-disable]',async()=>{
      await prompt(ui('security.confirmDisable'),[{name:'confirm',label:ui('security.agree'),type:'checkbox'}],{button:ui('security.continue')});
      await invalidate(await api('/api/security/mfa/disable',{grant:await stepup('mfa_change')}),ui('security.disabledLogin'));
    });
    bindInline('[data-inline-security-recovery]',async()=>{
      const result=await api('/api/security/recovery/regenerate',{grant:await stepup('recovery_regenerate')});
      await showCodes(result.recovery_codes);
      await loadInlineSecurity({force:true});
    });
    const revokeInline=async payload=>{
      await prompt(ui('security.confirmLogout'),[{name:'confirm',label:ui('security.logoutSelected'),type:'checkbox'}]);
      const result=await api('/api/security/sessions/revoke',{...payload,grant:await stepup('sessions_revoke')});
      if(result.session_invalidated)await invalidate(result,ui('security.signIn'));
      else await loadInlineSecurity({force:true});
    };
    bindInline('[data-inline-revoke-id]',btn=>revokeInline({mode:'single',id:btn.dataset.inlineRevokeId,kind:btn.dataset.kind}));
    bindInline('[data-inline-revoke-mode]',btn=>revokeInline({mode:btn.dataset.inlineRevokeMode}));
  }
  async function loadInlineSecurity({force=false}={}) {
    const container=$('accountSecurityInlineBody');
    if(!getSession()||!getAccount()){
      setOverviewEmailLabel(ui('security.signedOut'));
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
    setOverviewEmailLabel(ui('security.read'));
    if(container && !inlineSecurityData)container.innerHTML=`<p class="meta-line">${esc(ui('security.reading'))}</p>`;
    inlineSecurityPromise=(async()=>{
      const supported=await isSupported();
      if(snapshot!==key())return null;
      if(!supported){
        setOverviewEmailLabel(ui('security.basic'));
        if(container)container.innerHTML=`<p class="meta-line">${esc(ui('security.basicHint'))}</p>`;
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
        setOverviewEmailLabel(ui('security.readError'));
        if(container)container.innerHTML=`<p class="error">${esc(error?.message||ui('security.failedOverview'))}</p><button class="button-secondary" type="button" id="retryInlineSecurityBtn">${esc(ui('security.reload'))}</button>`;
        $('retryInlineSecurityBtn')?.addEventListener('click',()=>{void loadInlineSecurity({force:true});});
      }
      return null;
    }).finally(()=>{inlineSecurityPromise=null;});
    return inlineSecurityPromise;
  }
  function updateAccount(){const current=key();if(current!==owner){inboxSwipe?.reset();archiving=new Set();inboxSeq++;owner=current;badgeAt=0;lastInboxSyncAt=0;selectedKey='';inboxState=null;inboxOffline=false;inboxCache.clear();inboxPendingReadKeys=new Set();prefsState=null;prefsPromise=null;mailState=null;backupPrecheckState=null;privacyState=null;privacyPreviewState=null;privacyRequestsState=null;inlineSecurityData=null;inlineProfileData=null;inlineSecurityPromise=null;setBadge(0);setOverviewEmailLabel(getSession()&&getAccount()?ui('security.read'):ui('security.signedOut'));for(const id of ['task27Security','task27Inbox','task27Mail','task27Prompt','task27Secrets','task29BackupModal','task30PrivacyModal'])if($(id))closeModal(id,true);}
    void isSupported().then(supported=>{if(current!==key())return;const authenticated=Boolean(getSession()&&getAccount());$('notificationBellBtn')?.classList.toggle('hidden',!authenticated||!supported);$('securityCenterMenuBtn')?.classList.toggle('hidden',!authenticated||!supported);$('openSecurityCenterBtn')?.classList.toggle('hidden',!supported);$('accountBackupOpen')?.classList.toggle('hidden',!authenticated);$('accountPrivacyOpen')?.classList.toggle('hidden',!authenticated);$('finOpenBackupBtn')?.classList.toggle('hidden',!authenticated);$('task27MailOpenBtn')?.classList.toggle('hidden',!getAccount()?.is_admin||!supported||policyConfig?.mail_center_integrated===true);$('forgotPasswordBtn')?.classList.toggle('hidden',!supported);$('adminNewSecretInput')?.closest('.admin-secret-field')?.classList.toggle('hidden',supported);$('adminNewSecretInput')?.closest('.admin-secret-field')?.setAttribute('aria-hidden',String(supported));$('generateAdminSecretBtn')?.classList.toggle('hidden',supported);if($('generateAdminSecretBtn'))$('generateAdminSecretBtn').disabled=supported;if(authenticated&&supported)void refreshBadge();if(authenticated&&!$('accountModal')?.classList.contains('hidden'))void loadInlineSecurity();}).catch(()=>{});}
  let policyRequest = null;
  async function policies() {
    if (policyConfig) return policyConfig;
    if (!policyRequest) {
      policyRequest = fetch('/api/policies', { cache: 'no-store' }).then(async response => {
        if (response.status === 404) return { legacy: true, versions: POLICY_VERSIONS, security_center_ready: false };
        if (!response.ok) throw new Error(ui('security.policy'));
        return response.json();
      }).then(config => {
        policyConfig = config;
        return config;
      }).finally(() => { policyRequest = null; });
    }
    return policyRequest;
  }
  async function isSupported(){return (await policies()).security_center_ready===true;}
  async function registrationConsent(){if(!$('registerTermsConsent')?.checked)throw new Error(ui('security.consent'));return {terms_accepted:true,policy_versions:(await policies()).versions};}
  async function reaccept(){if(consentPromise)return consentPromise;consentPromise=(async()=>{const config=await policies();await prompt(ui('security.update'),[{name:'terms_accepted',label:ui('security.ack'),type:'checkbox'}],{content:`<p><a href="/terms" target="_blank" rel="noopener">${esc(ui('policy.terms'))}</a> · <a href="/privacy" target="_blank" rel="noopener">${esc(ui('policy.privacy'))}</a> · <a href="/security-privacy" target="_blank" rel="noopener">${esc(ui('policy.security'))}</a></p>`});await api('/api/policies/accept',{terms_accepted:true,policy_versions:config.versions});})().finally(()=>{consentPromise=null;});return consentPromise;}
  async function forgotPassword(){
    const node=modal('task27Recovery',ui('security.forgot'));body(node).innerHTML=`<p>${esc(ui('security.forgotHelp'))}</p><button type="button" data-forgot-password>${esc(ui('security.reset'))}</button><button type="button" data-lost-mfa>${esc(ui('security.lost'))}</button>`;status(node,'');openModal('task27Recovery');
    bind(node,'[data-forgot-password]',async()=>{
      const values=await prompt(ui('security.request'),[{name:'username',label:ui('auth.user'),autocomplete:'username'},{name:'email',label:ui('security.verifiedAddress'),type:'email',autocomplete:'email'}],{
        content:`<label>${esc(ui('security.choose'))} <select name="method" id="task27ResetMethod"><option value="email">${esc(ui('security.byEmail'))}</option><option value="totp">${esc(ui('security.totp'))}</option><option value="recovery">${esc(ui('security.codes'))}</option></select></label><p class="task27-note">${esc(ui('security.privacyHint'))}</p>`,
        onMount:panel=>{
          const select=panel.querySelector('#task27ResetMethod'),emailInput=panel.querySelector('[name="email"]'),emailWrap=emailInput?.closest('label');
          const sync=()=>{const byEmail=(select?.value||'email')==='email';if(emailInput){emailInput.required=byEmail;if(!byEmail)emailInput.value='';}if(emailWrap)emailWrap.hidden=!byEmail;};
          select?.addEventListener('change',sync);sync();
        }
      });
      const method=values.method || 'email';
      const start=await publicApi('/api/security/password/request',{username:values.username,email:method==='email'?(values.email||''):'',method});
      const result=await prompt(ui('security.resetVerify'),[{name:'code',label:method==='email'?ui('security.mailCode'):method==='totp'?ui('security.digits'):ui('security.codes'),autocomplete:'one-time-code'},{name:'new_secret',label:ui('security.new'),type:'password',autocomplete:'new-password'},{name:'confirm_secret',label:ui('security.repeat'),type:'password',autocomplete:'new-password'}],{message:start.request_accepted===true ? (method==='email'?ui('security.emailReceived'):ui('security.recoveryReceived')):start.message});
      await publicApi('/api/security/password/reset',{challenge:start.challenge,...result});status(node,ui('security.resetDone'),'info');
    });
    bind(node,'[data-lost-mfa]',async()=>{const values=await prompt(ui('security.separate'),[{name:'username',label:ui('auth.user')},{name:'password',label:ui('security.currentPassword'),type:'password',autocomplete:'current-password'}],{message:ui('security.separateHint')});const start=await publicApi('/api/security/mfa/recover/request',values);const code=(await prompt(ui('security.verifyCode'),[{name:'code',label:ui('security.recoveryCode'),autocomplete:'one-time-code'}])).code;await publicApi('/api/security/mfa/recover/confirm',{challenge:start.challenge,code});status(node,ui('security.restored'));});
  }
  async function openMail(){
    if((await policies()).mail_center_integrated){
      const tab=document.querySelector('[data-admin-view="adminEmailView"]');
      if(!tab||!policyConfig.mail_center_ready)throw new Error(dataText('dataUI.emailUnavailable'));
      tab.click();return;
    }
    const node=modal('task27Mail',dataText('dataUI.email'));openModal('task27Mail');body(node).textContent=dataText('dataUI.loadingMail');status(node,'');
    try{mailState=await apiGet('/api/admin/email/drafts');await renderMail(node);}catch(error){status(node,error.message);}
  }
  async function renderMail(node){
    body(node).innerHTML=`<p>${esc(dataText('dataUI.from', {a:mailState.from,b:mailState.reply_to}))}</p><p>${esc(dataText('dataUI.mailHint'))}</p><form class="stack-form" id="task27MailForm"><label class="field-label"><span>${esc(dataText('dataUI.search'))}</span><input id="task27MailSearch" type="search" maxlength="40"></label><button type="button" data-mail-search>${esc(dataText('dataUI.searchUsers'))}</button><div class="task27-mail-recipients" id="task27MailRecipients"></div><label class="field-label"><span>${esc(dataText('dataUI.subject'))}</span><input name="subject" maxlength="120" required></label><label class="field-label"><span>${esc(dataText('dataUI.body'))}</span><textarea name="body" maxlength="4000" required></textarea></label><button class="primary" type="submit">${esc(dataText('dataUI.saveDraft'))}</button></form><h3>${esc(dataText('dataUI.drafts'))}</h3><div class="task27-mail-records">${mailState.drafts.map(draft=>`<article><h4>${esc(draft.subject)}</h4><p>${esc(dataText('dataUI.recipients', {a:mailLabels[draft.status],b:draft.recipient_ids.length}))}</p><p>${esc(dataText('dataUI.mailId', {a:draft.thread_id}))}</p><div>${mailState.jobs.filter(job=>job.draft_id===draft.id).map(job=>`<p>${esc(dataText('dataUI.attempts', {a:mailLabels[job.status],b:job.attempts,c:job.error_code?' · '+job.error_code:''}))}</p>`).join('')}</div>${draft.status==='draft'||draft.status==='partial'?`<button type="button" data-mail-preview="${esc(draft.id)}">${esc(dataText('dataUI.preview', {a:draft.status==='partial'?dataText('dataUI.retry'):dataText('dataUI.send')}))}</button>`:''}</article>`).join('') || `<p>${esc(dataText('dataUI.noMail'))}</p>`}</div>`;
    bind(node,'[data-mail-search]',async()=>{const result=await apiGet(`/api/admin/email/recipients?q=${encodeURIComponent($('task27MailSearch').value)}`);$('task27MailRecipients').innerHTML=result.recipients.map(user=>`<label class="admin-checkbox"><input type="checkbox" value="${esc(user.id)}">${esc(user.username)}</label>`).join('')||`<p>${esc(dataText('dataUI.noUsers'))}</p>`;});
    $('task27MailForm').addEventListener('submit',async event=>{event.preventDefault();const button=event.submitter;button.disabled=true;try{const form=new FormData(event.currentTarget);await api('/api/admin/email/drafts',{subject:form.get('subject'),body:form.get('body'),recipient_ids:[...$('task27MailRecipients').querySelectorAll('input:checked')].map(input=>input.value)});await openMail();}catch(error){status(node,error.message);}finally{button.disabled=false;}});
    bind(node,'[data-mail-preview]',async button=>{const preview=await api('/api/admin/email/preview',{id:button.dataset.mailPreview});const draft=preview.draft;await prompt(draft.status==='partial'?dataText('dataUI.controlled'):dataText('dataUI.service'),[{name:'confirm',label:dataText('dataUI.mailConfirm',{a:preview.recipients.length}),type:'checkbox'}],{get message(){return dataText('dataUI.mailWarning')},content:`<article><h3>${esc(draft.subject)}</h3><p>${preview.recipients.map(r=>esc(r.username+' · '+r.email_masked)).join('<br>')}</p><p class="task27-message-body">${esc(draft.body)}</p></article>`,button:dataText('dataUI.reauth')});await api('/api/admin/email/send',{id:draft.id,revision:draft.revision,preview:preview.preview,confirm:true,retry:draft.status==='partial',grant:await stepup(`email_send:${draft.id}:${draft.revision}`)});await openMail();});
  }
  const privacyStatusLabels={
    get requested(){return dataText('dataUI.prepared')},
    get verified(){return dataText('dataUI.authorized')},
    get access_revoked(){return dataText('dataUI.revoked')},
    get cleanup_pending(){return dataText('dataUI.cleaning')},
    get completed(){return dataText('dataUI.deleted')},
    get retry_pending(){return dataText('dataUI.pendingR2')},
    get partially_completed(){return dataText('dataUI.partial')},
    get blocked_by_retention(){return dataText('dataUI.retained')},
    get failed(){return dataText('dataUI.cleanupFailed')},
    get cancelled(){return dataText('dataUI.stopped')},
  };
  const privacyCountSummary=(counts={})=>Object.entries(counts).filter(([k])=>k!=='total_items').map(([k,v])=>`${k}: ${v}`).join(' · ');
  async function loadPrivacyData() {
    const [overview,requests]=await Promise.all([apiGet('/api/privacy/v1/overview'),apiGet('/api/privacy/v1/requests')]);
    privacyState=overview;privacyRequestsState=requests;
    return overview;
  }
  async function openPrivacyCenter(initialTab='') {
    if(initialTab)privacyTab=initialTab;
    const snapshot=key(),node=modal('task30PrivacyModal',ui('security.privacy'));
    privacyPreviewState=null;
    body(node).innerHTML=`<p class="task27-note">${esc(dataText('dataUI.reading'))}</p>`;
    status(node,'');
    openModal('task30PrivacyModal');
    try {
      await loadPrivacyData();
      if(snapshot!==key())return;
      renderPrivacyCenter(node);
    } catch(error) {
      status(node,error?.message||dataText('dataUI.readError'));
    }
  }
  function renderPrivacyCenter(node) {
    if(!privacyState)return;
    const field=(item,key)=>privacyField(item,key,privacyState.catalog_version);
    const tabs=[
      ['data',dataText('dataUI.data')],
      ['consents',dataText('dataUI.consent')],
      ['erasure',dataText('dataUI.erase')],
      ['requests',dataText('dataUI.requests')],
    ];
    const navHtml=`<div class="sc-privacy-tabs" role="tablist" aria-label="${esc(dataText('dataUI.sections'))}">${tabs.map(([id,label])=>`<button type="button" role="tab" aria-selected="${privacyTab===id?'true':'false'}" class="sc-privacy-tab ${privacyTab===id?'is-active':''}" data-privacy-tab="${id}">${esc(label)}</button>`).join('')}</div>`;
    let panelHtml='';
    const lifecycle=privacyState.lifecycle;
    const retention=lifecycle?.days ? dataText('dataUI.retainedDays',{a:lifecycle.days})
      : lifecycle?.reason==='lifetime' ? dataText('dataUI.lifetime')
      : lifecycle?.reason==='staff' ? dataText('dataUI.staff') : '';
    const lastLogin=dataText('dataUI.lastActive',{a:lifecycle?.lastLogin?date(lifecycle.lastLogin):dataText('dataUI.noLogin')});
    const notice=lifecycle?.state==='scheduled' ? dataText('dataUI.inactiveDate',{a:date(lifecycle.expectedAt)})
      : lifecycle?.state==='exempt' ? dataText('dataUI.inactiveExempt')
      : [lifecycle?.reviewAt && dataText('dataUI.retentionReview',{a:date(lifecycle.reviewAt)}),dataText('dataUI.inactiveReview')].filter(Boolean).join(' ');
    const amount=value=>{const digits=String(value).padStart(7,'0');return digits.slice(0,-6)+'.'+digits.slice(-6);};
    if(privacyTab==='data') {
      panelHtml=`<div class="sc-privacy-banner"><p>${esc(dataText('dataUI.baseline'))}<strong>${esc(privacyState.policy_version)}</strong> ${esc(dataText('dataUI.account'))}<strong>${esc(privacyState.account?.username||'')}</strong>${esc(dataText('dataUI.isolated'))}</p>${lifecycle?`<p id="accountLifecycle" class="task27-note">${esc(lastLogin)}<br>${esc(retention)}<br>${esc(notice)}</p>`:''}${privacyState.last_cleanup_run?`<p class="task27-note">${esc(dataText('dataUI.scheduled', {a:privacyState.last_cleanup_run.status,b:date(privacyState.last_cleanup_run.finished_at||privacyState.last_cleanup_run.started_at)}))}</p>`:''}</div>
        <div class="sc-privacy-grid">${(privacyState.categories||[]).map(cat=>`<article class="sc-privacy-card" data-privacy-category="${esc(cat.key)}">
          <div class="sc-privacy-card-head"><h3>${esc(field(cat,'title'))}</h3><span class="sc-privacy-pill">${esc(field(cat,'retention_badge')||dataText('dataUI.keepPolicy'))}</span></div>
          <p>${esc(field(cat,'summary'))}</p>
          <p class="task27-note"><strong>${esc(dataText('dataUI.location'))}</strong>${esc(field(cat,'residency_label'))}</p>
          <p class="task27-note"><strong>${esc(dataText('dataUI.cloudCount'))}</strong>${esc(dataText('dataUI.count', {a:Number(cat.cloud_counts?.total_items||0),b:privacyCountSummary(cat.cloud_counts)||dataText('dataUI.zero')}))}</p>
          <p class="task27-note"><strong>${esc(dataText('dataUI.retention'))}</strong>${esc(field(cat,'retention_policy'))}</p>
          ${cat.erasure_generation?`<p class="task27-note">${esc(dataText('dataUI.generation', {a:Number(cat.erasure_generation),b:date(cat.last_erasure_at)}))}</p>`:''}
          ${cat.active_request?`<p class="sc-privacy-active-tag">${esc(dataText('dataUI.active', {a:privacyStatusLabels[cat.active_request.status]||cat.active_request.status}))}</p>`:''}
          ${(cat.retention_exceptions||[]).length?`<p class="task27-note"><strong>${esc(dataText('dataUI.exceptions'))}</strong>${cat.retention_exceptions.map(e=>esc(field(e,'label'))).join('、')}</p>`:''}
          <div class="action-row">${cat.can_export_via_task29?`<button type="button" class="button-secondary" data-privacy-open-backup>${esc(dataText('dataUI.backupLink'))}</button>`:''}<button type="button" class="button-secondary" data-privacy-goto-erase="${esc(cat.key)}">${esc(dataText('dataUI.deleteCategory'))}</button></div>
        </article>`).join('')}</div>`;
    } else if(privacyTab==='consents') {
      const consents=privacyState.consents||[];
      const deviceDisclosures=privacyState.device_permissions_disclosure||[];
      const essential=privacyState.essential_processing||[];
      panelHtml=`<section class="sc-privacy-section"><h3>${esc(dataText('dataUI.optional'))}</h3>
        <div class="sc-privacy-list">${consents.map(c=>`<article class="sc-privacy-card" data-consent-card="${esc(c.key)}">
          <div class="sc-privacy-card-head"><h4>${esc(field(c,'title'))}</h4><span class="sc-privacy-pill ${c.granted?'is-on':'is-off'}">${c.granted?dataText('dataUI.on'):dataText('dataUI.off')}</span></div>
          <p>${esc(field(c,'description'))}</p>
          <p class="task27-note"><strong>${esc(dataText('dataUI.effect'))}</strong>${esc(field(c,'revoke_effect'))}</p>
          ${c.key==='active_shares_and_grants'?`<p class="task27-note">${esc(dataText('dataUI.shares', {a:Number(c.active_temporary_shares||0),b:Number(c.active_file_shares||0),c:Number(c.active_upload_sessions||0)}))}</p>`:''}
          ${c.requires_os_action?`<p class="sc-privacy-warn-inline"><strong>${esc(dataText('dataUI.deviceScope'))}</strong>${esc(field(c,'os_action_notice'))}</p>`:''}
          <div class="action-row">
            ${c.key==='active_shares_and_grants'?`<button type="button" data-privacy-consent="${esc(c.key)}" data-next-granted="false" ${Number(c.total_active_grants||0)>0?'':'disabled'}>${esc(dataText('dataUI.revokeAll'))}</button>`:
              `<button type="button" data-privacy-consent="${esc(c.key)}" data-next-granted="${c.granted?'false':'true'}">${c.granted?dataText('dataUI.revoke'):dataText('dataUI.allow')}</button>`}
          </div>
        </article>`).join('')}</div></section>
        <section class="sc-privacy-section"><h3>${esc(dataText('dataUI.device'))}</h3>
        <div class="sc-privacy-list">${deviceDisclosures.map(d=>`<article class="sc-privacy-card">
          <div class="sc-privacy-card-head"><h4>${esc(field(d,'title'))}</h4><span class="sc-privacy-pill">${esc(field(d,'platform'))}</span></div>
          <p class="task27-note">${esc(field(d,'how_to_revoke')||field(d,'note')||'')}</p>
        </article>`).join('')}</div></section>
        <section class="sc-privacy-section"><h3>${esc(dataText('dataUI.essential'))}</h3>
        <div class="sc-privacy-list">${essential.map(e=>`<article class="sc-privacy-card">
          <h4>${esc(field(e,'title'))}</h4><p class="task27-note"><strong>${esc(dataText('dataUI.basis'))}</strong>${esc(field(e,'basis'))}</p><p>${esc(field(e,'description'))}</p>
        </article>`).join('')}</div></section>`;
    } else if(privacyTab==='erasure') {
      const cats=privacyState.categories||[];
      const prev=privacyPreviewState;
      panelHtml=`<section class="sc-privacy-section"><h3>${esc(dataText('dataUI.scopeSelect'))}</h3>
        <p class="task27-note">${esc(dataText('dataUI.consequences'))}</p>
        <div class="sc-privacy-erase-options">
          <label class="admin-checkbox"><input type="radio" name="privacyEraseScope" value="category" ${!prev||prev.scope_type==='category'?'checked':''}> ${esc(dataText('dataUI.byCategory'))}</label>
          <label class="admin-checkbox"><input type="radio" name="privacyEraseScope" value="account" ${prev?.scope_type==='account'?'checked':''}> ${esc(dataText('dataUI.close'))}</label>
        </div>
        <div class="sc-privacy-cat-checks" id="privacyCategoryCheckboxes">${cats.map(cat=>`<label class="admin-checkbox"><input type="checkbox" value="${esc(cat.key)}" ${prev?.categories?.includes(cat.key)?'checked':''}> <span><strong>${esc(field(cat,'title'))}</strong>${esc(dataText('dataUI.cloud', {a:Number(cat.cloud_counts?.total_items||0)}))}</span></label>`).join('')}</div>
        <div class="action-row"><button type="button" class="primary" data-privacy-preview>${esc(dataText('dataUI.step1'))}</button><button type="button" class="button-secondary" data-privacy-open-backup>${esc(dataText('dataUI.before'))}</button></div>
        ${prev?`<div class="sc-privacy-preview-box" id="privacyPreviewBox">
          <h4>${esc(dataText('dataUI.impact'))}</h4>
          <p class="danger-note">${esc(dataText('dataUI.warning'))}</p>
          <p><strong>${esc(dataText('dataUI.scopeLabel'))}</strong>${esc(prev.categories.join(', '))} · <strong>${esc(dataText('dataUI.objects'))}</strong>${esc(dataText('dataUI.files', {a:Number(prev.r2_objects_count||0)}))} · <strong>${esc(dataText('dataUI.uploads'))}</strong>${esc(dataText('dataUI.files', {a:Number(prev.multipart_uploads_count||0)}))}</p>
          ${prev.admin_protected?`<p class="sc-privacy-warn-inline">${esc(dataText('dataUI.protected'))}</p>`:''}
          ${(prev.impact_summary||[]).map(i=>`<p class="task27-note">· <strong>${esc(i.title)}：</strong>${esc(i.immediate_effect)}</p>`).join('')}
          ${(prev.retention_exceptions||[]).length?`<div class="sc-privacy-warn-inline"><strong>${esc(dataText('dataUI.retainedReason'))}</strong><ul>${prev.retention_exceptions.map(e=>`<li>${esc(field(e,'label'))}：${esc(field(e,'user_facing_reason'))}</li>`).join('')}</ul></div>`:''}
          <label class="field-label"><span>${esc(dataText('dataUI.exact'))}<code>${esc(prev.required_confirmation)}</code></span><input id="privacyConfirmInput" type="text" maxlength="80" placeholder="${esc(prev.required_confirmation)}" autocomplete="off"></label>
          ${prev.wallet_split?`<p class="danger-note" id="accountClosureAmounts">${esc(dataText('dataUI.walletParts',{a:amount(prev.wallet_split.paid),b:amount(prev.wallet_split.gift)}))}</p>`:''}
          ${prev.ds_wallet_acknowledgement_required?`<p class="danger-note" id="dsErasureWalletNotice">${esc(dataText('dataUI.wallet'))}</p>
          <label class="admin-checkbox"><input type="checkbox" id="dsErasureWalletAcknowledgement" aria-describedby="dsErasureWalletNotice"> ${esc(dataText('dataUI.understand'))}</label>`:''}
          <div class="action-row"><button type="button" class="primary" data-privacy-commit>${esc(dataText('dataUI.step2'))}</button><button type="button" class="button-secondary" data-privacy-cancel-preview>${esc(dataText('dataUI.abort'))}</button></div>
        </div>`:''}
      </section>`;
    } else if(privacyTab==='requests') {
      const reqs=privacyRequestsState?.requests||privacyState.recent_requests||[];
      const exports=privacyRequestsState?.exports||[];
      panelHtml=`<section class="sc-privacy-section">
        <div class="action-row"><button type="button" class="button-secondary" data-privacy-refresh>${esc(dataText('dataUI.refresh'))}</button></div>
        <h3>${esc(dataText('dataUI.history'))}</h3>
        <div class="sc-privacy-list">${reqs.map(r=>`<article class="sc-privacy-card" data-privacy-req="${esc(r.id)}">
          <div class="sc-privacy-card-head"><strong>${esc(r.request_type==='consent_revocation'?dataText('dataUI.withdrawal'):r.request_type==='account_erasure'?dataText('dataUI.erasure'):dataText('dataUI.categoryErase'))}</strong><span class="sc-privacy-pill ${r.status==='completed'?'is-on':r.status==='retry_pending'||r.status==='failed'?'is-warn':''}">${esc(privacyStatusLabels[r.status]||r.status)}</span></div>
          <p class="task27-note">${esc(dataText('dataUI.requestId'))}<code>${esc(r.id)}</code> ${esc(dataText('dataUI.categories', {a:(r.categories||[]).join(', ')}))}</p>
          <p class="task27-note">${esc(dataText('dataUI.submitted', {a:date(r.created_at),b:r.access_revoked_at?' '+dataText('dataUI.lostAccess',{a:date(r.access_revoked_at)}):'',c:r.completed_at?' '+dataText('dataUI.completed',{a:date(r.completed_at)}):''}))}</p>
          ${r.error_message?`<p class="sc-privacy-warn-inline">${esc(r.error_message)}</p>`:''}
          ${(r.exceptions||[]).length?`<p class="task27-note">${esc(dataText('dataUI.reasons', {a:r.exceptions.map(e=>field(e,'label')).join('、')}))}</p>`:''}
          <div class="action-row">
            <button type="button" class="button-secondary" data-privacy-detail="${esc(r.id)}">${esc(dataText('dataUI.view'))}</button>
            ${r.status==='retry_pending'?`<button type="button" class="primary" data-privacy-retry="${esc(r.id)}">${esc(dataText('dataUI.retryNow'))}</button>`:''}
          </div>
          <div class="sc-privacy-detail-slot" data-privacy-detail-slot="${esc(r.id)}" hidden></div>
        </article>`).join('')||`<p class="task27-note">${esc(dataText('dataUI.empty'))}</p>`}</div>
        <h3>${esc(dataText('dataUI.exports'))}</h3>
        <div class="sc-privacy-list">${exports.map(ex=>`<article class="sc-privacy-card">
          <p><strong>${esc(dataText('dataUI.exportFormat', {a:String(ex.format||'').toUpperCase()}))}</strong> · <code>${esc(ex.id)}</code> · ${esc(date(ex.created_at))}</p>
          <p class="task27-note">${esc(dataText('dataUI.selectedScope', {a:(ex.scopes||[]).join(', ')}))}</p>
        </article>`).join('')||`<p class="task27-note">${esc(dataText('dataUI.emptyExports'))}</p>`}</div>
      </section>`;
    }
    body(node).innerHTML=`${navHtml}<div class="sc-privacy-panel">${panelHtml}</div>`;
    bind(node,'[data-privacy-tab]',async b=>{privacyTab=b.dataset.privacyTab||'data';renderPrivacyCenter(node);});
    bind(node,'[data-privacy-open-backup]',()=>{closeModal('task30PrivacyModal',true);void openBackupCenter();});
    bind(node,'[data-privacy-goto-erase]',b=>{privacyTab='erasure';privacyPreviewState={scope_type:'category',categories:[b.dataset.privacyGotoErase],required_confirmation:`DELETE ${String(b.dataset.privacyGotoErase||'').toUpperCase()}`,stepup_scope:'privacy_data_delete',impact_summary:[],retention_exceptions:[]};renderPrivacyCenter(node);const cb=node.querySelector(`#privacyCategoryCheckboxes input[value="${CSS.escape(b.dataset.privacyGotoErase||'')}"]`);if(cb)cb.checked=true;});
    bind(node,'[data-privacy-consent]',async b=>{
      const consentKey=b.dataset.privacyConsent,nextGranted=b.dataset.nextGranted==='true';
      if(!nextGranted){await prompt(dataText('dataUI.confirmRevoke'),[{name:'confirm',get label(){return dataText('dataUI.ack')},type:'checkbox'}],{button:dataText('dataUI.yes')});}
      await api('/api/privacy/v1/consents',{consent_key:consentKey,granted:nextGranted});
      if(consentKey==='active_shares_and_grants'&&!nextGranted) await onRoomsErased(true);
      await loadPrivacyData();
      renderPrivacyCenter(node);
      status(node,nextGranted?dataText('dataUI.enabled'):dataText('dataUI.withdrawn'),'info');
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
      status(node,dataText('dataUI.created'),'info');
    });
    bind(node,'[data-privacy-cancel-preview]',async()=>{
      if(!privacyPreviewState?.request_id)return;
      await api('/api/privacy/v1/erasure/cancel',{request_id:privacyPreviewState.request_id});
      privacyPreviewState=null;
      await loadPrivacyData();
      renderPrivacyCenter(node);
      status(node,dataText('dataUI.noChanges'),'info');
    });
    bind(node,'[data-privacy-commit]',async()=>{
      if(!privacyPreviewState)return;
      const conf=$('privacyConfirmInput')?.value?.trim()||'';
      if(conf!==privacyPreviewState.required_confirmation)throw new Error(dataText('dataUI.enterExact',{a:privacyPreviewState.required_confirmation}));
      const walletAck=$('dsErasureWalletAcknowledgement');
      if(walletAck && !walletAck.checked){walletAck.focus();throw new Error(dataText('dataUI.confirmWallet'));}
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
      if(!res.account_deleted&&privacyPreviewState.categories?.includes('learning'))onLearningErased();
      if(!res.account_deleted&&privacyPreviewState.categories?.includes('temporary')) await onRoomsErased(false);
      privacyPreviewState=null;
      if(res.account_deleted){
        await invalidate(res,dataText('dataUI.erased'));
        return;
      }
      privacyTab='requests';
      await loadPrivacyData();
      renderPrivacyCenter(node);
      status(node,dataText('dataUI.accepted',{a:privacyStatusLabels[res.request?.status]||res.request?.status}),'info');
    });
    bind(node,'[data-privacy-refresh]',async()=>{await loadPrivacyData();renderPrivacyCenter(node);});
    bind(node,'[data-privacy-retry]',async b=>{
      const res=await api('/api/privacy/v1/erasure/retry',{request_id:b.dataset.privacyRetry});
      await loadPrivacyData();
      renderPrivacyCenter(node);
      status(node,dataText('dataUI.retried',{a:privacyStatusLabels[res.request?.status]||res.request?.status}),'info');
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
  mountConsent($('supportConsentCenter'),{api,apiGet,key});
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
