import { t } from '../core/i18n.js?release=20261219-aeris-commerce-integration';
import { messages } from '../core/messages.js?release=20261219-aeris-commerce-integration';
export const DEFAULT_PAYMENT_METHODS = Object.freeze([
  Object.freeze({ code: "wechat", name: messages['checkout.wechat'][0] }),
  Object.freeze({ code: "alipay", name: messages['checkout.alipay'][0] }),
]);

export function normalizedPaymentMethod(value, methods = DEFAULT_PAYMENT_METHODS) {
  const method = String(value || "").trim().toLowerCase();
  const allowed = methods.length ? methods.map((item) => item.code) : DEFAULT_PAYMENT_METHODS.map((item) => item.code);
  return allowed.includes(method) ? method : "";
}

export function paymentMethodLabel(value, methods = DEFAULT_PAYMENT_METHODS) {
  const method = normalizedPaymentMethod(value, methods);
  if (method === 'wallet') return t('member.wallet');
  const entry = methods.find(item => item.code===method);
  const label = method==='wechat'?'checkout.wechat':method==='alipay'?'checkout.alipay':'';
  if (label && (!entry?.name || entry.name===messages[label][0])) return t(label);
  return entry?.name
    || DEFAULT_PAYMENT_METHODS.find((item) => item.code === method)?.name
    || t('checkout.unselected');
}

export function paymentStatusLabel(status) {
  return {
    pending_payment: t('checkout.unpaid'),
    user_paid: t('checkout.notified'),
    processing: t('checkout.reviewer'),
    approved: t('checkout.opened'),
    rejected: t('admin.rejected'),
    expired: t('checkout.expiredOrder'),
    cancelled: t('checkout.closed'),
  }[status] || status || t('ideas.unknown');
}

export function rechargeStatusLabel(status) {
  return {
    pending: t('admin.open'),
    pending_payment: t('checkout.userPayment'),
    user_paid: t('checkout.reported'),
    processing: t('checkout.verifying'),
    activated: t('checkout.opened'),
    approved: t('checkout.opened'),
    rejected: t('admin.rejected'),
    expired: t('checkout.ended'),
    cancelled: t('checkout.userCancelled'),
  }[status] || status || t('ideas.unknown');
}
