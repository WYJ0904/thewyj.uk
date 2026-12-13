import { fail, first } from './task27-store.mjs';
import { supportedLanguage } from '../../js/core/locale.js';

export async function getDisplayLanguage(context, account) {
  const row = await first(context.env.WYJ_DB,
    'SELECT locale, revision FROM task45_display_language WHERE user_id=?1', [account.id]);
  return { owner_id: account.id, locale: row?.locale ?? null, revision: row?.revision ?? 0 };
}

export async function saveDisplayLanguage(context, account, input) {
  if (input.owner_id !== account.id) fail('account_changed', '账户已切换，请重新选择语言', 409);
  const { locale, base_revision: base } = input;
  if (!supportedLanguage(locale)) fail('locale_invalid', '请选择支持的界面语言');
  if (!Number.isSafeInteger(base) || base < 0) fail('locale_revision_invalid', '语言偏好版本无效');
  const db = context.env.WYJ_DB;
  const result = base === 0
    ? await db.prepare(`INSERT INTO task45_display_language(user_id,locale,revision)
        SELECT id,?2,1 FROM task12_users WHERE id=?1 AND deleted=0 AND banned=0
        ON CONFLICT(user_id) DO NOTHING`).bind(account.id, locale).run()
    : await db.prepare(`UPDATE task45_display_language SET locale=?2, revision=revision+1
        WHERE user_id=?1 AND revision=?3 AND EXISTS
        (SELECT 1 FROM task12_users WHERE id=?1 AND deleted=0 AND banned=0)`).bind(account.id, locale, base).run();
  if (result.meta.changes === 1) return { owner_id: account.id, locale, revision: base + 1 };
  const current = await getDisplayLanguage(context, account);
  if (current.locale === locale && current.revision === base + 1) return current;
  fail('locale_conflict', '其他设备已更改界面语言，请确认要使用的语言', 409);
}
