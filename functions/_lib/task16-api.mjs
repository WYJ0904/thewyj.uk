import { canScan, getReceiptScanStatus, recoverReceiptScan, scan, visionStatus } from './task83b.mjs';
import {
  cancelImportBatch,
  classifyBatchWithAi,
  commitImportBatch,
  createImportBatch,
  deleteMerchantRule,
  exportImportBatch,
  getImportBatch,
  getImportCapabilities,
  listImportBatches,
  listMerchantRules,
  patchImportBatchRow,
  suggestMerchantMerges,
  undoImportBatch,
  upsertMerchantRule,
} from './task83b-import.mjs';
import { protectedStorage } from './task72-renewals.mjs';
import { logServerError } from "./server-log.mjs";
import { jsonReader, methodNotAllowed, methodsByPath, requestId, routeRateLimit } from "./server-http.mjs";
import {
  apiError,
  classifyCloudError,
  featureFlags,
  jsonResponse,
} from "./cloudflare-foundation.mjs";
import { authenticationError, resolveTask12Account } from "./task12-auth.mjs";
import { currencyPreferences, referenceRate, transactionReferences } from './finance-fx.mjs';
import { moneyCapability, requireMoneyCapability } from './finance-client-capability.mjs';
import { financeAiRequest } from './finance-ai.mjs';
import { enrichAccountWithTask13 } from "./task13-service.mjs";
import {
  importLegacyFinance,
  rollbackTask16Import,
  task16ImportCounts,
  task16ImportStatus,
} from "./task16-import.mjs";
import {
  TASK16_BUILD,
  TASK16_SCHEMA_VERSION,
  Task16Error,
  requireAllowedFields,
} from "./task16-model.mjs";
import {
  ensureTask16Schema,
  financeBootstrap,
  financeChanges,
  listFinanceTransactions,
  mergeFinanceTransactions,
  requireFinanceAccess,
  splitFinanceTransaction,
  syncFinance,
} from "./task16-service.mjs";

const ROUTES = new Map([
  ['GET /api/finance/ai/config', { mode: 'read', body: 0, limit: 120, window: 60 }],
  ['GET /api/finance/ai/suggestions', { mode: 'read', body: 0, limit: 120, window: 60 }],
  // Privacy withdrawal remains available while ordinary finance writes pause.
  ['POST /api/finance/ai/receipt', { mode:'write', body:720000, limit:6, window:60 }],
  ['GET /api/finance/ai/receipt/status', { mode:'read', body:0, limit:60, window:60 }],
  ['POST /api/finance/ai/receipt/recover', { mode:'write', body:4096, limit:20, window:60 }],
  ['GET /api/finance/imports/capabilities', { mode:'read', body:0, limit:60, window:60 }],
  ['GET /api/finance/imports/batches', { mode:'read', body:0, limit:60, window:60 }],
  ['POST /api/finance/imports/batches', { mode:'write', body:512 * 1024, limit:30, window:60 }],
  ['GET /api/finance/imports/batches/:id', { mode:'read', body:0, limit:120, window:60 }],
  ['PATCH /api/finance/imports/batches/:id/rows/:rowIndex', { mode:'write', body:8192, limit:120, window:60 }],
  ['POST /api/finance/imports/batches/:id/commit', { mode:'write', body:8192, limit:30, window:60 }],
  ['POST /api/finance/imports/batches/:id/cancel', { mode:'write', body:1024, limit:30, window:60 }],
  ['POST /api/finance/imports/batches/:id/undo', { mode:'write', body:4096, limit:30, window:60 }],
  ['POST /api/finance/imports/batches/:id/classify-ai', { mode:'write', body:4096, limit:15, window:60 }],
  ['GET /api/finance/imports/batches/:id/export', { mode:'read', body:0, limit:30, window:60 }],
  ['GET /api/finance/imports/rules', { mode:'read', body:0, limit:60, window:60 }],
  ['POST /api/finance/imports/rules', { mode:'write', body:4096, limit:60, window:60 }],
  ['PATCH /api/finance/imports/rules/:id', { mode:'write', body:4096, limit:60, window:60 }],
  ['DELETE /api/finance/imports/rules/:id', { mode:'write', body:0, limit:60, window:60 }],
  ['GET /api/finance/imports/rules/suggestions', { mode:'read', body:0, limit:60, window:60 }],
  ['POST /api/finance/ai/consent', { mode: 'read', body: 1024, limit: 30, window: 60 }],
  ['POST /api/finance/ai/evidence', { mode: 'write', body: 16 * 1024, limit: 30, window: 60 }],
  ['POST /api/finance/ai/suggest', { mode: 'write', body: 1024, limit: 30, window: 60 }],
  ['GET /api/finance/currencies', { mode: 'read', body: 0, limit: 120, window: 60 }],
  ['POST /api/finance/currencies', { mode: 'write', body: 1024, limit: 30, window: 60 }],
  ['GET /api/finance/fx', { mode: 'read', body: 0, limit: 30, window: 60 }],
  ['GET /api/finance/references', { mode: 'read', body: 0, limit: 120, window: 60 }],
  ["GET /api/finance/bootstrap", { mode: "read", body: 0, limit: 120, window: 60 }],
  ["GET /api/finance/changes", { mode: "read", body: 0, limit: 180, window: 60 }],
  ["GET /api/finance/transactions", { mode: "read", body: 0, limit: 120, window: 60 }],
  ["POST /api/finance/sync", { mode: "write", body: 512 * 1024, limit: 90, window: 60 }],
  ["POST /api/finance/reconcile/merge", { mode: "write", body: 16 * 1024, limit: 30, window: 60 }],
  ["POST /api/finance/reconcile/split", { mode: "write", body: 16 * 1024, limit: 30, window: 60 }],
  ["POST /api/admin/task16/import", { mode: "import", body: 512 * 1024, limit: 10, window: 60, admin: true }],
  ["POST /api/admin/task16/import/rollback", { mode: "import", body: 4 * 1024, limit: 5, window: 60, admin: true }],
  ["GET /api/admin/task16/import/status", { mode: "import", body: 0, limit: 30, window: 60, admin: true }],
]);

const METHODS_BY_PATH = methodsByPath(ROUTES);

function response(payload, status, context, headers = {}) {
  if (context.request.method === 'GET') requireMoneyCapability(context,payload,Task16Error);
  return jsonResponse(payload, status, requestId(context), headers);
}

const readJson = jsonReader(Task16Error, { objectOnly: true });

function featureEnabled(descriptor, flags) {
  if (descriptor.mode === "read") return flags.task16CloudReads;
  if (descriptor.mode === "write") return flags.task16CloudWrites;
  return flags.task16Import;
}

function productionImportAllowed(context, flags) {
  if (String(context.env?.WYJ_ENVIRONMENT || "").toLowerCase() !== "production") return true;
  return flags.task16ProductionImport
    && context.request.headers.get("X-WYJ-Task16-Production-Confirm") === "TASK16-PRODUCTION-FINANCE-MIGRATION";
}

function matchDynamicRoute(method, pathname) {
  let m = /^\/api\/finance\/imports\/batches\/([A-Za-z0-9._:-]{6,80})(?:\/(rows\/(\d+)|commit|cancel|undo|classify-ai|export))?$/.exec(pathname);
  if (m) {
    const [, id, sub = '', rowIndex] = m;
    if (!sub) return method === 'GET' ? { key: 'GET /api/finance/imports/batches/:id', id } : null;
    if (sub.startsWith('rows/')) return method === 'PATCH' ? { key: 'PATCH /api/finance/imports/batches/:id/rows/:rowIndex', id, rowIndex } : null;
    if (sub === 'export') return method === 'GET' ? { key: 'GET /api/finance/imports/batches/:id/export', id } : null;
    if (['commit', 'cancel', 'undo', 'classify-ai'].includes(sub) && method === 'POST') {
      return { key: `POST /api/finance/imports/batches/:id/${sub}`, id, sub };
    }
    return null;
  }
  m = /^\/api\/finance\/imports\/rules\/([A-Za-z0-9._:-]{6,80})$/.exec(pathname);
  if (m && m[1] !== 'suggestions') {
    if (method === 'PATCH') return { key: 'PATCH /api/finance/imports/rules/:id', id: m[1] };
    if (method === 'DELETE') return { key: 'DELETE /api/finance/imports/rules/:id', id: m[1] };
  }
  return null;
}

async function execute(context, path, account, dynamic = null) {
  const db = context.env.WYJ_DB;
  const url = new URL(context.request.url);
  const method = context.request.method.toUpperCase();
  if (path.startsWith('/api/finance/imports/')) {
    if (context.env.TASK83B_IMPORT !== '1') {
      throw new Task16Error('账单导入功能当前未启用', 503, 'import_disabled');
    }
    const isRead = method === 'GET';
    const isAllowProtected = isRead || dynamic?.sub === 'cancel' || dynamic?.sub === 'undo' || method === 'DELETE';
    if (!isAllowProtected && await protectedStorage(context.env, account.id)) {
      throw new Task16Error('容量超限，暂时仅可读取、导出、取消和撤销', 403, 'storage_protected');
    }
    if (path === '/api/finance/imports/capabilities' && method === 'GET') {
      return response({ ok: true, ...await getImportCapabilities(context, account) }, 200, context);
    }
    if (path === '/api/finance/imports/batches') {
      if (method === 'GET') return response({ ok: true, ...await listImportBatches(context, account, { limit: url.searchParams.get('limit'), offset: url.searchParams.get('offset') }) }, 200, context);
      if (method === 'POST') {
        const payload = await readJson(context.request, ROUTES.get('POST /api/finance/imports/batches').body);
        requireAllowedFields(payload, new Set(['idempotency_key', 'device_id', 'source_format', 'file_name_label', 'file_sha256', 'timezone', 'default_currency', 'rows']));
        const data = await createImportBatch(context, account, payload);
        return response({ ok: true, ...data }, data.created ? 201 : 200, context);
      }
    }
    if (path === '/api/finance/imports/rules/suggestions' && method === 'GET') {
      return response({ ok: true, ...await suggestMerchantMerges(context, account) }, 200, context);
    }
    if (path === '/api/finance/imports/rules') {
      if (method === 'GET') return response({ ok: true, ...await listMerchantRules(context, account) }, 200, context);
      if (method === 'POST') {
        const payload = await readJson(context.request, ROUTES.get('POST /api/finance/imports/rules').body);
        requireAllowedFields(payload, new Set(['match_type', 'pattern', 'direction', 'canonical_merchant', 'category_id', 'priority', 'source']));
        return response({ ok: true, ...await upsertMerchantRule(context, account, payload, null) }, 201, context);
      }
    }
    if (dynamic) {
      if (dynamic.key === 'GET /api/finance/imports/batches/:id') {
        return response({ ok: true, ...await getImportBatch(context, account, dynamic.id, { limit: url.searchParams.get('limit'), offset: url.searchParams.get('offset'), filter: url.searchParams.get('filter') || '' }) }, 200, context);
      }
      if (dynamic.key === 'GET /api/finance/imports/batches/:id/export') {
        return response({ ok: true, ...await exportImportBatch(context, account, dynamic.id, url.searchParams.get('format') || 'json') }, 200, context);
      }
      if (dynamic.key === 'PATCH /api/finance/imports/batches/:id/rows/:rowIndex') {
        const payload = await readJson(context.request, ROUTES.get(dynamic.key).body);
        requireAllowedFields(payload, new Set(['expected_revision', 'merchant', 'merchant_normalized', 'amount', 'currency', 'direction', 'occurred_at_raw', 'occurred_at_ms', 'category_id', 'note', 'selected', 'save_rule']));
        return response({ ok: true, ...await patchImportBatchRow(context, account, dynamic.id, dynamic.rowIndex, payload) }, 200, context);
      }
      if (dynamic.key === 'POST /api/finance/imports/batches/:id/commit') {
        const payload = await readJson(context.request, ROUTES.get(dynamic.key).body);
        requireAllowedFields(payload, new Set(['confirm', 'operation_id', 'expected_revision', 'device_id', 'retry_failed']));
        return response({ ok: true, ...await commitImportBatch(context, account, dynamic.id, payload) }, 200, context);
      }
      if (dynamic.key === 'POST /api/finance/imports/batches/:id/cancel') {
        const payload = await readJson(context.request, ROUTES.get(dynamic.key).body);
        requireAllowedFields(payload, new Set());
        return response({ ok: true, ...await cancelImportBatch(context, account, dynamic.id) }, 200, context);
      }
      if (dynamic.key === 'POST /api/finance/imports/batches/:id/undo') {
        const payload = await readJson(context.request, ROUTES.get(dynamic.key).body);
        requireAllowedFields(payload, new Set(['confirm', 'row_indices']));
        return response({ ok: true, ...await undoImportBatch(context, account, dynamic.id, payload) }, 200, context);
      }
      if (dynamic.key === 'POST /api/finance/imports/batches/:id/classify-ai') {
        const payload = await readJson(context.request, ROUTES.get(dynamic.key).body);
        requireAllowedFields(payload, new Set(['confirm', 'row_indices']));
        return response({ ok: true, ...await classifyBatchWithAi(context, account, dynamic.id, payload) }, 200, context);
      }
      if (dynamic.key === 'PATCH /api/finance/imports/rules/:id') {
        const payload = await readJson(context.request, ROUTES.get(dynamic.key).body);
        requireAllowedFields(payload, new Set(['match_type', 'pattern', 'direction', 'canonical_merchant', 'category_id', 'priority', 'source']));
        return response({ ok: true, ...await upsertMerchantRule(context, account, payload, dynamic.id) }, 200, context);
      }
      if (dynamic.key === 'DELETE /api/finance/imports/rules/:id') {
        return response({ ok: true, ...await deleteMerchantRule(context, account, dynamic.id) }, 200, context);
      }
    }
    throw new Task16Error('导入接口不存在', 404, 'import_route_not_found');
  }
  if (path.startsWith('/api/finance/ai/')) {
    const payload = method === 'GET' ? Object.fromEntries(url.searchParams)
      : await readJson(context.request, ROUTES.get(`${method} ${path}`).body);
    if (path === '/api/finance/ai/receipt/status') {
      return response({ ok: true, ...await getReceiptScanStatus(context, account, payload.key || url.searchParams.get('key') || '') }, 200, context);
    }
    if (path === '/api/finance/ai/receipt/recover') {
      requireAllowedFields(payload, new Set(['key', 'proof']));
      return response({ ok: true, result: await recoverReceiptScan(context, account, payload.key, payload.proof) }, 200, context);
    }
    if (path !== '/api/finance/ai/config' && moneyCapability(context) < 2)
      throw new Task16Error('请升级客户端后使用原币AI建议', 409, 'currency_client_upgrade_required');
    if (path==='/api/finance/ai/receipt') {
      if (await protectedStorage(context.env, account.id)) {
        throw new Task16Error('容量超限，暂时无法发起新截图识别', 403, 'storage_protected');
      }
      return response({ok:true,...await scan(context,account,payload)},200,context);
    }
    return response({ ok: true, ...await financeAiRequest(context, account, path, payload) }, 200, context);
  }
  if (method === "GET") {
    if (path === '/api/finance/currencies') return response({ ok: true, preferences: await currencyPreferences(db, account.id) }, 200, context);
    if (path === '/api/finance/fx') return response({ ok: true, rate: await referenceRate(db, url.searchParams.get('base'), url.searchParams.get('quote'), url.searchParams.get('date')) }, 200, context);
    if (path === '/api/finance/references') return response({ ok: true, ...await transactionReferences(db, account.id, { transaction_ids: (url.searchParams.get('ids') || '').split(',').filter(Boolean), display_currency: url.searchParams.get('display_currency') }) }, 200, context);
    if (path === "/api/finance/bootstrap") {
      const bootstrap = await financeBootstrap(db, account);
      if (moneyCapability(context) < 2 && bootstrap.budgets?.some(row => row.currency === 'JPY')) throw new Task16Error('请升级客户端后读取日元预算', 409, 'currency_client_upgrade_required');
      return response({ ok: true, ...bootstrap, ...(context.env.TASK83B_IMPORT==='1' ? {bill_import:{vision:canScan(context.env),vision_status:visionStatus(context.env)}} : {}), build: TASK16_BUILD }, 200, context);
    }
    if (path === "/api/finance/changes") {
      const changes = await financeChanges(db, account, url.searchParams.get('since') || 0, url.searchParams.get('limit') || 0);
      if (moneyCapability(context) < 2 && changes.changes?.some(change => change.payload?.transaction?.currency === 'JPY' || change.payload?.budget?.currency === 'JPY')) throw new Task16Error('请升级客户端后读取日元账目', 409, 'currency_client_upgrade_required');
      return response({
        ok: true,
        ...changes,
        build: TASK16_BUILD,
      }, 200, context);
    }
    if (path === "/api/finance/transactions") {
      const transactions = await listFinanceTransactions(db, account, {
        before: url.searchParams.get('before') || '', before_id: url.searchParams.get('before_id') || '',
        limit: url.searchParams.get('limit') || '', include_deleted: url.searchParams.get('include_deleted') || '',
      });
      if (moneyCapability(context) < 2 && transactions.transactions?.some(row => row.currency === 'JPY')) throw new Task16Error('请升级客户端后读取日元账目', 409, 'currency_client_upgrade_required');
      return response({
        ok: true,
        ...transactions,
        build: TASK16_BUILD,
      }, 200, context);
    }
    if (path === "/api/admin/task16/import/status") {
      const sourceKey = url.searchParams.get("source_key") || "";
      return response({
        ok: true,
        schema_version: Number(TASK16_SCHEMA_VERSION),
        counts: await task16ImportCounts(db),
        imports: await task16ImportStatus(db, sourceKey),
        build: TASK16_BUILD,
      }, 200, context);
    }
  }

  const payload = await readJson(context.request, ROUTES.get(`${method} ${path}`).body);
  if (path === '/api/finance/currencies') return response({ ok: true, preferences: await currencyPreferences(db, account.id, payload) }, 200, context);
  if (path === "/api/finance/sync") {
    requireMoneyCapability(context,await financeChanges(db,account,payload.since_version || 0),Task16Error);
    for (const operation of Array.isArray(payload.operations) ? payload.operations : []) {
      const receipt = typeof operation?.operation_id === 'string' ? await db.prepare('SELECT operation_id FROM task16_finance_sync_operations WHERE user_id=?1 AND operation_id=?2').bind(account.id,operation.operation_id).first() : null;
      if (receipt) continue;
      requireMoneyCapability(context,operation?.payload,Task16Error);
      if(operation?.type==='raw_event.ingest' && moneyCapability(context)<2)
        throw new Task16Error('请升级客户端后提交原始交易金额和币种',409,'currency_client_upgrade_required');
      if(moneyCapability(context)>=2 && ['transaction.upsert','budget.upsert'].includes(operation?.type) &&
        (typeof operation?.payload?.currency!=='string'||!operation.payload.currency.trim()))
        throw new Task16Error('请明确选择币种',400,'currency_required');
      if (typeof operation?.entity_id === 'string' && typeof operation?.type === 'string' && operation.type.startsWith('transaction.')) {
        const existing = await db.prepare('SELECT * FROM task16_finance_transactions WHERE user_id=?1 AND id=?2').bind(account.id,operation.entity_id).first();
        requireMoneyCapability(context,existing,Task16Error);
      }
    }
    return response({ ok: true, ...await syncFinance(db, account, payload), build: TASK16_BUILD }, 200, context);
  }
  if (path === "/api/finance/reconcile/merge") {
    return response({ ok: true, ...await mergeFinanceTransactions(db, account, payload), build: TASK16_BUILD }, 200, context);
  }
  if (path === "/api/finance/reconcile/split") {
    return response({ ok: true, ...await splitFinanceTransaction(db, account, payload), build: TASK16_BUILD }, 200, context);
  }
  if (path === "/api/admin/task16/import") {
    return response({ ok: true, ...await importLegacyFinance(db, payload), build: TASK16_BUILD }, 200, context);
  }
  if (path === "/api/admin/task16/import/rollback") {
    requireAllowedFields(payload, new Set(["source_key"]));
    return response({ ok: true, rollback: await rollbackTask16Import(db, payload), build: TASK16_BUILD }, 200, context);
  }
  throw new Task16Error("财务接口不存在", 404, "task16_route_not_found");
}

export async function handleTask16Request(context) {
  const url = new URL(context.request.url);
  const method = context.request.method.toUpperCase();
  const dynamic = ROUTES.has(`${method} ${url.pathname}`) ? null : matchDynamicRoute(method, url.pathname);
  const descriptor = ROUTES.get(`${method} ${url.pathname}`) || (dynamic ? ROUTES.get(dynamic.key) : null);
  if (!descriptor) {
    const allowed = METHODS_BY_PATH.get(url.pathname);
    if (!allowed) return null;
    return methodNotAllowed(allowed, requestId(context));
  }
  const flags = featureFlags(context.env);
  if (!featureEnabled(descriptor, flags)) {
    return apiError("task16_cloud_not_enabled", "云端财务功能尚未启用", 503, requestId(context), { retryable: true });
  }
  if (descriptor.mode === "import" && !productionImportAllowed(context, flags)) {
    return apiError(
      "task16_production_import_confirmation_required",
      "Production 财务迁移需要单独启用并明确确认",
      403,
      requestId(context),
    );
  }
  try {
    if (!flags.task12CloudAccounts || !flags.task13CloudReads) {
      throw new Task16Error("云端账户或会员服务尚未启用", 503, "task16_dependency_unavailable", true);
    }
    if (!await ensureTask16Schema(context.env.WYJ_DB)) {
      throw new Task16Error("云端财务数据结构尚未就绪", 503, "task16_schema_not_ready", true);
    }
    const authenticated = await resolveTask12Account(context);
    if (!authenticated.authenticated) return authenticationError(authenticated, context);
    const account = await enrichAccountWithTask13(context.env.WYJ_DB, authenticated.account);
    if (descriptor.admin) {
      if (!account.is_super_admin) throw new Task16Error("只有站点所有者可以执行此操作", 403, "owner_required");
    } else {
      requireFinanceAccess(account);
    }
    const rate = await routeRateLimit(context, flags, descriptor, {
      scope: `${method}:${url.pathname}`,
      subject: account.id,
    });
    if (!rate.allowed) {
      return apiError("finance_rate_limited", "财务请求过于频繁，请稍后再试", 429, requestId(context), {
        retryable: true,
        headers: { "Retry-After": String(rate.retryAfter || descriptor.window) },
      });
    }
    return await execute(context, url.pathname, account, dynamic);
  } catch (error) {
    if (error instanceof Task16Error) {
      return apiError(error.code, error.message, error.status, requestId(context), {
        retryable: error.retryable,
        details: error.details ? { details: error.details } : undefined,
      });
    }
    logServerError("task16_cloud_error", error, { requestId: requestId(context), route: url.pathname });
    const classification = classifyCloudError(error);
    return apiError(`task16_${classification}`, "云端财务服务暂时不可用，请稍后重试", 503, requestId(context), { retryable: true });
  }
}

export const __testing = Object.freeze({
  METHODS_BY_PATH,
  ROUTES,
  featureEnabled,
  productionImportAllowed,
  readJson,
});
