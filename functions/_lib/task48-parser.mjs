export const TASK48_DEFAULT_MAX_FILE_BYTES = 50 * 1024 * 1024;
export const TASK48_DEFAULT_MAX_PDF_PAGES = 500;
export const TASK48_DEFAULT_MAX_CHARS = 0;
export const TASK48_DEFAULT_MAX_CHUNKS = 0;
export const TASK48_DEFAULT_PARSE_TIMEOUT_MS = 18_000;
export const TASK48_DEFAULT_CHUNK_SIZE = 550;
export const TASK48_DEFAULT_CHUNK_OVERLAP = 90;
export const TASK48_DEFAULT_BATCH_BYTES = 192 * 1024;
export const TASK48_DEFAULT_BATCH_PAGES = 25;
export const TASK48_ALLOWED_EXTENSIONS = Object.freeze([".txt", ".md", ".markdown", ".pdf"]);

const CJK_RUN_RE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+/gu;
const LATIN_TOKEN_RE = /[a-z0-9_.-]+/g;

export class Task48Error extends Error {
  constructor(message, status = 400, code = "knowledge_error", retryable = false, details = null) {
    super(message);
    this.name = "Task48Error";
    this.status = status;
    this.code = code;
    this.retryable = Boolean(retryable);
    this.details = details;
  }
}

export function normalizeDocExtension(fileName) {
  const clean = String(fileName || "").trim().toLowerCase();
  const match = /(\.[a-z0-9]{1,16})$/.exec(clean);
  return match ? match[1] : "";
}

export function resolveKnowledgeDocType(fileName, mimeType = "") {
  const ext = normalizeDocExtension(fileName);
  const mime = String(mimeType || "").toLowerCase().split(";", 1)[0].trim();
  if (ext === ".txt") {
    if (mime && !["text/plain", "application/octet-stream", ""].includes(mime)) {
      throw new Task48Error("TXT 文件类型声明不匹配，仅支持纯文本 UTF-8 文件", 400, "knowledge_unsupported_format");
    }
    return { docType: "txt", mimeType: "text/plain", ext };
  }
  if (ext === ".md" || ext === ".markdown") {
    if (mime && !["text/markdown", "text/x-markdown", "text/plain", "application/octet-stream", ""].includes(mime)) {
      throw new Task48Error("Markdown 文件类型声明不匹配，仅支持 .md / .markdown 文本文件", 400, "knowledge_unsupported_format");
    }
    return { docType: "md", mimeType: "text/markdown", ext };
  }
  if (ext === ".pdf") {
    if (mime && !["application/pdf", "application/x-pdf", "application/octet-stream", ""].includes(mime)) {
      throw new Task48Error("PDF 文件类型声明不匹配，仅支持标准 PDF 文档", 400, "knowledge_unsupported_format");
    }
    return { docType: "pdf", mimeType: "application/pdf", ext };
  }
  throw new Task48Error(
    "仅支持 TXT、Markdown（.md/.markdown）和可提取文字的 PDF 文件",
    400,
    "knowledge_unsupported_format",
  );
}

export function tokenizeForFts(value) {
  const normalized = String(value || "")
    .normalize("NFKC")
    .toLocaleLowerCase();
  if (!normalized.trim()) return "";
  const tokens = [];
  for (const m of normalized.matchAll(LATIN_TOKEN_RE)) {
    if (m[0]) tokens.push(m[0]);
  }
  for (const m of normalized.matchAll(CJK_RUN_RE)) {
    const run = m[0];
    const chars = [...run];
    for (let i = 0; i < chars.length; i += 1) {
      tokens.push(chars[i]);
      if (i + 1 < chars.length) {
        tokens.push(chars[i] + chars[i + 1]);
      }
    }
  }
  return tokens.join(" ");
}

const NATURAL_QUESTION_STOP_RE = /(请问|请问一下|请说明|是什么|是多少|有哪些|怎么样|如何|为什么|属于|哪个文件|第几页|资料库中|是否包含|可以吗|吗|呢|的|了|与|和|或)/gu;
const NATURAL_EN_STOPWORDS = new Set(["what", "which", "where", "when", "who", "how", "is", "are", "was", "were", "the", "a", "an", "of", "in", "on", "to", "for", "and", "or", "does", "do", "please", "tell", "me", "about"]);

export function buildFtsMatchQuery(rawQuery, { operator = "AND", filterStopwords = false } = {}) {
  const clean = String(rawQuery || "").trim().slice(0, 160);
  if (!clean) {
    throw new Task48Error("请输入搜索关键词", 400, "knowledge_query_empty");
  }
  const sourceText = filterStopwords
    ? clean.replace(NATURAL_QUESTION_STOP_RE, " ")
    : clean;
  const normalized = sourceText.normalize("NFKC").toLocaleLowerCase();
  const terms = [];
  for (const m of normalized.matchAll(LATIN_TOKEN_RE)) {
    const token = m[0].replace(/[^a-z0-9_]/g, "");
    if (!token) continue;
    if (filterStopwords && NATURAL_EN_STOPWORDS.has(token)) continue;
    terms.push(`"${token}"`);
  }
  for (const m of normalized.matchAll(CJK_RUN_RE)) {
    const chars = [...m[0]];
    if (chars.length === 1) {
      if (!filterStopwords) terms.push(`"${chars[0]}"`);
    } else {
      for (let i = 0; i + 1 < chars.length; i += 1) {
        terms.push(`"${chars[i] + chars[i + 1]}"`);
      }
    }
  }
  const unique = [...new Set(terms)].slice(0, operator === "OR" ? 24 : 16);
  if (!unique.length) {
    if (filterStopwords) return buildFtsMatchQuery(clean, { operator, filterStopwords: false });
    throw new Task48Error("请输入有效的检索关键词（支持中文、日文、英文或数字）", 400, "knowledge_query_invalid");
  }
  const joinOp = operator === "OR" ? " OR " : " AND ";
  return unique.join(joinOp);
}

export function buildHighlightedParts(contentText, rawQuery, maxLength = 220) {
  const text = String(contentText || "").replace(/\s+/g, " ").trim();
  if (!text) return [];
  const lowerText = text.toLocaleLowerCase();
  const terms = [];
  const normQuery = String(rawQuery || "").normalize("NFKC").trim();
  for (const m of normQuery.toLocaleLowerCase().matchAll(/[a-z0-9_.-]+|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+/gu)) {
    if (m[0]) terms.push(m[0]);
  }
  if (!terms.length && normQuery) terms.push(normQuery.toLocaleLowerCase());

  let firstHit = -1;
  for (const term of terms) {
    const idx = lowerText.indexOf(term);
    if (idx >= 0 && (firstHit < 0 || idx < firstHit)) firstHit = idx;
  }

  let start = 0;
  let end = Math.min(text.length, maxLength);
  if (firstHit >= 0 && text.length > maxLength) {
    start = Math.max(0, firstHit - Math.floor(maxLength / 3));
    end = Math.min(text.length, start + maxLength);
    if (end - start < maxLength) start = Math.max(0, end - maxLength);
  }
  let windowText = text.slice(start, end);
  const prefixEllipsis = start > 0 ? "…" : "";
  const suffixEllipsis = end < text.length ? "…" : "";
  if (prefixEllipsis) windowText = prefixEllipsis + windowText;
  if (suffixEllipsis) windowText = windowText + suffixEllipsis;

  const escaped = terms
    .slice()
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .filter(Boolean);
  if (!escaped.length) return [{ text: windowText, match: false }];

  const highlightRe = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = [];
  let cursor = 0;
  for (const match of windowText.matchAll(highlightRe)) {
    const index = match.index ?? 0;
    if (index > cursor) parts.push({ text: windowText.slice(cursor, index), match: false });
    parts.push({ text: match[0], match: true });
    cursor = index + match[0].length;
  }
  if (cursor < windowText.length) parts.push({ text: windowText.slice(cursor), match: false });
  return parts.length ? parts : [{ text: windowText, match: false }];
}

function checkDeadline(deadline) {
  if (Date.now() > deadline) {
    throw new Task48Error(
      "文档解析超时（超出处理时限），请检查文件复杂度或拆分后重试",
      408,
      "knowledge_parse_timeout",
      true,
    );
  }
}

function decodeUtf8Text(bytes) {
  if (!bytes || bytes.byteLength === 0) {
    throw new Task48Error("文件内容为空，无法建立索引", 422, "knowledge_empty_or_invalid_text", true);
  }
  for (let i = 0; i < Math.min(bytes.length, 65536); i += 1) {
    if (bytes[i] === 0) {
      throw new Task48Error("检测到二进制内容（非纯文本 UTF-8），请上传合法 TXT 或 Markdown 文件", 422, "knowledge_empty_or_invalid_text", true);
    }
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Task48Error("文本不是有效 UTF-8 编码，请另存为 UTF-8 后重试", 422, "knowledge_empty_or_invalid_text", true);
  }
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  if (!text.trim()) {
    throw new Task48Error("文档没有可索引的文本内容", 422, "knowledge_empty_or_invalid_text", true);
  }
  return text.replace(/\r\n?/g, "\n");
}

function normalizeChunkingConfig(chunkSize, chunkOverlap) {
  const safeSize = Math.max(180, Math.min(1200, Math.floor(Number(chunkSize || TASK48_DEFAULT_CHUNK_SIZE))));
  const maxOverlap = Math.min(300, Math.floor(safeSize * 0.45));
  const rawOverlap = Number(chunkOverlap);
  const safeOverlap = Number.isFinite(rawOverlap) && rawOverlap >= 0
    ? Math.min(maxOverlap, Math.floor(rawOverlap))
    : Math.min(maxOverlap, TASK48_DEFAULT_CHUNK_OVERLAP);
  return { chunkSize: safeSize, chunkOverlap: safeOverlap };
}

export function splitTextWithOverlap(rawText, {
  chunkSize = TASK48_DEFAULT_CHUNK_SIZE,
  chunkOverlap = TASK48_DEFAULT_CHUNK_OVERLAP,
  deadline = Date.now() + TASK48_DEFAULT_PARSE_TIMEOUT_MS,
} = {}) {
  const clean = String(rawText || "").trim();
  if (!clean) return [];
  const cfg = normalizeChunkingConfig(chunkSize, chunkOverlap);
  if (clean.length <= cfg.chunkSize) return [clean];

  const slices = [];
  let start = 0;
  while (start < clean.length) {
    checkDeadline(deadline);
    let end = Math.min(clean.length, start + cfg.chunkSize);
    if (end < clean.length) {
      const windowSlice = clean.slice(start, end);
      const minBreak = Math.floor(cfg.chunkSize * 0.45);
      let breakAt = -1;
      for (let i = windowSlice.length - 1; i >= minBreak; i -= 1) {
        if (/[。！？.!?\n;；]/.test(windowSlice[i])) {
          breakAt = i + 1;
          break;
        }
        if (breakAt < 0 && /\s/.test(windowSlice[i])) {
          breakAt = i + 1;
        }
      }
      if (breakAt >= minBreak) end = start + breakAt;
    }
    const piece = clean.slice(start, end).trim();
    if (piece) slices.push(piece);
    if (end >= clean.length) break;
    const nextStart = Math.max(start + 1, end - cfg.chunkOverlap);
    if (nextStart <= start) break;
    start = nextStart;
  }
  return slices;
}

function splitParagraphBlocks(lines, {
  isMarkdown = false,
  chunkSize = TASK48_DEFAULT_CHUNK_SIZE,
  chunkOverlap = TASK48_DEFAULT_CHUNK_OVERLAP,
  maxChunks = TASK48_DEFAULT_MAX_CHUNKS,
  deadline,
  initialHeading = "",
  lineOffset = 0,
  paragraphOffset = 0,
}) {
  const chunkCap = Number(maxChunks || 0);
  const chunks = [];
  let paragraphIndex = paragraphOffset;
  let currentHeading = initialHeading;
  let buffer = [];
  let blockStart = 1 + lineOffset;

  const flush = (lineEnd) => {
    checkDeadline(deadline);
    const raw = buffer.join("\n").trim();
    buffer = [];
    if (!raw) return;
    const slices = splitTextWithOverlap(raw, { chunkSize, chunkOverlap, deadline });
    for (const slice of slices) {
      if (chunkCap > 0 && chunks.length >= chunkCap) {
        throw new Task48Error(
          `文档切片数量超出单文档安全上限（已达 ${chunkCap} 段），请调整配置或拆分文档`,
          422,
          "knowledge_too_many_chunks",
          false,
        );
      }
      paragraphIndex += 1;
      chunks.push({
        pageNumber: 1,
        paragraphIndex,
        sectionTitle: currentHeading,
        lineStart: blockStart,
        lineEnd: lineEnd + lineOffset,
        contentText: slice,
      });
    }
  };

  for (let idx = 0; idx < lines.length; idx += 1) {
    if (idx % 100 === 0) checkDeadline(deadline);
    const line = lines[idx];
    const localLineNo = idx + 1;
    const headingMatch = isMarkdown ? /^\s{0,3}(#{1,6})\s+(.+?)\s*#*$/.exec(line) : null;
    if (headingMatch) {
      flush(Math.max(blockStart - lineOffset, localLineNo - 1));
      currentHeading = headingMatch[2].trim().slice(0, 140);
      blockStart = localLineNo + lineOffset;
      buffer.push(line);
      flush(localLineNo);
      blockStart = localLineNo + 1 + lineOffset;
      continue;
    }
    if (!line.trim()) {
      flush(Math.max(blockStart - lineOffset, localLineNo - 1));
      blockStart = localLineNo + 1 + lineOffset;
      continue;
    }
    if (!buffer.length) blockStart = localLineNo + lineOffset;
    buffer.push(line);
  }
  flush(lines.length);
  return { chunks, lastHeading: currentHeading, lastParagraphIndex: paragraphIndex };
}

// --- Lightweight pure-JS PDF text extractor (supports uncompressed & FlateDecode streams, ToUnicode CMaps, UTF-16BE, literal & hex strings) ---

function latin1Slice(bytes, start = 0, end = bytes.length) {
  let out = "";
  const chunk = 8192;
  for (let i = start; i < end; i += chunk) {
    out += String.fromCharCode(...bytes.subarray(i, Math.min(end, i + chunk)));
  }
  return out;
}

async function decompressFlateBytes(rawBytes) {
  for (const format of ["deflate", "deflate-raw"]) {
    try {
      const ds = new DecompressionStream(format);
      const writer = ds.writable.getWriter();
      const writePromise = writer.write(rawBytes).then(() => writer.close());
      writePromise.catch(() => undefined);
      const out = await new Response(ds.readable).arrayBuffer();
      await writePromise;
      return new Uint8Array(out);
    } catch {
      // Try raw deflate fallback if zlib wrapper wasn't present
    }
  }
  throw new Task48Error("PDF 压缩流损坏或使用了不受支持的编码", 422, "knowledge_pdf_corrupted", true);
}

function parsePdfObjects(bytes, deadline) {
  const full = latin1Slice(bytes);
  const headerIdx = full.indexOf("%PDF-");
  if (headerIdx < 0 || headerIdx > 1024) {
    throw new Task48Error("PDF 文件头无效或已损坏", 422, "knowledge_pdf_corrupted", true);
  }
  const hasEof = full.lastIndexOf("%%EOF") > headerIdx;
  if (!hasEof) {
    throw new Task48Error("PDF 文件不完整（缺少结尾标记），请重新导出后上传", 422, "knowledge_pdf_corrupted", true);
  }

  const objects = new Map();
  const objRe = /(?:^|[\r\n])\s*(\d+)\s+(\d+)\s+obj\b/g;
  const matches = [...full.matchAll(objRe)];
  if (!matches.length) {
    throw new Task48Error("PDF 结构损坏，未找到有效文档对象", 422, "knowledge_pdf_corrupted", true);
  }

  for (let i = 0; i < matches.length; i += 1) {
    if (i % 50 === 0) checkDeadline(deadline);
    const m = matches[i];
    const objNum = Number.parseInt(m[1], 10);
    const bodyStart = (m.index ?? 0) + m[0].length;
    const nextStart = i + 1 < matches.length ? (matches[i + 1].index ?? full.length) : full.length;
    const endObjRel = full.slice(bodyStart, nextStart).lastIndexOf("endobj");
    const bodyEnd = endObjRel >= 0 ? bodyStart + endObjRel : nextStart;
    const chunkText = full.slice(bodyStart, bodyEnd);

    const streamKw = chunkText.indexOf("stream");
    let dictText = chunkText;
    let streamBytes = null;
    if (streamKw >= 0) {
      const before = chunkText.slice(0, streamKw);
      if (/<<[\s\S]*>>\s*$/.test(before)) {
        dictText = before;
        let sStart = bodyStart + streamKw + 6;
        if (bytes[sStart] === 13 && bytes[sStart + 1] === 10) sStart += 2;
        else if (bytes[sStart] === 10 || bytes[sStart] === 13) sStart += 1;
        const endStreamRel = chunkText.indexOf("endstream", streamKw + 6);
        if (endStreamRel < 0) {
          throw new Task48Error("PDF 数据流不完整或已损坏", 422, "knowledge_pdf_corrupted", true);
        }
        let sEnd = bodyStart + endStreamRel;
        if (sEnd > sStart && bytes[sEnd - 1] === 10) sEnd -= 1;
        if (sEnd > sStart && bytes[sEnd - 1] === 13) sEnd -= 1;
        streamBytes = bytes.subarray(sStart, Math.max(sStart, sEnd));
      }
    }
    objects.set(objNum, { objNum, dictText, streamBytes });
  }

  const trailerIdx = full.lastIndexOf("trailer");
  const trailerText = trailerIdx >= 0 ? full.slice(trailerIdx) : full.slice(Math.max(0, full.length - 4096));
  if (/\/Encrypt\s+(?:\d+\s+\d+\s+R|<<)/.test(trailerText)) {
    throw new Task48Error("检测到加密或受密码保护的 PDF，请先解密后再上传", 422, "knowledge_pdf_encrypted", true);
  }
  for (const obj of objects.values()) {
    if (/\/Filter\s*\/Standard\b|\/Encrypt\s+\d+\s+\d+\s+R/.test(obj.dictText)) {
      throw new Task48Error("检测到加密或受密码保护的 PDF，请先解密后再上传", 422, "knowledge_pdf_encrypted", true);
    }
  }

  return { objects, trailerText };
}

function resolveRefNumber(text, key) {
  const m = new RegExp(`/${key}\\s+(\\d+)\\s+\\d+\\s+R`).exec(text);
  return m ? Number.parseInt(m[1], 10) : null;
}

function collectPdfPageObjects(objects, trailerText, deadline) {
  const pages = [];
  const visited = new Set();

  const walkPages = (objNum, depth = 0) => {
    checkDeadline(deadline);
    if (!objNum || visited.has(objNum) || depth > 32) return;
    visited.add(objNum);
    const obj = objects.get(objNum);
    if (!obj) return;
    const isPagesNode = /\/Type\s*\/Pages\b/.test(obj.dictText);
    const kidsMatch = /\/Kids\s*\[([^\]]*)\]/.exec(obj.dictText);
    if (isPagesNode || kidsMatch) {
      const refs = [...(kidsMatch?.[1] || "").matchAll(/(\d+)\s+\d+\s+R/g)].map((r) => Number.parseInt(r[1], 10));
      for (const childId of refs) walkPages(childId, depth + 1);
      return;
    }
    if (/\/Type\s*\/Page\b/.test(obj.dictText)) {
      pages.push(obj);
    }
  };

  const rootNum = resolveRefNumber(trailerText, "Root");
  const rootObj = rootNum ? objects.get(rootNum) : null;
  const pagesRootNum = rootObj ? resolveRefNumber(rootObj.dictText, "Pages") : null;
  if (pagesRootNum) {
    walkPages(pagesRootNum, 0);
  }
  if (!pages.length) {
    for (const obj of objects.values()) {
      if (/\/Type\s*\/Page\b/.test(obj.dictText) && !/\/Type\s*\/Pages\b/.test(obj.dictText)) {
        pages.push(obj);
      }
    }
  }
  if (!pages.length) {
    throw new Task48Error("PDF 中未检测到有效页面，文件可能已损坏", 422, "knowledge_pdf_corrupted", true);
  }
  return pages;
}

async function decodeObjectStream(obj) {
  if (!obj?.streamBytes) return "";
  if (/\/Filter\s*(?:\[\s*)?\/FlateDecode\b/.test(obj.dictText)) {
    const out = await decompressFlateBytes(obj.streamBytes);
    return latin1Slice(out);
  }
  const unsupported = /\/Filter\s*(?:\[\s*)?\/([A-Za-z0-9]+)/.exec(obj.dictText);
  if (unsupported && unsupported[1] !== "FlateDecode") {
    throw new Task48Error(`PDF 使用了当前不支持的压缩过滤器（${unsupported[1]}）`, 422, "knowledge_pdf_corrupted", true);
  }
  return latin1Slice(obj.streamBytes);
}

function parseToUnicodeCmap(cmapText) {
  const map = new Map();
  const decodeHexUtf16 = (hex) => {
    const clean = hex.replace(/\s+/g, "");
    let str = "";
    for (let i = 0; i + 3 < clean.length; i += 4) {
      str += String.fromCharCode(Number.parseInt(clean.slice(i, i + 4), 16));
    }
    return str;
  };
  for (const block of cmapText.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const pair of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
      map.set(pair[1].toUpperCase(), decodeHexUtf16(pair[2]));
    }
  }
  for (const block of cmapText.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const line of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
      const start = Number.parseInt(line[1], 16);
      const end = Number.parseInt(line[2], 16);
      let dst = Number.parseInt(line[3], 16);
      const width = line[1].length;
      for (let code = start; code <= end && code - start < 512; code += 1) {
        map.set(code.toString(16).toUpperCase().padStart(width, "0"), String.fromCodePoint(dst));
        dst += 1;
      }
    }
  }
  return map;
}

function decodePdfLiteralString(raw) {
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch !== "\\") {
      out += ch;
      continue;
    }
    i += 1;
    if (i >= raw.length) break;
    const esc = raw[i];
    if (esc === "n") out += "\n";
    else if (esc === "r") out += "\r";
    else if (esc === "t") out += "\t";
    else if (esc === "b") out += "\b";
    else if (esc === "f") out += "\f";
    else if (esc === "(" || esc === ")" || esc === "\\") out += esc;
    else if (esc === "\r" && raw[i + 1] === "\n") i += 1;
    else if (esc === "\n" || esc === "\r") { /* line continuation */ }
    else if (/[0-7]/.test(esc)) {
      let oct = esc;
      if (i + 1 < raw.length && /[0-7]/.test(raw[i + 1])) { oct += raw[i + 1]; i += 1; }
      if (i + 1 < raw.length && /[0-7]/.test(raw[i + 1])) { oct += raw[i + 1]; i += 1; }
      out += String.fromCharCode(Number.parseInt(oct, 8));
    } else {
      out += esc;
    }
  }
  return out;
}

function decodePdfHexString(hexRaw, cmap) {
  const hex = hexRaw.replace(/\s+/g, "").toUpperCase();
  if (!hex) return "";
  if (hex.startsWith("FEFF") && hex.length >= 8) {
    let out = "";
    for (let i = 4; i + 3 < hex.length; i += 4) {
      out += String.fromCharCode(Number.parseInt(hex.slice(i, i + 4), 16));
    }
    return out;
  }
  if (cmap && cmap.size > 0) {
    let out = "";
    const step = [...cmap.keys()][0].length === 4 ? 4 : 2;
    if (hex.length % step === 0) {
      for (let i = 0; i + step <= hex.length; i += step) {
        const key = hex.slice(i, i + step);
        if (cmap.has(key)) out += cmap.get(key);
        else out += String.fromCharCode(Number.parseInt(key, 16));
      }
      if (out) return out;
    }
  }
  let out = "";
  const padded = hex.length % 2 === 1 ? `${hex}0` : hex;
  for (let i = 0; i < padded.length; i += 2) {
    const code = Number.parseInt(padded.slice(i, i + 2), 16);
    if (code >= 32 || code === 10 || code === 13 || code === 9) {
      out += String.fromCharCode(code);
    }
  }
  return out;
}

function extractTextFromPdfContentStream(streamText, fontCmaps) {
  const lines = [];
  let currentLine = "";
  let activeFont = "";
  let i = 0;
  const len = streamText.length;

  const pushLine = () => {
    const clean = currentLine.replace(/[ \t]+/g, " ").trim();
    if (clean) lines.push(clean);
    currentLine = "";
  };

  while (i < len) {
    const ch = streamText[i];
    if (ch === "%") {
      while (i < len && streamText[i] !== "\n" && streamText[i] !== "\r") i += 1;
      continue;
    }
    if (ch === "/" && /[A-Za-z0-9_]+/.test(streamText[i + 1] || "")) {
      const m = /^\/([A-Za-z0-9_]+)/.exec(streamText.slice(i, i + 64));
      if (m) {
        const rest = streamText.slice(i + m[0].length, i + m[0].length + 32);
        if (/^\s+\d+(?:\.\d+)?\s+Tf\b/.test(rest)) activeFont = m[1];
        i += m[0].length;
        continue;
      }
    }
    if (ch === "(") {
      let depth = 1;
      let raw = "";
      i += 1;
      while (i < len && depth > 0) {
        const c = streamText[i];
        if (c === "\\" && i + 1 < len) {
          raw += c + streamText[i + 1];
          i += 2;
          continue;
        }
        if (c === "(") depth += 1;
        else if (c === ")") {
          depth -= 1;
          if (depth === 0) { i += 1; break; }
        }
        raw += c;
        i += 1;
      }
      const after = streamText.slice(i, i + 16).trimStart();
      if (/^(?:Tj|['"])\b|^['"]/.test(after)) {
        currentLine += decodePdfLiteralString(raw);
        if (/^['"]/.test(after)) pushLine();
      }
      continue;
    }
    if (ch === "<" && streamText[i + 1] !== "<") {
      const closeIdx = streamText.indexOf(">", i + 1);
      if (closeIdx > i) {
        const hex = streamText.slice(i + 1, closeIdx);
        i = closeIdx + 1;
        const after = streamText.slice(i, i + 16).trimStart();
        if (/^(?:Tj|['"])\b|^['"]/.test(after)) {
          currentLine += decodePdfHexString(hex, fontCmaps.get(activeFont));
          if (/^['"]/.test(after)) pushLine();
        }
        continue;
      }
    }
    if (ch === "[") {
      let j = i + 1;
      let segment = "";
      while (j < len && streamText[j] !== "]") {
        if (streamText[j] === "(") {
          let depth = 1;
          let raw = "";
          j += 1;
          while (j < len && depth > 0) {
            const c = streamText[j];
            if (c === "\\" && j + 1 < len) { raw += c + streamText[j + 1]; j += 2; continue; }
            if (c === "(") depth += 1;
            else if (c === ")") { depth -= 1; if (depth === 0) { j += 1; break; } }
            raw += c;
            j += 1;
          }
          segment += decodePdfLiteralString(raw);
          continue;
        }
        if (streamText[j] === "<" && streamText[j + 1] !== "<") {
          const endHex = streamText.indexOf(">", j + 1);
          if (endHex > j) {
            segment += decodePdfHexString(streamText.slice(j + 1, endHex), fontCmaps.get(activeFont));
            j = endHex + 1;
            continue;
          }
        }
        const numMatch = /^-?\d+(?:\.\d+)?/.exec(streamText.slice(j, j + 16));
        if (numMatch) {
          if (Number.parseFloat(numMatch[0]) <= -180) segment += " ";
          j += numMatch[0].length;
          continue;
        }
        j += 1;
      }
      if (streamText[j] === "]") {
        const after = streamText.slice(j + 1, j + 16).trimStart();
        if (after.startsWith("TJ")) {
          currentLine += segment;
          i = j + 1;
          continue;
        }
      }
    }
    if (streamText.startsWith("T*", i) || streamText.startsWith("ET", i)) {
      const prev = i === 0 ? " " : streamText[i - 1];
      const next = streamText[i + 2] || " ";
      if (/\s/.test(prev) && /\s/.test(next)) {
        pushLine();
        i += 2;
        continue;
      }
    }
    if (streamText.startsWith("Td", i) || streamText.startsWith("TD", i) || streamText.startsWith("Tm", i)) {
      const prev = i === 0 ? " " : streamText[i - 1];
      const next = streamText[i + 2] || " ";
      if (/\s/.test(prev) && /\s/.test(next)) {
        pushLine();
        i += 2;
        continue;
      }
    }
    i += 1;
  }
  pushLine();
  return lines.join("\n");
}

async function parsePdfDocument(bytes, { maxPdfPages, maxChars, maxChunks, chunkSize, chunkOverlap, deadline }) {
  const { objects, trailerText } = parsePdfObjects(bytes, deadline);
  const pages = collectPdfPageObjects(objects, trailerText, deadline);
  if (pages.length > maxPdfPages) {
    throw new Task48Error(
      `PDF 页数超出上限（${pages.length} / ${maxPdfPages} 页），请拆分后上传`,
      422,
      "knowledge_pdf_too_many_pages",
      false,
      { page_count: pages.length, max_pdf_pages: maxPdfPages },
    );
  }

  const fontCmaps = new Map();
  for (const obj of objects.values()) {
    const toUniRef = resolveRefNumber(obj.dictText, "ToUnicode");
    if (toUniRef && objects.has(toUniRef)) {
      const cmapStream = await decodeObjectStream(objects.get(toUniRef));
      if (cmapStream) {
        const parsedMap = parseToUnicodeCmap(cmapStream);
        if (parsedMap.size > 0) fontCmaps.set(`obj_${obj.objNum}`, parsedMap);
      }
    }
  }

  const charCap = Number(maxChars || 0);
  const chunkCap = Number(maxChunks || 0);
  const chunks = [];
  let totalChars = 0;

  for (let pageIdx = 0; pageIdx < pages.length; pageIdx += 1) {
    checkDeadline(deadline);
    const pageObj = pages[pageIdx];
    const pageNumber = pageIdx + 1;

    const pageFontCmaps = new Map();
    const resRef = resolveRefNumber(pageObj.dictText, "Resources");
    const resDictText = resRef && objects.has(resRef) ? objects.get(resRef).dictText : pageObj.dictText;
    const fontRef = resolveRefNumber(resDictText, "Font");
    const fontSourceText = `${resDictText}\n${fontRef && objects.has(fontRef) ? objects.get(fontRef).dictText : ""}`;
    for (const fm of fontSourceText.matchAll(/\/([A-Za-z0-9_]+)\s+(\d+)\s+\d+\s+R/g)) {
      const cached = fontCmaps.get(`obj_${Number.parseInt(fm[2], 10)}`);
      if (cached) pageFontCmaps.set(fm[1], cached);
    }

    const contentRefs = [];
    const arrMatch = /\/Contents\s*\[([^\]]*)\]/.exec(pageObj.dictText);
    if (arrMatch) {
      for (const r of arrMatch[1].matchAll(/(\d+)\s+\d+\s+R/g)) {
        contentRefs.push(Number.parseInt(r[1], 10));
      }
    } else {
      const single = resolveRefNumber(pageObj.dictText, "Contents");
      if (single) contentRefs.push(single);
    }

    let pageText = "";
    for (const refNum of contentRefs) {
      checkDeadline(deadline);
      const streamObj = objects.get(refNum);
      if (!streamObj) continue;
      const streamStr = await decodeObjectStream(streamObj);
      const extracted = extractTextFromPdfContentStream(streamStr, pageFontCmaps);
      if (extracted) pageText += (pageText ? "\n" : "") + extracted;
    }

    const paragraphs = pageText
      .split(/\n{2,}|\n(?=[A-Z0-9#\u4e00-\u9fff])/)
      .map((p) => p.replace(/\s+/g, " ").trim())
      .filter(Boolean);

    let paragraphIndex = 0;
    for (const para of paragraphs) {
      if (charCap > 0 && totalChars + para.length > charCap) {
        throw new Task48Error(
          `文本字符数超出单文档安全上限（>${charCap} 字符），禁止截断索引`,
          422,
          "knowledge_text_too_large",
          false,
        );
      }
      const slices = splitTextWithOverlap(para, { chunkSize, chunkOverlap, deadline });
      for (const slice of slices) {
        if (chunkCap > 0 && chunks.length >= chunkCap) {
          throw new Task48Error(
            `PDF 切片数量超出安全上限（>${chunkCap} 段），禁止截断索引`,
            422,
            "knowledge_too_many_chunks",
            false,
          );
        }
        paragraphIndex += 1;
        totalChars += slice.length;
        chunks.push({
          pageNumber,
          paragraphIndex,
          sectionTitle: "",
          lineStart: 1,
          lineEnd: 1,
          contentText: slice.slice(0, 1200),
        });
      }
    }
  }

  if (!chunks.length) {
    throw new Task48Error(
      "PDF 未检测到可提取文字层（可能是纯扫描件或图片型 PDF）；第一阶段不做 OCR，请上传含文字层的 PDF 或转为 TXT/Markdown。",
      422,
      "knowledge_pdf_no_text_layer",
      true,
    );
  }

  return {
    pageCount: pages.length,
    charCount: totalChars,
    chunks,
  };
}

export async function parseKnowledgeDocument({
  docType,
  bytes,
  maxPdfPages = TASK48_DEFAULT_MAX_PDF_PAGES,
  maxChars = TASK48_DEFAULT_MAX_CHARS,
  maxChunks = TASK48_DEFAULT_MAX_CHUNKS,
  chunkSize = TASK48_DEFAULT_CHUNK_SIZE,
  chunkOverlap = TASK48_DEFAULT_CHUNK_OVERLAP,
  timeoutMs = TASK48_DEFAULT_PARSE_TIMEOUT_MS,
} = {}) {
  const resolvedTimeout = timeoutMs === undefined || timeoutMs === null ? TASK48_DEFAULT_PARSE_TIMEOUT_MS : Number(timeoutMs);
  const deadline = Date.now() + (Number.isFinite(resolvedTimeout) ? resolvedTimeout : TASK48_DEFAULT_PARSE_TIMEOUT_MS);
  if (docType === "pdf") {
    return await parsePdfDocument(bytes, { maxPdfPages, maxChars, maxChunks, chunkSize, chunkOverlap, deadline });
  }
  if (docType === "txt" || docType === "md") {
    const text = decodeUtf8Text(bytes);
    const charCap = Number(maxChars || 0);
    if (charCap > 0 && text.length > charCap) {
      throw new Task48Error(
        `文本字符数超出单文档上限（${text.length} / ${charCap} 字符），请拆分后上传`,
        422,
        "knowledge_text_too_large",
        false,
      );
    }
    const lines = text.split("\n");
    const { chunks } = splitParagraphBlocks(lines, {
      isMarkdown: docType === "md",
      chunkSize,
      chunkOverlap,
      maxChunks,
      deadline,
    });
    if (!chunks.length) {
      throw new Task48Error("文档没有可索引的文本内容", 422, "knowledge_empty_or_invalid_text", true);
    }
    return {
      pageCount: 1,
      charCount: text.length,
      chunks,
    };
  }
  throw new Task48Error("不支持的文档类型", 400, "knowledge_unsupported_format");
}

async function readStorageRangeBytes(storage, objectKey, offset, length) {
  const safeOffset = Math.max(0, Number(offset || 0));
  const safeLen = Math.max(0, Number(length || 0));
  if (safeLen === 0) return new Uint8Array(0);
  const obj = await storage?.get?.(objectKey, { range: { offset: safeOffset, length: safeLen } });
  if (!obj) {
    throw new Task48Error("私有存储中的原始文件已丢失，请删除后重新上传", 404, "knowledge_source_missing", false);
  }
  const bytes = new Uint8Array(await obj.arrayBuffer());
  if (bytes.byteLength > safeLen && safeOffset + safeLen <= bytes.byteLength && safeOffset > 0) {
    return bytes.subarray(safeOffset, safeOffset + safeLen);
  }
  if (bytes.byteLength > safeLen && safeOffset === 0) {
    return bytes.subarray(0, safeLen);
  }
  return bytes;
}

function utf8SafeCutIndex(bytes, fileSize, readStart) {
  if (readStart + bytes.byteLength >= fileSize) return bytes.byteLength;
  let end = bytes.byteLength;
  // Walk back incomplete trailing UTF-8 multibyte character (max 3 continuation bytes)
  let seqTail = end - 1;
  let cont = 0;
  while (seqTail >= 0 && cont < 4 && (bytes[seqTail] & 0xc0) === 0x80) {
    seqTail -= 1;
    cont += 1;
  }
  if (seqTail >= 0 && cont > 0) {
    const lead = bytes[seqTail];
    const expectedLen = (lead & 0xe0) === 0xc0 ? 2 : (lead & 0xf0) === 0xe0 ? 3 : (lead & 0xf8) === 0xf0 ? 4 : 1;
    if (end - seqTail < expectedLen) {
      end = seqTail;
    }
  } else if (end > 0 && (bytes[end - 1] & 0x80) !== 0 && (bytes[end - 1] & 0xc0) !== 0xc0) {
    // Trailing lone multibyte lead byte without continuation bytes
    end -= 1;
  }
  // Prefer clean newline cut when available inside trailing 25% of slice so lines/paragraphs never split across batches
  const nlMin = Math.floor(end * 0.25);
  for (let i = end - 1; i >= nlMin; i -= 1) {
    if (bytes[i] === 10) return i + 1;
  }
  return Math.max(1, end);
}

export async function parseTxtMdRangeBatchFromStorage(storage, objectKey, fileSize, docType, cursor = null, {
  batchBytes = TASK48_DEFAULT_BATCH_BYTES,
  chunkSize = TASK48_DEFAULT_CHUNK_SIZE,
  chunkOverlap = TASK48_DEFAULT_CHUNK_OVERLAP,
  maxChars = TASK48_DEFAULT_MAX_CHARS,
  maxChunks = TASK48_DEFAULT_MAX_CHUNKS,
  deadline = Date.now() + TASK48_DEFAULT_PARSE_TIMEOUT_MS,
} = {}) {
  if (!Number.isFinite(fileSize) || fileSize <= 0) {
    throw new Task48Error("文件内容为空，无法建立索引", 422, "knowledge_empty_or_invalid_text", true);
  }
  const byteOffset = Math.max(0, Number(cursor?.byteOffset || 0));
  if (byteOffset >= fileSize) {
    return {
      chunks: [],
      done: true,
      processedBytes: fileSize,
      totalBytes: fileSize,
      charDelta: 0,
      nextCursor: { ...cursor, byteOffset: fileSize },
    };
  }
  const readLen = Math.min(Math.max(16_384, Number(batchBytes || TASK48_DEFAULT_BATCH_BYTES)), fileSize - byteOffset);
  const rawSlice = await readStorageRangeBytes(storage, objectKey, byteOffset, readLen);
  const cut = utf8SafeCutIndex(rawSlice, fileSize, byteOffset);
  const sliceBytes = rawSlice.subarray(0, cut);
  if (byteOffset === 0) {
    for (let i = 0; i < Math.min(sliceBytes.byteLength, 65536); i += 1) {
      if (sliceBytes[i] === 0) {
        throw new Task48Error("检测到二进制内容（非纯文本 UTF-8），请上传合法 TXT 或 Markdown 文件", 422, "knowledge_empty_or_invalid_text", true);
      }
    }
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(sliceBytes);
  } catch {
    throw new Task48Error("文本不是有效 UTF-8 编码，请另存为 UTF-8 后重试", 422, "knowledge_empty_or_invalid_text", true);
  }
  if (byteOffset === 0 && text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const charCap = Number(maxChars || 0);
  const nextTotalChars = Number(cursor?.totalChars || 0) + text.length;
  if (charCap > 0 && nextTotalChars > charCap) {
    throw new Task48Error(
      `文本字符数超出单文档上限（${nextTotalChars} / ${charCap} 字符），请拆分后上传`,
      422,
      "knowledge_text_too_large",
      false,
    );
  }
  const normalized = text.replace(/\r\n?/g, "\n");
  const lines = normalized.endsWith("\n") ? normalized.slice(0, -1).split("\n") : normalized.split("\n");
  const prevLineOffset = Number(cursor?.lineOffset || 0);
  const prevParagraphOffset = Number(cursor?.paragraphOffset || 0);
  const { chunks, lastHeading, lastParagraphIndex } = normalized.trim()
    ? splitParagraphBlocks(lines, {
        isMarkdown: docType === "md",
        chunkSize,
        chunkOverlap,
        maxChunks: maxChunks > 0 ? Math.max(1, maxChunks - Number(cursor?.totalChunks || 0)) : 0,
        deadline,
        initialHeading: String(cursor?.currentHeading || ""),
        lineOffset: prevLineOffset,
        paragraphOffset: prevParagraphOffset,
      })
    : { chunks: [], lastHeading: String(cursor?.currentHeading || ""), lastParagraphIndex: prevParagraphOffset };

  const nextByteOffset = byteOffset + cut;
  const done = nextByteOffset >= fileSize;
  const totalChunksAfter = Number(cursor?.totalChunks || 0) + chunks.length;
  if (done && totalChunksAfter === 0) {
    throw new Task48Error("文档没有可索引的文本内容", 422, "knowledge_empty_or_invalid_text", true);
  }
  return {
    chunks,
    done,
    processedBytes: nextByteOffset,
    totalBytes: fileSize,
    charDelta: text.length,
    nextCursor: {
      mode: "txt_range",
      byteOffset: nextByteOffset,
      fileSize,
      currentHeading: lastHeading,
      lineOffset: prevLineOffset + lines.length,
      paragraphOffset: lastParagraphIndex,
      totalChars: nextTotalChars,
      totalChunks: totalChunksAfter,
    },
  };
}

function parseSinglePdfObjectSlice(objNum, sliceBytes) {
  const chunkText = latin1Slice(sliceBytes);
  const endObjRel = chunkText.lastIndexOf("endobj");
  const body = endObjRel >= 0 ? chunkText.slice(0, endObjRel) : chunkText;
  const streamKw = body.indexOf("stream");
  let dictText = body;
  let streamBytes = null;
  if (streamKw >= 0) {
    const before = body.slice(0, streamKw);
    if (/<<[\s\S]*>>\s*$/.test(before)) {
      dictText = before;
      let sStart = streamKw + 6;
      if (sliceBytes[sStart] === 13 && sliceBytes[sStart + 1] === 10) sStart += 2;
      else if (sliceBytes[sStart] === 10 || sliceBytes[sStart] === 13) sStart += 1;
      const endStreamRel = body.indexOf("endstream", streamKw + 6);
      if (endStreamRel < 0) {
        throw new Task48Error("PDF 数据流不完整或已损坏", 422, "knowledge_pdf_corrupted", true);
      }
      let sEnd = endStreamRel;
      if (sEnd > sStart && sliceBytes[sEnd - 1] === 10) sEnd -= 1;
      if (sEnd > sStart && sliceBytes[sEnd - 1] === 13) sEnd -= 1;
      streamBytes = sliceBytes.subarray(sStart, Math.max(sStart, sEnd));
    }
  }
  return { objNum, dictText, streamBytes };
}

async function scanPdfObjectRangesFromStorage(storage, objectKey, fileSize, deadline) {
  const head = await readStorageRangeBytes(storage, objectKey, 0, Math.min(1024, fileSize));
  const headText = latin1Slice(head);
  const headerIdx = headText.indexOf("%PDF-");
  if (headerIdx < 0 || headerIdx > 1024) {
    throw new Task48Error("PDF 文件头无效或已损坏", 422, "knowledge_pdf_corrupted", true);
  }
  const tailStart = Math.max(0, fileSize - 8192);
  const tail = await readStorageRangeBytes(storage, objectKey, tailStart, fileSize - tailStart);
  const tailText = latin1Slice(tail);
  if (!tailText.includes("%%EOF")) {
    throw new Task48Error("PDF 文件不完整（缺少结尾标记），请重新导出后上传", 422, "knowledge_pdf_corrupted", true);
  }
  const trailerIdx = tailText.lastIndexOf("trailer");
  const trailerText = trailerIdx >= 0 ? tailText.slice(trailerIdx) : tailText;
  if (/\/Encrypt\s+(?:\d+\s+\d+\s+R|<<)/.test(trailerText)) {
    throw new Task48Error("检测到加密或受密码保护的 PDF，请先解密后再上传", 422, "knowledge_pdf_encrypted", true);
  }

  const objEntries = [];
  const objRe = /(?:^|[\r\n])\s*(\d+)\s+\d+\s+obj\b/g;
  const fullObj = await storage.get(objectKey);
  if (!fullObj) {
    throw new Task48Error("私有存储中的原始文件已丢失，请删除后重新上传", 404, "knowledge_source_missing", false);
  }

  let globalOffset = 0;
  let overlap = new Uint8Array(0);
  const scanWindow = (windowBytes, baseOffset) => {
    checkDeadline(deadline);
    const str = latin1Slice(windowBytes);
    objRe.lastIndex = 0;
    let m;
    while ((m = objRe.exec(str))) {
      const absHeaderStart = baseOffset + m.index;
      const bodyStart = baseOffset + m.index + m[0].length;
      if (!objEntries.length || objEntries[objEntries.length - 1].absHeaderStart < absHeaderStart) {
        objEntries.push({ objNum: Number.parseInt(m[1], 10), absHeaderStart, bodyStart });
      }
    }
  };

  if (fullObj.body?.getReader) {
    const reader = fullObj.body.getReader();
    try {
      let pendingChunks = [];
      let pendingLen = 0;
      const flushWindow = (force = false) => {
        if (!force && pendingLen < 1024 * 1024) return;
        const merged = new Uint8Array(overlap.byteLength + pendingLen);
        merged.set(overlap, 0);
        let pos = overlap.byteLength;
        for (const c of pendingChunks) {
          merged.set(c, pos);
          pos += c.byteLength;
        }
        scanWindow(merged, globalOffset - overlap.byteLength);
        globalOffset += pendingLen;
        const keep = Math.min(128, merged.byteLength);
        overlap = merged.slice(merged.byteLength - keep);
        pendingChunks = [];
        pendingLen = 0;
      };
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        pendingChunks.push(value);
        pendingLen += value.byteLength;
        flushWindow(false);
      }
      if (pendingLen > 0) flushWindow(true);
    } finally {
      reader.releaseLock();
    }
  } else {
    const allBytes = new Uint8Array(await fullObj.arrayBuffer());
    const step = 1024 * 1024;
    for (let pos = 0; pos < allBytes.byteLength; pos += step) {
      const winStart = Math.max(0, pos - 128);
      const winEnd = Math.min(allBytes.byteLength, pos + step);
      scanWindow(allBytes.subarray(winStart, winEnd), winStart);
    }
  }

  if (!objEntries.length) {
    throw new Task48Error("PDF 结构损坏，未找到有效文档对象", 422, "knowledge_pdf_corrupted", true);
  }
  const ranges = {};
  for (let i = 0; i < objEntries.length; i += 1) {
    const cur = objEntries[i];
    const nextStart = i + 1 < objEntries.length ? objEntries[i + 1].absHeaderStart : fileSize;
    ranges[cur.objNum] = [cur.bodyStart, nextStart];
  }
  return { ranges, trailerText };
}

export async function initPdfRangeCatalogFromStorage(storage, objectKey, fileSize, {
  maxPdfPages = TASK48_DEFAULT_MAX_PDF_PAGES,
  deadline = Date.now() + TASK48_DEFAULT_PARSE_TIMEOUT_MS,
} = {}) {
  const { ranges, trailerText } = await scanPdfObjectRangesFromStorage(storage, objectKey, fileSize, deadline);
  const objCache = new Map();
  const fetchObj = async (objNum, headerOnly = false) => {
    if (!objNum || !ranges[objNum]) return null;
    if (objCache.has(objNum)) return objCache.get(objNum);
    const [start, end] = ranges[objNum];
    const len = headerOnly ? Math.min(8192, Math.max(0, end - start)) : Math.max(0, end - start);
    const slice = await readStorageRangeBytes(storage, objectKey, start, len);
    const parsed = parseSinglePdfObjectSlice(objNum, slice);
    if (/\/Filter\s*\/Standard\b|\/Encrypt\s+\d+\s+\d+\s+R/.test(parsed.dictText)) {
      throw new Task48Error("检测到加密或受密码保护的 PDF，请先解密后再上传", 422, "knowledge_pdf_encrypted", true);
    }
    if (!headerOnly) objCache.set(objNum, parsed);
    return parsed;
  };

  const pageObjNums = [];
  const visited = new Set();
  const walkPages = async (objNum, depth = 0) => {
    checkDeadline(deadline);
    if (!objNum || visited.has(objNum) || depth > 32) return;
    visited.add(objNum);
    const obj = await fetchObj(objNum, true);
    if (!obj) return;
    const isPagesNode = /\/Type\s*\/Pages\b/.test(obj.dictText);
    const kidsMatch = /\/Kids\s*\[([^\]]*)\]/.exec(obj.dictText);
    if (isPagesNode || kidsMatch) {
      const refs = [...(kidsMatch?.[1] || "").matchAll(/(\d+)\s+\d+\s+R/g)].map((r) => Number.parseInt(r[1], 10));
      for (const childId of refs) await walkPages(childId, depth + 1);
      return;
    }
    if (/\/Type\s*\/Page\b/.test(obj.dictText)) {
      pageObjNums.push(objNum);
    }
  };

  const rootNum = resolveRefNumber(trailerText, "Root");
  const rootObj = rootNum ? await fetchObj(rootNum, true) : null;
  const pagesRootNum = rootObj ? resolveRefNumber(rootObj.dictText, "Pages") : null;
  if (pagesRootNum) {
    await walkPages(pagesRootNum, 0);
  }
  if (!pageObjNums.length) {
    for (const key of Object.keys(ranges)) {
      const objNum = Number(key);
      const obj = await fetchObj(objNum, true);
      if (obj && /\/Type\s*\/Page\b/.test(obj.dictText) && !/\/Type\s*\/Pages\b/.test(obj.dictText)) {
        pageObjNums.push(objNum);
      }
    }
  }
  if (!pageObjNums.length) {
    throw new Task48Error("PDF 中未检测到有效页面，文件可能已损坏", 422, "knowledge_pdf_corrupted", true);
  }
  if (pageObjNums.length > maxPdfPages) {
    throw new Task48Error(
      `PDF 页数超出上限（${pageObjNums.length} / ${maxPdfPages} 页），请拆分后上传`,
      422,
      "knowledge_pdf_too_many_pages",
      false,
      { page_count: pageObjNums.length, max_pdf_pages: maxPdfPages },
    );
  }
  return {
    mode: "pdf_range",
    fileSize,
    ranges,
    pageObjNums,
    pageIndex: 0,
    totalChars: 0,
    totalChunks: 0,
  };
}

export async function parsePdfPageBatchFromStorage(storage, objectKey, cursor, {
  batchPages = TASK48_DEFAULT_BATCH_PAGES,
  chunkSize = TASK48_DEFAULT_CHUNK_SIZE,
  chunkOverlap = TASK48_DEFAULT_CHUNK_OVERLAP,
  maxChars = TASK48_DEFAULT_MAX_CHARS,
  maxChunks = TASK48_DEFAULT_MAX_CHUNKS,
  deadline = Date.now() + TASK48_DEFAULT_PARSE_TIMEOUT_MS,
} = {}) {
  const ranges = cursor?.ranges || {};
  const pageObjNums = Array.isArray(cursor?.pageObjNums) ? cursor.pageObjNums : [];
  const startIdx = Math.max(0, Number(cursor?.pageIndex || 0));
  const endIdx = Math.min(pageObjNums.length, startIdx + Math.max(1, Number(batchPages || TASK48_DEFAULT_BATCH_PAGES)));
  const cmapCache = new Map();
  const dictCache = new Map();

  const fetchDictObj = async (objNum) => {
    if (!objNum || !ranges[objNum]) return null;
    if (dictCache.has(objNum)) return dictCache.get(objNum);
    const [start, end] = ranges[objNum];
    const len = Math.min(8192, Math.max(0, end - start));
    const slice = await readStorageRangeBytes(storage, objectKey, start, len);
    const parsed = parseSinglePdfObjectSlice(objNum, slice);
    if (/\/Filter\s*\/Standard\b|\/Encrypt\s+\d+\s+\d+\s+R/.test(parsed.dictText)) {
      throw new Task48Error("检测到加密或受密码保护的 PDF，请先解密后再上传", 422, "knowledge_pdf_encrypted", true);
    }
    dictCache.set(objNum, parsed);
    return parsed;
  };
  const fetchFullObj = async (objNum) => {
    if (!objNum || !ranges[objNum]) return null;
    const [start, end] = ranges[objNum];
    const slice = await readStorageRangeBytes(storage, objectKey, start, Math.max(0, end - start));
    return parseSinglePdfObjectSlice(objNum, slice);
  };

  const chunks = [];
  let charDelta = 0;
  let totalChars = Number(cursor?.totalChars || 0);
  let totalChunks = Number(cursor?.totalChunks || 0);
  const charCap = Number(maxChars || 0);
  const chunkCap = Number(maxChunks || 0);

  for (let idx = startIdx; idx < endIdx; idx += 1) {
    checkDeadline(deadline);
    const pageNum = pageObjNums[idx];
    const pageNumber = idx + 1;
    const pageObj = await fetchDictObj(pageNum);
    if (!pageObj) continue;

    const pageFontCmaps = new Map();
    const resRef = resolveRefNumber(pageObj.dictText, "Resources");
    const resObj = resRef ? await fetchDictObj(resRef) : null;
    const resDictText = resObj ? resObj.dictText : pageObj.dictText;
    const fontRef = resolveRefNumber(resDictText, "Font");
    const fontObj = fontRef ? await fetchDictObj(fontRef) : null;
    const fontSourceText = `${resDictText}\n${fontObj ? fontObj.dictText : ""}`;
    for (const fm of fontSourceText.matchAll(/\/([A-Za-z0-9_]+)\s+(\d+)\s+\d+\s+R/g)) {
      const fObjNum = Number.parseInt(fm[2], 10);
      const fontMeta = await fetchDictObj(fObjNum);
      if (fontMeta) {
        const toUniRef = resolveRefNumber(fontMeta.dictText, "ToUnicode");
        if (toUniRef && ranges[toUniRef]) {
          if (!cmapCache.has(toUniRef)) {
            const cmapObj = await fetchFullObj(toUniRef);
            const cmapStream = cmapObj ? await decodeObjectStream(cmapObj) : "";
            const parsedMap = cmapStream ? parseToUnicodeCmap(cmapStream) : new Map();
            cmapCache.set(toUniRef, parsedMap);
          }
          const map = cmapCache.get(toUniRef);
          if (map && map.size > 0) pageFontCmaps.set(fm[1], map);
        }
      }
    }

    const contentRefs = [];
    const arrMatch = /\/Contents\s*\[([^\]]*)\]/.exec(pageObj.dictText);
    if (arrMatch) {
      for (const r of arrMatch[1].matchAll(/(\d+)\s+\d+\s+R/g)) {
        contentRefs.push(Number.parseInt(r[1], 10));
      }
    } else {
      const single = resolveRefNumber(pageObj.dictText, "Contents");
      if (single) contentRefs.push(single);
    }

    let pageText = "";
    for (const refNum of contentRefs) {
      checkDeadline(deadline);
      const streamObj = await fetchFullObj(refNum);
      if (!streamObj) continue;
      const streamStr = await decodeObjectStream(streamObj);
      const extracted = extractTextFromPdfContentStream(streamStr, pageFontCmaps);
      if (extracted) pageText += (pageText ? "\n" : "") + extracted;
    }

    const paragraphs = pageText
      .split(/\n{2,}|\n(?=[A-Z0-9#\u4e00-\u9fff])/)
      .map((p) => p.replace(/\s+/g, " ").trim())
      .filter(Boolean);

    let paragraphIndex = 0;
    for (const para of paragraphs) {
      if (charCap > 0 && totalChars + para.length > charCap) {
        throw new Task48Error(
          `文本字符数超出单文档安全上限（>${charCap} 字符），禁止截断索引`,
          422,
          "knowledge_text_too_large",
          false,
        );
      }
      const slices = splitTextWithOverlap(para, { chunkSize, chunkOverlap, deadline });
      for (const slice of slices) {
        if (chunkCap > 0 && totalChunks >= chunkCap) {
          throw new Task48Error(
            `PDF 切片数量超出安全上限（>${chunkCap} 段），禁止截断索引`,
            422,
            "knowledge_too_many_chunks",
            false,
          );
        }
        paragraphIndex += 1;
        totalChars += slice.length;
        charDelta += slice.length;
        totalChunks += 1;
        chunks.push({
          pageNumber,
          paragraphIndex,
          sectionTitle: "",
          lineStart: 1,
          lineEnd: 1,
          contentText: slice.slice(0, 1200),
        });
      }
    }
  }

  const done = endIdx >= pageObjNums.length;
  if (done && totalChunks === 0) {
    throw new Task48Error(
      "PDF 未检测到可提取文字层（可能是纯扫描件或图片型 PDF）；第一阶段不做 OCR，请上传含文字层的 PDF 或转为 TXT/Markdown。",
      422,
      "knowledge_pdf_no_text_layer",
      true,
    );
  }
  return {
    chunks,
    done,
    processedPages: endIdx,
    totalPages: pageObjNums.length,
    charDelta,
    nextCursor: {
      ...cursor,
      pageIndex: endIdx,
      totalChars,
      totalChunks,
    },
  };
}
