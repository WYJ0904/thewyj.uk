import {
  DAY_MS,
  Task74Error,
  appendTask74Audit,
  hkDayEndMs,
  isoNow,
  parseWindowDays,
  sanitizeCsvCell,
  signedDsAdminControl,
} from './task74-common.mjs';

const EXPENSE_CATEGORIES = ['server', 'cloudflare', 'chatgpt', 'google_ai_pro', 'domain', 'email', 'other'];
const EXPENSE_CURRENCIES = ['CNY', 'USD', 'EUR', 'JPY'];
const EXPENSE_CYCLES = ['one_time', 'monthly', 'quarterly', 'yearly'];

function toCnyMicros(amountMinor, currency, fxRateToCny) {
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0) return null;
  if (currency === 'CNY') return amountMinor * 10_000;
  const rate = Number(fxRateToCny);
  if (!fxRateToCny || !Number.isFinite(rate) || rate <= 0) return null;
  // JPY has minor exponent 0; CNY/USD/EUR have minor exponent 2.
  const baseMajor = currency === 'JPY' ? amountMinor : amountMinor / 100;
  return Math.round(baseMajor * rate * 1_000_000);
}

function amortizedMicros(expense, windowStartMs, windowStopMs) {
  const cnyMicros = toCnyMicros(expense.amount_minor, expense.currency, expense.fx_rate_to_cny);
  if (cnyMicros === null) return { micros: null, missingFx: true };
  const allocStart = Date.parse(expense.allocation_start);
  const allocEnd = Date.parse(expense.allocation_end);
  if (!Number.isFinite(allocStart) || !Number.isFinite(allocEnd) || allocEnd <= allocStart) {
    return { micros: null, missingFx: false };
  }
  const overlapStart = Math.max(allocStart, windowStartMs);
  const overlapEnd = Math.min(allocEnd, windowStopMs);
  if (overlapEnd <= overlapStart) return { micros: 0, missingFx: false };
  const totalSpan = allocEnd - allocStart;
  const overlapSpan = overlapEnd - overlapStart;
  return { micros: Math.round(cnyMicros * (overlapSpan / totalSpan)), missingFx: false };
}

export async function listOperatingExpenses(db, { status = 'all' } = {}) {
  const { results } = await db.prepare(`
    SELECT id,name,category,amount_minor AS amountMinor,currency,
      fx_rate_to_cny AS fxRateToCny,fx_source AS fxSource,fx_observed_at AS fxObservedAt,
      billing_cycle AS billingCycle,allocation_start AS allocationStart,
      allocation_end AS allocationEnd,evidence_ref AS evidenceRef,note,status,
      created_by AS createdBy,updated_by AS updatedBy,
      created_at AS createdAt,updated_at AS updatedAt
    FROM task74_operating_expenses
    WHERE (?1='all' OR status=?1)
    ORDER BY allocation_start DESC, created_at DESC LIMIT 200
  `).bind(status).all();
  return { expenses: results };
}

export async function createOperatingExpense(context, actor, payload) {
  const db = context.env.WYJ_DB;
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const category = String(payload.category || '');
  const amountMinor = Number(payload.amountMinor);
  const currency = String(payload.currency || 'CNY');
  const fxRateToCny = currency === 'CNY' ? '1' : String(payload.fxRateToCny || '').trim();
  const fxSource = String(payload.fxSource || '').trim().slice(0, 120);
  const fxObservedAt = String(payload.fxObservedAt || '').trim().slice(0, 64);
  const billingCycle = String(payload.billingCycle || 'monthly');
  const allocationStart = String(payload.allocationStart || '').trim();
  const allocationEnd = String(payload.allocationEnd || '').trim();
  const evidenceRef = String(payload.evidenceRef || '').trim().slice(0, 200);
  const note = String(payload.note || '').trim().slice(0, 500);

  if (!name || name.length > 160) throw new Task74Error('invalid_name', '请填写费用名称', 400);
  if (!EXPENSE_CATEGORIES.includes(category)) throw new Task74Error('invalid_category', '费用类别无效', 400);
  if (!EXPENSE_CURRENCIES.includes(currency)) throw new Task74Error('invalid_currency', '币种无效', 400);
  if (!EXPENSE_CYCLES.includes(billingCycle)) throw new Task74Error('invalid_cycle', '账期类型无效', 400);
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0) throw new Task74Error('invalid_amount', '金额须为非负整数最小货币单位', 400);
  const sMs = Date.parse(allocationStart), eMs = Date.parse(allocationEnd);
  if (!Number.isFinite(sMs) || !Number.isFinite(eMs) || eMs <= sMs) {
    throw new Task74Error('invalid_period', '分摊起止日期无效', 400);
  }
  if (currency !== 'CNY' && fxRateToCny && (!Number.isFinite(Number(fxRateToCny)) || Number(fxRateToCny) <= 0)) {
    throw new Task74Error('invalid_fx_rate', '汇率必须为正数', 400);
  }

  const id = `t74exp_${crypto.randomUUID()}`;
  const now = isoNow();
  const requestId = String(context.data?.requestId || '');
  await db.batch([
    db.prepare(`INSERT INTO task74_operating_expenses
      (id,name,category,amount_minor,currency,fx_rate_to_cny,fx_source,fx_observed_at,
       billing_cycle,allocation_start,allocation_end,evidence_ref,note,status,
       created_by,updated_by,created_at,updated_at)
      VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,'active',?14,?14,?15,?15)`).bind(
      id, name, category, amountMinor, currency, fxRateToCny, fxSource, fxObservedAt,
      billingCycle, new Date(sMs).toISOString(), new Date(eMs).toISOString(),
      evidenceRef, note, actor.id, now,
    ),
    db.prepare(`INSERT INTO task74_operating_expense_audit
      (id,expense_id,action,actor_user_id,actor_username,before_json,after_json,reason,request_id,created_at)
      VALUES(?1,?2,'create',?3,?4,'{}',?5,?6,?7,?8)`).bind(
      `t74expaud_${crypto.randomUUID()}`, id, actor.id, actor.username || '',
      JSON.stringify({ name, category, amountMinor, currency, billingCycle, allocationStart, allocationEnd }),
      note, requestId, now,
    ),
  ]);
  await appendTask74Audit(db, actor, {
    domain: 'finance', action: 'expense_create', targetType: 'operating_expense', targetId: id,
    reason: name, payload: { category, amountMinor, currency, billingCycle }, requestId,
  });
  return { id, status: 'active', name, category, amountMinor, currency, billingCycle, createdAt: now };
}

export async function updateOperatingExpense(context, actor, expenseId, payload) {
  const db = context.env.WYJ_DB;
  const existing = await db.prepare('SELECT * FROM task74_operating_expenses WHERE id=?1').bind(expenseId).first();
  if (!existing) throw new Task74Error('expense_not_found', '运营费用记录不存在', 404);
  if (existing.status === 'archived') throw new Task74Error('expense_archived', '已归档记录不可修改', 409);

  const name = payload.name !== undefined ? String(payload.name).trim() : existing.name;
  const amountMinor = payload.amountMinor !== undefined ? Number(payload.amountMinor) : existing.amount_minor;
  const currency = payload.currency !== undefined ? String(payload.currency) : existing.currency;
  const fxRateToCny = payload.fxRateToCny !== undefined ? String(payload.fxRateToCny).trim() : existing.fx_rate_to_cny;
  const fxSource = payload.fxSource !== undefined ? String(payload.fxSource).trim().slice(0, 120) : existing.fx_source;
  const evidenceRef = payload.evidenceRef !== undefined ? String(payload.evidenceRef).trim().slice(0, 200) : existing.evidence_ref;
  const note = payload.note !== undefined ? String(payload.note).trim().slice(0, 500) : existing.note;
  if (!name || !EXPENSE_CURRENCIES.includes(currency) || !Number.isSafeInteger(amountMinor) || amountMinor < 0) {
    throw new Task74Error('invalid_request', '费用更新参数无效', 400);
  }
  const now = isoNow();
  const requestId = String(context.data?.requestId || '');
  await db.batch([
    db.prepare(`UPDATE task74_operating_expenses
      SET name=?2,amount_minor=?3,currency=?4,fx_rate_to_cny=?5,fx_source=?6,
          evidence_ref=?7,note=?8,updated_by=?9,updated_at=?10
      WHERE id=?1 AND status='active'`).bind(
      expenseId, name, amountMinor, currency, fxRateToCny, fxSource, evidenceRef, note, actor.id, now,
    ),
    db.prepare(`INSERT INTO task74_operating_expense_audit
      (id,expense_id,action,actor_user_id,actor_username,before_json,after_json,reason,request_id,created_at)
      VALUES(?1,?2,'update',?3,?4,?5,?6,?7,?8,?9)`).bind(
      `t74expaud_${crypto.randomUUID()}`, expenseId, actor.id, actor.username || '',
      JSON.stringify({ name: existing.name, amountMinor: existing.amount_minor, currency: existing.currency }),
      JSON.stringify({ name, amountMinor, currency, fxRateToCny }),
      String(payload.reason || '').slice(0, 300), requestId, now,
    ),
  ]);
  await appendTask74Audit(db, actor, {
    domain: 'finance', action: 'expense_update', targetType: 'operating_expense', targetId: expenseId,
    reason: payload.reason || '更新固定运营费用', payload: { amountMinor, currency }, requestId,
  });
  return { id: expenseId, name, amountMinor, currency, updatedAt: now };
}

export async function archiveOperatingExpense(context, actor, expenseId, reason = '') {
  const db = context.env.WYJ_DB;
  const now = isoNow();
  const requestId = String(context.data?.requestId || '');
  const res = await db.prepare("UPDATE task74_operating_expenses SET status='archived',updated_by=?2,updated_at=?3 WHERE id=?1 AND status='active'")
    .bind(expenseId, actor.id, now).run();
  if (!Number(res?.meta?.changes || 0)) throw new Task74Error('expense_not_found_or_archived', '记录不存在或已归档', 409);
  await db.batch([
    db.prepare(`INSERT INTO task74_operating_expense_audit
      (id,expense_id,action,actor_user_id,actor_username,before_json,after_json,reason,request_id,created_at)
      VALUES(?1,?2,'archive',?3,?4,'{"status":"active"}','{"status":"archived"}',?5,?6,?7)`).bind(
      `t74expaud_${crypto.randomUUID()}`, expenseId, actor.id, actor.username || '',
      String(reason).slice(0, 300), requestId, now,
    ),
  ]);
  await appendTask74Audit(db, actor, {
    domain: 'finance', action: 'expense_archive', targetType: 'operating_expense', targetId: expenseId,
    reason: String(reason).slice(0, 300), payload: { status: 'archived' }, requestId,
  });
  return { id: expenseId, status: 'archived', updatedAt: now };
}

export async function buildFinanceAnalytics(context, actor, { days = 30, from = '', to = '', transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  let startMs, stopMs;
  if (from && to) {
    startMs = Date.parse(from);
    stopMs = Date.parse(to);
    if (!Number.isFinite(startMs) || !Number.isFinite(stopMs) || stopMs <= startMs || stopMs - startMs > 366 * DAY_MS) {
      throw new Task74Error('invalid_range', '自定义时间范围无效（最多 366 天）', 400);
    }
  } else {
    const windowDays = parseWindowDays(days, 30);
    stopMs = hkDayEndMs();
    startMs = stopMs - windowDays * DAY_MS;
  }
  const startIso = new Date(startMs).toISOString();
  const stopIso = new Date(stopMs).toISOString();

  const [aerisMembership, aerisRefunds, aerisCosts, expensesRows, protectionRows, dsFin] = await Promise.all([
    // Only settled/approved orders count as realized membership revenue; pending is strictly excluded.
    db.prepare(`SELECT
        coalesce(sum(amount_cents) FILTER(WHERE status='approved'),0) AS approvedCents,
        count(*) FILTER(WHERE status='approved') AS approvedOrders,
        count(DISTINCT user_id) FILTER(WHERE status='approved') AS payingUsers,
        coalesce(sum(amount_cents) FILTER(WHERE status='user_paid'),0) AS pendingCents,
        count(*) FILTER(WHERE status='user_paid') AS pendingOrders
      FROM task13_payment_orders WHERE requested_at >= ?1 AND requested_at < ?2`)
      .bind(startIso, stopIso).first(),
    db.prepare(`SELECT coalesce(sum(refund_amount_cents),0) AS refundCents, count(*) AS refundCount
      FROM task32_membership_refunds WHERE refunded_at >= ?1 AND refunded_at < ?2`)
      .bind(startIso, stopIso).first(),
    // Distinct settled/released/refunded usage entries only — prevents double-counting hold + settlement.
    db.prepare(`WITH costs AS (
        SELECT coalesce(b.bill_json,u.result_json) result,
          json_extract(u.quote_json,'$.resource') resource,
          a.waived
        FROM task69_usage u
        LEFT JOIN task70_ai a ON a.id=u.operation_id AND a.subject=u.subject AND a.state='complete'
        LEFT JOIN task69_supplier_bill b ON b.operation_id=u.operation_id
        WHERE u.updated_at >= ?1 AND u.updated_at < ?2 AND u.product='aeris'
          AND u.state IN ('settled','released','refunded')
      )
      SELECT
        coalesce(sum(json_extract(result,'$.costMicros')) FILTER(WHERE json_extract(result,'$.costKind')='actual'),0) AS actualMicros,
        coalesce(sum(json_extract(result,'$.costMicros')) FILTER(WHERE json_extract(result,'$.costKind')='estimated'),0) AS estimatedMicros,
        count(*) FILTER(WHERE result IS NULL OR json_extract(result,'$.costMicros') IS NULL) AS missingCostCount,
        coalesce(sum(json_extract(result,'$.costMicros')) FILTER(WHERE resource='ai' AND json_extract(result,'$.costKind')='actual'),0) AS aiActualMicros,
        coalesce(sum(json_extract(result,'$.costMicros')) FILTER(WHERE resource='ai' AND json_extract(result,'$.costKind')='estimated'),0) AS aiEstimatedMicros,
        coalesce(sum(json_extract(result,'$.costMicros')) FILTER(WHERE resource='ai' AND waived=1 AND json_extract(result,'$.costKind')='actual'),0) AS waivedAiActualMicros,
        coalesce(sum(json_extract(result,'$.costMicros')) FILTER(WHERE resource='ai' AND waived=1 AND json_extract(result,'$.costKind')='estimated'),0) AS waivedAiEstimatedMicros,
        coalesce(sum(json_extract(result,'$.costMicros')) FILTER(WHERE resource IN ('storage','capacity','expansion') AND json_extract(result,'$.costKind')='actual'),0) AS storageActualMicros,
        coalesce(sum(json_extract(result,'$.costMicros')) FILTER(WHERE resource IN ('storage','capacity','expansion') AND json_extract(result,'$.costKind')='estimated'),0) AS storageEstimatedMicros
      FROM costs`).bind(startMs, stopMs).first(),
    db.prepare("SELECT * FROM task74_operating_expenses WHERE status='active'").all(),
    db.prepare(`SELECT count(*) AS protectedAccounts,
        coalesce(sum(i.bytes),0) AS protectedBytes
      FROM task72_protection p LEFT JOIN task71_inventory i ON i.subject=p.subject AND i.reserved=0`).first(),
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'finance_summary', startMs, stopMs, actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);

  // Fixed operating expenses amortized into the selected period.
  let fixedOperatingMicros = 0;
  let fixedExpensesMissingFx = 0;
  const fixedByCategory = {};
  for (const exp of expensesRows.results) {
    const { micros, missingFx } = amortizedMicros(exp, startMs, stopMs);
    if (missingFx || micros === null) {
      fixedExpensesMissingFx += 1;
      continue;
    }
    fixedOperatingMicros += micros;
    fixedByCategory[exp.category] = (fixedByCategory[exp.category] || 0) + micros;
  }

  // Operational accounting (all in CNY micros; 1 yuan = 1_000_000 micros, 1 cent = 10_000 micros).
  const membershipGrossMicros = Number(aerisMembership?.approvedCents || 0) * 10_000;
  const membershipRefundsMicros = Number(aerisRefunds?.refundCents || 0) * 10_000;
  const membershipNetRevenueMicros = membershipGrossMicros - membershipRefundsMicros;

  const dsOk = Boolean(dsFin?.ok);
  const dsJournal = dsOk ? dsFin.journal : null;
  const cashRechargeMicros = dsOk ? Number(dsJournal.fundingCashMicros || 0) : null;
  const dsUsageGrossMicros = dsOk ? Number(dsJournal.dsPaidUsageRevenueMicros || 0) : null;
  const aerisUsageGrossMicros = dsOk ? Number(dsJournal.aerisPaidUsageRevenueMicros || 0) : null;
  const walletRefundsPaidMicros = dsOk ? Number(dsJournal.paidRefundsMicros || 0) : null;
  const walletReversedPaidMicros = dsOk ? Number(dsJournal.paidUsageReversedMicros || 0) : null;
  const walletUsageNetRevenueMicros = dsOk
    ? dsUsageGrossMicros + aerisUsageGrossMicros - walletRefundsPaidMicros - walletReversedPaidMicros
    : 0;

  // Cashflow is strictly separated from realized revenue! Recharge deposits go to prepaid liability.
  const totalRealizedRevenueMicros = membershipNetRevenueMicros + walletUsageNetRevenueMicros;
  const totalRefundsMicros = membershipRefundsMicros + (walletRefundsPaidMicros || 0);

  // Gift face value is tracked separately and NEVER treated as realized revenue or cash cost.
  const gifts = dsOk ? {
    issuedFaceMicros: Number(dsJournal.giftIssuedMicros || 0),
    consumedFaceMicros: Number(dsJournal.dsGiftUsageMicros || 0) + Number(dsJournal.aerisGiftUsageMicros || 0),
    refundedFaceMicros: Number(dsJournal.giftRefundsMicros || 0),
    clawedBackFaceMicros: Number(dsJournal.giftClawedBackMicros || 0),
    expiredFaceMicros: Number(dsFin.expiredGiftMicros || 0),
    note: '赠额面值不计入现金收入，也不自动等同已发生现金成本',
  } : null;

  const liability = dsOk ? {
    paidWalletLiabilityMicros: Number(dsFin.liability?.paidLiabilityMicros || 0),
    giftWalletLiabilityMicros: Number(dsFin.liability?.giftLiabilityMicros || 0),
    reservedMicros: Number(dsFin.liability?.reservedMicros || 0),
  } : null;

  // Direct variable costs (actual + estimated clearly separated; missing kept explicit).
  const aerisActualMicros = Number(aerisCosts?.actualMicros || 0);
  const aerisEstimatedMicros = Number(aerisCosts?.estimatedMicros || 0);
  const directKnownCostMicros = aerisActualMicros + aerisEstimatedMicros;
  const protectionStorageBytes = Number(protectionRows?.protectedBytes || 0);

  const grossProfitMicros = totalRealizedRevenueMicros - directKnownCostMicros;
  const netProfitMicros = grossProfitMicros - fixedOperatingMicros;

  const payingUsers = Number(aerisMembership?.payingUsers || 0);
  const totalOrders = Number(aerisMembership?.approvedOrders || 0);
  // Break-even only computed when denominator > 0 and contribution margin > 0; never fabricated.
  const arpuMicros = payingUsers > 0 ? Math.round(totalRealizedRevenueMicros / payingUsers) : null;
  const variableCostPerUserMicros = payingUsers > 0 ? Math.round(directKnownCostMicros / payingUsers) : null;
  const contributionPerUserMicros = arpuMicros !== null && variableCostPerUserMicros !== null
    ? arpuMicros - variableCostPerUserMicros : null;
  const breakEvenPayingUsers = contributionPerUserMicros !== null && contributionPerUserMicros > 0
    ? Math.ceil(fixedOperatingMicros / contributionPerUserMicros) : null;

  const hasMissing = Number(aerisCosts?.missingCostCount || 0) > 0
    || fixedExpensesMissingFx > 0
    || !dsOk
    || (dsOk && Number(dsFin.supplier?.unpricedCalls || 0) > 0);
  const completeness = !dsOk
    ? 'incomplete_unknown'
    : (hasMissing || aerisEstimatedMicros > 0 ? 'partial_estimated' : 'complete');

  return {
    metricVersion: 'task74.finance.v1',
    disclaimer: '经营统计口径，非法定会计或报税结论；待审核订单不计入收入，充值现金流计入负债，赠额面值不等于现金成本',
    currency: 'CNY',
    unit: 'micros',
    range: { startIso, stopIso, startMs, stopMs, timezone: 'UTC+8' },
    completeness,
    dsStatus: dsOk ? 'available' : 'unavailable',
    cashflow: {
      rechargeDepositCashMicros: cashRechargeMicros,
      directMembershipCashMicros: membershipGrossMicros,
      refundCashOutMicros: totalRefundsMicros,
      pendingMembershipOrdersCount: Number(aerisMembership?.pendingOrders || 0),
      pendingMembershipOrdersCents: Number(aerisMembership?.pendingCents || 0),
      note: '待审核与未决订单不计入成功收入',
    },
    liability,
    revenue: {
      membershipGrossMicros,
      membershipRefundsMicros,
      membershipNetMicros: membershipNetRevenueMicros,
      dsUsagePaidGrossMicros: dsUsageGrossMicros,
      aerisUsagePaidGrossMicros: aerisUsageGrossMicros,
      walletRefundsPaidMicros,
      walletReversedPaidMicros,
      walletUsageNetMicros: walletUsageNetRevenueMicros,
      totalRealizedRevenueMicros,
    },
    gifts,
    costs: {
      aerisActualMicros,
      aerisEstimatedMicros,
      aerisMissingCount: Number(aerisCosts?.missingCostCount || 0),
      aiActualMicros: Number(aerisCosts?.aiActualMicros || 0),
      aiEstimatedMicros: Number(aerisCosts?.aiEstimatedMicros || 0),
      waivedAiActualMicros: Number(aerisCosts?.waivedAiActualMicros || 0),
      waivedAiEstimatedMicros: Number(aerisCosts?.waivedAiEstimatedMicros || 0),
      storageActualMicros: Number(aerisCosts?.storageActualMicros || 0),
      storageEstimatedMicros: Number(aerisCosts?.storageEstimatedMicros || 0),
      dsUnpricedCalls: dsOk ? Number(dsFin.supplier?.unpricedCalls || 0) : null,
      protectionPlatformBorne: {
        protectedAccounts: Number(protectionRows?.protectedAccounts || 0),
        protectedBytes: protectionStorageBytes,
        costMicros: null,
        note: '保护期成本由平台承担不追缴；缺少 R2 实际单价区间凭据时不虚构金额',
      },
      fixedOperatingMicros,
      fixedByCategory,
      fixedExpensesMissingFx,
    },
    profitability: {
      directKnownCostMicros,
      grossProfitMicros,
      netProfitMicros,
    },
    breakEven: {
      fixedOperatingMicros,
      denominatorPayingUsers: payingUsers,
      denominatorApprovedOrders: totalOrders,
      arpuMicros,
      variableCostPerUserMicros,
      contributionPerUserMicros,
      breakEvenPayingUsers,
      assumptions: '按所选区间去重付费会员用户为分母；贡献毛利<=0 或分母为 0 时返回 null',
    },
  };
}

export async function exportFinanceReport(context, actor, options) {
  const format = String(options.format || 'json').toLowerCase();
  if (!['json', 'csv'].includes(format)) {
    throw new Task74Error('invalid_format', '导出格式仅支持 json 或 csv', 400);
  }
  const report = await buildFinanceAnalytics(context, actor, options);
  await appendTask74Audit(context.env.WYJ_DB, actor, {
    domain: 'finance', action: 'export', targetType: 'finance_report', targetId: format,
    payload: { format, range: report.range, completeness: report.completeness },
    requestId: context.data?.requestId,
  });
  if (format === 'json') {
    return { contentType: 'application/json; charset=utf-8', filename: `aeris-ds-finance-${report.range.startIso.slice(0, 10)}.json`, body: JSON.stringify(report, null, 2) };
  }
  const rows = [
    ['metric', 'value_micros_or_count', 'unit', 'note'],
    ['completeness', report.completeness, 'status', report.disclaimer],
    ['cashflow.rechargeDepositCashMicros', report.cashflow.rechargeDepositCashMicros, 'CNY_micros', 'deposit_liability_not_revenue'],
    ['cashflow.directMembershipCashMicros', report.cashflow.directMembershipCashMicros, 'CNY_micros', 'approved_orders'],
    ['revenue.membershipNetMicros', report.revenue.membershipNetMicros, 'CNY_micros', 'gross_minus_refunds'],
    ['revenue.walletUsageNetMicros', report.revenue.walletUsageNetMicros, 'CNY_micros', 'paid_usage_minus_refunds_and_reversals'],
    ['revenue.totalRealizedRevenueMicros', report.revenue.totalRealizedRevenueMicros, 'CNY_micros', ''],
    ['liability.paidWalletLiabilityMicros', report.liability?.paidWalletLiabilityMicros ?? '', 'CNY_micros', ''],
    ['liability.giftWalletLiabilityMicros', report.liability?.giftWalletLiabilityMicros ?? '', 'CNY_micros', ''],
    ['costs.aerisActualMicros', report.costs.aerisActualMicros, 'CNY_micros', ''],
    ['costs.aerisEstimatedMicros', report.costs.aerisEstimatedMicros, 'CNY_micros', ''],
    ['costs.fixedOperatingMicros', report.costs.fixedOperatingMicros, 'CNY_micros', 'amortized'],
    ['profitability.grossProfitMicros', report.profitability.grossProfitMicros, 'CNY_micros', ''],
    ['profitability.netProfitMicros', report.profitability.netProfitMicros, 'CNY_micros', ''],
    ['breakEven.breakEvenPayingUsers', report.breakEven.breakEvenPayingUsers ?? '', 'users', report.breakEven.assumptions],
  ];
  const csv = rows.map(r => r.map(sanitizeCsvCell).join(',')).join('\r\n');
  return { contentType: 'text/csv; charset=utf-8', filename: `aeris-ds-finance-${report.range.startIso.slice(0, 10)}.csv`, body: csv };
}
