import { featureFlags } from "./_lib/cloudflare-foundation.mjs";

// Only the opted-in manifest is dynamic. Keep the signed offline manifest byte-for-byte intact.
export async function onRequestGet({env,request}) {
  if(env.TASK83_CLIP!=="1"||!featureFlags(env).task48Knowledge)return new Response(null,{status:404,headers:{"Cache-Control":"no-store"}});
  const base=await env.ASSETS.fetch(new URL("/manifest.webmanifest",request.url).href);
  if(!base.ok)return new Response(null,{status:503});
  const manifest=await base.json();
  manifest.share_target={
    action:"/clip-target",method:"POST",enctype:"multipart/form-data",
    params:{title:"title",text:"text",url:"url",files:[{name:"image",accept:["image/png","image/jpeg"]}]}
  };
  return new Response(JSON.stringify(manifest),{headers:{"Content-Type":"application/manifest+json","Cache-Control":"no-store"}});
}
