interface Env { DB: D1Database; MEDIA?: R2Bucket }

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    if (!env.DB) {
      return Response.json({ ok: false, stage: "d1-binding-missing" }, { status: 500 });
    }
    const result = await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM posts WHERE status = 'published'"
    ).first<{ count: number }>();

    return Response.json({
      ok: true,
      execution: "cloudflare-pages-function",
      d1: "connected",
      publishedPosts: result?.count ?? 0,
      r2: env.MEDIA ? "connected" : "not-bound",
    }, {
      headers: { "cache-control": "no-store" },
    });
  } catch (error) {
    return Response.json({
      ok: false,
      stage: "d1-query-failed",
      error: error instanceof Error ? error.message : String(error),
    }, { status: 500 });
  }
};
