import assert from 'node:assert/strict';
import test from 'node:test';
import { BASELINE_COMMERCIAL_CONFIG, CONFIG_FIELD_REGISTRY, validateCommercialConfig } from '../../functions/_lib/task74-config.mjs';

test('registry constraints apply beyond the UI and accept the existing baseline',()=>{
  assert.equal(validateCommercialConfig(BASELINE_COMMERCIAL_CONFIG).valid,true);
  assert.equal(CONFIG_FIELD_REGISTRY.length,32);
  for(const field of CONFIG_FIELD_REGISTRY){
    const [group,key]=field.key.split('.');
    const candidate=structuredClone(BASELINE_COMMERCIAL_CONFIG);
    const original=candidate[group][key];
    candidate[group][key]=field.editable?-1:typeof original==='boolean'?!original:original+1;
    assert.equal(validateCommercialConfig(candidate).valid,false,field.key);
  }
  for(const [min,max] of [[11,100],[100,50],[10,123]]){
    const candidate=structuredClone(BASELINE_COMMERCIAL_CONFIG);
    Object.assign(candidate.storage,{minExpansionGb:min,maxExpansionGb:max});
    assert.equal(validateCommercialConfig(candidate).valid,false);
  }
});

test('the tools plan retains its own price when specialty pricing changes',async()=>{
  const {resolveMembershipPlanPriceCents: price}=await import('../../functions/_lib/task74-config-runtime.mjs');
  const config=structuredClone(BASELINE_COMMERCIAL_CONFIG);
  config.membership.specialtyMonthlyCents=950;
  assert.equal(price('tools_monthly',2000,config),2000);
  assert.equal(price('finance_monthly',800,config),950);
});
