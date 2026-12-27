// File-v1 stays byte-compatible. A signed descriptor is an offer from an
// online sender. The receiver grants one bounded window at a time.
const frameBytes=16384-88;
// A local 128 MiB run spent most direct time waiting between pulls. Let
// the SCTP low-water event pace larger windows. Relay credit stays small.
const relayFrames=24;
const directFrames=96;
const maxLocal=500*1024*1024;
const small=8*1024*1024;
const idPattern=/^[0-9a-f]{32}$/;

// Large ciphertext lives only on the endpoint. Opaque scratch names are
// independent of the original filename, room ID, and member identity.
async function scratch(size, signal, unavailable, expires) {
  if (size<=small) {
    let chunks=[];
    return {
      async write(bytes){chunks.push(bytes);},
      async finish(){const blob=new Blob(chunks);chunks=[];return blob;},
      async dispose(){chunks=[];},
    };
  }
  const root=await navigator.storage?.getDirectory?.();
  if (!root) throw Error(unavailable);
  const dir=await root.getDirectoryHandle('aeris-live-cipher-v1',{create:true});
  // A crashed tab cannot run dispose. Only reap expired files in this
  // dedicated directory, never another live tab's in-progress transfer.
  let scanned=0;
  for await (const old of dir.keys()) {
    if (++scanned>128) break;
    if (/^\d{13}-[0-9a-f-]{36}$/.test(old) && Number(old.slice(0,13))<=Date.now()) {
      await dir.removeEntry(old).catch(e=>{if(e.name!=='NotFoundError') throw e;});
    }
  }
  const name=Date.parse(expires)+'-'+crypto.randomUUID();
  const handle=await dir.getFileHandle(name,{create:true});
  let writer;
  const dispose=async()=>{
    if (writer) { await writer.abort().catch(()=>{});writer=null; }
    await dir.removeEntry(name).catch(e=>{if(e.name!=='NotFoundError') throw e;});
  };
  try {
    writer=await handle.createWritable();
    signal.throwIfAborted();
    return {
      write:bytes=>writer.write(bytes),
      async finish(){await writer.close();writer=null;return handle.getFile();},
      dispose,
    };
  } catch(error){ await dispose(); throw error; }
}

export function liveFiles(s, {remember, transfers, ui, valid, warn}) {
  const jobs=new Map(), offers=new Map(), downloads=new Map(), serving=new Set();
  let working=false;
  const {device,pgp,live,key}=s;
  const error=()=>new Error(ui('roomClient.unavailable'));
  const notify=()=>transfers([...jobs.values()].map(({id,name,phase,retry,progress})=>({id,name,phase,retry,progress})));
  function dispose(store) {
    if (store) void store.dispose().catch(()=>warn(ui('roomClient.cleanup')));
  }
  function check(epoch,signal) {
    signal.throwIfAborted();
    if (!valid() || !live.online() || device.epoch!==epoch || !s.room.files || s.untrusted) throw error();
  }
  function drop(id) {
    const job=jobs.get(id);
    job?.controller?.abort();
    jobs.delete(id);
    const offer=offers.get(id);
    offer?.controller.abort();
    dispose(offer?.store);
    offers.delete(id);
    const download=downloads.get(id);
    download?.controller.abort();
    downloads.delete(id);
  }
  function reset() {
    for (const id of new Set([...jobs.keys(),...offers.keys(),...downloads.keys()])) drop(id);
    notify();
  }
  async function prepare(job) {
    const {id,epoch,file,thumb,caption}=job;
    const controller=job.controller ??= new AbortController();
    const {signal}=controller;
    check(epoch,signal);
    let offer=offers.get(id);
    if (!offer) {
      job.phase=ui('roomClient.encrypt');
      notify();
      const store=await scratch(file.size+1048576,signal,ui('roomClient.large'),s.room.expires_at);
      try {
        const sealed=await pgp.sealFile({...device},key,s.roster,id,file,caption,thumb,signal,store);
        check(epoch,signal);
        offer={...sealed,store,controller,epoch};
        offers.set(id,offer);
      } catch(e) {
        dispose(store);
        throw e;
      }
    }
    // A peer may already have the signed descriptor even if its receipt
    // was lost. Retain the matching ciphertext until cancellation or expiry.
    job.phase=ui('roomClient.send');
    notify();
    await live.send(offer.row);
    check(epoch,signal);
    remember({message_id:id,member_id:device.member_id,name:s.roster.get(device.member_id).name,
      created_at:new Date().toISOString(),epoch,status:'saved',file:offer.info,text:caption});
    jobs.delete(id);
  }
  function pump() {
    const job=[...jobs.values()].find(j=>!j.retry);
    if (working || !job) return;
    working=true;
    prepare(job).catch(e=>{
      if (!jobs.has(job.id)) return;
      job.retry=true;
      job.phase=e.message || ui('roomClient.failed');
    }).finally(()=>{working=false;notify();pump();});
  }
  function queueFiles(files,caption) {
    if (!s.room.files || !files.length || files.length+jobs.size>10) throw Error(ui('roomClient.max'));
    let bytes=0;
    for (const {blob} of offers.values()) bytes+=blob.size;
    for (const {id,file} of jobs.values()) if (!offers.has(id)) bytes+=file.size;
    for (const {file} of files) {
      bytes+=file.size;
      if (!file.size || file.size>s.room.limit || bytes>maxLocal) throw Error(ui('roomClient.limit'));
    }
    for (const {file,thumb} of files) {
      const id=pgp.randomHex(16);
      jobs.set(id,{id,epoch:device.epoch,name:file.name,file,thumb,caption,phase:ui('roomClient.queued')});
    }
    notify();
    pump();
  }

  // Refuse arbitrary seeks and overlapping windows from a single requester.
  async function control(peer,{pull,offset,count}) {
    if (typeof pull!=='string' || !idPattern.test(pull)) return;
    const source=offers.get(pull);
    const token=peer+pull;
    if (!source || serving.has(token) || serving.size>=4 || !Number.isSafeInteger(offset) ||
        offset<0 || offset%frameBytes!==0 || ![relayFrames,directFrames].includes(count) || offset>=source.blob.size) return;
    const {epoch,blob,controller:{signal}}=source;
    serving.add(token);
    try {
      check(epoch,signal);
      if(count===directFrames && !live.direct(peer)) return;
      const bytes=new Uint8Array(await blob.slice(offset,offset+frameBytes*count).arrayBuffer());
      for (let i=0;i<bytes.length;i+=frameBytes) {
        check(epoch,signal);
        if (count===directFrames && !live.direct(peer)) return;
        await live.sendChunk(peer,pull,offset+i,bytes.subarray(i,i+frameBytes),epoch,signal);
      }
    } finally { serving.delete(token); }
  }
  function chunk(peer,id,offset,data) {
    const job=downloads.get(id);
    const w=job?.window;
    if (!w || job.sender!==peer || offset<w.start || offset>=w.end ||
        (offset-w.start)%frameBytes || data.byteLength!==Math.min(frameBytes,w.end-offset)) return;
    const n=(offset-w.start)/frameBytes;
    if (w.parts[n]) return;
    w.parts[n]=data;
    if (++w.count===w.parts.length) w.done();
    else w.lastProgress=performance.now();
  }
  function request(job,start,end,count) {
    const {id,sender,controller:{signal}}=job;
    return new Promise((resolve,reject)=>{
      const fail=()=>finish(error());
      // Six seconds of silence still retries. Only a new, valid frame extends
      // the wait, and a single window cannot hold the receiver indefinitely.
      const opened=performance.now();
      const w=job.window={start,end,parts:new Array(Math.ceil((end-start)/frameBytes)),count:0,done:()=>finish(),lastProgress:opened};
      let timer=setTimeout(checkIdle,6000);
      function checkIdle() {
        const remaining=Math.min(opened+18000,w.lastProgress+6000)-performance.now();
        if (remaining<=0) fail();
        else timer=setTimeout(checkIdle,Math.ceil(remaining));
      }
      function finish(err) {
        if (job.window!==w) return;
        job.window=null;
        clearTimeout(timer);
        signal.removeEventListener('abort',fail);
        if (err) reject(err); else resolve(w.parts);
      }
      signal.addEventListener('abort',fail,{once:true});
      live.command(sender,{pull:id,offset:start,count}).catch(fail);
    });
  }
  async function waitIfPaused(job) {
    if (!job.paused) return;
    const {signal}=job.controller;
    signal.throwIfAborted();
    await new Promise(resolve=>{
      job.resume=resolve;
      signal.addEventListener('abort',resolve,{once:true});
    });
    signal.removeEventListener('abort',job.resume);
    job.resume=null;
  }
  async function receive(job,info,progress) {
    const {epoch,controller:{signal}}=job;
    const store=await scratch(info.encrypted,signal,ui('roomClient.large'),s.room.expires_at);
    try {
      for (let offset=0;offset<info.encrypted;) {
        let parts,end;
        for (let attempt=0;attempt<3;attempt++) {
          await waitIfPaused(job);
          check(epoch,signal);
          // Keep a pause point for files that fit one large direct window.
          const count=attempt===0 && live.direct(job.sender) && info.encrypted>directFrames*frameBytes
            ? directFrames : relayFrames;
          end=Math.min(offset+count*frameBytes,info.encrypted);
          try { parts=await request(job,offset,end,count); break; }
          catch(e){ if (attempt===2 || signal.aborted) throw e; }
        }
        check(epoch,signal);
        await store.write(new Blob(parts));
        progress(ui('roomClient.download'),end/info.encrypted);
        offset=end;
      }
      await waitIfPaused(job);
      check(epoch,signal);
      const blob=await store.finish();
      return await decrypt(job,info,blob,progress);
    } finally { dispose(store); }
  }
  async function decrypt(job,info,blob,progress) {
    const {controller:{signal},epoch,sender}=job;
    check(epoch,signal);
    progress(ui('roomClient.decrypt'),1);
    const data=await pgp.openFile(key,s.roster.get(sender)?.key,info,blob,signal);
    check(epoch,signal);
    return data;
  }
  async function downloadFile(id,controller,progress) {
    const item=s.view.get(id);
    if (!item?.file || downloads.has(id) || downloads.size>=2) throw error();
    const job={id,controller,sender:item.member_id,epoch:item.epoch};
    check(job.epoch,controller.signal);
    downloads.set(id,job);
    try {
      const mine=offers.get(id);
      return mine ? await decrypt(job,item.file,mine.blob,progress) : await receive(job,item.file,progress);
    } finally {downloads.delete(id);}
  }
  return {queueFiles,downloadFile,chunk,control,reset,drop,
    pauseDownload(id,value) {
      const job=downloads.get(id);
      if (job) {job.paused=value;if(!value)job.resume?.();}
    },
    async controlUpload(id,cancel) {
      const job=jobs.get(id);
      if (!job) return;
      if (cancel) drop(id);
      else if (job.retry) {job.retry=false;job.phase=ui('roomClient.queued');}
      notify();
      pump();
    },
  };
}
