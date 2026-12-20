import assert from "node:assert/strict";
import {withLocalApp} from "../task40/browser-local.mjs";
import {membershipForBilling} from "../../functions/_lib/task67-entitlements.mjs";
import {consentStatement} from "../../functions/_lib/task27-policy.mjs";

const english = ["language_english_access"], japanese = ["language_japanese_access"];
const dual = [...english,...japanese,"language_all_access"];
const tools = ["tools_access","tools_batch_access","temporary_share_access","save_tool_config"];
const finance = ["finance_access"], archive = ["notification_archive_access"];
const all = [...dual,...tools,...finance,...archive,"all_features_access"];
const cases = [
  ["trial_single_language",english,"english"],["trial_single_language",japanese,"japanese"],
  ["finance_monthly",finance],["notification_archive_access",archive],
  ["dual_language_monthly",dual],["tools_monthly",tools],["all_access_monthly",all],
  ["all_access_lifetime",all]
];

await withLocalApp(async ({after,db,password,errors})=>{
  assert.equal(new URL(after).hostname,"127.0.0.1");
  async function post(path,body,session,grant,expected=200){
    const headers={"Content-Type":"application/json",Origin:after};
    if(session) headers["X-Session-Token"]=session;
    if(grant) headers["X-Aeris-Stepup"]=grant;
    const response=await fetch(after+"/api/"+path,{method:"POST",headers,body:JSON.stringify(body)});
    const result=await response.json();
    assert.equal(response.status,expected,path+" "+response.status+" "+(result.code??result.error_code??""));
    if(expected===409) assert.equal(result.code??result.error_code,"membership_code_invalid");
    return result;
  }
  const sessions=new Map();
  for(const id of ["t40owner","matrixfree","matrixcombo","matrixgift",...cases.map((_,i)=>"matrixplan"+i)]){
    if(id!=="t40owner"){
      await db.prepare("INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at,source_updated_at) SELECT ?1,?1,?1,password_hash,password_scheme,password_iterations,'user',registered_at,created_at,updated_at,source_updated_at FROM task12_users WHERE id='t40base'").bind(id).run();
      await consentStatement(db,id,"matrix").run();
    }
    const {session}=await post("login",{username:id,secret:password});
    assert.ok(session);
    sessions.set(id,session);
  }
  const owner=sessions.get("t40owner");
  async function manage(action,body){
    const {grant}=await post("security/stepup",{password,scope:"admin_entitlements"},owner);
    assert.ok(grant);
    return post("admin/membership/"+action,body,owner,grant,action==="issue"?201:200);
  }
  async function verify(id,plans,rights){
    const m=await membershipForBilling(db,id);
    assert.deepEqual(m.plans.sort(),plans.toSorted(),id);
    assert.deepEqual(m.entitlements,rights.toSorted(),id);
    assert.equal(m.paidMember,plans.length>0);
    assert.equal(m.allAccess,rights.includes("all_features_access"));
    assert.equal(m.lifetime,plans.includes("all_access_lifetime"));
  }
  await db.prepare("DELETE FROM task13_user_entitlement_overrides WHERE user_id='t40owner'").run();
  await verify("t40owner",[],[]);
  await verify("matrixfree",[],[]);
  for(const [i,[plan_code,rights,trial_language]] of cases.entries()){
    const user_id="matrixplan"+i;
    await manage("manage",{user_id,action:"grant",plan_code,trial_language});
    await verify(user_id,[plan_code],rights);
  }
  const combo=["tools_monthly","finance_monthly","notification_archive_access","dual_language_monthly"];
  for(const plan_code of combo) await manage("manage",{user_id:"matrixcombo",action:"grant",plan_code});
  await verify("matrixcombo",combo,[...tools,...finance,...archive,...dual]);
  const gift={plan:"finance_monthly",days:7,valid_days:1,max_uses:2};
  const {id,code}=await manage("issue",gift);
  const recipient=sessions.get("matrixgift"), other=sessions.get("matrixfree");
  assert.equal((await post("membership/gift-preview",{code},recipient)).days,7);
  await post("membership/redeem",{code},recipient);
  await manage("revoke",{id});
  await post("membership/redeem",{code},other,null,409);
  await verify("matrixgift",["finance_monthly"],finance);
  await verify("matrixfree",[],[]);
  const expired=await manage("issue",{...gift,max_uses:1,user_id:"matrixfree"});
  await db.prepare("UPDATE task67_codes SET expires='2020-01-01' WHERE id=?").bind(expired.id).run();
  await post("membership/redeem",{code:expired.code},other,null,409);
  await db.prepare("UPDATE task13_user_memberships SET starts_at='2019-12-25',expires_at='2020-01-01' WHERE user_id='matrixgift' OR (user_id='matrixcombo' AND plan_code='tools_monthly')").run();
  await verify("matrixgift",[],[]);
  await verify("matrixcombo",combo.slice(1),[...finance,...archive,...dual]);
  await verify("matrixfree",[],[]);
  for(const table of ["task67_operations","task67_subscriptions","task13_payment_orders"])
    assert.equal((await db.prepare("SELECT count(*) n FROM "+table).first()).n,0);
  assert.deepEqual(errors,[]);
  console.log("PASS",sessions.size,"loopback logins, 8 grants, 4-plan union, code claim/revoke/expiry, partial expiry, no financial records");
},{compareBaseline:false});
