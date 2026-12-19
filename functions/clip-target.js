// Never parse, echo, cache or save a multipart share if its local Service Worker was unavailable.
export function onRequestPost({request}){
  return new Response(null,{status:303,headers:{
    Location:new URL("/knowledge?clip83=error",request.url).href,
    "Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"
  }});
}
