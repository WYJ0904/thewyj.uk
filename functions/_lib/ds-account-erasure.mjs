import { base64url, opaque, unixTime } from './ds-native-crypto.mjs';
import { readFileJson } from './secure-file-policy.mjs';
import { assertion, first, rows, run } from './task27-store.mjs';

export const accountErasureEventsOperation = 'account_erasure_events';
const callbackPath = '/api/internal/aeris-account-erasure/v1';
const walletStatusPath = '/api/internal/aeris-account-erasure/wallet-status/v1';
const walletPreparePath = '/api/internal/aeris-account-erasure/wallet-prepare/v1';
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

async function signedRequest(config, key, path, signatureDomain, body, acceptsConflict = false) {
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
  if ((response.status !== 200 && !(acceptsConflict && response.status === 409))
    || !/^application\/json\b/i.test(response.headers.get('Content-Type') || '')) {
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

const linkedGrant = (audience) => `SELECT 1 FROM aeris_ds_sso_grants WHERE user_id=?
  ${audience ? 'AND issuer=? AND client_id=? AND redirect_uri=?' : ''}`;

export async function accountErasureWalletLink(db, env, subject) {
  const hasGrants = Boolean(await first(db, "SELECT 1 FROM sqlite_schema WHERE type='table' AND name='aeris_ds_sso_grants'"));
  if (!hasGrants) return { linked: false, hasGrants, audience: null };
  const configured = env?.WYJ_ENVIRONMENT === 'production' ? productionAudience
    : [env?.AERIS_DS_SSO_ISSUER, env?.AERIS_DS_SSO_CLIENT_ID, env?.AERIS_DS_SSO_ORIGIN];
  // With an ambiguous configuration, fail closed for accounts that have used
  // native DS. An exact known audience keeps unrelated grants separate.
  const audience = configured.every(value => typeof value === 'string' && value) ? configured : null;
  const linked = Boolean(await first(db, linkedGrant(audience) + ' LIMIT 1', [subject, ...(audience ?? [])]));
  return { linked, hasGrants, audience };
}

// Only an exact issued audience grant can cause an account lookup in DS.
export async function accountErasureWalletStatus(db, env, subject) {
  const link = await accountErasureWalletLink(db, env, subject);
  const lifecycle = env?.TASK73_LIFECYCLE === '1';
  if (!link.linked && !lifecycle) return link;
  if (lifecycle && (!link.audience || !link.hasGrants)) return null;
  const config = env && callbackConfig(env);
  if (!config) return null;
  try {
    const result = await signedRequest(config, await signingKey(config.secret), walletStatusPath,
      'ds-account-erasure-wallet-v1', { issuer: config.audience[0], subject, ...(lifecycle ? { lifecycle: true } : {}) });
    if (lifecycle) {
      if (!link.linked) return result?.unlinked === true && Object.keys(result).length === 1
        ? { ...link, paid: '0', gift: '0', requiresAcknowledgement: false } : null;
      if (!opaque(result?.walletRevision) || ![result.paid,result.gift].every(x =>
        typeof x === 'string' && /^(0|[1-9][0-9]{0,18})$/.test(x)) ||
        typeof result.protected !== 'boolean' || typeof result.blocked !== 'boolean' ||
        result.requiresAcknowledgement !== (BigInt(result.paid) + BigInt(result.gift) > 0n)) return null;
      return { ...link, paid: result.paid, gift: result.gift, protected: result.protected,
        blocked: result.blocked, requiresAcknowledgement: result.requiresAcknowledgement, walletRevision: result.walletRevision };
    }
    return typeof result?.requiresAcknowledgement === 'boolean' && opaque(result.walletRevision) && Object.keys(result).length === 2
      ? { ...link, requiresAcknowledgement: result.requiresAcknowledgement, walletRevision: result.walletRevision }
      : null;
  } catch {
    return null;
  }
}

const prepareConflicts = new Set(['WALLET_CHANGED', 'WALLET_ACK_REQUIRED',
  'WALLET_PREPARATION_CONFLICT', 'WALLET_PREPARATION_EXPIRED']);

export async function prepareAccountErasureWallet(env, subject, walletRevision, acknowledged, inactivity = false) {
  const config = env && callbackConfig(env);
  if (!config || !opaque(walletRevision)) return null;
  const intentId = crypto.randomUUID().replaceAll('-', '');
  try {
    const result = await signedRequest(config, await signingKey(config.secret), walletPreparePath,
      'ds-account-erasure-wallet-prepare-v1',
      { issuer: config.audience[0], subject, intentId, walletRevision, acknowledged,
        ...(env.TASK73_LIFECYCLE === '1' ? { lifecycle: inactivity ? 'inactive' : true } : {}) }, true);
    if (prepareConflicts.has(result?.error) && Object.keys(result).length === 1) return result.error;
    const expiry = result?.expiresAt;
    const now = unixTime();
    return result?.intentId === intentId && Object.keys(result).length === 2
      && Number.isSafeInteger(expiry) && expiry > now && expiry <= now + 35 ? { intentId, expiresAt: expiry } : null;
  } catch {
    return null;
  }
}

// Put the final check after the account and event writes in the same batch.
// A failed assertion rolls back the closure, grant consumption and outbox.
export function accountErasureWalletGuards(db, subject, link, prepared) {
  if (link.linked) {
    return assertion(db, `?>unixepoch() AND EXISTS(${linkedGrant(link.audience)})`,
      [prepared.expiresAt, subject, ...(link.audience ?? [])]);
  }
  if (!link.hasGrants) return [];
  return assertion(db, `NOT EXISTS(${linkedGrant(link.audience)})`, [subject, ...(link.audience ?? [])]);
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
