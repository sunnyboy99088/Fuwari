import { Env, fail, json, originOK, requireAdmin, slugify, validText } from "../../_lib";
export const onRequestPut: PagesFunction<Env> = async ({request,env,params}) => {
 if(!originOK(request)) return fail("请求来源无效",403);
 if(!await requireAdmin(request,env)) return fail("请先登录",401);
 const b=await request.json().catch(()=>null) as Record<string,unknown>|null;
 if(!b || !validText(b.title,200) || !b.title.trim() || !validText(b.content_markdown,200000) || !validText(b.description,1000) || !validText(b.cover_image,2000) || !validText(b.category,100) || !Array.isArray(b.tags) || b.tags.length>30 || !b.tags.every(x=>typeof x==="string"&&x.length<=50)) return fail("文章内容格式不正确");
 const slug=slugify(typeof b.slug==="string"&&b.slug.trim()?b.slug:b.title as string), status=b.status==="published"?"published":"draft";
 try {
  const r=await env.DB.prepare("UPDATE posts SET slug=?,title=?,description=?,content_markdown=?,cover_image=?,category=?,tags_json=?,status=?,published_at=CASE WHEN ?='published' THEN COALESCE(published_at,datetime('now')) ELSE NULL END,updated_at=datetime('now') WHERE id=?").bind(slug,b.title.trim(),b.description||"",b.content_markdown,b.cover_image||"",b.category||"",JSON.stringify(b.tags),status,status,params.id).run();
  if(!r.meta.changes) return fail("文章不存在",404);
 } catch { return fail("文章别名已存在，请修改别名",409); }
 return json({ok:true,slug});
};
export const onRequestDelete: PagesFunction<Env> = async ({request,env,params}) => {
 if(!originOK(request)) return fail("请求来源无效",403);
 if(!await requireAdmin(request,env)) return fail("请先登录",401);
 const r=await env.DB.prepare("DELETE FROM posts WHERE id=?").bind(params.id).run();
 return r.meta.changes?json({ok:true}):fail("文章不存在",404);
};
