import { Env, fail, json, originOK, passwordHash, randomToken, sha256, safeEqual } from "../_lib";
export const onRequestPost: PagesFunction<Env> = async ({request,env}) => {
 if(!originOK(request)) return fail("请求来源无效",403);
 const body=await request.json().catch(()=>null) as {username?:string;password?:string}|null;
 if(!body || typeof body.username!=="string" || typeof body.password!=="string" || body.password.length>128) return fail("用户名或密码错误",401);
 const key=await sha256(body.username+"|"+(request.headers.get("CF-Connecting-IP")||"unknown"));
 const now=Date.now();
 await env.DB.prepare("DELETE FROM login_attempts WHERE attempted_at < datetime('now','-1 hour')").run();
 const attempts=await env.DB.prepare("SELECT COUNT(*) AS n FROM login_attempts WHERE attempt_key=? AND attempted_at > datetime('now','-15 minutes')").bind(key).first<{n:number}>();
 if((attempts?.n||0)>=8) return fail("尝试次数过多，请 15 分钟后再试",429);
 const user=await env.DB.prepare("SELECT id,username,password_hash,password_salt,password_iterations FROM admin_users WHERE username=?").bind(body.username).first<{id:string;username:string;password_hash:string;password_salt:string;password_iterations:number}>();
 const calculated=user?await passwordHash(body.password,user.password_salt,user.password_iterations):await passwordHash(body.password,"AAAAAAAAAAAAAAAAAAAAAA==");
 if(!user || !safeEqual(calculated,user.password_hash)) {
  await env.DB.prepare("INSERT INTO login_attempts(attempt_key,attempted_at) VALUES(?,datetime('now'))").bind(key).run();
  return fail("用户名或密码错误",401);
 }
 await env.DB.prepare("DELETE FROM login_attempts WHERE attempt_key=?").bind(key).run();
 const token=randomToken(), tokenHash=await sha256(token);
 await env.DB.prepare("INSERT INTO admin_sessions(id,admin_id,token_hash,expires_at) VALUES(?,?,?,datetime('now','+7 days'))").bind(crypto.randomUUID(),user.id,tokenHash).run();
 return new Response(JSON.stringify({ok:true,username:user.username}),{headers:{"content-type":"application/json","set-cookie":`__Host-fuwari_session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800`,"cache-control":"no-store"}});
};
