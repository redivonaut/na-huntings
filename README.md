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

- `minInterval` / `maxInterval` — random delay range in seconds between new lines (timestamps use the viewer's local clock)
- `entries` — each has `cwl` (1–8), `name` (`Role@World`) and `text` (currently `PLACEHOLDER`); duplicate CWLs are intentional

Messages render as `[Time] [CWL#] <Role@World> PLACEHOLDER`, picked at random from `entries` so CWL numbers appear in no particular order. Each CWL number has its own colour (eight distinct colours), applied to the whole line except the timestamp. The same log is mirrored in the Relay format section, including the composer: users can type text to add a line locally (nothing is saved or sent), and typing `/cwl1` through `/cwl8` switches the input and send-button colour to that CWL's colour. Lines are added at random intervals, the card scrolls smoothly with no visible scrollbar, and older lines drop off after six. With reduced motion, all seeded lines render at once.

## Theme

Defaults to the visitor's OS preference. The header button toggles light/dark and saves the choice in localStorage (key `nahunts-theme`). An inline script in `<head>` applies it before the stylesheet loads, so there is no flash.

## Statistics

The section shows summary figures, a donut chart, data-center bars and a most-covered-worlds chart. The collapsible panel below holds four cards — one per data center — with worlds sorted by relayer count like a leaderboard, fading in opacity as the list descends. Values are static HTML — update them in `public/index.html` when the sheet changes.

The Relay format section uses clickable tabs for `<type>` (colour-coded) and `<data center>` (one colour each), plus example world abbreviations with full names. The About section has an animated SVG network "web": Sources feed World → Data Center → the central NA Relay Network, which branches back out through Data Centers to Worlds, each with multiple local linkshells (LS) and a single Novice Network (NN). The Directory section has a simplified Google Sheets-style preview with tabs per data center and anonymized names. The page uses scroll reveals, hover shadows and animated chart bars. Reduced-motion preferences are respected.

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
