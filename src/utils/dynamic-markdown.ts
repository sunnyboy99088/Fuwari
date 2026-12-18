import "../plugins/expressive-code/register";
import { runExpressiveCodeHooks } from "../plugins/expressive-code/plugin-hooks";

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

    const desiredLanguages = [
      "astro", "shellscript", "css", "diff", "docker", "html", "ini",
      "javascript", "json", "jsx", "markdown", "python", "sql",
      "toml", "typescript", "tsx", "xml", "yaml", "powershell",
    ];
    const supportedLanguages = desiredLanguages.filter((language) => Boolean(bundledLanguages[language]));
    const languageLoaders = supportedLanguages.map((language) => bundledLanguages[language]);
    const aliases: Record<string, string> = {
      js: "javascript", ts: "typescript", sh: "shellscript", bash: "shellscript", shell: "shellscript", dockerfile: "docker",
      yml: "yaml", md: "markdown", ps: "powershell", ps1: "powershell",
      // Common unified-diff / Git patch fence labels all use Shiki's diff grammar.
      patch: "diff", udiff: "diff", git: "diff", gitdiff: "diff",
      txt: "text", plaintext: "text", shellsession: "shellscript", ansi: "text",
    };

    const highlighter = await createHighlighter({
      themes: ["github-dark"],
      langs: languageLoaders,
      engine: createJavaScriptRegexEngine(),
    });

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

    // HTML source blocks inserted by the visual editor. They are sanitized by the
    // same allow-list as all other author-provided HTML below.
    md.block.ruler.before("fence", "fuwari_html_source", (state: any, startLine: number, endLine: number, silent: boolean) => {
      const first = state.getLines(startLine, startLine + 1, 0, false).trim();
      if (first !== ":::html") return false;
      for (let line = startLine + 1; line < endLine; line++) {
        if (state.getLines(line, line + 1, 0, false).trim() === ":::") {
          if (silent) return true;
          const html = state.getLines(startLine + 1, line, 0, false);
          const token = state.push("html_block", "", 0);
          token.block = true;
          token.map = [startLine, line + 1];
          token.content = html + "\\n";
          state.line = line + 1;
          return true;
        }
      }
      return false;
    });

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

    // Fenced code blocks nested inside admonitions use Shiki synchronously.
    // Keep their language aliases and syntax highlighting consistent with top-level fences.
    md.renderer.rules.fence = (tokens: any[], index: number) => {
      const token = tokens[index];
      const rawLanguage = token.info.trim().split(/\s+/)[0].toLowerCase() || "text";
      const language = aliases[rawLanguage] || rawLanguage;
      let highlighted: string;
      try {
        highlighted = highlighter.codeToHtml(token.content, {
          lang: supportedLanguages.includes(language) ? language : "text",
          theme: "github-dark",
        });
      } catch {
        highlighted = highlighter.codeToHtml(token.content, { lang: "text", theme: "github-dark" });
      }
      const safeLanguage = md.utils.escapeHtml(rawLanguage);
      return '<div class="expressive-code"><figure class="frame"><div class="code-header"><span data-language="' +
        safeLanguage + '">' + safeLanguage +
        '</span><button type="button" class="copy-btn" aria-label="复制代码">⧉</button></div>' +
        highlighted + "</figure></div>\n";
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
        details: ["open"],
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
      const [core, hast, nativePlugins] = await Promise.all([
        import("@expressive-code/core"),
        import("@expressive-code/core/hast"),
        import("../plugins/expressive-code/native-plugins"),
      ]);
      const engine = new core.ExpressiveCodeEngine({
        themes: selectedThemes,
        plugins: nativePlugins.createExpressiveCodePlugins(),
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

async function renderExpressiveCode(token: any, fallback: (token: any) => string) {
  const info = String(token.info || "").trim();
  // Split only once: marker labels may contain spaces inside quotes, e.g.
  // {"1. Explain this change":3-5}. Re-tokenizing on every whitespace
  // corrupts metadata before it reaches Expressive Code's own parser.
  const separator = info.search(/\s/);
  const rawLanguage = separator < 0 ? info : info.slice(0, separator);
  const meta = separator < 0 ? "" : info.slice(separator).trim();
  const languageAliases: Record<string, string> = {
    patch: "diff",
    udiff: "diff",
    git: "diff",
    gitdiff: "diff",
  };
  const normalizedLanguage = rawLanguage.toLowerCase() || "text";
  const initial = {
    code: String(token.content || ""),
    language: languageAliases[normalizedLanguage] || normalizedLanguage,
    meta,
    locale: "zh-CN",
  };
  const context = await runExpressiveCodeHooks("beforeRender", initial);
  const renderToken = {
    ...token,
    content: context.code,
    info: [context.language, context.meta].filter(Boolean).join(" "),
  };

  // ANSI fences must pass through Expressive Code's Shiki plugin.
  // It strips supported SGR escape sequences and converts their formatting
  // into safe inline-style annotations. A plaintext fallback would discard
  // the terminal colors and formatting entirely.
  try {
    const runtime = await getExpressiveRuntime("github-dark");
    const rendered = await runtime.engine.render({
      code: context.code,
      language: context.language,
      meta: context.meta,
      locale: context.locale,
    });
    // Expressive Code returns per-block styles as an iterable string array.
    // Accept arrays, Sets and Maps explicitly so plugin styles are never silently
    // dropped when the runtime's collection implementation differs.
    const rawStyles = rendered.styles;
    const styleItems = rawStyles
      ? Array.isArray(rawStyles)
        ? rawStyles
        : typeof rawStyles[Symbol.iterator] === "function"
          ? Array.from(rawStyles as Iterable<any>)
          : typeof rawStyles.values === "function"
            ? Array.from(rawStyles.values())
            : []
      : [];
    const blockStyles = styleItems
      .map((style: any) => typeof style === "string" ? style : style?.cssText || style?.css || "")
      .filter(Boolean).join("\n");
    const result = await runExpressiveCodeHooks("afterRender", {
      ...context,
      html: runtime.toHtml(rendered.renderedGroupAst),
      css: [runtime.baseStyles, runtime.themeStyles, blockStyles].filter(Boolean).join("\n"),
    });
    return { html: result.html || "", css: result.css || "" };
  } catch (error) {
    console.error("Expressive Code render failed; using Shiki fallback:", error);
    const failed = await runExpressiveCodeHooks("onRenderError", { ...context, error });
    const html = failed.html || fallback({ ...renderToken, content: failed.code });
    const recovered = await runExpressiveCodeHooks("afterRender", { ...failed, html, css: failed.css || "" });
    return { html: recovered.html || html, css: recovered.css || "" };
  }
}

async function renderDynamicMarkdownUncached(source: string) {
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

  // CMS Markdown is untrusted in size. Bound expensive highlighting work per request
  // so large code-demo articles cannot exhaust the Cloudflare Worker CPU budget.
  const MAX_EXPRESSIVE_BLOCKS = 64;
  const MAX_EXPRESSIVE_CHARS = 48_000;
  const MAX_HIGHLIGHT_BLOCKS = 64;
  const MAX_HIGHLIGHT_CHARS = 72_000;
  let expressiveBlocks = 0;
  let expressiveChars = 0;
  let highlightedBlocks = 0;
  let highlightedChars = 0;

  const fallbackFence = (token: any, highlight = true) => {
    const rawLanguage = token.info.trim().split(/\s+/)[0].toLowerCase();
    const language = aliases[rawLanguage] || rawLanguage || "text";
    let highlighted: string;
    if (highlight) {
      try {
        highlighted = highlighter.codeToHtml(token.content, {
          lang: supportedLanguages.includes(language) ? language : "text",
          theme: "github-dark",
        });
      } catch {
        highlighted = highlighter.codeToHtml(token.content, { lang: "text", theme: "github-dark" });
      }
    } else {
      highlighted = "<pre><code>" + md.utils.escapeHtml(token.content) + "</code></pre>";
    }
    const safeLanguage = md.utils.escapeHtml(rawLanguage || "text");
    return '<div class="expressive-code"><figure class="frame"><div class="code-header"><span data-language="' +
      safeLanguage + '">' + safeLanguage + '</span><button type="button" class="copy-btn" aria-label="复制代码">⧉</button></div>' +
      highlighted + "</figure></div>";
  };

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (token.type !== "fence") continue;
    const codeLength = String(token.content || "").length;
    let html: string;
    if (expressiveBlocks < MAX_EXPRESSIVE_BLOCKS && expressiveChars + codeLength <= MAX_EXPRESSIVE_CHARS) {
      const renderedCode = await renderExpressiveCode(token, (item: any) => fallbackFence(item, true));
      html = renderedCode.html;
      if (renderedCode.css) (env.expressiveCss ||= []).push(renderedCode.css);
      expressiveBlocks++;
      expressiveChars += codeLength;
    } else {
      const canHighlight = highlightedBlocks < MAX_HIGHLIGHT_BLOCKS &&
        highlightedChars + codeLength <= MAX_HIGHLIGHT_CHARS;
      html = fallbackFence(token, canHighlight);
      if (canHighlight) {
        highlightedBlocks++;
        highlightedChars += codeLength;
      }
    }
    token.type = "html_block";
    token.tag = "";
    token.nesting = 0;
    token.content = html + "\n";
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
    ? code + '<style data-expressive-code-styles>' + [...new Set(env.expressiveCss)].join("\n") + '</style>'
    : code;
  return { code: codeWithStyles, metadata: { headings: env.headings || [] } };
}

// Warm Worker isolates reuse rendered HTML for identical CMS content. The key
// includes the full source length and a fast content hash, so edits naturally
// invalidate the entry without delaying CMS updates or caching database rows.
const renderedMarkdownCache = new Map<string, {
  source: string;
  value: Awaited<ReturnType<typeof renderDynamicMarkdownUncached>>;
}>();
const inFlightMarkdownRenders = new Map<string, Promise<Awaited<ReturnType<typeof renderDynamicMarkdownUncached>>>>();
const MAX_RENDER_CACHE_ENTRIES = 12;
const MAX_RENDER_CACHE_CHARS = 2_000_000;
let renderedMarkdownCacheChars = 0;

function markdownCacheKey(source: string): string {
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return source.length + ":" + (hash >>> 0).toString(36);
}

export async function renderDynamicMarkdown(source: string) {
  const content = source || "";
  const key = markdownCacheKey(content);
  const cached = renderedMarkdownCache.get(key);
  if (cached && cached.source === content) {
    // Refresh insertion order for a small LRU cache.
    renderedMarkdownCache.delete(key);
    renderedMarkdownCache.set(key, cached);
    return cached.value;
  }

  const pending = inFlightMarkdownRenders.get(key);
  if (pending) return pending;

  const renderPromise = renderDynamicMarkdownUncached(content).then((value) => {
    const cacheChars = content.length + value.code.length;
    if (cacheChars <= MAX_RENDER_CACHE_CHARS) {
      while (
        renderedMarkdownCache.size >= MAX_RENDER_CACHE_ENTRIES ||
        renderedMarkdownCacheChars + cacheChars > MAX_RENDER_CACHE_CHARS
      ) {
        const oldestKey = renderedMarkdownCache.keys().next().value;
        if (!oldestKey) break;
        const oldest = renderedMarkdownCache.get(oldestKey);
        if (oldest) renderedMarkdownCacheChars -= oldest.source.length + oldest.value.code.length;
        renderedMarkdownCache.delete(oldestKey);
      }
      renderedMarkdownCache.set(key, { source: content, value });
      renderedMarkdownCacheChars += cacheChars;
    }
    return value;
  }).finally(() => {
    inFlightMarkdownRenders.delete(key);
  });

  inFlightMarkdownRenders.set(key, renderPromise);
  return renderPromise;
}

