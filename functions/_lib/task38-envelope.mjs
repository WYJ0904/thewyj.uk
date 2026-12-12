import { Task14Error } from './task14-model.mjs';

// Strict framing for the RFC 9580 profile emitted by the client. Only the
// recipient's OpenPGP implementation verifies signatures and opens messages.
function invalid() {
  throw new Task14Error('加密材料格式无效，请更新应用或重新加入', 400, 'room_envelope_invalid');
}

function unhex(value, maximum) {
  if (typeof value !== 'string' || !value.length || value.length > maximum
    || value.length % 2 || !/^[0-9a-f]+$/.test(value)) invalid();
  return Uint8Array.from(value.match(/../g), b => parseInt(b, 16));
}

function packets(bytes) {
  let offset = 0;
  return {
    next(tag) {
      if (bytes[offset++] !== (0xc0 | tag)) invalid();
      // The encrypted stream can be chunked, including a zero-length
      // terminal block. Only its header and exact packet boundary are needed.
      const start = offset;
      while (tag === 18 && bytes[offset] >= 224 && bytes[offset] < 255) {
        const chunk = 2 ** (bytes[offset++] & 31);
        if (chunk < 512 || offset + chunk >= bytes.length) invalid();
        offset += chunk;
      }
      const chunked = offset !== start;
      let size = bytes[offset++];
      if (size === 255) {
        if (offset + 4 > bytes.length) invalid();
        size = new DataView(bytes.buffer, bytes.byteOffset + offset, 4).getUint32(0);
        offset += 4;
      } else if (size >= 192 && size <= 223) {
        size = (size - 192) * 256 + bytes[offset++] + 192;
      } else if (size >= 224) invalid();
      if (!Number.isInteger(size) || (!size && !chunked) || offset + size > bytes.length) invalid();
      offset += size;
      return bytes.subarray(chunked ? start + 1 : offset - size, offset);
    },
    encryptedHeader() {
      if (bytes[offset++] !== 0xd2) invalid();
      const length = bytes[offset++];
      offset += length === 255 ? 4 : (length >= 192 && length < 224 ? 1 : 0);
      const [version, cipher, aead, chunk] = bytes.subarray(offset, offset + 4);
      if (version !== 2 || cipher !== 9 || aead !== 3 || chunk !== 10) invalid();
    },
    tag() { return bytes[offset] & 63; },
    end() { if (offset !== bytes.length) invalid(); },
  };
}

function publicMaterial(bytes, algorithm) {
  if (bytes.length !== 42 || bytes[0] !== 6 || bytes[5] !== algorithm
    || bytes[6] || bytes[7] || bytes[8] || bytes[9] !== 32) invalid();
}

function signature(bytes, kind) {
  if (bytes.length < 100 || bytes.length > 512 || bytes[0] !== 6 || bytes[2] !== 27
    || (kind === undefined ? bytes[1] > 1 : bytes[1] !== kind)) invalid();
}

function publicPackets(value, invite = false) {
  const stream = packets(unhex(value, 4096));
  publicMaterial(stream.next(6), 27); // Ed25519
  signature(stream.next(2), 31);
  if (new TextDecoder().decode(stream.next(13)) !== 'Aeris') invalid();
  signature(stream.next(2), 19);
  let subkey;
  if (!invite) {
    subkey = stream.next(14);
    publicMaterial(subkey, 25); // X25519
    signature(stream.next(2), 24);
  }
  stream.end();
  return subkey;
}

const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');

export async function encryptionFingerprint(value) {
  const subkey = publicPackets(value);
  // RFC 9580 §5.5.4.3. A v6 PKESK identifies the encryption subkey.
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array([0x9b, 0, 0, 0, subkey.length, ...subkey]));
  return hex(new Uint8Array(digest));
}

export function checkJoinProof(value) {
  const text = new TextDecoder().decode(unhex(value, 6000));
  let parts;
  try { parts = JSON.parse(text); } catch { invalid(); }
  if (!Array.isArray(parts) || parts.length !== 3 || JSON.stringify(parts) !== text) invalid();
  publicPackets(parts[0], true);
  for (const part of parts.slice(1)) {
    const stream = packets(unhex(part, 1200));
    signature(stream.next(2));
    stream.end();
  }
}

export function encryptedRecipients(value) {
  if (typeof value !== 'string' || !value.length || value.length % 4
    || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) invalid();
  const stream = packets(Uint8Array.from(atob(value), c => c.charCodeAt(0)));
  const recipients = recipientSet(stream);
  const data = stream.next(18);
  if (data[0] !== 2 || data[1] !== 9 || data[2] !== 3 || data.length < 120 || data.length > 32768) invalid();
  stream.end();
  return recipients;
}

// Only inspect the first transport part. Full integrity and the signer
// are verified by the recipient after consuming the entire OpenPGP stream.
export function fileRecipients(bytes) {
  const stream = packets(bytes);
  const recipients = recipientSet(stream);
  stream.encryptedHeader();
  return recipients;
}

function recipientSet(stream) {
  const recipients = new Set();
  while (stream.tag() === 1) {
    const key = stream.next(1);
    if (key.length !== 109 || key[0] !== 6 || key[1] !== 33 || key[2] !== 6 || key[35] !== 25 || key[68] !== 40) invalid();
    const id = hex(key.subarray(3, 35));
    if (recipients.has(id)) invalid();
    recipients.add(id);
  }
  if (!recipients.size) invalid();
  return recipients;
}
