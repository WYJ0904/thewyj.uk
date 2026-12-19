/**
 * Pure, XSS-safe Markdown parser and HTML renderer shared between Edge SSR
 * (functions/_lib/task50-ssr.mjs) and the browser creator/reader views
 * (js/profile/app.js). Zero external dependencies, zero raw HTML pass-through.
 */

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function sanitizeHref(rawUrl) {
  const value = String(rawUrl ?? "").trim();
  if (!value || value.length > 2048) return "";
  if (/[\x00-\x1f\x7f]/.test(value)) return "";
  if (value.startsWith("#")) return value;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
  } catch (_) {
    return "";
  }
  return "";
}

export function sanitizeImageSrc(rawSrc, { allowBlob = false } = {}) {
  const value = String(rawSrc ?? "").trim();
  if (!value || value.length > 1024) return "";
  if (/[\x00-\x1f\x7f]/.test(value)) return "";
  // Enforce same-origin public media or brand assets so CSP img-src 'self' is
  // never violated and third-party tracking pixels cannot leak visitor IPs.
  if (/^\/api\/public-media\/[A-Za-z0-9_-]{8,96}(?:\?preview=1)?$/.test(value)) {
    return value;
  }
  if (/^\/assets\/[A-Za-z0-9/_-]+\.(?:png|jpg|jpeg|webp|gif)$/i.test(value)) {
    return value;
  }
  if (allowBlob && /^blob:https?:\/\/[^/\s]+\/[A-Za-z0-9-]+$/i.test(value)) {
    return value;
  }
  return "";
}

function slugifyHeading(text, usedSlugs) {
  const base = String(text || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 48) || "section";
  let candidate = base;
  let n = 2;
  while (usedSlugs.has(candidate)) {
    candidate = `${base}-${n}`;
    n += 1;
  }
  usedSlugs.add(candidate);
  return candidate;
}

export function computeWordMetrics(markdown) {
  const text = String(markdown || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, " $1 ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, " $1 ")
    .replace(/[#>*_~|-]+/g, " ")
    .trim();
  if (!text) return { wordCount: 0, readingMinutes: 1 };
  const cjk = (text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu) || []).length;
  const latinWords = text
    .replace(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  const wordCount = cjk + latinWords;
  const readingMinutes = Math.max(1, Math.ceil(cjk / 380 + latinWords / 210));
  return { wordCount, readingMinutes };
}

export function extractMarkdownPlainSummary(markdown, maxLen = 180) {
  const plain = String(markdown || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(?:#{1,6}|>|\*|-|\+|\d+\.)\s+/gm, "")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return "";
  return plain.length > maxLen ? `${plain.slice(0, maxLen - 1).trimEnd()}…` : plain;
}

function findClosingParen(source, openParenIdx) {
  let depth = 1;
  for (let idx = openParenIdx + 1; idx < source.length; idx += 1) {
    const ch = source[idx];
    if (ch === "\\" && idx + 1 < source.length) {
      idx += 1;
      continue;
    }
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth === 0) return idx;
    }
  }
  return source.indexOf(")", openParenIdx + 1);
}

function renderInline(text, options = {}) {
  const source = String(text ?? "");
  let out = "";
  let i = 0;
  while (i < source.length) {
    // Escaped punctuation
    if (source[i] === "\\" && i + 1 < source.length && /[\\`*_{}[\]()#+\-.!~|]/.test(source[i + 1])) {
      out += escapeHtml(source[i + 1]);
      i += 2;
      continue;
    }
    // Inline code
    if (source[i] === "`") {
      const end = source.indexOf("`", i + 1);
      if (end > i) {
        out += `<code>${escapeHtml(source.slice(i + 1, end))}</code>`;
        i = end + 1;
        continue;
      }
    }
    // Image ![alt](src)
    if (source[i] === "!" && source[i + 1] === "[") {
      const closeBracket = source.indexOf("]", i + 2);
      if (closeBracket > i + 1 && source[closeBracket + 1] === "(") {
        const closeParen = findClosingParen(source, closeBracket + 1);
        if (closeParen > closeBracket + 1) {
          const alt = source.slice(i + 2, closeBracket);
          const rawTarget = source.slice(closeBracket + 2, closeParen).trim();
          const urlPart = rawTarget.split(/\s+/)[0];
          const safeSrc = sanitizeImageSrc(urlPart, options);
          if (safeSrc) {
            out += `<figure class="blog-inline-figure"><img src="${escapeHtml(safeSrc)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" />${alt ? `<figcaption>${escapeHtml(alt)}</figcaption>` : ""}</figure>`;
          } else {
            const safeLink = sanitizeHref(urlPart);
            out += safeLink
              ? `<a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer nofollow ugc">${escapeHtml(alt || safeLink)}</a>`
              : `<span class="blog-blocked-media">[${escapeHtml(alt || "image")}]</span>`;
          }
          i = closeParen + 1;
          continue;
        }
      }
    }
    // Link [label](url)
    if (source[i] === "[") {
      const closeBracket = source.indexOf("]", i + 1);
      if (closeBracket > i && source[closeBracket + 1] === "(") {
        const closeParen = findClosingParen(source, closeBracket + 1);
        if (closeParen > closeBracket + 1) {
          const label = source.slice(i + 1, closeBracket);
          const rawTarget = source.slice(closeBracket + 2, closeParen).trim().split(/\s+/)[0];
          const safeHref = sanitizeHref(rawTarget);
          if (safeHref) {
            const external = /^https?:/i.test(safeHref);
            out += external
              ? `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer nofollow ugc">${renderInline(label, options)}</a>`
              : `<a href="${escapeHtml(safeHref)}">${renderInline(label, options)}</a>`;
          } else {
            out += escapeHtml(label);
          }
          i = closeParen + 1;
          continue;
        }
      }
    }
    // Bold **text** or __text__
    if ((source.startsWith("**", i) || source.startsWith("__", i))) {
      const delim = source.slice(i, i + 2);
      const end = source.indexOf(delim, i + 2);
      if (end > i + 2) {
        out += `<strong>${renderInline(source.slice(i + 2, end), options)}</strong>`;
        i = end + 2;
        continue;
      }
    }
    // Strikethrough ~~text~~
    if (source.startsWith("~~", i)) {
      const end = source.indexOf("~~", i + 2);
      if (end > i + 2) {
        out += `<del>${renderInline(source.slice(i + 2, end), options)}</del>`;
        i = end + 2;
        continue;
      }
    }
    // Italic *text* or _text_
    if ((source[i] === "*" || source[i] === "_") && source[i + 1] !== source[i]) {
      const delim = source[i];
      const prevChar = i > 0 ? source[i - 1] : " ";
      const nextChar = source[i + 1] || " ";
      if (delim === "*" || /\s/.test(prevChar)) {
        const end = source.indexOf(delim, i + 1);
        if (end > i + 1 && !/\s/.test(nextChar)) {
          out += `<em>${renderInline(source.slice(i + 1, end), options)}</em>`;
          i = end + 1;
          continue;
        }
      }
    }
    out += escapeHtml(source[i]);
    i += 1;
  }
  return out;
}

function splitTableRow(line) {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line) {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

export function renderSafeMarkdown(markdown, options = {}) {
  const raw = String(markdown ?? "").replace(/\r\n?/g, "\n");
  if (!raw.trim()) return { html: "", headings: [] };
  const lines = raw.split("\n");
  const blocks = [];
  const headings = [];
  const usedSlugs = new Set();
  let idx = 0;

  while (idx < lines.length) {
    const line = lines[idx];
    if (!line.trim()) {
      idx += 1;
      continue;
    }

    // Fenced code block ```lang
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})\s*([A-Za-z0-9_+-]{0,24})?\s*$/);
    if (fenceMatch) {
      const fenceChar = fenceMatch[1][0];
      const fenceLen = fenceMatch[1].length;
      const lang = fenceMatch[2] ? fenceMatch[2].toLowerCase() : "";
      const codeLines = [];
      idx += 1;
      while (idx < lines.length) {
        const closeMatch = lines[idx].match(/^\s*(`{3,}|~{3,})\s*$/);
        if (closeMatch && closeMatch[1][0] === fenceChar && closeMatch[1].length >= fenceLen) {
          idx += 1;
          break;
        }
        codeLines.push(lines[idx]);
        idx += 1;
      }
      const langAttr = lang ? ` class="language-${escapeHtml(lang)}" data-lang="${escapeHtml(lang)}"` : "";
      blocks.push(`<pre class="blog-code-block"><code${langAttr}>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    // ATX Heading
    const headingMatch = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawTitle = headingMatch[2].trim();
      const id = slugifyHeading(rawTitle, usedSlugs);
      headings.push({ level, id, text: rawTitle });
      blocks.push(`<h${level} id="${escapeHtml(id)}">${renderInline(rawTitle, options)}</h${level}>`);
      idx += 1;
      continue;
    }

    // Horizontal rule
    if (/^\s{0,3}(?:(\*\s*){3,}|(-\s*){3,}|(_\s*){3,})$/.test(line)) {
      blocks.push("<hr />");
      idx += 1;
      continue;
    }

    // Blockquote
    if (/^\s{0,3}>\s?/.test(line)) {
      const quoteLines = [];
      while (idx < lines.length && (/^\s{0,3}>\s?/.test(lines[idx]) || (lines[idx].trim() && quoteLines.length && !/^\s{0,3}(?:#{1,6}\s|```|~~~|[-*+]\s|\d+\.\s)/.test(lines[idx])))) {
        quoteLines.push(lines[idx].replace(/^\s{0,3}>\s?/, ""));
        idx += 1;
      }
      const inner = renderSafeMarkdown(quoteLines.join("\n"), options).html;
      blocks.push(`<blockquote>${inner}</blockquote>`);
      continue;
    }

    // GFM Table
    if (line.includes("|") && idx + 1 < lines.length && isTableSeparator(lines[idx + 1])) {
      const headers = splitTableRow(line);
      const alignments = splitTableRow(lines[idx + 1]).map((cell) => {
        if (cell.startsWith(":") && cell.endsWith(":")) return "center";
        if (cell.endsWith(":")) return "right";
        return "left";
      });
      idx += 2;
      const bodyRows = [];
      while (idx < lines.length && lines[idx].trim() && lines[idx].includes("|")) {
        bodyRows.push(splitTableRow(lines[idx]));
        idx += 1;
      }
      const thead = `<thead><tr>${headers.map((h, col) => `<th align="${alignments[col] || "left"}">${renderInline(h, options)}</th>`).join("")}</tr></thead>`;
      const tbody = bodyRows.length
        ? `<tbody>${bodyRows.map((row) => `<tr>${headers.map((_, col) => `<td align="${alignments[col] || "left"}">${renderInline(row[col] ?? "", options)}</td>`).join("")}</tr>`).join("")}</tbody>`
        : "";
      blocks.push(`<div class="blog-table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Unordered or ordered list
    const ulMatch = line.match(/^\s{0,3}[-*+]\s+(.*)$/);
    const olMatch = line.match(/^\s{0,3}\d+[.)]\s+(.*)$/);
    if (ulMatch || olMatch) {
      const ordered = Boolean(olMatch);
      const tag = ordered ? "ol" : "ul";
      const items = [];
      while (idx < lines.length) {
        const cur = lines[idx];
        const m = ordered ? cur.match(/^\s{0,3}\d+[.)]\s+(.*)$/) : cur.match(/^\s{0,3}[-*+]\s+(.*)$/);
        if (!m) break;
        let itemText = m[1];
        const taskMatch = !ordered ? itemText.match(/^\[([ xX])\]\s+(.*)$/) : null;
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === "x";
          items.push(`<li class="blog-task-item"><input type="checkbox" disabled${checked ? " checked" : ""} /> <span>${renderInline(taskMatch[2], options)}</span></li>`);
        } else {
          items.push(`<li>${renderInline(itemText, options)}</li>`);
        }
        idx += 1;
      }
      blocks.push(`<${tag}>${items.join("")}</${tag}>`);
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (
      idx < lines.length
      && lines[idx].trim()
      && !/^\s{0,3}(?:#{1,6}\s|(`{3,}|~{3,})|>\s?|[-*+]\s|\d+[.)]\s|(?:(\*\s*){3,}|(-\s*){3,}|(_\s*){3,})$)/.test(lines[idx])
      && !(lines[idx].includes("|") && idx + 1 < lines.length && isTableSeparator(lines[idx + 1]))
    ) {
      paraLines.push(lines[idx].trim());
      idx += 1;
    }
    blocks.push(`<p>${renderInline(paraLines.join(" "), options)}</p>`);
  }

  return { html: blocks.join("\n"), headings };
}

// Study lists opt into a plain-text definition layout. Mixed Markdown keeps
// the full Task50 rendering, so a malformed row cannot hide a lesson.
export function studyPairs(text) {
  const rows = String(text || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!rows.length || rows.length > 1000) return null;
  const pairs = [];
  for (const row of rows) {
    if (/[#<>*`\[\]]/.test(row)) return null;
    const match = /^(.{1,120}?)(?:\t+| +[—–-] +)(.{1,500})$/u.exec(row);
    if (!match || !match[1].trim() || !match[2].trim()) return null;
    pairs.push([match[1].trim(), match[2].trim()]);
  }
  return pairs;
}
