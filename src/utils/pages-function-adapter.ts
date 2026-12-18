export function pagesFunction(handler: (context: any) => Promise<Response> | Response) {
  return async ({ request, locals, params }: any): Promise<Response> => {
    const runtime = (locals as any)?.runtime;
    const env = runtime?.env;
    if (!env?.DB) {
      return Response.json({ error: "服务端数据库绑定不可用" }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    return handler({ request, env, params: params || {} });
  };
}
