// Generic public-surface leak scanner (zero confidential content embedded).
// Reads confidential pack IDs, lesson IDs, exercise IDs, and prompt substrings from an
// external --confidential-dir outside the repo, then scans target public dirs/files.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, resolve, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeText } from './curriculum-audit-tool.mjs';

const TEXT_EXTS = new Set(['.js', '.mjs', '.cjs', '.json', '.md', '.txt', '.tsv', '.csv', '.html', '.css', '.xml', '.yml', '.yaml', '.webmanifest']);

async function walkFiles(target, out = []) {
  const st = await stat(target);
  if (st.isFile()) {
    out.push(target);
    return out;
  }
  const entries = await readdir(target, { withFileTypes: true });
  for (const e of entries) {
    if (e.name === '.git' || e.name === 'node_modules' || e.name === '.wrangler') continue;
    const full = join(target, e.name);
    if (e.isDirectory()) await walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

export async function loadConfidentialMarkers(confDir) {
  const files = (await readdir(confDir)).filter((f) => f.endsWith('.json')).sort();
  const idMarkers = new Set();
  const phraseMarkers = new Set();
  for (const file of files) {
    const pack = JSON.parse(await readFile(join(confDir, file), 'utf8'));
    if (pack.id) idMarkers.add(pack.id);
    for (const c of pack.courses || []) {
      if (c.id) idMarkers.add(c.id);
      for (const u of c.units || []) {
        if (u.id) idMarkers.add(u.id);
        for (const l of u.lessons || []) {
          if (l.id) idMarkers.add(l.id);
          for (const ex of l.exercises || []) {
            if (ex.id) idMarkers.add(ex.id);
            const norm = normalizeText(ex.prompt || '');
            if (norm.length >= 16) phraseMarkers.add(norm);
            const passageNorm = normalizeText(ex.payload?.passage || '');
            if (passageNorm.length >= 24) phraseMarkers.add(passageNorm.slice(0, 48));
          }
        }
      }
    }
  }
  return { packFiles: files.length, idMarkers: [...idMarkers], phraseMarkers: [...phraseMarkers] };
}

export async function scanPublicTargets(targets, markers) {
  const hits = [];
  let scannedFiles = 0;
  for (const target of targets) {
    const files = await walkFiles(target);
    for (const file of files) {
      const ext = extname(file).toLowerCase();
      if (!TEXT_EXTS.has(ext) && !file.endsWith('sw.js')) continue;
      const st = await stat(file);
      if (st.size > 4 * 1024 * 1024) continue;
      const content = await readFile(file, 'utf8');
      scannedFiles += 1;
      for (const id of markers.idMarkers) {
        if (content.includes(id)) {
          hits.push({ file: relative(process.cwd(), file), kind: 'confidential_id', marker: id });
        }
      }
      if (content.includes('"answer_spec"') && !file.includes('task49-curriculum-pack.mjs') && !file.endsWith('check-public-leak.mjs') && !file.includes('test') && !file.endsWith('.md')) {
        hits.push({ file: relative(process.cwd(), file), kind: 'answer_spec_key', marker: '"answer_spec"' });
      }
      const normContent = normalizeText(content);
      for (const phrase of markers.phraseMarkers) {
        if (normContent.includes(phrase)) {
          hits.push({ file: relative(process.cwd(), file), kind: 'confidential_prompt_phrase', marker: `[redacted len=${phrase.length}]` });
        }
      }
    }
  }
  return { ok: hits.length === 0, scanned_files: scannedFiles, confidential_packs_indexed: markers.packFiles, hits };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let confDir = '';
  const targets = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--confidential-dir' && args[i + 1]) confDir = resolve(args[++i]);
    else if (args[i] === '--target' && args[i + 1]) targets.push(resolve(args[++i]));
  }
  if (!confDir || !targets.length) {
    console.error('Usage: node scripts/task79/check-public-leak.mjs --confidential-dir dir --target path [--target path ...]');
    process.exit(1);
  }
  const markers = await loadConfidentialMarkers(confDir);
  const result = await scanPublicTargets(targets, markers);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}
