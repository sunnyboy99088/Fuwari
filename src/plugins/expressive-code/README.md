# Expressive Code plugin hooks

The CMS Markdown renderer exposes an application-level lifecycle API for trusted
local plugins. It complements the native `definePlugin()` hooks provided by
Expressive Code; it does not replace or monkey-patch the upstream plugin API.

Import the public API from `src/plugins/expressive-code`. Put your plugin module import in `register.ts`; that bootstrap is loaded before CMS Markdown rendering:

```ts
import { registerExpressiveCodePlugin } from "@/plugins/expressive-code";

// src/plugins/expressive-code/my-code-enhancer.ts\nregisterExpressiveCodePlugin({
  name: "my-code-enhancer",
  priority: 20,
  hooks: {
    beforeRender(context) {
      // Return only the fields you want to change.
      return { language: context.language.toLowerCase() };
    },
    afterRender(context) {
      return { html: context.html };
    },
    onRenderError(context) {
      // Optional recovery. Return html to replace the normal fallback.
      console.warn("Code block failed:", context.language, context.error);
    },
  },
});
```

Then add `import "./my-code-enhancer";` to `register.ts`.\n\n## Lifecycle

- `beforeRender`: inspect or transform `code`, `language`, `meta`, and `locale`.
- `afterRender`: inspect or transform rendered `html` and generated `css`.
- `onRenderError`: inspect a rendering failure and optionally provide replacement `html` or `css`.

Hooks may be synchronous or asynchronous. A returned partial object is merged into
the current context. Plugins execute in descending `priority` order; ties are
ordered by plugin name. Registration is idempotent by `name`, so registering
the same name replaces its previous definition. Use
`unregisterExpressiveCodePlugin(name)` to remove one.

A plugin exception is isolated, logged, and does not interrupt the article.
Only trusted project code should register plugins: `afterRender` HTML is still
passed through the CMS HTML sanitizer before it is sent to visitors.

This application lifecycle currently runs for D1/CMS dynamic Markdown code
blocks. Static Markdown pages continue to use Expressive Code's native plugin
lifecycle configured in `ec.config.mjs`.
