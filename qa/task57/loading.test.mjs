import assert from 'node:assert/strict';
import test from 'node:test';
import { createLanguagePreference } from '../../js/core/language-preference.js';

test('restored identity uses cached language without reading or writing before verification',async()=>{
  const calls=[],labels=[];
  const entries=new Map([
    ['aerisDisplayLanguage:v1:guest','en'],
    ['aerisDisplayLanguage:v1:account:A',JSON.stringify({locale:'ja',revision:2,pending:true})],
  ]);
  const preference=createLanguagePreference({
    storage:{getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)},
    languages:['en'],render:locale=>labels.push(locale),
    api:async(path,body)=>{
      calls.push([path,body.owner_id,body.locale,body.base_revision]);
      return {...body,revision:3};
    },
    apiGet:async()=>{throw new Error('unexpected read')},
  });
  await preference.account('A',{deferSync:true});
  assert.equal(labels.at(-1),'ja');
  await preference.sync();
  assert.deepEqual(calls,[]);
  await preference.account('A');
  await preference.account('A');
  assert.deepEqual(calls,[['/api/account/display-language','A','ja',2]]);
  await preference.account('');
  assert.equal(labels.at(-1),'en');
});
