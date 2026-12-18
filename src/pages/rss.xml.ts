import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";
import { siteConfig } from "@/config";

export const prerender = false;
const parser = new MarkdownIt({ html: true });

function stripInvalidXmlChars(str: string): string {
  return str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFDD0-\uFDEF\uFFFE\uFFFF]/g, "");
}

export async function GET(context: APIContext) {
  const db = (context.locals as any).runtime?.env?.DB;
  if (!db) return new Response("RSS 暂不可用：D1 数据库绑定未加载。", { status: 503 });

  const result = await db.prepare(
    "SELECT slug,title,description,content_markdown,published_at FROM posts WHERE status='published' AND published_at IS NOT NULL ORDER BY datetime(published_at) DESC LIMIT 50"
  ).all();

  const site = context.site ?? new URL("https://fuwari-9j9.pages.dev/");
  const response = await rss({
    title: siteConfig.title,
    description: siteConfig.subtitle || "No description",
    site,
    items: (result.results ?? []).map((post: any) => {
      const content = stripInvalidXmlChars(String(post.content_markdown || ""));
      const html = sanitizeHtml(parser.render(content), {
        allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "iframe"],
        allowedAttributes: {
          ...sanitizeHtml.defaults.allowedAttributes,
          img: ["src", "alt", "title", "width", "height", "loading"],
          iframe: ["src", "width", "height", "allow", "allowfullscreen", "frameborder", "loading", "referrerpolicy", "title"],
        },
        allowedIframeHostnames: ["www.youtube.com", "youtube.com", "www.youtube-nocookie.com", "player.bilibili.com"],
        transformTags: {
          img: (_tagName, attribs) => ({
            tagName: "img",
            attribs: { ...attribs, src: attribs.src ? new URL(attribs.src, site).href : "" },
          }),
        },
      });
      return {
        title: String(post.title),
        pubDate: new Date(String(post.published_at).replace(" ", "T") + (String(post.published_at).includes("Z") ? "" : "Z")),
        description: String(post.description || ""),
        link: `/posts/${encodeURIComponent(String(post.slug))}/`,
        content: html,
      };
    }),
    customData: `<language>${siteConfig.lang}</language>`,
  });
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  return response;
}
