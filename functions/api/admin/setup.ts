import { Env, fail, originOK, passwordHash, randomToken, sha256, safeEqual, b64 } from "../_lib";
const BOOTSTRAP_KEY_HASH = "2gLgy0m7Chccw/fHjWahSUY9jaMnjVsj49DquXQGD2c=";
export const onRequestPost: PagesFunction<Env> = async ({request,env}) => {
 try {
  if(!originOK(request)) return fail("请求来源无效",403);
  const body=await request.json().catch(()=>null) as {setupKey?:string;username?:string;password?:string}|null;
  if(!body || typeof body.setupKey!=="string" || typeof body.username!=="string" || typeof body.password!=="string") return fail("请完整填写初始化信息");
  if(!/^[a-zA-Z0-9_]{3,32}$/.test(body.username)) return fail("用户名需为 3-32 位字母、数字或下划线");
  if(body.password.length<6 || body.password.length>12) return fail("初始化密码长度必须为 6-12 位");
  if(!safeEqual(await sha256(body.setupKey),BOOTSTRAP_KEY_HASH)) return fail("初始化密钥无效或已使用",403);
  const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM admin_users").first<{n:number}>();
  if((count?.n||0)>0) return fail("管理员已初始化，请直接登录",409);
  const salt=b64(crypto.getRandomValues(new Uint8Array(16))), hash=await passwordHash(body.password,salt,100000);
  const id=crypto.randomUUID(), token=randomToken(), tokenHash=await sha256(token);
  await env.DB.batch([
   env.DB.prepare("INSERT INTO admin_users(id,username,password_hash,password_salt,password_iterations) VALUES(?,?,?,?,100000)").bind(id,body.username,hash,salt),
   env.DB.prepare("INSERT INTO admin_sessions(id,admin_id,token_hash,expires_at) VALUES(?,?,?,datetime('now','+7 days'))").bind(crypto.randomUUID(),id,tokenHash)
  ]);
  return new Response(JSON.stringify({ok:true,username:body.username}),{headers:{"content-type":"application/json","set-cookie":`__Host-fuwari_session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800`,"cache-control":"no-store"}});
 } catch(error) {
  console.error("Fuwari admin setup failed:",error);
  const detail = error instanceof Error ? error.message : String(error);
  return fail("初始化失败，服务器错误详情：" + detail,500);
 }
};
