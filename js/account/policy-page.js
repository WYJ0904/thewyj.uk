import { installLanguage, t } from '../core/i18n.js?release=20261219-aeris-task62-fluid-navigation';
export function updateCopyrightYear(root = document, date = new Date()) {
  const year = String(Math.max(2025,date.getFullYear()));
  root.querySelectorAll('[data-copyright-year]').forEach(node=>{ node.textContent=year; });
}
updateCopyrightYear();

if (document.body?.classList.contains('policy-document')) {
  const host = document.getElementById('policyLanguage');
  const title = document.querySelector('[data-msg="policy.missing"]') ? 'policy.missing' :
    { '/terms':'policy.terms', '/privacy':'policy.privacy', '/security-privacy':'policy.security' }[location.pathname];
  const updateTitle = () => { if (title) document.title = t(title) + ' · Aeris'; };
  installLanguage({hosts: host ? [host] : []}).account();
  updateTitle();
  document.addEventListener('aeris-language-change', updateTitle);
}
