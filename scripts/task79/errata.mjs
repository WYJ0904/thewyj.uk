// Apply corrections to compiled objects only. The six immutable source series
// remain the inputs for reproducing archived versions, never the import list.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {compile} from './packs.mjs';
import {checkpoints} from './checkpoints.mjs';
import {foundations} from './foundations.mjs';
import {studio} from './studio.mjs';
import {bridge} from './bridge.mjs';
import {transfer} from './transfer.mjs';
import {validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';

const revisions={
  'read-jlpt-n2'(lesson){
    lesson(2).review_tasks[0]='把两份通知合并为一条日文当日指南，分别列出更改后的开场、解说、入场截止和闭场四个时间，说明雨天取消的项目。';
  },
  'path-cefr-a1'(lesson){
    const l=lesson(5),q=l.exercises[2];
    q.prompt='Where does the speaker ask you to look for the book?';
    q.explanation='Look under the sofa 指示到沙发下面找书。原文只交代找书的位置，没有确认书就在那里。';
    l.review_tasks[1]='指出原文中说明去哪里找书的词组。';
  },
  'path-cefr-b1'(lesson){
    const l=lesson(4),q=l.exercises[2];
    q.prompt='Which way of getting to meetings is the writer now used to?';
    q.explanation='I’m used to walking there 表示已习惯步行去开会。文中没有比较现在各种出行方式的频率。';
    l.review_tasks[1]='分别找出表示过去经常开车和现在已习惯步行的结构。';
  },
  'path-jlpt-n4'(lesson){
    const l=lesson(5),q=l.exercises[2];
    q.payload.passage='最初は地図が読めませんでした。今は地図があれば一人で駅へ行けます。';
    q.prompt='根据原文，现在有了什么就能独自去车站？';
    q.explanation='地図があれば给出能独自去车站的一个条件。原文没有说缺少地图就一定做不到。';
    l.review_tasks[1]='抄出「あれば」前的词，说明它与独自去车站的关系。';
  },
  'path-starter'(lesson){
    const l=lesson(10),table=l.content_blocks[0];
    const old=l.summary;
    const note='わ行的わ和を分别写作ワ和ヲ。を作助词通常读 o，罗马字输入常用 wo。ん是拨音，独立占一拍。';
    l.summary=note;
    l.objectives=[note];
    l.content_blocks[1].body=note;
    table.title='わ行 わ・を ⇄ ワ・ヲ　拨音 ん ⇄ ン';
    table.items[1].reading='o';
    table.items[1].meaning='わ行 · 助词通常读 o，输入 wo';
    table.items[2].meaning='拨音 · 一拍';
    l.exercises[1].explanation='を / ヲ · 助词通常读 o，罗马字输入常用 wo。';
    l.exercises[2].explanation='ん / ン · 拨音 n，独立占一拍。';
    l.review_tasks[0]='默写わ行的わ和を及其片假名，再单列拨音ん和ン。分别说明助词を的读音和输入方法。';
    return {old,note};
  },
  'bridge-cefr-a2'(lesson){
    const q=lesson(2).exercises[0];
    q.prompt='Choose the sentence that uses the correct tense in standard written English for a single completed visit yesterday.';
    q.explanation='三项都有 yesterday。表示昨天完成的一次访问，标准书面英语用一般过去时 visited。现在完成时和一般现在时不适合这一语境。';
  },
  'bridge-starter'(lesson){
    lesson(2).exercises[1].prompt='选出日语「時間」的常用假名拼写。';
  },
  'stage-starter'(lesson){
    lesson(1).exercises[1].explanation='はな中的は读 ha，な读 na。は作主题助词时通常读 wa。';
  },
  'studio-jlpt-n1'(lesson){
    const l=lesson(1);
    l.content_blocks[1].body='用约三十至四十秒向同事转述，说清认同的方向、担忧和末句反问的作用。';
    l.review_tasks[1]='口语范例 · Speaking model · 発話例 — 発言者は評価基準を明らかにすることには反対していません。ただ、測りやすさが価値そのものと取り違えられるのではないかと心配しています。最後に、試行錯誤をどの欄に書けばいいのかと問いかけることで、今の評価の枠からこぼれ落ちかねない努力に注意を促しています。';
    l.review_tasks[2]='口语核对 — 是否先交代不反对公开标准，再点出价值与可量化程度可能被混同，最后解释反问如何使人注意到难以入表的试错过程？时长仅供练习参考。';
  },
  'path-cefr-c2'(lesson){
    const a=lesson(5),b=lesson(6);
    const revise=(l,text,prompt,options,explanation,task)=>{
      const q=l.exercises[2];
      assert.equal(q.answer_spec.correct_option,'a');
      q.payload.passage=text;
      q.prompt=prompt;
      q.payload.options.forEach(o=>{o.text=options[o.id];});
      q.explanation=explanation;
      l.review_tasks[1]=task;
    };
    revise(a,
      '“Since the merger, costs have fallen.” The chair let the sentence stand but struck out the next two words, “as intended”. A temporary subsidy had taken effect on the very day the firms combined. The accounts record the fall to the penny. They are less forthcoming on the question of what, in the absence of the merger, the firms would have paid.',
      'Which distinction best explains why the chair could retain the sentence while qualifying its implication?',
      {a:'The timing and size of the fall are documented, but the merger’s contribution is unresolved.',
       b:'The date of the merger is secure, but even the direction of the cost change is in doubt.',
       c:'The subsidy is known to account for the entire fall, leaving only the board’s intentions uncertain.'},
      'Since 可以只陈述时间先后。to the penny 表示降幅有精确记录。补贴同时生效，账目又没有给出未合并时的反事实成本，因此不能把变化全部归给合并或补贴。',
      'Rewrite the chair’s sentence so it explicitly acknowledges the competing explanation without assigning it a numerical share.');
    revise(b,
      'Were it not for a letter dated 4 May, we might take the official account at face value. The minutes place the committee’s first discussion of relocation on 12 May. “What a relief,” the secretary wrote on the fourth, “to have got yesterday’s discussion of the move behind us.” Neither the participants nor the premises are named. The archivist has pencilled a question mark beside “first”, leaving the date itself untouched.',
      'What is the most precise reading of the archivist’s intervention?',
      {a:'The letter makes an earlier discussion plausible, without establishing that the same committee discussed the same move.',
       b:'The date of the recorded meeting must be amended because the letter describes it as having occurred on 3 May.',
       c:'The absence of names removes any reason to question the priority claimed in the minutes.'},
      '问号标在 first 旁，质疑的是首次讨论的说法。信件暗示五月三日有过讨论，但参与者和地点未具名。它提供调查线索，既未推翻十二日的会议日期，也不足以确认是同一场合。',
      'Draft a two-sentence catalogue note distinguishing what the dated letter attests from what still requires corroboration.');
  }
};

export async function editions(){
  const old=(await Promise.all([compile(),checkpoints(),foundations(),studio(),bridge(),transfer()])).flat();
  assert.equal(new Set(old.map(p=>p.pack_key)).size,48);
  const active=structuredClone(old),changed=[],rows=[];
  for(const p of active){
    const edit=revisions[p.pack_key];
    if(edit){
      assert.equal(p.version_num,1);
      assert.equal(p.id,p.pack_key+'-v1');
      const units=p.courses[0].units;
      const result=edit(n=>units.flatMap(u=>u.lessons).find(l=>l.id===p.pack_key+'-l'+n));
      if(result)for(const u of units)u.objectives=u.objectives.map(x=>x===result.old?result.note:x);
      Object.assign(p,{id:p.pack_key+'-v2',version:'1.0.1',version_num:2,published_at:'2026-12-20T02:46:00+08:00'});
      changed.push(p);
    }
    const {contentSha256}=await validateContentPack(p);
    rows.push({file:p.id+'.json',pack_key:p.pack_key,version:p.version,version_num:p.version_num,content_sha256:contentSha256});
  }
  assert.equal(changed.length,Object.keys(revisions).length);
  return {old,active,changed,rows};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {active,changed,rows}=await editions();
  const dir=resolve(import.meta.dirname,'../../.wrangler/task79-recommended');
  await mkdir(join(dir,'packs'),{recursive:true});
  for(const p of active)await writeFile(join(dir,'packs',p.id+'.json'),JSON.stringify(p,null,2)+'\n');
  await writeFile(join(dir,'recommended.json'),JSON.stringify(rows,null,2)+'\n');
  console.log('Active',active.length,'upgraded',changed.length,dir);
}
