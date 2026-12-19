import { t } from "../core/i18n.js?release=20261219-aeris-task62-fluid-navigation";
import { jsonDiagnostic, showJsonResult } from "../core/ui.js?release=20261219-aeris-task62-fluid-navigation";
import { getOpenCcSource, loadOpenCcMaps, runTextOperation } from "./text.js?release=20261219-aeris-task62-fluid-navigation";

export function createTextView({
  fetchStaticText, byId, saveToolDraft, readToolDraft, clearToolDraft, setMessage, escapeHtml,
  downloadText, copyText, renderConfigControls, bindConfigControls,
}) {
  function textToolFields(toolId) {
    const secondaryTools = new Set(["find-replace", "regex-replace", "text-diff"]);
    const parameterLabels = {
      "line-prefix": t('toolsUI.prefix'), "line-suffix": t('toolsUI.suffix'), "line-numbers": t('toolsUI.separator'),
      "find-replace": t('toolsUI.find'), "regex-replace": t('toolsUI.regex'),
    };
    const options = {
      "letter-case": [["upper", t('toolsUI.upper')], ["lower", t('toolsUI.lower')], ["title", t('toolsUI.title')]],
      "regex-replace": [["g", t('toolsUI.global')], ["gi", t('toolsUI.ignoreCase')], ["gm", t('toolsUI.multiline')]],
      "sort-lines": [["asc", t('toolsUI.asc')], ["desc", t('toolsUI.desc')]],
      base64: [["encode", t('toolsUI.encode')], ["decode", t('toolsUI.decode')]], "url-code": [["encode", t('toolsUI.encode')], ["decode", t('toolsUI.decode')]],
      "html-entities": [["encode", t('toolsUI.encode')], ["decode", t('toolsUI.decode')]], "unicode-code": [["encode", t('toolsUI.escape')], ["decode", t('toolsUI.unescape')]],
      "chinese-convert": [["traditional", t('toolsUI.traditional')], ["simple", t('toolsUI.simplified')]],
    };
    const optionHtml = options[toolId] ? `<label><span data-msg="toolsUI.mode">${escapeHtml(t('toolsUI.mode'))}</span><select id="textToolOption" data-config="option">${options[toolId].map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></label>` : "";
    const parameterHtml = parameterLabels[toolId] ? `<label><span>${parameterLabels[toolId]}</span><input id="textToolParameter" data-config="parameter" /></label>` : '<input id="textToolParameter" type="hidden" />';
    const secondaryHtml = secondaryTools.has(toolId) ? `<label class="tool-wide"><span>${toolId === "text-diff" ? t('toolsUI.compare') : t('toolsUI.replace')}</span><textarea id="textToolSecondary" ${toolId === "text-diff" ? "" : "data-config=\"replacement\""}></textarea></label>` : '<textarea id="textToolSecondary" class="hidden"></textarea>';
    return { optionHtml, parameterHtml, secondaryHtml };
  }

  function renderTextTool(tool) {
    const json = ["json-format", "json-minify", "json-validate"].includes(tool.id);
    const { optionHtml, parameterHtml, secondaryHtml } = textToolFields(tool.id);
    const hasOptions = Boolean(optionHtml || parameterHtml.includes("<label"));
    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form text-tool-form" data-workspace-kind="split-editor"${json ? " data-json" : ""}>
      <div class="tool-editor-toolbar">
        ${hasOptions ? `<div class="tool-options tool-toolbar-options">${parameterHtml}${optionHtml}</div>` : `${parameterHtml}<div class="tool-toolbar-spacer"></div>`}
        <div class="tool-command-row">
          <button class="primary" id="runTextToolBtn" type="button" data-msg="toolsUI.process">${escapeHtml(t('toolsUI.process'))}</button>
          <button class="button-secondary" id="copyTextToolBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button>
          <button class="button-ghost" id="downloadTextToolBtn" type="button" data-msg="toolsUI.txt">${escapeHtml(t('toolsUI.txt'))}</button>
          <button class="button-ghost" id="clearTextToolBtn" type="button" data-msg="common.clear">${escapeHtml(t('common.clear'))}</button>
          ${json ? `<button class="button-ghost" id="undoJsonClear" type="button" hidden data-msg="trial.undo">${escapeHtml(t('trial.undo'))}</button>` : ""}
        </div>
      </div>
      <div class="tool-split-pane">
        <div class="tool-pane-input">
          <div class="tool-pane-head"><span data-msg="workflow.input">${escapeHtml(t('workflow.input'))}</span><small id="textInputMeta" data-msg="toolsUI.zero">${escapeHtml(t('toolsUI.zero'))}</small></div>
          <label class="tool-wide tool-pane-field"><span class="visually-hidden" data-msg="workflow.inputText">${escapeHtml(t('workflow.inputText'))}</span><textarea id="textToolInput" spellcheck="false" placeholder="${escapeHtml(t('toolsUI.inputHint'))}"></textarea></label>
          ${secondaryHtml}
        </div>
        <div class="tool-pane-output">
          ${json ? `<pre class="json-result" id="jsonResult" tabindex="0" aria-label="${escapeHtml(t('search.result'))}" hidden></pre>` : ""}
          <div class="tool-pane-head"><span data-msg="search.result">${escapeHtml(t('search.result'))}</span><small id="textOutputMeta" data-msg="toolsUI.zero">${escapeHtml(t('toolsUI.zero'))}</small></div>
          <label class="tool-wide tool-pane-field"><span class="visually-hidden" data-msg="search.result">${escapeHtml(t('search.result'))}</span><textarea id="textToolOutput" readonly placeholder="${escapeHtml(t('toolsUI.resultHint'))}"></textarea></label>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;
    const updateMeta = (textarea, metaEl) => {
      if (!textarea || !metaEl) return;
      const val = textarea.value || "";
      const lines = val ? val.split(/\r?\n/).length : 0;
      metaEl.textContent = t('toolsUI.stats',{characters:val.length,lines});
    };
    const inputEl = byId("textToolInput");
    const secondaryEl = byId("textToolSecondary");
    const parameterEl = byId("textToolParameter");
    const optionEl = byId("textToolOption");
    const outputEl = byId("textToolOutput");
    const result = byId("jsonResult");
    const undo = byId("undoJsonClear");
    let previousInput = "";
    function resetJson() {
      if (!json) return;
      previousInput = "";
      undo.hidden = result.hidden = true;
      result.textContent = outputEl.value = "";
      inputEl.removeAttribute("aria-invalid");
      updateMeta(outputEl, byId("textOutputMeta"));
      setMessage("");
    }
    if (json) {
      inputEl.addEventListener("input", resetJson);
      undo.addEventListener("click", () => {
        if (!previousInput || inputEl.value) return;
        inputEl.value = previousInput;
        inputEl.dispatchEvent(new Event("input"));
        inputEl.focus({ preventScroll: true });
        setMessage(t('toolRun.restored'));
      });
    }
    const draftId = `tool:text:${tool.id}`;
    const saveTextDraft = () => {
      const payload = {
        input: inputEl?.value || "",
        secondary: secondaryEl?.value || "",
        parameter: parameterEl?.value || "",
        option: optionEl?.value || "",
      };
      if (payload.input || payload.secondary || payload.parameter) {
        saveToolDraft(draftId, "tool_text", payload, t('toolRun.draft',{a:tool.name}));
      } else {
        clearToolDraft(draftId);
      }
    };
    const savedTextDraft = readToolDraft(draftId)?.data;
    if (savedTextDraft) {
      if (inputEl && typeof savedTextDraft.input === "string") inputEl.value = savedTextDraft.input;
      if (secondaryEl && typeof savedTextDraft.secondary === "string") secondaryEl.value = savedTextDraft.secondary;
      if (parameterEl && typeof savedTextDraft.parameter === "string") parameterEl.value = savedTextDraft.parameter;
      if (optionEl && typeof savedTextDraft.option === "string" && [...optionEl.options].some((o) => o.value === savedTextDraft.option)) {
        optionEl.value = savedTextDraft.option;
      }
      updateMeta(inputEl, byId("textInputMeta"));
    }
    inputEl?.addEventListener("input", () => { updateMeta(inputEl, byId("textInputMeta")); saveTextDraft(); });
    secondaryEl?.addEventListener("input", saveTextDraft);
    parameterEl?.addEventListener("input", saveTextDraft);
    optionEl?.addEventListener("change", saveTextDraft);
    byId("clearTextToolBtn")?.addEventListener("click", () => {
      if (json) {
        if (!inputEl.value) return;
        resetJson();
        previousInput = inputEl.value;
        undo.hidden = false;
      }
      if (inputEl) inputEl.value = "";
      if (byId("textToolSecondary")) byId("textToolSecondary").value = "";
      if (outputEl) outputEl.value = "";
      clearToolDraft(draftId);
      updateMeta(inputEl, byId("textInputMeta"));
      updateMeta(outputEl, byId("textOutputMeta"));
      setMessage(json ? t('toolRun.cleared') : "");
      inputEl?.focus({ preventScroll: true });
    });
    byId("runTextToolBtn").addEventListener("click", async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        if (tool.id === "chinese-convert") {
          setMessage(t('toolRun.dictionary'));
          await loadOpenCcMaps(fetchStaticText);
        }
        const output = runTextOperation(tool.id, byId("textToolInput").value, byId("textToolSecondary").value, byId("textToolParameter").value, byId("textToolOption")?.value || "");
        byId("textToolOutput").value = output;
        if (json && tool.id !== "json-validate") {
          showJsonResult(result, output);
          result.hidden = false;
        }
        updateMeta(outputEl, byId("textOutputMeta"));
        setMessage(tool.id === "chinese-convert" && getOpenCcSource() !== "opencc" ? t('toolRun.fallback') : t('toolRun.done'));
      } catch (error) {
        if (json) inputEl.setAttribute("aria-invalid", "true");
        setMessage(t('toolRun.error') + (json ? jsonDiagnostic(inputEl.value, error) : error.message), true);
      } finally {
        button.disabled = false;
      }
    });
    byId("copyTextToolBtn").addEventListener("click", (event) => copyText(byId("textToolOutput").value, event.currentTarget));
    byId("downloadTextToolBtn").addEventListener("click", () => downloadText(`${tool.id}-${Date.now()}.txt`, byId("textToolOutput").value));
    bindConfigControls();
  }

  return {
    renderTextTool,
  };
}
