import { handleTask12Request } from './task12-api.mjs';
import { resolveTask12Account } from './task12-auth.mjs';
import { Task12Error } from './task12-model.mjs';
import { handleTask27Request } from './task27-api.mjs';
import { securityRate, task27EnrollmentEnabled } from './task27-auth.mjs';
import { POLICY_VERSIONS } from './task27-policy.mjs';
import { hasTask27 } from './task27-store.mjs';
import { envelopeCipher, opaque, unixTime } from './ds-native-crypto.mjs';
import {
  issueNativeGrant,
  nativeGrantStatus,
  nativeSchemaReady,
  reserveNonce,
  revokeNativeGrant,
} from './ds-native-store.mjs';

const ROUTE = '/api/internal/game-identity/v1';
const PRODUCTION_ISSUER = 'https://thewyj.uk';
const PRODUCTION_GAME_ORIGIN = 'https://game.thewyj.uk';
const DS_PROD_CLIENT_ID = 'ds-production-v1';
const DS_PROD_SECRET_PREFIX = 'dsprod_v1_';
const NO_STORE = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};
const ALLOWED_OPS = new Set(['login', 'register', 'introspect', 'revoke']);
const encoder = new TextEncoder();

const json = (body, status = 200) => Response.json(body, { status, headers: NO_STORE });
const fail = (code, status) => new Task12Error('Identity operation rejected', status, code);
const isObject = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));

function previewOrigin(url, project) {
  const [branch, projectLabel, ...suffix] = url.hostname.split('.');
  return (
    url.protocol === 'https:' &&
    !url.port &&
    /^[a-z0-9-]+$/.test(branch) &&
    projectLabel === project &&
    suffix.join('.') === 'pages.dev'
  );
}

function readGameConfigFields(env) {
  const packed = env?.AERIS_GAME_SSO_CONFIG;
  if (typeof packed === 'string' && packed.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(packed);
      if (isObject(parsed)) {
        return {
          enabled: parsed.enabled === true || parsed.enabled === 'true',
          clientId: String(parsed.clientId ?? '').trim(),
          secret: String(parsed.clientSecret ?? '').trim(),
          issuer: String(parsed.issuer ?? '').trim(),
          origin: String(parsed.origin ?? '').trim(),
        };
      }
    } catch {
      return { enabled: false, clientId: '', secret: '', issuer: '', origin: '' };
    }
  }
  return {
    enabled: env?.AERIS_GAME_SSO_ENABLED === 'true',
    clientId: String(env?.AERIS_GAME_SSO_CLIENT_ID ?? '').trim(),
    secret: String(env?.AERIS_GAME_SSO_CLIENT_SECRET ?? '').trim(),
    issuer: String(env?.AERIS_GAME_SSO_ISSUER ?? '').trim(),
    origin: String(env?.AERIS_GAME_SSO_ORIGIN ?? '').trim(),
  };
}

function resolveRegistration(env, url) {
  const { enabled, clientId, secret, issuer, origin } = readGameConfigFields(env);

  if (
    !enabled ||
    !task27EnrollmentEnabled(env) ||
    !/^[A-Za-z0-9._-]{1,64}$/.test(clientId) ||
    !/^[A-Za-z0-9_-]{32,128}$/.test(secret) ||
    clientId === DS_PROD_CLIENT_ID ||
    secret.startsWith(DS_PROD_SECRET_PREFIX)
  ) {
    return null;
  }

  if (env.WYJ_ENVIRONMENT === 'production') {
    if (
      issuer !== PRODUCTION_ISSUER ||
      origin !== PRODUCTION_GAME_ORIGIN ||
      url.origin !== PRODUCTION_ISSUER
    ) {
      return null;
    }
    return { clientId, secret, issuer, origin, production: true };
  }

  let gameUrl;
  let issuerUrl;
  try {
    gameUrl = new URL(origin);
    issuerUrl = new URL(issuer);
  } catch {
    return null;
  }
  if (gameUrl.origin !== origin || issuerUrl.origin !== issuer || origin === issuer) {
    return null;
  }

  if (env.WYJ_ENVIRONMENT === 'preview') {
    if (
      url.origin !== issuer ||
      !previewOrigin(issuerUrl, 'thewyj-uk') ||
      !previewOrigin(gameUrl, 'game-thewyj-uk')
    ) {
      return null;
    }
  } else if (env.WYJ_ENVIRONMENT === 'development') {
    if (
      url.origin !== issuer ||
      ![issuerUrl, gameUrl].every(
        (u) =>
          ['localhost', '127.0.0.1'].includes(u.hostname) &&
          ['http:', 'https:'].includes(u.protocol),
      )
    ) {
      return null;
    }
  } else {
    return null;
  }

  return { clientId, secret, issuer, origin, production: false };
}

function decodeBase64Url(value) {
  return Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), (ch) =>
    ch.charCodeAt(0),
  );
}

async function verifyGameBackchannel(request, client, rawBody) {
  const timestamp = request.headers.get('X-Game-Time') || '';
  const nonce = request.headers.get('X-Game-Nonce') || '';
  const supplied = request.headers.get('X-Game-Proof') || '';
  if (
    request.headers.get('X-Game-Client') !== client.clientId ||
    !/^\d{10}$/.test(timestamp) ||
    Math.abs(unixTime() - Number(timestamp)) > 30 ||
    !opaque(nonce) ||
    !opaque(supplied)
  ) {
    return null;
  }
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(client.secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const message = [
    'game-native-v1',
    client.issuer,
    client.origin,
    client.clientId,
    timestamp,
    nonce,
    rawBody,
  ].join('\n');
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    decodeBase64Url(supplied),
    encoder.encode(message),
  );
  return valid ? nonce : null;
}

async function boundedBody(request) {
  const maxBytes = 8192;
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '')) {
    throw fail('invalid_request', 415);
  }
  if (Number(request.headers.get('Content-Length') || 0) > maxBytes) {
    throw fail('request_too_large', 413);
  }
  const reader = request.body?.getReader();
  if (!reader) throw fail('invalid_request', 400);
  const bytes = new Uint8Array(maxBytes);
  let len = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (len + chunk.value.byteLength > maxBytes) {
        await reader.cancel();
        throw fail('request_too_large', 413);
      }
      bytes.set(chunk.value, len);
      len += chunk.value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  return new TextDecoder().decode(bytes.subarray(0, len));
}

async function invokeCanonical(context, path, payload, ip) {
  const issuer = new URL(context.request.url).origin;
  const headers = new Headers({
    Origin: issuer,
    'User-Agent': 'Case Fracture game gateway',
    'Content-Type': 'application/json',
  });
  if (ip) headers.set('CF-Connecting-IP', ip);
  const request = new Request(issuer + path, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const child = {
    request,
    env: context.env,
    data: context.data,
    waitUntil: (work) => context.waitUntil?.(work),
  };
  const response =
    (await handleTask27Request(child)) || (await handleTask12Request(child));
  if (!response) throw fail('operation_unavailable', 503);
  const body = await response.json();
  if (!response.ok) {
    const rawCode = body?.code ?? body?.error?.code;
    const code =
      typeof rawCode === 'string' && /^[a-z0-9_]{1,80}$/.test(rawCode)
        ? rawCode
        : 'operation_failed';
    throw fail(code, response.status);
  }
  return body;
}

async function issueSessionGrant(context, client, cipher, sessionToken, displayHint, authKind) {
  if (!opaque(sessionToken)) {
    throw fail('operation_unavailable', 503);
  }
  const sourceReq = new Request(client.issuer + '/api/me', {
    headers: { 'X-Session-Token': sessionToken },
  });
  const source = await resolveTask12Account({ request: sourceReq, env: context.env }, { touch: false });
  if (source.status === 428) {
    throw fail('policy_consent_required', 428);
  }
  if (!source.authenticated) {
    throw fail('authentication_required', source.status || 401);
  }
  const grant = await issueNativeGrant(context.env.WYJ_DB, client, cipher, sessionToken);
  if (!grant) {
    throw fail('authentication_required', 401);
  }
  return {
    accountId: String(grant.sub),
    displayHint: String(displayHint || source.account?.username || 'Aeris').slice(0, 32),
    grant: grant.grant_id,
    exp: grant.exp,
    authKind,
  };
}

/**
 * Minimal signed server-to-server identity backchannel for Case Fracture (game.thewyj.uk).
 * Strictly isolated from DS and existing Aeris SameSite=Strict web session cookies.
 */
export async function handleGameNativeRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  if (url.pathname !== ROUTE) return null;

  const client = resolveRegistration(env, url);
  if (!client) return json({ error: 'not_found' }, 404);

  if (client.production) {
    const host = request.headers.get('Host');
    if (host !== null && host !== url.host) return json({ error: 'not_found' }, 404);
    if (request.headers.has('Origin') || request.headers.has('Cookie')) {
      return json({ error: 'invalid_client' }, 401);
    }
  }

  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (url.search) return json({ error: 'invalid_request' }, 400);

  let auditOp = 'invalid';
  try {
    const rawBody = await boundedBody(request);
    const nonce = await verifyGameBackchannel(request, client, rawBody);
    if (!nonce) return json({ error: 'invalid_client' }, 401);

    const db = env.WYJ_DB;
    if (
      !opaque(env.AERIS_DS_NATIVE_SEAL_KEY) ||
      !(await hasTask27(db)) ||
      !(await nativeSchemaReady(db))
    ) {
      return json({ error: 'operation_unavailable' }, 503);
    }
    if (!(await reserveNonce(db, nonce))) {
      return json({ error: 'request_replayed' }, 409);
    }

    let envelope;
    try {
      envelope = JSON.parse(rawBody);
    } catch {
      throw fail('invalid_request', 400);
    }
    if (!isObject(envelope) || !isObject(envelope.input)) {
      throw fail('invalid_request', 400);
    }
    const { op, input, grant } = envelope;
    if (!ALLOWED_OPS.has(op)) return json({ error: 'not_found' }, 404);
    auditOp = op;

    const ip =
      typeof envelope.ip === 'string' && /^[0-9a-f:.]{1,45}$/i.test(envelope.ip)
        ? envelope.ip
        : '';

    if (op === 'introspect' || op === 'revoke') {
      if (!opaque(grant)) throw fail('invalid_request', 400);
      await securityRate(context, 'game-native-' + op, client.clientId, 600, 60);
      if (op === 'introspect') {
        return json(await nativeGrantStatus(db, client, grant, true));
      }
      await revokeNativeGrant(db, client, grant);
      return json({ revoked: true });
    }

    await securityRate(context, 'game-native-operate', ip || client.clientId, 90, 60);
    const cipher = await envelopeCipher(env.AERIS_DS_NATIVE_SEAL_KEY);

    if (op === 'register') {
      if (input.terms_accepted !== true) {
        throw fail('terms_required', 400);
      }
      const username = String(input.username ?? '').trim();
      const secret = String(input.secret ?? '');
      const confirmSecret = String(input.confirm_secret ?? '');
      await invokeCanonical(
        context,
        '/api/register',
        {
          username,
          secret,
          confirm_secret: confirmSecret,
          terms_accepted: true,
          policy_versions: POLICY_VERSIONS,
        },
        ip,
      );
      const loginRes = await invokeCanonical(
        context,
        '/api/login',
        { username, secret },
        ip,
      );
      if (loginRes.mfa_required || loginRes.password_change_required) {
        throw fail('additional_verification_required', 403);
      }
      return json(
        await issueSessionGrant(
          context,
          client,
          cipher,
          loginRes.session,
          username,
          'new_registration',
        ),
        201,
      );
    }

    // op === 'login'
    const username = String(input.username ?? '').trim();
    const secret = String(input.secret ?? '');
    const loginRes = await invokeCanonical(
      context,
      '/api/login',
      { username, secret },
      ip,
    );
    if (loginRes.mfa_required || loginRes.password_change_required) {
      // Never bypass MFA or forced password change via game backchannel.
      throw fail('additional_verification_required', 403);
    }
    return json(
      await issueSessionGrant(
        context,
        client,
        cipher,
        loginRes.session,
        username,
        'existing_login',
      ),
      200,
    );
  } catch (failure) {
    if (failure instanceof Task12Error) {
      return json({ error: failure.code }, failure.status);
    }
    console.error(
      JSON.stringify({ event: 'game_native_identity_unavailable', operation: auditOp }),
    );
    return json({ error: 'operation_unavailable' }, 503);
  }
}
