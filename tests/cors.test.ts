import { describe, expect, it, vi } from 'vitest';
import { onRequest } from '../functions/_middleware';

describe('Pages Functions CORS', () => {
  it('answers OPTIONS preflight for API routes without calling the handler', async () => {
    const next = vi.fn(async () => new Response('nope', { status: 500 }));
    const response = await onRequest({
      request: new Request('http://localhost/api/join', { method: 'OPTIONS' }),
      next,
    });

    expect(response.status).toBe(204);
    expect(next).not.toHaveBeenCalled();
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(response.headers.get('Access-Control-Allow-Methods')).toBe('POST, OPTIONS');
    expect(response.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type');
    expect(response.headers.get('Access-Control-Max-Age')).toBe('86400');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('advertises only methods supported by each API route', async () => {
    for (const [path, methods] of [
      ['/api/join', 'POST, OPTIONS'],
      ['/api/join-status', 'GET, OPTIONS'],
      ['/api/relayers', 'GET, OPTIONS'],
      ['/api/stats', 'GET, OPTIONS'],
      ['/api/not-a-route', 'OPTIONS'],
    ]) {
      const response = await onRequest({
        request: new Request(`http://localhost${path}`, { method: 'OPTIONS' }),
        next: async () => new Response(null),
      });
      expect(response.headers.get('Access-Control-Allow-Methods'), path).toBe(methods);
    }
  });

  it('applies CORS to API responses and errors, not static pages', async () => {
    const api = await onRequest({
      request: new Request('http://localhost/api/join', { method: 'POST' }),
      next: async () => new Response('bad', { status: 400 }),
    });
    expect(api.headers.get('Access-Control-Allow-Origin')).toBe('*');

    const page = await onRequest({
      request: new Request('http://localhost/join/'),
      next: async () => new Response('ok'),
    });
    expect(page.headers.has('Access-Control-Allow-Origin')).toBe(false);
  });
});
