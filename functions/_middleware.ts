const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-DNS-Prefetch-Control': 'off',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'Cross-Origin-Resource-Policy': 'cross-origin',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), accelerometer=(), gyroscope=(), magnetometer=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
} as const;

function protected500(): Response {
  return new Response('Internal Server Error', {
    status: 500,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function addSecurityHeaders(response: Response): Response {
  const output = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });

  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    output.headers.set(name, value);
  }

  return output;
}

export async function onRequest(context: { next: () => Promise<any> }): Promise<Response> {
  let response: any;
  try {
    response = await context.next();
  } catch {
    return addSecurityHeaders(protected500());
  }

  try {
    return addSecurityHeaders(response);
  } catch {
    return addSecurityHeaders(protected500());
  }
}
