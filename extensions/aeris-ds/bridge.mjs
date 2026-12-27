// Match Task22 filename restrictions, keeping the original title in the document.
export function knowledgeName(title, tag) {
  const stem=(tag ? "["+tag+"] " : "")+title;
  const safe=stem.normalize("NFC").replace(/[^\p{L}\p{M}\p{N} _.,()\[\]+=#&'-]+/gu,"-");
  return Array.from(safe).slice(0,65).join("")+".md";
}

// Injected only into the active top frame after a toolbar gesture.
export function capture(mode) {
  if (!/^https?:$/.test(location.protocol) || location.username || location.password) return null;
  const result = {title: document.title.slice(0,140), url: location.origin + location.pathname, text: ""};
  if (mode === "link") return result;
  const exclude = "form,input,select,textarea,button,script,style,noscript,template,[contenteditable],[hidden],[aria-hidden=true]";
  if (mode === "selection") {
    const selection = getSelection();
    if (!selection?.rangeCount || selection.isCollapsed || document.activeElement?.closest(exclude)) return null;
    const range = selection.getRangeAt(0);
    if (range.cloneContents().querySelector(exclude) || selection.anchorNode.parentElement?.closest(exclude)) return null;
    result.text = String(selection);
    if (result.text.length > 60000) return {tooLong:true};
    return result.text.trim() ? result : null;
  }
  // Same visible-text boundary as Aeris Task83. Never serialize HTML or form values.
  const area = document.querySelector("article, main") || document.body;
  const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
  let previous, visited = 0;
  while (walker.nextNode()) {
    if (++visited > 12000) return {tooLong:true};
    const parent = walker.currentNode.parentElement;
    if (!parent || parent.closest(exclude + ",nav,aside,footer,[role=navigation],[role=banner]") ||
        !parent.checkVisibility({opacityProperty:true,visibilityProperty:true,checkOpacity:true,checkVisibilityCSS:true})) continue;
    const text = walker.currentNode.data.trim();
    if (!text) continue;
    const block = parent.closest("li,h1,h2,h3,h4,p,pre,blockquote,td,th") || parent;
    const start = previous !== block;
    const prefix = !start ? "" : block.matches("li") ? "- " : /^H[1-4]$/.test(block.tagName) ? "#".repeat(+block.tagName[1]) + " " : "";
    result.text += (previous ? start ? "\n" : " " : "") + prefix + text;
    if (result.text.length > 60000) return {tooLong:true};
    previous = block;
  }
  return result.text ? result : null;
}

// Runs in an isolated world on the requested first-party page only.
// The application still owns confirmation, authentication, upload and generation.
export async function deliver({kind, origin, text, name}) {
  const path = kind === "knowledge" ? "/knowledge" : kind === "history" ? "/settings/history" : "/";
  if (location.origin !== origin || location.pathname !== path || location.search || location.hash) return "wrong";
  if (kind === "draft") {
    const field = document.querySelector("#chat-composer textarea#draft");
    if (!field || field.disabled || !field.getClientRects().length) return "wait";
    if (field.value || field.readOnly) return "occupied";
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(field,text);
    field.dispatchEvent(new Event("input",{bubbles:true}));
    field.focus();
    return "ok";
  }
  const history = kind === "history";
  if (history && !document.querySelector(".history-import-dialog[open]")) {
    const open = document.querySelector(".history-import-setting .role-actions button");
    if (!open || open.disabled) return "wait";
    open.click();
    return "wait";
  }
  const field = document.querySelector(history ? '.history-import-dialog[open] .history-import-drop input[type="file"]' : '#knowledgeFileInput[type="file"]');
  if (!field || field.disabled) return "wait";
  if (history && document.querySelector(".history-import-file-meta")) return "occupied";
  if (history && !document.querySelector(".history-import-drop button:enabled")) return "wait";
  if (!history && (!document.querySelector('#knowledgeStatusPill[data-tone="success"]') ||
      !document.querySelector("#knowledgeUploadDropZone")?.getClientRects().length)) return "wait";
  const transfer = new DataTransfer();
  transfer.items.add(new File([text], name, {type:history ? "application/json" : "text/markdown"}));
  field.files = transfer.files;
  field.dispatchEvent(new Event("change",{bubbles:true}));
  await new Promise(resolve=>setTimeout(resolve,100));
  if (history && !document.querySelector(".history-import-file-meta")) return "wrong";
  if (!history && ![...document.querySelectorAll('[data-kb-queue-status="queued"] .kb-batch-item-name')]
      .some(item=>item.textContent===name)) return "wrong";
  return "ok";
}

export async function handoff(kind, text, name) {
  const origin = kind === "knowledge" ? "https://thewyj.uk" : "https://ds.thewyj.uk";
  const url = origin + (kind === "knowledge" ? "/knowledge" : kind === "history" ? "/settings/history" : "/");
  const permission = {origins:[origin + "/*"]};
  if (!await chrome.permissions.request(permission)) throw Error("未授权访问目标站，草稿已保留。");
  const tab = await chrome.tabs.create({url});
  for (let retry=0; retry<40; retry++) {
    await new Promise(resolve=>setTimeout(resolve,350));
    const current = await chrome.tabs.get(tab.id);
    if (current.status !== "complete") continue;
    if (current.url !== url || !current.active) break;
    const [{result}] = await chrome.scripting.executeScript({
      target:{tabId:tab.id},func:deliver,args:[{kind,origin,text,name}]
    });
    if (result === "ok") return;
    if (result === "occupied") throw Error("目标页已有草稿，未覆盖。请先处理现有内容。");
    if (result !== "wait") break;
  }
  throw Error("未能交接。请确认已登录、入口可用，保持新标签页在前台后重试。");
}
