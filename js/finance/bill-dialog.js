import { decodeCsv, parseBills, localTime, prepare, digest } from './bill-import.js?release=20261221-aeris-v70-accounts';
import { SUPPORTED_CURRENCIES, moneyText } from './money.js?release=20261221-aeris-v70-accounts';

const labels={
  open:['导入账单','Import bills','明細を取り込む'],
  close:['关闭','Close','閉じる'],
  csv:['微信或支付宝 CSV · 仅本地解析，最多 500 笔。无时区时按设备时间。','WeChat Pay or Alipay CSV · Parsed locally, up to 500 payments. Unzoned times use device time.','WeChat・Alipay の CSV を端末内で解析。最大500件、時差の記載がない場合は端末の時間帯を使用。'],
  choose:['请选择未标明的币种','Select missing currency','不明な通貨を選択'],
  image:['支付截图 · PNG / JPEG','Receipt · PNG / JPEG','支払画像 · PNG / JPEG'],
  off:['截图识别暂不可用','Receipt recognition unavailable','画像認識は利用できません'],
  ai:['授权上传并识别','Send image for recognition','送信して読み取る'],
  notice:['仅上传已遮盖敏感信息的截图。将发送至 Workers AI，按统一 AI 用量计费。','Redact sensitive details first. Sending to Workers AI uses metered AI credits.','機密情報を隠してください。Workers AI に送信し、AI の利用量に応じて課金されます。'],
  deny:['请先在财务页授权 AI','Enable finance AI consent first','先に家計簿の AI 利用に同意してください'],
  bad:['无法解析。请核对文件、金额精度、币种、商户和时间。','Check the file, precision, currency, merchant and time.','ファイル、金額の桁数、通貨、店舗名、日時を確認してください。'],
  failed:['识别结果未确认。未入账，请先核对授权及用量再重试。','Recognition unconfirmed. Check consent and usage before retrying. No entry added.','認識できません。同意と使用量を確認してください。追加はありません。'],
  review:['核对明细','Review entries','明細を確認'],
  save:['上传明细并暂存','Stage entries online','明細を送信して仮保存'],
  history:['批次历史','Import history','取込履歴'],rules:['商户规则','Merchant rules','店舗ルール'],
  submit:['确认入账','Confirm entries','記帳を確定'],refresh:['刷新','Refresh','再読込'],
  pending:['待处理','Pending','未処理'],preview:['待确认','In review','確認待ち'],partial:['部分失败','Partially failed','一部失敗'],
  committed:['已入账','Posted','記帳済み'],committing:['提交中','Posting','記帳中'],cancelled:['已取消','Cancelled','取消済み'],undone:['已撤销','Undone','取消済み'],
  independent:['独立交易','Unmatched','独立した明細'],suspected_duplicate:['疑似重复','Possible match','類似候補'],confirmed_duplicate:['确定重复','Exact match','重複'],
  invalid:['需修复','Invalid','修正が必要'],skipped:['已跳过','Skipped','対象外'],issue:['失败','Failed','失敗'],
  undo:['撤销本批','Undo batch','一括取消'],undoOne:['撤销此行','Undo row','この行を取り消す'],cancel:['取消暂存','Cancel preview','仮保存を取り消す'],
  next:['下一页','Next','次へ'],prev:['上一页','Previous','前へ'],return:['返回','Back','戻る'],
  yes:['确认执行','Confirm','確定'],retryFailed:['仅重试失败项','Retry failed rows','失敗分を再試行'],resume:['按原操作继续','Resume original operation','元の操作を再開'],
  update:['保存修改','Save changes','変更を保存'],canonical:['统一名称','Canonical name','統一名'],note:['备注','Note','メモ'],
  rule:['记为本人商户规则','Save a personal rule','個人ルールに保存'],newRule:['新增商户规则','New rule','新規ルール'],delete:['删除','Delete','削除'],
  pattern:['商户匹配文本','Merchant pattern','店舗の一致条件'],exact:['完全匹配','Exact','完全一致'],prefix:['前缀','Prefix','前方一致'],contains:['包含','Contains','部分一致'],
  direction:['收支方向','Direction','収支区分'],generic_csv:['通用 CSV','Generic CSV','汎用 CSV'],
  wechat_csv:['微信 CSV','WeChat CSV','WeChat CSV'],alipay_csv:['支付宝 CSV','Alipay CSV','Alipay CSV'],
  receipt_image:['支付截图','Receipt image','支払画像'],excluded:['不纳入','Excluded','対象外'],
  amount_precision_invalid:['金额精度不符','Invalid precision','小数桁を確認'],amount_out_of_range:['金额超限','Amount out of range','金額が範囲外'],
  amount_invalid:['请核对金额','Check amount','金額を確認'],currency_invalid:['币种不支持','Unsupported currency','未対応の通貨'],
  time_missing:['缺少时间','Missing time','時刻なし'],time_invalid:['时间无效','Invalid time','時刻が無効'],
  category_invalid:['请重新选择分类','Select a category again','カテゴリを再選択'],commit_failed:['未能入账','Unable to post','記帳失敗'],
  merchant_missing:['缺少商户','Missing merchant','店舗名なし'],formula_injection_blocked:['请移除公式前缀','Remove formula prefix','数式の先頭文字を削除'],
  complete:['处理完成','Completed','処理済み'],held:['已预占','Reserved','確保済み'],sending:['回执待核对','Awaiting receipt','結果確認中'],
  not_found:['未找到回执','No receipt found','結果なし'],void:['已作废','Voided','無効'],
  both:['全部方向','Any direction','全方向'],refund:['退款','Refund','返金'],suggest:['归并建议','Suggested groups','統合候補'],
  quote:['查看 AI 分类报价','Get AI quote','AI 分類の見積り'],classify:['确认发送并分类','Send and classify','送信して分類'],accept:['采纳建议','Apply suggestion','提案を採用'],
  protected:['存储保护中，仅可查看、导出、取消和撤销。','Storage protected. View, export, cancel or undo only.','容量保護中。閲覧、書出、取消のみ可能です。'],
  uncertain:['结果待核对，请在批次历史刷新，勿重复提交。','Check import history before trying again.','結果を履歴で確認してください。重複送信しないでください。'],
  stageInfo:['暂存会发送本次候选明细，不发送 CSV 原件。复核后才入账。','Staging uploads candidate rows only. Review before posting.','候補の明細のみ送信し、確認後に記帳します。'],
  noneYet:['暂无记录','No records','記録なし'],recover:['核对识别回执','Check scan status','読取状況を確認'],
  filters:['全部明细','All rows','全明細'],chooseRule:['匹配方式','Match','照合方式'],
  blocked:['有记录已修改或来源不符，已保留。','Edited or unrelated entries were preserved.','編集済みまたは別の明細は保持しました。'],
  ruleFailed:['行已更新，规则未保存','Row updated. Rule not saved.','行を更新しました。ルールは未保存です。'],
  offline:['已入账或撤销，账本暂未刷新，请稍后同步。','Saved online. Sync the ledger again.','保存済みです。家計簿を再同期してください。'],
  all:['全选非疑似项','Select unmatched','類似以外を選択'],
  none:['取消全选','Clear selection','選択を解除'],
  edit:['编辑','Edit','編集'],
  category:['分类','Category','カテゴリ'],
  check:['待复核','Check details','要確認'],
  skip:['已跳过','Skipped','対象外'],
  orderMissing:['缺少订单号，请核对原文件','Missing order ID. Check the file.','注文番号がありません。元のファイルをご確認ください。'],
  shortRow:['缺少币种列，请核对原文件','Missing currency column. Check the file.','通貨列がありません。元のファイルをご確認ください。'],
  stateUnknown:['交易状态不适用','Ineligible transaction status','対象外の取引状態'],
  directionUnknown:['无法确定收支','Unclear payment direction','入出金の区分が不明です'],
  dup:['确定重复，已排除','Exact duplicates excluded','重複のため除外'],
  similar:['疑似重复，请复核','Possible matches to review','類似のため要確認'],
  onlySimilar:['仅看疑似重复','Show possible matches only','類似候補のみ表示'],
  add:['待确认','To confirm','確認待ち'],
  amount:['金额','Amount','金額'],
  merchant:['商户','Merchant','店舗名'],
  time:['当地交易时间','Local payment time','現地の取引日時'],
  expense:['支出','Expense','支出'],
  income:['收入','Income','収入'],
  record:['账单记录','Record','明細番号'],
  repair:['需更正','Needs correction','修正が必要'],
  currency:['币种','Currency','通貨'],
  retry:['更正后重新核对','Review corrections','修正を再確認'],
  busy:['处理中…','Working…','処理中…'],
  conflict:['账本有变化或待同步项过多，请同步后重新核对。','Ledger changed or queue full. Sync and review again.','変更または同期上限があります。同期して再確認してください。'],
};
export const label=id=>labels[id][({ja:2,en:1})[document.documentElement.lang.split('-')[0]]||0];

async function screenshot(file){
  if(!file.size || file.size>6000000 || !['image/png','image/jpeg'].includes(file.type))throw Error();
  const bitmap=await createImageBitmap(file);
  try{
    const {width,height}=bitmap;
    if(!width || !height || width*height>16000000)throw Error();
    const scale=Math.min(1,1600/Math.max(width,height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const data=canvas.toDataURL('image/jpeg',.86);
    if(!data.startsWith('data:image/jpeg;base64,') || data.length>700000)throw Error();
    return data;
  }finally{bitmap.close();}
}

export function billDialog({owner,live,vision,api,syncNow,done}){
  const d=document.createElement('dialog');
  const tr=(zh,en,ja)=>({en,ja})[document.documentElement.lang.split('-')[0]]||zh;
  d.id='billImport';d.setAttribute('aria-labelledby','billHeading');
  const $=id=>d.querySelector('[data-b="'+id+'"]');
  const btn=(id,hide=false)=>'<button type="button" data-b="'+id+'" '+(hide?'hidden':'')+' class="button-secondary">'+label(id)+'</button>';
  d.innerHTML='<header><h2 id="billHeading">'+label('open')+'</h2>'+btn('close')+'</header>'+
    '<nav class="bill-tools">'+btn('history')+btn('rules')+btn('recover',true)+'</nav><fieldset><label>'+label('csv')+'<input data-b="csv" type="file" accept=".csv"></label>'+
    (vision?'<label>'+label('image')+'<input data-b="image" type="file" accept="image/png,image/jpeg"></label><section hidden data-b="shot"><img alt="'+label('image')+'"><p>'+label('notice')+'</p>'+btn('ai')+'</section>':'<p>'+label('off')+'</p>')+
    '<div hidden data-b="form"><section hidden data-b="details">'+['amount','merchant','time'].map(k=>'<label>'+label(k)+'<input data-b="'+k+'" '+(k==='time'?'type="datetime-local" step="1"':'maxlength="160"')+'></label>').join('')+
    '<select data-ds-select="native" data-b="direction" aria-label="'+label('income')+' / '+label('expense')+'"><option value="income">'+label('income')+'</option><option value="expense">'+label('expense')+'</option></select></section>'+
    '<select data-ds-select="native" data-b="currency" aria-label="'+label('choose')+'"><option value="">'+label('choose')+'</option>'+SUPPORTED_CURRENCIES.map(c=>'<option>'+c+'</option>').join('')+'</select>'+btn('review')+'</div></fieldset>'+
    '<p>'+label('stageInfo')+'</p><p role="status" data-b="status"></p><ol data-b="list"></ol>'+btn('save',true);
  const fields=d.querySelector('fieldset'),image=d.querySelector('img');
  let closed=false,busy=false,parsed,preview,key,request,staging,rowsForCloud,cap;
  const receiptKey='aeris.receipt.pending.'+owner.accountId;
  const cloud=document.createElement('section');
  cloud.className='bill-cloud';d.append(cloud);
  const batches='/api/finance/imports/batches';
  const rulesPath='/api/finance/imports/rules';
  const batchPath=id=>'/api/finance/imports/batches/:id'.replace(':id',encodeURIComponent(id));
  const rulePath=id=>'/api/finance/imports/rules/:id'.replace(':id',encodeURIComponent(id));
  const get=path=>api.get(path,{controller:owner.controller});
  const send=(path,data,method='POST',headers={})=>api.send(path,data,{method,headers,controller:owner.controller,timeoutMs:60000});
  function close(){
    if(closed)return;
    closed=true;owner.controller.abort();d.close();d.replaceChildren();d.remove();done();
  }
  const valid=()=>!closed && live();
  function clear(){
    rowsForCloud=null;staging=null;
    $('all')?.remove();$('none')?.remove();
    preview=null;$('save').hidden=true;$('list').replaceChildren();$('status').textContent='';
  }
  function reset(){
    clear();staging=null;rowsForCloud=null;cloud.replaceChildren();parsed=null;key=null;
    $('form').hidden=true;$('details').hidden=true;$('currency').value='';
    if(image){$('ai').disabled=false;image.removeAttribute('src');$('shot').hidden=true;}
  }
  async function run(work,reason='bad'){
    if(!valid() || busy)return;
    busy=true;cloud.inert=true;fields.disabled=true;$('save').disabled=true;
    $('list').inert=true;$('status').textContent=label('busy');
    try{await work();}
    catch(error){if(valid()){
      const message=error.message==='conflict'?'conflict':error.code==='storage_protected'?'protected':error.status===409?'conflict':error.message==='deny'||error.code==='finance_consent_required'?'deny':reason;
      $('status').textContent=label(message)+(error.code?' · '+error.code:'');
    }}
    finally{busy=false;cloud.inert=false;if(valid()){$('list').inert=false;fields.disabled=!!cap?.storage_protected;$('save').disabled=false;}else close();}
  }
  $('csv').onchange=()=>run(async()=>{
    reset();
    const file=$('csv').files[0];$('csv').value='';
    if(!file || file.size>2000000)throw Error();
    const bytes=await file.arrayBuffer();
    if(!valid())return;
    parsed=parseBills(decodeCsv(bytes),{review:true});
    $('currency').hidden=parsed.bills.every(b=>b.currency);
    $('form').hidden=false;
  });
  if(vision){
    $('image').onchange=()=>run(async()=>{
      reset();
      const file=$('image').files[0];$('image').value='';
      const data=await screenshot(file);

      if(!valid())return;
      key='image:'+await digest(Uint8Array.from(atob(data.split(',')[1]),ch=>ch.charCodeAt(0)));request=crypto.randomUUID();
      image.src=data;$('shot').hidden=false;
    });
    $('ai').onclick=()=>run(async()=>{
      const cfg=await api.get('/api/finance/ai/config',{controller:owner.controller});
      if(!valid())return;
      if(!cfg.available || !cfg.consent?.enabled)throw Error('deny');
      sessionStorage.setItem(receiptKey,request);$('recover').hidden=false;
      const result=await api.send('/api/finance/ai/receipt',{confirm:true,revision:cfg.consent.revision,image:image.src.split(',')[1]},
        {controller:owner.controller,headers:{'X-Idempotency-Key':request},timeoutMs:35000});
      if(!valid())return;
      if(!result.requires_manual_confirmation || !result.suggestion)throw Error();
      for(const k of ['merchant','amount','currency','direction'])$(k).value=result.suggestion[k]||'';
      $('time').value=result.suggestion.time||'';$('currency').hidden=false;$('ai').disabled=true;
      $('form').hidden=$('details').hidden=false;$('status').textContent=[label('check'),label(result.dedup_state||'independent'),...(result.unrecognized_fields||[]).map(k=>labels[k]?label(k):k),...(result.warnings||[])].join(' · ');
      sessionStorage.removeItem(receiptKey);$('recover').hidden=true;
    },'failed');
  }
  $('form').oninput=$('form').onchange=clear;
  async function review(){
    clear();
    const bills=parsed?.bills || [{key,amount:$('amount').value.trim(),merchant:$('merchant').value.trim(),direction:$('direction').value,time:localTime($('time').value)}];
    if(parsed && !$('currency').value && bills.some(b=>!b.currency))throw Error();
    const result=bills.length?await prepare(bills,owner.accountId,$('currency').value,owner.store.transactions,owner.store.categories,{review:!!parsed}):{items:[],issues:[],duplicates:0};
    if(!valid())return;
    const rows=result.items;
    rowsForCloud=bills;
    staging=null;
    const list=$('list');
    const categories=owner.store.categories||{};
    const checks=[];
    let reviewingSimilar=false;
    if(parsed?.excluded.length){
      const details=document.createElement('details');
      const summary=document.createElement('summary');
      summary.textContent=label('skip')+' '+parsed.skipped;
      details.append(summary);
      const groups=new Map();
      for(const {record,reason} of parsed.excluded){
        if(!groups.has(reason))groups.set(reason,[]);
        groups.get(reason).push(record);
      }
      for(const [reason,numbers] of groups){
        const line=document.createElement('p');
        line.textContent=label(reason)+' · '+label('record')+' '+numbers.join(', ');
        details.append(line);
      }
      const row=document.createElement('li');
      row.append(details);list.append(row);
    }
    for(const {bill,field} of result.issues){
      const row=document.createElement('li');
      const prompt=document.createElement('label');
      const input=$(field).cloneNode(true);
      input.removeAttribute('data-b');
      input.hidden=false;
      input.value=field==='time'?'':bill[field];
      input.setAttribute('aria-invalid','true');
      prompt.textContent=label('record')+' '+bill.record+' · '+bill.merchant+' · '+label('repair')+' · '+label(field);
      input.oninput=()=>{
        if(!valid()||busy)return;
        if(field==='time'){
          try{bill.time=localTime(input.value);}catch{bill.time=0;}
        }else bill[field]=input.value;
        if(field==='merchant')delete bill.category_id;
        preview=null;$('save').hidden=true;
        for(const box of checks)box.disabled=true;
        if($('all'))$('all').disabled=$('none').disabled=true;
        $('status').textContent=label('retry');
      };
      prompt.append(input);row.append(prompt);list.append(row);
    }
    function summarize(){
      preview=rows.filter((_,i)=>checks[i].checked);
      const totals=new Map();
      for(const {item} of preview){
        const k=item.currency+' '+label(item.direction);
        totals.set(k,(totals.get(k)||0n)+BigInt(item.amount_minor));
      }
      const summary=[label('add')+' '+preview.length,label('dup')+' '+(result.duplicates+(parsed?.duplicates||0)),label('similar')+' '+rows.filter(r=>r.similar).length,label('skip')+' '+(parsed?.skipped||0)];
      if(result.issues.length)summary.push(label('repair')+' '+result.issues.length);
      for(const [k,sum] of totals)summary.push(k+' '+moneyText(sum,k.slice(0,3)));
      $('status').textContent=summary.join(' · ');
      $('save').hidden=(!preview.length&&(!parsed||!result.issues.length))||reviewingSimilar;
    }
    if(parsed&&rows.length){
      list.insertAdjacentHTML('beforebegin',btn('all')+btn('none'));
      for(const action of ['all','none'])$(action).onclick=()=>{
        checks.forEach((box,i)=>{rows[i].bill.selected=box.checked=action==='all'&&!rows[i].similar;});
        summarize();
      };
    }
    if(parsed && rows.some(r=>r.similar)){
      const control=document.createElement('button');
      control.type='button';control.className='button-secondary';
      control.dataset.b='similar';control.textContent=label('onlySimilar');
      control.setAttribute('aria-pressed','false');
      const option=document.createElement('li');
      option.append(control);list.append(option);
      control.onclick=()=>{
        reviewingSimilar=!reviewingSimilar;
        control.setAttribute('aria-pressed',String(reviewingSimilar));
        if(preview)summarize();
        checks.forEach((box,i)=>{box.closest('li').hidden=reviewingSimilar&&!rows[i].similar;});
        $('all').disabled=$('none').disabled=reviewingSimilar || preview===null;
      };
    }
    for(const {item,bill,similar} of rows){
      const row=document.createElement('li');
      const line=document.createElement('label');
      const box=document.createElement('input');
      box.type='checkbox';box.checked=!similar&&bill.selected!==false;
      box.onchange=()=>{bill.selected=box.checked;summarize();};checks.push(box);
      line.append(box,[bill.record?label('record')+' '+bill.record:'',similar?label('check'):'',new Date(item.occurred_at_ms).toLocaleString(document.documentElement.lang),item.merchant,label(item.direction),item.currency,moneyText(item.amount_minor,item.currency),categories[item.category_id]?.name].filter(Boolean).join(' · '));
      row.append(line);list.append(row);
      if(!parsed)continue;
      const editor=document.createElement('details');
      const summary=document.createElement('summary');
      summary.textContent=label('edit');editor.append(summary);row.append(editor);
      editor.ontoggle=()=>{
        if(!editor.open||editor.children.length>1)return;
        for(const k of ['merchant','amount','time','currency','direction','category']){
          const field=document.createElement('label');
          const input=k==='category'?document.createElement('select'):$(k).cloneNode(true);
          input.removeAttribute('data-b');input.hidden=false;
          field.textContent=k==='direction'?label('income')+' / '+label('expense'):label(k==='currency'?'choose':k);
          if(k==='category'){
            input.add(new Option('—',''));
            for(const c of Object.values(categories))if(c.status==='active'&&['both',item.direction].includes(c.applies_to))input.add(new Option(c.name,c.id));
            input.value=item.category_id;
          }else if(k==='time'){
            const date=new Date(bill.time);
            input.value=new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,19);
          }else input.value=k==='currency'?item.currency:bill[k];
          input.oninput=()=>{
            if(!valid()||busy)return;
            preview=null;$('save').hidden=true;
            for(const check of checks)check.disabled=true;
            $('all').disabled=$('none').disabled=true;
            $('status').textContent=label('review');
            if(k==='time'){try{bill.time=localTime(input.value);}catch{bill.time=0;}}
            else bill[k==='category'?'category_id':k]=input.value;
            if(k==='direction'||k==='merchant')delete bill.category_id;
          };
          field.append(input);editor.append(field);
        }
      };
    }
    summarize();
  }
  $('review').onclick=()=>run(review);
  const status=$('status');
  const formatInfo=document.createElement('small');
  formatInfo.textContent=tr('通用 CSV 表头','Generic CSV header','汎用 CSV ヘッダー')+' · time,merchant,direction,amount,currency,order_id · income / expense';
  $('csv').parentNode.after(formatInfo);
  const categories=()=>Object.values(owner.store.categories||{}).filter(c=>c.status==='active');
  const categoryName=id=>owner.store.categories?.[id]?.name||'—';
  const localDate=ms=>Number.isFinite(ms)&&ms>0?new Date(ms-new Date(ms).getTimezoneOffset()*60000).toISOString().slice(0,19):'';
  const state=k=>k==='failed'?label('issue'):Object.hasOwn(labels,k)?label(k):k;
  function el(parent,tag,text){
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    parent.append(node);return node;
  }
  function action(parent,name,fn,title=label(name)){
    const button=el(parent,'button',title);
    button.type='button';button.dataset.b=name;button.className=name==='submit'?'primary':'button-secondary';
    button.onclick=()=>run(fn,'uncertain');return button;
  }
  function field(parent,name,value,type='text',options){
    const l=el(parent,'label',label(name)),n=el(l,options?'select':'input');
    n.name=name;
    if(options){
      n.dataset.dsSelect='native';
      for(const v of options)n.add(new Option(name==='category'?categoryName(v):state(v),v));
    }else n.type=type;
    if(type==='checkbox')n.checked=!!value;else n.value=value??'';
    if(type==='datetime-local')n.step=1;
    return n;
  }
  function panel(title){
    if(!valid())return false;
    fields.hidden=true;
    $('list').hidden=true;$('save').hidden=true;
    cloud.replaceChildren();status.textContent='';
    action(cloud,'return',()=>{cloud.replaceChildren();fields.hidden=$('list').hidden=false;clear();});
    el(cloud,'h3',title);
    if(cap?.storage_protected)el(cloud,'p',label('protected'));
    d.scrollTop=0;
    return true;
  }
  function confirmAction(parent,title,fn){
    cloud.querySelector('.bill-confirm')?.remove();
    const sheet=el(parent,'div');sheet.className='bill-confirm';
    el(sheet,'p',title);
    action(sheet,'yes',fn);
    action(sheet,'return',()=>{sheet.remove();status.textContent='';});
    sheet.scrollIntoView({block:'nearest'});
    status.textContent='';
  }
  function download(name,content,type){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([content],{type}));
    link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  async function history(offset=0){
    const data=await get(batches+'?limit=20&offset='+offset);
    if(!panel(label('history')))return;
    if(!data.total)el(cloud,'p',label('noneYet'));
    for(const b of data.batches){
      const text=[new Date(b.created_at).toLocaleString(),state(b.source_format),state(b.status),b.committed_rows+'/'+b.total_rows].join(' · ');
      action(cloud,'detail',()=>openBatch(b.id),text);
    }
    if(offset)action(cloud,'prev',()=>history(offset-20));
    if(data.total>offset+20)action(cloud,'next',()=>history(offset+20));
  }
  async function rules(){
    const [data,groups]=await Promise.all([get(rulesPath),get('/api/finance/imports/rules/suggestions')]);
    if(!panel(label('rules')))return;
    const editor=el(cloud,'div');
    function edit(rule={}){
      editor.replaceChildren();
      const mode=field(editor,'chooseRule',rule.match_type||'exact','text',['exact','prefix','contains']);
      const pattern=field(editor,'pattern',rule.pattern_raw);
      const canonical=field(editor,'canonical',rule.canonical_merchant);
      const direction=field(editor,'direction',rule.direction||'both','text',['both','income','expense','refund']);
      const category=field(editor,'category',rule.category_id,'text',['',...categories().map(c=>c.id)]);
      action(editor,'update',async()=>{
        if(!pattern.value.trim())throw Error();
        await send(rule.id?rulePath(rule.id):rulesPath,{pattern:pattern.value,canonical_merchant:canonical.value,
          direction:direction.value,match_type:mode.value,category_id:category.value,priority:rule.priority??100},rule.id?'PATCH':'POST');
        await rules();
      });
      editor.scrollIntoView({block:'nearest'});status.textContent='';
    }
    if(!cap?.storage_protected)action(cloud,'newRule',()=>edit());
    for(const r of data.rules){
      const item=el(cloud,'article');
      el(item,'strong',state(r.match_type)+' · '+r.pattern_raw+' → '+r.canonical_merchant+' · '+categoryName(r.category_id));
      if(!cap?.storage_protected)action(item,'edit',()=>edit(r));
      action(item,'delete',()=>confirmAction(item,label('delete')+' · '+r.pattern_raw,async()=>{
        await send(rulePath(r.id),{},'DELETE');await rules();
      }));
    }
    el(cloud,'h4',label('suggest'));
    if(!groups.suggestions.length)el(cloud,'p',label('noneYet'));
    for(const group of groups.suggestions){
      el(cloud,'strong',group.suggested_canonical);
      for(const v of group.variants){
        if(!cap?.storage_protected)action(cloud,'edit',()=>edit({pattern_raw:v.merchant,canonical_merchant:group.suggested_canonical}),v.merchant+' × '+v.count);
      }
    }
  }
  async function openBatch(id){
    const data=await get(batchPath(id));
    if(valid())renderBatch(data);
  }
  function renderBatch(data,filter='filters',page=0){
    const {batch:b,rows}=data;
    if(!panel(label('history')+' · '+state(b.status)))return;
    const path=batchPath(b.id);
    const retry=b.status==='partial',resume=b.status==='committing';
    const writable=!cap?.storage_protected&&['preview','partial'].includes(b.status);
    const selected=rows.filter(r=>r.selected&&r.validation_status==='valid'&&r.dedup_state!=='confirmed_duplicate'&&r.row_status===(retry?'failed':'pending'));
    const totals=new Map();
    for(const row of selected){
      const key=row.currency+' '+state(row.direction);
      totals.set(key,(totals.get(key)||0n)+BigInt(row.amount_minor));
    }
    const info=[label('add')+' '+selected.length,label('committed')+' '+b.committed_rows,label('issue')+' '+b.failed_rows,label('undone')+' '+b.undone_rows];
    for(const [k,n] of totals)info.push(k+' '+moneyText(n,k.slice(0,3)));
    el(cloud,'p',info.join(' · ')).className='bill-totals';
    const tools=el(cloud,'nav');tools.className='bill-tools';
    action(tools,'refresh',()=>openBatch(b.id));
    for(const fmt of ['csv','json'])action(tools,fmt,async()=>{
      const file=await get(path+'/export?format='+fmt);
      if(valid())download(b.id+'.'+fmt,fmt==='csv'?file.content:JSON.stringify({batch:file.batch,rows:file.rows},null,2),fmt==='csv'?'text/csv':'application/json');
      status.textContent='';
    },fmt.toUpperCase());
    const selectedOperation=resume?b.commit_operation_id:crypto.randomUUID();
    async function submit(){
      if(owner.store.pending.length)throw Error('conflict');
      let next,attempts=0;
      do{
        next=await send(path+'/commit',{confirm:true,operation_id:selectedOperation,expected_revision:b.revision,
          device_id:owner.store.device_id,retry_failed:retry});
        if(!valid())return;
        status.textContent=label('committing')+' '+next.rows.filter(r=>r.row_status!=='pending').length+'/'+rows.length;
      }while(next.more && ++attempts<13);
      renderBatch(next);
      if(!await syncNow()&&valid())status.textContent=label('offline');
    }
    if((writable&&selected.length)||resume&&!cap?.storage_protected){
      const name=resume?'resume':retry?'retryFailed':'submit';
      action(tools,name,()=>confirmAction(tools,label(name)+' · '+info.join(' · '),submit));
    }
    if(!b.committed_rows&&['preview','partial'].includes(b.status))
      action(tools,'cancel',()=>confirmAction(tools,label('cancel'),async()=>{await send(path+'/cancel',{});await history();}));
    async function undo(indices){
      if(owner.store.pending.length)throw Error('conflict');
      let result,skipped=0;
      for(let i=0;i<indices.length;i+=40){
        result=await send(path+'/undo',{confirm:true,row_indices:indices.slice(i,i+40)});
        if(!valid())return;
        skipped+=result.skipped.length;
      }
      renderBatch(result);
      if(skipped)status.textContent=label('blocked');
      if(!await syncNow()&&valid())status.textContent=label('offline');
    }
    const posted=rows.filter(r=>r.row_status==='committed').map(r=>r.row_index);
    if(posted.length&&!resume)action(tools,'undo',()=>confirmAction(tools,label('undo')+' · '+posted.length,()=>undo(posted)));
    if(writable&&cap?.ai_classify_enabled&&rows.some(r=>r.row_status==='pending'&&!r.category_id&&r.validation_status==='valid')){
      action(tools,'quote',async()=>{
        const endpoint=path+'/classify-ai';
        const {quote:q,count,row_indices}=await send(endpoint,{quote_only:true,expected_revision:b.revision});
        if(!q||!q.enabled){status.textContent=label('deny');return;}
        const key=crypto.randomUUID();
        const title=[label('classify'),q.model,count+' '+label('record'),
          tr('发送商户、方向与分类，不含金额。最高扣费','Send merchants, directions and categories without amounts. Maximum charge','店舗名・収支区分・カテゴリを送信します。課金上限')+' ¥'+(q.maximum/1e6).toFixed(6)].join(' · ');
        confirmAction(tools,title,async()=>{
          await send(endpoint,{confirm:true,expected_revision:b.revision,model:q.model,maximum:q.maximum,consent_revision:q.consent_revision,row_indices},'POST',{'X-Idempotency-Key':key});
          await openBatch(b.id);
        });
      });
    }
    const filters=el(cloud,'nav');filters.className='bill-tools';
    const match=(r,k)=>k==='filters'||r.dedup_state===k||r.validation_status===k||r.row_status===k;
    for(const k of ['filters','suspected_duplicate','confirmed_duplicate','invalid','failed']){
      const n=rows.filter(r=>match(r,k)).length;
      const a=action(filters,k,()=>renderBatch(data,k),state(k)+' '+n);
      a.setAttribute('aria-pressed',String(k===filter));a.disabled=!n;
    }
    const view=rows.filter(r=>match(r,filter));
    for(const r of view.slice(page*25,page*25+25)){
      const item=el(cloud,'article');item.dataset.row=r.row_index;
      const editable=writable&&['pending','failed'].includes(r.row_status)&&r.dedup_state!=='confirmed_duplicate';
      const headline=[label('record')+' '+r.record_number,r.merchant_normalized||r.merchant_raw,state(r.direction),r.currency,r.amount_text].join(' · ');
      async function patch(changes){
        const result=await send(path+'/rows/'+r.row_index,{expected_revision:b.revision,...changes},'PATCH');
        if(!valid())return;
        data.batch=result.batch;rows[rows.indexOf(r)]=result.row;
        renderBatch(data,filter,page);
        if(changes.save_rule&&!result.rule_saved)status.textContent=label('ruleFailed');
      }
      if(editable&&r.validation_status==='valid'){
        const l=el(item,'label'),box=el(l,'input');
        box.type='checkbox';box.checked=r.selected;l.append(headline);
        box.onchange=()=>{const selected=box.checked;box.checked=r.selected;run(()=>patch({selected}),'uncertain');};
      }else el(item,'strong',headline);
      el(item,'p',[r.occurred_at_ms?new Date(r.occurred_at_ms).toLocaleString():r.occurred_at_raw,
        r.validation_status==='valid'?state(r.dedup_state):state(r.validation_status),
        state(r.row_status),state(r.validation_error||r.error_code||''),r.category_id?categoryName(r.category_id):''].filter(Boolean).join(' · '));
      if(r.dedup_state==='suspected_duplicate')el(item,'small',tr('金额与时间或商户相近，请逐笔确认。','Similar amount and time or merchant. Check this entry.','金額と日時または店舗が類似しています。個別に確認してください。'));
      if(r.row_status==='committed'&&!resume)action(item,'undoOne',()=>confirmAction(item,label('undoOne')+' · '+headline,()=>undo([r.row_index])));
      if(!editable)continue;
      if(!r.category_id&&r.suggested_category_id)action(item,'accept',()=>patch({category_id:r.suggested_category_id}),label('accept')+' · '+categoryName(r.suggested_category_id));
      const editor=el(item,'details');el(editor,'summary',label('edit'));
      editor.ontoggle=()=>{
        if(!editor.open||editor.childElementCount>1)return;
        const merchant=field(editor,'merchant',r.merchant_raw),canonical=field(editor,'canonical',r.merchant_normalized);
        const amount=field(editor,'amount',r.amount_text),currency=field(editor,'currency',r.currency,'text',['',...SUPPORTED_CURRENCIES]);
        const date=field(editor,'time',localDate(r.occurred_at_ms||Date.parse(r.occurred_at_raw)),'datetime-local');
        const dir=field(editor,'direction',r.direction,'text',['income','expense','refund']);
        const category=field(editor,'category',r.category_id,'text',['',...categories().map(c=>c.id)]);
        const note=field(editor,'note',r.note),rule=field(editor,'rule',false,'checkbox');
        merchant.oninput=()=>{canonical.value=merchant.value;category.value='';};
        dir.onchange=()=>{category.value='';};
        action(editor,'update',()=>patch({merchant:merchant.value,merchant_normalized:canonical.value,
          amount:amount.value,currency:currency.value,direction:dir.value,category_id:category.value,note:note.value,
          occurred_at_ms:localTime(date.value),occurred_at_raw:date.value,save_rule:rule.checked,selected:false}));
      };
    }
    if(page)action(cloud,'prev',()=>renderBatch(data,filter,page-1));
    if(view.length>(page+1)*25)action(cloud,'next',()=>renderBatch(data,filter,page+1));
  }
  $('save').onclick=()=>run(async()=>{
    if(!rowsForCloud?.length||!preview||owner.store.pending.length)throw Error('conflict');
    const selected=new Set(preview.map(r=>r.bill));
    const rows=rowsForCloud.map((b,i)=>({source_key:b.key,merchant:b.merchant,amount:b.amount,currency:b.currency||$('currency').value,
      occurred_at_ms:b.time,occurred_at_raw:b.time?new Date(b.time).toISOString():'',record_number:b.record||i+1,
      category_id:b.category_id||'',direction:b.direction,selected:selected.has(b)}));
    const source_format=parsed?(parsed.format||rows[0].source_key.split(':')[0]+'_csv'):'receipt_image';
    const fingerprint=await digest(new TextEncoder().encode(JSON.stringify(rows)));
    if(!valid())return;
    if(staging?.fingerprint!==fingerprint)staging={fingerprint,key:crypto.randomUUID()};
    const result=await send(batches,{idempotency_key:staging.key,source_format,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,rows});
    if(valid()){reset();renderBatch(result);}
  },'uncertain');
  $('rules').onclick=()=>run(rules,'uncertain');
  $('history').onclick=()=>run(()=>history(),'uncertain');
  $('recover').hidden=!sessionStorage.getItem(receiptKey);
  $('recover').onclick=()=>run(async()=>{
    const key=sessionStorage.getItem(receiptKey);
    const result=await api.get('/api/finance/ai/receipt/status?key='+encodeURIComponent(key));
    if(!valid())return;
    const final=['sending','held'].includes(result.status)?(await api.send('/api/finance/ai/receipt/recover',{key})).result:result;
    if(valid())status.textContent=state(final.status);
    if(['complete','void'].includes(final.status)){sessionStorage.removeItem(receiptKey);$('recover').hidden=true;}
  },'failed');
  get('/api/finance/imports/capabilities').then(data=>{
    if(!valid())return;
    cap=data;
    if(cap.storage_protected){fields.disabled=true;status.textContent=label('protected');}
  }).catch(()=>{if(valid())status.textContent=label('conflict');});
  $('close').onclick=close;
  d.oncancel=e=>{e.preventDefault();close();};
  document.body.append(d);d.showModal();
  return close;
}
