import {buildAccountMembershipState} from './task13-service.mjs';
import {baseCapacity} from './task71-storage.mjs';
import {check,natural} from './task69-pricing.mjs';

// The append-only inputs are captured by D1 with the mutation, not by Cron.
// A time-only boundary must be derivable from that sample's own grants and expiries.
export async function intervalEvidence(db,order,samples) {
  const intervals=[],encoder=new TextEncoder();
  const source=[];
  for(let offset=0;offset<samples.length;offset+=50){
    const page=samples.slice(offset,offset+50);
    const rows=await db.prepare(`SELECT r.*,o.subject,o.cycle_id FROM task72_interval_sources r
      JOIN task72_samples s ON s.seq=r.seq JOIN task72_orders o ON o.id=s.order_id
      WHERE r.seq IN (SELECT value FROM json_each(?)) ORDER BY r.seq`)
      .bind(JSON.stringify(page.map(x=>x.seq))).all();
    check(rows.results.length===page.length,'METER_GAP');
    for(const [i,row] of rows.results.entries()){
      const sample=page[i];
      check(row.seq===sample.seq&&row.subject===order.subject&&row.cycle_id===order.cycle_id&&
        row.protection===sample.protected,'METER_DRIFT');
      const occupied=JSON.parse(row.occupied),grants=JSON.parse(row.grants),overrides=JSON.parse(row.overrides);
      const rights=JSON.parse(row.rights).map(m=>({
        row:m,start:Date.parse(m.starts_at),end:m.is_lifetime?Number.MAX_SAFE_INTEGER:Date.parse(m.expires_at)
      }));
      const from=sample.observed_at,to=samples[offset+i+1]?.observed_at??order.ends_at;
      const times=new Set([from,to]);
      const boundary=n=>{
        check(natural(n),'METER_CLOCK');
        if(n>from&&n<to)times.add(n);
      };
      for(const [until,n] of occupied){boundary(until);check(natural(n),'METER_INVALID');}
      for(const [start,end,n] of grants){boundary(start);boundary(end);check(end>start&&natural(n),'METER_INVALID');}
      for(const {start,end} of rights){boundary(start);boundary(end);check(end>start,'METER_CLOCK');}
      const points=[...times].sort((a,b)=>a-b);
      let storedBytes=occupied.reduce((sum,[until,n])=>sum+(until>from?n:0),0);
      let otherGrants=grants.reduce((sum,[start,end,n])=>sum+(start<=from&&from<end?n:0),0);
      check(storedBytes===sample.stored_bytes&&otherGrants===sample.other_grants,'METER_DRIFT');
      const changes=new Map();
      function delta(at,used,extra){
        const prev=changes.get(at)||[0,0];
        changes.set(at,[prev[0]+used,prev[1]+extra]);
      }
      for(const [until,n] of occupied)delta(until,-n,0);
      for(const [start,end,n] of grants){delta(start,0,n);delta(end,0,-n);}
      for(let j=0;j+1<points.length;j++){
        const at=points[j];
        if(j&&changes.has(at)){
          const [u,g]=changes.get(at);storedBytes+=u;otherGrants+=g;
        }
        const active=rights.filter(r=>r.start<=at&&at<r.end).map(r=>r.row);
        const {memberships,entitlements,revoked_entitlements}=buildAccountMembershipState({id:order.subject},active,overrides);
        const rightsSet=new Set(memberships.flatMap(m=>m.entitlements));
        const baseBytes=baseCapacity({plans:memberships.map(m=>m.plan_code),
          entitlements:entitlements.filter(x=>rightsSet.has(x)),revoked:revoked_entitlements},!!row.staff);
        intervals.push({seq:sample.seq,startsAt:at,endsAt:points[j+1],storedBytes,otherGrants,baseBytes,expiryEvidence:j>0});
      }
      source.push([row.seq,row.staff,row.rights,row.overrides,row.occupied,row.grants,row.protection]);
    }
  }
  const bytes=encoder.encode(JSON.stringify(source));
  const sourceSha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  return {orderId:order.id,subject:order.subject,cycleId:order.cycle_id,complete:true,sourceSha256,intervals};
}
