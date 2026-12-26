import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { handleGameNativeRequest } from '../../functions/_lib/game-native-api.mjs';
import { base64url } from '../../functions/_lib/ds-native-crypto.mjs';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const ISSUER = 'http://127.0.0.1:8788';
const GAME_ORIGIN = 'http://127.0.0.1:4173';
const CLIENT_ID = 'game-test-client';
const CLIENT_SECRET = 'test_game_secret_0123456789abcdef0123456789abcd';
const SEAL_KEY = base64url(crypto.randomBytes(32));
const PEPPER = 'test-pepper-0123456789abcdef0123456789abcdef';

function createSqliteD1() {
  const sqlite = new DatabaseSync(':memory:');
  const migDir = path.join(ROOT, 'cloudflare', 'migrations');
  const files = fs
    .readdirSync(migDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migDir, file), 'utf8');
    sqlite.exec(sql);
  }

  function makeStmt(sql) {
    return {
      _sql: sql,
      _args: [],
      bind(...args) {
        this._args = args;
        return this;
      },
      async first() {
        const s = sqlite.prepare(this._sql);
        const row = s.get(...this._args);
        return row ?? null;
      },
      async all() {
        const s = sqlite.prepare(this._sql);
        return { results: s.all(...this._args) };
      },
      async run() {
        const s = sqlite.prepare(this._sql);
        const info = s.run(...this._args);
        return { meta: { changes: Number(info.changes ?? 0) } };
      },
    };
  }

  return {
    sqlite,
    prepare: (sql) => makeStmt(sql),
    async batch(statements) {
      const results = [];
      sqlite.exec('BEGIN');
      try {
        for (const st of statements) {
          const s = sqlite.prepare(st._sql);
          if (/^\s*(SELECT|WITH)/i.test(st._sql) || /\bRETURNING\b/i.test(st._sql)) {
            const rows = s.all(...st._args);
            results.push({ results: rows, meta: { changes: rows.length } });
          } else {
            const info = s.run(...st._args);
            results.push({ results: [], meta: { changes: Number(info.changes ?? 0) } });
          }
        }
        sqlite.exec('COMMIT');
        return results;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
  };
}

function makeEnv(db, overrides = {}) {
  return {
    WYJ_DB: db,
    WYJ_ENVIRONMENT: 'development',
    TASK12_CLOUD_ACCOUNTS_ENABLED: 'true',
    TASK27_SECURITY_ENABLED: 'true',
    WYJ_TASK12_PASSWORD_PEPPER: PEPPER,
    AERIS_DS_NATIVE_SEAL_KEY: SEAL_KEY,
    AERIS_GAME_SSO_ENABLED: 'true',
    AERIS_GAME_SSO_ISSUER: ISSUER,
    AERIS_GAME_SSO_ORIGIN: GAME_ORIGIN,
    AERIS_GAME_SSO_CLIENT_ID: CLIENT_ID,
    AERIS_GAME_SSO_CLIENT_SECRET: CLIENT_SECRET,
    ...overrides,
  };
}

function signRequest(bodyObj, env = {}, overrides = {}) {
  const body = JSON.stringify(bodyObj);
  const timestamp = String(overrides.timestamp ?? Math.floor(Date.now() / 1000));
  const nonce = overrides.nonce ?? base64url(crypto.randomBytes(32));
  const clientId = env.AERIS_GAME_SSO_CLIENT_ID ?? CLIENT_ID;
  const issuer = env.AERIS_GAME_SSO_ISSUER ?? ISSUER;
  const origin = env.AERIS_GAME_SSO_ORIGIN ?? GAME_ORIGIN;
  const secret = overrides.secret ?? env.AERIS_GAME_SSO_CLIENT_SECRET ?? CLIENT_SECRET;
  const message = ['game-native-v1', issuer, origin, clientId, timestamp, nonce, body].join('\n');
  const proof = base64url(crypto.createHmac('sha256', secret).update(message).digest());
  return new Request(`${issuer}/api/internal/game-identity/v1`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Game-Client': clientId,
      'X-Game-Time': timestamp,
      'X-Game-Nonce': nonce,
      'X-Game-Proof': proof,
      ...(overrides.headers ?? {}),
    },
    body,
  });
}

test('fails closed (404) when disabled or attempting DS client ID reuse', async () => {
  const db = createSqliteD1();
  const disabledEnv = makeEnv(db, { AERIS_GAME_SSO_ENABLED: 'false' });
  const r1 = await handleGameNativeRequest({
    request: signRequest({ op: 'login', input: {} }, disabledEnv),
    env: disabledEnv,
  });
  assert.equal(r1.status, 404);

  const dsReuseEnv = makeEnv(db, { AERIS_GAME_SSO_CLIENT_ID: 'ds-production-v1' });
  const r2 = await handleGameNativeRequest({
    request: signRequest({ op: 'login', input: {} }, dsReuseEnv),
    env: dsReuseEnv,
  });
  assert.equal(r2.status, 404);

  // Also supports single compact JSON secret (AERIS_GAME_SSO_CONFIG) to save Cloudflare text bindings
  const packedEnv = {
    WYJ_DB: db,
    WYJ_ENVIRONMENT: 'development',
    TASK12_CLOUD_ACCOUNTS_ENABLED: 'true',
    TASK27_SECURITY_ENABLED: 'true',
    WYJ_TASK12_PASSWORD_PEPPER: PEPPER,
    AERIS_DS_NATIVE_SEAL_KEY: SEAL_KEY,
    AERIS_GAME_SSO_CONFIG: JSON.stringify({
      enabled: true,
      issuer: ISSUER,
      origin: GAME_ORIGIN,
      clientId: CLIENT_ID,
      clientSecret: CLIENT_SECRET,
    }),
  };
  const r3 = await handleGameNativeRequest({
    request: signRequest({ op: 'introspect', input: {}, grant: 'a'.repeat(43) }, packedEnv),
    env: packedEnv,
  });
  assert.equal(r3.status, 200);
});

test('rejects invalid HMAC proof and nonce replay', async () => {
  const db = createSqliteD1();
  const env = makeEnv(db);
  const badRes = await handleGameNativeRequest({
    request: signRequest({ op: 'introspect', input: {}, grant: 'a'.repeat(43) }, env, {
      secret: 'wrong_secret_0123456789abcdef0123456789abcdef',
    }),
    env,
  });
  assert.equal(badRes.status, 401);

  const fixedNonce = base64url(crypto.randomBytes(32));
  const first = await handleGameNativeRequest({
    request: signRequest({ op: 'introspect', input: {}, grant: 'a'.repeat(43) }, env, {
      nonce: fixedNonce,
    }),
    env,
  });
  assert.equal(first.status, 200);
  const replay = await handleGameNativeRequest({
    request: signRequest({ op: 'introspect', input: {}, grant: 'a'.repeat(43) }, env, {
      nonce: fixedNonce,
    }),
    env,
  });
  assert.equal(replay.status, 409);
});

test('registers, logs in, introspects, and revokes real canonical Aeris accounts', async () => {
  const db = createSqliteD1();
  const env = makeEnv(db);

  // Reject register without terms_accepted
  const noTerms = await handleGameNativeRequest({
    request: signRequest(
      {
        op: 'register',
        input: {
          username: 'cfplayer1',
          secret: 'StrongPass#2026',
          confirm_secret: 'StrongPass#2026',
          terms_accepted: false,
        },
      },
      env,
    ),
    env,
  });
  assert.equal(noTerms.status, 400);

  // Register valid account
  const regRes = await handleGameNativeRequest({
    request: signRequest(
      {
        op: 'register',
        input: {
          username: 'cfplayer1',
          secret: 'StrongPass#2026',
          confirm_secret: 'StrongPass#2026',
          terms_accepted: true,
        },
      },
      env,
    ),
    env,
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.headers.get('Cache-Control'), 'no-store');
  const regData = await regRes.json();
  assert.equal(regData.authKind, 'new_registration');
  assert.ok(regData.accountId);
  assert.match(regData.grant, /^[A-Za-z0-9_-]{43}$/);

  // Login with same account -> existing_login
  const loginRes = await handleGameNativeRequest({
    request: signRequest(
      {
        op: 'login',
        input: {
          username: 'cfplayer1',
          secret: 'StrongPass#2026',
        },
      },
      env,
    ),
    env,
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  assert.equal(loginData.authKind, 'existing_login');
  assert.equal(loginData.accountId, regData.accountId);

  // Introspect active grant (must include sub & exp for subject binding)
  const intro1 = await handleGameNativeRequest({
    request: signRequest({ op: 'introspect', input: {}, grant: loginData.grant }, env),
    env,
  });
  assert.equal(intro1.status, 200);
  const intro1Data = await intro1.json();
  assert.equal(intro1Data.active, true);
  assert.equal(String(intro1Data.sub), String(regData.accountId));
  assert.ok(Number(intro1Data.exp) > Math.floor(Date.now() / 1000));
  assert.ok(Number(loginData.exp) > Math.floor(Date.now() / 1000));

  // MFA restriction check: enabling MFA blocks backchannel password-only login (403)
  db.sqlite
    .prepare(
      "UPDATE task27_security SET mfa_method = 'totp', totp_ciphertext = 'dummy-enc' WHERE user_id = ?",
    )
    .run(regData.accountId);
  const mfaBlocked = await handleGameNativeRequest({
    request: signRequest(
      {
        op: 'login',
        input: { username: 'cfplayer1', secret: 'StrongPass#2026' },
      },
      env,
    ),
    env,
  });
  assert.equal(mfaBlocked.status, 403);
  assert.equal((await mfaBlocked.json()).error, 'additional_verification_required');

  // Revoke grant -> introspect returns inactive
  const rev = await handleGameNativeRequest({
    request: signRequest({ op: 'revoke', input: {}, grant: loginData.grant }, env),
    env,
  });
  assert.equal(rev.status, 200);
  const intro2 = await handleGameNativeRequest({
    request: signRequest({ op: 'introspect', input: {}, grant: loginData.grant }, env),
    env,
  });
  assert.equal((await intro2.json()).active, false);
});
