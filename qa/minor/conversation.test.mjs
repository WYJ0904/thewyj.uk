import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sessions,asDS,markdown} from '../../extensions/aeris-ds/conversation.mjs';
const turns=[{role:"user",text:"  *问题*  "},{role:"assistant",text:"**回答**\n\n```js\nalert(0)\n```"}];
test("v3 current path, source order, role, markdown and text-only isolation",()=>{
  const chat=asDS("Demo",turns);
  chat.messages.unshift({...chat.messages[1],id:3,fragments:[{type:"RESPONSE",content:"other"}]});
  chat.messages.at(-1).fragments.unshift({type:"THINK",content:"private"});
  chat.messages.reverse();
  const [data]=sessions(chat);
  assert.deepEqual(data.messages,turns);
  assert.equal(markdown(data),"## 用户\n\n"+turns[0].text+"\n\n## 助手\n\n"+turns[1].text);
  assert.throws(()=>asDS("only response",turns.slice(1)));
  assert.throws(()=>asDS("repeated",[turns[0],turns[0]]));
});
test("ChatGPT selected mapping does not promote hidden, alternate or system messages",()=>{
  const message=(role,text)=>({author:{role},content:{parts:[text]}});
  const [data]=sessions([{current_node:"a",mapping:{
    root:{parent:null,message:message("system","secret")},
    q:{parent:"root",message:message("user",turns[0].text)},
    a:{parent:"q",message:message("assistant",turns[1].text)},
    b:{parent:"q",message:message("assistant","other")}
  }}]);
  assert.deepEqual(data.messages,turns);
  assert.throws(()=>sessions({current_node:"a",mapping:{a:{parent:"a"}}}));
});
test("Claude, Gemini and generic JSON",()=>{
  const claude={chat_messages:turns.map((m,i)=>({sender:i?"assistant":"human",text:m.text}))};
  const gemini={contents:turns.map((m,i)=>({role:i?"model":"user",parts:[{text:m.text}]}))};
  for(const data of [claude,gemini,{messages:turns},turns]) assert.deepEqual(sessions(data)[0].messages,turns);
  assert.throws(()=>sessions({messages:[{role:"untrusted",text:"x"}]}));
  assert.throws(()=>sessions([{role:"assistant",content:[{type:"thinking",text:"hidden"}]}]));
});

test("batch isolates non-text, unknown and broken conversations without truncating the good ones",()=>{
  const list=[
    {messages:[{role:"user",content:[{type:"image",url:"private"}]}]},
    {title:"first",messages:turns},{messages:[]},{other:true},
    {current_node:"a",mapping:{a:{parent:"a"}}},
    {messages:[...turns,{role:"user",text:"   "}]},
    {messages:Array(5001).fill(turns[0])},{title:"last",messages:turns}
  ];
  const chats=sessions({conversations:list},(success,issues)=>{
    assert.equal(success,2);
    assert.deepEqual(issues.map(i=>[i.number,i.skipped]),[[1,true],[3,true],[4,true],[5,false],[6,true],[7,false]]);
    assert.ok(issues.every(i=>i.reason && !i.reason.includes("private")));
  });
  assert.deepEqual(chats.map(c=>c.title),["first","last"]);
  assert.deepEqual(chats[1].messages,turns);
  assert.throws(()=>sessions(Array(1001).fill(chats[0])),/1000/);
  assert.throws(()=>asDS("limit",[{role:"user",text:"a".repeat(1048577)}]),/上限/);
  assert.equal(sessions([null,{messages:[{role:"tool",text:"raw"}]}],(n,i)=>{
    assert.equal(n,0);assert.equal(i.length,2);
  }).length,0);
});
