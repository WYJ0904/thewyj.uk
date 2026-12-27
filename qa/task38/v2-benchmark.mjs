// Each trial owns an isolated browser and fresh local workerd. Do not send
// captured messages, frames, credentials or files to logs or a benchmark host.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {appendFileSync,mkdirSync} from 'node:fs';
const rounds=Number(process.argv[2]||5);
const mib=Number(process.argv[3]||128);
assert.ok(Number.isInteger(rounds)&&rounds>=1&&rounds<=10);
assert.ok(Number.isInteger(mib)&&mib>=1&&mib<=128);
const target='.wrangler/task38-v2/bench-'+Date.now()+'.jsonl';
mkdirSync('.wrangler/task38-v2',{recursive:true});
console.log(target);
const revision=spawnSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).stdout.trim();
let failed=0;
for(let round=1;round<=rounds;round++){
  for(const mode of (round%2?['auto','relay']:['relay','auto'])){
    const child=spawnSync(process.execPath,['--no-warnings','qa/task38/live-browser.mjs','chrome',mode,String(mib)],
      {encoding:'utf8',windowsHide:true,timeout:210000});
    const trial={round,mode,revision,exit:child.status};
    if(child.status===0){
      const metrics=JSON.parse(child.stdout.trim().split('\n').at(-1));
      assert.equal(metrics.transport,mode==='auto'?'direct':'relay');
      assert.equal(metrics.fileBytes,mib*1048576+(mib===128?0:13));
      Object.assign(trial,metrics);
    }else{
      failed++;
      trial.error=child.error?.code || child.stderr.match(/\b(?:Timeout|Assertion|Type|Range|Abort)Error\b/)?.[0] || 'trial_failed';
    }
    appendFileSync(target,JSON.stringify(trial)+'\n');
    console.log(round,mode,trial.exit,trial.prepareMs,trial.fetchVerifyMs,trial.error||'');
  }
}
assert.equal(failed,0);
