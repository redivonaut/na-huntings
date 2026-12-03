import { describe, expect, it } from 'vitest';
import { onRequest } from '../functions/_middleware';

const REQUIRED_HEADERS = [
  'X-Content-Type-Options',
  'X-DNS-Prefetch-Control',
  'X-Permitted-Cross-Domain-Policies',
  'Cross-Origin-Resource-Policy',
  'Referrer-Policy',
  'X-Frame-Options',
  'Permissions-Policy',
  'Cross-Origin-Opener-Policy',
  'Strict-Transport-Security',
] as const;

describe('Pages Functions security middleware', () => {
  it('adds security headers while preserving body, status, content type, CORS, cache, and existing headers', async () => {
    const original = new Response('hello', {
      status: 201,
      statusText: 'Created',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=300, s-maxage=300',
        'Access-Control-Allow-Origin': '*',
        'X-Original': 'kept',
      },
    });

    const response = await onRequest({ next: async () => original.clone() });
    expect(response.status).toBe(201);
    expect(response.statusText).toBe('Created');
    expect(await response.text()).toBe('hello');
    expect(response.headers.get('Content-Type')).toBe('application/json; charset=utf-8');
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300, s-maxage=300');
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(response.headers.get('X-Original')).toBe('kept');
    for (const header of REQUIRED_HEADERS)
      expect(response.headers.get(header), header).toBeTruthy();
  });

  it('preserves Pages Function error responses', async () => {
    const original = Response.json(
      { ok: false, error: 'parse_failed' },
      {
        status: 502,
        headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
    const response = await onRequest({ next: async () => original.clone() });
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ ok: false, error: 'parse_failed' });
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('rebuilds immutable redirect responses before adding headers', async () => {
    const response = await onRequest({
      next: async () => Response.redirect('https://example.test/', 302),
    });
    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe('https://example.test/');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('converts Response.error() into a protected 500 response', async () => {
    const response = await onRequest({ next: async () => Response.error() });
    expect(response.status).toBe(500);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('converts a rejected next() into a protected 500 response', async () => {
    const response = await onRequest({
      next: async () => {
        throw new Error('boom');
      },
    });
    expect(response.status).toBe(500);
    expect(await response.text()).toBe('Internal Server Error');
    expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });
});
