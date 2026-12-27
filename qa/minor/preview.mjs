// Local acceptance only. Never serve the workspace or pass the extension any credentials.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {liveFixture} from '../task38/live-fixture.mjs';
const site=await liveFixture(false,false,undefined,true);
const files=new Map([
  ['panel.html','text/html'],['panel.css','text/css'],['panel.mjs','text/javascript'],
  ['bridge.mjs','text/javascript'],['conversation.mjs','text/javascript'],['deepseek.mjs','text/javascript'],['favorites.mjs','text/javascript'],['icon.png','image/png']
]);
const server=createServer(async(req,res)=>{
  const name=req.url==='/'?'panel.html':req.url.slice(1);
  if(!files.has(name)||req.method!=='GET')return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':files.get(name)+'; charset=utf-8','Cache-Control':'no-store',
    'Content-Security-Policy':"default-src 'self'; connect-src 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"});
  res.end(await readFile(new URL('../../extensions/aeris-ds/'+name,import.meta.url)));
});
server.listen(0,'127.0.0.1',()=>console.log(JSON.stringify({
  panel:'http://127.0.0.1:'+server.address().port+'/',rooms:site.origin+'/trial'
})));
async function stop(){server.close();await site.close()}
process.once('SIGINT',stop);
process.once('SIGTERM',stop);
