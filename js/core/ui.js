import { displayLanguage, formatDateTime } from './locale.js?release=20261215-aeris-task50-profile-blog';
import { t } from './i18n.js?release=20261215-aeris-task50-profile-blog';
import { BUSINESS_TIME_ZONE } from "./config.js?release=20261215-aeris-task50-profile-blog";

export const $ = (id) => document.getElementById(id);

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>'"]/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
  }[char]));
}

export async function writeClipboardText(value) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(String(value));
      return true;
    } catch (_) {
      // Embedded browsers may expose the API but reject it; fall back below.
    }
  }

  const helper = document.createElement("textarea");
  helper.value = String(value);
  helper.setAttribute("readonly", "");
  helper.style.position = "fixed";
  helper.style.opacity = "0";
  helper.style.pointerEvents = "none";
  document.body.appendChild(helper);
  helper.focus();
  helper.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch (_) {
    copied = false;
  } finally {
    helper.remove();
  }
  return copied;
}

export function formatLocalDateTime(value, fallback = t('common.none')) {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  if (displayLanguage() !== "zh-CN") return formatDateTime(date, {
    timeZone: BUSINESS_TIME_ZONE, dateStyle: "medium", timeStyle: "medium", hourCycle: "h23",
  });
  const parts = Object.fromEntries(new Intl.DateTimeFormat("zh-CN", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}

// Native parse remains authoritative. Report a location only when the engine supplies one.
export function jsonDiagnostic(raw, error) {
  if (!(error instanceof SyntaxError)) return error.message;
  const message = error.message || "";
  const position = message.match(/position\s+(\d+)/i);
  const row = message.match(/line\s+(\d+)\s+(?:column|at column)\s+(\d+)/i);
  let location = "";
  if (position) {
    const before = raw.slice(0, Number(position[1])).split(/\r\n?|\n/);
    location = t('feedbackUI.location',{row:before.length,column:before.at(-1).length+1});
  } else if (row) {
    location = t('feedbackUI.location',{row:row[1],column:row[2]});
  }
  if (!raw.trim()) return t('feedbackUI.json');
  const nearError = position ? raw.slice(0, Number(position[1]) + 1) : raw;
  const suggestion = /,\s*[}\]]\s*$/.test(nearError) ? t('feedbackUI.comma')
    : /end of|unterminated|end of data/i.test(message) || /[{\[,:]$/.test(raw.trim()) || Number(position?.[1]) === raw.length ? t('feedbackUI.incomplete')
    : t('feedbackUI.format');
  return location + suggestion;
}

export function showJsonResult(target, text) {
  // Bound DOM size for large files. Use text nodes even for JSON containing HTML.
  if (text.length > 32000) { target.textContent = text; return; }
  const tokens = /"(?:[^"\\]|\\.)*"(?=\s*:)|"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/g;
  const fragment = document.createDocumentFragment();
  let end = 0;
  for (const token of text.matchAll(tokens)) {
    if (fragment.childNodes.length > 3000) { target.textContent = text; return; }
    const span = document.createElement("span");
    span.className = token[0].startsWith('"')
      ? (text[token.index + token[0].length] === ":" ? "json-key" : "json-string") : "json-literal";
    span.textContent = token[0];
    fragment.append(text.slice(end, token.index), span);
    end = token.index + token[0].length;
  }
  fragment.append(text.slice(end));
  target.replaceChildren(fragment);
}
