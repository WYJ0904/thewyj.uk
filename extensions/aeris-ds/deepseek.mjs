// One explicit, local snapshot of rendered messages. No scroll automation,
// network requests, framework state, clipboard access or background listeners.
export function readDeepSeek() {
  if (location.origin!=="https://chat.deepseek.com") return null;
  const visible=el=>!el.closest("button,script,style,textarea,form,[contenteditable],[hidden],[aria-hidden=true],.ds-think-content") &&
    el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
  let visited=0, size=0;
  function render(node,depth=0) {
    if (++visited>75000 || depth>60) throw Error("网页过大，请改用导出的 JSON。");
    if (node.nodeType===3) return node.data;
    if (node.nodeType!==1 || !visible(node)) return "";
    const tag=node.localName;
    if (tag==="pre") {
      const code=node.querySelector("code") || node;
      const fence="`".repeat(Math.max(3,...Array.from(code.innerText.matchAll(/`+/g),m=>m[0].length+1)));
      const lang=code.className.match(/language-([\w+-]+)/)?.[1] || "";
      return "\n\n"+fence+lang+"\n"+code.innerText+"\n"+fence+"\n\n";
    }
    const body=Array.from(node.childNodes,n=>render(n,depth+1)).join("");
    if (tag==="br") return "\n";
    if (tag==="strong" || tag==="b") return "**"+body+"**";
    if (tag==="em" || tag==="i") return "*"+body+"*";
    if (tag==="code") return "`"+body+"`";
    if (tag==="li") return "- "+body+"\n";
    if (tag==="blockquote") return body.trim().split("\n").map(s=>"> "+s).join("\n")+"\n\n";
    if (/^h[1-6]$/.test(tag)) return "#".repeat(+tag[1])+" "+body+"\n\n";
    if (tag==="p") return body+"\n\n";
    if (tag==="tr") return "| "+body+"\n"+(node.querySelector("th")?"| --- ".repeat(node.cells.length)+"|\n":"");
    if (tag==="td" || tag==="th") return body.trim()+" | ";
    return body;
  }
  const rows=[...document.querySelectorAll("[data-message-author-role],.ds-message,[data-message-id][data-role]")];
  const messages=[];
  for (const row of rows) {
    if (!visible(row) || row.parentElement.closest("[data-message-author-role],.ds-message,[data-message-id][data-role]")) continue;
    const md=[...row.querySelectorAll(".ds-markdown")].filter(visible);
    const explicit=row.dataset.messageAuthorRole || row.dataset.role;
    if (explicit && !/^(assistant|user)$/i.test(explicit)) continue;
    const role=explicit?.toLowerCase() || (md.length ? "assistant" : "user");
    const text=(md.length ? md : [row]).map(el=>render(el).trim()).join("\n\n");
    if (!text) continue;
    size+=text.length;
    if (size>4000000 || messages.length>=5000) return {tooLong:true};
    messages.push({role,text});
  }
  return messages.length ? {title:document.title.slice(0,140),messages} : null;
}
