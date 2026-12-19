import { posterButton } from "../core/progress-poster.js?release=20261220-aeris-acceptance-84";
import { translate, formatDateTime, formatNumber } from '../core/locale.js?release=20261220-aeris-acceptance-84';
import { t as commonText } from '../core/i18n.js?release=20261220-aeris-acceptance-84';
export const battleCopy = {
  'meaning': ["选释义","Choose the meaning","意味を選ぶ"],
  'reading': ["选读音","Choose the reading","読み方を選ぶ"],
  'spelling': ["选单词","Choose the word","単語を選ぶ"],
  'live': ["实时","Live","リアルタイム"],
  'async': ["异步","Asynchronous","非同期"],
  'win': ["胜利","Victory","勝ち"],
  'loss': ["惜败","Defeat","負け"],
  'draw': ["平局","Draw","引き分け"],
  'cancelled': ["已取消","Cancelled","キャンセル済み"],
  'expired': ["已过期","Expired","期限切れ"],
  'private': ["私人对战","Private battle","プライベート対戦"],
  'bank': ["题库","Question bank","問題集"],
  'p3': ["英语 P3","English P3","英語 P3"],
  'n5': ["日语 N5","Japanese N5","日本語 N5"],
  'options': ["题型、题数与时间","Questions and timing","出題形式・問題数・時間"],
  'type': ["题型","Question type","出題形式"],
  'reverse': ["选单词 / 读音","Word or reading","単語・読み方を選ぶ"],
  'count': ["题数","Questions","問題数"],
  'seconds': ["每题秒数","Seconds per question","1問の制限時間（秒）"],
  'code': ["邀请码","Invite code","招待コード"],
  'hint': ["输入 16 位邀请码","Enter the 16-character code","16文字の招待コードを入力"],
  'rules': ["双方使用相同题目，每题 1 分，无速度加分。同分并列。仅双方可见，战绩独立于学习计划。","Both players get the same questions. Each is worth one point, with no speed bonus. Equal scores tie. Only the two players can see results, which are separate from study plans.","両者に同じ問題が出ます。1問1点で早さによる加点はなく、同点は引き分けです。結果は対戦した2人だけに表示され、学習プランには反映されません。"],
  'create': ["创建对战","Create battle","対戦を作成"],
  'join': ["加入","Join","参加"],
  'resume': ["继续对战 · 我的战绩","Resume or view results","対戦の再開・戦績"],
  'record': ["我的战绩","My results","自分の戦績"],
  'historyHint': ["仅统计有效结算。打开对战可同步最新结果和本场排名。","Only valid results count. Open a battle to sync the latest outcome and rankings.","有効な結果だけを集計します。対戦を開くと最新の結果と順位を同期できます。"],
  'empty': ["暂无已结算对战","No completed battles yet","対戦結果はまだありません"],
  'won': ["胜","Win","勝ち"],
  'lost': ["负","Loss","負け"],
  'continue': ["继续","Resume","再開"],
  'older': ["更早的对战","Earlier battles","以前の対戦"],
  'stats': ["{language} · {total} 场　{wins} 胜 {losses} 负 {draws} 平　胜率 {rate}","{language} · Played: {total} · Wins: {wins} · Losses: {losses} · Draws: {draws} · Win rate: {rate}","{language}・{total}戦 {wins}勝 {losses}敗 {draws}分・勝率 {rate}"],
  'position': ["第 {index} / {count} 题","Question {index} of {count}","第{index}問／全{count}問"],
  'waitFinish': ["等待对方完成","Waiting for your opponent to finish","対戦相手の終了待ち"],
  'waitReady': ["等待对方准备","Waiting for your opponent to get ready","対戦相手の準備待ち"],
  'lobby': ["准备大厅","Lobby","待機ルーム"],
  'tie': ["并列第 1","Tied for first","同率1位"],
  'first': ["第 1","1st","1位"],
  'second': ["第 2","2nd","2位"],
  'me': [" · 我"," · You","・自分"],
  'joining': ["待加入","Waiting to join","参加待ち"],
  'progress': ["进度","Progress","進捗"],
  'ready': ["已准备","Ready","準備完了"],
  'notReady': ["未准备","Not ready","準備中"],
  'points': [" · {score} 分"," · Score: {score}","・{score}点"],
  'answerCount': ["答 {count} 题 · {rate}","Answered: {count} · {rate}","{count}問解答・{rate}"],
  'settings': ["{count} 题 × {seconds} 秒","{count} questions × {seconds} s","{count}問 × {seconds}秒"],
  'locked': ["已锁定，等待对方或本题截止","Answer locked. Waiting for your opponent or the deadline.","解答を確定しました。対戦相手の解答または制限時間までお待ちください"],
  'deadline': ["截至 {time} · 开始后计时不停，超时计零分。到期未完成不计战绩。双方开始后退出对战判负。","Deadline: {time}. The clock runs continuously. A timeout scores zero. Unfinished battles at expiry don’t count. Leaving after both players start counts as a loss.","期限：{time}。開始後はタイマーが止まらず、時間切れは0点です。期限までに完了しない場合は戦績に含まれません。両者が開始した後に離脱すると敗北になります。"],
  'prepare': ["准备 · 双方就绪后开始","Ready · Start when both are ready","準備完了・両者の準備後に開始"],
  'start': ["开始答题","Start answering","解答を開始"],
  'qr': ["邀请二维码","Invitation QR code","招待 QR コード"],
  'copy': ["复制邀请","Copy invite","招待をコピー"],
  'accuracy': ["正确率按全部题目计算","Accuracy includes all questions.","正答率は全問題を対象に計算します。"],
  'review': ["答题与错题回顾","Review answers and mistakes","解答と間違いの振り返り"],
  'forfeit': ["弃权结束，胜负按弃权判定。","The result was decided by forfeit.","棄権により勝敗が決まりました。"],
  'unanswered': ["未答","Unanswered","未解答"],
  'again': ["重新挑战","Play again","再挑戦"],
  'leave': ["暂离 · 计时继续","Step away · Timer continues","一時退出・タイマーは継続"],
  'revoke': ["撤销邀请","Revoke invitation","招待を取り消す"],
  'end': ["结束对战","End battle","対戦を終了"],
  'confirmForfeit': ["确认弃权","Confirm forfeit","棄権を確定"],
  'confirmCancel': ["确认取消","Confirm cancellation","キャンセルを確定"],
  'report': ["举报对方","Report opponent","対戦相手を報告"],
  'reason': ["原因","Reason","理由"],
  'cheating': ["异常答题","Unusual answers","不自然な解答"],
  'abuse': ["邀请滥用","Invitation abuse","招待の悪用"],
  'other': ["其他违规","Other violation","その他の違反"],
  'submitReport': ["提交举报","Submit report","報告を送信"],
  'submitting': ["正在提交，等待确认…","Submitting. Waiting for confirmation…","送信中です。確認を待っています…"],
  'syncing': ["正在同步…","Syncing…","同期中…"],
  'connected': ["已连接","Connected","接続済み"],
  'reported': ["已收到举报","Report received","報告を受け付けました"],
  'recover': ["连接中断，正在恢复…","Connection lost. Reconnecting…","接続が切れました。再接続中…"],
  'offline': ["网络不可用，请重试","No connection. Try again.","接続できません。再試行してください"],
  'copied': ["邀请已复制","Invite copied","招待をコピーしました"],
  'copyError': ["复制失败，请手动复制邀请码","Couldn’t copy. Copy the code manually.","招待コードを手動でコピーしてください"],
  'timer': ["连接中断，计时继续","Connection lost. The timer is still running.","接続が切れました。タイマーは継続しています"],
  'elapsed': ["{value} 秒","{value} s","{value}秒"],
  'correct': ["答对了 · +1","Correct · +1","正解・+1"],
  'incorrect': ["上题答错","Previous answer incorrect","前の問題は不正解"],
  'timeout': ["上题超时","Time ran out on the previous question","前の問題は時間切れ"],
};
const ui = (id, params) => id.startsWith('battle.')
  ? translate(battleCopy, id.slice(7), params) : commonText(id,params);
import { motionDuration } from '../core/motion.js?release=20261220-aeris-acceptance-84';

const label={get english(){return ui('nav.english')},get japanese(){return ui('nav.japanese')},get meaning(){return ui('battle.meaning')},get reading(){return ui('battle.reading')},get spelling(){return ui('battle.spelling')},
  get live(){return ui('battle.live')},get async(){return ui('battle.async')},get win(){return ui('battle.win')},get loss(){return ui('battle.loss')},get draw(){return ui('battle.draw')},get cancelled(){return ui('battle.cancelled')},get expired(){return ui('battle.expired')}};
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const button=(op,text,value='',cls='')=>`<button type="button" data-op="${op}" data-value="${value}" class="${cls}">${text}</button>`;
const date=ms=>formatDateTime(new Date(ms),{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
const percent=(n,total)=>formatNumber(Math.round(n*100/total)/100,{style:'percent'});

export function openBattle(dialog,api,owns,posters=false) {
  let invite=sessionStorage.getItem('pkInvite');
  sessionStorage.removeItem('pkInvite');
  const life=new AbortController();
  let room, timer, pending, delay=0, offset=0, generation=0;
  dialog.innerHTML=`<header><strong>${esc(ui('study.pk'))}</strong>${button('close',ui('common.close'))}</header>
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
    paint(`<h2>${esc(ui('battle.private'))}</h2>
      <div class="pk-grid">
        <label>${esc(ui('battle.bank'))}<select name="language"><option value="english">${esc(ui('battle.p3'))}</option><option value="japanese">${esc(ui('battle.n5'))}</option></select></label>
        <label>${esc(ui('toolsUI.mode'))}<select name="mode"><option value="live">${esc(ui('battle.live'))}</option><option value="async">${esc(ui('battle.async'))}</option></select></label>
      </div>
      <details><summary>${esc(ui('battle.options'))}</summary><div class="pk-grid">
        <label>${esc(ui('battle.type'))}<select name="kind"><option value="meaning">${esc(ui('battle.meaning'))}</option><option value="reverse">${esc(ui('battle.reverse'))}</option></select></label>
        <label>${esc(ui('battle.count'))}<select name="count"><option>5</option><option>10</option><option>15</option></select></label>
        <label>${esc(ui('battle.seconds'))}<select name="seconds"><option>20</option><option>10</option><option>30</option></select></label></div></details>
      ${button('create',ui('battle.create'),'','primary')}
      <div class="pk-row"><input aria-label="${esc(ui('battle.code'))}" placeholder="${esc(ui('battle.hint'))}" maxlength="16" autocomplete="off">${button('join',ui('battle.join'))}</div>
      <p>${esc(ui('battle.rules'))}</p>
      ${button('history',ui('battle.resume'))}`);
    if(invite) {find('input').value=invite;find('[data-op="join"]').focus();invite=null;}
  }
  function history(data) {
    const stats=data.stats;
    const sum=k=>stats.reduce((n,x)=>n+x[k],0);
    const line=({total,wins,draws,language})=>`<p>${esc(ui('battle.stats',{language:label[language]||ui('search.all'),total,wins,losses:total-wins-draws,draws,rate:percent(wins,total)}))}</p>`;
    paint(`<h2>${esc(ui('battle.record'))}</h2>${stats.length?line({total:sum('total'),wins:sum('wins'),draws:sum('draws')})+stats.map(line).join(''):ui('battle.empty')}
      <p>${esc(ui('battle.historyHint'))}</p>
      ${data.rooms.map(r=>button('resume',date(r.created)+' · '+label[r.language]+' '+label[r.mode]+' · '+
        (label[r.outcome]||(r.outcome?((r.mine?'host':'guest')===r.outcome?ui('battle.won'):ui('battle.lost')):ui('battle.continue'))),r.id)).join('')}
      ${data.before?button('history',ui('battle.older'),data.before):''}${button('home',ui('common.back'))}`);
  }
  function tick() {
    const el=find('time');
    if(el) el.textContent=ui('share.seconds',{count:Math.max(0,Math.ceil((room.deadline-Date.now()-offset)/1000))});
  }
  function render() {
    const r=room,q=r.question,mine=Number(r.side==='guest'),me=r.players[mine];
    const link=location.origin+'/share/pk/invite#pk='+r.invite;
    const title=r.result?label[r.result]:q?ui('battle.position',{index:r.index+1,count:r.count}):me.done?ui('battle.waitFinish'):me.ready?ui('battle.waitReady'):ui('battle.lobby');
    const players=r.players.map((p,i)=>{
      const rank=r.review?(p.score===r.players[1-i].score?ui('battle.tie'):p.score>r.players[1-i].score?ui('battle.first'):ui('battle.second')):'';
      return `<div><strong>${esc(p.name)}${i===mine?ui('battle.me'):''}</strong> ${r.forfeit?'':rank}<br>${!p.present?ui('battle.joining'):p.done?ui('admin.done'):p.ready?(q && p.progress!=null?ui('battle.progress')+' <span>'+p.progress+'</span>/'+r.count:ui('battle.ready')):ui('battle.notReady')}
        ${p.score==null?'':ui('battle.points',{score:p.score})}${r.review?'<br>'+ui('battle.answerCount',{count:p.answered,rate:percent(p.score,r.count)}):''}</div>`;
    }).join('');
    paint(`<p>${label[r.mode]} · ${label[r.language]} · ${label[r.kind]} · ${ui('battle.settings',{count:r.count,seconds:r.seconds})}</p>
      <div class="pk-row"><h2>${title}</h2>${q?'<time></time>':''}</div>
      <div aria-live="polite" class="pk-grid pk-players">${players}</div>
      ${q?`<h2 lang="${r.language==='japanese'?'ja':'en'}">${esc(q.prompt)}</h2>
        ${q.locked?`<p>${esc(ui('battle.locked'))}</p>`:'<div class="pk-grid">'+q.options.map((x,i)=>button('answer',esc(x),i)).join('')+'</div>'}`:
        r.result?'':`<p>${esc(ui('battle.deadline',{time:date(r.expires)}))}</p>
        ${!me.ready?button('ready',r.mode==='live'?ui('battle.prepare'):ui('battle.start'),'','primary'):''}`}
      ${r.invite?`<div class="pk-row"><code>${r.invite}</code>${button('copy',ui('battle.copy'))}</div><details><summary>${esc(ui('battle.qr'))}</summary><canvas aria-label="${esc(ui('battle.qr'))}"></canvas></details>`:''}
      ${r.review?`<p>${r.forfeit?ui('battle.forfeit'):''}${ui('battle.accuracy')}</p>
        <details><summary>${esc(ui('battle.review'))}</summary>${r.review.map(x=>`<p>${esc(x.prompt)} · ${x.chosen===x.correct?'✓':'✗'} ${esc(x.chosen??ui('battle.unanswered'))} → ${esc(x.correct)} ${x.ms==null?'':ui('battle.elapsed',{value:formatNumber(x.ms/1000,{minimumFractionDigits:1,maximumFractionDigits:1})})}</p>`).join('')}</details>`:''}
      ${r.result?button('home',ui('battle.again'),'','primary'):button('home',ui('battle.leave'))}
      ${r.result?'':`<details><summary>${r.invite?ui('battle.revoke'):ui('battle.end')}</summary>${button('leave',r.players.every(p=>p.ready)?ui('battle.confirmForfeit'):ui('battle.confirmCancel'))}</details>`}
      ${r.players[1].present?`<details><summary>${esc(ui('battle.report'))}</summary><select aria-label="${esc(ui('battle.reason'))}"><option value="异常答题">${esc(ui('battle.cheating'))}</option><option value="邀请滥用">${esc(ui('battle.abuse'))}</option><option value="其他违规">${esc(ui('battle.other'))}</option></select>${button('report',ui('battle.submitReport'))}</details>`:''}`);
    tick();
    if(posters && r.review && ['win','loss','draw'].includes(r.result) && Number.isSafeInteger(me.score)) {
      body.append(posterButton('battle',me.score,r.count));
    }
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
    if(op!=='sync' || !room) status.textContent=op==='answer'?ui('battle.submitting'):ui('battle.syncing');
    try {
      const started=performance.now();
      const data=await api('/api/learning/pk',{op,...(room?{id:room.id}:{}),...params},{timeoutMs:10000});
      if(!owns() || !dialog.open || generation!==seq) return;
      delay=0;
      status.textContent=ui('battle.connected');
      if(data.reported) {status.textContent=ui('battle.reported');return;}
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
        if(data.last && old?.index!==data.index) status.textContent=ui('battle.connected')+' · '+({correct:ui('battle.correct'),incorrect:ui('battle.incorrect'),timeout:ui('battle.timeout')}[data.lastResult] ?? data.last);
      }
    } catch(error) {
      if(seq!==generation) return;
      status.textContent=error.status?error.message:(room?ui('battle.recover'):ui('battle.offline'));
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
    if(!target || target.hasAttribute('data-poster')) return;
    const {op,value}=target.dataset;
    if(op==='close') return dialog.close();
    if(pending && pending!=='sync') return;
    if(op==='home') {pending=null;return home();}
    if(op==='copy') {
      try {await navigator.clipboard.writeText(location.origin+'/share/pk/invite#pk='+room.invite);status.textContent=ui('battle.copied');}
      catch {status.textContent=ui('battle.copyError');}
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
  listen(window,'offline',()=>{status.textContent=ui('battle.timer');});
  listen(window,'online',()=>{delay=0;if(room && !room.result) request('sync');});
  const clock=setInterval(tick,200);
  listen(dialog,'close',()=>{generation++;life.abort();clearTimeout(timer);clearInterval(clock);dialog.replaceChildren();});
  home();
  dialog.showModal();
}
