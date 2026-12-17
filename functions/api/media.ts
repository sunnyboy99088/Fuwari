import type { Env } from "./_lib";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.MEDIA) return new Response("Media storage unavailable", { status: 503 });
  const key = new URL(request.url).searchParams.get("key") || "";
  if (!/^uploads\\/[A-Za-z0-9/_-]+\\.(?:jpg|png|webp|gif|avif)$/.test(key) || key.includes("..")) {
    return new Response("Not found", { status: 404 });
  }
  const object = await env.MEDIA.get(key);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");
  return new Response(object.body, { headers });
};
