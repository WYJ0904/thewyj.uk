import { validateAmountText, normalizeTransaction, transactionPayload, timestamp } from './ledger-model.js?release=20261221-aeris-v70-accounts';
import { SUPPORTED_CURRENCIES } from './money.js?release=20261221-aeris-v70-accounts';

const invalid=()=>{throw Error('invalid');};
const unsafe=/[\p{Cc}\p{Cf}]|^[=+@-]/u;
export function decodeCsv(bytes){
  if(!bytes.byteLength || bytes.byteLength>2_000_000)invalid();
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
  catch{return new TextDecoder('gb18030',{fatal:true}).decode(bytes);}
}

function records(text,delimiter){
  if (text.length>2_000_000 || text.includes('\0'))invalid();
  const rows=[];
  let row=[],field='',quoted=false,closed=false;
  for(let i=0;i<=text.length;i++){
    const c=text[i]??'\n';
    if(quoted){
      if(c!=='"') field+=c;
      else if(text[i+1]==='"'){field+='"';i++;}
      else {quoted=false;closed=true;}
    }else if(c===delimiter || c==='\n' || c==='\r'){
      row.push(field.trim());field='';closed=false;
      if(row.length>64)invalid();
      if(c!==delimiter){
        if(row.some(Boolean))rows.push(row);
        if(rows.length>5100)invalid();
        row=[];
      }
    }else if(closed){if(!/[ \t]/.test(c))invalid();}
    else if(c==='"'){if(field.trim())invalid();field='';quoted=true;}
    else field+=c;
    if(field.length>4096)invalid();
  }
  if(quoted)invalid();
  return rows;
}

export function localTime(str){
  const zone=/(Z|[+-](?:0[0-9]|1[0-4]):[0-5]\d)$/.exec(str);
  if(zone)str=str.slice(0,-zone[0].length);
  const match=/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(str);
  if(!match)invalid();
  const [year,month,day,hour,min,sec]=match.slice(1).map(n=>Number(n||0));
  if(zone){
    const ms=Date.UTC(year,month-1,day,hour,min,sec);
    const d=new Date(ms);
    if(ms<=0||[d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds()]
      .some((n,i)=>n!==[year,month,day,hour,min,sec][i]))invalid();
    const z=zone[0];
    if(z==='Z')return ms;
    const minutes=Number(z.slice(1,3))*60+Number(z.slice(4));
    if(minutes>840)invalid();
    return ms-(z[0]==='-'?-1:1)*minutes*60000;
  }
  const d=new Date(year,month-1,day,hour,min,sec);
  if(d.getTime()<=0 || [d.getFullYear(),d.getMonth()+1,d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds()]
    .some((n,i)=>n!==[year,month,day,hour,min,sec][i]))invalid();
  return d.getTime();
}

export function parseBills(text,{review=false}={}){
  const headerLine=text.split(/\r?\n/,81).find(line=>line.includes('交易时间')&&line.includes('收/支'));
  const delimiter=[',','\t',';'].find(c=>headerLine?.split(c).some(s=>s.trim().replaceAll('"','')==='交易对方'));
  if(!delimiter){
    // Generic exports require named columns. Never infer direction or a missing currency.
    const first=text.split(/\r?\n/,1)[0];
    const sep=[',','\t',';'].find(c=>first.includes(c));
    if(!sep)invalid();
    const [head,...data]=records(text,sep);
    const names=head.map(k=>k.toLowerCase());
    if(new Set(names).size!==head.length||!['time','merchant','direction','amount'].every(k=>names.includes(k))||!data.length||data.length>500)invalid();
    const bills=[],excluded=[];
    for(const [i,row] of data.entries()){
      if(row.length!==head.length)invalid();
      const get=k=>row[names.indexOf(k)]||'';
      const record=i+1,direction=get('direction').toLowerCase(),currency=get('currency').toUpperCase();
      if(!['income','expense'].includes(direction)){excluded.push({record,reason:'directionUnknown'});continue;}
      if(currency&&!SUPPORTED_CURRENCIES.includes(currency)||get('merchant').length>160||get('amount').length>48)invalid();
      let time=0;
      try{time=localTime(get('time'));}catch(e){if(!review)throw e;}
      const id=get('order_id');
      if(id&&!/^[a-zA-Z0-9_-]{5,100}$/.test(id))invalid();
      bills.push({record,key:id?'generic:'+id:'',merchant:get('merchant'),amount:get('amount'),direction,currency,time});
    }
    return {bills,excluded,duplicates:0,skipped:excluded.length,format:'generic_csv'};
  }
  const rows=records(text,delimiter);
  const header=rows.findIndex(r=>r.includes('交易时间') && r.includes('交易对方') && r.includes('收/支'));
  if(header<0 || header>80)invalid();
  const fields=rows[header];
  const col=(...names)=>{
    const hits=fields.flatMap((v,i)=>names.includes(v)?[i]:[]);
    if(hits.length>1)invalid();
    return hits[0]??-1;
  };
  const time=col('交易时间'), merchant=col('交易对方'), direction=col('收/支'),
    amount=col('金额','金额(元)','金额（元）'),status=col('当前状态','交易状态'),order=col('交易单号','交易订单号','交易号'),
    currency=col('币种','货币','交易币种');
  if(amount<0 || status<0 || order<0)invalid();
  const source=fields[order]==='交易单号'?'wechat':'alipay';
  const accepted=new Map();
  const excluded=[];
  let duplicates=0;
  for(const [index,row] of rows.slice(header+1).entries()){
    if(row.length>fields.length && row.slice(fields.length).some(Boolean))invalid();
    const record=index+1;
    if(!['支付成功','交易成功','已收钱','已转账','收款成功','转账成功','已存入零钱','对方已收钱'].includes(row[status])){
      excluded.push({record,reason:'stateUnknown'});continue;
    }
    if(!['收入','支出'].includes(row[direction])){
      excluded.push({record,reason:'directionUnknown'});continue;
    }
    const id=row[order], name=row[merchant], code=row[currency]||'';
    // RegExp.test coerces a missing column to the string "undefined".
    if(!id || (currency>=0 && currency>=row.length)){
      if(!review)invalid();
      excluded.push({record,reason:!id?'orderMissing':'shortRow'});continue;
    }
    if(!/^[a-zA-Z0-9_-]{5,100}$/.test(id) || /^\d+[eE][+-]?\d+$/.test(id) ||
      name===undefined || (!name && !review) || name.length>160 || unsafe.test(name) || (code && !SUPPORTED_CURRENCIES.includes(code)))invalid();
    const raw=row[amount]||'';
    if(/^[¥￥]/.test(raw) && code && !['CNY','JPY'].includes(code))invalid();
    const value=raw.replace(/^[¥￥]\s*/,'');
    let occurred;
    try{occurred=localTime(row[time]);}
    catch(error){if(!review||error.message!=='invalid')throw error;occurred=0;}
    const bill={key:source+':'+id,merchant:name,time:occurred,currency:code,amount:value,
      direction:row[direction]==='收入'?'income':'expense'};
    if(accepted.has(id)){
      const {record,...prior}=accepted.get(id);
      if(!occurred || JSON.stringify(prior)!==JSON.stringify(bill))invalid();
      duplicates++;
    }else accepted.set(id,{...bill,record:index+1});
  }
  if((!accepted.size && !(review && excluded.length)) || accepted.size>500)invalid();
  return {bills:[...accepted.values()],duplicates,skipped:excluded.length,excluded};
}

export async function digest(data){
  const bytes=await crypto.subtle.digest('SHA-256',data);
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}

export async function prepare(bills,subject,selected,existing,categories={},{review=false}={}){
  if(!subject || !bills.length)invalid();
  const known=new Set(Object.values(existing).map(fingerprint));
  const history=new Map();
  for(const tx of Object.values(existing)){
    const category=categories[tx.category_id];
    if(tx.status!=='active'||category?.status!=='active'||!['both',tx.direction].includes(category.applies_to))continue;
    const key=JSON.stringify([tx.direction,tx.merchant]);
    history.set(key,history.has(key)&&history.get(key)!==category.id?'':category.id);
  }
  const seen=new Set();
  const items=[],issues=[];
  let duplicates=0;
  for(const b of bills){
    const currency=b.currency || selected;
    const amount=SUPPORTED_CURRENCIES.includes(currency)?validateAmountText(b.amount,'',currency):null;
    const field=!amount?'currency':!amount.valid?'amount':
      !Number.isSafeInteger(b.time)||b.time<=0?'time':
      !b.merchant||unsafe.test(b.merchant)||b.merchant.length>160?'merchant':'';
    if(field){
      if(!review)invalid();
      b.selected=false;
      issues.push({bill:b,field});
      continue;
    }
    if(!['income','expense'].includes(b.direction))invalid();
    const id='bill_'+await digest(new TextEncoder().encode(JSON.stringify([subject,b.key||crypto.randomUUID()])));
    const category_id=b.category_id??history.get(JSON.stringify([b.direction,b.merchant]))??'';
    if(category_id&&(categories[category_id]?.status!=='active'||!['both',b.direction].includes(categories[category_id].applies_to)))invalid();
    const item=normalizeTransaction({id,category_id,direction:b.direction,merchant:b.merchant,currency,amount_minor:amount.amountMinor,
      amount_exponent:amount.amountExponent,occurred_at_ms:b.time,source_kind:'manual',reconciliation_state:'confirmed',
      status:'active',revision:0,sync_version:0,created_at:timestamp(),updated_at:timestamp()});
    if(!item)invalid();
    if(existing[id] || seen.has(id)){duplicates++;continue;}
    seen.add(id);
    items.push({item,payload:transactionPayload(item),bill:b,similar:known.has(fingerprint(item))});
    known.add(fingerprint(item));
  }
  return {items,duplicates,issues};
}

function fingerprint(item){
  return JSON.stringify([item.occurred_at_ms,item.currency,item.amount_minor,item.direction,item.merchant]);
}
