import { Env, fail, json, originOK, requireAdmin, slugify, validText } from "../_lib";
export const onRequestGet: PagesFunction<Env> = async ({request,env}) => {
 if(!await requireAdmin(request,env)) return fail("请先登录",401);
 const rows=await env.DB.prepare("SELECT id,slug,title,description,cover_image,category,tags_json,status,published_at,created_at,updated_at FROM posts ORDER BY updated_at DESC").all();
 return json({posts:rows.results||[]});
};
export const onRequestPost: PagesFunction<Env> = async ({request,env}) => {
 if(!originOK(request)) return fail("请求来源无效",403);
 if(!await requireAdmin(request,env)) return fail("请先登录",401);
 const b=await request.json().catch(()=>null) as Record<string,unknown>|null;
 if(!b || !validText(b.title,200) || !b.title.trim() || !validText(b.content_markdown,200000) || !validText(b.description,1000) || !validText(b.cover_image,2000) || !validText(b.category,100) || !Array.isArray(b.tags) || b.tags.length>30 || !b.tags.every(x=>typeof x==="string"&&x.length<=50)) return fail("文章内容格式不正确");
 const id=crypto.randomUUID(), slug=slugify(typeof b.slug==="string"&&b.slug.trim()?b.slug:b.title as string);
 const status=b.status==="published"?"published":"draft";
 try {
  await env.DB.prepare("INSERT INTO posts(id,slug,title,description,content_markdown,cover_image,category,tags_json,status,published_at) VALUES(?,?,?,?,?,?,?,?,?,CASE WHEN ?='published' THEN datetime('now') ELSE NULL END)").bind(id,slug,b.title.trim(),b.description||"",b.content_markdown,b.cover_image||"",b.category||"",JSON.stringify(b.tags),status,status).run();
 } catch { return fail("文章别名已存在，请修改别名",409); }
 return json({ok:true,id,slug},201);
};
