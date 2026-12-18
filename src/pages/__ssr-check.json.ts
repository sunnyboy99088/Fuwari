import type { APIRoute } from "astro";

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const runtime = (locals as any).runtime;
  const env = runtime?.env;
  if (!env?.DB) {
    return new Response(JSON.stringify({ ok: false, stage: "runtime-env-missing", hasRuntime: !!runtime, hasEnv: !!env }), {
      status: 500,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  }
  const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM posts WHERE status = 'published'").first();
  return new Response(JSON.stringify({ ok: true, adapter: "astro-cloudflare-pages-directory", db: true, media: !!env.MEDIA, publishedPosts: row?.count ?? 0 }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
};
