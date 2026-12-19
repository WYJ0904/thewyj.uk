// Offline source compiler. Keep answers out of the static site and the Worker bundle.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {TASK49_LEVEL_TAXONOMY,validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';

function buildPack(level, title, description, lessons) {
  const {language,label,order}=TASK49_LEVEL_TAXONOMY.find(x=>x.code===level);
  const key='path-'+level.replace('_','-');
  const units=[];
  const size=level==='starter'? 5:3;
  for(let start=0;start<lessons.length;start+=size){
    const slice=lessons.slice(start,start+size);
    const n=units.length+1;
    units.push({id:key+'-u'+n,unit_order:n, title:slice[0].title+' · '+slice.at(-1).title,
      summary:slice.map(x=>x.title).join(' / '),objectives:slice.map(x=>x.summary),estimated_minutes:10*slice.length,
      lessons:slice.map((lesson,i)=>{
        const id=key+'-l'+(start+i+1);
        const k=language+':path:'+id;
        return {...lesson,id,lesson_order:i+1,estimated_minutes:10,min_pass_accuracy:0.65,
          objectives:[lesson.summary],knowledge_ids:[k],prerequisite_lesson_id:'',
          exercises:lesson.exercises.map((exercise,j)=>({
            ...exercise,id:id+'-q'+(j+1),exercise_order:j+1,difficulty:Math.min(5,Math.max(1,order%10)),
            points:10,knowledge_id:k,knowledge_label:lesson.title,
          }))};
      }),
    });
  }
  const course={id:key+'-core',language,category:level==='starter'?'kana':'graded',
    level_code:level,level_label:level==='starter'?'五十音 · Kana':label,title,subtitle:label+' · '+lessons.length+' lessons',
    description,target_audience:language==='japanese'?'日语学习者 · '+label:'英语学习者 · '+label,
    objectives:units.map(x=>x.summary),estimated_minutes:lessons.length*10,sort_order:order+1,units};
  return {schema_version:1,id:key+'-v1',pack_key:key,version:'1.0.0',version_num:1,language,
    level_code:level,level_label:course.level_label,title,author:'Aeris',provider:'Aeris Original Curriculum',
    source_url:'https://thewyj.uk/curriculum',license_type:'Aeris original',commercial_allowed:true,
    attribution_required:false,license_notice:'Aeris 原创分级练习，非官方考试题或认证课程。',
    redistribution_notes:'供 Aeris 课程使用。',published_at:'2026-12-20T00:00:00+08:00',courses:[course]};
}

function choose(type,prompt,alternatives,explanation,seed,passage=''){
  assert.equal(new Set(alternatives).size,3,prompt);
  const offset=seed%3;
  const options=alternatives.map((_,i)=>({id:'abc'[i],text:alternatives[(i+3-offset)%3]}));
  return {exercise_type:type,prompt,instruction:'选择一项 · Choose one · 一つ選んでください',
    payload:{options,...(passage?{passage}:{})},answer_spec:{type:'single_choice',correct_option:options[offset].id},explanation};
}

function graded(line,language,index){
  const fields=line.split('｜');
  assert.equal(fields.length,9,line);
  const [title,rule,example,translation,cloze,passage,question,answers,reason]=fields;
  const pattern=/［([^］]+)］/u;
  const bank=cloze.match(pattern)[1].split('／');
  const chunks=example.split('/');
  assert.ok(chunks.length>=3 && new Set(chunks).size===chunks.length);
  const separator=language==='english'?' ':'';
  const sentence=chunks.join(separator);
  const tiles=chunks.map((text,i)=>({id:'t'+((i+index)%chunks.length),text}));
  const shuffled=[...tiles.slice(1),tiles[0]];
  if(index%2)shuffled.reverse();
  assert.notDeepEqual(shuffled,tiles);
  const seed=Array.from(title).reduce((n,x)=>n+x.codePointAt(0),index);
  return {title,summary:rule,content_blocks:[
    {kind:'explanation',title:sentence,body:translation},
    {kind:'explanation',title,body:rule},
  ],review_tasks:['合上例句，按原意复述：'+translation,'指出阅读中支持答案的原词：'+question],
    exercises:[
      choose('grammar',cloze.replace(pattern,'____'),bank,cloze.replace(pattern,bank[0])+' '+rule,seed),
      {exercise_type:'sentence_order',prompt:translation,instruction:'按原例排序 · Rebuild the example · 例文の順に並べましょう',
       payload:{tiles:shuffled,word_separator:separator},answer_spec:{type:'sentence_order',expected_ids:tiles.map(x=>x.id)},
       explanation:sentence+' '+translation},
      choose('reading',question,answers.split('／'),reason,seed+1,passage),
    ]};
}

const kanaRows=[
  ['あいうえお','a i u e o','あお','蓝色','あ和お的右侧笔画不同，先读出两个元音再连起来。'],
  ['かきくけこ','ka ki ku ke ko','かき','柿子','か和き起始音相同，元音从 a 变为 i。'],
  ['さしすせそ','sa shi su se so','すし','寿司','し常写成 shi。片假名シ的长笔画向右上挑。'],
  ['たちつてと','ta chi tsu te to','ちち','父亲','ち读 chi，つ读 tsu。片假名ツ的长笔画向左下。'],
  ['なにぬねの','na ni nu ne no','ねこ','猫','ね与ぬ都有小圈。ね的左边先写一竖。'],
  ['はひふへほ','ha hi fu he ho','ふね','船','ふ常写成 fu，双唇靠近。は作主题助词时读 wa。'],
  ['まみむめも','ma mi mu me mo','まめ','豆子','め没有ぬ末尾的小圈。比较め和ぬ再默写。'],
  ['やゆよ','ya yu yo','ゆき','雪','现代や行只有三个基本假名。小写ゃゅょ可构成拗音。'],
  ['らりるれろ','ra ri ru re ro','そら','天空','ら行用舌尖轻触齿龈。ろ与る相比末尾不成小圈。'],
  ['わをん','wa wo n','ほん','书','を通常作助词，写作 wo，读作 o。ん单独占一拍。'],
];
const katakana=x=>String.fromCodePoint(x.codePointAt(0)+96);
function kanaPack(){
  const lessons=kanaRows.map(([row,sounds,word,meaning,note],index)=>{
    const items=Array.from(row,(term,n)=>({term:term+' / '+katakana(term),reading:sounds.split(' ')[n],meaning:row[0]+'行 · '+(n+1)}));
    return {title:row+' · '+word,summary:note,content_blocks:[
      {kind:'vocab_table',title:row+' ⇄ '+Array.from(row,katakana).join(''),items},
      {kind:'explanation',title:word+' · '+meaning,body:note}],
      review_tasks:['分别写出平假名和片假名：'+sounds,'把「'+word+'」转写成片假名。'],
      exercises:[...Array.from(row,(h,n)=>choose('single_choice','片仮名 · Katakana · '+h,
        [h,row[(n+1)%row.length],row[(n+2)%row.length]].map(katakana),
        items[n].term+' · '+items[n].reading,index+n)),
        choose('reading',word+' → ?', [meaning,kanaRows[(index+1)%10][3],kanaRows[(index+3)%10][3]],
          word+' · '+Array.from(word,katakana).join('')+' · '+meaning,index+2)]};
  });
  return buildPack('starter','五十音 · ひらがなとカタカナ','现代日语 46 组基本假名，含拨音ん。按行对照平片假名并辨认常用词。',lessons);
}

export async function compile(){
  const packs=[kanaPack()];
  for(const file of ['japanese','japanese-advanced','english','english-advanced']){
    const source=await readFile(new URL(file+'.txt',import.meta.url),'utf8');
    for(const section of source.trim().split(/^# /mu).filter(Boolean)){
      const [header,...lines]=section.trim().split(/\r?\n/u);
      const [level,title,description]=header.split('｜');
      assert.equal(lines.length,6,level);
      packs.push(buildPack(level,title,description,lines.map((line,i)=>graded(line,file.split('-')[0],i))));
    }
  }
  assert.deepEqual(packs.map(x=>x.level_code),TASK49_LEVEL_TAXONOMY.map(x=>x.code));
  for(const pack of packs)await validateContentPack(pack);
  return packs;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const out=resolve(import.meta.dirname,'../../.wrangler/task79/packs');
  await mkdir(out,{recursive:true});
  for(const pack of await compile()){
    const file=pack.id+'.json';
    await writeFile(join(out,file),JSON.stringify(pack,null,2)+'\n');
    console.log(file,(await validateContentPack(pack)).contentSha256);
  }
}
