function uint32(value) {
  return new Uint8Array([value & 255, (value >>> 8) & 255, (value >>> 16) & 255, (value >>> 24) & 255]);
}

function uint16(value) {
  return new Uint8Array([value & 255, (value >>> 8) & 255]);
}

export function joinBytes(parts) {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(size);
  let offset = 0;
  parts.forEach((part) => { output.set(part, offset); offset += part.length; });
  return output;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
    table[index] = value >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let value = 0xffffffff;
  for (const byte of bytes) value = CRC_TABLE[(value ^ byte) & 255] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

export function zipBlob(entries) {
  return archive(entries,false);
}

// Only the fixed OOXML package paths can bypass the flat filename sanitizer.
export function zipWordDocument(types, relationships, documentXml) {
  const encoder = new TextEncoder();
  return archive(['[Content_Types].xml','_rels/.rels','word/document.xml'].map((name,i)=>
    ({name,data:encoder.encode([types,relationships,documentXml][i])})),true);
}

function archive(entries,word) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  entries.forEach((entry) => {
    const name = encoder.encode(word ? entry.name : String(entry.name).replace(/[\\/:*?"<>|]+/g, "_").slice(0, 180) || "file");
    const data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
    const crc = crc32(data);
    const local = joinBytes([
      new Uint8Array([0x50, 0x4b, 0x03, 0x04]), uint16(20), uint16(0x0800), uint16(0), uint16(0), uint16(0),
      uint32(crc), uint32(data.length), uint32(data.length), uint16(name.length), uint16(0), name, data,
    ]);
    localParts.push(local);
    centralParts.push(joinBytes([
      new Uint8Array([0x50, 0x4b, 0x01, 0x02]), uint16(20), uint16(20), uint16(0x0800), uint16(0), uint16(0), uint16(0),
      uint32(crc), uint32(data.length), uint32(data.length), uint16(name.length), uint16(0), uint16(0), uint16(0), uint16(0), uint32(0), uint32(offset), name,
    ]));
    offset += local.length;
  });
  const central = joinBytes(centralParts);
  const end = joinBytes([
    new Uint8Array([0x50, 0x4b, 0x05, 0x06]), uint16(0), uint16(0), uint16(entries.length), uint16(entries.length),
    uint32(central.length), uint32(offset), uint16(0),
  ]);
  return new Blob([...localParts, central, end], { type: "application/zip" });
}
