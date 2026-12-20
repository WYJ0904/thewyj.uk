import { noFollow } from './no-follow.mjs';
import { check, identifier, natural } from "./task69-pricing.mjs";

function instant(value) {
  check(typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(value),
    "PERIOD_UNVERIFIED");
  const ms = Date.parse(value);
  check(natural(ms) && Number(value.slice(11,13)) < 24 &&
    new Date(value.slice(0,10)).toISOString().slice(0,10) === value.slice(0,10), "PERIOD_UNVERIFIED");
  return ms;
}

// Server-only. Pin both identifiers from the reviewed account R2 subscription.
// A prepaid plan, invoice issue date or unrelated subscription is not a cycle.
export async function refreshStoragePeriod({db, env, now = Date.now, request = fetch}) {
  const { TASK72_CF_ACCOUNT: account, TASK72_R2_SUBSCRIPTION: subscription,
    TASK72_R2_RATE_PLAN: rate, TASK72_SUBSCRIPTION_READ_TOKEN: token } = env;
  check(env.TASK72_PERIOD_SYNC === "1" && /^[a-f0-9]{32}$/.test(account)
    && /^[a-f0-9]{32}$/.test(subscription) && identifier(rate) && token, "PERIOD_DISABLED");
  const response = await request("https://api.cloudflare.com/client/v4/accounts/"+account+"/subscriptions/"+subscription, {
    headers:{ Authorization:"Bearer "+token }, redirect:noFollow, cache:"no-store", signal:AbortSignal.timeout(8000)
  });
  check(response.ok && !response.redirected, "PERIOD_UNAVAILABLE");
  const raw = await response.arrayBuffer();
  const envelope = JSON.parse(new TextDecoder().decode(raw));
  const item = envelope.result;
  check(envelope.success === true && item?.id === subscription && item.rate_plan?.id === rate
    && ["Paid","Provisioned"].includes(item.state), "PERIOD_UNVERIFIED");
  const start = instant(item.current_period_start), end = instant(item.current_period_end), at = now();
  check(natural(at) && start <= at && at < end, "PERIOD_UNVERIFIED");
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",raw)),
    b => b.toString(16).padStart(2,"0")).join("");
  const id = "r2:"+subscription+":"+start;
  await db.prepare(`INSERT INTO task72_cycles(cycle_id,starts_at,ends_at,evidence_sha256,verified_at,valid_until)
    SELECT ?1,?2,?3,?4,?5,?3 WHERE NOT EXISTS(SELECT 1 FROM task72_cycles WHERE cycle_id=?1)`)
    .bind(id,start,end,hash,at).run();
  const row = await db.prepare("SELECT * FROM task72_cycles WHERE cycle_id=?").bind(id).first();
  check(row?.starts_at === start && row.ends_at === end && row.verified_at <= at && row.valid_until > at,
    "PERIOD_CONFLICT");
  return { start, end };
}
