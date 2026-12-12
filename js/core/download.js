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
    if (bytes <= 0) return "未知大小";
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
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return "待发布";
    return text;
  }

  function render(app, stateKind = null) {
    release = app || null;
    const version = String(app?.latest_version_name || "").trim();
    const code = Number(app?.latest_version_code || 0);
    const url = String(app?.download_url || "/api/app/download");
    const digest = app?.apk_sha256;
    const sha = typeof digest === "string" && /^[a-f0-9]{64}$/i.test(digest) ? digest.toLowerCase() : "";
    const fileName = String(app?.apk_file_name || "暂不可用");
    const size = formatBytes(app?.apk_size_bytes);
    const date = formatDate(app?.release_date);
    const knownVersion = version && Number.isSafeInteger(code) && code > 0;
    const ready = Boolean(knownVersion && sha && app?.apk_size_bytes > 0);
    const effectiveState = stateKind || (ready ? "available" : "pending");

    if (element("downloadVersion")) element("downloadVersion").textContent = knownVersion ? `v${version} (${code})` : "版本待核实";
    if (element("downloadReleaseDate")) element("downloadReleaseDate").textContent = date;
    if (element("downloadApkSize")) element("downloadApkSize").textContent = size;
    if (element("downloadApkName")) element("downloadApkName").textContent = fileName;
    if (element("downloadSha")) element("downloadSha").textContent = sha || "待校验值";
    if (element("downloadMainBtn")) element("downloadMainBtn").setAttribute("href", url);
    if (element("downloadSecondaryBtn")) element("downloadSecondaryBtn").setAttribute("href", url);
    const badge = element("downloadStatusBadge");
    if (badge) {
      badge.dataset.tone = effectiveState === "available" ? "success" : effectiveState === "error" ? "error" : "warning";
      badge.textContent = effectiveState === "available"
        ? "正式版可下载"
        : effectiveState === "error"
          ? "暂时无法核对版本"
          : "版本信息尚不完整";
    }
    const copyBtn = element("downloadCopyShaBtn");
    if (copyBtn) copyBtn.disabled = !sha;
    if (element("downloadRetryBtn")) element("downloadRetryBtn").hidden = effectiveState === "available";
    if (element("downloadNotice")) {
      element("downloadNotice").textContent = effectiveState === "error"
        ? "暂时无法读取最新版本号与校验值，仍可直接下载当前备用包。"
        : sha
          ? "下载后可用下方 SHA-256 核对安装包完整性。"
          : "安装包校验值将在正式发布后显示。";
    }
  }

  async function reload() {
    const current = ++request;
    render(null);
    if (element("downloadNotice")) element("downloadNotice").textContent = "正在核对当前安装包与校验值。";
    for (const id of ["downloadVersion", "downloadApkName", "downloadReleaseDate", "downloadApkSize", "downloadSha"]) {
      if (element(id)) element(id).textContent = "正在核对…";
    }
    if (element("downloadRetryBtn")) element("downloadRetryBtn").hidden = true;
    const badge = element("downloadStatusBadge");
    if (badge) {
      badge.dataset.tone = "info";
      badge.textContent = "正在核对版本信息…";
    }
    try {
      const payload = await apiGet("/api/app/config");
      if (request === current) render(payload?.app || {});
    } catch (error) {
      // Graceful fallback: keep the static page and the stable download link so
      // users can still install the app when the metadata call fails.
      if (request !== current) return;
      render(null, "error");
      onMessage("无法获取最新版本信息，仍可直接下载正式安装包。");
    }
  }

  function handleClick(event) {
    if (event.target.closest("#downloadRetryBtn")) return reload();
    const copyButton = event.target.closest("#downloadCopyShaBtn");
    if (copyButton) {
      const sha = String(release?.apk_sha256 || "");
      if (!/^[a-f0-9]{64}$/i.test(sha)) {
        onMessage("校验值暂不可用。");
        return;
      }
      Promise.resolve().then(() => navigator.clipboard.writeText(sha)).then(
        () => onMessage("SHA-256 已复制。"), () => onMessage("复制失败，请手动选择校验值。"));
    }
  }

  function show() {
    if (!bound) {
      bound = true;
      element("downloadPage")?.addEventListener("click", handleClick);
    }
    return reload();
  }

  return Object.freeze({ show, reload, render, formatBytes });
}
