// Generic unit tests for Task79 curriculum audit, manifest verification, and leak scanner.
// Uses strictly synthetic fixtures — zero private or confidential course content.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  analyzeGroups,
  loadPackGroup,
  normalizeText,
  sha256,
} from '../../scripts/task79/curriculum-audit-tool.mjs';
import { verifyControlledManifest } from '../../scripts/task79/import-manifest-verify.mjs';
import { loadConfidentialMarkers, scanPublicTargets } from '../../scripts/task79/check-public-leak.mjs';
import { validateContentPack } from '../../functions/_lib/task49-curriculum-pack.mjs';

function syntheticPack({ id, packKey, version = '1.0.0', versionNum = 1, language = 'english', level = 'cefr_a1', exId, prompt, passage, options = ['alpha', 'beta'], correct = 'a', audioText = false }) {
  const payload = {
    options: [
      { id: 'a', text: options[0] },
      { id: 'b', text: options[1] },
    ],
  };
  if (passage) payload.passage = passage;
  if (audioText) payload.audio_text = 'synthetic sample';
  return {
    schema_version: 1,
    id,
    pack_key: packKey,
    version,
    version_num: versionNum,
    language,
    level_code: level,
    level_label: 'CEFR A1',
    title: `Synthetic Pack ${id}`,
    author: 'Synthetic Test',
    provider: 'Synthetic Test Provider',
    source_url: 'https://example.invalid/synthetic',
    license_type: 'Synthetic Fixture',
    license_notice: 'Synthetic fixture only for automated tests.',
    commercial_allowed: true,
    attribution_required: false,
    redistribution_notes: 'Test fixture.',
    published_at: '2026-12-21T00:00:00Z',
    courses: [
      {
        id: `${id}-course`,
        language,
        category: 'assessment',
        level_code: level,
        level_label: 'CEFR A1',
        title: `Synthetic Course ${id}`,
        subtitle: 'Fixture',
        description: 'Synthetic test course',
        target_audience: 'Test runner',
        objectives: ['Verify validator'],
        prerequisites: [],
        estimated_minutes: 10,
        sort_order: 1,
        units: [
          {
            id: `${id}-u1`,
            unit_order: 1,
            title: 'Synthetic Unit 1',
            summary: 'Fixture unit',
            objectives: ['Test'],
            estimated_minutes: 10,
            lessons: [
              {
                id: `${id}-l1`,
                lesson_order: 1,
                title: 'Synthetic Lesson 1',
                summary: 'Fixture lesson',
                objectives: ['Test'],
                prerequisite_lesson_id: '',
                knowledge_ids: [`${language}:syn:${exId}`],
                min_pass_accuracy: 0.7,
                estimated_minutes: 10,
                content_blocks: [{ kind: 'explanation', title: 'Note', body: 'Synthetic explanation.' }],
                review_tasks: ['Review synthetic fixture.'],
                exercises: [
                  {
                    id: exId,
                    exercise_order: 1,
                    exercise_type: 'single_choice',
                    difficulty: 1,
                    knowledge_id: `${language}:syn:${exId}`,
                    knowledge_label: 'Synthetic point',
                    prompt,
                    instruction: 'Pick one option.',
                    payload,
                    answer_spec: { type: 'single_choice', correct_option: correct },
                    explanation: 'Synthetic explanation for the correct option.',
                    points: 10,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

async function withTempDir(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'task79-unit-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

describe('Task79 generic curriculum audit & security gates', () => {
  it('normalizes NFKC, case, punctuation, and invisible format characters', () => {
    assert.equal(normalizeText('ＡＢＣ\u200B  def!'), normalizeText('abc def'));
    assert.equal(normalizeText('ソファー。\u200C'), normalizeText('ソファー'));
  });

  it('detects ID collisions and exact/near prompt overlap across groups', async () => {
    await withTempDir(async (dir) => {
      const pub = join(dir, 'pub');
      const cand = join(dir, 'cand');
      await mkdir(pub);
      await mkdir(cand);

      const p1 = syntheticPack({
        id: 'syn-pub-v1',
        packKey: 'syn-pub',
        exId: 'syn-ex-shared',
        prompt: 'Synthetic prompt asking about the unique harbor ferry departure schedule today.',
      });
      const p2 = syntheticPack({
        id: 'syn-cand-v1',
        packKey: 'syn-cand',
        exId: 'syn-ex-shared',
        prompt: 'Synthetic prompt asking about the unique harbor ferry departure schedule tomorrow.',
      });
      await writeFile(join(pub, 'p1.json'), JSON.stringify(p1));
      await writeFile(join(cand, 'p2.json'), JSON.stringify(p2));

      const loaded = [
        ...(await loadPackGroup('pub', pub)),
        ...(await loadPackGroup('cand', cand)),
      ];
      const report = analyzeGroups(loaded, { jaccardThreshold: 0.55 });
      assert.equal(report.collisions.length, 1);
      assert.equal(report.collisions[0].kind, 'exercise');
      assert.equal(report.near_matches.length, 1);
      assert.ok(report.near_matches[0].similarity >= 0.55);
    });
  });

  it('flags audio_text occurrences without breaking valid Task49 schema', async () => {
    await withTempDir(async (dir) => {
      const p = syntheticPack({
        id: 'syn-audio-v1',
        packKey: 'syn-audio',
        exId: 'syn-audio-ex1',
        prompt: 'Synthetic prompt with audio_text field.',
        audioText: true,
      });
      await writeFile(join(dir, 'a.json'), JSON.stringify(p));
      const loaded = await loadPackGroup('g', dir);
      assert.equal(loaded[0].audio_text_hits, 1);
      assert.equal(loaded[0].grader_failed, 0);
    });
  });

  it('verifies controlled manifest hashes, monotonic versions, and confidential isolation', async () => {
    await withTempDir(async (dir) => {
      const pubPack = syntheticPack({
        id: 'syn-pub-v1',
        packKey: 'syn-pub',
        exId: 'syn-pub-ex1',
        prompt: 'Public synthetic question covering elementary morning greetings and introductions.',
      });
      const secGood = syntheticPack({
        id: 'syn-sec-v1',
        packKey: 'syn-sec',
        exId: 'syn-sec-ex1',
        prompt: 'Completely independent diagnostic item examining counterfactual liability clauses in municipal tenders.',
      });
      const secBad = syntheticPack({
        id: 'syn-sec-bad-v1',
        packKey: 'syn-sec-bad',
        exId: 'syn-sec-bad-ex1',
        prompt: 'Public synthetic question covering elementary morning greetings and introductions!',
      });

      const writeEntry = async (file, pack, exposure) => {
        const raw = Buffer.from(JSON.stringify(pack), 'utf8');
        await writeFile(join(dir, file), raw);
        const val = await validateContentPack(pack);
        return {
          file,
          id: val.id,
          pack_key: val.packKey,
          version: val.version,
          version_num: val.versionNum,
          exposure_class: exposure,
          file_sha256: sha256(raw),
          content_sha256: val.contentSha256,
        };
      };

      const ePub = await writeEntry('pub.json', pubPack, 'PUBLIC_EXPOSED_PRACTICE');
      const eGood = await writeEntry('sec-good.json', secGood, 'CONFIDENTIAL_ASSESSMENT');
      const eBad = await writeEntry('sec-bad.json', secBad, 'CONFIDENTIAL_ASSESSMENT');

      await writeFile(join(dir, 'm-good.json'), JSON.stringify([ePub, eGood]));
      const resGood = await verifyControlledManifest(join(dir, 'm-good.json'), dir);
      assert.equal(resGood.ok, true);
      assert.equal(resGood.confidential_overlap_count, 0);

      await writeFile(join(dir, 'm-bad.json'), JSON.stringify([ePub, eBad]));
      const resBad = await verifyControlledManifest(join(dir, 'm-bad.json'), dir);
      assert.equal(resBad.ok, false);
      assert.equal(resBad.confidential_overlap_count, 1);
    });
  });

  it('detects confidential IDs, prompt phrases, and answer_spec dumps in public targets', async () => {
    await withTempDir(async (dir) => {
      const confDir = join(dir, 'conf');
      const pubDir = join(dir, 'pub');
      await mkdir(confDir);
      await mkdir(pubDir);

      const secret = syntheticPack({
        id: 'syn-hidden-pack-v1',
        packKey: 'syn-hidden-pack',
        exId: 'syn-hidden-ex-99',
        prompt: 'Unique confidential assessment prompt about archival marginalia dating limits.',
      });
      await writeFile(join(confDir, 'secret.json'), JSON.stringify(secret));

      const markers = await loadConfidentialMarkers(confDir);
      await writeFile(join(pubDir, 'clean.txt'), 'Nothing sensitive here.');
      const cleanRes = await scanPublicTargets([pubDir], markers);
      assert.equal(cleanRes.ok, true);

      await writeFile(join(pubDir, 'leaked.js'), 'const x = "syn-hidden-ex-99"; const y = {"answer_spec":{}};');
      const leakRes = await scanPublicTargets([pubDir], markers);
      assert.equal(leakRes.ok, false);
      assert.ok(leakRes.hits.some((h) => h.kind === 'confidential_id'));
      assert.ok(leakRes.hits.some((h) => h.kind === 'answer_spec_key'));
    });
  });
});
