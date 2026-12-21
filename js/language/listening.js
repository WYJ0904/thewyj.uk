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
  const fileId='file-'+key.replaceAll('-','').slice(0,20);
  if (upload.state==='published' && upload.share_id) return {transfer_share_id:upload.share_id,transfer_file_id:fileId};
  let committing=false;
  try {
    const type=blob.type.split(';')[0];
    const name='shadow-'+key.slice(0,8)+'.'+(type==='audio/mp4'?'mp4':type==='audio/ogg'?'ogg':'webm');
    const {file}=await call('/files',{session_id:upload.id,file_id:fileId,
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
    return {transfer_share_id:share.id,transfer_file_id:file.file_id};
  } catch (err) {
    if (!committing && !signal.aborted) {
      try {await call(base+'/abort',{});}
      catch {throw err;}
      throw Object.assign(Error('aborted'),{aborted:true});
    }
    throw err;
  }
}

export function installListening(state, project, api, apiGet) {
  const trigger=document.getElementById('openListening');
  let close=null, current=null;
  function sync(){
    if (current && (current.id!==state.account?.id || current.session!==state.session || !state.account?.shadowing)) close();
    trigger.hidden=!state.account?.shadowing || !state.session || typeof HTMLDialogElement==='undefined' || !HTMLDialogElement.prototype.showModal;
    trigger.textContent=tr('open');
  }
  function open(lang,id){
    if (current || !state.account?.shadowing || !state.session) return;
    current={id:state.account.id,session:state.session};
    close=panel(state,current,lang,()=>{current=null;close=null;},api,apiGet,id);
  }
  trigger.addEventListener('click',()=>open(project()==='japanese'?'ja':'en'));
  document.addEventListener('aeris-listening-session',e=>{
    if(e.detail?.id)open(e.detail.language==='japanese'?'ja':'en',e.detail.id);
  });
  window.addEventListener('pagehide',()=>close?.());
  window.addEventListener('popstate',()=>close?.());
  document.addEventListener('aeris-language-change',sync);
  return { sync };
}

function panel(state, owner, language, done, api, apiGet, sessionId) {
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
  const lang=language==='ja'?'japanese':'english';
  const sessionsPath='/api/listening/sessions', attemptsPath='/api/listening/attempts';
  const say=(cn,en,ja)=>document.documentElement.lang.startsWith('ja')?ja:document.documentElement.lang.startsWith('en')?en:cn;
  const node=(tag,label,parent)=>{const n=document.createElement(tag);n.textContent=label;parent.append(n);return n;};
  const actions=parent=>{const n=node('div','',parent);n.className='l81-row';return n;};
  const more=node('details','',box);
  node('summary',say('同步进度、历史与授权','Sync, history and permissions','進捗同期・履歴・権限'),more);
  const controls=actions(more);
  const settings=node('div','',more),history=node('div','',more);
  const speechTools=actions(get('take')),speechResult=node('div','',get('take'));
  const capability=node('p','',box);
  capability.className='meta-line';box.querySelector('hr').before(capability);
  const cloudStatus=node('p','',box);
  cloudStatus.role='status';
  const buttonFor=(parent,text,action)=>{
    const b=node('button',text,parent);
    b.type='button';b.className='button-secondary';
    b.onclick=async()=>{
      if(!valid()||b.disabled)return;
      b.disabled=true;cloudStatus.textContent=tr('wait');
      try{await action();if(valid()&&cloudStatus.textContent===tr('wait'))cloudStatus.textContent='';}
      catch(e){if(valid())failure(e);}
      finally{if(valid())b.disabled=false;}
    };
    return b;
  };
  function failure(e){
    if (/^(gpt_|GPT_BUDGET_UNAVAILABLE$)/.test(e.code) && e.message) {
      cloudStatus.textContent=e.message;
      return;
    }
    cloudStatus.textContent=e.code==='revision_conflict'?say('其他设备已更新进度，请从历史重新打开。','Progress changed. Reopen from history.','他の端末の進捗を履歴から再読込してください。'):
      e.code==='source_deleted'?say('来源已删除','Source deleted','資料は削除済みです'):
      say('同步未完成','Sync incomplete','同期未完了')+(e.code?' · '+e.code:'');
  }
  let capabilities,remote,duration=0,recordedAt,recordedIndex,recordedSession,recordedSource;
  let played=0,position=0,lastTick=0,sync=Promise.resolve(),serial=0;
  const fingerprint=()=>({playback_rate:Number(speed.value),loop_mode:get('repeat').checked?'single':'none',blind_mode:blind.checked});
  const changed=()=>document.dispatchEvent(new Event('aeris-listening-progress'));
  function progressSave(complete=false){
    if(!remote||!valid())return;
    const cursor=remote,at=index;
    const delta=Math.round(played);played=0;
    const data={...fingerprint(),current_segment_index:at,position_ms:complete?0:Math.round(position*1000),duration_ms:delta,completed_segment:complete};
    const op=crypto.randomUUID();
    sync=sync.then(async()=>{
      if(cursor!==remote||owner.session!==state.session||owner.id!==state.account?.id)return;
      const result=await api(sessionsPath+'/'+cursor.id+'/progress',{...data,expected_revision:cursor.revision},{headers:{'X-Idempotency-Key':op}});
      if(cursor!==remote||!valid())return;
      Object.assign(cursor,result.session);
      if(delta||complete)changed();
    }).catch(err=>{if(cursor===remote&&valid()){remote=null;failure(err);}});
  }
  const stamp=x=>new Date(x).toLocaleString(document.documentElement.lang);
  function resumeSession(s){
    if(!valid()||s.language!==lang||recorder||requesting||saving)return;
    if(s.source_deleted){failure({code:'source_deleted'});return;}
    if((blob||script.dataset.dirty)&&!window.confirm(say('切换练习将丢弃本地修改和录音，继续？','Discard local edits and recording?','編集内容と録音を破棄しますか？')))return;
    stop();discard();remote=s;delete script.dataset.dirty;
    script.value=s.script_text;
    lines=s.segments.map(x=>x.text);index=s.current_segment_index;
    position=s.position_ms/1000;played=0;
    speed.value=String(s.playback_rate);
    if(!speed.value)speed.value='1';
    blind.checked=s.blind_mode;get('repeat').checked=s.loop_mode==='single';
    get('mode').value='one';more.open=false;paint();
    cloudStatus.textContent=say('已恢复','Resumed','再開')+' · '+stamp(s.updated_at);
  }
  async function openSession(id){
    const result=await apiGet(sessionsPath+'/'+encodeURIComponent(id));
    if(valid())resumeSession(result.session);
  }
  async function createRemote(){
    if(!script.value.trim()||!capabilities?.entitled||recorder||requesting)return message('empty');
    const text=script.value;
    const {session}=await api('/api/listening/sessions',{language:lang,mode:'listening',source_type:'free_text',script_text:text,
      title:text.trim().slice(0,44),audio_origin:flags.speech?'synthesized_tts':'none',...fingerprint()});
    if(!valid()||script.value!==text)return;
    stop();remote=session;lines=session.segments.map(x=>x.text);
    index=Math.min(index,lines.length-1);played=position=0;
    delete script.dataset.dirty;paint();progressSave();await sync;
    if(remote)cloudStatus.textContent=say('已同步，可从其他设备继续。','Synced. Resume on another device.','同期しました。別の端末で再開できます。');
  }
  const saveProgress=buttonFor(controls,say('同步原文与进度','Sync text and progress','原文と進捗を同期'),async()=>{
    if(remote){progressSave();await sync;}else await createRemote();
    if(valid())await list();
  });
  saveProgress.dataset.l='sync';
  function scores(a,target){
    node('p',stamp(a.created_at)+' · '+(a.duration_ms/1000).toFixed(1)+' s · '+a.state,target);
    if(a.stt?.transcript)node('p',a.stt.transcript,target);
    const scores=a.assessment?.scores;
    if(scores?.text_completeness?.status==='supported')node('p',say('文本对齐（不是发音分）','Text alignment only','文字照合のみ')+' · '+scores.text_completeness.value,target);
    const sound=scores?.pronunciation_accuracy;
    node('p',sound?.status==='supported'&&Number.isFinite(sound.value)?say('声学发音分','Acoustic score','音響スコア')+' · '+sound.value:
      say('没有声学评估，不显示发音分。','No acoustic score available.','音響評価なし。発音点は表示しません。'),target);
    if(a.billing?.operation_id)node('p',a.billing.operation_id+' · '+a.billing.mode,target);
    for(const hint of a.suggestions||[])if(hint.summary)node('p',hint.summary,target);
  }
  async function list(offset=0){
    const run=++serial;
    const q='?language='+lang+'&limit=10&offset='+offset;
    const [sessions,attempts,summary]=await Promise.all([apiGet('/api/listening/sessions'+q),apiGet('/api/listening/attempts'+q),apiGet('/api/listening/summary?language='+lang+'&days=30')]);
    if(!valid()||run!==serial)return;
    history.querySelectorAll('audio').forEach(a=>{a.pause();if(a.src)URL.revokeObjectURL(a.src);});
    history.replaceChildren();
    node('p',say('近 30 天听读次数','Listening events · 30 days','30 日間の聴解回数')+' · '+summary.listening.event_count,history);
    if(!sessions.sessions.length&&!attempts.attempts.length)node('p',say('没有更多记录','No further history','これ以上の履歴はありません'),history);
    const remove=say('删除','Delete','削除');
    for(const s of sessions.sessions){
      const line=actions(history);
      const name=s.source_deleted?say('来源已删除','Source deleted','削除済み'):(s.source_title||s.script_text.slice(0,30))+' · '+(s.current_segment_index+1)+'/'+s.segment_count;
      buttonFor(line,name,()=>openSession(s.id)).disabled=s.source_deleted;
      buttonFor(line,remove,async()=>{
        if(!window.confirm(remove+' · '+name+'?'))return;
        await api(sessionsPath+'/'+s.id,{},{method:'DELETE'});
        if(remote?.id===s.id)remote=null;
        if(valid()){changed();await list();}
      });
    }
    for(const [n,a] of attempts.attempts.entries()){
      const wrap=node('details','',history),path=attemptsPath+'/'+a.id;
      node('summary',stamp(a.created_at)+' · '+(a.audio_persisted?tr('saved'):tr('yours')),wrap);
      scores(a,wrap);
      const row=actions(wrap);
      const older=attempts.attempts[n+1];
      if(older)buttonFor(row,say('与上次比较','Compare with previous','前回と比較'),async()=>{
        const r=await apiGet('/api/listening/attempts/compare?base='+older.id+'&current='+a.id);
        if(valid())node('p',say('文本对齐变化','Text alignment change','文字照合の変化')+' · '+(r.deltas.text_completeness??'—')+' · '+say('发音变化','Pronunciation change','発音の変化')+' · '+(r.deltas.pronunciation_accuracy??'—'),wrap);
      });
      if(a.audio_persisted&&a.transfer_share_id&&a.transfer_file_id){
        const player=node('audio','',wrap);player.controls=true;player.hidden=true;
        let source;
        const clear=()=>{player.pause();player.removeAttribute('src');if(source)URL.revokeObjectURL(source);source=null;player.hidden=true;};
        upload.signal.addEventListener('abort',clear,{once:true});
        buttonFor(row,say('回放录音','Replay audio','録音を再生'),async()=>{
          if(!source){
            const route='/api/transfer/shares'+'/'+encodeURIComponent(a.transfer_share_id);
            const {download}=await api(route+'/authorize',{password:'',file_id:a.transfer_file_id});
            if(!valid()||!wrap.isConnected)return;
            const res=await fetch(route+'/download?'+new URLSearchParams({file:a.transfer_file_id,grant:download.token}),
              {headers:accountSessionHeaders(owner.session),cache:'no-store',redirect:'error',signal:upload.signal});
            if(!res.ok)throw Error('recording');
            const bytes=await res.blob();
            if(!valid()||!wrap.isConnected||!bytes.size||bytes.size>8388608)return;
            source=URL.createObjectURL(new Blob([bytes],{type:a.mime_type}));
            player.src=source;player.hidden=false;
          }
          await player.play();
        });
        wrap.ontoggle=()=>{if(!wrap.open)clear();};
      }
      if(a.state==='review_required')buttonFor(row,say('核对回执','Reconcile','照合'),async()=>{await api(path+'/reconcile',{});if(valid())await list();});
      if(['queued','validated','uploaded'].includes(a.state))buttonFor(row,say('取消处理','Cancel processing','処理取消'),async()=>{await api(path+'/cancel',{});if(valid())await list();});
      if(a.stt?.transcript||a.assessment?.status==='completed')buttonFor(row,say('AI 辅导报价','Coaching quote','AI 指導の見積り'),async()=>{
        const q=await api('/api/listening/quote',{language:lang,action:'ai_coaching',text:a.target_text});
        if(!valid())return;
        if(q.estimated_micros==null)return node('p',say('费用未核实，暂不派发。','Price unavailable. No request sent.','料金未確認のため実行しません。'),wrap);
        if(!window.confirm('AI · ¥'+(q.estimated_micros/1e6).toFixed(6)+'?'))return;
        const r=await api(path+'/coaching',{billing_confirmed:true,locale:document.documentElement.lang},{headers:{'X-Idempotency-Key':'coach:'+a.id}});
        if(valid())for(const c of r.coaching||[])node('p',c.summary,wrap);
      });
      for(const recording of a.audio_persisted?[true,false]:[false]){
        const name=recording?say('仅删除录音','Delete audio only','音声のみ削除'):say('删除练习记录','Delete attempt','練習記録を削除');
        buttonFor(row,name,async()=>{
          if(!window.confirm(name+'?'))return;
          await api(path+(recording?'/recording':''),{},{method:'DELETE'});
          if(valid()){changed();await list();}
        });
      }
    }
    const pager=actions(history);
    if(offset)buttonFor(pager,say('上一页','Previous','前へ'),()=>list(offset-10));
    if(Math.max(sessions.sessions.length,attempts.attempts.length)===10)buttonFor(pager,say('下一页','Next','次へ'),()=>list(offset+10));
  }
  buttonFor(controls,say('查看记录','View history','履歴を見る'),()=>list());
  more.ontoggle=()=>{if(more.open&&!history.childElementCount)list().catch(failure);};
  async function refreshCapabilities(){
    const data=await apiGet('/api/listening/capabilities?language='+lang);
    if(!valid())return;
    capabilities=data;
    const p=data.providers;
    if(p.tts.existing_f0_phase)box.querySelector('p.meta-line').hidden=true;
    capability.textContent=[p.tts.existing_f0_phase?say('现有免费朗读，受限流保护','Free rate-limited TTS','無料読み上げ・回数制限あり'):'',
      !p.stt.available?say('转写暂不可用','Transcription unavailable','文字起こし利用不可'):'',
      !p.pronunciation_assessment.available?say('暂不支持声学评分','Acoustic scoring unavailable','音響評価なし'):''].filter(Boolean).join(' · ');
    saveProgress.disabled=!data.entitled;
    settings.replaceChildren();speechTools.replaceChildren();
    for(const [action,label] of [['stt',say('语音转写','Transcribe','文字起こし')],['pronunciation_assessment',say('发音评估','Assess pronunciation','発音評価')]]){
      if(!p[action]?.available||!data.entitled)continue;
      buttonFor(speechTools,label,async()=>{
        const currentBlob=blob,ref=key;
        if(!currentBlob||saving||!ref)return;
        const quote=await api('/api/listening/quote',{language:lang,action,text:recordedLine});
        if(!valid()||ref!==key||blob!==currentBlob)return;
        if(quote.billing_mode!=='free'||quote.estimated_micros!==0){
          cloudStatus.textContent=say('尚未核价，不会上传录音。','Price unavailable. Audio stays here.','価格未確認のため送信しません。');return;
        }
        const scope=action==='stt'?'external_speech_stt':'pronunciation_assessment';
        if(!window.confirm(label+' · '+quote.provider+' · ¥0.00\n'+say('授权将本次录音和目标文本发送给该语音服务？不保存原始录音。','Send audio and reference text to this service without saving the original audio?','録音と原文をこのサービスに送信しますか？元音声は保存しません。')))return;
        saving=true;paint(false);
        try{
          if(!data.consents[scope]?.granted)await api('/api/listening/consents',{scope,granted:true});
          if(!valid()||ref!==key||blob!==currentBlob)return;
          const params=new URLSearchParams({language:lang,practice_mode:recordedLine?'sentence':'free_speaking',
            duration_ms:String(duration),storage_action:'ephemeral',request_stt:String(action==='stt'),request_assessment:String(action!=='stt')});
          const response=await fetch(attemptsPath+'?'+params,{method:'POST',credentials:'same-origin',redirect:'error',signal:upload.signal,
            headers:{...accountSessionHeaders(owner.session),'Content-Type':currentBlob.type.split(';')[0],
              'X-Task81-Target-Text':encodeURIComponent(recordedLine),'X-Idempotency-Key':ref+'-'+action},body:currentBlob});
          const result=await response.json();
          if(!response.ok)throw Object.assign(Error(),{code:result.code});
          if(valid()){speechResult.replaceChildren();scores(result.attempt,speechResult);changed();await refreshCapabilities();}
        }finally{saving=false;if(valid())paint(false);}
      });
    }
    for(const [scope,name] of [['cloud_recording_save',tr('save')],['external_speech_stt',say('语音转写','Transcription','文字起こし')],['pronunciation_assessment',say('发音评估','Assessment','発音評価')]]){
      if(!data.consents[scope]?.granted)continue;
      buttonFor(settings,say('撤回授权','Revoke','同意を撤回')+' · '+name,async()=>{
        if(!window.confirm(say('撤回授权并清理对应的云端录音或评估缓存？','Revoke consent and clear the related audio or cache?','同意を撤回し音声またはキャッシュを削除しますか？')))return;
        await api('/api/listening/consents',{scope,granted:false});
        if(valid()){await refreshCapabilities();await list();changed();}
      });
    }
    paint(false);
  }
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
    get('save').disabled=saving || saved || !capabilities?.entitled || !capabilities.cloud_save.available;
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
    if(playing){lastTick=0;progressSave();}
    epoch++;playing=false;
    get('repeat').disabled=false;reference.loop=false;reference.onpause=reference.onplaying=null;
    reference.onended=reference.onerror=reference.ontimeupdate=null;
    stopSpeech(engine);if(!keepTake)audio.pause();progress.value=0;paint();
  }
  function discard(){
    if(playing)stop();
    audio.pause();audio.removeAttribute('src');audio.load();
    if (url) URL.revokeObjectURL(url);
    url=null;blob=null;key=null;speechResult.replaceChildren();saved=false;get('clock').textContent='';message();paint();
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
    if(playing)stop();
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
    reference.onpause=()=>{if(live()){lastTick=0;progressSave();paint(false);}};
    reference.onplaying=()=>{if(live()){lastTick=performance.now();paint(false);}};
    reference.ontimeupdate=()=>{
      if(!live())return;
      if(reference.duration>0)progress.value=Math.min(1,reference.currentTime/reference.duration);
      const tick=performance.now();
      if(lastTick&&!reference.paused)played+=Math.min(tick-lastTick,1500);
      lastTick=reference.paused?0:tick;position=reference.currentTime;
      if(played>=15000)progressSave();
    };
    reference.onended=()=>{
      if(!live()) return;
      lastTick=0;position=0;playing=false;progressSave(true);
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
      if(position>0&&!compare&&Number.isFinite(reference.duration)&&position<reference.duration)reference.currentTime=position;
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
        duration=Math.min(60000,Math.max(1,Math.round(performance.now()-recordedAt)));
        blob=new Blob(chunks,{type:mic.mimeType || chunks[0].type});
        url=URL.createObjectURL(blob);audio.src=url;audio.playbackRate=Number(speed.value);key=window.crypto?.randomUUID?.();
        message('ready');paint();
      };
      recordedLine=lines[index]||'';recordedAt=performance.now();recordedSession=remote?.id;recordedIndex=index;recordedSource=remote?.source_type||'free_text';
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
    try {
      if(!capabilities?.cloud_save.available||!capabilities.entitled)throw Error('storage');
      if(!capabilities.cloud_save.consent_granted){
        await api('/api/listening/consents',{scope:'cloud_recording_save',granted:true});
        if(!valid())return;
        await refreshCapabilities();
      }
      if(!valid()||!capabilities.cloud_save.consent_granted)return;
      const linked=await saveTake(blob,owner.session,key,upload.signal);
      if(!valid())return;
      const result=await api('/api/listening/attempts',{...linked,language:lang,practice_mode:recordedLine?'sentence':'free_speaking',
        source_type:recordedSource,session_id:recordedSession,segment_index:recordedIndex,target_text:recordedLine,duration_ms:duration,
        cloud_save_consent:true,storage_action:'save',request_stt:false,request_assessment:false},{headers:{'X-Idempotency-Key':key}});
      if(!valid())return;
      if(!result.attempt.audio_persisted)throw Error('not saved');
      saved=true;message('saved');changed();if(more.open)await list();
    }
    catch (err) {if(err.aborted)key=crypto.randomUUID();message('error');}
    finally {saving=false;paint();}
  };
  get('previous').onclick=()=>{stop();index--;position=0;progressSave();paint();message();};
  get('next').onclick=()=>{stop();index++;position=0;progressSave();paint();message();};
  get('play').onclick=()=>{if(get('mode').value==='all'&&!remote)index=0;play();};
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
    remote=null;position=played=0;script.dataset.dirty='true';
    lines=listeningLines(script.value,language);index=0;paint(false);
    message(lines.length?'':'empty');
  };
  script.value=language==='ja'?'駅の前で会いましょう。青い傘を持っています。':'Meet me by the station. I’ll be carrying a blue umbrella.';
  lines=listeningLines(script.value,language);
  document.body.append(box);box.showModal();paint();stopSpeech(window);
  if(!canRecord)message('unsupported');
  saveProgress.disabled=true;
  refreshCapabilities().then(()=>{if(sessionId&&valid())return openSession(sessionId);}).catch(failure);
  document.addEventListener('visibilitychange',visibility);
  return close;
}
