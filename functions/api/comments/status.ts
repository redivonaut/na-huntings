// Reports whether the comments system is configured, so the UI can show an
// honest status instead of a false "sent" confirmation. Only the delivery
// method is exposed — never the token or any stored comment.
interface Env {
  COMMENTS?: KVNamespace;
}

export async function onRequestGet({ env }: { env: Env }): Promise<Response> {
  return new Response(
    JSON.stringify({ ok: true, configured: !!env.COMMENTS, method: env.COMMENTS ? 'kv' : null }),
    {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    }
  );
}
