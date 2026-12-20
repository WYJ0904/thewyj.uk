import { speakText, stopSpeech } from "./speech.js?release=20261221-aeris-v70-accounts";
import { accountSessionHeaders } from "../core/session.js?release=20261221-aeris-v70-accounts";

const copy = {
  open:['听读与跟读','Listen & repeat','聴く・まねる'],
  close:['关闭','Close','閉じる'],
  script:['练习原文','Practice text','練習文'],
  speed:['语速','Speed','速度'],
  single:['单句','Sentence','一文'],
  all:['整段','Passage','全文'],
  blind:['盲听','Hide text','原文を隠す'],
  previous:['上一句','Previous','前の文'],
  next:['下一句','Next','次の文'],
  play:['播放原声','Play model','お手本を再生'],
  pause:['暂停原声','Pause model','お手本を一時停止'],
  resume:['继续播放','Resume playback','再生を再開'],
  repeat:['循环本句','Loop sentence','この文を繰り返す'],
  stop:['停止','Stop','停止'],
  compare:['先听示范，再听录音','Play model, then my recording','お手本と録音を続けて聞く'],
  pauseMic:['暂停录音','Pause recording','録音を一時停止'],
  resumeMic:['继续录音','Resume recording','録音を再開'],
  recording:['停止录音','Stop recording','録音を停止'],
  record:['开始跟读','Record myself','録音を開始'],
  yours:['我的录音','My take','自分の録音'],
  remove:['丢弃录音','Discard','録音を破棄'],
  save:['私密云保存 · 7 天','Save privately · 7 days','非公開で保存 · 7日間'],
  confirm:['占用共享空间，可能产生扩容费用。将录音保存至私有快传 7 天？','Use shared storage and save to private Transfer for 7 days? Extra storage may cost money.','共有容量を使用し、非公開転送に7日間保存しますか？追加料金が発生する場合があります。'],
  privacy:['仅在本页录音，最长 60 秒。关闭即清除本地录音。','Record here for up to 60 seconds. Closing discards the local recording.','録音は最大60秒です。閉じると端末内の録音を破棄します。'],
  cost:['播放会发送原文到云端，每句按语音用量计费。','Playback sends text to cloud speech. Usage is metered per sentence.','再生時は原文をクラウド音声に送信し、文ごとに使用量を計上します。'],
  off:['云语音暂不可用','Cloud speech is unavailable','クラウド音声は利用できません'],
  failure:['原声未能播放，请重试。','Playback failed. Try again.','再生できません。再試行してください。'],
  unsupported:['此浏览器无法录音，仍可听读。','Recording is unavailable. You can still listen.','このブラウザーでは録音できません。聴き取りは可能です。'],
  denied:['无法访问麦克风。请检查浏览器权限。','Microphone unavailable. Check browser permissions.','マイクが使えません。権限を確認してください。'],
  ready:['录音已就绪，可与原声对比。','Play your recording and compare it to the model.','録音をお手本と聴き比べましょう。'],
  wait:['准备中…','Preparing…','準備中…'],
  saved:['已保存至私有快传。','Saved in private Transfer.','非公開転送に保存しました。'],
  error:['未确认保存，请先检查私有快传。','Save unconfirmed. Check private Transfer first.','保存未確認です。非公開転送をご確認ください。'],
  empty:['请先输入原文。','Enter practice text first.','原文を入力してください。'],
};
const tr = id => copy[id][({'en':1,'ja':2})[document.documentElement.lang.split('-')[0]] || 0];

// Each source request fits the existing cloud speech limit, including astral characters.
export function listeningLines(value, lang) {
  const parts = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter(lang,{granularity:'sentence'}).segment(value), item=>item.segment)
    : value.split(/(?<=[。！？!?])|(?<=\.)\s+|\r?\n/u);
  const result=[];
  for (const part of parts) {
    const chars=Array.from(part.trim());
    for (let start=0;start<chars.length;start+=240) {
      const line=chars.slice(start,start+240).join('').trim();
      if (line) result.push(line);
    }
  }
  return result;
}

export async function saveTake(blob, session, key, signal) {
  const call = async (route, payload, hash) => {
    const response = await fetch('/api/transfer/uploads'+route, {
      method:hash?'PUT':'POST', body:hash?payload:JSON.stringify(payload),
      headers:{ ...accountSessionHeaders(session), ...(hash
        ? {'Content-Type':'application/octet-stream','X-Part-Sha256':hash}
        : {'Content-Type':'application/json'}) },
      credentials:'same-origin', signal, cache:'no-store', redirect:'error',
    });
    if (!response.ok) throw Error('transfer');
    return response.json();
  };
  const {upload}=await call('',{minutes:10080,file_count:1,total_bytes:blob.size,access_scope:'private',idempotency_key:key});
  if (upload?.access_scope !== 'private' || !upload.id) throw Error('scope');
  const base='/'+encodeURIComponent(upload.id);
  if (upload.state==='published' && upload.share_id) return;
  let committing=false;
  try {
    const type=blob.type.split(';')[0];
    const name='shadow-'+key.slice(0,8)+'.'+(type==='audio/mp4'?'mp4':type==='audio/ogg'?'ogg':'webm');
    const {file}=await call('/files',{session_id:upload.id,file_id:'file-'+key.replaceAll('-','').slice(0,20),
      // Transfer verifies container signatures itself (including audio-only WebM and MP4).
      relative_path:name,file_name:name,mime_type:'application/octet-stream',size_bytes:blob.size});
    if (!file.file_id || !(file.part_size>0) || file.part_count!==Math.ceil(blob.size/file.part_size)) throw Error('parts');
    for (let n=0;n<file.part_count;n++) {
      const bytes=blob.slice(n*file.part_size,(n+1)*file.part_size);
      const digest=await crypto.subtle.digest('SHA-256',await bytes.arrayBuffer());
      const hash=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
      await call(base+'/files/'+encodeURIComponent(file.file_id)+'/parts/'+(n+1),bytes,hash);
    }
    committing=true;
    const {share}=await call(base+'/complete',{});
    if (share?.access_scope!=='private' || !share.id) throw Error('private');
  } catch (err) {
    if (!committing && !signal.aborted) {
      try {await call(base+'/abort',{});}
      catch {throw err;}
      throw Object.assign(Error('aborted'),{aborted:true});
    }
    throw err;
  }
}

export function installListening(state, project) {
  const trigger=document.getElementById('openListening');
  let close=null, current=null;
  function sync(){
    if (current && (current.id!==state.account?.id || current.session!==state.session || !state.account?.shadowing)) close();
    trigger.hidden=!state.account?.shadowing || !state.session || typeof HTMLDialogElement==='undefined' || !HTMLDialogElement.prototype.showModal;
    trigger.textContent=tr('open');
  }
  trigger.addEventListener('click',()=>{
    if (current || !state.account?.shadowing || !state.session) return;
    current={id:state.account.id,session:state.session};
    close=panel(state,current,project()==='japanese'?'ja':'en',()=>{current=null;close=null;});
  });
  window.addEventListener('pagehide',()=>close?.());
  window.addEventListener('popstate',()=>close?.());
  document.addEventListener('aeris-language-change',()=>{close?.();sync();});
  return { sync };
}

function panel(state, owner, language, done) {
  const box=document.createElement('dialog');
  box.className='listen81';
  box.id='listeningDialog';
  box.setAttribute('aria-labelledby','listenTitle');
  const button=(id,style='button-secondary')=>'<button type="button" data-l="'+id+'" class="'+style+'">'+tr(id)+'</button>';
  box.innerHTML=`
    <header><h2 id="listenTitle">${tr('open')}</h2>${button('close','button-ghost')}</header>
    <div class="l81-row">
      <select data-l="mode" aria-label="${tr('open')}"><option value="one">${tr('single')}</option><option value="all">${tr('all')}</option></select>
      <select data-l="speed" aria-label="${tr('speed')}">${[.6,.8,1,1.2,1.5].map(r=>'<option '+(r===1?'selected':'')+' value="'+r+'">'+r+'×</option>').join('')}</select>
      <label><input type="checkbox" data-l="blind"> ${tr('blind')}</label>
    </div>
    <textarea data-l="script" maxlength="1200" rows="4" aria-label="${tr('script')}"></textarea>
    <div class="l81-row">${button('previous')}<output data-l="position"></output>${button('next')}</div>
    <progress data-l="progress" aria-label="${tr('play')}" value="0" max="1"></progress>
    <div class="l81-row">${button('play','primary')}${button('pause')}${button('stop')}
      <label><input type="checkbox" data-l="repeat"> ${tr('repeat')}</label></div>
    <p class="meta-line">${tr(state.account.shadowing.speech?'cost':'off')}</p>
    <hr>
    <div class="l81-row">${button('record')}${button('pauseMic')}<time data-l="clock"></time></div>
    <p class="meta-line">${tr('privacy')}</p>
    <section data-l="take" hidden>
      <audio controls data-l="audio" aria-label="${tr('yours')}"></audio>
      <div class="l81-row">${button('compare')}${button('remove')}${button('save')}</div>
    </section>
    <p data-l="status" role="status"></p>`;
  const get=id=>box.querySelector('[data-l="'+id+'"]');
  const script=get('script'), audio=get('audio'), blind=get('blind'), speed=get('speed'), progress=get('progress');
  const flags=state.account.shadowing;
  const canRecord=typeof MediaRecorder==='function' && !!navigator.mediaDevices?.getUserMedia;
  const reference=document.createElement("audio");
  const engine={Audio:window.Audio,fetch:window.fetch.bind(window),URL,__wyjCloudAudio:reference};
  const upload=new AbortController();
  let lines=[], index=0, epoch=0, active=true, playing=false, timer, recorder, stream, requesting=false;
  let blob, url, key, saving=false, saved=false, recordedLine='';
  const valid=()=>active && owner.id===state.account?.id && owner.session===state.session;
  const message=id=>{get('status').textContent=id?tr(id):'';};
  function paint(mark=true){
    const mic=!!recorder || requesting;
    get('position').textContent=(lines.length?index+1:0)+' / '+lines.length;
    get('previous').disabled=mic || index===0;
    get('next').disabled=mic || index+1>=lines.length;
    get('play').disabled=mic || !lines.length || !flags.speech || playing;
    get('stop').disabled=!playing;
    get('pause').hidden=!playing || !reference.onerror;
    get('pause').textContent=tr(reference.paused?'resume':'pause');
    get('record').disabled=!canRecord || requesting || !!blob;
    get('record').textContent=tr(recorder?'recording':'record');
    get('record').classList.toggle('l81-active',!!recorder);
    get('pauseMic').hidden=!recorder || !recorder.pause || !recorder.resume;
    get('pauseMic').textContent=tr(recorder?.state==='paused'?'resumeMic':'pauseMic');
    get('compare').hidden=!flags.speech || !recordedLine;
    get('compare').disabled=playing || lines[index]!==recordedLine;
    get('take').hidden=!blob;
    get('save').hidden=!flags.cloud || !window.crypto?.randomUUID || !window.crypto?.subtle;
    get('save').disabled=saving || saved;
    get('remove').disabled=saving;
    script.hidden=blind.checked;
    script.readOnly=playing || mic;
    if (mark && !blind.checked && lines.length) {
      let from=0;
      for (let n=0;n<=index;n++) from=script.value.indexOf(lines[n],n===0?0:from+lines[n-1].length);
      script.setSelectionRange(from,from+lines[index].length);
      if (playing && document.activeElement!==script) script.focus({preventScroll:true});
    }
  }
  function stop(keepTake=false){
    epoch++;playing=false;
    get('repeat').disabled=false;reference.loop=false;reference.onpause=reference.onplaying=null;
    reference.onended=reference.onerror=reference.ontimeupdate=null;
    stopSpeech(engine);if(!keepTake)audio.pause();progress.value=0;paint();
  }
  function discard(){
    if(playing)stop();
    audio.pause();audio.removeAttribute('src');audio.load();
    if (url) URL.revokeObjectURL(url);
    url=null;blob=null;saved=false;get('clock').textContent='';message();paint();
  }
  function releaseMic(){
    clearInterval(timer);
    for(const track of stream?.getTracks()||[]) track.stop();
    stream=null;
  }
  function halt(){
    if(recorder && recorder.state!=='inactive') recorder.stop();
    releaseMic();
  }
  function visibility(){
    if (document.hidden) {stop();halt();}
  }
  function close(){
    if(!active)return;
    active=false;
    document.removeEventListener('visibilitychange',visibility);
    upload.abort();stop();halt();discard();
    script.value='';lines=[];box.close();box.remove();done();
  }

  function play(compare=false){
    if (!valid() || !flags.speech || !lines[index] || recorder || requesting) return;
    stop();stopSpeech(window);
    const token=epoch;
    playing=true;paint();message('wait');
    const live=()=>valid() && epoch===token;
    const fail=()=>{if(live()){stop();message('failure');}};
    const result=speakText(engine,{text:lines[index],lang:language,rate:Number(speed.value),session:owner.session});
    if (!result.ok) return fail();
    get('repeat').disabled=compare;
    reference.loop=!compare && get('repeat').checked;
    reference.onpause=reference.onplaying=()=>{if(live())paint(false);};
    reference.ontimeupdate=()=>{
      if(live() && reference.duration>0)progress.value=Math.min(1,reference.currentTime/reference.duration);
    };
    reference.onended=()=>{
      if(!live()) return;
      if(compare){
        stop();message();
        if(!blob || !valid() || document.hidden)return;
        audio.currentTime=0;
        audio.play().catch(()=>{if(valid()&&blob)message('failure');});
      }else if(get('mode').value==='all' && index+1<lines.length){index++;play();}
      else {stop();message();}
    };
    result.pending.then(r=>{
      if(!live())return;
      if(!r.ok){stop();get('status').textContent=r.message || tr('failure');return;}
      reference.onerror=fail;reference.playbackRate=Number(speed.value);message();paint(false);
    });
  }

  async function record(){
    if (recorder) return halt();
    if (!canRecord || !valid() || blob || requesting) return;
    stop();stopSpeech(window);requesting=true;paint();message('wait');
    try {
      const source=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
      if(!valid() || document.hidden) {source.getTracks().forEach(t=>t.stop());message();return;}
      stream=source;
      const mic=new MediaRecorder(source);
      const chunks=[];
      recorder=mic;
      mic.ondataavailable=e=>{if(valid() && e.data.size)chunks.push(e.data);};
      let broken=false;
      mic.onerror=()=>{broken=true;halt();};
      mic.onstop=()=>{
        releaseMic();recorder=null;get('clock').textContent='';
        if(!valid())return;
        if(broken || !chunks.length){message('denied');paint();return;}
        blob=new Blob(chunks,{type:mic.mimeType || chunks[0].type});
        url=URL.createObjectURL(blob);audio.src=url;audio.playbackRate=Number(speed.value);key=window.crypto?.randomUUID?.();
        message('ready');paint();
      };
      recordedLine=lines[index]||'';
      mic.start();message();
      const start=performance.now();
      timer=setInterval(()=>{
        const sec=Math.floor((performance.now()-start)/1000);
        get('clock').textContent=sec+' / 60 s';
        if(sec>=60 || !valid())halt();
      },200);
    } catch {releaseMic();recorder=null;message('denied');}
    finally {requesting=false;paint();}
  }

  get('save').onclick=async()=>{
    if(!valid() || !blob || !key || saved || saving || !flags.cloud || !window.confirm(tr('confirm')))return;
    saving=true;paint();message('wait');
    try {await saveTake(blob,owner.session,key,upload.signal);saved=true;message('saved');}
    catch (err) {if(err.aborted)key=crypto.randomUUID();message('error');}
    finally {saving=false;paint();}
  };
  get('previous').onclick=()=>{index--;stop();message();};
  get('next').onclick=()=>{index++;stop();message();};
  get('play').onclick=()=>{if(get('mode').value==='all') index=0;play();};
  get('pause').onclick=()=>{
    if(!playing || !valid() || !reference.onerror)return;
    if(!reference.paused)return reference.pause();
    const token=epoch;
    reference.play().catch(()=>{if(valid() && token===epoch){stop();message('failure');}});
  };
  get('repeat').onchange=()=>{if(playing)reference.loop=get('repeat').checked;};
  get('stop').onclick=()=>{stop();message();};
  get('mode').onchange=()=>{stop();message();};
  get('record').onclick=record;
  get('pauseMic').onclick=()=>{
    if(!valid()||!recorder)return;
    if(recorder.state==='recording')recorder.pause();
    else if(recorder.state==='paused')recorder.resume();
    paint(false);
  };
  get('compare').onclick=()=>{
    if(blob&&recordedLine===lines[index])play(true);
  };
  get('remove').onclick=discard;
  get('close').onclick=close;
  box.oncancel=e=>{e.preventDefault();close();};
  audio.onplay=()=>{if(playing){stop(true);message();}};
  speed.onchange=()=>{reference.playbackRate=Number(speed.value);audio.playbackRate=Number(speed.value);};
  blind.onchange=paint;
  script.oninput=()=>{
    lines=listeningLines(script.value,language);index=0;paint(false);
    message(lines.length?'':'empty');
  };
  script.value=language==='ja'?'駅の前で会いましょう。青い傘を持っています。':'Meet me by the station. I’ll be carrying a blue umbrella.';
  lines=listeningLines(script.value,language);
  document.body.append(box);box.showModal();paint();stopSpeech(window);
  if(!canRecord)message('unsupported');
  document.addEventListener('visibilitychange',visibility);
  return close;
}
