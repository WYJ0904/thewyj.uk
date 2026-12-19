import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRetryableImport, installLazyTools } from '../../js/core/lazy-controller.js';
import { createWorkflowEdges } from '../../js/tools/workflow-edges.js';
import { escapeHtml } from '../../js/core/html.js';

test('one failed module request per concurrent wave, same release on explicit retry', async () => {
  const urls = [];
  const failure = new Error('synthetic unavailable module');
  const load = createRetryableImport('https://example.invalid/view.js?release=sample', async url => {
    urls.push(url);
    if (!url.includes('module_retry')) throw failure;
    return 'loaded';
  });
  const first = await Promise.allSettled([load(), load()]);
  for (const result of first) assert.equal(result.reason, failure);
  assert.equal(urls.length, 1);
  assert.deepEqual(await Promise.all([load(), load()]), ['loaded', 'loaded']);
  assert.deepEqual(urls, ['https://example.invalid/view.js?release=sample',
    'https://example.invalid/view.js?release=sample&module_retry=1']);
});

test('prefetch before bridge installation and overlapping workflow shows retain one owner', async () => {
  const root = {};
  const calls = [];
  const bridge = {};
  let unblock;
  const pending = new Promise(resolve => { unblock = resolve; });
  const tools = installLazyTools({
    loadTools() {
      root.WYJTools = {
        init: value => calls.push(value), prepare() {}, show: path => calls.push(path),
      };
    },
    async loadWorkflows() {
      calls.push('request');
      await pending;
      root.WYJWorkflows = { init: value => { assert.equal(value, bridge); calls.push('init'); } };
    },
  }, root);
  await tools.prepare();
  tools.init(bridge);
  tools.init(bridge);
  const first = tools.show('/tools/workflows');
  await new Promise(resolve => setImmediate(resolve));
  tools.hide();
  const second = tools.show('/tools/workflows');
  unblock();
  await Promise.all([first, second]);
  assert.deepEqual(calls, [bridge, 'request', 'init', '/tools/workflows']);
  assert.equal(root.WYJTools, tools);
});

test('workflow hide cancels one shared frame and discards the previous animation deadline', () => {
  let tick, frames = 0, cancelled = 0;
  const root = {
    performance: { now: () => 5 },
    requestAnimationFrame(callback) { tick = callback; return ++frames; },
    cancelAnimationFrame(id) { assert.equal(id, 1); cancelled++; },
  };
  const edges = createWorkflowEdges({ root, byId: () => null, selectedWorkflow: () => null });
  edges.scheduleEdgeSync(800);
  edges.scheduleEdgeSync(1000);
  assert.equal(frames, 1);
  edges.cancelEdgeSync();
  edges.cancelEdgeSync();
  assert.equal(cancelled, 1);
  edges.scheduleEdgeSync();
  tick();
  assert.equal(frames, 2);
});

test('shared HTML encoding preserves zero, nullish values, quotes and existing entities', () => {
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(undefined), '');
  assert.equal(escapeHtml(0), '0');
  assert.equal(escapeHtml('日文 <a & "x" > \' &amp;'), '日文 &lt;a &amp; &quot;x&quot; &gt; &#39; &amp;amp;');
});
