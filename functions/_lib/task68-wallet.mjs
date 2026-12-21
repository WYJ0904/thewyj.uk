import { noFollow } from './no-follow.mjs';
import { base64url, opaque, unixTime } from './ds-native-crypto.mjs';

const encoder = new TextEncoder();
const unavailable = () => ({ ok: false, error: 'UNAVAILABLE', retryable: true });
const amount = n => Number.isSafeInteger(n) && n >= 0;
const states = new Set(['reserved', 'dispatched', 'expired', 'released', 'settled', 'refunded']);

function validAudience(stage, issuer, target, client) {
  if (stage === 'production') {
    return issuer === 'https://thewyj.uk' && target === 'https://ds.thewyj.uk' && client === 'ds-production-v1';
  }
  if (!client || client === 'ds-production-v1' || issuer === target) return false;
  if (stage === 'preview') return /^https:\/\/[a-z0-9-]+\.thewyj-uk\.pages\.dev$/.test(issuer)
    && /^https:\/\/[a-z0-9-]+\.ds-thewyj-uk\.pages\.dev$/.test(target);
  return stage === 'development' && [issuer, target].every(v => /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(v));
}

function receipt(input, value) {
  if (value?.ok === false && ['INVALID', 'CONFLICT', 'FORBIDDEN', 'NOT_FOUND', 'INSUFFICIENT_FUNDS'].includes(value.error)) {
    return {
      ok: false,
      error: value.error,
      retryable: false,
      ...(value.reason !== undefined ? { errorCode: value.reason, reason: value.reason } : {}),
      ...(value.walletInitialized !== undefined ? { walletInitialized: Boolean(value.walletInitialized) } : {}),
      ...(value.walletEligible !== undefined ? { walletEligible: Boolean(value.walletEligible) } : {}),
      ...(value.sharedSubjectStatus !== undefined ? { sharedSubjectStatus: value.sharedSubjectStatus } : {}),
      ...(value.flags && typeof value.flags === 'object' ? { flags: value.flags } : {}),
    };
  }
  if (input.action === 'wallet_status' || input.action === 'initialize') {
    if (value?.ok !== true || typeof value.walletInitialized !== 'boolean' || typeof value.walletEligible !== 'boolean'
      || typeof value.sharedSubjectStatus !== 'string') return unavailable();
    return value;
  }
  if (value?.ok !== true || !amount(value.paidMicros) || !amount(value.giftMicros)) return unavailable();
  if (input.action === 'balance' || input.action === 'statement') {
    return [value.availableMicros, value.reservedMicros, value.paidAvailableMicros, value.giftAvailableMicros].every(amount)
      && value.availableMicros === value.paidAvailableMicros + value.giftAvailableMicros
      && value.availableMicros + value.reservedMicros === value.paidMicros + value.giftMicros ? value : unavailable();
  }
  if (value.operationId !== input.operationId || !states.has(value.state) || !amount(value.amountMicros)
    || value.amountMicros !== value.paidMicros + value.giftMicros || !amount(value.creditMicros)
    || !value.orderId || !value.business || !value.quoteId
    || ['orderId', 'business', 'quoteId'].some(k => input[k] !== undefined && value[k] !== input[k])
    || (value.business === 'membership' && value.giftMicros !== 0)
    || (input.action === 'membership' && (value.amountMicros !== input.amountMicros
      || value.creditMicros !== (input.credits ?? []).reduce((total, item) => total + item.amountMicros, 0)))
    || (input.action === 'settle' && value.amountMicros !== input.amountMicros)
    || (input.action === 'reserve' && ['reserved', 'dispatched'].includes(value.state)
      && value.amountMicros !== input.amountMicros)) return unavailable();
  return value;
}

// Only server-owned intents may reach this adapter. Never forward a browser body.
export async function walletV1(env, input) {
  return signedDsRequest(env, input, 'ds-shared-wallet-v1', '/api/internal/aeris-wallet/v1', receipt);
}

export async function walletStatus(env, subject) {
  return walletV1(env, { action: 'wallet_status', subject });
}

export async function initializeSharedWallet(env, subject, { source = 'wallet_access', initializedBy = subject } = {}) {
  return walletV1(env, { action: 'initialize', subject, source, initializedBy });
}

// Only these DS decisions may become public GPT status codes. Never forward a denial payload.
const aiReasons = new Map([
  ['OPENAI_BUDGET_UNVERIFIED','gpt_pending'], ['OPENAI_BUDGET_PERIOD_UNAVAILABLE','gpt_exhausted'],
  ['OPENAI_GIFT_BUDGET_EXCEEDED','gpt_exhausted'], ['OPENAI_BUDGET_CLOSING','gpt_closing'],
  ['OPENAI_MONTHLY_BUDGET_EXCEEDED','gpt_period_limit'], ['OPENAI_DAILY_BUDGET_EXCEEDED','gpt_daily'],
  ['OPENAI_REQUEST_BUDGET_EXCEEDED','gpt_request'], ['OPENAI_CONCURRENT_LIMIT','gpt_concurrent'],
  ['OPENAI_BUDGET_HELD','gpt_held'], ['OPENAI_BUDGET_CHANGED','gpt_changed'],
  ['OPENAI_PRICE_UNVERIFIED','gpt_price'], ['OPENAI_ACCESS_DENIED','gpt_access'],
  ['OPENAI_CONFIG_UNAVAILABLE','gpt_config'], ['OPENAI_CONTEXT_LIMIT','gpt_context'],
  ['DUPLICATE_REQUEST','DUPLICATE_REQUEST'],
]);

export async function aiV1(env, input) {
  return signedDsRequest(env, input, 'aeris-ai-v1', '/api/internal/aeris-ai/v1',
    (_, value) => {
      if (value?.ok === true) return value;
      const error = value?.ok === false && aiReasons.get(value.error);
      return error ? { ok:false, error } : unavailable();
    });
}

// Analytics never requires wallet activation. Its independent secret cannot sign a wallet request.
export function signedOperationsRequest(env, input, validate) {
  return signedDsRequest(env, input, 'aeris-operations-v1', '/api/internal/aeris-operations/v1', validate);
}

async function signedDsRequest(env, input, purpose, path, validate) {
  const operations = purpose === 'aeris-operations-v1';
  const { AERIS_DS_SSO_ISSUER: issuer, AERIS_DS_SSO_ORIGIN: target, AERIS_DS_SSO_CLIENT_ID: client,
    DS_SHARED_WALLET_SECRET: walletSecret } = env;
  const secret = operations ? env.DS_OPERATIONS_SECRET : walletSecret;
  if (operations && [walletSecret, env.DS_SHARED_STORAGE_SECRET].includes(secret)) return unavailable();
  if ((operations ? env.DS_OPERATIONS_ENABLED : env.DS_SHARED_WALLET_ENABLED) !== 'true' || env.AERIS_DS_SSO_ENABLED !== 'true'
    || !validAudience(env.WYJ_ENVIRONMENT, issuer, target, client) || !opaque(secret)
    || secret === env.AERIS_DS_SSO_CLIENT_SECRET || secret === env.DS_ACCOUNT_ERASURE_SECRET) return unavailable();
  try {
    const timestamp = String(unixTime());
    const body = JSON.stringify({ ...input, issuer });
    const data = [purpose, issuer, target, client, timestamp, body].join('\n');
    const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const proof = base64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(data))));
    const response = await fetch(target + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-DS-Time': timestamp,
        'X-DS-Client': client, 'X-DS-Proof': proof },
      body, redirect: noFollow, cache: 'no-store', signal: AbortSignal.timeout(8000),
    });
    if (!response.ok || response.redirected) return unavailable();
    return validate(input, await response.json());
  } catch {
    // A timeout can follow a committed debit. Only status or exact replay can resolve it.
    return unavailable();
  }
}

// No browser-supplied identity or ordering clause crosses the wallet boundary.
export async function walletStatement(env,subject,query,{autoInit=false}={}) {
  const filter=query.get('filter')??'all';
  const cursor=query.get('cursor')??'';
  const after=query.get('giftAfter')??'0';
  if (![...query.keys()].every(k=>['filter','cursor','giftAfter'].includes(k)&&query.getAll(k).length===1)
      || !['all','funding','usage','refund','reversal','adjustment','hold'].includes(filter)
      || cursor.length>4096 || !/^\d{1,15}$/.test(after)) return {ok:false,error:'INVALID'};
  const page=await walletV1(env,{action:'statement',subject,filter,cursor,giftAfter:Number(after),...(autoInit?{autoInit:true}:{})});
  if(!page.ok)return page;
  const {currency,paidMicros,giftMicros,availableMicros,reservedMicros,frozenMicros,paidAvailableMicros,
    giftAvailableMicros,records,giftLots,nextCursor,nextGiftAfter,
    walletInitialized,walletEligible,sharedSubjectStatus,errorCode}=page;
  if(currency!=='CNY'||!amount(frozenMicros)||frozenMicros>reservedMicros||
    paidAvailableMicros>paidMicros||giftAvailableMicros>giftMicros||
    !Array.isArray(records)||records.length>20||!Array.isArray(giftLots)||giftLots.length>20||
    !(nextCursor===null||typeof nextCursor==='string'&&nextCursor.length<=4096)||
    !(nextGiftAfter===null||amount(nextGiftAfter)&&nextGiftAfter>Number(after)))return unavailable();
  const entries=[],lots=[];
  for(const r of records){
    if(!r||typeof r.id!=='string'||!['order','funding','usage','refund','reversal','adjustment','hold'].includes(r.kind)||
      !['debit','credit','none'].includes(r.direction)||!amount(r.createdAt)||typeof r.amountMicros!=='string'||
      !/^\d{1,16}$/.test(r.amountMicros)||typeof r.state!=='string')return unavailable();
    if(!['ds','aeris'].includes(r.product)||r.createdAt>8640000000000000)return unavailable();
    const {id,kind,state,createdAt,amountMicros,direction,channel,orderId,originalPostingId,product,business}=r;
    entries.push({id,kind,state,createdAt,amountMicros,direction,channel,orderId,originalPostingId,product,business});
  }
  for(const lot of giftLots){
    if(!lot||![lot.expiresAt,lot.remainingMicros,lot.lockedMicros].every(amount)||lot.lockedMicros>lot.remainingMicros)return unavailable();
    const {expiresAt,remainingMicros,lockedMicros}=lot;
    lots.push({expiresAt,remainingMicros,lockedMicros});
  }
  return {ok:true,currency,paidMicros,giftMicros,availableMicros,reservedMicros,frozenMicros,paidAvailableMicros,
    giftAvailableMicros,records:entries,giftLots:lots,nextCursor,nextGiftAfter,
    ...(walletInitialized!==undefined?{walletInitialized}:{}),
    ...(walletEligible!==undefined?{walletEligible}:{}),
    ...(sharedSubjectStatus!==undefined?{sharedSubjectStatus}:{}),
    ...(errorCode!==undefined?{errorCode}:{})};
}
