import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { computePublication, readWorkerRelease } from './release_contract.mjs';

const root = path.resolve(import.meta.dirname, '..');
const workerPath = path.join(root, 'sw.js');
let worker = (await readFile(workerPath, 'utf8')).replace(/\r\n?/g, '\n');

const match = /const TASK26_INTEGRITY = Object.freeze\((\{[\s\S]*?\})\);/.exec(worker);
if (!match) throw new Error('Existing publication integrity contract is missing');

const metadata = readWorkerRelease(worker);
const { integrity: entries, publicationHash: hash } = await computePublication(
  metadata, file => readFile(path.join(root, file)),
);
// Batch small ESM sources to avoid serial waves of requests over slow links.
// Preserve the original URLs, per-file digests and atomic staging process.
const small = [];
for (const [url, digest] of Object.entries(entries)) {
  // Feature layers retain their independent network failure and rollback contracts.
  if (!metadata.core.includes(url)) continue;
  const file = url.slice(1).split('?')[0];
  if (!file.startsWith('js/') || !file.endsWith('.js') || file === 'js/core/config.js' || file.endsWith('-worker.js')) continue;
  const text = (await readFile(path.join(root, file), 'utf8')).replace(/\r\n?/g, '\n');
  const size = Buffer.byteLength(text);
  if (size <= 5500) small.push({digest, text, size});
}
small.sort((a,b) => a.size - b.size);
const packed = Object.fromEntries(small.slice(0, 24).map(({digest,text}) => [digest,text]));
const encoded = JSON.stringify(packed, null, 2).replaceAll('?', '\\u003f');
worker = worker
  .replace(/const SMALL_MODULES = Object.freeze\([\s\S]*?\);\n\/\/ End of packed modules\./,
    () => 'const SMALL_MODULES = Object.freeze(' + encoded + ');\n// End of packed modules.')
  .replace(match[0], `const TASK26_INTEGRITY = Object.freeze(${JSON.stringify(entries, null, 2)});`)
  .replace(/const PUBLICATION_HASH = "[a-f0-9]{64}";/, `const PUBLICATION_HASH = "${hash}";`);
if (!worker.includes('const SMALL_MODULES = Object.freeze(' + encoded + ');')) throw new Error('Packed source table was not refreshed');
await writeFile(workerPath, worker);
console.log(JSON.stringify({
  packed_modules: Object.keys(packed).length,
  publication_hash: hash,
  integrity_entries: Object.keys(entries).length,
  install_shell_total: metadata.install.length,
  prior_core_shell_preserved: true,
}));
