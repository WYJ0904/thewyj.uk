import { bindMessages, t } from './i18n.js?release=20261219-aeris-task62-fluid-navigation';
// Task3 gestures restored from the pre-I04 controller. The shared preference
// owner persists content modes, keeping desktop and mobile coordinates local.
import { WIDGET_IDS, WIDGET_MODES, defaultHomeWidgets, sanitizeHomeWidgets, isHomeWidgetDesktop, rotatedWidgetBox, layoutHomeWidgets, layoutMobileWidgets, widgetGeometry, widgetProfile, clampWidgetValue } from "./home-widget-layout.js?release=20261219-aeris-task62-fluid-navigation";
const clamp = clampWidgetValue;
export function createFloatingCards({root, preferences, navigate, view=window}) {
  const panel = root.querySelector("#personalFloatingCards");
  root.ownerDocument.addEventListener('aeris-language-change', bindMessages(panel));
  const stage = panel.querySelector(".public-hero-scene");
  const dialog = panel.querySelector("#homeWidgetEditor");
  const form = dialog.querySelector("form");
  const cards = Object.fromEntries(WIDGET_IDS.map(id => [id, stage.querySelector('[data-home-widget="'+id+'"]')]));
  const slots=Object.fromEntries(WIDGET_IDS.map(id=>{const card=cards[id],slot=root.ownerDocument.createElement('div');slot.className='home-widget-slot';card.before(slot);slot.append(card);return [id,slot];}));
  const labels = { get learning() { return t('panel.record'); },get finance() { return t('home.monthLedger'); },get tools() { return t('panel.latestTool'); } };

  let config = defaultHomeWidgets(), draft = null, edited = "", interaction = null, frame = 0;
  let hidden = [], base = null;
  let zOrder = [...WIDGET_IDS];
  const settleTimers = new Map();
  function syncZOrder(activeId = "") {
    if (activeId && WIDGET_IDS.includes(activeId)) {
      zOrder = [...zOrder.filter(x => x !== activeId), activeId];
    }
    zOrder.forEach((id, index) => {
      cards[id].style.zIndex = cards[id].dataset.dragging === "true" ? "10" : String(index + 1);
    });
  }
  function markSettling(id) {
    const reduced = view.matchMedia?.("(prefers-reduced-motion: reduce)").matches || root.ownerDocument.documentElement.dataset.androidReducedMotion === "true";
    if (reduced) return;
    if (settleTimers.has(id)) view.clearTimeout(settleTimers.get(id));
    cards[id].dataset.settling = "true";
    settleTimers.set(id, view.setTimeout(() => { cards[id].removeAttribute("data-settling"); settleTimers.delete(id); }, 240));
  }
  const desktopNow=()=>isHomeWidgetDesktop(view.innerWidth,view.innerHeight,view.matchMedia?.('(pointer: coarse)').matches||false);
  let desktop=desktopNow(),profile=desktop?'desktop':'mobile',lastSnapshot=null,suppressed=null;
  const geometry=(value,id)=>widgetGeometry(value,id,profile);
  const text = (el,value) => { if(el && el.textContent!==String(value))el.textContent=String(value); };
  const notice = value => text(root.querySelector("#homeWidgetMessage"),value);

  function persist(ids) {
    const patch = Object.fromEntries(ids.map(id => [id, config[id]]));
    if (preferences.save(patch, base)) {
      base = preferences.read();
      notice(t('panel.cardSaved'));
    } else {
      notice(t('panel.changed'));
      config = sanitizeHomeWidgets(preferences.read());
    }
  }
  function apply(priority="") {
    if (!panel.open || !stage.clientWidth) return;
    const value=draft||config;
    let layout=null;
    const visible = WIDGET_IDS.filter(id => !hidden.includes(id));
    if (!visible.includes(priority)) priority = "";
    root.dataset.widgetLayout=profile;
    for(const id of WIDGET_IDS){const card=cards[id],item=geometry(value,id);card.dataset.size=item.size;card.style.setProperty("--widget-angle",`${item.rotation}deg`);}
    if(desktop){
      const bounds={width:stage.clientWidth,height:stage.clientHeight};
      const sizes=Object.fromEntries(visible.map(id=>[id,{width:cards[id].offsetWidth,height:cards[id].offsetHeight}]));
      layout=layoutHomeWidgets(widgetProfile(value,profile),bounds,sizes,priority);
      for(const id of visible){cards[id].style.setProperty("--widget-x",`${layout[id].x}px`);cards[id].style.setProperty("--widget-y",`${layout[id].y}px`);}
    }else if(stage.clientWidth>0){
      layout=layoutMobileWidgets(widgetProfile(value,profile),stage.clientWidth);
      for(const id of WIDGET_IDS){const item=layout[id];cards[id].style.setProperty('--widget-width',`${item.width}px`);cards[id].style.setProperty('--widget-x',`${item.x}px`);cards[id].style.setProperty('--widget-y',`${item.y}px`);slots[id].style.height=`${item.slotHeight}px`;}
    }
    syncZOrder(priority);
    if(lastSnapshot)paint(lastSnapshot);
    return layout;
  }
  function fillEditor() {
    const item=geometry(draft,edited); form.elements.size.value=item.size;form.elements.rotation.value=item.rotation;form.elements.contentMode.value=draft[edited].contentMode;
    form.elements.x.value=Math.round(item.x*100);form.elements.y.value=Math.round(item.y*100);
    text(form.querySelector("output"),`${item.rotation}°`);
    form.querySelector("[data-widget-position-fields]").hidden=false;
    text(form.querySelector('legend'),desktop?t('home.position'):t('panel.mobilePosition'));
  }
  function openEditor(id) {
    if(interaction)return; base=preferences.read();syncZOrder(id);edited=id;draft=sanitizeHomeWidgets(config);
    text(dialog.querySelector("h2"),t('panel.settings',{title:labels[id],device:desktop?t('panel.desktop'):t('panel.phone')}));
    form.elements.contentMode.replaceChildren(...Object.entries(WIDGET_MODES[id]).map(([value,label])=>{const option=root.ownerDocument.createElement("option");option.value=value;option.textContent=label;return option;}));
    fillEditor();dialog.showModal();
  }
  function paint(snapshot) {
    const value=draft||config;
    for(const id of WIDGET_IDS){
      const model=snapshot[id] || {}, mode=value[id].contentMode, choice=model.modes?.[mode] || model;
      const suffix=id[0].toUpperCase()+id.slice(1);
      text(root.querySelector(`#homeScene${suffix}Label`),choice.label||labels[id]);
      text(root.querySelector(`#homeScene${suffix}Value`),choice.value||t('home.unread'));
      const valueNode=root.querySelector(`#homeScene${suffix}Value`);if(valueNode.title!==String(choice.value||''))valueNode.title=String(choice.value||'');
      text(root.querySelector(`#homeScene${suffix}Detail`),choice.detail||"");
      text(root.querySelector(`#homeScene${suffix}Status`),choice.status||"");
      text(cards[id].querySelector("[data-widget-extra]"),choice.extra||model.extra||"");
      cards[id].dataset.state=choice.state||model.state||"empty";
      cards[id].querySelector(".home-widget-main").setAttribute("aria-label",t('panel.openCard',{label:choice.label||labels[id],value:choice.value||t('home.unread'),module:id==='learning'?t('panel.study'):id==='finance'?t('panel.book'):t('nav.tools')}));
    }
    const link=cards.tools.querySelector("[data-widget-continue]");
    link.hidden=!snapshot.tools?.continuePath || value.tools.contentMode!=="recent";
    link.dataset.widgetContinue=snapshot.tools?.continuePath||"";
    cards.tools.dataset.hasContinue=String(!link.hidden);
  }

  function render(snapshot, record, hiddenIds) {
    const changed = JSON.stringify(config) !== JSON.stringify(sanitizeHomeWidgets(record));
    if (!draft && !interaction && changed) config=sanitizeHomeWidgets(record);
    const layoutChanged = hidden.join() !== hiddenIds.join();
    hidden = hiddenIds;
    for (const id of WIDGET_IDS) slots[id].hidden = hidden.includes(id);
    panel.hidden = WIDGET_IDS.every(id => hidden.includes(id));
    lastSnapshot = snapshot;
    paint(snapshot);
    if (layoutChanged || changed) apply();
  }
  function cancelGesture() {
    if(frame)view.cancelAnimationFrame(frame);frame=0;
    if(interaction){const current=interaction;interaction=null;config[current.id].layouts.desktop=current.original;cards[current.id].removeAttribute('data-dragging');try{current.handle.releasePointerCapture(current.pointerId);}catch(_){}}
  }
  function start(event) {
    const handle=event.target.closest("[data-widget-drag]");
    if(!handle||!desktop||!stage.dataset.editing||event.button!==0||event.isPrimary===false)return;
    event.preventDefault();base=preferences.read();const id=handle.dataset.widgetDrag, bounds=stage.getBoundingClientRect(), card=cards[id], rect=card.getBoundingClientRect();
    interaction={id,handle,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,latestX:event.clientX,latestY:event.clientY,moved:false,bounds,rect,width:card.offsetWidth,height:card.offsetHeight,original:{...config[id].layouts.desktop}};
    handle.setPointerCapture(event.pointerId);card.dataset.dragging="true";syncZOrder(id);
  }
  function paintGesture() {
      if(!interaction)return;const i=interaction,dx=i.latestX-i.startX,dy=i.latestY-i.startY;
      i.moved ||= Math.hypot(dx,dy)>=6;
      if(!i.moved)return;
      const item=config[i.id].layouts.desktop,box=rotatedWidgetBox(i.width,i.height,item.rotation),roomX=Math.max(1,i.bounds.width-box.width-24),roomY=Math.max(1,i.bounds.height-box.height-24);
      item.x=clamp((i.rect.x-i.bounds.x-12+dx)/roomX,0,1,i.original.x);item.y=clamp((i.rect.y-i.bounds.y-12+dy)/roomY,0,1,i.original.y);
      // Measurements are cached at gesture start; motion only updates transforms.
      cards[i.id].style.setProperty("--widget-x",`${12+item.x*roomX+(box.width-i.width)/2}px`);
      cards[i.id].style.setProperty("--widget-y",`${12+item.y*roomY+(box.height-i.height)/2}px`);
  }
  function move(event) {
    if(!interaction||event.pointerId!==interaction.pointerId)return;
    interaction.latestX=event.clientX;interaction.latestY=event.clientY;
    if(!frame)frame=view.requestAnimationFrame(()=>{frame=0;paintGesture();});
  }
  function end(event) {
    if(!interaction||event.pointerId!==interaction.pointerId)return;
    if(event.type==='pointerup'){interaction.latestX=event.clientX;interaction.latestY=event.clientY;paintGesture();}
    const i=interaction, commit=event.type==='pointerup'&&i.moved;
    if(frame)view.cancelAnimationFrame(frame);frame=0;interaction=null;
    if(!commit)config[i.id].layouts.desktop=i.original;
    cards[i.id].removeAttribute("data-dragging");try{i.handle.releasePointerCapture(i.pointerId);}catch(_){}
    const layout=apply(i.id);
    if(commit){markSettling(i.id);if(layout){config[i.id].layouts.desktop.x=layout[i.id].normalizedX;config[i.id].layouts.desktop.y=layout[i.id].normalizedY;}suppressed={id:i.id,until:view.performance.now()+500};persist([i.id]);}
  }
  panel.addEventListener("click",event=>{
    const edit=event.target.closest("[data-widget-edit]");if(edit){event.stopPropagation();openEditor(edit.dataset.widgetEdit);return;}
    if(event.target.closest("[data-widget-drag]")){event.preventDefault();return;}
    if(event.target.closest("#homeLayoutToggle")){stage.dataset.editing=stage.dataset.editing?"":"true";root.querySelector("#homeLayoutToggle").setAttribute("aria-pressed",String(Boolean(stage.dataset.editing)));return;}
    if(event.target.closest("#homeLayoutReset")){base=preferences.read();const defaults=defaultHomeWidgets();for(const id of WIDGET_IDS)config[id].layouts[profile]={...defaults[id].layouts[profile]};draft=null;persist(WIDGET_IDS);apply();return;}
    const onward=event.target.closest("[data-widget-continue]");if(onward){navigate(onward.dataset.widgetContinue);return;}
    const main=event.target.closest("[data-home-widget-open]");if(!main)return;
    const id=main.dataset.homeWidgetOpen;if(interaction||(event.detail>0&&suppressed?.id===id&&view.performance.now()<suppressed.until)){event.preventDefault();suppressed=null;return;}
    navigate(id);
  });
  stage.addEventListener("pointerdown",start);stage.addEventListener("pointermove",move);stage.addEventListener("pointerup",end);stage.addEventListener("pointercancel",end);
  stage.addEventListener('lostpointercapture',event=>{if(interaction&&event.pointerId===interaction.pointerId){cancelGesture();apply();}});
  const onEscapeDrag = event => {
    if (event.key === "Escape" && interaction) {
      event.preventDefault();
      cancelGesture();
      apply();
      notice(t('panel.cancelMove'));
    }
  };
  view.addEventListener("keydown", onEscapeDrag);
  const onCardFocus = event => {
    const card = event.target.closest("[data-home-widget]");
    if (card && desktop && !interaction) syncZOrder(card.dataset.homeWidget);
  };
  stage.addEventListener("focusin", onCardFocus);
  stage.addEventListener("pointerdown", event => {
    const card = event.target.closest("[data-home-widget]");
    if (card && desktop && !interaction) syncZOrder(card.dataset.homeWidget);
  });
  stage.addEventListener("keydown",event=>{
    const handle=event.target.closest("[data-widget-drag]");if(!handle||!desktop||!event.key.startsWith("Arrow"))return;
    event.preventDefault();base=preferences.read();const id=handle.dataset.widgetDrag,amount=event.shiftKey?.08:.02;
    const item=config[id].layouts.desktop;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight')item.x=clamp(item.x+(event.key==='ArrowLeft'?-amount:amount),0,1,0);
    else item.y=clamp(item.y+(event.key==='ArrowUp'?-amount:amount),0,1,0);
    const layout=apply(id);if(layout){item.x=layout[id].normalizedX;item.y=layout[id].normalizedY;}persist([id]);
  });
  form.addEventListener("input",()=>{
    if(!draft)return;draft[edited].layouts[profile]={size:form.elements.size.value,rotation:form.elements.rotation.value,x:Number(form.elements.x.value)/100,y:Number(form.elements.y.value)/100};draft[edited].contentMode=form.elements.contentMode.value;draft=sanitizeHomeWidgets(draft);
    text(form.querySelector("output"),`${geometry(draft,edited).rotation}°`);apply(edited);
  });
  form.addEventListener("submit",event=>{event.preventDefault();if(!dialog.open||!draft)return;config=sanitizeHomeWidgets(draft);draft=null;persist([edited]);dialog.close();apply();});
  form.addEventListener("click",event=>{
    if(event.target.closest("[data-widget-reset]")){draft[edited].layouts[profile]={...defaultHomeWidgets()[edited].layouts[profile]};fillEditor();apply(edited);}
    if(event.target.closest("[data-widget-angle-reset]")){draft[edited].layouts[profile].rotation=defaultHomeWidgets()[edited].layouts[profile].rotation;fillEditor();apply(edited);}
    if(event.target.closest("[data-widget-cancel]"))dialog.close();
  });
  // close is queued: an older dialog session must not clear a newly opened draft.
  dialog.addEventListener("close",()=>{if(dialog.open)return;draft=null;edited="";apply();});
  const resize=()=>{const next=desktopNow();cancelGesture();if(next!==desktop&&dialog.open){draft=null;edited='';dialog.close();}desktop=next;profile=desktop?'desktop':'mobile';apply();if(draft)fillEditor();};
  view.addEventListener("resize",resize);
  let observedWidth=-1,observedHeight=-1;
  const observer=new view.ResizeObserver(entries=>{const {width,height}=entries[0].contentRect;if(width===observedWidth&&height===observedHeight)return;observedWidth=width;observedHeight=height;if(frame||interaction)return;frame=view.requestAnimationFrame(()=>{frame=0;apply();});});observer.observe(stage);

  panel.addEventListener("toggle", () => {
    if (panel.open) apply();
    else hide();
  });
  function hide() {
    cancelGesture();
    if (dialog.open) dialog.close();
    draft=null;
    base=null;
    stage.dataset.editing="";
    root.querySelector("#homeLayoutToggle").setAttribute("aria-pressed","false");
    notice("");
  }
  apply();
  return {render, hide};
}
