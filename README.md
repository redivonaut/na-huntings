# NA Hunts Relay Network — landing page

A static landing page for [na-hunt.ing](https://na-hunt.ing/), replacing the bare published Google Sheet link. It uses the "Field Manual" content structure with an editorial cream/serif visual style, and includes a light/dark theme toggle. It summarizes the network, its stats, relay format and guidelines, and links to the live sheet for the full relayer directory.

## Files

```
public/
  index.html    page markup and all content
  styles.css    styling (no framework or build step)
  chat-logs.js  editable chat log entries (sample/placeholder data)
  script.js     light/dark toggle, mobile menu, chat log rendering
  favicon.svg   site icon

To add real chat logs, edit `public/chat-logs.js`. The `hero` array fills the hero log and
`format` fills the examples beside the relay format. Each entry has `time`, `cwl`, `name`
and `text`; set `placeholder: true` to render a line in muted style.

The theme defaults to the visitor's OS preference. The header button toggles light/dark and
saves the choice in localStorage (key `nahunts-theme`); no flash of the wrong theme because
an inline script in `<head>` applies it before the stylesheet loads.
wrangler.toml   Cloudflare Pages config (output dir: public)
```

No dependencies, no build step. Everything is plain HTML/CSS/JS.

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

The Statistics section reproduces the full sheet: 202 relayers, 31 covered worlds, 4 active
data centers, the per-data-center breakdown and all 32 world rows with their percentages.
Values are static HTML — update them in `public/index.html` when the sheet changes.

The original sheet has placeholder text for a sign-up form and an About diagram. The page
uses a contact line instead. If you get a real form URL, add it to the hero or directory section.

## Local preview

```bash
python3 -m http.server 8000 --directory public
# open http://localhost:8000
```
