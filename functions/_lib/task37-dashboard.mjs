import { minorInteger, SUPPORTED_CURRENCIES } from "../../js/finance/money.js";
import { apiError, classifyCloudError, featureFlags, jsonResponse } from "./cloudflare-foundation.mjs";
import { moneyCapability } from "./finance-client-capability.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { accountMembershipState, ensureTask13Schema } from "./task13-service.mjs";
import { ensureTask16Schema, requireFinanceAccess } from "./task16-service.mjs";
import { notificationPendingSummary } from "./task21-hints.mjs";
import { ensureTask21Schema } from "./task21-service.mjs";
import { securityRate } from "./task27-auth.mjs";
import { unreadInboxCounts } from "./task27-notifications.mjs";
import { hasTask27 } from "./task27-store.mjs";
import { hasTask34 } from "./task34-notifications.mjs";
import { clipboardOverview } from "./task36-clipboard-service.mjs";

const MODULES = ["finance", "account", "access", "messages", "clipboard"];
const PARAMS = ["modules", "from", "to", "amounts"];

function dashboardQuery(params) {
  for (const key of params.keys()) {
    if (!PARAMS.includes(key) || params.getAll(key).length !== 1) return null;
  }
  const modules = (params.get("modules") || "").split(",");
  if (modules.some(id => !MODULES.includes(id)) || new Set(modules).size !== modules.length) return null;
  const amounts = params.get("amounts") ?? "0";
  if (!["0", "1"].includes(amounts)) return null;
  // The ledger uses the browser's local calendar. Allow daylight saving changes.
  const from = Number(params.get("from")), to = Number(params.get("to"));
  if (modules.includes("finance")) {
    const days = (to - from) / 86400000;
    if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from <= 0 || days < 27 || days > 32) return null;
  }
  return { modules, amounts: amounts === "1", from, to };
}

// Aggregate the active ledger in D1. Keep original units and never combine currencies
// or infer a JPY exponent. One batch gives the totals and latest rows the same snapshot.
async function monthlyLedger(db, account, { from, to, amounts }) {
  const monthly = `WITH monthly AS (
    SELECT id, occurred_at_ms, currency, direction, amount_minor,
      (currency_review_required=1 OR currency NOT IN (${SUPPORTED_CURRENCIES.map(c => `'${c}'`).join(",")})
        OR amount_exponent IS NOT (CASE WHEN currency='JPY' THEN 0 ELSE 2 END)) AS review
    FROM task16_finance_transactions
    WHERE user_id=?1 AND status='active' AND occurred_at_ms>=?2 AND occurred_at_ms<?3
  )`;
  if (!amounts) {
    const counts = await db.prepare(`${monthly}
      SELECT COUNT(*) AS count, COUNT(CASE WHEN review=1 THEN 1 END) AS review_count FROM monthly`)
      .bind(account.id, from, to).first();
    return { count: counts.count, review_count: counts.review_count, recent: [] };
  }
  const [summary, latest] = await db.batch([
    db.prepare(`${monthly} SELECT currency,COUNT(*) AS count,SUM(review) AS review_count,
        SUM(CASE WHEN review=0 AND direction='income' THEN amount_minor ELSE 0 END) AS income_minor,
        SUM(CASE WHEN review=0 AND direction='expense' THEN amount_minor ELSE 0 END) AS expense_minor,
        SUM(CASE WHEN review=0 AND direction='refund' THEN amount_minor ELSE 0 END) AS refund_minor
      FROM monthly GROUP BY currency ORDER BY count DESC,currency`).bind(account.id, from, to),
    db.prepare(`${monthly} SELECT occurred_at_ms,direction,currency,amount_minor
      FROM monthly WHERE review=0 ORDER BY occurred_at_ms DESC,id DESC LIMIT 3`).bind(account.id, from, to),
  ]);
  const result = { count: 0, review_count: 0, recent: latest.results, by_currency: [] };
  for (const row of summary.results) {
    result.count += row.count;
    result.review_count += row.review_count;
    if (row.count === row.review_count) continue;
    const { currency, income_minor, expense_minor, refund_minor } = row;
    const balance = minorInteger(income_minor) + minorInteger(refund_minor) - minorInteger(expense_minor);
    result.by_currency.push({
      currency, income_minor, expense_minor, refund_minor, balance_minor: Number(minorInteger(balance)),
    });
  }
  return result;
}

async function pendingCount(db, account, flags) {
  if (!flags.task21NotificationReads || !await ensureTask21Schema(db)) return null;
  const counts = await notificationPendingSummary(db, account, {}, { countOnly: true });
  return counts.total_count;
}

async function dashboardCards(context, account, flags, query) {
  const db = context.env.WYJ_DB;
  const needsMembership = query.modules.some(id => id === "account" || id === "finance" || id === "access");
  const membership = needsMembership && flags.task13CloudReads
    ? ensureTask13Schema(db).then(ready => ready && accountMembershipState(db, account, { readOnly: true }))
    : null;
  async function read(id) {
    if (id === "clipboard") return clipboardOverview(context, account);
    if (id === "messages") {
      if (!await hasTask27(db) || !await hasTask34(db)) return null;
      return unreadInboxCounts(db, account);
    }
    const state = await membership;
    if (!state) return null;
    if (id === "access") return { entitlements: state.entitlements };
    if (id === "account") return { membership_summary: state.membership_summary, entitlements: state.entitlements };
    if (!flags.task16CloudReads) return null;
    const actor = requireFinanceAccess({ ...account, ...state });
    if (query.amounts && moneyCapability(context) < 3) return { status: "unavailable", code: "currency_client_upgrade_required" };
    if (!await ensureTask16Schema(db)) return null;
    const [ledger, pending] = await Promise.all([
      monthlyLedger(db, actor, query),
      pendingCount(db, actor, flags).catch(() => null),
    ]);
    return { ...ledger, pending_count: pending };
  }
  const cards = await Promise.all(query.modules.map(async id => {
    try {
      const data = await read(id);
      return [id, data ? { status: "ok", ...data } : { status: "unavailable" }];
    } catch (error) {
      return [id, error.status === 403
        ? { status: "restricted", code: error.code }
        : { status: "unavailable", code: classifyCloudError(error) }];
    }
  }));
  return Object.fromEntries(cards);
}

export async function handleDashboardRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  if (url.pathname !== "/api/dashboard") return null;
  const requestId = context.data?.requestId || "";
  if (request.method !== "GET") {
    return apiError("method_not_allowed", "仅支持 GET 请求", 405, requestId, { headers: { Allow: "GET" } });
  }
  const flags = featureFlags(env);
  if (!flags.cloudFoundation || !flags.cloudReads || !flags.task12CloudAccounts) {
    return apiError("dashboard_unavailable", "个人空间数据暂不可用", 503, requestId);
  }
  try {
    const auth = await resolveTask12Account(context, { touch: false });
    if (!auth.authenticated) return apiError(auth.code, "请先登录有效账户", auth.status, requestId);
    const query = dashboardQuery(url.searchParams);
    if (!query) return apiError("dashboard_invalid_input", "卡片或月份参数无效", 400, requestId);
    if (flags.d1RateLimit || query.modules.includes("messages")) {
      await securityRate(context, "GET /api/dashboard", auth.account.id, 120, 60);
    }
    const cards = await dashboardCards(context, auth.account, flags, query);
    return jsonResponse({ ok: true, user_id: auth.account.id, as_of: new Date().toISOString(), ...cards },
      200, requestId, { "Cache-Control": "private, no-store" });
  } catch (error) {
    return apiError(error.code || classifyCloudError(error), "个人空间数据暂不可用", error.status || 503,
      requestId, { retryable: true });
  }
}
