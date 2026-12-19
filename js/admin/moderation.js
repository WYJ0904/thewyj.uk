import { formatDateTime, translate } from '../core/locale.js?release=20261219-aeris-task62-fluid-navigation';
import { t } from '../core/i18n.js?release=20261219-aeris-task62-fluid-navigation';

export const moderationCopy = {
  'manual': ["人工限制","Manual restriction","手動制限"],
  'draft': ["草稿","Draft","下書き"],
  'paused': ["已暂停","Paused","一時停止中"],
  'active': ["生效中","Active","適用中"],
  'pending': ["待复核","Needs review","審査待ち"],
  'dismissed': ["未批准","Not approved","未承認"],
  'below': ["未达条件","Below threshold","条件未達"],
  'protected': ["管理账户，转人工","Admin account, manual review","管理者アカウントのため手動審査"],
  'recorded': ["仅记录","Log only","記録のみ"],
  'queued': ["等待重试","Waiting to retry","再試行待ち"],
  'sent': ["已送达","Delivered","配信済み"],
  'sending': ["发送中","Sending","送信中"],
  'failed': ["失败","Failed","失敗"],
  'cancelled': ["已取消","Cancelled","キャンセル済み"],
  'duplicate': ["重复事件","Duplicate event","重複イベント"],
  'dry': ["试运行","Dry run","試行"],
  'enabled': ["已开启","Enabled","有効"],
  'disabled': ["已关闭","Disabled","無効"],
  'replied': ["已回复","Replied","返信済み"],
  'accepted': ["已接受","Accepted","受理済み"],
  'rule': ["新建规则","New rule","ルールを作成"],
  'activate': ["启用","Enable","有効化"],
  'pause': ["暂停","Pause","一時停止"],
  'release': ["解除或驳回","Lift or dismiss","解除または却下"],
  'adjust': ["调整时长","Adjust duration","期間を変更"],
  'confirm': ["复核确认","Confirm review","審査を確定"],
  'approve': ["批准限制","Approve restriction","制限を承認"],
  'appeal': ["用户申诉","User appeal","ユーザーの異議申し立て"],
  'reply': ["回复申诉","Reply to appeal","異議申し立てに回答"],
  'verify': ["确认违规","Confirm violation","違反を確認"],
  'bind': ["绑定操作员","Link operator","担当者を連携"],
  'unbind': ["撤销绑定","Unlink","連携を解除"],
  'switch': ["更改开关","Change setting","設定を変更"],
  'match': ["规则命中","Rule matched","ルールに一致"],
  'expiry': ["到期处理","Expiry handling","期限処理"],
  'web': ["后台","Admin console","管理画面"],
  'cron': ["定时任务","Scheduled task","定期処理"],
  'error': ["自动化失败","Automation failed","自動処理の失敗"],
  'auto': ["自动限制","Automatic restrictions","自動制限"],
  'webhook': ["Webhook 接收","Receive webhooks","Webhook 受信"],
  'commands': ["私聊命令","Private commands","個別チャットのコマンド"],
  'alerts': ["告警推送","Send alerts","アラート配信"],
  'cases': ["复核与申诉","Reviews and appeals","審査と異議申し立て"],
  'rules': ["自动化规则","Automation rules","自動化ルール"],
  'history': ["操作历史","Action history","操作履歴"],
  'tabs': ["管理分类","Management sections","管理項目"],
  'duration': ["限制时长（分钟）","Duration (minutes)","制限時間（分）"],
  'on': ["开启","On","オン"],
  'off': ["关闭","Off","オフ"],
  'newCase': ["手动临时限制","Apply a temporary restriction","一時制限を手動で適用"],
  'target': ["普通用户 ID","Standard user ID","一般ユーザー ID"],
  'reason': ["向用户显示的原因","Reason shown to the user","ユーザーに表示する理由"],
  'restrictions': ["限制与申诉","Restrictions and appeals","制限と異議申し立て"],
  'manualAction': ["人工操作","Manual action","手動操作"],
  'evidence': ["查看核实依据","View evidence","確認の根拠を見る"],
  'audit': ["见审计记录","See audit log","監査ログを参照"],
  'start': ["批准并开始限制","Approve and apply restriction","承認して制限を開始"],
  'note': ["处理原因","Reason for action","対応理由"],
  'review': ["确认复核","Confirm review","審査を確定"],
  'total': ["调整总时长","Change total duration","合計時間を変更"],
  'dismiss': ["驳回限制","Dismiss restriction","制限を却下"],
  'early': ["提前解除","Lift early","期限前に解除"],
  'privateReply': ["仅申诉人可见的回复","Reply visible only to the appellant","申し立てた本人だけに表示する回答"],
  'empty': ["暂无账户限制或申诉。","No account restrictions or appeals.","アカウントの制限や異議申し立てはありません。"],
  'reports': ["单词 PK · 待核实举报","Vocabulary battle · Reports to verify","単語対戦・確認待ちの報告"],
  'evidenceHint': ["仅在已有独立证据时确认。举报本身不会触发限制。","Confirm only with independent evidence. A report alone won’t trigger a restriction.","独立した根拠がある場合のみ確定してください。報告だけでは制限は適用されません。"],
  'battle': ["对战","Match","対戦"],
  'verified': ["已核实违规","Verified violation","違反を確認済み"],
  'internal': ["核实依据（内部）","Evidence (internal)","確認の根拠（内部）"],
  'noReports': ["最近 24 小时没有待核实举报。","No pending reports in the last 24 hours.","過去24時間に確認待ちの報告はありません。"],
  'limit': ["仅对普通用户生效。按 24 小时内核实的不同对战计数，最多限制 24 小时。暂停不影响已有记录。","Standard users only. Counts distinct verified matches in 24 hours. Restrictions last up to 24 hours. Pausing leaves existing records unchanged.","一般ユーザーのみが対象です。24時間内に確認した異なる対戦を数え、制限は最長24時間です。一時停止しても既存の記録には影響しません。"],
  'name': ["规则名称","Rule name","ルール名"],
  'source': ["事件来源 · 单词 PK","Event source · Vocabulary battle","対象・単語対戦"],
  'threshold': ["核实次数","Verified matches","確認件数"],
  'reviewFirst': ["先由管理员批准","Require admin approval first","管理者の事前承認が必要"],
  'approval': ["人工批准","Manual approval","手動承認"],
  'latest': ["最近执行","Last run","最終実行"],
  'none': ["暂无","None","なし"],
  'draftHint': ["新规则保存为草稿，启用前可以试运行。","New rules start as drafts. Test before enabling.","新しいルールは下書きとして保存され、有効化する前に試行できます。"],
  'configured': ["已配置","Configured","設定済み"],
  'unconfigured': ["未配置","Not configured","未設定"],
  'restrictedChat': ["受限私聊","Limited private chat","制限付き個別チャット"],
  'lastUpdate': ["最近通过认证的更新","Last authenticated update","最終認証済み更新"],
  'query': ["查询命令","Read-only commands","照会コマンド"],
  'allowlist': ["操作员白名单","Allowed operators","許可された担当者"],
  'newOperator': ["添加操作员","Add operator","担当者を追加"],
  'adminId': ["Aeris 管理员 ID","Aeris admin ID","Aeris 管理者 ID"],
  'telegramId': ["Telegram 数字用户 ID","Numeric Telegram user ID","Telegram ユーザー ID（数字）"],
  'chatId': ["核对私聊 ID","Confirm private chat ID","個別チャット ID の確認"],
  'verifiedChat': ["私聊已验证","Private chat verified","個別チャット確認済み"],
  'verifyChat': ["待私聊验证","Awaiting private chat verification","個別チャット確認待ち"],
  'expires': ["到期","expires","期限"],
  'noLinks': ["尚无可用绑定。","No linked operators.","連携済みの担当者はいません。"],
  'delivered': ["最近送达","Recent deliveries","最近の配信"],
  'noDelivery': ["暂无发送记录。","No delivery records.","配信記録はありません。"],
  'engine': ["规则引擎","Rule engine","ルールエンジン"],
  'noHistory': ["尚无操作记录。","No actions recorded.","操作記録はありません。"],
  'receipt': ["已收到回执","Acknowledged","受領済み"],
  'verifiedOnly': ["试运行，未执行限制。","Dry run. No restriction was applied.","試行のため制限は適用されていません。"],
  'human': ["转人工","Manual review","手動審査"],
  'notMet': ["未满足","Not met","条件未達"],
  'wait': ["待批准","Approval pending","承認待ち"],
  'restrict': ["限制","Restrict","制限"],
  'noEvents': ["暂无已核实事件。","No verified events.","確認済みのイベントはありません。"],
  'auth': ["等待身份验证…","Waiting for verification…","認証待ち…"],
  'unknown': ["无法确认结果，请刷新。","Couldn’t confirm the result. Refresh to check.","結果を確認できません。再読み込みしてください。"],
  'pairing': ["请由指定操作员在 5 分钟内向 Bot 私聊发送 /bind {code} 。不要公开转发。","The designated operator must send /bind {code} privately to the bot within 5 minutes. Do not share it publicly.","指定の担当者は5分以内に Bot の個別チャットで /bind {code} を送信してください。公開・転送しないでください。"],
  'abuse': ["邀请滥用","Invitation abuse","招待の悪用"],
  'cheating': ["异常答题","Unusual answers","不自然な解答"],
  'other': ["其他违规","Other violation","その他の違反"],
  'timesSeparator': [" 次 · "," times · ","回・"],
  'minutesSeparator': [" 分钟 · "," min · ","分・"],
  'timesSpace': [" 次 "," attempts ","回 "],
  'minutesSpace': [" 分钟"," min","分"],
};
const m = (id, params) => translate(moderationCopy, id, params);
const categoryKeys = { '邀请滥用':'abuse', '异常答题':'cheating', '其他违规':'other' };
const category = code => Object.hasOwn(categoryKeys,code) ? m(categoryKeys[code]) : code;
const path='/api/admin/moderation';
const date=ms=>ms?formatDateTime(new Date(ms),{dateStyle:'medium',timeStyle:'long',hourCycle:'h23'}):m('none');
const names={
  get manual(){return m('manual')},get draft(){return m('draft')},get paused(){return m('paused')},get active(){return m('active')},get pending(){return m('pending')},get released(){return t('moderation.released')},
  get dismissed(){return m('dismissed')},get expired(){return t('moderation.expired')},get review(){return m('pending')},get below(){return m('below')},get protected(){return m('protected')},get recorded(){return m('recorded')},
  get queued(){return m('queued')},get sent(){return m('sent')},get sending(){return m('sending')},get failed(){return m('failed')},get cancelled(){return m('cancelled')},get duplicate(){return m('duplicate')},
  get dry_run(){return m('dry')},get enabled(){return m('enabled')},get disabled(){return m('disabled')},get replied(){return m('replied')},get accepted(){return m('accepted')},get rejected(){return t('admin.rejected')},
  get rule(){return m('rule')},get simulate(){return m('dry')},get activate(){return m('activate')},get pause(){return m('pause')},get restrict(){return m('manual')},get release(){return m('release')},
  get adjust(){return m('adjust')},get confirm(){return m('confirm')},get approve(){return m('approve')},get appeal(){return m('appeal')},get reply(){return m('reply')},get verify(){return m('verify')},
  get bind(){return m('bind')},get unbind(){return m('unbind')},get switch(){return m('switch')},get rule_match(){return m('match')},get expiry(){return m('expiry')},get ok(){return t('clip.done')},
  get web(){return m('web')},get account(){return t('tool.account')},get cron(){return m('cron')},telegram:'Telegram',get automation_failed(){return m('error')}
};
const switches={get automation(){return m('auto')},get webhook(){return m('webhook')},get commands(){return m('commands')},get alerts(){return m('alerts')}};
const sections=()=>[m('cases'),m('rules'),'Telegram',m('history')];
const label=value=>Object.hasOwn(names,value)?names[value]:value;

export async function loadModeration({root,api,apiGet,stepup,escapeHtml:e,valid}){
  const scope=new AbortController();
  root.activeScope?.abort();
  root.activeScope=scope;
  const current=()=>valid()&&!scope.signal.aborted;
  let data,tab=0,busy=false;
  root.innerHTML=`<div class="m44-top"><h2>${e(t('moderation.title'))}</h2><button type="button" data-refresh>${e(t('common.refresh'))}</button></div><nav aria-label="${e(m('tabs'))}"></nav><p role="status"></p><div data-content></div>`;
  const status=root.querySelector('[role=status]'),content=root.querySelector('[data-content]');
  const button=(op,caption,attrs='')=>`<button type="button" data-op="${op}" ${attrs}>${caption}</button>`;
  const row=(title,detail,more='')=>`<article><strong>${title}</strong><p>${detail}</p>${more}</article>`;
  const input=(name,caption,max=240,type='text')=>`<label>${caption}<input required name="${name}" type="${type}" maxlength="${max}" autocomplete="off"></label>`;
  const time=`<label>${e(m('duration'))}<input type="number" name="minutes" required min="1" max="1440" value="30"></label>`;
  const submit=(title)=>`<button class="primary" type="submit">${title}</button>`;
  const form=(op,title,fields,i='')=>`<details><summary>${title}</summary><form data-task="${op}" data-index="${i}">${fields}${submit(title)}</form></details>`;
  const toggle=key=>`<div class="m44-top"><span>${switches[key]} · ${data.settings[key]?m('on'):m('off')}</span>${data.owner?button('switch',data.settings[key]?m('off'):m('on'),'data-key="'+key+'"'):''}</div>`;
  const empty=text=>`<p class="m44-empty">${text}</p>`;
  const state=c=>['active','pending'].includes(c.state)&&c.until_ms<=Date.now()?'expired':c.state;
  function cases(){
    return form('restrict',m('newCase'),input('target',m('target'),80)+time+input('reason',m('reason')))+
      `<h3>${e(m('restrictions'))}</h3>`+ (data.cases.map((c,i)=>{
        const status=state(c),pending=status==='pending',active=status==='active';
        const rule=data.rules.find(r=>r.id===c.source);
        return row(e(c.username)+' · '+e(label(status)),e(c.reason)+'<br>'+e(rule?.name||m('manualAction'))+' · '+date(c.starts)+' — '+date(c.until_ms),
          (c.evidence?`<details><summary>${e(m('evidence'))}</summary>${c.evidence.split(',').map(id=>{
            const info=data.evidence.find(v=>v.match_id===id&&v.target===c.target);
            return '<p>'+e(id)+' · '+e(info?.note||m('audit'))+'</p>';
          }).join('')}</details>`:'')+
          (pending?form('approve',m('start'),input('note',m('note')),i):'')+
          (active&&!c.reviewed?form('confirm',m('review'),input('note',m('note')),i):'')+
          (active?form('adjust',m('total'),time+input('note',m('note')),i):'')+
          (active||pending?form('release',pending?m('dismiss'):m('early'),input('note',m('note')),i):'')+
          (c.appeal?'<p>'+t('moderation.private')+' · '+e(c.appeal)+'</p>'+(c.reply?'<p>'+m('replied')+' · '+e(c.reply)+'</p>':form('reply',m('reply'),input('note',m('privateReply'),400),i)):''));
      }).join('')||empty(m('empty')))+
      `<h3>${e(m('reports'))}</h3><p>${e(m('evidenceHint'))}</p>`+
      (data.incoming.map((r,i)=>row(e(r.username)+' · '+e(category(r.category)),date(r.created)+' · '+m('battle')+' '+e(r.match_id),
        form('verify',m('verified'),input('note',m('internal')),i))).join('')||empty(m('noReports')));
  }
  function rules(){
    return toggle('automation')+`<p>${e(m('limit'))}</p>`+
      form('rule',m('rule'),input('name',m('name'),60)+
        `<label>${e(m('source'))}<select data-ds-select="native" name="category">`+data.categories.map(k=>`<option value="${e(k)}">${e(category(k))}</option>`).join('')+'</select></label>'+
        `<label>${e(m('threshold'))}<input name="threshold" type="number" min="2" max="10" value="2" required></label>`+time+
        `<label class="m44-check"><input name="review" type="checkbox" checked>${e(m('reviewFirst'))}</label>`)+
      (data.rules.map((r,i)=>row(e(r.name)+' · '+e(label(r.state)),
        e(category(r.category))+' ≥ '+r.threshold+m('timesSeparator')+r.minutes+m('minutesSeparator')+(r.review?m('approval'):m('auto'))+'<br>'+m('latest')+' · '+(r.latest ? e(label(r.latest)) : m('none')),
        '<div class="m44-actions">'+button('simulate',m('dry'),'data-index="'+i+'"')+
        button(r.state==='active'?'pause':'activate',r.state==='active'?m('pause'):m('activate'),'data-index="'+i+'"')+'</div>')).join('')||empty(m('draftHint')));
  }
  function telegram(){
    const ready=v=>v?m('configured'):m('unconfigured');
    return `<h3>${e(m('restrictedChat'))}</h3><p>Bot Token `+ready(data.telegram.token)+' · Webhook Secret '+ready(data.telegram.secret)+
      '<br>'+m('lastUpdate')+' · '+date(data.settings.last_update)+'</p>'+['webhook','commands','alerts'].map(toggle).join('')+
      `<h3>${e(m('query'))}</h3><p>`+data.commands.map(c=>'<span class="m44-command">'+e(c)+'</span>').join(' ')+`</p><h3>${e(m('allowlist'))}</h3>`+
      (data.owner?form('bind',m('newOperator'),input('target',m('adminId'),80)+input('telegram',m('telegramId'),16)+input('chat',m('chatId'),16)):'')+
      (data.operators.map((o,i)=>row(e(o.username)+' · '+e(o.telegram),o.verified?m('verifiedChat'):m('verifyChat')+' · '+date(o.proof_until)+' '+m('expires'),
        data.owner?button('unbind',m('unbind'),'data-index="'+i+'"'):'')).join('')||empty(m('noLinks')))+
      `<h3>${e(m('delivered'))}</h3>`+(data.delivery.map(d=>row(e(label(d.state)),date(d.updated)+' · '+d.attempts+m('timesSpace')+e(d.error))).join('')||empty(m('noDelivery')));
  }
  function timeline(){
    return data.history.map(h=>row(e(label(h.action))+' · '+e(label(h.result)),
      date(h.at)+' · '+e(h.source==='rule'?m('engine'):label(h.source))+' · '+e(h.actor)+'<br>'+e(h.ref)+' '+e(h.note))).join('')||empty(m('noHistory'));
  }
  function render(){
    root.querySelector('nav').innerHTML=sections().map((title,i)=>`<button type="button" data-tab="${i}" aria-pressed="${i===tab}">${title}</button>`).join('');
    content.innerHTML=[cases,rules,telegram,timeline][tab]();
  }
  async function refresh(result){
    status.textContent=t('account.fetch');
    const response=await apiGet(path);
    if(!current())return;
    data=response;
    render();
    status.textContent=result?m('receipt')+' · '+label(result.result):'';
    if(result?.pairing)status.textContent=m('pairing',{code:result.pairing});
    if(result?.result==='dry_run'){
      const rule=data.rules.find(r=>r.id===result.ref);
      status.textContent=m('verifiedOnly')+(result.simulation.map(s=>s.username+' '+s.hits+m('timesSeparator')+
        (s.protected?m('human'):s.hits<rule.threshold?m('notMet'):(rule.review?m('wait'):m('restrict'))+' '+rule.minutes+m('minutesSpace'))).join('；')||m('noEvents'));
    }
  }
  async function perform(p){
    if(busy||!current())return;
    busy=true;
    root.setAttribute('aria-busy','true');
    try{
      if(!p)return await refresh();
      status.textContent=m('auth');
      const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(p)));
      const hash=Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
      const grant=await stepup('moderation:'+hash);
      if(!current())return;
      status.textContent=t('moderation.sending');
      const result=await api(path,p,{headers:{'X-Aeris-Stepup':grant}});
      if(current())await refresh(result);
    }catch(err){if(current())status.textContent=err.message||m('unknown')}
    finally{busy=false;if(current())root.removeAttribute('aria-busy')}
  }
  root.addEventListener('submit',event=>{
    event.preventDefault();
    const f=event.target,p={op:f.dataset.task,...Object.fromEntries(new FormData(f))},i=f.dataset.index;
    if('minutes' in p)p.minutes=Number(p.minutes);
    if(p.op==='rule'){p.threshold=Number(p.threshold);p.review=f.elements.review.checked}
    if(p.op==='verify'){const r=data.incoming[i];p.match=r.match_id;p.target=r.target}
    else if(i!==''){const c=data.cases[i];p.id=c.id;p.revision=c.revision}
    void perform(p);
  },{signal:scope.signal});
  root.addEventListener('click',event=>{
    const b=event.target.closest('button[type=button]');
    if(!b||busy)return;
    if(b.hasAttribute('data-refresh'))return void perform();
    if(b.hasAttribute('data-tab')){tab=Number(b.dataset.tab);status.textContent='';render();root.querySelector('[data-tab="'+tab+'"]').focus({preventScroll:true});return}
    const {op,index,key}=b.dataset;
    if(op==='switch')return void perform({op,key,enabled:!data.settings[key],revision:data.settings.revision});
    if(op==='unbind'){const o=data.operators[index];return void perform({op,target:o.user_id,telegram:o.telegram})}
    const r=data.rules[index];
    if(r)void perform({op,id:r.id,revision:r.revision});
  },{signal:scope.signal});
  await perform();
}
