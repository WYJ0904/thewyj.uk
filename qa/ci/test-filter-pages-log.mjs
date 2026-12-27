import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const input = [
  '{"headers":{"MF-Proxy-Shared-Secret":"fixture-only"}}',
  'miniflare_proxy_shared_secret: fixture-only',
  'proxyToUserWorkerAuthenticationSecret=fixture-only',
  'Error in C:\\Users\\sample\\app.js for user+tag@example.invalid',
  ...['Users', 'home'].map(dir => '/' + dir + '/sample/file'),
  'D1_ERROR: missing table',
].join('\r\n');
const result = spawnSync(process.execPath, ['qa/ci/filter-pages-log.mjs'], { input, encoding: 'utf8' });
assert.equal(result.status, 0);
assert.equal(result.stderr, '');
assert.deepEqual(result.stdout.trim().split('\n'), [
  ...Array(3).fill('[redacted local proxy credentials]'),
  'Error in <home>\\app.js for <email>',
  '<home>/file',
  '<home>/file',
  'D1_ERROR: missing table',
]);
