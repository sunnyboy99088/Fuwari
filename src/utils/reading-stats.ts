/**
 * Estimate readable word count and reading time for Markdown/HTML article content.
 * Chinese characters count individually; Latin words and numbers count as tokens.
 */
export function getReadingStats(source: string): { words: number; minutes: number } {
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
  const minutes = Math.max(1, Math.ceil(chineseCharacters / 300 + latinWords / 200));
  return { words, minutes };
}
