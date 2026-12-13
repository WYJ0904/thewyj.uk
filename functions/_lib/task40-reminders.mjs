import { translate } from '../../js/core/locale.js';
import { PLAN_ID, validPlan, dayKey, shiftDay, planAt, weekday, progressFor, countStudyDays } from '../../js/language/study-plan.js';
import { wrongReviewView } from '../../js/language/wrong-review.js';
import { featureFlags } from './cloudflare-foundation.mjs';
import { accountMembershipState } from './task13-service.mjs';
import { hasLanguageEntitlement } from './task15-model.mjs';
import { readFeatureSnapshot } from './task25-service.mjs';
import { wrongRecordPrefix } from './task26-wrong-review.mjs';
import { base64url } from './task27-crypto.mjs';
import { first, rows } from './task27-store.mjs';
import { emitSystemNotification } from './task34-notifications.mjs';

const reminderCopy = {
  english: ['英语','English','英語'],
  japanese: ['日语','Japanese','日本語'],
  goal: ['{languages}的学习目标尚未完成。','Study goal still pending for {languages}.','{languages}の学習目標がまだ達成されていません。'],
  due: ['{languages}有到期错题可以复习。','Mistakes are due for review in {languages}.','{languages}の復習予定の問題があります。'],
};

function reminderBody(day, goals, due, locale) {
  const text=(id,params)=>translate(reminderCopy,id,params,locale);
  const list=languages=>[...languages].map(language=>text(language)).join(locale==='en'?' and ':'、');
  const parts=[];
  if (goals.size) parts.push(text('goal',{languages:list(goals)}));
  if (due.size) parts.push(text('due',{languages:list(due)}));
  return day+' · '+parts.join(locale==='en'?' ':'');
}

const component = value => base64url(new TextEncoder().encode(value));
const reviewFeatures = ['adaptive_learning', 'mastery_score', 'adaptive_review'];

// Compare civil minutes so the two occurrences of a fall-back time share one
// notification. A skipped spring-forward time can be picked up at the next tick.
function reminderSlots(plan, now) {
  const today = dayKey(now, plan.zone);
  const midnight = Date.parse(today + 'T00:00:00Z');
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: plan.zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(now);
  const minute = Date.parse(today + 'T' + clock + ':00Z');
  const slots = new Map();
  const days = [today];
  if (minute - midnight <= 3600000) days.push(shiftDay(today, -1));

  for (const day of days) {
    for (const entry of plan.entries) {
      if (!entry.goal || entry.reminder === 'off' || !entry.days.includes(weekday(day))) continue;
      const delay = minute - Date.parse(day + 'T' + entry.time + ':00Z');
      if (delay < 0 || delay > 3600000) continue;
      const active = planAt(plan, entry.profile, entry.language, today);
      // Do not replay yesterday's 23:59 setting after a midnight edit or cancellation.
      if (active?.from !== entry.from || entry.from > day) continue;
      const key = `study:${day}:${entry.time}`;
      if (!slots.has(key)) slots.set(key, { day, entries: [] });
      slots.get(key).entries.push(entry);
    }
  }
  return slots;
}

async function unfinished(db, owner, entry, day, zone, now) {
  const prefix = `v1|history|${component(entry.profile)}|`;
  // Restrict D1 results to the profile and the possible UTC range of a local day.
  // countStudyDays applies the exact account timezone and the normal validity rules.
  const history = await rows(db, `SELECT record_id, payload_json FROM task11_learning_sync_records
    WHERE user_id=?1 AND data_type='test_history' AND record_id GLOB ?2 AND deleted=0
      AND json_valid(payload_json) AND json_extract(payload_json,'$.language')=?3
      AND date(COALESCE(json_extract(payload_json,'$.finishedAt'),json_extract(payload_json,'$.finished_at')))
          BETWEEN date(?4,'-1 day') AND date(?4,'+1 day')`,
    [owner, prefix + '*', entry.language, day]);
  const records = [];
  for (const row of history) {
    const record = JSON.parse(row.payload_json);
    record.finishedAt ??= record.finished_at;
    if (typeof record.id === 'string' && prefix + component(record.id) === row.record_id) records.push(record);
  }
  const totals = countStudyDays(records, entry.language, zone, now).get(day) || { total: 0, review: 0, rounds: 0 };
  const progress = progressFor(entry, totals, day);
  return progress.scheduled && !progress.complete;
}

async function reviewAccess(env, user) {
  const flags = featureFlags(env);
  if (!flags.task26AdaptiveLearning || !flags.task25FeatureFlags) return null;
  const snapshot = await readFeatureSnapshot(env.WYJ_DB, user.user_id);
  if (!reviewFeatures.every(name => snapshot.flags[name]?.enabled)) return null;
  const actor = { id: user.user_id, is_super_admin: user.role === 'super_admin' };
  return accountMembershipState(env.WYJ_DB, actor, { readOnly: true });
}

async function dueReview(db, owner, entry, now) {
  const prefix = wrongRecordPrefix(entry.profile, 'history');
  // Task11 IDs are printable ASCII. An explicit upper bound lets SQLite seek
  // past the cursor instead of restarting a prefix GLOB on every page.
  const end = prefix + '\x7f';
  const pageSize = 64;
  const instant = new Date(now).toISOString();
  // A synced book can exceed the local display limit. Skip only confirmed
  // future/mastered projections in SQL and replay unprojected rows as usual.
  const query = `SELECT r.record_id, json_extract(r.payload_json,'$.review_id') AS review_id,
      json_extract(r.payload_json,'$.review') AS review_json, s.state_json, s.last_event_seq,
      (SELECT MAX(e.seq) FROM task26_wrong_review_events e WHERE e.user_id=r.user_id
       AND e.profile=?3 AND e.language=?4 AND e.review_id=json_extract(r.payload_json,'$.review_id')) AS latest
    FROM task11_learning_sync_records r LEFT JOIN task26_wrong_review_states s ON s.user_id=r.user_id
      AND s.profile=?3 AND s.language=?4 AND s.review_id=json_extract(r.payload_json,'$.review_id')
    WHERE r.user_id=?1 AND r.data_type='wrong_book' AND r.deleted=0 AND r.record_id>?2 AND r.record_id<?5
      AND json_valid(r.payload_json) AND json_extract(r.payload_json,'$.language')=?4
      AND json_extract(s.state_json,'$.mastered') IS NOT 1
      AND COALESCE(julianday(json_extract(s.state_json,'$.next_review_at')),0)<=julianday(?6)
    ORDER BY r.record_id LIMIT ?7`;
  let cursor = prefix;
  for (;;) {
    const records = await rows(db, query, [owner, cursor, entry.profile, entry.language, end, instant, pageSize]);
    for (const row of records) {
      // Never nudge from a projection waiting for a newly accepted answer or correction.
      if (row.latest > (row.last_event_seq || 0)) continue;
      const review = JSON.parse(row.review_json || 'null');
      const state = JSON.parse(row.state_json || 'null');
      if (wrongReviewView({ review }, now, state).due) {
        return { profile: entry.profile, language: entry.language, id: row.review_id, seq: row.latest || 0 };
      }
    }
    if (records.length < pageSize) return null;
    cursor = records.at(-1).record_id;
  }
}

// Both the plan and all learning mutations are checked in the same transaction
// as the inbox INSERT. A concurrent change leaves no delivery receipt to replay.
function stillCurrent(user, reviews) {
  return {
    sql: `EXISTS (SELECT 1 FROM task11_learning_sync_heads h
      JOIN task11_learning_sync_records p ON p.user_id=h.user_id
      JOIN task12_users u ON u.id=h.user_id
      WHERE h.user_id=? AND h.version=? AND p.data_type='learning_config' AND p.record_id=?
        AND p.deleted=0 AND p.server_version=? AND u.deleted=0 AND u.banned=0)
      AND NOT EXISTS (SELECT 1 FROM json_each(?) item CROSS JOIN task26_wrong_review_events e
        ON e.user_id=? AND e.profile=json_extract(item.value,'$.profile')
        AND e.language=json_extract(item.value,'$.language') AND e.review_id=json_extract(item.value,'$.id')
        AND e.seq>json_extract(item.value,'$.seq'))`,
    args: [user.user_id, user.version, PLAN_ID, user.server_version, JSON.stringify(reviews), user.user_id],
  };
}

async function remindAccount(env, user, now) {
  const db = env.WYJ_DB;
  const plan = JSON.parse(user.payload_json);
  if (!validPlan(plan)) return 0;
  let delivered = 0;
  let access;
  for (const [eventKey, { day, entries }] of reminderSlots(plan, now)) {
    if (await first(db, 'SELECT 1 FROM task27_notifications WHERE user_id=?1 AND event_key=?2', [user.user_id, eventKey])) continue;
    const goals = new Set(), due = new Set(), reviews = [];
    for (const entry of entries) {
      const {language}=entry;
      if (entry.reminder === 'goal' && !goals.has(language)) {
        if (await unfinished(db, user.user_id, entry, day, plan.zone, now)) goals.add(language);
      } else if (entry.reminder === 'due' && !due.has(language)) {
        if (access === undefined) access = await reviewAccess(env, user);
        if (!hasLanguageEntitlement(access, entry.language)) continue;
        const review = await dueReview(db, user.user_id, entry, now);
        if (review) {
          due.add(language);
          reviews.push(review);
        }
      }
    }
    if (!goals.size && !due.size) continue;
    // Keep the canonical title for existing workflow conditions. Only the
    // generated body uses the recipient preference at delivery time.
    const result = await emitSystemNotification(env, {
      userId: user.user_id, sourceEvent: 'study_reminder', eventKey,
      messageType: 'study_reminder', category: 'system', mandatory: false,
      title: '学习提醒', body: reminderBody(day,goals,due,user.locale),
      actionRoute: '/language', actionLabel: '继续学习',
      createdAt: new Date(now).toISOString(), expiresAt: new Date(now + 86400000).toISOString(),
    }, stillCurrent(user, reviews));
    if (!result.ok) throw new Error('study_reminder_unavailable');
    if (result.delivered) delivered++;
  }
  return delivered;
}

export async function runStudyReminders(env, now = Date.now()) {
  const result = { checked: 0, delivered: 0, failed: 0 };
  const flags = featureFlags(env);
  if (!flags.task11CloudReads || !flags.task12CloudAccounts) return result;

  // Drive the lookup from one sync head per account, using the complete primary
  // key for the plan. No global scan of test history or sync changes.
  const pageSize = 32;
  let cursor = '';
  for (;;) {
    const candidates = await rows(env.WYJ_DB, `SELECT h.user_id, h.version, p.server_version, p.payload_json, u.role,
        (SELECT locale FROM task45_display_language WHERE user_id=h.user_id) AS locale
      FROM task11_learning_sync_heads h CROSS JOIN task11_learning_sync_records p CROSS JOIN task12_users u
      WHERE h.user_id>?1 AND p.user_id=h.user_id AND p.data_type='learning_config' AND p.record_id=?2
        AND p.deleted=0 AND u.id=h.user_id AND u.deleted=0 AND u.banned=0
      ORDER BY h.user_id LIMIT ?3`, [cursor, PLAN_ID, pageSize]);
    for (let i = 0; i < candidates.length; i += 4) {
      const outcomes = await Promise.allSettled(candidates.slice(i, i + 4).map(user => remindAccount(env, user, now)));
      for (const outcome of outcomes) {
        result.checked++;
        if (outcome.status === 'fulfilled') result.delivered += outcome.value;
        else result.failed++;
      }
    }
    if (candidates.length < pageSize) return result;
    cursor = candidates.at(-1).user_id;
  }
}
