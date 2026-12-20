import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {TASK49_LEVEL_TAXONOMY,validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';

// Task49 sends all built-in audio buttons to ja-JP cloud speech. These activities
// use a partner script or self-study recall, including in due-review mode.
function build(text){
  const [header,script,cue,oral,written,...questions]=text.trim().split(/\r?\n/);
  const [level,title,goal]=header.split('｜');
  const {language,label,order}=TASK49_LEVEL_TAXONOMY.find(x=>x.code===level);
  const key='studio-'+level.replace('_','-'), id=key+'-l1';
  const [say,sample,oralCheck]=oral.split('｜');
  const [write,model,writeCheck]=written.split('｜');
  assert.ok([goal,script,cue,say,sample,oralCheck,write,model,writeCheck].every(Boolean));
  assert.equal(questions.length,4);
  const instructions='本课无内置音频。同伴可读章末第一条原稿两遍。听者先背对屏幕听大意，再记细节。下方选择题附原文，请完成口述和书写后再看。独练可先朗读原稿，遮住文字后复述，按记忆完成。只判选择题，口语与写作请自行对照。';
  const knowledge=language+':studio:'+id;
  const lesson={id,title,summary:goal,lesson_order:1,estimated_minutes:20,min_pass_accuracy:0.75,
    objectives:[goal],knowledge_ids:[knowledge],prerequisite_lesson_id:'',
    content_blocks:[
      {kind:'explanation',title:'听辨 · Listen · 聞く',body:instructions+' '+cue},
      {kind:'explanation',title:'复述与回应 · Speak · 話す',body:say},
      {kind:'explanation',title:'落笔 · Write · 書く',body:write}
    ],
    review_tasks:['同伴朗读稿 · Script · 読み上げ原稿 — '+script,
      '口语范例 · Speaking model · 発話例 — '+sample,
      '口语核对 — '+oralCheck,
      '书写范例 · Writing model · 記述例 — '+model,
      '书写核对 — '+writeCheck,
      '找出一处遗漏或表达偏差，遮住范例，再口述一次并改写。表达不同但意思、语气及任务要求一致也可。'],
    exercises:questions.map((line,i)=>{
      const [prompt,...parts]=line.split('｜');
      const explanation=parts.pop();
      assert.equal(parts.length,3);
      assert.equal(parts.filter(p=>p.startsWith('*')).length,1);
      const options=parts.map((p,n)=>({id:'abc'[n],text:p.replace(/^\*/, '')}));
      assert.equal(new Set(options.map(o=>o.text)).size,3);
      return {id:id+'-q'+(i+1),exercise_order:i+1,exercise_type:'single_choice',points:10,
        knowledge_id:knowledge,knowledge_label:title,difficulty:Math.min(5,order%10),
        prompt,instruction:'选一项 · Choose one · 一つ選んでください',
        payload:{options,passage:'独练与复习 · Self-study · 自習 — '+script},
        answer_spec:{type:'single_choice',correct_option:options[parts.findIndex(p=>p.startsWith('*'))].id},explanation};
    })};
  const unit={id:key+'-u1',unit_order:1,title,summary:goal,objectives:[goal],estimated_minutes:20,lessons:[lesson]};
  const course={id:key+'-core',language,category:'graded',level_code:level,level_label:label,title,
    subtitle:label+' · 听说写工作坊 · Skills studio',description:instructions,target_audience:label,
    objectives:[goal],estimated_minutes:20,sort_order:order+45,units:[unit]};
  return {id:key+'-v1',pack_key:key,schema_version:1,version:'1.0.0',version_num:1,language,
    level_code:level,level_label:label,title,author:'Aeris',provider:'Aeris Original Curriculum',
    source_url:'https://thewyj.uk/curriculum',license_type:'Aeris original',commercial_allowed:true,
    attribution_required:false,license_notice:'Aeris 原创听说写活动，开放任务仅供自评。',redistribution_notes:'供 Aeris 课程使用。',
    published_at:'2026-12-20T02:30:00+08:00',courses:[course]};
}

export async function studio(){
  const packs=[];
  for(const lang of ['ja','en']){
    const source=await readFile(new URL('./studio-'+lang+'.txt',import.meta.url),'utf8');
    packs.push(...source.trim().split(/^# /mu).filter(Boolean).map(build));
  }
  assert.deepEqual(packs.map(p=>p.level_code),TASK49_LEVEL_TAXONOMY.map(x=>x.code));
  for(const p of packs)await validateContentPack(p);
  return packs;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const out=resolve(import.meta.dirname,'../../.wrangler/task79studio/packs');
  await mkdir(out,{recursive:true});
  for(const p of await studio()){
    await writeFile(join(out,p.id+'.json'),JSON.stringify(p,null,2)+'\n');
    console.log(p.id,(await validateContentPack(p)).contentSha256);
  }
}
