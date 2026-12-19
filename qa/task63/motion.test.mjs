import test from "node:test";
import assert from "node:assert/strict";
import { cancelFlips, captureFlipSnapshot, playFlipSnapshot, flipLayout } from "../../js/core/motion.js";

function scrolledList() {
  const events = [], listeners = new Set();
  const view = {
    innerHeight:800, document:{documentElement:{dataset:{}}}, matchMedia() { return {matches:false}; },
    addEventListener(type,fn) {listeners.add(fn);},
    removeEventListener(type,fn) {listeners.delete(fn);},
  };
  const rows = Array.from({length:5000}, (_,i) => ({
    dataset:{workspaceKey:"id"+i}, style:{translate:"",transform:"rotate(2deg)"}, y:(i-3000)*40+100,
    getBoundingClientRect() {
      events.push("read");
      return {top:this.y,bottom:this.y+40,left:10,width:280,height:40};
    },
    setAttribute(){this.moving=true;},
    removeAttribute(){this.moving=false;},
    animate(frames,options) {
      events.push("write");
      this.frames=frames;
      this.duration=options.duration;
      let finish;
      const finished=new Promise(resolve=>{finish=resolve;});
      return {finished,cancel:finish};
    },
  }));
  const container = {
    getBoundingClientRect:()=>({top:0,left:0,bottom:800}),
    childElementCount:rows.length,
    querySelectorAll(sel) {return sel.includes("moving") ? rows.filter(n=>n.moving) : rows;},
  };
  const options={list:true,view,scrollport:{getBoundingClientRect:()=>({top:100,bottom:500})},
    getKey:n=>n.dataset.workspaceKey};
  return {events,container,rows,options,listeners};
}

test("single-column FLIP measures a bounded range, plans all rows before WAAPI writes and cancels old handles",async()=>{
  const {events,container,rows,options,listeners}=scrolledList();
  const first = captureFlipSnapshot(container, options);
  assert.deepEqual([...first.keys()],rows.slice(3000,3010).map(n=>n.dataset.workspaceKey));
  // Replace, then reverse the order by ID. The replacement keeps its own transform.
  const next = rows.slice(3000,3010).reverse().map((r,i)=>({...r,y:100+i*40}));
  rows.splice(3000,10,...next);
  const control = playFlipSnapshot(container,first,options);
  assert.equal(control.animatedCount,10);
  assert.ok(events.lastIndexOf("read") < events.indexOf("write"));
  assert.ok(events.length < 130);
  assert.equal(next[0].frames.length,2);
  assert.equal(next[0].duration,140);
  assert.equal(next[0].frames[0].translate,"0.00px 360.00px");
  const replacement = flipLayout(container,()=>{ next[0].y+=6; },options);
  control.cancel();
  await control.finished;
  assert.equal(replacement.animatedCount,1);
  assert.ok(next[0].moving);
  cancelFlips(container);
  await replacement.finished;
  assert.equal(next[0].style.transform,"rotate(2deg)");
  assert.equal(listeners.size,0);
  assert.ok(!rows.some(n=>n.moving));
});

test("WebView reduction, P07 off and hidden documents skip both layout passes",async()=>{
  for (const gate of ["androidReducedMotion","p07Ui","hidden"]) {
    const {events,container,options}=scrolledList();
    const doc=options.view.document;
    if (gate==="hidden") doc.hidden=true;
    else doc.documentElement.dataset[gate]=gate==="p07Ui"?"disabled":"true";
    let writes=0;
    const control=flipLayout(container,()=>{writes++;},options);
    await control.finished;
    assert.equal(writes,1);
    assert.equal(control.animatedCount,0);
    assert.deepEqual(events,[]);
  }
});
