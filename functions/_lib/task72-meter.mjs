import { check, natural } from './task69-pricing.mjs';

// Include only occupied bytes. A reservation is never consumption. Between
// mutations a trusted interval export supplies expiry and entitlement changes,
// which have no corresponding D1 write. Never interpolate across missing data.
export function integrateMeter(order,samples,intervals) {
  check(samples.length && samples[0].source==='activation' && Array.isArray(intervals),'METER_INCOMPLETE');
  let at=samples[0].observed_at, last=0, total=0n;
  check(at>=order.starts_at && at<order.ends_at,'METER_CLOCK');
  for (const sample of samples) {
    check(sample.order_id===order.id && natural(sample.seq) && sample.seq>last &&
      natural(sample.observed_at) && sample.observed_at>=at && sample.observed_at<order.ends_at,'METER_CLOCK');
    last=sample.seq;
    at=sample.observed_at;
  }
  at=samples[0].observed_at;
  let i=0;
  for (const part of intervals) {
    check(part.startsAt===at && natural(part.endsAt) && part.endsAt>at && part.endsAt<=order.ends_at,'METER_GAP');
    while(i+1<samples.length && samples[i+1].observed_at<=at) i++;
    const sample=samples[i];
    check(sample.seq===part.seq && (!samples[i+1] || samples[i+1].observed_at>=part.endsAt),'METER_GAP');
    check(natural(part.storedBytes) && natural(part.otherGrants) && (part.baseBytes===null || natural(part.baseBytes)),
      'METER_INVALID');
    if (at===sample.observed_at) {
      check(part.storedBytes===sample.stored_bytes && part.otherGrants===sample.other_grants,'METER_DRIFT');
    } else {
      // Only an independently verified expiry or base entitlement change may
      // alter a segment without another inventory write.
      check(part.storedBytes<=sample.stored_bytes && part.expiryEvidence===true,'METER_UNVERIFIED');
    }
    const paid=part.baseBytes===null?0:Math.max(0,part.storedBytes-part.baseBytes-part.otherGrants);
    check(paid<=order.bytes,'METER_OUT_OF_RANGE');
    total+=BigInt(paid)*BigInt(part.endsAt-at);
    at=part.endsAt;
  }
  check(at===order.ends_at,'METER_GAP');
  return String(total);
}

export async function sealMeter({db,env,now=Date.now,verifiedIntervals},id) {
  check(env.TASK72_METERING==='1' && typeof verifiedIntervals==='function','METER_UNVERIFIED');
  const order=await db.prepare("SELECT * FROM task72_orders WHERE id=? AND state='metering'").bind(id).first();
  check(order && order.ends_at<=now(),'METER_OPEN');
  const samples=[];
  let after=0;
  for (;;) {
    const page=await db.prepare('SELECT * FROM task72_samples WHERE order_id=? AND seq>? ORDER BY seq LIMIT 500')
      .bind(id,after).all();
    samples.push(...page.results);
    if (page.results.length<500) break;
    after=samples.at(-1).seq;
  }
  const proof=await verifiedIntervals(structuredClone(order),structuredClone(samples));
  check(proof?.orderId===id && proof.subject===order.subject && proof.cycleId===order.cycle_id
    && proof.complete===true && /^[a-f0-9]{64}$/.test(proof.sourceSha256),'METER_UNVERIFIED');
  const byteMs=integrateMeter(order,samples,proof.intervals);
  const bytes=new TextEncoder().encode(JSON.stringify({order,samples,proof,byteMs}));
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  await db.prepare(`INSERT INTO task72_measurements(order_id,byte_ms,evidence_sha256,verified_at)
    SELECT ?1,?2,?3,?4 WHERE (SELECT max(seq) FROM task72_samples WHERE order_id=?1)=?5
    AND EXISTS(SELECT 1 FROM task72_orders WHERE id=?1 AND state='metering')
    ON CONFLICT DO NOTHING`).bind(id,byteMs,hash,now(),samples.at(-1).seq).run();
  const stored=await db.prepare('SELECT * FROM task72_measurements WHERE order_id=?').bind(id).first();
  check(stored?.byte_ms===byteMs && stored.evidence_sha256===hash,'METER_CONFLICT');
  return stored;
}
