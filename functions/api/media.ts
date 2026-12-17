import type { Env } from "./_lib";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.MEDIA) return new Response("Media storage unavailable", { status: 503 });
  const key = new URL(request.url).searchParams.get("key") || "";
  const parts = key.split("/");
  const file = parts.pop() || "";
  const dot = file.lastIndexOf(".");
  const name = file.slice(0, dot);
  const ext = file.slice(dot + 1).toLowerCase();
  const safePath = parts.length === 3 && parts[0] === "uploads" && parts.slice(1).every(part => /^[A-Za-z0-9_-]+$/.test(part));
  const safeFile = /^[A-Za-z0-9_-]+$/.test(name) && ["jpg", "png", "webp", "gif", "avif"].includes(ext);
  if (!safePath || !safeFile) return new Response("Not found", { status: 404 });
  const object = await env.MEDIA.get(key);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");
  return new Response(object.body, { headers });
};
