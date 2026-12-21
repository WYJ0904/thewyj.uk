// Release observations may be missing independently. Never forward arbitrary
// receipt fields, URLs or logs from the scheduled host to the admin console.
function releaseObservation(input) {
  const result = {};
  const hash = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
  if (hash(input?.sha) && Number.isSafeInteger(input.run) && input.run > 0 &&
      ['queued','requested','waiting','pending','in_progress','success','failure','cancelled','timed_out','skipped','neutral','action_required','stale','startup_failure'].includes(input.ci)) {
    Object.assign(result, {sha:input.sha, run:input.run, ci:input.ci});
  }
  if (hash(input?.deployed) && typeof input.version === 'string' &&
      /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(input.version) &&
      ['active','idle','success','failure','canceled','skipped'].includes(input.pages)) {
    Object.assign(result, {deployed:input.deployed, version:input.version, pages:input.pages});
  }
  return result;
}

// The application bucket holds only operational metadata, never backup data or keys.
export async function readTask75Scheduler(bucket, now = Date.now()) {
  const unavailable = { status: 'unavailable' };
  if (!bucket) return unavailable;
  try {
    const object = await bucket.get('task75/ops/scheduler-v1.json');
    if (!object || object.size > 2048) return unavailable;
    const data = await object.json();
    const { observedAt, endedAt, nextRunAt, lastFinanceAt, lastFullAt, lastLocalDrillAt, exitCode, reason } = data;
    const timestamp = n => Number.isSafeInteger(n) && n > 0 && n <= now;
    if (data.schema !== 'task75.scheduler.v1' || ![observedAt, endedAt, lastFinanceAt, lastFullAt].every(timestamp)
      || endedAt > observedAt || lastFinanceAt > endedAt || lastFullAt > lastFinanceAt
      || !Number.isSafeInteger(nextRunAt) || nextRunAt <= endedAt || nextRunAt > endedAt + 3_600_000
      || !Number.isInteger(exitCode) || !['ok','timeout','process','capture','checkpoint'].includes(reason)
      || (exitCode === 0) !== (reason === 'ok')) return unavailable;
    const overdue = now > nextRunAt + 44 * 60_000;
    return {
      status: exitCode ? 'failed' : overdue ? 'stale' : 'last_run_verified',
      releases: {aeris:releaseObservation(data.releases?.aeris), ds:releaseObservation(data.releases?.ds)},
      observedAt, endedAt, nextRunAt, lastFinanceAt, lastFullAt,
      lastLocalDrillAt: timestamp(lastLocalDrillAt) ? lastLocalDrillAt : null,
      exitCode, reason, overdue, driveCloudConfirmed: false,
    };
  } catch (error) {
    console.warn('Task75 scheduler receipt unavailable', error?.name);
    return unavailable;
  }
}
