const baseUrl = (process.env.SMOKE_BASE_URL || 'https://na-hunt.ing').replace(/\/$/, '');
const accessProtected = process.env.SMOKE_ACCESS_PROTECTED === '1';
const clientId = process.env.CF_ACCESS_CLIENT_ID;
const clientSecret = process.env.CF_ACCESS_CLIENT_SECRET;
const hasServiceToken = Boolean(clientId && clientSecret);

const paths = [
  { path: '/', expectedStatus: 200 },
  { path: '/relayers/', expectedStatus: 200 },
  { path: '/join/', expectedStatus: 200 },
  { path: '/definitely-not-a-page', expectedStatus: 404 },
  { path: '/api/stats', expectedStatus: 200 },
  { path: '/api/relayers', expectedStatus: 200 },
  { path: '/api/join-status', expectedStatus: 200 },
  { path: '/starlight26.ics', expectedStatus: 200 },
];

if (accessProtected && !hasServiceToken) {
  console.log(
    `SKIP production smoke checks for protected ${baseUrl}: no Cloudflare Access service token configured.`
  );
  process.exit(0);
}

const headers = hasServiceToken
  ? { 'CF-Access-Client-Id': clientId, 'CF-Access-Client-Secret': clientSecret }
  : {};

let failures = 0;
const selectedPaths =
  process.env.SMOKE_IGNORE_ROOT === '1' ? paths.filter(entry => entry.path !== '/') : paths;

for (const { path, expectedStatus } of selectedPaths) {
  const url = `${baseUrl}${path}`;
  try {
    const response = await fetch(url, {
      headers,
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    });

    if (response.status !== expectedStatus) {
      failures++;
      console.error(
        `FAIL ${path}: expected ${expectedStatus}, got ${response.status} (${response.url})`
      );
      continue;
    }

    const securityHeaders = [
      'x-content-type-options',
      'referrer-policy',
      'x-frame-options',
      'x-dns-prefetch-control',
      'x-permitted-cross-domain-policies',
      'cross-origin-resource-policy',
      'content-security-policy',
    ];
    const missing = securityHeaders.filter(header => !response.headers.get(header));
    if (missing.length) {
      failures++;
      console.error(`FAIL ${path}: missing security headers: ${missing.join(', ')}`);
      continue;
    }

    console.log(`PASS ${path}: ${response.status}`);
  } catch (error) {
    failures++;
    console.error(`FAIL ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (failures) {
  console.error(`${failures} smoke check(s) failed.`);
  process.exit(1);
}

console.log(`All smoke checks passed for ${baseUrl}.`);
