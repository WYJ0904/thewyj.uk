import { installLanguage } from '../core/i18n.js?release=20261212-aeris-task45-local';
export function updateCopyrightYear(root = document, date = new Date()) {
  const year = String(Math.max(2025,date.getFullYear()));
  root.querySelectorAll('[data-copyright-year]').forEach(node=>{ node.textContent=year; });
}
updateCopyrightYear();

if (document.body?.classList.contains('policy-document')) {
  installLanguage({hosts: []}).account();
}
