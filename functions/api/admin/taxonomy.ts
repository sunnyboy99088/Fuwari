import { Env, fail, json, originOK, requireAdmin, slugify } from "../_lib";
export const onRequestGet: PagesFunction<Env> = async ({request,env}) => {
 if(!await requireAdmin(request,env)) return fail("请先登录",401);
 const [c,t]=await Promise.all([env.DB.prepare("SELECT id,name,slug FROM categories ORDER BY name").all(),env.DB.prepare("SELECT id,name,slug FROM tags ORDER BY name").all()]);
 return json({categories:c.results||[],tags:t.results||[]});
};
export const onRequestPost: PagesFunction<Env> = async ({request,env}) => {
 if(!originOK(request)) return fail("请求来源无效",403);
 if(!await requireAdmin(request,env)) return fail("请先登录",401);
 const b=await request.json().catch(()=>null) as {type?:string;name?:string}|null;
 if(!b || !["category","tag"].includes(b.type||"") || typeof b.name!=="string" || !b.name.trim() || b.name.length>50) return fail("名称不正确");
 const table=b.type==="category"?"categories":"tags";
 try { await env.DB.prepare(`INSERT INTO ${table}(id,name,slug) VALUES(?,?,?)`).bind(crypto.randomUUID(),b.name.trim(),slugify(b.name)).run(); }
 catch { return fail("名称已存在",409); }
 return json({ok:true});
};
export const onRequestDelete: PagesFunction<Env> = async ({request,env}) => {
 if(!originOK(request)) return fail("请求来源无效",403);
 if(!await requireAdmin(request,env)) return fail("请先登录",401);
 const b=await request.json().catch(()=>null) as {type?:string;id?:string}|null;
 if(!b || !["category","tag"].includes(b.type||"") || typeof b.id!=="string") return fail("参数错误");
 const table=b.type==="category"?"categories":"tags";
 await env.DB.prepare(`DELETE FROM ${table} WHERE id=?`).bind(b.id).run();
 return json({ok:true});
};
