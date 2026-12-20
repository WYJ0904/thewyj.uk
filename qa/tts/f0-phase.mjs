import assert from 'node:assert/strict';
import {withLocalApp} from '../task40/browser-local.mjs';
import {syntheticMp3} from './synthetic-audio.mjs';

await withLocalApp(async({env,after,password,db,errors})=>{
  Object.assign(env,{WORKERS_AI_ENABLED:'true',TASK70_AI_ENABLED:'true',TASK70_PAID_ENABLED:'true',
    TASK70_SPEECH_PHASE:'existing-f0',TTS_MODE:'azure',AZURE_SPEECH_KEY:'local-test',AZURE_SPEECH_REGION:'eastasia'});
  const original=globalThis.fetch;
  let calls=0;
  globalThis.fetch=async(url,opts)=>{
    if(new URL(url.url||url).origin===after)return original(url,opts);
    assert.equal(String(url.url||url),'https://eastasia.tts.speech.microsoft.com/cognitiveservices/v1');
    calls++;
    return new Response(syntheticMp3(),{headers:{'Content-Type':'audio/mpeg'}});
  };
  try{
    const login=async username=>(await (await fetch(after+'/api/login',{method:'POST',headers:{Origin:after,'Content-Type':'application/json'},
      body:JSON.stringify({username,secret:password})})).json()).session;
    const one=await login('t40base'),two=await login('t40other');
    assert(one&&two);
    const audio=(session,text='test',key=true)=>fetch(after+'/api/tts?language=en&text='+text,{headers:{Origin:after,'X-Session-Token':session,...key?{'X-Idempotency-Key':crypto.randomUUID()}:{}}});
    assert.equal((await audio('')).status,401);
    assert.equal((await audio(one,'test',false)).status,401);
    for(const session of [one,one,two]){
      const r=await audio(session);
      assert.equal(r.status,200);
      assert.equal(r.headers.get('Cache-Control'),'private, no-store');
      await r.arrayBuffer();
    }
    assert.equal(calls,2);
    assert.equal(await db.prepare('SELECT count(*) n FROM task69_usage').first('n'),0);
    env.TASK70_AZURE_REVIEW='{}';
    assert.equal((await audio(one,'invalid')).status,402);
    delete env.TASK70_AZURE_REVIEW;
    delete env.TASK70_SPEECH_PHASE;
    assert.equal((await audio(one,'missing')).status,402);
    assert.equal(calls,2);
    assert.deepEqual(errors,[]);
    console.log('PASS authenticated F0 speech, scoped private cache, no paid fallback and no wallet effects');
  }finally{globalThis.fetch=original;}
},{compareBaseline:false});
