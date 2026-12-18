import { codeLanguageAliases } from "../config/code-languages";

interface Heading {
  depth: number;
  slug: string;
  text: string;
}

let runtimePromise: Promise<any> | undefined;

async function getRuntime() {
  runtimePromise ??= (async () => {
    const [markdownItModule, katexModule, sanitizeModule, shikiModule, jsEngineModule] = await Promise.all([
      import("markdown-it"),
      import("katex"),
      import("sanitize-html"),
      import("shiki"),
      import("shiki/engine/javascript"),
    ]);

    const MarkdownIt = markdownItModule.default;
    const katex = katexModule.default;
    const sanitizeHtml = sanitizeModule.default;
    const createHighlighter = shikiModule.createHighlighter;
    const bundledLanguages = shikiModule.bundledLanguages || {};
    const createJavaScriptRegexEngine = jsEngineModule.createJavaScriptRegexEngine;

    // Create the highlighter without eagerly loading every grammar. The full
    // Shiki language catalog is available and each grammar is loaded on demand.
    const supportedLanguages = new Set(Object.keys(bundledLanguages));
    const highlighter = await createHighlighter({
      themes: ["github-dark"],
      langs: [],
      engine: createJavaScriptRegexEngine(),
    });
    const loadedLanguagePromises = new Map<string, Promise<void>>();
    const normalizeLanguage = (raw: string) => codeLanguageAliases[raw.toLowerCase()] || raw.toLowerCase() || "text";
    const ensureLanguageLoaded = async (language: string) => {
      if (!supportedLanguages.has(language) || language === "text" || language === "ansi") return;
      if (!loadedLanguagePromises.has(language)) {
        loadedLanguagePromises.set(language, highlighter.loadLanguage(bundledLanguages[language]).then(() => undefined));
      }
      await loadedLanguagePromises.get(language);
    };

    const md = new MarkdownIt({
      html: true,
      linkify: true,
      breaks: false,
      typographer: false,
    });

    const katexHtml = (source: string, displayMode: boolean) => {
      try {
        return katex.renderToString(source, {
          displayMode,
          throwOnError: false,
          strict: "ignore",
          trust: false,
          output: "htmlAndMathml",
        });
      } catch {
        return md.utils.escapeHtml(source);
      }
    };

    // Inline math: $...$ and \( ... \)
    md.inline.ruler.before("escape", "math_inline", (state: any, silent: boolean) => {
      const start = state.pos;
      const source = state.src;
      let close: string;
      let contentStart: number;
      if (source.startsWith("\\(", start)) {
        close = "\\)";
        contentStart = start + 2;
      } else {
        if (source[start] !== "$" || source[start + 1] === "$" || source[start - 1] === "\\") return false;
        close = "$";
        contentStart = start + 1;
      }
      const end = source.indexOf(close, contentStart);
      if (end < 0 || end === contentStart || /\s/.test(source[contentStart]) || /\s/.test(source[end - 1])) return false;
      if (!silent) {
        const token = state.push("math_inline", "span", 0);
        token.content = source.slice(contentStart, end);
        token.markup = close;
      }
      state.pos = end + close.length;
      return true;
    });
    md.renderer.rules.math_inline = (tokens: any[], index: number, _options: any, env: any) => {
      env.katexFragments ||= [];
      const fragmentId = env.katexFragments.push(
        '<span class="math-inline">' + katexHtml(tokens[index].content, false) + "</span>"
      ) - 1;
      return '<span data-katex-fragment="' + fragmentId + '"></span>';
    };

    // Display math: $$...$$ (single or multiple lines) and \[...\]
    md.block.ruler.before("fence", "math_block", (state: any, startLine: number, endLine: number, silent: boolean) => {
      const first = state.getLines(startLine, startLine + 1, 0, false).trim();
      const single = first.match(/^\$\$(.+)\$\$$/);
      if (single) {
        if (silent) return true;
        const token = state.push("math_block", "div", 0);
        token.block = true;
        token.content = single[1];
        token.map = [startLine, startLine + 1];
        state.line = startLine + 1;
        return true;
      }
      const close = first === "$$" ? "$$" : first === "\\[" ? "\\]" : "";
      if (!close) return false;
      for (let line = startLine + 1; line < endLine; line++) {
        if (state.getLines(line, line + 1, 0, false).trim() === close) {
          if (silent) return true;
          const token = state.push("math_block", "div", 0);
          token.block = true;
          token.content = state.getLines(startLine + 1, line, 0, false);
          token.map = [startLine, line + 1];
          state.line = line + 1;
          return true;
        }
      }
      return false;
    });
    md.renderer.rules.math_block = (tokens: any[], index: number, _options: any, env: any) => {
      env.katexFragments ||= [];
      const fragmentId = env.katexFragments.push(
        '<div class="katex-display-container">' + katexHtml(tokens[index].content, true) + "</div>"
      ) - 1;
      return '<div data-katex-fragment="' + fragmentId + '"></div>\n';
    };

    // Fuwari GitHub repository cards: ::github{repo="owner/repo"}
    md.block.ruler.before("fence", "github_repo_card", (state: any, startLine: number, _endLine: number, silent: boolean) => {
      const line = state.getLines(startLine, startLine + 1, 0, false).trim();
      const match = line.match(/^::github\{repo=["']([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)["']\}$/);
      if (!match) return false;
      if (silent) return true;
      const repo = match[1];
      const safeRepo = md.utils.escapeHtml(repo);
      const html = '<github-repo-card class="card-github fetch-waiting" data-repo="' + safeRepo + '">' +
        '<a class="no-styling" href="https://github.com/' + safeRepo + '" target="_blank" rel="noopener noreferrer">' +
        '<div class="gc-titlebar"><span class="gc-owner"><span class="gc-avatar" data-role="avatar"></span>' +
        repo.split("/")[0] + '</span><span class="gc-divider">/</span><strong class="gc-repo">' +
        repo.split("/")[1] + '</strong><span class="github-logo">GitHub</span></div>' +
        '<div class="gc-description" data-role="description">正在读取 GitHub 仓库信息…</div>' +
        '<div class="gc-infobar"><span class="gc-stars" data-role="stars">— Stars</span>' +
        '<span class="gc-forks" data-role="forks">— Forks</span>' +
        '<span class="gc-license" data-role="license">—</span>' +
        '<span class="gc-language" data-role="language">—</span></div></a></github-repo-card>';
      const token = state.push("html_block", "", 0);
      token.block = true;
      token.map = [startLine, startLine + 1];
      token.content = html + "\n";
      state.line = startLine + 1;
      return true;
    });

    // Fuwari admonitions: :::note, :::tip[custom title], etc.
    md.block.ruler.before("fence", "fuwari_admonition", (state: any, startLine: number, endLine: number, silent: boolean) => {
      const first = state.getLines(startLine, startLine + 1, 0, false).trim();
      const match = first.match(/^:::(note|tip|important|warning|caution)(?:\[([^\]]*)\]|\{title=["']([^"']+)["']\})?\s*$/i);
      if (!match) return false;
      for (let line = startLine + 1; line < endLine; line++) {
        if (state.getLines(line, line + 1, 0, false).trim() === ":::") {
          if (silent) return true;
          const kind = match[1].toLowerCase();
          const title = match[2] || match[3] || kind.toUpperCase();
          const body = md.render(state.getLines(startLine + 1, line, 0, false));
          const token = state.push("html_block", "", 0);
          token.block = true;
          token.content = '<blockquote class="admonition bdm-' + kind + '"><span class="bdm-title">' +
            md.utils.escapeHtml(title) + "</span>" + body + "</blockquote>\n";
          token.map = [startLine, line + 1];
          state.line = line + 1;
          return true;
        }
      }
      return false;
    });

    // :spoiler[hidden text]
    md.inline.ruler.before("emphasis", "fuwari_spoiler", (state: any, silent: boolean) => {
      const start = state.pos;
      if (!state.src.startsWith(":spoiler[", start)) return false;
      const end = state.src.indexOf("]", start + 9);
      if (end < 0) return false;
      if (!silent) {
        const token = state.push("html_inline", "", 0);
        token.content = "<spoiler>" + md.utils.escapeHtml(state.src.slice(start + 9, end)) + "</spoiler>";
      }
      state.pos = end + 1;
      return true;
    });

    // Fallback for fenced code blocks nested inside admonitions.
    md.renderer.rules.fence = (tokens: any[], index: number) => {
      const token = tokens[index];
      const lang = token.info.trim().split(/\s+/)[0] || "text";
      return '<div class="expressive-code"><figure class="frame"><div class="code-header"><span data-language="' +
        md.utils.escapeHtml(lang) + '">' + md.utils.escapeHtml(lang) +
        '</span></div><pre><code class="language-' + md.utils.escapeHtml(lang) + '">' +
        md.utils.escapeHtml(token.content) + "</code></pre></figure></div>\n";
    };

    md.renderer.rules.heading_open = (tokens: any[], index: number, options: any, env: any, self: any) => {
      const token = tokens[index];
      const headingText = tokens[index + 1]?.content || "";
      const base = headingText.toLowerCase().normalize("NFKC").trim()
        .replace(/[\x60*_~]/g, "")
        .replace(/[^\p{L}\p{N}\s-]/gu, "")
        .replace(/\s+/g, "-").replace(/-+/g, "-") || "section";
      env.slugCounts ||= new Map<string, number>();
      const count = env.slugCounts.get(base) || 0;
      env.slugCounts.set(base, count + 1);
      const slug = count ? base + "-" + count : base;
      token.attrSet("id", slug);
      (env.headings ||= []).push({ depth: Number(token.tag.slice(1)), slug, text: headingText });
      return self.renderToken(tokens, index, options);
    };

    md.renderer.rules.image = (tokens: any[], index: number) => {
      const token = tokens[index];
      let src = token.attrGet("src") || "";
      if (src.startsWith("//")) src = "https:" + src;
      // Keep CMS media endpoints rooted at the site origin, never relative to /posts/<slug>/.
      if (src.startsWith("api/media?")) src = "/" + src;
      token.attrSet("src", src);
      token.attrSet("loading", "lazy");
      token.attrSet("decoding", "async");
      token.attrSet("referrerpolicy", "no-referrer");
      return md.renderer.renderToken(tokens, index, md.options);
    };

    md.renderer.rules.link_open = (tokens: any[], index: number, options: any, env: any, self: any) => {
      const token = tokens[index];
      const href = token.attrGet("href") || "";
      if (/^https?:\/\//i.test(href)) {
        token.attrSet("target", "_blank");
        token.attrSet("rel", "noopener noreferrer");
      }
      return self.renderToken(tokens, index, options);
    };

    const safeHtmlOptions = {
      allowedTags: [...sanitizeHtml.defaults.allowedTags,
        "iframe", "video", "source", "form", "input", "select", "option", "button",
        "label", "details", "summary", "spoiler", "svg", "path", "github", "note", "tip", "important",
        "warning", "caution", "div", "span", "img", "figure", "figcaption", "github-repo-card",
        "math", "semantics", "annotation", "mrow", "mi", "mn", "mo", "mtext",
        "mspace", "ms", "mfrac", "msqrt", "mroot", "mstyle", "merror", "mpadded",
        "mphantom", "menclose", "msub", "msup", "msubsup", "munder", "mover",
        "munderover", "mmultiscripts", "mtable", "mtr", "mtd", "mlabeledtr",
        "maction", "none", "mprescripts",
      ],
      allowedAttributes: {
        "*": ["class", "id", "style", "title", "role", "aria-label", "aria-hidden", "hidden", "data-*",
          "xmlns", "viewBox", "d", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "display", "mathvariant", "stretchy", "fence", "separator", "accent",
          "largeop", "movablelimits", "form", "notation", "encoding", "scriptlevel",
          "displaystyle", "columnalign", "rowspacing", "columnspacing", "rowspan",
          "columnspan", "linethickness", "bevelled", "lspace", "rspace", "voffset",
          "width", "height", "depth", "encoding"],
        a: ["href", "name", "target", "rel"],
        img: ["src", "alt", "width", "height", "loading", "decoding", "srcset", "sizes", "referrerpolicy", "data-src"],
        iframe: ["src", "width", "height", "title", "frameborder", "allow", "allowfullscreen", "scrolling", "border", "framespacing"],
        form: ["action", "method", "name"],
        input: ["type", "name", "value", "placeholder", "checked", "disabled", "min", "max", "step"],
        select: ["name", "disabled"],
        option: ["value", "selected"],
        button: ["type", "name", "value", "disabled"],
        label: ["for"],
        video: ["src", "controls", "width", "height", "poster", "playsinline"],
        source: ["src", "type"],
      },
      allowedIframeHostnames: ["www.youtube.com", "youtube.com", "www.youtube-nocookie.com", "player.bilibili.com", "player.vimeo.com", "v.qq.com"],
      allowedSchemes: ["http", "https", "mailto", "tel", "data"],
      allowedStyles: {
        "*": {
          color: [/^#[0-9a-fA-F]{3,8}$/, /^rgba?\([\d\s,.%]+\)$/, /^[a-zA-Z]+$/],
          "background-color": [/^#[0-9a-fA-F]{3,8}$/, /^rgba?\([\d\s,.%]+\)$/, /^[a-zA-Z]+$/],
          "font-weight": [/^[\w\s-]+$/],
          "font-style": [/^[\w\s-]+$/],
          "text-decoration": [/^[\w\s-]+$/],
          opacity: [/^[\d.]+$/],
          width: [/^[\d.%]+$/],
          height: [/^[\d.%]+$/],
          "vertical-align": [/^[\w\s-]+$/, /^-?[\d.]+(em|ex|px|%)$/],
          "font-size": [/^[\d.]+(em|ex|px|%)$/],
          position: [/^(relative|absolute|static)$/],
          top: [/^-?[\d.]+(em|ex|px|%)$/],
          bottom: [/^-?[\d.]+(em|ex|px|%)$/],
          left: [/^-?[\d.]+(em|ex|px|%)$/],
          right: [/^-?[\d.]+(em|ex|px|%)$/],
          "margin-left": [/^-?[\d.]+(em|ex|px|%)$/],
          "margin-right": [/^-?[\d.]+(em|ex|px|%)$/],
          "padding-left": [/^[\d.]+(em|ex|px|%)$/],
          "padding-right": [/^[\d.]+(em|ex|px|%)$/],
          "border-left-width": [/^[\d.]+(em|ex|px|%)$/],
          "border-right-width": [/^[\d.]+(em|ex|px|%)$/],
          "min-width": [/^[\d.]+(em|ex|px|%)$/],
          "max-width": [/^[\d.]+(em|ex|px|%)$/],
        },
      },
      disallowedTagsMode: "discard",
    };

    return { md, highlighter, aliases, supportedLanguages, sanitizeHtml, safeHtmlOptions };
  })();
  return runtimePromise;
}

const expressiveRuntimeCache = new Map<string, Promise<any>>();

async function getExpressiveRuntime(requestedTheme?: string | Record<string, any>) {
  const [config, shiki] = await Promise.all([import("../config"), import("shiki")]);
  const bundledThemes = shiki.bundledThemes || {};
  const defaultThemes = config.expressiveCodeConfig.themes?.length
    ? config.expressiveCodeConfig.themes
    : [config.expressiveCodeConfig.theme || "github-dark", "github-light"];
  const selectedThemes: any[] = typeof requestedTheme === "string" && Object.prototype.hasOwnProperty.call(bundledThemes, requestedTheme)
    ? [requestedTheme]
    : requestedTheme && typeof requestedTheme === "object" ? [requestedTheme] : defaultThemes;
  const cacheKey = selectedThemes.map((theme:any) => typeof theme === "string" ? theme : JSON.stringify(theme)).join("|");
  let runtimePromise = expressiveRuntimeCache.get(cacheKey);
  if (!runtimePromise) {
    runtimePromise = (async () => {
      const [core, hast, frames, shikiPlugin, textMarkers, collapsible, lineNumbers, languageBadge, customCopy] =
        await Promise.all([
          import("@expressive-code/core"),
          import("@expressive-code/core/hast"),
          import("@expressive-code/plugin-frames"),
          import("@expressive-code/plugin-shiki"),
          import("@expressive-code/plugin-text-markers"),
          import("@expressive-code/plugin-collapsible-sections"),
          import("@expressive-code/plugin-line-numbers"),
          import("../plugins/expressive-code/language-badge"),
          import("../plugins/expressive-code/custom-copy-button"),
        ]);
      const engine = new core.ExpressiveCodeEngine({
        themes: selectedThemes,
        plugins: [
          frames.pluginFrames({ showCopyToClipboardButton: false }),
          shikiPlugin.pluginShiki({ engine: "javascript" }),
          textMarkers.pluginTextMarkers(),
          collapsible.pluginCollapsibleSections(),
          lineNumbers.pluginLineNumbers(),
          languageBadge.pluginLanguageBadge(),
          customCopy.pluginCustomCopyButton(),
        ],
        defaultProps: { wrap: true, overridesByLang: { shellsession: { showLineNumbers: false } } },
        minSyntaxHighlightingColorContrast: 5.5,
        defaultLocale: "zh-CN",
      });
      const [baseStyles, themeStyles] = await Promise.all([engine.getBaseStyles(), engine.getThemeStyles()]);
      return { engine, toHtml: hast.toHtml, baseStyles, themeStyles };
    })();
    expressiveRuntimeCache.set(cacheKey, runtimePromise);
  }
  return runtimePromise;
}

const CODE_THEMES = [
  ["github-dark", "GitHub Dark"], ["github-light", "GitHub Light"],
  ["dracula", "Dracula"], ["one-dark-pro", "One Dark Pro"],
  ["monokai", "Monokai"], ["nord", "Nord"],
  ["tokyo-night", "Tokyo Night"], ["material-theme-darker", "Material Darker"],
] as const;

async function renderExpressiveCode(token: any, fallback: (token: any) => string, customThemes: Array<{id:string;name:string;theme:Record<string,any>}> = []) {
  const info = String(token.info || "").trim();
  const [rawLanguage = "text", ...metaParts] = info.split(/\\s+/);
  const language = rawLanguage.toLowerCase();
  if (language === "ansi") return { html: fallback(token), css: "" };
  const meta = metaParts.join(" ");
  const themeMatch = meta.match(/(?:^|\\s)theme=(?:"([^"]+)"|\\x27([^\\x27]+)\\x27|([^\\s]+))/i);
  const requestedTheme = (themeMatch?.[1] || themeMatch?.[2] || themeMatch?.[3] || "").trim();
  const cleanMeta = meta.replace(/(?:^|\\s)theme=(?:"[^"]+"|\\x27[^\\x27]+\\x27|[^\\s]+)/i, " ").trim();
  const availableThemes: string[] = [...CODE_THEMES.map(([id]) => id), ...customThemes.map((theme) => theme.id)];
  const defaultTheme = availableThemes.includes(requestedTheme) ? requestedTheme : "github-dark";
  const variants: string[] = [];
  const cssParts: string[] = [];
  try {
    const shiki = await import("shiki");
    const bundledThemes = shiki.bundledThemes || {};
    const renderThemes: Array<{id:string;label:string;runtimeTheme:string|Record<string,any>}> = [
      ...CODE_THEMES.filter(([id]) => Object.prototype.hasOwnProperty.call(bundledThemes,id)).map(([id,label])=>({id,label,runtimeTheme:id})),
      ...customThemes.map((custom)=>({
        id:custom.id,label:custom.name,
        runtimeTheme:{
          name:custom.id,
          type:custom.theme.type,
          colors:custom.theme.colors,
          settings:(custom.theme.tokenColors||[]).map((entry:any)=>({scope:entry.scope,settings:entry.settings})),
        },
      })),
    ];
    for (const {id:theme,label,runtimeTheme} of renderThemes) {
      try {
        const runtime = await getExpressiveRuntime(runtimeTheme);
        const rendered = await runtime.engine.render({ code: token.content, language: language || "text", meta: cleanMeta, locale: "zh-CN" });
        const blockStyles = Array.from(rendered.styles?.values?.() || [])
          .map((style: any) => typeof style === "string" ? style : style?.cssText || style?.css || "")
          .filter(Boolean).join("\n");
        const scopedThemeStyles = String(runtime.themeStyles || "").replace(
          /:root/g,
          '.code-theme-variant[data-code-theme="' + theme + '"]'
        );
        cssParts.push(runtime.baseStyles, scopedThemeStyles, blockStyles);
        variants.push('<div class="code-theme-variant" data-code-theme="' + theme + '"' + (theme === defaultTheme ? "" : " hidden") + '>' + runtime.toHtml(rendered.renderedGroupAst) + '</div>');
      } catch (error) {
        console.error("Expressive Code theme render failed:", theme, error);
      }
    }
    if (!variants.length) return { html: fallback(token), css: "" };
    const options = renderThemes.filter(({id}) => variants.some((variant) => variant.includes('data-code-theme="' + id + '"')))
      .map(({id,label}) => '<option value="' + id + '"' + (id === defaultTheme ? " selected" : "") + '>' + label.replace(/[&<>"']/g, (c:string)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c)) + '</option>').join("");
    const html = '<div class="code-theme-switcher" data-code-theme="' + defaultTheme + '">' +
      '<div class="code-theme-toolbar"><span>代码主题</span><select class="code-theme-select" aria-label="切换此代码块主题">' + options + '</select></div>' +
      variants.join("") + '</div>';
    return { html, css: [...new Set(cssParts.filter(Boolean))].join("\n") };
  } catch (error) {
    console.error("Expressive Code render failed; using Shiki fallback:", error);
    return { html: fallback(token), css: "" };
  }
}

export async function renderDynamicMarkdown(source: string, customThemes: Array<{id:string;name:string;theme:Record<string,any>}> = []) {
  const { md, highlighter, aliases, supportedLanguages, sanitizeHtml, safeHtmlOptions } = await getRuntime();
  // Convert GitHub-style alerts to the same Fuwari admonition blocks.
  const normalized = (source || "")
    .replace(
      /^> \[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*\r?\n((?:>.*(?:\r?\n|$))*)/gim,
      (_all: string, type: string, body: string) =>
        ":::" + type.toLowerCase() + "\n" +
        body.split(/\r?\n/).map((line: string) => line.replace(/^>\s?/, "")).join("\n") + "\n:::\n"
    )
    .replace(/src=["']\/\/player\.bilibili\.com/gi, 'src="https://player.bilibili.com');

  const env: { headings?: Heading[]; slugCounts?: Map<string, number>; katexFragments?: string[]; expressiveCss?: string[] } = {};
  const tokens = md.parse(normalized, env);

  const fallbackFence = (token: any) => {
    const rawLanguage = token.info.trim().split(/\s+/)[0].toLowerCase();
    const language = normalizeLanguage(rawLanguage);
    let highlighted: string;
    try {
      highlighted = highlighter.codeToHtml(token.content, {
        lang: supportedLanguages.has(language) && highlighter.getLoadedLanguages().includes(language) ? language : "text",
        theme: "github-dark",
      });
    } catch {
      highlighted = highlighter.codeToHtml(token.content, { lang: "text", theme: "github-dark" });
    }
    const safeLanguage = md.utils.escapeHtml(rawLanguage || "text");
    return '<div class="expressive-code"><figure class="frame"><div class="code-header"><span data-language="' +
      safeLanguage + '">' + safeLanguage + '</span><button type="button" class="copy-btn" aria-label="复制代码">⧉</button></div>' +
      highlighted + "</figure></div>";
  };

  // Preload only grammars actually referenced by this article.
  for (const token of tokens) {
    if (token.type !== "fence") continue;
    const rawLanguage = token.info.trim().split(/\s+/)[0];
    await ensureLanguageLoaded(normalizeLanguage(rawLanguage)).catch(() => undefined);
  }

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (token.type !== "fence") continue;
    const renderedCode = await renderExpressiveCode(token, fallbackFence, customThemes);
    if (renderedCode.css) (env.expressiveCss ||= []).push(renderedCode.css);
    token.type = "html_block";
    token.tag = "";
    token.nesting = 0;
    token.content = renderedCode.html + "\n";
    token.info = "";
    token.block = true;
  }

  const rendered = md.renderer.render(tokens, md.options, env);
  const sanitized = sanitizeHtml(rendered, safeHtmlOptions)
    .replace(/<iframe\b([^>]*)>/gi, '<div class="video-container"><iframe$1>')
    .replace(/<\/iframe>/gi, "</iframe></div>");
  // KaTeX HTML is generated from escaped math source; restore it after sanitizing
  // author-provided Markdown so layout-critical KaTeX styles remain intact.
  const code = sanitized.replace(
    /<(?:span|div)\b(?=[^>]*data-katex-fragment="(\d+)")[^>]*>\s*<\/(?:span|div)>/g,
    (_match: string, id: string) => env.katexFragments?.[Number(id)] || ""
  );
  const codeWithStyles = env.expressiveCss?.length
    ? code + '<style data-expressive-code-styles>' + [...new Set(env.expressiveCss)].join("\\n") + '</style>'
    : code;
  return { code: codeWithStyles, metadata: { headings: env.headings || [] } };
}
