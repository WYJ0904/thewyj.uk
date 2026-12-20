import {test} from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {readFile} from "node:fs/promises";
import {Miniflare} from "miniflare";

test("Workerd sends each signed or credentialed request once and never follows redirects",async t=>{
  const code = `
    import {walletV1,aiV1,signedOperationsRequest} from './functions/_lib/task68-wallet.mjs';
    import {invoke} from './functions/_lib/task70-providers.mjs';
    import {refreshStoragePeriod} from './functions/_lib/task72-period.mjs';
    export default {async fetch(request,env) {
      const name=new URL(request.url).pathname.slice(1);
      try {
        const input={subject:"fixture",action:"balance"};
        if(name==="wallet")return Response.json(await walletV1(env,input));
        if(name==="ai")return Response.json(await aiV1(env,input));
        if(name==="ops")return Response.json(await signedOperationsRequest(env,input,(_,v)=>v));
        if(name==="period")return Response.json(await refreshStoragePeriod({db:env.DB,env,now:()=>Date.UTC(2026,0,10)}));
        const result=await invoke(env,{userId:"fixture"},"test",[{model:"deepseek-flash",provider:"deepseek"}],
          {messages:[],response_format:{json_schema:{}},max_tokens:5},async()=>{});
        return Response.json({ok:result.response==="ok"});
      } catch {return Response.json({ok:false});}
    }}`;
  const bundle=await build({stdin:{contents:code,resolveDir:process.cwd()},platform:"neutral",format:"esm",bundle:true,write:false});
  const account="a".repeat(32),id="b".repeat(32);
  const calls=[];
  let redirect=false;
  const mf=new Miniflare({modules:true,compatibilityDate:(await readFile("wrangler.jsonc","utf8")).match(/"compatibility_date":\s*"([0-9-]+)"/)[1],script:bundle.outputFiles[0].text,cf:false,d1Databases:["DB"],
    bindings:{WYJ_ENVIRONMENT:"development",AERIS_DS_SSO_ENABLED:"true",AERIS_DS_SSO_ISSUER:"http://127.0.0.1:8381",
      AERIS_DS_SSO_ORIGIN:"http://127.0.0.1:8380",AERIS_DS_SSO_CLIENT_ID:"fixture",
      DS_SHARED_WALLET_ENABLED:"true",DS_SHARED_WALLET_SECRET:"W".repeat(43),DS_OPERATIONS_ENABLED:"true",DS_OPERATIONS_SECRET:"O".repeat(43),
      TASK72_PERIOD_SYNC:"1",TASK72_CF_ACCOUNT:account,TASK72_R2_SUBSCRIPTION:id,TASK72_R2_RATE_PLAN:"standard",
      TASK72_SUBSCRIPTION_READ_TOKEN:"fixture",TASK70_DEEPSEEK_KEY:"fixture"},
    outboundService(request){
      const url=new URL(request.url);
      calls.push([url.host,url.pathname,!!request.headers.get("X-DS-Proof")||request.headers.get("Authorization")==="Bearer fixture"]);
      if(redirect)return Response.redirect("https://redirect.invalid/untrusted",307);
      if(url.host==="api.cloudflare.com")return Response.json({success:true,result:{id,state:"Paid",rate_plan:{id:"standard"},
        current_period_start:"2026-01-01T00:00:00Z",current_period_end:"2026-02-01T00:00:00Z"}});
      if(url.host==="api.deepseek.com")return Response.json({choices:[{message:{content:"ok"}}]});
      return Response.json({ok:true,paidMicros:1,giftMicros:0,availableMicros:1,reservedMicros:0,paidAvailableMicros:1,giftAvailableMicros:0});
    }});
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database("DB");
  await db.exec("CREATE TABLE task72_cycles(cycle_id TEXT PRIMARY KEY,starts_at INTEGER,ends_at INTEGER,evidence_sha256 TEXT,verified_at INTEGER,valid_until INTEGER)");
  for(redirect of [true,false]){
    for(const [name,host,path] of [
      ["wallet","127.0.0.1:8380","/api/internal/aeris-wallet/v1"],
      ["ai","127.0.0.1:8380","/api/internal/aeris-ai/v1"],
      ["ops","127.0.0.1:8380","/api/internal/aeris-operations/v1"],
      ["period","api.cloudflare.com","/client/v4/accounts/"+account+"/subscriptions/"+id],
      ["supplier","api.deepseek.com","/chat/completions"]]){
      calls.length=0;
      const result=await (await mf.dispatchFetch("http://localhost/"+name)).json();
      assert.deepEqual(calls,[[host,path,true]],name);
      assert.equal(name==="period"?Number.isFinite(result.start):result.ok,!redirect,name);
    }
    assert.equal(await db.prepare("SELECT count(*) n FROM task72_cycles").first("n"),redirect?0:1);
  }
});
