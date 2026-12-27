import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

// Reconstruct Task52 for comparison with its original ordered fingerprints.
// The one retired controller must be absent in live and rollback publications.
export function task52Baseline(urls, release) {
  const anchor = '/js/core/home-preferences.js?release=' + release;
  const retired = '/js/core/home-floating.js';
  assert.ok(!urls.some(url => url.split('?')[0] === retired));
  assert.equal(urls.filter(url => url === anchor).length, 1);
  const live = ['room-files','room-peer','room-live'].map(name => '/js/tools/'+name+'.js?release='+release);
  const start = urls.indexOf(anchor)+1;
  assert.deepEqual(urls.slice(start,start+3), live);
  return urls.toSpliced(start, 3, retired + '?release=' + release);
}

const additions = [
  '/js/account/backup-envelope.js',
  '/js/account/security-copy.js',
  '/js/account/site-messages.js',
  '/js/membership/wallet.js',
  '/js/admin/console.js',
  '/js/admin/control.js',
  '/js/account/support.js',
  '/js/core/operations-ui.js',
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
    .update(JSON.stringify(task52Baseline(urls, release).map(url => url.replaceAll(release,'RELEASE')))).digest('hex');
  const loading = ['/js/core/entry-guard.js','/assets/knowledge.css','/assets/curriculum.css','/assets/profile.css'];
  assert.deepEqual(meta.loading, loading.map(path => path+'?release='+release));
  assert.deepEqual(meta.bills, ["/js/finance/bill-dialog.js","/js/finance/bill-import.js","/js/knowledge/clip.js","/js/knowledge/clip-doc.js"].map(path => path + "?release=" + release));
  assert.deepEqual(meta.learning, ["/js/language/listening.js","/js/core/zip.js","/js/language/diagnosis.js","/js/language/diagnosis-files.js"].map(path => path + "?release=" + release));
  assert.deepEqual(meta.rewards, ["/js/core/progress-poster.js", "/js/membership/invites.js"].map(path => path + "?release=" + release));
  assert.deepEqual(meta.capsule, ["/js/core/status-capsule.js?release=" + release]);
  const previous = meta.required.filter(url => !meta.architecture.includes(url) && !meta.loading.includes(url) && !meta.capsule.includes(url) && !meta.rewards.includes(url) && !meta.learning.includes(url) && !meta.bills.includes(url));
  const keys = Object.keys(meta.integrity).filter(url => !meta.architecture.includes(url) && !meta.loading.includes(url) && !meta.capsule.includes(url) && !meta.rewards.includes(url) && !meta.learning.includes(url) && !meta.bills.includes(url));
  assert.equal(previous.length,109+3);
  assert.equal(keys.length,100+3);
  assert.equal(fingerprint(previous),'3e101b46353e81fca43c7de89ee9e03fde8f2f3ef77a9f16e670134ee5162567');
  assert.equal(fingerprint(keys),'f2f4e9b4783e6d98200117d4b00e1b46d9399a11beea513b2a4d625ee82ad823');
  assert.equal(meta.architecture.length,26 + 3 + 1);
  assert.deepEqual(meta.architecture, additions.map(path => path+'?release='+release));
  assert.deepEqual(meta.required, [...previous,...meta.architecture,...meta.loading,...meta.capsule,...meta.rewards,...meta.learning,...meta.bills]);
  for (const url of [...meta.architecture,...meta.loading,...meta.capsule,...meta.rewards,...meta.learning,...meta.bills]) assert.match(meta.integrity[url],/^[a-f0-9]{64}$/);
}
