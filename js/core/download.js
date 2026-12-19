import { t } from './i18n.js?release=20261219-aeris-task62-fluid-navigation';
import { displayLanguage, formatDateTime } from './locale.js?release=20261219-aeris-task62-fluid-navigation';
/**
 * Official Android download page controller.
 *
 * The release metadata comes from the same `/api/app/config` payload the app
 * itself uses for update checks, so the website and the app can never disagree
 * about the current version, size or SHA-256.
 */
export function createAndroidDownloadController({
  apiGet,
  document: doc = document,
  onMessage = () => {},
} = {}) {
  let bound = false;
  let release = null;
  let request = 0;

  const element = (id) => doc.getElementById(id);

  function formatBytes(value) {
    const bytes = Number(value) || 0;
    if (bytes <= 0) return t('download.unknown');
    const units = ["B", "KB", "MB", "GB"];
    let size = bytes;
    let unit = 0;
    while (size >= 1024 && unit < units.length - 1) {
      size /= 1024;
      unit += 1;
    }
    return `${size.toFixed(unit === 0 ? 0 : 2)} ${units[unit]}`;
  }

  function formatDate(value) {
    const text = String(value || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return t('download.pending');
    return displayLanguage() === 'zh-CN' ? text : formatDateTime(new Date(text + 'T00:00:00Z'), {dateStyle:'medium',timeZone:'UTC'});
  }

  let lastState;
  function render(app, stateKind = null) {
    lastState = stateKind;
    release = app || null;
    const version = String(app?.latest_version_name || "").trim();
    const code = Number(app?.latest_version_code || 0);
    const url = String(app?.download_url || "/api/app/download");
    const digest = app?.apk_sha256;
    const sha = typeof digest === "string" && /^[a-f0-9]{64}$/i.test(digest) ? digest.toLowerCase() : "";
    const fileName = String(app?.apk_file_name || t('download.unavailable'));
    const size = formatBytes(app?.apk_size_bytes);
    const date = formatDate(app?.release_date);
    const knownVersion = version && Number.isSafeInteger(code) && code > 0;
    const ready = Boolean(knownVersion && sha && app?.apk_size_bytes > 0);
    const effectiveState = stateKind || (ready ? "available" : "pending");

    if (element("downloadVersion")) element("downloadVersion").textContent = knownVersion ? `v${version} (${code})` : t('download.unverified');
    if (element("downloadReleaseDate")) element("downloadReleaseDate").textContent = date;
    if (element("downloadApkSize")) element("downloadApkSize").textContent = size;
    if (element("downloadApkName")) element("downloadApkName").textContent = fileName;
    if (element("downloadSha")) element("downloadSha").textContent = sha || t('download.hash');
    if (element("downloadMainBtn")) element("downloadMainBtn").setAttribute("href", url);
    if (element("downloadSecondaryBtn")) element("downloadSecondaryBtn").setAttribute("href", url);
    const badge = element("downloadStatusBadge");
    if (badge) {
      badge.dataset.tone = effectiveState === "available" ? "success" : effectiveState === "error" ? "error" : "warning";
      badge.textContent = effectiveState === "available"
        ? t('download.ready')
        : effectiveState === "error"
          ? t('download.failed')
          : t('download.incomplete');
    }
    const copyBtn = element("downloadCopyShaBtn");
    if (copyBtn) copyBtn.disabled = !sha;
    if (element("downloadRetryBtn")) element("downloadRetryBtn").hidden = effectiveState === "available";
    if (element("downloadNotice")) {
      element("downloadNotice").textContent = effectiveState === "error"
        ? t('download.hintFailed')
        : sha
          ? t('download.verify')
          : t('download.future');
    }
  }

  async function reload() {
    const current = ++request;
    render(null);
    if (element("downloadNotice")) element("downloadNotice").textContent = t('download.checkFile');
    for (const id of ["downloadVersion", "downloadApkName", "downloadReleaseDate", "downloadApkSize", "downloadSha"]) {
      if (element(id)) element(id).textContent = t('download.check');
    }
    if (element("downloadRetryBtn")) element("downloadRetryBtn").hidden = true;
    const badge = element("downloadStatusBadge");
    if (badge) {
      badge.dataset.tone = "info";
      badge.textContent = t('download.checking');
    }
    try {
      const payload = await apiGet("/api/app/config");
      if (request === current) render(payload?.app || {});
    } catch (error) {
      // Graceful fallback: keep the static page and the stable download link so
      // users can still install the app when the metadata call fails.
      if (request !== current) return;
      render(null, "error");
      onMessage(t('download.versionError'));
    }
  }

  function handleClick(event) {
    if (event.target.closest("#downloadRetryBtn")) return reload();
    const copyButton = event.target.closest("#downloadCopyShaBtn");
    if (copyButton) {
      const sha = String(release?.apk_sha256 || "");
      if (!/^[a-f0-9]{64}$/i.test(sha)) {
        onMessage(t('download.noHash'));
        return;
      }
      Promise.resolve().then(() => navigator.clipboard.writeText(sha)).then(
        () => onMessage(t('download.copied')), () => onMessage(t('download.manual')));
    }
  }

  function show() {
    if (!bound) {
      bound = true;
      globalThis.document?.addEventListener?.('aeris-language-change', () => render(release,lastState));
      element("downloadPage")?.addEventListener("click", handleClick);
    }
    return reload();
  }

  return Object.freeze({ show, reload, render, formatBytes });
}
