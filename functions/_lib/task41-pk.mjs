import { catalog, gradeQuestion, COURSE_VERSION } from './task26-catalog.mjs';
import { LearningError } from './task26-mastery.mjs';
import { hasLanguageEntitlement } from './task15-model.mjs';
import { emitSystemNotification } from './task34-notifications.mjs';

const commands = {
  create: ['language','mode','kind','count','seconds'], join: ['invite'],
  sync: ['id','revision'], ready: ['id'], leave: ['id'], report: ['id','reason'],
  answer: ['id','ticket','choice'], history: ['before']
};
function check(value, message='对战参数无效', status=400) {
  if (!value) throw new LearningError(message,status,'pk_invalid');
}
function shuffle(values) {
  const random = crypto.getRandomValues(new Uint32Array(values.length));
  for (let i=values.length-1;i>0;i--) {
    const j=random[i]%(i+1);
    [values[i],values[j]]=[values[j],values[i]];
  }
  return values;
}
function deck({language,kind,count}) {
  const pool=catalog(language).flatMap(p=>p.kind==='vocabulary'?p.questions.filter(q=>q.kind===kind):[]);
  check(pool.length>=count);
  return shuffle(pool).slice(0,count).map(q=>{
    const alternatives=[...new Set(pool.map(x=>x.answers[0]).filter(x=>!gradeQuestion(q,x,language)))];
    const options=shuffle([q.answers[0],...shuffle(alternatives).slice(0,3)]);
    return {ticket:crypto.randomUUID(),prompt:q.prompt,options,key:options.findIndex(x=>gradeQuestion(q,x,language))};
  });
}
const player=()=>({start:0,index:0,answers:[],score:0});
const sides=['host','guest'];
const opposite=side=>side==='host'?'guest':'host';
const deadline=(g,p)=>p.start+(p.index+1)*g.seconds*1000;
function advance(g,now) {
  if (g.mode==='live') {
    const a=g.host,b=g.guest;
    while (a.start && b.start && a.index<g.count) {
      const both=a.answers[a.index] && b.answers[b.index];
      if (!both && now<deadline(g,a)) break;
      for (const p of [a,b]) {
        if (p.answers[p.index]?.correct) p.score++;
        p.index++;
        if (both) p.start=now-p.index*g.seconds*1000;
      }
    }
  } else {
    for (const side of sides) {
      const p=g[side];
      while (p.start && p.index<g.count && now>=deadline(g,p)) p.index++;
    }
  }
  if (sides.every(s=>g[s].index===g.count)) {
    return g.host.score===g.guest.score?'draw':g.host.score>g.guest.score?'host':'guest';
  }
  return null;
}
function view(row,g,questions,side,now) {
  const me=g[side], i=me.index, final=['host','guest','draw'].includes(row.outcome);
  const show=final || (!row.outcome && g.mode==='live');
  const players=sides.map(s=>{
    const p=g[s];
    return {name:s==='host'?'青松':'白露',present:!!row[s],ready:!!p.start,
      progress:show?p.index+Number(!!p.answers[p.index]):undefined,done:p.index===g.count,score:show?p.score:undefined,
      answered:final?p.answers.filter(Boolean).length:undefined};
  });
  const previous=me.answers[i-1];
  const lastResult=g.mode==='live' && i>0 && !row.outcome
    ? previous?.correct ? 'correct' : previous ? 'incorrect' : 'timeout'
    : undefined;
  const q=questions[i], active=!row.outcome && me.start && (g.mode==='async'||g.guest.start);
  return {id:row.id,now,revision:row.revision,language:row.language,mode:g.mode,kind:g.kind,
    count:g.count,seconds:g.seconds,expires:row.expires,players,side,forfeit:g.forfeit,
    invite:!row.guest && !row.outcome && side==='host'?row.invite:undefined,
    result:row.outcome===side?'win':row.outcome===opposite(side)?'loss':row.outcome,
    lastResult, last:lastResult ? {correct:'答对了 · +1',incorrect:'上题答错',timeout:'上题超时'}[lastResult] : undefined,
    index:i,deadline:active && q?deadline(g,me):null,
    question:active && q?{ticket:q.ticket,prompt:q.prompt,options:q.options,locked:!!me.answers[i]}:null,
    review:final?questions.map((x,n)=>({prompt:x.prompt,correct:x.options[x.key],
      chosen:x.options[me.answers[n]?.choice],ms:me.answers[n]?.ms})):undefined};
}
async function history(db,user,before) {
  check(before===undefined || Number.isSafeInteger(before));
  const [list,stats]=await db.batch([
    db.prepare(`SELECT id,language,created,expires,outcome,host=?1 AS mine,json_extract(game,'$.mode') AS mode
      FROM task41_matches WHERE (host=?1 OR guest=?1) AND created<?2 ORDER BY created DESC LIMIT 31`).bind(user,before??Number.MAX_SAFE_INTEGER),
    db.prepare(`SELECT language,count(*) AS total,sum(outcome='draw') AS draws,
      sum((host=?1 AND outcome='host') OR (guest=?1 AND outcome='guest')) AS wins
      FROM task41_matches WHERE (host=?1 OR guest=?1) AND outcome IN ('host','guest','draw') GROUP BY language`).bind(user)
  ]);
  return {rooms:list.results.slice(0,30),before:list.results.length>30?list.results[29].created:null,stats:stats.results};
}
export async function pk(context,actor,input) {
  const db=context.env.WYJ_DB,user=actor.id,op=input?.op;
  check(typeof op==='string' && Object.hasOwn(commands,op) && Object.keys(input).every(k=>k==='op'||commands[op].includes(k)));
  if (op==='history') return history(db,user,input.before);
  const access=language=>check(hasLanguageEntitlement(actor,language),'当前账户没有该语言权益',403);
  if (op==='create') {
    const {language,mode,count,seconds,kind}=input;
    check(['english','japanese'].includes(language) && ['live','async'].includes(mode) &&
      [5,10,15].includes(count) && [10,20,30].includes(seconds) && ['meaning',language==='english'?'spelling':'reading'].includes(kind));
    access(language);
    const now=Date.now(), id=crypto.randomUUID(),invite=crypto.randomUUID().replaceAll('-','').slice(-16).toUpperCase();
    const questions=deck(input),g={mode,count,seconds,kind,version:COURSE_VERSION,host:player(),guest:player()};
    const expires=now+(mode==='live'?1800000:86400000);
    const saved=await db.prepare(`INSERT INTO task41_matches(id,invite,host,language,created,expires,snapshot,game)
      SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM task41_matches WHERE host=? AND created>?)<8`)
      .bind(id,invite,user,language,now,expires,JSON.stringify(questions),JSON.stringify(g),user,now-600000).run();
    check(saved.meta.changes,'十分钟内最多创建八场',429);
    return view({id,invite,host:user,language,expires,revision:1,outcome:null},g,questions,'host',now);
  }
  const joining=op==='join';
  check(joining?typeof input.invite==='string' && /^[A-F0-9]{16}$/.test(input.invite):
    typeof input.id==='string' && /^[a-f0-9-]{36}$/.test(input.id));
  for(let retry=0;retry<5;retry++) {
    const row=await (joining?db.prepare('SELECT * FROM task41_matches WHERE invite=?').bind(input.invite):
      db.prepare('SELECT * FROM task41_matches WHERE id=? AND (host=? OR guest=?)').bind(input.id,user,user)).first();
    check(row,'未找到可访问的对战',404);
    const now=Date.now(),side=row.host===user?'host':'guest';
    if (joining) {
      check(side!=='host','不能加入自己的邀请',409);
      check(!row.outcome && now<row.expires && (!row.guest || row.guest===user),'邀请已失效或房间已满',409);
    }
    access(row.language);
    const g=JSON.parse(row.game),questions=JSON.parse(row.snapshot),p=g[side];
    if (op==='report') {
      check(row.guest && ['异常答题','邀请滥用','其他违规'].includes(input.reason));
      await db.prepare('INSERT OR IGNORE INTO task41_reports VALUES(?,?,?,?,?)').bind(row.id,user,input.reason,row.revision,now).run();
      return {reported:true};
    }
    if (row.outcome) {
      check(op==='sync' || (op==='answer' && p.answers.some(a=>a?.ticket===input.ticket && a.choice===input.choice)),'对战已结束',409);
      return view(row,g,questions,side,now);
    }
    const originalGuest=row.guest;
    row.outcome=advance(g,Math.min(now,row.expires)) || (now>=row.expires?'expired':null);
    if (!row.outcome) {
      if (joining) row.guest=user;
      if (op==='ready' && !p.start) {
        check(now+g.count*g.seconds*1000<row.expires,'剩余时间不足，请重新创建',409);
        p.start=now;
        if (g.mode==='live' && g[opposite(side)].start) g.host.start=g.guest.start=now;
      }
      if (op==='leave') {
        if (row.guest && g.host.start && g.guest.start) {
          g.forfeit=side;
          row.outcome=opposite(side);
        } else row.outcome='cancelled';
      }
      if (op==='answer') {
        const {ticket,choice}=input;
        check(Number.isInteger(choice) && choice>=0 && choice<4 && typeof ticket==='string');
        if (!p.answers.some(a=>a?.ticket===ticket && a.choice===choice)) {
          check(p.start && (g.mode==='async'||g[opposite(side)].start) && questions[p.index]?.ticket===ticket &&
            !p.answers[p.index] && now<deadline(g,p),'题目已锁定或已超时',409);
          const correct=choice===questions[p.index].key;
          p.answers[p.index]={ticket,choice,correct,ms:now-deadline(g,p)+g.seconds*1000};
          if (g.mode==='async') {
            if (correct) p.score++;
            p.index++;
            p.start=now-p.index*g.seconds*1000;
          }
          row.outcome=advance(g,now);
        }
      }
    }
    const game=JSON.stringify(g);
    if (!row.outcome && game===row.game && row.guest===originalGuest) {
      if (op==='sync' && input.revision===row.revision) return {unchanged:true,now};
      return view(row,g,questions,side,now);
    }
    // The revision serializes joins, answers, clock advancement and settlement in one write.
    const saved=await db.prepare(`UPDATE task41_matches SET guest=?,game=?,outcome=?,settled=?,revision=revision+1
      WHERE id=? AND revision=? AND outcome IS NULL`).bind(row.guest,game,row.outcome,row.outcome?now:null,row.id,row.revision).run();
    if (!saved.meta.changes) continue;
    row.revision++;
    if (row.guest && ['host','guest','draw'].includes(row.outcome)) {
      context.waitUntil(Promise.all(sides.map(s=>emitSystemNotification(context,{
        userId:row[s],sourceEvent:'vocabulary_pk',eventKey:'pk:'+row.id+':'+s,
        template:{id:'pk_settled'},
        title:'单词PK 已结算',body:'可在语言学习的单词PK中查看本场战绩和错题。',mandatory:false,prefKey:'system_announcements',
        actionRoute:'/language/'+row.language,actionLabel:'查看学习'
      }))));
    }
    return view(row,g,questions,side,now);
  }
  throw new LearningError('状态已更新，请重试',409,'pk_busy');
}
