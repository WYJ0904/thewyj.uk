import { translate, LANGUAGES, displayLanguage } from './locale.js?release=20261219-aeris-task62-fluid-navigation';
import { messages } from './messages.js?release=20261219-aeris-task62-fluid-navigation';
import { createLanguagePreference } from './language-preference.js?release=20261219-aeris-task62-fluid-navigation';

export const t = (id, params) => translate(messages, id, params);

const liveText = new WeakMap();
export function setMessageText(element, id, params) {
  if (!id) {
    liveText.delete(element);
    delete element.dataset.liveMsg;
    element.textContent = '';
    return;
  }
  element.textContent = t(id,params?.());
  element.dataset.liveMsg = id;
  liveText.set(element, {text:element.firstChild,params});
}

export function bindMessages(root, sections = {}) {
  const bindings = [];
  for (const element of root.querySelectorAll('[data-msg]')) {
    if (element.closest('head') && (location.pathname.startsWith('/share/') || location.pathname === '/transfer')) continue;
    for (const part of element.dataset.msg.split(' ')) {
      const [name, key] = part.split('=');
      const id = key || name;
      const [section, localId] = id.split('.');
      const local = Object.hasOwn(sections, section) && sections[section];
      if (!(local ? Object.hasOwn(local, localId) : Object.hasOwn(messages, id))) continue; // Keep the original HTML on version mismatch.
      const text = !key && element.firstChild;
      if (!key && (element.childNodes.length !== 1 || text.nodeType !== Node.TEXT_NODE)) continue;
      // An application controller may replace the placeholder after first paint.
      let last = key ? element.getAttribute(name) : text.data;
      bindings.push(() => {
        if (key ? element.getAttribute(name) !== last : text.parentNode !== element || text.data !== last) return;
        const next = local ? translate(local, localId) : t(id);
        if (last === next) return;
        if (key) element.setAttribute(name, next);
        else text.data = next;
        last = next;
      });
    }
  }
  const apply = () => { for (const update of bindings) update(); };
  if (displayLanguage() !== 'zh-CN') apply();
  return apply;
}

export function installLanguage({ hosts, initialLanguage = '', api, apiGet, canSync }) {
  const updateLabels = bindMessages(document);
  const controls = [];
  for (const host of hosts.filter(Boolean)) {
    const select = document.createElement('select');
    select.dataset.dsSelect = 'native';
    select.className = 'display-language';
    for (const [index, code] of LANGUAGES.entries()) {
      const option = new Option(['简体中文', 'English', '日本語'][index], code);
      option.lang = code;
      select.add(option);
    }
    select.addEventListener('change', () => preference.choose(select.value));
    host.append(select);
    controls.push(select);
  }
  const status = document.getElementById('languageSyncStatus');
  const confirm = document.getElementById('languageConflict');
  const retry = document.getElementById('languageRetry');
  let reportedLanguage;
  const preference = createLanguagePreference({
    languages: navigator.languages || [navigator.language], initialLanguage, api, apiGet, canSync,
    render(locale, state) {
      if (displayLanguage() !== locale) {
        document.documentElement.lang = locale;
        updateLabels();
        for (const node of document.querySelectorAll('[data-live-msg]')) {
          const {text,params} = liveText.get(node) || {};
          if (text && text === node.firstChild) text.data = t(node.dataset.liveMsg,params?.());
        }
        document.dispatchEvent(new Event('aeris-language-change'));
      }
      if (locale !== reportedLanguage && window.AerisDisplayLanguage?.postMessage) {
        window.AerisDisplayLanguage.postMessage(locale);
        reportedLanguage = locale;
      }
      for (const select of controls) {
        select.value = locale;
        select.parentElement.dataset.language = {'zh-CN':'中文', en:'EN', ja:'日本語'}[locale];
        select.setAttribute('aria-label', t('language.label'));
      }
      if (status) status.textContent = state ? t('language.' + state) : '';
      if (confirm) confirm.hidden = state !== 'conflict';
      if (retry) retry.hidden = !['pending','unavailable'].includes(state);
    },
  });
  document.getElementById('languageKeep')?.addEventListener('click', () => preference.choose(displayLanguage()));
  document.getElementById('languageRemote')?.addEventListener('click', preference.useRemote);
  retry?.addEventListener('click', preference.sync);
  window.addEventListener('online', preference.sync);
  return preference;
}
