import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

// Fixed independently of the worker under test. Preserve every Task52 URL
// and integrity key in order, including in the derived rollback worker.
const additions = [
  '/js/account/backup-envelope.js',
  '/js/account/security-copy.js',
  '/js/account/site-messages.js',
  '/js/admin/console.js',
  '/js/core/html.js',
  '/js/core/messages/features.js',
  '/js/core/messages/operations.js',
  '/js/core/messages/services.js',
  '/js/core/messages/workspace.js',
  '/js/core/offline-recovery.js',
  '/js/core/product-updates.js',
  '/js/core/public-trial.js',
  '/js/finance/ledger-model.js',
  '/js/language/practice.js',
  '/js/language/review.js',
  '/js/language/session-storage.js',
  '/js/language/study-dashboard.js',
  '/js/language/sync-controller.js',
  '/js/membership/checkout.js',
  '/js/tools/file-image-view.js',
  '/js/tools/random-view.js',
  '/js/tools/text-view.js',
  '/js/tools/workflow-edges.js',
  '/js/tools/workflow-io.js',
  '/js/tools/workflow-runner.js',
  '/js/transfer/queue.js',
];

export function checkArchitectureLayer(meta, release) {
  const fingerprint = urls => createHash('sha256')
    .update(JSON.stringify(urls.map(url => url.replaceAll(release,'RELEASE')))).digest('hex');
  const loading = ['/js/core/entry-guard.js','/assets/knowledge.css','/assets/curriculum.css','/assets/profile.css'];
  assert.deepEqual(meta.loading, loading.map(path => path+'?release='+release));
  assert.deepEqual(meta.capsule, ["/js/core/status-capsule.js?release=" + release]);
  const previous = meta.required.filter(url => !meta.architecture.includes(url) && !meta.loading.includes(url) && !meta.capsule.includes(url));
  const keys = Object.keys(meta.integrity).filter(url => !meta.architecture.includes(url) && !meta.loading.includes(url) && !meta.capsule.includes(url));
  assert.equal(previous.length,110);
  assert.equal(keys.length,101);
  assert.equal(fingerprint(previous),'3e101b46353e81fca43c7de89ee9e03fde8f2f3ef77a9f16e670134ee5162567');
  assert.equal(fingerprint(keys),'f2f4e9b4783e6d98200117d4b00e1b46d9399a11beea513b2a4d625ee82ad823');
  assert.equal(meta.architecture.length,26);
  assert.deepEqual(meta.architecture, additions.map(path => path+'?release='+release));
  assert.deepEqual(meta.required, [...previous,...meta.architecture,...meta.loading,...meta.capsule]);
  for (const url of [...meta.architecture,...meta.loading,...meta.capsule]) assert.match(meta.integrity[url],/^[a-f0-9]{64}$/);
}
