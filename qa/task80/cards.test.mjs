import { referenceRate } from "../../functions/_lib/finance-fx.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { withLocalApp } from "../task40/browser-local.mjs";
import { cardAccess,cardsRequest,documentQueue,extractChunk,parseRanking } from "../../functions/_lib/task80-cards.mjs";

test("verbatim private material and bounded AI selections",async()=>{
  const j=await extractChunk({content_text:"学校で日本語を勉強しています。"},"japanese");
  assert.ok(j.some(x=>x.kind==="grammar"));
  assert.deepEqual(await extractChunk({content_text:"https://example.com/long\ncontact@invalid.example"},"english"),[]);
  assert.deepEqual(parseRanking({response:'{"indices":[1,0]}'},2),[1,0]);
  for(const indices of [[],[1,1],[-1],[2],["0"],[{}]])assert.equal(parseRanking({response:{indices}},2),null);
});
test("private D1 import, owner and membership guards, duplicate confirmation and retry, Task26 projection and source deletion",async()=>{
 await withLocalApp(async({db,env})=>{
   const context={env:{...env,TASK80_CARDS:"1",TASK70_AI_ENABLED:"false"}};
   const owner={id:"t40owner",role:"super_admin"};
   const user={id:"t40learner",entitlements:["language_english_access"]};
   const invoke=(body,actor=owner)=>cardsRequest(context,actor,{language:"english",...body});
   assert.equal(await cardAccess({env:{...env,TASK80_CARDS:"0"}},owner),null);
   for(const [n,id] of [[1,owner.id],[2,owner.id],[3,user.id]]){
     await db.prepare("INSERT INTO task48_knowledge_documents(id,user_id,file_id,share_id,title,file_name,doc_type,mime_type,size_bytes,status,created_at,updated_at) VALUES(?,?,?,?,?,?,'txt','text/plain',64,'indexed','','')")
       .bind("document"+n,id,"file"+n,"share"+n,"test"+n,"test.txt").run();
     await db.prepare("INSERT INTO task48_knowledge_chunks(id,doc_id,user_id,chunk_index,content_text,created_at) VALUES(?,?,?,0,?,'')")
       .bind("chunk000"+n,"document"+n,id,"alpine: growing high in the mountains\nAlthough the river was low, we crossed carefully.").run();
   }
   const docs=["document1","document2"];
   const preview={action:"preview",docs};
   await assert.rejects(invoke({...preview,docs:["document1","document3"]}),{status:404});
   await assert.rejects(invoke(preview,user),{status:404});
   await assert.rejects(invoke(preview,{...user,entitlements:[]}),{status:403});
   await assert.rejects(invoke({...preview,action:"rank"}),{status:403});
   const {cards}=await invoke(preview);
   assert.deepEqual(new Set(cards.map(c=>c.kind)),new Set(["word","grammar","example","exercise"]));
   assert.equal(cards.length,(await invoke({...preview,docs:["document1"]})).cards.length);
   const count=async()=>Number(await db.prepare("SELECT count(*) AS n FROM task80_review").first("n"));
   assert.equal(await count(),0);
   const selection=cards.map(({id,chunk})=>({id,chunk}));
   // Only local fixtures: cache a synthetic FX quote, disable paid usage and stub Workers AI.
   const date=new Date().toISOString().slice(0,10);
   await referenceRate(db,"USD","CNY",date,{fetcher:async()=>Response.json({date,base:"USD",quote:"CNY",rate:7.12})});
   let calls=0;
   const ai={env:{...context.env,TASK70_AI_ENABLED:"true",TASK70_PAID_ENABLED:"false",TASK48_AI_ENABLED:"true",TASK48_RAG_KILL_SWITCH:"false",
     AI:{run:async(model,input)=>{
       calls++;
       assert.ok(model.startsWith("@cf/"));
       assert.deepEqual(JSON.parse(input.messages[1].content),cards.map(c=>[c.front,c.back]));
       return {response:'{"indices":[0]}',usage:{prompt_tokens:35,completion_tokens:7}};
     }}},request:new Request("https://fixture.invalid/api/knowledge/cards",{method:"POST",headers:{"X-Idempotency-Key":crypto.randomUUID()}})};
   const rank=items=>cardsRequest(ai,{...owner,is_admin:true},{language:"english",action:"rank",docs,selection:items});
   await assert.rejects(rank(selection.slice(1)),{status:409});
   assert.equal(calls,0);
   assert.deepEqual(await rank(selection),{suggested:[cards[0].id]});
   await assert.rejects(rank(selection));
   assert.equal(calls,1);
   assert.equal(await db.prepare("SELECT count(*) n FROM task70_ai WHERE state='complete'").first("n"),1);
   assert.equal(await count(),0);
   const save={action:"save",docs,selection};
   await assert.rejects(invoke({...save,selection:[selection[0],{...selection[1],id:"tamper"}]}),{status:409});
   assert.equal(await count(),0);
   const responses=await Promise.all([invoke(save),invoke(save)]);
   assert.equal(responses[0].added+responses[1].added,cards.length);
   assert.equal((await invoke(save)).added,0);
   assert.equal((await invoke({action:"queue"},user)).cards.length,0);
   const queued=(await invoke({action:"queue"})).cards;
   assert.equal(queued.length,cards.length);
   assert.ok(queued.every(c=>!("back" in c)&&!("quote" in c)));
   const attempt={action:"review",id:queued[0].id,revision:0,event:crypto.randomUUID(),answer:cards.find(c=>c.id===queued[0].id).back};
   await assert.rejects(invoke(attempt,user),{status:404});
   const result=await invoke(attempt);
   assert.equal(result.back,attempt.answer);
   assert.ok(result.correct&&result.due>Date.now());
   assert.deepEqual(await invoke(attempt),result);
   await assert.rejects(invoke({...attempt,event:crypto.randomUUID()}),{status:409});
   assert.equal((await invoke({action:"queue"})).cards.length,cards.length-1);
   await db.exec("UPDATE task48_knowledge_documents SET status='deleted' WHERE id='document1'");
   assert.equal(await count(),0);
   await assert.rejects(invoke(save),{status:404});
   const page=await invoke({...preview,docs:["document2"]});
   const replacement={action:"save",docs:["document2"],selection:page.cards.slice(0,2).map(({id,chunk})=>({
     id,chunk,edit:{front:"Mountain term",back:"alpine"}
   }))};
   for(const edit of [{front:" "},{front:42},{back:"x".repeat(151)},{front:"same",back:" SAME "},{id:"spoof"},null]){
     await assert.rejects(invoke({...replacement,selection:[{...replacement.selection[0],edit}]}),{status:400});
   }
   await assert.rejects(invoke(replacement,user),{status:404});
   await assert.rejects(invoke({...replacement,selection:[{...replacement.selection[0],chunk:"chunk0003"}]}),{status:409});
   assert.equal(await count(),0);
   assert.deepEqual(await invoke(replacement),{added:1,total:2});
   assert.deepEqual(await invoke(replacement),{added:0,total:2});
   const queue=async()=> (await invoke({action:"queue"})).cards;
   const [edited]=await queue();
   assert.equal(edited.front,"Mountain term");
   assert.ok(!("back" in edited || "edit" in edited || "state_json" in edited));
   const review={action:"review",id:edited.id,revision:0,event:crypto.randomUUID(),answer:"ALPINE"};
   const grade=await invoke(review);
   assert.ok(grade.correct && grade.back==="alpine");
   assert.deepEqual(await invoke(review),grade);
   assert.deepEqual(await queue(),[]);
   assert.equal((await documentQueue(db,owner.id,"english",grade.due+1))[0].front,"Mountain term");
   await db.exec("UPDATE task48_knowledge_chunks SET content_text='Changed source paragraph.' WHERE doc_id='document2'");
   assert.deepEqual(await documentQueue(db,owner.id,"english",grade.due+1),[]);
   await assert.rejects(invoke(review),{status:409});
   await assert.rejects(invoke(replacement),{status:409});
   await db.prepare("UPDATE task48_knowledge_chunks SET content_text=? WHERE doc_id='document2'")
     .bind("alpine: growing high in the mountains\nAlthough the river was low, we crossed carefully.").run();
   await invoke({...save,docs:["document2"],selection:page.cards.map(({id,chunk})=>({id,chunk}))});
   await db.exec("DELETE FROM task48_knowledge_chunks WHERE doc_id='document2'");
   assert.equal(await count(),0);
   assert.deepEqual((await db.prepare("PRAGMA foreign_key_check").all()).results,[]);
 },{compareBaseline:false});
});
