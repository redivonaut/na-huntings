// Shared helpers for Pages Functions: fetch a published Google Sheet CSV with
// multi-layer caching (KV → Cache API → network), ETag support, and fallback.

export const SHEET_ID =
  '2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w';

export const GIDS = {
  guidelines: '897422991',
  relayers: '0',
  statistics: '2028220328',
} as const;

export const TTL_SECONDS = 300; // 5 minutes (Cache API)
export const KV_TTL_SECONDS = 900; // 15 minutes (KV)

export interface Env {
  SHEET_CACHE?: KVNamespace;
}

export function sheetUrl(gid: string): string {
  return `https://docs.google.com/spreadsheets/d/e/${SHEET_ID}/pub?gid=${gid}&single=true&output=csv`;
}

export function cacheKey(gid: string): string {
  return `sheet:${gid}`;
}

// Fetch text with multi-layer caching: KV (15 min) → Cache API (5 min) → network.
// Returns null if anything fails so callers can serve a static fallback.
export async function fetchSheetCsv(gid: string, env: Env): Promise<string | null> {
  const url = sheetUrl(gid);
  const key = cacheKey(gid);

  // 1. Try KV first (15 min TTL)
  if (env.SHEET_CACHE) {
    try {
      const kvData = await env.SHEET_CACHE.get(key, { type: 'text' });
      if (kvData) return kvData;
    } catch {
      // KV read failure: continue to Cache API
    }
  }

  // 2. Try Cache API (5 min TTL)
  try {
    const cache = (globalThis as any).caches?.default;
    const cacheKeyReq = new Request(url);
    if (cache) {
      try {
        const hit = await cache.match(cacheKeyReq);
        if (hit) return await hit.text();
      } catch {
        // Cache read failure: continue to network
      }
    }
  } catch {
    // Cache API unavailable: continue to network
  }

  // 3. Fetch from network with ETag support
  const etagKey = `${key}:etag`;
  let etag: string | null = null;
  if (env.SHEET_CACHE) {
    try {
      etag = await env.SHEET_CACHE.get(etagKey, { type: 'text' });
    } catch {
      // ignore
    }
  }

  const headers: Record<string, string> = {
    'User-Agent': 'NA-Hunts-Relay/1.0',
  };
  if (etag) headers['If-None-Match'] = etag;

  const response = await fetch(url, {
    headers,
    cf: { cacheTtl: TTL_SECONDS } as any,
  });

  // 304 Not Modified — use cached data if available
  if (response.status === 304) {
    if (env.SHEET_CACHE) {
      try {
        const cached = await env.SHEET_CACHE.get(key, { type: 'text' });
        if (cached) return cached;
      } catch {
        // ignore
      }
    }
    // Fall back to Cache API
    try {
      const cache = (globalThis as any).caches?.default;
      const cacheKeyReq = new Request(url);
      if (cache) {
        const hit = await cache.match(cacheKeyReq);
        if (hit) return await hit.text();
      }
    } catch {
      // ignore
    }
    return null;
  }

  if (!response.ok) return null;

  // Store new ETag
  const newEtag = response.headers.get('ETag');
  if (newEtag && env.SHEET_CACHE) {
    try {
      await env.SHEET_CACHE.put(etagKey, newEtag, { expirationTtl: KV_TTL_SECONDS });
    } catch {
      // ignore
    }
  }

  const text = await response.text();

  // 4. Store in KV (15 min TTL)
  if (env.SHEET_CACHE) {
    try {
      await env.SHEET_CACHE.put(key, text, { expirationTtl: KV_TTL_SECONDS });
    } catch {
      // KV write failure: data is still valid
    }
  }

  // 5. Store in Cache API (5 min TTL)
  try {
    const cache = (globalThis as any).caches?.default;
    const cacheKeyReq = new Request(url);
    if (cache) {
      await cache.put(
        cacheKeyReq,
        new Response(text, {
          headers: { 'Cache-Control': `public, max-age=${TTL_SECONDS}` },
        })
      );
    }
  } catch {
    // Cache write failure: data is still valid
  }

  return text;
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
