import { Env, fail, json, originOK, requireAdmin, slugify, validText } from "../../_lib";
import { buildPostMarkdown, deletePostFromGitHub, readPostFromGitHub, writePostToGitHub } from "../../_github";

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
    published: typeof b.published === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(b.published) ? b.published : undefined,
  };
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env, params }) => {
  if (!await requireAdmin(request, env)) return fail("请先登录", 401);
  const post = await env.DB.prepare("SELECT id,slug,title,description,content_markdown,cover_image,category,tags_json,status,published_at,created_at,updated_at FROM posts WHERE id=?").bind(params.id).first<Record<string, unknown>>();
  if (!post) return fail("文章不存在", 404);
  let tags: string[] = [];
  try { tags = JSON.parse(String(post.tags_json || "[]")); } catch {}
  return json({ post: { ...post, tags } });
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env, params }) => {
  if (!originOK(request)) return fail("请求来源无效", 403);
  if (!await requireAdmin(request, env)) return fail("请先登录", 401);
  const post = parsePost(await request.json().catch(() => null) as Body | null);
  if (!post) return fail("文章内容格式不正确");
  const current = await env.DB.prepare("SELECT id,slug,published_at FROM posts WHERE id=?").bind(params.id).first<{id:string;slug:string;published_at:string|null}>();
  if (!current) return fail("文章不存在", 404);
  const collision = await env.DB.prepare("SELECT id FROM posts WHERE slug=? AND id<>?").bind(post.slug, params.id).first();
  if (collision) return fail("文章别名已被其他文章使用", 409);
  try {
    let existing;
    try { existing = await readPostFromGitHub(env, current.slug); } catch {}
    const saved = await writePostToGitHub(env, post.slug, buildPostMarkdown(post), post.slug === current.slug ? existing?.sha : undefined);
    if (post.slug !== current.slug && existing) {
      await deletePostFromGitHub(env, current.slug);
    }
    await env.DB.prepare("UPDATE posts SET slug=?,title=?,description=?,content_markdown=?,cover_image=?,category=?,tags_json=?,status=?,published_at=CASE WHEN ?='published' THEN COALESCE(published_at,datetime('now')) ELSE NULL END,updated_at=datetime('now') WHERE id=?")
      .bind(post.slug, post.title, post.description, post.content_markdown, post.cover_image, post.category, JSON.stringify(post.tags), post.status, post.status, params.id).run();
    return json({ ok: true, slug: post.slug, commit: saved.commit, path: saved.path });
  } catch (error) {
    console.error("CMS update post failed", error);
    return fail(error instanceof Error ? error.message : "文章更新失败", 502);
  }
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env, params }) => {
  if (!originOK(request)) return fail("请求来源无效", 403);
  if (!await requireAdmin(request, env)) return fail("请先登录", 401);
  const current = await env.DB.prepare("SELECT id,slug FROM posts WHERE id=?").bind(params.id).first<{id:string;slug:string}>();
  if (!current) return fail("文章不存在", 404);
  try {
    await deletePostFromGitHub(env, current.slug);
    await env.DB.prepare("DELETE FROM posts WHERE id=?").bind(params.id).run();
    return json({ ok: true, slug: current.slug });
  } catch (error) {
    console.error("CMS delete post failed", error);
    return fail(error instanceof Error ? error.message : "文章删除失败", 502);
  }
};
