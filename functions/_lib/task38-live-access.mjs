import { trialOn, guestSession, dayTag, halfHour, guestLimit } from './task76-guest.mjs';
import { requireTemporaryEntitlement, consumeCreateQuota } from './task14-service.mjs';
import { protectedStorage } from './task72-renewals.mjs';
import { checkJoinProof, encryptionFingerprint } from './task38-envelope.mjs';
import { sha256Hex } from './cloudflare-foundation.mjs';
import { Task14Error, cleanString, safeInteger, expiryValue, requireAllowedFields } from './task14-model.mjs';
import { readFileJson } from './secure-file-policy.mjs';

const format = /^r38_[0-9a-f]{32}$/;
const key = /^[0-9a-f]{64}$/;
const route = 'https://room.internal/';
function check(ok) {
  if (!ok) throw new Task14Error('实时房间参数无效',400,'room_input_invalid');
}
function shard(env, partition) {
  if (!env.WYJ_LIVE_ROOMS || env.WYJ_LIVE_ENABLED !== '1') {
    throw new Task14Error('实时服务尚未开启',503,'room_unavailable');
  }
  return env.WYJ_LIVE_ROOMS.getByName('live-v1-'+partition);
}

export async function accessLiveRoom(context, account) {
  const {request, env} = context;
  const url = new URL(request.url);
  if (request.headers.get('Origin')!==url.origin) throw new Task14Error('仅限同源连接',403,'cross_origin_rejected');
  check(!url.search);
  if (request.method==='GET') {
    const protocol = request.headers.get('Sec-WebSocket-Protocol');
    check(request.headers.get('Upgrade')?.toLowerCase()==='websocket' && /^aeris\.live\.v1\.[0-9a-f]{2}$/.test(protocol));
    return shard(env,protocol.slice(-2)).fetch(route, {headers:{Upgrade:'websocket','Sec-WebSocket-Protocol':protocol}});
  }
  const input = await readFileJson(request,16384);
  const {id, member_id, token, action, protocol, public_key, proof, privacy, password, invite} = input;
  const resume = ['refresh','resume'].includes(action);
  const create = action==='create';
  const allowed = ['action','protocol','id','member_id','token','policy'];
  check(input.policy===undefined || (input.policy==='direct-v1' && (resume || privacy===false)));
  if (!resume) allowed.push('name','public_key','privacy','password','invite',
    ...(create ? ['title','minutes','max_messages','secure','recovery'] : ['proof']));
  requireAllowedFields(input,new Set(allowed));
  check(protocol==='openpgp-v1' && (create || resume || action==='join') &&
    typeof id==='string' && format.test(id) && typeof member_id==='string' && /^[0-9a-f]{32}$/.test(member_id) &&
    typeof token==='string' && key.test(token));
  const stub = shard(env,id.slice(4,6));
  const db = env.WYJ_DB;
  const meta = await db.prepare("SELECT key,value FROM task14_metadata WHERE key IN ('encrypted_room_protocol','room_files')").all();
  const flags = Object.fromEntries(meta.results.map(r=>[r.key,r.value]));
  if (flags.encrypted_room_protocol!=='openpgp-v1') throw new Task14Error('需要升级房间服务',503,'room_schema_not_ready');
  const member = {member_id,policy:input.policy,account:account?.id || '',token:await sha256Hex(token)};
  const payload = {id,member};
  if (resume) {
    payload.resume = action;
    if (!account && id.startsWith('r38_00')) member.trial = (await guestSession(context))?.id;
  }
  else {
    check(typeof password==='string' && password.length<=128 && typeof privacy==='boolean' &&
      typeof invite==='string' && key.test(invite) && typeof input.name==='string');
    Object.assign(member,{privacy,public_key,fingerprint:await encryptionFingerprint(public_key),
      name:cleanString(input.name,30,'昵称') || '访客'});
    Object.assign(payload,{invite,password});
    if (create) {
      check(typeof input.secure==='boolean' && typeof input.title==='string');
      const room = payload.create = {id,invite,recovery:input.recovery===true,secure:input.secure,title:cleanString(input.title,60,'名称') || '临时房间',
        expires_at:expiryValue(input.minutes),max_messages:safeInteger(input.max_messages,1,200,50),
        files:flags.room_files==='openpgp-v1',limit:128*1024*1024};
      if (account) {
        await requireTemporaryEntitlement(db,account);
        if (room.files && await protectedStorage(env,account.id)) room.files=false;
        await consumeCreateQuota(db,account.id);
      } else {
        const session=trialOn(env) && await guestSession(context);
        if (!session) throw new Task14Error('请先登录或进入试玩',403,'room_owner_required');
        member.trial=session.id;
        // One bounded guest partition makes the existing per-sponsor limit atomic.
        check(id.startsWith('r38_00'));
        room.sponsor=await dayTag(env,request.headers.get('CF-Connecting-IP'),Date.now());
        room.expires_at=new Date(Date.now()+halfHour).toISOString();
        room.limit=guestLimit;
      }
    } else {
      checkJoinProof(proof);
      member.proof=proof;
    }
  }
  const res = await stub.fetch(route,{method:'POST',body:JSON.stringify(payload)});
  const result = await res.json();
  if (!res.ok) throw new Task14Error(result.code==='share_password_invalid' ? '访问密码错误' :
    '房间已关闭、繁忙或邀请无效', res.status, result.code);
  // Only operator-configured STUN. No built-in public provider or static TURN credentials.
  const stun = String(env.WYJ_LIVE_STUN || '').split(',').filter(s=>/^stun:(?:[a-z0-9.-]+|\[[a-f0-9:]+\]):[0-9]{1,5}$/i.test(s)).slice(0,2);
  return Response.json({ok:true,...result,stun},{headers:{'Cache-Control':'private, no-store'}});
}
