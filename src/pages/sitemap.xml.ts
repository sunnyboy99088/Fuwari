import type { APIRoute } from "astro";

export const prerender = false;

const escapeXml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export const GET: APIRoute = async ({ locals, site }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db) return new Response("Sitemap 暂不可用", { status: 503 });

  const result = await db.prepare(
    "SELECT slug,updated_at FROM posts WHERE status='published' AND published_at IS NOT NULL ORDER BY datetime(published_at) DESC"
  ).all<{slug:string;updated_at:string}>();
  const base = site ?? new URL("https://fuwari-9j9.pages.dev/");
  const staticUrls = [new URL("/", base).href, new URL("/archive/", base).href];
  const entries = [
    ...staticUrls.map((loc) => `<url><loc>${escapeXml(loc)}</loc></url>`),
    ...(result.results ?? []).map((post) => {
      const loc = new URL(`/posts/${encodeURIComponent(post.slug)}/`, base).href;
      const lastmod = post.updated_at ? new Date(post.updated_at.replace(" ", "T") + (post.updated_at.includes("Z") ? "" : "Z")).toISOString() : "";
      return `<url><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;
    }),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join("")}</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" } });
};
