export interface Env { DB: D1Database; GITHUB_TOKEN?: string; GITHUB_REPOSITORY?: string; MEDIA?: R2Bucket }
export interface Admin { id: string; username: string }
const enc = new TextEncoder();
export const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
export const fail = (message: string, status = 400) => json({ error: message }, status);
export function safeEqual(a: string, b: string) { if (a.length !== b.length) return false; let v = 0; for (let i=0;i<a.length;i++) v |= a.charCodeAt(i)^b.charCodeAt(i); return v===0; }
export function b64(bytes: Uint8Array) { let s=""; for (const n of bytes) s+=String.fromCharCode(n); return btoa(s); }
export function unb64(s: string) { return Uint8Array.from(atob(s), c=>c.charCodeAt(0)); }
export async function sha256(s: string) { return b64(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))); }
export async function passwordHash(password: string, salt: string, iterations=100000) {
 const key=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);
 const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:unb64(salt),iterations},key,256);
 return b64(new Uint8Array(bits));
}
export function randomToken(bytes=32) { const data=new Uint8Array(bytes); crypto.getRandomValues(data); return b64(data).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,""); }
export function cookie(request: Request, name: string) { const raw=request.headers.get("Cookie")||""; return raw.split(";").map(v=>v.trim()).find(v=>v.startsWith(name+"="))?.slice(name.length+1) || ""; }
export function setCookie(token: string, maxAge: number) { return `__Host-fuwari_session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`; }
export function clearCookie() { return "__Host-fuwari_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0"; }
export function originOK(request: Request) { const origin=request.headers.get("Origin"); return !origin || origin===new URL(request.url).origin; }
export async function requireAdmin(request: Request, env: Env): Promise<Admin|null> {
 const token=cookie(request,"__Host-fuwari_session"); if(!token) return null;
 const hash=await sha256(token);
 const row=await env.DB.prepare("SELECT u.id,u.username FROM admin_sessions s JOIN admin_users u ON u.id=s.admin_id WHERE s.token_hash=? AND s.expires_at > datetime('now')").bind(hash).first<Admin>();
 return row||null;
}
export function slugify(input: string) { return input.normalize("NFKD").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g,"-").replace(/^-|-$/g,"").slice(0,100) || "post"; }
export function validText(v: unknown, max=20000) { return typeof v==="string" && v.length<=max; }
