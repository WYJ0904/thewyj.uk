import assert from 'node:assert/strict';
import test from 'node:test';
import { scan, canScan, suggestion, jpeg } from '../functions/_lib/task83b.mjs';
import { parseBills, decodeCsv, prepare } from '../js/finance/bill-import.js';
const csv='微信支付账单\r\n交易时间,交易对方,收/支,金额(元),当前状态,交易单号\r\n';
const row='2026-12-17 08:30:24,"Demo, ""A""",支出,¥12.34,支付成功,0000123456789012345678\t\r\n';
const ali='交易时间,交易对方,收/支,金额（元）,交易状态,交易订单号,币种\n2026-12-17 08:01:04,Example,收入,"1,234",交易成功,1234567890,JPY\n';
const fixture={amount:'65.40',currency:'USD',currencyEvidence:'$',merchant:'Example',direction:'expense'};
test('strict decoding and CSV syntax',()=>{
  assert.equal(decodeCsv(Uint8Array.of(0xbd,0xbb,0xd2,0xd7)),'交易');
  assert.equal(decodeCsv(Buffer.from('\ufeff'+csv)),csv);
  assert.throws(()=>decodeCsv(new Uint8Array(2000001)));
  for(const bad of ['','\0','"unterminated',row.replace('"Demo','"Demo"oops'),row.replace('12-17','02-30'),
    row.replace('Demo','=SUM(A1)'),row.replace('Demo','+CMD'),row.replace('Demo','A\u202eB'),row.replace('支付成功','交易关闭')]){
    assert.throws(()=>parseBills(csv+bad));
  }
  assert.throws(()=>parseBills(csv.replace('交易单号','交易单号,交易单号')+row));
});
test('Chinese export formats, explicit currency, precision and duplicate identity',async()=>{
  const {bills,duplicates,skipped}=parseBills(csv+row+row+row.replace('支付成功','已退款'));
  assert.equal(duplicates,1);assert.equal(skipped,1);
  assert.equal(bills[0].merchant,'Demo, "A"');
  assert.throws(()=>parseBills(csv+row+row.replace('12.34','12.35')));
  await assert.rejects(prepare(bills,'abc','',{}));
  await assert.rejects(prepare(bills,'abc','JPY',{}));
  const {items}=await prepare(bills,'abc','CNY',{});
  assert.equal(items[0].payload.amount_minor,1234);
  const other=await prepare(bills,'other','CNY',{});
  assert.notEqual(items[0].item.id,other.items[0].item.id);
  assert.equal((await prepare(bills,'abc','USD',{[items[0].item.id]:items[0].item})).items.length,0);
  const alipay=await prepare(parseBills(ali).bills,'abc','CNY',{});
  assert.equal(alipay.items[0].payload.amount_minor,1234);
  assert.equal(alipay.items[0].payload.amount_exponent,0);
  for(const amount of ['0','1e3','1.234','-1','999999999999','1,23']){
    await assert.rejects(prepare([{...bills[0],amount}],'abc','CNY',{}));
  }
});
test('distinct orders remain reviewable at identical timestamps and explicit offsets',async()=>{
  const text=csv+Array.from({length:500},(_,i)=>row.replace('0000123456789012345678',String(10000+i))).join('');
  const {items}=await prepare(parseBills(text).bills,'demo','CNY',{});
  assert.equal(items.length,500);
  assert.equal(items.filter(r=>r.similar).length,499);
  const zoned=parseBills((csv+row).replace('08:30:24','08:30:24+08:00')).bills;
  assert.equal(zoned[0].time,Date.UTC(2026,11,17,0,30,24));
});
test('vision fails closed without catalog or consent and rejects links and fake images',async()=>{
  assert.equal(canScan({TASK83B_IMPORT:'1',TASK83B_VISION_REVIEWED:'1',TASK70_AI_ENABLED:'true',FINANCE_AI_ENABLED:'true',AI:{run(){}}}),false);
  for(const input of ['https://example.org','abcd','/9j/2Q==','a'.repeat(700001)])assert.throws(()=>jpeg(input));
  const ctx={env:{},request:{headers:new Headers({'X-Idempotency-Key':crypto.randomUUID()})}};
  const payload={confirm:true,revision:1,image:'aaa'};
  await assert.rejects(scan(ctx,{},payload),{code:'receipt_disabled'});
  await assert.rejects(scan(ctx,{},payload,{ready:()=>true,config:()=>({available:true,consent:{enabled:1,revision:2}})}),{code:'receipt_consent'});
  await assert.rejects(scan(ctx,{},{...payload,confirm:false}),{code:'receipt_invalid'});
});
test('strict receipt suggestion, no currency inferred from a symbol',()=>{
  const read=fields=>suggestion({response:JSON.stringify({...fixture,...fields})});
  assert.equal(read({}).currency,'');
  assert.equal(read({}).time,'');
  assert.equal(read({time:'2026-02-30T12:34:56'}).time,'');
  assert.equal(read({time:'2026-12-17T12:34:56'}).time,'2026-12-17T12:34:56');
  assert.equal(read({currencyEvidence:'USD'}).currency,'USD');
  for(const bad of [{amount:1},{amount:'123.000'},{direction:'refund'},{action:'credit'},{merchant:'\0'},
    {currency:'JPY',currencyEvidence:'JPY'}])assert.throws(()=>read(bad));
});

test('mixed CSV keeps invalid records out of totals and requires a second review',async()=>{
  const second=row.replace('5678','9191').replace('12.34','12.345');
  const third=row.replace('5678','9292').replace('12-17','02-30');
  const {bills}=parseBills(csv+row+second+third,{review:true});
  const review=existing=>prepare(bills,'demo','CNY',existing,{},{review:true});
  const {items,issues}=await review({});
  assert.equal(items.length,1);
  assert.deepEqual(issues.map(r=>[r.bill.record,r.field]),[[2,'amount'],[3,'time']]);
  const saved={[items[0].item.id]:items[0].item};
  bills[1].amount='8.64';
  const remaining=await review(saved);
  assert.equal(remaining.duplicates,1);
  assert.equal(remaining.items.length,1);
  assert.equal(remaining.items[0].item.amount_minor,864);
  assert.equal(remaining.items[0].bill.selected,false);
  assert.equal(remaining.issues.length,1);
  assert.throws(()=>parseBills(csv+row+row.replace('12.34','12.35'),{review:true}));
  assert.throws(()=>parseBills(csv+row+second.replace('Demo','=CMD'),{review:true}));
});

test('truncated export columns cannot create synthetic order keys or use fallback currency',async()=>{
  const cut='2026-12-17 08:30,Demo,支出,1,支付成功';
  assert.throws(()=>parseBills(csv+cut));
  const only=parseBills(csv+cut,{review:true});
  assert.deepEqual(only.bills,[]);
  assert.deepEqual(only.excluded,[{record:1,reason:'orderMissing'}]);
  const mixed=parseBills(csv+row+cut+'\r\n'+cut+',\r\n'+row.replace('支付成功','退款成功')+row.replace('支出','不计收支'),{review:true});
  assert.deepEqual(mixed.excluded.map(x=>[x.record,x.reason]),[[2,'orderMissing'],[3,'orderMissing'],[4,'stateUnknown'],[5,'directionUnknown']]);
  const preview=await prepare(mixed.bills,'demo','CNY',{});
  assert.deepEqual(preview.items.map(x=>x.item.amount_minor),[1234]);
  const aliCut=parseBills(ali+ali.split('\n')[1].replace('7890,JPY','7891'),{review:true});
  assert.deepEqual(aliCut.excluded,[{record:2,reason:'shortRow'}]);
  assert.equal(aliCut.bills.length,1);
});

test('quoted multiline memo, semicolon delimiter, empty merchant repair and footer',async()=>{
  const text='支付宝\r\n交易时间;交易对方;收/支;金额;交易状态;交易订单号;备注\r\n'+
    '2026-12-17 08:30;;收入;8.90;交易成功;0012345;"one;\r\ntwo"\r\n合计一笔';
  const {bills,excluded}=parseBills(text,{review:true});
  assert.deepEqual(excluded,[{record:2,reason:'stateUnknown'}]);
  const review=()=>prepare(bills,'demo','CNY',{},{},{review:true});
  const first=await review();
  assert.equal(first.items.length,0);
  assert.equal(first.issues[0].field,'merchant');
  bills[0].merchant='Demo';
  const {items}=await review();
  assert.equal(items[0].bill.selected,false);
  assert.equal(items[0].payload.direction,'income');
  assert.equal(items[0].payload.amount_minor,890);
});
