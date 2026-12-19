import { translate } from "../core/locale.js?release=20261220-aeris-joint-83-84";
import { cleanImage,clipFile } from "./clip-doc.js?release=20261220-aeris-joint-83-84";

const messages={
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
  const walker=document.createTreeWalker(area,NodeFilter.SHOW_TEXT);
  for(let i=0;i<8000&&data.body.length<60000&&walker.nextNode();i++){
    const p=walker.currentNode.parentElement;
    if(!p||p.closest("form,input,select,textarea,script,style,noscript,template,[contenteditable],[hidden],[aria-hidden=true]")||
       !p.getClientRects().length||getComputedStyle(p).visibility!=="visible")continue;
    const s=walker.currentNode.data.trim();
    if(s)data.body+=(s+"\n").slice(0,60000-data.body.length);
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

export function mountClip({current,enqueue}){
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
    const b=add(wrap,"button",key);
    b.type="button";b.className="button-secondary";b.onclick=fn;
    return b;
  }
  add(panel,"summary","clip");
  const wrap=add(panel,"div");
  add(wrap,"p","help");
  const active=()=>panel.isConnected&&current();
  const code=add(wrap,"textarea");
  code.readOnly=true;code.hidden=true;
  code.value=bookmark(location.origin);
  button("copy",async()=>{
    try{await navigator.clipboard.writeText(code.value);status.textContent=t("copied");}
    catch{code.hidden=false;code.select();}
  });
  const inputs={};
  for(const [key,n] of [["title",140],["url",4096],["selection",10000],["body",60000]]){
    const label=add(wrap,"label");
    add(label,"span",key);
    const el=add(label,n>4096?"textarea":"input");
    el.maxLength=n;el.dataset.clip=key;el.autocomplete="off";el.spellcheck=false;
    inputs[key]=el;
  }
  const label=add(wrap,"label");
  add(label,"span","image");
  const file=add(label,"input");
  file.type="file";file.accept="image/jpeg,image/png";
  const preview=add(wrap,"img");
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
  function clear(){
    dropImage();
    for(const field of Object.values(inputs))field.value="";
    status.textContent="";code.hidden=true;
  }
  button("reset",clear);
  button("queue",async()=>{
    if(!active()||wrap.inert)return;
    wrap.inert=true;
    try{
      inputs.url.value=safeSource(inputs.url.value.trim());
      const values=Object.values(inputs).map(el=>clean(el.value,el.maxLength));
      if(!values.some(Boolean)&&!image)throw Error();
      const title=values[0]||t("clip");
      const text=[title,...values.slice(1)].filter(Boolean).join("\n\n");
      const output=await clipFile(text,image);
      if(!active())return;
      const error=enqueue(output,title);
      if(error){status.textContent=error===true?t("limit"):error;return;}
      clear();status.textContent=t("queued");
    }catch{status.textContent=t("fail");}
    finally{wrap.inert=false;}
  }).className="primary";
  const refresh=()=>{for(const [el,k] of labels)el.textContent=t(k);status.textContent="";};
  document.addEventListener("aeris-language-change",refresh);
  const share=incoming();
  if(share){
    panel.open=true;wrap.inert=true;
    share.then(async data=>{
      if(!active())return;
      if(!data.url&&/^https?:\/\/\S+$/i.test(data.body?.trim())){data.url=data.body.trim();data.body="";}
      inputs.url.value=safeSource(data.url);
      for(const key of ["title","selection","body"]){
        if(data[key]!=null&&typeof data[key]!=="string")throw Error();
        inputs[key].value=clean(data[key],inputs[key].maxLength);
      }
      if(data.image)await setImage(data.image);
    }).catch(()=>{status.textContent=t("fail");}).finally(()=>{
      wrap.inert=false;
      if(active())panel.scrollIntoView({block:"start"});
    });
  }
  return ()=>{
    navigator.serviceWorker?.removeEventListener("controllerchange",activate);
    if(manifest&&manifest.href!==original)manifest.href=original;
    document.removeEventListener("aeris-language-change",refresh);
    clear();panel.remove();
  };
}
