import {build} from 'esbuild';
import {Miniflare, Log, LogLevel} from 'miniflare';
import {readFile,readdir} from 'node:fs/promises';
import {isAllowedPagesFile} from '../../scripts/stage_pages_deploy.mjs';
import {hashSecret,sessionStorageKey} from '../../functions/_lib/task12-crypto.mjs';
import {guestSession} from '../../functions/_lib/task76-guest.mjs';

export async function liveFixture(https=false,guard=false,adminPassword,split=false,meter=false){
  let writes=0;
  const config = JSON.parse(await readFile('wrangler.jsonc','utf8'));
  const {outputFiles} = await build({stdin:{contents:`
    import {onRequest} from './functions/api/[[path]].js';
    import {onRequest as status} from './functions/api/status.js';
    import {cloudMiddleware} from './functions/_lib/cloudflare-foundation.mjs';
    ${split ? '' : "export {LiveRooms} from './cloudflare/task38-live.mjs';"}
    export default {fetch(request,env,ctx){
      if (!new URL(request.url).pathname.startsWith('/api/')) return env.ASSET.fetch(request);
      const headers=new Headers(request.headers);
      headers.set('CF-Connecting-IP','192.0.2.1');
      request=new Request(request,{headers});
      if (env.TEST_READ_ONLY) {
        const db=env.WYJ_DB;
        const reject=()=>{ctx.waitUntil(env.TEST_MUTATION.fetch('https://fixture.invalid/'));throw Error('unexpected write')};
        env={...env,WYJ_DB:{prepare(sql){
          if(!/^\\s*SELECT\\b/i.test(sql)||/;/.test(sql)) return reject();
          return db.prepare(sql);
        },batch:reject,exec:reject},WYJ_STORAGE:new Proxy({},{get:reject})};
      }
      const context={request,env,data:{},waitUntil:p=>ctx.waitUntil(p),next:()=>new URL(request.url).pathname==='/api/status'?status(context):onRequest(context)};
      return cloudMiddleware(context);
    }}`,resolveDir:process.cwd()},bundle:true,format:'esm',write:false,platform:'browser',logLevel:'silent'});
  const bindings = {...config.env.preview.vars,WYJ_ENVIRONMENT:'development',WYJ_LIVE_ENABLED:'1',
    WYJ_TASK14_TEMPORARY_SECRET:crypto.randomUUID(),WYJ_TASK12_PASSWORD_PEPPER:crypto.randomUUID(),
    TASK76_GUEST:'1',TASK76_SECRET:crypto.randomUUID(),D1_RATE_LIMIT_ENABLED:'false'};
  if (guard) bindings.TEST_READ_ONLY="1";
  const csp=(await readFile('_headers','utf8')).match(/Content-Security-Policy: (.+)/)[1].trim();
  const types={js:'text/javascript',html:'text/html',css:'text/css',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
  const options={modules:true,script:outputFiles[0].text,compatibilityDate:config.compatibility_date,
    https,host:'127.0.0.1',log:new Log(LogLevel.ERROR),bindings,unsafeEphemeralDurableObjects:true,
    durableObjects:{WYJ_LIVE_ROOMS:{className:'LiveRooms',useSQLite:true}},d1Databases:['WYJ_DB'],r2Buckets:['WYJ_STORAGE'],
    serviceBindings:{TEST_MUTATION:()=>{writes++;return new Response(null)},ASSET:async req=>{
      const path=new URL(req.url).pathname.slice(1);
      if(path==='probe') return new Response('<!doctype html><html lang="zh-CN"></html>',{headers:{'content-type':'text/html','content-security-policy':csp}});
      const file=path.includes('.')?path:'index.html';
      if(!isAllowedPagesFile(file)||file.startsWith('functions/')||file.includes('\\'))return new Response(null,{status:404});
      const data=await readFile(file).catch(()=>null);
      return new Response(data,{status:data?200:404,headers:{'content-type':types[file.split('.').pop()]||'application/octet-stream','content-security-policy':csp}});
    }}};
  // Only a fixed direction and frame category leave the instrumented fixture.
  const counts={};
  const entry=meter?{stdin:{resolveDir:process.cwd(),contents:`
    import {LiveRooms as Coordinator} from './cloudflare/task38-live.mjs';
    export {default} from './cloudflare/task38-live.mjs';
    export class LiveRooms extends Coordinator {
      count(dir,data) {
        const kind=typeof data!=='string'?'binary':data.startsWith('{')?JSON.parse(data).kind:'other';
        if(['data','clip','control','binary','signal'].includes(kind))
          this.env.COUNT.fetch('https://fixture.invalid/'+dir+'/'+(kind==='signal'?'signal':'content'));
      }
      receive(socket,data){this.count('in',data);return super.receive(socket,data);}
      transmit(peer,data){this.count('out',data);return super.transmit(peer,data);}
    }`}}:{entryPoints:['cloudflare/task38-live.mjs']};
  const relay=split && await build({...entry,bundle:true,
    format:'esm',platform:'browser',write:false,logLevel:'silent'});
  function runtime(restart='') {
    const current={...options,bindings:{...bindings,RESTART:restart}};
    if (!split) return current;
    // Model the private cross-script binding. No Pages credentials, D1,
    // R2, KV, analytics or queue bindings on the coordination Worker.
    const {https,host,log,...edge}=current;
    edge.name='local-pages';
    edge.durableObjects={WYJ_LIVE_ROOMS:{className:'LiveRooms',scriptName:'local-relay',useSQLite:true}};
    return {https,host,log,workers:[edge,{
      name:'local-relay',modules:true,script:relay.outputFiles[0].text,
      serviceBindings:meter?{COUNT:req=>{
        const path=new URL(req.url).pathname;
        counts[path]=(counts[path]||0)+1;
        return new Response(null);
      }}:{},
      compatibilityDate:config.compatibility_date,unsafeEphemeralDurableObjects:true,
      bindings:{WYJ_TASK14_TEMPORARY_SECRET:bindings.WYJ_TASK14_TEMPORARY_SECRET},
    }]};
  }
  const mf=new Miniflare(runtime());
  const pageWorker=split?'local-pages':undefined;
  try{
    const origin=(await mf.ready).origin;
    const db=await mf.getD1Database('WYJ_DB',pageWorker);
    const bucket=await mf.getR2Bucket('WYJ_STORAGE',pageWorker);
    for(const file of (await readdir('cloudflare/migrations')).filter(f=>/^\d{4}_.+\.sql$/.test(f)).sort()){
      await db.exec((await readFile('cloudflare/migrations/'+file,'utf8')).replace(/\r?\n/g,' '));
    }
    const guest=await guestSession({env:{...bindings,WYJ_DB:db},request:new Request(origin)},true);
    const token=crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','');
    const now=new Date().toISOString();
    if (adminPassword) {
      const hash=await hashSecret(adminPassword,bindings.WYJ_TASK12_PASSWORD_PEPPER);
      await db.prepare("INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at) VALUES(?1,?1,?1,?2,'pbkdf2_sha256',100000,'super_admin',?3,?3,?3)").bind('wyj',hash,now).run();
      await db.prepare("INSERT INTO task27_security(user_id,password_age_start_at) VALUES('wyj',?)").bind(now).run();
    }
    const id='fixture-live-38';
    await db.prepare("INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at) VALUES(?1,?1,?1,'','reset_required',0,'user',?2,?2,?2)").bind(id,now).run();
    await db.prepare("INSERT INTO task12_sessions(token_digest,user_id,session_version,created_at,last_seen_at,expires_at,client_kind) VALUES(?1,?2,1,?3,?3,?4,'browser')").bind(await sessionStorageKey(token),id,now,new Date(Date.now()+3600000).toISOString()).run();
    await db.prepare('INSERT INTO task27_security(user_id,password_age_start_at) VALUES(?1,?2)').bind(id,now).run();
    await db.prepare("INSERT INTO task13_user_memberships (id,user_id,plan_code,starts_at,expires_at,is_lifetime,status,source,source_ref,created_by,metadata_json,created_at,updated_at) VALUES (?1,?1,'all_access_lifetime',?2,'',1,'active','fixture','qa','fixture','{}',?2,?2)").bind(id,now).run();
    return {origin,db,bucket,token,counts,writes:()=>writes,
      async restart() {
        await mf.setOptions(runtime(crypto.randomUUID()));
        this.origin=(await mf.ready).origin;
        this.db=await mf.getD1Database('WYJ_DB',pageWorker);
        this.bucket=await mf.getR2Bucket('WYJ_STORAGE',pageWorker);
      },
      cookie:guest.cookie.split(';')[0],close:()=>mf.dispose()};
  } catch(e){await mf.dispose();throw e}
}
