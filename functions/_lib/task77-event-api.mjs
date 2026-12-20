import { registration, boundedBody } from './ds-native-api.mjs';
import { opaque, verifyBackchannel } from './ds-native-crypto.mjs';
import { reserveNonce } from './ds-native-store.mjs';
import { invitesEnabled, handleSignedInviteEvent } from './task77-invites.mjs';

const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function inviteEventRequest({ request, env }) {
  const url = new URL(request.url);
  if (url.pathname !== '/api/internal/ds-invites/v1') return null;
  const client = registration(env, url);
  const secret = env.DS_INVITE_EVENTS_SECRET;
  if (!client || client.issuer !== url.origin || client.origin !== env.AERIS_DS_SSO_ORIGIN
    || !opaque(secret)
    || [client.secret, env.DS_SHARED_WALLET_SECRET, env.DS_SHARED_STORAGE_SECRET, env.DS_ACCOUNT_ERASURE_SECRET, env.DS_OPERATIONS_SECRET].includes(secret)
    || request.method !== 'POST' || url.search || request.headers.has('Origin') || request.headers.has('Cookie')) {
    return reply({ ok: false, error: 'FORBIDDEN' }, 403);
  }
  let raw;
  try { raw = await boundedBody(request); } catch { return reply({ ok: false, error: 'INVALID' }, 400); }
  const nonce = await verifyBackchannel(request, { ...client, secret }, raw);
  if (!nonce) return reply({ ok: false, error: 'FORBIDDEN' }, 403);
  const db = env.WYJ_DB;
  try {
    if (!invitesEnabled(env)) return reply({ ok: false, error: 'UNAVAILABLE' }, 503);
    if (!await reserveNonce(db, nonce)) return reply({ ok: false, error: 'REPLAY' }, 409);
    const result = await handleSignedInviteEvent(db, env, JSON.parse(raw));
    return reply(result.body, result.status);
  } catch {
    return reply({ ok: false, error: 'UNAVAILABLE' }, 503);
  }
}
