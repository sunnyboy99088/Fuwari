/**
 * Estimate readable word count and reading time for Markdown/HTML article content.
 * Chinese characters count individually; Latin words and numbers count as tokens.
 */
export function getReadingStats(source: string, videoSeconds = 0): { words: number; minutes: number } {
  const text = String(source || "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1 ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/[^\s)]+/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/[`*_~>#|]/g, " ");

  const chineseCharacters = text.match(/[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/g)?.length ?? 0;
  const latinWords = text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g)?.length ?? 0;
  const words = chineseCharacters + latinWords;
  const minutes = Math.max(1, Math.ceil(chineseCharacters / 300 + latinWords / 200 + Math.max(0, videoSeconds) / 60));
  return { words, minutes };
}


/** Resolve durations for embedded Bilibili videos and explicit HTML video metadata. */
export async function getVideoDurationSeconds(source: string): Promise<number> {
  const content = String(source || "");
  let totalSeconds = 0;
  const seen = new Set<string>();

  // Native video tags can provide an explicit duration in seconds or HH:MM:SS.
  for (const match of content.matchAll(/<video\\b[^>]*>/gi)) {
    const tag = match[0];
    const raw = tag.match(/\\b(?:data-duration|duration)\\s*=\\s*["']([^"']+)["']/i)?.[1];
    if (!raw) continue;
    const parts = raw.split(":").map(Number);
    if (parts.length && parts.every(Number.isFinite)) {
      const seconds = parts.reduce((sum, part) => sum * 60 + part, 0);
      if (seconds > 0) totalSeconds += seconds;
    }
  }

  // Bilibili's public view API exposes the actual duration in seconds.
  const bvids = content.match(/\\bBV[0-9A-Za-z]{10}\\b/g) || [];
  for (const bvid of bvids) {
    if (seen.has(bvid)) continue;
    seen.add(bvid);
    try {
      const response = await fetch(`https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`, {
        headers: {
          accept: "application/json",
          referer: "https://www.bilibili.com/",
        },
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) continue;
      const payload = await response.json() as { code?: number; data?: { duration?: number } };
      const duration = Number(payload.data?.duration || 0);
      if ((payload.code === undefined || payload.code === 0) && Number.isFinite(duration) && duration > 0) {
        totalSeconds += duration;
      }
    } catch {}
  }
  return totalSeconds;
}
