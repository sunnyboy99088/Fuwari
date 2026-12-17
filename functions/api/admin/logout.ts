import { Env, cookie, fail, json, originOK, sha256, clearCookie } from "../_lib";
export const onRequestPost: PagesFunction<Env> = async ({request,env}) => {
 if(!originOK(request)) return fail("请求来源无效",403);
 const token=cookie(request,"__Host-fuwari_session");
 if(token) await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(await sha256(token)).run();
 return new Response(JSON.stringify({ok:true}),{headers:{"content-type":"application/json","set-cookie":clearCookie(),"cache-control":"no-store"}});
};
