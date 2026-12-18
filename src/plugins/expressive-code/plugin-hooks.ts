/**
 * Application-level lifecycle hooks for Expressive Code rendering.
 *
 * Register trusted, local plugins with registerExpressiveCodePlugin().
 * Hooks run in registration order, then by priority (higher first).
 */

export interface CodeBlockHookContext {
  code: string;
  language: string;
  meta: string;
  locale: string;
  html?: string;
  css?: string;
  error?: unknown;
}

export interface ExpressiveCodePluginHooks {
  beforeRender?: (context: CodeBlockHookContext) => void | Partial<CodeBlockHookContext> | Promise<void | Partial<CodeBlockHookContext>>;
  afterRender?: (context: CodeBlockHookContext) => void | Partial<CodeBlockHookContext> | Promise<void | Partial<CodeBlockHookContext>>;
  onRenderError?: (context: CodeBlockHookContext) => void | Partial<CodeBlockHookContext> | Promise<void | Partial<CodeBlockHookContext>>;
}

export interface ExpressiveCodeApplicationPlugin {
  name: string;
  priority?: number;
  hooks: ExpressiveCodePluginHooks;
}

const plugins = new Map<string, ExpressiveCodeApplicationPlugin>();

/** Register or replace a named application plugin. Registration is idempotent by name. */
export function registerExpressiveCodePlugin(plugin: ExpressiveCodeApplicationPlugin): void {
  if (!plugin.name.trim()) throw new Error("Expressive Code plugin must have a name.");
  plugins.set(plugin.name, plugin);
}

/** Remove a registered plugin by its stable name. */
export function unregisterExpressiveCodePlugin(name: string): boolean {
  return plugins.delete(name);
}

/** Return a stable, priority-sorted snapshot of the currently registered plugins. */
export function getExpressiveCodePlugins(): ExpressiveCodeApplicationPlugin[] {
  return [...plugins.values()].sort(
    (a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.name.localeCompare(b.name),
  );
}

/** Run one lifecycle stage. A failing plugin is isolated and cannot break article rendering. */
export async function runExpressiveCodeHooks(
  stage: keyof ExpressiveCodePluginHooks,
  initial: CodeBlockHookContext,
): Promise<CodeBlockHookContext> {
  let context = { ...initial };
  for (const plugin of getExpressiveCodePlugins()) {
    const hook = plugin.hooks[stage];
    if (!hook) continue;
    try {
      const patch = await hook(context);
      if (patch && typeof patch === "object") context = { ...context, ...patch };
    } catch (error) {
      // A plugin failure must not take down a public CMS article.
      console.error(`Expressive Code plugin "${plugin.name}" failed in ${stage}:`, error);
    }
  }
  return context;
}
