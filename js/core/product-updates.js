import { t } from "./i18n.js?release=20261219-aeris-commerce-integration";
import { APP_VERSION } from "./config.js?release=20261219-aeris-commerce-integration";
import { createChangelogSelection, loadCloudChangelog, mergeChangelogEntries, staticChangelogEntries } from "./changelog.js?release=20261219-aeris-commerce-integration";
import { safeStorageSet } from "./storage.js?release=20261219-aeris-commerce-integration";
import { $, escapeHtml, writeClipboardText, formatLocalDateTime } from "./ui.js?release=20261219-aeris-commerce-integration";
import { syncSystemNoticeLayout } from "./design-system.js?release=20261219-aeris-commerce-integration";
import { displayLanguage } from "./locale.js?release=20261219-aeris-commerce-integration";
import { messages } from "./messages.js?release=20261219-aeris-commerce-integration";
import { randomId } from "./capabilities.js?release=20261219-aeris-commerce-integration";
import { isTransientNetworkError } from "./api.js?release=20261219-aeris-commerce-integration";

export function createVersionNotices(host) {
  const {
    localStorage, resetChangelogScroll,
  } = host;
  const CHANGELOG_SEEN_KEY = "wyjChangelogSeenVersion:v1";

  let cloudChangelogEntries = null;
  let cloudRead = null;

  function changelogEntries() {
    // Reviewed static content wins if a stale API copy has the same build ID;
    // remote-only history is still merged and sorted by release date/version.
    return mergeChangelogEntries(staticChangelogEntries(window), cloudChangelogEntries || []);
  }

  const changelogSelection = createChangelogSelection();
  const changelogArticleId = (build) => `changelog-${encodeURIComponent(build)}`;

  function refreshCloudChangelog(signal) {
    // Share only a live read, including an overlapping startup fetch.
    if (cloudRead && !cloudRead.signal?.aborted) return cloudRead.result;
    const result = loadCloudChangelog({ signal })
      .then((entries) => {
        if (signal?.aborted) return false;
        if (JSON.stringify(entries) === JSON.stringify(cloudChangelogEntries)) return true;
        cloudChangelogEntries = entries;
        renderChangelog();
        return true;
      })
      .catch(() => false)
      .finally(() => {
        if (cloudRead?.result === result) cloudRead = null;
      });
    cloudRead = { signal, result };
    return result;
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
    if (entry.build === '2026-12-19-aeris-hotfix-66') return {
      ...entry, title:t('release.hotfix66Title'),
      improvements:[t('release.hotfix66Layout')], fixes:[t('release.hotfix66Feedback')],
    };
    if (entry.build === '2026-12-19-aeris-workspace-grid') return {
      ...entry, title:t('release.gridTitle'),
      features:[t('release.gridStatus'), t('release.gridCards'), t('release.gridSwipe')],
      improvements:[t('release.gridLayout'), t('release.gridNavigation')], fixes:[t('release.gridFix')],
    };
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
    const focused = list.contains(document.activeElement) ? document.activeElement.dataset : null;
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
    if (focused?.copyVersion || focused?.changelogSelect) {
      const key = focused.copyVersion ? "copyVersion" : "changelogSelect";
      const replacement = [...list.querySelectorAll("[data-copy-version], [data-changelog-select]")]
        .find(element => element.dataset[key] === focused[key]);
      replacement?.focus({ preventScroll: true });
    }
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

export function createProductFeedback(host) {
  const {
    state, isAdmin, offlineRecoveryOwner, offlineDraftStore, offlineOutbox,
    registerOfflineBackgroundSync, changelogEntries, changelogArticleId, openModal, showAuth,
    currentRoutePath, api, apiGet, closeAccountMenu,
  } = host;
  const FEEDBACK_TYPE_LABELS = Object.freeze({
    get feature_suggestion(){return t('admin.suggestion')},
    get tool_error(){return t('admin.toolError')},
    get page_issue(){return t('admin.pageIssue')},
    get account_issue(){return t('admin.accountIssue')},
    get new_tool(){return t('admin.newTool')},
    get other(){return t('admin.other')},
    get bug(){return t('ideas.bug')}, get ux(){return t('ideas.ux')}, get performance(){return t('ideas.performance')}, get compatibility(){return t('ideas.compatibility')}, get security(){return t('ideas.private')},
  });
  const FEEDBACK_STATUS_LABELS = Object.freeze({
    get confirmed(){return t('exercise.confirmed')}, get planned(){return t('view.planned')}, get active(){return t('view.building')}, get testing(){return t('view.testing')}, get fixed(){return t('ideas.fixed')}, get merged(){return t('ideas.merged')},
    get released(){return t('ideas.released')}, get paused(){return t('view.paused')}, get duplicate(){return t('ideas.duplicate')}, get closed(){return t('ideas.closed')}, get reopened(){return t('ideas.reopen')}, get information(){return t('ideas.more')},
    get pending(){return t('admin.open')},
    get viewed(){return t('admin.seen')},
    get accepted(){return t('admin.accepted')},
    get completed(){return t('admin.done')},
    get rejected(){return t('admin.rejected')},
  });

  let feedbackLoadSequence = 0;

  const PLAN_STATES = { get planned(){return t('view.planned')}, get active(){return t('view.building')}, get testing(){return t('view.testing')}, get live(){return t('view.live')}, get paused(){return t('view.paused')} };
  const PLAN_FIELDS = ["title","description","module","state","eta","release_key"];
  function productOptions(labels, selected) {
    return Object.entries(labels).map(([value,label]) => `<option value="${escapeHtml(value)}" ${selected === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
  }
  // Translate only the two reviewed seed records, never edited roadmap text.
  function publicPlanCopy(item) {
    const seed = item.id === 'room-files' ? ['toolsUI.roomTitle','releasePlan.roomTitle','releasePlan.roomBody']
      : item.id === 'workflow' ? ['nav.workflows','releasePlan.workflowTitle','releasePlan.workflowBody'] : null;
    if (!seed || item.module !== messages[seed[0]][0] || item.title !== messages[seed[1]][0] || item.description !== messages[seed[2]][0]) return item;
    return {...item,module:t(seed[0]),title:t(seed[1]),description:t(seed[2])};
  }

  function planMarkup(item) {
    return `<article class="plan-row"><small>${escapeHtml(item.module)} · ${escapeHtml(PLAN_STATES[item.state])}</small>
    <h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p>
    <small>${escapeHtml([item.eta && t('view.eta',{time:item.eta}), item.release_key, item.updated_at && t('view.updated',{time:formatLocalDateTime(item.updated_at)})].filter(Boolean).join(" · "))}</small></article>`;
  }

  let publicReleasePlans = [];
  function renderReleaseLinks() {
    for (const entry of changelogEntries()) {
      const linked = publicReleasePlans.filter(item => item.release_key === "Web " + entry.version);
      const article = document.getElementById(changelogArticleId(entry.build));
      if (!linked.length || !article) continue;
      const a = document.createElement("a");
      a.href = "/changelog?view=roadmap";
      a.textContent = t('releasePlan.roadmap')+' · '+linked.map(item => publicPlanCopy(item).title).join(displayLanguage()==='en'?', ':'、');
      article.querySelector(".changelog-entry-content").append(a);
    }
  }

  let refreshProductLabels;
  async function showProductUpdates() {
    refreshProductLabels=null;
    const root = $("productUpdates");
    root.onchange = null;
    const view = new URLSearchParams(location.search).get("view");
    const plans = view === "roadmap", android = view === "android";
    root.classList.toggle("hidden", !plans && !android);
    $("changelogList").classList.toggle("hidden", plans || android);
    $("changelogTitle").textContent = plans ? t('news.roadmap') : android ? t('view.android') : t('home.recent');
    $("changelogTitle").nextElementSibling.classList.toggle("hidden", plans || android);
    root.textContent = t('view.loading');
    try {
      if (android) {
        const { app } = await host.requestJsonGet("/api/app/config");
        if (new URLSearchParams(location.search).get('view')!==view) return;
        refreshProductLabels=()=>{
          $('changelogTitle').textContent=t('view.android');
          root.innerHTML = window.WYJ_ANDROID_RELEASES.map(entry => {
            const current = app.latest_version_name === entry.versionName && app.latest_version_code === entry.versionCode
              && app.apk_sha256 === entry.apkSha256;
            return `<article class="plan-row"><small>Android · ${current ? t('view.stable') : t('view.older')} · ${escapeHtml(entry.releaseDate)}</small>
            <h2>${escapeHtml(entry.versionName)} (${entry.versionCode})</h2>
            <p>${escapeHtml(entry.releaseNotes)}</p>${current ? `<a href="/download">${escapeHtml(t('view.go'))}</a>` : ""}</article>`;
          }).join("");
        };
        refreshProductLabels();
        return;
      }
      const { items, legacy_only } = await host.requestJsonGet("/api/roadmap");
      if (legacy_only) {
        root.textContent = t('releasePlan.legacy');
        return;
      }
      if (currentRoutePath() !== "/changelog" || new URLSearchParams(location.search).get("view") !== view) return;
      if (!plans) {
        publicReleasePlans = items;
        renderReleaseLinks();
        return;
      }
      const modules = [...new Set(items.map(item => item.module))];
      const moduleLabel = name => {
        const same=items.filter(item=>item.module===name);
        return same.every(item=>publicPlanCopy(item)!==item) ? publicPlanCopy(same[0]).module : name;
      };
      root.innerHTML = `<div class="product-controls">
      <select aria-label="${escapeHtml(t('view.stage'))}">${productOptions({"":t('ledger.allStates'),...PLAN_STATES})}</select>
      <select aria-label="${escapeHtml(t('view.module'))}">${productOptions({"":t('view.all'),...Object.fromEntries(modules.map(m=>[m,moduleLabel(m)]))})}</select>
      <select aria-label="${escapeHtml(t('view.sort'))}"><option>${escapeHtml(t('view.latest'))}</option><option>${escapeHtml(t('view.byStatus'))}</option></select>
      </div><div class="plan-list"></div><p class="meta-line">${escapeHtml(t('view.note'))}</p>`;
      const [stage,module,order] = root.querySelectorAll("select");
      const render = () => {
        const list = items.filter(item => (!stage.value || item.state === stage.value) && (!module.value || item.module === module.value));
        const states = Object.keys(PLAN_STATES);
        if (order.selectedIndex) list.sort((a,b)=>states.indexOf(a.state)-states.indexOf(b.state));
        root.querySelector(".plan-list").innerHTML = list.map(item=>planMarkup(publicPlanCopy(item))).join("") || t('view.empty');
      };
      root.onchange = render;
      refreshProductLabels=()=>{
        $('changelogTitle').textContent=t('news.roadmap');
        stage.setAttribute('aria-label',t('view.stage'));
        module.setAttribute('aria-label',t('view.module'));
        order.setAttribute('aria-label',t('view.sort'));
        for(const option of stage.options) option.textContent=PLAN_STATES[option.value]||t('ledger.allStates');
        for(const option of module.options) option.textContent=option.value ? moduleLabel(option.value) : t('view.all');
        order.options[0].textContent=t('view.latest');
        order.options[1].textContent=t('view.byStatus');
        render();
      };
      render();
    } catch (error) { root.textContent = error.message; }
  }

  function feedbackTimeline(item) {
    return `<details class="receipt"><summary>${escapeHtml(t('ideas.history'))}${escapeHtml(formatLocalDateTime(item.updated_at))}</summary>
    ${item.roadmap ? `<a href="/changelog?view=roadmap">${escapeHtml(item.roadmap)}</a>` : ""}
    ${(item.timeline || []).map(entry => entry.stage === "supplement"
        ? `<div class="plan-row"><small>${escapeHtml(t('ideas.details'))}${escapeHtml(formatLocalDateTime(entry.at))}</small><p>${escapeHtml(entry.reply)}</p></div>`
        : `<div class="plan-row"><small>${escapeHtml(formatLocalDateTime(entry.at))} · ${escapeHtml(feedbackStatusLabel(entry.stage))} ${escapeHtml(entry.version)}</small>
      ${entry.reply ? `<p>${escapeHtml(t('ideas.admin'))}${escapeHtml(entry.reply)}</p>` : ""}</div>`).join("")}
    <small>${escapeHtml(t('ideas.submitted'))}${escapeHtml(formatLocalDateTime(item.created_at))}</small></details>`;
  }

  async function loadPlanEditor(selected = "", message = "") {
    const root = $("planEditor");
    const owner = state.account?.id;
    root.textContent = t('view.loading');
    try {
      const { items, releases, history } = await apiGet("/api/admin/roadmap");
      if (!isAdmin(state.account) || state.account.id !== owner) return;
      const item = items.find(row => row.id === selected) || {};
      root.innerHTML = `<label>${escapeHtml(t('ideas.item'))}<select id="planPick">${productOptions({"":t('admin.draft'),...Object.fromEntries(items.map(row=>[row.id,(row.published ? t('ideas.public') : t('ideas.draft'))+row.title]))},selected)}</select></label>
      <form class="stack-form" id="editPlan">
        <label>${escapeHtml(t('ideas.feature'))}<input name="title" required maxlength="100"></label>
        <label>${escapeHtml(t('ideas.description'))}<textarea name="description" required maxlength="600"></textarea></label>
        <div class="product-controls"><label>${escapeHtml(t('search.module'))}<input name="module" required maxlength="40"></label>
        <label>${escapeHtml(t('ledger.status'))}<select name="state">${productOptions(PLAN_STATES)}</select></label>
        <label>${escapeHtml(t('ideas.stage'))}<input name="eta" maxlength="40"></label>
        <label>${escapeHtml(t('ideas.version'))}<select name="release_key">${productOptions({"":t('common.none'),...Object.fromEntries(releases.map(r=>[r,r]))})}</select></label></div>
        <label>${escapeHtml(t('ideas.internal'))}<textarea name="internal" maxlength="2000"></textarea></label>
        <div class="product-controls"><button type="button" id="previewPlan">${escapeHtml(t('ideas.preview'))}</button>
        ${item.published ? `<button value="withdraw" formnovalidate>${escapeHtml(t('ideas.withdraw'))}</button>` : `<button value="draft">${escapeHtml(t('ideas.saveDraft'))}</button>`}
        ${item.id ? `<button type="submit" value="publish">${escapeHtml(t('ideas.confirm'))}</button>` : ""}</div>
      </form><div id="planPreview"></div><p role="status" id="planStatusText"></p>
      <details><summary>${escapeHtml(t('ideas.activity'))}</summary>${history.filter(h=>h.target_id===selected).map(h=>`<p>${escapeHtml(formatLocalDateTime(h.created_at))} · ${escapeHtml(({roadmap_publish:t('ideas.publish'),roadmap_draft:t('ideas.saveDraft'),roadmap_withdraw:t('ideas.withdraw')})[h.action])}</p>`).join("")}</details>`;
      root.querySelector("#planStatusText").textContent = message;
      root.querySelector("#planPick").onchange = event => loadPlanEditor(event.target.value);
      const form = root.querySelector("#editPlan");
      for (const key of [...PLAN_FIELDS,"internal"]) if (item[key]) form.elements.namedItem(key).value = item[key];
      const preview = () => {
        const data = Object.fromEntries(new FormData(form));
        root.querySelector("#planPreview").innerHTML = planMarkup(data);
        return data;
      };
      root.querySelector("#previewPlan").onclick = preview;
      form.onsubmit = async event => {
        event.preventDefault();
        const action = event.submitter?.value;
        if (!action) return;
        const data = preview();
        if (action === "publish" && !window.confirm(t('ideas.publishHint')+'\n'+PLAN_FIELDS.map(k=>data[k]).join("\n"))) return;
        if (action === "withdraw" && !window.confirm(t('ideas.undoHint'))) return;
        event.submitter.disabled = true;
        root.querySelector("#planStatusText").textContent = t('ideas.saving');
        try {
          const result = await api("/api/admin/roadmap",{ ...data, id:item.id, revision:item.revision, action, confirm:action==="publish" });
          await loadPlanEditor(result.id,t('ideas.saved'));
        } catch(error) { root.querySelector("#planStatusText").textContent = error.message; }
        finally { event.submitter.disabled = false; }
      };
    } catch(error) { root.textContent = error.message; }
  }

  let mineOffset = 0, adminOffset = 0;
  function bindProductUpdates() {
    document.addEventListener('aeris-language-change',()=>{
      // Update labels in place. Keep the selected field IDs and any draft.
      for(const id of ['feedbackType','adminFeedbackType','mineType','mineStage','adminFeedbackStatus']){
        const type=id.endsWith('Type');
        const labels=type?FEEDBACK_TYPE_LABELS:FEEDBACK_STATUS_LABELS;
        for(const option of $(id).options){
          if(!option.value) option.textContent=t(type?'ledger.allTypes':'ledger.allStates');
          else if(Object.hasOwn(labels,option.value)) option.textContent=labels[option.value];
        }
      }
    });
    for (const id of ["feedbackType","adminFeedbackType","mineType"]) {
      $(id).innerHTML = productOptions(id === "feedbackType" ? FEEDBACK_TYPE_LABELS : {"":t('ledger.allTypes'),...FEEDBACK_TYPE_LABELS});
    }
    for (const id of ["mineStage","adminFeedbackStatus"]) $(id).innerHTML = productOptions({"":t('ledger.allStates'),...FEEDBACK_STATUS_LABELS});
    for (const id of ["mineType","mineStage","mineSince","mineQuery"]) $(id).onchange = () => { mineOffset=0; loadMyFeedback(); };
    for (const id of ["adminFeedbackSearch","adminFeedbackType","adminFeedbackStatus"]) $(id).oninput = () => { adminOffset=0; };
    $("minePrev").onclick = () => { mineOffset=Math.max(0,mineOffset-25); loadMyFeedback(); };
    $("mineNext").onclick = () => { mineOffset+=25; loadMyFeedback(); };
    $("adminPrev").onclick = () => { adminOffset=Math.max(0,adminOffset-30); host.loadAdminFeedback(); };
    $("adminNext").onclick = () => { adminOffset+=30; host.loadAdminFeedback(); };
    $("planManager").ontoggle = () => { if ($("planManager").open) loadPlanEditor(); };
  }

  function feedbackTypeLabel(value) {
    return FEEDBACK_TYPE_LABELS[value] || value || t('admin.other');
  }

  function feedbackStatusLabel(value) {
    return FEEDBACK_STATUS_LABELS[value] || value || t('admin.open');
  }

  function feedbackMetadata(item) {
    return [
      item.route ? t('ideas.page',{value:item.route}) : "",
      item.tool_id ? t('ideas.tool',{value:item.tool_id}) : "",
      item.app_version ? t('ideas.appVersion',{value:item.app_version}) : "",
      item.error_code ? t('ideas.code',{value:item.error_code}) : "",
    ].filter(Boolean).join(" · ");
  }

  function renderMyFeedback(items) {
    const list = $("myFeedbackList");
    if (!list) return;
    list.innerHTML = (items || []).map((item) => `<article class="feedback-card">
    <header><div><span class="feedback-type">${escapeHtml(feedbackTypeLabel(item.type))}</span><h3>${escapeHtml(item.title)}</h3></div><span class="status-badge feedback-status" data-status="${escapeHtml(item.status)}">${escapeHtml(feedbackStatusLabel(item.status))}</span></header>
    <p class="feedback-card-content">${escapeHtml(item.content)}</p>
    ${feedbackMetadata(item) ? `<p class="feedback-card-meta">${escapeHtml(feedbackMetadata(item))}</p>` : ""}
    ${item.release_key ? `<p>${escapeHtml(item.release_key)}</p>` : ""}
    ${feedbackTimeline(item)}
    <details class="receipt"><summary>${escapeHtml(t('ideas.add'))}</summary>
      <form class="stack-form" data-supplement="${escapeHtml(item.id)}">
        <textarea required aria-label="${escapeHtml(t('ideas.add'))}" maxlength="2000" placeholder="${escapeHtml(t('ideas.help'))}"></textarea>
        <button type="submit">${escapeHtml(t('ideas.update'))}</button>
      </form>
    </details>
    <footer><time>${escapeHtml(formatLocalDateTime(item.created_at, t('ideas.unknown')))}</time>${item.merged_into_id ? `<span>${escapeHtml(t('ideas.mergedInto'))}${escapeHtml(item.merged_into_id)}</span>` : ""}${["feature_suggestion", "new_tool"].includes(item.type) ? `<span>${escapeHtml(t('ideas.votes',{count:item.vote_count}))}</span>` : ""}</footer>
  </article>`).join("") || `<p class="dashboard-empty">${escapeHtml(t('ideas.empty'))}</p>`;
  }

  function renderFeatureVoting(items) {
    const list = $("featureVotingList");
    if (!list) return;
    list.innerHTML = (items || []).map((item) => `<article class="feedback-card feedback-vote-card" data-feedback-id="${escapeHtml(item.id)}">
    <div><span class="feedback-type">${escapeHtml(feedbackTypeLabel(item.type))}</span><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(feedbackStatusLabel(item.status))} · ${escapeHtml(t('ideas.votes',{count:item.vote_count}))}</p>
      ${item.roadmap ? `<a href="/changelog?view=roadmap">${escapeHtml(item.roadmap)}</a>` : ""}
      ${item.release_key ? `<a href="/changelog${item.release_key.startsWith("Android") ? "?view=android" : ""}">${escapeHtml(item.release_key)}</a>` : ""}</div>
    <button class="${item.voted ? "button-secondary active" : "button-secondary"}" type="button" data-feedback-vote aria-pressed="${String(Boolean(item.voted))}">${item.voted ? t('ideas.unvote') : t('ideas.vote')}</button>
  </article>`).join("") || `<p class="dashboard-empty">${escapeHtml(t('ideas.noIdeas'))}</p>`;
    list.querySelectorAll("[data-feedback-vote]").forEach((button) => button.addEventListener("click", () => voteForFeature(button.closest("[data-feedback-id]").dataset.feedbackId, button.getAttribute("aria-pressed") !== "true")));
  }

  function showFeedbackView(viewId) {
    document.querySelectorAll("[data-feedback-view]").forEach((button) => {
      const active = button.dataset.feedbackView === viewId;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".feedback-view").forEach((view) => view.classList.toggle("active", view.id === viewId));
  }

  async function loadMyFeedback(id = "") {
    const sequence = ++feedbackLoadSequence;
    $("myFeedbackList").setAttribute("aria-busy", "true");
    $("myFeedbackList").innerHTML = `<p class="dashboard-empty">${escapeHtml(t('ideas.loading'))}</p>`;
    try {
      const params = new URLSearchParams();
      if (typeof id === "string" && id) params.set("id",id);
      else {
        for(const [key,control] of Object.entries({q:"mineQuery",type:"mineType",status:"mineStage",since:"mineSince"})) {
          if ($(control).value) params.set(key,$(control).value);
        }
        if (mineOffset) params.set("offset",mineOffset);
      }
      const data = params.size ? await apiGet("/api/feedback/mine?"+params) : await apiGet("/api/feedback/mine");
      if (sequence !== feedbackLoadSequence) return;
      renderMyFeedback(data.feedback || []);
      $("minePrev").disabled = !mineOffset;
      $("mineNext").disabled = data.feedback.length < 25;
      if (params.has("id")) {
        const receipt = $("myFeedbackList").querySelector("details");
        if (receipt) receipt.open = true;
        else $("myFeedbackList").textContent = t('ideas.gone');
      }
    } catch (error) {
      if (sequence !== feedbackLoadSequence) return;
      $("myFeedbackList").innerHTML = `<p class="dashboard-empty">${escapeHtml(error.message)}</p>`;
    } finally {
      if (sequence === feedbackLoadSequence) $("myFeedbackList").setAttribute("aria-busy", "false");
    }
  }

  async function loadFeatureVoting() {
    $("featureVotingList").setAttribute("aria-busy", "true");
    $("featureVotingList").innerHTML = `<p class="dashboard-empty">${escapeHtml(t('ideas.ideas'))}</p>`;
    try {
      const data = await apiGet("/api/feedback/voting");
      renderFeatureVoting(data.suggestions || []);
    } catch (error) {
      $("featureVotingList").innerHTML = `<p class="dashboard-empty">${escapeHtml(error.message)}</p>`;
    } finally {
      $("featureVotingList").setAttribute("aria-busy", "false");
    }
  }

  function currentFeedbackDraftPayload() {
    return {
      type: $("feedbackType")?.value || "feature_suggestion",
      tool_id: $("feedbackToolId")?.value.trim().toLowerCase() || "",
      title: $("feedbackTitleInput")?.value || "",
      content: $("feedbackContent")?.value || "",
      error_code: $("feedbackErrorCode")?.value.trim() || "",
      include_route: Boolean($("feedbackIncludeRoute")?.checked),
      include_version: Boolean($("feedbackIncludeVersion")?.checked),
      include_browser: Boolean($("feedbackIncludeBrowser")?.checked),
    };
  }

  function saveFeedbackDraft() {
    const owner = offlineRecoveryOwner();
    if (!owner) return;
    const draft = currentFeedbackDraftPayload();
    const hasContent = Boolean(draft.title.trim() || draft.content.trim() || draft.tool_id || draft.error_code);
    if (!hasContent) {
      offlineDraftStore.remove(owner, "feedback:submit");
      $("feedbackDraftBar")?.classList.add("hidden");
      host.feedbackSubmitAttemptKey = "";
      return;
    }
    if (!host.feedbackSubmitAttemptKey) host.feedbackSubmitAttemptKey = randomId();
    offlineDraftStore.set(owner, "feedback:submit", "feedback", {
      ...draft,
      attempt_key: host.feedbackSubmitAttemptKey,
    }, { label: t('ideas.draftTitle',{title:draft.title.trim().slice(0,24)||t('ideas.untitled')}) });
  }

  function restoreFeedbackDraft() {
    const owner = offlineRecoveryOwner();
    if (!owner) return false;
    const entry = offlineDraftStore.get(owner, "feedback:submit");
    const draft = entry?.data;
    if (!draft) {
      $("feedbackDraftBar")?.classList.add("hidden");
      return false;
    }
    if ($("feedbackType") && draft.type) $("feedbackType").value = draft.type;
    if ($("feedbackToolId")) $("feedbackToolId").value = draft.tool_id || "";
    if ($("feedbackTitleInput")) $("feedbackTitleInput").value = draft.title || "";
    if ($("feedbackContent")) $("feedbackContent").value = draft.content || "";
    if ($("feedbackErrorCode")) $("feedbackErrorCode").value = draft.error_code || "";
    if ($("feedbackIncludeRoute")) $("feedbackIncludeRoute").checked = draft.include_route !== false;
    if ($("feedbackIncludeVersion")) $("feedbackIncludeVersion").checked = draft.include_version !== false;
    if ($("feedbackIncludeBrowser")) $("feedbackIncludeBrowser").checked = Boolean(draft.include_browser);
    host.feedbackSubmitAttemptKey = String(draft.attempt_key || randomId());
    $("feedbackDraftBar")?.classList.remove("hidden");
    return true;
  }

  function clearFeedbackDraft() {
    const owner = offlineRecoveryOwner();
    if (owner) offlineDraftStore.remove(owner, "feedback:submit");
    host.feedbackSubmitAttemptKey = "";
    if ($("feedbackToolId")) $("feedbackToolId").value = "";
    if ($("feedbackTitleInput")) $("feedbackTitleInput").value = "";
    if ($("feedbackContent")) $("feedbackContent").value = "";
    if ($("feedbackErrorCode")) $("feedbackErrorCode").value = "";
    $("feedbackDraftBar")?.classList.add("hidden");
  }

  async function openFeedbackModal(id = "") {
    closeAccountMenu();
    if (!state.session || !state.account) {
      showAuth(t('ideas.login'), { mode: "login", path: "/login" });
      return;
    }
    $("feedbackMessage").textContent = "";
    restoreFeedbackDraft();
    mineOffset=0;
    for(const control of ["mineQuery","mineType","mineStage","mineSince"]) $(control).value="";
    const detail = typeof id === "string" && id;
    showFeedbackView(detail ? "feedbackMineView" : "feedbackSubmitView");
    openModal("feedbackModal");
    await Promise.allSettled([loadMyFeedback(detail), loadFeatureVoting()]);
  }

  async function submitFeedback(event) {
    event.preventDefault();
    const button = $("submitFeedbackBtn");
    if (button.disabled) return;
    const ownerId = offlineRecoveryOwner();
    if (!ownerId) return;
    button.disabled = true;
    $("feedbackMessage").textContent = "";
    const payload = {
      type: $("feedbackType").value,
      title: $("feedbackTitleInput").value.trim(),
      content: $("feedbackContent").value.trim(),
      route: $("feedbackIncludeRoute").checked ? location.pathname : "",
      tool_id: $("feedbackToolId").value.trim().toLowerCase(),
      app_version: $("feedbackIncludeVersion").checked ? (staticChangelogEntries(window)[0]?.version || APP_VERSION) : "",
      browser_info: $("feedbackIncludeBrowser").checked ? navigator.userAgent.slice(0, 240) : "",
      error_code: $("feedbackErrorCode").value.trim(),
    };
    const opId = host.feedbackSubmitAttemptKey || (host.feedbackSubmitAttemptKey = randomId());
    if (navigator.onLine === false) {
      await offlineOutbox.enqueue({
        ownerId,
        kind: "feedback_submit",
        payload,
        label: t('ideas.submit',{title:payload.title.slice(0,24)||payload.type}),
        opId,
      });
      clearFeedbackDraft();
      $("feedbackMessage").textContent = t('ideas.offline');
      void registerOfflineBackgroundSync();
      button.disabled = false;
      return;
    }
    try {
      await api("/api/feedback", payload, { headers: { "X-Idempotency-Key": opId } });
      clearFeedbackDraft();
      $("feedbackMessage").textContent = t('ideas.received');
      await loadMyFeedback();
      showFeedbackView("feedbackMineView");
    } catch (error) {
      if (isTransientNetworkError(error)) {
        await offlineOutbox.enqueue({
          ownerId,
          kind: "feedback_submit",
          payload,
          label: t('ideas.submit',{title:payload.title.slice(0,24)||payload.type}),
          opId,
        });
        clearFeedbackDraft();
        $("feedbackMessage").textContent = t('ideas.unavailable');
        void registerOfflineBackgroundSync();
      } else {
        $("feedbackMessage").textContent = error.message;
      }
    } finally {
      button.disabled = false;
    }
  }

  async function voteForFeature(feedbackId, voted) {
    const card = [...document.querySelectorAll("[data-feedback-id]")]
      .find((item) => item.dataset.feedbackId === feedbackId);
    const button = card?.querySelector("[data-feedback-vote]");
    const ownerId = offlineRecoveryOwner();
    if (button) button.disabled = true;
    const payload = { feedback_id: feedbackId, voted };
    if (navigator.onLine === false && ownerId) {
      await offlineOutbox.enqueue({
        ownerId,
        kind: "feedback_vote",
        payload,
        label: voted ? t('ideas.upvote') : t('ideas.remove'),
        refKey: `feedback_vote:${feedbackId}`,
      });
      $("feedbackMessage").textContent = t('ideas.offlineVote');
      void registerOfflineBackgroundSync();
      if (button?.isConnected) button.disabled = false;
      return;
    }
    try {
      const { suggestion } = await api("/api/feedback/vote", payload, { headers: { "X-Idempotency-Key": randomId() } });
      button.setAttribute("aria-pressed", String(suggestion.voted));
      button.classList.toggle("active", suggestion.voted);
      button.textContent = suggestion.voted ? t('ideas.unvote') : t('ideas.vote');
      card.querySelector("p").textContent = feedbackStatusLabel(suggestion.status) + " · " + t('ideas.votes',{count:suggestion.vote_count});
      $("feedbackMessage").textContent = voted ? t('ideas.recorded') : t('ideas.removed');
    } catch (error) {
      if (ownerId && isTransientNetworkError(error)) {
        await offlineOutbox.enqueue({
          ownerId,
          kind: "feedback_vote",
          payload,
          label: voted ? t('ideas.upvote') : t('ideas.remove'),
          refKey: `feedback_vote:${feedbackId}`,
        });
        $("feedbackMessage").textContent = t('ideas.queued');
        void registerOfflineBackgroundSync();
      } else {
        $("feedbackMessage").textContent = error.message;
      }
    } finally {
      if (button?.isConnected) button.disabled = false;
    }
  }

  return {
    FEEDBACK_STATUS_LABELS, productOptions, renderReleaseLinks, showProductUpdates,
    feedbackTimeline, bindProductUpdates, feedbackTypeLabel, feedbackStatusLabel,
    feedbackMetadata, showFeedbackView, loadMyFeedback, loadFeatureVoting, saveFeedbackDraft,
    clearFeedbackDraft, openFeedbackModal, submitFeedback,
    invalidateRequests() { feedbackLoadSequence++; },
    clearReleasePlans() { publicReleasePlans = []; },
    get refreshProductLabels() { return refreshProductLabels; },
    get adminOffset() { return adminOffset; },
  };
}
