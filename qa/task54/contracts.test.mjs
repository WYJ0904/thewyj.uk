import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { ASSET_RELEASE } from '../../js/core/config.js';
import { readWorkerRelease } from '../../scripts/release_contract.mjs';

test('all extracted modules are part of the required atomic install, with their own digest', () => {
  const sw = readWorkerRelease(readFileSync('sw.js','utf8'));
  const original = new Set(readFileSync('docs/task54/before/files.tsv','utf8')
    .trimEnd().split('\n').slice(1).map(line => line.split('\t')[0]));
  const files = readdirSync('js', { recursive:true }).filter(f => f.endsWith('.js'))
    .map(f => 'js/' + f.replaceAll('\\', '/')).filter(f => !original.has(f));
  assert.ok(files.includes('js/tools/workflow-runner.js'));
  for (const path of files) {
    const url = '/' + path + '?release=' + ASSET_RELEASE;
    assert.equal(sw.install.filter(f=>f===url).length, 1, url);
    assert.match(sw.integrity[url], /^[\da-f]{64}$/, url);
  }
});

test('original entry points keep the same model implementations and public constants', async t => {
  globalThis.document = { querySelectorAll: () => [] };
  t.after(() => { delete globalThis.document; });
  for (const [entry, implementation, names] of [
    ['finance/app', 'finance/ledger-model', ['validateAmountText','amountTextToMinor','isAuthorizationControl',
      'financeLedgerMonths','calculateFinanceSummary','filterFinanceTransactions','applyFinanceChange','financeCollectionKey','moneyUICopy']],
    ['transfer/app','transfer/queue',['UPLOAD_CONCURRENCY','HASH_LOOK_AHEAD','missingPartNumbers','uploadWorkerCount',
      'runPartPipeline','uploadPerformanceSummary','transferQueueStorageKey','transferCleanupStorageKey','shouldAdoptStoredQueue',
      'restoreQueueStateForOwner','restoreQueueEntry','sessionIdForQueue','sessionPlan','isRecoverableUploadSessionError','resetQueueForStaleSession']],
    ['account/security-center','account/security-copy',['securityCopy','privacyGlossary','privacyField','dataUICopy']],
    ['core/ui','core/html',['escapeHtml']],
  ]) {
    const api = await import('../../js/'+entry+'.js');
    const model = await import('../../js/'+implementation+'.js?release='+ASSET_RELEASE);
    for (const name of names) {
      assert.ok(Object.hasOwn(api, name), entry + ' missing ' + name);
      assert.equal(api[name], model[name], name);
    }
  }
});
