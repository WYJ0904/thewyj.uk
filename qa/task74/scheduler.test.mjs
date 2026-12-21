import assert from 'node:assert/strict';
import test from 'node:test';
import { readTask75Scheduler } from '../../functions/_lib/task75-scheduler.mjs';

test('scheduler receipts are bounded, redacted and expire independently from the static snapshot',async()=>{
  const t=Date.now();
  const data={schema:'task75.scheduler.v1',observedAt:t,endedAt:t-1000,lastFullAt:t-3000,lastFinanceAt:t-2000,
    nextRunAt:t+60_000,exitCode:0,reason:'ok',secret:'must never return',driveCloudConfirmed:true};
  const bucket={get:async key=>{
    assert.equal(key,'task75/ops/scheduler-v1.json');
    return {size:300,json:async()=>data};
  }};
  const current=await readTask75Scheduler(bucket,t);
  assert.equal(current.status,'last_run_verified');
  assert.equal(current.driveCloudConfirmed,false);
  assert.ok(!('secret' in current));
  assert.equal((await readTask75Scheduler(bucket,t+46*60_000)).status,'stale');
  data.reason='timeout';data.exitCode=124;
  assert.equal((await readTask75Scheduler(bucket,t)).status,'failed');
  data.observedAt=t+1;
  assert.equal((await readTask75Scheduler(bucket,t)).status,'unavailable');
  assert.equal((await readTask75Scheduler(null,t)).status,'unavailable');
});
