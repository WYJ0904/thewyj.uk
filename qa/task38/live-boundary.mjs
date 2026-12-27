import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleTask14Request } from '../../functions/_lib/task14-api.mjs';
import { importTask14Batch } from '../../functions/_lib/task14-import.mjs';
import { TASK14_SCHEMA_VERSION } from '../../functions/_lib/task14-model.mjs';

const origin = 'https://local.invalid';
test('retired communication writers reject before parsing, persistence, rate or fallback', async () => {
  const faults = [];
  for (const path of ['temporary/room', 'share/room/post','temporary/clipboard','share/clipboard/read',
    'share/room/read', ...'create join sync send file part publish download report manage'.split(' ').map(x=>'temporary/room/'+x)]) {
    let touched = false;
    const env = new Proxy({}, { get() { touched = true; throw Error('binding touched'); } });
    const request = new Request(origin+'/api/'+path, { method: path.endsWith('/part')?'PUT':'POST', headers:{Origin:origin}, body:'synthetic' });
    const response = await handleTask14Request({env,request}).catch(()=>null);
    if (touched || request.bodyUsed || response?.status!==426 || (await response.json()).code!=='room_upgrade_required') faults.push(path);
  }
  assert.deepEqual(faults, []);
});
test('historic import cannot reintroduce communication records', async () => {
  for (const type of ['room_messages','room','clipboard']) {
    const payload = {kind:type==='room_messages'?type:'shares',schema_version:TASK14_SCHEMA_VERSION,
      source_key:'synthetic',records:[{share_type:type}]};
    await assert.rejects(importTask14Batch(null,null,null,{},payload), { code:'room_upgrade_required' });
  }
});
