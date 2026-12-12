const path='/api/admin/moderation';
const date=ms=>ms?new Date(ms).toLocaleString('zh-CN',{hour12:false}):'尚无';
const names={
  manual:'人工限制',draft:'草稿',paused:'已暂停',active:'生效中',pending:'待复核',released:'已解除',
  dismissed:'未批准',expired:'已到期',review:'待复核',below:'未达条件',protected:'管理账户，转人工',recorded:'仅记录',
  queued:'等待重试',sent:'已送达',sending:'发送中',failed:'失败',cancelled:'已取消',duplicate:'重复事件',
  dry_run:'试运行',enabled:'已开启',disabled:'已关闭',replied:'已回复',accepted:'已接受',rejected:'已拒绝',
  rule:'新建规则',simulate:'试运行',activate:'启用',pause:'暂停',restrict:'人工限制',release:'解除或驳回',
  adjust:'调整时长',confirm:'复核确认',approve:'批准限制',appeal:'用户申诉',reply:'回复申诉',verify:'确认违规',
  bind:'绑定操作员',unbind:'撤销绑定',switch:'更改开关',rule_match:'规则命中',expiry:'到期处理',ok:'完成',
  web:'后台',account:'账户',cron:'定时任务',telegram:'Telegram',automation_failed:'自动化失败'
};
const switches={automation:'自动限制',webhook:'Webhook 接收',commands:'私聊命令',alerts:'告警推送'};
const sections=['复核与申诉','自动化规则','Telegram','操作历史'];
const label=value=>Object.hasOwn(names,value)?names[value]:value;

export async function loadModeration({root,api,apiGet,stepup,escapeHtml:e,valid}){
  const scope=new AbortController();
  root.activeScope?.abort();
  root.activeScope=scope;
  const current=()=>valid()&&!scope.signal.aborted;
  let data,tab=0,busy=false;
  root.innerHTML='<div class="m44-top"><h2>限制与复核</h2><button type="button" data-refresh>刷新</button></div><nav aria-label="管理分类"></nav><p role="status"></p><div data-content></div>';
  const status=root.querySelector('[role=status]'),content=root.querySelector('[data-content]');
  const button=(op,caption,attrs='')=>`<button type="button" data-op="${op}" ${attrs}>${caption}</button>`;
  const row=(title,detail,more='')=>`<article><strong>${title}</strong><p>${detail}</p>${more}</article>`;
  const input=(name,caption,max=240,type='text')=>`<label>${caption}<input required name="${name}" type="${type}" maxlength="${max}" autocomplete="off"></label>`;
  const time='<label>限制时长（分钟）<input type="number" name="minutes" required min="1" max="1440" value="30"></label>';
  const submit=(title)=>`<button class="primary" type="submit">${title}</button>`;
  const form=(op,title,fields,i='')=>`<details><summary>${title}</summary><form data-task="${op}" data-index="${i}">${fields}${submit(title)}</form></details>`;
  const toggle=key=>`<div class="m44-top"><span>${switches[key]} · ${data.settings[key]?'开启':'关闭'}</span>${data.owner?button('switch',data.settings[key]?'关闭':'开启','data-key="'+key+'"'):''}</div>`;
  const empty=text=>`<p class="m44-empty">${text}</p>`;
  const state=c=>['active','pending'].includes(c.state)&&c.until_ms<=Date.now()?'expired':c.state;
  function cases(){
    return form('restrict','手动临时限制',input('target','普通用户 ID',80)+time+input('reason','向用户显示的原因'))+
      '<h3>限制与申诉</h3>'+ (data.cases.map((c,i)=>{
        const status=state(c),pending=status==='pending',active=status==='active';
        const rule=data.rules.find(r=>r.id===c.source);
        return row(e(c.username)+' · '+label(status),e(c.reason)+'<br>'+e(rule?.name||'人工操作')+' · '+date(c.starts)+' — '+date(c.until_ms),
          (c.evidence?`<details><summary>查看核实依据</summary>${c.evidence.split(',').map(id=>{
            const info=data.evidence.find(v=>v.match_id===id&&v.target===c.target);
            return '<p>'+e(id)+' · '+e(info?.note||'见审计记录')+'</p>';
          }).join('')}</details>`:'')+
          (pending?form('approve','批准并开始限制',input('note','处理原因'),i):'')+
          (active&&!c.reviewed?form('confirm','确认复核',input('note','处理原因'),i):'')+
          (active?form('adjust','调整总时长',time+input('note','处理原因'),i):'')+
          (active||pending?form('release',pending?'驳回限制':'提前解除',input('note','处理原因'),i):'')+
          (c.appeal?'<p>私人申诉 · '+e(c.appeal)+'</p>'+(c.reply?'<p>已回复 · '+e(c.reply)+'</p>':form('reply','回复申诉',input('note','仅申诉人可见的回复',400),i)):''));
      }).join('')||empty('暂无账户限制或申诉。'))+
      '<h3>单词 PK · 待核实举报</h3><p>仅在已有独立证据时确认。举报本身不会触发限制。</p>'+
      (data.incoming.map((r,i)=>row(e(r.username)+' · '+e(r.category),date(r.created)+' · 对战 '+e(r.match_id),
        form('verify','已核实违规',input('note','核实依据（内部）'),i))).join('')||empty('最近 24 小时没有待核实举报。'));
  }
  function rules(){
    return toggle('automation')+'<p>仅对普通用户生效。按 24 小时内核实的不同对战计数，最多限制 24 小时。暂停不影响已有记录。</p>'+
      form('rule','新建规则',input('name','规则名称',60)+
        '<label>事件来源 · 单词 PK<select data-ds-select="native" name="category">'+data.categories.map(k=>'<option>'+e(k)+'</option>').join('')+'</select></label>'+
        '<label>核实次数<input name="threshold" type="number" min="2" max="10" value="2" required></label>'+time+
        '<label class="m44-check"><input name="review" type="checkbox" checked>先由管理员批准</label>')+
      (data.rules.map((r,i)=>row(e(r.name)+' · '+label(r.state),
        e(r.category)+' ≥ '+r.threshold+' 次 · '+r.minutes+' 分钟 · '+(r.review?'人工批准':'自动限制')+'<br>最近执行 · '+label(r.latest||'暂无'),
        '<div class="m44-actions">'+button('simulate','试运行','data-index="'+i+'"')+
        button(r.state==='active'?'pause':'activate',r.state==='active'?'暂停':'启用','data-index="'+i+'"')+'</div>')).join('')||empty('新规则保存为草稿，启用前可以试运行。'));
  }
  function telegram(){
    const ready=v=>v?'已配置':'未配置';
    return '<h3>受限私聊</h3><p>Bot Token '+ready(data.telegram.token)+' · Webhook Secret '+ready(data.telegram.secret)+
      '<br>最近通过认证的更新 · '+date(data.settings.last_update)+'</p>'+['webhook','commands','alerts'].map(toggle).join('')+
      '<h3>查询命令</h3><p>'+data.commands.map(c=>'<span class="m44-command">'+e(c)+'</span>').join(' ')+'</p><h3>操作员白名单</h3>'+
      (data.owner?form('bind','添加操作员',input('target','Aeris 管理员 ID',80)+input('telegram','Telegram 数字用户 ID',16)+input('chat','核对私聊 ID',16)):'')+
      (data.operators.map((o,i)=>row(e(o.username)+' · '+e(o.telegram),o.verified?'私聊已验证':'待私聊验证 · '+date(o.proof_until)+' 到期',
        data.owner?button('unbind','撤销绑定','data-index="'+i+'"'):'')).join('')||empty('尚无可用绑定。'))+
      '<h3>最近送达</h3>'+(data.delivery.map(d=>row(label(d.state),date(d.updated)+' · '+d.attempts+' 次 '+e(d.error))).join('')||empty('暂无发送记录。'));
  }
  function timeline(){
    return data.history.map(h=>row(e(label(h.action))+' · '+e(label(h.result)),
      date(h.at)+' · '+e(h.source==='rule'?'规则引擎':label(h.source))+' · '+e(h.actor)+'<br>'+e(h.ref)+' '+e(h.note))).join('')||empty('尚无操作记录。');
  }
  function render(){
    root.querySelector('nav').innerHTML=sections.map((title,i)=>`<button type="button" data-tab="${i}" aria-pressed="${i===tab}">${title}</button>`).join('');
    content.innerHTML=[cases,rules,telegram,timeline][tab]();
  }
  async function refresh(result){
    status.textContent='正在读取…';
    const response=await apiGet(path);
    if(!current())return;
    data=response;
    render();
    status.textContent=result?'已收到回执 · '+label(result.result):'';
    if(result?.pairing)status.textContent='请由指定操作员在 5 分钟内向 Bot 私聊发送 /bind '+result.pairing+' 。不要公开转发。';
    if(result?.result==='dry_run'){
      const rule=data.rules.find(r=>r.id===result.ref);
      status.textContent='试运行，未执行限制。'+(result.simulation.map(s=>s.username+' '+s.hits+' 次 · '+
        (s.protected?'转人工':s.hits<rule.threshold?'未满足':(rule.review?'待批准':'限制')+' '+rule.minutes+' 分钟')).join('；')||'暂无已核实事件。');
    }
  }
  async function perform(p){
    if(busy||!current())return;
    busy=true;
    root.setAttribute('aria-busy','true');
    try{
      if(!p)return await refresh();
      status.textContent='等待身份验证…';
      const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(p)));
      const hash=Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
      const grant=await stepup('moderation:'+hash);
      if(!current())return;
      status.textContent='正在提交…';
      const result=await api(path,p,{headers:{'X-Aeris-Stepup':grant}});
      if(current())await refresh(result);
    }catch(err){if(current())status.textContent=err.message||'无法确认结果，请刷新。'}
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
