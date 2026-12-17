import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { computePublication, readAssetRelease, verifyRelease } from './release_contract.mjs';

const release = '20261215-aeris-fixture';
const stale = '20261214-aeris-fixture';
const config = `export const ASSET_RELEASE = "${release}";`;
const core = ['/', `/app.js?release=${release}`];
const optional = ['/assets/logo.png'];
const inputs = {
  'index.html': '<!doctype html>\n', 'app.js': '/* demo */\n',
  'js/core/config.js': config, 'assets/logo.png': '', 'icon-192.png': '',
  'manifest.webmanifest': JSON.stringify({ icons: [{ src: `/icon-192.png?v=${stale}` }] }),
  'js/profile/app.js': `import '../core/config.js?release=${release}';\n`,
};
const publication = await computePublication({ core, install: core, optional, release }, async f => Buffer.from(inputs[f]));
const worker = ({ install = core, integrity = publication.integrity, hash = publication.publicationHash } = {}) => [
  `const CACHE = "wyj-shell-${release}-es-modules", RELEASE = "${release}";`,
  `const CORE_SHELL = ${JSON.stringify(core)}, INSTALL_SHELL = ${JSON.stringify(install)};`,
  `const OPTIONAL_BRAND_ASSETS = ${JSON.stringify(optional)};`,
  `const TASK26_INTEGRITY = ${JSON.stringify(integrity)}, PUBLICATION_HASH = "${hash}";`,
].join('\n');

async function verify(t, overrides = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'aeris-release-contract-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const files = [];
  for (const [file, body] of Object.entries({ ...inputs, 'sw.js': worker(), ...overrides })) {
    if (body === null) continue;
    await mkdir(path.dirname(path.join(directory, file)), { recursive: true });
    await writeFile(path.join(directory, file), body);
    files.push(file);
  }
  return verifyRelease({ directory, files });
}

test('accepts one browser release and rejects duplicate declarations', () => {
  assert.equal(readAssetRelease(config), release);
  assert.throws(() => readAssetRelease(`${config}\n${config}`), /Exactly one/);
});
test('matches worker UTF-8 BOM and CRLF handling and allows independent icon revision', async t => {
  const report = await verify(t, { 'app.js': String.fromCodePoint(0xfeff) + '/* demo */\r\n' });
  assert.equal(report.publication_hash, publication.publicationHash);
  assert.equal(report.install_urls, 2);
});
test('rejects a stale release in a lazy module outside CORE_SHELL', t =>
  assert.rejects(verify(t, { 'js/profile/app.js': inputs['js/profile/app.js'].replace(release, stale) }), /Browser release query mismatch/));
test('rejects missing release queries and missing targets in literal lazy imports', async t => {
  await assert.rejects(verify(t, { 'js/profile/app.js': `createRetryableImport(new URL('../core/config.js', import.meta.url));` }), /Lazy module requires the active release query/);
  await assert.rejects(verify(t, { 'js/profile/app.js': `import('./missing.js?release=${release}');` }), /Missing staged lazy module/);
});
test('rejects a missing required file or version drift in its contents', async t => {
  await assert.rejects(verify(t, { 'app.js': null }), /Missing release file/);
  await assert.rejects(verify(t, { 'app.js': '/* different */\n' }), /Publication integrity mismatch/);
});
test('rejects duplicate or nonstatic shell entries before publishing', async t => {
  await assert.rejects(verify(t, { 'sw.js': worker({ install: [...core, '/'] }) }), /Duplicate install/);
  await assert.rejects(verify(t, { 'sw.js': worker({ install: [...core, '/api/status'] }) }), /outside static allowlist/);
});
test('rejects missing hashes and a forged publication fingerprint', async t => {
  await assert.rejects(verify(t, { 'sw.js': worker({ integrity: { '/': publication.integrity['/'] } }) }), /integrity URL set/);
  await assert.rejects(verify(t, { 'sw.js': worker({ hash: '0'.repeat(64) }) }), /Publication hash mismatch/);
});
