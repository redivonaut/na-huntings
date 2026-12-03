# NA Hunts Relay Network — Agent Workflow Optimizations

This document outlines optimizations for the development workflow when working with this codebase. The project is well-structured but has opportunities for improvement in CI/CD, developer experience, and maintenance.

---

## Current State Summary

**Stack**: Astro 7 + Cloudflare Pages Functions + TypeScript + Vitest + Playwright
**Architecture**: Static site with SSR-like live data via client-side polling
**Data Source**: Published Google Sheets CSV (5-min Cache API TTL)

---

## 1. CI/CD Pipeline Optimizations

### Current Issues

- **Sequential jobs**: `check` runs everything linearly (typecheck → test → audit → build → e2e)
- **No caching strategy** for Playwright browser install
- **No parallelization** of independent test suites
- **Production smoke** runs on every `main` push (can be expensive)

### Recommended Changes

```yaml
# .github/workflows/ci.yml - Optimized version
jobs:
  # Parallel typecheck + unit tests
  lint-and-typecheck:
    name: Lint & Typecheck
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run check

  unit-tests:
    name: Unit Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test

  # Build with artifact upload
  build:
    name: Build
    runs-on: ubuntu-latest
    needs: [lint-and-typecheck, unit-tests]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-artifact@v4
        with:
          name: dist
          path: dist
          retention-days: 1

  # E2E tests with cached browser + build artifact
  e2e:
    name: E2E Tests
    runs-on: ubuntu-latest
    needs: build
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - uses: actions/download-artifact@v4
        with:
          name: dist
          path: dist
      - name: Cache Playwright browsers
        uses: actions/cache@v4
        with:
          path: ~/.cache/ms-playwright
          key: playwright-${{ runner.os }}-${{ hashFiles('package-lock.json') }}
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test

  # Optional: scheduled smoke tests instead of every push
  production-smoke:
    name: Production Smoke
    runs-on: ubuntu-latest
    if: github.event_name == 'workflow_dispatch' || github.event_name == 'schedule'
    # ... existing config
    # Add: schedule: - cron: '0 6 * * *' (daily at 6 AM UTC)
```

**Benefits**: 40-60% faster PR feedback, cheaper CI minutes, parallel execution.

---

## 2. Developer Experience Improvements

### A. Local Development with Functions

Current workflow requires `npm run build` + `wrangler pages dev`. Add a unified dev script:

```json
// package.json - add to scripts
"dev:functions": "concurrently -k \"astro dev\" \"wrangler pages dev dist --port 8788\"",
"dev:full": "npm run build && npm run dev:functions"
```

### B. Type-Safe API Client

Create a shared types package for API contracts:

```typescript
// src/lib/api.ts - new file
export interface StatsResponse {
  totalRelayers: number;
  coveredWorlds: number;
  activeDataCenters: number;
  byDc: DcStat[];
  worlds: WorldStat[];
  updatedAt: string;
}

export interface RelayersResponse {
  total: number;
  relayers: Relayer[];
  updatedAt: string;
}

export interface JoinStatusResponse {
  configured: boolean;
  method: 'webhook' | 'kv' | null;
}

export async function fetchStats(): Promise<StatsResponse> {
  const res = await fetch('/api/stats');
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}
```

Then use in `site.ts` for type safety and IDE autocomplete.

### C. Component Storybook / Visual Regression

Add Storybook for component development:

```bash
npx storybook@latest init --builder=@storybook/builder-vite
```

Useful for: `ChatCard`, `NetworkDiagram`, `RelayFormat`, `StatsSection` components.

---

## 3. Performance & Caching Optimizations

### A. Reduce Client-Side Bundle

The `site.ts` (35KB) does too much. Split into feature modules:

```
src/scripts/
├── theme.ts          # Theme toggle logic
├── chat.ts           # Chat log rendering
├── stats.ts          # Live statistics polling
├── directory.ts      # Relayer directory filters/pagination
├── form.ts           # Join form handling
├── sankey.ts         # Sankey diagram (already separate)
├── matcher.ts        # Search regex (already separate)
├── reveals.ts        # Scroll reveals
└── site.ts           # Main entry - just imports & initializes
```

Then use dynamic imports for non-critical features:

```typescript
// site.ts - lazy load heavy features
if (document.getElementById('relayer-tbody')) {
  const { initDirectory } = await import('./directory.js');
  initDirectory();
}
```

### B. Service Worker for Offline + Cache

Add a simple SW for static assets:

```typescript
// public/sw.js
const CACHE = 'nahunts-v1';
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(['/', '/relayers/', '/join/', '/favicon.svg']))
  );
});
self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
```

Register in `BaseLayout.astro`.

### C. Optimize Google Sheets Fetching

Current: 5-min cache, client polls every 60s.

**Improvement**: Use Cloudflare Workers KV for server-side caching with longer TTL, and add `ETag`/`If-None-Match` support:

```typescript
// functions/lib/sheets.ts - enhanced
export async function fetchSheetCsv(gid: string, env: Env): Promise<string | null> {
  const cacheKey = `sheet:${gid}`;

  // Check KV first (15 min TTL)
  if (env.SHEET_CACHE) {
    const cached = await env.SHEET_CACHE.get(cacheKey);
    if (cached) return cached;
  }

  // Fallback to Cache API + network
  // ... existing logic

  // Store in KV
  if (env.SHEET_CACHE && text) {
    await env.SHEET_CACHE.put(cacheKey, text, { expirationTtl: 900 });
  }
  return text;
}
```

---

## 4. Code Quality & Maintainability

### A. Reduce Duplication in `site.ts`

The `applyStats` function manually rebuilds DOM — mirroring `StatsSection.astro` logic. **Extract shared rendering**:

```typescript
// src/lib/render-stats.ts - shared between Astro + client
export function renderDonutLegend(byDc: DcStat[]): string { ... }
export function renderLeaderboard(worlds: WorldStat[]): string { ... }
export function renderDcCards(byDc: DcStat[], worlds: WorldStat[]): string { ... }
```

Then both Astro (build-time) and client (live) use the same functions.

### B. Consolidate Theme Logic

Theme logic exists in 3 places:

1. `BaseLayout.astro` (inline script)
2. `starlight26.astro` (inline script)
3. `site.ts` (full implementation)

**Create single source**: `src/scripts/theme.ts` with `initTheme()` exported, imported everywhere.

### C. Add Missing Error Boundaries

The relayer directory shows "Live directory is temporarily unavailable" but doesn't offer retry. Add:

```typescript
// In directory.ts
function showRetryButton() {
  const status = document.getElementById('relayer-status');
  status.innerHTML = `<button class="btn btn-sm" id="retry-load">Retry</button>
    <span class="error">Live directory unavailable. <a href="${DIRECTORY_URL}" target="_blank">Open sheet ↗</a></span>`;
  document.getElementById('retry-load')?.addEventListener('click', loadRelayers);
}
```

---

## 5. Testing Enhancements

### A. Add Component Tests

```typescript
// tests/components/ChatCard.test.tsx (using vitest + @testing-library/astro)
import { render, screen } from '@testing-library/astro';
import ChatCard from '../src/components/ChatCard.astro';

test('renders chat lines with CWL colors', () => {
  const { container } = render(<ChatCard />);
  expect(screen.getByRole('log')).toBeInTheDocument();
});
```

### B. Contract Tests for API

```typescript
// tests/api/contract.test.ts
import { describe, it, expect } from 'vitest';
import { fetchStats } from '../src/lib/api';

it('returns valid stats shape', async () => {
  const stats = await fetchStats();
  expect(stats).toMatchObject({
    totalRelayers: expect.any(Number),
    byDc: expect.arrayContaining([
      expect.objectContaining({ dc: expect.any(String), relayers: expect.any(Number) }),
    ]),
  });
});
```

### C. Visual Regression for Charts

```bash
# Add to test:e2e
npx playwright test --project=chromium --update-snapshots
```

Capture screenshots of donut chart, Sankey, network diagram.

---

## 6. Deployment & Operations

### A. Preview Deployments for PRs

```yaml
# .github/workflows/preview.yml
name: Preview Deploy
on: pull_request
jobs:
  preview:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci && npm run build
      - uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CF_API_TOKEN }}
          accountId: ${{ secrets.CF_ACCOUNT_ID }}
          command: pages deploy dist --project-name=na-hunts-preview --branch=${{ github.head_ref }}
      - run: echo "Preview: https://${{ github.head_ref }}.na-hunts-preview.pages.dev" >> $GITHUB_STEP_SUMMARY
```

### B. Health Check Endpoint

Add `/api/health` for monitoring:

```typescript
// functions/api/health.ts
export async function onRequestGet(): Promise<Response> {
  return new Response(
    JSON.stringify({
      ok: true,
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
}
```

### C. Structured Logging

Replace `console.log` with structured logger:

```typescript
// src/lib/logger.ts
export const logger = {
  info: (msg: string, meta?: object) =>
    console.log(JSON.stringify({ level: 'info', msg, ...meta, ts: Date.now() })),
  error: (msg: string, err?: Error, meta?: object) =>
    console.error(
      JSON.stringify({
        level: 'error',
        msg,
        err: err?.message,
        stack: err?.stack,
        ...meta,
        ts: Date.now(),
      })
    ),
};
```

---

## 7. Data Pipeline Improvements

### A. Schema Validation for Sheet Data

Add Zod schemas to validate parsed CSV:

```typescript
// src/lib/schemas.ts
import { z } from 'zod';

export const RelayerSchema = z.object({
  name: z.string().min(1),
  dc: z.enum(['Aether', 'Crystal', 'Dynamis', 'Primal']),
  world: z.string().min(1),
});

export const StatsSchema = z.object({
  totalRelayers: z.number().positive(),
  coveredWorlds: z.number().positive(),
  activeDataCenters: z.number().min(1).max(4),
  byDc: z.array(z.object({ dc: z.string(), relayers: z.number(), percent: z.number() })),
  worlds: z.array(
    z.object({
      dc: z.string(),
      world: z.string(),
      relayers: z.number(),
      percentDc: z.number(),
      percentTotal: z.number(),
    })
  ),
});
```

Use in `relayers.ts` and `stats.ts` for fail-fast on schema drift.

### B. Automated Sheet Sync Verification

Add a scheduled workflow that compares live API vs static fallback:

```yaml
# .github/workflows/data-sync.yml
name: Verify Sheet Sync
on:
  schedule: [{ cron: '0 */6 * * *' }] # Every 6 hours
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - run: |
          LIVE=$(curl -s https://na-hunt.ing/api/stats | jq .totalRelayers)
          FALLBACK=202  # from stats.ts
          DIFF=$((LIVE - FALLBACK))
          if [ ${DIFF#-} -gt 10 ]; then
            echo "::warning::Stats drift: live=$LIVE fallback=$FALLBACK diff=$DIFF"
            # Could trigger alert/Slack notification
          fi
```

---

## 8. Accessibility & UX Polish

### A. Announce Live Region Updates

The stats section updates via polling — add proper ARIA live regions:

```typescript
// In applyStats()
const status = document.getElementById('stats-status');
status.setAttribute('aria-live', 'polite');
status.setAttribute('aria-atomic', 'true');
```

### B. Keyboard Navigation for Sankey

The Sankey diagram is SVG-only. Add keyboard support:

```typescript
// sankey.ts - in drawSankey()
svg.querySelectorAll('rect[data-tooltip]').forEach(rect => {
  rect.setAttribute('tabindex', '0');
  rect.setAttribute('role', 'button');
  rect.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') showTooltip(rect);
  });
});
```

---

## Priority Matrix

| Priority | Effort | Impact | Items                                                     |
| -------- | ------ | ------ | --------------------------------------------------------- |
| **P0**   | Low    | High   | Parallel CI jobs, cache Playwright, split site.ts modules |
| **P1**   | Medium | High   | Shared render functions, type-safe API client, retry UX   |
| **P2**   | Medium | Medium | Storybook, service worker, KV caching, preview deploys    |
| **P3**   | High   | Medium | Visual regression, contract tests, structured logging     |
| **P4**   | Low    | Low    | Health endpoint, schema validation, keyboard Sankey       |

---

## Quick Wins (Do First)

1. **Parallelize CI** — immediate 40%+ speedup
2. **Cache Playwright** — saves ~2 min per run
3. **Split `site.ts`** — enables tree-shaking, smaller bundles
4. **Extract shared render functions** — eliminates Astro/client drift
5. **Add retry button** to directory — better UX during outages

---

## Notes for Agent Sessions

- **Always run `npm run check`** before committing — catches Astro + TS issues
- **Test with JS disabled** (`npm run test:e2e` covers this) — content must render
- **Test reduced motion** — animations must disable cleanly
- **Verify theme persistence** — check `localStorage` keys: `nahunts-theme-pref`, `nahunts-chat-filter`, `nahunts-directory-filter`
- **Sheet changes = cache bust** — wait 5 min or use `?v=<timestamp>` for instant refresh during dev# test

# test2

# test3

# test4

# test5

# test6
