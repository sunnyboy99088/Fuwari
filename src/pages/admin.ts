import adminHtml from "../admin/index.html?raw";

export const prerender = false;

export async function GET() {
  return new Response(adminHtml, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store, no-cache, must-revalidate, max-age=0",
      "x-content-type-options": "nosniff",
    },
  });
}
