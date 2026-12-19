import { formatNumber } from './locale.js?release=20261219-aeris-task62-fluid-navigation';
import { t } from './i18n.js?release=20261219-aeris-task62-fluid-navigation';
/** Pure presentation of the existing dashboard owners; never fetches or persists. */
export function projectHomeWidgets({ demo=false, records=[], wrongCount=0, streak=0, goals=[], finance={}, financeKnown=false, tools={}, toolsReady=true, workflow={}, transfer={}, membership={}, account={}, notifications={}, online=true, learningStatus={}, money=String, language=String, time=String, now=new Date() }={}) {
  const item=(label,value,detail,status,state='ready',extra='')=>({label,value,detail,status,state,extra});
  if(demo)return {
    demo:true,
    learning:{modes:{latest:item(t('panel.record'),t('nav.japanese'),t('panel.demoAnswers'),t('panel.studyDemo')),today:item(t('panel.today'),t('panel.demoTotal'),t('panel.japanese'),t('panel.studyDemo')),streak:item(t('panel.streak'),t('panel.demoStreak'),t('panel.progressDemo'),t('panel.studyDemo')),wrong:item(t('panel.wrong'),t('panel.demoCount'),t('panel.reviewDemo'),t('panel.studyDemo'))},extra:t('panel.demoHint')},
    finance:{modes:{balance:item(t('home.monthLedger'),'¥ 3,284.60',t('panel.net'),t('panel.financeDemo')),income:item(t('ledger.income'),'¥ 8,520.00',t('panel.incomeTotal'),t('panel.financeDemo')),expense:item(t('ledger.expenses'),'¥ 5,235.40',t('panel.expenseTotal'),t('panel.financeDemo'))},extra:t('panel.sample')},
    tools:{modes:{recent:item(t('panel.latestTool'),t('home.jsonFormat'),t('panel.browserOnly'),t('panel.toolDemo')),favorites:item(t('panel.favoriteTools'),t('panel.demoSaved'),t('panel.preferenceDemo'),t('panel.toolDemo')),workflow:item(t('panel.workflow'),t('panel.cleanup'),t('panel.flowDemo'),t('panel.toolDemo'))},extra:t('panel.trial')},
    activity:[],
  };
  const answered=x=>Math.max(0, Number(x.total||0) - Number(x.skipped||0));
  const sorted=records.filter(x=>Number.isFinite(Date.parse(x.finishedAt))).slice().sort((a,b)=>Date.parse(b.finishedAt)-Date.parse(a.finishedAt)),latest=sorted[0];
  const today=goals.length && goals.every(x=>Number.isFinite(x.completed))
    ? goals.reduce((n,x)=>n+x.completed,0)
    : sorted.filter(x=>new Date(x.finishedAt).toDateString()===new Date(now).toDateString()).reduce((n,x)=>n+answered(x),0);
  const learnState=latest?'ready':learningStatus.status==='failed'?'error':learningStatus.status==='syncing'?'loading':'empty';
  const learnStatus=learningStatus.status==='failed'?t('panel.incomplete'):learningStatus.status==='syncing'?t('ledger.syncing'):online?t('panel.record'):t('panel.offline');
  const goalText=goals.map(x=>{
    const progress=x.configured===false ? t('home.noGoal',{count:x.completed}) : x.scheduled===false ? t('home.restDay',{count:x.completed}) :
      t('planner.ratio',{total:x.completed,goal:x.goal})+(x.complete?t('panel.complete'):'');
    return `${language(x.language)} ${progress}${x.due ? t('panel.numberDue',{count:x.due}) : ""}`;
  }).join(" · ");
  const finState=financeKnown?'ready':online?'loading':'error',finValue=value=>financeKnown?money(value):online?t('home.unread'):t('home.unavailable');
  const finStatus=financeKnown?(online?t('panel.overview'):t('panel.cached')):(online?t('panel.open'):t('panel.reconnect'));
  const recent=tools.recent||[],favorites=tools.favorites||[],toolState=toolsReady?'empty':online?'loading':'error';
  const edits = (workflow.recent || []).filter(x => Number.isFinite(Date.parse(x.updated_at))).slice(0,3)
    .map(x => ({id:"workflow:"+x.id, at:x.updated_at, label:t('panel.latestEdit')+x.name, path:"/tools/workflows"}));
  const activity=[...edits,...sorted.slice(0,3).map(x=>({id:'learning:'+x.id,at:x.finishedAt,label:t('panel.practice',{count:answered(x),language:language(x.language)}),path:'learning'})),...recent.slice(0,3).filter(x=>Number.isFinite(Date.parse(x.used_at))).map(x=>({id:'tool:'+x.tool_id,at:x.used_at,label:t('panel.used',{tool:x.name||x.tool_id}),path:'/tools/'+encodeURIComponent(x.tool_id)}))].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).slice(0,4);
  const latestWorkflow=workflow.recent?.[0];
  const transferCount=Number.isFinite(Number(transfer.count))?Number(transfer.count):null;
  const transferKnown=Boolean(transfer.known)&&transferCount!==null;
  const transferAllowed=transfer.allowed!==false;
  const transferState=!transferAllowed?'restricted':transferKnown?(transferCount>0?'ready':'empty'):(online?'loading':'error');
  const transferValue=!transferAllowed?t('panel.card_restricted'):transferKnown?t('home.filesCount',{count:transferCount}):(online?t('home.unread'):t('panel.network'));
  const transferDetail=transfer.detail||(!transferAllowed?t('panel.upgrade'):transferKnown?(transferCount>0?t('panel.fileCount',{count:transferCount}):t('panel.noTransfers')):(online?t('panel.quota'):t('panel.files')));
  const memberName=membership.name||t('panel.noPlan');
  const memberExpiry=membership.expiry||t('panel.card_expiry');
  const pendingNotifications=notifications.pendingCount;
  return {
    demo:false,
    learning:{modes:{latest:{...item(t('panel.record'),latest?language(latest.language):learnState==='loading'?t('home.fetching'):learnState==='error'?t('home.unavailable'):t('home.noRecords'),latest?t('panel.correct',{count:answered(latest),rate:formatNumber(latest.accuracy/100,{style:'percent',maximumFractionDigits:2})}):t('panel.results'),learnStatus,learnState),hideStatus:online && !['failed','syncing'].includes(learningStatus.status)},today:item(t('panel.today'),t('home.questions',{count:today}),goalText,learnStatus,learnState),streak:item(t('panel.streak'),t('home.days',{count:streak}),t('panel.streakHint'),learnStatus,learnState),wrong:item(t('panel.wrong'),t('home.errors',{count:wrongCount}),t('panel.continue'),learnStatus,learnState)},extra:goalText},
    finance:{modes:{balance:item(t('home.monthLedger'),finValue(finance.balance_minor),t('panel.net'),finStatus,finState),income:item(t('ledger.income'),finValue(finance.income_minor),t('panel.incomeTotal'),finStatus,finState),expense:item(t('ledger.expenses'),finValue(finance.expense_minor),t('panel.expenseTotal'),finStatus,finState)},extra:financeKnown?`${t('panel.entries',{count:finance.count||0})} · ${finance.last_sync_at?t('panel.lastSync')+time(finance.last_sync_at):t('panel.card_pending')}`:t('panel.card_summary')},
    tools:{modes:{recent:{...item(t('panel.latestTool'),recent[0]?.name||(toolsReady?t('home.noRecent'):online?t('home.fetching'):t('home.unavailable')),recent[0]?.used_at?time(recent[0].used_at):t('home.toolsHint'),recent.length?t('panel.fav',{count:favorites.length}):t('nav.tools'),recent.length?'ready':toolState),hideStatus:!recent.length},favorites:item(t('panel.favoriteTools'),favorites[0]?.name||(toolsReady?t('panel.noSaved'):t('home.unread')),t('panel.fav',{count:favorites.length}),t('nav.tools'),favorites.length?'ready':toolState),workflow:item(t('panel.workflow'),latestWorkflow?.name||(workflow.known?t('panel.noWorkflows'):t('home.unread')),latestWorkflow?t('panel.edited')+' '+time(latestWorkflow.updated_at):t('panel.load'),t('nav.tools'),latestWorkflow?'ready':workflow.known?'empty':'loading')},extra:t('home.toolsStats',{favorites:favorites.length,recent:recent.length}),continuePath:recent[0]?'/tools/'+encodeURIComponent(recent[0].tool_id):''},
    transfer:{value:transferValue,detail:transferDetail,status:!transferAllowed?t('panel.access'):(transferKnown?(online?t('home.quota'):t('home.disconnected')):(online?t('home.unread'):t('home.disconnected'))),state:transferState,count:transferCount},
    account:{memberName,memberExpiry,entitlementsSummary:membership.entitlements||t('panel.basic'),status:online?t('home.online'):t('home.disconnected'),state:online?'ready':'error',username:account.username||'',pendingNotifications:pendingNotifications??null},
    activity,
  };
}

// Only the authenticated, read-only projection can supply monetary values.
// Currency totals are separate, even when two currencies use the same symbol.
export function projectDashboardCards({ data, status, masked, queued, localChanges, time, money, now = Date.now() }) {
  const labels = { loading:t('home.loading'), offline:t('home.offline'), unavailable:t('home.missing'), restricted:t('home.restricted'), hidden:"" };
  const missing = id => {
    const reason = data?.[id]?.status || status;
    return { state:reason === "loading" || reason === "restricted" ? reason : "error",
      status:labels[reason] ?? labels.unavailable, value:labels[reason] ?? labels.unavailable, detail:"", extra:"" };
  };
  const f = data?.finance;
  const modes = {};
  const fields = {balance:t('panel.card_balance'),income:t('search.income'),expense:t('search.expense')};
  const valid = f?.status === "ok" && Number.isSafeInteger(f.count) && f.count >= 0;
  const rows = valid && !masked ? f.by_currency : null;
  const readable = rows?.length && rows.every(row => ["balance","income","expense","refund"].every(k => Number.isSafeInteger(row[k+"_minor"])));
  const amount = (row,key) => row.currency + " " + money(row[key+"_minor"],row.currency);
  for (const [key,label] of Object.entries(fields)) {
    const model = missing("finance");
    if (valid) {
      model.state = f.count ? "ready" : "empty";
      model.status = localChanges ? t('panel.changes',{count:localChanges}) : t('home.cloudLedger');
      model.value = !f.count ? t('home.emptyLedger') : masked ? t('home.private') :
        readable ? rows.map(row => amount(row,key)).join(" · ") :
        f.review_count === f.count ? t('home.review') : t('home.missing');
      model.detail = key === "balance" && readable ? rows.map(row =>
        row.currency + '  ' + t('search.income')+' ' + money(row.income_minor,row.currency) + ' · '+t('search.expense')+' ' + money(row.expense_minor,row.currency) +
        (row.refund_minor ? ' · '+t('search.refund')+' ' + money(row.refund_minor,row.currency) : "")).join("\n") : t('panel.month',{label});
    }
    modes[key] = { ...model, hideDetail:valid && key === "balance" && !readable, label:t('panel.month',{label}) };
  }
  const recent = valid ? f.recent?.[0] : null;
  const review = valid ? [t('finance.entries',{count:f.count}), f.review_count ? t('view.excluded',{count:f.review_count}) : "",
      f.pending_count == null ? t('view.unknown') : t('view.review',{count:f.pending_count})].filter(Boolean).join(" · ") : "";
  const transaction = recent && !masked && Number.isSafeInteger(recent.amount_minor)
    ? t('panel.latestTransaction',{label:({income:t('search.income'),expense:t('search.expense'),refund:t('search.refund')}[recent.direction] || t('panel.transaction'))}) + " " +
      amount(recent,"amount") + " · " + time(recent.occurred_at_ms) : "";
  const finance = { modes, extra:[review, transaction].filter(Boolean).join("\n") };
  const m = data?.messages;
  const messages = m?.status === "ok" ? {
    state:m.unread_count ? "ready" : "empty", status:t('home.countOnly'),
    value:m.unread_count ? t('view.unread',{count:m.unread_count}) : t('home.noUnread'),
    detail:[m.important_count && t('view.important',{count:m.important_count}),m.security_count && t('view.security',{count:m.security_count}),
      m.sync_count && t('view.sync',{count:m.sync_count})].filter(Boolean).join(" · "),
  } : missing("messages");
  const c = data?.clipboard;
  const clips = c?.status === "ok" ? c.recent.filter(entry => Date.parse(entry.expires_at) > now) : [];
  const head = clips[0];
  const type = { text:t('search.text'), link:t('search.link'), image:t('search.image') };
  const platform = { web:t('panel.web'), pwa:"PWA", android_app:"Android", android:"Android" };
  const clipboard = c?.status === "ok" ? {
    state:head ? "ready" : "empty", status:t('home.hiddenContent'),
    value:head ? (type[head.item_type] || t('panel.clip')) + " · " + (platform[head.source_platform] || t('panel.device')) : t('home.noClips'),
    detail:head ? time(head.created_at) + (head.pending_receive ? t('panel.awaiting') : "") : "",
    extra:c.last_sync_at ? t('panel.synced') + time(c.last_sync_at) : t('home.noSync'),
  } : missing("clipboard");
  if (queued && (c?.status === "ok" || status === "offline")) clipboard.extra = t('panel.sending',{count:queued});
  return { finance, messages, clipboard, account:missing("account") };
}
