import MarkdownIt from "markdown-it";

interface Heading {
  depth: number;
  slug: string;
  text: string;
}

const markdown = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: false,
  typographer: false,
});

const slugCounts = new Map<string, number>();

markdown.renderer.rules.heading_open = (tokens, index, options, env, self) => {
  const token = tokens[index];
  const inline = tokens[index + 1];
  const text = inline?.content || "";
  const base = text
    .toLowerCase()
    .normalize("NFKC")
    .trim()
    .replace(/[`*_~]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-") || "section";
  const count = slugCounts.get(base) || 0;
  slugCounts.set(base, count + 1);
  const slug = count ? `${base}-${count}` : base;
  token.attrSet("id", slug);
  (env.headings ||= []).push({ depth: Number(token.tag.slice(1)), slug, text });
  return self.renderToken(tokens, index, options);
};

markdown.renderer.rules.link_open = (tokens, index, options, env, self) => {
  const token = tokens[index];
  const href = token.attrGet("href") || "";
  if (/^https?:\/\//i.test(href)) {
    token.attrSet("target", "_blank");
    token.attrSet("rel", "noopener noreferrer");
  }
  return self.renderToken(tokens, index, options);
};

export async function renderDynamicMarkdown(source: string) {
  const env: { headings?: Heading[] } = {};
  slugCounts.clear();
  const code = markdown.render(source || "", env);
  return {
    code,
    metadata: { headings: env.headings || [] },
  };
}
