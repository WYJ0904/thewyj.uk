import { displayLanguage } from "./locale.js?release=20261220-aeris-acceptance-84";

const captions = {
  study:['学习战绩','Study progress','学習記録'],
  streak:['连续打卡','Daily streak','連続学習'],
  battle:['我的对战成绩','My battle score','自分の対戦成績'],
  answers:['已作答','Answers','解答数'],
  rounds:['轮练习','practice rounds','練習回数'],
  days:['天','days','日'],
  points:['得分','Points','得点'],
  preview:['制作海报','Create poster','ポスターを作成'],
  save:['保存图片','Save image','画像を保存'],
  privacy:['只在本机生成，仅含下方数字和标题。','Made on this device. Only the numbers and captions below are included.','この端末で作成します。下の数値と見出しのみを含みます。'],
  close:['关闭','Close','閉じる'],
  failure:['暂时无法生成图片。','Could not create the image.','画像を作成できませんでした。'],
};
const text = key => captions[key][{'zh-CN':0,en:1,ja:2}[displayLanguage()]];
const safe = value => Number.isSafeInteger(value) && value >= 0;

// Accept only counters. Do not render profiles, names, room IDs, practice text, dates or links.
export function posterCanvas(kind, value, total) {
  if (!['study','streak','battle'].includes(kind) || !safe(value) ||
      (kind !== 'streak' && !safe(total))) throw new TypeError('Invalid counters');
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = 1350;
  const c = canvas.getContext('2d');
  const colors = {study:['#142b51','#31659a','#83f1cf'],streak:['#4c2257','#ad5055','#ffd593'],battle:['#201d52','#6047b8','#b5eeff']}[kind];
  const sky = c.createLinearGradient(0,0,740,1350);
  sky.addColorStop(0,colors[0]); sky.addColorStop(1,colors[1]);
  c.fillStyle=sky; c.fillRect(0,0,1080,1350);
  const circle = (x,y,r,fill) => { c.fillStyle=fill; c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill(); };
  for (let i=0;i<72;i++) circle((i*193)%1080,(i*i*131)%1110,1+i%3,'#ffffff42');
  circle(804,904,160,colors[2]);
  for(let layer=0;layer<4;layer++){
    c.fillStyle=[colors[1],colors[0]+'9c',colors[0], '#09152e'][layer];
    c.beginPath(); c.moveTo(0,1350);
    for(let x=0;x<=1080;x+=4)c.lineTo(x,905+layer*80+80*Math.sin(x/204+layer)+27*Math.cos(x/103+layer*2));
    c.lineTo(1080,1350); c.fill();
  }
  const line = (s,y,size,color='#fff',weight=600) => {
    c.fillStyle=color; c.font=weight+' '+size+'px system-ui, sans-serif';
    c.fillText(s,88,y,902);
  };
  line('A E R I S',132,45,colors[2]);
  line(text(kind),316,80);
  const metric = kind==='battle' ? value+' / '+total : String(value);
  line(metric,570,204);
  const subtitle=kind==='study' ? text('answers')+'   ·   '+total+' '+text('rounds') : text(kind==='streak'?'days':'points');
  line(subtitle,670,48,colors[2],500);
  line('Aeris    /    '+String(['study','streak','battle'].indexOf(kind)+1).padStart(2,'0'),1250,36,'#ffffffad',500);
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',text(kind)+' '+metric+' '+subtitle);
  return canvas;
}

export function posterButton(kind,value,total) {
  const btn=document.createElement('button');
  btn.type='button'; btn.className='button-secondary'; btn.dataset.poster=kind;
  btn.textContent=text(kind)+' · '+text('preview');
  btn.onclick=()=>{
    const dialog=document.createElement('dialog');
    dialog.className='progress-poster';
    dialog.setAttribute('aria-label',text(kind));
    const notice=document.createElement('p'), close=document.createElement('button');
    notice.textContent=text('privacy');
    close.type='button'; close.className='button-secondary'; close.textContent=text('close');
    dialog.append(notice);
    try {
      const canvas=posterCanvas(kind,value,total);
      const save=document.createElement('a');
      save.className='primary'; save.textContent=text('save');
      save.download='Aeris-'+kind+'.png';
      save.href=canvas.toDataURL('image/png');
      dialog.append(canvas,save);
    } catch { notice.textContent=text('failure'); }
    dialog.append(close);
    const dismiss=()=>dialog.close();
    close.onclick=dismiss;
    const signal=new AbortController();
    for(const event of ['aeris-room-logout','aeris-room-switch','pagehide'])window.addEventListener(event,dismiss,{signal:signal.signal});
    dialog.onclose=()=>{ signal.abort(); dialog.remove(); if(btn.isConnected)btn.focus(); };
    document.body.append(dialog);
    dialog.showModal();
  };
  return btn;
}
