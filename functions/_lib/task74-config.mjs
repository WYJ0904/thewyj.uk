import {
  Task74Error,
  appendTask74Audit,
  canonicalJson,
  consumeConfirmationToken,
  isoNow,
  issueConfirmationToken,
  requireTask74StepUp,
  sha256Hex,
  signedDsAdminControl,
} from './task74-common.mjs';

import {
  BASELINE_COMMERCIAL_CONFIG as SHARED_BASELINE,
  CONFIG_FIELD_REGISTRY,
  resolveRetentionPolicy,
} from './task74-config-runtime.mjs';

export const BASELINE_COMMERCIAL_CONFIG = SHARED_BASELINE;
export { CONFIG_FIELD_REGISTRY };

// The Task73 trigger only accepts a currently active root owner. Check before
// sending the DS version, then commit its policy revision in the activation batch.
async function policyStatements(db, actorId, config, reason) {
  const ret = resolveRetentionPolicy(config);
  const current = await db.prepare('SELECT * FROM task73_policy ORDER BY revision DESC LIMIT 1').first();
  if (!current) throw new Task74Error('policy_unavailable', '账户保留策略不可用', 503);
  if (current.standard === ret.freeDays && current.specialty === ret.specialtyDays
      && current.full_month === ret.fullMonthlyDays && (current.notice_days ?? 7) === ret.warningDaysBeforeDeletion) return [];
  const owner = await db.prepare("SELECT 1 FROM task12_users WHERE id=? AND role='super_admin' AND deleted=0 AND banned=0").bind(actorId).first();
  if (!owner) throw new Task74Error('policy_owner_required', '账户保留策略仅允许根所有者修改', 403);
  if (current.notice_days == null) throw new Task74Error('policy_unavailable', '账户保留策略尚未升级', 503);
  return [db.prepare(`INSERT INTO task73_policy(standard,specialty,full_month,notice_days,actor,reason)
    VALUES(CASE WHEN (SELECT max(revision) FROM task73_policy)=?1 THEN ?2 END,?3,?4,?5,?6,?7)`)
    .bind(current.revision,ret.freeDays,ret.specialtyDays,ret.fullMonthlyDays,ret.warningDaysBeforeDeletion,actorId,reason.slice(0,240))];
}

export function validateCommercialConfig(config) {
  const errors = [];
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    return { valid: false, errors: ['config_must_be_object'] };
  }
  // Validate against the same registry as the editor, including drafts saved before rollout.
  for (const field of CONFIG_FIELD_REGISTRY) {
    const [group,key] = field.key.split('.');
    const value = config[group]?.[key];
    if (!field.editable) {
      if (value !== BASELINE_COMMERCIAL_CONFIG[group][key]) errors.push('locked_' + field.key);
      continue;
    }
    const decimal = /factor|multiplier/.test(field.unit);
    if (!(decimal ? Number.isFinite(value) : Number.isSafeInteger(value))
      || value < (field.min ?? 0) || value > (field.max ?? Number.MAX_SAFE_INTEGER)) errors.push('invalid_' + field.key);
  }
  const m = config.membership || {};
  if (m.lifetimePublicSaleEnabled === true) errors.push('lifetime_public_sale_forbidden');
  for (const field of ['specialtyMonthlyCents', 'dualLanguageMonthlyCents', 'allAccessMonthlyCents']) {
    if (m[field] !== undefined && (!Number.isSafeInteger(m[field]) || m[field] <= 0 || m[field] > 100_000_00)) {
      errors.push(`invalid_${field}`);
    }
  }
  const r = config.recharge || {};
  if (r.standardBonus888Micros % 10000 || r.memberBonus888Micros % 10000) errors.push('recharge_bonus_whole_cents_required');
  if (r.defaultGiftExpiryDays !== undefined && (!Number.isSafeInteger(r.defaultGiftExpiryDays) || r.defaultGiftExpiryDays < 1 || r.defaultGiftExpiryDays > 3650)) {
    errors.push('invalid_defaultGiftExpiryDays');
  }
  const ai = config.ai || {};
  if (ai.openaiGrantHardCapUsd !== undefined && (typeof ai.openaiGrantHardCapUsd !== 'number' || ai.openaiGrantHardCapUsd > 100 || ai.openaiGrantHardCapUsd <= 0)) {
    errors.push('openai_hard_cap_exceeded');
  }
  if (ai.allowCashBackfillForOpenAiGrant === true) errors.push('cash_backfill_forbidden');
  if (ai.billingMultiplier !== undefined && (typeof ai.billingMultiplier !== 'number' || ai.billingMultiplier <= 0 || ai.billingMultiplier > 10)) {
    errors.push('invalid_ai_billing_multiplier');
  }
  if (ai.memberDiscountMultiplier !== undefined && (typeof ai.memberDiscountMultiplier !== 'number' || ai.memberDiscountMultiplier <= 0 || ai.memberDiscountMultiplier > 1)) {
    errors.push('invalid_member_discount_multiplier');
  }
  const s = config.storage || {};
  if (s.expansionStepGb !== undefined && s.expansionStepGb !== 10) errors.push('expansion_step_must_be_10gb');
  if (s.protectionDays !== undefined && (!Number.isSafeInteger(s.protectionDays) || s.protectionDays < 30)) {
    errors.push('protection_days_below_minimum');
  }
  if (s.minExpansionGb % 10 !== 0 || s.maxExpansionGb % 10 !== 0 || s.minExpansionGb > s.maxExpansionGb) {
    errors.push('invalid_expansion_range');
  }
  const ret = config.retention || {};
  if (ret.freeDays !== undefined && (!Number.isSafeInteger(ret.freeDays) || ret.freeDays < 180)) {
    errors.push('retention_free_days_below_minimum');
  }
  if (ret.specialtyDays !== undefined && (!Number.isSafeInteger(ret.specialtyDays) || ret.specialtyDays < 240)) {
    errors.push('retention_specialty_days_below_minimum');
  }
  if (ret.fullMonthlyDays !== undefined && (!Number.isSafeInteger(ret.fullMonthlyDays) || ret.fullMonthlyDays < 365)) {
    errors.push('retention_full_days_below_minimum');
  }
  if (ret.warningDaysBeforeDeletion !== undefined && (!Number.isSafeInteger(ret.warningDaysBeforeDeletion) || ret.warningDaysBeforeDeletion < 1 || ret.warningDaysBeforeDeletion > 90)) {
    errors.push('invalid_warning_days_before_deletion');
  }
  if (ret.backupGeneralDays !== undefined && (!Number.isSafeInteger(ret.backupGeneralDays) || ret.backupGeneralDays < 30)) {
    errors.push('backup_general_days_below_minimum');
  }
  if (ret.backupFinanceDays !== undefined && (!Number.isSafeInteger(ret.backupFinanceDays) || ret.backupFinanceDays < 180)) {
    errors.push('backup_finance_days_below_minimum');
  }
  if (ret.freeDays > ret.specialtyDays || ret.specialtyDays > ret.fullMonthlyDays || ret.fullMonthlyDays > 36500
    || ret.backupGeneralDays > 36500 || ret.backupFinanceDays > 36500 || ret.backupGeneralDays > ret.backupFinanceDays) {
    errors.push('invalid_retention_order');
  }
  const sec = config.security || {};
  if (sec.allowRootDemotion === true || sec.allowRootDeletion === true) errors.push('root_protection_immutable');
  if (sec.minPasswordLength !== undefined && (!Number.isSafeInteger(sec.minPasswordLength) || sec.minPasswordLength < 8)) {
    errors.push('password_min_length_violation');
  }
  const priv = config.privacy || {};
  if (priv.allowPrivateToPublicByConfig === true) errors.push('private_to_public_forbidden');
  if (priv.allowE2eeDecryptionByAdmin === true) errors.push('e2ee_decryption_forbidden');
  return { valid: errors.length === 0, errors };
}

export function computeConfigDiff(base, next, prefix = '') {
  const changes = [];
  const keys = new Set([...Object.keys(base || {}), ...Object.keys(next || {})]);
  for (const key of [...keys].sort()) {
    const path = prefix ? `${prefix}.${key}` : key;
    const bv = base?.[key];
    const nv = next?.[key];
    if (bv && nv && typeof bv === 'object' && typeof nv === 'object' && !Array.isArray(bv) && !Array.isArray(nv)) {
      changes.push(...computeConfigDiff(bv, nv, path));
    } else if (canonicalJson(bv) !== canonicalJson(nv)) {
      changes.push({ path, before: bv ?? null, after: nv ?? null });
    }
  }
  return changes;
}

function mergeConfig(base, patch) {
  const out = structuredClone(base);
  if (!patch || typeof patch !== 'object') return out;
  for (const [k, v] of Object.entries(patch)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object') {
      out[k] = mergeConfig(out[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

async function recordConfigAudit(db, actor, { configId, versionNumber, action, reason, meta, requestId }) {
  await db.prepare(`INSERT INTO task74_config_audit
    (id,config_id,version_number,action,actor_user_id,actor_username,reason,meta_json,request_id,created_at)
    VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)`).bind(
    `t74cfgaud_${crypto.randomUUID()}`, configId, versionNumber, action,
    actor.id, actor.username || '', reason || '', JSON.stringify(meta || {}),
    requestId || '', isoNow(),
  ).run();
}

export async function getEffectiveCommercialConfig(db, atIso = isoNow()) {
  const row = await db.prepare(`SELECT * FROM task74_config_versions
    WHERE status='active'
      AND (effective_at = '' OR effective_at <= ?1)
    ORDER BY version_number DESC LIMIT 1`).bind(atIso).first();
  if (!row) {
    return {
      id: 'baseline-v0',
      versionNumber: 0,
      status: 'baseline',
      scope: 'both',
      config: structuredClone(BASELINE_COMMERCIAL_CONFIG),
      configSha256: await sha256Hex(canonicalJson(BASELINE_COMMERCIAL_CONFIG)),
      effectiveAt: '',
    };
  }
  return {
    id: row.id,
    versionNumber: row.version_number,
    status: row.status,
    scope: row.scope,
    config: JSON.parse(row.config_json),
    configSha256: row.config_sha256,
    effectiveAt: row.effective_at,
    dsSyncStatus: row.ds_sync_status,
  };
}

export async function listConfigVersions(db) {
  const active = await getEffectiveCommercialConfig(db);
  const { results: versions } = await db.prepare(
    'SELECT * FROM task74_config_versions ORDER BY version_number DESC LIMIT 100',
  ).all();
  const { results: audits } = await db.prepare(
    'SELECT * FROM task74_config_audit ORDER BY created_at DESC LIMIT 100',
  ).all();
  return {
    active,
    editable: true,
    connected: true,
    fieldRegistry: CONFIG_FIELD_REGISTRY,
    baseline: BASELINE_COMMERCIAL_CONFIG,
    versions: versions.map(r => ({
      id: r.id,
      versionNumber: r.version_number,
      status: r.status,
      scope: r.scope,
      config: JSON.parse(r.config_json),
      configSha256: r.config_sha256,
      diff: JSON.parse(r.diff_json || '[]'),
      impact: JSON.parse(r.impact_json || '{}'),
      reason: r.reason,
      effectiveAt: r.effective_at,
      parentVersion: r.parent_version,
      rollbackFromVersion: r.rollback_from_version,
      createdBy: r.created_by,
      publishedBy: r.published_by,
      dsSyncStatus: r.ds_sync_status,
      dsSyncReceipt: JSON.parse(r.ds_sync_receipt_json || '{}'),
      createdAt: r.created_at,
      publishedAt: r.published_at,
    })),
    audits,
  };
}

export async function createOrUpdateConfigDraft(db, actor, payload, requestId) {
  const current = await getEffectiveCommercialConfig(db);
  const scope = ['aeris', 'ds', 'both'].includes(payload.scope) ? payload.scope : 'both';
  const reason = typeof payload.reason === 'string' ? payload.reason.trim().slice(0, 500) : '';
  const merged = payload.patch ? mergeConfig(current.config, payload.patch) : (payload.config || current.config);
  const validation = validateCommercialConfig(merged);
  if (!validation.valid) {
    throw new Task74Error('config_validation_failed', `配置校验失败: ${validation.errors.join(', ')}`, 400);
  }
  const canonical = canonicalJson(merged);
  const configSha256 = await sha256Hex(canonical);
  const diff = computeConfigDiff(current.config, merged);
  const impact = {
    changedFields: diff.length,
    historicalOrdersAffected: false,
    inFlightQuotesAffected: false,
    requiresDsSync: scope === 'ds' || scope === 'both',
    destructiveDeletionTriggered: false,
  };
  const now = isoNow();
  if (payload.draftId) {
    const existing = await db.prepare('SELECT * FROM task74_config_versions WHERE id=?1').bind(payload.draftId).first();
    if (!existing) throw new Task74Error('draft_not_found', '配置草稿不存在', 404);
    if (existing.status !== 'draft') throw new Task74Error('draft_not_editable', '仅草稿状态可编辑', 409);
    await db.prepare(`UPDATE task74_config_versions
      SET scope=?2,config_json=?3,config_sha256=?4,diff_json=?5,impact_json=?6,reason=?7,updated_at=?8
      WHERE id=?1 AND status='draft'`).bind(
      payload.draftId, scope, canonical, configSha256, JSON.stringify(diff),
      JSON.stringify(impact), reason, now,
    ).run();
    await recordConfigAudit(db, actor, {
      configId: payload.draftId, versionNumber: existing.version_number, action: 'draft_update',
      reason, meta: { changedFields: diff.length, configSha256 }, requestId,
    });
    return { id: payload.draftId, versionNumber: existing.version_number, status: 'draft', scope, config: merged, configSha256, diff, impact };
  }
  const maxVer = Number((await db.prepare('SELECT coalesce(max(version_number),0) AS v FROM task74_config_versions').first())?.v || 0);
  const versionNumber = maxVer + 1;
  const id = `t74cfg_v${versionNumber}_${crypto.randomUUID().slice(0, 8)}`;
  await db.prepare(`INSERT INTO task74_config_versions
    (id,version_number,status,scope,config_json,config_sha256,diff_json,impact_json,reason,
     parent_version,created_by,ds_sync_status,created_at,updated_at)
    VALUES(?1,?2,'draft',?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?12)`).bind(
    id, versionNumber, scope, canonical, configSha256, JSON.stringify(diff),
    JSON.stringify(impact), reason, current.versionNumber || null, actor.id,
    scope === 'aeris' ? 'not_required' : 'pending', now,
  ).run();
  await recordConfigAudit(db, actor, {
    configId: id, versionNumber, action: 'draft_create', reason,
    meta: { changedFields: diff.length, configSha256, scope }, requestId,
  });
  await appendTask74Audit(db, actor, {
    domain: 'config', action: 'draft_create', targetType: 'config_version', targetId: id,
    reason, payload: { versionNumber, scope, configSha256 }, requestId,
  });
  return { id, versionNumber, status: 'draft', scope, config: merged, configSha256, diff, impact };
}

export async function previewConfigPublish(context, actor, draftId, effectiveAt = '') {
  const db = context.env.WYJ_DB;
  const row = await db.prepare('SELECT * FROM task74_config_versions WHERE id=?1').bind(draftId).first();
  if (!row) throw new Task74Error('draft_not_found', '配置草稿不存在', 404);
  if (row.status !== 'draft') throw new Task74Error('draft_not_publishable', '该版本不是可发布草稿', 409);
  const config = JSON.parse(row.config_json);
  const validation = validateCommercialConfig(config);
  if (!validation.valid) {
    throw new Task74Error('config_validation_failed', `配置校验失败: ${validation.errors.join(', ')}`, 400);
  }
  const active = await getEffectiveCommercialConfig(db);
  const diff = computeConfigDiff(active.config, config);
  const effectiveIso = effectiveAt ? new Date(effectiveAt).toISOString() : '';
  if (effectiveAt && !Number.isFinite(Date.parse(effectiveAt))) {
    throw new Task74Error('invalid_effective_at', '生效时间无效', 400);
  }
  const preview = {
    draftId: row.id,
    versionNumber: row.version_number,
    scope: row.scope,
    configSha256: row.config_sha256,
    baseVersion: active.versionNumber,
    diff,
    effectiveAt: effectiveIso,
    impact: {
      historicalOrdersAffected: false,
      inFlightQuotesAffected: false,
      requiresDsSync: row.scope !== 'aeris',
      destructiveDeletionTriggered: false,
    },
  };
  const confirmation = await issueConfirmationToken(context, actor, 'config_publish', {
    draftId: row.id,
    configSha256: row.config_sha256,
    effectiveAt: effectiveIso,
  }, preview);
  return { preview, ...confirmation };
}

async function emitConfigFailureAlert(db, draftId, versionNumber, errorCode) {
  const now = isoNow();
  const dedupKey = `config_publish_failed:v${versionNumber}`;
  const existing = await db.prepare(
    "SELECT id FROM task74_alert_events WHERE dedup_key=?1 AND status IN ('open','acknowledged','escalated')",
  ).bind(dedupKey).first();
  if (existing) {
    await db.prepare(`UPDATE task74_alert_events
      SET occurrence_count=occurrence_count+1,last_seen_at=?2,updated_at=?2,summary=?3 WHERE id=?1`)
      .bind(existing.id, now, `配置版本 v${versionNumber} 双站同步失败 (${errorCode})，已保留上一可信版本`).run();
    return;
  }
  await db.prepare(`INSERT INTO task74_alert_events
    (id,dedup_key,source_domain,severity,status,title,summary,first_seen_at,last_seen_at,related_type,related_id,meta_json,updated_at)
    VALUES(?1,?2,'config','critical','open',?3,?4,?5,?5,'config_version',?6,?7,?5)`).bind(
    `t74alt_${crypto.randomUUID()}`, dedupKey,
    `动态配置双站同步失败 (v${versionNumber})`,
    `配置版本 v${versionNumber} 同步 DS 失败 (${errorCode})，已 fail-safe 维持上一可信版本`,
    now, draftId, JSON.stringify({ errorCode, versionNumber }),
  ).run();
}

export async function publishConfigDraft(context, actor, payload, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const draftId = String(payload.draftId || '');
  const reason = typeof payload.reason === 'string' ? payload.reason.trim() : '';
  const effectiveAt = payload.effectiveAt ? new Date(payload.effectiveAt).toISOString() : '';
  if (reason.length < 3) throw new Task74Error('reason_required', '请填写发布理由（至少3个字符）', 400);
  const row = await db.prepare('SELECT * FROM task74_config_versions WHERE id=?1').bind(draftId).first();
  if (!row) throw new Task74Error('draft_not_found', '配置草稿不存在', 404);
  if (row.status !== 'draft') throw new Task74Error('draft_not_publishable', '该版本不是可发布草稿', 409);

  await consumeConfirmationToken(context, actor, 'config_publish', {
    draftId: row.id,
    configSha256: row.config_sha256,
    effectiveAt,
  }, payload.confirmationToken, payload.confirm);
  await requireTask74StepUp(context, actor, payload.grant, `config_publish:${row.id}`);

  const config = JSON.parse(row.config_json);
  if (!validateCommercialConfig(config).valid) throw new Task74Error('config_validation_failed', '配置包含不可用的参数', 400);
  const nowMs = Date.now();
  const effectiveMs = effectiveAt ? Date.parse(effectiveAt) : nowMs;
  const policy = await policyStatements(db, actor.id, config, reason);
  const isScheduled = effectiveMs > nowMs + 5_000;
  const targetStatus = isScheduled ? 'scheduled' : 'active';
  const now = isoNow();
  const requestId = String(context.data?.requestId || '');

  let dsSyncStatus = row.scope === 'aeris' ? 'not_required' : 'pending';
  let dsReceipt = {};
  if (row.scope !== 'aeris') {
    const syncRes = await signedDsAdminControl(context.env, 'aeris-admin-config-v1', {
      action: 'publish',
      versionNumber: row.version_number,
      configId: row.id,
      scope: row.scope,
      config,
      configSha256: row.config_sha256,
      effectiveAt: effectiveMs,
      sourceVersion: row.parent_version,
      actorSubject: actor.id,
      reason,
      requestId,
    }, { transport });
    if (!syncRes.ok || syncRes.versionNumber !== row.version_number || syncRes.configSha256 !== row.config_sha256) {
      dsSyncStatus = 'failed';
      dsReceipt = { error: syncRes.error || 'UNAVAILABLE' };
      await db.prepare(`UPDATE task74_config_versions
        SET status='publish_failed',ds_sync_status='failed',ds_sync_receipt_json=?2,reason=?3,updated_at=?4
        WHERE id=?1`).bind(row.id, JSON.stringify(dsReceipt), reason, now).run();
      await recordConfigAudit(db, actor, {
        configId: row.id, versionNumber: row.version_number, action: 'publish_failed',
        reason, meta: dsReceipt, requestId,
      });
      await emitConfigFailureAlert(db, row.id, row.version_number, dsReceipt.error);
      await appendTask74Audit(db, actor, {
        domain: 'config', action: 'publish_failed', targetType: 'config_version', targetId: row.id,
        success: false, reason, payload: { versionNumber: row.version_number, error: dsReceipt.error }, requestId,
      });
      throw new Task74Error('ds_config_sync_failed', `DS 配置同步失败 (${dsReceipt.error})，已保留上一可信版本`, 502, true);
    }
    dsSyncStatus = 'synced';
    dsReceipt = { versionNumber: syncRes.versionNumber, configSha256: syncRes.configSha256, status: syncRes.status, appliedAt: syncRes.appliedAt };
  }

  const stmts = [];
  if (!isScheduled) {
    stmts.push(db.prepare("UPDATE task74_config_versions SET status='superseded',updated_at=?1 WHERE status IN ('active','scheduled')").bind(now));
  }
  stmts.push(db.prepare(`UPDATE task74_config_versions
    SET status=?2,effective_at=?3,reason=?4,published_by=?5,published_at=?6,
        ds_sync_status=?7,ds_sync_receipt_json=?8,updated_at=?6
    WHERE id=?1`).bind(
    row.id, targetStatus, effectiveAt || now, reason, actor.id, now,
    dsSyncStatus, JSON.stringify(dsReceipt),
  ));
  if (!isScheduled) stmts.push(...policy);
  await db.batch(stmts);
  await recordConfigAudit(db, actor, {
    configId: row.id, versionNumber: row.version_number, action: isScheduled ? 'scheduled' : 'published',
    reason, meta: { configSha256: row.config_sha256, effectiveAt: effectiveAt || now, dsSyncStatus }, requestId,
  });
  await appendTask74Audit(db, actor, {
    domain: 'config', action: isScheduled ? 'schedule' : 'publish', targetType: 'config_version', targetId: row.id,
    reason, payload: { versionNumber: row.version_number, configSha256: row.config_sha256, dsSyncStatus }, requestId,
  });
  return {
    id: row.id,
    versionNumber: row.version_number,
    status: targetStatus,
    configSha256: row.config_sha256,
    effectiveAt: effectiveAt || now,
    dsSyncStatus,
    dsSyncReceipt: dsReceipt,
  };
}

export async function applyDueScheduledConfigs(env, { transport = fetch } = {}) {
  const db = env.WYJ_DB;
  const now = isoNow();
  const due = await db.prepare(`SELECT * FROM task74_config_versions
    WHERE status='scheduled' AND effective_at <= ?1
    ORDER BY version_number DESC LIMIT 1`).bind(now).first();
  if (!due) return { applied: false };
  if (!validateCommercialConfig(JSON.parse(due.config_json)).valid) throw new Task74Error('config_validation_failed', '定时配置不符合当前约束', 409);
  const policy = await policyStatements(db, due.published_by, JSON.parse(due.config_json), due.reason);
  if (due.scope !== 'aeris') {
    const sync = await signedDsAdminControl(env, 'aeris-admin-config-v1', {
      action: 'apply_scheduled', actorSubject: 'system', versionNumber: due.version_number, configSha256: due.config_sha256,
    }, { transport });
    if (!sync.ok || sync.active?.versionNumber !== due.version_number || sync.active?.configSha256 !== due.config_sha256) {
      await emitConfigFailureAlert(db, due.id, due.version_number, sync.error || 'VERSION_CONFLICT');
      throw new Task74Error('ds_config_sync_failed', 'DS 同步未确认，保留上一生效版本', 502, true);
    }
  }
  await db.batch([
    db.prepare("UPDATE task74_config_versions SET status='superseded',updated_at=?1 WHERE status IN ('active','scheduled') AND version_number < ?2")
      .bind(now, due.version_number),
    db.prepare("UPDATE task74_config_versions SET status='active',updated_at=?1 WHERE id=?2")
      .bind(now, due.id),
    ...policy,
  ]);
  await recordConfigAudit(db, { id: 'system', username: 'system' }, {
    configId: due.id, versionNumber: due.version_number, action: 'scheduled_activated',
    reason: '到达定时生效时间', meta: { configSha256: due.config_sha256 }, requestId: '',
  });
  return { applied: true, id: due.id, versionNumber: due.version_number, configSha256: due.config_sha256 };
}

export async function rollbackConfigVersion(context, actor, payload, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const targetVersionNumber = Number(payload.targetVersionNumber);
  const reason = typeof payload.reason === 'string' ? payload.reason.trim() : '';
  if (!Number.isSafeInteger(targetVersionNumber) || targetVersionNumber < 0) {
    throw new Task74Error('invalid_version', '回退目标版本号无效', 400);
  }
  if (reason.length < 3) throw new Task74Error('reason_required', '请填写回退理由', 400);
  await requireTask74StepUp(context, actor, payload.grant, `config_rollback:${targetVersionNumber}`);

  let sourceConfig = BASELINE_COMMERCIAL_CONFIG;
  let scope = 'both';
  if (targetVersionNumber > 0) {
    const targetRow = await db.prepare('SELECT * FROM task74_config_versions WHERE version_number=?1')
      .bind(targetVersionNumber).first();
    if (!targetRow) throw new Task74Error('version_not_found', '目标版本不存在', 404);
    if (targetRow.status !== 'superseded' || !targetRow.published_at) throw new Task74Error('version_not_published', '只能回退已发布的版本', 409);
    sourceConfig = JSON.parse(targetRow.config_json);
    if (!validateCommercialConfig(sourceConfig).valid) throw new Task74Error('config_validation_failed', '历史配置不符合当前约束', 409);
    scope = targetRow.scope;
  }
  const active = await getEffectiveCommercialConfig(db);
  const maxVer = Number((await db.prepare('SELECT coalesce(max(version_number),0) AS v FROM task74_config_versions').first())?.v || 0);
  const newVersionNumber = maxVer + 1;
  const canonical = canonicalJson(sourceConfig);
  const configSha256 = await sha256Hex(canonical);
  const policy = await policyStatements(db, actor.id, sourceConfig, reason);
  const diff = computeConfigDiff(active.config, sourceConfig);
  const id = `t74cfg_v${newVersionNumber}_rb_${crypto.randomUUID().slice(0, 6)}`;
  const now = isoNow();
  const requestId = String(context.data?.requestId || '');

  let dsSyncStatus = scope === 'aeris' ? 'not_required' : 'synced';
  let dsReceipt = {};
  if (scope !== 'aeris') {
    const syncRes = await signedDsAdminControl(context.env, 'aeris-admin-config-v1', {
      action: 'rollback',
      versionNumber: newVersionNumber,
      configId: id,
      scope,
      config: sourceConfig,
      configSha256,
      effectiveAt: Date.now(),
      sourceVersion: targetVersionNumber || null,
      actorSubject: actor.id,
      reason,
      requestId,
    }, { transport });
    if (!syncRes.ok || syncRes.versionNumber !== newVersionNumber || syncRes.configSha256 !== configSha256) {
      await emitConfigFailureAlert(db, id, newVersionNumber, syncRes.error || 'UNAVAILABLE');
      throw new Task74Error('ds_config_sync_failed', `DS 回退同步失败 (${syncRes.error || 'UNAVAILABLE'})`, 502, true);
    }
    dsReceipt = { versionNumber: syncRes.versionNumber, configSha256: syncRes.configSha256 };
  }

  await db.batch([
    db.prepare("UPDATE task74_config_versions SET status='superseded',updated_at=?1 WHERE status IN ('active','scheduled')").bind(now),
    db.prepare(`INSERT INTO task74_config_versions
      (id,version_number,status,scope,config_json,config_sha256,diff_json,impact_json,reason,
       effective_at,parent_version,rollback_from_version,created_by,published_by,ds_sync_status,
       ds_sync_receipt_json,created_at,published_at,updated_at)
      VALUES(?1,?2,'active',?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?12,?13,?14,?9,?9,?9)`).bind(
      id, newVersionNumber, scope, canonical, configSha256, JSON.stringify(diff),
      JSON.stringify({ rollbackTo: targetVersionNumber, historicalOrdersAffected: false }),
      reason, now, active.versionNumber || null, targetVersionNumber, actor.id,
      dsSyncStatus, JSON.stringify(dsReceipt),
    ),
    ...policy,
  ]);
  await recordConfigAudit(db, actor, {
    configId: id, versionNumber: newVersionNumber, action: 'rollback',
    reason, meta: { rollbackTo: targetVersionNumber, configSha256, dsSyncStatus }, requestId,
  });
  await appendTask74Audit(db, actor, {
    domain: 'config', action: 'rollback', targetType: 'config_version', targetId: id,
    reason, payload: { newVersionNumber, rollbackTo: targetVersionNumber, configSha256 }, requestId,
  });
  return { id, versionNumber: newVersionNumber, rollbackTo: targetVersionNumber, status: 'active', configSha256, dsSyncStatus };
}
