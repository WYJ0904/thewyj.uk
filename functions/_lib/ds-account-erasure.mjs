import { base64url, opaque, unixTime } from './ds-native-crypto.mjs';
import { readFileJson } from './secure-file-policy.mjs';
import { first, rows, run } from './task27-store.mjs';

export const accountErasureEventsOperation = 'account_erasure_events';
const callbackPath = '/api/internal/aeris-account-erasure/v1';
const walletStatusPath = '/api/internal/aeris-account-erasure/wallet-status/v1';
const productionAudience = ['https://thewyj.uk', 'ds-production-v1', 'https://ds.thewyj.uk'];
const audienceColumns = 'issuer = ? AND client_id = ? AND audience_origin = ?';
const eventColumns = 'sequence, event_id AS id, issuer, subject, deleted_at AS deletedAt';
const encoder = new TextEncoder();

function origin(value) {
  try {
    const url = new URL(value);
    return url.origin === value ? url : null;
  } catch {
    return null;
  }
}

function callbackConfig(env) {
  const {
    WYJ_ENVIRONMENT: stage, AERIS_DS_SSO_ISSUER: issuer,
    AERIS_DS_SSO_CLIENT_ID: clientId, AERIS_DS_SSO_ORIGIN: target,
    DS_ACCOUNT_ERASURE_SECRET: secret,
  } = env;
  if (!opaque(secret) || secret === env.AERIS_DS_SSO_CLIENT_SECRET
    || typeof clientId !== 'string' || !/^[A-Za-z0-9._-]{1,64}$/.test(clientId)) return null;

  const audience = [issuer, clientId, target];
  if (stage === 'production') {
    return audience.every((value, index) => value === productionAudience[index]) ? { audience, target, secret } : null;
  }
  if (target === issuer || audience.some(value => productionAudience.includes(value))) return null;
  const pair = [origin(issuer), origin(target)];
  if (stage === 'development' && pair.every(url => url && ['http:', 'https:'].includes(url.protocol)
    && ['localhost', '127.0.0.1'].includes(url.hostname))) return { audience, target, secret };
  if (stage === 'preview' && pair.every(url => url && url.protocol === 'https:' && !url.port && url.hostname.endsWith('.pages.dev'))) {
    return { audience, target, secret };
  }
  return null;
}

export function accountErasureAudience(env, client) {
  const config = callbackConfig(env);
  if (!config) return null;
  const [issuer, clientId, target] = config.audience;
  return issuer === client.issuer && clientId === client.clientId && target === client.origin ? config.audience : null;
}

async function schemaReady(db) {
  return Boolean(db && await first(db, "SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'aeris_ds_erasure_events'"));
}

// Replay a fixed audience snapshot, including acknowledged events, before
// making an older DS restore available. The sequence is an opaque cursor.
export async function accountErasureEventPage(db, audience, { after, through }) {
  if (!await schemaReady(db)) return null;
  const { latest } = await first(db, `SELECT coalesce(max(sequence), 0) AS latest
    FROM aeris_ds_erasure_events WHERE ${audienceColumns}`, audience);
  const end = through ?? latest;
  if (end > latest || after > end) return false;
  const limit = 50;
  const pending = await rows(db, `SELECT ${eventColumns} FROM aeris_ds_erasure_events
    WHERE ${audienceColumns} AND sequence > ? AND sequence <= ? ORDER BY sequence LIMIT ?`,
  [...audience, after, end, limit + 1]);
  const page = pending.slice(0, limit);
  return {
    events: page,
    nextAfter: pending.length > limit ? page.at(-1).sequence : end,
    through: end,
  };
}

function signingKey(secret) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

async function signedRequest(config, key, path, signatureDomain, body) {
  const timestamp = String(unixTime());
  const [issuer, clientId] = config.audience;
  const raw = JSON.stringify(body);
  const message = [signatureDomain, issuer, config.target, clientId, timestamp, raw].join('\n');
  const proof = base64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(message))));
  const response = await fetch(config.target + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json', Accept: 'application/json',
      'X-DS-Client': clientId, 'X-DS-Proof': proof, 'X-DS-Time': timestamp,
    },
    body: raw, cache: 'no-store', redirect: 'manual', signal: AbortSignal.timeout(12_000),
  });
  if (response.status !== 200 || !/^application\/json\b/i.test(response.headers.get('Content-Type') || '')) {
    await response.body?.cancel();
    return null;
  }
  return readFileJson(response, 1024);
}

async function deliver(config, key, { id, issuer, subject, deletedAt }) {
  try {
    const receipt = await signedRequest(config, key, callbackPath, 'ds-account-erasure-v1', { id, issuer, subject, deletedAt });
    return receipt?.status === 'complete';
  } catch {
    return false;
  }
}

// Only an exact issued audience grant can cause an account lookup in DS.
// Null means the account may be linked and the financial warning could not be verified.
export async function accountErasureWalletStatus(db, env, subject) {
  if (!env || !await first(db, "SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'aeris_ds_sso_grants'")) return false;
  const config = callbackConfig(env);
  const audience = env.WYJ_ENVIRONMENT === 'production' ? productionAudience
    : [env.AERIS_DS_SSO_ISSUER, env.AERIS_DS_SSO_CLIENT_ID, env.AERIS_DS_SSO_ORIGIN];
  if (!audience.every(value => typeof value === 'string' && value)) return false;
  const [issuer, clientId, target] = audience;
  const linked = await first(db, `SELECT 1 FROM aeris_ds_sso_grants
    WHERE user_id = ? AND issuer = ? AND client_id = ? AND redirect_uri = ? LIMIT 1`, [subject, issuer, clientId, target]);
  if (!linked) return false;
  if (!config) return null;
  try {
    const result = await signedRequest(config, await signingKey(config.secret), walletStatusPath,
      'ds-account-erasure-wallet-v1', { issuer, subject });
    return typeof result?.requiresAcknowledgement === 'boolean' && Object.keys(result).length === 1
      ? result.requiresAcknowledgement : null;
  } catch {
    return null;
  }
}

export async function runAccountErasureOutbox(env, subject) {
  const config = callbackConfig(env);
  if (!config) return { status: 'disabled', acknowledged: 0, pending: 0 };
  const db = env.WYJ_DB;
  if (!await schemaReady(db)) return { status: 'schema_not_ready', acknowledged: 0, pending: 0 };
  const due = await rows(db, `SELECT ${eventColumns} FROM aeris_ds_erasure_events
    WHERE ${audienceColumns} AND acknowledged_at IS NULL AND next_attempt_at <= ?
      ${subject === undefined ? '' : 'AND subject = ?'} ORDER BY next_attempt_at, sequence LIMIT 8`,
  [...config.audience, unixTime(), ...(subject === undefined ? [] : [subject])]);
  if (!due.length) return { status: 'ok', acknowledged: 0, pending: 0 };

  const key = await signingKey(config.secret);
  const results = await Promise.all(due.map(async (event) => {
    const complete = await deliver(config, key, event);
    await run(db, `UPDATE aeris_ds_erasure_events
      SET attempt_count = attempt_count + 1,
          acknowledged_at = CASE WHEN ? THEN ? ELSE NULL END,
          next_attempt_at = ? + (30 << min(attempt_count, 6))
      WHERE sequence = ? AND acknowledged_at IS NULL`,
    [complete ? 1 : 0, unixTime(), unixTime(), event.sequence]);
    return complete;
  }));
  const acknowledged = results.filter(Boolean).length;
  return { status: 'ok', acknowledged, pending: due.length - acknowledged };
}

export function nudgeAccountErasureOutbox(context, subject) {
  if (typeof context.waitUntil !== 'function' || !callbackConfig(context.env)) return;
  context.waitUntil(runAccountErasureOutbox(context.env, subject).catch(() => {
    console.error(JSON.stringify({ event: 'ds_account_erasure_nudge_failed' }));
  }));
}
