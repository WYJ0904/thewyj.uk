import { tr,element,button,scopes,stateLabel,readableDate } from '../core/operations-ui.js?release=20261221-aeris-v70-accounts';

export function mountConsent(root,{api,apiGet,key}){
  if(!root||root.childElementCount)return;
  const title=element('summary'),content=element('div','ctl-body'),panel=element('details','',title,content);
  root.append(panel);
  const base='/api/account/support-access';
  let version=0,timer;
  function reset(){
    version++;
    clearInterval(timer);
    content.replaceChildren();
    title.textContent=tr('临时支持授权','Temporary support access','一時サポートの許可');
  }
  reset();
  async function load(){
    reset();
    if(!panel.open)return;
    const owner=key(),seq=version,valid=()=>owner===key()&&seq===version&&panel.open;
    const status=element('p','meta-line',tr('正在加载…','Loading…','読み込み中…'));
    status.role='status';content.append(status);
    try {
      const {grants,audits}=await apiGet(base);
      if(!valid())return;
      status.textContent=tr('仅允许查看所选范围内的脱敏信息。不会共享密码、密钥或私人正文。','Only redacted data within the approved scope is available. Passwords, keys and private content stay private.','許可範囲のマスク済み情報のみを共有します。パスワード、鍵、非公開の本文は共有しません。');
      content.append(button(tr('刷新','Refresh','更新'),load,'button-ghost'));
      const clocks=[];
      if(!grants.length)content.append(element('p','',tr('没有授权申请','No requests','申請はありません')));
      for(const g of grants){
        const row=element('section','ctl-record',element('strong','',g.purpose),element('span','ctl-chip',stateLabel(g.status)),
          element('p','',tr('管理员','Administrator','管理者')+' · '+g.grantedToAdminId+' · '+readableDate(g.requestedAt)),
          element('p','',g.scopes.map(s=>scopes()[s]??s).join(' / ')+' · '+g.durationMinutes+tr(' 分钟',' min',' 分')));
        if(g.targetResources?.length)row.append(element('p','',g.targetResources.join(' · ')));
        const controls=element('div','action-row compact');
        const error=element('p','');error.role='alert';
        let busy=false;
        function action(text,op){
          const b=button(text,async()=>{
            if(busy||!valid())return;
            if(op==='approve'&&!window.confirm(tr('确认授权本次用途、范围和时长？','Approve this purpose, scope and duration?','この目的、範囲、期間で許可しますか？')))return;
            busy=true;b.disabled=true;
            try {
              await api(base+'/'+encodeURIComponent(g.id)+'/'+op,op==='approve'?{confirm:true}:{});
              if(valid())await load();
            }catch(e){if(valid())error.textContent=e.message;}
            finally{busy=false;b.disabled=false;}
          });
          controls.append(b);return b;
        }
        if(g.status==='requested'){
          action(tr('同意授权','Approve','許可'),'approve');
          action(tr('拒绝','Reject','拒否'),'reject');
        }
        if(g.status==='active'){
          const revoke=action(tr('立即撤销','Revoke now','今すぐ取り消す'),'revoke');
          const counter=element('time');row.append(counter);
          clocks.push(()=>{
            const left=Math.max(0,Math.ceil((Date.parse(g.expiresAt)-Date.now())/1000));
            counter.textContent=left ? readableDate(g.expiresAt)+' · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0') : stateLabel('expired');
            if(!left)revoke.disabled=true;
          });
        }
        row.append(controls,error);content.append(row);
      }
      content.append(element('h3','',tr('访问记录','Access history','アクセス履歴')));
      if(!audits.length)content.append(element('p','',tr('暂无访问','No access recorded','アクセス履歴はありません')));
      for(const a of audits)content.append(element('article','ctl-record',element('strong','',scopes()[a.scopeUsed]??a.scopeUsed),
        element('span','ctl-chip',stateLabel(a.outcome)),element('p','',readableDate(a.accessedAt)+' · '+a.adminUserId),
        element('p','',a.redactionSummary||a.errorCode||'—')));
      const tick=()=>{if(!valid()){reset();return;}clocks.forEach(f=>f());};
      tick();timer=setInterval(tick,1000);
    }catch(e){if(valid()){status.textContent=e.message;content.append(button(tr('重试','Retry','再試行'),load));}}
  }
  panel.addEventListener('toggle',load);
  new MutationObserver(()=>{if(panel.open)load();else reset();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  new MutationObserver(()=>{if(root.closest('[hidden],.hidden')){panel.open=false;reset();}}).observe(root.parentElement,{attributes:true,attributeFilter:['hidden','class']});
}
