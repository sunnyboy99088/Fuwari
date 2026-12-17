import type { Env } from "./_lib";

const API = "https://api.github.com";
const DEFAULT_REPO = "sunnyboy99088/Fuwari";

export interface PostInput {
  title: string;
  slug: string;
  description: string;
  content_markdown: string;
  cover_image: string;
  category: string;
  tags: string[];
  status: "draft" | "published";
  published?: string;
}

export function yamlString(value: string): string {
  return JSON.stringify(value ?? "");
}

export function buildPostMarkdown(input: PostInput): string {
  const published = input.published || new Date().toISOString().slice(0, 10);
  const tags = input.tags.length ? `[${input.tags.map(yamlString).join(", ")}]` : "[]";
  const frontmatter = [
    "---",
    `title: ${yamlString(input.title)}`,
    `published: ${published}`,
    `description: ${yamlString(input.description)}`,
    `image: ${yamlString(input.cover_image)}`,
    `tags: ${tags}`,
    `category: ${yamlString(input.category)}`,
    `draft: ${input.status === "draft"}`,
    "---",
    "",
  ].join("\n");
  return frontmatter + input.content_markdown.replace(/^\uFEFF/, "").trimEnd() + "\n";
}

function encodeBase64Utf8(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

async function github<T>(env: Env, path: string, init: RequestInit = {}): Promise<T> {
  if (!env.GITHUB_TOKEN) throw new Error("服务器尚未配置 GitHub 写入授权");
  const response = await fetch(API + path, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "Fuwari-CMS",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });
  const raw = await response.text();
  const data = raw ? JSON.parse(raw) : {};
  if (!response.ok) {
    const message = typeof data.message === "string" ? data.message : `GitHub API HTTP ${response.status}`;
    if (response.status === 401 || response.status === 403) throw new Error("GitHub 授权失败或缺少仓库 Contents 写入权限");
    if (response.status === 404) throw new Error("GitHub 仓库或文章文件不存在");
    throw new Error(message);
  }
  return data as T;
}

export async function repositoryPath(env: Env): Promise<string> {
  const repo = env.GITHUB_REPOSITORY || DEFAULT_REPO;
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) throw new Error("GITHUB_REPOSITORY 配置无效");
  return repo;
}

export async function writePostToGitHub(env: Env, slug: string, markdown: string, existingSha?: string): Promise<{ sha: string; path: string; commit: string }> {
  const repo = await repositoryPath(env);
  const path = `src/content/posts/${slug}.md`;
  const payload: Record<string, string> = {
    message: `cms: ${existingSha ? "update" : "publish"} post ${slug}`,
    content: encodeBase64Utf8(markdown),
  };
  if (existingSha) payload.sha = existingSha;
  const result = await github<{ content: { sha: string; path: string }; commit: { sha: string } }>(
    env,
    `/repos/${repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}`,
    { method: "PUT", body: JSON.stringify(payload) },
  );
  return { sha: result.content.sha, path, commit: result.commit.sha };
}

export async function readPostFromGitHub(env: Env, slug: string): Promise<{ sha: string; path: string }> {
  const repo = await repositoryPath(env);
  const path = `src/content/posts/${slug}.md`;
  const result = await github<{ sha: string; path: string }>(
    env,
    `/repos/${repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}`,
  );
  return { sha: result.sha, path: result.path };
}

export async function deletePostFromGitHub(env: Env, slug: string): Promise<string> {
  const repo = await repositoryPath(env);
  const current = await readPostFromGitHub(env, slug);
  const result = await github<{ commit: { sha: string } }>(
    env,
    `/repos/${repo}/contents/${current.path.split("/").map(encodeURIComponent).join("/")}`,
    { method: "DELETE", body: JSON.stringify({ message: `cms: delete post ${slug}`, sha: current.sha }) },
  );
  return result.commit.sha;
}
