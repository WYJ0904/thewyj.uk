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
  save:['确认入账','Confirm entries','記帳を確定'],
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

export function billDialog({owner,live,vision,api,commit,done}){
  const d=document.createElement('dialog');
  d.id='billImport';d.setAttribute('aria-labelledby','billHeading');
  const $=id=>d.querySelector('[data-b="'+id+'"]');
  const btn=(id,hide=false)=>'<button type="button" data-b="'+id+'" '+(hide?'hidden':'')+' class="button-secondary">'+label(id)+'</button>';
  d.innerHTML='<header><h2 id="billHeading">'+label('open')+'</h2>'+btn('close')+'</header>'+
    '<fieldset><label>'+label('csv')+'<input data-b="csv" type="file" accept=".csv"></label>'+
    (vision?'<label>'+label('image')+'<input data-b="image" type="file" accept="image/png,image/jpeg"></label><section hidden data-b="shot"><img alt="'+label('image')+'"><p>'+label('notice')+'</p>'+btn('ai')+'</section>':'<p>'+label('off')+'</p>')+
    '<div hidden data-b="form"><section hidden data-b="details">'+['amount','merchant','time'].map(k=>'<label>'+label(k)+'<input data-b="'+k+'" '+(k==='time'?'type="datetime-local" step="1"':'maxlength="160"')+'></label>').join('')+
    '<select data-ds-select="native" data-b="direction" aria-label="'+label('income')+' / '+label('expense')+'"><option value="income">'+label('income')+'</option><option value="expense">'+label('expense')+'</option></select></section>'+
    '<select data-ds-select="native" data-b="currency" aria-label="'+label('choose')+'"><option value="">'+label('choose')+'</option>'+SUPPORTED_CURRENCIES.map(c=>'<option>'+c+'</option>').join('')+'</select>'+btn('review')+'</div></fieldset>'+
    '<p role="status" data-b="status"></p><ol data-b="list"></ol>'+btn('save',true);
  const fields=d.querySelector('fieldset'),image=d.querySelector('img');
  let closed=false,busy=false,parsed,preview,key,request;
  function close(){
    if(closed)return;
    closed=true;owner.controller.abort();d.close();d.replaceChildren();d.remove();done();
  }
  const valid=()=>!closed && live();
  function clear(){
    $('all')?.remove();$('none')?.remove();
    preview=null;$('save').hidden=true;$('list').replaceChildren();$('status').textContent='';
  }
  function reset(){
    clear();parsed=null;key=null;
    $('form').hidden=true;$('details').hidden=true;$('currency').value='';
    if(image){$('ai').disabled=false;image.removeAttribute('src');$('shot').hidden=true;}
  }
  async function run(work,reason='bad'){
    if(!valid() || busy)return;
    busy=true;fields.disabled=true;$('save').disabled=true;
    $('list').inert=true;$('status').textContent=label('busy');
    try{await work();}
    catch(error){if(valid()){clear();$('status').textContent=label(error.message==='deny'?'deny':reason);}}
    finally{busy=false;if(valid()){$('list').inert=false;fields.disabled=false;$('save').disabled=false;}else close();}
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
      const hash=await digest(await file.arrayBuffer());
      if(!valid())return;
      key='image:'+hash;request=crypto.randomUUID();
      image.src=data;$('shot').hidden=false;
    });
    $('ai').onclick=()=>run(async()=>{
      const cfg=await api.get('/api/finance/ai/config',{controller:owner.controller});
      if(!valid())return;
      if(!cfg.available || !cfg.consent?.enabled)throw Error('deny');
      const result=await api.send('/api/finance/ai/receipt',{confirm:true,revision:cfg.consent.revision,image:image.src.split(',')[1]},
        {controller:owner.controller,headers:{'X-Idempotency-Key':request},timeoutMs:35000});
      if(!valid())return;
      if(!result.requires_manual_confirmation || !result.suggestion)throw Error();
      for(const k of ['merchant','amount','currency','direction'])$(k).value=result.suggestion[k]||'';
      $('time').value=result.suggestion.time||'';$('currency').hidden=false;$('ai').disabled=true;
      $('form').hidden=$('details').hidden=false;$('status').textContent=label('check');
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
      $('save').hidden=!preview.length||reviewingSimilar;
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
  $('save').onclick=()=>run(()=>{
    if(!preview?.length || !commit(preview))throw Error();
    if(parsed && $('list').querySelector('[aria-invalid]')){
      const saved=new Set(preview.map(r=>r.bill));
      parsed.bills=parsed.bills.filter(b=>!saved.has(b));
      return review();
    }else close();
  },'conflict');
  $('close').onclick=close;
  d.oncancel=e=>{e.preventDefault();close();};
  document.body.append(d);d.showModal();
  return close;
}
