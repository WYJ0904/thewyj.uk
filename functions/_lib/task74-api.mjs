import {
  apiError,
  featureFlags,
  jsonResponse,
  sameOriginResult,
} from './cloudflare-foundation.mjs';
import { requestId, routeRateLimit } from './server-http.mjs';
import { resolveTask12Account } from './task12-auth.mjs';
import {
  Task74Error,
  parsePagination,
  parseProductFilter,
  readJsonStrict,
  recheckTask74Admin,
  requireTask74Admin,
  verifyTask74AuditChain,
} from './task74-common.mjs';
import {
  applyDueScheduledConfigs,
  createOrUpdateConfigDraft,
  listConfigVersions,
  previewConfigPublish,
  publishConfigDraft,
  rollbackConfigVersion,
} from './task74-config.mjs';
import {
  adminInitializeWallet,
  executeWalletAdjustment,
  getAdminWalletStatus,
  getUnifiedReconciliation,
  getUnifiedWalletOverview,
  getWalletAdjustmentStatus,
  listPendingWalletAdjustments,
  listUnifiedLedger,
  listUnifiedOrders,
  listWalletUsers,
  previewWalletAdjustment,
  reconcileWalletAdjustment,
  resolveReconciliationItem,
  reverseWalletAdjustment,
  reviewDsRechargeOrder,
} from './task74-wallet-admin.mjs';
import { signedDsAdminControl } from './task74-common.mjs';
import {
  approveSupportGrantByUser,
  inspectWithSupportGrant,
  listAdminSupportGrants,
  listUserSupportGrants,
  rejectSupportGrantByUser,
  requestSupportGrant,
  revokeSupportGrant,
} from './task74-support-access.mjs';
import {
  archiveOperatingExpense,
  buildFinanceAnalytics,
  createOperatingExpense,
  exportFinanceReport,
  listOperatingExpenses,
  updateOperatingExpense,
} from './task74-finance.mjs';
import {
  actOnModerationReport,
  getUnifiedAiOverview,
  getUnifiedGrowthOverview,
  getUnifiedModerationQueue,
  getUnifiedOpsOverview,
  getUnifiedOverview,
  getUnifiedStorageOverview,
  getUnifiedStorageSubject,
  getUnifiedUserDetail,
  listUnifiedUsers,
  performStorageAction,
  performUnifiedUserAction,
  updateModelPolicy,
} from './task74-domains.mjs';
import {
  alertEmailAvailable,
  evaluateTask74Alerts,
  getAlertChannelConfigs,
  listAlerts,
  performAlertAction,
  retryAlertDeliveries,
  updateAlertChannelConfig,
} from './task74-alerts.mjs';

export async function handleTask74Request(context, deps = {}) {
  const url = new URL(context.request.url);
  const path = url.pathname;
  const isUserSupport = path === '/api/account/support-access' || path.startsWith('/api/account/support-access/');
  const isAdminV74 = path.startsWith('/api/admin/v74/');
  if (!isUserSupport && !isAdminV74) return null;

  const rid = requestId(context);
  const method = context.request.method.toUpperCase();
  const flags = featureFlags(context.env);
  if (!flags.cloudFoundation || !flags.task12CloudAccounts) {
    return apiError('cloud_accounts_disabled', '云端服务当前未启用', 503, rid, { retryable: true });
  }
  if (!sameOriginResult(context.request).allowed) {
    return apiError('cross_origin_rejected', '禁止跨站请求', 403, rid);
  }

  const transport = deps.transport || fetch;
  const emailSender = deps.emailSender || null;
  const reply = (data, status = 200) => jsonResponse({ ok: true, ...data }, status, rid, { 'Cache-Control': 'private, no-store' });

  try {
    // ===== User-owned temporary support access consent endpoints =====
    if (isUserSupport) {
      const auth = await resolveTask12Account(context);
      if (!auth.authenticated || !auth.account) {
        return apiError(String(auth.code || 'authentication_required'), '请先登录', auth.status || 401, rid);
      }
      const user = auth.account;
      const rate = await routeRateLimit(context, flags, { mode: method === 'GET' ? 'read' : 'write', limit: 60, window: 60 }, {
        scope: `task74:support-user:${method}`, subject: user.id,
      });
      if (!rate.allowed) return apiError('rate_limited', '请求过于频繁', 429, rid, { retryable: true });

      if (path === '/api/account/support-access' && method === 'GET') {
        return reply(await listUserSupportGrants(context.env.WYJ_DB, user.id));
      }
      const approveMatch = /^\/api\/account\/support-access\/([^/]+)\/approve$/u.exec(path);
      if (approveMatch && method === 'POST') {
        const body = await readJsonStrict(context.request, 4096);
        return reply(await approveSupportGrantByUser(context.env.WYJ_DB, user, approveMatch[1], body, rid));
      }
      const rejectMatch = /^\/api\/account\/support-access\/([^/]+)\/reject$/u.exec(path);
      if (rejectMatch && method === 'POST') {
        const body = await readJsonStrict(context.request, 2048);
        return reply(await rejectSupportGrantByUser(context.env.WYJ_DB, user, rejectMatch[1], body.reason, rid));
      }
      const revokeMatch = /^\/api\/account\/support-access\/([^/]+)\/revoke$/u.exec(path);
      if (revokeMatch && method === 'POST') {
        const body = await readJsonStrict(context.request, 2048);
        return reply(await revokeSupportGrant(context.env.WYJ_DB, user, revokeMatch[1], { userOwned: true, reason: body.reason, requestId: rid }));
      }
      return apiError('method_not_allowed', '接口或方法不支持', 405, rid);
    }

    // ===== Unified Admin Control Plane (/api/admin/v74/*) =====
    const actor = await requireTask74Admin(context);
    const rate = await routeRateLimit(context, flags, { mode: method === 'GET' ? 'read' : 'write', limit: 120, window: 60 }, {
      scope: `task74:admin:${method}`, subject: actor.id,
    });
    if (!rate.allowed) return apiError('rate_limited', '请求过于频繁', 429, rid, { retryable: true });

    const db = context.env.WYJ_DB;
    const sub = path.slice('/api/admin/v74'.length);

    // 1. Overview & Dedup
    if (sub === '/overview' && method === 'GET') {
      const data = await getUnifiedOverview(context, actor, {
        days: url.searchParams.get('days'),
        product: url.searchParams.get('product'),
        transport,
      });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }

    // 2. Users & Memberships
    if (sub === '/users' && method === 'GET') {
      const { page, limit } = parsePagination(url.searchParams);
      const data = await listUnifiedUsers(context, actor, {
        query: url.searchParams.get('q') || '',
        page, limit,
        product: parseProductFilter(url.searchParams.get('product')),
        transport,
      });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    const userActionMatch = /^\/users\/([^/]+)\/action$/u.exec(sub);
    if (userActionMatch && method === 'POST') {
      const body = await readJsonStrict(context.request, 8192);
      return reply(await performUnifiedUserAction(context, actor, decodeURIComponent(userActionMatch[1]), body, { transport }));
    }
    const userDetailMatch = /^\/users\/([^/]+)$/u.exec(sub);
    if (userDetailMatch && method === 'GET') {
      const data = await getUnifiedUserDetail(context, actor, decodeURIComponent(userDetailMatch[1]), { transport });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }

    // 3. Wallet, Orders, Reconciliation & Manual Adjustments
    if (sub === '/wallet/overview' && method === 'GET') {
      const { page, limit } = parsePagination(url.searchParams);
      const data = await getUnifiedWalletOverview(context, actor, { page, limit, transport });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    if (sub === '/wallet/users' && method === 'GET') {
      const { page, limit } = parsePagination(url.searchParams);
      const data = await listWalletUsers(context, actor, {
        query: url.searchParams.get('q') || '', page, limit, transport,
      });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    if (sub === '/wallet/status' && method === 'POST') {
      const body = await readJsonStrict(context.request, 2048);
      const data = await getAdminWalletStatus(context, actor, String(body.targetUserId || ''), { transport });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    if (sub === '/wallet/initialize' && method === 'POST') {
      const body = await readJsonStrict(context.request, 2048);
      return reply(await adminInitializeWallet(context, actor, body, { transport }));
    }
    if (sub === '/wallet/orders' && method === 'GET') {
      const { page, limit } = parsePagination(url.searchParams);
      const data = await listUnifiedOrders(context, actor, {
        product: parseProductFilter(url.searchParams.get('product')), page, limit, transport,
      });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    const orderDetailMatch = /^\/wallet\/orders\/([^/]+)$/u.exec(sub);
    if (orderDetailMatch && method === 'GET') {
      const orderId = decodeURIComponent(orderDetailMatch[1]);
      const dsRes = await signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
        action: 'recharge_order_detail', orderId, actorSubject: actor.id, requestId: rid,
      }, { transport });
      await recheckTask74Admin(db, actor);
      if (!dsRes.ok) throw new Task74Error(dsRes.error || 'order_not_found', '订单详情查询失败', dsRes.status || 404);
      return reply(dsRes);
    }
    if (sub === '/wallet/orders/review' && method === 'POST') {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await reviewDsRechargeOrder(context, actor, body, { transport }));
    }
    if (sub === '/wallet/ledger' && method === 'GET') {
      const { page, limit } = parsePagination(url.searchParams);
      const data = await listUnifiedLedger(context, actor, {
        page, limit, subject: url.searchParams.get('subject') || '', transport,
      });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    if (sub === '/wallet/reconciliation' && method === 'GET') {
      const data = await getUnifiedReconciliation(context, actor, { transport });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    if (sub === '/wallet/reconciliation/resolve' && method === 'POST') {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await resolveReconciliationItem(context, actor, body, { transport }));
    }
    if (sub === '/wallet/adjustments/pending' && method === 'GET') {
      const { page, limit } = parsePagination(url.searchParams, 50);
      return reply(await listPendingWalletAdjustments(db, { page, limit }));
    }
    if (sub === '/wallet/adjustments/preview' && method === 'POST') {
      const body = await readJsonStrict(context.request, 8192);
      return reply(await previewWalletAdjustment(context, actor, body, { transport }));
    }
    if (sub === '/wallet/adjustments' && method === 'POST') {
      const body = await readJsonStrict(context.request, 8192);
      return reply(await executeWalletAdjustment(context, actor, body, { transport }));
    }
    if (sub === '/wallet/adjustments' && method === 'GET') {
      const { page, limit } = parsePagination(url.searchParams);
      const { results } = await db.prepare(
        'SELECT * FROM task74_wallet_adjustments ORDER BY created_at DESC LIMIT ?1 OFFSET ?2',
      ).bind(limit, (page - 1) * limit).all();
      return reply({ page, limit, adjustments: results });
    }
    const reconcileMatch = /^\/wallet\/adjustments\/([^/]+)\/reconcile$/u.exec(sub);
    if (reconcileMatch && method === 'POST') {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await reconcileWalletAdjustment(context, actor, decodeURIComponent(reconcileMatch[1]), body, { transport }));
    }
    const revMatch = /^\/wallet\/adjustments\/([^/]+)\/reverse$/u.exec(sub);
    if (revMatch && method === 'POST') {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await reverseWalletAdjustment(context, actor, decodeURIComponent(revMatch[1]), body, { transport }));
    }
    const adjDetailMatch = /^\/wallet\/adjustments\/([^/]+)$/u.exec(sub);
    if (adjDetailMatch && method === 'GET') {
      const data = await getWalletAdjustmentStatus(context, actor, decodeURIComponent(adjDetailMatch[1]), { transport });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }

    // 4. Dynamic Commercial Config System
    if (sub === '/config' && method === 'GET') {
      return reply(await listConfigVersions(db));
    }
    if (sub === '/config/drafts' && method === 'POST') {
      const body = await readJsonStrict(context.request, 32768);
      return reply(await createOrUpdateConfigDraft(db, actor, body, rid));
    }
    const cfgPreviewMatch = /^\/config\/drafts\/([^/]+)\/preview$/u.exec(sub);
    if (cfgPreviewMatch && method === 'POST') {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await previewConfigPublish(context, actor, decodeURIComponent(cfgPreviewMatch[1]), body.effectiveAt || ''));
    }
    if (sub === '/config/publish' && method === 'POST') {
      const body = await readJsonStrict(context.request, 8192);
      return reply(await publishConfigDraft(context, actor, body, { transport }));
    }
    if (sub === '/config/apply-scheduled' && method === 'POST') {
      return reply(await applyDueScheduledConfigs(context.env, { transport }));
    }
    if (sub === '/config/rollback' && method === 'POST') {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await rollbackConfigVersion(context, actor, body, { transport }));
    }

    // 5. User-Authorized Temporary Support Access
    if (sub === '/support-access' && method === 'GET') {
      return reply(await listAdminSupportGrants(db, {
        userId: url.searchParams.get('userId') || null,
        status: url.searchParams.get('status') || 'all',
      }));
    }
    if (sub === '/support-access/request' && method === 'POST') {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await requestSupportGrant(context, actor, body));
    }
    const supInspectMatch = /^\/support-access\/([^/]+)\/inspect$/u.exec(sub);
    if (supInspectMatch && method === 'POST') {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await inspectWithSupportGrant(context, actor, decodeURIComponent(supInspectMatch[1]), body, { transport }));
    }
    const supRevokeMatch = /^\/support-access\/([^/]+)\/revoke$/u.exec(sub);
    if (supRevokeMatch && method === 'POST') {
      const body = await readJsonStrict(context.request, 2048);
      return reply(await revokeSupportGrant(db, actor, decodeURIComponent(supRevokeMatch[1]), { reason: body.reason, requestId: rid }));
    }

    // 6. Complete Business Analytics & Operating Expenses
    if (sub === '/finance/analytics' && method === 'GET') {
      const data = await buildFinanceAnalytics(context, actor, {
        days: url.searchParams.get('days'),
        from: url.searchParams.get('from') || '',
        to: url.searchParams.get('to') || '',
        transport,
      });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    if (sub === '/finance/export' && method === 'GET') {
      const exp = await exportFinanceReport(context, actor, {
        format: url.searchParams.get('format') || 'json',
        granularity: url.searchParams.get('granularity') || 'summary',
        days: url.searchParams.get('days'),
        from: url.searchParams.get('from') || '',
        to: url.searchParams.get('to') || '',
        transport,
      });
      await recheckTask74Admin(db, actor);
      return new Response(exp.body, {
        status: 200,
        headers: {
          'Content-Type': exp.contentType,
          'Content-Disposition': `attachment; filename="${exp.filename}"`,
          'Cache-Control': 'private, no-store',
          'X-Request-Id': rid,
        },
      });
    }
    if (sub === '/finance/expenses' && method === 'GET') {
      return reply(await listOperatingExpenses(db, { status: url.searchParams.get('status') || 'all' }));
    }
    if (sub === '/finance/expenses' && method === 'POST') {
      const body = await readJsonStrict(context.request, 8192);
      return reply(await createOperatingExpense(context, actor, body));
    }
    const expArchiveMatch = /^\/finance\/expenses\/([^/]+)\/archive$/u.exec(sub);
    if (expArchiveMatch && method === 'POST') {
      const body = await readJsonStrict(context.request, 2048);
      return reply(await archiveOperatingExpense(context, actor, decodeURIComponent(expArchiveMatch[1]), body.reason));
    }
    const expUpdateMatch = /^\/finance\/expenses\/([^/]+)$/u.exec(sub);
    if (expUpdateMatch && (method === 'PATCH' || method === 'PUT')) {
      const body = await readJsonStrict(context.request, 8192);
      return reply(await updateOperatingExpense(context, actor, decodeURIComponent(expUpdateMatch[1]), body));
    }

    // 7. AI, Storage, Growth, Public Moderation & Ops
    if (sub === '/ai/overview' && method === 'GET') {
      const data = await getUnifiedAiOverview(context, actor, { days: url.searchParams.get('days'), transport });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    if (sub === '/ai/models/policy' && method === 'POST') {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await updateModelPolicy(context, actor, body, { transport }));
    }
    if (sub === '/storage/overview' && method === 'GET') {
      const data = await getUnifiedStorageOverview(context, actor, { transport });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    const storageSubjMatch = /^\/storage\/subjects\/([^/]+)$/u.exec(sub);
    if (storageSubjMatch && method === 'GET') {
      const data = await getUnifiedStorageSubject(context, actor, decodeURIComponent(storageSubjMatch[1]), { transport });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    if (sub === '/storage/actions' && method === 'POST') {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await performStorageAction(context, actor, body));
    }
    if (sub === '/growth/overview' && method === 'GET') {
      const data = await getUnifiedGrowthOverview(context, actor, { days: url.searchParams.get('days'), transport });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    if (sub === '/moderation/queue' && method === 'GET') {
      const { page, limit } = parsePagination(url.searchParams);
      const data = await getUnifiedModerationQueue(context, actor, {
        status: url.searchParams.get('status') || 'open', page, limit, transport,
      });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }
    if (sub === '/moderation/action' && method === 'POST') {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await actOnModerationReport(context, actor, body, { transport }));
    }
    if (sub === '/ops/overview' && method === 'GET') {
      const data = await getUnifiedOpsOverview(context, actor, { transport });
      await recheckTask74Admin(db, actor);
      return reply(data);
    }

    // 8. Alert Center
    if (sub === '/alerts' && method === 'GET') {
      const { page, limit } = parsePagination(url.searchParams);
      const result = await listAlerts(db, {
        status: url.searchParams.get('status') || 'all',
        severity: url.searchParams.get('severity') || 'all',
        page, limit,
      });
      return reply({...result, providers: {
        telegram: Boolean(context.env.TASK44_TELEGRAM_BOT_TOKEN),
        email: Boolean(emailSender || alertEmailAvailable(context.env)),
      }});
    }
    if (sub === '/alerts/channels' && method === 'GET') {
      return reply({ channels: await getAlertChannelConfigs(db) });
    }
    const alertChanMatch = /^\/alerts\/channels\/([^/]+)$/u.exec(sub);
    if (alertChanMatch && (method === 'PUT' || method === 'POST')) {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await updateAlertChannelConfig(context, actor, alertChanMatch[1], body));
    }
    if (sub === '/alerts/evaluate' && method === 'POST') {
      return reply(await evaluateTask74Alerts(context.env, { transport, emailSender, actor }));
    }
    if (sub === '/alerts/deliveries/retry' && method === 'POST') {
      const body = await readJsonStrict(context.request, 2048);
      return reply(await retryAlertDeliveries(context, actor, { eventId: body.eventId || null, transport, emailSender }));
    }
    const alertActMatch = /^\/alerts\/([^/]+)\/action$/u.exec(sub);
    if (alertActMatch && method === 'POST') {
      const body = await readJsonStrict(context.request, 4096);
      return reply(await performAlertAction(context, actor, decodeURIComponent(alertActMatch[1]), body, { transport, emailSender }));
    }

    // 9. Audit Chain Read & Tamper Verification
    if (sub === '/audit' && method === 'GET') {
      const { page, limit } = parsePagination(url.searchParams);
      const domain = url.searchParams.get('domain') || null;
      const { results } = await db.prepare(`
        SELECT seq,id,prev_hash AS prevHash,entry_hash AS entryHash,actor_user_id AS actorUserId,
          actor_username AS actorUsername,actor_role AS actorRole,domain,action,
          target_type AS targetType,target_id AS targetId,success,reason,
          payload_json AS payloadJson,request_id AS requestId,created_at AS createdAt
        FROM task74_audit_chain
        WHERE (?1 IS NULL OR domain=?1)
        ORDER BY seq DESC LIMIT ?2 OFFSET ?3`).bind(domain, limit, (page - 1) * limit).all();
      return reply({ page, limit, entries: results.map(r => ({ ...r, success: Boolean(r.success), payload: JSON.parse(r.payloadJson || '{}') })) });
    }
    if (sub === '/audit/verify' && method === 'GET') {
      return reply(await verifyTask74AuditChain(db));
    }
    if (sub === '/audit/ds' && method === 'GET') {
      const { page, limit } = parsePagination(url.searchParams);
      const dsRes = await signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
        action: 'audit_list', page, limit, actorSubject: actor.id, requestId: rid,
      }, { transport });
      await recheckTask74Admin(db, actor);
      return reply({
        page, limit,
        dsStatus: dsRes.ok ? 'available' : 'unavailable',
        entries: dsRes.ok ? (dsRes.entries || []) : null,
      });
    }

    return apiError('not_found', 'Task74 管理接口不存在', 404, rid);
  } catch (error) {
    if (error instanceof Task74Error) {
      return apiError(error.code, error.message, error.status, rid, {
        retryable: error.retryable,
        details: error.details,
      });
    }
    return apiError('task74_internal_error', '运营后台服务暂不可用', 503, rid, { retryable: true });
  }
}
