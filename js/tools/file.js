import { t } from '../core/i18n.js?release=20261220-aeris-acceptance-84';
export { joinBytes, zipBlob } from "../core/zip.js?release=20261220-aeris-acceptance-84";

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  const source = String(text || "").replace(/^\ufeff/, "");
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') { field += '"'; index += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && !field) quoted = true;
    else if (char === ",") { row.push(field); field = ""; }
    else if (char === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += char;
  }
  row.push(field.replace(/\r$/, ""));
  if (row.some((item) => item !== "") || rows.length === 0) rows.push(row);
  return rows;
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function csvString(rows) {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export async function decodeLocalText(file, encoding = "utf-8") {
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    return new TextDecoder(encoding || "utf-8", { fatal: true }).decode(bytes);
  } catch (error) {
    if (error instanceof RangeError) throw new Error(t('toolRun.unsupportedEncoding',{a:encoding}));
    throw new Error(t('toolRun.invalidText',{a:file.name,b:String(encoding || "utf-8").toUpperCase()}));
  }
}

export function validateCsvTable(rows, fileName = t('toolRun.csvFile')) {
  if (!rows.length || (rows.length === 1 && rows[0].every((cell) => !cell))) throw new Error(t('toolRun.noData',{a:fileName}));
  const width = rows[0].length;
  if (!width || rows[0].every((cell) => !String(cell).trim())) throw new Error(t('toolRun.header',{a:fileName}));
  const invalidRow = rows.findIndex((row) => row.length !== width);
  if (invalidRow >= 0) throw new Error(t('toolRun.row',{a:fileName,b:invalidRow + 1}));
  return rows;
}

export function md5Bytes(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const length = bytes.length;
  const paddedLength = (((length + 8) >>> 6) + 1) * 64;
  const buffer = new Uint8Array(paddedLength);
  buffer.set(bytes);
  buffer[length] = 0x80;
  const bitLength = length * 8;
  for (let index = 0; index < 8; index += 1) buffer[paddedLength - 8 + index] = Math.floor(bitLength / (2 ** (8 * index))) & 255;
  const view = new DataView(buffer.buffer);
  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;
  const shifts = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  const constants = Array.from({ length: 64 }, (_, index) => Math.floor(Math.abs(Math.sin(index + 1)) * 0x100000000) >>> 0);
  const rotate = (value, amount) => ((value << amount) | (value >>> (32 - amount))) >>> 0;
  for (let offset = 0; offset < paddedLength; offset += 64) {
    const words = Array.from({ length: 16 }, (_, index) => view.getUint32(offset + index * 4, true));
    let a = a0; let b = b0; let c = c0; let d = d0;
    for (let index = 0; index < 64; index += 1) {
      let f; let g;
      if (index < 16) { f = (b & c) | (~b & d); g = index; }
      else if (index < 32) { f = (d & b) | (~d & c); g = (5 * index + 1) % 16; }
      else if (index < 48) { f = b ^ c ^ d; g = (3 * index + 5) % 16; }
      else { f = c ^ (b | ~d); g = (7 * index) % 16; }
      const nextD = c;
      c = b;
      b = (b + rotate((a + f + constants[index] + words[g]) >>> 0, shifts[index])) >>> 0;
      a = d;
      d = nextD;
    }
    a0 = (a0 + a) >>> 0; b0 = (b0 + b) >>> 0; c0 = (c0 + c) >>> 0; d0 = (d0 + d) >>> 0;
  }
  return [a0, b0, c0, d0].map((value) => [0, 8, 16, 24].map((shift) => ((value >>> shift) & 255).toString(16).padStart(2, "0")).join("")).join("");
}

export async function digestFile(file, algorithm) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (algorithm === "MD5") {
    if (bytes.length >= 256 * 1024 && typeof Worker === "function") {
      const worker = new Worker(new URL("./digest-worker.js?release=20261220-aeris-acceptance-84", import.meta.url), { type: "module" });
      try {
        return await new Promise((resolve, reject) => {
          const timer = setTimeout(() => { worker.terminate(); reject(new Error(t('toolRun.hashTimeout'))); }, 30_000);
          const finish = action => { clearTimeout(timer); action(); };
          worker.onmessage = event => finish(() => event.data.error ? reject(new Error(t('toolRun.hashFailed'))) : resolve(event.data.hash));
          worker.onerror = () => finish(() => reject(new Error(t('toolRun.hashFailed'))));
          worker.postMessage({ buffer: bytes.buffer }, [bytes.buffer]);
        });
      } finally { worker.terminate(); }
    }
    return md5Bytes(bytes);
  }
  const digest = new Uint8Array(await crypto.subtle.digest(algorithm, bytes));
  return [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
