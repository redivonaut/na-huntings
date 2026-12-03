import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const headers = readFileSync('public/_headers', 'utf8');
const middleware = readFileSync('functions/_middleware.ts', 'utf8');

describe('_headers and middleware header sources', () => {
  it('uses valid Cloudflare Pages syntax and no API shadowing duplicate', () => {
    expect(headers).toContain('/*');
    expect(headers).not.toContain('*/');
    expect(headers).not.toContain('/api/*');
    expect(headers.endsWith('\n')).toBe(true);
  });

  it('uses one CORP value per source and no conflicting _headers entry', () => {
    expect(headers).toContain('Cross-Origin-Resource-Policy: cross-origin');
    expect(headers).not.toContain('Cross-Origin-Resource-Policy: same-origin');
    expect(middleware).toContain("'Cross-Origin-Resource-Policy': 'cross-origin'");
  });

  it('keeps CSP in _headers and does not shadow it in middleware', () => {
    expect(headers).toContain("Content-Security-Policy: default-src 'self'");
    expect(headers).toContain("font-src 'self'");
    expect(headers).toContain("connect-src 'self'");
    expect(headers).toContain("frame-ancestors 'none'");
    expect(middleware).not.toContain('Content-Security-Policy');
  });

  it('keeps required security headers available', () => {
    for (const header of [
      'X-Content-Type-Options',
      'X-DNS-Prefetch-Control',
      'X-Permitted-Cross-Domain-Policies',
      'Referrer-Policy',
      'X-Frame-Options',
      'Permissions-Policy',
      'Cross-Origin-Opener-Policy',
      'Strict-Transport-Security',
    ]) {
      expect(headers).toContain(header);
      expect(middleware).toContain(header);
    }
  });
});
