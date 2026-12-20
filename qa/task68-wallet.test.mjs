import "./task68-workerd.test.mjs";
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import test from 'node:test';
import { walletV1 } from '../functions/_lib/task68-wallet.mjs';

const issuer = 'http://127.0.0.1:8381', target = 'http://127.0.0.1:8380';
const secret = randomBytes(32).toString('base64url');
const env = { WYJ_ENVIRONMENT: 'development', AERIS_DS_SSO_ENABLED: 'true', AERIS_DS_SSO_ISSUER: issuer,
  AERIS_DS_SSO_ORIGIN: target, AERIS_DS_SSO_CLIENT_ID: 'fixture', DS_SHARED_WALLET_SECRET: secret,
  DS_SHARED_WALLET_ENABLED: 'true' };
const input = { subject: 'A', action: 'membership', operationId: 'op', orderId: 'O', business: 'membership',
  amountMicros: 30000000, quoteId: 'catalog-1' };
const receipt = { ok: true, state: 'settled', operationId: 'op', orderId: 'O', business: 'membership',
  amountMicros: 30000000, paidMicros: 30000000, giftMicros: 0, creditMicros: 0, quoteId: 'catalog-1' };

test('no network for disabled, wrong audience or reused secrets', async t => {
  const transport = t.mock.method(globalThis, 'fetch', () => { throw Error('unexpected network'); });
  for (const override of [{ DS_SHARED_WALLET_ENABLED: undefined }, { AERIS_DS_SSO_ENABLED: 'false' },
    { DS_ACCOUNT_ERASURE_SECRET: secret }, { AERIS_DS_SSO_CLIENT_SECRET: secret },
    { WYJ_ENVIRONMENT: 'production' }, { AERIS_DS_SSO_ORIGIN: 'https://ds.thewyj.uk' }]) {
    assert.equal((await walletV1({ ...env, ...override }, input)).error, 'UNAVAILABLE');
  }
  assert.equal(transport.mock.callCount(), 0);
});

test('verify wire signature, lost response and original status lookup', async t => {
  const transport = t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(path, target + '/api/internal/aeris-wallet/v1');
    assert.equal(options.redirect, 'error');
    const data = ['ds-shared-wallet-v1', issuer, target, 'fixture', options.headers['X-DS-Time'], options.body].join('\n');
    assert.equal(options.headers['X-DS-Proof'], createHmac('sha256', secret).update(data).digest('base64url'));
    const payload = JSON.parse(options.body);
    assert.equal(payload.issuer, issuer);
    assert.equal(payload.operationId, input.operationId);
    if (payload.action === 'membership') throw Error('receipt lost');
    return Response.json(receipt);
  });
  assert.deepEqual(await walletV1(env, input), { ok: false, error: 'UNAVAILABLE', retryable: true });
  assert.equal(transport.mock.callCount(), 1);
  assert.deepEqual(await walletV1(env, { subject: 'A', action: 'status', operationId: 'op' }), receipt);
});

test('reject unrelated or unbalanced receipts, preserve definitive insufficient funds', async t => {
  const remote = t.mock.method(globalThis, 'fetch');
  for (const invalid of [{ operationId: 'wrong' }, { orderId: 'other' }, { giftMicros: 1, paidMicros: 29999999 },
    { paidMicros: 12 }, { paidMicros: 1, amountMicros: 1 }, { creditMicros: 1 }, { state: 'unknown' }, { amountMicros: -1 }]) {
    remote.mock.mockImplementation(async () => Response.json({ ...receipt, ...invalid }));
    assert.equal((await walletV1(env, input)).error, 'UNAVAILABLE');
  }
  remote.mock.mockImplementation(async () => Response.json({ ok: false, error: 'INSUFFICIENT_FUNDS' }));
  assert.deepEqual(await walletV1(env, input), { ok: false, error: 'INSUFFICIENT_FUNDS', retryable: false });
});
