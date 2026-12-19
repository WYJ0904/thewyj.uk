import { formatDateTime } from './js/core/locale.js?release=20261219-aeris-task62-fluid-navigation';
import { installLanguage, setMessageText, t } from './js/core/i18n.js?release=20261219-aeris-task62-fluid-navigation';
// Pages serves the same /transfer document with or without a recipient fragment.
const [, route, type, id] = location.pathname.split('/');
const transfer = route === 'transfer' && location.hash.startsWith('#share=');
// Resolve the same durable identity as app.js before selecting the guest vault.
// Signed-in users, native clients and legacy rooms retain the full session lifecycle.
const encrypted = type === 'room' && /^r38_[0-9a-f]{32}$/.test(id);
const roomModules = encrypted && Promise.all([
  import('./js/tools/room.js?release=20261219-aeris-task62-fluid-navigation'),
  import('./js/core/session.js?release=20261219-aeris-task62-fluid-navigation'),
  import('./js/core/api.js?release=20261219-aeris-task62-fluid-navigation'),
  import('./js/tools/share-viewer.js?release=20261219-aeris-task62-fluid-navigation'),
]);
const guestRoom = encrypted && !await (await roomModules)[1].restoreDurableAccountSession();
if (route === 'share' && type === 'pk') {
  location.replace('/language' + (/^#pk=[A-F0-9]{16}$/.test(location.hash) ? location.hash : ''));
} else if ((route === 'transfer' && !transfer) || (type === 'room' && !guestRoom)) {
  await import('./app.js?release=20261219-aeris-task62-fluid-navigation');
} else {
  const get = id => document.getElementById(id);
  const shell = get('appShell');
  document.documentElement.removeAttribute('data-interface-policy');
  try {
    const theme = localStorage.getItem('wyj_theme_preference_v1');
    if (['light','dark'].includes(theme)) document.documentElement.dataset.theme = theme;
  } catch { /* System theme remains available with storage disabled. */ }
  document.body.dataset.sharePage = transfer ? 'transfer' : guestRoom ? 'room' : 'temporary';
  get('entryScreen')?.remove();
  shell.classList.remove('app-shell-pending');
  shell.classList.add('app-shell-ready');
  shell.setAttribute('aria-hidden','false');
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  const languageHost = document.createElement('div');
  languageHost.className = 'language-control recipient-language';
  document.body.prepend(languageHost);
  installLanguage({ hosts: [languageHost] }).account();
  if (guestRoom) {
    const [{mountTemporaryRoom}, session, {createApiClient}, {showQrCode}] = await roomModules;
    const viewer = get('shareViewer');
    shell.replaceChildren(viewer);
    viewer.classList.remove('hidden');
    viewer.setAttribute('aria-hidden','false');
    setMessageText(get('shareViewerTitle'), 'toolRun.invitation');
    get('sharePasswordField').classList.add('hidden');
    get('openShareBtn').hidden = true;
    get('shareLoginBtn').onclick = () => location.assign('/');
    const {publicApi, uploadBinaryApi} = createApiClient({
      getSession: () => "",
      markNetworkFailure() {},
      handleSessionExpired() { location.reload(); },
      handleMembershipRequired() {},
      backendErrorMessage: () => t('feedbackUI.network'),
      markBackendReachable() {},
    });
    const room = mountTemporaryRoom({
      root:get('shareViewerExtra'), shareId:id, showQrCode,
      bridge:{ publicApi, uploadBinaryApi, isAuthenticated:()=>false, formatDate:value=>formatDateTime(new Date(value), {dateStyle:'medium',timeStyle:'medium'}) },
    });
    session.subscribeAccountSessionChanges(() => location.reload());
    window.addEventListener('pagehide',room.dispose,{once:true});
  } else if (transfer) {
    const {createTransferController} = await import('./js/transfer/app.js?release=20261219-aeris-task62-fluid-navigation');
    const page = get('transferPage');
    const modal = get('transferPasswordModal');
    shell.replaceChildren(page, modal, get('authPanel'), get('sessionRecovery'));
    page.querySelector('.transfer-header')?.remove();
    page.classList.remove('hidden');
    const files = get('transferShareFiles');
    get('transferRecipientBar').after(get('transferMessage'));
    files.after(get('transferSharePublicBox'));
    const password = get('transferSharePasswordInput');
    const observer = new MutationObserver(() => {
      page.inert = !modal.classList.contains('hidden');
      if (page.inert) password.focus();
    });
    observer.observe(modal,{attributes:true,attributeFilter:['class']});
    page.setAttribute('aria-hidden','false');
    const controller = createTransferController({ navigate: path => location.assign(path) });
    window.addEventListener('pagehide', controller.hide);
    window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#share=')) location.reload(); });
    window.addEventListener('storage', e => { if (!e.key || e.key === 'wyjAccountSession') location.reload(); });
    await controller.show();
  } else {
    const {showTemporaryShare} = await import('./js/tools/share-viewer.js?release=20261219-aeris-task62-fluid-navigation');
    get('shareLoginBtn').onclick = () => location.assign('/');
    showTemporaryShare(type,id);
  }
}
