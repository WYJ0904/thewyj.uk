import { t } from './i18n.js?release=20261212-aeris-task45-local';
/** Pure presentation of the existing dashboard owners; never fetches or persists. */
export function projectHomeWidgets({ demo=false, records=[], wrongCount=0, streak=0, goals=[], finance={}, financeKnown=false, tools={}, toolsReady=true, workflow={}, transfer={}, membership={}, account={}, notifications={}, online=true, learningStatus={}, money=String, language=String, time=String, now=new Date() }={}) {
  const item=(label,value,detail,status,state='ready',extra='')=>({label,value,detail,status,state,extra});
  if(demo)return {
    demo:true,
    learning:{modes:{latest:item('学习记录','日语','6 题 · 正确率 83%','学习演示'),today:item('今日进度','12 / 20 题','日语练习','学习演示'),streak:item('连续学习','3 天','学习进度演示','学习演示'),wrong:item('错题数量','5 个','复习进度演示','学习演示')},extra:'演示内容不会写入账户。'},
    finance:{modes:{balance:item('本月账本','¥ 3,284.60','本月收支余额','账本演示'),income:item('本月收入','¥ 8,520.00','本月收入合计','账本演示'),expense:item('本月支出','¥ 5,235.40','本月支出合计','账本演示')},extra:'演示账本，不是账户数据。'},
    tools:{modes:{recent:item('最近工具','JSON 格式化','仅在浏览器处理','工具演示'),favorites:item('收藏工具','2 项收藏','工具偏好演示','工具演示'),workflow:item('最近工作流','文本清理','工具流程演示','工具演示')},extra:'试用不保存到正式账户。'},
    activity:[],
  };
  const answered=x=>Math.max(0, Number(x.total||0) - Number(x.skipped||0));
  const sorted=records.filter(x=>Number.isFinite(Date.parse(x.finishedAt))).slice().sort((a,b)=>Date.parse(b.finishedAt)-Date.parse(a.finishedAt)),latest=sorted[0];
  const today=goals.length && goals.every(x=>Number.isFinite(x.completed))
    ? goals.reduce((n,x)=>n+x.completed,0)
    : sorted.filter(x=>new Date(x.finishedAt).toDateString()===new Date(now).toDateString()).reduce((n,x)=>n+answered(x),0);
  const learnState=latest?'ready':learningStatus.status==='failed'?'error':learningStatus.status==='syncing'?'loading':'empty';
  const learnStatus=learningStatus.status==='failed'?'同步未完成 · 本机记录保留':learningStatus.status==='syncing'?'同步中':online?'学习记录':'离线 · 本机记录';
  const goalText=goals.map(x=>{
    const progress=x.configured===false ? t('home.noGoal',{count:x.completed}) : x.scheduled===false ? t('home.restDay',{count:x.completed}) :
      `${x.completed} / ${x.goal} 题${x.complete ? "，已达标" : ""}`;
    return `${language(x.language)} ${progress}${x.due ? "，到期 "+x.due+" 题" : ""}`;
  }).join(" · ");
  const finState=financeKnown?'ready':online?'loading':'error',finValue=value=>financeKnown?money(value):online?t('home.unread'):t('home.unavailable');
  const finStatus=financeKnown?(online?'账户账本摘要':'离线 · 缓存摘要'):(online?'打开账本读取':'联网后打开账本重试');
  const recent=tools.recent||[],favorites=tools.favorites||[],toolState=toolsReady?'empty':online?'loading':'error';
  const edits = (workflow.recent || []).filter(x => Number.isFinite(Date.parse(x.updated_at))).slice(0,3)
    .map(x => ({id:"workflow:"+x.id, at:x.updated_at, label:"编辑工作流 · "+x.name, path:"/tools/workflows"}));
  const activity=[...edits,...sorted.slice(0,3).map(x=>({id:'learning:'+x.id,at:x.finishedAt,label:`作答了 ${answered(x)} 道${language(x.language)}练习题`,path:'learning'})),...recent.slice(0,3).filter(x=>Number.isFinite(Date.parse(x.used_at))).map(x=>({id:'tool:'+x.tool_id,at:x.used_at,label:`使用了${x.name||x.tool_id}`,path:'/tools/'+encodeURIComponent(x.tool_id)}))].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).slice(0,4);
  const latestWorkflow=workflow.recent?.[0];
  const transferCount=Number.isFinite(Number(transfer.count))?Number(transfer.count):null;
  const transferKnown=Boolean(transfer.known)&&transferCount!==null;
  const transferAllowed=transfer.allowed!==false;
  const transferState=!transferAllowed?'restricted':transferKnown?(transferCount>0?'ready':'empty'):(online?'loading':'error');
  const transferValue=!transferAllowed?'会员权限受限':transferKnown?t('home.filesCount',{count:transferCount}):(online?t('home.unread'):'网络离线');
  const transferDetail=transfer.detail||(!transferAllowed?'开通包含文件传输的会员后可管理上传与受控分享。':transferKnown?(transferCount>0?`当前账户共有 ${transferCount} 个传输记录`:'暂无文件传输记录'):(online?'打开文件传输读取账户配额与清单':'联网后可读取文件记录'));
  const memberName=membership.name||'未开通会员';
  const memberExpiry=membership.expiry||'尚未开通或按次使用';
  const pendingNotifications=notifications.pendingCount;
  return {
    demo:false,
    learning:{modes:{latest:{...item('学习记录',latest?language(latest.language):learnState==='loading'?t('home.fetching'):learnState==='error'?t('home.unavailable'):t('home.noRecords'),latest?`${answered(latest)} 题 · 正确率 ${latest.accuracy}%`:'完成测试后显示进度',learnStatus,learnState),hideStatus:online && !['failed','syncing'].includes(learningStatus.status)},today:item('今日进度',t('home.questions',{count:today}),goalText,learnStatus,learnState),streak:item('连续学习',t('home.days',{count:streak}),'按已完成学习记录计算',learnStatus,learnState),wrong:item('错题数量',t('home.errors',{count:wrongCount}),'进入学习后复习',learnStatus,learnState)},extra:goalText},
    finance:{modes:{balance:item(t('home.monthLedger'),finValue(finance.balance_minor),'本月收支余额',finStatus,finState),income:item('本月收入',finValue(finance.income_minor),'本月收入合计',finStatus,finState),expense:item('本月支出',finValue(finance.expense_minor),'本月支出合计',finStatus,finState)},extra:financeKnown?`${finance.count||0} 笔记录 · ${finance.last_sync_at?'最近同步 '+time(finance.last_sync_at):'本机修改待同步'}`:'打开账本查看真实收支。'},
    tools:{modes:{recent:{...item('最近工具',recent[0]?.name||(toolsReady?t('home.noRecent'):online?t('home.fetching'):t('home.unavailable')),recent[0]?.used_at?time(recent[0].used_at):t('home.toolsHint'),recent.length?`${favorites.length} 项收藏`:t('nav.tools'),recent.length?'ready':toolState),hideStatus:!recent.length},favorites:item('收藏工具',favorites[0]?.name||(toolsReady?'暂无收藏工具':t('home.unread')),`${favorites.length} 项收藏`,t('nav.tools'),favorites.length?'ready':toolState),workflow:item('最近工作流',latestWorkflow?.name||(workflow.known?'暂无工作流':t('home.unread')),latestWorkflow?'最近编辑 '+time(latestWorkflow.updated_at):'打开工作流后读取',t('nav.tools'),latestWorkflow?'ready':workflow.known?'empty':'loading')},extra:t('home.toolsStats',{favorites:favorites.length,recent:recent.length}),continuePath:recent[0]?'/tools/'+encodeURIComponent(recent[0].tool_id):''},
    transfer:{value:transferValue,detail:transferDetail,status:!transferAllowed?'权限受限':(transferKnown?(online?t('home.quota'):t('home.disconnected')):(online?t('home.unread'):t('home.disconnected'))),state:transferState,count:transferCount},
    account:{memberName,memberExpiry,entitlementsSummary:membership.entitlements||'基础账户能力',status:online?t('home.online'):t('home.disconnected'),state:online?'ready':'error',username:account.username||'',pendingNotifications:pendingNotifications??null},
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
  const fields = {balance:"结余",income:"收入",expense:"支出"};
  const valid = f?.status === "ok" && Number.isSafeInteger(f.count) && f.count >= 0;
  const rows = valid && !masked ? f.by_currency : null;
  const readable = rows?.length && rows.every(row => ["balance","income","expense","refund"].every(k => Number.isSafeInteger(row[k+"_minor"])));
  const amount = (row,key) => row.currency + " " + money(row[key+"_minor"],row.currency);
  for (const [key,label] of Object.entries(fields)) {
    const model = missing("finance");
    if (valid) {
      model.state = f.count ? "ready" : "empty";
      model.status = localChanges ? localChanges + " 项本机修改待同步" : t('home.cloudLedger');
      model.value = !f.count ? t('home.emptyLedger') : masked ? t('home.private') :
        readable ? rows.map(row => amount(row,key)).join(" · ") :
        f.review_count === f.count ? t('home.review') : t('home.missing');
      model.detail = key === "balance" && readable ? rows.map(row =>
        row.currency + "  收入 " + money(row.income_minor,row.currency) + " · 支出 " + money(row.expense_minor,row.currency) +
        (row.refund_minor ? " · 退款 " + money(row.refund_minor,row.currency) : "")).join("\n") : "本月" + label;
    }
    modes[key] = { ...model, hideDetail:valid && key === "balance" && !readable, label:"本月" + label };
  }
  const recent = valid ? f.recent?.[0] : null;
  const review = valid ? [t('finance.entries',{count:f.count}), f.review_count ? t('view.excluded',{count:f.review_count}) : "",
      f.pending_count == null ? t('view.unknown') : t('view.review',{count:f.pending_count})].filter(Boolean).join(" · ") : "";
  const transaction = recent && !masked && Number.isSafeInteger(recent.amount_minor)
    ? "最近" + ({income:"收入",expense:"支出",refund:"退款"}[recent.direction] || "交易") + " " +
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
  const type = { text:"文本", link:"链接", image:"图片" };
  const platform = { web:"网页", pwa:"PWA", android_app:"Android", android:"Android" };
  const clipboard = c?.status === "ok" ? {
    state:head ? "ready" : "empty", status:t('home.hiddenContent'),
    value:head ? (type[head.item_type] || "剪贴板记录") + " · " + (platform[head.source_platform] || "其他设备") : t('home.noClips'),
    detail:head ? time(head.created_at) + (head.pending_receive ? " · 待接收" : "") : "",
    extra:c.last_sync_at ? "上次同步 " + time(c.last_sync_at) : t('home.noSync'),
  } : missing("clipboard");
  if (queued && (c?.status === "ok" || status === "offline")) clipboard.extra = queued + " 项待发送";
  return { finance, messages, clipboard, account:missing("account") };
}
