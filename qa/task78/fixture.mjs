import {upsertMyProfile,createMyPost,publishMyPost} from "../../functions/_lib/task50-profile-service.mjs";
export async function seedStudy(env) {
  const author={id:"t40base",role:"user"};
  const where={handle:"atlas-study",slug:"biology"};
  await upsertMyProfile(env,author,{handle:where.handle,display_name:"Atlas",bio:"https://hidden.invalid/",
    show_bio:false,is_public:true,allow_search_index:true,confirm_public:true,show_rss:true});
  const make = async (slug,visibility,category="aeris-word-list",content="cell — 细胞 — 細胞\n\nheart — 心脏 — 心臓") => {
    const { post } = await createMyPost(env,author,{slug,title:"Biology · 生物",visibility,allow_search_index:visibility==="public",category,content_md:content});
    await publishMyPost(env,author,post.id,{visibility,allow_search_index:visibility==="public"});
    return post.id;
  };
  return {author,where,make,id:await make(where.slug,"public")};
}
