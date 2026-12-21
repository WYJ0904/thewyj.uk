import { registration, boundedBody } from './ds-native-api.mjs';
import { opaque, verifyBackchannel } from './ds-native-crypto.mjs';
import { reserveNonce } from './ds-native-store.mjs';
import { membershipForBilling } from './task67-entitlements.mjs';

const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function rechargeMembership({ request, env }) {
  const url = new URL(request.url);
  if (url.pathname !== '/api/internal/ds-recharge-membership/v1') return null;
  const client = registration(env,url);
  const secret = env.DS_SHARED_WALLET_SECRET;
  if (!client || client.issuer !== url.origin || client.origin !== env.AERIS_DS_SSO_ORIGIN
    || env.DS_SHARED_WALLET_ENABLED !== 'true' || !opaque(secret)
    || [client.secret,env.DS_SHARED_STORAGE_SECRET,env.DS_ACCOUNT_ERASURE_SECRET,env.DS_ADMIN_CONTROL_SECRET].includes(secret)
    || request.method !== 'POST' || url.search || request.headers.has('Cookie') || request.headers.has('Origin')) {
    return reply({ok:false},403);
  }
  try {
    const raw=await boundedBody(request);
    const nonce=await verifyBackchannel(request,{...client,secret},raw);
    if(!nonce)return reply({ok:false},403);
    const data=JSON.parse(raw);
    if(data?.version!=='recharge.membership.v1'||typeof data.subject!=='string'||!/^[A-Za-z0-9._:-]{1,128}$/.test(data.subject)
      || Object.keys(data).length!==2)return reply({ok:false},400);
    if(!await reserveNonce(env.WYJ_DB,nonce))return reply({ok:false},409);
    const result=await membershipForBilling(env.WYJ_DB,data.subject);
    return reply({ok:true,version:data.version,nonce,paidMember:result.paidMember,asOf:result.asOf});
  } catch {
    return reply({ok:false},503);
  }
}
