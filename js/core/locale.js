export const LANGUAGES = Object.freeze(['zh-CN', 'en', 'ja']);
export const supportedLanguage = value => LANGUAGES.includes(value);

export function matchLanguage(preferences) {
  for (const tag of preferences) {
    if (typeof tag !== 'string' || !/^(zh|en|ja)(-|$)/i.test(tag)) continue;
    try {
      const [canonical] = Intl.getCanonicalLocales(tag);
      const language = canonical.split('-')[0];
      if (language === 'zh') return 'zh-CN';
      if (supportedLanguage(language)) return language;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  return 'zh-CN';
}

// Locale comes from the document on the client. Server rendering always passes it explicitly.
export function displayLanguage() {
  const language = globalThis.document?.documentElement?.lang;
  return supportedLanguage(language) ? language : 'zh-CN';
}

const formatters = new Map();
function formatter(Type, options, language) {
  const key = JSON.stringify([Type.name, language, options]);
  if (!formatters.has(key)) {
    if (formatters.size >= 64) formatters.delete(formatters.keys().next().value);
    formatters.set(key, new Type(language, options));
  }
  return formatters.get(key);
}
export const formatNumber = (value, options = {}, language = displayLanguage()) =>
  formatter(Intl.NumberFormat, options, language).format(value);
export const formatDateTime = (value, options, language = displayLanguage()) =>
  formatter(Intl.DateTimeFormat, options, language).format(value);
export const formatRelative = (value, unit, language = displayLanguage()) =>
  formatter(Intl.RelativeTimeFormat, { numeric: 'auto' }, language).format(value, unit);

export function translate(catalog, id, params = {}, language = displayLanguage()) {
  const entry = Object.hasOwn(catalog, id) ? catalog[id] : null;
  const message = entry?.[LANGUAGES.indexOf(language)] || entry?.[0];
  if (!message) throw new RangeError('Unknown message: ' + id);
  let pattern = message;
  if (typeof message !== 'string') {
    if (!Number.isFinite(params.count)) throw new TypeError('Missing count: ' + id);
    const category = formatter(Intl.PluralRules, {}, language).select(params.count);
    pattern = message[category] ?? message.other;
  }
  return pattern.replace(/\{(\w+)\}/g, (_, key) => {
    if (!Object.hasOwn(params, key)) throw new TypeError('Missing ' + key + ' for ' + id);
    return typeof params[key] === 'number' ? formatNumber(params[key], {}, language) : String(params[key]);
  });
}

const storageLabels = {
  shared: ["共享存储 {used} / {limit} · 上传预留 {held}", "Shared storage {used} / {limit} · Reserved {held}", "共有容量 {used} / {limit}・アップロード予約 {held}"],
  metered: ["按量存储", "Pay as you go", "従量制"],
  unlimited: ["不限", "Unlimited", "無制限"],
  over: ["超出 {size}", "{size} over limit", "{size} 超過"],
};

export function sharedStorageText(summary, language = displayLanguage()) {
  const size = bytes => {
    const unit = bytes >= 1e9 ? 3 : bytes >= 1e6 ? 2 : bytes >= 1000 ? 1 : 0;
    return formatNumber(bytes / 1000 ** unit, { maximumFractionDigits: 2 }, language) + " " + ["B","KB","MB","GB"][unit];
  };
  const text = translate(storageLabels, "shared", {
    used: size(summary.usedBytes), held: size(summary.reservedBytes),
    limit: summary.metered ? translate(storageLabels, "metered", {}, language) : summary.unlimited ? translate(storageLabels, "unlimited", {}, language) : size(summary.capacityBytes),
  }, language);
  return summary.overBytes ? text + " · " + translate(storageLabels, "over", { size: size(summary.overBytes) }, language) : text;
}
