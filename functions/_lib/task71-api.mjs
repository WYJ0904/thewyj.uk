import { observeProtection, fundStorageGrowth, meteredMode } from "./task72-renewals.mjs";
import { registration, boundedBody } from "./ds-native-api.mjs";
import { opaque, verifyBackchannel } from "./ds-native-crypto.mjs";
import { reserveNonce } from "./ds-native-store.mjs";
import { sharedEnabled, sharedBase, storageV1, admitSql } from "./task71-storage.mjs";

const reply = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function remoteAction(db, input, env = {}) {
  const { subject, action, domain, operationId, bytes } = input;
  if (input.version !== "storage.v1" || typeof subject !== "string" || !/^[A-Za-z0-9._:-]{1,128}$/.test(subject)) {
    return reply({ error: "INVALID" }, 400);
  }
  if (action === "staff") {
    const { revision, active } = input;
    if (!Number.isSafeInteger(revision) || revision < 1 || ![0,1].includes(active)) return reply({ error: "INVALID" }, 400);
    // A capacity exemption confers no Aeris role or file access.
    await db.prepare(`INSERT INTO task71_ds_staff(subject,revision,active) VALUES (?,?,?)
      ON CONFLICT(subject) DO UPDATE SET revision=excluded.revision,active=excluded.active
      WHERE excluded.revision>revision`).bind(subject,revision,active).run();
    return reply({ version: "storage.v1", revision });
  }
  if (action === "summary") {
    if (env.TASK72_STORAGE !== "1") return reply(await storageV1(db, subject));
    const { summary, deadline } = await observeProtection(db, subject);
    return reply({ ...summary, protectionDeadline: deadline, metered: await meteredMode(env,subject) });
  }
  if (!["reserve","commit","release"].includes(action) || !["library","original","legacy"].includes(domain)
    || typeof operationId !== "string" || !/^[a-f0-9]{32}$/.test(operationId)
    || !Number.isSafeInteger(bytes) || bytes < 0 || (action === "reserve" && !bytes)) {
    return reply({ error: "INVALID" }, 400);
  }
  const args = [operationId, subject, domain, bytes];
  const match = "operation_id=?1 AND subject=?2 AND domain=?3 AND bytes=?4";
  if (action === "reserve") {
    const base = await sharedBase(db, subject);
    if (base === undefined) return reply({ error: "UNAVAILABLE" }, 503);
    if (base!==null && env.TASK72_METERING==="1" &&
        !await db.prepare("SELECT 1 FROM task71_remote WHERE operation_id=?").bind(operationId).first()) {
      await fundStorageGrowth(env,subject,bytes);
    }
    await db.prepare(`INSERT INTO task71_remote(operation_id,subject,domain,bytes,state,updated_at)
      SELECT ?1,?2,?3,?4,'held',unixepoch() WHERE ${admitSql("?2","?4","?5")}
      ON CONFLICT(operation_id) DO NOTHING`).bind(...args, base).run();
  } else if (action === "commit") {
    await db.prepare(`UPDATE task71_remote SET state='stored',updated_at=unixepoch()
      WHERE ${match} AND state='held'`).bind(...args).run();
  } else {
    // A release may arrive before a delayed reserve. Never let that request recreate the hold.
    await db.prepare(`INSERT INTO task71_remote(operation_id,subject,domain,bytes,state,updated_at)
      VALUES (?1,?2,?3,?4,'released',unixepoch()) ON CONFLICT(operation_id) DO UPDATE
      SET state='released',updated_at=unixepoch() WHERE ${match} AND state!='released'`).bind(...args).run();
  }
  const row = await db.prepare(`SELECT state FROM task71_remote WHERE ${match}`).bind(...args).first();
  if (!row && action === "reserve") return reply({ error: "CAPACITY" }, 413);
  if (!row || row.state !== { reserve: "held", commit: "stored", release: "released" }[action]) {
    return reply({ error: "CONFLICT" }, 409);
  }
  return reply({ version: "storage.v1", operationId, state: row.state });
}

export async function storageRequest({ request, env }) {
  const url = new URL(request.url);
  if (url.pathname !== "/api/internal/ds-storage/v1") return null;
  const client = registration(env, url);
  const secret = env.DS_SHARED_STORAGE_SECRET;
  if (!client || client.issuer !== url.origin || client.origin !== env.AERIS_DS_SSO_ORIGIN
    || !opaque(secret) || [client.secret, env.DS_SHARED_WALLET_SECRET, env.DS_ACCOUNT_ERASURE_SECRET].includes(secret)
    || request.method !== "POST" || url.search || request.headers.has("Origin") || request.headers.has("Cookie")) {
    return reply({ error: "FORBIDDEN" }, 403);
  }
  let raw;
  try { raw = await boundedBody(request); } catch { return reply({ error: "INVALID" }, 400); }
  const nonce = await verifyBackchannel(request, { ...client, secret }, raw);
  if (!nonce) return reply({ error: "FORBIDDEN" }, 403);
  const db = env.WYJ_DB;
  try {
    if (!await sharedEnabled(db)) return reply({ error: "UNAVAILABLE" }, 503);
    if (!await reserveNonce(db, nonce)) return reply({ error: "REPLAY" }, 409);
    return await remoteAction(db, JSON.parse(raw), env);
  } catch {
    return reply({ error: "UNAVAILABLE" }, 503);
  }
}
