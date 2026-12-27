import {build} from 'esbuild';
import {Miniflare, Log, LogLevel} from 'miniflare';
import {readFile,readdir} from 'node:fs/promises';
import {isAllowedPagesFile} from '../../scripts/stage_pages_deploy.mjs';
import {guestSession} from '../../functions/_lib/task76-guest.mjs';

export async function liveFixture(https=false){
  const config = JSON.parse(await readFile('wrangler.jsonc','utf8'));
  const {outputFiles} = await build({stdin:{contents:`
    import {onRequest} from './functions/api/[[path]].js';
    import {cloudMiddleware} from './functions/_lib/cloudflare-foundation.mjs';
    export {LiveRooms} from './cloudflare/task38-live.mjs';
    export default {fetch(request,env,ctx){
      if (!new URL(request.url).pathname.startsWith('/api/')) return env.ASSET.fetch(request);
      const headers=new Headers(request.headers);
      headers.set('CF-Connecting-IP','192.0.2.1');
      request=new Request(request,{headers});
      const context={request,env,data:{},waitUntil:p=>ctx.waitUntil(p),next:()=>onRequest(context)};
      return cloudMiddleware(context);
    }}`,resolveDir:process.cwd()},bundle:true,format:'esm',write:false,platform:'browser',logLevel:'silent'});
  const bindings = {...config.env.preview.vars,WYJ_ENVIRONMENT:'development',WYJ_LIVE_ENABLED:'1',
    WYJ_TASK14_TEMPORARY_SECRET:crypto.randomUUID(),WYJ_TASK12_PASSWORD_PEPPER:crypto.randomUUID(),
    TASK76_GUEST:'1',TASK76_SECRET:crypto.randomUUID(),D1_RATE_LIMIT_ENABLED:'false'};
  const csp=(await readFile('_headers','utf8')).match(/Content-Security-Policy: (.+)/)[1].trim();
  const types={js:'text/javascript',html:'text/html',css:'text/css',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
  const mf = new Miniflare({modules:true,script:outputFiles[0].text,compatibilityDate:config.compatibility_date,
    https,host:'127.0.0.1',log:new Log(LogLevel.ERROR),bindings,unsafeEphemeralDurableObjects:true,
    durableObjects:{WYJ_LIVE_ROOMS:'LiveRooms'},d1Databases:['WYJ_DB'],r2Buckets:['WYJ_STORAGE'],
    serviceBindings:{ASSET:async req=>{
      const path=new URL(req.url).pathname.slice(1);
      if(path==='probe') return new Response('<!doctype html><html lang="zh-CN"></html>',{headers:{'content-type':'text/html','content-security-policy':csp}});
      const file=path.includes('.')?path:'index.html';
      if(!isAllowedPagesFile(file)||file.startsWith('functions/')||file.includes('\\'))return new Response(null,{status:404});
      const data=await readFile(file).catch(()=>null);
      return new Response(data,{status:data?200:404,headers:{'content-type':types[file.split('.').pop()]||'application/octet-stream','content-security-policy':csp}});
    }}});
  try{
    const origin=(await mf.ready).origin;
    const db=await mf.getD1Database('WYJ_DB');
    const bucket=await mf.getR2Bucket('WYJ_STORAGE');
    for(const file of (await readdir('cloudflare/migrations')).filter(f=>/^\d{4}_.+\.sql$/.test(f)).sort()){
      await db.exec((await readFile('cloudflare/migrations/'+file,'utf8')).replace(/\r?\n/g,' '));
    }
    const guest=await guestSession({env:{...bindings,WYJ_DB:db},request:new Request(origin)},true);
    return {origin,db,bucket,cookie:guest.cookie.split(';')[0],close:()=>mf.dispose()};
  } catch(e){await mf.dispose();throw e}
}
