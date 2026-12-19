import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {TASK49_LEVEL_TAXONOMY,validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';

function build(text){
  const [header,...items]=text.trim().split(/\r?\n/).filter(Boolean);
  const [level,title,goal]=header.split('｜');
  const {language,label,order}=TASK49_LEVEL_TAXONOMY.find(x=>x.code===level);
  const key='bridge-'+level.replace('_','-');
  assert.equal(items.length,level==='starter'?24:8);
  const lessons=[];
  for(let i=0;i<items.length;i+=4){
    const number=i/4+1,id=key+'-l'+number,k=language+':bridge:'+id;
    const [name,rule,example,task,model]=items[i].split('｜');
    assert.ok(name&&rule&&example&&task&&model);
    const exercises=items.slice(i+1,i+4).map((row,j)=>{
      const [prompt,...fields]=row.split('｜');
      const explanation=fields.pop();
      assert.ok(prompt&&explanation);
      const common={id:id+'-q'+(j+1),exercise_order:j+1,knowledge_id:k,knowledge_label:name,
        difficulty:Math.min(5,order%10),points:10,prompt,explanation};
      if(j===2){
        const [correct,confusion]=fields;
        assert.ok(correct&&confusion&&correct!==confusion);
        return {...common,exercise_type:'fill_blank',instruction:language==='english'?'Type one word.':'输入假名，书写字体请与例子自行核对。',
          payload:{placeholder:language==='english'?'One word':'かな'},answer_spec:{type:'fill_blank',
            mode:language==='english'?'word':'kana',accepted:[correct]}};
      }
      assert.equal(fields.filter(o=>o.startsWith('*')).length,1);
      const options=fields.map((x,n)=>({id:'abc'[n],text:x.replace(/^\*/,'')}));
      assert.equal(new Set(options.map(o=>o.text)).size,3);
      return {...common,exercise_type:'single_choice',instruction:'选一项 · Choose one · 一つ選んでください',
        payload:{options},answer_spec:{type:'single_choice',correct_option:options[fields.findIndex(o=>o.startsWith('*'))].id}};
    });
    lessons.push({id,lesson_order:number,title:name,summary:rule,objectives:[name],estimated_minutes:12,
      min_pass_accuracy:0.65,prerequisite_lesson_id:'',knowledge_ids:[k],
      content_blocks:[{kind:'explanation',title:name,body:rule},{kind:'explanation',title:'例 · Example',body:example}],
      review_tasks:[task,'核对 · Check · 確認 — '+model],exercises});
  }
  const units=[];
  const size=level==='starter'?3:2;
  for(let i=0;i<lessons.length;i+=size){
    const part=lessons.slice(i,i+size),n=units.length+1;
    units.push({id:key+'-u'+n,unit_order:n,title:level==='starter'?['字形和组合','节拍和外来词'][i/size]:title,
      summary:goal,objectives:part.map(l=>l.title),estimated_minutes:part.length*12,
      lessons:part.map((l,j)=>({...l,lesson_order:j+1}))});
  }
  const course={id:key+'-core',language,category:'graded',level_code:level,level_label:label,title,
    subtitle:label+' · 衔接练习 · Bridge',description:goal,target_audience:label,
    objectives:[goal],estimated_minutes:lessons.length*12,sort_order:order+60,units};
  return {id:key+'-v1',pack_key:key,schema_version:1,version:'1.0.0',version_num:1,language,
    level_code:level,level_label:label,title,author:'Aeris',provider:'Aeris Original Curriculum',
    source_url:'https://thewyj.uk/curriculum',license_type:'Aeris original',commercial_allowed:true,
    attribution_required:false,license_notice:'Aeris 原创读写衔接练习。',redistribution_notes:'供 Aeris 课程使用。',
    published_at:'2026-12-20T02:35:00+08:00',courses:[course]};
}

export async function bridge(){
  const packs=[];
  for(const lang of ['ja','en']){
    const source=await readFile(new URL('./bridge-'+lang+'.txt',import.meta.url),'utf8');
    packs.push(...source.trim().split(/^# /mu).filter(Boolean).map(build));
  }
  assert.deepEqual(packs.map(p=>p.level_code),['starter','jlpt_n5','jlpt_n4','cefr_a1','cefr_a2']);
  for(const p of packs)await validateContentPack(p);
  return packs;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const out=resolve(import.meta.dirname,'../../.wrangler/task79bridge/packs');
  await mkdir(out,{recursive:true});
  for(const p of await bridge()){
    await writeFile(join(out,p.id+'.json'),JSON.stringify(p,null,2)+'\n');
    console.log(p.id,(await validateContentPack(p)).contentSha256);
  }
}
