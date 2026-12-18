/**
 * Shared Shiki language aliases.
 * Keys are accepted fence labels; values are canonical Shiki language IDs.
 * All bundled Shiki grammars remain available; these aliases only normalize names.
 */
export const codeLanguageAliases: Record<string, string> = {
  // JavaScript / TypeScript
  js: "javascript", jsx: "jsx", mjs: "javascript", cjs: "javascript", node: "javascript",
  ts: "typescript", tsx: "tsx", mts: "typescript", cts: "typescript",
  // Shells and command lines
  sh: "bash", shell: "bash", zsh: "bash", fish: "fish", bash: "bash",
  shellscript: "bash", shellsession: "console", console: "console", terminal: "console",
  ps: "powershell", ps1: "powershell", pwsh: "powershell",
  bat: "bat", cmd: "bat", batch: "bat",
  // Web
  htm: "html", vue: "vue", svelte: "svelte", react: "jsx",
  less: "less", scss: "scss", sass: "sass", styl: "stylus",
  // Data / markup
  yml: "yaml", md: "markdown", mdx: "mdx", txt: "text", plain: "text",
  plaintext: "text", text: "text", jsonc: "jsonc", json5: "json5",
  xml: "xml", svg: "xml", xhtml: "html",
  // Backend / general-purpose
  py: "python", py3: "python", rb: "ruby", gemfile: "ruby",
  golang: "go", rs: "rust", kt: "kotlin", kts: "kotlin",
  csharp: "csharp", cs: "csharp", "c#": "csharp",
  cpp: "cpp", "c++": "cpp", cc: "cpp", cxx: "cpp", hpp: "cpp",
  objc: "objective-c", mm: "objective-cpp",
  pl: "perl", pm: "perl", php3: "php", php4: "php",
  ex: "elixir", exs: "elixir", erl: "erlang", hrl: "erlang",
  hs: "haskell", lhs: "haskell", fs: "fsharp", fsx: "fsharp",
  clj: "clojure", cljs: "clojure", cljc: "clojure",
  // Databases / query languages
  mysql: "sql", postgres: "sql", postgresql: "sql", sqlite: "sql",
  plsql: "sql", tsql: "sql", psql: "sql",
  // Config / infrastructure
  dockerfile: "docker", compose: "yaml", yml: "yaml",
  tf: "terraform", hcl: "hcl", make: "makefile", mk: "makefile",
  ini: "ini", conf: "ini", cfg: "ini", toml: "toml",
  // Other common labels
  diff: "diff", patch: "diff", mdsvex: "markdown",
  proto: "protobuf", protobuf: "protobuf", gql: "graphql",
  graphqls: "graphql", tex: "latex", latex: "latex",
  rst: "restructuredtext", adoc: "asciidoc",
  ansi: "ansi", log: "text",
};
