import { featureFlags } from './cloudflare-foundation.mjs';
import { hasLanguageEntitlement } from './task15-model.mjs';
import { basic,selectable,pricesFor,meters } from './task70-providers.mjs';
import { hasAccountEntitlement } from './task13-model.mjs';
import { membershipForBilling } from './task67-entitlements.mjs';
import { FINANCE_ENTITLEMENT } from './task16-model.mjs';
import { getEffectiveConfigSnapshot, resolveGuestAiLimits } from './task74-config-runtime.mjs';
import {
  GUEST_AI_IP_CALL_LIMIT,
  GUEST_AI_IP_COST_MICROS,
  GUEST_AI_SITE_DAILY_MICROS,
  GUEST_AI_SITE_MONTHLY_MICROS,
  GUEST_FREE_LEVELS,
  GUEST_MEMBER_LEVELS,
  GUEST_ROOM_MAX_CONCURRENT,
  clockDay,
  dayTag,
  guestLimit,
  guestSessionTtlMs,
  halfHour,
  nextBeijingMidnightIso,
  trialOn,
} from './task76-guest.mjs';

const RETENTION_RULES = Object.freeze({
  guestSessionTtlMs,
  guestSessionTtlHours: 24,
  extendsOnBrowse: false,
  transferMaxBytes: guestLimit,
  transferMaxTtlMs: halfHour,
  transferMaxTtlMinutes: 30,
  roomMaxTtlMs: halfHour,
  roomMaxTtlMinutes: 30,
  roomAttachmentMaxBytes: guestLimit,
  roomMaxConcurrentPerDayTag: GUEST_ROOM_MAX_CONCURRENT,
  inheritedOnSignup: Object.freeze(['preferences', 'trial_quiz', 'trial_lessons', 'ai_history', 'active_unacknowledged_shares']),
  notInheritedOnSignup: Object.freeze(['incomplete_uploads', 'expired_shares', 'acknowledged_shares', 'temporary_rooms', 'room_attachments', 'cleared_data']),
  ipPrivacy: 'hmac_sha256_daily_rotated_no_raw_ip',
  aiBudgetBasis: 'independent_guest_pool_no_wallet',
});

export async function guestBudgetStatus(env, ip, at = Date.now()) {
  const day = clockDay(at);
  const monthStart = day.slice(0, 7) + '-01';
  const resetsAt = nextBeijingMidnightIso(at);
  const aiEnabled = Boolean(env.AI) && env.TASK70_AI_ENABLED === 'true';
  const enabled = trialOn(env);
  const configSnap = env.WYJ_DB ? await getEffectiveConfigSnapshot(env.WYJ_DB, new Date(at).toISOString()) : null;
  const limits = resolveGuestAiLimits(configSnap?.config);
  const base = {
    enabled,
    aiEnabled,
    model: basic,
    paidModelsAllowed: false,
    walletRequired: false,
    debtAllowed: false,
    freeLocalOperationsCounted: false,
    day,
    resetsAt,
    configVersion: configSnap?.versionNumber ?? 0,
    ipLimits: {
      maxCallsPerDay: limits.ipCallLimit,
      maxCostMicrosPerDay: limits.ipCostMicros,
    },
    ipUsage: null,
    siteStatus: 'unavailable',
    siteDailyAvailable: null,
    siteMonthlyAvailable: null,
    reasonCode: !enabled ? 'trial_disabled' : !aiEnabled ? 'ai_unavailable' : null,
  };
  if (!enabled || !env.WYJ_DB) return base;
  let tag = null;
  if (ip) {
    try { tag = await dayTag(env, ip, at); } catch { tag = null; }
  }
  const [ipRow, dayRow, monthRow] = await Promise.all([
    tag ? env.WYJ_DB.prepare(`SELECT COUNT(*) AS calls, COALESCE(SUM(cost),0) AS costMicros,
      COUNT(*) FILTER(WHERE status='held') AS heldCalls,
      COUNT(*) FILTER(WHERE status='review') AS reviewCalls
      FROM task76_ai WHERE day=?1 AND address_tag=?2`).bind(day, tag).first() : null,
    env.WYJ_DB.prepare('SELECT COALESCE(SUM(cost),0) AS costMicros FROM task76_ai WHERE day=?1').bind(day).first(),
    env.WYJ_DB.prepare('SELECT COALESCE(SUM(cost),0) AS costMicros FROM task76_ai WHERE day>=?1 AND day<=?2').bind(monthStart, day).first(),
  ]);
  const siteDailyUsed = Number(dayRow?.costMicros || 0);
  const siteMonthlyUsed = Number(monthRow?.costMicros || 0);
  const siteDailyAvailable = siteDailyUsed < limits.siteDailyMicros;
  const siteMonthlyAvailable = siteMonthlyUsed < limits.siteMonthlyMicros;
  const ipCallsUsed = ipRow ? Number(ipRow.calls || 0) : null;
  const ipCostUsed = ipRow ? Number(ipRow.costMicros || 0) : null;
  const ipCallsRemaining = ipCallsUsed === null ? null : Math.max(0, limits.ipCallLimit - ipCallsUsed);
  const ipCostRemaining = ipCostUsed === null ? null : Math.max(0, limits.ipCostMicros - ipCostUsed);

  let reasonCode = base.reasonCode;
  if (!reasonCode) {
    if (!siteMonthlyAvailable) reasonCode = 'trial_budget_site_monthly';
    else if (!siteDailyAvailable) reasonCode = 'trial_budget_site_daily';
    else if (ipCallsRemaining === 0) reasonCode = 'trial_budget_ip_calls';
    else if (ipCostRemaining === 0) reasonCode = 'trial_budget_ip_cost';
  }
  return {
    ...base,
    ipUsage: ipRow ? {
      callsUsed: ipCallsUsed,
      callsRemaining: ipCallsRemaining,
      costMicrosUsed: ipCostUsed,
      costMicrosRemaining: ipCostRemaining,
      heldCalls: Number(ipRow.heldCalls || 0),
      reviewCalls: Number(ipRow.reviewCalls || 0),
    } : null,
    siteDailyAvailable,
    siteMonthlyAvailable,
    siteStatus: !siteMonthlyAvailable ? 'monthly_exhausted' : !siteDailyAvailable ? 'daily_exhausted' : 'available',
    reasonCode,
  };
}

function entry(id, area, tier, route, apis, allowed, reasonCode, nextAction, extra = {}) {
  return { id, area, tier, route, apis, allowed, reasonCode: allowed ? null : reasonCode, nextAction: allowed ? 'none' : nextAction, ...extra };
}

// Unified workspace access matrix for public home, guest trial, registered free, and member features.
// Reflects real runtime env flags, session state, account entitlements, and AI budget availability.
// This describes the path to model selection, never a spending authorization.
// Like AI settings, require a configured provider and an actual reviewed price.
async function externalReady(env,account,at) {
  if(!account?.id||env.TASK70_AI_ENABLED!=='true'||(!account.is_admin&&env.TASK70_PAID_ENABLED!=='true'))return false;
  if(!env.TASK70_DEEPSEEK_KEY&&!env.TASK70_GEMINI_KEY&&!env.TASK70_OPENAI_KEY)return false;
  const member=await membershipForBilling(env.WYJ_DB,account.id);
  for(const m of selectable(env,member)){
    if(m.provider==='cloudflare'||m.reason)continue;
    try{
      await pricesFor(env,member,meters(m.id,{max_tokens:1}),at);
      return true;
    }catch{continue;}
  }
  return false;
}

export async function buildWorkspacePermissions({ env, account = null, guest = null, ip = null, at = Date.now() }) {
  const flags = featureFlags(env);
  const isAuth = Boolean(account?.id);
  const hasGuest = Boolean(guest?.id) && !isAuth;
  const trialEnabled = trialOn(env);
  const transferEnabled = Boolean(flags.task22TransferReads && flags.task22TransferWrites);
  const roomEnabled = Boolean(flags.task14TemporaryPrimary && flags.task14CloudReads && flags.task14CloudWrites);
  const curriculumEnabled = Boolean(flags.task49Curriculum);
  const budget = !isAuth && trialEnabled ? await guestBudgetStatus(env, ip, at) : null;
  const hasEnMember = isAuth && hasLanguageEntitlement(account, 'english');
  const hasJpMember = isAuth && hasLanguageEntitlement(account, 'japanese');
  const finance=hasAccountEntitlement(account,FINANCE_ENTITLEMENT);
  const share=hasAccountEntitlement(account,'temporary_share_access');
  const copyEnabled=flags.task50PublicProfile && env.TASK78_PUBLIC_STUDY==='1';
  const paidExternal=await externalReady(env,account,at).catch(()=>false);
  const guestSessionReason = isAuth ? 'trial_guest_only' : !trialEnabled ? 'trial_disabled' : !hasGuest ? 'trial_expired' : null;
  const guestSessionAction = isAuth ? 'none' : !trialEnabled ? 'retry_later' : 'open_trial';

  const features = [
    // Public SEO & entry pages
    entry('public_home', 'public', 'public', '/', [], true, null, 'none', { seoIndexable: true }),
    entry('public_legal', 'public', 'public', '/privacy', ['/privacy', '/terms', '/security-privacy'], true, null, 'none', { seoIndexable: true }),
    entry('public_study_read', 'public', 'public', '/u/:handle', ['/api/public/u/:handle'], true, null, 'none', { seoIndexable: true }),
    entry('local_quiz_tools', 'learning', 'public', '/trial', [], true, null, 'none', { freeLocal: true, countsAi: false }),

    // Guest trial learning workspace
    entry('guest_trial_session', 'learning', 'guest', '/trial', ['/api/trial76/session', '/api/trial76/profile', '/api/trial76/preferences', '/api/trial76/clear'],
      !isAuth && trialEnabled, isAuth ? 'trial_guest_only' : 'trial_disabled', isAuth ? 'none' : 'retry_later'),
    entry('guest_trial_lessons', 'learning', 'guest', '/trial', ['/api/trial76/lessons', '/api/trial76/answer'],
      hasGuest && trialEnabled, guestSessionReason, guestSessionAction, { freeLevels: GUEST_FREE_LEVELS, memberLevels: GUEST_MEMBER_LEVELS }),
    entry('guest_trial_ai', 'learning', 'guest', '/trial', ['/api/trial76/ask', '/api/trial76/budget'],
      hasGuest && trialEnabled && Boolean(budget?.aiEnabled) && !budget?.reasonCode,
      guestSessionReason || budget?.reasonCode || 'ai_unavailable',
      guestSessionReason ? guestSessionAction
        : budget?.reasonCode === 'ai_unavailable' ? 'retry_later'
        : budget?.reasonCode?.startsWith('trial_budget_') ? 'wait_reset' : 'register',
      { model: basic, paidModelsAllowed: false, walletRequired: false }),

    // Guest tools workspace
    entry('guest_temp_transfer', 'tools', 'guest', '/transfer', ['/api/transfer/capabilities', '/api/transfer/uploads', '/api/trial76/received'],
      hasGuest && trialEnabled && transferEnabled,
      !transferEnabled ? 'feature_disabled' : guestSessionReason,
      !transferEnabled ? 'retry_later' : guestSessionAction,
      { maxBytes: guestLimit, maxMinutes: 30, maxFiles: 1, oneTime: true }),
    entry('guest_temp_room', 'tools', 'guest', '/trial#trial76Room', ['/api/temporary/room/create', '/api/temporary/room/join', '/api/temporary/room/sync', '/api/temporary/room/publish', '/api/temporary/room/file', '/api/temporary/room/part', '/api/temporary/room/download', '/api/temporary/room/manage'],
      hasGuest && trialEnabled && roomEnabled,
      !roomEnabled ? 'feature_disabled' : guestSessionReason,
      !roomEnabled ? 'retry_later' : guestSessionAction,
      { maxConcurrent: GUEST_ROOM_MAX_CONCURRENT, maxMinutes: 30, maxAttachmentBytes: guestLimit, protocol: 'openpgp-v1', messageFee: 'free' }),

    // Registered free workspace
    entry('curriculum_free', 'learning', 'registered', '/curriculum', ['/api/curriculum/overview', '/api/curriculum/courses', '/api/curriculum/lessons/:id'],
      isAuth && curriculumEnabled, !isAuth ? 'auth_required' : 'feature_disabled', !isAuth ? 'register' : 'retry_later',
      { freeLevels: GUEST_FREE_LEVELS }),
    entry('trial_archive', 'learning', 'registered', '/trial', ['/api/trial76/archive', '/api/trial76/claim'],
      isAuth && trialEnabled, !isAuth ? 'auth_required' : 'trial_disabled', !isAuth ? 'register' : 'retry_later'),
    entry('account_transfer', 'tools', 'registered', '/transfer', ['/api/transfer/uploads', '/api/transfer/shares'],
      isAuth && transferEnabled, !isAuth ? 'auth_required' : 'feature_disabled', !isAuth ? 'register' : 'retry_later'),
    entry('account_knowledge', 'tools', 'registered', '/knowledge', ['/api/knowledge/overview'],
      isAuth && flags.task48Knowledge, !isAuth?'auth_required':'feature_disabled', !isAuth?'register':'retry_later'),
    entry('account_finance', 'tools', 'member', '/finance', ['/api/finance/bootstrap'],
      isAuth && flags.task16CloudReads && finance,
      !isAuth?'auth_required':!flags.task16CloudReads?'feature_disabled':'membership_required',
      !isAuth?'register':!flags.task16CloudReads?'retry_later':'upgrade_member'),
    entry('public_study_copy', 'learning', 'registered', '/u/:handle', ['/api/profile/copy-preview','/api/profile/posts'],
      isAuth && copyEnabled,!isAuth?'auth_required':'feature_disabled',!isAuth?'register':'retry_later'),

    // Member-only workspace
    entry('curriculum_member_jp', 'learning', 'member', '/curriculum', ['/api/curriculum/courses', '/api/curriculum/lessons/:id'],
      isAuth && curriculumEnabled && hasJpMember,
      !isAuth ? 'auth_required' : !curriculumEnabled ? 'feature_disabled' : 'membership_required',
      !isAuth ? 'register' : !curriculumEnabled ? 'retry_later' : 'upgrade_member',
      { levels: ['jlpt_n3', 'jlpt_n2', 'jlpt_n1'] }),
    entry('curriculum_member_en', 'learning', 'member', '/curriculum', ['/api/curriculum/courses', '/api/curriculum/lessons/:id'],
      isAuth && curriculumEnabled && hasEnMember,
      !isAuth ? 'auth_required' : !curriculumEnabled ? 'feature_disabled' : 'membership_required',
      !isAuth ? 'register' : !curriculumEnabled ? 'retry_later' : 'upgrade_member',
      { levels: ['cefr_b1', 'cefr_b2', 'cefr_c1', 'cefr_c2'] }),
    entry('paid_external_ai', 'learning', 'member', '/account#membership', ['/api/ai/settings'],
      paidExternal,
      !isAuth ? 'auth_required' : 'ai_unavailable',
      !isAuth ? 'register' : 'retry_later',
      { guestAllowed: false }),
    entry('member_room_create', 'tools', 'member', '/tools/temporary-room', ['/api/temporary/room/create'],
      isAuth && roomEnabled && share,
      !isAuth ? 'auth_required' : !roomEnabled ? 'feature_disabled' : 'membership_required',
      !isAuth ? 'register' : !roomEnabled ? 'retry_later' : 'upgrade_member',
      { ownerRulePreserved: true }),
  ];

  return {
    version: 'task76.permissions.v1',
    mode: isAuth ? 'authenticated' : hasGuest ? 'guest' : 'anonymous',
    trialEnabled,
    serverTime: at,
    guestExpiresAt: hasGuest ? guest.expires ?? null : null,
    guestRemainingMs: hasGuest && guest.expires ? Math.max(0, guest.expires - at) : null,
    retention: RETENTION_RULES,
    budget,
    features,
  };
}
