// Health check endpoint for monitoring.
export async function onRequestGet(): Promise<Response> {
  return new Response(
    JSON.stringify({
      ok: true,
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    }),
    {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    }
  );
}
