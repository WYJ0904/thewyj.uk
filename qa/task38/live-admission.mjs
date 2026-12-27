import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleTask14Request} from '../../functions/_lib/task14-api.mjs';
import {withSecurityHeaders} from '../../functions/_lib/cloudflare-foundation.mjs';
import {accessLiveRoom} from '../../functions/_lib/task38-live-access.mjs';

const origin = 'https://local.invalid';
test('disabled or unbound live rooms reject both tickets and upgrades before contacting the coordinator',async()=>{
  const path=origin+'/api/temporary/room/live';
  for(const env of [{WYJ_LIVE_ENABLED:'1'},{WYJ_LIVE_ENABLED:'0',WYJ_LIVE_ROOMS:{getByName(){throw Error('unexpected route')}}},{}]){
    const input={action:'create',protocol:'openpgp-v1',id:'r38_'+'0'.repeat(32),member_id:'a'.repeat(32),
      token:'b'.repeat(64),policy:'direct-v1',privacy:false};
    const ticket=new Request(path,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(input)});
    const upgrade=new Request(path,{headers:{origin,upgrade:'websocket','Sec-WebSocket-Protocol':'aeris.live.v1.00'}});
    for(const request of [ticket,upgrade])
      await assert.rejects(accessLiveRoom({request,env}),{status:503,code:'room_unavailable'});
  }
});
function request(headers, path='') {
  return handleTask14Request({request:new Request(origin+'/api/temporary/room/live'+path,{headers}),
    env:{ TASK14_CLOUD_WRITES_ENABLED:'true', TASK14_CLOUD_READS_ENABLED:'true',
      TASK14_TEMPORARY_PRIMARY_ENABLED:'true', WYJ_LIVE_ROOMS:{getByName(){ throw Error('unexpected route'); }} }});
}
test('socket upgrade requires exact origin, fixed protocol and no query',async()=>{
  const good = {Origin:origin,Upgrade:'websocket','Sec-WebSocket-Protocol':'aeris.live.v1.01'};
  for(const h of [{...good,Origin:'https://other.invalid'},{...good,Origin:''}])
    assert.equal((await request(h)).status,403);
  assert.equal((await request(good,'?secret=bad')).status,400);
  assert.equal((await request({...good,'Sec-WebSocket-Protocol':'other'})).status,400);
});
test('edge middleware preserves the upgraded socket',()=>{
  const upgrade={status:101,webSocket:{},headers:new Headers()};
  assert.equal(withSecurityHeaders(upgrade,'test',true).webSocket,upgrade.webSocket);
});
