import { t } from "./i18n.js?release=20261219-aeris-task52-motion";
import { APP_VERSION } from "./config.js?release=20261219-aeris-task52-motion";
import { createChangelogSelection, loadCloudChangelog, mergeChangelogEntries, staticChangelogEntries } from "./changelog.js?release=20261219-aeris-task52-motion";
import { safeStorageSet } from "./storage.js?release=20261219-aeris-task52-motion";
import { $, escapeHtml, writeClipboardText } from "./ui.js?release=20261219-aeris-task52-motion";
import { syncSystemNoticeLayout } from "./design-system.js?release=20261219-aeris-task52-motion";

export function createVersionNotices(host) {
  const {
    localStorage, resetChangelogScroll,
  } = host;
  const CHANGELOG_SEEN_KEY = "wyjChangelogSeenVersion:v1";

  let cloudChangelogEntries = null;
  let cloudChangelogPromise = null;

  function changelogEntries() {
    // Reviewed static content wins if a stale API copy has the same build ID;
    // remote-only history is still merged and sorted by release date/version.
    return mergeChangelogEntries(staticChangelogEntries(window), cloudChangelogEntries || []);
  }

  const changelogSelection = createChangelogSelection();
  const changelogArticleId = (build) => `changelog-${encodeURIComponent(build)}`;

  function refreshCloudChangelog() {
    if (cloudChangelogPromise) return cloudChangelogPromise;
    cloudChangelogPromise = loadCloudChangelog()
      .then((entries) => {
        cloudChangelogEntries = entries;
        renderChangelog();
        renderLatestUpdate();
        return entries;
      })
      .catch(() => changelogEntries());
    return cloudChangelogPromise;
  }

  function latestChangelog() {
    return changelogEntries()[0] || null;
  }

  function formatChangelogItemMarkup(text) {
    const source = String(text || "");
    let result = "";
    let cursor = 0;
    const codePattern = /`([^`]+)`/g;
    let match;
    while ((match = codePattern.exec(source))) {
      if (match.index > cursor) {
        result += escapeHtml(source.slice(cursor, match.index));
      }
      result += `<code>${escapeHtml(match[1])}</code>`;
      cursor = match.index + match[0].length;
    }
    if (cursor < source.length) {
      result += escapeHtml(source.slice(cursor));
    }
    return result;
  }

  function changelogSectionMarkup(label, items) {
    if (!Array.isArray(items) || !items.length) return "";
    return `<section><h3>${escapeHtml(label)}</h3><ul>${items.map((item) => `<li>${formatChangelogItemMarkup(item)}</li>`).join("")}</ul></section>`;
  }

  let changelogError = "";

  function changelogHeadline(title) {
    return title.replace(/\bTask\s*\d+[a-z]?\s*/gi, "").replace(/\s*—\s*—\s*/g, " — ").trim() || title;
  }

  // Only translate reviewed release entries. Remote-only history and administrator text remain intact.
  function releaseNotes(entry) {
    if (entry.build === '2026-12-19-aeris-workspaces') return {
      ...entry, title:t('release.workspaces'), features:[t('release.workspaceStart')],
      improvements:[t('release.workspaceLoad')], fixes:[t('release.workspaceTabs')],
    };
    if (entry.build === '2026-12-19-aeris-motion') return {
      ...entry, title:t('release.motion'), improvements:[t('release.motionDetail')],
    };
    if (entry.build === '2026-12-13-aeris-moderation44') return {
      ...entry, title:t('release.moderation'), features:[t('release.appeals'),t('release.review')],
      improvements:[t('release.expiry')], security:[t('release.telegram')],
    };
    if (entry.build === '2026-12-12-aeris-owner-hotfix') return {
      ...entry, title:t('release.hotfix'), improvements:[t('release.drag')], fixes:[t('release.invite'),t('release.battle')],
    };
    return entry;
  }

  function renderChangelog() {
    const list = $("changelogList");
    const entries = changelogEntries();
    if (!list) return;
    const error = changelogError;
    list.setAttribute("aria-busy", "false");
    list.innerHTML = entries.map(releaseNotes).map((entry) => `<article id="${escapeHtml(changelogArticleId(entry.build))}">
    <header class="changelog-entry-header"><time datetime="${escapeHtml(entry.date)}">${escapeHtml(String(entry.date || "").replaceAll("-", "/"))}</time><a href="#${encodeURIComponent(changelogArticleId(entry.build))}" data-changelog-select="${escapeHtml(entry.build)}">v${escapeHtml(entry.version)}</a>
      <button type="button" class="button-ghost" data-copy-version="${escapeHtml(entry.version)}">${escapeHtml(t('entitlement.version'))}</button></header>
    <div class="changelog-entry-content"><h2>${escapeHtml(changelogHeadline(entry.title))}</h2><div class="changelog-sections">
      ${changelogSectionMarkup(t("release.features"), entry.features)}
      ${changelogSectionMarkup(t("release.improvements"), entry.improvements)}
      ${changelogSectionMarkup(t("release.fixes"), entry.fixes)}
      ${changelogSectionMarkup(t("release.security"), entry.security)}
    </div></div>
  </article>`).join("") || `<p class="dashboard-empty">${escapeHtml(error ? t('release.failed',{error}) : t('release.empty'))}</p>`;
    list.querySelectorAll("[data-copy-version]").forEach((button) => button.addEventListener("click", async () => {
      button.textContent = await writeClipboardText(button.dataset.copyVersion) ? t("share.copied") : t("release.copyError");
    }));
    list.querySelectorAll("[data-changelog-select]").forEach((link) => link.addEventListener("click", (event) => {
      event.preventDefault();
      if (!changelogSelection.choose(link.dataset.changelogSelect, changelogEntries())) return;
      history.replaceState(history.state, "", `/changelog#${encodeURIComponent(changelogArticleId(link.dataset.changelogSelect))}`);
      resetChangelogScroll();
    }));
    host.renderReleaseLinks();
    const latest = latestChangelog();
    if ($("changelogCurrentVersion")) $("changelogCurrentVersion").textContent = latest ? `v${latest.version}` : APP_VERSION;
    if ($("siteVersionLabel")) $("siteVersionLabel").textContent = latest ? `v${latest.version}` : APP_VERSION;
  }

  function renderLatestUpdate() {
    return latestChangelog();
  }

  function maybeShowVersionNotice() {
    if (location.pathname.startsWith("/share/")) return;
    const latest = latestChangelog();
    const notice = $("versionNotice");
    if (!latest || !notice || localStorage.getItem(CHANGELOG_SEEN_KEY) === latest.build) return;
    $("versionNoticeTitle").textContent = t('news.current',{version:latest.version});
    $("versionNoticeMessage").textContent = changelogHeadline(releaseNotes(latest).title).replace(/^Aeris V[\d.]+ — /i, "");
    notice.classList.remove("hidden");
    syncSystemNoticeLayout(document);
  }

  function dismissVersionNotice() {
    const latest = latestChangelog();
    if (latest) safeStorageSet(localStorage, CHANGELOG_SEEN_KEY, latest.build);
    $("versionNotice")?.classList.add("hidden");
    syncSystemNoticeLayout(document);
  }

  return {
    changelogEntries, changelogSelection, changelogArticleId, refreshCloudChangelog,
    latestChangelog, changelogHeadline, releaseNotes, renderChangelog, renderLatestUpdate,
    maybeShowVersionNotice, dismissVersionNotice,
  };
}
