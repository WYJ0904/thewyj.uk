// Non-hibernating WebSockets. Lost isolate = lost room. No offline delivery.
import { encryptedRecipients } from '../functions/_lib/task38-envelope.mjs';
import { verifyTemporaryPassword, hashTemporaryPassword } from '../functions/_lib/task14-crypto.mjs';
import { randomToken } from '../functions/_lib/task14-model.mjs';

function requireLive(ok, code = 'room_input_invalid') {
  if (!ok) throw new Error(code);
}
// Guest hosts retain their original guest-session binding on every takeover.
const matches = (current, supplied) => current && current.token === supplied.token &&
  current.account === supplied.account && (!current.trial || current.trial === supplied.trial);
const id32 = /^[a-f0-9]{32}$/;
const token64 = /^[a-f0-9]{64}$/;
const encode = new TextEncoder();
const decode = new TextDecoder();
const ownerGrace = 20000;
const maxAge = 45000;
const maxFlight = 1024 * 1024;
const publicMember = ({ member_id, name, public_key, proof, privacy }) =>
  ({ member_id, name, public_key, proof, privacy, last_seen: new Date().toISOString() });

export class LiveRooms {
  constructor(_ctx, env) {
    this.env = env;
    this.rooms = new Map();
    this.tickets = new Map();
    this.sockets = new Map();
    this.waiting = new Set();
  }

  // Only reachable through the private Pages binding. Pass no cookies, URL
  // parameters or request headers from the public edge.
  async fetch(request) {
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      if (this.waiting.size >= 16) return new Response(null, {status:429});
      const [client, server] = Object.values(new WebSocketPair());
      server.binaryType = 'arraybuffer';
      server.accept();
      this.listen(server);
      return new Response(null, { status:101, webSocket:client,
        headers: {'Sec-WebSocket-Protocol': request.headers.get('Sec-WebSocket-Protocol')} });
    }
    try {
      const input = await request.json();
      const room = this.rooms.get(input.id);
      if (input.create) {
        input.create.hash = await hashTemporaryPassword(input.password, this.env.WYJ_TASK14_TEMPORARY_SECRET);
      } else if (!input.resume) {
        requireLive(room && room.invite && room.invite === input.invite, 'invite_invalid');
        requireLive(await verifyTemporaryPassword(input.password, room.hash, this.env.WYJ_TASK14_TEMPORARY_SECRET), 'share_password_invalid');
        requireLive(room === this.rooms.get(input.id), 'room_closed');
      }
      const result = this.reserve(input);
      this.schedule();
      return Response.json(result);
    } catch (error) {
      const code = ['room_closed','invite_invalid','room_busy','member_invalid','share_password_invalid'].includes(error.message)
        ? error.message : 'room_input_invalid';
      return Response.json({code}, {status:code==='room_busy'?429:403});
    }
  }

  schedule() {
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.tick(Date.now());
      if (this.tickets.size || this.sockets.size) this.schedule();
    }, 2000);
  }

  tick(now) {
    for (const [ticket, item] of this.tickets) if (now >= item.until) this.tickets.delete(ticket);
    for (const room of this.rooms.values()) if (now >= room.until || now >= room.pausedUntil) this.destroy(room);
    for (const [socket, p] of this.sockets) {
      if (now - p.last > maxAge || now >= p.lease || (p.flight.length && now - p.flight[0].time >= 8000)) {
        this.detach(socket, 4000);
      }
    }
  }

  reserve({id, member, invite, create, resume}) {
    this.tick(Date.now());
    const room = this.rooms.get(id);
    requireLive(!member.policy || (member.policy==='direct-v1' && (resume || member.privacy===false)));
    requireLive(this.tickets.size < 32, 'room_busy');
    if (create) {
      requireLive(!room && this.rooms.size < 32, 'room_busy');
      const active = [...this.rooms.values(), ...[...this.tickets.values()].map(t=>t.create).filter(Boolean)];
      requireLive(!active.some(r=>r.id === id), 'room_busy');
      if (create.sponsor) requireLive(active.filter(r=>r.sponsor===create.sponsor).length < 4,'room_busy');
    } else {
      requireLive(room, 'room_closed');
      requireLive(room.policy===member.policy);
      const recovering = room.pausedUntil && member.member_id===room.owner_id;
      requireLive(!room.pausedUntil || (recovering && resume==='resume') ||
        (!recovering && resume==='refresh'), 'room_busy');
      const existing = recovering ? room.ownerSlot : room.members.get(member.member_id);
      if (resume) {
        requireLive(matches(existing?.member, member), 'member_invalid');
        if (resume === 'refresh') {
          existing.lease = Date.now()+120000;
          return { renewed:true };
        }
      } else {
        requireLive(room.invite && room.invite === invite, 'invite_invalid');
        requireLive(!existing && room.members.size < 8, 'room_busy');
      }
    }
    // Reissuing a ticket must not leave a second takeover capability alive.
    for (const [key,t] of this.tickets) {
      if (t.id===id && t.member.member_id===member.member_id) this.tickets.delete(key);
    }
    const ticket = randomToken(32);
    this.tickets.set(ticket, { id, member, invite, create, resume, until: Date.now()+10000 });
    return {ticket};
  }

  listen(socket) {
    this.waiting.add(socket);
    const timeout = setTimeout(()=>this.detach(socket,4003), 5000);
    socket.addEventListener('message', event => {
      try {
        if (this.waiting.delete(socket)) {
          clearTimeout(timeout);
          this.attach(socket,event.data);
          this.schedule();
        } else this.receive(socket,event.data);
      } catch { this.detach(socket,4003); }
    });
    const end = event => {
      clearTimeout(timeout);
      this.detach(socket,[1000,4001,4003,4008].includes(event.code) ? 4001 : 4000);
    };
    socket.addEventListener('close', end);
    socket.addEventListener('error', end);
  }

  attach(socket,ticket) {
    const slot = this.tickets.get(ticket);
    this.tickets.delete(ticket);
    requireLive(slot && slot.until > Date.now());
    const {id, create, invite, resume} = slot;
    let {member} = slot;
    let room = this.rooms.get(id);
    if (create) {
      requireLive(!room && this.rooms.size < 32 && Date.parse(create.expires_at)>Date.now());
      // A fresh generation also separates packets across process restarts.
      const generation = crypto.getRandomValues(new Uint32Array(2));
      room = {...create, policy:member.policy, privacy:member.privacy, owner_id:member.member_id, until:Date.parse(create.expires_at),
        epoch:generation[0]*65536+(generation[1]&65535)+1, members:new Map(), clear:0};
      this.rooms.set(id, room);
    } else {
      requireLive(room && room.until > Date.now() && room.policy===member.policy);
      const recovering = room.pausedUntil && member.member_id===room.owner_id;
      requireLive(!room.pausedUntil || (recovering && resume && Date.now()<room.pausedUntil));
      const prior = recovering ? room.ownerSlot : room.members.get(member.member_id);
      if (resume) {
        requireLive(matches(prior?.member, member));
        if (recovering) {
          delete room.ownerSlot;
          delete room.pausedUntil;
        } else {
          this.sockets.delete(prior.socket);
          prior.socket.close(4001);
        }
        member = prior.member;
      } else {
        requireLive(room.invite && room.invite===invite && !prior && room.members.size < 8);
        requireLive(![...room.members.values()].some(p=>p.member.fingerprint===member.fingerprint));
      }
    }
    const now = Date.now();
    const p = {member,socket,room,last:now,lease:now+120000,window:now,frames:0,commands:0,flight:[],bytes:0};
    this.sockets.set(socket,p);
    room.members.set(member.member_id,p);
    this.broadcast(room);
  }

  transmit(p,data) {
    const size = typeof data === 'string' ? data.length*2 : data.byteLength;
    if (p.bytes + size > maxFlight || p.flight.length >= 128) return this.detach(p.socket,4008);
    try {
      p.socket.send(data);
      // Only byte counts and deadlines survive send. Never retain the frame.
      p.bytes += size;
      p.flight.push({size,time:Date.now()});
    } catch { this.detach(p.socket,4000); }
  }

  broadcast(room) {
    const {id,title,owner_id,expires_at,max_messages,secure,files,clear,limit} = room;
    const epoch = ++room.epoch;
    const data = JSON.stringify({kind:'roster',room:{id,title,owner_id,expires_at,max_messages,
      secure,files,clear,limit,policy:room.policy,privacy:room.privacy,epoch,invite_active:Boolean(room.invite),
      members:[...room.members.values()].map(p=>publicMember(p.member))}});
    for (const target of room.members.values()) {
      if (room.epoch!==epoch) break;
      this.transmit(target,data);
    }
  }

  destroy(room) {
    this.rooms.delete(room.id);
    for (const [key,t] of this.tickets) if (t.id===room.id) this.tickets.delete(key);
    for (const p of room.members.values()) {
      this.sockets.delete(p.socket);
      p.socket.close(4001);
    }
    room.members.clear();
  }

  detach(socket,code=4001) {
    this.waiting.delete(socket);
    const p = this.sockets.get(socket);
    if (p) {
      this.sockets.delete(socket);
      const {room,member} = p;
      room.members.delete(member.member_id);
      for (const [key,t] of this.tickets) {
        if (t.id===room.id && t.member.member_id===member.member_id) this.tickets.delete(key);
      }
      if (member.member_id===room.owner_id) {
        // Only an unexpected loss with other participants still online is
        // recoverable. Keep no socket, payload, counters or queued messages.
        const now=Date.now();
        if (code===4000 && room.recovery && room.members.size && p.lease>now && room.until>now) {
          room.pausedUntil=Math.min(room.until,p.lease,now+ownerGrace);
          room.ownerSlot={member};
          room.epoch++;
          for (const [key,t] of this.tickets) if (t.id===room.id) this.tickets.delete(key);
          for (const target of room.members.values()) this.transmit(target,'{"kind":"suspended"}');
        } else this.destroy(room);
      } else if (room.pausedUntil) {
        if (!room.members.size) this.destroy(room);
      } else this.broadcast(room);
    }
    if (socket.readyState === undefined || socket.readyState < 2) socket.close(code);
  }

  manage(p,m) {
    const {room,member,socket} = p;
    if (m.action==='leave') return this.detach(socket);
    if (member.member_id!==room.owner_id) return;
    if (['invite','revoke','remove'].includes(m.action)) {
      for (const [key,t] of this.tickets) if (t.id===room.id && !t.resume) this.tickets.delete(key);
    }
    switch (m.action) {
      case 'close': return this.destroy(room);
      case 'clear': room.clear++; break;
      case 'secure': requireLive(typeof m.secure==='boolean'); room.secure=m.secure; break;
      case 'revoke': room.invite=''; break;
      case 'invite': requireLive(typeof m.invite==='string' && token64.test(m.invite)); room.invite=m.invite; break;
      case 'remove': {
        const victim = room.members.get(m.target);
        requireLive(victim && victim!==p);
        room.invite='';
        return this.detach(victim.socket);
      }
      default: throw Error();
    }
    this.broadcast(room);
  }

  receive(socket,data) {
    const p = this.sockets.get(socket);
    const now = Date.now();
    requireLive(p && p.room.until > now && p.lease > now);
    const {room,member} = p;
    if (now-p.window>=1000) { p.frames=0; p.commands=0; p.window=now; }
    requireLive(++p.frames <= 4096);
    p.last=now;
    if (data==='+') {
      requireLive(p.flight.length);
      p.bytes -= p.flight.shift().size;
      return;
    }
    if (data==='?') { requireLive(++p.commands<=16); return this.transmit(p,'!'); }
    if (room.pausedUntil) {
      if (typeof data==='string' && data.length<=128) {
        const m=JSON.parse(data);
        if (m.kind==='manage' && m.action==='leave') this.detach(socket);
      }
      return;
    }
    if (data instanceof ArrayBuffer) {
      requireLive(!room.policy && room.files && data.byteLength>88 && data.byteLength<=16384);
      const header = decode.decode(data.slice(0,88));
      requireLive(/^[a-f0-9]{88}$/.test(header));
      const target = room.members.get(header.slice(0,32));
      if (!target || target===p || parseInt(header.slice(32,48),16)!==room.epoch) return;
      new Uint8Array(data).set(encode.encode(member.member_id));
      return this.transmit(target,data);
    }
    requireLive(typeof data==='string' && data.length<=49152 && ++p.commands<=64);
    const m = JSON.parse(data);
    if (m.kind==='manage') return this.manage(p,m);
    requireLive(!room.policy || m.kind==='signal');
    const target = room.members.get(m.to);
    if (!target || target===p || m.epoch!==room.epoch) return;
    if (m.kind==='signal' && (room.privacy || member.privacy || target.member.privacy)) return;
    requireLive(['data','clip','signal','control'].includes(m.kind) && typeof m.message_id==='string' && id32.test(m.message_id));
    const recipients = encryptedRecipients(m.ciphertext);
    const expected = m.kind==='data' || m.kind==='clip' ? [...room.members.values()] : [p,target];
    requireLive(recipients.size===expected.length && expected.every(t=>recipients.has(t.member.fingerprint)));
    this.transmit(target,JSON.stringify({kind:m.kind,member_id:member.member_id,
      epoch:room.epoch,message_id:m.message_id,ciphertext:m.ciphertext}));
  }
}

// No public Worker endpoint. Pages accesses only the private namespace.
export default {fetch(){return new Response(null,{status:404});}};
