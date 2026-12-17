import type { Env } from "../api/_lib";

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  if (!env.MEDIA) return new Response("Media storage unavailable", { status: 503 });
  const key = String(params.key || "");
  if (!key || key.includes("..") || key.startsWith("/") || key.includes("\\")) return new Response("Not found", { status: 404 });
  const object = await env.MEDIA.get(key);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");
  return new Response(object.body, { headers });
};
