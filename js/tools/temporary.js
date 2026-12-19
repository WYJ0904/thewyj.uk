import { t } from '../core/i18n.js?release=20261219-aeris-task62-fluid-navigation';
function escapeWifiValue(value) {
  return String(value ?? "").replace(/([\\;,:"])/g, "\\$1");
}

export function buildWifiPayload({ name, security = "WPA", password = "", hidden = false } = {}) {
  const ssid = String(name ?? "");
  if (!ssid.trim()) throw new Error(t('toolRun.network'));
  if (/[\r\n\0]/.test(ssid)) throw new Error(t('toolRun.ssidLine'));
  if (new TextEncoder().encode(ssid).length > 32) throw new Error(t('toolRun.ssidSize'));
  const type = String(security || "WPA");
  if (!["WPA", "WEP", "nopass"].includes(type)) throw new Error(t('toolRun.wifiType'));
  let secret = String(password ?? "");
  if (/[\r\n\0]/.test(secret)) throw new Error(t('toolRun.passwordLine'));
  if (type === "nopass") secret = "";
  if (type === "WPA" && !(/^([0-9a-fA-F]{64})$/.test(secret) || (Array.from(secret).length >= 8 && Array.from(secret).length <= 63))) {
    throw new Error(t('toolRun.wpa'));
  }
  if (type === "WEP") {
    const bytes = new TextEncoder().encode(secret).length;
    if (!([5, 13].includes(bytes) || /^(?:[0-9a-fA-F]{10}|[0-9a-fA-F]{26})$/.test(secret))) {
      throw new Error(t('toolRun.wep'));
    }
  }
  return `WIFI:T:${type};S:${escapeWifiValue(ssid)};P:${escapeWifiValue(secret)};H:${hidden ? "true" : "false"};;`;
}

function escapeVcardValue(value) {
  return String(value ?? "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([;,])/g, "\\$1");
}

export function buildVcardPayload(values = {}) {
  const family = String(values.family || "").trim();
  const given = String(values.given || "").trim();
  const display = String(values.display || "").trim();
  const phone = String(values.phone || "").trim();
  const email = String(values.email || "").trim();
  const organization = String(values.organization || "").trim();
  const title = String(values.title || "").trim();
  const street = String(values.street || "").trim();
  const city = String(values.city || "").trim();
  const region = String(values.region || "").trim();
  const postal = String(values.postal || "").trim();
  const country = String(values.country || "").trim();
  const website = String(values.website || "").trim();
  const note = String(values.note || "").trim();
  if (![family, given, display, phone, email, organization, title, street, city, region, postal, country, website, note].some(Boolean)) throw new Error(t('toolRun.contactRequired'));
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error(t('toolRun.invalidEmail'));
  if (website) {
    let parsed;
    try {
      parsed = new URL(website);
    } catch (_) {
      throw new Error(t('toolRun.invalidUrl'));
    }
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error(t('toolRun.contactProtocol'));
  }
  const fullName = display || (family + given) || organization || phone || email;
  const addressPresent = [street, city, region, postal, country].some(Boolean);
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeVcardValue(family)};${escapeVcardValue(given)};;;`,
    `FN:${escapeVcardValue(fullName)}`,
    phone && `TEL;TYPE=CELL:${escapeVcardValue(phone)}`,
    email && `EMAIL;TYPE=INTERNET:${escapeVcardValue(email)}`,
    organization && `ORG:${escapeVcardValue(organization)}`,
    title && `TITLE:${escapeVcardValue(title)}`,
    addressPresent && `ADR;TYPE=HOME:;;${escapeVcardValue(street)};${escapeVcardValue(city)};${escapeVcardValue(region)};${escapeVcardValue(postal)};${escapeVcardValue(country)}`,
    website && `URL:${escapeVcardValue(website)}`,
    note && `NOTE:${escapeVcardValue(note)}`,
    "END:VCARD",
  ].filter(Boolean).join("\r\n");
}
