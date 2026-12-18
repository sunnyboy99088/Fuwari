import { Editor, Node, mergeAttributes } from "https://esm.sh/@tiptap/core@3.24.0";
import StarterKit from "https://esm.sh/@tiptap/starter-kit@3.24.0";
import Underline from "https://esm.sh/@tiptap/extension-underline@3.24.0";
import { TextStyle, Color, BackgroundColor } from "https://esm.sh/@tiptap/extension-text-style@3.24.0";
import Link from "https://esm.sh/@tiptap/extension-link@3.24.0";
import Image from "https://esm.sh/@tiptap/extension-image@3.24.0";
import CodeBlock from "https://esm.sh/@tiptap/extension-code-block@3.24.0";
import { Table, TableRow, TableHeader, TableCell } from "https://esm.sh/@tiptap/extension-table@3.24.0";
import { Markdown } from "https://esm.sh/@tiptap/markdown@3.24.0";

const ADMONITIONS = ["note", "tip", "important", "warning", "caution"];
// Keep heading Markdown parsing independent of Heading's internal opti// Use a standalone heading node instead of Tiptap's Heading extension.
// This avoids the extension's internal this.options.levels Markdown parser path.
const SafeHeading = Node.create({
  name: "heading",
  group: "block",
  content: "inline*",
  defining: true,
  addAttributes() { return { level: { default: 1, rendered: false } }; },
  parseHTML() {
    return [1, 2, 3, 4, 5, 6].map(level => ({
      tag: "h" + level,
      attrs: { level },
    }));
  },
  renderHTML({ node, HTMLAttributes }) {
    const level = Math.min(6, Math.max(1, Number(node.attrs.level) || 1));
    return ["h" + level, HTMLAttributes, 0];
  },
  addCommands() {
    return {
      setHeading: ({ level }) => ({ commands }) => {
        const safeLevel = Math.min(6, Math.max(1, Number(level) || 1));
        return commands.setNode(this.name, { level: safeLevel });
      },
    };
  },
  parseMarkdown: (token, helpers) => {
    const level = Math.min(6, Math.max(1, Number(token.depth) || 1));
    return { type: "heading", attrs: { level }, content: helpers.parseInline(token.tokens || []) };
  },
  renderMarkdown: (node, helpers) => {
    const level = Math.min(6, Math.max(1, Number(node.attrs?.level) || 1));
    return "#".repeat(level) + " " + helpers.renderChildren(node.content || []);
  },
});
const CODE_LANGUAGES = [
  ["", "选择语言"], ["plaintext", "纯文本"], ["bash", "Bash"], ["c", "C"], ["cpp", "C++"],
  ["csharp", "C#"], ["css", "CSS"], ["diff", "Diff"], ["docker", "Docker"], ["html", "HTML"],
  ["java", "Java"], ["javascript", "JavaScript"], ["json", "JSON"], ["jsx", "JSX"],
  ["markdown", "Markdown"], ["php", "PHP"], ["python", "Python"], ["sql", "SQL"],
  ["typescript", "TypeScript"], ["tsx", "TSX"], ["xml", "XML"], ["yaml", "YAML"],
];
const HtmlSourceBlock = Node.create({
  name: "htmlSourceBlock", group: "block", atom: true, selectable: true, isolating: true,
  addAttributes() { return { html: { default: "" } }; },
  parseHTML() { return [{ tag: "div[data-fuwari-html-source]", getAttrs: el => ({ html: el.getAttribute("data-html-source") || "" }) }]; },
  renderHTML({ node }) { return ["div", { "data-fuwari-html-source": "", "data-html-source": node.attrs.html, class: "fuwari-html-source-placeholder" }, "HTML 源码区块"]; },
  addNodeView() {
    return ({ node, getPos }) => {
      const wrap = document.createElement("div");
      wrap.className = "fuwari-html-source-node";
      const label = document.createElement("div");
      label.className = "fuwari-html-source-label";
      label.textContent = "HTML 源码区块 · 双击重新编辑";
      const frame = document.createElement("iframe");
      frame.setAttribute("sandbox", "");
      frame.setAttribute("title", "HTML 安全预览");
      frame.style.cssText = "display:block;width:100%;min-height:180px;border:1px solid #ddd;border-radius:8px;background:white";
      const render = html => { frame.srcdoc = "<!doctype html><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><style>body{font:14px system-ui;padding:12px;overflow-wrap:anywhere}img,video{max-width:100%}</style>" + String(html || "").replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,"").replace(/\son[a-z]+\s*=\s*(?:\"[^\"]*\"|'[^']*'|[^\s>]+)/gi,"").replace(/javascript\s*:/gi,""); };
      render(node.attrs.html);
      wrap.append(label, frame);
      wrap.addEventListener("dblclick", () => wrap.dispatchEvent(new CustomEvent("fuwari-edit-html", { bubbles: true, detail: { html: node.attrs.html, pos: getPos() } })));
      return { dom: wrap, update(updated) { if (updated.type.name !== "htmlSourceBlock") return false; render(updated.attrs.html); return true; } };
    };
  },
  markdownTokenizer: {
    name: "htmlSourceBlock", level: "block",
    start: src => { const i = src.indexOf(":::html"); return i < 0 ? undefined : i; },
    tokenize(src) { const m = src.match(/^:::html\s*\n([\s\S]*?)\n:::(?:\n|$)/i); return m ? { type: "htmlSourceBlock", raw: m[0], html: m[1] } : undefined; },
  },
  parseMarkdown(token) { return { type: "htmlSourceBlock", attrs: { html: token.html || "" } }; },
  renderMarkdown(node) { return ":::html\n" + String(node.attrs.html || "") + "\n:::"; },
});
const FencedCodeBlock = CodeBlock.extend({
  addAttributes() { return { ...this.parent?.(), meta: { default: "" } }; },
  addNodeView() {
    return ({ node, view, getPos }) => {
      const dom = document.createElement("pre");
      dom.className = "tiptap-code-block";
      const header = document.createElement("div");
      header.className = "tiptap-code-block-header";
      const select = document.createElement("select");
      select.className = "tiptap-code-language";
      select.setAttribute("aria-label", "选择代码语言");
      select.title = "选择此代码块的编程语言";
      for (const [value, label] of CODE_LANGUAGES) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        select.append(option);
      }
      select.value = node.attrs.language || "";
      select.addEventListener("mousedown", event => event.stopPropagation());
      select.addEventListener("change", () => {
        const pos = getPos();
        if (typeof pos !== "number") return;
        const current = view.state.doc.nodeAt(pos);
        if (!current || current.type.name !== "codeBlock") return;
        view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, {
          ...current.attrs,
          language: select.value || null,
        }));
      });
      header.append(select);
      const code = document.createElement("code");
      code.className = node.attrs.language ? "language-" + node.attrs.language : "";
      dom.append(header, code);
      return {
        dom,
        contentDOM: code,
        update(updatedNode) {
          if (updatedNode.type.name !== "codeBlock") return false;
          select.value = updatedNode.attrs.language || "";
          code.className = updatedNode.attrs.language ? "language-" + updatedNode.attrs.language : "";
          return true;
        },
        stopEvent(event) { return header.contains(event.target); },
        ignoreMutation(mutation) { return header.contains(mutation.target); },
      };
    };
  },
  renderHTML({ node, HTMLAttributes }) {
    return ["pre", { ...HTMLAttributes, "data-code-meta": node.attrs.meta || "" }, ["code", { class: node.attrs.language ? "language-" + node.attrs.language : "" }, 0]];
  },
  markdownTokenizer: {
    name: "codeBlock", level: "block",
    start: src => { const i = src.indexOf("```"); const j = src.indexOf("~~~"); const n = i < 0 ? j : j < 0 ? i : Math.min(i, j); return n < 0 ? undefined : n; },
    tokenize(src) {
      const m = src.match(/^(```+|~~~+)([^\n]*)\n([\s\S]*?)\n\1(?:\n|$)/);
      if (!m) return undefined;
      const info = m[2].trim();
      const lang = (info.match(/^([^\s{]+)/) || [])[1] || "";
      const meta = info.slice(lang.length).trim();
      return { type: "codeBlock", raw: m[0], lang, meta, text: m[3] };
    },
  },
  parseMarkdown(token) {
    return { type: "codeBlock", attrs: { language: token.lang || null, meta: token.meta || "" }, content: token.text ? [{ type: "text", text: token.text }] : [] };
  },
  renderMarkdown(node) {
    const lang = node.attrs.language || "";
    const meta = node.attrs.meta || "";
    const code = (node.content || []).map(child => child.text || "").join("");
    return "```" + lang + (meta ? " " + meta : "") + "\n" + code + "\n```";
  },
});
const TextStyleWithMarkdown = TextStyle.extend({
  renderMarkdown(node, helpers) {
    const attrs = node.attrs || {};
    const styles = [];
    if (attrs.color) styles.push("color:" + String(attrs.color).replace(/[^#(),.%a-zA-Z0-9 -]/g, ""));
    if (attrs.backgroundColor) styles.push("background-color:" + String(attrs.backgroundColor).replace(/[^#(),.%a-zA-Z0-9 -]/g, ""));
    const content = helpers.renderChildren(node.content || []);
    return styles.length ? '<span style="' + styles.join(";") + '">' + content + "</span>" : content;
  },
});
const safeText = (value) => String(value ?? "").replace(/[<>]/g, "");
const Admonition = Node.create({
  name: "fuwariAdmonition", group: "block", content: "block+",
  defining: true, isolating: true,
  addAttributes() { return { kind: { default: "note" }, title: { default: "" } }; },
  parseHTML() { return [{ tag: "aside[data-fuwari-admonition]", getAttrs: el => ({ kind: el.getAttribute("data-kind") || "note", title: el.getAttribute("data-title") || "" }) }]; },
  renderHTML({ node, HTMLAttributes }) { return ["aside", mergeAttributes(HTMLAttributes, { "data-fuwari-admonition": "", "data-kind": node.attrs.kind, "data-title": node.attrs.title, class: "fuwari-admonition fuwari-admonition-" + node.attrs.kind }), 0]; },
  markdownTokenizer: {
    name: "fuwariAdmonition", level: "block",
    start: src => { const m = src.match(/^:::(?:note|tip|important|warning|caution)\b|^> \[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/m); return m ? m.index : undefined; },
    tokenize(src, tokens, lexer) {
      const m = src.match(/^:::(note|tip|important|warning|caution)(?:[ \t]+([^\n]+)|\[([^\]\n]+)\])?\n([\s\S]*?)\n:::(?:\n|$)/i);
      if (m) return { type: "fuwariAdmonition", raw: m[0], kind: m[1].toLowerCase(), title: (m[2] || m[3] || "").trim(), text: m[4] };
      const alert = src.match(/^(?:> \[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*\n)(?:> ?([^\n]*)(?:\n|$))+/i);
      if (!alert) return undefined;
      const body = alert[0].split("\n").slice(1).map(line => line.replace(/^> ?/, "")).join("\n").trim();
      return { type: "fuwariAdmonition", raw: alert[0], kind: alert[1].toLowerCase(), title: "", text: body };
    },
  },
  parseMarkdown(token) { const text = String(token.text || ""); return { type: "fuwariAdmonition", attrs: { kind: token.kind || "note", title: token.title || "" }, content: [{ type: "paragraph", content: text ? [{ type: "text", text }] : [] }] }; },
  renderMarkdown(node, helpers) { const body = helpers.renderChildren(node.content || []); return ":::" + node.attrs.kind + (node.attrs.title ? " " + node.attrs.title : "") + "\n" + body + "\n:::"; },
});
const MathBlock = Node.create({
  name: "mathBlock", group: "block", atom: true, code: true,
  addAttributes() { return { latex: { default: "" } }; },
  parseHTML() { return [{ tag: "div[data-math-block]", getAttrs: el => ({ latex: el.getAttribute("data-latex") || el.textContent || "" }) }]; },
  renderHTML({ node }) { return ["div", { "data-math-block": "", "data-latex": node.attrs.latex, class: "math-block" }, node.attrs.latex]; },
  markdownTokenizer: { name: "mathBlock", level: "block", start: src => { const i = src.indexOf("$"); return i < 0 ? undefined : i; }, tokenize(src) { const m = src.match(/^\$\$\s*\n([\s\S]*?)\n\$\$(?:\n|$)/); return m ? { type: "mathBlock", raw: m[0], latex: m[1] } : undefined; } },
  parseMarkdown(token) { return { type: "mathBlock", attrs: { latex: token.latex } }; },
  renderMarkdown(node) { return "$$\n" + node.attrs.latex + "\n$$"; },
});
const Video = Node.create({
  name: "fuwariVideo", group: "block", atom: true, selectable: true,
  addAttributes() { return { src: { default: "" }, title: { default: "视频播放器" }, width: { default: "960" }, height: { default: "540" } }; },
  parseHTML() { return [{ tag: "iframe[src]", getAttrs: el => ({ src: el.getAttribute("src"), title: el.getAttribute("title") || "视频播放器", width: el.getAttribute("width") || "960", height: el.getAttribute("height") || "540" }) }]; },
  renderHTML({ node }) { return ["div", { class: "video-container", "data-video-src": node.attrs.src }, ["iframe", { src: node.attrs.src, title: node.attrs.title, width: node.attrs.width, height: node.attrs.height, loading: "lazy", allowfullscreen: "true", frameborder: "0" }]]; },
  markdownTokenizer: { name: "fuwariVideo", level: "block", start: src => { const i = src.toLowerCase().indexOf("<iframe"); return i < 0 ? undefined : i; }, tokenize(src) { const m = src.match(/^<iframe\b([^>]*)>(?:[\s\S]*?<\/iframe>)?/i); if (!m) return undefined; const attr = name => { const hit = m[1].match(new RegExp(name + "=([^\\s>]+)", "i")); return hit ? hit[1].replace(/^["']|["']$/g, "") : ""; }; const frameSrc = attr("src"); return { type: "fuwariVideo", raw: m[0], src: frameSrc, title: attr("title") || "视频播放器", width: attr("width") || "960", height: attr("height") || "540" }; } },
  parseMarkdown(token) { return { type: "fuwariVideo", attrs: { src: token.src, title: token.title, width: token.width, height: token.height } }; },
  renderMarkdown(node) { const a = node.attrs; return '<iframe src="' + a.src + '" title="' + safeText(a.title) + '" width="' + a.width + '" height="' + a.height + '" loading="lazy" allowfullscreen></iframe>'; },
});

const GithubRepoCard = Node.create({
  name: "githubRepoCard", group: "block", atom: true, selectable: true,
  addAttributes() { return { repo: { default: "saicaca/fuwari" } }; },
  parseHTML() { return [{ tag: "div[data-github-repo-card]", getAttrs: el => ({ repo: el.getAttribute("data-repo") || "" }) }]; },
  renderHTML({ node }) { return ["div", { "data-github-repo-card": "", "data-repo": node.attrs.repo }, node.attrs.repo]; },
  addNodeView() {
    return ({ node }) => {
      const wrap = document.createElement("div");
      wrap.style.cssText = "display:flex;gap:12px;padding:14px 16px;border:1px solid #dbe2ea;border-radius:12px;background:#fff;color:#1f2937;max-width:680px";
      const icon = document.createElement("span"); icon.textContent = "⑂"; icon.style.cssText = "font-size:25px;color:#64748b";
      const body = document.createElement("div"); body.style.cssText = "min-width:0;flex:1";
      const link = document.createElement("a"); link.textContent = node.attrs.repo; link.href = "https://github.com/" + node.attrs.repo; link.target = "_blank"; link.rel = "noopener noreferrer"; link.style.cssText = "font-weight:700;color:#0969da;text-decoration:none";
      const desc = document.createElement("div"); desc.textContent = "正在加载仓库信息…"; desc.style.cssText = "font-size:13px;color:#57606a;margin-top:6px";
      const stats = document.createElement("div"); stats.style.cssText = "display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:#57606a;margin-top:9px";
      body.append(link, desc, stats); wrap.append(icon, body);
      fetch("https://api.github.com/repos/" + node.attrs.repo, {headers:{Accept:"application/vnd.github+json"}})
        .then(r => { if (!r.ok) throw Error("unavailable"); return r.json(); })
        .then(d => {
          link.textContent = d.full_name || node.attrs.repo;
          desc.textContent = d.description || "暂无仓库描述";
          const values = ["★ " + (d.stargazers_count || 0).toLocaleString(), "⑂ " + (d.forks_count || 0).toLocaleString(), d.language || "未指定语言", d.license?.spdx_id].filter(Boolean);
          stats.replaceChildren(...values.map(v => { const e=document.createElement("span"); e.textContent=v; return e; }));
        }).catch(() => { desc.textContent = "暂时无法获取仓库信息，发布后仍会显示仓库卡片。"; });
      return {dom:wrap, update(updated) { return updated.type.name === "githubRepoCard" && updated.attrs.repo === node.attrs.repo; }};
    };
  },
  markdownTokenizer: {
    name: "githubRepoCard", level: "block",
    start: src => { const i=src.indexOf("::github{"); return i < 0 ? undefined : i; },
    tokenize(src) { const m=src.match(/^::github\{repo=["']([^"']+)["']\}(?:\n|$)/); return m ? {type:"githubRepoCard",raw:m[0],repo:m[1]} : undefined; }
  },
  parseMarkdown(token) { return {type:"githubRepoCard",attrs:{repo:token.repo || ""}}; },
  renderMarkdown(node) { return '::github{repo="' + String(node.attrs.repo || "").replace(/["\\]/g,"") + '"}'; }
});

const InlineMath = Node.create({
  name: "inlineMath", group: "inline", inline: true, atom: true,
  addAttributes() { return { latex: { default: "" } }; },
  parseHTML() { return [{ tag: "span[data-inline-math]", getAttrs: el => ({ latex: el.getAttribute("data-latex") || el.textContent || "" }) }]; },
  renderHTML({ node }) { return ["span", { "data-inline-math": "", "data-latex": node.attrs.latex, class: "math-inline" }, node.attrs.latex]; },
  markdownTokenizer: { name: "inlineMath", level: "inline", start: src => { const i = src.indexOf("$"); return i < 0 ? undefined : i; }, tokenize(src) { const m = src.match(/^\$([^$\n]+)\$/); return m ? { type: "inlineMath", raw: m[0], latex: m[1] } : undefined; } },
  parseMarkdown(token) { return { type: "inlineMath", attrs: { latex: token.latex } }; },
  renderMarkdown(node) { return "$" + node.attrs.latex + "$"; },
});

function validateVideoUrl(value) {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase().replace(/^www\./, "");
    return ((h === "youtube.com" || h === "youtube-nocookie.com") && u.pathname.startsWith("/embed/")) ||
      (h === "player.bilibili.com" && u.pathname.startsWith("/player.html"));
  } catch { return false; }
}

export function createFuwariEditor({ element, initialMarkdown = "", onUpdate, onImageUpload } = {}) {
  if (!element) throw new Error("编辑器容器不存在");
  const editor = new Editor({
    element,
    extensions: [
      StarterKit.configure({ link: false, underline: false, codeBlock: false, heading: false }),
      SafeHeading,
      FencedCodeBlock,
      Underline,
      TextStyleWithMarkdown, Color, BackgroundColor,
      Link.configure({ openOnClick: false, autolink: true, protocols: ["http", "https", "mailto"] }),
      Image.configure({ inline: false, allowBase64: false }),
      Table.configure({ resizable: true }), TableRow, TableHeader, TableCell,
      HtmlSourceBlock, Admonition, MathBlock, InlineMath, Video, GithubRepoCard, Markdown.configure({ markedOptions: { gfm: true, breaks: false } }),
    ],
    content: initialMarkdown,
    contentType: "markdown",
    editorProps: {
      attributes: { class: "tiptap-content", spellcheck: "true" },
      handlePaste(view, event) {
        const html = event.clipboardData?.getData("text/html") || "";
        if (html.includes("<iframe")) {
          const doc = new DOMParser().parseFromString(html, "text/html");
          const frame = doc.querySelector("iframe");
          const src = frame?.getAttribute("src") || "";
          if (validateVideoUrl(src)) {
            event.preventDefault();
            const node = view.state.schema.nodes.fuwariVideo.create({ src, title: frame.getAttribute("title") || "视频播放器" });
            view.dispatch(view.state.tr.replaceSelectionWith(node));
            return true;
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => onUpdate?.(editor.getMarkdown()),
  });
  return {
    editor,
    setMarkdown(markdown) { editor.commands.setContent(markdown || "", { contentType: "markdown" }); },
    getMarkdown() { return editor.getMarkdown(); },
    focus() { editor.commands.focus(); },
    destroy() { editor.destroy(); },
    insertImage(src, alt = "图片说明") { editor.chain().focus().setImage({ src, alt }).run(); },
    insertHtmlBlock(html) { return editor.chain().focus().insertContent({ type: "htmlSourceBlock", attrs: { html: String(html || "") } }).run(); },
    insertHtmlBlockAt(from, to, html) {
      const start = Math.max(0, Math.min(Number(from) || 0, editor.state.doc.content.size));
      const end = Math.max(start, Math.min(Number(to) || start, editor.state.doc.content.size));
      return editor.chain().insertContentAt({ from: start, to: end }, { type: "htmlSourceBlock", attrs: { html: String(html || "") } }).run();
    },
    updateHtmlBlockAt(pos, html) { const node = editor.state.doc.nodeAt(Number(pos)); if (!node || node.type.name !== "htmlSourceBlock") return false; return editor.commands.command(({ tr }) => { tr.setNodeMarkup(Number(pos), undefined, { ...node.attrs, html: String(html || "") }); return true; }); },
    insertGithubCard(repo) {
      const value = String(repo || "").trim();
      if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value)) throw new Error("仓库格式不正确");
      return editor.chain().focus().insertContent({ type: "githubRepoCard", attrs: { repo: value } }).run();
    },
    insertVideo(attrs) {
      if (!validateVideoUrl(attrs?.src)) throw new Error("仅支持安全的 YouTube / Bilibili 播放器地址");
      editor.chain().focus().insertContent({ type: "fuwariVideo", attrs }).run();
    },
    insertAdmonition(kind = "note") {
      if (!ADMONITIONS.includes(kind)) throw new Error("提示框类型无效");
      editor.chain().focus().insertContent({ type: "fuwariAdmonition", attrs: { kind, title: "" }, content: [{ type: "paragraph" }] }).run();
    },
  };
}
