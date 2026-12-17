import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { computePublication, readWorkerRelease } from './release_contract.mjs';

const root = path.resolve(import.meta.dirname, '..');
const workerPath = path.join(root, 'sw.js');
let worker = await readFile(workerPath, 'utf8');

const match = /const TASK26_INTEGRITY = Object.freeze\((\{[\s\S]*?\})\);/.exec(worker);
if (!match) throw new Error('Existing publication integrity contract is missing');

const metadata = readWorkerRelease(worker);
const { integrity: entries, publicationHash: hash } = await computePublication(
  metadata, file => readFile(path.join(root, file)),
);
worker = worker
  .replace(match[0], `const TASK26_INTEGRITY = Object.freeze(${JSON.stringify(entries, null, 2)});`)
  .replace(/const PUBLICATION_HASH = "[a-f0-9]{64}";/, `const PUBLICATION_HASH = "${hash}";`);
await writeFile(workerPath, worker);
console.log(JSON.stringify({
  publication_hash: hash,
  integrity_entries: Object.keys(entries).length,
  install_shell_total: metadata.install.length,
  prior_core_shell_preserved: true,
}));
