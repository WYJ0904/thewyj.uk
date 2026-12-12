// RFC 9580 signed, multi-recipient OpenPGP messages. Never give the service
// a decryption key. The invitation key is signing-only, scoped to one room.
import * as pgp from "./openpgp-6.3.3.js?release=20261212-aeris-temporary-chat38-r3";

const config = {
  v6Keys: true,
  aeadProtect: true,
  allowUnauthenticatedMessages: false,
  // Bound incoming compressed packets to the same 32 KiB envelope as Task14.
  maxDecompressedMessageSize: 32 * 1024,
};
const options = { type: "curve25519", userIDs: [{ name: "Aeris" }], format: "object", config };
const bytes = new TextEncoder();
const hex = data => Array.from(data, b => b.toString(16).padStart(2, "0")).join("");
function unhex(value) {
  if (!/^(?:[0-9a-f]{2})+$/.test(value)) throw new Error("无效的密钥数据");
  return Uint8Array.from(value.match(/../g), b => parseInt(b, 16));
}
const base64 = data => btoa(Array.from(data, b => String.fromCharCode(b)).join(""));
const binary = text => Uint8Array.from(atob(text), ch => ch.charCodeAt(0));
export const randomHex = length => hex(crypto.getRandomValues(new Uint8Array(length)));
const packet = values => pgp.createMessage({ binary: bytes.encode(JSON.stringify(values)) });

async function sign(key, values) {
  return await pgp.sign({ message: await packet(values), signingKeys: key, detached: true, format: "binary", config });
}

async function verify(key, values, signature) {
  const result = await pgp.verify({
    message: await packet(values), verificationKeys: key, expectSigned: true,
    signature: await pgp.readSignature({ binarySignature: signature }), config,
  });
  if (result.signatures.length !== 1) throw new Error("签名数量无效");
  await result.signatures[0].verified;
}

export async function device() {
  const { privateKey, publicKey } = await pgp.generateKey(options);
  return {
    member_id: randomHex(16), token: randomHex(32),
    secret: base64(privateKey.write()), public_key: hex(publicKey.write()),
    fingerprint: publicKey.getFingerprint(),
  };
}

export async function unlock(record) {
  const key = await pgp.readPrivateKey({ binaryKey: binary(record.secret) });
  if (key.getFingerprint() !== record.fingerprint) throw new Error("本机密钥与房间记录不匹配");
  return key;
}

export async function invitation(id, owner) {
  const { privateKey, publicKey } = await pgp.generateKey({ ...options, subkeys: [] });
  const grant = await sign(owner, ["invite-v1", id, publicKey.getFingerprint()]);
  const invite = randomHex(32);
  const fragment = [invite, owner.getFingerprint(), base64(privateKey.write()), base64(grant)].join(".");
  return { invite, fragment };
}

export async function enroll(record, fragment) {
  try {
    const parts = fragment.split(".");
    const [invite, ownerFingerprint, encoded, signature] = parts;
    if (parts.length !== 4 || !/^[a-f0-9]{64}$/.test(invite) || !/^[a-f0-9]{64}$/.test(ownerFingerprint)) throw new Error();
    const key = await pgp.readPrivateKey({ binaryKey: binary(encoded) });
    if (key.subkeys.length || key.getFingerprint() === ownerFingerprint) throw new Error();
    const signatureBytes = await sign(key, ["device-v1", record.id, record.member_id, record.fingerprint]);
    const proof = hex(bytes.encode(JSON.stringify([hex(key.toPublic().write()), hex(binary(signature)), hex(signatureBytes)])));
    return { invite, ownerFingerprint, proof };
  } catch {
    throw new Error("邀请链接不完整，请向房主索取新链接");
  }
}

// The invitation pins the owner's primary key. Verify the owner's grant and
// the invitee's certificate before using any public key in the directory.
export async function verifyRoster(record, room, previous) {
  const keys = new Map();
  const owner = room.members.find(m => m.member_id === room.owner_id && !m.removed);
  if (!owner || room.id !== record.id || room.epoch < record.epoch) throw new Error("房间成员版本无效");
  const root = await pgp.readKey({ binaryKey: unhex(owner.public_key) });
  if (root.getFingerprint() !== record.ownerFingerprint) throw new Error("房主安全码已变化，请重新核实邀请");
  for (const member of room.members) {
    const id = member.member_id;
    const old = previous?.get(id);
    if (keys.has(id) || (old && (old.public_key !== member.public_key || (old.removed && !member.removed)))) {
      throw new Error("成员设备密钥已变化，请重新核实");
    }
    try {
      const key = member === owner ? root : await pgp.readKey({ binaryKey: unhex(member.public_key) });
      const fingerprint = key.getFingerprint();
      if (key.isPrivate()) throw new Error("成员密钥类型无效");
      if (member !== owner) {
        const [grant, signature, proof] = JSON.parse(new TextDecoder().decode(unhex(member.proof)));
        const signer = await pgp.readKey({ binaryKey: unhex(grant) });
        if (signer.isPrivate() || signer.subkeys.length) throw new Error("邀请签名密钥无效");
        await verify(root, ["invite-v1", room.id, signer.getFingerprint()], unhex(signature));
        await verify(signer, ["device-v1", room.id, id, fingerprint], unhex(proof));
      }
      await key.verifyPrimaryKey();
      await key.getEncryptionKey();
      keys.set(id, { ...member, fingerprint, key });
    } catch {
      if (member === owner || id === record.member_id) throw new Error("房主或本机身份验证失败");
      // Preserve the management entry so the owner can remove an invalid device.
      keys.set(id, { ...member, fingerprint: "签名无效", key: null });
    }
  }
  const self = keys.get(record.member_id);
  if (!self || self.removed || self.public_key !== record.public_key) throw new Error("本机已无房间访问权");
  return keys;
}

export async function seal(record, key, roster, message_id, text) {
  const recipients = Array.from(roster.values()).filter(m => !m.removed);
  if (!recipients.length || recipients.some(m => !m.key)) throw new Error("成员身份尚未验证");
  const content = ["text-v1", record.id, record.member_id, message_id, record.epoch, text];
  const data = await pgp.encrypt({
    message: await packet(content), signingKeys: key, encryptionKeys: recipients.map(m => m.key),
    format: "binary", config,
  });
  return { message_id, epoch: record.epoch, ciphertext: base64(data) };
}

export async function open(record, key, roster, row) {
  const sender = roster.get(row.member_id);
  if (!sender?.key) throw new Error("缺少发送设备密钥");
  const message = await pgp.readMessage({ binaryMessage: binary(row.ciphertext), config });
  const encrypted = message.packets.at(-1);
  if (encrypted.constructor.tag !== 18 || encrypted.version !== 2) throw new Error("不支持的密文版本");
  const result = await pgp.decrypt({
    message, decryptionKeys: key, verificationKeys: sender.key, expectSigned: true, format: "binary", config,
  });
  if (result.signatures.length !== 1) throw new Error("缺少有效签名");
  await result.signatures[0].verified;
  const [kind, room, author, id, epoch, text] = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(result.data));
  if (kind !== "text-v1" || room !== record.id || id !== row.message_id || author !== row.member_id ||
      epoch !== row.epoch || typeof text !== "string" || bytes.encode(text).length > 4096) {
    throw new Error("消息与签名不一致");
  }
  return text;
}
