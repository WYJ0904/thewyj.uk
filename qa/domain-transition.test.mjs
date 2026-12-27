import test from 'node:test';
import assert from 'node:assert/strict';
import {forwardLegacy,restoreLegacy,legacyKind} from '../functions/_lib/domain-gateway.mjs';
import {retiredWorker,oldSite,newSite} from '../functions/_lib/domain-transition.mjs';
import {sameOriginResult} from '../functions/_lib/cloudflare-foundation.mjs';
import {onRequestGet} from '../functions/extension-privacy.js';
import {deliver} from '../extensions/aeris-ds/bridge.mjs';
import {registration} from '../functions/_lib/ds-native-api.mjs';
import {readFileSync} from 'node:fs';
const env={WYJ_ENVIRONMENT:'production',AERIS_COMPAT_KEY:Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('hex')};

test('Retire only the old SW at its original URL, no data deletion, policy is an independent page',async()=>{
 for(const url of ['/sw.js','/sw.js?v=20261221-aeris-v70-accounts','/sw.js?release=prior']){
  const r=retiredWorker(new Request(oldSite+url));assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);
  const script=await r.text();assert.match(script,/skipWaiting/);assert.match(script,/clients.claim/);assert.match(script,/registration.unregister/);
  assert.doesNotMatch(script,/\.delete\(|\.clear\(|indexedDB|localStorage|respondWith/);
  assert.equal(retiredWorker(new Request(newSite+url)),null);
 }
 const policy=await onRequestGet().text();
 assert.match(policy,/Extension Privacy Policy/);assert.match(policy,/1\.0\.1/);assert.doesNotMatch(policy,/<script/);
});

test('The submitted extension and original native identity still target only their registered sites',async()=>{
 const data=JSON.parse(readFileSync(new URL('../extensions/aeris-ds/manifest.json',import.meta.url)));
 assert.equal(data.version,'1.0.1');assert.deepEqual(data.optional_host_permissions,[oldSite+'/*','https://ds.thewyj.uk/*']);
 assert.equal(typeof deliver,'function');
 const {vars}=JSON.parse(readFileSync(new URL('../wrangler.jsonc',import.meta.url))).env.production;
 const registered={...vars,AERIS_DS_SSO_CLIENT_SECRET:'dsprod_v1_'+Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url')};
 assert.equal(registration(registered,new URL(oldSite)).issuer,oldSite);
 assert.equal(registration(registered,new URL(newSite)),null);
});

test('Fixed API families, fixed identity endpoints, no arbitrary URL, asset or encoded traversal',()=>{
 for(const path of ['/api/app/config','/api/temporary/room/live','/api/internal/game-identity/v1','/api/internal/ds-identity/v1','/api/notification/ingest','/api/recharge/confirm','/api/status'])assert.equal(legacyKind('GET',path),'api');
 for(const path of ['/api/unlisted','/api/internal/other/v1','/api/temporary/%2f','/api/app//x','//other.example/','/lab/chain/','/sw.js','/api/littoral-download','/assets/unknown.js'])assert.equal(legacyKind('GET',path),null);
 assert.equal(legacyKind('POST','/knowledge'),null);
});

test('Boundary keeps method, request stream, IP, host-only session and origin. Tampered envelopes fail closed.',async t=>{
 const real=globalThis.fetch;t.after(()=>{globalThis.fetch=real});
 const original=oldSite+'/api/app/session/refresh?i=1&i=2';
 for(const origin of [oldSite,newSite]){
 const headers={Origin:origin,'CF-Connecting-IP':'192.0.2.40',Cookie:'__Host-test=test','X-Session-Token':'test','Content-Type':'application/json'};
 const request=new Request(original,{method:'POST',headers,body:'{"fixture":true}'});
 globalThis.fetch=async (req,options)=>{
  assert.equal(options.redirect,'manual');assert.equal(new URL(req.url).origin,'https://thewyj-uk.pages.dev');
  for(const name of ['X-Aeris-Client-IP','X-Aeris-Hop','X-Aeris-Hop-Time','Origin','Cookie','X-Session-Token']){
    const bad=req.clone();bad.headers.set(name,'bad');assert.equal(await restoreLegacy(bad,env),null);
  }
  assert.equal(await restoreLegacy(req.clone(),{...env,WYJ_ENVIRONMENT:'preview'}),null);
  const restored=await restoreLegacy(req,env);
  assert.equal(restored.url,original);assert.equal(restored.method,'POST');assert.equal(restored.headers.get('Host'),'thewyj.uk');
  assert.equal(restored.headers.get('X-Aeris-Hop'),null);assert.equal(restored.headers.get('CF-Connecting-IP'),'192.0.2.40');
  assert.equal(sameOriginResult(restored).allowed,origin===oldSite);
  assert.equal(await restored.text(),'{"fixture":true}');
  return new Response(null,{status:401});
 };
 assert.equal((await forwardLegacy(request,env)).status,401);
 }
});
