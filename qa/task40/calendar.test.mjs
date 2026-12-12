import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activityStreak, countStudyDays, dayKey, dayState, editPlan, nextDayStart,
  PLAN_ID, planAt, progressFor, shiftDay, studyWeek, validPlan, weekday,
} from '../../js/language/study-plan.js';
import { projectHomeWidgets } from '../../js/core/home-widget-data.js';
import { mergeLearningRecord } from '../../functions/_lib/task11-model.mjs';
import { mergeStudyPlan } from '../../functions/_lib/task11-service.mjs';
import { createLearningSyncAdapter } from '../../js/language/sync-adapter.js';
import '../../learning-sync.js';

test('legacy labels retain their text and cannot become future Instants on another device', () => {
  const sync = createLearningSyncAdapter(() => globalThis.WYJLearningSync);
  const old = '12/12/2026, 9:43:00 AM';
  const utc = '2026-12-12T01:43:00.000Z';
  const achievement = sync.record('achievement', 'achievement', ['我', 'firstQuiz'], {unlocked_at:old}, old);
  assert.equal(achievement.updated_at, new Date(0).toISOString());
  assert.equal(achievement.payload.unlocked_at, old);
  const dated = sync.record('achievement', 'achievement', ['我', 'firstQuiz'], {unlocked_at:utc}, utc);
  assert.equal(dated.updated_at, utc);
  const wrong = sync.record('wrong_book','wrong',['我','history','apple'],{last_time:old},old);
  assert.equal(wrong.updated_at, new Date(0).toISOString());
  assert.equal(wrong.payload.last_time, old);
});

const zone = 'Asia/Hong_Kong', language = 'japanese', profile = '春';
const now = Date.parse('2026-01-04T04:00:00Z');
const entry = { profile, language, from: '2025-12-29', goal: 4, review: 2, weekly: 5,
  days: [1, 2, 3, 4, 5], reminder: 'goal', time: '19:00' };
const plan = (...entries) => ({ zone, entries });
const at = (data, day) => planAt(data, profile, language, day);
const round = (id, finishedAt, extra = {}) => ({ id, finishedAt, language, total: 4, correct: 2, ...extra });
const totals = records => countStudyDays(records, language, zone, now);

test('Hong Kong midnight, leap month and the Monday to Sunday year boundary', () => {
  assert.equal(dayKey('2025-12-31T15:59:59.999Z', zone), '2025-12-31');
  assert.equal(dayKey('2025-12-31T16:00:00.000Z', zone), '2026-01-01');
  assert.equal(nextDayStart(Date.parse('2024-02-29T01:00:00Z'), zone), Date.parse('2024-02-29T16:00:00Z'));
  assert.equal(shiftDay('2024-03-01', -1), '2024-02-29');
  assert.equal(shiftDay('2025-02-28', 1), '2025-03-01');
  assert.equal(weekday('2025-12-29'), 1);
  assert.equal(weekday('2026-01-04'), 7);
});

test('DST uses 23/25 hour days and counts distinct answers in the repeated hour', () => {
  const ny = 'America/New_York';
  for (const [start, hours] of [['2026-03-08T05:00:00Z', 23], ['2026-11-01T04:00:00Z', 25]]) {
    const ms = Date.parse(start);
    assert.equal(nextDayStart(ms, ny), ms + hours * 3600000);
    assert.equal(dayKey(ms - 1, ny), shiftDay(start.slice(0, 10), -1));
  }
  const map = countStudyDays([round('a', '2026-11-01T05:30:00Z'), round('b', '2026-11-01T06:30:00Z')],
    language, ny, Date.parse('2026-11-01T07:00:00Z'));
  assert.deepEqual([...map], [['2026-11-01', { total: 8, review: 0, rounds: 2, correct: 4 }]]);
});

test('travel does not change the account date or duplicate the same event', () => {
  const a = round('one', '2025-12-31T08:00:00-08:00');
  const b = round('one', '2026-01-01T01:00:00+09:00');
  assert.equal(dayKey(a.finishedAt, 'America/Los_Angeles'), '2025-12-31');
  assert.deepEqual(totals([a, b]), totals([b]));
  assert.equal(totals([a]).get('2026-01-01').rounds, 1);
  const saved = { payload_json: JSON.stringify(plan(entry)), server_version: 8 };
  const edit = { payload: { ...plan(entry), zone: 'UTC' }, base_server_version: 8 };
  assert.equal(mergeStudyPlan(saved, edit, now).issue, 'plan_invalid');
});

test('one event per round, review is a subset and a retracted round leaves no cached credit', () => {
  const time = '2025-12-31T16:00:00Z';
  const one = round('a', time, { skipped: 1, mode: 'review-current' });
  const two = round('b', time, { skipped: 2, mode: 'review-history' });
  const other = round('c', time, { language: 'english' });
  const legacy = { ...round('d', undefined), finished_at: time };
  const day = '2026-01-01';
  const counts = totals([one, one, two, other, legacy]).get(day);
  assert.deepEqual(counts, { total: 9, review: 5, rounds: 3, correct: 6 });
  assert.equal(progressFor(entry, counts, day).complete, true);
  assert.deepEqual(progressFor(entry, totals([legacy]).get(day), day),
    { scheduled: true, complete: false, remaining: 0, reviewRemaining: 2 });
  const invalid = [{ id: '' }, { total: 0 }, { total: 501 }, { mode: 'fake' }, { skipped: 4, correct: 0 },
    { skipped: -1 }, { skipped: '1' }, { finishedAt: 'broken' }, { finishedAt: '2026-01-05T00:00:00Z' }];
  assert.equal(totals(invalid.map((patch, i) => round(String(i), time, patch))).size, 0);
});

test('invalid plan fields, unsupported languages, impersonation and duplicate revisions are rejected', () => {
  assert.ok(validPlan(plan(entry)));
  for (const change of [{ profile: '' }, { profile: 'a\nb' }, { language: 'unknown' }, { owner_id: 'other' },
    { from: '2025-02-29' }, { days: [] }, { days: [1,1] }, { days: [0,8] }, { time: '24:00' },
    { goal: '10' }, { goal: -1 }, { goal: 501 }, { goal: 0 }, { review: 1.5 }, { weekly: 501 }, { reminder: 'push' }]) {
    assert.equal(validPlan(plan({ ...entry, ...change })), false, JSON.stringify(change));
  }
  assert.equal(validPlan({ ...plan(entry), zone: 'World/Unknown' }), false);
  assert.equal(validPlan({ ...plan(entry), user_id: 'other' }), false);
  assert.equal(validPlan(plan(entry, { ...entry, goal: 9 })), false);
  assert.equal(at(plan({ ...entry, language: 'english' }, { ...entry, profile: '夏' }), '2026-01-01'), null);
});

test('the write boundary rejects attempts that would count differently on client and server', () => {
  const time = '2026-01-01T08:00:00Z';
  const edit = { data_type: 'test_history', updated_at: time, deleted: false,
    record_id: globalThis.WYJLearningSync.makeRecordId('history', [profile, 'a']) };
  for (const patch of [{ skipped: -1 }, { skipped: '3' }, { skipped: 4, correct: 1 }, { mode: 'invalid' },
    { finishedAt: '2025-02-30T08:00:00Z' }, { id: 'b' }]) {
    const result = mergeLearningRecord(null, { ...edit, payload: round('a', time, patch) });
    assert.equal(result.issue, 'history_invalid', JSON.stringify(patch));
  }
  const skipped = round('a', time, { skipped: 4, correct: 0 });
  assert.equal(mergeLearningRecord(null, { ...edit, payload: skipped }).changed, true);
  const saved = { ...edit, payload_json: JSON.stringify(skipped), server_version: 1 };
  const correction = { ...edit, updated_at: '2026-01-02T00:00:00Z', base_server_version: 1,
    payload: { ...skipped, skipped: 3, correct: 1 } };
  const corrected = mergeLearningRecord(saved, correction);
  assert.equal(corrected.changed, true);
  assert.equal(totals([corrected.canonical.payload]).get('2026-01-01').total, 1);
  const shifted = { ...correction, payload: { ...correction.payload, finishedAt: correction.updated_at } };
  assert.equal(mergeLearningRecord(saved, shifted).issue, 'history_invalid');
});

test('same-day edit and later cancellation retain earlier targets, language and real activity', () => {
  const edited = { ...entry, from: '2025-12-31', weekly: 7, goal: 8 };
  const english = { ...entry, language: 'english' };
  let data = editPlan(plan(entry, english), zone, edited);
  data = editPlan(data, zone, { ...edited, goal: 6 });
  assert.equal(data.entries.length, 3);
  assert.equal(at(data, '2025-12-30').goal, 4);
  assert.equal(at(data, '2025-12-31').goal, 6);
  const cancel = { ...edited, from: '2026-01-02', goal: 0, review: 0, weekly: 0, reminder: 'off' };
  data = editPlan(data, zone, cancel);
  assert.ok(validPlan(data));
  assert.equal(at(data, '2026-01-01').goal, 6);
  assert.equal(planAt(data, profile, 'english', '2026-01-02').goal, 4);
  const legacy = { ...entry, goal: 20 };
  assert.equal((at(data, '2026-01-02') ?? legacy).goal, 0);
  const unplanned = dayState(at(data, '2026-01-02'), { total: 5 }, '2026-01-02', '2026-01-02');
  assert.equal(unplanned.label, '未设目标');
  assert.equal(unplanned.total, 5);
  assert.equal(unplanned.complete, false);
});

test('weekly targets use all valid rounds, including rest days, never adjacent weeks', () => {
  const today = '2026-01-04';
  const data = plan(entry, { ...entry, from: '2026-01-01', weekly: 4 });
  const days = totals([round('outside', '2025-12-28T03:00:00Z'), round('m', '2025-12-29T03:00:00Z', { mode: 'review-history' }),
    round('f', '2026-01-02T03:00:00Z'), round('s', '2026-01-04T03:00:00Z')]);
  const getDay = day => dayState(at(data, day), days.get(day), day, today);
  const week = studyWeek(today, getDay);
  assert.deepEqual(week.days.map(d => d.day), ['2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03', today]);
  assert.deepEqual(week.days.map(d => d.label), ['已达标', '未学习', '未学习', '未学习', '未达标', '休息日', '休息日']);
  assert.deepEqual([week.scheduled, week.complete, week.active, week.rounds, week.weekly, week.remaining], [5, 1, 3, 3, 4, 1]);
  assert.equal(studyWeek('2026-01-05', getDay).rounds, 0);
  assert.equal(getDay('2026-01-05').label, '计划学习');
});

test('streak bridges month and year, allows today pending, breaks after an empty day', () => {
  const days = totals(['2026-01-01', '2025-12-29', '2025-12-31', '2025-12-30'].map(d => round(d, d + 'T02:00:00Z')));
  assert.deepEqual(activityStreak(days, '2026-01-02'), { current: 4, longest: 4 });
  assert.deepEqual(activityStreak(days, '2026-01-03'), { current: 0, longest: 4 });
  days.delete('2025-12-31');
  assert.deepEqual(activityStreak(days, '2026-01-01'), { current: 1, longest: 2 });
  assert.deepEqual(activityStreak(new Map(), '2026-01-01'), { current: 0, longest: 0 });
});

test('offline reminder opt-out survives restart, stays with the owner and applies on sync day', async t => {
  const storage = new Map();
  const manager = new globalThis.WYJLearningSync.LearningSyncManager({
    storage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    onlineSource: { navigator: { onLine: false } }, transport: () => assert.fail('offline request'),
  });
  t.after(() => manager.stop());
  const start = accountId => manager.start({ accountId, clientVersion: 'test40' });
  const original = { data_type: 'learning_config', record_id: PLAN_ID, payload: plan(entry),
    deleted: false, server_version: 4, updated_at: '2025-12-29T00:00:00Z' };
  start('a');
  manager.applyServerRecord(original);
  manager.upsert({ ...original, payload: plan({ ...entry, reminder: 'off' }) });
  assert.equal((await manager.syncNow()).offline, true);
  start('b');
  assert.equal(manager.getRecord('learning_config', PLAN_ID), null);
  start('a');
  const [pending] = manager.requestBatch();
  assert.equal(pending.change.base_server_version, 4);
  const saved = { ...original, payload_json: JSON.stringify(original.payload) };
  const result = mergeStudyPlan(saved, pending.change, now);
  assert.equal(result.changed, true);
  assert.equal(at(result.canonical.payload, '2026-01-03').reminder, 'goal');
  assert.equal(at(result.canonical.payload, '2026-01-04').reminder, 'off');
  assert.equal(mergeStudyPlan({ ...saved, server_version: 5 }, pending.change, now).issue, 'plan_conflict');
});

test('Task37 consumes the owner summary with rest, unconfigured, due, completion and retry states', () => {
  const languageLabel = code => code === language ? '日语' : '英语';
  const goals = [{ language, configured: true, scheduled: true, completed: 5, goal: 4, complete: true, due: 2 },
    { language: 'english', configured: false, completed: 1, goal: 0, due: null }];
  const records = [round('old', '2025-12-20T04:00:00Z', { total: 99, accuracy: 50 })];
  const { learning } = projectHomeWidgets({ goals, language: languageLabel, records, now: new Date(now), streak: 3, online: false });
  assert.equal(learning.modes.today.value, '6 题');
  assert.match(learning.modes.today.detail, /日语.*5 \/ 4.*已达标.*到期 2 题.*英语.*未设目标/);
  assert.match(learning.modes.today.status, /离线/);
  assert.equal(learning.modes.streak.value, '3 天');
  const rest = projectHomeWidgets({ goals: [{ ...goals[0], scheduled: false, complete: false, due: null }], language: languageLabel });
  assert.match(rest.learning.extra, /休息日/);
  assert.doesNotMatch(rest.learning.extra, /到期|已达标/);
  const legacy = projectHomeWidgets({ goals: [{ language, completed: 3, goal: 7 }], language: languageLabel });
  assert.match(legacy.learning.extra, /3 \/ 7/);
  const stale = projectHomeWidgets({ goals, records, learningStatus: { status: 'failed' } });
  assert.equal(stale.learning.modes.today.value, '6 题');
  assert.match(stale.learning.modes.today.status, /同步未完成/);
});

test('Task37 legacy fallback and activity omit skipped answers from the count', () => {
  const time = new Date(now).toISOString();
  for (const skipped of [2, 4]) {
    const { learning, activity } = projectHomeWidgets({
      records: [round('x', time, { skipped, correct: 0, accuracy: 0 })], now: new Date(now),
    });
    assert.equal(learning.modes.today.value, (4 - skipped) + ' 题');
    assert.ok(learning.modes.latest.detail.includes((4 - skipped) + ' 题'));
    assert.ok(activity[0].label.includes((4 - skipped) + ' 道'));
  }
});
