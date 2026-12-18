import { Env, fail, json, originOK, requireAdmin, slugify, validText } from "../_lib";

type Body = Record<string, unknown>;
function parsePost(b: Body | null) {
  if (!b || !validText(b.title, 200) || !b.title.trim() ||
      !validText(b.content_markdown, 200000) ||
      !validText(b.description, 1000) || !validText(b.cover_image, 2000) ||
      !validText(b.category, 100) || !Array.isArray(b.tags) ||
      b.tags.length > 30 || !b.tags.every(x => typeof x === "string" && x.length <= 50)) return null;
  const rawSlug = typeof b.slug === "string" && b.slug.trim() ? b.slug : b.title;
  const slug = slugify(rawSlug as string);
  if (!slug || slug.length > 100) return null;
  return {
    title: b.title.trim(), slug,
    description: (b.description as string) || "",
    content_markdown: b.content_markdown as string,
    cover_image: (b.cover_image as string) || "",
    category: (b.category as string) || "",
    tags: b.tags as string[],
    status: b.status === "published" ? "published" as const : "draft" as const,
    published: typeof b.published === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.published) ? b.published : undefined,
  };
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  if (!await requireAdmin(request, env)) return fail("请先登录", 401);
  const rows = await env.DB.prepare("SELECT id,slug,title,description,cover_image,category,tags_json,status,published_at,created_at,updated_at,is_pinned,is_featured FROM posts ORDER BY is_pinned DESC, updated_at DESC").all();
  return json({ posts: rows.results || [] });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!originOK(request)) return fail("请求来源无效", 403);
  if (!await requireAdmin(request, env)) return fail("请先登录", 401);
  const post = parsePost(await request.json().catch(() => null) as Body | null);
  if (!post) return fail("文章内容格式不正确");
  const id = crypto.randomUUID();
  const exists = await env.DB.prepare("SELECT id FROM posts WHERE slug=?").bind(post.slug).first();
  if (exists) return fail("文章别名已存在，请修改别名", 409);
  try {
    await env.DB.prepare("INSERT INTO posts(id,slug,title,description,content_markdown,cover_image,category,tags_json,status,published_at) VALUES(?,?,?,?,?,?,?,?,?,CASE WHEN ?='published' THEN COALESCE(?,datetime('now')) ELSE NULL END)")
      .bind(id, post.slug, post.title, post.description, post.content_markdown, post.cover_image, post.category, JSON.stringify(post.tags), post.status, post.status, post.published || null).run();
    return json({ ok: true, id, slug: post.slug }, 201);
  } catch (error) {
    console.error("CMS create post failed", error);
    return fail("文章保存到数据库失败", 500);
  }
};
