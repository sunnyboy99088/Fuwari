import { definePlugin } from "@expressive-code/core";
import type { Element } from "hast";

function createCopyButton(): Element {
  return {
    type: "element",
    tagName: "button",
    properties: {
      type: "button",
      className: ["copy-btn"],
      "aria-label": "复制代码",
      title: "复制代码",
      "data-code-copy": "true",
    },
    children: [
      {
        type: "element",
        tagName: "span",
        properties: { className: ["copy-btn-icon", "copy-icon"], "aria-hidden": "true" },
        children: [{ type: "text", value: "复制" }],
      },
      {
        type: "element",
        tagName: "span",
        properties: { className: ["copy-btn-success"], "aria-hidden": "true" },
        children: [{ type: "text", value: "已复制" }],
      },
    ],
  };
}

/**
 * Adds a semantic copy control to each rendered code frame.
 * The button is a sibling of <pre>, never nested inside the code content.
 */
export function pluginCustomCopyButton() {
  return definePlugin({
    name: "Fuwari Custom Copy Button",
    hooks: {
      postprocessRenderedBlock: (context) => {
        const visit = (node: Element) => {
          if (!Array.isArray(node.children)) return;

          const preIndex = node.children.findIndex(
            (child) => child.type === "element" && child.tagName === "pre",
          );

          if (preIndex >= 0) {
            const alreadyHasButton = node.children.some(
              (child) =>
                child.type === "element" &&
                child.tagName === "button" &&
                Array.isArray(child.properties?.className) &&
                child.properties.className.includes("copy-btn"),
            );

            if (!alreadyHasButton) {
              node.children.splice(preIndex + 1, 0, createCopyButton());
            }
            return;
          }

          for (const child of node.children) {
            if (child.type === "element") visit(child as Element);
          }
        };

        visit(context.renderData.blockAst as Element);
      },
    },
  });
}
