import { translate, formatDateTime } from '../core/locale.js?release=20261219-aeris-task62-fluid-navigation';
import { t as commonText } from '../core/i18n.js?release=20261219-aeris-task62-fluid-navigation';
export const automationCopy = {
  'wait': ["等待执行","Queued","実行待ち"],
  'run': ["正在执行","Running","実行中"],
  'success': ["执行成功","Completed","実行成功"],
  'pending': ["等待核对","Awaiting review","確認待ち"],
  'skipped': ["已跳过","Skipped","スキップ済み"],
  'failed': ["失败","Failed","失敗"],
  'partial': ["部分完成","Partly completed","一部完了"],
  'cancelled': ["已取消","Cancelled","キャンセル済み"],
  'expired': ["授权失效","Authorization expired","許可が失効しました"],
  'stopped': ["已停止，已发送的提醒仍会保留","Stopped. Sent reminders are kept.","停止しました。送信済みの通知は残ります"],
  'changed': ["来源已变更或不可用","The source changed or is unavailable.","元データが変更されたか、利用できません"],
  'rights': ["请检查账户权益并重新授权","Check account access and authorize again.","アカウント権限を確認し、再度許可してください"],
  'delivery': ["投递中断，请核对回执后重试","Delivery interrupted. Check receipts before retrying.","配信が中断しました。受信状況を確認して再試行してください"],
  'guard': ["投递条件发生变化，请检查权限和来源","Delivery conditions changed. Check permissions and the source.","配信条件が変わりました。権限と元データを確認してください"],
  'decode': ["文本解码","Decode text","テキストをデコード"],
  'remove': ["去空行","Remove blank lines","空行を削除"],
  'dedupe': ["去重","Remove duplicates","重複を削除"],
  'sort': ["排序","Sort","並べ替え"],
  'csv': ["CSV 转 JSON","CSV to JSON","CSV から JSON へ"],
  'json': ["JSON 转 CSV","JSON to CSV","JSON から CSV へ"],
  'split': ["文本分割","Split text","テキストを分割"],
  'resize': ["调整尺寸","Resize","サイズ変更"],
  'format': ["图片格式","Image format","画像形式"],
  'watermark': ["水印（请重新填写）","Watermark (re-enter)","透かし（再入力が必要）"],
  'exif': ["清除 EXIF","Remove EXIF","EXIF を削除"],
  'zip': ["打包 ZIP","Create ZIP","ZIP にまとめる"],
  'readMessage': ["读取站内消息类别","Read in-app message categories","サイト内メッセージの種類を読み取ります"],
  'readTitle': ["和标题"," and titles","（タイトルを含む）"],
  'readLedger': ["读取财务记录的收支方向、金额、币种、来源与分类","Read the direction, amount, currency, source and category of ledger entries","家計簿の入出金区分、金額、通貨、記帳元、カテゴリを読み取ります"],
  'cloudTemplate': ["自动化模板 · 云端运行","Automation template · Runs in the cloud","自動化テンプレート・クラウドで実行"],
  'permission': ["需要工具箱、云端保存权限。","Requires toolbox and cloud storage access. ","ツールとクラウド保存の権限が必要です。"],
  'grant': ["，发送站内消息。填写缺失参数并授权后才能运行。"," and send in-app messages. Enter missing parameters and authorize before running.","。サイト内メッセージを送信します。不足するパラメータを入力し、許可してから実行してください。"],
  'invalid': ["无效模板","Invalid template","無効なテンプレート"],
  'local': ["手动模板 · 仅本机运行","Manual template · This device only","手動テンプレート・端末内でのみ実行"],
  'localHint': ["需工具箱权限和本机输入，文件不会上传。","Requires toolbox access and local input. Files aren’t uploaded.","ツールの権限と端末での入力が必要です。ファイルはアップロードされません。"],
  'account': ["账户已切换","Account changed","アカウントが切り替わりました"],
  'page': ["页面已切换","Page changed","ページが切り替わりました"],
  'enabled': ["已启用 v","Active v","有効 v"],
  'paused': ["已暂停","Paused","一時停止中"],
  'disabled': ["未启用","Inactive","無効"],
  'cloud': ["云端自动化 · ","Cloud automation · ","クラウド自動処理・"],
  'dirty': ["未保存","Unsaved","未保存"],
  'saved': ["已保存 v","Saved v","保存済み v"],
  'test': ["模拟测试","Simulate","シミュレーション"],
  'store': ["存为模板","Save as template","テンプレートとして保存"],
  'log': ["运行记录","Run history","実行履歴"],
  'save': ["保存版本","Save version","バージョンを保存"],
  'revoke': ["暂停并撤权","Pause and revoke access","停止して許可を取り消す"],
  'enable': ["授权启用","Authorize and enable","許可して有効化"],
  'action': ["＋ 添加动作","+ Add action","＋ アクションを追加"],
  'when': ["当","When","きっかけ"],
  'condition': ["如果","If","条件"],
  'event': ["触发事件","Trigger","トリガー"],
  'inboxHint': ["仅站内消息，不读取设备通知","In-app messages only. Device notifications aren’t read.","サイト内メッセージのみ。端末の通知は読み取りません"],
  'ledgerHint': ["仅已保存的账本记录","Saved ledger entries only","保存済みの記録のみ"],
  'mode': ["匹配方式","Match","条件の一致"],
  'all': ["全部满足","All conditions","すべて満たす"],
  'any': ["任一满足","Any condition","いずれかを満たす"],
  'add': ["＋ 添加条件","+ Add condition","＋ 条件を追加"],
  'yes': ["执行","Then","実行"],
  'no': ["否则","Otherwise","それ以外"],
  'defaultName': ["未命名自动化","Untitled automation","無題の自動処理"],
  'running': ["运行中 v","Running v","実行中 v"],
  'version': [" · 保存 v"," · Saved v","・保存済み v"],
  'manual': ["手动 · 本机处理","Manual · On device","手動・端末内で処理"],
  'auto': ["自动化 · ","Automation · ","自動化・"],
  'edit': ["编辑","Edit","編集"],
  'preview': ["查看模板","View template","テンプレートを表示"],
  'use': ["使用","Use","使用"],
  'flows': ["自动化","Automations","自動処理"],
  'templates': ["私人模板","Private templates","非公開テンプレート"],
  'empty': ["还没有匹配的自动化。可从一条站内提醒开始。","No matching automations. Try starting with an in-app reminder.","該当する自動処理はありません。まずはサイト内リマインダーから始められます。"],
  'code': ["输入分享码","Enter share code","共有コードを入力"],
  'private': ["在编辑器中将流程存为模板，仅自己可见。","Save workflows as templates in the editor. Only you can see them.","編集画面でワークフローをテンプレートとして保存できます。自分にのみ表示されます。"],
  'fetch': ["正在获取自动化与私人模板…","Loading automations and private templates…","自動処理と非公開テンプレートを読み込み中…"],
  'settings': ["设置条件","Set condition","条件を設定"],
  'field': ["比较字段","Field","比較する項目"],
  'drop': ["移除条件","Remove condition","条件を削除"],
  'op': ["判断","Operator","判定"],
  'currency': ["币种","Currency","通貨"],
  'value': ["请输入","Enter a value","値を入力"],
  'activate': ["启用 v","Enable v","有効化 v"],
  'notice': ["。允许后台发送站内消息，核对建议由你确认，不会改账。",". Allow background in-app messages. You decide whether to accept suggestions. No ledger entries will be changed.","。バックグラウンドでサイト内メッセージの送信を許可します。提案はご自身で確認してください。家計簿は変更されません。"],
  'schedule': ["约每 15 分钟检查一次，不调用付费 AI。暂停即可撤权，已发送的消息会保留。","Checks about every 15 minutes without paid AI. Pausing revokes access. Messages already sent are kept.","約15分ごとに確認します。有料 AI は使いません。一時停止で許可が取り消され、送信済みのメッセージは残ります。"],
  'agree': ["同意并启用","Agree and enable","同意して有効化"],
  'dry': ["仅计算分支，不发送消息或创建交易。","Simulates branching only. No messages are sent or transactions created.","分岐の判定のみ行います。送信や取引の作成はありません。"],
  'branch': ["测试分支","Test branch","分岐をテスト"],
  'savePrivate': ["保存私人模板","Save private template","非公開テンプレートを保存"],
  'name': ["私人名称","Private name","自分用の名前"],
  'onlyMe': ["仅自己可见","Only visible to you","自分のみ"],
  'saveHint': ["保留步骤、选项及分支。金额、时段、自由文本与授权需要重新填写。","Steps, options and branches are kept. Enter amounts, time ranges and free text again and renew permissions.","ステップ、選択肢、分岐を保持します。金額、時間帯、自由記述は再入力し、権限を再設定してください。"],
  'saveTemplate': ["保存模板","Save template","テンプレートを保存"],
  'until': ["有效至 ","Valid until ","有効期限："],
  'inactive': ["已失效","Expired","無効"],
  'shareLink': ["链接与二维码","Link and QR code","リンクと QR コード"],
  'sharePreview': ["分享预览","Share preview","共有プレビュー"],
  'shareHint': ["只分享上方结构，隐藏私人名称、说明和授权。到期或撤销后，已导入的副本仍可用。最多读取 100 次。","Only the structure above is shared. Private names, descriptions and permissions stay hidden. Imported copies remain usable after expiry or revocation. Limit: 100 views.","上記の構成だけを共有します。自分用の名前、説明、権限は非公開です。期限切れや取り消し後も取り込み済みのコピーは利用できます。閲覧は最大100回です。"],
  'modify': ["修改","Edit","編集"],
  'share': ["分享工作流模板","Share workflow template","ワークフローテンプレートを共有"],
  'shareCode': ["分享码","Share code","共有コード"],
  'revokeLink': ["撤销分享","Revoke share","共有を取り消す"],
  'import': ["导入私人模板","Import private template","非公開テンプレートを読み込む"],
  'linkOrCode': ["分享码或链接","Share code or link","共有コードまたはリンク"],
  'paste': ["粘贴分享码","Paste share code","共有コードを貼り付け"],
  'importHint': ["导入会占用一次读取。不会自动运行或继承权限。","Importing counts as one view. It won’t run automatically or inherit permissions.","読み込みで閲覧回数を1回分消費します。自動実行や権限の引き継ぎはありません。"],
  'previewDraft': ["预览草稿","Preview draft","下書きをプレビュー"],
  'inactiveDraft': ["导入未启用的草稿","Import as inactive draft","無効な下書きとして読み込む"],
  'create': ["创建草稿","Create draft","下書きを作成"],
  'delivered': ["已送达 {time}","Delivered {time}","送信済み {time}"],
  'skippedRun': ["未执行","Not run","未実行"],
  'unknown': ["未判断","Not evaluated","未判定"],
  'retry': ["重试未完成步骤","Retry unfinished steps","未完了のステップを再試行"],
  'stop': ["停止后续步骤","Stop remaining steps","残りのステップを停止"],
  'verify': ["前往账本核对","Review in ledger","家計簿で確認"],
  'history': ["运行记录 · ","Run history · ","実行履歴・"],
  'recent': ["最近 30 天 · 每次显示 20 条","Last 30 days · 20 per page","過去30日間・20件ずつ表示"],
  'versions': ["已保存版本","Saved versions","保存済みバージョン"],
  'noRuns': ["暂无运行","No runs yet","実行履歴なし"],
  'earlier': ["更早记录","Earlier runs","以前の履歴"],
  'load': ["载入草稿","Load draft","下書きを読み込む"],
  'removeLast': ["最后一条条件移除后，也会移除“否则”分支。继续吗？","Removing the last condition also removes the Otherwise branch. Continue?","最後の条件を削除すると「それ以外」の分岐も削除されます。続行しますか？"],
  'insert': ["添加动作","Add action","アクションを追加"],
  'simulation': ["模拟结果 · ","Simulation · ","シミュレーション結果・"],
  'deleteFlow': ["删除此自动化、授权和运行记录？已发送的提醒会保留。","Delete this automation, its authorization and run history? Sent reminders will remain.","自動処理、許可、実行履歴を削除しますか？送信済みの通知は残ります。"],
  'stored': ["已保存到私人模板","Saved to private templates","非公開テンプレートに保存しました"],
  'deleteTemplate': ["删除私人模板并撤销相关链接？","Delete the private template and revoke its links?","非公開テンプレートを削除して関連リンクを取り消しますか？"],
  'copied': ["已复制链接","Link copied","リンクをコピーしました"],
  'revoked': ["已撤销分享","Share revoked","共有を取り消しました"],
  'reset': ["切换来源会重置条件和动作，继续吗？","Changing the source resets conditions and actions. Continue?","対象を変更すると条件とアクションがリセットされます。続行しますか？"],
  'views': ["已读 {count} 次","Views: {count}","閲覧回数：{count}回"],
  'duplicate': [" 副本"," copy"," のコピー"],
};
const ui = (id, params) => id.startsWith('automation.')
  ? translate(automationCopy, id.slice(11), params) : commonText(id,params);
import {triggers,fields,choices,operators,actions,available,operations,validateRule as validate,evaluate,describe,summary} from './workflow-rule.js?release=20261219-aeris-task62-fluid-navigation';


const labels={get waiting(){return ui('automation.wait')},get running(){return ui('automation.run')},get success(){return ui('automation.success')},get confirmation(){return ui('automation.pending')},get skipped(){return ui('automation.skipped')},
  get failed(){return ui('automation.failed')},get partial(){return ui('automation.partial')},get cancelled(){return ui('automation.cancelled')},get expired(){return ui('automation.expired')}};
const errors={get stopped(){return ui('automation.stopped')},get changed(){return ui('automation.changed')},get rights(){return ui('automation.rights')},
  get delivery(){return ui('automation.delivery')},get guard(){return ui('automation.guard')}};
const tools={get 'text-encoding'(){return ui('automation.decode')},get 'remove-empty-lines'(){return ui('automation.remove')},get 'dedupe-lines'(){return ui('automation.dedupe')},get 'sort-lines'(){return ui('automation.sort')},
  get 'csv-json'(){return ui('automation.csv')},get 'json-csv'(){return ui('automation.json')},get 'text-split'(){return ui('automation.split')},get 'image-resize'(){return ui('automation.resize')},
  get 'image-format'(){return ui('automation.format')},get 'text-watermark'(){return ui('automation.watermark')},get 'exif-remove'(){return ui('automation.exif')},get 'files-zip'(){return ui('automation.zip')}};
const when=value=>formatDateTime(new Date(value),{dateStyle:'short',timeStyle:'medium',hour12:false});
const access=rule=>rule.trigger==='inbox'?ui('automation.readMessage')+(rule.conditions.some(c=>c.field==='title')?ui('automation.readTitle'):'')
  :ui('automation.readLedger');
export function templateSummary(def) {
  if (def.schema_version===2) {
    validate(def,true);
    return ui('automation.cloudTemplate')+'\n'+summary(def)+'\n'+ui('automation.permission')+access(def)+ui('automation.grant');
  }
  if (def.schema_version!==1 || !Array.isArray(def.steps) || def.steps.length>20 || !def.steps.every(s=>Object.hasOwn(tools,s.tool_id))) throw Error(ui('automation.invalid'));
  return ui('automation.local')+'\n'+def.steps.map(s=>tools[s.tool_id]).join(' → ')+'\n'+ui('automation.localHint');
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
    if (owner && user!==owner) throw Error(ui('automation.account'));
    const result=await api({op,user,...data});
    if (serial!==epoch || user!==accountId()) throw Error(ui('automation.page'));
    return result;
  }
  function modal(title,body,footer='') {
    dialog.innerHTML=`<header><h2 id="waTitle">${esc(title)}</h2>${btn('close',ui('common.close'))}</header>
      <div class="wa-content">${body}</div><p id="waMessage" role="status"></p>${footer?'<footer>'+footer+'</footer>':''}`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
  }
  function status() {
    return draft.active?ui('automation.enabled')+draft.active:draft.latest?ui('automation.paused'):ui('automation.disabled');
  }
  function updateBar() {
    const saved=draft.latest&&!dirty;
    $('workflowCanvasSummary').textContent=ui('automation.cloud')+status();
    setSaveMessage(dirty?ui('automation.dirty'):ui('automation.saved')+draft.latest);
    $('automationActions').innerHTML=btn('test',ui('automation.test'))+btn('store',ui('automation.store'))+
      (draft.latest?btn('history',ui('automation.log')):'')+btn('save',ui('automation.save'))+
      (draft.active?btn('pause',ui('automation.revoke')):'')+(saved&&draft.active!==draft.latest?btn('consent',ui('automation.enable'),true):'');
  }
  function render() {
    space.dataset.automation='true';
    $('workflowEmptyState').classList.add('hidden');
    $('workflowEditorBody').classList.remove('hidden');
    $('workflowNameInput').value=draft.name;
    updateBar();
    const r=draft.rule;
    const path=(branch,title)=>`<section class="wa-node" data-path="${branch}"><strong>${title}</strong>
      ${r[branch].map((a,i)=>`<div class="wa-step"><span>${i+1} · ${actions[a]}</span>${btn('remove:'+branch+':'+i,ui('clip.remove'))}</div>`).join('')}
      ${r[branch].length<4?btn('add:'+branch,ui('automation.action')):''}</section>`;
    graph.innerHTML=`<section class="wa-node"><strong>${esc(ui('automation.when'))}</strong>${select('waTrigger',ui('automation.event'),triggers,r.trigger)}
        <small>${r.trigger==='inbox'?ui('automation.inboxHint'):ui('automation.ledgerHint')}</small></section>
      <section class="wa-node"><strong>${esc(ui('automation.condition'))}</strong>${select('waMode',ui('automation.mode'),{all:ui('automation.all'),any:ui('automation.any')},r.mode)}
        ${r.conditions.map((c,i)=>btn('condition:'+i,esc(describe(c)))).join('')}
        ${r.conditions.length<8?btn('condition:new',ui('automation.add')):''}</section>
      <div class="wa-branches">${path('yes',ui('automation.yes'))}${r.conditions.length?path('no',ui('automation.no')):''}</div>`;
    requestAnimationFrame(()=>{ if (draft) fit(); });
  }
  function open(flow) {
    draft=structuredClone(flow);
    dirty=!flow.latest;
    setViewMode('editor',{closeRunner:true});
    $('workflowNameInput').focus({preventScroll:true});
  }
  function create(rule={schema_version:2,trigger:'inbox',mode:'all',conditions:[],yes:['notice'],no:[]},name=ui('automation.defaultName')) {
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
      const detail=isFlow?(active?ui('automation.running')+active:ui('automation.paused'))+' · '+triggers[rule.trigger]+ui('automation.version')+latest:
        definition.schema_version===1?ui('automation.manual'):ui('automation.auto')+triggers[definition.trigger];
      return `<div class="wa-row"><div><strong>${esc(name)}</strong><small>${detail}</small></div>
        ${isFlow?btn('open:'+i,ui('automation.edit'))+btn('runs:'+i,ui('automation.log'))+(active?btn('pause:'+i,ui('automation.revoke')):'')+btn('delete:'+i,ui('common.delete')):
          btn('view:'+i,ui('automation.preview'))+btn('use:'+i,ui('automation.use'))}</div>`;
    }).join('');
    cloud.innerHTML=`<div class="wf-section-bar"><h2>${esc(ui('automation.flows'))}</h2>${btn('refresh',ui('common.refresh'))}</div>
      ${rows(flows,true)||`<p>${esc(ui('automation.empty'))}</p>`}
      <div class="wf-section-bar"><h2>${esc(ui('automation.templates'))}</h2>${btn('code',ui('automation.code'))}</div>
      ${rows(templates,false)||`<p>${esc(ui('automation.private'))}</p>`}`;
  }
  async function refresh() {
    if (owner && owner!==accountId()) reset();
    owner=accountId();
    cloud.innerHTML=`<p role="status">${esc(ui('automation.fetch'))}</p>`;
    try {
      ({flows,templates,links}=await request('list'));
      list();
      if (location.hash.startsWith('#template=')) code(location.hash.slice(10));
    } catch (error) {
      cloud.innerHTML='<p>'+esc(error.message)+'</p>'+btn('refresh',ui('common.retry'));
    }
  }
  function change() {dirty=true;render();}
  function condition(index) {
    const r=draft.rule, existing=r.conditions[index];
    const key=existing?.field||available(r.trigger)[0];
    modal(ui('automation.settings'),select('waField',ui('automation.field'),fields,key,available(r.trigger))+'<div id="waParams"></div>',
      (existing?btn('dropCondition:'+index,ui('automation.drop')):'')+btn('apply:'+index,ui('clip.done'),true));
    const params=()=>{
      const f=$('waField').value;
      const c=existing?.field===f?existing:{};
      $('waParams').innerHTML=select('waOp',ui('automation.op'),operators,c.op,operations(f))+
        (f==='amount'?select('waCurrency',ui('automation.currency'),choices.currency,c.currency):'')+
        (choices[f]?select('waValue',fields[f],choices[f],c.value):input('waValue',fields[f],c.value,f==='time'?'09:00-18:00':ui('automation.value')));
    };
    params();$('waField').onchange=params;
  }
  function permission() {
    const r=draft.rule;
    modal(ui('automation.activate')+draft.latest+' · '+draft.name,`<p>${esc(summary(r))}</p><p>${access(r)}${esc(ui('automation.notice'))}</p>
      <p>${esc(ui('automation.schedule'))}</p>`,btn('enable',ui('automation.agree'),true));
  }
  function test() {
    const r=validateRule(draft.rule);
    modal(ui('automation.test'), `<p>${esc(ui('automation.dry'))}</p>`+[...new Set(r.conditions.map(c=>c.field))].map(f=>
      choices[f]?select('sample'+f,fields[f],choices[f]):input('sample'+f,fields[f],f==='time'?'12:00':'')).join('')+
      (r.conditions.some(c=>c.field==='amount')&&!r.conditions.some(c=>c.field==='currency')?select('samplecurrency',ui('automation.currency'),choices.currency):''),btn('simulate',ui('automation.branch'),true));
  }
  function store(definition,name='',description='',id='') {
    editing={definition,id};
    modal(ui('automation.savePrivate'),input('waName',ui('automation.name'),name)+input('waDesc',ui('admin.description'),description,ui('automation.onlyMe'),240)+
      `<p>${esc(ui('automation.saveHint'))}</p>`,btn('template',ui('automation.saveTemplate'),true));
  }
  function view(i) {
    const t=templates[i];
    const shares=links.filter(l=>l.template===t.id).map(l=>{
      const valid=l.state==='active'&&Date.parse(l.expires_at)>Date.now();
      return `<div class="wa-row"><span>${valid?ui('automation.until')+when(l.expires_at):ui('automation.inactive')} · ${esc(ui('automation.views',{count:l.view_count}))}</span>
        ${valid?btn('link:'+l.id,ui('automation.shareLink'))+btn('revoke:'+l.id,ui('automation.revokeLink')):''}</div>`;
    }).join('');
    modal(t.name,`<p>${esc(t.description)}</p><p>${esc(templateSummary(t.definition))}</p>
      <div class="wa-actions">${btn('edit:'+i,ui('automation.modify'))+btn('clone:'+i,ui('common.copy'))+btn('removeTemplate:'+i,ui('common.delete'))+btn('use:'+i,ui('automation.use'),true)}</div>
      <h3>${esc(ui('automation.sharePreview'))}</h3><p>${esc(ui('automation.shareHint'))}</p>
      ${select('waMinutes',ui('transfer.duration'),{60:ui('transfer.hour'),1440:ui('transfer.day'),10080:ui('transfer.week')},'60')}${shares}`,btn('export:'+i,ui('workflow.export'))+btn('share:'+i,ui('transfer.publish'),true));
  }
  const url=id=>location.origin+'/share/workflow/'+id;
  function link(id) {
    modal(ui('automation.share'),input('waURL',ui('search.link'),url(id))+input('waCode',ui('automation.shareCode'),id)+'<div class="wa-qr" id="waQR"></div>',
      btn('copy:'+id,ui('transfer.copy'))+btn('revoke:'+id,ui('automation.revokeLink')));
    showQrCode($('waQR'),url(id));
  }
  function code(value='') {
    modal(ui('automation.import'),input('waCode',ui('automation.linkOrCode'),value,ui('automation.paste'),300)+`<p>${esc(ui('automation.importHint'))}</p>`,btn('import',ui('automation.previewDraft'),true));
  }
  function preview(definition,id) {
    pending={definition,id};
    modal(ui('automation.inactiveDraft'),'<p>'+esc(templateSummary(definition))+'</p>',btn('accept',ui('automation.create'),true));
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
      const steps=run.steps.map((a,i)=>`<li>${actions[a]} · ${i<run.completed?esc(ui('automation.delivered',{time:when(run.receipts[i].at)})):
        i===run.completed?labels[run.status]:ui('automation.skippedRun')}</li>`).join('');
      const retry=run.current_grant && ['delivery','guard'].includes(run.error) && run.attempts<4;
      return `<details><summary>v${run.version} · ${labels[run.status]} · ${when(run.created)}</summary>
        <p>${triggers[run.source]} · ${run.branch==='yes'?ui('automation.yes'):run.branch==='no'?ui('automation.no'):ui('automation.unknown')} ${duration}</p>
        <ol>${steps}</ol>${errors[run.error]?'<p>'+errors[run.error]+'</p>':''}
        ${retry?btn('retry:'+run.id,ui('automation.retry')):''}
        ${['running','waiting'].includes(run.status)?btn('cancel:'+run.id,ui('automation.stop')):''}
        ${run.source!=='inbox'?btn('record:'+run.id,ui('automation.verify')):''}</details>`;
    }).join('');
    modal(ui('automation.history')+draft.name,`<p>${esc(ui('automation.recent'))}</p>${rows||ui('automation.noRuns')}
      ${data.runs.length===20?btn('history:'+data.runs.at(-1).id,ui('automation.earlier')):''}
      <h3>${esc(ui('automation.versions'))}</h3>${versions.map((v,i)=>`<div class="wa-row"><span>v${v.version} · ${when(v.saved_at)}</span>${btn('restore:'+i,ui('automation.load'))}</div>`).join('')}`,btn('history',ui('common.refresh')));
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
        if (r.conditions.length===1 && r.no.length && !confirm(ui('automation.removeLast'))) return;
        r.conditions.splice(Number(i),1);if (!r.conditions.length) r.no=[];
        break;
      case 'add': return modal(ui('automation.insert'),Object.keys(actions).filter(a=>r.trigger!=='inbox'||a!=='suggest')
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
        $('waMessage').textContent=ui('automation.simulation')+(branch==='yes'?ui('automation.yes'):ui('automation.no'))+' · '+(r[branch].map(a=>actions[a]).join(' → ')||ui('study.skip'));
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
        if (!confirm(ui('automation.deleteFlow'))) return;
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
        if (draft || space.dataset.wfView==='editor') setSaveMessage(ui('automation.stored'));
        else setListFeedback(ui('automation.stored'));
        return;
      case 'view':return view(i);
      case 'edit':case 'clone':
        store(t.definition,t.name+(op==='clone'?ui('automation.duplicate'):''),t.description,op==='edit'?t.id:'');editing.copy=true;return;
      case 'use': return use(t.definition,t.name);
      case 'removeTemplate':
        if (!confirm(ui('automation.deleteTemplate'))) return;
        await request(op,{id:t.id});dialog.close();return refresh();
      case 'share': {
        const {share}=await request(op,{id:t.id,minutes:Number($('waMinutes').value),key:crypto.randomUUID()});
        await refresh();return link(share.id);
      }
      case 'link':return link(i);
      case 'copy':await navigator.clipboard.writeText(url(i));$('waMessage').textContent=ui('automation.copied');return;
      case 'revoke':await request(op,{id:i});dialog.close();await refresh();setListFeedback(ui('automation.revoked'));return;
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
        if ((r.conditions.length || r.no.length || r.yes.includes('suggest'))&&!confirm(ui('automation.reset'))) {
          event.target.value=r.trigger;return;
        }
        r.conditions=[];r.yes=['notice'];r.no=[];
      }
      r.trigger=next;
    }
    change();
  });
  document.addEventListener('aeris-language-change',()=>{
    if (draft) render();
    else if (owner) list();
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
