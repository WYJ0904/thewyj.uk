// Convert only visible turns. Never pass through account metadata, tools, hidden
// reasoning, pointers or system instructions from a source export.
class Unsupported extends Error {}

function branch(items, current, parent) {
  const map=new Map(items.map(item=>[item.id,item]));
  if (map.size!==items.length) throw Error("重复的消息编号。");
  const turns=[];
  while (current!=null) {
    const node=map.get(current);
    if (!node) throw Error("对话分支缺失或循环，请检查源文件。");
    map.delete(current);
    turns.push(node);
    current=node[parent];
  }
  return turns.reverse();
}
function turn(message) {
  const name=String(message.role ?? message.sender ?? message.author?.role ?? "").toLowerCase();
  if (["system","developer","tool"].includes(name)) return [];
  const role=({human:"user",user:"user",model:"assistant",assistant:"assistant"})[name];
  if (role!=="user" && role!=="assistant") throw new Unsupported("不支持的消息角色。");
  let text=message.text ?? message.content;
  if (Array.isArray(message.fragments)) {
    text=message.fragments.filter(p=>["REQUEST","RESPONSE","TEMPLATE_RESPONSE"].includes(p.type))
      .map(p=>typeof p.content==="string" ? p.content : "").join("");
  } else if (Array.isArray(text) || Array.isArray(text?.parts) || Array.isArray(message.parts)) {
    const parts=Array.isArray(text) ? text : text?.parts ?? message.parts;
    text=parts.map(p=>typeof p==="string" ? p : (!p?.type || p.type==="text") && !p?.thought && typeof p?.text==="string" ? p.text : "").join("");
  }
  if (typeof text!=="string" || !text.trim()) throw new Unsupported("含纯图片、空正文或不支持的消息。");
  return [{role,text}];
}
// DS exports store attempts separately. Match the current branch and the last
// visible reply per user turn, never the storage order or a different retry.
function dsRows(item) {
  const id=item.conversation?.activeBranchId;
  if (item.schema_version!==1 || typeof id!=="string" || !id ||
      ![item.messages,item.attempts,item.branchMessages,item.branchAttempts].every(Array.isArray)) {
    throw new Unsupported("需要完整的 DS 对话 JSON。");
  }
  const messages=new Map(item.messages.map(m=>[m.id,m]));
  const attempts=new Map(item.attempts.map(a=>[a.id,a]));
  if (messages.size!==item.messages.length || attempts.size!==item.attempts.length) throw Error("重复的 DS 消息或回复编号。");
  const active=item.branchMessages.filter(m=>m.branchId===id).sort((a,b)=>a.position-b.position);
  const latest=new Map();
  for (const ref of item.branchAttempts) {
    if (ref.branchId!==id) continue;
    const previous=latest.get(ref.messageId);
    if (!Number.isSafeInteger(ref.position) || previous?.position===ref.position) throw Error("DS 回复顺序无效。");
    if (!previous || ref.position>previous.position) latest.set(ref.messageId,ref);
  }
  const rows=[];
  const seen=new Set();
  for (const [i,ref] of active.entries()) {
    const m=messages.get(ref.messageId);
    if (!m || typeof m.id!=="string" || seen.has(m.id) || !Number.isSafeInteger(ref.position) ||
        active[i-1]?.position===ref.position) throw Error("DS 消息缺失或顺序无效。");
    seen.add(m.id);
    rows.push({role:m.role,text:m.content});
    const reply=latest.get(m.id);
    if (!reply) continue;
    const attempt=attempts.get(reply.attemptId);
    if (m.role!=="user" || !attempt || attempt.messageId!==m.id) throw Error("DS 回复与消息不匹配。");
    rows.push({role:"assistant",text:attempt.answer});
  }
  return rows;
}

function parseSession(item,index) {
  if (!item || typeof item!=="object" || Array.isArray(item)) throw new Unsupported("不支持的会话格式。");
  let rows=item.messages ?? item.chat_messages ?? item.contents;
  const ds="branchMessages" in item || "branchAttempts" in item || item.conversation?.activeBranchId!==undefined;
  if (ds) {
    rows=dsRows(item);
  } else if (item.mapping && item.current_node) {
    const entries=Object.entries(item.mapping).map(([id,node])=>({id,parent:node.parent,message:node.message}));
    rows=branch(entries,item.current_node,"parent").map(n=>n.message)
      .filter(m=>m && !m.metadata?.is_visually_hidden_from_conversation && (!m.recipient || m.recipient==="all"));
  } else if (Array.isArray(rows) && rows.some(m=>m.parent_id!==undefined)) {
    const last=item.current_message_id ?? Math.max(...rows.map(m=>m.id));
    rows=branch(rows,last,"parent_id");
  } else if (item.chat_messages?.some(m=>m.parent_message_uuid)) {
    const nodes=rows.map(m=>({...m,id:m.uuid,parent:m.parent_message_uuid==="00000000-0000-0000-0000-000000000000"?null:m.parent_message_uuid}));
    rows=branch(nodes,item.current_leaf_message_uuid ?? nodes.at(-1).id,"parent");
  }
  if (!Array.isArray(rows)) throw new Unsupported("不支持的会话格式。");
  if (rows.length>5000) throw Error("会话超过 5000 条消息。");
  const messages=rows.flatMap(turn);
  if (!messages.length) throw new Unsupported("没有可迁移的问答正文。");
  return {title:String((ds && item.conversation.title) || item.title || item.name || "对话 "+(index+1)).slice(0,140),messages};
}

export function sessions(data,report) {
  const collection=Array.isArray(data) ? data : data?.conversations ?? [data];
  if (!Array.isArray(collection) || !collection.length) throw Error("文件为空。");
  const flat=collection.every(m=>m && (m.role || m.sender) && !m.messages && !m.chat_messages && !m.mapping && !m.contents);
  const list=flat ? [{messages:collection}] : collection;
  if (list.length>1000) throw Error("单次最多读取 1000 个会话。");
  const chats=[], issues=[];
  for (const [index,item] of list.entries()) {
    try { chats.push(parseSession(item,index)); }
    catch (error) {
      const reason=error instanceof TypeError || error instanceof RangeError ? "会话数据结构无效。" : error.message;
      issues.push({number:index+1,skipped:error instanceof Unsupported,reason});
    }
  }
  if (!report && !chats.length) throw Error(issues[0].reason);
  report?.(chats.length,issues);
  return chats;
}

export function markdown({messages}) {
  return messages.map(({role,text})=>(role==="user"?"## 用户":"## 助手")+"\n\n"+text).join("\n\n");
}

// DS's native v3 importer requires a USER root and alternating roles.
export function asDS(title, messages) {
  if (!messages.length || messages.length>5000 || messages.some((m,i)=>m.role!==(i%2?"assistant":"user"))) {
    throw Error("原生导入需从用户开始并交替问答。请调整勾选，或用「作为草稿」保留角色文字。");
  }
  const now=new Date().toISOString();
  const session={id:crypto.randomUUID(),title,inserted_at:now,updated_at:now,current_message_id:messages.length,
    messages:messages.map(({role,text},i)=>({
      id:i+1,parent_id:i || null,role:role.toUpperCase(),status:"FINISHED",inserted_at:now,
      thinking_enabled:false,search_enabled:false,accumulated_token_usage:0,
      fragments:[{type:role==="user"?"REQUEST":"RESPONSE",content:text}]
    }))};
  if (messages.some(m=>m.text.length>1048576) || new Blob([JSON.stringify(session)]).size>8*1024*1024)
    throw Error("超出 DS 单条或单会话上限，请分段选择。");
  return session;
}
