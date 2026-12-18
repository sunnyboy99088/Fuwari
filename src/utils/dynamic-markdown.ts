import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import rehypeExpressiveCode from "rehype-expressive-code";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeComponents from "rehype-components";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import remarkDirective from "remark-directive";
import remarkGithubAdmonitionsToDirectives from "remark-github-admonitions-to-directives";
import remarkMath from "remark-math";
import remarkSectionize from "remark-sectionize";
import { pluginCollapsibleSections } from "@expressive-code/plugin-collapsible-sections";
import { pluginLineNumbers } from "@expressive-code/plugin-line-numbers";
import { expressiveCodeConfig } from "../config";
import { pluginLanguageBadge } from "../plugins/expressive-code/language-badge";
import { pluginCustomCopyButton } from "../plugins/expressive-code/custom-copy-button";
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
    [rehypeExpressiveCode, {
      themes: [expressiveCodeConfig.theme, expressiveCodeConfig.theme],
      shiki: { bundledLangs: ["astro","bash","shellsession","css","diff","dockerfile","html","ini","javascript","js","json","jsx","markdown","md","python","sql","text","toml","ts","typescript","tsx","xml","yaml"] },
      plugins: [
        pluginCollapsibleSections(),
        pluginLineNumbers(),
        pluginLanguageBadge(),
        pluginCustomCopyButton(),
      ],
      defaultProps: {
        wrap: true,
        overridesByLang: { shellsession: { showLineNumbers: false } },
      },
      styleOverrides: {
        codeBackground: "var(--codeblock-bg)",
        borderRadius: "0.75rem",
        borderColor: "none",
        codeFontSize: "0.875rem",
        codeFontFamily: "'JetBrains Mono Variable', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
        codeLineHeight: "1.5rem",
        frames: {
          editorBackground: "var(--codeblock-bg)",
          terminalBackground: "var(--codeblock-bg)",
          terminalTitlebarBackground: "var(--codeblock-topbar-bg)",
          editorTabBarBackground: "var(--codeblock-topbar-bg)",
          editorActiveTabBackground: "none",
          editorActiveTabIndicatorBottomColor: "var(--primary)",
          editorActiveTabIndicatorTopColor: "none",
          editorTabBarBorderBottomColor: "var(--codeblock-topbar-bg)",
          terminalTitlebarBorderBottomColor: "none",
        },
        textMarkers: { delHue: 0, insHue: 180, markHue: 250 },
      },
    }],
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
