import { accountSessionHeaders } from '../core/session.js?release=20261221-aeris-v70-accounts';
import { displayLanguage, translate } from '../core/locale.js?release=20261221-aeris-v70-accounts';
import { reportFile } from './diagnosis-files.js?release=20261221-aeris-v70-accounts';

const copy={
  range:['统计时间','Time range','集計期間'],anyTime:['全部时间','All time','全期間'],
  days:['最近 {n} 天','Last {n} days','過去{n}日間'],
  skill:['技能','Skill','スキル'],allSkills:['全部技能','All skills','すべてのスキル'],
  meaning:['词义','Meaning','意味'],reading:['读音','Reading','読み方'],spelling:['拼写','Spelling','つづり'],cloze:['语法填空','Grammar gaps','文法穴埋め'],
  noMatch:['没有符合筛选的已判分记录。','No graded answers match these filters.','条件に合う採点済みの記録がありません。'],
  filtered:['筛选仅用于免费统计。清除筛选后可生成完整报告。','Filters apply to free statistics. Clear them to generate a full report.','絞り込みは無料集計のみです。解除すると全体レポートを作成できます。'],
  reviewed:['间隔复习答题','Spaced review answers','間隔復習の解答数'],
  period:['已判分记录','Graded answers','採点済みの記録'],
  catalog:['内置知识点','Built-in topics','標準学習項目'],
  select:['选择补弱练习','Choose targeted practice','復習する項目を選択'],
  preview:['每项练习 1 题，加入学习计划的复习区。保留原目标，不调用 AI。','Add one question per topic to your study plan for review. Goals stay unchanged. No AI call.','各項目を1問ずつ学習計画の復習欄に追加します。既存の目標は変更せず、AIも利用しません。'],
  used:['已处理或已在计划中','Already processed or planned','処理済み・計画に追加済み'],
  adopt:['确认加入计划','Confirm and add','確認して追加'],
  added:['已加入复习','Added for review','復習に追加しました'],
  queue:['诊断复习','Diagnosis review','診断からの復習'],
  remove:['移除','Remove','取り消す'],
  removed:['已移除。原目标不变。','Removed. Your goals are unchanged.','取り消しました。元の目標は変更されません。'],
  unavailableTopic:['当前无法练习','Practice unavailable','現在は練習できません'],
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
  const lines=[t(s.language),t(s.reviews==null?'topics':'catalog')+' '+s.topics+'/'+s.total,t('attempts')+' '+s.attempts,
    t('accuracy')+' '+(s.attempts?(100*(s.attempts-s.errors)/s.attempts).toFixed(1)+'%':'—'),t('errors')+' '+s.errors];
  if (s.reviews!=null) lines.push(t('reviewed')+' '+s.reviews);
  if (s.first && s.last) {
    const date=iso=>new Date(iso).toLocaleDateString(displayLanguage());
    lines.push(t('period')+' '+date(s.first)+' – '+date(s.last));
  }
  return lines.join('  ·  ');
}
const mistakes=s=>t('mistakes')+' — '+s.mistakes.map(m=>m.prompt+' × '+m.errors).join('  ·  ');
const stamp=r=>new Date(r.created).toLocaleString(displayLanguage())+' · '+r.model+' · '+r.locale;

export function createDiagnosis(host) {
  const {state,api,apiGet}=host;
  let key='',generation=0;
  const root=document.getElementById('learningDiagnosis');
  const view=document.getElementById('studyView');
  function identity() {
    return state.account?.id && ['english','japanese'].includes(state.quizLanguage) && view?.classList.contains('active')
      ? JSON.stringify([state.account.id,state.quizLanguage,displayLanguage()]) : '';
  }
  function render(force=false) {
    if (!root || (!force && key===identity())) return;
    document.getElementById('diagnosisQueue')?.remove();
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
      busy=true;body.inert=detail.inert=true;
      status.textContent=t(message);
      root.setAttribute('aria-busy','true');
      try {
        await fn();
        if (valid()) status.textContent='';
      } catch (err) {
        if (valid()) {
          if(['diagnosis_language_forbidden','diagnosis_feature_disabled'].includes(err.code)){root.hidden=true;return;}
          root.hidden=false;
          const errors={
            plan_version_conflict:say('其他设备已修改计划，请刷新。','Plan changed on another device. Refresh.','他の端末で更新されました。再読込してください。'),
            quote_expired:say('报价已过期，请重新报价。','Request a fresh quote.','再見積りしてください。'),
            window_invalid:say('请选择有效日期，最多 366 天。','Choose a valid range of up to 366 days.','366 日以内の期間を選択してください。'),
            report_pending_review:t('review'),report_in_progress:t('processing'),ai_disabled:t('unavailable'),
            insufficient_data_for_ai:t('noMatch'),model_unavailable:t('unavailable'),
            storage_protected:say('存储保护中。','Storage protection active.','ストレージ保護中です。')
          };
          const gptMessage = /^(gpt_|GPT_BUDGET_UNAVAILABLE$)/.test(err.code) && err.message;
          status.textContent=gptMessage||errors[err.code]||t('failure')+(err.code?' · '+err.code:'');
          status.scrollIntoView({block:'nearest'});
          if (!body.childElementCount) button(body,t('refresh'),()=>render(true));
        }
      } finally {
        busy=false;body.inert=detail.inert=false;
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
    function queue(items) {
      document.getElementById('diagnosisQueue')?.remove();
      if (!items?.length) return;
      const panel=document.createElement('section');
      panel.id='diagnosisQueue';
      document.getElementById('studyWrongReviewSummary').after(panel);
      element('h3',t('queue'),panel);
      for (const item of items) {
        const row=element('div','',panel);
        row.className='plan-tools';
        const area=element('div','',panel);
        if (item.available) button(row,item.label,()=>practice(item.topic,area,true),'button-secondary');
        else element('span',item.label+' · '+t('unavailableTopic'),row);
        const undo=button(row,t('remove'),async()=>{
          await api(endpoint,{action:'remove',remove:item.id,confirmed:true,language,locale});
          if (!valid()) return;
          await load('',t('removed'));
        });
        undo.setAttribute('aria-label',t('remove')+' · '+item.label);
      }
    }
    function choices(id,items,area) {
      if (!items?.length) return;
      const box=element('section','',area);
      element('h3',t('select'),box);
      element('p',t('preview'),box).className='plan-note';
      const selected=new Set();
      for (const item of items) {
        const label=element('label','',element('div','',box));
        label.style.gridTemplateColumns='auto minmax(0, 1fr)';
        label.style.alignItems='center';
        const input=element('input','',label);
        input.type='checkbox';
        input.disabled=item.used;
        label.append(' '+item.label+(item.used?' · '+t('used'):''));
        input.onchange=()=>{
          if (input.checked) selected.add(item.id);
          else selected.delete(item.id);
          add.disabled=!selected.size;
          add.textContent=t('adopt')+' ('+selected.size+')';
        };
      }
      const add=button(box,t('adopt'),async()=>{
        const topics=[...selected];
        const result=await api(endpoint,{action:'adopt',report:id,topics,confirmed:true,language,locale});
        if (!valid()) return;
        queue(result.pending);
        box.replaceChildren();
        element('p',(result.added?t('added')+' · '+result.added:t('used')),box).setAttribute('role','status');
        if (result.pending.length) {
          const link=element('a',t('queue'),box);
          link.href='#diagnosisQueue';
        }
      },'button-secondary');
      add.disabled=true;
    }
    async function practice(id,area,planned=false) {
      const {question:q}=await api('/api/learning/adaptive/next',{language,mode:planned?'adaptive':'weak',knowledge_id:id});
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
        if (planned && valid()) root.scrollIntoView({block:'nearest'});
      },'button-secondary');
      answer.focus();
    }
    const say=(zh,en,ja)=>locale.startsWith('ja')?ja:locale.startsWith('en')?en:zh;
    const L=k=>labels[k]?say(...labels[k]):k;
    const labels={
      vocabulary:['词汇','Vocabulary','語彙'],grammar:['语法','Grammar','文法'],reading:['阅读','Reading','読解'],
      listening:['听力','Listening','聴解'],speaking:['口语','Speaking','会話'],writing:['写作','Writing','作文'],
      server_graded:['服务端判分','Server graded','サーバー採点'],self_rated:['练习或自评','Practice or self-rating','練習・自己評価'],
      acoustic_assessment:['声学评估','Acoustic assessment','音響評価'],text_alignment:['文本对齐','Text alignment','文字照合'],
      no_data:['暂无判分','No graded data','採点なし'],insufficient_samples:['样本较少','Limited sample','標本不足'],sufficient:['样本充足','Sufficient sample','標本十分'],
      high:['高','High','高'],medium:['中','Medium','中'],low:['低','Low','低'],none:['无','None','なし'],
      active:['进行中','Active','進行中'],completed:['已完成','Completed','完了'],cancelled:['已取消','Cancelled','取消済み'],rejected:['已拒绝','Rejected','却下'],
      pending:['待练习','Pending','未着手'],in_progress:['练习中','In progress','練習中'],skipped:['已跳过','Skipped','スキップ済み'],
      source_deleted:['来源已删除','Source deleted','資料削除済み'],access_revoked:['授权已撤回','Access revoked','権限失効'],
      plan:['补弱计划','Practice plan','補強プラン'],compare:['前后对比','Compare progress','前後を比較'],cancel:['取消','Cancel','キャンセル'],
      start:['开始练习','Practice','練習する'],save:['保存','Save','保存'],remove:['删除报告','Delete report','レポートを削除'],
      plans:['我的补弱计划','My practice plans','補強プラン一覧'],custom:['自定义日期','Custom dates','期間指定'],
      target:['目标等级','Target level','目標レベル'],apply:['应用筛选','Apply filters','適用'],preview:['预览补弱计划','Preview practice plan','プランを確認'],
      nocost:['本人缓存命中，本次免费','Personal cache hit · No charge','キャッシュ使用・無料'],
      recover:['核对原回执','Check original receipt','元の処理を確認'],retry:['按原操作号查询','Check original request','元の操作を確認'],
      no_server_graded_attempts_in_window:['此期间无服务端判分','No graded results in this period','この期間に採点なし'],
      no_acoustic_pronunciation_data:['暂无声学证据，未给出发音分','No acoustic evidence or pronunciation score','音響データがないため発音点なし'],
      no_writing_assessment_source:['暂无写作评估','No writing assessment','作文評価なし'],no_listening_data:['暂无听力判分','No listening grade','聴解の採点なし'],
      no_reading_data:['暂无阅读判分','No reading grade','読解の採点なし'],listening_speaking_module_not_enabled:['听说模块未启用','Audio practice unavailable','音声練習は利用不可'],
      gap_exists:['距离目标','Gap to target','目標との差'],target_reached:['已达到目标','Target attained','目標達成'],
      current_level_unknown:['当前等级未知','Current level unknown','現在レベル不明'],target_not_set:['未设目标','No target','目標未設定'],
      uncomparable_levels:['等级不可比','Different level scales','レベル比較不可'],insufficient_data:['等级证据不足','Insufficient level data','レベル情報不足'],
      AUTOMATIC_OFF:['钱包自动扣费关闭','Automatic spending off','自動決済オフ'],PAID_DISABLED:['付费不可用','Paid use unavailable','有料利用不可'],SPENDING_LIMIT:['达到消费上限','Spending limit reached','利用上限'],
      task26:['自适应','Adaptive','適応学習'],task49:['课程','Courses','コース'],task80:['文档制卡','Flashcards','カード'],task81:['听说训练','Audio practice','音声練習'],vocabulary_sync:['词汇同步','Vocabulary sync','語彙同期'],wrong_review:['错题复习','Error review','復習'],
    };
    const row=parent=>{const el=element('div','',parent);el.className='plan-tools';return el;};
    const pct=n=>Number.isFinite(n)?(n*100).toFixed(1)+'%':'—';
    const money=n=>Number.isSafeInteger(n)?'¥'+(n/1e6).toFixed(6):'—';
    const date=n=>new Date(n).toLocaleString(locale);
    const opKey='aeris.diagnosis.pending.'+state.account.id+'.'+language;
    const field=(parent,title,type='text',value='')=>{
      const label=element('label',title,parent);
      const n=element('input','',label);n.type=type;n.value=value;return n;
    };
    function dropdown(parent,title,choices,selected=''){
      const label=element('label',title,parent);
      const n=element('select','',label);n.dataset.dsSelect='native';
      for(const [v,txt] of choices)n.add(new Option(txt,v,false,String(v)===selected));
      return n;
    }
    const detail=element('section','',root);
    detail.className='d82-detail';detail.tabIndex=-1;
    function begin(title){
      detail.replaceChildren();element('h3',title,detail);
      detail.focus({preventScroll:true});detail.scrollIntoView({block:'nearest'});
    }
    function skillTable(parent,skills){
      const grid=element('div','',parent);grid.className='d82-grid';
      for(const [name,item] of Object.entries(skills||{})){
        const box=element('div','',grid);
        element('strong',L(name)+' · '+pct(item.accuracy),box);
        element('span',[L(item.status),item.attempts?t('attempts')+' '+item.attempts:'',...(item.evidence_kinds||[]).map(L)].filter(Boolean).join(' · '),box);
        if(Number.isFinite(item.acoustic_score))element('span',L('acoustic_assessment')+' '+item.acoustic_score,box);
      }
    }
    function evidence(parent,s){
      const a=s.activity,gap=s.level_gap;
      element('p',say('活跃天数','Active days','学習日数')+' '+a.active_days+' · '+L('server_graded')+' '+a.total_graded_attempts+' · '+t('accuracy')+' '+pct(a.overall_accuracy)+' · '+say('置信度','Confidence','信頼度')+' '+L(s.confidence.level)+' · '+say('判分样本','Graded samples','採点数')+' '+s.confidence.sample_count,parent);
      skillTable(parent,s.skills);
      element('p',[L(gap.status),gap.current_level,gap.target_level,gap.gap_steps==null?'':String(gap.gap_steps)].filter(Boolean).join(' · '),parent);
      const speech=s.sources.task81;
      if(speech)element('p',L('task81')+' · '+say('听读秒数','Listening seconds','聴解秒数')+' '+Math.round(speech.listening_ms/1000)+' · '+say('跟读','Shadowing','音読')+' '+speech.shadowing_events+' · '+say('录音次数','Attempts','録音回数')+' '+speech.speaking_attempts+' · '+L('text_alignment')+' '+speech.text_alignment_count+' · '+L('acoustic_assessment')+' '+speech.acoustic_assessment_count,parent);
      const notes=element('details','',parent);element('summary',say('数据来源和不足','Sources and limitations','データと制約'),notes);
      for(const [k,x] of Object.entries(s.sources))element('p',L(k)+' · '+(x.status==='active'?L('active'):x.available===false?t('unavailable'):L('no_data')),notes);
      for(const reason of s.missing_data_reasons||[])element('p',L(reason),notes);
      for(const p of s.error_patterns||[])element('p',L(p.skill)+' · '+p.code+' × '+p.count,notes);
      for(const list of [s.mastered_points,s.needs_review_points,s.weak_topics])if(list?.length)element('p',list.map(x=>x.label).filter(Boolean).join(' · '),notes);
    }
    function comparison(c){
      const area=element('div','',detail);
      if(c.available===false){element('p',say('没有更早的报告','No earlier report','比較対象なし'),area);return;}
      element('h4',L('compare'),area);
      element('p',t('accuracy')+' '+pct(c.previous_accuracy??c.before_accuracy)+' → '+pct(c.current_accuracy??c.after_accuracy)+' · Δ '+pct(c.accuracy_delta)+' · '+t('attempts')+' Δ '+c.attempts_delta+' · '+t('errors')+' Δ '+c.errors_delta,area);
      for(const [k,x] of Object.entries(c.skills||c.skill_deltas||{}))element('p',L(k)+' · '+pct(x.before_accuracy??x.previous_accuracy)+' → '+pct(x.after_accuracy??x.current_accuracy),area);
      area.scrollIntoView({block:'nearest'});
    }
    function practiceLink(parent,item){
      if(!item.source_id||['source_deleted','access_revoked'].includes(item.status))return;
      if(item.item_type==='task81_practice')button(parent,L('start'),()=>document.dispatchEvent(new CustomEvent('aeris-listening-session',{detail:{id:item.source_id,language}})));
      if(item.item_type==='task26_topic')button(parent,L('start'),()=>practice(item.source_id,element('div','',detail)));
      if(item.item_type==='wrong_book')button(parent,L('start'),()=>document.getElementById('wrongViewTab')?.click());
      if(item.item_type==='task49_lesson')button(parent,L('start'),()=>host.openCourse({courseId:item.source_ref.course_id,lessonId:item.source_id}));
      if(item.item_type==='task80_flashcard')element('a',L('start'),parent).href='/knowledge';
    }
    async function showPlan(plan){
      if(!valid())return;
      begin(plan.title||L('plan'));
      const path=endpoint+'/plans/'+encodeURIComponent(plan.id);
      const patch=async(action,data={})=>{
        const answer=await api(path,{action,expected_revision:plan.revision,...data},{method:'PATCH'});
        if(valid()){await load();await showPlan(answer.plan);}
      };
      element('p',L(plan.status)+' · '+plan.progress.completed+'/'+plan.progress.total,detail);
      const tools=row(detail);
      button(tools,L('compare'),async()=>{const x=await apiGet(path+'/compare');if(valid())comparison(x.comparison);});
      button(tools,t('refresh'),()=>openPlan(plan.id));
      if(plan.status==='active'){
        const editor=row(detail),title=field(editor,say('计划名称','Title','プラン名'),'text',plan.title),notes=field(editor,say('备注','Notes','メモ'),'text',plan.notes||'');
        button(editor,L('save'),()=>patch('update',{title:title.value,notes:notes.value}));
      }
      for(const item of plan.items){
        const line=row(detail);
        element('strong',L(item.skill)+' · '+(item.source_id?item.title:L('source_deleted')),line);
        element('span',L(item.status)+' '+item.completed_count+'/'+item.target_count,line);
        if(plan.status!=='active'||!['pending','in_progress'].includes(item.status))continue;
        practiceLink(line,item);
        const advance=(status,n=item.completed_count)=>patch('progress',{items:[{id:item.id,status,completed_count:n}]});
        button(line,say('完成一次','Mark one done','1回完了'),()=>advance('in_progress',item.completed_count+1));
        button(line,say('跳过','Skip','スキップ'),()=>advance('skipped'));
      }
      if(plan.status==='active')for(const [action,name] of [['complete',say('完成计划','Finish plan','完了')],['cancel',say('取消计划','Cancel plan','プラン取消')],['reject',say('拒绝计划','Reject plan','却下')]]){
        button(tools,name,()=>{if(window.confirm(name+'?'))return patch(action,{confirm:true});});
      }
    }
    async function openPlan(id){
      const x=await apiGet(endpoint+'/plans/'+encodeURIComponent(id));
      await showPlan(x.plan);
    }
    let selection={};
    async function previewPlan(report_id){
      const query={language,...selection,report_id};
      const {preview}=await api(endpoint+'/plans/preview',query);
      if(!valid())return;
      begin(L('preview'));
      element('p',say('预览不会修改学习计划。选择后再确认。','Select exercises before confirming. Preview makes no changes.','プレビューでは変更しません。選択後に確定してください。'),detail);
      if(!preview.items.length){element('p',say('暂无可加入的练习','No eligible practice yet','追加できる練習がありません'),detail);return;}
      const picks=preview.items.map(item=>[field(detail,L(item.skill)+' · '+item.title+' × '+item.target_count,'checkbox'),item]);
      const operation_id=crypto.randomUUID();
      const add=button(detail,t('adopt'),async()=>{
        const items=picks.filter(([input])=>input.checked).map(([,item])=>({item_type:item.item_type,source_id:item.source_id}));
        if(!items.length)return;
        const {plan}=await api(endpoint+'/plans',{...query,title:t(language)+' · '+L('plan'),items,operation_id,confirm:true});
        if(valid()){await load();await showPlan(plan);}
      },'button-primary');
      add.disabled=true;
      for(const [input] of picks)input.onchange=()=>{add.disabled=!picks.some(([n])=>n.checked);};
    }
    async function report(id){
      const path=endpoint+'/reports/'+id;
      const {report:r}=await apiGet(path);
      if(!valid())return;
      begin(t('title')+' · '+stamp(r));
      if(r.source_revoked)element('p',L('source_deleted'),detail);
      if(r.cache_hit)element('p',L('nocost'),detail);
      const tools=row(detail);
      if(['processing','review'].includes(r.status)){
        element('p',t(r.status),detail);
        button(tools,L('recover'),async()=>{await api(path+'/recover',{});if(valid())await load();});
      }
      if(r.status==='ready'){
        const s=r.structured;
        if(r.snapshot?.activity){const captured=element('details','',detail);element('summary',say('生成时的统计','Statistics at generation','作成時の統計'),captured);evidence(captured,r.snapshot);}
        else if(r.snapshot?.attempts)element('p',facts(r.snapshot),detail);
        const article=element('article',r.report||'',detail);
        for(const point of s.ai_analysis?.priority_focus||[])element('p',point,article);
        if(s.ai_analysis?.limitations)element('p',s.ai_analysis.limitations,article);
        if(r.billing?.operation_id)element('p',say('统一用量','Shared usage','共通利用量')+' · '+money(r.billing.consumed_micros)+' · '+r.billing.operation_id,detail).className='plan-note';
        button(tools,L('compare'),async()=>{const x=await apiGet(path+'/compare');if(valid())comparison(x.comparison);});
        button(tools,L('preview'),()=>previewPlan(id));
        for(const [ext,name] of [['pdf','PDF'],['docx','Word'],['md','Markdown'],['json','JSON'],['csv','CSV']]){
          button(tools,name,async()=>{
            let blob;
            if(['pdf','docx'].includes(ext))blob=await reportFile(ext,[stamp(r),article.innerText].join('\n'));
            else{
              const response=await fetch(path+'/export?format='+ext,{headers:accountSessionHeaders(state.session),redirect:'error',cache:'no-store'});
              if(!response.ok)throw Error('export');
              blob=await response.blob();
            }
            if(!valid())return;
            const link=document.createElement('a');link.download='Aeris-'+id+'.'+ext;link.href=URL.createObjectURL(blob);
            link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
          });
        }
        if(r.snapshot?.weak?.length){
          const legacy=await apiGet(query+'&report='+id);
          if(valid())choices(id,legacy.suggestions,detail);
        }
      }
      if(!valid())return;
      button(tools,L('remove'),async()=>{
        if(!window.confirm(say('删除这份报告及关联建议？账本记录将保留。','Delete this report and its suggestions? Billing records remain.','このレポートと提案を削除しますか？利用履歴は残ります。')))return;
        await api(path+'/delete',{});
        if(valid())await load();
      });
      detail.scrollIntoView({block:'start'});
    }
    async function history(parent,before=''){
      const data=await apiGet(endpoint+'/reports?'+new URLSearchParams({language,limit:10,...(before?{before}:{})}));
      if(!valid())return;
      if(!before)parent.replaceChildren();
      if(!data.items.length)element('p',say('暂无历史报告','No reports yet','レポートなし'),parent);
      for(const r of data.items){
        const item=row(parent);
        element('span',stamp(r)+(r.source_revoked?' · '+L('source_deleted'):''),item);
        button(item,t(r.status),()=>report(r.id));
      }
      if(data.more){
        const more=button(parent,t('more'),async()=>{await history(parent,data.next_before);more.remove();});
      }
    }
    async function generate(payload){
      const ownerKey=opKey;
      localStorage.setItem(ownerKey,JSON.stringify(payload));
      try{
        const data=await api(endpoint+'/generate',payload,{timeoutMs:100000,headers:{'X-Idempotency-Key':payload.operation_id}});
        if(!valid())return;
        localStorage.removeItem(ownerKey);
        await load();
        if(data.report?.id&&valid())await report(data.report.id);
        else if(data.code==='report_pending_review')throw Object.assign(Error(),{code:data.code,status:202});
      }catch(e){
        if(!valid())return;
        if(e.status>=400&&e.status<500&&e.status!==408)localStorage.removeItem(ownerKey);
        await load();
        throw e;
      }
    }
    async function quote(model){
      const {quote:q}=await api(endpoint+'/quote',{language,locale,...selection,model:model?.id});
      if(!valid())return;
      begin(say('确认生成费用','Review estimate','見積りの確認'));
      element('p',q.model_name+' · '+q.provider+' · ×'+(q.multiplier_tenths/10),detail);
      element('p',q.cache_hit?L('nocost'):t('billing'),detail);
      for(const [label,n] of [
        [say('成本上限','Maximum cost','最大原価'),q.estimated_max_cost_micros],
        [say('应收上限','Maximum charge','最大料金'),q.estimated_max_receivable_micros],
        [say('预计免费覆盖','Estimated allowance','無料枠の見込み'),q.estimated_free_covered_micros],
        [say('钱包预估上限','Estimated wallet maximum','ウォレット上限見込み'),q.estimated_paid_max_micros],
      ])element('p',label+' · '+money(n),detail);
      element('p',say('报价有效至','Valid until','有効期限')+' '+date(q.expires_at),detail);
      if(q.blocked_reason)element('p',L(q.blocked_reason),detail);
      if(q.quota?.weekly_limit!=null)element('p',say('每周额度','Weekly allowance','週間利用枠')+' · '+money(q.quota.weekly_limit),detail);
      const tools=row(detail);
      button(tools,L('cancel'),()=>detail.replaceChildren());
      if(q.can_proceed){
        const payload={language,locale,quote_id:q.quote_id,operation_id:crypto.randomUUID(),confirm:true};
        const send=button(tools,say('确认生成','Confirm generation','生成を確定'),()=>{
          if(Date.now()>=q.expires_at)throw Object.assign(Error(),{code:'quote_expired'});
          send.disabled=true;return generate(payload);
        },'button-primary','processing');
      }
    }
    async function load(extra='',feedback=''){
      const opts=new URLSearchParams(selection);
      const legacy=await apiGet(query);
      if(!valid())return;
      if(!legacy.enabled){
        root.hidden=true;body.replaceChildren();detail.replaceChildren();queue([]);return;
      }
      opts.set('language',language);
      const data=await apiGet(endpoint+'/overview?'+opts);
      if(!valid())return;
      root.hidden=!data.enabled;
      body.replaceChildren();detail.replaceChildren();
      queue(legacy.enabled?legacy.pending:[]);
      if(!data.enabled)return;
      const s=data.diagnosis;
      const header=row(body);element('h2',t('title'),header);
      button(header,t('refresh'),()=>load());
      element('small',say('免费统计 · 未判分不计为零','Free statistics · Missing grades are not zero','無料集計・未採点は0点扱いしません'),body);
      const tools=row(body);
      const periods=[['',t('anyTime')],...[7,30,90].map(n=>[String(n),translate(copy,'days',{n})]),['custom',L('custom')]];
      const range=dropdown(tools,t('range'),periods,selection.from?'custom':String(selection.days||''));
      const start=field(tools,say('起始日期','Start date','開始日'),'date',selection.from||'');
      const end=field(tools,say('结束日期','End date','終了日'),'date',selection.to||'');
      range.onchange=()=>{start.parentElement.hidden=end.parentElement.hidden=range.value!=='custom';};
      range.onchange();
      const skill=dropdown(tools,t('skill'),[['',t('allSkills')],...Object.keys(s.skills).map(k=>[k,L(k)])],selection.skill||'');
      const levels=language==='english'?['a1','a2','b1','b2','c1','c2']:['kana','n5','n4','n3','n2','n1'];
      const target=dropdown(tools,L('target'),[['','—'],...levels.map(k=>[k,k.toUpperCase()])],selection.target_level||'');
      button(tools,L('apply'),async()=>{
        const next={};
        if(range.value==='custom'){
          if(!start.value||!end.value||end.value<start.value||end.valueAsNumber-start.valueAsNumber>=366*86400000)
            throw Object.assign(Error(),{code:'window_invalid'});
          Object.assign(next,{from:start.value,to:end.value});
        }else if(range.value)next.days=Number(range.value);
        if(skill.value)next.skill=skill.value;
        if(target.value)next.target_level=target.value;
        selection=next;await load();
      });
      if(feedback)element('p',feedback,body).setAttribute('role','status');
      evidence(body,s);
      if(s.weak?.length){
        const drills=row(body),area=element('div','',body);
        for(const w of s.weak)button(drills,w.label+' · '+w.errors+'/'+w.attempts,()=>practice(w.id,area),'button-secondary');
      }
      const tools2=row(body);
      const pending=localStorage.getItem(opKey);
      if(pending){
        element('p',t('review'),tools2);
        button(tools2,L('retry'),()=>generate(JSON.parse(pending)));
      }else if(data.ai_enabled&&s.activity.total_graded_attempts>0){
        button(tools2,t('generate'),()=>quote(legacy.model),'button-primary');
      }else element('span',data.ai_enabled?t('noMatch'):t('unavailable'),tools2);
      button(tools2,L('preview'),()=>previewPlan());
      const panel=element('details','',body);element('summary',L('plans'),panel);
      const plans=element('div','',panel);
      const past=element('details','',body);element('summary',t('history'),past);
      const entries=element('div','',past);
      const [ret,items]=await Promise.all([apiGet(endpoint+'/retention?language='+language),apiGet(endpoint+'/plans?language='+language+'&limit=50')]);
      if(!valid())return;
      if(ret.task72_storage_protected)element('p',say('存储保护中，可查看、导出、删除及取消。','Storage protection: read, export, delete or cancel.','保護期間中は閲覧・出力・削除・取消のみです。'),body);
      for(const plan of items.plans)button(row(plans),plan.title+' · '+L(plan.status)+' · '+plan.progress.completed+'/'+plan.progress.total,()=>openPlan(plan.id));
      if(!items.plans.length)element('p',say('暂无补弱计划','No plans yet','プランなし'),plans);
      panel.open=items.plans.some(p=>p.status==='active');
      past.open=ret.report_count>0;
      element('small',say('报告保留','Reports retained for','保存期間')+' '+ret.retention_days+' '+say('天','days','日'),past);
      await history(entries);
    }
    void run(()=>load());
  }
  if (root && view && typeof MutationObserver!=='undefined') {
    const observer=new MutationObserver(()=>render());
    observer.observe(view,{attributes:true,attributeFilter:['class']});
    const badge=document.getElementById('accountBadge');
    if (badge) observer.observe(badge,{childList:true,subtree:true,characterData:true});
  }
  document.addEventListener('aeris-listening-progress',()=>{if(identity()&&!root?.contains(document.activeElement))render(true);});
  return render;
}
