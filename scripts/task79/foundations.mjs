// New companion packs. No edits to the published first series or its stable IDs.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {TASK49_LEVEL_TAXONOMY,validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';

function exercise(text,lesson,index,difficulty){
  const parts=text.split('｜');
  const prompt=parts.shift(),explanation=parts.pop();
  const multi=parts.length===4;
  assert.ok((multi||parts.length===3)&&prompt&&explanation,prompt);
  // Keep the first complete edition deterministic. Avoid a fixed pair on multi-selects.
  const offset=multi?(lesson.lesson_order+index+difficulty)%4:0;
  const choices=parts.slice(offset).concat(parts.slice(0,offset));
  const options=choices.map((s,i)=>({id:'abcd'[i],text:s.replace(/^\*/u,'')}));
  const correct=options.filter((o,i)=>choices[i].startsWith('*')).map(o=>o.id);
  assert.equal(correct.length,multi?2:1,prompt);
  assert.equal(new Set(options.map(o=>o.text)).size,options.length,prompt);
  const instruction=multi?'选两项 · Choose two · 二つ選んでください':'选一项 · Choose one · 一つ選んでください';
  return {id:lesson.id+'-q'+(index+1),exercise_order:index+1,exercise_type:multi?'multi_choice':'reading',
    knowledge_id:lesson.knowledge_ids[0],knowledge_label:lesson.title,difficulty,points:10,
    prompt,instruction,payload:{options,passage:lesson.content_blocks[1].body},
    answer_spec:multi?{type:'multi_choice',correct_options:correct}:{type:'single_choice',correct_option:correct[0]},
    explanation};
}

function section(source) {
  const [header,...items]=source.trim().split(/\r?\n\s*\r?\n/u);
  const [level,title,description]=header.split('｜');
  const {language,label,order}=TASK49_LEVEL_TAXONOMY.find(l=>l.code===level);
  const key='stage-'+level.replace('_','-');
  assert.equal(items.length,2,key);
  const lessons=items.map((item,i)=>{
    const [intro,passage,...qs]=item.split(/\r?\n/u);
    const [name,summary,writing,model]=intro.split('｜');
    assert.equal(qs.length,4,name);
    assert.ok(writing&&passage&&summary);
    const id=key+'-l'+(i+1);
    assert.ok(model,id);
    const lesson={id,title:name,summary,lesson_order:i+1,estimated_minutes:12,min_pass_accuracy:0.75,
      knowledge_ids:[language+':read:'+id],objectives:[summary],prerequisite_lesson_id:'',
      content_blocks:[{kind:'explanation',title:'读前策略 · Strategy · 読み方',body:summary},
        {kind:'explanation',title:name,body:passage}],
      review_tasks:[writing,'参考范例 · Model · 参考例 — '+model,'自评 · Self-check · 自己評価 — 逐项核对原文依据，区分事实与推测，检查任务所要求的语言和篇幅。']};
    lesson.exercises=qs.map((q,j)=>exercise(q,lesson,j,Math.max(1,order%10)));
    return lesson;
  });
  const objectives=lessons.map(l=>l.title);
  const unit={id:key+'-u1',unit_order:1,title,summary:description,objectives,estimated_minutes:24,lessons};
  const course={id:key+'-core',language,category:'graded',level_code:level,level_label:label,title,
    subtitle:label+' · Reading checkpoint · 阅读测评',description,target_audience:label,
    objectives,estimated_minutes:24,sort_order:order+35,units:[unit]};
  return {id:key+'-v1',pack_key:key,schema_version:1,version:'1.0.0',version_num:1,language,
    level_code:level,level_label:label,title,author:'Aeris',provider:'Aeris Original Curriculum',
    source_url:'https://thewyj.uk/curriculum',license_type:'Aeris original',commercial_allowed:true,
    attribution_required:false,license_notice:'Aeris 原创阅读测评，非官方考试或认证。',redistribution_notes:'供 Aeris 课程使用。',
    published_at:'2026-12-20T02:00:00+08:00',courses:[course]};
}

export async function foundations(){
  const packs=[];
  for(const lang of ['ja','en']){
    const source=await readFile(new URL('./foundation-'+lang+'.txt',import.meta.url),'utf8');
    packs.push(...source.trim().split(/^# /mu).filter(Boolean).map(section));
  }
  assert.deepEqual(packs.map(p=>p.level_code),['starter','jlpt_n5','jlpt_n4','jlpt_n3','cefr_a1','cefr_a2','cefr_b1','cefr_b2']);
  for(const pack of packs)await validateContentPack(pack);
  return packs;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const out=resolve(import.meta.dirname,'../../.wrangler/task79foundation/packs');
  await mkdir(out,{recursive:true});
  for(const p of await foundations()){
    await writeFile(join(out,p.id+'.json'),JSON.stringify(p,null,2)+'\n');
    console.log(p.id,(await validateContentPack(p)).contentSha256);
  }
}
