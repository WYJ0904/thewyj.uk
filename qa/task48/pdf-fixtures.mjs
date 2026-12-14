import zlib from "node:zlib";

function escapePdfLiteral(text) {
  return String(text || "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function collectNonLatinChars(pages) {
  const chars = [];
  const seen = new Set();
  for (const page of pages) {
    const rawLines = Array.isArray(page) ? page : String(page).split(/\r?\n/);
    for (const line of rawLines) {
      for (const ch of String(line)) {
        const cp = ch.codePointAt(0) ?? 0;
        if (cp > 127 && !seen.has(ch)) {
          seen.add(ch);
          chars.push(ch);
        }
      }
    }
  }
  return chars;
}

function buildToUnicodeCmapString(charToCid) {
  const entries = [];
  for (const [ch, cid] of charToCid.entries()) {
    const cidHex = cid.toString(16).toUpperCase().padStart(4, "0");
    const utf16Hex = ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0");
    entries.push(`<${cidHex}> <${utf16Hex}>`);
  }
  return [
    "/CIDInit /ProcSet findresource begin",
    "12 dict begin",
    "begincmap",
    "/CMapName /Aeris-UTF16 def",
    "1 begincodespacerange",
    "<0000> <FFFF>",
    "endcodespacerange",
    `${entries.length} beginbfchar`,
    ...entries,
    "endbfchar",
    "endcmap",
    "CMapName currentdict /CMap defineresource pop",
    "end",
    "end",
  ].join("\n");
}

function encodeMixedLineCommands(line, charToCid) {
  const segments = [];
  let asciiBuf = "";
  let hexBuf = "";

  const flushAscii = () => {
    if (!asciiBuf) return;
    segments.push(`/F1 12 Tf (${escapePdfLiteral(asciiBuf)}) Tj`);
    asciiBuf = "";
  };
  const flushHex = () => {
    if (!hexBuf) return;
    segments.push(`/F2 12 Tf <${hexBuf}> Tj`);
    hexBuf = "";
  };

  for (const ch of String(line)) {
    const cid = charToCid.get(ch);
    if (cid !== undefined) {
      flushAscii();
      hexBuf += cid.toString(16).toUpperCase().padStart(4, "0");
    } else {
      flushHex();
      asciiBuf += ch;
    }
  }
  flushAscii();
  flushHex();
  return segments;
}

export function buildExtractablePdf(pageLinesArray = ["Aeris Knowledge Base Page 1"], { compressed = true } = {}) {
  const pages = Array.isArray(pageLinesArray) && pageLinesArray.length ? pageLinesArray : ["Empty fallback"];
  const nonLatinChars = collectNonLatinChars(pages);
  const charToCid = new Map();
  nonLatinChars.forEach((ch, idx) => charToCid.set(ch, idx + 1));

  const objects = [];
  const hasCjk = charToCid.size > 0;
  // 1: Catalog, 2: Pages, 3: Helvetica (/F1), optional 4: CJK Font (/F2) + 5: ToUnicode CMap
  const pageStartId = hasCjk ? 6 : 4;
  const pageIds = pages.map((_, i) => pageStartId + i * 2);

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj");
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>\nendobj`);
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj");

  if (hasCjk) {
    const cmapPayload = Buffer.from(buildToUnicodeCmapString(charToCid), "latin1");
    const cmapEncoded = compressed ? zlib.deflateSync(cmapPayload) : cmapPayload;
    const filterPart = compressed ? "/Filter /FlateDecode " : "";
    objects.push("4 0 obj\n<< /Type /Font /Subtype /Type0 /BaseFont /NotoSansCJK /Encoding /Identity-H /ToUnicode 5 0 R >>\nendobj");
    objects.push({
      header: `5 0 obj\n<< ${filterPart}/Length ${cmapEncoded.byteLength} >>\nstream\n`,
      body: cmapEncoded,
      footer: "\nendstream\nendobj",
    });
  }

  const fontDict = hasCjk
    ? "<< /F1 3 0 R /F2 4 0 R >>"
    : "<< /F1 3 0 R >>";

  for (let i = 0; i < pages.length; i += 1) {
    const pageId = pageStartId + i * 2;
    const streamId = pageId + 1;
    const rawLines = Array.isArray(pages[i]) ? pages[i] : String(pages[i]).split(/\r?\n/);
    const commands = ["BT", "72 720 Td"];
    rawLines.forEach((line, idx) => {
      if (idx > 0) commands.push("T*");
      const lineSegs = hasCjk
        ? encodeMixedLineCommands(line, charToCid)
        : [`/F1 12 Tf (${escapePdfLiteral(line)}) Tj`];
      commands.push(...lineSegs);
    });
    commands.push("ET");
    const contentRaw = Buffer.from(commands.join("\n"), "latin1");
    const payload = compressed ? zlib.deflateSync(contentRaw) : contentRaw;
    const filterPart = compressed ? "/Filter /FlateDecode " : "";
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font ${fontDict} >> /MediaBox [0 0 612 792] /Contents ${streamId} 0 R >>\nendobj`,
    );
    objects.push({
      header: `${streamId} 0 obj\n<< ${filterPart}/Length ${payload.byteLength} >>\nstream\n`,
      body: payload,
      footer: "\nendstream\nendobj",
    });
  }

  const chunks = [Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "latin1")];
  const offsets = [0];
  let byteOffset = chunks[0].byteLength;

  for (const obj of objects) {
    offsets.push(byteOffset);
    let buf;
    if (typeof obj === "string") {
      buf = Buffer.from(`${obj}\n`, "latin1");
    } else {
      buf = Buffer.concat([
        Buffer.from(obj.header, "latin1"),
        obj.body,
        Buffer.from(`${obj.footer}\n`, "latin1"),
      ]);
    }
    chunks.push(buf);
    byteOffset += buf.byteLength;
  }

  const xrefStart = byteOffset;
  const xrefLines = ["xref", `0 ${offsets.length}`, "0000000000 65535 f "];
  for (let i = 1; i < offsets.length; i += 1) {
    xrefLines.push(`${String(offsets[i]).padStart(10, "0")} 00000 n `);
  }
  xrefLines.push(
    "trailer",
    `<< /Size ${offsets.length} /Root 1 0 R >>`,
    "startxref",
    String(xrefStart),
    "%%EOF",
  );
  chunks.push(Buffer.from(`${xrefLines.join("\n")}\n`, "latin1"));
  return new Uint8Array(Buffer.concat(chunks));
}

export function buildNoTextLayerPdf() {
  const drawOnly = Buffer.from("q 0 0 0 rg 10 10 200 120 re f Q\n", "latin1");
  const compressed = zlib.deflateSync(drawOnly);
  const parts = [
    Buffer.from("%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n", "latin1"),
    Buffer.from("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n", "latin1"),
    Buffer.from("3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>\nendobj\n", "latin1"),
    Buffer.from(`4 0 obj\n<< /Filter /FlateDecode /Length ${compressed.byteLength} >>\nstream\n`, "latin1"),
    compressed,
    Buffer.from("\nendstream\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n", "latin1"),
  ];
  return new Uint8Array(Buffer.concat(parts));
}

export function buildEncryptedPdf() {
  const raw = [
    "%PDF-1.4",
    "1 0 obj",
    "<< /Type /Catalog /Pages 2 0 R >>",
    "endobj",
    "2 0 obj",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "endobj",
    "3 0 obj",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>",
    "endobj",
    "4 0 obj",
    "<< /Filter /Standard /V 2 /R 3 /O <ABCDEF> /U <123456> /P -44 >>",
    "endobj",
    "trailer",
    "<< /Size 5 /Root 1 0 R /Encrypt 4 0 R >>",
    "%%EOF",
  ].join("\n");
  return new TextEncoder().encode(raw);
}

export function buildCorruptedPdf() {
  return new TextEncoder().encode("%PDF-1.4\n%truncated-corrupt-body\n1 0 obj\n<< /Type /Catalog /Broken");
}
