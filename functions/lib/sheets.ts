// Shared helpers for Pages Functions: fetch a published Google Sheet CSV with
// a short Cloudflare Cache API TTL, and fall back cleanly on failure.

export const SHEET_ID =
  '2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w';

export const GIDS = {
  guidelines: '897422991',
  relayers: '0',
  statistics: '2028220328',
} as const;

export const TTL_SECONDS = 300; // 5 minutes

export function sheetUrl(gid: string): string {
  return `https://docs.google.com/spreadsheets/d/e/${SHEET_ID}/pub?gid=${gid}&single=true&output=csv`;
}

// Fetch text with Cache API caching. Returns null if anything fails so callers
// can serve a static fallback rather than an error.
export async function fetchSheetCsv(gid: string): Promise<string | null> {
  const url = sheetUrl(gid);
  try {
    const cache = (globalThis as any).caches?.default;
    const cacheKey = new Request(url);
    if (cache) {
      try {
        const hit = await cache.match(cacheKey);
        if (hit) return await hit.text();
      } catch {
        // A cache read failure must not prevent a fresh network fetch.
      }
    }
    const response = await fetch(url, {
      headers: { 'User-Agent': 'NA-Hunts-Relay/1.0' },
      cf: { cacheTtl: TTL_SECONDS } as any,
    });
    if (!response.ok) return null;
    const text = await response.text();
    if (cache) {
      try {
        await cache.put(
          cacheKey,
          new Response(text, {
            headers: { 'Cache-Control': `public, max-age=${TTL_SECONDS}` },
          }),
        );
      } catch {
        // Caching is optional; a cache write failure must not discard valid sheet data.
      }
    }
    return text;
  } catch {
    return null;
  }
}

function respond(body: unknown, status: number, cached: boolean): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cached
        ? `public, max-age=${TTL_SECONDS}, s-maxage=${TTL_SECONDS}`
        : 'no-store',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

export function json(data: unknown, cached = true): Response {
  return respond(data, 200, cached);
}

// Upstream failures must not look like success: the browser clients branch on
// `response.ok`, so an error body has to carry a non-2xx status.
export function jsonError(error: string, status = 502): Response {
  return respond({ error }, status, false);
}
