// The lower device ID is the only offerer, including ICE restarts. No
// SDP or candidate is applied before the room verifies its signed envelope.
export function connectPeer({ self, remote, privacy, stun, signal, receive, changed }) {
  let pc, channel, deadline, grace, batchTimer;
  let round = 0, attempts = 0, closed = false, direct = false, candidates = [], pending = [];
  let outgoing = Promise.resolve();
  const offerer = self < remote;
  function route(value) {
    if (direct === value) return;
    direct = value;
    changed();
  }
  function close() {
    if (closed) return;
    closed = true;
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
  function ready() {
    if (closed || channel.readyState !== 'open' || !['connected','completed'].includes(pc.iceConnectionState)) return;
    clearTimeout(deadline);
    clearTimeout(grace);
    route(true);
  }
  async function offer() {
    if (closed || !offerer || pc.signalingState !== 'stable') return;
    if (round && ++attempts > 2) return close();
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
          if (!pc.remoteDescription || pc.signalingState==='have-local-offer') {
            if (pending.length<32) pending.push(candidate);
          } else await pc.addIceCandidate(candidate);
        }
        return;
      }
      if (typeof msg.sdp!=='string' || msg.sdp.length>3800) return;
      if (msg.type==='offer' && !offerer && msg.round===round+1 && pc.signalingState==='stable') {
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
    close, restart, accept,
    get direct() { return direct && !closed; },
    get buffered() { return this.direct ? channel.bufferedAmount : 0; },
    send(data) {
      if (!this.direct || channel.readyState!=='open') return false;
      try { channel.send(data); return true; }
      catch { close(); return false; }
    },
  };
  if (privacy || typeof RTCPeerConnection!=='function') { closed=true; return link; }
  try {
    pc = new RTCPeerConnection({iceServers:stun.length ? [{urls:stun}] : []});
    channel = pc.createDataChannel('aeris.live.v1',{negotiated:true,id:0,ordered:true});
    channel.binaryType='arraybuffer';
    channel.onmessage=e=>{ if (!closed) receive(e.data); };
    channel.onopen=ready;
    channel.onerror=channel.onclose=close;
    pc.onicecandidate=({candidate})=>{
      if (closed || !candidate || candidates.length>=32) return;
      candidates.push(candidate.toJSON());
      clearTimeout(batchTimer);
      batchTimer=setTimeout(()=>{
        while(candidates.length) void emit({type:'ice',list:candidates.splice(0,4)});
      },30);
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
