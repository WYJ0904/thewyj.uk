// Transport between the two existing production Pages projects. The identity issuer stays unchanged.
// No browser can select an upstream or provide the forwarding headers. TLS carries the original body stream.
const upstream='https://thewyj-uk.pages.dev';
const site='https://thewyj.uk';
const reserved=['X-Aeris-Hop','X-Aeris-Client-IP','X-Aeris-Hop-Time'];
const routes=new Set(('account admin ai app auth backup changelog clipboard curriculum dashboard developer docs export-pdf features feedback files finance health japanese judge knowledge learning listening login logout me membership messages notification notifications observability policies privacy profile public public-media quiz recharge register release-channel retail roadmap rubric search security share sso status telegram telemetry temporary tools transfer trial76 tts ui v1 vocabulary workflows').split(' '));
const internal=new Set(['ds-identity','ds-invites','ds-recharge-membership','ds-storage','game-identity']);
const pages=new Set(('/ /en /ja /login /register /forgot-password /terms /privacy /security-privacy /trial /en/trial /ja/trial /changelog /download /en/download /ja/download /status /select /language /language/english /language/japanese /curriculum /tools /finance /account /developer /recharge /admin /transfer /clipboard /knowledge /profile /clip-manifest /manifest.webmanifest').split(' '));
export function legacyKind(method,path) {
  if (path.includes('\\')||/%(?:2f|5c|2e|25|00|0a|0d)/i.test(path)||path.includes('//')) return null;
  if(path.startsWith('/api/')){
    if(!['GET','HEAD','POST','PUT','PATCH','DELETE','OPTIONS'].includes(method))return null;
    const parts=path.split('/');
    if(parts[2]==='internal')return parts.length===5 && internal.has(parts[3]) && parts[4]==='v1'?'api':null;
    return routes.has(parts[2])?'api':null;
  }
  if(!['GET','HEAD'].includes(method))return null;
  if(pages.has(path)||/^\/tools\/[a-z0-9-]+$/.test(path)||/^\/share\/(?:file|text|clipboard|room|qr|workflow|pk)\/[a-zA-Z0-9_-]+\/?$/.test(path)||/^\/u\/[a-zA-Z0-9-]{3,32}(?:\/blog(?:\/[a-zA-Z0-9-]{2,80})?|\/rss\.xml)?$/.test(path))return 'page';
  return null;
}
function validKey(env){return /^[a-f0-9]{64}$/.test(env.AERIS_COMPAT_KEY||'')}
const codec=new TextEncoder();
const key=(env,usage)=>crypto.subtle.importKey('raw',codec.encode(env.AERIS_COMPAT_KEY),{name:'HMAC',hash:'SHA-256'},false,[usage]);
function message(request) {
  const u=new URL(request.url);
  return codec.encode(JSON.stringify(['aeris-compat-v1',site,request.method,u.pathname,u.search,
    ...['X-Aeris-Hop-Time','X-Aeris-Client-IP','Origin','Sec-Fetch-Site','Cookie','Authorization','X-Session-Token','Sec-WebSocket-Protocol'].map(k=>request.headers.get(k))]));
}
export function hasHop(request){return reserved.some(k=>request.headers.has(k))}
export async function forwardLegacy(request,env){
  const url=new URL(request.url);
  if(url.origin!==site||hasHop(request)||!legacyKind(request.method,url.pathname))return new Response(null,{status:404});
  const ip=request.headers.get('CF-Connecting-IP');
  if(!validKey(env)||!/^[0-9a-f:.]{3,45}$/i.test(ip||''))return new Response(null,{status:503});
  if(request.headers.has('Upgrade')&&(url.pathname!=='/api/temporary/room/live'||request.headers.get('Upgrade').toLowerCase()!=='websocket'))return new Response(null,{status:400});
  url.hostname=new URL(upstream).hostname;
  const next=new Request(url,request);
  next.headers.delete('Host');
  next.headers.set(reserved[1],ip);
  next.headers.set(reserved[2],String(Date.now()));
  const tag=await crypto.subtle.sign('HMAC',await key(env,'sign'),message(next));
  next.headers.set(reserved[0],btoa(String.fromCharCode(...new Uint8Array(tag))));
  // Only this fixed service may receive a request. Never follow a redirect with credentials.
  const response=await fetch(next,{redirect:'manual'});
  if(response.status===101)return response;
  const headers=new Headers(response.headers);
  if(response.headers.get('set-cookie')||url.pathname.startsWith('/api/')) headers.set('Cache-Control','private, no-store, no-transform');
  if(headers.has('location')){
    const to=new URL(headers.get('location'),site);
    if(to.origin===upstream)to.hostname=new URL(site).hostname;
    if(to.origin!==site&&to.origin!=='https://aeris.thewyj.uk')return new Response(null,{status:502});
    headers.set('Location',to.href);
  }
  return new Response(response.body,{status:response.status,headers});
}
export async function restoreLegacy(request,env){
  const url=new URL(request.url),tag=request.headers.get(reserved[0]),time=request.headers.get(reserved[2]),ip=request.headers.get(reserved[1]);
  if(env.WYJ_ENVIRONMENT!=='production'||url.origin!==upstream||!validKey(env)||
    !legacyKind(request.method,url.pathname)||!/^[A-Za-z0-9+/]{43}=$/.test(tag||'')||
    !/^[0-9a-f:.]{3,45}$/i.test(ip||'')||!/^\d{13}$/.test(time||'')||Math.abs(Date.now()-Number(time))>30000)return null;
  const bytes=Uint8Array.from(atob(tag),c=>c.charCodeAt(0));
  if(!await crypto.subtle.verify('HMAC',await key(env,'verify'),bytes,message(request)))return null;
  url.hostname=new URL(site).hostname;
  const restored=new Request(url,request);
  for(const name of reserved)restored.headers.delete(name);
  restored.headers.set('Host',url.host);
  restored.headers.set('CF-Connecting-IP',ip);
  return restored;
}
