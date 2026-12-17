import { Env, fail, json, originOK, requireAdmin } from "../_lib";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!originOK(request)) return fail("请求来源无效", 403);
  if (!await requireAdmin(request, env)) return fail("请先登录", 401);
  if (!env.MEDIA) return fail("R2 图片存储尚未绑定", 503);
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("请选择图片文件");
  const ext = TYPES[file.type];
  if (!ext) return fail("仅支持 JPG、PNG、WebP、GIF、AVIF 图片");
  if (file.size <= 0 || file.size > 8 * 1024 * 1024) return fail("图片大小不能超过 8 MB");
  const now = new Date();
  const key = `uploads/${now.getUTCFullYear()}/${String(now.getUTCMonth()+1).padStart(2,"0")}/${crypto.randomUUID()}.${ext}`;
  await env.MEDIA.put(key, file.stream(), {
    httpMetadata: { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" },
    customMetadata: { originalName: file.name.slice(0, 120) },
  });
  return json({ ok: true, key, url: `/api/media?key=${encodeURIComponent(key)}`, size: file.size });
};
