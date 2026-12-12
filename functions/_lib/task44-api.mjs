import {apiError,featureFlags,jsonResponse,sameOriginResult} from './cloudflare-foundation.mjs';
import {resolveTask12Account} from './task12-auth.mjs';
import {Task12Error} from './task12-model.mjs';
import {readJsonBounded} from './task27-api.mjs';
import {securityRate,task27EnrollmentEnabled} from './task27-auth.mjs';
import {fail} from './task27-store.mjs';
import {appeal,dashboard,deliverNotices,moderate,personal,receipt} from './task44-cases.mjs';
import {commands,configured,webhook} from './task44-telegram.mjs';

const routes=new Map([
  ['GET /api/account/restrictions','user'],
  ['POST /api/account/restrictions','user'],
  ['GET /api/admin/moderation','admin'],
  ['POST /api/admin/moderation','admin'],
  ['POST /api/telegram/webhook','bot'],
]);
const paths=new Set([...routes.keys()].map(route=>route.split(' ')[1]));

export async function handleModeration(context){
  const {env,request}=context, path=new URL(request.url).pathname;
  if(!paths.has(path))return null;
  const role=routes.get(request.method+' '+path);
  const admin=role==='admin';
  const db=env.WYJ_DB,id=context.data?.requestId;
  const send=data=>jsonResponse({ok:true,...data},200,id,{'Cache-Control':'private, no-store'});
  let actor,op;
  try{
    if(!role)fail('method_not_allowed','请求方式不支持',405);
    if(!sameOriginResult(request).allowed)fail('cross_origin_rejected','请使用本站入口',403);
    if(!featureFlags(env).task12CloudAccounts)fail('cloud_accounts_disabled','账户服务不可用',503);
    if(role==='bot')return send(await webhook(context));
    const auth=await resolveTask12Account(context);
    if(!auth.authenticated)fail(auth.code,'请重新登录或确认账户状态',auth.status);
    actor=auth.account;
    if(admin&&!actor.is_admin)fail('forbidden','无管理员权限',403);
    await securityRate(context,admin?'moderation':'appeal',actor.id,request.method==='GET'?60:20,60);
    if(request.method==='GET'){
      if(!admin)return send({cases:await personal(db,actor.id)});
      return send({...await dashboard(db,actor),commands,telegram:configured(env)});
    }
    const p=await readJsonBounded(request,4096);
    if(!admin){
      if(p.op!=='appeal')fail('action_forbidden','操作不支持',403);
      await appeal(db,actor,p);
      return send({result:'review'});
    }
    if(!task27EnrollmentEnabled(env))fail('security_unavailable','需要先启用账户安全验证',503);
    op=p.op;
    const result=await moderate(context,actor,p);
    const deliver=deliverNotices(env).catch(()=>console.error('moderation_notice_pending'));
    if(context.waitUntil)context.waitUntil(deliver);
    else await deliver;
    return send(result);
  }catch(error){
    const known=error instanceof Task12Error;
    const code=known?error.code:'moderation_unavailable';
    if(admin&&actor?.is_admin&&request.method==='POST'){
      await receipt(db,actor.id,'rejected',code,op==='verify'&&!known?'automation_failed':'failed',Date.now()).run()
        .catch(()=>console.error('moderation_audit_unavailable'));
    }
    return apiError(code,known?error.message:'管理服务暂不可用，请刷新后重试',known?error.status:503,id);
  }
}
