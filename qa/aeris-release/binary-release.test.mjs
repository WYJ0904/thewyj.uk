import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enforceBinaryRelease } from './binary-release.mjs';

const release = '20261215-aeris-fixture';
const rows = [{ path: 'assets/logo.png', sha256: 'a' }, { path: 'favicon.ico', sha256: 'b' }];
const urls = { required: ['/favicon.ico'], optional: ['/assets/logo.png'] };
const before = { release, rows, urls };
const rejected = /without an ASSET_RELEASE bump/;

test('stable bytes and shell membership allow a documentation-only release', () => {
  assert.deepEqual(enforceBinaryRelease(before, { ...before, rows: [...rows, { path: 'js/core/config.js', sha256: 'text' }] }), {
    changed_binary_paths: [], shell_binary_urls_changed: false, asset_release_changed: false,
  });
});

test('same-token binary mutation, additions and removals fail independently', () => {
  assert.throws(() => enforceBinaryRelease(before, { ...before, rows: [rows[0], { ...rows[1], sha256: 'c' }] }), rejected);
  assert.throws(() => enforceBinaryRelease(before, { ...before, rows: [...rows, { path: 'assets/fresh.png', sha256: 'c' }] }), rejected);
  assert.throws(() => enforceBinaryRelease(before, { ...before, rows: rows.slice(1) }), rejected);
});

test('shell binary promotion and optional removal require a changed asset token', () => {
  const candidate = { ...before, urls: { required: [...urls.required, ...urls.optional].sort(), optional: [] } };
  assert.throws(() => enforceBinaryRelease(before, candidate), rejected);
  assert.equal(enforceBinaryRelease(before, { ...candidate, release: '20261216-aeris-fixture' }).asset_release_changed, true);
});
