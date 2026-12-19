import { readFile, mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const source='.wrangler/task57/';
const out='docs/task57/';
await mkdir(out,{recursive:true});
const runs=[];
const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
const keys=['lcp','ready','cls','tab','requests','wire','compileMs','scriptMs','longCount','longMs','heap'];
const rows=[['profile','path','cache','build','n',...keys].join(',')];
const resourceRows=['profile,path,cache,resource,beforeMedianCount,afterMedianCount,beforeMedianWire,afterMedianWire'];
const chart=[];
for(const [profile,count] of [['desktop',3],['slow',1],['mobile',1]]){
  const builds=['baseline','candidate'];
  const sets=[];
  for(const build of builds) {
    const lines=(await readFile(source+build+'-'+profile+'.ndjson','utf8')).trim().split('\n');
    let samples=lines.map(line=>({build,...JSON.parse(line)}));
    assert.equal(samples.length,8*2*count);
    // Retain both entire runs. The early resource snapshot can miss admin
    // background responses. Use the first complete navigation per state.
    if(profile==='slow' && build==='candidate'){
      const first=await readFile(source+'slow-first.ndjson','utf8').catch(error=>{
        if(error.code!=='ENOENT')throw error;
        return null;
      });
      if(first){
        await writeFile(out+'slow-first.ndjson',first);
        await writeFile(out+'slow-second.ndjson',lines.join('\n')+'\n');
        const initial=first.trim().split('\n').map(line=>({build,...JSON.parse(line)}));
        assert.equal(initial.length,samples.length);
        samples=initial.map((r,i)=>{
          const repeat=samples[i];
          assert.deepEqual([repeat.profile,repeat.path,repeat.cache],[r.profile,r.path,r.cache]);
          if(r.path!=='/admin')return r;
          const complete=[r,repeat].find(x=>x.resources.length===x.requests);
          assert.ok(complete,'Missing complete admin Resource Timing snapshot');
          return complete;
        });
      }
    }
    for(const r of samples){
      assert.deepEqual(r.errors,[]);
      assert.ok(r.bad.every(([path,status])=>path==='/api/auth/session'&&status===401));
      for(const key of keys)assert.ok(Number.isFinite(r[key]),key);
    }
    for(const r of samples){
      const countPath=path=>r.resources.filter(([name])=>name===path).length;
      if(r.path==='/finance'&&r.cache==='cold')assert.equal(countPath('/api/finance/transactions'),6);
      if(r.path==='/tools')assert.equal(countPath('/api/tools/access'),1);
      if(r.path==='/admin')assert.equal(countPath('/api/admin/feature-flags'),1);
      if(build==='candidate'){
        assert.equal(countPath('/api/policies'),1);
        assert.equal(countPath('/js/core/messages.js'),1);
        assert.equal(countPath('/js/admin/formatters.js'),Number(r.path==='/admin'));
        assert.equal(countPath('/js/core/feature-console.js'),Number(r.path==='/admin'));
        assert.equal(countPath('/tools.js'),Number(r.path==='/tools'));
        assert.equal(countPath('/assets/knowledge.css'),Number(r.path==='/knowledge'));
        for(const url of ['/assets/profile.css','/assets/curriculum.css','/js/language/pdf.js',
          '/assets/brand/aeris-monogram.png','/js/core/unified-search.js'])assert.equal(countPath(url),0,url);
      }
    }
    runs.push(...samples);
    sets.push(samples);
  }
  const routes=[...new Set(sets[0].map(x=>x.path))];
  for(const path of routes)for(const cache of ['cold','warm']){
    const samples=sets.map(set=>set.filter(x=>x.path===path&&x.cache===cache));
    const apiNames=group=>[...new Set(group.flatMap(r=>r.resources.map(([url])=>url).filter(url=>url.startsWith('/api/'))))].sort();
    assert.deepEqual(apiNames(samples[1]),apiNames(samples[0]),profile+' '+path+' '+cache);
    const medians=samples.map((group,i)=>{
      assert.equal(group.length,count);
      assert.equal(new Set(group.map(r=>r.n)).size,count);
      const data=Object.fromEntries(keys.map(k=>[k,+median(group.map(x=>x[k])).toFixed(5)]));
      rows.push([profile,path,cache,builds[i],count,...Object.values(data)].join(','));
      return data;
    });
    if (profile==='desktop'&&cache==='cold') chart.push({path,medians});
    const urls=new Set(samples.flat().flatMap(x=>x.resources.map(r=>r[0])));
    for(const url of [...urls].sort()){
      const uses=samples.map(group=>group.map(x=>x.resources.filter(r=>r[0]===url)));
      resourceRows.push([profile,path,cache,url,...uses.map(g=>median(g.map(r=>r.length))),
        ...uses.map(g=>median(g.map(r=>r.reduce((n,row)=>n+row[1],0))))].join(','));
    }
  }
}
await writeFile(out+'samples.ndjson',runs.map(r=>JSON.stringify(r)).join('\n')+'\n');
await writeFile(out+'medians.csv',rows.join('\n')+'\n');
await writeFile(out+'resources.csv',resourceRows.join('\n')+'\n');

const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="624" viewBox="0 0 1080 624">',
  '<rect width="1080" height="624" fill="#fafbf9"/><g font-family="system-ui,sans-serif" fill="#102e38">',
  '<text x="32" y="45" font-size="26" font-weight="700">Aeris   /   Cold start</text>',
  '<text x="32" y="73" font-size="15">Local Chrome · 1440 × 960 · three runs per route · medians</text>',
  '<text x="750" y="48" fill="#63778b">●  main</text><text x="864" y="48" fill="#007467">●  Task 57</text>'];
for(const [j,[key,title]] of [['wire','Transfer · KiB'],['lcp','LCP · ms'],['ready','Route ready · ms']].entries()){
  const x=202+j*292;
  svg.push(`<text x="${x}" y="115" font-weight="600">${title}</text>`);
  const max=Math.max(...chart.flatMap(r=>r.medians.map(m=>m[key])));
  chart.forEach(({path,medians},i)=>{
    const y=137+i*60;
    if(!j)svg.push(`<text x="31" y="${y+21}" font-size="15">${path}</text>`);
    medians.forEach((m,k)=>{
      const w=186*m[key]/max;
      svg.push(`<rect x="${x}" y="${y+19*k}" width="${w}" height="13" rx="2" fill="${k?'#007467':'#8497a9'}"/><text x="${x+w+7}" y="${y+12+19*k}" font-size="14">${Math.round(m[key]/(j?1:1024))}</text>`);
    });
  });
}
await writeFile(out+'cold.svg',svg.join('\n')+'\n</g></svg>\n');

const runtime=['<svg xmlns="http://www.w3.org/2000/svg" width="1220" height="810" viewBox="0 0 1220 810">',
  '<rect width="1220" height="810" fill="#fafbf9"/><g font-family="system-ui,sans-serif" fill="#102e38">',
  '<text x="26" y="43" font-weight="700" font-size="26">Aeris   /   Desktop runtime</text>',
  '<text x="26" y="75" font-size="15">Median of three runs · main → Task 57 · rounded for display</text>',
  '<text x="910" y="53" fill="#007467">▼ lower</text><text x="1042" y="53" fill="#98452d">▲ higher</text>'];
const columns=[
  ['compileMs','V8 trace · ms'],['scriptMs','Script · ms'],['longMs','Long tasks · ms'],
  ['heap','Heap · MiB'],['tab','Tab · ms'],['cls','CLS'],
];
const desktop=rows.slice(1).filter(row=>row.startsWith('desktop,')).map(row=>row.split(','));
columns.forEach(([metric,label],column)=>{
  const x=289+column*152, idx=5+keys.indexOf(metric);
  runtime.push(`<text x="${x+70}" y="118" font-size="15" text-anchor="middle" font-weight="600">${label}</text>`);
  for(let i=0;i<desktop.length;i+=2){
    const y=132+i*20;
    const [b,a]=desktop.slice(i,i+2);
    if(!column){
      if(i%4===0)runtime.push(`<text x="26" y="${y+41}" font-size="16">${b[1]}</text>`);
      runtime.push(`<text x="211" y="${y+22}" font-size="14">${b[2]}</text>`);
    }
    const format=row=>(Number(row[idx])/(metric==='heap'?1048576:1)).toFixed(metric==='heap'?2:metric==='tab'?1:metric==='cls'?4:0);
    const left=format(b),right=format(a),change=Number(right)-Number(left);
    const [color,fill,arrow]=change<0?['#005b50','#dfefea','▼']:change>0?['#84351d','#fae9de','▲']:['#536672','#eaeef0',''];
    runtime.push(`<rect x="${x}" y="${y}" width="145" height="34" rx="4" fill="${fill}"/><text x="${x+72}" y="${y+22}" fill="${color}" text-anchor="middle" font-size="13">${left} → ${right} ${arrow}</text>`);
  }
});
await writeFile(out+'runtime.svg',runtime.join('\n')+'\n</g></svg>\n');
