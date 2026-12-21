import { apiError, enforceD1RateLimit, featureFlags, jsonResponse, sha256Hex } from './cloudflare-foundation.mjs';
import { resolveTask12Account } from './task12-auth.mjs';
import { enrichAccountsWithTask13 } from './task13-service.mjs';
import { hasLanguageEntitlement } from './task15-model.mjs';
import { readFeatureSnapshot } from './task25-service.mjs';
import { POINTS_BY_ID } from './task26-catalog.mjs';
import { membershipForBilling } from './task67-entitlements.mjs';
import { metered, unified } from './task70-ai.mjs';
import { basic, gptError, selectedModel, selectable } from './task70-providers.mjs';
import { protectedStorage } from './task72-renewals.mjs';
import {
  DEFAULT_RETENTION_DAYS,
  aggregateUnifiedDiagnosis,
  safeJson,
  stripInternalRefs,
} from './task82-data.mjs';
import {
  compareSnapshots,
  createDiagnosisQuote,
  executeConfirmedDiagnosisGeneration,
  exportReportAsCsv,
  exportReportAsMarkdown,
  hydrateReportRow,
  recoverDiagnosisReport,
  validateDiagnosisAiOutput,
} from './task82-report.mjs';
import {
  adoptRemediationPlan,
  comparePlanProgress,
  getRemediationPlan,
  listRemediationPlans,
  previewRemediationPlan,
  updateRemediationPlan,
} from './task82-plans.mjs';

const routes = ['GET /api/learning/diagnosis', 'POST /api/learning/diagnosis'];
const columns = 'id,model,locale,created,cursor,status';
const locales = ['zh-CN', 'en', 'ja'];
const MAX_JSON_BODY_BYTES = 16384;
const VALID_OP_RE = /^[A-Za-z0-9._:-]{8,96}$/;
const BASE_PATH = '/api/learning/diagnosis';

export async function diagnosisProgress(db, user, language, { days, skill } = {}, now = Date.now()) {
  const cutoff = days ? new Date(now - Number(days) * 86400000).toISOString() : '';
  const { results } = await db.prepare(`SELECT knowledge_id AS topic,question_id AS question,
      count(*) AS attempts,sum(1-correct) AS errors,max(seq) AS cursor, sum(source='review') AS reviews, min(accepted_at) AS first, max(accepted_at) AS last
    FROM task26_learning_events WHERE user_id=? AND language=? AND kind='answer_submitted'
      AND correct IS NOT NULL AND accepted_at>=? GROUP BY knowledge_id,question_id ORDER BY cursor DESC`).bind(user, language, cutoff).all();
  const topics = new Map(), mistakes = [];
  let attempts = 0, errors = 0, reviews = 0, first, last;
  for (const row of results) {
    const point = POINTS_BY_ID.get(row.topic);
    if (skill && point?.questions.find((q) => q.id === row.question)?.kind !== skill) continue;
    attempts += row.attempts;
    errors += row.errors;
    reviews += row.reviews;
    if (!first || row.first < first) first = row.first;
    if (!last || row.last > last) last = row.last;
    const item = topics.get(row.topic) || { id: row.topic, label: point?.label || point?.word || row.topic, errors: 0, attempts: 0 };
    item.attempts += row.attempts;
    item.errors += row.errors;
    topics.set(row.topic, item);
    if (row.errors) mistakes.push({ prompt: point?.questions.find((q) => q.id === row.question)?.prompt || item.label, errors: row.errors });
  }
  const weak = [...topics.values()].filter((x) => x.errors && POINTS_BY_ID.has(x.id))
    .sort((a, b) => b.errors / b.attempts - a.errors / a.attempts || b.errors - a.errors).slice(0, 5);
  const builtin = [...topics.keys()].filter((id) => POINTS_BY_ID.get(id)?.language === language).length;
  return {
    language, cursor: results[0]?.cursor || 0, attempts, errors, topics: builtin, reviews, first, last,
    total: [...POINTS_BY_ID.values()].filter((x) => x.language === language && (!skill || x.questions.some((q) => q.kind === skill))).length,
    mistakes: mistakes.sort((a, b) => b.errors - a.errors).slice(0, 5), weak,
  };
}

async function modelFor(context, actor) {
  if (!unified(context)) return null;
  const model = await selectedModel(context, actor, basic, 'learning');
  const member = await membershipForBilling(context.env.WYJ_DB, actor.id);
  const option = selectable(context.env, member).find((m) => m.id === model && !m.reason);
  return option ? { id: model, name: option.name } : null;
}

async function generate(context, actor, stats, model, locale) {
  const db = context.env.WYJ_DB;
  const params = [actor.id, stats.language, stats.cursor, model];
  const key = context.request.headers.get('X-Idempotency-Key') || context.data?.requestId;
  if (!key) throw new Error('request id required');
  const part = 'diagnosis:' + crypto.randomUUID();
  const id = await sha256Hex(JSON.stringify([actor.id, key, 'learning', part]));
  const claim = await db.prepare(`INSERT INTO task82_reports
    (user_id,language,cursor,model,locale,created,status,snapshot,operation_id)
    VALUES(?,?,?,?,?,?,'processing',?,?)
    ON CONFLICT(user_id,language,cursor,model) DO UPDATE SET
      status='processing',created=excluded.created,locale=excluded.locale,operation_id=excluded.operation_id
    WHERE status='declined' RETURNING id`)
    .bind(...params, locale, Date.now(), JSON.stringify(stats), id).first();
  if (!claim) return;
  const signal = AbortSignal.timeout(90000);
  const { first, last, cursor, ...summary } = stats;
  const input = {
    messages: [
      { role: 'system', content: 'Tutor. Respond in ' + locale + '. Use only these graded practice aggregates. Explain weak topics and propose specific short exercises. Do not invent scores or dates. Return JSON with analysis and plan strings.' },
      { role: 'user', content: JSON.stringify({ ...summary, weak: stats.weak.map(({ label, attempts, errors }) => ({ label, attempts, errors })) }) },
    ],
    max_tokens: 700,
    temperature: 0.1,
    response_format: {
      type: 'json_schema',
      json_schema: {
        type: 'object',
        properties: { analysis: { type: 'string' }, plan: { type: 'string' } },
        required: ['analysis', 'plan'],
        additionalProperties: false,
      },
    },
  };
  let authorized = false;
  try {
    const { raw } = await metered(context, actor, 'learning', model, input, {
      part, signal, validate: (r) => validateDiagnosisAiOutput(r, stats).valid,
      authorize: async () => {
        const auth = await resolveTask12Account(context, { touch: false });
        if (!auth.authenticated || auth.account.id !== actor.id || (await modelFor(context, actor))?.id !== model) {
          throw new Error('authorization changed');
        }
        const active = await db.prepare("SELECT id FROM task82_reports WHERE operation_id=? AND user_id=? AND status='processing'")
          .bind(id, actor.id).first();
        if (!active) throw new Error('report removed');
        authorized = true;
      },
    });
    const checked = validateDiagnosisAiOutput(raw, stats);
    await db.prepare("UPDATE task82_reports SET status='ready',report=? WHERE id=? AND user_id=? AND status='processing'")
      .bind(checked.text, claim.id, actor.id).run();
  } catch (error) {
    const bill = await db.prepare('SELECT state FROM task70_ai WHERE id=?').bind(id).first();
    const status = !authorized && (!bill || bill.state === 'void') ? 'declined' : 'review';
    await db.prepare("UPDATE task82_reports SET status=? WHERE id=? AND user_id=? AND status='processing'")
      .bind(status, claim.id, actor.id).run();
    if (status === 'declined') return gptError(error);
  }
}

function visible(row) {
  if (row.status === 'processing' && Date.now() - row.created > 180000) return { ...row, status: 'review' };
  return row;
}

export async function diagnosisQueue(db, user, language) {
  const { results } = await db.prepare(`SELECT id,report_id,topic FROM task82_pending
    WHERE user_id=? AND language=? ORDER BY id`).bind(user, language).all();
  return results.map((row) => {
    const point = POINTS_BY_ID.get(row.topic);
    return { ...row, label: point?.label || point?.word || row.topic, available: point?.language === language };
  });
}

async function adoption(db, user, data, ok, fail) {
  const { language, action, report, topics, remove } = data;
  if (action === 'remove') {
    if (!Number.isSafeInteger(remove) || remove < 1) return fail(400);
    await db.prepare(`UPDATE task82_actions SET removed=?
      WHERE id IN (SELECT id FROM task82_pending WHERE id=? AND user_id=? AND language=?)`)
      .bind(Date.now(), remove, user, language).run();
    return ok({ pending: await diagnosisQueue(db, user, language) });
  }
  if (action !== 'adopt' || !Number.isSafeInteger(report) || report < 1 || !Array.isArray(topics)
      || !topics.length || topics.length > 5 || new Set(topics).size !== topics.length
      || topics.some((t) => POINTS_BY_ID.get(t)?.language !== language)) return fail(400);
  const row = await db.prepare(`SELECT snapshot FROM task82_reports
    WHERE id=? AND user_id=? AND language=? AND status='ready'`).bind(report, user, language).first();
  if (!row) return fail(404);
  const weak = JSON.parse(row.snapshot).weak;
  if (topics.some((t) => !weak.some((w) => w.id === t))) return fail(400);
  const result = await db.prepare(`INSERT INTO task82_actions(report_id,topic,created,cursor)
    SELECT r.id,j.value,?,coalesce((SELECT max(seq) FROM task26_learning_events WHERE user_id=r.user_id AND language=r.language),0)
    FROM task82_reports r JOIN json_each(?) j
    WHERE r.id=? AND r.user_id=? AND r.language=? AND r.status='ready'
      AND NOT EXISTS(SELECT 1 FROM task82_pending p WHERE p.user_id=r.user_id AND p.language=r.language AND p.topic=j.value)
    ON CONFLICT(report_id,topic) DO NOTHING`)
    .bind(Date.now(), JSON.stringify(topics), report, user, language).run();
  return ok({ added: result.meta.changes, pending: await diagnosisQueue(db, user, language) });
}

async function readBoundedJson(request, maxBytes = MAX_JSON_BODY_BYTES) {
  if (request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    return { error: 415 };
  }
  const declared = request.headers.get('Content-Length');
  if (declared !== null && !(Number(declared) <= maxBytes)) {
    return { error: 413 };
  }
  const reader = request.body?.getReader();
  if (!reader) return { error: 400 };
  const chunks = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > maxBytes) {
      await reader.cancel();
      return { error: 413 };
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const c of chunks) { bytes.set(c, offset); offset += c.length; }
  try {
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { error: 400 };
    return { data: parsed };
  } catch {
    return { error: 400 };
  }
}

function opIdFrom(bodyVal, request) {
  const raw = String(bodyVal || request.headers.get('X-Idempotency-Key') || '').trim();
  return VALID_OP_RE.test(raw) ? raw : null;
}

function parseLanguage(val) {
  return ['english', 'japanese'].includes(val) ? val : null;
}

async function handleExtendedTask82(context, url, subPath, ok, err, auth, actor, snapshot, flags) {
  const { request, env } = context;
  const db = env.WYJ_DB;
  const method = request.method.toUpperCase();
  const user = auth.account.id;
  const isWrite = ['POST', 'PATCH', 'DELETE', 'PUT'].includes(method);

  if (isWrite) {
    if (!flags.task11CloudWrites || request.headers.get('Origin') !== url.origin) {
      return err('forbidden_origin', 'Origin or write permission denied', 403);
    }
  }

  const rate = await enforceD1RateLimit(context, {
    enabled: flags.d1RateLimit,
    limit: isWrite ? 30 : 120,
    windowSeconds: 60,
    scope: `task82v2:${method}`,
    subject: user,
  });
  if (!rate.allowed) return err('rate_limited', 'Too many diagnosis requests', 429);

  // Storage protection check: block NEW paid/plan-creation writes while preserving read/export/delete/cancel/recover.
  const isProtectedReadOrCleanup = method === 'GET'
    || method === 'DELETE'
    || /^\/reports\/[1-9]\d{0,14}\/(?:delete|recover)$/.test(subPath);
  const planPatch=method==='PATCH' && subPath.startsWith('/plans/');
  if (!isProtectedReadOrCleanup && !planPatch && await protectedStorage(env, user)) {
    return err('storage_protected', 'Account is in Task72 storage protection period; read, export, delete, and cancel remain available', 403);
  }

  const requireEntitlement = (language) => {
    if (!hasLanguageEntitlement(actor, language)) {
      return err('diagnosis_language_forbidden', 'Language entitlement required', 403);
    }
    if (!snapshot.flags.adaptive_learning?.enabled || !snapshot.flags.mastery_score?.enabled) {
      return err('diagnosis_feature_disabled', 'Adaptive learning diagnosis is disabled for this account', 403);
    }
    return null;
  };

  // GET /api/learning/diagnosis/overview
  if (method === 'GET' && subPath === '/overview') {
    const language = parseLanguage(url.searchParams.get('language'));
    if (!language) return err('invalid_language', 'Expected english or japanese', 400);
    const gate = requireEntitlement(language);
    if (gate) return gate;
    try {
      const diag = await aggregateUnifiedDiagnosis(db, user, language, {
        days: url.searchParams.get('days') || undefined,
        from: url.searchParams.get('from') || undefined,
        to: url.searchParams.get('to') || undefined,
        skill: url.searchParams.get('skill') || undefined,
        target_level: url.searchParams.get('target_level') || undefined,
      });
      return ok({
        enabled: true,
        free_statistics: true,
        ai_enabled: unified(context),
        paid_enabled: env.TASK70_PAID_ENABLED === 'true',
        data_digest: diag.dataDigest,
        diagnosis: stripInternalRefs(diag.snapshot),
      });
    } catch (e) {
      return err(String(e?.message || 'invalid_query'), 'Invalid diagnosis filter parameters', 400);
    }
  }

  // GET /api/learning/diagnosis/retention
  if (method === 'GET' && subPath === '/retention') {
    const language = parseLanguage(url.searchParams.get('language'));
    if (language) {
      const gate = requireEntitlement(language);
      if (gate) return gate;
    }
    const inProtection = await protectedStorage(env, user).catch(() => false);
    const countRow = language
      ? await db.prepare('SELECT count(*) AS n FROM task82_reports WHERE user_id=?1 AND language=?2').bind(user, language).first()
      : await db.prepare('SELECT count(*) AS n FROM task82_reports WHERE user_id=?1').bind(user).first();
    return ok({
      enabled: true,
      retention_days: DEFAULT_RETENTION_DAYS,
      storage_model: 'd1_metadata_excluded_from_task71_shared_quota',
      task72_storage_protected: inProtection,
      allowed_in_protection: ['read', 'export', 'delete', 'recover', 'cancel_plan'],
      report_count: Number(countRow?.n || 0),
    });
  }

  // POST /api/learning/diagnosis/quote (free pre-generation quote, zero AI calls)
  if (method === 'POST' && subPath === '/quote') {
    const parsed = await readBoundedJson(request);
    if (parsed.error) return err('invalid_body', 'Invalid request body', parsed.error);
    const body = parsed.data;
    const language = parseLanguage(body.language);
    if (!language) return err('invalid_language', 'Expected english or japanese', 400);
    const locale = locales.includes(body.locale) ? body.locale : 'zh-CN';
    const gate = requireEntitlement(language);
    if (gate) return gate;
    let diag;
    try {
      diag = await aggregateUnifiedDiagnosis(db, user, language, {
        days: body.days,
        from: body.from,
        to: body.to,
        skill: body.skill,
        target_level: body.target_level,
      });
    } catch (e) {
      return err(String(e?.message || 'invalid_query'), 'Invalid diagnosis filter parameters', 400);
    }
    if ((diag.snapshot.activity?.total_graded_attempts ?? 0) <= 0) {
      return err('insufficient_data_for_ai', 'No server-graded learning attempts in selected window', 409, {
        missing_data_reasons: diag.snapshot.missing_data_reasons,
      });
    }
    const quoted = await createDiagnosisQuote(context, actor, diag, {
      locale,
      modelId: typeof body.model === 'string' && body.model ? body.model : null,
    });
    if (!quoted.ok) {
      return err(quoted.code, 'Unable to prepare AI diagnosis quote', quoted.status, { reason: quoted.reason, options: quoted.options });
    }
    return ok({ quote: quoted.quote, data_digest: diag.dataDigest, confidence: diag.snapshot.confidence });
  }

  // POST /api/learning/diagnosis/generate (confirmed AI report generation via Task70)
  if (method === 'POST' && subPath === '/generate') {
    const parsed = await readBoundedJson(request);
    if (parsed.error) return err('invalid_body', 'Invalid request body', parsed.error);
    const body = parsed.data;
    if (body.confirm !== true) return err('confirmation_required', 'Explicit confirm: true is required before invoking AI', 400);
    const operationId = opIdFrom(body.operation_id, request);
    if (!operationId) return err('operation_id_required', 'Valid operation_id or X-Idempotency-Key required', 400);
    const quoteId = typeof body.quote_id === 'string' ? body.quote_id.trim() : '';
    if (!quoteId) return err('quote_id_required', 'Valid quote_id required', 400);
    const language = parseLanguage(body.language);
    if (!language) return err('invalid_language', 'Expected english or japanese', 400);
    const gate = requireEntitlement(language);
    if (gate) return gate;
    const locale = locales.includes(body.locale) ? body.locale : undefined;
    const res = await executeConfirmedDiagnosisGeneration(context, actor, {
      quoteId,
      operationId,
      language,
      locale,
      compareWith: Number.isSafeInteger(body.compare_with) ? body.compare_with : null,
    });
    if (!res.ok) {
      return err(res.code, 'Diagnosis report generation did not complete', res.status, {
        report_status: res.report_status,
        report_id: res.report_id,
        operation_id: res.operation_id,
      });
    }
    return ok({ replayed: Boolean(res.replayed), cache_hit: Boolean(res.cache_hit), report: res.report });
  }

  // GET /api/learning/diagnosis/reports (paginated list, language-isolated)
  if (method === 'GET' && subPath === '/reports') {
    const language = parseLanguage(url.searchParams.get('language'));
    if (!language) return err('invalid_language', 'Expected english or japanese', 400);
    const gate = requireEntitlement(language);
    if (gate) return gate;
    const before = Number(url.searchParams.get('before') || Number.MAX_SAFE_INTEGER);
    const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') || 10)));
    const statusFilter = url.searchParams.get('status');
    if (statusFilter && !['processing', 'ready', 'review', 'declined'].includes(statusFilter)) {
      return err('invalid_status', 'Invalid report status filter', 400);
    }
    const params = [user, language, Number.isSafeInteger(before) && before > 0 ? before : Number.MAX_SAFE_INTEGER];
    let sql = `SELECT ${columns}, operation_id FROM task82_reports WHERE user_id=?1 AND language=?2 AND id<?3`;
    if (statusFilter) {
      sql += ' AND status=?4';
      params.push(statusFilter);
    }
    sql += ` ORDER BY id DESC LIMIT ${limit + 1}`;
    const { results } = await db.prepare(sql).bind(...params).all();
    const slice = (results || []).slice(0, limit);
    const items = [];
    for (const row of slice) {
      const meta = await db.prepare('SELECT revision, expires_at, cache_hit, source_revoked_at FROM task82_report_meta WHERE report_id=?1 AND user_id=?2')
        .bind(row.id, user).first().catch(() => null);
      const v = visible(row);
      items.push({
        id: v.id,
        language,
        model: v.model,
        locale: v.locale,
        created: v.created,
        cursor: v.cursor,
        status: v.status,
        operation_id: v.operation_id || null,
        revision: Number(meta?.revision || 1),
        expires_at: meta?.expires_at || (v.created + DEFAULT_RETENTION_DAYS * 86400000),
        cache_hit: Boolean(meta?.cache_hit),
        source_revoked: Boolean(meta?.source_revoked_at),
      });
    }
    return ok({ items, more: (results || []).length > limit, next_before: items.length ? items.at(-1).id : null });
  }

  // Report sub-routes: /reports/:id, /reports/:id/compare, /reports/:id/export, /reports/:id/recover, /reports/:id/delete
  const reportMatch = /^\/reports\/([1-9]\d{0,14})(?:\/(compare|export|recover|delete))?$/.exec(subPath);
  if (reportMatch) {
    const reportId = Number(reportMatch[1]);
    const sub = reportMatch[2] || '';

    if ((method === 'DELETE' && !sub) || (method === 'POST' && sub === 'delete')) {
      const row = await db.prepare('SELECT id, language FROM task82_reports WHERE id=?1 AND user_id=?2').bind(reportId, user).first();
      if (!row) return err('report_not_found', 'Report not found', 404);
      // Hard delete report (cascades task82_report_meta, task82_report_sources, task82_actions); financial ledger preserved!
      await db.prepare('DELETE FROM task82_reports WHERE id=?1 AND user_id=?2').bind(reportId, user).run();
      return ok({ deleted: true, report_id: reportId });
    }

    if (method === 'POST' && sub === 'recover') {
      const rec = await recoverDiagnosisReport(context, actor, reportId);
      if (!rec.ok) return err(rec.code, 'Unable to recover report', rec.status, { report_status: rec.report_status, operation_id: rec.operation_id });
      return ok(rec);
    }

    const row = await db.prepare(
      'SELECT id, language, model, locale, created, cursor, status, operation_id, snapshot, report FROM task82_reports WHERE id=?1 AND user_id=?2',
    ).bind(reportId, user).first();
    if (!row) return err('report_not_found', 'Report not found', 404);
    const gate = requireEntitlement(row.language);
    if (gate) return gate;

    if (method === 'GET' && !sub) {
      return ok({ report: await hydrateReportRow(db, row, user) });
    }

    if (method === 'GET' && sub === 'compare') {
      const withParam = url.searchParams.get('with');
      const baseline = withParam && /^[1-9]\d{0,14}$/.test(withParam)
        ? await db.prepare("SELECT id, language, created, snapshot FROM task82_reports WHERE id=?1 AND user_id=?2 AND language=?3 AND status='ready'").bind(Number(withParam), user, row.language).first()
        : await db.prepare("SELECT id, language, created, snapshot FROM task82_reports WHERE user_id=?1 AND language=?2 AND id<?3 AND status='ready' ORDER BY id DESC LIMIT 1").bind(user, row.language, reportId).first();
      if (withParam && !baseline) return err('comparison_report_not_found', 'Comparison report not found', 404);
      const comparison = compareSnapshots(safeJson(row.snapshot, {}), baseline ? safeJson(baseline.snapshot, null) : null);
      return ok({ report_id: reportId, compared_with: baseline?.id || null, comparison });
    }

    if (method === 'GET' && sub === 'export') {
      const format = (url.searchParams.get('format') || 'json').toLowerCase();
      if (!['json', 'csv', 'md'].includes(format)) {
        return err('invalid_export_format', 'Supported formats: json, csv, md', 400);
      }
      const hydrated = await hydrateReportRow(db, row, user);
      if (format === 'json') {
        return new Response(JSON.stringify(hydrated, null, 2), {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Disposition': `attachment; filename="diagnosis-report-${hydrated.id}.json"`,
            'Cache-Control': 'private, no-store',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }
      if (format === 'csv') {
        return new Response(exportReportAsCsv(hydrated), {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="diagnosis-report-${hydrated.id}.csv"`,
            'Cache-Control': 'private, no-store',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }
      return new Response(exportReportAsMarkdown(hydrated), {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="diagnosis-report-${hydrated.id}.md"`,
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }
  }

  // Remediation plan routes
  if (method === 'GET' && subPath === '/plans') {
    const language = parseLanguage(url.searchParams.get('language'));
    if (!language) return err('invalid_language', 'Expected english or japanese', 400);
    const gate = requireEntitlement(language);
    if (gate) return gate;
    const statusFilter = url.searchParams.get('status') || null;
    if (statusFilter && !['preview', 'active', 'completed', 'rejected', 'cancelled', 'superseded'].includes(statusFilter)) {
      return err('invalid_status', 'Invalid plan status filter', 400);
    }
    const plans = await listRemediationPlans(db, user, language, { status: statusFilter, limit: url.searchParams.get('limit') });
    return ok({ plans });
  }

  if (method === 'POST' && subPath === '/plans/preview') {
    const parsed = await readBoundedJson(request);
    if (parsed.error) return err('invalid_body', 'Invalid request body', parsed.error);
    const body = parsed.data;
    const language = parseLanguage(body.language);
    if (!language) return err('invalid_language', 'Expected english or japanese', 400);
    const gate = requireEntitlement(language);
    if (gate) return gate;
    let snap, reportId = null;
    if (body.report_id !== undefined && body.report_id !== null) {
      if (!Number.isSafeInteger(body.report_id) || body.report_id < 1) return err('invalid_report_id', 'Invalid report_id', 400);
      const rRow = await db.prepare("SELECT id, snapshot FROM task82_reports WHERE id=?1 AND user_id=?2 AND language=?3 AND status='ready'")
        .bind(body.report_id, user, language).first();
      if (!rRow) return err('report_not_found', 'Report not found', 404);
      snap = safeJson(rRow.snapshot, {});
      reportId = rRow.id;
    } else {
      const diag = await aggregateUnifiedDiagnosis(db, user, language, {
        days: body.days, from: body.from, to: body.to, skill: body.skill,
        target_level: body.target_level,
      });
      snap = diag.snapshot;
    }
    const preview = await previewRemediationPlan(db, user, language, snap, { reportId, targetLevel: body.target_level || null });
    return ok({ preview });
  }

  if (method === 'POST' && subPath === '/plans') {
    const parsed = await readBoundedJson(request);
    if (parsed.error) return err('invalid_body', 'Invalid request body', parsed.error);
    const body = parsed.data;
    if (body.confirm !== true) return err('confirmation_required', 'Explicit confirm: true required to adopt remediation plan', 400);
    const operationId = opIdFrom(body.operation_id, request);
    if (!operationId) return err('operation_id_required', 'Valid operation_id or X-Idempotency-Key required', 400);
    const language = parseLanguage(body.language);
    if (!language) return err('invalid_language', 'Expected english or japanese', 400);
    const gate = requireEntitlement(language);
    if (gate) return gate;
    let snap, reportId = null;
    if (body.report_id !== undefined && body.report_id !== null) {
      if (!Number.isSafeInteger(body.report_id) || body.report_id < 1) return err('invalid_report_id', 'Invalid report_id', 400);
      const rRow = await db.prepare("SELECT id, snapshot FROM task82_reports WHERE id=?1 AND user_id=?2 AND language=?3 AND status='ready'")
        .bind(body.report_id, user, language).first();
      if (!rRow) return err('report_not_found', 'Report not found', 404);
      snap = safeJson(rRow.snapshot, {});
      reportId = rRow.id;
    } else {
      const diag = await aggregateUnifiedDiagnosis(db, user, language, {
        days: body.days, from: body.from, to: body.to, skill: body.skill,
        target_level: body.target_level,
      });
      snap = diag.snapshot;
    }
    const adopted = await adoptRemediationPlan(db, user, language, {
      operationId,
      reportId,
      title: body.title,
      targetLevel: body.target_level || null,
      items: body.items,
      snapshot: snap,
    });
    if (!adopted.ok) return err(adopted.code, 'Unable to adopt remediation plan', adopted.status, adopted);
    return ok({ replayed: Boolean(adopted.replayed), deduplicated: Boolean(adopted.deduplicated), plan: adopted.plan });
  }

  const planMatch = /^\/plans\/(t82p_[a-f0-9]{16,64})(?:\/(compare))?$/.exec(subPath);
  if (planMatch) {
    const planId = planMatch[1];
    const sub = planMatch[2] || '';
    const plan = await getRemediationPlan(db, user, planId);
    if (!plan) return err('plan_not_found', 'Remediation plan not found', 404);
    const gate = requireEntitlement(plan.language);
    if (gate) return gate;

    if (method === 'GET' && !sub) return ok({ plan });
    if (method === 'GET' && sub === 'compare') {
      const live = await aggregateUnifiedDiagnosis(db, user, plan.language);
      return ok({ comparison: comparePlanProgress(plan, live.snapshot) });
    }
    if (method === 'PATCH' && !sub) {
      const parsed = await readBoundedJson(request);
      if (parsed.error) return err('invalid_body', 'Invalid request body', parsed.error);
      const body = parsed.data;
      if (body.action!=='cancel' && await protectedStorage(env,user))return err('storage_protected','Storage protection active',403);
      if (['cancel', 'reject'].includes(body.action) && body.confirm !== true) {
        return err('confirmation_required', 'Explicit confirm: true required', 400);
      }
      const updated = await updateRemediationPlan(db, user, planId, plan.language, {
        expectedRevision: body.expected_revision,
        action: body.action,
        title: body.title,
        notes: body.notes,
        itemUpdates: body.items,
      });
      if (!updated.ok) return err(updated.code, 'Unable to update remediation plan', updated.status, updated.details);
      return ok({ plan: updated.plan });
    }
  }

  return err('diagnosis_route_not_found', 'Learning diagnosis route not found', 404);
}

export async function handleTask82Request(context) {
  const { request, env } = context, url = new URL(request.url);
  if (url.pathname !== BASE_PATH && !url.pathname.startsWith(BASE_PATH + '/')) return null;

  const id = context.data?.requestId || '';
  const ok = (data) => jsonResponse({ ok: true, ...data }, 200, id, { 'Cache-Control': 'private, no-store' });
  const fail = (status) => apiError('diagnosis_' + status, 'Learning diagnosis unavailable', status, id);
  const err = (code, message, status, details = undefined) => apiError(code, message, status, id, details ? { details } : undefined);

  const flags = featureFlags(env), db = env.WYJ_DB;
  const subPath = url.pathname.slice(BASE_PATH.length);

  // Extended REST routes under /api/learning/diagnosis/*
  if (subPath.length > 0) {
    if (env.TASK82_DIAGNOSIS_ENABLED !== 'true' || !flags.task26AdaptiveLearning
        || !flags.task12CloudAccounts || !flags.task25FeatureFlags || !flags.task11CloudReads) {
      return request.method === 'GET' ? ok({ enabled: false }) : err('diagnosis_disabled', 'Learning diagnosis is disabled', 403);
    }
    const auth = await resolveTask12Account(context, { touch: false });
    if (!auth.authenticated) return err('unauthorized', 'Authentication required', 401);
    const [actor] = await enrichAccountsWithTask13(db, [auth.account], { readOnly: true });
    const snapshot = await readFeatureSnapshot(db, auth.account.id);
    return handleExtendedTask82(context, url, subPath, ok, err, auth, actor, snapshot, flags);
  }

  // Legacy endpoint: GET/POST /api/learning/diagnosis (preserved verbatim for existing callers & QA tests)
  if (!routes.includes(request.method + ' ' + url.pathname)) return fail(405);
  const post = request.method === 'POST';
  if (env.TASK82_DIAGNOSIS_ENABLED !== 'true' || !flags.task26AdaptiveLearning
      || !flags.task12CloudAccounts || !flags.task25FeatureFlags || !flags.task11CloudReads) {
    return post ? fail(403) : ok({ enabled: false });
  }
  const auth = await resolveTask12Account(context, { touch: false });
  if (!auth.authenticated) return fail(401);
  let data;
  if (post) {
    if (!flags.task11CloudWrites || request.headers.get('Origin') !== url.origin) return fail(403);
    if (url.search || request.headers.get('Content-Type')?.split(';')[0] !== 'application/json'
        || !(Number(request.headers.get('Content-Length')) <= 1024)) return fail(400);
    const reader = request.body?.getReader();
    if (!reader) return fail(400);
    const bytes = new Uint8Array(1024);
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > bytes.length) { await reader.cancel(); return fail(413); }
      bytes.set(value, length);
      length += value.length;
    }
    try { data = JSON.parse(new TextDecoder().decode(bytes.subarray(0, length))); } catch { return fail(400); }
    const allowed = data?.action === 'adopt' ? ['language', 'locale', 'action', 'report', 'topics', 'confirmed']
      : data?.action === 'remove' ? ['language', 'locale', 'action', 'remove', 'confirmed'] : ['language', 'model', 'locale', 'cursor'];
    if (!data || Object.keys(data).some((k) => !allowed.includes(k))
        || !locales.includes(data.locale)) return fail(400);
  } else {
    data = Object.fromEntries(url.searchParams);
    for (const k of url.searchParams.keys()) {
      if (url.searchParams.getAll(k).length !== 1) return fail(400);
      if (k === 'language') continue;
      if (k === 'days' && ['7', '30', '90'].includes(data.days)) continue;
      if (k === 'skill' && ['meaning', 'reading', 'spelling', 'cloze'].includes(data.skill)) continue;
      if (!['before', 'report'].includes(k) || !/^[1-9]\d{0,14}$/.test(data[k])) return fail(400);
    }
    if (data.report && (data.days || data.skill)) return fail(400);
  }
  const { language } = data;
  if (!['english', 'japanese'].includes(language)) return fail(400);
  const user = auth.account.id;
  const rate = await enforceD1RateLimit(context, {
    enabled: flags.d1RateLimit, limit: post ? 8 : 90,
    windowSeconds: 60, scope: 'task82:' + request.method, subject: user,
  });
  if (!rate.allowed) return fail(429);
  const [actor] = await enrichAccountsWithTask13(db, [auth.account], { readOnly: true });
  const snapshot = await readFeatureSnapshot(db, user);
  if (!hasLanguageEntitlement(actor, language) || !snapshot.flags.adaptive_learning?.enabled
      || !snapshot.flags.mastery_score?.enabled) return post ? fail(403) : ok({ enabled: false });
  const canAdopt = env.TASK82_ACTIONS_ENABLED === 'true' && snapshot.flags.adaptive_review?.enabled;
  if (post && data.action) {
    if (!canAdopt || data.confirmed !== true) return fail(403);
    return adoption(db, user, data, ok, fail);
  }
  if (data.report) {
    const report = await db.prepare(`SELECT ${columns},snapshot,report FROM task82_reports
      WHERE id=? AND user_id=? AND language=? AND status='ready'`).bind(Number(data.report), user, language).first();
    if (!report) return fail(404);
    const source = JSON.parse(report.snapshot);
    let suggestions = [];
    if (canAdopt) {
      const { results } = await db.prepare(`SELECT topic FROM task82_actions WHERE report_id=?
        UNION SELECT topic FROM task82_pending WHERE user_id=? AND language=?`).bind(report.id, user, language).all();
      suggestions = source.weak.filter((w) => POINTS_BY_ID.get(w.id)?.language === language)
        .map((w) => ({ id: w.id, label: w.label, used: results.some((p) => p.topic === w.id) }));
    }
    return ok({ enabled: true, report: { ...report, snapshot: source }, suggestions });
  }
  const stats = await diagnosisProgress(db, user, language, data);
  const model = data.days || data.skill ? null : await modelFor(context, actor);
  if (post) {
    if (!model || model.id !== data.model || !stats.attempts || data.cursor !== stats.cursor) return fail(409);
    const reason = await generate(context, actor, stats, model.id, data.locale);
    if (reason) return err(reason, 'GPT unavailable', 409);
  }
  const { results } = await db.prepare(`SELECT ${columns} FROM task82_reports
    WHERE user_id=? AND language=? AND id<? ORDER BY id DESC LIMIT 11`)
    .bind(user, language, Number(data.before || Number.MAX_SAFE_INTEGER)).all();
  const current = model && await db.prepare(`SELECT ${columns} FROM task82_reports
    WHERE user_id=? AND language=? AND model=? AND cursor=?`).bind(user, language, model.id, stats.cursor).first();
  return ok({
    enabled: true,
    stats,
    model,
    pending: canAdopt ? await diagnosisQueue(db, user, language) : [],
    current: current && visible(current),
    history: results.slice(0, 10).map(visible),
    more: results.length > 10,
  });
}
