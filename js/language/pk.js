import { motionDuration } from '../core/motion.js?release=20261213-aeris-admin-console-v2';

const label={english:'英语',japanese:'日语',meaning:'选释义',reading:'选读音',spelling:'选单词',
  live:'实时',async:'异步',win:'胜利',loss:'惜败',draw:'平局',cancelled:'已取消',expired:'已过期'};
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const button=(op,text,value='',cls='')=>`<button type="button" data-op="${op}" data-value="${value}" class="${cls}">${text}</button>`;
const date=ms=>new Date(ms).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
const percent=(n,total)=>Math.round(n*100/total)+'%';

export function openBattle(dialog,api,owns) {
  let invite=sessionStorage.getItem('pkInvite');
  sessionStorage.removeItem('pkInvite');
  const life=new AbortController();
  let room, timer, pending, delay=0, offset=0, generation=0;
  dialog.innerHTML=`<header><strong>单词PK</strong>${button('close','关闭')}</header>
    <p role="status"></p><section></section>`;
  const body=dialog.querySelector('section'),status=dialog.querySelector('p');
  const find=s=>body.querySelector(s);
  const listen=(node,event,fn)=>node.addEventListener(event,fn,{signal:life.signal});
  function paint(html) {
    const focused=document.activeElement;
    body.innerHTML=html;
    dialog.scrollTop=0;
    const duration=motionDuration('fast');
    if(duration) body.animate([{opacity:.65,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration});
    if(focused?.dataset.op) find('[data-op="'+focused.dataset.op+'"]')?.focus({preventScroll:true});
  }
  function home() {
    generation++;
    room=null;
    clearTimeout(timer);
    status.textContent='';
    paint(`<h2>私人对战</h2>
      <div class="pk-grid">
        <label>题库<select name="language"><option value="english">英语 P3</option><option value="japanese">日语 N5</option></select></label>
        <label>模式<select name="mode"><option value="live">实时</option><option value="async">异步</option></select></label>
      </div>
      <details><summary>题型、题数与时间</summary><div class="pk-grid">
        <label>题型<select name="kind"><option value="meaning">选释义</option><option value="reverse">选单词 / 读音</option></select></label>
        <label>题数<select name="count"><option>5</option><option>10</option><option>15</option></select></label>
        <label>每题秒数<select name="seconds"><option>20</option><option>10</option><option>30</option></select></label></div></details>
      ${button('create','创建对战','','primary')}
      <div class="pk-row"><input aria-label="邀请码" placeholder="输入 16 位邀请码" maxlength="16" autocomplete="off">${button('join','加入')}</div>
      <p>双方使用相同题目，每题 1 分，无速度加分。同分并列。仅双方可见，战绩独立于学习计划。</p>
      ${button('history','继续对战 · 我的战绩')}`);
    if(invite) {find('input').value=invite;find('[data-op="join"]').focus();invite=null;}
  }
  function history(data) {
    const stats=data.stats;
    const sum=k=>stats.reduce((n,x)=>n+x[k],0);
    const line=({total,wins,draws,language})=>`<p>${label[language]||'全部'} · ${total} 场　${wins} 胜 ${total-wins-draws} 负 ${draws} 平　胜率 ${percent(wins,total)}</p>`;
    paint(`<h2>我的战绩</h2>${stats.length?line({total:sum('total'),wins:sum('wins'),draws:sum('draws')})+stats.map(line).join(''):'暂无已结算对战'}
      <p>仅统计有效结算。打开对战可同步最新结果和本场排名。</p>
      ${data.rooms.map(r=>button('resume',date(r.created)+' · '+label[r.language]+' '+label[r.mode]+' · '+
        (label[r.outcome]||(r.outcome?((r.mine?'host':'guest')===r.outcome?'胜':'负'):'继续')),r.id)).join('')}
      ${data.before?button('history','更早的对战',data.before):''}${button('home','返回')}`);
  }
  function tick() {
    const el=find('time');
    if(el) el.textContent=Math.max(0,Math.ceil((room.deadline-Date.now()-offset)/1000))+' 秒';
  }
  function render() {
    const r=room,q=r.question,mine=Number(r.side==='guest'),me=r.players[mine];
    const link=location.origin+'/share/pk/invite#pk='+r.invite;
    const title=r.result?label[r.result]:q?'第 '+(r.index+1)+' / '+r.count+' 题':me.done?'等待对方完成':me.ready?'等待对方准备':'准备大厅';
    const players=r.players.map((p,i)=>{
      const rank=r.review?(p.score===r.players[1-i].score?'并列第 1':p.score>r.players[1-i].score?'第 1':'第 2'):'';
      return `<div><strong>${p.name}${i===mine?' · 我':''}</strong> ${r.forfeit?'':rank}<br>${!p.present?'待加入':p.done?'已完成':p.ready?(q && p.progress!=null?'进度 <span>'+p.progress+'</span>/'+r.count:'已准备'):'未准备'}
        ${p.score==null?'':` · ${p.score} 分`}${r.review?`<br>答 ${p.answered} 题 · ${percent(p.score,r.count)}`:''}</div>`;
    }).join('');
    paint(`<p>${label[r.mode]} · ${label[r.language]} · ${label[r.kind]} · ${r.count} 题 × ${r.seconds} 秒</p>
      <div class="pk-row"><h2>${title}</h2>${q?'<time></time>':''}</div>
      <div aria-live="polite" class="pk-grid pk-players">${players}</div>
      ${q?`<h2 lang="${r.language==='japanese'?'ja':'en'}">${esc(q.prompt)}</h2>
        ${q.locked?'<p>已锁定，等待对方或本题截止</p>':'<div class="pk-grid">'+q.options.map((x,i)=>button('answer',esc(x),i)).join('')+'</div>'}`:
        r.result?'':`<p>截至 ${date(r.expires)} · 开始后计时不停，超时计零分。到期未完成不计战绩。双方开始后退出对战判负。</p>
        ${!me.ready?button('ready',r.mode==='live'?'准备 · 双方就绪后开始':'开始答题','','primary'):''}`}
      ${r.invite?`<div class="pk-row"><code>${r.invite}</code>${button('copy','复制邀请')}</div><details><summary>邀请二维码</summary><canvas aria-label="邀请二维码"></canvas></details>`:''}
      ${r.review?`<p>${r.forfeit?'弃权结束，胜负按弃权判定。':''}正确率按全部题目计算</p>
        <details><summary>答题与错题回顾</summary>${r.review.map(x=>`<p>${esc(x.prompt)} · ${x.chosen===x.correct?'✓':'✗'} ${esc(x.chosen??'未答')} → ${esc(x.correct)} ${x.ms==null?'':(x.ms/1000).toFixed(1)+' 秒'}</p>`).join('')}</details>`:''}
      ${r.result?button('home','重新挑战','','primary'):button('home','暂离 · 计时继续')}
      ${r.result?'':`<details><summary>${r.invite?'撤销邀请':'结束对战'}</summary>${button('leave',r.players.every(p=>p.ready)?'确认弃权':'确认取消')}</details>`}
      ${r.players[1].present?`<details><summary>举报对方</summary><select aria-label="原因"><option>异常答题</option><option>邀请滥用</option><option>其他违规</option></select>${button('report','提交举报')}</details>`:''}`);
    tick();
    if(r.invite && window.qrcode) {
      const qr=window.qrcode(0,'M');
      qr.addData(link);qr.make();
      const canvas=find('canvas'),ctx=canvas.getContext('2d'),n=qr.getModuleCount();
      canvas.width=canvas.height=(n+8)*5;
      ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle='black';
      for(let y=0;y<n;y++) for(let x=0;x<n;x++) if(qr.isDark(y,x)) ctx.fillRect((x+4)*5,(y+4)*5,5,5);
    }
  }
  function schedule() {
    clearTimeout(timer);
    if(!room || room.result || document.hidden || !dialog.open) return;
    const interval=room.deadline?Math.min(1800,Math.max(350,room.deadline-Date.now()-offset+120)):room.mode==='async'?10000:2500;
    timer=setTimeout(()=>request('sync',{revision:room.revision}),delay||interval);
  }
  async function request(op,params={}) {
    if(!owns() || !dialog.open) return;
    if(pending && pending!=='sync') return;
    const seq=++generation;
    clearTimeout(timer);
    pending=op;
    if(op!=='sync' || !room) status.textContent=op==='answer'?'正在提交，等待确认…':'正在同步…';
    try {
      const started=performance.now();
      const data=await api('/api/learning/pk',{op,...(room?{id:room.id}:{}),...params},{timeoutMs:10000});
      if(!owns() || !dialog.open || generation!==seq) return;
      delay=0;
      status.textContent='已连接';
      if(data.reported) {status.textContent='已收到举报';return;}
      if(data.rooms) return history(data);
      offset=data.now-Date.now()+Math.min(500,(performance.now()-started)/2);
      if(!data.unchanged) {
        const old=room;
        room=data;
        if(old && data.mode==='live' && old.revision!==-1 && old.question && data.question && old.index===data.index &&
          old.question.locked===data.question.locked && old.players.every((p,i)=>p.present===data.players[i].present)) {
          data.players.forEach((p,i)=>{
            if(p.progress!==old.players[i].progress) {
              body.querySelectorAll('.pk-players span')[i].textContent=p.progress;
            }
          });
        } else render();
        if(data.last && old?.index!==data.index) status.textContent='已连接 · '+data.last;
      }
    } catch(error) {
      if(seq!==generation) return;
      status.textContent=error.status?error.message:(room?'连接中断，正在恢复…':'网络不可用，请重试');
      if(room) {
        delay=Math.min(15000,(delay||650)*2);
        room.revision=-1;
        if([401,403,404].includes(error.status)) {body.replaceChildren();room=null;}
      }
    } finally {
      if(seq===generation) {pending=null;schedule();}
    }
  }
  listen(dialog,'click',async e=>{
    const target=e.target.closest('button');
    if(!target) return;
    const {op,value}=target.dataset;
    if(op==='close') return dialog.close();
    if(pending && pending!=='sync') return;
    if(op==='home') {pending=null;return home();}
    if(op==='copy') {
      try {await navigator.clipboard.writeText(location.origin+'/share/pk/invite#pk='+room.invite);status.textContent='邀请已复制';}
      catch {status.textContent='复制失败，请手动复制邀请码';}
      return;
    }
    if(op==='create') {
      const [language,mode,kind,count,seconds]=[...body.querySelectorAll('select')].map(el=>el.value);
      return request(op,{language,mode,kind:kind==='meaning'?kind:language==='english'?'spelling':'reading',count:+count,seconds:+seconds});
    }
    if(op==='join') return request(op,{invite:find('input').value.trim().toUpperCase()});
    if(op==='resume') return request('sync',{id:value});
    if(op==='history') return request(op,value?{before:+value}:{});
    if(op==='answer') {
      target.setAttribute('aria-pressed','true');
      body.querySelectorAll('[data-op="answer"]').forEach(b=>b.disabled=true);
      return request(op,{choice:+value,ticket:room.question.ticket});
    }
    if(op==='report') return request(op,{reason:find('select').value});
    request(op);
  });
  listen(document,'visibilitychange',schedule);
  listen(window,'offline',()=>{status.textContent='连接中断，计时继续';});
  listen(window,'online',()=>{delay=0;if(room && !room.result) request('sync');});
  const clock=setInterval(tick,200);
  listen(dialog,'close',()=>{generation++;life.abort();clearTimeout(timer);clearInterval(clock);dialog.replaceChildren();});
  home();
  dialog.showModal();
}
