import assert from "node:assert/strict";

export async function run({p,rows,pause,out}) {
  const matrix = [], variants = {};
  const first = p.locator(rows).first();
  const sizes = [[320,680],[390,844],[768,1024],[1024,768],[1440,960],[1920,1080]];
  const inspect = () => p.evaluate(() => {
    const root = document.querySelector("#financeTransactionList");
    const field = document.querySelector("#financeDirectionFilter");
    const run = value => {
      field.value=value;
      field.dispatchEvent(new Event("change",{bubbles:true}));
      const animated = [...root.querySelectorAll("[data-flip-moving]")];
      const animation = animated[0]?.getAnimations().find(a=>a.effect.getKeyframes()[0].translate);
      return {count:animated.length,ms:animation?.effect.getTiming().duration,frames:animation?.effect.getKeyframes().length,
        first:root.firstElementChild.dataset.financeTransaction};
    };
    const active = root.children[1].querySelector("[data-finance-edit]");
    active.focus({preventScroll:true});
    const node = root.children[1];
    const initialWidth = root.getBoundingClientRect().width;
    const a = run("expense");
    const b = run("");
    const rect = root.firstElementChild.getBoundingClientRect();
    return {a,b,initialWidth,finalWidth:root.getBoundingClientRect().width,focus:document.activeElement===active,stable:node===root.children[1],
      lang:document.documentElement.lang,theme:document.documentElement.dataset.theme,
      width:innerWidth,overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),
      scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,
      left:rect.left,right:rect.right};
  });
  const center = () => first.evaluate(n=>n.scrollIntoView({block:"center",behavior:"instant"}));
  const settle = () => p.waitForFunction(()=>!document.querySelector("#financeTransactionList [data-flip-moving]"));
  for (const locale of ["zh-CN","en","ja"]) {
    if (await p.locator("html").getAttribute("lang")!==locale) {
      const saved = p.waitForResponse(r=>r.url().endsWith("/api/account/display-language") && r.request().method()==="POST");
      await p.locator("select.display-language").first().evaluate((el,v)=>{
        el.value=v;
        el.dispatchEvent(new Event("change",{bubbles:true}));
      },locale);
      assert.ok((await saved).ok());
      await p.waitForFunction(l=>document.documentElement.lang===l,locale);
    }
    for (const theme of ["light","dark"]) {
      await p.emulateMedia({colorScheme:theme});
      await p.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);
      for(const [width,height] of sizes) {
        await p.setViewportSize({width,height});
        await pause(180);
        await center();
        await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await settle();
        const sample = await inspect();
        const details = JSON.stringify(sample);
        assert.equal(sample.width,width,details);
        assert.equal(sample.lang,locale);
        assert.equal(sample.theme,theme);
        assert.ok(sample.focus && sample.stable && sample.a.count>0 && sample.b.count>0 && sample.a.count<=40,details);
        assert.equal(sample.a.first,"t37-row-2");
        assert.equal(sample.b.first,"t37-row-1");
        assert.ok(!sample.overflow && sample.left>=0 && sample.right<=width,details);
        matrix.push(sample);
        await settle();
        if (width===390 || width===1440) await p.screenshot({path:out+"/"+locale+"-"+theme+"-"+width+".png"});
      }
    }
    console.log(locale,matrix.length);
  }
  await p.setViewportSize({width:390,height:844});
  await center();
  await first.locator("[data-finance-edit]").tap();
  await p.waitForSelector("#financeTransactionModal:not(.hidden)");
  await p.keyboard.press("Escape");
  await p.waitForSelector("#financeTransactionModal",{state:"hidden"});
  await center();
  await p.emulateMedia({reducedMotion:"reduce"});
  variants.reduce=await inspect();
  await p.emulateMedia({reducedMotion:"no-preference"});
  await p.evaluate(()=>document.documentElement.dataset.androidReducedMotion="true");
  variants.androidFlag=await inspect();
  await p.evaluate(()=>{
    delete document.documentElement.dataset.androidReducedMotion;
    document.documentElement.dataset.p07Ui="disabled";
  });
  variants.disabled=await inspect();
  await p.evaluate(()=>{
    document.documentElement.dataset.p07Ui="enabled";
    window.realAnimate=Element.prototype.animate;
    Element.prototype.animate=undefined;
  });
  variants.noWAAPI=await inspect();
  for(const sample of Object.values(variants)) assert.ok(!sample.a.count && !sample.b.count && sample.stable && sample.focus,JSON.stringify(sample));
  await p.evaluate(()=>{
    Element.prototype.animate=window.realAnimate;
    Object.defineProperty(navigator,"hardwareConcurrency",{value:2,configurable:true});
  });
  await center();
  variants.light=await inspect();
  assert.equal(variants.light.a.frames,2);
  assert.equal(variants.light.a.ms,140);
  await p.emulateMedia({reducedMotion:"reduce"});
  await settle();
  console.log("touch, Escape, reduction, P07, light and no WAAPI");
  return {matrix,variants,touchEditor:true,escape:true};
}
