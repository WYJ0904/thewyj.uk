import { canonicalJson, sha256Hex } from './task74-common.mjs';

export const BASELINE_COMMERCIAL_CONFIG = Object.freeze({
  schemaVersion: 'task74.config.v1',
  membership: {
    specialtyMonthlyCents: 800,
    dualLanguageMonthlyCents: 2000,
    allAccessMonthlyCents: 3000,
    lifetimePublicSaleEnabled: false,
  },
  recharge: {
    standardBonus888Micros: 112_000_000,
    memberBonus888Micros: 112_000_000,
    defaultGiftExpiryDays: 90,
  },
  ai: {
    billingMultiplier: 1.0,
    memberDiscountMultiplier: 0.8,
    openaiGrantHardCapUsd: 100,
    allowCashBackfillForOpenAiGrant: false,
    guestDailyIpLimit: 10,
    guestDailyIpCostCents: 2,
    guestPlatformDailyBudgetCents: 500,
    guestPlatformMonthlyBudgetCents: 15000,
  },
  storage: {
    expansionStepGb: 10,
    minExpansionGb: 10,
    maxExpansionGb: 1000,
    fixedPackageMultiplier: 2.0,
    memberMeteredMultiplier: 1.6,
    protectionDays: 30,
  },
  retention: {
    freeDays: 180,
    specialtyDays: 240,
    fullMonthlyDays: 365,
    warningDaysBeforeDeletion: 7,
    backupGeneralDays: 30,
    backupFinanceDays: 180,
  },
  security: {
    allowRootDemotion: false,
    allowRootDeletion: false,
    minPasswordLength: 8,
  },
  privacy: {
    allowPrivateToPublicByConfig: false,
    allowE2eeDecryptionByAdmin: false,
  },
});

export const CONFIG_FIELD_REGISTRY = Object.freeze([
  // Membership (3 editable, 1 immutable)
  { key: 'membership.specialtyMonthlyCents', module: 'membership', editable: true, classification: 'editable', unit: 'CNY_cents', consumer: 'task13-service.mjs (new plans/orders)' },
  { key: 'membership.dualLanguageMonthlyCents', module: 'membership', editable: true, classification: 'editable', unit: 'CNY_cents', consumer: 'task13-service.mjs (new plans/orders)' },
  { key: 'membership.allAccessMonthlyCents', module: 'membership', editable: true, classification: 'editable', unit: 'CNY_cents', consumer: 'task13-service.mjs (new plans/orders)' },
  { key: 'membership.lifetimePublicSaleEnabled', module: 'membership', editable: false, classification: 'immutable_security', unit: 'boolean', consumer: 'Task67-A1 stops public lifetime sales' },
  // Recharge (3 editable)
  { key: 'recharge.standardBonus888Micros', module: 'recharge', editable: false, classification: 'pending_integration', unit: 'CNY_micros', consumer: 'DS task74-config.ts / new recharge bonus' },
  { key: 'recharge.memberBonus888Micros', module: 'recharge', editable: false, classification: 'pending_integration', unit: 'CNY_micros', consumer: 'DS task74-config.ts / new recharge bonus' },
  { key: 'recharge.defaultGiftExpiryDays', module: 'recharge', editable: true, classification: 'editable', unit: 'days', min: 1, max: 3650, consumer: 'task74-wallet-admin.mjs + DS task74-wallet.ts' },
  // AI (6 editable, 2 immutable)
  { key: 'ai.billingMultiplier', module: 'ai', editable: true, classification: 'editable', unit: 'factor_of_2x', consumer: 'task69-pricing.mjs lockQuote (ordinary = 2.0 * factor)' },
  { key: 'ai.memberDiscountMultiplier', module: 'ai', editable: true, classification: 'editable', unit: 'factor_of_ordinary', consumer: 'task69-pricing.mjs lockQuote (member = ordinary * factor)' },
  { key: 'ai.openaiGrantHardCapUsd', module: 'ai', editable: false, classification: 'immutable_security', unit: 'USD', consumer: 'Task70-A3 $100 hard cap (immutable)' },
  { key: 'ai.allowCashBackfillForOpenAiGrant', module: 'ai', editable: false, classification: 'immutable_security', unit: 'boolean', consumer: 'Task70-A3 cash backfill forbidden (immutable)' },
  { key: 'ai.guestDailyIpLimit', module: 'ai', editable: true, classification: 'editable', unit: 'calls', min: 0, max: 1000, consumer: 'task76-api.mjs / task76-permissions.mjs' },
  { key: 'ai.guestDailyIpCostCents', module: 'ai', editable: true, classification: 'editable', unit: 'CNY_cents', min: 0, max: 10000, consumer: 'task76-api.mjs / task76-permissions.mjs' },
  { key: 'ai.guestPlatformDailyBudgetCents', module: 'ai', editable: true, classification: 'editable', unit: 'CNY_cents', min: 0, max: 1000000, consumer: 'task76-api.mjs / task76-permissions.mjs' },
  { key: 'ai.guestPlatformMonthlyBudgetCents', module: 'ai', editable: true, classification: 'editable', unit: 'CNY_cents', min: 0, max: 10000000, consumer: 'task76-api.mjs / task76-permissions.mjs' },
  // Storage (5 editable, 1 locked contract)
  { key: 'storage.expansionStepGb', module: 'storage', editable: false, classification: 'locked_contract', unit: 'GB', consumer: 'Task72-A1 fixed 10GB step contract' },
  { key: 'storage.minExpansionGb', module: 'storage', editable: true, classification: 'editable', unit: 'GB', min: 10, consumer: 'task72-renewals.mjs selectedBytes' },
  { key: 'storage.maxExpansionGb', module: 'storage', editable: true, classification: 'editable', unit: 'GB', min: 10, max: 100000, consumer: 'task72-renewals.mjs selectedBytes' },
  { key: 'storage.fixedPackageMultiplier', module: 'storage', editable: true, classification: 'editable', unit: 'multiplier', min: 1.0, max: 10.0, consumer: 'task69-pricing.mjs lockQuote (fixed capacity)' },
  { key: 'storage.memberMeteredMultiplier', module: 'storage', editable: true, classification: 'editable', unit: 'multiplier', min: 1.0, max: 10.0, consumer: 'task69-pricing.mjs lockQuote (metered storage member)' },
  { key: 'storage.protectionDays', module: 'storage', editable: false, classification: 'pending_integration', unit: 'days', min: 30, max: 365, consumer: 'task72-renewals.mjs observeProtection' },
  // Retention (6 editable with safety floors)
  { key: 'retention.freeDays', module: 'retention', editable: false, classification: 'pending_integration', unit: 'days', min: 180, consumer: 'task73-lifecycle.mjs task73_policy' },
  { key: 'retention.specialtyDays', module: 'retention', editable: false, classification: 'pending_integration', unit: 'days', min: 240, consumer: 'task73-lifecycle.mjs task73_policy' },
  { key: 'retention.fullMonthlyDays', module: 'retention', editable: false, classification: 'pending_integration', unit: 'days', min: 365, consumer: 'task73-lifecycle.mjs task73_policy' },
  { key: 'retention.warningDaysBeforeDeletion', module: 'retention', editable: false, classification: 'pending_integration', unit: 'days', min: 1, max: 90, consumer: 'task73-lifecycle.mjs previewLifecycle/overview' },
  { key: 'retention.backupGeneralDays', module: 'retention', editable: false, classification: 'pending_integration', unit: 'days', min: 30, consumer: 'task74-domains.mjs recoverySnapshot' },
  { key: 'retention.backupFinanceDays', module: 'retention', editable: false, classification: 'pending_integration', unit: 'days', min: 180, consumer: 'task74-domains.mjs recoverySnapshot' },
  // Security (3 immutable)
  { key: 'security.allowRootDemotion', module: 'security', editable: false, classification: 'immutable_security', unit: 'boolean', consumer: 'Task12/18 root owner protection (immutable)' },
  { key: 'security.allowRootDeletion', module: 'security', editable: false, classification: 'immutable_security', unit: 'boolean', consumer: 'Task12/18 root owner protection (immutable)' },
  { key: 'security.minPasswordLength', module: 'security', editable: false, classification: 'immutable_security', unit: 'chars', min: 8, consumer: 'Task27 minimum password length floor (immutable)' },
  // Privacy (2 immutable)
  { key: 'privacy.allowPrivateToPublicByConfig', module: 'privacy', editable: false, classification: 'immutable_security', unit: 'boolean', consumer: 'Task50 per-item consent required (immutable)' },
  { key: 'privacy.allowE2eeDecryptionByAdmin', module: 'privacy', editable: false, classification: 'immutable_security', unit: 'boolean', consumer: 'Task38 E2EE guarantee (immutable)' },
]);

let cachedBaselineHash = null;
async function baselineHash() {
  if (!cachedBaselineHash) {
    cachedBaselineHash = await sha256Hex(canonicalJson(BASELINE_COMMERCIAL_CONFIG));
  }
  return cachedBaselineHash;
}

function mergeWithBaseline(raw) {
  const out = structuredClone(BASELINE_COMMERCIAL_CONFIG);
  if (!raw || typeof raw !== 'object') return out;
  for (const section of Object.keys(out)) {
    if (section === 'schemaVersion') continue;
    if (raw[section] && typeof raw[section] === 'object' && !Array.isArray(raw[section])) {
      Object.assign(out[section], raw[section]);
    }
  }
  return out;
}

export async function getEffectiveConfigSnapshot(db, atIso = new Date().toISOString()) {
  if (!db?.prepare) {
    return {
      versionNumber: 0,
      status: 'baseline',
      config: structuredClone(BASELINE_COMMERCIAL_CONFIG),
      configSha256: await baselineHash(),
      effectiveAt: '',
    };
  }
  try {
    const row = await db.prepare(`SELECT id,version_number,status,scope,config_json,config_sha256,effective_at,ds_sync_status
      FROM task74_config_versions
      WHERE status='active' AND (effective_at='' OR effective_at<=?1)
      ORDER BY version_number DESC LIMIT 1`).bind(atIso).first();
    if (row) {
      return {
        id: row.id,
        versionNumber: Number(row.version_number),
        status: row.status,
        scope: row.scope,
        config: mergeWithBaseline(JSON.parse(row.config_json)),
        configSha256: row.config_sha256,
        effectiveAt: row.effective_at || '',
        dsSyncStatus: row.ds_sync_status,
      };
    }
  } catch {
    // Table may not exist yet in legacy isolated fixtures; safely fall back to baseline.
  }
  return {
    id: 'baseline-v0',
    versionNumber: 0,
    status: 'baseline',
    scope: 'both',
    config: structuredClone(BASELINE_COMMERCIAL_CONFIG),
    configSha256: await baselineHash(),
    effectiveAt: '',
    dsSyncStatus: 'not_required',
  };
}

export function resolveMembershipPlanPriceCents(planCode, baseCents, config) {
  const m = config?.membership;
  if (!m) return baseCents;
  if (planCode === 'all_access_monthly' && Number.isSafeInteger(m.allAccessMonthlyCents) && m.allAccessMonthlyCents > 0) {
    return m.allAccessMonthlyCents;
  }
  if (planCode === 'dual_language_monthly' && Number.isSafeInteger(m.dualLanguageMonthlyCents) && m.dualLanguageMonthlyCents > 0) {
    return m.dualLanguageMonthlyCents;
  }
  if (['trial_single_language', 'finance_monthly', 'notification_archive_access'].includes(planCode)
    && Number.isSafeInteger(m.specialtyMonthlyCents) && m.specialtyMonthlyCents > 0) {
    return m.specialtyMonthlyCents;
  }
  return baseCents;
}

export function resolveResourceMultiplierTenths(config, { product, resource, isMember, isMeteredStorage }) {
  if (product === 'ds') return 20;
  const ai = config?.ai || BASELINE_COMMERCIAL_CONFIG.ai;
  const storage = config?.storage || BASELINE_COMMERCIAL_CONFIG.storage;
  const billingFactor = Number.isFinite(Number(ai.billingMultiplier)) && Number(ai.billingMultiplier) > 0
    ? Number(ai.billingMultiplier) : 1.0;
  const memberDiscount = Number.isFinite(Number(ai.memberDiscountMultiplier)) && Number(ai.memberDiscountMultiplier) > 0 && Number(ai.memberDiscountMultiplier) <= 1
    ? Number(ai.memberDiscountMultiplier) : 0.8;
  const fixedMult = Number.isFinite(Number(storage.fixedPackageMultiplier)) && Number(storage.fixedPackageMultiplier) > 0
    ? Number(storage.fixedPackageMultiplier) : 2.0;
  const memberMeteredMult = Number.isFinite(Number(storage.memberMeteredMultiplier)) && Number(storage.memberMeteredMultiplier) > 0
    ? Number(storage.memberMeteredMultiplier) : 1.6;

  if (['capacity', 'expansion'].includes(resource)) {
    if (isMeteredStorage) {
      return isMember
        ? Math.max(1, Math.round(memberMeteredMult * 10))
        : Math.max(1, Math.round(20 * billingFactor));
    }
    return Math.max(1, Math.round(fixedMult * 10));
  }
  const ordinary = 20 * billingFactor;
  return Math.max(1, Math.round(isMember ? ordinary * memberDiscount : ordinary));
}

export function resolveGuestAiLimits(config) {
  const ai = config?.ai || BASELINE_COMMERCIAL_CONFIG.ai;
  return {
    ipCallLimit: Number.isSafeInteger(ai.guestDailyIpLimit) && ai.guestDailyIpLimit >= 0 ? ai.guestDailyIpLimit : 10,
    ipCostMicros: Number.isSafeInteger(ai.guestDailyIpCostCents) && ai.guestDailyIpCostCents >= 0 ? ai.guestDailyIpCostCents * 10_000 : 20_000,
    siteDailyMicros: Number.isSafeInteger(ai.guestPlatformDailyBudgetCents) && ai.guestPlatformDailyBudgetCents >= 0 ? ai.guestPlatformDailyBudgetCents * 10_000 : 5_000_000,
    siteMonthlyMicros: Number.isSafeInteger(ai.guestPlatformMonthlyBudgetCents) && ai.guestPlatformMonthlyBudgetCents >= 0 ? ai.guestPlatformMonthlyBudgetCents * 10_000 : 150_000_000,
  };
}

export function resolveStorageBounds(config) {
  const s = config?.storage || BASELINE_COMMERCIAL_CONFIG.storage;
  const minGb = Number.isSafeInteger(s.minExpansionGb) && s.minExpansionGb >= 10 && s.minExpansionGb % 10 === 0 ? s.minExpansionGb : 10;
  const maxGb = Number.isSafeInteger(s.maxExpansionGb) && s.maxExpansionGb >= minGb && s.maxExpansionGb % 10 === 0 ? s.maxExpansionGb : 1000;
  const protectionDays = Number.isSafeInteger(s.protectionDays) && s.protectionDays >= 30 ? s.protectionDays : 30;
  return {
    stepGb: 10,
    minGb,
    maxGb,
    protectionDays,
    protectionMs: protectionDays * 86_400_000,
    fixedPackageMultiplier: Number(s.fixedPackageMultiplier) > 0 ? Number(s.fixedPackageMultiplier) : 2.0,
    memberMeteredMultiplier: Number(s.memberMeteredMultiplier) > 0 ? Number(s.memberMeteredMultiplier) : 1.6,
  };
}

export function resolveRetentionPolicy(config) {
  const r = config?.retention || BASELINE_COMMERCIAL_CONFIG.retention;
  return {
    freeDays: Number.isSafeInteger(r.freeDays) && r.freeDays >= 180 ? r.freeDays : 180,
    specialtyDays: Number.isSafeInteger(r.specialtyDays) && r.specialtyDays >= 240 ? r.specialtyDays : 240,
    fullMonthlyDays: Number.isSafeInteger(r.fullMonthlyDays) && r.fullMonthlyDays >= 365 ? r.fullMonthlyDays : 365,
    warningDaysBeforeDeletion: Number.isSafeInteger(r.warningDaysBeforeDeletion) && r.warningDaysBeforeDeletion >= 1 ? r.warningDaysBeforeDeletion : 7,
    backupGeneralDays: Number.isSafeInteger(r.backupGeneralDays) && r.backupGeneralDays >= 30 ? r.backupGeneralDays : 30,
    backupFinanceDays: Number.isSafeInteger(r.backupFinanceDays) && r.backupFinanceDays >= 180 ? r.backupFinanceDays : 180,
  };
}
