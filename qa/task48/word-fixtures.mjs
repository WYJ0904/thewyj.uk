import zlib from "node:zlib";

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc & 1) ? (crc >>> 1) ^ 0xedb88320 : (crc >>> 1);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildZipArchive(entries, { encryptedFlag = false, tamperEntryHeader = null } = {}) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const item of entries) {
    const nameBytes = Buffer.from(item.name, "utf8");
    const rawBytes = Buffer.isBuffer(item.data) ? item.data : Buffer.from(String(item.data || ""), "utf8");
    const method = item.store ? 0 : 8;
    const compBytes = method === 0 ? rawBytes : zlib.deflateRawSync(rawBytes);
    const crc = crc32(rawBytes);
    const flags = encryptedFlag ? 0x01 : 0x00;
    const declaredUncomp = Number.isInteger(item.declaredUncompressedSize)
      ? item.declaredUncompressedSize
      : rawBytes.byteLength;
    const declaredComp = compBytes.byteLength;

    const lfh = Buffer.alloc(30 + nameBytes.byteLength);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(flags, 6);
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt16LE(0, 10);
    lfh.writeUInt16LE(0, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(declaredComp, 18);
    lfh.writeUInt32LE(declaredUncomp, 22);
    lfh.writeUInt16LE(nameBytes.byteLength, 26);
    lfh.writeUInt16LE(0, 28);
    nameBytes.copy(lfh, 30);

    const cd = Buffer.alloc(46 + nameBytes.byteLength);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(flags, 8);
    cd.writeUInt16LE(method, 10);
    cd.writeUInt16LE(0, 12);
    cd.writeUInt16LE(0, 14);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(declaredComp, 20);
    cd.writeUInt32LE(declaredUncomp, 24);
    cd.writeUInt16LE(nameBytes.byteLength, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt16LE(0, 34);
    cd.writeUInt16LE(0, 36);
    cd.writeUInt32LE(0, 38);
    cd.writeUInt32LE(offset, 42);
    nameBytes.copy(cd, 46);
    if (typeof tamperEntryHeader === "function") tamperEntryHeader(item, cd);

    localParts.push(lfh, compBytes);
    centralParts.push(cd);
    offset += lfh.byteLength + compBytes.byteLength;
  }

  const cdBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.byteLength, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return new Uint8Array(Buffer.concat([...localParts, cdBuf, eocd]));
}

export function buildDocxFixture({
  headings = [],
  paragraphs = [],
  bullets = [],
  numbered = [],
  tableRows = [],
  links = [],
  injectXxe = false,
  encryptedZipFlag = false,
  zipBomb = false,
  unsafeEntryPath = false,
} = {}) {
  const bodyChunks = [];
  for (const h of headings) {
    bodyChunks.push(`<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>${escapeXml(h)}</w:t></w:r></w:p>`);
  }
  for (const p of paragraphs) {
    bodyChunks.push(`<w:p><w:r><w:t>${escapeXml(p)}</w:t></w:r></w:p>`);
  }
  for (const b of bullets) {
    bodyChunks.push(`<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>${escapeXml(b)}</w:t></w:r></w:p>`);
  }
  for (const n of numbered) {
    bodyChunks.push(`<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr></w:pPr><w:r><w:t>${escapeXml(n)}</w:t></w:r></w:p>`);
  }
  if (tableRows.length) {
    const trXml = tableRows
      .map((row) => `<w:tr>${row.map((cell) => `<w:tc><w:p><w:r><w:t>${escapeXml(cell)}</w:t></w:r></w:p></w:tc>`).join("")}</w:tr>`)
      .join("");
    bodyChunks.push(`<w:tbl>${trXml}</w:tbl>`);
  }

  const relItems = [];
  links.forEach((lnk, idx) => {
    const rid = `rIdLink${idx + 1}`;
    relItems.push(`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${escapeXml(lnk.url)}" TargetMode="External"/>`);
    bodyChunks.push(`<w:p><w:hyperlink r:id="${rid}"><w:r><w:t>${escapeXml(lnk.label)}</w:t></w:r></w:hyperlink></w:p>`);
  });

  const dtdPrefix = injectXxe ? `<!DOCTYPE w:document [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>` : "";
  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${dtdPrefix}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${bodyChunks.join("")}</w:body></w:document>`;
  const numberingXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="10"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/></w:lvl></w:abstractNum><w:abstractNum w:abstractNumId="20"><w:lvl w:ilvl="0"><w:numFmt w:val="decimal"/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="10"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="20"/></w:num></w:numbering>`;
  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relItems.join("")}</Relationships>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;

  const entries = [
    { name: "[Content_Types].xml", data: contentTypes },
    { name: "_rels/.rels", data: rootRels },
    { name: unsafeEntryPath ? "../evil.xml" : "word/document.xml", data: docXml, declaredUncompressedSize: zipBomb ? 128 * 1024 * 1024 : undefined },
    { name: "word/numbering.xml", data: numberingXml },
    { name: "word/_rels/document.xml.rels", data: relsXml },
  ];

  return buildZipArchive(entries, { encryptedFlag: encryptedZipFlag });
}

function writeUtf16FixedDirEntry(buf, offset, name, type, startSector, size) {
  const nameBuf = Buffer.from(`${name}\0`, "utf16le");
  nameBuf.copy(buf, offset, 0, Math.min(64, nameBuf.byteLength));
  buf.writeUInt16LE(Math.min(64, nameBuf.byteLength), offset + 64);
  buf[offset + 66] = type;
  buf[offset + 67] = 1; // black node
  buf.writeInt32LE(-1, offset + 68);
  buf.writeInt32LE(-1, offset + 72);
  buf.writeInt32LE(-1, offset + 76);
  buf.writeInt32LE(startSector, offset + 116);
  buf.writeUInt32LE(size, offset + 120);
}

export function buildDocBinaryFixture({
  text = "Aeris Legacy DOC Sample",
  encrypted = false,
  legacyWord95 = false,
  fatLoop = false,
} = {}) {
  const cleanText = String(text || "Sample").replace(/\r?\n/g, "\r");
  const utf16Text = Buffer.from(cleanText, "utf16le");
  const textStart = 0x200; // 512 offset inside WordDocument stream
  const wordSize = Math.max(4096, textStart + utf16Text.byteLength + 64);
  const wordStream = Buffer.alloc(wordSize, 0);

  // FIB header
  wordStream.writeUInt16LE(0xa5ec, 0);
  wordStream.writeUInt16LE(legacyWord95 ? 0x0068 : 0x00c1, 2);
  const flags = 0x0200 | (encrypted ? 0x0100 : 0x0000); // fWhichTblStm = 1Table
  wordStream.writeUInt16LE(flags, 10);
  wordStream.writeUInt32LE(cleanText.length, 0x004c); // ccpText
  utf16Text.copy(wordStream, textStart);

  // Build Clx + Pcdt in 1Table stream (UTF-16LE piece at textStart)
  const pieceCount = 1;
  const pcdtSize = 4 + (pieceCount + 1) * 4 + pieceCount * 8;
  const clx = Buffer.alloc(1 + 4 + pcdtSize, 0);
  clx[0] = 0x02;
  clx.writeUInt32LE(pcdtSize, 1);
  clx.writeUInt32LE(0, 5); // cpStart
  clx.writeUInt32LE(cleanText.length, 9); // cpEnd
  // PCD (8 bytes starting at offset 13): fc at +2 (bit 30 = 0 -> UTF-16LE)
  clx.writeUInt32LE(textStart, 13 + 2);

  wordStream.writeUInt32LE(0, 0x01a2); // fcClx
  wordStream.writeUInt32LE(clx.byteLength, 0x01a6); // lcbClx

  const tableSize = Math.max(4096, Math.ceil(clx.byteLength / 512) * 512);
  const tableStream = Buffer.alloc(tableSize, 0);
  clx.copy(tableStream, 0);

  const sectorSize = 512;
  const wordSectors = Math.ceil(wordStream.byteLength / sectorSize);
  const tableSectors = Math.ceil(tableStream.byteLength / sectorSize);
  // Sector allocation:
  // 0: FAT sector
  // 1: Directory sector
  // 2..(2 + wordSectors - 1): WordDocument
  // (2 + wordSectors)..: 1Table
  const dirSecId = 1;
  const wordStartSec = 2;
  const tableStartSec = wordStartSec + wordSectors;
  const totalDataSectors = tableStartSec + tableSectors;

  const header = Buffer.alloc(512, 0xff);
  Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]).copy(header, 0);
  header.fill(0, 8, 24);
  header.writeUInt16LE(0x003e, 24);
  header.writeUInt16LE(3, 26); // v3 (512B sectors)
  header.writeUInt16LE(0xfffe, 28);
  header.writeUInt16LE(9, 30); // sectorShift = 9
  header.writeUInt16LE(6, 32); // miniSectorShift = 6
  header.fill(0, 34, 44);
  header.writeUInt32LE(1, 44); // numFatSectors
  header.writeInt32LE(dirSecId, 48);
  header.writeUInt32LE(0, 52);
  header.writeUInt32LE(4096, 56); // miniStreamCutoff
  header.writeInt32LE(-2, 60); // firstMiniFatSector
  header.writeUInt32LE(0, 64);
  header.writeInt32LE(-2, 68); // firstDifatSector
  header.writeUInt32LE(0, 72);
  header.writeInt32LE(0, 76); // DIFAT[0] = sector 0

  const fatSec = Buffer.alloc(512, 0);
  for (let i = 0; i < 128; i += 1) fatSec.writeInt32LE(-1, i * 4);
  fatSec.writeInt32LE(-3, 0); // sector 0 = FATSECT
  fatSec.writeInt32LE(-2, dirSecId * 4); // sector 1 = Directory END
  for (let i = 0; i < wordSectors; i += 1) {
    const s = wordStartSec + i;
    const next = i + 1 < wordSectors ? s + 1 : -2;
    fatSec.writeInt32LE(next, s * 4);
  }
  if (fatLoop && wordSectors >= 2) {
    fatSec.writeInt32LE(wordStartSec, (wordStartSec + 1) * 4);
  }
  for (let i = 0; i < tableSectors; i += 1) {
    const s = tableStartSec + i;
    const next = i + 1 < tableSectors ? s + 1 : -2;
    fatSec.writeInt32LE(next, s * 4);
  }

  const dirSec = Buffer.alloc(512, 0);
  writeUtf16FixedDirEntry(dirSec, 0, "Root Entry", 5, -2, 0);
  writeUtf16FixedDirEntry(dirSec, 128, "WordDocument", 2, wordStartSec, wordStream.byteLength);
  writeUtf16FixedDirEntry(dirSec, 256, "1Table", 2, tableStartSec, tableStream.byteLength);

  const paddedWord = Buffer.alloc(wordSectors * sectorSize, 0);
  wordStream.copy(paddedWord, 0);
  const paddedTable = Buffer.alloc(tableSectors * sectorSize, 0);
  tableStream.copy(paddedTable, 0);

  const full = Buffer.concat([header, fatSec, dirSec, paddedWord, paddedTable]);
  assertSizeMultiple(full, sectorSize, totalDataSectors + 1);
  return new Uint8Array(full);
}

function assertSizeMultiple(buf, sectorSize, sectorsPlusHeader) {
  if (buf.byteLength !== sectorsPlusHeader * sectorSize) {
    throw new Error(`Invalid OLE2 layout: expected ${sectorsPlusHeader * sectorSize}, got ${buf.byteLength}`);
  }
}
