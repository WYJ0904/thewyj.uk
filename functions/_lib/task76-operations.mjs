import {
  GUEST_AI_IP_CALL_LIMIT,
  GUEST_AI_IP_COST_MICROS,
  GUEST_AI_SITE_DAILY_MICROS,
  GUEST_AI_SITE_MONTHLY_MICROS,
  GUEST_AI_STALE_HELD_MS,
  clockDay,
} from './task76-guest.mjs';

const MIN_CONVERSION_SAMPLE = 10;

// Strictly non-PII guest trial aggregates for Task74 operations overview.
// Never reads or returns raw IPs, address tags, session IDs, user IDs, quiz text,
// AI prompts/answers, or encrypted chat room contents.
export async function readGuestOperations(db, { startMs, stopMs, nowMs = Date.now() } = {}) {
  try {
    const today = clockDay(nowMs);
    const monthStart = today.slice(0, 7) + '-01';
    const staleBefore = nowMs - GUEST_AI_STALE_HELD_MS;
    const nowIso = new Date(nowMs).toISOString();
    const nowSec = Math.floor(nowMs / 1000);
    const start = Number.isFinite(startMs) ? startMs : stopMs - 30 * 86_400_000;
    const stop = Number.isFinite(stopMs) ? stopMs : nowMs;

    const [sessions, aiWindow, aiDaily, aiMonthly, usage, cleanup] = await Promise.all([
      db.prepare(`SELECT
        COUNT(*) FILTER(WHERE owner IS NULL AND expires>?1) AS active,
        COUNT(*) FILTER(WHERE owner IS NULL AND expires<=?1) AS expiredPendingCleanup,
        COUNT(*) FILTER(WHERE owner IS NOT NULL AND claimed_at>=?2 AND claimed_at<?3) AS claimedInWindow,
        COUNT(*) AS totalRetained,
        COUNT(*) FILTER(WHERE json_extract(quiz,'$.count')>0) AS quizSessionsRetained,
        COUNT(*) FILTER(WHERE json_type(quiz,'$.lessons')='object') AS lessonSessionsRetained
        FROM task76_sessions`).bind(nowMs, start, stop).first(),
      db.prepare(`SELECT
        COUNT(*) AS callsInWindow,
        COUNT(*) FILTER(WHERE status='done') AS doneCalls,
        COUNT(*) FILTER(WHERE status='held') AS heldCalls,
        COUNT(*) FILTER(WHERE status='review') AS reviewCalls,
        COALESCE(SUM(cost) FILTER(WHERE status='done'),0) AS settledMicros,
        COALESCE(SUM(cost) FILTER(WHERE status IN ('held','review')),0) AS heldOrReviewMicros,
        COUNT(*) FILTER(WHERE status='review') AS missingEvidenceCalls
        FROM task76_ai WHERE created>=?1 AND created<?2`).bind(start, stop).first(),
      db.prepare(`SELECT
        COUNT(*) AS calls,
        COALESCE(SUM(cost),0) AS usedMicros,
        COUNT(*) FILTER(WHERE status='held') AS heldCalls,
        COUNT(*) FILTER(WHERE status='review') AS reviewCalls
        FROM task76_ai WHERE day=?1`).bind(today).first(),
      db.prepare(`SELECT
        COUNT(*) AS calls,
        COALESCE(SUM(cost),0) AS usedMicros,
        COUNT(*) FILTER(WHERE status='held') AS heldCalls,
        COUNT(*) FILTER(WHERE status='review') AS reviewCalls
        FROM task76_ai WHERE day>=?1 AND day<=?2`).bind(monthStart, today).first(),
      db.prepare(`SELECT
        (SELECT COUNT(*) FROM task76_rooms WHERE expires>?1) AS roomsActive,
        (SELECT COUNT(*) FROM task22_shares WHERE owner_kind='guest' AND state='active' AND unixepoch(expires_at)>?2) AS sharesActive,
        (SELECT COUNT(*) FROM task76_receipts WHERE acknowledged IS NOT NULL) AS sharesAcknowledged,
        (SELECT COUNT(*) FROM task22_shares s JOIN task76_receipts r ON r.share=s.id WHERE s.state='delete_pending') AS sharesPendingDelete`)
        .bind(nowIso, nowSec).first(),
      db.prepare(`SELECT
        (SELECT COUNT(*) FROM task76_sessions WHERE owner IS NULL AND expires<=?4) AS expiredSessionsPending,
        (SELECT COUNT(*) FROM task76_ai WHERE day<?2 AND address_tag<>'') AS staleAddressTags,
        (SELECT COUNT(*) FROM task76_ai WHERE status='held' AND created<=?3) AS staleHeldAi,
        (SELECT COUNT(*) FROM task76_ai WHERE status='review') AS reviewAi,
        (SELECT COUNT(*) FROM task22_shares s JOIN task76_receipts r ON r.share=s.id WHERE s.cleanup_attempts>0 AND s.state!='deleted') AS guestSharesFailedCleanup,
        (SELECT COUNT(*) FROM task76_rooms WHERE expires<=?1) AS guestRoomsExpiredPending`)
        .bind(nowIso, today, staleBefore, nowMs).first(),
    ]);

    const dailyUsed = Number(aiDaily?.usedMicros || 0);
    const monthlyUsed = Number(aiMonthly?.usedMicros || 0);
    const active = Number(sessions?.active || 0);
    const expiredPendingCleanup = Number(sessions?.expiredPendingCleanup || 0);
    const claimedInWindow = Number(sessions?.claimedInWindow || 0);
    const conversionDenominator = active + expiredPendingCleanup + claimedInWindow;
    const sampleSufficient = conversionDenominator >= MIN_CONVERSION_SAMPLE;
    const totalRetained = Number(sessions?.totalRetained || 0);
    const callsInWindow = Number(aiWindow?.callsInWindow || 0);
    const hasAnyData = totalRetained > 0 || callsInWindow > 0 || dailyUsed > 0 || monthlyUsed > 0
      || Number(usage?.roomsActive || 0) > 0 || Number(usage?.sharesActive || 0) > 0;

    return {
      status: hasAnyData ? (sampleSufficient ? 'ready' : 'insufficient_data') : 'no_data',
      privacyBasis: 'anonymous_aggregates_no_ip_no_plaintext',
      costBasis: 'quote_calculated_micros_not_supplier_invoice',
      sessions: {
        active,
        expiredPendingCleanup,
        claimedInWindow,
        totalRetained,
      },
      usage: {
        quizSessionsRetained: Number(sessions?.quizSessionsRetained || 0),
        lessonSessionsRetained: Number(sessions?.lessonSessionsRetained || 0),
        roomsActive: Number(usage?.roomsActive || 0),
        sharesActive: Number(usage?.sharesActive || 0),
        sharesAcknowledged: Number(usage?.sharesAcknowledged || 0),
        sharesPendingDelete: Number(usage?.sharesPendingDelete || 0),
      },
      ai: {
        callsInWindow,
        doneCalls: Number(aiWindow?.doneCalls || 0),
        heldCalls: Number(aiWindow?.heldCalls || 0),
        reviewCalls: Number(aiWindow?.reviewCalls || 0),
        perIpRules: {
          maxCallsPerDay: GUEST_AI_IP_CALL_LIMIT,
          maxCostMicrosPerDay: GUEST_AI_IP_COST_MICROS,
        },
        daily: {
          day: today,
          limitMicros: GUEST_AI_SITE_DAILY_MICROS,
          usedMicros: dailyUsed,
          remainingMicros: Math.max(0, GUEST_AI_SITE_DAILY_MICROS - dailyUsed),
          calls: Number(aiDaily?.calls || 0),
          heldCalls: Number(aiDaily?.heldCalls || 0),
          reviewCalls: Number(aiDaily?.reviewCalls || 0),
        },
        monthly: {
          month: today.slice(0, 7),
          limitMicros: GUEST_AI_SITE_MONTHLY_MICROS,
          usedMicros: monthlyUsed,
          remainingMicros: Math.max(0, GUEST_AI_SITE_MONTHLY_MICROS - monthlyUsed),
          calls: Number(aiMonthly?.calls || 0),
          heldCalls: Number(aiMonthly?.heldCalls || 0),
          reviewCalls: Number(aiMonthly?.reviewCalls || 0),
        },
        costBreakdown: {
          settledMicros: Number(aiWindow?.settledMicros || 0),
          heldOrReviewMicros: Number(aiWindow?.heldOrReviewMicros || 0),
          missingEvidenceCalls: Number(aiWindow?.missingEvidenceCalls || 0),
        },
      },
      conversion: {
        claimedInWindow,
        denominatorRetained: conversionDenominator,
        minSampleRequired: MIN_CONVERSION_SAMPLE,
        sampleSufficient,
        rateBasis: 'claimed_over_retained_sessions_no_historical_purged_baseline',
        inheritRate: sampleSufficient ? Math.round((claimedInWindow / conversionDenominator) * 10000) / 10000 : null,
      },
      cleanup: {
        expiredSessionsPending: Number(cleanup?.expiredSessionsPending || 0),
        staleAddressTags: Number(cleanup?.staleAddressTags || 0),
        staleHeldAi: Number(cleanup?.staleHeldAi || 0),
        reviewAi: Number(cleanup?.reviewAi || 0),
        guestSharesFailedCleanup: Number(cleanup?.guestSharesFailedCleanup || 0),
        guestSharesDeletePending: Number(usage?.sharesPendingDelete || 0),
        guestRoomsExpiredPending: Number(cleanup?.guestRoomsExpiredPending || 0),
      },
    };
  } catch (error) {
    if (/no such table/i.test(String(error?.message || ''))) {
      return { status: 'schema_missing' };
    }
    throw error;
  }
}
