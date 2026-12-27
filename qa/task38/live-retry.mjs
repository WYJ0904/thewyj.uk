import assert from 'node:assert/strict';
import {test} from 'node:test';
import {liveFiles} from '../../js/tools/room-files.js';
import {connectPeer} from '../../js/tools/room-peer.js';

test('a lost receipt does not replace a previously offered ciphertext',async()=>{
  let jobs,delivered;
  const sent=[];
  let encrypted=0;
  const id='a'.repeat(32);
  const device={epoch:2,member_id:'owner'};
  const s={device,room:{files:true,limit:1000},roster:new Map([['owner',{name:'synthetic'}]]),
    pgp:{randomHex:()=>id,async sealFile(){
      encrypted++;
      return {blob:new Blob(['data']),info:{},row:{message_id:id,epoch:2,ciphertext:'test-'+encrypted}};
    }},
    live:{online:()=>true,async send(row){sent.push(row);if(sent.length===1)throw Error('missing receipt');}},
  };
  const files=liveFiles(s,{valid:()=>true,ui:k=>k,remember:item=>{delivered=item;},transfers:j=>{jobs=j;}});
  files.queueFiles([{file:new File(['a'],'a.bin'),thumb:''}],'');
  await new Promise(r=>setImmediate(r));
  assert.ok(jobs[0].retry);
  await files.controlUpload(id,false);
  await new Promise(r=>setImmediate(r));
  assert.equal(sent.length,2);
  assert.equal(encrypted,1);
  assert.deepEqual(sent[0],sent[1]);
  assert.equal(delivered.status,'saved');
  files.reset();
});

test('privacy mode never constructs a peer or signals even with STUN configured',async()=>{
  let count=0;
  globalThis.RTCPeerConnection=class {constructor(){count++;}};
  try{
    const link=connectPeer({self:'a',remote:'b',privacy:true,stun:['stun:192.0.2.1:3478','stun:[2001:db8::1]:3478'],signal(){count++;}});
    await link.accept({type:'offer',sdp:'x',round:1});
    link.restart();
    assert.equal(link.send('x'),false);
    assert.equal(count,0);
    link.close();
  } finally {delete globalThis.RTCPeerConnection;}
});

test('strict peers reject a relay candidate and stop sending when the selected path changes',async t=>{
  let channel,ice,closed=0,sent=0;
  globalThis.RTCPeerConnection=class {
    signalingState='stable';
    iceConnectionState='connected';
    sctp={transport:{iceTransport:ice={state:'connected',getSelectedCandidatePair:()=>({
      local:{type:'host'},remote:{type:'srflx'}
    })}}};
    createDataChannel(){ return channel={readyState:'open',send(){sent++;},close(){}}; }
    close(){closed++;}
  };
  globalThis.RTCIceCandidate=class {
    constructor({candidate}){this.type=candidate.split(' typ ')[1];}
  };
  t.after(()=>{delete globalThis.RTCPeerConnection;delete globalThis.RTCIceCandidate;});
  const link=connectPeer({self:'b',remote:'a',privacy:false,strict:true,stun:[],changed(){}});
  channel.onopen();
  assert.equal(link.send('ok'),true);
  for(const pair of [null,{local:{type:'host'},remote:{type:'relay'}},{local:{type:'relay'},remote:{type:'host'}}]){
    ice.getSelectedCandidatePair=()=>pair;
    assert.equal(link.send('blocked'),false);
  }
  assert.equal(sent,1);
  await link.accept({type:'ice',round:0,list:[{type:'host',candidate:'candidate:1 1 udp 1 192.0.2.1 5000 typ relay'}]});
  assert.equal(closed,1);
});
