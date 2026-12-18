import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeComponents from "rehype-components";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import remarkDirective from "remark-directive";
import remarkGithubAdmonitionsToDirectives from "remark-github-admonitions-to-directives";
import remarkMath from "remark-math";
import remarkSectionize from "remark-sectionize";
import { AdmonitionComponent } from "../plugins/rehype-component-admonition.mjs";
import { GithubCardComponent } from "../plugins/rehype-component-github-card.mjs";
import { parseDirectiveNode } from "../plugins/remark-directive-rehype.js";
import { remarkExcerpt } from "../plugins/remark-excerpt.js";

const processorPromise = createMarkdownProcessor({
  remarkPlugins: [
    remarkMath,
    remarkExcerpt,
    remarkGithubAdmonitionsToDirectives,
    remarkDirective,
    remarkSectionize,
    parseDirectiveNode,
  ],
  rehypePlugins: [
    rehypeKatex,
    rehypeSlug,
    [rehypeComponents, {
      components: {
        github: GithubCardComponent,
        note: (x, y) => AdmonitionComponent(x, y, "note"),
        tip: (x, y) => AdmonitionComponent(x, y, "tip"),
        important: (x, y) => AdmonitionComponent(x, y, "important"),
        caution: (x, y) => AdmonitionComponent(x, y, "caution"),
        warning: (x, y) => AdmonitionComponent(x, y, "warning"),
      },
    }],
    [rehypeAutolinkHeadings, {
      behavior: "append",
      properties: { className: ["anchor"] },
      content: {
        type: "element",
        tagName: "span",
        properties: { className: ["anchor-icon"], "data-pagefind-ignore": true },
        children: [{ type: "text", value: "#" }],
      },
    }],
  ],
});

export async function renderDynamicMarkdown(markdown: string) {
  const processor = await processorPromise;
  return processor.render(markdown);
}
