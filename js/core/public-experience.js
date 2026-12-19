import { t } from './i18n.js?release=20261219-aeris-commerce-integration';
import { displayLanguage, formatNumber } from './locale.js?release=20261219-aeris-commerce-integration';
import {
  MOTION,
  createScrollProgressController,
  createTabSkeletonSwitcher,
} from "./motion.js?release=20261219-aeris-commerce-integration";

/** P3 / I03 public window: real local interactions, no authenticated writes or timers. */
export function publicTextMetrics(value) {
  const text=String(value ?? '');return {characters:Array.from(text).length,lines:text.length?text.split(/\r\n|\r|\n/).length:0};
}
export function publicBudgetBalance(income,expense) {
  const minor=value=>{const n=Number(value);return Number.isFinite(n)&&n>=0&&n<=999999999?Math.round(n*100):0;};
  return (minor(income)-minor(expense))/100;
}
export function publicLearningResult(answer) {
  return answer==='phone'?t('home.correct'):t('home.wrong');
}
/** Presentation of the existing membership owner's catalog; no pricing rules. */
const planKeys = {
  trial_single_language: 'userAdmin.single', dual_language_monthly: 'userAdmin.dual',
  japanese_lifetime: 'userAdmin.lifetimeDual', tools_monthly: 'userAdmin.tools',
  finance_monthly:'userAdmin.finance', notification_archive_access:'userAdmin.notifications',
  all_access_monthly:'userAdmin.all', all_access_lifetime:'userAdmin.lifetime',
};
export function publicPlanCatalog(plans) {
  const result={modules:[],permanent:[]};
  for(const plan of Array.isArray(plans)?plans:[]){
    if(plan.lifetime || plan.purchasable!==true||!Number.isSafeInteger(plan.price_cents)||plan.price_cents<0||!/^\w{3}$/.test(plan.currency||''))continue;
    let price;try{price=formatNumber(plan.price_cents/100,{style:'currency',currency:plan.currency});}catch{continue;}
    const term=plan.duration_days===30?t('member.cycle'):plan.lifetime===true?t('home.lifetime'):Number(plan.duration_months)===1?t('home.monthly'):Number(plan.duration_months)>0?t('home.months',{count:Number(plan.duration_months)}):'';
    const group=plan.lifetime===true||plan.entitlements?.includes('all_features_access')?'permanent':'modules';
    const name=displayLanguage() !== 'zh-CN' && Object.hasOwn(planKeys,plan.code) ? t(planKeys[plan.code]) : plan.name;
    result[group].push({code:plan.code,name,price,term,description:plan.description||''});
  }
  return result;
}
export function renderPublicPlanCatalog(doc,plans,error='') {
  const catalog=publicPlanCatalog(plans);
  for(const [group,id]of [['modules','publicModulePlans'],['permanent','publicPermanentPlans']]){
    const list=doc.getElementById(id);if(!list)continue;
    list.removeAttribute('aria-busy');
    const nodes=catalog[group].map(plan=>{const item=doc.createElement('li');item.dataset.planCode=plan.code;const name=doc.createElement('span');name.textContent=plan.name;const price=doc.createElement('strong');price.textContent=`${plan.price} · ${plan.term}`;item.append(name,price);return item;});
    if(!nodes.length){const item=doc.createElement('li');item.textContent=error?t('home.catalogUnavailable'):t('home.noPlan');nodes.push(item);}list.replaceChildren(...nodes);
  }
  const status=doc.getElementById('publicPlanStatus');if(status)status.textContent=error?t('home.catalogFailed'):t('home.catalogInfo');
  doc.getElementById('publicPlanRetryBtn')?.classList.toggle('hidden',!error);
}
export function initPublicExperience(doc=globalThis.document) {
  const root=doc?.querySelector('[data-product-window]');if(!root||root.dataset.initialized==='true')return;
  root.dataset.initialized='true';
  const view=doc?.defaultView||globalThis.window;
  const tabs=[...root.querySelectorAll('[data-public-product]')];
  const windowContent=root.querySelector('.aeris-window-content');
  const switcher=createTabSkeletonSwitcher({duration:MOTION.skeleton,view});
  let switchGen=0;

  doc.querySelectorAll('#publicHome [data-public-trigger]').forEach(button=>button.addEventListener('click',event=>{event.preventDefault();doc.getElementById(button.dataset.publicTrigger)?.click();}));
  doc.querySelectorAll('#publicHome [data-public-open]').forEach(button=>button.addEventListener('click',()=>{
    const tab=tabs.find(item=>item.dataset.publicProduct===button.dataset.publicOpen);
    tab?.click();
    tab?.focus({preventScroll:true});
    const rect=root.getBoundingClientRect();
    const vh=view?.innerHeight||900;
    if(rect.bottom<48||rect.top>vh-48){
      root.scrollIntoView({block:'nearest',behavior:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    }
  }));

  // Legacy card-gallery disclosure handler (kept safe if any view includes [data-core-card-gallery]).
  const gallery=doc.querySelector('[data-core-card-gallery]');
  const cards=[...(gallery?.querySelectorAll('[data-core-capability]')||[])];
  for(const [index,card]of cards.entries()){
    const trigger=card.querySelector('.capability-trigger');if(!trigger)continue;
    const toggleCard=()=>{
      for(const item of cards){
        const active=item===card;
        item.classList.toggle('active',active);
        item.querySelector('.capability-trigger')?.setAttribute('aria-expanded',String(active));
        const body=item.querySelector('.capability-body');
        if(body)body.hidden=!active;
      }
    };
    trigger.addEventListener('focus',()=>toggleCard());
    trigger.addEventListener('click',e=>{e.stopPropagation();toggleCard();});
    card.addEventListener('click',e=>{const interactive=e.target.closest('a, button, input, select, textarea');if(interactive&&interactive!==trigger)return;toggleCard();});
    trigger.addEventListener('keydown',event=>{
      let next=index;
      if(event.key==='ArrowRight'||event.key==='ArrowDown')next=(index+1)%cards.length;
      else if(event.key==='ArrowLeft'||event.key==='ArrowUp')next=(index+cards.length-1)%cards.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=cards.length-1;
      else return;
      event.preventDefault();
      const button=cards[next].querySelector('.capability-trigger');button.click();button.focus({preventScroll:true});
    });
  }

  function applyTabSelection(tab) {
    for(const button of tabs){
      const active=button===tab;
      button.setAttribute('aria-selected',String(active));
      button.setAttribute('aria-expanded',String(active));
      button.tabIndex=active?0:-1;
      const panel=doc.getElementById(button.getAttribute('aria-controls'));
      if(panel){
        panel.hidden=!active;
        panel.classList.toggle('active',active);
      }
    }
    root.dataset.selected=tab.dataset.publicProduct;
  }

  function select(tab,{focus=false,immediate=false}={}) {
    if(!tab)return;
    const token=++switchGen;
    for(const button of tabs){
      const active=button===tab;
      button.setAttribute('aria-selected',String(active));
      button.setAttribute('aria-expanded',String(active));
      button.tabIndex=active?0:-1;
    }
    root.dataset.selected=tab.dataset.publicProduct;
    if(focus)tab.focus({preventScroll:true});
    if(immediate||!windowContent){
      applyTabSelection(tab);
      return;
    }
    void switcher.switchTab(windowContent,(_target,{signal})=>{
      if(signal?.aborted||token!==switchGen)return;
      applyTabSelection(tab);
    });
  }

  for(const [index,tab]of tabs.entries()){
    tab.addEventListener('click',()=>select(tab));
    tab.addEventListener('keydown',event=>{let next=index;if(event.key==='ArrowRight')next=(index+1)%tabs.length;else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();select(tabs[next],{focus:true});});
  }

  const answers=[...root.querySelectorAll('[data-public-answer]')];
  for(const button of answers)button.addEventListener('click',()=>{for(const answer of answers)answer.setAttribute('aria-pressed',String(answer===button));doc.getElementById('publicLearningResult').textContent=publicLearningResult(button.dataset.publicAnswer);});
  doc.getElementById('publicLearningReset')?.addEventListener('click',()=>{for(const answer of answers)answer.setAttribute('aria-pressed','false');doc.getElementById('publicLearningResult').textContent=t('home.answer');});

  const input=doc.getElementById('publicTextInput');
  const jsonStatus=doc.getElementById('publicJsonQuickStatus');
  const textChanged=()=>{
    const value=publicTextMetrics(input.value);
    doc.getElementById('publicTextCharacters').textContent=String(value.characters);
    doc.getElementById('publicTextLines').textContent=String(value.lines);
  };
  input?.addEventListener('input',textChanged);
  doc.getElementById('publicJsonFormatQuickBtn')?.addEventListener('click',()=>{
    if(!input)return;
    const raw=input.value.trim();
    if(!raw){
      if(jsonStatus)jsonStatus.textContent=t('home.checkJson');
      input.focus();
      return;
    }
    try{
      const formatted=JSON.stringify(JSON.parse(raw),null,2);
      input.value=formatted;
      textChanged();
      if(jsonStatus)jsonStatus.textContent=t('home.validJson');
    }catch(error){
      if(jsonStatus)jsonStatus.textContent=t('home.invalidJson',{reason:error.message});
    }
  });
  doc.getElementById('publicTextClear')?.addEventListener('click',()=>{input.value='';textChanged();if(jsonStatus)jsonStatus.textContent='';input.focus();});

  const income=doc.getElementById('publicBudgetIncome'),expense=doc.getElementById('publicBudgetExpense');const budgetChanged=()=>{doc.getElementById('publicBudgetBalance').textContent=formatNumber(publicBudgetBalance(income.value,expense.value),{style:'currency',currency:'CNY'});};
  income?.addEventListener('input',budgetChanged);expense?.addEventListener('input',budgetChanged);
  const files=doc.getElementById('publicFilesInput');doc.getElementById('publicFilesChoose')?.addEventListener('click',()=>files.click());
  files?.addEventListener('change',()=>{const preview=doc.getElementById('publicFilesPreview');const list=[...files.files].slice(0,3);const nodes=list.map(file=>{const item=doc.createElement('li');item.textContent=`${file.name} · ${formatNumber(file.size/1024,{maximumFractionDigits:1})} KB`;return item;});if(!nodes.length){const item=doc.createElement('li');item.textContent=t('home.noFiles');nodes.push(item);}if(files.files.length>3){const item=doc.createElement('li');item.textContent=t('feedbackUI.extra',{a:files.files.length-3});nodes.push(item);}preview.replaceChildren(...nodes);});

  doc.addEventListener?.('aeris-language-change',()=>{
    const answer=answers.find(button=>button.getAttribute('aria-pressed')==='true');
    if(answer)doc.getElementById('publicLearningResult').textContent=publicLearningResult(answer.dataset.publicAnswer);
    if(income && expense)budgetChanged();
  });
  if(tabs[0])select(tabs[0],{immediate:true});

  const plansSection = doc.getElementById('publicPlansSection');
  const togglePlansBtn = doc.getElementById('toggleAllPublicPlansBtn');
  if (plansSection && togglePlansBtn) {
    togglePlansBtn.addEventListener('click', () => {
      const next = plansSection.dataset.plansExpanded !== 'true';
      plansSection.dataset.plansExpanded = String(next);
      togglePlansBtn.setAttribute('aria-expanded', String(next));
      togglePlansBtn.textContent = next ? t('global.less') : t('home.allPlans');
    });
  }

  const publicHome=doc.getElementById('publicHome');
  if(publicHome&&view&&!view.WYJPublicScroll){
    view.WYJPublicScroll=createScrollProgressController({root:publicHome,doc,view});
  }
}
