import {triggers,fields,choices,operators,actions,available,operations,validateRule as validate,evaluate,describe,summary} from './workflow-rule.js?release=20261213-aeris-admin-console-v2';


const labels={waiting:'等待执行',running:'正在执行',success:'执行成功',confirmation:'等待核对',skipped:'已跳过',
  failed:'失败',partial:'部分完成',cancelled:'已取消',expired:'授权失效'};
const errors={stopped:'已停止，已发送的提醒仍会保留',changed:'来源已变更或不可用',rights:'请检查账户权益并重新授权',
  delivery:'投递中断，请核对回执后重试',guard:'投递条件发生变化，请检查权限和来源'};
const tools={'text-encoding':'文本解码','remove-empty-lines':'去空行','dedupe-lines':'去重','sort-lines':'排序',
  'csv-json':'CSV 转 JSON','json-csv':'JSON 转 CSV','text-split':'文本分割','image-resize':'调整尺寸',
  'image-format':'图片格式','text-watermark':'水印（请重新填写）','exif-remove':'清除 EXIF','files-zip':'打包 ZIP'};
const when=value=>new Date(value).toLocaleString('zh-CN',{hour12:false});
const access=rule=>rule.trigger==='inbox'?'读取站内消息类别'+(rule.conditions.some(c=>c.field==='title')?'和标题':'')
  :'读取财务记录的收支方向、金额、币种、来源与分类';
export function templateSummary(def) {
  if (def.schema_version===2) {
    validate(def,true);
    return '自动化模板 · 云端运行\n'+summary(def)+'\n需要工具箱、云端保存权限。'+access(def)+'，发送站内消息。填写缺失参数并授权后才能运行。';
  }
  if (def.schema_version!==1 || !Array.isArray(def.steps) || def.steps.length>20 || !def.steps.every(s=>Object.hasOwn(tools,s.tool_id))) throw Error('无效模板');
  return '手动模板 · 仅本机运行\n'+def.steps.map(s=>tools[s.tool_id]).join(' → ')+'\n需工具箱权限和本机输入，文件不会上传。';
}

export function mountAutomation({byId:$,accountId,escapeHtml:esc,setSaveMessage,setListFeedback,setViewMode,
  api,feedback,selectedWorkflow,closeEditorMoreMenu,importManual,fit,showQrCode,parseMoney,openRecord}) {
  const validateRule=rule=>validate(rule,false,parseMoney);
  const space=$('workflowWorkspace'), graph=$('automationGraph'), cloud=$('workflowCloud');
  const dialog=document.createElement('dialog');
  dialog.className='wa-dialog';
  dialog.setAttribute('aria-labelledby','waTitle');
  space.append(dialog);
  const btn=(cmd,title,primary=false)=>`<button type="button" class="${primary?'primary':'button-secondary'}" data-wa="${cmd}">${title}</button>`;
  const options=(values,current,subset=Object.keys(values))=>subset.map(key=>`<option value="${key}" ${key===current?'selected':''}>${values[key]}</option>`).join('');
  const select=(id,title,values,current,subset)=>`<label>${title}<select data-ds-select="native" id="${id}">${options(values,current,subset)}</select></label>`;
  const input=(id,title,value='',placeholder='',max=80)=>`<label>${title}<input id="${id}" maxlength="${max}" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off"></label>`;
  let owner='',flows=[],templates=[],links=[],draft=null,dirty=false,editing=null,versions=[],pending=null,epoch=0;
  async function request(op,data={}) {
    const serial=epoch,user=accountId();
    if (owner && user!==owner) throw Error('账户已切换');
    const result=await api({op,user,...data});
    if (serial!==epoch || user!==accountId()) throw Error('页面已切换');
    return result;
  }
  function modal(title,body,footer='') {
    dialog.innerHTML=`<header><h2 id="waTitle">${esc(title)}</h2>${btn('close','关闭')}</header>
      <div class="wa-content">${body}</div><p id="waMessage" role="status"></p>${footer?'<footer>'+footer+'</footer>':''}`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
  }
  function status() {
    return draft.active?'已启用 v'+draft.active:draft.latest?'已暂停':'未启用';
  }
  function updateBar() {
    const saved=draft.latest&&!dirty;
    $('workflowCanvasSummary').textContent='云端自动化 · '+status();
    setSaveMessage(dirty?'未保存':'已保存 v'+draft.latest);
    $('automationActions').innerHTML=btn('test','模拟测试')+btn('store','存为模板')+
      (draft.latest?btn('history','运行记录'):'')+btn('save','保存版本')+
      (draft.active?btn('pause','暂停并撤权'):'')+(saved&&draft.active!==draft.latest?btn('consent','授权启用',true):'');
  }
  function render() {
    space.dataset.automation='true';
    $('workflowEmptyState').classList.add('hidden');
    $('workflowEditorBody').classList.remove('hidden');
    $('workflowNameInput').value=draft.name;
    updateBar();
    const r=draft.rule;
    const path=(branch,title)=>`<section class="wa-node" data-path="${branch}"><strong>${title}</strong>
      ${r[branch].map((a,i)=>`<div class="wa-step"><span>${i+1} · ${actions[a]}</span>${btn('remove:'+branch+':'+i,'移除')}</div>`).join('')}
      ${r[branch].length<4?btn('add:'+branch,'＋ 添加动作'):''}</section>`;
    graph.innerHTML=`<section class="wa-node"><strong>当</strong>${select('waTrigger','触发事件',triggers,r.trigger)}
        <small>${r.trigger==='inbox'?'仅站内消息，不读取设备通知':'仅已保存的账本记录'}</small></section>
      <section class="wa-node"><strong>如果</strong>${select('waMode','匹配方式',{all:'全部满足',any:'任一满足'},r.mode)}
        ${r.conditions.map((c,i)=>btn('condition:'+i,esc(describe(c)))).join('')}
        ${r.conditions.length<8?btn('condition:new','＋ 添加条件'):''}</section>
      <div class="wa-branches">${path('yes','执行')}${r.conditions.length?path('no','否则'):''}</div>`;
    requestAnimationFrame(()=>{ if (draft) fit(); });
  }
  function open(flow) {
    draft=structuredClone(flow);
    dirty=!flow.latest;
    setViewMode('editor',{closeRunner:true});
    $('workflowNameInput').focus({preventScroll:true});
  }
  function create(rule={schema_version:2,trigger:'inbox',mode:'all',conditions:[],yes:['notice'],no:[]},name='未命名自动化') {
    open({id:crypto.randomUUID(),name,latest:0,active:0,rule});
  }
  function leave() {
    if (!draft) return;
    draft=null;
    delete space.dataset.automation;
    graph.replaceChildren();
    $('automationActions').replaceChildren();
    dialog.close();
  }
  function reset() {
    epoch++;
    leave();dialog.close();
    flows=[];templates=[];links=[];owner='';pending=null;editing=null;versions=[];
    cloud.replaceChildren();
  }
  function list() {
    if (owner!==accountId()) return;
    const filter=$('workflowSearchInput').value.trim().toLowerCase();
    const rows=(items,isFlow)=>items.map(({name,active,latest,rule,definition},i)=>{
      if (!name.toLowerCase().includes(filter)) return '';
      const detail=isFlow?(active?'运行中 v'+active:'已暂停')+' · '+triggers[rule.trigger]+' · 保存 v'+latest:
        definition.schema_version===1?'手动 · 本机处理':'自动化 · '+triggers[definition.trigger];
      return `<div class="wa-row"><div><strong>${esc(name)}</strong><small>${detail}</small></div>
        ${isFlow?btn('open:'+i,'编辑')+btn('runs:'+i,'运行记录')+(active?btn('pause:'+i,'暂停并撤权'):'')+btn('delete:'+i,'删除'):
          btn('view:'+i,'查看模板')+btn('use:'+i,'使用')}</div>`;
    }).join('');
    cloud.innerHTML=`<div class="wf-section-bar"><h2>自动化</h2>${btn('refresh','刷新')}</div>
      ${rows(flows,true)||'<p>还没有匹配的自动化。可从一条站内提醒开始。</p>'}
      <div class="wf-section-bar"><h2>私人模板</h2>${btn('code','输入分享码')}</div>
      ${rows(templates,false)||'<p>在编辑器中将流程存为模板，仅自己可见。</p>'}`;
  }
  async function refresh() {
    if (owner && owner!==accountId()) reset();
    owner=accountId();
    cloud.innerHTML='<p role="status">正在获取自动化与私人模板…</p>';
    try {
      ({flows,templates,links}=await request('list'));
      list();
      if (location.hash.startsWith('#template=')) code(location.hash.slice(10));
    } catch (error) {
      cloud.innerHTML='<p>'+esc(error.message)+'</p>'+btn('refresh','重试');
    }
  }
  function change() {dirty=true;render();}
  function condition(index) {
    const r=draft.rule, existing=r.conditions[index];
    const key=existing?.field||available(r.trigger)[0];
    modal('设置条件',select('waField','比较字段',fields,key,available(r.trigger))+'<div id="waParams"></div>',
      (existing?btn('dropCondition:'+index,'移除条件'):'')+btn('apply:'+index,'完成',true));
    const params=()=>{
      const f=$('waField').value;
      const c=existing?.field===f?existing:{};
      $('waParams').innerHTML=select('waOp','判断',operators,c.op,operations(f))+
        (f==='amount'?select('waCurrency','币种',choices.currency,c.currency):'')+
        (choices[f]?select('waValue',fields[f],choices[f],c.value):input('waValue',fields[f],c.value,f==='time'?'09:00-18:00':'请输入'));
    };
    params();$('waField').onchange=params;
  }
  function permission() {
    const r=draft.rule;
    modal('启用 v'+draft.latest+' · '+draft.name,`<p>${esc(summary(r))}</p><p>${access(r)}。允许后台发送站内消息，核对建议由你确认，不会改账。</p>
      <p>约每 15 分钟检查一次，不调用付费 AI。暂停即可撤权，已发送的消息会保留。</p>`,btn('enable','同意并启用',true));
  }
  function test() {
    const r=validateRule(draft.rule);
    modal('模拟测试', '<p>仅计算分支，不发送消息或创建交易。</p>'+[...new Set(r.conditions.map(c=>c.field))].map(f=>
      choices[f]?select('sample'+f,fields[f],choices[f]):input('sample'+f,fields[f],f==='time'?'12:00':'')).join('')+
      (r.conditions.some(c=>c.field==='amount')&&!r.conditions.some(c=>c.field==='currency')?select('samplecurrency','币种',choices.currency):''),btn('simulate','测试分支',true));
  }
  function store(definition,name='',description='',id='') {
    editing={definition,id};
    modal('保存私人模板',input('waName','私人名称',name)+input('waDesc','说明',description,'仅自己可见',240)+
      '<p>保留步骤、选项及分支。金额、时段、自由文本与授权需要重新填写。</p>',btn('template','保存模板',true));
  }
  function view(i) {
    const t=templates[i];
    const shares=links.filter(l=>l.template===t.id).map(l=>{
      const valid=l.state==='active'&&Date.parse(l.expires_at)>Date.now();
      return `<div class="wa-row"><span>${valid?'有效至 '+when(l.expires_at):'已失效'} · 已读 ${l.view_count} 次</span>
        ${valid?btn('link:'+l.id,'链接与二维码')+btn('revoke:'+l.id,'撤销'):''}</div>`;
    }).join('');
    modal(t.name,`<p>${esc(t.description)}</p><p>${esc(templateSummary(t.definition))}</p>
      <div class="wa-actions">${btn('edit:'+i,'修改')+btn('clone:'+i,'复制')+btn('removeTemplate:'+i,'删除')+btn('use:'+i,'使用',true)}</div>
      <h3>分享预览</h3><p>只分享上方结构，隐藏私人名称、说明和授权。到期或撤销后，已导入的副本仍可用。最多读取 100 次。</p>
      ${select('waMinutes','有效期',{60:'1 小时',1440:'1 天',10080:'7 天'},'60')}${shares}`,btn('export:'+i,'导出 JSON')+btn('share:'+i,'生成分享',true));
  }
  const url=id=>location.origin+'/share/workflow/'+id;
  function link(id) {
    modal('分享工作流模板',input('waURL','链接',url(id))+input('waCode','分享码',id)+'<div class="wa-qr" id="waQR"></div>',
      btn('copy:'+id,'复制链接')+btn('revoke:'+id,'撤销分享'));
    showQrCode($('waQR'),url(id));
  }
  function code(value='') {
    modal('导入私人模板',input('waCode','分享码或链接',value,'粘贴分享码',300)+'<p>导入会占用一次读取。不会自动运行或继承权限。</p>',btn('import','预览草稿',true));
  }
  function preview(definition,id) {
    pending={definition,id};
    modal('导入未启用的草稿','<p>'+esc(templateSummary(definition))+'</p>',btn('accept','创建草稿',true));
  }
  function use(def,name) {
    dialog.close();
    if (def.schema_version===1) return importManual(def.steps);
    create(def,name);
  }

  async function history(before) {
    const data=await request('history',{id:draft.id,before});
    versions=data.versions;
    const rows=data.runs.map(run=>{
      const duration=run.finished&&run.started?Math.max(0,Date.parse(run.finished)-Date.parse(run.started))+' ms':'';
      const steps=run.steps.map((a,i)=>`<li>${actions[a]} · ${i<run.completed?'已送达 '+when(run.receipts[i].at):
        i===run.completed?labels[run.status]:'未执行'}</li>`).join('');
      const retry=run.current_grant && ['delivery','guard'].includes(run.error) && run.attempts<4;
      return `<details><summary>v${run.version} · ${labels[run.status]} · ${when(run.created)}</summary>
        <p>${triggers[run.source]} · ${run.branch==='yes'?'执行':run.branch==='no'?'否则':'未判断'} ${duration}</p>
        <ol>${steps}</ol>${errors[run.error]?'<p>'+errors[run.error]+'</p>':''}
        ${retry?btn('retry:'+run.id,'重试未完成步骤'):''}
        ${['running','waiting'].includes(run.status)?btn('cancel:'+run.id,'停止后续步骤'):''}
        ${run.source!=='inbox'?btn('record:'+run.id,'前往账本核对'):''}</details>`;
    }).join('');
    modal('运行记录 · '+draft.name,`<p>最近 30 天 · 每次显示 20 条</p>${rows||'暂无运行'}
      ${data.runs.length===20?btn('history:'+data.runs.at(-1).id,'更早记录'):''}
      <h3>已保存版本</h3>${versions.map((v,i)=>`<div class="wa-row"><span>v${v.version} · ${when(v.saved_at)}</span>${btn('restore:'+i,'载入草稿')}</div>`).join('')}`,btn('history','刷新'));
  }
  async function run(command) {
    const [op,i,j]=command.split(':');
    const r=draft?.rule,t=templates[i];
    switch(op) {
      case 'close': return dialog.close();
      case 'refresh': return refresh();
      case 'open': return open(flows[i]);
      case 'runs': open(flows[i]);return history();
      case 'condition': return condition(i);
      case 'apply': {
        const c={field:$('waField').value,op:$('waOp').value,value:$('waValue').value.trim()};
        if (c.field==='amount') c.currency=$('waCurrency').value;
        const conditions=r.conditions.slice();
        conditions[i==='new'?conditions.length:i]=c;
        validateRule({...r,conditions:[c],yes:['notice'],no:[]});
        r.conditions=conditions;
        break;
      }
      case 'dropCondition':
        if (r.conditions.length===1 && r.no.length && !confirm('最后一条条件移除后，也会移除“否则”分支。继续吗？')) return;
        r.conditions.splice(Number(i),1);if (!r.conditions.length) r.no=[];
        break;
      case 'add': return modal('添加动作',Object.keys(actions).filter(a=>r.trigger!=='inbox'||a!=='suggest')
        .map(a=>btn('append:'+i+':'+a,actions[a])).join(''));
      case 'append': r[i].push(j);break;
      case 'remove': r[i].splice(Number(j),1);break;
      case 'test': return test();
      case 'simulate': {
        const sample={};
        for (const key of Object.keys(fields)) if ($('sample'+key)) sample[key]=$('sample'+key).value;
        if (sample.amount!==undefined) {
          sample.amount=parseMoney(sample.amount,sample.currency);
        }
        const branch=evaluate(r,sample,parseMoney);
        $('waMessage').textContent='模拟结果 · '+(branch==='yes'?'执行':'否则')+' · '+(r[branch].map(a=>actions[a]).join(' → ')||'跳过');
        return;
      }
      case 'save': {
        const snapshot=JSON.stringify(draft);
        const {version}=await request('save',{id:draft.id,name:draft.name,base:draft.latest,rule:validateRule(r)});
        if (draft && JSON.parse(snapshot).id===draft.id) {
          dirty=snapshot!==JSON.stringify(draft);
          draft.latest=version;updateBar();
        }
        return refresh();
      }
      case 'consent': return permission();
      case 'enable':
        await request('enable',{id:draft.id,version:draft.latest,rule:r,active:draft.active,consent:true});
        draft.active=draft.latest;dialog.close();updateBar();return refresh();
      case 'pause':
        await request('pause',{id:(draft||flows[i]).id});
        if (draft) {draft.active=0;updateBar();}
        return refresh();
      case 'delete':
        if (!confirm('删除此自动化、授权和运行记录？已发送的提醒会保留。')) return;
        await request(op,{id:flows[i].id});return refresh();
      case 'record': {
        const {recordId}=await request(op,{id:Number(i)});
        dialog.close();return openRecord(recordId);
      }
      case 'history': return history(Number(i)||undefined);
      case 'retry': case 'cancel': await request(op,{id:Number(i)});return history();
      case 'restore': draft.rule=structuredClone(versions[i].rule);break;
      case 'store': return store(validateRule(r),draft.name);
      case 'template':
        await request('template',{...editing,name:$('waName').value,description:$('waDesc').value});
        dialog.close();await refresh();
        if (draft || space.dataset.wfView==='editor') setSaveMessage('已保存到私人模板');
        else setListFeedback('已保存到私人模板');
        return;
      case 'view':return view(i);
      case 'edit':case 'clone':
        store(t.definition,t.name+(op==='clone'?' 副本':''),t.description,op==='edit'?t.id:'');editing.copy=true;return;
      case 'use': return use(t.definition,t.name);
      case 'removeTemplate':
        if (!confirm('删除私人模板并撤销相关链接？')) return;
        await request(op,{id:t.id});dialog.close();return refresh();
      case 'share': {
        const {share}=await request(op,{id:t.id,minutes:Number($('waMinutes').value),key:crypto.randomUUID()});
        await refresh();return link(share.id);
      }
      case 'link':return link(i);
      case 'copy':await navigator.clipboard.writeText(url(i));$('waMessage').textContent='已复制链接';return;
      case 'revoke':await request(op,{id:i});dialog.close();await refresh();setListFeedback('已撤销分享');return;
      case 'export': {
        const file=new Blob([JSON.stringify({format:'aeris-template-1',definition:t.definition})],{type:'application/json'});
        const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='aeris-template.json';a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1000);return;
      }
      case 'code':return code();
      case 'import': {
        const id=$('waCode').value.trim().split('/').at(-1);
        const {definition}=await request('import',{id});
        window.history.replaceState(null,'',location.pathname);
        return preview(definition,id);
      }
      case 'accept': {
        const {id,definition}=pending;
        if (id) await request('available',{id});
        return use(definition);
      }
    }
    dialog.close();change();
  }
  space.addEventListener('click',async event=>{
    const button=event.target.closest('[data-wa]');
    if (!button || button.disabled) return;
    button.disabled=true;
    try {await feedback(button,'workflow-action',()=>run(button.dataset.wa));}
    catch (error) {
      if (dialog.open) $('waMessage').textContent=error.message;
      else if (draft) setSaveMessage(error.message,true);
      else setListFeedback(error.message,true);
    } finally {button.disabled=false;}
  });
  graph.addEventListener('change',event=>{
    if (event.target.id==='waMode') draft.rule.mode=event.target.value;
    else if (event.target.id==='waTrigger') {
      const r=draft.rule,next=event.target.value;
      if ((next==='inbox')!==(r.trigger==='inbox')) {
        if ((r.conditions.length || r.no.length || r.yes.includes('suggest'))&&!confirm('切换来源会重置条件和动作，继续吗？')) {
          event.target.value=r.trigger;return;
        }
        r.conditions=[];r.yes=['notice'];r.no=[];
      }
      r.trigger=next;
    }
    change();
  });
  const resize=new ResizeObserver(()=>{ if (draft && graph.offsetWidth) fit(); });
  resize.observe($('workflowCanvasViewport'));
  $('workflowSearchInput').addEventListener('input',list);
  return {active:()=>Boolean(draft),leave,reset,refresh,render,create,fit,
    rename(){draft.name=$('workflowNameInput').value;dirty=true;updateBar();},
    manual(){closeEditorMoreMenu();const wf=selectedWorkflow();if(wf) store(wf,wf.name);},
    async fromFile(definition){preview((await request('validate',{definition})).definition);},
    names:()=>owner===accountId()?[...flows,...templates].map(({name,id})=>({id,name})):[],
  };
}
