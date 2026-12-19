import { decodeCsv, parseBills, localTime, prepare, digest } from './bill-import.js?release=20261220-aeris-joint-83-84';
import { SUPPORTED_CURRENCIES, moneyText } from './money.js?release=20261220-aeris-joint-83-84';

const labels={
  open:['导入账单','Import bills','明細を取り込む'],
  close:['关闭','Close','閉じる'],
  csv:['微信或支付宝 CSV · 仅本地解析，最多 500 笔。时间按设备时区。','WeChat Pay or Alipay CSV · Parsed locally, up to 500 payments. Times use the device time zone.','WeChat・Alipay の CSV を端末内で解析。最大500件、端末の時間帯を使用。'],
  choose:['请选择未标明的币种','Select missing currency','不明な通貨を選択'],
  image:['支付截图 · PNG / JPEG','Receipt · PNG / JPEG','支払画像 · PNG / JPEG'],
  off:['截图识别暂不可用','Receipt recognition unavailable','画像認識は利用できません'],
  ai:['授权上传并识别','Send image for recognition','送信して読み取る'],
  notice:['仅上传已遮盖敏感信息的截图。将发送至 Workers AI，按统一 AI 用量计费。','Redact sensitive details first. Sending to Workers AI uses metered AI credits.','機密情報を隠してください。Workers AI に送信し、AI の利用量に応じて課金されます。'],
  deny:['请先在财务页授权 AI','Enable finance AI consent first','先に家計簿の AI 利用に同意してください'],
  bad:['无法解析。请核对文件、金额精度、币种、商户和时间。','Check the file, precision, currency, merchant and time.','ファイル、金額の桁数、通貨、店舗名、日時を確認してください。'],
  failed:['识别未完成，请检查授权和用量。未新增账目。','Recognition failed. Check consent and usage. No entry added.','認識できません。同意と使用量を確認してください。追加はありません。'],
  review:['核对明细','Review entries','明細を確認'],
  save:['确认入账','Confirm entries','記帳を確定'],
  skip:['已跳过','Skipped','対象外'],
  dup:['重复或疑似重复','Duplicates or possible matches','重複または類似'],
  add:['待确认','To confirm','確認待ち'],
  amount:['金额','Amount','金額'],
  merchant:['商户','Merchant','店舗名'],
  time:['当地交易时间','Local payment time','現地の取引日時'],
  expense:['支出','Expense','支出'],
  income:['收入','Income','収入'],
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
    $('status').textContent=label('busy');
    try{await work();}
    catch(error){if(valid()){clear();$('status').textContent=label(error.message==='deny'?'deny':reason);}}
    finally{busy=false;if(valid()){fields.disabled=false;$('save').disabled=false;}else close();}
  }
  $('csv').onchange=()=>run(async()=>{
    reset();
    const file=$('csv').files[0];$('csv').value='';
    if(!file || file.size>2000000)throw Error();
    const bytes=await file.arrayBuffer();
    if(!valid())return;
    parsed=parseBills(decodeCsv(bytes));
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
      $('time').value='';$('currency').hidden=false;$('ai').disabled=true;
      $('form').hidden=$('details').hidden=false;$('status').textContent='';
    },'failed');
  }
  $('form').oninput=$('form').onchange=clear;
  $('review').onclick=()=>run(async()=>{
    clear();
    const bills=parsed?.bills || [{key,amount:$('amount').value.trim(),merchant:$('merchant').value.trim(),direction:$('direction').value,time:localTime($('time').value)}];
    const result=await prepare(bills,owner.accountId,$('currency').value,owner.store.transactions);
    if(!valid())return;
    preview=result.items;
    $('status').textContent=label('add')+' '+preview.length+' · '+label('dup')+' '+(result.duplicates+(parsed?.duplicates||0))+' · '+label('skip')+' '+(parsed?.skipped||0);
    for(const {item} of preview){
      const row=document.createElement('li');
      row.textContent=[new Date(item.occurred_at_ms).toLocaleString(document.documentElement.lang),item.merchant,label(item.direction),item.currency,moneyText(item.amount_minor,item.currency)].join(' · ');
      $('list').append(row);
    }
    $('save').hidden=!preview.length;
  });
  $('save').onclick=()=>run(()=>{
    if(!preview?.length || !commit(preview))throw Error();
    close();
  },'conflict');
  $('close').onclick=close;
  d.oncancel=e=>{e.preventDefault();close();};
  document.body.append(d);d.showModal();
  return close;
}
