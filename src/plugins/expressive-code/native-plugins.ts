import { pluginCollapsibleSections } from "@expressive-code/plugin-collapsible-sections";
import { pluginFrames } from "@expressive-code/plugin-frames";
import { pluginLineNumbers } from "@expressive-code/plugin-line-numbers";
import { pluginShiki } from "@expressive-code/plugin-shiki";
import { pluginTextMarkers } from "@expressive-code/plugin-text-markers";
import { pluginCustomCopyButton } from "./custom-copy-button.ts";
import { pluginLanguageBadge } from "./language-badge.ts";

/**
 * One source of truth for native Expressive Code plugins.
 * Used by both Astro's static Markdown integration and the D1 Markdown renderer.
 */
export function createExpressiveCodePlugins() {
  return [
    pluginFrames({ showCopyToClipboardButton: false }),
    pluginShiki({ engine: "javascript" }),
    pluginTextMarkers(),
    pluginCollapsibleSections(),
    pluginLineNumbers(),
    pluginLanguageBadge(),
    pluginCustomCopyButton(),
  ];
}
