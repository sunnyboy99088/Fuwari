import { Env, fail, json, requireAdmin } from "../_lib";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  if (!await requireAdmin(request, env)) return fail("请先登录", 401);
  const url = new URL(request.url);
  const term = (url.searchParams.get("q") || "").trim().slice(0, 80);
  const page = Math.max(1, Math.min(10000, Number(url.searchParams.get("page")) || 1));
  const limit = 10;
  if (!term) return json({ posts: [], total: 0, page, pages: 1 });
  const escaped = term.replace(/[\\%_]/g, "\\$&");
  const pattern = "%" + escaped + "%";
  const where = "(title LIKE ? ESCAPE '\\\\' OR description LIKE ? ESCAPE '\\\\' OR content_markdown LIKE ? ESCAPE '\\\\' OR category LIKE ? ESCAPE '\\\\' OR tags_json LIKE ? ESCAPE '\\\\' OR slug LIKE ? ESCAPE '\\\\')";
  const values = [pattern, pattern, pattern, pattern, pattern, pattern];
  const count = await env.DB.prepare("SELECT COUNT(*) AS total FROM posts WHERE " + where).bind(...values).first<{ total: number }>();
  const total = Number(count?.total || 0);
  const rows = await env.DB.prepare("SELECT id,slug,title,description,cover_image,category,tags_json,status,published_at,created_at,updated_at,is_pinned,is_featured FROM posts WHERE " + where + " ORDER BY is_pinned DESC, updated_at DESC LIMIT ? OFFSET ?")
    .bind(...values, limit, (page - 1) * limit).all();
  return json({ posts: rows.results || [], total, page, pages: Math.max(1, Math.ceil(total / limit)) });
};
