import { formatNumber } from '../core/locale.js?release=20261221-aeris-v70-accounts';
import { t } from '../core/i18n.js?release=20261221-aeris-v70-accounts';
import { currencyDigits, moneyText, SUPPORTED_CURRENCIES } from './money.js?release=20261221-aeris-v70-accounts';

export function formatFinanceMoney(minor, currency) {
  try {
    const effectiveCurrency = arguments.length < 2 ? 'CNY' : currency;
    if (!effectiveCurrency || !SUPPORTED_CURRENCIES.includes(effectiveCurrency)) {
      return t('finance.review', { currency: effectiveCurrency || t('finance.unknown') });
    }
    const digits = currencyDigits(effectiveCurrency);
    const amount = moneyText(minor ?? 0, effectiveCurrency);
    return formatNumber(amount, {
      style: 'currency', currency: effectiveCurrency,
      minimumFractionDigits: digits, maximumFractionDigits: digits,
    });
  } catch (_) { return t('finance.review', { currency: currency || t('finance.unknown') }); }
}
