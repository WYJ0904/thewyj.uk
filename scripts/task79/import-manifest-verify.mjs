// Generic Task79 manifest integrity verifier (zero private content embedded).
// Checks file_sha256, Task49 contentSha256, version ordering, exposure classification,
// and verifies CONFIDENTIAL_ASSESSMENT packs have zero overlap with exposed sources.
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateContentPack } from '../../functions/_lib/task49-curriculum-pack.mjs';
import {
  buildShingles,
  jaccard,
  normalizeText,
  promptFingerprintText,
  sha256,
} from './curriculum-audit-tool.mjs';

export const ALLOWED_EXPOSURE_CLASSES = new Set([
  'PUBLIC_BUILTIN',
  'PUBLIC_EXPOSED_PRACTICE',
  'PRIVATE_PRACTICE_REVIEW_REQUIRED',
  'CONFIDENTIAL_ASSESSMENT',
]);

export async function verifyControlledManifest(manifestPath, baseDir, { jaccardThreshold = 0.55 } = {}) {
  const raw = JSON.parse(await readFile(manifestPath, 'utf8'));
  const entries = Array.isArray(raw) ? raw : raw.packs;
  if (!Array.isArray(entries) || !entries.length) {
    throw new Error('Manifest must be a non-empty array or { packs: [...] }');
  }

  const errors = [];
  const versionSeen = new Map();
  const exposedIds = new Set();
  const exposedNorms = new Set();
  const exposedShingles = [];
  const confidentialChecks = [];
  const verified = [];

  for (const entry of entries) {
    if (!ALLOWED_EXPOSURE_CLASSES.has(entry.exposure_class)) {
      errors.push(`invalid exposure_class for ${entry.id || entry.file}: ${entry.exposure_class}`);
      continue;
    }
    const filePath = resolve(baseDir, entry.file);
    const bytes = await readFile(filePath);
    const actualFileSha = sha256(bytes);
    if (entry.file_sha256 && actualFileSha !== entry.file_sha256) {
      errors.push(`file_sha256 mismatch: ${entry.file}`);
    }
    const pack = JSON.parse(bytes.toString('utf8'));
    const val = await validateContentPack(pack);
    if (entry.content_sha256 && val.contentSha256 !== entry.content_sha256) {
      errors.push(`content_sha256 mismatch: ${entry.file}`);
    }
    if (entry.pack_key && val.packKey !== entry.pack_key) {
      errors.push(`pack_key mismatch: ${entry.file}`);
    }
    if (entry.version && val.version !== entry.version) {
      errors.push(`version mismatch: ${entry.file}`);
    }
    const prevVersions = versionSeen.get(val.packKey) || [];
    if (prevVersions.some((v) => v >= val.versionNum)) {
      errors.push(`non-monotonic version_num for ${val.packKey}: ${val.versionNum} after ${prevVersions.join(',')}`);
    }
    prevVersions.push(val.versionNum);
    versionSeen.set(val.packKey, prevVersions);

    const exercises = [];
    for (const c of pack.courses || []) {
      for (const u of c.units || []) {
        for (const l of u.lessons || []) {
          for (const ex of l.exercises || []) {
            exercises.push(ex);
          }
        }
      }
    }

    if (entry.exposure_class === 'CONFIDENTIAL_ASSESSMENT') {
      confidentialChecks.push({ entry, val, exercises });
    } else {
      for (const ex of exercises) {
        exposedIds.add(ex.id);
        const text = promptFingerprintText(ex);
        const norm = normalizeText(text);
        if (norm) exposedNorms.add(norm);
        exposedShingles.push({ id: ex.id, language: val.language, norm, shingles: buildShingles(text) });
      }
    }

    verified.push({
      id: val.id,
      pack_key: val.packKey,
      version: val.version,
      version_num: val.versionNum,
      language: val.language,
      level_code: val.levelCode,
      exposure_class: entry.exposure_class,
      file_sha256: actualFileSha,
      content_sha256: val.contentSha256,
      exercise_count: exercises.length,
    });
  }

  let confidentialOverlapCount = 0;
  for (const { val, exercises } of confidentialChecks) {
    for (const ex of exercises) {
      if (exposedIds.has(ex.id)) {
        errors.push(`CONFIDENTIAL_ID_EXPOSED: ${val.id}/${ex.id}`);
        confidentialOverlapCount += 1;
      }
      const text = promptFingerprintText(ex);
      const norm = normalizeText(text);
      if (exposedNorms.has(norm)) {
        errors.push(`CONFIDENTIAL_EXACT_TEXT_EXPOSED: ${val.id}/${ex.id}`);
        confidentialOverlapCount += 1;
        continue;
      }
      const sh = buildShingles(text);
      if (sh.size < 4) continue;
      for (const exp of exposedShingles) {
        if (exp.language !== val.language || exp.shingles.size < 4) continue;
        const minS = Math.min(sh.size, exp.shingles.size);
        const maxS = Math.max(sh.size, exp.shingles.size);
        if (minS / maxS < jaccardThreshold) continue;
        const sim = jaccard(sh, exp.shingles);
        if (sim >= jaccardThreshold) {
          errors.push(`CONFIDENTIAL_NEAR_MATCH(${sim.toFixed(3)}): ${val.id}/${ex.id} ~ ${exp.id}`);
          confidentialOverlapCount += 1;
          break;
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    checked_packs: verified.length,
    confidential_packs: confidentialChecks.length,
    confidential_overlap_count: confidentialOverlapCount,
    errors,
    verified,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const manifestIdx = args.indexOf('--manifest');
  const baseIdx = args.indexOf('--base-dir');
  if (manifestIdx === -1 || !args[manifestIdx + 1]) {
    console.error('Usage: node scripts/task79/import-manifest-verify.mjs --manifest path [--base-dir dir]');
    process.exit(1);
  }
  const manifestPath = resolve(args[manifestIdx + 1]);
  const baseDir = baseIdx !== -1 && args[baseIdx + 1] ? resolve(args[baseIdx + 1]) : resolve(manifestPath, '..');
  const res = await verifyControlledManifest(manifestPath, baseDir);
  console.log(JSON.stringify({
    ok: res.ok,
    checked_packs: res.checked_packs,
    confidential_packs: res.confidential_packs,
    confidential_overlap_count: res.confidential_overlap_count,
    error_count: res.errors.length,
    errors: res.errors.slice(0, 50),
  }, null, 2));
  if (!res.ok) process.exitCode = 1;
}
