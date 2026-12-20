// CLI builder for Task79 complete curriculum packs.
// Writes JSON packs (with answer_spec) strictly to gitignored .wrangler/task79-complete/packs/.
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';

// Register level builder modules as they are added.
const REGISTRY = [
  { level: 'starter', module: './jp-starter.mjs' },
  { level: 'jlpt_n5', module: './jp-n5.mjs' },
  { level: 'jlpt_n4', module: './jp-n4.mjs' },
  { level: 'jlpt_n3', module: './jp-n3.mjs' },
  { level: 'jlpt_n2', module: './jp-n2.mjs' },
  { level: 'jlpt_n1', module: './jp-n1.mjs' },
  { level: 'cefr_a1', module: './en-a1.mjs' },
  { level: 'cefr_a2', module: './en-a2.mjs' },
  { level: 'cefr_b1', module: './en-b1.mjs' },
  { level: 'cefr_b2', module: './en-b2.mjs' },
  { level: 'cefr_c1', module: './en-c1.mjs' },
  { level: 'cefr_c2', module: './en-c2.mjs' },
];

export async function loadBuiltPacks(levelFilter = 'all') {
  const { existsSync } = await import('node:fs');
  const results = [];
  for (const entry of REGISTRY) {
    if (levelFilter !== 'all' && entry.level !== levelFilter) continue;
    const modPath = resolve(import.meta.dirname, entry.module);
    if (!existsSync(modPath)) {
      if (levelFilter !== 'all') {
        throw new Error(`Module for level ${levelFilter} not yet created: ${modPath}`);
      }
      continue;
    }
    const mod = await import(pathToFileURL(modPath).href);
    const built = await mod.build();
    const list = Array.isArray(built) ? built : [built];
    results.push(...list);
  }
  return results;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let levelFilter = 'all';
  const idx = args.indexOf('--level');
  if (idx !== -1 && args[idx + 1]) levelFilter = args[idx + 1];

  const outDir = resolve(import.meta.dirname, '../../../.wrangler/task79-complete');
  const packsDir = join(outDir, 'packs');
  await mkdir(packsDir, { recursive: true });

  const built = await loadBuiltPacks(levelFilter);
  if (!built.length) {
    console.log('No complete curriculum modules found for filter:', levelFilter);
    process.exit(0);
  }

  const manifest = [];
  for (const item of built) {
    const file = `${item.pack.id}.json`;
    await writeFile(join(packsDir, file), JSON.stringify(item.pack, null, 2) + '\n', 'utf8');
    manifest.push({ file, ...item.stats });
    const warn = item.stats.compact_bytes > 420 * 1024 ? ' [WARN >420KB]' : '';
    console.log(
      `BUILT ${item.stats.id} | ${item.stats.level_code} | ${item.stats.units}u/${item.stats.lessons}l/${item.stats.exercises}q | ${item.stats.compact_bytes}B | ${item.stats.content_sha256}${warn}`,
    );
  }
  if (levelFilter === 'all') {
    await writeFile(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  }
}
