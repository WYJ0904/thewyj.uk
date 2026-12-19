import { displayLanguage, translate } from '../core/locale.js?release=20261220-aeris-acceptance-84';
import { reportFile } from './diagnosis-files.js?release=20261220-aeris-acceptance-84';

const copy={
  title:['学习诊断','Learning diagnosis','学習診断'],
  free:['自适应练习 · 自动统计免费','Adaptive practice · Free automatic statistics','アダプティブ練習 · 自動集計は無料'],
  topics:['知识点','Topics','学習項目'],
  attempts:['答题','Attempts','解答数'],
  errors:['错题次数','Errors','誤答数'],
  accuracy:['正确率','Accuracy','正答率'],
  mistakes:['常错题','Frequent mistakes','よく間違える問題'],
  weak:['补弱练习 · 错误次数 / 答题次数','Practice weak topics · Errors / attempts','苦手克服 · 誤答数 / 解答数'],
  start:['完成自适应练习后，这里会显示学习进度。','Complete adaptive practice to see progress here.','練習を終えると進捗が表示されます。'],
  unavailable:['当前模型不可用','Selected model unavailable','選択中のモデルは利用できません'],
  generate:['生成 AI 报告','Generate AI report','AI レポートを作成'],
  billing:['生成时将统计发给所选模型，使用统一额度，超额可能扣费。查看和下载免费。','Generation sends statistics to the selected model and uses your shared allowance. Overage may cost extra. Viewing and downloads are free.','作成時に集計を選択モデルへ送信し、共通枠を使用します。超過分は課金される場合があります。閲覧・保存は無料です。'],
  history:['历史报告','Report history','過去のレポート'],
  processing:['正在生成，请稍后刷新','Generating. Refresh shortly.','作成中です。後で更新してください'],
  review:['结果待核对，请勿重复生成','Awaiting verification. Do not resubmit.','結果を確認中です。再送信しないでください'],
  declined:['未发送，请检查模型和额度','Not sent. Check model and allowance.','未送信です。モデルと利用枠をご確認ください'],
  ready:['查看报告','View report','レポートを表示'],
  refresh:['刷新','Refresh','更新'],
  more:['更早的报告','Older reports','以前のレポート'],
  wait:['处理中…','Working…','処理中…'],
  failure:['未能确认结果，请刷新查看。','Could not confirm the result. Refresh to check.','結果を確認できません。更新してください。'],
  check:['提交答案','Submit answer','解答を送信'],
  right:['正确','Correct','正解'],
  wrong:['正确答案','Correct answer','正答'],
  english:['英语','English','英語'],
  japanese:['日语','Japanese','日本語']
};
const t=key=>translate(copy,key);
const endpoint='/api/learning/diagnosis';
function element(tag,text,parent) {
  const node=document.createElement(tag);
  node.textContent=text;
  parent.append(node);
  return node;
}
function facts(s) {
  return [t(s.language),t('topics')+' '+s.topics+'/'+s.total,t('attempts')+' '+s.attempts,
    t('accuracy')+' '+(s.attempts?(100*(s.attempts-s.errors)/s.attempts).toFixed(1)+'%':'—'),t('errors')+' '+s.errors].join('  ·  ');
}
const mistakes=s=>t('mistakes')+' — '+s.mistakes.map(m=>m.prompt+' × '+m.errors).join('  ·  ');
const stamp=r=>new Date(r.created).toLocaleString(displayLanguage())+' · '+r.model+' · '+r.locale;

export function createDiagnosis({state,api,apiGet}) {
  let key='',generation=0;
  const root=document.getElementById('learningDiagnosis');
  const view=document.getElementById('studyView');
  function identity() {
    return state.account?.id && view?.classList.contains('active')
      ? JSON.stringify([state.account.id,state.quizLanguage,displayLanguage()]) : '';
  }
  function render(force=false) {
    if (!root || (!force && key===identity())) return;
    key=identity();
    const version=++generation;
    root.removeAttribute('aria-busy');
    root.hidden=true;
    root.replaceChildren();
    if (!key) return;
    const language=state.quizLanguage, locale=displayLanguage();
    const valid=()=>version===generation && key===identity();
    const query=endpoint+'?language='+language;
    const body=element('div','',root), status=element('p','',root);
    status.setAttribute('role','status');
    let busy=false;
    async function run(fn,message='wait') {
      if (busy || !valid()) return;
      busy=true;
      status.textContent=t(message);
      root.setAttribute('aria-busy','true');
      try {
        await fn();
        if (valid()) status.textContent='';
      } catch {
        if (valid()) {
          root.hidden=false;
          status.textContent=t('failure');
          if (!body.childElementCount) button(body,t('refresh'),()=>render(true));
        }
      } finally {
        busy=false;
        if (valid()) root.removeAttribute('aria-busy');
      }
    }
    function button(parent,label,action,kind='button-ghost',message) {
      const btn=element('button',label,parent);
      btn.type='button';
      btn.className=kind;
      btn.onclick=()=>run(action,message);
      return btn;
    }
    async function report(id,area) {
      const {report:r}=await apiGet(query+'&report='+id);
      if (!valid()) return;
      area.replaceChildren();
      const lines=[t('title'),stamp(r),facts(r.snapshot)];
      if (r.snapshot.errors) lines.push(mistakes(r.snapshot),t('weak'),
        ...r.snapshot.weak.map(w=>w.label+' '+w.errors+'/'+w.attempts));
      lines.push('',r.report);
      const text=lines.join('\n');
      element('article',text,area);
      for (const [ext,name] of [['pdf','PDF'],['docx','Word'],['md','Markdown']]) {
        button(area,name,async()=>{
          const blob=await reportFile(ext,text);
          if (!valid()) return;
          const link=document.createElement('a');
          link.download='Aeris-'+r.id+'.'+ext;
          link.href=URL.createObjectURL(blob);
          link.click();
          setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        });
      }
    }
    async function practice(id,area) {
      const {question:q}=await api('/api/learning/adaptive/next',{language,mode:'weak',knowledge_id:id});
      if (!valid()) return;
      if (!q) throw new Error('question unavailable');
      area.replaceChildren();
      const label=element('label',q.instruction+' · '+q.prompt,area);
      const answer=element('input','',label);
      answer.maxLength=240;
      const event_id=crypto.randomUUID();
      let submission;
      const submit=button(area,t('check'),async()=>{
        if (!answer.value.trim()) { answer.focus(); return; }
        submission ||= {event_id,ticket_id:q.ticket_id,kind:'answer_submitted',answer:answer.value};
        answer.readOnly=true;
        const result=await api('/api/learning/events',submission);
        if (!valid()) return;
        submit.disabled=true;
        const feedback=result.correct?t('right'):t('wrong')+' · '+result.correct_answer;
        await load('',feedback);
      },'button-secondary');
      answer.focus();
    }
    async function load(extra='',feedback='',payload) {
      const data=payload || await apiGet(query+extra);
      if (!valid()) return;
      root.hidden=!data.enabled;
      body.replaceChildren();
      if (!data.enabled) return;
      const {stats:s,model,current,history,more}=data;
      const header=element('div','',body);
      header.className='plan-header';
      element('h2',t('title'),header);
      button(header,t('refresh'),()=>load());
      element('small',t('free'),body).className='plan-note';
      if (feedback) element('p',feedback,body).setAttribute('role','status');
      element('p',s.attempts?facts(s):t('start'),body);
      if (s.errors) element('p',mistakes(s),body);
      if (s.weak.length) {
        element('h3',t('weak'),body);
        const drills=element('div','',body);
        drills.className='plan-tools';
        const area=element('div','',body);
        for (const w of s.weak)
          button(drills,w.label+' · '+w.errors+'/'+w.attempts,()=>practice(w.id,area),'button-secondary');
      }
      const detail=document.createElement('div');
      if (s.attempts) {
        element('p',model?model.name+' · '+t('billing'):t('unavailable'),body).className='plan-note';
        if (current?.status==='ready') button(body,t('ready'),()=>report(current.id,detail),'button-secondary');
        else {
          if (current) element('p',t(current.status),body);
          if (model && (!current || current.status==='declined')) {
            button(body,t('generate'),async()=>{
              const result=await api('/api/learning/diagnosis',{language,locale,model:model.id,cursor:s.cursor},{timeoutMs:100000});
              await load('','',result);
              if (result.current?.status==='ready' && valid()) await report(result.current.id,body.querySelector('[data-report]'));
            },'button-primary','processing');
          }
        }
      }
      detail.dataset.report='';
      body.append(detail);
      if (history.length) element('h3',t('history'),body);
      for (const row of history) {
        const item=element('p',stamp(row)+' ',body);
        item.className='diagnosis-history';
        if (row.status==='ready') button(item,t('ready'),()=>report(row.id,detail));
        else element('span',t(row.status),item);
      }
      if (more) button(body,t('more'),()=>load('&before='+history.at(-1).id));
    }
    void run(()=>load());
  }
  if (root && view && typeof MutationObserver!=='undefined') {
    const observer=new MutationObserver(()=>render());
    observer.observe(view,{attributes:true,attributeFilter:['class']});
    const badge=document.getElementById('accountBadge');
    if (badge) observer.observe(badge,{childList:true,subtree:true,characterData:true});
  }
  return render;
}
