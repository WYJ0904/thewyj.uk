import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { isAllowedPagesFile, ROOT_FILES } from '../../scripts/stage_pages_deploy.mjs';

export function snapshot(rev) {
  const files = execFileSync('git', ['ls-tree','-r','--name-only',rev,'--',...ROOT_FILES,'js','assets','vendor'],
    {encoding:'utf8'}).trim().split('\n').filter(isAllowedPagesFile);
  const bytes = execFileSync('git', ['cat-file','--batch'], {
    input: files.map(file=>rev+':'+file+'\n').join(''), maxBuffer:64*1024*1024,
  });
  let offset = 0;
  const assets = new Map();
  for (const file of files) {
    const start = bytes.indexOf(10,offset)+1;
    const header = bytes.toString('ascii',offset,start).match(/ blob (\d+)\n$/);
    assert.ok(header, file);
    const end = start+Number(header[1]);
    assets.set(file,bytes.subarray(start,end));
    offset = end+1;
  }
  return assets;
}
