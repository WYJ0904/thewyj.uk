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
    return { ok: false, error: value.error, retryable: false };
  }
  if (value?.ok !== true || !amount(value.paidMicros) || !amount(value.giftMicros)) return unavailable();
  if (input.action === 'balance') {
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

export async function aiV1(env, input) {
  return signedDsRequest(env, input, 'aeris-ai-v1', '/api/internal/aeris-ai/v1',
    (_, value) => value?.ok === true ? value : unavailable());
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
