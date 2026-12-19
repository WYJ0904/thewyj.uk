import { sign, verify } from "node:crypto";
import { canonicalJson } from "../../functions/_lib/task29-backup-crypto.mjs";

// Offline signature trial only. Verification key and expected snapshot ID come
// from outside the envelope. No key storage or trust-on-first-use fallback.
function transcript(receipt) {
  return Buffer.from(canonicalJson({ purpose: "task75.offline-replay.v1", receipt }));
}
export function signOfflineReceipt(receipt, key) {
  if (key?.type !== "private" || key.asymmetricKeyType !== "ed25519") throw new Error("SIGNING_KEY");
  return {
    receipt: structuredClone(receipt),
    signature: sign(null, transcript(receipt), key).toString("base64url"),
  };
}
export function verifyOfflineReceipt(envelope, trustedKey, expectedId) {
  if (
    !expectedId ||
    trustedKey?.type !== "public" ||
    trustedKey.asymmetricKeyType !== "ed25519" ||
    envelope?.receipt?.joint?.root?.id !== expectedId ||
    typeof envelope.signature !== "string" ||
    !verify(null, transcript(envelope.receipt), trustedKey, Buffer.from(envelope.signature, "base64url"))
  ) {
    throw new Error("UNTRUSTED_RECEIPT");
  }
  return structuredClone(envelope.receipt);
}
