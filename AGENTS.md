# AGENTS.md — NA Hunts Relay Network

Guide for AI agents working on this codebase.

---

## Quick Start

```bash
npm install
npm run dev          # Astro dev server (localhost:4321)
npm run check        # TypeScript + Astro diagnostics (run before commit)
npm test             # Unit/integration tests (Vitest)
npm run test:e2e     # Playwright E2E (builds first, serves dist)
npm run build        # Static output to dist/
```

---

## Architecture Overview

| Layer      | Technology                                          |
| ---------- | --------------------------------------------------- |
| Framework  | Astro 7 (static output)                             |
| Deployment | Cloudflare Pages + Functions                        |
| Runtime    | Edge (Cloudflare Workers)                           |
| Styling    | Plain CSS (global.css, CSS variables for theming)   |
| Data       | Published Google Sheets CSV → multi-layer cache     |
| Testing    | Vitest (unit), Playwright (E2E + visual regression) |

**Key concept**: Static HTML at build time + client-side polling for live data (`/api/stats`, `/api/relayers` every 30-60s configurable).

---

## Project Structure

```
src/
  components/     Astro components (ChatCard, StatsSection, NetworkDiagram, FlowMatrix, DcComparison, etc.)
  data/           Static config, fallback stats, chat logs, network diagram data
  layouts/        BaseLayout.astro (head, header, nav, footer, theme toggle)
  lib/            api.ts (typed fetchers), schemas.ts (Zod), render-stats.ts (shared), logger.ts
  pages/          index.astro, relayers.astro, join.astro, starlight26.astro, 404.astro
  scripts/
    features/     theme.ts, chat.ts, stats.ts, directory.ts, form.ts, marquee.ts, reveals.ts, download-diagram.ts, sw-register.ts, hunt-layers.ts
    utils/        fetch.ts, storage.ts
    site.ts       Main entry — imports & initializes all features
    sankey.ts     Coverage Sankey diagram (D3-like, no deps)
  styles/         global.css — all styling, both themes
functions/
  api/            stats.ts, relayers.ts, join.ts, join-status.ts, health.ts
  lib/            csv.ts (parser), sheets.ts (multi-layer cache: KV → Cache API → network + ETag)
  _middleware.ts  Security headers, CORS, OPTIONS handling
```

---

## Critical Patterns

### 1. Shared Rendering (Astro + Client)

`src/lib/render-stats.ts` exports functions used by both:

- `StatsSection.astro` (build-time)
- `features/stats.ts` (live updates)

**Never duplicate rendering logic** — add to `render-stats.ts`.

### 2. API Responses → Zod Validation

All `functions/api/*.ts` handlers:

```typescript
const result = Schema.safeParse(payload);
if (!result.success) return jsonError('validation_failed', 500);
return json(result.data);
```

### 3. Multi-Layer Sheet Caching (`functions/lib/sheets.ts`)

```
KV (15 min) → Cache API (5 min) → Network (ETag/304) → null (fallback)
```

All GET endpoints return `Cache-Control: public, max-age=300, s-maxage=300`.

### 4. Progressive Enhancement

- **No-JS**: Content renders statically; `noscript` fallbacks shown
- **Reduced motion**: `prefers-reduced-motion` disables animations, marquee clones, transitions
- **ARIA live**: Stats updates announce via `aria-live="polite"`

### 5. Theme System

- `theme.ts` exports `initTheme()` — full implementation
- `BaseLayout.astro` + `starlight26.astro` have inline no-flash scripts (should be consolidated)
- Cycles: Auto → Light → Dark, persists to `localStorage` (`nahunts-theme-pref`)

### 6. Hunt Layer Toggles

`src/scripts/features/hunt-layers.ts` provides shared state for filtering:

- S-rank (`srank`), Hunt train (`train`), Boss FATE (`boss`)
- Used by: Network diagram, Relay format tags
- Persists to `localStorage` (`nahunts-hunt-layers`)
- `subscribe(listener)` for reactive updates

---

## Testing Checklist (Run Before Commit)

```bash
npm run check        # TypeScript + Astro
npm test             # Unit tests + coverage thresholds
npm run test:e2e     # No-JS, reduced motion, accessibility, Sankey keyboard
```

**Visual regression** (manual):

```bash
npx playwright test --grep=visual-regression --update-snapshots
```

---

## Common Tasks

### Add a New API Endpoint

1. Create `functions/api/endpoint.ts` with `onRequestGet`/`onRequestPost`
2. Add Zod schema to `src/lib/schemas.ts`
3. Add typed fetcher to `src/lib/api.ts`
4. Test: `npm test` (unit) + `npm run test:e2e` (integration)

### Modify Statistics Rendering

1. Edit `src/lib/render-stats.ts` (shared functions)
2. Update `StatsSection.astro` (build-time)
3. Update `features/stats.ts` (live) — uses `applyStatsToDOM()`
4. Verify: `npm run check` + `npm run test:e2e`

### Add a Client Feature

1. Create `src/scripts/features/feature.ts` exporting `initFeature()`
2. Import & call in `site.ts`
3. Add DOM guards: `if (document.getElementById('element')) initFeature()`

### Update Fallback Stats

Edit `src/data/stats.ts` → `FALLBACK_STATS` object. Keep in sync with sheet.

---

## Environment Variables (Cloudflare Pages)

| Variable                     | Purpose                                                        |
| ---------------------------- | -------------------------------------------------------------- |
| `JOIN_WEBHOOK_URL`           | Secret — Discord/Slack/webhook URL for form submissions        |
| `JOIN_SUBMISSIONS`           | KV namespace binding (configured in `wrangler.toml`)           |
| `SHEET_CACHE`                | KV namespace for sheet caching (configured in `wrangler.toml`) |
| `CF_ACCESS_CLIENT_ID/SECRET` | For production smoke tests behind Cloudflare Access            |

---

## Gotchas

- **Sheet changes take 5 min to propagate** (cache TTL). Use `?v=<timestamp>` for instant refresh during dev.
- **`site.ts` loads all features eagerly** — consider lazy-loading `directory.ts`/`form.ts` for pages that don't need them.
- **Theme no-flash script duplicated** in `BaseLayout.astro` and `starlight26.astro` — extract to shared module.
- **Visual regression runs only on `workflow_dispatch`** — not on every PR.
- **Coverage thresholds**: lines 70%, branches 60%, functions 70%, statements 70%.

---

## Key Files to Know

| File                                  | Purpose                                 |
| ------------------------------------- | --------------------------------------- |
| `src/scripts/site.ts`                 | Main JS entry point                     |
| `src/lib/render-stats.ts`             | Shared stats rendering (Astro + client) |
| `src/lib/schemas.ts`                  | All Zod schemas                         |
| `functions/lib/sheets.ts`             | Sheet fetching + caching logic          |
| `functions/_middleware.ts`            | Security headers, CORS                  |
| `public/sw.js`                        | Service worker (offline caching)        |
| `.github/workflows/ci.yml`            | Parallel CI pipeline                    |
| `.github/workflows/preview.yml`       | PR preview deployments                  |
| `src/scripts/features/stats.ts`       | Polling config, live badge, stats API   |
| `src/scripts/features/hunt-layers.ts` | Hunt-type layer toggle state            |

---

## New Features (Phase 3)

### Polling Interval & Live Badge

- Configurable 30-60s via `setPollInterval(ms)` / `getPollInterval()`
- Persists to `localStorage` (`nahunts-poll-interval`)
- AbortController cancels in-flight requests
- Live badge shows "live" (<5 min) / "stale" (≥5 min)

### Hunt-Type Layer Toggles

- Three layers: S-rank, Hunt train, Boss FATE
- Filters Network Diagram paths, Relay Format tags simultaneously
- Shared state in `hunt-layers.ts` with `subscribe()` pattern
- Persists to `localStorage`

### Flow Matrix (`FlowMatrix.astro`)

- World-to-world relayer flow visualization
- Color-coded intensity (high/medium/low/minimal)
- Updates with live stats

### DC Comparison (`DcComparison.astro`)

- Side-by-side data center stats & world coverage
- Ribbon flow comparison (hub → DC relative widths)
- Dropdown selectors for DC A/B

---

## References

- Full workflow docs: [GitHub Issue #32](https://github.com/redivonaut/na-huntings/issues/32)
- Phase 3 issue: [GitHub Issue #5](https://github.com/redivonaut/na-huntings/issues/5)
- Live site: https://na-hunt.ing
- Sheet source: `2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w`
