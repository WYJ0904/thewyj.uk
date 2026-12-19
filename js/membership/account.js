import { t } from '../core/i18n.js?release=20261219-aeris-task62-fluid-navigation';
const MEMBERSHIP_LABELS = Object.freeze({
  get free() { return t('home.basic'); },
  get trial_single_language() { return t('userAdmin.single'); },
  get monthly() { return t('plans.monthlyLegacy'); },
  get lifetime() { return t('plans.lifetimeLegacy'); },
  get legacy_all_monthly() { return t('plans.monthlyLegacy'); },
  get legacy_all_lifetime() { return t('plans.lifetimeLegacy'); },
  get japanese_lifetime() { return t('userAdmin.lifetimeDual'); },
  get tools_monthly() { return t('userAdmin.tools'); },
  get dual_language_monthly() { return t('userAdmin.dual'); },
  get dual_language_lifetime() { return t('userAdmin.lifetimeDual'); },
  get finance_monthly() { return t('userAdmin.finance'); },
  get notification_archive_monthly() { return t('plans.notifications'); },
  get notification_archive_access() { return t('userAdmin.notifications'); },
  get all_access_monthly() { return t('userAdmin.all'); },
  get all_access_lifetime() { return t('userAdmin.lifetime'); },
  get super_admin() { return t('plans.owner'); },
});

const ENTITLEMENT_LABELS = Object.freeze({
  get language_japanese_access() { return t('plans.japanese'); },
  get language_english_access() { return t('plans.english'); },
  get language_all_access() { return t('plans.allLanguages'); },
  get tools_access() { return t('nav.onlineTools'); },
  get tools_batch_access() { return t('plans.batch'); },
  get temporary_share_access() { return t('share.temporary'); },
  get save_tool_config() { return t('plans.save'); },
  get finance_access() { return t('nav.finance'); },
  get notification_archive_access() { return t('userAdmin.notifications'); },
  get all_features_access() { return t('plans.advanced'); },
});

export function membershipLabel(value, fallback = t('home.basic')) {
  return Object.hasOwn(MEMBERSHIP_LABELS,value) ? MEMBERSHIP_LABELS[value] : fallback;
}

export function entitlementLabel(code) {
  return ENTITLEMENT_LABELS[code] || code;
}

export function accountEntitlements(account) {
  return new Set(Array.isArray(account?.entitlements) ? account.entitlements : []);
}

export function isSuperAdmin(account) {
  return Boolean(
    account && account.role === "super_admin" && account.is_super_admin === true,
  );
}

export function isAdmin(account) {
  return Boolean(account && (isSuperAdmin(account) || (account.role === "admin" && account.is_admin === true)));
}

export function hasAccountEntitlement(code, account) {
  if (!account || !code) return false;
  if (isSuperAdmin(account)) return true;
  const revoked = Array.isArray(account.revoked_entitlements)
    ? new Set(account.revoked_entitlements)
    : new Set();
  if (revoked.has(code)) return false;
  const entitlements = accountEntitlements(account);
  return entitlements.has(code) || entitlements.has("all_features_access");
}

export function accountMembershipSummary(account) {
  if (!account) return { code: "free", name: t('recoveryUI.signedOut'), permanent: false, expires_at: "", tools_access: false };
  return account.membership_summary || {
    code: account.membership || "free",
    name: membershipLabel(account.membership),
    permanent: account.membership === "lifetime",
    expires_at: account.membership_expires || "",
    tools_access: Boolean(account.tools_access),
  };
}
