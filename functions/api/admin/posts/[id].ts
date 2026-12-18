import { Env, fail, json, originOK, requireAdmin, slugify, validText } from "../../_lib";

type Body = Record<string, unknown>;
function parsePost(b: Body | null) {
  if (!b || !validText(b.title, 200) || !b.title.trim() ||
      !validText(b.content_markdown, 200000) ||
      !validText(b.description, 1000) || !validText(b.cover_image, 2000) ||
      !validText(b.category, 100) || !Array.isArray(b.tags) ||
      b.tags.length > 30 || !b.tags.every(x => typeof x === "string" && x.length <= 50)) return null;
  return {
    title: b.title.trim(),
    slug: slugify(typeof b.slug === "string" && b.slug.trim() ? b.slug : b.title as string),
    description: (b.description as string) || "",
    content_markdown: b.content_markdown as string,
    cover_image: (b.cover_image as string) || "",
    category: (b.category as string) || "",
    tags: b.tags as string[],
    status: b.status === "published" ? "published" as const : "draft" as const,
    published: typeof b.published === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.published) ? b.published : undefined,
  };
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env, params }) => {
  if (!await requireAdmin(request, env)) return fail("请先登录", 401);
  const post = await env.DB.prepare("SELECT id,slug,title,description,content_markdown,cover_image,category,tags_json,status,published_at,created_at,updated_at,is_pinned,is_featured FROM posts WHERE id=?").bind(params.id).first<Record<string, unknown>>();
  if (!post) return fail("文章不存在", 404);
  let tags: string[] = [];
  try { tags = JSON.parse(String(post.tags_json || "[]")); } catch {}
  return json({ post: { ...post, tags } });
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env, params }) => {
  if (!originOK(request)) return fail("请求来源无效", 403);
  if (!await requireAdmin(request, env)) return fail("请先登录", 401);
  const post = parsePost(await request.json().catch(() => null) as Body | null);
  if (!post || !post.slug || post.slug.length > 100) return fail("文章内容格式不正确");
  const current = await env.DB.prepare("SELECT id FROM posts WHERE id=?").bind(params.id).first<{id:string}>();
  if (!current) return fail("文章不存在", 404);
  const collision = await env.DB.prepare("SELECT id FROM posts WHERE slug=? AND id<>?").bind(post.slug, params.id).first();
  if (collision) return fail("文章别名已被其他文章使用", 409);
  try {
    await env.DB.prepare("UPDATE posts SET slug=?,title=?,description=?,content_markdown=?,cover_image=?,category=?,tags_json=?,status=?,published_at=CASE WHEN ?='published' THEN COALESCE(?,published_at,datetime('now')) ELSE NULL END,updated_at=datetime('now') WHERE id=?")
      .bind(post.slug, post.title, post.description, post.content_markdown, post.cover_image, post.category, JSON.stringify(post.tags), post.status, post.status, post.published || null, params.id).run();
    return json({ ok: true, slug: post.slug });
  } catch (error) {
    console.error("CMS update post failed", error);
    return fail("文章更新失败", 500);
  }
};


export const onRequestPatch: PagesFunction<Env> = async ({ request, env, params }) => {
  if (!originOK(request)) return fail("请求来源无效", 403);
  if (!await requireAdmin(request, env)) return fail("请先登录", 401);
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || (typeof body.is_pinned !== "boolean" && typeof body.is_featured !== "boolean" && body.status !== "published")) return fail("标记参数无效");
  const current = await env.DB.prepare("SELECT id FROM posts WHERE id=?").bind(params.id).first();
  if (!current) return fail("文章不存在", 404);
  const updates: string[] = [];
  const values: number[] = [];
  if (typeof body.is_pinned === "boolean") { updates.push("is_pinned=?"); values.push(body.is_pinned ? 1 : 0); }
  if (typeof body.is_featured === "boolean") { updates.push("is_featured=?"); values.push(body.is_featured ? 1 : 0); }
  if (body.status === "published") { updates.push("status='published'"); updates.push("published_at=COALESCE(published_at,datetime('now'))"); }
  await env.DB.prepare("UPDATE posts SET " + updates.join(",") + ",updated_at=datetime('now') WHERE id=?").bind(...values, params.id).run();
  return json({ ok: true });
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env, params }) => {
  if (!originOK(request)) return fail("请求来源无效", 403);
  if (!await requireAdmin(request, env)) return fail("请先登录", 401);
  const current = await env.DB.prepare("SELECT id FROM posts WHERE id=?").bind(params.id).first<{id:string}>();
  if (!current) return fail("文章不存在", 404);
  await env.DB.prepare("DELETE FROM posts WHERE id=?").bind(params.id).run();
  return json({ ok: true });
};
