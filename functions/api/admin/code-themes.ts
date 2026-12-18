import { Env, fail, json, originOK, requireAdmin } from "../_lib";

type ThemeBody = { id?: unknown; name?: unknown; theme?: unknown };
const validColor = (value: unknown) => typeof value === "string" && /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s,.%]+\)|hsla?\([\d\s,.%deg]+\))$/.test(value);
function normalizeTheme(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, any>;
  if (typeof v.name !== "string" || v.name.length > 100) return null;
  if (!["dark", "light"].includes(v.type)) return null;
  if (!v.colors || typeof v.colors !== "object" || Array.isArray(v.colors)) return null;
  const colors = Object.entries(v.colors);
  if (colors.length > 300 || colors.some(([k,c]) => k.length > 120 || !validColor(c))) return null;
  if (v.tokenColors !== undefined && !Array.isArray(v.tokenColors)) return null;
  const tokenColors = (v.tokenColors || []).slice(0, 500);
  for (const item of tokenColors) {
    if (!item || typeof item !== "object" || !item.settings || typeof item.settings !== "object") return null;
    if (item.scope !== undefined && !(typeof item.scope === "string" || Array.isArray(item.scope) && item.scope.every((x:any)=>typeof x==="string"))) return null;
    for (const [key,color] of Object.entries(item.settings)) {
      if (["foreground","background"].includes(key) && !validColor(color)) return null;
      if (key === "fontStyle" && (typeof color !== "string" || color.length > 80)) return null;
    }
  }
  return { name: v.name, type: v.type, colors: v.colors, tokenColors };
}
export const onRequestGet: PagesFunction<Env> = async ({request,env}) => {
  if (!await requireAdmin(request,env)) return fail("请先登录",401);
  const rows = await env.DB.prepare("SELECT id,name,theme_json,created_at,updated_at FROM code_themes ORDER BY name COLLATE NOCASE").all<any>();
  return json({themes:(rows.results||[]).map((r:any)=>({id:r.id,name:r.name,theme:JSON.parse(r.theme_json),created_at:r.created_at,updated_at:r.updated_at}))});
};
export const onRequestPost: PagesFunction<Env> = async ({request,env}) => {
  if (!originOK(request)) return fail("请求来源无效",403);
  if (!await requireAdmin(request,env)) return fail("请先登录",401);
  const body = await request.json().catch(()=>null) as ThemeBody|null;
  const name = typeof body?.name==="string" ? body.name.trim() : "";
  const theme = normalizeTheme(body?.theme);
  if (!name || name.length>60 || !theme) return fail("主题名称或 VS Code 主题 JSON 格式不正确");
  const id = "custom-"+crypto.randomUUID();
  try {
    await env.DB.prepare("INSERT INTO code_themes(id,name,theme_json) VALUES(?,?,?)").bind(id,name,JSON.stringify(theme)).run();
    return json({ok:true,id,name,theme},201);
  } catch(e) { console.error("Create code theme failed",e); return fail("主题保存失败",500); }
};
export const onRequestPut: PagesFunction<Env> = async ({request,env}) => {
  if (!originOK(request)) return fail("请求来源无效",403);
  if (!await requireAdmin(request,env)) return fail("请先登录",401);
  const body = await request.json().catch(()=>null) as ThemeBody|null;
  const id = typeof body?.id==="string" && /^custom-[a-f0-9-]{36}$/.test(body.id) ? body.id : "";
  const name = typeof body?.name==="string" ? body.name.trim() : "";
  const theme = normalizeTheme(body?.theme);
  if (!id || !name || name.length>60 || !theme) return fail("主题信息格式不正确");
  const result = await env.DB.prepare("UPDATE code_themes SET name=?,theme_json=?,updated_at=datetime('now') WHERE id=?").bind(name,JSON.stringify(theme),id).run();
  if (!result.meta.changes) return fail("主题不存在",404);
  return json({ok:true,id,name,theme});
};
export const onRequestDelete: PagesFunction<Env> = async ({request,env}) => {
  if (!originOK(request)) return fail("请求来源无效",403);
  if (!await requireAdmin(request,env)) return fail("请先登录",401);
  const body = await request.json().catch(()=>null) as {id?:unknown}|null;
  const id = typeof body?.id==="string" && /^custom-[a-f0-9-]{36}$/.test(body.id) ? body.id : "";
  if (!id) return fail("主题编号无效");
  await env.DB.prepare("DELETE FROM code_themes WHERE id=?").bind(id).run();
  return json({ok:true});
};
