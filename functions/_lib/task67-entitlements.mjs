import { accountMembershipState } from "./task13-service.mjs";
import { Task13Error, isoNow } from "./task13-model.mjs";
import { userById } from "./task12-service.mjs";

export async function membershipForBilling(db, userId) {
  const user = await userById(db, userId);
  if (!user || user.deleted || user.banned) throw new Task13Error("账户不可用", 403, "account_unavailable");
  // Read actual grants even for administrators. Role bypass is not a subscription.
  const asOf = isoNow();
  const { memberships, entitlements } = await accountMembershipState(db, { id: user.id }, { readOnly: true });
  const codes = [...new Set(memberships.map(m => m.plan_code))];
  const lifetime = codes.includes("all_access_lifetime");
  const allAccess = lifetime || codes.includes("all_access_monthly");
  const plans = allAccess ? [lifetime ? "all_access_lifetime" : "all_access_monthly"] : codes;
  return { version: "membership.v1", userId: user.id, paidMember: plans.length > 0, allAccess, lifetime, plans, entitlements, asOf };
}
