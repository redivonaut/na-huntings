# NA Hunts Relay Network — landing page

A static landing page for [na-hunt.ing](https://na-hunt.ing/), replacing the bare published Google Sheet link. Editorial cream/serif layout on a single surface with subtle separators, a light/dark theme toggle, a scrolling in-game chat log, a network diagram, and chart-based statistics.

## Files

```
public/
  index.html    page markup and all content
  styles.css    styling (no framework or build step)
  chat-logs.js  editable chat log entries (placeholder data)
  script.js     light/dark toggle, mobile menu, live chat log
wrangler.toml   Cloudflare Pages config (output dir: public)
```

No dependencies, no build step. Everything is plain HTML/CSS/JS.

## Chat logs

Edit `public/chat-logs.js`:

- `minInterval` / `maxInterval` — random delay in whole seconds between new lines (timestamps use the viewer's local clock, `H:MM:SS AM/PM`)
- `entries` — each has `cwl` (1–8), `name` (`Role@World`) and `text` (currently `PLACEHOLDER`); duplicate CWLs are intentional

Messages render as `[Time] [CWL#] <Role@World> PLACEHOLDER`, picked at random from `entries` so CWL numbers appear in no particular order. Each CWL number has its own colour (eight distinct colours), applied to the whole line except the timestamp. Six lines are seeded oldest-to-newest so timestamps ascend toward the composer; new lines are appended at random intervals and older ones drop off. The same log is mirrored in the Relay format section, including the composer: users can type text to add a line locally (nothing is saved or sent), and typing `/cwl1` through `/cwl8` switches the input and send-button colour. The card has no visible scrollbar; with reduced motion, no timer runs.

## Theme

Defaults to the visitor's OS preference. The header button toggles light/dark and saves the choice in localStorage (key `nahunts-theme`). An inline script in `<head>` applies it before the stylesheet loads, so there is no flash.

## Statistics

The section shows summary figures, a donut chart, data-center bars and a most-covered-worlds chart. The collapsible panel below holds four cards — one per data center — with worlds sorted by relayer count like a leaderboard, fading in opacity as the list descends. Values are static HTML — update them in `public/index.html` when the sheet changes.

The Relay format section uses inline, colour-coded tags for `<type>` (S rank / Hunt train / Boss FATE), `<data center>` (AETH / CRYS / DYNA / PRIM, each matching its per-world card colour) and a full-width strip of all 32 worlds, each tagged with either its abbreviation or full name and colour-matched to its data center. The About section leads with a large directed SVG network "web": seven numbered stages (01 Source → 02 World → 03 Data Center → 04 Relay Hub → 05 Data Center → 06 World → 07 Channels) show the strict flow in and out. Orange arrowed dashes are inbound reports, olive arrowed dashes are outbound relays; the hub has pulsing rings and a glow, nodes brighten on hover, and a dotted backdrop and legend make the relationships explicit. Each output World branches to multiple local linkshells (LS) and at most one Novice Network (NN). The progress bars reuse their data center's colour. The Directory section has a narrow Google Sheets-style preview with fixed-width DC and World columns containing colour-matched tags and anonymized names. The page uses scroll reveals, hover shadows and animated chart bars. Reduced-motion preferences are respected.

## Deploy to Cloudflare Pages

### Git-connected deploy
1. Push this repo to GitHub/GitLab.
2. In Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → connect the repo.
3. Build settings: **no build command**, output directory `public`.
4. Add the custom domain `na-hunt.ing` in the Pages project's **Custom domains** tab.

### Direct deploy with Wrangler
```bash
npm install -g wrangler
wrangler login
wrangler pages deploy public
```

### Manual upload
Upload the contents of `public/` (the files themselves, not the folder) in the Cloudflare Pages dashboard.

## Content sources

All facts and copy come from the published Google Sheet ("NA Hunts Relay Network"):
- [About](https://docs.google.com/spreadsheets/d/e/2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w/pubhtml#gid=488891806) (gid 488891806)
- [Guidelines](https://docs.google.com/spreadsheets/d/e/2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w/pubhtml#gid=897422991) (gid 897422991)
- [Relayers](https://docs.google.com/spreadsheets/d/e/2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w/pubhtml#gid=0) (gid 0)
- [Statistics](https://docs.google.com/spreadsheets/d/e/2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w/pubhtml#gid=2028220328) (gid 2028220328)

The original sheet has placeholder text for a sign-up form and an About diagram. The page uses a directory link instead. If you get a real form URL, add it to the hero or directory section.

## Local preview

```bash
python3 -m http.server 8000 --directory public
# open http://localhost:8000
```
