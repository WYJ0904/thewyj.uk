import { walletStatement } from './task68-wallet.mjs';
import { resourceBilling } from './task69-billing.mjs';
import { inviteAction, inviteHistory, inviteSummary, trySettleInvites } from "./task77-invites.mjs";
import { subscriptions, changeRenewal, purchase, walletEnabled } from "./task67-commerce.mjs";
import { issueCode, listCodes, previewGift, redeem, revokeCode } from "./task67-codes.mjs";
import { logServerError } from "./server-log.mjs";
import { jsonReader, methodNotAllowed, methodsByPath, requestId, response, routeRateLimit } from "./server-http.mjs";
import {
  apiError,
  classifyCloudError,
  featureFlags,
} from "./cloudflare-foundation.mjs";
import { routeAccount, resolveTask12Account } from "./task12-auth.mjs";
import { recordMeteredUsage } from "./task32-service.mjs";
import { importTask13Batch, task13ImportCounts } from "./task13-import.mjs";
import {
  TASK13_SCHEMA_VERSION,
  Task13Error,
  requireAllowedFields,
} from "./task13-model.mjs";
import {
  adminManageMembership,
  adminRefundPaymentOrder,
  adminSetEntitlementOverride,
  cancelPaymentOrder,
  confirmPaymentOrder,
  createPaymentOrder,
  ensureTask13Schema,
  inspectMembershipConsistency,
  listAdminPaymentOrders,
  listMembershipPlans,
  listUserPaymentOrders,
  paymentQrAsset,
  processPaymentOrder,
  publicPaymentMethods,
} from "./task13-service.mjs";
import { notifyAutomaticBusinessEmail } from "./email-service.mjs";
import { emitSystemNotification, formatEventTimeLabel } from "./task34-notifications.mjs";

async function fireTask13AutoEmail(context, options) {
  try {
    await notifyAutomaticBusinessEmail(context, options);
  } catch {
    // non-blocking transactional notification
  }
}

const ROUTES = new Map([
  ["GET /api/account/wallet/bills", { mode:"read", auth:"user", limit:30, window:60 }],
  ["GET /api/account/wallet", { mode:"read", auth:"user", limit:60, window:60 }],
  ["POST /api/account/wallet/policy", { mode:"write", auth:"user", limit:12, window:60, body:512 }],
  ["GET /api/membership/invitation", { mode: "read", auth: "user", limit: 30, window: 60 }],
  ["POST /api/membership/invitation", { mode: "write", auth: "user", limit: 6, window: 60, body: 512 }],
  ["POST /api/membership/purchase", { mode: "write", auth: "user", limit: 10, window: 60, body: 2048 }],
  ["POST /api/membership/renewal", { mode: "write", auth: "user", limit: 20, window: 60, body: 2048 }],
  ["POST /api/membership/gift-preview", { mode: "write", auth: "user", limit: 6, window: 60, body: 2048 }],
  ["POST /api/membership/redeem", { mode: "write", auth: "user", limit: 6, window: 60, body: 2048 }],
  ["GET /api/admin/membership/codes", { mode: "read", auth: "admin", limit: 30, window: 60 }],
  ["POST /api/admin/membership/issue", { mode: "write", auth: "admin", limit: 20, window: 60, body: 2048 }],
  ["POST /api/admin/membership/revoke", { mode: "write", auth: "admin", limit: 20, window: 60, body: 2048 }],
  ["GET /api/membership/plans", { mode: "read", auth: "public", limit: 120, window: 60 }],
  ["GET /api/recharge/mine", { mode: "read", auth: "user", limit: 120, window: 60 }],
  ["GET /api/recharge/qr", { mode: "read", auth: "user", limit: 60, window: 60 }],
  ["POST /api/recharge/request", { mode: "write", auth: "user", limit: 10, window: 60, body: 4 * 1024 }],
  ["POST /api/recharge/confirm", { mode: "write", auth: "user", limit: 20, window: 60, body: 2 * 1024 }],
  ["POST /api/recharge/cancel", { mode: "write", auth: "user", limit: 20, window: 60, body: 2 * 1024 }],
  ["GET /api/admin/recharge", { mode: "read", auth: "admin", limit: 120, window: 60 }],
  ["POST /api/admin/recharge/process", { mode: "write", auth: "admin", limit: 60, window: 60, body: 4 * 1024 }],
  ["POST /api/admin/recharge/refund", { mode: "write", auth: "admin", limit: 30, window: 60, body: 4 * 1024 }],
  ["GET /api/admin/membership/consistency", { mode: "read", auth: "admin", limit: 60, window: 60 }],
  ["POST /api/admin/membership/manage", { mode: "write", auth: "admin", limit: 60, window: 60, body: 8 * 1024 }],
  ["POST /api/admin/membership", { mode: "write", auth: "admin", limit: 60, window: 60, body: 4 * 1024 }],
  ["POST /api/admin/entitlement", { mode: "write", auth: "admin", limit: 60, window: 60, body: 4 * 1024 }],
  ["POST /api/admin/task13/import", { mode: "import", auth: "owner", limit: 10, window: 60, body: 512 * 1024 }],
  ["GET /api/admin/task13/import/status", { mode: "import", auth: "owner", limit: 30, window: 60 }],
]);

const METHODS_BY_PATH = methodsByPath(ROUTES);

const readJson = jsonReader(Task13Error, { objectOnly: true, skipWithoutLimit: true });

async function authenticate(context, requirement) {
  if (requirement === "public") return null;
  const result = await resolveTask12Account(context);
  return routeAccount(result, requirement, context);
}

function legacyMembershipInput(payload) {
  const membership = String(payload.membership || "free").trim();
  const map = Object.freeze({
    free: { action: "cancel_all", plan_code: "trial_single_language" },
    trial_single_language: { action: "grant", plan_code: "trial_single_language" },
    monthly: { action: "grant", plan_code: "legacy_all_monthly" },
    lifetime: { action: "grant", plan_code: "legacy_all_lifetime" },
  });
  const selected = map[membership];
  if (!selected) throw new Task13Error("会员等级无效", 400, "membership_invalid");
  return {
    ...selected,
    user_id: payload.user_id,
    membership_start: payload.membership_start,
    membership_expires: payload.membership_expires,
    trial_language: payload.trial_language,
    note: "兼容旧管理员会员接口",
    allow_compatible: true,
  };
}

async function executeRoute(context, descriptor, account) {
  const url = new URL(context.request.url);
  const path = url.pathname;
  const method = context.request.method.toUpperCase();
  const db = context.env.WYJ_DB;
  if (method === "GET") {
    if (path === "/api/account/wallet/bills") {
      const locale = url.searchParams.get('lang') || 'zh';
      if(!['zh','en','ja'].includes(locale)||[...url.searchParams.keys()].some(k=>k!=='lang'))
        throw new Task13Error('查询参数无效',400,'invalid_request');
      const records=await resourceBilling({db,env:context.env},account.id,'aeris').history(locale);
      return response({ok:true,records},200,context,{'Cache-Control':'private, no-store'});
    }
    if (path === "/api/account/wallet") {
      const aerisEligible = !account.banned && !account.deleted;
      const [statement,policy]=await Promise.all([
        aerisEligible
          ? walletStatement(context.env,account.id,url.searchParams,{autoInit:true})
          : Promise.resolve({
              ok:false,
              error:'FORBIDDEN',
              errorCode:account.deleted?'ACCOUNT_DELETED':'ACCOUNT_SUSPENDED',
              walletEligible:false,
              walletInitialized:false,
              sharedSubjectStatus:account.deleted?'deleted':'suspended',
            }),
        resourceBilling({db,env:context.env},account.id,'aeris').policy(),
      ]);
      if (statement.error==='INVALID') throw new Task13Error('查询参数无效',400,'invalid_request');
      const walletEligible = statement.ok ? (statement.walletEligible ?? true) : (statement.walletEligible ?? (statement.error==='FORBIDDEN'?false:aerisEligible));
      const walletInitialized = statement.ok ? (statement.walletInitialized ?? true) : Boolean(statement.walletInitialized);
      const sharedSubjectStatus = statement.ok
        ? (statement.sharedSubjectStatus ?? 'active')
        : (statement.sharedSubjectStatus ?? (statement.error==='FORBIDDEN'?'ineligible':'unavailable'));
      const errorCode = statement.ok ? null : (statement.errorCode ?? statement.error ?? 'UNAVAILABLE');
      return response({ok:true,statement:statement.ok?statement:null,
        status:statement.ok?'available':statement.error==='FORBIDDEN'?'access_required':'unavailable',
        walletEligible,walletInitialized,sharedSubjectStatus,errorCode,policy},
        200,context,{'Cache-Control':'private, no-store'});
    }
    if (path === "/api/membership/invitation") {
      const history = await inviteHistory(db, account, context.env, url.searchParams);
      return response({ ok: true, history }, 200, context);
    }
    if (path === "/api/membership/plans") {
      return response({ ok: true, plans: await listMembershipPlans(db), payment_methods: publicPaymentMethods(), wallet_enabled: walletEnabled(context.env) }, 200, context);
    }
    if (path === "/api/recharge/mine") {
      const [requests, cycles] = await Promise.all([listUserPaymentOrders(db, account), subscriptions(db, account)]);
      const invitation = await inviteSummary(db, account, context.env);
      return response({ ok: true, requests, ...cycles, invitation }, 200, context);
    }
    if (path === "/api/admin/membership/codes") {
      return response({ ok: true, codes: await listCodes(db, account) }, 200, context);
    }
    if (path === "/api/recharge/qr") {
      const requestIdValue = url.searchParams.get("request_id") || "";
      const asset = await paymentQrAsset(db, context.env.WYJ_STORAGE, account, requestIdValue);
      recordMeteredUsage(db, {
        serviceKey: "r2_ops",
        modelOrOp: "class_b_get",
        callCount: 2,
        bytesTotal: asset.bytes.byteLength,
      }, { waitUntil: context.waitUntil?.bind(context) }).catch(() => {});
      const headers = new Headers({
        "Content-Type": "image/png",
        "Cache-Control": "private, no-store",
        "Content-Length": String(asset.bytes.byteLength),
        "X-Content-Type-Options": "nosniff",
      });
      if (asset.etag) headers.set("ETag", asset.etag);
      return new Response(asset.bytes, { status: 200, headers });
    }
    if (path === "/api/admin/recharge") {
      return response({ ok: true, requests: await listAdminPaymentOrders(db) }, 200, context);
    }
    if (path === "/api/admin/membership/consistency") {
      const targetUserId = String(url.searchParams.get("user_id") || "").trim();
      return response({
        ok: true,
        ...(await inspectMembershipConsistency(db, { userId: targetUserId })),
      }, 200, context);
    }
    if (path === "/api/admin/task13/import/status") {
      return response({
        ok: true,
        schema_version: TASK13_SCHEMA_VERSION,
        counts: await task13ImportCounts(db),
      }, 200, context);
    }
  }

  const payload = await readJson(context.request, descriptor.body);
  if (path === "/api/account/wallet/policy") {
    requireAllowedFields(payload,new Set(['automatic','limitMicros','revision']));
    try {
      const policy=await resourceBilling({db,env:context.env},account.id,'aeris').setPolicy(payload);
      return response({ok:true,policy},200,context,{'Cache-Control':'private, no-store'});
    } catch (error) {
      if(error.message==='POLICY_CHANGED')throw new Task13Error('消费设置已更新，请刷新后重试',409,'policy_changed');
      if(error.message==='BILLING_INVALID')throw new Task13Error('消费上限无效',400,'invalid_limit');
      throw error;
    }
  }
  if (path === "/api/membership/invitation") {
    requireAllowedFields(payload, new Set(["action", "code"]));
    return response({ ok: true, ...await inviteAction(db, account, context.env, payload) }, 200, context);
  }
  if (path === "/api/membership/purchase") {
    requireAllowedFields(payload, new Set(["plan", "trial_language", "key", "auto_renew", "expected_cents"]));
    return response({ ok: true, ...await purchase(db, context.env, account, payload) }, 200, context);
  }
  if (path === "/api/membership/renewal") {
    requireAllowedFields(payload, new Set(["membership_id", "enabled"]));
    return response({ ok: true, ...await changeRenewal(db, account, payload) }, 200, context);
  }
  if (path === "/api/membership/gift-preview") {
    requireAllowedFields(payload, new Set(["code"]));
    return response({ ok: true, ...await previewGift(db, account, payload.code) }, 200, context);
  }
  if (path === "/api/membership/redeem") {
    requireAllowedFields(payload, new Set(["code"]));
    return response({ ok: true, ...await redeem(db, account, payload.code) }, 200, context);
  }
  if (path === "/api/admin/membership/issue") {
    requireAllowedFields(payload, new Set(["plan", "trial_language", "days", "valid_days", "max_uses", "user_id"]));
    return response({ ok: true, ...await issueCode(db, account, payload) }, 201, context);
  }
  if (path === "/api/admin/membership/revoke") {
    requireAllowedFields(payload, new Set(["id"]));
    await revokeCode(db, account, payload.id);
    return response({ ok: true }, 200, context);
  }
  if (path === "/api/recharge/request") {
    requireAllowedFields(payload, new Set(["plan", "payment_method", "trial_language", "auto_renew"]));
    const result = await createPaymentOrder(db, account, payload, context.env);
    return response({ ok: true, ...result }, result.created ? 201 : 200, context);
  }
  if (path === "/api/recharge/confirm") {
    requireAllowedFields(payload, new Set(["request_id"]));
    return response({ ok: true, request: await confirmPaymentOrder(db, account, payload.request_id) }, 200, context);
  }
  if (path === "/api/recharge/cancel") {
    requireAllowedFields(payload, new Set(["request_id"]));
    return response({ ok: true, request: await cancelPaymentOrder(db, account, payload.request_id) }, 200, context);
  }
  if (path === "/api/admin/recharge/process") {
    requireAllowedFields(payload, new Set(["request_id", "action", "admin_note"]));
    const status = await processPaymentOrder(db, account, payload.request_id, payload.action, payload.admin_note, context.env);
    try {
      const orderRow = await db
        .prepare("SELECT id, user_id, plan_code, plan_name_snapshot, order_number FROM task13_payment_orders WHERE id = ? LIMIT 1")
        .bind(payload.request_id)
        .first();
      if (orderRow?.user_id) {
        const planLabel = orderRow.plan_name_snapshot || orderRow.plan_code || "会员方案";
        const orderLabel = orderRow.order_number || orderRow.id;
        if (status === "approved") {
          const priorApproved = await db
            .prepare("SELECT COUNT(*) AS cnt FROM task13_payment_orders WHERE user_id = ?1 AND status = 'approved' AND id != ?2")
            .bind(orderRow.user_id, orderRow.id)
            .first();
          const isRenewal = Number(priorApproved?.cnt || 0) > 0;
          await emitSystemNotification(context, {
            userId: orderRow.user_id,
            sourceEvent: isRenewal ? "membership_renewed" : "membership_activated",
            template: { id:isRenewal?'renewed':'activated', order:orderLabel, plan:planLabel },
            eventKey: `payment-approved:${orderRow.id}`,
            title: isRenewal ? `会员续费成功：${planLabel}` : `会员开通成功：${planLabel}`,
            body: `您的订单 ${orderLabel}（${planLabel}）已于 ${formatEventTimeLabel()} 核对通过，对应会员权益已即时生效。`,
          });
        } else if (status === "rejected") {
          await emitSystemNotification(context, {
            userId: orderRow.user_id,
            sourceEvent: "payment_order_rejected",
            template: { id:'rejected', order:orderLabel, plan:planLabel },
            eventKey: `payment-rejected:${orderRow.id}`,
            title: `充值订单未通过核对：${orderLabel}`,
            body: `您的订单 ${orderLabel}（${planLabel}）未能通过付款核对（${formatEventTimeLabel()}）。如有疑问请查看订单状态或联系客服。`,
          });
        }
        const uRow = await db.prepare("SELECT username FROM task12_users WHERE id = ? LIMIT 1").bind(orderRow.user_id).first();
        await fireTask13AutoEmail(context, {
          kind: "order_status_notice",
          userId: orderRow.user_id,
          username: uRow?.username,
          actorUserId: account.id,
          triggerSource: "admin_recharge_process",
          billingTemplate: status === "approved" || status === "rejected" ? {
            id:status === "approved" ? 'processed' : 'rejected', order:orderLabel, plan:orderRow.plan_code || planLabel,
          } : null,
          orderId: orderRow.order_number || orderRow.id,
          statusLabel: String(status || payload.action || "updated"),
          detail: `您的订单 ${orderRow.order_number || orderRow.id}（${orderRow.plan_code || "会员方案"}）已处理，当前状态：${status || payload.action}。`,
        });
      }
    } catch {
      // non-blocking
    }
    return response({ ok: true, status }, 200, context);
  }
  if (path === "/api/admin/recharge/refund") {
    requireAllowedFields(payload, new Set(["request_id", "reason", "note"]));
    const result = await adminRefundPaymentOrder(db, account, payload);
    await trySettleInvites(context.env);
    try {
      await emitSystemNotification(context, {
        userId: result.user.id,
        sourceEvent: "membership_refunded",
        template: { id:'refunded', order:result.order?.order_number || payload.request_id },
        eventKey: `payment-refund:${result.refund_id}`,
        title: `订单已登记退款：${result.order?.order_number || payload.request_id}`,
        body: `您的订单 ${result.order?.order_number || payload.request_id} 已于 ${formatEventTimeLabel()} 完成退款登记并收回对应会员权益。`,
      });
      await fireTask13AutoEmail(context, {
        kind: "order_status_notice",
        userId: result.user.id,
        username: result.user.username,
        actorUserId: account.id,
        triggerSource: "admin_recharge_refund",
        billingTemplate: { id:'refund_mail', order:result.order?.order_number || payload.request_id },
        orderId: result.order?.order_number || payload.request_id,
        statusLabel: "已退款并收回对应会员权益",
        detail: `您的订单 ${result.order?.order_number || payload.request_id} 已登记退款并收回对应会员时长，如有疑问请联系管理员。`,
      });
    } catch {
      // non-blocking
    }
    return response({ ok: true, ...result }, 200, context);
  }
  if (path === "/api/admin/membership/manage") {
    requireAllowedFields(payload, new Set([
      "user_id", "action", "plan_code", "membership_start", "membership_expires",
      "note", "preserve_japanese", "trial_language",
    ]));
    const updatedUser = await adminManageMembership(db, account, payload);
    const act = String(payload.action || "").toLowerCase();
    const isCancel = act === "cancel" || act === "cancel_all";
    const isExtend = act === "extend";
    await emitSystemNotification(context, {
      userId: updatedUser.id,
      sourceEvent: isCancel ? "membership_revoked" : isExtend ? "membership_renewed" : "membership_activated",
      template: { id:'membership', action:act, plan:updatedUser.membership_summary?.label || updatedUser.membership },
      eventKey: `admin-membership:${updatedUser.id}:${act}:${requestId(context) || crypto.randomUUID()}`,
      title: isCancel ? "会员权益已变更或取消" : isExtend ? "会员有效期已延长" : "管理员已为您开通会员权益",
      body: `您的会员状态已于 ${formatEventTimeLabel()} 更新（操作：${act}，当前方案：${updatedUser.membership_summary?.label || updatedUser.membership || "已更新"}）。`,
    }).catch(() => {});
    await fireTask13AutoEmail(context, {
      kind: "membership_change_notice",
      userId: updatedUser.id,
      username: updatedUser.username,
      actorUserId: account.id,
      triggerSource: "admin_membership_manage",
      billingTemplate: { id:"membership", action:act, plan:updatedUser.membership_summary?.label || updatedUser.membership },
      statusLabel: updatedUser.membership?.label || payload.action || "updated",
      detail: `您的会员权益已由管理员更新（操作：${payload.action || "manage"}，当前方案：${updatedUser.membership?.label || "已更新"}）。`,
    });
    return response({ ok: true, user: updatedUser }, 200, context);
  }
  if (path === "/api/admin/membership") {
    requireAllowedFields(payload, new Set([
      "user_id", "membership", "membership_start", "membership_expires", "trial_language",
    ]));
    const updatedUser = await adminManageMembership(db, account, legacyMembershipInput(payload));
    const isCancel = String(payload.membership || "") === "free";
    await emitSystemNotification(context, {
      userId: updatedUser.id,
      sourceEvent: isCancel ? "membership_revoked" : "membership_activated",
      template: { id:isCancel?'cancelled':'level', plan:updatedUser.membership_summary?.label || payload.membership },
      eventKey: `admin-membership-legacy:${updatedUser.id}:${payload.membership}:${requestId(context) || crypto.randomUUID()}`,
      title: isCancel ? "会员权益已取消" : "会员等级已更新",
      body: `您的会员状态已于 ${formatEventTimeLabel()} 更新为「${updatedUser.membership_summary?.label || payload.membership}」。`,
    }).catch(() => {});
    await fireTask13AutoEmail(context, {
      kind: "membership_change_notice",
      userId: updatedUser.id,
      username: updatedUser.username,
      actorUserId: account.id,
      triggerSource: "admin_membership_legacy",
      billingTemplate: { id:isCancel?"cancelled":"level", plan:updatedUser.membership_summary?.label || payload.membership },
      statusLabel: updatedUser.membership?.label || payload.membership || "updated",
      detail: `您的会员等级与有效期已更新（当前状态：${updatedUser.membership?.label || payload.membership}）。`,
    });
    return response({
      ok: true,
      user: updatedUser,
    }, 200, context);
  }
  if (path === "/api/admin/entitlement") {
    requireAllowedFields(payload, new Set(["user_id", "entitlement", "allowed", "note"]));
    const updatedUser = await adminSetEntitlementOverride(db, account, payload);
    await emitSystemNotification(context, {
      userId: updatedUser.id,
      sourceEvent: "entitlement_updated",
      template: { id:'rights', feature:payload.entitlement, allowed:payload.allowed },
      eventKey: `entitlement-override:${updatedUser.id}:${payload.entitlement}:${requestId(context) || crypto.randomUUID()}`,
      title: payload.allowed === false ? "部分功能权益已收回" : "功能权益配置已更新",
      body: `您的功能权益「${payload.entitlement}」已于 ${formatEventTimeLabel()} 调整为「${payload.allowed === false ? "已禁用" : payload.allowed === true ? "已授权" : "恢复方案默认"}」。`,
    }).catch(() => {});
    return response({ ok: true, user: updatedUser }, 200, context);
  }
  if (path === "/api/admin/task13/import") {
    return response({ ok: true, ...await importTask13Batch(db, account, payload) }, 200, context);
  }
  throw new Task13Error("会员与支付接口不存在", 404, "task13_route_not_found");
}

function featureEnabled(descriptor, flags) {
  if (descriptor.mode === "read") return flags.task13CloudReads;
  if (descriptor.mode === "write") return flags.task13CloudWrites && flags.task13PaymentPrimary;
  return flags.task13Import;
}

function cloudFailure(error, context) {
  const classification = classifyCloudError(error);
  const message = classification === "quota_exhausted"
    ? "云端免费额度暂时不可用，请稍后重试"
    : "云端会员与支付服务暂时不可用，请稍后重试";
  return apiError(`task13_${classification}`, message, 503, requestId(context), { retryable: true });
}

function productionImportAllowed(context, flags) {
  if (String(context.env?.WYJ_ENVIRONMENT || "").toLowerCase() !== "production") return true;
  return flags.task13ProductionImport
    && context.request.headers.get("X-WYJ-Task13-Production-Confirm") === "TASK13-PRODUCTION-MEMBERSHIP-PAYMENT-MIGRATION";
}

export async function handleTask13Request(context) {
  const url = new URL(context.request.url);
  const method = context.request.method.toUpperCase();
  const descriptor = ROUTES.get(`${method} ${url.pathname}`);
  if (!descriptor) {
    const allowed = METHODS_BY_PATH.get(url.pathname);
    if (!allowed) return null;
    return methodNotAllowed(allowed, requestId(context));
  }
  const flags = featureFlags(context.env);
  if (!featureEnabled(descriptor, flags)) {
    const code = descriptor.mode === "import" ? "task13_import_disabled" : "task13_cloud_not_enabled";
    return apiError(code, "云端会员与支付服务当前未启用", 503, requestId(context), { retryable: false });
  }
  if (descriptor.mode === "import" && !productionImportAllowed(context, flags)) {
    return apiError(
      "task13_production_import_confirmation_required",
      "Production 会员与支付导入需要单独启用并明确确认",
      403,
      requestId(context),
    );
  }

  try {
    if (!await ensureTask13Schema(context.env.WYJ_DB)) {
      throw new Task13Error("云端会员与支付数据结构尚未就绪", 503, "task13_schema_not_ready", true);
    }
    const account = await authenticate(context, descriptor.auth);
    if (account instanceof Response) return account;
    const rate = await routeRateLimit(context, flags, descriptor, {
      scope: `${method}:${url.pathname}`,
      subject: account?.id || undefined,
    });
    if (!rate.allowed) {
      return apiError("task13_rate_limited", "会员与支付操作过于频繁，请稍后再试", 429, requestId(context), {
        retryable: true,
        headers: { "Retry-After": String(rate.retryAfter || 60) },
      });
    }
    return await executeRoute(context, descriptor, account);
  } catch (error) {
    if (error instanceof Task13Error) {
      return apiError(error.code, error.message, error.status, requestId(context), {
        retryable: error.retryable,
        details: {
          ...(error.committed ? { committed: true } : {}),
          ...(error.messageParams ? { message_params: error.messageParams } : {}),
        },
      });
    }
    logServerError("task13_cloud_error", error, { requestId: requestId(context), route: url.pathname });
    return cloudFailure(error, context);
  }
}

export const __testing = {
  METHODS_BY_PATH,
  ROUTES,
  featureEnabled,
  legacyMembershipInput,
  readJson,
};
