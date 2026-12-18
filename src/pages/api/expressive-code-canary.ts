import { ExpressiveCodeEngine } from "@expressive-code/core";
import { toHtml } from "@expressive-code/core/hast";
import { pluginFrames } from "@expressive-code/plugin-frames";
import { pluginShiki } from "@expressive-code/plugin-shiki";
import { pluginTextMarkers } from "@expressive-code/plugin-text-markers";
import { pluginCollapsibleSections } from "@expressive-code/plugin-collapsible-sections";
import { pluginLineNumbers } from "@expressive-code/plugin-line-numbers";
import { expressiveCodeConfig } from "../../config";
import { pluginLanguageBadge } from "../../plugins/expressive-code/language-badge";
import { pluginCustomCopyButton } from "../../plugins/expressive-code/custom-copy-button";

let enginePromise: Promise<ExpressiveCodeEngine> | undefined;

async function getEngine() {
  enginePromise ??= Promise.resolve(new ExpressiveCodeEngine({
    themes: [expressiveCodeConfig.theme, expressiveCodeConfig.theme],
    plugins: [
      pluginFrames({ showCopyToClipboardButton: false }),
      pluginShiki({ engine: "javascript" }),
      pluginTextMarkers(),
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
      codeFontFamily: "'JetBrains Mono Variable', ui-monospace, monospace",
      codeLineHeight: "1.5rem",
    },
    minSyntaxHighlightingColorContrast: 5.5,
    defaultLocale: "zh-CN",
  }));
  return enginePromise;
}

export const GET = async () => {
  try {
    const engine = await getEngine();
    const rendered = await engine.render({
      code: 'const answer: number = 42;\\nconsole.log(answer);',
      language: "ts",
      meta: "",
      locale: "zh-CN",
    });
    const [baseStyles, themeStyles] = await Promise.all([
      engine.getBaseStyles(),
      engine.getThemeStyles(),
    ]);
    return new Response(JSON.stringify({
      ok: true,
      html: toHtml(rendered.renderedGroupAst),
      blockStyleCount: rendered.styles.size,
      baseStylesLength: baseStyles.length,
      themeStylesLength: themeStyles.length,
    }), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    console.error("Expressive Code canary failed", error);
    return new Response(JSON.stringify({
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    }), {
      status: 500,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }
};
