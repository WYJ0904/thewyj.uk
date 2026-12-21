// The application bucket holds only the scheduler heartbeat, never backup data or keys.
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
      observedAt, endedAt, nextRunAt, lastFinanceAt, lastFullAt,
      lastLocalDrillAt: timestamp(lastLocalDrillAt) ? lastLocalDrillAt : null,
      exitCode, reason, overdue, driveCloudConfirmed: false,
    };
  } catch (error) {
    console.warn('Task75 scheduler receipt unavailable', error?.name);
    return unavailable;
  }
}
