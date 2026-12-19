import { safeErrorName } from "./server-log.mjs";
import { systemNotificationText } from './task45-notice.mjs';
import { eventCopy } from '../../js/account/event-copy.js';
import { LANGUAGES, supportedLanguage } from '../../js/core/locale.js';
export const EMAIL_BUILD = "task27-email-center-v6.3";

export const DEFAULT_FROM_EMAIL = "noreply@thewyj.uk";
export const DEFAULT_FROM_NAME = "Aeris";
export const SUPPORT_FROM_EMAIL = "support@thewyj.uk";
export const SUPPORT_FROM_NAME = "Aeris Support";
export const DEFAULT_REPLY_TO_EMAIL = "support@thewyj.uk";
export const DEFAULT_REPLY_TO_NAME = "Aeris Support";

export const ALLOWED_SENDER_ADDRESSES = Object.freeze([
  DEFAULT_FROM_EMAIL,
  SUPPORT_FROM_EMAIL,
]);

export const ALLOWED_REPLY_TO_ADDRESSES = Object.freeze([
  DEFAULT_REPLY_TO_EMAIL,
  DEFAULT_FROM_EMAIL,
]);

export const ALLOWED_TRANSACTIONAL_KINDS = Object.freeze([
  "security_notice",
  "account_security_notice",
  "order_status_notice",
  "test_email",
  "owner_ops_test",
  "verification_code",
  "admin_service_notice",
  "email_bind_verification",
  "login_mfa_code",
  "password_reset_notice",
  "password_changed_notice",
  "mfa_changed_notice",
  "session_security_notice",
  "membership_change_notice",
  "system_maintenance_notice",
  "support_reply",
  "support_auto_ack",
]);

const OTP_REDACTED_KINDS = new Set([
  "verification_code",
  "email_bind_verification",
  "login_mfa_code",
]);

const FORBIDDEN_CUSTOM_HEADERS = new Set([
  "from",
  "to",
  "cc",
  "bcc",
  "subject",
  "reply-to",
  "message-id",
  "date",
  "dkim-signature",
  "mime-version",
  "received",
  "return-path",
  "sender",
  "content-type",
  "content-transfer-encoding",
]);

const ALLOWED_STANDARD_CUSTOM_HEADERS = new Set([
  "in-reply-to",
  "references",
  "auto-submitted",
]);

const EMAIL_PATTERN = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
const CONTROL_CHAR_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export class EmailServiceError extends Error {
  constructor(arg1, arg2, arg3, arg4, arg5) {
    // Support both Codex/S0 positional form (message, status, code, retryable, details)
    // and Email Center object form (code, message, status = 400, details = {})
    if (typeof arg2 === "number") {
      const message = String(arg1 || "邮件服务异常");
      const status = Number(arg2) || 400;
      const code = String(arg3 || "email_invalid_request");
      const retryable = Boolean(arg4);
      const details = arg5 && typeof arg5 === "object" ? { ...arg5 } : {};
      super(message);
      this.name = "EmailServiceError";
      this.code = code;
      this.status = status;
      this.retryable = retryable;
      this.details = details;
      return;
    }
    const code = String(arg1 || "email_service_error");
    const message = String(arg2 || "邮件服务异常");
    const status = typeof arg3 === "number" ? arg3 : 400;
    const details = arg4 && typeof arg4 === "object" ? { ...arg4 } : {};
    super(message);
    this.name = "EmailServiceError";
    this.code = code;
    this.status = status;
    this.retryable = Boolean(details.retryable ?? (status >= 500 || status === 429));
    this.details = details;
  }
}

export function emailSendingEnabled(env) {
  return String(env?.EMAIL_SENDING_ENABLED || "").trim().toLowerCase() === "true";
}

export function supportSenderAuthorized(env) {
  return String(env?.EMAIL_SUPPORT_SENDER_AUTHORIZED || "").trim().toLowerCase() === "true";
}

export function emailNativeBindingConfigured(env) {
  return Boolean(env?.EMAIL && typeof env.EMAIL.send === "function");
}

export function resolveEmailTransport(env) {
  const preference = String(env?.EMAIL_TRANSPORT || "").trim().toLowerCase();
  const hasBinding = emailNativeBindingConfigured(env);
  const hasRest = Boolean(
    String(env?.EMAIL_SEND_API_TOKEN || "").trim() &&
    String(env?.EMAIL_CLOUDFLARE_ACCOUNT_ID || "").trim()
  );
  if (preference === "rest" || preference === "cloudflare_rest") {
    if (hasRest) return "cloudflare_rest";
    if (hasBinding) return "workers_binding";
    return "unconfigured";
  }
  if (preference === "binding" || preference === "workers_binding") {
    if (hasBinding) return "workers_binding";
    if (hasRest) return "cloudflare_rest";
    return "unconfigured";
  }
  if (hasBinding) return "workers_binding";
  if (hasRest) return "cloudflare_rest";
  return "unconfigured";
}

export function emailBindingConfigured(env) {
  return resolveEmailTransport(env) !== "unconfigured";
}

export function cleanEmailAddress(value, fieldName = "email") {
  if (typeof value !== "string") {
    throw new EmailServiceError("email_invalid_recipient", `${fieldName} 必须是有效的邮箱字符串`, 400);
  }
  if (/[\r\n\0<>]/.test(value) || CONTROL_CHAR_REGEX.test(value)) {
    throw new EmailServiceError("email_header_injection_rejected", `${fieldName} 包含非法控制字符`, 400);
  }
  const normalized = value.trim().toLowerCase();
  if (!normalized || normalized.length > 254 || normalized.includes("..")) {
    throw new EmailServiceError("email_invalid_recipient", `${fieldName} 邮箱格式无效`, 400);
  }
  const atIndex = normalized.indexOf("@");
  if (atIndex <= 0 || atIndex !== normalized.lastIndexOf("@")) {
    throw new EmailServiceError("email_invalid_recipient", `${fieldName} 邮箱格式无效`, 400);
  }
  const local = normalized.slice(0, atIndex);
  const domain = normalized.slice(atIndex + 1);
  if (local.startsWith(".") || local.endsWith(".") || !domain.includes(".")) {
    throw new EmailServiceError("email_invalid_recipient", `${fieldName} 邮箱格式无效`, 400);
  }
  if (!EMAIL_PATTERN.test(normalized)) {
    throw new EmailServiceError("email_invalid_recipient", `${fieldName} 邮箱格式无效`, 400);
  }
  return normalized;
}

export function parseAllowedTestRecipients(env) {
  const raw = String(env?.EMAIL_TEST_RECIPIENTS || "").trim();
  if (!raw) return [];
  const items = raw.split(/[\s,;]+/).map((entry) => entry.trim()).filter(Boolean);
  const valid = [];
  for (const item of items) {
    try {
      const cleaned = cleanEmailAddress(item, "test_recipient");
      if (!valid.includes(cleaned)) valid.push(cleaned);
    } catch {
      // ignore malformed env entries safely
    }
  }
  return valid;
}

export function cleanSingleLineText(value, optionsOrField = {}, maybeMaxLength = undefined) {
  const options = typeof optionsOrField === "string"
    ? { field: optionsOrField, maxLength: Number(maybeMaxLength) || 160, required: true }
    : (optionsOrField || {});
  const { maxLength = 200, field = "text", required = true, allowEmpty = false } = options;
  if (value === undefined || value === null) {
    if (required && !allowEmpty) {
      throw new EmailServiceError("email_invalid_input", `${field} 不能为空`, 400);
    }
    return "";
  }
  if (typeof value !== "string") {
    throw new EmailServiceError("email_invalid_input", `${field} 必须是字符串`, 400);
  }
  if (/[\r\n\0]/.test(value) || CONTROL_CHAR_REGEX.test(value)) {
    throw new EmailServiceError("email_header_injection_rejected", `${field} 禁止包含换行或控制字符`, 400);
  }
  const trimmed = value.replace(/\t+/g, " ").trim();
  if (!trimmed && required && !allowEmpty) {
    throw new EmailServiceError("email_invalid_input", `${field} 不能为空`, 400);
  }
  if (trimmed.length > maxLength) {
    throw new EmailServiceError("email_invalid_input", `${field} 长度不能超过 ${maxLength} 个字符`, 400);
  }
  return trimmed;
}

export function cleanBodyText(value, optionsOrField = {}, maybeMaxLength = undefined) {
  const options = typeof optionsOrField === "string"
    ? { field: optionsOrField, maxLength: Number(maybeMaxLength) || 12000, required: true }
    : (optionsOrField || {});
  const { maxLength = 20000, field = "body", required = true } = options;
  if (value === undefined || value === null) {
    if (required) {
      throw new EmailServiceError("email_invalid_input", `${field} 不能为空`, 400);
    }
    return "";
  }
  if (typeof value !== "string") {
    throw new EmailServiceError("email_invalid_input", `${field} 必须是字符串`, 400);
  }
  if (/\0/.test(value) || CONTROL_CHAR_REGEX.test(value)) {
    throw new EmailServiceError("email_invalid_input", `${field} 包含非法控制字符`, 400);
  }
  const normalized = value.replace(/\r\n?/g, "\n").trim();
  if (!normalized && required) {
    throw new EmailServiceError("email_invalid_input", `${field} 不能为空`, 400);
  }
  if (normalized.length > maxLength) {
    throw new EmailServiceError("email_invalid_input", `${field} 长度不能超过 ${maxLength} 个字符`, 400);
  }
  return normalized;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const SUPPORT_ONLY_TEMPLATE_KEYS = new Set(["thread_id", "thread_subject", "inbound_id"]);

export function normalizeTemplateText(value) {
  return String(value ?? "")
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\r\n?/g, "\n");
}

export function extractTemplatePlaceholders(value) {
  const keys = [];
  const seen = new Set();
  const text = String(value ?? "");
  for (const match of text.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)) {
    const key = String(match[1] || "").trim();
    if (key && !seen.has(key)) {
      seen.add(key);
      keys.push(key);
    }
  }
  return keys;
}

export function resolveAdminEmailTemplate({
  subject = "",
  body = "",
  templateCategory = "",
  threadId = "",
  variables = {},
  allowPerRecipientUsername = false,
} = {}) {
  const normalizedSubject = normalizeTemplateText(subject).trim();
  const normalizedBody = normalizeTemplateText(body).trim();
  const isSupportContext = Boolean(String(threadId || "").trim());

  if (!isSupportContext && String(templateCategory || "").trim().toLowerCase() === "support_reply") {
    throw new EmailServiceError(
      "email_support_template_context_required",
      "客服工单回复模板（support_reply）仅可在「客服邮件及回复」工单会话中使用，不能直接用于普通通知发信",
      400
    );
  }

  const allKeys = extractTemplatePlaceholders(`${normalizedSubject}\n${normalizedBody}`);
  const blockedSupportKeys = !isSupportContext
    ? allKeys.filter((k) => SUPPORT_ONLY_TEMPLATE_KEYS.has(k))
    : [];
  if (blockedSupportKeys.length > 0) {
    throw new EmailServiceError(
      "email_support_template_context_required",
      `当前并非真实客服工单会话上下文，禁止发送包含客服专用变量（${blockedSupportKeys.map((k) => `{{${k}}}`).join("、")}）的邮件`,
      400,
      { placeholders: blockedSupportKeys }
    );
  }

  const varMap = new Map();
  varMap.set("support_email", SUPPORT_FROM_EMAIL);
  if (isSupportContext) {
    varMap.set("thread_id", String(threadId).trim());
  }
  if (variables && typeof variables === "object") {
    for (const [rawKey, rawVal] of Object.entries(variables)) {
      if (rawVal === undefined || rawVal === null) continue;
      const val = normalizeTemplateText(rawVal).trim();
      if (!val) continue;
      varMap.set(String(rawKey).trim(), val);
    }
  }

  const replaceVars = (input) =>
    String(input || "").replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (full, key) => {
      const cleanKey = String(key || "").trim();
      if (varMap.has(cleanKey)) {
        return varMap.get(cleanKey);
      }
      return full;
    });

  const resolvedSubject = replaceVars(normalizedSubject).replace(/\r?\n+/g, " ").trim();
  const resolvedBody = replaceVars(normalizedBody).trim();

  const unresolved = extractTemplatePlaceholders(`${resolvedSubject}\n${resolvedBody}`).filter(
    (k) => !(allowPerRecipientUsername && k === "username")
  );
  if (unresolved.length > 0) {
    throw new EmailServiceError(
      "email_unresolved_template_variables",
      `邮件内容包含未解析的模板变量（${unresolved.map((k) => `{{${k}}}`).join("、")}），请先填写完整后再预览或发送`,
      400,
      { unresolved_variables: unresolved }
    );
  }

  return {
    subject: resolvedSubject,
    body: resolvedBody,
    uses_per_recipient_username: allowPerRecipientUsername && extractTemplatePlaceholders(`${resolvedSubject}\n${resolvedBody}`).includes("username"),
  };
}

export function maskEmailAddress(email) {
  const raw = String(email || "").trim().toLowerCase();
  const at = raw.indexOf("@");
  if (at <= 0) return "***";
  const local = raw.slice(0, at);
  const domain = raw.slice(at + 1);
  if (local.length <= 2) return `${local[0] || "*"}***@${domain}`;
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

export function redactSensitiveText(text, forceRedact = false) {
  const source = String(text || "");
  if (!forceRedact) return source;
  return source.replace(/(?<!\d)\d{4,8}(?!\d)/g, "[REDACTED_OTP_CODE]");
}

export function validateCustomHeaders(rawHeaders) {
  if (!rawHeaders || typeof rawHeaders !== "object" || Array.isArray(rawHeaders)) {
    return {};
  }
  const cleaned = {};
  for (const [rawKey, rawVal] of Object.entries(rawHeaders)) {
    const key = cleanSingleLineText(String(rawKey || ""), { maxLength: 80, field: "header_name", required: true });
    const lowerKey = key.toLowerCase();
    if (FORBIDDEN_CUSTOM_HEADERS.has(lowerKey)) {
      throw new EmailServiceError(
        "email_header_not_allowed",
        `邮件头 ${key} 由系统/Cloudflare 协议层控制，禁止放入自定义 headers`,
        400
      );
    }
    const isCustomXHeader = /^x-[a-z0-9_-]{1,64}$/i.test(key);
    if (!isCustomXHeader && !ALLOWED_STANDARD_CUSTOM_HEADERS.has(lowerKey)) {
      throw new EmailServiceError(
        "email_header_not_allowed",
        `不支持的自定义邮件头 ${key}`,
        400
      );
    }
    const value = cleanSingleLineText(String(rawVal ?? ""), { maxLength: 400, field: `header_${key}`, required: true });
    cleaned[key] = value;
  }
  return cleaned;
}

export function renderHtmlEnvelope({ locale, title, eyebrow = "Aeris Mail", subject, paragraphs = [], footer = "" }) {
  const safeTitle = escapeHtml(title || subject || "Aeris 通知");
  const safeEyebrow = escapeHtml(eyebrow);
  const bodyHtml = paragraphs
    .map((line) => String(line ?? ""))
    .map((line) =>
      line.trim()
        ? `<p style="margin:0 0 12px;color:#1e293b;font-size:15px;line-height:1.65;">${escapeHtml(line)}</p>`
        : `<div style="height:8px;"></div>`
    )
    .join("\n");
  const footerHtml = footer
    ? `<p style="margin:20px 0 0;padding-top:16px;border-top:1px solid #e2e8f0;color:#64748b;font-size:12px;line-height:1.5;">${escapeHtml(footer)}</p>`
    : "";
  return [
    "<!doctype html>",
    `<html lang="${supportedLanguage(locale) ? locale : "zh-CN"}">`,
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>',
    '<body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">',
    '<div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:28px 26px;">',
    `<div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#0f766e;font-weight:700;margin-bottom:8px;">${safeEyebrow}</div>`,
    `<h1 style="margin:0 0 18px;font-size:20px;line-height:1.35;color:#0f172a;">${safeTitle}</h1>`,
    bodyHtml,
    footerHtml,
    "</div>",
    "</body>",
    "</html>",
  ].join("\n");
}

const purposes = {
  security: ['身份安全校验','identity verification','本人確認'],
  bind: ['邮箱绑定与注册确认','email linking and registration','メール連携と登録確認'],
  change_bind: ['更换绑定邮箱','changing your linked email','登録メールアドレスの変更'],
  login_mfa: ['登录二次认证（MFA）','two-factor sign-in','ログイン時の多要素認証'],
  mfa_enable: ['双因素认证配置','setting up two-factor authentication','2要素認証の設定'],
  step_up: ['敏感操作身份校验','confirming a sensitive action','重要な操作の本人確認'],
  recovery: ['账户安全恢复','account recovery','アカウントの復旧'],
};
const aliases = { email_bind:'bind', register:'bind', rebind:'change_bind', login:'login_mfa', mfa:'mfa_enable', password_reset:'recovery', reset:'recovery' };

function purposeText(purpose, language) {
  const raw = String(purpose || '').trim();
  const key = raw.toLowerCase() || 'security';
  const purposeId = Object.hasOwn(aliases,key) ? aliases[key] : key;
  return Object.hasOwn(purposes,purposeId)
    ? purposes[purposeId][language]
    : cleanSingleLineText(raw, { maxLength:60, field:'purpose' });
}

export function renderTransactionalEmail(options = {}) {
  const kind = cleanSingleLineText(String(options.kind || ""), { maxLength: 64, field: "kind" });
  if (!ALLOWED_TRANSACTIONAL_KINDS.includes(kind)) {
    throw new EmailServiceError("email_invalid_kind", `不支持的邮件类型: ${kind}`, 400);
  }

  const locale = supportedLanguage(options.locale) ? options.locale : 'zh-CN';
  const language = LANGUAGES.indexOf(locale);
  const copy = (zh, en, ja) => [zh, en, ja][language];
  const username = options.username ? cleanSingleLineText(String(options.username), { maxLength: 80, field: "username" }) : copy("用户","there","ご利用者");
  const greeting = copy(`您好 ${username}，`, `Hello ${username},`, `${username}様`);
  const expiresMinutes = Math.max(1, Math.min(60, Number(options.expiresMinutes || options.expires_minutes || 10) || 10));
  const billing = options.billingTemplate && (kind === 'order_status_notice' || kind === 'membership_change_notice')
    ? systemNotificationText(options.billingTemplate, locale, new Date().toISOString()) : null;
  const detail = billing?.body ?? options.detail;
  const detailText = detail
    ? cleanBodyText(String(detail), { maxLength: 2000, field: "detail" })
    : options.eventSummary
      ? cleanBodyText(String(options.eventSummary), { maxLength: 2000, field: "eventSummary" })
      : "";

  let subject = "";
  let textLines = [];
  let plainTextOverride = null;
  let eyebrow = "Aeris Transactional Mail";
  let title = "";
  let sensitiveOtp = OTP_REDACTED_KINDS.has(kind);

  if (kind === "verification_code" || kind === "email_bind_verification" || kind === "login_mfa_code") {
    sensitiveOtp = true;
    const rawCode = cleanSingleLineText(String(options.code || options.otpCode || ""), {
      maxLength: 16,
      field: "code",
    });
    if (!/^[A-Za-z0-9]{4,12}$/.test(rawCode)) {
      throw new EmailServiceError("email_invalid_code", "验证码格式无效，必须为 4-12 位字母或数字", 400);
    }
    const label = purposeText(
      kind === "email_bind_verification"
        ? options.purpose || "bind"
        : kind === "login_mfa_code"
          ? options.purpose || "login_mfa"
          : options.purpose || "security", language
    );
    subject = options.subject
      ? cleanSingleLineText(String(options.subject), { maxLength: 180, field: "subject" })
      : copy(`Aeris ${label}验证码`, `Aeris verification code for ${label}`, `Aeris ${label}の認証コード`);
    eyebrow = "Aeris Security Verification";
    title = copy(`${label}验证码`, `Verification code for ${label}`, `${label}の認証コード`);
    textLines = [
      greeting,
      copy(`您正在进行 Aeris「${label}」操作，请使用以下 6 位或安全验证码完成确认：`,
        `Use this code to complete ${label} on Aeris.`, `Aeris の${label}には、次のコードをお使いください。`),
      copy(`验证码：${rawCode}`, `Verification code: ${rawCode}`, `認証コード：${rawCode}`),
      copy(`有效时间：${expiresMinutes} 分钟内有效，请勿向任何人转发或泄露此验证码。`,
        `Valid for ${expiresMinutes} ${expiresMinutes === 1 ? 'minute' : 'minutes'}. Never forward or share this code with anyone.`,
        `有効期限は${expiresMinutes}分です。このコードは誰にも転送したり教えたりしないでください。`),
      copy('如非本人发起此次操作，请立即修改登录密码并检查安全中心会话。',
        'If you didn’t request this, change your password immediately and review your sessions in the security center.',
        '心当たりがない場合は、直ちにパスワードを変更し、セキュリティセンターでセッションを確認してください。'),
    ];
  } else if (kind === "password_reset_notice") {
    subject = options.subject
      ? cleanSingleLineText(String(options.subject), { maxLength: 180, field: "subject" })
      : copy("Aeris 安全通知：您的账户密码已重置", "Aeris security: Password reset", "Aeris セキュリティ通知：パスワードのリセット");
    eyebrow = "Aeris Account Recovery";
    title = copy("账户密码已重置", "Account password reset", "パスワードがリセットされました");
    textLines = [
      greeting,
      detailText || copy("您的 Aeris 账户密码刚刚已完成重置或由授权管理员协助恢复，原有登录会话已失效。", "Your Aeris password was reset or recovered with help from an authorized administrator. Previous sessions are no longer valid.", "Aeris のパスワードがリセットされたか、権限を持つ管理者により復旧されました。以前のセッションは無効です。"),
      copy(`请使用新凭据重新登录；如非本人或未曾申请密码重置，请立即联系 ${SUPPORT_FROM_EMAIL}。`, `Sign in again with your new credentials. If you didn’t request this reset, contact us immediately at ${SUPPORT_FROM_EMAIL}.`, `新しい認証情報で再度ログインしてください。リセットを依頼していない場合は、直ちに次の窓口にご連絡ください：${SUPPORT_FROM_EMAIL}。`),
    ];
  } else if (kind === "password_changed_notice") {
    subject = options.subject
      ? cleanSingleLineText(String(options.subject), { maxLength: 180, field: "subject" })
      : copy("Aeris 安全提醒：登录密码已修改", "Aeris security: Password changed", "Aeris セキュリティ通知：パスワードの変更");
    eyebrow = "Aeris Security Alert";
    title = copy("登录密码已成功修改", "Password changed", "パスワードが変更されました");
    textLines = [
      greeting,
      detailText || copy("您的 Aeris 登录密码刚刚修改成功，系统已注销此前所有设备会话。", "Your Aeris password changed. All previous device sessions were signed out.", "Aeris のパスワードが変更され、すべての端末で以前のセッションが無効になりました。"),
      copy(`如非本人操作，请立即联系 ${SUPPORT_FROM_EMAIL} 协助冻结账户。`, `If you didn’t make this change, immediately request an account freeze at ${SUPPORT_FROM_EMAIL}.`, `心当たりがない場合は、直ちに次の窓口にアカウントの凍結をご依頼ください：${SUPPORT_FROM_EMAIL}。`),
    ];
  } else if (kind === "mfa_changed_notice") {
    subject = options.subject
      ? cleanSingleLineText(String(options.subject), { maxLength: 180, field: "subject" })
      : copy("Aeris 安全通知：双因素认证（MFA）设置已变更", "Aeris security: Multi-factor authentication settings changed", "Aeris セキュリティ通知：多要素認証の設定変更");
    eyebrow = "Aeris MFA Security";
    title = copy("双因素认证设置已更新", "Two-factor authentication settings updated", "2要素認証の設定が更新されました");
    textLines = [
      greeting,
      detailText || copy("您的账户双因素认证（MFA / TOTP / 恢复码）配置刚刚发生变更。", "Your account’s authentication settings (MFA, TOTP or recovery codes) changed.", "アカウントの認証設定（MFA、TOTP、リカバリーコード）が変更されました。"),
      copy(`如非本人操作，请立即登录账户安全中心核查并联系 ${SUPPORT_FROM_EMAIL}。`, `If you didn’t do this, immediately check the security center and contact ${SUPPORT_FROM_EMAIL}.`, `心当たりがない場合は、直ちにセキュリティセンターを確認し、次の窓口にご連絡ください：${SUPPORT_FROM_EMAIL}。`),
    ];
  } else if (kind === "session_security_notice" || kind === "security_notice" || kind === "account_security_notice") {
    const occurredAtText = options.occurredAt
      ? copy("发生时间：", "Time: ", "発生日時：") + `${cleanSingleLineText(String(options.occurredAt), { maxLength: 64, field: "occurredAt" })}`
      : "";
    subject = options.subject
      ? cleanSingleLineText(String(options.subject), { maxLength: 180, field: "subject" })
      : copy("Aeris 安全通知：登录与设备会话状态提醒", "Aeris security: Sign-in and device sessions", "Aeris セキュリティ通知：ログインと端末セッション");
    eyebrow = "Aeris Session Security";
    title = copy("账户安全与会话状态通知", "Account security and sessions", "アカウントのセキュリティとセッション");
    textLines = [
      greeting,
      detailText || cleanBodyText(String(options.body || options.text || copy("系统检测到与您账户相关的安全事件或全设备会话注销操作，请确认是否为您本人操作。", "We detected a security event or a sign-out from all devices. Check that you initiated this action.", "セキュリティに関する操作または全端末からのログアウトを検出しました。ご自身の操作かどうかをご確認ください。")), { maxLength: 8000, field: "body" }),
      occurredAtText,
      copy(`如确认非本人操作，请立即前往账户安全中心修改密码并检查绑定方式，或联系 ${SUPPORT_FROM_EMAIL}。`, `If this wasn’t you, immediately change your password and check linked methods in the security center, or contact ${SUPPORT_FROM_EMAIL}.`, `ご自身の操作でない場合は直ちにセキュリティセンターでパスワードを変更し連携方法を確認するか、次の窓口にご連絡ください：${SUPPORT_FROM_EMAIL}。`),
    ].filter(Boolean);
  } else if (kind === "order_status_notice" || kind === "membership_change_notice") {
    subject = options.subject
      ? cleanSingleLineText(String(options.subject), { maxLength: 180, field: "subject" })
      : kind === "order_status_notice"
        ? copy("Aeris 订单与开通状态通知", "Aeris order and activation status", "Aeris 注文と利用開始のお知らせ")
        : copy("Aeris 会员权益变更通知", "Aeris membership update", "Aeris 会員特典の変更");
    eyebrow = "Aeris Account & Billing";
    title = kind === "order_status_notice" ? copy("订单状态更新通知", "Order status updated", "注文状況が更新されました") : copy("会员权益状态更新", "Membership benefits updated", "会員特典が更新されました");
    const orderInfo = options.orderId ? copy("订单编号：", "Order number: ", "注文番号：") + `${cleanSingleLineText(String(options.orderId), { maxLength: 80, field: "orderId" })}` : "";
    const statusLabel = billing?.title ?? options.statusLabel;
    const statusInfo = statusLabel ? copy("处理结果：", "Status: ", "処理結果：") + `${cleanSingleLineText(String(statusLabel), { maxLength: 120, field: "statusLabel" })}` : "";
    textLines = [
      greeting,
      orderInfo,
      statusInfo,
      detailText || (options.body ? cleanBodyText(String(options.body), { maxLength: 8000, field: "body" }) : copy("您的会员或订单状态已完成处理，可登录 Aeris 查看最新权益有效期。", "Your membership or order has been processed. Sign in to Aeris to check when your benefits expire.", "会員情報または注文の処理が完了しました。Aeris にログインして最新の特典の有効期限をご確認ください。")),
    ].filter(Boolean);
  } else if (kind === "support_reply") {
    const baseSubject = options.subject
      ? cleanSingleLineText(String(options.subject), { maxLength: 180, field: "subject" })
      : copy("Aeris 客服回复", "Aeris support reply", "Aeris サポートからの返信");
    subject = /^re:/i.test(baseSubject) ? baseSubject : `Re: ${baseSubject}`;
    eyebrow = "Aeris Support Reply";
    title = subject;
    const bodyText = cleanBodyText(String(options.body || ""), { maxLength: 20000, field: "body" });
    const unresolved = extractTemplatePlaceholders(`${subject}\n${bodyText}`);
    if (unresolved.length > 0) {
      throw new EmailServiceError(
        "email_unresolved_template_variables",
        `客服回复仍包含未解析变量：${unresolved.map((k) => `{{${k}}}`).join("、")}`,
        400,
        { unresolved_variables: unresolved }
      );
    }
    const threadNote = options.threadId ? copy("会话参考号：", "Conversation ID: ", "会話番号：") + `${cleanSingleLineText(String(options.threadId), { maxLength: 80, field: "threadId" })}` : "";
    const closingNote = copy(`如需继续沟通，请直接回复本邮件至 ${SUPPORT_FROM_EMAIL}。`, `To follow up, reply directly to ${SUPPORT_FROM_EMAIL}.`, `引き続きご相談の場合は、このメールに返信してください。宛先：${SUPPORT_FROM_EMAIL}。`);
    textLines = [
      copy("您好，", "Hello,", "お問い合わせありがとうございます。"),
      ...bodyText.split("\n"),
      ...(threadNote ? ["", threadNote] : []),
      closingNote,
    ];
    plainTextOverride = [copy("您好，", "Hello,", "お問い合わせありがとうございます。"), bodyText, threadNote, closingNote].filter(Boolean).join("\n\n");
  } else if (kind === "support_auto_ack") {
    const baseSubject = options.subject
      ? cleanSingleLineText(String(options.subject), { maxLength: 180, field: "subject" })
      : copy("您的支持请求", "Your support request", "お問い合わせ");
    subject = /^re:/i.test(baseSubject) ? baseSubject : `Re: ${baseSubject}`;
    eyebrow = "Aeris Support Auto-Acknowledgement";
    title = copy("已收到您的客服来信", "We received your support request", "お問い合わせを受け付けました");
    textLines = [
      copy("您好，", "Hello,", "お問い合わせありがとうございます。"),
      copy("我们已收到您发送至 support@thewyj.uk 的来信并完成受理登记，运营与技术支持团队将尽快人工审阅并回复。", "We’ve logged your email to support@thewyj.uk. Our operations and technical support team will review and respond as soon as possible.", "support@thewyj.uk 宛てのお問い合わせを受け付けました。運営・技術サポート担当者が内容を確認し、できるだけ早く返信いたします。"),
      options.threadId ? copy("工单会话编号：", "Ticket ID: ", "受付番号：") + `${cleanSingleLineText(String(options.threadId), { maxLength: 80, field: "threadId" })}` : "",
      copy("本邮件为系统自动确认回执，无需重复来信。", "This is an automatic confirmation. You don’t need to send another email.", "このメールは自動返信です。再送の必要はありません。"),
    ].filter(Boolean);
  } else {
    // admin_service_notice, system_maintenance_notice, test_email, owner_ops_test
    const isTestKind = kind === "test_email" || kind === "owner_ops_test";
    subject = cleanSingleLineText(
      String(options.subject || (isTestKind ? "Aeris Cloudflare Email 连通性测试" : "Aeris 服务与系统通知")),
      { maxLength: 180, field: "subject" }
    );
    eyebrow = isTestKind ? "Aeris Diagnostics" : "Aeris Service Notice";
    title = subject;
    const bodyText = cleanBodyText(
      String(options.body || options.text || detailText || "这是一封由 Aeris 邮件中心发送的系统服务通知邮件。"),
      { maxLength: 20000, field: "body" }
    );
    const unresolved = extractTemplatePlaceholders(`${subject}\n${bodyText}`);
    if (unresolved.length > 0) {
      throw new EmailServiceError(
        "email_unresolved_template_variables",
        `邮件内容包含未解析的模板变量：${unresolved.map((k) => `{{${k}}}`).join("、")}`,
        400,
        { unresolved_variables: unresolved }
      );
    }
    textLines = bodyText.split("\n");
    plainTextOverride = bodyText;
  }

  const text = plainTextOverride !== null ? plainTextOverride : textLines.join("\n\n");
  const footer = kind === "support_reply"
    ? copy(`Aeris 客服支持 · ${SUPPORT_FROM_EMAIL}`, `Aeris support · ${SUPPORT_FROM_EMAIL}.`, `Aeris サポート・${SUPPORT_FROM_EMAIL}。`)
    : copy(`此邮件由 Aeris 系统发出；如需联系人工客服，请致信 ${SUPPORT_FROM_EMAIL}。`,
      `Sent by Aeris. For help, email ${SUPPORT_FROM_EMAIL}.`,
      `Aeris からの自動送信メールです。お問い合わせは ${SUPPORT_FROM_EMAIL} までお願いします。`);
  const html = renderHtmlEnvelope({
    locale, title, eyebrow, subject,
    paragraphs: textLines,
    footer,
  });

  return {
    kind,
    subject,
    text,
    html,
    sensitiveOtp,
  };
}

export function buildEmailMessage(options = {}, env = {}) {
  const recipient = cleanEmailAddress(options.to || options.recipient, "recipient");
  const rendered = options.subject && options.text && options.html && !options.forceTemplateRender
    ? {
      kind: cleanSingleLineText(String(options.kind || "admin_service_notice"), { maxLength: 64, field: "kind" }),
      subject: cleanSingleLineText(String(options.subject), { maxLength: 180, field: "subject" }),
      text: cleanBodyText(String(options.text), { maxLength: 20000, field: "text" }),
      html: String(options.html),
      sensitiveOtp: OTP_REDACTED_KINDS.has(String(options.kind || "")),
    }
    : renderTransactionalEmail(options);

  if (!ALLOWED_TRANSACTIONAL_KINDS.includes(rendered.kind)) {
    throw new EmailServiceError("email_invalid_kind", `不支持的邮件类型: ${rendered.kind}`, 400);
  }

  const requestedFrom = options.from ? cleanEmailAddress(options.from, "from") : DEFAULT_FROM_EMAIL;
  if (!ALLOWED_SENDER_ADDRESSES.includes(requestedFrom)) {
    throw new EmailServiceError("email_sender_not_allowed", `发件人地址 ${requestedFrom} 不在系统白名单内`, 400);
  }
  if (requestedFrom === SUPPORT_FROM_EMAIL && !supportSenderAuthorized(env) && !options.allowUnauthorizedSupportTest) {
    throw new EmailServiceError(
      "email_sender_unauthorized",
      "当前环境尚未启用 support@thewyj.uk 发件身份配置（EMAIL_SUPPORT_SENDER_AUTHORIZED=true），与账户管理权限无关；请先使用 noreply@thewyj.uk（Reply-To: support@thewyj.uk）",
      403
    );
  }

  const fromName = cleanSingleLineText(
    String(options.fromName || (requestedFrom === SUPPORT_FROM_EMAIL ? SUPPORT_FROM_NAME : DEFAULT_FROM_NAME)),
    { maxLength: 80, field: "fromName" }
  );

  const requestedReplyTo = options.replyTo ? cleanEmailAddress(options.replyTo, "replyTo") : DEFAULT_REPLY_TO_EMAIL;
  if (!ALLOWED_REPLY_TO_ADDRESSES.includes(requestedReplyTo)) {
    throw new EmailServiceError("email_reply_to_not_allowed", `Reply-To 地址 ${requestedReplyTo} 不在白名单内`, 400);
  }
  const replyToName = cleanSingleLineText(
    String(options.replyToName || (requestedReplyTo === DEFAULT_FROM_EMAIL ? DEFAULT_FROM_NAME : DEFAULT_REPLY_TO_NAME)),
    { maxLength: 80, field: "replyToName" }
  );

  const rawHeaders = { ...(options.headers || {}) };
  if (options.threadId && !rawHeaders["X-Aeris-Thread"]) {
    rawHeaders["X-Aeris-Thread"] = String(options.threadId);
  }
  if (options.deliveryId && !rawHeaders["X-Aeris-Delivery-Id"]) {
    rawHeaders["X-Aeris-Delivery-Id"] = String(options.deliveryId);
  }
  if (options.inReplyTo && !rawHeaders["In-Reply-To"]) {
    rawHeaders["In-Reply-To"] = String(options.inReplyTo);
  }
  if (options.references && !rawHeaders["References"]) {
    rawHeaders["References"] = String(options.references);
  }
  if (rendered.kind === "support_auto_ack" && !rawHeaders["Auto-Submitted"]) {
    rawHeaders["Auto-Submitted"] = "auto-replied";
  }

  const headers = validateCustomHeaders(rawHeaders);

  return {
    kind: rendered.kind,
    to: recipient,
    from: requestedFrom,
    fromName,
    replyTo: requestedReplyTo,
    replyToName,
    subject: rendered.subject,
    text: rendered.text,
    html: rendered.html,
    headers,
    sensitiveOtp: Boolean(rendered.sensitiveOtp || options.redactSensitiveBody),
  };
}

export function buildCloudflareRestPayload(message = {}) {
  const fromAddress = message.from || message.fromEmail || DEFAULT_FROM_EMAIL;
  const fromName = message.fromName || (fromAddress === SUPPORT_FROM_EMAIL ? SUPPORT_FROM_NAME : DEFAULT_FROM_NAME);
  const toAddress = message.to || message.toEmail || message.recipient;
  const replyToAddress = message.replyTo || message.replyToEmail || DEFAULT_REPLY_TO_EMAIL;
  const replyToName = message.replyToName || (replyToAddress === DEFAULT_FROM_EMAIL ? DEFAULT_FROM_NAME : DEFAULT_REPLY_TO_NAME);
  const subject = message.subject ?? message.payload?.subject ?? "";
  const text = message.text ?? message.payload?.text ?? "";
  const html = message.html ?? message.payload?.html ?? "";
  const payload = {
    from: {
      address: fromAddress,
      name: fromName,
    },
    to: [toAddress],
    reply_to: {
      address: replyToAddress,
      name: replyToName,
    },
    subject,
    text,
    html,
  };
  if (message.headers && Object.keys(message.headers).length > 0) {
    payload.headers = message.headers;
  }
  return payload;
}

export function buildWorkersBindingPayload(message) {
  const payload = {
    from: {
      email: message.from,
      name: message.fromName || DEFAULT_FROM_NAME,
    },
    to: [{ email: message.to }],
    replyTo: {
      email: message.replyTo || DEFAULT_REPLY_TO_EMAIL,
      name: message.replyToName || DEFAULT_REPLY_TO_NAME,
    },
    subject: message.subject,
    text: message.text,
    html: message.html,
  };
  if (message.headers && Object.keys(message.headers).length > 0) {
    payload.headers = message.headers;
  }
  return payload;
}

export function describeDeliverySemantics(status) {
  const normalized = String(status || "").trim().toLowerCase();
  if (normalized === "delivered") {
    return {
      delivery_stage: "provider_reported_delivered",
      local_request_created: true,
      provider_accepted: true,
      recipient_server_accepted: true,
      provider_reported_delivered: true,
      inbox_delivery_confirmed: false,
    };
  }
  if (normalized === "queued") {
    return {
      delivery_stage: "provider_accepted",
      local_request_created: true,
      provider_accepted: true,
      recipient_server_accepted: false,
      provider_reported_delivered: false,
      inbox_delivery_confirmed: false,
    };
  }
  if (normalized === "sending") {
    return {
      delivery_stage: "local_request_created",
      local_request_created: true,
      provider_accepted: false,
      recipient_server_accepted: false,
      provider_reported_delivered: false,
      inbox_delivery_confirmed: false,
    };
  }
  if (normalized === "unknown") {
    return {
      delivery_stage: "outcome_unknown",
      local_request_created: true,
      provider_accepted: null,
      recipient_server_accepted: null,
      provider_reported_delivered: false,
      inbox_delivery_confirmed: false,
    };
  }
  if (normalized === "rejected" || normalized === "suppressed") {
    return {
      delivery_stage: normalized === "rejected" ? "provider_rejected" : "provider_suppressed",
      local_request_created: true,
      provider_accepted: false,
      recipient_server_accepted: false,
      provider_reported_delivered: false,
      inbox_delivery_confirmed: false,
    };
  }
  return {
    delivery_stage: "failed",
    local_request_created: true,
    provider_accepted: false,
    recipient_server_accepted: false,
    provider_reported_delivered: false,
    inbox_delivery_confirmed: false,
  };
}

function extractRetryAfter(headers, error) {
  const raw =
    typeof headers?.get === "function"
      ? headers.get("retry-after")
      : headers?.["retry-after"] || headers?.["Retry-After"] || error?.retryAfter || error?.retry_after || "";
  const cleaned = String(raw || "").trim();
  return cleaned ? cleaned.slice(0, 64) : null;
}

export function classifyProviderError({ status = 0, payload = null, error = null, headers = null, ambiguousAfterDispatch = false }) {
  const errors = Array.isArray(payload?.errors) ? payload.errors : [];
  const firstCode = errors[0]?.code ? String(errors[0].code) : "";
  const rawMsg = errors[0]?.message || payload?.error || error?.message || "邮件服务商请求失败";
  const safeMsg = cleanSingleLineText(String(rawMsg).slice(0, 220), { maxLength: 240, field: "error_message", required: false }) || "邮件服务商请求失败";
  const retryAfter = extractRetryAfter(headers, error);
  const retryAfterDetail = retryAfter ? { retry_after: retryAfter } : {};

  if (error && !payload) {
    const errorText = String(error?.message || "");
    if (/rate[\s_-]?limit|too many requests|\b429\b/i.test(errorText)) {
      return new EmailServiceError("email_provider_rate_limited", "邮件发送触发 Cloudflare 速率限制，请稍后重试", 429, {
        retryable: true,
        delivery_status: "failed",
        outcome_unknown: false,
        provider_status: 429,
        provider_code: firstCode || "E_RATE_LIMITED",
        provider_message: safeMsg,
        ...retryAfterDetail,
      });
    }
    if (/unauthorized|forbidden|invalid.?token|auth.*fail|\b(401|403)\b/i.test(errorText)) {
      return new EmailServiceError("email_provider_auth_failed", "Cloudflare 邮件发送凭据或权限校验失败", 502, {
        retryable: false,
        delivery_status: "failed",
        outcome_unknown: false,
        provider_status: status || 401,
        provider_code: firstCode || "E_UNAUTHORIZED",
        provider_message: safeMsg,
      });
    }
    if (/reject|bounce|suppressed|invalid.?recipient|\b(400|422)\b/i.test(errorText)) {
      return new EmailServiceError("email_provider_rejected", "邮件服务商拒绝该收件请求，请核对地址或内容格式", 422, {
        retryable: false,
        delivery_status: "failed",
        outcome_unknown: false,
        provider_status: 422,
        provider_code: firstCode || "E_REJECTED",
        provider_message: safeMsg,
      });
    }
    // Generic transport exception after calling provider: outcome cannot be safely determined
    return new EmailServiceError("email_delivery_status_unknown", `邮件发信响应未知，为防止重复发送禁止自动重试：${safeMsg}`, 503, {
      retryable: false,
      delivery_status: "unknown",
      outcome_unknown: true,
      provider_status: status || 0,
      provider_code: firstCode || "E_OUTCOME_UNKNOWN",
      provider_message: safeMsg,
    });
  }

  if (status === 401 || status === 403 || firstCode === "10000" || firstCode === "E_UNAUTHORIZED") {
    return new EmailServiceError("email_provider_auth_failed", `Cloudflare 邮件鉴权失败 (${status || firstCode || "auth"})`, 502, {
      retryable: false,
      delivery_status: "failed",
      outcome_unknown: false,
      provider_status: status,
      provider_code: firstCode,
    });
  }
  if (status === 429 || firstCode === "E_RATE_LIMITED") {
    return new EmailServiceError("email_provider_rate_limited", "Cloudflare 邮件通道触发速率限制，请稍后重试", 429, {
      retryable: true,
      delivery_status: "failed",
      outcome_unknown: false,
      provider_status: status,
      provider_code: firstCode,
      ...retryAfterDetail,
    });
  }
  if (status >= 400 && status < 500) {
    return new EmailServiceError("email_provider_rejected", `Cloudflare 拒绝发信请求：${safeMsg}`, 400, {
      retryable: false,
      delivery_status: "failed",
      outcome_unknown: false,
      provider_status: status,
      provider_code: firstCode,
    });
  }
  if (
    ambiguousAfterDispatch ||
    status === 0 ||
    status === 502 ||
    status === 504 ||
    (status >= 500 && !payload) ||
    error?.name === "AbortError" ||
    /timeout|network|fetch/i.test(String(error?.message || ""))
  ) {
    return new EmailServiceError("email_delivery_status_unknown", `发信结果未知（网关超时或响应不可解析），禁止自动重试：${safeMsg}`, status === 504 ? 504 : 503, {
      retryable: false,
      delivery_status: "unknown",
      outcome_unknown: true,
      provider_status: status,
      provider_code: firstCode || "E_OUTCOME_UNKNOWN",
      ...retryAfterDetail,
    });
  }
  if (status >= 500) {
    return new EmailServiceError("email_provider_unavailable", `Cloudflare 邮件服务暂时不可用：${safeMsg}`, 503, {
      retryable: true,
      delivery_status: "failed",
      outcome_unknown: false,
      provider_status: status,
      provider_code: firstCode,
      ...retryAfterDetail,
    });
  }
  return new EmailServiceError("email_send_failed", safeMsg, 502, {
    retryable: true,
    delivery_status: "failed",
    outcome_unknown: false,
    provider_status: status,
    provider_code: firstCode,
  });
}

function normalizeCloudflareDeliveryResult(rawResult, message, transport, deliveryId) {
  const data = rawResult?.result && typeof rawResult.result === "object" ? rawResult.result : (rawResult || {});
  const delivered = Array.isArray(data.delivered) ? data.delivered : [];
  const queued = Array.isArray(data.queued) ? data.queued : [];
  const permanentBounces = Array.isArray(data.permanent_bounces)
    ? data.permanent_bounces
    : Array.isArray(data.permanentBounces)
      ? data.permanentBounces
      : [];
  const suppressedRecipients = Array.isArray(data.suppressed_recipients)
    ? data.suppressed_recipients
    : Array.isArray(data.suppressedRecipients)
      ? data.suppressedRecipients
      : [];
  const messageId = String(data.message_id || data.messageId || deliveryId || "");
  const sentAt = new Date().toISOString();

  let deliveryStatus = "queued";
  let ok = true;
  let errorCode = null;
  let errorMessage = null;
  let retryable = false;

  if (permanentBounces.length > 0) {
    deliveryStatus = "rejected";
    ok = false;
    errorCode = "email_recipient_bounced";
    errorMessage = "Cloudflare 返回永久退信/拒收";
  } else if (suppressedRecipients.length > 0) {
    deliveryStatus = "suppressed";
    ok = false;
    errorCode = "email_recipient_suppressed";
    errorMessage = "收件地址处于服务商抑制名单（Suppressed）";
  } else if (delivered.length > 0 && queued.length === 0) {
    // Provider reported delivery event; never equate provider telemetry with verified user inbox receipt.
    deliveryStatus = "delivered";
    ok = true;
  } else if (queued.length > 0 || messageId) {
    deliveryStatus = "queued";
    ok = true;
  }

  return {
    ok,
    transport,
    delivery_id: deliveryId,
    delivery_status: deliveryStatus,
    ...describeDeliverySemantics(deliveryStatus),
    delivered,
    queued,
    permanent_bounces: permanentBounces,
    suppressed_recipients: suppressedRecipients,
    message_id: messageId,
    from: message.from,
    reply_to: message.replyTo,
    kind: message.kind,
    recipient: message.to,
    sent_at: sentAt,
    error_code: errorCode,
    error_message: errorMessage,
    retryable,
  };
}

async function sendViaCloudflareRest(env, message, deliveryId) {
  const accountId = cleanSingleLineText(String(env?.EMAIL_CLOUDFLARE_ACCOUNT_ID || ""), {
    maxLength: 80,
    field: "EMAIL_CLOUDFLARE_ACCOUNT_ID",
  });
  const token = cleanSingleLineText(String(env?.EMAIL_SEND_API_TOKEN || ""), {
    maxLength: 512,
    field: "EMAIL_SEND_API_TOKEN",
  });
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/email/sending/send`;
  const payload = buildCloudflareRestPayload(message);

  const fetchImpl = typeof env?.__EMAIL_FETCH === "function" ? env.__EMAIL_FETCH : fetch;
  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    throw classifyProviderError({ status: 0, error, ambiguousAfterDispatch: true });
  }

  let parsed = null;
  try {
    parsed = await response.json();
  } catch {
    parsed = null;
  }

  if (response.ok && !parsed) {
    throw classifyProviderError({
      status: response.status,
      error: new Error("Cloudflare Email REST returned unparseable 2xx response"),
      headers: response.headers,
      ambiguousAfterDispatch: true,
    });
  }

  if (!response.ok || parsed?.success === false) {
    throw classifyProviderError({
      status: response.status,
      payload: parsed,
      headers: response.headers,
      ambiguousAfterDispatch: response.status === 502 || response.status === 504 || (response.status >= 500 && !parsed),
    });
  }

  return normalizeCloudflareDeliveryResult(parsed, message, "cloudflare_rest", deliveryId);
}

async function sendViaWorkersBinding(env, message, deliveryId) {
  const payload = buildWorkersBindingPayload(message);
  let result;
  try {
    result = await env.EMAIL.send(payload);
  } catch (error) {
    throw classifyProviderError({ status: 502, error, ambiguousAfterDispatch: true });
  }
  return normalizeCloudflareDeliveryResult(result, message, "workers_binding", deliveryId);
}

function nowIso() {
  return new Date().toISOString();
}

function generateId(prefix) {
  if (typeof crypto?.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

async function tableExists(db, tableName) {
  if (!db) return false;
  try {
    const row = await db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ? LIMIT 1")
      .bind(tableName)
      .first();
    return Boolean(row?.name);
  } catch {
    return false;
  }
}

export async function hasTask27SecurityTable(db) {
  return tableExists(db, "task27_security");
}

function isNewerVerifiedTimestamp(candidateIso, baselineIso) {
  const cand = String(candidateIso || "").trim();
  if (!cand) return false;
  const base = String(baselineIso || "").trim();
  if (!base) return true;
  const candMs = Date.parse(cand);
  const baseMs = Date.parse(base);
  if (Number.isFinite(candMs) && Number.isFinite(baseMs)) {
    return candMs > baseMs;
  }
  return cand > base;
}

export async function resolveVerifiedUserEmail(db, userId) {
  if (!db || !userId) return null;
  const uid = String(userId).trim();
  if (!uid) return null;

  let verifiedBinding = null;
  let unverifiedBinding = null;
  if (await tableExists(db, "email_center_bindings")) {
    const binding = await db
      .prepare("SELECT user_id, email, verified, verified_at, updated_at FROM email_center_bindings WHERE user_id = ? LIMIT 1")
      .bind(uid)
      .first();
    if (binding?.email) {
      const normalized = String(binding.email).trim().toLowerCase();
      if (Number(binding.verified) === 1) {
        verifiedBinding = {
          user_id: uid,
          email: normalized,
          email_normalized: normalized,
          verified: true,
          verified_at: binding.verified_at || null,
          source: "email_center_bindings",
          updated_at: binding.updated_at || binding.verified_at || null,
        };
      } else {
        unverifiedBinding = {
          user_id: uid,
          email: normalized,
          email_normalized: normalized,
          verified: false,
          verified_at: binding.verified_at || null,
          source: "email_center_bindings",
          updated_at: binding.updated_at || null,
        };
      }
    }
  }

  let task27Verified = null;
  if (await hasTask27SecurityTable(db)) {
    try {
      const sec = await db
        .prepare("SELECT user_id, verified_email, email_verified_at FROM task27_security WHERE user_id = ? LIMIT 1")
        .bind(uid)
        .first();
      const verifiedEmail = String(sec?.verified_email || "").trim().toLowerCase();
      const verifiedAt = String(sec?.email_verified_at || "").trim();
      if (verifiedEmail && verifiedAt) {
        task27Verified = {
          user_id: uid,
          email: verifiedEmail,
          email_normalized: verifiedEmail,
          verified: true,
          verified_at: verifiedAt,
          source: "task27_security",
          updated_at: verifiedAt,
        };
      }
    } catch {
      // ignore incompatible schema cleanly
    }
  }

  if (verifiedBinding && task27Verified) {
    return isNewerVerifiedTimestamp(task27Verified.verified_at, verifiedBinding.verified_at || verifiedBinding.updated_at)
      ? task27Verified
      : verifiedBinding;
  }
  if (verifiedBinding) return verifiedBinding;
  if (task27Verified) return task27Verified;

  if (unverifiedBinding) {
    return unverifiedBinding;
  }

  if (await tableExists(db, "task27_user_security")) {
    try {
      const sec = await db
        .prepare("SELECT user_id, recovery_email, email_verified, email_verified_at FROM task27_user_security WHERE user_id = ? LIMIT 1")
        .bind(uid)
        .first();
      if (sec?.recovery_email) {
        const normalized = String(sec.recovery_email).trim().toLowerCase();
        return {
          user_id: uid,
          email: normalized,
          email_normalized: normalized,
          verified: Number(sec.email_verified) === 1,
          verified_at: sec.email_verified_at || null,
          source: "task27_user_security",
          updated_at: sec.email_verified_at || null,
        };
      }
    } catch {
      // ignore incompatible schema cleanly
    }
  }

  return null;
}

export const getUserEmailBinding = resolveVerifiedUserEmail;

async function hasTask27SecurityVersionColumn(db) {
  if (!db) return false;
  try {
    const info = await db.prepare("PRAGMA table_info(task27_security)").all();
    return Boolean((info?.results || []).some((col) => String(col?.name || "").toLowerCase() === "version"));
  } catch {
    return false;
  }
}

function isUniqueConstraintError(error) {
  const text = String(error?.message || error?.cause?.message || error || "").toLowerCase();
  return text.includes("unique") || text.includes("constraint");
}

export async function upsertUserEmailBinding(db, { userId, email, verified = false, verifiedAt: customVerifiedAt = null, actorUserId = null }) {
  if (!db) {
    throw new EmailServiceError("email_db_unavailable", "D1 数据库不可用，无法更新邮箱绑定", 503);
  }
  const uid = cleanSingleLineText(String(userId || ""), { maxLength: 80, field: "user_id" });
  const normalized = cleanEmailAddress(email, "email");
  const isVerified = verified ? 1 : 0;
  const ts = nowIso();
  const verifiedAt = isVerified ? (customVerifiedAt || ts) : null;

  const statements = [
    db
      .prepare(
        `INSERT INTO email_center_bindings (user_id, email, verified, verified_at, updated_by, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           email = excluded.email,
           verified = excluded.verified,
           verified_at = CASE
             WHEN excluded.verified = 1 AND LOWER(email_center_bindings.email) = LOWER(excluded.email) AND email_center_bindings.verified = 1
               THEN COALESCE(email_center_bindings.verified_at, excluded.verified_at)
             WHEN excluded.verified = 1 THEN excluded.verified_at
             ELSE NULL
           END,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`
      )
      .bind(uid, normalized, isVerified, verifiedAt, actorUserId || uid, ts),
  ];

  const hasSecTable = await hasTask27SecurityTable(db);
  if (isVerified === 1 && hasSecTable) {
    const hasVersion = await hasTask27SecurityVersionColumn(db);
    if (hasVersion) {
      statements.push(
        db
          .prepare(
            `INSERT INTO task27_security (user_id, verified_email, email_verified_at, password_age_start_at, version)
             VALUES (?, ?, ?, ?, 1)
             ON CONFLICT(user_id) DO UPDATE SET
               verified_email = excluded.verified_email,
               email_verified_at = excluded.email_verified_at,
               version = CASE
                 WHEN LOWER(COALESCE(task27_security.verified_email, '')) != LOWER(excluded.verified_email)
                   THEN task27_security.version + 1
                 ELSE task27_security.version
               END`
          )
          .bind(uid, normalized, verifiedAt || ts, ts)
      );
    } else {
      statements.push(
        db
          .prepare(
            `INSERT INTO task27_security (user_id, verified_email, email_verified_at, password_age_start_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(user_id) DO UPDATE SET
               verified_email = excluded.verified_email,
               email_verified_at = excluded.email_verified_at`
          )
          .bind(uid, normalized, verifiedAt || ts, ts)
      );
    }
  } else if (isVerified === 0 && hasSecTable) {
    const existingSec = await db
      .prepare("SELECT verified_email FROM task27_security WHERE user_id = ? LIMIT 1")
      .bind(uid)
      .first();
    if (existingSec?.verified_email) {
      throw new EmailServiceError("email_binding_verified_protected", "该账户已在安全中心绑定已验证邮箱，不允许降级为未验证状态", 409);
    }
  }

  try {
    await db.batch(statements);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new EmailServiceError("email_binding_conflict", "该邮箱已被其他账户验证绑定，拒绝写入并已保持双表一致性", 409, {
        cause: String(error?.message || "unique_constraint_failed").slice(0, 160),
      });
    }
    throw error instanceof EmailServiceError
      ? error
      : new EmailServiceError("email_binding_failed", error?.message || "更新邮箱绑定失败", 500);
  }

  return {
    user_id: uid,
    email: normalized,
    verified: isVerified === 1,
    verified_at: verifiedAt,
    updated_at: ts,
  };
}

async function checkD1RateLimit(db, { recipientEmail, kind, targetUserId, windowSeconds = 600, maxCount = 5 }) {
  if (!db || !(await tableExists(db, "email_center_deliveries"))) return { allowed: true, count: 0 };
  const threshold = new Date(Date.now() - windowSeconds * 1000).toISOString();
  let countRow;
  if (OTP_REDACTED_KINDS.has(kind)) {
    countRow = await db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM email_center_deliveries
         WHERE recipient_email = ? AND kind = ?
           AND created_at >= ? AND status IN ('delivered', 'queued')`
      )
      .bind(recipientEmail, kind, threshold)
      .first();
  } else if (targetUserId) {
    countRow = await db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM email_center_deliveries
         WHERE target_user_id = ? AND kind = ? AND created_at >= ? AND status IN ('delivered', 'queued')`
      )
      .bind(targetUserId, kind, threshold)
      .first();
  } else {
    countRow = await db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM email_center_deliveries
         WHERE recipient_email = ? AND kind = ? AND created_at >= ? AND status IN ('delivered', 'queued')`
      )
      .bind(recipientEmail, kind, threshold)
      .first();
  }
  const cnt = Number(countRow?.cnt || 0);
  return { allowed: cnt < maxCount, count: cnt, limit: maxCount, window_seconds: windowSeconds };
}

function sanitizeMetadataForStorage(meta) {
  if (!meta || typeof meta !== "object") return null;
  const redacted = {};
  for (const [k, v] of Object.entries(meta)) {
    if (/^(code|otp|otpcode|secret|token|password|recovery_code|api_key)$/i.test(k)) {
      redacted[k] = "[REDACTED]";
    } else if (v !== undefined) {
      redacted[k] = v;
    }
  }
  return JSON.stringify(redacted).slice(0, 1500);
}

export async function recordEmailDelivery(db, record) {
  if (!db || !(await tableExists(db, "email_center_deliveries"))) return null;
  const ts = nowIso();
  const redacted = Boolean(record.body_redacted);
  const safeSubject = redactSensitiveText(record.subject || "", redacted).slice(0, 200);
  const safePreview = redactSensitiveText(record.body_preview || "", redacted).slice(0, 260);
  await db
    .prepare(
      `INSERT INTO email_center_deliveries (
        delivery_id, idempotency_key, kind, channel, trigger_source,
        actor_user_id, actor_role, target_user_id, recipient_email,
        from_email, reply_to, subject, body_preview, body_redacted,
        status, transport, provider_message_id, error_code, error_message,
        retryable, retry_count, max_retries, parent_delivery_id,
        batch_id, thread_id, inbound_message_id, metadata_json,
        sent_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      record.delivery_id,
      record.idempotency_key || null,
      record.kind,
      record.channel || "transactional",
      record.trigger_source || "system_event",
      record.actor_user_id || null,
      record.actor_role || null,
      record.target_user_id || null,
      record.recipient_email,
      record.from_email,
      record.reply_to || null,
      safeSubject,
      safePreview,
      redacted ? 1 : 0,
      record.status,
      record.transport || null,
      record.provider_message_id || null,
      record.error_code || null,
      record.error_message ? String(record.error_message).slice(0, 240) : null,
      record.retryable ? 1 : 0,
      Number(record.retry_count || 0),
      Number(record.max_retries || 3),
      record.parent_delivery_id || null,
      record.batch_id || null,
      record.thread_id || null,
      record.inbound_message_id || null,
      sanitizeMetadataForStorage(record.metadata),
      record.sent_at || null,
      ts,
      ts
    )
    .run();
  return record.delivery_id;
}

async function claimEmailDelivery(db, record) {
  if (!db || !(await tableExists(db, "email_center_deliveries"))) {
    return { claimed: true, persisted: false, existing: null };
  }
  const ts = nowIso();
  const redacted = Boolean(record.body_redacted);
  const safeSubject = redactSensitiveText(record.subject || "", redacted).slice(0, 200);
  const safePreview = redactSensitiveText(record.body_preview || "", redacted).slice(0, 260);

  const insertRes = await db
    .prepare(
      `INSERT OR IGNORE INTO email_center_deliveries (
        delivery_id, idempotency_key, kind, channel, trigger_source,
        actor_user_id, actor_role, target_user_id, recipient_email,
        from_email, reply_to, subject, body_preview, body_redacted,
        status, transport, provider_message_id, error_code, error_message,
        retryable, retry_count, max_retries, parent_delivery_id,
        batch_id, thread_id, inbound_message_id, metadata_json,
        sent_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      record.delivery_id,
      record.idempotency_key || null,
      record.kind,
      record.channel || "transactional",
      record.trigger_source || "system_event",
      record.actor_user_id || null,
      record.actor_role || null,
      record.target_user_id || null,
      record.recipient_email,
      record.from_email,
      record.reply_to || null,
      safeSubject,
      safePreview,
      redacted ? 1 : 0,
      record.status || "sending",
      record.transport || null,
      record.provider_message_id || null,
      record.error_code || null,
      record.error_message ? String(record.error_message).slice(0, 240) : null,
      record.retryable ? 1 : 0,
      Number(record.retry_count || 0),
      Number(record.max_retries || 3),
      record.parent_delivery_id || null,
      record.batch_id || null,
      record.thread_id || null,
      record.inbound_message_id || null,
      sanitizeMetadataForStorage(record.metadata),
      record.sent_at || null,
      ts,
      ts
    )
    .run();

  const changes = Number(insertRes?.meta?.changes ?? insertRes?.changes ?? 0);
  if (changes >= 1) {
    return { claimed: true, persisted: true, existing: null };
  }
  if (record.idempotency_key) {
    const existing = await db
      .prepare("SELECT * FROM email_center_deliveries WHERE idempotency_key = ? LIMIT 1")
      .bind(record.idempotency_key)
      .first();
    if (existing) {
      return { claimed: false, persisted: true, existing };
    }
  }
  return { claimed: true, persisted: false, existing: null };
}

async function finalizeEmailDelivery(db, deliveryId, patch = {}) {
  if (!db || !(await tableExists(db, "email_center_deliveries"))) return null;
  const ts = nowIso();
  await db
    .prepare(
      `UPDATE email_center_deliveries
       SET status = ?,
           transport = COALESCE(?, transport),
           provider_message_id = ?,
           error_code = ?,
           error_message = ?,
           retryable = ?,
           sent_at = ?,
           updated_at = ?
       WHERE delivery_id = ?`
    )
    .bind(
      patch.status,
      patch.transport || null,
      patch.provider_message_id || null,
      patch.error_code || null,
      patch.error_message ? String(patch.error_message).slice(0, 240) : null,
      patch.retryable ? 1 : 0,
      patch.sent_at || null,
      ts,
      deliveryId
    )
    .run();
  return deliveryId;
}

export async function getEmailDeliveryStatus(db, { deliveryId = null, idempotencyKey = null } = {}) {
  if (!db || !(await tableExists(db, "email_center_deliveries"))) return null;
  let row = null;
  if (deliveryId) {
    row = await db
      .prepare("SELECT * FROM email_center_deliveries WHERE delivery_id = ? LIMIT 1")
      .bind(String(deliveryId))
      .first();
  } else if (idempotencyKey) {
    row = await db
      .prepare("SELECT * FROM email_center_deliveries WHERE idempotency_key = ? LIMIT 1")
      .bind(String(idempotencyKey))
      .first();
  }
  if (!row) return null;
  return {
    delivery_id: row.delivery_id,
    idempotency_key: row.idempotency_key,
    kind: row.kind,
    channel: row.channel,
    trigger_source: row.trigger_source,
    target_user_id: row.target_user_id,
    recipient_masked: maskEmailAddress(row.recipient_email),
    from_email: row.from_email,
    reply_to: row.reply_to,
    delivery_status: row.status,
    ...describeDeliverySemantics(row.status),
    transport: row.transport,
    message_id: row.provider_message_id,
    error_code: row.error_code,
    error_message: row.error_message,
    retryable: Number(row.retryable) === 1 && row.status === "failed",
    retry_count: Number(row.retry_count || 0),
    max_retries: Number(row.max_retries || 3),
    batch_id: row.batch_id,
    thread_id: row.thread_id,
    sent_at: row.sent_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function buildIdempotentReplayResult(existing) {
  const status = String(existing?.status || "failed");
  if (status === "sending") {
    throw new EmailServiceError("email_idempotency_in_flight", "相同幂等键的邮件正在发送中，请勿并发重复发送", 409, {
      retryable: false,
      duplicate_prevented: true,
      delivery_id: existing.delivery_id,
      delivery_status: "sending",
      ...describeDeliverySemantics("sending"),
    });
  }
  if (status === "unknown") {
    throw new EmailServiceError(
      "email_delivery_status_unknown",
      "相同幂等键的上次发信结果未知，为防止重复投递禁止自动重发，请人工核查或使用新请求",
      409,
      {
        retryable: false,
        outcome_unknown: true,
        duplicate_prevented: true,
        delivery_id: existing.delivery_id,
        delivery_status: "unknown",
        ...describeDeliverySemantics("unknown"),
      }
    );
  }
  if (status === "failed") {
    throw new EmailServiceError(
      existing.error_code || "email_idempotency_already_failed",
      existing.error_message || "该幂等键对应的发信请求已失败，禁止自动重放同一幂等键",
      409,
      {
        retryable: false,
        duplicate_prevented: true,
        delivery_id: existing.delivery_id,
        delivery_status: "failed",
        ...describeDeliverySemantics("failed"),
      }
    );
  }
  return {
    ok: status === "delivered" || status === "queued",
    idempotent_reused: true,
    duplicate_prevented: true,
    delivery_id: existing.delivery_id,
    transport: existing.transport || "cached",
    delivery_status: status,
    ...describeDeliverySemantics(status),
    delivered: status === "delivered" ? [existing.recipient_email] : [],
    queued: status === "queued" ? [existing.recipient_email] : [],
    permanent_bounces: status === "rejected" ? [existing.recipient_email] : [],
    suppressed_recipients: status === "suppressed" ? [existing.recipient_email] : [],
    message_id: existing.provider_message_id || existing.delivery_id,
    from: existing.from_email,
    reply_to: existing.reply_to || DEFAULT_REPLY_TO_EMAIL,
    kind: existing.kind,
    recipient: existing.recipient_email,
    sent_at: existing.sent_at || existing.created_at,
    error_code: existing.error_code || null,
    error_message: existing.error_message || null,
    retryable: Number(existing.retryable) === 1 && status === "failed",
  };
}

export async function sendTransactionalEmail(env, options = {}) {
  const db = env?.WYJ_DB || options.db || null;
  const deliveryId = cleanSingleLineText(String(options.deliveryId || generateId("dlv")), {
    maxLength: 80,
    field: "deliveryId",
  });
  const idempotencyKey = options.idempotencyKey
    ? cleanSingleLineText(String(options.idempotencyKey), { maxLength: 140, field: "idempotencyKey" })
    : null;

  // Render only system templates. Keep administrator drafts and prepared envelopes intact.
  const owner = options.userId || options.targetUserId;
  let locale = options.locale;
  if (owner && db?.prepare && !locale && options.channel === 'transactional' && !options.html) {
    try {
      locale = (await db.prepare('SELECT locale FROM task45_display_language WHERE user_id=?1').bind(owner).first())?.locale;
    } catch (error) {
      // Recovery and security notices must still work during a schema rollback.
      console.warn(JSON.stringify({event:'mail_locale_unavailable', error_name:safeErrorName(error)}));
    }
  }
  const event = options.kind === 'account_security_notice' && eventCopy(options.securityEvent,locale);
  const message = buildEmailMessage({ ...options, deliveryId, locale,
    eventSummary: event?.body ?? options.eventSummary,
  }, env);

  if (options.requireVerifiedEmail === true && db) {
    const uid = options.userId || options.targetUserId;
    if (!uid) {
      throw new EmailServiceError("email_verified_user_required", "需要提供有效用户 ID 以校验已验证邮箱", 400);
    }
    const verifiedBinding = await resolveVerifiedUserEmail(db, uid);
    if (!verifiedBinding || !verifiedBinding.verified || verifiedBinding.email !== message.to) {
      throw new EmailServiceError("email_recipient_not_verified", "收件邮箱尚未完成绑定验证，禁止发送此类安全邮件", 403);
    }
  } else if (options.requireVerifiedEmail === true && options.emailVerified !== true) {
    throw new EmailServiceError("email_recipient_not_verified", "收件邮箱尚未完成验证，禁止发送此类安全邮件", 403);
  }

  const allowedTestRecipients = parseAllowedTestRecipients(env);
  if (allowedTestRecipients.length > 0 && !allowedTestRecipients.includes(message.to)) {
    throw new EmailServiceError(
      "email_recipient_not_allowlisted",
      "当前环境已启用测试收件人白名单限制，仅允许发送给授权测试邮箱",
      403
    );
  }

  const initialTransport = resolveEmailTransport(env);
  const claim = await claimEmailDelivery(db, {
    delivery_id: deliveryId,
    idempotency_key: idempotencyKey,
    kind: message.kind,
    channel: options.channel || "transactional",
    trigger_source: options.triggerSource || "system_event",
    actor_user_id: options.actorUserId || null,
    actor_role: options.actorRole || null,
    target_user_id: options.userId || options.targetUserId || null,
    recipient_email: message.to,
    from_email: message.from,
    reply_to: message.replyTo,
    subject: message.subject,
    body_preview: message.text.slice(0, 240),
    body_redacted: message.sensitiveOtp,
    status: "sending",
    transport: initialTransport,
    retryable: false,
    retry_count: Number(options.retryCount || 0),
    parent_delivery_id: options.parentDeliveryId || null,
    batch_id: options.batchId || null,
    thread_id: options.threadId || null,
    inbound_message_id: options.inboundMessageId || null,
    metadata: options.metadata,
  });

  if (!claim.claimed && claim.existing) {
    return buildIdempotentReplayResult(claim.existing);
  }

  const persistFailure = async (err, status = "failed") => {
    const finalStatus = status === "unknown" ? "unknown" : "failed";
    const retryableFlag = finalStatus === "unknown" ? false : Boolean(err.retryable);
    if (claim.persisted) {
      await finalizeEmailDelivery(db, deliveryId, {
        status: finalStatus,
        transport: resolveEmailTransport(env),
        error_code: err.code,
        error_message: err.message,
        retryable: retryableFlag,
        sent_at: null,
      });
    } else {
      await recordEmailDelivery(db, {
        delivery_id: deliveryId,
        idempotency_key: idempotencyKey,
        kind: message.kind,
        channel: options.channel || "transactional",
        trigger_source: options.triggerSource || "system_event",
        actor_user_id: options.actorUserId || null,
        actor_role: options.actorRole || null,
        target_user_id: options.userId || options.targetUserId || null,
        recipient_email: message.to,
        from_email: message.from,
        reply_to: message.replyTo,
        subject: message.subject,
        body_preview: message.text.slice(0, 240),
        body_redacted: message.sensitiveOtp,
        status: finalStatus,
        transport: resolveEmailTransport(env),
        error_code: err.code,
        error_message: err.message,
        retryable: retryableFlag,
        retry_count: Number(options.retryCount || 0),
        parent_delivery_id: options.parentDeliveryId || null,
        batch_id: options.batchId || null,
        thread_id: options.threadId || null,
        inbound_message_id: options.inboundMessageId || null,
        metadata: options.metadata,
      });
    }
  };

  if (options.enforceRateLimit !== false && db) {
    const maxCount = OTP_REDACTED_KINDS.has(message.kind)
      ? Math.max(1, Number(env?.EMAIL_OTP_RATE_LIMIT_MAX || 5) || 5)
      : Math.max(1, Number(env?.EMAIL_TRANSACTIONAL_RATE_LIMIT_MAX || 20) || 20);
    const rate = await checkD1RateLimit(db, {
      recipientEmail: message.to,
      kind: message.kind,
      targetUserId: options.userId || options.targetUserId || null,
      windowSeconds: 600,
      maxCount,
    });
    if (!rate.allowed) {
      const rateErr = new EmailServiceError("email_rate_limited", "该收件人短期内发信过于频繁，请稍后再试", 429, {
        retryable: true,
        limit: rate.limit,
        window_seconds: rate.window_seconds,
      });
      await persistFailure(rateErr, "failed");
      rateErr.details = { ...(rateErr.details || {}), delivery_id: deliveryId, delivery_status: "failed", ...describeDeliverySemantics("failed") };
      throw rateErr;
    }
  }

  if (!emailSendingEnabled(env)) {
    const disabledErr = new EmailServiceError("email_sending_disabled", "当前环境未开启 EMAIL_SENDING_ENABLED", 503, {
      retryable: true,
    });
    await persistFailure(disabledErr, "failed");
    disabledErr.details = { ...(disabledErr.details || {}), delivery_id: deliveryId, delivery_status: "failed", ...describeDeliverySemantics("failed") };
    throw disabledErr;
  }

  const transport = resolveEmailTransport(env);
  if (transport === "unconfigured") {
    const cfgErr = new EmailServiceError(
      "email_transport_unconfigured",
      "未配置 Workers EMAIL Binding 或 Cloudflare Email REST 凭据",
      503,
      { retryable: true }
    );
    await persistFailure(cfgErr, "failed");
    cfgErr.details = { ...(cfgErr.details || {}), delivery_id: deliveryId, delivery_status: "failed", ...describeDeliverySemantics("failed") };
    throw cfgErr;
  }

  try {
    const result =
      transport === "workers_binding"
        ? await sendViaWorkersBinding(env, message, deliveryId)
        : await sendViaCloudflareRest(env, message, deliveryId);

    if (claim.persisted) {
      await finalizeEmailDelivery(db, deliveryId, {
        status: result.delivery_status,
        transport: result.transport,
        provider_message_id: result.message_id,
        error_code: result.error_code,
        error_message: result.error_message,
        retryable: false,
        sent_at: result.ok ? result.sent_at : null,
      });
    } else {
      await recordEmailDelivery(db, {
        delivery_id: deliveryId,
        idempotency_key: idempotencyKey,
        kind: message.kind,
        channel: options.channel || "transactional",
        trigger_source: options.triggerSource || "system_event",
        actor_user_id: options.actorUserId || null,
        actor_role: options.actorRole || null,
        target_user_id: options.userId || options.targetUserId || null,
        recipient_email: message.to,
        from_email: message.from,
        reply_to: message.replyTo,
        subject: message.subject,
        body_preview: message.text.slice(0, 240),
        body_redacted: message.sensitiveOtp,
        status: result.delivery_status,
        transport: result.transport,
        provider_message_id: result.message_id,
        error_code: result.error_code,
        error_message: result.error_message,
        retryable: false,
        retry_count: Number(options.retryCount || 0),
        parent_delivery_id: options.parentDeliveryId || null,
        batch_id: options.batchId || null,
        thread_id: options.threadId || null,
        inbound_message_id: options.inboundMessageId || null,
        metadata: options.metadata,
        sent_at: result.ok ? result.sent_at : null,
      });
    }

    return result;
  } catch (error) {
    const serviceErr =
      error instanceof EmailServiceError
        ? error
        : classifyProviderError({ status: 0, error, ambiguousAfterDispatch: true });
    const isUnknownOutcome =
      Boolean(serviceErr.details?.outcome_unknown) || serviceErr.details?.delivery_status === "unknown";
    const finalStatus = isUnknownOutcome ? "unknown" : "failed";
    if (isUnknownOutcome) {
      serviceErr.retryable = false;
    }

    await persistFailure(serviceErr, finalStatus);

    serviceErr.details = {
      ...(serviceErr.details || {}),
      delivery_id: deliveryId,
      delivery_status: finalStatus,
      outcome_unknown: isUnknownOutcome,
      ...describeDeliverySemantics(finalStatus),
    };
    throw serviceErr;
  }
}

export async function safeSendTransactionalEmail(env, options = {}) {
  const deliveryId = cleanSingleLineText(String(options.deliveryId || generateId("dlv")), {
    maxLength: 80,
    field: "deliveryId",
  });
  try {
    return await sendTransactionalEmail(env, { ...options, deliveryId });
  } catch (error) {
    const err = error instanceof EmailServiceError
      ? error
      : new EmailServiceError("email_send_failed", error?.message || "邮件投递失败", 502, { retryable: true });
    const finalStatus = err.details?.delivery_status || (err.details?.outcome_unknown ? "unknown" : "failed");
    return {
      ok: false,
      delivery_id: err.details?.delivery_id || deliveryId,
      delivery_status: finalStatus,
      ...describeDeliverySemantics(finalStatus),
      delivered: [],
      queued: [],
      permanent_bounces: [],
      suppressed_recipients: [],
      error_code: err.code,
      error_message: err.message,
      status_code: err.status,
      retryable: finalStatus === "unknown" ? false : Boolean(err.retryable),
      outcome_unknown: finalStatus === "unknown",
      retry_after: err.details?.retry_after || null,
      transport: resolveEmailTransport(env),
      kind: options.kind || "security_notice",
      recipient: options.to || options.recipient || null,
    };
  }
}

export async function sendEmailBindingCode(env, options = {}) {
  return safeSendTransactionalEmail(env, {
    ...options,
    kind: "email_bind_verification",
    channel: "transactional",
    triggerSource: options.triggerSource || "task27_email_bind",
    purpose: options.purpose || "bind",
    requireVerifiedEmail: false,
    redactSensitiveBody: true,
  });
}

export async function sendLoginMfaCode(env, options = {}) {
  return safeSendTransactionalEmail(env, {
    ...options,
    kind: "login_mfa_code",
    channel: "transactional",
    triggerSource: options.triggerSource || "task27_login_mfa",
    purpose: options.purpose || "login_mfa",
    requireVerifiedEmail: options.requireVerifiedEmail !== false,
    redactSensitiveBody: true,
  });
}

export async function sendVerificationCode(env, options = {}) {
  const purpose = String(options.purpose || "").trim().toLowerCase();
  if (purpose === "bind" || purpose === "change_bind" || purpose === "register") {
    return sendEmailBindingCode(env, options);
  }
  if (purpose === "login_mfa" || purpose === "login") {
    return sendLoginMfaCode(env, options);
  }
  const triggerSource =
    options.triggerSource ||
    (purpose === "recovery" || purpose === "password_reset" || purpose === "reset"
      ? "task27_password_reset"
      : purpose === "mfa_enable" || purpose === "mfa"
        ? "task27_mfa_enable"
        : "task27_verification");
  return safeSendTransactionalEmail(env, {
    ...options,
    kind: options.kind || "verification_code",
    channel: "transactional",
    triggerSource,
    purpose: options.purpose || "security",
    requireVerifiedEmail: options.requireVerifiedEmail !== false,
    redactSensitiveBody: true,
  });
}

export async function sendPasswordResetNotice(env, options = {}) {
  return sendTransactionalEmail(env, {
    ...options,
    kind: "password_reset_notice",
    channel: "transactional",
    triggerSource: options.triggerSource || "password_reset",
  });
}

export async function sendPasswordChangedNotice(env, options = {}) {
  return sendTransactionalEmail(env, {
    ...options,
    kind: "password_changed_notice",
    channel: "transactional",
    triggerSource: options.triggerSource || "password_changed",
  });
}

export async function sendMfaChangedNotice(env, options = {}) {
  return sendTransactionalEmail(env, {
    ...options,
    kind: "mfa_changed_notice",
    channel: "transactional",
    triggerSource: options.triggerSource || "mfa_changed",
  });
}

export async function sendSessionSecurityNotice(env, options = {}) {
  return sendTransactionalEmail(env, {
    ...options,
    kind: "session_security_notice",
    channel: "transactional",
    triggerSource: options.triggerSource || "session_security",
  });
}

export async function sendAccountSecurityNotice(env, options = {}) {
  return sendTransactionalEmail(env, {
    ...options,
    kind: options.kind || "account_security_notice",
    channel: "transactional",
    triggerSource: options.triggerSource || "account_security",
  });
}

export const sendVerificationCodeEmail = sendVerificationCode;
export const sendLoginMfaCodeEmail = sendLoginMfaCode;
export const sendPasswordResetEmail = sendPasswordResetNotice;
export const sendMfaStatusChangeNotice = sendMfaChangedNotice;

export async function sendOrderStatusNotice(env, options = {}) {
  return sendTransactionalEmail(env, {
    ...options,
    kind: options.kind || "order_status_notice",
    channel: "transactional",
    triggerSource: options.triggerSource || "order_status",
  });
}

export async function sendMembershipChangeNotice(env, options = {}) {
  return sendTransactionalEmail(env, {
    ...options,
    kind: "membership_change_notice",
    channel: "transactional",
    triggerSource: options.triggerSource || "membership_change",
  });
}

export async function sendSystemMaintenanceNotice(env, options = {}) {
  return sendTransactionalEmail(env, {
    ...options,
    kind: options.kind || "system_maintenance_notice",
    channel: options.channel || "admin_manual",
    triggerSource: options.triggerSource || "system_maintenance",
  });
}

export async function sendSupportReplyEmail(env, options = {}) {
  const authorized = supportSenderAuthorized(env);
  const requestedFrom = options.from
    ? cleanEmailAddress(options.from, "from")
    : authorized
      ? SUPPORT_FROM_EMAIL
      : DEFAULT_FROM_EMAIL;

  if (requestedFrom === SUPPORT_FROM_EMAIL && !authorized) {
    throw new EmailServiceError(
      "email_sender_unauthorized",
      "当前环境尚未启用 support@thewyj.uk 发件身份配置（EMAIL_SUPPORT_SENDER_AUTHORIZED=true），与账户权限无关；请改用 auto 自动降级或 noreply@thewyj.uk（Reply-To: support@thewyj.uk）",
      403
    );
  }

  return sendTransactionalEmail(env, {
    ...options,
    kind: "support_reply",
    from: requestedFrom,
    fromName: requestedFrom === SUPPORT_FROM_EMAIL ? SUPPORT_FROM_NAME : DEFAULT_FROM_NAME,
    replyTo: SUPPORT_FROM_EMAIL,
    replyToName: SUPPORT_FROM_NAME,
    channel: "support_reply",
    triggerSource: options.triggerSource || "support_reply",
  });
}

export async function sendSupportAutoAckEmail(env, options = {}) {
  return safeSendTransactionalEmail(env, {
    ...options,
    kind: "support_auto_ack",
    from: DEFAULT_FROM_EMAIL,
    fromName: DEFAULT_FROM_NAME,
    replyTo: SUPPORT_FROM_EMAIL,
    replyToName: SUPPORT_FROM_NAME,
    channel: "transactional",
    triggerSource: "inbound_auto_ack",
    enforceRateLimit: true,
  });
}

export async function notifyAutomaticBusinessEmail(contextOrEnv, options = {}) {
  const env = contextOrEnv?.env || contextOrEnv || {};
  const db = env?.WYJ_DB || options.db || null;
  const userId = options.userId || options.targetUserId || null;

  try {
    if (options.optionalBusiness === true && userId && db) {
      const { isOptionalEmailAllowed } = await import("./task34-notifications.mjs");
      if (!(await isOptionalEmailAllowed(db, userId))) {
        return { ok: true, skipped: true, reason: "optional_email_preference_disabled" };
      }
    }
    let recipientEmail = options.recipient || options.to || null;
    if (!recipientEmail && userId && db) {
      const binding = await resolveVerifiedUserEmail(db, userId);
      if (!binding || !binding.verified) {
        return { ok: false, skipped: true, reason: "no_verified_email" };
      }
      recipientEmail = binding.email;
    }
    if (!recipientEmail) {
      return { ok: false, skipped: true, reason: "missing_recipient" };
    }

    return await safeSendTransactionalEmail(env, {
      ...options,
      to: recipientEmail,
      userId,
      targetUserId: userId,
      channel: "transactional",
      triggerSource: options.triggerSource || options.kind || "business_event",
    });
  } catch (error) {
    return {
      ok: false,
      skipped: false,
      delivery_status: "failed",
      error_code: error?.code || "email_auto_notify_failed",
      error_message: error?.message || "自动通知邮件失败",
    };
  }
}
