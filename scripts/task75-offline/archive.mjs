// Task75 offline ceremony. No credentials, cloud bindings, scheduler or remote write entry point.
import { randomUUID } from "node:crypto";
import {
  accountBindingDigest,
  computeSectionManifest,
  encryptBackupPackage,
  decryptBackupPackage,
  sha256Hex,
} from "../../functions/_lib/task29-backup-crypto.mjs";
import { requireProof as check } from "./sqlite.mjs";

const chunkSize = 4 * 1024 * 1024;
const names = ["private-r2", "drive-appdata"];
const day = 86_400_000;

export function backupPolicy({ scope, lastVerifiedAt, now, legalHold, verifiedSuccessor }) {
  check(["joint", "financial"].includes(scope) && Number.isSafeInteger(now) && now >= 0, "POLICY");
  check(
    lastVerifiedAt === null ||
      (Number.isSafeInteger(lastVerifiedAt) && lastVerifiedAt >= 0 && lastVerifiedAt <= now),
    "CLOCK",
  );
  return {
    due: lastVerifiedAt === null || now - lastVerifiedAt >= day,
    // Eligibility for manual review only. Never delete evidence here.
    reviewAfter:
      scope === "joint" && legalHold === false && verifiedSuccessor === true && lastVerifiedAt !== null
        ? lastVerifiedAt + 30 * day
        : null,
  };
}

// Ports mirror R2's create-if-absent semantics and Drive appDataFolder.
// Bind only offline, private transports; no default SDK client or network fallback.
export function privateR2(bucket) {
  check(bucket?.offline === true && bucket.publicAccess === false, "PRIVATE_R2_REQUIRED");
  return {
    name: names[0],
    async put(key, bytes) {
      const stored = await bucket.put(key, bytes, { onlyIf: { etagDoesNotMatch: "*" } });
      check(stored?.version, "R2_CONDITIONAL_WRITE");
      return { key, version: stored.version };
    },
    async read({ key, version }) {
      check(bucket.publicAccess === false && bucket.offline === true, "R2_PERMISSIONS");
      const obj = await bucket.get(key);
      check(obj && obj.version === version, "R2_VERSION");
      return Buffer.from(await obj.arrayBuffer());
    },
  };
}

export function driveAppData(files) {
  check(files?.offline === true && files.space === "appDataFolder", "PRIVATE_DRIVE_REQUIRED");
  return {
    name: names[1],
    async put(key, bytes) {
      const stored = await files.create({
        requestBody: { name: key, parents: ["appDataFolder"] },
        media: { mimeType: "application/octet-stream", body: bytes },
        fields: "id,version",
      });
      check(stored?.data?.id && stored.data.version, "DRIVE_WRITE");
      return { id: stored.data.id, version: stored.data.version, key };
    },
    async read({ key, version, id }) {
      check(files.offline === true && files.space === "appDataFolder", "DRIVE_PERMISSIONS");
      const { data } = await files.get({ fileId: id, fields: "name,version,spaces,trashed" });
      check(
        data.name === key &&
          data.version === version &&
          data.trashed === false &&
          data.spaces?.length === 1 &&
          data.spaces[0] === "appDataFolder",
        "DRIVE_VERSION",
      );
      const blob = await files.get({ fileId: id, alt: "media" }, { responseType: "arraybuffer" });
      return Buffer.from(blob.data);
    },
  };
}

async function pack(value, binding, key) {
  const data = { blocks: [value] };
  const meta = {
    export_id: binding.id,
    created_at: new Date(binding.at).toISOString(),
    scopes: ["task75.offline.v1"],
    account_id_sha256: await accountBindingDigest(JSON.stringify(binding)),
    cutoff: binding,
  };
  return encryptBackupPackage({ ...(await computeSectionManifest(data, meta)), data }, key);
}

async function unpack(container, binding, key) {
  const { envelope } = await decryptBackupPackage(container, key);
  check(
    envelope.account_binding.account_id_sha256 === (await accountBindingDigest(JSON.stringify(binding))) &&
      envelope.export_id === binding.id &&
      envelope.data.blocks.length === 1,
    "CROSS_ARCHIVE",
  );
  return envelope.data.blocks[0];
}

function keyring(keys, target, scope) {
  const inner = keys[scope],
    outer = keys[target];
  check(
    typeof inner === "string" &&
      typeof outer === "string" &&
      inner.length >= 32 &&
      outer.length >= 32 &&
      inner !== outer,
    "KEY_SEPARATION",
  );
  return { inner, outer };
}

async function notify(alert, event) {
  // Neither transport errors nor record contents belong in telemetry.
  await alert({ event, at: Date.now() });
}

export async function deposit({ mode, payload, scope, at, ports, keys, alert }) {
  check(mode === "offline-rehearsal" && typeof alert === "function", "DISABLED");
  try {
    check(
      ["joint", "financial"].includes(scope) && Number.isSafeInteger(at) && at >= 0 && at <= Date.now(),
      "CUTOFF",
    );
    check(ports.length === 2 && names.every((name, i) => ports[i].name === name), "REPLICA_SET");
    const all = ["joint", "financial", ...names].map((n) => keys[n]);
    check(
      new Set(all).size === 4 && all.every((k) => typeof k === "string" && k.length >= 32),
      "KEY_SEPARATION",
    );
    const bytes = Buffer.from(JSON.stringify(payload));
    const root = {
      id: randomUUID(),
      at,
      scope,
      size: bytes.length,
      count: Math.ceil(bytes.length / chunkSize),
    };
    const copies = Object.fromEntries(names.map((name) => [name, []]));
    for (let index = 0; index < root.count; index++) {
      const block = bytes.subarray(index * chunkSize, (index + 1) * chunkSize).toString("base64");
      const binding = { ...root, index };
      const inner = await pack(block, binding, keys[scope]);
      for (const port of ports) {
        const { outer } = keyring(keys, port.name, scope);
        const wrapped = await pack(inner, { ...binding, target: port.name }, outer);
        const sealed = Buffer.from(JSON.stringify(wrapped));
        const digest = await sha256Hex(sealed);
        const handle = await port.put(digest, sealed);
        const readback = await port.read(handle);
        check((await sha256Hex(readback)) === digest, "READBACK");
        copies[port.name].push({ digest, handle });
      }
    }
    const receipt = { root, copies };
    for (const port of ports) {
      const recovered = await readCopy({ mode, receipt, port, keys, alert: async () => {} });
      check(JSON.stringify(recovered) === bytes.toString(), "READBACK_RESTORE");
    }
    return receipt;
  } catch (error) {
    await notify(alert, "BACKUP_INCOMPLETE");
    throw error;
  }
}

export async function readCopy({ mode, receipt, port, keys, alert }) {
  check(mode === "offline-rehearsal" && typeof alert === "function", "DISABLED");
  try {
    const { root, copies } = receipt;
    const { inner, outer } = keyring(keys, port.name, root.scope);
    const parts = copies[port.name];
    check(
      names.includes(port.name) &&
        root.count === parts.length &&
        root.count === Math.ceil(root.size / chunkSize),
      "MISSING_PART",
    );
    const blocks = [];
    for (const [index, { digest, handle }] of parts.entries()) {
      const bytes = await port.read(handle);
      check((await sha256Hex(bytes)) === digest, "COPY_DIGEST");
      const binding = { ...root, index };
      const item = await unpack(JSON.parse(bytes.toString()), { ...binding, target: port.name }, outer);
      blocks.push(Buffer.from(await unpack(item, binding, inner), "base64"));
    }
    const plain = Buffer.concat(blocks);
    check(plain.length === root.size, "TRUNCATED");
    return JSON.parse(plain.toString());
  } catch (error) {
    await notify(alert, "RESTORE_COPY_REJECTED");
    throw error;
  }
}
