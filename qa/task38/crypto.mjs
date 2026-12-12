import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as pgp from "../../js/tools/openpgp-6.3.3.js";
import * as room from "../../js/tools/room-crypto.js";
import { checkJoinProof, encryptedRecipients, encryptionFingerprint } from "../../functions/_lib/task38-envelope.mjs";

assert.deepEqual(await readFile("js/tools/openpgp-6.3.3.js"), await readFile("node_modules/openpgp/dist/openpgp.min.mjs"));
const id = "r38_" + room.randomHex(16);
const a = { id, ...await room.device(), epoch: 1 };
const b = { id, ...await room.device(), epoch: 2 };
const c = { id, ...await room.device(), epoch: 3 };
const keyA = await room.unlock(a);
const keyB = await room.unlock(b);
const keyC = await room.unlock(c);
const { fragment } = await room.invitation(id, keyA);
a.ownerFingerprint = a.fingerprint;
for (const device of [b, c]) {
  const { proof, ownerFingerprint } = await room.enroll(device, fragment);
  checkJoinProof(proof);
  Object.assign(device, { proof, ownerFingerprint });
}
const directory = (members, epoch) => ({ id, owner_id: a.member_id, epoch,
  members: members.map(({ member_id, public_key, proof, removed }) => ({ member_id, public_key, proof, removed })) });
const initial = await room.verifyRoster(a, directory([a], 1));
const encrypt = async (roster, text) => ({ ...await room.seal(a, keyA, roster, room.randomHex(16), text), member_id: a.member_id });
const before = await encrypt(initial, "before");
a.epoch = 2;
const pair = await room.verifyRoster(b, directory([a, b], 2));
await assert.rejects(room.open(b, keyB, pair, before));
const marker = "cipher-only-" + crypto.randomUUID();
const sent = await encrypt(pair, marker);
assert.equal(await room.open(b, keyB, pair, sent), marker);
await assert.rejects(room.open(b, keyC, pair, sent));
assert(!JSON.stringify([directory([a, b], 2), sent]).includes(marker));
const memberB = await encryptionFingerprint(b.public_key);
assert(encryptedRecipients(sent.ciphertext).has(memberB));
assert.throws(() => encryptedRecipients(btoa("not a message")));
await assert.rejects(encryptionFingerprint(Buffer.from(keyA.write()).toString("hex")));
const tampered = Buffer.from(sent.ciphertext, "base64");
tampered[tampered.length - 8] ^= 1;
for (const change of [{ ciphertext: tampered.toString("base64") }, { message_id: room.randomHex(16) }, { epoch: 3 }, { member_id: b.member_id }]) {
  await assert.rejects(room.open(b, keyB, pair, { ...sent, ...change }));
}
await assert.rejects(room.open({ ...b, id: "another-room" }, keyB, pair, sent));
const fake = directory([a, { ...b, public_key: c.public_key }], 2);
await assert.rejects(room.verifyRoster(b, fake));
const invalid = await room.verifyRoster(a, fake);
assert.equal(invalid.get(b.member_id).key, null);
await assert.rejects(encrypt(invalid, "must fail"));
const all = await room.verifyRoster(c, directory([a, b, c], 3));
a.epoch = 3;
const long = await encrypt(all, "x".repeat(4096));
assert.equal(encryptedRecipients(long.ciphertext).size, 3);
assert.equal((await room.open(c, keyC, all, long)).length, 4096);
const compressed = await pgp.encrypt({
  message: await pgp.createMessage({ text: "x".repeat(33 * 1024) }),
  signingKeys: keyA,
  encryptionKeys: keyC.toPublic(),
  format: "binary",
  config: { aeadProtect: true, preferredCompressionAlgorithm: pgp.enums.compression.zlib },
});
assert(compressed.length < 32768);
await assert.rejects(room.open(c, keyC, all, { ...long, ciphertext: Buffer.from(compressed).toString("base64") }),
  /Maximum decompressed message size exceeded/);
a.epoch = 4;
const after = await room.verifyRoster(a, directory([a, { ...b, removed: true }, c], 4), all);
const future = await encrypt(after, "future");
assert(!encryptedRecipients(future.ciphertext).has(memberB));
await assert.rejects(room.open(b, keyB, after, future));
assert.equal(await room.open(c, keyC, after, future), "future");
const message = await pgp.readMessage({ binaryMessage: Buffer.from(sent.ciphertext, "base64") });
for (const { public_key } of directory([a, b], 2).members) {
  const key = await pgp.readKey({ binaryKey: Buffer.from(public_key, "hex") });
  assert.equal(key.isPrivate(), false);
  await assert.rejects(pgp.decrypt({ message, decryptionKeys: key }));
}
console.log("PASS RFC 9580 multi-recipient, late join, no private packet, wrong key, tamper, sender/room/ID/epoch binding, invalid certificate, 4096 B, removal");
