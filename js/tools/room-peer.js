// The lower device ID is the only offerer, including ICE restarts. No
// SDP or candidate is applied before the room verifies its signed envelope.
const directTypes = new Set(['host','srflx','prflx']);
function directCandidate(candidate) {
  // Parse the exact candidate passed to ICE, never a peer-supplied type field.
  return typeof candidate==='string' && !/[\r\n]/.test(candidate) &&
    directTypes.has(new RTCIceCandidate({candidate,sdpMid:'0'}).type);
}
function directSdp(sdp) {
  return sdp.split(/[\r\n]+/).every(line=>!/^\s*a\s*:\s*candidate/i.test(line) ||
    (line.startsWith('a=candidate:') && directCandidate(line.slice(2))));
}

export function connectPeer({ self, remote, privacy, strict=false, stun, signal, receive, changed }) {
  let pc, channel, deadline, grace, batchTimer;
  let round = 0, attempts = 0, closed = false, direct = false, candidates = [], pending = [];
  let outgoing = Promise.resolve();
  let negotiated;
  const firstRoute = new Promise(resolve=>{negotiated=resolve});
  const fallback=setTimeout(negotiated,2400);
  function settled() {clearTimeout(fallback);negotiated();}
  const offerer = self < remote;
  function route(value) {
    if (direct === value) return;
    direct = value;
    changed();
  }
  function close() {
    if (closed) return;
    closed = true;
    settled();
    clearTimeout(deadline);
    clearTimeout(grace);
    clearTimeout(batchTimer);
    channel?.close();
    pc?.close();
    route(false);
  }
  function emit(fields) {
    const message = { ...fields, round };
    outgoing = outgoing.then(() => !closed && signal(message)).catch(close);
    return outgoing;
  }
  function timeout() {
    clearTimeout(deadline);
    deadline = setTimeout(close, 7000);
  }
  function verifiedPath() {
    if (!strict) return true;
    try {
      const ice=pc.sctp?.transport?.iceTransport;
      const pair=ice?.getSelectedCandidatePair?.();
      return channel.readyState==='open' && pc.signalingState==='stable' &&
        ['connected','completed'].includes(pc.iceConnectionState) && ['connected','completed'].includes(ice?.state) &&
        directTypes.has(pair?.local?.type) && directTypes.has(pair?.remote?.type);
    } catch { return false; } // Missing or unavailable path evidence blocks delivery.
  }
  function ready() {
    if (closed || channel.readyState !== 'open' || !['connected','completed'].includes(pc.iceConnectionState)) return;
    if (strict) {
      const ice=pc.sctp?.transport?.iceTransport;
      if (ice) ice.onselectedcandidatepairchange=ready;
      if (!verifiedPath()) return route(false);
    }
    clearTimeout(deadline);
    clearTimeout(grace);
    settled();
    route(true);
  }
  async function offer() {
    if (closed || !offerer || pc.signalingState !== 'stable') return;
    if (round && ++attempts > 2) return close();
    if (strict) route(false);
    round++;
    timeout();
    if (round > 1) pc.restartIce?.();
    await pc.setLocalDescription(await pc.createOffer({iceRestart:round>1}));
    await emit({sdp:pc.localDescription.sdp,type:'offer'});
  }
  function restart() {
    if (closed || !round) return;
    route(false);
    clearTimeout(grace);
    timeout();
    if (offerer) offer().catch(close);
    else void emit({type:'restart'});
  }
  async function accept(msg) {
    if (closed || !Number.isSafeInteger(msg.round) || msg.round < round || msg.round > 3) return;
    try {
      if (msg.type==='restart' && offerer && msg.round===round) return await offer();
      if (msg.type==='ice') {
        if (msg.round!==round || !Array.isArray(msg.list) || msg.list.length>8) return;
        for (const candidate of msg.list) {
          if (typeof candidate.candidate!=='string' || candidate.candidate.length>512) continue;
          if (strict && !directCandidate(candidate.candidate)) return close();
          if (!pc.remoteDescription || pc.signalingState==='have-local-offer') {
            if (pending.length<32) pending.push(candidate);
          } else await pc.addIceCandidate(candidate);
        }
        return;
      }
      if (typeof msg.sdp!=='string' || msg.sdp.length>3800) return;
      if (strict && !directSdp(msg.sdp)) return close();
      if (msg.type==='offer' && !offerer && msg.round===round+1 && pc.signalingState==='stable') {
        if (strict) route(false);
        round=msg.round;
        timeout();
        await pc.setRemoteDescription({type:'offer',sdp:msg.sdp});
        await pc.setLocalDescription(await pc.createAnswer());
        await emit({type:'answer',sdp:pc.localDescription.sdp});
      } else if (msg.type==='answer' && offerer && msg.round===round && pc.signalingState==='have-local-offer') {
        await pc.setRemoteDescription({type:'answer',sdp:msg.sdp});
      } else return;
      for (const candidate of pending.splice(0)) await pc.addIceCandidate(candidate);
      ready();
    } catch { close(); }
  }
  const link = {
    close, restart, accept, firstRoute,
    get direct() { return direct && !closed && verifiedPath(); },
    get buffered() { return this.direct ? channel.bufferedAmount : 0; },
    drain() {
      return new Promise(resolve=>{
        const done=()=>{
          clearTimeout(timeout);
          channel.removeEventListener('bufferedamountlow',done);
          resolve();
        };
        const timeout=setTimeout(done,80);
        channel.addEventListener('bufferedamountlow',done,{once:true});
        if (channel.bufferedAmount<=channel.bufferedAmountLowThreshold) done();
      });
    },
    send(data) {
      if (!this.direct || channel.readyState!=='open') return false;
      try { channel.send(data); return true; }
      catch { close(); return false; }
    },
  };
  if (privacy || typeof RTCPeerConnection!=='function') { close(); return link; }
  try {
    pc = new RTCPeerConnection({iceServers:stun.length ? [{urls:stun}] : []});
    channel = pc.createDataChannel('aeris.live.v1',{negotiated:true,id:0,ordered:true});
    channel.binaryType='arraybuffer';
    channel.bufferedAmountLowThreshold=128*1024;
    channel.onmessage=e=>{ if (!closed && (!strict || link.direct)) receive(e.data); };
    channel.onopen=ready;
    channel.onerror=channel.onclose=close;
    pc.onicecandidate=({candidate})=>{
      if (closed || !candidate || candidates.length>=32) return;
      if (strict && !directTypes.has(candidate.type)) return close();
      candidates.push(candidate.toJSON());
      // Bound the first batch delay even when STUN candidates keep arriving.
      if (!batchTimer) batchTimer=setTimeout(()=>{
        batchTimer=null;
        while(candidates.length) void emit({type:'ice',list:candidates.splice(0,4)});
      },10);
    };
    pc.oniceconnectionstatechange=()=>{
      if (closed) return;
      if (['connected','completed'].includes(pc.iceConnectionState)) return ready();
      route(false);
      if (['failed','disconnected'].includes(pc.iceConnectionState)) {
        clearTimeout(grace);
        grace=setTimeout(restart,pc.iceConnectionState==='failed'?100:1800);
      }
    };
    timeout();
    if (offerer) offer().catch(close);
  } catch { close(); }
  return link;
}
