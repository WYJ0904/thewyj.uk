import { connectPeer } from "./room-peer.js?release=20261221-aeris-v70-accounts";

const path = "/api/temporary/room/live";
const idPattern = /^[a-f0-9]{32}$/;
const now = () => Date.now();
const encoder = new TextEncoder();
const decoder = new TextDecoder();

// Each directory change invalidates both peer connections and unacknowledged
// writes. Re-encryption for different recipients always needs a user action.
export function liveTransport({ device, pgp, key, post, valid, rosterChanged, changed, message, closed, failure,
  control, chunk, reset, clipboard }) {
  let ws, epoch, roster, expires = Infinity, stun = [], last = 0, renewed = 0;
  let serial = Promise.resolve(), backlog = 0, sequence = 0;
  let initial, busy, timer, heartbeat, offline = true, stopped = false, retries = 0;
  let join, privacy, refreshing = false, probe;
  let networkDown=!navigator.onLine, lastChange=-Infinity;
  const strict=device.strict===true;
  const peers = new Map();
  // A roster change must not hide earlier relay use in this session.
  let usedRelay=false;
  function markRelay() {
    if (!usedRelay) { usedRelay=true; changed(); }
  }
  function allDirect() {
    return peers.size>0 && [...peers.values()].every(p=>p.direct);
  }
  const waiting = new Map();
  const seen = new Map();
  const abort = new AbortController();
  const self = device.member_id;
  const auth = { id:device.id, member_id:self, token:device.token, protocol:'openpgp-v1' };
  if (strict) auth.policy='direct-v1';
  const alive = () => !stopped && valid() && now()<expires;
  let lastRenewRequest=0, connectedAt=0;
  const online = () => alive() && !networkDown && !offline && ws?.readyState===1 && now()-last<35000;
  const check = expected => {
    if (!online() || expected!==epoch) throw new Error(failure);
  };
  function retire() {
    offline=true;
    for (const p of peers.values()) p.close();
    peers.clear();
    for (const ack of waiting.values()) ack.end(false);
    seen.clear();
    reset();
  }
  function stop() {
    if (stopped) return;
    stopped=true;
    abort.abort();
    clearTimeout(timer);
    clearTimeout(probe);
    clearInterval(heartbeat);
    retire();
    ws?.close(4001);
    initial?.reject(new Error(failure));
    initial=null;
    join=null;
  }
  function raw(data) {
    if (!alive() || ws?.readyState!==1 || ws.bufferedAmount>1024*1024) throw new Error(failure);
    ws.send(data);
  }
  function transmit(target, data, retry=false) {
    const peer=peers.get(target);
    if (!peer) throw new Error(failure);
    if (strict && (retry || !allDirect())) { changed(); throw Error(failure); }
    if (!retry && peer.send(data)) return;
    if (strict) { changed(); throw Error(failure); }
    markRelay();
    raw(data);
  }
  async function command(target, body, kind='control') {
    const stamp=epoch;
    check(stamp);
    const pair=new Map([[self,roster.get(self)],[target,roster.get(target)]]);
    const text=JSON.stringify(body);
    if (new TextEncoder().encode(text).length>4096) throw new Error(failure);
    const row=await pgp.seal({...device},key,pair,pgp.randomHex(16),text,undefined,kind+'-v1:'+target);
    check(stamp);
    const frame=JSON.stringify({...row,kind,to:target});
    if (kind==='signal') raw(frame);
    else transmit(target,frame);
  }
  function acknowledge(target,id) {
    return command(target,{ack:id});
  }
  async function incoming(m,from) {
    const sender=from || m.member_id;
    const peer=peers.get(sender);
    const stamp=epoch;
    if (!online() || !peer || m.epoch!==stamp || (from && m.to!==self) ||
        !['signal','data','clip','control'].includes(m.kind) || typeof m.message_id!=='string' || !idPattern.test(m.message_id) ||
        typeof m.ciphertext!=='string' || m.ciphertext.length>48000) return;
    const id=m.message_id;
    const identity=sender+':'+id;
    const duplicate=seen.get(identity);
    const delivery=m.kind==='data'||m.kind==='clip';
    if (duplicate && (!delivery || duplicate!==m.kind)) return;
    const purpose=m.kind==='data'?'text-v1':m.kind==='clip'?'clip-v1':m.kind+'-v1:'+self;
    const value=await pgp.open(device,key,roster,{...m,member_id:sender},purpose);
    check(stamp);
    // Only authenticated deliveries receive receipts, including retries.
    if (!from && m.kind!=='signal') markRelay();
    if (duplicate) return acknowledge(sender,id);
    if (seen.size>=32768) throw new Error(failure);
    if (delivery) {
      if(m.kind==='clip') await clipboard(sender,value);
      else message(sender,id,value);
      check(stamp);
      seen.set(identity,m.kind);
      await acknowledge(sender,id);
    } else {
      seen.set(identity,m.kind);
      const body=JSON.parse(value);
      if (m.kind==='signal') await peer.accept(body);
      else if (body.ack) {
        const ack=waiting.get(body.ack);
        if (ack?.targets.delete(sender) && !ack.targets.size) ack.end(true);
      } else await control(sender,body);
    }
  }
  async function directory(room) {
    const revision=sequence;
    if (!Array.isArray(room?.members) || room.members.length>8 || room.id!==device.id ||
        !Number.isSafeInteger(room.epoch) || room.epoch<=device.epoch ||
        !Number.isFinite(Date.parse(room.expires_at)) || Date.parse(room.expires_at)<=now()) throw Error(failure);
    if (room.policy!==(strict?'direct-v1':undefined) ||
        (strict && (privacy || room.privacy!==false || room.members.some(m=>m.privacy!==false)))) throw Error(failure);
    const next=await pgp.verifyRoster(device,room,roster);
    if (revision!==sequence || !alive()) return;
    const untrusted=[...next.values()].some(m=>!m.key);
    await rosterChanged(room,next,untrusted);
    if (revision!==sequence || !alive()) return;
    roster=next;
    epoch=device.epoch=room.epoch;
    expires=Date.parse(room.expires_at);
    offline=false;
    last=now();
    if (!connectedAt) connectedAt=last;
    if (!untrusted) for (const [remote,m] of roster) {
      if (remote===self) continue;
      const link=connectPeer({self,remote,strict,privacy:privacy || room.privacy!==false || roster.get(room.owner_id).privacy!==false || m.privacy!==false,stun,
        signal:body=>command(remote,body,'signal'),
        receive:data=>{ if (peers.get(remote)===link) enqueue(data,remote); },
        changed:()=>{ if (online()) changed(); },
      });
      peers.set(remote,link);
    }
    changed();
    initial?.resolve();
    initial=null;
  }
  function enqueue(data,from) {
    const source=ws;
    if (!alive() || backlog>=128) return source?.close(4008);
    if (!from) last=now();
    if (data instanceof ArrayBuffer) {
      if (strict && !from) return;
      if (data.byteLength<=88 || data.byteLength>16384) return;
      const header=decoder.decode(new Uint8Array(data,0,88));
      const sender=from || header.slice(0,32);
      if (online() && (!from || header.startsWith(self)) && peers.has(sender) &&
          parseInt(header.slice(32,48),16)===epoch && /^[0-9a-f]{88}$/.test(header)) {
        if (!from) markRelay();
        chunk(sender,header.slice(48,80),parseInt(header.slice(80),16),data.slice(88));
      }
      if (!from && source.readyState===1) source.send('+');
      return;
    }
    if (typeof data!=='string' || data.length>(from?49152:131072)) return;
    if (!from) source.send('+');
    if (data==='!') return;
    let m;
    try { m=JSON.parse(data); } catch { return; }
    if (!m || typeof m!=='object') return;
    if (!from && m.kind==='suspended') {
      sequence++;
      retire();
      changed('suspended');
      return;
    }
    const update=!from && m.kind==='roster';
    if (strict && !from && !update && m.kind!=='signal') return;
    if (update) { sequence++; retire(); }
    const rev=sequence;
    backlog++;
    serial=serial.then(async()=>{
      if (!alive() || source!==ws || rev!==sequence) return;
      if (update) await directory(m.room);
      else await incoming(m,from);
    }).catch(()=>{
      if (source!==ws || !alive() || rev!==sequence) return;
      if (update || seen.size>=32768) { stop(); closed(); }
      else if (online()) changed('invalid');
    }).finally(()=>{backlog--;});
  }
  async function dial(fields) {
    const result=await post(path,{...auth,...fields});
    if (!alive() || !result.ok || !result.ticket) throw new Error(failure);
    renewed=now();
    if (result.stun?.some(url=>typeof url!=='string' || !url.startsWith('stun:'))) throw new Error(failure);
    stun=result.stun || [];
    const url=new URL(path,location.origin);
    url.protocol=location.protocol==='https:'?'wss:':'ws:';
    const socket=ws=new WebSocket(url,'aeris.live.v1.'+device.id.slice(4,6));
    socket.binaryType='arraybuffer';
    const ready=new Promise((resolve,reject)=>{initial={resolve,reject}});
    const timeout=setTimeout(()=>{
      if (socket!==ws || !initial) return;
      initial.reject(new Error(failure));
      initial=null;
      ws=null;
      socket.close(4000);
    },10000);
    socket.onopen=()=>{ if (alive() && socket===ws) socket.send(result.ticket); else socket.close(); };
    socket.onmessage=e=>{ if (socket===ws && !stopped) enqueue(e.data); };
    socket.onclose=e=>{
      if (socket!==ws || stopped) return;
      if (connectedAt && now()-connectedAt>60000) retries=0;
      connectedAt=0;
      ws=null;
      sequence++;
      retire();
      if (initial) { initial.reject(new Error(failure)); initial=null; return; }
      if ([4001,4003,4008].includes(e.code) || !alive()) { stop(); closed(); return; }
      changed();
      reconnect();
    };
    try { await ready; } finally { clearTimeout(timeout); }
  }
  function reconnect() {
    if (!alive() || busy || timer || ws || networkDown || !navigator.onLine) return;
    if (retries>=4) { stop(); closed(); return; }
    timer=setTimeout(async()=>{
      timer=null;
      if (!alive() || busy || ws || networkDown || !navigator.onLine) return;
      busy=true;
      try {
        retries++;
        await dial({action:'resume'});
      } catch (e) {
        if (join && e.code==='member_invalid') {
          try { await dial(join); }
          catch (err) { if (err.status===403) {stop();closed();} }
        } else if (e.status===403 || e.status===401) {stop();closed();}
      } finally { busy=false; reconnect(); }
    },(retries===0 ? 120 : 500*2**retries)+Math.random()*200);
  }
  function pulse() {
    if (!alive()) return;
    if (!ws) return reconnect();
    if (networkDown || !navigator.onLine) return;
    if (offline || ws.readyState!==1) return;
    if (now()-last>=35000) { ws.close(4000); return; }
    if (now()-renewed>=60000 && !refreshing && now()-lastRenewRequest>=10000) {
      lastRenewRequest=now();
      refreshing=true;
      const current=ws;
      post(path,{...auth,action:'refresh'}).then(r=>{
        if (current!==ws) return;
        if (!r.renewed) current.close(4000);
        else renewed=now();
      }).catch(()=>current.close(4000)).finally(()=>{refreshing=false;});
    }
    if (now()-last>=8000 && ws.bufferedAmount<262144) raw('?');
  }
  function changeNetwork() {
    if (!ws) return reconnect();
    if (!online()) return pulse();
    if (now()-lastChange<1500) return;
    lastChange=now();
    // A half-open signalling socket can outlive the host recovery window.
    // Probe once on handover, never send room content to test connectivity.
    const current=ws, heard=last;
    const silent=()=>current===ws && current.readyState===1 && alive() && !networkDown && last===heard;
    clearTimeout(probe);
    // Let active transfers and ICE signalling prove liveness first. A heartbeat
    // must not compete with a burst of receipts in the same rate-limit window.
    probe=setTimeout(()=>{
      if (!silent() || current.bufferedAmount>=262144) return;
      raw('?');
      probe=setTimeout(()=>{if (silent()) current.close(4000);},3900);
    },1100);
    for (const p of peers.values()) p.restart();
  }
  async function start(fields) {
    privacy=fields.privacy!==false;
    join=fields.action==='join'?fields:null;
    // Privacy is a local constraint on resume, not part of the resume API.
    await dial(fields.action==='resume'?{action:'resume'}:fields);
    const options={signal:abort.signal};
    heartbeat=setInterval(pulse,10000);
    window.addEventListener('online',()=>{
      networkDown=false;
      changeNetwork();
      changed();
    },options);
    window.addEventListener('offline',()=>{
      networkDown=true;
      clearTimeout(timer);
      timer=null;
      clearTimeout(probe);
      changed();
    },options);
    window.addEventListener('pageshow',pulse,options);
    navigator.connection?.addEventListener('change',changeNetwork,options);
    document.addEventListener('visibilitychange',()=>{if (!document.hidden) pulse();},options);
  }
  async function send(row,kind='data') {
    check(row.epoch);
    await Promise.all([...peers.values()].map(p=>p.firstRoute));
    check(row.epoch);
    if (!peers.size || waiting.size>=16 || waiting.has(row.message_id)) throw Error(failure);
    const targets=new Set(peers.keys());
    return new Promise((resolve,reject)=>{
      let timer;
      function end(ok) {
        clearTimeout(timer);
        waiting.delete(row.message_id);
        if (ok) resolve(); else reject(Error(failure));
      }
      waiting.set(row.message_id,{targets,end});
      function deliver(retry) {
        try {
          check(row.epoch);
          for (const to of targets) transmit(to,JSON.stringify({...row,to,kind}),retry);
          timer=setTimeout(()=>strict || retry ? end(false) : deliver(true),retry?8000:3500);
        } catch { end(false); }
      }
      deliver(false);
    });
  }
  return {start,stop,send,command,online,
    direct:target=>Boolean(peers.get(target)?.direct),
    get route(){
      if (!online() || !peers.size) return 'waiting';
      const n=[...peers.values()].filter(p=>p.direct).length;
      if (strict) return n===peers.size?'direct':'blocked';
      return n===peers.size && !usedRelay?'direct':n?'mixed':'relay';
    },
    manage(fields){ check(epoch); raw(JSON.stringify({kind:'manage',...fields})); },
    async sendChunk(to,id,offset,bytes,stamp,signal) {
      check(stamp);
      const peer=peers.get(to);
      if (!peer) throw Error(failure);
      const deadline=now()+5000;
      while ((peer.direct?peer.buffered:ws.bufferedAmount)>262144) {
        if (now()>=deadline) throw Error(failure);
        if (peer.direct) await peer.drain();
        else await new Promise(r=>setTimeout(r,12));
        check(stamp);
        signal.throwIfAborted();
      }
      const data=new Uint8Array(88+bytes.length);
      const header=to+stamp.toString(16).padStart(16,'0')+id+offset.toString(16).padStart(8,'0');
      encoder.encodeInto(header,data);
      data.set(bytes,88);
      transmit(to,data.buffer);
    },
  };
}
