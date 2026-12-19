import { getSafeStorage, loadJson, safeStorageSet } from './storage.js?release=20261219-aeris-task62-fluid-navigation';
import { matchLanguage, supportedLanguage } from './locale.js?release=20261219-aeris-task62-fluid-navigation';

const path = '/api/account/display-language';
export const languageKey = owner => 'aerisDisplayLanguage:v1:' + (owner ? 'account:' + encodeURIComponent(owner) : 'guest');

export function createLanguagePreference({ storage = getSafeStorage(), languages, initialLanguage = '', api, apiGet, canSync, render }) {
  const guestKey = languageKey('');
  const previous = storage.getItem(guestKey);
  const returning = ['vocabAppVersion', 'wyj_theme_preference_v1', 'wyjAccountCache', 'wyjAccountSession']
    .some(key => storage.getItem(key) != null);
  let guest = supportedLanguage(previous) ? previous : returning ? 'zh-CN' : matchLanguage(languages);
  if (previous !== guest) safeStorageSet(storage, guestKey, guest);
  let urlGuestLanguage = supportedLanguage(initialLanguage) ? initialLanguage : '';
  let current;

  function save(record, status) {
    const { owner, locale, revision, pending, conflict } = record;
    const ok = safeStorageSet(storage, languageKey(owner), JSON.stringify({ locale, revision, pending, conflict }));
    render(locale, ok ? status : 'temporary');
  }

  async function sync() {
    const record = current;
    if (!record?.owner || record.deferSync || record.busy) return;
    record.busy = true;
    let refreshConflict = false;
    try {
      // The legacy local server has no Task27 account preference routes.
      if (canSync) {
        const supported = await canSync();
        if (record !== current) return;
        if (!supported) {
          if (record.pending) save(record, 'local');
          else render(record.locale, 'local');
          return;
        }
      }
      if (!record.pending || record.revision === null || record.conflict) {
        const remote = await apiGet(path, { controller: record.controller });
        if (record !== current || remote.owner_id !== record.owner) return;
        if (!Number.isSafeInteger(remote.revision) || remote.revision < 0 ||
            !(remote.revision === 0 && remote.locale === null || supportedLanguage(remote.locale))) {
          throw new Error('Invalid language preference');
        }
        record.revision = remote.revision;
        if (record.conflict && remote.locale !== record.locale) {
          record.remote = remote.locale || 'zh-CN';
          save(record, 'conflict');
          return;
        }
        if (!record.pending || record.locale === remote.locale) {
          record.locale = remote.locale || 'zh-CN';
          record.pending = false;
          record.conflict = false;
          save(record, '');
          return;
        }
      }
      while (current === record && record.pending) {
        const locale = record.locale;
        const result = await api(path, {
          owner_id: record.owner, base_revision: record.revision, locale,
        }, { controller: record.controller });
        if (current !== record || result.owner_id !== record.owner) return;
        if (result.locale !== locale || result.revision !== record.revision + 1) throw new Error('Invalid language revision');
        record.revision = result.revision;
        record.pending = record.locale !== locale;
        save(record, record.pending ? 'saving' : 'saved');
      }
    } catch (error) {
      if (record !== current) return;
      if (error.code === 'locale_conflict' && !record.conflict) {
        record.conflict = true;
        refreshConflict = true;
      } else render(record.locale, record.pending ? 'pending' : 'unavailable');
    } finally {
      record.busy = false;
    }
    if (refreshConflict) return sync();
  }

  function account(owner = '', { deferSync = false } = {}) {
    if (owner === current?.owner) {
      if (!current.deferSync || deferSync) return;
      current.deferSync = false;
      return sync();
    }
    current?.controller.abort();
    const stored = owner ? loadJson(languageKey(owner), null, storage) : null;
    const valid = supportedLanguage(stored?.locale);
    current = {
      owner, deferSync, controller: new AbortController(),
      locale: owner ? valid ? stored.locale : 'zh-CN' : (urlGuestLanguage || guest),
      revision: valid && Number.isSafeInteger(stored.revision) && stored.revision >= 0 ? stored.revision : null,
      pending: valid && stored.pending === true,
      conflict: valid && stored.pending === true && stored.conflict === true,
    };
    render(current.locale, current.pending ? 'pending' : '');
    if (owner) return sync();
  }

  function choose(locale) {
    if (!supportedLanguage(locale)) return;
    current.locale = locale;
    if (!current.owner) {
      if (urlGuestLanguage) {
        urlGuestLanguage = locale;
        render(locale, '');
        return;
      }
      guest = locale;
      render(locale, safeStorageSet(storage, guestKey, guest) ? '' : 'temporary');
      return;
    }
    current.pending = true;
    current.conflict = false;
    save(current, 'saving');
    return sync();
  }

  function setRouteLanguage(locale = '') {
    urlGuestLanguage = supportedLanguage(locale) ? locale : '';
    if (!current || current.owner) return;
    const next = urlGuestLanguage || guest;
    if (current.locale !== next) {
      current.locale = next;
      render(next, '');
    }
  }

  return { account, choose, sync, setRouteLanguage, useRemote: () => {
    if (current.conflict && current.remote) {
      current.locale = current.remote;
      current.conflict = current.pending = false;
      save(current, '');
    }
  } };
}
