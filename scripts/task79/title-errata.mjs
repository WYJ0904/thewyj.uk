import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';
import {editions as previousEditions} from './errata.mjs';

// Each title appears in the lesson, review labels and generated course directory.
const titles={
  'path-jlpt-n2-l4':'只因一件事而酿成遗憾',
  'path-jlpt-n1-l1':'不可或缺的前提',
  'path-jlpt-n1-l2':'事态发展到这一步才……',
  'path-cefr-c2-l1':'Correcting an assumption with if anything',
  'path-cefr-c2-l3':'Conceding a strength while identifying a limit',
  'path-cefr-c2-l5':'Separating evidence from an unresolved claim'
};

export async function editions(){
  const {active:old,rows:previousRows}=await previousEditions();
  const active=structuredClone(old),rows=[],changed=[];
  for(const p of active){
    const course=p.courses[0];
    let revised=false;
    for(const unit of course.units){
      for(const lesson of unit.lessons){
        const title=titles[lesson.id];
        if(!title)continue;
        assert.equal(lesson.content_blocks[1].title,lesson.title);
        lesson.title=lesson.content_blocks[1].title=title;
        for(const q of lesson.exercises)q.knowledge_label=title;
        revised=true;
      }
    }
    if(revised){
      for(const unit of course.units){
        unit.title=unit.lessons[0].title+' · '+unit.lessons.at(-1).title;
        unit.summary=unit.lessons.map(l=>l.title).join(' / ');
      }
      course.objectives=course.units.map(u=>u.summary);
      p.version_num++;
      p.version='1.0.'+(p.version_num-1);
      p.id=p.pack_key+'-v'+p.version_num;
      p.published_at='2026-12-20T04:09:00+08:00';
      changed.push(p);
    }
    const {contentSha256}=await validateContentPack(p);
    rows.push({file:p.id+'.json',pack_key:p.pack_key,version:p.version,version_num:p.version_num,content_sha256:contentSha256});
  }
  assert.equal(changed.length,3);
  return {old,active,changed,rows,previousRows};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {active,rows}=await editions();
  const dir=resolve(import.meta.dirname,'../../.wrangler/task79-titles');
  await mkdir(join(dir,'packs'),{recursive:true});
  for(const p of active)await writeFile(join(dir,'packs',p.id+'.json'),JSON.stringify(p,null,2)+'\n');
  await writeFile(join(dir,'recommended.json'),JSON.stringify(rows,null,2)+'\n');
}
