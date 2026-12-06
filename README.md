# NA Hunts Relay Network

The site for [na-hunt.ing](https://na-hunt.ing/), built with **Astro** and deployed to **Cloudflare Pages**. It replaces the bare published Google Sheet link with a proper multi-page site: an overview with live statistics, guidelines, a live relayer directory, and a sign-up/contact form.

- Palette: `#606c38`, `#283618`, `#fefae0`, `#dda15e`, `#bc6c25`
- Data-center chart colours: olive, orange, plum `#7a5c78` and steel blue `#3f6b78`, with lighter dark-theme variants
- Editorial cream/serif layout on one surface with subtle separators
- Theme toggle that cycles Auto (follows the OS) → Light → Dark, with no flash on load
- Static HTML/CSS is generated at build time; live data comes from small Pages Functions

## Pages

| Route       | Content                                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| `/`         | Hero + in-game chat log, About + network diagram, relay format, statistics, guidelines, anonymized sheet preview |
| `/relayers` | Live relayer directory with real names, search/filters and pagination                                            |
| `/join`     | Sign-up / contact form                                                                                           |

The About and Guidelines content lives in sections on the landing page rather than separate pages.

## Project structure

```
src/
  data/       site config, worlds, chat logs, fallback statistics, network diagram
  layouts/    BaseLayout.astro — shared head, header, nav, footer, theme toggle
  components/ ChatCard, CoverageSankey, NetworkDiagram, RelayFormat,
              StatsSection, GuidelinesContent, DirectoryPreview
  pages/      index, relayers, join, 404, starlight26 (.astro)
  scripts/
    features/   chat.ts, directory.ts, form.ts, marquee.ts, reveals.ts,
                stats.ts, theme.ts, hunt-layers.ts, network-diagram.ts
    utils/      fetch.ts, storage.ts
    site.ts     — main entry point, initializes all features
    sankey.ts   — coverage Sankey diagram
  styles/     global.css — all styling and both themes
  lib/        schemas.ts — Zod schemas for API validation
functions/api/
  stats.ts        GET /api/stats       — live figures from the Statistics sheet
  relayers.ts     GET /api/relayers    — live relayer list with real names
  join.ts         POST /api/join       — validates and delivers form submissions
  join-status.ts  GET /api/join-status — reports whether form delivery is configured
  health.ts       GET /api/health      — health check endpoint for monitoring
functions/lib/
  csv.ts      — minimal CSV parser for Google Sheet exports
  sheets.ts   — shared helpers for fetching/caching sheet CSV
```

## Local development

```bash
npm install
npm run dev          # Astro dev server on http://localhost:4321
```

To exercise the Pages Functions locally, build first and use Wrangler:

```bash
npm run build
npx wrangler pages dev dist --port 8788
# site: http://localhost:8788   APIs: /api/stats, /api/relayers, /api/join, /api/health
```

Useful commands:

```bash
npm run check        # TypeScript / Astro diagnostics
npm test             # unit + integration tests (Vitest)
npm run test:e2e     # Playwright no-JS and reduced-motion checks; builds first
npm run smoke        # production smoke checks; Cloudflare Access token supported
npm run build        # static output to dist/, including starlight26.ics
npm run feed         # regenerate only the Starlight subscription feed
npm run demo         # build + generate /starlight26-demo/ with a simulated clock
npm run deploy       # build + wrangler pages deploy dist
```

The Starlight 2026 demo at `http://localhost:4321/starlight26-demo/` freezes the
clock at Dec 20, 2026, 12:00 AST so past days and the rolling countdown can be
inspected. Every slot is filled with sample data (Midgardsormr / Takeru Yamato /
Dawntrail) and marked Confirmed; the real page's `RUNS` stays empty. Run
`npm run demo` after changes — a plain `npm run build` clears the generated demo
page. Set `STARLIGHT_DEMO_NOW` to simulate a different instant.

`npm run build` also writes `dist/starlight26.ics` from the page's slot data.
Share `/starlight26.ics` as a calendar subscription: the Google and Outlook
controls on the Starlight page open each provider's add-by-URL page, and
"Copy feed URL" copies the subscription URL. Subscribers pick up schedule
changes on their calendar app's own refresh cycle, not instantly.

## CI/CD Pipeline

**GitHub Actions** (`.github/workflows/`):

| Workflow      | Trigger          | Purpose                                                                   |
| ------------- | ---------------- | ------------------------------------------------------------------------- |
| `ci.yml`      | PR, push to main | Parallel CI: lint/typecheck + unit tests → build → e2e (artifact sharing) |
| `preview.yml` | PR opened/synced | Deploys preview to Cloudflare Pages, comments PR with preview URL         |

**CI jobs run in parallel** for faster feedback:

1. `lint-and-typecheck` + `unit-tests` run together
2. `build` depends on both, uploads `dist` artifact
3. `e2e` downloads artifact, caches Playwright browsers, runs accessibility tests

**Preview deployments:** Every PR gets a live preview URL like `https://<branch>.na-hunts-relay.pages.dev` posted as a comment.

## Deploy to Cloudflare Pages

`wrangler.toml` sets `pages_build_output_dir = "dist"` with a compatibility date of `2026-11-30`.

**Git-connected deploy (recommended):** Connect the repo in Cloudflare Dashboard → Workers & Pages → Create → Pages, set build command to `npm run build`, output directory to `dist`, add custom domain `na-hunt.ing`. Enable "Preview deployments" for automatic PR previews.

**Wrangler deploy:** `npm run deploy` (requires `npx wrangler login` once).

Cloudflare automatically picks up the `functions/` directory and deploys `/api/*` alongside the static pages. No build step is needed for the functions.

## Live data

Both sheet-backed GET functions fetch the published Google Sheet CSV, parse it, and cache the result in the Cloudflare Cache API and with `Cache-Control` headers for five minutes. `/api/join-status` and `/api/health` do not fetch the sheet. If the sheet is unavailable they return a JSON error with a 502 status. The statistics section keeps the static fallback figures rendered by Astro and shows a notice; the relayer directory replaces its loading rows with an outage message and reports the directory as unavailable.

- `/api/stats` returns `{ totalRelayers, coveredWorlds, activeDataCenters, byDc, worlds, updatedAt }`
- `/api/relayers` returns `{ total, relayers: [{ name, dc, world }], updatedAt }` with the real character names from the sheet.
- `/api/health` returns `{ ok: true, timestamp, version }` for monitoring.

The statistics section re-fetches `/api/stats` every 60 seconds while the tab is visible (and again when it regains focus). The Sankey and cards only redraw when the payload actually changes; a failed refresh after the first successful load keeps the last figures on screen and marks the badge `Reconnecting` instead of resetting to the static fallback.

The relayer sheet stores rows in five repeating `Name / DC / World` column groups; the function reads each group and de-duplicates by name + world. Only the small preview on the landing page is anonymized.

**Response validation:** All API responses are validated against Zod schemas (`src/lib/schemas.ts`) before returning; schema failures return 500.

## Directory search and saved filters

`/relayers` searches names, worlds and data centers as a case-insensitive substring. Wrapping the query in slashes (`/^aeryn/i`) treats it as a regular expression; an invalid pattern is reported inline ("Invalid pattern") instead of throwing. Relayers are listed alphabetically by name. The world select groups worlds under their data center, and lists only worlds in the selected data center when one is chosen. The search, DC and world choices are saved to `localStorage` (`nahunts-directory-filter`) so the view survives a reload. **Reset** clears all three.

The chat logs on the landing page also have a **Filter** disclosure in their header with a world select, grouped by data center. The selection is shared by both cards and persists under `nahunts-chat-filter`. Messages you type in the composer respect the active filter: with a world selected, your line is addressed to that world (`You@Faerie`) so it stays visible.

## Join form delivery

`POST /api/join` validates the submission (including a honeypot field), then delivers it using the first configured option:

1. `JOIN_WEBHOOK_URL` (secret) — the submission is POSTed as JSON. This works with a Discord/Slack webhook, a Google Apps Script web app, or an email/CRM webhook.
2. `JOIN_SUBMISSIONS` (KV namespace binding) — the submission is stored under a generated key if no webhook is set.

Set a secret with:

```bash
npx wrangler pages secret put JOIN_WEBHOOK_URL
```

For KV storage, create a namespace and add the binding to `wrangler.toml`:

```bash
npx wrangler kv namespace create JOIN_SUBMISSIONS
```

```toml
[[kv_namespaces]]
binding = "JOIN_SUBMISSIONS"
id = "<namespace-id>"
```

If neither is configured the endpoint returns `503` and the form shows an honest message pointing visitors to the direct contact details in the footer. Nothing is silently dropped. `GET /api/join-status` reports only `{ configured, method }` (never the webhook URL or stored submissions), and the form uses it to tell visitors up front whether delivery is configured.

## Chat logs

Edit `src/data/chat-logs.ts`:

- `minInterval` / `maxInterval` — random delay in whole seconds between new lines (timestamps use the viewer's local clock, `H:MM:SS AM/PM`)
- `entries` — each has `cwl` (1–8), `name` (`Role@World`) and `text` (sample relay text); duplicate CWLs are intentional

Messages render as `[Time] [CWL#] <Role@World> sample relay text`, picked at random from `entries`. Each CWL number has its own colour (eight distinct colours), applied to the whole line except the timestamp. Six lines are seeded oldest-to-newest so timestamps ascend toward the composer; new lines are appended at random intervals and older ones drop off. The same log is mirrored in the hero and Relay format section: users can type text to add a line locally (nothing is saved or sent), and the CWL1–CWL8 select to the left of the input chooses the line's colour. The card has no visible scrollbar; with reduced motion, no timer runs.

## Design notes

The Relay format section uses inline, colour-coded tags for `<type>` (S rank / Hunt train / Boss FATE), `<data center>` (AETH / CRYS / DYNA / PRIM, each matching its per-world card colour) and `<world>`, whose 32 worlds sit in the same panel as a single row tagged with either their abbreviation or full name and colour-matched to their data center. The world row is shuffled on each load and scrolls left to right inside the panel (a decorative duplicate fills the loop and is not clickable), pausing on hover or focus; with reduced motion it wraps into rows and shows every world at once.

The About section's network diagram tells one left-to-right story in four columns — **Source → World & DC LS → NA Relay Network → the four data centers** — with 11 nodes and 10 links: the three hunt types (S rank, hunt train, Boss FATE) plus Discord and Faloop — shown as dashed pills in their own colours (violet, raspberry), since they are channels rather than hunt types — converge on the World & DC linkshell (a neutral dashed pill) where the report is spotted, pass through the oversized, glowing hub at the exact centre of the diagram, and fan out to Aether, Crystal, Dynamis and Primal, each in its site-wide DC colour. Hunt-type colours (terracotta, emerald, indigo) and platform colours are deliberately off the DC palette so the systems never read as the same thing. Inbound links are a generic muted neutral and there are no arrowheads — direction comes from the dotted flow and the travelling packets — while pulsing hub rings keep the path readable at a glance. With JavaScript, packets ride each link, and hovering or tabbing to a node spotlights its part of the path — the lit nodes pop forward slightly in pure CSS (disabled under reduced motion) and the caption below explains the node's role; turning a hunt type off in Relay format dims just that source. All of that is decoration on a static SVG — no-JS and reduced-motion visitors get the same clean picture.

The diagram is generated from `src/data/network.ts` — nodes and link paths live there as plain centres, sizes and generated edges, and the canvas bounds are derived from the node extents plus padding, so adding elements grows the viewBox automatically instead of crowding a fixed canvas. The same model could drive a canvas/WebGL rendering later without changing the data. On narrow screens the diagram keeps a readable minimum width and scrolls horizontally.

The Statistics section has summary figures, a donut chart with a top-five world leaderboard, an always-visible per-world breakdown and a Sankey diagram. The Sankey's band widths come from the live relayer counts: the NA Relay Network splits into the four data centers, and each one feeds every world it covers. Within each data center, worlds with fewer than five relayers fold into one band labelled "Other" (the tooltip keeps the breakdown), so ribbons never cross between groups. Hovering or focusing any bar shows a pointer tooltip with its count and share of the network; the diagram grows only as far as its labels need. The breakdown holds four cards — one per data center — with worlds sorted by relayer count, fading in opacity as the list descends, and each card coloured by its data center. The Directory preview has a narrow Google Sheets-style table with fixed-width DC and World columns containing colour-matched tags and anonymized names. The page uses scroll reveals, hover shadows and animated charts. Reduced-motion preferences are respected.

## Accessibility & Progressive Enhancement

- **No-JS support:** All content renders statically; JS enhances with live data, filters, animations
- **Reduced motion:** Respects `prefers-reduced-motion` — disables animations, transitions, marquee cloning
- **ARIA live regions:** Stats updates announce to screen readers
- **Keyboard navigation:** All interactive elements reachable and operable
- **Focus management:** Visible focus rings, proper tab order

## Service Worker

`public/sw.js` caches static assets for offline viewing. Registers automatically in `BaseLayout.astro`. Caches HTML, JS, CSS, SVG, PNG, ICO on first visit.

## Content sources

All facts and copy come from the published Google Sheet ("NA Hunts Relay Network"):

- [About](https://docs.google.com/spreadsheets/d/e/2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w/pubhtml#gid=488891806) (gid 488891806)
- [Guidelines](https://docs.google.com/spreadsheets/d/e/2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w/pubhtml#gid=897422991) (gid 897422991)
- [Relayers](https://docs.google.com/spreadsheets/d/e/2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w/pubhtml#gid=0) (gid 0)
- [Statistics](https://docs.google.com/spreadsheets/d/e/2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w/pubhtml#gid=2028220328) (gid 2028220328)

The original sheet has placeholder text for a sign-up form and an About diagram; this site uses a working form and a custom diagram instead.

**Project documentation and roadmap are tracked in GitHub Issues.** Roadmap.md has been removed as the roadmap content was consolidated into issues.
