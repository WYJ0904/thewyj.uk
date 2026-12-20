import assert from 'node:assert/strict';
import {compile} from '../../scripts/task79/packs.mjs';
import * as api from '../../functions/_lib/task49-curriculum-service.mjs';
import {withLocalApp} from '../task40/browser-local.mjs';

const owner = {id:'t40owner', role:'super_admin'};
const original = (await compile()).at(-1);
const edition = n => ({
  ...original, id:original.pack_key+'-v'+n, version_num:n, version:'1.0.'+(n-1)
});
const conflict = {status:409,code:'curriculum_pack_version_conflict'};

await withLocalApp(async ({db}) => {
  const install = pack => api.importCurriculumPackAdmin(db,owner,pack);
  const active = () => db.prepare("SELECT id FROM task49_content_packs WHERE pack_key=? AND status='active'")
    .bind(original.pack_key).first('id');
  await install(original);
  await install(edition(3));
  assert.equal((await install(edition(3))).imported,false);
  await assert.rejects(install({...edition(3),title:'Different title'}),conflict);
  await assert.rejects(install(edition(2)),conflict);
  assert.equal(await active(),edition(3).id);
  await api.rollbackCurriculumPackAdmin(db,owner,original.id);
  assert.equal(await active(),original.id);
  await assert.rejects(install(edition(2)),conflict);

  // Interleave a newer commit after the read but before the stale batch.
  const delayed = {
    prepare: sql => db.prepare(sql),
    batch: async statements => {
      await install(edition(5));
      return db.batch(statements);
    },
  };
  await assert.rejects(api.importCurriculumPackAdmin(delayed,owner,edition(4)),conflict);
  assert.equal(await active(),edition(5).id);
  await api.setCurriculumPackStatusAdmin(db,owner,edition(5).id,'disabled');
  await assert.rejects(install(edition(6)),conflict);
  assert.equal(await active(),null);
  console.log('PASS upgrade, replay, same-version conflict, downgrade, rollback, concurrent import and disable');
},{compareBaseline:false});
