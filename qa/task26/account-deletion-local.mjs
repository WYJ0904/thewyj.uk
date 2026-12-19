import {languageKey} from '../../js/core/language-preference.js';
import assert from 'node:assert/strict';
import {createStudySession} from '../../js/language/session-storage.js';
import {homeWidgetStorageKey,legacyHomeWidgetStorageKey} from '../../js/core/home-widget-layout.js';
import {emptyLearningStore,masteryStorageKey} from '../../js/language/mastery-state.js';

const account={id:crypto.randomUUID()},other={id:crypto.randomUUID()};
const originalOther=JSON.stringify(emptyLearningStore(other.id));
const own=emptyLearningStore(account.id);own.outbox=[{language:'english',input:{event_id:crypto.randomUUID(),ticket_id:crypto.randomUUID(),kind:'answer_submitted',answer:'synthetic-private-answer',response_ms:1200}}];
const values=new Map([[masteryStorageKey(account.id),JSON.stringify(own)],[masteryStorageKey(other.id),originalOther],['unrelated-fixture','retain']]);
values.set(languageKey(''),'ja');
const preferenceKeys = [homeWidgetStorageKey, legacyHomeWidgetStorageKey, languageKey];
for (const key of preferenceKeys) {
  values.set(key(account.id), 'own layout');
  values.set(key(other.id), 'other layout');
}
const storage={get length(){return values.size;},key:index=>[...values.keys()][index],removeItem:key=>values.delete(key)};
const host = {
  state: {account}, localStorage: storage, sessionStorage: {removeItem() {}},
  projectRuntime: {}, accountStorageId: a => encodeURIComponent(a.id),
  ACCOUNT_DATA_VERSION: 3, STUDY_DATA_VERSION: 1, projectRuntimeKey: () => '',
};
const session = createStudySession(host);
assert.equal(typeof session.clearAccountLocalData, 'function', 'The actual account deletion cleanup must be exercised');
const draft = owner => 'vocabWords:' + owner.id + ':english:fixture';
values.set(draft(account), 'own draft');
values.set(draft(other), 'other draft');
const input = {value:'own draft'};
const previousDocument = globalThis.document;
try {
  globalThis.document = {getElementById: id => id === 'wordInput' ? input : null};
  session.clearAccountLocalData(account);
} finally {
  if (previousDocument === undefined) delete globalThis.document;
  else globalThis.document = previousDocument;
}
assert.equal(input.value, '');
assert.equal(values.has(draft(account)), false);
assert.equal(values.get(draft(other)), 'other draft');
assert.equal(values.has(masteryStorageKey(account.id)),false,'Successful account deletion must remove its pending answers and mastery cache');
assert.equal(values.get(masteryStorageKey(other.id)),originalOther,'Other account learning records must survive');
for (const key of preferenceKeys) {
  assert.equal(values.has(key(account.id)), false, 'Account deletion removes its layout and language preferences');
  assert.equal(values.get(key(other.id)), 'other layout', 'Account deletion retains other layout and language preferences');
}
assert.equal(values.get(languageKey('')), 'ja', 'Guest display language must survive');
assert.equal(values.get('unrelated-fixture'),'retain');
console.log('Task26 account deletion: 1 acceptance group passed; own outbox removed, other accounts retained');
