export const TASK48_DEFAULT_MAX_FILE_BYTES = 50 * 1024 * 1024;
export const TASK48_DEFAULT_MAX_PDF_PAGES = 500;
export const TASK48_DEFAULT_MAX_CHARS = 0;
export const TASK48_DEFAULT_MAX_CHUNKS = 0;
export const TASK48_DEFAULT_PARSE_TIMEOUT_MS = 18_000;
export const TASK48_DEFAULT_CHUNK_SIZE = 550;
export const TASK48_DEFAULT_CHUNK_OVERLAP = 90;
export const TASK48_DEFAULT_BATCH_BYTES = 192 * 1024;
export const TASK48_DEFAULT_BATCH_PAGES = 25;
export const TASK48_DEFAULT_WORD_BATCH_CHUNKS = 140;
export const TASK48_MAX_BINARY_DOC_BYTES = 32 * 1024 * 1024;
export const TASK48_ALLOWED_EXTENSIONS = Object.freeze([".txt", ".md", ".markdown", ".pdf", ".docx", ".doc"]);
export const TASK48_ALLOWED_DOC_TYPES = Object.freeze(["txt", "md", "pdf", "docx", "doc"]);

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
  if (ext === ".docx") {
    if (mime && ![
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/zip",
      "application/x-zip-compressed",
      "application/octet-stream",
      "",
    ].includes(mime)) {
      throw new Task48Error("DOCX 文件类型声明不匹配，仅支持标准 .docx 文档", 400, "knowledge_unsupported_format");
    }
    return {
      docType: "docx",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ext,
    };
  }
  if (ext === ".doc") {
    if (mime && !["application/msword", "application/vnd.ms-word", "application/x-msword", "application/octet-stream", ""].includes(mime)) {
      throw new Task48Error("DOC 文件类型声明不匹配，仅支持标准 .doc 文档", 400, "knowledge_unsupported_format");
    }
    return { docType: "doc", mimeType: "application/msword", ext };
  }
  throw new Task48Error(
    "仅支持 TXT、Markdown（.md/.markdown）、PDF 与 Word（.docx/.doc）文件",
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
    for (const part of m[0].split(/[.-]+/)) {
      const token = part.replace(/[^a-z0-9_]/g, "");
      if (!token) continue;
      if (filterStopwords && NATURAL_EN_STOPWORDS.has(token)) continue;
      terms.push(`"${token}"`);
    }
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

const SUPPORTED_TEXT_ENCODINGS = new Set(["utf-8", "utf-16le", "utf-16be", "shift_jis", "gb18030", "gbk", "euc-jp"]);

function decodeUtf8Text(bytes, encodingHint = "") {
  if (!bytes || bytes.byteLength === 0) {
    throw new Task48Error("文件内容为空，无法建立索引", 422, "knowledge_empty_or_invalid_text", true);
  }
  const hasUtf16LeBom = bytes.byteLength >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe;
  const hasUtf16BeBom = bytes.byteLength >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff;
  const hasUtf8Bom = bytes.byteLength >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
  const normalizedHint = String(encodingHint || "").trim().toLowerCase();
  if (normalizedHint && !SUPPORTED_TEXT_ENCODINGS.has(normalizedHint)) {
    throw new Task48Error(
      `不支持的文本编码：${normalizedHint}（支持 UTF-8、UTF-16LE、UTF-16BE、Shift_JIS、GB18030、GBK、EUC-JP）`,
      422,
      "knowledge_encoding_unsupported",
      false,
    );
  }
  const detectedEncoding = hasUtf16LeBom ? "utf-16le"
    : hasUtf16BeBom ? "utf-16be"
    : hasUtf8Bom ? "utf-8"
    : normalizedHint || "utf-8";
  if (detectedEncoding === "utf-8") {
    for (let i = 0; i < Math.min(bytes.length, 65536); i += 1) {
      if (bytes[i] === 0) {
        throw new Task48Error("检测到二进制内容（非纯文本 UTF-8），请上传合法 TXT 或 Markdown 文件", 422, "knowledge_empty_or_invalid_text", true);
      }
    }
  }
  let text;
  try {
    text = new TextDecoder(detectedEncoding, { fatal: true }).decode(bytes);
  } catch {
    throw new Task48Error(
      detectedEncoding === "utf-8"
        ? "文本不是有效 UTF-8 编码（可能为 Shift_JIS、GB18030 或 GBK），请另存为 UTF-8 或指定编码后重试"
        : `文本无法按 ${detectedEncoding} 编码解码，请检查文件编码后重试`,
      422,
      detectedEncoding === "utf-8" ? "knowledge_encoding_unsupported" : "knowledge_empty_or_invalid_text",
      true,
    );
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
  encoding = "",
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
  if (docType === "docx") {
    return await parseDocxBytes(bytes, { maxChars, maxChunks, chunkSize, chunkOverlap, deadline });
  }
  if (docType === "doc") {
    return await parseDocBinaryBytes(bytes, { maxChars, maxChunks, chunkSize, chunkOverlap, deadline });
  }
  if (docType === "txt" || docType === "md") {
    const text = decodeUtf8Text(bytes, encoding);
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

// --- Pure-JS Word (.docx OOXML & .doc Word 97-2003 OLE2) extractors with strict security bounds ---

const WORD_MAX_ZIP_ENTRIES = 4096;
const WORD_MAX_ENTRY_UNCOMPRESSED = 24 * 1024 * 1024;
const WORD_MAX_TOTAL_UNCOMPRESSED = 80 * 1024 * 1024;
const WORD_MAX_COMPRESSION_RATIO = 120;

export const TASK48_WORD_PARSE_LIMITS = Object.freeze({
  maxBinaryDocBytes: TASK48_MAX_BINARY_DOC_BYTES,
  maxDocxEntries: WORD_MAX_ZIP_ENTRIES,
  maxDocxEntryBytes: WORD_MAX_ENTRY_UNCOMPRESSED,
  maxDocxTotalBytes: WORD_MAX_TOTAL_UNCOMPRESSED,
  maxDocxCompressionRatio: WORD_MAX_COMPRESSION_RATIO,
});

function readUint16LE(bytes, offset) {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function readUint32LE(bytes, offset) {
  return (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;
}

function readInt32LE(bytes, offset) {
  return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24);
}

function decodeXmlEntities(raw) {
  return String(raw || "")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = Number.parseInt(hex, 16);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : "";
    })
    .replace(/&#([0-9]+);/g, (_, dec) => {
      const cp = Number.parseInt(dec, 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : "";
    })
    .replace(/&(lt|gt|amp|quot|apos);/g, (_, name) => ({
      lt: "<",
      gt: ">",
      amp: "&",
      quot: '"',
      apos: "'",
    }[name] || ""));
}

function assertSafeXmlPayload(xmlText) {
  if (/<!(?:DOCTYPE|ENTITY)\b/i.test(xmlText)) {
    throw new Task48Error(
      "检测到 Word XML 包含不安全的 DOCTYPE / ENTITY 声明，已拒绝解析",
      422,
      "knowledge_word_unsafe_xml",
      false,
    );
  }
}

async function inflateRawBounded(compressedBytes, maxOutBytes, deadline) {
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  const writePromise = writer.write(compressedBytes).then(() => writer.close());
  writePromise.catch(() => undefined);
  const reader = ds.readable.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      checkDeadline(deadline);
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxOutBytes) {
        await reader.cancel().catch(() => undefined);
        throw new Task48Error(
          `检测到异常压缩膨胀（疑似压缩炸弹：单条目解压上限 ${Math.round(WORD_MAX_ENTRY_UNCOMPRESSED / (1024 * 1024))} MiB，累计上限 ${Math.round(WORD_MAX_TOTAL_UNCOMPRESSED / (1024 * 1024))} MiB），已中止解析`,
          422,
          "knowledge_word_zip_bomb",
          false,
        );
      }
      chunks.push(value);
    }
    await writePromise;
  } catch (error) {
    if (error instanceof Task48Error) throw error;
    throw new Task48Error("DOCX 压缩内容已损坏或无法解压", 422, "knowledge_word_corrupted", true);
  } finally {
    reader.releaseLock();
  }
  const out = new Uint8Array(total);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.byteLength;
  }
  return out;
}

async function readZipCentralDirectory(readRange, fileSize, deadline) {
  if (!Number.isFinite(fileSize) || fileSize < 22) {
    throw new Task48Error("DOCX 文件为空或结构不完整", 422, "knowledge_word_corrupted", true);
  }
  const head = await readRange(0, Math.min(4, fileSize));
  const isZipSig = head.byteLength >= 4
    && head[0] === 0x50
    && head[1] === 0x4b
    && ((head[2] === 0x03 && head[3] === 0x04) || (head[2] === 0x05 && head[3] === 0x06));
  if (!isZipSig) {
    throw new Task48Error("DOCX 文件头无效（非合法 OOXML/ZIP 归档）", 422, "knowledge_word_corrupted", true);
  }

  const tailLen = Math.min(fileSize, 65557);
  const tailStart = fileSize - tailLen;
  const tail = await readRange(tailStart, tailLen);
  let eocdRel = -1;
  for (let i = tail.byteLength - 22; i >= 0; i -= 1) {
    if (tail[i] === 0x50 && tail[i + 1] === 0x4b && tail[i + 2] === 0x05 && tail[i + 3] === 0x06) {
      const commentLen = readUint16LE(tail, i + 20);
      if (i + 22 + commentLen === tail.byteLength) {
        eocdRel = i;
        break;
      }
    }
  }
  if (eocdRel < 0) {
    throw new Task48Error("DOCX 缺少合法的 ZIP 中央目录结尾标记", 422, "knowledge_word_corrupted", true);
  }
  const diskNum = readUint16LE(tail, eocdRel + 4);
  const cdDisk = readUint16LE(tail, eocdRel + 6);
  const entryCount = readUint16LE(tail, eocdRel + 10);
  const cdSize = readUint32LE(tail, eocdRel + 12);
  const cdOffset = readUint32LE(tail, eocdRel + 16);
  if (diskNum !== 0 || cdDisk !== 0 || entryCount === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
    throw new Task48Error("不支持分卷或 Zip64 超大型 DOCX 归档", 422, "knowledge_word_corrupted", false);
  }
  if (entryCount > WORD_MAX_ZIP_ENTRIES || cdSize > 16 * 1024 * 1024 || cdOffset + cdSize > fileSize) {
    throw new Task48Error(
      `DOCX 归档目录异常或超出安全上限（最大 ZIP 条目数 ${WORD_MAX_ZIP_ENTRIES}）`,
      422,
      "knowledge_word_zip_bomb",
      false,
    );
  }

  const cdBytes = await readRange(cdOffset, cdSize);
  const entries = new Map();
  let pos = 0;
  for (let idx = 0; idx < entryCount; idx += 1) {
    if (idx % 64 === 0) checkDeadline(deadline);
    if (pos + 46 > cdBytes.byteLength || readUint32LE(cdBytes, pos) !== 0x02014b50) {
      throw new Task48Error("DOCX 中央目录记录已损坏", 422, "knowledge_word_corrupted", true);
    }
    const flags = readUint16LE(cdBytes, pos + 8);
    const method = readUint16LE(cdBytes, pos + 10);
    const compressedSize = readUint32LE(cdBytes, pos + 20);
    const uncompressedSize = readUint32LE(cdBytes, pos + 24);
    const nameLen = readUint16LE(cdBytes, pos + 28);
    const extraLen = readUint16LE(cdBytes, pos + 30);
    const commentLen = readUint16LE(cdBytes, pos + 32);
    const localHeaderOffset = readUint32LE(cdBytes, pos + 42);
    const headerEnd = pos + 46 + nameLen + extraLen + commentLen;
    if (headerEnd > cdBytes.byteLength) {
      throw new Task48Error("DOCX 中央目录项越界", 422, "knowledge_word_corrupted", true);
    }
    const name = new TextDecoder("utf-8", { fatal: false }).decode(cdBytes.subarray(pos + 46, pos + 46 + nameLen));
    pos = headerEnd;
    if (!name || name.includes("\0") || name.startsWith("/") || name.includes("\\") || name.split("/").includes("..")) {
      throw new Task48Error("DOCX 包含不安全的路径名称，已拒绝解析", 422, "knowledge_word_unsafe_path", false);
    }
    entries.set(name, {
      name,
      flags,
      method,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
  }
  return entries;
}

async function readZipEntryText(readRange, fileSize, entry, totalState, deadline) {
  checkDeadline(deadline);
  if ((entry.flags & 0x01) !== 0) {
    throw new Task48Error("检测到加密或受密码保护的 Word 文档，请先解密后再上传", 422, "knowledge_word_encrypted", true);
  }
  if (entry.method !== 0 && entry.method !== 8) {
    throw new Task48Error("DOCX 使用了不受支持的压缩算法", 422, "knowledge_word_corrupted", false);
  }
  if (entry.uncompressedSize > WORD_MAX_ENTRY_UNCOMPRESSED || totalState.bytes + entry.uncompressedSize > WORD_MAX_TOTAL_UNCOMPRESSED) {
    throw new Task48Error(
      `DOCX 解压后体积超出安全上限（单条目 ≤ ${Math.round(WORD_MAX_ENTRY_UNCOMPRESSED / (1024 * 1024))} MiB，累计 ≤ ${Math.round(WORD_MAX_TOTAL_UNCOMPRESSED / (1024 * 1024))} MiB）`,
      422,
      "knowledge_word_zip_bomb",
      false,
    );
  }
  if (entry.compressedSize > 0 && entry.uncompressedSize > 512 * 1024 && (entry.uncompressedSize / entry.compressedSize) > WORD_MAX_COMPRESSION_RATIO) {
    throw new Task48Error(
      `DOCX 压缩比异常（超过 ${WORD_MAX_COMPRESSION_RATIO}:1 安全上限，疑似压缩炸弹），已拒绝解析`,
      422,
      "knowledge_word_zip_bomb",
      false,
    );
  }
  if (entry.localHeaderOffset + 30 > fileSize) {
    throw new Task48Error("DOCX 文件条目偏移越界", 422, "knowledge_word_corrupted", true);
  }
  const lfh = await readRange(entry.localHeaderOffset, 30);
  if (lfh.byteLength < 30 || readUint32LE(lfh, 0) !== 0x04034b50) {
    throw new Task48Error("DOCX 本地文件头损坏", 422, "knowledge_word_corrupted", true);
  }
  const nameLen = readUint16LE(lfh, 26);
  const extraLen = readUint16LE(lfh, 28);
  const dataOffset = entry.localHeaderOffset + 30 + nameLen + extraLen;
  if (dataOffset + entry.compressedSize > fileSize) {
    throw new Task48Error("DOCX 条目数据区越界或文件被截断", 422, "knowledge_word_corrupted", true);
  }
  const payload = await readRange(dataOffset, entry.compressedSize);
  let rawBytes;
  if (entry.method === 0) {
    rawBytes = payload;
  } else {
    const maxOut = Math.min(WORD_MAX_ENTRY_UNCOMPRESSED, Math.max(entry.uncompressedSize * 2 + 4096, 262_144));
    rawBytes = await inflateRawBounded(payload, maxOut, deadline);
  }
  totalState.bytes += rawBytes.byteLength;
  if (totalState.bytes > WORD_MAX_TOTAL_UNCOMPRESSED) {
    throw new Task48Error(
      `DOCX 解压总量超出 ${Math.round(WORD_MAX_TOTAL_UNCOMPRESSED / (1024 * 1024))} MiB 安全上限`,
      422,
      "knowledge_word_zip_bomb",
      false,
    );
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(rawBytes);
}

function parseDocxRelationships(relsXml) {
  assertSafeXmlPayload(relsXml);
  const map = new Map();
  const relRe = /<Relationship\b([^>]*?)\/?\s*>/gi;
  let m;
  while ((m = relRe.exec(relsXml))) {
    const attrs = m[1];
    const idM = /\bId\s*=\s*"([^"]+)"/i.exec(attrs);
    const targetM = /\bTarget\s*=\s*"([^"]+)"/i.exec(attrs);
    const modeM = /\bTargetMode\s*=\s*"([^"]+)"/i.exec(attrs);
    if (!idM || !targetM) continue;
    const target = decodeXmlEntities(targetM[1]).trim();
    const isExternal = (modeM?.[1] || "").toLowerCase() === "external";
    if (isExternal && /^https?:\/\//i.test(target)) {
      map.set(idM[1], target);
    }
  }
  return map;
}

function parseDocxNumbering(numberingXml) {
  assertSafeXmlPayload(numberingXml);
  const abstractFmts = new Map();
  const numFormats = new Map();
  const absRe = /<w:abstractNum\b[^>]*w:abstractNumId="([^"]+)"[^>]*>([\s\S]*?)<\/w:abstractNum>/gi;
  let m;
  while ((m = absRe.exec(numberingXml))) {
    const fmtM = /<w:numFmt\b[^>]*w:val="([^"]+)"/i.exec(m[2]);
    if (fmtM) abstractFmts.set(m[1], fmtM[1].toLowerCase());
  }
  const numRe = /<w:num\b[^>]*w:numId="([^"]+)"[^>]*>([\s\S]*?)<\/w:num>/gi;
  while ((m = numRe.exec(numberingXml))) {
    const absRef = /<w:abstractNumId\b[^>]*w:val="([^"]+)"/i.exec(m[2]);
    if (absRef && abstractFmts.has(absRef[1])) {
      numFormats.set(m[1], abstractFmts.get(absRef[1]));
    }
  }
  return numFormats;
}

function isHeadingStyle(styleVal) {
  const s = String(styleVal || "").trim().toLowerCase();
  return /^(?:heading\s*[1-6]|[1-6]|title|subtitle|toc\s*heading)$/.test(s) || /^标题\s*[1-6]?$/.test(s);
}

function extractBlocksFromWordXml(xmlText, { rels = new Map(), numbering = new Map(), initialPage = 1, deadline } = {}) {
  assertSafeXmlPayload(xmlText);
  const blocks = [];
  let pageNumber = initialPage;
  let currentHeading = "";
  let inTable = false;
  let inRow = false;
  let inCell = false;
  let rowCells = [];
  let cellParagraphs = [];
  let tableHeaderLine = "";
  let tableBufferLines = [];
  let tableBufferChars = 0;

  const flushTableBuffer = () => {
    if (!tableBufferLines.length) return;
    blocks.push({
      pageNumber,
      sectionTitle: currentHeading,
      text: tableBufferLines.join("\n"),
      isHeading: false,
    });
    tableBufferLines = [];
    tableBufferChars = 0;
  };
  let inParagraph = false;
  let paraText = "";
  let paraStyle = "";
  let paraNumId = "";
  let paraIlvl = 0;
  let inInstr = false;
  let inDel = false;
  let hyperlinkUrl = "";
  let hyperlinkText = "";
  let inHyperlink = false;
  const listCounters = new Map();

  const tagOrTextRe = /(<[^>]+>)|([^<]+)/g;
  let match;
  let step = 0;
  while ((match = tagOrTextRe.exec(xmlText))) {
    if ((step += 1) % 1500 === 0) checkDeadline(deadline);
    if (match[2]) {
      if (inParagraph && !inInstr && !inDel) {
        const decoded = decodeXmlEntities(match[2]);
        if (inHyperlink) hyperlinkText += decoded;
        else paraText += decoded;
      }
      continue;
    }
    const tag = match[1];
    if (tag.startsWith("<?") || tag.startsWith("<!--")) continue;
    const isClose = tag.startsWith("</");
    const isSelfClose = tag.endsWith("/>");
    const nameMatch = /^<\/?\s*([A-Za-z0-9:_-]+)/.exec(tag);
    const name = nameMatch ? nameMatch[1].toLowerCase() : "";

    if (name === "w:tbl") {
      if (!isClose && !isSelfClose) {
        inTable = true;
        tableHeaderLine = "";
        tableBufferLines = [];
        tableBufferChars = 0;
      } else if (isClose) {
        flushTableBuffer();
        inTable = false;
        tableHeaderLine = "";
      }
      continue;
    }
    if (name === "w:tr" && inTable) {
      if (!isClose && !isSelfClose) {
        inRow = true;
        rowCells = [];
      } else if (isClose) {
        const line = rowCells.filter(Boolean).join(" | ").trim();
        if (line) {
          if (!tableHeaderLine) tableHeaderLine = line;
          if (tableBufferLines.length >= 12 || (tableBufferLines.length && tableBufferChars + line.length > 620)) {
            flushTableBuffer();
            if (tableHeaderLine && line !== tableHeaderLine) {
              tableBufferLines.push(tableHeaderLine);
              tableBufferChars += tableHeaderLine.length + 1;
            }
          }
          tableBufferLines.push(line);
          tableBufferChars += line.length + 1;
        }
        inRow = false;
        rowCells = [];
      }
      continue;
    }
    if (name === "w:tc" && inRow) {
      if (!isClose && !isSelfClose) {
        inCell = true;
        cellParagraphs = [];
      } else if (isClose) {
        rowCells.push(cellParagraphs.join(" / ").replace(/\s+/g, " ").trim());
        inCell = false;
        cellParagraphs = [];
      }
      continue;
    }
    if (name === "w:del") {
      inDel = !isClose && !isSelfClose;
      continue;
    }
    if (name === "w:instrtext") {
      inInstr = !isClose && !isSelfClose;
      continue;
    }
    if (name === "w:hyperlink") {
      if (!isClose && !isSelfClose) {
        inHyperlink = true;
        hyperlinkText = "";
        const ridM = /\br:id\s*=\s*"([^"]+)"/i.exec(tag);
        hyperlinkUrl = ridM ? (rels.get(ridM[1]) || "") : "";
      } else if (isClose) {
        const cleanLabel = hyperlinkText.trim();
        if (cleanLabel) {
          paraText += hyperlinkUrl && !cleanLabel.includes(hyperlinkUrl)
            ? `${cleanLabel} (${hyperlinkUrl})`
            : cleanLabel;
        }
        inHyperlink = false;
        hyperlinkText = "";
        hyperlinkUrl = "";
      }
      continue;
    }
    if (name === "w:p") {
      if (!isClose && !isSelfClose) {
        inParagraph = true;
        paraText = "";
        paraStyle = "";
        paraNumId = "";
        paraIlvl = 0;
      } else if (isClose && inParagraph) {
        let cleaned = paraText.replace(/[ \t\u00a0]+/g, " ").replace(/\n{2,}/g, "\n").trim();
        if (cleaned) {
          if (paraNumId && !inCell) {
            const fmt = numbering.get(paraNumId) || "bullet";
            const indent = "  ".repeat(Math.min(4, paraIlvl));
            if (fmt === "bullet" || fmt === "none") {
              cleaned = `${indent}• ${cleaned}`;
            } else {
              const counterKey = `${paraNumId}:${paraIlvl}`;
              const nextNum = (listCounters.get(counterKey) || 0) + 1;
              listCounters.set(counterKey, nextNum);
              cleaned = `${indent}${nextNum}. ${cleaned}`;
            }
          }
          if (inCell) {
            cellParagraphs.push(cleaned);
          } else {
            const heading = isHeadingStyle(paraStyle);
            if (heading) {
              currentHeading = cleaned.slice(0, 140);
            }
            blocks.push({ pageNumber, sectionTitle: currentHeading, text: cleaned, isHeading: heading });
          }
        }
        inParagraph = false;
        paraText = "";
      }
      continue;
    }
    if (!inParagraph) continue;
    if (name === "w:pstyle") {
      const valM = /\bw:val\s*=\s*"([^"]+)"/i.exec(tag);
      if (valM) paraStyle = valM[1];
    } else if (name === "w:numid") {
      const valM = /\bw:val\s*=\s*"([^"]+)"/i.exec(tag);
      if (valM && valM[1] !== "0") paraNumId = valM[1];
    } else if (name === "w:ilvl") {
      const valM = /\bw:val\s*=\s*"(\d+)"/i.exec(tag);
      if (valM) paraIlvl = Number.parseInt(valM[1], 10);
    } else if (name === "w:tab") {
      if (inHyperlink) hyperlinkText += " ";
      else paraText += " ";
    } else if (name === "w:br" || name === "w:cr") {
      if (/\bw:type\s*=\s*"page"/i.test(tag)) {
        pageNumber += 1;
      } else if (inHyperlink) {
        hyperlinkText += "\n";
      } else {
        paraText += "\n";
      }
    } else if (name === "w:lastrenderedpagebreak") {
      pageNumber += 1;
    }
  }
  return { blocks, pageCount: Math.max(initialPage, pageNumber) };
}

function chunksFromStructuredBlocks(blocks, {
  chunkSize = TASK48_DEFAULT_CHUNK_SIZE,
  chunkOverlap = TASK48_DEFAULT_CHUNK_OVERLAP,
  maxChars = TASK48_DEFAULT_MAX_CHARS,
  maxChunks = TASK48_DEFAULT_MAX_CHUNKS,
  deadline = Date.now() + TASK48_DEFAULT_PARSE_TIMEOUT_MS,
} = {}) {
  const charCap = Number(maxChars || 0);
  const chunkCap = Number(maxChunks || 0);
  const chunks = [];
  let totalChars = 0;
  let paragraphIndex = 0;
  let lineCursor = 1;

  for (const block of blocks) {
    checkDeadline(deadline);
    const text = String(block.text || "").trim();
    if (!text) continue;
    if (charCap > 0 && totalChars + text.length > charCap) {
      throw new Task48Error(
        `文本字符数超出单文档安全上限（>${charCap} 字符），禁止截断索引`,
        422,
        "knowledge_text_too_large",
        false,
      );
    }
    const lineCount = Math.max(1, text.split("\n").length);
    const slices = splitTextWithOverlap(text, { chunkSize, chunkOverlap, deadline });
    for (const slice of slices) {
      if (chunkCap > 0 && chunks.length >= chunkCap) {
        throw new Task48Error(
          `Word 文档切片数量超出单文档安全上限（>${chunkCap} 段），禁止截断索引`,
          422,
          "knowledge_too_many_chunks",
          false,
        );
      }
      paragraphIndex += 1;
      totalChars += slice.length;
      chunks.push({
        pageNumber: Number(block.pageNumber || 1),
        paragraphIndex,
        sectionTitle: String(block.sectionTitle || "").slice(0, 120),
        lineStart: lineCursor,
        lineEnd: lineCursor + lineCount - 1,
        contentText: slice.slice(0, 1200),
      });
    }
    lineCursor += lineCount;
  }

  return { chunks, charCount: totalChars };
}

async function parseDocxWithReader(readRange, fileSize, options = {}) {
  const deadline = options.deadline || Date.now() + TASK48_DEFAULT_PARSE_TIMEOUT_MS;
  const entries = await readZipCentralDirectory(readRange, fileSize, deadline);
  if (entries.has("EncryptedPackage") || entries.has("EncryptionInfo")) {
    throw new Task48Error("检测到加密或受密码保护的 DOCX 文档，请先解密后再上传", 422, "knowledge_word_encrypted", true);
  }
  const docEntry = entries.get("word/document.xml");
  if (!docEntry) {
    throw new Task48Error("DOCX 缺少 word/document.xml 正文部分，文件可能已损坏或格式无效", 422, "knowledge_word_corrupted", true);
  }
  const totalState = { bytes: 0 };
  const relsEntry = entries.get("word/_rels/document.xml.rels");
  const rels = relsEntry
    ? parseDocxRelationships(await readZipEntryText(readRange, fileSize, relsEntry, totalState, deadline))
    : new Map();
  const numEntry = entries.get("word/numbering.xml");
  const numbering = numEntry
    ? parseDocxNumbering(await readZipEntryText(readRange, fileSize, numEntry, totalState, deadline))
    : new Map();

  const partOrder = [];
  const headerNames = [...entries.keys()].filter((n) => /^word\/header\d*\.xml$/i.test(n)).sort();
  const footerNames = [...entries.keys()].filter((n) => /^word\/footer\d*\.xml$/i.test(n)).sort();
  for (const h of headerNames) partOrder.push(h);
  partOrder.push("word/document.xml");
  for (const note of ["word/footnotes.xml", "word/endnotes.xml"]) {
    if (entries.has(note)) partOrder.push(note);
  }
  for (const f of footerNames) partOrder.push(f);

  const allBlocks = [];
  let pageCount = 1;
  for (const partName of partOrder) {
    const entry = entries.get(partName);
    if (!entry) continue;
    const xmlText = await readZipEntryText(readRange, fileSize, entry, totalState, deadline);
    const extracted = extractBlocksFromWordXml(xmlText, {
      rels,
      numbering,
      initialPage: partName === "word/document.xml" ? 1 : pageCount,
      deadline,
    });
    if (partName === "word/document.xml") {
      pageCount = extracted.pageCount;
    }
    allBlocks.push(...extracted.blocks);
  }

  const { chunks, charCount } = chunksFromStructuredBlocks(allBlocks, options);
  if (!chunks.length) {
    throw new Task48Error("DOCX 文档未包含可提取的文本内容", 422, "knowledge_empty_or_invalid_text", true);
  }
  return {
    pageCount: Math.max(1, pageCount),
    charCount,
    chunks,
  };
}

export async function parseDocxBytes(bytes, options = {}) {
  const buf = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
  const readRange = async (start, len) => {
    const s = Math.max(0, Math.min(buf.byteLength, start));
    const e = Math.max(s, Math.min(buf.byteLength, s + len));
    return buf.subarray(s, e);
  };
  return parseDocxWithReader(readRange, buf.byteLength, options);
}

const CP1252_EXTRA = Object.freeze({
  0x80: 0x20ac, 0x82: 0x201a, 0x83: 0x0192, 0x84: 0x201e, 0x85: 0x2026,
  0x86: 0x2020, 0x87: 0x2021, 0x88: 0x02c6, 0x89: 0x2030, 0x8a: 0x0160,
  0x8b: 0x2039, 0x8c: 0x0152, 0x8e: 0x017d, 0x91: 0x2018, 0x92: 0x2019,
  0x93: 0x201c, 0x94: 0x201d, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014,
  0x98: 0x02dc, 0x99: 0x2122, 0x9a: 0x0161, 0x9b: 0x203a, 0x9c: 0x0153,
  0x9e: 0x017e, 0x9f: 0x0178,
});

const CP1252_UNDEFINED_BYTES = new Set([0x81, 0x8d, 0x8f, 0x90, 0x9d]);

function resolveDocLidCharset(lid) {
  switch (Number(lid || 0)) {
    case 0x0804:
    case 0x1004:
    case 0x0004:
      return "gbk";
    case 0x0404:
    case 0x0c04:
    case 0x1404:
    case 0x7c04:
      return "big5";
    case 0x0411:
    case 0x0011:
      return "shift_jis";
    case 0x0412:
    case 0x0012:
      return "euc-kr";
    default:
      return "windows-1252";
  }
}

function decodeCp1252(bytes) {
  let out = "";
  let consecutiveHigh = 0;
  for (let i = 0; i < bytes.byteLength; i += 1) {
    const b = bytes[i];
    if (CP1252_UNDEFINED_BYTES.has(b)) {
      throw new Task48Error(
        "旧版 .doc 包含无法识别的传统编码控制字节，为避免索引乱码已拒绝解析；请在 Word 中另存为 .docx 后上传",
        422,
        "knowledge_word_encoding_unsupported",
        false,
      );
    }
    if (b >= 0x80) {
      consecutiveHigh += 1;
      if (consecutiveHigh >= 4) {
        throw new Task48Error(
          "检测到未标注代码页或疑似乱码的多字节二进制片段，已拒绝索引；请使用现代 Word 重新保存为 .docx 后上传",
          422,
          "knowledge_word_encoding_unsupported",
          false,
        );
      }
    } else {
      consecutiveHigh = 0;
    }
    out += String.fromCharCode(b >= 0x80 && b <= 0x9f ? (CP1252_EXTRA[b] || b) : b);
  }
  return out;
}

function decodeCompressedWordPiece(bytes, preferredCharset) {
  let hasHigh = false;
  for (let i = 0; i < bytes.byteLength; i += 1) {
    if (bytes[i] >= 0x80) {
      hasHigh = true;
      break;
    }
  }
  if (!hasHigh) {
    let ascii = "";
    for (let i = 0; i < bytes.byteLength; i += 1) {
      ascii += String.fromCharCode(bytes[i]);
    }
    return ascii;
  }
  if (preferredCharset !== "windows-1252") {
    try {
      const decoded = new TextDecoder(preferredCharset, { fatal: true }).decode(bytes);
      if (!decoded.includes("\uFFFD")) return decoded;
    } catch {
      const onlySafeCp1252Punct = [...bytes].every((b) => b < 0x80 || (b >= 0x80 && b <= 0x9f && !CP1252_UNDEFINED_BYTES.has(b)));
      if (!onlySafeCp1252Punct) {
        throw new Task48Error(
          `旧版 .doc（${preferredCharset}）包含损坏或无法解码的传统代码页字节，为避免索引乱码已拒绝解析；请在 Word 中另存为 .docx 后上传`,
          422,
          "knowledge_word_encoding_unsupported",
          false,
        );
      }
    }
  }
  return decodeCp1252(bytes);
}

function parseOle2CompoundStreams(bytes, deadline) {
  if (!bytes || bytes.byteLength < 512) {
    throw new Task48Error("DOC 文件头无效或文件不完整", 422, "knowledge_word_corrupted", true);
  }
  const magic = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
  for (let i = 0; i < 8; i += 1) {
    if (bytes[i] !== magic[i]) {
      throw new Task48Error("DOC 文件头无效（非合法 OLE2 二进制文档）", 422, "knowledge_word_corrupted", true);
    }
  }
  const majorVersion = readUint16LE(bytes, 26);
  const sectorShift = readUint16LE(bytes, 30);
  const miniSectorShift = readUint16LE(bytes, 32);
  if ((majorVersion !== 3 && majorVersion !== 4) || (sectorShift !== 9 && sectorShift !== 12) || miniSectorShift !== 6) {
    throw new Task48Error("DOC 复合文档扇区格式无效或已损坏", 422, "knowledge_word_corrupted", true);
  }
  const sectorSize = 1 << sectorShift;
  const miniSectorSize = 1 << miniSectorShift;
  const totalSectors = Math.floor((bytes.byteLength - 512) / sectorSize);
  const numFatSectors = readUint32LE(bytes, 44);
  const firstDirSector = readInt32LE(bytes, 48);
  const miniStreamCutoff = readUint32LE(bytes, 56) || 4096;
  const firstMiniFatSector = readInt32LE(bytes, 60);
  const numMiniFatSectors = readUint32LE(bytes, 64);
  let firstDifatSector = readInt32LE(bytes, 68);
  const numDifatSectors = readUint32LE(bytes, 72);

  const sectorOffset = (secId) => 512 + secId * sectorSize;
  const readSector = (secId) => {
    if (secId < 0 || secId >= totalSectors) {
      throw new Task48Error("DOC 扇区索引越界，文件可能已损坏", 422, "knowledge_word_corrupted", true);
    }
    const off = sectorOffset(secId);
    return bytes.subarray(off, off + sectorSize);
  };

  const fatSectorIds = [];
  for (let i = 0; i < 109 && fatSectorIds.length < numFatSectors; i += 1) {
    const id = readInt32LE(bytes, 76 + i * 4);
    if (id >= 0) fatSectorIds.push(id);
  }
  const difatVisited = new Set();
  for (let d = 0; d < numDifatSectors && firstDifatSector >= 0 && fatSectorIds.length < numFatSectors; d += 1) {
    if (difatVisited.has(firstDifatSector)) {
      throw new Task48Error("DOC DIFAT 链存在循环引用，已拒绝解析", 422, "knowledge_word_corrupted", false);
    }
    difatVisited.add(firstDifatSector);
    const sec = readSector(firstDifatSector);
    const entriesPerSec = (sectorSize / 4) - 1;
    for (let j = 0; j < entriesPerSec && fatSectorIds.length < numFatSectors; j += 1) {
      const id = readInt32LE(sec, j * 4);
      if (id >= 0) fatSectorIds.push(id);
    }
    firstDifatSector = readInt32LE(sec, sectorSize - 4);
  }

  const fat = [];
  for (const fatSecId of fatSectorIds) {
    checkDeadline(deadline);
    const sec = readSector(fatSecId);
    for (let j = 0; j < sectorSize; j += 4) {
      fat.push(readInt32LE(sec, j));
    }
  }

  const readChain = (startSector, maxBytes) => {
    if (startSector < 0) return new Uint8Array(0);
    const chunks = [];
    const visited = new Set();
    let cur = startSector;
    let total = 0;
    const limit = Math.min(fat.length + 2, totalSectors + 2);
    for (let steps = 0; cur >= 0 && steps < limit; steps += 1) {
      if (steps % 128 === 0) checkDeadline(deadline);
      if (visited.has(cur)) {
        throw new Task48Error("DOC 扇区链存在循环引用，已拒绝解析", 422, "knowledge_word_corrupted", false);
      }
      visited.add(cur);
      const sec = readSector(cur);
      chunks.push(sec);
      total += sec.byteLength;
      if (maxBytes && total >= maxBytes) break;
      cur = cur < fat.length ? fat[cur] : -2;
    }
    const merged = new Uint8Array(maxBytes ? Math.min(total, maxBytes) : total);
    let pos = 0;
    for (const c of chunks) {
      const take = Math.min(c.byteLength, merged.byteLength - pos);
      if (take <= 0) break;
      merged.set(c.subarray(0, take), pos);
      pos += take;
    }
    return merged;
  };

  const dirBytes = readChain(firstDirSector, 2 * 1024 * 1024);
  const entries = new Map();
  let rootEntry = null;
  for (let off = 0; off + 128 <= dirBytes.byteLength; off += 128) {
    const type = dirBytes[off + 66];
    if (type === 0) continue;
    const nameByteLen = Math.min(64, readUint16LE(dirBytes, off + 64));
    if (nameByteLen < 2) continue;
    const name = new TextDecoder("utf-16le").decode(dirBytes.subarray(off, off + nameByteLen - 2));
    const startSector = readInt32LE(dirBytes, off + 116);
    const streamSize = readUint32LE(dirBytes, off + 120);
    const entry = { name, type, startSector, streamSize };
    if (type === 5) rootEntry = entry;
    else if (type === 2 && !entries.has(name)) entries.set(name, entry);
  }

  let miniFat = [];
  let miniStreamBytes = new Uint8Array(0);
  if (rootEntry && rootEntry.startSector >= 0 && rootEntry.streamSize > 0 && numMiniFatSectors > 0) {
    const miniFatBytes = readChain(firstMiniFatSector, 512 * 1024);
    for (let j = 0; j + 4 <= miniFatBytes.byteLength; j += 4) {
      miniFat.push(readInt32LE(miniFatBytes, j));
    }
    miniStreamBytes = readChain(rootEntry.startSector, Math.min(rootEntry.streamSize, 8 * 1024 * 1024));
  }

  const readEntryStream = (entry) => {
    if (!entry || entry.streamSize <= 0) return new Uint8Array(0);
    if (entry.streamSize < miniStreamCutoff && miniStreamBytes.byteLength > 0 && miniFat.length > 0) {
      const out = new Uint8Array(entry.streamSize);
      const visited = new Set();
      let cur = entry.startSector;
      let pos = 0;
      for (let steps = 0; cur >= 0 && pos < entry.streamSize && steps <= miniFat.length + 2; steps += 1) {
        if (visited.has(cur)) {
          throw new Task48Error("DOC MiniFAT 链存在循环引用，已拒绝解析", 422, "knowledge_word_corrupted", false);
        }
        visited.add(cur);
        const start = cur * miniSectorSize;
        if (start >= miniStreamBytes.byteLength) break;
        const take = Math.min(miniSectorSize, entry.streamSize - pos, miniStreamBytes.byteLength - start);
        out.set(miniStreamBytes.subarray(start, start + take), pos);
        pos += take;
        cur = cur < miniFat.length ? miniFat[cur] : -2;
      }
      return out;
    }
    return readChain(entry.startSector, entry.streamSize);
  };

  return { entries, readEntryStream };
}

function cleanWordBinaryText(raw) {
  let out = "";
  let fieldDepth = 0;
  let inFieldResult = false;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    const code = ch.charCodeAt(0);
    if (code === 0x13) {
      fieldDepth += 1;
      inFieldResult = false;
      continue;
    }
    if (code === 0x14 && fieldDepth > 0) {
      inFieldResult = true;
      continue;
    }
    if (code === 0x15 && fieldDepth > 0) {
      fieldDepth -= 1;
      inFieldResult = fieldDepth > 0;
      continue;
    }
    if (fieldDepth > 0 && !inFieldResult) continue;
    if (code === 0x07) {
      out += raw.charCodeAt(i + 1) === 0x07 ? "\n" : " | ";
      continue;
    }
    if (code === 0x0d || code === 0x0b) {
      out += "\n";
      continue;
    }
    if (code === 0x0c) {
      out += "\f";
      continue;
    }
    if (code === 0x09) {
      out += " ";
      continue;
    }
    if (code >= 0x20) {
      out += ch;
    }
  }
  return out;
}

export async function parseDocBinaryBytes(bytes, options = {}) {
  const deadline = options.deadline || Date.now() + TASK48_DEFAULT_PARSE_TIMEOUT_MS;
  const buf = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
  if (buf.byteLength > TASK48_MAX_BINARY_DOC_BYTES) {
    throw new Task48Error(
      "旧版二进制 .doc 文件超出安全解析上限（32 MiB），请另存为 .docx 后上传",
      413,
      "knowledge_doc_too_large_for_binary",
      false,
    );
  }
  const { entries, readEntryStream } = parseOle2CompoundStreams(buf, deadline);
  if (entries.has("EncryptedPackage") && !entries.has("WordDocument")) {
    throw new Task48Error("检测到加密或受密码保护的 Word 文档，请先解密后再上传", 422, "knowledge_word_encrypted", true);
  }
  const wordEntry = entries.get("WordDocument");
  if (!wordEntry) {
    throw new Task48Error("DOC 文件缺少 WordDocument 正文流，文件可能已损坏", 422, "knowledge_word_corrupted", true);
  }
  const wordBytes = readEntryStream(wordEntry);
  if (wordBytes.byteLength < 0x1aa) {
    throw new Task48Error("DOC FIB 文件头不完整", 422, "knowledge_word_corrupted", true);
  }
  const wIdent = readUint16LE(wordBytes, 0);
  if (wIdent !== 0xa5ec) {
    throw new Task48Error("DOC 文件标识无效（非标准 Word 二进制文档）", 422, "knowledge_word_corrupted", true);
  }
  const nFib = readUint16LE(wordBytes, 2);
  if (nFib < 0x00c1) {
    throw new Task48Error(
      "暂不支持 Word 95 及更早旧版二进制 .doc 格式，请使用 Word 97-2003 或另存为 .docx/.pdf 后上传",
      422,
      "knowledge_doc_legacy_version_unsupported",
      false,
    );
  }
  const flags = readUint16LE(wordBytes, 10);
  if ((flags & 0x0100) !== 0 || (flags & 0x8000) !== 0) {
    throw new Task48Error("检测到加密或受密码保护的 .doc 文档，请先解密后再上传", 422, "knowledge_word_encrypted", true);
  }
  const tableStreamName = (flags & 0x0200) !== 0 ? "1Table" : "0Table";
  const tableEntry = entries.get(tableStreamName);
  if (!tableEntry) {
    throw new Task48Error(`DOC 缺少 ${tableStreamName} 结构流`, 422, "knowledge_word_corrupted", true);
  }
  const tableBytes = readEntryStream(tableEntry);
  const fcClx = readUint32LE(wordBytes, 0x01a2);
  const lcbClx = readUint32LE(wordBytes, 0x01a6);
  if (!lcbClx || fcClx + lcbClx > tableBytes.byteLength) {
    throw new Task48Error("DOC 文本片表（Clx）越界或缺失", 422, "knowledge_word_corrupted", true);
  }
  const clx = tableBytes.subarray(fcClx, fcClx + lcbClx);
  let pos = 0;
  while (pos < clx.byteLength && clx[pos] === 0x01) {
    if (pos + 3 > clx.byteLength) break;
    const cbGrpprl = readUint16LE(clx, pos + 1);
    pos += 3 + cbGrpprl;
  }
  if (pos + 5 > clx.byteLength || clx[pos] !== 0x02) {
    throw new Task48Error("DOC 缺少有效文本片表（Pcdt）", 422, "knowledge_word_corrupted", true);
  }
  const pcdtSize = readUint32LE(clx, pos + 1);
  pos += 5;
  if (pcdtSize < 4 || pos + pcdtSize > clx.byteLength) {
    throw new Task48Error("DOC Pcdt 长度无效", 422, "knowledge_word_corrupted", true);
  }
  const fibLid = readUint16LE(wordBytes, 0x0006);
  const preferredCharset = resolveDocLidCharset(fibLid);
  const pieceCount = Math.floor((pcdtSize - 4) / 12);
  const cpBase = pos;
  const pcdBase = pos + (pieceCount + 1) * 4;
  let assembled = "";
  const utf16Decoder = new TextDecoder("utf-16le", { fatal: true });
  for (let i = 0; i < pieceCount; i += 1) {
    if (i % 64 === 0) checkDeadline(deadline);
    const cpStart = readUint32LE(clx, cpBase + i * 4);
    const cpEnd = readUint32LE(clx, cpBase + (i + 1) * 4);
    if (cpEnd <= cpStart) continue;
    const charCount = cpEnd - cpStart;
    const fcRaw = readUint32LE(clx, pcdBase + i * 8 + 2);
    const fCompressed = (fcRaw & 0x40000000) !== 0;
    const fcOffset = fcRaw & 0x3fffffff;
    if (fCompressed) {
      const startByte = Math.floor(fcOffset / 2);
      const endByte = Math.min(wordBytes.byteLength, startByte + charCount);
      if (startByte < wordBytes.byteLength) {
        assembled += decodeCompressedWordPiece(wordBytes.subarray(startByte, endByte), preferredCharset);
      }
    } else {
      const endByte = Math.min(wordBytes.byteLength, fcOffset + charCount * 2);
      if (fcOffset < wordBytes.byteLength) {
        try {
          const slice = wordBytes.subarray(fcOffset, endByte);
          const evenLen = slice.byteLength - (slice.byteLength % 2);
          assembled += utf16Decoder.decode(slice.subarray(0, evenLen));
        } catch {
          throw new Task48Error(
            "旧版 .doc UTF-16LE 正文包含无效代理编码或乱码，已拒绝索引；请在 Word 中另存为 .docx 后上传",
            422,
            "knowledge_word_encoding_unsupported",
            false,
          );
        }
      }
    }
  }

  const ccpText = readUint32LE(wordBytes, 0x004c);
  const mainBodyRaw = ccpText > 0 && ccpText <= assembled.length ? assembled.slice(0, ccpText) : assembled;
  const cleaned = cleanWordBinaryText(mainBodyRaw);
  const pages = cleaned.split("\f");
  const blocks = [];
  for (let pIdx = 0; pIdx < pages.length; pIdx += 1) {
    const lines = pages[pIdx].split("\n");
    for (const rawLine of lines) {
      const line = rawLine.replace(/\s+/g, " ").trim();
      if (line) {
        blocks.push({ pageNumber: pIdx + 1, sectionTitle: "", text: line, isHeading: false });
      }
    }
  }

  const { chunks, charCount } = chunksFromStructuredBlocks(blocks, options);
  if (!chunks.length) {
    throw new Task48Error("DOC 文档未包含可提取的文本内容", 422, "knowledge_empty_or_invalid_text", true);
  }
  return {
    pageCount: Math.max(1, pages.length),
    charCount,
    chunks,
  };
}

export async function parseWordBatchFromStorage(storage, objectKey, fileSize, docType, cursor = null, {
  batchChunks = TASK48_DEFAULT_WORD_BATCH_CHUNKS,
  chunkSize = TASK48_DEFAULT_CHUNK_SIZE,
  chunkOverlap = TASK48_DEFAULT_CHUNK_OVERLAP,
  maxChars = TASK48_DEFAULT_MAX_CHARS,
  maxChunks = TASK48_DEFAULT_MAX_CHUNKS,
  deadline = Date.now() + TASK48_DEFAULT_PARSE_TIMEOUT_MS,
} = {}) {
  let parsed;
  if (docType === "docx") {
    const readRange = async (start, len) => readStorageRangeBytes(storage, objectKey, start, len);
    parsed = await parseDocxWithReader(readRange, fileSize, {
      chunkSize,
      chunkOverlap,
      maxChars,
      maxChunks,
      deadline,
    });
  } else if (docType === "doc") {
    if (fileSize > TASK48_MAX_BINARY_DOC_BYTES) {
      throw new Task48Error(
        "旧版二进制 .doc 文件超出安全解析上限（32 MiB），请另存为 .docx 后上传",
        413,
        "knowledge_doc_too_large_for_binary",
        false,
      );
    }
    const obj = await storage?.get?.(objectKey);
    if (!obj) {
      throw new Task48Error("私有存储中的原始文件已丢失，请删除后重新上传", 404, "knowledge_source_missing", false);
    }
    const bytes = new Uint8Array(await obj.arrayBuffer());
    parsed = await parseDocBinaryBytes(bytes, {
      chunkSize,
      chunkOverlap,
      maxChars,
      maxChunks,
      deadline,
    });
  } else {
    throw new Task48Error("不支持的 Word 文档类型", 400, "knowledge_unsupported_format");
  }

  const allChunks = parsed.chunks || [];
  const startOffset = Math.max(0, Number(cursor?.chunkOffset || 0));
  const step = Math.max(1, Number(batchChunks || TASK48_DEFAULT_WORD_BATCH_CHUNKS));
  const slice = allChunks.slice(startOffset, startOffset + step);
  const nextOffset = startOffset + slice.length;
  const done = nextOffset >= allChunks.length;
  const charDelta = slice.reduce((sum, item) => sum + String(item.contentText || "").length, 0);
  const totalChars = Number(cursor?.totalChars || 0) + charDelta;

  return {
    chunks: slice,
    done,
    processedPages: parsed.pageCount,
    totalPages: parsed.pageCount,
    processedBytes: done ? fileSize : Math.floor((fileSize * nextOffset) / Math.max(1, allChunks.length)),
    totalBytes: fileSize,
    charDelta,
    nextCursor: {
      mode: "word_batch",
      chunkOffset: nextOffset,
      totalChunks: nextOffset,
      totalChars,
    },
  };
}
