import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { isAllowedPagesFile } from './stage_pages_deploy.mjs';

const RELEASE_TOKEN = /^\d{8}-aeris-[a-z0-9-]+$/;
const TEXT_ASSET = /\.(?:html|css|js|mjs|json|txt|webmanifest|svg)$/i;
const ORIGIN = 'https://isolated.example';
const sha256 = value => createHash('sha256').update(value).digest('hex');
const utf8 = new TextDecoder(); // Mirrors Response.text(), including removal of one leading UTF-8 BOM.
const LOCAL_LAZY_IMPORT = /\b(?:import\s*\(\s*|createRetryableImport\s*\(\s*new\s+URL\s*\(\s*)(['"`])((?:\.\.?\/|\/)(?!\/)[^'"`\r\n]+)\1/g;

export function readAssetRelease(config) {
  const releases = [...config.matchAll(/export const ASSET_RELEASE = "([^"]+)";/g)];
  assert.equal(releases.length, 1, 'Exactly one browser asset release is required');
  assert.match(releases[0][1], RELEASE_TOKEN, 'Invalid browser asset release');
  return releases[0][1];
}

// The service worker is repository code, like the existing VM-based SW tests.
// Run only top-level initialization, without browser, filesystem or network APIs.
export function readWorkerRelease(worker) {
  const fields = vm.runInNewContext(`${worker}\n;JSON.stringify({
    cache: CACHE, release: RELEASE, core: CORE_SHELL, install: INSTALL_SHELL,
    optional: OPTIONAL_BRAND_ASSETS, integrity: TASK26_INTEGRITY, publicationHash: PUBLICATION_HASH
  });`, { self: { addEventListener() {} } }, { timeout: 1000, codeGeneration: { strings: false, wasm: false } });
  return JSON.parse(fields);
}

function staticFile(specifier, release) {
  assert.match(specifier, /^\/(?!\/)[a-zA-Z0-9_./-]*(?:\?[a-zA-Z0-9_.=-]+)?$/, `Invalid shell URL: ${specifier}`);
  const url = new URL(specifier, ORIGIN);
  assert.equal(url.pathname + url.search, specifier, `Noncanonical shell URL: ${specifier}`);
  const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  assert.ok(isAllowedPagesFile(file) && !file.startsWith('functions/'), `Shell URL outside static allowlist: ${specifier}`);
  if (url.search && specifier !== '/vendor/qrcode.js?v=2.0.4') {
    assert.ok(url.search === `?release=${release}` || url.search === `?v=${release}`, `Stale or invalid shell query: ${specifier}`);
  }
  return file;
}

export async function computePublication(metadata, read) {
  const { core, install, optional, release } = metadata;
  for (const [label, list] of Object.entries({ core, install, optional })) {
    assert.ok(Array.isArray(list) && (label === 'optional' || list.length), `Invalid ${label} shell list`);
    assert.equal(new Set(list).size, list.length, `Duplicate ${label} shell URL`);
  }
  const installed = new Set(install);
  assert.ok(core.every(url => installed.has(url)), 'CORE_SHELL must be part of INSTALL_SHELL');
  assert.ok(optional.every(url => !installed.has(url)), 'Optional shell item also required');
  const entries = [];
  for (const specifier of optional) staticFile(specifier, release);
  for (const specifier of install) {
    const file = staticFile(specifier, release);
    const bytes = await read(file);
    if (TEXT_ASSET.test(file)) {
      entries.push([specifier, sha256(utf8.decode(bytes).replace(/\r\n?/g, '\n'))]);
    }
  }
  return { integrity: Object.fromEntries(entries), publicationHash: sha256(JSON.stringify(entries)) };
}

export async function verifyRelease({ directory, files }) {
  const fileSet = new Set(files);
  const read = file => {
    assert.ok(fileSet.has(file), `Missing release file: ${file}`);
    return readFile(path.join(directory, file));
  };
  const release = readAssetRelease((await read('js/core/config.js')).toString('utf8'));
  const metadata = readWorkerRelease((await read('sw.js')).toString('utf8'));
  assert.equal(metadata.release, release, 'Worker release differs from ASSET_RELEASE');
  assert.equal(metadata.cache, `wyj-shell-${release}-es-modules`, 'Worker cache differs from ASSET_RELEASE');
  // Installed PWA icons use an independent, long-lived image revision.
  // Validate their file paths without conflating it with the JS/CSS release.
  const manifest = JSON.parse((await read('manifest.webmanifest')).toString('utf8'));
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length, 'Missing PWA icons');
  for (const { src } of manifest.icons) {
    const icon = new URL(src, ORIGIN);
    assert.equal(icon.origin, ORIGIN, 'PWA icons must be local');
    assert.match(icon.pathname, /^\/(?:assets\/brand\/)?[a-zA-Z0-9_-]+\.png$/);
    await read(icon.pathname.slice(1));
  }
  for (const file of files) {
    if (!/\.(?:css|html|js)$/.test(file) || /^(?:assets|functions|vendor)\//.test(file)) continue;
    const source = (await read(file)).toString('utf8');
    for (const match of source.matchAll(/[?&](?:release|v)=(\d{8}-aeris-[a-z0-9-]+)/g)) {
      assert.equal(match[1], release, `Browser release query mismatch: ${file}`);
    }
    if (!file.endsWith('.js')) continue;
    for (const [, quote, specifier] of source.matchAll(LOCAL_LAZY_IMPORT)) {
      const [pathname, query, extra] = specifier.split('?');
      const runtimeToken = quote === '`' && ['release=${ASSET_RELEASE}', 'release=${encodeURIComponent(ASSET_RELEASE)}'].includes(query);
      assert.ok(extra === undefined && (query === `release=${release}` || runtimeToken),
        `Lazy module requires the active release query: ${file} -> ${specifier}`);
      const target = pathname.startsWith('/') ? pathname.slice(1) : path.posix.join(path.posix.dirname(file), pathname);
      assert.ok(target.endsWith('.js') && fileSet.has(target), `Missing staged lazy module: ${target}`);
    }
  }
  const expected = await computePublication(metadata, read);
  assert.deepEqual(Object.keys(metadata.integrity), Object.keys(expected.integrity), 'Publication integrity URL set/order differs from install shell');
  for (const [url, hash] of Object.entries(expected.integrity)) {
    assert.equal(metadata.integrity[url], hash, `Publication integrity mismatch: ${url}`);
  }
  assert.equal(metadata.publicationHash, expected.publicationHash, 'Publication hash mismatch');
  return { asset_release: release, core_urls: metadata.core.length, install_urls: metadata.install.length,
    optional_urls: metadata.optional.length, integrity_entries: Object.keys(expected.integrity).length,
    publication_hash: expected.publicationHash };
}
