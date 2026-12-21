import { translate } from "../core/locale.js?release=20261221-aeris-v70-accounts";
import { cleanImage,clipFile } from "./clip-doc.js?release=20261221-aeris-v70-accounts";

const messages={
  local:["离线阅读","Offline reading","オフライン閲覧"],
  offlineSearch:["搜索离线正文","Search offline text","オフライン本文を検索"],
  noMatch:["没有匹配的剪藏。","No matching clips.","一致するクリップはありません。"],
  protect:["仅保存本页已缓存的正文，替换本机副本，24 小时有效。使用独立口令（至少 10 位），勿用登录密码。","Replace the local copy with cached text for 24 hours. Use a separate passphrase of 10+ characters, never your login password.","このタブの本文で端末のコピーを更新し、24 時間保存します。ログイン用とは別の 10 文字以上のパスフレーズを使用してください。"],
  phrase:["离线口令","Offline passphrase","オフライン用パスフレーズ"],
  saveLocal:["加密保存正文","Save encrypted text","本文を暗号化して保存"],
  forgetLocal:["移除离线副本","Remove offline copy","端末のコピーを削除"],
  unlock:["只读解锁","Unlock read-only","読み取り専用で開く"],
  lock:["锁定","Lock","ロック"],
  denied:["无法解锁，请核对口令或联网更新副本。","Cannot unlock. Check your passphrase or refresh online.","開けません。パスフレーズを確認するか、オンラインで更新してください。"],
  saved:["已加密保存","Saved encrypted copy","暗号化して保存しました"],
  duplicate:["已保存或排队。修改内容可另存版本。","Already saved or queued. Edit to save a new version.","保存済みまたは処理中です。編集して別版を保存できます。"],
  search:["搜索已加载的剪藏和笔记","Search loaded clips and notes","読み込んだクリップとメモを検索"],
  syncedNote:["私人笔记","Private note","非公開メモ"],
  syncNote:["同步笔记","Sync note","メモを同期"],
  synced:["已同步","Synced","同期済み"],
  unsaved:["修改尚未同步","Changes not synced","変更は未同期です"],
  conflict:["其他设备已更新。请核对云端版本，再决定是否保存。","Another device updated this note. Compare the saved version before saving.","別の端末で変更されました。保存前に同期済みの内容を確認してください。"],
  note:["笔记（仅在此标签页保留）","Note (this tab only)","メモ（このタブのみ）"],
  source:["打开原文","Open source","原文を開く"],
  unavailable:["此标签页没有缓存正文","No text cached in this tab","このタブには本文がありません"],
  storage:["无法暂存，刷新后可能丢失。","Browser storage unavailable. Edits may be lost on reload.","保存できません。再読み込みで編集が失われます。"],
  clip:["网页剪藏","Web clip","ウェブクリップ"],
  help:["复制代码作为浏览器书签的网址，在有权阅读的网页运行。也可在兼容设备安装 Aeris 后使用系统分享。只保存你核对过的内容，不抓取网址。","Copy the code into a bookmark’s URL. Run it on a page you may read, or share to installed Aeris on supported devices. Review before saving. Links are never fetched.","コードをブックマークの URL に設定し、閲覧権限のあるページで実行。対応端末ではインストールした Aeris に共有できます。保存前にご確認ください。リンク先は取得しません。"],
  copy:["复制书签代码","Copy bookmarklet","ブックマーク用コードをコピー"],
  copied:["已复制","Copied","コピーしました"],
  title:["标题","Title","タイトル"],url:["来源链接（移除查询及片段）","Source URL (query and fragment removed)","出典 URL（クエリ・フラグメント除去）"],
  selection:["选中文字","Selection","選択範囲"],body:["正文","Page text","本文"],
  image:["图片（PNG/JPEG，最多 4 MiB，存入 Word 原件）","Image (PNG/JPEG up to 4 MiB, saved in the Word original)","画像（PNG/JPEG、4 MiB まで、Word 原本に保存）"],
  queue:["确认加入上传队列","Confirm and queue","確認してキューに追加"],
  queued:["已加入，请点击「开始上传并建立索引」。","Queued. Start the upload to save and index.","追加しました。アップロードを開始すると保存されます。"],
  reset:["清空","Clear","クリア"],remove:["移除图片","Remove image","画像を削除"],
  fail:["请检查内容、图片和网址。分享已失效时请重试或手动粘贴。","Check the content, image and URL. Retry expired shares or paste manually.","内容・画像・URL をご確認ください。共有の期限切れ時は再試行または貼り付けてください。"],
  limit:["资料数量或容量不足，请检查知识库。","Check your document and storage limits.","資料数と空き容量をご確認ください。"],
  privacy:["请去除隐私信息。按文件大小计入容量，剪藏不调用 AI。","Remove sensitive content. Stored file size counts toward your quota. Clipping uses no AI.","個人情報を除いてください。保存ファイルのサイズが容量に加算されます。AI は使用しません。"]
};
const t=k=>translate(messages,k);
const clean=(v,n)=>String(v||"").replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069\ufffe\uffff]/g,"").trim().slice(0,n);
export function safeSource(raw){
  if(!raw)return "";
  if(typeof raw!=="string"||raw.length>4096||!/^https?:\/\/[^\s\\]+$/i.test(raw))throw Error();
  const url=new URL(raw);
  if(url.username||url.password)throw Error();
  return url.origin+url.pathname;
}

// Runs in the source page. No fetch, no cookies, no forms, no hidden markup.
function collect(origin){
  if(!/^https?:$/.test(location.protocol)||location.username||location.password)return;
  const win=window.open(origin+"/knowledge?clip83=bookmark","_blank");
  if(!win)return;
  const selection=getSelection();
  const data={title:document.title.slice(0,140),url:location.origin+location.pathname,
    selection:document.activeElement?.closest("input,textarea,[contenteditable]")?"":String(selection).slice(0,10000),body:""};
  const area=document.querySelector("article,main")||document.body;
  let previous;
  const walker=document.createTreeWalker(area,NodeFilter.SHOW_TEXT);
  for(let i=0;i<8000&&data.body.length<60000&&walker.nextNode();i++){
    const p=walker.currentNode.parentElement;
    if(!p||p.closest("nav,aside,footer,[role=navigation],[role=banner],ins,form,input,select,textarea,script,style,noscript,template,[contenteditable],[hidden],[aria-hidden=true]")||
       !p.getClientRects().length||getComputedStyle(p).visibility!=="visible")continue;
    const s=walker.currentNode.data.trim();
    if(!s)continue;
    const block=p.closest("li,h1,h2,h3,h4,td,th,p,blockquote")||p;
    const prefix=block===previous?"":block.matches("li")?"• ":/^H[1-4]$/.test(block.tagName)?"#".repeat(Number(block.tagName[1]))+" ":"";
    const separator=!data.body?"":block===previous?" ":block.matches("td,th")&&previous?.parentElement===block.parentElement?"\t":"\n";
    data.body+=(separator+prefix+s).slice(0,60000-data.body.length);
    previous=block;
  }
  const image=[...area.images||area.querySelectorAll("img")].find(x=>selection?.containsNode(x,true)&&x.complete&&x.getClientRects().length);
  const send=blob=>{
    if(blob&&blob.size<=4194304)data.image=blob;
    let attempts=0;
    const timer=setInterval(()=>{
      if(win.closed||attempts++>100)clearInterval(timer);
      else win.postMessage({type:"task83-bookmark",data},origin);
    },300);
    function ack(e){
      if(e.origin===origin&&e.source===win&&e.data==="task83-ok"){
        clearInterval(timer);window.removeEventListener("message",ack);
      }
    }
    window.addEventListener("message",ack);
    setTimeout(()=>window.removeEventListener("message",ack),32000);
  };
  if(image){
    try{
      const c=document.createElement("canvas"),r=Math.min(1,1280/Math.max(image.naturalWidth,image.naturalHeight));
      c.width=Math.ceil(r*image.naturalWidth);c.height=Math.ceil(r*image.naturalHeight);
      c.getContext("2d").drawImage(image,0,0,c.width,c.height);
      c.toBlob(send);return;
    }catch{}
  }
  send(null);
}
export const bookmark=origin=>"javascript:"+encodeURIComponent("("+collect.toString()+")("+JSON.stringify(origin)+")");

let claimed=false;
function incoming(){
  if(claimed)return null;
  const id=new URL(location.href).searchParams.get("clip83")||
    new URL(performance.getEntriesByType("navigation")[0]?.name||location.href).searchParams.get("clip83");
  if(!id)return null;
  claimed=true;
  return new Promise((resolve,reject)=>{
    function message(e){
      if(e.source!==window.opener||!e.source||e.data?.type!=="task83-bookmark")return;
      const data=e.data.data;
      try{
        if(new URL(safeSource(data.url)).origin!==e.origin)throw Error();
        e.source.postMessage("task83-ok",e.origin);
        window.opener=null;
        resolve(data);
      }catch{reject();}
      done();
    }
    function done(){clearTimeout(timer);window.removeEventListener("message",message);}
    const timer=setTimeout(()=>{done();reject();},7000);
    if(id==="bookmark"&&window.opener)window.addEventListener("message",message);
    else if(/^[a-f0-9-]{36}$/.test(id)&&navigator.serviceWorker?.controller){
      const port=new MessageChannel();
      port.port1.onmessage=e=>{done();port.port1.close();if(e.data)resolve(e.data);else reject();};
      navigator.serviceWorker.controller.postMessage({type:"task83-claim",id},[port.port2]);
    }else{done();reject();}
  });
}

export function mountClip({loadClipEnvelope,current,enqueue,owner,documents,exists,api,apiGet,readOnly=false,reload,openDoc}){
  const target=document.getElementById("knowledgeFileInput")?.parentElement;
  if(!target)return;
  // Browsers may read the manifest before the controlling worker is ready.
  const manifest=document.querySelector('link[rel="manifest"]');
  const original=manifest?.href;
  const activate=()=>{if(manifest&&navigator.serviceWorker?.controller)manifest.href="/clip-manifest";};
  navigator.serviceWorker?.addEventListener("controllerchange",activate);
  activate();
  const panel=document.createElement("details");
  panel.id="knowledgeClip";
  target.before(panel);
  const labels=[];
  function add(parent,tag,key){
    const el=document.createElement(tag);
    if(key){labels.push([el,key]);el.textContent=t(key);}
    parent.append(el);
    return el;
  }
  function button(key,fn){
    const b=add(compose,"button",key);
    b.type="button";b.className="button-secondary";b.onclick=fn;
    return b;
  }
  add(panel,"summary","clip");
  const wrap=add(panel,"div");
  add(wrap,"p","help");
  const active=()=>panel.isConnected&&current();
  const compose=add(wrap,"fieldset");
  compose.disabled=readOnly;
  const code=add(wrap,"textarea");
  code.readOnly=true;code.hidden=true;
  code.value=bookmark(location.origin);
  button("copy",async()=>{
    try{await navigator.clipboard.writeText(code.value);status.textContent=t("copied");}
    catch{code.hidden=false;code.select();}
  });
  const inputs={};
  for(const [key,n] of [["title",140],["url",4096],["selection",10000],["body",60000]]){
    const label=add(compose,"label");
    add(label,"span",key);
    const el=add(label,n>4096?"textarea":"input");
    el.maxLength=n;el.dataset.clip=key;el.autocomplete="off";el.spellcheck=false;
    inputs[key]=el;
  }
  const label=add(compose,"label");
  add(label,"span","image");
  const file=add(label,"input");
  file.type="file";file.accept="image/jpeg,image/png";
  const preview=add(compose,"img");
  preview.hidden=true;preview.alt="";
  let image,objectUrl;
  function dropImage(){
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    objectUrl=null;image=null;preview.hidden=true;preview.removeAttribute("src");file.value="";
  }
  async function setImage(blob){
    dropImage();wrap.inert=true;
    try{
      const result=await cleanImage(blob);
      if(!active())return;
      image=result;objectUrl=URL.createObjectURL(result.blob);
      preview.src=objectUrl;preview.hidden=false;status.textContent="";
    }finally{wrap.inert=false;}
  }
  file.onchange=()=>{if(file.files[0])setImage(file.files[0]).catch(()=>{status.textContent=t("fail");});};
  button("remove",dropImage);
  add(wrap,"p","privacy");
  const status=add(wrap,"div");
  status.setAttribute("role","status");
  // Render only entries in the authenticated overview.
  const key="kb.clip.v1."+encodeURIComponent(owner);
  let cache={};
  const queued=new Map();
  try{cache=JSON.parse(sessionStorage.getItem(key)||"{}")||{};}catch{status.textContent=t("storage");}
  function persist(){
    try{sessionStorage.setItem(key,JSON.stringify(cache));}
    catch{status.textContent=t("storage");}
  }
  const fields=Object.entries(inputs);
  wrap.addEventListener("input",e=>{
    if(!active()||!e.target.dataset.clip)return;
    cache.draft=Object.fromEntries(fields.map(([k,v])=>[k,v.value]));
    persist();
  });
  const offline=add(wrap,"section");
  add(offline,"p","protect");
  const secret=phraseField(offline);
  const save=add(offline,"button","saveLocal");
  const remove=add(offline,"button","forgetLocal");
  save.type=remove.type="button";
  save.className=remove.className="button-secondary";
  remove.onclick=()=>{
    generation++;secret.value="";
    remove.hidden=forgetOfflineClips();
    status.textContent=remove.hidden?"":t("storage");
  };
  let generation=0;
  save.onclick=async()=>{
    const start=generation;
    const pass=secret.value;
    secret.value="";save.disabled=true;
    try{
      const session=identity(owner);
      const clips=documents.flatMap(doc=>{
        const entry=cache[doc.file_name];
        return entry?.id===doc.id && entry.text ? [{id:doc.id,text:entry.text}] : [];
      });
      if(!clips.length||!session||pass.trim().length<10)throw Error();
      const manifest=clips.map(c=>c.id);
      const {clientEncryptEnvelope}=await loadClipEnvelope();
      const encrypted=await clientEncryptEnvelope({
        schema_version:schema,created_at:new Date().toISOString(),
        account_binding:{account_id_sha256:await hash(session)},
        manifest,manifest_sha256:await hash(JSON.stringify(manifest)),clips
      },pass);
      const currentDocs=await apiGet("/api/knowledge/overview");
      if(!active()||start!==generation||session!==identity(owner))return;
      if(currentDocs.clip!==true||!manifest.every(id=>currentDocs.documents.some(d=>d.id===id))){
        forgetOfflineClips();throw Error();
      }
      localStorage.setItem(snapshotKey,JSON.stringify({manifest,encrypted}));
      remove.hidden=false;status.textContent=t("saved");
    }catch{status.textContent=t("storage");}
    finally{save.disabled=false;}
  };
  const search=add(wrap,"input");
  search.type="search";
  const shelf=add(wrap,"section");
  const list=add(wrap,"div");
  const remote=clipShelf({shelf,search,api,apiGet,active,openDoc,reload,cache,persist,
    readOnly:()=>readOnly,documents:()=>documents,forget:name=>dispose.forget(name)});
  function render(){
    search.placeholder=t("search");search.setAttribute("aria-label",t("search"));
    list.replaceChildren();
    if(!active())return;
    const term=search.value.trim().toLowerCase();
    for(const doc of documents){
      const name=doc.file_name;
      if(!/^aeris-clip-[a-f0-9-]{36}\.(txt|docx)$/.test(name))continue;
      const entry=cache[name]?.id===doc.id?cache[name]:null;
      const remote=doc.clip_note;
      if(remote&&entry&&entry.note&&entry.revision===undefined)entry.dirty=true;
      if(remote&&entry&&!entry.dirty){
        entry.note=remote.body;
        entry.revision=remote.revision;
      }
      if(![doc.title,entry?.text,entry?.note].join(" ").toLowerCase().includes(term))continue;
      const row=add(list,"details");
      add(row,"summary").textContent=doc.title||name;
      if(!entry){add(row,"p").textContent=t("unavailable");continue;}
      if(entry.text){
        add(row,"time").textContent=new Date(entry.at).toLocaleString(document.documentElement.lang);
        const article=add(row,"p");
        article.style.whiteSpace="pre-wrap";article.style.overflowWrap="anywhere";
        article.textContent=entry.text;
        if(entry.url){
          try{
            const url=safeSource(entry.url);
            const a=add(row,"a");
            a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=t("source");
          }catch{ /* Never navigate to an invalid cached URL. */ }
        }
      }else add(row,"p").textContent=t("unavailable");
      const label=add(row,"label");
      add(label,"span").textContent=t(remote?"syncedNote":"note");
      const note=add(label,"textarea");
      note.disabled=readOnly;note.maxLength=4000;note.value=entry.note||"";
      const info=add(row,"div");
      info.setAttribute("role","status");
      const conflict=remote&&entry.dirty&&entry.revision!==remote.revision;
      if(conflict){
        add(row,"p").textContent=t("conflict");
        add(row,"blockquote").textContent=remote.body;
      }
      if(remote&&entry.dirty)info.textContent=t("unsaved");
      note.oninput=()=>{
        if(!active())return;
        entry.note=note.value;entry.dirty=true;persist();
        if(remote)info.textContent=t("unsaved");
      };
      if(!remote||readOnly)continue;
      const save=add(row,"button");
      save.type="button";save.className="button-secondary";save.textContent=t("syncNote");
      save.onclick=async()=>{
        if(!active()||readOnly||save.disabled||!entry.dirty)return;
        const body=entry.note,revision=remote.revision;
        if(conflict&&!confirm(t("conflict")))return;
        if(!navigator.onLine){
          await queueNote(doc.id,body,revision,info);return;
        }
        save.disabled=true;
        try{
          const result=await api("/api/knowledge/clip-note",{id:doc.id,body,revision});
          if(!active()||cache[name]!==entry||result.revision!==revision+1)return;
          remote.body=body;remote.revision=result.revision;
          entry.revision=result.revision;entry.dirty=entry.note!==body;
          persist();
          info.textContent=t(entry.dirty?"unsaved":"synced");
          if(conflict)render();
        }catch(error){
          if(active())info.textContent=error?.status===409?t("conflict"):t("unsaved");
        }finally{save.disabled=false;}
      };
    }
  }
  const queueNote=(id,body,revision,info)=>remote.enqueue({type:"note.upsert",entity_id:id,base_revision:revision,payload:{body}},info);
  search.oninput=render;
  function clear(){
    delete cache.draft;
    dropImage();
    for(const field of Object.values(inputs))field.value="";
    status.textContent="";code.hidden=true;persist();
  }
  button("reset",clear);
  button("queue",async()=>{
    if(!active()||readOnly||wrap.inert)return;
    wrap.inert=true;
    try{
      inputs.url.value=safeSource(inputs.url.value.trim());
      const values=Object.values(inputs).map(el=>clean(el.value,el.maxLength));
      if(!values.some(Boolean)&&!image)throw Error();
      const title=values[0]||t("clip");
      const text=[title,...values.slice(1)].filter(Boolean).join("\n\n");
      const intent={source_type:share?shareType:"manual",title,url:values[1],selection_excerpt:values[2],has_image:!!image};
      const output=await clipFile(text,image,owner,intent);
      if(!active())return;
      if(exists(output.name)){status.textContent=t("duplicate");return;}
      const error=enqueue(output,title,{...intent,mime_type:output.type,size_bytes:output.size});
      if(error){status.textContent=error===true?t("limit"):error;return;}
      queued.set(output.name,{text,url:values[1],at:Date.now()});
      clear();if(!status.textContent)status.textContent=t("queued");
    }catch{status.textContent=t("fail");}
    finally{wrap.inert=false;}
  }).className="primary";
  const refresh=()=>{remote.translate();render();for(const [el,k] of labels)el.textContent=t(k);status.textContent="";};
  document.addEventListener("aeris-language-change",refresh);
  const shareType=window.opener?"bookmarklet":"share_target";
  const share=incoming();
  if(!share&&cache.draft){
    for(const [k,v] of fields)v.value=clean(cache.draft[k],v.maxLength);
    panel.open=true;
  }
  if(share){
    panel.open=true;wrap.inert=true;
    share.then(async data=>{
      if(!active())return;
      if(!data.url&&/^https?:\/\/\S+$/i.test(data.body?.trim())){data.url=data.body.trim();data.body="";}

      for(const key of ["title","selection","body"]){
        if(data[key]!=null&&typeof data[key]!=="string")throw Error();
        inputs[key].value=clean(data[key],inputs[key].maxLength);
      }
      inputs.url.value=safeSource(data.url);
      if(data.image)await setImage(data.image);
    }).catch(()=>{status.textContent=t("fail");}).finally(()=>{
      wrap.inert=false;
      if(active())panel.scrollIntoView({block:"start"});
    });
  }
  const dispose=()=>{
    navigator.serviceWorker?.removeEventListener("controllerchange",activate);
    if(manifest&&manifest.href!==original)manifest.href=original;
    document.removeEventListener("aeris-language-change",refresh);
    remote.dispose();dropImage();panel.remove();
    try{sessionStorage.removeItem(key);}catch{ /* Storage disabled. */ }
  };
  dispose.sync=(docs,protectedNow=readOnly)=>{
    readOnly=protectedNow;compose.disabled=readOnly;
    documents=docs;
    const live=new Map(docs.map(d=>[d.file_name,d.id]));
    for(const [name,entry] of queued){
      if(live.has(name)){
        cache[name]={...entry,id:live.get(name)};
        queued.delete(name);
      }else if(!exists(name))queued.delete(name);
    }
    for(const [name,entry] of Object.entries(cache)){
      if(name==="draft"||name==="_sync")continue;
      if(!live.has(name)||live.get(name)!==entry?.id)delete cache[name];
    }
    for(const doc of documents){
      if(doc.clip_note&&!cache[doc.file_name])cache[doc.file_name]={id:doc.id};
    }
    generation++;
    offline.hidden=!documents.some(d=>cache[d.file_name]?.text);
    try{
      const saved=readSnapshot();
      if(!saved?.manifest.every(id=>documents.some(d=>d.id===id)))localStorage.removeItem(snapshotKey);
      remove.hidden=!localStorage.getItem(snapshotKey);
      if(!remove.hidden)offline.hidden=false;
    }catch{offline.hidden=true;}
    persist();render();remote.refresh();
  };
  dispose.forget=name=>{generation++;if(name?.startsWith("aeris-clip-"))remove.hidden=true;queued.delete(name);delete cache[name];documents=documents.filter(d=>d.file_name!==name);persist();render();};
  dispose.sync(documents);
  return dispose;
}

export function forgetOfflineClips(){
  try{localStorage.removeItem(snapshotKey);return true;}
  catch{return false;}
}
const snapshotKey="kb.clip.offline.v1";
const schema="aeris.clip.local.v1";
const lifetime=24*60*60*1000;
async function hash(text){
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,"0")).join("");
}
function identity(expected){
  const session=localStorage.getItem("wyjAccountSession");
  const id=JSON.parse(localStorage.getItem("wyjAccountCache"))?.id;
  if(!session||!id||(expected&&String(id)!==expected)||localStorage.getItem("wyjCookieRestorePaused"))return "";
  return JSON.stringify([schema,id,session]);
}
function readSnapshot(){
  const saved=JSON.parse(localStorage.getItem(snapshotKey));
  const age=Date.now()-Date.parse(saved?.encrypted?.created_at);
  if(saved?.encrypted?.schema_version!==schema||!(age>=0&&age<lifetime)||!Array.isArray(saved.manifest))return null;
  return saved;
}
function phraseField(parent){
  const input=document.createElement("input");
  input.type="password";input.autocomplete="new-password";input.maxLength=256;
  input.placeholder=t("phrase");input.setAttribute("aria-label",t("phrase"));
  parent.append(input);return input;
}
export async function mountOfflineClips(recovery,loadClipEnvelope){
  const saved=readSnapshot();
  const session=identity();
  if(!saved||!session||await hash(session)!==saved.encrypted.account_binding.account_id_sha256)return;
  const available=()=>{
    try{return !navigator.onLine&&identity()===session&&!recovery.classList.contains("hidden")
      &&readSnapshot()?.encrypted.ciphertext_b64===saved.encrypted.ciphertext_b64;}
    catch{return false;}
  };
  if(!available()||document.getElementById("offlineClips"))return;
  const panel=document.createElement("section");
  panel.id="offlineClips";
  panel.style.cssText="width:100%;min-width:0;overflow-wrap:anywhere";
  const title=document.createElement("h2");
  title.textContent=t("local");panel.append(title);
  const field=phraseField(panel);
  const button=document.createElement("button");
  button.type="button";button.className="button-secondary";button.textContent=t("unlock");
  const output=document.createElement("div");
  output.style.cssText="white-space:pre-wrap;text-align:start;max-height:32vh;overflow:auto";
  output.setAttribute("role","status");
  const search=document.createElement("input");
  search.type="search";search.hidden=true;search.autocomplete="off";search.spellcheck=false;
  search.maxLength=160;search.placeholder=t("offlineSearch");
  search.setAttribute("aria-label",search.placeholder);
  panel.append(button,search,output);
  recovery.querySelector(".session-recovery-card").append(panel);
  let unlocked=false,attempt=0,texts=[];
  const fold=value=>value.normalize("NFKC").toLowerCase();
  search.oninput=()=>{
    if(!unlocked)return;
    if(!available()){close();return;}
    const query=fold(search.value.trim());
    const matches=query?texts.filter(text=>fold(text).includes(query)):texts;
    output.textContent=matches.length?matches.join("\n\n——\n\n"):t("noMatch");
    output.scrollTop=0;
  };
  const lock=()=>{
    texts=[];search.value="";search.hidden=true;
    attempt++;unlocked=false;field.hidden=false;field.value="";
    output.replaceChildren();button.textContent=t("unlock");
  };
  const controller=new AbortController();
  const close=()=>{lock();panel.remove();observer.disconnect();controller.abort();clearTimeout(expiry);};
  const observer=new MutationObserver(()=>{if(!panel.isConnected||!available())close();});
  observer.observe(recovery,{attributes:true,childList:true,subtree:true});
  const expiry=setTimeout(close,Date.parse(saved.encrypted.created_at)+lifetime-Date.now());
  for(const event of ["pagehide","online","aeris-room-switch","aeris-room-logout"])
    window.addEventListener(event,close,{signal:controller.signal});
  window.addEventListener("storage",e=>{
    if(!e.key||[snapshotKey,"wyjAccountSession","wyjAccountCache","wyjCookieRestorePaused"].includes(e.key))close();
  },{signal:controller.signal});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)lock();},{signal:controller.signal});
  button.onclick=async()=>{
    if(unlocked){lock();return;}
    const pass=field.value,token=++attempt;
    field.value="";button.disabled=true;output.replaceChildren();
    try{
      const {clientDecryptContainer}=await loadClipEnvelope();
      const data=await clientDecryptContainer(saved.encrypted,pass);
      if(!available()||token!==attempt||!panel.isConnected)return;
      if(data.schema_version!==schema||JSON.stringify(data.manifest)!==JSON.stringify(saved.manifest))throw Error();
      if(!Array.isArray(data.clips)||data.clips.length!==saved.manifest.length||
          data.clips.some((c,i)=>c.id!==saved.manifest[i]||typeof c.text!=="string"))throw Error();
      texts=data.clips.map(c=>c.text);
      unlocked=true;field.hidden=true;button.textContent=t("lock");
      search.hidden=false;search.oninput();
    }catch{if(token===attempt)output.textContent=t("denied");}
    finally{button.disabled=false;}
  };
}

// Only explicit saves enter the per-account, per-tab replay queue.
// The encrypted read-only cold-start copy never holds pending mutations.
function clipShelf({shelf,search,api,apiGet,active,readOnly,documents,cache,persist,reload,openDoc,forget}){
  const root="/api/knowledge/clips";
  const msg=(zh,en,ja)=>({en,ja})[document.documentElement.lang.split("-")[0]]||zh;
  const state=cache._sync??={cursor:0,queue:[]};
  const docFor=c=>documents().find(d=>d.id===c.doc_id);
  const path=id=>root+"/"+encodeURIComponent(id);
  const wait=()=>msg("正在同步…","Syncing…","同期中…");
  const pending=()=>msg("仅在当前标签页待同步，联网后重放。","Pending in this tab. Syncs when online.","このタブ内で保留中。オンライン時に同期します。");
  const locked=()=>msg("容量保护中，仍可阅读、导出和删除。","Storage protected. Read, export and delete remain available.","容量保護中。閲覧、書出、削除が可能です。");
  const back=()=>msg("返回列表","Back to list","一覧に戻る");
  const del=()=>msg("删除","Delete","削除");
  const save=()=>msg("保存","Save","保存");
  const annTitle=()=>msg("高亮与批注","Highlights and notes","ハイライトと注釈");
  let busy=false,currentId="",dialog,offset=0;
  shelf.className="clip-shelf";
  function add(parent,tag,text){
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    parent.append(node);return node;
  }
  function field(parent,name,title,value="",type="text"){
    const l=add(parent,"label",title),f=add(l,type==="textarea"?"textarea":"input");
    if(type!=="textarea")f.type=type;
    if(type==="checkbox")f.checked=!!value;else f.value=value;
    f.name=name;return f;
  }
  const tools=add(shelf,"div"),info=add(shelf,"div"),filters=add(shelf,"div"),area=add(shelf,"div");
  tools.className="clip-tools";filters.hidden=true;
  info.setAttribute("role","status");
  async function run(fn){
    if(busy||!active())return;
    busy=true;shelf.inert=true;info.textContent=wait();
    try{
      await fn();
      if(active()&&info.textContent===wait())info.textContent=state.queue.length?pending():t("synced");
    }catch(e){
      if(active())info.textContent=e.code==="storage_protected"?locked():e.status===409?t("conflict"):
        msg("同步未完成，请重试。","Sync incomplete. Try again.","同期できません。再試行してください。")+(e.code?" · "+e.code:"");
    }finally{busy=false;shelf.inert=false;}
  }
  function button(parent,key,text,fn){
    const b=add(parent,"button",text);b.type="button";b.dataset.shelf=key;b.className="button-secondary";
    b.onclick=()=>run(fn);return b;
  }
  function source(parent,c){
    if(!c.canonical_url)return;
    const a=add(parent,"a",t("source"));a.href=safeSource(c.canonical_url);a.target="_blank";a.rel="noopener noreferrer";
  }
  const tag=field(filters,"tag",""),category=field(filters,"category","");
  const favorite=field(filters,"favorite","",false,"checkbox"),archived=field(filters,"archived","",false,"checkbox");
  const find=button(filters,"search","",()=>list(0));
  const collection=button(tools,"browse","",()=>list(0));
  const sync=button(tools,"sync","",()=>synchronize(true));
  const summary=add(shelf,"small");
  function translate(){
    collection.textContent=msg("云端剪藏与版本","Cloud clips and versions","クラウドと履歴");
    sync.textContent=msg("同步变更","Sync changes","変更を同期");
    find.textContent=msg("搜索正文和笔记","Search text and notes","本文とメモを検索");
    for(const [f,name] of [[tag,msg("标签","Tag","タグ")],[category,msg("分类","Category","カテゴリ")],
      [favorite,msg("仅收藏","Favorites only","お気に入りのみ")],[archived,msg("仅归档","Archived only","アーカイブのみ")]]){
      const parent=f.parentNode;
      if(parent.firstChild===f)parent.prepend(document.createTextNode(name));else parent.firstChild.textContent=name;
    }
    summary.textContent=readOnly()?locked():state.queue.length?pending():msg("离线时无法实时获知撤权。","Offline copies learn of revocation on reconnect.","オフライン時は権限の変更が反映されません。");
  }
  async function list(start=0){
    const q=search.value.trim();
    const params=new URLSearchParams({q,tag:tag.value.trim(),category:category.value.trim(),limit:20,offset:start});
    if(favorite.checked)params.set("favorite","1");
    if(archived.checked)params.set("archived","1");
    const result=await apiGet(root+(q?"/search":"")+"?"+params);
    if(!active())return;
    offset=start;filters.hidden=false;area.replaceChildren();currentId="";
    const clips=result.clips||result.results.map(x=>x.clip);
    if(!clips.length)add(area,"p",t("noMatch"));
    for(const c of clips){
      const row=add(area,"article");
      button(row,"detail",c.title+" · v"+c.version_number,()=>detail(c.id));
      const meta=[c.category,...c.tags.map(x=>"#"+x),c.favorite?"★":"",c.archived?msg("归档","Archived","アーカイブ"):""];
      meta.push(c.status==="pending_upload"?msg("待绑定","Pending upload","連携待ち"):c.reading_progress+"%");
      add(row,"small",meta.filter(Boolean).join(" · "));
    }
    if(start)button(area,"prev",msg("上一页","Previous","前へ"),()=>list(start-20));
    if(start+clips.length<result.total)button(area,"next",msg("下一页","Next","次へ"),()=>list(start+20));
  }
  function applyDelta(delta){
    for(const change of delta.changes){
      if(change.operation!=="delete")continue;
      if(change.entity_type==="annotation"){
        state.queue=state.queue.filter(o=>o.entity_id!==change.entity_id);
        if(currentId)area.replaceChildren();
        continue;
      }
      if(change.entity_type!=="clip")continue;
      const doc=documents().find(d=>d.id===change.doc_id);
      if(doc){forgetOfflineClips();forget(doc.file_name);}
      state.queue=state.queue.filter(o=>o.entity_id!==change.entity_id&&o.entity_id!==change.doc_id&&o.payload.clip_id!==change.entity_id);
      if(currentId===change.entity_id){area.replaceChildren();currentId="";}
    }
    state.cursor=delta.next_since;persist();
  }
  async function pull(){
    let more;
    do{
      let delta;
      try{delta=await apiGet(root+"/sync?limit=100&since="+state.cursor);}
      catch(e){
        if(e.code!=="sync_cursor_ahead"||!state.cursor)throw e;
        state.cursor=0;forgetOfflineClips();more=true;continue;
      }
      if(!active())return;
      more=delta.has_more;
      if(more&&delta.next_since<=state.cursor)throw Error();
      applyDelta(delta);
    }while(more);
  }
  async function conflict(op){
    const c=op.type==="note.upsert"?null:await apiGet(path(op.payload.clip_id||op.entity_id)).catch(e=>{
      if(e.status===404)return {annotations:[]};
      throw e;
    });
    const remote=op.type==="note.upsert"?(await apiGet("/api/knowledge/overview")).documents.find(d=>d.id===op.entity_id)?.clip_note:
      op.type==="clip.meta"?c.clip:c.annotations.find(a=>a.id===op.entity_id);
    if(!active())return;
    dialog?.remove();dialog=add(document.body,"dialog");dialog.className="clip-conflict";
    add(dialog,"h3",t("conflict"));
    const name=op.type==="note.upsert"?"body":op.type==="clip.meta"?"title":"note_body";
    const fields=Object.keys(op.payload).filter(k=>!["clip_id","chunk_id","char_start","char_end"].includes(k));
    const edits=new Map();
    const titles={title:t("title"),body:t("syncedNote"),category:msg("分类","Category","カテゴリ"),
      tags:msg("标签","Tags","タグ"),favorite:msg("收藏","Favorite","お気に入り"),
      archived:msg("归档","Archived","アーカイブ"),reading_progress:msg("阅读进度 (%)","Progress (%)","進捗 (%)"),
      last_chunk_id:msg("阅读位置","Reading position","読書位置"),quote_text:t("selection"),note_body:annTitle(),color:msg("颜色","Color","色")};
    for(const k of fields){
      const value=op.payload[k];
      const server=remote?.[k];
      const display=typeof server==="boolean"?(server?msg("是","Yes","はい"):msg("否","No","いいえ")):String(server??"");
      add(dialog,"p",msg("云端","Cloud","クラウド")+" · "+titles[k]+" · "+(display||"—"));
      edits.set(k,field(dialog,k,msg("本机","Local","端末")+" · "+titles[k],value,
        typeof value==="boolean"?"checkbox":typeof value==="number"?"number":k===name?"textarea":"text"));
    }
    const finish=async useLocal=>{
      if(!active())return;
      if(useLocal){
        for(const [k,f] of edits)op.payload[k]=f.type==="checkbox"?f.checked:f.type==="number"?Number(f.value):k==="tags"?f.value.split(/[,，]/):f.value;
        op.base_revision=remote.revision;op.operation_id=crypto.randomUUID();
      }else{
        state.queue.shift();
        if(op.type==="note.upsert")for(const e of Object.values(cache))if(e.id===op.entity_id)e.dirty=false;
      }
      persist();dialog.close();await synchronize(true);
    };
    const bar=add(dialog,"footer");
    if(remote)button(bar,"merge",msg("保存合并版本","Save merged version","統合して保存"),()=>finish(true));
    button(bar,"accept",msg("放弃本次本地修改","Discard this local change","端末の変更を破棄"),()=>finish(false));
    button(bar,"later",msg("稍后处理","Later","後で"),()=>dialog.close());
    dialog.showModal();
  }
  async function synchronize(refresh){
    await pull();
    while(active()&&state.queue.length&&!readOnly()){
      const op=state.queue[0];
      const delta=await api(root+"/sync",{since_version:state.cursor,operations:[op]});
      if(!active())return;
      const res=delta.operation_results[0];
      if(res.status==="conflict"){info.textContent=t("conflict");await conflict(op);return;}
      if(res.status!=="applied"){
        if(res.code?.endsWith("not_found")){await conflict(op);return;}
        throw Object.assign(Error(),{code:res.code});
      }
      if(op.type==="note.upsert")for(const e of Object.values(cache))if(e.id===op.entity_id){
        e.revision=res.revision;e.dirty=false;e.note=op.payload.body;
      }
      state.queue.shift();applyDelta(delta);
    }
    translate();
    if(refresh&&active()){
      await reload();
      if(active())await (currentId?detail(currentId):list(offset));
    }
  }
  function enqueue(op,node=info){
    if(!active()||readOnly())return;
    state.queue.push({...op,operation_id:crypto.randomUUID()});persist();translate();
    node.textContent=pending();
  }
  async function edit(op){
    enqueue(op);
    if(!navigator.onLine)return;
    await synchronize(false);
    if(!state.queue.length&&active()){info.textContent=t("synced");await detail(currentId);}
  }
  async function detail(id){
    const data=await apiGet(path(id));
    if(!active())return;
    const c=data.clip;
    if(c.status==="deleted"){forgetOfflineClips();await list();return;}
    currentId=c.id;filters.hidden=true;area.replaceChildren();
    button(area,"back",back(),()=>list(offset));
    add(area,"h3",c.title+" · v"+c.version_number);source(area,c);
    if(c.selection_excerpt)add(area,"blockquote",c.selection_excerpt);
    if(c.status==="pending_upload"){
      const doc=documents().find(d=>d.file_name.replaceAll("-","").slice(9,41)===c.content_sha256.slice(0,32));
      if(doc&&!readOnly())button(area,"attach",msg("恢复文档绑定","Recover document link","文書を再連携"),async()=>{
        await api(path(id)+"/attach",{doc_id:doc.id});await reload();await detail(id);
      });
      else add(area,"p",msg("请核对上传队列。中断后可取消并重新上传。","Check uploads. Cancel an interrupted upload before starting again.","アップロードを確認し、中断時は取り消して再送してください。"));
      button(area,"abort",msg("取消待上传项","Cancel pending upload","アップロードを取り消す"),async()=>{
        if(confirm(c.title+" · "+del())){await api(path(id)+"/abort",{});await reload();await list();}
      });
      return;
    }
    const bar=add(area,"div");bar.className="clip-tools";
    button(bar,"read",msg("继续阅读","Continue reading","続きを読む"),()=>openDoc(c.doc_id,c.last_chunk_id));
    button(bar,"versions",msg("版本","Versions","履歴")+" · "+data.version_count,async()=>{
      const {versions}=await apiGet(path(id)+"/versions");
      if(!active())return;
      versionsBox.replaceChildren();
      for(const v of versions)button(versionsBox,"version","v"+v.version_number+" · "+v.title,()=>detail(v.id));
    });
    for(const fmt of ["md","json"])button(bar,fmt,fmt.toUpperCase(),async()=>{
      const out=await apiGet(path(id)+"/export?format="+fmt);
      if(!active())return;
      const link=document.createElement("a");link.download="clip-v"+c.version_number+"."+fmt;
      link.href=URL.createObjectURL(new Blob([fmt==="md"?out.content:JSON.stringify(out,null,2)],{type:fmt==="md"?"text/markdown":"application/json"}));
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    });
    const versionsBox=add(area,"div");
    if(!readOnly()){
      const title=field(area,"title",t("title"),c.title);
      const tags=field(area,"tags",msg("标签（逗号分隔）","Tags (comma separated)","タグ（カンマ区切り）"),c.tags.join(", "));
      const cat=field(area,"category",msg("分类","Category","カテゴリ"),c.category);
      const progress=field(area,"progress",msg("阅读进度 (%)","Progress (%)","進捗 (%)"),c.reading_progress,"number");progress.min=0;progress.max=100;
      const fav=field(area,"favorite",msg("收藏","Favorite","お気に入り"),c.favorite,"checkbox");
      const archive=field(area,"archived",msg("归档","Archive","アーカイブ"),c.archived,"checkbox");
      button(area,"saveMeta",save(),()=>{
        if(!progress.reportValidity())return;
        return edit({type:"clip.meta",entity_id:id,base_revision:c.revision,payload:{title:title.value,tags:tags.value.split(/[,，]/).map(s=>s.trim()).filter(Boolean),
          category:cat.value,favorite:fav.checked,archived:archive.checked,reading_progress:Number(progress.value)}});
      });
    }
    add(area,"h4",annTitle());
    const editor=add(area,"div");
    function annotation(a={}){
      editor.replaceChildren();
      const quote=field(editor,"quote",t("selection"),a.quote_text||"","textarea");quote.maxLength=2000;
      const note=field(editor,"annotation",annTitle(),a.note_body||"","textarea");note.maxLength=4000;
      const color=add(editor,"select");color.setAttribute("aria-label",msg("颜色","Color","色"));
      color.dataset.dsSelect="native";
      for(const [v,title] of [["yellow",msg("黄","Yellow","黄")],["green",msg("绿","Green","緑")],["pink",msg("粉","Pink","ピンク")],["blue",msg("蓝","Blue","青")],["purple",msg("紫","Purple","紫")]])color.add(new Option(title,v));
      color.value=a.color||"yellow";
      button(editor,"saveAnnotation",save(),()=>{
        if(!quote.value.trim()&&!note.value.trim()){info.textContent=t("fail");return;}
        return edit({type:"annotation.upsert",entity_id:a.id||"",base_revision:a.revision||0,
          payload:{clip_id:id,quote_text:quote.value,note_body:note.value,color:color.value,chunk_id:a.chunk_id||"",char_start:a.char_start||0,char_end:a.char_end||0}});
      });
      note.focus();
    }
    if(!readOnly()){
      button(area,"annotate",msg("新建标注","Add highlight","注釈を追加"),()=>annotation({quote_text:c.selection_excerpt.slice(0,2000)}));
      const reader=add(area,"div");
      async function readExcerpt(start){
        const data=await apiGet("/api/knowledge/documents/:id".replace(":id",encodeURIComponent(c.doc_id))+"?offset="+start+"&limit=10");
        if(!active())return;
        reader.replaceChildren();
        for(const [index,chunk] of (data.chunks||[]).entries()){
          const text=add(reader,"textarea");text.readOnly=true;text.value=chunk.content_text;
          text.setAttribute("aria-label",t("body"));
          button(reader,"quote",msg("标注选区","Highlight selection","選択範囲をマーク"),()=>{
            const i=text.selectionStart,j=text.selectionEnd;
            if(i===j||j-i>2000){info.textContent=msg("请选择 1–2000 个字符。","Select 1–2000 characters.","1～2000文字を選択してください。");return;}
            annotation({chunk_id:chunk.chunk_id,quote_text:text.value.slice(i,j),char_start:i,char_end:j});
          });
          button(reader,"bookmark",msg("记住阅读位置","Save reading position","読書位置を保存"),()=>edit({type:"clip.meta",entity_id:id,
            base_revision:c.revision,payload:{last_chunk_id:chunk.chunk_id,reading_progress:Math.round(100*(start+index+1)/Math.max(1,data.document.chunk_count))}}));
        }
        if(start>0)button(reader,"prev",msg("上一页","Previous","前へ"),()=>readExcerpt(start-10));
        if(start+10<data.document.chunk_count)button(reader,"next",msg("下一页","Next","次へ"),()=>readExcerpt(start+10));
      }
      button(area,"excerpt",msg("从正文选取","Select from document","本文から選択"),()=>readExcerpt(0));
    }
    for(const a of data.annotations){
      const card=add(area,"article");
      const mark=add(card,"mark",a.quote_text);mark.dataset.color=a.color;
      add(card,"p",a.note_body);
      if(!readOnly())button(card,"editAnnotation",msg("编辑","Edit","編集"),()=>annotation(a));
      button(card,"deleteAnnotation",del(),async()=>{
        if(!confirm(del()+" · "+annTitle()))return;
        await api(path(id)+"/annotations/"+a.id+"/delete",{});await detail(id);
      });
    }
    const removeDoc=field(area,"deleteDoc",msg("同时删除知识库原件","Also delete the original document","元文書も削除"),false,"checkbox");
    button(area,"delete",del()+" · "+t("clip"),async()=>{
      if(!confirm(del()+" · "+c.title+(removeDoc.checked?" · "+removeDoc.parentNode.textContent:"")))return;
      await api(path(id)+"/delete",{delete_document:removeDoc.checked});
      const doc=docFor(c);if(doc)forget(doc.file_name);
      forgetOfflineClips();await reload();await list();
    });
  }
  const reconnect=()=>run(()=>synchronize(!!state.queue.length||!!currentId));
  window.addEventListener("online",reconnect);
  translate();
  return {translate,enqueue,refresh(){
    translate();
    if(state.queue.length&&navigator.onLine&&!busy)void run(()=>synchronize(true));
  },dispose(){window.removeEventListener("online",reconnect);dialog?.remove();}};
}
