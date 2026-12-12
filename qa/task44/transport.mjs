// Exercise the actual Workers Request implementation without sending any Telegram traffic.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {Miniflare} from 'miniflare';

const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    import {dispatch} from './functions/_lib/task44-telegram.mjs';
    export default {async fetch(){
      let result;
      const db={prepare:sql=>({bind:(...args)=>({
        first:async()=>sql.startsWith('UPDATE')?{attempts:1,body:'test'}:{chat:'123'},
        run:async()=>{result={state:args[0],code:args[1]}}
      })})};
      await dispatch({WYJ_DB:db,TASK44_TELEGRAM_BOT_TOKEN:'fixture'},'test','update:1');
      return Response.json(result);
    }};
  `},bundle:true,format:'esm',write:false,platform:'browser',
});
const requests=[];
let redirect=false;
const mf=new Miniflare({
  modules:true,cf:false,compatibilityDate:'2026-08-06',script:outputFiles[0].text,
  outboundService:async req=>{
    const url=new URL(req.url);
    requests.push([req.method,url.hostname,url.pathname]);
    return redirect?new Response(null,{status:307,headers:{Location:'https://other.invalid/redirect'}})
      :Response.json({ok:true});
  },
});
try{
  const send=async()=>(await mf.dispatchFetch('https://test.invalid/')).json();
  assert.deepEqual(await send(),{state:'sent',code:''});
  redirect=true;
  assert.deepEqual(await send(),{state:'failed',code:'telegram_307'});
  assert.deepEqual(requests,[['POST','api.telegram.org','/botfixture/sendMessage'],['POST','api.telegram.org','/botfixture/sendMessage']]);
  console.log('PASS workerd delivered a normal response and rejected a redirect without following it');
}finally{await mf.dispose()}
