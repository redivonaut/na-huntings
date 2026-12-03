const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-DNS-Prefetch-Control': 'off',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'Cross-Origin-Resource-Policy': 'cross-origin',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy':
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), accelerometer=(), gyroscope=(), magnetometer=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
} as const;

function isApiRequest(request?: Request): boolean {
  if (!request) return false;
  try {
    return new URL(request.url).pathname.startsWith('/api/');
  } catch {
    return false;
  }
}

function allowedApiMethods(request: Request): string {
  const pathname = new URL(request.url).pathname;
  if (pathname === '/api/join') return 'POST, OPTIONS';
  if (pathname === '/api/join-status' || pathname === '/api/relayers' || pathname === '/api/stats')
    return 'GET, OPTIONS';
  if (pathname === '/api/comments') return 'GET, POST, OPTIONS';
  if (pathname === '/api/comments/status') return 'GET, OPTIONS';
  if (pathname.startsWith('/api/comments/')) return 'PATCH, OPTIONS';
  if (pathname === '/api/moderation/pending') return 'GET, OPTIONS';
  return 'OPTIONS';
}

function protected500(): Response {
  return new Response('Internal Server Error', {
    status: 500,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function addSecurityHeaders(response: Response, request?: Request): Response {
  const output = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });

  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    output.headers.set(name, value);
  }

  if (isApiRequest(request)) output.headers.set('Access-Control-Allow-Origin', '*');
  return output;
}

export async function onRequest(context: {
  next: () => Promise<any>;
  request?: Request;
}): Promise<Response> {
  const { request } = context;

  if (request?.method === 'OPTIONS' && isApiRequest(request)) {
    return addSecurityHeaders(
      new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': allowedApiMethods(request),
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
          'Cache-Control': 'no-store',
        },
      }),
      request
    );
  }

  let response: any;
  try {
    response = await context.next();
  } catch {
    return addSecurityHeaders(protected500(), request);
  }

  try {
    return addSecurityHeaders(response, request);
  } catch {
    return addSecurityHeaders(protected500(), request);
  }
}
