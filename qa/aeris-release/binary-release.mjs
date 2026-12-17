import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readAssetRelease, readWorkerRelease } from '../../scripts/release_contract.mjs';

const ROOT_FILES = new Set(['favicon.ico', 'icon-192.png', 'icon-512.png']);
const PUBLIC_ROOT = /^(?:assets|js|functions|vendor)\//;
const TEXT = /\.(?:html|css|js|mjs|json|txt|md|webmanifest|svg)$/i;
const binary = path => (ROOT_FILES.has(path) || PUBLIC_ROOT.test(path)) && !TEXT.test(path);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function publicationUrls(worker) {
  const metadata = readWorkerRelease(worker);
  const binaryUrls = list => list.filter(url => binary(new URL(url, 'https://local.invalid').pathname.slice(1))).sort();
  return { required: binaryUrls(metadata.install), optional: binaryUrls(metadata.optional) };
}

function trackedBaseline(root, sha) {
  assert.match(sha, /^[a-f0-9]{40}$/i, 'Release baseline must be a full commit SHA');
  const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 32 * 1024 * 1024 });
  assert.equal(git('cat-file', '-t', sha).toString('utf8').trim(), 'commit');
  const files = git('ls-tree', '-r', '-z', '--name-only', sha, '--', 'assets', 'js', 'functions', 'vendor', ...ROOT_FILES)
    .toString('utf8').split('\0').filter(binary);
  return {
    release: readAssetRelease(git('show', `${sha}:js/core/config.js`).toString('utf8')),
    urls: publicationUrls(git('show', `${sha}:sw.js`).toString('utf8')),
    rows: files.map(path => ({ path, sha256: hash(git('show', `${sha}:${path}`)) })),
  };
}

export function enforceBinaryRelease(previous, candidate) {
  const before = new Map(previous.rows.filter(row => binary(row.path)).map(row => [row.path, row.sha256]));
  const after = new Map(candidate.rows.filter(row => binary(row.path)).map(row => [row.path, row.sha256]));
  const changed = [...new Set([...before.keys(), ...after.keys()])].filter(path => before.get(path) !== after.get(path)).sort();
  const membershipChanged = JSON.stringify(previous.urls) !== JSON.stringify(candidate.urls);
  assert.ok(previous.release !== candidate.release || (!changed.length && !membershipChanged),
    `Binary Pages bytes or SW membership changed without an ASSET_RELEASE bump: ${changed.join(', ') || 'shell URL set'}`);
  return { changed_binary_paths: changed, shell_binary_urls_changed: membershipChanged, asset_release_changed: previous.release !== candidate.release };
}

export function verifyBinaryRelease({ root, baseline, rows, release, worker }) {
  return { baseline, ...enforceBinaryRelease(trackedBaseline(root, baseline), { rows, release, urls: publicationUrls(worker) }) };
}
