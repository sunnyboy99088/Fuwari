import type { Env } from "./_lib";

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function excerptFor(markdown: string, term: string): string {
  const plain = markdown
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_~`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const index = plain.toLocaleLowerCase().indexOf(term.toLocaleLowerCase());
  const start = Math.max(0, (index < 0 ? 0 : index) - 65);
  const snippet = plain.slice(start, start + 180);
  if (index < 0) return escapeHtml(snippet);
  const local = index - start;
  return escapeHtml(snippet.slice(0, local)) +
    "<mark>" + escapeHtml(snippet.slice(local, local + term.length)) + "</mark>" +
    escapeHtml(snippet.slice(local + term.length));
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const term = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) || "";
  if (term.length < 1) return Response.json({ results: [] }, { headers: { "Cache-Control": "no-store" } });
  const escaped = term.replace(/[\\%_]/g, "\\$&");
  const pattern = `%${escaped}%`;
  const rows = await env.DB.prepare(
    "SELECT slug,title,description,content_markdown FROM posts WHERE status='published' AND published_at IS NOT NULL AND (title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' OR content_markdown LIKE ? ESCAPE '\\') ORDER BY datetime(published_at) DESC LIMIT 10"
  ).bind(pattern, pattern, pattern).all<{slug:string;title:string;description:string;content_markdown:string}>();
  const results = (rows.results ?? []).map(post => ({
    url: `/posts/${encodeURIComponent(post.slug)}/`,
    meta: { title: post.title },
    excerpt: excerptFor(`${post.description || ""} ${post.content_markdown || ""}`, term),
  }));
  return Response.json({ results }, { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" } });
};
