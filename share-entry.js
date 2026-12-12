// Pages serves the same /transfer document with or without a recipient fragment.
const [, route, type, id] = location.pathname.split('/');
const transfer = route === 'transfer' && location.hash.startsWith('#share=');
if ((route === 'transfer' && !transfer) || type === 'room') {
  await import('./app.js?release=20261212-aeris-study-planner40');
} else {
  const get = id => document.getElementById(id);
  const shell = get('appShell');
  document.documentElement.removeAttribute('data-interface-policy');
  try {
    const theme = localStorage.getItem('wyj_theme_preference_v1');
    if (['light','dark'].includes(theme)) document.documentElement.dataset.theme = theme;
  } catch { /* System theme remains available with storage disabled. */ }
  document.body.dataset.sharePage = transfer ? 'transfer' : 'temporary';
  get('entryScreen')?.remove();
  shell.classList.remove('app-shell-pending');
  shell.classList.add('app-shell-ready');
  shell.setAttribute('aria-hidden','false');
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  if (transfer) {
    const {createTransferController} = await import('./js/transfer/app.js?release=20261212-aeris-study-planner40');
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
    const {showTemporaryShare} = await import('./js/tools/share-viewer.js?release=20261212-aeris-study-planner40');
    get('shareLoginBtn').onclick = () => location.assign('/');
    showTemporaryShare(type,id);
  }
}
