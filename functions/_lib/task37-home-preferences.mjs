import { WIDGET_IDS, WIDGET_MODES, sanitizeHomeShortcuts, sanitizeWorkspaceBento } from '../../js/core/home-widget-layout.js';
import { requireAllowedFields } from './task12-model.mjs';
import { fail, first } from './task27-store.mjs';

// Share the layout catalog with the browser. Never store card data, commands,
// raw geometry, or other arbitrary fields from a browser's local record.
function validatedPreferences(input) {
  requireAllowedFields(input, new Set(['workspace', 'quickShortcuts', 'contentModes', 'privacy']));
  const workspace = sanitizeWorkspaceBento(input.workspace);
  requireAllowedFields(input.workspace, new Set(Object.keys(workspace)));
  const quickShortcuts = sanitizeHomeShortcuts(input.quickShortcuts);
  requireAllowedFields(input.contentModes, new Set(WIDGET_IDS));
  if (typeof input.privacy !== 'boolean'
      || WIDGET_IDS.some(id => typeof input.contentModes[id] !== 'string' || !Object.hasOwn(WIDGET_MODES[id], input.contentModes[id]))
      || JSON.stringify(input.quickShortcuts) !== JSON.stringify(quickShortcuts)
      || Object.keys(workspace).some(key => JSON.stringify(input.workspace[key]) !== JSON.stringify(workspace[key]))) {
    fail('home_preferences_invalid', '首页偏好无效，请刷新后重试');
  }
  const contentModes = Object.fromEntries(WIDGET_IDS.map(id => [id, input.contentModes[id]]));
  return { workspace, quickShortcuts, contentModes, privacy: input.privacy };
}

export async function getHomePreferences(context, account) {
  const row = await first(context.env.WYJ_DB,
    'SELECT revision,preferences_json FROM task37_home_preferences WHERE user_id=?1', [account.id]);
  return { owner_id: account.id, revision: row?.revision ?? 0, preferences: row ? JSON.parse(row.preferences_json) : null };
}

export async function saveHomePreferences(context, account, input) {
  if (input.owner_id !== account.id) fail('account_changed', '账户已切换，请重新打开首页', 409);
  const base = input.base_revision;
  if (!Number.isSafeInteger(base) || base < 0) fail('home_revision_invalid', '首页偏好版本无效');
  const json = JSON.stringify(validatedPreferences(input.preferences));
  const db = context.env.WYJ_DB;
  const result = base === 0
    ? await db.prepare(`INSERT INTO task37_home_preferences (user_id,revision,preferences_json)
        SELECT id,1,?2 FROM task12_users WHERE id=?1 AND deleted=0 AND banned=0
        ON CONFLICT(user_id) DO NOTHING`).bind(account.id, json).run()
    : await db.prepare(`UPDATE task37_home_preferences
        SET revision=revision+1,preferences_json=?2,updated_at=CURRENT_TIMESTAMP
        WHERE user_id=?1 AND revision=?3
          AND EXISTS (SELECT 1 FROM task12_users WHERE id=?1 AND deleted=0 AND banned=0)`).bind(account.id, json, base).run();
  if (result.meta.changes === 1) return { owner_id: account.id, revision: base + 1 };

  // A previous write may have succeeded but lost its response.
  const current = await getHomePreferences(context, account);
  if (current.revision === base + 1 && JSON.stringify(current.preferences) === json) {
    return { owner_id: account.id, revision: current.revision };
  }
  fail('home_preferences_conflict', '其他设备已更新首页，请先选择保留的布局', 409);
}
