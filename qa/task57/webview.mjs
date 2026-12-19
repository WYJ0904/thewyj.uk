import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir } from 'node:fs/promises';
import { openFixture } from './session.mjs';

const dir='.wrangler/task57';
if (!['before','after'].includes(process.argv[2])) throw new Error('Use before or after');
await mkdir(dir,{recursive:true});
const f=await openFixture(process.cwd());
try {
  await promisify(execFile)('powershell.exe',['-NoProfile','-STA','-File','qa/task57/webview.ps1',
    f.origin,dir+'/wv-'+process.argv[2]+'.json'],{windowsHide:true,timeout:125000});
}finally{await f.close()}
